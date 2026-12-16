/**
 * Pluggable rig-driven accessory: Bluey-style squat trapezoid upside-down laundry basket.
 * Mode: "replace" — replaces the standing body with the character curled inside the basket,
 * eyes & snout peeking through slanted 2x3 holes while scuttling along the floor plane.
 */

export function drawLaundryBasketCharacter(ctx, torsoImg, R, wx, wz, PPU) {
  const u = PPU;
  const strideDiff = (R.a_ln_t || 0) - (R.a_lf_t || 0);
  const scuttleHop = Math.min(
    0.11,
    Math.abs(Math.sin(strideDiff * 2.2)) * 0.085 + Math.max(0, R.shadowHeight || 0) * 0.45,
  );
  const waddleRad = Math.max(-0.075, Math.min(0.075, strideDiff * 0.095));

  const bx = wx(0.02);
  const by = wz(R.floor_z + 0.03 + scuttleHop);

  const wBot = 2.66 * u;
  const wTop = 1.66 * u;
  const h = 1.70 * u;
  const rimH = 0.25 * u;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(waddleRad);
  ctx.scale(R.sx, R.sz);

  const addDomePath = () => {
    const rTop = 0.34 * u;
    ctx.moveTo(-wBot * 0.47, -rimH * 0.55);
    ctx.lineTo(-wTop * 0.50, -h + rTop);
    ctx.quadraticCurveTo(-wTop * 0.48, -h, -wTop * 0.50 + rTop, -h);
    ctx.lineTo(wTop * 0.50 - rTop, -h);
    ctx.quadraticCurveTo(wTop * 0.48, -h, wTop * 0.50, -h + rTop);
    ctx.lineTo(wBot * 0.47, -rimH * 0.55);
    ctx.closePath();
  };

  const addSlantedHole = (xTL, yT, xTR, xBL, yB, xBR, rad) => {
    const r = Math.min(rad, Math.abs(yB - yT) * 0.35, Math.abs(xTR - xTL) * 0.32);
    const lerp = (a, b, f) => a + (b - a) * f;
    const lenL = Math.hypot(xBL - xTL, yB - yT) || 1;
    const fL = r / lenL;
    const lenR = Math.hypot(xBR - xTR, yB - yT) || 1;
    const fR = r / lenR;

    ctx.moveTo(xTL + r, yT);
    ctx.lineTo(xTR - r, yT);
    ctx.quadraticCurveTo(xTR, yT, lerp(xTR, xBR, fR), lerp(yT, yB, fR));
    ctx.lineTo(lerp(xTR, xBR, 1 - fR), lerp(yT, yB, 1 - fR));
    ctx.quadraticCurveTo(xBR, yB, xBR - r, yB);
    ctx.lineTo(xBL + r, yB);
    ctx.quadraticCurveTo(xBL, yB, lerp(xBL, xTL, fL), lerp(yB, yT, fL));
    ctx.lineTo(lerp(xBL, xTL, 1 - fL), lerp(yB, yT, 1 - fL));
    ctx.quadraticCurveTo(xTL, yT, xTL + r, yT);
    ctx.closePath();
  };

  const rowSpecs = [
    { yT: -h + 0.29 * u, yB: -h + 0.80 * u },
    { yT: -h + 0.91 * u, yB: -h + 1.40 * u },
  ];
  const halfWidthAtY = (y) => {
    const f = Math.max(0, Math.min(1, (y + h) / h));
    return wTop * 0.5 + (wBot * 0.47 - wTop * 0.5) * f;
  };
  const addAllHoles = (inset = 0) => {
    const cols = 3;
    const marginRatio = 0.14;
    const gapRatio = 0.085;
    for (const row of rowSpecs) {
      const yT = row.yT + inset;
      const yB = row.yB - inset;
      const hwT = halfWidthAtY(yT) * (1 - marginRatio);
      const hwB = halfWidthAtY(yB) * (1 - marginRatio);
      const spanT = hwT * 2;
      const spanB = hwB * 2;
      const gapT = spanT * gapRatio;
      const gapB = spanB * gapRatio;
      const colWT = (spanT - gapT * (cols - 1)) / cols;
      const colWB = (spanB - gapB * (cols - 1)) / cols;
      for (let c = 0; c < cols; c++) {
        const xTL = -hwT + c * (colWT + gapT) + inset * 0.7;
        const xTR = xTL + colWT - inset * 1.4;
        const xBL = -hwB + c * (colWB + gapB) + inset * 0.7;
        const xBR = xBL + colWB - inset * 1.4;
        addSlantedHole(xTL, yT, xTR, xBL, yB, xBR, 0.085 * u);
      }
    }
  };

  // 1. Interior clipped to basket dome: shaded lavender interior + real character face
  ctx.save();
  ctx.beginPath();
  addDomePath();
  ctx.clip();

  const intGrad = ctx.createLinearGradient(0, -h, 0, -rimH * 0.4);
  intGrad.addColorStop(0, "#a992c7");
  intGrad.addColorStop(0.55, "#c5b0df");
  intGrad.addColorStop(1, "#b49dcf");
  ctx.fillStyle = intGrad;
  ctx.fillRect(-wBot * 0.6, -h - 0.1 * u, wBot * 1.2, h + 0.2 * u);

  if (torsoImg && torsoImg.width > 0) {
    const aspect = torsoImg.height / torsoImg.width;
    const drawW = 2.08 * u;
    const drawH = drawW * aspect;
    const eyeNormX = 0.56;
    const eyeNormY = 0.33;
    const targetEyeX = 0.10 * u;
    const targetEyeY = -h + 0.56 * u;

    ctx.save();
    ctx.translate(targetEyeX, targetEyeY);
    ctx.rotate(-R.a_head * 0.55);
    ctx.drawImage(torsoImg, -drawW * eyeNormX, -drawH * eyeNormY, drawW, drawH);
    ctx.restore();
  }

  const innerRoofShade = ctx.createLinearGradient(0, -h, 0, -h + 0.68 * u);
  innerRoofShade.addColorStop(0, "rgba(74, 54, 102, 0.28)");
  innerRoofShade.addColorStop(0.6, "rgba(74, 54, 102, 0.08)");
  innerRoofShade.addColorStop(1, "rgba(74, 54, 102, 0)");
  ctx.fillStyle = innerRoofShade;
  ctx.fillRect(-wBot * 0.6, -h, wBot * 1.2, 0.72 * u);
  ctx.restore();

  // 2. 3D plastic inner bevel
  ctx.save();
  ctx.beginPath();
  addAllHoles(0);
  ctx.lineWidth = 0.075 * u;
  ctx.strokeStyle = "#c9dfee";
  ctx.stroke();
  ctx.restore();

  // 3. Perforated front plastic basket shell
  ctx.beginPath();
  addDomePath();
  addAllHoles(0);
  ctx.fillStyle = "#eaf6fd";
  ctx.fill("evenodd");

  ctx.save();
  ctx.beginPath();
  addDomePath();
  addAllHoles(0);
  ctx.clip("evenodd");
  const sideShade = ctx.createLinearGradient(-wBot * 0.48, 0, wBot * 0.14, 0);
  sideShade.addColorStop(0, "rgba(132, 166, 198, 0.22)");
  sideShade.addColorStop(0.5, "rgba(132, 166, 198, 0.07)");
  sideShade.addColorStop(1, "rgba(132, 166, 198, 0)");
  ctx.fillStyle = sideShade;
  ctx.fillRect(-wBot * 0.55, -h, wBot * 1.1, h);
  ctx.restore();

  ctx.beginPath();
  addAllHoles(0);
  ctx.lineWidth = 0.032 * u;
  ctx.strokeStyle = "#6c8499";
  ctx.stroke();

  ctx.beginPath();
  addDomePath();
  ctx.lineWidth = 0.044 * u;
  ctx.strokeStyle = "#546b7f";
  ctx.lineJoin = "round";
  ctx.stroke();

  // 4. Continuous thick bottom rim lip curving into upturned flipper handles
  ctx.beginPath();
  const lipY0 = -rimH;
  const lipY1 = 0;
  const lipHalf = wBot * 0.50;
  ctx.moveTo(-lipHalf * 0.94, lipY0);
  ctx.lineTo(lipHalf * 0.94, lipY0);
  ctx.quadraticCurveTo(lipHalf * 1.10, lipY0 - 0.02 * u, lipHalf * 1.24, lipY0 - 0.22 * u);
  ctx.quadraticCurveTo(lipHalf * 1.35, lipY0 - 0.34 * u, lipHalf * 1.40, lipY0 - 0.22 * u);
  ctx.quadraticCurveTo(lipHalf * 1.42, lipY0 - 0.02 * u, lipHalf * 1.14, lipY1 - 0.02 * u);
  ctx.quadraticCurveTo(lipHalf * 1.02, lipY1, lipHalf * 0.88, lipY1);
  ctx.lineTo(-lipHalf * 0.88, lipY1);
  ctx.quadraticCurveTo(-lipHalf * 1.02, lipY1, -lipHalf * 1.14, lipY1 - 0.02 * u);
  ctx.quadraticCurveTo(-lipHalf * 1.42, lipY0 - 0.02 * u, -lipHalf * 1.40, lipY0 - 0.22 * u);
  ctx.quadraticCurveTo(-lipHalf * 1.35, lipY0 - 0.34 * u, -lipHalf * 1.24, lipY0 - 0.22 * u);
  ctx.quadraticCurveTo(-lipHalf * 1.10, lipY0 - 0.02 * u, -lipHalf * 0.94, lipY0);
  ctx.closePath();

  const rimGrad = ctx.createLinearGradient(0, lipY0 - 0.2 * u, 0, lipY1);
  rimGrad.addColorStop(0, "#f2fafe");
  rimGrad.addColorStop(0.65, "#e2f1fb");
  rimGrad.addColorStop(1, "#cfe5f4");
  ctx.fillStyle = rimGrad;
  ctx.fill();
  ctx.lineWidth = 0.044 * u;
  ctx.strokeStyle = "#546b7f";
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-wTop * 0.22, -h + 0.11 * u);
  ctx.lineTo(wTop * 0.22, -h + 0.11 * u);
  ctx.lineWidth = 0.052 * u;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.restore();
}

export const laundryBasketAccessory = {
  id: "laundry_basket",
  mode: "replace",
  render(ctx, { torsoImg, R, projectors }) {
    drawLaundryBasketCharacter(ctx, torsoImg, R, projectors.wx, projectors.wz, projectors.PPU);
  },
};
