/**
 * Modular dynamic facial-expression, eye-gaze, and independent eyebrow overlay
 * for Puppet Studio 2D.
 *
 * - Single-sprite packs (`bambang`, `bobol` / Oren) get fur-matched blink lids
 *   and snout-matched animated mouths via `PACK_EXPRESSION_PROFILES`.
 * - Any character with a `FACE_RIG_PROFILES` entry (`bluey`, `bambang`, `Oren`)
 *   gains live moving pupils (gaze tracking + eye-lead + micro-saccades) and
 *   independent animated eyebrows whenever `faceState?.enabled` is active.
 */
import { matTransform, smoothstep } from "./math.js";

/**
 * Calibrated facial anchor maps for single-sprite packs that only ship `torso_smile.png`.
 */
export const PACK_EXPRESSION_PROFILES = {
  bambang: {
    lidColor: "#e6af80",
    lidLine: "#6d4833",
    browColor: "#f7e3c5",
    browLine: "#8a6044",
    snoutColor: "#fbf1e2",
    mouthLine: "#5a3d2e",
    mouthInterior: "#733f3b",
    tongueColor: "#db7a78",
    eyes: [
      { nx: 0.524, nz: 0.662, rx: 0.136, rz: 0.108, tilt: -0.14 },
      { nx: 0.748, nz: 0.683, rx: 0.109, rz: 0.084, tilt: -0.14 },
    ],
    mouth: { nx: 0.692, nz: 0.515, rx: 0.105, rz: 0.062 },
  },
  Oren: {
    lidColor: "#dd8938",
    lidLine: "#683717",
    browColor: "#f7e6ce",
    browLine: "#8a4f22",
    snoutColor: "#fbf3e6",
    mouthLine: "#573725",
    mouthInterior: "#6f3a36",
    tongueColor: "#db7976",
    eyes: [
      { nx: 0.484, nz: 0.691, rx: 0.144, rz: 0.100, tilt: -0.14 },
      { nx: 0.703, nz: 0.731, rx: 0.112, rz: 0.090, tilt: -0.14 },
    ],
    mouth: { nx: 0.635, nz: 0.548, rx: 0.105, rz: 0.056 },
  },
};

/**
 * Pixel-calibrated dynamic eye-gaze and independent eyebrow rigs (in normalized
 * torso sprite coordinates: nx 0..1 left-to-right, nz 0..1 bottom-to-top).
 */
