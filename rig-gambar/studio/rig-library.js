import { normalizeRigPose } from "../engine/rig_pose.js";

export const CHARACTERS = [
  ["popo", "Popo"], ["poncat", "Poncat"], ["naoki", "Naoki"], ["bambang", "Bambang"],
  ["belang", "Belang"], ["bobol", "Bobol"], ["cupi", "Cupi"], ["ido", "Ido"],
  ["ireng", "Ireng"], ["pontu", "Pontu"],
].map(([id, name]) => ({ id, name, path: `shared/characters/${id}/character-full.json` }));

export const WIDTH = 1200;
export const HEIGHT = 720;
export const FPS = 30;
export const FLOOR = 568;

const tucked = { hip_z: -0.24, spine_deg: 10, chest_deg: 8, head_deg: -12,
  ln_t: -44, ln_s: 86, ln_f: -42, lf_t: -32, lf_s: 73, lf_f: -41,
  an_u: -60, an_f: 32, af_u: 65, af_f: -26, t1_deg: 15 };
const sleep = { hip_deg: 80, hip_x: -0.65, hip_z: 0.34, spine_deg: 8, chest_deg: 5, head_deg: -5,
  an_u: -109, an_f: 63, an_h: -10, af_u: 60, af_f: -66, af_h: 14,
  ln_t: -36, ln_s: 94, ln_f: -22, lf_t: -26, lf_s: 80, lf_f: -14,
  t1_deg: -92, t2_deg: -12 };
const wave = { an_u: 28, an_f: 46, an_h: -12, spine_deg: -8, head_deg: 14, t1_deg: 12 };
const walkA = { hip_z: 0.07, spine_deg: 8, head_deg: -8,
  an_u: -42, an_f: -18, af_u: 109, af_f: -17,
  ln_t: -34, ln_s: 18, ln_f: 6, lf_t: 34, lf_s: -9, lf_f: -17, t1_deg: 17 };
const walkB = { hip_z: 0.07, spine_deg: 8, head_deg: -8,
  an_u: -109, an_f: 17, af_u: 42, af_f: 18,
  ln_t: 34, ln_s: -9, ln_f: -17, lf_t: -34, lf_s: 18, lf_f: 6, t1_deg: -15 };

function key(frame, pose = {}, expression = "torso_smile") {
  return { frame, pose: normalizeRigPose(pose), expression };
}

export const POSES = [
  { id: "stand", name: "Berdiri", keys: [key(0)] },
  { id: "sleep", name: "Tidur", keys: [key(0, sleep, "torso_blink")] },
  { id: "sit", name: "Duduk", keys: [key(0, { ...tucked, hip_z: -0.40, head_deg: 9 })] },
  { id: "wave", name: "Melambai", keys: [key(0, wave)] },
  { id: "reach", name: "Meraih", keys: [key(0, {
    hip_x: 0.13, spine_deg: 12, chest_deg: 6, head_deg: -10,
    af_u: 9, af_f: -18, af_h: 6, an_u: -34, an_f: -27, t1_deg: -10,
  })] },
  { id: "crouch", name: "Jongkok", keys: [key(0, tucked)] },
];

export const MOTIONS = [
  { id: "sleep-breath", name: "Napas saat tidur", duration: 90, keys: [] },
  { id: "walk", name: "Siklus jalan", duration: 36, keys: [
    key(0, walkA), key(9, { ...walkA, hip_z: 0.03, ln_t: -4, lf_t: 8, lf_s: 35 }),
    key(18, walkB), key(27, { ...walkB, hip_z: 0.03, lf_t: -4, ln_t: 8, ln_s: 35 }),
    key(36, walkA),
  ] },
  { id: "hello", name: "Lambaian", duration: 64, keys: [
    key(0), key(13, wave), key(22, { ...wave, an_h: 26 }),
    key(31, { ...wave, an_h: -26 }), key(40, { ...wave, an_h: 26 }),
    key(49, wave), key(64),
  ] },
  { id: "jump", name: "Lompat", duration: 44, keys: [
    key(0), key(10, tucked), key(21, {
      hip_z: 0.85, an_u: 18, af_u: -18, ln_t: -22, ln_s: 28, lf_t: 21, lf_s: -24, t1_deg: 16,
    }), key(32, tucked), key(44),
  ] },
  { id: "get-up", name: "Tidur → bangun", duration: 78, keys: [
    key(0, sleep, "torso_blink"), key(22, { ...sleep, head_deg: 6 }, "torso_blink"),
    key(39, { ...tucked, hip_deg: 32, hip_x: -0.33 }),
    key(56, tucked), key(78),
  ] },
];

export function presetForCharacter(preset, charConfig) {
  const artwork = charConfig?.sleepArtwork;
  if (!artwork) return preset;
  const asleep = (frame, breath = 0) =>
    key(frame, { ...artwork.pose, sleep_art: 1, sleep_breath: breath }, "torso_blink");
  if (preset.id === "sleep") return { ...preset, keys: [asleep(0)] };
  if (preset.id === "sleep-breath") {
    return { ...preset, keys: [asleep(0), asleep(40, artwork.breathingRegion?.amplitude ?? 0.10), asleep(preset.duration)] };
  }
  return preset;
}
