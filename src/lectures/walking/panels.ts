/** The figures of sections 2, 3 and 5 to 9. */
import { axes, canvas, disc, font, path, segment, type Box } from '../../lib/canvas';
import { GREY } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { arrow, label, measure, named, press } from '../../lib/figure';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import type { Point } from '../../lib/svg';
import { AWAY, BODY, DCM, DOWN, FAINT, OTHER, PUSH, SWING } from './colors';
import { DEFAULT, FOOT, GRAVITY, HEIGHT, OMEGA, SPACING, stepTime, swing, walk, type Gait } from './gait';
import './zh';

/** All walks play at this part of the real speed. */
export const SLOW = 0.25;
/** The gait of the course with longer steps, so that the footprints do not cover each other. */
export const SHOWN: Gait = { ...DEFAULT, step: 0.04 };
const { abs, exp, max, min, PI, sinh } = Math, DARK = '#2b2b2b';
const cm = (m: number, digits = 1) => `${(100 * m).toFixed(digits)} cm`;

/** The walk from above, moving to the right: old footprints, both feet and the body. With `plan` also the paths of the body and of the ZMP. */
export function drawTop(id: string, gait: Gait, time: number, plan: boolean) {
  const { g, w, h } = canvas(id), now = walk(gait, time), T = stepTime(gait), k = min(h / (SPACING + 0.085), w / 0.34), X = (x: number) => w * 0.5 + k * (x - now.body.x), Y = (y: number) => h / 2 - k * y;
  const foot = (x: number, y: number) => { g.beginPath(); g.roundRect(X(x - FOOT.length / 2), Y(y + FOOT.width / 2), k * FOOT.length, k * FOOT.width, 6); };
  const reach = w / 2 / k + FOOT.length, steps = plan ? 4 : min(40, Math.ceil(reach / gait.step));
  g.strokeStyle = FAINT; g.lineWidth = 1;
  for (let i = now.k - steps; i <= now.k + steps; i++) {
    const at = walk(gait, (i + 0.5 * (gait.single / T)) * T).push;
    foot(at.x, at.y); g.stroke();
  }
  if (plan) {
    const times = Array.from({ length: 161 }, (_, i) => time + ((i - 80) / 80) * steps * T), moments = times.map(s => walk(gait, s));
    path(g, { color: PUSH }, moments.map((m): Point => [X(m.push.x), Y(m.push.y)]), 1.5);
    path(g, { color: DCM }, moments.map((m): Point => [X(m.body.x + m.body.vx / OMEGA), Y(m.body.y + m.body.vy / OMEGA)]), 1.5);
    path(g, { color: BODY }, moments.map((m): Point => [X(m.body.x), Y(m.body.y)]), 2.5);
    measure(g, [30, Y(SPACING / 2)], [30, Y(-SPACING / 2)]);
    named(g, '', 'S', [16, h / 2], GREY);
  } else {
    // the step length, from the stance foot to the next footprint of the other foot
    const a = walk(gait, (now.k + 1 + 0.5 * (gait.single / T)) * T).push, b = walk(gait, (now.k + 2 + 0.5 * (gait.single / T)) * T).push, y = Y(SPACING / 2 + FOOT.width / 2) - 16;
    g.strokeStyle = '#555'; g.lineWidth = 1; g.setLineDash([3, 4]);
    segment(g, [X(a.x), y], [X(a.x), Y(a.y)]); segment(g, [X(b.x), y], [X(b.x), Y(b.y)]); g.setLineDash([]);
    measure(g, [X(a.x), y], [X(b.x), y]);
    named(g, '', 'L', [X((a.x + b.x) / 2), y - 16], GREY);
  }
  now.feet.forEach(({ x, y, down }, i) => {
    foot(x, y);
    g.fillStyle = down ? DOWN : DARK; g.fill();
    g.strokeStyle = down ? DOWN : OTHER; g.lineWidth = 2; g.stroke();
    if (!plan) label(g, i ? 'right' : 'left', [X(x), Y(y)], down ? '#fff' : OTHER);
  });
  g.fillStyle = BODY; disc(g, [X(now.body.x), Y(now.body.y)], 8);
  named(g, '', 'c', [X(now.body.x) + 16, Y(now.body.y) - 16], BODY);
  arrow(g, [w - 64, plan ? 14 : h / 2], [w - 8, plan ? 14 : h / 2], GREY);
  label(g, 'forward', [w - 36, (plan ? 14 : h / 2) + 14], GREY);
  if (plan) { g.fillStyle = PUSH; disc(g, [X(now.push.x), Y(now.push.y)], 6); }
}

