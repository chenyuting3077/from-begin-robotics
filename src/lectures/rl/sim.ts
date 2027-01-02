/** The Open Duck Mini in MuJoCo, run by a policy every 20 ms exactly as in training (scripts/rl/duck_env.py). */
import loadMujoco, { type MainModule, type MjData, type MjModel } from '@mujoco/mujoco';
import { link } from '../../lib/link';
import type { Policy } from './policy';

/** qpos addresses of the ten leg joints (left leg, then right leg), their qvel addresses, and their actuators. */
const QADR = [7, 8, 9, 10, 11, 16, 17, 18, 19, 20], VADR = [6, 7, 8, 9, 10, 15, 16, 17, 18, 19], ACT = [0, 1, 2, 3, 4, 9, 10, 11, 12, 13];
export const HOME = [0.002, 0.053, -0.63, 1.368, -0.784, -0.003, -0.065, 0.635, 1.379, -0.796];
export const ACTION_SCALE = 0.25, SUBSTEPS = 10, DT = 0.02, PERIOD = 0.5, OBS = 39;
const KP = 13.37, FORCE = 3.23, CONTACT = 0.012, FELL = Math.cos(0.9);
/** Half widths of the uniform noise of training, in the units of the observation. */
const NOISE = [...Array(3).fill(0.1 * 0.25), ...Array(3).fill(0.05), ...Array(10).fill(0.05), ...Array(10).fill(2.5 * 0.05), ...Array(13).fill(0)];

let module: Promise<{ mj: MainModule; xml: string }> | undefined;
export function loadDuck() {
  module ??= Promise.all([loadMujoco(), fetch(link('/open-duck-rl/duck.xml')).then(r => r.text())]).then(([mj, xml]) => ({ mj, xml }));
  return module;
}

export function random(seed: number) {
  let s = seed >>> 0 || 1;
  const uniform = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  return { uniform, normal: () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform()) };
}

/** What differs from the perfect simulation: each number scales or adds to the training values. */
export interface World {
  noise: number;
  /** Largest offset, drawn once per episode, of the gyroscope and the joint angles, in the units of the observation. */
  bias: number;
  /** Most steps of 20 ms that an action waits before it reaches the motors. */
  delay: number;
  motor: number;
}
export const PERFECT: World = { noise: 0, bias: 0, delay: 0, motor: 1 };

export interface Reward { track: number; yaw: number; upright: number; rate: number; torque: number; gait: number; pose: number; fall: number; total: number }

export class Duck {
  readonly model: MjModel;
  data: MjData;
  policy: Policy | null = null;
  sample = false;
  command = 0.15;
  world: World = { ...PERFECT };
  steps = 0;
  fallen = false;
  reward: Reward = { track: 0, yaw: 0, upright: 0, rate: 0, torque: 0, gait: 0, pose: 0, fall: 0, total: 0 };
  obs = new Float32Array(OBS);
  mean = new Float32Array(10);
  action = new Float32Array(10);
  /** The action that reached the motors in the last step: `action` of `lag` steps ago. */
  applied = new Float32Array(10);
  lag = 0;
  private last = new Float32Array(10);
  private prev = new Float32Array(10);
  private queue: Float32Array[] = [];
  private offset = new Float32Array(OBS);
  private phase0 = 0;
  private rng;

  constructor(readonly mj: MainModule, xml: string, seed = 1) {
    this.model = mj.MjModel.from_xml_string(xml);
    this.data = new mj.MjData(this.model);
    this.rng = random(seed);
    this.reset();
  }

  get time() { return this.steps * DT; }
  get x() { return this.data.qpos[0]; }

  /** Stiffness and torque limit of each motor, as a fraction of the model's, set by `randomize`. */
  private kp = new Float64Array(14).fill(1);
  private limit = new Float64Array(14).fill(1);
  private base?: { damping: Float64Array; friction: Float64Array; mass: Float64Array; floor: Float64Array };

  setMotor(scale: number) {
    const m = this.model;
    for (let i = 0; i < m.nu; i++) {
      m.actuator_gainprm[10 * i] = KP * scale * this.kp[i];
      m.actuator_biasprm[10 * i + 1] = -KP * scale * this.kp[i];
      m.actuator_forcerange[2 * i] = -FORCE * scale * this.limit[i];
      m.actuator_forcerange[2 * i + 1] = FORCE * scale * this.limit[i];
    }
  }

  /** Gives this duck its own numbers, each off by up to `spread` (0.2 is ±20 %), as in training; 0 restores the model. Returns the mean motor stiffness and the total mass. */
  randomize(spread: number) {
    const m = this.model, u = (lo: number, hi: number) => lo + (hi - lo) * this.rng.uniform();
    this.base ??= { damping: Float64Array.from(m.dof_damping), friction: Float64Array.from(m.dof_frictionloss), mass: Float64Array.from(m.body_mass), floor: Float64Array.from(m.geom_friction) };
    const b = this.base;
    for (let i = 0; i < m.nu; i++) { this.kp[i] = u(1 - spread, 1 + spread); this.limit[i] = u(1 - spread, 1); }
    for (let i = 6; i < m.nv; i++) { m.dof_damping[i] = b.damping[i] * u(1 - spread, 1 + spread); m.dof_frictionloss[i] = b.friction[i] * u(1 - spread, 1 + spread); }
    const floor = u(1 - spread, 1 + spread);
    for (let i = 0; i < m.ngeom; i++) m.geom_friction[3 * i] = b.floor[3 * i] * floor;
    let mass = 0;
    for (let i = 1; i < m.nbody; i++) { m.body_mass[i] = b.mass[i] * u(1 - spread, 1 + spread); mass += m.body_mass[i]; }
    this.setMotor(this.world.motor);
    return { stiffness: ACT.reduce((a, i) => a + this.kp[i], 0) / ACT.length, mass, floor };
  }

