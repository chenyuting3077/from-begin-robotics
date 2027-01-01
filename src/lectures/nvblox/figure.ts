/** The figures of the nvblox lecture: the old map and a depth image, one ray, one image against many, the band of heights, TSDF against ESDF, the costmap, and the whole loop. */
import * as THREE from 'three';
import { canvas, font } from '../../lib/canvas';
import { label } from '../../lib/figure';
import { robot } from '../what-is-slam/figure';
import { t } from '../../lib/i18n';
import { arrow, block, blockPx, dot, line, small } from '../../lib/draw';
import { CHEAP, DEAR, EMPTY, FREE, QUIET, ROBOT, SOLID, SURFACE, TOUCH, UNSEEN, mix, tsdfColor } from './colors';
import { FAR_WALLS, boxes, edges, floor as painted, hint, landscape, lit, ribbon, view, voxels } from './scene';
import { ALL, CARTON, CHAIR, HALF_WIDTH, INFLATE, INSCRIBED, LETHAL, NX, NY, NZ, OLD, REACH, TABLE, TAN_H, TAN_V, TRUNC, Tsdf, VOXEL, WALLS, at, cameras, centre, depthAt, drive, esdf, inflated, layer, nearest, route, slice, type Box, type Cam, type Grid, type P2, type P3, type Pose } from './world';

type Ctx = CanvasRenderingContext2D;
const { min, max, floor, hypot, cos, sin, atan2, PI } = Math;
const LO = layer(0.04), HI = layer(0.4), LEVEL = layer(0.25);

const FURNITURE = '#8b9198';
/** The robot of the SLAM course, scaled to the 40 cm this lecture gives it. */
function placeRobot(scene: THREE.Scene, x: number, y: number, z = 0) { const { g } = robot(scene); g.scale.setScalar(0.8); g.position.set(x, y, z); return g; }
/** A figure is built the first time its section is on screen. */
const once = <T>(make: () => T) => { let made: T | undefined; return () => (made ??= make()); };
const over = (p: P2[], z: number) => p.map(([x, y]): P3 => [x, y, z]);
/** Colour keys on one line, each a square and its name. */
function keys(g: Ctx, w: number, y: number, named: [string, string][]) {
  const items = named.map(([c, name]) => [c, t(name)]);
  let size = 12;
  const width = () => { g.font = font(size, '500'); return items.reduce((s, [, t]) => s + g.measureText(t).width + 30, -14); };
  while (size > 9 && width() > w - 12) size--;
  let x = (w - width()) / 2;
  g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const [c, t] of items) { g.fillStyle = c; g.fillRect(x, y - 5, 10, 10); g.strokeStyle = '#555'; g.lineWidth = 1; g.strokeRect(x, y - 5, 10, 10); g.fillStyle = '#d9d9d9'; g.fillText(t, x + 15, y); x += g.measureText(t).width + 30; }
}
const boxAt = (boxes: Box[]) => { const on = new Uint8Array(NX * NY); for (const b of boxes) if (b.z0 < 0.4) for (let j = floor(b.y0 / VOXEL + 0.01); (j + 0.99) * VOXEL <= b.y1 + 0.01; j++) for (let i = floor(b.x0 / VOXEL + 0.01); (i + 0.99) * VOXEL <= b.x1 + 0.01; i++) on[j * NX + i] = 1; return on; };
const STATIC = boxAt(OLD);
const costOf = (obstacle: (n: number) => boolean) => Uint8Array.from(nearest(obstacle, 0.5).dist, inflated);
const costColor = (c: number, ground = EMPTY) => (c >= LETHAL ? SOLID : c >= INSCRIBED ? TOUCH : c ? mix(CHEAP, DEAR, c / 252) : ground);
const COST_KEYS: [string, string][] = [[SOLID, 'obstacle'], [TOUCH, 'robot would touch'], [DEAR, 'costs more'], [EMPTY, 'free'], [UNSEEN, 'not seen']];
const smooth = (p: P2[]) => p.map((_, i): P2 => { const r = min(3, i, p.length - 1 - i), part = p.slice(i - r, i + r + 1); return [part.reduce((s, q) => s + q[0], 0) / part.length, part.reduce((s, q) => s + q[1], 0) / part.length]; });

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
  return view('whyFig', { from: [1.9, -5.6, 5.2], to: [3, 1.45, 0.15], aspect: 2, fov: 24, bottom: 4 }, [s]);
});
export function drawProblem() {
  const { g, w, h, at } = problem().draw();
  label(g, 'The old map on the floor: the path is free', [w / 2, 14], SURFACE);
  label(g, 'a chair, put here today', at([4.3, 1.5, 1.05]), SURFACE);
  hint(g, w, h + 18);
  const c = canvas('whyImg'), ih = c.h - 28, iw = min(c.w, (ih * TAN_H) / TAN_V), l = (c.w - iw) / 2;
  label(c.g, 'Its front camera a little later: the chair is there', [c.w / 2, 13], SURFACE);
  photo ??= depthImage();
  c.g.imageSmoothingEnabled = true; c.g.drawImage(photo, l, 28, iw, ih);
  small(c.g, 'bright: near · dark: far', [l + iw - 8, 28 + ih - 12], '#111', 'right');
}

