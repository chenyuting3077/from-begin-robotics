# Open Duck Mini v2 for lectures 9 and 10

`duck.xml` is made from the robot files of [Open Duck Mini](https://github.com/apirrone/Open_Duck_Mini/tree/b23317a485b3cec7d8417f352478778b3475173c/mini_bdx/robots/open_duck_mini_v2) by Antoine Pirrone and contributors, licensed under Apache-2.0 (see `LICENSE`), by `scripts/rl/build_duck.py`.

Changes: the meshes have fewer triangles and are written into the file; the electronics, bearings and servo horns are left out of the drawing (their masses stay); the antennas are fixed; only the soles touch the ground, plus a box around the trunk that catches a fall; the joints and motors get the numbers of the STS3215 servo used by the [NTUT MuJoCo course](https://github.com/morrisx28/mujoco_course/tree/53f7390/final); a floor and the simulation options are added.

The `.bin` files are policies trained on this model with `scripts/rl/ppo.py`, in half precision (`scripts/rl/export.py`); `episode.json` and `curve.json` come from the same training run.
