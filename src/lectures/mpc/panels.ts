/** The figures of the eight sections. */
import { axes, canvas, disc, path, segment, type Box } from '../../lib/canvas';
import { $, input } from '../../lib/dom';
import { arrow, label, measure, named } from '../../lib/figure';
import { t as tr } from '../../lib/i18n';
import type { Point as Pt } from '../../lib/svg';
import { BODY, FOOT, OTHER, OUTSIDE, PUSH } from './colors';
import { WEIGHTS, clip, lqr, mpcController, type Plan, type Run } from './control';
import { FOOT_DIM, FOOT_FILL, back, body, columns, feet, frame, now, planned, stateAt, trail, zmps, type Trail } from './draw';
import { KICK, N, NOW, SECONDS, SLOW, clippedRun, followRun, lqrRun, mpcRun, replanRun } from './runs';
import { FOOT as SOLE, HEIGHT } from '../walking/gait';
import { DT, FALLEN, STEP_TIME, START, advance, downTimes, feetDuring, phase, foothold, inside, next, pushAt, type Point, type State } from './walk';
import './zh';

const { abs, max, min, sqrt, PI } = Math, PAUSE = 1;
/** A side-to-side position in words, as the sliders and the chart show it: left or right of the middle. */
const side = (y: number) => abs(y) < 0.0005 ? '0 cm' : tr(`${(100 * abs(y)).toFixed(1)} cm ${y > 0 ? 'left' : 'right'}`);

let paused = false;
addEventListener('click', e => { if ((e.target as HTMLElement).matches('.panel canvas')) paused = !paused; });
/** A clock that plays `length` seconds of walk at a quarter of the real speed, rests a second, and starts again; a click on a figure pauses it. `holds` are moments where it stops for a second. */
function clock(length: number, holds: number[] = []) {
  let t = 0, held = PAUSE;
  return (passed: number) => {
    if (paused) return min(t, length);
    if (held < PAUSE) { held += passed; return t; }
    const hold = holds.find(h => t < h && t + passed * SLOW >= h);
    if (hold !== undefined) { t = hold; held = 0; return t; }
    t += passed * SLOW; if (t > length + PAUSE * SLOW * 4) t = 0;
    return min(t, length);
  };
}
/** After a fall the figure stops at the moment of the fall. */
const upTo = (t: number, fell: number) => min(t, fell);
/** Titles over columns, shrunk to fit their width. */
const titles = (g: CanvasRenderingContext2D, boxes: Box[], words: string[], y = 12) => boxes.forEach((b, i) => label(g, words[i], [(b.l + b.r) / 2, y], BODY, 'center', b.r - b.l));
/** A line across a chart at the time of the shove, with an arrow toward the left. */
function shoveMark(l: Trail) {
  const y = l.Y(KICK.t);
  l.g.strokeStyle = OTHER; l.g.lineWidth = 1.5; l.g.setLineDash([2, 4]); segment(l.g, [l.box.l, y], [l.box.r, y]); l.g.setLineDash([]);
  arrow(l.g, [l.box.l + 30, y - 10], [l.box.l + 2, y - 10], OTHER);
  label(l.g, 'shove', [l.box.l + 2, y - 26], OTHER, 'left');
}

/** Section 1: the same footsteps under LQR and under MPC, each from behind and as a trail. */
export function goalFigure() {
  const END = 1.2, tick = clock(END, [lqrRun().fell]);
  return (passed: number) => {
    const t = tick(passed), { g, boxes } = columns('goalFig', 2, 0, 48);
    const k = (boxes[0].r - boxes[0].l) / 0.3, backH = k * HEIGHT + 40;
    titles(g, boxes, ['LQR', 'MPC']);
    ([lqrRun(), mpcRun()] as Run[]).forEach((r, i) => {
      const l = trail(g, { ...boxes[i], t: 26 + backH + 20 }, 0, END), u = upTo(t, r.fell), s = stateAt(r, u);
      frame(l, { ticks: i === 0 });
      feet(l);
      zmps(l, r.pushes, 0, u);
      body(l, r, u);
      now(l, u);
      back(l, 26 + backH, s.x, s.p, u, s.fell, { accel: false, gap: false });
      if (s.fell) label(g, 'fell', [(l.box.l + l.box.r) / 2, 34], OUTSIDE);
    });
  };
}

