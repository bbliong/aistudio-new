---
name: code-driven-mv
description: "一站式代码驱动音乐 MV 制作引擎与全流程工作流（Code-Driven MV v3.0）。给它一首歌（mp3/wav，可选 lrc 歌词），通过音频程序化拆解、词级时间轴对齐、视觉签名与分镜硬门禁、单时间线确定性渲染引擎（内置 2.5D 视差/拍点转场/音频响应/门控光晕/径向色差/动态胶片颗粒/动力学歌词字卡/晕开片头卡）、并行无头渲染与机器质检收尾，生成精美、无劣质感、与歌词节拍严丝合缝的完整动画 MV。适用于做音乐 MV、歌曲动画、歌词视觉短片。"
---

# SKILL：用代码做一支电影级音乐 MV（Code-Driven MV v3.0）

> **核心原理**：这不是文生视频（无抽卡、无角色漂移）。画面由纯时间函数 `MV.renderFrame(t)` 逐帧确定性绘制，踩着音乐的小节线、拍点与频段能量合成——所以歌词严丝合缝、角色从头到尾长一个样、质感媲美独立动画短片。
>
> **v3.0 相比 v2.5 的跃迁**：把原本纯文字规范升级为**可执行的一站式生产套件**——内置渲染引擎 `engine/mvkit.js` + 7 个自动化脚本（`init_project` / `analyze_audio` / `lyrics` / `timeline` / `stills` / `render` / `qa` / `finish`）+ 模块化参考文档 `references/`。画质、节奏、转场、歌词排版、防劣质门禁全部代码化、可自动校验。

---

## 0. 工具箱与两条铁律

### 内置文件总览（全部位于本 skill 目录）

| 路径 | 用途 |
|---|---|
| `engine/mvkit.js` | 单时间线确定性渲染内核（音频实时曲线、2.5D 视差 `MV.layer`、缓动/弹簧、手绘沸腾、11 种拍点转场、卡⑦晕开片头卡、卡⑪基线动力学歌词、门控 Bloom + 径向色差 + 动态胶片颗粒） |
| `templates/project/index.html` | 交互式预览 + 导出宿主页（支持 `?hud=1` 拍点调试、`?export=1` 渲染模式、空格/方向键逐帧步进） |
| `scripts/init_project.py` | 一键初始化规范 MV 项目目录 |
| `scripts/analyze_audio.py` | 音频程序化分析（可选 RoFormer 分离人声/伴奏 + All-In-One/librosa 测 BPM/拍点/小节线/段落/重拍/能量突变 + 逐帧频段曲线 `frames.json` + 能量总图 `energy.png`） |
| `scripts/lyrics.py` | 官方 `.lrc` 解析（自动剔除演职员表 + 音频起止精修）或 `faster-whisper` 转写 + 官方词本强制对齐，输出 `lyrics.json`（含字级时间戳）、`lyrics.srt`、卡拉 OK `lyrics.ass` |
| `scripts/timeline.py` | 分镜脚手架 `init` + **硬工艺门禁 `lint`**（自动拦截无高潮/无内部动态/字面直译过多/纯黑阴影/景别单一/前奏缺高光/信息卡超时）+ 编译器 `build`（产出 `build/data.js` + `storyboard.md`） |
| `scripts/stills.py` | Playwright 极速抽帧拼图（自定义时间点 / 段内 0.5s 抽查 / `--transitions` 全片转场三连帧 / `--highlights` 导出 1080p 封面 / `--colorstrip` 全片色彩脚本条） |
| `scripts/render.py` | 多进程并行 Chromium + FFmpeg 管道流式渲染（零磁盘碎图堆积、支持 `--samples 2..4` 真实快门动态模糊、锁 BT.709 色彩不发灰、`--lite` 同步输出手机 720p 版） |
| `scripts/qa.py` | 卡⓪机器质检门（`ffprobe` + `ebur128` 响度对比 + 首帧成品构图检查 + 黑帧扫描 + 静止冻结检测 + 1fps 总览图） |
| `scripts/finish.py` | 卡⑨成片收尾（`.cube` LUT 60–80% 焊合多源画面 + Openverse 音效轨压底混音 + 平台 `-14 LUFS` 母带 + 720p 轻量版） |
| `references/*.md` | 深度手册：`engine-api.md`、`style-and-craft.md`、`prompt-library.md`、`storyboard-and-review.md` |

### 两条先天铁律（全程铭记）
1. **你看不了视频**：任何“看成片/看草图”的判断一律通过 `stills.py` / `qa.py` 抽帧拼图用眼睛看，严禁凭代码想象评价画面。
2. **你听不到声音**：音乐与节拍判断依据 `analysis/analysis.json`、`energy.png` 与 `lyrics.json`；凡涉及“歌词和节拍严丝合缝”的最终结论，必须提醒用户亲耳听一遍确认。
3. **暂停点纪律**：定画风、定角色、定分镜、前奏+副歌 15 秒试片四个节点**必须暂停等用户确认**，严禁一口气跑到全片。

