/** Two copies of the robot of lecture 1, held by its base, that differ only in how they are simulated. Usage: const pair = createPair(mj); pair.show(SHAKE); pair.draw(passed). */
import type { MainModule, MjData, MjModel } from '@mujoco/mujoco';
import { $ } from '../../lib/dom';
import { t } from '../../lib/i18n';
import { TIMESTEP, robotXml } from '../../lib/pineapple';
import { buildRobot, createScene, placeBodies } from '../../lib/robotScene';
import { TARGET } from '../model-and-pd/robot';
import { SPAN, type Track } from './calf';

/** `inside` puts the PD controller into the model, so that MuJoCo computes the torque from the speed of now. */
interface Setup { name: string; h: number; integrator: 'Euler' | 'implicitfast'; inside: boolean }
export type Comparison = [Setup, Setup];
export const SHAKE: Comparison = [{ name: 'Time step 5 ms', h: 0.005, integrator: 'Euler', inside: false }, { name: 'Time step 20 ms', h: 0.02, integrator: 'Euler', inside: false }];
const KP = 20, KD = 1;

const xml = ({ h, integrator, inside }: Setup) => {
  const timed = robotXml(false).replace(`timestep="${TIMESTEP}"`, `timestep="${h}" integrator="${integrator}"`);
  return inside ? timed.replace(/<motor (name="\w+" joint="\w+") ctrlrange="(\S+ \S+)"\/>/g, `<position $1 kp="${KP}" kv="${KD}" forcerange="$2"/>`) : timed;
};

export function createPair(mj: MainModule) {
  const boxes = [$('robotA'), $('robotB')].map(box => {
    const view = createScene(box, [0.5, 1.3, 0.72], [-0.02, -0.076, 0.62], 0.2);
    return { box, view, bodies: buildRobot(view.scene) };
  });
  const models = new Map<Setup, MjModel>(), tracks = new Map<string, Track>();
  let running: { setup: Setup; model: MjModel; data: MjData; owed: number }[] = [];

  const restart = () => {
    running.forEach(r => { r.data.delete(); r.data = new mj.MjData(r.model); r.owed = 0; mj.mj_forward(r.model, r.data); });
  };
  const step = ({ setup, model, data }: { setup: Setup; model: MjModel; data: MjData }) => {
    const s = data.sensordata;
    TARGET.forEach((q, i) => { data.ctrl[i] = setup.inside ? q : KP * (q - s[i]) - KD * s[6 + i]; });
    mj.mj_step(model, data);
  };
  return {
    /** The left calf with time step h, controlled as in SHAKE, or by MuJoCo with implicitfast. The model lists the right leg first; sensors and motors list the left leg first. */
    track(h: number, inside = false): Track {
      const id = `${h} ${inside}`, known = tracks.get(id);
      if (known) return known;
      const setup: Setup = { name: '', h, integrator: inside ? 'implicitfast' : 'Euler', inside }, model = mj.MjModel.from_xml_string(xml(setup)), data = new mj.MjData(model), made: Track = { h, angle: [], speed: [], used: [], torque: [], pose: [] };
      mj.mj_forward(model, data);
      for (let k = 0; k <= Math.round(SPAN / h); k++) {
        made.angle.push((data.qpos[4] * 180) / Math.PI);
        made.speed.push(data.qvel[4]);
        made.used.push(inside ? data.qvel[4] : data.sensordata[7]);
        step({ setup, model, data });
        made.torque.push(data.actuator_force[1]);
        // mj_step leaves the body poses of the start of the step
        made.pose.push({ pos: data.xpos.slice(), quat: data.xquat.slice() });
      }
      data.delete(); model.delete();
      tracks.set(id, made);
      return made;
    },
    show(pair: Comparison) {
      running.forEach(r => r.data.delete());
      running = pair.map((setup, i) => {
        const model = models.get(setup) ?? mj.MjModel.from_xml_string(xml(setup));
        models.set(setup, model);
        boxes[i].box.querySelector('h3')!.textContent = t(setup.name);
        return { setup, model, data: new mj.MjData(model), owed: 0 };
      });
      restart();
    },
    draw(passed: number) {
      running.forEach((r, i) => {
        for (r.owed += passed; r.owed >= r.setup.h; r.owed -= r.setup.h) step(r);
        placeBodies(boxes[i].bodies, { pos: r.data.xpos, quat: r.data.xquat });
        boxes[i].view.render([-0.02, -0.076, 0.62]);
      });
    },
  };
}
