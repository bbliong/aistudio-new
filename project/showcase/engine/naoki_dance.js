// Adapt the source arm directions to the remesh's wide hoodie and cheeks.
export function fitNaokiDance(bones) {
  const bone = key => bones.get(key).bone;
  const point = part => part.getWorldPosition(part.position.clone());
  const right = point(bone("UpperArmL")).sub(point(bone("UpperArmR"))).normalize();
  const front = right.clone().cross(right.clone().set(0,1,0)).normalize();
  const up = front.clone().cross(right);
  const saved = [];
  for (const [side, sign] of [["L",1],["R",-1]]) {
    const arm = bone("UpperArm"+side), fore = bone("Forearm"+side), hand = bone("Hand"+side);
    const upper = point(fore).sub(point(arm));
    const lower = point(hand).sub(point(fore));
    const reach = upper.clone().add(lower).divideScalar(upper.length()+lower.length());
    const clamp = x => Math.min(1,Math.max(0,x));
    const hip = clamp((.38-reach.dot(front))*2);
    const high = clamp((reach.dot(up)-.11)*6);
    const out = right.clone().multiplyScalar(sign);
    function aim(part, dir) {
      const q = part.quaternion;
      saved.push([part,q.clone()]);
      const local = dir.normalize().applyQuaternion(part.parent.getWorldQuaternion(q.clone()).invert());
      const base = bones.get(part.name.replace(".","")).restQuat;
      q.setFromUnitVectors(up.clone().set(0,1,0).applyQuaternion(base),local).multiply(base);
    }
    upper.normalize();
    lower.normalize();
    upper.addScaledVector(front,Math.max(0,.72-.28*hip-upper.dot(front)))
      .addScaledVector(out,.24+1.35*high).addScaledVector(up,-.94*(1-high)-.16);
    lower.addScaledVector(front,Math.max(0,.64-lower.dot(front)))
      .addScaledVector(out,.21*hip+1.65*high-.32*(1-hip)*(1-high)).addScaledVector(up,-.66*(1-high));
    // Keep low gestures below the chin and raised gestures outside the cheeks.
    upper.addScaledVector(up, Math.min(0,-1.15+high*1.6-upper.dot(up)));
    lower.addScaledVector(up, Math.min(0,-.55+high*1.2-lower.dot(up)));
    const shoulder = bones.get("Shoulder"+side);
    saved.push([shoulder.bone,shoulder.bone.quaternion.clone()]);
    const lift = point(arm).sub(point(bone("Chest"))).dot(up) / (point(arm).distanceTo(point(fore)) + point(fore).distanceTo(point(hand)));
    shoulder.bone.quaternion.slerp(shoulder.restQuat, clamp((lift-.29)*8));
    aim(arm,upper);
    aim(fore,lower);
    aim(hand,lower.clone().addScaledVector(up,-.62));
  }
  return () => { for(const [part,q] of saved) part.quaternion.copy(q); };
}

function pushOutTorsoXZ(ps, sideSign, rx = 0.40) {
  const cz = 0.02;
  const rz = 0.36;
  const nx = ps.x / rx;
  const nz = (ps.z - cz) / rz;
  const d = Math.hypot(nx, nz);
  const softStart = 1.06;
  if (d >= softStart) return ps;
  const u = Math.max(0, Math.min(1, (softStart - d) / softStart));
  const targetD = Math.max(d, 1.02 + 0.04 * (1 - u) * (1 - u));
  let vx = nx;
  let vz = nz;
  const isFrontChest = ps.z >= 0.18 && Math.abs(ps.x) < 0.28;
  if (!isFrontChest) {
    // Side/back arm swings (like walk/run): push laterally outward along the midplane so hands stay visible beside the hoodie.
    vx = sideSign * Math.max(0.95, Math.abs(nx));
    vz = Math.max(0.02, Math.min(0.28, nz));
  } else {
    // Front gestures (like stand-talk / sit-talk): push forward in front of the jacket & slightly outward.
    if (vx * sideSign < 0.35) vx = sideSign * 0.45;
    vz = Math.max(0.85, nz);
  }
  const vLen = Math.hypot(vx, vz) || 1;
  return ps.clone().set(
    (vx / vLen) * targetD * rx,
    ps.y,
    cz + (vz / vLen) * targetD * rz,
  );
}

function pushOutEllipsoid(p, cx, cy, cz, rx, ry, rz, sideSign) {
  const nx = (p.x - cx) / rx;
  const ny = (p.y - cy) / ry;
  const nz = (p.z - cz) / rz;
  const d = Math.hypot(nx, ny, nz);
  const softStart = 1.06;
  if (d >= softStart) return p;
  const u = Math.max(0, Math.min(1, (softStart - d) / softStart));
  const targetD = Math.max(d, 1.02 + 0.04 * (1 - u) * (1 - u));
  let vx = nx;
  const vy = ny;
  let vz = nz;
  if (vx * sideSign < 0.40) vx = sideSign * 0.60;
  if (vz > -0.15 && vz < 0.25) vz = 0.25;
  const vLen = Math.hypot(vx, vy, vz) || 1;
  return p.clone().set(
    cx + (vx / vLen) * targetD * rx,
    cy + (vy / vLen) * targetD * ry,
    cz + (vz / vLen) * targetD * rz,
  );
}

