/** Connects the sections of the 3DGS overview to their figures. */
import { $ } from '../../lib/dom';
import { runStage } from '../../lib/stage';
import './zh';
import { densityFigure, tileFigure } from './mech';
import { basisFigure, projectionFigure, shExampleFigure } from './panels';
import { gradFigure, termsFigure } from './loss';
import { blobFigure, fieldFigure, gaussFigure, gridFigure, mvsFigure, rayFigure, runFigure, sfmFigure, shFigure, taskFigure } from './real';

const TROUBLES = [
  { button: 'pMvs', box: 'mvsBox', draw: mvsFigure() },
  { button: 'pRay', box: 'rayBox', draw: rayFigure() },
  { button: 'pGrid', box: 'gridBox', draw: gridFigure() },
];
let trouble = 0;
const pick = (k: number) => {
  trouble = k;
  TROUBLES.forEach((t, i) => { $(t.box).hidden = i !== k; $(t.button).setAttribute('aria-pressed', String(i === k)); });
};
TROUBLES.forEach((t, i) => { $(t.button).onclick = () => pick(i); });
pick(0);

runStage(
  ['taskPanel', 'fieldPanel', 'probPanel', 'loopPanel', 'sfmPanel', 'blobPanel', 'gaussPanel', 'shExPanel', 'basisPanel', 'shPanel', 'projPanel', 'tilePanel', 'lossPanel', 'gradPanel', 'adcPanel2', 'runPanel'],
  { taskPanel: taskFigure(), fieldPanel: fieldFigure(), blobPanel: blobFigure(), probPanel: (dt: number) => TROUBLES[trouble].draw(dt), loopPanel: () => {}, sfmPanel: sfmFigure(), gaussPanel: gaussFigure(), shExPanel: shExampleFigure(), basisPanel: basisFigure(), shPanel: shFigure(), projPanel: projectionFigure(), tilePanel: tileFigure(), lossPanel: termsFigure(), gradPanel: gradFigure(), adcPanel2: densityFigure(), runPanel: runFigure() },
  n => {
    document.querySelector('main')!.classList.add('dim');
    document.querySelectorAll<HTMLElement>('[data-step]').forEach(s => s.classList.toggle('here', +s.dataset.step! === n));
  },
  0.35,
  330,
);
