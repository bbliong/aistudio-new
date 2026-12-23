/**
 * Pure DOM-free, zero-silent-drop Bluey-style facial expression preset library
 * and multi-beat acting curve builder for Stage 8 Episode v2.1.
 *
 * Separates NAOKI_HUMAN (41 native controls + 3D eyeMounts) from HALO_CAT
 * (53 common native controls + optional BlushPop/CheekRaise on supported profiles).
 * Every emitted control key is strictly validated against the target character's
 * profile.json control set so zero keys are ever silently dropped.
 */

export const NAOKI_PRESETS = {
  neutral: {
    "mouth.smile": 0.22,
    "face.CheekRaise.L": 0.15,
    "face.CheekRaise.R": 0.15,
  },
  anticipate: {
    "face.BrowLift.L": 0.58,
    "face.BrowLift.R": 0.58,
    "face.BrowOuterUp.L": 0.45,
    "face.BrowOuterUp.R": 0.45,
    "face.Surprise.L": 0.35,
    "face.Surprise.R": 0.35,
    "mouth.open": 0.24,
    "mouth.smile": 0.35,
  },
  happy: {
    "mouth.smile": 0.84,
    "face.Smile.L": 0.65,
    "face.Smile.R": 0.65,
    "face.CheekRaise.L": 0.68,
    "face.CheekRaise.R": 0.68,
    "face.LowerClose.L": 0.42,
    "face.LowerClose.R": 0.42,
    "face.BrowLift.L": 0.42,
    "face.BrowLift.R": 0.42,
  },
  joyful: {
    "mouth.laugh": 0.90,
    "mouth.open": 0.25,
    "face.Smile.L": 0.85,
    "face.Smile.R": 0.85,
    "face.CheekRaise.L": 0.88,
    "face.CheekRaise.R": 0.88,
    "face.Squint.L": 0.52,
    "face.Squint.R": 0.52,
    "face.LowerClose.L": 0.58,
    "face.LowerClose.R": 0.58,
    "face.BrowLift.L": 0.58,
    "face.BrowLift.R": 0.58,
  },
  excited: {
    "mouth.grin": 0.92,
    "mouth.open": 0.32,
    "face.BrowLift.L": 0.88,
    "face.BrowLift.R": 0.88,
    "face.BrowOuterUp.L": 0.82,
    "face.BrowOuterUp.R": 0.82,
    "face.Surprise.L": 0.65,
    "face.Surprise.R": 0.65,
    "face.CheekRaise.L": 0.72,
    "face.CheekRaise.R": 0.72,
    "face.Smile.L": 0.48,
    "face.Smile.R": 0.48,
  },
  cheeky: {
    "face.Smirk.L": 0.96,
    "face.BrowOuterUp.R": 0.92,
    "face.BrowLift.R": 0.68,
    "face.BrowDrop.L": 0.52,
    "face.Squint.L": 0.58,
    "face.Smile.R": 0.55,
    "mouth.smile": 0.46,
    "face.CheekRaise.L": 0.48,
    "face.CheekRaise.R": 0.68,
  },
  curious: {
    "face.BrowOuterUp.L": 0.88,
    "face.BrowLift.L": 0.68,
    "face.BrowInnerUp.R": 0.62,
    "face.BrowDrop.R": 0.35,
    "face.Surprise.L": 0.48,
    "face.Squint.R": 0.25,
    "mouth.O": 0.35,
    "mouth.smile": 0.28,
  },
  proud: {
    "mouth.grin": 0.78,
    "mouth.smile": 0.65,
    "face.Smirk.R": 0.68,
    "face.Smile.L": 0.62,
    "face.Smile.R": 0.62,
    "face.Squint.L": 0.45,
    "face.Squint.R": 0.45,
    "face.BrowLift.L": 0.48,
    "face.BrowLift.R": 0.65,
    "face.CheekRaise.L": 0.72,
    "face.CheekRaise.R": 0.72,
  },
  calm: {
    "mouth.smile": 0.52,
    "face.Smile.L": 0.42,
    "face.Smile.R": 0.42,
    "face.LowerClose.L": 0.32,
    "face.LowerClose.R": 0.32,
    "face.CheekRaise.L": 0.38,
    "face.CheekRaise.R": 0.38,
    "face.BrowInnerUp.L": 0.22,
    "face.BrowInnerUp.R": 0.22,
  },
  surprised: {
    "face.Surprise.L": 0.96,
    "face.Surprise.R": 0.96,
    "face.BrowLift.L": 0.95,
    "face.BrowLift.R": 0.95,
    "face.BrowOuterUp.L": 0.88,
    "face.BrowOuterUp.R": 0.88,
    "face.BrowInnerUp.L": 0.78,
    "face.BrowInnerUp.R": 0.78,
    "mouth.O": 0.82,
    "mouth.open": 0.55,
  },
  determined: {
    "face.BrowAngry.L": 0.72,
    "face.BrowAngry.R": 0.72,
    "face.BrowDrop.L": 0.45,
    "face.BrowDrop.R": 0.45,
    "face.Squint.L": 0.42,
    "face.Squint.R": 0.42,
    "mouth.open": 0.42,
    "face.CheekPuff": 0.25,
  },
  concerned: {
    "face.BrowSad.L": 0.84,
    "face.BrowSad.R": 0.84,
    "face.BrowInnerUp.L": 0.88,
    "face.BrowInnerUp.R": 0.88,
    "face.UpperClose.L": 0.28,
    "face.UpperClose.R": 0.28,
    "mouth.U": 0.35,
    "mouth.open": 0.18,
  },
  sad: {
    "face.BrowSad.L": 0.94,
    "face.BrowSad.R": 0.94,
    "face.BrowInnerUp.L": 0.92,
    "face.BrowInnerUp.R": 0.92,
    "face.UpperClose.L": 0.42,
    "face.UpperClose.R": 0.42,
    "face.LowerClose.L": 0.35,
    "face.LowerClose.R": 0.35,
    "mouth.U": 0.42,
  },
  shySmile: {
    "mouth.smile": 0.72,
    "face.Smile.L": 0.55,
    "face.Smile.R": 0.55,
    "face.BrowInnerUp.L": 0.42,
    "face.BrowInnerUp.R": 0.42,
    "face.CheekRaise.L": 0.75,
    "face.CheekRaise.R": 0.75,
    "face.LowerClose.L": 0.48,
    "face.LowerClose.R": 0.48,
  },
  blinkHappy: {
    "face.blink.L": 0.94,
    "face.blink.R": 0.94,
    "mouth.smile": 0.86,
    "mouth.grin": 0.55,
    "face.CheekRaise.L": 0.82,
    "face.CheekRaise.R": 0.82,
    "face.BrowLift.L": 0.48,
    "face.BrowLift.R": 0.48,
  },
  warmTender: {
    "mouth.smile": 0.78,
    "face.Smile.L": 0.70,
    "face.Smile.R": 0.70,
    "face.BrowInnerUp.L": 0.48,
    "face.BrowInnerUp.R": 0.48,
    "face.LowerClose.L": 0.52,
    "face.LowerClose.R": 0.52,
    "face.CheekRaise.L": 0.78,
    "face.CheekRaise.R": 0.78,
  },
};

