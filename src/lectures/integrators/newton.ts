/** The interactive figure that explains Newton's method. */
import { $ } from '../../lib/dom';
import { num, signed } from '../../lib/format';
import { GREEN } from '../../lib/colors';
import { t } from '../../lib/i18n';
import { pen, spread, type Point } from '../../lib/svg';
import { METHODS } from './integrators';
import './zh';

const TANGENT = METHODS[3].color;

/** The Backward Euler residual of v' = -3v³ with v = 1 and h = 1. */
function tangentFigure() {
  const res = (x: number) => 1 - 3 * x ** 3 - x, slope = (x: number) => -1 - 9 * x * x;
  const X = (x: number) => 60 + 420 * x, Y = (r: number) => 102 - 85 * r, guesses = [1];
  for (let x = 1; Math.abs(res(x)) > 1e-4; ) { x -= res(x) / slope(x); guesses.push(x); }
  let n = 0;

  const show = () => {
    const p = pen(), x = guesses[n], next: number | undefined = guesses[n + 1], last = next === undefined;
    p.line([X(0), 10], [X(0), 370], { stroke: '#555' });
    p.line([X(0), Y(0)], [X(1.08), Y(0)], { stroke: '#777' });
    [1, 0, -1, -2, -3].forEach(r => p.small(X(0) - 8, Y(r) + 4, signed(r), 'end'));
    [0, 0.5, 1].forEach(v => p.small(X(v), 390, v));
    p.small(X(0.5), 412, t('guess'));
    p.small(X(0) + 10, 360, t('residual r'), 'start');
    p.polyline(spread(0, 40 / 39, 40).map((v): Point => [X(v), Y(res(v))]), { stroke: '#8a8a8a', 'stroke-width': 5, opacity: 0.6 });
    if (last) {
      p.small(X(x) + 4, Y(0) - 12, 'r = 0', 'start', 'g');
      p.dot([X(x), Y(0)], 7, { fill: 'none', stroke: GREEN, 'stroke-width': 2.5 });
    } else {
      p.line([X(x), Y(0)], [X(x), Y(res(x))], { stroke: '#fff', 'stroke-dasharray': '3 4' });
      p.line([X(x), Y(res(x))], [X(next), Y(0)], { stroke: TANGENT, 'stroke-width': 2.5 });
      p.dot([X(x), Y(res(x))], 5, { fill: '#fff' });
      p.dot([X(next), Y(0)], 5, { fill: TANGENT });
      p.small(X(next) + 2, Y(0) - 12, t('next guess'), 'start');
    }
    $('newtonFig').innerHTML = p.markup();
    $('newtonRows').innerHTML = guesses
      .map((v, k) => `<tr><th>${k + 1}</th><td class="num">${k > n ? '&nbsp;' : v.toFixed(4)}</td><td class="num">${k > n ? '' : num(res(v))}</td></tr>`)
      .join('');
    $('newtonNext').textContent = last ? t('Start again') : t('Next guess');
  };
  $('newtonNext').onclick = () => { n = (n + 1) % guesses.length; show(); };
  show();
}

tangentFigure();
