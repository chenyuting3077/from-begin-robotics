/** Drawings shared by the figures: the trail chart (side to side across, time up) and the walk from behind, on the same side-to-side scale. */
import { canvas, disc, font, path, segment, type Box } from '../../lib/canvas';
import { arrow, label, measure, named } from '../../lib/figure';
import { t as tr } from '../../lib/i18n';
import type { Point as Pt } from '../../lib/svg';
import { BODY, FOOT, OTHER, OUTSIDE, PUSH } from './colors';
import type { Run } from './control';
import { FOOT as SOLE, HEIGHT } from '../walking/gait';
import { DT, OMEGA, advance, downTimes, feetAt, feetDuring, foothold, inside, type Point, type State } from './walk';

type Ctx = CanvasRenderingContext2D;
const { abs, floor, max, min, sign } = Math, AIR = '#5a5a5a';
export const FOOT_FILL = 'rgba(118,185,0,.34)', FOOT_DIM = 'rgba(118,185,0,.14)';

export function stateAt(r: Run, t: number): { x: State; p: Point; fell: boolean } {
  const k = floor(t / DT + 1e-9), last = r.pushes.length - 1;
  if (k > last) return { x: r.states[r.states.length - 1], p: r.pushes[last], fell: r.fell < Infinity };
  return { x: advance(r.states[k], r.pushes[k], t - k * DT), p: r.pushes[k], fell: t >= r.fell };
}

/** Side-to-side position across, the robot's left on the left as seen from behind, and time up. */
export interface Trail { g: Ctx; box: Box; X: (y: number) => number; Y: (t: number) => number; from: number; to: number; lo: number; hi: number }

export function trail(g: Ctx, box: Box, from: number, to: number, lo = -0.15, hi = 0.15): Trail {
  return { g, box, from, to, lo, hi, X: y => box.l + ((box.r - box.l) * (hi - y)) / (hi - lo), Y: t => box.b - ((box.b - box.t) * (t - from)) / (to - from) };
}

export function columns(id: string, n: number, top = 24, bottom = 48) {
  const { g, w, h } = canvas(id), left = 50, gap = 20, width = (w - left - 8 - gap * (n - 1)) / n;
  return { g, w, h, boxes: Array.from({ length: n }, (_, i): Box => ({ l: left + i * (width + gap), r: left + i * (width + gap) + width, t: top, b: h - bottom })) };
}

export const scale = (l: Trail) => (l.box.r - l.box.l) / (l.hi - l.lo);

export function frame(l: Trail, { ticks = true, names = true, every = 0 } = {}) {
  const { g, box, Y, X, from, to } = l, step = every || (to - from > 1.5 ? 0.4 : 0.2);
  g.lineWidth = 1; g.strokeStyle = '#262626'; g.font = font(12); g.fillStyle = '#a3a3a3'; g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let s = Math.ceil(from / step - 1e-9) * step; s <= to + 1e-9; s += step) {
    segment(g, [box.l, Y(s)], [box.r, Y(s)]);
    if (ticks) g.fillText(s.toFixed(1), box.l - 6, Y(s));
  }
  g.strokeStyle = '#333'; segment(g, [X(0), box.t], [X(0), box.b]);
  // the middle line of each foot, which the ZMP sits on when the plan of walking is followed
  g.strokeStyle = 'rgba(118,185,0,.6)'; g.setLineDash([3, 3]);
  [0, 1].forEach(j => segment(g, [X(foothold(j)[1]), box.t], [X(foothold(j)[1]), box.b]));
  g.setLineDash([]);
  if (ticks) { g.save(); g.translate(10, (box.t + box.b) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText(tr('time (s) →'), 0, 0); g.restore(); }
  if (names) {
    const half = (box.r - box.l) * 0.3;
    label(g, 'left foot', [X(foothold(0)[1]), box.b + 14], FOOT, 'center', half);
    label(g, 'right foot', [X(foothold(1)[1]), box.b + 14], FOOT, 'center', half);
    label(g, 'middle', [X(0), box.b + 30], OTHER, 'center', half);
  }
}

export function feet(l: Trail, look: (a: number, b: number) => { fill?: string; outline?: boolean } | null = () => ({ fill: FOOT_FILL }), place: (j: number) => Point = foothold, [from, to]: [number, number] = [l.from, l.to]) {
  const { g, X, Y } = l;
  from = max(from, l.from); to = min(to, l.to);
  for (let j = -1; j < 60; j++) {
    const [a0, b0] = downTimes(j), a = max(a0, from), b = min(b0, to), y = place(j)[1];
    if (b <= a) continue;
    const s = look(a, b);
    if (!s) continue;
    const x0 = X(y + SOLE.width / 2), x1 = X(y - SOLE.width / 2);
    if (s.fill) { g.fillStyle = s.fill; g.fillRect(x0, Y(b), x1 - x0, Y(a) - Y(b)); }
    if (s.outline) { g.strokeStyle = FOOT; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.strokeRect(x0, Y(b), x1 - x0, Y(a) - Y(b)); g.setLineDash([]); }
  }
}

const clipTo = (l: Trail, pad = 0) => { l.g.save(); l.g.beginPath(); l.g.rect(l.box.l - pad, l.box.t - 2, l.box.r - l.box.l + 2 * pad, l.box.b - l.box.t + 4); l.g.clip(); };

