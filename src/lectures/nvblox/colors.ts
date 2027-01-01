/** One colour per role, the same in every figure of the nvblox lecture. */
import { GREEN, GREY, WHITE } from '../../lib/colors';
export const FREE = '#6db5d6', SURFACE = WHITE, SOLID = '#b7a1ec', ROBOT = GREEN, QUIET = GREY, UNSEEN = '#2b2e32', EMPTY = '#101418', TOUCH = '#7b68b3', DEAR = '#4c4680', CHEAP = '#262842';
/** A colour between two hex colours. */
export const mix = (a: string, b: string, k: number) => {
  const p = (c: string, i: number) => parseInt((c.length === 4 ? c.replace(/\w/g, '$&$&') : c).slice(1 + 2 * i, 3 + 2 * i), 16), f = Math.max(0, Math.min(1, k));
  return `#${[0, 1, 2].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * f).toString(16).padStart(2, '0')).join('')}`;
};
/** A TSDF value: white at the surface, FREE in front of it, SOLID behind it, the side that becomes an obstacle; `trunc` is where the colour is full. */
export const tsdfColor = (d: number, trunc: number) => (Number.isNaN(d) ? UNSEEN : mix(SURFACE, d > 0 ? FREE : SOLID, Math.abs(d) / trunc));
