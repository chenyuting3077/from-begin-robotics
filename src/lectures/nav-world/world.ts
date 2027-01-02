/** The world the navigation lectures share, in metres: the ring corridor of the LiDAR SLAM course with the table, carton and chair of the nvblox lecture on its lower straight, the start A and the goal B, and its occupancy grid. Usage: occupancy({ chair: false }) */
import { BEAMS, CRATE, MOUNT, ROOM, WALL, truth, type Block, type P3, type Pillar, type Pose } from '../what-is-slam/world';
import { CARTON as NV_CARTON, CHAIR as NV_CHAIR, TABLE as NV_TABLE, type Box } from '../nvblox/world';
export { BEAMS, CRATE, MOUNT, ROOM, WALL, type Block, type Box, type P3, type Pillar, type Pose };
const { floor, hypot, cos, sin, min, max, abs } = Math;

export const MIDDLE: [number, number] = [ROOM.x1 / 2, ROOM.y1 / 2];
const turned = ([x, y]: number[]) => [ROOM.x1 - x, ROOM.y1 - y];
const half = (b: Block): Block => ({ x0: ROOM.x1 - b.x1, y0: ROOM.y1 - b.y1, x1: ROOM.x1 - b.x0, y1: ROOM.y1 - b.y0, top: b.top });
// Lecture 2 splits the particles of AMCL into two clouds that only the furniture tells apart; the ring of what-is-slam is only roughly symmetric, so each pillar and crate here has its exact twin.
const LOWER_PILLARS = [[4, 0.5], [7, 0.5], [0.5, 4.5]], CRATES: Block[] = [{ x0: 9.5, y0: 0.15, x1: 10.3, y1: 0.75, top: CRATE }, { x0: 11.25, y0: 5.2, x1: 11.85, y1: 6.0, top: CRATE }];
export const PILLARS: Pillar[] = [...LOWER_PILLARS, ...LOWER_PILLARS.map(turned)].map(([x, y]) => ({ x, y, r: 0.22 }));
export const BLOCKS: Block[] = [{ x0: 3, y0: 2.6, x1: 9, y1: 5.4, top: WALL }, ...CRATES, ...CRATES.map(half)];

export const SHIFT: [number, number] = [2.0, -0.15];
const moved = (list: Box[]) => list.map(b => ({ ...b, x0: b.x0 + SHIFT[0], x1: b.x1 + SHIFT[0], y0: b.y0 + SHIFT[1], y1: b.y1 + SHIFT[1] }));
export const TABLE = moved(NV_TABLE), CARTON = moved(NV_CARTON), CHAIR = moved(NV_CHAIR);

export const THICK = 0.1;
export const OUTER: Box[] = [
  { x0: -THICK, y0: -THICK, z0: 0, x1: ROOM.x1 + THICK, y1: 0, z1: WALL }, { x0: -THICK, y0: ROOM.y1, z0: 0, x1: ROOM.x1 + THICK, y1: ROOM.y1 + THICK, z1: WALL },
  { x0: -THICK, y0: 0, z0: 0, x1: 0, y1: ROOM.y1, z1: WALL }, { x0: ROOM.x1, y0: 0, z0: 0, x1: ROOM.x1 + THICK, y1: ROOM.y1, z1: WALL },
];
export const RING: Box[] = BLOCKS.map(b => ({ x0: b.x0, y0: b.y0, z0: 0, x1: b.x1, y1: b.y1, z1: b.top }));
export const OLD: Box[] = [...OUTER, ...RING, ...TABLE, ...CARTON];
export const ALL: Box[] = [...OLD, ...CHAIR];

/** A hole in the floor no LiDAR beam sees, so it is in neither the grid nor the scans. */
export const STAIRS = { x0: 1.8, y0: 3.4, x1: 3.0, y1: 4.6 };

