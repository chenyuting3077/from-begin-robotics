import { ORANGE, YELLOW } from '../../lib/colors';
import { num } from '../../lib/format';
import { t, type Lang } from '../../lib/i18n';
import { arrow, pen, spread, type Figure, type Pen, type Point } from '../../lib/svg';
import { METHODS, type Dynamics, type Vec } from './integrators';
import './zh';

const EXACT = { stroke: '#8a8a8a', 'stroke-width': 6, opacity: 0.5 };
const dashed = (implicit: boolean) => ({ 'stroke-dasharray': implicit ? '6 4' : 'none' });

/** Two Forward Euler steps on x' = 0.8 (1 - x), with every term of the formula marked on the first. */
export function oneStep(lang: Lang = 'en'): Figure {
  const p = pen(), f = (x: number) => 0.8 * (1 - x), x1 = f(0), x2 = x1 + f(x1), exact = (s: number) => 1 - Math.exp(-0.8 * s);
  const at = (s: number, x: number): Point => [44 + s * 170, 420 - x * 370], [a, b, c] = [at(0, 0), at(1, x1), at(2, x2)];
  const thin = { stroke: '#a3a3a3', 'stroke-width': 1.5 }, foot = at(1, 0), side = foot[0] + 14;
  p.line([a[0], 450], [a[0], 10], { stroke: '#555' });
  p.line([a[0], 450], [424, 450], { stroke: '#555' });
  p.small(424, 470, t('time', lang), 'end');
  p.small(a[0] + 10, 20, t('one number of the state, such as a joint speed', lang), 'start');
  p.polyline(spread(0, 2.1, 50).map(s => at(s, exact(s))), EXACT);
  // the step to the right, and the change of the state
  p.line(a, foot, { ...thin, 'stroke-dasharray': '4 4' });
  p.small((a[0] + foot[0]) / 2, a[1] + 18, 'Δt');
  p.polyline([[side - 5, a[1]], [side, a[1]], [side, b[1]], [side - 5, b[1]]], thin);
  p.small(side + 8, a[1] - 90, 'Δt · f(xₖ)', 'start');
  p.line(b, c, { stroke: ORANGE, 'stroke-width': 2.5, opacity: 0.45 });
  p.line(a, b, { stroke: ORANGE, 'stroke-width': 3 });
  p.line(at(1, exact(1)), b, { stroke: YELLOW, 'stroke-width': 4 });
  p.add('text', { x: side + 8, y: b[1] + 38, class: 'small', style: `text-anchor:start;fill:${YELLOW}` }, t('error', lang));
  p.dot(a, 5, { fill: '#fff' });
  p.dot(b, 5, { fill: ORANGE });
  p.dot(c, 5, { fill: ORANGE, opacity: 0.45 });
  p.small(a[0] - 12, a[1] + 4, 'xₖ', 'end');
  p.small(b[0], b[1] - 14, 'xₖ₊₁');
  p.small(c[0], c[1] - 12, t('next step', lang));
  p.small(at(0.5, x1 / 2)[0] - 12, at(0.5, x1 / 2)[1] - 8, t('slope f(xₖ)', lang), 'end');
  p.small(at(1.75, 0)[0], at(0, exact(1.75))[1] + 48, t('right result', lang));
  return {
    viewBox: '0 0 440 480', body: p.markup(),
    label: t('One step of Forward Euler. From the state now, a straight line follows the slope at the start for one time step. The right result is a curve that bends away, and the gap at the end of the step is the error. The next step starts from the end of the line.', lang),
  };
}

/** One step of each explicit method on x' = x. */
export function explicitSteps(lang: Lang = 'en'): Figure {
  const p = pen(), f: Dynamics = ([x]) => [x];
  const stages: Point[][] = [[[0, 1]], [[0, 1], [0.5, 1.5]], [[0, 1], [0.5, 1.5], [0.5, 1.75], [1, 2.75]]];
  stages.forEach((list, i) => {
    const m = METHODS[i], left = i * 186, at = (t: number, x: number): Point => [left + 18 + t * 122, 206 - (x - 0.85) * 78], end = m.step(f, [1], 1)![0];
    p.add('text', { x: left + 84, y: 16 }, t(m.name, lang));
    p.small(left + 84, 35, t(list.length + (i ? ' slopes' : ' slope'), lang));
    p.polyline(spread(0, 1, 30).map(t => at(t, Math.exp(t))), EXACT);
    p.line(at(0, 1), at(1, end), { stroke: m.color, 'stroke-width': 2.5 });
    for (const [t, x] of list) {
      p.line(at(t - 0.12, x - 0.12 * x), at(t + 0.12, x + 0.12 * x), { stroke: '#fff', 'stroke-width': 2 });
      p.dot(at(t, x), 3.5, { fill: '#fff' });
    }
    p.dot(at(1, end), 5, { fill: m.color });
    p.small(left + 84, 230, t(`lands at ${end.toFixed(3)}`, lang));
  });
  p.small(92, 74, t('exact 2.718', lang));
  return {
    viewBox: '0 0 540 236', body: p.markup(),
    label: t('One step of Forward Euler, midpoint and RK4 on the same curve. Forward Euler uses one slope and reaches 2.000, explicit midpoint uses two and reaches 2.500, RK4 uses four and reaches 2.708. The exact value is 2.718.', lang),
  };
}