/** Section 2: which foot is on the ground, from above and against time. */
export function timingFigure() {
  const WINDOW = 1.2;
  let gait = SHOWN, time = 0;
  const show = () => {
    const part = time / stepTime(gait);
    gait = { ...SHOWN, double: +input('double').value / 100 };
    time = (part % 2) * stepTime(gait);
    $('doublev').textContent = `${gait.double.toFixed(3)} s`;
    $('timingNow').textContent = t(`Step ${cm(gait.step, 0)}: ${(1 / stepTime(gait)).toFixed(1)} steps a second, ${((100 * gait.step) / stepTime(gait)).toFixed(0)} cm/s`);
  };
  input('double').oninput = show;
  show();
  return (passed: number) => {
    time += passed * SLOW;
    drawTop('timingTop', gait, time, false);
    const { g, w, h } = canvas('timingFig'), box: Box = { l: 52, r: w - 10, t: 40, b: h - 40 }, T = stepTime(gait), row = (box.b - box.t) / 2;
    const X = (s: number) => box.l + (box.r - box.l) * (0.5 + (s - time) / WINDOW);
    g.save(); g.beginPath(); g.rect(box.l, 0, box.r - box.l, h); g.clip();
    const first = Math.floor((time - WINDOW / 2) / T) - 1;
    for (let k = first; k * T < time + WINDOW / 2; k++) {
      const y = box.t + abs(k % 2) * row;
      // a foot is down while it carries alone, and in both phases with two feet around that
      const from = X(k * T - gait.double), to = X(k * T + T);
      g.fillStyle = DOWN; g.beginPath(); g.roundRect(from, y + 6, to - from, row - 12, 5); g.fill();
      if (gait.double > 0.012) { g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(X(k * T + gait.single), box.t, X(k * T + T) - X(k * T + gait.single), box.b - box.t); }
    }
    g.restore();
    // the two times of the text, on the first step that starts right of now
    const k = Math.floor(time / T) + 1;
    measure(g, [X(k * T), 26], [X(k * T + gait.single), 26]);
    named(g, '', 'T_s', [(X(k * T) + X(k * T + gait.single)) / 2, 12], '#fff');
    if (gait.double > 0.012) {
      const a = X(k * T + gait.single), b = X(k * T + T), at = b + 4;
      g.strokeStyle = GREY; measure(g, [a, 26], [b, 26]);
      named(g, '', 'T_d', [at + 12, 12], '#fff');
    }
    g.strokeStyle = '#fff'; g.lineWidth = 2; segment(g, [X(time), box.t - 4], [X(time), box.b + 4]);
    label(g, 'left', [box.l - 10, box.t + row / 2], OTHER, 'right'); label(g, 'right', [box.l - 10, box.t + row * 1.5], OTHER, 'right');
    g.font = font(12); g.fillStyle = OTHER; g.textAlign = 'center'; g.textBaseline = 'middle';
    [-0.4, -0.2, 0.2, 0.4].forEach(s => g.fillText(`${signed(s)} s`, X(time + s), box.b + 14));
    label(g, 'now', [X(time), box.b + 14], '#fff');
    g.font = font(12); g.fillStyle = OTHER; g.fillText(t('time'), X(time), box.b + 32);
  };
}

/** A view from the side that is `metres` wide, with room for a body `most` metres above the ground and `below` pixels under it. */
function side(id: string, metres: number, centre = 0, most = HEIGHT, below = 34) {
  const { g, w, h } = canvas(id), k = min(w / metres, (h - 36 - below) / (most + 0.03)), ground = h - below, X = (x: number) => w / 2 + k * (x - centre), Y = (z: number) => ground - k * z;
  g.strokeStyle = '#444'; g.lineWidth = 1; segment(g, [0, ground], [w, ground]);
  const foot = (x: number, color: string, z = 0, fill = true) => {
    g.beginPath(); g.roundRect(X(x - FOOT.length / 2), Y(z) - 12, k * FOOT.length, 12, 4);
    if (fill) { g.fillStyle = color; g.fill(); } else { g.strokeStyle = color; g.lineWidth = 1.5; g.stroke(); }
  };
  const height = (tall = HEIGHT) => {
    g.strokeStyle = '#333'; g.lineWidth = 1; g.setLineDash([3, 5]); segment(g, [24, Y(tall)], [w, Y(tall)]); g.setLineDash([]);
    g.strokeStyle = GREY; measure(g, [24, Y(tall)], [24, ground]);
    named(g, '', 'h', [40, (Y(tall) + ground) / 2], GREY);
  };
  return { g, w, h, k, ground, X, Y, foot, height };
}

