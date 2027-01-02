/** One trip of the AMR from A to B through the stages of Nav2, worked out in the page: costmap, planner, controller, Velocity Smoother and Collision Monitor. Usage: const trip = drive({ person: true }) */
import { A, B, LAYER, LENGTH, MOUNT, NX, NY, RES, WIDTH, cast, cell, middle, occupancy, touches, type Box, type Pose } from '../nav-world/world';
const { abs, min, max, floor, hypot, cos, sin, atan2, exp, sqrt, PI } = Math;
export type P2 = [number, number];

/** Nav2's defaults: costmap inflation, controller and smoother rates, and the smoother's and Collision Monitor's limits. */
export const INSCRIBED_R = WIDTH / 2, INFLATION = 0.7, SCALING = 3.0, LETHAL = 254, INSCRIBED = 253;
export const RATE = 20, DT = 1 / RATE, PLAN_EVERY = 1, V_MAX = 0.5, W_MAX = 2.0, ACCEL = 3.0, ALPHA = 3.5, BEFORE = 1.2, SIM_STEP = 0.1, MIN_POINTS = 6;

/** The cost of a cell `d` metres from the nearest obstacle, as the inflation layer writes it. */
export const costAt = (d: number) => (d === 0 ? LETHAL : d <= INSCRIBED_R ? INSCRIBED : d > INFLATION ? 0 : floor((INSCRIBED - 1) * exp(-SCALING * (d - INSCRIBED_R))));

/** The costmap of the grid `occ`: every cell's distance to the nearest occupied cell, as a cost. */
export function costmap(occ: Uint8Array) {
  const dist = new Float32Array(NX * NY).fill(Infinity), r = Math.ceil(INFLATION / RES);
  for (let n = 0; n < NX * NY; n++) {
    if (!occ[n]) continue;
    const i = n % NX, j = floor(n / NX);
    dist[n] = 0;
    if (occ[n - 1] && occ[n + 1] && occ[n - NX] && occ[n + NX]) continue;
    for (let v = max(0, j - r); v <= min(NY - 1, j + r); v++) for (let u = max(0, i - r); u <= min(NX - 1, i + r); u++) {
      const d = hypot(u - i, v - j) * RES, m = v * NX + u;
      if (d < dist[m]) dist[m] = d;
    }
  }
  return Uint8Array.from(dist, costAt);
}

/** The cheapest way over the costmap from one point to another, round the cells the middle of the robot must not enter; empty if there is none. */
export function plan(cost: Uint8Array, from: P2, to: P2): P2[] {
  const a = cell(...from), b = cell(...to), bi = b % NX, bj = floor(b / NX);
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
      if ((!di && !dj) || u < 0 || v < 0 || u >= NX || v >= NY || (cost[m] >= INSCRIBED && m !== a)) continue;
      const next = g[n] + hypot(di, dj) * (1 + cost[m] / 50);
      if (next < g[m]) { g[m] = next; prev[m] = n; push([next + hypot(u - bi, v - bj), m]); }
    }
  }
  if (prev[b] < 0) return [];
  const out: P2[] = [];
  for (let n = b; n >= 0; n = prev[n]) out.push(middle(n));
  out.reverse(); out[0] = from; out[out.length - 1] = to;
  return out.map((_, i): P2 => { const k = min(4, i, out.length - 1 - i), part = out.slice(i - k, i + k + 1); return [part.reduce((s, q) => s + q[0], 0) / part.length, part.reduce((s, q) => s + q[1], 0) / part.length]; });
}

export interface Walker { at: (t: number) => P2; r: number }
export const PERSON: Walker = { r: 0.22, at: t => { const s = min(1, max(0, (t - 3.6) / 3.4)); return [5.6, 2.45 - 1.7 * s]; } };

export type Doing = 'follow' | 'clear' | 'spin' | 'wait' | 'backup' | 'arrived';
export const RECOVERIES: Doing[] = ['clear', 'spin', 'wait', 'backup'];
export interface Placed { box: Box; from: number; to: number }

export interface Step { t: number; pose: Pose; nav: P2; smoothed: P2; out: P2; path: P2[]; planned: boolean; replanned: boolean; failed: boolean; doing: Doing; ahead: Pose[]; stop: number; person?: P2; placed: Box[] }

