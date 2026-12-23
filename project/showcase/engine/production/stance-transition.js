/**
 * Pure, DOM-free HALO_QUADRUPED profile & smooth bipedal <-> quadruped stance transition engine (Gap #4).
 * Unlocks native 4-legged cat locomotion (AN_Popo_idle, AN_Popo_walk, AN_Popo_run, AN_Popo_sit, AN_Popo_jump)
 * on the 54-bone Halo showcase rig while preserving all 61 native r002 facial controls and providing
 * C2-smooth stance transitions with counter-pitched head gaze continuity.
 */

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const smootherstep = (x) => {
  const t = clamp(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export const HALO_QUADRUPED_CLIPS = Object.freeze([
  "AN_Popo_idle",
  "AN_Popo_walk",
  "AN_Popo_run",
  "AN_Popo_sit",
  "AN_Popo_jump",
]);

export const HALO_BIPED_CLIPS = Object.freeze([
  "AN_Popo_06_sway",
  "AN_Mixamo_Walk",
  "AN_Popo_run_chase",
  "AN_Popo_leap",
  "AN_Popo_chair",
  "AN_Popo_49_present",
]);

/**
 * Derives a canonical HALO_QUADRUPED runtime rig descriptor from an accepted r002 Halo biped profile.
 * Keeps all 61 native facial controls (eyes, brows, cheeks, mouth visemes, ears, paws) active on all-fours.
 */
export function buildQuadrupedProfile(bipedProfile) {
  if (!bipedProfile || bipedProfile.family !== "halo_cat") {
    throw new Error("buildQuadrupedProfile requires a halo_cat profile");
  }
  const controlNames = Object.keys(bipedProfile.controls ?? {});
  return {
    contractVersion: bipedProfile.contractVersion,
    rigFamily: "HALO_QUADRUPED",
    characterId: bipedProfile.characterId,
    revision: bipedProfile.revision,
    baseBipedProfile: `production/candidates/${bipedProfile.characterId}/${bipedProfile.revision}/profile.json`,
    asset: bipedProfile.asset,
    boneCount: bipedProfile.skins?.[0]?.jointCount ?? 54,
    facialControlCount: controlNames.length,
    quadrupedClips: [...HALO_QUADRUPED_CLIPS],
    bipedBridgeClips: [...HALO_BIPED_CLIPS],
    headCounterPitchRad: -0.34,
    defaultTransitionSec: 0.45,
  };
}

/**
 * Evaluates a C2-smooth bipedal <-> quadruped stance transition state at normalized progress u in [0..1].
 *
 * @param {object} params
 * @param {"bipedal"|"quadruped"} params.fromStance
 * @param {"bipedal"|"quadruped"} params.toStance
 * @param {number} params.progress - Normalized transition progress [0..1].
 * @param {string} [params.bipedalClip="AN_Popo_06_sway"]
 * @param {string} [params.quadrupedClip="AN_Popo_walk"]
 * @param {number} [params.bipedalTime=0]
 * @param {number} [params.quadrupedTime=0]
 * @param {number} [params.headCounterPitchRad=-0.34] - Keeps cat's face looking forward instead of down on all-fours.
 */
export function evaluateStanceTransition({
  fromStance = "bipedal",
  toStance = "quadruped",
  progress = 0,
  bipedalClip = "AN_Popo_06_sway",
  quadrupedClip = "AN_Popo_walk",
  bipedalTime = 0,
  quadrupedTime = 0,
  headCounterPitchRad = -0.34,
} = {}) {
  const u = smootherstep(progress);
  const quadWeight = fromStance === toStance
    ? (toStance === "quadruped" ? 1 : 0)
    : (toStance === "quadruped" ? u : 1 - u);

  // Mid-transition anticipation dip (gentle bell curve peaking at quadWeight = 0.5)
  const midArc = Math.sin(Math.PI * quadWeight);
  const hipDipMeters = -0.035 * midArc;
  const headCounterPitch = headCounterPitchRad * quadWeight;
  const stance = quadWeight <= 0.02 ? "bipedal" : (quadWeight >= 0.98 ? "quadruped" : "transition");

  return {
    stance,
    quadWeight: Number(quadWeight.toFixed(4)),
    clip: bipedalClip,
    time: bipedalTime,
    blendClip: quadrupedClip,
    blendTime: quadrupedTime,
    blendWeight: quadWeight,
    hipDipMeters: Number(hipDipMeters.toFixed(4)),
    headCounterPitch: Number(headCounterPitch.toFixed(4)),
    pawPlantWeight: Number(smootherstep((quadWeight - 0.55) / 0.45).toFixed(4)),
  };
}
