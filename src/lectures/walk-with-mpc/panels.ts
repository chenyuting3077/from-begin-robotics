/** The figures of the six sections, each running its walks in MuJoCo as the reader watches. */
import type { MainModule } from '@mujoco/mujoco';
import { canvas, disc, font, path, segment } from '../../lib/canvas';
import { $ } from '../../lib/dom';
import { label, named } from '../../lib/figure';
import { signed } from '../../lib/format';
import { t as tr } from '../../lib/i18n';
import { num } from '../../lib/lectures';
import type { Point as Pt } from '../../lib/svg';
import { DEFAULT, SPACING } from '../walking/gait';
import { BODY, FLOOR, FOOT, OTHER, OUTSIDE, PUSH } from './colors';
import { SITE_BEHIND, type Options, type Sample } from './loop';
import { DUCK_GAIT, type Point } from './plan';
import { runner } from './sim';
import { addDuck, createView } from './view';
import './zh';

type Ctx = CanvasRenderingContext2D;
type Run = ReturnType<typeof runner>;
const { max, min, cos, sin, PI } = Math, FIVE = num('mujoco', 'walking');
/** The sole box measured from the model's mesh (m). */
const SOLE = { length: 0.102, width: 0.041 };
export const LECTURE5 = { ...DUCK_GAIT, step: DEFAULT.step, single: DEFAULT.single, double: DEFAULT.double, lift: DEFAULT.lift, spacing: SPACING };

/** A 3D view in `id` with one duck for each run, the second drawn `apart` to its right. One duck is followed by the camera from its front left; two are seen from a fixed place at their side, so that the one that walks away stays in view. */
async function ducks(id: string, runs: Run[], apart = 0.4) {
  const two = runs.length > 1, goal: [number, number, number] = two ? [0.4, -apart / 2, 0.1] : [0, 0, 0.15];
  const view = createView($(id), two ? [0.4, -apart / 2 - 1.7, 1.05] : [0.8, -1.05, 0.5], goal);
  const shown = await Promise.all(runs.map((r, i) => addDuck(view.scene, r.walk.duck.zero, [0, -apart * i, 0])));
  return {
    view, shown,
    draw() {
      runs.forEach((r, i) => { const d = r.walk.duck; shown[i].place(d.data, d.contacts().on); });
      if (!two) goal[0] = runs[0].walk.duck.com().at[0];
      view.render(goal);
    },
  };
}

/** Section 1: the loop walking, live. */
export function goalFigure(mj: MainModule) {
  const run = runner(mj, {}), scene = ducks('goalView', [run]);
  let ready: Awaited<typeof scene> | undefined;
  scene.then(s => { ready = s; $('goalMsg').remove(); });
  return (passed: number) => {
    run.advance(passed);
    ready?.draw();
    const w = run.walk, last = w.log.at(-1);
    if (last) $('goalNow').textContent = tr(`Simulated time ${w.time.toFixed(1)} s, walked ${(last.com[0]).toFixed(2)} m`);
  };
}

/** Section 2: the gait of the lecture Walking and the gait of this lecture, side by side. */
export function gaitFigure(mj: MainModule) {
  const runs = [runner(mj, { gait: LECTURE5 }, { length: 8, hold: true }), runner(mj, {}, { length: 8, hold: true })];
  let ready: Awaited<ReturnType<typeof ducks>> | undefined;
  ducks('gaitView', runs).then(s => {
    ready = s; $('gaitMsg').remove();
    s.view.tag(tr(`gait of lecture ${FIVE}`), s.shown[0].centre);
    s.view.tag(tr('gait of this lecture'), s.shown[1].centre);
  });
  return (passed: number) => {
    runs.forEach(r => r.advance(passed));
    if (runs[1].walk.time < 0.05 && runs[0].walk.time > 1) runs[0].restart();
    if (runs[0].walk.time < 0.05 && runs[1].walk.time > 1) runs[1].restart();
    ready?.draw();
    knee('gaitKnee', runs);
    $('gaitNow').textContent = runs.map((r, i) => `${tr(i ? 'This lecture' : `Lecture ${FIVE}`)}: ${r.walk.fell ? tr(`fell at ${r.walk.fell} s`) : tr(`walking, ${r.walk.time.toFixed(1)} s`)}`).join(' · ');
  };
}

