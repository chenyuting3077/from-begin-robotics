# Lecture 10 (walk-when-pushed): notes

What we trained, how we tested it, and what is not verified. Policies and data files are in `public/open-duck-rl/`; scripts in `scripts/rl/`.

## Training

- The lecture's policy (`rand-final.bin`) is fine-tuned from lecture 9's round 1500 (`flat-1500`), in the randomized world of `ppo.py --randomize`: model numbers ±20 % (pool of 1024 models, one drawn per episode), observation noise and per-episode offsets, action delay 0–2 steps, pushes 0.2–0.4 m/s every 2–4 s.
- Two runs: 1000 rounds with σ reset to 0.2 (`--init flat-1500 --std 0.2`, 1169 s), then 1500 more from its end (1429 s). Total 30.7 M steps after lecture 9; with lecture 9, 49.2 M steps and 3684 s on an 8-core laptop CPU. σ ended at about 0.21 (not at the floor).
- Tried and dropped: training from scratch in the same world (with pushes 0.3–0.6 m/s) for about 1000 rounds; at round 900 the mean action walked backwards (−0.62 m in 20 s) and σ was growing (0.47). Not tried: longer, smaller pushes, or a curriculum.

## Stress test (`scripts/rl/stress.py`, 32 ducks × 20 s, mean action, command 0.15 m/s, MuJoCo 4.2 in Python)

Ducks still up after 20 s, and mean distance of those ducks:

| world | lecture 9 | lecture 10 |
|---|---|---|
| perfect | 32, 3.02 m | 32, 3.35 m |
| noise and offsets | 31, 1.61 m | 32, 2.95 m |
| delay 0–2 steps | 11, 2.83 m | 32, 2.65 m |
| motors −20 % | 32, 2.60 m | 32, 2.91 m |
| each duck different (±20 %) | 32, 2.93 m | 32, 2.86 m |
| pushes 0.2–0.4 m/s | 21, 2.97 m | 32, 3.31 m |
| pushes 0.3–0.6 m/s | 2, 2.74 m | 26, 3.25 m |
| all of training | 4, 1.27 m | 30, 2.26 m |
| exam (noise ×2, offsets ×2, delay 0–3, ±30 %, pushes 0.3–0.6) | 0 | 9, 0.90 m |

Split by the delay each duck drew at the start (same 32 ducks, seed 3; the text quotes these):

| world | delay 0 | 1 step | 2 steps | 3 steps |
|---|---|---|---|---|
| delay, lecture 9 | 10/10 | 1/13 | 0/9 | |
| delay, lecture 10 | 10/10 | 13/13 | 9/9 | |
| all of training, lecture 9 | 4/11 | 0/11 | 0/10 | |
| all of training, lecture 10 | 11/11 | 10/11 | 9/10 | |
| exam, lecture 9 | 0/6 | 0/9 | 0/8 | 0/9 |
| exam, lecture 10 | 4/6 | 5/9 | 0/8 | 0/9 |

The exam fails on delays of 40–60 ms, longer than the 0–40 ms of training. The original course's gate asks for 90 % survival overall (final/README at 53f7390); by that rule this policy would not pass.

The lecture-10 policy overshoots the command in the perfect world (3.35 m against 3.0 m). Not investigated.

## Browser MuJoCo (WASM 4.1) against Python (4.2)

The page's own `sim.ts` and `policy.ts` under Node, 16 ducks × 20 s, mean action, no model randomization and no pushes (the harness does not do them):

| | perfect | noise, offsets, delay 0–2 |
|---|---|---|
| lecture 9 | 16/16, 3.01 m | 3/16, 1.28 m |
| lecture 10 | 16/16, 3.35 m | 16/16, 2.78 m |

Consistent with the Python numbers. The exam itself (with model randomization and pushes) was not measured in the browser build; the page runs it live.

## Unverified

- Why delay hurts lecture 9's policy most, and why the last action in the observation helps with delay: both are guesses in the text, with the check that would test them.
- That the duck "catches" a push with a step placed like a capture point: seen in the figure, not measured (no foot-placement analysis).
- Whether the per-duck parameters (section 3) add anything beyond noise, delay and pushes: on their own they do not bring down either policy, and no run without them was trained.
- The section 8 figure runs without delay, because with delay the lecture-9 policy often falls before the reader can push it.
