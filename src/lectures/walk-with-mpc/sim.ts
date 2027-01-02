/** Walks that run in the page at a chosen speed, restart by themselves, and keep going a moment after a fall. Usage: const r = runner(options, { speed: 0.5 }); r.advance(passed) */
import loadMujoco, { type MainModule } from '@mujoco/mujoco';
import { createWalk, type Options } from './loop';

let engine: Promise<MainModule> | undefined;
export const mujoco = () => (engine ??= loadMujoco());

/** Seconds of a fall shown before the walk starts again. */
const AFTER_FALL = 1.2;

let paused = false;
addEventListener('click', e => { if ((e.target as HTMLElement).matches('.panel canvas.pause')) paused = !paused; });

/** A walk with `options` that `advance` moves on by `speed` times the time passed, starting again after `length` seconds, or soon after a fall unless `hold`. The first `skip` seconds are run as fast as the computer can. */
export function runner(mj: MainModule, options: Options, { speed = 1, length = Infinity, hold = false, skip = 0 } = {}) {
  let walk = createWalk(mj, options), fellAt = 0, owed = 0;
  const restart = () => { walk.duck.delete(); walk = createWalk(mj, options); fellAt = 0; owed = 0; };
  return {
    get walk() { return walk; },
    restart,
    /** Moves the walk on; at most 30 ms of computer time per call, so a slow computer plays slower instead of freezing. */
    advance(passed: number) {
      if (paused) return;
      owed = walk.time < skip ? Infinity : Math.min(owed + passed * speed, 0.1);
      const step = walk.duck.model.opt.timestep, start = performance.now();
      while (owed >= step && performance.now() - start < 30) {
        owed -= step;
        if (!walk.fell) { walk.tick(); if (walk.fell) fellAt = walk.time; }
        else if (hold || walk.time < fellAt + AFTER_FALL) walk.coast();
        else { restart(); return; }
        if (walk.time > length) { restart(); return; }
        if (owed === Infinity && walk.time >= skip) owed = 0;
      }
    },
  };
}
