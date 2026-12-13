import { matTransform, smoothstep } from "./math.js";

// A textured mesh keeps both edges continuous through a bend. Rotating padded
// rectangles independently produces a comb along the silhouette at tight elbows.
function drawTriangle(ctx, img, src, dst) {
  const [s0, s1, s2] = src, [p0, p1, p2] = dst;
  const ux = s1[0] - s0[0], uy = s1[1] - s0[1];
  const vx = s2[0] - s0[0], vy = s2[1] - s0[1];
  const det = ux * vy - uy * vx;
  if (Math.abs(det) < 1e-8) return;
  const dx1 = p1[0] - p0[0], dx2 = p2[0] - p0[0];
  const dy1 = p1[1] - p0[1], dy2 = p2[1] - p0[1];
  const a = (dx1 * vy - dx2 * uy) / det, c = (dx2 * ux - dx1 * vx) / det;
  const b = (dy1 * vy - dy2 * uy) / det, d = (dy2 * ux - dy1 * vx) / det;
  const m = ctx.getTransform();
  const bleed = 0.8 / Math.max(1, Math.hypot(m.a, m.b));
  const winding = Math.sign(dx1 * dy2 - dy1 * dx2) || 1;
  const normal = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.max(1e-8, Math.hypot(dx, dy));
    return [winding * dy / len, -winding * dx / len];
  };
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const p = dst[i];
    const n0 = normal(dst[(i + 2) % 3], p), n1 = normal(p, dst[(i + 1) % 3]);
    const factor = bleed / Math.max(1e-8, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    const x = p[0] + (n0[0] + n1[0]) * factor, y = p[1] + (n0[1] + n1[1]) * factor;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, p0[0] - a * s0[0] - c * s0[1], p0[1] - b * s0[0] - d * s0[1]);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

export function drawMeshGrid(ctx, img, cellsX, cellsY, sample) {
  const imageWidth = img.naturalWidth || img.width;
  const imageHeight = img.naturalHeight || img.height;
  const vertices = [];
  for (let y = 0; y <= cellsY; y++) {
    for (let x = 0; x <= cellsX; x++) {
      const u = x / cellsX;
      const v = y / cellsY;
      vertices.push({ src: [u * imageWidth, v * imageHeight], dst: sample(u, v) });
    }
  }
  const triangle = (a, b, c) => drawTriangle(ctx, img, [a.src, b.src, c.src], [a.dst, b.dst, c.dst]);
  for (let y = 0; y < cellsY; y++) {
    for (let x = 0; x < cellsX; x++) {
      const i = y * (cellsX + 1) + x;
      const a = vertices[i];
      const b = vertices[i + 1];
      const c = vertices[i + cellsX + 2];
      const d = vertices[i + cellsX + 1];
      triangle(a, b, c);
      triangle(a, c, d);
    }
  }
}

function drawMesh(ctx, img, count, horizontal, flip, sample, uMin = 0) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const rows = [];
  for (let i = 0; i <= count; i++) rows.push([sample(i / count, 0), sample(i / count, 1)]);
  for (let i = 0; i < count; i++) {
    const u0 = i / count, u1 = (i + 1) / count;
    if (u1 <= uMin) continue;
    const a = horizontal ? [(flip ? 1 - u0 : u0) * iw, 0] : [0, u0 * ih];
    const b = horizontal ? [(flip ? 1 - u1 : u1) * iw, 0] : [0, u1 * ih];
    const c = horizontal ? [b[0], ih] : [iw, b[1]];
    const d = horizontal ? [a[0], ih] : [iw, a[1]];
    drawTriangle(ctx, img, [a, b, c], [rows[i][0], rows[i + 1][0], rows[i + 1][1]]);
    drawTriangle(ctx, img, [a, c, d], [rows[i][0], rows[i + 1][1], rows[i][1]]);
  }
}

function chainCenterAndAngle(x, z, t, s1, s2, blend, M0, a0, M1, a1, M2, a2) {
  const w12 = smoothstep(s1 - blend, s1 + blend, t);
  const w23 = smoothstep(s2 - blend, Math.min(1, s2 + blend), t);
  const w0 = 1 - w12;
  const w1 = w12 - w23;
  const w2 = w23;
  const p0 = matTransform(M0, x, z);
  const p1 = matTransform(M1, x, z);
  const p2 = matTransform(M2, x, z);
  return {
    cx: w0 * p0[0] + w1 * p1[0] + w2 * p2[0],
    cz: w0 * p0[1] + w1 * p1[1] + w2 * p2[1],
    ang: w0 * a0 + w1 * a1 + w2 * a2,
  };
}

