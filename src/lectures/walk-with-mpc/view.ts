/** The Open Duck Mini drawn where MuJoCo puts each body, in 3D views that share one WebGL renderer. Usage: const v = createView(box); const duck = await addDuck(v.scene); duck.place(data, on) */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { link } from '../../lib/link';
import { FOOT, OTHER } from './colors';

/** The link groups of duck.glb, in the frame of the robot's base, and the MuJoCo body each one moves with. */
const LINKS: Record<string, number> = {
  body: 2, left_hip_roll: 4, left_hip_pitch: 5, left_knee: 6, left_ankle: 7,
  right_hip_roll: 15, right_hip_pitch: 16, right_knee: 17, right_ankle: 18,
};
const SOLE = '#f9b500';

let renderer: THREE.WebGLRenderer | undefined;
let meshes: Promise<THREE.Mesh[]> | undefined;

/** A scene with a floor, in `box`; its canvas is the shared renderer's, moved into the box while it draws. */
export function createView(box: HTMLElement, from: [number, number, number], to: [number, number, number]) {
  renderer ??= new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(33, 1, 0.05, 30);
  scene.fog = new THREE.Fog(0x0d100a, 2.4, 6);
  camera.up.set(0, 0, 1);
  camera.position.set(...from);
  const controls = new OrbitControls(camera, box);
  controls.enableZoom = controls.enablePan = false;
  controls.maxPolarAngle = 1.55;
  controls.target.set(...to);
  const light = new THREE.DirectionalLight(0xffffff, 2.6), fill = new THREE.DirectionalLight(0xffffff, 1.4);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1 });
  fill.position.set(0.6, -1.5, 1);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.5 }));
  floor.receiveShadow = true;
  const grid = new THREE.GridHelper(60, 600, 0x2c3324, 0x1c2117);
  grid.rotation.x = Math.PI / 2;
  scene.add(light, light.target, fill, new THREE.HemisphereLight(0xffffff, 0x30382a, 1.5), floor, grid);
  const move = new THREE.Vector3(), at = new THREE.Vector3(), tags: { e: HTMLElement; object: THREE.Object3D }[] = [];
  return {
    scene,
    tag(text: string, object: THREE.Object3D) {
      const e = document.createElement('div');
      e.className = 'tag';
      e.textContent = text;
      box.append(e);
      tags.push({ e, object });
      return e;
    },
    /** Draws a frame, with the camera moving a little towards looking at `goal`. */
    render(goal: [number, number, number]) {
      const r = renderer!, w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      if (r.domElement.parentElement !== box) box.prepend(r.domElement);
      const size = r.getSize(new THREE.Vector2());
      if (size.x !== w || size.y !== h) r.setSize(w, h, false);
      if (camera.aspect !== w / h) {
        // a box narrower than 1.2 : 1 widens the view instead of cutting the robot off at the sides
        camera.aspect = w / h;
        camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(33 / 2)) * Math.max(1, 1.2 / camera.aspect)));
        camera.updateProjectionMatrix();
      }
      move.set(...goal).sub(controls.target).multiplyScalar(0.12);
      controls.target.add(move);
      camera.position.add(move);
      light.target.position.set(controls.target.x, controls.target.y, 0);
      light.position.set(controls.target.x + 1.2, controls.target.y + 1.6, 2.6);
      controls.update();
      r.render(scene, camera);
      for (const { e, object } of tags) {
        at.copy(object.position).project(camera);
        const x = Math.min(Math.max(((at.x + 1) / 2) * w - e.offsetWidth / 2, 6), w - e.offsetWidth - 6);
        e.style.transform = `translate(${x}px,${((1 - at.y) / 2) * h - 30}px)`;
      }
    },
  };
}

/** Adds a duck to `scene`, drawn `offset` from where MuJoCo puts it. `place` takes the MuJoCo data and which soles touch the floor; a sole on the floor is green, one in the air grey. */
export async function addDuck(scene: THREE.Scene, zero: { xpos: ArrayLike<number>; xquat: ArrayLike<number> }, offset: [number, number, number] = [0, 0, 0]) {
  meshes ??= new GLTFLoader().loadAsync(link('/open-duck-mini/duck.glb')).then(file => {
    const out: THREE.Mesh[] = [];
    file.scene.traverse(o => { if (o instanceof THREE.Mesh) out.push(o); });
    out.forEach(m => { m.geometry = toCreasedNormals(m.geometry, 0.6); });
    return out;
  });
  const groups: Record<string, THREE.Group> = {}, soles: THREE.MeshStandardMaterial[][] = [[], []];
  for (const name of Object.keys(LINKS)) { groups[name] = new THREE.Group(); groups[name].matrixAutoUpdate = false; scene.add(groups[name]); }
  for (const mesh of await meshes) {
    const [, name, color] = mesh.name.match(/^(.*)_([0-9a-f]{6})$/)!;
    const material = new THREE.MeshStandardMaterial({ color: `#${color}`, roughness: 0.6, metalness: 0.1 }), part = new THREE.Mesh(mesh.geometry, material);
    part.castShadow = true;
    groups[name].add(part);
    if (name.endsWith('ankle') && `#${color}` === SOLE) soles[name.startsWith('left') ? 0 : 1].push(material);
  }
  const frame = (pos: ArrayLike<number>, quat: ArrayLike<number>, b: number) =>
    new THREE.Matrix4().compose(new THREE.Vector3(pos[3 * b], pos[3 * b + 1], pos[3 * b + 2]), new THREE.Quaternion(quat[4 * b + 1], quat[4 * b + 2], quat[4 * b + 3], quat[4 * b]), new THREE.Vector3(1, 1, 1));
  const undo = Object.fromEntries(Object.entries(LINKS).map(([name, b]) => [name, frame(zero.xpos, zero.xquat, b).invert()]));
  const centre = new THREE.Object3D(), shift = new THREE.Matrix4().makeTranslation(...offset);
  return {
    /** Follows the trunk, for a tag above the robot. */
    centre,
    place(data: { xpos: ArrayLike<number>; xquat: ArrayLike<number>; subtree_com: ArrayLike<number> }, on: boolean[]) {
      for (const [name, b] of Object.entries(LINKS)) { groups[name].matrix.copy(shift).multiply(frame(data.xpos, data.xquat, b)).multiply(undo[name]); groups[name].matrixWorldNeedsUpdate = true; }
      soles.forEach((list, k) => list.forEach(m => m.color.set(on[k] ? FOOT : OTHER)));
      centre.position.set(data.subtree_com[3] + offset[0], data.subtree_com[4] + offset[1], data.subtree_com[5] + 0.2);
    },
  };
}
