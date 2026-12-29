/** The figures of the 3DGS overview drawn from our trained scene, with one WebGL renderer moved into whichever panel is shown. */
import * as THREE from 'three';
import { canvas } from '../../lib/canvas';
import { GREEN, GREY, WHITE } from '../../lib/colors';
import { $ } from '../../lib/dom';
import { label } from '../../lib/figure';
import { ERROR, GAUSS } from './colors';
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

/** Renders `scene` from `camera` into the strip from `x` to `x + vw`, `y` up from the bottom (by default between the title and the key), sorting `mesh` for it first. */
function shot(r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, x: number, vw: number, vh: number, mesh?: Mesh, y = BOTTOM) {
  camera.aspect = vw / vh; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  r.setViewport(x, y, vw, vh); r.setScissor(x, y, vw, vh); r.setScissorTest(true);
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

/** The drag hint in the corner; what the colours mean is a `p.key` under the figure, where it can wrap instead of shrinking. */
const keys = (g: CanvasRenderingContext2D, w: number, h: number, hint = '↻ drag to turn') => label(g, hint, [w - 12, h - 13], GREY, 'right', w - 24);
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
    label(g, `${photos.filter(p => p.split === 'train').length} photos, a new Camera`, [half / 2, 18], WHITE, 'center', half - 12);
    label(g, 'The new Camera’s view', [half * 1.5, 18], GREEN, 'center', half - 12);
    label(g, '↔ drag: move the new Camera, left half: turn', [w - 12, h - 13], GREEN, 'right', w - 24);
  };
}

/** The Gaussians of `s` whose centres lie in the cube of side `side` around the target. */
const line = (g: CanvasRenderingContext2D, pts: [number, number][], color: string) => { g.strokeStyle = color; g.lineWidth = 2; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); };
type V3 = THREE.Vector3;
/** The radiance field of the trained scene, queried as section 1 describes it: density as the opacity of the Gaussians summed at a point, and colour as the scene rendered from a direction. */
function fieldOf(s: Splats) {
  const inv = new Float32Array(6 * s.n), reach = new Float32Array(s.n);
  for (let i = 0; i < s.n; i++) {
    const [a, b, c, d, e, f] = covariance(s, i), A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, det = a * A + b * B + c * C;
    inv.set([A / det, B / det, C / det, (a * f - c * c) / det, (b * c - a * e) / det, (a * d - b * b) / det], 6 * i);
    reach[i] = 3 * max(s.scale[3 * i], s.scale[3 * i + 1], s.scale[3 * i + 2]);
  }
  const quad = (i: number, x: number, y: number, z: number) => { const m = inv.subarray(6 * i, 6 * i + 6); return m[0] * x * x + 2 * m[1] * x * y + 2 * m[2] * x * z + m[3] * y * y + 2 * m[4] * y * z + m[5] * z * z; };
  const opacity = (i: number) => s.rgba[4 * i + 3] / 255;
  const density = (p: V3) => {
    let sum = 0;
    for (let i = 0; i < s.n; i++) {
      const x = p.x - s.pos[3 * i], y = p.y - s.pos[3 * i + 1], z = p.z - s.pos[3 * i + 2];
      if (x * x + y * y + z * z < reach[i] * reach[i]) sum += opacity(i) * Math.exp(-0.5 * quad(i, x, y, z));
    }
    return sum;
  };
  /** Along the ray o + t d up to `far`: the density at `n` samples, and each Gaussian it passes, front to back, blended as the rasterizer would. */
  const along = (o: V3, d: V3, far: number, n: number) => {
    const near: number[] = [];
    for (let i = 0; i < s.n; i++) {
      const qx = s.pos[3 * i] - o.x, qy = s.pos[3 * i + 1] - o.y, qz = s.pos[3 * i + 2] - o.z, t = qx * d.x + qy * d.y + qz * d.z;
      if (t > 0 && t < far && qx * qx + qy * qy + qz * qz - t * t < reach[i] * reach[i]) near.push(i);
    }
    const dens = Array.from({ length: n }, (_, k) => {
      const t = (far * (k + 0.5)) / n;
      let sum = 0;
      for (const i of near) sum += opacity(i) * Math.exp(-0.5 * quad(i, o.x + t * d.x - s.pos[3 * i], o.y + t * d.y - s.pos[3 * i + 1], o.z + t * d.z - s.pos[3 * i + 2]));
      return sum;
    });
    const hits = near.map(i => {
      const m = inv.subarray(6 * i, 6 * i + 6), qx = s.pos[3 * i] - o.x, qy = s.pos[3 * i + 1] - o.y, qz = s.pos[3 * i + 2] - o.z;
      const Ad = [m[0] * d.x + m[1] * d.y + m[2] * d.z, m[1] * d.x + m[3] * d.y + m[4] * d.z, m[2] * d.x + m[4] * d.y + m[5] * d.z];
      const t = (Ad[0] * qx + Ad[1] * qy + Ad[2] * qz) / (Ad[0] * d.x + Ad[1] * d.y + Ad[2] * d.z);
      return { i, t, a: min(0.99, opacity(i) * Math.exp(-0.5 * quad(i, o.x + t * d.x - s.pos[3 * i], o.y + t * d.y - s.pos[3 * i + 1], o.z + t * d.z - s.pos[3 * i + 2]))) };
    }).filter(h => h.a > 1 / 255).sort((x, y) => x.t - y.t);
    let T = 1;
    const light: [number, number][] = [[0, 1]], rgb = [0, 0, 0];
    for (const h of hits) {
      for (let c = 0; c < 3; c++) rgb[c] += T * h.a * (s.rgba[4 * h.i + c] / 255);
      T *= 1 - h.a; light.push([h.t, T]);
    }
    return { dens, light, rgb };
  };
  return { density, along };
}

