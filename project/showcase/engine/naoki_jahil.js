// Pure animation evaluator for `naoki-senyum-ke-jahil-3d.glb` ("Senyum ke Jahil Asli").
// The source GLB contains 7 step-swapped rigs with 0 bone channels and a slow 1.83s
// linear mouth crawl (1.00s..2.83s). This evaluator remaps clip timing for a snappy
// 0.50s tongue-out pop + seamless pull-back loop, and drives lively head, neck,
// spine, shoulder, arm, forearm, and hip acting across all 7 rigs.

function clamp01(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x;
}

function smootherstep(t) {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function rangeEase(t, a, b) {
  if (b <= a) return t >= b ? 1 : 0;
  return smootherstep((t - a) / (b - a));
}

function easeOutBack(t, overshoot = 1.8) {
  const x = clamp01(t) - 1;
  return 1 + (overshoot + 1) * x * x * x + overshoot * x * x;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Evaluate remapped GLB clip time and Mixamo bone Euler degree deltas for
 * Naoki's "Senyum ke Melet Jahil (3D)" performance at time `timeSec`.
 */
export function evaluateNaokiJahilPerformance(timeSec = 0, duration = 4.5) {
  const dur = Math.max(0.5, Number(duration) || 4.5);
  const tNorm = (((Number(timeSec) || 0) % dur) + dur) % dur;
  const t = (tNorm / dur) * 4.5;

  // 1. Time-warp the 4.5s mouth/rig-swap clip:
  //    - 0.00..0.90s: hold smile (0.00..0.95s in clip)
  //    - 0.90..1.40s: snappy 0.50s pop through Transisi_1..5 (1.00..2.84s in clip)
  //    - 1.40..3.55s: cheeky tongue-out hold (2.84..4.35s in clip)
  //    - 3.55..4.12s: smooth 0.57s pull-back through Transisi_5..1 back to smile (2.84..0.00s)
  //    - 4.12..4.50s: settle on smile (0.00s) for seamless looping
  let clipTime = 0;
  if (t < 0.90) {
    clipTime = lerp(0.0, 0.95, t / 0.90);
  } else if (t < 1.40) {
    const u = clamp01((t - 0.90) / (1.40 - 0.90));
    const fast = 1 - Math.pow(1 - u, 2.25);
    clipTime = lerp(1.0, 2.84, fast);
  } else if (t < 3.55) {
    clipTime = lerp(2.84, 4.35, (t - 1.40) / (3.55 - 1.40));
  } else if (t < 4.12) {
    const u = smootherstep((t - 3.55) / (4.12 - 3.55));
    clipTime = u < 0.82
      ? lerp(2.84, 1.0, u / 0.82)
      : lerp(0.95, 0.0, (u - 0.82) / 0.18);
  } else {
    clipTime = 0.0;
  }

  // 2. Envelope weights for Anticipation, Pop/Peak Melet, and Cheeky Tease Wiggle
  const anticIn = rangeEase(t, 0.30, 0.85);
  const anticOut = 1 - rangeEase(t, 0.86, 1.18);
  const antic = anticIn * anticOut;

  const popRaw = clamp01((t - 0.88) / 0.50);
  const popBack = t >= 0.88 && t < 3.55 ? easeOutBack(popRaw, 1.85) : 0;
  const pullBack = 1 - rangeEase(t, 3.50, 4.20);
  const cheeky = (t < 3.50 ? popBack : pullBack) * (t >= 0.88 ? 1 : 0);

  // Smooth bell inside peak tongue-out window (1.28..3.65s) for teasing head/body wiggle
  const teaseEnv = rangeEase(t, 1.28, 1.56) * (1 - rangeEase(t, 3.30, 3.65));
  const wigglePhase = (t - 1.28) * Math.PI * 2 * 1.55;
  const wiggle = teaseEnv * Math.sin(wigglePhase);
  const bob = teaseEnv * (0.5 - 0.5 * Math.cos(wigglePhase * 2));

  // Subtle idle breathing throughout the loop (periodic at 4.5s)
  const breath = Math.sin((t / 4.5) * Math.PI * 2);

  // 3. Hip bounce / weight shift (in Mixamo root-local meters)
  const hipDrop = -0.017 * antic + 0.016 * clamp01(cheeky) + 0.008 * bob + 0.002 * breath;
  const hipSway = 0.010 * wiggle - 0.007 * antic;
  const hipFwd = 0.012 * clamp01(cheeky) - 0.008 * antic;

  // 4. Bone Euler degree deltas (ZYX local order verified against GLB rest axes)
  const headPitch = 8.0 * antic - 10.5 * cheeky - 3.0 * bob - 0.8 * breath;
  const headRoll = 8.0 * antic - 21.0 * cheeky + 7.5 * wiggle;
  const headYaw = -7.5 * antic + 12.0 * cheeky + 6.0 * wiggle;

  const neckPitch = 3.5 * antic - 4.5 * clamp01(cheeky) - 1.5 * bob;
  const neckRoll = 3.0 * antic - 6.0 * clamp01(cheeky) + 2.5 * wiggle;

  const spinePitch = 5.5 * antic + 7.5 * clamp01(cheeky) + 2.0 * bob + 1.2 * breath;
  const spineRoll = -3.0 * antic + 5.5 * clamp01(cheeky) - 3.2 * wiggle;
  const spineYaw = 2.5 * antic - 4.5 * clamp01(cheeky) - 2.5 * wiggle;

  const armLift = clamp01(cheeky);
  const armPop = Math.max(0, cheeky);
  const armSway = 4.5 * wiggle;

  return {
    clipTime,
    hipsOffset: [hipSway, hipDrop, hipFwd],
    bones: {
      "mixamorig:Hips": [0, 3.5 * wiggle, -2.5 * wiggle],
      "mixamorig:Spine": [spinePitch * 0.45, spineYaw * 0.4, spineRoll * 0.45],
      "mixamorig:Spine1": [spinePitch * 0.25, spineYaw * 0.3, spineRoll * 0.25],
      "mixamorig:Spine2": [spinePitch * 0.55 + 0.9 * breath, spineYaw * 0.3, spineRoll * 0.5],
      "mixamorig:Neck": [neckPitch, 3.0 * wiggle, neckRoll],
      "mixamorig:Head": [headPitch, headYaw, headRoll],
      // Left arm (rest +16 X / +10 Z tucks arms down; -30 X / +40 Z + FA +72 Z raises hands playfully)
      "mixamorig:LeftShoulder": [0, 0, -4.5 * armLift - 2.0 * bob + 2.0 * antic],
      "mixamorig:LeftArm": [lerp(16, -24, armPop) + 5 * antic - armSway * 0.5, 0, lerp(10, 34, armPop)],
      "mixamorig:LeftForeArm": [0, 0, lerp(22, 62, armPop) - 5 * antic + armSway],
      "mixamorig:LeftHand": [0, 0, -10 * armLift],
      // Right arm (mirrored: -Z lifts outward/forward; raised slightly higher for cute asymmetry)
      "mixamorig:RightShoulder": [0, 0, 5.5 * armLift + 2.5 * bob - 2.0 * antic],
      "mixamorig:RightArm": [lerp(16, -32, armPop) + 5 * antic + armSway * 0.5, 0, lerp(-10, -42, armPop)],
      "mixamorig:RightForeArm": [0, 0, lerp(-22, -76, armPop) + 5 * antic + armSway],
      "mixamorig:RightHand": [0, 0, 12 * armLift],
    },
  };
}
