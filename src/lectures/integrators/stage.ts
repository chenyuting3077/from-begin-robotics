/** Switches the figure panel as the text scrolls, and connects its controls. */
import loadMujoco from '@mujoco/mujoco';
import { $, input } from '../../lib/dom';
import { num } from '../../lib/format';
import { t } from '../../lib/i18n';
import { runStage } from '../../lib/stage';
import { REFERENCE, chosenStep, createReplay, drawCalf, listStep } from './calf';
import { FIXES, drawFixes, showFix } from './fixes';
import { METHODS } from './integrators';
import { SHAKE, createPair } from './robots';
import { drawEnergy, drawLeg, drawOrder, hover } from './scenes';
import { DTS, sim } from './simulation';
import { hideTip, key } from './tip';
import { drawWheel, listWheel, type WheelSet } from './wheel';
import './zh';

/** The panel of each `data-step` of the text. */
const PANELS = ['robots', 'calf', 'oneStep', 'wheel', 'wheel', 'tangentPanel', 'leg', 'order', 'fixes', 'fixes'];
const IMPLICIT = 5, SMALLER = 9;
let wheel: WheelSet = 'late';
let pair: ReturnType<typeof createPair> | undefined, replay: ReturnType<typeof createReplay> | undefined, fixes: ReturnType<typeof createReplay> | undefined;

/** Midpoint and RK4 have no button: section 6 introduces them. */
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

const setDt = () => { sim.dt = DTS[+input('dt').value]; $('dtv').textContent = `${sim.dt * 1000} ms`; sim.restart(); };
$('cdt').oninput = () => { listStep(); replay?.restart(); };
$('dt').oninput = setDt;
$('wdt').oninput = () => listWheel(wheel);
$('restart').onclick = () => sim.restart();
for (const id of ['orderPlot', 'energy'] as const) {
  $(id).addEventListener('pointermove', e => { hover[id] = { x: e.clientX - $(id).getBoundingClientRect().left, cx: e.clientX, cy: e.clientY }; });
  $(id).addEventListener('pointerleave', () => { hover[id] = null; hideTip(); });
}
addEventListener('scroll', () => { hover.orderPlot = hover.energy = null; hideTip(); }, { passive: true });
listStep();
setDt();
legend();

runStage(PANELS, {
  robots: passed => pair?.draw(passed),
  calf: passed => {
    if (!pair) return;
    replay ??= createReplay(['calfA', 'calfB']);
    const reference = pair.track(REFERENCE), run = pair.track(chosenStep());
    drawCalf(run, reference, replay.draw(passed, [reference, run]));
  },
  fixes: passed => {
    if (!pair) return;
    fixes ??= createReplay(['fixView0', 'fixView1', 'fixView2']);
    const tracks = FIXES.map(({ h, late }) => pair!.track(h, !late));
    drawFixes(tracks, fixes.draw(passed, tracks));
  },
  wheel: () => drawWheel(wheel),
  oneStep: () => {},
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
  if (PANELS[n - 1] === 'robots') pair?.show(SHAKE);
  if (PANELS[n - 1] === 'fixes') { showFix(n === SMALLER ? 1 : 2); fixes?.restart(); }
  if (PANELS[n - 1] === 'wheel') { wheel = n === IMPLICIT ? 'implicit' : 'late'; listWheel(wheel); }
  if (PANELS[n - 1] === 'calf') replay?.restart();
  if (PANELS[n - 1] === 'leg') sim.restart();
  // section 1 is short: a higher line would switch its figure away while it is read
}, 0.35);

try {
  pair = createPair(await loadMujoco());
  pair.show(SHAKE);
  $('msg').remove();
} catch (e) {
  $('msg').textContent = t('The simulation could not start. Reload the page, or try another browser.');
  throw e;
}
