/** The 2D figures of the nvblox lecture: the old map and a depth image, one ray, one image against many, TSDF against ESDF, the costmap, and the whole loop. */
import { canvas, font } from '../../lib/canvas';
import { label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { arrow, block, blockPx, dot, line, small, type Pt } from '../../lib/draw';
import { BEHIND, EMPTY, FREE, OBSTACLE, QUIET, ROBOT, SURFACE, UNSEEN, mix, tsdfColor } from './colors';
import { ALL, CARTON, CHAIR, HALF_WIDTH, INFLATE, INSCRIBED, LETHAL, NX, NY, OLD, REACH, TABLE, TAN_H, TAN_V, TRUNC, Tsdf, VOXEL, WALLS, at, cameras, depthAt, drive, esdf, inflated, layer, nearest, route, slice, type Box, type Cam, type Grid, type P2, type Pose } from './world';

type Ctx = CanvasRenderingContext2D;
const { min, max, floor, hypot, cos, sin, PI } = Math;
interface Frame { l: number; t: number; s: number; x0: number; y1: number }
const px = (f: Frame, [x, y]: P2): Pt => [f.l + (x - f.x0) * f.s, f.t + (f.y1 - y) * f.s];
const LO = layer(0.04), HI = layer(0.4), LEVEL = layer(0.25);

const sheets = new Map<string, HTMLCanvasElement>();
/** Paints one colour per cell of the floor; `key` names the picture so it is painted again only when `fresh`. */
function cells(g: Ctx, f: Frame, key: string, color: (n: number) => string, fresh = false) {
  let c = sheets.get(key);
  if (!c || fresh) {
    c ??= Object.assign(document.createElement('canvas'), { width: NX, height: NY });
    const q = c.getContext('2d')!;
    for (let n = 0; n < NX * NY; n++) { q.fillStyle = color(n); q.fillRect(n % NX, NY - 1 - floor(n / NX), 1, 1); }
    sheets.set(key, c);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(c, ...px(f, [0, 3]), 6 * f.s, 3 * f.s);
}
/** Room for a 6 × 3 m map, centred, as large as fits. */
const mapFrame = (w: number, top: number, height: number): Frame => { const s = min((w - 8) / 6, height / 3); return { l: (w - 6 * s) / 2, t: top, s, x0: 0, y1: 3 }; };
function outline(g: Ctx, f: Frame, boxes: Box[], c: string, dash: number[] = []) {
  g.strokeStyle = c; g.lineWidth = 1.5; g.setLineDash(dash);
  for (const b of boxes) { const [x, y] = px(f, [b.x0, b.y1]); g.strokeRect(x, y, (b.x1 - b.x0) * f.s, (b.y1 - b.y0) * f.s); }
  g.setLineDash([]);
}
function robot(g: Ctx, f: Frame, { x, y, yaw }: Pose) {
  const [cx, cy] = px(f, [x, y]), r = HALF_WIDTH * f.s;
  g.save(); g.translate(cx, cy); g.rotate(-yaw); g.fillStyle = ROBOT; g.beginPath(); g.roundRect(-r, -r * 0.85, 2 * r, 1.7 * r, r * 0.3); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.moveTo(r * 0.7, 0); g.lineTo(0, -r * 0.45); g.lineTo(0, r * 0.45); g.fill(); g.restore();
}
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
const costColor = (c: number, ground = EMPTY) => (c >= LETHAL ? OBSTACLE : c >= INSCRIBED ? mix(ground, OBSTACLE, 0.5) : c ? mix(ground, OBSTACLE, 0.08 + (0.32 * c) / 252) : ground);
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
let oldCost: Uint8Array | undefined, oldRoute: P2[] = [];
export function drawProblem() {
  const { g, w, h } = canvas('whyFig'), W = min(w - 8, (h - 78) / (0.5 + TAN_V / TAN_H)), f = mapFrame(w, 28, W / 2);
  if (!oldCost) { oldCost = costOf(n => !!STATIC[n]); oldRoute = smooth(route(oldCost, [0.6, 1.5], [5.4, 1.5])); }
  label(g, 'The old map: the path is free', [w / 2, 14], SURFACE);
  cells(g, f, 'old', n => (STATIC[n] ? OBSTACLE : EMPTY));
  line(g, oldRoute.map(p => px(f, p)), ROBOT, 3);
  outline(g, f, [CHAIR[0]], SURFACE, [5, 4]);
  robot(g, f, VIEWER);
  small(g, 'a chair, put here today', px(f, [4.3, 1.02]), SURFACE);
  small(g, 'table legs', px(f, [2.2, 2.4]), QUIET); small(g, 'carton', px(f, [4.05, 0.45]), QUIET);
  const top = f.t + 3 * f.s + 40, iw = 6 * f.s, ih = (iw * TAN_V) / TAN_H;
  label(g, 'Its front camera now: the chair is there', [w / 2, top - 16], SURFACE);
  photo ??= depthImage();
  g.imageSmoothingEnabled = true; g.drawImage(photo, (w - iw) / 2, top, iw, ih);
  small(g, 'bright: near · dark: far', [(w + iw) / 2 - 8, top + ih - 12], SURFACE, 'right');
}

/* sections 2 and 3: a close look at the carton, in the layer of voxels at camera height */
const EYE: Cam = { x: 2.72, y: 0.7, z: 0.25, yaw: -0.4 }, VIEW = { x0: 2.65, y0: 0.1, nx: 20, ny: 15 };
const near = (w: number, l: number, t: number): Frame => ({ l, t, s: w / (VIEW.nx * VOXEL), x0: VIEW.x0, y1: VIEW.y0 + VIEW.ny * VOXEL });
function patch(g: Ctx, f: Frame, value: (n: number) => number, text: (i: number, j: number) => boolean = () => false) {
  const i0 = Math.round(VIEW.x0 / VOXEL), j0 = Math.round(VIEW.y0 / VOXEL), s = VOXEL * f.s;
  for (let j = j0; j < j0 + VIEW.ny; j++) for (let i = i0; i < i0 + VIEW.nx; i++) {
    const [x, y] = px(f, [i * VOXEL, (j + 1) * VOXEL]), d = value(j * NX + i);
    g.fillStyle = tsdfColor(d, TRUNC); g.fillRect(x, y, s - 0.7, s - 0.7);
    if (!Number.isNaN(d) && text(i, j)) { g.font = font(max(9, s * 0.4), '700'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#111'; const c = Math.round(d * 100); g.fillText(`${c > 0 && s > 25 ? '+' : c < 0 ? '−' : ''}${Math.abs(c)}`, x + s / 2, y + s / 2 + 0.5); }
  }
}
function eye(g: Ctx, f: Frame, c: Cam) {
  const [x, y] = px(f, [c.x, c.y]), r = 11;
  g.save(); g.translate(x, y); g.rotate(-c.yaw); g.fillStyle = ROBOT; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r * 0.6, 0); g.lineTo(r, -r * 0.8); g.lineTo(r, r * 0.8); g.closePath(); g.fill(); g.stroke(); g.restore();
}
const HIT = depthAt(EYE, 0, 0, OLD);
const RAY = (() => { const out: { i: number; j: number; d: number; z: number }[] = []; for (let z = 0.06; z < HIT + TRUNC; z += 0.004) { const i = floor((EYE.x + z * cos(EYE.yaw)) / VOXEL), j = floor((EYE.y + z * sin(EYE.yaw)) / VOXEL); if (!out.some(q => q.i === i && q.j === j)) { const rx = (i + 0.5) * VOXEL - EYE.x, ry = (j + 0.5) * VOXEL - EYE.y, depth = rx * cos(EYE.yaw) + ry * sin(EYE.yaw); if (HIT - depth >= -TRUNC) out.push({ i, j, d: min(TRUNC, HIT - depth), z }); } } return out; })();
const level = (t: Tsdf) => (n: number) => { const m = LEVEL * NX * NY + n; return t.weight[m] > 0 ? t.dist[m] : NaN; };
const whole = new Tsdf().add(EYE, OLD, 0, 0, LEVEL, LEVEL);
const TSDF_KEYS: [string, string][] = [[FREE, 'in front'], [SURFACE, 'surface'], [BEHIND, 'behind'], [UNSEEN, 'not seen']];
let rayStart = 0;
export const restartRay = () => { rayStart = performance.now(); };
export function drawRay(all: boolean) {
  const { g, w, h } = canvas('rayFig'), pw = min(w - 8, ((h - 60) * VIEW.nx) / VIEW.ny), f = near(pw, (w - pw) / 2, 30);
  const on = floor((performance.now() - rayStart) / 220) % (RAY.length + 14), shown = new Map(RAY.slice(0, on).map(r => [r.j * NX + r.i, r.d]));
  label(g, all ? 'Every ray of one depth image' : 'One ray: each voxel’s distance to the surface, in cm', [w / 2, 15], SURFACE, 'center', w - 8);
  g.save(); g.beginPath(); g.rect(f.l, f.t, pw, (pw * VIEW.ny) / VIEW.nx); g.clip();
  if (all) patch(g, f, level(whole)); else patch(g, f, n => shown.get(n) ?? NaN, () => true);
  outline(g, f, [...CARTON, WALLS[0]], '#111'); outline(g, f, [...CARTON, WALLS[0]], QUIET, [6, 4]);
  if (!all) {
    const z = RAY[min(on, RAY.length) - 1]?.z ?? 0.06, end: P2 = [EYE.x + min(z, HIT) * cos(EYE.yaw), EYE.y + min(z, HIT) * sin(EYE.yaw)];
    line(g, [px(f, [EYE.x, EYE.y]), px(f, end)], ROBOT, 1.5, [5, 4]);
    if (z >= HIT) dot(g, px(f, end), 5, ROBOT);
  }
  eye(g, f, EYE); g.restore();
  label(g, 'camera', px(f, [EYE.x + 0.03, EYE.y + 0.1]), ROBOT); label(g, 'carton', px(f, [3.5, 0.72]), QUIET); label(g, 'wall', px(f, [2.8, 0.17]), QUIET);
  keys(g, w, h - 12, TSDF_KEYS);
}

let many = new Tsdf(), images = 0, nextImage = 0, lone = new Tsdf(), gone = false;
export function setCarton(there: boolean) {
  if (there) { many = new Tsdf(); images = 0; }
  // taking the carton away needs a map that already has it
  else if (gone || images < 12) { many = new Tsdf(); for (images = 0; images < 12; images++) many.add(EYE, OLD, images, 0.07, LEVEL, LEVEL); }
  gone = !there; since = 0; nextImage = performance.now() + 700;
}
let since = 0;
export function drawFuse() {
  const now = performance.now(), { g, w, h } = canvas('fuseFig'), gap = 14, pw = min((w - gap - 8) / 2, ((h - 84) * VIEW.nx) / VIEW.ny), l = (w - 2 * pw - gap) / 2, y = 52;
  if (now > nextImage && since < 40) { const world = gone ? [...WALLS, ...TABLE] : OLD; lone = new Tsdf().add(EYE, world, images, 0.07, LEVEL, LEVEL); many.add(EYE, world, images, 0.07, LEVEL, LEVEL); images++; since++; nextImage = now + 500; }
  label(g, gone ? `${since} images since the carton was taken away` : `${since} images of the same carton`, [w / 2, 14], ROBOT);
  ([['Newest image only', lone], ['Average of all images', many]] as const).forEach(([name, t], k) => {
    const f = near(pw, l + k * (pw + gap), y);
    label(g, name, [f.l + pw / 2, 38], SURFACE, 'center', pw);
    g.save(); g.beginPath(); g.rect(f.l, f.t, pw, (pw * VIEW.ny) / VIEW.nx); g.clip();
    patch(g, f, level(t)); outline(g, f, [...(gone ? [] : CARTON), WALLS[0]], '#111'); if (gone) outline(g, f, CARTON, '#111', [4, 4]);
    eye(g, f, EYE); g.restore();
  });
  keys(g, w, h - 12, TSDF_KEYS);
}

/* section 4: the 2D map under the voxels */
export type Band = [lo: number, hi: number];
const flats = new Map<string, Grid>();
export const flatOf = ([lo, hi]: Band) => { const k = `${lo},${hi}`; if (!flats.has(k)) flats.set(k, slice(drive(), lo, hi)); return flats.get(k)!; };
export function drawFlat(band: Band) {
  const { g, w, h } = canvas('flatFig'), f = mapFrame(w, 26, h - 52), flat = flatOf(band);
  label(g, 'Pressed flat: the cells the robot must not enter', [w / 2, 13], SURFACE, 'center', w - 8);
  cells(g, f, `flat${band}`, n => (Number.isNaN(flat[n]) ? UNSEEN : flat[n] <= 0 ? OBSTACLE : EMPTY));
  small(g, 'table', px(f, [2.2, 2.4]), QUIET); small(g, 'chair', px(f, [4.3, 0.92]), QUIET); small(g, 'carton', px(f, [4.15, 0.45]), QUIET);
  keys(g, w, h - 10, [[OBSTACLE, 'obstacle'], [EMPTY, 'free'], [UNSEEN, 'not seen']]);
}

/* section 5: the same cell in both fields; the reader moves the cell */
let probe: P2 = [2.225, 1.525], fields: { tsdf: Grid; e: ReturnType<typeof esdf> } | undefined, frames: Frame[] = [];
const both = () => (fields ??= { tsdf: Float32Array.from({ length: NX * NY }, (_, n) => (drive().weight[at(0, 0, LEVEL) + n] > 0.01 ? drive().dist[at(0, 0, LEVEL) + n] : NaN)), e: esdf(flatOf([0.04, 0.4])) });
export function setUpProbe() {
  const c = document.getElementById('edtFig') as HTMLCanvasElement;
  const move = (e: PointerEvent) => { for (const f of frames) { const x = (e.offsetX - f.l) / f.s, y = 3 - (e.offsetY - f.t) / f.s; if (x > 0.12 && x < 5.88 && y > 0.12 && y < 2.88) probe = [(floor(x / VOXEL) + 0.5) * VOXEL, (floor(y / VOXEL) + 0.5) * VOXEL]; } };
  c.addEventListener('pointermove', move); c.addEventListener('pointerdown', move);
}
export function drawFields() {
  const { g, w, h } = canvas('edtFig'), mh = (h - 82) / 2, { tsdf, e } = both(), a = mapFrame(w, 26, mh), b = mapFrame(w, 26 + 3 * a.s + 30, mh), n = floor(probe[1] / VOXEL) * NX + floor(probe[0] / VOXEL);
  frames = [a, b];
  const cm = (d: number) => `${d < 0 ? '−' : ''}${Math.round(Math.abs(d) * 100)} cm`, t = tsdf[n], d = e.dist[n];
  label(g, `TSDF at the cell: ${Number.isNaN(t) ? 'not seen' : t > TRUNC - 0.003 ? '20 cm or more' : cm(t)}`, [w / 2, 13], SURFACE);
  cells(g, a, 'tsdf', k => tsdfColor(tsdf[k], TRUNC));
  label(g, `ESDF at the cell: ${Number.isNaN(d) ? 'not seen' : d === 0 ? 'obstacle' : `${cm(d)} to the nearest obstacle`}`, [w / 2, b.t - 14], SURFACE);
  cells(g, b, 'esdf', k => (Number.isNaN(e.dist[k]) ? UNSEEN : e.dist[k] === 0 ? OBSTACLE : mix(SURFACE, FREE, e.dist[k])));
  if (d > 0 && e.from[n] >= 0) { const s = e.from[n]; line(g, [px(b, probe), px(b, [((s % NX) + 0.5) * VOXEL, (floor(s / NX) + 0.5) * VOXEL])], '#111', 5); line(g, [px(b, probe), px(b, [((s % NX) + 0.5) * VOXEL, (floor(s / NX) + 0.5) * VOXEL])], ROBOT, 2.5); }
  for (const f of frames) { label(g, 'table', px(f, [2.2, 2.4]), SURFACE); label(g, 'carton', px(f, [4.15, 0.45]), SURFACE); }
  for (const f of frames) { const [x, y] = px(f, probe), r = max(5, VOXEL * f.s * 0.9); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(x - r, y - r, 2 * r, 2 * r); g.strokeStyle = ROBOT; g.lineWidth = 2.5; g.strokeRect(x - r, y - r, 2 * r, 2 * r); }
  keys(g, w, h - 10, [[SURFACE, '0'], [FREE, 'TSDF 20 cm, ESDF 1 m or more'], [BEHIND, 'behind'], [OBSTACLE, 'obstacle']]);
}

/* section 6: what the nvblox layer writes, and the costmap after inflation */
let layers: { binary: Uint8Array; inflate: Uint8Array; graded: Uint8Array } | undefined;
export function drawCost(binary: boolean) {
  const { g, w, h } = canvas('costFig'), mh = (h - 82) / 2, { e } = both(), a = mapFrame(w, 26, mh), b = mapFrame(w, 26 + 3 * a.s + 30, mh), k = binary ? 'b' : 'd';
  layers ??= {
    binary: Uint8Array.from(e.dist, d => (d <= 0 ? LETHAL : 0)), inflate: costOf(n => e.dist[n] <= 0),
    graded: Uint8Array.from(e.dist, d => (d <= 0 ? LETHAL : d < HALF_WIDTH ? INSCRIBED : d > INFLATE ? 0 : 252 * (1 - min((d - HALF_WIDTH) / INFLATE, 1)))),
  };
  const { inflate, graded } = layers, unseen = (n: number) => Number.isNaN(e.dist[n]);
  if (binary) {
    label(g, 'From nvblox: obstacle or free, no distances', [w / 2, 13], SURFACE);
    cells(g, a, 'binary', n => (unseen(n) ? UNSEEN : costColor(layers!.binary[n])));
  } else {
    label(g, 'From nvblox: the distance of every cell', [w / 2, 13], SURFACE);
    cells(g, a, 'esdf', n => (unseen(n) ? UNSEEN : e.dist[n] === 0 ? OBSTACLE : mix(SURFACE, FREE, e.dist[n])));
  }
  label(g, binary ? 'The inflation layer measures the distance again' : 'The nvblox layer turns distance into cost', [w / 2, b.t - 14], SURFACE);
  cells(g, b, `cost${k}`, n => costColor((binary ? inflate : graded)[n], unseen(n) ? UNSEEN : EMPTY));
  keys(g, w, h - 10, [[OBSTACLE, 'obstacle'], [costColor(INSCRIBED), 'robot would touch'], [costColor(160), 'costs more'], [EMPTY, 'free'], [UNSEEN, 'not seen']]);
}

/** Where the robot is when the chair is taken away: any later, and it gets there before enough images have cleared the cells. */
const GOAL: P2 = [5.4, 1.5], TAKEN = 2;
let run: { t: Tsdf; pose: Pose; path: P2[]; cost: Uint8Array; flat: Grid; image: number; next: number; hold: number; removed: boolean } | undefined;
const begin = () => ({ t: new Tsdf(), pose: { x: 0.6, y: 1.5, yaw: 0 }, path: [] as P2[], cost: new Uint8Array(NX * NY), flat: new Float32Array(NX * NY).fill(NaN), image: 0, next: 0, hold: 0, removed: false });
export const restartRun = () => { run = undefined; };
export function drawRun(passed: number) {
  const { g, w, h } = canvas('runFig'), f = mapFrame(w, 30, h - 62), now = performance.now(), r = (run ??= begin());
  let fresh = false;
  if (now > r.next) {
    r.next = now + 250; fresh = true;
    if (r.pose.x > TAKEN) r.removed = true;
    cameras(r.pose).forEach(c => r.t.add(c, r.removed ? OLD : ALL, r.image, 0.01, LO, HI)); r.image++;
    r.flat = slice(r.t, 0.04, 0.4); r.cost = costOf(n => !!STATIC[n] || r.flat[n] <= 0);
    r.path = smooth(route(r.cost, [r.pose.x, r.pose.y], GOAL));
  }
  const ahead = r.path.find(p => hypot(p[0] - r.pose.x, p[1] - r.pose.y) > 0.15);
  if (ahead && r.image > 4) { const a = Math.atan2(ahead[1] - r.pose.y, ahead[0] - r.pose.x), step = 0.45 * passed; r.pose = { x: r.pose.x + step * cos(a), y: r.pose.y + step * sin(a), yaw: r.pose.yaw + (a - r.pose.yaw) * min(1, 4 * passed) }; }
  if (hypot(GOAL[0] - r.pose.x, GOAL[1] - r.pose.y) < 0.18) { r.hold += passed; if (r.hold > 2) { run = undefined; } }
  const chair = [CHAIR[0]].some(b => { for (let j = floor(b.y0 / VOXEL); j < b.y1 / VOXEL; j++) for (let i = floor(b.x0 / VOXEL); i < b.x1 / VOXEL; i++) if (r.flat[j * NX + i] <= 0) return true; return false; });
  label(g, chair ? 'The chair is on the costmap: the path goes round it' : r.removed ? 'The chair is gone, and so are its cells: straight on' : 'The chair is not on the costmap yet', [w / 2, 14], SURFACE, 'center', w - 8);
  cells(g, f, 'run', n => costColor(r.cost[n], Number.isNaN(r.flat[n]) ? UNSEEN : EMPTY), fresh);
  g.strokeStyle = ROBOT; g.lineWidth = 1; g.setLineDash([4, 5]); g.save(); g.beginPath(); g.rect(...px(f, [0, 3]), 6 * f.s, 3 * f.s); g.clip(); g.beginPath(); g.arc(...px(f, [r.pose.x, r.pose.y]), REACH * f.s, 0, 2 * PI); g.stroke(); g.restore(); g.setLineDash([]);
  if (!r.removed) outline(g, f, [CHAIR[0]], SURFACE, [5, 4]);
  line(g, r.path.map(p => px(f, p)), ROBOT, 3); dot(g, px(f, GOAL), 6, ROBOT); robot(g, f, r.pose);
  label(g, 'goal', px(f, [GOAL[0], GOAL[1] + 0.22]), ROBOT);
  keys(g, w, h - 12, [[OBSTACLE, 'obstacle'], [costColor(INSCRIBED), 'robot would touch'], [costColor(160), 'costs more'], [EMPTY, 'free'], [UNSEEN, 'not seen']]);
}
