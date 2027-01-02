/** The 2D figures of lecture 10: one round of training as a grid, and what the policy sees against the truth. */
import { axes, canvas, path, segment } from '../../lib/canvas';
import { label } from '../../lib/figure';
import { ACTION, GOOD, OBS, OTHER } from '../rl/colors';
import { random } from '../rl/sim';
import { RUNS } from './runs';

type Point = [number, number];
const MUTE = '#a3a3a3';
const stiffness = (() => { const r = random(5); return Array.from({ length: 512 }, () => 0.8 + 0.4 * r.uniform()); })();

/** Section 4: rows are ducks, columns are steps, and the shade of a row is the motor stiffness of its duck; below, the time of training for one real duck against the simulation. */
export function drawBatch() {
  const { g, w, h } = canvas('batchFig'), rows = 40, left = 70, right = w - 80, top = 24, gridH = h * 0.6, cw = (right - left) / 24, rh = gridH / (rows + 1.5);
  label(g, '24 steps of 20 ms', [(left + right) / 2, 10], MUTE, 'center');
  for (let i = 0; i < rows; i++) {
    const k = stiffness[i], y = top + (i < rows - 2 ? i : i + 1.5) * rh, duck = i < rows - 2 ? i : 510 + (i - rows + 2);
    g.fillStyle = '#d4d4d4'; g.globalAlpha = 0.15 + 0.85 * (k - 0.8) / 0.4;
    for (let j = 0; j < 24; j++) g.fillRect(left + j * cw + 0.5, y + 0.5, cw - 1, rh - 1);
    g.globalAlpha = 1;
    if (duck === 0 || duck === 511) label(g, `duck ${duck + 1}`, [left - 8, y + rh / 2], MUTE, 'right');
  }
  label(g, '⋮', [(left + right) / 2, top + (rows - 2 + 0.75) * rh], MUTE, 'center');
  label(g, 'stiffness', [right + 8, top + 6], MUTE, 'left', 76);
  [['−20 %', 0.15], ['+20 %', 1]].forEach(([text, alpha], i) => {
    g.fillStyle = '#d4d4d4'; g.globalAlpha = alpha as number; g.fillRect(right + 8, top + 18 + 18 * i, 12, 12); g.globalAlpha = 1;
    label(g, text as string, [right + 26, top + 24 + 18 * i], MUTE, 'left', 50);
  });
  // the time of the same number of steps for one duck, walking in real time, against the simulation
  const y0 = top + gridH + 34, bar = 18, days = RUNS.steps * 0.02 / 86400, hours = RUNS.wall / 3600, longest = right - left;
  label(g, `${(RUNS.steps / 1e6).toFixed(0)} million steps of training`, [left, y0 - 14], '#fff', 'left');
  g.fillStyle = OTHER; g.fillRect(left, y0, longest, bar);
  label(g, `one real duck, walking: ${days.toFixed(0)} days`, [left, y0 + bar + 12], OTHER, 'left');
  g.fillStyle = GOOD; g.fillRect(left, y0 + bar + 26, Math.max(3, longest * hours / (days * 24)), bar);
  label(g, `512 ducks in the simulator: ${hours < 1 ? `${Math.round(hours * 60)} min` : `${Math.floor(hours)} h ${Math.round((hours % 1) * 60)} min`}`, [left, y0 + 2 * bar + 38], GOOD, 'left');
}

/** The charts show this many seconds, so that one step of 20 ms is wide enough to see. */
const WINDOW = 0.6;

export interface Trace { t: number[]; truth: number[]; seen: number[]; sent: number[]; applied: number[] }

/** Section 5: the last moments of the left knee, the true angle against what the policy sees, and the action sent against the action that arrives. */
export function drawNoise(tr: Trace) {
  const { g, w, h } = canvas('noiseChart'), l = 50, r = w - 10, n = tr.t.length;
  if (n < 2) return;
  const t1 = tr.t[n - 1], t0 = t1 - WINDOW, X = (t: number) => l + ((r - l) * (t - t0)) / WINDOW;
  const a = { l, r, t: 8, b: h / 2 - 10 }, b = { l, r, t: h / 2 + 8, b: h - 22 };
  const span = (xs: number[]) => { const lo = Math.min(...xs), hi = Math.max(...xs), m = Math.max(0.05, (hi - lo) * 0.1); return [lo - m, hi + m]; };
  const [al, ah] = span([...tr.truth, ...tr.seen]), [bl, bh] = span([...tr.sent, ...tr.applied]);
  const Ya = (v: number) => a.b - ((v - al) / (ah - al)) * (a.b - a.t), Yb = (v: number) => b.b - ((v - bl) / (bh - bl)) * (b.b - b.t);
  axes(g, a, [], []);
  axes(g, b, [], []);
  label(g, 'angle', [l - 8, (a.t + a.b) / 2 - 8], MUTE, 'right');
  label(g, 'rad', [l - 8, (a.t + a.b) / 2 + 8], MUTE, 'right');
  label(g, 'action', [l - 8, (b.t + b.b) / 2], MUTE, 'right');
  g.save(); g.beginPath(); g.rect(l, 0, r - l, h); g.clip();
  path(g, { color: '#fff' }, tr.t.map((t, i) => [X(t), Ya(tr.truth[i])] as Point));
  g.fillStyle = OBS;
  tr.t.forEach((t, i) => { g.beginPath(); g.arc(X(t), Ya(tr.seen[i]), 2.2, 0, 2 * Math.PI); g.fill(); });
  const steps = (ys: number[]) => tr.t.flatMap((t, i) => [[X(t - 0.02), Yb(ys[i])], [X(t), Yb(ys[i])]] as Point[]);
  path(g, { color: ACTION }, steps(tr.sent));
  g.setLineDash([5, 4]); path(g, { color: ACTION }, steps(tr.applied), 2); g.setLineDash([]);
  g.restore();
  g.strokeStyle = '#555'; g.lineWidth = 1;
  segment(g, [r, a.t], [r, b.b]);
  label(g, 'now', [r - 4, h - 12], MUTE, 'right');
  label(g, `${WINDOW} s ago`, [l, h - 12], MUTE, 'left');
}