/** The DCM as a yellow mark pointing up at the ground from below, with its name under it. */
function dcmMark(g: CanvasRenderingContext2D, x: number, ground: number) {
  g.fillStyle = DCM; g.beginPath(); g.moveTo(x, ground + 2); g.lineTo(x - 7, ground + 14); g.lineTo(x + 7, ground + 14); g.closePath(); g.fill();
  named(g, '', 'ξ', [x, ground + 54], DCM);
}

/** Pressures at `n` places from heel to toe whose weighted average is `p`; the shape is made up, only the average is meant. */
function pressures(p: number, n: number) {
  const half = FOOT.length / 2, xs = Array.from({ length: n }, (_, i) => -half + (i * FOOT.length) / (n - 1));
  const average = (k: number) => { const q = xs.map(x => exp(k * (x - p))); return xs.reduce((s, x, i) => s + x * q[i], 0) / q.reduce((s, v) => s + v, 0); };
  if (abs(p) >= half - 1e-6) return xs.map(x => (abs(x - Math.sign(p) * half) < 1e-9 ? 1 : 0));
  let lo = -4000, hi = 4000;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (average(mid) < p) lo = mid; else hi = mid; }
  const q = xs.map(x => exp(((lo + hi) / 2) * (x - p))), sum = q.reduce((s, v) => s + v, 0);
  return q.map(v => v / sum);
}

/** Section 3: the pressure under one foot, and the one push at p that replaces it. */
export function pressureFigure() {
  const N = 13;
  const show = () => {
    const p = +input('cop').value;
    $('copv').textContent = `${signed(p)} cm`;
    $('pressureNow').textContent = t(abs(p) >= 3 ? 'All the load is under the edge: p cannot move further.' : abs(p) < 0.01 ? 'The pressure is even: p is under the ankle.' : p > 0 ? 'More load under the toe: p moves forward.' : 'More load under the heel: p moves back.');
  };
  input('cop').oninput = show;
  show();
  return () => {
    const p = +input('cop').value / 100, q = pressures(p, N), { g, w, h } = canvas('pressureFig');
    const k = (w - 220) / FOOT.length, ground = max(90, h * 0.28), X = (x: number) => w / 2 + k * x;
    const room = max(40, min(300, h - ground - 110)), scale = min((N * room) / 4, room / max(...q));
    g.strokeStyle = '#444'; g.lineWidth = 1; segment(g, [0, ground], [w, ground]);
    // the leg above the ankle, and the sole on the ground
    g.strokeStyle = '#555'; g.lineWidth = 8; g.lineCap = 'round'; segment(g, [X(0), ground - 34], [X(0), 16]); g.lineCap = 'butt';
    g.fillStyle = DOWN; g.beginPath(); g.roundRect(X(-FOOT.length / 2), ground - 26, k * FOOT.length, 26, 6); g.fill();
    g.fillStyle = '#777'; disc(g, [X(0), ground - 38], 9);
    label(g, 'ankle', [X(0) + 18, ground - 52], GREY, 'left');
    label(g, 'heel', [X(-FOOT.length / 2), ground - 40], GREY); label(g, 'toe', [X(FOOT.length / 2), ground - 40], GREY);
    const xs = Array.from({ length: N }, (_, i) => -FOOT.length / 2 + (i * FOOT.length) / (N - 1));
    g.globalAlpha = 0.5;
    xs.forEach((x, i) => { if (q[i] * scale > 3) arrow(g, [X(x), ground + q[i] * scale + 2], [X(x), ground + 2], PUSH); });
    g.globalAlpha = 1;
    named(g, t('pressure'), 'q', [X(-FOOT.length / 2) - 56, ground + 20], PUSH);
    const at = X(p), long = room + 24;
    arrow(g, [at, ground + long], [at, ground + 2], PUSH);
    g.strokeStyle = PUSH; g.lineWidth = 5; segment(g, [at, ground + long], [at, ground + 14]);
    g.fillStyle = PUSH; disc(g, [at, ground], 7);
    named(g, t('ZMP'), 'p', [at + (p > 0.02 ? -40 : 40), ground + long - 10], PUSH);
    // x, measured forward from the ankle
    const axis = ground + long + 26;
    g.strokeStyle = GREY; g.lineWidth = 1.5; segment(g, [X(-FOOT.length / 2), axis], [X(FOOT.length / 2) + 24, axis]);
    g.fillStyle = GREY; g.beginPath(); g.moveTo(X(FOOT.length / 2) + 32, axis); g.lineTo(X(FOOT.length / 2) + 22, axis - 5); g.lineTo(X(FOOT.length / 2) + 22, axis + 5); g.fill();
    named(g, '', 'x', [X(FOOT.length / 2) + 46, axis], GREY);
    g.font = font(12); g.textAlign = 'center'; g.textBaseline = 'middle';
    [-3, 0, 3].forEach(c => { segment(g, [X(c / 100), axis - 4], [X(c / 100), axis + 4]); g.fillText(`${signed(c)} cm`, X(c / 100), axis + 16); });
  };
}

