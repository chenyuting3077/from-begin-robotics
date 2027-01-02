# 走路規劃怎麼教：用語與說法

第 5 講（`walking`）的第 1 步筆記。講義只用這裡的詞，圖上的標籤也一樣。

## 一手來源

- 原課程 [lecture5 `hw4_walking_pattern.ipynb`](https://github.com/morrisx28/mujoco_course/blob/53f7390/lecture5/hw4_walking_pattern.ipynb)（commit `53f7390`）：Part A 支撐相、Part B LIPM / ZMP / support polygon、Part C 擺動腳、rimless wheel 示範；預設步態在 `lecture5/openduck/reference.py` 的 `WalkConfig`（`dx` 0.02 m、`single_support` 0.17 s、`double_support_ratio` 0.18、`com_height` 0.20 m、`foot_height` 0.04 m）。
- Kajita et al., *Introduction to Humanoid Robotics*, Springer 2014：第 3 章 ZMP 與 CoP，第 4 章 linear inverted pendulum 與步行規劃。
- Kajita et al., "The 3D Linear Inverted Pendulum Mode", IROS 2001。
- Vukobratović & Borovac, "Zero-moment point — thirty five years of its life", IJHR 2004。
- Sardain & Bessonnet, "Forces acting on a biped robot. Center of pressure — zero moment point", IEEE T-SMC A, 2004：平地上 ZMP 與 CoP 是同一點。
- Pratt et al., "Capture point: a step toward humanoid push recovery", Humanoids 2006。
- Takenaka et al., "Real time motion generation and control for biped robot, 1st report", IROS 2009；Englsberger et al., "Three-dimensional bipedal walking control based on divergent component of motion", IEEE T-RO 2015：$\xi = x + \dot x/\omega$。
- Tedrake, *Underactuated Robotics*，"Simple models of walking and running"（rimless wheel、return map）與 "Humanoids"（CoP、ZMP、LIPM、capture）兩章。

## 各家的教法

- **Kajita**：先用力與力矩定義 ZMP，證明平地上等於 CoP，再推 LIPM；規劃用 preview control（第 7 講的事）。
- **Tedrake**：先從 rimless wheel 講週期步態與 return map 的 fixed point，再講 ZMP 規劃與 LIPM。
- **Englsberger / Takenaka**：把 LIPM 拆成會發散的 $\xi$ 與會收斂的質心；$\xi$ 只由未來的 ZMP 決定，所以規劃時從最後一步往回推。
- **原課程**：支撐相 → LIPM 推導（力矩平衡）→ 精確的 cosh/sinh 更新 → support polygon 與 margin → 任意初值會發散、所以要看未來的腳步 → 擺動腳曲線 → Placo 產生的參考動作。

## 用語

| 概念 | 原文用詞 | 出處 | 講義 |
|---|---|---|---|
| 一隻腳撐著、另一隻腳在空中 | single support | 原課程 Part A | 同 |
| 兩腳都在地上 | double support | 原課程 Part A | 同 |
| 撐著的腳 / 空中的腳 | stance foot / swing foot | 原課程 | stance foot、swing foot |
| 腳在地上的時間表 | contact schedule / support phase | 原課程 Part A | support phase |
| 地面推力合起來的作用點 | zero moment point (ZMP) | Vukobratović 2004 | 同 |
| 壓力的加權平均位置 | center of pressure (CoP) | Sardain 2004、原課程 B.1 | 同（英式拼法 centre） |
| 地面能推的範圍 | support polygon（兩腳時為 convex hull） | 原課程 B.4 | 同 |
| 離最近邊的距離 | (signed) support margin $\mu$ | 原課程 B.4 | margin |
| 邊的朝外單位法向量 | outward unit normal $\mathbf a_i$ | 原課程 B.4 | 同 |
| 高度不變的質心模型 | linear inverted pendulum model (LIPM) | Kajita 2001、原課程 | 同 |
| $\omega = \sqrt{g/h}$ | LIPM growth/decay rate；Englsberger 稱 natural frequency | 原課程 B.1 | 單位 s⁻¹，$1/\omega$ 稱 time constant |
| $\xi = c + \dot c/\omega$ | divergent component of motion (DCM) | Takenaka 2009、Englsberger 2015 | 同 |
| 踩在那裡就能停下的點 | (instantaneous) capture point | Pratt 2006 | 附帶一句，正文用 DCM |
| 每步都一樣的步態 | periodic gait；fixed point of the return map | 原課程、Tedrake | 同 |
| 擺動腳的平滑曲線 | smoothstep $3u^2 - 2u^3$ | 原課程 Part C | 原文沒有名稱，講義寫 smooth path |
| 從目前狀態往未來推 | rollout | 原課程 B.5 | 不用 |

## 要點破的誤解（原課程都寫了）

- 質心在地面的投影可以離開 support polygon；要留在裡面的是 ZMP（原課程 Short answer 1）。
- $\omega$ 小（質心高）不代表走得比較穩（原課程 Part D）。
- ZMP 在 support polygon 裡只是必要條件，不檢查摩擦、馬達力矩與關節極限（原課程 B.4）。
- 每步都重複的參考動作不代表穩定（原課程 rimless wheel 那段）。

## 對故事線的建議

1. ZMP 放在 LIPM 之前：LIPM 的式子用到 $p$，先定義它，推導才不跳步。
2. 用 DCM 講「看未來的腳步」：$\xi$ 是未來 ZMP 的加權平均，權重以 $1/\omega$ 衰減；這正是第 7 講要往前看的理由。
3. 「重複不等於穩定」改用我們自己的步態講：每一步 $\xi$ 的誤差乘上 $e^{\omega T}$，接回第 4 講的極點（大小超過 1 就變大），不必另外引入 rimless wheel 的碰撞模型。
