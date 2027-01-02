# 機器人導航課程規劃

狀態：講次已定（2027-01-02 使用者確認照現有 7 講加補充講次 nvblox）。

## 終點

**在地圖上指定一個位置，AMR 自己開過去，並繞過路上的障礙物。**

- **起點**：會基本的 Python 與矩陣乘法；知道機器人的位姿是什麼（LiDAR SLAM 第 1 講）。
- **為什麼學**：定位只回答「我在哪裡」，還不會動。

## 主線

主要介紹 Nav2 的元件，每講一個。

```text
需要知道什麼：1 Nav2 架構 ─→ 2 TF 與定位 ─→ 3 Costmap 2D ←┄ 補充：nvblox
                                              │ 規劃和控制都用
怎麼走過去：  4 Planner Server ─→ 5 Controller Server ─→ 6 Collision Monitor ─→ 7 BT Navigator ─→ 到達目標（終點）
              ↑ 路被擋住：第 7 講決定重新規劃
```

## 每講的職責

| 講 | 為什麼要學（少了它會怎樣） | 拿到什麼 | 交出什麼 | 誰會用到 |
|---|---|---|---|---|
| 1 Nav2 架構 | 不知道每個程式接在哪裡 | — | 從目標到輪子轉動的整條流程，各程式怎麼接起來 | 全部 |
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
| 1 Nav2 架構 | [Lifecycle Manager](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_lifecycle_manager/) | [Navigation Concepts](https://docs.nav2.org/rolling/getting_started/navigation_concepts/) |
| 2 TF 與定位 | [AMCL](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/others/configuring_amcl/) | [Mapping and Localization](https://docs.nav2.org/rolling/configuration_and_development/first_time_robot_setup_guide/sensors/mapping_localization/) |
| 3 Costmap 2D | [Map Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/map_server/), [Costmap 2D](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/costmap_2d/) | [Navigating with Keepout Zones](https://docs.nav2.org/rolling/tutorials/general_tutorials/navigation2_with_keepout_filter/navigation2_with_keepout_filter/) |
| 4 Planner Server | [Planner Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_planner_server/), [Smoother Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_smoother_server/) | [Writing a New Planner Plugin](https://docs.nav2.org/rolling/tutorials/plugin_tutorials/writing_new_planner_plugin/writing_new_planner_plugin/), [Adding a Smoother to a BT](https://docs.nav2.org/rolling/tutorials/general_tutorials/adding_smoother/adding_smoother/) |
| 5 Controller Server | [Controller Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/controller_server/) | [Writing a New Controller Plugin](https://docs.nav2.org/rolling/tutorials/plugin_tutorials/writing_new_controller_plugin/writing_new_controller_plugin/) |
| 6 Collision Monitor | [Velocity Smoother](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_velocity_smoother/), [Collision Monitor](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/collision_monitor/) | [Using Collision Monitor](https://docs.nav2.org/rolling/tutorials/general_tutorials/using_collision_monitor/using_collision_monitor/) |
| 7 BT Navigator | [BT Navigator](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_bt_navigator/), [Behavior Server](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/configuring_behavior_server/) | [Detailed Behavior Tree Walkthrough](https://docs.nav2.org/rolling/getting_started/nav2_behavior_trees/detailed_behavior_tree_walkthrough/detailed_behavior_tree_walkthrough/) |
| 補充：nvblox | [Costmap 2D](https://docs.nav2.org/rolling/configuration_and_development/configuration_guide/core_servers/costmap_2d/) | [Lidar-Free, Vision-Based Navigation](https://docs.nav2.org/rolling/tutorials/general_tutorials/isaac_perceptor/) |

## 取捨

- **導航課的圖能畫 3D 就畫 3D（2027-01-02 定）**：用 three.js，做法參考 nvblox 講；只有主旨本身是平面的圖（時序圖、行為樹、狀態表）才畫 2D。
- **主要介紹 Nav2 元件與教學（2027-01-01 定；講次 2027-01-02 定）**：講名用元件的名稱，A* 和 MPPI 是 Planner Server 與 Controller Server 裡的演算法。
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

## 共用場景

第 1 到 3 講用同一個世界（2027-01-02 定），程式在 `src/lectures/nav-world/`，各講只 import，不另畫。單位 m，座標沿用 LiDAR SLAM 第 1 講：地板是 x、y，高度是 z。

- **環形走廊**：幾何取自 `src/lectures/what-is-slam/world.ts`：房間 12 × 8、牆高 2.2；內牆 x 3–9、y 2.6–5.4，上下走道寬 2.6、左右寬 3。外牆在房間外側補 0.1 的厚度，佔據網格才放得下。
- **沒有家具時繞中心 (6, 4) 轉 180° 完全重合**：第 2 講要讓 AMCL 的粒子分成兩團，只靠家具分辨（sigma 0.2 m，LiDAR SLAM 第 1 講原本差 0.5 m 的柱子就分得出來）。所以和 LiDAR SLAM 第 1 講不同：上方兩根柱子移到 (5, 7.5)、(8, 7.5)，右邊柱子移到 (11.5, 3.5)，左上箱子移到 x 1.7–2.5、y 7.25–7.85，左邊補一個箱子 x 0.15–0.75、y 2.0–2.8。
- **家具**：nvblox 講的桌子、紙箱、椅子整體平移 (+2.0, −0.15)，放進下方直線段；尺寸與相對位置不變。
  - 桌子：桌面 x 3.6–4.8、y 1.95–2.55、高 0.7–0.75，四支 5 cm 的桌腳；靠內牆。
  - 紙箱：x 5.3–5.7、y 0.1–0.5、高 0.35；靠外牆。
  - 椅子：椅面 x 6.1–6.5、y 1.15–1.55、高 0.45–0.5，椅背在 +x 側、高到 0.85；在走道中間，擋住 y = 1.3。
  - 家具只放在下方直線段，對面的上方直線段不放：家具是唯一破壞對稱的東西。
- **A 與 B**：A = (2.5, 1.3)，朝 +x，是 LiDAR SLAM 第 1 講繞圈的起點；B = (10.5, 1.3)，朝 +x。A 到 B 的直線會撞到椅子。
- **繞圈路線**：`loop(s)` 從 A 出發逆時針繞一圈，照 LiDAR SLAM 第 1 講的 `truth`，只在下方直線段的 x 5–7.6 往 +y 彎出 0.7 繞過椅子；整圈都不碰東西。
- **樓梯口**：左邊直線段貼著內牆，x 1.8–3.0、y 3.4–4.6 的地板缺口，往下四階。第 3 講拿來當禁區。LiDAR 看不到地板的缺口，所以它不在佔據網格裡，也不在光束計算裡，不影響對稱。
- **AMR**：長方形車身 0.62 × 0.44（2027-01-02 定），整台高 0.65。位姿是 base_link 的位姿：兩輪中點的地面上。LiDAR（VLP-16，±15°）在 base_link 前方 0.12、上方 0.6，沒有旋轉；3D 模型照 LiDAR SLAM 第 1 講。膨脹的數值由第 3 講定，不放在共用模組。
- **2D 掃描**：`scan2d()` 預設是 LiDAR 那一層（0.6 m），和地圖一致，是 AMCL 讀的掃描。要看 VLP-16 其他光束打到的低矮東西（例如紙箱），用 `cast3()`，或給 `scan2d()` 較寬的高度範圍。
- **佔據網格**：5 cm 一格，原點 (−0.1, −0.1)，244 × 164 格。`occupancy()` 預設把高度 0.04–0.65（車子撞得到的範圍）裡有東西的格子記為佔據，桌面（0.7 高）不算、椅面算。
- **之前建好的地圖只有 LiDAR 那一層（2027-01-02 定）**：`saved()` 是建圖時存下的地圖，也是 Map Server 載入的那張。0.6 m 的 LiDAR 只掃得到這一層，所以地圖上有牆、柱子、箱子、桌腳，沒有紙箱（0.35 高）；椅子是今天才放的，也不在。紙箱和椅子由 costmap 的 obstacle layer 或 nvblox 補上。
- **地圖檔**：`pgm()` 給 Map Server 的 PGM 灰階值（佔據 0、空白 254，最上面一列先；加 `unknown` 時實體內部 LiDAR 打不到的格子寫 205），`MAP_YAML` 給 YAML 欄位（resolution 0.05、origin (−0.1, −0.1, 0)、occupied_thresh 0.65、free_thresh 0.196）。free_thresh 照 map_saver 存三值地圖時寫的值：205 讀回來是 0.196，用 0.25 會被當成空的（navigation2 `60cc8ca` 的 `map_io.cpp`）。
- **程式**：`world.ts` 有幾何、`FOOTPRINT`、`occupancy()`、`saved()`、`pgm()`、`cast()`（平的光束）、`scan2d()`（一圈 2D 掃描）、`cast3()`（VLP-16 的一條光束，含地板）、`touches()`（車身碰不碰到東西）、`loop()`；`scene.ts` 的 `furnish()` 把走廊、樓梯和家具加進 three.js 場景，椅子是獨立的 group，可以藏起來或移動。
- **和 nvblox 講自己的場景不同**：nvblox 講是 6 × 3、牆高 0.9 的單一走廊，高度範圍 0.04–0.4；這裡是環形走廊，家具移到 (+2.0, −0.15)，高度範圍照這台 AMR 到 0.65；nvblox 講的舊地圖有紙箱，這裡的沒有。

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

RViz 畫得出來的角色用 Nav2 預設畫面（`nav2_bringup/rviz/nav2_default_view.rviz`）的顏色，其餘自訂，值在 `src/lectures/nav-overview/colors.ts`。

| 角色 | 顏色 | 來源 |
|---|---|---|
| costmap | 0 不上色，1–252 藍到紅，253 青，254 洋紅 | RViz costmap 配色；全域 alpha 0.6（RViz 0.3，深色地板上對不上顏色），局部 0.7 |
| 路徑 | 紅 | RViz Path（topic `plan`） |
| 車身輪廓 | 綠 | RViz Polygon（`published_footprint`） |
| 掃描 | 白 | RViz LaserScan |
| frame 的座標軸 | x 紅、y 綠、z 藍 | RViz TF（z 的純藍在深色背景太暗，同色相調亮） |
| 目標 | 金 | 自訂 |
| 速度、`cmd_vel` 系列 | 橘 | 自訂 |
| 座標轉換與 frame 名稱的標籤 | 藍 | 自訂 |
| 碰到、失敗 | 紅（#ff3b30） | 自訂；第 2 節直線改用淺灰，不和紅色路徑混淆 |
| 節點方塊 | 淺灰 | 自訂 |
| 脫困動作 | 灰 | 自訂 |
| lifecycle 三個狀態 | 暗灰到白 | 只用亮度分 |

### 對照實驗

- **椅腳變粗是截斷造成的**：椅子四周的障礙物格子，截斷 5、10、20 cm 時是 8、18、35 格，椅腳本身只占 4 格。
- **上限讓地圖跟得上變化**：先看椅子 1000 張再搬走，在 1 m 外有上限時約 29 張全部清除，沒有上限時超過 2500 張；距離 2.5 m 時有上限也要約 197 張。

### 資料

虛構場景：走廊加一張桌子、一張椅子，深度由程式算出並加上誤差。不下載資料檔，也沒有公開授權的問題。

## 第 1 講 Nav2 架構：故事線

主旨：**從點下目標到輪子轉動，Nav2 把一件事拆給幾個 server，前一個的輸出接成下一個的輸入，各有節奏，由 Lifecycle Manager 依序啟動。**

出處與用詞見 [research/nav2-overview-teaching.md](research/nav2-overview-teaching.md)。同一趟：共用場景的 A 開到 B，繞過椅子。

```text
goal ─→ BT Navigator（7）───────────────→ Behavior Server（7）
          ↕ ComputePathToPose   ↕ FollowPath        ↓
        Planner Server（4）  Controller Server（5）─→ Velocity Smoother ─→ Collision Monitor（6）─→ 輪子
          ↑                    ↑                                           ↑
        Map、TF、scan（3）：各 server 都讀
Lifecycle Manager（8）先全部 configure，再全部 activate；跑一次（9）
```

流程圖上 Planner Server 和 Controller Server 之間不畫箭頭：路徑經 BT Navigator 轉交。

上方的架構橫條從第 2 節才出現：第 1 節的 Nav2 還是一個黑盒子，第 2 節列出工作時才拆成方塊。

第 3–7 節只講每個程式收到什麼、交出什麼、被誰呼叫；costmap 的成本值、AMCL 的門檻、碰撞時間的算法、脫困動作的細節留給各自的講次，這講不重複。

| 節 | 主旨 | 畫面 |
|---|---|---|
| 1 背景 | 目標是一個位姿、給一次；輪子每 0.05 s 要一組速度；中間的落差由 Nav2 補上 | 上方「目標：位姿 → Nav2 → 輪子：速度」；先點擊拖出 B 的目標箭頭，車上畫 v 與 ω；下方整趟時間軸：菱形一次，速度每 0.05 s |
| 2 問題 | 直接朝目標開會撞椅子，要先有路徑 | 按鈕切「直接開」「照路徑」 |
| 3 輸入 | 各 server 只讀三種資料：Map Server 的地圖、主題 scan 的掃描、TF 的位置（map→odom 來自 AMCL，odom→base_link 來自里程計） | RViz 式的俯視；按鈕切地圖、掃描、里程計、AMCL、全部，各只顯示一種資料與來源；椅子只在掃描裡 |
| 4 Planner Server | action 送目標、回傳路徑；路徑經 BT Navigator 交給 Controller Server | costmap 上的路徑；三條 lifeline 的時序圖 |
| 5 Controller Server | 路徑約每秒一條，速度每秒 20 次；離目標不到 4 m 就沿用舊路徑 | 車沿路徑走，帶 local costmap 方框；整趟的時間軸 |
| 6 兩關 | Velocity Smoother 限速與加速度；Collision Monitor 直接讀 scan，預測 1.2 s 內會碰到就降速 | 有人走出來；按鈕切開關；速度鏈與進出 Collision Monitor 的速度曲線 |
| 7 BT Navigator | 只呼叫 server、看成敗；沒有路徑時輪流做四個恢復動作 | 整圈俯視；按鈕切「路被擋」「棧板在目標上」；簡化的行為樹 |
| 8 Lifecycle Manager | 先全部 configure 再依序 activate；心跳斷 4 s 就全部降下 | 九個 node 的狀態表；按鈕切啟動與停掉一個 |
| 9 跑一次 | 整條迴圈重複到抵達；出問題時看哪一講 | 車從 A 開到 B，上方流程圖照實際動作亮 |

### 要點破的誤解

- `odom→base_link` 不是 Nav2 算的（第 3 節）。
- 路徑透過 action 的結果交給 BT Navigator，再放進 `FollowPath` 的目標；Controller Server 不訂閱 topic `plan`（第 4 節，讀 `controller_server.cpp` 與預設行為樹得知）。
- Collision Monitor 預設讀 scan，不讀 costmap（第 6 節）。
- BT Navigator 不規劃路徑（第 7 節）；inactive 不是壞掉（第 8 節）。

### 顏色

| 角色 | 用在 |
|---|---|
| 綠 | 機器人、路徑、流程圖方塊 |
| 青 | 目標 |
| 橘 | 速度、`cmd_vel` 系列、預測的車身外框 |
| 藍 | frame、TF、action 與 topic 訊息 |
| 黃 | LiDAR 掃描點 |
| 洋紅 | costmap（原本的紫太接近藍色的訊息） |
| 紅 | 碰到、失敗 |
| 淺灰 | 恢復動作（不是錯誤，不用紅） |
| 暗灰到白 | lifecycle 的三個狀態，只用亮度分，不借其他角色的色相 |

### 對照實驗

- **直接朝目標開會撞椅子**：沿 y = 1.3 直線前進，x = 5.80 m 第一次碰到椅子，離 A 3.3 m；照路徑開，全程 0 步碰到東西。
- **Collision Monitor 讓車在人前面幾乎停下**：掃描取 LiDAR 高度的 2D 平面、至少 6 點落進外框才算；有 Collision Monitor 時全程沒碰到人，輸出速度最低 6 cm/s（t = 5.7 s），最小間隙 3 cm（t = 6.15 s），沒有真的降到 0，關掉後 t = 5.6 s 撞上。人走開時 `cmd_vel` 一步跳回，加速度 5.7 m/s²，超過 Velocity Smoother 的 3 m/s²：Collision Monitor 的降速與放行不經平滑。
- **沿用舊路徑**：正常一趟前 9 s 每秒重新規劃一次，之後離目標不到 4 m，路徑沿用到抵達。
- **路被擋會改走另一邊**：車離推車 2.5 m 時（t = 2.35 s，scan 標進 costmap 的距離）兩台推車擋住椅子兩側，路徑改繞整圈，抵達時間從 21.7 s 變 45.7 s。換路是因為目標還在 4 m 外、樹本來就每秒重新規劃，不是因為路徑被擋。
- **沒有路徑才會做恢復動作**：1 m 高的棧板在車離它 2.5 m 時（t = 11.5 s）放上目標；離目標不到 4 m、舊路徑被擋，要新路徑失敗。依序清 costmap（12.0 s）、轉 90°（12.5 s）、等 5 s（14.9 s）、後退（19.9 s），第五次又清 costmap（21.9 s）；棧板 22 s 移走，22.4 s 重新找到路徑，32.2 s 抵達。

### 資料

虛構：共用場景、路徑搜尋和控制器都在網頁裡算。costmap 一開始就含全部障礙物，不等 scan（Nav2 的 global costmap 是存下的地圖加 scan 在 2.5 m 內看到的）；推車和棧板因此安排在車離它們 2.5 m 時才出現。路徑搜尋是同一份 costmap 上的 A*，不是 Navfn；控制器是追前方 0.6 m 一點的簡單跟隨，不是 MPPI；抵達判準是 5 cm，不是 goal checker 的 0.25 m。頁面都有標明。不下載資料檔。

## 還不確定

- inflation 的 0.35 m 是外擴半徑還是額外加的距離，要看實際的 Nav2 設定。
- 實際的融合權重、衰減和 `track_unknown_space` 用哪些值；上面引用的是官方預設。
- 第 7–9 講要不要另開一門「語意導航」。
