/** Switches the figure panel as the text scrolls, and connects its controls. */
import loadMujoco from '@mujoco/mujoco';
import { $, input } from '../../lib/dom';
import { num } from '../../lib/format';
import { t } from '../../lib/i18n';
import { runStage } from '../../lib/stage';
import { METHODS } from './integrators';
import { FIXED, SHAKE, createPair, type Comparison } from './robots';
import { FALL_DTS, FALL_END, drawEnergy, drawFall, drawLeg, drawOrder, hover } from './scenes';
import { DTS, sim } from './simulation';
import { hideTip, key } from './tip';
import { drawWheel, listWheel, type WheelSet } from './wheel';
import './zh';

/** The panel of each `data-step` of the text. */
const PANELS = ['robots', 'fall', 'wheel', 'wheel', 'tangentPanel', 'leg', 'order', 'robots'];
const IMPLICIT = 4, FIX = 8;
let fallen = 0, wheel: WheelSet = 'late', shown: Comparison = SHAKE;
let pair: ReturnType<typeof createPair> | undefined;

/** Midpoint has no button: the text compares the other three. */
const COMPARED = METHODS.filter(m => sim.shown.has(m));
const buttons = COMPARED.map(m => {
  const b = document.createElement('button'), name = document.createElement('span'), output = document.createElement('output');
  name.textContent = t(m.name);
  b.append(key(m), name, output);
  b.onclick = () => { if (!sim.shown.delete(m)) sim.shown.add(m); legend(); };
  $('methods').append(b);
  return { b, output };
});
const legend = () => buttons.forEach(({ b }, i) => b.setAttribute('aria-pressed', String(sim.shown.has(COMPARED[i]))));

const setFall = () => { $('bdtv').textContent = FALL_DTS[+input('bdt').value] * 1000 + ' ms'; fallen = FALL_END; };
const setDt = () => { sim.dt = DTS[+input('dt').value]; $('dtv').textContent = `${sim.dt * 1000} ms`; sim.restart(); };
$('bdt').oninput = setFall;
$('dt').oninput = setDt;
$('wdt').oninput = () => listWheel(wheel);
$('again').onclick = () => { fallen = 0; };
$('restart').onclick = () => sim.restart();
for (const id of ['orderPlot', 'energy'] as const) {
  $(id).addEventListener('pointermove', e => { hover[id] = { x: e.clientX - $(id).getBoundingClientRect().left, cx: e.clientX, cy: e.clientY }; });
  $(id).addEventListener('pointerleave', () => { hover[id] = null; hideTip(); });
}
addEventListener('scroll', () => { hover.orderPlot = hover.energy = null; hideTip(); }, { passive: true });
setFall();
setDt();
legend();

runStage(PANELS, {
  robots: passed => pair?.draw(passed),
  fall: passed => { fallen = Math.min(FALL_END, fallen + passed / 10); drawFall(fallen); },
  wheel: () => drawWheel(wheel),
  tangentPanel: () => {},
  order: drawOrder,
  leg: passed => {
    sim.owed = Math.min(0.1, sim.owed + passed);
    sim.catchUp();
    buttons.forEach(({ output }, i) => { const run = sim.runs[METHODS.indexOf(COMPARED[i])]; output.textContent = run.dead ? t('failed') : num(run.worst); });
    drawLeg();
    drawEnergy();
  },
}, n => {
  hideTip();
  if (PANELS[n - 1] === 'robots') { shown = n === FIX ? FIXED : SHAKE; pair?.show(shown); }
  if (PANELS[n - 1] === 'wheel') { wheel = n === IMPLICIT ? 'implicit' : 'late'; listWheel(wheel); }
  if (PANELS[n - 1] === 'fall') fallen = 0;
  if (PANELS[n - 1] === 'leg') sim.restart();
});

try {
  pair = createPair(await loadMujoco());
  pair.show(shown);
  $('msg').remove();
} catch (e) {
  $('msg').textContent = t('The simulation could not start. Reload the page, or try another browser.');
  throw e;
}