/* sections 2 and 3: a close look at the carton, in the layer of voxels at camera height */
const EYE: Cam = { x: 2.72, y: 0.7, z: 0.25, yaw: -0.4 }, VIEW = { x0: 2.65, x1: 3.85, y1: 0.95 };
const inPatch = (i: number, j: number) => { const [x, y] = centre(i, j, 0); return x > VIEW.x0 && x < VIEW.x1 && y < VIEW.y1; };
/** The camera as a small pyramid that opens towards what it looks at. */
function eye(scene: THREE.Scene, c: Cam) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.09, 4).rotateY(PI / 4).rotateZ(PI / 2), new THREE.MeshStandardMaterial({ color: ROBOT, emissive: ROBOT, emissiveIntensity: 0.4 }));
  m.position.set(c.x - 0.03, c.y, c.z); m.rotation.z = c.yaw; scene.add(m);
}
const LOW_WALL = { ...WALLS[0], x0: VIEW.x0, x1: VIEW.x1, z1: 0.55 };
/** The ground under the close look at the carton. */
function ground(scene: THREE.Scene) { const m = new THREE.Mesh(new THREE.PlaneGeometry(VIEW.x1 - VIEW.x0, VIEW.y1), new THREE.MeshStandardMaterial({ color: '#24282c' })); m.position.set((VIEW.x0 + VIEW.x1) / 2, VIEW.y1 / 2, -0.002); scene.add(m); }
const HIT = depthAt(EYE, 0, 0, OLD);
const RAY = (() => { const out: { i: number; j: number; d: number; z: number }[] = []; for (let z = 0.06; z < HIT + TRUNC; z += 0.004) { const i = floor((EYE.x + z * cos(EYE.yaw)) / VOXEL), j = floor((EYE.y + z * sin(EYE.yaw)) / VOXEL); if (!out.some(q => q.i === i && q.j === j)) { const rx = (i + 0.5) * VOXEL - EYE.x, ry = (j + 0.5) * VOXEL - EYE.y, depth = rx * cos(EYE.yaw) + ry * sin(EYE.yaw); if (HIT - depth >= -TRUNC) out.push({ i, j, d: min(TRUNC, HIT - depth), z }); } } return out; })();
const level = (t: Tsdf) => (n: number) => { const m = LEVEL * NX * NY + n; return t.weight[m] > 0 ? t.dist[m] : NaN; };
const whole = new Tsdf().add(EYE, OLD, 0, 0, LEVEL, LEVEL);
const TSDF_KEYS: [string, string][] = [[FREE, 'in front'], [SURFACE, 'surface'], [SOLID, 'behind']];
let rayStart = 0;
export const restartRay = () => { rayStart = performance.now(); };
const close = once(() => {
  const s = lit();
  ground(s); boxes(s, CARTON, '#c9b59a', 0.16); edges(s, CARTON, QUIET); boxes(s, [LOW_WALL], FURNITURE, 0.2); eye(s, EYE);
  return { v: view('rayFig', { from: [2.95, 1.95, 2.75], to: [3.24, 0.44, 0.2], aspect: 1.3, fov: 23 }, [s]), cubes: voxels(s, 24 * 20), beam: ribbon(s, ROBOT, 3), tip: new THREE.Mesh(new THREE.SphereGeometry(0.016), new THREE.MeshBasicMaterial({ color: ROBOT })), s, shown: '' };
});
export function drawRay(all: boolean) {
  const c = close(), on = min(RAY.length, floor((performance.now() - rayStart) / 220) % (RAY.length + 14)), state = all ? 'all' : `${on}`;
  if (c.shown !== state) {
    c.shown = state; c.s.add(c.tip);
    const value = level(whole), list = [];
    if (all) { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const d = value(j * NX + i); if (inPatch(i, j) && !Number.isNaN(d)) list.push({ i, j, k: LEVEL, color: tsdfColor(d, TRUNC) }); } }
    else for (const r of RAY.slice(0, on)) list.push({ i: r.i, j: r.j, k: LEVEL, color: tsdfColor(r.d, TRUNC) });
    c.cubes.set(list);
    const z = min(RAY[on - 1]?.z ?? 0.06, HIT), end: P3 = [EYE.x + z * cos(EYE.yaw), EYE.y + z * sin(EYE.yaw), 0.285];
    c.beam(all ? [] : [[EYE.x, EYE.y, 0.285], end]); c.tip.visible = !all && z >= HIT; c.tip.position.set(...end);
  }
  const { g, w, h, at } = c.v.draw();
  label(g, all ? 'Every ray of one depth image' : 'One ray: each voxel’s distance to the surface, in cm', [w / 2, 15], SURFACE, 'center', w - 8);
  if (!all) RAY.slice(0, on).forEach(r => {
    const [x, y, z] = centre(r.i, r.j, LEVEL), p = at([x, y + 0.012, z + 0.026]), v = Math.round(r.d * 100);
    g.font = font(max(9, min(13, w / 46)), '700'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#111'; g.fillText(`${v < 0 ? '−' : ''}${Math.abs(v)}`, ...p);
  });
  label(g, 'camera', at([EYE.x - 0.02, EYE.y + 0.13, 0.2]), ROBOT); label(g, 'carton', at([3.6, 0.45, 0.43]), QUIET); label(g, 'wall', at([2.85, 0.05, 0.6]), QUIET);
  hint(g, w, h); keys(g, w, h - 12, TSDF_KEYS);
}

