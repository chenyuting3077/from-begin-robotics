# MuJoCo 第 8 講（用 MPC 行走）中文術語：待使用者定案

照 zh-terms skill 查過樂詞網（`python3 scripts/naer.py`，2027-01-02），來源是 `text.mdx` 與 `Stage.astro`、`panels.ts` 的圖上字串。使用者不在，「暫用」是中文版先用的譯名；定案後才寫進 `docs/zh-glossary.md`。

## 表裡已有、或前幾講已用，直接沿用

| English | 暫用 | 依據 |
|---|---|---|
| model predictive control (MPC) / zero moment point (ZMP) / linear inverted pendulum | 模型預測控制／零力矩點／線性倒單擺 | 第 7 講 `mpc-zh-terms.md` |
| inverse kinematics (IK) | 逆向運動學 | 表；樂詞網（電子、電機） |
| Jacobian | Jacobian 矩陣 | 表（12-26 定案） |
| damped least squares | 阻尼最小平方法 | 第 6 講 `reference-motion-zh-terms.md` |
| iteration (of IK) | 迭代 | 表（12-26 定案）；避免「疊代」 |
| quadratic program (QP) | 二次規劃；solve the QP 寫「求解二次規劃問題」 | 表；樂詞網（工業工程、電子計算機、統計） |
| proportional-derivative (PD) control | 比例微分控制，簡稱 PD 控制 | 表（MuJoCo 第 1 講）；樂詞網（材料科學、機械） |
| inertial measurement unit (IMU) | 慣性測量單元 | 表（12-26 定案）；避免「慣性量測單元」 |
| centre of mass | 質心 | 表（12-30 定案） |
| torque | 力矩 | 表（12-30 定案）；避免「扭矩」 |
| stiffness / damping | 剛性／阻尼 | 表（12-30 定案） |
| quaternion | 四元數 | 表 |
| weight | 權重 | 表 |
| constraint | 約束 | 表 |
| solver | 求解器 | 表 |
| time step | 時間步長 | 表 |
| tilt | 傾斜 | 表 |
| prediction | 預測 | 表 |
| reference motion | 參考動作 | 第 6 講 |
| orientation | 姿態 | 第 6 講 |
| gait | 步態 | 第 5 講；樂詞網（電機、電子） |
| sole | 腳底 | 第 5、6 講；日常詞，不附英文 |
| stance foot / swing foot | 支撐腳／擺動腳 | 第 5 講；樂詞網 support leg＝支撐腳（機械、電機），swing leg 查無 |
| single support / double support | 單腳支撐／雙腳支撐 | 第 5、7 講；樂詞網查無，組合詞 |
| step length | 步長 | 表（第 5 講）；樂詞網（數學、電機） |
| lift (swing height) $H$ | 抬腳高度 | 第 6 講；白話 |
| centre of pressure (CoP) | 壓力中心 | 第 5 講；樂詞網（物理學等多領域一致） |
| time constant | 時間常數 | 第 5 講；樂詞網（通訊工程等多領域一致） |
| angular momentum | 角動量 | 第 5 講；樂詞網（航空太空、數學） |
| weighted average | 加權平均 | 第 5 講；樂詞網（物理學、化學） |
| sway (side to side) | 左右擺動 | 第 5 講；白話 |
| shove | 推一把（動詞「推」） | 第 7 講；白話 |
| fall | 倒下 | 第 7 講；白話 |
| support polygon / margin | 支撐多邊形／裕度 | 第 5 講 |

## 要決定的詞

