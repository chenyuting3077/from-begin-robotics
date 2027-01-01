/** Switches the figure panel as the text scrolls, and connects the robot to its height slider. */
import { $, input } from '../../lib/dom';
import { t } from '../../lib/i18n';
import { markSection } from '../../lib/stage';
import { drawTorque } from '../../lib/torqueBars';
import { cartpoleFigure, conditionFigure, hessianFigure, lineSearchFigure, newtonFigure, robotResidual, steps } from './panels';
import { createRobotView } from './robotView';
import type { Result } from './kkt';
import { solveStanding } from './standing';
import './zh';

/** The panel of each section, in order. */
const PANELS = ['robotPanel', 'conditionPanel', 'newtonPanel', 'searchPanel', 'hessianPanel', 'cartpolePanel', 'robotPanel'];
const ROBOT_RESULTS = 7, MOVE = 0.7;
let step = 0;

const drawTerrain = conditionFigure();
newtonFigure();
lineSearchFigure();
hessianFigure();
cartpoleFigure();

const view = createRobotView($('view'));
let height = 0, full: Result, gauss: Result, at = 0, from: number[] = [], moved = MOVE;
const last = () => full.path.length - 1;
const title = (gaps: boolean) => { $('robotTitle').textContent = t(at === last() ? 'All forces cancel' : gaps ? 'Blue: the gaps that are left' : 'Residual still above 10⁻⁸'); };
/** Shows iterate n of the solve; `glide` moves the robot there from the pose on screen. */
function show(n: number, glide = false) {
  if (glide) { from = full.path[at].z; moved = 0; } else moved = MOVE;
  at = n;
  const { z } = full.path[at];
  if (!glide) title(view.set(z, height, at === last()));
  drawTorque(z.slice(12, 14));
  robotResidual('robotFig', full, gauss, at);
  $('robotNow').textContent = t(at === last() ? `Solved in ${at} steps` : at ? `Guess after step ${at}, α = ${full.path[at].alpha}` : 'First guess: the reference pose');
  $('robotNow').classList.toggle('g', at === last());
  $('robotNext').textContent = t(at === last() ? 'Start again' : 'Next step');
}
function stand() {
  height = +input('height').value;
  full = solveStanding(height);
  gauss = solveStanding(height, { gaussNewton: true });
  $('heightv').textContent = `${height.toFixed(2)} m`;
  $('robotFull').textContent = steps(full);
  $('robotGauss').textContent = steps(gauss);
  show(last());
}
input('height').oninput = stand;
$('robotNext').onclick = () => (at === last() ? show(0) : show(at + 1, true));
stand();

function findStep() {
  let n = 1;
  document.querySelectorAll<HTMLElement>('[data-step]').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.55) n = +s.dataset.step!; });
  if (n === step) return;
  step = n;
  markSection(n);
  new Set(PANELS).forEach(id => { $(id).hidden = id !== PANELS[n - 1]; });
  $('charts').hidden = $('robotSolve').hidden = n !== ROBOT_RESULTS;
  show(n === ROBOT_RESULTS ? 0 : last());
}
addEventListener('scroll', findStep, { passive: true });
addEventListener('resize', findStep);
findStep();

let before = performance.now();
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  const passed = Math.min(0.1, Math.max(0, now - before) / 1000), panel = PANELS[step - 1];
  before = now;
  if (!$(panel).clientWidth) return;
  if (panel === 'robotPanel') {
    if (moved < MOVE) {
      moved = Math.min(MOVE, moved + passed);
      const part = moved / MOVE, ease = part * part * (3 - 2 * part), { z } = full.path[at];
      title(view.set(z.map((v, i) => from[i] + ease * (v - from[i])), height, part === 1 && at === last()));
    }
    view.draw();
  }
  if (panel === 'conditionPanel') drawTerrain(passed);
});
