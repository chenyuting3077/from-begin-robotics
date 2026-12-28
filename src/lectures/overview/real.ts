/** The figures of the 3DGS overview drawn from our trained scene, with one WebGL renderer moved into whichever panel is shown. */
import * as THREE from 'three';
import { canvas } from '../../lib/canvas';
import { GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { $ } from '../../lib/dom';
import { label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { link } from '../../lib/link';
import { covariance, loadSplats, splatMesh, type Splats } from './splatgl';

const TOP = 34, BOTTOM = 28;
const { sin, cos, hypot, min, max } = Math;

let gl: THREE.WebGLRenderer | null = null;
/** One renderer for every figure: a browser allows only a few WebGL contexts, and each would need its own copy of the Gaussians. */
function renderer() {
  if (gl) return gl;
  gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(min(devicePixelRatio, 2));
  gl.autoClear = false;
  gl.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  return gl;
}

type Mesh = ReturnType<typeof splatMesh> & { data: Splats };
const meshes = new Map<string, Promise<Mesh>>();
/** The Gaussians of `name` in public/3dgs, loaded once for all figures. */
function loadScene(name: string) {
  if (!meshes.has(name)) meshes.set(name, loadSplats(link(`/3dgs/${name}.gsb`)).then(data => { const m = splatMesh(data); m.mesh.userData.splats = true; return { ...m, data }; }));
  return meshes.get(name)!;
}
/** The meshes of `names` once all are loaded, and null before; nothing is downloaded until the figure is first drawn. */
function ready(names: string[]) {
  let out: (Mesh | undefined)[] | null = null;
  return () => {
    if (!out) {
      const list: (Mesh | undefined)[] = (out = names.map(() => undefined));
      cameras();
      names.forEach((n, i) => loadScene(n).then(m => { list[i] = m; }));
    }
    return out.every(Boolean) ? (out as Mesh[]) : null;
  };
}

interface Photo { image_name: string; split: string; camera_to_world: number[][]; fx: number; fy: number; cx: number; cy: number; width: number; height: number }
let photos: Photo[] = [];
/** Where the photos' cameras point at, as the point nearest to all their optical axes, and how far they stand from it on the ground. */
const look = { target: new THREE.Vector3(), radius: 1, height: 0.4 };
/** From the frame of the SfM model, which we aligned to Blender's, to the frame the Gaussians were trained in. */
const toWorld = new THREE.Matrix4();
let asked: Promise<void> | null = null;
/** Loads the photos' cameras, once, when a figure first needs them. */
const cameras = () => (asked ??= fetch(link('/3dgs/cameras.json')).then(r => r.json()).then(d => {
  photos = d.cameras;
  toWorld.fromArray(d.colmap_to_world.flat()).transpose();
  const A = new THREE.Matrix3().set(0, 0, 0, 0, 0, 0, 0, 0, 0), b = new THREE.Vector3();
  for (const p of photos) {
    const m = p.camera_to_world, o = new THREE.Vector3(m[0][3], m[1][3], m[2][3]), z = new THREE.Vector3(m[0][2], m[1][2], m[2][2]).normalize();
    const P = new THREE.Matrix3().set(1 - z.x * z.x, -z.x * z.y, -z.x * z.z, -z.y * z.x, 1 - z.y * z.y, -z.y * z.z, -z.z * z.x, -z.z * z.y, 1 - z.z * z.z);
    for (let k = 0; k < 9; k++) A.elements[k] += P.elements[k];
    b.add(o.applyMatrix3(P));
  }
  look.target.copy(b.applyMatrix3(A.invert()));
  look.radius = photos.reduce((s, p) => s + hypot(p.camera_to_world[0][3] - look.target.x, p.camera_to_world[1][3] - look.target.y), 0) / photos.length;
  look.height = photos.reduce((s, p) => s + p.camera_to_world[2][3] - look.target.z, 0) / photos.length;
}));

/** A camera on a sphere around the target, z up, turned by dragging `box`. */
function orbit(box: HTMLElement, yaw: number, pitch: number, scale: number, fov = 50, onDrag?: (dx: number, dy: number, x: number) => boolean, center = () => look.target, size = () => look.radius) {
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 100), at = { yaw, pitch, scale };
  camera.up.set(0, 0, 1);
  let last: [number, number] | null = null;
  box.style.cursor = 'grab'; box.style.touchAction = 'none';
  box.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); box.style.cursor = 'grabbing'; });
  box.addEventListener('pointerup', () => { last = null; box.style.cursor = 'grab'; });
  box.addEventListener('pointermove', e => {
    if (!last) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1], x = (e.clientX - box.getBoundingClientRect().left) / box.clientWidth;
    last = [e.clientX, e.clientY];
    if (onDrag?.(dx, dy, x)) return;
    at.yaw -= dx * 0.008; at.pitch = max(-0.2, min(1.4, at.pitch + dy * 0.006));
  });
  const place = () => {
    const d = size() * at.scale, t = center();
    camera.position.set(t.x + d * cos(at.pitch) * cos(at.yaw), t.y + d * cos(at.pitch) * sin(at.yaw), t.z + d * sin(at.pitch));
    camera.lookAt(t);
  };
  return { camera, at, place };
}

/** Sizes the renderer to `box`, clears it and gives the overlay to label on, or null while the box is hidden. */
function begin(box: HTMLElement, overlay: string) {
  const r = renderer();
  if (r.domElement.parentElement !== box) box.prepend(r.domElement);
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return null;
  const pr = r.getPixelRatio();
  if (r.domElement.width !== Math.round(w * pr) || r.domElement.height !== Math.round(h * pr)) r.setSize(w, h, false);
  r.setScissorTest(false); r.setClearColor(0x000000, 0); r.clear();
  return { r, w, h, vh: h - TOP - BOTTOM, g: canvas(overlay).g };
}

