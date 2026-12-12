/**
 * Pure, DOM-free modular full-rig pose, activity, and facial-layer resolver
 * for multi-part illustrated character packs (`rigMode: "modular_full"`, e.g. Bambang v2).
 *
 * Keeps all sprite-selection logic deterministic and unit-testable in Node without Canvas/DOM.
 */
import { matTransform } from "./math.js";

/**
 * Default canonical layout of Bambang's `full-rig` modular body & separated facial layers,
 * expressed in normalized coordinates relative to the head/torso world boxes.
 */
export const DEFAULT_MODULAR_LAYOUT = Object.freeze({
  torso: {
    widthWorld: 1.46,
    heightWorld: 1.56,
    offsetX: 0.0,
    offsetZ: 0.0,
    sideWidthWorld: 1.40,
    sideHeightWorld: 1.52,
    collarWidthWorld: 1.08,
    collarHeightWorld: 0.56,
    collarOffsetX: 0.03,
    collarOffsetZ: 1.06,
  },
  head: {
    widthWorld: 2.02,
    heightWorld: 1.50,
    offsetX: 0.02,
    centerZFromTorso0: 1.78,
    // Normalized coordinates (0..1 left-to-right, 0..1 top-to-bottom of `head_base_blank`)
    ears: {
      upright: {
        left: { nx: 0.330, ny: 0.328, scale: 1.02, pivotNx: 0.50, pivotNy: 0.95, rotRad: 0.03 },
        right: { nx: 0.642, ny: 0.262, scale: 1.00, pivotNx: 0.48, pivotNy: 0.95, rotRad: 0.0 },
      },
      sad: {
        left: { nx: 0.17, ny: 0.29, scale: 0.94, pivotNx: 0.78, pivotNy: 0.55, rotRad: -0.06 },
        right: { nx: 0.78, ny: 0.29, scale: 0.92, pivotNx: 0.22, pivotNy: 0.55, rotRad: 0.06 },
      },
    },
    eyes: {
      nx: 0.615,
      ny: 0.445,
      scale: 1.13,
      // Individual eye ovals inside `eyes_normal` normalized to `eyes_normal` dimensions (0..1)
      nearOval: { u: 0.302, v: 0.500, ru: 0.258, rv: 0.438, tilt: -0.10, pupilRu: 0.072, pupilRv: 0.175, travelU: 0.115, travelV: 0.135 },
      farOval: { u: 0.790, v: 0.432, ru: 0.174, rv: 0.368, tilt: -0.10, pupilRu: 0.058, pupilRv: 0.148, travelU: 0.082, travelV: 0.112 },
      scleraTop: "#fdf4d5",
      scleraBot: "#f6e6ba",
      pupilColor: "#1b1613",
      lidColor: "#e6af80",
      lidLine: "#6d4833",
    },
    eyebrows: {
      nx: 0.595,
      ny: 0.235,
      scale: 1.08,
      liftWorld: 0.08,
    },
    nose: {
      nx: 0.822,
      ny: 0.585,
      scale: 1.04,
    },
    mouth: {
      nx: 0.728,
      ny: 0.768,
      scale: 1.02,
    },
    whiskersLeft: {
      nx: 0.315,
      ny: 0.680,
      scale: 0.92,
    },
    whiskersRight: {
      nx: 0.935,
      ny: 0.648,
      scale: 0.90,
    },
    blush: {
      nx: 0.625,
      ny: 0.640,
      scale: 1.02,
    },
    fx: {
      sparkles: { nx: 0.88, ny: 0.12, scale: 0.88 },
      teardrop: { nx: 0.46, ny: 0.62, scale: 0.72 },
      dizzy: { nx: 0.52, ny: -0.16, scale: 1.05 },
    },
  },
  tail: {
    widthWorld: 0.94,
    heightWorld: 1.42,
    pivotU: 0.84,
    pivotV: 0.84,
  },
});

/**
 * Resolves merged modular layout config from `charConfig.modularRig` + defaults.
 */
export function resolveModularLayout(charConfig) {
  const custom = charConfig?.modularRig || {};
  return {
    torso: { ...DEFAULT_MODULAR_LAYOUT.torso, ...(custom.torso || {}) },
    head: {
      ...DEFAULT_MODULAR_LAYOUT.head,
      ...(custom.head || {}),
      eyes: { ...DEFAULT_MODULAR_LAYOUT.head.eyes, ...(custom.head?.eyes || {}) },
      eyebrows: { ...DEFAULT_MODULAR_LAYOUT.head.eyebrows, ...(custom.head?.eyebrows || {}) },
      nose: { ...DEFAULT_MODULAR_LAYOUT.head.nose, ...(custom.head?.nose || {}) },
      mouth: { ...DEFAULT_MODULAR_LAYOUT.head.mouth, ...(custom.head?.mouth || {}) },
      ears: custom.head?.ears || DEFAULT_MODULAR_LAYOUT.head.ears,
    },
    tail: { ...DEFAULT_MODULAR_LAYOUT.tail, ...(custom.tail || {}) },
  };
}

