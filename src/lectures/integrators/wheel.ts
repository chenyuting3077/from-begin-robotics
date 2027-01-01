/** One wheel, slowed down by the damping of its motor: the figure of sections 3 and 4. */
import { axes, canvas, dots, path, segment, type Box } from '../../lib/canvas';
import { YELLOW } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import { spread, type Point } from '../../lib/svg';
import { METHODS, type Dynamics } from './integrators';
import { key } from './tip';

/** Inertia of the wheel with its motor (kg·m²), and the damping coefficient of lecture 1 (Nm·s/rad). */
export const INERTIA = 0.0109, KD = 1;
const RATE = KD / INERTIA, START = 10;
const slow: Dynamics = ([v]) => [-RATE * v];

interface Curve { name: string; color: string; implicit: boolean; next: (track: number[], h: number) => number }
const method = (i: number): Curve => ({ ...METHODS[i], next: (track, h) => METHODS[i].step(slow, [track[track.length - 1]], h)![0] });
/** The loop of lecture 1 reads the sensors after a step, so its torque uses the speed from one step earlier. */
const loop: Curve = { name: 'Torque from the speed of one step ago', color: YELLOW, implicit: false, next: (track, h) => track[track.length - 1] - h * RATE * (track[track.length - 2] ?? track[0]) };
const SETS = { late: [method(0), loop], implicit: [method(0), method(3)] };
export type WheelSet = keyof typeof SETS;

const track = (c: Curve, h: number, n: number) => { const list = [START]; for (let k = 0; k < n; k++) list.push(c.next(list, h)); return list; };
const verdict = (c: Curve, h: number) => {
  const list = track(c, h, 400);
  if (Math.abs(list[400]) > 0.99 * START) return 'grows';
  return list.some(v => v < -1e-6) ? 'overshoots, then stops' : 'stops';
};

export function listWheel(set: WheelSet) {
  const h = +input('wdt').value / 1000;
  $('wdtv').textContent = `${input('wdt').value} ms`;
  $('wheelRows').replaceChildren(...SETS[set].map(c => {
    const row = document.createElement('p'), name = document.createElement('span'), b = document.createElement('b');
    name.textContent = t(c.name);
    b.textContent = t(verdict(c, h));
    row.append(key(c), name, b);
    return row;
  }));
}

export function drawWheel(set: WheelSet) {
  const { g, w, h: height } = canvas('wheelPlot'), box: Box = { l: 46, r: w - 18, t: 14, b: height - 44 }, h = +input('wdt').value / 1000, span = Math.max(0.1, h * 8);
  const X = (s: number) => box.l + (s / span) * (box.r - box.l), Y = (v: number) => box.t + ((20 - v) / 40) * (box.b - box.t);
  axes(g, box, spread(0, 4, 4).map(k => [X((span * k) / 4), Math.round((span * 1000 * k) / 4)]), [-20, -10, 0, 10, 20].map(v => [Y(v), signed(v)]));
  g.fillText(t('time (ms)'), (box.l + box.r) / 2, box.b + 26);
  g.save();
  g.beginPath(); g.rect(box.l, box.t, box.r - box.l, box.b - box.t); g.clip();
  g.strokeStyle = '#666'; g.lineWidth = 1;
  segment(g, [box.l, Y(0)], [box.r, Y(0)]);
  g.globalAlpha = 0.5;
  path(g, { color: '#8a8a8a' }, spread(0, span, 200).map((s): Point => [X(s), Y(START * Math.exp(-RATE * s))]), 6);
  g.globalAlpha = 1;
  for (const c of SETS[set]) {
    const points = track(c, h, Math.floor(span / h + 1e-9)).map((v, k): Point => [X(k * h), Y(Math.max(-1e4, Math.min(1e4, v)))]);
    path(g, c, points);
    dots(g, c, points);
  }
  g.restore();
}
