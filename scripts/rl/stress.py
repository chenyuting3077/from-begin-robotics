"""Tests policies (mean action, speed command 0.15 m/s) under the differences of lecture 10: 32 ducks for 20 s in each world. Usage: python stress.py runs/flat/it01500.pt [...] [--json out.json]"""
import sys, json, numpy as np, torch
from duck_env import DuckEnv
from ppo import Agent

WORLDS = {
    'perfect': {},
    'noise': dict(noise=1.0, bias=0.02),
    'delay': dict(delay=2),
    'motors -20%': dict(motor=0.8),
    'each duck different': dict(model=0.2, pool=256),
    'pushes': dict(push=0.4),
    'strong pushes': dict(push=0.6),
    'all of training': dict(model=0.2, pool=256, noise=1.0, bias=0.02, delay=2, push=0.4),
    'exam': dict(model=0.3, pool=256, noise=2.0, bias=0.04, delay=3, push=0.6),
}


def run(path, world, n=32, seconds=20, seed=3):
    agent = Agent(); agent.load_state_dict(torch.load(path))
    env = DuckEnv(n, seed=seed, episode=10**9, randomize=world)
    env.cmd[:] = 0.15
    obs, _ = env.observe()
    up = np.ones(n, bool); dist = np.zeros(n)
    for t in range(int(seconds / 0.02)):
        with torch.no_grad():
            a = agent.actor(agent.norm(torch.from_numpy(obs))).numpy()
        x0 = env.state[:, env._qpos][:, 0].copy()
        obs, _, _, done, _, info = env.step(a)
        env.cmd[:] = 0.15
        dist += np.where(up & ~info['fell'], env.state[:, env._qpos][:, 0] - x0, 0)
        up &= ~info['fell']
    return int(up.sum()), float(dist[up].mean()) if up.any() else 0.0


if __name__ == '__main__':
    paths = [a for a in sys.argv[1:] if a.endswith('.pt')]
    out = {}
    for name, world in WORLDS.items():
        row = {}
        for p in paths:
            row[p] = run(p, world)
        out[name] = row
        print(f'{name:22s}', '  '.join(f'{up:2d}/32 {d:4.2f} m' for up, d in row.values()), flush=True)
    if '--json' in sys.argv:
        json.dump(out, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1)
