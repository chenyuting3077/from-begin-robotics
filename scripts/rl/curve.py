"""Tests every saved policy of a run as in training (random tries, speed command 0.15 m/s): 32 ducks for 10 s each; writes the mean time before a fall and the mean distance walked. Usage: python curve.py runs/flat curve.json"""
import sys, glob, json, numpy as np, torch
from duck_env import DuckEnv
from ppo import Agent

torch.manual_seed(0)
rows = []
for path in sorted(glob.glob(f'{sys.argv[1]}/it*.pt')):
    k = int(path.split('it')[-1][:-3])
    agent = Agent(); agent.load_state_dict(torch.load(path))
    env = DuckEnv(32, seed=1, episode=10**9)
    env.cmd[:] = 0.15
    obs, _ = env.observe()
    up = np.ones(32, bool); survive = np.full(32, 10.0); dist = np.zeros(32)
    for t in range(500):
        with torch.no_grad():
            a = agent.dist(torch.from_numpy(obs)).sample().numpy()
        x0 = env.state[:, env._qpos][:, 0].copy()
        obs, _, _, done, _, info = env.step(a)
        env.cmd[:] = 0.15
        moved = env.state[:, env._qpos][:, 0] - x0
        fell = info['fell'] & up
        survive[fell] = (t + 1) * 0.02
        dist += np.where(up & ~info['fell'], moved, 0)
        up &= ~info['fell']
    rows.append((k, float(survive.mean()), float(dist.mean())))
    print(k, rows[-1][1:], flush=True)
json.dump(dict(round=[r[0] for r in rows], seconds=[round(r[1], 2) for r in rows], metres=[round(r[2], 3) for r in rows]), open(sys.argv[2], 'w'), separators=(',', ':'))