---

## 1. 全流程七步协议（按顺序执行，不得跳步）

### 第一步 · 建项、拆解音乐与歌词对齐

```bash
# 1. 初始化项目
python <skill>/scripts/init_project.py my-mv --audio song.mp3 --lrc song.lrc

# 2. 对齐歌词（优先用官方 .lrc；没有 .lrc 时先 transcribe 再用官方词本 align）
python <skill>/scripts/lyrics.py lrc song.lrc --out my-mv/lyrics.json --audio my-mv/song.mp3

# 3. 音频程序化拆解（环境装有 audio-separator 可加 --separate 先拆干声/伴奏）
python <skill>/scripts/analyze_audio.py my-mv/song.mp3 --out my-mv/analysis --lyrics my-mv/lyrics.json
```

- **必做检查**：打开查看 `analysis/energy.png` 与 `analysis/analysis.md`，把自动段落草稿对照歌词校对一遍（确认 `intro / verse / pre-chorus / chorus / bridge / outro` 边界准确，并写进 `song.md`）。提醒用户核对 `lyrics.srt` 关键句时间戳。

---

### 第二步 · 视觉签名（卡⑩）与三选一定画风

动手画之前，必读 `references/style-and-craft.md`。

1. **先问用户拿素材，签下“这首歌的脸”（卡⑩）**：
   - **一句情绪真话**（必须源自用户对这首歌的具体感受/素材，不编宣传语）+ **主题问题** + **不做什么清单**；
   - **一个具体视觉母题** + 四段变形线（`intro → mid → climax → outro`）；
   - **逐段色彩脚本**（先灰阶明度后色相、指定 1 个仅高潮释放的稀缺色、标注与前段的变化、**禁用纯黑阴影**）；
   - **风格变体公式**（跨界取材：时代/材质/线条/光）+ **统一质感语言**。
   - 若用户提供了参考片，先按 `references/storyboard-and-review.md` 做五维决策拆解。
2. **用代码出 3 张不同画风的同场景 1920×1080 样图**（画“母题首次出现的画面”），从五大验证画风任选 3 种并按签名做变体：**像素游戏 / 纸艺拼贴 / 蜡笔水彩 / 木刻水墨 / 胶片赛璐珞**。
3. **暂停点 #1**：展示 3 张样图与适配理由，等用户选定 1 种画风与签名。

---

### 第三步 · 角色设定与资产化（卡③）

必读 `references/prompt-library.md`。

1. 先出角色设定图 `character-sheet.png`（正/侧/背三视图 + 开心/害羞/难过表情表），**暂停点 #2** 等用户确认。
2. 确认后四选一资产化，**全片只能调用同一份资产**（绝不逐镜重画）：
   - **路线 A · 代码模块（默认）**：封装 `lib/character.js`，暴露 `CHAR.draw(ctx, {x, y, scale, facing, expr, action, prop, t, a})`，落地必带 `MV.draw.contactShadow`。
   - **路线 B · 动作精灵图**：优先 `sprite-gen`（或 6 帧 3×2 纯绿抠透明，12fps），画入同一画布（**严禁对精灵帧补帧**）。
   - **路线 C · 造型减法**：像素小人/剪纸小偶/皮影/蜡笔小人，五官只留眼和嘴，双人接触动作先出草稿确认。
   - **路线 D · 骨骼动画（实验）**：复杂连续动作或口型同步时用 OpenBone 试绑一镜后启用。

---

### 第四步 · 剧本分镜与硬门禁（卡① ② ⑥ ⑦ ⑪）

必读 `references/storyboard-and-review.md`。

```bash
# 生成挂在小节/歌词网格上的分镜骨架
python <skill>/scripts/timeline.py init --project my-mv --title "歌名" --artist "歌手"
```

编辑 `my-mv/storyboard.json` 填满签名与逐镜设计，必须同时满足：
- **意象转译 ≥ 50%**：抒情句/比喻句画意象与母题变形，不看图说话；每段至少 1 个 `motif: true` 镜头。
- **卡⑦ 前奏第一优先级**：前奏内含节奏律动 + 故事前景提要 + **前奏专属高光**；`titleCard` 展示 **5–8 秒**、随乐句柔焦晕开消散（下方动画照常走）。
- **卡① 节奏起伏**：副歌前 2–4 小节蓄力推近，副歌切镜更快、动作更大、释放稀缺色；重拍表每拍有画面反馈，最重几拍开 `hitStop`。
- **卡② 构图景别**：≥ 4 种景别，不重复构图，单镜头单向运镜，全片 ≥ 3 个 `highlight: true` 高光镜头。
- **卡⑥ 画面密度**：每镜写清对应歌词的内部动态 `motion`；>4s 镜头写清 ≥ 2 次 `innerBeats`。
- **卡⑪ 歌词字卡**：`lyricsStyle` 统一全片，阅读速 ≤ 17 字/秒，落点早于拍点 4 帧，绕基线动画。

