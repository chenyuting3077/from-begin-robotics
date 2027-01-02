"""Reduces a triangle mesh: merge vertices on a grid, then quadric decimation. Usage: from simplify import reduce; v, f = reduce(v, f, 300)"""
import numpy as np, pyfqmr


def cluster(v, f, cell):
    key = np.floor(v / cell).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    nv = inv.max() + 1
    acc = np.zeros((nv, 3)); np.add.at(acc, inv, v)
    v2 = acc / np.bincount(inv, minlength=nv)[:, None]
    f2 = inv[f]
    ok = (f2[:, 0] != f2[:, 1]) & (f2[:, 1] != f2[:, 2]) & (f2[:, 0] != f2[:, 2])
    f2 = f2[ok]
    _, first = np.unique(np.sort(f2, 1), axis=0, return_index=True)
    return v2, f2[np.sort(first)]


def reduce(v, f, target, cell=0.002):
    v, f = cluster(v, f, cell)
    if len(f) > target:
        s = pyfqmr.Simplify(); s.setMesh(v, f)
        s.simplify_mesh(target_count=target, aggressiveness=7, preserve_border=False, verbose=0)
        v, f, _ = s.getMesh()
    used = np.unique(f)
    remap = np.full(len(v), -1); remap[used] = np.arange(len(used))
    return v[used], remap[f]
