# nvblox 用語與行為（導航用途）

讀原始碼所得，沒有編譯或執行。版本（2026-12-30 讀，皆為 Apache-2.0，Nav2 各檔授權以檔頭為準）：

- **[N]** [nvblox](https://github.com/nvidia-isaac/nvblox) `5bd2d73`，路徑省略 `nvblox/`
- **[R]** [isaac_ros_nvblox](https://github.com/NVIDIA-ISAAC-ROS/isaac_ros_nvblox) `547f8ff`
- **[2]** [navigation2](https://github.com/ros-navigation/navigation2) `60cc8ca`

「預設」指 [R] `nvblox_base.yaml`，和 [N] 程式裡的預設不同時另外註明。

## 用語

| 概念 | 原文用詞 | 出處 |
|---|---|---|
| 截斷距離 | truncation distance，預設 4 voxel（5 cm voxel 時為 20 cm） | [R] `nvblox_base.yaml` |
| 沿相機正前方的深度差（原始碼註解寫 along the ray，算的是深度差） | projective distance | [N] `projective_tsdf_integrator_impl.cuh:42-45` |
| 融合權重 | weight、weighting function | [N] `weighting_function_impl.h` |
| 衰減 | decay | [N] `tsdf_decay_integrator_impl.cuh` |
| 高度帶 | 沒有單一名稱；參數是 `esdf_slice_min_height`、`esdf_slice_max_height`，註解寫「squashing a 3D band of the surface reconstruction to 2D」 | [N] `esdf_integrator.cu` `markSitesInSliceKernel` |
| ESDF 的起點 | site | [N] `esdf_integrator.cu:445-451` |
| 沒看過的格子 | unobserved（ESDF）、unknown（slice） | [N] `esdf_integrator.cu:492`、[R] `nvblox_costmap_layer.cpp:325` |
| 給 Nav2 的二值地圖 | `convert_to_binary_costmap`，程式預設 false，官方 Carter 範例設 true | [R] `nvblox_costmap_layer.hpp`、`carter_nav2.yaml` |

## 行為

1. **TSDF 存的不是到最近表面的距離**：是量到的深度減 voxel 的深度，深度取相機座標的 z（`camera_impl.h:77`）。斜著看牆時，這個值比到牆的最短距離大。
2. **融合是加權平均，先平均再截斷**（`projective_tsdf_integrator_impl.cuh:90-101`）：權重有上限，預設 5。預設的權重是 1/z²，離表面超過截斷距離時再乘 0.1。
3. **表面後方超過截斷距離的 voxel 不更新**，所以物體內部和背後是 unobserved，不是 occupied。
4. **會忘記**：預設每秒 5 次把權重乘 0.95。權重從上限 5 降到 ESDF 的門檻 0.1 以下要 77 次，約 15 s（計算值，沒有實測）。只排除最後一張深度影像看到的體素（節點呼叫 `decayTsdfExcludeLastView`），其他相機正在看的體素也會衰減，再由下一張影像補回。
5. **高度帶壓成 2D 取最小值**：同一柱裡看過的 voxel 取最小的 TSDF 距離。最小值 ≤ 0 是 inside；同時離表面不超過 `esdf_integrator_max_site_distance_vox`（預設 2 voxel）才是 site。
6. **距離由 site 向外傳**（`esdf_integrator.cu` `sweepSingleBand`、`updateSingleNeighbor`、`computeEsdf`）：每個 voxel 存到最近 site 的方向 `parent_direction`，在區塊內沿各軸來回掃，再更新相鄰區塊，距離變短才換，直到沒有區塊更新。照這個順序在講義的場景重寫，和精確距離比，6332 個可通行格子有 19 格多算，最多 3.8 cm（`world.ts` `spread`，不是跑 nvblox 量的）。
7. **ESDF 有上限**：`esdf_integrator_max_distance_m`，預設 2 m。inside 的格子輸出負值（`esdf_slicer.cu:65`）。
8. **costmap layer**（`nvblox_costmap_layer.cpp:187-212`）：距離 ≤ 0 是 LETHAL_OBSTACLE。二值模式下其餘都是 FREE_SPACE，距離的大小沒有用到。
9. **非二值模式**才用到距離：小於 `inflation_distance` 是 INSCRIBED_INFLATED_OBSTACLE，再線性下降。內插除以 `max_obstacle_distance`，沒有先減 `inflation_distance`，所以用程式預設值（0.5 m、1 m）時，代價在 1 m 處從 126 直接跳到 0。
10. **各層取最大值**：layer 最後呼叫 `updateWithMax`（[2] `costmap_layer.cpp:125`），所以 nvblox 看到 free 不會清掉前面 static layer 的障礙物。**沒看過的格子不改 costmap**：layer 寫 NO_INFORMATION，`updateWithMax` 跳過它（[2] `costmap_layer.cpp:140`），留下前面各層的值。前面沒有其他層時，值取決於 `track_unknown_space`：false 時是 FREE_SPACE（`layered_costmap.cpp:75-81`），也就是沒看過的地方當成可以走。
11. **inflation layer 自己重算距離**，代價在內切半徑外以指數下降（[2] `inflation_layer.hpp:122-136`），只需要知道哪些格子是 LETHAL_OBSTACLE。

## ESDF 是否必要

- **二值模式下，ESDF 的距離沒有人用**（第 8、11 點）：只要第 5 步的障礙物格子就夠。
- **不能因此關掉 ESDF 那一步**：在 nvblox 裡，壓成 2D 的程式就在 ESDF integrator，slice 也從 ESDF 層輸出。
- **距離有用的情況**：非二值模式，或規劃器、控制器直接查距離。
- 省下距離傳播能快多少沒有量過。要驗證：開 `print_timings_to_console`，比較 `ros/esdf/integrate` 的時間。
