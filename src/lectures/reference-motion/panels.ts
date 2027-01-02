/** The figures of sections 2 to 8. */
import { canvas, disc, path, segment } from '../../lib/canvas';
import { $, input } from '../../lib/dom';
import { arrow, label, named, press } from '../../lib/figure';
import { signed } from '../../lib/format';
import { pageLang, t } from '../../lib/i18n';
import type { Point } from '../../lib/svg';
import { stepTime, walk } from '../walking/gait';
import { ANKLE, COM, HIP, LEG_X } from '../walking/legs';
import { SHOWN, SLOW } from '../walking/panels';
import { COLUMN, ERROR, FOOT, JOINT, LEG, OLD, OUT, ROOM, SHANK, TARGET, THIGH } from './colors';
import { L1, L2, anglesFor, columns, footAt, kneeAt, limited, turnToward, weightedStep, type Angles } from './leg';
import './zh';

type Ctx = CanvasRenderingContext2D;
type View = (at: Point) => Point;
const { PI, abs, hypot, max, min } = Math;
export const degrees = (angle: number) => signed(((angle * 180) / PI).toFixed(0)) + '°';
const radians = (id: string) => (+input(id).value * PI) / 180;
const cm = (metres: number) => `${(100 * metres).toFixed(1)} cm`;
const plus = (a: Point, b: Point, k = 1): Point => [a[0] + k * b[0], a[1] + k * b[1]];
const apart = (a: Point, b: Point) => hypot(a[0] - b[0], a[1] - b[1]);
const say = (id: string, text: string) => { if ($(id).textContent !== text) $(id).textContent = text; };

/** A view from the side that shows `up` metres above the hip and `down` metres below it, in the middle of the canvas. */
function side(id: string, up: number, down: number, across = 0.34) {
  const { g, w, h } = canvas(id), k = min(h / (up + down), w / across), P: View = ([x, z]) => [w / 2 + k * x, h / 2 + (k * (up - down)) / 2 - k * z];
  return { g, w, h, k, P };
}
function drawLeg(g: Ctx, P: View, q: Angles, color = LEG, joints = true, shank = color) {
  const hip = P([0, 0]), knee = P(kneeAt(q)), foot = P(footAt(q));
  g.lineCap = 'round'; g.strokeStyle = color; g.lineWidth = joints ? 14 : 6;
  segment(g, hip, knee); g.strokeStyle = shank; segment(g, knee, foot);
  g.lineCap = 'butt';
  if (!joints) return;
  g.fillStyle = JOINT; disc(g, hip, 11); disc(g, knee, 11);
  g.fillStyle = FOOT; disc(g, foot, 9);
}
function ring(g: Ctx, at: Point, r = 15) {
  g.strokeStyle = TARGET; g.lineWidth = 3; g.beginPath(); g.arc(...at, r, 0, 7); g.stroke();
}
/** The angle from straight down at `at`, as an arc with its symbol on the side away from the leg. */
function lean(g: Ctx, [x, y]: Point, angle: number, symbol: string, r = 46) {
  g.strokeStyle = JOINT; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, PI / 2, PI / 2 - angle, angle > 0); g.stroke();
  g.setLineDash([3, 4]); g.lineWidth = 1.5; segment(g, [x, y], [x, y + r + 12]); g.setLineDash([]);
  if (abs(angle) > 0.05) named(g, '', symbol, [x - Math.sign(angle) * (symbol.length > 3 ? 40 : 20), y + r + 4], JOINT);
}
/** The turn from direction `from` to direction `to` (both from straight down, positive forward) at `at`, with its symbol outside the arc. */
function turn(g: Ctx, [x, y]: Point, from: number, to: number, symbol: string, color: string, r = 30, gap = 16) {
  g.strokeStyle = color; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, PI / 2 - from, PI / 2 - to, to > from); g.stroke();
  const middle = (from + to) / 2;
  if (abs(to - from) > 0.05) named(g, '', symbol, [x + (r + gap) * Math.sin(middle), y + (r + gap) * Math.cos(middle)], color);
}
/** A small arrow in the lower left corner that says which way is forward. */
function forward(g: Ctx, h: number) {
  arrow(g, [16, h - 16], [62, h - 16], ROOM);
  label(g, 'forward', [70, h - 16], ROOM, 'left');
}
/** Beside the middle of the segment from `a` to `b`, `off` pixels to its left. */
function beside(P: View, a: Point, b: Point, off: number): Point {
  const [x, y] = P(plus(a, plus(b, a, -1), 0.5)), [dx, dy] = plus(P(b), P(a), -1), d = hypot(dx, dy) || 1;
  return [x + (off * dy) / d, y - (off * dx) / d];
}