/** The right knee of both walks over the last 1.5 s: the angle IK asks for, dashed, and the angle the motor reaches. */
function knee(id: string, runs: Run[]) {
  const { g, w, h } = canvas(id), box = { l: 48, r: w - 14, t: 14, b: h - 30 }, span = 1.5, lo = 40, hi = 100;
  const X = (t: number, end: number) => box.r - ((box.r - box.l) * (end - t)) / span, Y = (d: number) => box.b - ((box.b - box.t) * (d - lo)) / (hi - lo);
  g.lineWidth = 1; g.strokeStyle = '#262626'; g.fillStyle = '#a3a3a3'; g.font = font(12); g.textAlign = 'right'; g.textBaseline = 'middle';
  [40, 60, 80, 100].forEach(d => { segment(g, [box.l, Y(d)], [box.r, Y(d)]); g.fillText(`${d}°`, box.l - 8, Y(d)); });
  g.fillText(tr('right knee, the last 1.5 s'), box.r, box.b + 18);
  runs.forEach((r, i) => {
    const log = r.walk.log, end = log.at(-1)?.t ?? 0, shown = log.filter(q => q.t > end - span), color = i ? BODY : OTHER;
    [0, 1].forEach(j => path(g, { color, implicit: j === 0 }, shown.map(q => [X(q.t, end), Y(max(lo, min(hi, q.knee[j] * 180 / PI)))] as Pt), j ? 2.5 : 2));
  });
}

/** A sole from above: its middle, its heading, filled when on the floor. */
function sole(g: Ctx, X: (v: number) => number, Y: (v: number) => number, k: number, [x, y]: Point, yaw: number, style: 'on' | 'air' | 'print' | 'plan' | 'old') {
  g.save(); g.translate(X(x), Y(y)); g.rotate(-yaw);
  const s = (X(1) - X(0)), w = s * SOLE.length, h = s * SOLE.width;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 3);
  if (style === 'on') { g.fillStyle = FOOT; g.fill(); }
  else if (style === 'air') { g.strokeStyle = OTHER; g.lineWidth = 1.5; g.stroke(); }
  else if (style === 'print') { g.strokeStyle = 'rgba(118,185,0,.5)'; g.lineWidth = 1; g.stroke(); }
  else { g.strokeStyle = style === 'plan' ? FOOT : OTHER; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); }
  // a tick at the toe shows the heading
  if (style === 'on' || style === 'air') { g.strokeStyle = style === 'on' ? '#111' : OTHER; g.lineWidth = 2; segment(g, [w / 2 - 6, 0], [w / 2 + 2, 0]); }
  g.restore();
  return k;
}

/** The middle of sole `k` and its heading, measured. */
const soleOf = (r: Run, k: number): [Point, number] => {
  const d = r.walk.duck, at = d.site(k), yaw = d.yaw(k);
  return [[at[0] + SITE_BEHIND * cos(yaw), at[1] + SITE_BEHIND * sin(yaw)], yaw];
};

/** The walk from above, moving to the right, with the footprints it left and the path of its centre of mass. */
function top(id: string, r: Run, prints: [Point, number][], { plan = false, note = '' } = {}) {
  const { g, w, h } = canvas(id), k = min((h - 40) / 0.3, w / 0.6), last = r.walk.log.at(-1);
  const mid = last ? last.com[0] : 0, X = (v: number) => w * 0.45 + k * (v - mid), Y = (v: number) => h / 2 - k * v;
  g.strokeStyle = '#242424'; g.lineWidth = 1;
  for (let gx = Math.ceil((mid - w / k) / 0.05) * 0.05; X(gx) < w; gx += 0.05) segment(g, [X(gx), 0], [X(gx), h]);
  prints.forEach(([p, yaw], i) => sole(g, X, Y, i, p, yaw, 'print'));
  if (plan && last) last.feet.forEach(f => sole(g, X, Y, 0, f, 0, 'plan'));
  const on = r.walk.duck.contacts().on;
  [0, 1].forEach(s => { const [p, yaw] = soleOf(r, s); sole(g, X, Y, s, p, yaw, on[s] ? 'on' : 'air'); });
  const trail = r.walk.log.filter((_, i) => i % 4 === 0).map(s => [X(s.com[0]), Y(s.com[1])] as Pt);
  path(g, { color: 'rgba(255,255,255,.4)' }, trail, 1.5);
  if (last) {
    const fell = !!r.walk.fell, c: Pt = [X(last.com[0]), Y(last.com[1])];
    g.fillStyle = fell ? OUTSIDE : BODY; disc(g, c, 6);
    named(g, '', 'c', [c[0] + 16, c[1] - 14], fell ? OUTSIDE : BODY);
    if (fell) label(g, `fell at ${r.walk.fell} s`, [w - 10, 14], OUTSIDE, 'right');
  }
  label(g, `t = ${r.walk.time.toFixed(2)} s`, [10, 14], OTHER, 'left');
  if (note) label(g, note, [10, h - 12], OTHER, 'left');
  return { g, w, h, X, Y, last };
}

/** Records where each sole lands, for the footprints. */
function footprints(r: Run) {
  let was = [true, true], lastTime = 0;
  const prints: [Point, number][] = [];
  return () => {
    if (r.walk.time < lastTime) { prints.length = 0; was = [true, true]; }
    lastTime = r.walk.time;
    const on = r.walk.duck.contacts().on;
    on.forEach((o, k) => { if (o && !was[k]) prints.push(soleOf(r, k)); });
    was = on;
    if (prints.length > 24) prints.shift();
    return prints;
  };
}

