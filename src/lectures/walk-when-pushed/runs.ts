/** The two training runs behind this lecture's policy, as logged by scripts/rl/ppo.py: flat ground (lecture 9), then the randomized world. */
export const FLAT = { rounds: 1500, steps: 18_432_000, wall: 1086 };
export const RANDOM = { rounds: 2500, steps: 30_720_000, wall: 2598 };
export const RUNS = { steps: FLAT.steps + RANDOM.steps, wall: FLAT.wall + RANDOM.wall };
