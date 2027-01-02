"""Builds one self-contained MJCF of Open Duck Mini v2 from the Apache-2.0 robot.xml of the Open Duck Mini project. Usage: python build_duck.py ODM_DIR public/open-duck-rl/duck.xml (ODM_DIR holds robot.xml and stl/ from Open_Duck_Mini at b23317a)"""
import sys, struct, numpy as np, mujoco
from simplify import reduce

src, out = sys.argv[1], sys.argv[2]
# motor and joint numbers of the STS3215 servo, as the original course and its training task use them
KP, FORCE, DAMPING, FRICTION, ARMATURE = 13.37, 3.23, 0.56, 0.068, 0.027
MAX_FACES = 300


def read_stl(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[80:84])[0]
    tri = np.frombuffer(b[84:84 + 50 * n], dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]))['v'].reshape(-1, 3)
    v, inv = np.unique(np.round(tri.astype(np.float64), 5), axis=0, return_inverse=True)
    return v, inv.reshape(-1, 3)


spec = mujoco.MjSpec.from_file(f'{src}/robot.xml')
keep = {f.split('/')[-1][:-4] for f in __import__('glob').glob(f'{src}/stl/*.stl')}
for g in list(spec.geoms):
    if g.meshname not in keep:
        spec.delete(g)
for m in list(spec.meshes):
    if m.name not in keep:
        spec.delete(m)
        continue
    v, f = read_stl(f'{src}/stl/{m.name}.stl')
    v, f = reduce(v, f, 700 if m.name in ('head', 'trunk_top', 'body_front', 'body_back') else 150 if m.name.startswith('wj-') else MAX_FACES)
    m.file = ''
    m.uservert = np.round(np.asarray(v, float), 5).flatten().tolist()
    m.userface = np.asarray(f).flatten().tolist()
for g in spec.geoms:
    if g.meshname == 'foot_bottom_tpu':
        g.name = 'left_foot_bottom_tpu' if 'left' in g.parent.name or g.parent.name == 'foot_assembly' else 'right_foot_bottom_tpu'
        g.contype, g.conaffinity, g.group = 1, 1, 3
    else:
        g.contype, g.conaffinity, g.group = 0, 0, 2
for name in ['left_antenna', 'right_antenna']:
    spec.delete(spec.joint(name))
    spec.delete(spec.actuator(name))
for j in spec.joints:
    j.damping, j.frictionloss, j.armature = [DAMPING, 0, 0], FRICTION, ARMATURE
for a in spec.actuators:
    a.gainprm[0], a.biasprm[1], a.biasprm[2] = KP, -KP, 0
    a.forcelimited, a.forcerange = 1, [-FORCE, FORCE]
base = spec.body('base')
base.pos = [0, 0, 0.22]
base.add_freejoint(name='floating_base')
base.add_site(name='imu', pos=[-0.08, 0, 0.05])
for side in ['left', 'right']:
    spec.body(f'{side}_foot').add_site(name=f'{side}_foot')
trunk = spec.body('trunk_assembly')
trunk.add_geom(name='trunk_box', type=mujoco.mjtGeom.mjGEOM_BOX, pos=[-0.054, 0, 0.036], size=[0.1, 0.055, 0.071], contype=0, conaffinity=2, group=3, rgba=[0, 0, 0, 0])
head = spec.body('head_assembly')
spec.option.timestep = 0.002
spec.option.integrator = mujoco.mjtIntegrator.mjINT_IMPLICITFAST
spec.option.iterations, spec.option.ls_iterations = 10, 5
spec.worldbody.add_geom(name='floor', type=mujoco.mjtGeom.mjGEOM_PLANE, size=[0, 0, 0.01], contype=3, conaffinity=0, priority=1, friction=[0.6, 0.005, 0.0001], condim=3)
for s in ['left_foot_pos', 'right_foot_pos']:
    spec.add_sensor(name=s, type=mujoco.mjtSensor.mjSENS_FRAMEPOS, objtype=mujoco.mjtObj.mjOBJ_SITE, objname=s.replace('_pos', ''))
spec.modelname = 'open_duck_mini_v2'
spec.compile()
xml = spec.to_xml()
open(out, 'w').write(xml)
m = mujoco.MjModel.from_xml_string(xml)
print(len(xml), 'bytes', 'nq', m.nq, 'nu', m.nu, 'faces', m.nmeshface, 'mass', m.body_mass.sum())
print([m.actuator(i).name for i in range(m.nu)])