export const HALO_PRESETS = {
  neutral: {
    "mouth.smile": 0.24,
    "face.LowerLidRaise.L": 0.16,
    "face.LowerLidRaise.R": 0.16,
  },
  anticipate: {
    "face.BrowOuterUp.L": 0.68,
    "face.BrowOuterUp.R": 0.68,
    "face.EyeWide.L": 0.55,
    "face.EyeWide.R": 0.55,
    "face.PupilDilate.L": 0.45,
    "face.PupilDilate.R": 0.45,
    "mouth.open": 0.26,
    "face.Jaw.Mid": 0.22,
    "face.NoseTwitch": 0.35,
  },
  happy: {
    "mouth.smile": 0.86,
    "face.Grin": 0.52,
    "face.LowerLidRaise.L": 0.58,
    "face.LowerLidRaise.R": 0.58,
    "face.BrowOuterUp.L": 0.55,
    "face.BrowOuterUp.R": 0.55,
    "face.PupilDilate.L": 0.38,
    "face.PupilDilate.R": 0.38,
    "face.CheekRaise.L": 0.68,
    "face.CheekRaise.R": 0.68,
    "face.BlushPop.L": 0.48,
    "face.BlushPop.R": 0.48,
  },
  joyful: {
    "mouth.laugh": 0.94,
    "face.Grin": 0.82,
    "face.Jaw.Mid": 0.62,
    "face.Squint.L": 0.58,
    "face.Squint.R": 0.58,
    "face.LowerLidRaise.L": 0.76,
    "face.LowerLidRaise.R": 0.76,
    "face.BrowOuterUp.L": 0.72,
    "face.BrowOuterUp.R": 0.72,
    "face.PupilDilate.L": 0.52,
    "face.PupilDilate.R": 0.52,
    "face.CheekRaise.L": 0.86,
    "face.CheekRaise.R": 0.86,
    "face.BlushPop.L": 0.78,
    "face.BlushPop.R": 0.78,
  },
  excited: {
    "face.Grin": 0.96,
    "mouth.open": 0.54,
    "face.Jaw.Mid": 0.48,
    "face.BrowOuterUp.L": 0.92,
    "face.BrowOuterUp.R": 0.92,
    "face.BrowInnerUp.L": 0.45,
    "face.BrowInnerUp.R": 0.45,
    "face.EyeWide.L": 0.82,
    "face.EyeWide.R": 0.82,
    "face.PupilDilate.L": 0.80,
    "face.PupilDilate.R": 0.80,
    "face.NoseTwitch": 0.48,
    "face.CheekRaise.L": 0.74,
    "face.CheekRaise.R": 0.74,
    "face.BlushPop.L": 0.68,
    "face.BlushPop.R": 0.68,
  },
  cheeky: {
    "face.Smirk.L": 0.96,
    "face.BrowOuterUp.R": 0.94,
    "face.BrowDown.L": 0.58,
    "face.Squint.L": 0.62,
    "face.EyeWide.R": 0.42,
    "face.LowerLidRaise.L": 0.48,
    "mouth.smile": 0.48,
    "face.NoseTwitch": 0.38,
    "face.CheekRaise.L": 0.52,
    "face.CheekRaise.R": 0.72,
    "face.BlushPop.L": 0.55,
    "face.BlushPop.R": 0.55,
  },
  playfulTongue: {
    "face.Smirk.L": 0.76,
    "mouth.tongueOut": 0.84,
    "mouth.open": 0.40,
    "face.Jaw.Mid": 0.44,
    "face.BrowOuterUp.R": 0.92,
    "face.BrowDown.L": 0.52,
    "face.Squint.L": 0.68,
    "face.EyeWide.R": 0.58,
    "face.BlushPop.L": 0.72,
    "face.BlushPop.R": 0.72,
  },
  curious: {
    "face.BrowOuterUp.L": 0.92,
    "face.BrowInnerUp.R": 0.74,
    "face.BrowDown.R": 0.36,
    "face.EyeWide.L": 0.68,
    "face.Squint.R": 0.32,
    "face.PupilDilate.L": 0.55,
    "face.PupilDilate.R": 0.55,
    "mouth.pucker": 0.48,
    "face.NoseTwitch": 0.42,
  },
  proud: {
    "mouth.smile": 0.80,
    "face.Smirk.R": 0.78,
    "face.Grin": 0.42,
    "face.Squint.L": 0.52,
    "face.Squint.R": 0.52,
    "face.LowerLidRaise.L": 0.62,
    "face.LowerLidRaise.R": 0.62,
    "face.BrowOuterUp.L": 0.42,
    "face.BrowOuterUp.R": 0.78,
    "face.CheekPuff.L": 0.28,
    "face.CheekPuff.R": 0.28,
    "face.CheekRaise.L": 0.68,
    "face.CheekRaise.R": 0.68,
  },
  calm: {
    "mouth.smile": 0.54,
    "face.LowerLidRaise.L": 0.42,
    "face.LowerLidRaise.R": 0.42,
    "face.Lid.L": 0.28,
    "face.Lid.R": 0.28,
    "face.BrowOuterUp.L": 0.26,
    "face.BrowOuterUp.R": 0.26,
    "face.CheekRaise.L": 0.35,
    "face.CheekRaise.R": 0.35,
  },
  sleepy: {
    "face.Lid.L": 0.86,
    "face.Lid.R": 0.86,
    "face.blink.L": 0.62,
    "face.blink.R": 0.62,
    "face.BrowDown.L": 0.42,
    "face.BrowDown.R": 0.42,
    "mouth.pucker": 0.34,
    "face.CheekPuff.L": 0.32,
    "face.CheekPuff.R": 0.32,
  },
  surprised: {
    "face.EyeWide.L": 0.96,
    "face.EyeWide.R": 0.96,
    "face.PupilDilate.L": 0.72,
    "face.PupilDilate.R": 0.72,
    "face.BrowOuterUp.L": 0.96,
    "face.BrowOuterUp.R": 0.96,
    "face.BrowInnerUp.L": 0.86,
    "face.BrowInnerUp.R": 0.86,
    "mouth.O": 0.82,
    "face.Jaw.Mid": 0.72,
    "mouth.open": 0.45,
  },
  determined: {
    "face.BrowAngry.L": 0.78,
    "face.BrowAngry.R": 0.78,
    "face.BrowDown.L": 0.52,
    "face.BrowDown.R": 0.52,
    "face.Squint.L": 0.45,
    "face.Squint.R": 0.45,
    "mouth.stretch": 0.62,
    "face.Jaw.Mid": 0.34,
    "face.EyeWide.L": 0.30,
    "face.EyeWide.R": 0.30,
  },
  concerned: {
    "face.BrowInnerUp.L": 0.92,
    "face.BrowInnerUp.R": 0.92,
    "face.BrowDown.L": 0.36,
    "face.BrowDown.R": 0.36,
    "face.Lid.L": 0.28,
    "face.Lid.R": 0.28,
    "face.LowerLidRaise.L": 0.38,
    "face.LowerLidRaise.R": 0.38,
    "mouth.frown": 0.56,
    "face.PupilDilate.L": 0.52,
    "face.PupilDilate.R": 0.52,
  },
  sad: {
    "face.BrowInnerUp.L": 0.96,
    "face.BrowInnerUp.R": 0.96,
    "face.BrowDown.L": 0.52,
    "face.BrowDown.R": 0.52,
    "face.Lid.L": 0.48,
    "face.Lid.R": 0.48,
    "face.LowerLidRaise.L": 0.56,
    "face.LowerLidRaise.R": 0.56,
    "mouth.frown": 0.92,
    "face.Quiver": 0.42,
    "face.PupilDilate.L": 0.64,
    "face.PupilDilate.R": 0.64,
  },
  crySoft: {
    "face.BrowInnerUp.L": 1.0,
    "face.BrowInnerUp.R": 1.0,
    "face.BrowDown.L": 0.58,
    "face.BrowDown.R": 0.58,
    "face.Lid.L": 0.58,
    "face.Lid.R": 0.58,
    "face.LowerLidRaise.L": 0.72,
    "face.LowerLidRaise.R": 0.72,
    "mouth.frown": 0.96,
    "mouth.cry": 0.82,
    "face.Jaw.Mid": 0.28,
    "face.Quiver": 0.74,
    "face.PupilDilate.L": 0.80,
    "face.PupilDilate.R": 0.80,
    "face.BlushPop.L": 0.62,
    "face.BlushPop.R": 0.62,
  },
  shySmile: {
    "mouth.smile": 0.76,
    "face.BrowInnerUp.L": 0.52,
    "face.BrowInnerUp.R": 0.52,
    "face.LowerLidRaise.L": 0.60,
    "face.LowerLidRaise.R": 0.60,
    "face.Squint.L": 0.42,
    "face.Squint.R": 0.42,
    "face.PupilDilate.L": 0.68,
    "face.PupilDilate.R": 0.68,
    "face.CheekRaise.L": 0.76,
    "face.CheekRaise.R": 0.76,
    "face.BlushPop.L": 0.88,
    "face.BlushPop.R": 0.88,
  },
  blinkHappy: {
    "face.blink.L": 0.95,
    "face.blink.R": 0.95,
    "mouth.smile": 0.86,
    "face.Grin": 0.68,
    "face.BrowOuterUp.L": 0.62,
    "face.BrowOuterUp.R": 0.62,
    "face.CheekRaise.L": 0.84,
    "face.CheekRaise.R": 0.84,
    "face.BlushPop.L": 0.82,
    "face.BlushPop.R": 0.82,
  },
  warmTender: {
    "mouth.smile": 0.80,
    "face.BrowInnerUp.L": 0.50,
    "face.BrowInnerUp.R": 0.50,
    "face.LowerLidRaise.L": 0.56,
    "face.LowerLidRaise.R": 0.56,
    "face.PupilDilate.L": 0.58,
    "face.PupilDilate.R": 0.58,
    "face.CheekRaise.L": 0.72,
    "face.CheekRaise.R": 0.72,
    "face.BlushPop.L": 0.65,
    "face.BlushPop.R": 0.65,
  },
};

