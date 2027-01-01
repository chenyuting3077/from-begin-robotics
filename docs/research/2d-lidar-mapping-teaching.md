# 2D LiDAR mapping 怎麼教：用語、式子與各家安排（第 14 講）

查詢日期：2026-12-30。只採一手來源；沒讀到原文的標「未驗證」，自己推的標「推測」並寫怎麼驗證。

讀過的原文與版本：

| 簡稱 | 來源 | 讀了什麼 |
|---|---|---|
| 高翔 | 《自動駕駛與機器人中的 SLAM 技術》英譯版 LaTeX [slam-in-ad-en](https://github.com/gaoxiang12/slam-in-ad-en) commit `b458ea8`（2025-07-14），`chapters/2d-lidar-mapping.tex`（第 6 章，共 1482 行） | 全章逐行；下文「L行號」都指這個檔 |
| 高翔程式 | [slam_in_autonomous_driving](https://github.com/gaoxiang12/slam_in_autonomous_driving) `master` 的 `src/ch6/`（2026-12-30 抓取） | `occupancy_map.cc`、`multi_resolution_likelihood_field.{h,cc}`、`mapping_2d.cc`、`loop_closing.cc`、`submap.cc`；沒有授權檔，只看不抄 |
| Hess | W. Hess, D. Kohler, H. Rapp, D. Andor, "Real-Time Loop Closure in 2D LIDAR SLAM", ICRA 2016（[PDF](https://research.google.com/pubs/archive/45466.pdf)） | 全文 |
| Cartographer | [cartographer-project/cartographer](https://github.com/cartographer-project/cartographer) commit `877157a`（2024-01-05）；[官方調參說明](https://google-cartographer-ros.readthedocs.io/en/latest/algo_walkthrough.html) | 2D 的 probability grid、range data inserter、Ceres／fast correlative scan matcher、submap、constraint builder、預設 lua |
| Thrun | Thrun, Burgard, Fox《Probabilistic Robotics》（MIT Press 2005） | **書的內文沒讀**（沒有合法公開全文）。章節名對照[目錄](https://www.obalkyknih.cz/file/toc/156816/pdf)；內容看作者網站的投影片 [mapping-occupancy.ppt](http://robots.stanford.edu/probabilistic-robotics/ppt/mapping-occupancy.ppt)、[sensor-models.ppt](http://robots.stanford.edu/probabilistic-robotics/ppt/sensor-models.ppt) |
| Olson | E. Olson, "Real-Time Correlative Scan Matching", ICRA 2009（[PDF](https://april.eecs.umich.edu/pdfs/olson2009icra.pdf)） | 全文 |
| Censi | A. Censi, "An ICP variant using a point-to-line metric", ICRA 2008（[Caltech 典藏](https://authors.library.caltech.edu/records/vcxzb-61e65)） | 摘要與 §I–II |
| Besl | P. Besl, N. McKay, "A Method for Registration of 3-D Shapes", IEEE TPAMI 14(2):239–256, 1992，DOI 10.1109/34.121791 | 只讀摘要（[Crossref](https://api.crossref.org/works/10.1109/34.121791)）；全文付費 |

名詞一句話（縮寫先給全名）：

- **scan**：2D LiDAR（Light Detection and Ranging，光學測距）轉一圈量到的一組（角度, 距離）。
- **scan matching**：找一個位姿，讓這一圈掃描和參考物（上一圈或地圖）對齊。
- **ICP（Iterative Closest Point，迭代最近點）**：輪流做「每點找最近的對應點」和「解一個讓配對距離最小的位姿」。
- **GN（Gauss-Newton）**：把殘差在目前估計處線性化，解一個 3×3 的正規方程得到修正量，反覆做。
- **likelihood field（似然場）**：事先把「每個格子離最近障礙多遠」算成一張圖，對齊時查圖代替找最近點。
- **occupancy grid（佔據網格）**：把平面切成格子，每格存「被障礙佔住的機率」。
- **log odds（對數勝算）**：$\log\frac{p}{1-p}$；用它，每次觀測就是加一個數。
- **submap（子地圖）**：連續幾十圈掃描疊成的一小塊網格地圖，有自己的座標系。
- **loop closure（回環）**：回到走過的地方時，認出來並把累積的漂移修掉。
- **BBS（branch-and-bound scan matching，分支定界掃描匹配）**：Hess 在搜尋窗內找「保證最佳」的格點位姿，靠上界剪掉整片不可能的候選。
- **AMR（Autonomous Mobile Robot，自主移動機器人）**：第 1 講在環形走廊裡跑的小車。

## 1. 用語表

「原文沒有」= 該來源沒有給這個概念名字（不是沒有這個概念）。

| 概念 | 高翔用詞（章節、行號） | Cartographer（Hess 論文／程式）／Thrun 用詞 | 建議用的英文詞 |
|---|---|---|---|
| 一圈 2D 量測 | scan（§6.1 L37，註明不翻） | Hess：scan，點集 $H=\{h_k\}$（§IV-A）；程式：range data | scan |
| 雷射打到的點 | end points（L120） | Hess：hits（§IV-B）；Thrun 投影片：「beam ended at」 | end point（畫圖時）、hit（更新網格時） |
| 光束經過、沒打到東西的格子 | 原文沒有名詞，寫「line connecting the sensor to the end point」（L122）、traversable（L840） | Hess：misses（§IV-B）；Thrun 投影片：「beam passed through」 | miss |
| 算光束經過哪些格子 | ray casting algorithm、rasterization（L124、L861） | 程式：`CastRays`（`probability_grid_range_data_inserter_2d.cc`） | ray casting |
| 對齊一圈掃描 | scan matching；match / register（L38） | Hess：scan matching（§IV） | scan matching |
| 對上一圈 vs 對地圖 | scan-to-scan、scan-to-map（L38） | Hess：scan-to-scan、scan-to-map（§II）；實際做 scan-to-submap（§III） | scan-to-scan、scan-to-map |
| 2D 位姿 | $\mathbf{x}=[x,y,\theta]^\top$，「three-degree-of-freedom pose」（L150–152）；程式用 `SE2` | Hess：$\xi=(\xi_x,\xi_y,\xi_\theta)$（§IV） | pose $(x, y, \theta)$；需要時說 SE(2) |
| 找對應點 | data association（L142） | 原文沒有（Hess 不做點對點） | data association |
| 點對點 | point-to-point scan matching / ICP（§6.2.1，L148） | 原文沒有 | point-to-point ICP |
| 點對線 | point-to-line ICP，PL-ICP 或 ICL（§6.2.3，L137、L362） | 原文沒有；Censi：PLICP、point-to-line metric | point-to-line ICP |
| 「輪流配對與求解」的一族方法 | ICP-like（L148） | 原文沒有 | 不另立名詞 |
| 似然場 | likelihood field、Gaussian likelihood field（§6.2.5，L529）；distance transform map（L544）；講解用 spring → field 的比喻（L531–533） | Thrun：likelihood field（ch.6 §6.4 標題 "Likelihood Fields for Range Finders"）；投影片稱 scan-based model；Olson：lookup table、rasterized cost table（§III-B）；Hess／Cartographer：原文沒有，直接對 probability grid 插值 | likelihood field |
| 平滑過的網格值 | 原文沒有（只在習題 L1480 提插值） | Hess：$M_\text{smooth}$，bicubic interpolation（§IV-C） | 不另立名詞，說「插值」 |
| 佔據網格 | occupancy grid map（§6.3，L40、L838）；另提 traversability（L842） | Hess：probability grid（§IV-B；正文沒有用 occupancy 這個詞，只出現在參考文獻標題）；Thrun：occupancy grid map（ch.9） | occupancy grid |
| 從量測回推格子機率的模型 | 原文沒有 | Thrun：inverse measurement model（ch.9 §9.3 標題）；投影片寫 inverse sensor model | inverse sensor model |
| 對數勝算 | 原文沒有（程式用計數） | Thrun 投影片：log odds；Hess：odds（式 2），程式 `Odds()` | log odds；介紹 Hess 時說 odds |
| 機率上下限 | 原文沒有名詞，程式 `/// Apply upper and lower bounds`（L941） | Hess：clamp（式 3）、$[p_\min,p_\max]$；程式 `kMinProbability = 0.1` | clamp |
| 沒看過的格子 | 原文沒有名詞，「initially be set to 0.5」（L840） | 程式：`kUnknownProbabilityValue`；Hess：「formerly unobserved grid point」 | unknown（和 free 分開講） |
| 直線柵格化 | Bresenham's algorithm（§6.3.2） | 原文沒有（Cartographer 用自己的 `RayToPixelMask`，加 1000 倍子像素） | Bresenham |
| 子地圖 | submap（§6.4，L979）；submap pose $T_{WS}$（L981） | Hess：submap $M$（§IV）；finished submap（§III）；程式 `Submap2D`、`ActiveSubmaps2D` | submap |
| 關鍵幀 | keyframe（L992） | 原文沒有；Cartographer 稱 node（調參說明） | keyframe（必要時說 node） |
| 子地圖內的漂移重影 | ghosting（L1145、圖 caption L1150） | 原文沒有 | ghosting |
| 回環 | loop closure detection、loop closure correction（§6.5） | Hess：loop closure、loop closing constraint（§III、§V） | loop closure |
| 搜尋窗 | 原文沒有名詞（L1158 講「detection scope」是候選子地圖，不是位姿窗） | Hess：search window $\mathcal{W}$（式 8–10）；程式 `linear_search_window`、`angular_search_window` | search window |
| 多解析度 | multi-resolution、coarse-to-fine、image pyramid（§6.5.1，L1173） | Hess：precomputed grids（§V-B-3）；只在比較時提「lower resolution probability grids」；Olson：multi-level resolution（§III-D） | multi-resolution；講 Cartographer 時說 precomputed grids |
| 分支定界 | branch-and-bound (BAB)（L1164，只點名） | Hess：branch-and-bound scan matching (BBS)；程式 `FastCorrelativeScanMatcher2D` | branch and bound |
| 窮舉對齊 | grid searching（L1162，只點名） | Olson：correlative scan matching、brute force；程式 `RealTimeCorrelativeScanMatcher2D` | correlative scan matching |
| 對齊好不好 | inlier ratio（L1229、L1252） | Hess：score、score threshold（Alg. 3）；程式 `min_score = 0.55` | score |
| 子地圖之間的圖最佳化 | pose graph on SE(2)（L1259） | Hess：Sparse Pose Adjustment (SPA)（§V-A），節點是 submap 和 scan | pose graph |
| 走廊裡少一個方向的約束 | degeneracy problems；extra degrees of freedom (gauge freedom)（L1457–1459） | 原文沒有；Olson：「long hallway … elongated uncertainty ellipse」（Fig. 5） | degeneracy |
| 轉一圈時車子在動 | motion distortion（L1429） | 原文沒有 | motion distortion（第 1 講已用） |

注意：

- 高翔 L1459 把走廊多出的自由度叫 gauge freedom。gauge freedom 一般指整體座標系不可觀（例如整張圖平移），走廊退化是量測不足（推測這是用詞借用；驗證：查 Triggs 等 2000 Bundle Adjustment 對 gauge 的定義）。講義用 degeneracy，不用 gauge。
- 高翔 L137 把 likelihood field 等同 CSM（correlative scan matching），Olson 的 CSM 其實是窮舉評分、不做梯度；兩者共用「查表」這一步，求解方式不同。

## 2. 各來源的式子（只列會用到的）

### 2.1 高翔第 6 章

掃描點與位姿（記號照原文，$\rho$ 是角度、$r$ 是距離）：

- 世界座標的點：$\mathbf{p}^W_i = [x+r_i\cos(\rho_i+\theta),\ y+r_i\sin(\rho_i+\theta)]^\top$（L157）
- 點對點殘差 $\mathbf{e}_i = \mathbf{p}^W_i - \mathbf{q}^W_i$（L168），目標 $\arg\min_{\mathbf{x}}\sum_i\|\mathbf{e}_i\|_2^2$（L173）
- Jacobian 排成 3×2（變數 × 殘差，和多數教材轉置）（L188–192）：
  $\frac{\partial \mathbf{e}_i}{\partial \mathbf{x}} = \begin{bmatrix}1&0\\0&1\\-r_i\sin(\rho_i+\theta)&r_i\cos(\rho_i+\theta)\end{bmatrix}$
- GN 在程式裡：`H += J * J.transpose()`、`b += -J * e`、`dx = H.ldlt().solve(b)`；平移直接加、旋轉右乘 `SO2::exp(dx[2])`（L273–301）。迭代 10 次，代價不降就停（L294）。

點對線：

- 線 $ax+by+c=0$，用 $\mathbf{A}=[x_i\ y_i\ 1]$ 的最小奇異向量（L366–382）；程式 `FitLine2D` 取 `svd.matrixV().col(2)`，所以 $\|(a,b,c)\|=1$。
- 距離 $d=\frac{ax+by+c}{\sqrt{a^2+b^2}}$（L386），書說分母是常數可忽略、直接用 $e=ax+by+c$（L388–390）。
- Jacobian $[a_i,\ b_i,\ -a_ir_i\sin(\rho_i+\theta)+b_ir_i\cos(\rho_i+\theta)]^\top$（L404）。

**L388 的分母已驗證不是常數**：用和 `FitLine2D` 相同的 SVD 擬合兩條直線 $x=1$ 與 $x=10$，$\sqrt{a^2+b^2}$ 分別是 0.707 與 0.0995；同樣離線 0.1 m 的點，殘差分別是 0.0707 與 0.010。分母對同一條線的求導是常數（所以每項的梯度方向對），但不同線的權重差了約 7 倍（平方後約 50 倍），離原點遠的線幾乎不出力。講義要用 $d$，或先把 $(a,b)$ 正規化成單位法向量。

似然場：

- 目標 $\mathbf{x}^*=\arg\min_{\mathbf{x}}\sum_i\|\pi(\mathbf{p}^W_i)\|_2^2$（L548）
- 影像座標 $\mathbf{p}^f_i=\alpha\mathbf{p}^W_i+\mathbf{c}$（L559），$\frac{\partial\pi}{\partial\mathbf{p}^W_i}=\alpha[\Delta\pi_x,\Delta\pi_y]^\top$（L563）
- Jacobian $[\alpha\Delta\pi_x,\ \alpha\Delta\pi_y,\ -\alpha\Delta\pi_x r_i\sin(\rho_i+\theta)+\alpha\Delta\pi_y r_i\cos(\rho_i+\theta)]^\top$（L567）
- 程式：$\pi$ 是「到最近掃描點的像素距離」，模板半徑 20 像素、初值 30（L592–604），解析度 20 像素／公尺（程式 `likelihood_filed.h`），梯度是整數像素上的中央差分、沒插值（L666–667，書中印出的版本；插值留作習題 L830）。程式 repo 的 g2o 邊 `EdgeSE2LikelihoodFiled` 用 `math::GetPixelValue` 取值與梯度，是雙線性插值（`math_utils.h`）。所以實際上是截斷的距離變換，不是高斯（`sad-prerequisites.md` 已記 L533）。

子地圖與回環：

- $T_{WC}=T_{WS}T_{SC}$（L983）
- 回環量測 $T_{S_1S_2}=T_{S_1C}T_{WC}^{-1}T_{WS_2}$（L1264），殘差 $\mathbf{e}=\mathrm{Log}(T_{WS_1}^{-1}T_{WS_2}T_{S_1S_2}^{-1})\in\mathbb{R}^3$（L1277），Jacobian 交給自動微分（L1280）。

佔據網格沒有式子，只有規則（L840、L847–849）和 Bresenham 的整數版步驟（L877–882）。

### 2.2 Hess 2016（Cartographer）

- 位姿作用 $T_\xi p = R_\xi p + t_\xi$（式 1）
- $\text{odds}(p)=\frac{p}{1-p}$（式 2）；$M_\text{new}(x)=\text{clamp}\big(\text{odds}^{-1}(\text{odds}(M_\text{old}(x))\cdot\text{odds}(p_\text{hit}))\big)$，miss 同理（式 3）。沒看過的格子直接設成 $p_\text{hit}$ 或 $p_\text{miss}$（§IV-B）。
- Ceres scan matching：$\arg\min_\xi\sum_{k=1}^K\big(1-M_\text{smooth}(T_\xi h_k)\big)^2$（式 CS），$M_\text{smooth}$ 用 bicubic 插值；「good initial estimates are required」（§IV-C）。
- 回環最佳化：$\arg\min_{\Xi^m,\Xi^s}\frac12\sum_{ij}\rho\big(E^2(\xi^m_i,\xi^s_j;\Sigma_{ij},\xi_{ij})\big)$（式 SPA），$e=\xi_{ij}-\begin{pmatrix}R^{-1}_{\xi^m_i}(t_{\xi^m_i}-t_{\xi^s_j})\\ \xi^m_{i;\theta}-\xi^s_{j;\theta}\end{pmatrix}$（式 5），$\rho$ 例如 Huber。
- BBS：$\xi^*=\arg\max_{\xi\in\mathcal{W}}\sum_k M_\text{nearest}(T_\xi h_k)$（式 BBS）。
  - 角度步長 $\delta_\theta=\arccos\!\big(1-\frac{r^2}{2d_\max^2}\big)$，讓最遠的點轉一步不超過一格（式 6–7）。
  - 搜尋窗例：$W_x=W_y=7$ m、$W_\theta=30°$（式 8 附近）。
  - 上界：內節點分數 $\sum_k\max_{j\in\overline{\mathcal{W}}_c}M_\text{nearest}(T_{\xi_j}h_k)\ \ge\ \max_{j}\sum_k M_\text{nearest}(\cdot)$（式 15），用 precomputed grid $M^h_\text{precomp}(x,y)=\max$ over $2^h\times2^h$ 個格子（式 16–17）計算，每個節點只要掃一次點。
  - 節點選擇用 DFS，子節點依上界排序；低於 score threshold 不追（Algorithm 3）。

### 2.3 Thrun（作者投影片，書內文未讀）

- 每格獨立：$Bel(m_t)=\prod_{x,y}Bel(m_t^{[xy]})$；地圖靜態時每格是 binary Bayes filter（mapping-occupancy.ppt）。
- log odds 更新（UW CSE571 投影片的寫法，承 Thrun／Stachniss）：
  $l_{t,i}=l_{t-1,i}+\log\frac{p(m_i\mid z_t,x_t)}{1-p(m_i\mid z_t,x_t)}-\log\frac{p(m_i)}{1-p(m_i)}$
- inverse sensor model 的典型形狀：「Combination of a linear function and a Gaussian」（mapping-occupancy.ppt）。
- 簡單計數：$Bel(m^{[xy]})=\frac{\text{hits}(x,y)}{\text{hits}(x,y)+\text{misses}(x,y)}$，估的是 reflection probability（同上）。
- likelihood field 的式子（書 §6.4.1 的 Table 6.3）原書未讀；二手來源確認是 z_hit·高斯(距離) + z_random/z_max（[UChicago CMSC 20600](https://classes.cs.uchicago.edu/archive/2025/fall/20600-1/class_meeting_05.html)、[Beluga 實作](https://docs.ros.org/en/jazzy/p/beluga/generated/program_listing_file_include_beluga_sensor_likelihood_field_model.hpp.html)）；投影片只說它「uses 2D tables only」「smooth w.r.t. small changes in robot position」「allows gradient descent, scan matching」「ignores physical properties of beams」。

**Hess 的式 3 和 Thrun 的 log odds 是同一件事**：兩邊取 log，$\log\text{odds}(M_\text{new})=\log\text{odds}(M_\text{old})+\log\text{odds}(p_\text{hit})$，就是先驗 $p(m)=0.5$（$\log$ 項為 0）時的 log odds 加法（代數推導，不需要來源）。

### 2.4 Olson 2009

- $p(x_i\mid x_{i-1},u,m,z)\propto p(z\mid x_i,m)\,p(x_i\mid x_{i-1},u)$（式 1），各點獨立 $p(z\mid x_i,m)=\prod_j p(z_j\mid x_i,m)$（式 2）。
- 查表：每格存 log probability，取所有地圖點中最大的那個，用徑向對稱分布近似（§III-B）。
- 多解析度（§III-D）：高解析度 3 cm、低解析度 30 cm；低解析度每格取對應高解析度格子的**最大值**，所以低解析度分數 $L_i\ge H_i$，「guarantees that we will not miss maxima」。依低解析度分數從高到低展開，$L_i<H_\text{best}$ 就停。
- 共變異數：把搜尋過的分數當權重算二階矩（式 3）；Fig. 5 走廊得到長條橢圓。

### 2.5 Besl 1992、Censi 2008

- Besl：ICP 只需要「找最近點」這個程序；「always converges monotonically to the nearest local minimum」（摘要）；要全域最小就從一組初始旋轉各跑一次。
- Censi：每點取參考掃描中**兩個最近點連成的線段**，誤差投影到線段法向 $\sum_i\big(\mathbf{n}_i^\top(p_i\oplus q_{k+1}-\Pi\{S^\text{ref},p_i\oplus q_k\})\big)^2$（式 3）；平面情形有精確封閉解，二次收斂、在折線上有限步收斂；但「less robust to very large initial displacement errors」（摘要）。點對線的想法本身出自 Chen & Medioni 1991（Censi 的 [7]），Censi 的貢獻是封閉解與收斂性。

## 3. 各家教材怎麼教

| 來源 | 順序 | 起手例子 | 圖與互動 | 點破的誤解 |
|---|---|---|---|---|
| 高翔第 6 章 | 2D 背景與流程圖 → 讀真實 bag 畫一圈 → 點對點 → 點對線 → 似然場（GN、g2o）→ 佔據網格（Bresenham、模板）→ 子地圖 → 多解析度回環＋子地圖 pose graph → 討論 | 掃地機器人、服務機器人（圖 fig:2d-robots） | 靜態圖：流程圖、單圈掃描、ICP 結果、似然場、網格與 ray casting、子地圖與似然場、**沒回環的重影 vs 有回環**、多層似然場、子地圖 pose graph、四種感測器問題、退化場景；沒有互動 | ICP 依賴初值（L195）；回環的初值差很多，ICP 與似然場都不行（L1160）；2D 假設遇到桌腳、斜坡就錯（L23、L859）；網格擋得掉動態物體（L40）；走廊與空曠廣場退化（L1459） |
| Stachniss，Bonn MSR2 2021 的 ICP 三講（[課程頁](https://www.ipb.uni-bonn.de/msr2-2021)，投影片 zip） | 對應已知：先平移讓質心重合、再 SVD 求旋轉（Arun 1987）→ 對應未知：「impossible … in one step – but we can iterate!」→ vanilla ICP → 四類變體（取點、配對、加權、剔除）→ 第 3 講改用非線性最小平方（GN） | 兩團點雲對齊 | 投影片逐步動畫（配對、對齊、再配對）；引 simpleICP 影片；point-to-point vs point-to-plane 並排；圖面只讀文字，未目視 | 「Converges if initial point clouds … are close enough」；沒初值時先對齊質心；錯配會嚴重拉壞結果；配對方式對收斂影響最大 |
| Thrun／Burgard 投影片（作者網站，Burgard 2005 存檔；Stachniss 的 Freiburg Robot Mapping 投影片沿用這套，但 Freiburg 網站連不上，原件未取得） | 為何要地圖 → 雞與蛋 → 先假設位姿已知 → 佔據網格（Moravec & Elfes 1985；每格獨立）→ binary Bayes filter、地圖靜態 → inverse sensor model／log odds → 感測模型形狀 → 逐步更新例子 → 超音波地圖 → 最大似然地圖（0.5 門檻）→ 計數法 | 超音波、San Jose Tech Museum 的 CAD 圖 vs 網格圖 | 一格隨距離的佔據值曲線、逐次更新的地圖序列；沒有互動 | **mapping 先假設位姿已知**，SLAM 才把兩者合起來；likelihood field 忽略光束的物理性質（遮擋） |
| Abbeel，Berkeley CS287（[投影片](https://www.cs.berkeley.edu/~pabbeel/cs287-fa13/slides/MappingWithKnownPoses.pdf)，改自 Thrun） | 同上，多了 occupancy vs reflection map 的對照 | 一格被 60% 的光束打中、40% 穿過 | 數字推演 | 用 $p_\text{hit}=0.55$、$p_\text{miss}=0.45$ 更新 n 次，佔據值趨向 1；計數法得 0.6。**occupancy 是「有沒有東西」、不是「多常反射」** |
| UW CSE571（Fox，[投影片](https://courses.cs.washington.edu/courses/cse571/22sp/slides/09-occupancy-mapping.pdf)，致謝 Stachniss） | 同上，接 OctoMap | OctoMap 3D 例子 | — | 「Clamping policy ensures updatability」[Yguel 07]；點雲地圖不能直接表示 free 和 unknown |
| CTU ARO 01 ICP（布拉格捷克理工公開講義，[PDF](https://cw.fel.cvut.cz/b242/_media/courses/aro/lectures/01_icp.pdf)） | SE(2) 的 absolute orientation → ICP → 中位數門檻剔除 → ICP SLAM 的做法與已知問題 → KISS-ICP | 2D 點雲 | 逐步投影片 | 「Converges to a local minima with unknown region of convergence」「good initialization needed」「Fails in degenerate environments」 |
| Olson 2009 | 不是教材，但圖可借 | — | Fig. 4：初值誤差（最多 74°、3 m）對 ICP、hill-climbing、correlative 的誤差曲面；Fig. 5：走廊的長條共變異數 | ICP 的誤差隨初值變差而變大，窮舉不會 |
| Cartographer 調參說明 | local SLAM（一串子地圖，「we accept that local SLAM drifts」）→ global SLAM（背景找回環、排子地圖） | — | — | Ceres scan matcher「cannot fix errors that are significantly larger than the resolution of the submaps」；子地圖要小到內部漂移低於解析度、大到回環時認得出來 |

沒找到的：MIT 與 ETH 公開的 2D 佔據網格或 scan matching 講義。MIT VNAV 的公開講次沒有這個主題（`kf-teaching.md` 已查過講次表）；ETH ASL 的 Autonomous Mobile Robots 投影片搜尋只找到第三方轉存的舊版，沒採用。改用 CTU ARO 與 Berkeley CS287 補上。Stachniss 的影片沒看，口頭講法未驗證。

各家共通的四個誤解，講義要點破：

1. **ICP 會卡在局部最小值，初值決定結果**：Besl 摘要、Stachniss、CTU、高翔 L195 都講。Olson Fig. 4 是最直觀的證據。
2. **log odds 為什麼要夾住**：機率到 0 或 1 時 log odds 是 ±∞，之後怎麼量都改不回來；Hess 式 3 的 clamp、Cartographer 的 [0.1, 0.9]、高翔程式的 117–137、OctoMap 投影片都是同一個理由。Abbeel 的例子再補一刀：一直被部分打中的格子會被推到 1。
3. **未觀測 ≠ 空閒**：Cartographer 用 0 當 unknown，和任何機率值分開；高翔程式用 127 同時表示「沒看過」和「看過但 hit、miss 抵銷」，分不出來。導航時 unknown 通常要當不可走（推測；驗證：查 Nav2 costmap 的 `track_unknown_space`／`unknown_cost_value` 預設）。
4. **子地圖為什麼讓回環便宜**：
   - 圖最佳化的變數少：只調子地圖位姿，內部不重算（高翔 L986、L1169）。
   - 子地圖不再改之後，才一次算好多解析度的表，回環搜尋只查表（Hess §V-B-3、高翔 `AddFinishedSubmap`）。
   - 代價：子地圖內部的扭曲修不掉（高翔 L1169）；所以 Hess 的 SPA 連每圈掃描的位姿也一起最佳化。

## 4. 書、論文、Cartographer 程式三者的差異

| 項目 | 高翔（書＋程式） | Hess 論文 | Cartographer 程式（`877157a`） |
|---|---|---|---|
| 前端對齊的方法 | 似然場，g2o 的 LM（`OptimizationAlgorithmLevenberg`，L797）；書中 GN 版只當教學 | Ceres，殘差 $1-M_\text{smooth}$（式 CS） | `CeresScanMatcher2D`；只設定 `max_num_iterations = 20`、`use_nonmonotonic_steps = false`、`num_threads`，其餘用 Ceres 預設（Ceres 預設是 trust region 的 Levenberg-Marquardt；這是 Ceres 文件的預設值，Cartographer 原始碼沒有明寫） |
| 對齊目標的額外項 | 無 | 無 | **另加兩個殘差**，把平移、旋轉拉向位姿外推器的預測，`translation_weight = 10`、`rotation_weight = 40`（`ceres_scan_matcher_2d.cc`、`trajectory_builder_2d.lua`）。論文沒寫 |
| 場的取值與插值 | 截斷像素距離，整數像素、中央差分，沒插值（插值留作習題 L1480） | 機率格子，bicubic 插值 | `ceres::BiCubicInterpolator` 讀 correspondence cost（$=1-p$），地圖外補最大 cost |
| 窮舉對齊（前端） | 無 | 只說「pixel-accurate scan matching」可在沒有 IMU 時用 | `RealTimeCorrelativeScanMatcher2D`，預設關（`use_online_correlative_scan_matching = false`）；開了就把結果當 Ceres 的初值 |
| 網格更新 | 每次 hit／miss 在 uchar 上 ±1，夾在 117–137（127 = 未知）；不是機率，是計數（L944–950、`occupancy_map.cc`） | odds 相乘再 clamp（式 3） | **查表**：每個 hit／miss 預先算一張 32768 格的表 `ComputeLookupTableToApplyCorrespondenceCostOdds`，更新時 `*cell = table[*cell]`；機率量化成 uint16，夾在 [0.1, 0.9]；`kUpdateMarker` 保證一圈掃描內每格只更新一次；預設 `hit_probability = 0.55`、`miss_probability = 0.49` |
| 未知格 | 127，和 hit／miss 抵銷後的值相同 | 「formerly unobserved」，第一次直接設 $p_\text{hit}$／$p_\text{miss}$ | `kUnknownProbabilityValue = 0`，與所有機率值分開 |
| 光束柵格化 | Bresenham，或「模板」法（以車為中心的固定格子逐格查方向的距離）；子地圖實際用模板法（`submap.cc` 的 `MODEL_POINTS`），書量到模板法 10–20 ms、Bresenham <1 ms（L964） | 每個 hit 取最近格點；miss 是射線穿過的像素 | `CastRays`：把格子放大 1000 倍做子像素射線（`kSubpixelScale = 1000`）；`insert_free_space` 可關掉 miss |
| 子地圖切換 | 一個 active submap；超出邊界或關鍵幀 >50 就新開，並複製最近的關鍵幀（L993、`mapping_2d.cc`） | 「a few consecutive scans」，finished 後才參與回環 | 同時兩個 active submap，新的累積到 `num_range_data`（預設 90）再開下一個，舊的到 2 倍時 `Finish()`（`submap_2d.cc` `ActiveSubmaps2D::InsertRangeData`）。論文沒寫兩個重疊 |
| 回環搜尋 | 四層似然場（2.5、5、10、20 像素／公尺，粗到細），**每層做一次局部最佳化**加 Huber，inlier 比例 >0.4 才算數（L1179–1252、`multi_resolution_likelihood_field.cc`）；候選是 15 m 內、隔一個以上的子地圖 | BBS：全解析度上的 precomputed max grids，DFS 分支定界，**精確**；明說比降解析度的做法上界更緊（§V-B-3） | `FastCorrelativeScanMatcher2D`；`branch_and_bound_depth = 7`、`linear_search_window = 7` m、`angular_search_window = 30°`、`min_score = 0.55`、`sampling_ratio = 0.3`、`max_constraint_distance = 15` m；找到後再交給 Ceres 細修（`constraint_builder_2d.cc`） |
| 回環的「最佳」 | 書 L1177 說這類方法「maintaining optimality」；但它的做法是每層局部最佳化，不保證找到搜尋窗裡最好的（推測；驗證：在同一子地圖上比較它與窮舉的結果） | 精確（「the algorithm is exact」） | 同論文 |
| 後端圖 | 只有子地圖位姿，殘差 SE(2) Log，自動微分，g2o；回環驗證「修正後誤差不能太大」 | SPA：子地圖位姿和每圈掃描位姿一起，Huber | `PoseGraph2D`，Ceres，`huber_scale = 10`，每 `optimize_every_n_nodes = 90` 個節點跑一次 |
| 執行緒 | 回環在主流程依序做（L1414） | 背景執行緒 | 背景執行緒 |
| IMU | 不用；書只討論 | 背包上用 IMU 投影到水平面、估旋轉 | 可選 |

查不到的：Cartographer 2D 的 Ceres 實際收斂次數與 Ceres 預設在各版本是否相同，沒有實測；Cartographer 的 TSDF 版 2D 網格（`grid_type = "TSDF"`）論文沒有，這份筆記沒讀。

高翔程式的另一個小問題：點對線用 `dis[j] < max_dis`，`max_dis = 0.3`、註解寫「Maximum distance」（L416），但 PCL 的 `nearestKSearch` 回傳的是平方距離，所以實際門檻約 0.55 m；點對點那邊命名為 `max_dis2` 是一致的（推論，依 PCL API；驗證：印出 `dis` 和手算距離比對）。

## 5. 對第 14 講故事線的建議

以下是建議，沒有對學習者測試過。

**場景**：第 1 講的環形走廊（12 m × 8 m，中間一塊 6 m × 2.8 m 的牆，柱子與箱子；`src/lectures/what-is-slam/world.ts`），把 16 線 LiDAR 換成一條水平光束、掃 270° 或 360°。走廊寬約 2.6 m，正好能示範退化。

**和高翔的差異**：

- 第 3 節用 $d$ 而不是 $ax+by+c$（L388 的權重問題）。
- 似然場寫成截斷的距離，並明講高斯是另一種選擇。
- 網格更新用 log odds（Thrun）並指出 Hess 的 odds 相乘是同一件事；高翔的計數法只當註腳。
- 回環先講 Hess 的 BBS（精確、Cartographer 用的），高翔的粗到細當「更簡單但不保證最佳」的對照。

建議 9 節：

| 節 | 標題（暫） | 一句主旨 | 圖與互動（面板＋自動播放滑桿） | 出處 |
|---|---|---|---|---|
| 1 | 背景：一圈 2D 掃描 | AMR 在走廊轉一圈，得到的是平面上的一圈 end point，每點還帶一條「中間沒東西」的射線。 | 3D 走廊俯視，光束掃一圈；滑桿 **角度解析度**（變大點變稀）；切換「只畫點／畫射線」，為第 5 節埋伏筆 | 高翔 L48、L120–124 |
| 2 | 問題：直接疊會重影，硬對會卡住 | 只用輪速把每圈疊起來，牆會變兩道；拿點對點 ICP 從差很遠的初值去對，最近點配錯，停在錯的地方。 | 左：輪速疊圖重影。右：兩圈掃描，滑桿 **初始轉角誤差**；小時收斂，超過某角度就卡在錯位（全講唯一的關鍵數字：卡住的角度）。不先教 ICP 怎麼算，只看它失敗 | Besl 摘要；Olson Fig. 4；Stachniss「close enough」 |
| 3 | 點對點 ICP：配對、解一步、再配對 | 每點拉一條彈簧到最近點，解一個 3×3 的 GN 讓彈簧總長最短，再重新配對；初值夠近就會收斂。 | 彈簧線＋每次迭代一格的播放；讀數只顯示殘差平方和；展開區放 Jacobian（L188–192），說明 2D 不需要流形 | 高翔 §6.2.1–6.2.2；Stachniss Part 2–3 |
| 4 | 點對線：沿牆滑動不算錯 | 兩圈掃描的點不會打在牆上同一處，點對點硬要點對點；改量到牆的垂直距離，沿牆的錯位不再被罰，收斂快得多。 | 並排比較點對點與點對線的迭代次數；放大一段牆看點沿牆錯開。**再拿掉柱子**：走廊只剩兩道平行牆，沿走廊方向怎麼滑都一樣好 → 退化（一句帶過，指向第 15 講） | Censi §I；高翔 L362–404、L1459；Olson Fig. 5 |
| 5 | Likelihood field：把找最近點換成查表 | 事先把每格到最近牆的距離算成一張圖，對齊時查圖和它的斜率，不必每次找最近點。 | 走廊的距離場熱圖，掃描點疊在上面，GN 每步順著斜率滑；滑桿 **截斷距離**（太小：離太遠的點感覺不到場；太大：遠處的錯點也出力） | 高翔 §6.2.5–6.2.6；Thrun §6.4（投影片）；Hess 式 CS |
| 6 | Occupancy grid：hit 加、miss 減 | 每格存 log odds，end point 加一點、射線經過減一點；夾住上下限才改得回來，沒看過的格子是 unknown 不是 free。 | 一個人走過走廊：他站著的格子變黑，走開後被 miss 慢慢洗白。滑桿 **上限**：不夾住時要很久才洗得掉。三色：occupied、free、unknown。Bresenham 放展開區 | Thrun 投影片；Hess 式 2–3；Cartographer `probability_values`；OctoMap clamping |
| 7 | Submap：先拼小塊，再擺小塊 | 每幾十圈疊成一張子地圖，掃描只對最近的子地圖對齊；跑完一圈，子地圖之間的漂移讓走廊頭尾接不上。 | 子地圖一塊塊出現（各自顏色與座標軸），$T_{WC}=T_{WS}T_{SC}$；跑完一圈出現重影，作為下一節的問題 | 高翔 §6.4、L1145–1150；Hess §III–IV；Cartographer 調參說明 |
| 8 | 回環：在大範圍裡找到最好的一個位姿 | 漂移後初值可能差好幾公尺，GN 會卡住；改成在搜尋窗裡打分，用每層取最大值的表當上界，分支定界整片剪掉，保證找到最好的。 | 搜尋窗的 $(x, y)$ 分數熱圖（固定一個角度），逐層展開：粗格子的上界 → 剪掉 → 往下；讀數「評分了幾個候選 / 總候選數」 | Hess §V-B、式 15–17、Fig. 3；Olson §III-D；高翔 §6.5.1 |
| 9 | 整套跑一次 | AMR 繞環形走廊兩圈：前端對子地圖、網格更新、子地圖完成、回環找到、pose graph 一拉，重影消失。 | 總覽固定鏡頭；時間軸滑桿；切換「有回環／無回環」對照（高翔的兩張全域圖）；最後回到第 1 講的框架圖，標出前端與後端 | 高翔 §6.5.2、L1414–1423；Hess §V-A |

9 節在 6–9 節的上限；若要壓到 8 節，把第 4 節併入第 3 節，退化改放第 9 節的結尾。第 2 節已經用到 ICP 這個名字，按「縮寫先給全名」要在第 2 節先寫 Iterative Closest Point。

**每節主旨句的寫法**對齊 `positioning.md`：先問題、再畫面、最後名詞。例如第 6 節先問「一個人走過去，地圖上他留下的黑點會不會永遠留著？」，再給 log odds 這個名字。

**刻意不教**（一行帶過或連出去）：

- beam model 的完整推導（Thrun §6.3）。
- 粒子濾波式的網格 SLAM（gmapping；課程規劃已定不教）。
- TSDF 網格。
- 2D deskew（高翔延到 3D 章，L1440；本課在第 15 講）。

**課程規劃要同步的地方**（不在這份筆記改）：第 14 講的「多解析度回環」建議改成「多解析度回環（分支定界）」，讓它和 Cartographer 對齊。

## 未驗證清單

- 《Probabilistic Robotics》書的內文與 Table 6.3、9.1、9.2：只讀作者投影片與 Abbeel、UW 的改編投影片。
- Stachniss 的 Freiburg Robot Mapping 原件：網站在查詢時沒有回應；Bonn MSR2 2021 沒有佔據網格那講。影片沒看。
- Besl & McKay 全文（只讀摘要）；Censi 只讀到 §II 開頭。
- 投影片的圖面都只靠文字判讀，沒有目視。
- Cartographer 的 Ceres 預設最佳化器與收斂行為：依 Ceres 預設值推斷，未實測。
- 高翔書中文版與英譯版是否一致。
- gauge freedom 用詞是否恰當、高翔粗到細是否找不到最佳、Nav2 怎麼處理 unknown：見各處「推測」的驗證方法。
- 「哪種講法學生比較懂」：沒有任何來源提供實測。