  reset() {
    const { mj, model } = this;
    this.data.delete();
    this.data = new mj.MjData(model);
    const q = this.data.qpos;
    q[2] = 0.16; q[3] = 1;
    QADR.forEach((a, i) => { q[a] = HOME[i] + (this.rng.uniform() - 0.5) * 0.1; });
    mj.mj_forward(model, this.data);
    this.steps = 0; this.fallen = false;
    this.phase0 = this.rng.uniform();
    this.last.fill(0); this.prev.fill(0); this.action.fill(0);
    this.queue = Array.from({ length: 4 }, () => new Float32Array(10));
    const w = this.world;
    this.lag = Math.floor(this.rng.uniform() * (w.delay + 1));
    this.offset.fill(0);
    for (const i of [0, 1, 2, ...Array.from({ length: 10 }, (_, k) => 6 + k)]) this.offset[i] = (2 * this.rng.uniform() - 1) * w.bias;
    this.setMotor(w.motor);
    this.observe();
  }

  get phase() { return (this.phase0 + this.time / PERIOD) % 1; }

  private observe() {
    const q = this.data.qpos, v = this.data.qvel, o = this.obs, [w, x, y, z] = [q[3], q[4], q[5], q[6]];
    o.set([v[3] * 0.25, v[4] * 0.25, v[5] * 0.25, -2 * (x * z - w * y), -2 * (y * z + w * x), -(1 - 2 * (x * x + y * y))]);
    QADR.forEach((a, i) => { o[6 + i] = q[a] - HOME[i]; });
    VADR.forEach((a, i) => { o[16 + i] = v[a] * 0.05; });
    o.set(this.last, 26);
    o[36] = this.command * 5;
    const still = this.command === 0, angle = 2 * Math.PI * this.phase;
    o[37] = still ? 0 : Math.sin(angle);
    o[38] = still ? 0 : Math.cos(angle);
    if (this.world.noise) for (let i = 0; i < OBS; i++) o[i] += this.world.noise * (2 * this.rng.uniform() - 1) * NOISE[i];
    for (let i = 0; i < OBS; i++) o[i] += this.offset[i];
  }

  push(speed: number, angle: number) {
    this.data.qvel[0] += speed * Math.cos(angle);
    this.data.qvel[1] += speed * Math.sin(angle);
  }

  step() {
    const { mj, model, data } = this;
    if (this.policy) {
      this.policy.act(this.obs, this.mean);
      for (let i = 0; i < 10; i++) this.action[i] = Math.max(-1, Math.min(1, this.mean[i] + (this.sample ? this.policy.std[i] * this.rng.normal() : 0)));
    } else this.action.fill(0);
    this.queue.unshift(Float32Array.from(this.action));
    this.queue.length = 4;
    const applied = this.queue[this.lag];
    this.applied.set(applied);
    ACT.forEach((a, i) => { data.ctrl[a] = HOME[i] + ACTION_SCALE * applied[i]; });
    for (const a of [5, 6, 7, 8]) data.ctrl[a] = 0;
    for (let k = 0; k < SUBSTEPS; k++) mj.mj_step(model, data);
    this.prev.set(this.last); this.last.set(this.action);
    this.steps++;
    this.score(applied);
    this.observe();
  }

  private score(applied: Float32Array) {
    const q = this.data.qpos, v = this.data.qvel, [w, x, y, z] = [q[3], q[4], q[5], q[6]];
    const R = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)];
    const vx = R[0] * v[0] + R[3] * v[1] + (2 * (x * z - w * y)) * v[2], vy = R[1] * v[0] + R[4] * v[1] + (2 * (y * z + w * x)) * v[2];
    const gx = -2 * (x * z - w * y), gy = -2 * (y * z + w * x), up = 1 - 2 * (x * x + y * y);
    let rate = 0, torque = 0, pose = 0;
    for (let i = 0; i < 10; i++) {
      rate += (this.last[i] - this.prev[i]) ** 2;
      const tau = Math.max(-FORCE, Math.min(FORCE, (HOME[i] + ACTION_SCALE * applied[i] - q[QADR[i]]) * KP));
      torque += tau * tau;
    }
    for (const i of [0, 1, 5, 6]) pose += (q[QADR[i]] - HOME[i]) ** 2;
    const s = Math.sin(2 * Math.PI * this.phase), feet = this.feet();
    const swing = this.command === 0 ? [false, false] : [s > 0.1, s < -0.1];
    const r: Reward = {
      track: 2 * Math.exp(-((vx - this.command) ** 2 + vy ** 2) / 0.01),
      yaw: 0.5 * Math.exp(-(v[5] ** 2) / 0.1),
      upright: -2 * (gx * gx + gy * gy),
      rate: -0.02 * rate,
      torque: -2e-4 * torque,
      gait: 0.5 * ((feet[0] !== swing[0] ? 1 : 0) + (feet[1] !== swing[1] ? 1 : 0)) / 2,
      pose: -0.5 * pose,
      fall: 0, total: 0,
    };
    this.fallen = up < FELL || q[2] < 0.09;
    if (this.fallen) r.fall = -2;
    r.total = r.track + r.yaw + r.upright + r.rate + r.torque + r.gait + r.pose + r.fall;
    this.reward = r;
  }

  /** Whether each foot (left, right) touches the ground: its sole is lower than 12 mm. */
  feet() {
    const p = this.data.site_xpos;
    return [p[3 * 1 + 2] < CONTACT, p[3 * 2 + 2] < CONTACT];
  }
}