/** The speed that takes the robot towards a point of the path 0.6 m ahead: a stand-in for the controller, not MPPI. */
function follow([x, y, h]: Pose, path: P2[], goal: Pose): P2 {
  const left = hypot(goal[0] - x, goal[1] - y), turn = atan2(sin(goal[2] - h), cos(goal[2] - h));
  if (left < 0.05) return abs(turn) < 0.05 ? [0, 0] : [0, max(-W_MAX, min(W_MAX, 1.5 * turn))];
  let k = 0, best = Infinity;
  path.forEach(([px, py], i) => { const d = hypot(px - x, py - y); if (d < best) { best = d; k = i; } });
  let aim = path[path.length - 1];
  for (let i = k; i < path.length; i++) if (hypot(path[i][0] - x, path[i][1] - y) >= 0.6) { aim = path[i]; break; }
  const ux = aim[0] - x, uy = aim[1] - y, side = -ux * sin(h) + uy * cos(h), along = ux * cos(h) + uy * sin(h), d2 = ux * ux + uy * uy;
  const bend = atan2(side, along);
  if (abs(bend) > PI / 3) return [0, max(-W_MAX, min(W_MAX, 2 * bend))];
  const v = min(V_MAX, left, V_MAX * (1 - abs(bend) / (PI / 2)));
  return [v, max(-W_MAX, min(W_MAX, (2 * side * v) / d2))];
}
const remaining = (path: P2[], [x, y]: Pose) => { let k = 0, best = Infinity; path.forEach(([px, py], i) => { const d = hypot(px - x, py - y); if (d < best) { best = d; k = i; } }); let s = 0; for (let i = k + 1; i < path.length; i++) s += hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); return s; };
const limit = (want: number, had: number, step: number) => had + max(-step, min(step, want - had));
const move = ([x, y, h]: Pose, [v, w]: P2, dt: number): Pose => [x + v * cos(h) * dt, y + v * sin(h) * dt, h + w * dt];
const inside = ([x, y, h]: Pose, [px, py]: P2) => { const u = (px - x) * cos(h) + (py - y) * sin(h), v = -(px - x) * sin(h) + (py - y) * cos(h); return abs(u) <= LENGTH / 2 && abs(v) <= WIDTH / 2; };

/** The 2D scan at the LiDAR's height, as the Collision Monitor reads it: the person and the placed boxes tall enough included. */
export function points([x, y, h]: Pose, walker?: P2, placed: Box[] = [], n = 180): P2[] {
  const out: P2[] = [];
  for (let k = 0; k < n; k++) {
    const a = h + (2 * PI * k) / n, dx = cos(a), dy = sin(a);
    let r = cast(x, y, a, LAYER);
    if (walker) { const fx = x - walker[0], fy = y - walker[1], b = fx * dx + fy * dy, c = fx * fx + fy * fy - PERSON.r ** 2, q = b * b - c; if (q >= 0 && -b - sqrt(q) > 0) r = min(r, -b - sqrt(q)); }
    for (const b of placed.filter(b => b.z1 >= MOUNT)) { const tx = [(b.x0 - x) / dx, (b.x1 - x) / dx], ty = [(b.y0 - y) / dy, (b.y1 - y) / dy], t0 = max(min(...tx), min(...ty)), t1 = min(max(...tx), max(...ty)); if (t1 >= max(t0, 0) && t0 > 0) r = min(r, t0); }
    if (r < 8) out.push([x + r * dx, y + r * dy]);
  }
  return out;
}