/** Section 2: LQR from behind, over a trail of its side-to-side position, with the ZMP it asked for. */
export function lateFigure() {
  const END = 0.8, tick = clock(END, [0.205, 0.41, lqrRun().fell]);
  return (passed: number) => {
    const t = tick(passed), r = lqrRun(), u = upTo(t, r.fell), s = stateAt(r, u), { g, boxes } = columns('lateFig', 1, 0, 48);
    const k = (boxes[0].r - boxes[0].l) / 0.3, backH = min(k * HEIGHT + 50, (boxes[0].b - boxes[0].t) * 0.42);
    const l = trail(g, { ...boxes[0], t: backH + 24 }, 0, END);
    frame(l);
    feet(l);
    body(l, mpcRun(), u, OTHER, true);
    const wanted = r.plans.map(p => p.wanted![0]);
    zmps(l, wanted.map((p, i) => (abs(p[1] - r.pushes[i][1]) > 0.002 ? p : [NaN, NaN] as Point)), 0, u, OUTSIDE);
    zmps(l, r.pushes, 0, u);
    body(l, r, u);
    now(l, u);
    back(l, backH, s.x, s.p, u, s.fell, { up: min(k, (backH - 50) / HEIGHT) });
    label(g, `t = ${u.toFixed(2)} s`, [l.box.l, 12], OTHER, 'left');
    if (s.fell) label(g, 'fell', [l.box.r, 12], OUTSIDE, 'right');
  };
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

/** Section 3: choose two ZMPs and see where the model takes the body. */
export function predictFigure() {
  let best = false;
  const x0 = nowState(), END = NOW + 2 * STEP_TIME, FROM = NOW - 0.2;
  const bestPlan = () => mpcController({ N: Math.round((END - NOW) / DT) })(x0, NOW);
  const show = () => {
    $('planOwn').setAttribute('aria-pressed', String(!best)); $('planBest').setAttribute('aria-pressed', String(best));
    // the sliders count toward the right, as the chart does
    const right = -input('pRight').value / 100, left = -input('pLeft').value / 100;
    $('pRightv').textContent = best ? '—' : side(right); $('pLeftv').textContent = best ? '—' : side(left);
    document.querySelectorAll<HTMLElement>('#predictPanel .slider').forEach(e => { e.style.opacity = best ? '.4' : ''; });
    const own = planOf(x0, right, left), plan = best ? bestPlan() : own, fell = best ? Infinity : lost(own.states);
    const { g, boxes } = columns('predictFig', 1, 10, 48), l = trail(g, boxes[0], FROM, END, -0.16, 0.16);
    frame(l);
    feet(l, (_, b) => ({ fill: b <= NOW + 1e-9 ? FOOT_DIM : FOOT_FILL }));
    body(l, mpcRun(), NOW, OTHER);
    zmps(l, plan.push, NOW, END);
    const pts = plan.body.map((b, i): Pt => [l.X(max(l.lo, min(l.hi, b[1]))), l.Y(NOW + i * DT)]);
    path(g, { color: BODY, implicit: false }, pts.slice(0, min(pts.length, fell + 1)), 2.5);
    if (fell < Infinity) path(g, { color: OUTSIDE }, pts.slice(fell), 2.5);
    pts.forEach((p, i) => { g.fillStyle = i >= fell ? OUTSIDE : BODY; disc(g, p, i ? 2.4 : 5); });
    now(l, NOW);
    named(g, '', 'x_0', [pts[0][0] + 22, pts[0][1] + 2], BODY);
    const iLabel = 6;
    named(g, '', 'x_i', [pts[iLabel][0] + 22, pts[iLabel][1]], BODY);
    label(g, 'before now', [l.box.l + 4, l.Y(FROM + 0.1)], OTHER, 'left');
    label(g, 'predicted', [l.box.l + 4, l.Y(NOW + 0.1)], BODY, 'left');
    const off = plan.push.some((p, i) => !inside(p, feetDuring(NOW + i * DT))), swung = own.states.some(x => abs(x[1]) > foothold(0)[1]);
    $('planNow').textContent = tr(best ? 'The plan of MPC: one ZMP every 20 ms, all inside the support polygon.' : off ? 'A ZMP is outside the support polygon (orange): the ground cannot push there.' : fell < Infinity ? 'The body passes the outer edge of a foot: every ZMP on the feet is now on its inner side and pushes it further out.' : swung ? 'Not yet: the body swings out past the middle of a foot.' : 'Done: the body stays between the middles of the feet while each foot carries.');
  };
  input('pRight').oninput = input('pLeft').oninput = () => { best = false; show(); };
  $('planOwn').onclick = () => { best = false; show(); };
  $('planBest').onclick = () => { best = true; show(); };
  let w = 0;
  return () => { if ($('predictFig').clientWidth !== w) { w = $('predictFig').clientWidth; show(); } };
}

/** The cost of the plan of two ZMPs, as a quadratic around its lowest point: J = J* + ½ (z − z*)ᵀ H (z − z*). */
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
  const rise = (u: number, v: number) => 0.5 * (Haa * (u - a) ** 2 + 2 * Hab * (u - a) * (v - b) + Hbb * (v - b) ** 2);
  return { rise, best: [a, b] as Pt };
}

