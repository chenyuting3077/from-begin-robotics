/** Connects the sections of lecture 10 to their figures: ducks in MuJoCo under noise, delay, other numbers and pushes. */
import * as THREE from 'three';
import { $ } from '../../lib/dom';
import { press } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { runStage } from '../../lib/stage';
import { BAD } from '../rl/colors';
import { buildDuck } from '../rl/duckView';
import { loadPolicy, type Policy } from '../rl/policy';
import { createView } from '../rl/scene';
import { DT, Duck, loadDuck, PERFECT, random, type World } from '../rl/sim';
import { drawBatch, drawNoise, type Trace } from './panels';
import './zh';

const PANELS = ['goalPanel', 'gapPanel', 'manyPanel', 'batchPanel', 'noisePanel', 'pushPanel', 'examPanel', 'youPanel'];
const OLD = 'flat-1500', NEW = 'rand-final';
type V3 = [number, number, number];
const NEAR: V3 = [0.85, -1.25, 0.5], FAR: V3 = [2.2, -3.4, 1.9], LOOK = 0.16;
/** The world this lecture trains in (scripts/rl/ppo.py --randomize). */
const TRAINING: World = { noise: 1, bias: 0.02, delay: 2, motor: 1 };
const EXAM: World = { noise: 2, bias: 0.04, delay: 3, motor: 1 };
/** Pushes: the range of speeds (m/s) and of the time between two pushes (s). */
interface Pushes { speed: [number, number]; every: [number, number] }
const TRAIN_PUSH: Pushes = { speed: [0.2, 0.4], every: [2, 4] }, DEMO_PUSH: Pushes = { speed: [0.3, 0.6], every: [2, 4] }, EXAM_PUSH: Pushes = { speed: [0.3, 0.6], every: [2, 4] };
/** A fallen duck lies still this long before it starts again (s); in the exam it stays down until the exam restarts. */
const REST = 1.2, EXAM_TIME = 20, SPACING = 0.55;

const view = createView();
const arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.35, BAD, 0.12, 0.09);
arrow.visible = false;
view.scene.add(arrow);
let mj: Awaited<ReturnType<typeof loadDuck>> | undefined;
let policies: Record<string, Policy> = {};
const rng = random(11);

/** One duck with its drawing, its pushes and its tally. */
class Walker {
  duck: Duck;
  drawn: ReturnType<typeof buildDuck>;
  pushes: Pushes | null = null;
  nextPush = 0;
  resting = 0;
  falls = 0;
  start = 0;
  walked = 0;
  shownPush = 0;
  constructor(seed: number, shared?: Walker) {
    this.duck = new Duck(mj!.mj, mj!.xml, seed);
    this.drawn = buildDuck(view.scene, this.duck.model, shared?.duck.model);
    this.drawn.group.visible = false;
  }
  restart() {
    this.duck.reset();
    this.start = this.duck.x;
    this.resting = 0;
    if (this.pushes) this.nextPush = between(this.pushes.every);
  }
  /** Sets policy and world, and starts again. */
  use(policy: string, world: World, pushes: Pushes | null, spread = 0) {
    this.duck.policy = policies[policy];
    this.duck.world = { ...world };
    this.duck.sample = false;
    this.duck.randomize(spread);
    this.pushes = pushes;
    this.falls = 0; this.walked = 0;
    this.restart();
  }
  /** Adds `speed` (m/s) to the trunk in the world direction `angle`. */
  push(speed: number, angle: number) {
    this.duck.push(speed, angle);
    this.shownPush = 1;
    arrow.setDirection(new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0));
    arrow.setLength(0.15 + 0.35 * speed, 0.08, 0.06);
  }
  /** One step of 20 ms; `stay` keeps a fallen duck down. */
  step(stay: boolean) {
    const d = this.duck;
    if (this.resting > 0) {
      if (stay) return;
      this.resting -= DT;
      if (this.resting <= 0) { this.walked += d.x - this.start; this.restart(); }
      return;
    }
    if (this.pushes && (this.nextPush -= DT) <= 0) {
      this.push(between(this.pushes.speed), 2 * Math.PI * rng.uniform());
      this.nextPush = between(this.pushes.every);
    }
    d.step();
    if (d.fallen) { this.falls++; this.resting = stay ? Infinity : REST; }
  }
  get moved() { return this.walked + (this.resting === Infinity ? 0 : this.duck.x - this.start); }
}
const between = ([lo, hi]: [number, number]) => lo + (hi - lo) * rng.uniform();
/** The direction the duck faces (rad): pushes are given relative to it. */
const headingOf = (d: Duck) => { const [w, , , z] = d.data.qpos.slice(3, 7); return 2 * Math.atan2(z, w); };

