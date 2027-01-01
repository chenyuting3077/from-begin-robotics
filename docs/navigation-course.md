# 機器人導航課程規劃

狀態：草案，待確認。

## 終點

**在地圖上指定一個位置，AMR 自己開過去，並繞過路上的障礙物。**

- **起點**：會基本的 Python 與矩陣乘法；知道機器人的位姿是什麼（LiDAR SLAM 第 1 講）。
- **為什麼學**：定位只回答「我在哪裡」，還不會動。

## 主線

主要介紹 Nav2 的元件，每講一個。

```text
需要知道什麼：1 Nav2 全貌 ─→ 2 TF 與定位 ─→ 3 Costmap 2D ←┄ 補充：nvblox
                                              │ 規劃和控制都用
怎麼走過去：  4 Planner Server ─→ 5 Controller Server ─→ 6 Collision Monitor ─→ 7 BT Navigator ─→ 到達目標（終點）
              ↑ 路被擋住：第 7 講決定重新規劃
```

## 每講的職責

| 講 | 為什麼要學（少了它會怎樣） | 拿到什麼 | 交出什麼 | 誰會用到 |
|---|---|---|---|---|
| 1 Nav2 全貌 | 不知道每個程式接在哪裡 | — | 從目標到輪子轉動的整條流程 | 全部 |
| 2 TF 與定位 | 不知道自己在地圖上的哪裡 | 地圖、里程計、LiDAR | 機器人位姿 | 3 到 7、nvblox |
| 3 Costmap 2D | 路徑貼著障礙物，車身會撞到 | Map Server 的地圖、LiDAR 或 nvblox 的障礙物 | 每格的成本 | 4、5 |
| 4 Planner Server（A*） | 知道哪裡能走，還沒有路 | costmap、目標 | 一條平順的路徑 | 5 |
| 5 Controller Server（MPPI） | 路徑不是馬達指令 | 路徑、costmap | 下一刻的速度 | 6 |
| 6 Collision Monitor | costmap 更新需要時間，有人突然走到前面時來不及 | 速度、感測器資料 | 平順、可以安全送出的速度 | 輪子 |
| 7 BT Navigator | 沒有程式決定何時重新規劃、卡住時做什麼 | 第 4、5 講的規劃與控制 | 能自己到達目標的機器人 | 終點 |
| 補充：nvblox | 事先建的地圖沒有今天才放的椅子 | 深度影像、機器人位姿 | 地板上哪些格子有障礙物 | 3 |

## 每講附的官方文件

放在各講頁尾，不放課程頁：元件名稱和講名重複，還沒寫的講也用不到。

