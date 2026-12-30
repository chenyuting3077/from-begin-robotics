/** What the formulas talk about, drawn on the robot: angles as rays from the axle, the wheel torque as an arrow around the wheel. */
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 0, 1), RIM = 0.095, STEPS = 24;
/** A full-scale torque turns the arrow by this much, in radians. */
const FULL = 5;
/** A shorter arrow than this is all head. */
const SHORT = 0.35;

const flat = (color: number, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, side: THREE.DoubleSide });
function mesh(scene: THREE.Scene, geometry: THREE.BufferGeometry, material: THREE.Material) {
  const m = new THREE.Mesh(geometry, material);
  m.renderOrder = 2;
  m.frustumCulled = false;
  scene.add(m);
  return m;
}

/** A ray of a given length; `tip` carries its label. The angle is from upright, positive forward. */
export function createRay(scene: THREE.Scene, color: number, length: number) {
  const rod = mesh(scene, new THREE.CylinderGeometry(0.003, 0.003, length, 8).rotateX(Math.PI / 2).translate(0, 0, length / 2), flat(color)), tip = new THREE.Object3D();
  return {
    tip,
    set(from: THREE.Vector3, angle: number) {
      rod.position.copy(from);
      rod.rotation.y = angle;
      tip.position.copy(UP).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle).multiplyScalar(length).add(from);
    },
    show(on: boolean) { rod.visible = on; },
  };
}

/** The angle between upright and a ray, as a pale sector. */
export function createSector(scene: THREE.Scene, color: number, radius: number) {
  const at = new THREE.BufferAttribute(new Float32Array(9 * STEPS), 3), sector = mesh(scene, new THREE.BufferGeometry().setAttribute('position', at), flat(color, 0.28));
  return {
    set(from: THREE.Vector3, angle: number) {
      for (let i = 0; i < STEPS; i++) {
        const [a, b] = [i, i + 1].map(k => (angle * k) / STEPS);
        at.setXYZ(3 * i, 0, 0, 0);
        at.setXYZ(3 * i + 1, radius * Math.sin(a), 0, radius * Math.cos(a));
        at.setXYZ(3 * i + 2, radius * Math.sin(b), 0, radius * Math.cos(b));
      }
      at.needsUpdate = true;
      sector.position.copy(from);
    },
    show(on: boolean) { sector.visible = on; },
  };
}

/** An arrow around the wheel; `share` is the torque over its limit, positive forward. */
export function createTorqueArrow(scene: THREE.Scene, color: number) {
  const at = new THREE.BufferAttribute(new Float32Array(18 * STEPS), 3), band = mesh(scene, new THREE.BufferGeometry().setAttribute('position', at), flat(color));
  const ring = mesh(scene, new THREE.RingGeometry(RIM - 0.004, RIM + 0.004, 64).rotateX(Math.PI / 2), flat(color, 0.3));
  const head = mesh(scene, new THREE.ConeGeometry(0.017, 0.036, 16), flat(color)), foot = new THREE.Object3D();
  return {
    foot,
    set(axle: THREE.Vector3, share: number) {
      const turn = Math.max(-1, Math.min(1, share)) * FULL;
      const p = (k: number, r: number, i: number) => { const a = (turn * i) / STEPS; at.setXYZ(k, r * Math.sin(a), 0, r * Math.cos(a)); };
      for (let i = 0; i < STEPS; i++) {
        const [inner, outer] = [RIM - 0.005, RIM + 0.005];
        p(6 * i, inner, i); p(6 * i + 1, outer, i); p(6 * i + 2, outer, i + 1);
        p(6 * i + 3, inner, i); p(6 * i + 4, outer, i + 1); p(6 * i + 5, inner, i + 1);
      }
      at.needsUpdate = true;
      band.position.copy(axle);
      ring.position.copy(axle);
      band.visible = head.visible = Math.abs(turn) > SHORT;
      const way = Math.sign(turn) || 1;
      head.position.set(RIM * Math.sin(turn), 0, RIM * Math.cos(turn)).add(axle);
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(way * Math.cos(turn), 0, -way * Math.sin(turn)));
      foot.position.set(-RIM, 0, 0).add(axle);
    },
    /** Call after `set`, which hides the arrow of a very small torque. */
    show(on: boolean) { ring.visible = on; if (!on) band.visible = head.visible = false; },
  };
}
