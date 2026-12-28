/** The figures of the 3DGS overview that show a mechanism step by step: rays against splats, the tile rasterizer, and density control. Usage: rayFigure() returns the draw(dt) of the rayPanel. */
import { canvas, font } from '../../lib/canvas';
import { GREEN, GREY, WHITE } from '../../lib/colors';
import { $ } from '../../lib/dom';
import { arrow, line, type Pt } from '../../lib/draw';
import { label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { GRAD } from './colors';

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];
const { exp, cos, sin, min, max, floor, PI, log10 } = Math;

const rgba = (c: RGB, a = 1) => `rgba(${c.map(v => Math.round(255 * v)).join(',')},${a})`;
const ease = (x: number) => { const s = min(1, max(0, x)); return s * s * (3 - 2 * s); };
const BG: RGB = [0.1, 0.1, 0.1];

/** `most` is the widest the text may be; past it the font shrinks, down to 10 px. */
function write(g: Ctx, text: string, [x, y]: Pt, color = GREY, align: CanvasTextAlign = 'left', px = 12, weight = '', most = Infinity) {
  g.font = font(px, weight);
  while (px > 10 && g.measureText(t(text)).width > most) g.font = font(--px, weight);
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t(text), x, y);
}

/** A soft 2D Gaussian with σ = (sx, sy) along its own axes, turned by `rot`, faded out at 3σ. */
function blob(g: Ctx, [x, y]: Pt, sx: number, sy: number, rot: number, c: RGB, a: number) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 3);
  r.addColorStop(0, rgba(c, a)); r.addColorStop(1 / 3, rgba(c, a * 0.61)); r.addColorStop(2 / 3, rgba(c, a * 0.14)); r.addColorStop(1, rgba(c, 0));
  g.fillStyle = r; g.beginPath(); g.arc(0, 0, 3, 0, 2 * PI); g.fill(); g.restore();
}
function ring(g: Ctx, [x, y]: Pt, sx: number, sy: number, rot: number, color: string, width = 1, dash: number[] = []) {
  g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash);
  g.beginPath(); g.ellipse(x, y, sx, sy, rot, 0, 2 * PI); g.stroke(); g.setLineDash([]);
}
/** The squared Mahalanobis distance of (dx, dy) in the shape of a Gaussian. */
function distance2(dx: number, dy: number, sx: number, sy: number, rot: number) {
  const c = cos(rot), s = sin(rot), u = c * dx + s * dy, v = -s * dx + c * dy;
  return (u / sx) ** 2 + (v / sy) ** 2;
}

/** Eight splats on a screen of 4 × 3 tiles, in tile widths; d is the depth. Four of them stack on the ringed pixel, so that its transmittance falls below 10⁻⁴. */
const SPLATS = [
  { x: 1.58, y: 1.44, sx: 0.19, sy: 0.09, rot: 0.5, o: 0.99, d: 0.44, c: [0.95, 0.76, 0.3] as RGB },
  { x: 0.62, y: 0.62, sx: 0.2, sy: 0.12, rot: -0.3, o: 0.9, d: 0.21, c: [0.55, 0.75, 0.95] as RGB },
  { x: 1.44, y: 1.55, sx: 0.08, sy: 0.19, rot: 0.25, o: 0.99, d: 0.31, c: [0.46, 0.73, 0] as RGB },
  { x: 2.7, y: 0.5, sx: 0.3, sy: 0.11, rot: 0.45, o: 0.9, d: 0.52, c: [0.8, 0.45, 0.85] as RGB },
  { x: 1.5, y: 1.52, sx: 0.24, sy: 0.12, rot: -0.5, o: 1, d: 0.67, c: [0.3, 0.72, 0.68] as RGB },
  { x: 3.25, y: 2.4, sx: 0.2, sy: 0.15, rot: 0, o: 0.9, d: 0.12, c: [0.92, 0.5, 0.6] as RGB },
  { x: 1.47, y: 1.47, sx: 0.13, sy: 0.11, rot: 0, o: 0.97, d: 0.09, c: [0.88, 0.4, 0.18] as RGB },
  { x: 2.0, y: 1.88, sx: 0.3, sy: 0.12, rot: 0.5, o: 0.9, d: 0.78, c: [0.72, 0.62, 0.48] as RGB },
];
const PIXEL: Pt = [1.5, 1.5], HERE = 5, STOP = 1e-4;

