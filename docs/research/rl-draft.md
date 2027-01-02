# 第 9 講 RL：一頁草稿

照指示，草稿不等確認就往下做；使用者之後一起審。

## 職責（抄自 docs/mujoco-course.md）

- **為什麼學**：第 8 講走得好不好取決於模型，真機和模型一定有差。
- **拿到什麼**：第 8 講用 MPC 走的 Open Duck（同一台鴨子、同一個 MuJoCo 模型）；第 4 講的代價、第 7 講「往前看」的想法。
- **交出什麼**：從試誤學會走路的鴨子（同一次訓練的幾個存檔，從跌倒到會走）。
- **誰用到**：第 10 講拿它當對照，加上雜訊、延遲和推力再訓練。

## 開頭動機（全文）

<L to="walk-with-mpc" cap /> walked the duck with a plan: a point mass that stands for the body, footsteps chosen ahead, and angles for every joint. Every piece of that plan is a model, and a real duck is never exactly its model. This lecture drops the plan. The duck gets only its sensors, its motors and a score that says how well it walks, and it finds a gait by trying, millions of times in simulation. That is reinforcement learning (RL). At the end you watch one training run: the same duck, first falling, then walking.

## 各節

（第 4、5 節的順序在寫正文時對調：先有 policy 與隨機的試，才談怎麼判斷哪次試得好。）

| 節 | 讀者的問題 | 一句答案 | 右側畫面 |
|---|---|---|---|
| 1 目標 | 不給模型和腳步，鴨子能自己學會走嗎？ | 能：同一個網路，訓練前一試就倒，訓練後以 0.15 m/s 往前走 | 瀏覽器裡的 MuJoCo 鴨子；「訓練前」「訓練後」兩個按鈕；流程圖放在本節下方 |
| 2 鴨子看到什麼、能做什麼 | 要學的到底是什麼？ | 每 20 ms 一次：39 個數（陀螺儀、重力方向、關節角度與速度、上次的動作、速度指令、時鐘）進去，10 個關節的目標角度出來，馬達的 PD 做其餘的事 | 鴨子與一圈迴圈：observation → policy → action → MuJoCo 10 步 → 回到 observation；觀測的各組數字標在鴨子身上 |
| 3 分數：reward | 沒人教它怎麼走，它怎麼知道走得好不好？ | 每步一個分數，拆成幾項：跟上速度、不轉向、身體直立、動作平順、腳跟著時鐘抬放；倒下扣分並重來 | 走路的鴨子＋每一項 reward 的長條，隨每步更新；按鈕切換訓練前／訓練後 |
| 4 policy 是一個網路 | 39 個數怎麼變成 10 個角度？ | 兩層各 128 個神經元的網路給平均，訓練時再加上隨機的偏差去試新的動作 | 網路圖，節點亮度是真實的活化值；輸出畫成平均與試的範圍；按鈕「訓練時（取樣）」「使用時（平均）」 |
| 5 return 與往前看 | 一步的分數好，就是好動作嗎？ | 要看之後的分數：return $G_t = \sum \gamma^k r_{t+k}$，$\gamma = 0.99$ 約往前看 2 s | 第 10 輪存檔的一段真實 episode（3.64 s 後倒下）：每步 reward 與 return 的曲線，時間游標跟著回放的鴨子 |
| 6 critic：比預期好多少 | 倒下前的哪些動作錯了？ | 第二個網路 critic 估計 return，$V(s)$；實際比預期好的動作 advantage 為正 | 第 5 節同一段 episode 加上 $V(s_t)$ 與 $\hat A_t$（正綠負橘），critic 在倒下前就降低 |
| 7 PPO：多做好的，但一次別改太多 | 怎麼用 advantage 改網路？ | policy gradient 讓 $\hat A>0$ 的動作更可能；比值 $\rho$ 超出 $[1-\epsilon, 1+\epsilon]$ 後不再推 | Schulman 的兩張折線：$A>0$、$A<0$ 的 $L^{CLIP}$ 對 $\rho$，左右並排 |
| 8 看它學會 | 整個訓練長什麼樣？ | 512 隻鴨子各走 24 步 → 算 advantage → 更新 5 遍，重複 1500 輪；存下的幾個時間點從一試就倒、站得住、慢慢往前到照指令走 | 存檔按鈕（第 0、10、50、100、300、1500 輪）＋瀏覽器裡帶隨機試探跑那一個存檔；下方曲線是每個存檔各 32 隻鴨子 10 s 的站立時間與走的距離，標出存檔位置。交給第 10 講：它只在完美的模擬裡走過 |

