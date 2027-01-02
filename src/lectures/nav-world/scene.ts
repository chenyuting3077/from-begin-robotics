/** The shared world of the navigation lectures in three.js: the ring corridor with its furniture, and the robot of the LiDAR SLAM course. Usage: const { chair } = furnish(scene) */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BLOCKS, CARTON, CHAIR, PILLARS, ROOM, STAIRS, TABLE, THICK, WALL, type Box } from './world';
import { CARTON_C, CHAIR_C, CRATE_C, FLOOR_C, GLASS_C, GRID_C, INNER_C, PILLAR_C, STEP_C, TABLE_C } from './colors';
export { robot } from '../what-is-slam/figure';

const STEPS = 4, RISE = 0.18;
const solid = (color: string, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.05 });
function solids(list: Box[], color: string) {
  const g = new THREE.Group(), m = solid(color, 0.8);
  for (const b of list) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0), m);
    q.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); q.castShadow = q.receiveShadow = true; g.add(q);
  }
  return g;
}

export function furnish(scene: THREE.Scene) {
  // pushed back in depth so that lines and cells drawn on the floor never fight it for the same pixels
  const ground = new THREE.Shape([[-3, -3], [ROOM.x1 + 3, -3], [ROOM.x1 + 3, ROOM.y1 + 3], [-3, ROOM.y1 + 3]].map(([x, y]) => new THREE.Vector2(x, y)));
  ground.holes.push(new THREE.Path([[STAIRS.x0, STAIRS.y0], [STAIRS.x0, STAIRS.y1], [STAIRS.x1, STAIRS.y1], [STAIRS.x1, STAIRS.y0]].map(([x, y]) => new THREE.Vector2(x, y))));
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(ground), Object.assign(solid(FLOOR_C, 1), { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  floor.receiveShadow = true; scene.add(floor);
  const stairs = solids(Array.from({ length: STEPS }, (_, k) => ({ x0: STAIRS.x0, x1: STAIRS.x1, y0: STAIRS.y0 + ((STAIRS.y1 - STAIRS.y0) * k) / STEPS, y1: STAIRS.y1, z0: -RISE * (k + 1) - 0.05, z1: -RISE * (k + 1) })), STEP_C);
  scene.add(stairs);
  const grid = new THREE.GridHelper(ROOM.x1 + 6, ROOM.x1 + 6, GRID_C, GRID_C);
  grid.rotation.x = Math.PI / 2; grid.position.set(ROOM.x1 / 2, ROOM.y1 / 2, 0.002); scene.add(grid);
  // the outer walls are see-through, so that the inside can be seen from any side
  const glass = new THREE.MeshStandardMaterial({ color: GLASS_C, roughness: 0.9, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const outer: [number, number, number, number][] = [[ROOM.x1 / 2, -THICK / 2, ROOM.x1 + 2 * THICK, THICK], [ROOM.x1 / 2, ROOM.y1 + THICK / 2, ROOM.x1 + 2 * THICK, THICK], [-THICK / 2, ROOM.y1 / 2, THICK, ROOM.y1], [ROOM.x1 + THICK / 2, ROOM.y1 / 2, THICK, ROOM.y1]];
  for (const [x, y, w, d] of outer) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, d, WALL), glass); m.position.set(x, y, WALL / 2); scene.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: GLASS_C, transparent: true, opacity: 0.5 }));
    e.position.copy(m.position); scene.add(e);
  }
  for (const b of BLOCKS) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.top, 2, 0.03), solid(b.top < WALL ? CRATE_C : INNER_C));
    m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.top / 2); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  for (const p of PILLARS) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, WALL, 32), solid(PILLAR_C));
    m.rotation.x = Math.PI / 2; m.position.set(p.x, p.y, WALL / 2); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  const table = solids(TABLE, TABLE_C), carton = solids(CARTON, CARTON_C), chair = solids(CHAIR, CHAIR_C);
  scene.add(table, carton, chair);
  return { table, carton, chair, stairs };
}
