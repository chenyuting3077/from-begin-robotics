/** The MPC of lecture 7 for any gait: the ZMP plan with the lowest cost that keeps every ZMP inside the support polygon. Usage: const plan = mpc(schedule(DUCK_GAIT), 25)(x, t, place) */
import { solve, type Row } from '../mpc/qp';
import { DT, edges, type Point, type Schedule, type State } from './plan';

type M2 = number[][];
/** Weights of lecture 7: body position, body speed, and the ZMP's distance from the plan. */
export const WEIGHTS = { position: 20, speed: 1, push: 0.1 };
const mul = (X: M2, Y: M2) => X.map(r => Y[0].map((_, j) => r.reduce((s, v, k) => s + v * Y[k][j], 0)));
const T = (X: M2) => X[0].map((_, j) => X.map(r => r[j]));

/** Cost-to-go of LQR for one direction, from the Riccati equation. */
function riccati(A: M2, B: number[], Q: M2, R: number) {
  let P = Q;
  for (let n = 0; n < 10000; n++) {
    const PB = mul(P, B.map(v => [v])), size = R + B[0] * PB[0][0] + B[1] * PB[1][0], BPA = mul(T(PB), A)[0];
    const APA = mul(mul(T(A), P), A), nextP = APA.map((r, i) => r.map((v, j) => Q[i][j] + v - (BPA[i] * BPA[j]) / size));
    const change = Math.max(...nextP.flat().map((v, i) => Math.abs(v - P.flat()[i])));
    P = nextP;
    if (change < 1e-12) break;
  }
  return P;
}

export interface Plan { push: Point[]; body: Point[]; speed: Point[] }

export function mpc(s: Schedule, N: number, w = WEIGHTS) {
  const { A, B } = s, Q = [[w.position, 0], [0, w.speed]], P = riccati(A, B, Q, w.push);
  const powers: M2[] = [[[1, 0], [0, 1]]];
  for (let i = 1; i <= N; i++) powers.push(mul(A, powers[i - 1]));
  // L[i][j] = A^(i−1−j) B: how ZMP j moves state i
  const L = powers.map((_, i) => Array.from({ length: N }, (_, j) => (j < i ? powers[i - 1 - j].map(r => r[0] * B[0] + r[1] * B[1]) : [0, 0])));
  const weight = (i: number) => (i === N ? P : Q), quad = (a: number[], W: M2, b: number[]) => a[0] * (W[0][0] * b[0] + W[0][1] * b[1]) + a[1] * (W[1][0] * b[0] + W[1][1] * b[1]);
  const H1 = Array.from({ length: N }, (_, j) => Array.from({ length: N }, (_, l) => {
    let sum = j === l ? w.push : 0;
    for (let i = Math.max(j, l) + 1; i <= N; i++) sum += quad(L[i][j], weight(i), L[i][l]);
    return 2 * sum;
  }));
  const H = Array.from({ length: 2 * N }, (_, a) => Array.from({ length: 2 * N }, (_, b) => (a % 2 === b % 2 ? H1[a >> 1][b >> 1] : 0)));
  let warm: number[] | undefined;
  return (x: State, t: number, place: (j: number) => Point): Plan => {
    const f = Array(2 * N).fill(0), rows: Row[] = [];
    for (const k of [0, 1]) {
      const x0 = [x[k], x[k + 2]];
      for (let j = 0; j < N; j++) {
        let sum = -w.push * s.pushAt(t + j * DT, place)[k];
        for (let i = j + 1; i <= N; i++) {
          const free = powers[i].map(r => r[0] * x0[0] + r[1] * x0[1]), off = [free[0] - s.pushAt(t + i * DT, place)[k], free[1]];
          sum += quad(L[i][j], weight(i), off);
        }
        f[2 * j + k] = 2 * sum;
      }
    }
    for (let j = 0; j < N; j++) for (const { a, b } of edges(s.polygon(s.feetDuring(t + j * DT, place)))) rows.push({ i: 2 * j, a, b });
    let z = solve(H, f, rows, warm);
    if (!z.every(Number.isFinite)) z = solve(H, f, rows);
    warm = [...z.slice(2), z[2 * N - 2], z[2 * N - 1]];
    const push = Array.from({ length: N }, (_, j): Point => [z[2 * j], z[2 * j + 1]]);
    const body: Point[] = [[x[0], x[1]]], speed: Point[] = [[x[2], x[3]]];
    let state = x;
    for (const p of push) { state = s.next(state, p); body.push([state[0], state[1]]); speed.push([state[2], state[3]]); }
    return { push, body, speed };
  };
}