let one: Walker | undefined, grid: Walker[] = [], panel = '', owed = 0, examTime = 0;
const choice: Record<string, string> = { goalPanel: OLD, manyPanel: NEW, pushPanel: OLD, examPanel: OLD, youPanel: NEW };
let gap = '';
const trace: Trace = { t: [], truth: [], seen: [], sent: [], applied: [] };

function setupOne(section: string) {
  if (!one) return;
  grid.forEach(w => { w.drawn.group.visible = false; });
  one.drawn.group.visible = true;
  if (section === 'goalPanel') one.use(choice.goalPanel, TRAINING, TRAIN_PUSH);
  if (section === 'gapPanel') one.use(OLD, { noise: gap === 'noise' ? 1 : 0, bias: gap === 'noise' ? 0.02 : 0, delay: gap === 'delay' ? 2 : 0, motor: gap === 'motor' ? 0.8 : 1 }, gap === 'push' ? TRAIN_PUSH : null);
  if (section === 'noisePanel') { one.use(NEW, TRAINING, null); Object.values(trace).forEach(a => { a.length = 0; }); }
  if (section === 'pushPanel') one.use(choice.pushPanel, PERFECT, DEMO_PUSH);
  if (section === 'youPanel') one.use(choice.youPanel, { ...TRAINING, delay: 0 }, null);
}
function setupGrid(section: string) {
  if (!one) return;
  one.drawn.group.visible = false;
  grid.forEach(w => {
    w.drawn.group.visible = true;
    if (section === 'manyPanel') w.use(choice.manyPanel, PERFECT, null, 0.2);
    else w.use(choice.examPanel, EXAM, EXAM_PUSH, 0.3);
  });
  examTime = 0;
}

function status(w: Walker) {
  const m = w.moved, f = w.falls;
  return t(`${m.toFixed(1)} m forward, ${f} ${f === 1 ? 'fall' : 'falls'}`);
}

function liveOne(passed: number, record = false) {
  if (!one) return;
  for (owed = Math.min(0.1, owed + passed); owed >= DT; owed -= DT) {
    one.step(false);
    if (record) {
      const d = one.duck, q = d.data.qpos;
      trace.t.push(d.time); trace.truth.push(q[10] - 1.368); trace.seen.push(d.obs[9]); trace.sent.push(d.action[3]); trace.applied.push(d.applied[3]);
      if (trace.t.length > 100) Object.values(trace).forEach(a => a.shift());
    }
  }
  const d = one.duck;
  one.drawn.place(d.data);
  one.shownPush -= passed;
  arrow.visible = one.shownPush > 0;
  arrow.position.set(d.x, d.data.qpos[1], 0.42);
  view.render([d.x, d.data.qpos[1], LOOK]);
  $(panel.replace('Panel', 'Now')).textContent = panel === 'noisePanel' ? t(`this episode: actions arrive ${d.lag} ${d.lag === 1 ? 'step' : 'steps'} (${d.lag * 20} ms) late`) : status(one);
}