/** Section 3: IK told where the plan put the foot on the floor, or where it really is. */
export function ikFigure(mj: MainModule) {
  const runs = [runner(mj, { stance: false }, { speed: 0.5, length: 8, hold: true }), runner(mj, {}, { speed: 0.5, length: 8, hold: true })];
  const prints = runs.map(footprints);
  return (passed: number) => {
    runs.forEach(r => r.advance(passed));
    if (runs[1].walk.time < 0.03 && runs[0].walk.time > 1) runs[0].restart();
    ['ikPlanned', 'ikMeasured'].forEach((id, i) => {
      const r = runs[i], d = r.walk.duck, R = d.data.xmat, heading = Math.atan2(R[9 + 3], R[9]) * 180 / PI;
      top(id, r, prints[i](), { plan: true, note: `heading of the trunk ${signed(Math.round(heading) || 0)}°` });
    });
  };
}

/** The side-to-side position against time, for the last `span` seconds of a log. */
function lane(id: string, log: Sample[], span: number) {
  const { g, w, h } = canvas(id), box = { l: 48, r: w - 14, t: 56, b: h - 34 }, end = log.at(-1)?.t ?? 0, from = end - span;
  const lo = -0.12, hi = 0.12, X = (t: number) => box.l + ((box.r - box.l) * (t - from)) / span, Y = (y: number) => box.b - ((box.b - box.t) * (y - lo)) / (hi - lo);
  g.lineWidth = 1; g.strokeStyle = '#262626'; g.fillStyle = '#a3a3a3'; g.font = font(12); g.textAlign = 'right'; g.textBaseline = 'middle';
  [-0.1, -0.05, 0, 0.05, 0.1].forEach(y => { segment(g, [box.l, Y(y)], [box.r, Y(y)]); g.fillText(signed(100 * y), box.l - 8, Y(y)); });
  g.save(); g.translate(12, (box.t + box.b) / 2); g.rotate(-PI / 2); g.textAlign = 'center'; g.fillText(tr('← right   side (cm)   left →'), 0, 0); g.restore();
  g.textAlign = 'right'; g.fillText(tr('the last 1.2 s; now is the right edge'), box.r, box.b + 20);
  const shown = log.filter(s => s.t >= from);
  // the soles on the floor, as measured: one band per stay on the floor, as wide as the sole
  g.fillStyle = 'rgba(118,185,0,.28)';
  [0, 1].forEach(k => {
    let run: Sample[] = [];
    const band = () => { if (run.length > 1) { g.beginPath(); run.forEach(q => g.lineTo(X(q.t), Y(q.soles[k][1] + SOLE.width / 2))); [...run].reverse().forEach(q => g.lineTo(X(q.t), Y(q.soles[k][1] - SOLE.width / 2))); g.fill(); } run = []; };
    shown.forEach(q => { if (q.on[k]) run.push(q); else band(); });
    band();
  });
  // the strip of each planned foothold where MPC may put p
  const strips = new Map<string, [number, number, number]>();
  shown.forEach(q => q.feet.forEach(f => { const key = f.map(v => v.toFixed(3)).join(), had = strips.get(key); strips.set(key, [had ? had[0] : q.t, q.t, f[1]]); }));
  g.strokeStyle = FOOT; g.lineWidth = 1.2; g.setLineDash([4, 3]);
  strips.forEach(([t0, t1, y]) => g.strokeRect(X(t0), Y(y + DUCK_GAIT.foot.width / 2), X(t1) - X(t0), Y(y - DUCK_GAIT.foot.width / 2) - Y(y + DUCK_GAIT.foot.width / 2)));
  g.setLineDash([]);
  const line = (f: (s: Sample) => number, color: string, dashed = false, width = 2) => path(g, { color, implicit: dashed }, shown.filter(s => isFinite(f(s))).map(s => [X(s.t), Y(max(lo, min(hi, f(s))))] as Pt), width);
  line(s => s.zmp[1], PUSH, false, 2.5);
  line(s => s.cop[1], FLOOR, false, 2);
  line(s => s.goal[1], BODY, true, 2);
  line(s => s.com[1], BODY, false, 2.5);
  return { g, box };
}

/** A key of short samples above a lane: words, then a symbol of the text. */
function laneKey(g: Ctx, x: number, y: number, keys: [words: string, symbol: string, color: string, dashed: boolean][]) {
  keys.forEach(([words, symbol, color, dashed]) => {
    path(g, { color, implicit: dashed }, [[x, y], [x + 18, y]], 2.5);
    g.font = font(14, '700');
    const wide = (words ? g.measureText(`${tr(words)} `).width : 0) + (symbol ? 12 : 0);
    named(g, words ? tr(words) : '', symbol, [x + 26 + wide / 2, y], color);
    x += 42 + wide;
  });
}

