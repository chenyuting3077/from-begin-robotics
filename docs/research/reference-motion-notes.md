# MuJoCo 第 6 講（reference motion）筆記：用語、實驗與量測

其他 agent 同時在改 `docs/mujoco-course.md`，這講的規劃筆記先放這裡，之後併進「取捨」。

## 用語與一手來源（lecture skill 第 1 步）

原課程 [lecture6/hw5_reference_motion.ipynb](https://github.com/morrisx28/mujoco_course/blob/53f7390/lecture6/hw5_reference_motion.ipynb)，以 commit `53f7390` 為準。

| 概念 | 原文用詞 | 講義用詞 |
|---|---|---|
| 從角度算腳 | FK (forward kinematics) | forward kinematics |
| 從腳算角度 | IK (inverse kinematics) | inverse kinematics |
| $J = \partial p/\partial q$ | Jacobian | Jacobian |
| $e = p_\text{target} - p(q)$ | error | error |
| $(J^TJ+\lambda^2I)^{-1}J^Te$ | damped step；damping | damping、damping factor、damped least squares（原文的 docstring 也寫 damped least-squares system） |
| 線性化後反覆解 | linearize to obtain $J\Delta q \approx e$ | Newton's method（第 3 講的名稱；原文沒有這個詞） |
| 步長上限 0.25 rad、減半 12 次 | limit a step's Euclidean norm；backtrack | 0.25 rad；backtracking line search（第 3 講的名稱） |
| 失敗回報 | honest failure report；converged、residual | give up, report the remaining error |
| 世界、機體座標系 | world、body coordinates；$T^W_B = [R^W_B, p^W_B]$ | world frame、body frame；講義把 $p^W_B$ 寫成 $b^W$，因為圖上的標籤只能有一個上標和一個下標 |
| 角速度 | world angular velocity；$\operatorname{Log}(R_iR_{i-1}^T)^\vee/\Delta t$ | angular velocity；Log |
| 速度換座標系 | $v^B = (R^W_B)^T v^W$，no position subtraction | 同 |
| 中央差分 | centered differences；second-order one-sided differences at both ends | central difference；頭尾用最近的三格 |
| 錄製 | recording、episode、Frames、samples、LoopMode Clamp | sample（避開和座標系 frame 撞名；收合區註明檔案裡叫 frames）、recording；plays once |
| 多目標 | task、posture task、soft task weight、constraint | goal、weight、limit；原文的 task 講義寫 goal，因為讀者還沒學過 task space |
| Placo | FootstepsPlannerRepetitive、WalkPatternGenerator、WalkTasks、KinematicsSolver | 收合區裡用四個步驟描述，不列類別名稱 |
| 限制 | velocity limits enabled, joint-position limits disabled；VIOLATED 只回報 | limit；在講義裡是 bound（第 7 講 mpc 的名稱），不等式 |
| 產出 | reference motion, not a torque controller or proof of balance | 同 |

機器人的數字取自 Open Duck Mini v2 的 URDF（commit `b23317a`）：右腿髖關節俯仰在 URDF 是 −30° 到 +70°，換成講義「往前為正」的量法是 −70° 到 +30°、膝與踝 ±90°、腿有 5 個關節（髖的偏航、滾轉、俯仰，膝，踝），全身 16 個關節；大腿與小腿都是 7.87 cm（`src/lectures/walking/legs.ts` 的 `LIMB`）。

## 對照實驗與量測

都用 `src/lectures/reference-motion/leg.ts` 的兩節腿（$l_1 = l_2 = 7.87$ cm）與第 5 講的 `SHOWN` 步態（步長 4 cm、單腳 0.17 s、雙腳 0.034 s）。

- **步長上限不是第 5 節收斂的原因**：目標 $(-4.5, -10.8)$ cm、從膝在後 $(-0.5, 1.2)$ rad 出發，有 0.25 rad 上限時 4 步（6.17 → 4.58 → 2.63 → 0.30 → 0.00 cm），拿掉上限反而 3 步（6.17 → 2.08 → 0.22 → 0.00）。所以第 5 節的圖拿掉上限，正文不寫「所以步子要小」。從膝在前出發，兩種都收斂到 $q_2 = -84°$。
- **第 6 節減半由步長太大造成**：目標 $(9, -15)$ cm 在 17.5 cm 外、腿長 15.7 cm。圖的上限放寬到 2 rad 時，第 2 步的完整一步是 1.95 rad，越過頭，減半兩次才變近。改用原課程的 0.25 rad 上限（λ = 0.001、12 種步長、200 步），前 18 步直接變近；之後腿幾乎伸直，膝在 +1.4° 與 −1.9° 之間來回翻，200 步裡減半 182 次，走滿 200 步才停，殘差 1.78 cm（最近 1.75 cm）。所以圖把上限放寬到 2 rad，讓第 2 步就看得到減半，正文寫明。
- **第 7 節：快打直時一步轉很多**：目標往上 1 cm。膝 8° 時兩欄夾角 4°，無阻尼的一步膝轉 104°、之後離目標 5.94 cm（出發時 1 cm）；$\lambda = 0.01$ m 時膝轉 20°、離 0.56 cm。膝 2°：417° 對 6°。原課程的 $\lambda = 0.001$ m 在膝 8° 時 100°（幾乎沒差），膝 2° 時 251°、1° 時 229°（無阻尼 834°），所以寫「只影響離打直幾度以內」。
- **阻尼的代價**：膝 57°（$q = (-0.5, 1.0)$）、目標往前 4 cm，收斂到 0.01 mm 以內，無阻尼 3 步、$\lambda = 0.01$ m 要 5 步。
- **第 8 節權重**：目標 $(0, -12)$ cm、膝的姿勢 20°，腳的誤差以 mm、膝以度計，腳的權重 1。$w = 0.01$：腳差 0.07 cm、膝差 60°；$w = 0.3$：1.7 cm、39°；$w = 10$：3.5 cm、0.9°。
- **第 9 節抬腳越高膝越彎**（右腿，兩步內的最大值）：抬腳 1 cm 82.5°、1.5 cm 85.4°、2 cm 90.5°、3 cm 100°、4 cm 108.8°、6 cm 125°。著地期間膝在 69° 到 83°、$d$ 在 11.8 到 13.0 cm。原因是擺動腳離髖越近，$d$ 越短，餘弦定律給的 $q_2$ 越大；同一組步態的髖在 −18° 到 −53°、踝在 −31° 到 −64°，都在限制內。
- **第 10 節**：每步轉 3°、每步 0.204 s，角速度 14.7°/s（0.26 rad/s）；身體前進速度 19.6 cm/s。

## 和原課程不同的地方

- 角度的零點：原課程從水平向右量，講義從正下方量（第 3 節的收合區寫明）。
- 整台機器人：原課程用 Placo 同時解所有目標；講義的圖每條腿用第 4 節的三角形（加上髖的滾轉）、機身保持直立（第 8 節的收合區寫明）。
- 第 5 節的圖不限步長（原課程 0.25 rad），第 6 節的圖上限放寬到 2 rad、只試到 1/8 步（原課程 12 次減半），第 7 節用 $\lambda = 0.01$ m（原課程 0.001 m）；正文都寫明。
- 第 11 節的圖頭尾兩格用最近三格的單邊差分，和原課程一樣；角速度原課程用後向差分，第 0 格沿用第一段。
