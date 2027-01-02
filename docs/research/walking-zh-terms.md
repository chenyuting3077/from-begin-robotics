# 第 5 講（走路規劃）中文術語：待使用者定案

照 zh-terms skill 查過樂詞網（`python3 scripts/naer.py`，2027-01-02）。其他 agent 同時在改 `docs/zh-glossary.md`，所以先列在這裡；中文版暫用「建議」欄，使用者定案後再寫進術語表的「各講採用」。

表裡已有、直接沿用的：質心、力矩、倒單擺、步長、回授、極點、時間步長、狀態、線性化、阻尼。

## 要決定的詞

| English | 出現位置 | 樂詞網結果 | 建議 | 爭議點 |
|---|---|---|---|---|
| single support / double support | 第 2 節、圖的標籤 | 查無 | 單腳支撐／雙腳支撐 | 白話組合詞 |
| stance foot / swing foot | 第 2、9 節 | stance、swing leg 查無 | 支撐腳／擺動腳 | `mujoco-course.md` 已用「支撐腳」「擺動腳」 |
| support polygon | 第 4 節 | 查無 | 支撐多邊形 | 組合詞 |
| convex hull | 第 4 節 | 凸包（數學、電子計算機、工業工程）；凸殼（經濟、地理） | 凸包 | — |
| pressure | 第 3 節 | 壓力（物理等多領域） | 壓力 | — |
| centre of pressure (CoP) | 第 3 節 | 壓力中心（物理學、力學） | 壓力中心 | — |
| zero moment point (ZMP) | 第 3 節起 | 查無 | 零力矩點 | 組合詞，依表 torque／moment＝力矩；之後只寫 ZMP |
| linear inverted pendulum model (LIPM) | 第 5 節 | 查無 | 線性倒單擺模型 | 依表 inverted pendulum＝倒單擺 |
| angular momentum | 第 5 節 | 角動量（航空太空、核能、天文） | 角動量 | — |
| divergent component of motion (DCM) | 第 6 節起 | divergent＝發散（天文、電機） | 運動的發散分量 | 組合詞；之後只寫 DCM |
| capture point | 第 6 節 | 查無 | 捕捉點 | 組合詞；也可保留英文，請使用者選 |
| time constant | 第 7 節 | 時間常數（數學、通訊工程等） | 時間常數 | — |
| weighted average | 第 3、4、7 節 | 加權平均（物理學、化學） | 加權平均 | — |
| margin (of the support polygon) | 第 4 節 | stability margin＝穩定裕度（電子計算機、電機）、穩度餘裕（造船） | 裕度 | 表裡 margin 另有「安全距離」（第 16 講障礙物），這裡是到邊的距離、可為負，用「裕度」分開 |
| outward unit normal | 第 4 節 | unit normal＝單位法向量（數學）；outward normal＝外向法線（機械） | 朝外的單位法向量 | 「外向法線」是線不是向量，改用白話加數學名詞 |
| gait | 圖說、頁面 | 步態（電機、電子） | 步態 | — |
| ankle / heel / toe / sole | 第 3 節、圖 | 足踝、足跟（工業工程）；toe 無對應 | 腳踝／腳跟／腳尖／腳底 | 日常用詞，不附英文 |
| lift-off / landing | 第 9 節、圖 | lift-off＝升離、起飛（航太） | 離地／落地 | 白話 |
| sway | 第 10 節 | 橫移（海事）、搖擺（舞蹈） | 左右擺動 | 白話 |
| smooth (path) / constant speed | 第 9 節、按鈕 | — | 平滑／等速 | 白話 |
| step error (of an integrator) | 第 6 節收合區 | — | 每一步的誤差 | 白話 |
| mode (of a linear ODE) | 第 6 節、圖 | 未查；表內 mode＝眾數（統計）是另一個意思 | 模態 | 待查樂詞網；不採時改白話「兩個部分」 |
| hyperbolic tangent | 第 10 節 | 未查 | 雙曲正切 | 待查樂詞網（數學） |
| support phases | 第 2 節 | — | 支撐階段 | 組合詞，不附英文 |
| periodic gait | 第 7 節 | — | 每一步都相同的走法／週期性步態 | 標題用白話 |
| instantaneous capture point | 第 6 節 | — | 瞬時捕捉點 | 「瞬時」為組合 |