/** Renders `scene` from `camera` into the strip from `x` to `x + vw` between the title and the key, sorting `mesh` for it first. */
function shot(r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, x: number, vw: number, vh: number, mesh?: Mesh) {
  camera.aspect = vw / vh; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  r.setViewport(x, BOTTOM, vw, vh); r.setScissor(x, BOTTOM, vw, vh); r.setScissorTest(true);
  if (mesh) {
    scene.children.filter(o => o.userData.splats && o !== mesh.mesh).forEach(o => scene.remove(o));
    scene.add(mesh.mesh); mesh.sort(camera, r, vh * r.getPixelRatio());
  }
  r.render(scene, camera);
}

/** The pyramid of each photo's camera, `depth` deep, as lines. */
function frusta(list: Photo[], depth: number, color: string, opacity: number) {
  const pts: number[] = [];
  for (const p of list) {
    const m = p.camera_to_world, o = [m[0][3], m[1][3], m[2][3]];
    const corner = (u: number, v: number) => { const d = [(u - p.cx) / p.fx * depth, (v - p.cy) / p.fy * depth, depth]; return [0, 1, 2].map(i => o[i] + m[i][0] * d[0] + m[i][1] * d[1] + m[i][2] * d[2]); };
    const c = [corner(0, 0), corner(p.width, 0), corner(p.width, p.height), corner(0, p.height)];
    c.forEach((q, i) => pts.push(...o, ...q, ...q, ...c[(i + 1) % 4]));
  }
  return new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
}

const keys = (g: CanvasRenderingContext2D, w: number, h: number, text: string, hint = '↻ drag to turn') => {
  label(g, hint, [w - 12, h - 13], GREY, 'right');
  const room = w - 40 - g.measureText(hint).width;
  g.font = '700 9px sans-serif';
  // Too long beside the hint even at the smallest font: one line above it.
  if (g.measureText(text).width > room) label(g, text, [12, h - 31], GREY, 'left', w - 24); else label(g, text, [12, h - 13], GREY, 'left', room);
};
const loading = (g: CanvasRenderingContext2D, w: number, h: number) => label(g, 'Loading the trained Gaussians…', [w / 2, h / 2], GREY);
const fmt = (n: number) => n.toLocaleString('en-US');

/** Section 1: the photo Cameras and a new one beside the view from the new one, which is moved by dragging the right half. */
export function taskFigure() {
  const box = $('taskFig'), get = ready(['scene']), scene = new THREE.Scene(), viewScene = new THREE.Scene();
  const over = orbit(box, -2.2, 0.75, 2.4, 45, (dx, dy, x) => {
    if (x < 0.5) return false;
    cam.yaw -= dx * 0.006; cam.pitch = max(0.05, min(1.2, cam.pitch + dy * 0.004));
    return true;
  });
  const cam = { yaw: 0.4, pitch: 0.55, scale: 0.7 }, eye = new THREE.PerspectiveCamera(50, 1, 0.01, 100);
  eye.up.set(0, 0, 1);
  let built = false, mine: THREE.LineSegments | null = null;
  return () => {
    const f = begin(box, 'taskOv'), meshes = get();
    if (!f) return;
    const { r, w, h, vh, g } = f, half = w / 2;
    if (!meshes || !photos.length) return loading(g, w, h);
    if (!built) { built = true; scene.add(frusta(photos.filter(p => p.split === 'train'), look.radius * 0.12, WHITE, 0.45)); }
    const d = look.radius * cam.scale, t = look.target;
    eye.position.set(t.x + d * cos(cam.pitch) * cos(cam.yaw), t.y + d * cos(cam.pitch) * sin(cam.yaw), t.z + d * sin(cam.pitch));
    eye.lookAt(t); eye.updateMatrixWorld();
    if (mine) scene.remove(mine);
    const m = eye.matrixWorld.elements, fake: Photo = { image_name: '', split: '', fx: 1, fy: 1, cx: 0.75, cy: 0.5, width: 1.5, height: 1, camera_to_world: [[m[0], -m[4], -m[8], m[12]], [m[1], -m[5], -m[9], m[13]], [m[2], -m[6], -m[10], m[14]], [0, 0, 0, 1]] };
    mine = frusta([fake], look.radius * 0.3, GREEN, 1); scene.add(mine);
    over.place();
    shot(r, scene, over.camera, 0, half - 4, vh, meshes[0]);
    shot(r, viewScene, eye, half + 4, half - 4, vh, meshes[0]);
    label(g, `${photos.filter(p => p.split === 'train').length} training photos (of ${photos.length}), a new Camera`, [half / 2, 18], WHITE, 'center', half - 12);
    label(g, 'What the new Camera sees', [half * 1.5, 18], GREEN, 'center', half - 12);
    label(g, 'white: photo Cameras · green: the new one', [12, h - 13], GREY, 'left', half - 20);
    label(g, '↔ drag: move the new Camera', [w - 12, h - 13], GREEN, 'right', half - 20);
  };
}

