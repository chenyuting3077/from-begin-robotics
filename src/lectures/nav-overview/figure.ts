/** The figures of the Nav2 overview lecture: the flow of the servers, the corridor in 3D at each stage, and the sequence, time, tree and lifecycle diagrams. */
import * as THREE from 'three';
import { canvas, font } from '../../lib/canvas';
import { arrow, block, blockPx, dot, line, small } from '../../lib/draw';
import { inside, label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { boxes, hint, lit, ribbon, view } from '../nvblox/scene';
import { furnish, robot } from '../nav-world/scene';
import { FLOOR_C } from '../nav-world/colors';
import { A, B, CHAIR, FOOTPRINT, LASER, MOUNT, NX, NY, ORIGIN, RES, occupancy, saved, scan2d, type Box, type P3, type Pose } from '../nav-world/world';
import { DT, PERSON, RECOVERIES, SIM_STEP, costmap, drive, points, straight, type Doing, type P2, type Step } from './sim';
import { ACTIVE, AXIS_X, AXIS_Y, AXIS_Z, CART, DANGER, DIM, FOOTPRINT_C, GLOBAL_ALPHA, GOAL, INACTIVE, LOCAL_ALPHA, MESSAGE, NODE, PATH, QUIET, RECOVER, SCAN, SOLID, SPEED, TEXT, UNCONFIGURED, costColor } from './colors';

const { abs, min, max, floor, ceil, hypot, cos, sin, PI } = Math;
const Z = 0.015;
/** A figure is built the first time its section is on screen. */
const once = <T>(make: () => T) => { let made: T | undefined; return () => (made ??= make()); };
const compose = ([x, y, h]: Pose, [u, v, g]: Pose): Pose => [x + u * cos(h) - v * sin(h), y + u * sin(h) + v * cos(h), h + g];
const invert = ([x, y, h]: Pose): Pose => [-x * cos(h) - y * sin(h), x * sin(h) - y * cos(h), -h];
/** A label kept inside the canvas. */
const tag = (g: CanvasRenderingContext2D, text: string, p: [number, number], color: string, w: number, h: number) => label(g, text, inside(g, text, p, w, h), color);

/* the trips, worked out once */
// the carts and the pallet appear when the robot is 2.5 m from them, the range within which the scan marks the costmap
const CARTS: Box[] = [{ x0: 6.05, y0: 1.55, z0: 0, x1: 6.55, y1: 2.6, z1: 0.9 }, { x0: 6.05, y0: 0.1, z0: 0, x1: 6.55, y1: 1.2, z1: 0.9 }];
const PALLET: Box = { x0: 9.9, y0: 0.7, z0: 0, x1: 11.1, y1: 1.9, z1: 1.0 };
const CARTS_AT = 2.35, PALLET_AT = 11.5, PALLET_GONE = 22;
const TRIP = once(() => drive());
const GUARDED = once(() => drive({ person: true, until: 9.5 }));
/** Without the Collision Monitor, up to the step in which the robot reaches the person. */
const UNGUARDED = once(() => { const all = drive({ person: true, monitor: false, until: 12 }), k = all.findIndex(s => reaches(s.pose, s.person!)); return all.slice(0, k + 1); });
const BLOCKED = once(() => drive({ carts: CARTS.map(box => ({ box, from: CARTS_AT, to: 99 })) }));
const PARKED = once(() => drive({ carts: [{ box: PALLET, from: PALLET_AT, to: PALLET_GONE }] }));
function reaches([x, y, h]: Pose, [px, py]: P2) {
  const u = (px - x) * cos(h) + (py - y) * sin(h), v = -(px - x) * sin(h) + (py - y) * cos(h);
  return hypot(max(abs(u) - FOOTPRINT[0][0], 0), max(abs(v) - FOOTPRINT[0][1], 0)) < PERSON.r;
}

/** A clock that runs a list of steps again and again from `start` seconds, and stays `hold` seconds on the last. */
function player(speed = 1, hold = 2.5, start = 0) {
  let time = start;
  return { reset(from = start) { time = from; start = from; }, at(passed: number, n: number, dt = DT) { time += passed * speed; if (time > n * dt + hold) time = start; return min(n - 1, floor(time / dt)); } };
}

/* 3D pieces */
function world3d() {
  const s = lit(), parts = furnish(s), bot = robot(s).g;
  return { s, parts, bot };
}
const place = (g: THREE.Object3D, [x, y, h]: Pose) => { g.position.set(x, y, 0); g.rotation.z = h; };
const flat = (color: string, opacity = 1) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
function goalMark(s: THREE.Scene, [x, y, h]: Pose) {
  const shape = new THREE.Shape([[0.38, 0], [0.06, 0.22], [0.06, 0.08], [-0.3, 0.08], [-0.3, -0.08], [0.06, -0.08], [0.06, -0.22]].map(([u, v]) => new THREE.Vector2(u, v)));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), flat(GOAL)); m.position.set(x, y, Z); m.rotation.z = h; s.add(m);
  return m;
}
function loop(s: THREE.Scene, pts: P2[], color: string, opacity = 1) {
  const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(([u, v]) => new THREE.Vector3(u, v, Z))), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
  s.add(l);
  return l;
}
const outline = (s: THREE.Scene, color: string, opacity = 1) => loop(s, FOOTPRINT, color, opacity);
const ring = (r: number): P2[] => Array.from({ length: 48 }, (_, k) => [r * cos((k * PI) / 24), r * sin((k * PI) / 24)]);
/** The footprint at a pose, as points for a thick line on the floor. */
const footprintAt = ([x, y, h]: Pose): P3[] => [...FOOTPRINT, FOOTPRINT[0]].map(([u, v]) => [x + u * cos(h) - v * sin(h), y + u * sin(h) + v * cos(h), 0.02]);
function dots3(s: THREE.Scene, color: string, size = 0.07, onTop = false) {
  const geo = new THREE.BufferGeometry(), p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, depthTest: !onTop }));
  p.frustumCulled = false; p.renderOrder = onTop ? 2 : 0; s.add(p);
  return (list: P3[]) => { geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); };
}
function person(s: THREE.Scene) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: SOLID, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(PERSON.r * 0.8, PERSON.r, 1.45, 24), m); body.rotation.x = PI / 2; body.position.z = 0.725; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), m); head.position.z = 1.6; g.add(head);
  s.add(g);
  return g;
}
/** The costmap painted on the floor in RViz's costmap colours; `repaint` limits it to the cells within `half` metres of a point. */
function costFloor(s: THREE.Scene, cost: Uint8Array, alpha: number) {
  const c = Object.assign(document.createElement('canvas'), { width: NX, height: NY }), q = c.getContext('2d')!, map = new THREE.CanvasTexture(c);
  map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.colorSpace = THREE.SRGBColorSpace;
  const img = q.createImageData(NX, NY);
  const repaint = (keep: (i: number, j: number) => boolean = () => true) => {
    img.data.fill(0);
    for (let n = 0; n < NX * NY; n++) {
      const i = n % NX, j = floor(n / NX), rgb = costColor(cost[n]);
      if (rgb && keep(i, j)) img.data.set([...rgb, alpha * 255], ((NY - 1 - j) * NX + i) * 4);
    }
    q.putImageData(img, 0, 0); map.needsUpdate = true;
  };
  repaint();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(NX * RES, NY * RES), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.position.set(ORIGIN + (NX * RES) / 2, ORIGIN + (NY * RES) / 2, 0.006); s.add(mesh);
  return { mesh, around([x, y]: P2, half: number) { const k = half / RES, u = (x - ORIGIN) / RES, v = (y - ORIGIN) / RES; repaint((i, j) => abs(i + 0.5 - u) <= k && abs(j + 0.5 - v) <= k); } };
}
const onFloor = (path: P2[], z = 0.03): P3[] => path.map(([x, y]) => [x, y, z]);
const atLidar = (pts: P2[]): P3[] => pts.map(([x, y]) => [x, y, MOUNT]);
/** The axes of a frame as RViz's TF display draws them: x red, y green, z blue. */
function triad(s: THREE.Scene) {
  const g = new THREE.Group();
  for (const [dx, dy, dz, color] of [[1, 0, 0, AXIS_X], [0, 1, 0, AXIS_Y], [0, 0, 1, AXIS_Z]] as const) g.add(new THREE.ArrowHelper(new THREE.Vector3(dx, dy, dz), new THREE.Vector3(0, 0, 0.04), 1.1, new THREE.Color(color).getHex(), 0.26, 0.17));
  s.add(g);
  return g;
}

