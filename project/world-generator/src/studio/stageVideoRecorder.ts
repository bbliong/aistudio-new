import {HaloStageEngine} from './HaloStageEngine';
import {ColorGradeSettings} from './colorGrading';
import {TimeOfDaySettings} from './timeOfDay';
import {StageLightsSettings} from './stageLights';
import {SteppedMotionMode} from './stageLogic';
import type {StoryDirectorFrame, StoryEpisode} from './storyDirector';

export interface StageVideoRecorderHandle {
  stop: () => void;
  isRecording: () => boolean;
}

export type VideoResolutionPreset = '720p' | '1080p' | 'square1080' | 'portrait1080';

export type VideoRenderQualityPreset = 'draft' | 'production' | 'lossless_2d';

export type VideoRenderSourceMode = 'auto' | 'oneshot' | 'stage';

export interface DeterministicRenderConfig {
  resolution: VideoResolutionPreset;
  fps: 24 | 30 | 60;
  steppedMode: SteppedMotionMode;
  steppedRate: number;
  quality: VideoRenderQualityPreset;
  burnSubtitles: boolean;
  stageDurationSec: number;
}

export const DEFAULT_DETERMINISTIC_RENDER_CONFIG: DeterministicRenderConfig = {
  resolution: '1080p',
  fps: 24,
  steppedMode: 'characters',
  steppedRate: 12,
  quality: 'production',
  burnSubtitles: true,
  stageDurationSec: 4,
};

export interface ClientFfmpegCapabilities {
  available: boolean;
  ffmpegPath: string | null;
  hasLibx264: boolean;
  version: string | null;
  maxWidth: number;
  maxHeight: number;
}

export interface RenderProgress {
  phase: 'starting' | 'rendering' | 'encoding' | 'done';
  frameIndex: number;
  totalFrames: number;
  percent: number;
  fpsRate: number;
  etaSec: number;
  elapsedSec: number;
  width: number;
  height: number;
  fps: number;
  steppedMode: SteppedMotionMode;
  quality: VideoRenderQualityPreset;
  filename: string;
}

export interface DeterministicRenderResult {
  sessionId: string;
  filename: string;
  bytes: number;
  frameCount: number;
  durationSec: number;
  downloadUrl: string;
}

export interface DeterministicRenderHandle {
  cancel: () => void;
  isRunning: () => boolean;
  promise: Promise<DeterministicRenderResult | null>;
}

export function resolveVideoResolution(preset: VideoResolutionPreset): {
  width: number;
  height: number;
  label: string;
} {
  switch (preset) {
    case '720p':
      return {width: 1280, height: 720, label: '720p HD (1280×720)'};
    case 'square1080':
      return {width: 1080, height: 1080, label: '1:1 (1080×1080)'};
    case 'portrait1080':
      return {width: 1080, height: 1920, label: '9:16 Reels (1080×1920)'};
    case '1080p':
    default:
      return {width: 1920, height: 1080, label: '1080p FHD (1920×1080)'};
  }
}

export function resolveRenderQualitySpec(quality: VideoRenderQualityPreset): {
  frameFormat: 'jpeg' | 'png';
  mimeType: string;
  jpegQuality: number;
  crf: number;
  preset: 'veryfast' | 'medium';
  label: string;
} {
  switch (quality) {
    case 'draft':
      return {
        frameFormat: 'jpeg',
        mimeType: 'image/jpeg',
        jpegQuality: 0.85,
        crf: 22,
        preset: 'veryfast',
        label: 'Cepat (JPEG)',
      };
    case 'lossless_2d':
      return {
        frameFormat: 'png',
        mimeType: 'image/png',
        jpegQuality: 1,
        crf: 14,
        preset: 'medium',
        label: '2D Crisp (PNG)',
      };
    case 'production':
    default:
      return {
        frameFormat: 'jpeg',
        mimeType: 'image/jpeg',
        jpegQuality: 0.94,
        crf: 18,
        preset: 'veryfast',
        label: 'H.264 Tinggi',
      };
  }
}

export function computeTotalRenderFrames(durationSec: number, fps: number): number {
  const safeDur = Math.max(0.1, Number.isFinite(durationSec) ? durationSec : 1);
  const safeFps = Math.max(1, Number.isFinite(fps) ? fps : 24);
  return Math.max(1, Math.round(safeDur * safeFps));
}

