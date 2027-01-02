/** The Open Duck Mini in MuJoCo, made by scripts/duck-mjcf.py from robot.xml of Open Duck Mini (Apache-2.0, commit b23317a): the same bodies, masses and joints, no meshes, a box for each sole. */
export const JOINTS = ['left_hip_yaw', 'left_hip_roll', 'left_hip_pitch', 'left_knee', 'left_ankle', 'neck_pitch', 'head_pitch', 'head_yaw', 'head_roll', 'right_hip_yaw', 'right_hip_roll', 'right_hip_pitch', 'right_knee', 'right_ankle'] as const;

/** Motor and joint parameters are those of the original course's midterm: stiffness kp (Nm/rad), damping kv (Nm·s/rad), torque at most forcerange (Nm); the floor's friction 0.6. */
export const duckXml = ({ kp = 60, kv = 3, forcerange = 3.23 } = {}) => `<mujoco model="open_duck_mini_v2">
<compiler angle="radian" autolimits="true"/>
<option timestep="0.002" integrator="implicitfast" iterations="60" ls_iterations="20"/>
<default>
<geom contype="0" conaffinity="0"/>
<joint damping="0.1" frictionloss="0.068" armature="0.027" axis="0 0 1"/>
<position kp="${kp}" kv="${kv}" forcerange="-${forcerange} ${forcerange}"/>
</default>
<worldbody>
<geom name="floor" type="plane" size="0 0 0.05" friction="0.6" condim="3" contype="1" conaffinity="1"/>
<body name="base" pos="0 0 0.25">
<freejoint name="base" />
<site name="imu" pos="-0.08 0 0.05" />
<body name="trunk_assembly">
<inertial pos="-0.0483259 -9.97823e-05 0.0384971" quat="0.505499 0.490695 0.496207 0.507413" mass="0.698526" diaginertia="0.00344489 0.00292719 0.00167606" />
<site name="trunk" pos="-0.024 0 0.0881909" />
<body name="hip_roll_assembly" pos="-0.019 0.035 0.0459409">
<inertial pos="0.000795081 -5.46541e-06 -0.03306" quat="0.70723 0.0130259 0.0134112 0.706737" mass="0.06648" diaginertia="2.81818e-05 2.44554e-05 1.42544e-05" />
<joint name="left_hip_yaw" range="-0.523599 0.523599" />
<body name="left_roll_to_pitch_assembly" pos="0.01905 0 -0.046015" quat="0.5 -0.5 -0.5 0.5">
<inertial pos="0.0508042 -0.00041105 0.0204704" quat="0.549997 0.448819 0.449902 0.541898" mass="0.07516" diaginertia="4.13874e-05 2.82416e-05 2.5117e-05" />
<joint name="left_hip_roll" range="-0.436332 0.436332" />
<body name="knee_and_ankle_assembly" pos="0.07415 0 0.03511" quat="0 0.707107 0 -0.707107">
<inertial pos="0.00253369 -0.0390636 0.0102776" quat="0.576793 0.413738 -0.51125 0.484515" mass="0.12407" diaginertia="0.000228502 0.000216625 7.02746e-05" />
<joint name="left_hip_pitch" range="-1.22173 0.523599" />
<body name="knee_and_ankle_assembly_2" pos="0 -0.07865 0.0001">
<inertial pos="5.01859e-06 -0.0577465 0.0181136" quat="0.708422 0.705789 1.07934e-05 0.00022447" mass="0.07259" diaginertia="4.99575e-05 4.23935e-05 1.8727e-05" />
<joint name="left_knee" range="-1.5708 1.5708" />
<body name="foot_assembly" pos="0 -0.07865 0.0001">
<inertial pos="0.0110718 -0.0246608 0.0190626" quat="0.506106 0.51004 0.489653 0.49392" mass="0.07524" diaginertia="6.74949e-05 6.06095e-05 1.86965e-05" />
<joint name="left_ankle" range="-1.5708 1.5708" />
<geom name="left_sole" type="box" size="0.0509 0.0040 0.0204" pos="0.0133 -0.0348 0.0191" contype="1" conaffinity="1" />
<site name="left_foot" pos="0.0005 -0.036225 0.01955" quat="0.707107 -0.707107 0 0" />
</body>
</body>
</body>
</body>
</body>
<body name="neck_pitch_assembly" pos="0.001 0.01915 0.0900009" quat="0.707107 0.707107 0 0">
<inertial pos="-5.63137e-06 0.0492968 0.0181786" quat="0.70651 0.707703 0.000283172 6.23387e-05" mass="0.06618" diaginertia="3.49456e-05 2.80043e-05 1.70231e-05" />
<joint name="neck_pitch" range="-0.349066 1.13446" />
<body name="head_pitch_to_yaw" pos="0 0.066 0">
<inertial pos="-0.00766247 0.026015 0.0186681" quat="0.692632 0.709794 0.0901532 0.091239" mass="0.0169378" diaginertia="9.7861e-06 8.03124e-06 4.28979e-06" />
<joint name="head_pitch" range="-0.785398 0.785398" />
<body name="neck_yaw_assembly" pos="0 0.057 0.01905" quat="0.707107 -0.707107 0 0">
<inertial pos="0.00412907 3.95745e-06 -0.0222828" quat="-0.00110425 0.66693 -0.00105488 0.745118" mass="0.0918099" diaginertia="7.08927e-05 6.94935e-05 3.06805e-05" />
<joint name="head_yaw" range="-2.79253 2.79253" />
<body name="head_assembly" pos="0.04095 0 -0.01915" quat="0.707107 0 -0.707107 0">
<inertial pos="0.00761779 0.00018098 0.0242575" quat="0.999221 -0.0025776 -0.0393431 -0.00138049" mass="0.352583" diaginertia="0.00207104 0.00144128 0.000909578" />
<joint name="head_roll" range="-0.523599 0.523599" />
<site name="head" pos="0.04245 0 0.03595" quat="0.707107 0 0.707107 0" />
<body name="left_antenna_holder" pos="0.000704069 0.0606628 0.116435" quat="-0.372991 -0.626964 -0.488321 0.47889">
<inertial pos="-0.00493985 0.00813032 -0.00233374" quat="0.51481 0.48387 -0.510153 0.490495" mass="0.00421629" diaginertia="3.80836e-06 3.59678e-06 2.45273e-07" />
</body>
<body name="right_antenna_holder" pos="0.000704069 -0.0606628 0.116435" quat="-0.372991 0.626964 -0.488321 -0.47889">
<inertial pos="-0.00493986 -0.00826213 -0.00233374" quat="0.483867 0.514746 -0.490555 0.510162" mass="0.00421629" diaginertia="3.86998e-06 3.6585e-06 2.45146e-07" />
</body>
</body>
</body>
</body>
</body>
<body name="hip_roll_assembly_2" pos="-0.019 -0.035 0.0459409">
<inertial pos="0.000795081 -5.46541e-06 -0.03306" quat="0.70723 0.0130259 0.0134112 0.706737" mass="0.06648" diaginertia="2.81818e-05 2.44554e-05 1.42544e-05" />
<joint name="right_hip_yaw" range="-0.523599 0.523599" />
<body name="right_roll_to_pitch_assembly" pos="0.01905 0 -0.046015" quat="0.5 -0.5 -0.5 0.5">
<inertial pos="-0.0508042 -0.000420742 0.0204704" quat="0.449467 0.542039 0.549858 0.449254" mass="0.07516" diaginertia="4.13872e-05 2.82413e-05 2.51163e-05" />
<joint name="right_hip_roll" range="-0.436332 0.436332" />
<body name="knee_and_ankle_assembly_3" pos="-0.07415 0 0.03511" quat="0.707107 0 0.707107 0">
<inertial pos="0.00253369 0.0390636 0.010809" quat="0.411107 0.577419 -0.487141 0.510169" mass="0.12407" diaginertia="0.000228782 0.00021758 7.09527e-05" />
<joint name="right_hip_pitch" range="-0.523599 1.22173" />
<body name="knee_and_ankle_assembly_4" pos="0 0.07865 0.037" quat="0 1 0 0">
<inertial pos="5.01859e-06 -0.0577465 0.0181136" quat="0.708422 0.705789 1.07934e-05 0.00022447" mass="0.07259" diaginertia="4.99575e-05 4.23935e-05 1.8727e-05" />
<joint name="right_knee" range="-1.5708 1.5708" />
<body name="foot_assembly_2" pos="0 -0.07865 0.0001">
<inertial pos="0.0110718 -0.0246608 0.0190626" quat="0.506106 0.51004 0.489653 0.49392" mass="0.07524" diaginertia="6.74949e-05 6.06095e-05 1.86965e-05" />
<joint name="right_ankle" range="-1.5708 1.5708" />
<geom name="right_sole" type="box" size="0.0509 0.0040 0.0204" pos="0.0133 -0.0348 0.0191" contype="1" conaffinity="1" />
<site name="right_foot" pos="0.0005 -0.036225 0.01955" quat="0.707107 -0.707107 0 0" />
</body>
</body>
</body>
</body>
</body>
</body>
</body>
  
</worldbody>
<actuator>
<position name="left_hip_yaw" joint="left_hip_yaw" inheritrange="1"/>
<position name="left_hip_roll" joint="left_hip_roll" inheritrange="1"/>
<position name="left_hip_pitch" joint="left_hip_pitch" inheritrange="1"/>
<position name="left_knee" joint="left_knee" inheritrange="1"/>
<position name="left_ankle" joint="left_ankle" inheritrange="1"/>
<position name="neck_pitch" joint="neck_pitch" inheritrange="1"/>
<position name="head_pitch" joint="head_pitch" inheritrange="1"/>
<position name="head_yaw" joint="head_yaw" inheritrange="1"/>
<position name="head_roll" joint="head_roll" inheritrange="1"/>
<position name="right_hip_yaw" joint="right_hip_yaw" inheritrange="1"/>
<position name="right_hip_roll" joint="right_hip_roll" inheritrange="1"/>
<position name="right_hip_pitch" joint="right_hip_pitch" inheritrange="1"/>
<position name="right_knee" joint="right_knee" inheritrange="1"/>
<position name="right_ankle" joint="right_ankle" inheritrange="1"/>
</actuator>
</mujoco>`;
