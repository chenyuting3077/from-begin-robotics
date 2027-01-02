# 第 9、10 講 RL：中文用語提議（待使用者定案）

`docs/zh-glossary.md` 已有、照用的：強化學習、策略 (policy)、獎勵、保留 critic、激活函數、標準差、機率密度、類神經網路、正規化、模擬器、雜訊、偏差、力矩、權重、阻尼係數、陀螺儀、摩擦係數。

下表是表裡沒有、這兩講要用的詞。「查證」欄寫「未查」的，是還沒用 `scripts/naer.py` 查過樂詞網，定案前要查。

| 英文 | 提議 | 其他候選 | 理由 | 查證 |
|---|---|---|---|---|
| observation | 觀測（第一次附 observation） | 觀察值 | 和「觀測雜訊」一致 | 未查 |
| action | 動作 | 行動 | 指關節目標，口語「動作」不會誤解 | 未查 |
| agent / environment | 代理人（agent）／環境 | 智能體 | 「智能體」是中國用語 | 未查 |
| episode | 回合（episode） | 保留 episode | 一次從站立開始的嘗試 | 未查 |
| return | 回報（return） | 報酬 | 避免和「獎勵」混淆 | 未查 |
| discount rate | 折扣率 | 折現率 | 「折現」偏財務 | 未查 |
| stochastic policy | 隨機策略 | | | 未查 |
| exploration | 探索 | | | 未查 |
| state-value function | 狀態價值函數 | 狀態值函數 | | 未查 |
| actor | 保留 actor | 演員 | 和表裡「保留 critic」一致 | — |
| asymmetric actor–critic | 非對稱 actor–critic | | | 未查 |
| TD error | 時間差分誤差（TD error） | | | 未查 |
| advantage | 優勢（advantage） | 優勢函數 | | 未查 |
| GAE | 廣義優勢估計（GAE） | | | 未查 |
| probability ratio | 機率比 | | | 未查 |
| clipped surrogate objective | 截斷的代理目標 | 剪裁代理目標 | clip 譯「截斷」，和 clip range 一致 | 未查 |
| clip range | 截斷範圍 | | | 未查 |
| entropy / entropy bonus | 熵／熵獎勵 | | | 未查 |
| epoch / minibatch | 保留 epoch／小批次 | 回合 | 「回合」已給 episode | 未查 |
| ELU | 指數線性單元（ELU） | | | 未查 |
| observation normalization | 觀測正規化 | | | 未查 |
| position servo | 位置伺服 | | | 未查 |
| gait clock | 步態時鐘 | | 自訂說法，無標準譯名 | — |
| encoder / IMU | 編碼器／慣性測量單元（IMU） | | IMU 照表 | 未查 |
| domain randomization（第 10 講） | 領域隨機化（domain randomization） | 域隨機化 | | 未查 |
| latency / delay（第 10 講） | 延遲 | 延時 | | 未查 |
| push（第 10 講） | 推 ／推力 | | | — |
| sim-to-real（第 10 講） | 模擬到實機（sim-to-real） | | | 未查 |
| proximal policy optimization (PPO) | 近端策略最佳化（PPO） | 保留 PPO | 第 9 講中文版用；「最佳化」照表，不用「優化」 | 未查 |
| neuron / layer | 神經元／層 | | 第 9 講中文版用 | 未查 |
| roll (angle) | 滾轉角 | 橫滾角 | 和表裡 yaw＝偏航角成對 | 未查 |
| trunk（鴨子的身體） | 機身 | 軀幹 | 沿用表裡 base＝機身，全課程一致 | — |
| point mass | 質點 | | 第 9 講中文版用 | 未查 |
| linear velocity | 線速度 | | 第 9 講中文版用 | 未查 |
| encoder | 編碼器 | | 表裡 IMU 已定案為慣性測量單元，上面「慣性量測單元」的提議不用 | 未查 |
| normal distribution | 高斯分布 | 常態分布 | 「常態分布」在表的避免清單 | 照表 |
