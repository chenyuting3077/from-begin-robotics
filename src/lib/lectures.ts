/** `zh` marks a lecture that also has a Chinese page. */
export interface Lecture { slug?: string; zh?: boolean; title: string; summary?: string; part?: number }

/** The lectures of the MuJoCo course, in order. Those without a slug are still to come; lectures/course-map/data.ts says what each is for. */
export const lectures: Lecture[] = [
  { slug: '1-model-and-pd', zh: true, title: 'PD control' },
  { slug: '2-integrators', title: 'Numerical integrators' },
  { slug: '3-optimization', title: 'Constrained optimization' },
  { slug: '4-lqr', title: 'LQR' },
  { slug: '5-walking', title: 'Walking' },
  { slug: '6-reference-motion', title: 'Reference motion' },
  { slug: '7-mpc', title: 'MPC' },
  { title: 'Walk with MPC' },
  { slug: '9-rl', title: 'Reinforcement learning' },
  { title: 'Walk when pushed' },
];

/** The lectures of the 3DGS course, in order. */
export const splattingLectures: Lecture[] = [
  { slug: '1-overview', title: 'Overview', summary: 'Follow Fig. 2 of the paper block by block: from SfM Points to 3D Gaussians, to an Image, and back with the gradients.' },
];

/** The SLAM lectures in course order, with their part: 1 the foundations, 2 the chapters of Gao's book, 3 the camera. Those without a slug are still to come; they are written from the last one back, so the numbers stay put. */
export const slamLectures: Lecture[] = [
  { part: 1, slug: '1-what-is-slam', title: 'Simultaneous Localization and Mapping', summary: 'What a LiDAR measures, why odometry drifts, and how loop closure pulls the path back: the problem of the whole course.' },
  { part: 1, slug: '2-orientation', title: 'Writing down a rotation', summary: 'From one angle on a floor to three arrows in 3D: why the order of turns matters, gimbal lock, the rotation matrix, the rotation vector, and the quaternion.' },
  { part: 1, slug: '3-exp-and-log', title: 'Changing a rotation a little', summary: 'Why a rotation matrix cannot simply be added to, and how Exp and Log, with the rotation vector, change it and keep it a rotation.' },
  { part: 1, slug: '4-pose', title: 'The pose of the robot', summary: 'Where the robot stands and which way it faces, in one matrix: chains of frames from the LiDAR to the map, how an error in the extrinsics or in one move spreads, and the pose in the middle of a scan.' },
  { part: 1, title: 'Motion', summary: 'How a rotation and a pose change in time: angular velocity, stepping forward, and the robot’s speed against the map’s.' },
  { part: 1, title: 'Differentiating a rotation', summary: 'Small changes on the right, the adjoint, and the Jacobians every estimator needs.' },
  { part: 1, title: 'Noise and probability', summary: 'Gaussians, covariance and how it spreads, and why the most likely answer is a least-squares problem.' },
  { part: 1, title: 'Least squares', summary: 'Fitting lines and planes with eigenvectors, Gauss-Newton, Levenberg-Marquardt, robust kernels and priors.' },
  { part: 1, slug: '9-kalman-filter', title: 'The Kalman filter', summary: 'Two sensors that are each wrong in their own way: predicting with the IMU, updating with the LiDAR, the EKF for ranges that bend, and the update as a least-squares problem.' },
  { part: 2, title: 'The IMU', summary: 'What an accelerometer and a gyroscope read, their bias and noise, and where the IMU alone takes the robot.' },
  { part: 2, title: 'IMU and GNSS in an error-state filter', summary: 'Satellite positions on a flat map, and the error-state Kalman filter that fuses them with the IMU.' },
  { part: 2, title: 'Preintegration', summary: 'The same fusion solved as a graph, with the IMU readings between two poses added up once.' },
  { part: 2, title: 'Point clouds', summary: 'Nearest neighbours with grids and k-d trees, and fitting lines and planes to points.' },
  { part: 2, title: '2D LiDAR mapping', summary: 'Scan matching, occupancy grids, submaps and loop closure on a floor.' },
  { part: 2, title: '3D LiDAR odometry', summary: 'ICP, NDT, feature and direct odometry, deskew, and a LiDAR with an IMU, loosely coupled.' },
  { part: 2, slug: '16-fast-lio', title: 'FAST-LIO', summary: 'Tightly coupled LiDAR-inertial odometry: one iterated error-state filter per scan, feature points against planes and lines, and a gain the size of the state.' },
  { part: 2, slug: '17-fast-lio2', title: 'FAST-LIO2', summary: 'FAST-LIO with every raw point instead of features, the extrinsics in the state, and a map kept in an ikd-Tree that grows.' },
  { part: 2, title: 'Building a map offline', summary: 'Keyframes, a pose graph, loop detection, and the map exported.' },
  { part: 2, title: 'Localization in a map', summary: 'Finding the robot in a map built before, and staying in it.' },
  { part: 2, title: 'The methods side by side', summary: 'LOAM to Point-LIO, each placed on the framework of lecture 1.' },
  { part: 3, title: 'The camera and direct alignment', summary: 'The pinhole camera, the photometric error, and aligning patches of an image without picking features.' },
  { part: 3, slug: '22-fast-livo2', title: 'FAST-LIVO2', summary: 'A LiDAR, an IMU and a camera in one iterated error-state filter, sharing one map of voxels.' },
];

export const navigationLectures: Lecture[] = [
  { title: 'The whole system', summary: 'From one sentence to turning wheels: every part, and where it connects.' },
  { slug: '2-nvblox', zh: true, title: 'nvblox: from depth images to obstacles', summary: 'Depth images become voxels, voxels become a flat map, and the chair nobody told the robot about ends up on the costmap.' },
  { title: 'The costmap', summary: 'Why a path should keep off the walls, and how much.' },
  { title: 'A*', summary: 'Finding a way across the map without searching all of it.' },
  { title: 'MPPI', summary: 'From a path to the next speed command: try many, keep the good ones.' },
  { title: 'Four wheels that steer', summary: 'The wheels have to turn before the robot can change direction.' },
  { title: 'ReMEmbR', summary: 'A robot that remembers what it drove past, and where.' },
  { title: 'The last metre', summary: 'From roughly there to right in front of it.' },
  { title: 'Tool calling', summary: 'One sentence, several goals, done in order.' },
];

export const courses: Record<string, Lecture[]> = { mujoco: lectures, 'lidar-slam': slamLectures, '3dgs': splattingLectures, navigation: navigationLectures };
/** The courses whose own page is also in Chinese. */
export const zhCourses = ['mujoco'];
export const courseNames: Record<string, string> = { mujoco: 'Bipedal robot control', 'lidar-slam': 'LiDAR SLAM', '3dgs': '3D Gaussian Splatting', navigation: 'Robot navigation' };
