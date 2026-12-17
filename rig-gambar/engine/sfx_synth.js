/**
 * Pure procedural PCM 16-bit WAV synthesizer for the built-in SFX kit
 * (`whoosh-1..3`, `click`, `pop`, `ting`, `camera`, `snap`, `break`, `hit`, `drop`).
 * Zero external assets or network downloads required.
 */

export function encodeMonoWav16(samples, sampleRate = 44100) {
  const n = samples.length;
  const dataSize = n * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < n; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }
  return new Uint8Array(buf);
}

function makeNoise(seed = 1) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state / 4294967296) * 2 - 1;
  };
}

export function synthesizeSfxKit(sampleRate = 44100) {
  const mk = (durSec, fn) => {
    const n = Math.max(1, Math.round(durSec * sampleRate));
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = fn(i / sampleRate, i / n);
    return out;
  };

  const makeWhoosh = (dur, f0, f1, seed) => {
    const rnd = makeNoise(seed);
    let lp = 0;
    return mk(dur, (t, u) => {
      const env = Math.sin(Math.PI * u) ** 1.4;
      const cutoff = f0 + (f1 - f0) * Math.sin(Math.PI * u);
      const rc = Math.exp((-2 * Math.PI * cutoff) / sampleRate);
      lp = rc * lp + (1 - rc) * rnd();
      return lp * env * 0.85;
    });
  };

  const r1 = makeNoise(11);
  const r2 = makeNoise(29);

  return {
    "whoosh-1.wav": makeWhoosh(0.28, 320, 1450, 3),
    "whoosh-2.wav": makeWhoosh(0.24, 420, 1850, 7),
    "whoosh-3.wav": makeWhoosh(0.32, 260, 1200, 13),
    "click.wav": mk(0.055, (t, u) => Math.sin(2 * Math.PI * (1600 - 900 * u) * t) * Math.exp(-u * 10) * 0.48),
    "pop.wav": mk(0.11, (t, u) => Math.sin(2 * Math.PI * (240 + 520 * Math.min(1, u * 3)) * t) * Math.exp(-u * 8) * 0.65),
    "ting.wav": mk(0.38, (t, u) => (Math.sin(2 * Math.PI * 1320 * t) + 0.45 * Math.sin(2 * Math.PI * 2640 * t)) * Math.exp(-u * 6.5) * 0.45),
    "camera.wav": mk(0.14, (t, u) => (r1() * 0.45 * Math.exp(-u * 14) + Math.sin(2 * Math.PI * (180 - 110 * u) * t) * Math.exp(-u * 9)) * 0.7),
    "snap.wav": mk(0.09, (t, u) => (r2() * 0.55 + Math.sin(2 * Math.PI * 1950 * t) * 0.35) * Math.exp(-u * 12) * 0.72),
    "break.wav": mk(0.34, (t, u) => (r1() * 0.5 * Math.exp(-u * 5) + Math.sin(2 * Math.PI * (110 - 65 * u) * t) * Math.exp(-u * 4.5) * 0.75)),
    "hit.wav": mk(0.16, (t, u) => Math.sin(2 * Math.PI * (165 - 115 * u) * t) * Math.exp(-u * 9) * 0.85),
    "drop.wav": mk(0.15, (t, u) => Math.sin(2 * Math.PI * (120 - 55 * u) * t) * Math.exp(-u * 7.5) * 0.72),
  };
}
