/** What each lecture of the navigation course is for, in the order of `navigationLectures`. Follows docs/navigation-course.md. */
export interface Duty { ask: string; why: string; covers: string; gives: string }
export const duties: Duty[] = [
  { ask: 'What does it take to drive?', why: 'Nav2 is many programs that work together. Without the whole picture, you cannot tell where each one fits.', covers: 'The servers of Nav2, what goes in and what comes out, and who starts them.', gives: 'The way from a goal to turning wheels.' },
  { ask: 'Where is the robot?', why: 'A goal on the map means nothing until the robot knows where on the map it is.', covers: 'The frames map, odom and base_link, odometry, AMCL and SLAM Toolbox.', gives: 'The pose every other part asks for.' },
  { ask: 'How near may it go?', why: 'A path right along an obstacle makes the side of the robot hit it.', covers: 'The static, obstacle and inflation layers, the footprint, and keepout zones.', gives: 'A cost for every cell, for the planner and for the controller.' },
  { ask: 'Which way to the goal?', why: 'The robot knows where it may drive, but has no way to the goal yet.', covers: 'Planner plugins, A* on the costmap, and which planner suits which robot.', gives: 'A path from the robot to the goal.' },
  { ask: 'How fast, and where to?', why: 'A path is a line. The motors need a speed.', covers: 'Controller plugins, and MPPI: try many motions, score them, mix the good ones.', gives: 'The next speed command, many times a second.' },
  { ask: 'What if someone steps in?', why: 'The costmap takes time to change. Someone who steps in front of the robot cannot wait for it.', covers: 'The Velocity Smoother, and zones that slow or stop the robot straight from the sensor data.', gives: 'A speed that is smooth, and safe to send to the wheels.' },
  { ask: 'What if it gets stuck?', why: 'Something has to decide when to plan again, and what to do when the way is blocked.', covers: 'Behavior trees, and the ways out: clear the costmap, or have the Behavior Server spin, wait or back up.', gives: 'A robot that reaches any free point on the map by itself.' },
  { ask: 'What stands in the way now?', why: 'The old map does not have the chair somebody put there today.', covers: 'Depth images, the TSDF, the ESDF, and a flat map.', gives: 'The cells with an obstacle, kept up to date.' },
];
