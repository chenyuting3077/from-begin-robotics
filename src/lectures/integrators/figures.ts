import { num } from '../../lib/format';
import { t, type Lang } from '../../lib/i18n';
import { pen, spread, type Figure, type Point } from '../../lib/svg';
import { METHODS, type Dynamics, type Vec } from './integrators';
import './zh';

const EXACT = { stroke: '#8a8a8a', 'stroke-width': 6, opacity: 0.5 };
const dashed = (implicit: boolean) => ({ 'stroke-dasharray': implicit ? '6 4' : 'none' });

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

/** One step on the circle; the right angles show why the radius changes. */
export function tangents(lang: Lang = 'en'): Figure {
  const p = pen(), R = 170, f: Dynamics = ([x, v]) => [v, -x], start: Vec = [1, 0];
  [0, 3].forEach((n, i) => {
    const m = METHODS[n], cx = i * 280 + 14, at = ([x, v]: Vec): Point => [cx + R * x, 66 - R * v];
    const end = m.step(f, start, 0.5)!, corner = i ? end : start, len = Math.hypot(...corner);
    const arc = (r: number, attrs: Record<string, string | number>) => p.polyline(spread(0.12, -0.72, 30).map(a => at([r * Math.cos(a), r * Math.sin(a)])), attrs);
    p.add('text', { x: cx + 110, y: 16 }, t(m.name, lang));
    arc(1, EXACT);
    arc(Math.hypot(...end), { stroke: m.color, 'stroke-width': 1.5, 'stroke-dasharray': '2 5' });
    p.line(at([0, 0]), at(start), { stroke: '#777' });
    p.line(at([0, 0]), at(end), { stroke: '#777' });
    const u = corner.map(c => (c / len) * 0.07), side = i ? 1 : -1, across = [-u[1] * side, u[0] * side];
    const q = (a: number, b: number) => at([corner[0] - a * u[0] + b * across[0], corner[1] - a * u[1] + b * across[1]]);
    p.polyline([q(1, 0), q(1, 1), q(0, 1)], { stroke: '#fff', 'stroke-width': 1.5 });
    p.line(at(start), at(end), { stroke: m.color, 'stroke-width': 3 });
    const marks: [Vec, string, string, number, number][] = [[start, '#fff', 'start', i ? 26 : 44, 4], [end, m.color, i ? 'lands inside' : 'lands outside', i ? -56 : 54, 16]];
    for (const [c, fill, text, dx, dy] of marks) {
      const [x, y] = at(c);
      p.dot([x, y], 5, { fill });
      p.small(x + dx, y + dy, t(text, lang));
    }
  });
  return {
    viewBox: '0 0 540 192', body: p.markup(),
    label: t('One step on the circle. Forward Euler follows the tangent at the start and lands outside. Backward Euler follows the tangent at the end point and lands inside.', lang),
  };
}

/** 27 steps of three methods in the phase plane. */
export function phasePlane(lang: Lang = 'en'): Figure {
  const p = pen(), h = 0.2, R = 78, f: Dynamics = ([x, v]) => [v, -x], at = ([x, v]: Vec): Point => [285 + R * x, 165 - R * v];
  const exact = { stroke: '#8a8a8a', 'stroke-width': 6, opacity: 0.45 };
  p.dot(at([0, 0]), R, { fill: 'none', ...exact });
  [0, 3, 2].forEach((i, n) => {
    const m = METHODS[i], points = [at([1, 0])], y = 20 + n * 22;
    let x: Vec = [1, 0];
    for (let k = 0; k < 27; k++) { x = m.step(f, x, h)!; points.push(at(x)); }
    p.polyline(points, { stroke: m.color, 'stroke-width': 2, ...dashed(m.implicit) });
    points.forEach(q => p.dot(q, 2.6, { fill: m.color }));
    p.line([8, y], [34, y], { stroke: m.color, 'stroke-width': 3, ...dashed(m.implicit) });
    p.add('text', { x: 42, y: y + 4.5 }, t(m.name, lang));
  });
  p.line([8, 86], [34, 86], exact);
  p.add('text', { x: 42, y: 90.5 }, t('Exact', lang));
  return {
    viewBox: '0 0 420 330', body: p.markup(),
    label: t('Phase plane: Forward Euler spirals outward, Backward Euler spirals inward, RK4 stays on the circle', lang),
  };
}