/** Section 2: the same walk, seen from the room and seen from the body. */
export function frameFigure() {
  const TRACE = 2 * stepTime(SHOWN), LAPS = 5;
  let time = 0;
  const foot = (t: number, i: number): Point => { const f = walk(SHOWN, t).feet[i]; return [f.x, f.z]; };
  const body = (t: number): Point => [walk(SHOWN, t).body.x, HIP];
  const draw = (id: string, room: boolean) => {
    const { g, w, h } = canvas(id), k = min(h / 0.27, w / 0.5), at = body(time), middle = LAPS * SHOWN.step;
    const V = ([x, z]: Point): Point => [w / 2 + k * (x - (room ? middle : at[0])), h - 34 - k * z];
    g.strokeStyle = '#444'; g.lineWidth = 1; segment(g, [0, h - 34], [w, h - 34]);
    for (let x = -0.4; x < 0.9; x += 0.05) segment(g, V([x, 0]), plus(V([x, 0]), [-7, 9]));
    const trace = Array.from({ length: 101 }, (_, i) => time - TRACE + (i / 100) * TRACE);
    path(g, { color: TARGET }, trace.map(t => { const f = foot(t, 1), b = body(t); return V(room ? f : [f[0] - b[0] + at[0], f[1]]); }), 2.5);
    for (const i of [0, 1]) {
      const hip: Point = [at[0] + LEG_X - COM.x, HIP], f = foot(time, i), q = anglesFor([f[0] - hip[0], f[1] + ANKLE - hip[1]], true)!;
      const L: View = p => V(plus(hip, p));
      g.lineCap = 'round'; g.strokeStyle = i ? '#b5b5b5' : '#4d4d4d'; g.lineWidth = 9;
      segment(g, L([0, 0]), L(kneeAt(q))); segment(g, L(kneeAt(q)), L(footAt(q))); g.lineCap = 'butt';
      const [x, y] = V(f), ankle = L(footAt(q));
      g.fillStyle = g.strokeStyle = i ? FOOT : '#4d4d4d'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(ankle[0], ankle[1]); g.lineTo(x + 0.028 * k, y - 4); g.lineTo(x - 0.028 * k, y - 4); g.closePath(); g.fill(); g.stroke();
    }
    const [x, y] = V(at), toFoot = plus(V(foot(time, 1)), [0, -6]);
    g.fillStyle = '#333'; g.beginPath(); g.roundRect(x - 0.05 * k, y - 0.075 * k, 0.1 * k, 0.085 * k, 8); g.fill();
    label(g, 'body', [x, y - 0.045 * k], FOOT);
    label(g, 'right foot', [V(foot(time, 1))[0], h - 14], FOOT);
    if (room) {
      // the origin of the room sits on the ground, where the walk starts
      const origin = V([-0.02, 0]);
      g.strokeStyle = ROOM; g.lineWidth = 2; segment(g, plus(origin, [-8, 0]), plus(origin, [8, 0])); segment(g, plus(origin, [0, -8]), plus(origin, [0, 8]));
      label(g, 'origin', plus(origin, [0, 20]), ROOM);
      arrow(g, origin, V(at), ROOM);
      const half = (to: Point): Point => [(origin[0] + to[0]) / 2, (origin[1] + to[1]) / 2];
      named(g, '', 'b^W', plus(half(V(at)), [-20, -8]), ROOM);
      arrow(g, origin, toFoot, FOOT);
      named(g, '', 'p^W', plus(half(toFoot), [-12, -18]), FOOT);
      arrow(g, V(at), toFoot, FOOT);
      named(g, '', 'p^B', [(V(at)[0] + toFoot[0]) / 2 + 26, (V(at)[1] + toFoot[1]) / 2], FOOT);
      g.fillStyle = ROOM; disc(g, V(at), 5);
      return;
    }
    const from = V(at), hipAt = V([at[0] + LEG_X - COM.x, HIP]);
    g.fillStyle = JOINT; disc(g, hipAt, 5);
    label(g, 'hip', plus(hipAt, [-10, 0]), JOINT, 'right');
    g.fillStyle = FOOT; disc(g, from, 5);
    arrow(g, from, toFoot, FOOT);
    named(g, '', 'p^B', [(from[0] + toFoot[0]) / 2 + 26, (from[1] + toFoot[1]) / 2], FOOT);
  };
  return (passed: number) => {
    time = (time + passed * SLOW) % (2 * LAPS * stepTime(SHOWN));
    draw('roomFig', true); draw('bodyFig', false);
  };
}