const FROM = layer(0), UPTO = layer(0.5);
let many = new Tsdf(), images = 0, nextImage = 0, lone = new Tsdf(), gone = false, since = 0, stale = true;
export function setCarton(there: boolean) {
  if (there) { many = new Tsdf(); images = 0; }
  // taking the carton away needs a map that already has it
  else if (gone || images < 12) { many = new Tsdf(); for (images = 0; images < 12; images++) many.add(EYE, OLD, images, 0.07, FROM, UPTO); }
  gone = !there; since = 0; nextImage = performance.now() + 700;
}
const pair = once(() => {
  const made = [0, 1].map(() => { const s = lit(); ground(s); eye(s, EYE); return { s, cubes: voxels(s, 24 * 20 * NZ), carton: edges(s, CARTON, SURFACE) }; });
  return { made, v: view('fuseFig', { from: [2.0, 2.6, 1.75], to: [3.24, 0.46, 0.14], aspect: 0.95, fov: 27, split: 'columns', top: 50 }, made.map(m => m.s)) };
});
const solidIn = (t: Tsdf) => { const list = []; for (let k = FROM; k <= UPTO; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = at(i, j, k); if (inPatch(i, j) && t.weight[n] > 0 && t.dist[n] <= 0) list.push({ i, j, k, color: SOLID }); } return list; };
export function drawFuse() {
  const now = performance.now(), p = pair();
  if (now > nextImage && since < 40) { const world = gone ? [...WALLS, ...TABLE] : OLD; lone = new Tsdf().add(EYE, world, images, 0.07, FROM, UPTO); many.add(EYE, world, images, 0.07, FROM, UPTO); images++; since++; nextImage = now + 500; stale = true; }
  if (stale) { stale = false; p.made[0].cubes.set(solidIn(lone)); p.made[1].cubes.set(solidIn(many)); }
  const { g, w, h, part } = p.v.draw();
  label(g, gone ? `${since} images since the carton was taken away` : `${since} images of the same carton`, [w / 2, 14], ROBOT);
  ['Newest image only', 'Average of all images'].forEach((name, k) => { const b = part(k); label(g, name, [b.x + b.w / 2, 38], SURFACE, 'center', b.w - 8); });
  hint(g, w, h); keys(g, w, h - 12, [[SOLID, 'surface or behind it'], [SURFACE, 'the real carton']]);
}

