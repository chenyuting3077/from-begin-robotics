/** The 2D figures of lecture 9: the reward bars, the network, the episode charts, the clip and the training curve. */
import { axes, canvas, font, path, segment } from '../../lib/canvas';
import { label } from '../../lib/figure';
import { signed } from '../../lib/format';
import { ACTION, BAD, GOOD, OBS, OTHER, REWARD, VALUE } from './colors';
import type { Policy } from './policy';
import type { Reward } from './sim';

type Point = [number, number];
const MUTE = '#a3a3a3';

/** The terms of the reward, as the bars name them, with the key in `Reward`. */
export const TERMS: [keyof Reward, string][] = [
  ['track', 'speed tracking'], ['yaw', 'no turning'], ['gait', 'gait clock'], ['upright', 'upright'],
  ['pose', 'hip pose'], ['rate', 'smooth actions'], ['torque', 'torque'], ['fall', 'fall'], ['total', 'sum r'],
];

/** The most each term can give, drawn as the outline of its bar. */
const TOP: Partial<Record<keyof Reward, number>> = { track: 2, yaw: 0.5, gait: 0.5, total: 3 };
const two = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : signed(v.toFixed(2)));

/** Section 3: one bar per term, white when it adds and orange when it takes away, inside the outline of its largest value; the sum is the last bar. */
export function drawRewards(reward: Reward) {
  const { g, w, h } = canvas('rewardBars'), left = Math.min(200, w * 0.42), zero = left + 70, k = (w - 56 - zero) / 3, most = (zero - left - 46) / k, row = (h - 8) / TERMS.length;
  g.strokeStyle = '#555'; g.lineWidth = 1; segment(g, [zero, 2], [zero, h - 4]);
  TERMS.forEach(([key, name], i) => {
    const v = reward[key], y = 4 + row * (i + 0.5), total = key === 'total', bar = Math.max(-most, Math.min(3, v)) * k, top = TOP[key];
    if (total) { g.strokeStyle = '#555'; segment(g, [8, y - row / 2], [w - 8, y - row / 2]); }
    label(g, name, [left - 10, y], total ? REWARD : MUTE, 'right');
    if (top) { g.strokeStyle = '#777'; g.lineWidth = 1; g.strokeRect(zero + 0.5, y - row * 0.32, top * k, row * 0.64); }
    g.fillStyle = v < 0 ? BAD : REWARD; g.globalAlpha = total ? 1 : 0.85;
    g.fillRect(Math.min(zero, zero + bar), y - row * 0.32, Math.max(1, Math.abs(bar)), row * 0.64);
    g.globalAlpha = 1;
    const end = top ? Math.max(bar, top * k) : bar;
    label(g, two(v), [v < 0 ? zero + bar - 6 : zero + end + 6, y], v < 0 ? BAD : REWARD, v < 0 ? 'right' : 'left');
  });
}

const GROUPS: [string, number][] = [['gyroscope, gravity', 6], ['joint angles', 10], ['joint speeds', 10], ['previous action', 10], ['command, clock', 3]];
const JOINTS = ['hip yaw', 'hip roll', 'hip pitch', 'knee', 'ankle'];

