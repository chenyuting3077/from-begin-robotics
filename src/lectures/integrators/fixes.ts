/** The robot before and after each way to stop the shaking, in slow motion, with the speed that its torque uses: the figure of section 7. */
import { axes, canvas, disc, path, segment, type Box } from '../../lib/canvas';
import { GREY, YELLOW } from '../../lib/colors';
import { $ } from '../../lib/dom';
import { signed } from '../../lib/format';
import { t } from '../../lib/i18n';
import type { Point } from '../../lib/svg';
import { SPAN, type Track } from './calf';

/** The rows of the figure; `late` says that the torque uses the speed of one step ago. */
export const FIXES = [
  { name: 'before', h: 0.02, late: true },
  { name: 'smaller step', h: 0.01, late: true },
  { name: 'MuJoCo computes the torque', h: 0.02, late: false },
];

/** Dims the fix that the text is not about. */
export const showFix = (row: number) => FIXES.forEach((_, i) => $(`fix${i}`).classList.toggle('off', i > 0 && i !== row));

export function drawFixes(tracks: Track[], now: number) {
  const all = tracks.flatMap(({ speed }) => speed), LOW = Math.min(...all) - 3, HIGH = Math.max(...all) + 3;
  tracks.forEach(({ h, speed, used }, i) => {
    const { g, w, h: height } = canvas(`fixPlot${i}`), box: Box = { l: 34, r: w - 16, t: 8, b: height - 22 };
    const X = (s: number) => box.l + (s / SPAN) * (box.r - box.l), Y = (v: number) => box.t + ((HIGH - v) / (HIGH - LOW)) * (box.b - box.t);
    const step = Math.min(speed.length - 1, Math.floor(now / h + 1e-6)), { late } = FIXES[i], from = late ? Math.max(0, step - 1) : step;
    axes(g, box, [0, 100, 200, 300, 400].map((ms): [number, number] => [X(ms / 1000), ms]), [20, 0, -20, -40].filter(v => v > LOW).map(v => [Y(v), signed(v)]));
    const seen = speed.slice(0, step + 1).map((v, k): Point => [X(k * h), Y(v)]);
    path(g, { color: GREY }, seen, 2);
    g.fillStyle = GREY;
    seen.forEach(p => disc(g, p, 2.5));
    path(g, { color: YELLOW }, used.slice(0, step + 1).flatMap((v, k): Point[] => [[X(k * h), Y(v)], [X(k === step ? Math.max(now, k * h) : (k + 1) * h), Y(v)]]), 2.5);
    // the reading that the torque holds now
    g.strokeStyle = '#fff'; g.lineWidth = 1;
    segment(g, [X(now), box.t], [X(now), box.b]);
    g.fillStyle = YELLOW;
    disc(g, [X(from * h), Y(speed[from])], 5);
    $(`fixNote${i}`).textContent = t(late ? `uses the speed of ${h * 1000} ms ago · ${step} steps` : `uses the speed of now · ${step} steps`);
  });
}