/**
 * Pure helper: computes world-space head center, eye-line anchor, and scale metrics
 * so both the modular head drawer and bone-tracked accessories (`granny_glasses`) align exactly.
 */
export function getModularHeadMetrics(R, charConfig = null) {
  const layout = resolveModularLayout(charConfig);
  const headW = layout.head.widthWorld;
  const headH = layout.head.heightWorld;
  // Follow the same deformation as the top of the torso at the neck joint.
  const neckHeight = (layout.torso.offsetZ + layout.torso.heightWorld) / Math.max(0.1, R.th);
  const turnOffset = (R.turnHipLagX || 0) * 0.35 + (R.turnHeadLeadX || 0) * 0.65;
  const neckOffset = ((R.ffdSkew || 0) * neckHeight
    + (R.ffdBend || 0) * 4 * neckHeight * (1 - neckHeight)) * R.tw;
  const headCxLocal = layout.head.offsetX + turnOffset + neckOffset;
  const headCzLocal = R.torso_z0 + layout.head.centerZFromTorso0;

  const headCenter = matTransform(R.M_head, headCxLocal, headCzLocal);
  const eyeOffsetX = (layout.head.eyes.nx - 0.5) * headW;
  const eyeOffsetZ = (0.5 - layout.head.eyes.ny) * headH;
  const eyeCenter = matTransform(R.M_head, headCxLocal + eyeOffsetX, headCzLocal + eyeOffsetZ);

  return {
    headW,
    headH,
    headCxLocal,
    headCzLocal,
    headCenter,
    eyeCenter,
    headAngle: R.a_head || 0,
  };
}

/**
 * Infers the active high-level activity from evaluated rig envelopes, path motion,
 * and facial performance state (100% declarative, zero hardcoded scene IDs).
 */
export function detectModularActivity(R = {}, pathState = {}, faceState = null, exprKey = "torso_smile") {
  const env = R.activity || {};
  const mood = faceState?.enabled ? faceState.mood : null;

  if (exprKey === "torso_dizzy" || mood === "dizzy") return "dizzy";
  if ((env.jumpEnv || 0) > 0.25 || (R.shadowHeight || 0) > 0.26) return "jump";
  if ((env.sitEnv || 0) > 0.35) return "sit";
  if ((env.kneelEnv || 0) > 0.35) return "kneel";
  if ((env.writeEnv || 0) > 0.35) return "write";
  if ((env.deskHoldEnv || 0) > 0.35) return "desk_turn";
  if ((env.waveEnv || 0) > 0.35) return "wave";
  if ((env.reachEnv || 0) > 0.35) return "reach";

  const runAmt = env.runAmt || 0;
  const speed = Math.abs(pathState?.speed || 0);
  if (runAmt > 0.55 || speed > 360) return "run";
  if (runAmt > 0.12 || speed > 55) return "walk";
  return "idle";
}

/**
 * Selects exact modular body/limb/tail sprite keys for the detected activity.
 * Returns both sprite keys and rendering mode (`skinned` for continuous 3-bone FK bending,
 * or `pose` for specialized open-hand/waving/curled silhouettes).
 */
