/** The 2D mapping of lecture 14 in lecture 1's corridor: one level beam, point-to-point and point-to-line ICP, the likelihood field, the occupancy grid, submaps, multi-resolution matching and a pose graph of submaps. Usage: import { scan2d, icp, Field, Grid } from './mapping2d'. */
import { MOUNT, cast3, truth, type Pose } from '../what-is-slam/world';

export type V2 = [number, number];
/** One beam: its angle from the robot's heading and the distance it measured. */
export interface Beam { rho: number; r: number }
const { sin, cos, atan2, hypot, sqrt, min, max, abs, floor, round, PI } = Math;
export const wrap = (a: number) => atan2(sin(a), cos(a));

/** One turn of a level beam at the LiDAR's height, `n` beams evenly round; `extra` adds round things, such as a person, that are not in the world. */
export function scan2d([x, y, h]: Pose, n = 360, extra: { x: number; y: number; r: number }[] = []): Beam[] {
  const out: Beam[] = [];
  for (let k = 0; k < n; k++) {
    const rho = (k / n) * 2 * PI, q = cast3([x, y, MOUNT], h + rho, 0);
    if (!q) continue;
    let r = hypot(q[0] - x, q[1] - y);
    const dx = cos(h + rho), dy = sin(h + rho);
    for (const c of extra) {
      const fx = x - c.x, fy = y - c.y, b = fx * dx + fy * dy, disc = b * b - (fx * fx + fy * fy - c.r * c.r);
      if (disc >= 0 && -b - sqrt(disc) > 1e-6) r = min(r, -b - sqrt(disc));
    }
    out.push({ rho, r });
  }
  return out;
}
/** Where a beam ends, in the frame the pose is in. */
export const end = ([x, y, h]: Pose, { rho, r }: Beam): V2 => [x + r * cos(rho + h), y + r * sin(rho + h)];
/** The pose `b`, given in the frame of `a`, in the frame `a` is in: a·b. */
export const compose = ([x, y, h]: Pose, [u, v, k]: Pose): Pose => [x + u * cos(h) - v * sin(h), y + u * sin(h) + v * cos(h), h + k];
export const inverse = ([x, y, h]: Pose): Pose => [-x * cos(h) - y * sin(h), x * sin(h) - y * cos(h), -h];
/** Where `b` is seen from `a`: a⁻¹·b, with the angle wrapped. */
export const between = (a: Pose, b: Pose): Pose => { const d = compose(inverse(a), b); return [d[0], d[1], wrap(d[2])]; };

/** Solves the 3×3 system H x = g by elimination; zero where H is singular in that direction. */
export function solve3(H: number[][], g: number[]): number[] {
  const A = H.map((row, i) => [...row, g[i]]);
  for (let c = 0; c < 3; c++) {
    const p = [c, c + 1, c + 2].filter(r => r < 3).reduce((a, b) => (abs(A[b][c]) > abs(A[a][c]) ? b : a));
    [A[c], A[p]] = [A[p], A[c]];
    if (abs(A[c][c]) < 1e-12) continue;
    for (let r = 0; r < 3; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 4; k++) A[r][k] -= f * A[c][k]; }
  }
  return A.map((row, i) => (abs(row[i]) < 1e-12 ? 0 : row[3] / row[i]));
}

/** How a beam's end moves with x, y and θ of the pose: the 2×3 Jacobian ∂p/∂x. */
const dEnd = ([, , h]: Pose, { rho, r }: Beam) => [[1, 0, -r * sin(rho + h)], [0, 1, r * cos(rho + h)]];

/** One Gauss-Newton step from terms of residual e and Jacobian row J: the pose moves by H⁻¹(−Σ Jᵀe), θ added, as on SO(2). */
function step(pose: Pose, terms: { e: number; J: number[] }[]): Pose {
  const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], g = [0, 0, 0];
  for (const { e, J } of terms) for (let i = 0; i < 3; i++) { g[i] -= J[i] * e; for (let j = 0; j < 3; j++) H[i][j] += J[i] * J[j]; }
  const d = solve3(H, g);
  return [pose[0] + d[0], pose[1] + d[1], pose[2] + d[2]];
}

