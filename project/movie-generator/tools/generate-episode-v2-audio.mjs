/**
 * Generates synchronized 87.7s stereo 44.1 kHz PCM WAV audio for Stage 8 full episode
 * (project/movie-generator/scenes/audio/naoki-imajinasi-v2.wav).
 *
 * Includes:
 *  - Warm pastel marimba/bell playful motif that organically ducks & softens during S22 (Ido sad beat)
 *    and swells warmly for the S27–S30 finale.
 *  - Per-character pitch-distinct formant speech cues aligned to EVERY dialogue syllable/viseme.
 *  - Foley cues (jumps, sparkle chime on S10 Toy City & S27 crown handoff, tumble bonk on S29, shutter on S30).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const scene = JSON.parse(readFileSync(resolve("project/movie-generator/scenes/three/naoki-imajinasi-v2.json"), "utf8"));
const outPath = resolve(scene.audio);
mkdirSync(dirname(outPath), { recursive: true });

const SR = 44100;
const totalSamples = Math.round(scene.durationSec * SR);
const left = new Float32Array(totalSamples);
const right = new Float32Array(totalSamples);

let seed = 20261223;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 0xffffffff) * 2 - 1;
};

function addSample(idx, val, pan = 0) {
  if (idx < 0 || idx >= totalSamples) return;
  const gL = Math.cos(((pan + 1) * Math.PI) / 4);
  const gR = Math.sin(((pan + 1) * Math.PI) / 4);
  left[idx] += val * gL;
  right[idx] += val * gR;
}

function addBell(tSec, dur, freq, gain, pan = 0) {
  const i0 = Math.floor(tSec * SR);
  const len = Math.floor(dur * SR);
  for (let k = 0; k < len; k++) {
    const u = k / len;
    const env = Math.min(1, u * 40) * Math.exp(-u * 4.8);
    const s = Math.sin((2 * Math.PI * freq * k) / SR) * 0.72 + Math.sin((2 * Math.PI * freq * 2 * k) / SR) * 0.28;
    addSample(i0 + k, s * env * gain, pan);
  }
}

function addThump(tSec, dur, f0, f1, gain, pan = 0) {
  const i0 = Math.floor(tSec * SR);
  const len = Math.floor(dur * SR);
  let ph = 0;
  for (let k = 0; k < len; k++) {
    const u = k / len;
    ph += (2 * Math.PI * (f0 + (f1 - f0) * u)) / SR;
    const env = Math.sin(Math.PI * Math.min(1, u * 6)) * Math.exp(-u * 5.0);
    addSample(i0 + k, Math.sin(ph) * env * gain, pan);
  }
}

const s22 = scene.cuts.find((c) => c.id === "S22");
const s27 = scene.cuts.find((c) => c.id === "S27");

// 1. Soft room tone + warm Bluey-inspired marimba melody (ducks & softens during S22 sad beat!)
let lp = 0;
for (let i = 0; i < totalSamples; i++) {
  const n = rand();
  lp = lp * 0.965 + n * 0.035;
  addSample(i, lp * 0.008, 0);
}

const cheerfulNotes = [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66];
const gentleMinor = [220.0, 261.63, 329.63, 293.66];
for (let beat = 0; beat < Math.floor(scene.durationSec / 0.45); beat++) {
  const t = beat * 0.45;
  const inSad = t >= s22.start && t <= s22.end + 1.5;
  const inFinale = t >= s27.start + 2.2;
  if (inSad) {
    if (beat % 3 === 0) {
      const f = gentleMinor[(beat / 3) % gentleMinor.length];
      addBell(t, 1.15, f, 0.038, -0.15);
    }
  } else {
    const f = cheerfulNotes[beat % cheerfulNotes.length];
    const gain = inFinale ? 0.072 : 0.055;
    addBell(t, 0.36, f, gain, (beat % 2 === 0 ? -0.22 : 0.22));
    if (beat % 4 === 0) addBell(t, 0.55, f * 0.5, gain * 0.7, 0);
  }
}

// 2. Character-distinct voice formant cues aligned to every cut's viseme timeline
const PITCH = {
  naoki: 340,
  popo: 390,
  ido: 430,
  cupi: 375,
  bambang: 165,
  ireng: 190,
  belang: 350,
  bobol: 225,
  pobi: 365,
  pobo: 325,
  poncat: 285,
  pontu: 395,
  all: 360,
};
const FORMANT = {
  A: [730, 1180],
  I: [340, 2250],
  O: [500, 880],
  FV: [1400, 2600],
  MBP: [260, 480],
};

for (const cut of scene.cuts) {
  const baseF0 = PITCH[cut.speaker] ?? 320;
  const isQuiet = cut.id === "S22";
  const gain = isQuiet ? 0.085 : 0.14;
  for (const [idx, seg] of cut.dialog.visemes.entries()) {
    const t0 = cut.start + seg.t0;
    const dur = Math.max(0.05, seg.t1 - seg.t0);
    const i0 = Math.floor(t0 * SR);
    const len = Math.floor(dur * SR);
    const [f1, f2] = FORMANT[seg.viseme] ?? FORMANT.A;
    const f0 = baseF0 * (1 + Math.sin(idx * 0.9) * 0.07);
    const pan = cut.speaker === "ido" ? -0.25 : cut.speaker === "popo" ? -0.18 : 0.08;
    for (let k = 0; k < len; k++) {
      const u = k / len;
      const env = Math.sin(Math.PI * u) ** 0.7;
      const glottal = Math.sin((2 * Math.PI * f0 * k) / SR) * 0.55 + Math.sin((2 * Math.PI * f0 * 2 * k) / SR) * 0.25;
      const vowel = Math.sin((2 * Math.PI * f1 * k) / SR) * 0.35 + Math.sin((2 * Math.PI * f2 * k) / SR) * 0.18;
      const sample = (glottal * 0.5 + vowel * 0.5) * env * gain * (seg.viseme === "MBP" ? 0.45 : 1.0);
      addSample(i0 + k, sample, pan);
    }
  }

  // Story foley accents
  if (cut.id === "S10") {
    // Sparkle fanfare when Toy City appears!
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => addBell(cut.start + 0.2 + idx * 0.11, 0.55, f, 0.11, -0.2 + idx * 0.14));
  } else if (cut.id === "S18" || cut.id === "S19") {
    // Rapid chase footstep patter
    for (let s = 0; s < Math.floor(cut.durationSec / 0.24); s++) {
      addThump(cut.start + s * 0.24, 0.07, 175, 75, 0.075, (s % 2 ? 0.25 : -0.25));
    }
  } else if (cut.id === "S27") {
    // Magical warm chime right as the crown lands on Ido's head (+2.45s)!
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => addBell(cut.start + 2.40 + idx * 0.09, 0.85, f, 0.11, -0.15 + idx * 0.08));
  } else if (cut.id === "S29") {
    // Cartoon tumble bonk!
    addThump(cut.start + 1.45, 0.28, 220, 58, 0.24, 0);
  } else if (cut.id === "S30") {
    // Camera shutter click at finale photo beat!
    const iSnap = Math.floor((cut.start + 2.1) * SR);
    for (let k = 0; k < Math.floor(0.055 * SR); k++) {
      const env = Math.exp((-k / SR) * 85);
      addSample(iSnap + k, rand() * env * 0.28, 0);
    }
    addBell(cut.start + 2.15, 0.9, 1046.5, 0.09, 0);
  }
}

// Normalize gently & write standard 16-bit stereo WAV
let peak = 0.001;
for (let i = 0; i < totalSamples; i++) {
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
}
const norm = Math.min(1.0, 0.86 / peak);
const dataBytes = totalSamples * 4;
const buf = Buffer.alloc(44 + dataBytes);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + dataBytes, 4);
buf.write("WAVE", 8);
buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(dataBytes, 40);
let off = 44;
for (let i = 0; i < totalSamples; i++) {
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(left[i] * norm * 32767))), off);
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(right[i] * norm * 32767))), off + 2);
  off += 4;
}
writeFileSync(outPath, buf);
console.log(JSON.stringify({ ok: true, outPath: scene.audio, durationSec: scene.durationSec, bytes: buf.length, peak: Number(peak.toFixed(3)) }));
