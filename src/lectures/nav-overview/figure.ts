/** The figures of the Nav2 overview lecture: the flow of the servers, the corridor in 3D at each stage, and the sequence, time, tree and lifecycle diagrams. */
import * as THREE from 'three';
import { canvas, font } from '../../lib/canvas';
import { arrow, block, blockPx, dot, line, small } from '../../lib/draw';
import { inside, label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { boxes, hint, lit, ribbon, view } from '../nvblox/scene';
import { furnish, robot } from '../nav-world/scene';
import { A, B, FOOTPRINT, LASER, NX, NY, ORIGIN, RES, occupancy, scan2d, type Box, type P3, type Pose } from '../nav-world/world';
import { DT, INSCRIBED, PERSON, RECOVERIES, SIM_STEP, costmap, drive, points, straight, type Doing, type P2, type Step } from './sim';
import { ACTIVE, COST, DANGER, DIM, GOAL, INACTIVE, MESSAGE, QUIET, ROBOT, SCAN, SOLID, SPEED, TEXT, UNCONFIGURED } from './colors';

const { abs, min, max, floor, hypot, cos, sin, PI } = Math;
const Z = 0.015;
/** A figure is built the first time its section is on screen. */
const once = <T>(make: () => T) => { let made: T | undefined; return () => (made ??= make()); };
const compose = ([x, y, h]: Pose, [u, v, g]: Pose): Pose => [x + u * cos(h) - v * sin(h), y + u * sin(h) + v * cos(h), h + g];
const invert = ([x, y, h]: Pose): Pose => [-x * cos(h) - y * sin(h), x * sin(h) - y * cos(h), -h];
/** A label kept inside the canvas. */
const tag = (g: CanvasRenderingContext2D, text: string, p: [number, number], color: string, w: number, h: number) => label(g, text, inside(g, text, p, w, h), color);
const f2 = (v: number) => (abs(v) < 0.005 ? 0 : v).toFixed(2);

/* the trips, worked out once */
const CARTS: Box[] = [{ x0: 6.05, y0: 1.55, z0: 0, x1: 6.55, y1: 2.6, z1: 0.9 }, { x0: 6.05, y0: 0.1, z0: 0, x1: 6.55, y1: 1.2, z1: 0.9 }];
const PALLET: Box = { x0: 9.9, y0: 0.7, z0: 0, x1: 11.1, y1: 1.9, z1: 0.15 };
const TRIP = once(() => drive());
const GUARDED = once(() => drive({ person: true }));
/** Without the Collision Monitor, up to the step in which the robot reaches the person. */
const UNGUARDED = once(() => { const all = drive({ person: true, monitor: false, until: 12 }), k = all.findIndex(s => reaches(s.pose, s.person!)); return all.slice(0, k + 1); });
const BLOCKED = once(() => drive({ carts: CARTS.map(box => ({ box, from: 2, to: 99 })) }));
const PARKED = once(() => drive({ carts: [{ box: PALLET, from: 3, to: 13.5 }] }));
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
function outline(s: THREE.Scene, color: string, opacity = 1) {
  const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(FOOTPRINT.map(([u, v]) => new THREE.Vector3(u, v, Z))), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
  s.add(l);
  return l;
}
function dots3(s: THREE.Scene, color: string, size = 0.07) {
  const geo = new THREE.BufferGeometry(), p = new THREE.Points(geo, new THREE.PointsMaterial({ color, size }));
  p.frustumCulled = false; s.add(p);
  return (list: P3[]) => { geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); };
}
function person(s: THREE.Scene) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: SOLID, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(PERSON.r * 0.8, PERSON.r, 1.45, 24), m); body.rotation.x = PI / 2; body.position.z = 0.725; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), m); head.position.z = 1.6; g.add(head);
  s.add(g);
  return g;
}
/** The costmap painted on the floor: the forbidden cells strong, the cost round them fading out. */
function costFloor(s: THREE.Scene, cost: Uint8Array) {
  const c = Object.assign(document.createElement('canvas'), { width: NX, height: NY }), q = c.getContext('2d')!, map = new THREE.CanvasTexture(c);
  map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.colorSpace = THREE.SRGBColorSpace;
  const rgb = new THREE.Color(COST), img = q.createImageData(NX, NY);
  for (let n = 0; n < NX * NY; n++) {
    const v = cost[n], a = v >= INSCRIBED ? 0.85 : v ? 0.15 + 0.5 * (v / 252) : 0, k = ((NY - 1 - floor(n / NX)) * NX + (n % NX)) * 4;
    img.data.set([rgb.r * 255, rgb.g * 255, rgb.b * 255, a * 255], k);
  }
  q.putImageData(img, 0, 0); map.needsUpdate = true;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(NX * RES, NY * RES), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.position.set(ORIGIN + (NX * RES) / 2, ORIGIN + (NY * RES) / 2, 0.006); s.add(mesh);
  return mesh;
}
const onFloor = (path: P2[], z = 0.03): P3[] => path.map(([x, y]) => [x, y, z]);
/** The x and y axes of a frame, as two arrows on the floor. */
function triad(s: THREE.Scene) {
  const g = new THREE.Group();
  for (const [dx, dy] of [[1, 0], [0, 1]]) g.add(new THREE.ArrowHelper(new THREE.Vector3(dx, dy, 0), new THREE.Vector3(0, 0, 0.04), 0.6, new THREE.Color(MESSAGE).getHex(), 0.14, 0.09));
  s.add(g);
  return g;
}

