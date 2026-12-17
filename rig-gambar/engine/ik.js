/**
 * Pure, DOM-free analytical 2-bone Inverse Kinematics solver for Puppet Studio 2D.
 *
 * Keeps paws planted accurately on `floor_z` during squats, sits, lunges, and wide
 * hip sways, and steers near/far hands smoothly to anatomical targets (mouth,
 * chin, hips, tables, or props) using the exact clockwise `makeBoneLocalMat` basis.
 */
import { clamp01, matTransform, mix } from "./math.js";

const DEG = Math.PI / 180;

export function invertAffine2D(M) {
  const det = M.a * M.d - M.b * M.c;
  if (Math.abs(det) < 1e-8) return { a: 1, b: 0, c: 0, d: 1, tx: 0, ty: 0 };
  const invDet = 1 / det;
  const a = M.d * invDet;
  const b = -M.b * invDet;
  const c = -M.c * invDet;
  const d = M.a * invDet;
  return {
    a,
    b,
    c,
    d,
    tx: -(a * M.tx + c * M.ty),
    ty: -(b * M.tx + d * M.ty),
  };
}

/**
 * Solve 2-bone leg IK in `M_hip`-local frame so the ankle joint (`floor_z + 0.22`)
 * places the sole cleanly on `(targetX, targetZ)` in actor-world space.
 */
export function solveFootTargetIK(angles, R, {
  side = "near",
  targetX = null,
  targetZ = null,
  footPitchDeg = 0,
  weight = 1,
} = {}) {
  const w = clamp01(weight);
  if (w <= 1e-4 || !R?.M_hip) return null;

  const isNear = side !== "far";
  const cx = isNear ? R.leg_near_cx : R.leg_far_cx;
  const hipLegZ = R.leg_z1 - 0.06;
  const kneeZ = R.floor_z + 0.54;
  const ankleOffset = 0.22;
  const ankleZ = R.floor_z + ankleOffset;
  const l1 = Math.max(0.08, hipLegZ - kneeZ);
  const l2 = Math.max(0.08, kneeZ - ankleZ);

  const worldTargetX = Number.isFinite(targetX) ? targetX : cx;
  const worldTargetZ = Number.isFinite(targetZ) ? targetZ : R.floor_z;

  const invHip = invertAffine2D(R.M_hip);
  const [ankHipX, ankHipZ] = matTransform(invHip, worldTargetX, worldTargetZ + ankleOffset);

  const dx = ankHipX - cx;
  const dz = ankHipZ - hipLegZ;
  const minD = Math.abs(l1 - l2) + 1e-4;
  const maxD = l1 + l2 - 1e-4;
  const dist = Math.max(minD, Math.min(maxD, Math.hypot(dx, dz)));

  // Clockwise basis: rest leg points down (0, -L), so `atan2(-dx, -dz)` rotates `-Z` cleanly.
  const dirRad = Math.atan2(-dx, -dz);
  const cosAlpha = Math.max(-1, Math.min(1, (dist * dist + l1 * l1 - l2 * l2) / (2 * dist * l1)));
  const alpha = Math.acos(cosAlpha);
  const cosBeta = Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2)));
  const beta = Math.acos(cosBeta);

  // Knees bend forward cleanly (`thighDeg <= dirDeg`, `shinDeg >= 0`).
  const thighDeg = (dirRad - alpha) / DEG;
  const shinDeg = (Math.PI - beta) / DEG;
  const hipDeg = (R.a_hip || 0) / DEG;
  const footDeg = footPitchDeg - hipDeg - thighDeg - shinDeg;

  const kT = isNear ? "ln_t" : "lf_t";
  const kS = isNear ? "ln_s" : "lf_s";
  const kF = isNear ? "ln_f" : "lf_f";
  const kLift = isNear ? "ln_lift" : "lf_lift";

  angles[kT] = mix(angles[kT] || 0, thighDeg, w);
  angles[kS] = mix(angles[kS] || 0, shinDeg, w);
  angles[kF] = mix(angles[kF] || 0, footDeg, w);
  angles[kLift] = mix(angles[kLift] || 0, 0, w);
  if (w > 0.5) angles.footPlantWeight = 0;

  return { thighDeg, shinDeg, footDeg, clampedDist: dist };
}

/**
 * Solve 2-bone arm IK in `M_chest`-local frame so the near or far wrist/paw
 * reaches `(targetX, targetZ)` in actor-world space without stretching sprites.
 */
