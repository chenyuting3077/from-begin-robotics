# MuJoCo 第 6 講（reference motion）中文術語：待使用者定案

照 zh-terms skill 查過樂詞網（`scripts/naer.py`，2027-01-02）。其他講的 agent 同時在改 `docs/zh-glossary.md`，所以先放這裡；使用者定案後併進術語表「各講採用」的「MuJoCo 第 6 講」小節。中文頁已經照下表寫。

## 表裡已有、直接沿用

正向／逆向運動學、Jacobian 矩陣、牛頓法、直線搜尋、回溯、權重、誤差、殘差、迭代、線性化、約束（limit 寫限制）、阻尼、乘子、極點、角速度、朝向、四元數、旋轉矩陣、轉置、單位矩陣、影格、座標系、全域座標系（world frame）、機體座標系（body frame）、關節、大腿／小腿、機身（trunk）、質心、姿勢、求解器、局部。

## 要決定的詞

| English | 建議 | 樂詞網查到的 | 理由 |
|---|---|---|---|
| reference motion | 參考動作 (reference motion) | 查無 | 組合詞；課程首頁（`src/lectures/zh.ts`）已用「參考動作」 |
| law of cosines | 餘弦定律 | 餘弦定律（數學） | 高中課本多寫「餘弦定理」；照樂詞網用「定律」 |
| law of sines | 正弦定律 | 查無 | 和餘弦定律成對 |
| isosceles triangle | 等腰三角形 | 等腰三角形（數學、工程圖學） | — |
| damping factor | 阻尼因子 | 阻尼因子（數學、物理－聲學等）；阻尼因數（核能） | 數學領域 |
| damped least squares | 阻尼最小平方法 | 查無 | 組合詞：damping＝阻尼、least squares＝最小平方法 |
| singular (matrix) | 奇異（奇異矩陣） | 奇異矩陣（統計、力學、航空太空）；奇異方陣（數學）；特異矩陣（工業工程） | 多數領域 |
| central difference | 中央差分 | 中央差分（海洋地質）；中心差分（統計） | 台灣數值方法教材多用中央差分；兩者都可，請使用者選 |
| hip / knee / ankle (joint) | 髖關節／膝關節／踝關節；圖上簡寫髖、膝、踝 | 髖關節、膝關節、踝關節（機械、電機、電子工程） | — |
| hip roll (joint) | 髖關節滾轉 | roll＝滾轉（工業工程「滾轉角」） | 和 yaw＝偏航角成組 |
| sole | 腳底 | 蹠；腳底（比較解剖學） | 日常詞，不附英文 |
| joint limit | 關節限制 | 查無 | 組合詞；表中 limit＝限制 |
| zero moment point (ZMP) | 零力矩點 (ZMP) | 查無 | 台灣機器人文獻常見；第 5 講中文版還沒寫，要和它一致 |
| rotation vector | 旋轉向量 | 旋轉向量（力學、電子、電機） | 用在「轉動的軸乘上角度」 |
| Log (of a rotation) | 保留 Log | 查無（logarithmic map） | 和 SLAM 課程一致，符號不譯 |
| lift (of the free foot) | 抬腳高度 | — | 白話；滑桿寫「抬腳高度」 |
| full step / halve the step | 完整的一步／步長減半 | — | 白話 |
| hip pitch / hip yaw (joint) | 髖關節俯仰／髖關節偏航 | pitch＝俯仰（工業工程）；yaw＝偏航 | 和髖關節滾轉成組 |
| backward difference | 後向差分 | 後向差分（數學、力學）；向後差分（統計） | 和第 2 講的後向 Euler 法用字一致 |
| orientation | 姿態 | 定向、方位（多領域） | 表中 pose＝位姿（位置與姿態），這裡只指其中的姿態 |
| sample (a saved moment) | 樣本 | — | 避開 frame＝座標系；原課程 JSON 裡叫 frames |
| support polygon | 支撐多邊形 | 查無 | 組合詞；第 5 講中文版還沒寫，要和它一致 |
| bound（不等式限制） | 邊界 | — | 第 7 講中文版還沒寫，要和它一致 |
| heading | 朝向 | 表中已有（第 24 行「朝向」、第 82 行「航向角」兩個譯名衝突） | 這講用朝向，不寫偏航角；請使用者統一 |
| posture (goal) | 姿勢 | 姿勢（電子計算機、醫學） | 和第 3 講 pose＝姿勢一致，這裡指頭與天線的關節角度 |
