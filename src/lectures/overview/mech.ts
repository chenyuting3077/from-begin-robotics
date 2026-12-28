/** The figures of the 3DGS overview that show a mechanism step by step: rays against splats, the tile rasterizer, and density control. Usage: rayFigure() returns the draw(dt) of the rayPanel. */
import { canvas, font } from '../../lib/canvas';
import { BLUE, GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { $ } from '../../lib/dom';
import { arrow, dot, line, type Pt } from '../../lib/draw';
import { label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { seeded } from './splat2d';

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];
const { exp, sqrt, cos, sin, min, max, floor, PI, log10 } = Math;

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
/** Σ = R diag(sx², sy²) Rᵀ as [a, b, d] of [[a, b], [b, d]]. */
function covariance(sx: number, sy: number, rot: number) {
  const c = cos(rot), s = sin(rot);
  return [c * c * sx * sx + s * s * sy * sy, c * s * (sx * sx - sy * sy), s * s * sx * sx + c * c * sy * sy];
}
/** The squared Mahalanobis distance of (dx, dy) in the shape of a Gaussian. */
function distance2(dx: number, dy: number, sx: number, sy: number, rot: number) {
  const c = cos(rot), s = sin(rot), u = c * dx + s * dy, v = -s * dx + c * dy;
  return (u / sx) ** 2 + (v / sy) ** 2;
}

/** A small garden seen from above: u is where it lands on the screen (−1 to 1), d its depth (0 near, 1 far), sizes in half-widths of a panel. */
const GARDEN = [
  { u: -0.15, d: 0.55, sx: 0.2, sy: 0.035, rot: -0.12, c: [0.62, 0.42, 0.24] as RGB, o: 0.95 },
  { u: -0.8, d: 0.12, sx: 0.07, sy: 0.035, rot: -0.5, c: [0.36, 0.62, 0.15] as RGB, o: 0.9 },
  { u: 0.12, d: 0.22, sx: 0.06, sy: 0.04, rot: 0.3, c: [0.52, 0.8, 0.2] as RGB, o: 0.85 },
  { u: 0.75, d: 0.3, sx: 0.07, sy: 0.035, rot: -0.9, c: [0.4, 0.68, 0.12] as RGB, o: 0.9 },
  { u: 0.45, d: 0.85, sx: 0.08, sy: 0.04, rot: 0.6, c: [0.46, 0.73, 0.1] as RGB, o: 0.9 },
  { u: -0.45, d: 0.9, sx: 0.07, sy: 0.06, rot: 0, c: [0.75, 0.52, 0.45] as RGB, o: 0.95 },
];

/** Section 3: NeRF asks its network at points along the ray of every pixel; 3D Gaussian Splatting projects each Gaussian once and adds up the splats per pixel. */
export function rayFigure() {
  const NPIX = 12, NS = 16, PIX = 0.9, ASK = 0.045, GAU = 1, SUM = 0.25, PERIOD = NPIX * PIX + 2.7;
  const r = seeded(3), jitter = Array.from({ length: NPIX * NS }, () => r());
  let time = 0;
  return (dt: number) => {
    time = (time + dt) % PERIOD;
    const { g, w, h } = canvas('rayFig'), hw = (w - 14) / 2;
    const S = min(hw - 30, 0.36 * h), cell = S / NPIX, ch = min(cell, 12), camY = h - 78, F = 0.75 * S, screenY = camY - F, yNear = screenY - ch / 2 - 34, yFar = 56;
    g.strokeStyle = '#333'; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6); g.stroke();
    for (const side of [0, 1]) {
      const x0 = side * (hw + 14), cx = x0 + hw / 2, nerf = side === 0;
      const titles = nerf ? ['NeRF:', 'asking along every ray'] : ['3D Gaussian Splatting:', 'each Gaussian drawn once'];
      titles.forEach((s, i) => label(g, s, [cx, 14 + i * 17], nerf ? GREY : WHITE, 'center', hw - 6));
      const cells = Array.from({ length: NPIX }, (_, k) => cx - S / 2 + (k + 0.5) * cell);
      // Each Gaussian in pixels, and its splat on the screen line: σ′² = J Σ Jᵀ, J the Jacobian of u = cx + F x / z.
      const gs = GARDEN.map(q => {
        const y = yNear - q.d * (yNear - yFar), z = camY - y, x = cx + q.u * min(hw / 2 - 14, ((S / 2) * z) / F) * 0.9;
        const sx = q.sx * hw, sy = q.sy * hw, [a, b, d] = covariance(sx, sy, q.rot), J0 = F / z, J1 = (F * (x - cx)) / (z * z);
        return { ...q, x, y, z, sx, sy, at: cx + (F * (x - cx)) / z, s: sqrt(J0 * J0 * a + 2 * J0 * J1 * b + J1 * J1 * d) };
      });
      const alpha = (q: (typeof gs)[number], u: number) => min(0.99, q.o * exp(-0.5 * ((u - q.at) / q.s) ** 2));
      const colours = cells.map(u => {
        let T = 1; const c = [0, 0, 0];
        for (const q of [...gs].sort((p, o) => p.z - o.z)) { const a = alpha(q, u); for (let k = 0; k < 3; k++) c[k] += q.c[k] * a * T; T *= 1 - a; }
        return c.map((v, k) => v + T * BG[k]) as RGB;
      });
      g.save(); g.beginPath(); g.rect(x0, 42, hw, h - 42); g.clip();
      for (const q of gs) blob(g, [q.x, q.y], q.sx, q.sy, q.rot, q.c, q.o * 0.9);
      g.strokeStyle = 'rgba(163,163,163,.45)'; g.lineWidth = 1;
      line(g, [[cx - S / 2, screenY], [cx, camY], [cx + S / 2, screenY]], 'rgba(163,163,163,.45)', 1);
      let filled = 0, count = 0;
      if (nerf) {
        const active = min(NPIX, floor(time / PIX));
        for (let p = 0; p <= min(active, NPIX - 1); p++) {
          // each ray ends where it leaves this half, so that every point asked is in view
          const sEnd = min((camY - yFar + 10) / F, (hw / 2 - 6) / max(1e-9, Math.abs(cells[p] - cx))), local = time - p * PIX, now = p === active, end: Pt = [cx + sEnd * (cells[p] - cx), camY - sEnd * F];
          line(g, [[cx, camY], end], now ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.12)', now ? 1.3 : 1);
          for (let j = 0; j < NS; j++) {
            const age = local - j * ASK;
            if (age < 0) break;
            count++;
            const s = 1 + ((j + jitter[p * NS + j]) / NS) * (sEnd - 1), pt: Pt = [cx + s * (cells[p] - cx), camY - s * F];
            const hit = gs.map(q => q.o * exp(-0.5 * distance2(pt[0] - q.x, pt[1] - q.y, q.sx, q.sy, q.rot))).reduce((best, v, i, all) => (v > all[best] ? i : best), 0);
            const inside = gs[hit].o * exp(-0.5 * distance2(pt[0] - gs[hit].x, pt[1] - gs[hit].y, gs[hit].sx, gs[hit].sy, gs[hit].rot)) > 0.15;
            dot(g, pt, now ? 2.6 : 1.7, inside ? rgba(gs[hit].c, now ? 1 : 0.7) : now ? '#bdbdbd' : 'rgba(163,163,163,.45)');
            if (age < 0.25) { g.strokeStyle = WHITE; g.lineWidth = 1.5; g.beginPath(); g.arc(pt[0], pt[1], 6, 0, 2 * PI); g.stroke(); }
          }
          if (local >= NS * ASK + 0.08) filled = p + 1;
        }
      } else {
        const sumAt = gs.length * GAU;
        gs.forEach((q, i) => {
          const local = time - i * GAU;
          if (local < 0) return;
          count++;
          if (local < 0.85) {
            const k = q.z / F, l = q.at - 2 * q.s, rr = q.at + 2 * q.s;
            g.fillStyle = rgba(q.c, 0.22); g.beginPath(); g.moveTo(cx, camY); g.lineTo(cx + k * (l - cx), camY - k * F); g.lineTo(cx + k * (rr - cx), camY - k * F); g.closePath(); g.fill();
            ring(g, [q.x, q.y], 2 * q.sx, 2 * q.sy, q.rot, WHITE, 1.5);
          }
          const grow = ease(local / 0.6), top = screenY - ch / 2 - 2, us: Pt[] = [];
          for (let u = max(cx - S / 2, q.at - 3 * q.s); u <= min(cx + S / 2, q.at + 3 * q.s); u += 1) us.push([u, top - 28 * grow * alpha(q, u)]);
          if (us.length < 2) return;
          g.fillStyle = rgba(q.c, 0.28); g.beginPath(); g.moveTo(us[0][0], top); us.forEach(p => g.lineTo(...p)); g.lineTo(us[us.length - 1][0], top); g.fill();
          line(g, us, rgba(q.c, 0.95), 1.5);
        });
        if (time >= sumAt) {
          const k = floor((time - sumAt) / SUM);
          filled = min(NPIX, k);
          if (k < NPIX) line(g, [[cells[k], screenY - ch / 2 - 36], [cells[k], screenY]], 'rgba(255,255,255,.8)', 1.5);
        }
      }
      cells.forEach((u, k) => {
        g.fillStyle = k < filled ? rgba(colours[k]) : '#161616'; g.fillRect(u - cell / 2, screenY - ch / 2, cell, ch);
        g.strokeStyle = '#555'; g.lineWidth = 1; g.strokeRect(u - cell / 2, screenY - ch / 2, cell, ch);
      });
      g.fillStyle = WHITE; g.beginPath(); g.moveTo(cx, camY); g.lineTo(cx - 7, camY + 11); g.lineTo(cx + 7, camY + 11); g.closePath(); g.fill();
      write(g, 'Camera', [cx - 12, camY + 6], GREY, 'right');
      g.restore();
      const keyY = h - 47, kx = x0 + 8, tx = kx + 22;
      if (nerf) {
        line(g, [[kx, keyY], [kx + 16, keyY]], 'rgba(255,255,255,.75)', 1.3); write(g, 'the ray of one pixel', [tx, keyY], '#cfcfcf');
        dot(g, [kx + 8, keyY + 16], 2.6, '#bdbdbd'); write(g, 'a point asked: one question', [tx, keyY + 16], '#cfcfcf');
      } else {
        g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(kx + 8, keyY + 6); g.lineTo(kx + 2, keyY - 6); g.lineTo(kx + 14, keyY - 6); g.closePath(); g.fill();
        write(g, 'one Gaussian projected', [tx, keyY], '#cfcfcf');
        line(g, Array.from({ length: 17 }, (_, i) => [kx + i, keyY + 21 - 9 * exp(-0.5 * ((i - 8) / 3) ** 2)] as Pt), '#cfcfcf', 1.5);
        write(g, 'its splat on the screen', [tx, keyY + 16], '#cfcfcf');
      }
      label(g, nerf ? `questions asked: ${count}` : `Gaussians projected: ${count}`, [cx, h - 11], nerf ? ORANGE : GREEN, 'center', hw - 6);
    }
  };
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
      g.fillStyle = 'rgba(118,185,0,.55)'; g.fillRect(mx - 5, Y(shownT), 10, bottom - Y(shownT));
      for (const [v, s] of [[1, '1'], [1e-2, '10⁻²']] as const) write(g, s, [mx + 9, Y(v)], GREY, 'left', 10);
      line(g, [[mx - 12, Y(STOP)], [mx + 12, Y(STOP)]], ORANGE, 1.5, [3, 2]);
      write(g, '10⁻⁴', [mx + 14, Y(STOP)], ORANGE, 'left', 10, '700');
      g.fillStyle = WHITE; g.beginPath(); g.moveTo(mx - 7, Y(shownT)); g.lineTo(mx - 14, Y(shownT) - 5); g.lineTo(mx - 14, Y(shownT) + 5); g.fill();
      const by = bottom + 14;
      g.fillStyle = rgba(C.map((v, k) => v + shownT * BG[k]) as RGB); g.fillRect(lx, by - 8, 16, 16); g.strokeStyle = '#666'; g.strokeRect(lx, by - 8, 16, 16);
      write(g, 'C so far', [lx + 22, by], '#cfcfcf');
      if (greyed) write(g, `next T = ${fmt(rows[stop].before * (1 - rows[stop].a))} < 10⁻⁴: stop`, [lx + 90, by], ORANGE, 'left', 12, '700');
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
          arrow(g, [[from[0] + 2.2 * s, from[1]], [from[0] + 2.2 * s + 0.55 * U, from[1]]], BLUE, 2.5);
          label(g, 'gradient > τₚₒₛ', [from[0] + 2.2 * s, from[1] - 2.2 * s - 4], BLUE, 'left', hw / 2 + 0.14 * U - 6);
        }
        if (phase > 0) write(g, 'copy: same size', [copy[0], copy[1] + 2 * s + 12], '#cfcfcf', 'center');
      } else {
        const big = { sx: 0.5 * U, sy: 0.3 * U, rot: 0.3 }, c = P(0, 0);
        if (phase === 0) {
          blob(g, c, big.sx, big.sy, big.rot, warm, 0.8); ring(g, c, 2 * big.sx, 2 * big.sy, big.rot, rgba(warm), 1.2);
          arrow(g, [[c[0], c[1]], [c[0] + 0.12 * U, c[1] - 0.48 * U]], BLUE, 2.5);
          label(g, 'gradient > τₚₒₛ', [c[0] + 0.12 * U, c[1] - 0.48 * U - 12], BLUE, 'center', hw - 8);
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
    arrow(g, [[k2, ky], [k2 + 18, ky]], BLUE, 2); write(g, 'view-space positional gradient', [k2 + 24, ky], '#cfcfcf');
  };
}

