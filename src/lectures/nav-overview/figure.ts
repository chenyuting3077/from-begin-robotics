/** The figures of the Nav2 overview lecture: the flow of the servers, the corridor in 3D at each stage, and the sequence, time, tree and lifecycle diagrams. */
import * as THREE from 'three';
import { canvas, font } from '../../lib/canvas';
import { arrow, block, blockPx, dot, line, small } from '../../lib/draw';
import { inside, label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { boxes, hint, lit, ribbon, view } from '../nvblox/scene';
import { furnish, robot } from '../nav-world/scene';
import { A, B, FOOTPRINT, LASER, MOUNT, NX, NY, ORIGIN, RES, occupancy, scan2d, type Box, type P3, type Pose } from '../nav-world/world';
import { DT, PERSON, RECOVERIES, SIM_STEP, costmap, drive, points, straight, type Doing, type P2, type Step } from './sim';
import { ACTIVE, CART, DANGER, DIM, FOOTPRINT_C, GLOBAL_ALPHA, GOAL, INACTIVE, LOCAL_ALPHA, MESSAGE, NODE, PATH, QUIET, RECOVER, SCAN, SOLID, SPEED, TEXT, UNCONFIGURED, costColor } from './colors';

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
/** A key to the costmap colours, at the bottom left of a figure. */
function costKey(g: CanvasRenderingContext2D, h: number) {
  const x = 14, y = h - 16, bar = 70;
  small(g, 'cost', [x, y - 16], QUIET, 'left');
  for (let k = 0; k < bar; k++) { const [r, gg, b] = costColor(1 + floor((251 * k) / bar))!; g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(x + k, y - 6, 1, 12); }
  small(g, '1', [x, y + 13], QUIET, 'left'); small(g, '252', [x + bar, y + 13], QUIET, 'right');
  ([[253, '253: touches'], [254, '254: lethal']] as const).forEach(([v, name], n) => {
    const [r, gg, b] = costColor(v)!, px = x + bar + 14 + n * 96; g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(px, y - 6, 12, 12);
    small(g, name, [px + 17, y], TEXT, 'left');
  });
}
const onFloor = (path: P2[], z = 0.03): P3[] => path.map(([x, y]) => [x, y, z]);
const atLidar = (pts: P2[]): P3[] => pts.map(([x, y]) => [x, y, MOUNT]);
/** The x and y axes of a frame, as two arrows on the floor. */
function triad(s: THREE.Scene) {
  const g = new THREE.Group();
  for (const [dx, dy] of [[1, 0], [0, 1]]) g.add(new THREE.ArrowHelper(new THREE.Vector3(dx, dy, 0), new THREE.Vector3(0, 0, 0.04), 0.6, new THREE.Color(MESSAGE).getHex(), 0.14, 0.09));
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
const goalScene = once(() => {
  const { s, bot } = world3d();
  place(bot, A); goalMark(s, B);
  return view('goalFig', { ...AHEAD_VIEW, aspect: 2.1 }, [s]);
});
export function drawGoal() {
  const { g, w, h, at } = goalScene().draw();
  tag(g, 'goal B: x, y and heading θ', at([B[0], B[1], 0.5]), GOAL, w, h);
  tag(g, 'the robot, at A', at([A[0], A[1], 1.0]), TEXT, w, h);
  label(g, 'chair', at(CHAIR_AT), TEXT);
  hint(g, w, h + 18);
  const c = canvas('goalTime'), l = 96, r = c.w - 14, x = (s: number) => l + ((r - l) * s) / 3, y = (f: number) => f * c.h;
  label(c.g, 'goal', [l - 10, y(0.18)], GOAL, 'right');
  label(c.g, 'v and ω', [l - 10, y(0.5)], SPEED, 'right');
  c.g.fillStyle = GOAL; c.g.beginPath(); c.g.moveTo(x(0), y(0.18) - 8); c.g.lineTo(x(0) + 7, y(0.18)); c.g.lineTo(x(0), y(0.18) + 8); c.g.lineTo(x(0) - 7, y(0.18)); c.g.fill();
  label(c.g, 'once', [x(0) + 14, y(0.18)], GOAL, 'left');
  small(c.g, 'the first 3 s of the trip', [r, y(0.18)], QUIET, 'right');
  for (let k = 0; k < 60; k++) line(c.g, [[x(k / 20), y(0.4)], [x(k / 20), y(0.6)]], SPEED, 1.5);
  line(c.g, [[l, y(0.72)], [r, y(0.72)]], QUIET, 1);
  for (let s = 0; s <= 3; s++) { line(c.g, [[x(s), y(0.72) - 2], [x(s), y(0.72) + 3]], QUIET, 1); label(c.g, `${s} s`, [min(x(s), r - 10), c.h - 10], QUIET); }
}

/* section 2 */
let aiming: 'straight' | 'path' = 'straight';
const straightPlay = player(1, 2), STRAIGHT = once(straight);
const straightScene = once(() => {
  const { s, bot } = world3d(), path = ribbon(s, PATH), touch = outline(s, DANGER), aim = ribbon(s, DANGER, 2);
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
let corrected = true;
const SEEN_AT = 330;
const framesScene = once(() => {
  const { s, bot } = world3d(), ghost = outline(s, FOOTPRINT_C), frames = [triad(s), triad(s), triad(s)], beams = dots3(s, SCAN, 0.16);
  const links = [ribbon(s, MESSAGE, 2), ribbon(s, MESSAGE, 2)];
  return { v: view('framesFig', { from: [5.4, -2.6, 11.5], to: [5.4, 1.7, 0], aspect: 2.0, top: 44, room: [[-0.3, -0.3, 0], [10.6, 3.0, 0.6]] }, [s]), bot, ghost, frames, beams, links };
});
/** Where the chain puts each frame, and the scan drawn from base_link, with AMCL's correction or without. */
const chainAt = (amcl: boolean) => {
  const real = TRIP()[SEEN_AT].pose, rel = compose(invert(A), real);
  // the wheels' count is 4 % long, 40 cm to the side and 7 degrees off by now, much more than a real robot's
  const odo: Pose = [rel[0] * 1.04, rel[1] + 0.4, rel[2] + 0.12];
  const odom = amcl ? compose(real, invert(odo)) : A, base = compose(odom, odo), laser = compose(base, [LASER[0], LASER[1], 0]), { ranges, angles } = scan2d(real);
  const scan = angles.flatMap((a, i) => (ranges[i] < 12 ? [[laser[0] + ranges[i] * cos(laser[2] + a), laser[1] + ranges[i] * sin(laser[2] + a), MOUNT] as P3] : []));
  return { real, odom, base, scan };
};
const CHAINS = [once(() => chainAt(false)), once(() => chainAt(true))];
export const setCorrected = (on: boolean) => { corrected = on; };
export function drawFrames() {
  const c = framesScene(), { real, odom, base, scan } = CHAINS[+corrected]();
  place(c.bot, real); place(c.ghost, base); c.ghost.visible = !corrected;
  [[0, 0, 0] as Pose, odom, base].forEach((p, i) => place(c.frames[i], p));
  c.beams(scan);
  c.links[0]([[0, 0, 0.05], [odom[0], odom[1], 0.05]]); c.links[1]([[odom[0], odom[1], 0.05], [base[0], base[1], 0.05]]);
  const { g, w, h, at } = c.v.draw();
  tag(g, 'map', at([-0.05, -0.25, 0]), MESSAGE, w, h);
  tag(g, corrected ? 'odom: moved by AMCL' : 'odom, at A', at([odom[0] + 0.2, odom[1] - 0.45, 0]), MESSAGE, w, h);
  tag(g, corrected ? 'base_link' : 'base_link: where TF puts the robot', at([base[0] - 0.4, base[1] - 0.7, 0]), MESSAGE, w, h);
  if (!corrected) tag(g, 'where the robot really is', at([real[0] + 0.3, real[1] + 0.5, 1.1]), TEXT, w, h);
  label(g, corrected ? 'map → odom: from AMCL' : 'map → odom: left as it was at the start', [12, 12], MESSAGE, 'left', w - 24);
  label(g, 'odom → base_link: from odometry', [12, 31], MESSAGE, 'left', w - 24);
  label(g, corrected ? 'the scan lies on the walls' : 'the scan misses the walls', [12, h - 14], SCAN, 'left');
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
  costKey(g, h);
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
  if (first && !end) tag(g, guarding ? `time to collision ${(step.stop - SIM_STEP).toFixed(1)} s: slow down` : 'would touch, and nothing acts', at([first[0], first[1] + 0.6, 0.05]), DANGER, w, h);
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
  const { s, bot } = world3d(), old = ribbon(s, DIM, 2), path = ribbon(s, PATH), carts = CARTS.map(b => boxes(s, [b], CART)), pallet = boxes(s, [PALLET], CART);
  goalMark(s, B);
  return { v: view('treeFig', { from: [6, -5.5, 12], to: [6, 3.6, 0], aspect: 1.55, room: [[0, 0, 0], [12, 8, 0.5]] }, [s]), bot, old, path, carts, pallet };
});
export const setJam = (k: 'blocked' | 'parked') => { jam = k; treePlay.reset(k === 'blocked' ? 1.5 : PALLET_AT - 1); };
export function drawTree(passed: number) {
  const c = treeScene(), trip = jam === 'blocked' ? BLOCKED() : PARKED(), k = treePlay.at(passed, trip.length), step = trip[k];
  place(c.bot, step.pose); c.path(onFloor(step.path));
  c.old(jam === 'blocked' && step.placed.length ? onFloor(TRIP()[0].path, 0.02) : []);
  c.carts.forEach((m, i) => { m.visible = step.placed.includes(CARTS[i]); }); c.pallet.visible = step.placed.includes(PALLET);
  const { g, w, h, at } = c.v.draw();
  label(g, `t = ${step.t.toFixed(1)} s, shown at twice the speed`, [14, 14], QUIET, 'left');
  if (jam === 'blocked' && step.placed.length) { CARTS.forEach(b => label(g, 'cart', at([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 1.2]), TEXT)); tag(g, 'the old path, now blocked', at([7.6, 0.6, 0.05]), QUIET, w, h); }
  if (jam === 'parked' && step.placed.length) tag(g, 'a loaded pallet on the goal', at([10.5, 2.3, 1.3]), TEXT, w, h);
  hint(g, w, h + 18);
  tree('treeDiag', trip, k);
}
const TREE: { id: string; name: string; col: number; row: number }[] = [
  { id: 'plan', name: 'ComputePathToPose, when needed', col: 0, row: 1 },
  { id: 'follow', name: 'FollowPath', col: 1, row: 1 },
  { id: 'clear', name: 'Clear costmaps', col: 0, row: 3 },
  { id: 'spin', name: 'Spin 90°', col: 1, row: 3 },
  { id: 'wait', name: 'Wait 5 s', col: 2, row: 3 },
  { id: 'backup', name: 'Back up 30 cm', col: 3, row: 3 },
];
/** The default tree in short: Navigate with its two children, and the four recoveries it takes in turn when Navigate fails, then Navigate again. */
function tree(id: string, trip: Step[], k: number) {
  const c = canvas(id), g = c.g, step = trip[k], doing: Doing = step.doing;
  const flash = (pick: (s: Step) => boolean, n: number) => trip.slice(max(0, k - n), k + 1).some(pick);
  const planning = flash(s => s.replanned, 10), failed = flash(s => s.failed, 40);
  const lit = (node: string) => (node === 'plan' ? planning : node === 'follow' ? doing === 'follow' && !failed : doing === node);
  const rh = 28, y = [15, 50, 92, 127], wide = c.w - 40, mid = 20 + wide / 2;
  block(g, [mid, y[0]], wide * 0.5, rh - 4, 'Navigate', '', NODE, doing === 'follow', 12);
  block(g, [mid, y[2]], wide * 0.5, rh - 4, 'Recoveries, one after the other', '', RECOVER, RECOVERIES.includes(doing), 12);
  arrow(g, [[mid + wide * 0.25, y[0]], [c.w - 10, y[0]], [c.w - 10, y[2]], [mid + wide * 0.25 + 2, y[2]]], DANGER, 1.5, [4, 3]);
  label(g, 'if Navigate fails', [c.w - 16, (y[1] + y[2]) / 2 + 2], DANGER, 'right');
  arrow(g, [[mid - wide * 0.25, y[2]], [10, y[2]], [10, y[0]], [mid - wide * 0.25 - 2, y[0]]], RECOVER, 1.5, [4, 3]);
  label(g, 'then Navigate again', [16, (y[1] + y[2]) / 2 + 2], RECOVER, 'left');
  const bw2 = (wide - 36) / 2, bw4 = (wide - 18) / 4;
  TREE.forEach(n => {
    const bw = n.row === 1 ? bw2 : bw4, x = 20 + bw / 2 + n.col * (bw + 6) + (n.row === 1 ? 12 : 0), color = n.row === 1 ? NODE : RECOVER, on = lit(n.id);
    block(g, [x, y[n.row]], bw, rh, n.name, '', n.id === 'plan' && failed ? DANGER : color, on || (n.id === 'plan' && failed), blockPx(g, bw, [{ name: n.name, sub: '' }]));
    line(g, [[x, y[n.row] - rh / 2], [x, y[n.row - 1] + (rh - 4) / 2]], DIM, 1);
  });
  label(g, failed ? (RECOVERIES.includes(doing) ? 'no path: Navigate failed, now a recovery' : 'no path: Navigate fails, the robot stops') : planning ? 'asking for a path' : doing === 'arrived' ? 'arrived' : RECOVERIES.includes(doing) ? 'a recovery, then Navigate again' : 'following the path', [c.w / 2, c.h - 10], failed ? DANGER : TEXT);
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