/** Section 9: the three steps of the Differentiable Tile Rasterizer, one per button. */
export function tileFigure() {
  const BUTTONS = ['tileTiles', 'tileSort', 'tileBlend'];
  const NOW = [
    'Tiles: each splat gets an instance, a copy, for every tile it overlaps.',
    'One sort: every instance gets the key tile | depth, and one sort of all the keys puts each tile’s splats together, nearest first.',
    'Blending: the ringed pixel adds up its tile’s splats front to back, each weighted by its α and the transmittance T in front of it, and stops before a splat would take T below 10⁻⁴.',
  ];
  let step = 0, time = 0;
  const choose = (s: number) => {
    step = s; time = 0;
    BUTTONS.forEach((id, i) => $(id).setAttribute('aria-pressed', String(i === s)));
    $('tileNow').textContent = t(NOW[s]);
  };
  BUTTONS.forEach((id, i) => ($(id).onclick = () => choose(i)));
  choose(0);
  // The paper keeps a splat for every tile that its 99% ellipse, about 3σ, overlaps.
  const touches = SPLATS.map(s => {
    const out: number[] = [];
    for (let ty = 0; ty < 3; ty++) for (let tx = 0; tx < 4; tx++) {
      let hit = false;
      for (let i = 0; i <= 8 && !hit; i++) for (let j = 0; j <= 8 && !hit; j++) hit = distance2(tx + i / 8 - s.x, ty + j / 8 - s.y, s.sx, s.sy, s.rot) <= 9;
      if (hit) out.push(ty * 4 + tx);
    }
    return out;
  });
  const entries = SPLATS.flatMap((_, i) => touches[i].map(tile => ({ splat: i, tile })));
  const sorted = [...entries].sort((a, b) => a.tile - b.tile || SPLATS[a.splat].d - SPLATS[b.splat].d);
  const rank = entries.map(e => sorted.indexOf(e));
  const arrived = Array.from({ length: 12 }, (_, k) => entries.filter(e => e.tile === k).map(e => e.splat));
  const ordered = arrived.map(l => [...l].sort((a, b) => SPLATS[a].d - SPLATS[b].d));
  let T = 1, stop = -1;
  const rows = ordered[HERE].map((i, k) => {
    const s = SPLATS[i], a = min(0.99, s.o * exp(-0.5 * distance2(PIXEL[0] - s.x, PIXEL[1] - s.y, s.sx, s.sy, s.rot))), before = T;
    if (stop >= 0) return { i, a, before, after: before, skipped: true };
    // As the paper's code: the splat that would take T below the limit is not blended.
    if (T * (1 - a) < STOP) { stop = k; return { i, a, before, after: before, skipped: true }; }
    T *= 1 - a;
    return { i, a, before, after: T, skipped: false };
  });
  const STEP_TIME = [SPLATS.length * 1 + 3, 8, 0.6 + rows.length * 1.2 + 3.5];

  return (dt: number) => {
    time += dt;
    if (time > STEP_TIME[step]) time = 0;
    const { g, w, h } = canvas('tileFig'), tw = min((w - 24) / 4, (h - 236) / 3), gx = (w - 4 * tw) / 2, gy = 30;
    const at = (x: number, y: number): Pt => [gx + x * tw, gy + y * tw];
    // which splats are drawn, how bright, and which one flashes
    const turn = step === 0 ? floor(time) : -1;
    const blendRow = step === 2 ? floor((time - 0.6) / 1.2) : -1, greyed = step === 2 && stop >= 0 && time > 0.6 + (stop + 1) * 1.2 + 0.4;
    write(g, 'The screen: 4 × 3 tiles of 16 × 16 pixels', [gx, 13], GREY);
    for (let k = 0; k < 12; k++) {
      const [x, y] = at(k % 4, floor(k / 4));
      g.fillStyle = '#141414'; g.fillRect(x, y, tw, tw);
    }
    SPLATS.forEach((s, i) => {
      const inHere = ordered[HERE].includes(i), skip = greyed && rows.find(r => r.i === i)?.skipped;
      const dim = step === 2 && !inHere ? 0.25 : 1, c: RGB = skip ? [0.45, 0.45, 0.45] : s.c;
      blob(g, at(s.x, s.y), s.sx * tw, s.sy * tw, s.rot, c, s.o * 0.85 * dim);
      ring(g, at(s.x, s.y), 3 * s.sx * tw, 3 * s.sy * tw, s.rot, rgba(c, 0.55 * dim), 1);
    });
    if (step === 0 && turn < SPLATS.length && time - turn < 0.85) {
      const s = SPLATS[turn];
      for (const k of touches[turn]) { const [x, y] = at(k % 4, floor(k / 4)); g.fillStyle = rgba(s.c, 0.18); g.fillRect(x, y, tw, tw); }
      ring(g, at(s.x, s.y), 3 * s.sx * tw, 3 * s.sy * tw, s.rot, WHITE, 2);
    }
    if (step === 2 && blendRow >= 0 && blendRow < rows.length && !rows[blendRow].skipped && time - 0.6 - blendRow * 1.2 < 0.85) {
      const s = SPLATS[rows[blendRow].i];
      ring(g, at(s.x, s.y), 3 * s.sx * tw, 3 * s.sy * tw, s.rot, WHITE, 2);
    }
    for (let k = 0; k < 12; k++) {
      const [x, y] = at(k % 4, floor(k / 4));
      if (step === 2 && k !== HERE) { g.fillStyle = 'rgba(17,17,17,.55)'; g.fillRect(x, y, tw, tw); }
      g.strokeStyle = step === 2 && k === HERE ? WHITE : '#4a4a4a'; g.lineWidth = step === 2 && k === HERE ? 2 : 1; g.strokeRect(x, y, tw, tw);
      write(g, String(k), [x + 4, y + 9], '#8a8a8a', 'left', 10, '600');
    }
    // the list of each tile, as small squares in its corner
    const chip = min(tw * 0.13, (tw - 10) / 5 - 2), listOf = (k: number) => {
      if (step === 0) return arrived[k].filter(i => i < turn || (i === turn && time - turn > 0.4)).map((i, n) => ({ i, n }));
      if (step === 1) { const m = ease((time - 3.6) / 0.8); return arrived[k].map((i, n) => ({ i, n: n + (ordered[k].indexOf(i) - n) * m })); }
      return [];
    };
    for (let k = 0; k < 12; k++) {
      const [x, y] = at(k % 4, floor(k / 4)), list = listOf(k);
      if (!list.length) continue;
      g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(x + 2, y + tw - chip - 6, list.length * (chip + 2) + 4, chip + 4);
      for (const { i, n } of list) { g.fillStyle = rgba(SPLATS[i].c); g.fillRect(x + 4 + n * (chip + 2), y + tw - chip - 4, chip, chip); }
    }
    const yb = gy + 3 * tw + 16;
    if (step < 2) {
      // one list of all entries: made splat by splat, then keyed and sorted
      const cw = 60, gap = 5, cols = max(1, floor((w - 24 + gap) / (cw + gap))), rowH = 24, lx = (w - (cols * (cw + gap) - gap)) / 2, ly = yb + 18;
      const slot = (n: number): Pt => [lx + (n % cols) * (cw + gap), ly + floor(n / cols) * rowH];
      const shown = step === 0 ? entries.filter(e => e.splat < turn || (e.splat === turn && time - turn > 0.4)).length : entries.length;
      const keyed = step === 1 ? ease(time / 0.8) : 0, moved = step === 1 ? ease((time - 1.6) / 2) : 0, banded = step === 1 ? ease((time - 3.6) / 0.6) : 0;
      write(g, step === 0 ? `All instances, in the order they were made: ${shown}` : moved < 1 ? 'Each instance as a key, tile | depth' : 'After one sort of all keys', [lx, yb + 2], WHITE, 'left', 12, '600');
      let group = 0;
      if (banded > 0) sorted.forEach((e, n) => {
        if (n && sorted[n - 1].tile !== e.tile) group++;
        if (n && sorted[n - 1].tile === e.tile && n % cols) return;
        let last = n; while (last + 1 < sorted.length && sorted[last + 1].tile === e.tile && (last + 1) % cols) last++;
        const [x, y] = slot(n);
        g.fillStyle = group % 2 ? `rgba(255,255,255,${0.16 * banded})` : `rgba(118,185,0,${0.35 * banded})`; g.beginPath(); g.roundRect(x - 2, y - 2, (last - n + 1) * (cw + gap) - gap + 4, 22, 5); g.fill();
      });
      entries.forEach((e, n) => {
        if (n >= shown) return;
        const a = slot(n), b = slot(rank[n]), p: Pt = [a[0] + (b[0] - a[0]) * moved, a[1] + (b[1] - a[1]) * moved - sin(PI * moved) * 10 * ((n % 3) - 1)];
        g.fillStyle = '#222'; g.fillRect(p[0], p[1], cw, 18); g.fillStyle = rgba(SPLATS[e.splat].c); g.fillRect(p[0], p[1], 5, 18);
        const text = keyed < 0.5 ? `tile ${e.tile}` : `${e.tile} | ${SPLATS[e.splat].d.toFixed(2)}`;
        g.globalAlpha = keyed < 0.5 ? 1 - keyed * 2 * 0.6 : (keyed - 0.5) * 2; write(g, text, [p[0] + 9, p[1] + 9.5], '#e5e5e5', 'left', 12, '500'); g.globalAlpha = 1;
      });
      const rowsUsed = floor((entries.length - 1) / cols) + 1, below = ly + rowsUsed * rowH + 14;
      g.fillStyle = rgba(SPLATS[0].c); g.fillRect(lx, below - 5, 10, 10);
      write(g, step === 0 ? 'square: an instance in a tile' : 'squares in a tile: its splats in list order', [lx + 16, below], '#cfcfcf');
    } else {
      // blending: one row per splat of the ringed pixel's tile, nearest first, and the transmittance T falling
      const [px, py] = at(...PIXEL);
      g.strokeStyle = WHITE; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 5, 0, 2 * PI); g.stroke();
      g.strokeStyle = '#111'; g.lineWidth = 1; g.beginPath(); g.arc(px, py, 7, 0, 2 * PI); g.stroke();
      const meter = 64, lx = 12, rowH = 22, ly = yb + 22, cT = lx + 24, cA = lx + 86, bx = lx + 136, bw = w - 12 - meter - 14 - bx;
      write(g, `Tile ${HERE}, front to back`, [lx, yb + 2], WHITE, 'left', 12, '600');
      write(g, 'T before', [cT, ly - 4], GREY, 'left', 11); write(g, 'α', [cA, ly - 4], GREY, 'left', 11); write(g, 'weight α·T, in its colour c', [bx, ly - 4], GREY, 'left', 11);
      let shownT = 1; const C = [0, 0, 0];
      rows.forEach((r, k) => {
        const y = ly + 8 + k * rowH, local = time - 0.6 - k * 1.2, s = SPLATS[r.i];
        if (local < 0 && !(greyed && r.skipped)) return;
        const off = r.skipped, col = off ? '#666' : '#e5e5e5';
        g.fillStyle = off ? '#555' : rgba(s.c); g.fillRect(lx, y + 2, 14, 14);
        if (off) { write(g, 'not blended: T would fall below 10⁻⁴', [cT, y + 9], '#888'); return; }
        const grow = ease(local / 0.6);
        write(g, fmt(r.before), [cT, y + 9], col); write(g, r.a.toFixed(2), [cA, y + 9], col);
        g.fillStyle = rgba(s.c); g.fillRect(bx, y + 3, max(1, bw * r.a * r.before * grow), 12);
        write(g, (r.a * r.before).toPrecision(2), [bx + max(1, bw * r.a * r.before * grow) + 5, y + 9], GREY, 'left', 11);
        shownT = r.before * (1 - (1 - (r.after / r.before)) * grow);
        for (let c = 0; c < 3; c++) C[c] += s.c[c] * r.a * r.before * grow;
      });
      // the meter of T on a log scale, 1 at the top to 10⁻⁵ at the bottom
      const mx = w - 12 - meter / 2, top = ly + 4, bottom = ly + 8 + rows.length * rowH, Y = (v: number) => top + (-log10(max(1e-5, v)) / 5) * (bottom - top);
      write(g, 'T, log', [mx, ly - 4], WHITE, 'center', 12, '700');
      g.fillStyle = '#1c1c1c'; g.fillRect(mx - 5, top, 10, bottom - top);
      g.fillStyle = 'rgba(207,207,207,.55)'; g.fillRect(mx - 5, Y(shownT), 10, bottom - Y(shownT));
      for (const [v, s] of [[1, '1'], [1e-2, '10⁻²']] as const) write(g, s, [mx + 9, Y(v)], GREY, 'left', 10);
      line(g, [[mx - 12, Y(STOP)], [mx + 12, Y(STOP)]], WHITE, 1.5, [3, 2]);
      write(g, '10⁻⁴', [mx + 14, Y(STOP)], WHITE, 'left', 10, '700');
      g.fillStyle = WHITE; g.beginPath(); g.moveTo(mx - 7, Y(shownT)); g.lineTo(mx - 14, Y(shownT) - 5); g.lineTo(mx - 14, Y(shownT) + 5); g.fill();
      const by = bottom + 14;
      g.fillStyle = rgba(C.map((v, k) => v + shownT * BG[k]) as RGB); g.fillRect(lx, by - 8, 16, 16); g.strokeStyle = '#666'; g.strokeRect(lx, by - 8, 16, 16);
      write(g, 'C so far', [lx + 22, by], '#cfcfcf');
      if (greyed) write(g, `next T = ${fmt(rows[stop].before * (1 - rows[stop].a))} < 10⁻⁴: stop`, [lx + 90, by], WHITE, 'left', 12, '700');
    }
  };
}

