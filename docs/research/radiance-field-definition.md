# 輻射場 (radiance field) 的原始定義

查詢日期：2026-12-29。只採一手來源；標「推論」的是由公式推得、原文沒有明講的內容。

## 結論

- radiance 是物理量：某一點、某一方向上，每單位立體角 (solid angle)、每單位投影面積 (projected area) 的輻射功率。它不是「半徑 (radius)」，也不是單一一條光線本身，而是沿一條光線量到的值。
- NeRF 的 radiance field 是一個函數：輸入位置與方向，輸出該點往該方向的「發射 (emitted)」radiance；NeRF 的表示法另外搭配體積密度 (volume density)。
- 「radiance field」一詞早於 NeRF，輻射傳輸 (radiative transfer) 文獻 1958 年就在用。
- 3DGS 論文使用這個詞，但沒有找到它下的定義。

## 1. 輻射度量學 (radiometry)：radiance

來源：CIE S 017:2020 國際照明詞彙 (International Lighting Vocabulary)。

| 量 | 原文定義 | 單位 | 出處 |
|---|---|---|---|
| radiance (L) | "density of radiant intensity with respect to projected area in a specified direction at a specified point on a real or imaginary surface" | W·m⁻²·sr⁻¹ | [17-21-049](https://cie.co.at/eilvterm/17-21-049)（定義與 Note 8） |
| radiant intensity (I) | "density of radiant flux with respect to solid angle in a specified direction" | W·sr⁻¹ | [17-21-044](https://cie.co.at/eilvterm/17-21-044) |
| irradiance (E) | "density of incident radiant flux with respect to area at a point on a real or imaginary surface" | W·m⁻² | [17-21-053](https://cie.co.at/eilvterm/17-21-053) |

- Note 6 把 radiance 寫成輻射通量 (radiant flux) 對投影面積 A·cos α 與立體角 Ω 的二階偏微分，也就是「per unit solid angle per unit projected area」。
- 差別：irradiance 是打到表面上的總量，不分方向；intensity 是某方向的量，不分面積（Note 1：嚴格只適用於點光源 point source）；radiance 同時指定位置與方向。

### radiance 沿光線是否不變

- CIE 17-21-049 Note 5：L·n⁻²（n 為折射率 refractive index）稱為 basic radiance。原文條件："is also invariant along the path of the beam if the losses by absorption, reflection and diffusion are taken as 0"。所以在折射率固定、沒有吸收、反射、擴散的空間裡，radiance 沿光束不變。
- Levoy 與 Hanrahan 1996 第 2 節："the radiance does not change along a line unless blocked."（[PDF](https://graphics.stanford.edu/papers/light/light-lores-corrected.pdf)）

## 2. 全光函數 (plenoptic function)

來源：Adelson 與 Bergen, "The Plenoptic Function and the Elements of Early Vision", 收於 Landy 與 Movshon 編 *Computational Models of Visual Processing*, MIT Press, 1991, pp. 3–20。[PDF](https://www.cns.nyu.edu/~tony/vns/readings/adelson-bergen-1991.pdf)

- 命名（前言）："Since this function describes everything that can be seen, we call it the plenoptic function (from plenus, complete or full, and optic)."
- 式 (1)（"The Plenoptic Function" 節）：P = P(θ, φ, λ, t, Vx, Vy, Vz)，即方向 2 維、波長 (wavelength) 1 維、時間 1 維、觀看位置 3 維，共 7 維。
- 量測方式（同節）："recording the intensity of the light rays passing through the center of the pupil at every possible angle (θ, φ), for every wavelength, λ, at every time t."
- 原文用詞是 intensity，不是 radiance。

## 3. 光場 (light field)

來源：Levoy 與 Hanrahan, "Light Field Rendering", SIGGRAPH 1996（1996 年 7 月更正版）。[PDF](https://graphics.stanford.edu/papers/light/light-lores-corrected.pdf)

- 第 1 節："the radiance as a function of position and direction, in regions of space free of occluders (free space)."
- 第 1 節："In free space, the light field is a 4D, not a 5D function."
- 第 2 節："We define the light field as the radiance at a point in a given direction."
- 第 2 節說此定義等同 Adelson 與 Bergen 的 plenoptic function；5 維降為 4 維是因為自由空間中 radiance 沿直線不變。
- 詞源（第 2 節）："The phrase light field was coined by A. Gershun in his classic paper describing the radiometric properties of light in a space"。
- Gershun 原文 1936 年；英譯 "The Light Field", *Journal of Mathematics and Physics* 18:51–151, 1939（[DOI](https://doi.org/10.1002/sapm193918151)，書目由 Crossref 紀錄確認）。原文與譯文內容都沒讀到。

## 4. NeRF

來源：Mildenhall 等, "NeRF: Representing Scenes as Neural Radiance Fields for View Synthesis", ECCV 2020, [arXiv 2003.08934v2](https://arxiv.org/abs/2003.08934v2)。

### 定義

- 第 1 節："a continuous 5D function that outputs the radiance emitted in each direction (θ,ϕ) at each point (x,y,z) in space"
- 同一句後半："a density at each point which acts like a differential opacity controlling how much radiance is accumulated by a ray passing through (x,y,z)."
- 第 3 節：F_Θ : (x, d) → (c, σ)。x 是位置，d 是方向的單位向量，c = (r,g,b) 是發射顏色 (emitted color)，σ 是體積密度。
- 第 3 節限制 σ 只由位置決定，c 由位置與方向共同決定。
- 第 4 節："The volume density σ(x) can be interpreted as the differential probability of a ray terminating at an infinitesimal particle at location x."

### 體積渲染 (volume rendering) 式 (1)

C(**r**) = ∫ T(t) σ(**r**(t)) **c**(**r**(t), **d**) dt，積分範圍 t_n 到 t_f；T(t) = exp(−∫ σ(**r**(s)) ds)，積分範圍 t_n 到 t。

| 符號 | 意義 |
|---|---|
| **r**(t) = **o** + t**d** | 相機射線 (camera ray)：**o** 為起點，**d** 為方向 |
| t_n, t_f | 近、遠邊界 |
| σ(**r**(t)) | 射線在該點終止的機率密度 |
| **c**(**r**(t), **d**) | 該點在此方向的發射顏色 |
| T(t) | 累積穿透率 (accumulated transmittance)：射線從 t_n 走到 t 沒撞到任何粒子的機率 |
| C(**r**) | 這條射線的期望顏色 (expected color)，對應一個像素 |

推論：**d** 由相機指向場景，所以 **c**(**x**, **d**) 代表的光實際是沿 −**d** 傳向相機。

推論：**c**(**x**, **d**) 不等於光場裡「經過 x 點的 radiance」。σ = 0 的空白處，**c** 不論是多少都不影響 C(**r**)；相機收到的是沿射線累加後的 C(**r**)。

### 「發射」是否包含反射光

包含。依據：

- NeRF 第 3 節用方向輸入表示非朗伯效應 (non-Lambertian effects)；圖 4 說明拿掉方向相依性後 "prevents the model from recreating the specular reflection"。鏡面反射 (specular reflection) 是由 **c** 表示的。
- Verbin 等, [Ref-NeRF](https://arxiv.org/abs/2112.03907) 摘要把 NeRF 的量稱為 "view-dependent outgoing radiance"（outgoing：往外出射），並改用反射 radiance (reflected radiance) 參數化。
- 體積渲染的背景模型：Max 與 Chen, "Local and Global Illumination in the Volume Rendering Integral", 2010, [PDF](https://drops.dagstuhl.de/storage/02dagstuhl-follow-ups/dfu-vol001/DFU.SciViz.2010.259/DFU.SciViz.2010.259.pdf)。第 2.1 節的基本模型假設粒子 "are the only light sources in the scene"（不反光、自己發光）；第 3 節才把 c 拆成自發光與反射光。

也就是說，NeRF 在渲染模型上把每一點當成光源，不區分那道光原本是自己發的還是反射的。

### NeRF 的 c 不是物理上的 radiance 數值

- NeRF 第 3、5.3 節：c 是 RGB 值，損失函數比對的是照片的像素顏色。
- Mildenhall 等, [RawNeRF](https://arxiv.org/abs/2111.13679) 第 1 節與相關段落指出 NeRF 通常以色調映射 (tone mapping) 過的低動態範圍 (LDR) sRGB 影像訓練；要學線性 radiance 需改用 raw 影像訓練。
- 所以 NeRF 的 c 沒有 W·m⁻²·sr⁻¹ 的單位，「radiance」在這裡是模型上的名稱。

## 5. 3D Gaussian Splatting

來源：Kerbl 等, "3D Gaussian Splatting for Real-Time Radiance Field Rendering", [arXiv 2308.04079v1](https://arxiv.org/html/2308.04079v1)。

- 摘要："Radiance Field methods have recently revolutionized novel-view synthesis of scenes captured with multiple photos or videos."
- 第 1 節把 NeRF、voxel 網格、hash 網格、點都稱為 radiance field 的解法。
- 第 3 節："The directional appearance component (color) of the radiance field is represented via spherical harmonics (SH)"。球諧函數 (spherical harmonics) 表示的是「隨方向變化的顏色」這一部分。
- 第 4 節："3D Gaussians that represent the radiance field."
- 全文搜尋 radiance，沒有看到對 radiance field 的定義句；論文沿用 NeRF 以降的用法。

## 6. NeRF 之前的用法

| 年 | 文獻 | 原文 |
|---|---|---|
| 1958 | Preisendorfer, "A general theory of perturbed light fields…", SIO Ref. 58-37（[eScholarship](https://escholarship.org/uc/item/9hb0s0mh)，引文取自摘要） | "equation of transfer for perturbed radiance field in an arbitrary optical medium" |
| 2017 | Bará 與 Escofet, [arXiv 1703.01843](https://arxiv.org/abs/1703.01843)（標題與摘要） | "the spectral radiance field" |
| 2018 | Koerner 等, [arXiv 1807.00410](https://arxiv.org/abs/1807.00410)（電腦圖學，參與介質 participating media） | "spherical harmonics expansion of the radiance field" |

- 在 OpenAlex 以標題與摘要搜尋 "radiance field"、限 2019 年以前，有 334 筆，多數是大氣、遙測、海洋光學。這個數字含雜訊，只用來找線索。
- 這些用法指的是 radiance 隨位置與方向的分布，不含 NeRF 的密度 σ。
- 1958 年是我找到最早的一筆，不代表是首次使用。

## 7. 國家教育研究院 樂詞網

查詢網址：`https://terms.naer.edu.tw/search/?query_term=<詞>&query_field=title&query_op=and&match_type=phrase`，可以存取。

- [radiance field](https://terms.naer.edu.tw/search/?query_term=radiance%20field&query_field=title&query_op=and&match_type=phrase)：2 筆，都是 Neural Radiance Field (NeRF) →「神經輻射場」（土木工程名詞-測量及圖學、視覺藝術名詞）。沒有單獨的 radiance field 詞條。
- [radiance](https://terms.naer.edu.tw/search/?query_term=radiance&query_field=title&query_op=and&match_type=phrase)：共 95 筆（含複合詞），單詞 radiance 的譯名依領域不同：

| 譯名 | 領域（節錄） |
|---|---|
| 輻射率 | 物理學、電子計算機、天文學、氣象學 |
| 輻射率；輻射亮度 | 計量學 |
| 輻射亮度 | 海洋科學 |
| 發光強度；輻射輝度 | 電機工程、電工學 |

「發光強度」在 CIE 是另一個量 (luminous intensity, 17-21-045)，講義不宜用。

## 來源之間的矛盾

- **light field 指什麼**：Levoy 與 Hanrahan 第 2 節註腳指出 Gershun 的 light field 是 "the irradiance vector as a function of position"，和他們的定義（radiance 對位置與方向）不同；Moon 1981 年改稱後者為 photic field（轉述自該註腳）。
- **維度**：plenoptic function 7 維（含波長、時間、位置 3 維）；Levoy 的光場在自由空間是 4 維；NeRF 是 5 維（位置與方向，固定波長為 RGB、場景靜止）。NeRF 不限於自由空間，所以保留 5 維（推論）。
- **field 是否含密度**：NeRF 第 1、3 節的 5D 函數同時輸出 σ；第 6 節所列的早期用法只指 radiance 分布。
- **radiance 與顏色**：CIE 的 radiance 有單位；NeRF 與 3DGS 用 RGB 顏色代表它。
- **emitted 與 outgoing**：NeRF 寫 emitted，Ref-NeRF 寫 outgoing 並與 reflected 區分。

## 沒找到或沒讀到

- Gershun 1936 原文與 1939 英譯內容；詞源只依 Levoy 與 Hanrahan 的轉述。
- ISO 80000-7:2019 第 7-6.1 條的定義文字（免費預覽抽不到該條）；本文以 CIE 為準。
- CIE 詞條裡的公式是圖片，只引用文字部分。
- Max 1995 原文（課程網站沒有回應）；改引 Max 與 Chen 2010。
- Preisendorfer 1958 全文（下載回應為空）；只讀到摘要。
- NeRF 論文中對「radiance field」詞源的引用：沒有看到。
- 3DGS 對 radiance field 的定義：沒有看到。

## 講義可以怎麼說

1. 輻射場 (radiance field)：任給空間中一點和一個方向，它回答「這一點朝那個方向發出什麼顏色的光」；NeRF 再配上每一點的密度，表示射線有多容易在那裡被擋下。
2. NeRF 把場景寫成一個函數：輸入位置和觀看方向，輸出那一點在這個方向上的顏色，以及那一點的密度。
3. 想像空間裡佈滿會發光的小粒子：同一顆粒子從不同方向看可以是不同顏色（例如反光），密度決定視線有多容易撞上它。

用詞對照：

| 用詞 | 是否符合原定義 |
|---|---|
| 發出 | 符合 NeRF 的 emitted。建議補一句「包含它反射的光」，否則學生會以為只有燈才算 |
| 送出、射出 | 意思接近 outgoing，不會讓人以為是光源；不是 NeRF 的原字，但沒有錯 |
| 顏色 | 符合 NeRF 的 c = (r,g,b)；物理上的 radiance 是有單位的功率密度，顏色是它在模型裡的代表 |
| 光的強度 | 避免。intensity 在輻射度量學是另一個量 (W·sr⁻¹)；Adelson 與 Bergen 用 intensity 是較寬鬆的說法 |
| 亮度 | 避免當作譯名。亮度常指 luminance（依人眼加權的對應量，CIE 17-21-050） |
| 觀看方向 | NeRF 用 viewing direction；要講清楚是「從相機看向這一點的方向」，光則是反過來傳向相機（推論） |