/** The Gaussians of `s` whose centres lie in the cube of side `side` around the target. */
function inside(s: Splats, side: number): Splats {
  const t = look.target, keep: number[] = [];
  for (let i = 0; i < s.n; i++) if ([0, 1, 2].every(k => Math.abs(s.pos[3 * i + k] - t.getComponent(k)) < side / 2)) keep.push(i);
  const pick = <T extends Float32Array | Uint8Array | Uint16Array>(a: T, d: number) => { const o = new (a.constructor as new (n: number) => T)(d * keep.length); keep.forEach((i, j) => o.set(a.subarray(d * i, d * i + d), d * j)); return o; };
  return { n: keep.length, pos: pick(s.pos, 3), scale: pick(s.scale, 3), rot: pick(s.rot, 4), rgba: pick(s.rgba, 4), rest: s.rest && pick(s.rest, 45) };
}

const SHAPES = [
  { button: 'gRound', name: 'Round: the same width along every axis', scale: [0.5, 0.5, 0.5], turn: [0, 0, 0] },
  { button: 'gLong', name: 'Stretched: a different width along each axis', scale: [0.9, 0.35, 0.12], turn: [0, 0, 0] },
  { button: 'gTurned', name: 'Stretched and turned', scale: [0.9, 0.35, 0.12], turn: [0.5, -0.4, 0.7] },
];
/** Section 5: one 3D Gaussian, with its 1σ ellipsoid, its mean, the bell curve along its longest axis and its Σ, in three shapes. */
export function blobFigure() {
  const box = $('blobFig'), origin = new THREE.Vector3(), view = orbit(box, -0.9, 0.35, 5.2, 40, undefined, () => origin, () => 1);
  const items = SHAPES.map(shape => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(shape.turn as [number, number, number])));
    const s: Splats = { n: 1, pos: new Float32Array(3), scale: new Float32Array(shape.scale), rot: new Float32Array([q.w, q.x, q.y, q.z]), rgba: new Uint8Array([236, 140, 40, 235]), rest: null };
    const scene = new THREE.Scene(), mesh = splatMesh(s);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.18, depthTest: false }));
    shell.scale.set(shape.scale[0], shape.scale[1], shape.scale[2]); shell.quaternion.copy(q);
    const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(q), sx = shape.scale[0];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([axis.clone().multiplyScalar(-2 * sx), axis.clone().multiplyScalar(2 * sx)]), new THREE.LineDashedMaterial({ color: 0x888888, dashSize: 0.06, gapSize: 0.05, depthTest: false, transparent: true }));
    line.computeLineDistances();
    for (const o of [shell, line]) o.renderOrder = 10;
    scene.add(shell, line);
    return { shape, scene, mesh: { ...mesh, data: s } as Mesh, cov: covariance(s, 0), axis, sx };
  });
  let at = 0;
  const pick = (k: number) => { at = k; SHAPES.forEach((sh, i) => $(sh.button).setAttribute('aria-pressed', String(i === k))); };
  SHAPES.forEach((sh, i) => { $(sh.button).onclick = () => pick(i); });
  pick(0);
  const screen = (p: THREE.Vector3, w: number, vh: number): [number, number] => { const v = p.clone().project(view.camera); return [(v.x / 2 + 0.5) * w, TOP + (0.5 - v.y / 2) * vh]; };
  return () => {
    const f = begin(box, 'blobOv');
    if (!f) return;
    const { r, w, h, vh, g } = f, it = items[at], sw = min(240, w * 0.4), vw = w - sw;
    view.place();
    shot(r, it.scene, view.camera, 0, vw, vh, it.mesh);
    label(g, it.shape.name, [w / 2, 18], WHITE, 'center', w - 16);
    label(g, 'μ', screen(origin, vw, vh), WHITE);
    const x0 = vw + 14, [xx, xy, xz, yy, yz, zz] = it.cov, rows = [[xx, xy, xz], [xy, yy, yz], [xz, yz, zz]], n = (v: number) => (Math.abs(v) < 0.005 ? '0' : v.toFixed(2)).padStart(5, ' ');
    label(g, 'Its covariance', [x0, TOP + 16], WHITE, 'left');
    const lines = rows.map((row, i) => `${i ? '   ' : 'Σ ='}[${row.map(n).join(' ')} ]`);
    let px = 13;
    do g.font = `600 ${px}px ui-monospace, Menlo, monospace`; while (g.measureText(lines[0]).width > sw - 22 && --px > 8);
    g.textAlign = 'left'; g.fillStyle = GREEN;
    lines.forEach((line, i) => g.fillText(line, x0, TOP + 44 + i * (px + 5)));
    const by = TOP + 90 + min(130, vh * 0.45), bw = sw - 36, bh = min(80, vh * 0.3);
    label(g, 'G along the dashed axis', [x0, by - bh - 16], WHITE, 'left', sw - 20);
    g.strokeStyle = '#555'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, by); g.lineTo(x0 + bw, by); g.stroke();
    g.strokeStyle = '#ec8c28'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 80; i++) { const t = -2 + i / 20, x = x0 + ((t + 2) / 4) * bw, y = by - bh * Math.exp(-0.5 * (t / it.sx) ** 2); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    label(g, 'μ', [x0 + bw / 2, by + 11], GREY);
    keys(g, w, h, 'white wire: where G = e^(−1/2); opacity α = 0.92');
  };
}

