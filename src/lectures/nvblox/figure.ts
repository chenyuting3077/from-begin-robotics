/** The figures of the nvblox lecture: the old map and a depth image, one ray, one image against many, the band of heights, TSDF against ESDF, the costmap, and the whole loop. */
import * as THREE from 'three';
import { canvas, font } from '../../lib/canvas';
import { label } from '../../lib/figure';
import { robot } from '../what-is-slam/figure';
import { t } from '../../lib/i18n';
import { arrow, block, blockPx, dot, line, small } from '../../lib/draw';
import { BEHIND, CHEAP, DEAR, EMPTY, FAR, FREE, NEAR, OUTSIDE, QUIET, REAL, ROBOT, SOLID, SURFACE, TOUCH, UNSEEN, distanceColor, mix, tsdfColor } from './colors';
import { FAR_WALLS, boxes, edges, floor as painted, hint, landscape, lit, ribbon, view, voxels } from './scene';
import { ALL, CARTON, CHAIR, HALF_WIDTH, INFLATE, INSCRIBED, LETHAL, NX, NY, NZ, OLD, REACH, TABLE, TAN_H, TAN_V, TRUNC, SIDE, Tsdf, VOXEL, at, cameras, centre, depthAt, drive, esdf, inflated, layer, nearest, route, slice, smooth, spread, type Box, type Cam, type Grid, type P2, type P3, type Pose } from './world';

type Ctx = CanvasRenderingContext2D;
const { abs, min, max, floor, hypot, cos, sin, atan2, PI } = Math;
const LO = layer(0.04), HI = layer(0.4), LEVEL = layer(0.25);

const FURNITURE = '#8b9198';
/** The robot of the SLAM course, scaled to the 40 cm this lecture gives it, its sensor lowered to stay below the 0.4 m of the band. */
function placeRobot(scene: THREE.Scene, x: number, y: number, z = 0) { const { g } = robot(scene); g.scale.setScalar(0.8); g.position.set(x, y, z); for (const m of g.children) if (m.position.z > 0.4) m.position.z -= 0.18; return g; }
/** A figure is built the first time its section is on screen. */
const once = <T>(make: () => T) => { let made: T | undefined; return () => (made ??= make()); };
const over = (p: P2[], z: number) => p.map(([x, y]): P3 => [x, y, z]);
/** Colour keys, each a square and its name, on two lines where one is too short. */
function keys(g: Ctx, w: number, y: number, named: [string, string][]) {
  const items = named.map(([c, name]) => [c, t(name)]);
  let size = 12;
  const width = () => { g.font = font(size, '500'); return items.reduce((s, [, t]) => s + g.measureText(t).width + 30, -14); };
  while (size > 10 && width() > w - 12) size--;
  // a short first line stays clear of the hint on its right
  if (width() > w - 12 && named.length > 4) { keys(g, w, y - 15, named.slice(0, 2)); keys(g, w, y, named.slice(2)); return; }
  let x = (w - width()) / 2;
  g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const [c, t] of items) { g.fillStyle = c; g.fillRect(x, y - 5, 10, 10); g.strokeStyle = '#555'; g.lineWidth = 1; g.strokeRect(x, y - 5, 10, 10); g.fillStyle = '#d9d9d9'; g.fillText(t, x + 15, y); x += g.measureText(t).width + 30; }
}
const boxAt = (boxes: Box[]) => { const on = new Uint8Array(NX * NY); for (const b of boxes) if (b.z0 < 0.4) for (let j = floor(b.y0 / VOXEL + 0.01); (j + 0.99) * VOXEL <= b.y1 + 0.01; j++) for (let i = floor(b.x0 / VOXEL + 0.01); (i + 0.99) * VOXEL <= b.x1 + 0.01; i++) on[j * NX + i] = 1; return on; };
const STATIC = boxAt(OLD);
const costOf = (obstacle: (n: number) => boolean) => Uint8Array.from(nearest(obstacle, 0.5).dist, inflated);
const costColor = (c: number, ground = EMPTY) => (c >= LETHAL ? SOLID : c >= INSCRIBED ? TOUCH : c ? mix(CHEAP, DEAR, c / 252) : ground);
const COST_KEYS: [string, string][] = [[SOLID, 'obstacle'], [TOUCH, 'robot would touch'], [DEAR, 'costs more'], [mix(CHEAP, DEAR, 0.22), 'costs a little'], [EMPTY, 'free'], [UNSEEN, 'not seen']];

