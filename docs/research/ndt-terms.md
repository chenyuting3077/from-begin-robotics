# NDT（Normal Distributions Transform，常態分佈轉換）用語：第 15 講

出處（2026-12-28 讀）：Biber、Straßer，IROS 2003（[DOI 10.1109/iros.2003.1249285](https://doi.org/10.1109/iros.2003.1249285)）**未取得全文**，只讀到摘要（取自 [OpenAlex](https://api.openalex.org/works/doi:10.1109/iros.2003.1249285)）；Magnusson 博士論文 2009（[DiVA diva2:276162](https://www.diva-portal.org/smash/get/diva2:276162/FULLTEXT02.pdf)）**未取得全文**，改讀 Magnusson、Lilienthal、Duckett 的 JFR（Journal of Field Robotics）2007 論文 [作者版 PDF](https://figshare.com/articles/journal_contribution/Scan_registration_for_autonomous_mining_vehicles_using_3D-NDT/24339256)（University of Lincoln 典藏，全 25 頁，DOI 10.1002/rob.20204）；高翔 [slam-in-ad-en](https://github.com/gaoxiang12/slam-in-ad-en/blob/b458ea8ddacd62d08f1310b725371497a427e5fc/chapters/3d-lidar-mapping.tex) `chapters/3d-lidar-mapping.tex` @ `b458ea8`（MIT 授權）；PCL（Point Cloud Library）[`registration/.../ndt.h`、`impl/ndt.hpp`、`filters/.../voxel_grid_covariance.h`、`impl/voxel_grid_covariance.hpp`](https://github.com/PointCloudLibrary/pcl/tree/66f48828e9cd98d7727b2190d2e3fe8d02835c60/registration/include/pcl/registration) @ `66f4882`（BSD 授權）；[koide3/ndt_omp](https://github.com/koide3/ndt_omp/tree/5495fd9214945afcb4b35d5a1da385e405c52bf9) README 與 `include/pclomp/` @ `5495fd9`（BSD-2 授權）。

## 取得狀況與標記

- **Biber 2003**：OpenAlex 標為 closed，沒有任何典藏庫有全文；IEEE Xplore 要訂閱。下面標 [B03] 的內容全部只來自摘要。摘要以外的事（格子邊界怎麼處理、Hessian 怎麼處理、共變異數奇異怎麼補、參數）一律寫「未取得全文」，不補。
- **Magnusson 2009**：唯一公開全文在 Örebro 的 DiVA，網站有 Anubis（擋自動程式的網頁驗證）：curl 拿到 403、WebFetch 讀紀錄頁被擋、讀 PDF 時超過 10 MB 上限；內建瀏覽器對該站沒有工具權限。第三方轉存站沒有用。**論文第 6、7 章一句原文都沒讀到。**
- **改讀**：
  - [M07] JFR 2007 全文：Magnusson 自己的 3D-NDT 期刊版本，有 score function、Newton 法、格子大小、離散化方法。**沒有** d1／d2 混合分佈、trilinear interpolation（三線性內插）、共變異數奇異的處理，也沒寫用哪一種 line search。
  - [PCL] 程式註解引用的論文式號（例如「eq. 6.8」「Algorithm 2」）。這只能證明「PCL 說它照論文哪一式」，不能當論文原句。下表標「論文式 x（依 PCL）」的都屬此類，未核對。
- **章號**：PCL 引用的配準式子全是 6.x（6.7–6.21、Algorithm 2、6.11）。推測配準在論文**第 6 章**，不是第 7 章；拿到 PDF 看目錄即可確認。
- **著作權**：[B03] 與 [M07] 只引短詞，句子改用中文轉述並附頁碼／式號；[高]（MIT）、[PCL]、[omp]（BSD）直接引原句。
- 標記：「原文沒有」＝讀了全文確定沒寫；「未取得全文」＝沒讀到，不知道；「推測」＝我從式子或程式推的，附驗證方式。

## 用語表

| 概念 | 用詞 | 出處＋原句 |
|---|---|---|
| 方法名稱 | [B03]、[M07] 寫 normal distributions transform（沒有連字號）；論文書名寫 Normal-Distributions Transform（有連字號）；[高] 兩種都有，還出現單數 Distribution | [B03] 摘要 "the normal distributions transform"；[PCL] ndt.h:63–65 "The Three-Dimensional Normal-Distributions Transform"；[高] 372 "NDT (Normal Distributions Transform)"、377 "NDT (Normal Distribution Transform)" |
| 空間切成的小塊 | [B03]、[M07]：cell，M07 記為 b；[PCL]：API 叫 voxel，程式變數叫 cell（`target_cells_`）；[高]：voxel | [B03] 摘要 "we subdivide the 2D plane into cells"；[M07] §2.2 p.805：2D 是正方形、3D 是立方體的 "regularly sized cells"；[PCL] ndt.h:130 "side length of voxels"；[高] 382 "Partition the target point cloud into voxels at a specified resolution." |
| 對齊這件事 | [B03]：scan matching／match；[M07]：scan registration，對齊好了叫 in registration；[PCL]：registration；[高]：節名用 Scan Matching，內文用 registration | [B03] 標題、摘要 "Most scan match algorithms"；[M07] §2 p.804 定義 pairwise scan registration；[高] 61 `\section{Scan Matching for Multi-beam LiDAR}` |
| 不動的那份／要移動的那份 | [M07]：model／data scan（說明是沿用 Besl & McKay 的叫法）；[PCL]：target／source；[高]：target point cloud／source point；[B03]：未取得全文 | [M07] §2 p.804 "the model"、"the data scan"；[PCL] ndt.h:118–119 "the input target (e.g., the point cloud that we want to align the input source to)"；[高] 388 "For a source point $\mathbf{q}_i$" |
| 格子的平均 | [M07]：mean vector **q**（式 2）；[PCL] 註解：`mu_k`（論文式 6.9，依 PCL）；[高]：μ_k | [M07] 式 2；[PCL] ndt.hpp:458 "(x_k - mu_k)^T Sigma_k^-1 (x_k - mu_k)) Equation 6.9"；[高] 383 |
| 格子的共變異數 | [M07]：covariance matrix **C**，除以 n−1（式 3）；[PCL]：`Sigma_k`，除以 n−1；[高]：Σ_k，增量公式不做 Bessel 修正（除以 n） | [M07] 式 3；[PCL] voxel_grid_covariance.hpp:340 `/ (leaf.nr_points - 1.0)`；[高] 944 "For covariance (ignoring Bessel's correction)" |
| 每格的分佈 | [B03]：每格一個 normal distribution，合起來是機率密度；[M07]：PDF（probability density function，式 4），常態化常數 c 實用上設為 1 | [B03] 摘要 "piecewise continuous and differentiable probability density"；[M07] 式 4 下方 p.805 |
| 目標函數 | [M07]：score function，s(p) = −Σ p(T(p, x_k))（式 6），好的參數得到很大的負數；[PCL]：score，存成 likelihood（`trans_likelihood_`，舊名 probability 已改掉）；[高]：weighted least-squares，說等價於最大概似估計 | [M07] 式 6 與上方說明 p.805–806；[PCL] ndt.h:688–689 "The likelihood score of the transform applied to the input cloud, Equation 6.9 and 6.10"，ndt.h 棄用訊息 "`getTransformationProbability` has been renamed to `getTransformationLikelihood`"；[高] 393–398 "a maximum likelihood estimation (MLE)" |
| 位姿參數 p | 2D：p = [t_x, t_y, φ]，**3 個**；3D：[M07] 實作用 T7，p = [t \| r \| φ]，**7 個**（平移 3、旋轉軸 3、角度 1），並說角度可併進軸長只要 6 個；[PCL]：**6 個** [x, y, z, roll, pitch, yaw]，旋轉＝繞 X、Y、Z 的軸角依序相乘（論文式 6.17，依 PCL）；[高]：R、t，增量 Δx 6 維，旋轉右乘 exp | [M07] 式 5、式 13、§3 末段 p.810；[PCL] ndt.h:296–299、ndt.hpp:398 "Transformation Equation 6.17"；[高] 584 `pose.so3() = pose.so3() * SO3::exp(dx.head<3>());` |
| 相對格子中心的點 | [M07]：x′ ≡ T(p, x) − q（式 7、14）；[PCL]：x_k′（論文式 6.12、6.13，依 PCL） | [M07] 式 7 下方 p.806；[PCL] ndt.hpp:274 "Denorm point, x_k' in Equations 6.12 and 6.13" |
| 梯度、Hessian | [M07]：g、H 是 s 的梯度與 Hessian（式 8、9）；[PCL]：`score_gradient`、`hessian`（論文式 6.12、6.13，依 PCL） | [M07] p.806；[PCL] ndt.hpp:479 "Update gradient, Equation 6.12"、484 "Update hessian, Equation 6.13" |
| 轉換函數的導數 | [M07]：J3（式 10）、J7（式 17），二階導數式 11、18；[PCL]：J_E（論文式 6.18）、H_E（式 6.20），角度部分式 6.19、6.21（依 PCL） | [PCL] ndt.h:396–398、ndt.hpp:222 |
| 離群點比例、混合常數 | [PCL]：`outlier_ratio`（論文式 6.7，依 PCL）、`gauss_d1_`／`gauss_d2_`（論文式 6.8，依 PCL）；[M07]：原文沒有；[高]：明說省略均勻分佈 | [PCL] ndt.h:680–685 "The ratio of outliers of points w.r.t. a normal distribution, Equation 6.7"；[高] 414 "We omit the uniform distribution component for clarity" |
| 最佳化方法 | [B03]：Newton's algorithm；[M07]：用 Newton's algorithm 反覆解 HΔp = −g，p ← p + Δp；[PCL]：newton method（論文 Algorithm 2 第 23 行，依 PCL）；[高]：Gauss-Newton 或 Levenberg-Marquardt | [B03] 摘要；[M07] p.806；[PCL] ndt.hpp:137；[高] 385 "Iteratively refine the pose estimate using Gauss-Newton or Levenberg-Marquardt." |
| 步長 | [M07]：Newton's method with line search，最大步長 0.05（每步最多 5 cm 或 0.05 rad），沒寫哪一種 line search；[PCL]：Moré–Thuente line search；[高]：沒有 line search，直接加 Δx | [M07] §5 baseline 清單 p.813；[PCL] ndt.hpp:153 "Calculate step length with guaranteed sufficient decrease [More, Thuente 1994]"；[高] 583–584 |
| 鄰格 | [M07]：linked cells、infinite outer bounds、additive subdivision；[PCL]：`NeighborSearchMethod` RADIUS／DIRECT27／DIRECT26／DIRECT7／DIRECT1；[omp]：KDTREE／DIRECT26／DIRECT7／DIRECT1；[高]：`NearbyType` CENTER／NEARBY6 | [M07] §4.3.3、§4.3.5 p.811–812；[PCL] ndt.h:53–59；[omp] ndt_omp.h:52–57；[高] 422–425 |
| 每格最少點數 | [M07]：5 點；[PCL]：`min_points_per_voxel_` 預設 6，最少 3；[高]：註解寫至少 3 點，條件是 `> min_pts_in_voxel_` | [M07] 式 4 下方 p.805；[PCL] voxel_grid_covariance.h:571、ndt.h:144–145 "(must be 3 or greater for covariance calculation)"；[高] 471–472 |
| 共變異數接近奇異 | [PCL]：小於「最大特徵值 × 0.01」的特徵值拉到這個值（論文式 6.11，依 PCL）；[高]：Σ + 10⁻³·I 再求逆，增量版改用 SVD 把小奇異值夾到最大值 × 10⁻³；[M07]：原文沒有 | [PCL] voxel_grid_covariance.hpp:342 "Normalize Eigen Val such that max no more than 100x min."、354 "Avoids matrices near singularities (eq 6.11)[Magnusson 2009]"；[高] 476、1098–1104 |
| 對應點 | [B03]：不必建立明確的對應；[M07]：不需要 ICP（Iterative Closest Point）中央迴圈的最近鄰搜尋 | [B03] 摘要 "no explicit correspondences have to be established"；[M07] §2.2 p.805、§6 p.824 |
| 離群點剔除（高翔） | Mahalanobis 距離超過門檻 `res_outlier_th_` 就丟；**χ² 原文沒有**；門檻值這份 LaTeX 沒寫 | [高] 548–549、609 "Outlier rejection based on Mahalanobis distance threshold" |
| 增量 NDT | [高]：Incremental NDT；體素總數用 LRU（least recently used）快取設上限 | [高] 929、980 "least recently used (LRU) cache mechanism" |
| trilinear interpolation | 論文：未取得全文；[M07]：原文沒有；[PCL] ndt.hpp：沒有實作（檔內 interpolate 只出現在 line search 的三次／二次多項式） | grep `trilinear\|interpol` |

### 符號（Magnusson 記號）

論文原文未讀到。下表用 [M07]（Magnusson 自己的 JFR 記號），右欄是 PCL 註解說對應的論文式號。

| 符號 | 定義 | [M07] 出處 | 論文式號（依 PCL，未核對） |
|---|---|---|---|
| X = {x_1,…,x_n}、x_k | data scan 的點 | §2.2 p.806 | — |
| b | 格子 | p.805 | — |
| q | 格內點的 mean vector | 式 2 | PCL 註解寫 μ_k（式 6.9） |
| C | 格內點的 covariance matrix，除以 n−1 | 式 3 | PCL 註解寫 Σ_k（式 6.9） |
| p(x) | 格子的 PDF，c 設為 1 | 式 4 | — |
| p | 參數向量：2D 三個；3D 七個（T7），可減為六個 | 式 5、13 | 六個，式 6.17 |
| T(p, x) | 轉換函數 T3、T7 | 式 5、13 | 式 6.17 |
| s(p) | score，各點機率加總取負 | 式 6 | 式 6.9、6.10 |
| x′（x_k′） | T(p, x) − q | 式 7、14 | 式 6.12、6.13 |
| g | s 的梯度 | 式 8 | 式 6.12 |
| H | s 的 Hessian | 式 9 | 式 6.13 |
| Δp | Newton 增量，HΔp = −g | p.806、Algorithm 1 | Algorithm 2 第 23 行 |
| J3、J7 | 第 i 欄是 ∂x′/∂p_i | 式 10、15、17 | J_E 式 6.18；角度項式 6.19 |
| ∂²x′/∂p_i∂p_j | 轉換的二階導數 | 式 11、16、18 | H_E 式 6.20；角度項式 6.21 |
| d1、d2 | 把混合分佈近似成高斯形狀的常數 | 原文沒有 | 式 6.8 |
| outlier ratio | 離群點比例 | 原文沒有 | 式 6.7 |
| — | 防止共變異數奇異 | 原文沒有 | 式 6.11 |

PCL 算 d1、d2 的程式（ndt.hpp:93–98，論文式 6.8 依 PCL）：c1 = 10(1 − outlier_ratio)，c2 = outlier_ratio / resolution³，d3 = −ln c2，d1 = −ln(c1 + c2) − d3，d2 = −2 ln((−ln(c1·e^(−1/2) + c2) − d3) / d1)。每點每格的 score 是 −d1·exp(−d2/2 · x′ᵀΣ⁻¹x′)（ndt.hpp:459–462）。式子裡的 10 從哪來：未取得全文。推測 c2 是均勻分佈攤在一格體積上的密度；拿到論文看式 6.7–6.8 前後文即可確認。

## 難題與貢獻

**Biber 2003（只有摘要）**

- 難題：多數 scan matching 演算法要先在特徵（點或線）之間找對應，"require finding correspondences"。
- 貢獻：
  1. 一種新的掃描表示法，像 occupancy grid 一樣把平面切成格子，每格配一個常態分佈，描述在那裡量到點的機率；
  2. 轉換結果是分段連續、可微的機率密度，可以用 Newton 法拿來比對另一份掃描，不用建立明確的對應；
  3. 用在相對位置追蹤與 SLAM（Simultaneous Localization and Mapping，同時定位與建圖），初步結果在室內不用里程計也能即時建圖。
- 「不必存原始點」、記憶體：摘要沒寫，未取得全文。

**Magnusson（改讀 JFR 2007；2009 論文未取得全文）**

- 他點名 ICP 的兩個問題（§2.1 p.804）：只看點、沒用到點周圍的表面形狀；中央迴圈的最近鄰搜尋很慢。
- 他轉述 Biber 2D-NDT 的優點（§2.2 p.805）：
  - model 用常態分佈的組合表示，分段平滑、一階二階導數連續，所以能用標準數值最佳化；
  - 不需要最近鄰搜尋；
  - 存 NDT 不存點雲，記憶體少很多；
  - 算分佈只要掃過點一次。
- 他的貢獻（摘要、§3、§6）：
  1. 把 NDT 推廣到 3D，2D 和 3D 的主要差別只在轉換函數 T(p, x) 和它的導數；
  2. 在礦坑資料上比 3D ICP 快、略可靠，表示法更省記憶體；
  3. 用 iterative subdivision（由粗到細）加 infinite outer bounds，克服固定格子的離散化問題。
- 2009 論文自述的貢獻、score function 為何混合均勻分佈：未取得全文。

## 要寫進講義的說法

1. **格子大小的取捨**：
   - [M07] §4.2 p.810–811：比格子小很多的特徵會被 PDF 抹平，格子太大會降低精度。格子只對落在自己範圍內的點有作用，所以格子太小時，兩份掃描一開始就要很接近才會成功。小格子也比較吃記憶體；最佳大小看資料和應用。
   - 實驗（§5.2.1 Fig. 15 p.818–819）：平移誤差在某個格子範圍內最小，往大往小都變差；小格子失敗的原因是 "small regions of influence"。該礦坑環境 1–2 m 最合適；KVARNTORP-LOOP 資料約 2 m（p.823）。
   - [高] 643–644 "Oversized voxels lose geometric fidelity in dense clouds"、"Undersized voxels contain insufficient points for meaningful statistics"；648 建議實作時一定要做 voxel size 分析。
   - 由粗到細：[M07] §4.3.4 iterative subdivision，前一輪的結果當下一輪初值；實驗用 2、1.5、1.125 m（每輪 ×0.75，p.821），效果最好，但比較慢。
2. **為什麼混合均勻分佈**：
   - 論文：未取得全文，沒有原句。[PCL] 只寫 outlier_ratio 是 "The ratio of outliers of points w.r.t. a normal distribution"。[M07] 原文沒有。[高] 414 明說省略。
   - 推測：由 PCL 的式子看，每點貢獻 −d1·exp(…) 有上限 −d1，離格中心很遠的點貢獻和梯度都趨近 0，所以遠的點拉不動位姿。高翔的二次式 eᵀΣ⁻¹e 沒有上限，因此要另外用 `res_outlier_th_` 丟點。驗證方式：畫 −d1·exp(−d2·r²/2) 和 r² 兩條曲線對 r 的圖，再拿論文式 6.7–6.8 的原文對照。
3. **為什麼用 Newton 法**：
   - [B03] 摘要：機率密度分段連續、可微，所以能用 Newton 法。[M07] §2.2：一階、二階導數連續，所以能用標準數值最佳化。
   - 為什麼不用 Gauss-Newton：[B03]、[M07] 原文沒有。推測：score 是「負的高斯加總」，不是平方和，Gauss-Newton 不直接適用；高翔把它改寫成加權最小平方，才用 Gauss-Newton。
4. **Hessian 是否保證正定**：
   - [M07] 原文沒有；論文未取得全文。
   - [PCL] 解 Hδ = −g 用 JacobiSVD，沒有加阻尼；做 line search 前檢查 δ 是不是下降方向，不是就反過來（ndt.hpp:797–803，註解 "Not a decent direction"、"Reverse step direction"）。所以實作預設 H 不一定給出下降方向。
   - [高] 的 Σ JᵀΣ⁻¹J 由構造是半正定（推測，原文沒寫；Σ⁻¹ 經正則化後正定）。
5. **line search 用哪一種**：
   - [M07]：有 line search、最大步長 0.05，沒寫哪一種。
   - [PCL]：Moré–Thuente（class doc 引 "Line Search Algorithm with Guaranteed Sufficient Decrease"）。sufficient decrease 常數 μ = 10⁻⁴、curvature 常數 ν = 0.9、最多試 10 次（ndt.hpp:808–814）；`step_size` 當最大步長，`transformation_epsilon / 2` 當最小步長（ndt.hpp:163–171）。
   - 論文用哪一種：未取得全文。PCL class doc 同時引 Magnusson 與 Moré–Thuente，推測論文也用它，待核對。
6. **格子點太少怎麼辦**：
   - [M07]：每格至少 5 點才算有佔據，才有合理的共變異數（p.805）。落在沒佔據格子的點被丟掉，等於輸入空間有一大塊「dead」（§4.3.5 p.812）；linked cells 改用最近的有佔據格的 PDF。
   - [PCL]：點數少於 `min_points_per_voxel_`（預設 6）的格子不用。
   - [高]：點數不到門檻的體素整個刪掉（480–487）；增量版先把點暫存，到門檻才估計（1113）。
7. **共變異數奇異怎麼補**：
   - [PCL]：特徵值拉高（論文式 6.11，依 PCL）；特徵值無效（負的或最大值 ≤ 0）就整格不用（voxel_grid_covariance.hpp:347–351）。
   - [高] 507 說明原因：模擬資料某軸座標全相同、或點近似平面或直線時共變異數會奇異，所以加 10⁻³ 再求逆。
   - [M07] 原文沒有；論文原句未取得。
8. **鄰格怎麼查**：
   - [M07] §4.3.5 p.812：infinite outer bounds 會產生 "drag" bias，沒重疊的點被拉向 model 邊緣；linked cells 可用 kd-tree 只存有佔據的格。
   - [PCL]：預設 RADIUS，以 resolution 為半徑，在格內點平均（centroid）的 kd-tree 上搜尋（ndt.hpp:251 "Radius search has been experimentally faster than direct neighbor checking."）。
   - [omp] README:49 "If you select pclomp::KDTREE, results will be completely the same as that of the original pcl::NDT. We recommend using pclomp::DIRECT7 which is faster and stable. If you need extremely fast registration, choose pclomp::DIRECT1, but it might be a bit unstable."
   - DIRECT7＝所在格加上下左右前後 6 格（voxel_grid_covariance_omp_impl.hpp:419–433）；DIRECT1＝只查所在格（:438–442）；DIRECT26＝周圍 26 格、不含所在格（PCL voxel_grid_covariance.h:380–385 同名函式的說明）。
   - [高] 388 註腳：位姿誤差會讓點落到鄰格，多數實作會查鄰格；631–634：點雲密就只查中心格，稀疏才加鄰格。
9. **初始誤差的容忍度**：[M07] p.819–820，JUNCTION 資料上 3D-NDT 在初始平移 2 m 或旋轉 0.3 rad 開始出現失敗，ICP 可到 2.5 m 或 0.35 rad；但 NDT 的中位誤差較小，耗時也不隨初始誤差變長。講義不要寫成「NDT 收斂範圍一定比 ICP 大」。
10. **score 只在格內平滑**：[B03] 用 "piecewise"；[M07] §4.2 說格子只對自己範圍內的點有作用。推測：點跨過格子邊界時換用另一格的 PDF，score 會跳。驗證方式：固定其他參數，沿一軸平移 data scan，畫 score 對平移量的曲線。論文用 trilinear interpolation 處理這件事是題目給的描述，未取得全文核對。
11. **子取樣**：[M07] §4.1 p.810，掃描點在感測器附近很密，均勻隨機取樣會保留這種不均；建議依空間均勻取樣，NDT 在 TUNNEL 資料上的中位誤差因此明顯變小（p.818）。

## 四者的差別

| 項目 | Biber 2003（2D） | Magnusson（[M07]；論文式號依 PCL） | 高翔書 | PCL @ 66f4882 | ndt_omp @ 5495fd9 |
|---|---|---|---|---|---|
| 維度、參數 | 2D；參數個數摘要沒寫（[M07] 轉述為 3 個） | 3D；JFR 用 7 個（軸角），說 6 個就夠；論文式 6.17 用 6 個（依 PCL） | SE(3)，6 維增量，旋轉右乘 exp | 6 個：平移＋XYZ 尤拉角 | README 說由 PCL 改寫而來；這部分沒逐行比對 |
| 每格統計 | 常態分佈 | q、C（除以 n−1），至少 5 點 | μ、Σ，> 3 點；增量更新不做 Bessel 修正 | mean、cov（除以 n−1），至少 6 點 | 沒讀 |
| 目標函數 | 機率密度（摘要） | s(p) = −Σ p(T(p, x_k))；論文另有常態＋均勻混合的 d1、d2（式 6.7–6.9，依 PCL） | Σ eᵢᵀΣᵢ⁻¹eᵢ，eᵢ = Rqᵢ + t − μᵢ；省略均勻分佈 | 每點對每個鄰格加 −d1·exp(−d2/2·x′ᵀΣ⁻¹x′) | 選 KDTREE 時與 PCL 結果相同（README） |
| 離群點 | 未取得全文 | JFR 原文沒有；論文用混合分佈（依 PCL） | Mahalanobis 門檻直接丟 | `outlier_ratio` 改變 d1、d2 的形狀，不是丟點的門檻 | 同 PCL（建構子同一組式子，ndt_omp_impl.hpp:64–69） |
| 最佳化 | Newton（摘要） | Newton，HΔp = −g | Gauss-Newton（LDLT 分解），可換 LM | Newton（SVD 解）＋Moré–Thuente line search | 沒讀 |
| 鄰格 | 未取得全文 | 預設一點一格；可選 linked cells、infinite outer bounds、additive subdivision | CENTER（1 格）或 NEARBY6（7 格） | 預設 RADIUS（半徑 = resolution）；另有 DIRECT27／26／7／1 | KDTREE（= PCL radius）、DIRECT26、DIRECT7（預設）、DIRECT1 |
| 共變異數奇異 | 未取得全文 | JFR 原文沒有；論文式 6.11（依 PCL） | +10⁻³·I；增量版奇異值夾到最大值 × 10⁻³ | 特徵值 < 0.01 × 最大值就拉到 0.01 × 最大值 | 沒讀 |
| 參數與預設 | 未取得全文 | JFR baseline：格子 1 m、最大步長 0.05、收斂條件 \|Δp\| 變化 < 0.0001 | voxel size、min／max pts、nearby type、`res_outlier_th_`、eps；書中呼叫 PCL 時設 resolution 1.0、step 0.1、epsilon 0.01（733–735） | resolution 1.0、step_size 0.1、outlier_ratio 0.55、transformation_epsilon 0.1、max_iterations 35 | 同左五個預設（ndt_omp_impl.hpp:49–51、71–72）＋ search_method DIRECT7 |
| 地圖更新 | 未取得全文 | 每次重建；JFR §4.3.4 提到小格可合併成大格 | 增量 NDT：增量更新 μ、Σ，LRU 設上限 | 每次 `setInputTarget` 重建格子 | 沒讀 |

PCL 參數白話（ndt.h、ndt.hpp）：

- `resolution`：格子邊長（m）。變大時每格點多、收斂範圍大、細節被抹平；它同時是 RADIUS 鄰格搜尋的半徑。
- `step_size`：Moré–Thuente line search 的**最大**步長，單位是參數向量的長度，平移和尤拉角混在一起算。它不是學習率。
- `transformation_epsilon`：收斂門檻，比的是**這一步平移量的平方**（ndt.hpp:183–199 `translation_sqr <= transformation_epsilon_`），也拿來當 line search 最小步長的兩倍。名稱看起來像「轉換的變化量」，實際上是平移平方（m²）。
- `outlier_ratio`：均勻分佈佔的比例（論文式 6.7，依 PCL），只改變 d1、d2，不直接丟點。
- PCL 主線現在也有 DIRECT1／7／26／27 鄰格選項（ndt.h:53–59），只是預設用 RADIUS；ndt_omp 預設 DIRECT7。

## 高翔程式碼的預設值（補）

出處：[slam_in_autonomous_driving](https://github.com/gaoxiang12/slam_in_autonomous_driving) `src/ch7/ndt_3d.h`、`ndt_3d.cc`（master，2026-12-28 讀）。

- voxel 1.0 m、`min_pts_in_voxel_` 3（點數 > 3 才留）、`eps_` 1e-2、`res_outlier_th_` 20、`nearby_type_` NEARBY6（所在格＋6 個面鄰格）、`max_iteration_` 20。
- 共變異數：書（tex 476、507）寫 Σ + 10⁻³·I 再求逆；程式 `ndt_3d.cc:42–55` 已改成 SVD，把小於最大奇異值 × 10⁻³ 的奇異值拉到這個值，加 10⁻³·I 那行註解掉。講義的圖照書的作法，正文兩種都寫。
- `total_res` 只加保留下來的項（`ndt_3d.cc:151`），講義的圖也一樣。
