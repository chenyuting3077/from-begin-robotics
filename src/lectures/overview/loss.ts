/** Section 8 of the 3DGS overview: what each term of the loss catches, and how its gradient moves the Gaussians. Usage: termsFigure() and gradFigure() return the draw() of their panels. */
import { canvas, font } from '../../lib/canvas';
import { GREY, WHITE } from '../../lib/colors';
import { $ } from '../../lib/dom';
import { arrow } from '../../lib/draw';
import { label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { link } from '../../lib/link';
import { DRAWN, ERROR, GAUSS, GRAD, PHOTO } from './colors';
import { backward, Fit, gaussian, MX, MY, render, seeded, shape, sigmoid } from './splat2d';

const { min, max, sqrt, log, cos, PI, hypot } = Math;
type Ctx = CanvasRenderingContext2D;

/** The SSIM of each pixel, from 11 × 11 Gaussian windows of σ 1.5 as gsplat's fused_ssim, averaged over the three channels; the edges repeat the border pixel instead of fused_ssim's valid padding, which changes D-SSIM by about 0.01. */
export function ssimMap(a: Float32Array, b: Float32Array, w: number, h: number) {
  const k = Array.from({ length: 11 }, (_, i) => Math.exp(-((i - 5) ** 2) / 4.5)), ks = k.reduce((x, y) => x + y);
  const blur = (f: Float32Array) => {
    const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = 0; i < 11; i++) s += k[i] * f[y * w + min(w - 1, max(0, x + i - 5))]; t[y * w + x] = s / ks; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = 0; i < 11; i++) s += k[i] * t[min(h - 1, max(0, y + i - 5)) * w + x]; o[y * w + x] = s / ks; }
    return o;
  };
  const out = new Float32Array(w * h), C1 = 0.01 ** 2, C2 = 0.03 ** 2;
  for (let c = 0; c < 3; c++) {
    const x = new Float32Array(w * h), y = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) { x[i] = a[3 * i + c]; y[i] = b[3 * i + c]; }
    const mx = blur(x), my = blur(y), xx = blur(x.map(v => v * v)), yy = blur(y.map(v => v * v)), xy = blur(x.map((v, i) => v * y[i]));
    for (let i = 0; i < w * h; i++) {
      const vx = xx[i] - mx[i] ** 2, vy = yy[i] - my[i] ** 2, cxy = xy[i] - mx[i] * my[i];
      out[i] += ((2 * mx[i] * my[i] + C1) * (2 * cxy + C2)) / ((mx[i] ** 2 + my[i] ** 2 + C1) * (vx + vy + C2)) / 3;
    }
  }
  return out;
}

/** Error as light, black at 0 and white at 1: a uniform error in yellow read as a flat olive field, so only the labels and bars carry ERROR. */
function glow(q: number): [number, number, number] {
  const v = min(1, max(0, q)) ** (1 / 2.2);
  return [v, v, v];
}
/** Labels keep their size while the pictures scale with the width, so the height a figure needs is set after each draw. */
function need(id: string, w: number, h: number) {
  const ar = (w / h).toFixed(3), c = $(id);
  if (c.style.getPropertyValue('--ar') !== ar) c.style.setProperty('--ar', ar);
}
const LAMBDA = 0.2, CROP = { x: 150, y: 100, w: 240, h: 135 };
/** Both error maps share one scale, so that their brightness can be compared. */
const HEAT = 2.5, SSIM_PART = '#f8e2a6';
const KINDS = [
  { button: 'errBright', name: 'Brighter', now: 'Every pixel is offset by the same small amount, so L1 is large; edges and texture are preserved, so D-SSIM stays small.' },
  { button: 'errBlur', name: 'Blurred', now: 'Most pixels keep nearly their colour, so L1 stays small; edges and the joints of the bricks are lost, so D-SSIM is large.' },
  { button: 'errNoise', name: 'Noisy', now: 'Both terms register it, L1 in every pixel and D-SSIM as texture absent from the photo.' },
];

function spoil(a: Float32Array, w: number, h: number, kind: number) {
  const b = new Float32Array(a.length);
  if (kind === 0) { for (let i = 0; i < a.length; i++) b[i] = min(1, a[i] + 0.15); return b; }
  if (kind === 2) { const r = seeded(7); for (let i = 0; i < a.length; i++) b[i] = min(1, max(0, a[i] + 0.12 * sqrt(-2 * log(1 - r())) * cos(2 * PI * r()))); return b; }
  const k = [1, 4, 6, 4, 1].map(v => v / 16);
  const pass = (from: Float32Array, dx: number, dy: number) => {
    const to = new Float32Array(from.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let i = -2; i <= 2; i++) s += k[i + 2] * from[3 * (min(h - 1, max(0, y + i * dy)) * w + min(w - 1, max(0, x + i * dx))) + c];
      to[3 * (y * w + x) + c] = s;
    }
    return to;
  };
  return pass(pass(pass(pass(a, 1, 0), 0, 1), 1, 0), 0, 1);
}