/** The `k` points of `target` nearest to `p`, nearest first. */
function nearest(target: V2[], p: V2, k: number): V2[] {
  const best: [number, V2][] = [];
  for (const q of target) {
    const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
    if (best.length < k || d < best[best.length - 1][0]) { best.push([d, q]); best.sort((a, b) => a[0] - b[0]); if (best.length > k) best.pop(); }
  }
  return best.map(([, q]) => q);
}

/** The line through some points, as its centre and unit normal: the normal is the eigenvector of the smaller eigenvalue of their covariance; `flat` is that eigenvalue over the larger one. */
export function fitLine(pts: V2[]) {
  const c: V2 = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  let a = 0, b = 0, d = 0;
  for (const [x, y] of pts) { a += (x - c[0]) ** 2; b += (x - c[0]) * (y - c[1]); d += (y - c[1]) ** 2; }
  const tr = a + d, disc = sqrt(((a - d) / 2) ** 2 + b * b), small = tr / 2 - disc, big = tr / 2 + disc;
  // the eigenvector of `small`: (b, small − a), or (small − d, b) when that one is nearly zero
  let n: V2 = abs(b) > 1e-12 ? [b, small - a] : a < d ? [1, 0] : [0, 1];
  const l = hypot(...n); n = [n[0] / l, n[1] / l];
  return { c, n, flat: big > 0 ? small / big : 1 };
}

/** One iteration of ICP: the pose it started from, each point's partner (a point, or the foot on a line), and the sum of squared residuals there. */
export interface Iteration { pose: Pose; pairs: [V2, V2][]; cost: number }
/** ICP of `beams` against `target` from `start`, point-to-point or point-to-line, pairing only within `gate` metres; stops when a step is tiny. */
export function icp(beams: Beam[], target: V2[], start: Pose, mode: 'point' | 'line', { gate = 1, steps = 30 } = {}): Iteration[] {
  const out: Iteration[] = [];
  let pose = start;
  for (let it = 0; it < steps; it++) {
    const terms: { e: number; J: number[] }[] = [], pairs: [V2, V2][] = [];
    let cost = 0;
    for (const b of beams) {
      const p = end(pose, b), J = dEnd(pose, b);
      if (mode === 'point') {
        const [q] = nearest(target, p, 1), e: V2 = [p[0] - q[0], p[1] - q[1]];
        if (hypot(...e) > gate) continue;
        terms.push({ e: e[0], J: J[0] }, { e: e[1], J: J[1] }); pairs.push([p, q]); cost += e[0] ** 2 + e[1] ** 2;
      } else {
        const near = nearest(target, p, 5);
        if (hypot(near[0][0] - p[0], near[0][1] - p[1]) > gate) continue;
        const { c, n, flat } = fitLine(near);
        if (flat > 0.05) continue; // the neighbours are not on one line: a corner or a pillar
        const e = n[0] * (p[0] - c[0]) + n[1] * (p[1] - c[1]);
        terms.push({ e, J: [n[0] * J[0][0] + n[1] * J[1][0], n[0] * J[0][1] + n[1] * J[1][1], n[0] * J[0][2] + n[1] * J[1][2]] });
        pairs.push([p, [p[0] - e * n[0], p[1] - e * n[1]]]); cost += e * e;
      }
    }
    out.push({ pose, pairs, cost });
    const next = step(pose, terms);
    if (hypot(next[0] - pose[0], next[1] - pose[1]) < 1e-4 && abs(next[2] - pose[2]) < 1e-5) break;
    pose = next;
  }
  return out;
}

/** A square raster over the floor: cell (i, j) covers x0 + i·res to x0 + (i+1)·res, and likewise in y. */
export class Raster {
  readonly w: number; readonly h: number;
  constructor(readonly res: number, readonly x0 = -1, readonly y0 = -1, width = 14, height = 10) { this.w = round(width / res); this.h = round(height / res); }
  cell = ([x, y]: V2): V2 => [floor((x - this.x0) / this.res), floor((y - this.y0) / this.res)];
  inside = ([i, j]: V2) => i >= 0 && j >= 0 && i < this.w && j < this.h;
}

