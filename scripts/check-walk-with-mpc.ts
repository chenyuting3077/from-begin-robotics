/** Runs the experiments that lecture 8 (walk with MPC) cites: the loop that walks, and each ingredient taken out. Usage: npx esbuild scripts/check-walk-with-mpc.ts --bundle --platform=node --format=esm --external:@mujoco/mujoco --log-level=error --outfile=/tmp/w.mjs && node /tmp/w.mjs [seconds] */
import loadMujoco from '@mujoco/mujoco';
import { createWalk, type Options } from '../src/lectures/walk-with-mpc/loop';
import { DUCK_GAIT } from '../src/lectures/walk-with-mpc/plan';
import { DEFAULT, SPACING } from '../src/lectures/walking/gait';

const mj = await loadMujoco(), seconds = +(process.argv[2] ?? 60);
const LECTURE5 = { ...DUCK_GAIT, step: DEFAULT.step, single: DEFAULT.single, double: DEFAULT.double, lift: DEFAULT.lift, spacing: SPACING };
const cases: [string, Options][] = [
  ['the loop of this lecture', {}],
  ['gait of lecture 5', { gait: LECTURE5 }],
  ['gait of lecture 5, motors without a torque limit', { gait: LECTURE5, gains: { forcerange: 100 } }],
  ['feet 16 cm apart', { gait: { ...DUCK_GAIT, spacing: 0.16 } }],
  ['free foot lifted 4 cm', { gait: { ...DUCK_GAIT, lift: 0.04 } }],
  ['IK told the planned place of the feet on the floor', { stance: false }],
  ['footholds fixed in the world', { anchor: false }],
  ['MPC starts from the measured body', { measureBody: true }],
];
for (const [name, options] of cases) {
  const walk = createWalk(mj, options), start = performance.now();
  while (walk.time < seconds && !walk.fell) walk.tick();
  const wall = (performance.now() - start) / 1000, last = walk.log.at(-1)!;
  console.log(`${name.padEnd(52)} ${walk.fell ? `fell at ${walk.fell} s` : `walked ${seconds} s`.padEnd(14)}  forward ${last.com[0].toFixed(2)} m  heading ${((last.yaw * 180) / Math.PI).toFixed(0)}°  ${(walk.time / wall).toFixed(1)}× real time`);
  walk.duck.delete();
}
