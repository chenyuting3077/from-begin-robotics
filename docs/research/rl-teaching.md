# 第 9、10 講 RL 與被推也能走：用語與教法筆記

第 1 步的筆記，兩講共用。來源只列讀過、講義會用到說法的。

## 用語（原文）

| 概念 | 原文用詞 | 出處 |
|---|---|---|
| 強化學習 | reinforcement learning (RL) | Sutton & Barto,《Reinforcement Learning: An Introduction》第 2 版，第 1 章 |
| 學的一方、它以外的一切 | agent、environment | 同上 3.1 節 |
| 每步看到的、做的、得到的 | observation（Spinning Up 區分 state 與 observation：observation 可能只是 state 的一部分）、action、reward | Sutton & Barto 3.1 節；OpenAI Spinning Up〈Part 1: Key Concepts in RL〉 |
| 從開始到結束的一次 | episode；過程中的序列 trajectory（也叫 rollout） | Sutton & Barto 3.4 節；Spinning Up |
| 往後的獎勵加總、折扣 | return $G_t$、discount rate $\gamma$ | Sutton & Barto 3.3 節，式 (3.8) |
| 從觀測決定動作的規則 | policy $\pi(a \mid s)$；機率型的叫 stochastic policy；連續動作用 diagonal Gaussian policy（網路給平均，標準差是另一組參數 log_std） | Sutton & Barto 3.5 節；Spinning Up |
| 從這個狀態起預期拿到的 return | state-value function $v_\pi(s)$；學出來的估計 $V$ | Sutton & Barto 3.5 節 |
| 演員與評論家 | actor–critic：actor 是 policy，critic 是學出來的 value function | Sutton & Barto 13.5 節 |
| 比預期好多少 | advantage $A(s,a) = Q(s,a) - V(s)$；估計值 $\hat A_t$ | Schulman et al. 2016〈High-Dimensional Continuous Control Using Generalized Advantage Estimation〉（arXiv 1506.02438）第 2 節 |
| 一步的驚喜 | TD residual $\delta_t = r_t + \gamma V(s_{t+1}) - V(s_t)$ | 同上式 (9)–(10)；Sutton & Barto 6.1 節叫 TD error |
| 把往後的 δ 加權相加 | generalized advantage estimator, GAE($\gamma, \lambda$) | 同上式 (16) |
| 策略梯度 | policy gradient；$\nabla_\theta \log \pi_\theta(a_t \mid s_t)\, \hat A_t$ | Schulman et al. 2017〈Proximal Policy Optimization Algorithms〉（arXiv 1707.06347）式 (1)–(2)；Sutton & Barto 13.2–13.4 節 |
| 新舊 policy 的機率比 | probability ratio $r_t(\theta)$（我們寫 $\rho_t$，因為 $r_t$ 已是 reward） | Schulman 2017 第 3 節 |
| PPO 的目標 | clipped surrogate objective $L^{CLIP}$，clip range $\epsilon$（論文用 0.2） | Schulman 2017 式 (7) |
| 一輪的做法 | $N$ 個 (parallel) actors 各收 $T$ timesteps，再對這批資料做 $K$ epochs、minibatch 大小 $M$ 的 SGD | Schulman 2017 Algorithm 1 |
| 熵獎勵 | entropy bonus | Schulman 2017 式 (9) |
| 很多機器人一起模擬 | massively parallel；thousands of robots in parallel on a single GPU | Rudin et al. 2021〈Learning to Walk in Minutes Using Massively Parallel Deep Reinforcement Learning〉（arXiv 2109.11978）第 1、3 節 |
| 時間到了不是倒下 | time-out（論文第 3.3 節 "Time-outs"：時間到的 episode 要 bootstrap，不能當成 terminal） | Rudin 2021 3.3 節；Gymnasium 的 terminated／truncated |
| 隨機推一下 | random pushes（每隔幾秒給 base 一個隨機速度） | Rudin 2021 第 4 節 |
| 模擬與真機的差 | reality gap；sim-to-real transfer | Tobin et al. 2017〈Domain Randomization for Transferring Deep Neural Networks from Simulation to the Real World〉第 1 節；Peng et al. 2018 |
| 每次重來換一組參數 | domain randomization；動力學參數叫 dynamics randomization（質量、阻尼、摩擦、控制延遲、觀測雜訊） | Tobin 2017；Peng et al. 2018〈Sim-to-Real Transfer of Robotic Control with Dynamics Randomization〉（節號未核對） |
| 控制延遲 | latency；action delay | Tan et al. 2018〈Sim-to-Real: Learning Agile Locomotion For Quadruped Robots〉（節號未核對）；原課程 final 用 "action delay" |
| 換一個模擬器測 | sim2sim（原課程 final 的說法："sim2sim gate"） | 原課程 `final/README.md` |
| 步態的時鐘 | periodic reward composition；clock input（相位 $\phi$ 的 sin、cos 給 policy） | Siekmann et al. 2021〈Sim-to-Real Learning of All Common Bipedal Gaits via Periodic Reward Composition〉第 III 節 |
| critic 多看 policy 看不到的量 | asymmetric actor–critic | Pinto et al. 2018〈Asymmetric Actor Critic for Image-Based Robot Learning〉 |
| 把觀測減平均除標準差 | observation normalization（running mean and variance） | Stable-Baselines3 `VecNormalize`；rsl_rl 的 `EmpiricalNormalization`（原文沒有固定名稱） |

