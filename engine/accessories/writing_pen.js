/**
 * Pluggable bone-tracked accessory: Chunky Bluey-style multi-color click pen
 * with curled paw-finger grip wrap.
 * Mode: "overlay" — tracks the desk-side hand bone (`R.M_af_h` when facing left writing,
 * `R.M_an_h` when turned right with hand resting back on the notepad).
 */
import { matTransform } from "../math.js";

export const writingPenAccessory = {
  id: "writing_pen",
  mode: "overlay",
  render(ctx, { charConfig, pathState, R, projectors, t = 0 }) {
    const { PPU, wx, wz } = projectors;
    const fxSign = Math.sign(pathState?.fx || 1) || 1;
    const useNear = fxSign > 0;
    const handMat = useNear ? R.M_an_h : R.M_af_h;
    const tipX = useNear ? R.sh_near_x - R.arm_len + 0.14 : R.sh_far_x + R.arm_len - 0.14;
    const tipZ = useNear ? R.sh_near_z : R.sh_far_z;
    const handPt = matTransform(handMat, tipX, tipZ);

    const px = wx(handPt[0]);
    const py = wz(handPt[1]) + 0.02 * PPU;
    const u = PPU * (R.tw / 1.85) * 0.78;

    const writingAmt = fxSign < 0 ? 1 : 0.08;
    const wiggleRad = Math.sin(t * 14.5) * 0.06 * writingAmt;
    const bobY = Math.sin(t * 29.0) * 0.012 * u * writingAmt;

    ctx.save();
    ctx.translate(px, py + bobY);
    ctx.rotate(wiggleRad + (useNear ? -0.06 : 0.06));
    ctx.scale(R.sx, R.sz);

    const barrelW = 0.17 * u;
    const barrelH = 0.70 * u;

    // 1. Dark nib & tapered cone pointing straight down onto the yellow notepad
    ctx.beginPath();
    ctx.moveTo(-barrelW * 0.42, 0.08 * u);
    ctx.lineTo(0, 0.27 * u);
    ctx.lineTo(barrelW * 0.42, 0.08 * u);
    ctx.closePath();
    ctx.fillStyle = "#485464";
    ctx.fill();
    ctx.lineWidth = 0.028 * u;
    ctx.strokeStyle = "#2f3844";
    ctx.lineJoin = "round";
    ctx.stroke();

    // 2. Chunky white main pen barrel
    ctx.beginPath();
    ctx.roundRect(-barrelW * 0.5, -barrelH + 0.10 * u, barrelW, barrelH, barrelW * 0.44);
    ctx.fillStyle = "#f4f7fb";
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#8bc5c8";
    ctx.fillRect(-barrelW * 0.6, -0.12 * u, barrelW * 1.2, 0.24 * u);
    ctx.restore();

    ctx.lineWidth = 0.032 * u;
    ctx.strokeStyle = "#3c4654";
    ctx.stroke();

    // 3. Multi-color red & blue click sliders along the upper barrel
    ctx.fillStyle = "#d95b5b";
    ctx.strokeStyle = "#3c4654";
    ctx.lineWidth = 0.024 * u;
    ctx.beginPath();
    ctx.roundRect(-barrelW * 0.68, -barrelH + 0.18 * u, barrelW * 0.34, 0.18 * u, 0.04 * u);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#528ec9";
    ctx.beginPath();
    ctx.roundRect(barrelW * 0.34, -barrelH + 0.20 * u, barrelW * 0.34, 0.18 * u, 0.04 * u);
    ctx.fill();
    ctx.stroke();

    // 4. Rounded top clicker plunger
    ctx.beginPath();
    ctx.roundRect(-barrelW * 0.28, -barrelH, barrelW * 0.56, 0.13 * u, 0.05 * u);
    ctx.fillStyle = "#d9e2ec";
    ctx.fill();
    ctx.lineWidth = 0.028 * u;
    ctx.strokeStyle = "#3c4654";
    ctx.stroke();

    // 5. Curled cream paw fingers wrapping over the grip so pen feels physically held
    ctx.fillStyle = charConfig?.modularRig?.pawColor || "#fbf2e3";
    ctx.strokeStyle = charConfig?.modularRig?.pawOutline || "#9c826d";
    ctx.lineWidth = 0.026 * u;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.ellipse(0.01 * u, (-0.07 + i * 0.085) * u, 0.135 * u, 0.046 * u, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  },
};
