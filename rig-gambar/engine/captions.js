/**
 * Dynamic word-by-word Shorts / Story captions for Puppet Studio 2D.
 * Pure chunk builder & evaluator are DOM-free for deterministic Node testing.
 */
import { clamp01 } from "./math.js";

function normalizeWord(word) {
  return String(word || "")
    .replace(/^[^a-zA-Z0-9\u00C0-\u024F]+|[^a-zA-Z0-9\u00C0-\u024F]+$/g, "")
    .toLowerCase();
}

/**
 * Build word-by-word or N-word timed caption chunks from `captionCues` or `transcript`.
 */
export function buildCaptionTimeline(sceneConfig) {
  const cfg = sceneConfig?.captions;
  if (!cfg || cfg === false || cfg.enabled === false) return [];

  if (Array.isArray(sceneConfig.captionCues) && sceneConfig.captionCues.length > 0) {
    return sceneConfig.captionCues.map((c) => ({
      start: c.start ?? 0,
      end: c.end ?? (c.start ?? 0) + 0.6,
      text: String(c.text || ""),
      big: Boolean(c.big),
      xRatio: Number.isFinite(c.xRatio) ? c.xRatio : null,
      yRatio: Number.isFinite(c.yRatio) ? c.yRatio : null,
      style: c.style || null,
      fillColor: c.fillColor || null,
      strokeColor: c.strokeColor || null,
      tiltDeg: Number.isFinite(c.tiltDeg) ? c.tiltDeg : 0,
      highlightWords: new Set((c.highlightWords || []).map(normalizeWord)),
    }));
  }

  const transcript = Array.isArray(sceneConfig.transcript) ? sceneConfig.transcript : [];
  const wordsPerChunk = Math.max(1, Math.min(5, Number(cfg.wordsPerChunk) || 2));
  const keywords = new Set((cfg.keywords || []).map(normalizeWord));
  const bigWords = new Set((cfg.bigWords || []).map(normalizeWord));
  const cues = [];

  for (const line of transcript) {
    const start = Number(line.start ?? 0);
    const end = Number(line.end ?? start);
    if (end <= start) continue;
    const rawWords = String(line.text || "").trim().split(/\s+/).filter(Boolean);
    if (rawWords.length === 0) continue;

    const totalChars = rawWords.reduce((sum, w) => sum + Math.max(2, w.length), 0);
    let cursor = start;
    for (let i = 0; i < rawWords.length; i += wordsPerChunk) {
      const slice = rawWords.slice(i, i + wordsPerChunk);
      const chunkChars = slice.reduce((sum, w) => sum + Math.max(2, w.length), 0);
      const dur = ((end - start) * chunkChars) / Math.max(1, totalChars);
      const chunkEnd = i + wordsPerChunk >= rawWords.length ? end : cursor + dur;

      const chunkHighlights = new Set(keywords);
      let isBig = false;
      for (const w of slice) {
        const clean = normalizeWord(w);
        if (bigWords.has(clean)) {
          isBig = true;
          cues.push({
            start: cursor,
            end: Math.min(end, cursor + Math.max(0.32, dur)),
            text: w.replace(/[.,!?]+$/, ""),
            big: true,
            highlightWords: new Set([clean]),
          });
        }
      }
      cues.push({
        start: cursor,
        end: chunkEnd,
        text: slice.join(" "),
        big: false,
        triggeredBig: isBig,
        highlightWords: chunkHighlights,
      });
      cursor = chunkEnd;
    }
  }
  return cues;
}

/**
 * Pure evaluator returning active caption state at time `t` seconds, or `null`.
 */