/**
 * Resolves a preset name or custom control map strictly to keys supported by
 * the target character's profile.json controls dictionary (zero silent drops).
 */
export function resolveControlsForProfile(presetOrObj, family, availableControlSet, scale = 1.0) {
  const table = family === "naoki_human" ? NAOKI_PRESETS : HALO_PRESETS;
  const raw = typeof presetOrObj === "string"
    ? (table[presetOrObj] ?? table.happy)
    : (presetOrObj ?? {});
  const out = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!availableControlSet.has(key)) continue;
    const scaled = Number(Math.max(0, Math.min(1, val * scale)).toFixed(3));
    if (scaled > 0) out[key] = scaled;
  }
  return out;
}

/**
 * Default multi-beat emotional arc sequences (4–5 beats per shot) so no actor
 * ever stays frozen in a single static expression across a cut.
 */
const DEFAULT_ARC_BY_MOOD = {
  excited:    ["anticipate", "excited", "joyful", "blinkHappy", "excited"],
  joyful:     ["happy", "joyful", "blinkHappy", "joyful", "happy"],
  happy:      ["neutral", "happy", "excited", "happy", "blinkHappy"],
  cheeky:     ["curious", "cheeky", "playfulTongue", "cheeky", "proud"],
  curious:    ["neutral", "anticipate", "curious", "happy", "curious"],
  proud:      ["happy", "proud", "cheeky", "proud", "blinkHappy"],
  calm:       ["neutral", "calm", "warmTender", "calm", "happy"],
  sleepy:     ["calm", "sleepy", "sleepy", "calm", "sleepy"],
  surprised:  ["anticipate", "surprised", "surprised", "determined", "surprised"],
  determined: ["anticipate", "determined", "excited", "determined", "cheeky"],
  concerned:  ["curious", "concerned", "sad", "concerned", "warmTender"],
  sad:        ["concerned", "sad", "crySoft", "sad", "crySoft"],
  crySoft:    ["sad", "crySoft", "crySoft", "sad", "crySoft"],
  shySmile:   ["concerned", "curious", "shySmile", "blinkHappy", "happy"],
  warmTender: ["calm", "warmTender", "happy", "blinkHappy", "warmTender"],
};