export const FACE_RIG_PROFILES = {
  bluey: {
    style: "bluey",
    scleraTop: "#ffffff",
    scleraBot: "#fefefe",
    pupilColor: "#06070c",
    catchlight: false,
    browFill: "#f5df9c",
    browStroke: "#96825f",
    lidColor: "#48527a",
    lidLine: "#23253e",
    cheekLidColor: "#88c7f2",
    eyes: [
      {
        side: "near",
        nx: 0.403,
        nz: 0.603,
        rx: 0.125,
        rz: 0.099,
        tilt: 0.05,
        pupilRx: 0.036,
        pupilRz: 0.040,
        travelX: 0.068,
        travelZ: 0.044,
      },
      {
        side: "far",
        nx: 0.680,
        nz: 0.657,
        rx: 0.090,
        rz: 0.058,
        tilt: 0.03,
        clipBottomY: 0.77,
        pupilRx: 0.035,
        pupilRz: 0.038,
        travelX: 0.046,
        travelZ: 0.030,
      },
    ],
    brows: [
      {
        side: "near",
        nx: 0.354,
        nz: 0.788,
        rx: 0.106,
        rz: 0.037,
        baseTilt: -0.24,
        liftSpan: 0.022,
        maskTop: "#f3ce74",
        maskBotLeft: "#424268",
        maskBotRight: "#88c7f2",
        maskSplitX: 0.42,
        hairlineColor: "#252740",
      },
      {
        side: "far",
        nx: 0.692,
        nz: 0.788,
        rx: 0.094,
        rz: 0.035,
        baseTilt: 0.24,
        liftSpan: 0.021,
        maskTop: "#f3ce74",
        maskBotLeft: "#88c7f2",
        maskBotRight: "#424268",
        maskSplitX: -0.32,
        hairlineColor: "#252740",
      },
    ],
  },
  bambang: {
    style: "tapered",
    scleraTop: "#fdf4d5",
    scleraBot: "#f6e6ba",
    pupilColor: "#1b1613",
    catchlight: true,
    browFill: "#fae5c8",
    browStroke: "#a4744b",
    lidColor: "#e4ad7d",
    lidLine: "#6d4833",
    cheekLidColor: "#f2caa2",
    eyes: [
      {
        side: "near",
        nx: 0.524,
        nz: 0.662,
        rx: 0.123,
        rz: 0.098,
        tilt: -0.14,
        pupilRx: 0.033,
        pupilRz: 0.048,
        travelX: 0.072,
        travelZ: 0.044,
      },
      {
        side: "far",
        nx: 0.748,
        nz: 0.683,
        rx: 0.097,
        rz: 0.074,
        tilt: -0.14,
        pupilRx: 0.031,
        pupilRz: 0.044,
        travelX: 0.052,
        travelZ: 0.032,
      },
    ],
    brows: [
      {
        side: "near",
        nx: 0.460,
        nz: 0.796,
        rx: 0.082,
        rz: 0.025,
        baseTilt: -0.38,
        liftSpan: 0.032,
        maskColor: "#e6ad7e",
        maskRx: 0.106,
        maskRz: 0.054,
      },
      {
        side: "far",
        nx: 0.693,
        nz: 0.820,
        rx: 0.064,
        rz: 0.021,
        baseTilt: 0.24,
        liftSpan: 0.028,
        maskColor: "#eab181",
        maskRx: 0.084,
        maskRz: 0.036,
      },
    ],
  },
  Oren: {
    style: "tapered",
    scleraTop: "#fdf3d4",
    scleraBot: "#f4e1b4",
    pupilColor: "#181411",
    catchlight: true,
    browFill: "#fcedd6",
    browStroke: "#9c5b28",
    lidColor: "#dc873b",
    lidLine: "#5e3315",
    cheekLidColor: "#efb06c",
    eyes: [
      {
        side: "near",
        nx: 0.484,
        nz: 0.691,
        rx: 0.130,
        rz: 0.092,
        tilt: -0.14,
        pupilRx: 0.034,
        pupilRz: 0.046,
        travelX: 0.074,
        travelZ: 0.040,
      },
      {
        side: "far",
        nx: 0.703,
        nz: 0.731,
        rx: 0.100,
        rz: 0.082,
        tilt: -0.14,
        pupilRx: 0.032,
        pupilRz: 0.042,
        travelX: 0.056,
        travelZ: 0.035,
      },
    ],
    brows: [
      {
        side: "near",
        nx: 0.412,
        nz: 0.814,
        rx: 0.078,
        rz: 0.024,
        baseTilt: -0.44,
        liftSpan: 0.032,
        maskColor: "#d98438",
        maskRx: 0.108,
        maskRz: 0.058,
      },
      {
        side: "far",
        nx: 0.650,
        nz: 0.837,
        rx: 0.064,
        rz: 0.020,
        baseTilt: 0.18,
        liftSpan: 0.028,
        maskColor: "#d48138",
        maskRx: 0.088,
        maskRz: 0.038,
      },
    ],
  },
};

export function resolveExpressionProfile(charConfig) {
  if (!charConfig) return null;
  if (charConfig.expressionRig) return charConfig.expressionRig;
  return PACK_EXPRESSION_PROFILES[charConfig.id] || null;
}

export function resolveFaceRigProfile(charConfig) {
  if (!charConfig) return null;
  if (charConfig.faceRig) return charConfig.faceRig;
  return FACE_RIG_PROFILES[charConfig.id] || null;
}

/**
 * Projects a normalized torso coordinate `(nx, nz)` through the exact 5-bone
 * skinning weights used by `drawMeshTorso` so eyes, pupils, brows, and mouths
 * stay locked to the deformed sprite without drift.
 */
