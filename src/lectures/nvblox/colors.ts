/** One colour per role, the same in every figure of the nvblox lecture. */
import { BLUE, GREEN, GREY, ORANGE, WHITE, YELLOW } from '../../lib/colors';
export const FREE = BLUE, SURFACE = WHITE, BEHIND = ORANGE, OBSTACLE = YELLOW, ROBOT = GREEN, QUIET = GREY, UNSEEN = '#2b2e32', EMPTY = '#101418';
/** A colour between two hex colours. */
export const mix = (a: string, b: string, k: number) => {
  const p = (c: string, i: number) => parseInt((c.length === 4 ? c.replace(/\w/g, '$&$&') : c).slice(1 + 2 * i, 3 + 2 * i), 16), f = Math.max(0, Math.min(1, k));
  return `#${[0, 1, 2].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * f).toString(16).padStart(2, '0')).join('')}`;
};
/** A TSDF value: white at the surface, blue in front of it, orange behind it; `trunc` is where the colour is full. */
export const tsdfColor = (d: number, trunc: number) => (Number.isNaN(d) ? UNSEEN : mix(SURFACE, d > 0 ? FREE : BEHIND, Math.abs(d) / trunc));
