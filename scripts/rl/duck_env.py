"""Many Open Duck Mini v2 robots on flat ground, stepped together with mujoco.rollout. Usage: env = DuckEnv(512); obs = env.reset(); obs, r, done, timeout, info = env.step(actions)"""
import copy, os
import numpy as np
import mujoco
from mujoco import rollout

XML = os.path.join(os.path.dirname(__file__), '../../public/open-duck-rl/duck.xml')
LEGS = ['left_hip_yaw', 'left_hip_roll', 'left_hip_pitch', 'left_knee', 'left_ankle',
        'right_hip_yaw', 'right_hip_roll', 'right_hip_pitch', 'right_knee', 'right_ankle']
HOME = np.array([0.002, 0.053, -0.63, 1.368, -0.784, -0.003, -0.065, 0.635, 1.379, -0.796])
ACTION_SCALE, DECIMATION, PERIOD = 0.25, 10, 0.5
DT = 0.002 * DECIMATION
OBS, PRIV, ACT = 3 + 3 + 10 + 10 + 10 + 1 + 2, 4, 10


def quat_rotate_inv(q, v):
    """v in world, q (w,x,y,z) per row -> v in body."""
    w, xyz = q[:, :1], q[:, 1:]
    t = 2 * np.cross(xyz, v)
    return v - w * t + np.cross(xyz, t)


