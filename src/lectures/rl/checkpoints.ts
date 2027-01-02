/** The policies saved during the training run of lecture 9, by round of PPO; each round is 512 ducks × 24 steps. */
export const CHECKPOINTS = [0, 10, 50, 100, 300, 1500].map(round => ({ round, file: `flat-${String(round).padStart(4, '0')}` }));
export const STEPS_PER_ROUND = 512 * 24;
