/**
 * Pluggable bone-tracked accessory: Bluey's oversized corrugated cardboard box shelter
 * + small cardboard roll cradled snugly in paw for rainy porch scenes.
 * Mode: "overlay" with `renderBehind` (dark interior back & rear skirt behind body)
 * and `render` (tilted roof visor over ears, red-striped side flap, brow shadow, and held tube).
 */
import { matTransform } from "../math.js";

function computeBoxFrame(R, projectors) {
  const { PPU, wx, wz } = projectors;
  const u = PPU * (R.tw / 1.85);
  const headPt = matTransform(R.M_head, 0.0, R.torso_z0 + R.th * 0.62);
  return {
    u,
    hx: wx(headPt[0]),
    hy: wz(headPt[1]),
    tilt: -R.a_head * 0.25,
  };
}

export const cardboardBoxAccessory = {
  id: "cardboard_box",
  mode: "overlay",
  armFarForearmInFront: true,

  renderBehind(ctx, { R, projectors }) {
    const { u, hx, hy, tilt } = computeBoxFrame(R, projectors);

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(tilt);
    ctx.scale(R.sx, R.sz);

    // Compact dark cardboard interior cavity hugging Bluey's head & shoulders
    ctx.beginPath();
    ctx.moveTo(-1.04 * u, -1.42 * u);
    ctx.lineTo(0.82 * u, -1.30 * u);
    ctx.lineTo(0.92 * u, 1.04 * u);
    ctx.quadraticCurveTo(0.95 * u, 1.20 * u, 0.72 * u, 1.26 * u);
    ctx.lineTo(-1.18 * u, 1.22 * u);
    ctx.quadraticCurveTo(-1.34 * u, 1.12 * u, -1.26 * u, 0.92 * u);
    ctx.closePath();

    const intGrad = ctx.createLinearGradient(0, -1.42 * u, 0, 1.24 * u);
    intGrad.addColorStop(0, "#433328");
    intGrad.addColorStop(0.45, "#604b3b");
    intGrad.addColorStop(1, "#7b624d");
    ctx.fillStyle = intGrad;
    ctx.fill();
    ctx.lineWidth = 0.044 * u;
    ctx.strokeStyle = "#48362a";
    ctx.lineJoin = "round";
    ctx.stroke();

    // Tight right-side cardboard flap contour tucked cleanly beside Bluey's shoulder
    ctx.beginPath();
    ctx.moveTo(0.66 * u, -1.04 * u);
    ctx.lineTo(0.82 * u, -1.00 * u);
    ctx.lineTo(0.94 * u, 0.96 * u);
    ctx.quadraticCurveTo(1.02 * u, 1.10 * u, 0.80 * u, 1.20 * u);
    ctx.lineTo(0.64 * u, 1.12 * u);
    ctx.closePath();
    ctx.fillStyle = "#a2866a";
    ctx.fill();
    ctx.lineWidth = 0.040 * u;
    ctx.strokeStyle = "#48362a";
    ctx.stroke();

    ctx.restore();
  },

  render(ctx, { charConfig, R, projectors }) {
    const { PPU, wx, wz } = projectors;
    const { u, hx, hy, tilt } = computeBoxFrame(R, projectors);

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(tilt);
    ctx.scale(R.sx, R.sz);

    // 1. Subtle overhead cast shadow directly under the cardboard visor brim
    const brimY = -0.66 * u;
    const shadowGrad = ctx.createLinearGradient(0, brimY, 0, brimY + 0.28 * u);
    shadowGrad.addColorStop(0, "rgba(38, 28, 22, 0.24)");
    shadowGrad.addColorStop(1, "rgba(38, 28, 22, 0)");
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(-0.78 * u, brimY, 1.62 * u, 0.28 * u);

    // 2. Left outer wall panel (back side of Bluey, never covers eyes/snout)
    ctx.beginPath();
    ctx.moveTo(-0.84 * u, -1.44 * u);
    ctx.lineTo(-0.56 * u, -1.28 * u);
    ctx.lineTo(-0.82 * u, 0.58 * u);
    ctx.lineTo(-1.32 * u, 0.86 * u);
    ctx.quadraticCurveTo(-1.40 * u, 0.72 * u, -1.32 * u, 0.52 * u);
    ctx.lineTo(-1.04 * u, -1.26 * u);
    ctx.closePath();
    ctx.fillStyle = "#b89c7e";
    ctx.fill();

    // Iconic muted red vertical shipping stripe along the left box side
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-1.02 * u, -1.42 * u);
    ctx.lineTo(-0.82 * u, -1.34 * u);
    ctx.lineTo(-1.10 * u, 0.78 * u);
    ctx.lineTo(-1.30 * u, 0.84 * u);
    ctx.closePath();
    ctx.fillStyle = "#9c4b49";
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 0.044 * u;
    ctx.strokeStyle = "#48362a";
    ctx.lineJoin = "round";
    ctx.stroke();

    // Inner fold thickness along left side flap edge
    ctx.beginPath();
    ctx.moveTo(-0.56 * u, -1.28 * u);
    ctx.lineTo(-0.82 * u, 0.58 * u);
    ctx.lineTo(-0.70 * u, 0.62 * u);
    ctx.lineTo(-0.46 * u, -1.22 * u);
    ctx.closePath();
    ctx.fillStyle = "#8f755b";
    ctx.fill();
    ctx.lineWidth = 0.032 * u;
    ctx.strokeStyle = "#48362a";
    ctx.stroke();

    // 3. Wide corrugated top roof panel & angled visor covering BOTH ears cleanly above Bluey's eyes
    ctx.beginPath();
    ctx.moveTo(-0.84 * u, -1.44 * u);
    ctx.lineTo(0.80 * u, -1.30 * u);
    ctx.lineTo(1.00 * u, -0.68 * u);
    ctx.lineTo(-0.60 * u, -0.80 * u);
    ctx.closePath();
    const roofGrad = ctx.createLinearGradient(0, -1.44 * u, 0, -0.68 * u);
    roofGrad.addColorStop(0, "#ceb496");
    roofGrad.addColorStop(1, "#bca080");
    ctx.fillStyle = roofGrad;
    ctx.fill();
    ctx.lineWidth = 0.044 * u;
    ctx.strokeStyle = "#48362a";
    ctx.lineJoin = "round";
    ctx.stroke();

    // Thick corrugated front visor rim strip
    ctx.beginPath();
    ctx.moveTo(-0.60 * u, -0.80 * u);
    ctx.lineTo(1.00 * u, -0.68 * u);
    ctx.lineTo(0.97 * u, -0.58 * u);
    ctx.lineTo(-0.62 * u, -0.70 * u);
    ctx.closePath();
    ctx.fillStyle = "#8a7057";
    ctx.fill();
    ctx.lineWidth = 0.034 * u;
    ctx.strokeStyle = "#48362a";
    ctx.stroke();

    ctx.restore();

    // 4. Small rolled cardboard tube cradled snugly in Bluey's visible right paw
    const tubePt = matTransform(R.M_af_h, R.sh_far_x + R.arm_len - 0.20, R.sh_far_z);
    const tx = wx(tubePt[0]) - 0.04 * u;
    const ty = wz(tubePt[1]) - 0.14 * u;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(-0.56);
    ctx.scale(R.sx, R.sz);

    const tW = 0.15 * u;
    const tH = 0.30 * u;
    ctx.beginPath();
    ctx.roundRect(-tW * 0.5, -tH * 0.55, tW, tH, 0.04 * u);
    ctx.fillStyle = "#d9be98";
    ctx.fill();
    ctx.lineWidth = 0.028 * u;
    ctx.strokeStyle = "#5c4534";
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, -tH * 0.52, tW * 0.44, tW * 0.24, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#775941";
    ctx.fill();
    ctx.stroke();

    // Soft white-blue thumb pad wrapping over the bottom of the cardboard roll
    ctx.fillStyle = charConfig?.modularRig?.pawColor || "#ffffff";
    ctx.strokeStyle = charConfig?.modularRig?.pawOutline || "#3c5870";
    ctx.lineWidth = 0.024 * u;
    ctx.beginPath();
    ctx.ellipse(0.03 * u, 0.09 * u, 0.12 * u, 0.065 * u, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  },
};
