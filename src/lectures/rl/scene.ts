/** One three.js view with a floor, shared by every 3D figure of the page: it moves into the figure on screen. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Vec3 } from '../../lib/robotScene';

export function createView() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.02, 30);
  scene.fog = new THREE.Fog(0x0d100a, 2.5, 7);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = controls.enablePan = false;
  controls.maxPolarAngle = 1.5;
  const light = new THREE.DirectionalLight(0xffffff, 2.4), fill = new THREE.DirectionalLight(0xffffff, 1.2);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.5 }));
  floor.receiveShadow = true;
  const grid = new THREE.GridHelper(60, 600, 0x56614a, 0x2e3626);
  grid.rotation.x = Math.PI / 2;
  scene.add(light, light.target, fill, new THREE.HemisphereLight(0xffffff, 0x30382a, 1.4), floor, grid);

  let box: HTMLElement | undefined;
  const resize = () => {
    if (!box) return;
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const watch = new ResizeObserver(resize);
  const move = new THREE.Vector3();
  return {
    scene, camera, controls,
    /** Puts the view into `into`, looking from `from` at `to`. */
    attach(into: HTMLElement, from: Vec3, to: Vec3) {
      if (box) watch.unobserve(box);
      box = into;
      into.prepend(renderer.domElement);
      watch.observe(into);
      camera.position.set(...from);
      controls.target.set(...to);
      controls.update();
      resize();
    },
    /** Draws a frame, with the camera following `goal` a little at a time. */
    render(goal: Vec3) {
      move.set(...goal).sub(controls.target).multiplyScalar(0.1);
      controls.target.add(move);
      camera.position.add(move);
      const { x, y } = controls.target;
      light.target.position.set(x, y, 0);
      light.position.set(x + 0.8, y + 1.2, 2);
      fill.position.set(x + 0.6, y - 1.5, 1);
      controls.update();
      renderer.render(scene, camera);
    },
  };
}
export type View = ReturnType<typeof createView>;