/** A likelihood field: in every cell, the distance to the nearest of some points, cut off at `cut` metres; built by stamping a disc round each point, as Gao's template does. */
export class Field extends Raster {
  readonly d: Float32Array;
  constructor(points: V2[], res: number, readonly cut: number) {
    // the raster covers the points and a margin of the cut-off, in whatever frame they are given
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]), x0 = Math.min(...xs) - cut - res, y0 = Math.min(...ys) - cut - res;
    super(res, x0, y0, Math.max(...xs) + cut + res - x0, Math.max(...ys) + cut + res - y0);
    this.d = new Float32Array(this.w * this.h).fill(cut);
    const reach = Math.ceil(cut / res);
    for (const p of points) {
      const [ci, cj] = this.cell(p);
      for (let i = ci - reach; i <= ci + reach; i++) for (let j = cj - reach; j <= cj + reach; j++) {
        if (!this.inside([i, j])) continue;
        const dist = hypot(this.x0 + (i + 0.5) * res - p[0], this.y0 + (j + 0.5) * res - p[1]), k = j * this.w + i;
        if (dist < this.d[k]) this.d[k] = dist;
      }
    }
  }
  at = ([i, j]: V2) => (this.inside([i, j]) ? this.d[j * this.w + i] : this.cut);
  /** The field at `p`, interpolated between the four nearest cell centres, and its slope per metre; no slope where it is cut off. */
  look([x, y]: V2): { value: number; grad: V2 } {
    const u = (x - this.x0) / this.res - 0.5, v = (y - this.y0) / this.res - 0.5, i = floor(u), j = floor(v), a = u - i, b = v - j;
    const d00 = this.at([i, j]), d10 = this.at([i + 1, j]), d01 = this.at([i, j + 1]), d11 = this.at([i + 1, j + 1]);
    const value = (1 - a) * (1 - b) * d00 + a * (1 - b) * d10 + (1 - a) * b * d01 + a * b * d11;
    if (value >= this.cut - 1e-6) return { value: this.cut, grad: [0, 0] };
    return { value, grad: [((1 - b) * (d10 - d00) + b * (d11 - d01)) / this.res, ((1 - a) * (d01 - d00) + a * (d11 - d10)) / this.res] };
  }
}

/** Gauss-Newton of `beams` on a likelihood field from `start`; `pairs` holds each point and the tip of its slope arrow. */
export function matchField(beams: Beam[], field: Field, start: Pose, steps = 30): Iteration[] {
  const out: Iteration[] = [];
  let pose = start;
  for (let it = 0; it < steps; it++) {
    const terms: { e: number; J: number[] }[] = [], pairs: [V2, V2][] = [];
    let cost = 0;
    for (const b of beams) {
      const p = end(pose, b), { value, grad } = field.look(p);
      cost += value * value;
      if (value >= field.cut) continue;
      const J = dEnd(pose, b);
      terms.push({ e: value, J: [0, 1, 2].map(k => grad[0] * J[0][k] + grad[1] * J[1][k]) });
      pairs.push([p, [p[0] - value * grad[0], p[1] - value * grad[1]]]);
    }
    out.push({ pose, pairs, cost });
    if (terms.length < 3) break;
    const next = step(pose, terms);
    if (hypot(next[0] - pose[0], next[1] - pose[1]) < 1e-4 && abs(next[2] - pose[2]) < 1e-5) break;
    pose = next;
  }
  return out;
}
/** The share of points within `near` metres of the map on the field: how Gao decides a match holds. */
export const inliers = (beams: Beam[], field: Field, pose: Pose, near = 0.1) => beams.filter(b => field.look(end(pose, b)).value < near).length / beams.length;

