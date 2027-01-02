/** Connects the sections of the MPC lecture to their figures. */
import { runStage } from '../../lib/stage';
import { aheadFigure, allFigure, costFigure, goalFigure, lateFigure, limitFigure, predictFigure, replanFigure } from './panels';

const figures: Record<string, () => (passed: number) => void> = {
  goalPanel: goalFigure, latePanel: lateFigure, predictPanel: predictFigure, costPanel: costFigure,
  limitPanel: limitFigure, replanPanel: replanFigure, aheadPanel: aheadFigure, allPanel: allFigure,
};
const draw: Record<string, (passed: number) => void> = {};
// each figure computes its walks when the reader first comes to it
for (const id of Object.keys(figures)) draw[id] = passed => (draw[id] = figures[id]())(passed);
runStage(Object.keys(figures), draw, () => {});
