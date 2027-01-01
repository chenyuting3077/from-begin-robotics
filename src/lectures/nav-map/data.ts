/** What each lecture of the navigation course is for, in the order of `navigationLectures`. Follows docs/navigation-course.md. */
export interface Duty { ask: string; why: string; covers: string; gives: string }
export const duties: Duty[] = [
  { ask: 'What does it take to drive?', why: 'Many programs work together. Without the whole picture, you cannot tell where each one fits.', covers: 'The parts of Nav2, what goes into each and what comes out.', gives: 'The way from a goal to turning wheels.' },
  { ask: 'What stands in the way now?', why: 'The old map does not have the chair somebody put there today.', covers: 'Depth images, the TSDF, the ESDF, and a flat map.', gives: 'The cells with an obstacle, kept up to date.' },
  { ask: 'How near may it go?', why: 'A path right along an obstacle makes the side of the robot hit it.', covers: 'The layers of the costmap, inflation, the outline of the robot.', gives: 'A cost for every cell of the floor.' },
  { ask: 'Which way to the goal?', why: 'The robot knows where it may drive, but has no way to the goal yet.', covers: 'Searching a grid, the heuristic, paths that keep off the walls.', gives: 'A path from the robot to the goal.' },
  { ask: 'How fast, and where to?', why: 'A path is a line. The motors need a speed.', covers: 'Trying many motions, scoring them, mixing the good ones.', gives: 'The next speed command, several times a second.' },
  { ask: 'Can the wheels follow?', why: 'The command may change direction at once. The wheels have to turn first.', covers: 'The angle and speed of each wheel, their limits, a last check before a collision.', gives: 'Commands the wheels can follow.' },
  { ask: 'What if it gets stuck?', why: 'Somebody has to decide when to plan again, and what to do when the way is blocked.', covers: 'Behavior trees, planning again, and ways out: clear the map, turn, wait, back up.', gives: 'A robot that reaches any point on the map by itself.' },
];
