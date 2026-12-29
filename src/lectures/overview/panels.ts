/** The figures of the 3DGS overview, one per section. */
import { canvas, disc, font, path, segment } from '../../lib/canvas';
import { GREEN, GREY, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { DRAWN, PHOTO, SH_NEG, SH_POS } from './colors';
import { basis, count, error as shError, evaluate, project, target } from './sh';
import { shape } from './splat2d';

type Ctx = CanvasRenderingContext2D;
const { exp, sqrt, cos, sin, hypot, PI, max, min } = Math;
const DEGREE = PI / 180;

/** Section 4, colour in 3D: the 16 spherical harmonics, and the colour wanted next to their sum. A click on a pattern leaves it out. */
/** Section 5, the colour: the 16 spherical harmonics of bands 0 to 3, and the colour their weighted sum gives over the sphere of directions. */
const TILT = 20 * DEGREE;
/** Paints a ball of radius `r` whose point (x, y, z), y up and tilted toward the reader, has `color`; `shade` lights it from the upper left. */
const ball = (g: Ctx, cx: number, cy: number, r: number, color: (x: number, y: number, z: number) => number[], shade = 0) => {
  const n = Math.ceil(2 * r * (devicePixelRatio || 1)), img = g.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const vx = ((i + 0.5) / n) * 2 - 1, vy = 1 - ((j + 0.5) / n) * 2, d = hypot(vx, vy), at = 4 * (j * n + i);
    if (d > 1 + 2 / n) continue;
    // From the view to the world: tilt the ball towards the reader.
    const vz = sqrt(max(0, 1 - d * d)), ty = vy * cos(TILT) - vz * sin(TILT), tz = vy * sin(TILT) + vz * cos(TILT);
    const c = color(vx, ty, tz), lit = 1 - shade + shade * max(0, -0.4 * vx + 0.5 * vy + 0.77 * vz);
    for (let ch = 0; ch < 3; ch++) img.data[at + ch] = 255 * min(1, max(0, c[ch] * lit));
    img.data[at + 3] = 255 * min(1, max(0, (1 - d) * n / 2 + 0.5));
  }
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = n; tmp.getContext('2d')!.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(tmp, cx - r, cy - r, 2 * r, 2 * r);
};

export function basisFigure() {
  const k = project(), off = new Array(16).fill(false), hits: [number, number, number][] = [];
  // Largest size of each pattern on the sphere, to paint them all at the same strength.
  const peak = new Array(16).fill(0);
  for (let i = 0; i < 40; i++) for (let j = 0; j < 80; j++) {
    const th = ((i + 0.5) / 40) * PI, ph = ((j + 0.5) / 80) * 2 * PI, b = basis(sin(th) * cos(ph), cos(th), sin(th) * sin(ph));
    b.forEach((v, n) => (peak[n] = max(peak[n], Math.abs(v))));
  }
  const ZERO = [0.13, 0.13, 0.14], POS = [0.9, 0.48, 0.69], NEG = [0.24, 0.75, 0.72]; // SH_POS, SH_NEG of ./colors in 0..1
  const pattern = (n: number, on: boolean) => (x: number, y: number, z: number) => {
    const v = basis(x, y, z)[n] / peak[n], t = Math.abs(v) ** 0.8, c = ZERO.map((z0, ch) => z0 + ((v > 0 ? POS : NEG)[ch] - z0) * t);
    return on ? c : Array(3).fill(0.26 + 0.22 * Math.sign(v) * t);
  };
  const fig = $<HTMLCanvasElement>('basisFig'), page = document.createElement('canvas');
  let drawn = '';
  fig.style.cursor = 'pointer';
  fig.onclick = e => {
    const hit = hits.find(([x, y, r]) => Math.hypot(e.offsetX - x, e.offsetY - y) < r);
    if (hit) { off[hits.indexOf(hit)] = !off[hits.indexOf(hit)]; drawn = ''; }
  };
  return () => {
    const degree = +input('shBand').value, { g, w, h } = canvas('basisFig');
    const key = [w, h, degree, off.join()].join();
    if (key !== drawn) {
      drawn = key;
      const s = devicePixelRatio || 1; page.width = w * s; page.height = h * s;
      const p = page.getContext('2d')!; p.setTransform(s, 0, 0, s, 0, 0);
      const left = 62, row = min((h * 0.5) / 4, (w - left - 10) / 7), rs = row * 0.42, mid = left + (w - left) / 2;
      hits.length = 0;
      for (let l = 0; l < 4; l++) for (let m = 0; m <= 2 * l; m++) {
        const n = l * l + m, x = mid + (m - l) * row, y = 8 + row * (l + 0.5);
        hits.push([x, y, rs]);
        ball(p, x, y, rs, pattern(n, n < count(degree) && !off[n]), 0.35);
      }
      p.font = font(13); p.fillStyle = GREY; p.textAlign = 'left'; p.textBaseline = 'middle';
      for (let l = 0; l < 4; l++) p.fillText(t(`band ${l}`), 8, 8 + row * (l + 0.5));
      const top = 8 + 4 * row + 46, rb = min(0.2 * w, (h - top - 14) / 2), cy = top + rb;
      ball(p, w / 4 + 6, cy, rb, target);
      ball(p, (3 * w) / 4 - 6, cy, rb, (a, b, c) => evaluate(k, degree, a, b, c, off));
      p.font = font(28); p.fillStyle = GREY; p.textAlign = 'center'; p.fillText('≈', w / 2, cy);
      label(p, 'pink: positive', [mid - 8, 8 + 4 * row + 12], SH_POS, 'right'); label(p, 'teal: negative', [mid + 8, 8 + 4 * row + 12], SH_NEG, 'left');
      label(p, 'The target colour', [w / 4 + 6, top - 12], PHOTO); label(p, 'The sum of the patterns in colour', [(3 * w) / 4 - 6, top - 12], DRAWN);
      const used = Array.from({ length: count(degree) }, (_, i) => i).filter(i => !off[i]).length;
      $('basisNow').textContent = t(`${used} of 16 patterns in the sum. Mean difference from the target colour: ${(shError(k, degree, off) * 100).toFixed(1)}% of full brightness.`);
    }
    g.drawImage(page, 0, 0, w, h);
    $('shBandv').textContent = String(degree);
  };
}