function bitmap(w: number, h: number, rgb: (i: number) => [number, number, number]) {
  const im = new ImageData(w, h);
  for (let i = 0; i < w * h; i++) { const [r, g, b] = rgb(i); im.data.set([r * 255, g * 255, b * 255, 255], 4 * i); }
  return createImageBitmap(im);
}

/** Section 8a: a part of a photo against the same part with one kind of error, and what each term of the loss sees. */
export function termsFigure() {
  const { w, h } = CROP, done: ({ tiles: ImageBitmap[]; l1: number; dssim: number } | undefined)[] = [];
  let kind = 0, photo: Float32Array | undefined;
  const notes = KINDS.map(s => { const e = document.createElement('span'); e.textContent = t(s.now); return e; });
  $('lossNow').append(...notes);
  const pick = (k: number) => { kind = k; KINDS.forEach((s, i) => { $(s.button).setAttribute('aria-pressed', String(i === k)); notes[i].style.visibility = i === k ? '' : 'hidden'; }); };
  KINDS.forEach((s, i) => $(s.button).addEventListener('click', () => pick(i)));
  pick(0);
  const im = new Image();
  im.onload = () => {
    const c = new OffscreenCanvas(w, h).getContext('2d')!;
    c.drawImage(im, -CROP.x, -CROP.y);
    const d = c.getImageData(0, 0, w, h).data;
    photo = new Float32Array(3 * w * h);
    for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) photo[3 * i + k] = d[4 * i + k] / 255;
  };
  im.src = link('/3dgs/photos/0038.jpg');
  const measure = async (k: number) => {
    const a = photo!, b = spoil(a, w, h, k), s = ssimMap(a, b, w, h), e = new Float32Array(w * h);
    let l1 = 0, dssim = 0;
    for (let i = 0; i < w * h; i++) { e[i] = (Math.abs(a[3 * i] - b[3 * i]) + Math.abs(a[3 * i + 1] - b[3 * i + 1]) + Math.abs(a[3 * i + 2] - b[3 * i + 2])) / 3; l1 += e[i]; dssim += 1 - s[i]; }
    const heat = (v: number) => glow(v * HEAT);
    const tiles = await Promise.all([
      bitmap(w, h, i => [a[3 * i], a[3 * i + 1], a[3 * i + 2]]),
      bitmap(w, h, i => [b[3 * i], b[3 * i + 1], b[3 * i + 2]]),
      bitmap(w, h, i => heat(e[i])),
      bitmap(w, h, i => heat(1 - s[i])),
    ]);
    done[k] = { tiles, l1: l1 / (w * h), dssim: dssim / (w * h) };
  };
  let busy = false;
  return () => {
    const { g, w: W, h: H } = canvas('lossFig'), got = done[kind];
    if (!got) {
      if (photo && !busy) { busy = true; measure(kind).then(() => { busy = false; }); }
      label(g, 'Loading the photo…', [W / 2, H / 2], GREY);
      return;
    }
    const gap = 12, tw = (W - gap) / 2, th = tw * h / w, top = 22;
    const tiles: [string, string][] = [
      ['A part of the photo, C*', PHOTO],
      [`The Image, ${KINDS[kind].name.toLowerCase()}: C`, DRAWN],
      ['|C − C*|: the L1 term', ERROR],
      ['1 − SSIM: the D-SSIM term', ERROR],
    ];
    tiles.forEach(([title, color], k) => {
      const x = (k % 2) * (tw + gap), y = top + (k >> 1) * (th + 44);
      label(g, title, [x + tw / 2, y - 10], color, 'center', tw);
      g.imageSmoothingEnabled = k < 2;
      g.drawImage(got.tiles[k], x, y, tw, th);
      if (k > 1) label(g, `mean ${(k === 2 ? got.l1 : got.dssim).toFixed(3)}`, [x + tw / 2, y + th + 13], ERROR, 'center', tw);
    });
    label(g, `black: no error · white: ${(1 / HEAT).toFixed(1)} or more`, [W / 2, top + 2 * (th + 44) - 6], GREY, 'center', W);
    // The loss as a bar of its two parts, on a fixed scale for all three kinds of error.
    const by = top + 2 * (th + 44) + 16, full = 0.25, scale = (W - 140) / full, a = (1 - LAMBDA) * got.l1, b = LAMBDA * got.dssim;
    g.font = font(12, '700'); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = WHITE;
    g.fillText(t('L ='), 0, by + 9);
    g.fillStyle = ERROR; g.fillRect(40, by, a * scale, 18);
    g.fillStyle = SSIM_PART; g.fillRect(40 + a * scale, by, b * scale, 18);
    g.strokeStyle = GREY; g.strokeRect(40, by, full * scale, 18);
    g.fillStyle = WHITE; g.fillText((a + b).toFixed(3), 48 + full * scale, by + 9);
    label(g, `0.8 × L1 = ${a.toFixed(3)}`, [40, by + 34], ERROR, 'left', (W - 60) / 2);
    label(g, `0.2 × D-SSIM = ${b.toFixed(3)}`, [W / 2 + 10, by + 34], SSIM_PART, 'left', (W - 60) / 2);
    need('lossFig', W, by + 46);
  };
}

