# 3D Gaussian Splatting §1 Introduction 與 §2 Related Work 整理

來源：Kerbl, Kopanas, Leimkühler, Drettakis, "3D Gaussian Splatting for Real-Time Radiance Field Rendering", SIGGRAPH 2023 / ACM TOG 42(4)。
讀取版本：<https://arxiv.org/html/2308.04079v1>（HTML 全文，直接取自論文本身；未使用二手摘要）。
引文一律為論文原文逐字；章節以論文編號標示。

**無法讀取（unread）**：Fig. 1 與 Fig. 2 的圖內文字與影像（只讀到 caption）；HTML 轉出的數學式靠 LaTeX alttext，Eq. 1–3 已核對（見第 3 節第 2 點）。§2 沒有圖。

---

## 1. §1 與 §2 的結構

### §1 Introduction（無子標題；共 5 段 + 貢獻清單 + 結尾段）

| # | 段落開頭 | 這段在主張什麼 |
|---|---|---|
| P1 | "Meshes and points are the most common 3D scene representations…" | 明確表示法（mesh/點）適合 GPU 光柵化；NeRF 與最有效率的 radiance field 方法都建立在連續表示上，連續性利於最佳化，但隨機取樣昂貴且有雜訊；於是提出「兩者之長」的新做法。 |
| P2 | "Our goal is to allow real-time rendering for scenes captured with multiple photos…" | 設定目標，並指出現況：快速方法畫質不及 Mip-NeRF360，Mip-NeRF360 要訓練到 48 小時；快但較差的方法只到互動速度（10–15 fps），達不到高解析度即時。 |
| P3 | "Our solution builds on three main components." | 組件一：以 SfM 稀疏點初始化 3D Gaussians，不需要 MVS；Gaussian 可微、可體積表示，又能投影到 2D 用標準 α-blending 光柵化，影像形成模型與 NeRF 等價。 |
| P4 | "The second component of our method is optimization…" | 組件二：最佳化 3D 位置、opacity、各向異性 covariance、SH 係數，並交錯做密度控制（增減 Gaussians），得到緊湊、無結構、精確的表示（1–5 百萬個）。 |
| P5 | "The third and final element of our method is our real-time rendering solution…" | 組件三：GPU 排序 + tile-based 光柵化（受 Pulsar 啟發），但可做尊重可見度順序的各向異性 splatting，並能追蹤任意多個排序後 splat 做快速且正確的 backward。 |
| 貢獻 | "To summarize, we provide the following contributions:" | 三點貢獻（原文見 §4）。 |
| 結尾 | "Our results on previously published datasets show…" | 結果總括：畫質等於或優於最佳隱式方法、訓練速度與畫質近於最快方法，且「first real-time rendering with high quality」。 |


### §2 Related Work

開頭導言（無標題）："We first briefly overview traditional reconstruction, then discuss point-based rendering and radiance field work, discussing their similarity; radiance fields are a vast area, so we focus only on directly related work. For complete coverage of the field, please see the excellent recent surveys (Tewari et al., 2022; Xie et al., 2022)."
→ 說明閱讀順序，且 radiance field 只談直接相關者。

**§2.1 Traditional Scene Reconstruction and Rendering**（1 段）
- 論點：從 light field → SfM → MVS 的 view synthesis，皆是把輸入影像重投影並混合；缺點是補不回未重建區域與「over-reconstruction」；neural rendering 已大幅減輕這些問題。

**§2.2 Neural Rendering and Radiance Fields**（4 段）
- P1："Deep learning techniques were adopted early…"：早期深度學習 view synthesis 依賴 MVS 幾何，且 CNN 最終渲染造成時間閃爍。
- P2："Volumetric representations for novel-view synthesis were initiated by Soft3D…"：體積表示 + ray-marching，取樣數量大成本高；NeRF 加 importance sampling 與 positional encoding，但大 MLP 拖慢速度；目前畫質 SOTA 為 Mip-NeRF360，但訓練與渲染仍極慢，本文能追平甚至超越。
- P3："The most recent methods have focused on faster training and/or rendering…"：快速方法靠三種設計：空間資料結構存特徵、不同編碼、MLP 容量，並列出一長串引用。
- P4："Most notable of these methods are InstantNGP … and Plenoxels…"：點名兩者並說明弱點，最後一句說明本文差異。

