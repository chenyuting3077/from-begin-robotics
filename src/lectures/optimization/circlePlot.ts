/** The contour plot of the small problem: a cost, and a circle to stay on. */
import { ASIDE, CONSTRAINT } from './colors';
import { contour } from '../../lib/contours';
import { t } from '../../lib/i18n';
import { arrow, pen, type Point } from '../../lib/svg';
import { RADIUS, circle } from './problems';

/** Where the cost is lowest without the circle, found by a grid search. */
export const LOWEST = [-0.516, 0.575];
/** The costs that get a line. */
export const LEVELS = [0.06, 0.16, 0.4, 0.9, 1.65, 2.65, 4.15, 6.15, 8.65];
export const cost = (x: number, y: number) => circle.cost([x, y])[0];
let cache: [Point, Point][][] | undefined;
/** Line segments of equal cost, one list per level. */
export const contours = () => (cache ??= LEVELS.map(level => contour(cost, level, 0.85)));

/** A window of `width` × `height` around `centre`, with `scale` pixels per unit. Lines end `reach` from the centre. */
export function plotWindow(width: number, height: number, centre: Point, scale: number, reach = Infinity, labels = true, lines = true, corner: Point = [18, height - 18]) {
  const px = ([x, y]: number[]): Point => [width / 2 + scale * (x - centre[0]), height / 2 - scale * (y - centre[1])];
  const p = pen(), rounded = (q: Point) => px(q).map(v => v.toFixed(1));
  if (lines) contours().forEach((segments, i) => {
    const d = segments.filter(([[x, y]]) => Math.hypot(x - centre[0], y - centre[1]) < reach).map(([a, b]) => `M${rounded(a)}L${rounded(b)}`).join('');
    p.add('path', { d, stroke: '#fff', 'stroke-opacity': 0.42 - 0.04 * i, fill: 'none' });
  });
  const [x, y] = px([0, 0]), low = px(LOWEST);
  p.add('circle', { cx: x, cy: y, r: RADIUS * scale, fill: 'none', stroke: CONSTRAINT, 'stroke-width': 3 });
  if (labels) p.small(x + 0.6 * RADIUS * scale + 10, y + 0.8 * RADIUS * scale + 10, t('constraint c(y) = 0'), 'start', 'c');
  const shown = low[0] > 0 && low[1] > 0;
  if (shown) p.dot(low, 3, { fill: ASIDE });
  if (shown) p.small(low[0] + 8, low[1] - 9, t('lowest point of the landscape'), 'middle');
  if (shown) p.small(low[0] - 10, low[1] + 5, '∇f = 0', 'end');
  arrow(p, corner, [corner[0] + 44, corner[1]], '#8a8a8a', 1.5);
  arrow(p, corner, [corner[0], corner[1] - 44], '#8a8a8a', 1.5);
  p.small(corner[0] + 50, corner[1] + 5, 'y₁', 'start');
  p.small(corner[0] - 4, corner[1] - 50, 'y₂', 'start');
  const background = p.markup();
  return { px, plot: () => { const q = pen(); return { ...q, markup: () => background + q.markup() }; } };
}

/** A small copy of the map of section 2 with its corner at `at`: the frame shows which part the figure enlarges. */
export function overview(p: ReturnType<typeof pen>, at: Point, size: number, centre: Point, width: number, height: number) {
  const k = size / 1.5, px = ([x, y]: number[]): Point => [at[0] + size / 2 + k * (x + 0.09), at[1] + size / 2 - k * (y - 0.1)], [x, y] = px([0, 0]), [cx, cy] = px(centre);
  p.add('circle', { cx: at[0] + size / 2, cy: at[1] + size / 2, r: size / 2, fill: '#1b1d20', stroke: '#444' });
  p.add('circle', { cx: x, cy: y, r: RADIUS * k, fill: 'none', stroke: CONSTRAINT, 'stroke-width': 2 });
  p.dot(px(LOWEST), 2, { fill: ASIDE });
  const w = Math.max(6, width * k), h = Math.max(6, height * k);
  p.add('rect', { x: cx - w / 2, y: cy - h / 2, width: w, height: h, style: 'fill:none;stroke:#fff' });
}
/** The circle as the solver sees it from guess `y`: straightened where it is nearest to the guess. */
export function straightened([a, b]: number[], reach = 2): [number[], number[]] {
  const d = Math.hypot(a, b), u = [a / d, b / d];
  return [[RADIUS * u[0] - reach * u[1], RADIUS * u[1] + reach * u[0]], [RADIUS * u[0] + reach * u[1], RADIUS * u[1] - reach * u[0]]];
}