## 從現有講義拿掉的內容與理由

- **CartPole 與瀏覽器裡的 PPO 訓練（第 1–12 節全部的例子）**：課程規劃要求改用鴨子，並且走路策略不在瀏覽器裡訓練（docs/mujoco-course.md「第 9 講也用鴨子」「不在瀏覽器裡訓練」）。
- **「你就是 agent」的按鍵遊戲（第 2 節）**：鴨子有 10 個連續動作，讀者按不出來；改由第 2 節畫出每步的輸入與輸出。
- **Markov、Bellman 方程式、Q-learning、DQN、TRPO、on/off-policy、offline RL、選方法的建議（收合區）**：主線用不到；只留 PPO 需要的 return、value、advantage、clip。
- **第 11 節改 pole length 測 PPO 與 LQR、domain randomization 收合區**：移到第 10 講，成為整講的主題。
- **第 12 節 PPO、LQR、MPC 對照表**：第 1 節的動機已說明差別（要不要模型）；表格的其他列（動作、結果、成本）改在第 8 節用實測的訓練時間講。
- **第 10 節 Stable-Baselines3 參數表**：我們的 PPO 是自己寫的（CPU、mujoco.rollout），參數放在最後一節的收合區。

## 流程圖（方塊標節號）

鴨子的 observation（2）→ policy 網路（5）→ action：10 個目標角度（2）→ MuJoCo 走 10 步（2）→ reward（3）→ 收集 512 × 24 步的一批 → critic 算 return 與 advantage（4、6）→ PPO 更新 policy 與 critic（7）→ 回到 policy。整個迴圈重複 3000 輪（8）。

## 顏色表（`colors.ts`）

| 角色 | 顏色 |
|---|---|
| observation（輸入） | 藍 |
| action（policy 的輸出、目標角度） | 黃 |
| reward、return | 白 |
| critic 的 $V$ | 紫 |
| advantage 為正／好的 | 綠 |
| advantage 為負、倒下 | 橘 |
| 對照、訓練前、clip 的範圍 | 灰 |

## 設計卡

**1 目標**：主旨「同一個網路，訓練前一試就倒，訓練後會走」。3D 鴨子，兩個按鈕並列。遮標籤：一隻倒下、一隻往前走。互動只有按鈕（兩種狀態是並排的對照，但 3D 畫兩隻會太小，用切換）。資料：訓練第 0 輪（取樣）與最後一輪（平均）的存檔，在瀏覽器裡用 MuJoCo 跑。

**2 看到什麼、能做什麼**：主旨「policy 只管每 20 ms 從 39 個數算出 10 個角度」。左：鴨子的示意（IMU、關節）；右：迴圈。無互動。

**3 reward**：主旨「分數拆成幾項，每一項量一件事；走得好時每一項都高」。長條隨每步更新，對照按鈕切訓練前後。拿掉互動會少學到：訓練前哪幾項低、倒下那一步的扣分。

**4 return**：主旨「一個動作的好壞要看之後的分數」。真實 episode（訓練中途、會倒的存檔）的 $r_t$ 與 $G_t$，游標跟著回放。無互動。

**5 policy**：主旨「網路把觀測算成目標角度，訓練時在平均上加隨機偏差去試」。節點亮度跟著鴨子走路變，按鈕切取樣／平均。拿掉會少學到：取樣時動作在範圍內跳動，平均時平滑。

**6 critic**：主旨「critic 預期倒下，倒下前的動作 advantage 為負」。同第 4 節的 episode 疊上 $V$ 與 $\hat A$。無互動。

**7 PPO clip**：主旨「比值超出範圍後，同方向再推沒有好處」。兩張折線左右並排，標題寫 $\hat A>0$／$\hat A<0$。無互動。

**8 看它學會**：主旨「同一次訓練的幾個存檔，從倒到走」。存檔按鈕是步驟（照訓練先後），3D 鴨子跑被選的存檔。曲線只標存檔位置與 episode 長度，不是 benchmark。
