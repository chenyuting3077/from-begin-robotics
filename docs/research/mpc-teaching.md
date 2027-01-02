# 第 7 講 MPC：用語與教法筆記

第 1 步的筆記。來源只列讀過、講義會用到說法的。

## 用語（原文）

| 概念 | 原文用詞 | 出處 |
|---|---|---|
| 模型預測控制 | model predictive control (MPC) | Rawlings, Mayne & Diehl,《Model Predictive Control: Theory, Computation, and Design》第 2 版，第 1–2 章（章節層級，節號未逐一核對） |
| 往前預測的步數 | horizon, prediction horizon $N$ | 同上第 1–2 章 |
| 每步只做第一個輸入、下一步重算 | receding horizon | 同上；Mayne et al. 2000〈Constrained model predictive control: Stability and optimality〉 |
| 一串未來的輸入 | input sequence $\mathbf u = (u(0), \dots, u(N-1))$ | Rawlings 第 2 章 |
| 每步的代價、最後一步的代價 | stage cost $\ell(x,u)$、terminal cost $V_f(x)$ | Rawlings 第 2 章 |
| 把 LQR 的 cost-to-go 當終端代價 | 無限時域 LQR 的 $P$；無限制且終端代價取 $P$ 時 MPC 與 LQR 相同 | Rawlings 第 1–2 章 |
| 二次規劃 | quadratic program (QP) | Boyd & Vandenberghe,《Convex Optimization》第 4 章 |
| 消去狀態、只留輸入當未知數 | condensing / condensed formulation，$X = S^x x_0 + S^u U$ | Borrelli, Bemporad & Morari,《Predictive Control for Linear and Hybrid Systems》的 batch approach（節號未核對；原課程 midterm 寫作 $X = Fx_0 + LU$） |
| 限制 | constraints；找不到滿足限制的解：infeasible | Rawlings 第 2 章 |
| 線性倒單擺 | linear inverted pendulum (mode), LIPM | Kajita et al. 2001；第 5 講 |
| 零力矩點 | zero moment point (ZMP) | Vukobratović；第 5 講 |
| 支撐多邊形 | support polygon | 第 5 講 |
| 以 ZMP 為輸入、往前看未來的腳步 | preview control（Kajita 2003 以 ZMP 參考的未來值回授）；Wieber 2006 以 MPC 加上 ZMP 限制 | Kajita et al. 2003〈Biped walking pattern generation by using preview control of zero-moment point〉；Wieber 2006〈Trajectory free linear model predictive control for stable walking in the presence of strong perturbations〉 |
| 內點法 | interior-point method | Boyd & Vandenberghe 第 11 章；Mehrotra 1992 |

講義不用 capture point、jerk 當輸入、footstep adaptation 等詞（原文有，但這講不教）。

## 各家怎麼教

- **Rawlings 第 1 章**：先用無限制的 LQ 問題導出有限時域的 Riccati 遞迴，再說明加入限制後沒有封閉解、要每步解 QP，最後才講 receding horizon。順序是「有限時域最佳化 → 限制 → 只做第一步」。
- **Borrelli**：把預測寫成 $X = S^x x_0 + S^u U$，代入代價得到只含 $U$ 的 QP；也給保留狀態當未知數的稀疏寫法。教學用的例子是有輸入上下限的雙積分器。
- **Kajita et al. 2003**：從線性倒單擺與 ZMP 出發，說明身體要在 ZMP 換到下一隻腳之前就開始移動，所以需要未來的 ZMP 參考（preview）。
- **Wieber 2006**：同一個倒單擺，把 ZMP 必須在腳底內寫成 QP 的不等式限制，說明被推時仍能在限制內恢復。
- **原課程**：第 7 講用台車與擺桿、QP 的稀疏寫法與 OSQP；期中考 Part B 換成線性倒單擺，輸入是 ZMP，狀態消去後每步解一個 QP，未來每步的支撐多邊形都寫成不等式，往前看 1 s、每秒 50 次。

## 對我們故事線的建議

- 延續第 5 講的倒單擺與腳步、第 4 講的代價與 Riccati：MPC 的每一塊都是讀者看過的東西，只有「往前看有限步、加上限制、每步重算」是新的。
- 用 Kajita 的論點開場，並用對照實驗證明：只看目前支撐腳的 LQR 來不及，往前看得夠遠的 MPC 走得動。往前看的時間是唯一的差別（見 `mpc-notes.md`）。
- 限制要放進 QP 的理由用實驗給：不帶限制的計畫只截第一個 ZMP，仍然會倒，因為計畫的後段靠的是腳底外的 ZMP。
- 原課程第 7 講的軟限制與無解 (infeasible) 不再需要：只有 ZMP 的限制時，每個未來的 ZMP 都放得進腳底，QP 一定有解。
