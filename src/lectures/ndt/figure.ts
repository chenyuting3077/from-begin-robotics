/** The 2D figures of the NDT sections of lecture 15: the loop NDT runs for each scan, and how hard a point pulls against its distance from a voxel's mean. */
import { axes, canvas, font, path } from '../../lib/canvas';
import { FAINT, GAUSS, NUMBER, ON_NUMBER, PCL_PULL, POSE, PULL, SOURCE, UNUSED, VOXEL } from './colors';
import { arrow, block, blockPx, small, type Pt } from '../../lib/draw';
import { label } from '../../lib/figure';
import { OUTLIER, gauss } from './ndt';

const { exp, sqrt } = Math;
interface Part { name: string; sub: string; c: string; at: Pt }
/** The blocks of one scan, in the order they run; Gao's two parts are voxel construction and registration. */
export const PARTS: Part[] = [
  { name: 'Voxel construction', sub: 'a Gaussian in each voxel', c: GAUSS, at: [0.16, 0.17] },
  { name: 'Initial pose', sub: 'where the scan starts', c: SOURCE, at: [0.16, 0.5] },
  { name: 'Residuals', sub: 'each point to its 7 voxels', c: VOXEL, at: [0.52, 0.5] },
  { name: 'Gauss-Newton update', sub: 'one step for all points', c: VOXEL, at: [0.52, 0.8] },
  { name: 'Pose', sub: 'the odometry', c: POSE, at: [0.84, 0.8] },
];

/** The section that explains each block, as its green number. */
export const SECTION = [1, 2, 2, 3, 3];
/** The loop with the blocks in `active` lit; `mini` keeps only the blocks, their names and the arrows. */
export function drawLoop(id: string, active: number[], mini = false) {
  const { g, w, h } = canvas(id), bw = w * 0.24, bh = h * (mini ? 0.2 : 0.15), at = (i: number): Pt => [PARTS[i].at[0] * w, PARTS[i].at[1] * h], grey = FAINT, note = mini ? () => {} : small;
  const edge = (i: number, side: 'l' | 'r' | 't' | 'b', dx = 0): Pt => { const [x, y] = at(i); return side === 'l' ? [x - bw / 2, y] : side === 'r' ? [x + bw / 2, y] : side === 't' ? [x + dx, y - bh / 2] : [x + dx, y + bh / 2]; };
  if (!mini) { arrow(g, [[at(0)[0], h * 0.01], edge(0, 't')], grey); small(g, 'map', [at(0)[0] + 8, h * 0.035], UNUSED, 'left'); }
  arrow(g, [edge(0, 'r'), [at(2)[0], at(0)[1]], edge(2, 't')], grey); note(g, 'mean and covariance of each voxel', [edge(0, 'r')[0] + 8, at(0)[1] - 11], UNUSED, 'left');
  arrow(g, [edge(1, 'r'), edge(2, 'l')], grey); note(g, 'scan', [(edge(1, 'r')[0] + edge(2, 'l')[0] - 14) / 2, at(1)[1] + 13], UNUSED);
  const side = w * 0.09;
  arrow(g, [edge(2, 'b', -side), edge(3, 't', -side)], grey); arrow(g, [edge(3, 't', side), edge(2, 'b', side)], grey);
  note(g, 'again until', [at(2)[0], (at(2)[1] + at(3)[1]) / 2 - 7], UNUSED); note(g, 'step < 0.01', [at(2)[0], (at(2)[1] + at(3)[1]) / 2 + 8], UNUSED);
  arrow(g, [edge(3, 'r'), edge(4, 'l')], grey);
  arrow(g, [edge(4, 'b'), [at(4)[0], h * 0.97], [at(1)[0], h * 0.97], edge(1, 'b')], grey, 2, [6, 5]);
  note(g, 'the next initial pose is predicted from the last two poses', [at(1)[0] + 8, h * 0.97 - 11], UNUSED, 'left');
  if (!mini) {
    g.setLineDash([4, 4]); g.strokeStyle = FAINT; g.lineWidth = 1.5;
    g.strokeRect(at(2)[0] - bw / 2 - 14, at(2)[1] - bh / 2 - 22, bw + 28, at(3)[1] - at(2)[1] + bh + 34); g.setLineDash([]);
    small(g, 'registration', [at(2)[0] + 6, at(2)[1] - bh / 2 - 31], UNUSED, 'left');
  }
  const rows = PARTS.map(p => ({ name: p.name, sub: mini ? '' : p.sub })), px = blockPx(g, bw, rows);
  const r = mini ? 9 : 11, badge = ([x, y]: Pt, n: number) => { y = Math.max(y, r + 1); g.fillStyle = NUMBER; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.font = font(12, '700'); g.fillStyle = ON_NUMBER; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x, y + 0.5); };
  PARTS.forEach((p, i) => { block(g, at(i), bw, bh, rows[i].name, rows[i].sub, p.c, active.includes(i), px); badge([at(i)[0] - bw / 2, at(i)[1] - bh / 2 - 4], SECTION[i]); });
}

/** How hard one point pulls, against its distance from a voxel's mean in standard deviations: Gao's eᵀΣ⁻¹e until it is rejected at 20, and PCL's score; each scaled so its largest is 1. */
export function drawPull(id: string) {
  const { g, w, h } = canvas(id), box = { l: 56, r: w - 20, t: 54, b: h - 44 }, { d2 } = gauss(), R = 7, cut = sqrt(OUTLIER);
  const X = (r: number) => box.l + (r / R) * (box.r - box.l), Y = (v: number) => box.b - v * (box.b - box.t);
  axes(g, box, [0, 1, 2, 3, 4, 5, 6, 7].map(r => [X(r), r]), [[Y(0), 0], [Y(0.5), 0.5], [Y(1), 1]]);
  const pcl = (r: number) => r * exp((-d2 * r * r) / 2), top = pcl(1 / sqrt(d2)), rs = Array.from({ length: 141 }, (_, i) => (i * R) / 140);
  path(g, { color: PULL }, [...rs.filter(r => r < cut).map(r => [X(r), Y(r / cut)] as [number, number]), [X(cut), Y(1)], [X(cut), Y(0)], [X(R), Y(0)]], 3);
  path(g, { color: PCL_PULL }, rs.map(r => [X(r), Y(pcl(r) / top)]), 3);
  label(g, 'Gao’s pull, rejected past √20 ≈ 4.5', [X(cut) - 6, Y(1) - 14], PULL, 'right');
  label(g, 'PCL’s pull', [X(5.1), Y(0.15)], PCL_PULL, 'left');
  label(g, 'how hard the point pulls (largest = 1)', [box.l, 22], UNUSED, 'left');
  label(g, 'distance from μ in standard deviations, √(eᵀΣ⁻¹e)', [(box.l + box.r) / 2, h - 12], UNUSED, 'center', w - 20);
}
