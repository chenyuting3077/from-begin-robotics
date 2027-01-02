/** The figures of the eight sections. */
import { axes, canvas, disc, font, path, segment, type Box } from '../../lib/canvas';
import { $, input } from '../../lib/dom';
import { arrow, label, named, press } from '../../lib/figure';
import { signed } from '../../lib/format';
import { t as tr } from '../../lib/i18n';
import type { Point as Pt } from '../../lib/svg';
import { BODY, FOOT, OTHER, OUTSIDE, PUSH } from './colors';
import { WEIGHTS, clip, lqr, mpcController, type Plan } from './control';
import { bodyLine, cursor, drawBack, drawTop, feetBands, lane, pushLine, stateAt, type Lane } from './draw';
import { KICK, N, NOW, SECONDS, SLOW, clippedRun, followRun, lqrRun, mpcRun, replanRun } from './runs';
import { FOOT as SOLE } from '../walking/gait';
import { DT, FALLEN, STEP_TIME, advance, downTimes, feetDuring, phase, foothold, inside, next, pushAt, type Point, type State } from './walk';
import './zh';

const { abs, max, min, sqrt, atan2, cos, sin, PI } = Math, PAUSE = 1;
const cm = (v: number) => signed((100 * v).toFixed(1));

let paused = false;
addEventListener('click', e => { if ((e.target as HTMLElement).matches('.panel canvas')) paused = !paused; });
/** A clock that plays `length` seconds of walk at a quarter of the real speed, rests a second, and starts again; a click on a figure pauses it. */
function clock(length: number) {
  let t = 0;
  return (passed: number) => { if (!paused) t += passed * SLOW; if (t > length + PAUSE * SLOW * 4) t = 0; return min(t, length); };
}
/** After a fall the figure stops at the moment of the fall. */
const upTo = (t: number, fell: number) => min(t, fell);

/** Section 1: the same footsteps under LQR and under MPC. */
export function goalFigure() {
  const tick = clock(SECONDS);
  return (passed: number) => {
    const t = tick(passed);
    for (const [id, r] of [['goalLqr', lqrRun()], ['goalMpc', mpcRun()]] as const) {
      const u = upTo(t, r.fell), s = stateAt(r, u), trail: Point[] = [];
      for (let a = 0; a <= u; a += DT) trail.push([stateAt(r, a).x[0], stateAt(r, a).x[1]]);
      drawTop(id, s.x, s.p, u, { fell: s.fell, trail });
    }
  };
}

/** Section 2: LQR from behind, and its side-to-side position, with the ZMP it asked for. */
export function lateFigure() {
  const END = 0.8, tick = clock(END);
  return (passed: number) => {
    const t = tick(passed), r = lqrRun(), u = upTo(t, r.fell), s = stateAt(r, u);
    drawBack('lateBack', s.x, s.p, u, s.fell);
    const l = lane('lateLane', 0, END);
    feetBands(l);
    bodyLine(l, mpcRun(), END, OTHER, true);
    const wanted = r.plans.map(p => p.wanted![0]).slice(0, Math.floor(t / DT) + 1);
    pushLine(l, wanted, 0, t, OUTSIDE, true);
    pushLine(l, r.pushes, 0, t);
    bodyLine(l, r, t);
    cursor(l, t);
    laneKey(l, [['', 'c', BODY, false], ['', 'p', PUSH, false], ['LQR asks for', 'p', OUTSIDE, true], ['MPC', 'c', OTHER, true]]);
  };
}

/** A key of short samples above a lane: each entry is words, then a symbol of the text. */
function laneKey(l: Lane, keys: [words: string, symbol: string, color: string, dashed: boolean][]) {
  let x = l.box.l + 4;
  const y = l.box.t - 16;
  keys.forEach(([words, symbol, color, dashed]) => {
    path(l.g, { color, implicit: dashed }, [[x, y], [x + 18, y]], 2.5);
    l.g.font = font(14, '700');
    const wide = (words ? l.g.measureText(`${tr(words)} `).width : 0) + (symbol ? 12 : 0);
    named(l.g, words ? tr(words) : '', symbol, [x + 26 + wide / 2, y], color);
    x += 42 + wide;
  });
}