export function drawMeshHorizontalChain(ctx, img, wx, wz, PPU, x0, x1, z0, z1, c0, c1,
  s1, s2, blend, M0, a0, M1, a1, M2, a2, sx, sz, flip, slices = 64, uMin = 0) {
  const zMid = 0.5 * (z0 + z1);
  const halfH = 0.5 * (z1 - z0) * sz;
  drawMesh(ctx, img, slices, true, flip, (u, v) => {
    const x = x0 + u * (x1 - x0);
    const { cx, cz, ang } = chainCenterAndAngle(x, zMid, (x - c0) / (c1 - c0), s1, s2, blend, M0, a0, M1, a1, M2, a2);
    const dz = (1 - 2 * v) * halfH;
    return [wx(cx + Math.sin(ang) * dz), wz(cz + Math.cos(ang) * dz)];
  }, uMin);
}

export function drawMeshVerticalChain(ctx, img, wx, wz, PPU, x0, x1, z0, z1, c0, c1,
  s1, s2, blend, M0, a0, M1, a1, M2, a2, sx, sz, slices = 36) {
  const xMid = 0.5 * (x0 + x1);
  const halfW = 0.5 * (x1 - x0) * sx;
  drawMesh(ctx, img, slices, false, false, (v, u) => {
    const z = z1 - v * (z1 - z0);
    const { cx, cz, ang } = chainCenterAndAngle(xMid, z, (z - c0) / (c1 - c0), s1, s2, blend, M0, a0, M1, a1, M2, a2);
    const dx = (2 * u - 1) * halfW;
    return [wx(cx + Math.cos(ang) * dx), wz(cz - Math.sin(ang) * dx)];
  });
}

export function drawMeshTorso(ctx, img, R, wx, wz, PPU, slices = 56) {
  const twist = R.turnTwist || 0;
  const headLead = R.turnHeadLeadX || 0;
  const hipLag = R.turnHipLagX || 0;
  const hasTurn = Math.abs(twist) > 1e-4;
  const ffdSkew = R.ffdSkew || 0;
  const ffdBend = R.ffdBend || 0;
  const ffdBulge = R.ffdBulge || 0;
  const hasFfd = Math.abs(ffdSkew) > 1e-4 || Math.abs(ffdBend) > 1e-4 || Math.abs(ffdBulge) > 1e-4;
  const xCenter = 0.5 * (R.torso_x0 + R.torso_x1);

  drawMesh(ctx, img, slices, false, false, (v, u) => {
    const h = 1 - v;
    let xLocal = R.torso_x0 + u * R.tw;
    if (hasFfd) {
      // Mid-body volume-preserving bulge (expands on squash, slims on stretch)
      const bulgeScale = 1 + ffdBulge * Math.sin(Math.PI * h);
      xLocal = xCenter + (xLocal - xCenter) * bulgeScale;
      // Elastic FFD shear (lean) + parabolic C-curve arc bend (Cartoon Animator style)
      xLocal += (ffdSkew * h + ffdBend * 4 * h * (1 - h)) * R.tw;
    }
    if (hasTurn) {
      const upperBlend = smoothstep(0.18, 0.78, h);
      xLocal += hipLag + (headLead - hipLag) * upperBlend;
    }
    const z = R.torso_z1 - v * R.th;
    const spine = smoothstep(0.12, 0.36, h), chest = smoothstep(0.32, 0.56, h);
    const head = smoothstep(0.54, 0.74, h), ear = smoothstep(0.78, 0.94, h) * 0.4;
    const weights = [1 - spine, spine - chest, chest - head, head - ear, ear];
    const matrices = [R.M_hip, R.M_spine, R.M_chest, R.M_head, R.M_ear];
    const p = [0, 0];
    matrices.forEach((m, i) => {
      const q = matTransform(m, xLocal, z);
      p[0] += weights[i] * q[0]; p[1] += weights[i] * q[1];
    });
    return [wx(p[0]), wz(p[1])];
  });
}

/**
 * Draws a horizontal sprite (arm or tail) bent smoothly along a 3-bone chain.
 * Uses curvature-compensated overlap padding to guarantee zero seams even under zoom.
 */
