# 3DGS 論文用語

出處：Kerbl、Kopanas、Leimkühler、Drettakis，[3D Gaussian Splatting for Real-Time Radiance Field Rendering](https://arxiv.org/html/2308.04079v1)（arXiv HTML v1，ACM TOG 42(4)；arXiv 只有 v1，`/html/2308.04079v2` 回 "No document"；2026-12-26 讀，正文、附錄 A–D、表 1–9 全讀）。圖裡的文字是圖片，HTML 讀不到；Fig. 2 另外下載圖檔 `overview_01.png` 看過方塊名，Fig. 3–12 的圖內標籤沒看。

| 概念 | 論文用詞 | 出處 |
|---|---|---|
| 新視角合成 | novel-view synthesis（摘要、正文多有連字號；Keywords 寫 novel view synthesis；§5 一次寫 free-view synthesis） | 摘要「Radiance Field methods have recently revolutionized novel-view synthesis of scenes captured with multiple photos or videos」 |
| 輻射場 | radiance field(s)；論文把自己的 3D 高斯也算成一種輻射場表示 | 貢獻 1「a high-quality, unstructured representation of radiance fields」 |
| NeRF | Neural Radiance Field (NeRF)；「continuous scene representations」、「Multi-Layer Perceptron (MLP) using volumetric ray-marching」 | §1「recent Neural Radiance Field (NeRF) methods build on continuous scene representations」 |
| NeRF 的問題 | 隨機取樣又慢又有雜訊；大 MLP 拖慢速度 | §1「the stochastic sampling required for rendering is costly and can result in noise」；§2.2「used a large Multi-Layer Perceptron negatively affecting speed」 |
| 品質最好的前作 | Mip-NeRF360，稱 SOTA | §1「Mip-NeRF360 (Barron et al., 2022), which requires up to 48 hours of training time」 |
| 快速前作 | 「the most efficient radiance field solutions」：voxel grid（Plenoxels）、hash grid（InstantNGP）、points（Point-NeRF） | §1「The fast – but lower-quality – radiance field methods can achieve interactive rendering times depending on the scene (10-15 frames per second)」 |
| 快速前作的問題 | 空區域、結構化格子、取樣數 | §2.2「can still struggle to represent empty space effectively」、「image quality is limited in large part by the choice of the structured grids」、「rendering speed is hindered by the need to query many samples」 |
| 點雲式前作的問題 | 依賴 MVS、over-/under-reconstruction、CNN 閃爍 | §2.3「they still depend on MVS for the initial geometry, and as such inherit its artifacts」；§2.2「the use of CNNs for final rendering frequently results in temporal flickering」 |
| SfM | Structure-from-Motion (SfM)；§1 引 Snavely et al. 2006，§3 引 Schönberger and Frahm 2016 | §1「cameras calibrated with Structure-from-Motion (SfM)」 |
| SfM 點 | sparse point cloud、SfM points、「a sparse set of (SfM) points without normals」 | §1「the sparse point cloud produced for free as part of the SfM process」；§3「produces a sparse point cloud as a side-effect」 |
| COLMAP | 原文沒有 COLMAP 這個詞；只引〈Structure-from-Motion Revisited〉（Schönberger and Frahm 2016） | §3 |
| 相機 | cameras calibrated by SfM、camera calibration；Alg. 1「Camera V」；Alg. 2「V: view configuration of current camera」；原文沒寫內參、針孔模型，也沒說相機參數要不要優化 | 摘要「starting from sparse points produced during camera calibration」 |
| 3D 高斯 | 3D Gaussians、anisotropic 3D Gaussians、primitive | §4「We choose 3D Gaussians, which are differentiable and can be easily projected to 2D splats」 |
| 中心 | position (mean)、μ；§5 寫 positions p；Alg. 1 寫 M | §3「defined by a position (mean), covariance matrix and opacity α」 |
| 共變異數 | full 3D covariance matrix Σ defined in world space；Eq. 4 G(x) = e^{−½ xᵀ Σ⁻¹ x}（式中沒有減 μ） | §4「Our Gaussians are defined by a full 3D covariance matrix Σ defined in world space」 |
| 縮放與旋轉 | scaling matrix S、rotation matrix R，Σ = RSSᵀRᵀ（Eq. 6）；存成「a 3D vector s for scaling and a quaternion q to represent rotation」 | §4「making sure to normalize q to obtain a valid unit quaternion」 |
| 為何拆成 s、q | 半正定與梯度下降 | §4「covariance matrices have physical meaning only when they are positive semi-definite」、「we use gradient descent that cannot be easily constrained to produce such valid matrices」 |
| 橢球 | ellipsoid（類比） | §4「analogous to describing the configuration of an ellipsoid」 |
| 不透明度 | opacity α；sigmoid；scale 用 exponential | §5.1「a sigmoid activation function for α to constrain it in the [0−1) range and obtain smooth gradients, and an exponential activation function for the scale」 |
| 顏色 | spherical harmonics (SH)、SH coefficients；「the directional appearance component (color)」 | §3「represented via spherical harmonics (SH), following standard practice」 |
| SH 階數 | 用 band、zero-order component；原文沒寫係數個數，也沒寫「degree 3」 | §7.1「introduce one band of the SH after every 1000 iterations until all 4 bands of SH are represented」 |
| 投影 | Σ′ = J W Σ Wᵀ Jᵀ（Eq. 5），取自 Zwicker et al. 2001a（參考文獻題目是 EWA volume splatting，正文沒寫 EWA）；W：viewing transformation；J：Jacobian | §4「J is the Jacobian of the affine approximation of the projective transformation」；「we obtain a 2 × 2 variance matrix」 |
| splat | 指投影到 2D 的高斯；§3 一次寫 volumetric splats | §4「easily projected to 2D splats」；§3「highly anisotropic volumetric splats」 |
| splatting | anisotropic splatting；點雲繪圖的老技術 | §2.3「“splatting” point primitives with an extent larger than a pixel」 |
| 光柵化器 | tile-based rasterizer；§6 標題 Fast Differentiable Rasterizer for Gaussians | §3「The key to the efficiency of our method is our tile-based rasterizer」 |
| tile | 16 × 16 tiles；附錄 C 寫 pixel tiles (or bins) | §6「splitting the screen into 16 × 16 tiles」 |
| 剔除 | 99% 信賴區間、guard band | §6「we only keep Gaussians with a 99% confidence interval intersecting the view frustum」；「a guard band to trivially reject Gaussians at extreme positions」 |
| 排序 | key = view space depth + tile ID；GPU Radix sort（NVIDIA CUB） | §6「a single fast GPU Radix sort」；附錄 C「up to 64 bits where the lower 32 bits encode its projected depth and the higher bits encode the index of the overlapped tile」 |
| 排序是近似 | 整張圖排一次，不逐像素排 | §6「there is no additional per-pixel ordering of points … our α-blending can be approximate in some configurations」 |
| α-blending | Eq. 3 C = Σ cᵢ αᵢ ∏ⱼ₌₁^{i−1}(1−αⱼ)；Eq. 1 的 σ density、T transmittance、c color、δ intervals | §2.3「αᵢ is given by evaluating a 2D Gaussian with covariance Σ multiplied with a learned per-point opacity」 |
| 提早停止 | saturation of α | §6「When we reach a target saturation of α in a pixel, the corresponding thread stops」；附錄 C：α < 1/255 跳過、α 上限 0.99、累積到 0.9999 前停 |
| 可微 | differentiable；梯度手推；backward 由後往前走 | §6「Our rasterization pipeline is fully differentiable」；§4「we derive the gradients for all parameters explicitly」 |
| 損失 | L = (1−λ)L₁ + λ L_D-SSIM（Eq. 7） | §5.1「We use λ = 0.2 in all our tests」 |
| 優化器 | 正文寫 SGD 類，Alg. 1 寫 Adam；學習率只說指數衰減、只用在位置，沒給數值 | §5.1「We use Stochastic Gradient Descent techniques」、「a standard exponential decay scheduling technique similar to Plenoxels …, but for positions only」；Alg. 1「Adam(∇L)」 |
| 初始共變異數 | 等向，半徑取最近三點平均距離 | §5.1「an isotropic Gaussian with axes equal to the mean of the distance to the closest three points」 |
| 密度控制 | §5 標題 Adaptive Density Control；§5.2 標題 Adaptive Control of Gaussians；density 不是 NeRF 的 σ | 註 1「Density of Gaussians should not be confused of course with density σ in the NeRF literature」 |
| 觸發條件 | view-space positional gradients，τ_pos（Alg. 1 寫 τ_p） | §5.2「densify Gaussians with an average magnitude of view-space position gradients above a threshold τ_pos, which we set to 0.0002」 |
| 欠重建 → clone | under-reconstruction（有引號） | §5.2「clone the Gaussians, by simply creating a copy of the same size, and moving it in the direction of the positional gradient」 |
| 過重建 → split | over-reconstruction；大小門檻 Alg. 1 寫 ‖S‖ > τ_S，沒給數值 | §5.2「We replace such Gaussians by two new ones, and divide their scale by a factor of φ = 1.6 which we determined experimentally」；位置「using the original 3D Gaussian as a PDF for sampling」 |
| 頻率 | 每 100 次；warm-up 之後才開始 | §5.2「After optimization warm-up (see Sec. 7.1), we densify every 100 iterations」 |
| 移除 | 透明的、太大的；ε_α 與「太大」都沒給數值 | §5.2「remove any Gaussians that are essentially transparent, i.e., with α less than a threshold ε_α」；「remove Gaussians that are very large in worldspace and those that have a big footprint in viewspace」 |
| opacity 重設 | 每 3000 次設成接近 0；為了壓 floaters 造成的增生 | §5.2「set the α value close to zero every N = 3000 iterations」 |
| warm-up | 低解析度起步 | §7.1「we start the optimization using 4 times smaller image resolution and we upsample twice after 250 and 500 iterations」 |
| 迭代數 | Ours-7K、Ours-30K | Fig. 6「7K iterations (∼5min for this scene) … At 30K iterations (∼35min)」 |
| 高斯數量 | 真實場景 1–5 百萬；合成場景 100K 隨機 → 6–10K → 200–500K | §1「1-5 million Gaussians for all scenes tested」 |
| 資料集 | 13 個真實場景：Mip-NeRF360 全部 9 個、Tanks&Temples 2 個（Truck、Train）、Deep Blending 2 個（Playroom、DrJohnson）；另有 synthetic Blender | §7.2「taking every 8th photo for test」 |
| 結果 Ours-30K | SSIM/PSNR/LPIPS、訓練、FPS、Mem：M360 0.815/27.21/0.214、41m33s、134、734MB；T&T 0.841/23.14/0.183、26m54s、154、411MB；DB 0.903/29.41/0.243、36m2s、137、676MB | Table 1 |
| 結果 Ours-7K | M360 0.770/25.60/0.279、6m25s、160、523MB；T&T 0.767/21.20/0.280、6m55s、197、270MB；DB 0.875/27.78/0.317、4m35s、172、386MB | Table 1 |
| 結果 Mip-NeRF360 | M360 0.792†/27.69†/0.237†（†抄原論文）、48h、0.06、8.6MB；T&T 0.759/22.22/0.257、48h、0.14；DB 0.901/29.40/0.245、48h、0.09 | Table 1；§7.2「their rendering time is 10s/frame」 |
| 結果 InstantNGP | INGP-Base：M360 0.671/25.30/0.371、5m37s、11.7、13MB；T&T 0.723/21.72/0.330、5m26s、17.1；DB 0.797/23.62/0.423、6m31s、3.26。INGP-Big：M360 0.699/25.59/0.331、7m30s、9.43、48MB；T&T 0.745/21.92/0.305、6m59s、14.4；DB 0.817/24.96/0.390、8m、2.79 | Table 1；Base 跑 35K iterations |
| 結果 Plenoxels | M360 0.626/23.08/0.463、25m49s、6.79、2.1GB；T&T 0.719/21.08/0.379、25m5s、13.0、2.3GB；DB 0.795/23.06/0.510、27m49s、11.2、2.7GB | Table 1 |
| Mem 欄的意思 | 存參數的大小，不是訓練用的顯存 | §7.2「memory used to store optimized parameters」 |
| GPU | A6000；Mip-NeRF360 例外 | §7.2「All results are reported running on an A6000 GPU, except for the Mip-NeRF360 method」；註 2「a 4-GPU A100 node for 12 hours, equivalent to 48 hours on a single GPU」 |
| 實作 | Python + PyTorch，只有光柵化是 CUDA；viewer 用 SIBR | §8「The majority (∼80%) of our training time is spent in Python code」 |
| 限制 | 沒看清楚的區域、拉長或 splotchy 高斯、popping、沒有正則化、大場景要降位置學習率、記憶體 | §7.4「peak GPU memory consumption can exceed 20 GB in our unoptimized prototype」、「popping artifacts when our optimization creates large Gaussians」 |

## 難題與貢獻

- 原文沒有替難題命名；以下是摘要與引言的原句，「品質要慢、快就犧牲品質、沒有即時」是依內容歸納的：
  - 摘要「achieving high visual quality still requires neural networks that are costly to train and render, while recent faster methods inevitably trade off speed for quality」；
  - 摘要「For unbounded and complete scenes (rather than isolated objects) and 1080p resolution rendering, no current method can achieve real-time display rates」；
  - §1「While the continuous nature of these methods helps optimization, the stochastic sampling required for rendering is costly and can result in noise」；
  - §1 快速方法「struggle to achieve the visual quality obtained by the current SOTA NeRF methods」，且「fall short of real-time rendering at high resolution」。
- 論文的定位句：§1「We introduce a new approach that combines the best of both worlds」（連續表示好優化、顯式點好光柵化）。
- 貢獻（原文清單）：
  1. 「The introduction of anisotropic 3D Gaussians as a high-quality, unstructured representation of radiance fields.」
  2. 「An optimization method of 3D Gaussian properties, interleaved with adaptive density control that creates high-quality representations for captured scenes.」
  3. 「A fast, differentiable rendering approach for the GPU, which is visibility-aware, allows anisotropic splatting and fast backpropagation to achieve high-quality novel view synthesis.」

## 架構圖

- 圖說（Fig. 2）：「Optimization starts with the sparse SfM point cloud and creates a set of 3D Gaussians. We then optimize and adaptively control the density of this set of Gaussians. During optimization we use our fast tile-based renderer, allowing competitive training times compared to SOTA fast radiance field methods. Once trained, our renderer allows real-time navigation for a wide variety of scenes.」
- 正文提到它的只有 §3 最後一句「The overview of our method is illustrated in Fig. 2.」
- 方塊名在 HTML 讀不到；下載圖檔看得到：SfM Points → Initialization → 3D Gaussians → Projection（另有 Camera 方塊接進 Projection）→ Differentiable Tile Rasterizer → Image；另一個方塊 Adaptive Density Control 接回 3D Gaussians。
- 圖例分兩種箭頭：Operation Flow（黑）與 Gradient Flow（藍）。藍箭頭由 Image 回到 Rasterizer，再分到 Projection（回到 3D Gaussians）與 Adaptive Density Control。圖上沒有 Loss 方塊，也沒有畫 SH。

## 要寫進講義的說法

- 「即時」有定義：摘要「high-quality real-time (≥ 30 fps) novel-view synthesis at 1080p resolution」。但表 1 的 FPS 是各資料集原生解析度，原文沒說是 1080p：§7.2「Note that image resolutions also vary over datasets」、「we kept the native input resolution for all renders」。FPS 用 SIBR viewer 量：§7.1「We used this implementation to measure our achieved frame rates」。
- 論文確實把東西叫 splat，但指的是投影到 2D 的高斯（§4「projected to 2D splats」）；3D 的本體一律叫 3D Gaussians，只有 §3 一次寫「volumetric splats」。
- 「3DGS」這個縮寫原文沒有。
- SfM 是不是 COLMAP：原文沒有；只引 Schönberger and Frahm 2016。
- 要學的參數：位置、不透明度、共變異數（以 s、q 存）、SH 係數。§1「3D position, opacity α, anisotropic covariance, and spherical harmonic (SH) coefficients」。Alg. 1 只更新 M、S、C、A；原文沒明說相機參數固定，只能從 Alg. 1 推。
- 固定的超參數（原文有數值）：λ = 0.2、τ_pos = 0.0002、φ = 1.6、每 100 次 densify、每 3000 次重設 α、warm-up 4 倍小解析度與 250／500 次上採樣、每 1000 次加一個 SH band、16 × 16 tile、99% 信賴區間、附錄 C 的 1/255、0.99、0.9999。§7.2「We use the same hyperparameter configuration for all experiments」。
- 原文沒有數值的：學習率、ε_α、split 的大小門檻 τ_S、「太大」的移除門檻、opacity 重設到多少（只說「close to zero」）、densify 何時停止（原文沒有）、densify 從第幾次開始（只說「After optimization warm-up」）、SH 係數個數。
- 取自前作的公式：Eq. 1–3 的成像模型（NeRF 與點雲式 α-blending，§2.3「share essentially the same image formation model」）；Eq. 5 的投影（Zwicker et al. 2001a）；用 SH 表示顏色（§3「following standard practice」，引 Plenoxels、InstantNGP）；tile 與排序的想法來自 Pulsar（§2.3「inspired our tile-based and sorting renderer」）；指數衰減學習率類似 Plenoxels。L₁ + D-SSIM 原文沒有引用來源。
- 拆成 s、q 的理由是梯度下降保不住半正定（§4，見上表），不是為了省參數。
- 排序是整張圖一次，不逐像素，所以 α-blending 是近似：§6「these approximations become negligible as splats approach the size of individual pixels」。
- 不限制收到梯度的 splat 數：§7.3 照 Pulsar 只給前 10 個，「For the Truck scene, quality degraded by 11dB in PSNR」。
- 消融（Table 3，30K 平均 PSNR）：Full 26.05、No-Clone 25.91、No-SH 25.35、Isotropic 25.23、No-Split 23.90、Random Init 20.42、Limited-BW 19.19。
- 隨機初始化在合成場景可行：§1「for the NeRF-synthetic dataset, our method achieves high quality even with random initialization」；真實場景主要壞在背景（§7.3）。
- 訓練時間：§7.2「their average training time was 48 hours, compared to our 35-45min」；「We achieve comparable quality to InstantNGP and Plenoxels after 5-10m of training」。
- Mem 欄是存檔大小；訓練時「peak GPU memory consumption can exceed 20 GB」（§7.4），算圖另需「an additional 30–500 MB for the rasterizer」。論文自認記憶體「significantly higher than NeRF-based solutions」。
- SH 逐步加 band 的理由：§7.1「completely incorrect values for the zero-order component of the SH (i.e., the base or diffuse color) can be produced」，發生在缺角度的拍法（inside-out）。
- 「不需要神經網路」：§2.2「achieve faster rendering speed and better quality without neural components」。
- 原文排版上的小錯，講義抄公式時別照抄：Eq. 4 寫 G(x) = e^{−½ xᵀΣ⁻¹x}，沒有減 μ；Eq. 2 下方 Tᵢ = ∏(1−αᵢ) 的下標應為 j；§7.2 一處把 Mip-NeRF360 引成 Barron et al., 2021。
- popping 的原因論文自己說了兩個：guard band 的粗略剔除，以及「our simple visibility algorithm, which can lead to Gaussians suddenly switching depth/blending order」（§7.4）。
