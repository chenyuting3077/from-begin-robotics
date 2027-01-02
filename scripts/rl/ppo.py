"""PPO for the Open Duck Mini on flat ground, on a CPU. Usage: python ppo.py --out runs/flat --iters 1500; python ppo.py --out runs/rand --iters 1000 --randomize --init runs/flat/it01500.pt --std 0.2"""
import argparse, json, os, time
import numpy as np
import torch
import torch.nn as nn
from duck_env import DuckEnv, OBS, PRIV, ACT

torch.set_num_threads(4)


def mlp(i, o, h=128):
    return nn.Sequential(nn.Linear(i, h), nn.ELU(), nn.Linear(h, h), nn.ELU(), nn.Linear(h, o))


class Agent(nn.Module):
    def __init__(self):
        super().__init__()
        self.actor = mlp(OBS, ACT)
        self.critic = mlp(OBS + PRIV, 1, 256)
        self.log_std = nn.Parameter(torch.full((ACT,), np.log(0.4)))
        self.mu = nn.Parameter(torch.zeros(OBS), requires_grad=False)
        self.var = nn.Parameter(torch.ones(OBS), requires_grad=False)
        self.count = 1e-4

    def norm(self, o):
        return torch.clamp((o - self.mu) / torch.sqrt(self.var + 1e-8), -5, 5)

    def update_norm(self, o):
        b_mu, b_var, b_n = o.mean(0), o.var(0), o.shape[0]
        d, tot = b_mu - self.mu, self.count + b_n
        self.mu.data += d * b_n / tot
        self.var.data = (self.var * self.count + b_var * b_n + d ** 2 * self.count * b_n / tot) / tot
        self.count = tot

    def dist(self, o):
        return torch.distributions.Normal(self.actor(self.norm(o)), self.log_std.exp())

    def value(self, o, p):
        return self.critic(torch.cat([self.norm(o), p], 1)).squeeze(-1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--iters', type=int, default=1500)
    ap.add_argument('--envs', type=int, default=512)
    ap.add_argument('--horizon', type=int, default=24)
    ap.add_argument('--randomize', action='store_true')
    ap.add_argument('--init', default='')
    ap.add_argument('--std', type=float, default=0)
    ap.add_argument('--push', type=float, default=0.4)
    ap.add_argument('--seed', type=int, default=0)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    torch.manual_seed(a.seed)
    rand = dict(model=0.2, pool=1024, noise=1.0, bias=0.02, delay=2, push=a.push) if a.randomize else {}
    env = DuckEnv(a.envs, seed=a.seed, randomize=rand)
    agent = Agent()
    if a.init:
        agent.load_state_dict(torch.load(a.init))
        if a.std:
            agent.log_std.data.fill_(float(np.log(a.std)))
    opt = torch.optim.Adam(agent.parameters(), lr=3e-4)
    N, T = a.envs, a.horizon
    obs, priv = env.observe()
    ep_ret, ep_len = np.zeros(N), np.zeros(N)
    log = []
    t0 = time.time()
    for it in range(a.iters + 1):
        if it % 25 == 0 or (it < 200 and it % 5 == 0) or it == a.iters:
            torch.save(agent.state_dict(), f'{a.out}/it{it:05d}.pt')
        if it == a.iters:
            break
        O = torch.zeros(T, N, OBS); P = torch.zeros(T, N, PRIV); A = torch.zeros(T, N, ACT)
        LP = torch.zeros(T, N); V = torch.zeros(T + 1, N); R = torch.zeros(T, N); D = torch.zeros(T, N)
        finished_ret, finished_len, fell_n, track = [], [], 0, []
        ts = time.time()
        for t in range(T):
            o, p = torch.from_numpy(obs), torch.from_numpy(priv)
            agent.update_norm(o)
            with torch.no_grad():
                dist = agent.dist(o)
                act = dist.sample()
                O[t], P[t], A[t], LP[t], V[t] = o, p, act, dist.log_prob(act).sum(-1), agent.value(o, p)
            prev_priv = priv
            obs, priv, r, done, timeout, info = env.step(act.numpy())
            r = torch.from_numpy(r)
            if timeout.any():
                with torch.no_grad():
                    tm = torch.from_numpy(timeout)
                    r[tm] += 0.99 * agent.value(torch.from_numpy(info['final_obs']), torch.from_numpy(info['final_priv']))[tm]
            R[t], D[t] = r, torch.from_numpy(done.astype(np.float32))
            ep_ret += r.numpy(); ep_len += 1
            track.append(info['track'].mean())
            for i in np.where(done)[0]:
                finished_ret.append(ep_ret[i]); finished_len.append(ep_len[i]); ep_ret[i] = 0; ep_len[i] = 0
            fell_n += info['fell'].sum()
        sim_time = time.time() - ts
        with torch.no_grad():
            V[T] = agent.value(torch.from_numpy(obs), torch.from_numpy(priv))
        adv = torch.zeros(T, N); g = torch.zeros(N)
        for t in reversed(range(T)):
            delta = R[t] + 0.99 * V[t + 1] * (1 - D[t]) - V[t]
            g = delta + 0.99 * 0.95 * (1 - D[t]) * g
            adv[t] = g
        ret = adv + V[:T]
        b = lambda x: x.reshape(T * N, *x.shape[2:])
        bO, bP, bA, bLP, bAdv, bRet = b(O), b(P), b(A), b(LP), b(adv), b(ret)
        bAdv = (bAdv - bAdv.mean()) / (bAdv.std() + 1e-8)
        idx = np.arange(T * N); mb = T * N // 4
        for _ in range(5):
            np.random.shuffle(idx)
            for s in range(0, T * N, mb):
                j = idx[s:s + mb]
                dist = agent.dist(bO[j])
                lp = dist.log_prob(bA[j]).sum(-1)
                ratio = (lp - bLP[j]).exp()
                pg = -torch.min(ratio * bAdv[j], ratio.clamp(0.8, 1.2) * bAdv[j]).mean()
                vl = ((agent.value(bO[j], bP[j]) - bRet[j]) ** 2).mean()
                ent = dist.entropy().sum(-1).mean()
                loss = pg + 0.5 * vl - 0.003 * ent
                opt.zero_grad(); loss.backward()
                nn.utils.clip_grad_norm_(agent.parameters(), 1.0)
                opt.step()
        with torch.no_grad():
            agent.log_std.clamp_(np.log(0.05), np.log(1.0))
        row = dict(it=it, steps=(it + 1) * T * N, wall=time.time() - t0, sim=sim_time,
                   ret=float(np.mean(finished_ret)) if finished_ret else None,
                   len=float(np.mean(finished_len)) if finished_len else None,
                   fell=int(fell_n), track=float(np.mean(track)), std=float(agent.log_std.exp().mean()))
        log.append(row)
        if it % 10 == 0:
            print(json.dumps(row), flush=True)
            with open(f'{a.out}/log.json', 'w') as f:
                json.dump(log, f)
    with open(f'{a.out}/log.json', 'w') as f:
        json.dump(log, f)


if __name__ == '__main__':
    main()