/* the blocks of the pipeline, and the sections that explain them */
const FLOW = [{ name: 'Depth images', sub: '4 cameras', at: [1] }, { name: 'TSDF', sub: 'sections 2, 3', at: [2, 3] }, { name: '3D to 2D', sub: 'section 4', at: [4] }, { name: 'ESDF', sub: 'section 5', at: [5] }, { name: 'Costmap', sub: 'section 6', at: [6] }];
export function drawFlow(section: number) {
  const { g, w, h } = canvas('nvMap'), gap = 20, bw = (w - gap * 4 - 8) / 5, size = blockPx(g, bw, FLOW), lit = floor(performance.now() / 1200) % 5;
  FLOW.forEach((b, i) => {
    const x = 4 + bw / 2 + i * (bw + gap);
    block(g, [x, h / 2], bw, min(54, h - 6), b.name, b.sub, ROBOT, section === 7 ? i === lit : b.at.includes(section), size);
    if (i) arrow(g, [[x - bw / 2 - gap + 2, h / 2], [x - bw / 2 - 2, h / 2]], QUIET, 1.5);
  });
}

/* section 1 */
const VIEWER: Cam = { x: 2.9, y: 1.5, z: 0.25, yaw: 0 };
let photo: HTMLCanvasElement | undefined;
function depthImage() {
  const W = 240, H = Math.round((W * TAN_V) / TAN_H), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), q = c.getContext('2d')!, img = q.createImageData(W, H);
  for (let r = 0; r < H; r++) for (let k = 0; k < W; k++) {
    const d = depthAt(VIEWER, TAN_H * (1 - (2 * k + 1) / W), TAN_V * (1 - (2 * r + 1) / H), ALL), v = d > 6 ? 18 : 235 - 200 * min(1, d / 3.2);
    img.data.set([v, v, v, 255], (r * W + k) * 4);
  }
  q.putImageData(img, 0, 0);
  return c;
}
const problem = once(() => {
  const s = lit(), cost = costOf(n => !!STATIC[n]);
  painted(s)(n => (STATIC[n] ? SOLID : EMPTY));
  boxes(s, [...FAR_WALLS, ...TABLE, ...CARTON], FURNITURE, 0.38); boxes(s, CHAIR, '#f4f5f6');
  placeRobot(s, 0.6, 1.5);
  ribbon(s, ROBOT)(over(smooth(route(cost, [0.6, 1.5], [5.4, 1.5])), 0.02));
  return view('whyFig', { from: [1.9, -5.6, 5.2], to: [3, 1.45, 0.15], aspect: 2, bottom: 4, room: [[0, 0, 0], [6, 3, 0.9]] }, [s]);
});
export function drawProblem() {
  const { g, w, h, at } = problem().draw();
  label(g, 'The old map on the floor: the path is free', [w / 2, 14], SURFACE);
  label(g, 'a chair, put here today', at([4.3, 1.5, 1.05]), SURFACE);
  label(g, 'planned path', at([2.5, 1.2, 0]), ROBOT);
  hint(g, w, h + 18);
  const c = canvas('whyImg'), ih = c.h - 28, iw = min(c.w, (ih * TAN_H) / TAN_V), l = (c.w - iw) / 2;
  label(c.g, 'Its front camera a little later: the chair is there', [c.w / 2, 13], SURFACE);
  photo ??= depthImage();
  c.g.imageSmoothingEnabled = true; c.g.drawImage(photo, l, 28, iw, ih);
  small(c.g, 'bright: near · dark: far', [l + iw - 8, 28 + ih - 12], '#111', 'right');
}

