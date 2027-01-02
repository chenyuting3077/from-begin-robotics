/** The two controllers of the lecture, LQR and MPC, and a walk of the pendulum under either. */
import { solve, type Row } from './qp';
import { A, B, DT, FALLEN, edges, feetDuring, foothold, next, polygon, pushAt, type Point, type State } from './walk';

type M2 = number[][];
/** Weights on the body's distance from the push of the plan, on its speed, and on the push's distance from that push. */
export interface Weights { position: number; speed: number; push: number }
export const WEIGHTS: Weights = { position: 20, speed: 1, push: 0.1 };

const mul = (X: M2, Y: M2) => X.map(r => Y[0].map((_, j) => r.reduce((s, v, k) => s + v * Y[k][j], 0)));
const T = (X: M2) => X[0].map((_, j) => X.map(r => r[j]));

export function lqr({ position, speed, push }: Weights) {
  const Q = [[position, 0], [0, speed]], Bc = B.map(v => [v]);
  let P = Q, K = [0, 0];
  for (let n = 0; n < 10000; n++) {
    const PB = mul(P, Bc), size = push + B[0] * PB[0][0] + B[1] * PB[1][0], BPA = mul(T(PB), A)[0];
    K = BPA.map(v => v / size);
    const APA = mul(mul(T(A), P), A), nextP = APA.map((r, i) => r.map((v, j) => Q[i][j] + v - BPA[i] * BPA[j] / size));
    const change = Math.max(...nextP.flat().map((v, i) => Math.abs(v - P.flat()[i])));
    P = nextP;
    if (change < 1e-12) break;
  }
  return { P, K };
}

export interface Plan {
  push: Point[]; body: Point[];
  wanted?: Point[];
}
export type Controller = (x: State, t: number) => Plan;

export function clip(p: Point, feet: Point[]): Point {
  const rows: Row[] = edges(polygon(feet)).map(({ a, b }) => ({ i: 0, a, b }));
  return solve([[2, 0], [0, 2]], [-2 * p[0], -2 * p[1]], rows) as Point;
}

export function lqrController(w: Weights = WEIGHTS, place: (j: number) => Point = foothold): Controller {
  const { K } = lqr(w);
  return (x, t) => {
    const r = pushAt(t, place), p = [0, 1].map(k => r[k] - K[0] * (x[k] - r[k]) - K[1] * x[k + 2]) as Point, q = clip(p, feetDuring(t, place));
    const s = next(x, q);
    return { push: [q], body: [[x[0], x[1]], [s[0], s[1]]], wanted: [p] };
  };
}

export interface MpcOptions {
  N: number; w?: Weights;
  terminal?: 'lqr' | 'step';
  clipped?: boolean;
  place?: (j: number) => Point;
  known?: (t: number) => (j: number) => Point;
}

/** MPC: the plan of pushes with the lowest cost that keeps every push inside the feet. */
export function mpcController({ N, w = WEIGHTS, terminal = 'lqr', clipped = false, place = foothold, known }: MpcOptions): Controller {
  const Q = [[w.position, 0], [0, w.speed]], P = terminal === 'lqr' ? lqr(w).P : Q;
  const powers: M2[] = [[[1, 0], [0, 1]]];
  for (let i = 1; i <= N; i++) powers.push(mul(A, powers[i - 1]));
  // L[i][j] = A^(i−1−j) B: how push j moves state i
  const L = powers.map((_, i) => Array.from({ length: N }, (_, j) => (j < i ? powers[i - 1 - j].map(r => r[0] * B[0] + r[1] * B[1]) : [0, 0])));
  const weight = (i: number) => (i === N ? P : Q), quad = (a: number[], W: M2, b: number[]) => a[0] * (W[0][0] * b[0] + W[0][1] * b[1]) + a[1] * (W[1][0] * b[0] + W[1][1] * b[1]);
  const H1 = Array.from({ length: N }, (_, j) => Array.from({ length: N }, (_, l) => {
    let s = j === l ? w.push : 0;
    for (let i = Math.max(j, l) + 1; i <= N; i++) s += quad(L[i][j], weight(i), L[i][l]);
    return 2 * s;
  }));
  const H = Array.from({ length: 2 * N }, (_, a) => Array.from({ length: 2 * N }, (_, b) => (a % 2 === b % 2 ? H1[a >> 1][b >> 1] : 0)));
  let warm: number[] | undefined;
  return (x, t) => {
    const where = known ? known(t) : place, f = Array(2 * N).fill(0), rows: Row[] = [];
    for (const k of [0, 1]) {
      const x0 = [x[k], x[k + 2]];
      for (let j = 0; j < N; j++) {
        let s = -w.push * pushAt(t + j * DT, where)[k];
        for (let i = j + 1; i <= N; i++) {
          const free = powers[i].map(r => r[0] * x0[0] + r[1] * x0[1]), off = [free[0] - pushAt(t + i * DT, where)[k], free[1]];
          s += quad(L[i][j], weight(i), off);
        }
        f[2 * j + k] = 2 * s;
      }
    }
    if (!clipped) for (let j = 0; j < N; j++) for (const { a, b } of edges(polygon(feetDuring(t + j * DT, where)))) rows.push({ i: 2 * j, a, b });
    const z = solve(H, f, rows, warm);
    warm = [...z.slice(2), z[2 * N - 2], z[2 * N - 1]];
    const push = Array.from({ length: N }, (_, j): Point => [z[2 * j], z[2 * j + 1]]);
    const body: Point[] = [[x[0], x[1]]];
    let s = x;
    for (const p of push) { s = next(s, p); body.push([s[0], s[1]]); }
    if (!clipped) return { push, body };
    return { push: [clip(push[0], feetDuring(t, place)), ...push.slice(1)], body, wanted: push };
  };
}

export interface Run {
  states: State[];
  pushes: Point[];
  plans: Plan[];
  /** Time at which the body leaned past 30°; Infinity if never. */
  fell: number;
}

export function run(control: Controller, seconds: number, kick?: { t: number; v: Point }, start: State = [0, 0, 0, 0]): Run {
  const r: Run = { states: [start], pushes: [], plans: [], fell: Infinity };
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const t = k * DT;
    let x = r.states[k];
    if (kick && Math.abs(t - kick.t) < DT / 2) x = [x[0], x[1], x[2] + kick.v[0], x[3] + kick.v[1]];
    const plan = r.fell < Infinity ? r.plans[r.plans.length - 1] : control(x, t), p = plan.push[0];
    r.plans.push(plan); r.pushes.push(p); r.states.push(next(x, p));
    if (r.fell === Infinity && Math.hypot(x[0] - p[0], x[1] - p[1]) > FALLEN) r.fell = t;
    if (r.fell < Infinity && Math.hypot(x[0] - p[0], x[1] - p[1]) > 0.5) { r.states.pop(); break; }
  }
  return r;
}
