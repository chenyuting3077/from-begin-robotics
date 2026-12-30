/** NDT in lecture 1's room: the map split into cells, each with a mean and covariance; Gao's weighted least squares solved by Gauss-Newton for x, y and heading; and PCL's score of a point, for comparison. */
import { TRUE, STEPS, place, scan, type P3, type Pose } from '../what-is-slam/world';

export type M3 = number[];
const { cos, sin, exp, log, floor, hypot, sqrt, abs, PI } = Math, D = PI / 180;
/** Gao's options (src/ch7/ndt_3d.h): more than 3 points in a cell, a Mahalanobis distance over 20 is an outlier, stop once the step is under 0.01. 1e-3 is added to each covariance as in Gao's book; his code clamps eigenvalues instead. */
export const MIN_PTS = 3, OUTLIER = 20, EPS = 1e-2, ITERS = 20, REG = 1e-3;
export const SIZE = 0.4, TRUTH: Pose = TRUE[0], START: Pose = [TRUTH[0] - 0.3, TRUTH[1] + 0.2, TRUTH[2] + 5 * D];

const noise = (k: number) => { const s = sin(k * 12.9898 + 78.233) * 43758.5453; return s - floor(s); };
const jitter = (p: P3, k: number): P3 => [p[0] + 0.03 * (noise(3 * k) - 0.5), p[1] + 0.03 * (noise(3 * k + 1) - 0.5), p[2] + 0.03 * (noise(3 * k + 2) - 0.5)];
/** Floor hits are left out of the map and the scan: on a floor they tell nothing of x, y or heading. */
const off = (p: P3) => p[2] > 0.05;
/** The map: 24 scans along lecture 1's loop, put together at their true poses, each point a few centimetres off as a real LiDAR's would be. */
export const MAP: P3[] = Array.from({ length: 24 }, (_, k) => TRUE[(k * STEPS) / 24]).flatMap(p => scan(p, 180).map(q => place(p, q))).filter(off).map(jitter);
export const SCAN: P3[] = scan(TRUTH, 180).filter(off).map((p, k) => jitter(p, k + 1e6));

export interface Cell { key: number; mu: P3; cov: M3; info: M3; axes: M3; pts: number[] }
export const keyOf = (i: number, j: number, k: number) => ((i + 1000) * 2000 + j + 1000) * 2000 + k + 1000;
export const index = (p: P3, size: number) => [floor(p[0] / size), floor(p[1] / size), floor(p[2] / size)];

export function inv3(m: M3): M3 {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(x => x / det);
}
const mul3 = (m: M3, v: P3): P3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Eigenvalues and eigenvectors of a symmetric 3 × 3 matrix by Jacobi rotations; the vectors are the columns of the second. */
export function eigen(m: M3): [P3, M3] {
  const a = m.slice(), v = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (let sweep = 0; sweep < 30; sweep++) {
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      const apq = a[3 * p + q];
      if (abs(apq) < 1e-15) continue;
      const th = 0.5 * Math.atan2(2 * apq, a[3 * q + q] - a[3 * p + p]), c = cos(th), s = sin(th);
      for (let k = 0; k < 3; k++) { const kp = a[3 * k + p], kq = a[3 * k + q]; a[3 * k + p] = c * kp - s * kq; a[3 * k + q] = s * kp + c * kq; }
      for (let k = 0; k < 3; k++) { const pk = a[3 * p + k], qk = a[3 * q + k]; a[3 * p + k] = c * pk - s * qk; a[3 * q + k] = s * pk + c * qk; }
      for (let k = 0; k < 3; k++) { const kp = v[3 * k + p], kq = v[3 * k + q]; v[3 * k + p] = c * kp - s * kq; v[3 * k + q] = s * kp + c * kq; }
    }
  }
  return [[a[0], a[4], a[8]], v];
}

/** Splits `points` into cubes `size` on a side and keeps those with more than MIN_PTS points, each with its mean, covariance and inverse; `axes` holds the ellipsoid's half-axes, `sigmas` standard deviations long, as columns. */
export function cells(points: P3[], size: number, sigmas = 2) {
  const bins = new Map<number, number[]>();
  points.forEach((p, n) => { const k = keyOf(...(index(p, size) as [number, number, number])); const b = bins.get(k); if (b) b.push(n); else bins.set(k, [n]); });
  const out = new Map<number, Cell>();
  for (const [key, pts] of bins) {
    if (pts.length <= MIN_PTS) continue;
    const mu: P3 = [0, 0, 0];
    for (const n of pts) for (let a = 0; a < 3; a++) mu[a] += points[n][a] / pts.length;
    const cov = Array(9).fill(0);
    for (const n of pts) { const d = [0, 1, 2].map(a => points[n][a] - mu[a]); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) cov[3 * a + b] += (d[a] * d[b]) / (pts.length - 1); }
    for (const a of [0, 4, 8]) cov[a] += REG;
    const [val, vec] = eigen(cov), axes = Array(9).fill(0);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) axes[3 * r + c] = vec[3 * r + c] * sigmas * sqrt(val[c]);
    out.set(key, { key, mu, cov, info: inv3(cov), axes, pts });
  }
  return out;
}
export type Grid = ReturnType<typeof cells>;
export const GRID = cells(MAP, SIZE);

