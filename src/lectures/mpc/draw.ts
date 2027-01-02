/** Drawings shared by the figures: the walk from above, from behind, and the side-to-side position against time. */
import { axes, canvas, disc, font, path, segment, type Box } from '../../lib/canvas';
import { arrow, label, measure, named } from '../../lib/figure';
import { signed } from '../../lib/format';
import { t as tr } from '../../lib/i18n';
import type { Point as Pt } from '../../lib/svg';
import { BODY, FOOT, OTHER, OUTSIDE, PUSH } from './colors';
import type { Plan, Run } from './control';
import { FOOT as SOLE, HEIGHT, SPACING } from '../walking/gait';
import { DT, OMEGA, advance, downTimes, feetAt, foothold, phase, polygon, type Point, type State } from './walk';

type Ctx = CanvasRenderingContext2D;
const { abs, floor, max, min } = Math, DARK = '#2b2b2b';

/** The state of a run at time `t`, between two steps exact; after the run ends, its last state. */
export function stateAt(r: Run, t: number): { x: State; p: Point; fell: boolean } {
  const k = floor(t / DT + 1e-9), last = r.pushes.length - 1;
  if (k > last) return { x: r.states[r.states.length - 1], p: r.pushes[last], fell: r.fell < Infinity };
  return { x: advance(r.states[k], r.pushes[k], t - k * DT), p: r.pushes[k], fell: t >= r.fell };
}

/** The walk from above, moving to the right. `plan` adds where the plan takes the body and the ZMPs it chose, `old` an earlier plan in grey, `trail` the body so far, `shove` an arrow for a shove. */
export function drawTop(id: string, x: State, p: Point, time: number, { plan, old, trail, shove, fell, place = foothold }: { plan?: Plan; old?: Plan; trail?: Point[]; shove?: boolean; fell?: boolean; place?: (j: number) => Point } = {}) {
  const { g, w, h } = canvas(id), k = min((h - 24) / (SPACING + 0.12), w / 0.34), mid = x[0];
  const X = (v: number) => w * 0.42 + k * (v - mid), Y = (v: number) => h / 2 - 4 - k * v;
  const sole = ([fx, fy]: Point) => { g.beginPath(); g.roundRect(X(fx - SOLE.length / 2), Y(fy + SOLE.width / 2), k * SOLE.length, k * SOLE.width, 4); };
  g.strokeStyle = '#242424'; g.lineWidth = 1;
  for (let gx = Math.ceil((mid - w / k) / 0.05) * 0.05; X(gx) < w; gx += 0.05) segment(g, [X(gx), 0], [X(gx), h]);
  const down = feetAt(time, place), { k: carrying } = phase(time);
  // only the foot that lands next is outlined: footprints of one side overlap, since a step is shorter than a foot
  g.lineWidth = 1.5; g.strokeStyle = OTHER; g.setLineDash([4, 4]);
  if (down.length === 1) { sole(place(carrying + 1)); g.stroke(); }
  g.setLineDash([]);
  if (down.length > 1) {
    const corners = polygon(down);
    g.beginPath(); corners.forEach((c, i) => (i ? g.lineTo(X(c[0]), Y(c[1])) : g.moveTo(X(c[0]), Y(c[1])))); g.closePath();
    g.fillStyle = 'rgba(118,185,0,.16)'; g.fill(); g.strokeStyle = FOOT; g.lineWidth = 1.5; g.stroke();
  }
  down.forEach(f => { sole(f); g.fillStyle = FOOT; g.fill(); });
  if (trail) path(g, { color: 'rgba(255,255,255,.35)' }, trail.map(([a, b]): Pt => [X(a), Y(b)]), 1.5);
  if (old) path(g, { color: OTHER, implicit: true }, old.body.map(([a, b]): Pt => [X(a), Y(b)]), 2);
  if (plan) {
    path(g, { color: BODY, implicit: true }, plan.body.map(([a, b]): Pt => [X(a), Y(b)]), 2);
    g.fillStyle = PUSH; plan.push.forEach(([a, b]) => disc(g, [X(a), Y(b)], 4));
  }
  const c: Pt = [X(x[0]), Y(x[1])], q: Pt = [X(p[0]), Y(p[1])];
  g.strokeStyle = fell ? OUTSIDE : '#777'; g.lineWidth = 2; segment(g, q, c);
  g.fillStyle = PUSH; disc(g, q, 6);
  g.fillStyle = fell ? OUTSIDE : BODY; disc(g, [min(w - 8, max(8, c[0])), min(h - 8, max(8, c[1]))], 8);
  named(g, '', 'c', [min(w - 20, c[0] + 20), min(h - 14, max(14, c[1] - 16))], fell ? OUTSIDE : BODY);
  named(g, '', 'p', [q[0] - 16, q[1] + 16], PUSH);
  if (shove) arrow(g, [c[0], c[1] - 14], [c[0], c[1] - 60], OUTSIDE);
  label(g, `t = ${time.toFixed(2)} s`, [10, 14], OTHER, 'left');
  if (fell) label(g, 'fell', [w - 10, 14], OUTSIDE, 'right');
  arrow(g, [w - 60, h - 14], [w - 10, h - 14], OTHER);
  label(g, 'forward', [w - 66, h - 14], OTHER, 'right');
  arrow(g, [16, h - 10], [16, h - 46], OTHER);
  label(g, 'left', [24, h - 38], OTHER, 'left');
  return { X, Y };
}