export function body(l: Trail, r: Run, until: number, color = BODY, dashed = false) {
  const pts: Pt[] = [];
  for (let s = max(0, l.from); s <= min(until, l.to) + 1e-9; s += DT / 2) { const y = stateAt(r, s).x[1]; pts.push([l.X(y), l.Y(s)]); if (abs(y) > 0.3) break; }
  clipTo(l, 6); path(l.g, { color, implicit: dashed }, pts, 2.5); l.g.restore();
  if (color === BODY && r.fell <= until && r.fell <= l.to && r.fell >= l.from) cross(l.g, [l.X(max(l.lo, min(l.hi, stateAt(r, r.fell).x[1]))), l.Y(r.fell)]);
}

export function planned(l: Trail, pts: Point[], t0: number, color = BODY, dots = false) {
  const at = pts.map((b, i): Pt => [l.X(b[1]), l.Y(t0 + i * DT)]).filter((_, i) => t0 + i * DT <= l.to + 1e-9);
  clipTo(l, 6); path(l.g, { color, implicit: true }, at, 2.2);
  if (dots) { l.g.fillStyle = color; at.forEach((p, i) => disc(l.g, p, i ? 2.4 : 5)); }
  l.g.restore();
}

/** Each ZMP as a short bar for the 20 ms it is used, orange where no foot is under it; a jump is a gap, not a line. */
export function zmps(l: Trail, pushes: Point[], t0: number, until = Infinity, color = PUSH) {
  const { g, X, Y } = l;
  g.lineWidth = 3.5; g.lineCap = 'butt';
  pushes.forEach((p, i) => {
    const a = t0 + i * DT, b = min(a + DT, until, l.to);
    if (b <= max(a, l.from)) return;
    const y = max(l.lo, min(l.hi, p[1])), off = color === PUSH && !inside(p, feetDuring(a));
    g.strokeStyle = g.fillStyle = off ? OUTSIDE : color;
    segment(g, [X(y), Y(max(a, l.from)) - 0.5], [X(y), Y(b) + 0.5]);
    // a ZMP beyond the chart gets a mark on the edge that points on, toward where it is
    if (y !== p[1]) { const x = X(y), d = p[1] > 0 ? -1 : 1, m = (Y(max(a, l.from)) + Y(b)) / 2; g.beginPath(); g.moveTo(x + 7 * d, m); g.lineTo(x, m - 5); g.lineTo(x, m + 5); g.fill(); }
  });
}

export function cross(g: Ctx, [x, y]: Pt) {
  g.strokeStyle = OUTSIDE; g.lineWidth = 3;
  segment(g, [x - 6, y - 6], [x + 6, y + 6]); segment(g, [x - 6, y + 6], [x + 6, y - 6]);
}

export function now(l: Trail, t: number, text = 'now') {
  const { g, Y, box } = l;
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.setLineDash([6, 3]); segment(g, [box.l, Y(t)], [box.r, Y(t)]); g.setLineDash([]);
  if (text) label(g, text, [box.r - 2, Y(t) + 10], BODY, 'right');
}

/** The walk from behind, above a trail and on its scale across (and upward, unless `up` gives fewer pixels per metre): the ground at `ground`, the feet, the body on top of the ZMP and its acceleration. */
export function back(l: Trail, ground: number, x: State, p: Point, time: number, fell: boolean, { accel = true, gap = true, up = scale(l) } = {}) {
  const { g, X, box } = l, k = scale(l), Z = (z: number) => ground - up * z;
  g.strokeStyle = '#444'; g.lineWidth = 1.5; segment(g, [box.l, ground], [box.r, ground]);
  const down = feetAt(time);
  [0, 1].forEach(j => {
    const f = foothold(j), on = down.some(d => d[1] === f[1]), x0 = X(f[1] + SOLE.width / 2);
    g.fillStyle = on ? FOOT : AIR; g.fillRect(x0, ground - (on ? 5 : 18), k * SOLE.width, 5);
  });
  const c: Pt = [max(box.l + 8, min(box.r - 8, X(x[1]))), Z(HEIGHT)], q: Pt = [X(p[1]), ground];
  g.strokeStyle = fell ? OUTSIDE : '#777'; g.lineWidth = 2; segment(g, q, c);
  g.fillStyle = PUSH; disc(g, q, 5);
  g.fillStyle = fell ? OUTSIDE : BODY; disc(g, c, 8);
  named(g, '', 'c', [c[0] + (c[0] > (box.l + box.r) / 2 ? -18 : 18), c[1] - 12], fell ? OUTSIDE : BODY);
  if (accel) {
    const a = OMEGA * OMEGA * (x[1] - p[1]), raw = -a * 14, len = sign(raw) * max(26, min(110, abs(raw))), tip = max(box.l + 20, min(box.r - 20, c[0] + len + sign(len) * 10));
    if (abs(len) > 1) { arrow(g, [c[0] + sign(len) * 10, c[1] + 22], [tip, c[1] + 22], fell ? OUTSIDE : BODY); named(g, '', 'c', [tip + sign(len) * 12, c[1] + 22], fell ? OUTSIDE : BODY, true); }
  }
  if (gap && abs(c[0] - q[0]) > 50) { measure(g, [q[0], ground - 22], [c[0], ground - 22]); label(g, 'c − p', [(q[0] + c[0]) / 2, ground - 34], OTHER); }
}