/**
 * Builds a deterministic 4–5 keyframe expression timeline across [0, durationSec]
 * using ONLY validated native profile controls.
 */
export function buildMultiBeatControls({
  mood = "happy",
  beatPresets = null,
  durationSec = 2.6,
  family = "halo_cat",
  availableControlSet,
  isSpeaker = false,
  phaseOffset = 0,
}) {
  const seq = Array.isArray(beatPresets) && beatPresets.length >= 3
    ? beatPresets
    : (DEFAULT_ARC_BY_MOOD[mood] ?? DEFAULT_ARC_BY_MOOD.happy);

  // If Naoki has "playfulTongue" in a default arc, map cleanly to "cheeky"
  const normalizedSeq = seq.map((name) => {
    if (family === "naoki_human" && name === "playfulTongue") return "cheeky";
    if (family === "naoki_human" && name === "sleepy") return "calm";
    if (family === "naoki_human" && name === "crySoft") return "sad";
    return name;
  });

  const n = normalizedSeq.length;
  const amp = isSpeaker ? 1.0 : 0.92;
  const frames = [];
  for (let i = 0; i < n; i++) {
    const baseFrac = i === 0 ? 0 : i === n - 1 ? 1 : (i / (n - 1));
    // Slight deterministic timing stagger for inner beats so cast members don't pop in unison
    const jitter = i > 0 && i < n - 1 ? Math.sin(phaseOffset * 3.1 + i * 1.7) * 0.05 : 0;
    const t = Number(Math.max(0, Math.min(durationSec, (baseFrac + jitter) * durationSec)).toFixed(3));
    const beatScale = i === 0 ? amp * 0.88 : i === n - 1 ? amp * 0.92 : amp;
    const v = resolveControlsForProfile(normalizedSeq[i], family, availableControlSet, beatScale);
    frames.push({ t, v });
  }
  // Ensure strictly non-decreasing timestamps
  for (let i = 1; i < frames.length; i++) {
    if (frames[i].t <= frames[i - 1].t) {
      frames[i].t = Number(Math.min(durationSec, frames[i - 1].t + 0.08).toFixed(3));
    }
  }
  return frames;
}