/** The walk from behind: the body on top of the push, and how it accelerates. The robot's left is on the left. */
export function drawBack(id: string, x: State, p: Point, time: number, fell: boolean) {
  const { g, w, h } = canvas(id), k = min(w / 0.36, (h - 50) / (HEIGHT + 0.02)), ground = h - 30;
  const X = (y: number) => w / 2 - k * y, Z = (z: number) => ground - k * z;
  g.strokeStyle = '#444'; g.lineWidth = 1.5; segment(g, [0, ground], [w, ground]);
  const down = feetAt(time);
  [-1, 0].forEach(j => {
    const f = foothold(j), on = down.some(d => d[1] === f[1]), y0 = X(f[1] + SOLE.width / 2);
    g.fillStyle = on ? FOOT : DARK; g.fillRect(y0, ground - (on ? 6 : 26), k * SOLE.width, 6);
    label(g, j ? 'right foot' : 'left foot', [X(f[1]), ground + 16], on ? FOOT : OTHER);
  });
  const c: Pt = [min(w - 14, max(14, X(x[1]))), Z(HEIGHT)], q: Pt = [X(p[1]), ground];
  g.strokeStyle = '#777'; g.lineWidth = 2; segment(g, q, c);
  g.fillStyle = PUSH; disc(g, q, 6);
  g.fillStyle = fell ? OUTSIDE : BODY; disc(g, c, 10);
  named(g, '', 'p', [q[0], ground - 20], PUSH);
  named(g, '', 'c', [max(14, min(w - 14, c[0])), c[1] - 24], fell ? OUTSIDE : BODY);
  const a = OMEGA * OMEGA * (x[1] - p[1]), len = max(-140, min(140, -a * 18));
  const tip = max(34, min(w - 34, c[0] + len + Math.sign(len) * 14));
  if (abs(tip - c[0]) > 20) { arrow(g, [c[0] + Math.sign(len) * 14, c[1]], [tip, c[1]], fell ? OUTSIDE : BODY); named(g, '', 'c', [tip + Math.sign(len) * 16, c[1] + 2], fell ? OUTSIDE : BODY, true); }
  measure(g, [q[0], ground - 40], [c[0], ground - 40]);
  if (abs(c[0] - q[0]) > 60) label(g, 'c − p', [(q[0] + c[0]) / 2, ground - 54], OTHER);
  label(g, `t = ${time.toFixed(2)} s`, [10, 14], OTHER, 'left');
  if (fell) label(g, 'fell', [w - 10, 14], OUTSIDE, 'right');
}