/** The plan of two ZMPs from the moment NOW: one while the right foot is on the ground, and one after it lifts. */
const planOf = (x0: State, right: number, left: number) => {
  const steps = Math.round((2 * STEP_TIME) / DT), push: Point[] = [], body: Point[] = [[x0[0], x0[1]]], states = [x0], lifts = downTimes(phase(NOW).k + 1)[1];
  let x = x0;
  for (let i = 0; i < steps; i++) { const p: Point = [pushAt(NOW + i * DT)[0], NOW + (i + 1) * DT <= lifts + 1e-9 ? right : left]; push.push(p); x = next(x, p); body.push([x[0], x[1]]); states.push(x); }
  return { push, body, states };
};
const nowState = () => mpcRun().states[Math.round(NOW / DT)];
/** The first state past the outer edge of a foot and still moving outward: no ZMP inside the feet can bring it back. */
const lost = (states: State[]) => { const i = states.findIndex(x => abs(x[1]) > foothold(0)[1] + SOLE.width / 2 && x[1] * x[3] > 0); return i < 0 ? Infinity : i; };

/** Draws in orange the ZMPs of a plan that lie outside the support polygon; says whether there are any. */
function offFeet(l: Lane, push: Point[], t0: number) {
  let any = false;
  push.forEach((p, i) => {
    if (inside(p, feetDuring(t0 + i * DT))) return;
    any = true;
    const y = l.Y(max(l.lo - 0.01, min(l.hi + 0.01, p[1])));
    l.g.strokeStyle = OUTSIDE; l.g.lineWidth = 3; segment(l.g, [l.X(t0 + i * DT), y], [l.X(min(l.to, t0 + (i + 1) * DT)), y]);
  });
  return any;
}

/** The predicted path of a plan in a lane: a dot for each state, orange from state `fell` on. */
function drawPlan(l: Lane, plan: Plan, t0: number, fell = Infinity, dashed = false) {
  const pts = plan.body.map((b, i): Pt => [l.X(t0 + i * DT), l.Y(max(l.lo - 0.01, min(l.hi + 0.01, b[1])))]);
  l.g.save(); l.g.beginPath(); l.g.rect(l.box.l, l.box.t - 4, l.box.r - l.box.l, l.box.b - l.box.t + 8); l.g.clip();
  path(l.g, { color: BODY, implicit: dashed }, pts.slice(0, min(pts.length, fell + 1)), 2.5);
  if (fell < Infinity) path(l.g, { color: OUTSIDE }, pts.slice(fell), 2.5);
  pts.forEach((p, i) => { l.g.fillStyle = i >= fell ? OUTSIDE : BODY; disc(l.g, p, i ? 2.2 : 5); });
  l.g.restore();
}

/** Section 3: choose two ZMPs and see where the model takes the body. */
export function predictFigure() {
  let best = false;
  const x0 = nowState(), END = NOW + 2 * STEP_TIME, FROM = NOW - 0.2;
  const bestPlan = () => mpcController({ N: Math.round((END - NOW) / DT) })(x0, NOW);
  const show = () => {
    press(best ? 'planBest' : 'planOwn', best ? 'planOwn' : 'planBest');
    const right = +input('pRight').value / 100, left = +input('pLeft').value / 100;
    $('pRightv').textContent = best ? '—' : `${cm(right)} cm`; $('pLeftv').textContent = best ? '—' : `${cm(left)} cm`;
    document.querySelectorAll<HTMLElement>('#predictPanel .slider').forEach(e => { e.style.opacity = best ? '.4' : ''; });
    const own = planOf(x0, right, left), plan = best ? bestPlan() : own, fell = best ? Infinity : lost(own.states), l = lane('predictLane', FROM, END);
    feetBands(l);
    bodyLine(l, mpcRun(), NOW, OTHER);
    pushLine(l, plan.push, NOW, END);
    const off = offFeet(l, plan.push, NOW);
    drawPlan(l, plan, NOW, fell);
    cursor(l, NOW);
    named(l.g, '', 'x_0', [l.X(NOW) - 18, l.Y(x0[1]) - 14], BODY);
    const iLabel = 6, at = plan.body[iLabel];
    named(l.g, '', 'x_i', [l.X(NOW + iLabel * DT) + 4, l.Y(at[1]) + (at[1] > x0[1] ? -16 : 18)], BODY);
    label(l.g, 'before now', [l.X(FROM + 0.1), l.box.t - 16], OTHER);
    label(l.g, 'predicted', [l.X(NOW + STEP_TIME), l.box.t - 16], BODY);
    const swung = own.states.some(x => abs(x[1]) > foothold(0)[1]);
    $('planNow').textContent = tr(best ? 'The plan of MPC: one ZMP every 20 ms, all inside the support polygon.' : off ? 'A ZMP is outside the support polygon (orange): the ground cannot push there.' : fell < Infinity ? 'The body passes the outer edge of a foot: every ZMP on the feet is now on its inner side and pushes it further out.' : swung ? 'Not yet: the body swings out past the middle of a foot.' : 'Done: the body stays between the middles of the feet while each foot carries.');
  };
  input('pRight').oninput = input('pLeft').oninput = () => { best = false; show(); };
  $('planOwn').onclick = () => { best = false; show(); };
  $('planBest').onclick = () => { best = true; show(); };
  let w = 0;
  return () => { if ($('predictLane').clientWidth !== w) { w = $('predictLane').clientWidth; show(); } };
}

