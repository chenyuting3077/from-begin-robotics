/** Sections 1, 9 and 11: the robot in 3D with its joint angles, the angles against time, and the saved samples. */
import * as THREE from 'three';
import { axes, canvas, disc, path, segment, type Box } from '../../lib/canvas';
import { $, input } from '../../lib/dom';
import { label } from '../../lib/figure';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import { num } from '../../lib/lectures';
import { createScene } from '../../lib/robotScene';
import type { Point } from '../../lib/svg';
import { loadDuck } from '../walking/duck';
import { HEIGHT, stepTime, walk, type Gait } from '../walking/gait';
import { legPose } from '../walking/legs';
import { SHOWN, SLOW } from '../walking/panels';
import { ERROR, JOINT, ROOM } from './colors';
import { degrees } from './panels';

type Mode = 'goal' | 'whole' | 'saved';
const NAMES = ['hip pitch', 'knee', 'ankle'], KNEE_LIMIT = 90, RATE = 50, FRAMES = 40, SAVED: Gait = { ...SHOWN, lift: 0.01 };

/** Roll, hip, knee and ankle of leg `i`, positive forward as in section 3; the sole stays flat. */
function angles(gait: Gait, t: number, i: number) {
  const { roll, thigh, shank } = legPose(walk(gait, t), i);
  return [-roll, -thigh, thigh - shank, shank];
}

