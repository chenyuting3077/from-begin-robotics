/** Draws ducks from their MuJoCo models: every visual mesh of the model, placed where MuJoCo puts it. */
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { MjData, MjModel } from '@mujoco/mujoco';

const VISUAL = 2, MESH = 7;
const geometries = new WeakMap<MjModel, Map<number, THREE.BufferGeometry>>();

function meshGeometry(model: MjModel, id: number) {
  const va = model.mesh_vertadr[id], vn = model.mesh_vertnum[id], fa = model.mesh_faceadr[id], fn = model.mesh_facenum[id];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(model.mesh_vert.subarray(3 * va, 3 * (va + vn))), 3));
  g.setIndex(Array.from(model.mesh_face.subarray(3 * fa, 3 * (fa + fn)) as Int32Array));
  return toCreasedNormals(g, 0.5);
}

/** One duck in `scene`, drawn from `model`; `shared` reuses the meshes of another duck with the same model file. */
export function buildDuck(scene: THREE.Scene, model: MjModel, shared?: MjModel) {
  const source = shared ?? model;
  if (!geometries.has(source)) geometries.set(source, new Map());
  const made = geometries.get(source)!, parts: [number, THREE.Mesh][] = [], group = new THREE.Group();
  for (let i = 0; i < model.ngeom; i++) {
    if (model.geom_group[i] !== VISUAL || model.geom_type[i] !== MESH) continue;
    const id = model.geom_dataid[i];
    if (!made.has(id)) made.set(id, meshGeometry(source, id));
    const [r, g, b] = model.geom_rgba.subarray(4 * i, 4 * i + 3);
    const mesh = new THREE.Mesh(made.get(id), new THREE.MeshStandardMaterial({ color: new THREE.Color(r, g, b), roughness: 0.6, metalness: 0.1 }));
    mesh.castShadow = true;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    parts.push([i, mesh]);
  }
  scene.add(group);
  const m = new THREE.Matrix4();
  return {
    group,
    /** Moves every part to where MuJoCo put it, shifted by `dx`, `dy`. */
    place(data: MjData, dx = 0, dy = 0) {
      const p = data.geom_xpos, R = data.geom_xmat;
      for (const [i, mesh] of parts) {
        const r = R.subarray(9 * i, 9 * i + 9);
        m.set(r[0], r[1], r[2], p[3 * i] + dx, r[3], r[4], r[5], p[3 * i + 1] + dy, r[6], r[7], r[8], p[3 * i + 2], 0, 0, 0, 1);
        mesh.matrix.copy(m);
      }
    },
    tint(color: number | null) { for (const [, mesh] of parts) (mesh.material as THREE.MeshStandardMaterial).emissive.setHex(color ?? 0); },
    /** Greys the duck out, or gives back its colours. */
    dim(on: boolean) { for (const [, mesh] of parts) { const mat = mesh.material as THREE.MeshStandardMaterial; mat.transparent = on; mat.opacity = on ? 0.35 : 1; } },
  };
}
