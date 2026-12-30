/** Runs the robot, and switches what it does as the text scrolls. */
import loadMujoco from '@mujoco/mujoco';
import { $, input } from '../../lib/dom';
import { t } from '../../lib/i18n';
import { signed } from '../../lib/format';
import { TIMESTEP, robotXml } from '../../lib/pineapple';
import { markSection } from '../../lib/stage';
import type { Point } from '../../lib/svg';
import { drawTorque } from '../../lib/torqueBars';
import { WINDOW, drawHistory } from './charts';
import { CALF_LIMIT, TARGET, script } from './robot';
import { createSim, type Mode } from './simulation';
import { createView, type Look, type Part } from './view';

const BLOCKS = ['read', 'compute', 'send', 'step'];
/** In the loop section the robot moves this much slower, so that the walk through the blocks can be followed. */
const SLOW = 0.1;
const FALL = 3, BACK = -40;
const LOOP = 2, PARTS = 3, LEAN = 6, PUSH = 8;
/** The body takes this long to lean from upright to the target, in seconds. */
const LEANING = 2;
/** Small pushes, alternately back and forth, keep the wheels at work. */
const NUDGE = 25, NUDGE_EVERY = 2.5;

interface Scene { caption: string; blocks: string[]; look: Look; start: () => void; charts?: 'jointCharts' | 'tiltCharts'; speed?: number; loop?: number; nudge?: boolean }

const save = (name: string, text: string) => {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text]));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('getXml').onclick = () => save('pineapple_v0.xml', '<!-- Simplified pineapple_v0. Masses, dimensions and limits: github.com/morrisx28/mujoco_course -->\n' + robotXml(true));
$('getPy').onclick = () => save('balance.py', $('script').textContent!);

async function load() {
  try {
    const sim = createSim(await loadMujoco());
    return { sim, view: createView($('view'), sim.targetPose()) };
  } catch (e) {
    $('msg').textContent = t('The simulation could not start. Reload the page, or try another browser.');
    throw e;
  }
}
const { sim, view } = await load();
$('msg').remove();

let part: Part = 'bodies', section = 0, scene: Scene;
let next = 0, way = 1, leaning = 0;
const angle: Point[] = [], tilt: Point[] = [], rolled: Point[] = [];

const stand = (mode: Mode) => { sim.stand(); sim.mode = mode; };
const hold = () => { sim.hang(); sim.mode = 'joints'; };
const onWheels = (look: Look): Omit<Scene, 'caption'> => ({ blocks: ['compute'], look: { follow: true, ...look }, start: () => stand('tilt'), charts: 'tiltCharts' });
/** One per `data-step` of the text. */
const SCENES: Scene[] = [
  { caption: 'No commands: the motors do nothing', blocks: [], look: { follow: true }, start: () => stand('off'), loop: FALL },
  { caption: 'The same fall, 10 times slower', blocks: BLOCKS, look: { follow: true }, start: () => stand('off'), speed: SLOW, loop: 1 },
  { caption: 'The four kinds of parts', blocks: ['read', 'send'], look: {}, start: () => sim.hang(true), speed: 0 },
  { caption: 'The base is held in the air', blocks: ['compute'], look: { ghost: true }, start: hold, charts: 'jointCharts' },
  { ...onWheels({ tilt: true }), caption: 'The joints hold their angles, the tilt grows', start: () => stand('joints'), speed: 0.4, loop: 1.6 },
  { caption: 'Tilting forward moves the centre of mass above the axle', blocks: ['compute'], look: { tilt: true, target: true, com: true, follow: true }, start: () => { leaning = 0; sim.lean(0); }, speed: 0 },
  { ...onWheels({ tilt: true, target: true, torque: true }), caption: 'Small pushes: the wheels roll the way the body falls', nudge: true, loop: 20 },
  { ...onWheels({ start: true }), caption: 'Push it: it stops again, but not where it started' },
  { ...onWheels({}), caption: 'What the program shows' },
];