/** Section 3: the reader turns the joints, and the foot follows; each part of the leg adds its own piece to x and to z. */
export function forwardFigure() {
  const angles = (): Angles => [radians('hip'), radians('knee')];
  const show = () => {
    const q = angles(), [x, z] = footAt(q);
    $('hipv').textContent = degrees(q[0]); $('kneev').textContent = degrees(q[1]);
    say('forwardNow', t(`x = ${signed((100 * x).toFixed(1))} cm, z = ${signed((100 * z).toFixed(1))} cm`));
  };
  input('hip').oninput = input('knee').oninput = show;
  show();
  return () => {
    const { g, P } = side('forwardFig', 0.05, 0.19, 0.42), q = angles(), knee = kneeAt(q), foot = footAt(q);
    const hipAt = P([0, 0]), kneeSpot = P(knee), footSpot = P(foot), rows = [P([0, -0.17])[1], P([0, -0.17])[1] + 22], cols = [P([-0.18, 0])[0], P([-0.18, 0])[0] + 26];
    g.strokeStyle = '#3a3a3a'; g.lineWidth = 1; g.setLineDash([3, 5]);
    segment(g, hipAt, [hipAt[0], rows[0]]); segment(g, kneeSpot, [kneeSpot[0], rows[1]]); segment(g, footSpot, [footSpot[0], rows[1]]);
    segment(g, hipAt, [cols[0], hipAt[1]]); segment(g, kneeSpot, [cols[1], kneeSpot[1]]); segment(g, footSpot, [cols[1], footSpot[1]]);
    g.setLineDash([]);
    drawLeg(g, P, q, THIGH, true, SHANK);
    lean(g, hipAt, q[0], 'q_1'); lean(g, kneeSpot, q[0] + q[1], 'q_1 + q_2');
    g.strokeStyle = THIGH; g.lineWidth = 1.5; g.setLineDash([3, 4]); segment(g, kneeSpot, P(plus(knee, knee, 0.45))); g.setLineDash([]);
    turn(g, kneeSpot, q[0], q[0] + q[1], 'q_2', JOINT, 26, 14);
    named(g, '', 'l_1', beside(P, [0, 0], knee, q[0] < 0 ? -24 : 24), THIGH); named(g, '', 'l_2', beside(P, knee, foot, q[0] + q[1] < 0 ? -24 : 24), SHANK);
    arrow(g, [hipAt[0], rows[0]], [kneeSpot[0], rows[0]], THIGH);
    arrow(g, [kneeSpot[0], rows[1]], [footSpot[0], rows[1]], SHANK);
    arrow(g, [cols[0], hipAt[1]], [cols[0], kneeSpot[1]], THIGH);
    arrow(g, [cols[1], kneeSpot[1]], [cols[1], footSpot[1]], SHANK);
    named(g, '', 'x', [max(hipAt[0], kneeSpot[0], footSpot[0]) + 22, rows[0] + 11], FOOT);
    named(g, '', 'z', [cols[1] + 22, (hipAt[1] + footSpot[1]) / 2], FOOT);
    label(g, 'hip', plus(hipAt, [18, -16]), FOOT, 'left');
  };
}

