"""Records one training episode of a checkpoint (actions drawn at random, as in training) with its rewards, returns, the critic's values and the advantages. Usage: python episode.py runs/flat/it00030.pt out.json [--seed 5]"""
import sys, json, numpy as np, torch
from duck_env import DuckEnv
from ppo import Agent

path, out = sys.argv[1], sys.argv[2]
seed = int(sys.argv[sys.argv.index('--seed') + 1]) if '--seed' in sys.argv else 0
GAMMA, LAMBDA = 0.99, 0.95
torch.manual_seed(seed)
agent = Agent(); agent.load_state_dict(torch.load(path))
env = DuckEnv(1, seed=seed, episode=10**9, nthread=1)
env.cmd[:] = 0.15
obs, priv = env.observe()
rows = []
for t in range(1000):
    o, p = torch.from_numpy(obs), torch.from_numpy(priv)
    with torch.no_grad():
        v = float(agent.value(o, p)[0])
        act = agent.dist(o).sample()
    qpos = env.state[0, env._qpos].copy()
    obs, priv, r, done, timeout, info = env.step(act.numpy())
    env.cmd[:] = 0.15
    rows.append(dict(qpos=qpos, v=v, r=float(r[0]), fell=bool(info['fell'][0])))
    if done[0]:
        break
n = len(rows)
r = np.array([x['r'] for x in rows]); V = np.array([x['v'] for x in rows] + [0.0])
fell = rows[-1]['fell']
if not fell:
    with torch.no_grad():
        V[-1] = float(agent.value(torch.from_numpy(obs), torch.from_numpy(priv))[0])
G = np.zeros(n); g = V[-1]
A = np.zeros(n); adv = 0.0
for t in reversed(range(n)):
    g = r[t] + GAMMA * g
    G[t] = g
    delta = r[t] + GAMMA * V[t + 1] - V[t]
    adv = delta + GAMMA * LAMBDA * adv
    A[t] = adv
print(f'{n} steps ({n * 0.02:.2f} s), fell {fell}, G0 {G[0]:.1f}, V0 {V[0]:.1f}')
json.dump(dict(dt=0.02, gamma=GAMMA, lam=LAMBDA, fell=fell,
               qpos=[np.round(x['qpos'], 4).tolist() for x in rows],
               r=np.round(r, 3).tolist(), G=np.round(G, 2).tolist(), V=np.round(V[:n], 2).tolist(), A=np.round(A, 3).tolist()),
          open(out, 'w'), separators=(',', ':'))