/** Section 4: the observation, the two hidden layers and the ten outputs; each square's brightness is its value. */
export function drawNetwork(policy: Policy, mean: Float32Array, action: Float32Array, sampled: boolean) {
  const { g, w, h } = canvas('netFig'), top = 22, bottom = h - 8, inX = 136, cell = (bottom - top) / 39;
  label(g, 'observation', [inX + 10, 8], OBS, 'right');
  let at = 0;
  for (const [name, n] of GROUPS) {
    if (n > 1) label(g, name, [inX - 10, top + cell * (at + n / 2)], MUTE, 'right');
    at += n;
  }
  for (let i = 0; i < 39; i++) {
    const v = Math.min(1, Math.abs(policy.input[i]) / 2.5);
    g.fillStyle = OBS; g.globalAlpha = 0.15 + 0.85 * v;
    g.fillRect(inX, top + cell * i + 0.5, 10, cell - 1);
  }
  g.globalAlpha = 1;
  const outLeft = Math.max(inX + 150, w * 0.5), colW = (outLeft - inX - 40) / 2;
  policy.hidden.forEach((layer, L) => {
    const x0 = inX + 30 + L * colW, cols = 4, rows = 32, cw = Math.min(9, (colW - 24) / cols), ch = (bottom - top) / rows;
    label(g, L ? 'layer 2' : 'layer 1', [x0 + (cols * cw) / 2, 8], MUTE, 'center');
    for (let i = 0; i < 128; i++) {
      const v = Math.min(1, Math.max(0, (layer[i] + 1) / 3));
      g.fillStyle = '#fff'; g.globalAlpha = 0.08 + 0.8 * v;
      g.fillRect(x0 + (i % cols) * cw, top + Math.floor(i / cols) * ch + 0.5, cw - 1.5, ch - 1);
    }
    g.globalAlpha = 1;
  });
  // the ten actions: the range of random tries, the mean, and the action drawn
  const barL = outLeft + 6, barR = w - 110, mid = (barL + barR) / 2, scale = (barR - barL) / 2, row = (bottom - top) / 10;
  label(g, 'action', [mid, 8], ACTION, 'center');
  g.strokeStyle = '#555'; g.lineWidth = 1; segment(g, [mid, top], [mid, bottom]);
  for (let i = 0; i < 10; i++) {
    const y = top + row * (i + 0.5), m = Math.max(-1, Math.min(1, mean[i])), s = 2 * policy.std[i];
    g.fillStyle = OTHER; g.globalAlpha = 0.35;
    g.fillRect(mid + Math.max(-1, m - s) * scale, y - row * 0.3, (Math.min(1, m + s) - Math.max(-1, m - s)) * scale, row * 0.6);
    g.globalAlpha = 1; g.fillStyle = ACTION;
    g.fillRect(mid + m * scale - 2, y - row * 0.36, 4, row * 0.72);
    if (sampled) { g.fillStyle = '#fff'; g.fillRect(mid + action[i] * scale - 1, y - row * 0.42, 2, row * 0.84); }
    label(g, `${i < 5 ? 'L' : 'R'} ${JOINTS[i % 5]}`, [w - 4, y], MUTE, 'right');
  }
}

export interface Episode { dt: number; fell: boolean; qpos: number[][]; r: number[]; G: number[]; V: number[]; A: number[] }

function timeAxis(g: CanvasRenderingContext2D, X: (t: number) => number, end: number, y: number) {
  g.fillStyle = MUTE; g.font = font(12); g.textAlign = 'center'; g.textBaseline = 'top';
  for (let s = 0; s <= end + 1e-9; s += 0.5) if (Math.abs(s - Math.round(s)) < 1e-9) g.fillText(`${s} s`, X(s), y);
}

/** Sections 5 and 6: the episode against time, with a cursor at `now` (s). */
export function drawEpisode(id: string, e: Episode, now: number, critic: boolean) {
  const { g, w, h } = canvas(id), l = 52, r = w - 10, n = e.r.length, end = n * e.dt, X = (t: number) => l + ((r - l) * t) / end;
  const split = critic ? h * 0.62 : h * 0.42, upper = { l, r, t: 8, b: split - 10 }, lower = { l, r, t: split + 14, b: h - 22 };
  const upTop = critic ? Math.max(...e.G, ...e.V) : 2.5, upBot = critic ? Math.min(...e.G, ...e.V) : -3.5;
  const Yu = (v: number) => upper.b - ((v - upBot) / (upTop - upBot)) * (upper.b - upper.t);
  const low = critic ? Math.max(...e.A.map(Math.abs)) : Math.max(...e.G.map(Math.abs));
  const lowTop = critic ? low : Math.max(...e.G), lowBot = critic ? -low : Math.min(0, ...e.G);
  const Yl = (v: number) => lower.b - ((v - lowBot) / (lowTop - lowBot)) * (lower.b - lower.t);
  const shown = n;
  if (!critic) {
    axes(g, upper, [], [[Yu(2), '2'], [Yu(0), '0'], [Yu(-2), '−2']]);
    for (let i = 0; i < shown; i++) { g.fillStyle = e.r[i] < 0 ? BAD : REWARD; const y0 = Yu(0), y1 = Yu(e.r[i]); g.fillRect(X(i * e.dt), Math.min(y0, y1), Math.max(1, (r - l) / n - 0.5), Math.abs(y1 - y0)); }
    label(g, 'r', [12, (upper.t + upper.b) / 2], REWARD, 'center');
    axes(g, lower, [], niceLevels(lowBot, lowTop).map(v => [Yl(v), String(v)]));
    path(g, { color: REWARD, implicit: true }, e.G.slice(0, shown).map((v, i) => [X(i * e.dt), Yl(v)] as Point));
    label(g, 'G', [12, (lower.t + lower.b) / 2], REWARD, 'center');
  } else {
    axes(g, upper, [], niceLevels(upBot, upTop).map(v => [Yu(v), String(v)]));
    path(g, { color: REWARD, implicit: true }, e.G.slice(0, shown).map((v, i) => [X(i * e.dt), Yu(v)] as Point));
    path(g, { color: VALUE }, e.V.slice(0, shown).map((v, i) => [X(i * e.dt), Yu(v)] as Point), 2.5);
    axes(g, lower, [], [[Yl(0), '0']]);
    for (let i = 0; i < shown; i++) { g.fillStyle = e.A[i] < 0 ? BAD : GOOD; const y0 = Yl(0), y1 = Yl(e.A[i]); g.fillRect(X(i * e.dt), Math.min(y0, y1), Math.max(1, (r - l) / n - 0.5), Math.abs(y1 - y0)); }
    label(g, 'Â', [12, (lower.t + lower.b) / 2], MUTE, 'center');
  }
  timeAxis(g, X, end, h - 16);
  g.strokeStyle = '#fff'; g.lineWidth = 1; g.setLineDash([3, 3]); segment(g, [X(now), 4], [X(now), h - 20]); g.setLineDash([]);
  if (e.fell) label(g, 'fell', [X(end) - 4, upper.t + 8], BAD, 'right');
}

