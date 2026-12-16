/**
 * Browser-side video export helper for Puppet Studio 2D.
 * Uses MediaRecorder with native H.264/MP4 when supported by Chrome/Edge,
 * falling back cleanly to WebM if MP4 recording is unavailable.
 */

const CANDIDATE_MIME_TYPES = [
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4;codecs=avc1",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8",
  "video/webm",
];

/**
 * Pure helper: pick the best supported MediaRecorder MIME type and file extension.
 */
export function selectSupportedVideoMimeType(isTypeSupported) {
  if (typeof isTypeSupported !== "function") return null;
  for (const mimeType of CANDIDATE_MIME_TYPES) {
    if (isTypeSupported(mimeType)) {
      return {
        mimeType,
        ext: mimeType.startsWith("video/mp4") ? "mp4" : "webm",
      };
    }
  }
  return null;
}

/**
 * Render `1..frameCount` onto `canvas` at `fps` while recording to a video Blob.
 */
export async function exportCanvasToVideo({
  canvas,
  frameCount,
  fps = 30,
  renderFrameAt,
  onProgress,
  videoBitsPerSecond = 12_000_000,
}) {
  if (typeof MediaRecorder === "undefined" || typeof canvas?.captureStream !== "function") {
    throw new Error("Browser tidak mendukung perekaman video Canvas (MediaRecorder).");
  }
  const picked = selectSupportedVideoMimeType((type) => MediaRecorder.isTypeSupported(type));
  if (!picked) {
    throw new Error("Tidak ada codec video (MP4/WebM) yang didukung oleh browser ini.");
  }

  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType: picked.mimeType,
    videoBitsPerSecond,
  });
  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: picked.mimeType }));
    recorder.onerror = (e) => reject(e.error || new Error("Gagal merekam video."));
  });

  const frameMs = 1000 / Math.max(1, fps);
  recorder.start(250);

  for (let frame = 1; frame <= frameCount; frame++) {
    const tStart = performance.now();
    renderFrameAt(frame);
    if (onProgress) onProgress(frame, frameCount);
    const elapsed = performance.now() - tStart;
    const waitMs = Math.max(1, frameMs - elapsed);
    await new Promise((r) => setTimeout(r, waitMs));
  }

  recorder.stop();
  const blob = await stopped;
  for (const track of stream.getTracks()) track.stop();

  return {
    blob,
    ext: picked.ext,
    mimeType: picked.mimeType,
  };
}
