/**
 * Procedural Top-Cat / Bluey-style 2D cartoon expressive mouth generator.
 * `deriveBlueyMouthParams` is pure and DOM-free for Node unit tests.
 * `drawBlueyMouth2D` renders crisp ink lines, wide cheek dimples, visible upper teeth,
 * and curved coral tongue onto a transparent 2D canvas attached to Popo's curved muzzle.
 */

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

export function deriveBlueyMouthParams(weights = {}) {
  const w = weights || {};
  const smile = clamp01(w.Smile);
  const grin = clamp01(w.Grin);
  const laugh = clamp01(w.Laugh);
  const frown = clamp01(w.Frown);
  const jawOpen = clamp01(w["Jaw Open"]);
  const jawMid = clamp01(w["Jaw Mid"]);
  const mouthA = clamp01(w["Mouth A"]);
  const mouthI = clamp01(w["Mouth I"]);
  const mouthU = clamp01(w["Mouth U"]);
  const mouthE = clamp01(w["Mouth E"]);
  const mouthO = clamp01(w["Mouth O"]);
  const mouthMBP = clamp01(w["Mouth MBP"]);
  const mouthSZ = clamp01(w["Mouth SZ"]);
  const quiver = clamp01(w.Quiver);
  const snarl = clamp01(w.Snarl);
  const smirkL = clamp01(w["Smirk.L"]);
  const smirkR = clamp01(w["Smirk.R"]);

  const openness = clamp01(
    Math.max(jawOpen, laugh * 0.92, mouthA * 0.85, mouthO * 0.78, jawMid * 0.45),
  );
  const clenched = clamp01(
    Math.max(mouthI * 0.95, mouthSZ * 0.85, grin * 0.9) * (1 - openness * 0.72),
  );
  const widthFactor = clamp01(
    0.42 +
      smile * 0.34 +
      laugh * 0.38 +
      grin * 0.30 +
      mouthI * 0.25 +
      mouthE * 0.16 -
      mouthU * 0.26 -
      mouthO * 0.18 -
      frown * 0.14,
  );
  const cornerLift = Math.max(
    -1,
    Math.min(1, smile * 0.85 + laugh * 0.9 + grin * 0.6 + (smirkL + smirkR) * 0.35 - frown * 0.95 - snarl * 0.35),
  );
  const skew = Math.max(-1, Math.min(1, smirkL - smirkR));
  const roundness = clamp01(mouthU * 0.9 + mouthO * 0.85);
  const tightPout = clamp01(mouthU * (1 - jawOpen * 0.65) + mouthO * (1 - jawOpen * 0.85) * 0.6);
  const showTeeth = openness > 0.20
    ? clamp01(
        Math.max(laugh * 0.95, smile * 0.70, mouthA * 0.85, mouthE * 0.85, grin * 0.90, jawOpen * 0.76) -
          tightPout * 0.68,
      )
    : clenched;
  const showLowerTeeth = openness > 0.58
    ? clamp01((frown * 0.75 + roundness * 0.55 + snarl * 0.70) * (openness - 0.35) * 1.35)
    : 0;

  let mode = "closed";
  if (clenched > 0.32 && openness < 0.52) {
    mode = "clenched";
  } else if (openness > 0.18 || (roundness > 0.35 && mouthMBP < 0.45)) {
    mode = "open";
  }

  return {
    mode,
    openness,
    clenched,
    widthFactor,
    cornerLift,
    skew,
    roundness,
    showTeeth,
    showLowerTeeth,
    frown,
    smile,
    laugh,
    quiver,
    snarl,
    mouthMBP,
  };
}

