"""Splits the survival of stress.py by the delay each duck drew at the start. Usage: python bydelay.py (run from scripts/rl, needs trained .pt files)"""
import numpy as np, torch
from duck_env import DuckEnv
from ppo import Agent
from stress import WORLDS
def run(path, world, n=32, seconds=20, seed=3):
    agent = Agent(); agent.load_state_dict(torch.load(path))
    env = DuckEnv(n, seed=seed, episode=10**9, randomize=world)
    env.cmd[:] = 0.15; d0 = env.delay.copy()
    obs, _ = env.observe(); up = np.ones(n, bool)
    for t in range(int(seconds / 0.02)):
        with torch.no_grad(): a = agent.actor(agent.norm(torch.from_numpy(obs))).numpy()
        obs, _, _, done, _, info = env.step(a); env.cmd[:] = 0.15; up &= ~info['fell']
    return {int(k): f'{int(up[d0==k].sum())}/{int((d0==k).sum())}' for k in np.unique(d0)}
for w in ['delay','all of training','exam']:
    for p in ['runs/flat/it01500.pt','runs/rand2/it01500.pt']: print(w, p, run(p, WORLDS[w]))
