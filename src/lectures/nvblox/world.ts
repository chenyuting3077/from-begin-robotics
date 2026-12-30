/** The world of the nvblox lecture, in metres: a corridor with a table, a carton and a chair, four depth cameras on a robot, and the maps nvblox and Nav2 build from them. */
const { abs, min, max, floor, hypot, cos, sin, sqrt, exp, PI } = Math;
export const VOXEL = 0.05, TRUNC = 0.2, REACH = 3, NX = 120, NY = 60, NZ = 20, Z0 = -0.1;
export type P3 = [number, number, number];
export type P2 = [number, number];
export interface Box { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }
export interface Cam { x: number; y: number; z: number; yaw: number }
export interface Pose { x: number; y: number; yaw: number }

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box => ({ x0, y0, z0, x1, y1, z1 });
const legs = (x0: number, y0: number, x1: number, y1: number, top: number) => [[x0, y0], [x1 - 0.05, y0], [x0, y1 - 0.05], [x1 - 0.05, y1 - 0.05]].map(([x, y]) => box(x, y, 0, x + 0.05, y + 0.05, top));
export const WALLS = [box(0, 0, 0, 6, 0.1, 0.9), box(0, 2.9, 0, 6, 3, 0.9), box(0, 0, 0, 0.1, 3, 0.9), box(5.9, 0, 0, 6, 3, 0.9)];
export const TABLE = [box(1.6, 2.1, 0.7, 2.8, 2.7, 0.75), ...legs(1.6, 2.1, 2.8, 2.7, 0.7)];
export const CARTON = [box(3.3, 0.25, 0, 3.7, 0.65, 0.35)];
export const CHAIR = [box(4.1, 1.3, 0.45, 4.5, 1.7, 0.5), box(4.45, 1.3, 0.5, 4.5, 1.7, 0.85), ...legs(4.1, 1.3, 4.5, 1.7, 0.45)];
export const OLD = [...WALLS, ...TABLE, ...CARTON];
export const ALL = [...OLD, ...CHAIR];

export const TAN_H = Math.tan((43.5 * PI) / 180), TAN_V = Math.tan((29 * PI) / 180);
/** The depth, along the camera's axis, of the first surface in the direction of image point (u, v); Infinity when there is none. */
export function depthAt(c: Cam, u: number, v: number, boxes: Box[]) {
  const dx = cos(c.yaw) - u * sin(c.yaw), dy = sin(c.yaw) + u * cos(c.yaw), dz = v;
  let best = dz < 0 ? -c.z / dz : Infinity;
  for (const b of boxes) {
    const ax = (b.x0 - c.x) / dx, bx = (b.x1 - c.x) / dx, ay = (b.y0 - c.y) / dy, by = (b.y1 - c.y) / dy, az = (b.z0 - c.z) / dz, bz = (b.z1 - c.z) / dz;
    const near = max(min(ax, bx), min(ay, by), min(az, bz)), far = min(max(ax, bx), max(ay, by), max(az, bz));
    if (near <= far && near > 0 && near < best) best = near;
  }
  return best;
}
export function project(c: Cam, [x, y, z]: P3) {
  const rx = x - c.x, ry = y - c.y, depth = rx * cos(c.yaw) + ry * sin(c.yaw);
  return { depth, u: (-rx * sin(c.yaw) + ry * cos(c.yaw)) / depth, v: (z - c.z) / depth };
}
const inView = (p: { depth: number; u: number; v: number }) => p.depth > 0.05 && p.depth <= REACH && abs(p.u) <= TAN_H && abs(p.v) <= TAN_V;

export const cameras = ({ x, y, yaw }: Pose): Cam[] => [0, 1, 2, 3].map(k => { const a = yaw + (k * PI) / 2; return { x: x + 0.2 * cos(a), y: y + 0.2 * sin(a), z: 0.25, yaw: a }; });

const hash = (a: number, b: number, c: number) => { const s = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - floor(s); };
/** Depth noise of one pixel in one image: the same pixel of the same image always gives the same error. */
export const noise = (u: number, v: number, image: number) => { const a = floor(u * 90), b = floor(v * 90); return sqrt(-2 * Math.log(hash(a, b, image) + 1e-9)) * cos(2 * PI * hash(b, image, a + 9)); };

export class Tsdf {
  dist = new Float32Array(NX * NY * NZ);
  weight = new Float32Array(NX * NY * NZ);
  /** Adds one depth image: average with the weight 1/z², a tenth of it beyond the truncation distance, then clip. `sigma` is the depth noise as a part of the depth. */
  add(c: Cam, boxes: Box[], image = 0, sigma = 0, k0 = 0, k1 = NZ - 1) {
    for (let k = k0; k <= k1; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const p = project(c, centre(i, j, k));
      if (!inView(p)) continue;
      const seen = depthAt(c, p.u, p.v, boxes), surface = sigma ? seen * (1 + sigma * noise(p.u, p.v, image)) : seen, d = min(surface, 10) - p.depth;
      if (d < -TRUNC) continue;
      const n = at(i, j, k), w = (abs(d) >= TRUNC ? 0.1 : 1) / (p.depth * p.depth), old = this.weight[n];
      this.dist[n] = max(-TRUNC, min(TRUNC, (d * w + this.dist[n] * old) / (w + old)));
      this.weight[n] = min(w + old, 5);
    }
    return this;
  }
}
export const at = (i: number, j: number, k: number) => (k * NY + j) * NX + i;
export const centre = (i: number, j: number, k: number): P3 => [(i + 0.5) * VOXEL, (j + 0.5) * VOXEL, Z0 + (k + 0.5) * VOXEL];
export const layer = (z: number) => floor((z - Z0) / VOXEL + 1e-9);