/** The pose of the robot is that of base_link, on the floor midway between its wheels. */
export const LENGTH = 0.62, WIDTH = 0.44, HEIGHT = 0.65;
export const FOOTPRINT: [number, number][] = [[LENGTH / 2, WIDTH / 2], [LENGTH / 2, -WIDTH / 2], [-LENGTH / 2, -WIDTH / 2], [-LENGTH / 2, WIDTH / 2]];
export const LASER: [number, number, number] = [0.12, 0, MOUNT];
export const BAND = { lo: 0.04, hi: HEIGHT };
/** The one height the LiDAR's flat ring of beams sweeps, and so the only one the saved map holds: the carton, lower, is not on it. */
export const LAYER = { lo: MOUNT, hi: MOUNT };
export const A: Pose = [2.5, 1.3, 0], B: Pose = [10.5, 1.3, 0];
/** Anticlockwise from A with `s` from 0 to 1, as in the LiDAR SLAM course, but swinging out round the chair. */
export function loop(s: number): Pose {
  const bump = (x: number) => (x <= 5 || x >= 7.6 ? 0 : 0.7 * (1 - cos((2 * Math.PI * (x - 5)) / 2.6)) / 2);
  const p = truth(s);
  if (p[1] > 2 || abs(sin(p[2])) > 1e-6) return p;
  const slope = (bump(p[0] + 1e-4) - bump(p[0] - 1e-4)) / 2e-4;
  return [p[0], p[1] + bump(p[0]), Math.atan2(slope, 1)];
}

export const RES = 0.05, ORIGIN = -THICK, NX = Math.round((ROOM.x1 + 2 * THICK) / RES), NY = Math.round((ROOM.y1 + 2 * THICK) / RES);
export const cell = (x: number, y: number) => floor((y - ORIGIN) / RES) * NX + floor((x - ORIGIN) / RES);
export const middle = (n: number): [number, number] => [ORIGIN + ((n % NX) + 0.5) * RES, ORIGIN + (floor(n / NX) + 0.5) * RES];
const EPS = 1e-9;

export function occupancy({ chair = true, lo = BAND.lo, hi = BAND.hi } = {}) {
  const out = new Uint8Array(NX * NY), list = (chair ? ALL : OLD).filter(b => b.z1 > lo && b.z0 < hi);
  const index = (v: number, o: number) => (v - o) / RES;
  for (const b of list) {
    for (let j = max(0, floor(index(b.y0, ORIGIN) + EPS)); j < min(NY, Math.ceil(index(b.y1, ORIGIN) - EPS)); j++)
      for (let i = max(0, floor(index(b.x0, ORIGIN) + EPS)); i < min(NX, Math.ceil(index(b.x1, ORIGIN) - EPS)); i++) out[j * NX + i] = 1;
  }
  if (hi > 0 && lo < WALL) for (const p of PILLARS) {
    const r = Math.ceil(p.r / RES) + 1, c = cell(p.x, p.y), ci = c % NX, cj = floor(c / NX);
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      const x0 = ORIGIN + i * RES, y0 = ORIGIN + j * RES, dx = max(x0 - p.x, 0, p.x - x0 - RES), dy = max(y0 - p.y, 0, p.y - y0 - RES);
      if (hypot(dx, dy) < p.r) out[j * NX + i] = 1;
    }
  }
  return out;
}

/** The map saved when it was built, as Map Server loads it: the LiDAR's layer, without the chair. `occupancy()` alone takes what the robot can hit. */
export const saved = () => occupancy({ chair: false, ...LAYER });

export function cast(x: number, y: number, angle: number, { chair = true, lo = BAND.lo, hi = BAND.hi } = {}) {
  const dx = cos(angle), dy = sin(angle);
  let best = Infinity;
  for (const b of chair ? ALL : OLD) {
    if (b.z1 < lo || b.z0 > hi) continue;
    const ax = (b.x0 - x) / dx, bx = (b.x1 - x) / dx, ay = (b.y0 - y) / dy, by = (b.y1 - y) / dy;
    const near = max(min(ax, bx), min(ay, by)), far = min(max(ax, bx), max(ay, by));
    if (near <= far && far > 0) best = min(best, max(near, 0));
  }
  for (const p of PILLARS) {
    if (lo > WALL) continue;
    const fx = x - p.x, fy = y - p.y, h = fx * dx + fy * dy, c = fx * fx + fy * fy - p.r * p.r, d = h * h - c;
    if (d >= 0 && -h - Math.sqrt(d) > 0) best = min(best, -h - Math.sqrt(d));
  }
  return best;
}

