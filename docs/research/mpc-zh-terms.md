# 第 7 講 MPC：術語表沒有的詞（待使用者定案）

表裡已有、直接沿用的：倒單擺、二次規劃、滾動時域、成本函數／成本、剩餘成本、權重、零階保持、Lagrange 乘子、梯度、約束（constraint）、不等式、Riccati 方程式、回授、求解器、增益、目標。clip 照表改白話（「拉回最近的可行點」）。

下表是這講新出現的詞。「暫用」是 text.zh.mdx 和 zh.ts 目前寫的，使用者定案後才寫進 `docs/zh-glossary.md`。出處都來自 `scripts/naer.py`。

| 英文 | 暫用 | 樂詞網 | 理由 |
|---|---|---|---|
| model predictive control (MPC) | 模型預測控制 | 模型預測控制（電子、電機） | 一致 |
| zero moment point (ZMP) | 零力矩點 | 查無；moment＝力矩（舞蹈、測量、機構）／矩 | 組合詞，機器人文獻常用；正文多用縮寫 ZMP |
| support polygon | 支撐多邊形 | 查無；support＝支撐（礦冶）／支座；polygon＝多邊形（數學） | 組合詞 |
| linear inverted pendulum | 線性倒單擺 | 查無；inverted pendulum 表內已有「倒單擺」 | 組合詞 |
| single / double support | 單腳支撐／雙腳支撐 | 查無 | 白話組合 |
| horizon (prediction horizon) | 預測時域 | prediction horizon 查無；horizon＝計畫期（生產自動化）／水平；receding horizon 表內是「滾動時域」 | 和「滾動時域」同用「時域」 |
| look-ahead time | 往前看的時間 | 查無（結果 16 筆無此義） | 沿用第 4 講中文版的用字 |
| terminal cost | 終端成本 | 終點成本（電機）；終端機成本（電力） | 「終端」和「成本」沿用表內 cost；「終點成本」亦可，待定 |
| stage cost | 各步成本 | 查無 | 正文未加粗，只在用語筆記出現 |
| plan / input sequence | 計畫／輸入序列 | input sequence＝輸入序列（電子計算機、電子、機械、電機）；plan＝計畫（管理、電子計算機） | 一致 |
| optimal | 最佳的 | 最佳的（數學）；最佳（電子計算機） | 一致 |
| interior-point method | 內點法 | interior point＝內點（數學）；interior point method＝內在點法（經濟學） | 採數學「內點」加「法」 |
| outward unit normal | 向外的單位法向量 | unit normal＝單位法向量（數學）；outward normal＝外向法線（機械） | 採數學 |
| convex | 凸 | 凸（數學、電子計算機） | 一致 |
| saddle (point) | 鞍形／鞍點 | 鞍點（數學等） | 一致 |
| hyperbolic cosine / sine | 雙曲餘弦／雙曲正弦 | 雙曲餘弦、雙曲正弦（數學） | 一致 |
| lower triangular | 下三角 | 下三角形矩陣（數學）；下三角矩陣（經濟、統計） | 採較短的「下三角矩陣」 |
| block diagonal | 區塊對角 | 分塊對角方陣／矩陣（數學、電機）；方塊對角矩陣（電子計算機） | 待定：數學用「分塊對角」，表內 block 若另有譯法以表為準 |
| slack variable（說明內點法時） | 鬆弛變數 | 鬆弛變量；附加變數（數學）；惰變數（工業工程） | 正文未用，只在本筆記 |
| disturbance | 擾動 | 擾動（氣象、航太、生態）；干擾（生產自動化、數學） | 採「擾動」 |
| shove（外力推一把） | 推一把 | — | 白話；第 5 講把 $p$ 叫 push，外力改用 shove 避免撞名，中文用「推一把」對「地面推的點」 |
| fall (criterion) | 倒下 | — | 白話，正文定義為 $|c-p| > h\tan30°$ |