export function selectModularPoseSprites(
  activity,
  { exprKey = "torso_smile", faceState = null } = {},
) {
  const mood = faceState?.enabled ? faceState.mood : null;
  const isSad = exprKey === "torso_worried" || mood === "worried" || mood === "sad";

  let torsoKey = "torso_body";
  let drawSeparateCollar = false;
  let armNearKey = "arm_down_1";
  let armFarKey = "arm_down_2";
  let armNearMode = "skinned";
  let armFarMode = "skinned";
  let legNearKey = "leg_stand_1";
  let legFarKey = "leg_stand_2";
  let legNearMode = "skinned";
  let legFarMode = "skinned";
  let tailKey = isSad ? "tail_droop" : "tail_up_1";

  switch (activity) {
    case "run":
      torsoKey = "torso_side";
      drawSeparateCollar = true;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      legNearKey = "leg_stand_1";
      legFarKey = "leg_stand_2";
      tailKey = "tail_up_2";
      break;

    case "walk":
      torsoKey = "torso_side";
      drawSeparateCollar = true;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      legNearKey = "leg_stand_1";
      legFarKey = "leg_stand_2";
      tailKey = isSad ? "tail_droop" : "tail_up_1";
      break;

    case "jump":
      torsoKey = "torso_body";
      drawSeparateCollar = false;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      legNearKey = "leg_bent_jump";
      legFarKey = "leg_bent_jump";
      legNearMode = "skinned";
      legFarMode = "skinned";
      tailKey = "tail_up_2";
      break;

    case "wave":
      torsoKey = "torso_body";
      drawSeparateCollar = false;
      armNearKey = "arm_wave";
      armNearMode = "wave_pose";
      armFarKey = "arm_down_2";
      tailKey = "tail_up_2";
      break;

    case "write":
      torsoKey = "torso_side";
      drawSeparateCollar = true;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      tailKey = "tail_up_1";
      break;

    case "desk_turn":
      torsoKey = "torso_body";
      drawSeparateCollar = false;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      tailKey = "tail_up_1";
      break;

    case "reach":
      torsoKey = "torso_side";
      drawSeparateCollar = true;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      tailKey = "tail_up_1";
      break;

    case "sit":
      torsoKey = "torso_body";
      drawSeparateCollar = false;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      legNearKey = "leg_sit_curled";
      legFarKey = "leg_sit_curled";
      legNearMode = "pose";
      legFarMode = "pose";
      tailKey = "tail_fluffy_curl";
      break;

    case "kneel":
      torsoKey = "torso_side";
      drawSeparateCollar = true;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      legNearKey = "leg_crouch";
      legFarKey = "leg_crouch";
      tailKey = "tail_up_1";
      break;

    case "dizzy":
      torsoKey = "torso_body";
      drawSeparateCollar = false;
      armNearKey = "arm_wave";
      armNearMode = "wave_pose";
      armFarKey = "arm_down_2";
      tailKey = "tail_fluffy_curl";
      break;

    case "idle":
    default:
      torsoKey = "torso_body";
      drawSeparateCollar = false;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      legNearKey = "leg_stand_1";
      legFarKey = "leg_stand_2";
      tailKey = isSad ? "tail_droop" : "tail_up_1";
      break;
  }

  return {
    activity,
    torsoKey,
    drawSeparateCollar,
    armNearKey,
    armFarKey,
    armNearMode,
    armFarMode,
    legNearKey,
    legFarKey,
    legNearMode,
    legFarMode,
    tailKey,
  };
}

/**
 * Selects exact separated facial expression layers (`11_ekspresi_terpisah/`)
 * driven by `exprKey`, `faceState` (acting mood, gaze, autoBlink, speechOpen),
 * and `pathState.turn.blinkPhase`.
 */
