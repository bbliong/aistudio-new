# 用代码做一支电影级音乐 MV（Code-Driven MV）— Agent Skill v3.0

一个真正**可执行的一站式代码驱动 MV 制作套件**：给 AI 智能体一首歌（`mp3`/`wav`，可选 `.lrc` 歌词），它不再只靠一堆文字提示词“自由发挥”，而是直接调度内置的**单时间线确定性渲染引擎 + 音频拆解 + 歌词对齐 + 分镜硬门禁 + 并行快门渲染 + 机器质检收尾**全套管线，做出画面精美、绝无廉价感、与歌词节拍严丝合缝的完整动画 MV。

> 这不是文生视频。没有抽卡、没有角色漂移、没有塑料 AI 味——所有镜头由纯时间函数 `MV.renderFrame(t)` 逐帧绘制，踩着音乐的小节线、重拍和频段能量合成。

## v3.0 核心升级（从“文字规范”进化为“一站式生产套件”）

1. **内置电影级单时间线渲染引擎（`engine/mvkit.js`）**
   - **天然去廉价感后期管线**：亮度门控 Bloom（高光透亮不发灰）、径向色差（边缘线性偏移）、带色相暗角、逐帧动态胶片颗粒；字幕和片头卡永远在后期之上保持锐利不抖。
   - **真物理与手感**：闭式阻尼弹簧 `MV.spring()`、16 种缓动、12fps 手绘沸腾 `MV.boil()`、剪纸白边投影 `MV.draw.cutout()`、防人物悬浮落地阴影 `MV.draw.contactShadow()`、无状态可任意 seek 的粒子系统。
   - **单距离源 2.5D 视差（`MV.layer`）**：每层只设一个距离，移动和缩放同源导出，绝不穿帮。
   - **11 种拍点衔接转场**：`push` / `whip` / `zoom` / `iris` / `wipe` / `ink`（墨迹燃纸噪点晕染）/ `flash`（暖色高光峰）/ `slices` / `shape` / `glitch` / `cut`。
   - **内置卡⑦晕开片头卡 + 卡⑪动力学歌词引擎**：自动提早 4 帧落拍、绕基线动画、阅读窗静止、支持逐字卡拉 OK 与单字强调色。

2. **音频与歌词严丝合缝（`scripts/analyze_audio.py` + `scripts/lyrics.py`）**
   - 自动提取 BPM、拍点、小节线、段落能量、重拍/顿帧点、能量突变，输出逐帧频段能量曲线 `frames.json` 与可视化 `energy.png`；可选 RoFormer 人声/伴奏分离与 All-In-One 段落分析。
   - `.lrc` 自动剔除演职员表 + 基于人声频段精修起止时间 + 字级时间戳估算；无 `.lrc` 时支持 `faster-whisper` 转写 + 官方词本强制对齐。

3. **分镜硬门禁防翻车（`scripts/timeline.py`）**
   - `init` 一键生成挂在节拍与歌词上的 `storyboard.json` 骨架；
   - `lint` 在渲染第一帧前自动拦截：无高潮、景别 < 4 种、高光 < 3 个、前奏缺高光、信息卡超时、意象转译不足 50%、纯黑阴影、超 4 秒长镜头无内部变化、歌词超速等；
   - `build` 编译 `build/data.js` 并生成人类可读的 `storyboard.md`。

4. **极速抽帧、并行渲染与机器质检收尾（`stills.py` / `render.py` / `qa.py` / `finish.py`）**
   - `stills.py`：一键出段内 0.5s 拼图、全片转场三连帧审计、全片色彩脚本条、1080p 高光封面图。
   - `render.py`：多进程 Chromium + FFmpeg 管道直写（零碎图占盘），支持多采样快门动态模糊、锁 BT.709 防发灰、同步出 720p 手机版。
   - `qa.py` & `finish.py`：自动查黑帧/首帧/静止冻结段/响度，支持 `.cube` LUT 70% 焊合与平台 `-14 LUFS` 母带。

## 目录结构

```text
code-driven-mv-skill/
  SKILL.md                        # 主协议（含 YAML frontmatter，可直接装入任意 Agent）
  engine/mvkit.js                 # 单时间线确定性渲染引擎
  templates/project/index.html    # 交互式预览 + 导出宿主页
  scripts/
    init_project.py               # 一键建项
    analyze_audio.py              # 音频测拍/分段/频段曲线/能量图
    lyrics.py                     # LRC 精修 / Whisper 转写 / 词本强制对齐 / SRT & ASS
    timeline.py                   # 分镜 init / 硬门禁 lint / 编译 build
    stills.py                     # 抽帧拼图 / 转场审计 / 色彩条 / 高光封面
    render.py                     # 多进程并行渲染 + 快门动态模糊 + 720p 轻量版
    qa.py                         # 机器质检门 + 1fps 总览图
    finish.py                     # LUT 焊合 + SFX 混音 + LUFS 母带
  references/
    engine-api.md                 # mvkit.js 引擎 API 速查
    style-and-craft.md            # 卡⑩视觉签名 + 5 大高质感画风 + 去廉价感清单
    prompt-library.md             # 卡③角色资产化 + 生图点位提示词库
    storyboard-and-review.md      # 卡⓪–卡⑪导演法则 + 参考片五维拆解 + 评审打分表
```

## 快速开始

把整个 `code-driven-mv-skill/` 目录放入你的智能体技能目录（或直接把 `SKILL.md` 交给智能体），然后给它一首 `song.mp3`（可选 `song.lrc`）：

> “按 `code-driven-mv` 这个 skill，为这首歌做一支完整的 MV。”

智能体会在**定画风、定角色、定分镜、前奏+副歌试片**四个关键节点停下来等你拍板，其余繁琐的音频分析、时间轴对齐、质检与渲染全部自动化完成。

## 来源与致谢

方法论源起 Winhao学AI《Opus5.5做MV保姆级教程》与《AI音乐MV进阶篇》及 [@half_of_snow](https://x.com/half_of_snow) 整理的 v1–v2.5 框架；v3.0 在此基础上重构为自带确定性渲染内核与全套自动化校验脚本的一站式工程化技能包。