/** Section 4: the ZMP that MPC plans and where the floor really pushes. */
export function pushFigure(mj: MainModule) {
  const run = runner(mj, {}, { speed: 0.25, length: 30, skip: 8 });
  return (passed: number) => {
    run.advance(passed);
    const { g, box } = lane('pushLane', run.walk.log, 1.2);
    laneKey(g, box.l + 4, 12, [['planned ZMP', 'p', PUSH, false], ['CoP', '', FLOOR, false]]);
    laneKey(g, box.l + 4, 34, [['planned', 'c', BODY, true], ['measured', 'c', BODY, false]]);
  };
}

const FEED: [string, Options][] = [['feedFollow', {}], ['feedFixed', { anchor: false }], ['feedMeasured', { measureBody: true }]];
/** Section 5: footholds that follow the feet, footholds fixed in the world, and MPC started from the measured body. */
export function feedFigure(mj: MainModule) {
  const runs = FEED.map(([, o]) => runner(mj, o, { speed: 0.5, length: 10 })), prints = runs.map(footprints);
  let pick = 0;
  const choose = (n: number) => { pick = n; runs[n].restart(); FEED.forEach(([id], i) => $(id).setAttribute('aria-pressed', String(i === n))); };
  FEED.forEach(([id], i) => $(id).addEventListener('click', () => choose(i)));
  choose(0);
  return (passed: number) => {
    const r = runs[pick];
    r.advance(passed);
    const { g, X, Y, last } = top('feedTop', r, prints[pick](), { plan: true }), w = r.walk, [dx, dy] = w.shift;
    if (!last) return;
    // where the footholds would be had they never moved, and the shift d to where they are
    if (pick === 0 && Math.hypot(dx, dy) > 0.005) last.feet.forEach(f => {
      sole(g, X, Y, 0, [f[0] - dx, f[1] - dy], 0, 'old');
      arrow(g, [X(f[0] - dx), Y(f[1] - dy)], [X(f[0]), Y(f[1])], FOOT);
      named(g, '', 'd', [X(f[0] - dx / 2), Y(f[1] - dy / 2) - (X(SOLE.width) - X(0)) / 2 - 12], FOOT);
    });
    const st: Pt = [X(w.start[0]), Y(w.start[1])];
    g.strokeStyle = BODY; g.lineWidth = 2; g.beginPath(); g.arc(st[0], st[1], 7, 0, 2 * PI); g.stroke();
    label(g, `d = ${signed(Math.round(dx * 100) || 0)} cm`, [10, 34], FOOT, 'left');
  };
}

/** An arrow from `a` to `b`. */
function arrow(g: Ctx, a: Pt, b: Pt, color: string) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const head = () => { g.beginPath(); g.moveTo(...b); g.lineTo(b[0] - 9 * u[0] - 5 * u[1], b[1] - 9 * u[1] + 5 * u[0]); g.lineTo(b[0] - 9 * u[0] + 5 * u[1], b[1] - 9 * u[1] - 5 * u[0]); g.closePath(); };
  // outlined in black, since the head ends on a green sole
  g.strokeStyle = '#000'; g.lineWidth = 5; segment(g, a, b); head(); g.stroke();
  g.strokeStyle = g.fillStyle = color; g.lineWidth = 2; segment(g, a, b); head(); g.fill();
}

/** Section 6: the whole loop, with what each part costs the computer, and a shove. */
export function allFigure(mj: MainModule) {
  const run = runner(mj, {});
  let ready: Awaited<ReturnType<typeof ducks>> | undefined;
  ducks('allView', [run]).then(s => { ready = s; $('allMsg').remove(); });
  let said = '', until = 0;
  ([['shove2', 2], ['shove6', 6]] as const).forEach(([id, n]) => $(id).addEventListener('click', () => { run.walk.shove(n); said = tr(`shoved with ${n} N for 0.1 s`); until = run.walk.time + 1.5; }));
  return (passed: number) => {
    run.advance(passed);
    ready?.draw();
    const w = run.walk, { mpc, ik, physics } = w.cost, s = max(w.time, 1e-3), total = (mpc + ik + physics) / 1000;
    const cost = w.time < 1 ? '' : tr(`Computer time per simulated second: MPC ${(mpc / s).toFixed(0)} ms, IK ${(ik / s).toFixed(0)} ms, physics ${(physics / s).toFixed(0)} ms; the computer could run ${(s / max(total, 1e-6)).toFixed(1)} times real time`);
    if (w.time > until || w.time < 0.1) said = '';
    $('allNow').textContent = w.fell ? tr(`fell at ${w.fell} s`) : said || cost;
  };
}

