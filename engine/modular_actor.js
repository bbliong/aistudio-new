/**
 * Canvas 2D renderer for modular full-rig character packs (`rigMode: "modular_full"`,
 * e.g. Bambang's v2 `full-rig` with headless torso, collar_bell, separated head/ears,
 * separated facial expression layers, and pose-adaptive limbs & tail).
 */
import { matTransform, smoothstep } from "./math.js";
import { drawCompositeJaw } from "./composite_jaw.js";
import {
  buildSmoothArmStrip,
  detectModularActivity,
  getModularHeadMetrics,
  resolveCompositeHeadRenderPlan,
  resolveModularLayout,
  selectModularFaceSprites,
  selectModularHeadSprite,
  selectModularPoseSprites,
} from "./modular_rig.js";
import { drawMeshVerticalChain, drawSkinnedVerticalChain } from "./skinning.js";

function drawTexturedTriangle(ctx, img, src, dst) {
  const [s0, s1, s2] = src;
  const [p0, p1, p2] = dst;
  const ux = s1[0] - s0[0];
  const uy = s1[1] - s0[1];
  const vx = s2[0] - s0[0];
  const vy = s2[1] - s0[1];
  const det = ux * vy - uy * vx;
  if (Math.abs(det) < 1e-8) return;

  const dx1 = p1[0] - p0[0];
  const dx2 = p2[0] - p0[0];
  const dy1 = p1[1] - p0[1];
  const dy2 = p2[1] - p0[1];
  const a = (dx1 * vy - dx2 * uy) / det;
  const c = (dx2 * ux - dx1 * vx) / det;
  const b = (dy1 * vy - dy2 * uy) / det;
  const d = (dy2 * ux - dy1 * vx) / det;

  const m = ctx.getTransform();
  const bleed = 0.8 / Math.max(1, Math.hypot(m.a, m.b));
  const winding = Math.sign(dx1 * dy2 - dy1 * dx2) || 1;
  const normal = (pa, pb) => {
    const dx = pb[0] - pa[0];
    const dy = pb[1] - pa[1];
    const len = Math.max(1e-8, Math.hypot(dx, dy));
    return [(winding * dy) / len, (-winding * dx) / len];
  };

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const p = dst[i];
    const n0 = normal(dst[(i + 2) % 3], p);
    const n1 = normal(p, dst[(i + 1) % 3]);
    const factor = bleed / Math.max(1e-8, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    const x = p[0] + (n0[0] + n1[0]) * factor;
    const y = p[1] + (n0[1] + n1[1]) * factor;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, p0[0] - a * s0[0] - c * s0[1], p0[1] - b * s0[0] - d * s0[1]);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * Skins a vertical arm sprite (`v = 0` shoulder top -> `v = 1` paw bottom) cleanly
 * along a 3-bone horizontal FK arm chain (`M_an_u/f/h` or `M_af_u/f/h`) so elbows
 * bend smoothly without inner-corner kinks and paws land on the hand bone.
 */
function drawVerticalArmAlongChain(
  ctx,
  img,
  { wx, wz, shX, shZ, armLen, halfThick, isNear, M0, M1, M2, sx, sz, slices = 28, uMin = 0 },
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const { left, right } = buildSmoothArmStrip({
    shX,
    shZ,
    armLen,
    halfThick,
    isNear,
    M0,
    M1,
    M2,
    sx,
    sz,
    slices,
  });
  const rows = left.map((lPt, i) => {
    const rPt = right[i];
    return [
      [wx(lPt[0]), wz(lPt[1])],
      [wx(rPt[0]), wz(rPt[1])],
    ];
  });

  for (let i = 0; i < slices; i++) {
    const v0 = i / slices;
    const v1 = (i + 1) / slices;
    if (v1 <= uMin) continue;
    const s0 = [0, v0 * ih];
    const s1 = [iw, v0 * ih];
    const s2 = [iw, v1 * ih];
    const s3 = [0, v1 * ih];
    ctx.save();
    if (uMin > 0) ctx.globalAlpha *= smoothstep(uMin, uMin + 0.12, v1);
    drawTexturedTriangle(ctx, img, [s0, s1, s2], [rows[i][0], rows[i][1], rows[i + 1][1]]);
    drawTexturedTriangle(ctx, img, [s0, s2, s3], [rows[i][0], rows[i + 1][1], rows[i + 1][0]]);
    ctx.restore();
  }
}

/**
 * Skins a headless torso sprite smoothly across hip -> spine -> chest bones with FFD
 * volume bulge, shear lean, and turnaround twist.
 */
function drawHeadlessTorsoMesh(ctx, img, { R, wx, wz, x0, x1, z0, z1, slices = 34 }) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const twist = R.turnTwist || 0;
  const headLead = R.turnHeadLeadX || 0;
  const hipLag = R.turnHipLagX || 0;
  const hasTurn = Math.abs(twist) > 1e-4;
  const ffdSkew = R.ffdSkew || 0;
  const ffdBend = R.ffdBend || 0;
  const ffdBulge = R.ffdBulge || 0;
  const hasFfd = Math.abs(ffdSkew) > 1e-4 || Math.abs(ffdBend) > 1e-4 || Math.abs(ffdBulge) > 1e-4;
  const xCenter = 0.5 * (x0 + x1);
  const wSpan = x1 - x0;
  const hSpan = z1 - z0;

  const sample = (v, u) => {
    const h = 1 - v;
    const hEnv = (h * hSpan) / Math.max(0.1, R.th || 3.1);
    let xLocal = x0 + u * wSpan;
    if (hasFfd) {
      const bulgeScale = 1 + ffdBulge * Math.sin(Math.PI * h);
      xLocal = xCenter + (xLocal - xCenter) * bulgeScale;
      xLocal += (ffdSkew * hEnv + ffdBend * 4 * hEnv * (1 - hEnv)) * R.tw;
    }
    if (hasTurn) {
      const upperBlend = smoothstep(0.18, 0.85, h);
      xLocal += hipLag + (headLead - hipLag) * upperBlend * 0.65;
    }
    const z = z1 - v * hSpan;
    const spine = smoothstep(0.14, 0.48, h);
    const chest = smoothstep(0.45, 0.84, h);
    const w0 = 1 - spine;
    const w1 = spine - chest;
    const w2 = chest;
    const p0 = matTransform(R.M_hip, xLocal, z);
    const p1 = matTransform(R.M_spine, xLocal, z);
    const p2 = matTransform(R.M_chest, xLocal, z);
    return [
      wx(w0 * p0[0] + w1 * p1[0] + w2 * p2[0]),
      wz(w0 * p0[1] + w1 * p1[1] + w2 * p2[1]),
    ];
  };

  const rows = [];
  for (let i = 0; i <= slices; i++) {
    const v = i / slices;
    rows.push([sample(v, 0), sample(v, 1)]);
  }
  for (let i = 0; i < slices; i++) {
    const v0 = i / slices;
    const v1 = (i + 1) / slices;
    const s0 = [0, v0 * ih];
    const s1 = [iw, v0 * ih];
    const s2 = [iw, v1 * ih];
    const s3 = [0, v1 * ih];
    drawTexturedTriangle(ctx, img, [s0, s1, s2], [rows[i][0], rows[i][1], rows[i + 1][1]]);
    drawTexturedTriangle(ctx, img, [s0, s2, s3], [rows[i][0], rows[i + 1][1], rows[i + 1][0]]);
  }
}

