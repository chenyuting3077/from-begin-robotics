/** Chinese for the map of the navigation course; the terms follow docs/zh-glossary.md. */
import { addZh } from '../../lib/i18n';
import '../zh';

addZh({
  'Map of the course': '課程路線圖', 'Where you end up': '課程目標', 'Why you need it': '為什麼需要', 'What it covers': '內容', 'You leave with': '學完得到', planned: '規劃中', Extra: '補充',
  'Robot navigation with Nav2': '機器人導航：Nav2',
  'Give it a point on the map, and the robot drives there by itself, round whatever stands in the way.': '在地圖上指定一個位置，機器人就會自己開過去，並繞過路上的障礙物。',
  'Each lecture explains one part of Nav2, the navigation software of ROS 2. You need basic Python, matrix multiplication, and what a pose is.': '每一講介紹 Nav2（ROS 2 的導航軟體）的一個元件。需要基本的 Python、矩陣乘法，並知道位姿是什麼。',
  'The robot on its map, with a path round a chair': '地圖上的機器人，路徑繞過椅子',
  'What does it need to know?': '需要知道什麼？', 'Where it is, and where it cannot go.': '自己在哪裡，以及哪裡不能走。',
  'How does it get there?': '怎麼走過去？', 'A path, a speed, and somebody in charge.': '先有路徑，再有速度，並由行為樹指揮。',
  'It is at the goal': '到達目標', 'the way is blocked: plan again': '路被擋住：重新規劃',

  'How Nav2 fits together': 'Nav2 架構', 'TF and localization': 'TF 與定位', nvblox: 'nvblox', 'nvblox: from depth images to obstacles': 'nvblox：從深度影像到障礙物', 'Costmap 2D': 'Costmap 2D', 'Planner Server': 'Planner Server', 'Controller Server': 'Controller Server', 'Collision Monitor': 'Collision Monitor', 'BT Navigator': 'BT Navigator',

  'What does it take to drive?': '要開過去，需要哪些部分？', 'Nav2 is many programs that work together. Without the whole picture, you cannot tell where each one fits.': 'Nav2 由許多程式合作完成導航。不知道它們怎麼接起來，就說不出每個程式負責哪一段。', 'The servers of Nav2, what goes in and what comes out, and who starts them.': 'Nav2 的各個 server、輸入和輸出，以及由誰啟動。', 'The way from a goal to turning wheels.': '從目標到輪子轉動的完整流程。',
  'Where is the robot?': '機器人在哪裡？', 'A goal on the map means nothing until the robot knows where on the map it is.': '不知道自己在地圖上的哪裡，就不知道該往哪裡走。', 'The frames map, odom and base_link, odometry, AMCL and SLAM Toolbox.': 'map、odom、base_link 三個座標系，里程計、AMCL 與 SLAM Toolbox。', 'The pose every other part asks for.': '其他部分都要用到的位姿。',
  'What stands in the way now?': '現在有什麼擋在路上？', 'The old map does not have the chair somebody put there today.': '舊地圖上沒有今天才放的椅子。', 'Depth images, the TSDF, the ESDF, and a flat map.': '深度影像、TSDF、ESDF，以及壓平後的 2D 地圖。', 'The cells with an obstacle, kept up to date.': '哪些格子有障礙物，並持續更新。',
  'How near may it go?': '可以離障礙物多近？', 'A path right along an obstacle makes the side of the robot hit it.': '路徑貼著障礙物，機器人的側面就會撞上去。', 'The map from the Map Server, the static, obstacle and inflation layers, the footprint, and keepout zones.': 'Map Server 提供的地圖、靜態層、障礙物層、膨脹層、機器人的覆蓋區，以及禁止進入的區域。', 'A cost for every cell, for the planner and for the controller.': '每一格的成本，供規劃和控制使用。',
  'Which way to the goal?': '走哪條路到目標？', 'The robot knows where it may drive, but has no way to the goal yet.': '知道哪裡可以走，但還沒有到目標的路。', 'Planner plugins, A* on the costmap, which planner suits which robot, and the Smoother Server.': '規劃器外掛、在 costmap 上搜尋的 A*、各種機器人適合的規劃器，以及 Smoother Server。', 'A smooth path from the robot to the goal.': '從機器人到目標的平順路徑。',
  'How fast, and where to?': '下一刻往哪裡、開多快？', 'A path is a line. The motors need a speed.': '路徑只是一條線，馬達需要的是速度。', 'Controller plugins, and MPPI: try many motions, score them, mix the good ones.': '控制器外掛，以及 MPPI：試算許多種走法、評分，再把好的加權平均。', 'The next speed command, many times a second.': '下一刻的速度指令，每秒更新許多次。',
  'What if someone steps in?': '有人突然走到前面呢？', 'The costmap takes time to change. Someone who steps in front of the robot cannot wait for it.': 'costmap 更新需要時間，有人突然走到前面時來不及等。', 'The Velocity Smoother, and zones that slow or stop the robot straight from the sensor data.': 'Velocity Smoother，以及直接依感測器資料減速或停車的區域。', 'A speed that is smooth, and safe to send to the wheels.': '平順、可以安全送到輪子的速度。',
  'What if it gets stuck?': '卡住了怎麼辦？', 'Something has to decide when to plan again, and what to do when the way is blocked.': '要有程式決定何時重新規劃，以及路被擋住時該做什麼。', 'Behavior trees, and the ways out: clear the costmap, or have the Behavior Server spin, wait or back up.': '行為樹，以及脫困方法：清除 costmap，或由 Behavior Server 執行旋轉、等待、後退。', 'A robot that reaches any free point on the map by itself.': '能自己到達地圖上任何可通行位置的機器人。',
});