**§2.3 Point-Based Rendering and Radiance Fields**（8 段）
- P1："Point-based methods efficiently render disconnected and unstructured geometry samples…"：基本點渲染的缺陷（洞、aliasing、不連續）與經典 splatting 的解法。
- P2："There has been recent interest in differentiable point-based rendering techniques…"：可微點渲染加神經特徵 + CNN，快但仍依賴 MVS。
- P3："Point-based α-blending and NeRF-style volumetric rendering share essentially the same image formation model."：導出 Eq. 1、2、3，證明兩者影像形成模型相同。
- P4："From Eq. 2 and Eq. 3, we can clearly see that the image formation model is the same. However, the rendering algorithm is very different."：渲染演算法才是差異所在；點是離散、無結構、足夠靈活。
- P5："Pulsar … achieves fast sphere rasterization…"：從 Pulsar 借了什麼、與其不同在哪；ADOP 的速度為動機。
- P6："While focusing on specular effects, the diffuse point-based rendering track of Neural Point Catacaustics…"：Neural Point Catacaustics、Zhang et al. 2022 的限制，及本文做法。
- P7："A recent approach (Xu et al., 2022)…"：Point-NeRF 式做法用 ray-marching，無法即時。
- P8："In the domain of human performance capture, 3D Gaussians have been used…"：先前 3D Gaussian 的使用只針對單一孤立物體；本文處理完整複雜場景。


---

## 2. 各族先前方法

### 2.1 傳統重建與渲染（light field、SfM、MVS、image-based rendering）

- **做法（§2.1）**："The first novel-view synthesis approaches were based on light fields, first densely sampled (Gortler et al., 1996; Levoy and Hanrahan, 1996) then allowing unstructured capture (Buehler et al., 2001). The advent of Structure-from-Motion (SfM) (Snavely et al., 2006) enabled an entire new domain where a collection of photos could be used to synthesize novel views. SfM estimates a sparse point cloud during camera calibration, that was initially used for simple visualization of 3D space. Subsequent multi-view stereo (MVS) produced impressive full 3D reconstruction algorithms over the years (Goesele et al., 2007), enabling the development of several view synthesis algorithms (Eisemann et al., 2008; Chaurasia et al., 2013; Hedman et al., 2018; Kopanas et al., 2021)."
- **共同機制（§2.1）**："All these methods re-project and blend the input images into the novel view camera, and use the geometry to guide this re-projection."
- **弱點（§2.1）**："These methods produced excellent results in many cases, but typically cannot completely recover from unreconstructed regions, or from “over-reconstruction”, when MVS generates inexistent geometry."
- **被 neural rendering 取代（§2.1）**："Recent neural rendering algorithms (Tewari et al., 2022) vastly reduce such artifacts and avoid the overwhelming cost of storing all input images on the GPU, outperforming these methods on most fronts."
- **引用**：Gortler et al., 1996；Levoy and Hanrahan, 1996；Buehler et al., 2001；Snavely et al., 2006；Goesele et al., 2007；Eisemann et al., 2008；Chaurasia et al., 2013；Hedman et al., 2018；Kopanas et al., 2021。
- **3DGS 承接或不同**：承接 SfM 的輸入與稀疏點——§1 P3："We start with the same input as previous NeRF-like methods, i.e., cameras calibrated with Structure-from-Motion (SfM) (Snavely et al., 2006) and initialize the set of 3D Gaussians with the sparse point cloud produced for free as part of the SfM process."；不同——不需要 MVS，見下方點渲染一節 §1 P3 的引文。
- 注意：論文在 §2.1 沒有使用 "image-based rendering" 這個詞（見第 5 節）。

### 2.2a 早期神經渲染（CNN、MVS 幾何）

