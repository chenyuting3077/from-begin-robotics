/** The walk that MPC controls: the linear inverted pendulum of lecture 5, its footsteps, and where the ground can push. */
import { DEFAULT, FOOT, GRAVITY, HEIGHT, SPACING, stepTime } from '../walking/gait';

export type Point = [x: number, y: number];
export type State = number[];
/** One side of a support polygon: a·p ≤ b, with a of length 1 pointing out. */
export interface Edge { a: Point; b: number }

export const DT = 0.02;
export const OMEGA = Math.sqrt(GRAVITY / HEIGHT);
export const GAIT = DEFAULT, STEP_TIME = stepTime(GAIT);
export const START = 0.2;
/** The body counts as fallen when it leans this far from the push (m), 30° from upright. */
export const FALLEN = HEIGHT * Math.tan(Math.PI / 6);
const C = Math.cosh(OMEGA * DT), S = Math.sinh(OMEGA * DT);
export const A = [[C, S / OMEGA], [OMEGA * S, C]], B = [1 - C, -OMEGA * S];

export const next = (x: State, p: Point): State => {
  const out = [0, 0, 0, 0];
  for (const k of [0, 1]) {
    out[k] = A[0][0] * x[k] + A[0][1] * x[k + 2] + B[0] * p[k];
    out[k + 2] = A[1][0] * x[k] + A[1][1] * x[k + 2] + B[1] * p[k];
  }
  return out;
};

/** Where foot `j` lands: foot 0 is the left foot, which carries the first step; foot −1 is the right foot beside it at the start. */
export const foothold = (j: number, shift: Point = [0, 0]): Point => [Math.max(0, j) * GAIT.step + shift[0], (j % 2 ? -1 : 1) * (SPACING / 2) + shift[1]];

export function phase(t: number) {
  if (t < START) return { k: -1, both: true, part: t / START };
  const s = t - START, k = Math.floor(s / STEP_TIME + 1e-9), into = s - k * STEP_TIME;
  return into < GAIT.single ? { k, both: false, part: 0 } : { k, both: true, part: (into - GAIT.single) / GAIT.double };
}

const corners = ([x, y]: Point): Point[] => [-1, 1].flatMap(i => [-1, 1].map((j): Point => [x + (i * FOOT.length) / 2, y + (j * FOOT.width) / 2]));

function hull(points: Point[]): Point[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Point[]) => list.reduce<Point[]>((h, q) => { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 1e-12) h.pop(); h.push(q); return h; }, []);
  const lower = half(p), upper = half([...p].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export const polygon = (feet: Point[]) => hull(feet.flatMap(corners));

export const edges = (corners: Point[]): Edge[] => corners.map((p, i) => {
  const q = corners[(i + 1) % corners.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), a: Point = [(q[1] - p[1]) / d, -(q[0] - p[0]) / d];
  return { a, b: a[0] * p[0] + a[1] * p[1] };
});

export function feetAt(t: number, place: (j: number) => Point = foothold): Point[] {
  const { k, both } = phase(t);
  return k < 0 ? [place(-1), place(0)] : both ? [place(k), place(k + 1)] : [place(k)];
}

/** Where the plan of lecture 5 puts the push: on the foot that carries, and moving evenly to the next one while both are down. */
export function pushAt(t: number, place: (j: number) => Point = foothold): Point {
  const { k, both, part } = phase(t);
  if (k < 0) { const [r, l] = [place(-1), place(0)], m = [(r[0] + l[0]) / 2, (r[1] + l[1]) / 2]; return [m[0] + part * (l[0] - m[0]), m[1] + part * (l[1] - m[1])]; }
  const a = place(k);
  if (!both) return a;
  const b = place(k + 1);
  return [a[0] + part * (b[0] - a[0]), a[1] + part * (b[1] - a[1])];
}

/** The feet that carry the robot during the whole step from `t` to `t + DT`: at a change, the foot that stays. */
export function feetDuring(t: number, place: (j: number) => Point = foothold): Point[] {
  const a = feetAt(t + 1e-9, place), b = feetAt(t + DT - 1e-9, place);
  return a.length <= b.length ? a : b;
}

export function downTimes(j: number): [down: number, up: number] {
  if (j < 0) return [0, START];
  if (j === 0) return [0, START + STEP_TIME];
  return [START + (j - 1) * STEP_TIME + GAIT.single, START + (j + 1) * STEP_TIME];
}

export function advance(x: State, p: Point, s: number): State {
  const c = Math.cosh(OMEGA * s), d = Math.sinh(OMEGA * s), out = [0, 0, 0, 0];
  for (const k of [0, 1]) {
    out[k] = p[k] + c * (x[k] - p[k]) + (d / OMEGA) * x[k + 2];
    out[k + 2] = OMEGA * d * (x[k] - p[k]) + c * x[k + 2];
  }
  return out;
}

export const inside = (p: Point, feet: Point[]) => edges(polygon(feet)).every(({ a, b }) => a[0] * p[0] + a[1] * p[1] <= b + 1e-6);