export function sampleTorsoSurfacePoint(R, nx, nz) {
  const h = nz;
  let xLocal = R.torso_x0 + nx * R.tw;
  const ffdSkew = R.ffdSkew || 0;
  const ffdBend = R.ffdBend || 0;
  const ffdBulge = R.ffdBulge || 0;
  let ffdSlopeAng = 0;
  if (Math.abs(ffdSkew) > 1e-4 || Math.abs(ffdBend) > 1e-4 || Math.abs(ffdBulge) > 1e-4) {
    const xCenter = 0.5 * (R.torso_x0 + R.torso_x1);
    const bulgeScale = 1 + ffdBulge * Math.sin(Math.PI * h);
    xLocal = xCenter + (xLocal - xCenter) * bulgeScale;
    xLocal += (ffdSkew * h + ffdBend * 4 * h * (1 - h)) * R.tw;
    // Local tangent rotation induced by FFD shear/bend along vertical axis
    const dxdh = (ffdSkew + ffdBend * 4 * (1 - 2 * h)) * R.tw;
    ffdSlopeAng = Math.atan2(dxdh, Math.max(0.1, R.th));
  }
  if (Math.abs(R.turnTwist || 0) > 1e-4) {
    const upperBlend = smoothstep(0.18, 0.78, h);
    xLocal += (R.turnHipLagX || 0) + ((R.turnHeadLeadX || 0) - (R.turnHipLagX || 0)) * upperBlend;
  }
  const z = R.torso_z0 + h * R.th;
  const spine = smoothstep(0.12, 0.36, h);
  const chest = smoothstep(0.32, 0.56, h);
  const head = smoothstep(0.54, 0.74, h);
  const ear = smoothstep(0.78, 0.94, h) * 0.4;
  const weights = [1 - spine, spine - chest, chest - head, head - ear, ear];
  const matrices = [R.M_hip, R.M_spine, R.M_chest, R.M_head, R.M_ear];
  const angles = [R.a_hip, R.a_spine, R.a_chest, R.a_head, R.a_ear];

  let wxPos = 0;
  let wzPos = 0;
  let ang = 0;
  for (let i = 0; i < 5; i++) {
    const q = matTransform(matrices[i], xLocal, z);
    wxPos += weights[i] * q[0];
    wzPos += weights[i] * q[1];
    ang += weights[i] * angles[i];
  }
  return { wxPos, wzPos, ang: ang + ffdSlopeAng * 0.75 };
}

