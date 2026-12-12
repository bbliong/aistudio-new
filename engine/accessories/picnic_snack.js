import { matTransform } from "../math.js";

/** Small bread-and-lettuce sandwich carried by the near hand during dining. */
export const picnicSnackAccessory = {
  id: "picnic_snack",
  mode: "overlay",
  render(ctx, { R, projectors }) {
    const { PPU, wx, wz } = projectors;
    const hand = matTransform(R.M_an_h, R.sh_near_x - R.arm_len + 0.14, R.sh_near_z);
    ctx.save();
    ctx.translate(wx(hand[0]), wz(hand[1]) - PPU * 0.07);
    ctx.rotate(-0.12 - (R.dining?.wrist ?? 0));
    ctx.scale(PPU * R.sx, PPU * R.sz);
    // Each completed bite removes a round piece from the crust.
    for (let bite = 0; bite < Math.min(R.dining?.biteCount ?? 0, 2); bite++) {
      ctx.beginPath();
      ctx.rect(-0.3, -0.25, 0.6, 0.5);
      ctx.moveTo(0.34 - bite * 0.10, -0.085);
      ctx.arc(0.24 - bite * 0.10, -0.085, 0.10, 0, 2 * Math.PI);
      ctx.clip("evenodd");
    }
    ctx.lineWidth = 0.023;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#7e4745";

    // Lower crust, crisp lettuce, and soft golden upper roll.
    ctx.fillStyle = "#ec9967";
    ctx.beginPath();
    ctx.ellipse(0, 0.045, 0.24, 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#92bd5c";
    ctx.beginPath();
    ctx.moveTo(-0.245, 0.005);
    ctx.lineTo(-0.18, -0.05);
    ctx.lineTo(-0.11, -0.015);
    ctx.lineTo(-0.025, -0.06);
    ctx.lineTo(0.07, -0.025);
    ctx.lineTo(0.16, -0.055);
    ctx.lineTo(0.245, 0.005);
    ctx.lineTo(0.19, 0.055);
    ctx.lineTo(-0.20, 0.055);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffcc8d";
    ctx.beginPath();
    ctx.ellipse(0, -0.045, 0.235, 0.115, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(0.20, 0.01, 0, 0.01);
    ctx.quadraticCurveTo(-0.21, 0.01, -0.235, -0.045);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff0c7";
    for (const [x, y] of [[-0.12, -0.10], [-0.025, -0.125], [0.09, -0.09]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, 0.025, 0.009, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