const N = 48, TARGETS: [number, number, number, number[], number][] = [[15, 17, 5, [0.9, 0.72, 0.3], 0], [33, 14, 4, [0.85, 0.32, 0.3], 0.6], [26, 34, 6, [0.85, 0.85, 0.8], -0.4]];
const STARTS: [number, number][] = [[21, 23], [27, 21], [19, 29]];

/** The photo of the toy: three coloured blobs on black. */
function toyPhoto() {
  const gs = TARGETS.map(([x, y, s, c, rot]) => { const g = gaussian(x, y, s, c, 0.97); g.p[3] = Math.log(s * 0.55); g.p[4] = rot; return g; });
  return render(gs, N, N);
}

/** Section 8b: three 2D Gaussians learning a toy photo; each one's arrow is the gradient that pushes its centre. */
export function gradFigure() {
  const target = toyPhoto();
  let fit = start(), running = false, clock = 0;
  function start() { return new Fit(target, N, N, STARTS.map(([x, y]) => gaussian(x, y, 3.5, [0.5, 0.5, 0.5], 0.6)), null); }
  // Fit.step leaves the gradients of the old parameters; the arrows must show those of the Gaussians on screen.
  const look = () => { fit.loss = backward(fit.gs, target, N, N).loss; };
  const step = () => { fit.step(); look(); };
  const stop = () => { running = false; $('gradPlay').textContent = t('Play'); };
  $('gradStep').onclick = () => { stop(); step(); };
  $('gradPlay').onclick = () => { running = !running; $('gradPlay').textContent = t(running ? 'Pause' : 'Play'); };
  $('gradAgain').onclick = () => { stop(); fit = start(); look(); };
  look();
  const paint = (g: Ctx, img: Float64Array, x: number, y: number, s: number, map?: (k: number) => [number, number, number]) => {
    const im = new ImageData(N, N);
    for (let k = 0; k < N * N; k++) { const c = map ? map(k) : [img[3 * k], img[3 * k + 1], img[3 * k + 2]]; im.data.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], 4 * k); }
    const c = new OffscreenCanvas(N, N); c.getContext('2d')!.putImageData(im, 0, 0);
    g.imageSmoothingEnabled = false; g.drawImage(c, x, y, s, s);
  };
  return (dt: number) => {
    if (running && fit.done >= 400) stop();
    if (running) { clock += dt; while (clock > 0.05) { clock -= 0.05; step(); } }
    const { g, w: W } = canvas('gradFig'), gap = 10, s = (W - 2 * gap) / 3, y = 24, u = s / N;
    const img = render(fit.gs, N, N);
    label(g, 'The photo, C*', [s / 2, y - 12], PHOTO, 'center', s);
    label(g, 'The Image, C', [s * 1.5 + gap, y - 12], DRAWN, 'center', s);
    label(g, '|C − C*|', [s * 2.5 + 2 * gap, y - 12], ERROR, 'center', s);
    paint(g, target, 0, y, s);
    paint(g, img, s + gap, y, s);
    paint(g, img, 2 * (s + gap), y, s, k => { const e = (Math.abs(img[3 * k] - target[3 * k]) + Math.abs(img[3 * k + 1] - target[3 * k + 1]) + Math.abs(img[3 * k + 2] - target[3 * k + 2])) / 3; return glow(e * 2); });
    const most = Math.max(1e-9, ...fit.gs.map(q => hypot(q.grad[MX], q.grad[MY])));
    for (const q of fit.gs) for (const left of [s + gap, 2 * (s + gap)]) {
      const f = shape(q.p), cx = left + q.p[MX] * u, cy = y + q.p[MY] * u;
      g.save(); g.translate(cx, cy); g.rotate(Math.atan2(f.s, f.c));
      g.strokeStyle = GAUSS; g.globalAlpha = 0.4 + 0.6 * sigmoid(q.p[5]); g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(0, 0, Math.exp(q.p[2]) * u, Math.exp(q.p[3]) * u, 0, 0, 2 * PI); g.stroke(); g.restore();
      const gx = -q.grad[MX], gy = -q.grad[MY], n = hypot(gx, gy), len = 0.22 * s * sqrt(n / most);
      if (n > 1e-12) arrow(g, [[cx, cy], [cx + (gx / n) * len, cy + (gy / n) * len]], GRAD, 2.5);
    }
    label(g, `iteration ${fit.done} · L1 = ${fit.loss.toFixed(4)}`, [W / 2, y + s + 16], WHITE, 'center', W);
    label(g, 'orange: one standard deviation of each Gaussian', [W / 2, y + s + 36], GAUSS, 'center', W);
    label(g, 'blue: −∂L1/∂μ, the push on its centre (length scaled)', [W / 2, y + s + 54], GRAD, 'center', W);
    need('gradFig', W, y + s + 64);
  };
}
