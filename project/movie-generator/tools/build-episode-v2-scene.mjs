/**
 * Deterministically builds the Stage 8 full production episode scene:
 *   project/movie-generator/scenes/three/naoki-imajinasi-v2.json
 *
 * Uses ONLY G1-accepted production candidates from production/registry/candidate.json
 * (Naoki r005 with 0 exceptions + all 11 Halo cats), Naoki's 24 visually approved curated clips,
 * Halo's approved showcase clips, personalities.json, variable cinematic cut durations (2.2s–6.5s),
 * §6 cartoon acting (including S22 6.5s silent sadness beat & S27 4.8s crown handoff), and
 * HALO_QUADRUPED transition for Popo's sprint chase (S18–S19).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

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

// Build cast dictionary strictly from production/registry/candidate.json
const cast = {};
for (const [id, height] of Object.entries(STAGE_HEIGHT)) {
  const entry = reg.candidates[id];
  if (!entry || entry.decision !== "accepted_asset") {
    throw new Error(`Cast member ${id} is not accepted_asset in candidate.json`);
  }
  const prof = JSON.parse(readFileSync(resolve(entry.profile), "utf8"));
  cast[id] = {
    label: LABELS[id],
    revision: entry.revision,
    profile: entry.profile,
    clips: prof.clipIndex,
    stageHeight: height,
    family: prof.family,
  };
}

// Indonesian text -> simple syllable/viseme timeline across [start, end]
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
    weight: viseme === "MBP" ? 0.92 : 0.78,
  }));
}

// Canonical living room home positions (wide enough to avoid overlap)
const HOME = {
  naoki:   [0.0,  0,  0.45, 0.0],
  popo:    [-1.45, 0,  0.15, 0.42],
  cupi:    [1.35,  0,  0.20, -0.40],
  ido:     [-2.25, 0, -0.55, 0.55],
  bambang: [-2.60, 0,  0.75, 0.58],
  belang:  [2.20,  0,  0.55, -0.55],
  bobol:   [2.55,  0, -0.65, -0.45],
  ireng:   [1.85,  0, -1.05, -0.32],
  pobi:    [-0.65, 0, -0.95, 0.16],
  pobo:    [0.75,  0, -0.95, -0.18],
  poncat:  [-1.95, 0, -1.25, 0.36],
  pontu:   [0.05,  0, -1.45, 0.0],
};

// Reusable expression presets (mapped safely to Naoki r005 & Halo 53-61 controls)
const EXPR = {
  neutral:   {},
  happy:     { "mouth.smile": 0.72, "face.CheekRaise.L": 0.45, "face.CheekRaise.R": 0.45, "face.LowerLidRaise": 0.35 },
  joyful:    { "mouth.laugh": 0.78, "face.CheekRaise.L": 0.75, "face.CheekRaise.R": 0.75, "face.Squint.L": 0.42, "face.Squint.R": 0.42, "face.LowerLidRaise": 0.55 },
  excited:   { "mouth.grin": 0.85, "face.BrowOuterUp.L": 0.65, "face.BrowOuterUp.R": 0.65, "face.EyeWide": 0.45, "face.CheekRaise.L": 0.55, "face.CheekRaise.R": 0.55 },
  cheeky:    { "face.Smirk.L": 0.92, "face.BrowOuterUp.R": 0.72, "face.Squint.L": 0.35, "mouth.smile": 0.35 },
  curious:   { "face.BrowOuterUp.L": 0.75, "face.BrowInnerUp.R": 0.45, "mouth.smile": 0.25 },
  proud:     { "mouth.smile": 0.68, "face.Smirk.R": 0.45, "face.Squint.L": 0.28, "face.Squint.R": 0.28 },
  calm:      { "mouth.smile": 0.38, "face.LowerLidRaise": 0.22 },
  sleepy:    { "face.blink.L": 0.82, "face.blink.R": 0.82, "mouth.smile": 0.18 },
  surprised: { "face.EyeWide": 0.82, "face.Surprise.L": 0.78, "face.Surprise.R": 0.78, "face.BrowOuterUp.L": 0.80, "face.BrowOuterUp.R": 0.80, "mouth.O": 0.55 },
  sad:       { "face.BrowInnerUp.L": 0.88, "face.BrowInnerUp.R": 0.88, "face.BrowSad.L": 0.85, "face.BrowSad.R": 0.85, "mouth.frown": 0.78 },
  crySoft:   { "face.BrowInnerUp.L": 0.95, "face.BrowInnerUp.R": 0.95, "face.BrowSad.L": 0.95, "face.BrowSad.R": 0.95, "mouth.frown": 0.88, "mouth.cry": 0.55, "face.LowerLidRaise": 0.42 },
  shySmile:  { "mouth.smile": 0.62, "face.BrowInnerUp.L": 0.28, "face.BrowInnerUp.R": 0.28, "face.CheekRaise.L": 0.48, "face.CheekRaise.R": 0.48 },
};

const SEC = {
  perky:   { earL: 0.20, earR: 0.20, tailYaw: 0.30, tailPitch: 0.22 },
  excited: { earL: 0.32, earR: 0.32, tailYaw: 0.48, tailPitch: 0.35 },
  cheeky:  { earL: 0.28, earR: -0.10, tailYaw: 0.42, tailPitch: 0.28 },
  calm:    { earL: 0.06, earR: 0.06, tailYaw: 0.10, tailPitch: 0.05 },
  sleepy:  { earL: -0.25, earR: -0.25, tailYaw: 0.02, tailPitch: -0.22 },
  alert:   { earL: 0.36, earR: 0.36, tailYaw: -0.18, tailPitch: 0.32 },
  sad:     { earL: -0.58, earR: -0.58, tailYaw: -0.12, tailPitch: -0.52 },
  curl:    { earL: -0.72, earR: -0.72, tailYaw: 0.58, tailPitch: -0.68 },
};

function actorDef(id, pos, yaw, clip, exprKey = "happy", opts = {}) {
  if (id === "naoki" && clip && !approvedNaokiClips.has(clip)) {
    throw new Error(`Naoki clip "${clip}" is NOT in the 24 visually approved curated clips!`);
  }
  return {
    pos: Array.isArray(pos[0]) ? pos : [{ t: 0, v: pos }],
    yaw: Array.isArray(yaw) ? yaw : [{ t: 0, v: yaw }],
    clip,
    clipRate: opts.clipRate ?? 1.0,
    clipOffset: opts.clipOffset ?? 0.0,
    quadruped: opts.quadruped ?? null,
    controls: opts.controls ?? [{ t: 0, v: EXPR[exprKey] ?? EXPR.happy }],
    secondary: opts.secondary ?? [{ t: 0, v: SEC[opts.secKey ?? (id === "bobol" ? "sleepy" : "calm")] }],
    gazeTarget: opts.gazeTarget ?? "camera",
    rotations: opts.rotations ?? null,
    handReachCrown: opts.handReachCrown ?? null,
    planted: opts.planted ?? true,
  };
}

// Helper for background cast in wide group shots
function bgCats(exclude, overrides = {}) {
  const out = {};
  for (const id of Object.keys(HOME)) {
    if (exclude.includes(id) || id === "naoki") continue;
    const [x, y, z, yaw] = HOME[id];
    const ov = overrides[id] ?? {};
    const defaultClip = id === "bobol" ? "AN_Popo_sit" : (id === "bambang" || id === "ireng" ? "AN_Popo_06_sway" : "AN_Popo_06_sway");
    out[id] = actorDef(
      id,
      ov.pos ?? [x, y, z],
      ov.yaw ?? yaw,
      ov.clip ?? defaultClip,
      ov.expr ?? (id === "bobol" ? "sleepy" : id === "ireng" ? "calm" : "happy"),
      {
        secKey: ov.secKey ?? (id === "bobol" ? "sleepy" : id === "ido" ? "calm" : "perky"),
        gazeTarget: ov.gazeTarget ?? "naoki",
        clipOffset: (Object.keys(HOME).indexOf(id) * 0.27) % 1.4,
        quadruped: ov.quadruped ?? null,
        planted: ov.planted ?? true,
      }
    );
  }
  return out;
}

// 30 variable-duration cinematic cuts (S01..S30) — total 87.5s (2,625 frames @ 30fps)
const rawCuts = [
  // === BABAK 1: AJAKAN MAIN & KERAMAIAN (S01–S09) ===
  {
    id: "S01", label: "S01 · Main, yuuuk!", dur: 2.4,
    speaker: "naoki", text: "Main, yuuuk!",
    camera: { pos: [[0, [0.15, 1.38, 3.85]], [2.4, [0.05, 1.25, 3.10]]], lookAt: [[0, [0, 0.78, 0.25]], [2.4, [0, 0.80, 0.35]]], fov: 32 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0, 0, 0.45], 0.0, "MESHY_Happy_Sway_Standing", "excited", { gazeTarget: "camera" }),
      ...bgCats(["naoki"]),
    },
  },
  {
    id: "S02", label: "S02 · Sekarang main!", dur: 2.2,
    speaker: "naoki", text: "Sekarang main!",
    camera: { pos: [[0, [0.75, 1.08, 2.35]], [2.2, [0.45, 1.04, 1.95]]], lookAt: [[0, [0, 0.88, 0.45]], [2.2, [0, 0.90, 0.45]]], fov: 30 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0, 0, 0.45], 0.14, "AN_Mixamo_Clapping", "joyful", { gazeTarget: "camera" }),
      popo: actorDef("popo", [-1.25, 0, 0.15], 0.52, "AN_Popo_49_present", "excited", { secKey: "excited", gazeTarget: "naoki" }),
      cupi: actorDef("cupi", [1.20, 0, 0.20], -0.48, "AN_Popo_palms_respond", "happy", { secKey: "perky", gazeTarget: "naoki" }),
    },
  },
  {
    id: "S03", label: "S03 · Aku dulu! Aku dulu!", dur: 2.8,
    speaker: "all", text: "Aku dulu! Aku dulu!",
    camera: { pos: [[0, [-0.15, 1.26, 3.45]], [2.8, [0.22, 1.32, 3.25]]], lookAt: [[0, [0.05, 0.65, -0.30]], [2.8, [0.15, 0.68, -0.35]]], fov: 34 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      popo:   actorDef("popo",   [-1.35, 0, -0.15], 0.35, "AN_Popo_49_present", "excited", { secKey: "excited", gazeTarget: "camera" }),
      cupi:   actorDef("cupi",   [-0.55, 0, -0.35], 0.15, "AN_Popo_palms_respond", "happy", { secKey: "perky", gazeTarget: "camera" }),
      pobi:   actorDef("pobi",   [0.25,  0, -0.45], -0.10, "AN_Popo_leap", "joyful", { secKey: "excited", gazeTarget: "camera" }),
      belang: actorDef("belang", [1.05,  0, -0.25], -0.28, "AN_Popo_43_explain", "proud", { secKey: "perky", gazeTarget: "camera" }),
      pobo:   actorDef("pobo",   [1.75,  0, -0.45], -0.42, "AN_Popo_49_present", "excited", { secKey: "excited", gazeTarget: "camera" }),
      bobol:  actorDef("bobol",  [2.35,  0, -0.80], -0.50, "AN_Popo_sit", "sleepy", { secKey: "sleepy", gazeTarget: "floor" }),
    },
  },
  {
    id: "S04", label: "S04 · Petak umpet!", dur: 2.4,
    speaker: "popo", text: "Petak umpet!",
    camera: { pos: [[0, [0.85, 1.05, 2.55]], [2.4, [0.55, 1.02, 2.20]]], lookAt: [[0, [-0.45, 0.72, 0.25]], [2.4, [-0.55, 0.74, 0.25]]], fov: 31 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0.25, 0, 0.40], -0.75, "MESHY_Sneaky_Walk_inplace", "cheeky", { gazeTarget: "popo" }),
      popo:  actorDef("popo",  [-0.95, 0, 0.18], 0.85, "AN_Popo_leap", "cheeky", { secKey: "cheeky", gazeTarget: "naoki" }),
    },
  },
  {
    id: "S05", label: "S05 · Joget! Fashion show!", dur: 2.6,
    speaker: "pobi", text: "Joget! Fashion show!",
    camera: { pos: [[0, [-0.35, 1.12, 2.75]], [2.6, [0.35, 1.08, 2.45]]], lookAt: [[0, [0.0, 0.70, 0.0]], [2.6, [0.10, 0.72, 0.0]]], fov: 32 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      pobi:   actorDef("pobi",   [-0.65, 0, 0.10], 0.25, "AN_Popo_leap", "joyful", { secKey: "excited", gazeTarget: "camera" }),
      belang: actorDef("belang", [0.75,  0, 0.05], -0.28, "AN_Mixamo_Walk", "proud", { secKey: "perky", gazeTarget: "camera" }),
    },
  },
  {
    id: "S06", label: "S06 · Masak-masakan!", dur: 2.4,
    speaker: "pobo", text: "Masak-masakan!",
    camera: { pos: [[0, [-0.45, 1.02, 2.55]], [2.4, [-0.10, 0.96, 2.20]]], lookAt: [[0, [0.25, 0.56, 0.15]], [2.4, [0.20, 0.56, 0.15]]], fov: 30 },
    propsState: { toyCity: 0, soupBowl: 1, soupBowlPos: [0.18, 0.02, 0.45] },
    actors: {
      pobo:  actorDef("pobo",  [-0.35, 0, 0.10], 0.48, "AN_Popo_43_explain", "excited", { secKey: "excited", gazeTarget: "camera" }),
      bobol: actorDef("bobol", [1.05,  0, -0.10], -0.35, "AN_Popo_sit", "sleepy", { secKey: "sleepy", gazeTarget: "floor" }),
    },
  },
  {
    id: "S07", label: "S07 · Tenang, gantian.", dur: 2.6,
    speaker: "bambang", text: "Tenang, gantian.",
    camera: { pos: [[0, [0.42, 0.82, 2.30]], [2.6, [0.28, 0.92, 2.05]]], lookAt: [[0, [0.0, 0.82, 0.15]], [2.6, [0.0, 0.85, 0.15]]], fov: 30 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      bambang: actorDef("bambang", [0.0, 0, 0.15], 0.12, "AN_Popo_43_explain", "calm", { secKey: "calm", gazeTarget: "camera" }),
    },
  },
  {
    id: "S08", label: "S08 · Semuanya aja?", dur: 2.2,
    speaker: "cupi", text: "Semuanya aja?",
    camera: { pos: [[0, [-0.35, 1.24, 2.25]], [2.2, [-0.15, 1.15, 1.95]]], lookAt: [[0, [0.0, 0.68, 0.10]], [2.2, [0.0, 0.70, 0.10]]], fov: 30 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      cupi: actorDef("cupi", [0.0, 0, 0.10], -0.10, "AN_Popo_palms_respond", "curious", { secKey: "perky", gazeTarget: "camera" }),
    },
  },
  {
    id: "S09", label: "S09 · Main bareng!", dur: 2.4,
    speaker: "naoki", text: "Main bareng!",
    camera: { pos: [[0, [0.08, 1.08, 2.05]], [2.4, [0.0, 1.05, 1.72]]], lookAt: [[0, [0, 0.92, 0.35]], [2.4, [0, 0.94, 0.35]]], fov: 28 },
    propsState: { toyCity: 0, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0, 0, 0.35], 0.0, "MESHY_Talk_with_Hands_Open", "joyful", { gazeTarget: "camera" }),
    },
  },

  // === BABAK 2: KOTA MAINAN & MAHKOTA BANTAL (S10–S17) ===
  {
    id: "S10", label: "S10 · Kota mainan!", dur: 3.0,
    speaker: "naoki", text: "Kota mainan!",
    camera: { pos: [[0, [0.0, 1.55, 4.35]], [3.0, [0.35, 1.38, 3.60]]], lookAt: [[0, [0, 0.75, -0.15]], [3.0, [0, 0.78, -0.10]]], fov: 35 },
    propsState: { toyCity: 1, soupBowl: 1, soupBowlPos: [1.18, 0.02, -0.45] },
    actors: {
      naoki: actorDef("naoki", [0.0, 0, 0.45], 0.0, "MESHY_happy_jump_m", "excited", { gazeTarget: "camera" }),
      ...bgCats(["naoki"], {
        popo: { clip: "AN_Popo_leap", expr: "excited", secKey: "excited" },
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
      pobi:  actorDef("pobi",  [-1.25, 0, 0.05], 0.32, "AN_Popo_leap", "joyful", { secKey: "excited", gazeTarget: "naoki" }),
      naoki: actorDef("naoki", [0.0,   0, 0.35], 0.0,  "AN_Mixamo_GangnamStyle", "joyful", { gazeTarget: "camera" }),
      pobo:  actorDef("pobo",  [1.25,  0, 0.05], -0.38, "AN_Popo_43_explain", "excited", { secKey: "perky", gazeTarget: "naoki" }),
    },
  },
  {
    id: "S12", label: "S12 · Sup bantal siap!", dur: 2.6,
    speaker: "pobo", text: "Sup bantal siap!",
    camera: { pos: [[0, [-0.30, 1.05, 2.55]], [2.6, [0.15, 1.02, 2.25]]], lookAt: [[0, [0.0, 0.65, 0.05]], [2.6, [0.05, 0.65, 0.05]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 1, soupBowlPos: [0.08, 0.02, 0.38] },
    actors: {
      pobo: actorDef("pobo", [-0.45, 0, 0.10], 0.38, "AN_Popo_49_present", "joyful", { secKey: "excited", gazeTarget: "ido" }),
      ido:  actorDef("ido",  [0.75,  0, -0.05], -0.52, "AN_Popo_06_sway", "shySmile", { secKey: "calm", gazeTarget: "pobo" }),
    },
  },
  {
    id: "S13", label: "S13 · Lewat sini, Yang Mulia!", dur: 2.8,
    speaker: "poncat", text: "Lewat sini, Yang Mulia!",
    camera: { pos: [[0, [0.25, 1.18, 3.25]], [2.8, [-0.25, 1.12, 2.95]]], lookAt: [[0, [0.0, 0.72, 0.15]], [2.8, [0.0, 0.74, 0.15]]], fov: 32 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      poncat: actorDef("poncat", [-1.15, 0, 0.10], 0.55, "AN_Popo_49_present", "excited", { secKey: "excited", gazeTarget: "naoki" }),
      naoki:  actorDef("naoki",  [[0, [0.0, 0, 0.45]], [2.8, [0.0, 0, 0.15]]], 0.0, "AN_Mixamo_Walk", "proud", { gazeTarget: "poncat", planted: false }),
      pontu:  actorDef("pontu",  [1.15,  0, 0.10], -0.55, "AN_Popo_leap", "joyful", { secKey: "excited", gazeTarget: "naoki" }),
    },
  },
  {
    id: "S14", label: "S14 · Panggungku!", dur: 2.4,
    speaker: "belang", text: "Panggungku!",
    camera: { pos: [[0, [0.55, 1.05, 2.45]], [2.4, [0.20, 1.00, 2.10]]], lookAt: [[0, [0.15, 0.72, 0.05]], [2.4, [0.15, 0.74, 0.05]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      pobi:   actorDef("pobi",   [-0.85, 0, -0.15], 0.45, "AN_Popo_06_sway", "happy", { secKey: "perky", gazeTarget: "belang" }),
      belang: actorDef("belang", [0.35,  0,  0.20], -0.18, "AN_Popo_49_present", "proud", { secKey: "perky", gazeTarget: "camera" }),
    },
  },
  {
    id: "S15", label: "S15 · Raja Bambang!", dur: 2.6,
    speaker: "bambang", text: "Raja Bambang!",
    camera: { pos: [[0, [-0.25, 0.80, 2.45]], [2.6, [-0.10, 0.90, 2.15]]], lookAt: [[0, [0.0, 0.82, 0.15]], [2.6, [0.0, 0.86, 0.15]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      bambang: actorDef("bambang", [0.0, 0, 0.15], 0.06, "AN_Popo_43_explain", "proud", { secKey: "calm", gazeTarget: "camera" }),
    },
  },
  {
    id: "S16", label: "S16 · Mahkota bantal!", dur: 2.8,
    speaker: "naoki", text: "Mahkota bantal!",
    camera: { pos: [[0, [0.22, 1.08, 2.95]], [2.8, [-0.10, 1.02, 2.55]]], lookAt: [[0, [0.05, 0.72, 0.30]], [2.8, [0.05, 0.74, 0.30]]], fov: 31 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0.0, 0, 0.30], 0.0, "MESHY_Talk_with_Left_Hand_on_Hip", "proud", { gazeTarget: "camera" }),
    },
  },
  {
    id: "S17", label: "S17 · Mau mahkotanya!", dur: 2.8,
    speaker: "popo", text: "Mau mahkotanya!",
    camera: { pos: [[0, [0.15, 1.18, 3.25]], [2.8, [-0.25, 1.10, 2.80]]], lookAt: [[0, [0.0, 0.68, 0.0]], [2.8, [-0.20, 0.68, 0.0]]], fov: 32 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      belang: actorDef("belang", [-1.35, 0, 0.0],  0.48, "AN_Popo_palms_respond", "excited", { secKey: "perky", gazeTarget: "camera" }),
      popo:   actorDef("popo",   [-0.35, 0, 0.25], 0.15, "AN_Popo_49_present", "cheeky", { secKey: "cheeky", gazeTarget: "camera" }),
      pobo:   actorDef("pobo",   [0.65,  0, 0.05], -0.25, "AN_Popo_49_present", "excited", { secKey: "excited", gazeTarget: "camera" }),
      bobol:  actorDef("bobol",  [1.60,  0, -0.25], -0.42, "AN_Popo_sit", "sleepy", { secKey: "sleepy", gazeTarget: "floor" }),
    },
  },

  // === BABAK 3: KEJAR-KEJARAN POPO & MOMEN SEDIH IDO (S18–S24) ===
  {
    id: "S18", label: "S18 · Hei, Popo!", dur: 2.6,
    speaker: "naoki", text: "Hei, Popo!",
    camera: { pos: [[0, [0.0, 1.25, 3.60]], [2.6, [0.85, 1.22, 3.30]]], lookAt: [[0, [-0.35, 0.72, 0.15]], [2.6, [0.65, 0.72, 0.15]]], fov: 34 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      // Popo bolts on all-fours (HALO_QUADRUPED transition 0 -> 1!) with the snatched crown!
      popo:  actorDef("popo",  [[0, [-0.25, 0, 0.15]], [2.6, [1.85, 0, 0.05]]], 1.45, "AN_Popo_run", "cheeky", {
        secKey: "cheeky", gazeTarget: "camera", planted: false,
        quadruped: [{ t: 0, v: 0.35 }, { t: 0.45, v: 1.0 }, { t: 2.6, v: 1.0 }],
      }),
      naoki: actorDef("naoki", [[0, [-1.45, 0, 0.30]], [2.6, [0.45, 0, 0.25]]], 1.38, "AN_Mixamo_FastRun", "surprised", {
        gazeTarget: "popo", planted: false,
      }),
    },
  },
  {
    id: "S19", label: "S19 · Tangkap Popo!", dur: 3.0,
    speaker: "all", text: "Tangkap Popo!",
    camera: { pos: [[0, [-0.60, 1.38, 4.10]], [3.0, [0.90, 1.30, 3.70]]], lookAt: [[0, [-0.20, 0.65, 0.0]], [3.0, [0.75, 0.65, 0.0]]], fov: 35 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      popo:   actorDef("popo",   [[0, [0.35, 0, 0.25]], [3.0, [2.35, 0, -0.10]]], 1.48, "AN_Popo_run", "cheeky", {
        secKey: "cheeky", gazeTarget: "camera", planted: false, quadruped: [{ t: 0, v: 1.0 }, { t: 3.0, v: 1.0 }],
      }),
      belang: actorDef("belang", [[0, [-0.75, 0, 0.15]], [3.0, [1.25, 0, 0.05]]], 1.42, "AN_Popo_run_chase", "excited", { secKey: "alert", gazeTarget: "popo", planted: false }),
      pobi:   actorDef("pobi",   [[0, [-1.55, 0, 0.40]], [3.0, [0.45, 0, 0.28]]], 1.40, "AN_Popo_run_chase", "excited", { secKey: "excited", gazeTarget: "popo", planted: false }),
      pobo:   actorDef("pobo",   [[0, [-2.25, 0, -0.10]], [3.0, [-0.25, 0, -0.15]]], 1.44, "AN_Popo_run_chase", "surprised", { secKey: "alert", gazeTarget: "popo", planted: false }),
    },
  },
  {
    id: "S20", label: "S20 · Tukar dengan sup?", dur: 2.6,
    speaker: "popo", text: "Tukar dengan sup?",
    camera: { pos: [[0, [0.10, 1.08, 2.55]], [2.6, [-0.10, 1.04, 2.25]]], lookAt: [[0, [0.0, 0.68, 0.10]], [2.6, [0.0, 0.68, 0.10]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 1 },
    actors: {
      popo: actorDef("popo", [-0.62, 0, 0.12], 0.72, "AN_Popo_palms_respond", "cheeky", {
        secKey: "cheeky", gazeTarget: "pobo",
        quadruped: [{ t: 0, v: 0.4 }, { t: 0.5, v: 0.0 }, { t: 2.6, v: 0.0 }],
      }),
      pobo: actorDef("pobo", [0.65,  0, 0.10], -0.72, "AN_Popo_43_explain", "curious", { secKey: "perky", gazeTarget: "popo" }),
    },
  },
  {
    id: "S21", label: "S21 · Aku raja! Aku dulu!", dur: 2.6,
    speaker: "all", text: "Aku raja! Aku dulu!",
    camera: { pos: [[0, [-0.45, 1.32, 3.35]], [2.6, [0.45, 1.28, 3.15]]], lookAt: [[0, [0.10, 0.68, 0.0]], [2.6, [0.10, 0.68, 0.0]]], fov: 33 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      pobo:   actorDef("pobo",   [-0.35, 0, 0.15], 0.25, "AN_Popo_49_present", "excited", { secKey: "excited", gazeTarget: "popo" }),
      popo:   actorDef("popo",   [0.55,  0, 0.20], -0.35, "AN_Popo_43_explain", "cheeky", { secKey: "cheeky", gazeTarget: "pobo" }),
      belang: actorDef("belang", [1.35,  0, -0.05], -0.58, "AN_Popo_49_present", "proud", { secKey: "perky", gazeTarget: "popo" }),
      pobi:   actorDef("pobi",   [-1.20, 0, -0.10], 0.52, "AN_Popo_leap", "excited", { secKey: "excited", gazeTarget: "pobo" }),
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
      // Slow emotional push-in onto shy Ido as background friends pass by and fade
      pos: [[0, [-0.55, 1.06, 2.95]], [2.5, [-0.72, 0.96, 2.45]], [4.8, [-0.88, 0.86, 1.98]], [6.5, [-0.92, 0.84, 1.82]]],
      lookAt: [[0, [-1.05, 0.66, 0.05]], [2.5, [-1.15, 0.62, 0.05]], [4.8, [-1.20, 0.56, 0.05]], [6.5, [-1.20, 0.55, 0.05]]],
      fov: 28,
    },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      ido: actorDef(
        "ido",
        // 1.2-1.6s tries stepping slightly forward, 2.0-2.5s stops & pulls back
        [[0, [-1.25, 0, 0.05]], [1.15, [-1.25, 0, 0.05]], [1.65, [-1.08, 0, 0.12]], [2.45, [-1.20, 0, 0.05]], [6.5, [-1.20, 0, 0.05]]],
        [[0, 0.55], [2.5, 0.42], [4.0, 0.18], [6.5, 0.14]],
        "AN_Popo_46_soften",
        "sad",
        {
          planted: false,
          // Multi-subbeat §6 facial arc: hopeful glance -> tries speaking -> hurt -> holding back tears
          controls: [
            { t: 0.0, v: { "mouth.smile": 0.18, "face.BrowOuterUp.L": 0.22, "face.BrowOuterUp.R": 0.22 } },
            { t: 0.8, v: { "mouth.open": 0.32, "face.BrowInnerUp.L": 0.35, "face.BrowInnerUp.R": 0.35 } },
            { t: 2.0, v: { "mouth.frown": 0.45, "face.BrowInnerUp.L": 0.68, "face.BrowInnerUp.R": 0.68 } },
            { t: 3.5, v: { "mouth.frown": 0.78, "face.BrowInnerUp.L": 0.90, "face.BrowInnerUp.R": 0.90, "face.LowerLidRaise": 0.35 } },
            { t: 5.5, v: { "mouth.frown": 0.88, "mouth.cry": 0.52, "face.BrowInnerUp.L": 0.96, "face.BrowInnerUp.R": 0.96, "face.LowerLidRaise": 0.45 } },
            { t: 6.0, v: { "mouth.frown": 0.86, "mouth.cry": 0.55, "face.blink.L": 0.95, "face.blink.R": 0.95, "face.BrowInnerUp.L": 0.96, "face.BrowInnerUp.R": 0.96 } },
            { t: 6.5, v: { "mouth.frown": 0.85, "mouth.cry": 0.55, "face.BrowInnerUp.L": 0.95, "face.BrowInnerUp.R": 0.95 } },
          ],
          // 2.5-3.0s ears droop, 4.0-4.8s tail curls gently around legs
          secondary: [
            { t: 0.0, v: { earL: 0.10, earR: 0.10, tailYaw: 0.05, tailPitch: 0.02 } },
            { t: 2.4, v: { earL: -0.08, earR: -0.08, tailYaw: 0.02, tailPitch: -0.08 } },
            { t: 3.1, v: { earL: -0.62, earR: -0.62, tailYaw: 0.18, tailPitch: -0.45 } },
            { t: 4.8, v: { earL: -0.76, earR: -0.76, tailYaw: 0.62, tailPitch: -0.68 } },
            { t: 6.5, v: { earL: -0.78, earR: -0.78, tailYaw: 0.65, tailPitch: -0.70 } },
          ],
          // 3.5-4.0s shoulders slump & head drops downward
          rotations: [
            { t: 0.0, Spine: [0, 0, 0], Head: [0, 0, 0] },
            { t: 2.8, Spine: [0.04, 0, 0], Head: [0.05, 0, 0] },
            { t: 3.8, Spine: [0.22, 0, 0], Head: [0.26, 0, 0.05] },
            { t: 6.5, Spine: [0.26, 0, 0], Head: [0.30, 0, 0.06] },
          ],
          // 0-0.8s watches crown/friends passing -> 3.0s gaze falls to floor!
          gazeTarget: [
            { t: 0.0, v: [0.85, 0.72, -0.45] },
            { t: 1.8, v: [1.55, 0.72, -0.55] },
            { t: 3.1, v: [-1.10, 0.06, 0.55] },
            { t: 6.5, v: [-1.15, 0.04, 0.52] },
          ],
        }
      ),
      // Background friends run past Ido during 1.0–2.4s without noticing
      popo:   actorDef("popo",   [[0, [0.35, 0, -0.95]], [2.4, [2.65, 0, -1.05]], [6.5, [2.85, 0, -1.05]]], 1.45, "AN_Popo_run_chase", "cheeky", { secKey: "cheeky", gazeTarget: "pobo", planted: false }),
      belang: actorDef("belang", [[0, [-0.45, 0, -1.15]], [2.5, [1.85, 0, -1.20]], [6.5, [2.10, 0, -1.20]]], 1.42, "AN_Popo_run_chase", "excited", { secKey: "perky", gazeTarget: "popo", planted: false }),
    },
  },
  {
    id: "S23", label: "S23 · Naoki, lihat Ido…", dur: 3.2,
    speaker: "cupi", text: "Naoki, lihat Ido…",
    camera: { pos: [[0, [0.35, 1.15, 3.05]], [3.2, [-0.15, 1.06, 2.75]]], lookAt: [[0, [-0.20, 0.74, 0.05]], [3.2, [-0.45, 0.72, 0.05]]], fov: 31 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      cupi:  actorDef("cupi",  [0.85, 0, 0.20], -0.82, "AN_Popo_43_explain", "sad", { secKey: "calm", gazeTarget: "ido" }),
      naoki: actorDef("naoki", [-0.05, 0, 0.35], [[0, 0.25], [1.2, -0.55], [3.2, -0.68]], "MESHY_Look_Around_Dumbfounded", "curious", {
        gazeTarget: [{ t: 0, v: [0.85, 0.72, 0.20] }, { t: 1.0, v: [-1.45, 0.58, -0.15] }, { t: 3.2, v: [-1.45, 0.58, -0.15] }],
      }),
      ido:   actorDef("ido",   [-1.45, 0, -0.15], 0.25, "AN_Popo_46_soften", "sad", { secKey: "curl", gazeTarget: "floor" }),
    },
  },
  {
    id: "S24", label: "S24 · Raja mengajak semua main.", dur: 3.0,
    speaker: "ireng", text: "Raja mengajak semua main.",
    camera: { pos: [[0, [-0.65, 1.08, 2.50]], [3.0, [-0.40, 1.04, 2.25]]], lookAt: [[0, [0.15, 0.78, 0.15]], [3.0, [0.22, 0.78, 0.15]]], fov: 30 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [-0.55, 0, 0.25], 0.78, "MESHY_Stand_and_Chat", "calm", { gazeTarget: "ireng" }),
      ireng: actorDef("ireng", [0.68,  0, 0.05], -0.78, "AN_Popo_43_explain", "calm", { secKey: "calm", gazeTarget: "naoki" }),
    },
  },

  // === BABAK 4: SEMUA JADI RAJA & PENUTUP (S25–S30) ===
  {
    id: "S25", label: "S25 · Semua jadi raja!", dur: 2.6,
    speaker: "naoki", text: "Semua jadi raja!",
    camera: { pos: [[0, [0.05, 1.06, 2.10]], [2.6, [0.0, 1.04, 1.78]]], lookAt: [[0, [0, 0.90, 0.35]], [2.6, [0, 0.92, 0.35]]], fov: 28 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0, 0, 0.35], 0.0, "AN_Mixamo_VictoryIdle2", "joyful", { gazeTarget: "camera" }),
    },
  },
  {
    id: "S26", label: "S26 · Raja Belang! Raja Pobo!", dur: 3.0,
    speaker: "naoki", text: "Raja Belang! Raja Pobo!",
    camera: { pos: [[0, [0.0, 1.22, 3.20]], [3.0, [0.25, 1.16, 2.90]]], lookAt: [[0, [0.0, 0.74, 0.15]], [3.0, [0.10, 0.74, 0.15]]], fov: 32 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      belang: actorDef("belang", [-1.15, 0, 0.05], 0.55, "AN_Popo_49_present", "proud", { secKey: "perky", gazeTarget: "naoki" }),
      naoki:  actorDef("naoki",  [0.0,   0, 0.35], [[0, -0.35], [1.5, 0.35], [3.0, 0.30]], "AN_Mixamo_PointingGesture", "joyful", { gazeTarget: "pobo" }),
      pobo:   actorDef("pobo",   [1.15,  0, 0.05], -0.55, "AN_Popo_49_present", "joyful", { secKey: "excited", gazeTarget: "naoki" }),
    },
  },
  // === S27: EMOTIONAL CLIMAX — Naoki places Crown on Ido (4.8s with 2-link Arm-IK & zero-jump Handoff!) ===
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
        [[0, [0.78, 0, 0.25]], [1.3, [0.32, 0, 0.22]], [4.8, [0.32, 0, 0.22]]],
        [[0, -1.25], [1.3, -1.42], [4.8, -1.42]],
        "MESHY_Stand_Wave_and_Sit_Down",
        "happy",
        {
          planted: false,
          gazeTarget: "ido",
          controls: [
            { t: 0.0, v: EXPR.happy },
            { t: 2.0, v: EXPR.joyful },
            { t: 4.8, v: EXPR.joyful },
          ],
          handReachCrown: { side: "L", start: 1.5, end: 2.85, gripOffset: [0.04, 0.01, 0.02] },
        }
      ),
      ido: actorDef(
        "ido",
        [-0.58, 0, 0.15],
        1.25,
        "AN_Popo_06_sway",
        "sad",
        {
          gazeTarget: "naoki",
          controls: [
            { t: 0.0, v: EXPR.sad },
            { t: 2.2, v: EXPR.curious },
            { t: 3.1, v: EXPR.shySmile },
            { t: 4.8, v: EXPR.joyful },
          ],
          secondary: [
            { t: 0.0, v: SEC.curl },
            { t: 2.4, v: SEC.calm },
            { t: 3.2, v: SEC.perky },
            { t: 4.8, v: SEC.excited },
          ],
        }
      ),
    },
  },
  {
    id: "S28", label: "S28 · Rameee!", dur: 3.2,
    speaker: "all", text: "Rameee!",
    camera: { pos: [[0, [0.0, 1.48, 4.45]], [3.2, [-0.25, 1.38, 4.05]]], lookAt: [[0, [0.0, 0.74, -0.15]], [3.2, [0.0, 0.74, -0.15]]], fov: 36 },
    propsState: { toyCity: 1, soupBowl: 1, soupBowlPos: [1.65, 0.02, -0.45] },
    actors: {
      naoki: actorDef("naoki", [0.0, 0, 0.45], 0.0, "AN_Mixamo_MacarenaDance", "joyful", { gazeTarget: "camera" }),
      ...bgCats(["naoki"], {
        ido:    { pos: [-0.85, 0, 0.35], yaw: 0.25, clip: "AN_Popo_49_present", expr: "joyful", secKey: "excited", gazeTarget: "camera" },
        popo:   { pos: [0.95,  0, 0.30], yaw: -0.25, clip: "AN_Popo_leap", expr: "joyful", secKey: "excited", gazeTarget: "camera" },
        pobi:   { clip: "AN_Popo_leap", expr: "joyful", secKey: "excited" },
        pontu:  { clip: "AN_Popo_leap", expr: "excited", secKey: "excited" },
      }),
    },
  },
  {
    id: "S29", label: "S29 · Hahaha! Jatuh!", dur: 2.8,
    speaker: "all", text: "Hahaha! Jatuh!",
    camera: { pos: [[0, [0.30, 1.16, 3.25]], [2.8, [-0.20, 0.96, 2.85]]], lookAt: [[0, [0.0, 0.62, 0.20]], [2.8, [0.0, 0.45, 0.25]]], fov: 33 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki:  actorDef("naoki",  [0.0, 0, 0.30], 0.15, "MESHY_Shot_and_Fall_Forward", "joyful", { gazeTarget: "camera", planted: false }),
      popo:   actorDef("popo",   [-1.15, 0, 0.05], 0.55, "AN_Popo_spin_brake", "joyful", { secKey: "cheeky", gazeTarget: "naoki" }),
      belang: actorDef("belang", [1.15,  0, 0.10], -0.52, "AN_Popo_back_to_side", "surprised", { secKey: "alert", gazeTarget: "naoki" }),
      cupi:   actorDef("cupi",   [0.65,  0, -0.55], -0.25, "AN_Popo_palms_respond", "joyful", { secKey: "perky", gazeTarget: "naoki" }),
    },
  },
  {
    id: "S30", label: "S30 · Foto dulu! (12-Cast Finale)", dur: 3.6,
    speaker: "naoki", text: "Foto dulu!",
    camera: { pos: [[0, [0.0, 1.42, 4.95]], [3.6, [0.0, 1.35, 4.45]]], lookAt: [[0, [0.0, 0.72, -0.10]], [3.6, [0.0, 0.74, -0.10]]], fov: 36 },
    propsState: { toyCity: 1, soupBowl: 0 },
    actors: {
      naoki: actorDef("naoki", [0.42, 0, 0.52], -0.06, "MESHY_Happy_Sway_Standing", "joyful", { gazeTarget: "camera" }),
      ...bgCats(["naoki"], {
        ido:     { pos: [-0.42, 0, 0.52], yaw: 0.06, clip: "AN_Popo_49_present", expr: "joyful", secKey: "excited", gazeTarget: "camera" },
        popo:    { pos: [-1.22, 0, 0.32], yaw: 0.18, clip: "AN_Popo_49_present", expr: "cheeky", secKey: "cheeky", gazeTarget: "camera" },
        cupi:    { pos: [1.22,  0, 0.32], yaw: -0.18, clip: "AN_Popo_palms_respond", expr: "joyful", secKey: "perky", gazeTarget: "camera" },
        bambang: { pos: [-2.05, 0, 0.05], yaw: 0.25, clip: "AN_Popo_06_sway", expr: "proud", secKey: "calm", gazeTarget: "camera" },
        belang:  { pos: [2.05,  0, 0.05], yaw: -0.25, clip: "AN_Popo_49_present", expr: "proud", secKey: "perky", gazeTarget: "camera" },
        bobol:   { pos: [2.55,  0, -0.58], yaw: -0.22, clip: "AN_Popo_sit", expr: "happy", secKey: "sleepy", gazeTarget: "camera" },
        ireng:   { pos: [-2.45, 0, -0.62], yaw: 0.22, clip: "AN_Popo_06_sway", expr: "calm", secKey: "calm", gazeTarget: "camera" },
        pobi:    { pos: [-1.45, 0, -0.78], yaw: 0.12, clip: "AN_Popo_leap", expr: "joyful", secKey: "excited", gazeTarget: "camera" },
        poncat:  { pos: [-0.48, 0, -0.92], yaw: 0.05, clip: "AN_Popo_49_present", expr: "excited", secKey: "excited", gazeTarget: "camera" },
        pobo:    { pos: [0.55,  0, -0.92], yaw: -0.05, clip: "AN_Popo_49_present", expr: "joyful", secKey: "excited", gazeTarget: "camera" },
        pontu:   { pos: [1.55,  0, -0.78], yaw: -0.12, clip: "AN_Popo_leap", expr: "joyful", secKey: "excited", gazeTarget: "camera" },
      }),
    },
  },
];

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
  title: "Imajinasi Naoki — Episode Produksi Penuh (12 Karakter · Naoki r005)",
  stage: "Stage 8 · Full Production Episode",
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
  uniqueDurations: [...new Set(cuts.map((c) => c.durationSec))].sort((a, b) => a - b),
  qaFrames,
}, null, 2));