/* section 4: the 2D map under the voxels */
export type Band = [lo: number, hi: number];
const flats = new Map<string, Grid>();
export const flatOf = ([lo, hi]: Band) => { const k = `${lo},${hi}`; if (!flats.has(k)) flats.set(k, slice(drive(), lo, hi)); return flats.get(k)!; };
/** How far the voxels float above the map they are pressed into. */
const LIFT = 1.7;
const press = once(() => {
  const s = lit(), room = new THREE.Scene(), paint = painted(s), t = drive(), solid: [number, number, number][] = [];
  // the wall nearest to the viewer is left out, or it would hide the room
  for (let k = 0; k < NZ; k++) for (let j = 3; j < NY; j++) for (let i = 0; i < NX; i++) if (t.weight[at(i, j, k)] > 0.01 && t.dist[at(i, j, k)] <= 0) solid.push([i, j, k]);
  const cubes = voxels(room, solid.length);
  room.position.z = LIFT; s.add(room); placeRobot(room, 3, 1.5);
  const frame = () => { const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[0, 0.12], [6, 0.12], [6, 3], [0, 3]].map(([x, y]) => new THREE.Vector3(x, y, 0))), new THREE.LineBasicMaterial({ color: SOLID })); room.add(l); return l; };
  const drops = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([[0, 0], [6, 0], [6, 3], [0, 3]].flatMap(([x, y]) => [new THREE.Vector3(x, y, 0), new THREE.Vector3(x, y, LIFT)])), new THREE.LineDashedMaterial({ color: QUIET, dashSize: 0.06, gapSize: 0.06 }));
  drops.computeLineDistances(); s.add(drops);
  return { v: view('bandFig', { from: [1.2, -7.4, 5.6], to: [3, 1.4, 0.95], aspect: 1.5, fov: 27 }, [s]), paint, solid, cubes, low: frame(), high: frame(), shown: '' };
});
export function drawBand(band: Band) {
  const c = press(), [lo, hi] = band;
  if (c.shown !== `${band}`) {
    c.shown = `${band}`; c.low.position.z = lo; c.high.position.z = hi;
    const flat = flatOf(band);
    c.paint(n => (Number.isNaN(flat[n]) ? UNSEEN : flat[n] <= 0 ? SOLID : EMPTY));
    c.cubes.set(c.solid.map(([i, j, k]) => ({ i, j, k, on: k >= layer(lo) && k <= layer(hi) })).filter(v => v.on || v.k >= 2).map(v => ({ ...v, color: v.on ? SOLID : '#70757b' })));
  }
  const { g, w, h, at: to } = c.v.draw();
  label(g, `Lit: solid voxels from ${lo < 0 ? '−' : ''}${Math.abs(lo)} m to ${hi} m`, [w / 2, 14], SURFACE, 'center', w - 8);
  label(g, 'Pressed flat: the cells the robot must not enter', to([3, -0.55, 0]), SURFACE, 'center', w - 8);
  hint(g, w, h); keys(g, w, h - 12, [[SOLID, 'obstacle'], [EMPTY, 'free'], [UNSEEN, 'not seen']]);
}

