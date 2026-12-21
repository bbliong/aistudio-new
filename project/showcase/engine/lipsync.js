/**
 * Pure, DOM-free DSP audio lip-sync analyzer for Puppet Studio 2D.
 *
 * Analyzes mono PCM audio per video frame using dual-band biquad filtering
 * (low formants 200-900 Hz vs bright sibilants/front vowels 2200-5500 Hz)
 * to produce `[open, wide, round]` mouth envelopes without external ML models.
 */
import { clamp01, mix } from "./math.js";

const round2 = (v) => Math.round(clamp01(v) * 100) / 100;

/**
 * Second-order IIR biquad filter pass (`"lp"` low-pass or `"hp"` high-pass).
 */
export function biquadFilter(samples, type, cutoffHz, sampleRate, q = 0.707) {
  const n = samples?.length ?? 0;
  const out = new Float32Array(n);
  if (n === 0 || sampleRate <= 0) return out;

  const w = (2 * Math.PI * cutoffHz) / sampleRate;
  const alpha = Math.sin(w) / (2 * q);
  const c = Math.cos(w);
  const a0 = 1 + alpha;
  const b =
    type === "lp"
      ? [(1 - c) / 2, 1 - c, (1 - c) / 2]
      : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  const a1 = -2 * c;
  const a2 = 1 - alpha;

  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < n; i++) {
    const v = samples[i];
    const o = (b[0] * v + b[1] * x1 + b[2] * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = o;
    out[i] = o;
  }
  return out;
}

/**
 * Analyze mono PCM float samples (`-1..1`) into per-frame `[open, wide, round]` tuples.
 */
export function analyzePcmLipSync(samples, { sampleRate = 16000, fps = 30 } = {}) {
  const safeRate = Math.max(1000, Number(sampleRate) || 16000);
  const safeFps = Math.max(1, Number(fps) || 30);
  const x = samples instanceof Float32Array ? samples : Float32Array.from(samples || []);
  if (x.length === 0) {
    return { fps: safeFps, frameCount: 0, frames: [] };
  }

  const low = biquadFilter(biquadFilter(x, "hp", 200, safeRate), "lp", 900, safeRate);
  const high = biquadFilter(biquadFilter(x, "hp", 2200, safeRate), "lp", 5500, safeRate);

  const hop = safeRate / safeFps;
  const frameCount = Math.ceil(x.length / hop);
  const rms = [];
  const lo = [];
  const hi = [];

  for (let f = 0; f < frameCount; f++) {
    const start = Math.floor(f * hop);
    const end = Math.min(x.length, Math.floor(start + hop * 1.5));
    let sumAll = 0;
    let sumLo = 0;
    let sumHi = 0;
    for (let i = start; i < end; i++) {
      sumAll += x[i] * x[i];
      sumLo += low[i] * low[i];
      sumHi += high[i] * high[i];
    }
    const len = Math.max(1, end - start);
    rms.push(Math.sqrt(sumAll / len));
    lo.push(Math.sqrt(sumLo / len));
    hi.push(Math.sqrt(sumHi / len));
  }

  const sorted = [...rms].sort((a, b) => a - b);
  const top = sorted[Math.floor(sorted.length * 0.97)] || 1;
  const noiseFloor = (sorted[Math.floor(sorted.length * 0.3)] || 0) * 1.5;

  const frames = [];
  let jaw = 0;
  for (let f = 0; f < frameCount; f++) {
    const v = Math.max(0, (rms[f] - noiseFloor) / Math.max(1e-6, top - noiseFloor));
    const target = Math.min(1, v ** 0.8);
    jaw += (target - jaw) * (target > jaw ? 0.7 : 0.45);
    const bright = hi[f] / Math.max(1e-6, lo[f] + hi[f]);
    const round = jaw * Math.max(0, 0.5 - bright) * 1.4;
    if (jaw > 0.06) {
      const openVal = jaw * 0.88 + jaw * (1 - bright) * 0.45 + round * 0.3 + Math.min(1, v) * 0.55;
      const wideVal = Math.min(1, bright * 1.6) * jaw;
      frames.push([round2(openVal), round2(wideVal), round2(round)]);
    } else {
      frames.push([0, 0, 0]);
    }
  }

  return {
    fps: safeFps,
    frameCount: frames.length,
    frames,
  };
}

/**
 * Decode an uncompressed PCM WAV buffer (8/16/24-bit integer or 32-bit float) to mono Float32Array.
 */