- **做法（§2.2 P1）**："Deep learning techniques were adopted early for novel-view synthesis (Zhou et al., 2016; Flynn et al., 2016); CNNs were used to estimate blending weights (Hedman et al., 2018), or for texture-space solutions (Thies et al., 2019; Riegler and Koltun, 2020)."
- **弱點（§2.2 P1）**："The use of MVS-based geometry is a major drawback of most of these methods; in addition, the use of CNNs for final rendering frequently results in temporal flickering."
- **引用**：Zhou et al., 2016；Flynn et al., 2016；Hedman et al., 2018；Thies et al., 2019；Riegler and Koltun, 2020。
- **3DGS 差異**：不用 MVS（§1 P3）、不用 CNN 渲染（§2.3 P5："previous methods mentioned above also use CNNs for rendering, which results in temporal instability."）。

### 2.2b 體積表示與 NeRF、Mip-NeRF360

- **做法（§2.2 P2）**："Volumetric representations for novel-view synthesis were initiated by Soft3D (Penner and Zhang, 2017); deep-learning techniques coupled with volumetric ray-marching were subsequently proposed (Sitzmann et al., 2019; Henzler et al., 2019) building on a continuous differentiable density field to represent geometry."
- **NeRF（§2.2 P2）**："Neural Radiance Fields (NeRFs) (Mildenhall et al., 2020) introduced importance sampling and positional encoding to improve quality, but used a large Multi-Layer Perceptron negatively affecting speed."
- **弱點（§2.2 P2）**："Rendering using volumetric ray-marching has a significant cost due to the large number of samples required to query the volume."
- **後續與 SOTA（§2.2 P2）**："The success of NeRF has resulted in an explosion of follow-up methods that address quality and speed, often by introducing regularization strategies; the current state-of-the-art in image quality for novel-view synthesis is Mip-NeRF360 (Barron et al., 2022). While the rendering quality is outstanding, training and rendering times remain extremely high; we are able to equal or in some cases surpass this quality while providing fast training and real-time rendering."
- **§1 的說法**："In contrast, recent Neural Radiance Field (NeRF) methods build on continuous scene representations, typically optimizing a Multi-Layer Perceptron (MLP) using volumetric ray-marching for novel-view synthesis of captured scenes."（§1 P1）；"Mip-NeRF360 (Barron et al., 2022), which requires up to 48 hours of training time."（§1 P2）
- **引用**：Penner and Zhang, 2017；Sitzmann et al., 2019；Henzler et al., 2019；Mildenhall et al., 2020；Barron et al., 2022。
- **3DGS 承接/差異**：承接可微體積表示與 NeRF 輸入——§1 P3："they are a differentiable volumetric representation, but they can also be rasterized very efficiently by projecting them to 2D, and applying standard α-blending, using an equivalent image formation model as NeRF."；以及 §1 P1："While the continuous nature of these methods helps optimization, the stochastic sampling required for rendering is costly and can result in noise."

### 2.2c 快速／格點方法（Plenoxels、InstantNGP 等）

- **做法（§2.2 P3）**："The most recent methods have focused on faster training and/or rendering mostly by exploiting three design choices: the use of spatial data structures to store (neural) features that are subsequently interpolated during volumetric ray-marching, different encodings, and MLP capacity."
  - 空間離散化引用：Takikawa et al., 2021；Fridovich-Keil and Yu et al., 2022；Yu et al., 2021；Hedman et al., 2021；Chen et al., 2022a；Garbin et al., 2021；Reiser et al., 2021；Chen et al., 2022b；Wu et al., 2022。codebooks：Takikawa et al., 2022。hash 編碼：Müller et al., 2022；"allowing the use of a smaller MLP or foregoing neural networks completely (Fridovich-Keil and Yu et al., 2022; Sun et al., 2022)."
