/**
 * Pluggable accessory: Bluey-style floor cushion used as a "cushion train"
 * seat. Mode: "overlay" — `renderBehind` draws the plump cushion body under
 * the seated rider, `render` draws the front lip, piping, and pull rope so
 * the rider reads as sitting *in* the cushion rather than on a flat disc.
 *
 * Scene usage:
 *   "accessory": "cushion_train",
 *   "accessoryWindows": [[102.0, 112.0]],
 *   "accessoryOptions": { "color": "#f6c453", "trim": "#e88ca0" }
 * Windows/options are generic engine support (see accessories/index.js);
 * without windows the cushion is always visible, like other accessories.
 */

function cushionFrame(R, projectors) {
  const { PPU, wx, wz } = projectors;
  return {
    u: PPU,
    cx: wx(0.02),
    // Ground-contact line of the cushion in actor-local space.
    groundY: wz(R.floor_z + 0.02),
  };
}

function drawCushionBody(ctx, { u, cx, groundY }, options, frontLipOnly) {
  const color = options?.color || "#f6c453";
  const trim = options?.trim || "#e88ca0";
  const w = 2.45 * u;
  const h = 0.62 * u;
  const topY = groundY - h;

  ctx.save();
  ctx.translate(cx, groundY);
  ctx.lineJoin = "round";

  if (!frontLipOnly) {
    // Plump squashed cushion silhouette with a soft cel-shaded underside.
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.34);
    ctx.quadraticCurveTo(-w * 0.52, -h * 0.92, -w * 0.30, -h * 0.98);
    ctx.quadraticCurveTo(0, -h * 1.10, w * 0.30, -h * 0.98);
    ctx.quadraticCurveTo(w * 0.52, -h * 0.92, w * 0.5, -h * 0.34);
    ctx.quadraticCurveTo(w * 0.46, -h * 0.02, w * 0.30, 0);
    ctx.lineTo(-w * 0.30, 0);
    ctx.quadraticCurveTo(-w * 0.46, -h * 0.02, -w * 0.5, -h * 0.34);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 0.035 * u;
    ctx.strokeStyle = "#7a4a3a";
    ctx.stroke();

    // Cel shadow band along the bottom edge.
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(122, 74, 58, 0.20)";
    ctx.fillRect(-w * 0.52, -h * 0.30, w * 1.04, h * 0.30);
    ctx.restore();

    // Tufting button dimples.
    ctx.fillStyle = "rgba(122, 74, 58, 0.35)";
    for (const bx of [-0.28, 0, 0.28]) {
      ctx.beginPath();
      ctx.ellipse(bx * w, -h * 0.66, 0.045 * u, 0.028 * u, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Front lip overlapping the rider's legs, with trim piping.
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.40);
    ctx.quadraticCurveTo(0, -h * 0.14, w * 0.5, -h * 0.40);
    ctx.quadraticCurveTo(w * 0.46, -h * 0.02, w * 0.30, 0);
    ctx.lineTo(-w * 0.30, 0);
    ctx.quadraticCurveTo(-w * 0.46, -h * 0.02, -w * 0.5, -h * 0.40);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 0.035 * u;
    ctx.strokeStyle = "#7a4a3a";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.40);
    ctx.quadraticCurveTo(0, -h * 0.14, w * 0.5, -h * 0.40);
    ctx.lineWidth = 0.07 * u;
    ctx.strokeStyle = trim;
    ctx.lineCap = "round";
    ctx.stroke();

    // Short pull rope from the front of the cushion (the "train" coupling).
    ctx.beginPath();
    ctx.moveTo(w * 0.34, -h * 0.30);
    ctx.quadraticCurveTo(w * 0.62, -h * 0.42, w * 0.86, -h * 0.72);
    ctx.lineWidth = 0.045 * u;
    ctx.strokeStyle = "#8a6a4f";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.86, -h * 0.72, 0.055 * u, 0, Math.PI * 2);
    ctx.fillStyle = trim;
    ctx.fill();
    ctx.lineWidth = 0.025 * u;
    ctx.strokeStyle = "#7a4a3a";
    ctx.stroke();
  }

  ctx.restore();
  return topY;
}

export const cushionTrainAccessory = {
  id: "cushion_train",
  mode: "overlay",

  renderBehind(ctx, { R, projectors, accessoryOptions = null }) {
    drawCushionBody(ctx, cushionFrame(R, projectors), accessoryOptions, false);
  },

  render(ctx, { R, projectors, accessoryOptions = null }) {
    drawCushionBody(ctx, cushionFrame(R, projectors), accessoryOptions, true);
  },
};