/** Section 1, played in two parts: a probe walks the ray of one pixel and reads the density, then the pixel adds the colours up along its ray and the whole image appears. */
export function fieldFigure() {
  const box = $('fieldFig'), get = ready(['scene']), scene = new THREE.Scene();
  let built = false, parts: Parts | null = null, asked = false, time = 0;
  const mid = new THREE.Vector3(), span = { r: 1 };
  const view = orbit(box, 0, 0.25, 1.15, 45, undefined, () => mid, () => span.r);
  let eye: THREE.PerspectiveCamera, onVase = new THREE.Vector3(), cells: V3[] = [], ray: ReturnType<ReturnType<typeof fieldOf>['along']> | null = null, far = 1, hit = 1, stop = 1;
  const css = (c: number[]) => `rgb(${c.map(v => Math.round(255 * v)).join(',')})`;
  // Seconds at which each part ends; the last one holds before the loop starts again.
  const WALK = 3.5, RAY = 9, FILL = 15, END = 17;
  const COLS = 16, ROWS = 10;
  const ease = (a: number) => a * a * (3 - 2 * a), clamp = (a: number) => min(1, Math.max(0, a));
  // A step button plays its part once and holds the last frame; "Play all" loops the three.
  const SPANS: [number, number][] = [[0, WALK], [WALK, END], [0, END]], BUTTONS = ['fStep1', 'fStep2', 'fAll'];
  let chosen = 2;
  BUTTONS.forEach((id, n) => { $(id).onclick = () => { chosen = n; time = SPANS[n][0]; BUTTONS.forEach((b, k) => $(b).setAttribute('aria-pressed', String(k === n))); }; });
  return (dt: number) => {
    const f = begin(box, 'fieldOv'), meshes = get();
    if (!f) return;
    if (!asked) { asked = true; fetch(link('/3dgs/parts.json')).then(r => r.json()).then(p => { parts = p; }); }
    const { r, w, h, g } = f, m = meshes?.[0];
    if (!m || !photos.length || !parts) return loading(g, w, h);
    if (!built) {
      built = true;
      const at = (p: number[]) => new THREE.Vector3(...(p as [number, number, number])).applyMatrix4(toWorld);
      eye = newCamera(1.5);
      const vase = at(parts.vase.center), o = eye.position;
      const field = fieldOf(m.data), d = vase.clone().sub(o).normalize();
      far = vase.distanceTo(o) * 1.9;
      ray = field.along(o, d, far, 240);
      stop = ray.light.find(([, T]) => T < 0.02)?.[0] ?? far;
      // The densest point before the light is gone, found along the ray: the parts' radii are only rough.
      const densest = (r: ReturnType<typeof field.along>) => {
        const gone = r.light.find(([, T]) => T < 0.02)?.[0] ?? far;
        let best = 0;
        r.dens.forEach((v, i) => { if ((far * (i + 0.5)) / r.dens.length < gone && v > r.dens[best]) best = i; });
        return (far * (best + 0.5)) / r.dens.length;
      };
      hit = densest(ray);
      onVase = o.clone().addScaledVector(d, hit);
      // Where the ray of each cell of the image stops: few samples suffice, only the blended hits are used.
      cells = Array.from({ length: COLS * ROWS }, (_, k) => {
        const dir = new THREE.Vector3((((k % COLS) + 0.5) / COLS) * 2 - 1, 1 - ((Math.floor(k / COLS) + 0.5) / ROWS) * 2, 0.5).unproject(eye).sub(o).normalize();
        const q = field.along(o, dir, far * 1.5, 4), end = q.light.find(([, T]) => T < 0.02)?.[0] ?? far * 1.5;
        return o.clone().addScaledVector(dir, end);
      });
      mid.copy(o).lerp(vase, 0.5).setZ(vase.z); span.r = hit;
      view.at.yaw = Math.atan2(d.y, d.x) - Math.PI / 2;
      const e = eye.matrixWorld.elements, fake: Photo = { image_name: '', split: '', fx: 1, fy: 1, cx: 0.75, cy: 0.5, width: 1.5, height: 1, camera_to_world: [[e[0], -e[4], -e[8], e[12]], [e[1], -e[5], -e[9], e[13]], [e[2], -e[6], -e[10], e[14]], [0, 0, 0, 1]] };
      scene.add(frusta([fake], hit * 0.18, GREEN, 1));
    }
    if (!ray) return;
    time = chosen === 2 ? (time + dt) % END : min(SPANS[chosen][1] - 0.01, time + dt);
    m.look({ bands: 4, shrink: 1, solid: false });
    view.place();
    const mh = (h - TOP - BOTTOM) * 0.6;
    shot(r, scene, view.camera, 0, w, mh, m, h - TOP - mh);
    const screen = (p: V3): [number, number] => { const v = p.clone().project(view.camera); return [((v.x + 1) / 2) * w, TOP + ((1 - v.y) / 2) * mh]; };
    // Rays are drawn only inside the view of the scene, not across the plot or the image below it.
    const inScene = (draw: () => void) => { g.save(); g.beginPath(); g.rect(0, TOP, w, mh); g.clip(); draw(); g.restore(); };
    const o = screen(eye.position), dirW = onVase.clone().sub(eye.position).normalize(), on = (t: number) => screen(eye.position.clone().addScaledVector(dirW, t));
    label(g, 'new Camera', [8, o[1] + 52], GREEN, 'left');
    const part = time < WALK ? 0 : 1;
    label(g, ['1 · The density along the line of sight', '2 · One pixel, along its ray'][part], [w / 2, 18], WHITE, 'center', w - 16);
    const y0 = TOP + mh + 14, L = 16, R = w - 16, B = h - BOTTOM - 24, H = B - y0 - 30, X = (t: number) => L + ((R - L) * t) / far, peak = max(...ray.dens);
    const curve = (upto: number) => line(g, ray!.dens.slice(0, Math.max(1, Math.round((upto / far) * ray!.dens.length))).map((v, k) => [X((far * (k + 0.5)) / ray!.dens.length), B - (H * v) / peak] as [number, number]), WHITE);
    const axis = () => { g.strokeStyle = GREY; g.lineWidth = 1; g.beginPath(); g.moveTo(L, B); g.lineTo(R, B); g.stroke(); label(g, 'distance →', [L, B + 14], GREY, 'left'); };
    const ring = (p: [number, number]) => { g.strokeStyle = WHITE; g.lineWidth = 2.5; g.beginPath(); g.arc(...p, 7, 0, 7); g.stroke(); };
    if (part === 0) {
      // The probe walks the ray; the density there is read off the samples of the same ray.
      const tt = ease(clamp(time / (WALK - 0.8))) * hit, k = min(ray.dens.length - 1, Math.floor((tt / far) * ray.dens.length)), p = on(tt);
      inScene(() => { g.strokeStyle = GREY; g.setLineDash([5, 5]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(...o); g.lineTo(...on(far)); g.stroke(); g.setLineDash([]); });
      ring(p);
      label(g, `density ${ray.dens[k].toFixed(2)}`, [p[0], p[1] + 22], WHITE);
      axis(); curve(tt);
    } else {
      // The ray grows to where the light is gone; the light still reaching the pixel is drawn as it goes.
      const tt = ease(clamp((time - WALK) / (RAY - WALK - 2.2))) * far, lit = min(tt, stop);
      if (time < RAY) inScene(() => { g.lineWidth = 2.5; g.strokeStyle = GREEN; g.beginPath(); g.moveTo(...o); g.lineTo(...on(lit)); g.stroke(); });
      if (time < RAY) inScene(() => { if (tt > stop) { g.strokeStyle = GREY; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(...on(stop)); g.lineTo(...on(tt)); g.stroke(); g.setLineDash([]); } });
      if (time >= RAY) {
        // Every pixel does the same, one ray after another; the image fills in cell by cell.
        const ih = B + 14 - y0, iw = min(w - 32, ih * 1.5), x0 = (w - iw) / 2, iy = y0 + 22, ch = ih - 22;
        shot(r, scene, eye, x0, iw, ch, m, h - iy - ch);
        const done = min(COLS * ROWS, Math.floor(clamp((time - RAY) / (FILL - RAY)) * COLS * ROWS));
        g.fillStyle = '#151515';
        for (let k = done; k < COLS * ROWS; k++) g.fillRect(x0 + ((k % COLS) * iw) / COLS, iy + (Math.floor(k / COLS) * ch) / ROWS, iw / COLS + 0.5, ch / ROWS + 0.5);
        for (let k = max(0, done - 6); k < done; k++) {
          g.globalAlpha = 1 - (done - 1 - k) / 6; g.strokeStyle = GREEN; g.lineWidth = 1.5;
          inScene(() => { g.beginPath(); g.moveTo(...o); g.lineTo(...screen(cells[k])); g.stroke(); });
          g.strokeRect(x0 + ((k % COLS) * iw) / COLS, iy + (Math.floor(k / COLS) * ch) / ROWS, iw / COLS, ch / ROWS);
        }
        g.globalAlpha = 1;
        g.strokeStyle = GREEN; g.lineWidth = 1.5; g.strokeRect(x0, iy, iw, ch);
        label(g, 'Every pixel does the same', [w / 2, y0 + 8], GREEN, 'center', w - 16);
        return;
      }
      axis(); curve(far);
      const steps: [number, number][] = [];
      ray.light.forEach(([t0, T], k) => { if (t0 > tt) return; if (k) steps.push([X(t0), steps[steps.length - 1][1]]); steps.push([X(t0), B - H * T]); });
      steps.push([X(tt), steps[steps.length - 1][1]]);
      g.setLineDash([6, 4]); line(g, steps, GREEN); g.setLineDash([]);
      label(g, 'density', [X(stop) + 8, y0 + 34], WHITE, 'left', R - X(stop) - 16);
      label(g, 'light reaching the pixel', [X(stop) - 8, y0 + 34], GREEN, 'right', X(stop) - L - 16);
      if (tt >= stop) {
        g.fillStyle = css(ray.rgb.map(v => min(1, v))); g.fillRect(R - 22, y0 - 4, 22, 22); g.strokeStyle = WHITE; g.lineWidth = 1; g.strokeRect(R - 22, y0 - 4, 22, 22);
        label(g, 'the pixel', [R - 30, y0 + 7], WHITE, 'right');
      }
    }
  };
}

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
    label(g, 'G on the dashed axis', [x0, by - bh - 16], WHITE, 'left', sw - 20);
    g.strokeStyle = '#555'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, by); g.lineTo(x0 + bw, by); g.stroke();
    g.strokeStyle = GAUSS; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 80; i++) { const t = -2 + i / 20, x = x0 + ((t + 2) / 4) * bw, y = by - bh * Math.exp(-0.5 * (t / it.sx) ** 2); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    label(g, 'μ', [x0 + bw / 2, by + 11], GREY);
    keys(g, w, h);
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
    label(g, `${N}³ cells: ${Math.round(100 * (1 - cells / N ** 3))}% empty`, [half / 2, 18], WHITE, 'center', half - 12);
    label(g, `${fmt(cut.data.n)} Gaussians`, [half * 1.5, 18], GREEN, 'center', half - 12);
    keys(g, w, h);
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
    label(g, 'NeRF: samples along rays', [half / 2, 18], WHITE, 'center', half - 12);
    label(g, 'Gaussians: projected once', [half * 1.5, 18], GREEN, 'center', half - 12);
    label(g, `${fmt(done * SAMPLES)} samples queried`, [half / 2, h - 13], WHITE, 'center', half - 12);
    label(g, `Projected: ${fmt(s.n)}`, [half * 1.5, h - 13], GREEN, 'center', half - 12);
  };
}