export function selectModularFaceSprites({
  exprKey = "torso_smile",
  faceState = null,
  pathState = null,
  t = 0,
} = {}) {
  const turnBlink = pathState?.turn?.blinkPhase || null;
  const autoBlink = faceState?.autoBlink || null;
  const activeBlink = turnBlink || autoBlink;
  const mood = faceState?.enabled ? faceState.mood : null;

  const isFullBlink = activeBlink === "blink" || exprKey === "torso_blink";
  const isHalfBlink = !isFullBlink && (activeBlink === "halfblink" || exprKey === "torso_halfblink");
  const isDizzy = exprKey === "torso_dizzy" || mood === "dizzy";
  const isSad = exprKey === "torso_worried" || mood === "worried" || mood === "sad";
  const isSurprised = exprKey === "torso_surprised" || mood === "surprised";
  const isAngry = exprKey === "torso_angry" || mood === "angry";
  const isLaugh = exprKey === "torso_laugh" || mood === "laugh";
  const isEating = exprKey === "torso_eat" || mood === "eating";
  const isHappy = mood === "happy" || mood === "warm" || mood === "excited" || exprKey === "torso_grin_ee";
  const isTalking = faceState?.enabled && typeof faceState.speaking === "number"
    ? faceState.speaking > 0.01
    : exprKey === "torso_talk" || exprKey === "torso_talk_mid" ||
      Boolean(faceState?.enabled && (faceState.speechOpen || 0) > 0.14);

  // 1. Ears: sad/worried droop vs upright alert
  const earSet = isSad ? "sad" : "upright";
  const earLeftKey = isSad ? "ear_sad_left" : "ear_upright_left";
  const earRightKey = isSad ? "ear_sad_right" : "ear_upright_right";

  // 2. Eyes: real separated PNG + live pupil/lid support on `eyes_normal`
  let eyesKey = "eyes_normal";
  let useDynamicPupils = Boolean(faceState?.enabled);
  let useDynamicLids = Boolean(faceState?.enabled);
  let forcedUpperLid = 0;

  if (isDizzy) {
    eyesKey = "eyes_dizzy_mabok";
    useDynamicPupils = false;
    useDynamicLids = false;
  } else if (isFullBlink) {
    eyesKey = "eyes_sleep";
    useDynamicPupils = false;
    useDynamicLids = false;
  } else if (isLaugh) {
    eyesKey = "eyes_happy_laugh";
    useDynamicPupils = false;
    useDynamicLids = false;
  } else if (isEating) {
    eyesKey = "eyes_eating_squint";
    useDynamicPupils = false;
    useDynamicLids = false;
  } else if (isSad) {
    eyesKey = "eyes_sad_crying";
    useDynamicPupils = false;
    useDynamicLids = false;
  } else if (isSurprised) {
    eyesKey = "eyes_surprised";
    useDynamicPupils = false;
    useDynamicLids = false;
  } else if (isHalfBlink) {
    eyesKey = "eyes_normal";
    forcedUpperLid = 0.54;
  }

  // 3. Eyebrows: real separated PNG, dynamically lifted/tilted by `faceState.brows`
  let eyebrowsKey = "eyebrows_normal";
  if (isAngry) eyebrowsKey = "eyebrows_angry";
  else if (isSad || isDizzy) eyebrowsKey = "eyebrows_sad";
  else if (isLaugh || isHappy || isSurprised) eyebrowsKey = "eyebrows_happy";

  // 4. Mouth: real separated PNG with smooth syllable switching during speech
  let mouthKey = "mouth_smile";
  let mouthScaleY = 1.0;

  if (isDizzy) {
    mouthKey = "mouth_dizzy_wavy";
  } else if (isEating) {
    mouthKey = "mouth_eating_chew";
    mouthScaleY = 0.92 + 0.14 * Math.abs(Math.sin(t * 9.0));
  } else if (isSad) {
    mouthKey = "mouth_sad_frown";
  } else if (isSurprised) {
    mouthKey = "mouth_surprised_o";
  } else if (isLaugh) {
    mouthKey = "mouth_laugh_wide";
  } else if (isTalking) {
    const open =
      faceState?.enabled
        ? (faceState.speechOpen || 0)
        : 0.5 * Math.abs(Math.sin(t * 10.5)) + 0.5 * Math.abs(Math.sin(t * 16.2 + 0.8));
    if (open > 0.70) {
      mouthKey = "mouth_laugh_wide";
      mouthScaleY = 0.78 + 0.22 * open;
    } else if (open > 0.26) {
      mouthKey = "mouth_happy_open";
      mouthScaleY = 0.80 + 0.28 * open;
    } else {
      mouthKey = "mouth_smile";
      mouthScaleY = 0.95;
    }
  } else if (exprKey === "torso_calm" && !isHappy) {
    mouthKey = "mouth_smile";
    mouthScaleY = 0.76;
  } else {
    mouthKey = "mouth_smile";
    mouthScaleY = 1.0;
  }

  // 5. Blush & Expression FX
  let blushAlpha = 0;
  if (isLaugh) blushAlpha = 0.62;
  else if (isHappy && !isSad && !isAngry) blushAlpha = 0.30;

  let fxKey = null;
  if (isDizzy) fxKey = "fx_dizzy_stars";
  else if (isLaugh) fxKey = "fx_sparkles";
  else if (isSad) fxKey = "fx_teardrop";

  return {
    headBaseKey: "head_base_blank",
    earSet,
    earLeftKey,
    earRightKey,
    eyesKey,
    useDynamicPupils,
    useDynamicLids,
    forcedUpperLid,
    eyebrowsKey,
    noseKey: "nose",
    mouthKey,
    mouthScaleY,
    whiskersLeftKey: "whiskers_left",
    whiskersRightKey: "whiskers_right",
    blushKey: "blush_pair",
    blushAlpha,
    fxKey,
  };
}
/** Select an illustrated complete head for packs with baked facial features. */
export function selectModularHeadSprite(face) {
  if (face.eyesKey === "eyes_sleep") return "head_blink";
  if (face.earSet === "sad") return "head_sad";
  if (face.eyebrowsKey === "eyebrows_angry") return "head_angry";
  if (face.eyesKey === "eyes_surprised") return "head_surprised";
  if (face.eyesKey === "eyes_happy_laugh") return "head_laugh";
  return "head_smile";
}
