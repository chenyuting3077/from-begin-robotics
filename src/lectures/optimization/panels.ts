/** The interactive figures that are drawn as SVG. */
import { ASIDE, CONSTRAINT, FLAT, GAIN, GAUSS, GUESS, MASS, NEWTON, SOLUTION, TANGENT } from './colors';
import { $, input } from '../../lib/dom';
import { num, pow, signed } from '../../lib/format';
import { t as say } from '../../lib/i18n';
import { arrow, pen, spread, type Point } from '../../lib/svg';
import { overview, plotWindow, straightened } from './circlePlot';
import { miniRobot } from './figures';
import type { Result } from './kkt';
import { RADIUS, balance, circle } from './problems';
import { CENTRE, MAP, MAP_SCALE, REACH, createTerrain } from './terrain';

const { sin, cos, atan, hypot, PI, abs, min, max } = Math;
const fixed = (v: number, digits: number) => signed((abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits));
const row = (cells: string[], head: string | number) => `<tr><th>${head}</th>${cells.map(c => `<td class="num">${c || '&nbsp;'}</td>`).join('')}</tr>`;

/** Section 2: a point on the circle, on the landscape and on the map with the parts of "downhill". */
export function conditionFigure() {
  const { px, plot } = plotWindow(MAP, MAP, CENTRE, MAP_SCALE, REACH), terrain = createTerrain($('terrain'), $<SVGSVGElement>('conditionFig'));
  let view: 'side' | 'above' | 'c' = 'side';
  const show = () => {
    const above = view !== 'side';
    const t = (+input('spot').value * PI) / 180, out = [cos(t), sin(t)], along = [-sin(t), cos(t)], at = out.map(c => RADIUS * c), height = circle.cost(at)[0];
    const h = 1e-5, slope = [0, 1].map(i => (circle.cost(at.map((c, j) => c + (i === j ? h : 0)))[0] - circle.cost(at.map((c, j) => c - (i === j ? h : 0)))[0]) / (2 * h));
    const off = -(slope[0] * out[0] + slope[1] * out[1]), slide = -(slope[0] * along[0] + slope[1] * along[1]), steep = hypot(...slope);
    // long arrows are compressed, so that the gentle slopes near the solution stay visible
    const k = (0.12 + 0.2 * (1 - Math.exp(-steep / 4))) / steep, tip = (a: number, b: number) => px(at.map((c, i) => c + k * (a * out[i] + b * along[i])));
    const flat = abs(slide) < 0.03 * steep, low = flat && off > 0 && height < 1, here = px(at), p = plot();
    const down = tip(off, slide), ease = tip(0, slide), wall = tip(off, 0);
    if (!flat) {
      p.line(down, ease, { stroke: ASIDE, 'stroke-dasharray': '3 4' });
      p.line(down, wall, { stroke: ASIDE, 'stroke-dasharray': '3 4' });
      arrow(p, here, wall, ASIDE, 2);
      arrow(p, here, ease, GAIN, 4);
    }
    arrow(p, here, down, GUESS);
    if (flat) {
      // the constraint is |y| − R, so its gradient has length 1; both arrows share the scale k
      const beside = px(at.map((c, i) => c + 0.03 * along[i])), end: Point = [beside[0] + (tip(1, 0)[0] - here[0]), beside[1] + (tip(1, 0)[1] - here[1])];
      arrow(p, beside, end, CONSTRAINT);
      p.small(end[0] + 8 * out[0] + 10 * along[0], end[1] - 8 * out[1] - 10 * along[1], '∇c', along[0] < 0 ? 'end' : 'start', 'c');
    }
    p.dot(here, 8, { fill: low ? SOLUTION : GUESS, stroke: '#000', 'stroke-width': 2 });
    const side = (flat ? along[0] > 0 : down[0] < here[0]) ? 'end' : 'start';
    p.small(down[0] + (side === 'end' ? -1 : 1) * (flat ? 18 : 10), down[1] + 5, say('downhill −∇f'), side);
    $('conditionFig').innerHTML = view === 'c' ? constraintMap(px, at, out) : p.markup();
    terrain.place(at, low);
    $('spotv').textContent = say(`cost ${fixed(height, 2)}`);
    $('conditionNow').textContent = say(view === 'c' ? 'Along the circle c stays 0, so ∇c has no component along it.'
      : above
      ? !flat ? 'Part of downhill points along the circle (yellow). Slide that way.'
        : low ? `Solution: the downhill arrow is ${fixed(off, 2)} times as long as ∇c, so λ = ${fixed(off, 2)}.`
        : 'Nothing points along the circle here either, but this is the highest point.'
      : low ? 'The lowest point on the circle. Now look from above.'
      : flat ? 'The highest point on the circle.'
      : 'Find the lowest point on the circle.');
    $('conditionTitle').textContent = say(view === 'c' ? 'Contour lines of the constraint c: the blue circle is c = 0' : above ? 'From above: brighter means a higher cost' : 'Height is the cost. Stay on the blue circle.');
    $('viewSide').setAttribute('aria-pressed', String(view === 'side'));
    $('viewAbove').setAttribute('aria-pressed', String(view === 'above'));
    $('viewC').setAttribute('aria-pressed', String(view === 'c'));
  };
  const look = (next: typeof view) => { view = next; terrain.look(view !== 'side'); show(); };
  input('spot').oninput = show;
  $('viewSide').onclick = () => look('side');
  $('viewAbove').onclick = () => look('above');
  $('viewC').onclick = () => look('c');
  show();
  return terrain.draw;
}