interface Parts { stems: number[][][]; vase: { center: number[]; radius: number }; brass: { center: number[]; radius: number } }
/** Section 2, geometry from MVS: points as MVS gives them, with the errors the paper names, beside the trained 3D Gaussians. */
export function mvsFigure() {
  const box = $('mvsFig'), get = ready(['scene']), left = new THREE.Scene(), right = new THREE.Scene();
  const ghost = new THREE.Vector3(), vase = new THREE.Vector3();
  let stems: THREE.Vector3[][] = [];
  let parts: Parts | null = null, built = false;
  const view = orbit(box, -1.2, 0.3, 0.95, 45, undefined, () => vase);
  return () => {
    const f = begin(box, 'mvsOv'), meshes = get();
    if (!f) return;
    if (!parts) { fetch(link('/3dgs/parts.json')).then(r => r.json()).then(p => { parts = p; }); parts = { stems: [], vase: { center: [0, 0, 0], radius: 0 }, brass: { center: [0, 0, 0], radius: 0 } }; }
    const { r, w, h, vh, g } = f, half = w / 2;
    if (!meshes || !photos.length || !parts.stems.length) return loading(g, w, h);
    const s = meshes[0].data;
    if (!built) {
      built = true;
      const k = new THREE.Vector3().setFromMatrixScale(toWorld).x, at = (p: number[]) => new THREE.Vector3(...(p as [number, number, number])).applyMatrix4(toWorld);
      stems = parts.stems.map(([a, b]) => [at(a), at(b)]);
      const seg = new THREE.Line3(), near = new THREE.Vector3();
      vase.copy(at(parts.vase.center));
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
        pos.push(ghost.x + d.x, ghost.y + d.y, ghost.z + d.z); col.push(0.95, 0.76, 0.31);
      }
      left.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3)), new THREE.PointsMaterial({ size: 2.5, sizeAttenuation: false, vertexColors: true })));
    }
    view.place();
    shot(r, left, view.camera, 0, half - 4, vh);
    shot(r, right, view.camera, half + 4, half - 4, vh, meshes[0]);
    const screen = (p: THREE.Vector3): [number, number] => { const v = p.clone().project(view.camera); return [(v.x / 2 + 0.5) * (half - 4), TOP + (0.5 - v.y / 2) * vh]; };
    label(g, 'Points from MVS', [half / 2, 18], WHITE, 'center', half - 12);
    label(g, '3D Gaussian Splatting', [half * 1.5, 18], GREEN, 'center', half - 12);
    // What MVS lost cannot be drawn as points, so the stems it should have rebuilt are traced where they are.
    const ends = stems.map(([a, b]) => [screen(a), screen(b)]), [gx, gy] = screen(ghost);
    g.save(); g.beginPath(); g.rect(0, TOP, half - 4, vh); g.clip();
    g.strokeStyle = ERROR; g.lineWidth = 1.5; g.setLineDash([4, 4]);
    for (const [a, b] of ends) { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
    g.restore();
    const tip = ends.flat().reduce((a, b) => (b[1] < a[1] ? b : a));
    label(g, 'stems missing', [min(half - 70, max(70, tip[0])), max(TOP + 14, tip[1] - 14)], ERROR, 'center', half * 0.6);
    label(g, 'false points', [gx, gy - 26], ERROR, 'center', half * 0.6);
    g.strokeStyle = ERROR; g.lineWidth = 2; g.beginPath(); g.arc(gx, gy, 18, 0, 2 * Math.PI); g.stroke();
    keys(g, w, h);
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
    label(g, `SfM Points near the table: ${fmt(s.n)} of ${fmt(TOTAL[0])}`, [w / 2, 18], WHITE, 'center', w - 16);
    keys(g, w, h);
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
    label(g, trained ? 'After training: stretched and turned to fit' : 'Initialization: a sphere on every SfM point', [w / 2, 18], trained ? GREEN : WHITE, 'center', w - 16);
    keys(g, w, h);
  };
}

