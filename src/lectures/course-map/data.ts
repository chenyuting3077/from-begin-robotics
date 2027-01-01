/** What each lecture of the MuJoCo course is for, in the order of `lectures`. Follows docs/mujoco-course.md. */
import { num } from '../../lib/lectures';
export interface Duty { ask: string; why: string; covers: string; gives: string }
export const duties: Duty[] = [
  { ask: 'How do we make a robot stand?', why: 'A motor gives torque only when it is told to. Without a control system, the legs fold and the body falls over.', covers: 'The control loop, the parts of the robot, PD control of the joints and of the tilt.', gives: 'A robot that stands. After a push it stops, but not where it started.' },
  { ask: 'Why do its legs start shaking?', why: 'The simulator gets the acceleration from the forces, and an integration method turns it into velocity and position, step by step. With a poor method or time step the result is wrong: the same controller, and the legs shake.', covers: 'Euler, RK4, implicit methods, energy drift, stiffness.', gives: 'A way to choose the integration method and its time step.' },
  { ask: 'Which pose can stand still?', why: 'To balance, you first need a pose to balance in.', covers: 'KKT conditions, Newton’s method, line search.', gives: 'A pose where all forces cancel.' },
  { ask: 'What if someone pushes it?', why: `The robot of lecture ${num('mujoco', 'model-and-pd')} stands, but after a push it never comes back.`, covers: 'The cart-pole, linearization, Q and R, the Riccati equation.', gives: 'Feedback that brings the robot back.' },
  { ask: 'When and where does it step?', why: 'To go somewhere on legs, it must keep changing feet.', covers: 'Support phases, the inverted pendulum, the ZMP, swing feet.', gives: 'A plan of the steps and the body.' },
  { ask: 'Which angle for each joint?', why: 'The plan says where the feet go, but a motor only turns a joint.', covers: 'Forward and inverse kinematics, the Jacobian, damping.', gives: 'Every joint angle of the walk.' },
  { ask: 'How does it not fall over?', why: 'The body must move before the next foot lands. LQR reacts too late.', covers: 'Prediction, limits, quadratic programs, the receding horizon.', gives: 'A controller that looks ahead.' },
  { ask: 'Does the whole robot walk?', why: `Lecture ${num('mujoco', 'mpc')} steers a point. A robot has legs, motors and contacts.`, covers: 'The reference motion, MPC, joint control and physics in one loop.', gives: 'A robot that walks on its own motors.' },
  { ask: 'Can it learn by itself?', why: 'A real robot never matches its model.', covers: 'Rewards, policies, the critic, PPO.', gives: 'A policy learned by trial.' },
  { ask: 'Does it survive a push?', why: `The robot of lecture ${num('mujoco', 'rl')} only knows a perfect simulation.`, covers: 'Training on many robots, testing in another simulator.', gives: 'A walk that survives noise, delay and pushes.' },
];