export function drawSkinnedHorizontalChain(
  ctx,
  img,
  wx,
  wz,
  PPU,
  x0, x1, z0, z1,
  c0, c1,
  s1, s2, blendHalf,
  M0, a0, M1, a1, M2, a2,
  sxHip, szHip,
  flipU,
  slices = 64,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const span = c1 - c0;
  const worldW = x1 - x0;
  const worldH = z1 - z0;
  const zMid = 0.5 * (z0 + z1);
  const hPx = worldH * PPU * szHip;

  function evalSample(uNorm) {
    const xw = x0 + uNorm * worldW;
    const t = (xw - c0) / span;
    const w12 = smoothstep(s1 - blendHalf, s1 + blendHalf, t);
    const w23 = smoothstep(s2 - blendHalf, s2 + blendHalf, t);
    const w0 = Math.max(0, 1 - w12);
    const w2 = w23;
    const w1 = Math.max(0, w12 - w2);
    const p0 = matTransform(M0, xw, zMid);
    const p1 = matTransform(M1, xw, zMid);
    const p2 = matTransform(M2, xw, zMid);
    return {
      wxPos: w0 * p0[0] + w1 * p1[0] + w2 * p2[0],
      wzPos: w0 * p0[1] + w1 * p1[1] + w2 * p2[1],
      ang: w0 * a0 + w1 * a1 + w2 * a2,
    };
  }

  const samples = new Array(slices + 1);
  for (let i = 0; i <= slices; i++) samples[i] = evalSample(i / slices);

  for (let i = 0; i < slices; i++) {
    const sa = samples[i];
    const sb = samples[i + 1];
    const pxA = wx(sa.wxPos), pyA = wz(sa.wzPos);
    const pxB = wx(sb.wxPos), pyB = wz(sb.wzPos);
    const cx = 0.5 * (pxA + pxB);
    const cy = 0.5 * (pyA + pyB);
    const segLenPx = Math.hypot(pxB - pxA, pyB - pyA);
    const segAngle = 0.5 * (sa.ang + sb.ang);

    const uA = i / slices;
    const uB = (i + 1) / slices;
    const sxSrcA = flipU ? (1 - uB) * iw : uA * iw;
    const swSrc = iw / slices;
    const dAng = Math.abs(sb.ang - sa.ang);
    const padDst = dAng * (hPx * 0.55) + 0.9;
    const padSrc = Math.min(swSrc * 0.35, (padDst / Math.max(1, segLenPx)) * swSrc);
    const padLeft = i > 0 ? padSrc : 0;
    const padRight = i < slices - 1 ? padSrc : 0;
    const sx0 = Math.max(0, sxSrcA - (flipU ? padRight : padLeft));
    const sx1 = Math.min(iw, sxSrcA + swSrc + (flipU ? padLeft : padRight));
    const dstLeft = i > 0 ? padDst : 0;
    const dstRight = i < slices - 1 ? padDst : 0;
    const dstW = segLenPx + dstLeft + dstRight;
    const drawX = -segLenPx * 0.5 - (flipU ? dstRight : dstLeft);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(segAngle);
    if (flipU) ctx.scale(-1, 1);
    ctx.drawImage(img, sx0, 0, sx1 - sx0, ih, drawX, -hPx * 0.5, dstW, hPx);
    ctx.restore();
  }
}

/**
 * Draws a vertical sprite (leg) bent smoothly along a 3-bone chain (thigh -> knee -> ankle).
 */
export function drawSkinnedVerticalChain(
  ctx,
  img,
  wx,
  wz,
  PPU,
  x0, x1, z0, z1,
  c0, c1,
  s1, s2, blendHalf,
  M0, a0, M1, a1, M2, a2,
  sxHip, szHip,
  slices = 36,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const span = c1 - c0;
  const worldW = x1 - x0;
  const worldH = z1 - z0;
  const xMid = 0.5 * (x0 + x1);
  const wPx = worldW * PPU * sxHip;

  function evalSample(vNorm) {
    const zw = z1 - vNorm * worldH;
    const t = (zw - c0) / span;
    const w12 = smoothstep(s1 - blendHalf, s1 + blendHalf, t);
    const w23 = smoothstep(s2 - blendHalf, s2 + blendHalf, t);
    const w0 = Math.max(0, 1 - w12);
    const w2 = w23;
    const w1 = Math.max(0, w12 - w2);
    const p0 = matTransform(M0, xMid, zw);
    const p1 = matTransform(M1, xMid, zw);
    const p2 = matTransform(M2, xMid, zw);
    return {
      wxPos: w0 * p0[0] + w1 * p1[0] + w2 * p2[0],
      wzPos: w0 * p0[1] + w1 * p1[1] + w2 * p2[1],
      ang: w0 * a0 + w1 * a1 + w2 * a2,
    };
  }

  const samples = new Array(slices + 1);
  for (let i = 0; i <= slices; i++) samples[i] = evalSample(i / slices);

  for (let i = 0; i < slices; i++) {
    const sa = samples[i];
    const sb = samples[i + 1];
    const pxA = wx(sa.wxPos), pyA = wz(sa.wzPos);
    const pxB = wx(sb.wxPos), pyB = wz(sb.wzPos);
    const cx = 0.5 * (pxA + pxB);
    const cy = 0.5 * (pyA + pyB);
    const segLenPx = Math.hypot(pxB - pxA, pyB - pyA);
    const segAngle = 0.5 * (sa.ang + sb.ang);

    const sySrcA = (i / slices) * ih;
    const shSrc = ih / slices;
    const dAng = Math.abs(sb.ang - sa.ang);
    const padDst = dAng * (wPx * 0.55) + 0.9;
    const padSrc = Math.min(shSrc * 0.35, (padDst / Math.max(1, segLenPx)) * shSrc);
    const padTop = i > 0 ? padSrc : 0;
    const padBot = i < slices - 1 ? padSrc : 0;
    const sy0 = Math.max(0, sySrcA - padTop);
    const sy1 = Math.min(ih, sySrcA + shSrc + padBot);
    const dstTop = i > 0 ? padDst : 0;
    const dstBot = i < slices - 1 ? padDst : 0;
    const dstH = segLenPx + dstTop + dstBot;
    const drawY = -segLenPx * 0.5 - dstTop;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(segAngle);
    ctx.drawImage(img, 0, sy0, iw, sy1 - sy0, -wPx * 0.5, drawY, wPx, dstH);
    ctx.restore();
  }
}

