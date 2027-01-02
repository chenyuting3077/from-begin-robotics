/** Connects the sections of the walking lecture to their figures. */
import { $ } from '../../lib/dom';
import { runStage } from '../../lib/stage';
import { fallFigure, planFigure, pressureFigure, speedFigure, swingFigure, timingFigure } from './panels';
import { areaFigure } from './areaPanel';
import { createWalkPanel } from './walkPanel';
import './zh';

const TEST = 10, walking = createWalkPanel();
runStage(
  ['walkPanel', 'timingPanel', 'pressurePanel', 'areaPanel', 'fallPanel', 'speedPanel', 'planPanel', 'errorPanel', 'swingPanel', 'walkPanel'],
  { walkPanel: walking.draw, timingPanel: timingFigure(), pressurePanel: pressureFigure(), areaPanel: areaFigure(), fallPanel: fallFigure(), speedPanel: speedFigure(), planPanel: planFigure(false), errorPanel: planFigure(true), swingPanel: swingFigure() },
  section => {
    $('first').hidden = section === TEST;
    $('test').hidden = section !== TEST;
    if (section === 1 || section === TEST) walking.open(section === TEST);
  },
);
