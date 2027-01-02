# Lecture 9 (rl): notes

What the course material gives, what we changed, and what we measured. The course repository is `morrisx28/mujoco_course` at commit 53f7390.

## Source of the robot model

- The course and MuJoCo Playground use an Open Duck Mini MJCF from `apirrone/Open_Duck_Playground`, which has no license file. We do not use it.
- `public/open-duck-rl/duck.xml` is rebuilt by `scripts/rl/build_duck.py` from the Apache-2.0 files of `apirrone/Open_Duck_Mini` at commit b23317a (the same commit as the duck of lecture 5): 28 meshes kept and cut to 300 faces (700 for the four large shells), inlined; collision only on the two soles plus a trunk box that only touches the floor.
- Joint and motor numbers follow the course's final (STS3215): damping 0.56, frictionloss 0.068, armature 0.027, kp 13.37, force range ±3.23 Nm.
- Check: the model stands at the home pose (trunk 0.161 m, soles 3 mm above the floor before settling); mass 2.06 kg.

## Training (flat ground)

- Own PPO and environment (`scripts/rl/ppo.py`, `scripts/rl/duck_env.py`), Python `mujoco` 4.2 with `mujoco.rollout` on 8 threads, `torch` on CPU.
- 512 ducks × 24 steps per round, 1500 rounds, 18.4 M steps; 1086 s of wall time on an 8-core laptop CPU (about 17 000 steps/s).
- The course trains with mjlab on a GPU and a reference gait; we use a gait clock term in the reward instead. Not compared.
- The untrained network with its mean action never falls (the PD servos hold the standing pose). It falls only with its random tries, so the "before training" figures and the checkpoints of section 8 run with random tries, and the captions say so.

## Measurements (cmd 0.15 m/s)

Random tries, 32 ducks × 10 s, every saved policy (`curve.json`):

| round | time before a fall (s, of 10) | distance in 10 s (m) |
|---|---|---|
| 0 | 0.86 | — |
| 10 | 6.5 | 0.13 |
| 25 | 9.0 | 0.13 |
| 50 | 10 | 0.45 |
| 100 | 10 | 1.29 |
| 300 | 10 | 1.49 |
| 1500 | 10 | 1.50 |

A duck that fell counts with the distance it walked before the fall; the mean is over all 32.

Mean action, 16 ducks × 20 s, in the browser's MuJoCo (WASM 4.1, run under Node with the page's own `sim.ts` and `policy.ts`, half-precision weights): round 1000 walks 2.99 m with no fall (3.00 m with random tries); round 0 with random tries falls after 0.6–1.4 s. Python (MuJoCo 4.2, full precision, 32 ducks) gave 3.01 m for round 400 of the same run; the same policy was not run in both.

## The episode of sections 5 and 6

Round 10 policy, random tries, seed 1: 182 steps (3.64 s), ends in a fall. G₀ = 57.9, V₀ = 27.6; V rises to about 54 at 1.58 s, then falls to −15 at the end; the advantages are negative from about 1.56 s to 3.4 s, and +12 at the last step. Chosen out of 8 seeds because the fall comes late enough to see the critic change its mind.

## Gaps

- No ablation of the gait clock: the text says so.
- The σ at the end (≈0.05) is the clamp's lower bound; whether the policy would go lower without it was not tried.
