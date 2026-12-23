import { Quaternion, Vector3 } from "three";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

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

function pushOutTorsoXZ(ps, sideSign, rx = 0.43, rz = 0.39) {
  const cz = 0.01;
  const nx = ps.x / rx;
  const nz = (ps.z - cz) / rz;
  const d = Math.hypot(nx, nz);
  const softStart = 1.06;
  if (d >= softStart) return ps;
  const u = clamp((softStart - d) / softStart);
  const targetD = Math.max(d, 1.04 + 0.02 * (1 - u) * (1 - u));
  let vx = nx;
  let vz = nz;
  const isFront = ps.z >= 0.14 && Math.abs(ps.x) < 0.30;
  if (!isFront) {
    vx = sideSign * Math.max(0.90, Math.abs(nx));
    vz = clamp(nz, -0.10, 0.35);
  } else {
    if (vx * sideSign < 0.32) vx = sideSign * 0.40;
    vz = Math.max(0.88, nz);
  }
  const vLen = Math.hypot(vx, vz) || 1;
  return ps.clone().set((vx / vLen) * targetD * rx, ps.y, cz + (vz / vLen) * targetD * rz);
}

function pushOutHeadEllipsoid(ph, sideSign, rx = 0.47, ry = 0.36, rz = 0.47) {
  const cx = 0;
  const cy = 0.30;
  const cz = 0.02;
  const nx = (ph.x - cx) / rx;
  const ny = (ph.y - cy) / ry;
  const nz = (ph.z - cz) / rz;
  const d = Math.hypot(nx, ny, nz);
  const softStart = 1.06;
  if (d >= softStart) return ph;
  const u = clamp((softStart - d) / softStart);
  const targetD = Math.max(d, 1.04 + 0.02 * (1 - u) * (1 - u));
  let vx = nx;
  const vy = ny;
  let vz = nz;
  if (vx * sideSign < 0.45) vx = sideSign * 0.65;
  if (vz < 0.18) vz = 0.18;
  const vLen = Math.hypot(vx, vy, vz) || 1;
  return ph.clone().set(
    cx + (vx / vLen) * targetD * rx,
    cy + (vy / vLen) * targetD * ry,
    cz + (vz / vLen) * targetD * rz,
  );
}

function clearBodyPoint(worldP, spine, head, sideSign, torsoRx = 0.43) {
  const sScale = spine.getWorldScale(new Vector3()).x || 1;
  const hScale = head.getWorldScale(new Vector3()).x || 1;
  let ps = spine.worldToLocal(worldP.clone()).multiplyScalar(sScale);
  if (ps.y > -0.18 && ps.y < 0.56) {
    ps = pushOutTorsoXZ(ps, sideSign, torsoRx, 0.39);
  }
  const worldAfterTorso = spine.localToWorld(ps.divideScalar(sScale));
  let ph = head.worldToLocal(worldAfterTorso.clone()).multiplyScalar(hScale);
  ph = pushOutHeadEllipsoid(ph, sideSign);
  return head.localToWorld(ph.divideScalar(hScale));
}

/**
 * Adapts human Mixamo dance arm trajectories onto Naoki Jahil's chibi proportions
 * so raised hands clear the wide cheeks/head and low swings clear the puffy hoodie.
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

    // Measure character-space up/right/front using Spine local axes in world space so stage scale & yaw work cleanly
    const spineQ = spine.getWorldQuaternion(new Quaternion());
    const right = new Vector3(1, 0, 0).applyQuaternion(spineQ).normalize();
    const up = new Vector3(0, 1, 0).applyQuaternion(spineQ).normalize();
    const front = new Vector3(0, 0, 1).applyQuaternion(spineQ).normalize();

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
      const high = clamp((reachDir.dot(up) - 0.05) * 3.0);
      const low = clamp((-reachDir.dot(up) - 0.25) * 2.5);

      if (high > 0.01) {
        const shLen = pS.distanceTo(pSh);
        const targetShEnd = pS.clone().addScaledVector(out, 0.03 * high * shLen / 0.18).addScaledVector(up, 0.045 * high * shLen / 0.18);
        aimBone(sh, pSh, targetShEnd, pS);
      }

      const pS1 = wp(ua);
      const pE1 = wp(fa);
      const uDir = pE1.clone().sub(pS1).normalize();
      if (-uDir.dot(out) > -0.15 || high > 0.1) {
        const targetOut = 0.28 + 0.52 * high + 0.15 * low;
        if (uDir.dot(out) < targetOut) uDir.addScaledVector(out, targetOut - uDir.dot(out));
        if (uDir.dot(front) < 0.25 * (1 - high) && high < 0.5) {
          uDir.addScaledVector(front, Math.max(0, 0.35 - uDir.dot(front)) * 0.5);
        }
        aimBone(ua, pS1, pS1.clone().add(uDir), pE1);
      }

      const pE2 = wp(fa);
      const pW2 = wp(hd);
      const lDir = pW2.clone().sub(pE2).normalize();
      if (high > 0.1) {
        const wantOut = 0.25 * high;
        if (lDir.dot(out) < wantOut) lDir.addScaledVector(out, wantOut - lDir.dot(out));
        if (lDir.dot(front) < 0.15) lDir.addScaledVector(front, 0.15 - lDir.dot(front));
        aimBone(fa, pE2, pE2.clone().add(lDir), pW2);
      }

      const pS3 = wp(ua);
      const pE3 = wp(fa);
      const pECl = clearBodyPoint(pE3, spine, head, sign, 0.42);
      if (pECl.distanceToSquared(pE3) > 1e-7) aimBone(ua, pS3, pECl, pE3);

      const pE4 = wp(fa);
      const pW4 = wp(hd);
      const pTip4 = wp(mid);
      const faLen = pW4.distanceTo(pE4) || 0.153;
      const pWCl = clearBodyPoint(pW4, spine, head, sign, 0.44);
      const pTipCl = clearBodyPoint(pTip4, spine, head, sign, 0.45);
      const dW = pWCl.distanceToSquared(pW4);
      const dTip = pTipCl.distanceToSquared(pTip4);
      if (Math.max(dW, dTip) > 1e-7) {
        const toPt = dTip > dW ? pTipCl : pWCl;
        const dir = toPt.clone().sub(pE4).normalize().multiplyScalar(faLen);
        aimBone(fa, pE4, pE4.clone().add(dir), pW4);
      }
    }
  }
}
