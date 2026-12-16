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

export function buildSmoothArmStrip({
  shX,
  shZ,
  armLen,
  halfThick,
  isNear,
  M0,
  M1,
  M2,
  sx,
  sz,
  slices = 28,
}) {
  const safeArmLen = Math.max(0.25, armLen || 0.9);
  const xStart = isNear ? shX + 0.14 : shX - 0.14;
  const xEnd = isNear ? xStart - safeArmLen : xStart + safeArmLen;
  const xElbow = isNear ? shX - 0.50 * safeArmLen : shX + 0.50 * safeArmLen;
  const xWrist = isNear ? shX - 0.78 * safeArmLen : shX + 0.78 * safeArmLen;

  const pSh = matTransform(M0, xStart, shZ);
  const pEl = matTransform(M0, xElbow, shZ);
  const pWr = matTransform(M1, xWrist, shZ);
  const pTip = matTransform(M2, xEnd, shZ);

  const vElbow = Math.min(0.85, Math.max(0.15, Math.abs(xElbow - xStart) / safeArmLen));
  const vWrist = Math.min(0.96, Math.max(vElbow + 0.05, Math.abs(xWrist - xStart) / safeArmLen));

  const lerpPt = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

  let centers = [];
  for (let i = 0; i <= slices; i++) {
    const v = i / slices;
    if (v <= vElbow) {
      centers.push(lerpPt(pSh, pEl, v / vElbow));
    } else if (v <= vWrist) {
      centers.push(lerpPt(pEl, pWr, (v - vElbow) / (vWrist - vElbow)));
    } else {
      centers.push(lerpPt(pWr, pTip, (v - vWrist) / (1 - vWrist)));
    }
  }

  const wristIdx = Math.min(slices - 1, Math.max(1, Math.round(vWrist * slices)));
  for (let pass = 0; pass < 4; pass++) {
    const next = centers.map((pt) => [pt[0], pt[1]]);
    for (let i = 1; i < slices; i++) {
      next[i][0] = 0.25 * centers[i - 1][0] + 0.5 * centers[i][0] + 0.25 * centers[i + 1][0];
      next[i][1] = 0.25 * centers[i - 1][1] + 0.5 * centers[i][1] + 0.25 * centers[i + 1][1];
    }
    // Keep wrist aligned with held-prop anchor without creating a sharp elbow kink.
    next[wristIdx][0] += (pWr[0] - next[wristIdx][0]) * 0.18;
    next[wristIdx][1] += (pWr[1] - next[wristIdx][1]) * 0.18;
    centers = next;
  }

  let tangents = centers.map((_, i) => {
    const before = centers[Math.max(0, i - 2)];
    const after = centers[Math.min(slices, i + 2)];
    const dx = after[0] - before[0];
    const dz = after[1] - before[1];
    const len = Math.max(1e-6, Math.hypot(dx, dz));
    return [dx / len, dz / len];
  });
  for (let pass = 0; pass < 2; pass++) {
    const next = tangents.map((t) => [t[0], t[1]]);
    for (let i = 1; i < slices; i++) {
      const tx = 0.25 * tangents[i - 1][0] + 0.5 * tangents[i][0] + 0.25 * tangents[i + 1][0];
      const tz = 0.25 * tangents[i - 1][1] + 0.5 * tangents[i][1] + 0.25 * tangents[i + 1][1];
      const len = Math.max(1e-6, Math.hypot(tx, tz));
      next[i] = [tx / len, tz / len];
    }
    tangents = next;
  }

  const halfW = halfThick * (0.5 * (sx + sz));
  const normals = tangents.map(([tx, tz]) => [-tz, tx]);
  const left = centers.map(([cx, cz], i) => [cx - normals[i][0] * halfW, cz - normals[i][1] * halfW]);
  const right = centers.map(([cx, cz], i) => [cx + normals[i][0] * halfW, cz + normals[i][1] * halfW]);

  // Anti-pinch guard: relax interior rail points where tight bends cause reversal.
  const relaxRail = (rail, sideSign) => {
    for (let iter = 0; iter < 24; iter++) {
      let hasPinch = false;
      const next = rail.map((p) => [p[0], p[1]]);
      for (let i = 1; i < slices; i++) {
        const dcx0 = centers[i][0] - centers[i - 1][0];
        const dcz0 = centers[i][1] - centers[i - 1][1];
        const dcx1 = centers[i + 1][0] - centers[i][0];
        const dcz1 = centers[i + 1][1] - centers[i][1];
        const drx0 = rail[i][0] - rail[i - 1][0];
        const drz0 = rail[i][1] - rail[i - 1][1];
        const drx1 = rail[i + 1][0] - rail[i][0];
        const drz1 = rail[i + 1][1] - rail[i][1];
        if (drx0 * dcx0 + drz0 * dcz0 < 0 || drx1 * dcx1 + drz1 * dcz1 < 0) {
          hasPinch = true;
          let sxPt = 0.5 * (rail[i - 1][0] + rail[i + 1][0]);
          let szPt = 0.5 * (rail[i - 1][1] + rail[i + 1][1]);
          const nx = normals[i][0];
          const nz = normals[i][1];
          const sideDist = (sxPt - centers[i][0]) * nx + (szPt - centers[i][1]) * nz;
          const minSide = halfW * 0.12;
          if (sideSign > 0 && sideDist < minSide) {
            sxPt += (minSide - sideDist) * nx;
            szPt += (minSide - sideDist) * nz;
          } else if (sideSign < 0 && sideDist > -minSide) {
            sxPt += (-minSide - sideDist) * nx;
            szPt += (-minSide - sideDist) * nz;
          }
          next[i] = [sxPt, szPt];
        }
      }
      for (let i = 1; i < slices; i++) {
        rail[i][0] = next[i][0];
        rail[i][1] = next[i][1];
      }
      if (!hasPinch) break;
    }
  };

  relaxRail(left, -1);
  relaxRail(right, 1);
  return { centers, left, right };
}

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

  if (R.manualPose) return "idle";
  if (exprKey === "torso_dizzy" || mood === "dizzy") return "dizzy";
  if ((env.loungeEnv || 0) > 0.35 && Math.abs(R.hip_deg || 0) > 25) return "lounge_recline";
  if (Math.abs(R.hip_deg || 0) > 35 && (env.loungeEnv || 0) <= 0.35) return "acrobatic";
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

    case "lounge_recline":
      torsoKey = "torso_body";
      drawSeparateCollar = false;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      legNearKey = "leg_stand_1";
      legFarKey = "leg_stand_2";
      legNearMode = "skinned";
      legFarMode = "skinned";
      tailKey = "tail_fluffy_curl";
      break;

    case "acrobatic":
      torsoKey = "torso_body";
      drawSeparateCollar = false;
      armNearKey = "arm_down_1";
      armFarKey = "arm_down_2";
      legNearKey = "leg_stand_1";
      legFarKey = "leg_stand_2";
      legNearMode = "skinned";
      legFarMode = "skinned";
      tailKey = "tail_up_2";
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
  dining = null,
} = {}) {
  const turnBlink = pathState?.turn?.blinkPhase || null;
  const autoBlink = faceState?.autoBlink || null;
  const activeBlink = turnBlink || autoBlink;
  const mood = faceState?.enabled ? faceState.mood : null;

  const isFullBlink = activeBlink === "blink" || exprKey === "torso_blink";
  const isHalfBlink = !isFullBlink && (activeBlink === "halfblink" || exprKey === "torso_halfblink");
  const isDizzy = exprKey === "torso_dizzy" || mood === "dizzy";
  const isCrying =
    exprKey === "torso_sad" ||
    exprKey === "torso_crying" ||
    mood === "sad" ||
    mood === "crying";
  const isWorried = !isCrying && (exprKey === "torso_worried" || mood === "worried");
  const isSurprised = exprKey === "torso_surprised" || mood === "surprised";
  const isAngry = exprKey === "torso_angry" || mood === "angry";
  const isLaugh = exprKey === "torso_laugh" || mood === "laugh";
  const isEating = exprKey === "torso_eat" || mood === "eating";
  const isHappy = mood === "happy" || mood === "warm" || mood === "excited" || exprKey === "torso_grin_ee";
  const isTalking = faceState?.enabled && typeof faceState.speaking === "number"
    ? faceState.speaking > 0.01
    : exprKey === "torso_talk" || exprKey === "torso_talk_mid" ||
      Boolean(faceState?.enabled && (faceState.speechOpen || 0) > 0.14);

  // 1. Ears: sad/crying droop vs upright alert (worried keeps ears upright)
  const earSet = isCrying ? "sad" : "upright";
  const earLeftKey = isCrying ? "ear_sad_left" : "ear_upright_left";
  const earRightKey = isCrying ? "ear_sad_right" : "ear_upright_right";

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
  } else if (isCrying) {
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
  else if (isCrying || isWorried || isDizzy) eyebrowsKey = "eyebrows_sad";
  else if (isLaugh || isHappy || isSurprised) eyebrowsKey = "eyebrows_happy";

  // 4. Mouth: real separated PNG with smooth mood-aware syllable switching during speech
  const isSeriousTalk = isWorried || isAngry || mood === "focused" || mood === "skeptical";
  let mouthKey = "mouth_smile";
  let mouthScaleY = 1.0;

  if (isDizzy) {
    mouthKey = "mouth_dizzy_wavy";
  } else if (isEating) {
    mouthKey = "mouth_eating_chew";
    mouthScaleY = 0.92 + 0.14 * Math.abs(Math.sin(t * 9.0));
  } else if (isCrying) {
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
    if (isSeriousTalk) {
      if (open > 0.45) {
        mouthKey = "mouth_surprised_o";
        mouthScaleY = 0.68 + 0.26 * open;
      } else {
        mouthKey = "mouth_sad_frown";
        mouthScaleY = 0.85;
      }
    } else if (open > 0.70) {
      mouthKey = "mouth_laugh_wide";
      mouthScaleY = 0.78 + 0.22 * open;
    } else if (open > 0.26) {
      mouthKey = "mouth_happy_open";
      mouthScaleY = 0.80 + 0.28 * open;
    } else {
      mouthKey = "mouth_smile";
      mouthScaleY = 0.95;
    }
  } else if (isWorried) {
    mouthKey = "mouth_smile";
    mouthScaleY = 0.78;
  } else if (exprKey === "torso_calm" && !isHappy) {
    mouthKey = "mouth_smile";
    mouthScaleY = 0.76;
  } else {
    mouthKey = "mouth_smile";
    mouthScaleY = 1.0;
  }

  // Dialogue owns the jaw during speech. Bites and chuckles have their own timing.
  let jawOpen = 1;
  if (dining) {
    const chuckle = isLaugh ? 0.35 + 0.65 * Math.abs(Math.sin(t * 12 + dining.wrist)) : 0;
    jawOpen = isTalking ? (faceState?.speechOpen ?? 0) : Math.max(dining.chew, chuckle);
    if (!isTalking && !isSurprised && !isDizzy && !isCrying && (isEating || dining.chew > 0.06 || isLaugh)) {
      mouthKey = isLaugh ? "mouth_laugh_wide" : "mouth_eating_chew";
      mouthScaleY = 0.46 + 0.54 * jawOpen;
      if (jawOpen < 0.20) mouthKey = "mouth_smile";
    }
  }

  // 5. Blush & Expression FX
  let blushAlpha = 0;
  if (isLaugh) blushAlpha = 0.62;
  else if (isHappy && !isCrying && !isWorried && !isAngry) blushAlpha = 0.30;

  let fxKey = null;
  if (isDizzy) fxKey = "fx_dizzy_stars";
  else if (isLaugh) fxKey = "fx_sparkles";
  else if (isCrying) fxKey = "fx_teardrop";

  return {
    headBaseKey: "head_base_blank",
    isSad: isCrying,
    isWorried,
    isTalking,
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
    jawOpen,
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
  if (face.isSad || face.earSet === "sad") return "head_sad";
  if (face.eyebrowsKey === "eyebrows_angry") return "head_angry";
  if (face.eyesKey === "eyes_surprised") return "head_surprised";
  if (
    face.eyesKey === "eyes_happy_laugh" ||
    (face.isTalking && (face.mouthKey === "mouth_laugh_wide" || face.mouthKey === "mouth_happy_open"))
  ) {
    return "head_laugh";
  }
  return "head_smile";
}

/**
 * Resolves composite head draw dimensions & dynamic-eye blink overrides so:
 *  1) `dynamicComposite` packs blink smoothly inside `head_smile`'s eye ovals
 *     instead of swapping to flattened-ear/wider `head_blink` artwork.
 *  2) Alternate composite sprites (`head_sad`, `head_angry`, etc.) keep their
 *     true native pixel aspect ratio anchored at the chin/neck (never gepeng!).
 */
export function resolveCompositeHeadRenderPlan({
  headKey = "head_smile",
  isDynamic = false,
  forcedUpperLid = 0,
  imgWidth = 1,
  imgHeight = 1,
  smileWidth = 1,
  smileHeight = 1,
  headDw = 100,
  headDh = 100,
}) {
  const effectiveHeadKey = isDynamic && headKey === "head_blink" ? "head_smile" : headKey;
  const drawDynamic = Boolean(isDynamic && effectiveHeadKey === "head_smile");
  const effectiveForcedUpperLid =
    isDynamic && headKey === "head_blink" ? 1.0 : forcedUpperLid;

  const refW = smileWidth || imgWidth || 1;
  const refH = smileHeight || imgHeight || 1;
  const iw = imgWidth || refW;
  const ih = imgHeight || refH;
  const drawW = effectiveHeadKey === "head_smile" ? headDw : (headDh / refH) * iw;
  const drawH = effectiveHeadKey === "head_smile" ? headDh : (headDh / refH) * ih;
  const drawX = -drawW * 0.5;
  const drawY = headDh * 0.5 - drawH;

  return {
    effectiveHeadKey,
    drawDynamic,
    effectiveForcedUpperLid,
    drawW,
    drawH,
    drawX,
    drawY,
  };
}