- **兩個代表（§2.2 P4）**："Most notable of these methods are InstantNGP (Müller et al., 2022) which uses a hash grid and an occupancy grid to accelerate computation and a smaller MLP to represent density and appearance; and Plenoxels (Fridovich-Keil and Yu et al., 2022) that use a sparse voxel grid to interpolate a continuous density field, and are able to forgo neural networks altogether. Both rely on Spherical Harmonics: the former to represent directional effects directly, the latter to encode its inputs to the color network."
- **弱點（§2.2 P4）**："While both provide outstanding results, these methods can still struggle to represent empty space effectively, depending in part on the scene/capture type. In addition, image quality is limited in large part by the choice of the structured grids used for acceleration, and rendering speed is hindered by the need to query many samples for a given ray-marching step."
- **§1 的描述**："Recent methods achieve fast training (Fridovich-Keil and Yu et al., 2022; Müller et al., 2022), but struggle to achieve the visual quality obtained by the current SOTA NeRF methods, i.e., Mip-NeRF360 (Barron et al., 2022), which requires up to 48 hours of training time. The fast – but lower-quality – radiance field methods can achieve interactive rendering times depending on the scene (10-15 frames per second), but fall short of real-time rendering at high resolution."（§1 P2）；"the most efficient radiance field solutions to date build on continuous representations by interpolating values stored in, e.g., voxel (Fridovich-Keil and Yu et al., 2022) or hash (Müller et al., 2022) grids or points (Xu et al., 2022)."（§1 P1）
- **3DGS 差異（§2.2 P4）**："The unstructured, explicit GPU-friendly 3D Gaussians we use achieve faster rendering speed and better quality without neural components."
- 引用格式注意：論文印的是 "Fridovich-Keil and Yu et al., 2022"（Plenoxels）。

### 2.3a 傳統點渲染與 splatting

- **做法（§2.3 P1）**："Point-based methods efficiently render disconnected and unstructured geometry samples (i.e., point clouds) (Gross and Pfister, 2011). In its simplest form, point sample rendering (Grossman and Dally, 1998) rasterizes an unstructured set of points with a fixed size, for which it may exploit natively supported point types of graphics APIs (Sainz and Pajarola, 2004) or parallel software rasterization on the GPU (Schütz et al., 2022; Laine and Karras, 2011)."
- **弱點（§2.3 P1）**："While true to the underlying data, point sample rendering suffers from holes, causes aliasing, and is strictly discontinuous."
- **解法（§2.3 P1）**："Seminal work on high-quality point-based rendering addresses these issues by “splatting” point primitives with an extent larger than a pixel, e.g., circular or elliptic discs, ellipsoids, or surfels (Zwicker et al., 2001b; Botsch et al., 2005; Ren et al., 2002; Pfister et al., 2000)."
- **引用**：Gross and Pfister, 2011；Grossman and Dally, 1998；Sainz and Pajarola, 2004；Schütz et al., 2022；Laine and Karras, 2011；Zwicker et al., 2001b；Botsch et al., 2005；Ren et al., 2002；Pfister et al., 2000。
- **3DGS 承接**：論文沒有在這段明講承接，只在 §1 P1 說 "Meshes and points are the most common 3D scene representations because they are explicit and are a good fit for fast GPU/CUDA-based rasterization."

### 2.3b 可微 / 神經點渲染（Pulsar、ADOP、Kopanas 等）