/** Section 4: every plan of two ZMPs is a point; the cost as a bowl seen from above, darker where it is lower. */
export function costFigure() {
  const { rise, best } = twoCost(nowState()), half = SOLE.width / 2, right = foothold(1)[1], left = foothold(2)[1];
  // the lowest cost on the square of plans on the feet, searched on a fine grid
  let kept: Pt = [right, left], low = Infinity;
  for (let i = 0; i <= 200; i++) for (let j = 0; j <= 200; j++) {
    const u = right - half + (2 * half * i) / 200, v = left - half + (2 * half * j) / 200, c = rise(u, v);
    if (c < low) { low = c; kept = [u, v]; }
  }
  // rings 2.5, 6 and 12 times the cost rise of the ring that touches the square, so that they close inside the chart
  const touching = rise(kept[0], kept[1]), levels = [2.5, 6, 12].map(m => m * touching), top = rise(right, left);
  let drawn = 0;
  return () => {
    if ($('costFig').clientWidth === drawn) return;
    drawn = $('costFig').clientWidth;
    const { g, w, h } = canvas('costFig'), size = min(w - 70, h - 64), box: Box = { l: 56, r: 56 + size, t: 8, b: 8 + size };
    // across: the ZMP while the right foot carries, in cm to the right; up: the one while the left foot carries, in cm to the left
    const LO = -0.01, HI = 0.13, X = (u: number) => box.l + ((box.r - box.l) * (-u - LO)) / (HI - LO), Y = (v: number) => box.b - ((box.b - box.t) * (v - LO)) / (HI - LO);
    const cell = 4;
    for (let px = box.l; px < box.r; px += cell) for (let py = box.t; py < box.b; py += cell) {
      const u = -(LO + ((px + cell / 2 - box.l) / (box.r - box.l)) * (HI - LO)), v = LO + ((box.b - py - cell / 2) / (box.b - box.t)) * (HI - LO);
      const shade = min(1, sqrt(rise(u, v) / (2 * top)));
      g.fillStyle = `rgba(163,163,163,${(0.05 + 0.5 * shade).toFixed(3)})`; g.fillRect(px, py, cell, cell);
    }
    axes(g, box, [0.04, 0.08, 0.12].map(v => [X(-v), (100 * v).toFixed(0)]), [0.04, 0.08, 0.12].map(v => [Y(v), (100 * v).toFixed(0)]));
    g.save(); g.beginPath(); g.rect(box.l, box.t, box.r - box.l, box.b - box.t); g.clip();
    // rings of equal cost: traced along rays from the lowest point, where the rise is quadratic in the distance
    [...levels, touching].forEach(level => {
      const pts: Pt[] = [];
      for (let k = 0; k <= 180; k++) {
        const th = (k / 180) * 2 * PI, du = Math.cos(th), dv = Math.sin(th), unit = rise(best[0] + du, best[1] + dv);
        const d = sqrt(level / (unit || 1e-12));
        pts.push([X(best[0] + d * du), Y(best[1] + d * dv)]);
      }
      path(g, level === touching ? { color: PUSH, implicit: true } : { color: 'rgba(255,255,255,.6)' }, pts, level === touching ? 2.5 : 1.2);
    });
    g.fillStyle = 'rgba(118,185,0,.18)'; g.strokeStyle = FOOT; g.lineWidth = 2;
    const sx = X(right + half), sy = Y(left + half), sw = X(right - half) - sx, sh = Y(left - half) - sy;
    g.fillRect(sx, sy, sw, sh); g.strokeRect(sx, sy, sw, sh);
    g.restore();
    g.fillStyle = OTHER; disc(g, [X(right), Y(left)], 5);
    label(g, 'both ZMPs at the middles of the feet', [X(right) - 10, Y(left) - 14], OTHER, 'right', X(right) - box.l - 10);
    g.fillStyle = PUSH; disc(g, [X(best[0]), Y(best[1])], 6);
    label(g, 'lowest cost', [X(best[0]) + 12, Y(best[1]) + 8], PUSH, 'left');
    label(g, 'without constraints', [X(best[0]) + 12, Y(best[1]) + 24], PUSH, 'left');
    g.strokeStyle = PUSH; g.lineWidth = 2.5; g.fillStyle = '#111'; disc(g, [X(kept[0]), Y(kept[1])], 6, true);
    label(g, 'lowest cost on the feet', [X(kept[0]) + 12, Y(kept[1]) - 2], PUSH, 'left');
    label(g, 'both ZMPs on the feet', [sx + sw / 2, sy - 12], FOOT);
    label(g, 'ZMP while the right foot carries (cm right)', [(box.l + box.r) / 2, box.b + 40], OTHER, 'center', box.r - box.l);
    g.save(); g.translate(box.l - 40, (box.t + box.b) / 2); g.rotate(-PI / 2); label(g, 'ZMP while the left foot carries (cm left)', [0, 0], OTHER, 'center', box.b - box.t); g.restore();
  };
}

