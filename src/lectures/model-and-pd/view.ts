import * as THREE from 'three';
import { buildCentreOfMass, buildRobot, createScene, GREEN, placeBodies, type Pose, type Vec3 } from '../../lib/robotScene';
import { t } from '../../lib/i18n';
import { createRay, createSector, createTorqueArrow } from './marks';
import './zh';

export type Part = 'bodies' | 'joints' | 'actuators' | 'sensors';
const BASE = 1, THIGH = 6, CALF = 7, WHEEL = 8;
const GREY = 0xa3a3a3, WHITE = 0xffffff, BLUE = 0x4a8fe7, RAD = Math.PI / 180;
const LABELS: Record<Part, [string, number][]> = {
  bodies: [['Base', BASE], ['Thigh', THIGH], ['Calf', CALF], ['Wheel', WHEEL]],
  joints: [['Thigh joint', THIGH], ['Calf joint', CALF], ['Wheel joint', WHEEL]],
  actuators: [['Motor, up to 23.7 Nm', THIGH], ['Motor, up to 23.7 Nm', CALF], ['Motor, up to 3.7 Nm', WHEEL]],
  sensors: [['IMU: tilt', BASE], ['Angle and speed', THIGH], ['Angle and speed', CALF], ['Angle and speed', WHEEL]],
};

/** Where the label of a body goes, away from the joints at its ends. */
const MIDDLE: Record<number, Vec3> = { [BASE]: [-0.06, 0.08, 0.09], [THIGH]: [0, 0.03, -0.09], [CALF]: [0, 0.02, -0.09] };

export interface Look { ghost?: boolean; part?: Part; com?: boolean; follow?: boolean; tilt?: boolean; target?: boolean; torque?: boolean; start?: boolean }
/** Tilt and its target in degrees, the wheel torque over its limit, and how far the robot has rolled in metres. */
export interface Now { tilt: number; lean: number; torque: number; rolled: number }

export function createView(box: HTMLElement, target: Pose) {
  const view = createScene(box, [0.62, 1.44, 0.8], [0, -0.076, 0.62]);
  const robot = buildRobot(view.scene), ghost = buildRobot(view.scene, true), com = buildCentreOfMass(view.scene);
  placeBodies(ghost, target);
  const middles = new Map([BASE, THIGH, CALF].map(b => [b, new THREE.Object3D()]));
  const tags = Object.entries(LABELS).flatMap(([part, list]) => list.map(([text, body]) => ({ part, e: view.tag(t(text), (part === 'bodies' || body === BASE ? middles.get(body) : undefined) ?? robot[body]) })));
  const comTag = view.tag(t('Centre of mass'), com, 'com');
  const upright = createRay(view.scene, GREY, 0.36), leaning = createRay(view.scene, WHITE, 0.45), wanted = createRay(view.scene, GREEN, 0.54);
  const sector = createSector(view.scene, WHITE, 0.3), arrow = createTorqueArrow(view.scene, BLUE);
  const start = createRay(view.scene, WHITE, 0.12), path = new THREE.Mesh(new THREE.BoxGeometry(1, 0.008, 0.004), new THREE.MeshBasicMaterial({ color: WHITE }));
  view.scene.add(path);
  const uprightTag = view.tag(t('upright'), upright.tip, 'grey'), aboveTag = view.tag(t('above the axle'), upright.tip, 'grey'), tiltTag = view.tag('θ', leaning.tip, 'white');
  const wantedTag = view.tag('θ*', wanted.tip), torqueTag = view.tag(t('wheel torque'), arrow.foot, 'blue'), startTag = view.tag(t('start'), start.tip, 'white');
  const ghostCalf = new THREE.Object3D();
  ghostCalf.position.set(...MIDDLE[CALF]).applyQuaternion(ghost[CALF].quaternion).add(ghost[CALF].position);
  const nowTag = view.tag(t('calf q'), middles.get(CALF)!, 'white'), ghostTag = view.tag(t('calf target q*'), ghostCalf, 'left');
  const axle = new THREE.Vector3(), side = new THREE.Vector3(), begin = new THREE.Vector3();

  // In every leg body the first mesh is the link itself, the second its joint.
  const meshes = (part: Part) => part === 'bodies' ? robot.map(b => b.children[0]) : [...robot.slice(3).map(b => b.children[1]), ...(part === 'sensors' ? [robot[BASE].children[0]] : [])];
  let lit: Part | undefined;
  const light = (part?: Part) => {
    if (part === lit) return;
    const paint = (p: Part, on: boolean) => meshes(p).forEach(m => {
      if (!m) return;
      const { color } = (m as THREE.Mesh).material as THREE.MeshStandardMaterial;
      m.userData.own ??= color.getHex();
      color.set(on ? GREEN : m.userData.own);
    });
    if (lit) paint(lit, false);
    if (part) paint(part, true);
    lit = part;
  };
  return {
    draw(now: Pose, centre: number[], { tilt, lean, torque, rolled }: Now, look: Look) {
      const { ghost: showGhost = false, part, com: showCom = false, follow = false } = look;
      placeBodies(robot, now);
      light(part);
      middles.forEach((at, b) => at.position.set(...MIDDLE[b]).applyQuaternion(robot[b].quaternion).add(robot[b].position));
      tags.forEach(({ e, part: of }) => { e.hidden = of !== part; });
      com.position.fromArray(centre);
      com.visible = showCom;
      comTag.hidden = !showCom;
      const off = Math.round((centre[0] - now.pos[3 * 5]) * 1000);
      if (showCom) comTag.textContent = off ? `${t(off < 0 ? 'Centre of mass, behind the axle by' : 'Centre of mass, ahead of the axle by')} ${Math.abs(off)} mm` : t('Centre of mass');
      axle.set(now.pos[3 * 5], -0.076, now.pos[3 * 5 + 2]);
      side.set(now.pos[3 * WHEEL], now.pos[3 * WHEEL + 1] + 0.02, now.pos[3 * WHEEL + 2]);
      begin.set(axle.x - rolled, axle.y, 0);
      upright.set(axle, 0);
      leaning.set(axle, tilt * RAD);
      sector.set(axle, tilt * RAD);
      wanted.set(axle, lean * RAD);
      arrow.set(side, torque);
      start.set(begin, 0);
      path.position.set(axle.x - rolled / 2, axle.y, 0.003);
      path.scale.x = Math.max(0.001, Math.abs(rolled));
      upright.show(!!look.tilt || showCom);
      leaning.show(!!look.tilt);
      sector.show(!!look.tilt);
      wanted.show(!!look.target);
      arrow.show(!!look.torque);
      start.show(!!look.start);
      path.visible = !!look.start;
      uprightTag.hidden = !look.tilt || showCom;
      tiltTag.hidden = !look.tilt;
      aboveTag.hidden = !showCom;
      wantedTag.hidden = !look.target;
      torqueTag.hidden = !look.torque;
      startTag.hidden = !look.start;
      nowTag.hidden = ghostTag.hidden = !showGhost;
      ghost.forEach(b => { b.visible = showGhost; });
      const goal: Vec3 = [follow ? now.pos[3] : -0.09, -0.076, follow ? 0.24 : 0.62];
      view.render(goal);
    },
  };
}
