import { canvas, path, segment } from '../../lib/canvas';
import { GREEN, GREY, WHITE } from '../../lib/colors';
import { t } from '../../lib/i18n';
import type { Point } from '../../lib/svg';

export const WINDOW = 5;
export interface Mark { at: number; name: string; target?: boolean; value?: string }

/** A value over the last seconds between `lo` and `hi`, with dashed lines at `marks`. `history` holds time and value. */
export function drawHistory(id: string, history: Point[], time: number, [lo, hi]: [number, number], marks: Mark[]) {
  const { g, w, h } = canvas(id), from = Math.max(0, time - WINDOW);
  const X = (t: number) => ((t - from) / WINDOW) * w, Y = (v: number) => 6 + ((hi - v) / (hi - lo)) * (h - 12);
  g.font = '13px Archivo, system-ui';
  g.textAlign = 'right';
  g.lineWidth = 1;
  g.setLineDash([5, 5]);
  for (const { at, name, target, value = '' } of marks) {
    g.strokeStyle = g.fillStyle = target ? GREEN : GREY;
    segment(g, [0, Y(at)], [w, Y(at)]);
    g.fillText(`${t(name)} ${value}`.trim(), w, Y(at) + (Y(at) < 20 ? 14 : -5));
  }
  g.setLineDash([]);
  const points = history.map(([t, v]): Point => [X(t), Y(Math.min(hi, Math.max(lo, v)))]);
  path(g, { color: WHITE }, points);
  const [x, y] = points[points.length - 1];
  g.fillStyle = WHITE;
  g.beginPath();
  g.arc(Math.min(x, w - 4), y, 4, 0, 7);
  g.fill();
}
