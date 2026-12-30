/** What each lecture of the MuJoCo course is for, in the order of `lectures`. Follows docs/mujoco-course.md. */
export interface Duty { ask: string; why: string; covers: string; gives: string }
export const duties: Duty[] = [
  { ask: 'How does a robot move?', why: 'Without a model and motor commands, nothing moves.', covers: 'The simulation loop, MJCF, sensors, PD control.', gives: 'A robot that stands, until someone pushes it.' },
  { ask: 'Why do its legs start shaking?', why: 'Same robot, same controller: a larger time step makes its legs shake.', covers: 'Euler, RK4, implicit methods, energy drift, stiffness.', gives: 'A time step you can trust.' },
  { ask: 'Which pose can stand still?', why: 'To balance, you first need a pose to balance in.', covers: 'KKT conditions, Newton’s method, line search.', gives: 'A pose where all forces cancel.' },
  { ask: 'What if someone pushes it?', why: 'The robot of lecture 1 stands, but one push sends it rolling away.', covers: 'The cart-pole, linearization, Q and R, the Riccati equation.', gives: 'Feedback that brings the robot back.' },
  { ask: 'When and where does it step?', why: 'To go somewhere on legs, it must keep changing feet.', covers: 'Support phases, the inverted pendulum, the ZMP, swing feet.', gives: 'A plan of the steps and the body.' },
  { ask: 'Which angle for each joint?', why: 'The plan says where the feet go, but a motor only turns a joint.', covers: 'Forward and inverse kinematics, the Jacobian, damping.', gives: 'Every joint angle of the walk.' },
  { ask: 'How does it not fall over?', why: 'The body must move before the next foot lands. LQR reacts too late.', covers: 'Prediction, limits, quadratic programs, the receding horizon.', gives: 'A controller that looks ahead.' },
  { ask: 'Does the whole robot walk?', why: 'Lecture 7 steers a point. A robot has legs, motors and contacts.', covers: 'The reference motion, MPC, joint control and physics in one loop.', gives: 'A robot that walks on its own motors.' },
  { ask: 'Can it learn by itself?', why: 'A real robot never matches its model.', covers: 'Rewards, policies, the critic, PPO.', gives: 'A policy learned by trial.' },
  { ask: 'Does it survive a push?', why: 'The robot of lecture 9 only knows a perfect simulation.', covers: 'Training on many robots, testing in another simulator.', gives: 'A walk that survives noise, delay and pushes.' },
];