/* the flow of the servers, at the top of the column */
type Part = 'inputs' | 'planner' | 'controller' | 'smoother' | 'monitor' | 'bt' | 'manager';
const PARTS: { id: Part; name: string; at: number[] }[] = [
  { id: 'inputs', name: 'Map, TF, scan', at: [3] },
  { id: 'planner', name: 'Planner Server', at: [4] },
  { id: 'controller', name: 'Controller Server', at: [5] },
  { id: 'smoother', name: 'Velocity Smoother', at: [6] },
  { id: 'monitor', name: 'Collision Monitor', at: [6] },
];
let lighted = new Set<Part>();
/** A block of the flow: its name on one line, or two where one is too wide, and its section number in the corner. */
function part(g: CanvasRenderingContext2D, [x, y]: [number, number], bw: number, bh: number, name: string, n: number, on: boolean) {
  g.fillStyle = on ? `${ROBOT}33` : '#161616'; g.strokeStyle = on ? ROBOT : '#444'; g.lineWidth = on ? 2.5 : 1.5;
  g.beginPath(); g.roundRect(x - bw / 2, y - bh / 2, bw, bh, 8); g.fill(); g.stroke();
  const text = t(name), words = text.split(' '), half = Math.ceil(words.length / 2), cx = x + 5;
  bw -= 10;
  let px = 14, lines = [text];
  g.font = font(px, '700');
  while (px > 11 && g.measureText(text).width > bw - 18) g.font = font(--px, '700');
  if (g.measureText(text).width > bw - 18 && words.length > 1) { lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')]; px = 14; g.font = font(px, '700'); while (px > 9 && max(...lines.map(l => g.measureText(l).width)) > bw - 14) g.font = font(--px, '700'); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#fff' : ROBOT;
  lines.forEach((l, k) => g.fillText(l, cx, y + (k - (lines.length - 1) / 2) * (px + 2)));
  g.font = font(10, '700'); g.textAlign = 'left'; g.fillStyle = on ? '#fff' : ROBOT; g.fillText(String(n), x - bw / 2 - 5 + 5, y - bh / 2 + 9);
}
export function drawFlow(section: number) {
  const { g, w, h } = canvas('ovMap'), gap = 12, right = 50, bw = (w - 8 - right - gap * 4) / 5, rh = (h - 16) / 3.4, y1 = 4 + rh * 0.35, y2 = 4 + rh * 0.7 + 6 + rh / 2, y3 = h - 4 - rh * 0.35;
  const on = (id: Part, at: number[]) => (section === 9 ? lighted.has(id) : at.includes(section));
  const xs = PARTS.map((_, i) => 4 + bw / 2 + i * (bw + gap));
  for (const x of [xs[1], xs[2]]) { arrow(g, [[x - 4, y1 + rh * 0.35 + 1], [x - 4, y2 - rh / 2 - 1]], QUIET, 1.2); arrow(g, [[x + 4, y2 - rh / 2 - 1], [x + 4, y1 + rh * 0.35 + 1]], QUIET, 1.2); }
  arrow(g, [[xs[0] - bw / 2 + 4, y1], [xs[1] - bw / 2 - 4, y1]], GOAL, 1.5);
  g.font = font(12, '700'); g.fillStyle = GOAL; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t('goal'), xs[0] - bw / 2 + 4, y1 - 9);
  part(g, [(xs[1] + xs[2]) / 2, y1], xs[2] - xs[1] + bw, rh * 0.7, 'BT Navigator', 7, on('bt', [7]));
  part(g, [w / 2, y3], w - 8, rh * 0.7, 'Lifecycle Manager: starts all of them', 8, on('manager', [8]));
  PARTS.forEach((p, i) => {
    part(g, [xs[i], y2], bw, rh, p.name, p.at[0], on(p.id, p.at));
    arrow(g, [[xs[i] + bw / 2 + 2, y2], [xs[i] + bw / 2 + gap - 2, y2]], QUIET, 1.5);
  });
  g.font = font(11, '700'); g.fillStyle = QUIET; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t('wheels'), xs[4] + bw / 2 + gap, y2);
}
export const light = (parts: Part[]) => { lighted = new Set(parts); };

