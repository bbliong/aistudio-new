/**
 * Pure, DOM-free 2D pose-landmark & motion retargeting helper for Puppet Studio 2D.
 *
 * Converts normalized 2D human/cartoon joint landmarks (from MediaPipe Pose, DWPose,
 * OpenPose, or projected Mixamo/BVH sequences) into `puppet-aistudio` planar FK
 * channels (`rigKeyframes`) + optional Floor-Lock IK hints (`footLock`).
 */

const RAD_TO_DEG = 180 / Math.PI;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function wrapDeg(deg) {
  let d = deg;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/**
 * Clockwise vertical-up vector angle in `makeBoneLocalMat` basis (`+deg` tilts right/`+X`).
 * Inputs assume Y-up world coordinates (or screen Y-down converted via `yUp`).
 */
function segAngleFromUp(ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  if (Math.hypot(dx, dz) < 1e-6) return 0;
  return Math.atan2(dx, dz) * RAD_TO_DEG;
}

/** Clockwise downward-segment angle (`0` = straight down `-Z`, `-deg` swings `+X` forward). */
function segAngleFromDown(ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  if (Math.hypot(dx, dz) < 1e-6) return 0;
  return Math.atan2(-dx, -dz) * RAD_TO_DEG;
}

/** Clockwise horizontal-segment angle along `dirSign` (`-1` = `-X` near arm, `+1` = `+X` far arm). */
function segAngleFromHoriz(ax, az, bx, bz, dirSign) {
  const dx = bx - ax;
  const dz = bz - az;
  if (Math.hypot(dx, dz) < 1e-6) return 0;
  return dirSign < 0 ? Math.atan2(dz, -dx) * RAD_TO_DEG : Math.atan2(-dz, dx) * RAD_TO_DEG;
}

/**
 * Retarget a sequence of 2D pose frames into `puppet-aistudio` `rigKeyframes`.
 *
 * Each input frame accepts `{ t, joints: { midHip, spine, shoulder, nose/head,
 *   nearShoulder, nearElbow, nearWrist, farShoulder, farElbow, farWrist,
 *   nearHip, nearKnee, nearAnkle, farHip, farKnee, farAnkle } }`.
 * Coordinates can be screen-normalized `[0..1]` with `yDown: true` (default for
 * MediaPipe/DWPose) or already Y-up world coordinates (`yDown: false`).
 */
export function retargetPoseSequence(frames = [], options = {}) {
  if (!Array.isArray(frames) || frames.length === 0) return [];
  const yDown = options.yDown !== false;
  const hipScale = options.hipScale ?? 2.4;
  const smoothWindow = Math.max(0, options.smoothPasses ?? 1);

  const firstJoints = frames[0]?.joints || {};
  const pt = (p, fallback = [0, 0]) => {
    if (!p) return fallback;
    const x = Array.isArray(p) ? p[0] : (p.x ?? fallback[0]);
    const rawY = Array.isArray(p) ? p[1] : (p.y ?? p.z ?? fallback[1]);
    return [x, yDown ? -rawY : rawY];
  };

  const baseHip = pt(firstJoints.midHip || firstJoints.hip, [0.5, 0.5]);
  const rawKeys = frames.map((frame, i) => {
    const j = frame.joints || {};
    const hip = pt(j.midHip || j.hip, baseHip);
    const shMid = pt(j.shoulderMid || j.neck || j.shoulder, [hip[0], hip[1] + 0.18]);
    const headPt = pt(j.head || j.nose, [shMid[0], shMid[1] + 0.12]);

    const rawSpine = segAngleFromUp(hip[0], hip[1], shMid[0], shMid[1]);
    const spineDeg = clamp(wrapDeg(rawSpine) * 0.65, -45, 45);
    const chestDeg = clamp(wrapDeg(rawSpine) * 0.35, -30, 30);
    const torsoWorld = spineDeg + chestDeg;
    const headWorld = segAngleFromUp(shMid[0], shMid[1], headPt[0], headPt[1]);
    const headDeg = clamp(wrapDeg(headWorld - torsoWorld), -55, 55);

    const nSh = pt(j.nearShoulder, shMid);
    const nEl = pt(j.nearElbow, [nSh[0] - 0.08, nSh[1]]);
    const nWr = pt(j.nearWrist, [nEl[0] - 0.06, nEl[1]]);
    const nUWorld = segAngleFromHoriz(nSh[0], nSh[1], nEl[0], nEl[1], -1);
    const nFWorld = segAngleFromHoriz(nEl[0], nEl[1], nWr[0], nWr[1], -1);

    const fSh = pt(j.farShoulder, shMid);
    const fEl = pt(j.farElbow, [fSh[0] + 0.08, fSh[1]]);
    const fWr = pt(j.farWrist, [fEl[0] + 0.06, fEl[1]]);
    const fUWorld = segAngleFromHoriz(fSh[0], fSh[1], fEl[0], fEl[1], 1);
    const fFWorld = segAngleFromHoriz(fEl[0], fEl[1], fWr[0], fWr[1], 1);

    const nHip = pt(j.nearHip, hip);
    const nKnee = pt(j.nearKnee, [nHip[0], nHip[1] - 0.14]);
    const nAnk = pt(j.nearAnkle, [nKnee[0], nKnee[1] - 0.14]);
    const nThigh = segAngleFromDown(nHip[0], nHip[1], nKnee[0], nKnee[1]);
    const nShin = segAngleFromDown(nKnee[0], nKnee[1], nAnk[0], nAnk[1]);

    const fHip = pt(j.farHip, hip);
    const fKnee = pt(j.farKnee, [fHip[0], fHip[1] - 0.14]);
    const fAnk = pt(j.farAnkle, [fKnee[0], fKnee[1] - 0.14]);
    const fThigh = segAngleFromDown(fHip[0], fHip[1], fKnee[0], fKnee[1]);
    const fShin = segAngleFromDown(fKnee[0], fKnee[1], fAnk[0], fAnk[1]);

    return {
      t: Number((frame.t ?? i / (options.fps ?? 30)).toFixed(4)),
      hip_x: clamp((hip[0] - baseHip[0]) * hipScale, -0.38, 0.38),
      hip_z: clamp((hip[1] - baseHip[1]) * hipScale, -0.85, 1.2),
      spine_deg: spineDeg,
      chest_deg: chestDeg,
      head_deg: headDeg,
      an_u: clamp(wrapDeg(nUWorld - torsoWorld), -145, 145),
      an_f: clamp(wrapDeg(nFWorld - nUWorld), -145, 145),
      af_u: clamp(wrapDeg(fUWorld - torsoWorld), -145, 145),
      af_f: clamp(wrapDeg(fFWorld - fUWorld), -145, 145),
      ln_t: clamp(wrapDeg(nThigh), -110, 95),
      ln_s: clamp(wrapDeg(nShin - nThigh), -20, 135),
      lf_t: clamp(wrapDeg(fThigh), -110, 95),
      lf_s: clamp(wrapDeg(fShin - fThigh), -20, 135),
    };
  });

  if (smoothWindow <= 0 || rawKeys.length < 3) return rawKeys;

  const channels = ["hip_x", "hip_z", "spine_deg", "chest_deg", "head_deg", "an_u", "an_f", "af_u", "af_f", "ln_t", "ln_s", "lf_t", "lf_s"];
  let smoothed = rawKeys;
  for (let pass = 0; pass < smoothWindow; pass++) {
    smoothed = smoothed.map((k, idx) => {
      if (idx === 0 || idx === smoothed.length - 1) return { ...k };
      const next = { ...k };
      for (const ch of channels) {
        next[ch] = 0.25 * smoothed[idx - 1][ch] + 0.5 * smoothed[idx][ch] + 0.25 * smoothed[idx + 1][ch];
      }
      return next;
    });
  }
  return smoothed;
}
