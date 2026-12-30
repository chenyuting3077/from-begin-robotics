/** The flowchart of 2D mapping in lecture 14, whole or small, with the blocks a section explains lit. Usage: drawFlow('flowFig', [1]). */
import { canvas, font } from '../../lib/canvas';
import { arrow, block, blockPx, small, type Pt } from '../../lib/draw';
import { FAINT, NUMBER, OCCUPIED, POSE, PULL, SOURCE, SUBMAP, UNUSED } from './colors';

interface Part { name: string; short?: string; sub: string; c: string; at: Pt; section: string }
/** The blocks, in the order a scan meets them; `section` is the green number of the section that explains each. */
export const PARTS: Part[] = [
  { name: 'Scan', sub: 'one turn of the beam', c: SOURCE, at: [0.15, 0.13], section: '1' },
  { name: 'Scan matching', sub: 'Gauss-Newton on the pose', c: PULL, at: [0.5, 0.13], section: '4–6' },
  { name: 'Occupancy grid update', short: 'Grid update', sub: 'hits and misses', c: OCCUPIED, at: [0.85, 0.13], section: '7' },
  { name: 'Submap', sub: 'a run of scans', c: SUBMAP, at: [0.85, 0.5], section: '8' },
  { name: 'Loop closure', sub: 'back at an old submap', c: SUBMAP, at: [0.85, 0.86], section: '9' },
  { name: 'Pose graph', sub: 'moves the submaps', c: POSE, at: [0.4, 0.86], section: '10' },
];

/** The flowchart with the blocks in `active` lit; `mini` keeps the blocks and arrows only. */
export function drawFlow(id: string, active: number[], mini = false) {
  const { g, w, h } = canvas(id), bw = w * (mini ? 0.25 : 0.27), bh = h * (mini ? 0.24 : 0.16), at = (i: number): Pt => [PARTS[i].at[0] * w, PARTS[i].at[1] * h];
  const L = (i: number, dy = 0): Pt => [at(i)[0] - bw / 2, at(i)[1] + dy], R = (i: number): Pt => [at(i)[0] + bw / 2, at(i)[1]];
  const T = (i: number, dx = 0): Pt => [at(i)[0] + dx, at(i)[1] - bh / 2], B = (i: number, dx = 0): Pt => [at(i)[0] + dx, at(i)[1] + bh / 2];
  const note = mini ? () => {} : (text: string, p: Pt, align: CanvasTextAlign = 'center') => small(g, text, p, UNUSED, align);
  arrow(g, [R(0), L(1)], FAINT);
  arrow(g, [R(1), L(2)], FAINT); note('pose', [(R(1)[0] + L(2)[0]) / 2, at(1)[1] - 11]);
  arrow(g, [B(2), T(3)], FAINT); note('insert the scan', [at(2)[0] - 8, (B(2)[1] + T(3)[1]) / 2], 'right');
  const up = at(3)[1] - bh * 0.25, mid = at(1)[0] + bw * 0.2, low = at(3)[1] + bh * 0.25, back = at(5)[0] + bw * 0.2;
  arrow(g, [L(3, -bh * 0.25), [mid, up], B(1, bw * 0.2)], FAINT, 2, [6, 5]); note('the submap, to match against', [mid - 8, up - 12], 'right');
  arrow(g, [B(3), T(4)], FAINT); note('finished submaps', [at(3)[0] - 8, (B(3)[1] + T(4)[1]) / 2], 'right');
  arrow(g, [L(4), R(5)], FAINT); note('where the newest submap is', [(L(4)[0] + R(5)[0]) / 2, at(4)[1] + bh / 2 + 14]);
  arrow(g, [T(5, bw * 0.2), [back, low], L(3, bh * 0.25)], FAINT); note('new submap poses', [back - 8, (T(5)[1] + low) / 2], 'right');
  const rows = PARTS.map(p => ({ name: mini ? p.short ?? p.name : p.name, sub: mini ? '' : p.sub })), px = blockPx(g, bw, rows), r = mini ? 9 : 11;
  const badge = ([x, y]: Pt, text: string) => {
    g.font = font(12, '700'); const half = Math.max(r, g.measureText(text).width / 2 + 5);
    x -= half - r; y = Math.max(y, r + 1); g.fillStyle = NUMBER; g.beginPath(); g.roundRect(x - half, y - r, 2 * half, 2 * r, r); g.fill();
    g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 0.5);
  };
  PARTS.forEach((p, i) => { block(g, at(i), bw, bh, rows[i].name, rows[i].sub, p.c, active.includes(i), px); badge([at(i)[0] - bw / 2, at(i)[1] - bh / 2 - 4], p.section); });
}