/** The scene of the MVS figure, from above, in scene units: x to the right, y toward the new Camera. */
const STEM: [Pt, Pt] = [[-0.85, 0.05], [-0.15, -0.15]], PANEL: [Pt, Pt] = [[0.15, -0.5], [0.85, -0.4]], WALL_Y = -0.95;
const STEM_C: RGB = [0.42, 0.72, 0.15], PANEL_C: RGB = [0.72, 0.8, 0.9], WALL_C: RGB = [0.5, 0.38, 0.28], GHOST_C: RGB = [0.98, 0.88, 0.45];
const along = ([a, b]: [Pt, Pt], s: number): Pt => [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])];
const angleOf = ([a, b]: [Pt, Pt]) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const NEW_CAM: Pt = [0, 1.45], PIXELS = 20, SPREAD = 0.48;
const PHOTO_CAMS: Pt[] = [25, 52, 128, 155].map(a => [1.32 * cos((a * PI) / 180), -0.2 + 1.32 * sin((a * PI) / 180)]);

interface Disc { at: Pt; r: number; c: RGB }
interface Splat2 { at: Pt; sx: number; sy: number; rot: number; o: number; c: RGB }

/** Direction of pixel k of the new Camera, which looks toward −y. */
function pixelRay(k: number): Pt {
  const u = -SPREAD + ((k + 0.5) / PIXELS) * 2 * SPREAD, n = Math.hypot(u, 1);
  return [u / n, -1 / n];
}
/** The colour of the first disc along each pixel's ray, the wall where none is hit, and how far the ray goes. */
function castDiscs(discs: Disc[]) {
  return Array.from({ length: PIXELS }, (_, k) => {
    const d = pixelRay(k);
    let best = (WALL_Y - NEW_CAM[1]) / d[1], c = WALL_C;
    for (const q of discs) {
      const ex = q.at[0] - NEW_CAM[0], ey = q.at[1] - NEW_CAM[1], t = ex * d[0] + ey * d[1], perp = Math.abs(ex * d[1] - ey * d[0]);
      if (perp < q.r && t > 0 && t < best) { best = t; c = q.c; }
    }
    return { c, reach: best };
  });
}
/** α-blending of 2D Gaussians along each ray, nearest first; α of a Gaussian is its opacity times its peak along the ray. */
function castSplats(splats: Splat2[]) {
  return Array.from({ length: PIXELS }, (_, k) => {
    const d = pixelRay(k), hits = splats.map(q => {
      const [a, b, dd] = covariance(q.sx, q.sy, q.rot), det = a * dd - b * b, A = dd / det, B = -b / det, D = a / det;
      const e: Pt = [NEW_CAM[0] - q.at[0], NEW_CAM[1] - q.at[1]], Ae: Pt = [A * e[0] + B * e[1], B * e[0] + D * e[1]], Ad: Pt = [A * d[0] + B * d[1], B * d[0] + D * d[1]];
      const dAd = d[0] * Ad[0] + d[1] * Ad[1], dAe = d[0] * Ae[0] + d[1] * Ae[1], m2 = e[0] * Ae[0] + e[1] * Ae[1] - (dAe * dAe) / dAd;
      return { t: -dAe / dAd, a: min(0.99, q.o * exp(-0.5 * m2)), c: q.c };
    }).filter(hh => hh.t > 0 && hh.a > 1 / 255).sort((p, q) => p.t - q.t);
    let T = 1, reach = (WALL_Y - NEW_CAM[1]) / d[1];
    const c = [0, 0, 0];
    for (const hh of hits) {
      for (let j = 0; j < 3; j++) c[j] += hh.c[j] * hh.a * T;
      T *= 1 - hh.a;
      if (T < 0.5 && reach === (WALL_Y - NEW_CAM[1]) / d[1]) reach = hh.t;
    }
    return { c: c.map((v, j) => v + T * WALL_C[j]) as RGB, reach };
  });
}
const wrong = (a: RGB, b: RGB) => max(...a.map((v, j) => Math.abs(v - b[j]))) > 0.2;