/** Section 2: the constraint c = |y| − R as a landscape of its own, whose contour line c = 0 is the circle. */
function constraintMap(px: (y: number[]) => Point, at: number[], out: number[]) {
  const p = pen(), [x, y] = px([0, 0]), [cx, cy] = px(CENTRE), here = px(at);
  p.add('circle', { cx, cy, r: REACH * MAP_SCALE + 8, fill: '#1b1d20' });
  for (const level of [-0.3, -0.2, -0.1, 0.1]) p.add('circle', { cx: x, cy: y, r: (RADIUS + level) * MAP_SCALE, fill: 'none', stroke: '#fff', 'stroke-opacity': 0.35 });
  p.add('circle', { cx: x, cy: y, r: RADIUS * MAP_SCALE, fill: 'none', stroke: CONSTRAINT, 'stroke-width': 3 });
  // labels on the lower right, or the upper left when the ball is there
  const side = Math.atan2(out[1], out[0]), turn = abs(Math.atan2(sin(side + 0.7), cos(side + 0.7))) < 0.6 ? 2.44 : -0.7, ray = [cos(turn), sin(turn)];
  for (const level of [-0.2, 0, 0.1]) {
    const [lx, ly] = px(ray.map(c => (RADIUS + level) * c));
    p.small(lx, ly + 4, `c = ${signed(level)}`, 'middle', level ? '' : 'c');
  }
  const tip = px(at.map((c, i) => c + 0.15 * out[i]));
  arrow(p, here, tip, CONSTRAINT);
  // anchored towards the middle of the map, so the label never leaves it
  const edge = (v: number) => min(MAP - 14, max(18, v));
  p.small(edge(tip[0] + 10 * out[0]), edge(tip[1] - 10 * out[1] + (out[1] > 0 ? -12 : 20)), say('∇c: uphill of c'), tip[0] < MAP / 2 ? 'start' : 'end', 'c');
  p.dot(here, 8, { fill: GUESS, stroke: '#000', 'stroke-width': 2 });
  return p.markup();
}

