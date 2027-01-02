/** Sections 1 and 7: the whole robot in MuJoCo, to push. */
import loadMujoco from '@mujoco/mujoco';
import * as THREE from 'three';
import { axes, canvas, font, path, type Box } from '../../lib/canvas';
import { WHITE } from '../../lib/colors';
import { GROWS, SHRINKS, TILT, TORQUE, WHEEL } from './colors';
import { $, input } from '../../lib/dom';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import { TIMESTEP } from '../../lib/pineapple';
import { buildRobot, createScene, placeBodies } from '../../lib/robotScene';
import type { Point } from '../../lib/svg';
import { feedback, poles } from './lqr';
import { dampedGain, plainGain } from './panels';
import { MAX_TORQUE, damped } from './pendulum';
import { createSim } from './simulation';

const FALLEN = 0.9, WINDOW = 6, FIRST_PUSH = 20;
/** Damping of one wheel joint in the model file (Nm·s/rad), and the wheel radius (m). */
const DAMPING = 0.1, WHEEL_RADIUS = 0.07;

/** Section 7: at 1 m/s forward, the torque the speed term of K adds and the damping of both wheels takes, signed, and the largest pole of K on the model with damping. */
function drawLoss(K: number[]) {
  const { g, w } = canvas('loss'), added = -K[2], lost = -(2 * DAMPING) / WHEEL_RADIUS, k = (w - 250) / 9.2, zero = 190 + 3 * k;
  const rows: [string, number, string][] = [[t('speed term of K'), added, TORQUE], [t('damping torque'), lost, GROWS], [t('together'), added + lost, WHITE]];
  g.font = font(14); g.textBaseline = 'middle';
  g.strokeStyle = '#555'; g.lineWidth = 1; g.beginPath(); g.moveTo(zero, 2); g.lineTo(zero, 84); g.stroke();
  rows.forEach(([name, v, color], i) => {
    const y = 14 + i * 28;
    g.fillStyle = '#a3a3a3'; g.textAlign = 'right'; g.fillText(name, 110, y);
    g.fillStyle = color; g.fillRect(Math.min(zero, zero + k * v), y - 9, Math.abs(k * v), 18);
    g.textAlign = v < 0 ? 'right' : 'left'; g.fillText(`${v > 0 ? "+" : ""}${signed(v.toFixed(1))} Nm`, zero + k * v + (v < 0 ? -8 : 8), y);
  });
  const size = Math.max(...poles(K, damped).map(([re, im]) => Math.hypot(re, im)));
  g.fillStyle = size > 1 ? GROWS : SHRINKS; g.textAlign = 'left';
  g.fillText(t(`largest pole on the model with damping: ${size.toFixed(3)}`), 0, 100);
}

function drawHistory(id: string, history: Point[], time: number, most: number, ticks: number[], unit: string, color: string, note = '') {
  const { g, w, h } = canvas(id), box: Box = { l: 40, r: w - 8, t: 8, b: h - 8 }, X = (at: number) => box.r + ((box.r - box.l) * (at - time)) / WINDOW, Y = (v: number) => (box.t + box.b) / 2 - ((box.b - box.t) * v) / (2 * most);
  axes(g, box, [], ticks.map(v => [Y(v), signed(v) + unit]));
  g.beginPath(); g.rect(box.l, box.t - 2, box.r - box.l, box.b - box.t + 4);
  g.save(); g.clip();
  path(g, { color }, history.map(([at, v]) => [X(at), Y(v)]));
  g.restore();
  if (note) { g.font = font(14, '700'); g.fillStyle = GROWS; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(note, box.l + 6, box.t + 2); }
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
  const view = createScene($('view'), [0.35, -1.65, 0.5], [0, -0.076, 0.2]), fill = new THREE.DirectionalLight(0xffffff, 2.2), robot = buildRobot(view.scene), tilts: Point[] = [], wheels: Point[] = [], torques: Point[] = [];
  // the scene is lit from the other side; from here the robot moves to the right, as in the drawings
  fill.position.set(1.2, -1.6, 2.6);
  view.scene.add(fill);
  let testing = false, on = false, withDamping = false, down = false, owed = 0;

  const label = () => { document.querySelectorAll('.push').forEach(b => { b.textContent = t(down ? 'Stand up' : 'Push'); }); };
  const restart = () => { sim.restart(); tilts.length = wheels.length = torques.length = 0; down = false; label(); };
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
    open(test: boolean) { testing = test; $('robotTitle').textContent = t(test ? 'The whole robot, with the K from either model' : 'Push the robot, with the controller off or on'); choose(); restart(); },
    draw(passed: number) {
      for (owed = Math.min(0.1, owed + passed); owed >= TIMESTEP; owed -= TIMESTEP) {
        sim.step();
        if (down) continue;
        tilts.push([sim.time, (sim.state[1] * 180) / Math.PI]);
        wheels.push([sim.time, sim.state[0]]);
        torques.push([sim.time, sim.torque]);
      }
      const time = tilts.at(-1)?.[0] ?? 0;
      while (tilts.length && tilts[0][0] < time - WINDOW) { tilts.shift(); wheels.shift(); torques.shift(); }
      if (!down && Math.abs(sim.state[1]) > FALLEN) { down = true; sim.control = null; label(); }
      placeBodies(robot, sim.pose);
      view.render([sim.pose.pos[3], -0.076, 0.2]);
      if (!testing) return;
      // narrow enough to show the 3° of the back and forth; a fall runs off the top
      drawHistory('robotTilt', tilts, time, 8, [-5, 0, 5], '°', TILT, down ? t('fell') : '');
      drawHistory('robotWheel', wheels, time, 0.5, [-0.3, 0, 0.3], '', WHEEL);
      drawHistory('robotTorque', torques, time, MAX_TORQUE, [-7, 0, 7], '', TORQUE);
      drawLoss(withDamping ? dampedGain : plainGain);
    },
  };
}
