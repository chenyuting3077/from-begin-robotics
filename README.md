# From Begin: Robotics

Robotics 的互動教學網頁，用圖像把難懂、難想像的概念講得淺顯易懂，一個主題一個資料夾（[定位](docs/positioning.md)）。

## 使用

直接用瀏覽器開 https://chenyuting3077.github.io/from-begin-robotics/ 。

在自己的電腦執行需要 Node 22.23.4 以上，啟動後開 http://localhost:4321 ：

```bash
git clone https://github.com/chenyuting3077/from-begin-robotics.git
cd from-begin-robotics
npm install
npm run dev
```

## 教學

### Locomotion：雙足機器人控制

- [mujoco/model-and-pd](https://chenyuting3077.github.io/from-begin-robotics/mujoco/model-and-pd/)：第 1 講，用 PD 控制讓輪式機器人的腿停在目標姿勢，再用 IMU 站起來
- [mujoco/integrators](https://chenyuting3077.github.io/from-begin-robotics/mujoco/integrators/)：第 2 講，用數值積分解釋時間步長變長時腿為什麼會抖動，並修好它
- [mujoco/optimization](https://chenyuting3077.github.io/from-begin-robotics/mujoco/optimization/)：第 3 講，用 KKT 條件與 Newton 法找出機器人站著不動的姿勢
- [mujoco/lqr](https://chenyuting3077.github.io/from-begin-robotics/mujoco/lqr/)：第 4 講，用 LQR 算出回授，讓機器人被推也不倒
- [mujoco/walking](https://chenyuting3077.github.io/from-begin-robotics/mujoco/walking/)：第 5 講，規劃雙足機器人什麼時候踏、踏在哪裡，以及身體怎麼跟著移動
- [mujoco/reference-motion](https://chenyuting3077.github.io/from-begin-robotics/mujoco/reference-motion/)：第 6 講，用逆向運動學把走路規劃換成每個關節的角度，存成 reference motion
- [mujoco/mpc](https://chenyuting3077.github.io/from-begin-robotics/mujoco/mpc/)：第 7 講，用 MPC 往前預測並遵守限制，讓機器人被推也不會滾下桌
- [mujoco/rl](https://chenyuting3077.github.io/from-begin-robotics/mujoco/rl/)：第 9 講，不用走路的模型，Open Duck Mini 用 PPO 從試誤中學會走路
- [mujoco/walk-when-pushed](https://chenyuting3077.github.io/from-begin-robotics/mujoco/walk-when-pushed/)：第 10 講，用 domain randomization 訓練，鴨子有雜訊、延遲、被推也能走
- [scripts/rl](scripts/rl/)：第 9、10 講的環境、PPO 與匯出工具

### Computer Vision：3D Gaussian Splatting

- [3dgs/overview](https://chenyuting3077.github.io/from-begin-robotics/3dgs/overview/)：第 1 講，照論文 Fig. 2 走一遍整條 pipeline：頂端流程列標出讀到哪一步，開頭拖動新相機圖解 novel-view synthesis，接著拖動視角比較點、沿光線查詢（NeRF 的做法，在 worker 裡算）與 splatting 跟不跟得上，再以橢球顯示 3DGS 場景並 rasterize 進相機，看 3D Gaussian 變成 2D splat，之後右側用 2D 版本操作每一步，並在瀏覽器裡擬合一張圖（[版面取捨](docs/lecture-layout.md)）

### Navigation：機器人導航

- [navigation/nvblox](https://chenyuting3077.github.io/from-begin-robotics/navigation/nvblox/)：第 2 講，用 nvblox 把深度影像變成 costmap 上的障礙物，讓路徑繞過舊地圖上沒有的椅子

### 硬體

- [jetson-thor-gpu](https://chenyuting3077.github.io/from-begin-robotics/jetson-thor-gpu/index.html)：Jetson AGX Thor GPU 的 top view 放大與 3D 爆炸圖、算力計算機、LLM roofline 估算（[設計取捨](public/jetson-thor-gpu/docs/design.md)）

## 寫講義

- [.claude/skills/lecture](.claude/skills/lecture/SKILL.md)：寫一講的步驟與檢查
- [.claude/skills/design-figure](.claude/skills/design-figure/SKILL.md)：設計一張圖
- [.claude/skills/zh-terms](.claude/skills/zh-terms/SKILL.md)：定中文術語
- [.claude/skills/scene-data](.claude/skills/scene-data/SKILL.md)：圖的真實資料
- [.claude/agents](.claude/agents)：審查、讀論文、寫與審中文版的 agent
- [docs/lecture-guidelines.md](docs/lecture-guidelines.md)：講義製作規範
- [docs/zh-glossary.md](docs/zh-glossary.md)：中文版術語表
- [CONTRIBUTING.md](CONTRIBUTING.md)：PR 的檢查與審查依據
- [scripts/check-lecture.mjs](scripts/check-lecture.mjs)：一頁講義的機械檢查與截圖
- [scripts/check-changed.mjs](scripts/check-changed.mjs)：檢查改動影響到的每一頁，CI 用
- [scripts/naer.py](scripts/naer.py)：批次查樂詞網

## 引用來源

- 雙足機器人控制：改編自 morrisx28 的 [NTUT MuJoCo course](https://github.com/morrisx28/mujoco_course/tree/53f7390)，機器人參數也來自課程；文字、圖和程式是自己寫的。
- 3DGS 課程：依照 Kerbl et al. 2023 的 [3D Gaussian Splatting 論文](https://arxiv.org/abs/2308.04079)，用語與 Fig. 2 的流程照論文；文字和圖是自己寫的。
- 機器人導航：nvblox 與 Nav2 的行為讀自兩者的原始碼（[筆記](docs/research/nvblox-terms.md)）；場景、文字、圖和程式是自己做的。
- Jetson：見該頁的 Sources。
- 第 5、6 講的機器人模型：[Open Duck Mini](https://github.com/apirrone/Open_Duck_Mini)（Apache-2.0），[改過的地方](public/open-duck-mini/README.md)。
- 套件：[MuJoCo](https://github.com/google-deepmind/mujoco)（Apache-2.0）、[Three.js](https://github.com/mrdoob/three.js)（MIT）、[KaTeX](https://github.com/KaTeX/KaTeX)（MIT）、[Astro](https://github.com/withastro/astro)（MIT）。