function drawDynamicEyes(ctx, { faceRig, faceState, R, projectors, u }) {
  const { PPU, wx, wz } = projectors;
  const gazeX = faceState.gazeX || 0;
  const gazeY = faceState.gazeY || 0;
  const lids = faceState.lids || { upper: 0, lower: 0, tilt: 0, asym: 0, pupilScale: 1, closedHappy: false };
  const pupilScale = lids.pupilScale ?? 1.0;

  for (const eye of faceRig.eyes) {
    const sample = sampleTorsoSurfacePoint(R, eye.nx, eye.nz);
    const ex = wx(sample.wxPos);
    const ey = wz(sample.wzPos);
    const rx = eye.rx * R.tw * PPU;
    const ry = eye.rz * R.th * PPU;
    const eyeTilt = eye.tilt || 0;

    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(sample.ang + eyeTilt);
    ctx.scale(R.sx, R.sz);

    // Clip tightly INSIDE the sprite's original dark eye outline so the illustrated outline stays crisp
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();

    if (Number.isFinite(eye.clipBottomY)) {
      ctx.beginPath();
      ctx.rect(-rx * 1.4, -ry * 1.4, rx * 2.8, ry * (1.4 + eye.clipBottomY));
      ctx.clip();
    }

    // Special expression: Tertawa (happy closed eyes with fur fill + crisp upward ∩ arc)
    if (lids.closedHappy && faceRig.lidColor) {
      ctx.rotate(-eyeTilt);
      ctx.fillStyle = faceRig.lidColor;
      ctx.fillRect(-rx * 1.5, -ry * 1.5, rx * 3.0, ry * 3.0);

      ctx.beginPath();
      ctx.moveTo(-rx * 0.72, ry * 0.16);
      ctx.quadraticCurveTo(0, -ry * 0.34, rx * 0.72, ry * 0.16);
      ctx.strokeStyle = faceRig.lidLine || "#23253e";
      ctx.lineWidth = Math.max(1.8, 0.032 * u);
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // Repaint clean sclera to erase the static baked pupil
    if (faceRig.scleraTop !== faceRig.scleraBot) {
      const grad = ctx.createLinearGradient(0, -ry, 0, ry);
      grad.addColorStop(0, faceRig.scleraTop);
      grad.addColorStop(1, faceRig.scleraBot);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = faceRig.scleraTop;
    }
    ctx.fillRect(-rx * 1.25, -ry * 1.25, rx * 2.5, ry * 2.5);

    // Per-eye eyelid amount (supports subtle horizontal asymmetry on `Curiga`, and balances
    // snout-clipped far eyes like Bluey's so both eyes show equal crisp white crescents!)
    const asymDelta = (lids.asym || 0) * (eye.side === "far" ? -0.5 : 0.5);
    const clipBalance = Number.isFinite(eye.clipBottomY) ? -0.07 : 0;
    const upperAmt = Math.max(0, Math.min(0.62, (lids.upper || 0) + asymDelta + clipBalance));

    // Compute animated pupil position inside sclera
    const maxPx = eye.travelX * R.tw * PPU;
    const maxPy = eye.travelZ * R.th * PPU;
    const px = gazeX * maxPx;
    const pRx = eye.pupilRx * R.tw * PPU * pupilScale;
    const pRy = eye.pupilRz * R.th * PPU * pupilScale;

    // When upper lid is active (Setengah terpejam / Curiga / Sedih / Marah), seat the pupil
    // cleanly in the open lower window right under the lid crease (never awkwardly chopped!)
    const lidEdgeY = -ry + upperAmt * 1.90 * ry;
    let py = -gazeY * maxPy;
    if (upperAmt > 0.18) {
      const minCleanPy = lidEdgeY + pRy * 0.38;
      py = Math.min(ry * 0.48, Math.max(py, minCleanPy));
    }

    // Slight perspective narrowing when looking toward the far edge of the eye
    const edgeSquash = 1 - 0.10 * Math.abs(gazeX);
    ctx.beginPath();
    ctx.ellipse(px, py, pRx * edgeSquash, pRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = faceRig.pupilColor;
    ctx.fill();

    // Subtle warm catchlight sparkle on illustrated storybook characters (Bambang / Oren)
    if (faceRig.catchlight) {
      ctx.beginPath();
      ctx.ellipse(
        px - pRx * 0.24,
        py - pRy * 0.26,
        Math.max(1.1, pRx * 0.24),
        Math.max(1.1, pRy * 0.20),
        -0.3,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = "rgba(255, 252, 240, 0.72)";
      ctx.fill();
    }

    // Crisp head-aligned upper eyelid (counter-rotated by -eyeTilt so Setengah terpejam & Curiga
    // are 100% level & parallel across both eyes — NEVER crooked/drunk! Zero lower-lid bar!)
    if (upperAmt > 0.04 && faceRig.lidColor) {
      ctx.rotate(-eyeTilt);
      const sideSign = eye.side === "far" ? -1 : 1;
      const tiltSlope = (lids.tilt || 0) * sideSign * ry * 0.95;
      const edgeY = -ry + upperAmt * 1.90 * ry;
      const yLeft = edgeY - tiltSlope;
      const yRight = edgeY + tiltSlope;
      // Subtle clean natural arc (level & crisp on Setengah terpejam/Curiga, clean wedge on Sedih/Marah)
      const yMid = edgeY + (Math.abs(lids.tilt || 0) < 0.05 ? ry * 0.04 : 0);

      ctx.beginPath();
      ctx.moveTo(-rx * 1.5, -ry * 1.5);
      ctx.lineTo(rx * 1.5, -ry * 1.5);
      ctx.lineTo(rx * 1.5, yRight);
      ctx.quadraticCurveTo(0, yMid, -rx * 1.5, yLeft);
      ctx.closePath();
      ctx.fillStyle = faceRig.lidColor;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-rx * 1.4, yLeft);
      ctx.quadraticCurveTo(0, yMid, rx * 1.4, yRight);
      ctx.strokeStyle = faceRig.lidLine || "#23253e";
      ctx.lineWidth = Math.max(1.5, 0.028 * u);
      ctx.lineCap = "round";
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawDynamicEyebrows(ctx, { faceRig, faceState, R, projectors, u }) {
  const { PPU, wx, wz } = projectors;
  const browsState = faceState.brows;
  if (!browsState || !Array.isArray(faceRig.brows)) return;

  for (const brow of faceRig.brows) {
    const isNear = brow.side === "near";
    const lift = isNear ? browsState.nearLift : browsState.farLift;
    const tiltDelta = isNear ? browsState.nearTilt : browsState.farTilt;
    const arch = browsState.arch || 0;

    // 1. Mask out the static baked eyebrow at its rest coordinate on the sprite
    const restSample = sampleTorsoSurfacePoint(R, brow.nx, brow.nz - 0.002);
    const rxRest = wx(restSample.wxPos);
    const ryRest = wz(restSample.wzPos);

    ctx.save();
    ctx.translate(rxRest, ryRest);
    ctx.rotate(restSample.ang + brow.baseTilt);
    ctx.scale(R.sx, R.sz);

    if (faceRig.style === "bluey") {
      // Precision split patch fully covering Bluey's static pill brow & outline
      const mrX = brow.rx * 1.26 * R.tw * PPU;
      const mrY = brow.rz * 1.56 * R.th * PPU;
      ctx.beginPath();
      ctx.ellipse(0, 0, mrX, mrY, 0, 0, Math.PI * 2);
      ctx.clip();

      const splitPx = (brow.maskSplitX || 0) * mrX;
      ctx.fillStyle = brow.maskBotLeft;
      ctx.fillRect(-mrX * 1.3, -mrY * 1.3, mrX * 1.3 + splitPx, mrY * 2.6);
      ctx.fillStyle = brow.maskBotRight;
      ctx.fillRect(splitPx, -mrY * 1.3, mrX * 1.5 - splitPx, mrY * 2.6);

      // Upper inner-ear yellow band above the head hairline
      const lineY = -mrY * 0.12;
      ctx.fillStyle = brow.maskTop;
      ctx.fillRect(-mrX * 1.3, -mrY * 1.3, mrX * 2.6, mrY * 1.3 + lineY);

      // Crisp dark head-top hairline across the mask
      ctx.beginPath();
      ctx.moveTo(-mrX * 1.2, lineY);
      ctx.lineTo(mrX * 1.2, lineY);
      ctx.strokeStyle = brow.hairlineColor;
      ctx.lineWidth = Math.max(1.6, 0.026 * u);
      ctx.stroke();
    } else {
      // Soft feathered fur-matched patch for Bambang & Oren (melts invisibly even at 2x close-up)
      const mrX = (brow.maskRx || brow.rx * 1.24) * R.tw * PPU;
      const mrY = (brow.maskRz || brow.rz * 1.48) * R.th * PPU;
      ctx.save();
      ctx.scale(1, mrY / Math.max(1, mrX));
      const grad = ctx.createRadialGradient(0, 0, mrX * 0.68, 0, 0, mrX * 1.05);
      grad.addColorStop(0, brow.maskColor);
      grad.addColorStop(0.84, brow.maskColor);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.beginPath();
      ctx.arc(0, 0, mrX * 1.05, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 2. Draw the live animated eyebrow at its lifted, tilted, arched pose
    const liveNz = brow.nz + lift * (brow.liftSpan || 0.032);
    const liveNx = brow.nx + (isNear ? -0.004 : 0.004) * lift;
    const liveSample = sampleTorsoSurfacePoint(R, liveNx, liveNz);
    const lx = wx(liveSample.wxPos);
    const ly = wz(liveSample.wzPos);
    const bw = brow.rx * R.tw * PPU;
    const bh = brow.rz * R.th * PPU;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(liveSample.ang + brow.baseTilt + tiltDelta);
    ctx.scale(R.sx, R.sz);

    if (faceRig.style === "bluey") {
      // Iconic Bluey floating rounded pill eyebrow with subtle arch deformation
      const archCurve = arch * bh * 0.42;
      ctx.beginPath();
      ctx.moveTo(-bw, 0);
      ctx.bezierCurveTo(-bw, -bh - archCurve, bw, -bh - archCurve, bw, 0);
      ctx.bezierCurveTo(bw, bh - archCurve * 0.45, -bw, bh - archCurve * 0.45, -bw, 0);
      ctx.closePath();
      ctx.fillStyle = faceRig.browFill;
      ctx.fill();
      ctx.strokeStyle = faceRig.browStroke;
      ctx.lineWidth = Math.max(1.8, 0.032 * u);
      ctx.lineJoin = "round";
      ctx.stroke();
    } else {
      // Soft illustrated tapered cartoon brow for Bambang & Oren
      const archCurve = (0.35 + 0.55 * arch) * bh;
      ctx.beginPath();
      ctx.moveTo(-bw, bh * 0.25);
      ctx.quadraticCurveTo(0, -bh * 1.15 - archCurve, bw, bh * 0.10);
      ctx.quadraticCurveTo(bw * 1.06, bh * 0.65, bw * 0.72, bh * 0.78);
      ctx.quadraticCurveTo(0, -bh * 0.05 - archCurve * 0.5, -bw * 0.72, bh * 0.88);
      ctx.quadraticCurveTo(-bw * 1.08, bh * 0.72, -bw, bh * 0.25);
      ctx.closePath();
      ctx.fillStyle = faceRig.browFill;
      ctx.fill();
      ctx.strokeStyle = faceRig.browStroke;
      ctx.lineWidth = Math.max(1.1, 0.019 * u);
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Draws dynamic moving eyes, independent animated eyebrows, fur-matched blink
 * lids, and snout-matched animated mouths over the skinned torso/head.
 */
export function drawProceduralExpressionOverlay(
  ctx,
  { charConfig, images, pathState, R, projectors, exprKey, torsoImgKey = null, faceState = null, t = 0 },
) {
  if (pathState?.view === "back" && images.torso_back) return;
  if (pathState?.view === "front" && images.torso_front) return;

  const { PPU, wx, wz } = projectors;
  const u = PPU * (R.tw / 1.85);

  const turnBlink = pathState?.turn?.blinkPhase;
  const autoBlink = faceState?.autoBlink || null;
  const activeBlink = turnBlink || autoBlink;
  const effectiveExpr =
    activeBlink === "blink"
      ? "torso_blink"
      : activeBlink === "halfblink"
        ? "torso_halfblink"
        : exprKey;

  const resolvedKey = torsoImgKey || exprKey;
  const faceRig = faceState?.enabled ? resolveFaceRigProfile(charConfig) : null;

  // A. Dynamic Eyes (moving pupils + crisp 8-expression lids + Tertawa closed arcs)
  const eyesClosed =
    effectiveExpr === "torso_blink" ||
    effectiveExpr === "torso_halfblink" ||
    resolvedKey === "torso_blink" ||
    resolvedKey === "torso_halfblink" ||
    (resolvedKey === "torso_laugh" && Boolean(images.torso_laugh));

  if (faceRig && !eyesClosed) {
    drawDynamicEyes(ctx, { faceRig, faceState, R, projectors, u });
  }

  // B. Dynamic Independent Eyebrows (also active on Bluey's laugh/blink so brows stay alive!)
  if (faceRig) {
    drawDynamicEyebrows(ctx, { faceRig, faceState, R, projectors, u });
  }

  // C. Single-sprite procedural blink lids & animated mouths (yields if pack ships real PNGs like Bluey)
  if (images[effectiveExpr] && effectiveExpr !== "torso_smile") return;
  const profile = resolveExpressionProfile(charConfig);
  if (!profile) return;

  const activeMood = faceState?.enabled ? faceState.mood : null;
  const isSilentSmileOrCalm = effectiveExpr === "torso_smile" || effectiveExpr === "torso_calm";
  const isHalfClosedSmile =
    effectiveExpr === "torso_smile" && (activeMood === "warm" || activeMood === "relaxed");
  const isLaughMouth = effectiveExpr === "torso_laugh" || (isSilentSmileOrCalm && activeMood === "laugh");
  const isSurprisedO = isSilentSmileOrCalm && activeMood === "surprised";
  const isAngryMouth = isSilentSmileOrCalm && activeMood === "angry";
  const isSkepticalMouth = isSilentSmileOrCalm && activeMood === "skeptical";

  if (
    !effectiveExpr ||
    (effectiveExpr === "torso_smile" && !isHalfClosedSmile && !isLaughMouth && !isSurprisedO && !isAngryMouth && !isSkepticalMouth) ||
    effectiveExpr === "torso_grin_ee"
  ) {
    return;
  }

  // 1. Fur-matched blink lids (`torso_blink` / brief `torso_halfblink`)
  const lidMode =
    effectiveExpr === "torso_blink"
      ? "full"
      : effectiveExpr === "torso_halfblink"
        ? "half"
        : null;

  if (lidMode) {
    for (const eye of profile.eyes) {
      const sample = sampleTorsoSurfacePoint(R, eye.nx, eye.nz);
      const ex = wx(sample.wxPos);
      const ey = wz(sample.wzPos);
      const rx = eye.rx * R.tw * PPU;
      const ry = eye.rz * R.th * PPU;

      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(sample.ang + (eye.tilt || 0));
      ctx.scale(R.sx, R.sz);

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();

      if (lidMode === "full") {
        ctx.fillStyle = profile.lidColor;
        ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
        ctx.beginPath();
        ctx.moveTo(-rx * 0.85, ry * 0.14);
        ctx.quadraticCurveTo(0, ry * 0.36, rx * 0.85, ry * 0.14);
        ctx.strokeStyle = profile.lidLine;
        ctx.lineWidth = 0.036 * u;
        ctx.lineCap = "round";
        ctx.stroke();
      } else if (lidMode === "half") {
        const lidBot = -ry * 0.24;
        ctx.fillStyle = profile.lidColor;
        ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 1.2 + lidBot);
        ctx.beginPath();
        ctx.moveTo(-rx * 1.05, lidBot);
        ctx.quadraticCurveTo(0, lidBot + ry * 0.16, rx * 1.05, lidBot);
        ctx.strokeStyle = profile.lidLine;
        ctx.lineWidth = 0.032 * u;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 2. Crisp 8-expression mouth overlays matching the Bluey sprite chart
  if (
    isHalfClosedSmile ||
    isLaughMouth ||
    isSurprisedO ||
    isAngryMouth ||
    isSkepticalMouth ||
    effectiveExpr === "torso_worried" ||
    effectiveExpr === "torso_calm" ||
    effectiveExpr === "torso_halfblink" ||
    effectiveExpr === "torso_talk" ||
    effectiveExpr === "torso_talk_mid"
  ) {
    const m = profile.mouth;
    const sample = sampleTorsoSurfacePoint(R, m.nx, m.nz);
    const mx = wx(sample.wxPos);
    const my = wz(sample.wzPos);
    const rx = m.rx * R.tw * PPU;
    const ry = m.rz * R.th * PPU;

    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(sample.ang);
    ctx.scale(R.sx, R.sz);

    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.18, ry * 1.24, 0, 0, Math.PI * 2);
    ctx.fillStyle = profile.snoutColor;
    ctx.fill();

    ctx.strokeStyle = profile.mouthLine;
    ctx.lineWidth = Math.max(1.4, 0.028 * u);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (effectiveExpr === "torso_worried") {
      // Sedih: clean sad downward arc ⌒
      ctx.beginPath();
      ctx.moveTo(-rx * 0.56, ry * 0.24);
      ctx.quadraticCurveTo(0, -ry * 0.24, rx * 0.56, ry * 0.20);
      ctx.stroke();
    } else if (isSurprisedO) {
      // Kaget: crisp small vertical oval open "O" with coral tongue
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.06, rx * 0.32, ry * 0.52, 0, 0, Math.PI * 2);
      ctx.fillStyle = profile.mouthInterior;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.40, rx * 0.26, ry * 0.28, 0, 0, Math.PI * 2);
      ctx.fillStyle = profile.tongueColor;
      ctx.fill();
      ctx.restore();
      ctx.stroke();
    } else if (isAngryMouth) {
      // Marah: clean clenched horizontal white-teeth grin bar
      ctx.beginPath();
      ctx.moveTo(-rx * 0.58, -ry * 0.08);
      ctx.quadraticCurveTo(0, -ry * 0.14, rx * 0.60, -ry * 0.08);
      ctx.quadraticCurveTo(rx * 0.54, ry * 0.26, 0, ry * 0.28);
      ctx.quadraticCurveTo(-rx * 0.54, ry * 0.26, -rx * 0.58, -ry * 0.08);
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.stroke();
    } else if (isSkepticalMouth) {
      // Curiga: flat wavy skeptical horizontal mouth
      ctx.beginPath();
      ctx.moveTo(-rx * 0.58, ry * 0.06);
      ctx.quadraticCurveTo(-rx * 0.12, -ry * 0.08, rx * 0.58, ry * 0.02);
      ctx.stroke();
    } else if (isHalfClosedSmile) {
      // Setengah terpejam: happy curved D-smile with crisp white upper teeth bar + warm dark interior
      ctx.beginPath();
      ctx.moveTo(-rx * 0.58, -ry * 0.08);
      ctx.quadraticCurveTo(0, ry * 0.04, rx * 0.62, -ry * 0.16);
      ctx.quadraticCurveTo(rx * 0.44, ry * 0.52, -rx * 0.04, ry * 0.46);
      ctx.quadraticCurveTo(-rx * 0.50, ry * 0.38, -rx * 0.58, -ry * 0.08);
      ctx.closePath();
      ctx.fillStyle = profile.mouthInterior;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-rx * 0.68, -ry * 0.22, rx * 1.40, ry * 0.30);
      ctx.restore();
      ctx.stroke();
    } else if (isLaughMouth) {
      // Tertawa: big joyful open laugh mouth with crisp white upper teeth + warm pink tongue
      ctx.beginPath();
      ctx.moveTo(-rx * 0.66, -ry * 0.14);
      ctx.quadraticCurveTo(0, -ry * 0.04, rx * 0.70, -ry * 0.20);
      ctx.quadraticCurveTo(rx * 0.50, ry * 0.78, -rx * 0.06, ry * 0.74);
      ctx.quadraticCurveTo(-rx * 0.58, ry * 0.56, -rx * 0.66, -ry * 0.14);
      ctx.closePath();
      ctx.fillStyle = profile.mouthInterior;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-rx * 0.72, -ry * 0.26, rx * 1.48, ry * 0.34);
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.64, rx * 0.46, ry * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = profile.tongueColor;
      ctx.fill();
      ctx.restore();
      ctx.stroke();
    } else if (effectiveExpr === "torso_calm" || effectiveExpr === "torso_halfblink") {
      // Netral: calm gentle horizontal curve
      ctx.beginPath();
      ctx.moveTo(-rx * 0.56, ry * 0.02);
      ctx.quadraticCurveTo(0, ry * 0.14, rx * 0.58, -ry * 0.06);
      ctx.stroke();
    } else {
      // Articulated Bluey-style talking mouth with clean white upper teeth strip + warm tongue
      const syllable =
        faceState?.enabled && faceState.speechOpen > 0
          ? faceState.speechOpen
          : 0.5 * Math.abs(Math.sin(t * 10.5)) + 0.5 * Math.abs(Math.sin(t * 16.2 + 0.8));
      const openAmt = 0.24 + 0.76 * syllable;
      const hOpen = ry * (0.26 + 0.66 * openAmt);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.64, -ry * 0.16);
      ctx.quadraticCurveTo(0, -ry * 0.06, rx * 0.68, -ry * 0.20);
      ctx.quadraticCurveTo(rx * 0.42, hOpen, -rx * 0.10, hOpen * 0.90);
      ctx.quadraticCurveTo(-rx * 0.56, hOpen * 0.58, -rx * 0.64, -ry * 0.16);
      ctx.closePath();
      ctx.fillStyle = profile.mouthInterior;
      ctx.fill();

      ctx.save();
      ctx.clip();
      // Crisp Bluey-style white upper teeth strip
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-rx * 0.68, -ry * 0.26, rx * 1.40, Math.max(2.0, hOpen * 0.36));
      ctx.beginPath();
      ctx.moveTo(-rx * 0.66, -ry * 0.26 + Math.max(2.0, hOpen * 0.36));
      ctx.lineTo(rx * 0.72, -ry * 0.26 + Math.max(2.0, hOpen * 0.36));
      ctx.strokeStyle = profile.mouthLine;
      ctx.lineWidth = Math.max(1.0, 0.016 * u);
      ctx.stroke();

      if (openAmt > 0.50) {
        ctx.beginPath();
        ctx.ellipse(0, hOpen * 0.74, rx * 0.40, hOpen * 0.44, 0, 0, Math.PI * 2);
        ctx.fillStyle = profile.tongueColor;
        ctx.fill();
      }
      ctx.restore();
      ctx.stroke();
    }

    ctx.restore();
  }
}
