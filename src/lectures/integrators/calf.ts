/** The calf of the robot in section 1, simulated with a chosen step and with a very short one: the figure of section 2. */
import { axes, canvas, disc, font, path, segment, type Box } from '../../lib/canvas';
import { GREY, ORANGE, YELLOW } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import { buildRobot, createScene, placeBodies, type Pose, type Vec3 } from '../../lib/robotScene';
import type { Point } from '../../lib/svg';
import { TARGET } from '../model-and-pd/robot';

/** One entry per step: the angle (degrees), the speed (rad/s) and the pose at its start, the speed that its torque uses, and the torque that it holds (Nm). */
export interface Track { h: number; angle: number[]; speed: number[]; used: number[]; torque: number[]; pose: Pose[] }
/** 0.1 ms moves the reference by less than 1°. */
export const STEPS = [0.005, 0.01, 0.015, 0.02], REFERENCE = 0.0005, SPAN = 0.4;
const GOAL = (TARGET[1] * 180) / Math.PI;

export const chosenStep = () => STEPS[+input('cdt').value];
export const listStep = () => { $('cdtv').textContent = `${chosenStep() * 1000} ms`; };

const SLOWER = 10, REST = 1, LOOK: Vec3 = [0.01, -0.076, 0.61];
/** Robots that replay the recorded tracks in slow motion, one in each box. */
export function createReplay(boxes: string[]) {
  const views = boxes.map(id => {
    const box = $(id);
    const view = createScene(box, [0.45, 1.09, 0.69], LOOK, 0.2, 1);
    return { box, view, bodies: buildRobot(view.scene) };
  });
  let time = 0;
  return {
    restart() { time = 0; },
    /** Shows the poses, and returns the time in the simulation. */
    draw(passed: number, tracks: Track[]) {
      time = (time + passed) % (SPAN * SLOWER + REST);
      const now = Math.min(SPAN, time / SLOWER);
      tracks.forEach(({ h, pose }, i) => {
        views[i].box.querySelector('h3')!.textContent = t(`step ${h * 1000} ms`);
        placeBodies(views[i].bodies, pose[Math.floor(now / h + 1e-6)]);
        views[i].view.render(LOOK);
      });
      return now;
    },
  };
}

export function drawCalf(run: Track, reference: Track, now: number) {
  const { g, w, h } = canvas('calfPlot'), l = 48, r = w - 18, middle = h * 0.62;
  const top: Box = { l, r, t: 66, b: middle - 30 }, low: Box = { l, r, t: middle + 26, b: h - 44 };
  const X = (s: number) => l + (s / SPAN) * (r - l);
  const A = (v: number) => top.t - (v / 180) * (top.b - top.t), U = (v: number) => low.t + ((25 - v) / 50) * (low.b - low.t);
  const orange = { color: ORANGE }, grey = { color: GREY };
  const angles = (track: Track) => track.angle.map((v, k): Point => [X(k * track.h), A(v)]);
  const stairs = (track: Track) => track.torque.slice(0, -1).flatMap((v, k): Point[] => [[X(k * track.h), U(v)], [X((k + 1) * track.h), U(v)]]);

  // legend
  g.font = font(14); g.textBaseline = 'middle'; g.textAlign = 'left';
  let x = 0;
  for (const [name, color] of [['step 0.5 ms (reference)', GREY], [`step ${Math.round(run.h * 1000)} ms`, ORANGE], ['error', YELLOW]]) {
    const size = name === 'error' ? 12 : 3;
    g.fillStyle = color; g.fillRect(x, 16 - size / 2, 16, size);
    g.fillStyle = '#d9d9d9'; g.fillText(t(name), x + 22, 16);
    x += 22 + g.measureText(t(name)).width + 20;
  }

  // angle
  const times = [0, 100, 200, 300, 400].map((ms): [number, number] => [X(ms / 1000), ms]);
  g.font = font(12);
  axes(g, top, [], [0, -60, -120, -180].map(v => [A(v), signed(v)]));
  const [a, b] = [angles(run), angles(reference)];
  g.save();
  g.beginPath(); g.rect(l, 0, r - l, h); g.clip();
  g.globalAlpha = 0.55; g.fillStyle = YELLOW;
  g.beginPath(); [...a, ...b.slice().reverse()].forEach(p => g.lineTo(...p)); g.fill();
  g.globalAlpha = 1;
  path(g, { color: '#8a8a8a', implicit: true }, [[l, A(GOAL)], [r, A(GOAL)]], 1);
  path(g, grey, b, 3);
  path(g, orange, a);
  g.restore();
  g.fillStyle = ORANGE;
  a.forEach(p => disc(g, p, Math.min(4, run.h * 300)));

  // torque
  axes(g, low, times, [20, 0, -20].map(v => [U(v), signed(v)]));
  g.strokeStyle = '#666'; segment(g, [l, U(0)], [r, U(0)]);
  path(g, grey, stairs(reference), 3);
  path(g, orange, stairs(run));

  g.strokeStyle = '#fff'; g.lineWidth = 1;
  segment(g, [X(now), top.t], [X(now), low.b]);

  g.fillStyle = GREY; g.textAlign = 'center'; g.textBaseline = 'top';
  g.fillText(t('time (ms)'), (l + r) / 2, low.b + 26);
  g.font = font(14); g.fillStyle = '#d9d9d9'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(t('angle of the calf (°)'), 0, top.t - 14);
  g.fillText(t('motor torque of the calf (Nm)'), 0, low.t - 14);
  g.textAlign = 'right'; g.fillStyle = GREY; g.font = font(12);
  g.fillText(t('dashed: target'), r, top.t - 14);
}