export function createRobotPanel() {
  // wide enough at every panel size that the head and both feet stay in view
  const view = createScene($('view'), [0.55, -1.15, 0.38], [0, 0, 0.17], 0, 0.75), fill = new THREE.DirectionalLight(0xffffff, 1.4);
  fill.position.set(0.6, -1.5, 1);
  view.scene.add(fill);
  let duck: Awaited<ReturnType<typeof loadDuck>> | undefined, tags: HTMLElement[] = [];
  let mode: Mode = 'goal', time = 0, playing = false;
  loadDuck(view.scene).then(loaded => {
    $('msg').remove();
    duck = loaded;
    tags = duck.joints.map(joint => view.tag('', joint));
    showTags();
  }, e => { $('msg').textContent = t('The robot could not be loaded. Reload the page.'); throw e; });
  const showTags = () => tags.forEach(tag => { tag.hidden = mode === 'saved'; });

  const gait = (): Gait => (mode === 'whole' ? { ...SHOWN, lift: +input('lift').value / 100 } : mode === 'saved' ? SAVED : SHOWN);
  const showLift = () => {
    const chosen: Gait = { ...SHOWN, lift: +input('lift').value / 100 }, most = Math.max(...Array.from({ length: 200 }, (_, n) => (angles(chosen, (n / 100) * stepTime(chosen), 1)[2] * 180) / Math.PI));
    $('liftv').textContent = `${input('lift').value} cm`;
    $('wholeNow').textContent = t(most > KNEE_LIMIT ? `The knee must bend to ${most.toFixed(0)}°, past its limit of ${KNEE_LIMIT}°.` : `The knee bends to ${most.toFixed(0)}° at most, within its limit of ${KNEE_LIMIT}°.`);
  };
  const showFrame = () => {
    const n = +input('frame').value, at = n / RATE, { body, feet } = walk(SAVED, at), dt = 1 / RATE;
    $('framev').textContent = `${n}`;
    $('savedBody').textContent = [body.x, body.y, HEIGHT].map(v => signed((100 * v).toFixed(1))).join(', ') + ' cm';
    const now = [0, 1].map(i => angles(SAVED, at, i)), near = (k: number) => [0, 1].map(i => angles(SAVED, (n + k) / RATE, i));
    // the first and the last sample use the three nearest samples, as the course does
    const rate = (i: number, j: number) => n === 0 ? (-3 * now[i][j] + 4 * near(1)[i][j] - near(2)[i][j]) / (2 * dt)
      : n === FRAMES ? (3 * now[i][j] - 4 * near(-1)[i][j] + near(-2)[i][j]) / (2 * dt) : (near(1)[i][j] - near(-1)[i][j]) / (2 * dt);
    ['roll', 'hip', 'knee', 'ankle'].forEach((name, j) => [0, 1].forEach(i => {
      $(`${name}${i}`).textContent = degrees(now[i][j]);
      $(`${name}Speed${i}`).textContent = `${degrees(rate(i, j))}/s`;
    }));
    [0, 1].forEach(i => { $(`down${i}`).textContent = t(feet[i].down ? 'yes' : 'no'); });
  };
  const play = (on: boolean) => { playing = on; $('play').textContent = t(on ? 'Pause' : 'Play'); };
  input('lift').oninput = showLift;
  input('frame').oninput = () => { play(false); showFrame(); };
  $('play').onclick = () => { play(!playing); time = +input('frame').value / RATE; };
  showLift(); showFrame();

  function drawAngles() {
    const { g, w, h } = canvas('anglesFig'), box: Box = { l: 46, r: w - 86, t: 10, b: h - 40 }, g0 = gait(), span = 2 * stepTime(g0), from = Math.floor(time / span) * span;
    const X = (t: number) => box.l + ((box.r - box.l) * t) / span, Y = (v: number) => box.b - ((box.b - box.t) * (v + 90)) / 230;
    axes(g, box, [0, 0.1, 0.2, 0.3, 0.4].map(t => [X(t), `${t} s`]), [-90, -45, 0, 45, 90].map(v => [Y(v), `${signed(v)}°`]));
    g.strokeStyle = ERROR; g.lineWidth = 1.5; g.setLineDash([6, 5]); segment(g, [box.l, Y(KNEE_LIMIT)], [box.r, Y(KNEE_LIMIT)]); g.setLineDash([]);
    label(g, `knee limit ${KNEE_LIMIT}°`, [box.l + 8, Y(KNEE_LIMIT) - 13], ERROR, 'left');
    const ends: { name: string; y: number; color: string }[] = [];
    NAMES.forEach((name, j) => {
      const color = name === 'knee' ? JOINT : ROOM, points = Array.from({ length: 161 }, (_, n): Point => { const t = (n / 160) * span; return [X(t), Y((angles(g0, from + t, 1)[j + 1] * 180) / Math.PI)]; });
      path(g, { color, implicit: name === 'ankle' }, points, name === 'knee' ? 3 : 1.5);
      if (name === 'knee') {
        g.save(); g.beginPath(); g.rect(box.l, 0, box.r - box.l, Y(KNEE_LIMIT)); g.clip();
        path(g, { color: ERROR }, points, 4); g.restore();
      }
      ends.push({ name, y: points.at(-1)![1], color });
      g.fillStyle = color; disc(g, [X(time - from), Y((angles(g0, time, 1)[j + 1] * 180) / Math.PI)], 5);
    });
    let above = -Infinity;
    ends.sort((a, b) => a.y - b.y).forEach(({ name, y, color }) => { above = Math.max(y, above + 17); label(g, name, [box.r + 10, above], color, 'left'); });
    g.strokeStyle = '#555'; g.lineWidth = 1; segment(g, [X(time - from), box.t], [X(time - from), box.b]);
    label(g, 'time', [(box.l + box.r) / 2, h - 9], ROOM);
  }

  return {
    open(next: Mode) {
      mode = next;
      $('flowBox').hidden = mode !== 'goal'; $('whole').hidden = mode !== 'whole'; $('saved').hidden = mode !== 'saved';
      $('viewTitle').textContent = mode === 'saved' ? t('The saved motion, one sample at a time') : mode === 'whole' ? t('Only the planned angles: no motors, no gravity') : t(`The walk of lecture ${num('mujoco', 'walking')}, at a quarter of the real speed`);
      showTags();
      play(false);
      if (mode === 'saved') showFrame();
    },
    draw(passed: number) {
      if (mode !== 'saved') time += passed * SLOW;
      else if (playing) {
        time = (time + passed * SLOW) % ((FRAMES + 1) / RATE);
        const n = Math.floor(time * RATE);
        if (n !== +input('frame').value) { input('frame').value = `${n}`; showFrame(); }
      }
      const moment = walk(gait(), mode === 'saved' ? +input('frame').value / RATE : time);
      duck?.place(moment);
      const now = angles(gait(), time, 1);
      tags.forEach((tag, j) => {
        tag.textContent = `${t(NAMES[j])} ${degrees(now[j + 1])}`;
        tag.classList.toggle('over', mode === 'whole' && j === 1 && (now[2] * 180) / Math.PI > KNEE_LIMIT);
      });
      view.render([moment.body.x, 0, 0.17]);
      if (mode === 'whole') drawAngles();
    },
  };
}