/** Section 5: the body at one moment, the push along the line from p to c split into F_x and F_z, the weight, and the acceleration. */
export function fallFigure() {
  const values = () => ({ x: +input('where').value / 100, tall: +input('tall').value / 100 });
  const show = () => {
    const { x, tall } = values(), omega = Math.sqrt(GRAVITY / tall), a = omega ** 2 * x;
    $('wherev').textContent = `${signed(input('where').value)} cm`;
    $('tallv').textContent = `${input('tall').value} cm`;
    $('fallNow').textContent = t(abs(a) < 0.005 ? `ω = ${omega.toFixed(1)} s⁻¹. c is right above p: no acceleration.` : `ω = ${omega.toFixed(1)} s⁻¹. c̈ = ${abs(a).toFixed(2)} m/s², ${a > 0 ? 'forward' : 'backward'}: away from p.`);
  };
  for (const id of ['where', 'tall']) input(id).oninput = show;
  show();
  return () => {
    const { x, tall } = values(), p = 0, a = (GRAVITY / tall) * (x - p);
    const { g, w, X, Y, foot, ground, k, height } = side('fallFig', 0.3, 0, 0.3, 60), at: Point = [X(x), Y(tall)];
    height(tall);
    foot(0, DOWN);
    label(g, 'heel', [X(-FOOT.length / 2) - 10, ground - 6], GREY, 'right'); label(g, 'toe', [X(FOOT.length / 2) + 10, ground - 6], GREY, 'left');
    g.strokeStyle = '#555'; g.lineWidth = 1.5; g.setLineDash([4, 5]); segment(g, [X(p), ground], at); g.setLineDash([]);
    // the push, a part of the line from p to c, and its two parts
    const part = 0.42, tip: Point = [X(p) + (at[0] - X(p)) * part, ground - k * tall * part];
    g.globalAlpha = 0.55;
    arrow(g, [X(p), ground], [X(p), tip[1]], PUSH);
    if (abs(tip[0] - X(p)) > 6) { arrow(g, [X(p), tip[1]], tip, PUSH); named(g, '', 'F_x', [(X(p) + tip[0]) / 2, tip[1] - 18], PUSH); }
    g.globalAlpha = 1;
    named(g, '', 'F_z', [X(p) - (x >= 0 ? 24 : -24), (ground + tip[1]) / 2], PUSH);
    arrow(g, [X(p), ground], tip, PUSH);
    // the weight, as long as F_z
    arrow(g, [at[0], at[1] + 16], [at[0], at[1] + 16 + (ground - tip[1])], GREY);
    named(g, '', 'mg', [at[0] + (x >= 0 ? 24 : -24), at[1] + 16 + (ground - tip[1]) / 2], GREY);
    if (abs(a) > 0.005) {
      const from = at[0] + Math.sign(a) * 18, to = max(10, min(w - 10, from + max(-120, min(120, a * 50))));
      arrow(g, [from, at[1]], [to, at[1]], AWAY);
      named(g, '', 'c', [(from + to) / 2, at[1] - 22], AWAY, true);
    }
    g.fillStyle = BODY; disc(g, at, 13);
    named(g, '', 'c', [at[0] - (x >= 0 ? 22 : -22), at[1] - 22], BODY);
    if (abs(x - p) > 0.004) {
      measure(g, [X(p), at[1] - 50], [at[0], at[1] - 50]);
      named(g, '', 'c − p', [(X(p) + at[0]) / 2, at[1] - 68], GREY);
    }
    g.fillStyle = PUSH; disc(g, [X(p), ground], 7);
    named(g, '', 'p', [X(p) - (x >= 0 ? 16 : -16), ground + 20], PUSH);
  };
}