/** Every cell a ray from cell `a` to cell `b` passes through, `b` last: Bresenham's line on integers. */
export function bresenham([x0, y0]: V2, [x1, y1]: V2): V2[] {
  const out: V2[] = [], dx = abs(x1 - x0), dy = -abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    out.push([x, y]);
    if (x === x1 && y === y1) return out;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

/** The log odds of a hit, of a miss, and the clamp. */
export interface Odds { hit: number; miss: number; lo: number; hi: number }
export const ODDS: Odds = { hit: 0.85, miss: -0.4, lo: -2, hi: 3.5 };
/** An occupancy grid: each cell keeps the log odds that it is occupied; `seen` tells unknown cells from free ones. */
export class Grid extends Raster {
  readonly l: Float32Array; readonly seen: Uint8Array;
  constructor(res = 0.05, x0 = -1, y0 = -1, width = 14, height = 10) { super(res, x0, y0, width, height); this.l = new Float32Array(this.w * this.h); this.seen = new Uint8Array(this.w * this.h); }
  /** Adds one scan from `pose`: a miss in every cell its rays cross, a hit in the cell each ends in. */
  insert(pose: Pose, beams: Beam[], odds = ODDS) {
    const from = this.cell([pose[0], pose[1]]), add = (c: V2, dl: number) => {
      if (!this.inside(c)) return;
      const k = c[1] * this.w + c[0];
      this.l[k] = min(odds.hi, max(odds.lo, this.l[k] + dl)); this.seen[k] = 1;
    };
    for (const b of beams) {
      const ray = bresenham(from, this.cell(end(pose, b)));
      ray.slice(0, -1).forEach(c => add(c, odds.miss));
      add(ray[ray.length - 1], odds.hit);
    }
  }
  /** The probability of cell k, from its log odds. */
  p = (k: number) => 1 / (1 + Math.exp(-this.l[k]));
  /** The centres of the cells more likely occupied than not, the points a likelihood field is built from. */
  occupied(): V2[] {
    const out: V2[] = [];
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (this.l[j * this.w + i] > 0) out.push([this.x0 + (i + 0.5) * this.res, this.y0 + (j + 0.5) * this.res]);
    return out;
  }
}

/** Coarse to fine: the four likelihood fields of Gao's loop closure, 2.5 to 20 cells a metre, each cut off at the same number of cells, so a coarse one reaches further. */
export const LEVELS = [2.5, 5, 10, 20];
export function multiResolution(points: V2[], cells = 5) { return LEVELS.map(perMetre => new Field(points, 1 / perMetre, cells / perMetre)); }
/** Matches on each level in turn, from the coarsest, each starting where the one before stopped. */
export const coarseToFine = (beams: Beam[], fields: Field[], start: Pose) => fields.reduce<Iteration[][]>((runs, f) => [...runs, matchField(beams, f, runs.length ? runs[runs.length - 1].at(-1)!.pose : start)], []);

/** The drive of section 7 and 9: a little more than one lap, a scan every `SPACING` of a lap; and odometry that turns `TURN_ERROR` too much. */
export const LAP = 1.12, SCAN_EVERY = 1 / 60, PER_SUBMAP = 10, TURN_ERROR = 0.1;
export const POSES: Pose[] = Array.from({ length: Math.round(LAP / SCAN_EVERY) + 1 }, (_, k) => { const p = truth(k * SCAN_EVERY); return [p[0], p[1], p[2] + 2 * PI * floor(k * SCAN_EVERY)]; });
/** Odometry: each move between scans with its turn made `TURN_ERROR` too large. */
export const ODOM: Pose[] = POSES.reduce<Pose[]>((est, p, k) => {
  if (!k) return [p];
  const d = between(POSES[k - 1], p);
  return [...est, compose(est[k - 1], [d[0], d[1], d[2] * (1 + TURN_ERROR)])];
}, []);

/** The submaps of the drive: submap i starts at scan i·PER_SUBMAP. Within a submap the scans are placed at their true relative poses, as a matcher that works locally would; the submap itself is placed by the odometry, so drift piles up from one submap to the next. */
export interface Submap { first: number; origin: Pose; truth: Pose; scans: { rel: Pose; beams: Beam[] }[]; grid: Grid }
export function buildSubmaps(n = 360): Submap[] {
  const out: Submap[] = [];
  for (let first = 0; first < POSES.length; first += PER_SUBMAP) {
    const grid = new Grid(0.05, -6, -6, 12, 12), scans: Submap['scans'] = [];
    for (let k = first; k < min(POSES.length, first + PER_SUBMAP + 1); k++) {
      const rel = between(POSES[first], POSES[k]), beams = scan2d(POSES[k], n);
      grid.insert(rel, beams); scans.push({ rel, beams });
    }
    out.push({ first, origin: ODOM[first], truth: POSES[first], scans, grid });
  }
  return out;
}

/** A pose graph of submap poses: an edge says submap j is at `z` as seen from submap i, with weight `w` (1 by default). Gauss-Newton with numerical Jacobians, the first pose held fixed. */
export interface Edge { i: number; j: number; z: Pose; w?: number }
export function poseGraph(start: Pose[], edges: Edge[], steps = 10): Pose[] {
  let x = start.map(p => [...p] as Pose);
  const n = x.length, size = 3 * (n - 1), r = (xs: Pose[], { i, j, z }: Edge) => { const d = between(xs[i], xs[j]); return [d[0] - z[0], d[1] - z[1], wrap(d[2] - z[2])]; };
  for (let it = 0; it < steps; it++) {
    const H = Array.from({ length: size }, () => new Array(size).fill(0)), g = new Array(size).fill(0);
    for (const e of edges) {
      const r0 = r(x, e), J: number[][] = [];
      for (const v of [e.i, e.j]) for (let a = 0; a < 3; a++) {
        const moved = x.map(p => [...p] as Pose); moved[v][a] += 1e-6;
        J.push(r(moved, e).map((q, k) => (q - r0[k]) / 1e-6));
      }
      const idx = [e.i, e.j].flatMap(v => [0, 1, 2].map(a => (v ? 3 * (v - 1) + a : -1)));
      const w = e.w ?? 1;
      idx.forEach((p, a) => { if (p < 0) return; g[p] -= w * J[a].reduce((s, q, k) => s + q * r0[k], 0); idx.forEach((q, b) => { if (q >= 0) H[p][q] += w * J[a].reduce((s, v, k) => s + v * J[b][k], 0); }); });
    }
    const d = gauss(H, g);
    x = x.map((p, v) => (v ? [p[0] + d[3 * (v - 1)], p[1] + d[3 * (v - 1) + 1], p[2] + d[3 * (v - 1) + 2]] : p));
  }
  return x;
}
function gauss(H: number[][], g: number[]) {
  const n = g.length, A = H.map((row, i) => [...row, g[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (abs(A[r][c]) > abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
  }
  return A.map((row, i) => row[n] / row[i]);
}

/** Loop closure on the drive: the first scan of the last submap is matched coarse to fine against submap 0, and the pose graph pulls every submap. An odometry edge weighs less the more it turned, since the odometry's error comes from turning; the loop edge, a match on the map, weighs more than any edge that turned. */
export function closeLoop(subs: Submap[]) {
  const est = subs.map(s => s.origin), last = subs.length - 1, beams = subs[last].scans[0].beams, levels = multiResolution(subs[0].grid.occupied());
  const start = between(est[0], est[last]), runs = coarseToFine(beams, levels, start), found = runs[runs.length - 1][runs[runs.length - 1].length - 1].pose;
  const odom: Edge[] = subs.slice(1).map((_, j) => { const z = between(est[j], est[j + 1]); return { i: j, j: j + 1, z, w: 1 / (0.05 + abs(z[2])) ** 2 }; });
  return { start, runs, found, levels, beams, ratio: inliers(beams, levels[levels.length - 1], found), poses: poseGraph(est, [...odom, { i: 0, j: last, z: found, w: 100 }]) };
}
