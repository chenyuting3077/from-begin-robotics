import * as THREE from 'three';
import { buildCentreOfMass, buildRobot, createScene, GREEN, placeBodies, type Pose, type Vec3 } from '../../lib/robotScene';
import { t } from '../../lib/i18n';
import './zh';

export type Part = 'bodies' | 'joints' | 'actuators' | 'sensors';
const BASE = 1, THIGH = 6, CALF = 7, WHEEL = 8;
const LABELS: Record<Part, [string, number][]> = {
  bodies: [['Base', BASE], ['Thigh', THIGH], ['Calf', CALF], ['Wheel', WHEEL]],
  joints: [['Thigh joint', THIGH], ['Calf joint', CALF], ['Wheel joint', WHEEL]],
  actuators: [['Motor, up to 23.7 Nm', THIGH], ['Motor, up to 23.7 Nm', CALF], ['Motor, up to 3.7 Nm', WHEEL]],
  sensors: [['IMU: tilt', BASE], ['Angle and speed', THIGH], ['Angle and speed', CALF], ['Angle and speed', WHEEL]],
};

export interface Look { ghost?: boolean; part?: Part; com?: boolean; follow?: boolean }

export function createView(box: HTMLElement, target: Pose) {
  const view = createScene(box, [0.75, 1.75, 0.85], [0, -0.076, 0.62]);
  const robot = buildRobot(view.scene), ghost = buildRobot(view.scene, true), com = buildCentreOfMass(view.scene);
  placeBodies(ghost, target);
  const base = new THREE.Object3D();
  const tags = Object.entries(LABELS).flatMap(([part, list]) => list.map(([text, body]) => ({ part, e: view.tag(t(text), body === BASE ? base : robot[body]) })));
  const comTag = view.tag(t('Centre of mass'), com, 'com');
  const plumb = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 0.32)]), new THREE.LineBasicMaterial({ color: 0xa3a3a3, depthTest: false }));
  plumb.renderOrder = 1;
  view.scene.add(plumb);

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
    draw(now: Pose, centre: number[], { ghost: showGhost = false, part, com: showCom = false, follow = false }: Look) {
      placeBodies(robot, now);
      light(part);
      base.position.set(now.pos[3] - 0.13, now.pos[4] + 0.08, now.pos[5] + 0.11);
      tags.forEach(({ e, part: of }) => { e.hidden = of !== part; });
      com.position.fromArray(centre);
      com.visible = plumb.visible = showCom;
      comTag.hidden = !showCom;
      plumb.position.set(now.pos[3 * 5], -0.076, now.pos[3 * 5 + 2]);
      ghost.forEach(b => { b.visible = showGhost; });
      const goal: Vec3 = [follow ? now.pos[3] : -0.09, -0.076, follow ? 0.24 : 0.62];
      view.render(goal);
    },
  };
}