/** `n` beams a full turn round at the height of the LiDAR, as the scan Nav2 reads; a lower or wider band flattens more of its 3D cloud. */
export function scan2d([x, y, h]: Pose, { n = 360, reach = 30, chair = true, lo = LAYER.lo, hi = LAYER.hi } = {}) {
  const ox = x + LASER[0] * cos(h) - LASER[1] * sin(h), oy = y + LASER[0] * sin(h) + LASER[1] * cos(h);
  const angles = Array.from({ length: n }, (_, k) => (2 * Math.PI * k) / n);
  return { angles, ranges: angles.map(a => { const r = cast(ox, oy, h + a, { chair, lo, hi }); return r > reach ? Infinity : r; }) };
}

/** Where a beam first lands, on the floor, a box or a pillar; the stairs are left out, as if the floor went on. */
export function cast3(from: P3, azimuth: number, elevation: number, { chair = true } = {}): P3 | null {
  const d: P3 = [cos(elevation) * cos(azimuth), cos(elevation) * sin(azimuth), sin(elevation)];
  let best = d[2] < 0 ? -from[2] / d[2] : Infinity;
  for (const b of chair ? ALL : OLD) {
    let near = -Infinity, far = Infinity;
    for (const [lo, hi, k] of [[b.x0, b.x1, 0], [b.y0, b.y1, 1], [b.z0, b.z1, 2]] as const) {
      const t0 = (lo - from[k]) / d[k], t1 = (hi - from[k]) / d[k];
      near = max(near, min(t0, t1)); far = min(far, max(t0, t1));
    }
    if (near <= far && near > 0) best = min(best, near);
  }
  const flat = cos(elevation);
  for (const p of PILLARS) {
    const fx = from[0] - p.x, fy = from[1] - p.y, u = d[0] / (flat || 1e-12), v = d[1] / (flat || 1e-12), h = fx * u + fy * v, c = fx * fx + fy * fy - p.r * p.r, q = h * h - c;
    if (q < 0 || -h - Math.sqrt(q) <= 0) continue;
    const t = (-h - Math.sqrt(q)) / (flat || 1e-12), z = from[2] + t * d[2];
    if (z >= 0 && z <= WALL) best = min(best, t);
  }
  return best === Infinity ? null : [from[0] + best * d[0], from[1] + best * d[1], from[2] + best * d[2]];
}

// map_saver writes unknown as grey 205, which reads back as 0.196; a free_thresh of 0.25 would make it free
export const MAP_YAML = { resolution: RES, origin: [ORIGIN, ORIGIN, 0], negate: 0, occupied_thresh: 0.65, free_thresh: 0.196, mode: 'trinary' } as const;
/** The map as the grey values of its PGM image, top row first: 0 occupied, 254 free, and with `unknown` 205 inside solids, where no beam reaches. */
export function pgm(grid: Uint8Array, { unknown = false } = {}) {
  const out = new Uint8Array(NX * NY), full = (i: number, j: number) => i < 0 || j < 0 || i >= NX || j >= NY || grid[j * NX + i] === 1;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const inside = unknown && full(i - 1, j) && full(i + 1, j) && full(i, j - 1) && full(i, j + 1);
    out[(NY - 1 - j) * NX + i] = !grid[j * NX + i] ? 254 : inside ? 205 : 0;
  }
  return out;
}

export function touches([x, y, h]: Pose, { chair = true, lo = BAND.lo, hi = BAND.hi } = {}) {
  const c = abs(cos(h)), s = abs(sin(h)), ex = (LENGTH * c + WIDTH * s) / 2, ey = (LENGTH * s + WIDTH * c) / 2;
  for (const b of (chair ? ALL : OLD).filter(q => q.z1 > lo && q.z0 < hi)) {
    const bx = (b.x0 + b.x1) / 2 - x, by = (b.y0 + b.y1) / 2 - y, hx = (b.x1 - b.x0) / 2, hy = (b.y1 - b.y0) / 2;
    if (abs(bx) > ex + hx || abs(by) > ey + hy) continue;
    if (abs(bx * cos(h) + by * sin(h)) > LENGTH / 2 + hx * c + hy * s) continue;
    if (abs(-bx * sin(h) + by * cos(h)) > WIDTH / 2 + hx * s + hy * c) continue;
    return true;
  }
  return PILLARS.some(p => { const u = (p.x - x) * cos(h) + (p.y - y) * sin(h), v = -(p.x - x) * sin(h) + (p.y - y) * cos(h); return hypot(max(abs(u) - LENGTH / 2, 0), max(abs(v) - WIDTH / 2, 0)) < p.r; });
}
