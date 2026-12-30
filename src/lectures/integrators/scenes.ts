/** Everything drawn on the canvases, except the wheel. */
import { axes, canvas, disc, dots, font, niceTicks, path, segment, type Box } from '../../lib/canvas';
import { YELLOW } from '../../lib/colors';
import { input } from '../../lib/dom';
import { num, pow, signed } from '../../lib/format';
import { t as say } from '../../lib/i18n';
import type { Point } from '../../lib/svg';
import { METHODS } from './integrators';
import { DTS, END, orderData, sim } from './simulation';
import { G } from './systems';
import { hideTip, showTip, type Pointer } from './tip';

const { sin, cos, abs, min, max } = Math;
const GREY = '#a3a3a3';

/** Where the pointer is over each canvas, or null. */
export const hover: { orderPlot: Pointer | null; energy: Pointer | null } = { orderPlot: null, energy: null };

/** The leg, one copy per method: thigh, calf and wheel. */
export function drawLeg() {
  const { g, w, h } = canvas('legPlot'), k = min(w, h) * 0.2, o: Point = [w / 2, h * 0.5];
  g.lineCap = 'round';
  for (const { m, run } of sim.visible) {
    const [a, , b] = run.x, p: Point = [o[0] + k * sin(a), o[1] + k * cos(a)], q: Point = [p[0] + k * sin(b), p[1] + k * cos(b)];
    g.globalAlpha = run.dead ? 0.25 : 0.9;
    path(g, { color: m.color }, [o, p], 12);
    path(g, { color: m.color }, [p, q], 8);
    g.fillStyle = '#111'; g.strokeStyle = m.color; g.lineWidth = 4;
    disc(g, q, k * 0.36, true);
    g.fillStyle = m.color;
    disc(g, q, 4);
    g.globalAlpha = 1;
  }
  g.lineCap = 'butt';
  g.fillStyle = GREY;
  disc(g, o, 7);
  g.font = font(14); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(`t = ${sim.time.toFixed(2)} s`, 18, h - 18);
}

/** The robot as a pictogram, with its body at `at`. */
function robotAt(g: CanvasRenderingContext2D, [x, y]: Point, color: string, solid: boolean) {
  g.fillStyle = solid ? color : '#111'; g.strokeStyle = color; g.lineWidth = 2;
  path(g, { color }, [[x - 2, y], [x + 9, y + 15], [x, y + 28]], 3);
  g.beginPath(); g.roundRect(x - 16, y - 9, 30, 17, 4); g.fill(); g.stroke();
  disc(g, [x, y + 28], 7, true);
}

export const FALL_DTS = [0.02, 0.05, 0.1, 0.2], FALL_END = 0.4;
/** The falling robot at time T, exact and stepped, next to its speed plot. */
export function drawFall(T: number) {
  const { g, w, h } = canvas('fallPlot'), dt = FALL_DTS[+input('bdt').value], orange = METHODS[0].color, pad = 24, top = 116, bottom = h - 150;
  const exact = (t: number) => (G * t * t) / 2;
  const stepped = (t: number) => { const k = Math.floor(t / dt + 1e-9); return (G * dt * dt * k * (k - 1)) / 2 + G * k * dt * (t - k * dt); };
  // fall
  const D = (d: number) => top + (d / exact(FALL_END)) * (bottom - top), gap = min(84, max(64, w * 0.15)), xs = [pad + 24, pad + 24 + gap];
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = font(14);
  const falls: [(t: number) => number, string, string][] = [[exact, GREY, 'exact'], [stepped, orange, 'stepped']];
  falls.forEach(([d, color, name], i) => {
    g.strokeStyle = '#2c2c2c'; g.lineWidth = 1;
    segment(g, [xs[i], top], [xs[i], bottom]);
    g.globalAlpha = 0.3;
    for (let t = 0; t < T - 1e-9; t += dt) robotAt(g, [xs[i], D(d(t))], color, false);
    g.globalAlpha = 1;
    robotAt(g, [xs[i], D(d(T))], color, true);
    g.fillStyle = '#d9d9d9';
    g.fillText(say(name), xs[i], top - 26);
  });
  // speed plot
  const box: Box = { l: xs[1] + gap + 12, r: w - pad, t: top, b: bottom };
  const X = (t: number) => box.l + (t / FALL_END) * (box.r - box.l), Y = (v: number) => box.b - (v / (G * FALL_END)) * (box.b - box.t);
  g.font = font(12);
  axes(g, box, [0, 0.1, 0.2, 0.3, 0.4].map(t => [X(t), t.toFixed(1)]), [0, 1, 2, 3].map(v => [Y(v), v]));
  g.fillText(say('time (s)'), (box.l + box.r) / 2, box.b + 26);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = font(14);
  g.fillText(say('speed (m/s)'), box.l, top - 26);
  g.fillStyle = YELLOW;
  g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(T), Y(G * T)); g.lineTo(X(T), Y(0)); g.fill();
  g.strokeStyle = '#111'; g.lineWidth = 2;
  for (let k = 0; k * dt < T - 1e-9; k++) {
    const a = X(k * dt), b = X(min(T, (k + 1) * dt)), y = Y(G * k * dt);
    g.fillStyle = orange;
    g.fillRect(a, y, b - a, box.b - y);
    g.strokeRect(a, y, b - a, box.b - y);
  }
  g.strokeStyle = '#fff';
  segment(g, [X(0), Y(0)], [X(T), Y(G * T)]);
  // totals
  const totals: [string, string, number][] = [[GREY, 'Exact', exact(T)], [orange, 'Stepped', stepped(T)], [YELLOW, 'Error', exact(T) - stepped(T)]];
  totals.forEach(([color, name, v], i) => {
    const x = pad + (i * (w - 2 * pad)) / 3, y = h - 48;
    g.fillStyle = color; g.fillRect(x, y - 11, 12, 12);
    g.font = font(14); g.fillStyle = GREY; g.fillText(say(name), x + 20, y);
    g.font = font(18, '700'); g.fillStyle = '#fff'; g.fillText(v.toFixed(2) + ' m', x + 20, y + 25);
  });
}

