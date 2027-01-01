/** What each lecture of the navigation course is for, in the order of `navigationLectures`. Follows docs/navigation-course.md. */
/** A page of the Nav2 documentation: its name there and its path below NAV2. */
export type Page = [name: string, path: string];
export interface Duty { ask: string; why: string; covers: string; gives: string; parts: Page[]; tutorial: Page }
export const NAV2 = 'https://docs.nav2.org/rolling/';
const SERVERS = 'configuration_and_development/configuration_guide/core_servers/', SETUP = 'configuration_and_development/first_time_robot_setup_guide/', GENERAL = 'tutorials/general_tutorials/', PLUGINS = 'tutorials/plugin_tutorials/';
export const duties: Duty[] = [
  { ask: 'What does it take to drive?', why: 'Nav2 is many programs that work together. Without the whole picture, you cannot tell where each one fits.', covers: 'The servers of Nav2, what goes in and what comes out, and who starts them.', gives: 'The way from a goal to turning wheels.',
    parts: [['Lifecycle Manager', SERVERS + 'configuring_lifecycle_manager/']], tutorial: ['Navigation Concepts', 'getting_started/navigation_concepts/'] },
  { ask: 'Where is the robot?', why: 'A goal on the map means nothing until the robot knows where on the map it is.', covers: 'The frames map, odom and base_link, odometry, AMCL and SLAM Toolbox.', gives: 'The pose every other part asks for.',
    parts: [['AMCL', 'configuration_and_development/configuration_guide/others/configuring_amcl/']], tutorial: ['Mapping and Localization', SETUP + 'sensors/mapping_localization/'] },
  { ask: 'What stands in the way now?', why: 'The old map does not have the chair somebody put there today.', covers: 'Depth images, the TSDF, the ESDF, and a flat map.', gives: 'The cells with an obstacle, kept up to date.',
    parts: [['Costmap 2D', SERVERS + 'costmap_2d/']], tutorial: ['Lidar-Free, Vision-Based Navigation', GENERAL + 'isaac_perceptor/'] },
  { ask: 'How near may it go?', why: 'A path right along an obstacle makes the side of the robot hit it.', covers: 'The static, obstacle and inflation layers, the footprint, and keepout zones.', gives: 'A cost for every cell, for the planner and for the controller.',
    parts: [['Costmap 2D', SERVERS + 'costmap_2d/']], tutorial: ['Navigating with Keepout Zones', GENERAL + 'navigation2_with_keepout_filter/navigation2_with_keepout_filter/'] },
  { ask: 'Which way to the goal?', why: 'The robot knows where it may drive, but has no way to the goal yet.', covers: 'Planner plugins, A* on the costmap, and which planner suits which robot.', gives: 'A path from the robot to the goal.',
    parts: [['Planner Server', SERVERS + 'configuring_planner_server/']], tutorial: ['Writing a New Planner Plugin', PLUGINS + 'writing_new_planner_plugin/writing_new_planner_plugin/'] },
  { ask: 'How fast, and where to?', why: 'A path is a line. The motors need a speed.', covers: 'Controller plugins, and MPPI: try many motions, score them, mix the good ones.', gives: 'The next speed command, many times a second.',
    parts: [['Controller Server', SERVERS + 'controller_server/']], tutorial: ['Writing a New Controller Plugin', PLUGINS + 'writing_new_controller_plugin/writing_new_controller_plugin/'] },
  { ask: 'What if someone steps in?', why: 'The costmap takes time to change. Someone who steps in front of the robot cannot wait for it.', covers: 'The Velocity Smoother, and zones that slow or stop the robot straight from the sensor data.', gives: 'A speed that is smooth, and safe to send to the wheels.',
    parts: [['Velocity Smoother', SERVERS + 'configuring_velocity_smoother/'], ['Collision Monitor', SERVERS + 'collision_monitor/']], tutorial: ['Using Collision Monitor', GENERAL + 'using_collision_monitor/using_collision_monitor/'] },
  { ask: 'What if it gets stuck?', why: 'Something has to decide when to plan again, and what to do when the way is blocked.', covers: 'Behavior trees, and the ways out: clear the costmap, or have the Behavior Server spin, wait or back up.', gives: 'A robot that reaches any free point on the map by itself.',
    parts: [['BT Navigator', SERVERS + 'configuring_bt_navigator/'], ['Behavior Server', SERVERS + 'configuring_behavior_server/']], tutorial: ['Detailed Behavior Tree Walkthrough', 'getting_started/nav2_behavior_trees/detailed_behavior_tree_walkthrough/detailed_behavior_tree_walkthrough/'] },
];