class DuckEnv:
    def __init__(self, n, seed=0, episode=500, randomize=None, nthread=8):
        self.n, self.episode, self.rng = n, episode, np.random.default_rng(seed)
        self.rand = randomize or {}
        self.base = mujoco.MjModel.from_xml_path(XML)
        m = self.base
        self.qadr = np.array([m.jnt_qposadr[m.joint(j).id] for j in LEGS])
        self.vadr = np.array([m.jnt_dofadr[m.joint(j).id] for j in LEGS])
        self.act_id = np.array([m.actuator(j).id for j in LEGS])
        self.sens = {m.sensor(i).name: slice(m.sensor_adr[i], m.sensor_adr[i] + m.sensor_dim[i]) for i in range(m.nsensor)}
        self.spec = mujoco.mjtState.mjSTATE_FULLPHYSICS
        self.nstate = mujoco.mj_stateSize(m, self.spec)
        d = mujoco.MjData(m)
        mujoco.mj_resetDataKeyframe(m, d, 0) if m.nkey else None
        self.home_qpos = d.qpos.copy()
        self.home_qpos[2] = 0.16
        self.home_qpos[self.qadr] = HOME
        # a new duck for every episode: each reset picks one of many models with their own numbers
        self.pool = [self._model() for _ in range(self.rand.get('pool', 1024))] if self.rand.get('model') else None
        self.models = [m] * n
        if self.rand.get('motor'):
            weak = copy.copy(m)
            weak.actuator_gainprm[:, 0] *= self.rand['motor']
            weak.actuator_biasprm[:, 1] *= self.rand['motor']
            weak.actuator_forcerange *= self.rand['motor']
            self.models = [weak] * n
        self.datas = [mujoco.MjData(m) for _ in range(nthread)]
        self.runner = rollout.Rollout(nthread=nthread)
        self.state = np.zeros((n, self.nstate))
        self.out_state = np.zeros((n, DECIMATION, self.nstate))
        self.out_sens = np.zeros((n, DECIMATION, m.nsensordata))
        self.ctrl = np.zeros((n, DECIMATION, m.nu))
        self.t = np.zeros(n, int)
        self.phase0 = np.zeros(n)
        self.cmd = np.zeros(n)
        self.last = np.zeros((n, ACT))
        self.prev = np.zeros((n, ACT))
        self.queue = np.zeros((n, 4, ACT))
        self.delay = np.zeros(n, int)
        self.bias = np.zeros((n, OBS))
        self.push_in = np.zeros(n)
        self._qpos = slice(1, 1 + m.nq)
        self._qvel = slice(1 + m.nq, 1 + m.nq + m.nv)
        self.reset(np.arange(n))

    def _model(self):
        """A copy of the model with the motors, friction and masses each off by a little."""
        m = copy.copy(self.base)
        r, s = self.rng, self.rand['model']
        k = r.uniform(1 - s, 1 + s, m.nu)
        m.actuator_gainprm[:, 0] *= k
        m.actuator_biasprm[:, 1] *= k
        m.dof_damping[6:] *= r.uniform(1 - s, 1 + s, m.nv - 6)
        m.dof_frictionloss[6:] *= r.uniform(1 - s, 1 + s, m.nv - 6)
        m.geom_friction[:, 0] *= r.uniform(1 - s, 1 + s)
        m.body_mass[1:] *= r.uniform(1 - s, 1 + s, m.nbody - 1)
        m.actuator_forcerange *= r.uniform(1 - s, 1.0, (m.nu, 1))
        return m

    def reset(self, ids):
        if len(ids) == 0:
            return
        q = np.tile(self.home_qpos, (len(ids), 1))
        q[:, self.qadr] += self.rng.uniform(-0.05, 0.05, (len(ids), ACT))
        st = np.zeros((len(ids), self.nstate))
        st[:, self._qpos] = q
        self.state[ids] = st
        self.t[ids] = 0
        if self.pool:
            for i in ids:
                self.models[i] = self.pool[self.rng.integers(len(self.pool))]
        self.phase0[ids] = self.rng.uniform(0, 1, len(ids))
        c = self.rng.uniform(0.05, 0.2, len(ids))
        c[self.rng.uniform(size=len(ids)) < 0.15] = 0.0
        self.cmd[ids] = c
        self.last[ids] = 0
        self.prev[ids] = 0
        self.queue[ids] = 0
        self.delay[ids] = self.rng.integers(0, self.rand.get('delay', 0) + 1, len(ids))
        self.bias[ids] = 0
        if self.rand.get('bias'):
            b = self.rand['bias']
            self.bias[np.ix_(ids, range(0, 3))] = self.rng.uniform(-b, b, (len(ids), 3))
            self.bias[np.ix_(ids, range(6, 16))] = self.rng.uniform(-b, b, (len(ids), 10))
        self.push_in[ids] = self.rng.uniform(1, 3, len(ids)) / DT
        # the sensors are read after the first step
        self._sens = getattr(self, '_sens', np.zeros((self.n, self.base.nsensordata)))
        self._sens[ids] = 0

    def phase(self):
        return (self.phase0 + self.t * DT / PERIOD) % 1.0

    def observe(self, noise=True):
        s = self.state
        qpos, qvel = s[:, self._qpos], s[:, self._qvel]
        quat = qpos[:, 3:7]
        grav = quat_rotate_inv(quat, np.tile([0, 0, -1.0], (self.n, 1)))
        gyro = qvel[:, 3:6]
        jp = qpos[:, self.qadr] - HOME
        jv = qvel[:, self.vadr]
        ph = 2 * np.pi * self.phase()
        stand = self.cmd == 0
        clock = np.stack([np.sin(ph), np.cos(ph)], 1)
        clock[stand] = 0
        o = np.concatenate([gyro * 0.25, grav, jp, jv * 0.05, self.last, self.cmd[:, None] * 5, clock], 1)
        if noise and self.rand.get('noise'):
            a = self.rand['noise']
            scale = np.concatenate([np.full(3, 0.1 * 0.25), np.full(3, 0.05), np.full(10, 0.05), np.full(10, 2.5 * 0.05), np.zeros(13)])
            o = o + a * self.rng.uniform(-1, 1, o.shape) * scale + self.bias
        vel = quat_rotate_inv(quat, qvel[:, :3])
        priv = np.concatenate([vel * 2, qpos[:, 2:3] * 5], 1)
        return o.astype(np.float32), priv.astype(np.float32)

    def step(self, action):
        action = np.clip(action, -1, 1)
        self.queue = np.roll(self.queue, 1, axis=1)
        self.queue[:, 0] = action
        applied = self.queue[np.arange(self.n), self.delay]
        target = HOME + ACTION_SCALE * applied
        self.ctrl[:] = 0
        self.ctrl[:, :, self.act_id] = target[:, None, :]
        if self.rand.get('push'):
            due = self.push_in <= 0
            if due.any():
                ids = np.where(due)[0]
                ang = self.rng.uniform(0, 2 * np.pi, len(ids))
                v = self.rng.uniform(0.5, 1.0, len(ids)) * self.rand['push']
                self.state[ids, self._qvel.start] += v * np.cos(ang)
                self.state[ids, self._qvel.start + 1] += v * np.sin(ang)
                self.push_in[ids] = self.rng.uniform(2, 4, len(ids)) / DT
            self.push_in -= 1
        self.runner.rollout(self.models, self.datas, self.state, self.ctrl, nstep=DECIMATION,
                            state=self.out_state, sensordata=self.out_sens, skip_checks=True)
        self.state[:] = self.out_state[:, -1]
        self._sens = self.out_sens[:, -1]
        self.prev, self.last = self.last, action
        self.t += 1
        r, info = self.reward(applied, target)
        qpos = self.state[:, self._qpos]
        up = 1 - 2 * (qpos[:, 4] ** 2 + qpos[:, 5] ** 2)
        fell = (up < np.cos(0.9)) | (qpos[:, 2] < 0.09)
        timeout = self.t >= self.episode
        r = r - 2.0 * fell
        done = fell | timeout
        info['fell'] = fell
        info['final_obs'], info['final_priv'] = self.observe()
        self.reset(np.where(done)[0])
        return (*self.observe(), r.astype(np.float32), done, timeout & ~fell, info)

    def feet(self):
        z = np.stack([self._sens[:, self.sens['left_foot_pos']][:, 2], self._sens[:, self.sens['right_foot_pos']][:, 2]], 1)
        return z, z < 0.012

    def reward(self, applied, target):
        s = self.state
        qpos, qvel = s[:, self._qpos], s[:, self._qvel]
        quat = qpos[:, 3:7]
        vel = quat_rotate_inv(quat, qvel[:, :3])
        grav = quat_rotate_inv(quat, np.tile([0, 0, -1.0], (self.n, 1)))
        wz = qvel[:, 5]
        track = np.exp(-((vel[:, 0] - self.cmd) ** 2 + vel[:, 1] ** 2) / 0.01)
        yaw = np.exp(-wz ** 2 / 0.1)
        upright = -2.0 * (grav[:, 0] ** 2 + grav[:, 1] ** 2)
        rate = -0.02 * ((self.last - self.prev) ** 2).sum(1)
        tau = (target - qpos[:, self.qadr]) * 13.37
        torque = -2e-4 * (np.clip(tau, -3.23, 3.23) ** 2).sum(1)
        z, contact = self.feet()
        ph = np.sin(2 * np.pi * self.phase())
        swing = np.stack([ph > 0.1, ph < -0.1], 1)
        swing[self.cmd == 0] = False
        gait = 0.5 * (contact != swing).mean(1)
        pose = -0.5 * (((qpos[:, self.qadr] - HOME)[:, [0, 1, 5, 6]]) ** 2).sum(1)
        r = 2.0 * track + 0.5 * yaw + upright + rate + torque + gait + pose
        return r, {'track': track, 'vx': vel[:, 0], 'gait': gait}
