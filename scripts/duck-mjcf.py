"""Writes src/lectures/walk-with-mpc/duckXml.ts, the MJCF of the Open Duck Mini without meshes. Usage: python3 scripts/duck-mjcf.py <Open_Duck_Mini robot.xml> > src/lectures/walk-with-mpc/duckXml.ts"""
import sys
import xml.etree.ElementTree as ET

COMMIT = 'b23317a485b3cec7d8417f352478778b3475173c'
# box around foot_bottom_tpu.stl in the frame of foot_assembly: [min, max] per axis (m)
SOLE = ((-0.0376, -0.0388, -0.0013), (0.0643, -0.0308, 0.0395))
SITES = {'left_foot': 'left_foot', 'right_foot': 'right_foot', 'trunk': 'trunk', 'head': 'head'}

root = ET.parse(sys.argv[1]).getroot()
base = root.find('worldbody/body')
parents = {c: p for p in base.iter() for c in p}

for body in list(base.iter('body')):
    name = body.get('name')
    for g in body.findall('geom'):
        body.remove(g)
    if name in SITES:
        parent = parents[body]
        site = ET.Element('site', name=SITES[name], pos=body.get('pos'))
        if body.get('quat'):
            site.set('quat', body.get('quat'))
        parent.insert(list(parent).index(body), site)
        parent.remove(body)
    if name in ('foot_assembly', 'foot_assembly_2'):
        lo, hi = SOLE
        size = ' '.join(f'{(b - a) / 2:.4f}' for a, b in zip(lo, hi))
        pos = ' '.join(f'{(b + a) / 2:.4f}' for a, b in zip(lo, hi))
        side = 'left' if name == 'foot_assembly' else 'right'
        body.insert(2, ET.Element('geom', name=f'{side}_sole', type='box', size=size, pos=pos, contype='1', conaffinity='1'))
for body in base.iter('body'):
    for j in body.findall('joint'):
        if 'antenna' in j.get('name'):
            body.remove(j)
        else:
            for k in ('pos', 'axis'):
                if j.get(k) in ('0 0 0', '0 0 1'):
                    j.attrib.pop(k)

base.set('pos', '0 0 0.25')
base.insert(0, ET.Element('freejoint', name='base'))
base.insert(1, ET.Element('site', name='imu', pos='-0.08 0 0.05'))

joints = [j.get('name') for j in base.iter('joint')]
ET.indent(base, space='')
body = ET.tostring(base, encoding='unicode')
body = body.replace(' quat="1 0 0 0"', '')
actuators = '\n'.join(f'<position name="{n}" joint="{n}" inheritrange="1"/>' for n in joints)

print(f'''/** The Open Duck Mini in MuJoCo, made by scripts/duck-mjcf.py from robot.xml of Open Duck Mini (Apache-2.0, commit {COMMIT[:7]}): the same bodies, masses and joints, no meshes, a box for each sole. */
export const JOINTS = {joints!r} as const;

/** Motor and joint parameters are those of the original course's midterm: stiffness kp (Nm/rad), damping kv (Nm·s/rad), torque at most forcerange (Nm); the floor's friction 0.6. */
export const duckXml = ({{ kp = 60, kv = 3, forcerange = 3.23 }} = {{}}) => `<mujoco model="open_duck_mini_v2">
<compiler angle="radian" autolimits="true"/>
<option timestep="0.002" integrator="implicitfast" iterations="60" ls_iterations="20"/>
<default>
<geom contype="0" conaffinity="0"/>
<joint damping="0.1" frictionloss="0.068" armature="0.027" axis="0 0 1"/>
<position kp="${{kp}}" kv="${{kv}}" forcerange="-${{forcerange}} ${{forcerange}}"/>
</default>
<worldbody>
<geom name="floor" type="plane" size="0 0 0.05" friction="0.6" condim="3" contype="1" conaffinity="1"/>
{body}
</worldbody>
<actuator>
{actuators}
</actuator>
</mujoco>`;''')