function drawReach(g: Ctx, P: View, at?: Point) {
  g.strokeStyle = '#444'; g.lineWidth = 1; g.setLineDash([4, 6]); g.beginPath(); g.arc(...P([0, 0]), P([L1 + L2, 0])[0] - P([0, 0])[0], 0.25, PI - 0.25); g.stroke(); g.setLineDash([]);
  if (at) label(g, 'as far as the leg reaches', plus(P(at), [0, 18]), '#777');
}

/** Section 4: the reader moves the target, and both answers follow. */
export function inverseFigure() {
  let behind = true;
  const target = (): Point => [+input('ahead').value / 100, -input('below').value / 100];
  const show = () => {
    press(behind ? 'behind' : 'front', behind ? 'front' : 'behind');
    const q = anglesFor(target(), behind), hip = q && (q[0] * 180) / PI;
    $('aheadv').textContent = `${signed(input('ahead').value)} cm`; $('belowv').textContent = `${input('below').value} cm`;
    const over = q ? [hip! > 30 && 'The hip of the robot stops at +30°.', hip! < -70 && 'The hip of the robot stops at −70°.', abs(q[1]) > PI / 2 && 'The knee of the robot stops at ±90°.'].filter(Boolean) as string[] : [];
    say('inverseNow', !q ? t('No answer: the target is farther than the leg reaches.')
      : [t(`q1 = ${degrees(q[0])}, q2 = ${degrees(q[1])}.`), ...(over.length ? over : ['Within the limits of the robot.']).map(x => t(x))].join(pageLang() === 'zh' ? '' : ' '));
  };
  input('ahead').oninput = input('below').oninput = show;
  $('behind').onclick = () => { behind = true; show(); };
  $('front').onclick = () => { behind = false; show(); };
  show();
  return () => {
    const { g, h, P } = side('inverseFig', 0.04, 0.2, 0.36), to = target(), q = anglesFor(to, behind), other = anglesFor(to, !behind), hipAt = P([0, 0]);
    drawReach(g, P);
    g.strokeStyle = FOOT; g.lineWidth = 1.5; g.setLineDash([6, 5]); segment(g, hipAt, P(to)); g.setLineDash([]);
    if (q && other) {
      drawLeg(g, P, other, OLD, false);
      drawLeg(g, P, q);
      const knee = kneeAt(q), middle = P([(knee[0] + to[0]) / 3, (knee[1] + to[1]) / 3]), away = (a: Point, b: Point): Point => {
        const m: Point = [(P(a)[0] + P(b)[0]) / 2, (P(a)[1] + P(b)[1]) / 2], d = hypot(m[0] - middle[0], m[1] - middle[1]) || 1;
        return [m[0] + (22 * (m[0] - middle[0])) / d, m[1] + (22 * (m[1] - middle[1])) / d];
      };
      const k = P(knee), toHip = Math.atan2(hipAt[1] - k[1], hipAt[0] - k[0]), toFoot = Math.atan2(P(to)[1] - k[1], P(to)[0] - k[0]);
      let spread = toFoot - toHip; spread = ((spread + 3 * PI) % (2 * PI)) - PI;
      g.strokeStyle = JOINT; g.lineWidth = 2.5; g.beginPath(); g.arc(...k, 24, toHip, toHip + spread, spread < 0); g.stroke();
      const middle2 = toHip + spread / 2;
      const outside: Point = [k[0] - 46 * Math.cos(middle2), k[1] - 46 * Math.sin(middle2)];
      named(g, '', 'π − |q_2|', outside, JOINT);
      label(g, 'knee', plus(outside, [0, -20]), FOOT);
      named(g, '', 'l_1', away([0, 0], knee), LEG);
      named(g, '', 'l_2', away(knee, footAt(q)), LEG);
    } else {
      const along = Math.atan2(to[0], -to[1]);
      drawLeg(g, P, [along, 0], OUT);
    }
    named(g, '', 'd', beside(P, [0, 0], to, behind ? 20 : -20), FOOT);
    label(g, 'hip', plus(hipAt, [0, -22]), FOOT);
    ring(g, P(to));
    label(g, 'target', plus(P(to), [0, 30]), TARGET);
    forward(g, h);
  };
}

