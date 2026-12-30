/** The pose that the controller holds, and the program that the reader can download. */
export const CALF_LIMIT = -3.3;
/** Joint angles in actuator order: thigh, calf, wheel of the left leg, then of the right leg. */
export const TARGET = [1.27, -2.127, 0, 1.27, -2.127, 0];
/** Gains that hold the legs while the wheels balance. */
export const LEGS = { kp: 40, kd: 1 };

/** The Python program of the last section. */
export const script = (kp: number, kd: number, lean: number) => `import time

import mujoco
import mujoco.viewer
import numpy as np

# thigh, calf, wheel: left leg, then right leg
Q_TARGET = np.array([1.27, -2.127, 0.0] * 2)
KP, KD = ${LEGS.kp}, ${LEGS.kd}              # joint angles
KP_TILT, KD_TILT = ${kp}, ${kd}    # tilt of the body
LEAN = np.radians(${lean})

model = mujoco.MjModel.from_xml_path("pineapple_v0.xml")
data = mujoco.MjData(model)

# start in the target pose, with the wheels on the floor
data.qpos[7:] = Q_TARGET
mujoco.mj_forward(model, data)
data.qpos[2] += 0.07 - data.body("L_wheel_link").xpos[2]

with mujoco.viewer.launch_passive(model, data) as viewer:
    while viewer.is_running():
        start = time.time()

        # 1. read the sensors
        q, dq = data.sensordata[:6], data.sensordata[6:12]
        w, x, y, z = data.sensordata[18:22]
        tilt = np.arcsin(2 * (w * y - z * x))
        tilt_rate = data.sensordata[23]

        # 2. compute the torques
        torque = KP * (Q_TARGET - q) - KD * dq
        torque[[2, 5]] = -(KP_TILT * (LEAN - tilt) - KD_TILT * tilt_rate)

        # 3. send them to the motors, 4. simulate one step
        data.ctrl[:] = torque
        mujoco.mj_step(model, data)
        viewer.sync()

        time.sleep(max(0, model.opt.timestep - (time.time() - start)))
`;
