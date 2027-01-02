# 用 MPC 行走：術語表沒有的詞（待使用者定案）

表裡已有、直接沿用的（以 docs/zh-glossary.md 為準）：模型預測控制、零力矩點 (ZMP)、支撐多邊形、線性倒單擺、逆向運動學 (IK)、Jacobian、阻尼最小平方、權重、約束、二次規劃、回授、質心、參考動作、步態、落腳點、擺動腳、壓力中心（第 5 講）。

下表是這講新出現、或用法和前幾講不同的詞。「暫用」是 text.zh.mdx 和 zh.ts 目前寫的，使用者定案後才寫進 `docs/zh-glossary.md`。樂詞網的結果要用 `scripts/naer.py` 查過再填；這輪只列出候選。

| 英文 | 暫用 | 樂詞網 | 理由 |
|---|---|---|---|
| position motor / position servo | 位置控制馬達 | 待查（servo motor＝伺服馬達） | 正文強調「給角度」，用「位置控制」說明做法 |
| floating base | 浮動基座 | 待查 | 機器人文獻常用；正文定義為軀幹在世界中的位置與朝向 |
| centre of pressure (CoP) | 壓力中心 | 待查；第 5 講中文版已用 | 沿用第 5 講 |
| torque limit | 力矩上限 | 待查 | 白話組合 |
| inverse dynamics | 逆向動力學 | 待查 | 與「逆向運動學」成對 |
| inertial measurement unit (IMU) | 慣性測量單元 | 待查 | 常見譯名 |
| root mean square | 均方根 | 待查 | 常見譯名 |
| re-anchoring（落腳點跟著腳移） | 讓落腳點跟著腳 | — | 白話，不給術語 |
| shove | 推一把 | — | 沿用第 7 講 |
| roll (of the sole) | 滾轉 | 待查 | 與 hip roll 同字 |
| walk in place | 原地踏步 | — | 日常用語 |