/** A chart of the side-to-side position against time. */
export function lane(id: string, from: number, to: number, { lo = -0.12, hi = 0.12, top = 30 } = {}) {
  const { g, w, h } = canvas(id), box: Box = { l: 44, r: w - 14, t: top, b: h - 40 };
  const X = (t: number) => box.l + ((box.r - box.l) * (t - from)) / (to - from), Y = (y: number) => box.b - ((box.b - box.t) * (y - lo)) / (hi - lo);
  const ticks: number[] = [];
  const every = to - from > 1.5 ? 0.4 : 0.2;
  for (let s = Math.ceil(from / every - 1e-9) * every; s <= to + 1e-9; s += every) ticks.push(s);
  axes(g, box, ticks.map(s => [X(s), `${signed(+s.toFixed(1))}`]), [-0.08, 0, 0.08].map(y => [Y(y), signed(100 * y)]));
  g.font = font(12); g.fillStyle = '#a3a3a3'; g.textAlign = 'right'; g.textBaseline = 'middle';
  g.fillText(tr('time (s)'), box.r, box.b + 30);
  g.save(); g.translate(12, (box.t + box.b) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText(tr('← right   side (cm)   left →'), 0, 0); g.restore();
  return { g, w, h, box, X, Y, from, to, lo, hi };
}
export type Lane = ReturnType<typeof lane>;

/** Green bands while each foot is on the ground, one foot wide. */
export function feetBands(l: Lane, place: (j: number) => Point = foothold) {
  const { g, X, Y, from, to } = l;
  g.fillStyle = 'rgba(118,185,0,.28)';
  for (let j = -1; j < 40; j++) {
    const [a, b] = downTimes(j), y = place(j)[1];
    if (b < from || a > to) continue;
    g.fillRect(X(max(a, from)), Y(y + SOLE.width / 2), X(min(b, to)) - X(max(a, from)), Y(y - SOLE.width / 2) - Y(y + SOLE.width / 2));
  }
}

/** The body position of a run, up to `until`, with an orange cross where it fell. */
export function bodyLine(l: Lane, r: Run, until: number, color = BODY, dashed = false) {
  const pts: Pt[] = [];
  for (let s = l.from; s <= min(until, l.to) + 1e-9; s += DT / 2) { const y = stateAt(r, s).x[1]; if (y > 0.2 || y < -0.2) break; pts.push([l.X(s), l.Y(y)]); }
  l.g.save(); l.g.beginPath(); l.g.rect(l.box.l, l.box.t - 6, l.box.r - l.box.l, l.box.b - l.box.t + 12); l.g.clip();
  path(l.g, { color, implicit: dashed }, pts, 2.5);
  l.g.restore();
  if (r.fell <= until && r.fell <= l.to && color === BODY) {
    const y = max(l.lo, min(l.hi, stateAt(r, r.fell).x[1])), at: Pt = [l.X(r.fell), l.Y(y)];
    cross(l.g, at); label(l.g, 'fell', [at[0] - 10, at[1] + (y > 0 ? 14 : -14)], OUTSIDE, 'right');
  }
}

/** The pushes of a run as steps, up to `until`. */
export function pushLine(l: Lane, pushes: Point[], t0: number, until: number, color = PUSH, dashed = false) {
  const pts: Pt[] = [];
  pushes.forEach((p, i) => { const a = t0 + i * DT; if (a > until || a > l.to) return; const y = max(l.lo - 0.01, min(l.hi + 0.01, p[1])); pts.push([l.X(max(a, l.from)), l.Y(y)], [l.X(min(a + DT, until, l.to)), l.Y(y)]); });
  path(l.g, { color, implicit: dashed }, pts, 2);
}

export function cross(g: Ctx, [x, y]: Pt) {
  g.strokeStyle = OUTSIDE; g.lineWidth = 3;
  segment(g, [x - 6, y - 6], [x + 6, y + 6]); segment(g, [x - 6, y + 6], [x + 6, y - 6]);
}

/** A vertical line at the time now. */
export function cursor(l: Lane, t: number, text = 'now') {
  const { g, X, box } = l;
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.setLineDash([6, 3]); segment(g, [X(t), box.t], [X(t), box.b]); g.setLineDash([]);
  if (text) { const end = X(t) > box.r - 50; label(g, text, [X(t) + (end ? -4 : 4), box.b - 8], BODY, end ? 'right' : 'left'); }
}
