/**
 * Deterministically builds the Stage 8 full production episode scene (v2.1):
 *   project/movie-generator/scenes/three/naoki-imajinasi-v2.json
 *
 * v2.1 upgrades (P0.1–P0.4 + P1.1):
 * - Zero silent drops: every control key validated against target character's profile.json.
 * - Multi-beat Bluey-style facial acting (4–8 beats per actor per shot) + lively ear/tail/head motion.
 * - Stride-calibrated locomotion with continuous clip looping & clipSegments (walk -> stop -> crouch in S27,
 *   forward royal walk in S13, fashion-show catwalk in S05, brisk chase in S18–S19 & S22).
 * - Hard build-time guards rejecting unvalidated control keys or non-locomotion sliding > 0.10m.
 * - Clean non-overlapping 12-cast staging in S01, S10, S28, and S30.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildAliveRotations,
  buildMultiBeatControls,
  buildMultiBeatSecondary,
  resolveControlsForProfile,
} from "../engine/expression_presets.js";

const reg = JSON.parse(readFileSync(resolve("production/registry/candidate.json"), "utf8"));
const naokiReview = JSON.parse(readFileSync(resolve("production/reviews/naoki/r004/curated-clips-review.json"), "utf8"));
const approvedNaokiClips = new Set(naokiReview.clips.filter((c) => c.status === "approved").map((c) => c.sourceName));

const STAGE_HEIGHT = {
  naoki: 1.28,
  bambang: 1.18,
  ireng: 1.00,
  poncat: 1.00,
  belang: 0.98,
  popo: 0.98,
  cupi: 0.96,
  pontu: 0.96,
  pobi: 0.96,
  pobo: 0.96,
  bobol: 0.78,
  ido: 0.76,
};

const LABELS = {
  naoki: "Naoki",
  popo: "Popo",
  ido: "Ido",
  cupi: "Cupi",
  ireng: "Ireng",
  belang: "Belang",
  bambang: "Bambang",
  bobol: "Bobol",
  poncat: "Poncat",
  pontu: "Pontu",
  pobi: "Taytay",
  pobo: "Pobo",
};

const LOCOMOTION_CLIPS = new Set([
  "AN_Mixamo_Walk",
  "MESHY_Walking",
  "MESHY_Sneaky_Walk_inplace",
  "AN_Mixamo_Jogging",
  "AN_Mixamo_FastRun",
  "MESHY_Running",
  "AN_Popo_walk",
  "AN_Popo_run",
  "AN_Popo_run_chase",
  "AN_Popo_start_sprint",
]);

const AIRBORNE_CLIPS = new Set([
  "AN_Popo_leap",
  "MESHY_happy_jump_m",
  "MESHY_Shot_and_Fall_Forward",
]);

const ONE_SHOT_CLIPS = new Set([
  "MESHY_Shot_and_Fall_Forward",
  "MESHY_Stand_Wave_and_Sit_Down",
]);

// Load cast dictionary, native control sets, and exact clip durations from candidate registry
const cast = {};
const profileControlSets = {};
const clipDurationsByActor = {};

for (const [id, height] of Object.entries(STAGE_HEIGHT)) {
  const entry = reg.candidates[id];
  if (!entry || entry.decision !== "accepted_asset") {
    throw new Error(`Cast member ${id} is not accepted_asset in candidate.json`);
  }
  const prof = JSON.parse(readFileSync(resolve(entry.profile), "utf8"));
  const clipIdx = JSON.parse(readFileSync(resolve(prof.clipIndex), "utf8"));
  const durMap = {};
  for (const c of clipIdx.clips ?? []) {
    const name = c.sourceName ?? c.name ?? c.id;
    const dur = Number(c.durationSec ?? c.duration ?? 0);
    if (name && dur > 0) durMap[name] = dur;
  }
  profileControlSets[id] = new Set(Object.keys(prof.controls ?? {}));
  clipDurationsByActor[id] = durMap;
  cast[id] = {
    label: LABELS[id],
    revision: entry.revision,
    profile: entry.profile,
    clips: prof.clipIndex,
    stageHeight: height,
    family: prof.family,
  };
}

// Indonesian text -> syllable/viseme timeline across [start, end]
function buildVisemes(text, start, end) {
  const clean = text.replace(/[^a-zA-Z\s]/g, "").toUpperCase();
  const tokens = [];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if ("MBP".includes(ch)) tokens.push("MBP");
    else if (ch === "A") tokens.push("A");
    else if (ch === "O" || ch === "U") tokens.push("O");
    else if (ch === "I" || ch === "E") tokens.push("I");
    else if ("FV".includes(ch)) tokens.push("FV");
  }
  const seq = tokens.length ? tokens : ["A", "O", "A"];
  const span = Math.max(0.25, end - start);
  const step = span / seq.length;
  return seq.map((viseme, idx) => ({
    t0: Number((start + idx * step).toFixed(3)),
    t1: Number((start + (idx + 1) * step).toFixed(3)),
    viseme,
    weight: viseme === "MBP" ? 0.94 : 0.84,
  }));
}

// Canonical living room home positions (staggered V-arc: ZERO visual overlap in wide shots!)
const HOME = {
  naoki:   [0.0,   0,  0.55,  0.0],
  popo:    [-1.18, 0,  0.32,  0.35],
  cupi:    [1.12,  0,  0.24, -0.35],
  bambang: [-2.28, 0,  0.04,  0.48],
  belang:  [2.34,  0, -0.04, -0.48],
  bobol:   [1.82,  0,  0.56, -0.35],
  ido:     [-1.72, 0, -0.45,  0.42],
  pobi:    [-0.62, 0, -0.58,  0.14],
  pobo:    [0.64,  0, -0.58, -0.16],
  ireng:   [1.72,  0, -0.62, -0.34],
  poncat:  [-2.62, 0, -0.82,  0.44],
  pontu:   [2.65,  0, -0.82, -0.44],
};

const CAST_ORDER = Object.keys(HOME);

function getClipDuration(id, clipName) {
  return clipDurationsByActor[id]?.[clipName] ?? 0;
}

function validateClip(id, clip) {
  if (!clip) return;
  if (id === "naoki" && !approvedNaokiClips.has(clip)) {
    throw new Error(`Naoki clip "${clip}" is NOT in the 24 visually approved curated clips!`);
  }
}

function actorDef(id, pos, yaw, clip, mood = "happy", opts = {}) {
  validateClip(id, clip);
  const dur = opts.cutDur ?? 2.8;
  const family = cast[id].family;
  const controlSet = profileControlSets[id];
  const phaseOffset = CAST_ORDER.indexOf(id) * 0.73 + (opts.phaseSeed ?? 0);

  let clipSegments = null;
  if (Array.isArray(opts.clipSegments)) {
    clipSegments = opts.clipSegments.map((seg) => {
      validateClip(id, seg.clip);
      const isAir = AIRBORNE_CLIPS.has(seg.clip);
      const isOneShot = ONE_SHOT_CLIPS.has(seg.clip);
      return {
        start: Number(seg.start.toFixed(3)),
        end: Number(seg.end.toFixed(3)),
        clip: seg.clip,
        clipRate: seg.clipRate ?? 1.0,
        clipOffset: seg.clipOffset ?? 0.0,
        clipDuration: Number(getClipDuration(id, seg.clip).toFixed(3)),
        loop: seg.loop ?? !isOneShot,
        planted: seg.planted !== undefined ? seg.planted : !isAir,
        crossfadeSec: seg.crossfadeSec ?? 0.24,
      };
    });
  }

  let controls;
  if (Array.isArray(opts.controls)) {
    controls = opts.controls.map((kf) => ({
      t: Number(kf.t.toFixed(3)),
      v: resolveControlsForProfile(kf.v, family, controlSet, kf.scale ?? 1.0),
    }));
  } else {
    controls = buildMultiBeatControls({
      mood,
      beatPresets: opts.beatPresets ?? null,
      durationSec: dur,
      family,
      availableControlSet: controlSet,
      isSpeaker: Boolean(opts.isSpeaker),
      phaseOffset,
    });
  }

  const secondary = opts.secondary
    ?? (family === "halo_cat"
      ? buildMultiBeatSecondary(opts.secKey ?? (id === "bobol" ? "sleepy" : "perky"), dur, phaseOffset)
      : [{ t: 0, v: { earL: 0, earR: 0, tailYaw: 0, tailPitch: 0 } }]);

  const rotations = opts.rotations
    ?? buildAliveRotations({
      durationSec: dur,
      isSpeaker: Boolean(opts.isSpeaker),
      mood,
      phaseOffset,
    });

  const isAirborne = AIRBORNE_CLIPS.has(clip);
  const isOneShot = ONE_SHOT_CLIPS.has(clip);
  const primaryClip = clipSegments ? clipSegments[0].clip : clip;

  return {
    pos: Array.isArray(pos[0]) ? pos : [{ t: 0, v: pos }],
    yaw: Array.isArray(yaw) ? yaw : [{ t: 0, v: yaw }],
    clip: primaryClip,
    clipRate: opts.clipRate ?? 1.0,
    clipOffset: opts.clipOffset ?? 0.0,
    clipDuration: Number(getClipDuration(id, primaryClip).toFixed(3)),
    clipLoop: opts.clipLoop ?? !isOneShot,
    clipSegments,
    quadruped: opts.quadruped ?? null,
    controls,
    secondary,
    gazeTarget: opts.gazeTarget ?? "camera",
    rotations,
    handReachCrown: opts.handReachCrown ?? null,
    planted: opts.planted !== undefined ? opts.planted : !isAirborne,
  };
}

// Helper for background cast in wide group shots (varied clips, staggered multi-beat faces & secondary motion)
function bgCats(exclude, cutDur, overrides = {}) {
  const out = {};
  const BG_DEFAULT_CLIP = {
    bobol: "AN_Popo_sit",
    bambang: "AN_Popo_25_glance",
    ireng: "AN_Popo_25_glance",
    popo: "AN_Popo_49_present",
    cupi: "AN_Popo_palms_respond",
    belang: "AN_Popo_49_present",
    ido: "AN_Popo_06_sway",
    pobi: "EX_laugh",
    pobo: "AN_Popo_49_present",
    poncat: "AN_Popo_25_glance",
    pontu: "AN_Popo_palms_respond",
  };
  const BG_DEFAULT_MOOD = {
    bobol: "sleepy",
    ireng: "calm",
    ido: "shySmile",
    popo: "cheeky",
    belang: "proud",
    bambang: "warmTender",
    cupi: "happy",
    pobi: "joyful",
    pobo: "excited",
    poncat: "excited",
    pontu: "happy",
  };
  for (const id of Object.keys(HOME)) {
    if (exclude.includes(id) || id === "naoki") continue;
    const [x, y, z, yaw] = HOME[id];
    const ov = overrides[id] ?? {};
    const clip = ov.clip ?? BG_DEFAULT_CLIP[id] ?? "AN_Popo_25_glance";
    const mood = ov.expr ?? BG_DEFAULT_MOOD[id] ?? "happy";
    out[id] = actorDef(
      id,
      ov.pos ?? [x, y, z],
      ov.yaw ?? yaw,
      clip,
      mood,
      {
        cutDur,
        beatPresets: ov.beatPresets ?? null,
        secKey: ov.secKey ?? (id === "bobol" ? "sleepy" : id === "ido" ? "calm" : id === "popo" ? "cheeky" : "perky"),
        gazeTarget: ov.gazeTarget ?? "naoki",
        clipOffset: (CAST_ORDER.indexOf(id) * 0.27) % 1.2,
        clipRate: ov.clipRate ?? 1.0,
        quadruped: ov.quadruped ?? null,
        planted: ov.planted,
        isSpeaker: ov.isSpeaker ?? false,
      }
    );
  }
  return out;
}

// 30 variable-duration cinematic cuts (S01..S30) — total 87.7s (2,631 frames @ 30fps)
const rawCuts = [
  // === BABAK 1: AJAKAN MAIN & KERAMAIAN (S01–S09) ===
  {
    id: "S01", label: "S01 · Main, yuuuk!", dur: 2.4,
    speaker: "naoki", text: "Main, yuuuk!",
    camera: { pos: [[0, [0.08, 1.48, 4.90]], [2.4, [0.02, 1.36, 4.15]]], lookAt: [[0, [0, 0.74, 0.12]], [2.4, [0, 0.76, 0.18]]], fov: 36 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0, 0, 0.55], 0.0, "MESHY_Happy_Sway_Standing", "excited", {
        cutDur: 2.4, isSpeaker: true,
        beatPresets: ["anticipate", "excited", "joyful", "blinkHappy", "excited"],
        gazeTarget: [{ t: 0, v: [-1.18, 0.72, 0.32] }, { t: 0.7, v: [0.05, 1.15, 3.9] }, { t: 1.7, v: [1.18, 0.72, 0.32] }, { t: 2.4, v: [0.02, 1.12, 3.7] }],
      }),
      ...bgCats(["naoki"], 2.4),
    },
  },
  {
    id: "S02", label: "S02 · Sekarang main!", dur: 2.2,
    speaker: "naoki", text: "Sekarang main!",
    camera: { pos: [[0, [0.68, 1.08, 2.42]], [2.2, [0.42, 1.04, 2.02]]], lookAt: [[0, [0, 0.84, 0.42]], [2.2, [0, 0.86, 0.42]]], fov: 30 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0, 0, 0.45], 0.12, "AN_Mixamo_Clapping", "joyful", {
        cutDur: 2.2, isSpeaker: true,
        beatPresets: ["happy", "excited", "joyful", "blinkHappy", "joyful"],
        gazeTarget: [{ t: 0, v: [0.55, 0.92, 2.2] }, { t: 1.1, v: [-1.25, 0.72, 0.15] }, { t: 2.2, v: [0.42, 0.92, 2.0] }],
      }),
      popo: actorDef("popo", [-1.25, 0, 0.15], 0.52, "AN_Popo_49_present", "excited", {
        cutDur: 2.2, secKey: "excited", gazeTarget: "naoki",
        beatPresets: ["anticipate", "excited", "playfulTongue", "joyful", "excited"],
      }),
      cupi: actorDef("cupi", [1.20, 0, 0.20], -0.48, "AN_Popo_palms_respond", "happy", {
        cutDur: 2.2, secKey: "perky", gazeTarget: "naoki",
        beatPresets: ["happy", "excited", "blinkHappy", "happy", "warmTender"],
      }),
    },
  },
  {
    id: "S03", label: "S03 · Aku dulu! Aku dulu!", dur: 2.8,
    speaker: "all", text: "Aku dulu! Aku dulu!",
    camera: { pos: [[0, [-0.15, 1.26, 3.65]], [2.8, [0.22, 1.32, 3.40]]], lookAt: [[0, [0.15, 0.65, -0.25]], [2.8, [0.20, 0.68, -0.30]]], fov: 34 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      popo:   actorDef("popo",   [-1.45, 0, -0.10], 0.35, "AN_Popo_49_present", "excited", { cutDur: 2.8, isSpeaker: true, secKey: "excited", gazeTarget: "camera", beatPresets: ["anticipate", "excited", "playfulTongue", "joyful", "excited"] }),
      cupi:   actorDef("cupi",   [-0.65, 0, -0.35], 0.15, "AN_Popo_palms_respond", "happy", { cutDur: 2.8, isSpeaker: true, secKey: "perky", gazeTarget: "camera" }),
      pobi:   actorDef("pobi",   [0.20,  0, -0.42], -0.10, "AN_Popo_leap", "joyful", { cutDur: 2.8, isSpeaker: true, secKey: "excited", gazeTarget: "camera", planted: false }),
      belang: actorDef("belang", [1.05,  0, -0.20], -0.28, "AN_Popo_43_explain", "proud", { cutDur: 2.8, isSpeaker: true, secKey: "perky", gazeTarget: "camera" }),
      pobo:   actorDef("pobo",   [1.82,  0, -0.42], -0.42, "AN_Popo_49_present", "excited", { cutDur: 2.8, isSpeaker: true, secKey: "excited", gazeTarget: "camera" }),
      bobol:  actorDef("bobol",  [2.45,  0, -0.15], -0.50, "AN_Popo_sit", "sleepy", { cutDur: 2.8, secKey: "sleepy", gazeTarget: "floor" }),
    },
  },
  {
    id: "S04", label: "S04 · Petak umpet!", dur: 2.4,
    speaker: "popo", text: "Petak umpet!",
    camera: { pos: [[0, [0.85, 1.05, 2.55]], [2.4, [0.55, 1.02, 2.20]]], lookAt: [[0, [-0.40, 0.72, 0.25]], [2.4, [-0.50, 0.74, 0.25]]], fov: 31 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0.28, 0, 0.40], -0.75, "MESHY_Sneaky_Walk_inplace", "cheeky", {
        cutDur: 2.4, gazeTarget: "popo",
        beatPresets: ["curious", "cheeky", "cheeky", "happy", "cheeky"],
      }),
      popo:  actorDef("popo",  [-0.95, 0, 0.18], 0.85, "AN_Popo_leap", "cheeky", {
        cutDur: 2.4, isSpeaker: true, secKey: "cheeky", gazeTarget: "naoki", planted: false,
        beatPresets: ["cheeky", "playfulTongue", "excited", "cheeky", "proud"],
      }),
    },
  },
  {
    id: "S05", label: "S05 · Joget! Fashion show!", dur: 2.6,
    speaker: "pobi", text: "Joget! Fashion show!",
    camera: { pos: [[0, [-0.35, 1.12, 2.95]], [2.6, [0.35, 1.08, 2.65]]], lookAt: [[0, [0.05, 0.70, 0.08]], [2.6, [0.10, 0.72, 0.10]]], fov: 32 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      pobi: actorDef("pobi", [-0.88, 0, 0.12], 0.28, "AN_Popo_leap", "joyful", {
        cutDur: 2.6, isSpeaker: true, secKey: "excited", gazeTarget: "camera", planted: false,
        beatPresets: ["excited", "joyful", "blinkHappy", "excited", "joyful"],
      }),
      // Belang actually struts a proud 0.96m catwalk (0.0..2.0s @ 0.48 m/s) then strikes a pose (2.0..2.6s)!
      belang: actorDef(
        "belang",
        [[0, [1.22, 0, 0.02]], [2.0, [0.26, 0, 0.16]], [2.6, [0.26, 0, 0.16]]],
        [[0, -1.42], [1.85, -1.30], [2.4, -0.22], [2.6, -0.22]],
        "AN_Mixamo_Walk",
        "proud",
        {
          cutDur: 2.6, secKey: "perky", gazeTarget: "camera",
          beatPresets: ["proud", "cheeky", "proud", "blinkHappy", "proud"],
          clipSegments: [
            { start: 0.0, end: 2.0, clip: "AN_Mixamo_Walk", clipRate: 1.0, loop: true, planted: true },
            { start: 2.0, end: 2.6, clip: "AN_Popo_49_present", clipRate: 1.0, loop: true, planted: true, crossfadeSec: 0.22 },
          ],
        }
      ),
    },
  },
  {
    id: "S06", label: "S06 · Masak-masakan!", dur: 2.4,
    speaker: "pobo", text: "Masak-masakan!",
    camera: { pos: [[0, [-0.45, 1.02, 2.55]], [2.4, [-0.10, 0.96, 2.20]]], lookAt: [[0, [0.25, 0.56, 0.15]], [2.4, [0.20, 0.56, 0.15]]], fov: 30 },
    propsState: { toyCity: 0, soupBowl: 1, soupBowlPos: [0.18, 0.02, 0.45] },
    actors: {
      pobo:  actorDef("pobo",  [-0.35, 0, 0.10], 0.48, "AN_Popo_43_explain", "excited", {
        cutDur: 2.4, isSpeaker: true, secKey: "excited",
        beatPresets: ["anticipate", "excited", "joyful", "blinkHappy", "proud"],
        gazeTarget: [{ t: 0, v: [0.18, 0.15, 0.45] }, { t: 0.9, v: [-0.20, 0.96, 2.3] }, { t: 2.4, v: [-0.10, 0.94, 2.2] }],
      }),
      bobol: actorDef("bobol", [1.05,  0, -0.10], -0.35, "AN_Popo_sit", "sleepy", {
        cutDur: 2.4, secKey: "sleepy", gazeTarget: "floor",
        beatPresets: ["calm", "sleepy", "sleepy", "calm", "sleepy"],
      }),
    },
  },
  {
    id: "S07", label: "S07 · Tenang, gantian.", dur: 2.6,
    speaker: "bambang", text: "Tenang, gantian.",
    camera: { pos: [[0, [0.42, 0.86, 2.32]], [2.6, [0.28, 0.94, 2.05]]], lookAt: [[0, [0.0, 0.82, 0.15]], [2.6, [0.0, 0.85, 0.15]]], fov: 30 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      bambang: actorDef("bambang", [0.0, 0, 0.15], 0.12, "AN_Popo_43_explain", "calm", {
        cutDur: 2.6, isSpeaker: true, secKey: "calm", gazeTarget: "camera",
        beatPresets: ["calm", "warmTender", "proud", "calm", "happy"],
      }),
    },
  },
  {
    id: "S08", label: "S08 · Semuanya aja?", dur: 2.2,
    speaker: "cupi", text: "Semuanya aja?",
    camera: { pos: [[0, [-0.35, 1.24, 2.25]], [2.2, [-0.15, 1.15, 1.95]]], lookAt: [[0, [0.0, 0.68, 0.10]], [2.2, [0.0, 0.70, 0.10]]], fov: 30 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      cupi: actorDef("cupi", [0.0, 0, 0.10], -0.10, "AN_Popo_palms_respond", "curious", {
        cutDur: 2.2, isSpeaker: true, secKey: "perky",
        beatPresets: ["neutral", "curious", "anticipate", "happy", "shySmile"],
        gazeTarget: [{ t: 0, v: [-0.8, 0.8, 1.2] }, { t: 0.7, v: [-0.2, 1.1, 2.0] }, { t: 2.2, v: [-0.15, 1.1, 1.95] }],
      }),
    },
  },
  {
    id: "S09", label: "S09 · Main bareng!", dur: 2.4,
    speaker: "naoki", text: "Main bareng!",
    camera: { pos: [[0, [0.08, 1.08, 2.05]], [2.4, [0.0, 1.05, 1.72]]], lookAt: [[0, [0, 0.92, 0.35]], [2.4, [0, 0.94, 0.35]]], fov: 28 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0, 0, 0.35], 0.0, "MESHY_Talk_with_Hands_Open", "joyful", {
        cutDur: 2.4, isSpeaker: true,
        beatPresets: ["anticipate", "excited", "joyful", "blinkHappy", "joyful"],
        gazeTarget: [{ t: 0, v: [-0.6, 0.95, 1.8] }, { t: 0.8, v: [0.0, 1.05, 1.85] }, { t: 1.7, v: [0.55, 0.95, 1.7] }, { t: 2.4, v: [0.0, 1.04, 1.72] }],
      }),
    },
  },

  // === BABAK 2: KOTA MAINAN & MAHKOTA BANTAL (S10–S17) ===
  {
    id: "S10", label: "S10 · Kota mainan!", dur: 3.0,
    speaker: "naoki", text: "Kota mainan!",
    camera: { pos: [[0, [0.0, 1.56, 5.05]], [3.0, [0.28, 1.42, 4.35]]], lookAt: [[0, [0, 0.72, -0.02]], [3.0, [0, 0.74, 0.02]]], fov: 37 },
    propsState: { toyCity: 1, soupBowl: 1, soupBowlPos: [1.18, 0.02, -0.25] },
    actors: {
      naoki: actorDef("naoki", [0.0, 0, 0.55], 0.0, "MESHY_happy_jump_m", "excited", {
        cutDur: 3.0, isSpeaker: true, planted: false,
        beatPresets: ["anticipate", "excited", "joyful", "blinkHappy", "excited"],
        gazeTarget: "camera",
      }),
      ...bgCats(["naoki"], 3.0, {
        popo: { clip: "AN_Popo_leap", expr: "excited", secKey: "excited", planted: false },
        pobi: { clip: "AN_Popo_49_present", expr: "joyful", secKey: "excited" },
      }),
    },
  },
  {
    id: "S11", label: "S11 · Taytay joget! Pobo masak!", dur: 3.2,
    speaker: "naoki", text: "Taytay joget! Pobo masak!",
    camera: { pos: [[0, [-0.55, 1.22, 3.35]], [3.2, [0.55, 1.18, 3.15]]], lookAt: [[0, [0, 0.74, 0.15]], [3.2, [0.15, 0.74, 0.15]]], fov: 32 },
    propsState: { toyCity: 1, soupBowl: 1, soupBowlPos: [1.15, 0.02, 0.48] },
    actors: {
      pobi:  actorDef("pobi",  [-1.25, 0, 0.05], 0.32, "AN_Popo_leap", "joyful", { cutDur: 3.2, secKey: "excited", gazeTarget: "naoki", planted: false }),
      naoki: actorDef("naoki", [0.0,   0, 0.35], 0.0,  "AN_Mixamo_GangnamStyle", "joyful", {
        cutDur: 3.2, isSpeaker: true,
        beatPresets: ["excited", "joyful", "cheeky", "blinkHappy", "joyful"],
        gazeTarget: [{ t: 0, v: [-1.25, 0.72, 0.05] }, { t: 1.5, v: [0.0, 1.1, 3.2] }, { t: 2.4, v: [1.25, 0.72, 0.05] }, { t: 3.2, v: [0.55, 1.1, 3.1] }],
      }),
      pobo:  actorDef("pobo",  [1.25,  0, 0.05], -0.38, "AN_Popo_43_explain", "excited", { cutDur: 3.2, secKey: "perky", gazeTarget: "naoki" }),
    },
  },
  {
    id: "S12", label: "S12 · Sup bantal siap!", dur: 2.6,
    speaker: "pobo", text: "Sup bantal siap!",
    camera: { pos: [[0, [-0.30, 1.05, 2.55]], [2.6, [0.15, 1.02, 2.25]]], lookAt: [[0, [0.0, 0.65, 0.05]], [2.6, [0.05, 0.65, 0.05]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 1, soupBowlPos: [0.08, 0.02, 0.38] },
    actors: {
      pobo: actorDef("pobo", [-0.45, 0, 0.10], 0.38, "AN_Popo_49_present", "joyful", {
        cutDur: 2.6, isSpeaker: true, secKey: "excited", gazeTarget: "ido",
        beatPresets: ["proud", "excited", "joyful", "blinkHappy", "happy"],
      }),
      ido:  actorDef("ido",  [0.75,  0, -0.05], -0.52, "AN_Popo_25_glance", "shySmile", {
        cutDur: 2.6, secKey: "calm", gazeTarget: "pobo",
        beatPresets: ["curious", "shySmile", "happy", "blinkHappy", "shySmile"],
      }),
    },
  },
  {
    id: "S13", label: "S13 · Lewat sini, Yang Mulia!", dur: 2.8,
    speaker: "poncat", text: "Lewat sini, Yang Mulia!",
    camera: { pos: [[0, [0.25, 1.18, 3.35]], [2.8, [-0.25, 1.12, 3.05]]], lookAt: [[0, [0.0, 0.72, 0.15]], [2.8, [0.0, 0.74, 0.40]]], fov: 32 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      poncat: actorDef("poncat", [-1.18, 0, 0.25], 0.55, "AN_Popo_49_present", "excited", { cutDur: 2.8, isSpeaker: true, secKey: "excited", gazeTarget: "naoki" }),
      // Naoki walks FORWARD (+Z toward camera) 1.05m in 2.1s (0.50 m/s, stride-calibrated AN_Mixamo_Walk), then stops proudly!
      naoki: actorDef(
        "naoki",
        [[0, [0.0, 0, -0.35]], [2.1, [0.0, 0, 0.70]], [2.8, [0.0, 0, 0.70]]],
        0.0,
        "AN_Mixamo_Walk",
        "proud",
        {
          cutDur: 2.8,
          beatPresets: ["happy", "proud", "cheeky", "proud", "blinkHappy"],
          gazeTarget: [{ t: 0, v: [-1.18, 0.72, 0.25] }, { t: 1.4, v: [0.0, 1.0, 3.1] }, { t: 2.8, v: [1.18, 0.72, 0.25] }],
          clipSegments: [
            { start: 0.0, end: 2.1, clip: "AN_Mixamo_Walk", clipRate: 0.86, loop: true, planted: true },
            { start: 2.1, end: 2.8, clip: "MESHY_Happy_Sway_Standing", clipRate: 1.0, loop: true, planted: true, crossfadeSec: 0.25 },
          ],
        }
      ),
      pontu: actorDef("pontu", [1.18, 0, 0.25], -0.55, "AN_Popo_leap", "joyful", { cutDur: 2.8, secKey: "excited", gazeTarget: "naoki", planted: false }),
    },
  },
  {
    id: "S14", label: "S14 · Panggungku!", dur: 2.4,
    speaker: "belang", text: "Panggungku!",
    camera: { pos: [[0, [0.55, 1.05, 2.45]], [2.4, [0.20, 1.00, 2.10]]], lookAt: [[0, [0.15, 0.72, 0.05]], [2.4, [0.15, 0.74, 0.05]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      pobi:   actorDef("pobi",   [-0.85, 0, -0.15], 0.45, "AN_Popo_25_glance", "happy", { cutDur: 2.4, secKey: "perky", gazeTarget: "belang" }),
      belang: actorDef("belang", [0.35,  0,  0.20], -0.18, "AN_Popo_49_present", "proud", {
        cutDur: 2.4, isSpeaker: true, secKey: "perky", gazeTarget: "camera",
        beatPresets: ["proud", "cheeky", "excited", "proud", "blinkHappy"],
      }),
    },
  },
  {
    id: "S15", label: "S15 · Raja Bambang!", dur: 2.6,
    speaker: "bambang", text: "Raja Bambang!",
    camera: { pos: [[0, [-0.25, 0.84, 2.45]], [2.6, [-0.10, 0.92, 2.15]]], lookAt: [[0, [0.0, 0.82, 0.15]], [2.6, [0.0, 0.86, 0.15]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      bambang: actorDef("bambang", [0.0, 0, 0.15], 0.06, "AN_Popo_43_explain", "proud", {
        cutDur: 2.6, isSpeaker: true, secKey: "calm", gazeTarget: "camera",
        beatPresets: ["calm", "proud", "joyful", "proud", "blinkHappy"],
      }),
    },
  },
  {
    id: "S16", label: "S16 · Mahkota bantal!", dur: 2.8,
    speaker: "naoki", text: "Mahkota bantal!",
    camera: { pos: [[0, [0.22, 1.08, 2.85]], [2.8, [-0.10, 1.02, 2.45]]], lookAt: [[0, [0.05, 0.72, 0.30]], [2.8, [0.05, 0.74, 0.30]]], fov: 31 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0.0, 0, 0.30], 0.0, "MESHY_Talk_with_Left_Hand_on_Hip", "proud", {
        cutDur: 2.8, isSpeaker: true,
        beatPresets: ["anticipate", "proud", "excited", "joyful", "blinkHappy"],
        gazeTarget: [{ t: 0, v: [0.18, 0.55, 0.52] }, { t: 0.9, v: [0.05, 1.05, 2.6] }, { t: 2.8, v: [-0.10, 1.02, 2.45] }],
      }),
    },
  },
  {
    id: "S17", label: "S17 · Mau mahkotanya!", dur: 2.8,
    speaker: "popo", text: "Mau mahkotanya!",
    camera: { pos: [[0, [0.15, 1.18, 3.25]], [2.8, [-0.25, 1.10, 2.80]]], lookAt: [[0, [0.0, 0.68, 0.0]], [2.8, [-0.20, 0.68, 0.0]]], fov: 32 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      belang: actorDef("belang", [-1.35, 0, 0.0],  0.48, "AN_Popo_palms_respond", "excited", { cutDur: 2.8, secKey: "perky", gazeTarget: "camera" }),
      popo:   actorDef("popo",   [-0.35, 0, 0.25], 0.15, "AN_Popo_49_present", "cheeky", {
        cutDur: 2.8, isSpeaker: true, secKey: "cheeky", gazeTarget: "camera",
        beatPresets: ["curious", "cheeky", "playfulTongue", "excited", "cheeky"],
      }),
      pobo:   actorDef("pobo",   [0.65,  0, 0.05], -0.25, "AN_Popo_49_present", "excited", { cutDur: 2.8, secKey: "excited", gazeTarget: "camera" }),
      bobol:  actorDef("bobol",  [1.60,  0, -0.25], -0.42, "AN_Popo_sit", "sleepy", { cutDur: 2.8, secKey: "sleepy", gazeTarget: "floor" }),
    },
  },

  // === BABAK 3: KEJAR-KEJARAN POPO & MOMEN SEDIH IDO (S18–S24) ===
  {
    id: "S18", label: "S18 · Hei, Popo!", dur: 2.6,
    speaker: "naoki", text: "Hei, Popo!",
    camera: { pos: [[0, [0.0, 1.25, 3.65]], [2.6, [0.95, 1.22, 3.35]]], lookAt: [[0, [-0.35, 0.72, 0.15]], [2.6, [0.85, 0.72, 0.15]]], fov: 34 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      // Popo bolts 2.60m on all-fours (HALO_QUADRUPED 0.35 -> 1.0, looping AN_Popo_run stride-calibrated!)
      popo: actorDef("popo", [[0, [-0.45, 0, 0.15]], [2.6, [2.15, 0, 0.05]]], 1.52, "AN_Popo_run", "cheeky", {
        cutDur: 2.6, clipRate: 0.78, clipLoop: true, secKey: "cheeky", gazeTarget: "camera", planted: true,
        beatPresets: ["cheeky", "playfulTongue", "joyful", "cheeky", "excited"],
        quadruped: [{ t: 0, v: 0.35 }, { t: 0.45, v: 1.0 }, { t: 2.6, v: 1.0 }],
      }),
      // Naoki chases 2.40m with looping AN_Mixamo_FastRun (calibrated stride!)
      naoki: actorDef("naoki", [[0, [-1.70, 0, 0.30]], [2.6, [0.70, 0, 0.25]]], 1.50, "AN_Mixamo_FastRun", "surprised", {
        cutDur: 2.6, isSpeaker: true, clipRate: 0.66, clipLoop: true, gazeTarget: "popo", planted: true,
        beatPresets: ["surprised", "surprised", "determined", "surprised", "determined"],
      }),
    },
  },
  {
    id: "S19", label: "S19 · Tangkap Popo!", dur: 3.0,
    speaker: "all", text: "Tangkap Popo!",
    camera: { pos: [[0, [-0.60, 1.38, 4.15]], [3.0, [0.95, 1.30, 3.75]]], lookAt: [[0, [-0.20, 0.65, 0.0]], [3.0, [0.85, 0.65, 0.0]]], fov: 35 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      popo:   actorDef("popo",   [[0, [-0.15, 0, 0.25]], [3.0, [2.65, 0, -0.05]]], 1.50, "AN_Popo_run", "cheeky", {
        cutDur: 3.0, clipRate: 0.74, clipLoop: true, secKey: "cheeky", gazeTarget: "camera", planted: true,
        beatPresets: ["playfulTongue", "joyful", "cheeky", "playfulTongue", "excited"],
        quadruped: [{ t: 0, v: 1.0 }, { t: 3.0, v: 1.0 }],
      }),
      belang: actorDef("belang", [[0, [-1.15, 0, 0.15]], [3.0, [1.65, 0, 0.05]]], 1.50, "AN_Popo_run_chase", "determined", { cutDur: 3.0, isSpeaker: true, clipRate: 0.85, clipLoop: true, secKey: "alert", gazeTarget: "popo", planted: true }),
      pobi:   actorDef("pobi",   [[0, [-1.85, 0, 0.42]], [3.0, [0.95, 0, 0.28]]], 1.48, "AN_Popo_run_chase", "excited", { cutDur: 3.0, isSpeaker: true, clipRate: 0.85, clipLoop: true, clipOffset: 0.4, secKey: "excited", gazeTarget: "popo", planted: true }),
      pobo:   actorDef("pobo",   [[0, [-2.45, 0, -0.15]], [3.0, [0.35, 0, -0.18]]], 1.52, "AN_Popo_run_chase", "surprised", { cutDur: 3.0, isSpeaker: true, clipRate: 0.85, clipLoop: true, clipOffset: 0.8, secKey: "alert", gazeTarget: "popo", planted: true }),
    },
  },
  {
    id: "S20", label: "S20 · Tukar dengan sup?", dur: 2.6,
    speaker: "popo", text: "Tukar dengan sup?",
    camera: { pos: [[0, [0.10, 1.08, 2.55]], [2.6, [-0.10, 1.04, 2.25]]], lookAt: [[0, [0.0, 0.68, 0.10]], [2.6, [0.0, 0.68, 0.10]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 1 },
    actors: {
      popo: actorDef("popo", [-0.62, 0, 0.12], 0.72, "AN_Popo_palms_respond", "cheeky", {
        cutDur: 2.6, isSpeaker: true, secKey: "cheeky", gazeTarget: "pobo",
        beatPresets: ["cheeky", "proud", "playfulTongue", "cheeky", "happy"],
        quadruped: [{ t: 0, v: 0.4 }, { t: 0.5, v: 0.0 }, { t: 2.6, v: 0.0 }],
      }),
      pobo: actorDef("pobo", [0.65,  0, 0.10], -0.72, "AN_Popo_43_explain", "curious", {
        cutDur: 2.6, secKey: "perky", gazeTarget: "popo",
        beatPresets: ["curious", "surprised", "curious", "happy", "excited"],
      }),
    },
  },
  {
    id: "S21", label: "S21 · Aku raja! Aku dulu!", dur: 2.6,
    speaker: "all", text: "Aku raja! Aku dulu!",
    camera: { pos: [[0, [-0.45, 1.32, 3.35]], [2.6, [0.45, 1.28, 3.15]]], lookAt: [[0, [0.10, 0.68, 0.0]], [2.6, [0.10, 0.68, 0.0]]], fov: 33 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      pobo:   actorDef("pobo",   [-0.35, 0, 0.15], 0.25, "AN_Popo_49_present", "excited", { cutDur: 2.6, isSpeaker: true, secKey: "excited", gazeTarget: "popo" }),
      popo:   actorDef("popo",   [0.55,  0, 0.20], -0.35, "AN_Popo_43_explain", "cheeky", { cutDur: 2.6, isSpeaker: true, secKey: "cheeky", gazeTarget: "pobo" }),
      belang: actorDef("belang", [1.35,  0, -0.05], -0.58, "AN_Popo_49_present", "proud", { cutDur: 2.6, isSpeaker: true, secKey: "perky", gazeTarget: "popo" }),
      pobi:   actorDef("pobi",   [-1.20, 0, -0.10], 0.52, "AN_Popo_leap", "excited", { cutDur: 2.6, isSpeaker: true, secKey: "excited", gazeTarget: "pobo", planted: false }),
    },
  },

  // === S22: SIGNATURE 6.5s SILENT-ACTING BEAT FROM PLAN §6 (Ido Left Behind) ===
  {
    id: "S22", label: "S22 · …aku di sini saja. (Silent Acting §6)", dur: 6.5,
    speaker: "ido", text: "…aku di sini saja.",
    dialogWindow: [4.8, 5.65],
    atmosphere: {
      focusDim: [[0, 0.0], [2.5, 0.35], [4.5, 0.78], [6.5, 0.88]],
      fogNear:  [[0, 26], [2.5, 9.5], [4.5, 4.4], [6.5, 3.8]],
      fogFar:   [[0, 46], [2.5, 19.0], [4.5, 9.6], [6.5, 8.6]],
      vignette: [[0, 0.0], [2.5, 0.28], [4.5, 0.68], [6.5, 0.80]],
    },
    camera: {
      pos: [[0, [-0.55, 1.06, 2.95]], [2.5, [-0.72, 0.96, 2.45]], [4.8, [-0.88, 0.86, 1.98]], [6.5, [-0.92, 0.84, 1.82]]],
      lookAt: [[0, [-1.05, 0.66, 0.05]], [2.5, [-1.15, 0.62, 0.05]], [4.8, [-1.18, 0.56, 0.05]], [6.5, [-1.18, 0.55, 0.05]]],
      fov: 28,
    },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      ido: actorDef(
        "ido",
        // 1.1-1.7s takes ONE hesitant step forward (0.22m using AN_Mixamo_Walk), then settles gently!
        [[0, [-1.26, 0, 0.05]], [1.10, [-1.26, 0, 0.05]], [1.70, [-1.05, 0, 0.10]], [2.35, [-1.14, 0, 0.08]], [6.5, [-1.14, 0, 0.08]]],
        [[0, 0.65], [1.7, 0.52], [3.5, 0.18], [6.5, 0.14]],
        "AN_Popo_06_sway",
        "sad",
        {
          cutDur: 6.5,
          isSpeaker: true,
          clipSegments: [
            { start: 0.0, end: 1.10, clip: "AN_Popo_06_sway", clipRate: 0.8, loop: true, planted: true },
            { start: 1.10, end: 1.70, clip: "AN_Mixamo_Walk", clipRate: 0.78, loop: true, planted: true, crossfadeSec: 0.18 },
            { start: 1.70, end: 6.50, clip: "AN_Popo_46_soften", clipRate: 0.45, loop: false, planted: true, crossfadeSec: 0.28 },
          ],
          // 8-beat native Halo r002 facial arc (ZERO invalid keys!)
          controls: [
            { t: 0.0, v: { "mouth.smile": 0.42, "face.BrowOuterUp.L": 0.45, "face.BrowOuterUp.R": 0.45, "face.PupilDilate.L": 0.45, "face.PupilDilate.R": 0.45, "face.LowerLidRaise.L": 0.30, "face.LowerLidRaise.R": 0.30 } },
            { t: 0.85, v: { "mouth.open": 0.44, "face.Jaw.Mid": 0.36, "face.BrowOuterUp.L": 0.62, "face.BrowOuterUp.R": 0.62, "face.EyeWide.L": 0.55, "face.EyeWide.R": 0.55, "face.PupilDilate.L": 0.62, "face.PupilDilate.R": 0.62 } },
            { t: 1.75, v: { "mouth.frown": 0.52, "face.BrowInnerUp.L": 0.78, "face.BrowInnerUp.R": 0.78, "face.BrowDown.L": 0.32, "face.BrowDown.R": 0.32, "face.Lid.L": 0.25, "face.Lid.R": 0.25 } },
            { t: 2.85, v: { "mouth.frown": 0.84, "face.BrowInnerUp.L": 0.94, "face.BrowInnerUp.R": 0.94, "face.BrowDown.L": 0.48, "face.BrowDown.R": 0.48, "face.Lid.L": 0.45, "face.Lid.R": 0.45, "face.LowerLidRaise.L": 0.52, "face.LowerLidRaise.R": 0.52, "face.Quiver": 0.42 } },
            { t: 4.10, v: { "mouth.frown": 0.94, "mouth.cry": 0.72, "face.BrowInnerUp.L": 1.0, "face.BrowInnerUp.R": 1.0, "face.BrowDown.L": 0.58, "face.BrowDown.R": 0.58, "face.Lid.L": 0.58, "face.Lid.R": 0.58, "face.LowerLidRaise.L": 0.68, "face.LowerLidRaise.R": 0.68, "face.Quiver": 0.72, "face.PupilDilate.L": 0.78, "face.PupilDilate.R": 0.78, "face.BlushPop.L": 0.58, "face.BlushPop.R": 0.58 } },
            { t: 5.20, v: { "mouth.frown": 0.90, "mouth.cry": 0.78, "face.BrowInnerUp.L": 1.0, "face.BrowInnerUp.R": 1.0, "face.BrowDown.L": 0.55, "face.BrowDown.R": 0.55, "face.Lid.L": 0.52, "face.Lid.R": 0.52, "face.LowerLidRaise.L": 0.65, "face.LowerLidRaise.R": 0.65, "face.Quiver": 0.78, "face.BlushPop.L": 0.62, "face.BlushPop.R": 0.62 } },
            { t: 5.85, v: { "mouth.frown": 0.92, "mouth.cry": 0.80, "face.blink.L": 0.96, "face.blink.R": 0.96, "face.BrowInnerUp.L": 1.0, "face.BrowInnerUp.R": 1.0, "face.Quiver": 0.65, "face.BlushPop.L": 0.64, "face.BlushPop.R": 0.64 } },
            { t: 6.5, v: { "mouth.frown": 0.90, "mouth.cry": 0.75, "face.BrowInnerUp.L": 0.98, "face.BrowInnerUp.R": 0.98, "face.Lid.L": 0.60, "face.Lid.R": 0.60, "face.LowerLidRaise.L": 0.68, "face.LowerLidRaise.R": 0.68, "face.Quiver": 0.62, "face.BlushPop.L": 0.60, "face.BlushPop.R": 0.60 } },
          ],
          secondary: [
            { t: 0.0, v: { earL: 0.16, earR: 0.16, tailYaw: 0.12, tailPitch: 0.08 } },
            { t: 2.2, v: { earL: -0.10, earR: -0.10, tailYaw: 0.02, tailPitch: -0.10 } },
            { t: 3.1, v: { earL: -0.62, earR: -0.62, tailYaw: 0.22, tailPitch: -0.48 } },
            { t: 4.8, v: { earL: -0.76, earR: -0.76, tailYaw: 0.64, tailPitch: -0.68 } },
            { t: 6.5, v: { earL: -0.78, earR: -0.78, tailYaw: 0.66, tailPitch: -0.70 } },
          ],
          rotations: [
            { t: 0.0, Spine: [0, 0, 0], Head: [0, 0, 0] },
            { t: 2.6, Spine: [0.05, 0, 0], Head: [0.06, 0, 0.02] },
            { t: 3.8, Spine: [0.22, 0, 0], Head: [0.26, 0, 0.06] },
            { t: 6.5, Spine: [0.26, 0, 0], Head: [0.30, 0, 0.07] },
          ],
          gazeTarget: [
            { t: 0.0, v: [0.85, 0.72, -0.45] },
            { t: 1.8, v: [1.65, 0.72, -0.55] },
            { t: 3.1, v: [-1.10, 0.06, 0.55] },
            { t: 6.5, v: [-1.15, 0.04, 0.52] },
          ],
        }
      ),
      // Background friends sprint briskly past Ido ONLY during 0.5s..2.3s (1.45 m/s!), then stand off-stage (ZERO 6.5s sliding!)
      popo: actorDef(
        "popo",
        [[0, [-0.15, 0, -0.95]], [0.5, [-0.15, 0, -0.95]], [2.3, [2.65, 0, -1.05]], [6.5, [2.65, 0, -1.05]]],
        1.50,
        "AN_Popo_run_chase",
        "cheeky",
        {
          cutDur: 6.5, secKey: "cheeky", gazeTarget: "belang",
          clipSegments: [
            { start: 0.0, end: 0.5, clip: "AN_Popo_25_glance", clipRate: 1.0, loop: true, planted: true },
            { start: 0.5, end: 2.3, clip: "AN_Popo_run_chase", clipRate: 1.35, loop: true, planted: true, crossfadeSec: 0.16 },
            { start: 2.3, end: 6.5, clip: "AN_Popo_06_sway", clipRate: 0.9, loop: true, planted: true, crossfadeSec: 0.22 },
          ],
        }
      ),
      belang: actorDef(
        "belang",
        [[0, [-0.85, 0, -1.18]], [0.65, [-0.85, 0, -1.18]], [2.45, [2.05, 0, -1.20]], [6.5, [2.05, 0, -1.20]]],
        1.48,
        "AN_Popo_run_chase",
        "excited",
        {
          cutDur: 6.5, secKey: "perky", gazeTarget: "popo",
          clipSegments: [
            { start: 0.0, end: 0.65, clip: "AN_Popo_25_glance", clipRate: 1.0, loop: true, planted: true },
            { start: 0.65, end: 2.45, clip: "AN_Popo_run_chase", clipRate: 1.40, clipOffset: 0.35, loop: true, planted: true, crossfadeSec: 0.16 },
            { start: 2.45, end: 6.5, clip: "AN_Popo_06_sway", clipRate: 0.9, loop: true, planted: true, crossfadeSec: 0.22 },
          ],
        }
      ),
    },
  },
  {
    id: "S23", label: "S23 · Naoki, lihat Ido…", dur: 3.2,
    speaker: "cupi", text: "Naoki, lihat Ido…",
    camera: { pos: [[0, [0.35, 1.15, 3.05]], [3.2, [-0.15, 1.06, 2.75]]], lookAt: [[0, [-0.20, 0.74, 0.05]], [3.2, [-0.45, 0.72, 0.05]]], fov: 31 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      cupi:  actorDef("cupi",  [0.88, 0, 0.20], -0.82, "AN_Popo_43_explain", "concerned", {
        cutDur: 3.2, isSpeaker: true, secKey: "calm", gazeTarget: "ido",
        beatPresets: ["concerned", "sad", "concerned", "warmTender", "concerned"],
      }),
      naoki: actorDef("naoki", [-0.05, 0, 0.35], [[0, 0.25], [1.2, -0.55], [3.2, -0.68]], "MESHY_Look_Around_Dumbfounded", "concerned", {
        cutDur: 3.2,
        beatPresets: ["happy", "curious", "surprised", "concerned", "sad"],
        gazeTarget: [{ t: 0, v: [0.88, 0.72, 0.20] }, { t: 0.95, v: [-1.45, 0.58, -0.15] }, { t: 3.2, v: [-1.45, 0.58, -0.15] }],
      }),
      ido:   actorDef("ido",   [-1.45, 0, -0.15], 0.25, "AN_Popo_46_soften", "crySoft", {
        cutDur: 3.2, secKey: "curl", gazeTarget: "floor",
        beatPresets: ["crySoft", "sad", "crySoft", "sad", "concerned"],
      }),
    },
  },
  {
    id: "S24", label: "S24 · Raja mengajak semua main.", dur: 3.0,
    speaker: "ireng", text: "Raja mengajak semua main.",
    camera: { pos: [[0, [-0.65, 1.08, 2.50]], [3.0, [-0.40, 1.04, 2.25]]], lookAt: [[0, [0.15, 0.78, 0.15]], [3.0, [0.22, 0.78, 0.15]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [-0.55, 0, 0.25], 0.78, "MESHY_Stand_and_Chat", "warmTender", {
        cutDur: 3.0, gazeTarget: "ireng",
        beatPresets: ["sad", "concerned", "curious", "warmTender", "happy"],
      }),
      // Ireng uses AN_Popo_25_glance instead of T-pose-ish wide-arm AN_Popo_43_explain
      ireng: actorDef("ireng", [0.68,  0, 0.05], -0.78, "AN_Popo_25_glance", "calm", {
        cutDur: 3.0, isSpeaker: true, secKey: "calm", gazeTarget: "naoki",
        beatPresets: ["calm", "warmTender", "calm", "happy", "warmTender"],
      }),
    },
  },

  // === BABAK 4: SEMUA JADI RAJA & PENUTUP (S25–S30) ===
  {
    id: "S25", label: "S25 · Semua jadi raja!", dur: 2.6,
    speaker: "naoki", text: "Semua jadi raja!",
    camera: { pos: [[0, [0.05, 1.06, 2.10]], [2.6, [0.0, 1.04, 1.78]]], lookAt: [[0, [0, 0.90, 0.35]], [2.6, [0, 0.92, 0.35]]], fov: 28 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0, 0, 0.35], 0.0, "AN_Mixamo_VictoryIdle2", "joyful", {
        cutDur: 2.6, isSpeaker: true, gazeTarget: "camera",
        beatPresets: ["anticipate", "excited", "joyful", "blinkHappy", "excited"],
      }),
    },
  },
  {
    id: "S26", label: "S26 · Raja Belang! Raja Pobo!", dur: 3.0,
    speaker: "naoki", text: "Raja Belang! Raja Pobo!",
    camera: { pos: [[0, [0.0, 1.22, 3.20]], [3.0, [0.25, 1.16, 2.90]]], lookAt: [[0, [0.0, 0.74, 0.15]], [3.0, [0.10, 0.74, 0.15]]], fov: 32 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      belang: actorDef("belang", [-1.15, 0, 0.05], 0.55, "AN_Popo_49_present", "proud", { cutDur: 3.0, secKey: "perky", gazeTarget: "naoki" }),
      naoki:  actorDef("naoki",  [0.0,   0, 0.35], [[0, -0.35], [1.5, 0.35], [3.0, 0.30]], "AN_Mixamo_PointingGesture", "joyful", {
        cutDur: 3.0, isSpeaker: true,
        beatPresets: ["excited", "joyful", "proud", "blinkHappy", "joyful"],
        gazeTarget: [{ t: 0, v: [-1.15, 0.72, 0.05] }, { t: 1.3, v: [1.15, 0.72, 0.05] }, { t: 3.0, v: [1.15, 0.72, 0.05] }],
      }),
      pobo:   actorDef("pobo",   [1.15,  0, 0.05], -0.55, "AN_Popo_49_present", "joyful", { cutDur: 3.0, secKey: "excited", gazeTarget: "naoki" }),
    },
  },

  // === S27: EMOTIONAL CLIMAX — Naoki walks up with real footsteps, stops, then places Crown on Ido! ===
  {
    id: "S27", label: "S27 · Ido raja pertama! (Crown Handoff)", dur: 4.8,
    speaker: "naoki", text: "Ido raja pertama!",
    dialogWindow: [0.5, 2.1],
    camera: {
      pos: [[0, [0.15, 1.12, 2.85]], [2.2, [0.0, 1.00, 2.30]], [4.8, [-0.15, 0.94, 2.05]]],
      lookAt: [[0, [-0.20, 0.70, 0.15]], [2.2, [-0.28, 0.68, 0.15]], [4.8, [-0.38, 0.68, 0.15]]],
      fov: 29,
    },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki: actorDef(
        "naoki",
        // 0..1.25s walks 0.56m toward Ido using MESHY_Walking (calibrated stride!), 1.25..4.8s planted stationary & crouching!
        [[0, [0.88, 0, 0.25]], [1.25, [0.32, 0, 0.22]], [4.8, [0.32, 0, 0.22]]],
        [[0, -1.48], [1.25, -1.44], [4.8, -1.44]],
        "MESHY_Walking",
        "warmTender",
        {
          cutDur: 4.8,
          isSpeaker: true,
          gazeTarget: "ido",
          clipSegments: [
            { start: 0.0, end: 1.25, clip: "MESHY_Walking", clipRate: 0.84, loop: true, planted: true },
            { start: 1.25, end: 4.8, clip: "MESHY_Stand_Wave_and_Sit_Down", clipOffset: 0.45, clipRate: 0.78, loop: false, planted: true, crossfadeSec: 0.26 },
          ],
          beatPresets: ["happy", "warmTender", "joyful", "blinkHappy", "warmTender"],
          handReachCrown: { side: "L", start: 1.5, end: 2.85, gripOffset: [0.04, 0.01, 0.02] },
        }
      ),
      ido: actorDef(
        "ido",
        [-0.58, 0, 0.15],
        1.25,
        "AN_Popo_25_glance",
        "shySmile",
        {
          cutDur: 4.8,
          gazeTarget: "naoki",
          controls: [
            { t: 0.0, v: "sad" },
            { t: 1.2, v: "concerned" },
            { t: 2.0, v: "curious" },
            { t: 2.7, v: "surprised" },
            { t: 3.3, v: "shySmile" },
            { t: 4.1, v: "blinkHappy" },
            { t: 4.8, v: "joyful" },
          ],
          secondary: [
            { t: 0.0, v: { earL: -0.72, earR: -0.72, tailYaw: 0.58, tailPitch: -0.68 } },
            { t: 2.2, v: { earL: 0.08, earR: 0.08, tailYaw: 0.16, tailPitch: 0.08 } },
            { t: 3.2, v: { earL: 0.30, earR: 0.30, tailYaw: 0.42, tailPitch: 0.28 } },
            { t: 4.8, v: { earL: 0.40, earR: 0.40, tailYaw: 0.56, tailPitch: 0.38 } },
          ],
        }
      ),
    },
  },
  {
    id: "S28", label: "S28 · Rameee!", dur: 3.2,
    speaker: "all", text: "Rameee!",
    camera: { pos: [[0, [0.0, 1.50, 4.75]], [3.2, [-0.25, 1.40, 4.30]]], lookAt: [[0, [0.0, 0.74, -0.05]], [3.2, [0.0, 0.74, -0.05]]], fov: 36 },
    propsState: { toyCity: 1, soupBowl: 1, soupBowlPos: [1.65, 0.02, -0.35] },
    actors: {
      naoki: actorDef("naoki", [0.0, 0, 0.55], 0.0, "AN_Mixamo_MacarenaDance", "joyful", { cutDur: 3.2, isSpeaker: true, gazeTarget: "camera" }),
      ...bgCats(["naoki"], 3.2, {
        ido:    { pos: [-0.88, 0, 0.42], yaw: 0.22, clip: "AN_Popo_49_present", expr: "joyful", secKey: "excited", gazeTarget: "camera", isSpeaker: true },
        popo:   { pos: [0.95,  0, 0.38], yaw: -0.22, clip: "AN_Popo_leap", expr: "joyful", secKey: "excited", gazeTarget: "camera", planted: false, isSpeaker: true },
        pobi:   { clip: "AN_Popo_leap", expr: "joyful", secKey: "excited", planted: false, isSpeaker: true },
        pontu:  { clip: "AN_Popo_leap", expr: "excited", secKey: "excited", planted: false, isSpeaker: true },
      }),
    },
  },
  {
    id: "S29", label: "S29 · Hahaha! Jatuh!", dur: 2.8,
    speaker: "all", text: "Hahaha! Jatuh!",
    camera: { pos: [[0, [0.30, 1.16, 3.25]], [2.8, [-0.20, 0.96, 2.85]]], lookAt: [[0, [0.0, 0.62, 0.20]], [2.8, [0.0, 0.45, 0.25]]], fov: 33 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki:  actorDef("naoki",  [0.0, 0, 0.30], 0.15, "MESHY_Shot_and_Fall_Forward", "joyful", {
        cutDur: 2.8, isSpeaker: true, gazeTarget: "camera", planted: false, clipLoop: false,
        beatPresets: ["surprised", "joyful", "blinkHappy", "joyful", "excited"],
      }),
      popo:   actorDef("popo",   [-1.15, 0, 0.05], 0.55, "AN_Popo_spin_brake", "joyful", { cutDur: 2.8, isSpeaker: true, secKey: "cheeky", gazeTarget: "naoki" }),
      belang: actorDef("belang", [1.15,  0, 0.10], -0.52, "AN_Popo_back_to_side", "surprised", { cutDur: 2.8, isSpeaker: true, secKey: "alert", gazeTarget: "naoki" }),
      cupi:   actorDef("cupi",   [0.65,  0, -0.55], -0.25, "AN_Popo_palms_respond", "joyful", { cutDur: 2.8, isSpeaker: true, secKey: "perky", gazeTarget: "naoki" }),
    },
  },
  {
    id: "S30", label: "S30 · Foto dulu! (12-Cast Finale)", dur: 3.6,
    speaker: "naoki", text: "Foto dulu!",
    // Clean wide 2-row family portrait — ZERO overlapping heads/bodies across all 12 cast!
    camera: { pos: [[0, [0.0, 1.46, 5.45]], [3.6, [0.0, 1.38, 4.95]]], lookAt: [[0, [0.0, 0.72, 0.0]], [3.6, [0.0, 0.74, 0.0]]], fov: 37 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0.46, 0, 0.62], -0.05, "MESHY_Happy_Sway_Standing", "joyful", {
        cutDur: 3.6, isSpeaker: true, gazeTarget: "camera",
        beatPresets: ["excited", "joyful", "blinkHappy", "joyful", "excited"],
      }),
      ...bgCats(["naoki"], 3.6, {
        // Front row (z = 0.42..0.62), generous X spacing
        ido:     { pos: [-0.46, 0, 0.62], yaw:  0.06, clip: "AN_Popo_49_present", expr: "joyful", secKey: "excited", gazeTarget: "camera" },
        popo:    { pos: [-1.36, 0, 0.46], yaw:  0.16, clip: "AN_Popo_49_present", expr: "cheeky", beatPresets: ["cheeky", "playfulTongue", "joyful", "blinkHappy", "cheeky"], secKey: "cheeky", gazeTarget: "camera" },
        cupi:    { pos: [1.36,  0, 0.46], yaw: -0.16, clip: "AN_Popo_palms_respond", expr: "joyful", secKey: "perky", gazeTarget: "camera" },
        bobol:   { pos: [2.18,  0, 0.52], yaw: -0.24, clip: "AN_Popo_sit", expr: "happy", secKey: "sleepy", gazeTarget: "camera" },
        // Back row (z = -0.45..-0.58), cleanly placed in the gaps between front-row actors!
        bambang: { pos: [-2.42, 0, -0.22], yaw:  0.22, clip: "AN_Popo_25_glance", expr: "proud", secKey: "calm", gazeTarget: "camera" },
        ireng:   { pos: [-1.85, 0, -0.52], yaw:  0.14, clip: "AN_Popo_25_glance", expr: "warmTender", secKey: "calm", gazeTarget: "camera" },
        pobi:    { pos: [-0.94, 0, -0.56], yaw:  0.08, clip: "AN_Popo_leap", expr: "joyful", secKey: "excited", gazeTarget: "camera", planted: false },
        poncat:  { pos: [0.00,  0, -0.58], yaw:  0.00, clip: "AN_Popo_49_present", expr: "excited", secKey: "excited", gazeTarget: "camera" },
        pobo:    { pos: [0.94,  0, -0.56], yaw: -0.08, clip: "AN_Popo_49_present", expr: "joyful", secKey: "excited", gazeTarget: "camera" },
        pontu:   { pos: [1.82,  0, -0.52], yaw: -0.14, clip: "AN_Popo_leap", expr: "excited", secKey: "excited", gazeTarget: "camera", planted: false },
        belang:  { pos: [2.52,  0, -0.22], yaw: -0.22, clip: "AN_Popo_49_present", expr: "proud", secKey: "perky", gazeTarget: "camera" },
      }),
    },
  },
];

// Hard build-time validation: ZERO unknown control keys & ZERO non-locomotion sliding > 0.10m!
let totalDroppedKeys = 0;
let minControlKeyframes = Infinity;
for (const c of rawCuts) {
  for (const [id, spec] of Object.entries(c.actors)) {
    const validSet = profileControlSets[id];
    minControlKeyframes = Math.min(minControlKeyframes, spec.controls.length);
    if (spec.controls.length < 3) {
      throw new Error(`Static expression detected in ${c.id}:${id} (only ${spec.controls.length} keyframes; require >= 3)`);
    }
    for (const kf of spec.controls) {
      for (const k of Object.keys(kf.v ?? {})) {
        if (!validSet.has(k)) {
          totalDroppedKeys++;
          throw new Error(`Invalid control key "${k}" for ${id} in ${c.id} (not in profile.json!)`);
        }
      }
    }
    // Check translation intervals against active clip
    const posTrack = spec.pos;
    for (let i = 0; i < posTrack.length - 1; i++) {
      const a = posTrack[i], b = posTrack[i + 1];
      const t0 = Array.isArray(a) ? a[0] : a.t;
      const v0 = Array.isArray(a) ? a[1] : a.v;
      const t1 = Array.isArray(b) ? b[0] : b.t;
      const v1 = Array.isArray(b) ? b[1] : b.v;
      const dist = Math.hypot(v1[0] - v0[0], v1[2] - v0[2]);
      if (dist > 0.10) {
        const midT = (t0 + t1) * 0.5;
        let activeClip = spec.clip;
        if (spec.clipSegments) {
          const seg = spec.clipSegments.find((s) => midT >= s.start && midT < s.end) ?? spec.clipSegments.at(-1);
          activeClip = seg.clip;
        }
        if (!LOCOMOTION_CLIPS.has(activeClip)) {
          throw new Error(`Non-locomotion slide in ${c.id}:${id} (${dist.toFixed(2)}m during [${t0}..${t1}s] with clip "${activeClip}")`);
        }
      }
    }
  }
}

// Assign exact contiguous start/end timestamps & viseme tracks
let cursor = 0;
const cuts = [];
const cutById = {};
for (const c of rawCuts) {
  const start = Number(cursor.toFixed(3));
  const end = Number((cursor + c.dur).toFixed(3));
  const dlgStart = c.dialogWindow ? c.dialogWindow[0] : 0.28;
  const dlgEnd = c.dialogWindow ? c.dialogWindow[1] : Math.min(c.dur - 0.22, Math.max(1.0, c.text.length * 0.082 + 0.32));
  const cut = {
    id: c.id,
    label: c.label,
    start,
    end,
    durationSec: c.dur,
    speaker: c.speaker,
    text: c.text,
    dialog: {
      start: Number(dlgStart.toFixed(3)),
      end: Number(dlgEnd.toFixed(3)),
      visemes: buildVisemes(c.text, dlgStart, dlgEnd),
    },
    camera: c.camera,
    propsState: c.propsState,
    atmosphere: c.atmosphere ?? null,
    actors: c.actors,
  };
  cuts.push(cut);
  cutById[c.id] = cut;
  cursor = end;
}

const fps = 30;
const durationSec = Number(cursor.toFixed(3));
const frameCount = Math.round(durationSec * fps);

// Crown prop timeline spanning S16 -> S30 with zero-jump handoff onto Ido in S27!
const s16 = cutById.S16;
const s18 = cutById.S18;
const s20 = cutById.S20;
const s27 = cutById.S27;
const crownSegments = [
  { start: 0, end: s16.start, mode: "hidden" },
  { start: s16.start, end: s18.start, mode: "socket", actorId: "naoki", socket: "crown_hold_L" },
  { start: s18.start, end: s20.end, mode: "socket", actorId: "popo", socket: "crown_head" },
  { start: s20.end, end: s27.start, mode: "hidden" },
  { start: s27.start, end: Number((s27.start + 1.85).toFixed(3)), mode: "socket", actorId: "naoki", socket: "crown_hold_L" },
  {
    start: Number((s27.start + 1.85).toFixed(3)),
    end: Number((s27.start + 2.45).toFixed(3)),
    mode: "handoff",
    from: { actorId: "naoki", socket: "crown_hold_L" },
    to: { actorId: "ido", socket: "crown_head" },
    arcHeight: 0.16,
  },
  { start: Number((s27.start + 2.45).toFixed(3)), end: durationSec, mode: "socket", actorId: "ido", socket: "crown_head" },
];

// Pick 12 representative QA frames across all 4 acts (including S22 silent acting & S27 handoff & S30 finale)
const qaIds = ["S01", "S03", "S06", "S10", "S11", "S16", "S18", "S22", "S22_late", "S24", "S27_handoff", "S30"];
const qaFrames = qaIds.map((tag) => {
  if (tag === "S22_late") return Math.round((cutById.S22.start + 5.1) * fps) + 1;
  if (tag === "S27_handoff") return Math.round((cutById.S27.start + 2.6) * fps) + 1;
  const c = cutById[tag];
  return Math.round((c.start + c.durationSec * 0.52) * fps) + 1;
});

const sceneDoc = {
  contractVersion: "1.0",
  id: "naoki-imajinasi-v2",
  title: "Imajinasi Naoki — Episode Produksi Penuh v2.1 (12 Karakter · Naoki r005)",
  stage: "Stage 8 · Full Production Episode v2.1",
  width: 1280,
  height: 720,
  fps,
  durationSec,
  frameCount,
  audio: "project/movie-generator/scenes/audio/naoki-imajinasi-v2.wav",
  personalities: "production/registry/personalities.json",
  motionLibrary: "production/registry/motion-library.json",
  naokiCuratedReview: "production/reviews/naoki/r004/curated-clips-review.json",
  cast,
  props: {
    crown: {
      id: "crown",
      segments: crownSegments,
    },
  },
  qaFrames,
  cuts,
};

const outPath = resolve("project/movie-generator/scenes/three/naoki-imajinasi-v2.json");
writeFileSync(outPath, JSON.stringify(sceneDoc, null, 2) + "\n");
console.log(JSON.stringify({
  ok: true,
  outPath: "project/movie-generator/scenes/three/naoki-imajinasi-v2.json",
  castCount: Object.keys(cast).length,
  naokiRevision: cast.naoki.revision,
  cuts: cuts.length,
  durationSec,
  frameCount,
  droppedControlKeys: totalDroppedKeys,
  minControlKeyframes,
  uniqueDurations: [...new Set(cuts.map((c) => c.durationSec))].sort((a, b) => a - b),
  qaFrames,
}, null, 2));