export function evaluateCaptionsAtTime(t, sceneConfig) {
  const cfg = sceneConfig?.captions;
  if (!cfg || cfg === false || cfg.enabled === false) return null;

  const timeline = buildCaptionTimeline(sceneConfig);
  if (timeline.length === 0) return null;

  let activeMain = null;
  let activeBig = null;
  for (const cue of timeline) {
    if (t >= cue.start && t <= cue.end) {
      if (cue.big) activeBig = cue;
      else activeMain = cue;
    }
  }
  if (!activeMain && !activeBig) return null;

  const isPortrait = (sceneConfig.height || 1080) > (sceneConfig.width || 1920);
  const yRatio = cfg.yRatio ?? (isPortrait ? 0.66 : 0.88);
  const lowercase = cfg.lowercase !== false;
  const keywords = new Set((cfg.keywords || []).map(normalizeWord));

  const words = activeMain
    ? activeMain.text
        .split(/\s+/)
        .filter(Boolean)
        .map((raw) => {
          const clean = normalizeWord(raw);
          const highlight = keywords.has(clean) || activeMain.highlightWords?.has(clean);
          return {
            text: lowercase ? raw.toLowerCase() : raw,
            highlight: Boolean(highlight),
          };
        })
    : [];

  return {
    words,
    yRatio,
    fontScale: cfg.fontScale ?? 1.0,
    highlightColor: cfg.highlightColor || "#facc15",
    textColor: cfg.textColor || "#ffffff",
    strokeColor: cfg.strokeColor || "#18181b",
    bigText: activeBig ? String(activeBig.text) : null,
    bigProgress: activeBig ? clamp01((t - activeBig.start) / 0.14) : 0,
    bigXRatio: activeBig?.xRatio ?? 0.5,
    bigYRatio: activeBig?.yRatio ?? 0.22,
    bigStyle: activeBig?.style || cfg.style || null,
    bigFillColor: activeBig?.fillColor || null,
    bigStrokeColor: activeBig?.strokeColor || null,
    bigTiltDeg: activeBig?.tiltDeg ?? 0,
  };
}

/**
 * Draw active Shorts / Story captions cleanly onto Canvas 2D in viewport pixels.
 */
export function drawSceneCaptions(ctx, W, H, t, sceneConfig) {
  const state = evaluateCaptionsAtTime(t, sceneConfig);
  if (!state) return;

  const fontFamily = '"Montserrat", "Trebuchet MS", "Arial Black", system-ui, sans-serif';
  const baseFontPx = Math.round(Math.min(W, H) * 0.056 * state.fontScale);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  if (state.bigText) {
    const pop = 0.86 + 0.14 * Math.sin(state.bigProgress * Math.PI * 0.5);
    const bigPx = Math.round(Math.min(W, H) * 0.135 * pop * state.fontScale);
    const bx = W * (state.bigXRatio ?? 0.5);
    const by = H * (state.bigYRatio ?? 0.22);
    ctx.save();
    ctx.translate(bx, by);
    if (state.bigTiltDeg) ctx.rotate((state.bigTiltDeg * Math.PI) / 180);
    if (state.bigStyle === "bubble") {
      const bubbleFont = '"Fredoka", "Nunito", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
      ctx.font = `900 ${bigPx}px ${bubbleFont}`;
      ctx.fillStyle = state.bigFillColor || "#ffffff";
      ctx.shadowColor = "rgba(86, 152, 214, 0.32)";
      ctx.shadowBlur = Math.max(4, Math.round(bigPx * 0.08));
      ctx.shadowOffsetY = Math.round(bigPx * 0.05);
      ctx.lineWidth = Math.max(3, Math.round(bigPx * 0.06));
      ctx.strokeStyle = state.bigStrokeColor || "rgba(128, 192, 240, 0.45)";
      ctx.strokeText(state.bigText, 0, 0);
      ctx.fillText(state.bigText, 0, 0);
    } else {
      ctx.font = `900 ${bigPx}px ${fontFamily}`;
      ctx.lineWidth = Math.max(6, Math.round(bigPx * 0.13));
      ctx.strokeStyle = state.bigStrokeColor || state.strokeColor;
      ctx.fillStyle = state.bigFillColor || state.highlightColor;
      ctx.strokeText(state.bigText, 0, 0);
      ctx.fillText(state.bigText, 0, 0);
    }
    ctx.restore();
  }

  if (state.words.length > 0) {
    ctx.font = `900 ${baseFontPx}px ${fontFamily}`;
    const spaceW = ctx.measureText(" ").width;
    const widths = state.words.map((w) => ctx.measureText(w.text).width);
    const totalW = widths.reduce((sum, w) => sum + w, 0) + spaceW * (state.words.length - 1);

    let cursorX = (W - totalW) * 0.5;
    const cy = H * state.yRatio;
    ctx.lineWidth = Math.max(5, Math.round(baseFontPx * 0.16));
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = Math.max(4, Math.round(baseFontPx * 0.14));
    ctx.shadowOffsetY = Math.round(baseFontPx * 0.08);

    state.words.forEach((word, i) => {
      const wx = cursorX + widths[i] * 0.5;
      ctx.strokeStyle = state.strokeColor;
      ctx.strokeText(word.text, wx, cy);
      ctx.fillStyle = word.highlight ? state.highlightColor : state.textColor;
      ctx.fillText(word.text, wx, cy);
      cursorX += widths[i] + spaceW;
    });
  }

  ctx.restore();
}
