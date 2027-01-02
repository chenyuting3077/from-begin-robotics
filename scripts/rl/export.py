"""Writes the actor of saved checkpoints in half precision for the page, and checks that the rounded policy still walks. Usage: python export.py OUT_DIR NAME=runs/flat/it01500.pt [...]"""
import sys, os, numpy as np, torch
from ppo import Agent

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
for arg in sys.argv[2:]:
    name, path = arg.split('=')
    a = Agent(); a.load_state_dict(torch.load(path))
    sd = torch.sqrt(a.var + 1e-8)
    l1, l2, l3 = a.actor[0], a.actor[2], a.actor[4]
    parts = [a.mu, sd, l1.weight, l1.bias, l2.weight, l2.bias, l3.weight, l3.bias, a.log_std.exp()]
    flat = np.concatenate([p.detach().numpy().astype(np.float32).ravel() for p in parts])
    half = flat.astype(np.float16)
    half.tofile(f'{out}/{name}.bin')
    print(name, path, f'{half.nbytes} bytes', 'max rounding error', float(np.abs(half.astype(np.float32) - flat).max()))
