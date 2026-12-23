/**
 * Generates synchronized 18.0s pilot audio WAV (44.1 kHz stereo PCM) matching
 * every dialog window and foley cue in project/movie-generator/scenes/three/naoki-crown-pilot.json.
 * Pure Node.js (zero external audio dependencies), deterministic seed.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const scenePath = resolve("project/movie-generator/scenes/three/naoki-crown-pilot.json");
const scene = JSON.parse(readFileSync(scenePath, "utf8"));
const outPath = resolve(scene.audio);
mkdirSync(dirname(outPath), { recursive: true });

const sampleRate = 44100;
const totalSamples = Math.round(scene.durationSec * sampleRate);
const left = new Float32Array(totalSamples);
const right = new Float32Array(totalSamples);

// Deterministic PRNG for soft room tone & footsteps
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

// 1. Soft warm living-room ambience that settles down in P1 (0..2.4s)
let lp = 0;
for (let i = 0; i < totalSamples; i++) {
  const t = i / sampleRate;
  const n = rand();
  lp = lp * 0.96 + n * 0.04;
  const settle = t < 2.2 ? 0.024 * (1 - t / 2.6) + 0.008 : 0.008;
  addSample(i, lp * settle, 0);
}

// 2. Foley cues aligned to cut timestamps
function addThump(tSec, dur, fStart, fEnd, gain, pan = 0) {
  const i0 = Math.floor(tSec * sampleRate);
  const len = Math.floor(dur * sampleRate);
  let phase = 0;
  for (let k = 0; k < len; k++) {
    const u = k / len;
    const f = fStart + (fEnd - fStart) * u;
    phase += (2 * Math.PI * f) / sampleRate;
    const env = Math.sin(Math.PI * Math.min(1, u * 5)) * Math.exp(-u * 5.2);
    addSample(i0 + k, Math.sin(phase) * env * gain, pan);
  }
}

function addChime(tSec, dur, freqs, gain, pan = 0) {
  const i0 = Math.floor(tSec * sampleRate);
  const len = Math.floor(dur * sampleRate);
  for (let k = 0; k < len; k++) {
    const u = k / len;
    const env = Math.min(1, u * 35) * Math.exp(-u * 4.5);
    let s = 0;
    for (const f of freqs) s += Math.sin((2 * Math.PI * f * k) / sampleRate) / freqs.length;
    addSample(i0 + k, s * env * gain, pan);
  }
}

// 3. Synchronized animatic formant voice cues for each dialog syllable/viseme
const FORMANT_FREQ = {
  A: [730, 1180],
  E: [530, 1840],
  I: [340, 2250],
  O: [500, 880],
  U: [350, 760],
  FV: [450, 1450],
  SZ: [600, 2400],
  TD: [420, 1700],
  L: [400, 1300],
};

function addVoiceCue(actorId, cutStart, line) {
  const basePitch = actorId === "naoki" ? 295 : actorId === "ido" ? 370 : 410;
  const pan = actorId === "ido" ? -0.35 : actorId === "naoki" ? 0.25 : 0.15;
  const vs = line.visemes ?? [];
  for (let idx = 0; idx < vs.length; idx++) {
    const curr = vs[idx];
    const nextT = idx + 1 < vs.length ? vs[idx + 1].t : line.endLocal;
    if (curr.v === "REST" || curr.v === "MBP" || curr.w <= 0) continue;
    const t0 = cutStart + curr.t;
    const dur = Math.max(0.05, nextT - curr.t);
    const i0 = Math.floor(t0 * sampleRate);
    const len = Math.floor(dur * sampleRate);
    const [f1, f2] = FORMANT_FREQ[curr.v] ?? [520, 1400];
    const pitchSlide = line.text.includes("!") ? 1.12 : 0.92;
    for (let k = 0; k < len; k++) {
      const u = k / len;
      const env = Math.sin(Math.PI * Math.min(1, u * 4)) * Math.sin(Math.PI * Math.min(1, (1 - u) * 4));
      const f0 = basePitch * (1 + (pitchSlide - 1) * u);
      const t = k / sampleRate;
      const sig = 0.55 * Math.sin(2 * Math.PI * f0 * t)
        + 0.3 * Math.sin(2 * Math.PI * f1 * t) * Math.sin(2 * Math.PI * f0 * t)
        + 0.15 * Math.sin(2 * Math.PI * f2 * t);
      addSample(i0 + k, sig * env * 0.26 * curr.w, pan);
    }
  }
}

for (const cut of scene.cuts) {
  for (const cue of cut.audioCues ?? []) {
    const t = cut.start + cue.t;
    if (cue.kind === "popo_land") addThump(t, 0.22, 130, 52, cue.gain * 0.55, 0.1);
    else if (cue.kind === "cushion_rustle") addThump(t, 0.25, 220, 120, cue.gain * 0.22, -0.35);
    else if (cue.kind === "footstep") addThump(t, 0.14, 115, 58, cue.gain * 0.48, 0.1);
    else if (cue.kind === "kneel_stop") addThump(t, 0.18, 95, 48, cue.gain * 0.42, -0.1);
    else if (cue.kind === "crown_place") addChime(t, 0.55, [880, 1320, 1760], cue.gain * 0.45, -0.25);
    else if (cue.kind === "popo_cheer") addChime(t, 0.72, [523.25, 659.25, 783.99, 1046.5], cue.gain * 0.35, 0.3);
  }
  for (const line of cut.dialog ?? []) addVoiceCue(line.actorId, cut.start, line);
}

// Encode 16-bit PCM WAV
const numChannels = 2;
const dataBytes = totalSamples * numChannels * 2;
const buf = Buffer.alloc(44 + dataBytes);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + dataBytes, 4);
buf.write("WAVEfmt ", 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(numChannels, 22);
buf.writeUInt32LE(sampleRate, 24);
buf.writeUInt32LE(sampleRate * numChannels * 2, 28);
buf.writeUInt16LE(numChannels * 2, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(dataBytes, 40);

let offset = 44;
for (let i = 0; i < totalSamples; i++) {
  const sL = Math.max(-1, Math.min(1, left[i]));
  const sR = Math.max(-1, Math.min(1, right[i]));
  buf.writeInt16LE(Math.round(sL * 32767), offset);
  buf.writeInt16LE(Math.round(sR * 32767), offset + 2);
  offset += 4;
}

writeFileSync(outPath, buf);
console.log(`Generated ${outPath} (${scene.durationSec}s, ${sampleRate}Hz stereo, ${buf.length} bytes)`);
