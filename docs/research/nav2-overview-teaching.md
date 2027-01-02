# Nav2 整體架構怎麼教：用語、資料流與各家安排（導航第 1 講）

查詢日期：2027-01-02。只採一手來源；沒讀到原文的標「未驗證」，自己推的標「推測」並寫怎麼驗證。沒有編譯或執行，全部是讀文件與原始碼。

讀過的原文與版本：

| 簡稱 | 來源 | 讀了什麼 |
|---|---|---|
| 原始碼 | [navigation2](https://github.com/ros-navigation/navigation2/tree/60cc8ca07214f81c9211b518a387fc3b09abc0e6) `60cc8ca`（2026-12-29） | bringup、參數檔、lifecycle manager、預設 BT、相關 server 的片段 |
| 官方文件 | [docs.nav2.org 原始檔](https://github.com/ros-navigation/docs.nav2.org/tree/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs) `10e4937`（網站：[Navigation Concepts](https://docs.nav2.org/rolling/getting_started/navigation_concepts/)） | Concepts 五頁、Quickstart、Setup Guide 的首頁與 TF、BT walkthrough、Lifecycle Manager、Collision Monitor、Velocity Smoother |
| Marathon 2 | Macenski et al. 2020，[arXiv 2003.00368](https://arxiv.org/abs/2003.00368) LaTeX 原始檔 | introduction、design、架構圖 |
| Survey | Macenski et al. 2023，[arXiv 2307.15236](https://arxiv.org/abs/2307.15236) LaTeX 原始檔 | 章節結構、Behavior Trees 與 Key Utilities 兩節 |
| lifecycle | ROS 2 design [node_lifecycle](https://design.ros2.org/articles/node_lifecycle.html) | 狀態與轉移 |
| REP 105 | [Coordinate Frames for Mobile Platforms](https://www.ros.org/reps/rep-0105.html) | frame 與發布權責 |

名詞一句話：

- **node / topic / action**：node 是一個 ROS 2 程式單元；topic 是單向廣播，不回覆；action 是「送出目標 → 執行中回 feedback → 最後回 result，可取消」的長工作介面（[ros2.md:12](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/navigation_concepts/ros2.md#L12)）。
- **server**：這裡指提供 action 的 node。**plugin**：server 裡執行期載入、可換的演算法（[navigation_servers.md:12-25](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/navigation_concepts/navigation_servers.md#L12-L25)）。
- **lifecycle node（managed node）**：有明確啟動狀態機的 node。
- **behavior tree（BT）**：用樹描述「先做什麼、失敗了做什麼」的流程。
- **costmap**：每格存成本的 2D 網格。
- **TF**：座標系之間的變換樹。

## 1. 各家怎麼教

| 來源 | 順序 | 起手例子 | 圖與互動 | 點破的誤解 |
|---|---|---|---|---|
| 官方首頁 | 一段 overview → 一張方塊圖 | 「從 A 點到 B 點」 | 方塊圖（[index.md:69](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/index.md#L69)，圖檔 `assets/nav2_architecture.png`）：上方 Waypoint Follower／Autonomy System → BT Navigator → Controller、Planner、Behavior、Smoother、Route；左側進 BT、TF、map、Sensor Data；下方 Velocity Smoother → Collision Monitor → Robot Base | — |
| Navigation Concepts | 首頁卡片列 ROS 2（action、lifecycle、bond）→ BT → Servers → State Estimation → Environmental Representation | 沒有貫穿的例子；BT 用踢足球（[behavior_trees.md](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/navigation_concepts/behavior_trees.md)） | 幾乎只有文字，首頁嵌一支影片（未看） | 不一定要 LiDAR（[state_estimation.md](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/navigation_concepts/state_estimation.md)）；planner 在 ROS 1 的「local planner」現在叫 controller（[navigation_servers.md:59](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/navigation_concepts/navigation_servers.md#L59)） |
| Quickstart | 安裝 → 啟動模擬 → Startup → 設初始位姿 → 設目標 → 看它走 | TurtleBot3 + RViz | 截圖與 GIF；互動就是 RViz 的兩個按鈕 | 剛啟動時機器人不知道自己在哪，要先給初始位姿（[quickstart.md:75-90](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/quickstart/quickstart.md#L75-L90)） |
| First-Time Robot Setup Guide | TF → URDF → SDF → odometry → 感測器 → 建圖與定位 → footprint → plugin → lifecycle | 自建差速車 | TF 樹圖、簡單車加雷射的圖 | `map→odom` 和 `odom→base_link` 由不同程式給（[setup_transforms.md](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/configuration_and_development/first_time_robot_setup_guide/transformation/setup_transforms.md)） |
| Marathon 2 §Design | Reliable（lifecycle）→ Modular（BT navigator + task server）→ 擴充 → 感知、狀態估計 | Tiago、RB-1 在校園跑馬拉松距離 | 架構圖（BT Navigator 在上，Recovery／Controller／Planner Server 在下，各帶 plugin 與 costmap）、一張 computation graph、一棵 BT | server 裡的演算法、BT 的邏輯都能在執行期換，不用重新編譯 |
| Survey | 按演算法分章（planner、controller、smoother、感知、BT、狀態估計、定位與建圖、工具） | 沒有 | 演算法路徑比較圖、BT 圖、Collision Monitor zone 圖 | BT Navigator 是最高層元件，收請求後照樹處理（§Overview of Behavior Trees） |
| [Articulated Robotics](https://articulatedrobotics.xyz/tutorials/mobile-robot/applications/nav2/)（二手） | 什麼是導航 → 安裝與 twist_mux → 模擬 → 實機 → 改用存好的地圖 + AMCL | 自建小車開到指定點 | GIF、costmap 截圖、一張沒說明的架構圖 | SLAM 地圖和 costmap 是兩回事；costmap 一團亂可能是定位的問題 |
| [The Construct 課程公告](https://discourse.openrobotics.org/t/announcement-new-course-ros2-navigation/18753)（二手） | 建圖 → 定位 → 規劃 → 避障 | TurtleBot3 模擬 | 未讀到課程內容 | — |
| [Northwestern 課程筆記](https://nu-msr.github.io/ros_notes/ros2/navigation.html)（二手） | Overview → frames → 元件 → 套件 → 怎麼跑 | — | 沒有圖 | 廠商給的導航設定常要大幅調參 |

觀察：

- 官方教材有兩種順序：照「概念」分類（Concepts、Survey），或照「設定一台車要做的事」（Setup Guide、Quickstart）。**查到的來源沒有一個跟著一個目標走完整條流程**。
- 各家二手教材的順序都是任務順序（建圖、定位、規劃、避障），不是 node 順序。
- 沒找到公開的大學講義或教科書章節專講 Nav2 架構（只搜過網頁，不代表沒有）。The Construct 的課程頁抓不到單元清單（未驗證）。

## 2. 原文用詞

### 2.1 server、action、topic

| 元件（node 名） | 一句話職責 | 吃 | 吐 | 出處 |
|---|---|---|---|---|
| Map Server（`map_server`） | 發布事先建好的地圖 | 地圖檔 | topic `map` | [map_server.cpp:85-87](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_map_server/src/map_server/map_server.cpp#L85-L87) |
| AMCL（`amcl`） | 在地圖上定位 | `map`、`scan`、TF `odom→base`、`initialpose` | TF `map→odom`、`amcl_pose` | [amcl_node.cpp:895-932](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_amcl/src/amcl_node.cpp#L895-L932)、[amcl_node.cpp:1440-1444](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_amcl/src/amcl_node.cpp#L1440-L1444) |
| BT Navigator（`bt_navigator`） | 照 BT 呼叫其他 server | action `NavigateToPose`／`NavigateThroughPoses`；topic `goal_pose` | 對下游送 action | [navigate_to_pose.cpp:56-58](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bt_navigator/src/navigators/navigate_to_pose.cpp#L56-L58) |
| Planner Server（`planner_server`），內含 global costmap | 算整條路徑 | action `ComputePathToPose`（`compute_path_to_pose`） | result 的 `path`；另發 topic `plan` | [planner_server.cpp:53-54](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_planner/src/planner_server.cpp#L53-L54)、[planner_server.cpp:126-134](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_planner/src/planner_server.cpp#L126-L134) |
| Smoother Server（`smoother_server`） | 把路徑修順 | action `SmoothPath`（`smooth_path`） | 路徑；topic `plan_smoothed` | [nav2_smoother.cpp:91-95](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_smoother/src/nav2_smoother.cpp#L91-L95) |
| Controller Server（`controller_server`），內含 local costmap | 沿路徑算下一刻速度 | action `FollowPath`（`follow_path`）、`odom` | `cmd_vel`（remap 成 `cmd_vel_nav`） | [controller_server.cpp:52-53](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_controller/src/controller_server.cpp#L52-L53)、[controller_server.cpp:199-207](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_controller/src/controller_server.cpp#L199-L207) |
| Behavior Server（`behavior_server`） | 原地轉、後退、等 | action `spin`、`backup`、`wait`、`drive_on_heading`、`assisted_teleop`（每個 plugin 一個 action） | `cmd_vel`（remap 成 `cmd_vel_nav`） | [timed_behavior.hpp:139-147](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_behaviors/include/nav2_behaviors/timed_behavior.hpp#L139-L147) |
| Velocity Smoother（`velocity_smoother`） | 限制速度與加速度 | `cmd_vel`（remap 成 `cmd_vel_nav`） | `cmd_vel_smoothed` | [velocity_smoother.cpp:144-147](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_velocity_smoother/src/velocity_smoother.cpp#L144-L147) |
| Collision Monitor（`collision_monitor`） | 最後一道煞車 | `cmd_vel_smoothed`、`scan`、footprint | `cmd_vel` | [nav2_params.yaml:516-546](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L516-L546) |
| Waypoint Follower | 依序跑多個點（本課不教） | — | 呼叫 NavigateToPose | [navigation_servers.md:111](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/navigation_concepts/navigation_servers.md#L111) |
| Lifecycle Manager（`lifecycle_manager_nav2`） | 依序啟動、監看、關閉上面全部 | 參數 `node_names` | service `manage_nodes`、`is_active` | [lifecycle_manager.cpp:226-243](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L226-L243) |

- `NavigateToPose` 的 goal 是 `pose` 和 `behavior_tree`；feedback 有 `current_pose`、`distance_remaining`、`number_of_recoveries` 等（[NavigateToPose.action](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_msgs/action/NavigateToPose.action)）。
- `ComputePathToPose` goal 有 `planner_id`，`FollowPath` goal 有 `controller_id`：呼叫端用名字指定 plugin（[ComputePathToPose.action](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_msgs/action/ComputePathToPose.action)、[FollowPath.action](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_msgs/action/FollowPath.action)）。
- topic `goal_pose` 進 BT Navigator 後，它自己再送一個 `NavigateToPose` action 給自己（[navigate_to_pose.cpp:282-292](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bt_navigator/src/navigators/navigate_to_pose.cpp#L282-L292)）。走 topic 送目標的人拿不到 result。
- `cmd_vel` 類訊息預設是 `TwistStamped`，參數 `enable_stamped_cmd_vel`（[twist_publisher.hpp:59](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_util/include/nav2_util/twist_publisher.hpp#L59)）。

### 2.2 cmd_vel 鏈

```text
controller_server ─┐
                   ├─ cmd_vel_nav ─→ velocity_smoother ─ cmd_vel_smoothed ─→ collision_monitor ─ cmd_vel ─→ 底盤
behavior_server  ──┘
```

- remap：[navigation_launch.py:173](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/navigation_launch.py#L173)（controller）、[navigation_launch.py:216](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/navigation_launch.py#L216)（behavior）、[navigation_launch.py:249-250](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/navigation_launch.py#L249-L250)（smoother）。collision_monitor 沒 remap，進出 topic 由參數指定（[nav2_params.yaml:521-522](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L521-L522)）。
- 官方方塊圖只畫 Controller Server → Velocity Smoother，**沒畫 Behavior Server 的速度也走這條**。
- docking_server、following_server 也發 `cmd_vel`（[docking_server.cpp:44](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_docking/opennav_docking/src/docking_server.cpp#L44)、[following_server.cpp:48](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_following/opennav_following/src/following_server.cpp#L48)），launch 沒有 remap 它們（[navigation_launch.py:263-284](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/navigation_launch.py#L263-L284)），所以照這份設定會**繞過 smoother 和 Collision Monitor**。本課不教這兩個，但講義不要寫「所有速度都經過 Collision Monitor」。

### 2.3 TF

| 這段 | 誰發 | 出處 |
|---|---|---|
| `map → odom` | 定位（AMCL 或 SLAM） | [state_estimation.md:17-18](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/navigation_concepts/state_estimation.md#L17-L18)、[REP 105:204-215](https://github.com/ros-infrastructure/rep/blob/11ca24a41f31480dfb9562ba99f2a5b93d3ebda5/rep-0105.rst#L204-L215) |
| `odom → base_link`（或 `base_footprint`） | 里程計（輪子編碼器、IMU 融合等），**不是 Nav2** | 同上 |
| `base_link → 感測器` | 靜態，來自 URDF（robot_state_publisher） | [setup_transforms.md](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/configuration_and_development/first_time_robot_setup_guide/transformation/setup_transforms.md) |

- `map`、`odom`、`base_link` 串成一條，因為每個 frame 只能有一個 parent（[REP 105:140-170](https://github.com/ros-infrastructure/rep/blob/11ca24a41f31480dfb9562ba99f2a5b93d3ebda5/rep-0105.rst#L140-L170)）。所以 AMCL 算出 `map→base` 後，扣掉 `odom→base`，發的是 `map→odom`。
- AMCL 要知道初始位姿才發 TF（[amcl_node.cpp:922-926](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_amcl/src/amcl_node.cpp#L922-L926)）；參數 `set_initial_pose` 預設 false（[amcl_node.cpp:977](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_amcl/src/amcl_node.cpp#L977)）。
- 參數檔混用兩個 base frame：AMCL 與 Collision Monitor 用 `base_footprint`（[nav2_params.yaml:8](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L8)、[nav2_params.yaml:519](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L519)），bt_navigator、costmap、behavior_server 用 `base_link`（[nav2_params.yaml:46](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L46)、[nav2_params.yaml:249](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L249)）。

### 2.4 Lifecycle

- 4 個 primary state：Unconfigured、Inactive、Active、Finalized；另有 configuring、activating 等過渡狀態（[lifecycle:37-60](https://github.com/ros2/design/blob/93a415bf928751d37fce6f83215c521658e20c93/articles/node_lifecycle.md#L37-L60)）。
- 轉移：configure、cleanup、activate、deactivate、shutdown（另有 create、destroy）（[lifecycle:62-72](https://github.com/ros2/design/blob/93a415bf928751d37fce6f83215c521658e20c93/articles/node_lifecycle.md#L62-L72)）。

```text
unconfigured ─configure→ inactive ─activate→ active
unconfigured ←cleanup─── inactive ←deactivate─ active
任一個 ─shutdown→ finalized
```

- Inactive 的定義是「目前不做任何處理」，用來（重新）設定而不影響行為（[lifecycle:85-92](https://github.com/ros2/design/blob/93a415bf928751d37fce6f83215c521658e20c93/articles/node_lifecycle.md#L85-L92)）。它是正常的中間站，不是故障。
- configure 做參數、介面、記憶體配置；activate 啟用介面、開始處理（[ros2.md:31-55](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/navigation_concepts/ros2.md#L31-L55)）。
- 未驗證：design 文件說 inactive 時不讀 topic；`rclcpp_lifecycle` 實際上是否只擋 lifecycle publisher、subscription 照樣回呼，沒查。講義只說「不輸出」較保險。驗證：讀 `rclcpp_lifecycle` 原始碼，或在 inactive 的 node 加 log 看回呼。
- **bond**：server 和 lifecycle manager 之間的心跳連線（topic `bond`）。server 在 `on_activate` 建立（[planner_server.cpp:172](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_planner/src/planner_server.cpp#L172)、[lifecycle_node.hpp:375-390](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_ros_common/include/nav2_ros_common/lifecycle_node.hpp#L375-L390)），心跳週期 0.25 s。

## 3. 原始碼核對（`60cc8ca`）

### 3.1 怎麼組起來

- `bringup_launch.py` include SLAM 或 localization、keepout、speed zone、navigation 幾個 launch，把各自的 `get_lifecycle_nodes` 串成一份 `node_names`，交給**一個** `lifecycle_manager_nav2`（[bringup_launch.py:87-142](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/bringup_launch.py#L87-L142)、[bringup_launch.py:255-300](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/bringup_launch.py#L255-L300)）。
- 預設 `use_composition=True`：node 載進同一個 container 行程（[bringup_launch.py:213-217](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/bringup_launch.py#L213-L217)、[bringup_launch.py:244-254](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/bringup_launch.py#L244-L254)）。
- 預設（不跑 SLAM、keepout 與 speed zone 開著）的順序共 17 個：

| 來源 | node（依序） |
|---|---|
| [localization_launch.py:28-34](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/localization_launch.py#L28-L34) | `map_server`、`amcl` |
| [keepout_zone_launch.py:27-28](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/keepout_zone_launch.py#L27-L28) | `keepout_filter_mask_server`、`keepout_costmap_filter_info_server` |
| [speed_zone_launch.py:27-28](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/speed_zone_launch.py#L27-L28) | `speed_filter_mask_server`、`speed_costmap_filter_info_server` |
| [navigation_launch.py:27-40](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/navigation_launch.py#L27-L40) | `controller_server`、`smoother_server`、`planner_server`、`route_server`、`behavior_server`、`velocity_smoother`、`collision_monitor`、`bt_navigator`、`waypoint_follower`、`docking_server`、`following_server` |

- SLAM 時前兩個換成 SLAM 的清單（`map_saver`，[slam_launch.py:28-29](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/slam_launch.py#L28-L29)）。

### 3.2 Lifecycle Manager

| 事實 | 出處 |
|---|---|
| startup：**全部**依清單順序 configure，再**全部**依序 activate；任一失敗就中止 | [lifecycle_manager.cpp:380-395](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L380-L395)、[lifecycle_manager.cpp:333-351](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L333-L351) |
| deactivate、cleanup、shutdown 走反序 | [lifecycle_manager.cpp:352-366](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L352-L366) |
| 「shutdown」指令 = 全部 deactivate → 全部 cleanup → 全部 shutdown | [lifecycle_manager.cpp:370-378](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L370-L378) |
| `bond_timeout` 預設 4.0 s（0 關閉）、`bond_heartbeat_period` 0.25 s、`attempt_respawn_reconnection` true、`bond_respawn_max_duration` 10 s | [lifecycle_manager.cpp:51-59](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L51-L59) |
| activate 一個 node 後馬上建 bond，最多等 `bond_timeout` 的一半（log 印的卻是完整秒數） | [lifecycle_manager.cpp:280-308](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L280-L308) |
| `autostart` 在 manager 裡預設 false，bringup launch 預設傳 true | [lifecycle_manager.cpp:52](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L52)、[bringup_launch.py:207-211](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/bringup_launch.py#L207-L211) |
| 任一 server 心跳斷了：`reset(true)` 從清單尾端逐一 deactivate，碰到當機 node 的 service 不存在就丟例外、`changeStateForAllNodes` 回傳 false（hard change 也一樣），`||` 短路使 cleanup 不執行；當機 node 之前的 node 仍是 active（讀碼結論，未實跑；驗證：`use_composition:=False` 啟動後 kill planner_server，查各 node 狀態）。之後最多 10 s 內偵測到都回來就重新 startup | [lifecycle_manager.cpp:334-366、439-457](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L334-L457)、[lifecycle_service_client.cpp:39](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_util/src/lifecycle_service_client.cpp#L39)、[lifecycle_manager.cpp:547-632](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L547-L632) |
| service `~/manage_nodes`（STARTUP、PAUSE、RESUME、RESET、SHUTDOWN、CONFIGURE、CLEANUP）、`~/is_active` | [lifecycle_manager.cpp:123-152](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L123-L152)、[lifecycle_manager.cpp:226-243](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_lifecycle_manager/src/lifecycle_manager.cpp#L226-L243) |

respawn 要 launch 的 `use_respawn`（預設 False，composition 時無效）或外部 watchdog 才會發生（[navigation_launch.py:140-144](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/launch/navigation_launch.py#L140-L144)、[configuring_lifecycle_manager.md](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/configuration_and_development/configuration_guide/core_servers/configuring_lifecycle_manager.md)）。

### 3.3 nav2_params.yaml 的預設

| 項目 | 值 | 出處 |
|---|---|---|
| `controller_frequency` | 20 Hz | [nav2_params.yaml:97](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L97) |
| controller plugin | `FollowPath` = `nav2_mppi_controller::MPPIController`（`diff_drive`） | [nav2_params.yaml:137-164](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L137-L164) |
| planner plugin | `GridBased` = `nav2_navfn_planner::NavfnPlanner`，`use_astar: false` | [nav2_params.yaml:398-404](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L398-L404) |
| local costmap | 更新 5 Hz、發布 2 Hz；`odom` 座標、3×3 m rolling window、5 cm；voxel + inflation layer | [nav2_params.yaml:246-255](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L246-L255) |
| global costmap | 更新 1 Hz、發布 1 Hz；`map` 座標、5 cm；static + obstacle + inflation layer | [nav2_params.yaml:302-309](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L302-L309) |
| behavior 清單 | `spin`、`backup`、`drive_on_heading`、`assisted_teleop`、`wait` | [nav2_params.yaml:435-436](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L435-L436) |
| smoother plugin | `simple_smoother`、`route_smoother`（都是 SimpleSmoother） | [nav2_params.yaml:410-426](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L410-L426) |
| velocity smoother | 20 Hz、`OPEN_LOOP`、上限 0.5 m/s、2.0 rad/s | [nav2_params.yaml:502-514](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L502-L514) |
| collision monitor | 唯一的 polygon 是 `FootprintApproach`（`approach`，碰撞前 1.2 s），來源 `scan` | [nav2_params.yaml:516-546](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L516-L546) |
| BT | 沒設，用程式預設 `navigate_to_pose_w_replanning_and_recovery.xml` | [nav2_params.yaml:70-73](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L70-L73)、[navigate_to_pose.cpp:80-83](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bt_navigator/src/navigators/navigate_to_pose.cpp#L80-L83) |

注意：

- 第 4 講教 A*，但**預設 planner 是 Navfn 且 `use_astar: false`（即 Dijkstra）**。第 1 講的圖只寫「Planner Server」，不要寫「預設用 A*」。
- 預設的感測器輸入全是 `LaserScan`（AMCL、兩張 costmap、collision monitor）。主角的 3D LiDAR 要接進來需另設 point cloud 來源。

### 3.4 預設 Behavior Tree

檔案 [navigate_to_pose_w_replanning_and_recovery.xml](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bt_navigator/behavior_trees/navigate_to_pose_w_replanning_and_recovery.xml)：

```text
RecoveryNode（重試 6 次）
├─ PipelineSequence「邊規劃邊走」
│  ├─ 選 plugin（progress／goal checker、path handler、controller、planner）
│  ├─ RateController 1 Hz
│  │  └─ RecoveryNode（1 次）：ComputePathToPose ── 失敗 → 清 global costmap
│  └─ RecoveryNode（1 次）：FollowPath ── 失敗 → 清 local costmap
└─ 系統層恢復（目標一更新就中斷）：輪流做 清兩張 costmap → Spin 1.57 rad → Wait 5 s → BackUp 0.30 m
```

- RateController 1 Hz：[navigate_to_pose_w_replanning_and_recovery.xml:17-35](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bt_navigator/behavior_trees/navigate_to_pose_w_replanning_and_recovery.xml#L17-L35)。
- **「每秒重新規劃」不完全對**：目標沒更新、剩下路徑短於 4 m、且剩下的路徑仍有效時，沿用舊路徑，不呼叫 planner（[navigate_to_pose_w_replanning_and_recovery.xml:19-29](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bt_navigator/behavior_trees/navigate_to_pose_w_replanning_and_recovery.xml#L19-L29)、[is_goal_nearby_condition.cpp:53-130](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_behavior_tree/plugins/condition/is_goal_nearby_condition.cpp#L53-L130)）。
- `PipelineSequence`：後面的子節點 RUNNING 時，前面的照樣被 tick，所以走路和重新規劃同時進行（[nav2_specific_nodes.md:43-80](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/nav2_behavior_trees/nav2_specific_nodes/nav2_specific_nodes.md#L43-L80)）。
- 用到的 action：`ComputePathToPose`、`FollowPath`、`Spin`、`Wait`、`BackUp`；清 costmap 是 **service**。**沒有 `SmoothPath`**：Smoother Server 有啟動，預設樹不呼叫它。
- BackUp 包在子樹 `BackupWithReset`，同一地點附近不重複後退（[navigate_to_pose_w_replanning_and_recovery.xml:58-60](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bt_navigator/behavior_trees/navigate_to_pose_w_replanning_and_recovery.xml#L58-L60)）。

## 4. 來源之間的矛盾與落差

| 哪裡 | 說法 | 實際（`60cc8ca`） |
|---|---|---|
| 官方 BT walkthrough | XML 直接放 `BackUp`，根節點沒有 `reset_distance`（[detailed_behavior_tree_walkthrough.md:33-105](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/getting_started/nav2_behavior_trees/detailed_behavior_tree_walkthrough/detailed_behavior_tree_walkthrough.md#L33-L105)） | 用 `BackupWithReset` 子樹，根節點 `reset_distance="3.0"`，RoundRobin 有 `wrap_around` |
| Marathon 2 架構圖 | 只有 Recovery、Controller、Planner Server | Recovery Server 現在叫 Behavior Server；另有 smoother、velocity smoother、collision monitor 等 |
| 官方方塊圖 | 速度只從 Controller Server 出去 | Behavior Server 的速度也走同一條鏈（§2.2） |
| Articulated Robotics | `enable_stamped_cmd_vel` 預設 false | 這個 commit 預設 true（[twist_publisher.hpp:59](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_util/include/nav2_util/twist_publisher.hpp#L59)）；推測是 Jazzy 版本差異，驗證：看 jazzy branch 的同一行 |
| 官方 Velocity Smoother 設定頁 | 範例寫 `enable_stamped_cmd_vel: false`（[configuring_velocity_smoother.md:124](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/configuration_and_development/configuration_guide/core_servers/configuring_velocity_smoother.md#L124)） | 程式預設 true |

## 5. 對我們故事線的建議

以下是建議，**原文都沒有這樣排**（見 §1 觀察）。

主旨：**一個目標座標，經過幾個各做一件事的程式，變成輪子的速度。**

起手例子：倉儲走廊，AMR 在 A，點地圖上的貨架前 B。整講用同一趟。

一條流程圖貫穿各節：每節多亮一個方塊，沒講到的保持灰色。

| 節 | 主旨（一次一個新東西） | 右側畫什麼 | 原文 |
|---|---|---|---|
| 1 背景 | 定位只回答「在哪裡」，還不會動 | 走廊俯視圖：AMR、目標、中間的棧板 | 本課自訂 |
| 2 問題 | 一支大程式要同時定位、規劃、控制，快慢不同、壞一處全倒 | 按鈕對照「一個迴圈」與「分成幾個 node」；節奏：controller 20 Hz、規劃 1 Hz | 頻率有出處；「大程式」對照**原文沒有** |
| 3 輸入 | 地圖、LiDAR、TF 三段各是誰給的 | TF 樹三段，標發布者；`odom→base_link` 標「底盤，不是 Nav2」 | §2.3 |
| 4 路徑 | Planner Server：目標進、路徑出（action） | action 時序動畫：goal → result；旁邊按鈕對照 topic（只發不回） | action 定義有出處；對照圖**原文沒有** |
| 5 速度 | Controller Server：路徑進、`cmd_vel` 出 | 車沿路徑走，右下秀 $v, \omega$；feedback 持續回傳 | — |
| 6 把關 | Velocity Smoother、Collision Monitor 串在速度線上 | cmd_vel 鏈；按鈕切「有人突然走出來」時經不經過 costmap | remap 有出處；延遲情境本課自訂 |
| 7 指揮 | BT Navigator 決定何時叫誰、卡住做什麼 | 簡化 BT（3 個方塊）；動畫：規劃 → 走 → 被擋 → 清 costmap → 轉 | §3.4 |
| 8 啟動 | Lifecycle Manager：先全部 configure，再依序 activate | 狀態機；動畫按清單順序亮（有先後，適合動畫）；按鈕「拔掉一個 server」→ 全部降下 | §3.2 |
| 9 跑一次 | 從點目標到輪子轉 | 整張流程圖隨 AMR 行進輪流亮；各方塊標「第幾講」 | 本課自訂 |

取捨：

- plugin 放在第 4 節順帶講（「裡面的演算法可以換」），不另開一節。
- Smoother Server 在流程圖畫成虛線並註明「預設的 BT 不呼叫」。
- route、waypoint follower、docking、following、keepout／speed filter 不畫；清單 17 個只顯示本課教的，註明實際更多。
- BT 只畫三塊（規劃、跟隨、恢復），RecoveryNode 等節點名留到第 7 講。

要點破的誤解：

| 誤解 | 正解 | 放哪節 | 原文 |
|---|---|---|---|
| Nav2 是一支程式 | 是一組 node，由一個 manager 啟動 | 2 | Marathon 2 講 modular，沒用「誤解」的說法 |
| `odom` 是 Nav2 算的 | 里程計給 `odom→base`，AMCL 只給 `map→odom` | 3 | 有（state_estimation、REP 105） |
| action 就是 topic | action 有 goal、feedback、result，可取消 | 4 | ROS 2 頁解釋 action，沒和 topic 對照 |
| 路徑是用 topic `plan` 傳給 controller 的 | BT 拿到 result，再放進 `FollowPath` 的 goal；`plan` 另外發布（推測給 RViz 用） | 5 | **原文沒有**（由 BT XML 與 action 定義推得） |
| 換演算法要換 server | 換 server 裡的 plugin | 4 | 有（navigation_servers） |
| Collision Monitor 看 costmap | 直接看感測器資料 | 6 | 有（[configuring_collision_monitor_node.md:4](https://github.com/ros-navigation/docs.nav2.org/blob/10e4937a77af5311887be36cbc9ae2cd6904f9df/docs/configuration_and_development/configuration_guide/core_servers/collision_monitor/configuring_collision_monitor_node.md#L4)）。但可選用 costmap 當來源（同檔 L54），預設設定也向 local costmap 節點拿 footprint 形狀（[nav2_params.yaml:534](https://github.com/ros-navigation/navigation2/blob/60cc8ca07214f81c9211b518a387fc3b09abc0e6/nav2_bringup/params/nav2_params.yaml#L534)） |
| BT Navigator 是規劃器 | 它只呼叫別人、看成敗 | 7 | 有（Marathon 2 design、Survey） |
| inactive 代表壞掉 | 是「設定好了、還沒開始做事」 | 8 | 定義有出處；「不是壞掉」**原文沒有** |
| 一個 server 掛掉，其他照跑 | manager 會把全部降下來 | 8 | 有（原始碼註解「if one is down, bring them all down」） |

## 未查到或未驗證

- 公開的大學講義、教科書的 Nav2 架構章節：沒找到。
- The Construct 課程目前的單元清單：頁面抓不到。
- Articulated Robotics 影片與架構圖內容：只讀文字頁。
- inactive 時 subscription 是否仍回呼（§2.4）。
- RViz 的目標按鈕送的是 action 還是 `goal_pose`：沒讀 `nav2_rviz_plugins`。
- 17 個 node 的清單是讀 launch 推得，沒有實際啟動；驗證：跑 bringup 看 manager 的 log。
