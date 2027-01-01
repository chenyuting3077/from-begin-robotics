/** Building blocks of the 3D figures of the nvblox lecture: one shared renderer, rooms, floors painted cell by cell, voxels, and landscapes. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { canvas } from '../../lib/canvas';
import { label } from '../../lib/figure';
import type { Pt } from '../../lib/draw';
import { QUIET } from './colors';
import { NX, NY, VOXEL, WALLS, centre, type Box, type P3 } from './world';

let renderer: THREE.WebGLRenderer | undefined;
/** One renderer moves between the panels, since only one of them is on screen and a browser allows few of them. */
function shared() {
  if (renderer) return renderer;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  renderer.localClippingEnabled = true;
  return renderer;
}

export function lit() {
  const s = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(-2, -5, 8); s.add(sun, new THREE.HemisphereLight(0xffffff, 0x3a3d42, 1.7));
  return s;
}

/** A figure in the element `id`, with its labels on the canvas `id`Ov. `rows` or `columns` scenes share one camera, so they turn together. `aspect` is the narrowest shape that still shows everything; a `room`, its two far corners, is kept in the frame however it is turned. */
export function view(id: string, o: { from: P3; to: P3; aspect: number; fov?: number; split?: 'rows' | 'columns'; top?: number; bottom?: number; room?: [P3, P3] }, scenes: THREE.Scene[]) {
  const holder = document.getElementById(id)!, camera = new THREE.PerspectiveCamera(o.fov ?? 30, 1, 0.1, 60), n = scenes.length, { top = 26, bottom = 24 } = o;
  camera.up.set(0, 0, 1); camera.position.set(...o.from);
  const controls = new OrbitControls(camera, holder);
  controls.target.set(...o.to); controls.enableZoom = controls.enablePan = false; controls.enableDamping = true; controls.maxPolarAngle = 1.5;
  holder.style.cursor = 'grab';
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const part = (k: number, w: number, h: number) => (o.split === 'columns' ? { x: (k * w) / n, y: top, w: w / n, h: Math.max(1, h - top - bottom) } : { x: 0, y: top + (k * (h - bottom)) / n, w, h: Math.max(1, (h - bottom) / n - top) });
  /** Draws the scenes, and returns the canvas for the labels with `at`, the place of a point of scene `k` on it. */
  const draw = () => {
    const r = shared(), w = holder.clientWidth, h = holder.clientHeight, ratio = r.getPixelRatio();
    if (r.domElement.parentElement !== holder) holder.prepend(r.domElement);
    if (r.domElement.width !== Math.floor(w * ratio) || r.domElement.height !== Math.floor(h * ratio)) r.setSize(w, h, false);
    controls.update();
    const box = part(0, w, h), aspect = box.w / box.h;
    camera.updateMatrixWorld();
    const half = o.room ? 1.05 * Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map(k => { const c = new THREE.Vector3(o.room![k & 1][0], o.room![(k >> 1) & 1][1], o.room![k >> 2][2]).applyMatrix4(camera.matrixWorldInverse); return Math.max(Math.abs(c.y), Math.abs(c.x) / aspect) / -c.z; })) : tan * Math.max(1, o.aspect / aspect);
    camera.aspect = aspect; camera.fov = (Math.atan(half) * 360) / Math.PI; camera.updateProjectionMatrix();
    r.setScissorTest(false); r.clear(); r.setScissorTest(true); r.autoClear = false;
    scenes.forEach((s, k) => { const b = part(k, w, h); r.setViewport(b.x, h - b.y - b.h, b.w, b.h); r.setScissor(b.x, h - b.y - b.h, b.w, b.h); r.render(s, camera); });
    const { g } = canvas(`${id}Ov`);
    const at = (p: P3, k = 0): Pt => { const b = part(k, w, h), v = new THREE.Vector3(...p).project(camera); return [b.x + ((v.x + 1) / 2) * b.w, b.y + ((1 - v.y) / 2) * b.h]; };
    return { g, w, h, at, part: (k: number) => part(k, w, h) };
  };
  const ray = (x: number, y: number) => {
    const w = holder.clientWidth, h = holder.clientHeight;
    for (let k = 0; k < n; k++) { const b = part(k, w, h), u = (x - b.x) / b.w, v = (y - b.y) / b.h; if (u < 0 || u > 1 || v < 0 || v > 1) continue; const c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2(2 * u - 1, 1 - 2 * v), camera); return c.ray; }
    return undefined;
  };
  return { holder, draw, ray };
}
export const hint = (g: CanvasRenderingContext2D, w: number, h: number) => label(g, '↻ drag to turn', [w - 10, h - 34], QUIET, 'right');

