import { Quaternion, Vector3 } from "three";

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

function aimBoneBlended(bone, originW, currEndW, desiredEndW, weight) {
  const currDir = currEndW.clone().sub(originW);
  const nextDir = desiredEndW.clone().sub(originW);
  if (currDir.lengthSq() < 1e-10 || nextDir.lengthSq() < 1e-10 || !bone.parent) return;
  const invParent = bone.parent.getWorldQuaternion(new Quaternion()).invert();
  const cLocal = currDir.normalize().applyQuaternion(invParent).normalize();
  const nLocal = nextDir.normalize().applyQuaternion(invParent).normalize();
  const delta = new Quaternion().setFromUnitVectors(cLocal, nLocal);
  const targetQ = delta.multiply(bone.quaternion.clone()).normalize();
  bone.quaternion.slerp(targetQ, clamp(weight));
  bone.updateMatrixWorld(true);
}

/**
 * Analytical 2-link IK arm reach solver (Shoulder assist + UpperArm + Forearm -> Hand).
 * Strictly preserves bone lengths, handles parallel poles and unreachable targets safely,
 * and supports multi-skin rigs by solving on the specified active skin index.
 */
export function solveTwoLinkArmReach(joints, skinIndex, side, targetWorld, {
  weight = 1,
  poleWorld = null,
  shoulderAssist = 0.25,
} = {}) {
  const w = clamp(weight);
  if (w <= 1e-4) return null;
  const pick = (role) => joints.get(role)?.[skinIndex] ?? joints.get(role)?.[0];
  const sh = pick("Shoulder." + side);
  const ua = pick("UpperArm." + side);
  const fa = pick("Forearm." + side);
  const ha = pick("Hand." + side);
  if (!ua || !fa || !ha) return null;

  const wp = (b) => b.getWorldPosition(new Vector3());
  const target = Array.isArray(targetWorld) ? new Vector3(...targetWorld) : targetWorld.clone();

  // Optional gentle clavicle/shoulder assist toward target for natural chibi reach
  if (sh && shoulderAssist > 0) {
    const pClav = wp(sh);
    const pUa = wp(ua);
    const dirToTarget = target.clone().sub(pClav);
    if (dirToTarget.lengthSq() > 1e-8) {
      const clavLen = pClav.distanceTo(pUa);
      const desiredUa = pClav.clone().add(dirToTarget.normalize().multiplyScalar(clavLen));
      aimBoneBlended(sh, pClav, pUa, desiredUa, w * clamp(shoulderAssist, 0, 0.45));
    }
  }

  const pSh = wp(ua);
  const pEl = wp(fa);
  const pHa = wp(ha);
  const L1 = pSh.distanceTo(pEl);
  const L2 = pEl.distanceTo(pHa);
  if (L1 < 1e-6 || L2 < 1e-6) return null;

  const toTarget = target.clone().sub(pSh);
  const rawDist = toTarget.length();
  const minD = Math.abs(L1 - L2) + 1e-4;
  const maxD = (L1 + L2) * 0.9995;
  const d = clamp(rawDist, minD, maxD);
  const dir = rawDist > 1e-8 ? toTarget.clone().divideScalar(rawDist) : new Vector3(0, -1, 0);

  // Build deterministic bend plane orthogonal to dir (down/outward elbow pole)
  let pole = poleWorld
    ? (Array.isArray(poleWorld) ? new Vector3(...poleWorld) : poleWorld.clone()).sub(pSh)
    : new Vector3(side === "R" ? -0.35 : 0.35, -1.0, -0.35);
  pole.addScaledVector(dir, -pole.dot(dir));
  if (pole.lengthSq() < 1e-6) {
    // Fallback orthogonal axis when target is parallel to pole
    const alt = Math.abs(dir.y) < 0.9 ? new Vector3(0, -1, 0) : new Vector3(1, 0, 0);
    pole = alt.sub(dir.clone().multiplyScalar(alt.dot(dir)));
  }
  pole.normalize();

  const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const desiredEl = pSh.clone()
    .addScaledVector(dir, L1 * cosA)
    .addScaledVector(pole, L1 * sinA);
  const desiredHa = pSh.clone().addScaledVector(dir, d);

  aimBoneBlended(ua, pSh, pEl, desiredEl, w);
  const pElNow = wp(fa);
  const pHaNow = wp(ha);
  aimBoneBlended(fa, pElNow, pHaNow, desiredHa, w);

  const finalHa = wp(ha);
  return {
    L1,
    L2,
    reached: rawDist <= maxD + 1e-4,
    residualDist: finalHa.distanceTo(target),
    handWorld: finalHa.toArray(),
  };
}
