# 第 5 講的規劃筆記與實測數字

給 `docs/mujoco-course.md` 用的材料；其他 agent 同時在改那份文件，所以先寫在這裡，之後由主對話合併。

## 這講交出什麼（改寫後）

- 線性倒單擺 $\ddot c = \omega^2(c-p)$ 與它的 DCM $\xi = c + \dot c/\omega$：$\dot\xi = \omega(\xi-p)$，質心跟著 $\dot c = \omega(\xi-c)$。
- $\xi$ 是未來 ZMP 的加權平均（權重 $\omega e^{-\omega(s-t)}$）：第 7 講「要往前看」的理由，時間常數 $1/\omega$ = 0.14 s。
- 每步重複時 $\xi$ 領先撐著的腳 $d = L/(e^{\omega T}-1)$；偏離計畫的 $\xi$ 每步放大 $e^{\omega T}$ 倍，所以計畫本身不穩，要第 7 講的回授。
- 擺動腳的 $s = 3u^2-2u^3$、$z = 16Hu^2(1-u)^2$。

## 數字（`src/lectures/walking/gait.ts`，`npx tsx` 算）

都用原課程的預設步態（`WalkConfig`：$T_s$ 0.17 s、$T_d = 0.2T_s$ = 0.034 s、$h$ 0.20 m、抬腳 4 cm），圖上的步長改成 4 cm（原課程 2 cm），腳印才不重疊。

- $\omega$ = 7.00 s⁻¹，$1/\omega$ = 0.143 s，$T$ = 0.204 s，$e^{\omega T}$ = 4.17。
- 步長 4 cm 時 $d$：沒有雙腳支撐的公式給 1.26 cm；`gait.ts` 含雙腳支撐時 ZMP 等速滑到下一隻腳，算出 1.42 cm（每步開頭質心在撐著的腳後 1.63 cm，結束時在舊腳前 2.37 cm）。
- 左右：兩腳中心距 $S$ = 16 cm。沒有雙腳支撐時 $\xi_0 = (S/2)\tanh(\omega T/2)$ = 4.9 cm。含雙腳支撐的最大擺幅：$T_s$ 0.10 / 0.17 / 0.25 / 0.40 s → 0.79 / 1.67 / 2.78 / 4.65 cm。
- 起始速度差 1% 時，質心約 0.9 s 後離 ZMP 超過 10 cm（第 8 節的圖）。
- 等速擺動腳落地時前進 0.47 m/s、往下 0.94 m/s（$4H/T_s$）；平滑曲線中間的前進速度是平均的 1.5 倍。

## 對照實驗

這講的「因為」都是推導（式子），沒有用模擬解釋的現象，所以沒有要拿掉原因重跑的實驗。第 10 節「單腳時間越長擺幅越大」由 $\tanh(\omega T/2)$ 推得，並用上面的擺幅數字核對（含雙腳支撐也成立）。

## 拿掉的內容

見 `docs/research/walking-draft.md` 的「從現有講義拿掉的內容與理由」。rimless wheel 一節連同 `wheelPanel.ts` 刪除；`mujoco-course.md` 的職責表寫的「支撐相、線性倒單擺、ZMP、擺動腳」不變，可加上 DCM。

## 和其他講的銜接

- 第 7 講（`mpc`）的規劃寫「第 7 講會用到第 5 講的倒單擺」：這講給了 $\dot\xi = \omega(\xi-p)$、ZMP 留在 support polygon 內、以及 $\xi$ 是未來 ZMP 的平均，正好是 MPC 往前看的理由；第 8 節結尾預告「量 $\xi$、在 support polygon 內移動 $p$、同時看接下來幾步」由第 7 講做。
- 第 6 講（`reference-motion`）開頭寫「planned the walk: where the body is, and where the feet are」，和第 10 節結尾一致。

## 和原課程不同的地方

- 課程的 $T$ 是兩步（$T = 2(T_s + T_d)$），這講的 $T$ 一律是一步。
- $T_d = 0.034$ s 來自 Placo 的 `double_support_timesteps()`：round(0.18 × 10) = 2 格 × 0.017 s，不是 0.18 × 0.17 = 0.0306 s。
- 課程用 Placo 解最佳化規劃質心；這講的圖用閉式解。雙腳支撐期間 $p$ 等速滑到下一隻腳，是我們自己的假設。
- 擺動腳的 $s = 3u^2 - 2u^3$、$z = 16Hu^2(1-u)^2$ 是課程的教學曲線，Placo 的擺動軌跡不同。
