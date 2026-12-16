import { DEG, clamp01, matTransform, mix, plateauC2, sampleSmoothTrack } from "./math.js";
import { getModularHeadMetrics, resolveModularLayout } from "./modular_rig.js";

function chestPoint(matrix, point) {
  const determinant = matrix.a * matrix.d - matrix.b * matrix.c;
  const x = point[0] - matrix.tx;
  const z = point[1] - matrix.ty;
  return [
    (matrix.d * x - matrix.c * z) / determinant,
    (-matrix.b * x + matrix.a * z) / determinant,
  ];
}

function hash01(n) {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function bell(t, a, b) {
  if (t <= a || t >= b) return 0;
  return Math.sin(Math.PI * (t - a) / (b - a));
}

/** Deterministic per-actor phase seed (override with `choreography.handLifeSeed`). */
function diningSeed(choreography) {
  if (Number.isFinite(choreography.handLifeSeed)) return choreography.handLifeSeed;
  const first = choreography.eats[0];
  const grip = choreography.gripTrack?.[0];
  return hash01(first[0] * 7.31 + first[3] * 3.17 + (grip?.x ?? 0) * 13.7 + (grip?.z ?? 0) * 5.3);
}

/**
 * Pure, DOM-free dining state: bite envelope, varied chewing, and the living
 * hand offsets that keep a held snack from freezing between bites.
 *
 * - Chewing varies chomp size and tempo (big first chomps, smaller later ones).
 * - `handLife` (0..1, default 1) adds idle drift + wrist roll while not biting,
 *   a small anticipation dip before each bite and a damped settle after it.
 * - `warm_laugh` triggers (from `acting.triggers`) bounce the held food.
 */
export function evaluateDiningState(t, choreography, { triggers = [] } = {}) {
  const windows = choreography?.eats;
  if (!windows?.length) return null;
  const seed = diningSeed(choreography);
  const rate = choreography.chewRate ?? 13;

  let eatEnv = 0;
  let biteCount = 0;
  let chew = 0;
  let anticipation = 0;
  let settle = 0;
  for (const window of windows) {
    const [start, raised, lower, end] = window;
    eatEnv = Math.max(eatEnv, plateauC2(start, raised, lower, end, t));
    if (t >= lower) biteCount++;

    const chewEnd = end + (choreography.chewTail ?? 0);
    const chewing = plateauC2(raised, raised + 0.12, Math.max(raised + 0.12, chewEnd - 0.22), chewEnd, t);
    if (chewing > 0) {
      const dt = t - raised;
      const phase = rate * dt + 0.9 * Math.sin(dt * 2.3 + seed * 6.28);
      const chomp = 0.5 - 0.5 * Math.cos(phase);
      const strength = 0.62 + 0.38 * Math.exp(-1.4 * Math.max(0, dt - 0.3));
      const vary = 0.78 + 0.22 * hash01(Math.floor(phase / (2 * Math.PI)) + seed * 31);
      chew = Math.max(chew, chewing * chomp * strength * vary);
    }

    anticipation = Math.max(anticipation, bell(t, start - 0.22, start + 0.10));
    const after = t - end;
    if (after > 0 && after < 0.6) settle += Math.exp(-7 * after) * Math.sin(13 * after);
  }

  let laugh = 0;
  for (const trig of triggers ?? []) {
    if (trig?.type !== "warm_laugh") continue;
    const t0 = trig.t ?? 0;
    const amp = trig.amp ?? 1;
    laugh += amp * (bell(t, t0, t0 + 0.20) + 0.85 * bell(t, t0 + 0.22, t0 + 0.42) + 0.65 * bell(t, t0 + 0.44, t0 + 0.70));
  }

  const life = choreography.handLife ?? 1;
  const idle = life * (1 - clamp01(eatEnv));
  const p = seed * 6.283;
  const dx = idle * (0.022 * Math.sin(2 * Math.PI * 0.37 * t + p) + 0.010 * Math.sin(2 * Math.PI * 0.93 * t + 2.1 + p * 4));
  const dz = idle * (0.026 * Math.sin(2 * Math.PI * 0.29 * t + 1.3 + p * 5) + 0.012 * Math.sin(2 * Math.PI * 1.21 * t + p * 9))
    + life * (-0.07 * anticipation + 0.05 * settle + 0.05 * laugh);
  const rollDeg = idle * (5.5 * Math.sin(2 * Math.PI * 0.41 * t + p * 7) + 2.5 * Math.sin(2 * Math.PI * 1.07 * t + 0.7 + p * 3))
    + life * (-8 * anticipation + 6 * settle + 7 * laugh);

  return {
    eatEnv: clamp01(eatEnv),
    chew: clamp01(chew),
    biteCount,
    anticipation,
    settle,
    laugh,
    handOffset: [dx, dz],
    rollDeg,
  };
}

/**
 * Head & chest participate in eating before FK is built: the head meets the
 * food on each bite and bobs softly with every chomp.
 */
export function applyDiningPosture(t, choreography, angles, options = {}) {
  const state = evaluateDiningState(t, choreography, options);
  if (!state) return null;
  const life = choreography.handLife ?? 1;
  angles.head_deg += life * (6.0 * state.eatEnv + 1.6 * state.chew - 2.5 * state.anticipation);
  angles.chest_deg += life * (2.5 * state.eatEnv + 0.6 * state.chew);
  return state;
}

/**
 * Declarative near-hand dining motion. `eats` contains C2 envelope windows in
 * seconds. Optional `eatingRestOffset` is relative to the shoulder in chest
 * space; `eatingMouthOffset` offsets the grip below the illustrated mouth.
 * Solves the full upper-arm + forearm/paw chain without stretching the sprites.
 */
export function applyDiningInteraction(t, choreography, R, charConfig, angles, options = {}) {
  const state = evaluateDiningState(t, choreography, options);
  if (!state) return null;
  const { eatEnv, chew, biteCount } = state;

  const layout = resolveModularLayout(charConfig);
  const head = getModularHeadMetrics(R, charConfig);
  const mouthPoint = matTransform(R.M_head,
    head.headCxLocal + (layout.head.mouth.nx - 0.5) * head.headW,
    head.headCzLocal + (0.5 - layout.head.mouth.ny) * head.headH);
  const mouth = chestPoint(R.M_chest, mouthPoint);
  const shoulder = chestPoint(R.M_chest,
    matTransform(R.M_an_u, R.sh_near_x, R.sh_near_z));
  let [restX, restZ] = choreography.eatingRestOffset ?? [0.18, -0.38];
  let wrist = 0;
  const grip = choreography.gripTrack;
  if (grip?.length >= 2) {
    const next = grip.findIndex(key => key.t > t);
    const index = next < 0 ? grip.length - 2 : Math.max(0, next - 1);
    restX = sampleSmoothTrack(grip, index, "x", t, restX);
    restZ = sampleSmoothTrack(grip, index, "z", t, restZ);
    wrist = sampleSmoothTrack(grip, index, "roll", t) * DEG;
  }
  restX += state.handOffset[0];
  restZ += state.handOffset[1];
  wrist += state.rollDeg * DEG;
  const mouthOffset = choreography.eatingMouthOffset ?? [-0.14, -0.12];
  const target = [
    mix(shoulder[0] + restX, mouth[0] + mouthOffset[0], eatEnv),
    mix(shoulder[1] + restZ, mouth[1] + mouthOffset[1], eatEnv),
  ];

  const dx = target[0] - shoulder[0];
  const dz = target[1] - shoulder[1];
  const upperLength = 0.5 * R.arm_len;
  // Solve to the grip after the wrist turns, so the prop still reaches the mouth.
  const pawLength = 0.22 * R.arm_len - 0.14;
  const lowerX = 0.28 * R.arm_len + pawLength * Math.cos(wrist);
  const lowerZ = pawLength * Math.sin(wrist);
  const lowerLength = Math.max(0.02, Math.hypot(lowerX, lowerZ));
  const distance = Math.max(Math.abs(upperLength - lowerLength) + 0.0001,
    Math.min(upperLength + lowerLength - 0.0001, Math.hypot(dx, dz)));
  const cosine = (distance * distance - upperLength * upperLength - lowerLength * lowerLength)
    / (2 * upperLength * lowerLength);
  const elbow = -Math.acos(Math.max(-1, Math.min(1, cosine)));
  // A fixed elbow branch and unwrapped shoulder angle keep the plate-to-mouth
  // arc continuous even as the hand passes above shoulder height.
  const upper = Math.atan2(-dz, dx)
    - Math.atan2(lowerLength * Math.sin(elbow), upperLength + lowerLength * Math.cos(elbow))
    - Math.PI;
  angles.an_u = upper / DEG;
  angles.an_f = (elbow - Math.atan2(lowerZ, lowerX)) / DEG;
  angles.an_h = wrist / DEG;
  angles.activity = { ...angles.activity, eatEnv };

  return {
    eatEnv,
    chew,
    wrist,
    biteCount,
    mouthPoint,
    handTarget: matTransform(R.M_chest, ...target),
  };
}
