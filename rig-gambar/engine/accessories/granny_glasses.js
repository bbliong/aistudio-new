/**
 * Pluggable bone-tracked accessory: Granny's chunky purple flower glasses.
 * Mode: "overlay" — rendered on top of the character's head, tracking `R.M_head`.
 */
import { matTransform } from "../math.js";
import { getModularHeadMetrics } from "../modular_rig.js";

export const grannyGlassesAccessory = {
  id: "granny_glasses",
  mode: "overlay",
  render(ctx, { charConfig = null, R, projectors }) {
    const { PPU, wx, wz } = projectors;
    const isModular = charConfig?.rigMode === "modular_full";
    const headMetrics = isModular ? getModularHeadMetrics(R, charConfig) : null;
    const headAnchor = isModular
      ? headMetrics.eyeCenter
      : matTransform(
          R.M_head,
          0.16 + (R.turnHeadLeadX || 0),
          R.torso_z0 + R.th * 0.61,
        );
    const gx = wx(headAnchor[0]);
    const gy = wz(headAnchor[1]);
    const unit = PPU * (R.tw / 1.85);

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(isModular ? headMetrics.headAngle : -R.a_head);
    ctx.scale(R.sx, R.sz);

    const drawFlowerLens = (cx) => {
      ctx.save();
      ctx.translate(cx, 0);
      ctx.beginPath();
      const petals = 8;
      for (let i = 0; i < petals; i++) {
        const a0 = (i / petals) * Math.PI * 2;
        const a1 = ((i + 0.5) / petals) * Math.PI * 2;
        const a2 = ((i + 1) / petals) * Math.PI * 2;
        const rIn = 0.22 * unit;
        const rOut = 0.30 * unit;
        if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        ctx.quadraticCurveTo(
          Math.cos(a1) * rOut,
          Math.sin(a1) * rOut,
          Math.cos(a2) * rIn,
          Math.sin(a2) * rIn,
        );
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(210, 150, 240, 0.14)";
      ctx.fill();
      ctx.lineWidth = 0.088 * unit;
      ctx.strokeStyle = "#b552cb";
      ctx.stroke();
      ctx.lineWidth = 0.028 * unit;
      ctx.strokeStyle = "#482654";
      ctx.stroke();
      ctx.restore();
    };

    drawFlowerLens(-0.21 * unit);
    drawFlowerLens(0.28 * unit);

    // Bridge & temple stem
    ctx.beginPath();
    ctx.moveTo(-0.02 * unit, 0);
    ctx.lineTo(0.09 * unit, 0);
    ctx.moveTo(-0.46 * unit, -0.02 * unit);
    ctx.lineTo(-0.78 * unit, 0.05 * unit);
    ctx.lineWidth = 0.075 * unit;
    ctx.strokeStyle = "#b552cb";
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.restore();
  },
};