/** 1, 0.090, 0.0077, 8.9×10⁻⁵: enough digits to see T fall. */
function fmt(v: number) {
  if (v >= 0.1) return v.toFixed(2);
  if (v >= 1e-3) return v.toPrecision(2);
  const e = floor(log10(v)), m = v / 10 ** e, sup = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return `${m.toFixed(1)}×10⁻${String(-e).split('').map(d => sup[+d]).join('')}`;
}

/** Section 11: under-reconstruction is cloned, over-reconstruction is split; After plays the operation, Before shows the Gaussians that trigger it. */
export function densityFigure() {
  const OP = 1, PHI = 1.6;
  const SAMPLES: Pt[] = [[-0.47, -0.18], [0.45, 0.22]];
  const NOW = [
    'Before: both Gaussians have a view-space positional gradient above τₚₒₛ; the small one cannot cover its shape, and the large one blurs the detail under it.',
    'After, as the paper describes it: the small Gaussian has a copy of the same size, moved along the gradient; the large one is replaced by two, placed by sampling it, each with its scale divided by φ = 1.6.',
  ];
  let after = false, time = 0;
  const choose = (on: boolean) => {
    after = on; time = 0;
    $('adcBefore').setAttribute('aria-pressed', String(!on)); $('adcAfter').setAttribute('aria-pressed', String(on));
    $('adcNow2').textContent = t(NOW[+on]);
  };
  $('adcBefore').onclick = () => choose(false); $('adcAfter').onclick = () => choose(true);
  choose(false);
  return (dt: number) => {
    time += dt;
    const { g, w, h } = canvas('adcFig2'), hw = (w - 14) / 2, top = 50, bottom = h - 76, cy = (top + bottom) / 2;
    const op = after ? ease(time / OP) : 0, phase = !after ? 0 : time < OP ? 1 : 2;
    g.strokeStyle = '#333'; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 34); g.stroke();
    for (const side of [0, 1]) {
      const x0 = side * (hw + 14), cx = x0 + hw / 2, U = min(hw * 0.42, (bottom - top) * 0.5), clone = side === 0;
      const P = (x: number, y: number): Pt => [cx + x * U, cy + y * U];
      label(g, clone ? 'Under-reconstruction → clone' : 'Over-reconstruction → split', [cx, 14], WHITE, 'center', hw - 6);
      write(g, ['before', clone ? 'clone' : 'split', 'after'][phase], [cx, 34], phase === 1 ? GREEN : GREY, 'center', 12, '700');
      g.setLineDash([5, 4]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5;
      if (clone) { const [a, b] = [P(-0.95, -0.28), P(0.75, 0.28)]; g.beginPath(); g.roundRect(a[0], a[1], b[0] - a[0], b[1] - a[1], 0.28 * U); g.stroke(); }
      else for (const [x, y] of SAMPLES) { const c = P(x, y); g.beginPath(); g.ellipse(c[0], c[1], 0.3 * U, 0.2 * U, 0.3, 0, 2 * PI); g.stroke(); }
      g.setLineDash([]);
      const warm: RGB = [0.92, 0.58, 0.28];
      if (clone) {
        const s = 0.2 * U, from = P(-0.58, 0), to = P(0.38, 0), copy: Pt = [from[0] + (to[0] - from[0]) * op, from[1]];
        blob(g, from, s, s, 0, warm, 0.9); ring(g, from, 2 * s, 2 * s, 0, rgba(warm), 1.2);
        if (phase > 0) { blob(g, copy, s, s, 0, warm, 0.9); ring(g, copy, 2 * s, 2 * s, 0, WHITE, phase === 1 ? 2 : 1.2); }
        if (phase < 2) {
          arrow(g, [[from[0] + 2.2 * s, from[1]], [from[0] + 2.2 * s + 0.55 * U, from[1]]], GRAD, 2.5);
          label(g, 'gradient > τₚₒₛ', [from[0] + 2.2 * s, from[1] - 2.2 * s - 4], GRAD, 'left', hw / 2 + 0.14 * U - 6);
        }
        if (phase > 0) write(g, 'copy: same size', [copy[0], copy[1] + 2 * s + 12], '#cfcfcf', 'center');
      } else {
        const big = { sx: 0.5 * U, sy: 0.3 * U, rot: 0.3 }, c = P(0, 0);
        if (phase === 0) {
          blob(g, c, big.sx, big.sy, big.rot, warm, 0.8); ring(g, c, 2 * big.sx, 2 * big.sy, big.rot, rgba(warm), 1.2);
          arrow(g, [[c[0], c[1]], [c[0] + 0.12 * U, c[1] - 0.48 * U]], GRAD, 2.5);
          label(g, 'gradient > τₚₒₛ', [c[0] + 0.12 * U, c[1] - 0.48 * U - 12], GRAD, 'center', hw - 8);
        } else {
          ring(g, c, 2 * big.sx, 2 * big.sy, big.rot, 'rgba(255,255,255,.5)', 1, [3, 3]);
          SAMPLES.forEach(([x, y]) => {
            const p = P(x * op, y * op), k = 1 + (PHI - 1) * op;
            blob(g, p, big.sx / k, big.sy / k, big.rot, warm, 0.85); ring(g, p, (2 * big.sx) / k, (2 * big.sy) / k, big.rot, phase === 1 ? WHITE : rgba(warm), phase === 1 ? 2 : 1.2);
            const s = P(x, y);
            line(g, [[s[0] - 4, s[1] - 4], [s[0] + 4, s[1] + 4]], WHITE, 1.5); line(g, [[s[0] - 4, s[1] + 4], [s[0] + 4, s[1] - 4]], WHITE, 1.5);
          });
          label(g, 'each scale ÷ φ, φ = 1.6', [cx, bottom - 4], WHITE, 'center', hw - 8);
        }
      }
      const notes = clone ? ['small: a copy of the same size,', 'moved along the gradient'] : ['large: two new ones, centred on', 'samples × drawn from the old one'];
      notes.forEach((s, i) => write(g, s, [cx, h - 60 + i * 15], GREY, 'center', 12, '', hw - 8));
    }
    const ky = h - 16, kx = 10;
    line(g, [[kx, ky], [kx + 18, ky]], 'rgba(255,255,255,.7)', 1.5, [5, 4]); write(g, 'shape in the photos', [kx + 24, ky], '#cfcfcf');
    g.font = font(12); const k2 = kx + 24 + g.measureText(t('shape in the photos')).width + 18;
    arrow(g, [[k2, ky], [k2 + 18, ky]], GRAD, 2); write(g, 'view-space positional gradient', [k2 + 24, ky], '#cfcfcf');
  };
}

