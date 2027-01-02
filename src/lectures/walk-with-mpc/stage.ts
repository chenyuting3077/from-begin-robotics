/** Connects the sections of the lecture Walk with MPC to their figures. */
import type { MainModule } from '@mujoco/mujoco';
import { runStage } from '../../lib/stage';
import { allFigure, feedFigure, gaitFigure, goalFigure, ikFigure, pushFigure } from './panels';
import { mujoco } from './sim';

const figures: Record<string, (mj: MainModule) => (passed: number) => void> = {
  goalPanel: goalFigure, gaitPanel: gaitFigure, ikPanel: ikFigure, pushPanel: pushFigure, feedPanel: feedFigure, allPanel: allFigure,
};
let mj: MainModule | undefined;
mujoco().then(m => { mj = m; });
const draw: Record<string, (passed: number) => void> = {};
// each figure starts its walks when the reader first comes to it
for (const id of Object.keys(figures)) draw[id] = passed => { if (mj) (draw[id] = figures[id](mj))(passed); };
runStage(Object.keys(figures), draw, () => {});