/* the flow of the servers, at the top of the column */
type Part = 'inputs' | 'planner' | 'controller' | 'smoother' | 'monitor' | 'bt' | 'behavior' | 'manager';
const SECTION: Record<Part, number> = { inputs: 3, planner: 4, controller: 5, smoother: 6, monitor: 6, bt: 7, behavior: 7, manager: 8 };
const ROW: [Part, string][] = [['planner', 'Planner Server'], ['controller', 'Controller Server'], ['smoother', 'Velocity Smoother'], ['monitor', 'Collision Monitor']];
let lighted = new Set<Part>();
/** A block of the flow: its name on one line, or two where one is too wide and the block is tall enough, and its section number at the left. */
function part(g: CanvasRenderingContext2D, [x, y]: [number, number], bw: number, bh: number, name: string, n: number, on: boolean) {
  g.fillStyle = on ? `${NODE}33` : '#161616'; g.strokeStyle = on ? NODE : '#444'; g.lineWidth = on ? 2.5 : 1.5;
  g.beginPath(); g.roundRect(x - bw / 2, y - bh / 2, bw, bh, 7); g.fill(); g.stroke();
  const text = t(name), words = text.split(' '), half = ceil(words.length / 2), room = bw - 30;
  const fits = (ls: string[], px: number) => { g.font = font(px, '700'); return max(...ls.map(l => g.measureText(l).width)) <= room; };
  let lines = [text], px = min(14, floor(bh * 0.55));
  while (px > 9 && !fits(lines, px)) px--;
  if (!fits(lines, px) && words.length > 1 && bh >= 30) { lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')]; px = min(14, floor(bh / 2 - 3)); while (px > 9 && !fits(lines, px)) px--; }
  g.font = font(px, '700'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#fff' : NODE;
  lines.forEach((l, k) => g.fillText(l, x + 8, y + (k - (lines.length - 1) / 2) * (px + 2)));
  g.font = font(10, '700'); g.textAlign = 'left'; g.fillText(`§${n}`, x - bw / 2 + 5, bh < 30 ? y : y - bh / 2 + 9);
}
export function drawFlow(section: number) {
  const { g, w, h } = canvas('ovMap'), s = h / 150, left = 46, right = 62, gap = 12, bw = (w - left - right - gap * 3) / 4;
  const r1 = 24 * s, r2 = 38 * s, r3 = 20 * s, r4 = 20 * s, y1 = 4 * s + r1 / 2, y2 = y1 + r1 / 2 + 18 * s + r2 / 2, y3 = y2 + r2 / 2 + 16 * s + r3 / 2, y4 = h - 4 * s - r4 / 2;
  const xs = ROW.map((_, i) => left + bw / 2 + i * (bw + gap)), on = (id: Part) => (section === 9 ? lighted.has(id) : SECTION[id] === section);
  for (const x of [xs[0], xs[1]]) { arrow(g, [[x - 6, y1 + r1 / 2 + 1], [x - 6, y2 - r2 / 2 - 2]], QUIET, 1.5); arrow(g, [[x + 6, y2 - r2 / 2 - 1], [x + 6, y1 + r1 / 2 + 2]], QUIET, 1.5); }
  arrow(g, [[4, y1], [xs[0] - bw / 2 - 3, y1]], GOAL, 1.5);
  g.font = font(11, '700'); g.fillStyle = GOAL; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(t('goal'), 4, y1 - 3);
  part(g, [(xs[0] + xs[1]) / 2, y1], xs[1] - xs[0] + bw, r1, 'BT Navigator', 7, on('bt'));
  arrow(g, [[xs[1] + bw / 2 + 1, y1], [xs[2] - bw / 2 - 2, y1]], QUIET, 1.5);
  part(g, [(xs[2] + xs[3]) / 2, y1], xs[3] - xs[2] + bw, r1, 'Behavior Server', 7, on('behavior'));
  arrow(g, [[xs[2], y1 + r1 / 2 + 1], [xs[2], y2 - r2 / 2 - 2]], SPEED, 1.5);
  ROW.forEach(([id, name], i) => {
    part(g, [xs[i], y2], bw, r2, name, SECTION[id], on(id));
    if (i >= 1) arrow(g, [[xs[i] + bw / 2 + 1, y2], [xs[i] + bw / 2 + (i === 3 ? 12 : gap - 2), y2]], SPEED, 1.5);
  });
  g.font = font(11, '700'); g.fillStyle = QUIET; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t('wheels'), xs[3] + bw / 2 + 14, y2);
  part(g, [(xs[0] + xs[3]) / 2, y3], xs[3] - xs[0] + bw, r3, 'Map, TF, scan: read by the servers', 3, on('inputs'));
  for (const x of [xs[0], xs[1], xs[3]]) arrow(g, [[x, y3 - r3 / 2 - 1], [x, y2 + r2 / 2 + 2]], QUIET, 1.5);
  part(g, [w / 2, y4], w - 8, r4, 'Lifecycle Manager: brings all of them up', 8, on('manager'));
}
const light = (parts: Part[]) => { lighted = new Set(parts); };

/* section 1 */
const AHEAD_VIEW = { from: [6.4, -2.2, 10] as P3, to: [6.5, 1.5, 0] as P3, room: [[1.8, 0.1, 0], [11.2, 2.6, 0.9]] as [P3, P3] };
const CHAIR_AT: P3 = [6.3, 1.35, 1.05];
const GIVE = 3, GIVEN = 2.5;
let goalClock = 0;
const goalScene = once(() => {
  const { s, bot } = world3d();
  const goal = goalMark(s, B); loop(s, ring(0.12).map(([u, v]) => [A[0] + u, A[1] + v]), QUIET);
  const v = view('goalFig', { from: [6.5, -0.8, 9], to: [6.5, 1.5, 0], aspect: 2.1, top: 36, room: [[2, 0.6, 0], [11, 2.4, 0.3]] }, [s]);
  // turning the view teaches nothing here
  v.holder.style.pointerEvents = 'none';
  return { v, bot, goal };
});
/** A mouse pointer with its tip at `p`. */
function pointer(g: CanvasRenderingContext2D, [x, y]: [number, number]) {
  g.fillStyle = TEXT; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath();
  [[0, 0], [0, 17], [4.5, 13], [8, 20], [10.5, 19], [7, 12], [12.5, 12]].forEach(([u, v], i) => (i ? g.lineTo(x + u, y + v) : g.moveTo(x + u, y + v)));
  g.closePath(); g.fill(); g.stroke();
}
/** The velocity on the robot: a straight arrow, v for 2 s ahead, and an arc behind it, ω for 3 s. */
function velocityMarks(g: CanvasRenderingContext2D, at: (p: P3) => [number, number], [x, y, h]: Pose, [v, w]: [number, number]) {
  const z = 0.32;
  if (abs(v) > 0.02) {
    const tip: P3 = [x + 2 * v * cos(h), y + 2 * v * sin(h), z];
    arrow(g, [at([x, y, z]), at(tip)], SPEED, 3); small(g, 'v', at([tip[0] + 0.2 * cos(h), tip[1] + 0.2 * sin(h), z]), SPEED);
  }
  if (abs(w) > 0.02) {
    const r = 0.55, n = 16, sweep = max(-2.6, min(2.6, 3 * w)), pts = Array.from({ length: n + 1 }, (_, k) => { const a = h + PI + (sweep * k) / n; return at([x + r * cos(a), y + r * sin(a), z]); });
    arrow(g, pts, SPEED, 3); const a = h + PI + sweep; small(g, 'ω', at([x + (r + 0.22) * cos(a), y + (r + 0.22) * sin(a), z]), SPEED);
  }
}
export function drawGoal(passed: number) {
  const c = goalScene(), trip = TRIP();
  goalClock += passed; if (goalClock > GIVE + trip.length * DT + 2.5) goalClock = 0;
  const giving = goalClock < GIVE, given = goalClock >= GIVEN, k = giving ? 0 : min(trip.length - 1, floor((goalClock - GIVE) / DT)), step = trip[k];
  // the goal is set as in RViz: a click at B, then a drag that turns the arrow to the heading
  const drag = min(1, max(0, (goalClock - 0.5) / (GIVEN - 0.5))), ease = 1 - (1 - drag) ** 3, heading = B[2] + 1.4 * (1 - ease);
  c.goal.visible = goalClock >= 0.5; c.goal.rotation.z = heading; c.goal.scale.set(0.3 + 0.7 * ease, 0.3 + 0.7 * ease, 1);
  place(c.bot, step.pose);
  const { g, w, h, at } = c.v.draw();
  if (goalClock > 0.2 && goalClock < 0.9) {
    const r = 0.1 + 0.5 * (goalClock - 0.2);
    line(g, ring(r).concat([ring(r)[0]]).map(([u, v]) => at([B[0] + u, B[1] + v, 0.02])), GOAL, 2);
  }
  if (drag > 0 && !given) {
    const reach = 0.75 * ease, arc = Array.from({ length: 13 }, (_, n) => { const a = B[2] + ((heading - B[2]) * n) / 12; return at([B[0] + 0.55 * cos(a), B[1] + 0.55 * sin(a), 0.02]); });
    line(g, [at([B[0], B[1], 0.02]), at([B[0] + max(reach, 0.6), B[1], 0.02])], GOAL, 1.5, [4, 3]); line(g, arc, GOAL, 2);
    small(g, 'θ', at([B[0] + 1.0 * cos((heading + B[2]) / 2), B[1] + 1.0 * sin((heading + B[2]) / 2), 0.02]), GOAL);
  }
  if (goalClock > 0.1 && !given) pointer(g, at(drag > 0 ? [B[0] + 0.75 * ease * cos(heading), B[1] + 0.75 * ease * sin(heading), 0.02] : [B[0], B[1], 0.02]));
  if (given) tag(g, 'B', at([B[0] - 0.75, B[1] + 0.15, 0.05]), GOAL, w, h);
  label(g, 'A', at([A[0] - 0.35, A[1] - 0.35, 0.05]), QUIET);
  if (!giving) velocityMarks(g, at, step.pose, [step.out[0], step.out[1]]);
  const mid = w / 2;
  label(g, 'goal: a pose', [mid - 44, 18], GOAL, 'right', mid - 56);
  label(g, 'wheels: a velocity', [mid + 44, 18], SPEED, 'left', mid - 56);
  g.strokeStyle = TEXT; g.lineWidth = 1.5; g.beginPath(); g.roundRect(mid - 24, 8, 48, 20, 5); g.stroke(); label(g, 'Nav2', [mid, 18], TEXT, 'center');
  arrow(g, [[mid - 40, 18], [mid - 27, 18]], QUIET, 1.5); arrow(g, [[mid + 26, 18], [mid + 40, 18]], QUIET, 1.5);
  commands('goalTime', trip, giving ? -1 : k, given);
}
/** The whole trip on one time line: the goal once at 0 s, and a velocity command every 0.05 s up to now. */
function commands(id: string, trip: Step[], k: number, given: boolean) {
  const c = canvas(id), g = c.g, S = c.h / 92, l = 96, r = c.w - 12, end = trip.at(-1)!.t, now = k < 0 ? -1 : trip[k].t, X = (s: number) => l + ((r - l) * s) / end;
  const y1 = 18 * S, band = [44 * S, 64 * S], axis = 80 * S;
  label(g, 'goal', [l - 12, y1 - 7 * S], GOAL, 'right'); small(g, 'once', [l - 12, y1 + 8 * S], GOAL, 'right');
  g.fillStyle = given ? GOAL : DIM; g.beginPath(); g.moveTo(X(0), y1 - 8); g.lineTo(X(0) + 7, y1); g.lineTo(X(0), y1 + 8); g.lineTo(X(0) - 7, y1); g.fill();
  label(g, 'v and ω', [l - 12, (band[0] + band[1]) / 2 - 7 * S], SPEED, 'right'); small(g, 'every 0.05 s', [l - 12, (band[0] + band[1]) / 2 + 8 * S], SPEED, 'right');
  for (const s of trip) line(g, [[X(s.t), band[0]], [X(s.t), band[1]]], s.t <= now ? SPEED : '#2a2e33', 1);
  line(g, [[l, axis - 10 * S], [r, axis - 10 * S]], QUIET, 1);
  for (let s = 0; s <= end; s += 5) small(g, `${s} s`, [X(s), axis], QUIET);
  if (now >= 0) line(g, [[X(now), 4], [X(now), axis - 10 * S]], TEXT, 1.5);
}

/* section 2 */
let aiming: 'straight' | 'path' = 'straight';
const straightPlay = player(1, 2), STRAIGHT = once(straight);
const straightScene = once(() => {
  const { s, bot } = world3d(), path = ribbon(s, PATH), touch = outline(s, DANGER), aim = ribbon(s, SOLID, 2);
  goalMark(s, B); place(touch, STRAIGHT().at(-1)!);
  return { v: view('aimFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]), bot, path, touch, aim };
});
export const setAim = (k: 'straight' | 'path') => { aiming = k; straightPlay.reset(); };
export function drawAim(passed: number) {
  const c = straightScene(), straightOn = aiming === 'straight';
  const poses = straightOn ? STRAIGHT() : TRIP().map(s => s.pose), k = straightPlay.at(passed, poses.length, straightOn ? 0.04 : DT), hit = STRAIGHT().at(-1)!;
  place(c.bot, poses[k]);
  c.path(straightOn ? [] : onFloor(TRIP()[0].path));
  c.aim(straightOn ? [[A[0], A[1], 0.03], [B[0], B[1], 0.03]] : []);
  c.touch.visible = straightOn;
  const { g, w, h, at } = c.v.draw();
  label(g, 'goal B', at([B[0], B[1], 0.45]), GOAL);
  label(g, 'A', at([A[0] - 0.6, A[1] + 0.2, 0.05]), TEXT);
  label(g, 'chair', at(CHAIR_AT), TEXT);
  if (straightOn) tag(g, 'the straight line: it touches the chair here', at([hit[0] - 0.9, hit[1] - 0.55, 0.05]), DANGER, w, h);
  else tag(g, 'a path round the chair', at([8.6, 2.35, 0.05]), PATH, w, h);
  hint(g, w, h + 18);
}

/* section 3 */
const SEEN_AT = 330;
export type Layer = 'map' | 'scan' | 'odometry' | 'amcl' | 'all';
let layer: Layer = 'map';
export const setLayer = (l: Layer) => { layer = l; };
const framesScene = once(() => {
  const s = lit(), bot = robot(s).g, frames = [triad(s), triad(s), triad(s)], beams = dots3(s, SCAN, 0.15, true);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(NX * RES + 6, NY * RES + 6), flat(FLOOR_C)); ground.position.set(ORIGIN + (NX * RES) / 2, ORIGIN + (NY * RES) / 2, -0.002); s.add(ground);
  const links = [ribbon(s, MESSAGE, 2), ribbon(s, MESSAGE, 2)], hits = dots3(s, SCAN, 0.3, true), chair = boxes(s, CHAIR, SOLID, 0.3);
  const spot = loop(s, [[CHAIR_BOX.x0, CHAIR_BOX.y0], [CHAIR_BOX.x1, CHAIR_BOX.y0], [CHAIR_BOX.x1, CHAIR_BOX.y1], [CHAIR_BOX.x0, CHAIR_BOX.y1]], TEXT); spot.position.z = 0.02;
  return { v: view('framesFig', { from: [5.4, -2.6, 11.5], to: [5.4, 1.7, 0], aspect: 2.0, top: 50, room: [[-0.3, -0.3, 0], [10.6, 3.0, 0.6]] }, [s]), bot, frames, beams, hits, chair, spot, links, map: mapFloor(s, saved()) };
});
/** The saved map on the floor, occupied cells black as in RViz; free cells mid grey rather than RViz's light grey, so that the white scan shows on them. */
function mapFloor(s: THREE.Scene, occ: Uint8Array) {
  const c = Object.assign(document.createElement('canvas'), { width: NX, height: NY }), q = c.getContext('2d')!, img = q.createImageData(NX, NY);
  for (let n = 0; n < NX * NY; n++) img.data.set(occ[n] ? [0, 0, 0, 255] : [140, 144, 148, 255], ((NY - 1 - floor(n / NX)) * NX + (n % NX)) * 4);
  q.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c); map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(NX * RES, NY * RES), new THREE.MeshBasicMaterial({ map })); mesh.position.set(ORIGIN + (NX * RES) / 2, ORIGIN + (NY * RES) / 2, 0); s.add(mesh);
  return mesh;
}
/** Where the chain puts each frame, and the scan drawn from base_link. */
const CHAIR_BOX: Box = { x0: min(...CHAIR.map(b => b.x0)), y0: min(...CHAIR.map(b => b.y0)), z0: 0, x1: max(...CHAIR.map(b => b.x1)), y1: max(...CHAIR.map(b => b.y1)), z1: 1 };
const CHAIN_AT = once(() => {
  const real = TRIP()[SEEN_AT].pose, rel = compose(invert(A), real);
  // the wheels' count is 4 % long, 40 cm to the side and 7 degrees off by now, much more than a real robot's, so that odom stands clear of map
  const odo: Pose = [rel[0] * 1.04, rel[1] + 0.4, rel[2] + 0.12];
  const odom = compose(real, invert(odo)), base = compose(odom, odo), laser = compose(base, [LASER[0], LASER[1], 0]), { ranges, angles } = scan2d(real);
  // drawn on the floor, not at the LiDAR's height, so that from above each point sits on the map cell it hit
  const scan = angles.flatMap((a, i) => (ranges[i] < 12 ? [[laser[0] + ranges[i] * cos(laser[2] + a), laser[1] + ranges[i] * sin(laser[2] + a), 0.03] as P3] : []));
  return { real, odom, base, scan, onChair: scan.filter(([x, y]) => insideBox([x, y], CHAIR_BOX, 0.08)) };
});
const SOURCE: Record<Layer, string> = { map: 'map: loaded by Map Server', scan: 'scan: from the LiDAR, on the topic scan', odometry: "robot's position (TF): odom → base_link, from odometry", amcl: "robot's position (TF): map → odom, from AMCL", all: "map, scan and the robot's position (TF) together" };
export function drawFrames() {
  const all = layer === 'all', c = framesScene(), { real, odom, base, scan, onChair } = CHAIN_AT(), scanned = layer === 'scan' || layer === 'amcl' || all;
  place(c.bot, real);
  c.map.visible = layer === 'map' || layer === 'amcl' || all;
  c.spot.visible = layer === 'map';
  c.chair.visible = layer === 'scan' || all;
  c.beams(scanned ? scan : []);
  c.hits(layer === 'scan' || all ? onChair : []);
  const shown = [layer === 'amcl' || all, layer === 'amcl' || layer === 'odometry' || all, layer === 'odometry' || all];
  [[0, 0, 0] as Pose, odom, base].forEach((p, i) => { place(c.frames[i], p); c.frames[i].visible = shown[i]; });
  c.links[0](shown[0] ? [[0, 0, 0.05], [odom[0], odom[1], 0.05]] : []); c.links[1](shown[2] ? [[odom[0], odom[1], 0.05], [base[0], base[1], 0.05]] : []);
  const { g, w, h, at } = c.v.draw();
  label(g, SOURCE[layer], [12, 14], layer === 'map' || layer === 'scan' ? TEXT : all ? TEXT : MESSAGE, 'left', w - 24);
  const under = at([(CHAIR_BOX.x0 + CHAIR_BOX.x1) / 2, (CHAIR_BOX.y0 + CHAIR_BOX.y1) / 2, 0]);
  const pointTo = (text: string, color: string) => { const p: [number, number] = [under[0] - 30, under[1] - 40]; line(g, [[p[0] + 4, p[1] + 6], [under[0] - 4, under[1] - 4]], color, 1); label(g, text, p, color, 'right'); };
  if (layer === 'map') { tag(g, 'black: occupied when the map was saved', at([6, 4.3, 0]), TEXT, w, h); pointTo('chair: not on the map', TEXT); }
  if (layer === 'scan') pointTo('these points are on the chair', SCAN);
  if (all) pointTo('chair: only in the scan', SCAN);
  if (shown[0]) tag(g, 'map', at([-0.05, -0.25, 0]), MESSAGE, w, h);
  if (shown[1]) tag(g, 'odom', at([odom[0] + 0.2, odom[1] - 0.45, 0]), MESSAGE, w, h);
  if (shown[2]) tag(g, 'base_link', at([base[0] - 0.4, base[1] - 0.7, 0]), MESSAGE, w, h);
  if (layer === 'odometry') label(g, 'adds up how far each wheel has turned', [12, 32], MESSAGE, 'left', w - 24);
  if (layer === 'amcl') label(g, 'moves odom so that the scan drawn from base_link fits the map', [12, 32], MESSAGE, 'left', w - 24);
  if (all) label(g, "the scan lies on the map's walls", [12, h - 14], SCAN, 'left');
  hint(g, w, h + 18);
}