/** Section 2, structured grids: the same cube of the scene as the cells of a grid, empty ones as grey dots, beside its 3D Gaussians, turned together. */
export function gridFigure() {
  const box = $('gridFig'), get = ready(['scene']), view = orbit(box, -2.2, 0.5, 1.9), grid = new THREE.Scene(), splats = new THREE.Scene();
  const N = 40;
  let cells = 0, cut: Mesh | null = null;
  return () => {
    const f = begin(box, 'gridOv'), meshes = get();
    if (!f) return;
    const { r, w, h, vh, g } = f, half = w / 2;
    if (!meshes || !photos.length) return loading(g, w, h);
    const side = 1.2 * look.radius, size = side / N, t = look.target;
    if (!cut) {
      const s = inside(meshes[0].data, side), sum = new Map<number, number[]>();
      cut = { ...splatMesh(s), data: s };
      for (let i = 0; i < s.n; i++) {
        if (s.rgba[4 * i + 3] < 128) continue;
        const c = [0, 1, 2].map(k => min(N - 1, Math.floor((s.pos[3 * i + k] - t.getComponent(k)) / size + N / 2)));
        const key = (c[2] * N + c[1]) * N + c[0], a = sum.get(key) ?? [0, 0, 0, 0];
        for (let k = 0; k < 3; k++) a[k] += s.rgba[4 * i + k];
        a[3]++; sum.set(key, a);
      }
      cells = sum.size;
      const at = (key: number) => [key % N, Math.floor(key / N) % N, Math.floor(key / N / N)].map((v, k) => t.getComponent(k) + (v - N / 2 + 0.5) * size);
      const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial(), cells), m = new THREE.Matrix4();
      let k = 0;
      for (const [key, a] of sum) {
        const [x, y, z] = at(key);
        m.makeTranslation(x, y, z);
        boxes.setMatrixAt(k, m); boxes.setColorAt(k++, new THREE.Color(a[0] / a[3] / 255, a[1] / a[3] / 255, a[2] / a[3] / 255).convertSRGBToLinear());
      }
      const empty: number[] = [];
      for (let key = 0; key < N ** 3; key++) if (!sum.has(key)) empty.push(...at(key));
      grid.add(boxes, new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(empty, 3)), new THREE.PointsMaterial({ color: 0x8a8a8a, size: 1, sizeAttenuation: false, transparent: true, opacity: 0.22 })));
      for (const scene of [grid, splats]) {
        const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(side, side, side)), new THREE.LineBasicMaterial({ color: 0x777777 }));
        frame.position.copy(t); scene.add(frame);
      }
    }
    view.place();
    shot(r, grid, view.camera, 0, half - 4, vh);
    shot(r, splats, view.camera, half + 4, half - 4, vh, cut);
    label(g, `${N}³ fixed cells: ${Math.round(100 * (1 - cells / N ** 3))}% empty (grey dots)`, [half / 2, 18], WHITE, 'center', half - 12);
    label(g, `${fmt(cut.data.n)} Gaussians, where something is`, [half * 1.5, 18], GREEN, 'center', half - 12);
    keys(g, w, h, 'The same cube of the scene on both sides; a sketch, not Plenoxels or InstantNGP');
  };
}

/** The new Camera of the troubles: off the path of the photos, looking at the target. */
function newCamera(aspect: number) {
  const eye = new THREE.PerspectiveCamera(40, aspect, 0.01, 100), d = look.radius * 0.75, t = look.target, yaw = 0.4, pitch = 0.5;
  eye.up.set(0, 0, 1);
  eye.position.set(t.x + d * cos(pitch) * cos(yaw), t.y + d * cos(pitch) * sin(yaw), t.z + d * sin(pitch));
  eye.lookAt(t); eye.updateMatrixWorld();
  return eye;
}

