/** Sections 1 and 7: the whole robot in MuJoCo, to push. */
import loadMujoco from '@mujoco/mujoco';
import * as THREE from 'three';
import { axes, canvas, font, path, type Box } from '../../lib/canvas';
import { GROWS, TILT, TORQUE } from './colors';
import { $, input } from '../../lib/dom';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import { TIMESTEP } from '../../lib/pineapple';
import { buildRobot, createScene, placeBodies } from '../../lib/robotScene';
import type { Point } from '../../lib/svg';
import { feedback } from './lqr';
import { dampedGain, plainGain } from './panels';
import { MAX_TORQUE } from './pendulum';
import { createSim } from './simulation';

const FALLEN = 0.9, WINDOW = 6, FIRST_PUSH = 20;
/** Damping of one wheel joint in the model file (Nm·s/rad), and the wheel radius (m). */
const DAMPING = 0.1, WHEEL_RADIUS = 0.07;

/** Section 7: at 1 m/s, the torque the damping of both wheels takes, against the torque K adds for that speed. */
function drawLoss() {
  const { g, w, h } = canvas('loss'), lost = (2 * DAMPING) / WHEEL_RADIUS, added = Math.abs(plainGain[2]), k = (w - 230) / lost, rows: [string, number, string][] = [[t('damping torque'), lost, GROWS], [t('speed term of K'), added, TORQUE]];
  g.font = font(14); g.textBaseline = 'middle';
  rows.forEach(([name, v, color], i) => {
    const y = 16 + i * 30;
    g.fillStyle = '#a3a3a3'; g.textAlign = 'right'; g.fillText(name, 120, y);
    g.fillStyle = color; g.fillRect(130, y - 9, k * v, 18);
    g.textAlign = 'left'; g.fillText(`${v.toFixed(1)} Nm`, 138 + k * v, y);
  });
}

function drawHistory(id: string, history: Point[], time: number, most: number, ticks: number[], unit: string, color: string) {
  const { g, w, h } = canvas(id), box: Box = { l: 48, r: w - 8, t: 8, b: h - 8 }, X = (at: number) => box.r + ((box.r - box.l) * (at - time)) / WINDOW, Y = (v: number) => (box.t + box.b) / 2 - ((box.b - box.t) * v) / (2 * most);
  axes(g, box, [], ticks.map(v => [Y(v), signed(v) + unit]));
  g.beginPath(); g.rect(box.l, box.t - 2, box.r - box.l, box.b - box.t + 4);
  g.save(); g.clip();
  path(g, { color }, history.map(([at, v]) => [X(at), Y(v)]));
  g.restore();
}

export async function createRobotPanel() {
  let sim: ReturnType<typeof createSim>;
  try {
    sim = createSim(await loadMujoco());
  } catch (e) {
    $('msg').textContent = t('The simulation could not start. Reload the page, or try another browser.');
    throw e;
  }
  $('msg').remove();
  const view = createScene($('view'), [0.35, -1.65, 0.5], [0, -0.076, 0.2]), fill = new THREE.DirectionalLight(0xffffff, 2.2), robot = buildRobot(view.scene), tilts: Point[] = [], torques: Point[] = [];
  // the scene is lit from the other side; from here the robot moves to the right, as in the drawings
  fill.position.set(1.2, -1.6, 2.6);
  view.scene.add(fill);
  let testing = false, on = false, withDamping = false, down = false, owed = 0;

  const label = () => { document.querySelectorAll('.push').forEach(b => { b.textContent = t(down ? 'Stand up' : 'Push'); }); };
  const restart = () => { sim.restart(); tilts.length = torques.length = 0; down = false; label(); };
  const choose = () => {
    const K = testing && !withDamping ? plainGain : testing || on ? dampedGain : null;
    sim.control = K && (x => feedback(K, x));
    $('forcev').textContent = `${input('force').value} N`;
    $('off').setAttribute('aria-pressed', String(!on));
    $('on').setAttribute('aria-pressed', String(on));
    $('plain').setAttribute('aria-pressed', String(!withDamping));
    $('damped').setAttribute('aria-pressed', String(withDamping));
  };
  document.querySelectorAll<HTMLElement>('.push').forEach(b => {
    b.onclick = () => { if (down) restart(); else sim.push(testing ? +input('force').value : FIRST_PUSH); };
  });
  $('plain').onclick = () => { withDamping = false; choose(); restart(); };
  $('damped').onclick = () => { withDamping = true; choose(); restart(); };
  input('force').oninput = choose;
  $('off').onclick = () => { on = false; choose(); restart(); };
  $('on').onclick = () => { on = true; choose(); restart(); };
  choose();
  label();

  return {
    /** Shows the first experiment, or the test of section 7. */
    open(test: boolean) { testing = test; choose(); restart(); },
    draw(passed: number) {
      for (owed = Math.min(0.1, owed + passed); owed >= TIMESTEP; owed -= TIMESTEP) {
        sim.step();
        if (down) continue;
        tilts.push([sim.time, (sim.state[1] * 180) / Math.PI]);
        torques.push([sim.time, sim.torque]);
      }
      const time = tilts.at(-1)?.[0] ?? 0;
      while (tilts.length && tilts[0][0] < time - WINDOW) { tilts.shift(); torques.shift(); }
      if (!down && Math.abs(sim.state[1]) > FALLEN) { down = true; sim.control = null; label(); }
      placeBodies(robot, sim.pose);
      view.render([sim.pose.pos[3], -0.076, 0.2]);
      if (!testing) return;
      drawHistory('robotTilt', tilts, time, 20, [-20, 0, 20], '°', TILT);
      drawHistory('robotTorque', torques, time, MAX_TORQUE, [-7, 0, 7], '', TORQUE);
      drawLoss();
    },
  };
}
