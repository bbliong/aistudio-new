# `mvkit.js` 引擎 API 速查（单时间线确定性渲染内核）

所有画面由一个纯时间函数 `MV.renderFrame(t)` 驱动：**严禁在渲染路径调用 `Math.random()` 或依赖上一帧状态**（否则多进程并行渲染与快门动态模糊会闪烁/错位）。

## 1. 场景注册（单镜头单文件，≤ 300 行）

文件放 `scenes/` 下，由 `timeline.py build` 自动按文件名排序注入。时间起止写在 `storyboard.json`，**不要硬编码在场景文件里**。

```js
// scenes/s01_intro_1.js
MV.scene('s01_intro_1', (ctx, s) => {
  const { W, H, t, lt, dur, p, a, palette } = s;
  // 1) 相机（单向运动 + 手持微漂移）
  const hand = MV.camera.hand(t, 3);
  const cam = { x: hand.x, y: hand.y, zoom: MV.lerp(1.0, 1.08, MV.ease.outCubic(p)) };

  // 2) 2.5D 视差层（每层只设一个距离 dist，速度/缩放自动同源导出）
  MV.layer(ctx, cam, 3.0, () => {
    MV.draw.vgrad(ctx, [[0, palette.shadow], [1, palette.main]]);
  });
  MV.layer(ctx, cam, 1.0, () => {
    // 主角 / 母题物象（响应低频能量 a.low，最多 1-2 个元素）
    const pulse = 1 + a.low * 0.06;
    MV.draw.glow(ctx, W * 0.62, H * 0.36, 260 * pulse, palette.accent, 0.55);
  });
  // 3) 氛围粒子（只作辅助，不能是画面唯一动态）
  MV.fx.rain(ctx, t, { count: 140, angle: 0.22, color: palette.sub, alpha: 0.45 });
});
```

## 2. 场景上下文 `s` 字段

| 字段 | 说明 |
|---|---|
| `t` / `lt` / `dur` / `p` | 全局秒数 / 镜内局部秒数 / 镜头时长 / 归一化进度 `0..1` |
| `W`, `H` | 画布分辨率（默认 `1920`, `1080`） |
| `shot`, `params`, `palette` | 来自 `storyboard.json` 的当前镜头对象、自定义参数与本段色板 |
| `a` | 音频实时状态（全 `0..1`）：`rms`, `low`, `mid`, `high`, `onset`, `vocal`, `bright`, `energy`（慢能量），以及 `beat`, `downbeat`, `hit`（拍点脉冲）, `beatPhase`, `barPhase`, `sectionLabel`, `intensity` |
| `beats`, `bars`, `hits` | 本镜头内拍点/小节线/重拍的局部时间数组 |
| `s.at(t0, d, ease)` | 局部时间 `t0` 开始、持续 `d` 秒的缓动进度 `0..1` |
| `s.onBeat(k, lead=0.3, ease)` | 提前 `lead` 秒起动、恰好落在第 `k` 拍的动作进度（落实卡⑤拍点衔接） |
| `s.key([[t, v, ease], ...])` | 镜内关键帧插值（支持数值、数组、对象） |
| `s.rng(k)` | 确定性伪随机数生成器（同镜头同 `k` 永远同结果） |
| `lyric`, `lyricP`, `lines` | 当前正在唱的歌词对象、进度、本镜内全部歌词行（含词级 `words`） |

## 3. 核心能力模块

- **缓动与物理**：`MV.ease.*`（`inOutCubic`, `outQuart`, `outExpo`, `inBack`, `outBack`, `outElastic` 等）、`MV.spring(dt, {stiffness, damping, mass})`（闭式阻尼弹簧，适合十二法则弹性回弹）、`MV.boil(t, 12)`（阶梯时钟，制造手绘/拼贴 12fps 沸腾感）。
- **颜色纪律**：`MV.shade(hex, 0.5, '#1b1530')`（阴影色 = 主色向色相压深，严禁纯黑）、`MV.mixColor(a, b, u)`、`MV.rgba(hex, a)`。
- **质感与绘制**：
  - `MV.paperTexture(512, 512, seed, tint)` / `MV.noiseTexture(...)`（带缓存，首次生成后零开销）
  - `MV.draw.cutout(ctx, pathFn, fill, {border, borderW, shadow, blur, ox, oy})`（剪纸白边+投影）
  - `MV.draw.wobble(ctx, pts, {amp, seed, t, fps: 12})`（手绘线沸腾）
  - `MV.draw.contactShadow(ctx, x, y, w, h)`（落地接触阴影——消除角色“飘在空中”的最便宜高回报技巧）
  - `MV.draw.glow` / `MV.draw.rays` / `MV.draw.vgrad`
- **无状态粒子**：`MV.fx.particles`（解析式发射器，任意 seek 一致）、`MV.fx.burst(ctx, age, opts)`（重拍迸发）、`MV.fx.rain`、`MV.fx.dust`。
- **11 种内置拍点转场**（在 `storyboard.json` 的 `trans: {type, dur, ...}` 中配置）：
  `push`, `whip`, `zoom`, `iris`, `wipe`, `ink`（噪点晕染/墨迹/燃纸）, `flash`（暖色高光峰，非全屏白）, `slices`, `shape`, `glitch`, `cut`（以及需说明理由才允许的 `dissolve`）。
- **内置后期管线（自动在世界层后执行，字卡和字幕永远锐利不抖）**：
  在 `storyboard.json` 的 `post` 中配置：`grade`（CSS 调色）、`bloom` + `bloomThreshold`（亮度门控光晕，绝不发灰）、`ca`（径向色差，边缘线性增长）、`vignette` + `vignetteColor`（带色相暗角）、`grain`（逐帧动态胶片颗粒，最后叠在字幕之上统一手感）。
