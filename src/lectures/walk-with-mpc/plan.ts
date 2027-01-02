/** Footsteps, support polygons and the ZMP plan of lectures 5 and 7, for a gait the duck's motors can follow. Usage: const s = schedule(DUCK_GAIT); s.pushAt(t, place) */
import { GRAVITY } from '../walking/gait';

export type Point = [x: number, y: number];
export type State = number[];
export interface Edge { a: Point; b: number }
export interface DuckGait {
  step: number; spacing: number;
  single: number; double: number; start: number;
  height: number; lift: number;
  /** The part of the sole the ZMP may use, around its middle (m). */
  foot: { length: number; width: number };
}

export const DUCK_GAIT: DuckGait = { step: 0.03, spacing: 0.18, single: 0.2, double: 0.08, start: 0.4, height: 0.2, lift: 0.02, foot: { length: 0.08, width: 0.035 } };
export const DT = 0.02;

export function schedule(g: DuckGait) {
  const T = g.single + g.double, omega = Math.sqrt(GRAVITY / g.height), C = Math.cosh(omega * DT), S = Math.sinh(omega * DT);
  const A = [[C, S / omega], [omega * S, C]], B = [1 - C, -omega * S];
  const next = (x: State, p: Point): State => {
    const out = [0, 0, 0, 0];
    for (const k of [0, 1]) {
      out[k] = A[0][0] * x[k] + A[0][1] * x[k + 2] + B[0] * p[k];
      out[k + 2] = A[1][0] * x[k] + A[1][1] * x[k + 2] + B[1] * p[k];
    }
    return out;
  };
  /** Where foot `j` lands: even j left, odd j right; foot −1 is the right foot at the start. */
  const foothold = (j: number, shift: Point = [0, 0]): Point => [Math.max(0, j) * g.step + shift[0], (((j % 2) + 2) % 2 ? -1 : 1) * (g.spacing / 2) + shift[1]];
  const phase = (t: number) => {
    if (t < g.start) return { k: -1, both: true, part: t / g.start, into: t };
    const s = t - g.start, k = Math.floor(s / T + 1e-9), into = s - k * T;
    return into < g.single ? { k, both: false, part: 0, into } : { k, both: true, part: (into - g.single) / g.double, into };
  };
  const corners = ([x, y]: Point): Point[] => [-1, 1].flatMap(i => [-1, 1].map((j): Point => [x + (i * g.foot.length) / 2, y + (j * g.foot.width) / 2]));
  const polygon = (feet: Point[]) => hull(feet.flatMap(corners));
  const feetAt = (t: number, place: (j: number) => Point): Point[] => {
    const { k, both } = phase(t);
    return k < 0 ? [place(-1), place(0)] : both ? [place(k), place(k + 1)] : [place(k)];
  };
  const feetDuring = (t: number, place: (j: number) => Point) => {
    const a = feetAt(t + 1e-9, place), b = feetAt(t + DT - 1e-9, place);
    return a.length <= b.length ? a : b;
  };
  const pushAt = (t: number, place: (j: number) => Point): Point => {
    const { k, both, part } = phase(t);
    if (k < 0) { const [r, l] = [place(-1), place(0)], m = [(r[0] + l[0]) / 2, (r[1] + l[1]) / 2]; return [m[0] + part * (l[0] - m[0]), m[1] + part * (l[1] - m[1])]; }
    const a = place(k);
    if (!both) return a;
    const b = place(k + 1);
    return [a[0] + part * (b[0] - a[0]), a[1] + part * (b[1] - a[1])];
  };
  return { g, T, omega, A, B, next, foothold, phase, polygon, feetAt, feetDuring, pushAt };
}
export type Schedule = ReturnType<typeof schedule>;

function hull(points: Point[]): Point[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Point[]) => list.reduce<Point[]>((h, q) => { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 1e-12) h.pop(); h.push(q); return h; }, []);
  const lower = half(p), upper = half([...p].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export const edges = (corners: Point[]): Edge[] => corners.map((p, i) => {
  const q = corners[(i + 1) % corners.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), a: Point = [(q[1] - p[1]) / d, -(q[0] - p[0]) / d];
  return { a, b: a[0] * p[0] + a[1] * p[1] };
});
