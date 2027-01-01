/** One colour per role, the same in every figure of the nvblox lecture. */
import { GREEN, GREY, WHITE } from '../../lib/colors';
// the hues RViz gives the ESDF slice of nvblox and a costmap, less saturated, but for the grey obstacles (magenta there)
export const FREE = '#5b8fe0', SURFACE = WHITE, SOLID = '#cdd2d8', BEHIND = '#5d646c', OUTSIDE = '#43484e', REAL = '#d873b8', ROBOT = GREEN, QUIET = GREY, UNSEEN = '#2b2e32', EMPTY = '#101418', TOUCH = '#5fc4cf', DEAR = '#e2726e', CHEAP = '#39549c';
// without the cyan and the blue of a rainbow: here cyan means that the robot would touch something, and blue is the TSDF in front of a surface
const RAINBOW = ['#e2726e', '#e9b872', '#8fcf8a', '#8a7be0'];
export const NEAR = RAINBOW[0], FAR = RAINBOW[3];
/** A colour between two hex colours. */
export const mix = (a: string, b: string, k: number) => {
  const p = (c: string, i: number) => parseInt((c.length === 4 ? c.replace(/\w/g, '$&$&') : c).slice(1 + 2 * i, 3 + 2 * i), 16), f = Math.max(0, Math.min(1, k));
  return `#${[0, 1, 2].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * f).toString(16).padStart(2, '0')).join('')}`;
};
/** A TSDF value: white at the surface, FREE in front of it, BEHIND behind it; `trunc` is where the colour is full. */
export const tsdfColor = (d: number, trunc: number) => (Number.isNaN(d) ? UNSEEN : mix(SURFACE, d > 0 ? FREE : BEHIND, Math.abs(d) / trunc));
/** A distance to the nearest obstacle, from NEAR to FAR at 1 m. */
export const distanceColor = (d: number) => { const u = Math.min(0.9999, d) * 3, i = Math.floor(u); return Number.isNaN(d) ? UNSEEN : d === 0 ? SOLID : mix(RAINBOW[i], RAINBOW[i + 1], u - i); };
