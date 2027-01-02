/** The Open Duck Mini in MuJoCo: measure its centre of mass, find joint angles with IK, and drive the position motors. Usage: const duck = createDuck(mj); duck.stand(feet, com); duck.step(angles) */
import type { MainModule } from '@mujoco/mujoco';
import { JOINTS, duckXml } from './duckXml';

export type Vec3 = [number, number, number];
/** Where IK should put the centre of mass and the two foot sites (0 left, 1 right) in the world, and the heading of each sole (rad). */
export interface Goal { com: Vec3; feet: [Vec3, Vec3]; yaw?: [number, number] }

const HEAD = [5, 6, 7, 8];
// the leg has no joint that rolls the foot, so a sole may roll a little: with both soles held flat the body cannot move sideways
const W = { foot: 30, footTurn: 2, footRoll: 0.2, com: 30, trunk: 3, head: 2 }, DAMPING = 0.02, MOST = 0.1;
export const SLEW = 12;

type Mat = Float64Array | number[];
const mulT = (R: Mat, S: Mat) => { const out = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) out[3 * i + j] += R[3 * i + k] * S[3 * j + k]; return out; };
const turned = (R: number[], yaw: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [0, 1, 2].flatMap(j => [c * R[j] - s * R[3 + j]]).concat([0, 1, 2].map(j => s * R[j] + c * R[3 + j]), R.slice(6)); };
function log(R: number[]): Vec3 {
  const c = Math.max(-1, Math.min(1, (R[0] + R[4] + R[8] - 1) / 2)), a = Math.acos(c), v: Vec3 = [R[7] - R[5], R[2] - R[6], R[3] - R[1]];
  const k = a < 1e-6 ? 0.5 : a / (2 * Math.sin(a));
  return [k * v[0], k * v[1], k * v[2]];
}

function solveSym(M: number[], b: number[], n: number) {
  for (let j = 0; j < n; j++) {
    let d = M[j * n + j];
    for (let k = 0; k < j; k++) d -= M[j * n + k] ** 2;
    M[j * n + j] = Math.sqrt(Math.max(d, 1e-14));
    for (let i = j + 1; i < n; i++) { let s = M[i * n + j]; for (let k = 0; k < j; k++) s -= M[i * n + k] * M[j * n + k]; M[i * n + j] = s / M[j * n + j]; }
  }
  const y = [...b];
  for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) y[i] -= M[i * n + k] * y[k]; y[i] /= M[i * n + i]; }
  for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) y[i] -= M[k * n + i] * y[k]; y[i] /= M[i * n + i]; }
  return y;
}