| 講 | Nav2 元件 | 官方教學 |
|---|---|---|
| 1 Nav2 全貌 | [Lifecycle Manager](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_lifecycle_manager/) | [Navigation Concepts](https://docs.nav2.org/rolling/getting_started/navigation_concepts/) |
| 2 TF 與定位 | [AMCL](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/others/configuring_amcl/) | [Mapping and Localization](https://docs.nav2.org/rolling/configuration_and_development/first_time_robot_setup_guide/sensors/mapping_localization/) |
| 3 Costmap 2D | [Map Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/map_server/), [Costmap 2D](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/costmap_2d/) | [Navigating with Keepout Zones](https://docs.nav2.org/rolling/tutorials/general_tutorials/navigation2_with_keepout_filter/navigation2_with_keepout_filter/) |
| 4 Planner Server | [Planner Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_planner_server/), [Smoother Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_smoother_server/) | [Writing a New Planner Plugin](https://docs.nav2.org/rolling/tutorials/plugin_tutorials/writing_new_planner_plugin/writing_new_planner_plugin/), [Adding a Smoother to a BT](https://docs.nav2.org/rolling/tutorials/general_tutorials/adding_smoother/adding_smoother/) |
| 5 Controller Server | [Controller Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/controller_server/) | [Writing a New Controller Plugin](https://docs.nav2.org/rolling/tutorials/plugin_tutorials/writing_new_controller_plugin/writing_new_controller_plugin/) |
| 6 Collision Monitor | [Velocity Smoother](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_velocity_smoother/), [Collision Monitor](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/collision_monitor/) | [Using Collision Monitor](https://docs.nav2.org/rolling/tutorials/general_tutorials/using_collision_monitor/using_collision_monitor/) |
| 7 BT Navigator | [BT Navigator](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_bt_navigator/), [Behavior Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_behavior_server/) | [Detailed Behavior Tree Walkthrough](https://docs.nav2.org/rolling/getting_started/nav2_behavior_trees/detailed_behavior_tree_walkthrough/detailed_behavior_tree_walkthrough/) |
| 補充：nvblox | [Costmap 2D](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/costmap_2d/) | [Lidar-Free, Vision-Based Navigation](https://docs.nav2.org/rolling/tutorials/general_tutorials/isaac_perceptor/) |

## 取捨

- **主要介紹 Nav2 元件與教學（2027-01-01 定；講次待確認）**：講名用元件的名稱，A* 和 MPPI 是 Planner Server 與 Controller Server 裡的演算法。
- **併入現有講次（2027-01-01 定）**：Map Server 併入第 3 講，靜態層用的就是這張地圖；Smoother Server 併入第 4 講，接在規劃之後。
- **不教**：Route Server、Waypoint Follower、Docking Server，不是到達單一目標的必經步驟。
- **第 2 講只講 Nav2 怎麼取得位姿**：定位與建圖的演算法在 LiDAR SLAM 課程。
- **第 6 講和 costmap 沒有箭頭**：Collision Monitor 直接讀感測器資料，不經過 costmap。Velocity Smoother 接在同一條速度指令上，併入這講。
- **nvblox 是補充講次（2027-01-01 定）**：它不是 Nav2 的元件，只是 costmap 障礙物的一種來源；不看這講，主線也接得起來。補充講次沒有編號，排在清單最後。
- **不教四輪轉向（2027-01-01 定）**：輪子怎麼跟上速度指令屬於車體，不屬於 Nav2。
- **不教用語言指定目標（2027-01-01 定）**：ReMEmbR、最後一段路、工具呼叫移出課程，終點停在到達座標。
- **nvblox 放在導航課（2026-12-30 定）**：它不做定位，位姿由外部給，所以不放 LiDAR SLAM。這講只從導航用途寫，不教網格重建、上色和動態物體。
- **主角沿用 LiDAR SLAM 第 1 講的 AMR**，加上四台深度相機。
- **不放**：客戶、專案代號、系統操作步驟。現場影像與實測數據要先確認能公開，否則用自己搭的場景。

## 補充講次 nvblox：故事線

主旨：**nvblox 把每台相機各自看到的深度，合成一張「地板上哪些格子不能走」的地圖。**

出處與用詞見 [research/nvblox-terms.md](research/nvblox-terms.md)。數值用我們 AMR 的設定：5 cm voxel、截斷 20 cm、相機 3 m 內、高度帶 0.04–0.4 m。

```text
深度影像 ─→ TSDF（第 2、3 節）─→ 高度帶壓成 2D（第 4 節）─→ ESDF（第 5 節）─→ Nav2 costmap（第 6 節）
              ↑____ 每張新影像都更新 ____|
```

| 節 | 主旨 | 畫面 | 式子 |
|---|---|---|---|
| 1 問題 | 事先建的地圖沒有今天的椅子；相機看得到，但影像不是地圖 | 左：舊地圖上的路徑穿過椅子。右：同一刻的深度影像 | — |
| 2 一張深度影像 | 一條視線說了三件事：前面是空的、這裡有表面、後面不知道 | 側面看一條視線穿過 voxel，依序填值 | $d = z_{\text{surface}} - z_{\text{voxel}}$，截斷到 ±20 cm |
| 3 很多張影像 | 每張都有誤差，加權平均後表面才穩定；椅子搬走後會慢慢忘記 | 左：只用最新一張。右：融合的結果；主角都是第 1 節的椅子 | 加權平均與權重上限；衰減 |
| 4 壓成 2D | 只有和車身同高的東西會撞到：桌面不算，桌腳算 | 上：房間的體素，高度帶亮起。下：壓平後的 2D 地圖 | 每一柱取最小的 $d$ |
| 5 ESDF | 截斷後只知道「超過 20 cm」；ESDF 補上到最近障礙物的距離 | TSDF 到頂；ESDF 照 nvblox 的順序逐步傳開：區塊內沿 x、y 掃，再交給相鄰區塊 | $\min_{o}\lVert \mathbf{x}-\mathbf{o}\rVert$，上限 2 m |
| 6 交給 Nav2 | 我們只用「是不是障礙物」，距離由 inflation 重算 | 三欄：ESDF → 二值 → 外擴；按鈕切換二值與非二值 | 二值規則 |
| 7 跑一次 | 椅子在時機器人繞過去；椅子搬走，路徑恢復 | 整條流程跟著 AMR 走，流程圖輪流亮 | — |

### 要點破的誤解

- TSDF 的值是沿相機正前方的深度差，不是到最近表面的距離（第 2 節）。
- 沒看過不等於沒有障礙物（第 6 節）：這些格子不改 costmap，設定不同時可能當成可以走。
- 這個用法不需要 ESDF 的距離，但不能說 ESDF 沒有用（第 6 節）。

### 顏色

| 角色 | 用在 |
|---|---|
| 空的 | TSDF 正值 |
| 表面 | $d = 0$ 附近 |
| 後面 | 深灰：TSDF 負值 |
| 沒看過 | 灰，全講一致 |
| 障礙物 | 灰白：實體體素、2D 格子、costmap |
| 離障礙物近、成本高 | 紅；越遠越偏藍紫，ESDF 和 costmap 同方向 |
| 機器人會碰到 | 青，只用在 costmap，所以 ESDF 的漸層不含青色 |
| 機器人與路徑 | AMR、路徑 |

### 對照實驗

- **椅腳變粗是截斷造成的**：椅子四周的障礙物格子，截斷 5、10、20 cm 時是 8、18、35 格，椅腳本身只占 4 格。
- **上限讓地圖跟得上變化**：先看椅子 1000 張再搬走，在 1 m 外有上限時約 29 張全部清除，沒有上限時超過 2500 張；距離 2.5 m 時有上限也要約 197 張。

### 資料

虛構場景：走廊加一張桌子、一張椅子，深度由程式算出並加上誤差。不下載資料檔，也沒有公開授權的問題。

## 還不確定

- inflation 的 0.35 m 是外擴半徑還是額外加的距離，要看實際的 Nav2 設定。
- 實際的融合權重、衰減和 `track_unknown_space` 用哪些值；上面引用的是官方預設。
- 第 7–9 講要不要另開一門「語意導航」。