/* section 2: a cut through the legs of the chair, seen from the side */
const EYE: Cam = { x: 3.45, y: 1.325, z: 0.275, yaw: 0 }, CUT = floor(EYE.y / VOXEL), FRONT = CUT * VOXEL, END = 4.8;
/** The camera as a small pyramid that opens towards what it looks at. */
function eye(scene: THREE.Scene, c: Cam) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.09, 4).rotateY(PI / 4).rotateZ(PI / 2), new THREE.MeshStandardMaterial({ color: ROBOT, emissive: ROBOT, emissiveIntensity: 0.4 }));
  m.position.set(c.x - 0.03, c.y, c.z); m.rotation.z = c.yaw; scene.add(m);
}
function ground(scene: THREE.Scene, x0: number, y0: number, x1: number, y1: number) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.MeshStandardMaterial({ color: '#24282c' })); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -0.002); scene.add(m); }
const HIT = depthAt(EYE, 0, 0, ALL);
const RAY = Array.from({ length: NX }, (_, i) => ({ i, d: EYE.x + HIT - (i + 0.5) * VOXEL })).filter(r => (r.i + 0.5) * VOXEL > EYE.x + 0.05 && r.d >= -TRUNC).map(r => ({ i: r.i, d: min(TRUNC, r.d) }));
const whole = once(() => new Tsdf().add(EYE, ALL));
const TSDF_KEYS: [string, string][] = [[FREE, 'in front'], [SURFACE, 'surface'], [BEHIND, 'behind']];
/** A voxel just above the floor, whose value is far more than its height. */
const LOW = { i: 76, k: layer(0.05) };
let rayStart = 0;
export const restartRay = () => { rayStart = performance.now(); };
const close = once(() => {
  const s = lit();
  ground(s, 3.3, FRONT, END, 1.85); boxes(s, CHAIR, '#f4f5f6', 0.22); edges(s, CHAIR, QUIET); eye(s, EYE);
  return { v: view('rayFig', { from: [3.75, -1.6, 1.15], to: [4.06, 1.4, 0.38], aspect: 1.5, room: [[3.35, FRONT, -0.1], [END, 1.7, 0.9]] }, [s]), cubes: voxels(s, NX * NZ), beam: ribbon(s, ROBOT, 3), tip: new THREE.Mesh(new THREE.SphereGeometry(0.014), new THREE.MeshBasicMaterial({ color: ROBOT })), s, shown: '' };
});
/** A symbol with a subscript in words, such as z with "surface" under it. */
function symbol(g: CanvasRenderingContext2D, name: string, under: string, rest: string, [x, y]: P2, color: string) {
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = color;
  const write = (text: string, f: string, at: P2) => { g.font = f; g.fillText(text, ...at); return g.measureText(text).width; };
  let p = x + write(name, `italic ${font(15, '600')}`, [x, y]);
  if (under) p += 1 + write(under, font(11, '500'), [p + 1, y + 5]);
  write(rest, font(13, '600'), [p + 4, y]);
}
export function drawRay(all: boolean) {
  const c = close(), on = min(RAY.length, 1 + (floor((performance.now() - rayStart) / 500) % (RAY.length + 6))), state = all ? 'all' : `${on}`;
  if (c.shown !== state) {
    c.shown = state; c.s.add(c.tip);
    const list = [], t = whole();
    if (all) { for (let k = 0; k < NZ; k++) for (let i = 0; (i + 1) * VOXEL <= END; i++) { const n = at(i, CUT, k); if (t.weight[n] > 0) list.push({ i, j: CUT, k, color: tsdfColor(t.dist[n], TRUNC) }); } }
    else for (const r of RAY.slice(0, on)) list.push({ i: r.i, j: CUT, k: LEVEL, color: tsdfColor(r.d, TRUNC) });
    c.cubes.set(list);
    const end: P3 = [min((RAY[on - 1].i + 0.5) * VOXEL, EYE.x + HIT), FRONT - 0.004, EYE.z + 0.019];
    c.beam(all ? [] : [[EYE.x, FRONT - 0.004, end[2]], end]); c.tip.visible = !all && RAY[on - 1].d <= 0; c.tip.position.set(...end);
  }
  const { g, w, h, at: to } = c.v.draw(), cm = (v: number) => `${v < 0 ? '−' : ''}${Math.round(Math.abs(v) * 100)}`;
  label(g, all ? 'Every ray of one depth image' : 'One ray: d of each voxel, in cm', [w / 2, 15], SURFACE, 'center', w - 8);
  const value = (i: number, k: number, d: number) => { const [x, , z] = centre(i, CUT, k); g.font = font(max(9, min(13, w / 46)), '700'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = d > 0.09 || d < -0.09 ? '#fff' : '#111'; g.fillText(cm(d), ...to([x, FRONT, z - 0.01])); };
  if (all) {
    const d = whole().dist[at(LOW.i, CUT, LOW.k)], [x, , z] = centre(LOW.i, CUT, LOW.k), p = to([x, FRONT, z]), q = to([3.4, FRONT, 0.02]);
    const end = to([x + d, FRONT, 0]); line(g, [to([EYE.x, FRONT, EYE.z]), end], ROBOT, 1.5); arrow(g, [p, to([x + d, FRONT, z])], SURFACE, 1.5); line(g, [to([x + d, FRONT, z]), end], SURFACE, 1);
    value(LOW.i, LOW.k, d); line(g, [[q[0] + 66, q[1] - 8], p].map(([a, b], k): P2 => [k ? a - 12 : a, b]), SURFACE, 1.2);
    label(g, '7.5 cm above', [q[0] + 20, q[1] - 10], SURFACE); label(g, 'the floor', [q[0] + 20, q[1] + 6], SURFACE);
  } else {
    RAY.slice(0, on).forEach(r => value(r.i, LEVEL, r.d));
    const x = (RAY[on - 1].i + 0.5) * VOXEL, s = EYE.x + HIT, span = (x0: number, x1: number, z: number, color: string) => { const a = to([x0, FRONT, z]), b = to([x1, FRONT, z]); line(g, [[a[0], a[1] - 5], [a[0], a[1] + 5]], color, 1.5); arrow(g, [a, b], color, 1.5); return b; };
    span(EYE.x, s, 0.1, SURFACE); symbol(g, 'z', 'surface', '', to([EYE.x + 0.02, FRONT, 0.065]), SURFACE);
    span(EYE.x, x, 0.2, QUIET); symbol(g, 'z', 'voxel', '', to([EYE.x + 0.02, FRONT, 0.165]), QUIET);
    const e = s - x, b = to([max(s, x) + 0.05, FRONT, 0.2]);
    if (abs(e) > 0.03) span(x, s, 0.2, FREE);
    symbol(g, 'd', '', `= ${cm(e)} cm${e > TRUNC ? ` → ${cm(TRUNC)}` : ''}`, b, SURFACE);
  }
  label(g, 'camera', to([EYE.x - 0.03, EYE.y, 0.4]), ROBOT); label(g, 'chair', to([4.72, 1.6, 0.3]), QUIET);
  hint(g, w, h); keys(g, w, h - 12, TSDF_KEYS);
}

/* section 3: the chair in every layer, from one image and from the average */
const LOOK: Cam = { x: 3.5, y: 1.2, z: 0.25, yaw: 0.37 };
const LEG = at(floor(4.125 / VOXEL), floor(1.325 / VOXEL), layer(0.2));
const inPatch = (i: number, j: number) => { const [x, y] = centre(i, j, 0); return x > 3.85 && x < 4.95 && y > 1.05 && y < 2.05; };
const FROM = layer(0), UPTO = layer(0.88);
let many = new Tsdf(), images = 0, nextImage = 0, lone = new Tsdf(), gone = false, since = 0, stale = true;
export function setChair(there: boolean) {
  if (there) { many = new Tsdf(); images = 0; }
  // taking the chair away needs a map that already has it
  else if (gone || images < 12) { many = new Tsdf(); for (images = 0; images < 12; images++) many.add(LOOK, ALL, images, 0.07, FROM, UPTO); }
  gone = !there; since = 0; nextImage = performance.now() + 700;
}
const pair = once(() => {
  const made = [0, 1].map(() => { const s = lit(); ground(s, 3.4, 1, 4.9, 2); eye(s, LOOK); edges(s, CHAIR, SURFACE); return { s, cubes: voxels(s, 24 * 24 * NZ) }; });
  return { made, v: view('fuseFig', { from: [2.5, -0.5, 1.7], to: [4.12, 1.48, 0.36], aspect: 0.95, room: [[3.45, 1.1, 0], [4.8, 1.9, 0.88]], split: 'columns', top: 68 }, made.map(m => m.s)) };
});
const solidIn = (t: Tsdf) => { const list = []; for (let k = FROM; k <= UPTO; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = at(i, j, k); if (inPatch(i, j) && t.weight[n] > 0 && t.dist[n] <= 0) list.push({ i, j, k, color: SOLID }); } return list; };
export function drawFuse() {
  const now = performance.now(), p = pair();
  if (now > nextImage && since < 40) { const world = gone ? OLD : ALL; lone = new Tsdf().add(LOOK, world, images, 0.07, FROM, UPTO); many.add(LOOK, world, images, 0.07, FROM, UPTO); images++; since++; nextImage = now + 500; stale = true; }
  if (stale) { stale = false; p.made[0].cubes.set(solidIn(lone)); p.made[1].cubes.set(solidIn(many)); }
  const { g, w, h, part } = p.v.draw();
  label(g, gone ? `${since} images since the chair was taken away` : `${since} images of the same chair`, [w / 2, 14], ROBOT);
  ['Newest image only: d', 'Average of all images: D'].forEach((name, k) => { const b = part(k); label(g, name, [b.x + b.w / 2, 38], SURFACE, 'center', b.w - 8); });
  const r = part(1); label(g, `weight W of a voxel of the leg: ${many.weight[LEG].toFixed(1)}, at most 5`, [r.x + r.w / 2, 58], QUIET, 'center', r.w - 8);
  hint(g, w, h); keys(g, w, h - 12, [[SOLID, 'something there: d or D ≤ 0'], [SURFACE, gone ? 'where the chair was' : 'the real chair']]);
}

/* section 4: the voxels of the corridor, and the 2D map they are pressed into */
export type Band = [lo: number, hi: number];
const flats = new Map<string, Grid>();
export const flatOf = ([lo, hi]: Band) => { const k = `${lo},${hi}`; if (!flats.has(k)) flats.set(k, slice(drive(), lo, hi)); return flats.get(k)!; };
const press = once(() => {
  const room = lit(), map = lit(), paint = painted(map), t = drive(), solid: [number, number, number][] = [];
  // the wall nearest to the viewer is left out, or it would hide the room
  for (let k = 0; k < NZ; k++) for (let j = 3; j < NY; j++) for (let i = 0; i < NX; i++) if (t.weight[at(i, j, k)] > 0.01 && t.dist[at(i, j, k)] <= 0) solid.push([i, j, k]);
  boxes(map, [...TABLE, ...CHAIR].filter(b => b.z0 === 0).map(b => ({ ...b, z0: 0.005, z1: 0.01 })), REAL);
  const cubes = voxels(room, solid.length);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ color: '#23272c' }));
  ground.position.set(3, 1.5, 0); room.add(ground); placeRobot(room, 3, 1.5);
  const frame = () => { const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[0, 0.12], [6, 0.12], [6, 3], [0, 3]].map(([x, y]) => new THREE.Vector3(x, y, 0))), new THREE.LineBasicMaterial({ color: SOLID })); room.add(l); return l; };
  return { v: view('bandFig', { from: [1.6, -5.2, 5.6], to: [3, 1.5, 0.3], aspect: 2.2, split: 'rows', room: [[0, 0, 0], [6, 3, 0.9]] }, [room, map]), ground, paint, solid, cubes, low: frame(), high: frame(), shown: '' };
});
export function drawBand(band: Band) {
  const c = press(), [lo, hi] = band;
  if (c.shown !== `${band}`) {
    c.shown = `${band}`; c.low.position.z = lo; c.high.position.z = hi; c.ground.position.z = min(0, lo);
    const flat = flatOf(band);
    c.paint(n => (Number.isNaN(flat[n]) ? UNSEEN : flat[n] <= 0 ? SOLID : EMPTY));
    c.cubes.set(c.solid.map(([i, j, k]) => ({ i, j, k, on: k >= layer(lo) && k <= layer(hi) })).filter(v => v.on || v.k >= 2).map(v => ({ ...v, color: v.on ? SOLID : OUTSIDE })));
  }
  const { g, w, h, at: to, part } = c.v.draw();
  label(g, `Lit: voxels with D ≤ 0, from ${lo < 0 ? '−' : ''}${Math.abs(lo)} m to ${hi} m`, [w / 2, 14], SURFACE, 'center', w - 8);
  label(g, 'Pressed flat into a 2D map: the smallest D above each cell', [w / 2, part(1).y - 12], SURFACE, 'center', w - 8);
  // the cells round the chair once more, large enough to compare with its legs
  const size = w / 105, [i0, i1, j0, j1] = [77, 95, 21, 38], left = w - 6 - (i1 - i0) * size, top = part(1).y + 16, flat = flatOf(band), legs = boxAt(CHAIR.filter(b => b.z0 === 0));
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const n = j * NX + i; g.fillStyle = legs[n] ? REAL : flat[n] <= 0 ? SOLID : EMPTY; g.fillRect(left + (i - i0) * size, top + (j1 - 1 - j) * size, size + 0.3, size + 0.3); }
  g.strokeStyle = QUIET; g.lineWidth = 1; g.strokeRect(left, top, (i1 - i0) * size, (j1 - j0) * size);
  label(g, 'chair, enlarged', [left + ((i1 - i0) * size) / 2, top + (j1 - j0) * size + 10], QUIET, 'center', (i1 - i0) * size + 8);
  for (const [name, p] of [['table', [2.2, 2.4, 0.95]], ['chair', [4.3, 1.5, 1.05]], ['carton', [3.5, 0.1, -0.15]]] as [string, P3][]) label(g, name, to(p, 0), SURFACE);
  hint(g, w, h); keys(g, w, h - 12, [[SOLID, 'obstacle: D ≤ 0'], [EMPTY, 'free: D > 0'], [REAL, 'real size of a leg']]);
}