/** Section 6: a body that starts behind p, its DCM, and the two modes that add up to its motion. */
export function speedFigure() {
  const START = -0.03, END = 0.8, GONE = 0.12, RIGHT = -OMEGA * START, SPEEDS = { slow: 0.12, right: RIGHT, fast: 0.3 };
  let time = 0, choice: keyof typeof SPEEDS = 'slow';
  const speed = () => SPEEDS[choice];
  const grows = (s: number) => ((START + speed() / OMEGA) / 2) * exp(OMEGA * s), fades = (s: number) => ((START - speed() / OMEGA) / 2) * exp(-OMEGA * s);
  const show = () => {
    time = 0;
    for (const id in SPEEDS) $(id).setAttribute('aria-pressed', `${id === choice}`);
    $('speedNow').textContent = t(choice === 'right' ? `Start speed ${(100 * RIGHT).toFixed(0)} cm/s: the body settles above the foot.` : choice === 'slow' ? `Start speed ${(100 * speed()).toFixed(0)} cm/s: the body falls backward.` : `Start speed ${(100 * speed()).toFixed(0)} cm/s: the body falls forward.`);
  };
  for (const id in SPEEDS) $(id).onclick = () => { choice = id as keyof typeof SPEEDS; show(); };
  show();
  return (passed: number) => {
    time += passed * SLOW;
    const times = Array.from({ length: 201 }, (_, i) => (i * END) / 200), lost = times.find(s => abs(grows(s) + fades(s)) > GONE) ?? END;
    if (time > lost + 0.2) time = 0;
    const s = min(time, lost), x = grows(s) + fades(s), v = OMEGA * (grows(s) - fades(s)), xi = x + v / OMEGA;
    const { g, w, k, X, Y, foot, ground } = side('speedSide', 0.36, 0, HEIGHT, 74), at: Point = [X(x), Y(HEIGHT)], edge = w / 2 / k - 0.012;
    foot(0, DOWN);
    g.strokeStyle = GREY; g.lineWidth = 4; segment(g, [X(0), ground - 12], at);
    g.fillStyle = BODY; disc(g, at, 13);
    const from = at[0] + Math.sign(v) * 16, to = max(8, min(w - 8, from + max(-80, min(80, v * 260))));
    if (abs(v) > 0.02 && abs(to - from) > 10) { arrow(g, [from, at[1]], [to, at[1]], BODY); named(g, t('speed'), 'ċ', [max(60, min(w - 60, (from + to) / 2)), at[1] - 22], BODY); }
    named(g, '', 'c', [at[0], at[1] + 28], BODY);
    g.fillStyle = PUSH; disc(g, [X(0), ground], 7);
    named(g, '', 'p', [X(0), ground + 28], PUSH);
    dcmMark(g, X(max(-edge, min(edge, xi))), ground);
    // ξ has left the view: an arrow says it keeps going
    if (abs(xi) > edge) { const x = X(Math.sign(xi) * edge), dir = Math.sign(xi); arrow(g, [x - dir * 30, ground + 74], [x + dir * 4, ground + 74], DCM); }

    const { g: c, w: W, h } = canvas('partsFig'), box: Box = { l: 66, r: W - 12, t: 10, b: h - 44 }, TX = (r: number) => box.l + ((box.r - box.l) * r) / END, V = (m: number) => box.b - ((box.b - box.t) * (m + GONE)) / (2 * GONE);
    axes(c, box, [0, 0.2, 0.4, 0.6, 0.8].map(r => [TX(r), `${r} s`]), [-0.1, -0.05, 0, 0.05, 0.1].map(m => [V(m), `${signed(m * 100)} cm`]));
    c.textAlign = 'center'; c.fillText(t('time t'), (box.l + box.r) / 2, h - 16);
    c.save(); c.beginPath(); c.rect(box.l, box.t, box.r - box.l, box.b - box.t); c.clip();
    for (const [f, color, width] of [[fades, OTHER, 2], [grows, AWAY, 2], [(r: number) => grows(r) + fades(r), BODY, 3]] as const) path(c, { color }, times.map((r): Point => [TX(r), V(f(r))]), width);
    c.fillStyle = BODY; disc(c, [TX(s), V(x)], 6);
    c.restore();
  };
}