export async function checkFfmpegRenderCapabilities(): Promise<ClientFfmpegCapabilities> {
  try {
    const res = await fetch('/api/video-render/capabilities', {
      method: 'GET',
      headers: {Accept: 'application/json'},
    });
    if (!res.ok) {
      return {
        available: false,
        ffmpegPath: null,
        hasLibx264: false,
        version: null,
        maxWidth: 1920,
        maxHeight: 1080,
      };
    }
    const data = (await res.json()) as Partial<ClientFfmpegCapabilities>;
    return {
      available: Boolean(data.available),
      ffmpegPath: data.ffmpegPath ?? null,
      hasLibx264: Boolean(data.hasLibx264),
      version: data.version ?? null,
      maxWidth: data.maxWidth ?? 3840,
      maxHeight: data.maxHeight ?? 2160,
    };
  } catch {
    return {
      available: false,
      ffmpegPath: null,
      hasLibx264: false,
      version: null,
      maxWidth: 1920,
      maxHeight: 1080,
    };
  }
}

/**
 * Draws a clean cartoon subtitle pill matching StorySubtitleBanner onto an export 2D canvas.
 */
export function paintDirectorSubtitleOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: StoryDirectorFrame | null,
  episode: StoryEpisode,
): void {
  if (!frame || !frame.beat.dialogue.trim()) return;
  const text = frame.beat.dialogue.trim();
  const speaker = frame.beat.speakerUid
    ? episode.cast.find((c) => c.uid === frame.beat.speakerUid) ?? null
    : null;
  const speakerLabel = speaker ? speaker.roleLabel : '';

  const scale = Math.max(0.7, Math.min(1.6, height / 720));
  const fontSize = Math.round(20 * scale);
  const badgeFontSize = Math.round(13 * scale);
  const padX = Math.round(20 * scale);
  const padY = Math.round(11 * scale);
  const maxBoxW = Math.round(width * 0.84);

  ctx.save();
  ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;

  // Simple word-wrap up to 2 lines
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxBoxW - padX * 2) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);

  const lineHeight = Math.round(fontSize * 1.28);
  const maxLineW = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
  const boxW = Math.min(maxBoxW, Math.max(220 * scale, maxLineW + padX * 2));
  const badgeExtra = speakerLabel ? Math.round(badgeFontSize + 8 * scale) : 0;
  const boxH = lines.length * lineHeight + padY * 2 + badgeExtra;
  const boxX = (width - boxW) * 0.5;
  const boxY = height - boxH - Math.round(height * 0.045);
  const radius = Math.round(18 * scale);

  ctx.fillStyle = 'rgba(24, 18, 14, 0.86)';
  ctx.strokeStyle = 'rgba(255, 224, 130, 0.42)';
  ctx.lineWidth = Math.max(1.5, 1.5 * scale);
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, radius);
  ctx.fill();
  ctx.stroke();

  let cursorY = boxY + padY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  if (speakerLabel) {
    ctx.font = `800 ${badgeFontSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#FFE082';
    ctx.fillText(speakerLabel.toUpperCase(), width * 0.5, cursorY);
    cursorY += badgeExtra;
  }

  ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#FAF6F0';
  for (const line of lines) {
    ctx.fillText(line, width * 0.5, cursorY, boxW - padX * 2);
    cursorY += lineHeight;
  }

  ctx.restore();
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Gagal mengonversi frame kanvas ke gambar binary.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      mimeType === 'image/jpeg' ? quality : undefined,
    );
  });
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 0);
  });
}

/**
 * Deterministic offline frame-by-frame renderer that steps HaloStageEngine cleanly
 * at fixed Δt (zero dropped frames), composites 2D plate + WebGL + grading + optional overlays,
 * and streams JPEG/PNG frames directly into the server-side FFmpeg H.264 MP4 encoder.
 */
export function startDeterministicVideoRender(params: {
  engine: HaloStageEngine;
  config: DeterministicRenderConfig;
  durationSec: number;
  filename: string;
  renderFrame: (frameIndex: number, totalFrames: number) => void;
  getBgImg: () => HTMLImageElement | null;
  getBgFit: () => 'cover' | 'contain';
  getColorGrade?: () => ColorGradeSettings;
  getTimeOfDay?: () => TimeOfDaySettings;
  getSkyReplaced?: () => boolean;
  getStageLights?: () => StageLightsSettings;
  paintOverlay?: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    frameIndex: number,
    totalFrames: number,
  ) => void;
  autoDownload?: boolean;
  onProgress?: (progress: RenderProgress) => void;
  onComplete?: (result: DeterministicRenderResult) => void;
  onError?: (message: string) => void;
  onCancel?: () => void;
}): DeterministicRenderHandle {
  let cancelled = false;
  let running = true;
  let sessionId: string | null = null;
  const abortController = new AbortController();

  const {width, height} = resolveVideoResolution(params.config.resolution);
  const qualitySpec = resolveRenderQualitySpec(params.config.quality);
  const fps = params.config.fps;
  const totalFrames = computeTotalRenderFrames(params.durationSec, fps);
  const mp4Filename = params.filename.replace(/\.(webm|mp4)$/i, '') + '.mp4';

  const makeProgress = (
    phase: RenderProgress['phase'],
    frameIndex: number,
    elapsedSec: number,
  ): RenderProgress => {
    const done = Math.max(0, Math.min(totalFrames, frameIndex));
    const fpsRate = elapsedSec > 0.05 ? done / elapsedSec : 0;
    const etaSec = fpsRate > 0.05 ? (totalFrames - done) / fpsRate : 0;
    return {
      phase,
      frameIndex: done,
      totalFrames,
      percent: Math.round((done / totalFrames) * 100),
      fpsRate,
      etaSec,
      elapsedSec,
      width,
      height,
      fps,
      steppedMode: params.config.steppedMode,
      quality: params.config.quality,
      filename: mp4Filename,
    };
  };

  const promise = (async (): Promise<DeterministicRenderResult | null> => {
    let captureStarted = false;
    const t0 = performance.now();

    try {
      params.onProgress?.(makeProgress('starting', 0, 0));

      const startRes = await fetch('/api/video-render/start', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          width,
          height,
          fps,
          frameFormat: qualitySpec.frameFormat,
          crf: qualitySpec.crf,
          preset: qualitySpec.preset,
          filename: mp4Filename,
        }),
        signal: abortController.signal,
      });

      if (!startRes.ok) {
        const errPayload = (await startRes.json().catch(() => ({}))) as {error?: string};
        throw new Error(errPayload.error || `Gagal memulai server render (${startRes.status}).`);
      }

      const started = (await startRes.json()) as {
        sessionId: string;
        width: number;
        height: number;
        filename: string;
      };
      sessionId = started.sessionId;
      const outW = started.width;
      const outH = started.height;

      const compCanvas = document.createElement('canvas');
      compCanvas.width = outW;
      compCanvas.height = outH;
      const ctx = compCanvas.getContext('2d');
      if (!ctx) {
        throw new Error('Gagal membuat kanvas komposit untuk render video offline.');
      }

      params.engine.beginOfflineCapture(outW, outH, {
        steppedMode: params.config.steppedMode,
        steppedRate: params.config.steppedRate,
      });
      captureStarted = true;

      for (let f = 0; f < totalFrames; f++) {
        if (cancelled) {
          throw new DOMException('Render dibatalkan', 'AbortError');
        }

        params.renderFrame(f, totalFrames);
        params.engine.compositeCurrentFrameToCanvas(
          ctx,
          outW,
          outH,
          params.getBgImg(),
          params.getBgFit(),
          params.getColorGrade?.(),
          params.getTimeOfDay?.(),
          params.getSkyReplaced?.() ?? false,
          params.getStageLights?.(),
        );
        params.paintOverlay?.(ctx, outW, outH, f, totalFrames);

        const blob = await canvasToBlob(compCanvas, qualitySpec.mimeType, qualitySpec.jpegQuality);
        const frameRes = await fetch(`/api/video-render/${encodeURIComponent(sessionId)}/frame`, {
          method: 'POST',
          headers: {'Content-Type': qualitySpec.mimeType},
          body: blob,
          signal: abortController.signal,
        });
        if (!frameRes.ok) {
          const errPayload = (await frameRes.json().catch(() => ({}))) as {error?: string};
          throw new Error(
            errPayload.error || `Gagal mengirim frame ${f + 1}/${totalFrames} ke FFmpeg.`,
          );
        }

        const elapsedSec = (performance.now() - t0) / 1000;
        params.onProgress?.(makeProgress('rendering', f + 1, elapsedSec));
        await yieldToEventLoop();
      }

      params.onProgress?.(makeProgress('encoding', totalFrames, (performance.now() - t0) / 1000));
      const finishRes = await fetch(`/api/video-render/${encodeURIComponent(sessionId)}/finish`, {
        method: 'POST',
        signal: abortController.signal,
      });
      if (!finishRes.ok) {
        const errPayload = (await finishRes.json().catch(() => ({}))) as {error?: string};
        throw new Error(errPayload.error || 'FFmpeg gagal menyelesaikan encoding MP4.');
      }

      const result = (await finishRes.json()) as DeterministicRenderResult;
      sessionId = null; // completed cleanly — don't DELETE on cleanup

      if (params.autoDownload !== false) {
        const a = document.createElement('a');
        a.href = result.downloadUrl;
        a.download = result.filename;
        a.click();
      }

      params.onProgress?.(makeProgress('done', totalFrames, (performance.now() - t0) / 1000));
      params.onComplete?.(result);
      return result;
    } catch (err) {
      if (sessionId) {
        void fetch(`/api/video-render/${encodeURIComponent(sessionId)}`, {
          method: 'DELETE',
        }).catch(() => {});
        sessionId = null;
      }
      const isAbort =
        cancelled || (err instanceof DOMException && err.name === 'AbortError');
      if (isAbort) {
        params.onCancel?.();
        return null;
      }
      const message = err instanceof Error ? err.message : 'Gagal merender video MP4.';
      params.onError?.(message);
      return null;
    } finally {
      if (captureStarted) {
        params.engine.endOfflineCapture();
      }
      running = false;
    }
  })();

  return {
    cancel() {
      if (!running || cancelled) return;
      cancelled = true;
      abortController.abort();
    },
    isRunning() {
      return running;
    },
    promise,
  };
}

function pickSupportedVideoMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

/**
 * Fallback real-time WebM recorder (used only when server-side FFmpeg is unavailable).
 */
export function startStageVideoRecording(params: {
  engine: HaloStageEngine;
  getBgImg: () => HTMLImageElement | null;
  getBgFit: () => 'cover' | 'contain';
  getColorGrade?: () => ColorGradeSettings;
  getTimeOfDay?: () => TimeOfDaySettings;
  getSkyReplaced?: () => boolean;
  getStageLights?: () => StageLightsSettings;
  filename: string;
  fps?: number;
  onStop?: () => void;
  onError?: (message: string) => void;
}): StageVideoRecorderHandle | null {
  if (typeof MediaRecorder === 'undefined') {
    params.onError?.('Browser tidak mendukung perekaman video WebM.');
    return null;
  }

  const {width, height} = params.engine.getViewportSize();
  // Cap recording resolution cleanly at 1280px wide for crisp, fast 30fps WebM encoding
  const scale = width > 1280 ? 1280 / width : 1;
  const outW = Math.max(320, Math.round((width * scale) / 2) * 2);
  const outH = Math.max(180, Math.round((height * scale) / 2) * 2);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    params.onError?.('Gagal membuat kanvas perekaman video.');
    return null;
  }

  const fps = params.fps ?? 30;
  let recording = true;
  let rafId = 0;
  const chunks: BlobPart[] = [];

  // Draw initial frame immediately before capturing stream
  params.engine.compositeCurrentFrameToCanvas(
    ctx,
    outW,
    outH,
    params.getBgImg(),
    params.getBgFit(),
    params.getColorGrade?.(),
    params.getTimeOfDay?.(),
    params.getSkyReplaced?.() ?? false,
    params.getStageLights?.(),
  );

  const stream = canvas.captureStream(fps);
  const mimeType = pickSupportedVideoMimeType();
  let recorder: MediaRecorder;
  try {
    recorder = mimeType
      ? new MediaRecorder(stream, {mimeType, videoBitsPerSecond: 4_500_000})
      : new MediaRecorder(stream);
  } catch {
    params.onError?.('Perekam video WebM tidak tersedia di perangkat ini.');
    return null;
  }

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  recorder.onstop = () => {
    recording = false;
    cancelAnimationFrame(rafId);
    for (const track of stream.getTracks()) {
      track.stop();
    }
    if (chunks.length > 0) {
      const blob = new Blob(chunks, {type: mimeType || 'video/webm'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = params.filename.endsWith('.webm') ? params.filename : `${params.filename}.webm`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    params.onStop?.();
  };

  const pumpFrame = () => {
    if (!recording) return;
    params.engine.compositeCurrentFrameToCanvas(
      ctx,
      outW,
      outH,
      params.getBgImg(),
      params.getBgFit(),
      params.getColorGrade?.(),
      params.getTimeOfDay?.(),
      params.getSkyReplaced?.() ?? false,
      params.getStageLights?.(),
    );
    rafId = requestAnimationFrame(pumpFrame);
  };

  recorder.start(150);
  rafId = requestAnimationFrame(pumpFrame);

  return {
    stop() {
      if (!recording) return;
      recording = false;
      cancelAnimationFrame(rafId);
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    },
    isRecording() {
      return recording;
    },
  };
}
