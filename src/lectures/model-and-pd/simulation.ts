import type { MainModule, MjModel } from '@mujoco/mujoco';
import { TIMESTEP, robotXml } from '../../lib/pineapple';
import type { Pose } from '../../lib/robotScene';
import { LEGS, TARGET } from './robot';

/** `off` sends no commands; `joints` holds the leg pose; `tilt` also turns the wheels against the tilt. */
export type Mode = 'off' | 'joints' | 'tilt';
const WHEEL_RADIUS = 0.07, WHEEL_LIMIT = 3.69, AXLE = 5, RAD = Math.PI / 180;
const SETTLE = 5;
/** The push acts on the base for this long, in seconds. */
const PUSH = 0.1;

export function createSim(mj: MainModule) {
  const welded = mj.MjModel.from_xml_string(robotXml(false)), loose = mj.MjModel.from_xml_string(robotXml(true));
  let model = welded, data = new mj.MjData(welded), steps = 0, from = 0, pushed = 0;
  const use = (m: MjModel) => { data.delete(); model = m; data = new mj.MjData(m); steps = pushed = 0; };
  // The joint tree starts with the right leg, the actuators with the left.
  const pose = (at: number, angles: number[] = TARGET) => angles.forEach((q, i) => { data.qpos[at + (i + 3) % 6] = q; });
  /** Joint angles once the legs carry the weight. */
  let loaded = TARGET;
  const sim = {
    mode: 'off' as Mode, kp: 0, kd: 0, tiltKp: 0, tiltKd: 0, target: 0,
    get time() { return steps * TIMESTEP; },
    get calf(): number { return data.sensordata[1]; },
    get torque(): ArrayLike<number> { return data.actuator_force; },
    get pose(): Pose { return { pos: data.xpos, quat: data.xquat }; },
    /** Torque of the left wheel over its limit. */
    get wheelTorque(): number { return data.actuator_force[2] / WHEEL_LIMIT; },
    get com(): number[] { return [...data.subtree_com.slice(3, 6)]; },
    /** Tilt of the body in degrees, positive forward, as the IMU measures it. */
    get tilt(): number { const [w, x, y, z] = data.sensordata.slice(18, 22); return Math.asin(2 * (w * y - z * x)) / RAD; },
    get rolled(): number { return data.xpos[3 * AXLE] - from; },

    /** The base held in the air, with the legs hanging or in the target pose. */
    hang(target = false) {
      use(welded);
      if (target) pose(0);
      mj.mj_forward(model, data);
    },

    /** On the wheels in the target pose, with the body tilted forward by some degrees. */
    stand(tilt = 0, angles = TARGET) {
      use(loose);
      pose(7, angles);
      data.qpos[3] = Math.cos(tilt * RAD / 2);
      data.qpos[5] = Math.sin(tilt * RAD / 2);
      mj.mj_forward(model, data);
      data.qpos[2] += WHEEL_RADIUS - data.xpos[3 * AXLE + 2];
      mj.mj_forward(model, data);
      from = data.xpos[3 * AXLE];
    },

    /** Standing still at a tilt, with the legs bent by the weight. */
    lean(tilt: number) { sim.stand(tilt, loaded); },

    push(newton: number) { pushed = Math.round(PUSH / TIMESTEP); data.xfrc_applied[6] = newton; },

    step() {
      const s = data.sensordata, ctrl = data.ctrl, { mode } = sim;
      const { kp, kd } = model === loose ? LEGS : sim;
      TARGET.forEach((q, i) => {
        ctrl[i] = mode === 'off' ? 0
          : mode === 'tilt' && i % 3 === 2 ? -(sim.tiltKp * (sim.target - sim.tilt) * RAD - sim.tiltKd * s[23])
          : kp * (q - s[i]) - kd * s[6 + i];
      });
      if (pushed-- <= 0) data.xfrc_applied[6] = 0;
      mj.mj_step(model, data);
      steps++;
    },

    /** Lets the robot stand for a while, to find how far its weight bends the legs. */
    settle() {
      sim.stand();
      sim.mode = 'tilt';
      for (let i = 0; i < SETTLE / TIMESTEP; i++) sim.step();
      loaded = TARGET.map((q, i) => i % 3 === 2 ? q : data.sensordata[i]);
    },

    targetPose(): Pose {
      sim.hang(true);
      return { pos: [...data.xpos], quat: [...data.xquat] };
    },
  };
  return sim;
}
