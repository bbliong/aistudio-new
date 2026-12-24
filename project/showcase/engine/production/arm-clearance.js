import { Quaternion, Vector3 } from "three";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// C1-continuous smooth maximum: equals a when a >= b + k, strictly >= max(a, b).
function smax(a, b, k) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return a + (b - a) * h + k * h * (1 - h);
}

function aimBone(bone, fromW, toW, currEndW) {
  const currDir = currEndW.clone().sub(fromW);
  const nextDir = toW.clone().sub(fromW);
  if (currDir.lengthSq() < 1e-8 || nextDir.lengthSq() < 1e-8 || !bone.parent) return;
  const invParent = bone.parent.getWorldQuaternion(new Quaternion()).invert();
  const cLocal = currDir.normalize().applyQuaternion(invParent).normalize();
  const nLocal = nextDir.normalize().applyQuaternion(invParent).normalize();
  bone.quaternion.premultiply(new Quaternion().setFromUnitVectors(cLocal, nLocal));
  bone.updateMatrixWorld(true);
}

// C1-smooth radial push-out from torso XZ ellipse with smooth vertical fade.
function pushOutTorsoXZ(ps, sideSign, rx = 0.37, rz = 0.34) {
  const yWeight = smoothstep(-0.24, -0.15, ps.y) * (1 - smoothstep(0.52, 0.62, ps.y));
  if (yWeight <= 1e-5) return ps;
  const cz = 0.01;
  const nx = ps.x / rx;
  const nz = (ps.z - cz) / rz;
  const d = Math.hypot(nx, nz);
  const targetD = smax(d, 1.03, 0.22);
  if (targetD <= d + 1e-6) return ps;

  // Offset interior pole opposite the arm's side and behind spine center so
  // front-chest crossings glide forward while side poses glide smoothly outward.
  const px = -sideSign * 0.14;
  const pz = -0.18;
  let dx = nx - px;
  let dz = nz - pz;
  const dLen = Math.hypot(dx, dz);
  if (dLen < 1e-5) {
    dx = sideSign * 0.7;
    dz = 0.714;
  } else {
    dx /= dLen;
    dz /= dLen;
  }
  const b = nx * dx + nz * dz;
  const c = d * d - targetD * targetD;
  const t = -b + Math.sqrt(Math.max(0, b * b - c));
  const outX = (nx + t * dx) * rx;
  const outZ = cz + (nz + t * dz) * rz;
  return ps.clone().set(
    ps.x + (outX - ps.x) * yWeight,
    ps.y,
    ps.z + (outZ - ps.z) * yWeight,
  );
}

// C1-smooth radial push-out from head ellipsoid (clears chibi cheeks and ears).
function pushOutHeadEllipsoid(ph, sideSign, rx = 0.43, ry = 0.34, rz = 0.44) {
  const cx = 0;
  const cy = 0.28;
  const cz = 0.01;
  const nx = (ph.x - cx) / rx;
  const ny = (ph.y - cy) / ry;
  const nz = (ph.z - cz) / rz;
  const d = Math.hypot(nx, ny, nz);
  const targetD = smax(d, 1.03, 0.22);
  if (targetD <= d + 1e-6) return ph;

  const px = -sideSign * 0.16;
  const py = -0.04;
  const pz = -0.18;
  let dx = nx - px;
  let dy = ny - py;
  let dz = nz - pz;
  const dLen = Math.hypot(dx, dy, dz);
  if (dLen < 1e-5) {
    dx = sideSign * 0.7;
    dy = 0.1;
    dz = 0.7;
  } else {
    dx /= dLen;
    dy /= dLen;
    dz /= dLen;
  }
  const b = nx * dx + ny * dy + nz * dz;
  const c = d * d - targetD * targetD;
  const t = -b + Math.sqrt(Math.max(0, b * b - c));
  return ph.clone().set(
    cx + (nx + t * dx) * rx,
    cy + (ny + t * dy) * ry,
    cz + (nz + t * dz) * rz,
  );
}