const along = (a: Angles, b: Angles, u: number): Angles => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
/** The two columns of J at the foot, drawn `scale` times their length in metres per radian. */
function drawColumns(g: Ctx, P: View, q: Angles, scale = 0.35) {
  const foot = footAt(q), tips = columns(q).map(c => P(plus(foot, c, scale)));
  tips.forEach(tip => arrow(g, P(foot), tip, COLUMN));
  const spots = tips.map(([x, y]): Point => [x + 12, y]);
  if (abs(spots[0][0] - spots[1][0]) < 70 && abs(spots[0][1] - spots[1][1]) < 24) {
    const up = spots[0][1] <= spots[1][1] ? 0 : 1;
    spots[up][1] = min(spots[0][1], spots[1][1]) - 12; spots[1 - up][1] = spots[up][1] + 26;
  }
  spots.forEach((at, i) => named(g, '', i ? '∂p/∂q_2' : '∂p/∂q_1', [at[0] + 30, at[1]], COLUMN));
}

/** Section 5: Newton's method, one step at a time. */
export function stepsFigure() {
  const TARGET_AT: Point = [-0.045, -0.108], CLOSE = 0.0005;
  let behind = true, history: Angles[] = [], moved = 1;
  const restart = () => {
    press(behind ? 'startBehind' : 'startFront', behind ? 'startFront' : 'startBehind');
    history = [behind ? [-0.5, 1.2] : [0.7, -1.2]];
    moved = 1;
    show();
  };
  const show = () => {
    const q = history.at(-1)!, left = apart(footAt(q), TARGET_AT), n = history.length - 1, done = left < CLOSE;
    say('stepsNow', done ? t(`Arrived after ${n} steps: q1 = ${degrees(q[0])}, q2 = ${degrees(q[1])}.`)
      : n ? t(`Step ${n}: ‖e‖ = ${left < 0.001 ? `${(1000 * left).toFixed(1)} mm` : cm(left)}`) : t(`Start: ‖e‖ = ${cm(left)}`));
    $('take').textContent = t(done ? 'Start again' : 'Take a step');
  };
  $('take').onclick = () => {
    const q = history.at(-1)!;
    if (apart(footAt(q), TARGET_AT) < CLOSE) { restart(); return; }
    const d = turnToward(q, TARGET_AT, 0);
    history.push([q[0] + d[0], q[1] + d[1]]);
    moved = 0;
    show();
  };
  $('startBehind').onclick = () => { behind = true; restart(); };
  $('startFront').onclick = () => { behind = false; restart(); };
  restart();
  return (passed: number) => {
    moved = min(1, moved + passed * 2.5);
    const { g, h, P } = side('stepsFig', 0.03, 0.17, 0.27), now = history.at(-1)!, q = along(history.at(-2) ?? now, now, moved), foot = footAt(q);
    history.slice(0, -1).forEach(old => drawLeg(g, P, old, OLD, false));
    drawLeg(g, P, q);
    label(g, 'hip', plus(P([0, 0]), [24, 0]), FOOT, 'left');
    ring(g, P(TARGET_AT));
    label(g, 'target', plus(P(TARGET_AT), [-26, 0]), TARGET, 'right');
    forward(g, h);
    if (moved < 1 || apart(foot, TARGET_AT) < 0.004) return;
    drawColumns(g, P, q);
    arrow(g, P(foot), P(TARGET_AT), ERROR);
    named(g, '', 'e', plus(P(plus(foot, plus(TARGET_AT, foot, -1), 0.5)), [0, 20]), ERROR);
  };
}