/* section 5: the same cell in both fields; the reader moves the cell */
let probe: P2 = [3.525, 1.625], fields: { tsdf: Grid; flat: Grid; e: ReturnType<typeof esdf> } | undefined;
const both = () => (fields ??= { tsdf: Float32Array.from({ length: NX * NY }, (_, n) => (drive().weight[at(0, 0, LEVEL) + n] > 0.01 ? drive().dist[at(0, 0, LEVEL) + n] : NaN)), flat: flatOf([0.04, 0.4]), e: esdf(flatOf([0.04, 0.4])) });
const BASE = -0.25, cellAt = ([x, y]: P2) => floor(y / VOXEL) * NX + floor(x / VOXEL), up = (d: number) => (Number.isNaN(d) ? BASE : d);
const hills = once(() => {
  const { tsdf, e } = both(), a = lit(), b = lit();
  landscape(a, BASE)(n => up(tsdf[n]), n => tsdfColor(tsdf[n], TRUNC)); const paint = landscape(b, BASE);
  const v = view('edtFig', { from: [1.6, -5.2, 5.6], to: [3, 1.5, 0.2], aspect: 2.2, split: 'rows', room: [[0, 0, BASE], [6, 3, 1]] }, [a, b]);
  const move = (ev: PointerEvent) => {
    if (ev.type === 'pointermove' && ev.buttons) return;
    const box = v.holder.getBoundingClientRect(), y = ev.clientY - box.top, r = v.ray(ev.clientX - box.left, y);
    if (!r) return;
    const field = y < box.height / 2 ? tsdf : e.dist;
    // the cell the eye sees is the first whose column the ray enters
    for (let d = 2; d < 20; d += 0.02) {
      const x = r.origin.x + d * r.direction.x, q = r.origin.y + d * r.direction.y, z = r.origin.z + d * r.direction.z;
      if (x > 0.12 && x < 5.88 && q > 0.12 && q < 2.88 && z <= up(field[cellAt([x, q])])) { probe = [(floor(x / VOXEL) + 0.5) * VOXEL, (floor(q / VOXEL) + 0.5) * VOXEL]; return; }
      if (z < BASE) return;
    }
  };
  v.holder.addEventListener('pointermove', move); v.holder.addEventListener('pointerdown', move);
  // drawn over the landscape, or the slopes would hide which blocks are at work
  const lines = (color: string, opacity: number) => { const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest: false })); l.frustumCulled = false; b.add(l); return l; };
  const across = Math.ceil(NX / SIDE), down = Math.ceil(NY / SIDE), all = lines(QUIET, 0.22), busy = lines(SURFACE, 0.95);
  const outline = (l: THREE.LineSegments, blocks: number[]) => l.geometry.setFromPoints(blocks.flatMap(k => { const x0 = (k % across) * SIDE * VOXEL, y0 = floor(k / across) * SIDE * VOXEL, x1 = min(6, x0 + SIDE * VOXEL), y1 = min(3, y0 + SIDE * VOXEL); return [[x0, y0], [x1, y0], [x1, y0], [x1, y1], [x1, y1], [x0, y1], [x0, y1], [x0, y0]].map(([x, y]) => new THREE.Vector3(x, y, 0.01)); }));
  outline(all, Array.from({ length: across * down }, (_, k) => k));
  const light = (blocks: number[]) => { all.visible = busy.visible = blocks.length > 0; busy.geometry.dispose(); busy.geometry = new THREE.BufferGeometry(); outline(busy, blocks); };
  return { v, paint, light, shown: -1, steps: spread(both().flat) };
});
/** The steps of nvblox play one after the other, then stay at the result. */
const play = { on: false, step: 0, next: 0 }, STEP = 1000;
export const playing = () => play.on;
export const restartSpread = () => { play.step = 0; play.on = true; play.next = performance.now() + 1.5 * STEP; };
export const toggleSpread = () => { if (!play.on && play.step >= hills().steps.length) restartSpread(); else { play.on = !play.on; play.next = performance.now() + STEP; } };
const STEPS = { sites: 'The sites: distance 0', x: 'Sweep along x inside the lit blocks, there and back', y: 'Sweep along y inside the lit blocks, there and back', next: 'Hand over to the next blocks; those that changed are lit' };
export function drawFields() {
  const c = hills(), { tsdf, e, flat } = both(), now = performance.now();
  if (play.on && now > play.next) { play.step++; play.next = now + STEP; if (play.step >= c.steps.length) play.on = false; }
  const s = c.steps[play.step], from = s?.from ?? e.from, dist = s?.dist ?? e.dist;
  if (c.shown !== play.step) {
    c.shown = play.step; c.light(s?.blocks ?? []);
    c.paint(n => (from[n] < 0 ? 0 : up(e.dist[n] && dist[n])), n => (Number.isNaN(flat[n]) ? UNSEEN : flat[n] <= 0 ? (from[n] !== n ? BEHIND : SOLID) : from[n] < 0 ? EMPTY : distanceColor(dist[n])));
  }
  const { g, w, h, at: to, part } = c.v.draw(), n = cellAt(probe), t = tsdf[n], d = e.dist[n] && dist[n], known = from[n] >= 0 || !(d > 0), cm = (v: number) => `${v < 0 ? '−' : ''}${Math.round(Math.abs(v) * 100)} cm`;
  label(g, `TSDF 0.25 m above cell p: ${Number.isNaN(t) ? 'not seen' : t > TRUNC - 0.003 ? 'D = 20 cm, the limit' : `D = ${cm(t)}`}`, [w / 2, 13], SURFACE);
  label(g, s ? STEPS[s.step] : `ESDF of cell p: ${Number.isNaN(d) ? 'not seen' : d === 0 ? 'obstacle' : `E = ${cm(d)} to the nearest site s`}`, [w / 2, part(1).y - 12], SURFACE, 'center', w - 8);
  if (known && d > 0 && from[n] >= 0) { const q = from[n], a = to([...probe, d], 1), b = to([((q % NX) + 0.5) * VOXEL, (floor(q / NX) + 0.5) * VOXEL, 0], 1); line(g, [a, b], '#111', 5); line(g, [a, b], ROBOT, 2.5); dot(g, b, 4, ROBOT); label(g, 's', [b[0] + 11, b[1] + 6], ROBOT); }
  [up(t), known ? up(d) : 0].forEach((z, k) => { const p = to([...probe, z], k); dot(g, p, 7, '#111'); dot(g, p, 5, ROBOT); label(g, 'p', [p[0] - 12, p[1] - 6], ROBOT); label(g, 'carton', to([3.5, 0.45, 0.3], k), SURFACE); label(g, 'table', to([2.2, 2.4, 0.5], k), SURFACE); label(g, 'chair', to([4.75, 1.5, 0.45], k), SURFACE); });
  hint(g, w, h); keys(g, w, h - 10, [[FREE, 'TSDF 20 cm'], [NEAR, 'ESDF near 0'], [distanceColor(0.5), '0.5 m'], [FAR, '1 m or more'], [SOLID, 'site'], [BEHIND, 'further inside']]);
}