function clearBodyPoint(worldP, spine, head, sideSign, torsoRx = 0.37, torsoRz = 0.34) {
  const sScale = spine.getWorldScale(new Vector3()).x || 1;
  const hScale = head.getWorldScale(new Vector3()).x || 1;
  let ps = spine.worldToLocal(worldP.clone()).multiplyScalar(sScale);
  ps = pushOutTorsoXZ(ps, sideSign, torsoRx, torsoRz);
  const worldAfterTorso = spine.localToWorld(ps.divideScalar(sScale));
  let ph = head.worldToLocal(worldAfterTorso.clone()).multiplyScalar(hScale);
  ph = pushOutHeadEllipsoid(ph, sideSign);
  return head.localToWorld(ph.divideScalar(hScale));
}

/**
 * Smoothly adapts adult Mixamo dance arm trajectories onto Naoki's chibi proportions
 * so raised hands clear the wide cheeks/head and low swings clear the puffy hoodie
 * without any single-frame discontinuities or snapping.
 */
export function adaptMixamoDanceArms(joints, skinCount) {
  const wp = (b) => b.getWorldPosition(new Vector3());
  for (let skin = 0; skin < skinCount; skin++) {
    const get = (role) => joints.get(role)?.[skin];
    const spine = get("Spine");
    const head = get("Head");
    const uaL = get("UpperArm.L");
    const uaR = get("UpperArm.R");
    if (!spine || !head || !uaL || !uaR) continue;
    if (spine.getWorldScale(new Vector3()).x < 0.01) continue;

    const spineQ = spine.getWorldQuaternion(new Quaternion());
    const right = new Vector3(1, 0, 0).applyQuaternion(spineQ).normalize();
    const up = new Vector3(0, 1, 0).applyQuaternion(spineQ).normalize();

    for (const [side, sign] of [["L", 1], ["R", -1]]) {
      const sh = get("Shoulder." + side);
      const ua = get("UpperArm." + side);
      const fa = get("Forearm." + side);
      const hd = get("Hand." + side);
      const mid = get("HandMiddle3." + side);
      if (!sh || !ua || !fa || !hd || !mid) continue;
      const out = right.clone().multiplyScalar(sign);

      const pSh = wp(sh);
      const pS = wp(ua);
      const pE0 = wp(fa);
      const pW0 = wp(hd);
      const totalLen = Math.max(1e-4, pE0.distanceTo(pS) + pW0.distanceTo(pE0));
      const reachDir = pW0.clone().sub(pS).divideScalar(totalLen);
      const high = smoothstep(0.05, 0.48, reachDir.dot(up));

      if (high > 1e-4) {
        const shLen = pS.distanceTo(pSh);
        const targetShEnd = pS.clone()
          .addScaledVector(out, 0.025 * high * (shLen / 0.18))
          .addScaledVector(up, 0.035 * high * (shLen / 0.18));
        aimBone(sh, pSh, targetShEnd, pS);
      }

      // Gently open upper arm outward when raising near the wide cheeks/ears.
      if (high > 1e-4) {
        const pS1 = wp(ua);
        const pE1 = wp(fa);
        const uDir = pE1.clone().sub(pS1).normalize();
        const wantOut = 0.20 + 0.34 * high;
        const shortfall = smax(wantOut - uDir.dot(out), 0, 0.12);
        if (shortfall > 1e-4) {
          uDir.addScaledVector(out, shortfall * high).normalize();
          aimBone(ua, pS1, pS1.clone().add(uDir), pE1);
        }
      }

      // Pass 1: Smooth elbow clearance against hoodie and head.
      const pS2 = wp(ua);
      const pE2 = wp(fa);
      const pECl = clearBodyPoint(pE2, spine, head, sign, 0.35, 0.32);
      if (pECl.distanceToSquared(pE2) > 1e-8) {
        aimBone(ua, pS2, pECl, pE2);
      }

      // Pass 2: Smooth wrist + fingertip clearance (each aims its own bone endpoint).
      for (let iter = 0; iter < 2; iter++) {
        const pE = wp(fa);
        const pW = wp(hd);
        const pWCl = clearBodyPoint(pW, spine, head, sign, 0.37, 0.34);
        if (pWCl.distanceToSquared(pW) > 1e-8) {
          aimBone(fa, pE, pWCl, pW);
        }
        const pEAfter = wp(fa);
        const pTip = wp(mid);
        const pTipCl = clearBodyPoint(pTip, spine, head, sign, 0.37, 0.34);
        if (pTipCl.distanceToSquared(pTip) > 1e-8) {
          aimBone(fa, pEAfter, pTipCl, pTip);
        }
      }
    }
  }
}
