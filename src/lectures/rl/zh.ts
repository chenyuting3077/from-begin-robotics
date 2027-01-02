/** Chinese for the figures of lecture 9 of the MuJoCo course; the terms follow docs/zh-glossary.md and docs/research/rl-zh-terms.md. */
import { addZh } from '../../lib/i18n';
import '../zh';

addZh({
  'Loading MuJoCo…': '載入 MuJoCo…',
  'The simulation could not start. Reload the page, or try another browser.': '模擬無法啟動。請重新整理頁面，或改用其他瀏覽器。',
  '↻ drag to turn': '↻ 拖動可旋轉',
  '{n} m forward, {n} falls': '前進 {n} m，跌倒 {n} 次',
  '{n} m forward, {n} fall': '前進 {n} m，跌倒 {n} 次',
  '{n} s': '{n} s',

  'The same network before and after training, in MuJoCo in your browser': '同一個網路在訓練前後的表現（在瀏覽器裡以 MuJoCo 執行）',
  'Before training': '訓練前', 'After training': '訓練後',
  'Before training the duck falls within a second; after training it walks.': '訓練前，鴨子不到一秒就跌倒；訓練後，鴨子會走。',
  'Before training, each action is drawn at random around the mean the network gives, as in training; with the mean alone the untrained duck just stands. After training, the duck uses the mean.': '訓練前，每個動作都和訓練時一樣，在網路給的平均附近隨機抽出；只用平均的話，未訓練的鴨子只會站著。訓練後，鴨子直接用平均。',

  'Every 20 ms the policy turns what the duck senses into targets for its leg joints': '每 20 ms，策略把鴨子感測到的數值變成腿部關節的目標',
  'in training and in use': '訓練與使用時', 'training only': '只在訓練時',
  'The loop: the policy sends target angles to the motors in MuJoCo, which send back the observation and a reward; in training the steps of 512 ducks go to the return, the critic and the PPO update, which changes the policy': '迴路：策略把目標角度送給 MuJoCo 裡的馬達，MuJoCo 送回觀測與獎勵；訓練時，512 隻鴨子的每一步依序送往回報、critic 與 PPO 更新，由 PPO 更新改變策略',
  'policy π_θ': '策略 π_θ', 'motors and MuJoCo': '馬達與 MuJoCo', 'reward r': '獎勵 r',
  '512 ducks × 24 steps': '512 隻鴨子 × 24 步', 'return G': '回報 G', 'critic V, advantage': 'critic V、優勢', 'PPO update': 'PPO 更新',
  'action:': '動作：', '10 numbers': '10 個數', 'observation:': '觀測：', '39 numbers': '39 個數',
  'Nobody tells the policy how to walk: it only sees 39 numbers and chooses 10, one target per leg joint.': '沒有人教策略怎麼走：策略只看到 39 個數，再選出 10 個數，每個腿部關節一個目標。',
  'A green number is the section that explains the block.': '綠色數字是說明這個方塊的節次。',

  'The reward, term by term, averaged over about the last half second': '獎勵的每一項，取最近約半秒的平均',
  'Bars: the terms of the reward averaged over about the last 25 steps, and their sum': '長條：獎勵的各項與總和，取最近約 25 步的平均',
  'speed tracking': '速度追蹤', 'no turning': '不轉向', 'gait clock': '步態時鐘', upright: '直立',
  'hip pose': '髖關節姿勢', 'smooth actions': '動作平順', torque: '力矩', fall: '跌倒', 'sum r': '總和 r',
  'Walking well scores on every term at once; a fall costs 2 and ends the episode.': '走得好，每一項同時得分；跌倒扣 2，並結束這個回合。',
  'The outline of a bar is the most its term can give. The reward comes every 20 ms; the bars average about the last 25 steps.': '長條的外框是這一項最多能給的分數。獎勵每 20 ms 給一次；長條是最近約 25 步的平均。',

  'The policy network at work: brighter is a larger value (for the inputs, a larger size either way)': '運作中的策略網路：越亮代表數值越大（輸入看絕對值，不分正負）',
  observation: '觀測', 'mean action': '平均動作', 'action drawn': '抽出的動作', '±2σ': '±2σ',
  'The network: 39 inputs, two layers of 128 neurons, 10 outputs, with the range of the random tries around each output': '網路：39 個輸入、兩層各 128 個神經元、10 個輸出，每個輸出周圍標出隨機嘗試的範圍',
  'gyroscope, gravity': '陀螺儀、重力', 'joint angles': '關節角度', 'joint speeds': '關節速度', 'previous action': '上一個動作', 'command, clock': '指令、時鐘',
  'layer 1': '第 1 層', 'layer 2': '第 2 層', action: '動作',
  'L hip yaw': '左髖偏航', 'L hip roll': '左髖滾轉', 'L hip pitch': '左髖俯仰', 'L knee': '左膝', 'L ankle': '左踝',
  'R hip yaw': '右髖偏航', 'R hip roll': '右髖滾轉', 'R hip pitch': '右髖俯仰', 'R knee': '右膝', 'R ankle': '右踝',
  'Round 10': '第 10 輪', 'Round 1500': '第 1500 輪',
  'In training, each action is drawn at random around the mean: that is how the duck tries something new.': '訓練時，每個動作都在平均附近隨機抽出：鴨子就是這樣嘗試新的動作。',
  'Both policies from one run, with their random tries. σ starts at 0.4 and shrinks as the duck learns.': '兩個策略出自同一次訓練，都帶著隨機嘗試。σ 從 0.4 開始，隨著訓練進行而變小。',

  'One episode of training, replayed: the duck falls after a few seconds': '重播訓練中的一個回合：鴨子幾秒後跌倒',
  'reward r of each step': '每一步的獎勵 r', 'return G from that step on': '從那一步起的回報 G',
  'The reward of each step and the return from each step, against time, for an episode that ends in a fall': '一個以跌倒結束的回合裡，每一步的獎勵與從每一步起的回報，對時間作圖',
  'The return shrinks before the fall: fewer rewards are left, and the fall costs 2.': '跌倒前回報變小：剩下的獎勵變少，跌倒又扣 2。',
  'The policy of round 10, with its random tries. The return from a step adds the rewards still to come, each weighted less the later it comes; the cursor follows the replay.': '第 10 輪的策略，帶著隨機嘗試。從一步起的回報把之後的獎勵加起來，越晚的權重越小；游標跟著重播移動。',
  r: 'r', G: 'G', fell: '跌倒',

  'The same episode with the critic': '同一個回合，加上 critic',
  'critic V': 'critic V', 'advantage > 0': '優勢 > 0', 'advantage < 0': '優勢 < 0',
  'The return and the critic value against time, and the advantage of each action as bars': '回報與 critic 的估計對時間作圖，每個動作的優勢畫成長條',
  'Once the fall comes within the reach of the return, less comes than the critic expected: those actions get a negative advantage.': '跌倒一進入回報看得到的範圍，實際得到的就比 critic 預期的少：這些動作的優勢是負的。',
  'V is the critic saved with the same policy, evaluated on each step. In the last 0.2 s the critic expects even worse than comes, so those advantages are positive.': 'V 是和同一個策略一起存下的 critic，在每一步算出的值。最後 0.2 s，critic 預期的比實際更糟，所以這些優勢是正的。',

  'What PPO maximizes for one action, against how much more likely the action became': 'PPO 對單一動作最大化的目標，橫軸是這個動作的機率變成幾倍（機率比）',
  'ρ Â, without a clip': 'ρ Â，不截斷', 'L clip': '截斷後的 L',
  'Â > 0: better than expected': 'Â > 0：比預期好', 'Â < 0: worse than expected': 'Â < 0：比預期差',
  'For a positive advantage the objective rises with the ratio, and stays flat beyond 1 + epsilon': '優勢為正時，目標跟著機率比上升，超過 1 + ε 後變平',
  'For a negative advantage the objective rises as the ratio falls, and stays flat below 1 − epsilon': '優勢為負時，機率比下降，目標就上升；低於 1 − ε 後變平',
  'L (Â = 1)': 'L（Â = 1）', 'L (Â = −1)': 'L（Â = −1）', 'flat: no more gain': '變平：不再增加', 'min: pulled back in full': 'min：全力拉回',
  'Once the ratio has left the band in the direction the advantage wants, moving it further gains nothing.': '機率比往優勢要的方向離開這個帶狀區域後，再往外移也得不到好處。',
  'ε = 0.2, as in training. The grey band is from 1 − ε to 1 + ε.': 'ε = 0.2，和訓練時相同。灰色帶狀區域從 1 − ε 到 1 + ε。',

  'One training run, and the policy saved at each point': '一次訓練，以及每個時間點存下的策略',
  'For each saved policy, how far 32 ducks walked in 10 s, with the policies of the buttons marked': '每個存下的策略讓 32 隻鴨子在 10 s 內走多遠，並標出按鈕對應的策略',
  'distance walked in 10 s (the command gives 1.5 m)': '10 s 內走的距離（照指令是 1.5 m）',
  'Round 0 falls at once, round 50 stays up, round 300 walks at the command.': '第 0 輪馬上跌倒，第 50 輪站得住，第 300 輪照指令走。',
  'A button is the round at which the policy was saved; the duck runs it with its random tries, as in training. Each point of the curve is 32 ducks for 10 s with one saved policy; a duck that falls counts up to its fall.': '按鈕是存下策略的那一輪；鴨子和訓練時一樣，帶著隨機嘗試執行這個策略。曲線上每一點是一個存下的策略讓 32 隻鴨子各走 10 s；跌倒的鴨子只算到跌倒為止。',
});
