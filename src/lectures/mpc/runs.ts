/** The walks that the figures play, each computed once, when a figure first needs it. */
import { lqrController, mpcController, run, type Controller, type Run } from './control';
import { DT, START, STEP_TIME } from './walk';

/** Every walk lasts this long (s); all play at a quarter of the real speed. */
export const SECONDS = 2.4, SLOW = 0.25;
/** The plan of MPC looks this many steps ahead, 0.5 s. */
export const N = 25;
/** The push of section 6: at 0.5 s the body gets 0.1 m/s toward the left. */
export const KICK = { t: 0.5, v: [0, 0.1] as [number, number] };
/** The moment of sections 3 to 5: the right foot has just landed. */
export const NOW = Math.round((START + STEP_TIME) / DT) * DT;

const cache = new Map<string, Run>();
const once = (key: string, make: () => Run) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key)!; };

export const lqrRun = () => once('lqr', () => run(lqrController(), SECONDS));
export const mpcRun = (n = N) => once(`mpc${n}`, () => run(mpcController({ N: n }), SECONDS));
export const clippedRun = () => once('clipped', () => run(mpcController({ N, clipped: true }), SECONDS));
export const replanRun = () => once('replan', () => run(mpcController({ N }), SECONDS, KICK));
/** One plan for the whole walk, made at the start and then only followed. */
export const followRun = () => once('follow', () => {
  const steps = Math.round(SECONDS / DT), first = mpcController({ N: steps })([0, 0, 0, 0], 0);
  const follow: Controller = (_, t) => ({ push: [first.push[Math.min(steps - 1, Math.round(t / DT))]], body: first.body });
  return run(follow, SECONDS, KICK);
});