/** Section 5, the colour: the same Gaussians with band 0 of the spherical harmonics only, and with all 4 bands, turned together. */
export function shFigure() {
  // Close on the brass ball: from the usual distance its highlights are a few pixels and the halves look alike.
  const brass = new THREE.Vector3(), reach = { r: 0, asked: false };
  const aim = () => fetch(link('/3dgs/parts.json')).then(r => r.json()).then((p: Parts) => cameras().then(() => {
    brass.set(...(p.brass.center as [number, number, number])).applyMatrix4(toWorld);
    reach.r = p.brass.radius * new THREE.Vector3().setFromMatrixScale(toWorld).x;
  }));
  const box = $('shFig'), get = ready(['scene']), view = orbit(box, -2.0, 0.35, 7, 50, undefined, () => brass, () => reach.r), a = new THREE.Scene(), b = new THREE.Scene();
  return () => {
    const f = begin(box, 'shOv'), meshes = get();
    if (!f) return;
    if (!reach.asked) { reach.asked = true; aim(); }
    const { r, w, h, vh, g } = f, half = w / 2, m = meshes?.[0];
    if (!m || !photos.length || !reach.r) return loading(g, w, h);
    view.place();
    m.look({ bands: 1, shrink: 1, solid: false });
    shot(r, a, view.camera, 0, half - 4, vh, m);
    m.look({ bands: 4, shrink: 1, solid: false });
    shot(r, b, view.camera, half + 4, half - 4, vh, m);
    label(g, 'Band 0: one colour', [half / 2, 18], WHITE, 'center', half - 12);
    label(g, '4 bands: by direction', [half * 1.5, 18], GREEN, 'center', half - 12);
    keys(g, w, h);
  };
}

const MOMENTS = [0, 500, 2000, 7000, 30000];
// Gaussians in the whole run at each moment, from gsplat's stats; the page loads only those near the table.
const TOTAL = [15827, 15827, 183010, 295912, 347393];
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
    keys(g, w, h);
  };
}

