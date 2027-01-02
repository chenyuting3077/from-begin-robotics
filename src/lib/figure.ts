/** Labels, arrows and measures for figures on a canvas. */
import { disc, font, segment } from './canvas';
import { GREY } from './colors';
import { t } from './i18n';
import { $ } from './dom';
import type { Point } from './svg';

type Ctx = CanvasRenderingContext2D;

type Box = { text: string; x0: number; y0: number; x1: number; y1: number };
/** Set by scripts/check-lecture.mjs: each canvas keeps the labels of the last frame it drew, in CSS pixels, so the check can find overlaps. */
const drawn = (globalThis as { __labels?: Map<HTMLCanvasElement, { frame: number; boxes: Box[] }> }).__labels;
let frame = 0;
if (drawn) { const tick = () => { frame++; requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
function record(g: Ctx, text: string, left: number, top: number, w: number, h: number) {
  if (!drawn || !(g.canvas instanceof HTMLCanvasElement)) return;
  const c = g.canvas, m = g.getTransform(), s = c.width / (c.clientWidth || c.width);
  const at = (x: number, y: number) => [(m.a * x + m.c * y + m.e) / s, (m.b * x + m.d * y + m.f) / s];
  const [x0, y0] = at(left, top), [x1, y1] = at(left + w, top + h);
  const mine = drawn.get(c);
  if (!mine || mine.frame !== frame) drawn.set(c, { frame, boxes: [] });
  drawn.get(c)!.boxes.push({ text, x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1) });
}

/** `max` is the widest the text may be; past it the font shrinks, down to 9 px. */
export const label = (g: Ctx, en: string, [x, y]: Point, color: string, align: CanvasTextAlign = 'center', max = Infinity) => {
  const text = t(en);
  let px = 14; g.font = font(px, '700');
  while (px > 9 && g.measureText(text).width > max) g.font = font(--px, '700');
  g.textAlign = align; g.textBaseline = 'middle';
  g.lineWidth = 4; g.strokeStyle = '#111'; g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
  const w = g.measureText(text).width;
  record(g, text, align === 'center' ? x - w / 2 : align === 'right' || align === 'end' ? x - w : x, y - px / 2, w, px);
};
const HINT = '↻ drag to turn', keyText = ([mark, text]: string[]) => `${mark} ${text}`;
/** The rows of 20 px that the keys under a 3D scene need: one more than the keys when the last key would run into the drag hint. */
export function keyRows(g: Ctx, keys: string[][], w: number) {
  if (!keys.length) return 0;
  g.font = font(14, '700');
  return keys.length + (g.measureText(t(keyText(keys[keys.length - 1]))).width + g.measureText(t(HINT)).width + 40 > w ? 1 : 0);
}
export function drawKeys(g: Ctx, keys: [mark: string, text: string, color: string][], rows: number, w: number, h: number) {
  keys.forEach((k, i) => label(g, keyText(k), [14, h - 14 - (rows - 1 - i) * 20], k[2], 'left'));
  label(g, HINT, [w - 14, h - 14], GREY, 'right');
}
export function inside(g: Ctx, text: string, [x, y]: Point, w: number, h: number): Point {
  g.font = font(14, '700');
  const half = g.measureText(t(text)).width / 2 + 2;
  return [Math.min(w - half, Math.max(half, x)), Math.min(h - 9, Math.max(9, y))];
}
export function spread(g: Ctx, tags: { text: string; at: Point }[]) {
  g.font = font(14, '700');
  const half = tags.map(({ text }) => g.measureText(t(text)).width / 2 + 3);
  tags.forEach((a, i) => tags.slice(0, i).forEach((b, k) => {
    const dy = a.at[1] - b.at[1];
    if (Math.abs(a.at[0] - b.at[0]) < half[i] + half[k] && Math.abs(dy) < 18) a.at[1] = b.at[1] + (dy < 0 ? -18 : 18);
  }));
}
/** Words followed by symbols of the equations, such as `c`, `p^B`, `v^W_x` or `q_1 + q_2`; `dots` marks the second derivative. */
export function named(g: Ctx, words: string, symbols: string, [x, y]: Point, color: string, dots = false) {
  const math = (size: number) => `italic 700 ${size}px KaTeX_Math, serif`, runs: [font: string, text: string, down: number][] = words ? [[font(14, '700'), `${words} `, 0]] : [];
  const stacked = new Set<number>(), scriptFont = (s: string) => (/\d/.test(s) ? font(13, '700') : math(14));
  for (const [whole, main, mark, script, mark2, script2] of symbols.matchAll(/[ +]+|([^ +_^])(?:([_^])([A-Za-z0-9]+))?(?:([_^])([A-Za-z0-9]+))?/g)) {
    if (!main) { runs.push([font(16, '700'), whole, 0]); continue; }
    runs.push([math(20), main, -1]);
    if (script) runs.push([scriptFont(script), script, mark === '^' ? -9 : 6]);
    // a superscript and a subscript stand one above the other
    if (script2) { stacked.add(runs.length); runs.push([scriptFont(script2), script2, mark2 === '^' ? -9 : 6]); }
  }
  const widths = runs.map(([f, t]) => { g.font = f; return g.measureText(t).width; });
  stacked.forEach(i => { const wide = Math.max(widths[i - 1], widths[i]); widths[i - 1] = 0; widths[i] = wide; });
  let at = x - widths.reduce((sum, w) => sum + w, 0) / 2;
  record(g, `${words} ${symbols.replace(/[_^]/g, '')}`.trim(), at, y - 12, widths.reduce((sum, w) => sum + w, 0), 22);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#111'; g.fillStyle = color;
  runs.forEach(([f, t, down], i) => {
    g.font = f; g.strokeText(t, at, y + down); g.fillText(t, at, y + down);
    if (dots && i === runs.length - 1) [0.4, 0.95].forEach(part => disc(g, [at + widths[i] * part, y - 9], 1.6));
    at += widths[i];
  });
}
/** A thin line with end marks that measures a length. */
export function measure(g: Ctx, a: Point, b: Point) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [(-5 * (b[1] - a[1])) / d, (5 * (b[0] - a[0])) / d];
  g.strokeStyle = GREY; g.lineWidth = 1.5; segment(g, a, b);
  [a, b].forEach(e => segment(g, [e[0] - n[0], e[1] - n[1]], [e[0] + n[0], e[1] + n[1]]));
}
export function arrow(g: Ctx, from: Point, to: Point, color: string) {
  const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy);
  if (d < 4) return;
  const u = [dx / d, dy / d], head = Math.min(13, d), b: Point = [to[0] - u[0] * head, to[1] - u[1] * head], w = head * 0.45;
  g.strokeStyle = g.fillStyle = color; g.lineWidth = 4; segment(g, from, b);
  g.beginPath(); g.moveTo(...to); g.lineTo(b[0] - u[1] * w, b[1] + u[0] * w); g.lineTo(b[0] + u[1] * w, b[1] - u[0] * w); g.fill();
}
export const press = (on: string, off: string) => { $(on).setAttribute('aria-pressed', 'true'); $(off).setAttribute('aria-pressed', 'false'); };