/* section 1 */
const AHEAD_VIEW = { from: [6.4, -3.4, 8.8] as P3, to: [6.5, 1.5, 0] as P3, room: [[1.8, 0.1, 0], [11.2, 2.6, 0.9]] as [P3, P3] };
const goalScene = once(() => {
  const { s, bot } = world3d();
  place(bot, A); goalMark(s, B);
  return view('goalFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]);
});
export function drawGoal() {
  const { g, w, h, at } = goalScene().draw();
  tag(g, 'goal: x, y and a heading', at([B[0], B[1], 0.45]), GOAL, w, h);
  tag(g, 'the robot, at A', at([A[0], A[1], 1.0]), ROBOT, w, h);
  hint(g, w, h + 18);
  const c = canvas('goalTime'), l = 96, r = c.w - 14, x = (s: number) => l + ((r - l) * s) / 3, y = (f: number) => f * c.h;
  label(c.g, 'goal', [l - 10, y(0.18)], GOAL, 'right');
  label(c.g, 'v and ω', [l - 10, y(0.5)], SPEED, 'right');
  c.g.fillStyle = GOAL; c.g.beginPath(); c.g.moveTo(x(0), y(0.18) - 8); c.g.lineTo(x(0) + 7, y(0.18)); c.g.lineTo(x(0), y(0.18) + 8); c.g.lineTo(x(0) - 7, y(0.18)); c.g.fill();
  label(c.g, 'once', [x(0) + 14, y(0.18)], GOAL, 'left');
  for (let k = 0; k < 60; k++) line(c.g, [[x(k / 20), y(0.4)], [x(k / 20), y(0.6)]], SPEED, 1.5);
  line(c.g, [[l, y(0.72)], [r, y(0.72)]], QUIET, 1);
  for (let s = 0; s <= 3; s++) { line(c.g, [[x(s), y(0.72) - 2], [x(s), y(0.72) + 3]], QUIET, 1); label(c.g, `${s} s`, [min(x(s), r - 10), c.h - 10], QUIET); }
}

/* section 2 */
let aiming: 'straight' | 'path' = 'straight';
const straightPlay = player(1, 2), STRAIGHT = once(straight);
const straightScene = once(() => {
  const { s, bot } = world3d(), path = ribbon(s, ROBOT), touch = outline(s, DANGER), aim = ribbon(s, DANGER, 2);
  goalMark(s, B); place(touch, STRAIGHT().at(-1)!); aim([[A[0], A[1], 0.03], [B[0], B[1], 0.03]]);
  return { v: view('aimFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]), bot, path, touch, aim };
});
export const setAim = (k: 'straight' | 'path') => { aiming = k; straightPlay.reset(); };
export function drawAim(passed: number) {
  const c = straightScene(), straightOn = aiming === 'straight';
  const poses = straightOn ? STRAIGHT() : TRIP().map(s => s.pose), k = straightPlay.at(passed, poses.length, straightOn ? 0.04 : DT), pose = poses[k], hit = STRAIGHT().at(-1)!;
  place(c.bot, pose);
  c.path(straightOn ? [] : onFloor(TRIP()[0].path));
  c.touch.visible = straightOn;
  const { g, w, h, at } = c.v.draw();
  label(g, 'goal', at([B[0], B[1], 0.45]), GOAL);
  label(g, 'chair', at([6.3, 1.35, 1.05]), TEXT);
  if (straightOn) tag(g, 'the straight line: it touches the chair here', at([hit[0] - 0.9, hit[1] - 0.55, 0.05]), DANGER, w, h);
  else tag(g, 'a path round the chair', at([7.9, 0.55, 0.05]), ROBOT, w, h);
  hint(g, w, h + 18);
}

/* section 3 */
let corrected = true;
const SEEN_AT = 330;
const framesScene = once(() => {
  const { s, bot } = world3d(), ghost = outline(s, MESSAGE), frames = [triad(s), triad(s), triad(s)], beams = dots3(s, SCAN, 0.13);
  const links = [ribbon(s, MESSAGE, 2), ribbon(s, MESSAGE, 2)];
  return { v: view('framesFig', { from: [5.4, -2.6, 11.5], to: [5.4, 1.7, 0], aspect: 2.0, room: [[-0.3, -0.3, 0], [10.6, 3.0, 0.6]] }, [s]), bot, ghost, frames, beams, links };
});
export const setCorrected = (on: boolean) => { corrected = on; };
export function drawFrames() {
  const c = framesScene(), real = TRIP()[SEEN_AT].pose, rel = compose(invert(A), real);
  // the wheels' count is 4 % long, 40 cm to the side and 7 degrees off by now, much more than a real robot's
  const odo: Pose = [rel[0] * 1.04, rel[1] + 0.4, rel[2] + 0.12];
  const odom = corrected ? compose(real, invert(odo)) : A, base = compose(odom, odo), { ranges, angles } = scan2d(real);
  place(c.bot, real); place(c.ghost, base); c.ghost.visible = !corrected;
  [[0, 0, 0] as Pose, odom, base].forEach((p, i) => place(c.frames[i], p));
  const laser = compose(base, [LASER[0], LASER[1], 0]);
  c.beams(angles.flatMap((a, i) => (ranges[i] < 12 ? [[laser[0] + ranges[i] * cos(laser[2] + a), laser[1] + ranges[i] * sin(laser[2] + a), 0.08] as P3] : [])));
  c.links[0]([[0, 0, 0.05], [odom[0], odom[1], 0.05]]); c.links[1]([[odom[0], odom[1], 0.05], [base[0], base[1], 0.05]]);
  const { g, w, h, at } = c.v.draw();
  tag(g, 'map', at([-0.05, -0.25, 0]), MESSAGE, w, h);
  tag(g, 'odom', at([odom[0] + 0.2, odom[1] - 0.45, 0]), MESSAGE, w, h);
  tag(g, corrected ? 'base_link' : 'base_link: where TF puts the robot', at([base[0] + 0.1, base[1] - 0.5, 0]), MESSAGE, w, h);
  if (!corrected) tag(g, 'where the robot really is', at([real[0] + 0.2, real[1] + 0.8, 0.6]), ROBOT, w, h);
  label(g, corrected ? 'map → odom: from AMCL' : 'map → odom: left as it was at the start', [12, 14], MESSAGE, 'left');
  label(g, 'odom → base_link: from the wheels', [12, 34], MESSAGE, 'left');
  label(g, corrected ? 'the scan lies on the walls' : 'the scan misses the walls', [12, h - 14], SCAN, 'left');
  hint(g, w, h + 18);
}

/* section 4 */
const plannerPlay = player(1, 3);
const plannerScene = once(() => {
  const { s, bot } = world3d();
  place(bot, A); goalMark(s, B); costFloor(s, costmap(occupancy())); ribbon(s, ROBOT)(onFloor(TRIP()[0].path, 0.035));
  return view('planFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]);
});
const LANES = ['BT Navigator', 'Planner Server', 'Controller Server'];
const MESSAGES: { from: number; to: number; text: string; color: string; dash?: boolean }[] = [
  { from: 0, to: 1, text: 'ComputePathToPose goal: the goal pose', color: MESSAGE },
  { from: 1, to: 0, text: 'result: the path', color: ROBOT },
  { from: 1, to: 3, text: 'topic plan: a copy, for display', color: QUIET, dash: true },
  { from: 0, to: 2, text: 'FollowPath goal: the path', color: ROBOT },
];
export function drawPlanner(passed: number) {
  const { g, w, h, at } = plannerScene().draw();
  tag(g, 'costmap: stronger where it costs more', at([4.6, 0.3, 0.05]), COST, w, h);
  label(g, 'path', at([6.3, 2.2, 0.05]), ROBOT);
  label(g, 'start', at([A[0], A[1], 1.0]), ROBOT);
  label(g, 'goal', at([B[0], B[1], 0.45]), GOAL);
  hint(g, w, h + 18);
  sequence('planSeq', plannerPlay.at(passed, MESSAGES.length * 15, 1 / 30) / 15);
}
/** Lifelines of the three servers and the messages between them, drawn up to `upto`, from 0 to 1 of the list. */
function sequence(id: string, upto: number) {
  const c = canvas(id), g = c.g, top = 24, lane = (i: number) => (i === 3 ? c.w - 14 : 70 + ((c.w - 150) * i) / 2), row = (c.h - top - 14) / MESSAGES.length;
  LANES.forEach((name, i) => { label(g, name, [lane(i), 11], TEXT); line(g, [[lane(i), top], [lane(i), c.h - 4]], DIM, 1.5, [4, 4]); });
  MESSAGES.forEach((m, k) => {
    const part = min(1, max(0, upto - k)); if (!part) return;
    const y = top + row * (k + 0.6), a = lane(m.from), b = m.to === 3 ? a + (lane(1) - lane(0)) * 0.9 : lane(m.to), end = a + (b - a) * part;
    arrow(g, [[a, y], [end, y]], m.color, 2, m.dash ? [5, 4] : []);
    if (part === 1) label(g, m.text, [(a + b) / 2, y - 11], m.color, 'center', abs(b - a) + 40);
  });
}

/* section 5 */
const drivePlay = player(1, 2.5, 9.5);
const driveScene = once(() => {
  const { s, bot } = world3d(), path = ribbon(s, ROBOT);
  goalMark(s, B);
  return { v: view('driveFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]), bot, path };
});
export const restartDrive = () => drivePlay.reset();
export function drawDrive(passed: number) {
  const c = driveScene(), trip = TRIP(), k = drivePlay.at(passed, trip.length), step = trip[k];
  place(c.bot, step.pose); c.path(onFloor(step.path));
  const { g, w, h, at } = c.v.draw();
  label(g, `v ${f2(step.out[0])} m/s   ω ${f2(step.out[1])} rad/s`, [14, 14], SPEED, 'left');
  label(g, 'goal', at([B[0], B[1], 0.45]), GOAL);
  hint(g, w, h + 18);
  times('driveTime', trip, k);
}
/** Four seconds round the step `k`: when a path came from the Planner Server, when the tree kept the old one, and every cmd_vel. */
function times(id: string, trip: Step[], k: number) {
  const c = canvas(id), g = c.g, l = 150, r = c.w - 12, now = trip[k].t, x = (s: number) => l + ((r - l) * (s - now + 2)) / 4, bottom = c.h - 10;
  label(g, 'path', [l - 10, 12], ROBOT, 'right'); small(g, 'about once a second', [l - 10, 28], ROBOT, 'right');
  label(g, 'cmd_vel', [l - 10, 46], SPEED, 'right'); small(g, '20 a second', [l - 10, 62], SPEED, 'right');
  for (const s of trip) {
    if (s.t < now - 2 || s.t > now + 2) continue;
    const past = s.t <= now, px = x(s.t);
    line(g, [[px, 42], [px, 58]], past ? SPEED : DIM, 1.5);
    if (s.planned) { g.beginPath(); g.arc(px, 18, 6, 0, 7); if (s.replanned) { g.fillStyle = past ? ROBOT : DIM; g.fill(); } else { g.strokeStyle = past ? ROBOT : DIM; g.lineWidth = 2; g.stroke(); } }
  }
  line(g, [[x(now), 4], [x(now), bottom - 12]], TEXT, 1.5);
  label(g, 'now', [x(now), bottom], TEXT);
}

/* section 6 */
let guarding = true;
const guardPlay = player(1, 2.5, 4);
const guardScene = once(() => {
  const { s, bot } = world3d(), who = person(s), beams = dots3(s, SCAN, 0.07), ahead = Array.from({ length: 12 }, () => outline(s, SPEED, 0.75)), hit = outline(s, DANGER);
  return { v: view('guardFig', { from: [5.2, -2.6, 5.6], to: [5.3, 1.4, 0.3], aspect: 1.9, room: [[3.4, 0.2, 0], [7.2, 2.6, 1.7]] }, [s]), bot, who, beams, ahead, hit };
});
export const setGuard = (on: boolean) => { guarding = on; guardPlay.reset(4); };
export function drawGuard(passed: number) {
  const c = guardScene(), trip = guarding ? GUARDED() : UNGUARDED(), k = guardPlay.at(passed, trip.length), step = trip[k], who = step.person!, end = !guarding && k === trip.length - 1;
  place(c.bot, step.pose); c.who.position.set(who[0], who[1], 0);
  c.beams(points(step.pose, who).map(([x, y]): P3 => [x, y, 0.15]));
  const stopAt = floor(step.stop / SIM_STEP + 1e-6) - 1;
  c.ahead.forEach((o, i) => { o.visible = i < step.ahead.length && i !== stopAt && i % 2 === 1; place(o, step.ahead[i] ?? step.pose); });
  c.hit.visible = stopAt >= 0 && stopAt < c.ahead.length; if (c.hit.visible) place(c.hit, step.ahead[stopAt]);
  const { g, w, h, at } = c.v.draw();
  label(g, 'where it would be in 1.2 s', at([step.pose[0] + 0.9, step.pose[1] - 0.75, 0.05]), SPEED);
  if (c.hit.visible) label(g, guarding ? 'would touch: slow down' : 'would touch, and nobody acts', at([step.ahead[stopAt][0], step.ahead[stopAt][1] + 0.55, 0.05]), DANGER);
  if (end) label(g, 'it runs into the person', at([who[0], who[1], 2.0]), DANGER);
  hint(g, w, h + 18);
  chain('guardChain', step);
}
const CHAIN = ['Controller Server', 'Velocity Smoother', 'Collision Monitor'];
const TOPICS = ['cmd_vel_nav', 'cmd_vel_smoothed', 'cmd_vel'];
function chain(id: string, step: Step) {
  const c = canvas(id), g = c.g, n = 3, gap = 18, bw = (c.w - 60 - gap * n) / n, y = 18, speeds = [step.nav, step.smoothed, guarding ? step.out : step.smoothed];
  const size = blockPx(g, bw, CHAIN.map(name => ({ name, sub: '' })));
  CHAIN.forEach((name, i) => {
    const x = 4 + bw / 2 + i * (bw + gap);
    block(g, [x, y], bw, 32, name, '', ROBOT, !(i === 2 && !guarding), size);
    arrow(g, [[x + bw / 2 + 2, y], [x + bw / 2 + gap - 2, y]], SPEED, 1.5);
    label(g, TOPICS[i], [x + bw / 2 + gap / 2, y + 28], SPEED, 'center', bw);
    if (i < 2 || guarding) label(g, `v ${f2(speeds[i][0])} m/s`, [x + bw / 2 + gap / 2, y + 46], SPEED, 'center', bw);
  });
  label(g, 'wheels', [c.w - 6, y], QUIET, 'right');
  if (!guarding) label(g, 'switched off', [4 + bw + 2 * (bw + gap) + gap / 2, y + 46], QUIET, 'center', bw);
}

/* section 7 */
let jam: 'blocked' | 'parked' = 'blocked';
const treePlay = player(2, 3, 1.5);
const treeScene = once(() => {
  const { s, bot } = world3d(), path = ribbon(s, ROBOT), carts = CARTS.map(b => boxes(s, [b], '#8d7a5a')), pallet = boxes(s, [PALLET], '#8d7a5a');
  goalMark(s, B);
  return { v: view('treeFig', { from: [6, -5.5, 12], to: [6, 3.6, 0], aspect: 1.55, room: [[0, 0, 0], [12, 8, 0.5]] }, [s]), bot, path, carts, pallet };
});
export const setJam = (k: 'blocked' | 'parked') => { jam = k; treePlay.reset(k === 'blocked' ? 1.5 : 3); };
export function drawTree(passed: number) {
  const c = treeScene(), trip = jam === 'blocked' ? BLOCKED() : PARKED(), k = treePlay.at(passed, trip.length), step = trip[k];
  place(c.bot, step.pose); c.path(onFloor(step.path));
  c.carts.forEach((m, i) => { m.visible = step.placed.includes(CARTS[i]); }); c.pallet.visible = step.placed.includes(PALLET);
  const { g, w, h, at } = c.v.draw();
  label(g, `t = ${step.t.toFixed(1)} s, shown at twice the speed`, [14, 14], QUIET, 'left');
  if (step.placed.length) label(g, jam === 'blocked' ? 'carts, both sides of the chair' : 'a pallet left on the goal', jam === 'blocked' ? at([6.3, 2.9, 0.9]) : at([10.5, 2.3, 0.2]), TEXT);
  hint(g, w, h + 18);
  tree('treeDiag', trip, k);
}
const TREE: { id: string; name: string; col: number; row: number }[] = [
  { id: 'plan', name: 'ComputePathToPose, 1 a second', col: 0, row: 1 },
  { id: 'follow', name: 'FollowPath', col: 1, row: 1 },
  { id: 'clear', name: 'Clear costmaps', col: 0, row: 3 },
  { id: 'spin', name: 'Spin 90°', col: 1, row: 3 },
  { id: 'wait', name: 'Wait 5 s', col: 2, row: 3 },
  { id: 'backup', name: 'Back up 30 cm', col: 3, row: 3 },
];
/** The default tree in four blocks: what it does while all goes well, and the four recoveries it takes in turn when asking for a path fails. */
function tree(id: string, trip: Step[], k: number) {
  const c = canvas(id), g = c.g, step = trip[k], doing: Doing = step.doing;
  const flash = (pick: (s: Step) => boolean) => trip.slice(max(0, k - 10), k + 1).some(pick);
  const planning = flash(s => s.replanned), failed = flash(s => s.failed);
  const lit = (node: string) => (node === 'plan' ? planning : node === 'follow' ? doing === 'follow' && !failed : doing === node);
  const rh = 28, y = [15, 50, 92, 127], wide = c.w - 8;
  block(g, [c.w / 2, y[0]], wide * 0.55, rh - 4, 'Navigate, with replanning', '', ROBOT, doing === 'follow', 12);
  block(g, [c.w / 2, y[2]], wide * 0.55, rh - 4, 'Recoveries, one after the other', '', DANGER, RECOVERIES.includes(doing), 12);
  arrow(g, [[c.w / 2 + wide * 0.275, y[0]], [c.w - 12, y[0]], [c.w - 12, y[2]], [c.w / 2 + wide * 0.275 + 2, y[2]]], DANGER, 1.5, [4, 3]);
  label(g, 'if no path', [c.w - 18, (y[1] + y[2]) / 2 + 2], DANGER, 'right');
  const bw2 = (wide - 36) / 2, bw4 = (wide - 18) / 4;
  TREE.forEach(n => {
    const bw = n.row === 1 ? bw2 : bw4, x = 4 + bw / 2 + n.col * (bw + 6), color = n.row === 1 ? ROBOT : DANGER, on = lit(n.id);
    block(g, [x, y[n.row]], bw, rh, n.name, '', n.id === 'plan' && failed ? DANGER : color, on || (n.id === 'plan' && failed), blockPx(g, bw, [{ name: n.name, sub: '' }]));
    line(g, [[x, y[n.row] - rh / 2], [x, y[n.row - 1] + (rh - 4) / 2]], DIM, 1);
  });
  label(g, failed ? 'no path: turn to the next recovery' : planning ? 'asking for a path' : doing === 'arrived' ? 'arrived' : RECOVERIES.includes(doing) ? 'then ask for a path again' : 'following the path', [c.w / 2, c.h - 10], failed ? DANGER : TEXT);
}

/* section 8 */
const NODES = ['map_server', 'amcl', 'controller_server', 'smoother_server', 'planner_server', 'behavior_server', 'velocity_smoother', 'collision_monitor', 'bt_navigator'];
const STATES = ['unconfigured', 'inactive', 'active'];
const STATE_C = [UNCONFIGURED, INACTIVE, ACTIVE];
const BEAT = 4, STEP8 = 0.35;
let story: 'start' | 'fail' = 'start', clock = 0;
export const setLife = (k: 'start' | 'fail') => { story = k; clock = k === 'fail' ? 3.6 : 0; };
/** Each node's state at time `s`, with the transition it is in; -1 once its process is gone. */
function states(s: number): { state: number; moving: number; note: string } {
  const n = NODES.length;
  if (story === 'start') {
    const i = floor(s / STEP8);
    return i < n ? { state: 0, moving: i, note: 'configure each, in the order of the list' } : i < 2 * n ? { state: 1, moving: i - n, note: 'then activate each, in the same order' } : { state: 2, moving: -1, note: 'all active: the robot can be sent a goal' };
  }
  if (s < 1) return { state: 2, moving: -1, note: 'all active, each sending a heartbeat' };
  if (s < 1 + BEAT) return { state: 2, moving: -1, note: `planner_server has stopped: no heartbeat for ${(s - 1).toFixed(1)} s` };
  const i = floor((s - 1 - BEAT) / STEP8);
  return i < n ? { state: 2, moving: n - 1 - i, note: 'after 4 s: deactivate each, the last first' } : i < 2 * n ? { state: 1, moving: 2 * n - 1 - i, note: 'then clean up each, the last first' } : { state: 0, moving: -1, note: 'everything is down; the robot cannot be sent a goal' };
}
export function drawLife(passed: number) {
  clock += passed; if (clock > (story === 'start' ? 2 * NODES.length * STEP8 + 3 : 1 + BEAT + 2 * NODES.length * STEP8 + 3)) clock = 0;
  const c = canvas('lifeDiag'), g = c.g, left = 150, col = (c.w - left - 10) / 3, top = 44, row = (c.h - top - 34) / NODES.length, s = states(clock);
  STATES.forEach((name, j) => label(g, name, [left + col * (j + 0.5), 14], STATE_C[j] === UNCONFIGURED ? INACTIVE : STATE_C[j]));
  ['configure →', 'activate →'].forEach((name, j) => label(g, name, [left + col * (j + 1), 32], QUIET, 'center', col));
  NODES.forEach((name, i) => {
    const y = top + row * (i + 0.5), gone = story === 'fail' && clock >= 1 && name === 'planner_server';
    const up = story === 'start' ? (i < s.moving || s.moving < 0 ? s.state + (s.moving < 0 ? 0 : 1) : s.state) : s.moving < 0 ? s.state : (i > s.moving ? s.state - 1 : s.state);
    const place = i === s.moving ? (story === 'start' ? s.state + ((clock % STEP8) / STEP8) : s.state - ((clock - 1 - BEAT) % STEP8) / STEP8) : up;
    label(g, name, [left - 12, y], gone ? DANGER : TEXT, 'right');
    line(g, [[left, y], [left + col * 3, y]], '#262626', 1);
    if (gone) { label(g, 'stopped', [left + col * 2.5, y], DANGER); return; }
    const at = left + col * (min(2, max(0, place)) + 0.5), k = Math.round(min(2, max(0, place)));
    dot(g, [at, y], 7, STATE_C[k]);
    if (k === 0) { g.strokeStyle = INACTIVE; g.lineWidth = 1.5; g.beginPath(); g.arc(at, y, 7, 0, 7); g.stroke(); }
  });
  label(g, s.note, [c.w / 2, c.h - 12], story === 'fail' && clock >= 1 ? DANGER : TEXT, 'center', c.w - 20);
}

/* section 9 */
const runPlay = player();
const runScene = once(() => {
  const { s, bot } = world3d(), path = ribbon(s, ROBOT), beams = dots3(s, SCAN, 0.06);
  goalMark(s, B);
  return { v: view('runFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]), bot, path, beams };
});
export const restartRun = () => runPlay.reset();
export function drawRun(passed: number) {
  const c = runScene(), trip = TRIP(), k = runPlay.at(passed, trip.length), step = trip[k];
  place(c.bot, step.pose); c.path(onFloor(step.path));
  c.beams(points(step.pose).map(([x, y]): P3 => [x, y, 0.15]));
  const recent = trip.slice(max(0, k - 12), k + 1), moving = abs(step.out[0]) + abs(step.out[1]) > 1e-3;
  light([...(recent.some(s => s.planned) ? ['bt', 'inputs'] as Part[] : []), ...(recent.some(s => s.replanned) ? ['planner'] as Part[] : []), ...(moving ? ['controller', 'smoother', 'monitor'] as Part[] : [])]);
  const { g, w, h, at } = c.v.draw();
  label(g, `t = ${step.t.toFixed(1)} s   v ${f2(step.out[0])} m/s   ω ${f2(step.out[1])} rad/s`, [14, 14], SPEED, 'left');
  label(g, step.doing === 'arrived' ? 'arrived' : 'goal', at([B[0], B[1], 0.45]), GOAL);
  hint(g, w, h + 18);
}