/** Section 5: a Gaussian in front of a camera, and its footprint on the screen next to the splat that Σ′ = J W Σ Wᵀ Jᵀ gives. */
export function projectionFigure() {
  const F = 1, HALF = 0.75, DEPTH = 3.5, S1 = 0.9, S2 = 0.22;
  return () => {
    const x0 = +input('side').value, theta = 90 * DEGREE, { g, w, h } = canvas('projFig');
    const p = new Float64Array([x0, DEPTH, Math.log(S1), Math.log(S2), theta, 0, 0, 0, 0]), f = shape(p);
    const density = (x: number, z: number) => { const dx = x - x0, dz = z - DEPTH; return exp(-0.5 * (f.A * dx * dx + 2 * f.B * dx * dz + f.C * dz * dz)); };
    // The world, seen from above: the camera at the bottom looks up.
    const top = h * 0.6, s = min(w / 7, (top - 20) / 5.6), X = (x: number) => w / 2 + x * s, Z = (z: number) => top - 10 - z * s;
    for (let j = 0; j < 60; j++) for (let i = 0; i < 80; i++) {
      const x = -3.5 + (i + 0.5) * (7 / 80), z = 0.3 + (j + 0.5) * (5.4 / 60), G = density(x, z);
      if (G < 0.02) continue;
      g.fillStyle = `rgba(118,185,0,${G})`; g.fillRect(X(x - 7 / 160), Z(z + 5.4 / 120), (7 / 80) * s + 1, (5.4 / 60) * s + 1);
    }
    g.strokeStyle = 'rgba(163,163,163,.5)'; g.lineWidth = 1;
    [-HALF, HALF].forEach(u => segment(g, [X(0), Z(0)], [X(u * 5.5), Z(5.5)]));
    g.strokeStyle = WHITE; g.lineWidth = 3; segment(g, [X(-HALF), Z(F)], [X(HALF), Z(F)]);
    label(g, 'screen', [X(HALF) + 34, Z(F)], WHITE); g.fillStyle = WHITE; disc(g, [X(0), Z(0)], 5); label(g, 'Camera', [X(0), Z(0) + 16], WHITE);
    // The screen, enlarged: the true footprint along every ray, and the splat of Σ′.
    const u0 = (F * x0) / DEPTH, J = [F / DEPTH, (-F * x0) / DEPTH ** 2], cov = [S1 * S1 * cos(theta) ** 2 + S2 * S2 * sin(theta) ** 2, (S1 * S1 - S2 * S2) * cos(theta) * sin(theta), S1 * S1 * sin(theta) ** 2 + S2 * S2 * cos(theta) ** 2];
    const sigma = sqrt(J[0] * J[0] * cov[0] + 2 * J[0] * J[1] * cov[1] + J[1] * J[1] * cov[2]);
    const us = Array.from({ length: 241 }, (_, i) => -HALF + (i / 240) * 2 * HALF);
    const truth = us.map(u => { let sum = 0; const d = hypot(u, F); for (let t = 0.5; t < 8; t += 0.02) sum += density((t * u) / d, (t * F) / d); return sum; });
    const peak = max(...truth), U = (u: number) => w / 2 + (u / HALF) * (w / 2 - 30), B = h - 26, V = (v: number) => B - v * (h - top - 50);
    g.strokeStyle = '#262626'; g.lineWidth = 1; segment(g, [U(-HALF), B], [U(HALF), B]);
    path(g, { color: GREEN }, us.map((u, i) => [U(u), V(truth[i] / peak)]), 3);
    path(g, { color: WHITE, implicit: true }, us.map(u => [U(u), V(exp(-0.5 * ((u - u0) / sigma) ** 2))]), 2);
    $('sidev').textContent = x0.toFixed(1);
  };
}

