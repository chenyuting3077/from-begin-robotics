/** Chinese for the figures of lecture 10 of the MuJoCo course; the terms follow docs/zh-glossary.md and docs/research/rl-zh-terms.md. */
import { addZh } from '../../lib/i18n';
import '../rl/zh';

addZh({
  'Perfect-world policy': '理想模擬策略', 'Randomized policy': '隨機化策略',
  push: '推', fallen: '已跌倒',

  // section 1
  'Sensor noise, delay and a push every few seconds': '感測器雜訊、延遲，以及每隔幾秒推一次',
  'The perfect-world duck soon goes down, often before the first push; the randomized one steps and walks on.': '理想模擬的鴨子很快倒下，常常在第一次推之前；隨機化的鴨子跨一步，繼續走。',
  'Both use the mean action of their network, with the noise and delay of training and a push of 0.2 to 0.4 m/s every 2 to 4 s. MuJoCo runs in your browser.': '兩個策略都用網路的平均動作，雜訊與延遲和訓練時相同，每隔 2 到 4 s 推一次，大小 0.2 到 0.4 m/s。MuJoCo 在瀏覽器裡執行。',

  // section 2
  'The perfect-world policy, with one difference from its simulation': '理想模擬策略，加上一項模擬漏掉的差異',
  'sensor noise': '感測器雜訊', delay: '延遲', 'motors −20 %': '馬達 −20%', pushes: '推',
  'added to the simulation': '加進模擬的差異',
  'ducks still up after 20 s, of 32': '20 s 後仍站著的鴨子（共 32 隻）',
  'A delay of one step, 20 ms, is enough to bring the duck down; pushes bring down a third; noise and weaker motors hardly any.': '延遲一步（20 ms）就足以讓鴨子跌倒；推讓三分之一的鴨子跌倒；雜訊與較弱的馬達幾乎不會。',
  'One button at a time; press it again for none. The delay is drawn again each time the duck starts, 0, 1 or 2 steps. The table was measured offline, 32 ducks for 20 s each with the mean action.': '一次只能按一個按鈕；再按一次就全部關掉。每次鴨子重新開始時，延遲重新抽取，為 0、1 或 2 步。表是離線量測的結果，32 隻鴨子用平均動作各走 20 s。',

  // section 3
  'Sixteen ducks with the randomized policy, each with its own motors, masses, joint friction and floor': '16 隻執行隨機化策略的鴨子，馬達、質量、關節摩擦與地板各不相同',
  'One policy has to walk all of them, because the real duck could be any of them.': '同一個策略必須讓每一隻鴨子都能行走，因為真實的鴨子可能是任何一隻。',
  'Each parameter is off by up to 20 % from the model. Nothing else differs: no noise, no delay, no pushes.': '每個參數和模型最多相差 20%。除此之外都相同：沒有雜訊、沒有延遲、沒有推。',

  // section 4
  'One round of training: 512 ducks × 24 steps, each duck with its own numbers': '一輪訓練：512 隻鴨子 × 24 步，每隻鴨子的參數各不相同',
  'A grid of 512 rows, one per duck, and 24 columns, one per step; the shade of a row is the mean servo stiffness of that duck, for illustration. Below, the time one real duck would need for the whole training, against the time the simulation took.': '512 列、24 欄的方格，每列一隻鴨子，每欄一步；每列的深淺代表這隻鴨子伺服的平均剛性，僅供示意。下方比較一隻真實鴨子走完整個訓練需要的時間，以及模擬實際花的時間。',
  'One update learns from all 512 ducks at once, so it cannot fit any one of them.': '一次更新同時從 512 隻鴨子學習，所以無法只適合其中某一隻。',
  'A row is one duck, a column one step of 20 ms; the shade of a row is the mean stiffness of that duck’s servos, drawn for illustration. The times are those of all the training behind the randomized policy, flat ground included.': '每列是一隻鴨子，每欄是 20 ms 的一步；每列的深淺代表這隻鴨子伺服的平均剛性，僅供示意。時間涵蓋隨機化策略背後的全部訓練，包括平地上的訓練。',
  '24 steps of 20 ms': '24 步，每步 20 ms',
  'duck {n}': '第 {n} 隻',
  stiffness: '剛性',
  '{n} million steps of training': '訓練共 {n}00 萬步',
  'one real duck, walking: {n} days': '一隻真實鴨子走完：{n} 天',
  '512 ducks in the simulator: {n} h {n} min': '模擬器裡的 512 隻鴨子：{n} h {n} min',
  '512 ducks in the simulator: {n} min': '模擬器裡的 512 隻鴨子：{n} min',

  // section 5
  'What the policy sees, and when its action arrives': '策略看到什麼，動作何時送到',
  'true left knee angle': '左膝的真實角度', 'what the policy sees': '策略看到的值', 'action sent': '送出的動作', 'action that reaches the motor': '送到馬達的動作',
  'Against time: the true knee angle and the noisy value the policy sees; the knee action sent and the same action arriving later': '對時間作圖：膝關節的真實角度與策略看到的含雜訊數值；送出的膝關節動作，以及較晚送到的同一個動作',
  'The policy never sees the true angle, and its action lands up to two steps late.': '策略從來看不到真實角度，動作最多晚兩步才送到。',
  'The randomized policy with the noise and delay of training. The offset and the delay are drawn again each time the duck starts.': '隨機化策略，雜訊與延遲和訓練時相同。每次鴨子重新開始時，偏差與延遲都重新抽取。',
  angle: '角度', rad: 'rad', now: '現在', '{n} s ago': '{n} s 前',
  'this episode: actions arrive {n} step ({n} ms) late': '這個回合：動作晚 {n} 步（{n} ms）送到',
  'this episode: actions arrive {n} steps ({n} ms) late': '這個回合：動作晚 {n} 步（{n} ms）送到',

  // section 6
  'A push of 0.3 to 0.6 m/s every 2 to 4 s, in a random direction': '每隔 2 到 4 s 朝隨機方向推一次，大小 0.3 到 0.6 m/s',
  'Pushed, the randomized duck steps toward where its body is going.': '被推時，隨機化的鴨子往身體前進的方向跨步。',
  'Harder than in training, with no noise and no delay. Measured offline, 32 ducks for 20 s: 2 stay up with the perfect-world policy, 26 with the randomized one.': '比訓練時更用力，沒有雜訊也沒有延遲。離線量測 32 隻鴨子各 20 s：理想模擬策略有 2 隻站著，隨機化策略有 26 隻。',

  // section 7
  'The exam: harder than training, in another build of MuJoCo': '測驗：比訓練更嚴苛，在另一個版本的 MuJoCo 裡',
  'Beyond its training, the randomized policy keeps some ducks up; the perfect-world policy keeps none.': '超出訓練條件時，隨機化策略仍讓部分鴨子站著；理想模擬策略一隻也沒有。',
  'A duck that falls stays down, marked in red, until the exam starts again after 20 s. The pushes are not drawn here.': '跌倒的鴨子會一直倒著並標成紅色，直到 20 s 後測驗重新開始。這張圖不畫出每次的推。',
  '{n} of 16 still up after {n} s': '16 隻中有 {n} 隻在 {n} s 後仍站著',
  '{n} falls so far among the 16': '16 隻到目前為止共跌倒 {n} 次',

  // section 8
  'Push the duck yourself': '自己推鴨子',
  'push to the left': '往左推', 'push forward': '往前推', 'push backward': '往後推', 'push to the right': '往右推',
  'Each policy can take some pushes and not others; the side is not the same as the back.': '每個策略都承受得住某些推、承受不了另一些；從側邊推和從後方推不一樣。',
  'The arrows are relative to the duck: ↑ pushes it forward, the way it walks, from behind. Sensor noise of training, no delay.': '箭頭以鴨子為準：↑ 從後方往前推，也就是鴨子行走的方向。感測器雜訊和訓練時相同，沒有延遲。',
});