export function drawBlueyMouth2D(ctx, W, H, weights = {}, inkHex = "#461f10") {
  ctx.clearRect(0, 0, W, H);
  const p = deriveBlueyMouthParams(weights);

  const cx = W * 0.5;
  const topY = H * 0.19;
  const lipY = H * 0.31;
  const halfW = W * (0.14 + p.widthFactor * 0.24);
  const lx = cx - halfW;
  const rx = cx + halfW;

  const liftPx = p.cornerLift * H * 0.11;
  const skewPx = p.skew * H * 0.09;
  const lY = lipY - liftPx + skewPx * 0.55;
  const rY = lipY - liftPx - skewPx * 0.55;
  const waveY = p.quiver * Math.sin(3.4) * H * 0.018;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = inkHex;

  // Short philtrum line from under nose
  ctx.lineWidth = W * 0.017;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx, lipY - H * 0.01);
  ctx.stroke();

  if (p.mode === "open") {
    const oH = H * (0.20 + p.openness * 0.42);
    const ovalShrink = 1 - p.roundness * 0.42;
    const oLx = cx - halfW * ovalShrink;
    const oRx = cx + halfW * ovalShrink;
    const oLy = lipY - liftPx * 0.72 + skewPx * 0.45;
    const oRy = lipY - liftPx * 0.72 - skewPx * 0.45;
    const midTopY = lipY - p.frown * H * 0.045 - p.laugh * H * 0.015;
    const avgCornerY = 0.5 * (oLy + oRy);
    const botY = Math.min(H * 0.91, Math.max(lipY + oH, avgCornerY + oH * 0.76));
    // Cubic Bezier control Y so B(0.5) lands accurately on botY
    const ctrlBotY = botY + (botY - avgCornerY) / 3;
    const sidePad = W * (0.025 - p.roundness * 0.012);

    // 1. Cavity shape (wide curved D for laugh/smile, rounded O for shock/yawn)
    const buildCavityPath = () => {
      ctx.beginPath();
      ctx.moveTo(oLx, oLy);
      ctx.quadraticCurveTo(cx, midTopY + p.laugh * H * 0.018, oRx, oRy);
      ctx.bezierCurveTo(
        oRx + sidePad,
        ctrlBotY,
        oLx - sidePad,
        ctrlBotY,
        oLx,
        oLy,
      );
      ctx.closePath();
    };

    buildCavityPath();
    ctx.fillStyle = "#3f0e0b";
    ctx.fill();

    // Clip interior for crisp upper teeth + curved coral tongue
    ctx.save();
    buildCavityPath();
    ctx.clip();

    const cavDepth = Math.max(H * 0.14, botY - midTopY);

    // Upper cartoon white teeth row along top inside lip
    if (p.showTeeth > 0.18) {
      const teethH = cavDepth * (0.19 + p.showTeeth * 0.08);
      const teethTopY = Math.min(oLy, oRy, midTopY) - H * 0.08;
      const teethBotMidY = midTopY + teethH;
      const teethBotCornerY = Math.max(teethBotMidY - H * 0.02, 0.5 * (oLy + oRy) + teethH * 0.55);
      ctx.fillStyle = "#fff9ee";
      ctx.beginPath();
      ctx.moveTo(oLx - W * 0.03, teethTopY);
      ctx.lineTo(oRx + W * 0.03, teethTopY);
      ctx.lineTo(oRx + W * 0.03, teethBotCornerY);
      ctx.quadraticCurveTo(cx, teethBotMidY * 1.02, oLx - W * 0.03, teethBotCornerY);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = W * 0.010;
      ctx.strokeStyle = inkHex;
      ctx.stroke();
    }

    // Warm coral cartoon tongue curving boldly in the lower ~42% of cavity
    const tBaseY = botY + H * 0.05;
    const tPeakY = botY - cavDepth * (0.40 + p.laugh * 0.05);
    const tCtrlY = 2 * tPeakY - tBaseY;
    const tRadX = halfW * ovalShrink * 0.78;
    ctx.fillStyle = "#e85b4f";
    ctx.beginPath();
    ctx.moveTo(cx - tRadX, tBaseY);
    ctx.quadraticCurveTo(cx, tCtrlY, cx + tRadX, tBaseY);
    ctx.closePath();
    ctx.fill();

    // Crisp dark top tongue curve & glossy coral highlight (Top Cat / Bluey style)
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = W * 0.011;
    ctx.beginPath();
    ctx.moveTo(cx - tRadX, tBaseY);
    ctx.quadraticCurveTo(cx, tCtrlY, cx + tRadX, tBaseY);
    ctx.stroke();

    ctx.fillStyle = "#f79288";
    ctx.beginPath();
    ctx.ellipse(
      cx - halfW * 0.06 * ovalShrink,
      tPeakY + (botY - tPeakY) * 0.42,
      tRadX * 0.40,
      Math.max(H * 0.025, (botY - tPeakY) * 0.22),
      -0.06,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Subtle white lower teeth arc on wide horrified / shouting mouths (Bluey style)
    if (p.showLowerTeeth > 0.15) {
      const lowH = cavDepth * (0.11 + p.showLowerTeeth * 0.06);
      const lowY = botY - lowH;
      ctx.fillStyle = "#fff9ee";
      ctx.beginPath();
      ctx.moveTo(oLx - W * 0.02, botY + H * 0.06);
      ctx.lineTo(oLx - W * 0.02, lowY - H * 0.01);
      ctx.quadraticCurveTo(cx, lowY + lowH * 0.35, oRx + W * 0.02, lowY - H * 0.01);
      ctx.lineTo(oRx + W * 0.02, botY + H * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = W * 0.009;
      ctx.strokeStyle = inkHex;
      ctx.stroke();
    }

    ctx.restore();

    // Crisp outer border + Top Cat cheek smile ticks
    buildCavityPath();
    ctx.lineWidth = W * 0.019;
    ctx.strokeStyle = inkHex;
    ctx.stroke();

    if (p.cornerLift > 0.10) {
      const tick = W * (0.028 + p.cornerLift * 0.024);
      ctx.lineWidth = W * 0.016;
      ctx.beginPath();
      ctx.moveTo(oLx + tick * 0.15, oLy + tick * 0.55);
      ctx.quadraticCurveTo(oLx - tick * 0.55, oLy, oLx - tick * 0.10, oLy - tick * 0.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(oRx - tick * 0.15, oRy + tick * 0.55);
      ctx.quadraticCurveTo(oRx + tick * 0.55, oRy, oRx + tick * 0.10, oRy - tick * 0.65);
      ctx.stroke();
    }
  } else if (p.mode === "clenched") {
    // Bluey / Top Cat rounded clenched teeth capsule
    const gH = H * (0.14 + p.clenched * 0.09);
    const buildTeethBox = () => {
      ctx.beginPath();
      ctx.moveTo(lx, lY);
      ctx.quadraticCurveTo(cx, lipY + H * 0.015, rx, rY);
      ctx.quadraticCurveTo(rx + W * 0.035, rY + gH * 0.55, rx - W * 0.01, rY + gH);
      ctx.quadraticCurveTo(cx, lipY + gH + waveY, lx + W * 0.01, lY + gH);
      ctx.quadraticCurveTo(lx - W * 0.035, lY + gH * 0.55, lx, lY);
      ctx.closePath();
    };

    buildTeethBox();
    ctx.fillStyle = "#fffaf0";
    ctx.fill();
    ctx.lineWidth = W * 0.018;
    ctx.strokeStyle = inkHex;
    ctx.stroke();

    // Subtle horizontal bite line + 2 vertical tooth dividers
    ctx.lineWidth = W * 0.010;
    ctx.beginPath();
    ctx.moveTo(lx + W * 0.03, lY + gH * 0.50);
    ctx.quadraticCurveTo(cx, lipY + gH * 0.52 + waveY, rx - W * 0.03, rY + gH * 0.50);
    ctx.stroke();

    for (const frac of [-0.38, 0.38]) {
      const tx = cx + halfW * frac;
      const ty = lipY + gH * 0.14;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx, ty + gH * 0.72);
      ctx.stroke();
    }

    // Cheek dimple hooks
    const tick = W * 0.032;
    ctx.lineWidth = W * 0.015;
    ctx.beginPath();
    ctx.moveTo(lx + tick * 0.1, lY + gH * 0.6);
    ctx.quadraticCurveTo(lx - tick * 0.6, lY + gH * 0.2, lx - tick * 0.1, lY - tick * 0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx - tick * 0.1, rY + gH * 0.6);
    ctx.quadraticCurveTo(rx + tick * 0.6, rY + gH * 0.2, rx + tick * 0.1, rY - tick * 0.35);
    ctx.stroke();
  } else {
    // Expressive closed cartoon mouth: W-cat smile, sly smirk, frown pout, or quiver wobble
    const wDip = p.smile * H * 0.042 - p.frown * H * 0.045;
    const isCatSmile = p.smile > 0.32 && p.frown < 0.25 && Math.abs(p.skew) < 0.25;
    ctx.lineWidth = W * 0.019;
    if (isCatSmile) {
      // Top-Cat / halo W smile curving warmly up to cheek ticks
      ctx.beginPath();
      ctx.moveTo(lx, lY);
      ctx.quadraticCurveTo(cx - halfW * 0.45, lipY + wDip * 1.4, cx, lipY - H * 0.01);
      ctx.quadraticCurveTo(cx + halfW * 0.45, lipY + wDip * 1.4, rx, rY);
      ctx.stroke();

      const tick = W * (0.024 + p.smile * 0.020);
      ctx.lineWidth = W * 0.015;
      ctx.beginPath();
      ctx.moveTo(lx + tick * 0.15, lY + tick * 0.45);
      ctx.quadraticCurveTo(lx - tick * 0.55, lY, lx - tick * 0.08, lY - tick * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - tick * 0.15, rY + tick * 0.45);
      ctx.quadraticCurveTo(rx + tick * 0.55, rY, rx + tick * 0.08, rY - tick * 0.55);
      ctx.stroke();
    } else if (p.quiver > 0.2) {
      // Wavy trembling frown / dizzy mouth
      ctx.beginPath();
      ctx.moveTo(lx, lY + H * 0.02);
      const steps = 6;
      for (let i = 1; i <= steps; i++) {
        const f = i / steps;
        const x = lx + (rx - lx) * f;
        const arch = -Math.sin(f * Math.PI) * p.frown * H * 0.075;
        const wig = Math.sin(f * Math.PI * 3.5) * p.quiver * H * 0.022;
        ctx.lineTo(x, lipY + arch + wig + skewPx * (0.5 - f));
      }
      ctx.stroke();
    } else {
      // Clean expressive curve (smirk, cynic flat pout, deep sad frown)
      const midCtrlY = lipY - liftPx * 0.25 - p.frown * H * 0.085;
      ctx.beginPath();
      ctx.moveTo(lx, lY + p.frown * H * 0.035);
      ctx.quadraticCurveTo(cx, midCtrlY, rx, rY + p.frown * H * 0.035);
      ctx.stroke();

      // Corner accent ticks
      ctx.lineWidth = W * 0.014;
      if (p.skew > 0.2) {
        ctx.beginPath();
        ctx.arc(lx - W * 0.01, lY - W * 0.01, W * 0.022, 0.4, 1.6);
        ctx.stroke();
      } else if (p.frown > 0.35) {
        ctx.beginPath();
        ctx.moveTo(cx - halfW * 0.22, lipY + H * 0.035);
        ctx.quadraticCurveTo(cx, lipY + H * 0.018, cx + halfW * 0.22, lipY + H * 0.035);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}