/** Two steps of 33 ms of both Euler methods on the wheel, where the damping makes v' = -3v per step. Labels in rad/s, from 10. */
export function implicitSteps(lang: Lang = 'en'): Figure {
  const p = pen(), f: Dynamics = ([x]) => [-3 * x];
  [0, 3].forEach((n, i) => {
    const m = METHODS[n], left = i * 280, at = (t: number, x: number): Point => [left + 36 + t * 95, 170 - x * 31];
    const x1 = m.step(f, [1], 1)!, x2 = m.step(f, x1, 1)!, points = [at(0, 1), at(1, x1[0]), at(2, x2[0])];
    const labels: [string, number, number][] = i ? [['10', 0, -12], [num(10 * x1[0]), 0, -12], [num(10 * x2[0]), 0, -12]] : [['10', 14, -12], [num(10 * x1[0]), 0, 20], [num(10 * x2[0]), -20, 4]];
    p.add('text', { x: left + 131, y: 16 }, t(m.name, lang));
    p.line(at(0, 0), at(2.2, 0), { stroke: '#555' });
    p.small(left + 22, 174, '0');
    p.polyline(spread(0, 2, 40).map(t => at(t, Math.exp(-3 * t))), EXACT);
    p.polyline(points, { stroke: m.color, 'stroke-width': 2.5, ...dashed(m.implicit) });
    points.forEach((q, k) => {
      const [text, dx, dy] = labels[k];
      p.dot(q, 5, { fill: m.color });
      p.small(q[0] + dx, q[1] + dy, text);
    });
  });
  return {
    viewBox: '0 0 540 262', body: p.markup(),
    label: t('Speed of the wheel over two steps of 33 ms. Forward Euler goes from 10 to minus 20 to 40 rad/s. Backward Euler goes from 10 to 2.5 to 0.6 rad/s, towards zero like the exact speed.', lang),
  };
}

/** Axes of position and velocity through the centre of the circle. */
function phaseAxes(p: Pen, [cx, cy]: Point, halfX: number, halfY: number, lang: Lang) {
  p.line([cx - halfX, cy], [cx + halfX, cy], { stroke: '#555' });
  p.line([cx, cy + halfY], [cx, cy - halfY], { stroke: '#555' });
  p.small(cx + halfX, cy - 8, `${t('position', lang)} x`, 'end');
  p.small(cx + 8, cy - halfY + 10, `${t('velocity', lang)} v`, 'start');
}

/** One step on the quarter circle it crosses; the dotted arc holds the energy after the step. */
export function tangents(lang: Lang = 'en'): Figure {
  const p = pen(), R = 160, f: Dynamics = ([x, v]) => [v, -x], start: Vec = [1, 0];
  [0, 3].forEach((n, i) => {
    const m = METHODS[n], o: Point = [16 + i * 280, 60], at = ([x, v]: Vec): Point => [o[0] + R * x, o[1] - R * v];
    const end = m.step(f, start, 0.6)!, [x, y] = at(end);
    const arc = (r: number, attrs: Record<string, string | number>) => p.polyline(spread(0, -Math.PI / 2, 40).map(a => at([r * Math.cos(a), r * Math.sin(a)])), attrs);
    p.add('text', { x: o[0] + 115, y: 14 }, t(m.name, lang));
    p.line([o[0], o[1]], [o[0] + 236, o[1]], { stroke: '#555' });
    p.line([o[0], o[1] - 30], [o[0], o[1] + 200], { stroke: '#555' });
    p.small(o[0] + 236, o[1] - 8, `${t('position', lang)} x`, 'end');
    p.small(o[0] + 8, o[1] - 20, `${t('velocity', lang)} v`, 'start');
    arc(1, EXACT);
    arc(Math.hypot(...end), { stroke: m.color, 'stroke-width': 1.5, 'stroke-dasharray': '2 5' });
    p.line(at(start), [x, y], { stroke: m.color, 'stroke-width': 3 });
    p.dot(at(start), 5, { fill: '#fff' });
    p.dot([x, y], 5, { fill: m.color });
    p.small(o[0] + R, o[1] - 12, t('start', lang));
    p.small(x + (i ? -12 : 12), y + 4, t(i ? 'lands inside' : 'lands outside', lang), i ? 'end' : 'start');
  });
  return {
    viewBox: '0 0 540 264', body: p.markup(),
    label: t('One step on the circle. Forward Euler uses the slope at the start and lands outside. Backward Euler uses the slope at the end point and lands inside.', lang),
  };
}

