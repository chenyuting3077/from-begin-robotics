/** A saved policy: the actor network of one training checkpoint, stored in half precision (scripts/rl/export.py). */
import { link } from '../../lib/link';

const HIDDEN = 128, OUT = 10;

export interface Policy {
  /** Writes the mean action for an observation into `out`, and keeps the activations of both hidden layers. */
  act(obs: Float32Array, out: Float32Array): void;
  /** Standard deviation of the random tries around the mean, one per action. */
  std: Float32Array;
  hidden: [Float32Array, Float32Array];
  /** The observation after normalization, as the network sees it. */
  input: Float32Array;
}

function half(bits: number) {
  const s = bits & 0x8000 ? -1 : 1, e = (bits >> 10) & 0x1f, f = bits & 0x3ff;
  if (e === 0) return s * f * 2 ** -24;
  if (e === 31) return f ? NaN : s * Infinity;
  return s * (1 + f / 1024) * 2 ** (e - 15);
}

const cache = new Map<string, Promise<Policy>>();
/** Loads `/open-duck-rl/<name>.bin` once. */
export function loadPolicy(name: string) {
  if (!cache.has(name)) cache.set(name, fetch(link(`/open-duck-rl/${name}.bin`)).then(r => r.arrayBuffer()).then(parse));
  return cache.get(name)!;
}

export function parse(buffer: ArrayBuffer): Policy {
  const bits = new Uint16Array(buffer), all = Float32Array.from(bits, half), IN = 39;
  let at = 0;
  const take = (n: number) => all.subarray(at, (at += n));
  const mu = take(IN), sd = take(IN), W1 = take(HIDDEN * IN), b1 = take(HIDDEN), W2 = take(HIDDEN * HIDDEN), b2 = take(HIDDEN), W3 = take(OUT * HIDDEN), b3 = take(OUT), std = take(OUT);
  const input = new Float32Array(IN), h1 = new Float32Array(HIDDEN), h2 = new Float32Array(HIDDEN);
  const layer = (W: Float32Array, b: Float32Array, x: Float32Array, y: Float32Array, elu: boolean) => {
    const n = x.length;
    for (let i = 0; i < y.length; i++) {
      let s = b[i];
      for (let j = 0; j < n; j++) s += W[i * n + j] * x[j];
      y[i] = elu && s < 0 ? Math.exp(s) - 1 : s;
    }
  };
  return {
    std, input, hidden: [h1, h2],
    act(obs, out) {
      for (let i = 0; i < IN; i++) input[i] = Math.max(-5, Math.min(5, (obs[i] - mu[i]) / sd[i]));
      layer(W1, b1, input, h1, true);
      layer(W2, b2, h1, h2, true);
      layer(W3, b3, h2, out, false);
    },
  };
}
