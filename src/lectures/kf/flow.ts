/** The flowchart of the Kalman filter in lecture 9, whole or small, with the blocks a section explains lit. Usage: drawFlow('mapFig', ['update'], true). */
import { canvas, font } from '../../lib/canvas';
import { BLUE, GREEN, GREY, ORANGE } from '../../lib/colors';
import { arrow, block, blockPx, small, type Pt } from '../../lib/draw';

const FAINT = '#666', NUMBER = GREEN;
export type Lit = 'imu' | 'lidar' | 'predict' | 'update' | 'iterate';
interface Part { key: Lit; name: string; short?: string; sub: string; c: string; at: Pt; section: string }
/** The blocks; `section` is the green number of the section that explains each. */
const PARTS: Part[] = [
  { key: 'imu', name: 'IMU reading', short: 'IMU', sub: 'acceleration a, 10 a second', c: GREY, at: [0.17, 0.18], section: '1' },
  { key: 'lidar', name: 'LiDAR reading', short: 'LiDAR', sub: 'range z, once a second', c: BLUE, at: [0.64, 0.18], section: '1' },
  { key: 'predict', name: 'Prediction', sub: 'the belief moves and widens', c: ORANGE, at: [0.17, 0.6], section: '5' },
  { key: 'update', name: 'Update', sub: 'the belief narrows', c: GREEN, at: [0.64, 0.6], section: '4, 6, 7' },
];

/** The flowchart with the parts in `lit` lit; `mini` keeps the blocks and arrows only. */
export function drawFlow(id: string, lit: Lit[], mini = false) {
  const { g, w, h } = canvas(id), bw = w * (mini ? 0.2 : 0.3), bh = h * (mini ? 0.3 : 0.2);
  const at = (i: number): Pt => [PARTS[i].at[0] * w, PARTS[i].at[1] * h];
  const L = (i: number): Pt => [at(i)[0] - bw / 2, at(i)[1]], R = (i: number, dy = 0): Pt => [at(i)[0] + bw / 2, at(i)[1] + dy];
  const T = (i: number): Pt => [at(i)[0], at(i)[1] - bh / 2], B = (i: number): Pt => [at(i)[0], at(i)[1] + bh / 2];
  const note = mini ? () => {} : (text: string, p: Pt, c = '#bbb', align: CanvasTextAlign = 'center') => small(g, text, p, c, align);
  arrow(g, [B(0), T(2)], FAINT);
  arrow(g, [B(1), T(3)], FAINT);
  arrow(g, [R(2), L(3)], ORANGE); note('prior x̂, P̂', [(R(2)[0] + L(3)[0]) / 2, at(2)[1] - 12], ORANGE);
  const low = h * 0.93;
  arrow(g, [B(3), [at(3)[0], low], [at(2)[0], low], B(2)], GREEN); note('posterior x̄, P̄', [(at(2)[0] + at(3)[0]) / 2, low - 12], GREEN);
  // the iterated update, which goes round the update block again, shows only where section 8 explains it
  const x = R(3)[0] + w * 0.06, loop = lit.includes('iterate');
  if (loop) arrow(g, [R(3, -bh * 0.25), [x, at(3)[1] - bh * 0.25], [x, at(3)[1] + bh * 0.25], R(3, bh * 0.25)], GREEN, 2.5);
  const rows = PARTS.map(p => ({ name: mini ? p.short ?? p.name : p.name, sub: mini ? '' : p.sub })), px = blockPx(g, bw, rows), r = mini ? 9 : 11;
  const badge = ([bx, by]: Pt, text: string) => {
    g.font = font(12, '700'); const half = Math.max(r, g.measureText(text).width / 2 + 5);
    bx += half - r; by = Math.max(by, r + 1); g.fillStyle = NUMBER; g.beginPath(); g.roundRect(bx - half, by - r, 2 * half, 2 * r, r); g.fill();
    g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, bx, by + 0.5);
  };
  PARTS.forEach((p, i) => { block(g, at(i), bw, bh, rows[i].name, rows[i].sub, p.c, lit.includes(p.key), px); badge([at(i)[0] - bw / 2, at(i)[1] - bh / 2 - 4], p.section); });
  if (loop) badge([x - r, at(3)[1] - bh * 0.25 - r - 6], '8');
}