/** The cost of the plan of two ZMPs, as a quadratic: J = ½ zᵀHz + fᵀz + c. */
function twoCost(x0: State) {
  const { P } = lqr(WEIGHTS), Q = [[WEIGHTS.position, 0], [0, WEIGHTS.speed]];
  const J = (a: number, b: number) => {
    const { push } = planOf(x0, a, b), n = push.length;
    let s = 0, x = x0;
    for (let i = 0; i < n; i++) {
      s += WEIGHTS.push * (push[i][1] - pushAt(NOW + i * DT)[1]) ** 2;
      x = next(x, push[i]);
      const e = [x[1] - pushAt(NOW + (i + 1) * DT)[1], x[3]], W = i === n - 1 ? P : Q;
      s += e[0] * (W[0][0] * e[0] + W[0][1] * e[1]) + e[1] * (W[1][0] * e[0] + W[1][1] * e[1]);
    }
    return s;
  };
  const h = 0.01, J0 = J(0, 0), ga = (J(h, 0) - J(-h, 0)) / (2 * h), gb = (J(0, h) - J(0, -h)) / (2 * h);
  const Haa = (J(h, 0) - 2 * J0 + J(-h, 0)) / h / h, Hbb = (J(0, h) - 2 * J0 + J(0, -h)) / h / h, Hab = (J(h, h) - J(h, -h) - J(-h, h) + J(-h, -h)) / (4 * h * h);
  const det = Haa * Hbb - Hab * Hab, a = -(Hbb * ga - Hab * gb) / det, b = -(-Hab * ga + Haa * gb) / det;
  return { H: [[Haa, Hab], [Hab, Hbb]], best: [a, b] as Pt };
}

/** Section 4: every plan of two ZMPs is a point; rings of equal cost around the cheapest. */
export function costFigure() {
  const { H, best } = twoCost(nowState()), half = SOLE.width / 2, right = foothold(1)[1], left = foothold(2)[1];
  // the rings are long and thin: the two ZMPs can make up for each other
  const tr2 = H[0][0] + H[1][1], root = sqrt((tr2 * tr2) / 4 - (H[0][0] * H[1][1] - H[0][1] ** 2)), big = tr2 / 2 + root, small = tr2 / 2 - root, angle = atan2(big - H[0][0], H[0][1]);
  let drawn = 0;
  return () => {
    if ($('costFig').clientWidth === drawn) return;
    drawn = $('costFig').clientWidth;
    const { g, w, h } = canvas('costFig'), size = min(w - 90, h - 70), box: Box = { l: (w - size) / 2 + 24, r: (w + size) / 2 + 24, t: 14, b: 14 + size };
    const LO = -0.13, HI = -0.01, X = (a: number) => box.l + ((box.r - box.l) * (a - LO)) / (HI - LO), Y = (b: number) => box.b - ((box.b - box.t) * (b + HI)) / (HI - LO);
    axes(g, box, [-0.12, -0.08, -0.04].map(v => [X(v), signed(100 * v)]), [0.04, 0.08, 0.12].map(v => [Y(v), signed(100 * v)]));
    g.save(); g.beginPath(); g.rect(box.l, box.t, box.r - box.l, box.b - box.t); g.clip();
    g.fillStyle = 'rgba(118,185,0,.16)'; g.strokeStyle = FOOT; g.lineWidth = 2;
    const sx = X(right - half), sy = Y(left + half), sw = X(right + half) - sx, sh = Y(left - half) - sy;
    g.fillRect(sx, sy, sw, sh); g.strokeRect(sx, sy, sw, sh);
    [0.015, 0.03, 0.045, 0.06, 0.075].forEach(long => {
      const short = long * sqrt(small / big), pts: Pt[] = [];
      for (let k = 0; k <= 96; k++) {
        const u = (k / 96) * 2 * PI, a = short * cos(u), b = long * sin(u);
        pts.push([X(best[0] + a * cos(angle) - b * sin(angle)), Y(best[1] + a * sin(angle) + b * cos(angle))]);
      }
      path(g, { color: OTHER }, pts, 1.2);
    });
    g.restore();
    g.fillStyle = PUSH; disc(g, [X(best[0]), Y(best[1])], 6);
    label(g, 'lowest cost without constraints', [X(best[0]) - 10, Y(best[1]) + 18], PUSH, 'right');
    label(g, 'both ZMPs on the feet', [sx, sy - 12], FOOT, 'left');
    label(g, 'ZMP while the right foot carries (cm)', [(box.l + box.r) / 2, box.b + 38], OTHER, 'center', box.r - box.l);
    g.save(); g.translate(box.l - 40, (box.t + box.b) / 2); g.rotate(-PI / 2); label(g, 'ZMP while the left foot carries (cm)', [0, 0], OTHER, 'center', box.b - box.t); g.restore();
  };
}