```bash
# 过硬门禁并编译出 build/data.js + storyboard.md
python <skill>/scripts/timeline.py lint --project my-mv
python <skill>/scripts/timeline.py build --project my-mv
```

- **暂停点 #3**：把 `storyboard.md` 交给用户确认故事与高光镜头。故事层不满意必须在此步修改。

---

### 第五步 · 前奏 + 副歌试片先行，再分段制作（卡④ ⑤ ⑧）

必读 `references/engine-api.md`。写场景代码遵循 **单镜头单文件（`scenes/sXX_name.js`，≤ 300 行）**、**同画布统一绘制**、**零 `Math.random()`**。

1. **先只做前奏 + 副歌约 15 秒试片**（方向错了只亏 15 秒）：
   ```bash
   python <skill>/scripts/timeline.py build --project my-mv
   python <skill>/scripts/stills.py --project my-mv --from 0 --to 15 --step 0.5 --out draft/intro_sheet.png
   python <skill>/scripts/render.py --project my-mv --from 0 --to 15 --fps 30 --workers 4 --samples 2 --out draft/intro_preview.mp4 --lite
   ```
   - **暂停点 #4**：交付前奏试片与副歌 15s 试片，请用户看画面并亲耳听节拍对位，确认后再做其余段落。
2. **分段推进 + 逐场景静帧门禁**：
   - 每个场景做动画前先用 `stills.py --times ...` 出 3 张静帧自审构图、色板与可读性；
   - 每完成一个段落，抽 0.5s 拼图自检；全片写完跑转场审计和色彩条核对：
   ```bash
   python <skill>/scripts/stills.py --project my-mv --transitions --out draft/trans_audit.png
   python <skill>/scripts/stills.py --project my-mv --colorstrip --out draft/colorstrip.png
   python <skill>/scripts/stills.py --project my-mv --highlights --out covers/
   ```
3. **卡⑧ 动画与声音质感加持**：
   - 严禁全程匀速直线运动——用 `MV.ease.*` / `MV.spring()` 落实预备动作、慢入慢出、弧线运动、跟随重叠；
   - 2.5D 视差必用 `MV.layer(ctx, cam, dist, fn)` 单距离源；音频响应默认只绑低频 `a.low` 且每镜至多 1–2 个元素；
   - 环境音效优先从 Openverse 检索 CC 授权真实录音声（雨声/脚步/门响），只补画面里真实发生的事件，压在原曲之下，绝不盖过人声。

---

### 第六步 · 全片渲染、收尾与机器质检（卡⑨ ⓪）

```bash
# 1. 并行渲染全片 1080p 母版（带 2x 快门动态模糊）
python <skill>/scripts/render.py --project my-mv --fps 30 --workers 4 --samples 2 --out out/master_raw.mp4

# 2. 成片收尾（按需：统一 LUT 70% 焊合多源画面 / 混入 SFX / 平台 -14 LUFS 母带 / 同步出 720p 手机版）
python <skill>/scripts/finish.py my-mv/out/master_raw.mp4 --out my-mv/out/final_master.mp4 --lite
# 如有多源生图背景，加 --lut look.cube --lut-strength 0.7；如需平台母带对齐，加 --target-lufs -14.0

# 3. 机器质量门自检（先过机器门，再做人工评审）
python <skill>/scripts/qa.py my-mv/out/final_master.mp4 --audio my-mv/song.mp3 --out my-mv/draft/qa
```

- **独立评审打分（卡⓪）**：切换为未参与构建的评审视角，对照 `storyboard.json` 签名看 `draft/qa/qa_overview_1fps.png`、`draft/trans_audit.png`、`draft/colorstrip.png`，按权重打分（**美术 35% / 表现力 25% / 动画 15% / 歌词和故事 15% / 细节 10%**），列出扣分最多的 **3 处具体秒数**，按 `references/storyboard-and-review.md` 对症修片，修完一次只改点名处。

---

### 第七步 · 交付与发布清单

交付给用户以下全部资产：
1. **全质量母版** `out/final_master.mp4`（1080p BT.709）+ **手机轻量版** `out/final_master_720p_lite.mp4`（720p faststart）；
2. **高光封面图** `covers/cover_*.png`（来自高光镜头，无需另套模板）；
3. **质检与响度报告** `draft/qa/qa_report.md` + 独立评审打分表；
4. **发布提醒**：平台勾选「内容由 AI 生成」声明；标题标注歌名与画风；提醒用户亲耳通听一遍确认歌词节拍严丝合缝。

---

## 2. 环境依赖（一次安装，全程通用）

- **Python 3.10+ 虚拟环境**（推荐新建独立 venv）：
  ```bash
  pip install librosa soundfile numpy scipy pillow playwright faster-whisper
  python -m playwright install chromium
  ```
- **FFmpeg 8.0+ / FFprobe**：必需（抽帧、响度检测、BT.709 合成与收尾）。
- **可选增强（按需安装）**：`audio-separator`（RoFormer 人声/伴奏分离）、`allin1`（深度学习拍点与段落）、`pyloudnorm`（精准母带响度）。