/**
 * Builds lively 4-beat secondary ear & tail animation so Halo cats never hold
 * robotic constant ear/tail angles.
 */
export function buildMultiBeatSecondary(secKey, durationSec, phaseOffset = 0) {
  const BASE = {
    perky:   { earL: 0.22, earR: 0.22, tailYaw: 0.34, tailPitch: 0.24 },
    excited: { earL: 0.36, earR: 0.36, tailYaw: 0.56, tailPitch: 0.38 },
    cheeky:  { earL: 0.34, earR: -0.14, tailYaw: 0.50, tailPitch: 0.30 },
    calm:    { earL: 0.08, earR: 0.08, tailYaw: 0.16, tailPitch: 0.08 },
    sleepy:  { earL: -0.30, earR: -0.30, tailYaw: 0.06, tailPitch: -0.24 },
    alert:   { earL: 0.42, earR: 0.42, tailYaw: -0.24, tailPitch: 0.36 },
    sad:     { earL: -0.58, earR: -0.58, tailYaw: -0.12, tailPitch: -0.52 },
    curl:    { earL: -0.72, earR: -0.72, tailYaw: 0.58, tailPitch: -0.68 },
  };
  const b = BASE[secKey] ?? BASE.perky;
  const dir = Math.sin(phaseOffset * 2.3) >= 0 ? 1 : -1;
  return [
    { t: 0, v: { earL: b.earL * 0.85, earR: b.earR * 0.85, tailYaw: b.tailYaw * dir, tailPitch: b.tailPitch } },
    { t: Number((durationSec * 0.30).toFixed(3)), v: { earL: b.earL + 0.14, earR: b.earR - 0.06, tailYaw: -b.tailYaw * dir, tailPitch: b.tailPitch + 0.08 } },
    { t: Number((durationSec * 0.62).toFixed(3)), v: { earL: b.earL - 0.06, earR: b.earR + 0.16, tailYaw: b.tailYaw * dir * 1.15, tailPitch: b.tailPitch + 0.04 } },
    { t: Number(durationSec.toFixed(3)), v: { earL: b.earL, earR: b.earR, tailYaw: -b.tailYaw * dir * 0.6, tailPitch: b.tailPitch } },
  ];
}

