/** The figures of sections 2 to 6. */
import { axes, canvas, disc, font, path, segment, type Box } from '../../lib/canvas';
import { BLUE, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import { arrow, pen, spread, type Point } from '../../lib/svg';
import { poseOf, solveStanding } from '../optimization/standing';
import { drawCartPole } from './cart';
import { GROWS, OTHER, SHRINKS, TILT, TILT_SPEED, TORQUE, WHEEL, WHEEL_SPEED } from './colors';
import { feedback, gains, poles } from './lqr';
import { DT, LENGTH, MAX_TORQUE, RADIUS, continuous, damped, f, step } from './pendulum';
import './zh';

const { sin, cos, abs, min, max, PI } = Math, DEGREE = PI / 180;
const fixed = (v: number, digits: number) => signed((abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits));

const cache = new Map<number, number[][]>();
const gainsFor = (weight: number) => cache.get(weight) ?? cache.set(weight, gains([1, weight, 1, 1], 1)).get(weight)!;
const gainFor = (weight: number) => gainsFor(weight).at(-1)!;
/** The tilt weight of every figure without a slider, and its gain from the model without and with the damping of the wheel joints. */
const WEIGHT = 10;
/** The tangent in section 3, and how many seconds of held torque it shows. */
const LINEAR = BLUE, HOLD_SECONDS = 0.2;
export const plainGain = gainFor(WEIGHT), dampedGain = gains([1, WEIGHT, 1, 1], 1, damped).at(-1)!;

/** Section 2: the robot from the side and the cart-pole in it, with what gravity and the motors do at this moment. */
export function modelFigure() {
  const O: Point = [270, 330], SCALE = 820, { frames, contacts } = poseOf(solveStanding(0.3).path.at(-1)!.z), axle = [contacts[0][0], RADIUS];
  // trunk, thigh and calf as boxes in their own frame: centre and size along x and z
  const parts = ([[0, -0.036, 0.058, 0.217, 0.14, '#4a4f55'], [1, 0, -0.09, 0.06, 0.2, '#8b929a'], [2, 0, -0.09, 0.042, 0.19, '#6d747c']] as const).map(([body, x, z, w, h, fill]) => {
    const { R, p } = frames[body], corner = (a: number, b: number) => [O[0] + SCALE * (p[0] + R[0] * a + R[6] * b - axle[0]), O[1] - SCALE * (p[2] + R[2] * a + R[8] * b - axle[1])];
    return { fill, points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => corner(x + (i * w) / 2, z + (j * h) / 2).join()).join(' ') };
  });
  let robot = true;
  const show = () => {
    const degrees = +input('tilt').value, tilt = degrees * DEGREE, u = +input('torque').value, [, , forward, turning] = f([0, tilt, 0, 0], u);
    const p = pen(), top: Point = [O[0] + SCALE * LENGTH * sin(tilt), O[1] - SCALE * LENGTH * cos(tilt)], ground = O[1] + SCALE * RADIUS;
    p.line([20, ground], [520, ground], { stroke: '#444' });
    p.line([O[0], O[1] - 20], [O[0], O[1] - SCALE * LENGTH - 60], { stroke: '#444', 'stroke-dasharray': '3 5' });
    parts.forEach(({ fill, points }) => p.add('polygon', { points, fill, opacity: robot ? 1 : 0.16, 'stroke-linejoin': 'round', stroke: fill, 'stroke-width': 8, transform: `rotate(${degrees} ${O})` }));
    p.dot(O, SCALE * RADIUS, { fill: '#24272b', stroke: '#555', 'stroke-width': 2, opacity: robot ? 1 : 0.3 });
    if (!robot) {
      p.add('rect', { x: O[0] - 62, y: O[1] - 20, width: 124, height: 40, rx: 7 });
      p.line(O, top, { stroke: TILT, 'stroke-width': 5 });
      p.small(O[0], ground + 22, t('cart'));
      p.small(O[0] + (degrees < 0 ? -14 : 14) + (top[0] - O[0]) / 2, (O[1] + top[1]) / 2 + 22, t('pole'), degrees < 0 ? 'end' : 'start');
    }
    p.small(520, ground + 22, t('forward →'), 'end');
    // the three symbols of the text: the tilt from upright, where the wheels roll, the torque on them
    if (robot) p.line(O, top, { stroke: TILT, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
    if (abs(degrees) >= 1) {
      const arc = spread(0, tilt, 16).map((a): Point => [O[0] + 110 * sin(a), O[1] - 110 * cos(a)]), side = tilt > 0 ? -1 : 1;
      p.polyline(arc, { stroke: TILT, 'stroke-width': 1.5 });
      // on the far side of the upright line from the body, so that the body never covers it
      p.add('text', { x: O[0] + side * 8, y: O[1] - 104, 'text-anchor': side > 0 ? 'start' : 'end', style: `fill:${TILT};font-style:italic;font-size:20px` }, 'θ');
    }
    const rim = O[0] + SCALE * RADIUS + 10;
    arrow(p, [rim, ground - 8], [rim + 44, ground - 8], WHEEL, 1.5);
    p.add('text', { x: rim + 52, y: ground - 3, style: `fill:${WHEEL};font-style:italic;font-size:20px` }, 's');
    if (abs(u) >= 0.05) {
      const r = SCALE * RADIUS * 0.62, way = u > 0 ? 1 : -1, turn = spread(-0.9, 0.9, 16).map((a): Point => [O[0] + r * sin(way * a), O[1] - r * cos(way * a)]);
      p.polyline(turn.slice(0, -2), { stroke: TORQUE, 'stroke-width': 3 });
      arrow(p, turn.at(-3)!, turn.at(-1)!, TORQUE, 3);
      p.add('text', { x: O[0], y: O[1] - r - 8, 'text-anchor': 'middle', style: `fill:${TORQUE};font-style:italic;font-size:20px;stroke:#111;stroke-width:4px;paint-order:stroke` }, 'u');
    }
    p.dot(O, 5, { fill: TILT });
    p.dot(top, 11, { fill: TILT, stroke: '#000', 'stroke-width': 2 });
    // acceleration of the pole's tip around the axle, and of the cart
    const along = (d: number): Point => [top[0] + d * cos(tilt), top[1] + d * sin(tilt)], size = max(-150, min(150, turning * 3.2)), drive = max(-190, min(190, forward * 11));
    const name = (text: string, [x, y]: Point, color: string) => p.add('text', { x: max(60, min(480, x)), y, style: `fill:${color};stroke:#111;stroke-width:4px;paint-order:stroke` }, text);
    const symbol = (text: string, [x, y]: Point, color: string, anchor: string) => p.add('text', { x, y, 'text-anchor': anchor, style: `fill:${color};font-style:italic;font-size:20px;stroke:#111;stroke-width:4px;paint-order:stroke` }, text);
    if (abs(size) > 4) {
      const falls = size * tilt > 0 || !degrees, color = falls ? GROWS : SHRINKS, tip = along(size + (size > 0 ? 15 : -15));
      arrow(p, along(size > 0 ? 15 : -15), tip, color, 4);
      symbol('θ̈', [tip[0] + (size > 0 ? 10 : -10), tip[1] + 24], color, size > 0 ? 'start' : 'end');
      name(t(falls ? 'body falls' : 'body returns'), [tip[0] + (size > 0 ? 20 : -20), min(tip[1], top[1]) - 18], color);
    }
    if (abs(drive) > 4) {
      const from = O[0] + (drive > 0 ? 70 : -70);
      arrow(p, [from, O[1]], [from + drive, O[1]], WHEEL, 4);
      symbol('s̈', [from + drive + (drive > 0 ? 10 : -10), O[1] + 7], WHEEL, drive > 0 ? 'start' : 'end');
      name(t('wheels'), [from + (drive > 0 ? max(drive, 60) : min(drive, -60)) / 2, O[1] + 28], WHEEL);
    }
    $('modelFig').innerHTML = p.markup();
    $('tiltv').textContent = `${signed(degrees)}°`;
    $('torquev').textContent = `${fixed(u, 1)} Nm`;
    $('modelNow').textContent = t(abs(turning) < 0.8 ? (degrees ? 'The torque just holds the tilt.' : 'Balanced, for now.')
      : !degrees ? 'The wheels roll one way, the body tips the other way.'
      : turning * tilt > 0 ? (u * tilt > 0 ? 'Still falling. More torque.' : u ? 'Wrong way: it falls even faster.' : 'Gravity tips the body further.')
      : 'The body comes back up.');
    $('asRobot').setAttribute('aria-pressed', String(robot));
    $('asCart').setAttribute('aria-pressed', String(!robot));
  };
  input('tilt').oninput = input('torque').oninput = show;
  $('asRobot').onclick = () => { robot = true; show(); };
  $('asCart').onclick = () => { robot = false; show(); };
  show();
}

/** Section 3: the tilt acceleration with the motors off and its tangent at upright, then the torque held for 10 ms at a time. */
export function linearFigure() {
  const L = 84, R = 520, T = 22, B = 330, most = 60, top = 110, X = (d: number) => L + ((R - L) * (d + most)) / (2 * most), Y = (a: number) => B - ((B - T) * (a + top)) / (2 * top);
  const real = (d: number) => f([0, d * DEGREE, 0, 0], 0)[3], line = (d: number) => continuous.A[3][1] * d * DEGREE;
  const p = pen();
  [-100, -50, 0, 50, 100].forEach(a => { p.line([L, Y(a)], [R, Y(a)], { stroke: a ? '#262626' : '#555' }); p.small(L - 8, Y(a) + 4, signed(a), 'end'); });
  [-60, -30, 0, 30, 60].forEach(v => p.small(X(v), B + 20, `${signed(v)}°`));
  p.small((L + R) / 2, B + 44, t('tilt θ'));
  p.add('text', { x: 0, y: 0, class: 'small', transform: `translate(22 ${(T + B) / 2}) rotate(-90)` }, t('angular acceleration θ̈ (rad/s²)'));
  p.line([X(0), T], [X(0), B], { stroke: '#555' });
  p.polyline(spread(-most, most, 60).map((v): Point => [X(v), Y(line(v))]), { stroke: LINEAR, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' });
  p.add('text', { x: X(2), y: Y(92), class: 'small', style: `fill:${LINEAR}` }, t(`slope ∂θ̈/∂θ ≈ ${continuous.A[3][1].toFixed(0)} s⁻²`));
  p.polyline(spread(-most, most, 120).map((v): Point => [X(v), Y(real(v))]), { stroke: TILT, 'stroke-width': 3 });
  // the four tilts of the text, each with how far the line is from the curve
  p.small(X(8), Y(-38), t('line above the curve'), 'start');
  [5, 10, 20, 40].forEach((d, i) => {
    p.line([X(d), Y(real(d))], [X(d), Y(line(d))], { stroke: OTHER, 'stroke-width': 2 });
    p.dot([X(d), Y(real(d))], 5, { fill: TILT, stroke: '#000', 'stroke-width': 2 });
    p.small(X(d), Y(line(d)) - 8, String(d));
    p.small(X(8), Y(-38) + 22 * (i + 1), `${d}°`, 'start');
    p.small(X(8) + 70, Y(-38) + 22 * (i + 1), `${(abs(line(d) / real(d) - 1) * 100).toFixed(0)}%`, 'end');
  });
  $('linearFig').innerHTML = p.markup();
  const held = replay(HOLD_SECONDS);
  held.use(plainGain, 5 * DEGREE);
  let drawn = 0;
  return () => {
    // nothing moves, so it is drawn again only when its size changes
    const c = $<HTMLCanvasElement>('holdFig');
    if (drawn === c.clientWidth * 10000 + c.clientHeight) return;
    drawn = c.clientWidth * 10000 + c.clientHeight;
    const { g, w, h } = canvas('holdFig'), box: Box = { l: 52, r: w - 12, t: 14, b: h - 26 }, steps = held.torques.slice(0, Math.round(HOLD_SECONDS / DT));
    const most = max(...steps), X = (s: number) => box.l + ((box.r - box.l) * s * DT) / HOLD_SECONDS, Y = (v: number) => box.b - ((box.b - box.t) * v) / (most * 1.1);
    axes(g, box, [0, 0.1, 0.2].map(s => [X(s / DT), `${s} s`]), [0, most / 2, most].map(v => [Y(v), v.toFixed(1)]));
    const stairs: Point[] = steps.flatMap((v, i): Point[] => [[X(i), Y(v)], [X(i + 1), Y(v)]]);
    path(g, { color: TORQUE }, stairs, 2.5);
    g.fillStyle = TORQUE; steps.forEach((v, i) => disc(g, [X(i), Y(v)], 3));
    // one step named: its width is 10 ms, its height is u_k
    const k = 3, y = Y(steps[k]) - 12;
    g.strokeStyle = '#a3a3a3'; g.lineWidth = 1; segment(g, [X(k), y], [X(k + 1), y]); segment(g, [X(k), y - 4], [X(k), y + 4]); segment(g, [X(k + 1), y - 4], [X(k + 1), y + 4]);
    g.fillStyle = '#a3a3a3'; g.font = font(12); g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText('10 ms', X(k + 1) + 6, y + 4);
    g.fillStyle = TORQUE; g.font = font(15, 'italic'); g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText('uₖ', X(k) - 6, Y(steps[k]) + 4);
  };
}

/** A cart-pole let go from a tilt, played again and again at `speed` times real time. */
function replay(seconds: number, speed = 1) {
  let states: number[][] = [], torques: number[] = [], time = 0;
  const steps = Math.round(seconds / DT), PAUSE = 0.8 * speed;
  return {
    get states() { return states; },
    get torques() { return torques; },
    get now() { return min(steps, Math.floor(time / DT)); },
    use(K: number[], tilt: number) {
      states = [[0, tilt, 0, 0]];
      torques = [];
      for (let i = 0; i < steps; i++) {
        const x = states[i], u = max(-MAX_TORQUE, min(MAX_TORQUE, feedback(K, x)));
        torques.push(u);
        states.push(abs(x[1]) > PI / 2 ? x : step(x, u));
      }
    },
    again() { time = 0; },
    advance(passed: number) { time = time > seconds + PAUSE ? 0 : time + passed * speed; },
  };
}

/** `metres` is the width of the view. It follows a cart that drives away; marks every 0.1 m show the motion. */
function drawCart(id: string, state: number[], metres: number, ghost?: number[], trail?: number[][]) {
  const { g, w, h } = canvas(id), k = min(w / metres, (h - 50) / (LENGTH + RADIUS)), y = h - 18 - k * RADIUS, ground = y + k * RADIUS;
  // the camera follows so that the wheel and the tip of the pole both stay in view
  const [s, tilt] = state, tip = s + LENGTH * sin(tilt), ball = 11 / k, edge = (0.42 * w) / k;
  const lo = min(s - RADIUS, tip - ball), hi = max(s + RADIUS, tip + ball);
  const centre = hi > edge ? hi - edge : lo < -edge ? lo + edge : 0, at = (m: number) => w / 2 + k * (m - centre);
  g.lineWidth = 1; g.strokeStyle = '#444'; segment(g, [0, ground], [w, ground]);
  for (let m = Math.ceil((centre - w / k / 2) * 10); m < (centre + w / k / 2) * 10; m++) segment(g, [at(m / 10), ground], [at(m / 10), ground + 6]);
  g.setLineDash([3, 5]); segment(g, [at(0), ground], [at(0), 12]); g.setLineDash([]);
  g.fillStyle = '#888'; g.font = font(12); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(t('start'), at(0) + 4, 12);
  // once the start has left the view, say how far away it is
  const away = abs(s).toFixed(1);
  if (at(0) < 0) g.fillText(t(`← start ${away} m`), 6, 12);
  if (at(0) > w) { g.textAlign = 'right'; g.fillText(t(`start ${away} m →`), w - 6, 12); }
  const cart = (x: number[], color: string) => drawCartPole(g, [at(x[0]), y], k, x, color);
  if (trail) {
    // where the wheel has rolled so far, just above the ground, with its furthest point
    const far = trail.reduce((a, x) => (abs(x[0]) > abs(a) ? x[0] : a), 0);
    path(g, { color: WHEEL }, trail.map((x): Point => [at(x[0]), ground - 4]), 3);
    g.fillStyle = WHEEL; g.font = font(13); g.textAlign = 'left'; g.textBaseline = 'top';
    const label = t(`furthest ${(far * 100).toFixed(1)} cm`);
    if (abs(far) > 0.005) g.fillText(label, min(at(far) + 6, w - 4 - g.measureText(label).width), ground + 4);
  }
  if (ghost) { g.globalAlpha = 0.5; cart(ghost, OTHER); g.globalAlpha = 1; }
  cart(state, TILT);
}

interface Curve { values: number[]; color: string }
/** Lines over time up to `now`, with the rest of each line dimmed. */
function drawChart(id: string, curves: Curve[], { seconds, range: [lo, hi], ticks, unit, now }: { seconds: number; range: [number, number]; ticks: number[]; unit: string; now: number }) {
  const { g, w, h } = canvas(id), box: Box = { l: 52, r: w - 12, t: 10, b: h - 26 }, X = (i: number) => box.l + ((box.r - box.l) * i * DT) / seconds, Y = (v: number) => box.b - ((box.b - box.t) * (v - lo)) / (hi - lo);
  axes(g, box, [0, seconds / 2, seconds].map(t => [X(t / DT), `${t} s`]), ticks.map(t => [Y(t), signed(t) + unit]));
  g.save(); g.beginPath(); g.rect(box.l, box.t - 4, box.r - box.l, box.b - box.t + 8); g.clip();
  for (const { values, color } of curves) {
    const points = values.map((v, i): Point => [X(i), Y(v)]);
    g.globalAlpha = 0.35; path(g, { color }, points);
    g.globalAlpha = 1; path(g, { color }, points.slice(0, now + 1), 2.5);
  }
  g.restore();
}

/** Section 4: a cart-pole that recovers with the chosen tilt weight, next to one with a tilt weight of 1. */
export function weightFigure() {
  const SHOWN = 1, START = 12 * DEGREE, mine = replay(1.5, 0.25), other = replay(1.5, 0.25), buttons = [...document.querySelectorAll<HTMLButtonElement>('.weight')];
  let K = gainFor(1000);
  const show = (weight: number) => {
    K = gainFor(weight);
    mine.use(K, START); mine.again();
    other.use(gainFor(1), START); other.again();
    buttons.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.weight! === weight)));
    // back upright: the first time the tilt is within 1°
    const settle = (r: typeof mine) => r.states.findIndex(x => abs(x[1]) < DEGREE) * DT, peak = (r: typeof mine) => max(...r.torques.map(abs));
    $('weightK').textContent = `${t(`Upright after ${settle(mine).toFixed(2)} s (weight 1: ${settle(other).toFixed(2)} s)`)}\n${t(`Largest torque ${peak(mine).toFixed(1)} Nm (weight 1: ${peak(other).toFixed(1)} Nm)`)}`;
  };
  buttons.forEach(b => { b.onclick = () => show(+b.dataset.weight!); });
  show(1000);
  return (passed: number) => {
    mine.advance(passed); other.advance(passed);
    const { now } = mine, curves = (of: (r: typeof mine) => number[], color: string) => [{ values: of(other), color: OTHER }, { values: of(mine), color }];
    drawCart('weightCart', mine.states[now], 0.6, other.states[now], mine.states.slice(0, now + 1));
    drawChart('weightTilt', curves(r => r.states.map(x => x[1] / DEGREE), TILT), { seconds: SHOWN, range: [-4, 13], ticks: [0, 5, 10], unit: '°', now });
    drawChart('weightTorque', curves(r => r.torques, TORQUE), { seconds: SHOWN, range: [-1.5, 6.5], ticks: [0, 2, 4, 6], unit: '', now });
    drawGain(K);
  };
}

/** Section 4: the four numbers of K as bars from zero, all to the left because all are negative. */
function drawGain(K: number[]) {
  const { g, w } = canvas('gainBars'), names = ['wheel position', 'tilt', 'wheel speed', 'tilt speed'], colors = [WHEEL, TILT, WHEEL_SPEED, TILT_SPEED];
  const zero = w - 70, k = (zero - 190) / max(...K.map(abs));
  g.strokeStyle = '#555'; g.lineWidth = 1; segment(g, [zero, 0], [zero, 92]);
  g.font = font(13); g.textBaseline = 'middle';
  K.forEach((v, i) => {
    const y = 12 + i * 23;
    g.fillStyle = '#a3a3a3'; g.textAlign = 'right'; g.fillText(t(names[i]), 110, y);
    g.fillStyle = colors[i]; g.fillRect(zero + k * min(v, 0), y - 8, k * abs(v), 16);
    g.textAlign = 'left'; g.fillText(fixed(v, 2), zero + 8, y);
  });
}

/** Section 5: the gain for a given number of steps to go, and how the cart-pole behaves with it. */
export function horizonFigure() {
  const SECONDS = 4, SHOWN = 600, COLORS = [WHEEL, TILT, WHEEL_SPEED, TILT_SPEED], all = gainsFor(WEIGHT), final = all.at(-1)!, player = replay(SECONDS);
  let n = 0;
  const show = () => {
    // finer near zero, where the gain changes most
    n = Math.round(SHOWN * (+input('ahead').value / 100) ** 2);
    player.use(all[max(0, n - 1)], 5 * DEGREE);
    const growth = max(...poles(all[max(0, n - 1)]).map(([re, im]) => Math.hypot(re, im)));
    $('aheadv').textContent = `${(max(1, n) * DT).toFixed(2)} s`;
    $('aheadNow').textContent = t(n < 8 ? 'The torque is too weak: it soon falls.' : growth > 1 ? 'It catches the tilt, but drives away faster and faster, and will fall.' : n < 350 ? 'It recovers, but K still changes.' : 'K has settled. This is the LQR gain.');
  };
  input('ahead').oninput = () => { show(); player.again(); };
  show();
  return (passed: number) => {
    player.advance(passed);
    drawCart('aheadCart', player.states[player.now], 0.9);
    const { g, w, h } = canvas('aheadFig'), box: Box = { l: 52, r: w - 12, t: 10, b: h - 44 }, X = (i: number) => box.l + (box.r - box.l) * Math.sqrt(i / SHOWN), Y = (v: number) => box.b - ((box.b - box.t) * (v + 0.1)) / 1.2;
    axes(g, box, [0, 0.1, 0.44, 1, 2, 4, 6].map(t => [X(t / DT), `${t} s`]), [0, 0.5, 1].map(v => [Y(v), `${v * 100}%`]));
    g.textAlign = 'center'; g.fillText(t('look-ahead time (spaced as the slider)'), (box.l + box.r) / 2, h - 14);
    final.forEach((end, i) => path(g, { color: COLORS[i] }, all.slice(0, SHOWN).map((K, k): Point => [X(k + 1), Y(K[i] / end)])));
    g.strokeStyle = OTHER; g.lineWidth = 2; g.setLineDash([6, 4]); segment(g, [X(max(1, n)), box.t], [X(max(1, n)), box.b]); g.setLineDash([]);
    g.font = font(13); g.fillStyle = OTHER; g.textBaseline = 'top'; g.textAlign = X(max(1, n)) > box.r - 90 ? 'right' : 'left';
    g.fillText(t('look-ahead'), X(max(1, n)) + (g.textAlign === 'right' ? -6 : 6), box.t);
  };
}

/** Section 6: the cart-pole with the motors off or with feedback, and its four poles on the complex plane, near 1 where they all lie. */
export function poleFigure() {
  const LOW = 0.66, HIGH = 1.16, STRETCH = 15, player = replay(1, 0.25);
  let shown: [number, number][] = [];
  const show = (on: boolean) => {
    const used = on ? plainGain : [0, 0, 0, 0];
    player.use(used, 5 * DEGREE); player.again();
    shown = poles(used);
    $('polesOff').setAttribute('aria-pressed', String(!on));
    $('polesOn').setAttribute('aria-pressed', String(on));
    $('poleTitle').textContent = t(on ? 'Starting from a tilt of 5°, tilt weight 10, at a quarter of the real speed' : 'Starting from a tilt of 5°, motors off, at a quarter of the real speed');
    $('polesNow').textContent = t(on ? 'All four inside the circle: the model returns.' : 'One pole outside the circle: the model falls.');
  };
  $('polesOff').onclick = () => show(false);
  $('polesOn').onclick = () => show(true);
  show(false);
  return (passed: number) => {
    player.advance(passed);
    drawCart('poleCart', player.states[player.now], 0.9);
    const { g, w, h } = canvas('poleFig'), k = (w - 24) / (HIGH - LOW), cy = h / 2 + 8, X = (re: number) => 12 + k * (re - LOW), Y = (im: number) => cy - k * STRETCH * im;
    // the unit circle near 1: inside green, outside orange
    const arc = Array.from({ length: 41 }, (_, i): Point => { const a = ((i / 20 - 1) * h) / (k * STRETCH); return [X(cos(a)), Y(sin(a))]; });
    g.save(); g.beginPath(); g.rect(0, 30, w, h - 30); g.clip();
    g.globalAlpha = 0.12; g.fillStyle = SHRINKS; g.beginPath(); g.moveTo(0, h); arc.forEach(p => g.lineTo(...p)); g.lineTo(0, 0); g.fill();
    g.fillStyle = GROWS; g.beginPath(); g.moveTo(w, h); arc.forEach(p => g.lineTo(...p)); g.lineTo(w, 0); g.fill();
    g.globalAlpha = 1;
    // the imaginary axis, stretched, at the left edge
    g.strokeStyle = '#444'; segment(g, [X(LOW + 0.01), 30], [X(LOW + 0.01), h]);
    g.font = font(12); g.fillStyle = '#888'; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const v of [-0.005, 0.005]) { segment(g, [X(LOW + 0.01) - 3, Y(v)], [X(LOW + 0.01) + 3, Y(v)]); g.fillText(`${v > 0 ? '+' : '−'}0.005i`, X(LOW + 0.01) + 6, Y(v)); }
    g.fillText(t('imaginary part, drawn 15× taller'), X(LOW + 0.01) + 6, Y(-0.005) + 18);
    g.strokeStyle = '#444'; g.lineWidth = 1; segment(g, [0, cy], [w, cy]);
    path(g, { color: WHITE }, arc, 1.5);
    g.font = font(14); g.fillStyle = WHITE; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(t('unit circle'), X(1) + 6, 38);
    g.font = font(13); g.fillStyle = '#888'; g.textAlign = 'center'; g.textBaseline = 'top';
    for (const v of [0.7, 0.8, 0.9, 1, 1.1]) { segment(g, [X(v), cy - 4], [X(v), cy + 4]); g.textAlign = v === 1 ? 'left' : 'center'; g.fillText(v.toFixed(1), X(v) + (v === 1 ? 5 : 0), cy + 8); }
    g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(t('real part'), w - 4, cy - 4);
    const sizes = shown.map(([re, im]) => Math.hypot(re, im)), top = max(...sizes);
    shown.forEach(([re, im], i) => {
      const largest = sizes[i] >= top - 1e-6;
      g.fillStyle = largest ? (top > 1 ? GROWS : SHRINKS) : WHITE;
      g.strokeStyle = '#111'; g.lineWidth = 2; disc(g, [X(re), Y(im)], largest ? 8 : 6, true);
    });
    // kept on one side of the unit circle, so that its line never crosses the label
    const name = t(`largest pole ${top.toFixed(top > 1 ? 3 : 2)}`), room = top > 1 ? w - X(1) - 16 : X(1) - 60;
    g.font = font(18, '700'); g.font = font(min(18, Math.floor((18 * room) / g.measureText(name).width)), '700');
    g.fillStyle = top > 1 ? GROWS : SHRINKS; g.textAlign = top > 1 ? 'left' : 'right'; g.textBaseline = 'bottom';
    g.fillText(name, X(1) + (top > 1 ? 12 : -12), cy - 22);
    // two poles that sit on top of each other are named, so that four can be counted
    g.font = font(14); g.textBaseline = 'top'; g.fillStyle = WHITE;
    shown.forEach(([r, i], a) => shown.slice(a + 1).forEach(([s, j]) => {
      if (Math.hypot(X(r) - X(s), Y(i) - Y(j)) < 12) { g.textAlign = 'right'; g.fillText(t('two poles'), X(r) - 12, cy + 30); }
    }));
    g.restore();
    // the whole unit circle, small, with the part shown above marked
    const r = 22, c: Point = [w - r - 8, h - r - 8];
    g.fillStyle = '#111'; g.fillRect(c[0] - r - 6, c[1] - r - 6, 2 * r + 12, 2 * r + 12);
    g.strokeStyle = WHITE; g.lineWidth = 1; g.beginPath(); g.arc(c[0], c[1], r, 0, 2 * PI); g.stroke();
    g.strokeStyle = '#555'; segment(g, [c[0] - r - 4, c[1]], [c[0] + r + 4, c[1]]); segment(g, [c[0], c[1] - r - 4], [c[0], c[1] + r + 4]);
    g.strokeStyle = WHITE; g.strokeRect(c[0] + r * LOW, c[1] - 3, r * (HIGH - LOW), 6);
    g.font = font(12); g.fillStyle = '#888'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(t('whole circle'), c[0] - r - 10, c[1]);
    g.font = font(15, '700'); g.textBaseline = 'top';
    g.fillStyle = SHRINKS; g.textAlign = 'left'; g.fillText(t('inside: shrinks'), 0, 4);
    g.fillStyle = GROWS; g.textAlign = 'right'; g.fillText(t('outside: grows'), w, 4);
  };
}
