"""Packs a trained 3DGS .ply into the compact .gsb file the lecture pages load: half-precision scales, 8-bit rotations, colours and SH weights. Usage: python3 scripts/ply-to-gsb.py in.ply out.gsb [--sh]"""
import struct
import sys

import numpy as np

C0 = 0.28209479177387814


def read_ply(path):
    with open(path, 'rb') as f:
        names, n = [], 0
        while (line := f.readline().decode().strip()) != 'end_header':
            parts = line.split()
            if parts[:2] == ['element', 'vertex']:
                n = int(parts[2])
            elif parts[0] == 'property':
                if parts[1] != 'float':
                    raise SystemExit(f'only float properties are supported, got {line}')
                names.append(parts[2])
        data = np.frombuffer(f.read(n * 4 * len(names)), dtype='<f4').reshape(n, len(names))
    return {name: data[:, i] for i, name in enumerate(names)}, n


def main():
    src, dst, sh = sys.argv[1], sys.argv[2], '--sh' in sys.argv
    p, n = read_ply(src)
    pos = np.stack([p['x'], p['y'], p['z']], 1)
    scale = np.exp(np.stack([p[f'scale_{i}'] for i in range(3)], 1))
    rot = np.stack([p[f'rot_{i}'] for i in range(4)], 1)
    rot /= np.linalg.norm(rot, axis=1, keepdims=True)
    rgb = 0.5 + C0 * np.stack([p[f'f_dc_{i}'] for i in range(3)], 1)
    alpha = 1 / (1 + np.exp(-p['opacity']))
    rgba = np.clip(np.concatenate([rgb, alpha[:, None]], 1) * 255 + 0.5, 0, 255).astype(np.uint8)
    with open(dst, 'wb') as f:
        f.write(b'GSB2' + struct.pack('<II', n, 45 if sh else 0))
        f.write(pos.astype('<f4').tobytes())
        f.write(np.log(scale).astype('<f2').tobytes())
        f.write(np.clip(np.round(rot * 127), -127, 127).astype(np.int8).tobytes())
        f.write(rgba.tobytes())
        if sh:
            rest = np.stack([p[f'f_rest_{i}'] for i in range(45)], 1)
            lo, hi = np.percentile(rest, [0.5, 99.5], axis=0)
            rest = np.clip(rest, lo, hi)
            f.write(np.stack([lo, hi]).astype('<f4').tobytes())
            f.write(np.round((rest - lo) / np.maximum(hi - lo, 1e-8) * 255).astype(np.uint8).tobytes())
    print(f'{n} Gaussians -> {dst}')


main()