function readSliders() {
  const value = (id: string, digits = 0, unit = '') => { const v = +input(id).value; $(`${id}v`).textContent = v.toFixed(digits) + unit; return v; };
  sim.kp = value('kp');
  sim.kd = value('kd', 1);
  sim.tiltKp = value('tiltKp');
  sim.tiltKd = value('tiltKd', 1);
  sim.target = value('lean', 0, '°');
  $('script').textContent = script(sim.tiltKp, sim.tiltKd, sim.target);
}
function record() {
  for (const [list, v] of [[angle, sim.calf], [tilt, sim.tilt], [rolled, sim.rolled]] as [Point[], number][]) {
    list.push([sim.time, v]);
    while (list[0][0] < sim.time - WINDOW) list.shift();
  }
}
function restart() {
  scene.start();
  next = 1;
  way = 1;
  angle.length = tilt.length = rolled.length = 0;
  record();
}
const press = (box: string, key: string, value: string) => $(box).querySelectorAll<HTMLElement>('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset[key] === value)));
function findSection() {
  let n = 1;
  document.querySelectorAll<HTMLElement>('[data-step]').forEach(s => { if (s.getBoundingClientRect().top < Math.min(innerHeight * 0.3, 260)) n = +s.dataset.step!; });
  if (n === section) return;
  section = n;
  scene = SCENES[n - 1];
  markSection(n);
  $('caption').textContent = t(scene.caption);
  $('parts').hidden = n !== PARTS;
  $('loop').hidden = n < LOOP;
  $('push').hidden = n < PUSH;
  $('restart').hidden = !scene.charts;
  for (const id of ['jointCharts', 'tiltCharts']) $(id).hidden = scene.charts !== id;
  lightLoop(scene.blocks);
  restart();
}
function lightLoop(on: string[]) {
  document.querySelectorAll<HTMLElement>('#loop li').forEach(b => b.classList.toggle('on', on.includes(b.dataset.block!)));
}

$('parts').onclick = e => { const p = (e.target as HTMLElement).dataset.part as Part | undefined; if (p) { part = p; press('parts', 'part', p); } };
for (const id of ['kp', 'kd']) input(id).oninput = readSliders;
// A new setting starts from the first pose again, or the robot would still be on the floor from the last try.
for (const id of ['tiltKp', 'tiltKd', 'lean']) input(id).oninput = () => { readSliders(); restart(); if (section === LEAN) { leaning = LEANING; sim.lean(sim.target); } };
$('push').onclick = () => sim.push(BACK);
$('restart').onclick = restart;
addEventListener('scroll', findSection, { passive: true });
addEventListener('resize', findSection);
readSliders();
sim.settle();
findSection();

let last = performance.now(), owed = 0, walk = 0;
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  const passed = Math.min(0.1, Math.max(0, now - last) / 1000);
  last = now;
  owed += passed * (scene.speed ?? 1);
  for (; owed >= TIMESTEP; owed -= TIMESTEP) { sim.step(); record(); if (scene.nudge && sim.time >= next) { sim.push(way * NUDGE); way = -way; next += NUDGE_EVERY; } }
  if (scene.loop && sim.time > scene.loop) restart();
  if (section === LEAN && leaning < LEANING) { leaning = Math.min(LEANING, leaning + passed); sim.lean(sim.target * leaning / LEANING); }
  if (section === LOOP) { walk += passed; lightLoop([BLOCKS[Math.floor(walk / 0.6) % 4]]); }
  if (!$('view').clientWidth) return;
  view.draw(sim.pose, sim.com, { tilt: sim.tilt, lean: sim.target, torque: sim.wheelTorque, rolled: sim.rolled }, { ...scene.look, part: section === PARTS ? part : undefined });
  if (scene.charts === 'jointCharts') {
    $('gap').textContent = Math.abs(sim.calf - TARGET[1]).toFixed(2) + ' rad';
    drawHistory('plot', angle, sim.time, [-3.6, 0], [{ at: TARGET[1], name: 'target q*', target: true, value: `${signed(TARGET[1].toFixed(2))} rad` }, { at: CALF_LIMIT, name: 'joint limit' }]);
    drawTorque(sim.torque);
  } else if (scene.charts === 'tiltCharts') {
    $('tiltNow').textContent = `${signed(sim.tilt.toFixed(0))}°`;
    $('rolledNow').textContent = `${Math.abs(sim.rolled).toFixed(1)} m`;
    drawHistory('tiltPlot', tilt, sim.time, sim.mode === 'tilt' ? [-20, 30] : [-90, 20], sim.mode === 'tilt' ? [{ at: sim.target, name: 'target θ*', target: true, value: `${sim.target}°` }] : [{ at: 0, name: 'upright', value: '0°' }]);
    const far = Math.max(1, ...rolled.map(([, x]) => Math.abs(x)));
    drawHistory('rolledPlot', rolled, sim.time, [-far, far], [{ at: 0, name: 'start' }]);
  }
});