/* section 6: what the nvblox layer writes, and the costmap after inflation */
const TALL = 0.6;
const costs = once(() => {
  const { e } = both(), a = lit(), b = lit(), sent = landscape(a, BASE), cost = landscape(b, -0.05);
  const inflate = costOf(n => e.dist[n] <= 0), graded = Uint8Array.from(e.dist, d => (d <= 0 ? LETHAL : d < HALF_WIDTH ? INSCRIBED : d > INFLATE ? 0 : 252 * (1 - min((d - HALF_WIDTH) / INFLATE, 1))));
  return { v: view('costFig', { from: [1.6, -5.2, 5.6], to: [3, 1.5, 0.15], aspect: 2.2, split: 'rows', room: [[0, 0, BASE], [6, 3, 1]] }, [a, b]), sent, cost, inflate, graded, e, shown: '' };
});
export function drawCost(binary: boolean) {
  const c = costs(), { e } = c;
  if (c.shown !== `${binary}`) {
    c.shown = `${binary}`;
    const cost = binary ? c.inflate : c.graded, ground = (n: number) => (Number.isNaN(e.dist[n]) ? UNSEEN : EMPTY);
    if (binary) c.sent(n => (e.dist[n] <= 0 ? TALL : 0), n => (e.dist[n] <= 0 ? SOLID : ground(n))); else c.sent(n => up(e.dist[n]), n => distanceColor(e.dist[n]));
    c.cost(n => (TALL * cost[n]) / LETHAL, n => costColor(cost[n], ground(n)));
  }
  const { g, w, h, part } = c.v.draw();
  label(g, binary ? 'From nvblox: obstacle (E ≤ 0) or free (E > 0)' : 'From nvblox: the distance E of every cell', [w / 2, 13], SURFACE);
  label(g, binary ? 'The inflation layer measures the distance again' : 'The nvblox layer turns distance into cost', [w / 2, part(1).y - 12], SURFACE);
  if (!binary) keys(g, w, part(1).y - 32, [[NEAR, 'distance E near 0'], [distanceColor(0.5), '0.5 m'], [FAR, '1 m or more']]);
  hint(g, w, h); keys(g, w, h - 10, COST_KEYS);
}