/** Boxes as solid furniture, or see-through ones when `opacity` is below 1. */
export function boxes(scene: THREE.Scene, list: Box[], color: string, opacity = 1) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
  for (const b of list) { const q = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0), m); q.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); g.add(q); }
  scene.add(g); return g;
}
export function edges(scene: THREE.Scene, list: Box[], color: string) {
  const g = new THREE.Group(), m = new THREE.LineBasicMaterial({ color });
  for (const b of list) { const q = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0)), m); q.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); g.add(q); }
  scene.add(g); return g;
}
/** The walls of the corridor but the one nearest to the viewer, which would hide the room. */
export const FAR_WALLS = WALLS.slice(1);

export function floor(scene: THREE.Scene, z = 0) {
  const c = Object.assign(document.createElement('canvas'), { width: NX, height: NY }), q = c.getContext('2d')!, map = new THREE.CanvasTexture(c);
  map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(NX * VOXEL, NY * VOXEL), new THREE.MeshBasicMaterial({ map }));
  mesh.position.set(3, 1.5, z); scene.add(mesh);
  return (color: (n: number) => string) => { for (let n = 0; n < NX * NY; n++) { q.fillStyle = color(n); q.fillRect(n % NX, NY - 1 - Math.floor(n / NX), 1, 1); } map.needsUpdate = true; };
}

const cube = (size: number) => new THREE.BoxGeometry(size, size, size);
export function voxels(scene: THREE.Scene, most: number, size = VOXEL * 0.92) {
  const mesh = new THREE.InstancedMesh(cube(size), new THREE.MeshStandardMaterial({ roughness: 0.8 }), most), m = new THREE.Matrix4(), c = new THREE.Color();
  mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh);
  mesh.setColorAt(0, c);
  return { mesh, set(list: { i: number; j: number; k: number; color: string }[]) {
    mesh.count = Math.min(most, list.length);
    for (let n = 0; n < mesh.count; n++) { const v = list[n]; mesh.setMatrixAt(n, m.makeTranslation(...centre(v.i, v.j, v.k))); mesh.setColorAt(n, c.set(v.color)); }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
  } };
}
/** A landscape over the floor: a column per cell, from `base` up to its height. */
export function landscape(scene: THREE.Scene, base = 0) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.85 }), NX * NY), m = new THREE.Matrix4(), c = new THREE.Color();
  mesh.frustumCulled = false; scene.add(mesh);
  return (height: (n: number) => number, color: (n: number) => string) => {
    for (let n = 0; n < NX * NY; n++) {
      const h = Math.max(0.01, height(n) - base);
      mesh.setMatrixAt(n, m.makeScale(VOXEL, VOXEL, h).setPosition(((n % NX) + 0.5) * VOXEL, (Math.floor(n / NX) + 0.5) * VOXEL, base + h / 2)); mesh.setColorAt(n, c.set(color(n)));
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
  };
}
export function ribbon(scene: THREE.Scene, color: string, linewidth = 4) {
  const l = new Line2(new LineGeometry(), new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth }));
  l.frustumCulled = false; l.visible = false; scene.add(l);
  return (points: P3[]) => {
    l.visible = points.length > 1;
    if (!l.visible) return;
    // a geometry that is given more points than before still draws only the old number
    l.geometry.dispose(); l.geometry = new LineGeometry(); l.geometry.setPositions(points.flat());
  };
}