/* section 5: the same cell in both fields; the reader moves the cell */
let probe: P2 = [3.525, 1.625], fields: { tsdf: Grid; e: ReturnType<typeof esdf> } | undefined;
const both = () => (fields ??= { tsdf: Float32Array.from({ length: NX * NY }, (_, n) => (drive().weight[at(0, 0, LEVEL) + n] > 0.01 ? drive().dist[at(0, 0, LEVEL) + n] : NaN)), e: esdf(flatOf([0.04, 0.4])) });
const BASE = -0.25, cellAt = ([x, y]: P2) => floor(y / VOXEL) * NX + floor(x / VOXEL), up = (d: number) => (Number.isNaN(d) ? BASE : d);
const distColor = (d: number) => (Number.isNaN(d) ? UNSEEN : d === 0 ? SOLID : mix(SURFACE, FREE, d));
const hills = once(() => {
  const { tsdf, e } = both(), a = lit(), b = lit();
  landscape(a, BASE)(n => up(tsdf[n]), n => tsdfColor(tsdf[n], TRUNC)); landscape(b, BASE)(n => up(e.dist[n]), n => distColor(e.dist[n]));
  const v = view('edtFig', { from: [1.6, -5.2, 5.6], to: [3, 1.5, 0.2], aspect: 2.2, fov: 23, split: 'rows' }, [a, b]);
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
  return v;
});
export function drawFields() {
  const { g, w, h, at: to, part } = hills().draw(), { tsdf, e } = both(), n = cellAt(probe), t = tsdf[n], d = e.dist[n], cm = (v: number) => `${v < 0 ? '−' : ''}${Math.round(Math.abs(v) * 100)} cm`;
  label(g, `TSDF at the cell: ${Number.isNaN(t) ? 'not seen' : t > TRUNC - 0.003 ? '20 cm or more' : cm(t)}`, [w / 2, 13], SURFACE);
  label(g, `ESDF at the cell: ${Number.isNaN(d) ? 'not seen' : d === 0 ? 'obstacle' : `${cm(d)} to the nearest obstacle`}`, [w / 2, part(1).y - 12], SURFACE);
  if (d > 0 && e.from[n] >= 0) { const s = e.from[n], a = to([...probe, d], 1), b = to([((s % NX) + 0.5) * VOXEL, (floor(s / NX) + 0.5) * VOXEL, 0], 1); line(g, [a, b], '#111', 5); line(g, [a, b], ROBOT, 2.5); dot(g, b, 4, ROBOT); }
  [up(t), up(d)].forEach((z, k) => { const p = to([...probe, z], k); dot(g, p, 7, '#111'); dot(g, p, 5, ROBOT); label(g, 'table', to([2.2, 2.4, 0.5], k), SURFACE); label(g, 'carton', to([3.5, 0.45, 0.25], k), SURFACE); });
  hint(g, w, h); keys(g, w, h - 10, [[SURFACE, '0'], [FREE, 'TSDF 20 cm, ESDF 1 m or more'], [SOLID, 'behind the surface, obstacle']]);
}

/* section 6: what the nvblox layer writes, and the costmap after inflation */
const TALL = 0.6;
const costs = once(() => {
  const { e } = both(), a = lit(), b = lit(), sent = landscape(a, BASE), cost = landscape(b, -0.05);
  const inflate = costOf(n => e.dist[n] <= 0), graded = Uint8Array.from(e.dist, d => (d <= 0 ? LETHAL : d < HALF_WIDTH ? INSCRIBED : d > INFLATE ? 0 : 252 * (1 - min((d - HALF_WIDTH) / INFLATE, 1))));
  return { v: view('costFig', { from: [1.6, -5.2, 5.6], to: [3, 1.5, 0.15], aspect: 2.2, fov: 23, split: 'rows' }, [a, b]), sent, cost, inflate, graded, e, shown: '' };
});
export function drawCost(binary: boolean) {
  const c = costs(), { e } = c;
  if (c.shown !== `${binary}`) {
    c.shown = `${binary}`;
    const cost = binary ? c.inflate : c.graded, ground = (n: number) => (Number.isNaN(e.dist[n]) ? UNSEEN : EMPTY);
    if (binary) c.sent(n => (e.dist[n] <= 0 ? TALL : 0), n => (e.dist[n] <= 0 ? SOLID : ground(n))); else c.sent(n => up(e.dist[n]), n => distColor(e.dist[n]));
    c.cost(n => (TALL * cost[n]) / LETHAL, n => costColor(cost[n], ground(n)));
  }
  const { g, w, h, part } = c.v.draw();
  label(g, binary ? 'From nvblox: obstacle or free, no distances' : 'From nvblox: the distance of every cell', [w / 2, 13], SURFACE);
  label(g, binary ? 'The inflation layer measures the distance again' : 'The nvblox layer turns distance into cost', [w / 2, part(1).y - 12], SURFACE);
  hint(g, w, h); keys(g, w, h - 10, COST_KEYS);
}