/** Section 2, sampling along every ray: the same new Camera drawing its image the way of NeRF, ray by ray, and the way of 3D Gaussian Splatting, each Gaussian projected once. */
export function rayFigure() {
  const box = $('rayFig'), get = ready(['scene']), view = orbit(box, 1.35, 0.5, 0.85, 50, undefined, () => (eye ? eye.position.clone().lerp(look.target, 0.5) : look.target)), left = new THREE.Scene(), right = new THREE.Scene();
  const GW = 24, GH = 16, SAMPLES = 24, NERF_S = 7, PROJ_S = 2.5, HOLD = 2;
  const pixels = new Uint8Array(4 * GW * GH), shown = new Uint8Array(4 * GW * GH);
  const texL = new THREE.DataTexture(shown, GW, GH), texR = new THREE.DataTexture(pixels, GW, GH);
  for (const t of [texL, texR]) { t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; }
  const rays = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
  const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: 4, sizeAttenuation: false }));
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x76b900, transparent: true, opacity: 0.8 }));
  let eye: THREE.PerspectiveCamera | null = null, cell: (i: number, j: number) => THREE.Vector3 = () => new THREE.Vector3(), clock = 0, projected: number[] = [];
  return (dt: number) => {
    const f = begin(box, 'rayOv'), meshes = get();
    if (!f) return;
    const { r, w, h, vh, g } = f, half = w / 2;
    if (!meshes || !photos.length) return loading(g, w, h);
    const m = meshes[0], s = m.data;
    if (!eye) {
      eye = newCamera(GW / GH);
      const target = new THREE.WebGLRenderTarget(GW * 10, GH * 10), scene = new THREE.Scene();
      scene.add(m.mesh); r.setRenderTarget(target); r.setClearColor(0x000000, 0); r.clear(); m.sort(eye, r, GH * 10, GW * 10); r.render(scene, eye);
      const big = new Uint8Array(4 * GW * GH * 100);
      r.readRenderTargetPixels(target, 0, 0, GW * 10, GH * 10, big); r.setRenderTarget(null); target.dispose();
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) for (let k = 0; k < 3; k++) {
        let sum = 0;
        for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) sum += big[4 * ((j * 10 + y) * GW * 10 + i * 10 + x) + k];
        pixels[4 * (j * GW + i) + k] = sum / 100 + 0.04 * 255 * (1 - big[4 * ((j * 10 + 5) * GW * 10 + i * 10 + 5) + 3] / 255);
      }
      for (let q = 3; q < pixels.length; q += 4) pixels[q] = 255;
      texR.needsUpdate = true;
      const dist = look.radius * 0.18, ph = 2 * dist * Math.tan((eye.fov * Math.PI) / 360), pw = ph * eye.aspect;
      cell = (i, j) => new THREE.Vector3(((i + 0.5) / GW - 0.5) * pw, ((j + 0.5) / GH - 0.5) * ph, -dist).applyMatrix4(eye!.matrixWorld);
      for (const [scene, tex] of [[left, texL], [right, texR]] as const) {
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
        plane.position.copy(cell(GW / 2 - 0.5, GH / 2 - 0.5)); plane.quaternion.copy(eye.quaternion);
        const photo: Photo = { image_name: '', split: '', fx: 1, fy: 1, cx: eye.aspect / 2, cy: 0.5, width: eye.aspect, height: 1, camera_to_world: [0, 1, 2].map(k => [eye!.matrixWorld.elements[k], -eye!.matrixWorld.elements[4 + k], -eye!.matrixWorld.elements[8 + k], eye!.matrixWorld.elements[12 + k]]).concat([[0, 0, 0, 1]]) };
        scene.add(plane, frusta([photo], dist * 1.25, GREEN, 1));
      }
      left.add(rays, dots); right.add(lines);
      for (const o of [...left.children, ...right.children]) { const mat = (o as THREE.Mesh).material as THREE.Material; o.renderOrder = 10; mat.depthTest = false; mat.transparent = true; }
      for (let k = 0; k < 400; k++) {
        const i = Math.floor((k * 7919) % s.n);
        if (s.rgba[4 * i + 3] < 200) continue;
        const p = new THREE.Vector3(s.pos[3 * i], s.pos[3 * i + 1], s.pos[3 * i + 2]), v = p.clone().project(eye);
        if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || p.distanceTo(eye.position) > look.radius * 1.6) continue;
        const q = cell((v.x / 2 + 0.5) * GW - 0.5, (v.y / 2 + 0.5) * GH - 0.5);
        projected.push(p.x, p.y, p.z, q.x, q.y, q.z);
        if (projected.length >= 6 * 60) break;
      }
    }
    clock = (clock + dt) % (NERF_S + HOLD);
    const done = min(GW * GH, Math.floor((clock / NERF_S) * GW * GH)), row = GH - 1 - Math.floor(min(done, GW * GH - 1) / GW);
    shown.fill(18);
    for (let k = 0; k < done; k++) { const j = GH - 1 - Math.floor(k / GW), i = k % GW, a = 4 * (j * GW + i); shown.set(pixels.subarray(a, a + 4), a); }
    for (let q = 3; q < shown.length; q += 4) shown[q] = 255;
    texL.needsUpdate = true;
    const seg: number[] = [], pts: number[] = [], o = eye.position;
    if (done < GW * GH) for (let i = 0; i <= done % GW; i++) {
      const dir = cell(i, row).sub(o).normalize(), far = o.clone().addScaledVector(dir, look.radius * 1.6);
      seg.push(o.x, o.y, o.z, far.x, far.y, far.z);
      for (let k = 1; k <= SAMPLES; k++) { const p = o.clone().addScaledVector(dir, (look.radius * 1.6 * k) / SAMPLES); pts.push(p.x, p.y, p.z); }
    }
    rays.geometry.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    dots.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const grow = min(1, (clock % (NERF_S + HOLD)) / PROJ_S), shownLines = projected.slice(0, 6 * Math.ceil((grow * projected.length) / 6));
    lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(shownLines, 3));
    m.mesh.visible = true;
    view.place();
    shot(r, left, view.camera, 0, half - 4, vh, m);
    shot(r, right, view.camera, half + 4, half - 4, vh, m);
    label(g, 'NeRF: samples along every pixel’s ray', [half / 2, 18], WHITE, 'center', half - 12);
    label(g, 'Gaussians: each projected once', [half * 1.5, 18], GREEN, 'center', half - 12);
    label(g, `samples queried: ${fmt(done * SAMPLES)} for ${GW} × ${GH} pixels`, [half / 2, h - 13], WHITE, 'center', half - 12);
    label(g, `Gaussians projected: ${fmt(s.n)}, once each`, [half * 1.5, h - 13], GREEN, 'center', half - 12);
  };
}