export function drawEnergy() {
  const { g, w, h } = canvas('energy'), box: Box = { l: 66, r: w - 16, t: 8, b: h - 24 }, list = sim.visible, errors = list.flatMap(({ run }) => run.log.map(([, e]) => e));
  let lo = errors.reduce((a, b) => min(a, b), 0), hi = errors.reduce((a, b) => max(a, b), 0);
  if (hi - lo < 1e-13) { lo = -1e-6; hi = 1e-6; }
  const pad = (hi - lo) * 0.08;
  lo -= pad; hi += pad;
  const X = (t: number) => box.l + (t / END) * (box.r - box.l), Y = (e: number) => box.b - ((e - lo) / (hi - lo)) * (box.b - box.t);
  axes(g, box, [0, 2, 4, 6, 8, 10].map(t => [X(t), t + (t === 10 ? ' s' : '')]), niceTicks(lo, hi).map(v => [Y(v), num(abs(v) < (hi - lo) * 1e-9 ? 0 : v)]));
  list.forEach(({ m, run }) => path(g, m, run.log.map(([t, e]) => [X(t), Y(e)])));
  const p = hover.energy, every = max(0.01, sim.dt);
  if (!p) return;
  const k = Math.round((max(0, min(END, ((p.x - box.l) / (box.r - box.l)) * END))) / every), t = k * every;
  if (t > sim.time + 1e-9) return hideTip();
  g.strokeStyle = '#666'; g.lineWidth = 1;
  segment(g, [X(t), box.t], [X(t), box.b]);
  showTip(p, `t = ${t.toFixed(2)} s`, list.map(({ m, run }) => [m, run.log[k] ? num(run.log[k][1]) + ' J' : say('failed')]));
}

const LOW = -10, HIGH = 2;
export function drawOrder() {
  const { g, w, h } = canvas('orderPlot'), box: Box = { l: 52, r: w - 16, t: 12, b: h - 44 }, data = orderData();
  const X = (v: number) => box.l + ((Math.log10(v) + 3.08) / 1.46) * (box.r - box.l), Y = (v: number) => box.b - ((Math.log10(v) - LOW) / (HIGH - LOW)) * (box.b - box.t);
  axes(g, box, DTS.map(v => [X(v), v * 1000]), [-10, -8, -6, -4, -2, 0, 2].map(e => [Y(10 ** e), pow(e)]));
  g.fillText('Δt (ms)', (box.l + box.r) / 2, box.b + 26);
  METHODS.forEach((m, i) => {
    const points = DTS.map((v, j): Point => [X(v), Y(data[i][j])]);
    path(g, m, points);
    dots(g, m, points);
  });
  const p = hover.orderPlot;
  if (!p) return;
  const j = DTS.reduce((best, v, i) => (abs(X(v) - p.x) < abs(X(DTS[best]) - p.x) ? i : best), 0);
  g.strokeStyle = '#888'; g.lineWidth = 1;
  segment(g, [X(DTS[j]), box.t], [X(DTS[j]), box.b]);
  showTip(p, `Δt = ${DTS[j] * 1000} ms`, METHODS.map((m, i) => [m, num(data[i][j]) + ' J']));
}