/* section 4 */
const plannerPlay = player(1, 3);
const FRAMES = 30;
const plannerScene = once(() => {
  const { s, bot } = world3d();
  place(bot, A); goalMark(s, B); costFloor(s, costmap(occupancy()), GLOBAL_ALPHA); ribbon(s, PATH)(onFloor(TRIP()[0].path, 0.035));
  return view('planFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]);
});
const LANES = ['BT Navigator', 'Planner Server', 'Controller Server', 'RViz, others'];
const MESSAGES: { from: number; to: number; text: string; color: string; dash?: boolean }[] = [
  { from: 0, to: 1, text: 'ComputePathToPose goal: the goal pose', color: GOAL },
  { from: 1, to: 0, text: 'result: the path', color: PATH },
  { from: 1, to: 3, text: 'topic plan: a copy', color: PATH, dash: true },
  { from: 0, to: 2, text: 'FollowPath goal: the path', color: PATH },
];
export function drawPlanner(passed: number) {
  const { g, w, h, at } = plannerScene().draw();
  tag(g, 'global costmap', at([4.6, 0.3, 0.05]), TEXT, w, h);
  label(g, 'path', at([6.3, 2.2, 0.05]), PATH);
  label(g, 'A', at([A[0], A[1], 1.0]), TEXT);
  label(g, 'goal B', at([B[0], B[1], 0.45]), GOAL);
  hint(g, w, h + 18);
  sequence('planSeq', plannerPlay.at(passed, MESSAGES.length * FRAMES, 1 / 30) / FRAMES);
}
/** Lifelines of the nodes and the messages between them, drawn up to `upto`, from 0 to the number of messages. */
function sequence(id: string, upto: number) {
  const c = canvas(id), g = c.g, top = 26, lane = (i: number) => 48 + ((c.w - 96) * i) / 3, row = (c.h - top - 10) / MESSAGES.length;
  LANES.forEach((name, i) => { label(g, name, [lane(i), 11], i === 3 ? QUIET : TEXT, 'center', (c.w - 96) / 3 - 12); line(g, [[lane(i), top], [lane(i), c.h - 4]], DIM, 1.5, [4, 4]); });
  MESSAGES.forEach((m, k) => {
    const part = min(1, max(0, upto - k)); if (!part) return;
    const y = top + row * (k + 0.62), a = lane(m.from), b = lane(m.to), end = a + (b - a) * part;
    arrow(g, [[a, y], [end, y]], m.color, 2, m.dash ? [5, 4] : []);
    if (part === 1) label(g, m.text, m.to === 3 ? [b - 4, y - 11] : [lane(0) + 4, y - 11], m.color, m.to === 3 ? 'right' : 'left', c.w - 60);
  });
}

/* section 5 */
const drivePlay = player(1, 2.5);
const driveScene = once(() => {
  const { s, bot } = world3d(), path = ribbon(s, PATH), local = loop(s, [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]], QUIET), cost = costFloor(s, costmap(occupancy()), LOCAL_ALPHA), check = ribbon(s, GOAL, 3);
  goalMark(s, B); check([...ring(0.25), ring(0.25)[0]].map(([u, v]) => [B[0] + u, B[1] + v, 0.04] as P3));
  return { v: view('driveFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]), bot, path, local, cost, at: -1 };
});
export const restartDrive = () => drivePlay.reset();
export function drawDrive(passed: number) {
  const c = driveScene(), trip = TRIP(), k = drivePlay.at(passed, trip.length), step = trip[k];
  place(c.bot, step.pose); c.path(onFloor(step.path)); c.local.position.set(step.pose[0], step.pose[1], 0);
  if (c.at !== k) { c.cost.around([step.pose[0], step.pose[1]], 1.5); c.at = k; }
  const { g, w, h, at } = c.v.draw();
  tag(g, 'local costmap, 3 m × 3 m', at([step.pose[0] - 1.5, step.pose[1] + 1.5, 0.05]), TEXT, w, h);
  tag(g, 'goal checker: 0.25 m round B', at([B[0], B[1] + 0.55, 0.05]), GOAL, w, h);
  hint(g, w, h + 18);
  times('driveTime', trip, k);
}
/** The whole trip on one time line: each check of the path, filled when the Planner Server made a new one and open when the old one was kept, and every velocity command. */
function times(id: string, trip: Step[], k: number) {
  const c = canvas(id), g = c.g, l = 12, r = c.w - 12, end = trip.at(-1)!.t, x = (s: number) => l + ((r - l) * s) / end, now = trip[k].t, y = (f: number) => f * c.h;
  label(g, 'path, checked once a second', [l, y(0.08)], PATH, 'left', c.w * 0.55);
  const kx = r - 96;
  g.beginPath(); g.arc(kx, y(0.08), 5, 0, 7); g.fillStyle = PATH; g.fill(); small(g, 'new', [kx + 9, y(0.08)], PATH, 'left');
  g.beginPath(); g.arc(kx + 48, y(0.08), 5, 0, 7); g.strokeStyle = PATH; g.lineWidth = 2; g.stroke(); small(g, 'kept', [kx + 57, y(0.08)], PATH, 'left');
  label(g, 'cmd_vel_nav, 20 a second', [l, y(0.52)], SPEED, 'left', c.w * 0.6);
  const kept = trip.find(s => s.planned && !s.replanned);
  if (kept) { line(g, [[x(kept.t - 0.5), y(0.16)], [x(kept.t - 0.5), y(0.42)]], QUIET, 1, [3, 3]); small(g, 'under 4 m of path left →', [x(kept.t - 0.5) - 4, y(0.38)], QUIET, 'right'); }
  for (const s of trip) {
    const past = s.t <= now, px = x(s.t);
    line(g, [[px, y(0.6)], [px, y(0.72)]], past ? SPEED : DIM, 1);
    if (s.planned) { g.beginPath(); g.arc(px, y(0.25), 5, 0, 7); if (s.replanned) { g.fillStyle = past ? PATH : DIM; g.fill(); } else { g.strokeStyle = past ? PATH : DIM; g.lineWidth = 2; g.stroke(); } }
  }
  line(g, [[l, y(0.8)], [r, y(0.8)]], QUIET, 1);
  for (let s = 0; s <= end; s += 5) { line(g, [[x(s), y(0.8)], [x(s), y(0.8) + 3]], QUIET, 1); small(g, `${s} s`, [x(s), y(0.92)], QUIET); }
  line(g, [[x(now), y(0.2)], [x(now), y(0.78)]], TEXT, 1.5);
}

/* section 6 */
let guarding = true;
const guardPlay = player(1, 2.5, 4);
const guardScene = once(() => {
  const { s, bot } = world3d(), who = person(s), beams = dots3(s, SCAN, 0.05, true), caught = dots3(s, DANGER, 0.13, true);
  const ahead = Array.from({ length: 12 }, () => ribbon(s, FOOTPRINT_C, 1.5)), hit = ribbon(s, DANGER, 3);
  return { v: view('guardFig', { from: [5.3, -0.4, 6.6], to: [5.3, 1.5, 0.2], aspect: 1.6, room: [[3.9, 0.5, 0], [6.6, 2.6, 0.6]] }, [s]), bot, who, beams, caught, ahead, hit };
});
export const setGuard = (on: boolean) => { guarding = on; guardPlay.reset(4); };
const within = ([x, y, h]: Pose, [px, py]: P2) => { const u = (px - x) * cos(h) + (py - y) * sin(h), v = -(px - x) * sin(h) + (py - y) * cos(h); return abs(u) <= FOOTPRINT[0][0] && abs(v) <= FOOTPRINT[0][1]; };
export function drawGuard(passed: number) {
  const c = guardScene(), trip = guarding ? GUARDED() : UNGUARDED(), k = guardPlay.at(passed, trip.length), step = trip[k], who = step.person!, end = !guarding && k === trip.length - 1;
  place(c.bot, step.pose); c.who.position.set(who[0], who[1], 0);
  const seen = points(step.pose, who), stopAt = floor(step.stop / SIM_STEP + 1e-6) - 1, first = step.ahead[stopAt];
  c.ahead.forEach((o, i) => o(i < step.ahead.length && i !== stopAt && i % 3 === 2 ? footprintAt(step.ahead[i]) : []));
  c.hit(first ? footprintAt(first) : []);
  c.beams(atLidar(seen.filter(p => !first || !within(first, p)))); c.caught(first ? atLidar(seen.filter(p => within(first, p))) : []);
  const { g, w, h, at } = c.v.draw();
  const last = step.ahead.at(-1) ?? step.pose;
  tag(g, 'footprint, 0.1 s to 1.2 s ahead', at([last[0] + 0.2, last[1] - 0.55, 0.05]), FOOTPRINT_C, w, h);
  if (!end) label(g, 'person', at([who[0], who[1] + 0.3, 1.9]), TEXT);
  if (first && !end) tag(g, guarding ? 'scan points inside: slow down' : 'would touch, and nothing acts', at([first[0], first[1] + 0.6, 0.05]), DANGER, w, h);
  if (end) tag(g, 'it runs into the person', at([who[0], who[1], 1.9]), DANGER, w, h);
  hint(g, w, h + 18);
  chain('guardChain', trip, k);
}
const CHAIN = ['Controller Server', 'Velocity Smoother', 'Collision Monitor'];
const TOPICS = ['cmd_vel_nav', 'cmd_vel_smoothed', 'cmd_vel'];
/** The chain of nodes with their topics, and under it the forward velocity into the Collision Monitor and out of it, up to step `k`. */
function chain(id: string, trip: Step[], k: number) {
  const c = canvas(id), g = c.g, n = 3, gap = 18, bw = (c.w - 60 - gap * n) / n, y = 18;
  const size = blockPx(g, bw, CHAIN.map(name => ({ name, sub: '' })));
  CHAIN.forEach((name, i) => {
    const x = 4 + bw / 2 + i * (bw + gap);
    block(g, [x, y], bw, 32, i === 2 && !guarding ? 'Collision Monitor: off' : name, '', NODE, !(i === 2 && !guarding), size);
    arrow(g, [[x + bw / 2 + 2, y], [x + bw / 2 + gap - 2, y]], SPEED, 1.5);
    label(g, TOPICS[i], [x + bw / 2 + gap / 2, y + 28], SPEED, 'center', bw);
  });
  label(g, 'wheels', [c.w - 6, y], QUIET, 'right');
  const top = 96, bottom = c.h - 22, l = 52, r = c.w - 12, t0 = 4, t1 = 9.5, x = (s: number) => l + ((r - l) * (s - t0)) / (t1 - t0), yv = (v: number) => bottom - ((bottom - top) * v) / 0.5;
  line(g, [[l, bottom], [r, bottom]], QUIET, 1); line(g, [[l, top], [l, bottom]], QUIET, 1);
  for (let s = t0; s <= t1; s++) small(g, `${s} s`, [x(s), bottom + 12], QUIET);
  small(g, '0.5 m/s', [l - 4, top], QUIET, 'right'); small(g, 'v', [l - 4, (top + bottom) / 2], QUIET, 'right'); small(g, '0', [l - 4, bottom], QUIET, 'right');
  const shown = trip.slice(0, k + 1).filter(s => s.t >= t0);
  const trace = (pick: (s: Step) => number, color: string) => { if (shown.length > 1) line(g, shown.map(s => [x(s.t), yv(pick(s))] as [number, number]), color, 2); };
  trace(s => s.smoothed[0], QUIET); trace(s => (guarding ? s.out[0] : s.smoothed[0]), SPEED);
  if (guarding) { small(g, 'into the Collision Monitor', [l + 8, top - 12], QUIET, 'left'); small(g, 'to the wheels', [r, top - 12], SPEED, 'right'); }
  else small(g, 'into the Collision Monitor and on to the wheels, unchanged', [l + 8, top - 12], SPEED, 'left');
  if (!guarding && k === trip.length - 1) label(g, '✕ contact', [x(trip[k].t) + 4, yv(trip[k].smoothed[0]) - 12], DANGER, 'left');
}

/* section 7 */
let jam: 'blocked' | 'parked' = 'blocked';
const treePlay = player(2, 3, 1.5);
const treeScene = once(() => {
  const { s, bot } = world3d(), old = ribbon(s, QUIET, 2.5), path = ribbon(s, PATH), carts = CARTS.map(b => boxes(s, [b], CART)), pallet = boxes(s, [PALLET], CART);
  goalMark(s, B);
  return { v: view('treeFig', { from: [6, -5.5, 12], to: [6, 3.6, 0], aspect: 1.55, room: [[0, 0, 0], [12, 8, 0.5]] }, [s]), bot, old, path, carts, pallet };
});
export const setJam = (k: 'blocked' | 'parked') => { jam = k; treePlay.reset(k === 'blocked' ? 1.5 : PALLET_AT - 1); };
/** A cross drawn on the overlay, for what is blocked or has failed. */
function cross(g: CanvasRenderingContext2D, [x, y]: [number, number], r = 7) { line(g, [[x - r, y - r], [x + r, y + r]], DANGER, 3); line(g, [[x - r, y + r], [x + r, y - r]], DANGER, 3); }
const insideBox = ([x, y]: P2, b: Box, m = 0.1) => x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m;
const RECOVERY_NAME: Record<string, string> = { clear: 'Clear costmaps', spin: 'Spin 90°', wait: 'Wait 5 s', backup: 'Back up 30 cm' };
export function drawTree(passed: number) {
  const c = treeScene(), trip = jam === 'blocked' ? BLOCKED() : PARKED(), k = treePlay.at(passed, trip.length), step = trip[k];
  place(c.bot, step.pose); c.path(onFloor(step.path));
  const old = TRIP()[0].path, blocked = jam === 'blocked' && step.placed.length > 0;
  c.old(blocked ? onFloor(old, 0.02) : []);
  c.carts.forEach((m, i) => { m.visible = step.placed.includes(CARTS[i]); }); c.pallet.visible = step.placed.includes(PALLET);
  const { g, w, h, at } = c.v.draw();
  label(g, `t = ${step.t.toFixed(1)} s, shown at twice the speed`, [14, 14], QUIET, 'left');
  if (blocked) {
    CARTS.forEach(b => { const hit = old.find(p => insideBox(p, b)); if (hit) cross(g, at([hit[0], hit[1], 0.05])); label(g, 'cart', at([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 1.2]), TEXT); });
    tag(g, 'old path', at([4.6, 0.75, 0.05]), QUIET, w, h);
  }
  if (jam === 'parked' && step.placed.length) { cross(g, at([B[0], B[1], 1.05]), 9); tag(g, 'pallet on the goal', at([10.5, 2.35, 1.3]), TEXT, w, h); }
  const near = at([step.pose[0], step.pose[1] - 0.7, 0.05]);
  if (step.failed && !RECOVERIES.includes(step.doing)) tag(g, 'no path', near, DANGER, w, h);
  else if (RECOVERIES.includes(step.doing)) tag(g, RECOVERY_NAME[step.doing], near, TEXT, w, h);
  if (step.doing === 'arrived') tag(g, 'arrived', at([B[0], B[1] - 0.6, 0.05]), GOAL, w, h);
  hint(g, w, h + 18);
  tree('treeDiag', trip, k);
}
/** A small picture of each recovery, centred on `p`, about 24 px across. */
function icon(g: CanvasRenderingContext2D, kind: string, [x, y]: [number, number], color: string) {
  g.strokeStyle = color; g.lineWidth = 2;
  if (kind === 'clear') { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) g.strokeRect(x + i * 8 - 3, y + j * 8 - 3, 6, 6); line(g, [[x - 13, y + 12], [x + 13, y - 12]], color, 2); }
  if (kind === 'spin') { g.beginPath(); g.arc(x, y, 10, -PI / 2, PI); g.stroke(); arrow(g, [[x - 10, y - 2], [x - 10, y + 1]], color, 2); }
  if (kind === 'wait') { g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke(); line(g, [[x, y], [x, y - 7]], color, 2); line(g, [[x, y], [x + 5, y]], color, 2); }
  if (kind === 'backup') { g.strokeRect(x - 1, y - 6, 14, 12); arrow(g, [[x - 2, y], [x - 14, y]], color, 2); }
}
/** The default tree in short: Navigate with its two children, the four recoveries it takes in turn when Navigate fails, then Navigate again. */
function tree(id: string, trip: Step[], k: number) {
  const c = canvas(id), g = c.g, step = trip[k], doing: Doing = step.doing, S = c.h / 210;
  const flash = (pick: (s: Step) => boolean, n: number) => trip.slice(max(0, k - n), k + 1).some(pick);
  const planning = flash(s => s.replanned, 10), failed = flash(s => s.failed, 40), recovering = RECOVERIES.includes(doing);
  const W = c.w, mid = W / 2, y = [20 * S, 64 * S, 108 * S, 168 * S], rh = 26 * S, top = 0.44 * W;
  const kids = [{ id: 'plan', name: 'ComputePathToPose' }, { id: 'follow', name: 'FollowPath' }], kw = (W - 76) / 2;
  const tw = (W - 76 - 18) / 4, th = 58 * S, names = RECOVERIES.map(r => RECOVERY_NAME[r]);
  const px = min(blockPx(g, top, [{ name: 'Navigate', sub: '' }, { name: 'Recoveries, in turn', sub: '' }]), blockPx(g, kw - 8, kids.map(n => ({ name: n.name, sub: '' }))), 13);
  const lpx = min(px, blockPx(g, tw + 4, names.map(name => ({ name, sub: '' }))));
  const xs = kids.map((_, i) => 38 + kw / 2 + i * kw), txs = RECOVERIES.map((_, i) => 38 + tw / 2 + i * (tw + 6));
  kids.forEach((_, i) => line(g, [[xs[i], y[1] - rh / 2], [xs[i], y[0] + rh / 2]], DIM, 1));
  txs.forEach(x => line(g, [[x, y[3] - th / 2], [x, y[2] + rh / 2]], DIM, 1));
  const fail = failed ? DANGER : `${DANGER}88`;
  arrow(g, [[mid + top / 2, y[0]], [W - 12, y[0]], [W - 12, y[2]], [mid + top / 2 + 2, y[2]]], fail, failed ? 2.5 : 1.5, failed ? [] : [4, 3]);
  const note = (text: string, x: number, color: string) => { g.font = font(lpx, '500'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t(text), x, y[0] - 10 * S); };
  note('fails', (mid + top / 2 + W - 12) / 2, fail);
  const back = !recovering && flash(s => RECOVERIES.includes(s.doing), 20), again = back ? TEXT : QUIET;
  arrow(g, [[mid - top / 2, y[2]], [12, y[2]], [12, y[0]], [mid - top / 2 - 2, y[0]]], again, back ? 2.5 : 1.5, back ? [] : [4, 3]);
  note('again', (mid - top / 2 + 12) / 2, again);
  block(g, [mid, y[0]], top, rh, 'Navigate', '', NODE, doing === 'follow' && !failed, px);
  kids.forEach((n, i) => {
    const bad = n.id === 'plan' && failed, on = n.id === 'plan' ? planning || bad : doing === 'follow' && !failed;
    block(g, [xs[i], y[1]], kw - 8, rh, n.name, '', bad ? DANGER : NODE, on, px);
  });
  block(g, [mid, y[2]], top, rh, 'Recoveries, in turn', '', RECOVER, recovering, px);
  RECOVERIES.forEach((r, i) => {
    const on = doing === r, col = on ? TEXT : RECOVER;
    block(g, [txs[i], y[3]], tw, th, '', '', RECOVER, on);
    icon(g, r, [txs[i], y[3] - 9 * S], col);
    g.font = font(lpx, '700'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t(names[i]), txs[i], y[3] + 17 * S);
  });
}

/* section 8 */
const NODES = ['map_server', 'amcl', 'controller_server', 'smoother_server', 'planner_server', 'behavior_server', 'velocity_smoother', 'collision_monitor', 'bt_navigator'];
const STATES = ['unconfigured', 'inactive', 'active'];
const STATE_C = [UNCONFIGURED, INACTIVE, ACTIVE];
const BEAT = 4, STEP8 = 0.35, CRASH = 1;
let story: 'start' | 'fail' = 'start', clock = 0;
export const setLife = (k: 'start' | 'fail') => { story = k; clock = k === 'fail' ? 0.3 : 0; };
/** Each node's state at time `s`, with the transition it is in. */
function states(s: number): { state: number; moving: number; note: string } {
  const n = NODES.length;
  if (story === 'start') {
    const i = floor(s / STEP8);
    return i < n ? { state: 0, moving: i, note: 'configure each, in the order of the list' } : i < 2 * n ? { state: 1, moving: i - n, note: 'then activate each, in the same order' } : { state: 2, moving: -1, note: 'all active: Nav2 takes goals' };
  }
  if (s < CRASH) return { state: 2, moving: -1, note: 'all active, each sending a heartbeat' };
  if (s < CRASH + BEAT) return { state: 2, moving: -1, note: `planner_server has crashed: no heartbeat for ${(s - CRASH).toFixed(1)} s` };
  const i = floor((s - CRASH - BEAT) / STEP8);
  return i < n ? { state: 2, moving: n - 1 - i, note: 'after 4 s: deactivate each, the last first' } : i < 2 * n ? { state: 1, moving: 2 * n - 1 - i, note: 'then clean up each, the last first' } : { state: 0, moving: -1, note: 'all down; if planner_server is back within 10 s, all start again' };
}
const stateDot = (g: CanvasRenderingContext2D, p: [number, number], k: number, r = 7) => {
  dot(g, p, r, STATE_C[k]);
  if (k === 0) { g.strokeStyle = INACTIVE; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.stroke(); }
};
export function drawLife(passed: number) {
  clock += passed; if (clock > (story === 'start' ? 2 * NODES.length * STEP8 + 3 : CRASH + BEAT + 2 * NODES.length * STEP8 + 3)) clock = story === 'fail' ? 0.3 : 0;
  const c = canvas('lifeDiag'), g = c.g, left = 150, col = (c.w - left - 10) / 3, top = 62, row = (c.h - top - 56) / NODES.length, s = states(clock), crashed = story === 'fail' && clock >= CRASH;
  STATES.forEach((name, j) => { const x = left + col * (j + 0.5); label(g, name, [x + 8, 14], j === 0 ? INACTIVE : STATE_C[j], 'center', col - 24); stateDot(g, [x + 8 - g.measureText(t(name)).width / 2 - 12, 14], j, 5); });
  ['configure →', 'activate →'].forEach((name, j) => label(g, name, [left + col * (j + 1), 33], QUIET, 'center', col));
  ['← clean up', '← deactivate'].forEach((name, j) => label(g, name, [left + col * (j + 1), 50], QUIET, 'center', col));
  small(g, 'heartbeat', [left - 4, 50], QUIET, 'right');
  const beat = (clock * 4) % 1 < 0.4;
  NODES.forEach((name, i) => {
    const y = top + row * (i + 0.5), gone = crashed && name === 'planner_server';
    const up = story === 'start' ? (i < s.moving || s.moving < 0 ? s.state + (s.moving < 0 ? 0 : 1) : s.state) : s.moving < 0 ? s.state : (i > s.moving ? s.state - 1 : s.state);
    const at = i === s.moving ? (story === 'start' ? s.state + (clock % STEP8) / STEP8 : s.state - ((clock - CRASH - BEAT) % STEP8) / STEP8) : up;
    label(g, gone ? `${name} ✕` : name, [left - 16, y], gone ? DANGER : TEXT, 'right');
    line(g, [[left, y], [left + col * 3, y]], '#262626', 1);
    if (gone) return;
    const k = Math.round(min(2, max(0, at)));
    if (k === 2 && beat) dot(g, [left - 6, y], 3, TEXT);
    stateDot(g, [left + col * (min(2, max(0, at)) + 0.5), y], k);
  });
  if (crashed && clock < CRASH + BEAT) {
    const part = (clock - CRASH) / BEAT, y = c.h - 34;
    g.fillStyle = '#262626'; g.fillRect(left, y - 3, col * 3, 6); g.fillStyle = DANGER; g.fillRect(left, y - 3, col * 3 * part, 6);
    small(g, 'bond timeout, 4 s', [left - 8, y], DANGER, 'right');
  }
  label(g, s.note, [c.w / 2, c.h - 12], crashed ? DANGER : TEXT, 'center', c.w - 20);
}

/* section 9 */
const START_UP = 1.5;
let runClock = 0;
const runScene = once(() => {
  const { s, bot } = world3d(), path = ribbon(s, PATH), beams = dots3(s, SCAN, 0.06);
  goalMark(s, B);
  return { v: view('runFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]), bot, path, beams };
});
export const restartRun = () => { runClock = 0; };
export function drawRun(passed: number) {
  const c = runScene(), trip = TRIP();
  runClock += passed; if (runClock > START_UP + trip.length * DT + 2.5) runClock = 0;
  const starting = runClock < START_UP, k = starting ? 0 : min(trip.length - 1, floor((runClock - START_UP) / DT)), step = trip[k];
  place(c.bot, step.pose); c.path(starting ? [] : onFloor(step.path));
  c.beams(starting ? [] : atLidar(points(step.pose)));
  const recent = trip.slice(max(0, k - 5), k + 1), moving = abs(step.out[0]) + abs(step.out[1]) > 1e-3, going = !starting && step.doing !== 'arrived';
  light(starting ? ['manager'] : [...(going ? ['inputs'] as Part[] : []), ...(recent.some(s => s.planned) ? ['bt'] as Part[] : []), ...(recent.some(s => s.replanned) ? ['planner'] as Part[] : []), ...(moving ? ['controller', 'smoother', 'monitor'] as Part[] : [])]);
  const { g, w, h, at } = c.v.draw();
  label(g, starting ? 'starting up' : `t = ${step.t.toFixed(1)} s`, [14, 14], QUIET, 'left');
  label(g, 'A', at([A[0], A[1] - 0.55, 0.05]), TEXT);
  tag(g, step.doing === 'arrived' ? 'arrived' : 'goal B', at([B[0], B[1], 0.45]), GOAL, w, h);
  hint(g, w, h + 18);
}