interface Parts { stems: number[][][]; vase: { center: number[]; radius: number } }
/** Section 2, geometry from MVS: points as MVS gives them, with the errors the paper names, beside the trained 3D Gaussians. */
export function mvsFigure() {
  const box = $('mvsFig'), get = ready(['scene']), left = new THREE.Scene(), right = new THREE.Scene();
  const ghost = new THREE.Vector3(), stemTop = new THREE.Vector3(), vase = new THREE.Vector3();
  let parts: Parts | null = null, built = false;
  const view = orbit(box, -1.2, 0.3, 0.95, 45, undefined, () => vase);
  return () => {
    const f = begin(box, 'mvsOv'), meshes = get();
    if (!f) return;
    if (!parts) { fetch(link('/3dgs/parts.json')).then(r => r.json()).then(p => { parts = p; }); parts = { stems: [], vase: { center: [0, 0, 0], radius: 0 } }; }
    const { r, w, h, vh, g } = f, half = w / 2;
    if (!meshes || !photos.length || !parts.stems.length) return loading(g, w, h);
    const s = meshes[0].data;
    if (!built) {
      built = true;
      const k = new THREE.Vector3().setFromMatrixScale(toWorld).x, at = (p: number[]) => new THREE.Vector3(...(p as [number, number, number])).applyMatrix4(toWorld);
      const stems = parts.stems.map(([a, b]) => [at(a), at(b)]), seg = new THREE.Line3(), near = new THREE.Vector3();
      vase.copy(at(parts.vase.center));
      stemTop.copy(stems[2][0]).lerp(stems[2][1], 0.7);
      view.place();
      const out = view.camera.position.clone().sub(vase).setZ(0).normalize().applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.9);
      ghost.copy(vase).addScaledVector(out, (parts.vase.radius + 0.07) * k);
      const pos: number[] = [], col: number[] = [];
      for (let i = 0; i < s.n; i++) {
        if (s.rgba[4 * i + 3] < 150) continue;
        const p = new THREE.Vector3(s.pos[3 * i], s.pos[3 * i + 1], s.pos[3 * i + 2]);
        if (stems.some(([a, b]) => { seg.set(a, b); seg.closestPointToPoint(p, true, near); return near.distanceTo(p) < 0.075 * k; })) continue;
        pos.push(p.x, p.y, p.z); col.push(...[0, 1, 2].map(c => (s.rgba[4 * i + c] / 255) ** 2.2));
      }
      for (let i = 0; i < 400; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.08 * k);
        pos.push(ghost.x + d.x, ghost.y + d.y, ghost.z + d.z); col.push(0.05, 0.12, 0.4);
      }
      left.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3)), new THREE.PointsMaterial({ size: 2.5, sizeAttenuation: false, vertexColors: true })));
    }
    view.place();
    shot(r, left, view.camera, 0, half - 4, vh);
    shot(r, right, view.camera, half + 4, half - 4, vh, meshes[0]);
    const screen = (p: THREE.Vector3): [number, number] => { const v = p.clone().project(view.camera); return [(v.x / 2 + 0.5) * (half - 4), TOP + (0.5 - v.y / 2) * vh]; };
    label(g, 'Points from MVS', [half / 2, 18], WHITE, 'center', half - 12);
    label(g, '3D Gaussians from SfM Points', [half * 1.5, 18], GREEN, 'center', half - 12);
    const [sx, sy] = screen(stemTop), [gx, gy] = screen(ghost);
    label(g, 'thin stems missing', [min(half - 70, max(70, sx)), max(TOP + 14, sy)], ORANGE, 'center', half * 0.45);
    label(g, 'points that are not there', [gx, gy - 26], ORANGE, 'center', half * 0.45);
    g.strokeStyle = ORANGE; g.lineWidth = 2; g.beginPath(); g.arc(gx, gy, 18, 0, 2 * Math.PI); g.stroke();
    keys(g, w, h, 'Left: drawn with the errors the paper names for MVS, not from a real MVS run');
  };
}

/** Section 4: the SfM Points as dots, with the Camera of every photo. */
export function sfmFigure() {
  const box = $('sfmFig'), get = ready(['scene-0']), view = orbit(box, -2.2, 0.75, 2.2), scene = new THREE.Scene();
  let built = false;
  return () => {
    const f = begin(box, 'sfmOv'), meshes = get();
    if (!f) return;
    const { r, w, h, vh, g } = f;
    if (!meshes || !photos.length) return loading(g, w, h);
    const s = meshes[0].data;
    if (!built) {
      built = true;
      const color = new Float32Array(3 * s.n);
      for (let i = 0; i < s.n; i++) for (let k = 0; k < 3; k++) color[3 * i + k] = (s.rgba[4 * i + k] / 255) ** 2.2;
      const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(s.pos, 3)).setAttribute('color', new THREE.BufferAttribute(color, 3));
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true })));
      scene.add(frusta(photos, look.radius * 0.12, WHITE, 0.6));
    }
    view.place();
    shot(r, scene, view.camera, 0, w, vh);
    label(g, `${fmt(s.n)} of the ${fmt(TOTAL[0])} SfM Points, those near the table, and the Cameras`, [w / 2, 18], WHITE, 'center', w - 16);
    keys(g, w, h, 'dots: SfM Points, in the colour of the photos · white: Cameras');
  };
}

/** Section 5: the Gaussians as solid ellipsoids at one standard deviation, at the initialization or after training. */
export function gaussFigure() {
  const box = $('gaussFig'), get = ready(['scene-0', 'scene']), view = orbit(box, -2.2, 0.5, 0.75), scene = new THREE.Scene();
  let trained = false;
  const pick = (on: boolean) => { trained = on; $('gTrained').setAttribute('aria-pressed', String(on)); $('gInit').setAttribute('aria-pressed', String(!on)); };
  $('gInit').onclick = () => pick(false); $('gTrained').onclick = () => pick(true); pick(false);
  return () => {
    const f = begin(box, 'gaussOv'), meshes = get();
    if (!f) return;
    const { r, w, h, vh, g } = f;
    if (!meshes || !photos.length) return loading(g, w, h);
    const m = meshes[trained ? 1 : 0];
    m.look({ bands: 1, shrink: 1, solid: true });
    view.place();
    shot(r, scene, view.camera, 0, w, vh, m);
    m.look({ bands: 4, shrink: 1, solid: false });
    label(g, trained ? 'After training: each Gaussian stretched and turned to fit what it draws' : 'Initialization: a sphere on every SfM point', [w / 2, 18], trained ? GREEN : WHITE, 'center', w - 16);
    keys(g, w, h, 'each 3D Gaussian drawn as a solid ellipsoid, one standard deviation wide');
  };
}

