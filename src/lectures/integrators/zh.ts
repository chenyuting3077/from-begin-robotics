/** Chinese for the figures of lecture 2 of the MuJoCo course; the terms follow docs/zh-glossary.md. */
import { addZh } from '../../lib/i18n';
import '../zh';

addZh({
  'Forward Euler': '前向 Euler 法', 'Explicit midpoint': '顯式中點法', RK4: 'RK4', 'Backward Euler': '後向 Euler 法',
  'Loading the simulation…': '模擬載入中…', 'The simulation could not start. Reload the page, or try another browser.': '模擬無法啟動。請重新載入頁面，或改用其他瀏覽器。',
  'Time step 5 ms': '步長 5 ms', 'Time step 20 ms': '步長 20 ms', 'speed of the calf (rad/s)': '小腿的角速度 (rad/s)', 'speed that the torque uses': '力矩使用的角速度', 'Speed of the calf over time, and the speed that its torque uses': '小腿的角速度隨時間的變化，以及力矩使用的角速度',
  'uses the speed of {n} ms ago · {n} steps': '使用 {n} ms 之前的角速度 · 已計算 {n} 步', 'uses the speed of now · {n} steps': '使用當下的角速度 · 已計算 {n} 步',
  before: '修正前', 'smaller step': '縮小步長', 'MuJoCo computes the torque': '由 MuJoCo 計算力矩', 'after step 1': '第一步之後', 'after step 2': '第二步之後', wheel: '輪子的角速度', program: '我們的程式', 'reads 10': '讀到 10', 'torque −10 Nm': '力矩 −10 Nm',
  'The first two steps. The wheel turns at 10 rad/s. In step 1 the program reads 10 and the wheel ends at minus 1. In step 2 the program still reads 10, not minus 1, so the torque is the same and the wheel ends at minus 12.': '前兩步。輪子的角速度是 10 rad/s。第一步，程式讀到 10，輪子變成 −1。第二步，程式讀到的還是 10，不是 −1，所以力矩相同，輪子變成 −12。',
 
  Forces: '力', Acceleration: '加速度', Velocity: '速度', Position: '位置', integrate: '積分', 'new state → new forces, next time step': '新的狀態 → 新的力，進入下一步',
  'Forces give acceleration. Integrating acceleration gives velocity, and integrating velocity gives position. The new state determines the next forces.': '力決定加速度，加速度積分得到速度，速度積分得到位置。新的狀態決定下一步的力。',
  'step 0.5 ms (reference)': '步長 0.5 ms（基準）', 'step {n} ms': '步長 {n} ms', error: '誤差', 'Time step': '時間步長', 'angle of the calf (°)': '小腿的關節角度 (°)', 'motor torque of the calf (Nm)': '小腿馬達的力矩 (Nm)', 'dashed: target': '虛線：目標', '10 times slower': '放慢 10 倍', '10 times slower; time across, in ms': '放慢 10 倍，橫軸是時間 (ms)',
  'Angle and motor torque of the calf over time, with the chosen time step and with a step of 0.5 ms. The area between the two angles is the error': '小腿的角度與馬達力矩隨時間的變化，比較所選的步長與 0.5 ms。兩條角度曲線之間的面積是誤差',
  'Speed of the wheel (rad/s)': '輪子的角速度 (rad/s)', 'Speed of the wheel over time, step by step, next to the exact speed': '輪子的角速度隨時間逐步變化，並附上精確值',
  'Wide grey line: the exact speed': '灰色粗線：精確的角速度', 'time (ms)': '時間 (ms)', 'Torque from the speed of one step ago': '力矩用一步之前的角速度', stops: '停下來', 'overshoots, then stops': '越過零，再停下來', grows: '越來越大',
  'Residual r against the guess': '殘差 r 與猜測值的關係', Guess: '猜測值', Residual: '殘差', guess: '猜測值', 'residual r': '殘差 r', 'next guess': '下一個猜測值', 'Next guess': '下一個猜測值', 'Start again': '重新開始',
  'Residual as a function of the guess. The tangent at the current guess crosses zero at the next guess': '殘差隨猜測值的變化。目前猜測值的切線與零相交的位置，就是下一個猜測值',
  'Largest energy error of a swinging leg over 2 s (J)': '腿擺動 2 s 內的最大能量誤差 (J)', 'Energy error against time step on log axes, for four methods': '四種方法的能量誤差與時間步長，兩軸為對數刻度',
  'A leg swings without motors': '沒有馬達時，腿自由擺動', 'The swinging leg, one copy per method': '擺動的腿，每種方法一條',
  'Energy change since the start (J)': '能量變化，與開始時相比 (J)', 'Energy error of each method over time': '每種方法的能量誤差隨時間的變化', 'Methods, largest change (J)': '方法與最大的能量變化 (J)', failed: '失敗',
  'One step of Forward Euler': '前向 Euler 法的一步', time: '時間', 'one number of the state, such as a joint speed': '狀態中的一個數值，例如角速度', 'next step': '下一步', 'slope f(xₖ)': '斜率 f(xₖ)', 'right result': '正確的結果',
  'One step of Forward Euler. From the state now, a straight line follows the slope at the start for one time step. The right result is a curve that bends away, and the gap at the end of the step is the error. The next step starts from the end of the line.': '前向 Euler 法的一步。從現在的狀態開始，沿著起點的斜率直線前進一個時間步長。正確的結果是逐漸彎曲的曲線，這一步結束時兩者的差距就是誤差。下一步從直線的終點開始。',
  '{n} slope': '{n} 個斜率', '{n} slopes': '{n} 個斜率', 'lands at {n}': '落在 {n}', 'exact {n}': '精確值 {n}', start: '起點', 'lands outside': '落在圓外', Exact: '精確', position: '位置', velocity: '速度', 'lands inside': '落在圓內',
  'One step of Forward Euler, midpoint and RK4 on the same curve. Forward Euler uses one slope and reaches 2.000, explicit midpoint uses two and reaches 2.500, RK4 uses four and reaches 2.708. The exact value is 2.718.': '前向 Euler 法、中點法與 RK4 在同一條曲線上各走一步。前向 Euler 法用一個斜率，到達 2.000；中點法用兩個，到達 2.500；RK4 用四個，到達 2.708。精確值是 2.718。',
  'Speed of the wheel over two steps of 33 ms. Forward Euler goes from 10 to minus 20 to 40 rad/s. Backward Euler goes from 10 to 2.5 to 0.6 rad/s, towards zero like the exact speed.': '輪子的角速度，兩步、每步 33 ms。前向 Euler 法從 10 變成 −20，再變成 40 rad/s。後向 Euler 法從 10 變成 2.5，再變成 0.6 rad/s，和精確值一樣趨近零。',
  'One step on the circle. Forward Euler uses the slope at the start and lands outside. Backward Euler uses the slope at the end point and lands inside.': '在圓上走一步。前向 Euler 法使用起點的斜率，落在圓外。後向 Euler 法使用終點的斜率，落在圓內。',
  'Phase plane: Forward Euler spirals outward, Backward Euler spirals inward, the exact motion is a circle': '速度對位置的圖：前向 Euler 法向外螺旋，後向 Euler 法向內螺旋，精確的運動是一個圓',
});