- **做法（§2.3 P2）**："There has been recent interest in differentiable point-based rendering techniques (Yifan et al., 2019; Wiles et al., 2020). Points have been augmented with neural features and rendered using a CNN (Rückert et al., 2022; Aliev et al., 2020) resulting in fast or even real-time view synthesis;"
- **弱點（§2.3 P2）**："however they still depend on MVS for the initial geometry, and as such inherit its artifacts, most notably over- or under-reconstruction in hard cases such as featureless/shiny areas or thin structures."
- **Pulsar（§2.3 P5）**："Pulsar (Lassner and Zollhofer, 2021) achieves fast sphere rasterization which inspired our tile-based and sorting renderer. However, given the analysis above, we want to maintain (approximate) conventional α-blending on sorted splats to have the advantages of volumetric representations: Our rasterization respects visibility order in contrast to their order-independent method. In addition, we backpropagate gradients on all splats in a pixel and rasterize anisotropic splats. These elements all contribute to the high visual quality of our results (see Sec. 7.3). In addition, previous methods mentioned above also use CNNs for rendering, which results in temporal instability. Nonetheless, the rendering speed of Pulsar (Lassner and Zollhofer, 2021) and ADOP (Rückert et al., 2022) served as motivation to develop our fast rendering solution."
- **Neural Point Catacaustics（§2.3 P6）**："While focusing on specular effects, the diffuse point-based rendering track of Neural Point Catacaustics (Kopanas et al., 2022) overcomes this temporal instability by using an MLP, but still required MVS geometry as input."
- **Zhang et al. 2022（§2.3 P6）**："The most recent method (Zhang et al., 2022) in this category does not require MVS, and also uses SH for directions; however, it can only handle scenes of one object and needs masks for initialization. While fast for small resolutions and low point counts, it is unclear how it can scale to scenes of typical datasets (Knapitsch et al., 2017; Hedman et al., 2018; Barron et al., 2022)."
- **3DGS 差異（§2.3 P6）**："We use 3D Gaussians for a more flexible scene representation, avoiding the need for MVS geometry and achieving real-time rendering thanks to our tile-based rendering algorithm for the projected Gaussians."
- **§1 對照**："In contrast to most point-based solutions that require Multi-View Stereo (MVS) data (Aliev et al., 2020; Kopanas et al., 2021; Rückert et al., 2022), we achieve high-quality results with only SfM points as input."（§1 P3）；"The third and final element of our method is our real-time rendering solution that uses fast GPU sorting algorithms and is inspired by tile-based rasterization, following recent work (Lassner and Zollhofer, 2021). However, thanks to our 3D Gaussian representation, we can perform anisotropic splatting that respects visibility ordering – thanks to sorting and α-blending – and enable a fast and accurate backward pass by tracking the traversal of as many sorted splats as required."（§1 P5）
- **引用**：Yifan et al., 2019；Wiles et al., 2020；Rückert et al., 2022（ADOP）；Aliev et al., 2020；Lassner and Zollhofer, 2021（Pulsar）；Kopanas et al., 2021；Kopanas et al., 2022（Neural Point Catacaustics）；Zhang et al., 2022。

### 2.3c 以點表示 radiance field（Point-NeRF 類）

- **做法與弱點（§2.3 P7）**："A recent approach (Xu et al., 2022) uses points to represent a radiance field with a radial basis function approach. They employ point pruning and densification techniques during optimization, but use volumetric ray-marching and cannot achieve real-time display rates."
- **引用**：Xu et al., 2022。**論文在 §2.3 並未出現 "Point-NeRF" 這個名稱**（需自行對照 References 才知；本整理未在 §1–2 範圍內核對）。
- **3DGS 差異**：用光柵化而非 ray-marching；§1 P1 把 "points (Xu et al., 2022)" 歸為「continuous representations」。

### 2.3d 先前使用 3D Gaussian 的工作（人體）

- **（§2.3 P8）**："In the domain of human performance capture, 3D Gaussians have been used to represent captured human bodies (Stoll et al., 2011; Rhodin et al., 2015); more recently they have been used with volumetric ray-marching for vision tasks (Wang et al., 2023). Neural volumetric primitives have been proposed in a similar context (Lombardi et al., 2021). While these methods inspired the choice of 3D Gaussians as our scene representation, they focus on the specific case of reconstructing and rendering a single isolated object (a human body or face), resulting in scenes with small depth complexity. In contrast, our optimization of anisotropic covariance, our interleaved optimization/density control, and efficient depth sorting for rendering allow us to handle complete, complex scenes including background, both indoors and outdoors and with large depth complexity."

---

## 3. 論文自述「本方法與這些家族的關係」

1. **兩者之長（§1 P1）**："We introduce a new approach that combines the best of both worlds: our 3D Gaussian representation allows optimization with state-of-the-art (SOTA) visual quality and competitive training times, while our tile-based splatting solution ensures real-time rendering at SOTA quality for 1080p resolution on several previously published datasets (Knapitsch et al., 2017; Hedman et al., 2018; Barron et al., 2022) (see Fig. 1)."
   - 「兩者」指的是同段前文：明確表示法（meshes/points，適合 GPU 光柵化）與連續表示（NeRF 類，利於最佳化）。論文沒有在這句後面再逐項說明。