| English | 出現位置 | 表裡已有／查到的譯名與來源 | 暫用 | 爭議點 |
|---|---|---|---|---|
| position motor | 第 1 節（加粗）、圖的方塊 | position servo 查無；position control＝位置控制（電子計算機、電力工程、農業機械）；servo motor＝伺服馬達（電子計算機、測量學等） | 位置控制馬達 | 可改「位置伺服馬達」；「the servo」寫伺服馬達 |
| floating base | 第 3 節（加粗） | 浮動基座（機械工程） | 浮動基座 | 表裡 base＝機身（MuJoCo 第 1 講，指機器人本體）；這裡是 IK 變數「軀幹的位置與朝向」，用浮動基座；base pose 寫「基座位姿」 |
| foothold | 第 1 節（加粗）起、圖說、按鈕 | 踏腳點（航空太空、機械工程）；梯座（海事） | 落腳點 | 第 5、7 講中文版已用「落腳點」9 次，未進表；樂詞網是「踏腳點」。暫用落腳點求一致，請使用者選 |
| torque limit | 第 1、2 節 | 扭矩限界（機械工程） | 力矩上限 | 表定 torque＝力矩、不用扭矩；clamp 的滑桿已用「上限」；組合詞 |
| inverse dynamics | 第 2、4 節（`mj_inverse`） | 查無；inverse kinematics＝逆向運動學（電子、電機）；dynamics＝動力學（數學、航空太空） | 逆向動力學 | 組合詞，和逆向運動學成對 |
| root mean square | 第 5 節 | 均方根（物理學－聲學、土木工程、海洋科技）；根均方（電子計算機） | 均方根 | — |
| low-pass filter(ed) | 第 5 節 | 低通濾波器（通訊工程、航空太空等一致） | 低通濾波器；filtered speed 寫「經低通濾波的速度」 | — |
| heading | 第 3 節 | 表第 24 行「朝向」（LiDAR 第 14 講，使用者定案）；表第 82 行「航向角」（第 15 講）；heading angle＝航向角（海洋科技、造船、機械） | 朝向 | 表內兩個譯名衝突（第 6 講已提）；這講照第 6 講用「朝向」，請使用者統一 |
| roll (of the sole) | 第 3 節收合區 | roll angle＝滾轉角（航空太空、力學、機械）；滾動角（電子工程）；側滾角（軍語） | 滾轉 | 和第 6 講「髖關節滾轉」一致 |
| walk in place | 第 2 節、第 5 節 | stepping in place 查無 | 原地踏步 | 日常用語，不附英文 |
| state estimator | 第 6 節 | 狀態估計器（電子計算機、電子、電機）；狀態估計量（數學）；狀態估算器（機械） | 狀態估計器 | 表有 state estimation＝狀態估計，成對 |
| trunk | 第 3 節起、圖說 | 軀幹（工業工程、獸醫學） | 軀幹 | 表裡 base＝機身；原文這講用 trunk，照譯軀幹 |
| contact point | 第 1、4 節 | 接觸點（航空太空、電力工程） | 接觸點 | — |
| lag (of the knee / body) | 第 2、4 節 | time lag＝時滯（數學、工業工程）；lag＝落後（氣象、航空太空） | 白話「落後」（落後約 40 ms） | 「時滯」偏控制理論，正文是量到的延遲，用白話 |
| simulated time / real time | 圖上讀數、第 6 節 | 模擬時間（電子計算機）；即時（多領域） | 模擬時間；「比實際時間快 10 倍」 | 「即時」指 live；「真實時間」含「實時」兩字，會被 check-lecture 擋下，改用「實際時間」 |
| world (goals are places in the world) | 第 3 節 | world coordinate＝世界坐標（電子計算機、電子）；表 global frame＝全域座標系 | 白話「世界中的位置」；要座標系時寫全域座標系 | — |
| pose (measured pose, base included) | 第 3 節 | 表 pose＝位姿（SLAM）；pose（站姿）＝姿勢（MuJoCo 第 3 講） | 機器人整體寫「姿勢」；base pose 寫「基座位姿」 | 一詞兩譯，依指的是關節角度加基座，或只有位置與姿態 |
| inner / outer edge (of the sole) | 第 4 節、圖說 | — | 內緣／外緣 | 白話 |
| strip (where MPC may put $p$) | 第 4 節、圖說 | — | 白話「允許範圍（長條）」 | 白話，不自創術語 |
| re-plan / re-anchor footholds | 第 5 節 | — | 重新規劃／讓落腳點移到腳落下的位置 | 白話，不給術語 |
| catch (a shove) | 第 6 節、圖說 | — | 接住 | 白話 |
| mesh | 第 6 節收合區 | 未查 | 網格模型 | 只出現一次，可改白話「外形模型」 |
| loop (control) | 各節 | 樂詞網 loop＝迴路 | 迴路 | 表裡 loop＝流程 是 LiDAR 講的系統流程義；這講是控制迴路 |
| planned / plan | 各節與圖 | — | 形容詞 planned 寫「規劃的」，名詞 plan 寫「計畫」 | 中文版與圖一致 |