/** Section 5: the plan at the same moment with clipping and with constraints, and what each does over the whole walk. */
export function limitFigure() {
  const x0 = nowState(), END = NOW + N * DT;
  let drawn = 0;
  return () => {
    if ($('limitFig').clientWidth === drawn) return;
    drawn = $('limitFig').clientWidth;
    const { g, boxes } = columns('limitFig', 2, 24, 48), split = boxes[0].t + (boxes[0].b - boxes[0].t) * 0.36;
    titles(g, boxes, ['Clip afterwards', 'Constraints in the plan']);
    [true, false].forEach((clipped, i) => {
      const planBox = { ...boxes[i], t: boxes[i].t + 22, b: split }, runBox = { ...boxes[i], t: split + 46 };
      const push = clipped ? mpcController({ N, clipped: true })(x0, NOW).wanted! : mpcController({ N })(x0, NOW).push;
      const l = trail(g, planBox, NOW - 0.04, END, -0.16, 0.16);
      frame(l, { ticks: i === 0, names: false, every: 0.2 });
      feet(l);
      zmps(l, push, NOW, END);
      let x = x0; const path: Point[] = [[x0[0], x0[1]]];
      push.forEach(p => { x = next(x, p); path.push([x[0], x[1]]); });
      planned(l, path, NOW, BODY);
      now(l, NOW, '');
      // the first ZMP, the only one that is used, drawn large
      const y = l.Y(NOW + DT / 2), used = clipped ? clip(push[0], feetDuring(NOW)) : push[0], at = l.X(used[1]);
      if (clipped) {
        const raw = l.X(max(l.lo, min(l.hi, push[0][1])));
        g.strokeStyle = OUTSIDE; g.lineWidth = 2.5; g.fillStyle = '#111'; disc(g, [raw, y], 6, true);
        arrow(g, [raw, y - 12], [at, y - 12], PUSH);
        label(g, 'as planned', [raw, y + 18], OUTSIDE, 'right');
      }
      g.fillStyle = PUSH; disc(g, [at, y], 6);
      label(g, clipped ? 'clipped' : 'first ZMP', [at, y - 28], PUSH);
      const r = clipped ? clippedRun() : mpcRun(), m = trail(g, runBox, 0, SECONDS, -0.16, 0.16);
      frame(m, { ticks: i === 0 });
      feet(m);
      zmps(m, r.pushes, 0, SECONDS);
      body(m, r, SECONDS);
      if (r.fell < Infinity) label(g, 'fell', [m.X(max(m.lo, min(m.hi, stateAt(r, r.fell).x[1]))) + 12, m.Y(r.fell) - 12], OUTSIDE, 'left');
    });
    label(g, 'the plan made now (0.5 s)', [boxes[0].l, boxes[0].t + 8], OTHER, 'left');
    label(g, 'the whole walk', [boxes[0].l, split + 30], OTHER, 'left');
  };
}

