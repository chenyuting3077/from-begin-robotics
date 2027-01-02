# 中英對照術語表

> 用途：所有講義中文版的術語翻譯依據。查詢順序如下；第 1、2、4 項出自黃敬群 [it-vocabulary](https://hackmd.io/@sysprog/it-vocabulary) 的「參考資訊」，第 3、5 項是本站加的：
> 1. 國家教育研究院 [樂詞網](https://terms.naer.edu.tw/)，選最接近該講主題的領域；
> 2. [L10N TW 詞彙對照表](https://hackmd.io/@l10n-tw/glossaries)，偏軟體用語；
> 3. 前兩者都查無的 SLAM 專業詞，參考高翔《視覺 SLAM 十四講》（雷射 SLAM 的詞參考同作者的《自動駕駛與機器人中的 SLAM 技術》）的用詞，但**有台灣用語就用台灣用語**：簡體轉正體之外，詞也要換成台灣說法（噪声→雜訊、数据→資料）。出處註明章節；
> 4. 都查無時，用教育部[《重編國語辭典修訂本》](https://dict.revised.moe.edu.tw/)辨析字義，改用白話描述，不自創術語；
> 5. 最後參考[維基百科](https://zh.wikipedia.org/)的**台灣正體**（網址用 `zh.wikipedia.org/zh-tw/`，看條目標題與首段）：確認前面選的詞在台灣通不通用，樂詞網各領域譯法衝突時拿來比較；被樂詞網兩岸對照標為「中國大陸譯名」的寫法不採，例如雅可比矩陣（12-26 使用者提議加入，排最後）。

## 各講採用

每講中文版實際用的譯名，一講一小節；理由與出處見下方各表。

### LiDAR SLAM 第 14 講（2D 光達建圖，12-30 定案）

前八列由使用者定案，其餘照樂詞網或組合詞；候選與爭議見 [research/2d-lidar-mapping-teaching.md](research/2d-lidar-mapping-teaching.md)。

| English | 中文 | 依據 |
|---|---|---|
| loop closure / loop closure detection | 迴環閉合／迴環偵測 | 使用者定案；樂詞網只有電路義的「迴路封閉」「環路閉合」 |
| keyframe | 關鍵影格 | 使用者定案；依 frame＝影格，不用大陸用字「幀」 |
| occupancy grid / occupied | 佔據網格／佔據 | 使用者定案；用「佔」不用「占」 |
| end point（光束停下的點） | 落點 | 使用者定案；「端點」會和點到線 ICP 的線段端點混淆 |
| heading | 朝向 | 使用者定案；樂詞網「航向」偏船舶、飛機 |
| yaw (angle) | 偏航角 | 使用者定案：θ 第一次出現時註明就是 yaw；樂詞網 yaw angle＝偏航角（各領域一致） |
| clamp | 白話「限制在上下限之間」；滑桿寫「上限」 | 使用者定案；樂詞網「箝位」是電路用語 |
| Levenberg-Marquardt | Levenberg-Marquardt 法 | 使用者定案；音譯兩領域不同，比照 Jacobian 保留英文 |
| cut-off (distance) | 截斷距離 | 使用者定案；樂詞網「截止」偏頻率義 |
| submap | 子地圖 | 組合詞；樂詞網 submap 只有影像義的「子圖像」 |
| likelihood field | 概似場 | 依表 likelihood＝概似 |
| log odds / odds | 對數勝算／勝算 | 樂詞網 logit＝對數勝算、odds＝勝算（統計學） |
| hit / miss | 打中／穿過 | 白話；「未命中」會讀成沒打到任何東西 |
| iterative closest point (ICP) | 迭代最近點 (ICP) | 樂詞網（電子工程） |
| point-to-point / point-to-line ICP | 點到點／點到線 ICP | 組合詞 |
| data association | 資料關聯 | 樂詞網（電子工程、電機） |
| pose graph | 位姿圖 | 組合詞，依表 pose＝位姿 |
| Bresenham's line algorithm | Bresenham 直線演算法 | 樂詞網 Bresenham演算法（電子計算機） |
| branch and bound | 分支定界 | 樂詞網（電子計算機） |
| Cauchy kernel | Cauchy 核函數 | 樂詞網 kernel function＝核函數（數學、統計）；人名保留英文 |
| coarse to fine / multiresolution | 由粗到細／多重解析度 | 樂詞網 multiresolution＝多重解析度（電子計算機） |
| bilinear interpolation | 雙線性內插 | 樂詞網（電子計算機、數學）；不用「插值」 |
| search window | 搜尋窗 | 樂詞網（電子、電機） |
| path planner | 路徑規劃器 | 樂詞網 path planning＝路徑規劃 |
| 2D LiDAR mapping（講名） | 2D 光達地圖建構 | 和 SLAM＝同時定位與地圖建構一致；不用大陸口語「建圖」 |
| occupied / free / unknown（格子狀態） | 佔據／空／未知 | 「自由」在中文不自然，用白話「空」 |
| relation（位姿圖的邊） | 相對關係；第一次寫「子地圖 i 看子地圖 j 的相對位姿」 | 原文刻意不用 constraint／edge，不譯「約束」 |
| damped Gauss-Newton | 加阻尼的高斯－牛頓法 | 樂詞網 damping＝阻尼 |
| nearest minimum | 最近的極小值；需要時稱局部極小值 | 樂詞網 local minimum＝[局部]極小[值]（數學） |
| rigid (piece) | 整塊一起移動 | 白話；樂詞網 rigid body＝剛體 |
| template | 模板 | 樂詞網（化學、生物等） |
| open-source library | 開放原始碼函式庫 | 樂詞網 open source＝開放原始碼（電子計算機） |
| graph-optimization library | 圖最佳化函式庫 | 組合詞，依表 optimization＝最佳化 |
| precomputed | 預先算好的 | 白話 |
| wrapped to ±180° | 換算到 ±180° 之內 | 白話 |

### LiDAR SLAM 第 15 講（NDT）

| English | 中文 | 依據 |
|---|---|---|
| voxel | 體素 | 樂詞網（計量學「[立]體[像]素」的省略形） |
| mean | 平均值 | 樂詞網（數學） |
| standard deviation | 標準差 | 樂詞網（數學） |
| Gaussian distribution | 高斯分布 | 樂詞網（數學） |
| normal distributions transform (NDT) | 常態分布變換 | 樂詞網整詞查無；組成詞 normal distribution＝常態分布（航空太空、氣象）、transform＝變換（電子計算機）。方法名照原文的 normal，是「避免：常態分布」的例外；其他地方仍寫高斯分布。使用者選定（12-30） |
| iterative closest point (ICP) | 迭代最近點 | 樂詞網 iterative closest point algorithm＝迭代最近點演算法（電子工程） |
| registration | 比對 | 樂詞網 point cloud registration＝點雲比對（電機工程）；和表裡 scan registration 一致 |
| source / target | 來源／目標 | 組合詞；source＝源（數學）、target＝目標（工業工程、測量學） |
| nearest-neighbour search | 最近鄰搜尋 | 樂詞網 nearest neighbor＝最近鄰居（電子、電機工程）；跟表裡的「k 最近鄰」 |
| Mahalanobis distance | Mahalanobis 距離 | 樂詞網 Mahalanobis距離（數學、統計學）；音譯各領域不一 |
| maximum likelihood estimation | 最大概似估計 | 樂詞網（機械工程）；和表裡 likelihood＝概似一致 |
| normal equations | 正規方程式 | 樂詞網（通訊、統計學） |
| linear system (of equations) | 線性方程組 | 樂詞網 system of linear equations（數學）；「線性系統」在控制指動態系統 |
| Newton's method | 牛頓法 | 樂詞網（數學、電子工程） |
| Hessian (matrix) | Hessian 矩陣 | 樂詞網音譯四種互相衝突（Hesse、赫氏、赫士、漢森）；和 Jacobian 成對保留英文 |
| line search | 直線搜尋 | 樂詞網（航空太空、機械工程） |
| second derivative | 二階導數 | 樂詞網（機械、經濟） |
| uniform distribution | 均勻分布 | 樂詞網（數學）；和高斯分布成對 |
| score（PCL） | 分數 | 樂詞網 score＝得分（數學）；不用統計的「計分函數」 |
| fade | 衰減 | 樂詞網（電機工程） |
| pull | 拉力 | 本講的比喻，白話 |
| step / step length | 一步／步長 | 樂詞網 step length＝步長（數學、電機） |
| heading | 航向角 | 樂詞網 heading angle＝航向角（機械、造船）；照原文 heading，不用 yaw 的偏航角。使用者選定（12-30） |
| initial pose | 初始位姿 | 組合詞；樂詞網整詞查無 |
| voxel construction | 建立體素 | 組合詞 |
| diagonal (element) | 對角線元素 | 樂詞網 diagonal element＝對角[線]元素（數學） |
| iterative subdivision | 逐步細分 | 白話；樂詞網整詞查無 |
| median | 中位數 | 樂詞網（工業工程、經濟） |
| trade-off | 折衷 | 樂詞網（電子計算機） |
| k-d tree | KD 樹 | 照第 16 講（12-26 定案） |
| Point Cloud Library (PCL) | 點雲庫 | 樂詞網（電子工程、電機工程） |
| index | 索引 | 樂詞網 spatial index＝空間索引（電子計算機） |
| rounding | 四捨五入 | 樂詞網 round off＝四捨五入（電子計算機）；高翔程式用 round() |
| smooth | 平滑 | 樂詞網（數學、電子計算機） |
| data set | 資料集 | 樂詞網（電子工程、工業工程） |
| outlier ratio | 離群值比例 | 白話；樂詞網整詞查無 |
| reject | 捨棄 | 樂詞網 reject（電力工程「拒絕，拒收，抑制，衰減，排斥，捨棄」）；指丟掉超過閾值的項 |
| pair / partner | 配對 | 樂詞網 pair（電子計算機「配對；對」） |
| align(ment) | 對齊 | 白話；樂詞網 align＝對準（工業工程、通訊），但「對準」偏指儀器校準，把掃描疊到地圖上用白話「對齊」 |
| true pose | 真實位姿 | 組合詞；樂詞網整詞查無，ground truth 的「地真、實況」偏測繪與氣象 |

### LiDAR SLAM 第 16 講（FAST-LIO）

| English | 中文 | 依據 |
|---|---|---|
| LiDAR | 光達 | 樂詞網（電子工程、一般性常見術語） |
| solid-state / spinning LiDAR | 固態光達／旋轉式光達 | 組合詞 |
| IMU (inertial measurement unit) | 慣性測量單元 | 維基台灣版；樂詞網為慣性量測單元（電子、航空太空、機械）；12-26 使用者定案 |
| odometry | 里程計 | 樂詞網 visual odometry＝視覺里程計 |
| pose | 位姿（位置與姿態） | 官方「姿態」也是 attitude，改用位姿；12-26 定案 |
| field of view | 視野 | 樂詞網 |
| extrinsics | 外部參數 | 樂詞網查無 |
| bias | 偏差 | 樂詞網（航空太空、測量學） |
| state / prior / guess | 狀態／先驗／估計 | prior：樂詞網先驗機率（數學）；guess 在 FAST-LIO 指目前的估計值 |
| covariance | 共變異數 | 樂詞網（數學、統計學） |
| noise | 雜訊 | 樂詞網；避免「噪聲」 |
| Kalman filter / gain | 卡爾曼濾波器／增益 | 樂詞網（電子工程等）；gain 整詞查無 |
| iterated | 迭代 | 樂詞網；避免「疊代」 |
| system architecture | 系統架構 | 樂詞網（電子計算機、電子工程等） |
| forward / backward propagation | 前向傳播／反向傳播 | 樂詞網（土木工程－測量及圖學） |
| degeneration | 退化 | 樂詞網（電子計算機、電子、機械） |
| loosely / tightly coupled | 鬆耦合／緊耦合 | 樂詞網 |
| feature point / extraction | 特徵點／特徵萃取 | 樂詞網 |
| (sensor) fusion | 感測器融合；動詞「融合」 | 樂詞網（感測器融合：測量及圖學；資料融合：電機、電子、統計）；維基台灣版作感測器整合，不採；12-26 使用者定案 |
| reconstruction / insert | 重建／加入 | 重建：樂詞網（電子計算機）；insert 在圖上寫「加入」，和正文一致 |
| neighbour (point) | 鄰點 | 樂詞網 neighbor＝鄰（電子計算機）＋點，組合詞 |
| block (of the system figure) | 方塊 | 樂詞網 block diagram＝方塊圖（核能、工業工程等） |
| candidate | 候選 | 樂詞網（電子計算機「候選者」） |
| converge | 收斂 | 樂詞網（電機、電力） |
| prior / posterior / MAP | 先驗／後驗／最大後驗估計 | 樂詞網（a priori＝先驗：數學；maximum a posteriori＝最大後驗：電機） |
| accumulate / cancel out | 累加／抵消 | 累加：樂詞網（電機）；抵消為一般用語 |
| uncertainty | 不確定性 | 樂詞網（數學、工業工程） |
| rate of change | 變化率 | 樂詞網（電機、統計） |
| coordinate transformation | 座標轉換 | 樂詞網（測量學「坐標轉換」，台灣常用「座標」，和「座標系」一致） |
| component (of a vector) | 分量 | 樂詞網（氣象、通訊） |
| search / root (of a tree) | 搜尋／樹根 | 搜尋：樂詞網（電子計算機）；root＝根 |
| variance | 變異數 | 樂詞網（數學、工業工程） |
| depth / field of view | 深度／視野 | 樂詞網 |
| measure | 量測 | 本表 measurement；不寫口語的「量」 |
| white noise / drift | 白雜訊／漂移 | 樂詞網（白雜訊：天文、通訊；漂移：工業工程、通訊） |
| motion compensation | 運動補償 | 樂詞網（電機、電子、電子計算機）；論文 III-C2 標題用語 |
| scan registration | 掃描比對 | 本表 scan matching／registration；論文用 registration |
| loop (of the system) | 流程 | 樂詞網 loop＝迴路（指程式時為「程式迴路」）；這裡講的是系統流程，用白話 |
| fit (a scan fits the map) | 吻合 | 白話，和擬合平面的「擬合」區分 |
| planar point / edge point | 平面點／邊緣點 | 樂詞網查無，組合詞 |
| residual | 殘差 | 樂詞網 |
| outlier | 離群值 | 樂詞網 |
| KD-tree (k-d tree) | KD 樹 | 樂詞網 KD tree＝K 維樹（電子計算機）；12-26 使用者定案用「KD 樹」，和論文的 KD-tree 一致 |
| normal vector | 法向量 | 樂詞網 |
| matrix inversion lemma | 矩陣反轉引理 | 樂詞網查無 |
| inverse matrix / identity matrix | 反矩陣／單位矩陣 | 反矩陣：樂詞網電機、通訊、工業工程、數學（兩岸對照中台灣用字）；「逆矩陣」只見於電子計算機、力學，不採；12-26 定案 |
| maximum a posteriori | 最大後驗估計 | 樂詞網最大後驗機率 |
| Gauss-Newton | 高斯－牛頓法 | 樂詞網 |
| motion compensation (deskew) | 運動補償 | 樂詞網 |
| global-shutter camera | 全域快門相機 | 樂詞網為「全面曝光」，改用常見寫法（理由見感測器表）；12-26 定案 |
| inverse operation | 反運算 | 樂詞網（數學「逆運算；反運算」、測量學、電子計算機、電子工程） |
| scan line / scan pattern | 掃描線／掃描型樣 | 樂詞網（掃描線：電機、電子等；掃描型樣：電子計算機） |
| reading (of a sensor) | 讀數 | 樂詞網（物理、天文、氣象、核能） |
| sampling / sampling time | 取樣／取樣時間 | 樂詞網（取樣時間：電機、電子、機械） |
| correction | 修正 | 樂詞網（航空太空、核能）；不寫「修正量」 |
| computational complexity | 計算複雜度 | 樂詞網（電子工程「低計算複雜度」；電子計算機「計算複雜性」）；computational cost 查無 |
| constant velocity | 等速度 | 樂詞網（機械工程；電機工程為「恆速」） |
| weight / weighting | 權重／加權 | 樂詞網（數學、氣象、電子計算機） |
| cross product | 外積 | 樂詞網（數學「外積；叉積；向量積」） |
| unit vector / direction vector | 單位向量／方向向量 | 樂詞網（數學、電子計算機） |
| angular velocity / acceleration | 角速度／加速度 | 樂詞網 |
| time interval | 時間間隔 | 樂詞網（測量學、物理） |
| fit (a plane) | 擬合 | 樂詞網（氣象、海洋科技） |
| diagonal | 對角線 | 樂詞網（數學） |
| reciprocal | 倒數 | 樂詞網（數學） |
| laser / beam / mirror | 雷射／光束／反射鏡 | 樂詞網 |
| prediction / estimate / update | 預測／估計／更新 | 樂詞網（數學、電子計算機） |
| k-nearest neighbors (kNN) | k 最近鄰 | 樂詞網（電機工程「K 最近鄰」、統計學「k最近鄰」） |
| signed distance | 不用術語，寫「距離，帶正負號」 | 樂詞網查無 |
| frame | 座標系 | 樂詞網（航空太空、電子計算機用「座標」） |
| ⊞ / ⊟ | 不另取中文名，寫成符號 | 論文只用符號 |
| Jacobian (matrix) | Jacobian 矩陣 | 樂詞網五種音譯衝突，「雅可比」是樂詞網標的大陸譯名；12-26 定案保留英文 |
| extended Kalman filter (EKF) / iterated EKF | 擴展卡爾曼濾波器／迭代擴展卡爾曼濾波器 | 維基台灣版；樂詞網延伸型（電子）與增廣型（電機）衝突；12-26 使用者定案 |
| rolling shutter | 捲簾快門 | 維基台灣版；12-26 使用者定案 |
| prior / posterior | 先驗／後驗 | 樂詞網數學名詞；維基台灣版作事前／事後機率，不採；12-26 使用者定案 |
| iterate / iteration | 迭代 | 樂詞網數學名詞；維基台灣版作疊代，不採；12-26 使用者定案 |
| accelerometer | 加速度計 | 樂詞網（天文；物理化學儀器作加速[度]計）；加速計（生產自動化等）、維基台灣版的加速規，不採；12-26 使用者定案 |


查詢方式：樂詞網搜尋頁 `https://terms.naer.edu.tw/search/`（欄位：中英文名詞，片語比對）；「出處」欄連結到各筆條目頁。黃敬群筆記僅讀取 [it-vocabulary](https://hackmd.io/@sysprog/it-vocabulary)（臺灣／大陸用語對照表），其他筆記與 blog.linux.org.tw/~jserv 無相關詞彙（見文末）。


### 3DGS 第 1 講新增（12-28 定案）

爭議詞由使用者定案；其餘為 agent 用 naer.py 實際查過樂詞網的結果。

| English | 中文 | 依據 |
|---|---|---|
| novel-view synthesis | 新視角合成 | 使用者定案；樂詞網整詞查無，view＝視角（使用者選），image synthesis＝影像合成（電子計算機） |
| radiance field / Neural Radiance Field (NeRF) | 輻射場／神經輻射場 (NeRF) | 組合詞：radiance＝輻射率（電子計算機）、field＝場（物理） |
| 3D Gaussian Splatting | 保留英文 | 論文名 |
| a (3D) Gaussian | 3D 高斯 | 樂詞網 Gaussian＝高斯（電子工程） |
| eigenvalue / eigenvector | 特徵值／特徵向量 | 樂詞網 eigenvalue＝特徵值；特性值（電子計算機），eigenvector＝特徵向量（通訊工程、電工學）；數學名詞作固有值／固有向量，不採 |
| splat | 第一次寫「螢幕上的 2D 高斯 (splat)」，之後寫「2D 高斯」 | 樂詞網單詞查無，用白話 |
| render / rendering / renderer | 渲染／渲染器 | 使用者定案；樂詞網 real-time rendering＝即時渲染（視覺藝術、測量及圖學） |
| rasterize / rasterizer | 光柵化／光柵化器 | 使用者定案；樂詞網 rasterization＝光柵化（電子工程） |
| tile / Differentiable Tile Rasterizer | 影像塊／可微分影像塊光柵化器 | 使用者定案；樂詞網 image block＝影像塊（電子計算機）；tile 單詞只有地磚、磚 |
| Structure-from-Motion (SfM) / SfM Points | 保留 SfM／SfM 點 | 使用者定案；樂詞網 運動恢復結構（電機）不採 |
| multi-view stereo (MVS) | 保留 MVS | 使用者定案 |
| Operation Flow / Gradient Flow | 作業流程／梯度流 | 樂詞網 operation flow＝作業流程（電機）；gradient flow＝梯度流（氣象、航太） |
| loss | 損失 | 樂詞網 loss function＝損失函數（統計、機械、視覺藝術、測量及圖學） |
| anisotropic / isotropic | 非等向／等向 | 樂詞網電子計算機：anisotropy＝非等向性、isotropic＝等向；成對同領域 |
| sigmoid | 保留 sigmoid | 使用者定案；樂詞網只有造船工程「S形函數」 |
| activation function | 激活函數 | 使用者定案；樂詞網（電機） |
| spherical harmonics (SH) | 球諧函數 | 樂詞網（測量學、物理、力學） |
| band (of spherical harmonics) | 階（第 0 階） | 樂詞網 degree、order＝階（數學、電子計算機）；band 直譯「頻帶」不採 |
| viewing transformation | 視角變換 | 使用者定案；樂詞網 景轉換、檢視變換（電子計算機）不採 |
| footprint | 覆蓋區 | 樂詞網（電子計算機） |
| key / sort key | 排序鍵值 | 樂詞網 sort key＝排序鍵值（資訊與通訊） |
| threshold | 閾值 | 使用者定案；樂詞網（電子計算機、數學） |
| view-space positional gradient | 白話「螢幕上的位置梯度」，第一次附英文 | 樂詞網查無 |
| floaters | 漂浮物，第一次附英文 | 教育部辭典「漂浮」；非術語 |
| frames per second (fps) / frame | 每秒影格數 (fps)；frame＝影格 | 維基百科台灣正體「影格速率」、內文「每秒顯示影格數」；樂詞網 frame rate＝影格率（視覺藝術）；樂詞網「每秒框數」（資訊與通訊術語大辭典）不採，「框」易聯想成方框；幀為中國大陸與港澳用法；12-29 使用者定案 |
| volumetric representation | 容體表示法 | 樂詞網 volume rendering＝容體繪製（電子計算機） |
| structural similarity (SSIM) index | 結構相似性指數 (SSIM) | 組合詞：similarity index＝相似性指數（統計） |
| sample point | 取樣點 | 和本表 sampling＝取樣一致 |
| library | 程式庫 | 樂詞網（數學）、L10N |
| density（how dense） | 密度 | 電子計算機、數學、電子工程等一致 |
| colour | 顏色（日常敘述）；術語組合時用「色彩」 | color＝色彩；彩色（電子計算機）、色；色彩；顏色（一般性常見術語） |
| pixel | 像素 | 電子計算機、電子工程、資訊與通訊 |
| photo | 照片 | photograph＝攝影；照相；照片；相片（電子工程）；照相（電子計算機） |
| Camera / camera | 相機 | 相機（電子工程）；相機；攝影機；照相機（一般性常見術語）；攝影機（電子計算機）。與表中「全域快門相機」一致 |
| scene | 場景 | 場面；場景（電子計算機）、場景；景物（電子工程） |
| surface | 表面 | 面；表面（電機、物理、一般性）；電子計算機與數學為「曲面」（數學曲面義），這裡指物體外表，取「表面」 |
| geometry | 幾何 | 電子計算機、電子工程、電機 |
| neural network | 類神經網路 | 電子工程、電機、統計、資訊與通訊 |
| query (v./n.) | 查詢 | 查詢；詢問（電子計算機） |
| ray | 射線 | 線；射線；半直線（電子計算機）、射線（數學、電子工程）；ray tracing＝射線追蹤（電子計算機、電子工程、電機）；電機、一般性另有「光線」 |
| training / train | 訓練 | 電子計算機、電機、一般性 |
| grid | 網格 | 網格；格子（數學）、網格（統計、GIS）；電子計算機「柵；格子」的「柵」為電極義，不採 |
| cell (of a grid) | 格子 | cell＝胞腔；格子（數學）、格（統計）；grid cell＝網格（GIS） |
| represent / representation | 表示法（名詞）；表示（動詞） | 表示法（電子計算機、電子工程、資訊與通訊） |
| empty space | 空白空間 | 電子計算機名詞 |
| blob | 白話：「模糊的小團」，不當術語 | blob＝斑；斑點（一般性）；電子計算機 blob＝二進制大型物件（資料庫義，不同） |
| differentiable | 可微分（的） | 可微[分][的]（數學）、可微分的（機械）；differentiable function＝可微[分]函數（數學） |
| gradient | 梯度 | 電子計算機、數學、電子工程等一致 |
| project / projection | 投影 | 投影；推演（電子計算機）、投影（電子工程）、射影；投影（數學）。project 單詞在電子計算機為「專案」，動詞用「投影」 |
| sparse / sparse point cloud | 稀疏點雲 | sparse point cloud＝稀疏點雲（電機）；point cloud＝點雲（表已有） |
| system overview / pipeline | 系統總覽；pipeline 指一個方法的整體步驟時譯「整體流程」，指圖形管線時才譯「管線」 | system architecture＝系統架構（表已有）；pipeline＝管線（電子計算機、電子工程、電機、資訊與通訊）；graphics pipeline＝圖形管線（電子計算機）；單用「管線」當標題易聯想到水管，12-29 使用者定案 |
| Initialization / initialize | 初始化 | 電子計算機、電子工程 |
| Projection | 投影 | 同上 |
| Image（block） | 影像 | 影像（電子計算機）；影像；圖像（資訊與通訊） |
| Adaptive Density Control | 適應性密度控制（組合詞） | adaptive control＝適應性控制（數學、統計）、可適應性控制（電子工程）、適應控制（電機）；density control＝密度控制（電子工程） |
| forward path | 前向路徑 | forward path＝前向路徑（電子工程）、正向路徑；前向路徑（電機）、正向路徑（電子計算機）；取「前向」和表中「前向傳播」成對 |
| Algorithm (Algorithm 1) | 演算法 | 數學、電子工程、電機、資訊與通訊 |
| focal length | 焦距 | 數學、電子工程、電機、測量學一致 |
| match (points across photos) | 匹配 | matching＝匹配；符合；比較；微調（電子計算機）、匹配（電子工程、電機、統計）；feature matching 查無。表中 registration 用「比對」、fit 用「吻合」，語意不同 |
| texture | 紋理 | 電子計算機、電子工程、資訊與通訊 |
| Gaussian distribution（若要說「機率分布」） | 高斯分布 | 數學「高斯分布；高斯分配」、電子工程、統計、電機 |
| bell curve | 鐘形曲線 | bell curve＝鐘形曲線（電子計算機、GIS）；bell-shaped curve＝鐘形曲線（統計） |
| centre / mean (μ) | 中心；平均值 | mean＝平均值；平均（電子計算機）、平均；平均值；平均數（數學） |
| standard deviation | 標準差 | 標準差（數學、物理、GIS）；標準偏差（電子計算機、電子工程、電機）。取數學，和表中「變異數」（數學）成對 |
| axis | 軸 | 數學、電子計算機、電機 |
| ellipsoid | 橢球體 | 橢球面；橢球體（數學）、橢球體（測量學、力學、GIS）、橢球（物理）、橢圓體（電機）。電子計算機無條目 |
| wire frame | 線框 | wireframe＝線框（電子計算機、一般性） |
| sphere | 球體 | 球；球體（電機）、球體；球面（機械）、球體（GIS）；數學為「球形；球面」（指曲面） |
| opacity | 不透明度 | 不透明度（視覺藝術、測量學、一般性、電機）；電子計算機、電子工程為「不透明性；暗度」 |
| transparent / opaque | 透明／不透明 | opaque＝不透明（電子計算機、電子工程）；transparent＝透明（一般性）；電子計算機「透通」為網路傳輸義，不採 |
| positive semi-definite | 半正定 | positive semidefinite＝半正定（數學）；positive semidefinite matrix＝半正定方陣（數學） |
| scaling vector / scale | 尺度向量（組合詞）／尺度 | scaling vector、scale vector 查無；scale＝比例尺；尺度；標度（數學）、標度；尺度（電子計算機）、尺度；量表（統計）；scale factor＝尺度因子（數學、統計） |
| unit quaternion | 單位四元數（組合詞） | unit quaternion 查無；比照表中 unit vector＝單位向量 |
| normalize | 正規化 | normalization＝正規化；規格化；規範化（電子計算機）、正規化（電子工程）；normalized＝正規化（電子計算機、電機）；normalize＝歸一化（電機）、正常化；正規化（資訊與通訊） |
| exponential (function) | 指數函數 | 數學、電子計算機、電子工程、電機 |
| radius | 半徑 | 數學、電子計算機 |
| 3 × 3 / 2D / 3D | 保留 2D、3D | 3D reconstruction＝3D 重建（電子工程）、三維重建（電機、測量及圖學） |
| direction / viewing direction | 方向／觀看方向（白話） | direction＝方向；流向（電子計算機）；viewing direction 只有「視向」（工程圖學）；view-dependent 查無 |
| coefficient | 係數 | 數學、電子計算機等一致 |
| pattern（SH 的固定圖樣） | 白話「圖樣」，不當術語 | 對應術語 basis function＝基礎函數（電子計算機）、基函數（物理）；正文刻意不用術語 |
| RGB | RGB（首次寫「紅綠藍 (RGB)」） | 紅綠藍三原色（電機）、色光三顏色（電子工程） |
| official code | 官方程式碼（白話） | source code＝原始碼（電子計算機） |
| clip at 0 | 白話「小於 0 的取 0」 | clipping＝截割；限幅（電子計算機）、截波（電子工程）；clamp＝鉤；鉗位；夾（電子計算機）。皆為訊號處理義，改白話 |
| highlight | 亮點 | 亮點（視覺藝術）；最精采的部份；重點；亮點（電機）；強調；亮點；強光（一般性）；specular highlight 查無 |
| screen | 螢幕 | 螢幕；屏幕；篩選（電子計算機）、螢幕（電子工程） |
| linear / nonlinear | 線性／非線性 | 電子計算機、數學 |
| affine approximation | 仿射近似（組合詞） | 查無；affine＝仿射[的]（數學）；affine transformation＝仿射變換（數學、電子計算機、電子工程）；approximation＝近似（電子計算機）、逼近；近似（數學） |
| projective transformation | 投影變換 | 投影變換（電子計算機）、射影變換（數學）；取電子計算機，和「投影」一致 |
| confidence interval | 信賴區間 | 信賴區間（數學、統計）；可信區間（電子計算機）、可靠區間（電子工程）。取數學，和「標準差」成對 |
| instance | 實例 | 電子計算機、電子工程、資訊與通訊一致 |
| copy (of a Gaussian or an instance) | 複本 | 樂詞網 複製品;複本（測繪學）；副本（電力工程，與抄本等並列）不採，全講統一用複本 |
| luminance (SSIM) | 亮度 | 樂詞網（通訊工程、氣象學、紡織科技）；輝度（工業工程）、光度（航空太空）不採 |
| normalized device coordinates | 正規化裝置座標 | 樂詞網 正規化裝置坐標（電子工程）；「座標」與本站其他地方一致 |
| unstructured | 無結構 | 樂詞網（電子計算機） |
| visibility-aware | 考慮可見性 | 樂詞網 visibility＝可見性（工程圖學）；整詞查無，以白話描述 |
| overlap | 重疊 | 重疊；交疊（電子計算機） |
| sort / sorting | 排序 | 排序；分類（電子計算機）、排序（數學） |
| graphics processor (GPU) | 圖形處理器 (GPU) | graphics processor＝圖形處理機（電子計算機）、圖形處理器（電子工程、機械、電機）；graphics processing unit＝圖形處理單元（電子計算機）、圖形處理器（電子工程）。取電子工程：兩條英文都對到同一譯名 |
| blend / blending | 混合 | blending＝混合（電子計算機）；blend＝融接（電子計算機，指物件融接） |
| α-blending | α 混合 | alpha blending＝alpha 混合（電子計算機、測量及圖學） |
| front to back | 由前往後（白話） | front-to-back 查無 |
| transmittance | 透射率 | 透射率（電子計算機、電子工程、測量學） |
| differentiable（Differentiable means…） | 可微分 | 同上 |
| mean absolute difference (L1) | 平均絕對差 | mean absolute error＝平均絕對差（統計）、平均絕對誤差（數學）；absolute difference＝絕對差（電子工程、機械、電機）；L1 loss、L1 norm 查無 |
| dissimilarity | 相異性 | 統計、一般性 |
| brightness | 亮度 | 亮度（電子工程、資訊與通訊、物理）；luminance＝亮度（電子計算機） |
| contrast | 對比 | 對比（電子計算機、數學、統計） |
| structure | 結構 | 電子計算機、數學 |
| window (local window) | 窗 | window＝視窗；窗；窗口（電子計算機）；sliding window＝滑動窗（電子工程、電機）。不用「視窗」以免和 GUI 視窗混淆 |
| colour channel | 色彩通道（組合詞） | colour channel 查無；channel＝通道（電子計算機、電子工程）；alpha channel＝alpha 通道（電子計算機） |
| constant | 常數 | 數學、電子計算機 |
| chain rule | 連鎖律 | 連鎖律；連鎖規則；鏈式法則（數學）、鍊規則；連鎖律（電子計算機） |
| parameter | 參數 | 電子計算機、數學 |
| partial derivative (∂) | 偏導數 | 偏導數（數學、電子工程、電機）、偏導數；偏微分（電子計算機） |
| optimizer | 最佳化器 | 電子計算機、資訊與通訊 |
| Adam | 保留 Adam | 樂詞網只有人名音譯；演算法名照規範保留 |
| gradient descent | 梯度下降 | 數學、測量及圖學 |
| clone | 複製 | cloning＝複製（電子計算機）；clone＝仿製品（電子計算機，名詞）、複製（測量及圖學）；copy＝複製；拷貝（電子計算機） |
| split | 分裂 | 分裂（電子計算機、資訊與通訊、測量及圖學）；splitting＝分裂（數學、電子計算機、電子工程） |
| under-reconstruction / over-reconstruction | 低度重建／過度重建 | 土木工程－測量及圖學（兩詞同一領域成對） |
| remove / prune | 移除 | remove＝移除（電子工程）、removal＝移除（電機、一般性）；pruning＝修剪法；裁剪法（電子計算機）、修剪（電子工程、電機）。正文用 remove，取「移除」 |
| densify / densification | 備查：稠密化 | densification＝稠密化（物理）、緻密化（電子工程）、密度化（電機）、加密（測量及圖學，台灣多指 encryption，不採）；densify 查無 |
| ghost（MVS 多出來的點） | 重影 | ghost＝重影（電子計算機）、重像（電子工程）；ghosting＝鬼影（電子計算機）。real.ts 用白話「不存在的點」 |
| resolution | 解析度 | 電子計算機、資訊與通訊；L10N 同 |
| frustum | 備查：視錐 | viewing frustum＝視見平截頭體（電子計算機）、視體；視景體；視錐（測量及圖學）；frustum＝錐臺（數學） |
| Blender、COLMAP、gsplat、Plenoxels、InstantNGP、Mip-NeRF360、Zwicker et al. | 保留英文 | 軟體、方法與人名 |

### LiDAR SLAM 第 9 講（卡爾曼濾波器，12-26 定案）

| English | 中文 | 依據 |
|---|---|---|
| belief | 信念 | 樂詞網（電子計算機） |
| band (the states a reading allows) | 帶狀區域 | 使用者定案；樂詞網 band、strip＝帶（數學）單字難讀；confidence band＝信賴帶（統計）指曲線的上下界，意思不同不採 |
| likelihood | 概似 | 樂詞網（統計）；維基台灣版概似函數 |
| Gaussian (distribution) | 高斯分布 | 樂詞網；原文寫 Gaussian 不寫 normal，故不用常態分布 |
| Bayes' rule / Bayes filter | 貝氏定理／貝氏濾波器 | 樂詞網 Bayes theorem＝貝氏定理；Bayes filter 查無，貝氏＋濾波器組合；樂詞網 Bayesian filter＝貝氏過濾器指資訊過濾，不採 |
| prediction step / update step | 預測步驟／更新步驟 | 組合詞 |
| motion model / measurement model | 運動模型／量測模型 | 樂詞網（測量及圖學／電子工程） |
| process noise / measurement noise | 過程雜訊／量測雜訊 | 本表 |
| mean / mode | 平均值／眾數 | 樂詞網（數學／工業工程） |
| standard deviation | 標準差 | 樂詞網（數學） |
| probability density | 機率密度 | 樂詞網（數學） |
| normalize | 正規化 | 樂詞網（資通訊大辭典） |
| correlated | 相關 | 樂詞網 |
| sample (n.) | 樣本 | 樂詞網（工業工程） |
| (2σ) ellipse | （2σ）橢圓 | 樂詞網 |
| shear | 剪切 | 樂詞網 shear transformation＝剪切變換（電子計算機）；維基台灣版錯切，樂詞網查無，不採 |
| operating point | 工作點 | 樂詞網（通訊、計量、電機）；維基 EKF 條目兩岸都寫工作點 |
| range (a measured distance) | 距離 | 樂詞網 range measurement＝距離量測（機械、電機） |
| complete the square | 配方法 | 樂詞網（數學） |
| tangent / slope | 切線／斜率 | 樂詞網（數學） |
| parabola | 拋物線 | 樂詞網（數學） |
| information matrix | 資訊矩陣 | 樂詞網（電子計算機、工業工程） |
| weighted least squares | 加權最小平方法 | 樂詞網（數學、統計） |
| cost | 成本函數（首次）／成本 | 本表；圖上標籤和後文寫「成本」 |
| relinearize | 重新線性化 | 組合詞 |
| stack | 堆疊 | 樂詞網（礦物學）；指把多個量測排成一個向量 |
| propagate / carry (P) | 傳播；狀態用「移動」 | 本表 forward propagation＝前向傳播；不寫「推進」 |
| spread / narrow | 散開／變窄 | 白話，全講統一 |
| fit (a parabola) | 擬合 | 本表 fit (a plane) |
| innovation | 不用；英文版也拿掉，一律寫殘差 | 12-26 使用者定案 |

### MuJoCo 第 1 講（12-30 新增，註明定案的才是定案）

| English | 中文 | 依據 |
|---|---|---|
| torque | 力矩 | 樂詞網（數學、物理學）；扭矩（測量學、化學工程）、轉矩不採；12-30 使用者定案 |
| actuator | 致動器 | 樂詞網（工業工程、化學工程）；第一次出現時說明就是馬達；12-30 使用者定案 |
| joint | 關節 | 樂詞網只有解剖學、舞蹈、獸醫學；工程類為接頭（活節），機器人慣用關節 |
| body (of MJCF) | 剛體 | 樂詞網 rigid body＝剛體（物理學、數學） |
| center of mass | 質心 | 樂詞網（航空太空）；質量中心（機械、數學）較長，不採；12-30 使用者定案 |
| gain | 增益 | 樂詞網（航空太空、核能） |
| stiffness (of a spring) | 剛性 | 樂詞網 stiffness；spring stiffness 另有「彈簧勁度」（物理學、力學），不採；硬度是 hardness；12-30 使用者定案 |
| damping coefficient | 阻尼係數 | 樂詞網（航空太空、化學、地球科學）；12-30 使用者定案 |
| proportional-derivative (PD) control | 比例微分控制，簡稱 PD 控制 | 樂詞網（材料科學、機械） |
| PID control / integral | PID 控制／積分 | 樂詞網（機械工程：PID控制；生產自動化：積分控制） |
| tilt | 傾斜、傾斜角 | 樂詞網 tilt angle＝傾斜角（機械） |
| simulator | 模擬器 | 樂詞網（工業工程、物理學） |
| base / thigh / calf | 機身／大腿／小腿 | base 查無對應用法，用白話；thigh、calf 為樂詞網（動物學） |

### MuJoCo 第 3 講（12-30 新增，未經使用者定案）

| English | 中文 | 依據 |
|---|---|---|
| constraint | 約束 | 樂詞網（核能、數學、大氣）；和「約束最佳化」成對，limit 才寫「限制」 |
| Lagrange multiplier / Lagrangian | Lagrange 乘子／Lagrange 函數 | 樂詞網（數學：Lagrange乘子）；音譯衝突（拉格朗日、拉格蘭治），保留人名英文，兩個詞成對 |
| Karush-Kuhn-Tucker (KKT) conditions | KKT 條件 | 樂詞網查無，人名保留英文 |
| pose（機器人的站姿） | 姿勢 | 樂詞網（電子計算機、機械工程）；這裡指關節角度與機身的擺法，不是位置與姿態，所以不用「位姿」 |
| reference pose | 參考姿勢 | 組合詞，依上一列 |
| Newton's method | 牛頓法 | 樂詞網（電子工程、通訊工程） |
| full Newton | 完整牛頓法 | 組合詞，和高斯－牛頓法對照 |
| regularization | 正則化 | 樂詞網（數學、統計、電子計算機） |
| backtracking | 回溯 | 用於 backtracking line search |
| equilibrium / balance point | 平衡點 | 樂詞網 equilibrium point（數學、力學） |
| cart-pole | 台車與擺桿 | 樂詞網查無，白話；本講的桿子也會下垂，不寫倒單擺 |
| potential energy | 位能 | 樂詞網（氣象、海洋科技） |
| friction coefficient | 摩擦係數 | 樂詞網（物理學、力學） |
| inequality | 不等式 | 樂詞網（數學） |
| guess (of a solver) | 猜測值 | 白話 |
| curvature | 曲率 | 樂詞網（核能、氣象） |
| feedback | 回授 | 樂詞網（核能）；回饋（舞蹈）、反饋（氣象）不採 |
| solver | 求解器 | 樂詞網作解算器（電機、電力工程），偏指裝置，改用白話 |

### MuJoCo 第 4 講（12-31 新增，未經使用者定案）

| English | 中文 | 依據 |
|---|---|---|
| state / input | 狀態／輸入 | 樂詞網（數學：狀態變數；電機：控制輸入） |
| cost-to-go | 剩餘成本 | 樂詞網查無，白話 |
| pole (of a system) | 極點 | 樂詞網 pole＝極；控制領域慣用「極點」；大小寫「絕對值」；和 cart-pole 的擺桿分開 |
| unit circle | 單位圓 | 樂詞網（數學、電機、機械） |
| zero-order hold | 零階保持 | 樂詞網作零階保值（通訊、電子計算機）；hold 是「保持」，保值易誤解 |
| moment of inertia | 轉動慣量 | 樂詞網（氣象、天文）；慣性矩（航空太空）不採 |
| parallel axis theorem | 平行軸定理 | 樂詞網（數學、力學） |
| quadratic / regulator | 二次／調節器 | 樂詞網（數學；食品科技等） |
| damping | 阻尼 | 和「阻尼係數」一致 |
| dry / rolling friction | 乾摩擦／滾動摩擦 | 樂詞網（物理學、力學；海洋地質學等） |

### MuJoCo 第 2 講（12-30 新增，未經使用者定案）

| English | 中文 | 依據 |
|---|---|---|
| dynamics model | 動力學模型 | 使用者用語；樂詞網只有氣象、經濟等領域的「動力模式／動態模型」 |
| Forward / Backward Euler | 前向／後向 Euler 法 | Euler法：樂詞網（數學）；backward Euler 作反向歐拉（電力工程），改用前向與後向成對 |
| explicit method | 顯式法 | 樂詞網（數學、電機工程） |
| midpoint method | 中點法 | 樂詞網（數學） |
| Runge-Kutta method | Runge-Kutta 法 | 樂詞網（數學）；音譯各領域不一，保留英文 |
| ordinary differential equation | 常微分方程式 | 樂詞網（測量學） |
| stability limit | 穩定極限 | 樂詞網（電力工程、電機工程） |
| stiff equation | 剛性方程式 | 樂詞網（化學工程）；單用「剛性」留給 stiffness |
| overshoot | 越過（目標、零） | 樂詞網各領域不一（超越量、過調量），改用白話 |
| numerical damping | 數值阻尼 | 樂詞網查無，組合詞 |
| energy drift | 能量漂移 | 樂詞網查無，組合詞 |
| order (of a method) | 階數 | 白話 |
| semi-implicit | 半隱式 | 和隱式法、顯式法成組 |

### MuJoCo 課程路線圖（12-30 新增，未經使用者定案）

| English | 中文 | 依據 |
|---|---|---|
| numerical integration / integrator | 數值積分 | 樂詞網（數學、力學、電子計算機） |
| constrained optimization | 約束最佳化 | 樂詞網（化學；海洋科技「非線性約束最佳化」）；數學作制限最佳化，不採 |
| implicit method | 隱式法 | 樂詞網（機械、氣象） |
| time step | 時間步長 | 樂詞網各領域不一（時步、時間步級、時階），改用白話 |
| line search | 直線搜尋 | 樂詞網（機械、航空太空） |
| linearization | 線性化 | 樂詞網（數學、電子計算機） |
| Riccati equation | Riccati 方程式 | 樂詞網四種音譯衝突，保留英文 |
| inverted pendulum | 倒單擺 | 樂詞網（機械、電機、電子） |
| forward / inverse kinematics | 正向／逆向運動學 | 逆向：樂詞網（電機、電子）；forward 為向前運動學（電機），改用正向和逆向成對 |
| quadratic program | 二次規劃 | 樂詞網（統計、工業工程、電子計算機） |
| receding horizon | 滾動時域 | 樂詞網查無，組合詞 |
| reinforcement learning | 強化學習 | 樂詞網（統計學） |
| policy / reward | 策略 (policy)／獎勵 | 樂詞網 policy＝政策、reward＝回饋、獎賞，非此義 |
| critic | 保留 critic | 樂詞網（評論家、編碼器）非此義 |

### 機器人導航第 1 講（Nav2 架構，01-02 新增；註明定案的才是定案）

ROS 用語（node、topic、action 等）和 Nav2 元件名保留英文、不附中文翻譯，使用者 01-02 定案。其他講改用同一原則前，先確認。


| English | 中文 | 依據 |
|---|---|---|
| Planner Server、Controller Server、Behavior Server、Map Server、BT Navigator、Velocity Smoother、Collision Monitor、Lifecycle Manager | 保留英文，不附中文（使用者 01-02 定案） | 本表「保留英文」首句；課程路線圖 `nav-map/zh.ts` 已保留英文；附名是組合詞（樂詞網 smoother＝平滑器、monitor＝監視器） |
| AMCL (Adaptive Monte Carlo Localization) | AMCL，首次附英文全名，不附中文（使用者 01-02 定案） | 樂詞網整詞（電機工程） |
| MPPI (Model Predictive Path Integral) | MPPI，首次附「模型預測路徑積分」 | 樂詞網 model predictive control＝模型預測控制、path integral＝路徑積分，組合詞 |
| Nav2、ROS 2、RViz、TF、Navfn、Dijkstra | 保留英文；RViz 附「ROS 的視覺化工具」，Dijkstra 寫「Dijkstra 演算法」 | 專有名詞 |
| map、odom、base_link、base_footprint；topic、action、node 的名稱 | 保留英文（程式字體） | ROS 識別字 |
| node | 保留 node，不附中文（使用者 01-02 定案） | ROS 用語，對照 `ros2 node list` |
| server（泛稱） | 保留 server | 樂詞網 server＝伺服器（電子計算機），易想成機房主機；路線圖已寫 server |
| topic | 保留 topic，不附中文（使用者 01-02 定案） | ROS 用語，對照 `ros2 topic list` |
| publish | 發布 | 樂詞網 publish＝發佈、公布 |
| action | 保留 action，不附中文（使用者 01-02 定案） | 樂詞網 action＝動作；「動作」太泛，和 recovery 的動作混淆 |
| goal（action 的請求） | goal，首次說明是「請求內容」；導航的 goal 寫「目標」 | 原文刻意區分兩者 |
| result（action 的回覆） | 保留 result（使用者 01-02 定案）；泛指的結果仍寫「結果」 | ROS 用語 |
| plugin | 保留 plugin，不附中文（使用者 01-02 定案） | ROS 用語 |
| process（執行中的程式） | 行程 (process) | 作業系統慣用，樂詞網 process 為程序、製程；trip 因此不寫「行程」，寫「一趟」 |
| launch file | 保留 launch file（使用者 01-02 定案） | ROS 用語 |
| heading | 朝向 | 本表第 14 講、機器人導航第 2 講 |
| transform（TF） | 座標轉換 (transform)，之後「轉換」 | 本表 coordinate transformation＝座標轉換 |
| parent (frame) | 父座標系 | 樂詞網 parent node＝父節點（GIS） |
| costmap；global / local costmap | costmap；全域 costmap、局部 costmap | 機器人導航第 2 講；global＝全域、local＝局部（本表） |
| lethal（cost） | 致命 (lethal) | 樂詞網 lethal＝致命的；Nav2 成本等級名 LETHAL_OBSTACLE |
| footprint（機器人） | 覆蓋區 (footprint)，首次說明是機器人在地板上的外形 | 本表 footprint＝覆蓋區；路線圖已用 |
| planner / controller（泛稱） | 規劃器／控制器 | 樂詞網 controller＝控制器；路線圖「規劃器外掛、控制器外掛」 |
| velocity command | 速度指令 | 路線圖已用；樂詞網查無 |
| linear velocity / angular acceleration | 線速度／角加速度 | 樂詞網（機械、物理） |
| goal checker | goal checker，不附中文（使用者 01-02 定案） | Controller Server 內的元件名 |
| time to collision | 碰撞時間 | 樂詞網（電子工程） |
| behavior tree | 行為樹 | 樂詞網查無；路線圖已用 |
| recovery | 脫困動作 (recovery) | 樂詞網 recovery＝復原、回復；路線圖「脫困方法」 |
| spin / back up | 原地旋轉／後退 | 路線圖已用 |
| lifecycle node | 保留 lifecycle node（使用者 01-02 定案） | ROS 用語 |
| unconfigured / inactive / active | 保留英文，不附中文（使用者 01-02 定案） | ROS 的狀態名，`ros2 lifecycle` 顯示英文 |
| configure / activate / deactivate / cleanup | 保留英文，不附中文（使用者 01-02 定案） | ROS 的轉移名；activate 不用樂詞網的「啟動」，避免和啟動程式混淆 |
| transition（lifecycle） | 保留 transition（使用者 01-02 定案） | ROS 用語 |
| heartbeat | 心跳訊號 (heartbeat) | 樂詞網 heartbeat＝心跳 |
| bond | 保留 bond | Nav2 的名稱；樂詞網 bond 為接合、鍵 |
| timeout | 逾時 | 樂詞網（電子計算機） |
| crash | 當機 | 樂詞網（電子計算機） |
| pallet / cart | 棧板／推車 | 樂詞網 pallet＝棧板（工業工程）、cart＝手推車 |
| waypoint | 路徑點 | 樂詞網 waypoint＝航路點，屬船舶、航空 |
| keepout zone / speed zone | 禁止進入區／限速區 | 樂詞網查無，白話 |
| bring up（Lifecycle Manager） | 讓…上線 | 白話；「啟動」留給 start up 與啟動檔，「啟用」留給 activate |
| type（action） | 型別 | 樂詞網 data type＝資料型別（電子計算機） |
| cycle（control） | 週期 | 樂詞網 control cycle＝控制週期 |
| motor driver | 馬達驅動器 | 樂詞網（機械工程） |

### 機器人導航第 2 講（nvblox，12-31 新增，未經使用者定案）

| English | 中文 | 依據 |
|---|---|---|
| depth image | 深度影像 | 樂詞網（電子工程、電機工程） |
| localization | 定位 | 樂詞網（各領域有局部化、在地化等，取定位）；和本表 SLAM「同時定位」一致 |
| path planning | 路徑規劃 | 樂詞網（電子、機械、電機）；planner 為計畫者、規劃者（指人），改寫「路徑規劃」 |
| obstacle | 障礙物 | 樂詞網（機械、電機） |
| truncated | 截斷 | 樂詞網 truncate＝截斷（電子計算機） |
| signed distance field | 有號距離場 | 樂詞網查無，組合詞；第 16 講的 signed distance 不用術語，這裡是資料結構的名稱 |
| TSDF / ESDF | 保留縮寫，首次寫全名 | 樂詞網查無 |
| Euclidean | 歐氏 | 樂詞網 Euclidean distance＝歐氏距離（數學、統計、通訊） |
| site (ESDF) | 起點 | 白話；nvblox 原始碼的用詞，指距離為 0、開始向外傳的格子 |
| decay | 衰減 | 樂詞網（航空太空）；衰變指核能，不採 |
| band (of heights) | 高度範圍 | 白話 |
| free (cell) | 可通行 | 白話 |
| costmap | 保留 costmap | 樂詞網查無；Nav2 的名稱 |
| static layer | 靜態層 | 樂詞網 static map＝靜態地圖（測量及圖學），組合詞 |
| inflation layer | 膨脹層 | inflation 多為通貨膨脹、充氣；和 dilation＝膨脹（核能、地球科學）同義使用，組合詞 |
| binary mode | 二元模式 | 樂詞網 binary image＝二元影像（電子、電機），組合詞 |
| margin (around an obstacle) | 安全距離 | 樂詞網 safety distance＝安全距離（電子、機械、電機） |

## 感測器

| English | 中文（採用） | 樂詞網領域 | 其他譯名／說明 | 黃敬群筆記 | 出處 (URL) |
|---|---|---|---|---|---|
| LiDAR (light detection and ranging) | **光達** | 電子工程名詞、一般性常見術語 | 雷射雷達（航空太空、機械工程、電機工程）；光測距（海洋地質學，不採）。**衝突**：採「光達」——電子工程與一般性常見術語皆收，且為測繪／地圖領域通用；「雷射雷達」為並列備選。避免：激光雷達 | — | https://terms.naer.edu.tw/detail/3635f486e4d1603689e80480b38faae0/<br>https://terms.naer.edu.tw/detail/c20270227a059cd0e67062295effb3ec/ |
| solid-state LiDAR | **固態光達** | 電機工程名詞、電子工程名詞 | 組合詞（固態＋光達）；樂詞網無整詞 | — | https://terms.naer.edu.tw/detail/c6b0229d23f4919e026e6bf75f8be6db/<br>https://terms.naer.edu.tw/detail/3635f486e4d1603689e80480b38faae0/ |
| spinning (mechanical) LiDAR | **旋轉式（機械式）光達** | 電子工程名詞、電子工程名詞 | 組合詞；「旋轉式」為建議，樂詞網無整詞（見「樂詞網查無」） | — | https://terms.naer.edu.tw/detail/efd3b9d6cc966156998d18b5861da551/<br>https://terms.naer.edu.tw/detail/3635f486e4d1603689e80480b38faae0/ |
| field of view (FOV) | **視野** | 航空太空名詞、電機工程名詞 | 視域（電子工程）；視場，視野（通訊工程）；視場；視野（測量學）；視角（兩岸對照名詞-航天）；可見區；視界（電子計算機）。**衝突**：採「視野」——航空太空、電機工程、通訊工程皆收，字面最直覺 | — | https://terms.naer.edu.tw/detail/e484786a8c2fa437db6f23dec93d52ce/<br>https://terms.naer.edu.tw/detail/2d5323349da970d1d712fe693649e717/ |
| scan (one LiDAR sweep) | **掃描** | 電機工程名詞、電子工程名詞、機械工程名詞 | 掃瞄（兩岸對照名詞-計算機、測量學，異體）。名詞「一次掃描」可說「一幀掃描」，見查無清單 | — | https://terms.naer.edu.tw/detail/f36d0a604f4585155100e0709316ab46/<br>https://terms.naer.edu.tw/detail/7015b1a5868aa573fc09816980d3e3e0/<br>https://terms.naer.edu.tw/detail/48417ca2411df49fd013dc4b1fd1f9ad/ |
| point cloud | **點雲** | 電機工程名詞、電子工程名詞、機械工程名詞 | 無衝突 | — | https://terms.naer.edu.tw/detail/ffa885f8c0b15ac85eac0ebb67a21695/<br>https://terms.naer.edu.tw/detail/50e0031cc50e239c07d194bf3fa7c1b1/<br>https://terms.naer.edu.tw/detail/caeac8ca278b2f4f69fd04dc7b37c080/ |
| IMU / inertial measurement unit | **慣性測量單元**（12-26 使用者定案，同維基台灣版） | 電子工程名詞、航空太空名詞、機械工程名詞 | 慣性量測元件（兩岸對照名詞-航天）；慣性量測裝置（電子計算機）；慣性量測組（力學名詞）；慣性測量單元（土木工程、海洋科技）。**衝突**：採「慣性量測單元」——電子、航空太空、機械三領域一致；「測量」寫法見於土木／海洋，不採 | — | https://terms.naer.edu.tw/detail/0a57d03c8a46df1daabcddb90cdd73a6/<br>https://terms.naer.edu.tw/detail/9431372b34a78cd5e443019cdc334e67/<br>https://terms.naer.edu.tw/detail/339ce437a4ab98e077a27ee4da5eedd7/ |
| gyroscope | **陀螺儀** | 力學名詞、一般性常見術語 | 迴轉儀（電機工程）；迴轉儀；陀螺儀（電子工程）；速率迴轉儀（航空太空、機械工程）。**衝突**：採「陀螺儀」——力學名詞與一般性常見術語收錄，台灣日常與 MEMS 規格書常見（推測，未逐一驗證） | — | https://terms.naer.edu.tw/detail/9f9d7147941fefcc5c3631b1cea92bee/<br>https://terms.naer.edu.tw/detail/c9e8831a2867d8c0d9ed66905847fd3b/ |
| accelerometer | **加速度計** | 航空太空名詞 | 加速儀；加速錶（力學名詞）；加速表；加速儀（兩岸對照名詞-航空）；加速計（生產自動化）。**衝突**：採「加速度計」，與「陀螺儀」同為「～計／儀」；航空太空名詞列有此寫法 | — | https://terms.naer.edu.tw/detail/b0422c6ce08c638ce9a3461befda7073/ |
| bias (sensor bias) | **偏差** | 航空太空名詞、測量學 | 偏壓（電子電路的 bias voltage，不用於感測器）；偏移（兩岸對照名詞-計算機）。**衝突**：感測器零偏採「偏差」；「sensor bias」整詞樂詞網查無，「零偏」為建議（無官方出處） | — | https://terms.naer.edu.tw/detail/1e55cc95ea225e5948974bc16f44fcc9/<br>https://terms.naer.edu.tw/detail/f0d460f0af78c616a85dd9efc0b56495/ |
| global-shutter camera | **全域快門相機** | 電子工程名詞、電子工程名詞 | 樂詞網：global shutter＝全面曝光（電子工程名詞）。改用「全域快門」：「全面曝光」描述的是曝光方式，讀者查相機規格時看到的多是「全域快門」（推測，可抽查台灣廠商的中文規格頁驗證）；對照 rolling shutter＝捲簾快門（本表定案；樂詞網為滾動式快門） | — | https://terms.naer.edu.tw/detail/8d61049a7159f3a1ef0bd6f61342f487/<br>https://terms.naer.edu.tw/detail/918a91b6a3e3be61c3adad8617fb03ac/ |
| rolling shutter（對照用） | **捲簾快門**（12-26 使用者定案，同維基台灣版；樂詞網為滾動式快門） | 電子工程名詞、電機工程名詞 | 滾動快門（機械工程） | — | https://terms.naer.edu.tw/detail/07774395996941af6a3f0501513410be/<br>https://terms.naer.edu.tw/detail/dfee7efbea27622c60852dc4453edb51/ |
| MEMS / micro-electro-mechanical system | **微機電系統（MEMS）** | 電子工程名詞、資訊與通訊術語大辭典 | 無衝突；縮寫 MEMS 保留英文 | — | https://terms.naer.edu.tw/detail/612b4a89b032cb029547e5f50bcba78e/<br>https://terms.naer.edu.tw/detail/ee898f34db8f209f3ea6de281bdd16c7/ |
| prism (rotating prism) | **稜鏡** | 電子工程名詞、機械工程名詞、電機工程名詞 | 棱鏡（電子計算機，異體字）；稜柱（數學名詞，指幾何柱體，不用）。**衝突**：光學元件採「稜鏡」 | — | https://terms.naer.edu.tw/detail/fca3aa81f82f14bf3f5ee433b09ccbbe/<br>https://terms.naer.edu.tw/detail/19da3b54fd894bf1adde440c4b543b8c/<br>https://terms.naer.edu.tw/detail/fdb02a21beb60cdb931324eab0db8517/ |
| drone / unmanned aerial vehicle (UAV) | **無人機** | 電子工程名詞、電機工程名詞、一般性常見術語 | 無人航空載具（兩岸對照名詞-航空，UAV）；無人飛行載具（電子計算機）；空拍機（電機工程，drone）；無人靶機（航空太空，drone 的軍用靶機義，不用）。**衝突**：採「無人機」——電子、電機、一般性常見術語皆收；正式文件可寫「無人航空載具」 | —（他的筆記未涵蓋） | https://terms.naer.edu.tw/detail/f848225aa45f73c88d95ee930467f572/<br>https://terms.naer.edu.tw/detail/8b44269c99ea3c75e5d57b0631c0fa88/<br>https://terms.naer.edu.tw/detail/8e16099f9ba00ab031684a4b36774db3/ |

## 狀態估計與濾波

| English | 中文（採用） | 樂詞網領域 | 其他譯名／說明 | 黃敬群筆記 | 出處 (URL) |
|---|---|---|---|---|---|
| odometry | **里程計** | 電子工程名詞、電子工程名詞 | 「odometry」單詞樂詞網查無；以 visual odometry＝視覺里程計（電子工程）推得「里程計」；視覺里程表（電機工程）。**衝突**：採「里程計」——電子工程「視覺里程計」與一般性常見術語 odometer 的「里程計」皆有；「odometry」整詞為建議 | — | https://terms.naer.edu.tw/detail/de11416d069a834b68ffc80aa137e3ee/<br>https://terms.naer.edu.tw/detail/40dbe7065e525da13baa72ee2fe0bab0/ |
| LiDAR-inertial odometry | **光達慣性里程計** | 電子工程名詞、電子工程名詞 | 組合詞，樂詞網查無整詞；建議（無官方出處） | — | https://terms.naer.edu.tw/detail/3635f486e4d1603689e80480b38faae0/<br>https://terms.naer.edu.tw/detail/de11416d069a834b68ffc80aa137e3ee/ |
| SLAM / simultaneous localization and mapping | **同時定位與地圖建構（SLAM）** | 電子工程名詞 | 即時定位與地圖建構（電機工程）；同步定位與映射（電子計算機）；同步定位與地圖構建；同步定位與製圖；同步定位與測繪（土木工程-測量及圖學）。**衝突**：採「同時定位與地圖建構」——電子工程直接收錄 SLAM 並列「建圖」簡稱；「同步／即時」不採 | — | https://terms.naer.edu.tw/detail/f269698a04a4bd8ff1f5e31a59d87cd7/ |
| state estimation | **狀態估計** | 電機工程名詞、機械工程名詞、電子工程名詞 | 無衝突 | — | https://terms.naer.edu.tw/detail/9147aaeec606115c99fd5a5de37831ca/<br>https://terms.naer.edu.tw/detail/6c7e8c24720955aa2961161291458e8e/<br>https://terms.naer.edu.tw/detail/91590d6643351e3a97521915c258af00/ |
| Kalman filter | **卡爾曼濾波器** | 電子工程名詞、統計學名詞 | 卡門濾波器（通訊工程、兩岸對照名詞-計算機）；卡耳曼濾波器（電子計算機）；卡爾曼濾波法（氣象學名詞）。**衝突**：採「卡爾曼濾波器」——電子工程、統計學、地球物理、海洋等多領域一致 | — | https://terms.naer.edu.tw/detail/5a870fb00fb9c8469a162b188b3dd36e/<br>https://terms.naer.edu.tw/detail/8dd21de8151fd0c193c0d056be9e69cb/ |
| extended Kalman filter (EKF) | **擴展卡爾曼濾波器**（12-26 使用者定案，同維基台灣版） | 電子工程名詞 | 增廣型卡爾曼濾波器（電機工程）。**衝突**：兩領域譯法不同；暫採電子工程「延伸型」（與 extended 字面一致）。「擴展式」為坊間常見寫法但樂詞網未收。電機領域慣用何者未驗證，建議交由使用者定奪 | — | https://terms.naer.edu.tw/detail/a9f42e639d5f14f9c76502a429d9ce2c/ |
| iterated extended Kalman filter (IEKF) | **迭代擴展卡爾曼濾波器** | 電子工程名詞、電子工程名詞 | 整詞樂詞網查無；由 iteration＝迭代＋EKF 組合，建議（無官方出處）。避免：疊代（「疊」≠「迭」，見黃敬群筆記） | iterate 一節：依樂詞網採「迭代」，並說明「疊」與「迭」語意不同 → [[it-vocabulary](https://hackmd.io/@sysprog/it-vocabulary)] | https://terms.naer.edu.tw/detail/ddb3f1c5d9497d4d03a8139a8e440173/<br>https://terms.naer.edu.tw/detail/a9f42e639d5f14f9c76502a429d9ce2c/ |
| error state | **誤差狀態** | 航空太空名詞、航空太空名詞 | 樂詞網僅有 error state{=ERST}＝錯誤狀態（電子計算機名詞，指錯誤狀態碼，語意不同，不採）。「誤差狀態」為建議（無官方出處） | — | https://terms.naer.edu.tw/detail/81ae3ea9688be3ee037abfb9fc56da1b/<br>https://terms.naer.edu.tw/detail/e673f6faa57ecd88ff6a032c2cf8e7ea/ |
| Kalman gain | **卡爾曼增益** | 電機工程名詞、航空太空名詞、電子工程名詞 | 樂詞網僅有 suboptimal Kalman gain＝次最佳卡門增益（電機工程名詞）。整詞建議「卡爾曼增益」（無官方出處，與上列濾波器用字一致）；卡門增益（電機工程） | — | https://terms.naer.edu.tw/detail/f2c8fdec4e89ded0cd95e0f0a8051834/<br>https://terms.naer.edu.tw/detail/3b72cf29240ed1985630ea0cb9c974f1/<br>https://terms.naer.edu.tw/detail/5a870fb00fb9c8469a162b188b3dd36e/ |
| covariance | **共變異數** | 數學名詞、統計學名詞 | 協方差（測量學、電機工程）；共方差（電子工程）；協變性（機械工程、力學）。**衝突**：採「共變異數」——數學名詞、統計學名詞（含兩岸數學名詞）。避免：協方差（大陸「协方差」，雖樂詞網電機／測量學有收） | — | https://terms.naer.edu.tw/detail/80b1663879f55e88a7b043d514798095/<br>https://terms.naer.edu.tw/detail/66c4d7ad84a42fdf5e476aa361a2bb4f/ |
| covariance matrix | **共變異數矩陣** | 電機工程名詞、電子工程名詞、統計學名詞 | 共變異方陣（數學名詞）；協方差矩陣（測量學）。**衝突**：採「共變異數矩陣」——電機、電子、統計學一致；數學名詞的「方陣」亦可，但本站統一用「矩陣」 | — | https://terms.naer.edu.tw/detail/7aab3b211a74fa833895183847ef4fb7/<br>https://terms.naer.edu.tw/detail/877ec3ec5bd6967dc71fbbb358f389eb/<br>https://terms.naer.edu.tw/detail/86d54596c22e7df9931a55eec8e2d19c/ |
| prior / prior estimate | **先驗／先驗估計** | 數學名詞、電子工程名詞 | 樂詞網僅有 prior probability＝事前機率；先驗機率（數學名詞）；prior distribution＝事前分布（兩岸數學名詞）。**衝突**：「事前」vs「先驗」——採「先驗」，與「後驗」、「最大後驗」成對；「先驗估計」整詞為建議 | — | https://terms.naer.edu.tw/detail/ade34a81e4cba6ac366916bac834e997/<br>https://terms.naer.edu.tw/detail/df734d17f784a00fe506d5aed06ae52d/ |
| posterior | **後驗** | 數學名詞、電機工程名詞 | 事後機率（統計學；數學名詞同列）。**衝突**：採「後驗」——數學名詞、電機工程；與 MAP「最大後驗」一致 | — | https://terms.naer.edu.tw/detail/054b6bd4ae8844ea3ad9511947aa4849/<br>https://terms.naer.edu.tw/detail/739637fdbc7af0933e56661bada13f9b/ |
| maximum a posteriori (MAP) estimate | **最大後驗估計** | 電機工程名詞、電子工程名詞 | 最大後驗機率（電機、電子、電子計算機）；最大後置機率（判定）法則（通訊工程）。「估計」二字為補上（建議） | — | https://terms.naer.edu.tw/detail/62e4746f01452577f7452edc3557172c/<br>https://terms.naer.edu.tw/detail/c669fb09d3bcc60329fa52c57c7ffe5f/ |
| measurement | **量測** | 力學名詞、數學名詞 | 度量；衡量；測定；測量（兩岸機械名詞）。**衝突**：感測器讀數採「量測」（力學名詞；IMU 例外，12-26 定案為慣性測量單元）；「測量」偏測繪（measuring／surveying） | — | https://terms.naer.edu.tw/detail/67c61ba6afb9f157949d276c0b84a857/<br>https://terms.naer.edu.tw/detail/c18841d120e2a24e73a4d8bebcbf4641/ |
| measurement noise | **量測雜訊** | 電子工程名詞 | noise＝雜訊（數學名詞、兩岸數學名詞、電子計算機）；噪音（航空太空、兩岸機械，偏聲學）。避免：噪聲（大陸，見樂詞網兩岸電力學名詞） | — | https://terms.naer.edu.tw/detail/73dfccc1698dfc1cccb58ddaca68db92/ |
| process noise | **過程雜訊** | 數學名詞 | 「process noise」樂詞網查無；system noise＝系統雜訊（通訊工程、電子計算機）可作別名。「過程雜訊」為建議（無官方出處）；黃敬群筆記對 process：行程（作業系統）、程序／過程（procedure） | process 一節：作業系統語境→「行程」；procedure→臺灣「程序」大陸「過程」。控制領域的 process 語意不同，此為推測，見查無清單 → [[it-vocabulary](https://hackmd.io/@sysprog/it-vocabulary)] | https://terms.naer.edu.tw/detail/3bf17783eea7465b84821f6c51ae20cf/ |
| white noise | **白雜訊** | 航空太空名詞、力學名詞、統計學名詞 | 白噪音（數學名詞、兩岸機械、電子計算機）；白色雜訊（電子工程）。**衝突**：採「白雜訊」——航空太空、力學、統計學；與「量測雜訊」用字一致 | — | https://terms.naer.edu.tw/detail/c441b350f7c33c995c84ba3aa2cf4bc9/<br>https://terms.naer.edu.tw/detail/d5530f2104955106a5c20f2118f73af8/<br>https://terms.naer.edu.tw/detail/040587b56422fecbfa4fadb068bb7346/ |
| random walk | **隨機漫步** | 數學名詞、電機工程名詞、統計學名詞 | 隨機走步（電子計算機、資訊與通訊術語大辭典）；漫步（力學名詞）。**衝突**：採「隨機漫步」——數學、統計、電機、通訊 | — | https://terms.naer.edu.tw/detail/53548fa5af2c074815f9f4e6cb5e793b/<br>https://terms.naer.edu.tw/detail/49d1ffd5c4927f17b7b576eb50ae3480/<br>https://terms.naer.edu.tw/detail/e2930d32037d0a8f9ea19c095977fd4f/ |
| propagation / prediction (filter step) | **預測（傳播）** | 電機工程名詞、數學名詞、數學名詞 | propagation＝傳播（電機、電子、機械、力學、數學）；error propagation＝誤差傳播（數學、測量學等九個領域）。濾波的「預測步」採「預測」，propagation 本身採「傳播」 | — | https://terms.naer.edu.tw/detail/ab4f962948442f299e822f4f045d33c1/<br>https://terms.naer.edu.tw/detail/17ce40a77449737a2f65db781ee5f06e/<br>https://terms.naer.edu.tw/detail/b2796bab59e3f1babf4ca3167a3463a8/ |
| forward propagation | **前向傳播** | 土木工程名詞-測量及圖學 | 正向傳播（電子計算機名詞，指類神經網路）。採測量及圖學的譯名，和「反向傳播」同一領域成對，也和「誤差傳播」（數學、測量學等）一致；「正向傳遞」無官方出處，不採 | — | https://terms.naer.edu.tw/detail/a7b371a254602db89a1c5fcc861e08fc/<br>https://terms.naer.edu.tw/detail/b630b38661e7ad0e545fa9b0e4ee5316/ |
| backward propagation | **反向傳播** | 土木工程名詞-測量及圖學 | 倒傳遞；反向傳播（同一條目）。不採「倒傳遞」：台灣多指類神經網路的倒傳遞，易混淆；「反向傳遞」無官方出處，不採 | — | https://terms.naer.edu.tw/detail/23956da3087aefeee5b662acbc1e6e31/ |
| motion distortion | **運動畸變** | 電機工程名詞 | 樂詞網查無 motion distortion；見查無清單。「運動畸變」為建議（無官方出處）。避免：運動失真（偏大陸影像用語，推測） | — | https://terms.naer.edu.tw/detail/73de6d01dfe9c5e042a4b91937c05427/ |
| deskew / motion compensation | **運動補償** | 電機工程名詞、電子計算機名詞、電子工程名詞 | 動作補償（電子工程）；移動補償（電機工程 global motion compensation）。deskew 無樂詞網條目，意譯為「去畸變」（建議）。**衝突**：採「運動補償」——電機、電子、電子計算機皆收 | — | https://terms.naer.edu.tw/detail/73de6d01dfe9c5e042a4b91937c05427/<br>https://terms.naer.edu.tw/detail/f7658199aa563fc6f5f1de17e582f570/<br>https://terms.naer.edu.tw/detail/87c4c1ff999ccb970ef7779d4827ed30/ |
| tightly coupled | **緊耦合** | 電子計算機名詞、資訊與通訊術語大辭典 | 緊固耦合慣性（tightly coupled inertial，電子／機械／電機工程名詞，語意為導航領域，譯文不通順，不採）。「緊耦合」見於電子計算機、資訊與通訊術語大辭典 | — | https://terms.naer.edu.tw/detail/21690f253ebdacb28feca557b5e52fd1/<br>https://terms.naer.edu.tw/detail/8d34571442ee6315db10de2a49679a88/ |
| loosely coupled | **鬆耦合** | 電子計算機名詞、電子工程名詞、資訊與通訊術語大辭典 | 疏藕合系統（通訊工程，疑為「疏耦合」之誤植，不採） | — | https://terms.naer.edu.tw/detail/1a75172d432eed4a565e75f20725426e/<br>https://terms.naer.edu.tw/detail/c6c9e6129e4ca15c91bc9ad8abd4a8d7/<br>https://terms.naer.edu.tw/detail/c7cd18951cbc668d823e00b1dee12b4b/ |
| degeneration / degenerate | **退化** | 電子計算機名詞、電子工程名詞、機械工程名詞 | 簡併（力學、電機，物理的能階簡併義）；退化性（一般性常見術語）。**衝突**：估計問題採「退化」（數學名詞：退化矩陣） | — | https://terms.naer.edu.tw/detail/70634e17dc3fac9d909889fc318252f9/<br>https://terms.naer.edu.tw/detail/adc780803bb971961bf534de42fbc261/<br>https://terms.naer.edu.tw/detail/d415838ee75ad23be1fa817c4a01a94a/ |
| residual | **殘差** | 數學名詞、統計學名詞 | 殘餘（電子工程）；剩餘（數學名詞）。**衝突**：採「殘差」——統計學、數學名詞 | — | https://terms.naer.edu.tw/detail/529aa49dd28298e8d82e37fb6c659e2b/<br>https://terms.naer.edu.tw/detail/18ca41f2bb66b45e8fe7d1eeb524335a/ |
| outlier | **離群值** | 數學名詞、電子計算機名詞、統計學名詞 | 異常值（一般性常見術語、地理資訊系統）；寬限的（電子工程，financial 義，不用）。**衝突**：採「離群值」——數學、統計、電子計算機 | — | https://terms.naer.edu.tw/detail/be201552407328e43c472ab4e90af2b3/<br>https://terms.naer.edu.tw/detail/4782fdf9e4c2d8a55d76a0270f6a56fa/<br>https://terms.naer.edu.tw/detail/edc8d18bd349563dd7687a7acb164daf/ |
| iteration | **迭代** | 數學名詞、電子工程名詞、統計學名詞 | 疊代（電子計算機、資訊與通訊術語大辭典、兩岸對照名詞-計算機）；迭代；疊代（一般性常見術語）。**衝突**：採「迭代」——數學、電子、統計；黃敬群筆記同。避免：疊代 | iterate 一節：依樂詞網採「迭代」；「疊」＝堆聚，「迭」＝輪流更替，語意不同 → [[it-vocabulary](https://hackmd.io/@sysprog/it-vocabulary)] | https://terms.naer.edu.tw/detail/0773ed91e95975eea914b4b860686b24/<br>https://terms.naer.edu.tw/detail/ddb3f1c5d9497d4d03a8139a8e440173/<br>https://terms.naer.edu.tw/detail/4aa1685f270ae6dd63b73d48caaa5a73/ |
| convergence | **收斂** | 數學名詞、數學名詞-兩岸數學名詞 | 無衝突 | — | https://terms.naer.edu.tw/detail/73f5d1078fdbfd82823f17bfa51ff378/<br>https://terms.naer.edu.tw/detail/226574c7245e22375b51e94ef48ec1aa/ |

## 幾何與座標

| English | 中文（採用） | 樂詞網領域 | 其他譯名／說明 | 黃敬群筆記 | 出處 (URL) |
|---|---|---|---|---|---|
| feature point | **特徵點** | 電機工程名詞、電子工程名詞、機械工程名詞 | 無衝突 | — | https://terms.naer.edu.tw/detail/c0f0f900a85700153bed9a85e6e55588/<br>https://terms.naer.edu.tw/detail/bebe8c0946db1427c151b429191b9f4a/<br>https://terms.naer.edu.tw/detail/e0e4a618fbbaf23570480d9d64a033c6/ |
| feature extraction | **特徵萃取** | 機械工程名詞、統計學名詞、電機工程名詞 | 特徵抽取（電子計算機）；特徵參數擷取（電子工程）；特徵擷取（ORB，電子／電機）。**衝突**：採「特徵萃取」——機械、統計學、地理資訊系統。避免：特徵提取（偏大陸） | — | https://terms.naer.edu.tw/detail/00f31f26aae9cf734ba803b04b0cd0bb/<br>https://terms.naer.edu.tw/detail/e8f00bc196c9b0732622682c524d5700/<br>https://terms.naer.edu.tw/detail/522d1c99673898587eaeea1d37a64609/ |
| planar point / plane feature | **平面特徵點** | 電子工程名詞、電機工程名詞 | 「plane feature」樂詞網查無；plane＝平面（數學、電子計算機、電子工程）。整詞建議（無官方出處） | — | https://terms.naer.edu.tw/detail/42ff6586de0e472004d2c921ffcd4635/<br>https://terms.naer.edu.tw/detail/c0f0f900a85700153bed9a85e6e55588/ |
| edge point / edge feature | **邊緣特徵（邊緣點）** | 電機工程名詞、電子工程名詞、機械工程名詞 | 「邊緣點」為建議（無官方出處）；edge＝邊緣（電子計算機、生產自動化）；稜；邊（數學名詞，幾何邊，不用） | — | https://terms.naer.edu.tw/detail/3811ca244968697a38d26519cfee8df9/<br>https://terms.naer.edu.tw/detail/09b14a9ce03f7c031c8023e54a363bed/<br>https://terms.naer.edu.tw/detail/18edd496dc4f1aac436a657683577011/ |
| scan matching / scan registration | **掃描比對** | 電機工程名詞、電機工程名詞 | 樂詞網：point cloud registration＝點雲比對（電機工程）／點雲註冊（電子工程）。registration 單詞＝註冊；登記（機械、電子工程）。**衝突**：採「比對」（電機工程）；scan matching 整詞查無，「掃描比對」為建議 | — | https://terms.naer.edu.tw/detail/18a30be3427356bea9c33df6d35af5d3/<br>https://terms.naer.edu.tw/detail/f36d0a604f4585155100e0709316ab46/ |
| extrinsic parameters / extrinsics | **外部參數** | 電機工程名詞 | 樂詞網 extrinsic＝非固有的…（電機工程，物理義），不適用。「外部參數」為建議（無官方出處）；相機領域常見「外參」 | — | https://terms.naer.edu.tw/detail/acc88a6a2b33322eb76751e710e6f6e8/ |
| extrinsic calibration | **外部參數校正** | 電機工程名詞、電子工程名詞 | calibration：校準（數學名詞、測量學、力學名詞）；校正（電子／電機工程、生產自動化）；攝影機校準（電子計算機）。**衝突**：採「校正」（電機、電子工程「相機校正」）；整詞建議 | — | https://terms.naer.edu.tw/detail/154e6164003241e3c85058fcb89b6027/<br>https://terms.naer.edu.tw/detail/8dffef972cb2fbb1dd78020be46941f1/ |
| coordinate frame | **座標系** | 數學名詞、航空太空名詞 | 坐標系（數學、力學）；座標系統（航空太空、測量學、電子計算機）；參考坐標系（電機工程 reference frame）。**衝突**：「坐標／座標」——樂詞網數學、力學用「坐標」，航空太空、電子計算機用「座標」；採「座標系」（工程與日常用字），縮寫為「系」 | — | https://terms.naer.edu.tw/detail/e2ba5872c4ef10515be165c2d4b75853/<br>https://terms.naer.edu.tw/detail/ee73e419dddaf70c0c3a0cbe7301dfdc/ |
| global frame (world frame) | **全域座標系** | 力學名詞、機械工程名詞 | 大域座標系（力學名詞辭典）；大域坐標系（力學名詞）；世界坐標系（電子計算機、地理資訊系統）；大地坐標系（機械工程）。**衝突**：採「全域座標系」為建議；樂詞網用「大域」 | — | https://terms.naer.edu.tw/detail/8085f9ce48c095bbf4af83494c792027/<br>https://terms.naer.edu.tw/detail/85db758f7ccc6e6cf51bd99d8d4eb1a7/ |
| body frame | **機體座標系** | 電機工程名詞、電機工程名詞 | 樂詞網 body frame＝體架／骨架（結構義，不適用）。「機體座標系」為建議（無官方出處）；航空太空領域慣用 | — | https://terms.naer.edu.tw/detail/36adbbe6168c781a44b8d6ae63e955e4/<br>https://terms.naer.edu.tw/detail/badd648de468d33ad8fcf27508481a20/ |
| pose | **位姿** | 電機工程名詞、測量學 | 姿勢（電子計算機、機械工程 pose）；姿態（電機工程 pose estimation、電子工程 head pose）。**衝突**：樂詞網的「姿態」也是 attitude 的譯名，只指朝向；本課的 pose 含位置，所以改採「位姿」（建議，無官方出處），第一次出現時寫「位姿（位置與姿態）」 | — | https://terms.naer.edu.tw/detail/dad2ec3934f5052cfcb0dc5ebdb795f7/<br>https://terms.naer.edu.tw/detail/39dbce0cb6b06d8e72cda0d650da1fd5/ |
| rotation | **旋轉** | 數學名詞、電子計算機名詞 | 轉動；旋轉（力學名詞） | — | https://terms.naer.edu.tw/detail/79a432ff0e90db0884eb679ee571e2f3/<br>https://terms.naer.edu.tw/detail/2547e49619105b1cad4db183b19b1090/ |
| rotation matrix | **旋轉矩陣** | 電機工程名詞、電子工程名詞、機械工程名詞 | 無衝突 | — | https://terms.naer.edu.tw/detail/2ff6a2b5dfe6de0878945fed4582128d/<br>https://terms.naer.edu.tw/detail/6afb6556dc9e748597702fdf2b2aa681/<br>https://terms.naer.edu.tw/detail/1eb427e51eb547473f281f8b277231fd/ |
| translation | **平移** | 數學名詞、力學名詞 | 翻譯（電子計算機，語言義，不用） | — | https://terms.naer.edu.tw/detail/d1e964f0e69698c62addbffcae053e4e/<br>https://terms.naer.edu.tw/detail/856daa584fb580afb0c9ef968118ef3f/ |
| velocity | **速度** | 數學名詞、航空太空名詞、力學名詞 | 無衝突 | — | https://terms.naer.edu.tw/detail/de783ffb1e13993b323a62c8b4273770/<br>https://terms.naer.edu.tw/detail/a3dcca34db818e9be382045cf61c9e30/<br>https://terms.naer.edu.tw/detail/7f067d07b83839d764121b10784b29c1/ |
| gravity | **重力** | 航空太空名詞、力學名詞 | 無衝突 | — | https://terms.naer.edu.tw/detail/b005936c35e8f317ff5917861c709f6a/<br>https://terms.naer.edu.tw/detail/cf2523906eba83d91a831db51c43c429/ |
| skew-symmetric matrix | **斜對稱矩陣** | 電機工程名詞 | 斜對稱方陣（統計學名詞） | — | https://terms.naer.edu.tw/detail/ff9d7a8edaf9e97b426e6634e43c186a/ |
| normal vector | **法向量** | 數學名詞、數學名詞-兩岸中小學教科書名詞 | 法向向量（電機工程） | — | https://terms.naer.edu.tw/detail/d5bfae0d8192b1bf5025ed9a05e711bd/<br>https://terms.naer.edu.tw/detail/80c2847da0f3eb8e4af7f096b6a5edce/ |
| rotation vector（補充） | **旋轉向量** | 電機工程名詞、電子工程名詞 | — | — | https://terms.naer.edu.tw/detail/f2609245bd0525f4eafb6015c169f9d7/<br>https://terms.naer.edu.tw/detail/f6c50773c66a7271d403fb8fa3cb1b2a/ |
| quaternion（補充） | **四元數** | 數學名詞、電子計算機名詞 | — | — | https://terms.naer.edu.tw/detail/50096f5bdeb31926279c08e5ef35ff16/<br>https://terms.naer.edu.tw/detail/903f4a2d0f772ba29fb525280be4c9ab/ |

## 地圖與搜尋

| English | 中文（採用） | 樂詞網領域 | 其他譯名／說明 | 黃敬群筆記 | 出處 (URL) |
|---|---|---|---|---|---|
| k-d tree | **KD 樹** | 電子計算機名詞 | 樂詞網無單獨 k-d tree 條目；KD tree＝K 維樹（電子計算機名詞）。全站用「KD 樹」，照第 16 講 12-26 使用者定案 | — | https://terms.naer.edu.tw/detail/8a554d794fa50a8ce81a145a522064e6/<br>https://terms.naer.edu.tw/detail/45254628852d17ca1732ed0ea7057af7/ |
| k-nearest neighbors (kNN) | **k 最近鄰** | 電機工程名詞「K 最近鄰」、統計學名詞「k最近鄰」 | 先前寫的「最近鄰搜尋」是自創縮略，已撤回（12-26） |
| incremental k-d tree | **增量 KD 樹** | 電子計算機名詞 | incremental＝遞增；增量（電子計算機）；增加的（一般性常見術語）。整詞建議（無官方出處）。避免：增量信息（大陸，見兩岸電力學名詞「增量信息」） | information 在電腦科學語境：臺灣「資訊」，大陸「信息」 → [[it-vocabulary](https://hackmd.io/@sysprog/it-vocabulary)] | https://terms.naer.edu.tw/detail/8f8220f7c88e94112e47b51b33d9f08b/ |
| map update | **地圖更新** | 測量學、電機工程名詞 | 整詞樂詞網查無；map＝地圖（測量學、圖書館學）；映射（數學，函數義，不用）；update＝更新（電子、電機工程） | — | https://terms.naer.edu.tw/detail/b21168087a7c041d695c45a76b6b4750/<br>https://terms.naer.edu.tw/detail/b56cf4ce29d699ac1bc40da50a00f626/ |
| loop closure | **迴環閉合**（12-30 使用者定案；原採「迴路封閉」） | 電子工程名詞、電機工程名詞 | 環線閉合差（測量學，閉合誤差義）。**衝突**：電子工程「迴路封閉」vs 電機工程「環路閉合」，皆為電路語意，非 SLAM 回環義。採「迴路封閉」；SLAM 慣稱「迴環偵測」未驗證，建議交由使用者定奪 | — | https://terms.naer.edu.tw/detail/14849930c1cfa61c5d7b8f9bfb326403/<br>https://terms.naer.edu.tw/detail/cd57d401f25ff6e28d082c2d00b3e243/ |
| odometry drift | **里程計漂移** | 電子計算機名詞、通訊工程 | 飄移；偏移；偏流（航空太空）；漂移；飄移（生產自動化）。**衝突**：採「漂移」——通訊工程、電子計算機；整詞建議 | — | https://terms.naer.edu.tw/detail/a8b9f682f55f96aeedd995bd8899157a/<br>https://terms.naer.edu.tw/detail/2d98be3df272e6090f9a51358c199648/ |
| solid-state（補充） | **固態** | 電機工程名詞、電子工程名詞 | — | — | https://terms.naer.edu.tw/detail/c6b0229d23f4919e026e6bf75f8be6db/<br>https://terms.naer.edu.tw/detail/3261f94ed4aa15072f408b6a4c77b376/ |
| voxel | **體素** | 計量學名詞 | 計量學名詞「[立]體[像]素」，方括號內的字可省，即「體素」；體元（測繪學、地理資訊系統）；立體像素（海洋科技、新聞傳播）；三維像素（電子計算機）。**衝突**：測繪學較近 SLAM，但「體素」同為樂詞網條目，使用者選定（12-29） | — | https://terms.naer.edu.tw/detail/275e7e29161c0574933209bf9b7abb78/<br>https://terms.naer.edu.tw/detail/22f50d70008613fb70ff0391fc85f42a/ |

## 數學

| English | 中文（採用） | 樂詞網領域 | 其他譯名／說明 | 黃敬群筆記 | 出處 (URL) |
|---|---|---|---|---|---|
| matrix inversion lemma | **矩陣反轉引理** | 樂詞網查無 | 樂詞網查無；見查無清單 | — | — |
| Jacobian matrix | **Jacobian 矩陣** | 保留英文 | 樂詞網五種音譯互相衝突：賈可比矩陣（力學、化工）、亞可比矩陣（電機、電力）、Jacobi矩陣（數學）、捷可比矩陣（通訊）、賈可賓矩陣（經濟）；維基台灣版的「雅可比矩陣」被樂詞網兩岸對照標為中國大陸譯名。12-26 定案保留英文，和數學名詞「Jacobi矩陣」保留原文的作法一致 | — | https://terms.naer.edu.tw/detail/995efca047c41e7b564596b021a38374/；台灣的《線代啟示錄》（黃敬群 it-vocabulary 所附的兩岸線性代數用詞連結）也寫「Jacobian 矩陣」，例如〈Jacobian 矩陣與行列式〉；it-vocabulary 本身沒有收這個詞 |
| linearization | **線性化** | 數學名詞、電子工程名詞、機械工程名詞 | 直線化（電機工程）。**衝突**：採「線性化」——數學、電子、機械 | — | https://terms.naer.edu.tw/detail/d75ac529c5523b5136e74ec39a9841b7/<br>https://terms.naer.edu.tw/detail/da431e612a42d6dc0aeeff6a8a18b2da/<br>https://terms.naer.edu.tw/detail/b1e8d30fde00db63fdd1f1dff3a94b99/ |
| first-order approximation | **一階近似** | 數學名詞、電子計算機名詞 | 整詞樂詞網查無；approximation＝逼近；近似（數學名詞）。「一階近似」為建議 | — | https://terms.naer.edu.tw/detail/f30230230cc355b8aa58be2e277335a5/<br>https://terms.naer.edu.tw/detail/cad102622a7db4e069874714100048c5/ |
| Gauss-Newton method | **高斯－牛頓法** | 統計學名詞 | 無衝突（僅統計學名詞一領域有收） | — | https://terms.naer.edu.tw/detail/e1847654d9e83d8d2ceac8a6bd591d12/ |
| diagonal matrix | **對角矩陣** | 電子工程名詞、統計學名詞、電機工程名詞 | 對角方陣（數學名詞）。**衝突**：採「對角矩陣」——電子、電機、統計、電子計算機 | — | https://terms.naer.edu.tw/detail/6bbbbfbebfc5b2bcba822bd98bb44fb8/<br>https://terms.naer.edu.tw/detail/033eba1bb43019dc33262623dcbda14e/<br>https://terms.naer.edu.tw/detail/bcc924d1ea60ea310ac2a06aeeb222bf/ |
| transpose | **轉置** | 電子計算機名詞、電子工程名詞、數學名詞 | 無衝突（名詞：轉置矩陣） | — | https://terms.naer.edu.tw/detail/500bd679c31fb757a48b52b66305b515/<br>https://terms.naer.edu.tw/detail/c97a77335b6c6dc5c038eb56895f8a2a/<br>https://terms.naer.edu.tw/detail/f680da77a5e72aba91dea76520e6f94c/ |
| inverse matrix | **逆矩陣** | 電子計算機名詞、機械工程名詞、力學名詞 | 反矩陣（電機工程、通訊工程）；逆方陣；反矩陣（數學名詞）。**衝突**：採「逆矩陣」——電子計算機、機械、力學 | — | https://terms.naer.edu.tw/detail/8ed31e1df9a20b9a175d13d37bda970b/<br>https://terms.naer.edu.tw/detail/6e09f046095111c2f913a8d39f715217/<br>https://terms.naer.edu.tw/detail/73045e6ba86716b8967181b514fdd9da/ |
| identity matrix | **單位矩陣** | 電子工程名詞、機械工程名詞、統計學名詞 | 單位方陣；單位矩陣（數學名詞）；恆等矩陣（電子計算機）。**衝突**：採「單位矩陣」 | — | https://terms.naer.edu.tw/detail/b3b009d5e7452d2e86c1d74bbf549383/<br>https://terms.naer.edu.tw/detail/8ce1a0ae15521f8d9ccd1a765f630aa1/<br>https://terms.naer.edu.tw/detail/77370d0f592b4257ad6b3ad32b652c8d/ |
| kinematics | **運動學** | 電機工程名詞、機械工程名詞、力學名詞 | 無衝突 | — | https://terms.naer.edu.tw/detail/546406991fa0108125b9b46cd10ecf4d/<br>https://terms.naer.edu.tw/detail/143435f6c0dd436918a3b1ff60742b75/<br>https://terms.naer.edu.tw/detail/60caa895de3537ede9c8c96e596ce728/ |
| kinematic model | **運動學模型** | 電機工程名詞 | 整詞樂詞網查無；建議（無官方出處） | — | https://terms.naer.edu.tw/detail/546406991fa0108125b9b46cd10ecf4d/ |
| discretization | **離散化** | 數學名詞、電機工程名詞、電子計算機名詞 | 空間斷續化（電機工程 spatial discretization，別義） | — | https://terms.naer.edu.tw/detail/4417660e61773cf8861b9e6c3000a53d/<br>https://terms.naer.edu.tw/detail/9cb36f9c7215cc3c199cc5a329c6b928/<br>https://terms.naer.edu.tw/detail/9cd0ad435956a21021d387ae33c28bee/ |
| zero-order hold | **零階保持** | 電子計算機名詞、通訊工程 | 樂詞網作「零階保值」。**衝突**：控制領域常寫「零階保持」未驗證；採樂詞網「零階保值」為宜，hold＝保持（電子計算機）。待使用者定奪 | — | https://terms.naer.edu.tw/detail/3438b3433b5e549776996146df985f15/<br>https://terms.naer.edu.tw/detail/e7fb3c2fc5530ae4b8400864891a6b2f/ |
| gimbal lock | **萬向鎖** | 使用者定案（2027-01-01） | 環架鎖定（航空太空名詞、機械工程名詞），台灣少用，不採 | — | — |
| manifold | **流形** | 數學名詞、一般性常見術語 | 歧管（機械、電機、電子工程，流體管路義，不用）。**衝突**：採「流形」——數學名詞 | — | https://terms.naer.edu.tw/detail/db960d66961e22b6078c400b4d520912/<br>https://terms.naer.edu.tw/detail/06d8a7a3875e37aaf8f09fe4fb623a1b/ |
| tangent space | **切空間** | 數學名詞、數學名詞-兩岸數學名詞 | 無衝突 | — | https://terms.naer.edu.tw/detail/9e2dbaaddf78efd73774b3055cce66e0/<br>https://terms.naer.edu.tw/detail/221b6007d479da48a10bcee50379caa9/ |
| exponential map | **指數映射** | 電機工程名詞 | 整詞查無；exponential＝指數（電機工程、電子計算機）；mapping＝映射（數學名詞）；建議 | — | https://terms.naer.edu.tw/detail/bcd09799fd00239ab1b0844f9e0490a2/ |
| logarithm map | **對數映射** | 數學名詞 | 整詞查無；logarithm＝對數（數學名詞等多領域）；建議 | — | https://terms.naer.edu.tw/detail/40338a0c9bc84c0475b105e6d6774cd5/ |
| dimension (of the state) | **維度** | 數學名詞 | 維；尺度（電子計算機）；維；度；量度；因次（力學）。**衝突**：狀態維度採「維度」（數學名詞：維[度]、維數）。避免：維數以外的「量綱」僅用於物理量綱 | — | https://terms.naer.edu.tw/detail/9e794f7230ab892d7360bba72637c001/ |
| quadratic cost / cost function | **二次成本函數** | 數學名詞、統計學名詞 | 價值函數（電子工程、電機工程）；quadratic cost 樂詞網查無。**衝突**：採「成本函數」——數學、統計、電子計算機；電機慣用「價值函數」。「二次」為建議 | — | https://terms.naer.edu.tw/detail/ad86d0b4c4ff7441491d4b0faa0ad460/<br>https://terms.naer.edu.tw/detail/cae144b0a95e860fd55d46e85096e65d/ |
| least squares | **最小平方法** | 電機工程名詞、數學名詞 | 最小二乘法（機械工程、土木工程-測量及圖學）。**衝突**：採「最小平方法」——電機工程、數學名詞。避免：最小二乘（大陸常見，樂詞網機械／土木亦收） | — | https://terms.naer.edu.tw/detail/5f9159b4c11b7cca2b0830773db8ba31/<br>https://terms.naer.edu.tw/detail/d24868893ebf793c585bcc8d256c99de/ |
| state vector（補充） | **狀態向量** | 數學名詞、電子工程名詞 | — | — | https://terms.naer.edu.tw/detail/6247e83534638bb9a103bc88db6001c1/<br>https://terms.naer.edu.tw/detail/0f7439b760abbaef141a66a7b63d021b/ |
| state transition matrix（補充） | **狀態轉移矩陣** | 數學名詞 | 轉移矩陣（數學名詞） | — | https://terms.naer.edu.tw/detail/5ea47137221f15b3dded2944e3195d2d/ |
| optimization（補充） | **最佳化** | 數學名詞、航空太空名詞、電子工程名詞 | 優還化；最適化（力學）。避免：優化、最優化（大陸；黃敬群筆記亦列為避免） | optimize 一節：「最佳化」；「優化」與 improve 難區隔，建議用「改善、提升」 → [[it-vocabulary](https://hackmd.io/@sysprog/it-vocabulary)] | https://terms.naer.edu.tw/detail/513736af7f43e89302cf9b09248dcb82/<br>https://terms.naer.edu.tw/detail/daa7e7030effd032b0a044991cb07dae/<br>https://terms.naer.edu.tw/detail/df01da373725dbac83678705e5283b1f/ |
| mean | **平均值** | 數學名詞 | 數學名詞「[平]均數；[平]均值」；均值（工業工程）；平均數（經濟學） | — | https://terms.naer.edu.tw/detail/ad070f1928366248b035967e15089dc2/ |
| standard deviation | **標準差** | 數學名詞 | 標準偏差（動物學、海洋科技） | — | https://terms.naer.edu.tw/detail/1f0e3fdb33169647c31943aa86a52a0c/ |
| Gaussian distribution | **高斯分布** | 數學名詞 | 數學名詞「高斯分布；高斯分配」；常態分布（天文學）；高斯分配（經濟學、工業工程） | — | https://terms.naer.edu.tw/detail/3586db3ad8a2209d34369e22d3475d13/ |

> 欄位說明：標「組合詞」「整詞樂詞網查無」「建議（無官方出處）」的列，「樂詞網領域」與「出處」指組成詞的條目，不是整詞。

## 樂詞網查無

以下整詞在樂詞網（搜尋「中英文名詞」、片語比對，並試過單數與變體，如 odometry／odometer、extrinsic／extrinsic parameter、kd tree／k-d tree、plane feature／planar）皆無對應條目。黃敬群筆記亦未涵蓋。我只找得到組成詞的官方譯名，整詞皆標「建議（無官方出處）」；沒有再去臺灣博碩士論文系統查（該站需瀏覽器互動，本次未試），建議使用者必要時補查。

| English | 建議譯名 | 依據 |
|---|---|---|
| iterated extended Kalman filter | 迭代擴展卡爾曼濾波器 | 迭代（數學名詞）＋擴展卡爾曼濾波器（12-26 使用者定案） |
| error state | 誤差狀態 | 誤差、狀態（航空太空名詞）；樂詞網的 error state＝錯誤狀態語意不同 |
| Kalman gain | 卡爾曼增益 | 僅查到 suboptimal Kalman gain（電機工程，作「卡門」） |
| process noise | 過程雜訊 | 備選：系統雜訊（樂詞網 system noise，通訊工程）；製程雜訊 |
| motion distortion | 運動畸變 | — |
| deskew | 去畸變（運動補償） | — |
| plane feature / planar point | 平面特徵（點） | plane＝平面 |
| edge point | 邊緣點 | edge feature＝邊緣特徵 |
| scan matching / scan registration | 掃描比對 | 點雲比對（電機工程） |
| extrinsic parameters / extrinsics | 外部參數 | 樂詞網 extrinsic 僅有物理義 |
| extrinsic calibration | 外部參數校正 | 相機校正（電子／電機工程） |
| global frame / body frame | 全域座標系／機體座標系 | 樂詞網 body frame＝體架（結構義） |
| incremental k-d tree | 增量 KD 樹 | incremental＝遞增；增量 |
| matrix inversion lemma | 矩陣反轉引理（又稱 Woodbury 恆等式） | inverse matrix＝逆矩陣；lemma 未查 |
| first-order approximation | 一階近似 | approximation＝近似（數學名詞） |
| exponential map / logarithm map | 指數映射／對數映射 | 指數、對數、映射 |
| quadratic cost | 二次成本函數 | 成本函數 |
| map update | 地圖更新 | — |
| LiDAR-inertial odometry | 光達慣性里程計 | — |
| odometry | 里程計 | visual odometry＝視覺里程計 |
| solid-state / spinning LiDAR | 固態光達／旋轉式光達 | — |
| global-shutter camera | 全域快門相機 | 樂詞網 global shutter＝全面曝光（電子工程），可考慮改用 |
| sensor bias | 零偏／偏差 | bias＝偏差 |

## 保留英文

專有名詞與縮寫保留英文，首次出現附中文全名：

| 保留 | 中文全名 | 說明 |
|---|---|---|
| FAST-LIO | — | 演算法名 |
| LOAM、LOAM-Livox、LINS | — | 演算法／專案名 |
| Livox | — | 廠牌 |
| LiDAR | 光達 | 縮寫保留亦可 |
| IMU | 慣性測量單元 | 12-26 使用者定案；樂詞網為慣性量測單元 |
| MEMS | 微機電系統 | 樂詞網：電子工程名詞 |
| SLAM | 同時定位與地圖建構 | 樂詞網：電子工程名詞 |
| EKF／IEKF | （迭代）擴展卡爾曼濾波器 | 縮寫保留 |
| MAP | 最大後驗 | 樂詞網：電機、電子工程 |
| UAV | 無人機（無人航空載具） | 樂詞網：電子、電機工程；兩岸對照名詞-航空 |
| k-d tree | KD 樹 | 資料結構名 |
| Jacobian | Jacobian（矩陣） | 見上表；不用雅可比（大陸譯名）、賈可比、亞可比 |

## 避免（大陸用語）

| 避免 | 改用 | 依據 |
|---|---|---|
| 信息 | 資訊 | 黃敬群筆記：information（電腦科學）臺灣「資訊」、大陸「信息」 |
| 數據（指 data） | 資料 | 黃敬群筆記：data（電腦科學）臺灣「資料」、統計學才用「數據」 |
| 信號 | 訊號 | 黃敬群筆記：signal 臺灣「訊號」 |
| 程序（指 program） | 程式 | 黃敬群筆記：program 臺灣「程式」、大陸「程序」 |
| 優化、最優化 | 最佳化 | 黃敬群筆記；樂詞網 optimization＝最佳化 |
| 疊代 | 迭代 | 黃敬群筆記引樂詞網：iterative＝迭代，「疊」「迭」語意不同 |
| 實時 | 即時 | 黃敬群筆記：real-time 臺灣「即時」，大陸「實時」 |
| 魯棒性 | 穩健性（建議；依領域） | 黃敬群筆記指出 robustness 應依領域翻譯，未給單一譯名；「穩健」為建議（無官方出處） |
| 激光雷達 | 光達 | 樂詞網作光達／雷射雷達；「激光」為大陸用語（非樂詞網條目，依常識判斷） |
| 協方差 | 共變異數 | 樂詞網電機／測量學雖收，但數學名詞、統計學名詞用「共變異數」 |
| 最小二乘 | 最小平方法 | 樂詞網電機工程作最小平方法；機械、土木亦收「最小二乘法」 |
| 噪聲 | 雜訊 | 樂詞網兩岸電力學名詞列「噪聲」；採「雜訊」 |
| 視頻 | 視訊、影片 | 黃敬群筆記 |

## 避免（本課程定案不用）

`scripts/check-lecture.mjs` 會在中文頁和圖上抓兩個「避免」表第一欄的詞；帶括號限定的（如「數據（指 data）」）要看上下文，留給審查。

| 避免 | 改用 | 依據 |
|---|---|---|
| 賈可比、亞可比、雅可比 | Jacobian 矩陣 | 12-26 使用者定案 |
| 慣性量測單元 | 慣性測量單元 | 12-26 使用者定案 |
| 新息 | 殘差 | 12-26 使用者定案，innovation 不用 |
| 線性化點 | 工作點 | 樂詞網 operating point |
| 拉斜 | 剪切 | 樂詞網 shear |
| 點團 | 這團點 | 第 9 講中文審查：自造詞 |
| 常態分布（方法名「常態分布變換」除外） | 高斯分布 | 原文寫 Gaussian |

## 黃敬群筆記（reference）

- [資訊科技詞彙翻譯 (it-vocabulary)](https://hackmd.io/@sysprog/it-vocabulary)：讀取成功。內容為「臺灣／香港澳門／大陸」用語對照表，涵蓋 video、cache、program、process、optimization、iterate、real-time、function、row／column、operator、hash、data、information、message、signal 等，僅少數與本課程重疊（迭代、最佳化、資訊、訊號、行／列）。其中 iterate 與 optimization 兩節明確引用或呼應樂詞網，與樂詞網無衝突。
- row／column（線性代數）：筆記列為臺灣「列」＝row、「行」＝column（香港／大陸相反）；本課程矩陣用語遵循此。
- [blog.linux.org.tw/~jserv](https://blog.linux.org.tw/~jserv/)：讀取成功（HTTP 200），首頁無與本課程詞彙相關的條目。
- [hackmd.io/@sysprog](https://hackmd.io/@sysprog)：首頁讀取成功，但條目清單由 JavaScript 載入，無法列出其他筆記，因此未找到更多相關筆記；其餘 sysprog 筆記**未讀**。

## 樂詞網使用方式

- 條目頁：`https://terms.naer.edu.tw/detail/<id>/`；每列「出處」即為此格式。
- 搜尋頁要先拿 session cookie：先 `curl -c jar -b jar -L https://terms.naer.edu.tw/`，再查 `https://terms.naer.edu.tw/search/?query_term=<詞>&query_field=title&filter_bool=and&match_type=phrase`；不帶 cookie 的條目頁會轉回首頁。
- 本表資料取自 2026-12-26 以腳本批次查詢搜尋結果（每詞前 3 頁，已去重），再由人工挑選；樂詞網另有「兩岸對照名詞」等類別，含大陸用語，只做為對照，不採用。