2. **影像形成模型相同（§2.3 P3）**："Point-based α-blending and NeRF-style volumetric rendering share essentially the same image formation model."
   - Eq. 1（體積渲染）：C = Σ_{i=1..N} T_i (1 − exp(−σ_i δ_i)) c_i，T_i = exp(−Σ_{j<i} σ_j δ_j)；Eq. 2：C = Σ T_i α_i c_i，α_i = 1 − exp(−σ_i δ_i)，T_i = Π_{j<i}(1 − α_i)（論文原式的下標即如此印）；Eq. 3（神經點）：C = Σ_{i∈𝒩} c_i α_i Π_{j<i}(1 − α_j)。（取自 HTML 的 LaTeX alttext。）
   - "From Eq. 2 and Eq. 3, we can clearly see that the image formation model is the same. However, the rendering algorithm is very different."
   - "NeRFs are a continuous representation implicitly representing empty/occupied space; expensive random sampling is required to find the samples in Eq. 2 with consequent noise and computational expense. In contrast, points are an unstructured, discrete representation that is flexible enough to allow creation, destruction, and displacement of geometry similar to NeRF. This is achieved by optimizing opacity and positions, as shown by previous work (Kopanas et al., 2021), while avoiding the shortcomings of a full volumetric representation."
   - §1 P3 同義："using an equivalent image formation model as NeRF."
3. **從 Pulsar 借了什麼**（§2.3 P5，完整引文見 2.3b）：借 "fast sphere rasterization which inspired our tile-based and sorting renderer"；§1 P5："is inspired by tile-based rasterization, following recent work (Lassner and Zollhofer, 2021)"。與 Pulsar 的三點差異：保持 "(approximate) conventional α-blending on sorted splats"（尊重可見度順序，Pulsar 為 order-independent）、"we backpropagate gradients on all splats in a pixel"、"rasterize anisotropic splats"。
4. **不需 MVS（§1 P3、§2.3 P6）**：見 2.3b 的引文。
5. **不用 CNN（§2.3 P5）**："previous methods mentioned above also use CNNs for rendering, which results in temporal instability."；§2.2 P1 同："the use of CNNs for final rendering frequently results in temporal flickering."
6. **與格點方法比較（§2.2 P4）**："The unstructured, explicit GPU-friendly 3D Gaussians we use achieve faster rendering speed and better quality without neural components."
7. **保留體積表示優點，同時避開空空間計算（Abstract，非 §1–2，但屬同一框架）**："we represent the scene with 3D Gaussians that preserve desirable properties of continuous volumetric radiance fields for scene optimization while avoiding unnecessary computation in empty space"
8. **與 Mip-NeRF360 比（§2.2 P2）**："we are able to equal or in some cases surpass this quality while providing fast training and real-time rendering."；（Fig. 1 caption）"Note that for comparable training times to InstantNGP (Müller et al., 2022), we achieve similar quality to theirs; while this is the maximum quality they reach, by training for 51min we achieve state-of-the-art quality, even slightly better than Mip-NeRF360 (Barron et al., 2022)."

---

## 4. 貢獻清單與 §1 的「困境」敘述

### 困境句（出現在貢獻之前，§1）
- P1："While the continuous nature of these methods helps optimization, the stochastic sampling required for rendering is costly and can result in noise."
- P2："Recent methods achieve fast training (Fridovich-Keil and Yu et al., 2022; Müller et al., 2022), but struggle to achieve the visual quality obtained by the current SOTA NeRF methods, i.e., Mip-NeRF360 (Barron et al., 2022), which requires up to 48 hours of training time. The fast – but lower-quality – radiance field methods can achieve interactive rendering times depending on the scene (10-15 frames per second), but fall short of real-time rendering at high resolution."
- P3："In contrast to most point-based solutions that require Multi-View Stereo (MVS) data (Aliev et al., 2020; Kopanas et al., 2021; Rückert et al., 2022), we achieve high-quality results with only SfM points as input."
- 目標句（P2）："Our goal is to allow real-time rendering for scenes captured with multiple photos, and create the representations with optimization times as fast as the most efficient previous methods for typical real scenes."
- Abstract 另有三困境版本（非 §1，僅供對照）："achieving high visual quality still requires neural networks that are costly to train and render, while recent faster methods inevitably trade off speed for quality. For unbounded and complete scenes (rather than isolated objects) and 1080p resolution rendering, no current method can achieve real-time display rates."