export function decodeWavPcm(arrayBufferOrUint8) {
  const bytes = arrayBufferOrUint8 instanceof Uint8Array
    ? arrayBufferOrUint8
    : new Uint8Array(arrayBufferOrUint8);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 44) throw new Error("Header WAV terlalu pendek.");
  const tag = (offset) => String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
  if (tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Error("Format bukan WAV RIFF/WAVE.");

  let offset = 12;
  let audioFormat = 1;
  let channels = 1;
  let sampleRate = 16000;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataSize = 0;

  while (offset + 8 <= bytes.byteLength) {
    const id = tag(offset);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === "fmt " && size >= 16) {
      audioFormat = view.getUint16(body, true);
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bitsPerSample = view.getUint16(body + 14, true);
    } else if (id === "data") {
      dataStart = body;
      dataSize = Math.min(size, bytes.byteLength - body);
      break;
    }
    offset = body + size + (size & 1);
  }

  if (dataStart < 0) throw new Error("Chunk data WAV tidak ditemukan.");
  const bytesPerSample = Math.max(1, bitsPerSample >> 3);
  const totalSamples = Math.floor(dataSize / (bytesPerSample * Math.max(1, channels)));
  const mono = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    let sum = 0;
    for (let ch = 0; ch < channels; ch++) {
      const pos = dataStart + (i * channels + ch) * bytesPerSample;
      let sample = 0;
      if (audioFormat === 3 && bitsPerSample === 32) {
        sample = view.getFloat32(pos, true);
      } else if (bitsPerSample === 16) {
        sample = view.getInt16(pos, true) / 32768;
      } else if (bitsPerSample === 24) {
        const raw = bytes[pos] | (bytes[pos + 1] << 8) | ((bytes[pos + 2] << 24) >> 8);
        sample = raw / 8388608;
      } else if (bitsPerSample === 8) {
        sample = (bytes[pos] - 128) / 128;
      }
      sum += sample;
    }
    mono[i] = sum / Math.max(1, channels);
  }

  return { sampleRate, channels, bitsPerSample, samples: mono };
}

/**
 * Slice frame-level `[open, wide, round]` data into a window `[startSec, endSec]`
 * ready to attach onto a `transcript[]` item (`mouthOpen`, `mouthWide`, `mouthRound`).
 */
export function sliceMouthTrack(mouthData, startSec, endSec) {
  const frames = mouthData?.frames ?? [];
  const fps = Math.max(1, mouthData?.fps || 30);
  if (frames.length === 0 || endSec <= startSec) {
    return { mouthOpen: [], mouthWide: [], mouthRound: [] };
  }
  const fStart = Math.max(0, Math.floor(startSec * fps));
  const fEnd = Math.min(frames.length - 1, Math.max(fStart + 1, Math.ceil(endSec * fps)));
  const mouthOpen = [];
  const mouthWide = [];
  const mouthRound = [];
  for (let i = fStart; i <= fEnd; i++) {
    const tuple = frames[i] || [0, 0, 0];
    mouthOpen.push(round2(tuple[0] ?? 0));
    mouthWide.push(round2(tuple[1] ?? 0));
    mouthRound.push(round2(tuple[2] ?? 0));
  }
  return { mouthOpen, mouthWide, mouthRound };
}

/**
 * Sample `[open, wide, round]` smoothly from either 1D scalar track or `[open, wide, round]` tuple track.
 */
export function sampleMouthEnvelopeAt(localT, lineDuration, openTrack, wideTrack = null, roundTrack = null) {
  if (!Array.isArray(openTrack) || openTrack.length < 2 || lineDuration <= 0) {
    return null;
  }
  const pos = clamp01(localT / lineDuration) * (openTrack.length - 1);
  const i = Math.min(Math.floor(pos), openTrack.length - 2);
  const alpha = pos - i;

  const readTuple = (entry) =>
    Array.isArray(entry) ? [entry[0] ?? 0, entry[1] ?? 0, entry[2] ?? 0] : [Number(entry) || 0, 0, 0];

  const [o0, w0, r0] = readTuple(openTrack[i]);
  const [o1, w1, r1] = readTuple(openTrack[i + 1]);

  const wide =
    Array.isArray(wideTrack) && wideTrack.length >= 2
      ? clamp01(mix(wideTrack[Math.min(i, wideTrack.length - 1)] ?? 0, wideTrack[Math.min(i + 1, wideTrack.length - 1)] ?? 0, alpha))
      : clamp01(mix(w0, w1, alpha));
  const round =
    Array.isArray(roundTrack) && roundTrack.length >= 2
      ? clamp01(mix(roundTrack[Math.min(i, roundTrack.length - 1)] ?? 0, roundTrack[Math.min(i + 1, roundTrack.length - 1)] ?? 0, alpha))
      : clamp01(mix(r0, r1, alpha));

  return {
    open: clamp01(mix(o0, o1, alpha)),
    wide,
    round,
  };
}

/**
 * Envelope amplitudo bicara per frame untuk showcase karakter.
 * Mengembalikan { fps, levels: number[] } dengan level 0..1 per frame.
 */
export function analyzePcmEnvelope(samples, sampleRate = 16000, fps = 24) {
  const result = analyzePcmLipSync(samples, { sampleRate, fps });
  return {
    fps: result.fps,
    levels: result.frames.map((f) => Math.max(0, Math.min(1, f[0] || 0))),
  };
}

/** Level amplitudo envelope pada waktu t detik (interpolasi linear). */
export function sampleSpeechLevel(envelope, tSec) {
  if (!envelope || !Array.isArray(envelope.levels) || envelope.levels.length === 0) return 0;
  const fps = Math.max(1, Number(envelope.fps) || 24);
  const pos = Math.max(0, Number(tSec) || 0) * fps;
  const i = Math.floor(pos);
  if (i >= envelope.levels.length - 1) return envelope.levels[envelope.levels.length - 1] || 0;
  const frac = pos - i;
  return envelope.levels[i] * (1 - frac) + envelope.levels[i + 1] * frac;
}
