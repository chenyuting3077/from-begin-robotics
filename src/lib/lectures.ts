/** `slug` names a lecture for good and is its URL; its number is its place in the list. `was` lists its old numbered URLs, which redirect to it; `soon` marks a lecture still to come, `zh` one that also has a Chinese page. `extra` marks one beside the main line: it has no number, so it must come last. */
export interface Lecture { slug: string; was?: string[]; soon?: true; zh?: boolean; extra?: true; title: string; summary?: string; part?: number }

/** The lectures of the MuJoCo course, in order. Those marked `soon` are still to come; lectures/course-map/data.ts says what each is for. */
export const lectures: Lecture[] = [
  { slug: 'model-and-pd', was: ['1-model-and-pd'], zh: true, title: 'PD control' },
  { slug: 'integrators', was: ['2-integrators'], zh: true, title: 'Numerical integrators' },
  { slug: 'optimization', was: ['3-optimization'], zh: true, title: 'Constrained optimization' },
  { slug: 'lqr', was: ['4-lqr'], zh: true, title: 'LQR' },
  { slug: 'walking', was: ['5-walking'], title: 'Walking' },
  { slug: 'reference-motion', was: ['6-reference-motion'], title: 'Reference motion' },
  { slug: 'mpc', was: ['7-mpc'], title: 'MPC' },
  { slug: 'walk-with-mpc', soon: true, title: 'Walk with MPC' },
  { slug: 'rl', was: ['8-rl', '9-rl'], title: 'Reinforcement learning' },
  { slug: 'walk-when-pushed', soon: true, title: 'Walk when pushed' },
];

/** The lectures of the 3DGS course, in order. */
export const splattingLectures: Lecture[] = [
  { slug: 'overview', was: ['1-overview'], zh: true, title: 'Overview', summary: 'Follow Fig. 2 of the paper block by block: from SfM Points to 3D Gaussians, to an Image, and back with the gradients.' },
];

/** The SLAM lectures in course order, with their part: 1 the foundations, 2 the chapters of Gao's book, 3 the camera. Those marked `soon` are still to come. */
export const slamLectures: Lecture[] = [
  { part: 1, slug: 'what-is-slam', was: ['1-what-is-slam'], title: 'Simultaneous Localization and Mapping', summary: 'What a LiDAR measures, why odometry drifts, and how loop closure pulls the path back: the problem of the whole course.' },
  { part: 1, slug: 'orientation', was: ['2-orientation'], title: 'Writing down a rotation', summary: 'From one angle on a floor to three arrows in 3D: why the order of turns matters, gimbal lock, the rotation matrix, the rotation vector, and the quaternion.' },
  { part: 1, slug: 'exp-and-log', was: ['3-exp-and-log'], title: 'Changing a rotation a little', summary: 'Why a rotation matrix cannot simply be added to, and how Exp and Log, with the rotation vector, change it and keep it a rotation.' },
  { part: 1, slug: 'pose', was: ['4-pose'], title: 'The pose of the robot', summary: 'Where the robot stands and which way it faces, in one matrix: chains of frames from the LiDAR to the map, how an error in the extrinsics or in one move spreads, and the pose in the middle of a scan.' },
  { part: 1, slug: 'motion', soon: true, title: 'Motion', summary: 'How a rotation and a pose change in time: angular velocity, stepping forward, and the robot’s speed against the map’s.' },
  { part: 1, slug: 'rotation-jacobians', soon: true, title: 'Differentiating a rotation', summary: 'Small changes on the right, the adjoint, and the Jacobians every estimator needs.' },
  { part: 1, slug: 'noise-and-probability', soon: true, title: 'Noise and probability', summary: 'Probability distributions, conditional probability and Bayes’ rule, the likelihood, Gaussians and the product of two, covariance and how it spreads, and why the most likely answer is a least-squares problem.' },
  { part: 1, slug: 'least-squares', soon: true, title: 'Least squares', summary: 'Fitting lines and planes with eigenvectors, Gauss-Newton, Levenberg-Marquardt, robust kernels and priors.' },
  { part: 1, slug: 'kalman-filter', was: ['9-kalman-filter'], zh: true, title: 'The Kalman filter', summary: 'Two sensors that are each wrong in their own way: predicting with the IMU, updating with the LiDAR, the EKF for ranges that bend, and the update as a least-squares problem.' },
  { part: 2, slug: 'imu', soon: true, title: 'The IMU', summary: 'What an accelerometer and a gyroscope read, their bias and noise, and where the IMU alone takes the robot.' },
  { part: 2, slug: 'eskf-gnss', soon: true, title: 'IMU and GNSS in an error-state filter', summary: 'Satellite positions on a flat map, and the error-state Kalman filter that fuses them with the IMU.' },
  { part: 2, slug: 'preintegration', soon: true, title: 'Preintegration', summary: 'The same fusion solved as a graph, with the IMU readings between two poses added up once.' },
  { part: 2, slug: 'point-clouds', soon: true, title: 'Point clouds', summary: 'Nearest neighbours with grids and k-d trees, and fitting lines and planes to points.' },
  { part: 2, slug: '2d-mapping', was: ['14-2d-mapping'], zh: true, title: '2D LiDAR mapping', summary: 'Matching scans three ways, occupancy grids in submaps, and closing the loop coarse to fine, on a floor.' },
  { part: 2, slug: '3d-odometry', zh: true, title: '3D LiDAR odometry', summary: 'ICP, NDT, feature and direct odometry, deskew, and a LiDAR with an IMU, loosely coupled. First draft: NDT only.' },
  { part: 2, slug: 'fast-lio', was: ['16-fast-lio'], zh: true, title: 'FAST-LIO', summary: 'Tightly coupled LiDAR-inertial odometry: one iterated error-state filter per scan, feature points against planes and lines, and a gain the size of the state.' },
  { part: 2, slug: 'fast-lio2', was: ['17-fast-lio2'], title: 'FAST-LIO2', summary: 'FAST-LIO with every raw point instead of features, the extrinsics in the state, and a map kept in an ikd-Tree that grows.' },
  { part: 2, slug: 'offline-mapping', soon: true, title: 'Building a map offline', summary: 'Keyframes, a pose graph, loop detection, and the map exported.' },
  { part: 2, slug: 'localization', soon: true, title: 'Localization in a map', summary: 'Finding the robot in a map built before, and staying in it.' },
  { part: 2, slug: 'methods', soon: true, title: 'The methods side by side', summary: 'LOAM to Point-LIO, each placed on the framework the course opens with.' },
  { part: 3, slug: 'camera', soon: true, title: 'The camera and direct alignment', summary: 'The pinhole camera, the photometric error, and aligning patches of an image without picking features.' },
  { part: 3, slug: 'fast-livo2', was: ['22-fast-livo2'], title: 'FAST-LIVO2', summary: 'A LiDAR, an IMU and a camera in one iterated error-state filter, sharing one map of voxels.' },
];