/** Sections 7 and 8: the planned walk from the side and against time, with its DCM; with `error` the start speed is off by the slider's percentage. */
export function planFigure(error: boolean) {
  const gait = SHOWN, T = stepTime(gait), STEPS = 6, END = STEPS * T, LOST = 0.1, first = walk(gait, 0).body;
  const [sideId, chartId, nowId] = error ? ['errorSide', 'errorFig', 'errorNow'] : ['planSide', 'planFig', 'planNow'];
  const miss = () => (error ? (first.vx * +input('miss').value) / 100 : 0);
  const planned = (s: number) => { const m = walk(gait, min(s, END - 1e-6)); return { x: m.body.x, xi: m.body.x + m.body.vx / OMEGA, p: m.push.x, m }; };
  /** A wrong start speed adds a part that only grows: sinh for the body, e^(ωt) for its DCM. */
  const at = (s: number) => { const plan = planned(s), dv = miss(); return { ...plan, x: plan.x + (dv * sinh(OMEGA * s)) / OMEGA, xi: plan.xi + (dv * exp(OMEGA * s)) / OMEGA }; };
  const times = Array.from({ length: 361 }, (_, i) => (i * END) / 360);
  const d = planned(0).xi - planned(0).p;
  let time = 0, lost = END;
  const show = () => {
    time = 0;
    lost = times.find(s => abs(at(s).x - at(s).p) > LOST) ?? END;
    if (!error) { $(nowId).textContent = t(`d = ${cm(d)}, 1/ω = ${(1 / OMEGA).toFixed(2)} s.`); return; }
    const v = +input('miss').value;
    $('missv').textContent = v ? `${signed(v)} %` : t('as planned');
    $(nowId).textContent = t(!v ? `As planned: ξ stays on its plan.` : `Too ${v > 0 ? 'fast' : 'slow'}: the error in ξ grows ${exp(OMEGA * T).toFixed(1)} times in each step.`);
  };
  if (error) input('miss').oninput = show;
  show();
  return (passed: number) => {
    time += passed * SLOW;
    if (time > lost + 0.25) time = 0;
    const s = min(time, lost), now = at(s), m = now.m;
    const { g, X, Y, foot, ground } = side(sideId, 0.42, STEPS * gait.step * 0.5, HEIGHT, 74);
    m.feet.forEach(f => foot(f.x, f.down ? DOWN : OTHER, f.z, f.down));
    g.strokeStyle = GREY; g.lineWidth = 4; segment(g, [X(now.p), ground - 12], [X(now.x), Y(HEIGHT)]);
    g.fillStyle = BODY; disc(g, [X(now.x), Y(HEIGHT)], 12);
    if (error) { g.strokeStyle = OTHER; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.arc(X(planned(s).x), Y(HEIGHT), 16, 0, 7); g.stroke(); g.setLineDash([]); }
    named(g, '', 'c', [X(now.x), Y(HEIGHT) - 30], BODY);
    g.fillStyle = PUSH; disc(g, [X(now.p), ground], 6);
    named(g, '', 'p', [X(now.p), ground + 28], PUSH);
    dcmMark(g, X(now.xi), ground);

    const { g: c, w, h } = canvas(chartId), bottom = error ? h - 44 : h - 112, box: Box = { l: 62, r: w - 12, t: error ? 40 : 14, b: bottom };
    const TX = (r: number) => box.l + ((box.r - box.l) * r) / END, V = (v: number) => box.b - ((box.b - box.t) * (v + 0.04)) / 0.34;
    axes(c, box, error ? [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2].map(r => [TX(r), `${r} s`]) : [], [0, 0.1, 0.2, 0.3].map(v => [V(v), `${v * 100} cm`]));
    c.save(); c.translate(10, (box.t + box.b) / 2); c.rotate(-PI / 2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t('forward'), 0, 0); c.restore();
    c.save(); c.beginPath(); c.rect(box.l, box.t, box.r - box.l, box.b - box.t); c.clip();
    for (let i = 0; i < STEPS; i++) {
      c.fillStyle = 'rgba(118,185,0,.22)'; c.fillRect(TX(i * T), V(i * gait.step + FOOT.length / 2), TX(i * T + T) - TX(i * T), V(0) - V(FOOT.length));
    }
    path(c, { color: PUSH }, times.map((r): Point => [TX(r), V(planned(r).p)]), 2);
    if (error) path(c, { color: DCM, implicit: true }, times.map((r): Point => [TX(r), V(planned(r).xi)]), 1.5);
    if (error) path(c, { color: OTHER, implicit: true }, times.map((r): Point => [TX(r), V(planned(r).x)]), 1.5);
    const shown = times.filter(r => r <= lost);
    path(c, { color: DCM }, shown.map((r): Point => [TX(r), V(at(r).xi)]), 2);
    path(c, { color: BODY }, shown.map((r): Point => [TX(r), V(at(r).x)]), 2.5);
    const marks: [number, number][] = [];
    if (error) for (let i = 0; i < STEPS && i * T <= lost; i++) {
      const e = at(i * T).xi - planned(i * T).xi;
      marks.push([i, e]);
      c.strokeStyle = AWAY; c.lineWidth = 3; segment(c, [TX(i * T), V(planned(i * T).xi)], [TX(i * T), V(at(i * T).xi)]);
    }
    c.fillStyle = BODY; disc(c, [TX(s), V(now.x)], 5);
    c.fillStyle = DCM; disc(c, [TX(s), V(now.xi)], 5);
    c.restore();
    if (error) {
      // the size of the error in ξ at the start of each step, to check the factor e^(ωT)
      named(c, '', 'δξ', [box.l - 18, 14], AWAY);
      marks.forEach(([i, e]) => label(c, `${(100 * abs(e)).toFixed(i < 2 ? 2 : 1)}`, [TX(i * T) + (i ? 0 : 14), 14], AWAY));
      label(c, 'cm', [box.r - 2, 14], AWAY, 'right');
      c.fillStyle = GREY; c.font = font(12); c.textAlign = 'center'; c.fillText(t('time t'), (box.l + box.r) / 2, h - 16);
      return;
    }
    // d at the start of the second step, with its name off the lines
    const x0 = TX(T), a = V(gait.step), b = V(gait.step + d);
    measure(c, [x0 - 8, a], [x0 - 8, b]);
    c.strokeStyle = GREY; c.lineWidth = 1; segment(c, [x0 - 12, (a + b) / 2], [x0 - 30, (a + b) / 2 - 22]);
    named(c, '', 'd', [x0 - 36, (a + b) / 2 - 32], GREY);
    // the weight of each future moment in ξ, on its own strip under the chart
    const top = box.b + 18, base = h - 52, wave = times.filter(r => r >= s).map((r): Point => [TX(r), base - (base - top) * exp(-OMEGA * (r - s))]);
    c.strokeStyle = '#333'; c.lineWidth = 1; segment(c, [box.l, base], [box.r, base]);
    c.fillStyle = 'rgba(242,193,78,.22)'; c.beginPath(); c.moveTo(TX(s), base); wave.forEach(q => c.lineTo(...q)); c.lineTo(box.r, base); c.closePath(); c.fill();
    path(c, { color: DCM }, wave, 1.5);
    const tau = TX(s + 1 / OMEGA);
    c.strokeStyle = DCM; c.lineWidth = 1; c.setLineDash([2, 3]); segment(c, [tau, base], [tau, base - (base - top) * exp(-1)]); c.setLineDash([]);
    if (tau < box.r - 40) named(c, '', '1/ω', [tau + 26, base - 26], DCM);
    c.fillStyle = GREY; c.font = font(12); c.textAlign = 'center'; c.textBaseline = 'top';
    [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2].forEach(r => c.fillText(`${r} s`, TX(r), base + 7));
    c.textBaseline = 'middle'; c.fillText(t('time'), (box.l + box.r) / 2, h - 14);
  };
}