/** Where the robot is when the chair is taken away: any later, and it gets there before enough images have cleared the cells. */
const GOAL: P2 = [5.4, 1.5], TAKEN = 2;
let run: { t: Tsdf; pose: Pose; path: P2[]; cost: Uint8Array; flat: Grid; image: number; next: number; hold: number; removed: boolean } | undefined;
const begin = () => ({ t: new Tsdf(), pose: { x: 0.6, y: 1.5, yaw: 0 }, path: [] as P2[], cost: new Uint8Array(NX * NY), flat: new Float32Array(NX * NY).fill(NaN), image: 0, next: 0, hold: 0, removed: false });
export const restartRun = () => { run = undefined; };
const loop = once(() => {
  const s = lit(), paint = painted(s);
  boxes(s, [...FAR_WALLS, ...TABLE, ...CARTON], FURNITURE, 0.38);
  const chair = boxes(s, CHAIR, '#f4f5f6'), bot = placeRobot(s, 0.6, 1.5), path = ribbon(s, ROBOT);
  const reach = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 120 }, (_, k) => new THREE.Vector3(REACH * cos((k * PI) / 60), REACH * sin((k * PI) / 60), 0.01))), new THREE.LineBasicMaterial({ color: ROBOT }));
  // the circle is cut at the edges of the floor
  (reach.material as THREE.Material).clippingPlanes = [[1, 0, 0, 0], [-1, 0, 0, 6], [0, 1, 0, 0], [0, -1, 0, 3]].map(([x, y, z, d]) => new THREE.Plane(new THREE.Vector3(x, y, z), d));
  s.add(reach);
  const goal = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 32), new THREE.MeshBasicMaterial({ color: ROBOT })); goal.rotation.x = PI / 2; goal.position.set(...GOAL, 0.015); s.add(goal);
  return { v: view('runFig', { from: [1.5, -5.9, 5.6], to: [3, 1.4, 0.15], aspect: 1.9, fov: 24 }, [s]), paint, chair, bot, path, reach };
});
export function drawRun(passed: number) {
  const c = loop(), now = performance.now(), r = (run ??= begin());
  let fresh = false;
  if (now > r.next) {
    r.next = now + 250; fresh = true;
    if (r.pose.x > TAKEN) r.removed = true;
    cameras(r.pose).forEach(c => r.t.add(c, r.removed ? OLD : ALL, r.image, 0.01, LO, HI)); r.image++;
    r.flat = slice(r.t, 0.04, 0.4); r.cost = costOf(n => !!STATIC[n] || r.flat[n] <= 0);
    r.path = smooth(route(r.cost, [r.pose.x, r.pose.y], GOAL));
  }
  const ahead = r.path.find(p => hypot(p[0] - r.pose.x, p[1] - r.pose.y) > 0.15);
  if (ahead && r.image > 4) { const a = atan2(ahead[1] - r.pose.y, ahead[0] - r.pose.x), step = 0.45 * passed; r.pose = { x: r.pose.x + step * cos(a), y: r.pose.y + step * sin(a), yaw: r.pose.yaw + (a - r.pose.yaw) * min(1, 4 * passed) }; }
  if (hypot(GOAL[0] - r.pose.x, GOAL[1] - r.pose.y) < 0.18) { r.hold += passed; if (r.hold > 2) { run = undefined; } }
  const chair = [CHAIR[0]].some(b => { for (let j = floor(b.y0 / VOXEL); j < b.y1 / VOXEL; j++) for (let i = floor(b.x0 / VOXEL); i < b.x1 / VOXEL; i++) if (r.flat[j * NX + i] <= 0) return true; return false; });
  if (fresh) { c.paint(n => costColor(r.cost[n], Number.isNaN(r.flat[n]) ? UNSEEN : EMPTY)); c.path(over(r.path, 0.02)); }
  c.chair.visible = !r.removed; c.bot.position.set(r.pose.x, r.pose.y, 0); c.bot.rotation.z = r.pose.yaw; c.reach.position.set(r.pose.x, r.pose.y, 0);
  const { g, w, h, at: to } = c.v.draw();
  label(g, chair ? 'The chair is on the costmap: the path goes round it' : r.removed ? 'The chair is gone, and so are its cells: straight on' : 'The chair is not on the costmap yet', [w / 2, 14], SURFACE, 'center', w - 8);
  label(g, 'goal', to([GOAL[0], GOAL[1], 0.25]), ROBOT);
  hint(g, w, h); keys(g, w, h - 12, COST_KEYS);
}