/** Section 5: the plan at the same moment without and with the limits, and what each does over the whole walk. */
export function limitFigure() {
  let limited = false;
  const x0 = nowState(), END = NOW + N * DT;
  const raw = () => mpcController({ N, clipped: true })(x0, NOW).wanted!, kept = () => mpcController({ N })(x0, NOW).push;
  const show = () => {
    press(limited ? 'withLimits' : 'noLimits', limited ? 'noLimits' : 'withLimits');
    const push = limited ? kept() : raw(), l = lane('limitPlan', NOW - 0.1, END, { lo: -0.16, hi: 0.16 });
    feetBands(l);
    pushLine(l, push, NOW, END);
    offFeet(l, push, NOW);
    if (!limited) {
      const used = clip(push[0], feetDuring(NOW)), at = l.X(NOW + DT / 2);
      arrow(l.g, [at, l.Y(push[0][1])], [at, l.Y(used[1]) + 3], PUSH);
      l.g.fillStyle = PUSH; disc(l.g, [at, l.Y(used[1])], 4);
      label(l.g, 'clipped', [at - 8, l.Y(used[1])], PUSH, 'right');
    }
    let x = x0; const body: Point[] = [[x0[0], x0[1]]];
    push.forEach(p => { x = next(x, p); body.push([x[0], x[1]]); });
    drawPlan(l, { push, body }, NOW, Infinity, true);
    cursor(l, NOW);
    laneKey(l, [['on the feet', 'p', PUSH, false], ['outside', 'p', OUTSIDE, false], ['predicted', 'c', BODY, true]]);
    const r = limited ? mpcRun() : clippedRun(), m = lane('limitRun', 0, SECONDS);
    feetBands(m);
    pushLine(m, r.pushes, 0, SECONDS);
    bodyLine(m, r, SECONDS);
    $('limitNow').textContent = tr(limited ? 'Every ZMP of the plan is on the feet, the first one at the inner edge, and the robot walks.' : 'The plan counts on later ZMPs between the feet, so its first ZMP is far out. Clipped onto the foot, it still pushes the body too far, and the robot falls.');
  };
  $('noLimits').onclick = () => { limited = false; show(); };
  $('withLimits').onclick = () => { limited = true; show(); };
  let w = 0;
  return () => { if ($('limitPlan').clientWidth !== w) { w = $('limitPlan').clientWidth; show(); } };
}

/** Section 6: after a push, following the first plan against planning again at every step. */
export function replanFigure() {
  const END = 1.4, tick = clock(END);
  return (passed: number) => {
    const t = tick(passed);
    for (const [id, r, again] of [['followLane', followRun(), false], ['replanLane', replanRun(), true]] as const) {
      const l = lane(id, 0, END);
      feetBands(l);
      bodyLine(l, r, END, 'rgba(255,255,255,.22)');
      const k = min(r.plans.length - 1, Math.floor(t / DT)), plan = r.plans[again ? k : 0], t0 = again ? k * DT : 0;
      path(l.g, { color: BODY, implicit: true }, plan.body.map((b, i): Pt => [l.X(t0 + i * DT), l.Y(max(-0.13, min(0.13, b[1])))]).filter(p => p[0] <= l.box.r), 2);
      pushLine(l, r.pushes, 0, t);
      bodyLine(l, r, t);
      cursor(l, t);
      l.g.strokeStyle = OTHER; l.g.lineWidth = 2; l.g.setLineDash([2, 4]); segment(l.g, [l.X(KICK.t), l.box.t], [l.X(KICK.t), l.box.b]); l.g.setLineDash([]);
      label(l.g, 'shove', [l.X(KICK.t) + 6, l.box.t + 10], OTHER, 'left');
      laneKey(l, [['', 'c', BODY, false], ['planned', 'c', BODY, true], ['', 'p', PUSH, false]]);
    }
  };
}