/**
 * Draws the torso+head sprite deformed across Hip -> Spine -> Chest -> Head -> EarTip.
 */
export function drawSkinnedTorso(ctx, img, R, wx, wz, PPU, slices = 56) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const xMid = 0.5 * (R.torso_x0 + R.torso_x1);
  const wPx = R.tw * PPU * R.sx;

  const twist = R.turnTwist || 0;
  const headLead = R.turnHeadLeadX || 0;
  const hipLag = R.turnHipLagX || 0;
  const hasTurn = Math.abs(twist) > 1e-4;

  function evalSample(vNorm) {
    const zw = R.torso_z1 - vNorm * R.th;
    const t = (zw - R.torso_z0) / R.th;
    const xSlice = hasTurn
      ? xMid + hipLag + (headLead - hipLag) * smoothstep(0.18, 0.78, t)
      : xMid;
    const w_spine = smoothstep(0.12, 0.36, t);
    const w_chest = smoothstep(0.32, 0.56, t);
    const w_head = smoothstep(0.54, 0.74, t);
    const w_ear = smoothstep(0.78, 0.94, t) * 0.40;

    const hip_w = Math.max(0, 1 - w_spine);
    const spine_w = Math.max(0, w_spine - w_chest);
    const chest_w = Math.max(0, w_chest - w_head);
    const head_w = Math.max(0, w_head - w_ear);

    const pH = matTransform(R.M_hip, xSlice, zw);
    const pS = matTransform(R.M_spine, xSlice, zw);
    const pC = matTransform(R.M_chest, xSlice, zw);
    const pHd = matTransform(R.M_head, xSlice, zw);
    const pE = matTransform(R.M_ear, xSlice, zw);

    return {
      wxPos: hip_w * pH[0] + spine_w * pS[0] + chest_w * pC[0] + head_w * pHd[0] + w_ear * pE[0],
      wzPos: hip_w * pH[1] + spine_w * pS[1] + chest_w * pC[1] + head_w * pHd[1] + w_ear * pE[1],
      ang: hip_w * R.a_hip + spine_w * R.a_spine + chest_w * R.a_chest + head_w * R.a_head + w_ear * R.a_ear,
    };
  }

  const samples = new Array(slices + 1);
  for (let i = 0; i <= slices; i++) samples[i] = evalSample(i / slices);

  for (let i = 0; i < slices; i++) {
    const sa = samples[i];
    const sb = samples[i + 1];
    const pxA = wx(sa.wxPos), pyA = wz(sa.wzPos);
    const pxB = wx(sb.wxPos), pyB = wz(sb.wzPos);
    const cx = 0.5 * (pxA + pxB);
    const cy = 0.5 * (pyA + pyB);
    const segLenPx = Math.hypot(pxB - pxA, pyB - pyA);
    const segAngle = 0.5 * (sa.ang + sb.ang);

    const sySrcA = (i / slices) * ih;
    const shSrc = ih / slices;
    const dAng = Math.abs(sb.ang - sa.ang);
    const padDst = dAng * (wPx * 0.60) + 1.1;
    const padSrc = Math.min(shSrc * 0.38, (padDst / Math.max(1, segLenPx)) * shSrc);
    const padTop = i > 0 ? padSrc : 0;
    const padBot = i < slices - 1 ? padSrc : 0;
    const sy0 = Math.max(0, sySrcA - padTop);
    const sy1 = Math.min(ih, sySrcA + shSrc + padBot);
    const dstTop = i > 0 ? padDst : 0;
    const dstBot = i < slices - 1 ? padDst : 0;
    const dstH = segLenPx + dstTop + dstBot;
    const drawY = -segLenPx * 0.5 - dstTop;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(segAngle);
    ctx.drawImage(img, 0, sy0, iw, sy1 - sy0, -wPx * 0.5, drawY, wPx, dstH);
    ctx.restore();
  }
}