/** Section 6: the search for a target the leg cannot reach. Each full step is tried, then halved while it makes the error larger, and the search gives up in the end. */
export function stuckFigure() {
  const TARGET_AT: Point = [0.09, -0.15], STEPS = 3, START: Angles = [0, 0.4], SWING = 0.6, TRY = 1.9, NAMES = ['full step', '1/2 step', '1/4 step', '1/8 step'];
  let q = START, tries: Angles[] = [], steps = 0, clock = 0;
  const off = (at: Angles) => apart(footAt(at), TARGET_AT), settled = () => clock >= tries.length * TRY + SWING;
  const step = () => {
    if (tries.length) q = tries.at(-1)!;
    clock = 0;
    if (steps === STEPS) { q = START; tries = []; steps = 0; return; }
    const d = limited(turnToward(q, TARGET_AT, 0.001), 2);
    const all = NAMES.map((_, n): Angles => [q[0] + d[0] / 2 ** n, q[1] + d[1] / 2 ** n]);
    const kept = all.findIndex(at => off(at) < off(q));
    tries = kept < 0 ? [] : all.slice(0, kept + 1);
    steps = kept < 0 ? STEPS : steps + 1;
  };
  $('try').onclick = step;
  const tell = (i: number) => {
    const last = i === tries.length - 1, text = !tries.length ? (steps ? t('No halved step gets closer: give up.') : t(`Start: ‖e‖ = ${cm(off(q))}`))
      : settled() ? (steps === STEPS ? t(`Gave up after ${STEPS} steps: ‖e‖ = ${cm(off(tries[i]))}`) : t(`Step ${steps} taken: ‖e‖ = ${cm(off(tries[i]))}`))
      : clock - i * TRY < SWING ? t(`Try the ${NAMES[i]}.`) : last ? t('Closer: take this step.') : t('Farther: halve the step.');
    say('stuckNow', text);
    say('try', t(steps === STEPS && settled() ? 'Start again' : 'Take a step'));
  };
  return (passed: number) => {
    clock += passed;
    const { g, h, P } = side('stuckFig', 0.03, 0.2, 0.3), i = min(Math.floor(clock / TRY), tries.length - 1), taking = clock - tries.length * TRY;
    const judged = (n: number) => n < i || (n === i && clock - n * TRY >= SWING), color = (n: number) => !judged(n) ? ROOM : n === tries.length - 1 ? FOOT : ERROR;
    tell(i);
    drawReach(g, P, [-0.05, -0.16]);
    const shown = tries.slice(0, i + 1), swing = min(1, (clock - i * TRY) / SWING);
    shown.forEach((at, n) => drawLeg(g, P, n < i ? at : along(q, at, swing), n < i ? (n === tries.length - 1 ? FOOT : OUT) : color(n), false));
    drawLeg(g, P, tries.length ? along(q, tries[i], min(1, max(0, taking / SWING))) : q);
    label(g, 'hip', plus(P([0, 0]), [24, 0]), FOOT, 'left');
    ring(g, P(TARGET_AT));
    label(g, 'target', plus(P(TARGET_AT), [26, 0]), TARGET, 'left');
    forward(g, h);

    const { g: b, w } = canvas('triesFig'), left = 90, k = (w - left - 80) / 0.07, now = left + k * off(q);
    b.strokeStyle = ROOM; b.lineWidth = 1.5; segment(b, [now, 22], [now, 134]);
    label(b, 'before this step', [now, 10], ROOM);
    shown.forEach((at, n) => {
      const y = 40 + n * 27, end = left + k * off(at);
      label(b, NAMES[n], [16, y], color(n), 'left');
      if (!judged(n)) return;
      b.fillStyle = color(n); b.fillRect(left, y - 7, end - left, 14);
      label(b, cm(off(at)), [(now - end > 70 ? end : max(end, now)) + 10, y], color(n), 'left');
    });
  };
}