export function solveHandTargetIK(angles, R, {
  side = "near",
  targetX,
  targetZ,
  wristPitchDeg = 0,
  pawReach = 0.08,
  elbowDir = null,
  weight = 1,
} = {}) {
  const w = clamp01(weight);
  if (w <= 1e-4 || !R?.M_chest || !Number.isFinite(targetX) || !Number.isFinite(targetZ)) {
    return null;
  }

  const isNear = side !== "far";
  const invChest = invertAffine2D(R.M_chest);
  const [tx, tz] = matTransform(invChest, targetX, targetZ);

  const shMat = isNear ? R.M_an_u : R.M_af_u;
  const shWorld = shMat
    ? matTransform(shMat, isNear ? R.sh_near_x : R.sh_far_x, isNear ? R.sh_near_z : R.sh_far_z)
    : matTransform(R.M_chest, isNear ? R.sh_near_x : R.sh_far_x, isNear ? R.sh_near_z : R.sh_far_z);
  const [sx, sz] = matTransform(invChest, shWorld[0], shWorld[1]);

  const dx = tx - sx;
  const dz = tz - sz;
  const l1 = 0.50 * R.arm_len;
  const l2 = Math.max(0.05, 0.28 * R.arm_len + pawReach);
  const minD = Math.abs(l1 - l2) + 1e-4;
  const maxD = l1 + l2 - 1e-4;
  const dist = Math.max(minD, Math.min(maxD, Math.hypot(dx, dz)));

  const cosElbow = Math.max(-1, Math.min(1, (dist * dist - l1 * l1 - l2 * l2) / (2 * l1 * l2)));
  const branch = elbowDir ?? (isNear ? -1 : 1);
  const elbowRad = branch * Math.acos(cosElbow);
  const aimRad = Math.atan2(-dz, dx);
  const offsetRad = Math.atan2(l2 * Math.sin(elbowRad), l1 + l2 * Math.cos(elbowRad));
  const upperRad = isNear ? aimRad - offsetRad - Math.PI : aimRad - offsetRad;

  let upperDeg = upperRad / DEG;
  while (upperDeg > 180) upperDeg -= 360;
  while (upperDeg < -180) upperDeg += 360;
  const elbowDeg = elbowRad / DEG;
  const chestDeg = (R.a_chest || 0) / DEG;
  const handDeg = wristPitchDeg - chestDeg - upperDeg - elbowDeg;

  const kU = isNear ? "an_u" : "af_u";
  const kF = isNear ? "an_f" : "af_f";
  const kH = isNear ? "an_h" : "af_h";

  angles[kU] = mix(angles[kU] || 0, upperDeg, w);
  angles[kF] = mix(angles[kF] || 0, elbowDeg, w);
  angles[kH] = mix(angles[kH] || 0, handDeg, w);

  return { upperDeg, elbowDeg, handDeg, clampedDist: dist };
}

/**
 * Resolves anatomical symbolic hand/foot targets ("mouth", "chin", "hip", "floor")
 * and applies queued IK constraints onto `angles` cleanly before final FK.
 */
export function applyRigIkConstraints(angles, R, charConfig) {
  const req = angles?.ikRequests;
  if (!req) return;

  if (req.nearFoot) solveFootTargetIK(angles, R, { side: "near", ...req.nearFoot });
  if (req.farFoot) solveFootTargetIK(angles, R, { side: "far", ...req.farFoot });

  const resolveAnatomicalHandTarget = (spec, isNear) => {
    if (!spec) return null;
    if (Number.isFinite(spec.targetX) && Number.isFinite(spec.targetZ)) return spec;
    const anchor = spec.anchor || spec.target;
    const offX = spec.offsetX ?? 0;
    const offZ = spec.offsetZ ?? 0;
    if (anchor === "mouth" || anchor === "chin") {
      const m = charConfig?.modularRig?.head?.mouth || charConfig?.head?.mouth || { nx: 0.63, ny: 0.69 };
      const headCx = R.headCxLocal ?? 0;
      const headCz = R.headCzLocal ?? (R.headPivotZ ?? 2.35);
      const headW = R.headW ?? 1.9;
      const headH = R.headH ?? 1.9;
      const localX = headCx + ((m.nx ?? 0.63) - 0.5) * headW + (anchor === "chin" ? -0.10 : 0.05) + offX;
      const localZ = headCz + (0.5 - (m.ny ?? 0.69)) * headH + (anchor === "chin" ? -0.20 : 0.02) + offZ;
      const pt = R.M_head ? matTransform(R.M_head, localX, localZ) : [localX, localZ];
      return { ...spec, targetX: pt[0], targetZ: pt[1] };
    }
    if (anchor === "hip") {
      const lx = (isNear ? -0.48 : 0.48) * (R.tw || 1.48) + offX;
      const lz = (R.torso_z0 || 1.2) + 0.34 * (R.th || 3.0) + offZ;
      const pt = R.M_spine ? matTransform(R.M_spine, lx, lz) : [lx, lz];
      return { ...spec, targetX: pt[0], targetZ: pt[1] };
    }
    if (anchor === "knee" || anchor === "lap") {
      const pt = R.M_hip
        ? matTransform(R.M_hip, (isNear ? R.leg_near_cx : R.leg_far_cx) + 0.16 + offX, R.floor_z + 0.58 + offZ)
        : [0, R.floor_z + 0.58];
      return { ...spec, targetX: pt[0], targetZ: pt[1] };
    }
    return null;
  };

  const nearHand = resolveAnatomicalHandTarget(req.nearHand, true);
  if (nearHand) solveHandTargetIK(angles, R, { side: "near", ...nearHand });

  const farHand = resolveAnatomicalHandTarget(req.farHand, false);
  if (farHand) solveHandTargetIK(angles, R, { side: "far", ...farHand });
}