/** Section 6: after a shove, following the first plan against planning again at every step. */
export function replanFigure() {
  const END = 1.4, tick = clock(END, [KICK.t, followRun().fell]);
  return (passed: number) => {
    const t = tick(passed), { g, boxes } = columns('replanFig', 2, 24, 48);
    titles(g, boxes, ['Follow the first plan', 'Plan again every 20 ms']);
    ([[followRun(), false], [replanRun(), true]] as [Run, boolean][]).forEach(([r, again], i) => {
      const l = trail(g, boxes[i], 0, END), u = upTo(t, r.fell);
      frame(l, { ticks: i === 0 });
      feet(l);
      shoveMark(l);
      const k = min(r.plans.length - 1, Math.floor(u / DT)), plan = r.plans[again ? k : 0], t0 = again ? k * DT : 0;
      planned(l, plan.body, t0, BODY);
      zmps(l, r.pushes, 0, u);
      body(l, r, u);
      now(l, u, '');
      // the gap between the body and the plan at the time now
      const c = stateAt(r, u).x[1], want = plan.body[min(plan.body.length - 1, Math.round((u - t0) / DT))][1];
      if (abs(c - want) > 0.012) {
        const y = l.Y(u) + 8, a = l.X(max(l.lo, min(l.hi, c))), b = l.X(want);
        measure(g, [a, y], [b, y]);
        label(g, 'off the plan', [(a + b) / 2, y - 22], BODY);
      }
    });
  };
}

/** Section 7: two horizons side by side, and the stretch of time each plan sees. */
export function aheadFigure() {
  const END = 2, lifts = Array.from({ length: 8 }, (_, k) => START + k * STEP_TIME).filter(s => s > 0.3 && s < END), tick = clock(END, lifts.map(s => s + 0.001));
  const runs: [number, string][] = [[8, '0.16 s'], [9, '0.18 s']];
  return (passed: number) => {
    const t = tick(passed), { g, boxes } = columns('aheadFig', 2, 24, 48), holding = lifts.some(s => abs(t - s - 0.001) < 1e-6);
    titles(g, boxes, runs.map(([, name]) => `horizon ${name}`));
    runs.forEach(([n], i) => {
      // a window that moves with now, about 0.7 s tall, so that 10 ms is several pixels
      const r = mpcRun(n), u = upTo(t, r.fell), H = n * DT, from = max(0, u - 0.4), l = trail(g, boxes[i], from, from + 0.7);
      frame(l, { ticks: i === 0, every: 0.1 });
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(l.box.l, l.Y(u + H), l.box.r - l.box.l, l.Y(u) - l.Y(u + H));
      // the plan sees the feet inside the horizon; below it they are past, above it only outlined
      feet(l, () => ({ fill: FOOT_DIM }), foothold, [l.from, u]);
      feet(l, () => ({ fill: FOOT_FILL }), foothold, [u, u + H]);
      feet(l, () => ({ outline: true }), foothold, [u + H, l.to]);
      const k = min(r.plans.length - 1, Math.floor(u / DT)), plan = r.plans[k];
      if (u < r.fell) { planned(l, plan.body, k * DT, BODY); zmps(l, plan.push, k * DT); }
      body(l, r, u);
      now(l, u, '');
      if (r.fell <= u) label(g, 'fell', [(l.box.l + l.box.r) / 2, l.Y(u) + 18], OUTSIDE);
      if (holding && u < r.fell) {
        // the next foot lands 0.17 s after the old one lifts: a line there, against the top of the band
        const land = downTimes(phase(u).k + 1)[0], seen = land <= u + H + 1e-9;
        // two measures up from now: to the landing of the next foot on the left, to the end of the horizon on the right
        const a0 = l.box.l + 6, b0 = l.box.r - 6, w = l.box.r - l.box.l - 8, mx = (l.box.l + l.box.r) / 2;
        g.strokeStyle = FOOT; g.lineWidth = 1.5; g.setLineDash([3, 3]); segment(g, [a0, l.Y(land)], [b0, l.Y(land)]); g.setLineDash([]);
        measure(g, [a0, l.Y(u)], [a0, l.Y(land)]); measure(g, [b0, l.Y(u)], [b0, l.Y(u + H)]);
        label(g, seen ? 'sees the next foot' : 'next foot not in view', [mx, l.Y(u) + 16], seen ? FOOT : BODY, 'center', w);
        label(g, `next foot lands: ${(land - u).toFixed(2)} s`, [mx, l.Y(u) + 36], FOOT, 'center', w);
        label(g, `horizon: ${(n * DT).toFixed(2)} s`, [mx, l.Y(u) + 54], BODY, 'center', w);
      } else if (l.Y(u + H) > l.box.t + 14) label(g, 'horizon', [l.box.l + 4, l.Y(u + H) - 8], OTHER, 'left');
    });
  };
}