function liveGrid(passed: number, exam: boolean) {
  for (owed = Math.min(0.1, owed + passed); owed >= DT; owed -= DT) {
    grid.forEach(w => w.step(exam));
    if (exam && (examTime += DT) >= EXAM_TIME) setupGrid('examPanel');
  }
  let x = 0;
  grid.forEach((w, i) => { w.drawn.place(w.duck.data, (i % 4 - 1.5) * SPACING, (Math.floor(i / 4) - 1.5) * SPACING); w.drawn.tint(exam && w.resting > 0 ? 0x7a1c00 : null); x += w.duck.x; });
  arrow.visible = false;
  view.render([x / grid.length, 0, LOOK]);
  const standing = grid.filter(w => w.resting === 0).length;
  $(panel.replace('Panel', 'Now')).textContent = exam
    ? t(`${standing} of 16 still up after ${Math.floor(examTime)} s`)
    : t(`${grid.reduce((a, w) => a + w.falls, 0)} falls so far among the 16`);
}

const draw: Record<string, (passed: number) => void> = {
  goalPanel: p => liveOne(p),
  gapPanel: p => liveOne(p),
  manyPanel: p => liveGrid(p, false),
  batchPanel: () => drawBatch(),
  noisePanel: p => { liveOne(p, true); drawNoise(trace); },
  pushPanel: p => liveOne(p),
  examPanel: p => liveGrid(p, true),
  youPanel: p => liveOne(p),
};

function open(section: number) {
  panel = PANELS[section - 1];
  const box = document.getElementById(panel.replace('Panel', 'View'));
  const many = panel === 'manyPanel' || panel === 'examPanel';
  if (box) view.attach(box, many ? FAR : NEAR, [0, 0, LOOK]);
  if (many) setupGrid(panel); else setupOne(panel);
}

const twin = (section: string, id: string, many: boolean) => {
  const on = (p: string, a: string, b: string) => () => { choice[section] = p; press(a, b); many ? setupGrid(section) : setupOne(section); };
  $(`${id}Old`).onclick = on(OLD, `${id}Old`, `${id}New`);
  $(`${id}New`).onclick = on(NEW, `${id}New`, `${id}Old`);
  if (choice[section] === OLD) press(`${id}Old`, `${id}New`); else press(`${id}New`, `${id}Old`);
};
twin('goalPanel', 'goal', false); twin('pushPanel', 'push', false); twin('examPanel', 'exam', true); twin('youPanel', 'you', false);
for (const [key, id] of [['noise', 'gapNoise'], ['delay', 'gapDelay'], ['motor', 'gapMotor'], ['push', 'gapPush']] as const) {
  $(id).setAttribute('aria-pressed', 'false');
  $(id).onclick = () => {
    gap = gap === key ? '' : key;
    for (const other of ['gapNoise', 'gapDelay', 'gapMotor', 'gapPush']) $(other).setAttribute('aria-pressed', String(other === id && gap === key));
    setupOne('gapPanel');
  };
}
const speed = $('youSpeed') as HTMLInputElement;
const showSpeed = () => { $('youSpeedv').textContent = `${(+speed.value).toFixed(2)} m/s`; };
speed.oninput = showSpeed; showSpeed();
for (const [id, angle] of [['youFront', 0], ['youLeft', Math.PI / 2], ['youBack', Math.PI], ['youRight', -Math.PI / 2]] as const) {
  $(id).onclick = () => { if (one && one.resting === 0) one.push(+speed.value, angle + headingOf(one.duck)); };
}

runStage(PANELS, draw, open, 0.55);

try {
  const [loaded, a, b] = await Promise.all([loadDuck(), loadPolicy(OLD), loadPolicy(NEW)]);
  mj = loaded;
  policies = { [OLD]: a, [NEW]: b };
  one = new Walker(3);
  grid = Array.from({ length: 16 }, (_, i) => new Walker(100 + i, grid[0]));
  document.querySelectorAll('.view .msg').forEach(m => m.remove());
  if (panel) open(PANELS.indexOf(panel) + 1);
} catch (e) {
  document.querySelectorAll('.view .msg').forEach(m => { m.textContent = t('The simulation could not start. Reload the page, or try another browser.'); });
  throw e;
}
