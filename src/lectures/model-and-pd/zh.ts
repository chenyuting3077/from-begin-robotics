/** Chinese for the figures of lecture 1 of the MuJoCo course; the terms follow docs/zh-glossary.md. */
import { addZh } from '../../lib/i18n';
import '../zh';

addZh({
  'The loop: read sensors, compute torque, send to motors, simulate 5 ms, and back to the sensors': '控制流程：讀取感測器、計算力矩、送給馬達、模擬 5 ms，再回到讀取感測器',
  'Read sensors': '讀取感測器', 'Compute torque': '計算力矩', 'Send to motors': '送給馬達', 'Simulate 5 ms': '模擬 5 ms',
  'Loading MuJoCo…': '正在載入 MuJoCo…',
  'The simulation could not start. Reload the page, or try another browser.': '無法啟動模擬。請重新載入頁面，或改用其他瀏覽器。',
  Bodies: '剛體', Joints: '關節', Actuators: '致動器', Sensors: '感測器',
  'Joints only': '只控制關節', 'Joints + tilt': '關節＋傾斜', Push: '推一下', Restart: '重新開始',
  'No commands: the motors do nothing': '沒有指令，馬達不出力',
  'The same fall, 10 times slower': '同樣的倒下過程，放慢 10 倍',
  'The four kinds of parts': '四種零件',
  'Base held in the air. Green: the target pose': '機身固定在空中。綠色：目標姿勢',
  'On the floor, nothing holds the base': '放在地上，機身沒有固定',
  'Push it, and watch where it goes': '推一下，看機器人往哪裡去',
  'What the program shows': '程式執行的畫面',
  Base: '機身', Thigh: '大腿', Calf: '小腿', Wheel: '輪子',
  'Thigh joint': '大腿關節', 'Calf joint': '小腿關節', 'Wheel joint': '輪子關節',
  'Motor, up to 23.7 Nm': '馬達，最大 23.7 Nm', 'Motor, up to 3.7 Nm': '馬達，最大 3.7 Nm',
  'IMU: tilt': 'IMU：傾斜角', 'Angle and speed': '角度與轉速', 'Centre of mass': '質心',
  'Calf angle, distance from the target:': '小腿關節與目標角度相差：',
  'Calf joint angle over the last five seconds, with its target and its limit': '最近五秒的小腿關節角度，以及目標角度與關節極限',
  'Tilt:': '傾斜角：', 'Rolled away:': '滑離起點：',
  'Tilt of the body over the last five seconds, with its target': '最近五秒的機身傾斜角與目標',
  'Distance from the start over the last five seconds': '最近五秒與起點的距離',
  'Motor torque, left leg': '左腿的馬達力矩', 'max 23.7 Nm': '最大 23.7 Nm',
  target: '目標', 'joint limit': '關節極限', upright: '直立', start: '起點',
});