講義不用：Q-learning、DQN、SAC、TRPO、offline RL（舊頁有，這兩講的主線用不到）；reference motion imitation（Open Duck Playground 用它，我們沒有用）。

## 各家怎麼教

- **Sutton & Barto**：先講 agent–environment 介面與 reward（第 3 章，以「獎勵說的是要達成什麼，不是怎麼達成」為原則），再講 return、value function、Bellman 方程式；policy gradient 與 actor–critic 在第 13 章，最後才出現。順序是「介面 → 目標 → 價值 → 改 policy」。
- **Spinning Up Part 1–3**：用機器人與遊戲當例子，先定義 observation、action space、policy（連續動作直接給 diagonal Gaussian），再講 return 與 value；Part 3 從「讓好的動作更可能」導出 policy gradient，再加 baseline，最後說 advantage 是最常用的權重。PPO 頁直接給 clip 的圖：$A>0$ 與 $A<0$ 兩張 $L$ 對 $r$ 的折線。
- **Schulman 2017**：Figure 1 就是那兩張折線圖；Algorithm 1 是 $N$ 個 actor 收 $T$ 步、$K$ 個 epoch。
- **Rudin 2021**：重點是「很多機器人一起模擬，每批資料很大、很快」，並給 time-out 的 bootstrap、隨機推力、terrain curriculum；影片是幾千隻 ANYmal 同時學走。
- **Peng 2018 與 Tan 2018**：先展示沒有隨機化的 policy 在真機上失敗，再逐項加入隨機化的參數，並逐項拿掉隨機化的參數，看哪一項最重要（結果的數字未核對，講義不引用）。
- **原課程**：第 8 講（HW7）用 CartPole 與 Stable-Baselines3 教 MDP、GAE、clip，並在加分題做 domain randomization；hw2 用 mjlab 在 GPU 上訓練輪式機器人跟隨速度指令；final 用 mjlab 訓練 Open Duck Mini，再用 CPU 上的 MuJoCo 與「比訓練更難」的 stress profile（雜訊 ×2、偏差、延遲 0–3 步、馬達參數 ±20%、推力）測試，通過才可以上真機。

## 對我們故事線的建議

- 第 9 講照 Sutton & Barto 的順序，但全部用鴨子：介面（observation、action 每 20 ms）→ reward（拆成幾項，圖上看每一項怎麼隨走路變）→ return 與 $\gamma$ → policy（網路，從 observation 算出關節目標）→ critic 與 advantage（用訓練中存下的 critic 算真實的 $V$ 與 $\hat A$）→ PPO 的 clip（Schulman 的兩張折線）→ 訓練過程（同一次訓練的幾個存檔）。
- 第 10 講照 Peng／Tan 的順序：先讓第 9 講的鴨子在雜訊、延遲、推力下失敗，逐項看哪一項害它倒；再講 domain randomization、很多機器人一起訓練；最後照原課程 final 的做法，用比訓練更難的條件測試，讓讀者自己推。
- 兩講都用自己寫的小 PPO 與環境（CPU、mujoco.rollout），不用 mjlab：這台機器沒有 NVIDIA GPU；寫法不同的地方（沒有 reference motion、用相位時鐘的 reward）在正文明講。