/** Section 8: MPC walking live, with its plan; the reader shoves it. */
export function allFigure() {
  let control = mpcController({ N }), x: State = [0, 0, 0, 0], t = 0, plan = control(x, 0), p = plan.push[0], step = 0, fell = Infinity, pushedAt = -1, restart = 0, before: Plan | undefined, beforeAt = 0;
  const past: { t: number; y: number }[] = [], used: Point[] = [];
  const reset = () => { control = mpcController({ N }); x = [0, 0, 0, 0]; t = 0; step = 0; plan = control(x, 0); p = plan.push[0]; fell = Infinity; pushedAt = -1; before = undefined; past.length = 0; used.length = 0; say(); };
  const say = () => { $('allNow').textContent = tr(fell < Infinity ? 'It fell: the next foot lands where it was planned, too far from the body.' : pushedAt < 0 ? 'Walking with a plan of the next 0.5 s.' : t - pushedAt > 1 ? 'The body swings between the feet again.' : 'Shoved: the new plan (white) bends away from the old one (grey).'); };
  const shove = (v: number) => { if (fell < Infinity) return; before = plan; beforeAt = step * DT; x = [x[0], x[1], x[2], x[3] + v / 100]; pushedAt = t; say(); };
  ([['shove6', 6], ['shove12', 12], ['shove30', 30]] as const).forEach(([id, v]) => { $(id).onclick = () => shove(v); });
  say();
  return (passed: number) => {
    if (fell < Infinity) { restart += passed; if (restart > 2) { restart = 0; reset(); } }
    else {
      const target = t + passed * SLOW;
      while ((step + 1) * DT <= target) {
        used.push(p); x = next(x, p); step++;
        plan = control(x, step * DT); p = plan.push[0];
        if (Math.hypot(x[0] - p[0], x[1] - p[1]) > FALLEN) { fell = step * DT; say(); break; }
      }
      const was = pushedAt >= 0 && t - pushedAt <= 1;
      t = target;
      if (was && t - pushedAt > 1) say();
    }
    const shown = fell < Infinity ? x : advance(x, p, t - step * DT);
    past.push({ t, y: shown[1] });
    while (past.length && past[0].t < t - 1.2) past.shift();
    const fresh = pushedAt >= 0 && t - pushedAt <= 1 && fell === Infinity;
    const from = max(0, t - 0.9), { g, boxes } = columns('allFig', 1, 10, 48), l = trail(g, boxes[0], from, from + 1.5, -0.16, 0.16);
    frame(l, { every: 0.2 });
    feet(l, a => ({ fill: a >= t ? FOOT_DIM : FOOT_FILL }));
    zmps(l, used, 0, t);
    if (fresh && before) planned(l, before.body, beforeAt, OTHER);
    if (fell === Infinity) { planned(l, plan.body, step * DT, BODY); zmps(l, plan.push, step * DT); }
    const pts = past.map((s): Pt => [l.X(max(l.lo, min(l.hi, s.y))), l.Y(s.t)]);
    g.save(); g.beginPath(); g.rect(l.box.l, l.box.t, l.box.r - l.box.l, l.box.b - l.box.t); g.clip();
    path(g, { color: BODY }, pts, 2.5);
    g.restore();
    now(l, t);
    const c: Pt = [l.X(max(l.lo, min(l.hi, shown[1]))), l.Y(t)];
    g.fillStyle = fell < Infinity ? OUTSIDE : BODY; disc(g, c, 6);
    if (fresh && t - pushedAt < 0.15) arrow(g, [c[0] - 10, c[1]], [c[0] - 60, c[1]], OTHER);
    if (fell < Infinity) {
      // the ZMP had to move to the foot that carries now, too far from the body
      const q = l.X(p[1]), y = l.Y(t) - 16;
      measure(g, [c[0], y], [q, y]); label(g, 'c − p', [(c[0] + q) / 2, y - 12], OTHER);
      label(g, 'the old foot lifts: p only on the other', [(l.box.l + l.box.r) / 2, y - 30], OTHER, 'center', l.box.r - l.box.l);
      label(g, 'fell', [c[0] + 12, l.Y(t) + 14], OUTSIDE, 'left');
    }
    if (fell === Infinity) label(g, 'plan', [l.box.r - 2, l.Y(t) - 12], BODY, 'right');
    label(g, 'so far', [l.box.r - 2, l.Y(t) + 30], BODY, 'right');
  };
}