/** Section 7: three horizons, and the stretch of time the plan sees at each moment. */
export function aheadFigure() {
  const tick = clock(SECONDS), choices: [string, number, string][] = [
    ['ahead8', 8, 'Falls: the plan sees the next foot too late to start the body toward it.'],
    ['ahead9', 9, 'Walks: one step of 20 ms more, and the plan sees the next foot in time.'],
    ['ahead25', 25, 'Walks, far from the limit. The rest of the lecture uses 0.5 s.']];
  let n = 8;
  const show = () => choices.forEach(([id, m, say]) => { $(id).setAttribute('aria-pressed', String(m === n)); if (m === n) $('aheadNow').textContent = tr(say); });
  choices.forEach(([id, m]) => { $(id).onclick = () => { n = m; show(); }; });
  show();
  return (passed: number) => {
    const r = mpcRun(n), t = upTo(tick(passed), r.fell), l = lane('aheadLane', 0, SECONDS, { top: 30 });
    l.g.fillStyle = 'rgba(255,255,255,.1)'; l.g.fillRect(l.X(t), l.box.t, min(l.box.r, l.X(t + n * DT)) - l.X(t), l.box.b - l.box.t);
    label(l.g, 'horizon', [min(l.box.r - 30, l.X(t + (n * DT) / 2)), l.box.t - 16], OTHER);
    feetBands(l);
    pushLine(l, r.pushes, 0, t);
    bodyLine(l, r, t);
    cursor(l, t);
  };
}

/** Section 8: MPC walking live, with its plan; the reader pushes it. */
export function allFigure() {
  let control = mpcController({ N }), x: State = [0, 0, 0, 0], t = 0, plan = control(x, 0), p = plan.push[0], step = 0, fell = Infinity, pushedAt = -1, restart = 0, before: Plan | undefined;
  const reset = () => { control = mpcController({ N }); x = [0, 0, 0, 0]; t = 0; step = 0; plan = control(x, 0); p = plan.push[0]; fell = Infinity; pushedAt = -1; before = undefined; say(); };
  const say = () => { $('allNow').textContent = tr(fell < Infinity ? 'It fell: the next foot lands where it was planned, too far from the body.' : pushedAt < 0 ? 'Walking with a plan of the next 0.5 s.' : t - pushedAt > 1 ? 'The body swings between the feet again.' : 'Shoved: the new plan (white) bends away from the old one (grey).'); };
  const show = () => { $('strengthv').textContent = `${input('strength').value} cm/s`; };
  input('strength').oninput = show;
  show();
  $('pushIt').onclick = () => { if (fell < Infinity) return; before = plan; x = [x[0], x[1], x[2], x[3] + +input('strength').value / 100]; pushedAt = t; say(); };
  say();
  return (passed: number) => {
    if (fell < Infinity) { restart += passed; if (restart > 2) { restart = 0; reset(); } }
    else {
      const target = t + passed * SLOW;
      while ((step + 1) * DT <= target) {
        x = next(x, p); step++;
        plan = control(x, step * DT); p = plan.push[0];
        if (Math.hypot(x[0] - p[0], x[1] - p[1]) > FALLEN) { fell = step * DT; say(); break; }
      }
      const was = pushedAt >= 0 && t - pushedAt <= 1;
      t = target;
      if (was && t - pushedAt > 1) say();
    }
    const shown = fell < Infinity ? x : advance(x, p, t - step * DT);
    const fresh = pushedAt >= 0 && t - pushedAt <= 1 && fell === Infinity;
    drawTop('allTop', shown, p, t, { plan: fell < Infinity ? undefined : plan, old: fresh ? before : undefined, shove: fresh && t - pushedAt < 0.15, fell: fell < Infinity });
  };
}
