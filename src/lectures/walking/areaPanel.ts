/** Section 4: the support polygon from above, and the margin from p to its nearest edge. */
import { canvas, disc, segment } from '../../lib/canvas';
import { GREY, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { arrow, label, named } from '../../lib/figure';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import { AWAY, DOWN, PUSH } from './colors';
import type { Point } from '../../lib/svg';
import { FOOT, SPACING } from './gait';
import './zh';

const FEET: Point[] = [[0.02, SPACING / 2], [-0.02, -SPACING / 2]], CHOICES = { onLeft: [0], onBoth: [0, 1], onRight: [1] };
type Choice = keyof typeof CHOICES;

const corners = ([x, y]: Point): Point[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (i * FOOT.length) / 2, y + (j * FOOT.width) / 2]);
const turns = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** The smallest area without dents around all points, counterclockwise. */
function around(points: Point[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (all: Point[]) => all.reduce<Point[]>((line, p) => {
    while (line.length > 1 && turns(line.at(-2)!, line.at(-1)!, p) <= 0) line.pop();
    return [...line, p];
  }, []).slice(0, -1);
  return [...half(sorted), ...half(sorted.reverse())];
}

/** The distance to the nearest edge, negative outside, and the place on that edge. */
function marginOf(area: Point[], p: Point) {
  return area.map((a, i) => {
    const b = area[(i + 1) % area.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), out: Point = [(b[1] - a[1]) / d, (a[0] - b[0]) / d];
    const margin = out[0] * (a[0] - p[0]) + out[1] * (a[1] - p[1]);
    return { margin, out, edge: [p[0] + margin * out[0], p[1] + margin * out[1]] as Point, middle: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point };
  }).reduce((least, next) => (next.margin < least.margin ? next : least));
}

export function areaFigure() {
  let choice: Choice = 'onBoth';
  const values = () => {
    const p: Point = [+input('along').value / 100, +input('across').value / 100], area = around(CHOICES[choice].flatMap(i => corners(FEET[i])));
    return { p, area, ...marginOf(area, p) };
  };
  const show = () => {
    const { margin } = values();
    for (const id in CHOICES) $(id).setAttribute('aria-pressed', `${id === choice}`);
    $('alongv').textContent = `${signed(input('along').value)} cm`;
    $('acrossv').textContent = `${signed(input('across').value)} cm`;
    $('areaNow').textContent = t(margin > 5e-4 ? `Inside: μ = ${(100 * margin).toFixed(1).replace('-', '−')} cm.` : margin > -5e-4 ? 'On the edge: μ = 0.' : `Outside: μ = ${(100 * margin).toFixed(1).replace('-', '−')} cm. The ground cannot push here.`);
  };
  input('along').oninput = input('across').oninput = show;
  for (const id in CHOICES) $(id).onclick = () => { choice = id as Choice; show(); };
  show();
  return () => {
    const { p, area, margin, edge, out, middle } = values(), { g, w, h } = canvas('areaFig'), k = Math.min(h / 0.27, w / 0.3), V = ([x, y]: Point): Point => [w / 2 + k * x, h / 2 - k * y];
    FEET.forEach((foot, i) => {
      const [x, y] = V(foot), down = CHOICES[choice].includes(i);
      g.beginPath(); g.roundRect(x - (k * FOOT.length) / 2, y - (k * FOOT.width) / 2, k * FOOT.length, k * FOOT.width, 4);
      g.fillStyle = down ? DOWN : '#2b2b2b'; g.fill();
      label(g, i ? 'right' : 'left', [x + (i ? -1 : 1) * ((k * FOOT.length) / 2 + 12), y], down ? WHITE : GREY, i ? 'right' : 'left');
    });
    g.beginPath(); area.map(V).forEach(at => g.lineTo(...at)); g.closePath();
    g.fillStyle = 'rgba(74,143,231,.22)'; g.fill(); g.strokeStyle = PUSH; g.lineWidth = 2; g.stroke();
    const inside = margin > -5e-4, at = V(p), foot = V(edge), mid0 = V(middle);
    // a_i moves along the edge, away from p, when p is right in front of the middle
    const along = (at[0] - mid0[0]) * out[1] + (at[1] - mid0[1]) * out[0], shift = Math.abs(along) < 30 ? -(along < 0 ? -1 : 1) * 26 : 0;
    const base: Point = [mid0[0] + shift * out[1], mid0[1] + shift * out[0]];
    // the outward normal a_i, drawn from the middle of the nearest edge
    const tip: Point = [base[0] + 34 * out[0], base[1] - 34 * out[1]];
    arrow(g, base, tip, PUSH);
    named(g, '', 'a_i', [tip[0] + 18 * out[0], tip[1] - 18 * out[1]], PUSH);
    if (Math.abs(margin) > 5e-4) {
      g.strokeStyle = inside ? GREY : AWAY; g.lineWidth = 2.5; segment(g, at, foot);
      const mid: Point = [(at[0] + foot[0]) / 2, (at[1] + foot[1]) / 2];
      const side = (base[0] - mid[0]) * out[1] + (base[1] - mid[1]) * out[0] > 0 ? -16 : 16;
      named(g, '', 'μ', [mid[0] + side * out[1], mid[1] + side * out[0]], inside ? GREY : AWAY);
    }
    g.fillStyle = inside ? PUSH : AWAY; disc(g, at, 8);
    const away = inside ? -22 : 22;
    named(g, '', 'p', [at[0] + away * out[0], at[1] - away * out[1]], inside ? PUSH : AWAY);
    arrow(g, [w - 64, h - 16], [w - 8, h - 16], GREY); label(g, 'forward', [w - 72, h - 16], GREY, 'right');
  };
}