/** Where the robot is when the chair is taken away: any later, and it gets there before enough images have cleared the cells. */
const GOAL: P2 = [5.4, 1.5], TAKEN = 2;
let run: { t: Tsdf; pose: Pose; path: P2[]; cost: Uint8Array; flat: Grid; image: number; next: number; hold: number; removed: boolean } | undefined;
const begin = () => ({ t: new Tsdf(), pose: { x: 0.6, y: 1.5, yaw: 0 }, path: [] as P2[], cost: new Uint8Array(NX * NY), flat: new Float32Array(NX * NY).fill(NaN), image: 0, next: 0, hold: 0, removed: false });
let taken = false, halted = false;
export const halt = () => (halted = !halted);
export const restartRun = () => { run = undefined; };
export const setTaken = (on: boolean) => { taken = on; run = undefined; };
/** Point k of 120 on the square up to which the four cameras update voxels: each reaches 3 m ahead, from 0.2 m in front of the middle of the robot. */
const EDGE = (k: number): P2 => { const a = (k * PI) / 60, r = (REACH + 0.2) / max(abs(cos(a)), abs(sin(a))); return [r * cos(a), r * sin(a)]; };
const loop = once(() => {
  const s = lit(), paint = painted(s);
  boxes(s, [...FAR_WALLS, ...TABLE, ...CARTON], FURNITURE, 0.38);
  const chair = boxes(s, CHAIR, '#f4f5f6'), bot = placeRobot(s, 0.6, 1.5), path = ribbon(s, ROBOT);
  const reach = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 120 }, (_, k) => new THREE.Vector3(...EDGE(k), 0.01))), new THREE.LineBasicMaterial({ color: QUIET }));
  // the square is cut at the edges of the floor
  (reach.material as THREE.Material).clippingPlanes = [[1, 0, 0, 0], [-1, 0, 0, 6], [0, 1, 0, 0], [0, -1, 0, 3]].map(([x, y, z, d]) => new THREE.Plane(new THREE.Vector3(x, y, z), d));
  s.add(reach);
  const goal = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 32), new THREE.MeshBasicMaterial({ color: ROBOT })); goal.rotation.x = PI / 2; goal.position.set(...GOAL, 0.015); s.add(goal);
  return { v: view('runFig', { from: [2.6, -1.3, 9.4], to: [3, 1.5, 0.15], aspect: 1.9, room: [[0, 0, 0], [6, 3, 0.9]] }, [s]), paint, chair, bot, path, reach };
});
export function drawRun(passed: number) {
  const c = loop(), now = performance.now(), r = (run ??= begin());
  let fresh = false;
  if (halted) passed = 0;
  if (!halted && now > r.next) {
    r.next = now + 250; fresh = true;
    if (taken && r.pose.x > TAKEN) r.removed = true;
    cameras(r.pose).forEach(c => r.t.add(c, r.removed ? OLD : ALL, r.image, 0.01, LO, HI)); r.image++;
    r.flat = slice(r.t, 0.04, 0.4); r.cost = costOf(n => !!STATIC[n] || r.flat[n] <= 0);
    r.path = smooth(route(r.cost, [r.pose.x, r.pose.y], GOAL));
  }
  const ahead = r.path.find(p => hypot(p[0] - r.pose.x, p[1] - r.pose.y) > 0.15);
  if (ahead && r.image > 4) { const a = atan2(ahead[1] - r.pose.y, ahead[0] - r.pose.x), step = 0.45 * passed; r.pose = { x: r.pose.x + step * cos(a), y: r.pose.y + step * sin(a), yaw: r.pose.yaw + (a - r.pose.yaw) * min(1, 4 * passed) }; }
  if (hypot(GOAL[0] - r.pose.x, GOAL[1] - r.pose.y) < 0.18) { r.hold += passed; if (r.hold > 2) { run = undefined; } }
  const chair = [CHAIR[0]].some(b => { for (let j = floor(b.y0 / VOXEL); j < b.y1 / VOXEL; j++) for (let i = floor(b.x0 / VOXEL); i < b.x1 / VOXEL; i++) if (r.flat[j * NX + i] <= 0) return true; return false; });
  if (fresh) { c.paint(n => costColor(r.cost[n], Number.isNaN(r.flat[n]) ? UNSEEN : EMPTY)); c.path(over(r.path, 0.02)); }
  c.chair.visible = !r.removed; c.bot.position.set(r.pose.x, r.pose.y, 0); c.bot.rotation.z = r.pose.yaw; c.reach.position.set(r.pose.x, r.pose.y, 0); c.reach.rotation.z = r.pose.yaw;
  const { g, w, h, at: to } = c.v.draw();
  label(g, chair ? (r.removed ? 'The chair is gone; its cells are not cleared yet' : 'The chair is on the costmap: the path goes round it') : r.removed ? 'The chair is gone, and so are its cells: straight on' : 'The chair is not on the costmap yet', [w / 2, 14], SURFACE, 'center', w - 8);
  label(g, 'goal', to([GOAL[0], GOAL[1] - 0.3, 0]), ROBOT);
  hint(g, w, h); keys(g, w, h - 12, COST_KEYS);
}
