import { DEG, clamp01, matTransform, mix, plateauC2 } from "./math.js";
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

/**
 * Declarative near-hand dining motion. `eats` contains C2 envelope windows in
 * seconds. Optional `eatingRestOffset` is relative to the shoulder in chest
 * space; `eatingMouthOffset` offsets the grip below the illustrated mouth.
 * Solves the full upper-arm + forearm/paw chain without stretching the sprites.
 */
export function applyDiningInteraction(t, choreography, R, charConfig, angles) {
  const windows = choreography?.eats;
  if (!windows?.length) return null;

  let eatEnv = 0;
  let biteCount = 0;
  let chew = 0;
  for (const window of windows) {
    const [start, raised, lower, end] = window;
    const envelope = plateauC2(start, raised, lower, end, t);
    eatEnv = Math.max(eatEnv, envelope);
    if (t >= lower) biteCount++;
    const chewing = plateauC2(raised, raised + 0.12, lower, end, t);
    chew = Math.max(chew, chewing * (0.5 + 0.5 * Math.sin((t - raised) * 13)));
  }

  const layout = resolveModularLayout(charConfig);
  const head = getModularHeadMetrics(R, charConfig);
  const mouthPoint = matTransform(R.M_head,
    head.headCxLocal + (layout.head.mouth.nx - 0.5) * head.headW,
    head.headCzLocal + (0.5 - layout.head.mouth.ny) * head.headH);
  const mouth = chestPoint(R.M_chest, mouthPoint);
  const shoulder = chestPoint(R.M_chest,
    matTransform(R.M_an_u, R.sh_near_x, R.sh_near_z));
  const rest = choreography.eatingRestOffset ?? [0.18, -0.38];
  const mouthOffset = choreography.eatingMouthOffset ?? [-0.14, -0.12];
  const target = [
    mix(shoulder[0] + rest[0], mouth[0] + mouthOffset[0], eatEnv),
    mix(shoulder[1] + rest[1], mouth[1] + mouthOffset[1], eatEnv),
  ];

  const dx = target[0] - shoulder[0];
  const dz = target[1] - shoulder[1];
  const upperLength = 0.5 * R.arm_len;
  const lowerLength = Math.max(0.02, 0.5 * R.arm_len - 0.14);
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
  angles.an_f = elbow / DEG;
  angles.an_h = 0;
  angles.activity = { ...angles.activity, eatEnv: clamp01(eatEnv) };

  return {
    eatEnv: clamp01(eatEnv),
    chew,
    biteCount,
    mouthPoint,
    handTarget: matTransform(R.M_chest, ...target),
  };
}
