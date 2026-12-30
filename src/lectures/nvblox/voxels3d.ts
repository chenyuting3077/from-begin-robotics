/** The 3D figure of the nvblox lecture: the fused voxels of the corridor, with those inside the height band lit. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { canvas } from '../../lib/canvas';
import { label } from '../../lib/figure';
import { robot } from '../what-is-slam/figure';
import { OBSTACLE, QUIET, SURFACE } from './colors';
import type { Band } from './figure';
import { NX, NY, NZ, VOXEL, at, centre, drive, layer } from './world';

export function createVoxelView() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none';
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.3, 60);
  camera.up.set(0, 0, 1); camera.position.set(1.7, -5, 4.6);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(3, 1.4, 0.3); controls.enableZoom = controls.enablePan = false; controls.enableDamping = true; controls.maxPolarAngle = 1.5;
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-2, -5, 8); scene.add(sun, new THREE.HemisphereLight(0xdfe7ee, 0x2a2c2e, 1.5));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshStandardMaterial({ color: 0x1d2023 }));
  floor.position.set(3, 1.5, -0.002); scene.add(floor);
  robot(scene).g.position.set(3, 1.5, 0);

  // the wall nearest to the viewer is left out, or it would hide the room
  const t = drive(), solid: [number, number, number][] = [];
  for (let k = 0; k < NZ; k++) for (let j = 3; j < NY; j++) for (let i = 0; i < NX; i++) if (t.weight[at(i, j, k)] > 0.01 && t.dist[at(i, j, k)] <= 0) solid.push([i, j, k]);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(VOXEL * 0.92, VOXEL * 0.92, VOXEL * 0.92), new THREE.MeshStandardMaterial({ roughness: 0.8 }), solid.length);
  mesh.frustumCulled = false; scene.add(mesh);
  const frame = (z: number) => { const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[0, 0.12], [6, 0.12], [6, 3], [0, 3]].map(([x, y]) => new THREE.Vector3(x, y, 0))), new THREE.LineBasicMaterial({ color: OBSTACLE })); l.position.z = z; scene.add(l); return l; };
  const low = frame(0), high = frame(0), m = new THREE.Matrix4(), lit = new THREE.Color(OBSTACLE), dull = new THREE.Color('#70757b');
  let shown = '';
  return (holder: HTMLElement, overlay: string, [lo, hi]: Band) => {
    const w = holder.clientWidth, h = holder.clientHeight;
    if (!renderer.domElement.isConnected) holder.prepend(renderer.domElement);
    if (shown !== `${lo},${hi}`) {
      shown = `${lo},${hi}`; low.position.z = lo; high.position.z = hi;
      solid.forEach(([i, j, k], n) => {
        const on = k >= layer(lo) && k <= layer(hi), hide = k < 2 && !on;
        m.makeScale(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1).setPosition(...centre(i, j, k));
        mesh.setMatrixAt(n, m); mesh.setColorAt(n, on ? lit : dull);
      });
      // voxels under the floor would be hidden by it
      floor.visible = lo >= 0;
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
    }
    if (renderer.domElement.width !== Math.round(w * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    controls.update(); renderer.render(scene, camera);
    const { g } = canvas(overlay);
    label(g, `Yellow: solid voxels from ${lo < 0 ? '−' : ''}${Math.abs(lo)} m to ${hi} m`, [w / 2, 16], SURFACE, 'center', w - 8);
    label(g, '↻ drag to turn', [w - 12, h - 14], QUIET, 'right');
  };
}
