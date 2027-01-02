/** Section 10: the body walks straight or along a curve, with its velocity along the axes of the room and of the body. */
import { axes, canvas, disc, path, segment, type Box } from '../../lib/canvas';
import { $ } from '../../lib/dom';
import { arrow, label, named, press } from '../../lib/figure';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import type { Point } from '../../lib/svg';
import { SPACING, stepTime } from '../walking/gait';
import { SHOWN } from '../walking/panels';
import { FOOT, ROOM } from './colors';

const { PI, cos, max, min, sin } = Math;
/** Forward speed of the body (m/s), how long the figure plays (s), how long a speed arrow is per m/s (m), and the turn of each step while turning (°). */
const SPEED = SHOWN.step / stepTime(SHOWN), LENGTH = 6, ARROW = 1.3, TURN = 3;

export function turnFigure() {
  let time = 0, turning = true;
  /** Turning speed (rad/s). */
  const rate = () => (turning ? (TURN * PI) / 180 / stepTime(SHOWN) : 0);
  const place = (t: number): Point => { const w = rate(); return w ? [(SPEED * sin(w * t)) / w, (SPEED * (1 - cos(w * t))) / w] : [SPEED * t, 0]; };
  const show = () => {
    press(turning ? 'turning' : 'straight', turning ? 'straight' : 'turning');
    $('turnNow').textContent = turning ? t(`ω = ${((rate() * 180) / PI).toFixed(0)}°/s, ${(rate()).toFixed(2)} rad/s`) : t('ω = 0');
  };
  $('straight').onclick = () => { turning = false; time = 0; show(); };
  $('turning').onclick = () => { turning = true; time = 0; show(); };
  show();

  const drawRoom = () => {
    const { g, w, h } = canvas('turnFig'), k = min(w / 1.75, h / 1.1), V = ([x, y]: Point): Point => [w / 2 + k * (x - 0.6), h / 2 - k * (y - 0.4)];
    path(g, { color: '#555' }, Array.from({ length: 121 }, (_, i) => place((i / 120) * LENGTH)).map(V));
    const at = place(time), angle = rate() * time, [x, y] = V(at), vx = SPEED * cos(angle) * ARROW, vy = SPEED * sin(angle) * ARROW;
    g.save(); g.translate(x, y); g.rotate(-angle); g.fillStyle = '#4d4d4d';
    g.beginPath(); g.roundRect(-0.05 * k, (-SPACING / 2) * k, 0.1 * k, SPACING * k, 8); g.fill(); g.restore();
    g.setLineDash([4, 4]); g.strokeStyle = ROOM; g.lineWidth = 1.5;
    segment(g, V([at[0] + vx, at[1]]), V([at[0] + vx, at[1] + vy])); segment(g, V([at[0], at[1] + vy]), V([at[0] + vx, at[1] + vy])); g.setLineDash([]);
    arrow(g, [x, y], V([at[0] + vx, at[1]]), ROOM);
    if (turning) arrow(g, [x, y], V([at[0], at[1] + vy]), ROOM);
    arrow(g, [x, y], V([at[0] + vx, at[1] + vy]), FOOT);
    if (angle > 0.12) {
      g.strokeStyle = FOOT; g.lineWidth = 1.5; g.setLineDash([3, 4]); segment(g, [x, y], [x + 46, y]); g.setLineDash([]);
      g.beginPath(); g.arc(x, y, 34, 0, -angle, true); g.stroke();
      named(g, '', 'θ', [x + 50 * cos(angle / 2), y - 50 * sin(angle / 2)], FOOT);
    }
    g.fillStyle = FOOT; disc(g, [x, y], 5);
    const tip = V([at[0] + vx, at[1] + vy]);
    named(g, '', 'v^W', plus(tip, [18, -14]), FOOT);
    named(g, '', 'v^W_x', plus(V([at[0] + vx, at[1]]), [22, 16]), ROOM);
    if (turning && vy * k > 14) named(g, '', 'v^W_y', plus(V([at[0], at[1] + vy]), [-26, -4]), ROOM);
    const corner: Point = [18, h - 14];
    arrow(g, corner, [corner[0] + 54, corner[1]], ROOM); arrow(g, corner, [corner[0], corner[1] - 54], ROOM);
    named(g, t('room'), 'x', [corner[0] + 92, corner[1]], ROOM); named(g, t('room'), 'y', [corner[0] + 14, corner[1] - 70], ROOM);
  };
  const drawSpeeds = () => {
    const { g, w, h } = canvas('speedFig'), box: Box = { l: 62, r: w - 92, t: 12, b: h - 40 };
    const X = (t: number) => box.l + ((box.r - box.l) * t) / LENGTH, Y = (v: number) => box.b - ((box.b - box.t) * (v + 0.22)) / 0.44;
    axes(g, box, [0, 1, 2, 3, 4, 5, 6].map(t => [X(t), `${t} s`]), [-0.2, -0.1, 0, 0.1, 0.2].map(v => [Y(v), signed(`${(100 * v).toFixed(0)} cm/s`)]));
    const lines: [string, string, boolean, (t: number) => number][] = [['v^B_x', FOOT, false, () => SPEED], ['v^W_x', ROOM, false, t => SPEED * cos(rate() * t)], ['v^W_y', ROOM, true, t => SPEED * sin(rate() * t)]];
    g.strokeStyle = '#555'; g.lineWidth = 1; segment(g, [X(time), box.t], [X(time), box.b]);
    for (const [, color, dashed, f] of lines.slice().reverse()) {
      path(g, { color, implicit: dashed }, Array.from({ length: 121 }, (_, i): Point => [X((i / 120) * LENGTH), Y(f((i / 120) * LENGTH))]), 2.5);
      g.fillStyle = color; disc(g, [X(time), Y(f(time))], 4.5);
    }
    let above = -Infinity;
    lines.map(([name, color, , f]) => ({ name, color, y: Y(f(LENGTH)) })).sort((a, b) => a.y - b.y).forEach(({ name, color, y }) => {
      above = max(y, above + 34);
      named(g, '', name, [box.r + 34, above], color);
    });
    label(g, 'time', [(box.l + box.r) / 2, h - 9], ROOM);
  };
  return (passed: number) => {
    time = (time + passed) % LENGTH;
    drawRoom(); drawSpeeds();
  };
}

const plus = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