/** One value per cell of the floor; NaN where no camera has looked. */
export type Grid = Float32Array;
export function slice(t: Tsdf, lo: number, hi: number): Grid {
  const out = new Float32Array(NX * NY).fill(NaN);
  for (let k = layer(lo); k <= layer(hi); k++) for (let n = 0; n < NX * NY; n++) {
    const m = k * NX * NY + n;
    if (t.weight[m] > 0.01 && !(out[n] <= t.dist[m])) out[n] = t.dist[m];
  }
  return out;
}
export function nearest(obstacle: (n: number) => boolean, cap = 2) {
  const dist = new Float32Array(NX * NY).fill(cap), from = new Int32Array(NX * NY).fill(-1), r = Math.ceil(cap / VOXEL), sites: number[] = [];
  for (let n = 0; n < NX * NY; n++) if (obstacle(n)) sites.push(n);
  // only the rim of an obstacle can be nearest to a cell outside it
  const rim = sites.filter(n => { const i = n % NX, j = floor(n / NX); return i === 0 || j === 0 || i === NX - 1 || j === NY - 1 || !obstacle(n - 1) || !obstacle(n + 1) || !obstacle(n - NX) || !obstacle(n + NX); });
  for (const s of rim) {
    const si = s % NX, sj = floor(s / NX);
    for (let j = max(0, sj - r); j <= min(NY - 1, sj + r); j++) for (let i = max(0, si - r); i <= min(NX - 1, si + r); i++) {
      const d = hypot(i - si, j - sj) * VOXEL, n = j * NX + i;
      if (d < dist[n]) { dist[n] = d; from[n] = s; }
    }
  }
  for (const s of sites) { dist[s] = 0; from[s] = s; }
  return { dist, from };
}
export function esdf(flat: Grid) {
  const { dist, from } = nearest(n => flat[n] <= 0);
  return { dist: dist.map((d, n) => (Number.isNaN(flat[n]) ? NaN : d)), from };
}

/** Half the width of the robot, and how far from an obstacle a cell still costs something. */
export const HALF_WIDTH = 0.2, INFLATE = 0.35;
export const LETHAL = 254, INSCRIBED = 253;
export const inflated = (d: number) => (d === 0 ? LETHAL : d <= HALF_WIDTH ? INSCRIBED : d > INFLATE ? 0 : floor((INSCRIBED - 1) * exp(-10 * (d - HALF_WIDTH))));

/** The cheapest way over the floor between two points, around cells the robot's middle must not enter; empty if there is none. */
export function route(cost: ArrayLike<number>, from: P2, to: P2): P2[] {
  const cell = ([x, y]: P2) => floor(y / VOXEL) * NX + floor(x / VOXEL), a = cell(from), b = cell(to), bi = b % NX, bj = floor(b / NX);
  const g = new Float32Array(NX * NY).fill(Infinity), prev = new Int32Array(NX * NY).fill(-1), done = new Uint8Array(NX * NY), open: [number, number][] = [[0, a]];
  const push = (e: [number, number]) => { let i = open.push(e) - 1; while (i && open[(i - 1) >> 1][0] > e[0]) { open[i] = open[(i - 1) >> 1]; i = (i - 1) >> 1; } open[i] = e; };
  const pop = () => { const top = open[0], e = open.pop()!; if (open.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[c][0] >= e[0]) break; open[i] = open[c]; i = c; } open[i] = e; } return top; };
  g[a] = 0;
  while (open.length) {
    const [, n] = pop();
    if (n === b) break;
    if (done[n]) continue;
    done[n] = 1;
    const i = n % NX, j = floor(n / NX);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const u = i + di, v = j + dj, m = v * NX + u;
      if ((!di && !dj) || u < 0 || v < 0 || u >= NX || v >= NY || (cost[m] >= INSCRIBED && m !== b)) continue;
      const next = g[n] + hypot(di, dj) * (1 + cost[m] / 60);
      if (next < g[m]) { g[m] = next; prev[m] = n; push([next + hypot(u - bi, v - bj), m]); }
    }
  }
  const out: P2[] = [];
  if (prev[b] >= 0) for (let n = b; n >= 0; n = prev[n]) out.push([((n % NX) + 0.5) * VOXEL, (floor(n / NX) + 0.5) * VOXEL]);
  return out.reverse();
}

const STOPS: P2[] = [[0.6, 1.5], [1.2, 1.5], [1.8, 1.5], [2.4, 1.5], [3, 1.5], [3.4, 1.2], [3.8, 0.85], [4.4, 0.8], [5, 0.9], [5.3, 1.5], [5, 2.2], [4.3, 2.3], [3.5, 2.2]];
let kept: Tsdf | undefined;
export const drive = () => (kept ??= STOPS.reduce((t, [x, y], s) => { cameras({ x, y, yaw: 0 }).forEach((c, k) => t.add(c, ALL, s * 4 + k, 0.005)); return t; }, new Tsdf()));
