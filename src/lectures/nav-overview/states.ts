/** The lifecycle state machine as a static SVG for the text of section 8. Usage: <Svg figure={lifecycle(lang)} /> */
import { t, type Lang } from '../../lib/i18n';
import { arrow, pen, type Figure } from '../../lib/svg';
import { ACTIVE, INACTIVE, QUIET, UNCONFIGURED } from './colors';
import './zh';

export function lifecycle(lang: Lang = 'en'): Figure {
  const p = pen(), w = 136, h = 56, top = 40, xs = [78, 300, 522], fills = [UNCONFIGURED, INACTIVE, ACTIVE];
  ['unconfigured', 'inactive', 'active'].forEach((name, k) => {
    const x = xs[k];
    p.add('rect', { x: x - w / 2, y: top, width: w, height: h, rx: 10, fill: '#111', stroke: k === 0 ? INACTIVE : fills[k], 'stroke-width': 1.5 });
    // the same marks as the state columns of the section 8 figure
    p.dot([x - w / 2 + 18, top + h / 2], 6, { fill: fills[k], ...(k === 0 ? { stroke: INACTIVE, 'stroke-width': 1.5 } : {}) });
    p.add('text', { x: x + 9, y: top + h / 2 + 5 }, name);
  });
  const lanes = [[top + 17, 'configure', 'activate'], [top + h - 17, 'cleanup', 'deactivate']] as const;
  lanes.forEach(([y, a, b], forward) => [a, b].forEach((name, gap) => {
    const l = xs[gap] + w / 2 + 6, r = xs[gap + 1] - w / 2 - 6, mid = (l + r) / 2;
    if (forward === 0) arrow(p, [l, y], [r, y], QUIET, 2); else arrow(p, [r, y], [l, y], QUIET, 2);
    p.small(mid, forward === 0 ? top - 8 : top + h + 20, name);
  }));
  return { viewBox: '0 0 600 124', body: p.markup(), label: t('The three lifecycle states in a row, unconfigured, inactive and active. configure and activate lead right, from unconfigured to inactive and from inactive to active; deactivate and cleanup lead back left.', lang) };
}