export const at = ([x, y, h]: Pose, q: P3): P3 => [x + q[0] * cos(h) - q[1] * sin(h), y + q[0] * sin(h) + q[1] * cos(h), q[2]];
/** The cell a point lands in, then the six that share a face with it: Gao's NEARBY6. */
export const NEAR: P3[] = [[0, 0, 0], [-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];
export interface Term { cell: Cell; e: P3; m: number; kept: boolean }
export function terms(p: P3, grid: Grid, size = SIZE): Term[] {
  const [i, j, k] = index(p, size), out: Term[] = [];
  for (const [a, b, c] of NEAR) {
    const cell = grid.get(keyOf(i + a, j + b, k + c));
    if (!cell) continue;
    const e: P3 = [p[0] - cell.mu[0], p[1] - cell.mu[1], p[2] - cell.mu[2]], m = dot(e, mul3(cell.info, e));
    out.push({ cell, e, m, kept: m <= OUTLIER });
  }
  return out;
}

export interface Step { pose: Pose; cost: number; used: number; pull: P3[]; dx: P3 }
export function step(pose: Pose, grid: Grid, size = SIZE, scanPts = SCAN): Step {
  const H = Array(9).fill(0), g: P3 = [0, 0, 0], pull: P3[] = [], c = cos(pose[2]), s = sin(pose[2]);
  let cost = 0, used = 0;
  for (const q of scanPts) {
    const p = at(pose, q), dq: P3 = [-s * q[0] - c * q[1], c * q[0] - s * q[1], 0], f: P3 = [0, 0, 0];
    for (const t of terms(p, grid, size)) {
      if (!t.kept) continue;
      const w = mul3(t.cell.info, t.e), J = [[1, 0, 0], [0, 1, 0], dq] as P3[];
      for (let a = 0; a < 3; a++) { g[a] += dot(J[a], w); for (let b = 0; b < 3; b++) H[3 * a + b] += dot(J[a], mul3(t.cell.info, J[b])); }
      for (let a = 0; a < 3; a++) f[a] -= w[a];
      cost += t.m; used++;
    }
    pull.push(f);
  }
  const dx = used >= 3 ? mul3(inv3(H), g).map(v => -v) as P3 : [0, 0, 0] as P3;
  return { pose, cost, used, pull, dx };
}

/** Gauss-Newton from `start` until the step is under EPS or after ITERS steps; the last entry is where it stopped, with dx zero. */
export function align(start: Pose, grid: Grid = GRID, size = SIZE, scanPts = SCAN) {
  const path: Step[] = [];
  let pose = start;
  for (let n = 0; n < ITERS; n++) {
    const s = step(pose, grid, size, scanPts);
    path.push(s);
    if (hypot(...s.dx) < EPS) return path;
    pose = [pose[0] + s.dx[0], pose[1] + s.dx[1], pose[2] + s.dx[2]];
  }
  path.push({ ...step(pose, grid, size, scanPts), dx: [0, 0, 0] });
  return path;
}
export const error = (p: Pose) => ({ d: hypot(p[0] - TRUTH[0], p[1] - TRUTH[1]), h: abs(p[2] - TRUTH[2]) / D });

/** PCL's constants for outlier_ratio 0.55 and cell size `size` (ndt.hpp:93–98). */
export function gauss(size = SIZE, ratio = 0.55) {
  const c1 = 10 * (1 - ratio), c2 = ratio / size ** 3, d3 = -log(c2), d1 = -log(c1 + c2) - d3, d2 = -2 * log((-log(c1 * exp(-0.5) + c2) - d3) / d1);
  return { d1, d2 };
}
export const pclScore = (m: number, size = SIZE) => { const { d1, d2 } = gauss(size); return -d1 * exp((-d2 * m) / 2); };

export const STARTS: Pose[] = [0.2, 0.4, 0.6, 0.8, 1.0, 1.2].flatMap(r => Array.from({ length: 8 }, (_, k): Pose => [TRUTH[0] + r * cos((k * PI) / 4), TRUTH[1] + r * sin((k * PI) / 4), TRUTH[2] + 5 * D]));
export function basin(size: number) {
  const grid = cells(MAP, size), ends = STARTS.map(s => align(s, grid, size).at(-1)!.pose);
  return ends.map(p => { const e = error(p); return { end: p, ...e, found: e.d < 0.05 && e.h < 1 }; });
}

export const PATH = align(START);
export const END = PATH.at(-1)!.pose;
const pclOf = (p: P3) => terms(p, GRID).reduce((s, t) => s + pclScore(t.m), 0);
export const PROBE = SCAN.reduce((best, q, n) => {
  if (q[2] < 0.4 || !terms(at(START, q), GRID).some(t => t.kept) || terms(at(END, q), GRID).length < 4) return best;
  const gain = pclOf(at(END, q)) - pclOf(at(START, q));
  return gain > best.gain ? { n, gain } : best;
}, { n: 0, gain: -1 }).n;