/** Section 5, the colour: the same Gaussians with band 0 of the spherical harmonics only, and with all 4 bands, turned together. */
export function shFigure() {
  const box = $('shFig'), get = ready(['scene']), view = orbit(box, -2.0, 0.35, 0.9), a = new THREE.Scene(), b = new THREE.Scene();
  return () => {
    const f = begin(box, 'shOv'), meshes = get();
    if (!f) return;
    const { r, w, h, vh, g } = f, half = w / 2, m = meshes?.[0];
    if (!m || !photos.length) return loading(g, w, h);
    view.place();
    m.look({ bands: 1, shrink: 1, solid: false });
    shot(r, a, view.camera, 0, half - 4, vh, m);
    m.look({ bands: 4, shrink: 1, solid: false });
    shot(r, b, view.camera, half + 4, half - 4, vh, m);
    label(g, 'Band 0: one colour from every side', [half / 2, 18], WHITE, 'center', half - 12);
    label(g, 'All 4 bands: colour by direction', [half * 1.5, 18], GREEN, 'center', half - 12);
    keys(g, w, h, 'Turn slowly: only the Gaussians on the right change colour with direction');
  };
}

const MOMENTS = [0, 500, 2000, 7000, 30000];
// Gaussians in the whole run at each moment, from gsplat's stats; the page loads only those near the table.
const TOTAL = [15827, 15827, 183010, 295912, 347393];
/** A camera that sees what `p`'s photo saw: OpenCV's y down and z forward become three.js's y up and z back. */
function photoCamera(p: Photo) {
  const c = new THREE.PerspectiveCamera(2 * Math.atan(p.height / 2 / p.fy) * 180 / Math.PI, p.width / p.height, 0.01, 100);
  new THREE.Matrix4().fromArray(p.camera_to_world.flat()).transpose().multiply(new THREE.Matrix4().makeScale(1, -1, -1)).decompose(c.position, c.quaternion, c.scale);
  c.updateMatrixWorld();
  return c;
}

/** The SSIM of each pixel, from 11 × 11 Gaussian windows of σ 1.5 as gsplat's fused_ssim, averaged over the three channels. */
function ssimMap(a: Float32Array, b: Float32Array, w: number, h: number) {
  const k = Array.from({ length: 11 }, (_, i) => Math.exp(-((i - 5) ** 2) / 4.5)), ks = k.reduce((x, y) => x + y);
  const blur = (f: Float32Array) => {
    const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = 0; i < 11; i++) s += k[i] * f[y * w + min(w - 1, max(0, x + i - 5))]; t[y * w + x] = s / ks; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = 0; i < 11; i++) s += k[i] * t[min(h - 1, max(0, y + i - 5)) * w + x]; o[y * w + x] = s / ks; }
    return o;
  };
  const out = new Float32Array(w * h), C1 = 0.01 ** 2, C2 = 0.03 ** 2;
  for (let c = 0; c < 3; c++) {
    const x = new Float32Array(w * h), y = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) { x[i] = a[3 * i + c]; y[i] = b[3 * i + c]; }
    const mx = blur(x), my = blur(y), xx = blur(x.map(v => v * v)), yy = blur(y.map(v => v * v)), xy = blur(x.map((v, i) => v * y[i]));
    for (let i = 0; i < w * h; i++) {
      const vx = xx[i] - mx[i] ** 2, vy = yy[i] - my[i] ** 2, cxy = xy[i] - mx[i] * my[i];
      out[i] += ((2 * mx[i] * my[i] + C1) * (2 * cxy + C2)) / ((mx[i] ** 2 + my[i] ** 2 + C1) * (vx + vy + C2)) / 3;
    }
  }
  return out;
}