export function createDuck(mj: MainModule, gains?: { kp?: number; kv?: number; forcerange?: number }) {
  const model = mj.MjModel.from_xml_string(duckXml(gains)), data = new mj.MjData(model), pose = new mj.MjData(model), nv = model.nv;
  const id = (type: number, name: string) => mj.mj_name2id(model, type, name);
  const feet = ['left_foot', 'right_foot'].map(n => id(mj.mjtObj.mjOBJ_SITE.value, n)), soles = ['left_sole', 'right_sole'].map(n => id(mj.mjtObj.mjOBJ_GEOM.value, n));
  const floor = id(mj.mjtObj.mjOBJ_GEOM.value, 'floor');
  const jnt = JOINTS.map(n => id(mj.mjtObj.mjOBJ_JOINT.value, n)), qadr = jnt.map(j => model.jnt_qposadr[j]), vadr = jnt.map(j => model.jnt_dofadr[j]);
  const low = jnt.map(j => model.jnt_range[2 * j] + 0.001), high = jnt.map(j => model.jnt_range[2 * j + 1] - 0.001);
  const force6 = new mj.DoubleBuffer(6), jp = new mj.DoubleBuffer(3 * nv), jr = new mj.DoubleBuffer(3 * nv);
  // orientation of each foot site when the robot stands straight: IK keeps the soles in it
  pose.qpos[2] = 0; pose.qpos[3] = 1; mj.mj_kinematics(model, pose);
  const zero = { xpos: Float64Array.from(pose.xpos as ArrayLike<number>), xquat: Float64Array.from(pose.xquat as ArrayLike<number>) };
  const flat = feet.map(s => Array.from(pose.site_xmat.slice(9 * s, 9 * s + 9) as ArrayLike<number>));
  let command = new Array(JOINTS.length).fill(0);

  function com(d = data): { at: Vec3; v: [number, number] } {
    mj.mj_comPos(model, d);
    mj.mj_jacSubtreeCom(model, d, jp, 1);
    const J = jp.GetView(), v = [0, 1].map(r => { let s = 0; for (let k = 0; k < nv; k++) s += J[r * nv + k] * d.qvel[k]; return s; }) as [number, number];
    return { at: [d.subtree_com[3], d.subtree_com[4], d.subtree_com[5]], v };
  }

  /** Joint angles that reach `goal`, starting from the measured pose. Returns them and the largest position error (m). */
  function ik(goal: Goal, iterations = 12, seed = data) {
    const d = pose;
    for (let i = 0; i < model.nq; i++) d.qpos[i] = seed.qpos[i];
    qadr.forEach((a, n) => { d.qpos[a] = Math.min(high[n], Math.max(low[n], d.qpos[a])); });
    let error = 0;
    for (let it = 0; it <= iterations; it++) {
      mj.mj_kinematics(model, d); mj.mj_comPos(model, d);
      const rows: number[][] = [], e: number[] = [];
      const add = (J: Float64Array, r: number, w: number, err: number) => { rows.push(Array.from(J.subarray(r * nv, r * nv + nv), v => w * v)); e.push(w * err); };
      error = 0;
      feet.forEach((s, k) => {
        mj.mj_jacSite(model, d, jp, jr, s);
        const P = jp.GetView(), Rj = jr.GetView(), at = d.site_xpos.slice(3 * s, 3 * s + 3), turn = log(mulT(turned(flat[k], goal.yaw?.[k] ?? 0), Array.from(d.site_xmat.slice(9 * s, 9 * s + 9) as ArrayLike<number>)));
        error = Math.max(error, Math.hypot(...[0, 1, 2].map(r => goal.feet[k][r] - at[r])));
        for (let r = 0; r < 3; r++) add(P, r, W.foot, goal.feet[k][r] - at[r]);
        for (let r = 0; r < 3; r++) add(Rj, r, r === 0 ? W.footRoll : W.footTurn, turn[r]);
      });
      mj.mj_jacSubtreeCom(model, d, jp, 1);
      const C = jp.GetView(), c = d.subtree_com.slice(3, 6);
      error = Math.max(error, Math.hypot(...[0, 1, 2].map(r => goal.com[r] - c[r])));
      for (let r = 0; r < 3; r++) add(C, r, W.com, goal.com[r] - c[r]);
      mj.mj_jacBody(model, d, jp, jr, 1);
      const B = jr.GetView(), R = Array.from(d.xmat.slice(9, 18) as ArrayLike<number>), up = log([R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]);
      for (let r = 0; r < 3; r++) add(B, r, W.trunk, up[r]);
      HEAD.forEach(n => { const row = new Array(nv).fill(0); row[vadr[n]] = W.head; rows.push(row); e.push(-W.head * d.qpos[qadr[n]]); });
      if (it === iterations) break;
      const M = new Array(nv * nv).fill(0), b = new Array(nv).fill(0);
      rows.forEach((row, r) => { for (let i = 0; i < nv; i++) { if (!row[i]) continue; b[i] += row[i] * e[r]; for (let j = 0; j < nv; j++) M[i * nv + j] += row[i] * row[j]; } });
      for (let i = 0; i < nv; i++) M[i * nv + i] += DAMPING ** 2;
      const dq = solveSym(M, b, nv).map(v => Math.max(-MOST, Math.min(MOST, v)));
      mj.mj_integratePos(model, d.qpos, dq, 1);
      qadr.forEach((a, n) => { d.qpos[a] = Math.min(high[n], Math.max(low[n], d.qpos[a])); });
      if (Math.max(...dq.map(Math.abs)) < 1e-6) break;
    }
    return { angles: qadr.map(a => d.qpos[a]), error };
  }

  return {
    model, data, feet, soles, qadr, JOINTS,
    /** Where every body is with all joints at zero and the base at the origin: duck.glb is drawn in this pose. */
    zero,
    get command() { return command; },
    com,
    ik,
    get time() { return data.time; },
    yaw(k: number) { const g = soles[k]; return Math.atan2(data.geom_xmat[9 * g + 3], data.geom_xmat[9 * g]); },
    site(k: number): Vec3 { return [data.site_xpos[3 * feet[k]], data.site_xpos[3 * feet[k] + 1], data.site_xpos[3 * feet[k] + 2]]; },
    /** Puts the robot at rest in the pose IK finds for `goal`, starting upright at `height`. */
    stand(goal: Goal, height = 0.25) {
      mj.mj_resetData(model, data);
      data.qpos[2] = height; data.qpos[3] = 1;
      const first = ik(goal, 200);
      for (let i = 0; i < model.nq; i++) data.qpos[i] = pose.qpos[i];
      command = first.angles;
      command.forEach((v, n) => { data.ctrl[n] = v; });
      mj.mj_forward(model, data);
      return first.error;
    },
    step(target: number[]) {
      const most = SLEW * model.opt.timestep;
      command = command.map((v, n) => v + Math.max(-most, Math.min(most, target[n] - v)));
      command.forEach((v, n) => { data.ctrl[n] = Math.min(high[n], Math.max(low[n], v)); });
      mj.mj_step(model, data);
    },
    contacts() {
      const on = [false, false];
      let other = false;
      const list = data.contact;
      for (let i = 0; i < data.ncon; i++) {
        const c = list.get(i)!, g = c.geom1 === floor ? c.geom2 : c.geom1;
        const k = soles.indexOf(g);
        if (k >= 0) on[k] = true; else other = true;
        c.delete();
      }
      list.delete();
      return { on, other };
    },
    /** Where the floor pushes on the soles, from the contact forces: the measured ZMP, and the total upward force (N). */
    cop(): { at: [number, number]; force: number } {
      const list = data.contact;
      let fz = 0, x = 0, y = 0;
      for (let i = 0; i < data.ncon; i++) {
        mj.mj_contactForce(model, data, i, force6);
        const c = list.get(i)!, f = force6.GetView(), up = f[0] * Math.abs(c.frame[2]);
        fz += up; x += up * c.pos[0]; y += up * c.pos[1];
        c.delete();
      }
      list.delete();
      return { at: fz > 1e-6 ? [x / fz, y / fz] : [NaN, NaN], force: fz };
    },
    delete() { [data, pose, model, jp, jr, force6].forEach(o => o.delete()); },
    tilt() { return Math.acos(Math.max(-1, Math.min(1, data.xmat[9 + 8]))); },
  };
}