/** Section 5, the colour by direction: base colour 0.5 plus −0.3 times the pattern z, as balls, with the Camera moved round the result from above to below. */
export function shExampleFigure() {
  const BASE = 0.5, K = -0.3, POS = [0.9, 0.48, 0.69], NEG = [0.24, 0.75, 0.72], ZERO = [0.13, 0.13, 0.14];
  // A point of a ball is where the Camera stands; d points from there to the Gaussian, so z of d is minus the height.
  const sign = (v: number) => ZERO.map((z0, ch) => z0 + ((v > 0 ? POS : NEG)[ch] - z0) * Math.abs(v) ** 0.8);
  const grey = (v: number) => [v, v, v];
  const page = document.createElement('canvas');
  let drawn = '';
  const text = (g: Ctx, words: string, x: number, y: number, color: string) => {
    g.font = font(16, '700'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(words, x, y);
  };
  return () => {
    const deg = +input('shCam').value, th = deg * DEGREE, { g, w, h } = canvas('shExFig');
    const up = cos(th), z = -up, c = BASE + K * z, r = min(h * 0.17, w * 0.09), R = min(h * 0.22, w * 0.14), cy = h * 0.48;
    const xs = [w * 0.1, w * 0.36, w * 0.76];
    const key = [w, h].join();
    if (key !== drawn) {
      drawn = key;
      const s = devicePixelRatio || 1; page.width = w * s; page.height = h * s;
      const p = page.getContext('2d')!; p.setTransform(s, 0, 0, s, 0, 0);
      ball(p, xs[0], cy, r, () => sign(1), 0.35);
      ball(p, xs[1], cy, r, (_x, y) => sign(-y), 0.35);
      ball(p, xs[2], cy, R, (_x, y) => grey(BASE - K * y), 0.35);
      text(p, '× 0.5', xs[0], cy + r + 22, PHOTO);
      text(p, '× (−0.3)', xs[1], cy + r + 22, PHOTO);
      text(p, '+', (xs[0] + xs[1]) / 2 + 6, cy, GREY);
      text(p, '=', (xs[1] + xs[2] - R + r) / 2, cy, GREY);
      label(p, 'base colour', [xs[0], 18], WHITE, 'center', xs[1] - xs[0] - 8);
      label(p, 'pattern z', [xs[1], 18], WHITE, 'center', xs[2] - R - xs[1]);
      label(p, 'colour from each side', [xs[2], 18], WHITE, 'center', w - xs[2] + R);
    }
    g.drawImage(page, 0, 0, w, h);
    // Where the Camera is, on each ball: the ball is tilted toward the reader, so heights shrink by cos(TILT).
    const at = (x: number, rr: number): [number, number] => [x + rr * sin(th), cy - rr * up * cos(TILT)];
    [[xs[0], r], [xs[1], r], [xs[2], R]].forEach(([x, rr]) => { g.fillStyle = DRAWN; g.strokeStyle = '#111'; g.lineWidth = 2; disc(g, at(x, rr), 5, true); });
    const cam: [number, number] = [xs[2] + (R + 22) * sin(th), cy - (R + 22) * up * cos(TILT)];
    g.save(); g.translate(...cam); g.rotate(Math.atan2(cy - cam[1], xs[2] - cam[0]));
    g.fillStyle = DRAWN; g.fillRect(-12, -8, 16, 16); g.beginPath(); g.moveTo(4, -5); g.lineTo(12, -9); g.lineTo(12, 9); g.lineTo(4, 5); g.fill(); g.restore();
    const two = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : v < 0 ? `−${(-v).toFixed(2)}` : v.toFixed(2));
    text(g, `z = ${two(z)}`, xs[1], h - 22, DRAWN);
    text(g, `c = ${two(c)}`, xs[2] - 20, h - 22, DRAWN);
    // The colour the Camera sees now, as a swatch beside its value.
    const v = Math.round(255 * c);
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(xs[2] + 34, h - 36, 28, 28); g.strokeStyle = WHITE; g.lineWidth = 1; g.strokeRect(xs[2] + 34, h - 36, 28, 28);
    $('shCamv').textContent = `${deg}°`;
  };
}