/** 27 steps of both Euler methods in the phase plane. */
export function phasePlane(lang: Lang = 'en'): Figure {
  const p = pen(), h = 0.2, R = 78, f: Dynamics = ([x, v]) => [v, -x], at = ([x, v]: Vec): Point => [285 + R * x, 165 - R * v];
  const exact = { stroke: '#8a8a8a', 'stroke-width': 6, opacity: 0.45 };
  phaseAxes(p, at([0, 0]), 162, 156, lang);
  p.dot(at([0, 0]), R, { fill: 'none', ...exact });
  [0, 3].forEach((i, n) => {
    const m = METHODS[i], points = [at([1, 0])], y = 20 + n * 22;
    let x: Vec = [1, 0];
    for (let k = 0; k < 27; k++) { x = m.step(f, x, h)!; points.push(at(x)); }
    p.polyline(points, { stroke: m.color, 'stroke-width': 2, ...dashed(m.implicit) });
    points.forEach(q => p.dot(q, 2.6, { fill: m.color }));
    p.line([8, y], [34, y], { stroke: m.color, 'stroke-width': 3, ...dashed(m.implicit) });
    p.add('text', { x: 42, y: y + 4.5 }, t(m.name, lang));
  });
  p.line([8, 64], [34, 64], exact);
  p.add('text', { x: 42, y: 68.5 }, t('Exact', lang));
  return {
    viewBox: '0 0 450 330', body: p.markup(),
    label: t('Phase plane: Forward Euler spirals outward, Backward Euler spirals inward, the exact motion is a circle', lang),
  };
}

/** The first two steps of a wheel whose torque is one step late, at 12 ms. */
export function lateTorque(lang: Lang = 'en'): Figure {
  const p = pen(), states = [[156, '10', 'start'], [318, '−1', 'after step 1'], [480, '−12', 'after step 2']] as const, blocks = [237, 399];
  const box = (x: number, y: number, w: number, h: number, stroke: string) => p.add('rect', { x: x - w / 2, y, width: w, height: h, rx: 8, fill: '#111', stroke, 'stroke-width': 1.5 });
  p.add('text', { x: 0, y: 48, style: 'text-anchor:start' }, t('wheel', lang));
  p.small(0, 66, 'rad/s', 'start');
  p.add('text', { x: 0, y: 178, style: 'text-anchor:start' }, t('program', lang));
  // the old speed goes into both steps
  arrow(p, [150, 72], [212, 146], YELLOW, 2);
  arrow(p, [172, 72], [358, 146], YELLOW, 3);
  p.line([334, 72], [388, 142], { stroke: '#777', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
  p.add('text', { x: 363, y: 112, style: 'text-anchor:middle;fill:#fff' }, '✕');
  arrow(p, [258, 146], [306, 74], '#a3a3a3', 2);
  arrow(p, [420, 146], [468, 74], '#a3a3a3', 2);
  states.forEach(([x, speed, when]) => {
    box(x, 32, 76, 40, '#777');
    p.add('text', { x, y: 58, style: 'text-anchor:middle' }, speed);
    p.small(x, 20, t(when, lang));
  });
  blocks.forEach(x => {
    box(x, 148, 128, 52, YELLOW);
    p.add('text', { x, y: 170, style: 'text-anchor:middle' }, t('reads 10', lang));
    p.small(x, 189, t('torque −10 Nm', lang));
  });
  return { viewBox: '0 0 540 208', body: p.markup(), label: t('The first two steps. The wheel turns at 10 rad/s. In step 1 the program reads 10 and the wheel ends at minus 1. In step 2 the program still reads 10, not minus 1, so the torque is the same and the wheel ends at minus 12.', lang) };
}