/** The trip, one step every 1/20 s, as the default behavior tree runs it: plan once a second, follow the path, and when no path is found, one recovery after the other; every speed then passes the Velocity Smoother and, with `monitor`, the Collision Monitor, which slows down so as not to reach an obstacle within 1.2 s. The costmap holds every obstacle, placed ones from their `from` time, without waiting for the scan. */
export function drive({ person = false, monitor = true, carts = [] as Placed[], until = 60 } = {}) {
  const occ = occupancy(), maps = new Map<string, Uint8Array>();
  const costs = (t: number) => {
    const on = carts.filter(c => t >= c.from && t < c.to), key = on.map(c => carts.indexOf(c)).join();
    if (!maps.has(key)) maps.set(key, costmap(on.length ? occ.map((o, n) => o || +on.some(({ box: b }) => { const [x, y] = middle(n); return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; })) : occ));
    return { cost: maps.get(key)!, placed: on.map(c => c.box) };
  };
  const steps: Step[] = [];
  let pose: Pose = [...A], had: P2 = [0, 0], path: P2[] = [], start = 0, doing: Doing = 'follow', until_ = 0, turned = 0, next = 0, backed = 0, near = false;
  for (let k = 0; k * DT <= until; k++) {
    const t = k * DT, { cost, placed } = costs(t);
    const planned = doing === 'follow' && (k - start) % (RATE * PLAN_EVERY) === 0;
    const valid = path.length > 0 && path.every(([x, y]) => hypot(x - pose[0], y - pose[1]) < 0.3 || cost[cell(x, y)] < INSCRIBED);
    // as the default tree does, a valid path is kept once the goal is less than 4 m along it
    const replanned = planned && (!valid || remaining(path, pose) >= 4);
    let failed = false;
    if (replanned) {
      // clearing the costmap and asking again finds the same obstacles, since the sensors see them again at once
      const found = plan(cost, [pose[0], pose[1]], [B[0], B[1]]);
      if (found.length) path = found; else { failed = true; path = []; doing = RECOVERIES[next++ % 4]; until_ = t + (doing === 'clear' ? 0.5 : doing === 'wait' ? 5 : 30); turned = backed = 0; }
    }
    let nav: P2 = [0, 0];
    if (doing === 'follow') nav = follow(pose, path, B);
    else if (doing === 'spin') nav = [0, min(1, 3.2 * (PI / 2 - turned), 1)];
    else if (doing === 'backup') nav = [-0.15, 0];
    if (doing === 'follow' && !path.length) nav = [0, 0];
    const smoothed: P2 = [limit(nav[0], had[0], ACCEL * DT), limit(nav[1], had[1], ALPHA * DT)];
    const walker = person ? PERSON.at(t) : undefined, seen = points(pose, walker, placed), ahead: Pose[] = [];
    let stop = Infinity;
    for (let s = SIM_STEP, q = pose; s <= BEFORE + 1e-9; s += SIM_STEP) { q = move(q, smoothed, SIM_STEP); ahead.push(q); if (stop === Infinity && seen.filter(p => inside(q, p)).length >= MIN_POINTS) stop = s; }
    const scale = monitor && stop < Infinity ? max(0, (stop - SIM_STEP) / BEFORE) : 1;
    let out: P2 = [smoothed[0] * scale, smoothed[1] * scale];
    // nav2_params.yaml's SimpleGoalChecker: 0.25 m and 0.25 rad, stateful, so once inside the circle only the heading is checked
    if (doing === 'follow' && hypot(B[0] - pose[0], B[1] - pose[1]) < 0.25) near = true;
    const arrived = doing === 'follow' && near && abs(atan2(sin(B[2] - pose[2]), cos(B[2] - pose[2]))) < 0.25 && k > 0;
    if (arrived) out = [0, 0];
    steps.push({ t, pose, nav, smoothed, out, path, planned, replanned, failed, doing: arrived ? 'arrived' : doing, ahead, stop, person: walker, placed });
    if (arrived) break;
    had = smoothed;
    pose = move(pose, out, DT);
    turned += out[1] * DT; backed -= out[0] * DT;
    const over = doing === 'spin' ? turned >= PI / 2 - 0.01 : doing === 'backup' ? backed >= 0.3 : t + DT >= until_;
    if (doing !== 'follow' && over) { doing = 'follow'; start = k + 1; }
  }
  return steps;
}

/** Driving straight at the goal: the poses up to the first that touches something. */
export function straight() {
  const steps: Pose[] = [];
  for (let x = A[0]; x <= B[0]; x += 0.02) { steps.push([x, A[1], 0]); if (touches([x, A[1], 0])) break; }
  return steps;
}