function drawCornerEyelashes(ctx, { rx, ry, outDir, yLid, xRim, closedBlink, strokeColor }) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1.2, rx * 0.095);
  ctx.lineCap = "round";

  const x0 = closedBlink ? outDir * rx * 0.84 : xRim;
  const y0 = closedBlink ? ry * 0.04 : yLid;

  // Primary delicate outer-corner Bluey-style lash flick
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(
    x0 + outDir * rx * 0.14,
    y0 - ry * 0.03,
    x0 + outDir * rx * 0.26,
    y0 - ry * 0.14,
  );
  ctx.stroke();

  // Subtle shorter secondary flick just below
  ctx.lineWidth = Math.max(1.0, rx * 0.08);
  ctx.beginPath();
  ctx.moveTo(x0 * 0.97, y0 + ry * 0.15);
  ctx.quadraticCurveTo(
    x0 + outDir * rx * 0.10,
    y0 + ry * 0.13,
    x0 + outDir * rx * 0.19,
    y0 + ry * 0.04,
  );
  ctx.stroke();
  ctx.restore();
}

function drawSoftCompositeCheekBlush(ctx, { headDw, headDh, eyeCfg, faceState, exprKey }) {
  if (!eyeCfg?.nearOval || !eyeCfg?.farOval) return;
  const mood = faceState?.enabled ? faceState.mood : null;
  if (mood === "angry" || mood === "sad" || mood === "crying" || exprKey === "torso_sad" || exprKey === "torso_angry") {
    return;
  }
  const warmMood = mood === "happy" || mood === "shy" || mood === "warm" || mood === "laugh" || exprKey === "torso_laugh";
  const alpha = warmMood ? 0.34 : 0.22;

  for (const [side, ov] of [["near", eyeCfg.nearOval], ["far", eyeCfg.farOval]]) {
    const outDir = side === "far" ? 1 : -1;
    const rx = ov.ru * headDw * 0.82;
    const ry = ov.rv * headDh * 0.40;
    const cx = (ov.u - 0.5) * headDw + outDir * (ov.ru * headDw) * 0.28;
    const cy = (ov.v - 0.5) * headDh + (ov.rv * headDh) * 1.12;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / Math.max(1e-4, rx));
    const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    grad.addColorStop(0, `rgba(244, 134, 150, ${alpha})`);
    grad.addColorStop(0.6, `rgba(244, 134, 150, ${(alpha * 0.55).toFixed(3)})`);
    grad.addColorStop(1, "rgba(244, 134, 150, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Overlays live moving pupils + clean head-aligned upper eyelids inside the two
 * illustrated eye ovals of `eyes_normal.png` while preserving its crisp dark outlines.
 */
function drawModularDynamicEyesOverlay(ctx, { eyeW, eyeH, eyeCfg, faceState, forcedUpperLid = 0, eyelashes = false }) {
  const gazeX = faceState?.gazeX || 0;
  const gazeY = faceState?.gazeY || 0;
  const lids = faceState?.lids || { upper: 0, tilt: 0, asym: 0, pupilScale: 1 };
  const pupilScale = lids.pupilScale ?? 1.0;

  const ovals = [
    { side: "near", ...eyeCfg.nearOval },
    { side: "far", ...eyeCfg.farOval },
  ];

  for (const oval of ovals) {
    const outDir = oval.side === "far" ? 1 : -1;
    const cx = (oval.u - 0.5) * eyeW;
    const cy = (oval.v - 0.5) * eyeH;
    const rx = oval.ru * eyeW;
    const ry = oval.rv * eyeH;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(oval.tilt || 0);

    if (forcedUpperLid >= 1) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.04, ry * 1.04, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = eyeCfg.lidColor || "#e6af80";
      ctx.fillRect(-rx * 1.25, -ry * 1.25, rx * 2.5, ry * 2.5);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.85, ry * 0.04);
      ctx.quadraticCurveTo(0, ry * 0.34, rx * 0.85, ry * 0.04);
      ctx.strokeStyle = eyeCfg.lidLine || eyeCfg.pupilColor || "#1b1613";
      ctx.lineWidth = Math.max(1.8, eyeW * 0.022);
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();

      if (eyelashes) {
        drawCornerEyelashes(ctx, {
          rx,
          ry,
          outDir,
          yLid: ry * 0.04,
          xRim: outDir * rx * 0.84,
          closedBlink: true,
          strokeColor: eyeCfg.pupilColor || "#1b1613",
        });
      }
      ctx.restore();
      continue;
    }

    const asymDelta = (lids.asym || 0) * (oval.side === "far" ? -0.5 : 0.5);
    const upperAmt = Math.max(
      forcedUpperLid,
      Math.max(0, Math.min(0.62, (lids.upper || 0) + asymDelta)),
    );
    const lowerAsymDelta = (lids.lowerAsym || 0) * (oval.side === "far" ? -0.5 : 0.5);
    const lowerAmt = Math.max(0, Math.min(0.55, (lids.lower || 0) + lowerAsymDelta));

    // Clip tightly inside the illustrated sprite's dark eye outline
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();

    // Repaint clean warm cream (or heterochromia per-oval) sclera to erase the static pupil
    const grad = ctx.createLinearGradient(0, -ry, 0, ry);
    grad.addColorStop(0, oval.scleraTop || eyeCfg.scleraTop || "#fdf4d5");
    grad.addColorStop(1, oval.scleraBot || eyeCfg.scleraBot || "#f6e6ba");
    ctx.fillStyle = grad;
    ctx.fillRect(-rx * 1.25, -ry * 1.25, rx * 2.5, ry * 2.5);

    const pRx = oval.pupilRu * eyeW * pupilScale;
    const pRy = oval.pupilRv * eyeH * pupilScale;
    const px = gazeX * oval.travelU * eyeW;
    const lidEdgeY = -ry + upperAmt * 1.88 * ry;
    const lowerEdgeY = ry - lowerAmt * 1.48 * ry;
    let py = -gazeY * oval.travelV * eyeH;
    if (upperAmt > 0.18) {
      py = Math.min(ry * 0.45, Math.max(py, lidEdgeY + pRy * 0.36));
    }
    if (lowerAmt > 0.15) {
      py = Math.max(-ry * 0.45, Math.min(py, lowerEdgeY - pRy * 0.45));
    }

    const edgeSquash = 1 - 0.10 * Math.abs(gazeX);
    ctx.beginPath();
    ctx.ellipse(px, py, pRx * edgeSquash, pRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = eyeCfg.pupilColor || "#1b1613";
    ctx.fill();

    // Subtle storybook catchlight sparkle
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

    // Level head-aligned upper eyelid (counter-rotated by -oval.tilt so lids never slant awkwardly)
    if (upperAmt > 0.04) {
      ctx.rotate(-(oval.tilt || 0));
      const sideSign = oval.side === "far" ? -1 : 1;
      const tiltSlope = (lids.tilt || 0) * sideSign * ry * 0.92;
      const edgeY = -ry + upperAmt * 1.88 * ry;
      const yLeft = edgeY - tiltSlope;
      const yRight = edgeY + tiltSlope;
      const yMid = edgeY + (Math.abs(lids.tilt || 0) < 0.05 ? ry * 0.04 : 0);

      ctx.beginPath();
      ctx.moveTo(-rx * 1.5, -ry * 1.5);
      ctx.lineTo(rx * 1.5, -ry * 1.5);
      ctx.lineTo(rx * 1.5, yRight);
      ctx.quadraticCurveTo(0, yMid, -rx * 1.5, yLeft);
      ctx.closePath();
      ctx.fillStyle = eyeCfg.lidColor || "#e6af80";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-rx * 1.4, yLeft);
      ctx.quadraticCurveTo(0, yMid, rx * 1.4, yRight);
      ctx.strokeStyle = eyeCfg.lidLine || "#6d4833";
      ctx.lineWidth = Math.max(1.6, eyeW * 0.028);
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // Convex upward-curving cheek squint / lower eyelid (Bingo-style micro-expression)
    if (lowerAmt > 0.04) {
      ctx.save();
      if (upperAmt <= 0.04) ctx.rotate(-(oval.tilt || 0));
      const archLift = ry * (0.14 + 0.14 * lowerAmt);
      const yApex = lowerEdgeY - archLift;
      const ySide = lowerEdgeY + ry * 0.10;

      ctx.beginPath();
      ctx.moveTo(-rx * 1.45, ry * 1.5);
      ctx.lineTo(-rx * 1.45, ySide);
      ctx.quadraticCurveTo(0, yApex, rx * 1.45, ySide);
      ctx.lineTo(rx * 1.45, ry * 1.5);
      ctx.closePath();
      ctx.fillStyle = eyeCfg.lidColor || "#e6af80";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-rx * 1.35, ySide);
      ctx.quadraticCurveTo(0, yApex, rx * 1.35, ySide);
      ctx.strokeStyle = eyeCfg.lidLine || "#6d4833";
      ctx.lineWidth = Math.max(1.5, eyeW * 0.025);
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    if (eyelashes) {
      const yLid = upperAmt > 0.04
        ? Math.max(-ry * 0.62, Math.min(ry * 0.22, -ry + upperAmt * 1.88 * ry))
        : -ry * 0.56;
      const xRim = outDir * rx * Math.sqrt(Math.max(0.25, 1 - (yLid / ry) * (yLid / ry)));
      drawCornerEyelashes(ctx, {
        rx,
        ry,
        outDir,
        yLid,
        xRim,
        closedBlink: false,
        strokeColor: eyeCfg.pupilColor || "#1b1613",
      });
    }

    ctx.restore();
  }
}

/**
 * Draws the complete modular head + ears + separated facial expression layers
 * tracked to `R.M_head` & `R.a_ear`.
 */
function drawModularHead(ctx, { charConfig, images, pathState, R, projectors, exprKey, faceState, t }) {
  const { PPU, wx, wz } = projectors;
  const layout = resolveModularLayout(charConfig);
  const headMetrics = getModularHeadMetrics(R, charConfig);
  const faceSpec = selectModularFaceSprites({ exprKey, faceState, pathState, t, dining: R.dining });
  const hasEyelashes = Boolean(charConfig?.profile?.eyelashes);
  const hasFemaleBlush = Boolean(charConfig?.profile?.blush);

  if (layout.head.composite) {
    const eyesCfg = layout.head.eyes;
    const isDynamic = Boolean(eyesCfg?.dynamicComposite);
    const jawRegion = R.dining && layout.head.jawRegion;
    const rawHeadKey = selectModularHeadSprite(jawRegion ? { ...faceSpec, isTalking: false } : faceSpec);
    const targetKey = isDynamic && rawHeadKey === "head_blink" ? "head_smile" : rawHeadKey;
    const img = images[targetKey] || images.head_smile;
    const smileImg = images.head_smile || img;
    const headDw = headMetrics.headW * PPU;
    const headDh = headMetrics.headH * PPU;
    const plan = resolveCompositeHeadRenderPlan({
      headKey: rawHeadKey,
      isDynamic,
      forcedUpperLid: faceSpec.forcedUpperLid,
      imgWidth: img.naturalWidth || img.width,
      imgHeight: img.naturalHeight || img.height,
      smileWidth: smileImg.naturalWidth || smileImg.width,
      smileHeight: smileImg.naturalHeight || smileImg.height,
      headDw,
      headDh,
    });
    ctx.save();
    ctx.translate(wx(headMetrics.headCenter[0]), wz(headMetrics.headCenter[1]));
    ctx.rotate(headMetrics.headAngle);
    ctx.scale(R.sx, R.sz);
    ctx.drawImage(img, plan.drawX, plan.drawY, plan.drawW, plan.drawH);
    if (jawRegion && (plan.effectiveHeadKey === "head_smile" || plan.effectiveHeadKey === "head_laugh")) {
      drawCompositeJaw(ctx, img, plan, jawRegion, faceSpec.jawOpen);
    }
    if (hasFemaleBlush && plan.effectiveHeadKey === "head_smile") {
      drawSoftCompositeCheekBlush(ctx, { headDw, headDh, eyeCfg: eyesCfg, faceState, exprKey });
    }
    if (plan.drawDynamic) {
      drawModularDynamicEyesOverlay(ctx, {
        eyeW: headDw,
        eyeH: headDh,
        eyeCfg: eyesCfg,
        faceState,
        forcedUpperLid: plan.effectiveForcedUpperLid,
        eyelashes: hasEyelashes,
      });
    }
    ctx.restore();
    return;
  }

  const headBaseImg = images[faceSpec.headBaseKey] || images.head_smile;
  if (!headBaseImg) return;

  const baseW = layout.head.referenceWidth || headBaseImg.naturalWidth || headBaseImg.width || 621;
  const baseH = layout.head.referenceHeight || headBaseImg.naturalHeight || headBaseImg.height || 462;
  const headDw = headMetrics.headW * PPU;
  const headDh = headMetrics.headH * PPU;

  const drawHeadLayer = (
    img,
    nx,
    ny,
    scale = 1,
    { pivotNx = 0.5, pivotNy = 0.5, rotRad = 0, scaleX = 1, scaleY = 1, alpha = 1 } = {},
  ) => {
    if (!img || alpha <= 0.005) return null;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const dw = (iw / baseW) * headDw * scale;
    const dh = (ih / baseH) * headDh * scale;
    const lx = (nx - 0.5) * headDw;
    const ly = (ny - 0.5) * headDh;
    ctx.save();
    if (alpha < 0.999) ctx.globalAlpha *= alpha;
    ctx.translate(lx, ly);
    if (Math.abs(rotRad) > 1e-4) ctx.rotate(rotRad);
    if (Math.abs(scaleX - 1) > 1e-4 || Math.abs(scaleY - 1) > 1e-4) ctx.scale(scaleX, scaleY);
    ctx.drawImage(img, -dw * pivotNx, -dh * pivotNy, dw, dh);
    ctx.restore();
    return { dw, dh, lx, ly };
  };

  ctx.save();
  ctx.translate(wx(headMetrics.headCenter[0]), wz(headMetrics.headCenter[1]));
  ctx.rotate(headMetrics.headAngle);
  ctx.scale(R.sx, R.sz);

  // 1. Ears BEHIND head base (with gentle secondary ear-bounce from `R.a_ear - R.a_head`)
  const earCfgSet = layout.head.ears[faceSpec.earSet] || layout.head.ears.upright;
  const earFlex = Math.max(-0.22, Math.min(0.22, (R.a_ear - R.a_head) * 0.55));
  const earRightImg = images[faceSpec.earRightKey] || images.ear_upright_right;
  const earLeftImg = images[faceSpec.earLeftKey] || images.ear_upright_left;

  drawHeadLayer(earRightImg, earCfgSet.right.nx, earCfgSet.right.ny, earCfgSet.right.scale, {
    pivotNx: earCfgSet.right.pivotNx,
    pivotNy: earCfgSet.right.pivotNy,
    rotRad: (earCfgSet.right.rotRad || 0) + earFlex * 0.9,
  });
  drawHeadLayer(earLeftImg, earCfgSet.left.nx, earCfgSet.left.ny, earCfgSet.left.scale, {
    pivotNx: earCfgSet.left.pivotNx,
    pivotNy: earCfgSet.left.pivotNy,
    rotRad: (earCfgSet.left.rotRad || 0) + earFlex,
  });

  // 2. Fluffy blank head base
  ctx.drawImage(headBaseImg, -headDw * 0.5, -headDh * 0.5, headDw, headDh);

  // 3. Soft rosy blush cheeks when happy / warm / laughing (or subtle resting blush on females)
  const calmFemaleBlush = hasFemaleBlush && !faceSpec.isSad && faceSpec.eyebrowsKey !== "eyebrows_angry";
  const blushAlpha = calmFemaleBlush ? Math.max(faceSpec.blushAlpha, 0.18) : faceSpec.blushAlpha;
  if (blushAlpha > 0 && images[faceSpec.blushKey]) {
    const bCfg = layout.head.blush;
    drawHeadLayer(images[faceSpec.blushKey], bCfg.nx, bCfg.ny, bCfg.scale, {
      alpha: blushAlpha,
    });
  }

  // 4. Eyes (real PNG from `11_ekspresi_terpisah/mata/` + live dynamic pupils/lids on `eyes_normal`)
  const eyeCfg = layout.head.eyes;
  const continuousBlink = eyeCfg.continuousBlink;
  const eyeImg = continuousBlink ? images.eyes_normal : images[faceSpec.eyesKey] || images.eyes_normal;
  if (eyeImg) {
    const iw = eyeImg.naturalWidth || eyeImg.width;
    const ih = eyeImg.naturalHeight || eyeImg.height;
    const eyeW = (iw / baseW) * headDw * eyeCfg.scale;
    const eyeH = (ih / baseH) * headDh * eyeCfg.scale;
    const ex = (eyeCfg.nx - 0.5) * headDw;
    const ey = (eyeCfg.ny - 0.5) * headDh;
    // Slight vertical shift for shorter closed/laugh eye strips so they sit at the natural eye center
    const closedOffsetY =
      !continuousBlink && (faceSpec.eyesKey === "eyes_sleep" ||
      faceSpec.eyesKey === "eyes_happy_laugh" ||
      faceSpec.eyesKey === "eyes_eating_squint")
        ? headDh * 0.03
        : 0;

    ctx.save();
    ctx.translate(ex, ey + closedOffsetY);
    const closed = continuousBlink && (faceSpec.eyesKey === "eyes_sleep" || faceSpec.eyesKey === "eyes_happy_laugh");
    if (!closed) ctx.drawImage(eyeImg, -eyeW * 0.5, -eyeH * 0.5, eyeW, eyeH);

    if (
      (continuousBlink || faceSpec.eyesKey === "eyes_normal") &&
      (continuousBlink || faceSpec.useDynamicPupils || faceSpec.forcedUpperLid > 0)
    ) {
      drawModularDynamicEyesOverlay(ctx, {
        eyeW,
        eyeH,
        eyeCfg,
        faceState,
        forcedUpperLid: continuousBlink && (faceSpec.eyesKey === "eyes_sleep" || faceSpec.eyesKey === "eyes_happy_laugh") ? 1 : faceSpec.forcedUpperLid,
        eyelashes: hasEyelashes,
      });
    }
    ctx.restore();
  }

  // 5. Whiskers (left cheek & right snout edge)
  const wlCfg = layout.head.whiskersLeft;
  const wrCfg = layout.head.whiskersRight;
  drawHeadLayer(images[faceSpec.whiskersLeftKey], wlCfg.nx, wlCfg.ny, wlCfg.scale);
  drawHeadLayer(images[faceSpec.whiskersRightKey], wrCfg.nx, wrCfg.ny, wrCfg.scale);

  // 6. Mouth (swaps across smile / talk / laugh / frown / surprised / dizzy)
  const mCfg = layout.head.mouth;
  const mouthImg = images[faceSpec.mouthKey] || images.mouth_smile;
  const mouthDrop =
    faceSpec.mouthKey === "mouth_happy_open" || faceSpec.mouthKey === "mouth_laugh_wide"
      ? 0.022
      : faceSpec.mouthKey === "mouth_surprised_o"
        ? 0.018
        : 0;
  drawHeadLayer(mouthImg, mCfg.nx, mCfg.ny + mouthDrop, mCfg.scale, {
    scaleY: faceSpec.mouthScaleY,
  });

  // 7. Nose (drawn cleanly over upper snout/mouth bridge)
  const nCfg = layout.head.nose;
  drawHeadLayer(images[faceSpec.noseKey], nCfg.nx, nCfg.ny, nCfg.scale);

  // 8. Eyebrows (split near & far halves independently lifted/tilted by `faceState.brows`)
  const brCfg = layout.head.eyebrows;
  const browImg = images[faceSpec.eyebrowsKey] || images.eyebrows_normal;
  if (browImg) {
    const bState = faceState?.enabled ? faceState.brows : null;
    const iw = browImg.naturalWidth || browImg.width;
    const ih = browImg.naturalHeight || browImg.height;
    const halfIw = iw * 0.5;
    const dw = (iw / baseW) * headDw * brCfg.scale;
    const dh = (ih / baseH) * headDh * brCfg.scale;
    const halfDw = dw * 0.5;
    const liftScale = (brCfg.liftWorld || 0.11) / Math.max(0.2, headMetrics.headH);

    const halves = [
      {
        sx: 0,
        cx: (brCfg.nx - 0.5) * headDw - halfDw * 0.5,
        lift: bState ? bState.nearLift : 0,
        tilt: bState ? bState.nearTilt * 0.65 : 0,
      },
      {
        sx: halfIw,
        cx: (brCfg.nx - 0.5) * headDw + halfDw * 0.5,
        lift: bState ? bState.farLift : 0,
        tilt: bState ? bState.farTilt * 0.65 : 0,
      },
    ];
    for (const h of halves) {
      const cy = (brCfg.ny - h.lift * liftScale - 0.5) * headDh;
      ctx.save();
      ctx.translate(h.cx, cy);
      if (Math.abs(h.tilt) > 1e-4) ctx.rotate(h.tilt);
      ctx.drawImage(browImg, h.sx, 0, halfIw, ih, -halfDw * 0.5, -dh * 0.5, halfDw, dh);
      ctx.restore();
    }
  }

  // 9. Optional Mood FX (sparkles / teardrop / dizzy stars)
  if (faceSpec.fxKey && images[faceSpec.fxKey]) {
    const fxId =
      faceSpec.fxKey === "fx_sparkles"
        ? "sparkles"
        : faceSpec.fxKey === "fx_teardrop"
          ? "teardrop"
          : "dizzy";
    const fCfg = layout.head.fx[fxId];
    if (fCfg) {
      const bob = Math.sin(t * 7.5) * 0.015;
      const spin = fxId === "dizzy" ? Math.sin(t * 6.5) * 0.16 : Math.sin(t * 5.0) * 0.06;
      drawHeadLayer(images[faceSpec.fxKey], fCfg.nx, fCfg.ny + bob, fCfg.scale, {
        rotRad: spin,
      });
    }
  }

  ctx.restore();
}

/**
 * Full modular body drawer called by `engine/actor_drawer.js` when
 * `charConfig?.rigMode === "modular_full"`.
 */
export function drawModularFullRigBody(
  ctx,
  {
    charConfig,
    images,
    pathState,
    R,
    projectors,
    finish = null,
    draft = false,
    exprKey = "torso_smile",
    faceState = null,
    showArcs = false,
    accessoryDef = null,
    accessoryOptions = null,
    props = [],
    propImages = {},
    baseFootX = 0,
    baseFootY = 0,
    arcCount = 3,
    t = 0,
    drawHeldProps = null,
    drawMotionArcs = null,
    drawJumpImpactFX = null,
  },
) {
  const { PPU, wx, wz } = projectors;
  const layout = resolveModularLayout(charConfig);
  const activity = detectModularActivity(R, pathState, faceState, exprKey);
  const pose = selectModularPoseSprites(activity, { exprKey, faceState });
  const verticalChain = finish?.meshSkinning ? drawMeshVerticalChain : drawSkinnedVerticalChain;
  const hasHeldProp = props.some((p) => p.visible && p.layer === "hold");

  const drawTail = () => {
    const img = images[pose.tailKey] || images.tail_up_1 || images.tail;
    if (!img) return;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const isDroop = pose.tailKey === "tail_droop";
    const isCurl = pose.tailKey === "tail_fluffy_curl";
    const pivotU = isDroop ? 0.86 : isCurl ? 0.80 : layout.tail.pivotU;
    const pivotV = isDroop ? 0.42 : isCurl ? 0.62 : layout.tail.pivotV;

    const baseH = isCurl ? 1.08 : isDroop ? 1.12 : layout.tail.heightWorld;
    const wWorld = baseH * (iw / Math.max(1, ih));
    const rootPt = matTransform(R.M_t1, R.tail_root_x, R.tail_root_z);
    const wagAng = R.a_t1 + 0.55 * (R.a_t2 - R.a_t1) + 0.35 * (R.a_t3 - R.a_t2);

    ctx.save();
    ctx.translate(wx(rootPt[0]), wz(rootPt[1]));
    ctx.rotate(wagAng);
    ctx.scale(R.sx, R.sz);
    const dw = wWorld * PPU;
    const dh = baseH * PPU;
    ctx.drawImage(img, -dw * pivotU, -dh * pivotV, dw, dh);
    ctx.restore();
  };

  const drawLeg = (isNear) => {
    const key = isNear ? pose.legNearKey : pose.legFarKey;
    const mode = isNear ? pose.legNearMode : pose.legFarMode;
    const img = images[key] || images.leg_stand_1 || images.leg_near;
    if (!img) return;

    if (mode === "pose") {
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const hWorld = R.leg_h * 0.92;
      const wWorld = hWorld * (iw / Math.max(1, ih));
      const cx = isNear ? R.leg_near_cx : R.leg_far_cx;
      const hipMat = isNear ? R.M_ln_t : R.M_lf_t;
      const pt = matTransform(hipMat, cx, R.floor_z + hWorld * 0.42);
      const hipAng = R.a_hip || 0;
      const legAng = isNear ? R.a_ln_t : R.a_lf_t;
      ctx.save();
      ctx.translate(wx(pt[0]), wz(pt[1]));
      ctx.rotate(hipAng + (legAng - hipAng) * 0.4);
      ctx.scale(R.sx, R.sz);
      ctx.drawImage(img, -wWorld * 0.5 * PPU, -hWorld * 0.5 * PPU, wWorld * PPU, hWorld * PPU);
      ctx.restore();
      return;
    }

    verticalChain(
      ctx,
      img,
      wx,
      wz,
      PPU,
      isNear ? R.leg_near_x0 : R.leg_far_x0,
      isNear ? R.leg_near_x1 : R.leg_far_x1,
      R.leg_z0,
      R.leg_z1,
      R.leg_z1 - 0.06,
      R.floor_z,
      0.42,
      0.78,
      0.18,
      isNear ? R.M_ln_t : R.M_lf_t,
      isNear ? R.a_ln_t : R.a_lf_t,
      isNear ? R.M_ln_s : R.M_lf_s,
      isNear ? R.a_ln_s : R.a_lf_s,
      isNear ? R.M_ln_f : R.M_lf_f,
      isNear ? R.a_ln_f : R.a_lf_f,
      R.sx,
      R.sz,
      draft ? 20 : 32,
    );
  };

  const drawArmFar = (inFront = false, uMin = 0) => {
    const img = images[pose.armFarKey] || images.arm_down_2 || images.arm_down_1;
    if (!img) return;
    ctx.save();
    if (!finish && inFront) ctx.filter = "brightness(1.08)";
    drawVerticalArmAlongChain(ctx, img, {
      wx,
      wz,
      shX: R.sh_far_x,
      shZ: R.sh_far_z,
      armLen: R.arm_len,
      halfThick: R.arm_h * 0.5,
      isNear: false,
      M0: R.M_af_u,
      a0: R.a_af_u,
      M1: R.M_af_f,
      a1: R.a_af_f,
      M2: R.M_af_h,
      a2: R.a_af_h,
      sx: R.sx,
      sz: R.sz,
      slices: draft ? 16 : 26,
      uMin,
    });
    ctx.restore();
  };

  const drawArmNear = () => {
    const img = images[pose.armNearKey] || images.arm_down_1;
    if (!img) return;

    if (pose.armNearMode === "wave_pose") {
      // Dedicated open 4-finger waving paw anchored cleanly to near shoulder
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const hWorld = R.arm_len * 0.86;
      const wWorld = hWorld * (iw / Math.max(1, ih));
      const shPt = matTransform(R.M_an_u, R.sh_near_x + 0.04, R.sh_near_z);
      const waveRot = (R.a_an_f - R.a_an_u) * 0.55 + Math.sin(t * 7.2) * 0.14;
      ctx.save();
      ctx.translate(wx(shPt[0]), wz(shPt[1]));
      ctx.rotate(waveRot);
      // Mirror horizontally so left-side shoulder enters torso and waving paw faces outward-up
      ctx.scale(-R.sx, R.sz);
      const dw = wWorld * PPU;
      const dh = hWorld * PPU;
      ctx.drawImage(img, -dw * 0.14, -dh * 0.64, dw, dh);
      ctx.restore();
      return;
    }

    drawVerticalArmAlongChain(ctx, img, {
      wx,
      wz,
      shX: R.sh_near_x,
      shZ: R.sh_near_z,
      armLen: R.arm_len,
      halfThick: R.arm_h * 0.5,
      isNear: true,
      M0: R.M_an_u,
      a0: R.a_an_u,
      M1: R.M_an_f,
      a1: R.a_an_f,
      M2: R.M_an_h,
      a2: R.a_an_h,
      sx: R.sx,
      sz: R.sz,
      slices: draft ? 16 : 26,
    });
  };

  const drawTorsoAndCollar = () => {
    const useSide = pose.torsoKey === "torso_side" && Boolean(images.torso_side);
    const torsoImg = useSide ? images.torso_side : images.torso_body || images.torso_smile;
    if (!torsoImg) return;

    const tw = useSide ? layout.torso.sideWidthWorld : layout.torso.widthWorld;
    const th = useSide ? layout.torso.sideHeightWorld : layout.torso.heightWorld;
    const x0 = layout.torso.offsetX - tw * 0.5;
    const x1 = layout.torso.offsetX + tw * 0.5;
    const z0 = R.torso_z0 + layout.torso.offsetZ;
    const z1 = z0 + th;

    drawHeadlessTorsoMesh(ctx, torsoImg, {
      R,
      wx,
      wz,
      x0,
      x1,
      z0,
      z1,
      slices: draft ? 20 : 32,
    });

    if (useSide && pose.drawSeparateCollar && images.collar_bell) {
      const cImg = images.collar_bell;
      const cw = layout.torso.collarWidthWorld * PPU;
      const ch = layout.torso.collarHeightWorld * PPU;
      const ffdShift = (R.ffdSkew || 0) * R.tw * 0.45 + (R.turnHeadLeadX || 0) * 0.55;
      const collarPt = matTransform(
        R.M_chest,
        layout.torso.collarOffsetX + ffdShift,
        z0 + layout.torso.collarOffsetZ,
      );
      ctx.save();
      ctx.translate(wx(collarPt[0]), wz(collarPt[1]));
      ctx.rotate(R.a_chest * 0.85);
      ctx.scale(R.sx, R.sz);
      ctx.drawImage(cImg, -cw * 0.5, -ch * 0.42, cw, ch);
      ctx.restore();
    }
  };

  const torsoImgFallback = images.torso_body || images.torso_smile;
  if (accessoryDef?.mode === "overlay" && typeof accessoryDef.renderBehind === "function") {
    accessoryDef.renderBehind(ctx, { charConfig, torsoImg: torsoImgFallback, images, pathState, R, projectors, t, accessoryOptions });
  }

  if (pathState.view === "back") {
    drawLeg(false);
    drawLeg(true);
    if (!hasHeldProp) drawArmFar();
    drawArmNear();
    drawTorsoAndCollar();
    drawModularHead(ctx, { charConfig, images, pathState, R, projectors, exprKey, faceState, t });
    if (drawHeldProps) drawHeldProps();
    if (hasHeldProp) drawArmFar();
    if (drawMotionArcs) drawMotionArcs();
    drawTail();
  } else {
    if (drawMotionArcs) drawMotionArcs();
    drawTail();
    drawLeg(false);
    if (!hasHeldProp) drawArmFar();
    drawLeg(true);
    drawTorsoAndCollar();
    drawModularHead(ctx, { charConfig, images, pathState, R, projectors, exprKey, faceState, t });
    if (drawHeldProps) drawHeldProps();
    if (hasHeldProp) drawArmFar(true);
    else if (accessoryDef?.armFarForearmInFront) drawArmFar(false, 0.44);
    drawArmNear();
  }

  if (accessoryDef?.mode === "overlay") {
    accessoryDef.render(ctx, { charConfig, torsoImg: torsoImgFallback, images, pathState, R, projectors, t, accessoryOptions });
  }
  if (drawJumpImpactFX) drawJumpImpactFX();
}
