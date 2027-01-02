/** The whole loop on the Open Duck: footsteps, MPC, IK, position motors and MuJoCo, with the feet measured. Usage: const walk = createWalk(mj); walk.tick() */
import type { MainModule } from '@mujoco/mujoco';
import { swing } from '../walking/gait';
import { mpc, type Plan } from './mpc';
import { DT, DUCK_GAIT, schedule, type DuckGait, type Point, type State } from './plan';
import { createDuck, type Vec3 } from './robot';

/** The foot site sits behind the middle of the sole and above its bottom (m); the plan works with the middle of the sole on the floor. */
export const SITE_BEHIND = 0.0128, SITE_UP = 0.0026;
export const IK_EVERY = 5, MPC_EVERY = 10;

export interface Options {
  gait?: DuckGait;
  anchor?: boolean;
  stance?: boolean;
  measureBody?: boolean;
  N?: number;
  gains?: { kp?: number; kv?: number; forcerange?: number };
}

export interface Sample {
  t: number;
  com: Vec3; goal: Point;
  zmp: Point; cop: Point;
  feet: Point[]; soles: [Point, Point]; on: boolean[];
  /** Knee of the right leg: angle asked by IK and measured (rad), and its torque (Nm). */
  knee: [number, number, number];
  tilt: number; yaw: number;
}

export function createWalk(mj: MainModule, { gait = DUCK_GAIT, anchor: moveFeet = true, stance = true, measureBody = false, N = 25, gains }: Options = {}) {
  const s = schedule(gait), duck = createDuck(mj, gains), control = mpc(s, N);
  let anchor: Point = [0, 0], lastK = -2, lifted: Vec3 | undefined;
  const place = (j: number): Point => s.foothold(j, anchor);
  const side = (j: number) => ((j % 2) + 2) % 2;

  function feetAt(t: number): [Vec3, Vec3] {
    const { k, into } = s.phase(t), out: Vec3[] = [];
    const at = (j: number): Vec3 => { const p = place(j); return [p[0] - SITE_BEHIND, p[1], SITE_UP]; };
    if (k < 0) { out[1] = at(-1); out[0] = at(0); return out as [Vec3, Vec3]; }
    out[side(k)] = at(k);
    if (into < gait.single) {
      const { along, up } = swing(into / gait.single, gait.lift), a = lifted ?? at(k - 1), b = at(k + 1);
      out[side(k + 1)] = [a[0] + along * (b[0] - a[0]), a[1] + along * (b[1] - a[1]), SITE_UP + up];
    } else out[side(k + 1)] = at(k + 1);
    return out as [Vec3, Vec3];
  }

  const standError = duck.stand({ com: [0, 0, gait.height], feet: feetAt(0) });
  let ticks = 0, plan: Plan | undefined, planAt = 0, model: State = [0, 0, 0, 0], fell = '', asked = duck.command.slice(), ikError = 0, shoveUntil = 0, shove = 0;
  /** Computer time spent in each part (ms). */
  const cost = { mpc: 0, ik: 0, physics: 0 };
  const clock = () => performance.now();
  const log: Sample[] = [];

  function bodyOnPlan(t: number): Point {
    if (!plan) return [0, 0];
    const u0 = Math.min((t - planAt) / DT + 1, plan.body.length - 1), i = Math.floor(u0), u = u0 - i, a = plan.body[i], b = plan.body[Math.min(i + 1, plan.body.length - 1)];
    return [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];
  }
  const sole = (k: number): Point => { const p = duck.site(k); return [p[0] + SITE_BEHIND, p[1]]; };

  return {
    duck, standError, schedule: s, place, log,
    get time() { return duck.time; },
    get plan() { return plan; },
    /** Where MPC starts from: its own prediction, moved with the footholds. */
    get start(): Point { return [model[0], model[1]]; },
    /** How far the footholds have moved from where the footsteps first put them. */
    get shift(): Point { return anchor; },
    get fell() { return fell; },
    get ikError() { return ikError; },
    cost,
    /** After a fall: one physics step with the motors holding their last angles. */
    coast() { duck.step(asked); },
    /** Pushes the trunk to the left with `newtons` for 0.1 s. */
    shove(newtons: number) { shove = newtons; shoveUntil = duck.time + 0.1; },
    tick() {
      if (fell) return;
      const t = ticks * duck.model.opt.timestep, { k } = s.phase(t);
      if (k !== lastK && k >= 0) {
        if (moveFeet) {
          // the foot that carries now stays where it really landed: the footholds, and the body planned between them, move with it
          const at = sole(side(k)), nominal = place(k), moved = [at[0] - nominal[0], at[1] - nominal[1]];
          anchor = [anchor[0] + moved[0], anchor[1] + moved[1]];
          model = [model[0] + moved[0], model[1] + moved[1], model[2], model[3]];
        }
        lifted = duck.site(side(k + 1));
      }
      lastK = k;
      let t0 = clock();
      if (ticks % MPC_EVERY === 0) {
        const { at, v } = duck.com();
        plan = control(measureBody ? [at[0], at[1], v[0], v[1]] : model, t, place); planAt = t;
        model = [plan.body[1][0], plan.body[1][1], plan.speed[1][0], plan.speed[1][1]];
        const t1 = clock(); cost.mpc += t1 - t0; t0 = t1;
      }
      if (ticks % IK_EVERY === 0) {
        const c = bodyOnPlan(t), feet = feetAt(t), yaw: [number, number] = [0, 0];
        if (stance) {
          const { on } = duck.contacts();
          for (const [j] of s.feetAt(t, j => [j, 0])) { const f = side(j); if (on[f]) { const at = duck.site(f); feet[f] = [at[0], at[1], SITE_UP]; yaw[f] = duck.yaw(f); } }
        }
        const r = duck.ik({ com: [c[0], c[1], gait.height], feet, yaw });
        asked = r.angles; ikError = r.error;
        const t1 = clock(); cost.ik += t1 - t0; t0 = t1;
      }
      duck.data.xfrc_applied[7] = duck.time < shoveUntil ? shove : 0;
      duck.step(asked);
      cost.physics += clock() - t0;
      ticks++;
      const { at } = duck.com(), { on } = duck.contacts(), tilt = duck.tilt();
      if (ticks % 5 === 0) {
        const knee = duck.JOINTS.indexOf('right_knee');
        log.push({
          t: duck.time, com: at, goal: bodyOnPlan(t), zmp: plan!.push[0], cop: duck.cop().at, tilt, yaw: duck.yaw(0), on,
          feet: s.feetAt(t, place), soles: [sole(0), sole(1)],
          knee: [asked[knee], duck.data.qpos[duck.qadr[knee]], duck.data.actuator_force[knee]],
        });
      }
      if (tilt > Math.PI / 6 || at[2] < 0.65 * gait.height) fell = duck.time.toFixed(2);
    },
  };
}