/** Section 3: Newton's method on the KKT conditions, one step per click. */
export function newtonFigure() {
  const { path } = circle.newton([-0.1, 0.5], [], { tol: 1e-4 }), VIEW: Point = [-0.25, 0.4], { px, plot } = plotWindow(540, 400, VIEW, 700, Infinity, false, true, [280, 382]);
  let n = 0;
  const show = () => {
    const p = plot(), last = n === path.length - 1;
    // the line of the guess before, because the guess on screen lies on it
    const seen = max(0, n - 1), [a, b] = straightened(path[seen].z), name: Point[] = [[24, 226], [386, 62], [212, 112]];
    p.line(px(a), px(b), { stroke: FLAT, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' });
    p.small(...name[seen], say('the circle as a straight line'), 'start', 'f');
    overview(p, [402, 268], 124, VIEW, 540 / 700, 400 / 700);
    p.small(154, 320, say('constraint c(y) = 0'), 'start', 'c');
    p.polyline(path.slice(0, n + 1).map(s => px(s.z)), { stroke: NEWTON, 'stroke-width': 2.5 });
    path.slice(0, n).forEach(s => p.dot(px(s.z), 4, { fill: NEWTON }));
    const at = px(path[n].z);
    p.dot(at, 7, { fill: last ? SOLUTION : GUESS, stroke: '#000', 'stroke-width': 2 });
    p.small(at[0] + (n === 1 ? -14 : 14), at[1] + (n > 1 ? 20 : n ? 5 : -26), say(last ? 'solution' : n ? 'new guess' : 'first guess'), n === 1 ? 'end' : 'start', last ? 'g' : '');
    $('newtonFig').innerHTML = p.markup();
    $('newtonRows').innerHTML = path.map((s, i) => row(i > n ? ['', '', ''] : [`(${fixed(s.z[0], 3)}, ${fixed(s.z[1], 3)})`, fixed(s.z[2], 3), num(s.residual)], i)).join('');
    $('newtonNext').textContent = say(last ? 'Start again' : 'Next step');
  };
  $('newtonNext').onclick = () => { n = (n + 1) % path.length; show(); };
  show();
}

/** Section 4: root of r(z) = arctan(z), with and without a line search. */
export function lineSearchFigure() {
  const ROWS = 5, LIMIT = 6, X = (z: number) => 270 + 40 * z, Y = (r: number) => 210 - 105 * r;
  const run = (search: boolean) => {
    const steps = [{ z: 1.5, alpha: 1, full: 0 }];
    while (steps.length < ROWS && abs(atan(steps[steps.length - 1].z)) > 1e-3) {
      const { z } = steps[steps.length - 1], d = -atan(z) * (1 + z * z);
      let alpha = 1;
      while (search && abs(atan(z + alpha * d)) >= abs(atan(z))) alpha /= 2;
      steps.push({ z: z + alpha * d, alpha, full: z + d });
    }
    return steps;
  };
  let search = false, n = 0;
  const show = () => {
    const steps = run(search), p = pen(), { z } = steps[n], next = steps[n + 1], last = n === steps.length - 1, out = abs(z) > LIMIT, inside = (v: number) => max(-LIMIT, min(LIMIT, v));
    p.line([X(-LIMIT), Y(0)], [X(LIMIT), Y(0)], { stroke: '#777' });
    p.line([X(0), Y(1.75)], [X(0), Y(-1.75)], { stroke: '#555' });
    [-4, -2, 2, 4].filter(v => !next || abs(v - next.z) > 0.5).forEach(v => p.small(X(v), Y(0) + 20, signed(v)));
    p.small(X(LIMIT), Y(0) - 10, say('guess z'), 'end');
    p.small(X(0) + 10, Y(1.75) + 6, say('residual r'), 'start');
    p.polyline(spread(-LIMIT, LIMIT, 80).map((v): Point => [X(v), Y(atan(v))]), { stroke: '#8a8a8a', 'stroke-width': 5, opacity: 0.6 });
    if (next && !out) {
      const r = atan(z), end = inside(next.full);
      p.line([X(z), Y(r)], [X(end), Y(r * (1 - (end - z) / (next.full - z)))], { stroke: TANGENT, 'stroke-width': 2.5 });
      p.line([X(z), Y(0)], [X(z), Y(r)], { stroke: GUESS, 'stroke-dasharray': '3 4' });
      if (next.alpha < 1) {
        p.dot([X(next.full), Y(0)], 5, { fill: '#111', stroke: ASIDE, 'stroke-width': 2 });
        p.line([X(next.full), Y(0)], [X(next.full), Y(atan(next.full))], { stroke: ASIDE, 'stroke-dasharray': '3 4' });
        p.small(X(next.full) - 10, Y(0) - 32, say('full step, rejected'), 'end');
        p.small(X(next.full) - 10, Y(0) - 12, `‖r‖ = ${num(abs(atan(next.full)))} > ${num(abs(r))}`, 'end');
        p.small(X(next.z) + 8, Y(0) + 58, `α = ${next.alpha}, ‖r‖ = ${num(abs(atan(next.z)))}`, 'start');
      }
      if (abs(next.z) <= LIMIT) {
        p.dot([X(next.z), Y(0)], 6, { fill: TANGENT });
        if (abs(next.z - z) > 0.5) p.small(X(next.z) + (search ? 8 : 0), Y(0) + (search || z > 0 ? 38 : -14), say('next guess'), search ? 'start' : 'middle');
      } else p.small(X(LIMIT), Y(1.75) + 28, say(`next guess: ${fixed(next.z, 0)}, off the plot`), 'end');
    }
    if (last && !out) p.small(X(z) + 12, Y(0) + 38, say('solution'), 'start', 'g');
    if (!out) p.dot([X(z), Y(atan(z))], 6, { fill: last ? SOLUTION : GUESS });
    else p.small(X(LIMIT), Y(1.75) + 28, say(`z = ${fixed(z, 0)}, off the plot`), 'end');
    $('searchFig').innerHTML = p.markup();
    $('searchRows').innerHTML = Array.from({ length: ROWS }, (_, i) => row(i > n || !steps[i] ? ['', '', ''] : [i ? String(steps[i].alpha) : '', abs(steps[i].z) < 1e-3 ? num(steps[i].z) : fixed(steps[i].z, 3), num(abs(atan(steps[i].z)))], i)).join('');
    $('searchNext').textContent = say(last ? 'Start again' : 'Next guess');
    $('searchOff').setAttribute('aria-pressed', String(!search));
    $('searchOn').setAttribute('aria-pressed', String(search));
    $('searchNext').dataset.count = String(steps.length);
  };
  $('searchNext').onclick = () => { n = (n + 1) % +$('searchNext').dataset.count!; show(); };
  $('searchOff').onclick = () => { search = false; n = 0; show(); };
  $('searchOn').onclick = () => { search = true; n = 0; show(); };
  show();
}

/** Section 7: the residual of every guess for the robot. The axes stay fixed, so that heights can be compared; iterate `at` of full Newton is on screen. */
export function robotResidual(id: string, full: Result, gauss: Result, at: number) {
  const [W, H, STEPS, TOP, LOW] = [300, 200, 20, 2, -10], p = pen(), X = (k: number) => 42 + (k / STEPS) * (W - 56), Y = (r: number) => 30 + ((TOP - max(LOW, Math.log10(max(r, 1e-12)))) / (TOP - LOW)) * (H - 72);
  p.small(8, 14, say('residual ‖r‖, solved below the green line'), 'start');
  for (const e of [2, -2, -6]) { p.line([42, Y(10 ** e)], [W - 14, Y(10 ** e)], { stroke: '#262626' }); p.small(36, Y(10 ** e) + 4, pow(e), 'end'); }
  for (let k = 0; k <= STEPS; k += 5) p.small(X(k), H - 24, k);
  p.small((42 + W - 14) / 2, H - 5, say('step'));
  p.line([42, Y(1e-8)], [W - 14, Y(1e-8)], { stroke: SOLUTION, 'stroke-dasharray': '5 5' });
  p.small(36, Y(1e-8) + 4, pow(-8), 'end', 'g');
  for (const [r, color] of [[gauss, GAUSS], [full, NEWTON]] as const) {
    const points = r.path.slice(0, STEPS + 1).map((s, k): Point => [X(k), Y(s.residual)]);
    p.polyline(points, { stroke: color, 'stroke-width': 2.5, ...(r === gauss ? { 'stroke-dasharray': '6 4' } : {}) });
    const [x, y] = points[points.length - 1];
    if (!r.converged && r.path.length <= STEPS + 1) for (const s of [1, -1]) p.line([x - 6, y - 6 * s], [x + 6, y + 6 * s], { stroke: '#fff', 'stroke-width': 2.5 });
  }
  p.dot([X(at), Y(full.path[at].residual)], 6, { fill: at === full.path.length - 1 ? SOLUTION : GUESS, stroke: '#000', 'stroke-width': 2 });
  $(id).innerHTML = p.markup();
}
export const steps = (r: Result) => say(r.converged ? `${r.path.length - 1} steps` : 'not solved');

/** Section 5: where each method goes from the second guess of section 3. Both land on the straightened circle. */
export function hessianFigure() {
  const run = (gaussNewton: boolean) => circle.newton([-0.1, 0.5], [], { tol: 1e-4, gaussNewton }).path.map(s => s.z), full = run(false), gauss = run(true);
  const goal = circle.newton([-0.1, 0.5], [], { tol: 1e-10 }).path.at(-1)!.z, distance = (z: number[]) => hypot(z[0] - goal[0], z[1] - goal[1]);
  // Gauss-Newton shrinks its error about 4 times per step, so zooming 4 times per step keeps it in view
  const VIEW = [-0.365, 0.415], SCALE = 2100, ZOOM = 4, W = 540, H = 400;
  let k = 0, mode: 'both' | 'full' | 'gauss' = 'both';
  const shown = () => mode === 'full' ? [full] : mode === 'gauss' ? [gauss] : [gauss, full], last = () => Math.max(...shown().map(path => path.length - 2));
  const show = () => {
    const zoom = ZOOM ** max(0, k - 1), scale = SCALE * zoom, centre = VIEW.map((v, i) => goal[i] + (v - goal[i]) / zoom);
    const px = ([x, y]: number[]): Point => [W / 2 + scale * (x - centre[0]), H / 2 - scale * (y - centre[1])], p = pen();
    // the circle near the view only: a whole circle this large would lose precision
    const mid = Math.atan2(centre[1], centre[0]), span = (1.5 * hypot(W, H)) / scale / RADIUS;
    p.polyline(spread(mid - span, mid + span, 80).map(a => px([RADIUS * cos(a), RADIUS * sin(a)])), { stroke: CONSTRAINT, 'stroke-width': 3 });
    if (k === 1) {
      const [a, b] = straightened(full[1]);
      p.line(px(a), px(b), { stroke: FLAT, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' });
      p.small(...px([-0.349, 0.366]), say('the circle as a straight line'), 'end', 'f');
    }
    const at = (path: number[][], i: number) => path[min(i, path.length - 1)];
    for (const [path, color] of [[gauss, GAUSS], [full, NEWTON]] as const) {
      if (!shown().includes(path)) continue;
      if (k === 0 || 1 + k > path.length - 1 + 1) continue;
      const from = px(at(path, k)), to = px(at(path, k + 1));
      if (k + 1 <= path.length - 1) p.line(from, to, { stroke: color, 'stroke-width': 2.5, ...(path === gauss ? { 'stroke-dasharray': '6 4' } : {}) });
    }
    const start = px(full[1]);
    if (k === 0) { p.dot(start, 6, { fill: GUESS, stroke: '#000', 'stroke-width': 2 }); p.small(start[0] - 6, start[1] - 16, say('Guess after step 1'), 'start'); }
    const sol = px(goal), on = (path: number[][]) => k > 0 && distance(at(path, k + 1)) * scale < 8;
    p.dot(sol, 5, { fill: SOLUTION, stroke: '#000', 'stroke-width': 1.5 });
    p.small(sol[0] + 12, sol[1] + 18, say('solution'), 'start', 'g');
    if (shown().includes(full) && on(full)) p.small(sol[0] + 12, sol[1] + 36, say('full Newton is here'), 'start', 'newton');
    for (const [path, color, name, dx, dy] of [[gauss, GAUSS, 'Gauss-Newton', -14, -14], [full, NEWTON, 'Full Newton', -14, 24]] as const) {
      if (k === 0 || on(path) || !shown().includes(path)) continue;
      const q = px(at(path, k + 1));
      p.dot(q, 5, { fill: color, stroke: '#000', 'stroke-width': 1.5 });
      p.small(q[0] + dx, q[1] + dy, say(name), 'end', color === GAUSS ? 'gauss' : 'newton');
    }
    overview(p, [402, 268], 124, centre as Point, W / scale, H / scale);
    arrow(p, [18, H - 18], [62, H - 18], '#8a8a8a', 1.5);
    arrow(p, [18, H - 18], [18, H - 62], '#8a8a8a', 1.5);
    p.small(68, H - 13, 'y₁', 'start');
    p.small(14, H - 68, 'y₂', 'start');
    $('hessianFig').innerHTML = p.markup();
    $('hessianTitle').textContent = say(`${3 * zoom} times larger than in section 3, 4 times more each step`);
    $('hessianRows').innerHTML = Array.from({ length: gauss.length - 1 }, (_, i) => {
      const cell = (path: number[][]) => i > k ? '' : i + 1 > path.length - 1 ? say('solved') : num(distance(path[i + 1]));
      return row([shown().includes(full) ? cell(full) : '', shown().includes(gauss) ? cell(gauss) : ''], i + 1);
    }).join('');
    $('hessianNext').textContent = say(k === last() ? 'Start again' : 'Next step');
    for (const [id, m] of [['hessianBoth', 'both'], ['hessianFull', 'full'], ['hessianGauss', 'gauss']] as const) $(id).setAttribute('aria-pressed', String(mode === m));
  };
  $('hessianNext').onclick = () => { k = k === last() ? 0 : k + 1; show(); };
  for (const [id, m] of [['hessianBoth', 'both'], ['hessianFull', 'full'], ['hessianGauss', 'gauss']] as const) $(id).onclick = () => { mode = m; k = 0; show(); };
  show();
}

/** Section 6: the balance point that Newton's method finds from a tilted pole. */
export function cartpoleFigure() {
  const O: Point = [270, 190], LENGTH = 150, tip = (a: number): Point => [O[0] + LENGTH * sin(a), O[1] - LENGTH * cos(a)];
  const show = () => {
    const degrees = +input('tilt').value, guess = (degrees * PI) / 180, { path, converged } = balance([0, 0, guess, 0, 0], [0, 0, guess, 0], { tol: 1e-10 });
    const p = pen(), end = path[path.length - 1].z[2];
    p.line([30, O[1] + 16], [510, O[1] + 16], { stroke: '#333' });
    path.slice(1, -1).forEach(s => p.line(O, tip(s.z[2]), { stroke: ASIDE, 'stroke-width': 1.5, opacity: 0.45 }));
    // the robot that the cart-pole stands for
    const hip: Point = [90, 402], wheel = miniRobot(p, hip, 0.75, -1.45, 320, '#8a8a8a'), mass: Point = [wheel[0], hip[1] + 8];
    p.line(wheel, mass, { stroke: MASS, 'stroke-width': 4 });
    p.dot(mass, 8, { fill: MASS });
    p.line([24, wheel[1] + 24], [170, wheel[1] + 24], { stroke: '#444' });
    p.small(180, mass[1] + 5, say('centre of mass = end of the pole'), 'start');
    p.small(180, wheel[1] + 5, say('wheels = cart'), 'start');
    const pole = (a: number, color: string, name: string, extra: string) => {
      const t = tip(a), left = sin(a) < -0.02;
      p.line(O, t, { stroke: color, 'stroke-width': 4 });
      p.dot(t, 9, { fill: color });
      p.small(t[0] + (left ? -16 : 16), t[1] + 5, name, left ? 'end' : 'start', extra);
    };
    pole(guess, GUESS, converged && path.length === 1 ? '' : say('guess'), '');
    if (converged) {
      pole(end, SOLUTION, '', 'g');
      p.small(tip(end)[0], tip(end)[1] + (cos(end) > 0 ? -18 : 28), say('balance point'), 'middle', 'g');
    }
    p.add('rect', { x: O[0] - 38, y: O[1] - 16, width: 76, height: 32, rx: 6, style: 'fill:#8a8a8a;stroke:none' });
    p.dot(O, 4, { fill: '#111' });
    $('cartpoleFig').innerHTML = p.markup();
    $('tiltv').textContent = `${degrees}°`;
    $('cartpoleNow').textContent = say(!converged ? 'No solution: when the pole is level, Newton’s method cannot tell which way to go.'
      : path.length === 1 ? 'The guess is already a balance point.'
      : `${cos(end) > 0 ? 'Upright' : 'Hanging'}, found in ${path.length - 1} steps. The thin lines are the guesses in between.`);
  };
  input('tilt').oninput = show;
  show();
}