/** Section 9: the path of the swing foot, and its forward and vertical speed; the other plan is drawn faintly to compare. */
export function swingFigure() {
  const TRAVEL = 2 * SHOWN.step, TIME = DEFAULT.single, LIFT = DEFAULT.lift, DOTS = 12;
  let smooth = true, time = 0;
  const at = (u: number, even = smooth) => (even ? swing(u, LIFT) : { along: u, up: 4 * LIFT * u * (1 - u) });
  const forward = (u: number, even = smooth) => ((even ? 6 * u * (1 - u) : 1) * TRAVEL) / TIME;
  const upward = (u: number, even = smooth) => ((even ? 32 * u * (1 - u) * (1 - 2 * u) : 4 * (1 - 2 * u)) * LIFT) / TIME;
  const show = () => {
    if (smooth) press('smooth', 'constant'); else press('constant', 'smooth');
    $('swingNow').textContent = t(smooth ? 'It lifts off and lands with no speed.' : `It lands at ${forward(1).toFixed(2)} m/s forward and ${abs(upward(1)).toFixed(2)} m/s down: the foot hits the ground.`);
  };
  $('smooth').onclick = () => { smooth = true; time = 0; show(); };
  $('constant').onclick = () => { smooth = false; time = 0; show(); };
  show();
  return (passed: number) => {
    time += passed * SLOW * 0.5;
    if (time > TIME + 0.08) time = 0;
    const u = min(1, time / TIME);
    const { g, w, h } = canvas('swingPath'), k = min((w - 120) / (TRAVEL + FOOT.length), (h - 90) / (LIFT + 0.02)), ground = min(h - 50, h / 2 + (k * LIFT) / 2 + 20), X = (x: number) => w / 2 + k * (x - TRAVEL / 2), Y = (z: number) => ground - k * z;
    g.strokeStyle = '#444'; g.lineWidth = 1; segment(g, [0, ground], [w, ground]);
    path(g, { color: SWING }, Array.from({ length: 81 }, (_, i): Point => { const { along, up } = at(i / 80); return [X(along * TRAVEL), Y(up)]; }), 1.5);
    // the middle of the sole at equal times: far apart where the foot is fast
    g.fillStyle = SWING;
    for (let i = 0; i <= DOTS; i++) { const { along, up } = at(i / DOTS); disc(g, [X(along * TRAVEL), Y(up)], 4); }
    const { along, up } = at(u);
    g.beginPath(); g.roundRect(X(along * TRAVEL - FOOT.length / 2), Y(up) - 14, k * FOOT.length, 14, 5);
    g.fillStyle = u > 0 && u < 1 ? OTHER : DOWN; g.fill();
    label(g, 'lifts off', [X(0), ground + 16], GREY); label(g, 'lands', [X(TRAVEL), ground + 16], GREY);
    measure(g, [X(0), ground + 36], [X(TRAVEL), ground + 36]);
    named(g, '', '2L', [X(TRAVEL / 2), ground + 54], GREY);
    const top = Y(LIFT), left = X(0) - k * FOOT.length / 2 - 16;
    measure(g, [left, ground], [left, top]);
    g.strokeStyle = '#333'; g.setLineDash([3, 5]); segment(g, [left, top], [X(TRAVEL / 2), top]); g.setLineDash([]);
    named(g, '', 'H', [left - 16, (ground + top) / 2], GREY);

    const { g: c, w: W, h: H } = canvas('swingSpeed'), box: Box = { l: 66, r: W - 12, t: 10, b: H - 42 }, TX = (part: number) => box.l + (box.r - box.l) * part, V = (v: number) => box.b - ((box.b - box.t) * (v + 1.2)) / 2.4;
    axes(c, box, [0, 0.05, 0.1, 0.15].map(r => [TX(r / TIME), `${r} s`]), [-1, 0, 1].map(v => [V(v), v ? `${signed(v)} m/s` : '0']));
    c.textAlign = 'center'; c.fillText(t('time in the air'), (box.l + box.r) / 2, H - 16);
    c.strokeStyle = '#555'; segment(c, [box.l, V(0)], [box.r, V(0)]);
    const curve = (f: (u: number, even: boolean) => number, even: boolean) => [...(even ? [] : [[TX(0), V(0)] as Point]), ...Array.from({ length: 61 }, (_, i): Point => [TX(i / 60), V(f(i / 60, even))]), ...(even ? [] : [[TX(1), V(0)] as Point])];
    c.globalAlpha = 0.3;
    path(c, { color: SWING }, curve(forward, !smooth), 2); path(c, { color: SWING, implicit: true }, curve(upward, !smooth), 1.5);
    c.globalAlpha = 1;
    path(c, { color: SWING }, curve(forward, smooth), 2.5);
    path(c, { color: SWING, implicit: true }, curve(upward, smooth), 2);
    c.fillStyle = SWING; disc(c, [TX(u), V(forward(u))], 5); disc(c, [TX(u), V(upward(u))], 5);
  };
}