### 貢獻（§1，原文逐字）
"To summarize, we provide the following contributions:"
- "The introduction of anisotropic 3D Gaussians as a high-quality, unstructured representation of radiance fields."
- "An optimization method of 3D Gaussian properties, interleaved with adaptive density control that creates high-quality representations for captured scenes."
- "A fast, differentiable rendering approach for the GPU, which is visibility-aware, allows anisotropic splatting and fast backpropagation to achieve high-quality novel view synthesis."

結尾總括："Our results on previously published datasets show that we can optimize our 3D Gaussians from multi-view captures and achieve equal or better quality than the best quality previous implicit radiance field approaches. We also can achieve training speeds and quality similar to the fastest methods and importantly provide the first real-time rendering with high quality for novel-view synthesis."

三個組件的描述（§1 P3–P5）：(1) 3D Gaussians 為表示；(2) 優化位置、opacity、各向異性 covariance、SH，交錯密度控制，"1-5 million Gaussians for all scenes tested"；(3) 即時渲染（GPU 排序、tile-based）。

---

## 5. 論文沒有說、講課時容易誤 claim 的東西

1. **「3DGS」縮寫完全沒出現**（全文 0 次）。論文只在標題與 §4 標題用 "3D Gaussian Splatting"；正文多用 "3D Gaussians"、"our method"。
2. **§1–2 沒有給出「≥30 fps」的數字**。這個數字只在 Abstract（"high-quality real-time (≥ 30 fps) novel-view synthesis at 1080p resolution"）。§1 只有 "real-time" 與快速方法的 "10-15 frames per second"（互動，不是即時）。論文沒說 NeRF 或 Mip-NeRF360 的 fps，也沒在 §1–2 給 NeRF 的訓練時間，只有 Mip-NeRF360 "up to 48 hours"。
3. **「real-time」未在 §1–2 被定義**，其量化只在 Abstract 的 ≥30 fps。
4. **§2 沒有「image-based rendering」一詞**；§2.1 的說法是 "novel-view synthesis"、"view synthesis algorithms"、"re-project and blend the input images"。講課若要用 IBR 一詞，須註明是講者的歸類，不是論文用語。
5. **§2 沒有 "Point-NeRF" 這個名稱**，只寫 "A recent approach (Xu et al., 2022)"。§1 P1 也只標 Xu et al., 2022。
6. **§2.2 沒有 "Mip-NeRF360" 的技術介紹**（只說它是畫質 SOTA）；也沒有解釋 NeRF 的訓練細節、位置編碼、volume rendering 公式以外的內容。
7. **§1 沒有說 Gaussian 是「為了」哪個缺點才選的完整因果**；P3 只說它們 "are an excellent choice, since they are a differentiable volumetric representation, but they can also be rasterized very efficiently"。
8. **"combines the best of both worlds" 沒有被明確展開**；論文沒有寫 "both" 是 explicit/continuous 兩類，那是由前文推得（見第 3 節第 1 點的說明）。
9. **§2 沒有說 Pulsar 「是 Gaussian」或使用 SH**；只說 sphere rasterization、order-independent。也沒說 Pulsar 用 CNN；「previous methods mentioned above also use CNNs」這句的指涉範圍（是否含 Pulsar）論文沒有逐一說明。
10. **§2 沒有比較表或任何新的實驗數字**。數字比較（PSNR、FPS、訓練時間）都在 §7，不屬本份範圍。
11. **「1-5 million Gaussians」** 是 §1 P4 的說法（"for all scenes tested"），不是上限保證。
12. **沒有說 Gaussians 能處理動態場景、也沒說可抽取 mesh**；§1–2 的場景是靜態多視角捕捉。
13. Fig. 1 的圖內標註（各方法的 FPS／訓練時間／PSNR 數字）**unread**，只讀到 caption；不要引用圖裡的數字。
14. §2.3 P8 說先前的 3D Gaussian 工作 "focus on ... a single isolated object"；論文**沒有**說那些工作用 splatting 渲染或可微光柵化，只說其中一個 "used with volumetric ray-marching"。