const LOSS_AT = [500, 30000];
/** Section 8: a training photo, the Image of the Gaussians from its Camera, and how far apart they are, pixel by pixel, in each term of the loss. */
export function lossFigure() {
  const get = ready(['scene-500', 'scene']), shots: Photo[] = [], pics = new Map<string, HTMLImageElement>(), done = new Map<string, { tiles: ImageBitmap[]; l1: number; dssim: number }>();
  let at = 1, which = 0, busy = false;
  fetch(link('/3dgs/photos.json')).then(r => r.json()).then(d => shots.push(...d.photos));
  const pick = (k: number) => { at = k; LOSS_AT.forEach((_, i) => $(`loss${i}`).setAttribute('aria-pressed', String(i === k))); };
  LOSS_AT.forEach((_, i) => $(`loss${i}`).addEventListener('click', () => pick(i)));
  $('lossNext').addEventListener('click', () => { if (shots.length) which = (which + 1) % shots.length; });
  pick(at);
  const photo = (p: Photo) => {
    if (!pics.has(p.image_name)) { const im = new Image(); im.src = link(`/3dgs/photos/${p.image_name.replace('.png', '.jpg')}`); pics.set(p.image_name, im); }
    const im = pics.get(p.image_name)!;
    return im.complete && im.naturalWidth ? im : null;
  };
  const draw = (m: Mesh, p: Photo) => {
    const { width: w, height: h } = p, r = renderer(), target = new THREE.WebGLRenderTarget(w, h), scene = new THREE.Scene(), eye = photoCamera(p);
    scene.add(m.mesh); r.setScissorTest(false); r.setRenderTarget(target); r.setViewport(0, 0, w, h); r.setClearColor(0x000000, 0); r.clear(); m.sort(eye, r, h, w); r.render(scene, eye);
    const out = new Uint8Array(4 * w * h);
    r.readRenderTargetPixels(target, 0, 0, w, h, out); r.setRenderTarget(null); target.dispose(); scene.remove(m.mesh);
    return out;
  };
  /** Compares only where the final Gaussians cover the photo, so that both iterations are measured on the same pixels. */
  const measure = async (m: Mesh, last: Mesh, p: Photo, im: HTMLImageElement) => {
    const { width: w, height: h } = p, drawn = draw(m, p), cover = draw(last, p);
    const c = new OffscreenCanvas(w, h).getContext('2d')!;
    c.drawImage(im, 0, 0, w, h);
    const shot = c.getImageData(0, 0, w, h).data, a = new Float32Array(3 * w * h), b = new Float32Array(3 * w * h), inside = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, j = (h - 1 - y) * w + x;
      inside[i] = cover[4 * j + 3] > 240 ? 1 : 0;
      for (let k = 0; k < 3; k++) { a[3 * i + k] = shot[4 * i + k] / 255; b[3 * i + k] = drawn[4 * j + k] / 255; }
    }
    const edge = inside.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!edge[y * w + x]) for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h) inside[Y * w + X] = 0; }
    const ssim = ssimMap(a, b, w, h), images = [0, 1, 2, 3].map(() => new ImageData(w, h));
    let l1 = 0, dssim = 0, n = 0;
    for (let i = 0; i < w * h; i++) {
      const e = (Math.abs(a[3 * i] - b[3 * i]) + Math.abs(a[3 * i + 1] - b[3 * i + 1]) + Math.abs(a[3 * i + 2] - b[3 * i + 2])) / 3, d = 1 - ssim[i];
      if (inside[i]) { l1 += e; dssim += d; n++; }
      for (let k = 0; k < 3; k++) { images[0].data[4 * i + k] = a[3 * i + k] * 255; images[1].data[4 * i + k] = b[3 * i + k] * 255; }
      const heat = (v: number, t: ImageData) => { const q = min(1, v); [224, 102, 47].forEach((c, k) => { t.data[4 * i + k] = inside[i] ? c * q : 40; }); };
      heat(e * 4, images[2]); heat(d * 1.5, images[3]);
      images.forEach(t => { t.data[4 * i + 3] = 255; });
    }
    return { tiles: await Promise.all(images.map(t => createImageBitmap(t))), l1: l1 / n, dssim: dssim / n };
  };
  return () => {
    const { g, w, h } = canvas('lossFig'), meshes = get(), p = shots[which], im = p && photo(p);
    if (!meshes || !p || !im) return loading(g, w, h);
    const key = `${p.image_name}@${at}`, got = done.get(key);
    if (!got) {
      if (!busy) { busy = true; measure(meshes[at], meshes[1], p, im).then(v => { done.set(key, v); busy = false; }); }
      return loading(g, w, h);
    }
    const gap = 10, iw = min((w - gap) / 2, ((h - 2 * 40) / 2) * (p.width / p.height)), ih = iw * p.height / p.width, x0 = (w - 2 * iw - gap) / 2;
    const tiles: [string, string, string][] = [
      [`The photo ${p.image_name.replace('.png', '')}`, WHITE, ''],
      [`The Image from its Camera, iteration ${LOSS_AT[at].toLocaleString('en')}`, GREEN, ''],
      ['|photo − Image|: the L1 term', ORANGE, `mean ${got.l1.toFixed(3)}`],
      ['1 − SSIM: the D-SSIM term', ORANGE, `mean ${got.dssim.toFixed(3)}`],
    ];
    tiles.forEach(([title, color, value], k) => {
      const x = x0 + (k % 2) * (iw + gap), y = 20 + (k >> 1) * (ih + 40);
      label(g, title, [x + iw / 2, y - 8], color, 'center', iw);
      g.drawImage(got.tiles[k], x, y, iw, ih);
      if (value) label(g, value, [x + iw / 2, y + ih + 13], ORANGE, 'center', iw);
    });
    $('lossNow').textContent = t(`L = 0.8 × ${got.l1.toFixed(3)} + 0.2 × ${got.dssim.toFixed(3)} = ${(0.8 * got.l1 + 0.2 * got.dssim).toFixed(3)}. The brighter the orange, the more that pixel differs from the photo. The two maps use different scales. Measured here, with the Gaussians this page keeps and a JPEG of the photo, so not the loss of training. Grey: outside the part of the scene we kept, not counted.`);
  };
}

/** Section 10: the scene at five moments of our training run. */
export function runFigure() {
  const box = $('runFig'), view = orbit(box, -2.2, 0.45, 1.3), scene = new THREE.Scene();
  let at = 4;
  const name = (k: number) => (MOMENTS[k] === 30000 ? 'scene' : `scene-${MOMENTS[k]}`);
  const pick = (k: number) => { at = k; MOMENTS.forEach((_, i) => $(`run${i}`).setAttribute('aria-pressed', String(i === k))); loadScene(name(k)); };
  MOMENTS.forEach((_, i) => { $(`run${i}`).onclick = () => pick(i); });
  pick(4);
  const shown: (Mesh | null)[] = MOMENTS.map(() => null);
  return () => {
    const f = begin(box, 'runOv');
    if (!f) return;
    cameras();
    const { r, w, h, vh, g } = f, k = at;
    loadScene(name(k)).then(m => { shown[k] = m; }, () => {});
    const m = shown[k];
    if (!m || !photos.length) return loading(g, w, h);
    view.place();
    shot(r, scene, view.camera, 0, w, vh, m);
    label(g, `${MOMENTS[k] ? `After ${fmt(MOMENTS[k])} iterations` : 'Initialization'}: ${fmt(TOTAL[k])} Gaussians, ${fmt(m.data.n)} of them near the table`, [w / 2, 18], k === 4 ? GREEN : WHITE, 'center', w - 16);
    keys(g, w, h, 'our run, drawn by this page’s renderer; before 30,000 with band 0 only, to keep the page small');
  };
}