function niceLevels(lo: number, hi: number) {
  const step = [5, 10, 20, 25, 50].find(s => (hi - lo) / s <= 4) ?? 100, out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
  return out;
}

const EPS = 0.2;
/** Section 7: the objective of one action against the ratio ρ, for Â = 1 or Â = −1. */
export function drawClip(id: string, sign: 1 | -1) {
  const { g, w, h } = canvas(id), box = { l: 40, r: w - 14, t: 14, b: h - 40 }, X = (rho: number) => box.l + ((box.r - box.l) * rho) / 2, Y = (v: number) => (box.t + box.b) / 2 - ((box.b - box.t) / 4.4) * v;
  g.fillStyle = OTHER; g.globalAlpha = 0.18; g.fillRect(X(1 - EPS), box.t, X(1 + EPS) - X(1 - EPS), box.b - box.t); g.globalAlpha = 1;
  axes(g, box, [[X(0), '0'], [X(1), '1'], [X(2), '2']], [[Y(2), '2'], [Y(0), '0'], [Y(-2), '−2']]);
  const pts = (clip: boolean) => Array.from({ length: 201 }, (_, i) => {
    const rho = (2 * i) / 200, c = Math.max(1 - EPS, Math.min(1 + EPS, rho));
    return [X(rho), Y(clip ? Math.min(rho * sign, c * sign) : rho * sign)] as Point;
  });
  path(g, { color: OTHER, implicit: true }, pts(false));
  path(g, { color: '#fff' }, pts(true), 3);
  label(g, 'ρ', [box.r - 4, box.b + 26], MUTE, 'right');
  label(g, sign > 0 ? 'L (Â = 1)' : 'L (Â = −1)', [box.l + 6, box.t + 4], MUTE, 'left');
  if (sign > 0) label(g, 'flat: no more gain', [box.r - 4, Y(1 + EPS) + 16], '#fff', 'right');
  else {
    label(g, 'flat: no more gain', [box.l + 6, Y(-(1 - EPS)) + 16], '#fff', 'left');
    label(g, 'min: pulled back in full', [box.l + 6, Y(-1.85)], '#fff', 'left');
  }
}

export interface Curve { round: number[]; seconds: number[]; metres: number[] }
/** Section 8: for each saved policy, how far 32 ducks walked in 10 s, with the policies of the buttons marked. */
export function drawCurve(c: Curve, marks: number[], chosen: number) {
  const { g, w, h } = canvas('curve'), l = 50, r = w - 14, last = c.round[c.round.length - 1], X = (k: number) => l + ((r - l) * Math.log10(k + 1)) / Math.log10(last + 1);
  const b = { l, r, t: 26, b: h - 24 }, Y = (v: number) => b.b - ((b.b - b.t) * Math.max(0, v)) / 1.6;
  axes(g, b, [], [[Y(0), '0'], [Y(1.5), '1.5 m']]);
  label(g, 'distance walked in 10 s (the command gives 1.5 m)', [l, 8], REWARD, 'left');
  for (const k of marks) {
    g.strokeStyle = k === chosen ? ACTION : '#555'; g.lineWidth = k === chosen ? 2 : 1;
    segment(g, [X(k) + (k ? 0 : 1), b.t], [X(k) + (k ? 0 : 1), b.b]);
    label(g, String(k), [X(k) + (k ? 0 : 2), h - 12], k === chosen ? ACTION : MUTE, k === last ? 'right' : k ? 'center' : 'left');
  }
  path(g, { color: REWARD }, c.round.map((k, i) => [X(k), Y(c.metres[i])] as Point));
}