/** Section 2, the third trouble: MVS points keep the holes and ghosts of their geometry; Gaussians from sparse SfM points are added and removed where the photos call for it. Scripted, not optimized. */
export function mvsFigure() {
  const r = seeded(7), jit = () => (r() - 0.5) * 0.04, LAST = 1500, SPEED = 100;
  const TRUE = [...Array.from({ length: 80 }, (_, i) => ({ at: along(STEM, i / 79), r: 0.02, c: STEM_C })), ...Array.from({ length: 80 }, (_, i) => ({ at: along(PANEL, i / 79), r: 0.025, c: PANEL_C }))];
  // MVS found the textured half of the stem only, and matched a highlight on the shiny panel as geometry in front of it.
  const MVS: Disc[] = [
    ...Array.from({ length: 28 }, (_, i) => ({ at: [-1.15 + (2.3 * i) / 27 + jit(), WALL_Y + jit() / 2] as Pt, r: 0.035, c: WALL_C })),
    ...Array.from({ length: 12 }, (_, i) => { const p = along(STEM, (0.45 * i) / 11); return { at: [p[0] + jit(), p[1] + jit()] as Pt, r: 0.03, c: STEM_C }; }),
    ...Array.from({ length: 16 }, (_, i) => { const p = along(PANEL, i / 15); return { at: [p[0] + jit(), p[1] + jit()] as Pt, r: 0.03, c: PANEL_C }; }),
    ...Array.from({ length: 9 }, () => ({ at: [0.5 + (r() - 0.5) * 0.2, -0.1 + (r() - 0.5) * 0.14] as Pt, r: 0.03, c: GHOST_C })),
  ];
  const truth = castDiscs(TRUE), mvsImage = castDiscs(MVS);
  // The Gaussians on the right: [born, gone] in iterations, where they start and end, and how their opacity changes.
  type Track = { born: number; gone: number; from: Pt; to: Pt; sx: number; sy: number; rot: number; o: (it: number) => number; c: RGB };
  const sr = angleOf(STEM), pr = angleOf(PANEL), solid = () => 0.95;
  const fade = (it: number) => 0.8 * max(0.004, 1 - max(0, it - 200) / 800);
  const TRACKS: Track[] = [
    ...Array.from({ length: 7 }, (_, i) => ({ born: 0, gone: Infinity, from: [-1.05 + 0.35 * i, WALL_Y] as Pt, to: [-1.05 + 0.35 * i, WALL_Y] as Pt, sx: 0.2, sy: 0.04, rot: 0, o: solid, c: WALL_C })),
    { born: 0, gone: 300, from: along(STEM, 0.22), to: along(STEM, 0.22), sx: 0.14, sy: 0.14, rot: 0, o: () => 0.7, c: STEM_C },
    { born: 300, gone: Infinity, from: along(STEM, 0.15), to: along(STEM, 0.1), sx: 0.1, sy: 0.03, rot: sr, o: solid, c: STEM_C },
    { born: 300, gone: Infinity, from: along(STEM, 0.3), to: along(STEM, 0.3), sx: 0.1, sy: 0.03, rot: sr, o: solid, c: STEM_C },
    { born: 600, gone: Infinity, from: along(STEM, 0.3), to: along(STEM, 0.5), sx: 0.1, sy: 0.03, rot: sr, o: solid, c: STEM_C },
    { born: 900, gone: Infinity, from: along(STEM, 0.5), to: along(STEM, 0.7), sx: 0.1, sy: 0.03, rot: sr, o: solid, c: STEM_C },
    { born: 1200, gone: Infinity, from: along(STEM, 0.7), to: along(STEM, 0.86), sx: 0.1, sy: 0.03, rot: sr, o: solid, c: STEM_C },
    { born: 0, gone: Infinity, from: along(PANEL, 0.12), to: along(PANEL, 0.12), sx: 0.12, sy: 0.025, rot: pr, o: solid, c: PANEL_C },
    { born: 0, gone: Infinity, from: along(PANEL, 0.88), to: along(PANEL, 0.88), sx: 0.12, sy: 0.025, rot: pr, o: solid, c: PANEL_C },
    { born: 500, gone: Infinity, from: along(PANEL, 0.12), to: along(PANEL, 0.37), sx: 0.12, sy: 0.025, rot: pr, o: solid, c: PANEL_C },
    { born: 700, gone: Infinity, from: along(PANEL, 0.88), to: along(PANEL, 0.63), sx: 0.12, sy: 0.025, rot: pr, o: solid, c: PANEL_C },
    { born: 0, gone: 1100, from: [0.45, -0.12], to: [0.45, -0.12], sx: 0.06, sy: 0.06, rot: 0, o: fade, c: GHOST_C },
    { born: 0, gone: 1100, from: [0.6, -0.07], to: [0.6, -0.07], sx: 0.05, sy: 0.05, rot: 0, o: fade, c: GHOST_C },
  ];
  const EVENTS: { at: number; kind: 'clone' | 'split' | 'removed'; where: Pt }[] = [
    { at: 300, kind: 'split', where: along(STEM, 0.22) },
    { at: 500, kind: 'clone', where: along(PANEL, 0.37) },
    { at: 600, kind: 'clone', where: along(STEM, 0.5) },
    { at: 700, kind: 'clone', where: along(PANEL, 0.63) },
    { at: 900, kind: 'clone', where: along(STEM, 0.7) },
    { at: 1100, kind: 'removed', where: [0.52, -0.1] },
    { at: 1200, kind: 'clone', where: along(STEM, 0.86) },
  ];
  const NOW = [
    'Left: the MVS points miss part of the thin stem and put a ghost in front of the shiny panel, and they never change. Right: only a few SfM points, as small Gaussians. Press Play.',
    'Adaptive density control clones and splits Gaussians where the photos show missing detail, while the ghost Gaussians fade until they are removed.',
    'The Gaussians now cover the stem and the ghost is gone, so the new Camera’s image matches the true one; the MVS points still show the hole and the ghost.',
  ];
  let it = 0, running = false;
  const button = () => ($('mvsPlay').textContent = running ? 'Pause' : it >= LAST ? 'Again' : 'Play');
  $('mvsPlay').onclick = () => { if (it >= LAST) it = 0; running = !running; button(); };
  $('mvsReset').onclick = () => { it = 0; running = false; button(); };
  button();

  return (dt: number) => {
    if (running) { it = min(LAST, it + dt * SPEED); if (it >= LAST) { running = false; button(); } }
    const state = it === 0 ? 0 : it < LAST ? 1 : 2;
    if ($('mvsNow').textContent !== NOW[state]) $('mvsNow').textContent = NOW[state];
    const splats: Splat2[] = TRACKS.filter(q => it >= q.born && it < q.gone).map(q => {
      const m = ease((it - q.born) / 200);
      return { at: [q.from[0] + (q.to[0] - q.from[0]) * m, q.from[1] + (q.to[1] - q.from[1]) * m], sx: q.sx, sy: q.sy, rot: q.rot, o: q.o(it), c: q.c };
    });
    const gsImage = castSplats(splats), passed = EVENTS.filter(e => it >= e.at);
    const { g, w, h } = canvas('mvsFig'), hw = (w - 14) / 2, top = 44, K = min(hw / 2.7, (h - 184 - 2 * min(16, (hw - 46) / PIXELS - 1)) / 2.6), sceneB = top + 2.6 * K;
    g.strokeStyle = '#333'; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 46); g.stroke();
    for (const side of [0, 1]) {
      const x0 = side * (hw + 14), cx = x0 + hw / 2, mvs = side === 0, P = ([x, y]: Pt): Pt => [cx + x * K, top + (y + 1.05) * K];
      label(g, mvs ? 'Points from MVS, fixed' : '3D Gaussians from SfM points', [cx, 14], mvs ? GREY : WHITE, 'center', hw - 6);
      write(g, mvs ? 'MVS: multi-view stereo' : 'with adaptive density control', [cx, 31], GREY, 'center', 11, '', hw - 6);
      const image = mvs ? mvsImage : gsImage;
      g.save(); g.beginPath(); g.rect(x0, top - 4, hw, sceneB - top + 8); g.clip();
      // the rays of the wrong pixels, up to what they hit
      image.forEach(({ c, reach }, k) => {
        if (!wrong(c, truth[k].c)) return;
        const d = pixelRay(k);
        line(g, [P(NEW_CAM), P([NEW_CAM[0] + d[0] * reach, NEW_CAM[1] + d[1] * reach])], 'rgba(224,102,47,.55)', 1.2);
      });
      const edge = (s: number): Pt => [NEW_CAM[0] + s * ((WALL_Y - NEW_CAM[1]) / -1), WALL_Y];
      line(g, [P(edge(-SPREAD)), P(NEW_CAM), P(edge(SPREAD))], 'rgba(118,185,0,.5)', 1);
      for (const seg of [STEM, PANEL]) line(g, [P(seg[0]), P(seg[1])], 'rgba(255,255,255,.35)', seg === STEM ? 3 : 4, [4, 3]);
      line(g, [P([-1.3, WALL_Y]), P([1.3, WALL_Y])], 'rgba(255,255,255,.35)', 3, [4, 3]);
      if (mvs) for (const q of MVS) dot(g, P(q.at), max(1.8, K * 0.025), rgba(q.c));
      else for (const q of splats) blob(g, P(q.at), q.sx * K, q.sy * K, q.rot, q.c, q.o);
      for (const c of [...PHOTO_CAMS, NEW_CAM]) {
        const a = Math.atan2(-0.2 - c[1], -c[0]), p = P(c), s = 7;
        g.fillStyle = c === NEW_CAM ? GREEN : '#d4d4d4'; g.beginPath();
        g.moveTo(p[0] + cos(a) * s, p[1] + sin(a) * s); g.lineTo(p[0] + cos(a + 2.4) * s, p[1] + sin(a + 2.4) * s); g.lineTo(p[0] + cos(a - 2.4) * s, p[1] + sin(a - 2.4) * s); g.fill();
      }
      if (mvs) {
        // the hole along the stem and the ghost in front of the panel, each with a line down to its name
        line(g, [P(along(STEM, 0.48)), P(STEM[1])], ORANGE, 3, [4, 3]);
        g.strokeStyle = ORANGE; g.lineWidth = 2; g.beginPath(); g.arc(...P([0.5, -0.1]), 0.17 * K, 0, 2 * PI); g.stroke();
        line(g, [P([-0.5, -0.03]), P([-0.68, 0.46])], ORANGE, 1.2);
        line(g, [P([0.5, 0.07]), P([0.68, 0.46])], ORANGE, 1.2);
        // in a narrow panel each name takes two lines, so that the two do not meet
        const wide = hw > 260;
        for (const [name, x] of [['under-', -0.72], ['over-', 0.72]] as const) {
          const p = P([x, 0.58]);
          if (wide) label(g, `${name}reconstruction`, p, ORANGE, 'center', hw * 0.48);
          else {
            let px = 13; g.font = font(px, '700');
            while (px > 9 && g.measureText(t('reconstruction')).width > hw * 0.36) g.font = font(--px, '700');
            g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#111'; g.fillStyle = ORANGE;
            [[name, -px * 0.55], ['reconstruction', px * 0.55]].forEach(([s, dy]) => { g.strokeText(t(s as string), p[0], p[1] + +dy); g.fillText(t(s as string), p[0], p[1] + +dy); });
          }
        }
      } else for (const e of passed) {
        if (it - e.at > 150) continue;
        const p = P(e.where);
        label(g, e.kind === 'removed' ? 'α → 0: removed' : e.kind, [p[0], p[1] + (e.kind === 'removed' ? 0.3 * K : -0.2 * K)], GREEN, 'center', hw * 0.5);
      }
      g.restore();
      // counts, then the new Camera's image against the true one, wrong pixels outlined
      const count = (k: string) => passed.filter(e => e.kind === k).length * (k === 'removed' ? 2 : 1);
      if (mvs) write(g, `${MVS.length} MVS points, never changed`, [cx, sceneB + 12], '#cfcfcf', 'center', 12, '', hw - 6);
      else {
        write(g, `iteration ${Math.round(it)} · ${splats.length} Gaussians`, [cx, sceneB + 12], '#cfcfcf', 'center', 12, '', hw - 6);
        write(g, `${count('clone')} cloned · ${count('split')} split · ${count('removed')} removed`, [cx, sceneB + 27], '#cfcfcf', 'center', 12, '', hw - 6);
      }
      const sx = x0 + 40, cell = (hw - 46) / PIXELS, rh = min(16, cell - 1), ry = h - 82 - 2 * rh;
      write(g, 'The new Camera’s image', [sx, ry], GREY, 'left', 11, '', hw - 46);
      [['true', truth], ['drawn', image]].forEach(([name, row], j) => {
        const y = ry + 10 + j * (rh + 5);
        write(g, name as string, [x0 + 4, y + rh / 2], GREY, 'left', 11);
        (row as typeof truth).forEach(({ c }, k) => {
          g.fillStyle = rgba(c); g.fillRect(sx + k * cell, y, cell - 1, rh);
          if (j && wrong(c, truth[k].c)) { g.strokeStyle = ORANGE; g.lineWidth = 2; g.strokeRect(sx + k * cell - 0.5, y - 1, cell, rh + 2); }
        });
      });
    }
    // the key, under both halves
    const k1 = h - 30, k2 = h - 13;
    let x = 8;
    const item = (draw: (x: number, y: number) => void, text: string, y: number) => {
      draw(x, y); write(g, text, [x + 20, y], '#cfcfcf', 'left', 11);
      g.font = font(11); x += 20 + g.measureText(t(text)).width + 14;
    };
    item((a, y) => line(g, [[a, y], [a + 15, y]], 'rgba(255,255,255,.6)', 2, [4, 3]), 'true shape', k1);
    item((a, y) => { g.fillStyle = '#d4d4d4'; g.beginPath(); g.moveTo(a + 7, y - 6); g.lineTo(a + 13, y + 5); g.lineTo(a + 1, y + 5); g.fill(); }, 'photo Camera', k1);
    item((a, y) => { g.fillStyle = GREEN; g.beginPath(); g.moveTo(a + 7, y - 6); g.lineTo(a + 13, y + 5); g.lineTo(a + 1, y + 5); g.fill(); }, 'new Camera', k1);
    x = 8;
    item((a, y) => { g.strokeStyle = ORANGE; g.lineWidth = 2; g.strokeRect(a + 2, y - 5, 10, 10); }, 'wrong pixel, and its ray', k2);
    item((a, y) => dot(g, [a + 7, y], 2.5, rgba(STEM_C)), 'MVS point', k2);
    item((a, y) => blob(g, [a + 7, y], 3, 3, 0, STEM_C, 0.9), '3D Gaussian', k2);
  };
}