/** Section 7: one step of an almost straight leg toward a target 1 cm higher, without damping and with it, side by side. */
export const DAMPING = 0.01;
export function dampingFigure() {
  const UP = 0.01;
  const start = (): Angles => { const bend = radians('bend'); return [-bend / 2, bend]; };
  const step = (lambda: number) => {
    const q = start(), foot = footAt(q), target: Point = [foot[0], foot[1] + UP], d = turnToward(q, target, lambda), after: Angles = [q[0] + d[0], q[1] + d[1]];
    return { q, target, d, after, off: apart(footAt(after), target) };
  };
  const show = () => {
    $('bendv').textContent = `${input('bend').value}°`;
    [0, DAMPING].forEach((lambda, i) => {
      const { d, off } = step(lambda);
      say(`dampNow${i}`, t(`Δq2 = ${degrees(d[1])}, then ‖e‖ = ${cm(off)}`));
    });
  };
  input('bend').oninput = show;
  show();
  return () => [0, DAMPING].forEach((lambda, i) => {
    const { g, P } = side(`dampFig${i}`, 0.09, 0.19, 0.38), { q, target, after } = step(lambda);
    drawLeg(g, P, after, FOOT, false);
    drawLeg(g, P, q);
    label(g, 'after the step', plus(P(kneeAt(after)), [-14, -16]), FOOT, 'right');
    ring(g, P(target), 9);
    label(g, 'target, 1 cm up', plus(P(target), [-20, -6]), TARGET, 'right');
    drawColumns(g, P, q, 0.5);
    const foot = footAt(q), tip = P(plus(foot, [0, 5 * UP]));
    arrow(g, P(foot), tip, ERROR);
    named(g, '', 'e × 5', plus(tip, [38, -6]), ERROR);
    g.fillStyle = FOOT; disc(g, P(footAt(after)), 7);
    label(g, 'foot after', plus(P(footAt(after)), [-12, 14]), FOOT, 'right');
  });
}

/** Section 8: one leg with two goals, the foot on the target and the knee at its posture, and the weight that decides between them. */
export const POSTURE = 20, WEIGHTS = [0.01, 0.3, 10];
export function weightFigure() {
  const TARGET_AT: Point = [0, -0.12], REST = (POSTURE * PI) / 180, cache = new Map<number, Angles>();
  let weight = WEIGHTS[1];
  const solve = (w: number) => {
    if (cache.has(w)) return cache.get(w)!;
    let q: Angles = [-0.2, 0.6];
    for (let n = 0; n < 100; n++) { const d = weightedStep(q, TARGET_AT, REST, w); q = [q[0] + d[0], q[1] + d[1]]; }
    cache.set(w, q);
    return q;
  };
  const show = () => {
    WEIGHTS.forEach((w, i) => $(`weight${i}`).setAttribute('aria-pressed', String(w === weight)));
    const q = solve(weight);
    say('weightNow', t(`Foot ${cm(apart(footAt(q), TARGET_AT))} from the target, knee ${degrees(q[1] - REST)} from ${POSTURE}°.`));
  };
  WEIGHTS.forEach((w, i) => { $(`weight${i}`).onclick = () => { weight = w; show(); }; });
  show();
  return () => {
    const { g, P } = side('weightFig', 0.03, 0.18, 0.36), q = solve(weight), reach = anglesFor(TARGET_AT, true)!, posture: Angles = [-REST / 2, REST];
    drawLeg(g, P, reach, TARGET, false);
    drawLeg(g, P, posture, JOINT, false);
    label(g, 'foot goal alone', plus(P(kneeAt(reach)), [-14, 0]), TARGET, 'right');
    label(g, 'knee goal alone', plus(P(kneeAt(posture)), [16, 0]), JOINT, 'left');
    drawLeg(g, P, q);
    ring(g, P(TARGET_AT));
    if (apart(footAt(q), TARGET_AT) > 0.004) { arrow(g, P(footAt(q)), P(TARGET_AT), ERROR); named(g, '', 'e_1', plus(P(plus(footAt(q), plus(TARGET_AT, footAt(q), -1), 0.5)), [22, 0]), ERROR); }
    if (abs(q[1] - REST) > 0.05) {
      const k = P(kneeAt(q)), posture = REST + q[0];
      g.strokeStyle = JOINT; g.lineWidth = 1.5; g.setLineDash([4, 4]); segment(g, k, P(plus(kneeAt(q), [L2 * Math.sin(posture), -L2 * Math.cos(posture)]))); g.setLineDash([]);
      turn(g, k, q[0] + q[1], posture, 'e_2', ERROR, 34, 16);
    }
    label(g, 'hip', plus(P([0, 0]), [24, 0]), FOOT, 'left');
  };
}
