/** The robot of one iterate in 3D, in front of the reference pose: with its forces once solved, and before that with the gaps that the constraints still have to close. */
import * as THREE from 'three';
import { ORANGE, buildCentreOfMass, buildRobot, createScene } from '../../lib/robotScene';
import { t } from '../../lib/i18n';
import { CONSTRAINT } from './colors';
import { guessAt, poseOf } from './standing';

/** Where the frames of standing.ts are in the list of MuJoCo bodies: trunk, left leg, right leg. */
const BODY = [1, 6, 7, 8, 3, 4, 5], METRES_PER_NEWTON = 0.0026, HEAD = 0.03, UP = new THREE.Vector3(0, 0, 1);
const BLUE = new THREE.Color(CONSTRAINT).getHex(), SEEN = 0.00005, ABOVE = new THREE.Vector3(0.01, 0, 0.055);

const mm = (v: number) => v.toFixed(v < 10 ? 1 : 0);

export function createRobotView(box: HTMLElement) {
  const view = createScene(box, [0.25, 1.42, 0.36], [0, -0.076, 0.2], 0, 0.62);
  const robot = buildRobot(view.scene), ghost = buildRobot(view.scene, true), knee = new THREE.Object3D(), com = buildCentreOfMass(view.scene);
  /** An arrow along z from its origin. WebGL draws lines one pixel wide, so the shaft is a cylinder. */
  const arrow = (color: number) => {
    const material = new THREE.MeshBasicMaterial({ color, depthTest: false }), group = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 16), material), head = new THREE.Mesh(new THREE.ConeGeometry(0.012, HEAD, 20), material);
    shaft.rotation.x = head.rotation.x = Math.PI / 2;
    shaft.renderOrder = head.renderOrder = 2;
    group.add(shaft, head);
    view.scene.add(group);
    return Object.assign((from: number[], force: THREE.Vector3) => {
      const length = force.length() * METRES_PER_NEWTON;
      group.position.fromArray(from);
      group.quaternion.setFromUnitVectors(UP, force.clone().normalize());
      shaft.scale.y = length - HEAD;
      shaft.position.z = (length - HEAD) / 2;
      head.position.z = length - HEAD / 2;
    }, { show: (on: boolean) => { group.visible = on; } });
  };
  const ground = [arrow(0xffffff), arrow(0xffffff)], weight = arrow(ORANGE), ends = [new THREE.Object3D(), new THREE.Object3D()];
  ghost.forEach(g => g.traverse(o => { if (o instanceof THREE.Mesh) (o.material as THREE.MeshBasicMaterial).color.set(0xffffff); }));
  view.tag(t('Reference pose'), knee, 'ghost');
  const forceTags = [view.tag(t('Weight'), ends[0], 'com'), view.tag(t('Ground force'), ends[1], 'force')];
  /** A bar between two points, hidden when they meet. */
  const bar = (color: number, radius: number) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), new THREE.MeshBasicMaterial({ color, depthTest: false })), along = new THREE.Vector3();
    mesh.renderOrder = 2;
    view.scene.add(mesh);
    return (a: THREE.Vector3, b: THREE.Vector3, on: boolean) => {
      along.subVectors(b, a);
      mesh.visible = on && along.length() > SEEN;
      if (!mesh.visible) return;
      mesh.position.addVectors(a, b).multiplyScalar(0.5);
      mesh.scale.y = along.length();
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize());
    };
  };
  const drops = [bar(BLUE, 0.004), bar(BLUE, 0.004)], plumb = bar(ORANGE, 0.0015), offset = bar(BLUE, 0.004), axleLine = bar(0xa3a3a3, 0.0015);
  const gapEnds = [new THREE.Object3D(), new THREE.Object3D()], gapTags = gapEnds.map(e => view.tag('', e, 'gap'));
  const matrix = new THREE.Matrix4();
  const place = (bodies: THREE.Group[], frames: { R: number[]; p: number[] }[]) => frames.forEach(({ R, p }, i) => {
    matrix.set(R[0], R[3], R[6], p[0], R[1], R[4], R[7], p[1], R[2], R[5], R[8], p[2], 0, 0, 0, 1);
    matrix.decompose(bodies[BODY[i]].position, bodies[BODY[i]].quaternion, bodies[BODY[i]].scale);
  });
  return {
    /** `solved` shows the forces; before that, blue shows how far the wheels are from the ground and from the centre of mass. Returns whether a gap is left to see. */
    set(z: number[], height: number, solved: boolean) {
      const pose = poseOf(z);
      place(robot, pose.frames);
      place(ghost, poseOf(guessAt(height)).frames);
      knee.position.copy(ghost[7].position).add(ABOVE);
      com.position.fromArray(pose.com);
      const forces = [18, 21].map(i => new THREE.Vector3().fromArray(z, i));
      forces.forEach((f, i) => ground[i](pose.contacts[i], f));
      weight(pose.com, forces[0].clone().add(forces[1]).negate());
      ends[0].position.copy(com.position);
      ends[1].position.fromArray(pose.contacts[0]).z += 0.02;
      [...ground, weight].forEach(a => a.show(solved));
      forceTags.forEach(e => { e.hidden = !solved; });

      const wheels = pose.contacts.map(c => new THREE.Vector3().fromArray(c)), feet = wheels.map(w => w.clone().setZ(0));
      const under = com.position.clone().setZ(0), axle = feet[0].clone().add(feet[1]).multiplyScalar(0.5), aside = (under.x - axle.x) * 1000, gap = wheels[0].z * 1000;
      drops.forEach((draw, i) => draw(wheels[i], feet[i], !solved));
      plumb(com.position, under, true);
      axleLine(feet[0], feet[1], true);
      offset(under, axle, !solved);
      gapEnds[0].position.addVectors(wheels[0], feet[0]).multiplyScalar(0.5);
      gapEnds[1].position.set(axle.x + 0.35, axle.y, 0);
      gapTags[0].textContent = t(gap < 0 ? `wheels ${mm(-gap)} mm too low` : `wheels ${mm(gap)} mm too high`);
      gapTags[1].textContent = t(`centre of mass ${mm(Math.abs(aside))} mm off`);
      gapTags[0].hidden = solved || Math.abs(gap) < 0.05;
      gapTags[1].hidden = solved || Math.abs(aside) < 0.05;
      return !(gapTags[0].hidden && gapTags[1].hidden);
    },
    draw: () => view.render([0, -0.076, 0.2]),
  };
}
