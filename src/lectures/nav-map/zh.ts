/** Chinese for the map of the navigation course; the terms follow docs/zh-glossary.md. */
import { addZh } from '../../lib/i18n';
import '../zh';

addZh({
  'Map of the course': '課程路線圖', 'Where you end up': '課程目標', 'Why you need it': '為什麼需要', 'What it covers': '內容', 'You leave with': '學完得到', planned: '規劃中',
  'Robot navigation': '機器人導航',
  'Give it a point on the map, and the robot drives there by itself, round whatever stands in the way.': '在地圖上指定一個位置，機器人就會自己開過去，並繞過路上的障礙物。',
  'We follow Nav2, the navigation software of ROS 2. You need basic Python, matrix multiplication, and what a pose is.': '依照 ROS 2 的導航軟體 Nav2 的架構。需要基本的 Python、矩陣乘法，並知道位姿是什麼。',
  'The robot on its map, with a path round a chair': '地圖上的機器人，路徑繞過椅子',
  'Where can it not go?': '哪裡不能走？', 'What it sees becomes a map of costs.': '把看到的東西變成 costmap。',
  'How does it get there?': '怎麼走過去？', 'A path, then speeds, then wheels.': '先有路徑，再有速度，最後轉動輪子。',
  'Given: the old map and the pose': '已經有：舊地圖和位姿', 'Both come from the LiDAR SLAM course.': '由 LiDAR SLAM 課程提供。',
  'It is at the goal': '到達目標',
  'the way is blocked: plan again': '路被擋住：重新規劃',

  'The whole system': '整套系統', nvblox: 'nvblox', 'nvblox: from depth images to obstacles': 'nvblox：從深度影像到障礙物', 'The costmap': 'Costmap', 'A*': 'A*', MPPI: 'MPPI', 'Four wheels that steer': '四輪轉向', 'The behavior tree': '行為樹',

  'What does it take to drive?': '要開過去，需要哪些部分？', 'Many programs work together. Without the whole picture, you cannot tell where each one fits.': '導航由許多程式合作完成。沒看過全貌，就不知道每個程式接在哪裡。', 'The parts of Nav2, what goes into each and what comes out.': 'Nav2 的組成，以及每個部分的輸入和輸出。', 'The way from a goal to turning wheels.': '從目標到輪子轉動的完整流程。',
  'What stands in the way now?': '現在有什麼擋在路上？', 'The old map does not have the chair somebody put there today.': '舊地圖上沒有今天才放的椅子。', 'Depth images, the TSDF, the ESDF, and a flat map.': '深度影像、TSDF、ESDF，以及壓平後的 2D 地圖。', 'The cells with an obstacle, kept up to date.': '哪些格子有障礙物，並持續更新。',
  'How near may it go?': '可以離障礙物多近？', 'A path right along an obstacle makes the side of the robot hit it.': '路徑貼著障礙物，機器人的側面就會撞上去。', 'The layers of the costmap, inflation, the outline of the robot.': 'costmap 的各層、膨脹，以及機器人的外形。', 'A cost for every cell of the floor.': '地板上每一格的成本。',
  'Which way to the goal?': '走哪條路到目標？', 'The robot knows where it may drive, but has no way to the goal yet.': '知道哪裡可以走，但還沒有到目標的路。', 'Searching a grid, the heuristic, paths that keep off the walls.': '在格子上搜尋、啟發函數，以及避開牆的路徑。', 'A path from the robot to the goal.': '從機器人到目標的路徑。',
  'How fast, and where to?': '下一刻往哪裡、開多快？', 'A path is a line. The motors need a speed.': '路徑只是一條線，馬達需要的是速度。', 'Trying many motions, scoring them, mixing the good ones.': '試算許多種走法、評分，再把好的加權平均。', 'The next speed command, several times a second.': '下一刻的速度指令，每秒更新好幾次。',
  'Can the wheels follow?': '輪子跟得上嗎？', 'The command may change direction at once. The wheels have to turn first.': '指令可以馬上換方向，輪子卻要先轉過去。', 'The angle and speed of each wheel, their limits, a last check before a collision.': '每個輪子的角度與速度、各自的限制，以及碰撞前的最後檢查。', 'Commands the wheels can follow.': '輪子跟得上的指令。',
  'What if it gets stuck?': '卡住了怎麼辦？', 'Somebody has to decide when to plan again, and what to do when the way is blocked.': '要有人決定何時重新規劃，以及路被擋住時該做什麼。', 'Behavior trees, planning again, and ways out: clear the map, turn, wait, back up.': '行為樹、重新規劃，以及脫困的方法：清除地圖、旋轉、等待、後退。', 'A robot that reaches any point on the map by itself.': '能自己到達地圖上任何一點的機器人。',
});