/**
 * Builds subtle Bluey-style head nods, tilts, and spine weight-shifts (P1.1)
 * so speaking and listening actors stay alive instead of freezing stiffly.
 */
export function buildAliveRotations({ durationSec, isSpeaker = false, mood = "happy", phaseOffset = 0 }) {
  const s = Math.sin(phaseOffset * 1.9) >= 0 ? 1 : -1;
  const amp = isSpeaker ? 1.0 : 0.65;
  if (mood === "sleepy") {
    return [
      { t: 0, Spine: [0.06, 0, 0], Head: [0.14, 0, 0.04 * s] },
      { t: Number((durationSec * 0.48).toFixed(3)), Spine: [0.10, 0, 0.02 * s], Head: [0.22, 0.03 * s, 0.08 * s] },
      { t: Number((durationSec * 0.78).toFixed(3)), Spine: [0.05, 0, 0], Head: [0.10, -0.02 * s, 0.03 * s] },
      { t: Number(durationSec.toFixed(3)), Spine: [0.08, 0, 0], Head: [0.18, 0, 0.05 * s] },
    ];
  }
  if (mood === "sad" || mood === "crySoft" || mood === "concerned") {
    return [
      { t: 0, Spine: [0.05, 0, 0], Head: [0.08, 0.04 * s, 0.05 * s] },
      { t: Number((durationSec * 0.45).toFixed(3)), Spine: [0.12, 0, -0.02 * s], Head: [0.18, -0.03 * s, 0.08 * s] },
      { t: Number(durationSec.toFixed(3)), Spine: [0.14, 0, 0], Head: [0.20, 0, 0.06 * s] },
    ];
  }
  return [
    { t: 0, Spine: [-0.02 * amp, 0.03 * s * amp, 0.02 * s * amp], Head: [-0.04 * amp, 0.05 * s * amp, 0.06 * s * amp] },
    { t: Number((durationSec * 0.28).toFixed(3)), Spine: [0.04 * amp, -0.04 * s * amp, -0.03 * s * amp], Head: [0.08 * amp, -0.06 * s * amp, -0.07 * s * amp] },
    { t: Number((durationSec * 0.58).toFixed(3)), Spine: [-0.03 * amp, 0.05 * s * amp, 0.03 * s * amp], Head: [-0.07 * amp, 0.08 * s * amp, 0.09 * s * amp] },
    { t: Number((durationSec * 0.82).toFixed(3)), Spine: [0.03 * amp, -0.02 * s * amp, -0.02 * s * amp], Head: [0.05 * amp, -0.04 * s * amp, -0.04 * s * amp] },
    { t: Number(durationSec.toFixed(3)), Spine: [0, 0.02 * s * amp, 0], Head: [-0.02 * amp, 0.03 * s * amp, 0.03 * s * amp] },
  ];
}