/** The lectures of the navigation course, in order. Those marked `soon` are still to come. */
export const navigationLectures: Lecture[] = [
  { slug: 'overview', zh: true, title: 'How Nav2 fits together', summary: 'From a goal on the map to turning wheels: every server, what it takes in, and which one it hands its result to.' },
  { slug: 'localization', soon: true, title: 'TF and localization', summary: 'Where the robot is on the map, and who says so.' },
  { slug: 'costmap', soon: true, title: 'Costmap 2D', summary: 'Why a path should keep off the walls, and how much.' },
  { slug: 'planner-server', soon: true, title: 'Planner Server', summary: 'Finding a way across the map with A*.' },
  { slug: 'controller-server', soon: true, title: 'Controller Server', summary: 'From a path to the next speed command with MPPI: try many, keep the good ones.' },
  { slug: 'collision-monitor', soon: true, title: 'Collision Monitor', summary: 'The last two steps before the wheels: smooth the speed, and stop in time.' },
  { slug: 'bt-navigator', soon: true, title: 'BT Navigator', summary: 'Who decides when to plan again, and what to do when the way is blocked.' },
  { slug: 'nvblox', zh: true, extra: true, title: 'nvblox: from depth images to obstacles', summary: 'Depth images become voxels, voxels become a flat map, and the chair nobody told the robot about ends up on the costmap.' },
];

export const courses: Record<string, Lecture[]> = { mujoco: lectures, 'lidar-slam': slamLectures, '3dgs': splattingLectures, navigation: navigationLectures };
/** The courses whose own page is also in Chinese. */
export const zhCourses = ['mujoco', 'lidar-slam', '3dgs', 'navigation'];
export const courseNames: Record<string, string> = { mujoco: 'Bipedal robot control', 'lidar-slam': 'LiDAR SLAM', '3dgs': '3D Gaussian Splatting', navigation: 'Robot navigation' };

/** The number of a lecture, from its place in the list, so inserting a lecture renumbers every mention. Usage: num('lidar-slam', 'kalman-filter') */
export function num(course: string, slug: string): number {
  const i = (courses[course] ?? []).findIndex((l) => l.slug === slug);
  if (i < 0) throw new Error(`no lecture ${course}/${slug}`);
  if (courses[course][i].extra) throw new Error(`lecture ${course}/${slug} has no number`);
  return i + 1;
}