function clearNaokiBodyPoint(worldP, spine, head, sideSign, torsoRx = 0.45) {
  const sScale = spine.getWorldScale(spine.scale.clone()).x || 1;
  const hScale = head.getWorldScale(head.scale.clone()).x || 1;
  let ps = spine.worldToLocal(worldP.clone()).multiplyScalar(sScale);
  if (ps.y > -0.28 && ps.y < 0.48) {
    ps = pushOutTorsoXZ(ps, sideSign, torsoRx);
  }
  const worldAfterTorso = spine.localToWorld(ps.divideScalar(sScale));
  let ph = head.worldToLocal(worldAfterTorso.clone()).multiplyScalar(hScale);
  ph = pushOutEllipsoid(ph, 0, 0.32, 0.03, 0.46, 0.31, 0.46, sideSign);
  return head.localToWorld(ph.divideScalar(hScale));
}

function aimArmSegment(partBone, fromW, toW, currEndW) {
  const currDir = currEndW.clone().sub(fromW);
  const nextDir = toW.clone().sub(fromW);
  if (currDir.lengthSq() < 1e-8 || nextDir.lengthSq() < 1e-8 || !partBone.parent) return;
  const invParent = partBone.parent.getWorldQuaternion(partBone.quaternion.clone()).invert();
  const cLocal = currDir.normalize().applyQuaternion(invParent).normalize();
  const nLocal = nextDir.normalize().applyQuaternion(invParent).normalize();
  const delta = partBone.quaternion.clone().setFromUnitVectors(cLocal, nLocal);
  partBone.quaternion.premultiply(delta);
  partBone.updateMatrixWorld(true);
}

/**
 * Temporarily deflects Naoki's upper arms and forearms outward only when elbows,
 * wrists, or palms approach/penetrate the wide hoodie torso or stylized head.
 * Returns a restore function that reverts every modified bone quaternion.
 */
export function clearNaokiArms(bones) {
  const spine = bones.get("Spine")?.bone;
  const head = bones.get("Head")?.bone;
  if (!spine || !head) return null;
  spine.updateWorldMatrix(true, false);
  head.updateWorldMatrix(true, false);
  const saved = [];
  for (const [side, sign] of [["L", 1], ["R", -1]]) {
    const ua = bones.get("UpperArm" + side)?.bone;
    const fa = bones.get("Forearm" + side)?.bone;
    const hd = bones.get("Hand" + side)?.bone;
    if (!ua || !fa || !hd) continue;
    ua.updateMatrixWorld(true);
    const pS = ua.getWorldPosition(ua.position.clone());
    const pE = fa.getWorldPosition(fa.position.clone());
    const pE2 = clearNaokiBodyPoint(pE, spine, head, sign, 0.42);
    const moveUpper = pE2.distanceToSquared(pE) > 1e-7;
    if (moveUpper) {
      saved.push([ua, ua.quaternion.clone()]);
      aimArmSegment(ua, pS, pE2, pE);
    }
    const pE_now = fa.getWorldPosition(fa.position.clone());
    const pW = hd.getWorldPosition(hd.position.clone());
    const armAxis = pW.clone().sub(pE_now);
    const faLen = armAxis.length() || 0.18;
    const tipOffset = armAxis.clone().normalize().multiplyScalar(0.11);
    const pTip = pW.clone().add(tipOffset);
    const pW2 = clearNaokiBodyPoint(pW, spine, head, sign, 0.44);
    const pTip2 = clearNaokiBodyPoint(pTip, spine, head, sign, 0.46);
    const useTip = pTip2.distanceToSquared(pTip) > pW2.distanceToSquared(pW);
    const currTarget = useTip ? pTip : pW;
    const nextTarget = useTip ? pTip2 : pW2;
    if (nextTarget.distanceToSquared(currTarget) > 1e-7) {
      saved.push([fa, fa.quaternion.clone()]);
      const dir = nextTarget.clone().sub(pE_now).normalize().multiplyScalar(faLen);
      aimArmSegment(fa, pE_now, pE_now.clone().add(dir), pW);
    }
    // Keep Naoki's remesh cuff aligned with the forearm so the sleeve rim never slices across the yellow cuff.
    const hdRest = bones.get("Hand" + side)?.restQuat;
    if (hdRest) {
      const wristAngle = hd.quaternion.angleTo(hdRest);
      if (wristAngle > 0.05) {
        saved.push([hd, hd.quaternion.clone()]);
        hd.quaternion.slerp(hdRest, 1 - 0.05 / wristAngle);
        hd.updateMatrixWorld(true);
      }
    }
  }
  if (!saved.length) return null;
  return () => {
    for (let i = saved.length - 1; i >= 0; i--) {
      saved[i][0].quaternion.copy(saved[i][1]);
      saved[i][0].updateMatrixWorld(true);
    }
  };
}

