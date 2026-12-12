import { matTransform } from "../math.js";

/** Illustrated lime slice, held by its rind at the near paw. */
export const limeWedgeAccessory = {
  id: "lime_wedge",
  mode: "overlay",
  render(ctx, { R, projectors: { wx, wz, PPU } }) {
    const hand = matTransform(R.M_an_h, R.sh_near_x - R.arm_len + 0.14, R.sh_near_z);
    ctx.save();
    ctx.translate(wx(hand[0]), wz(hand[1]) - 0.14 * PPU);
    ctx.scale(PPU * R.sx, PPU * R.sz);
    ctx.rotate(-0.36 - (R.dining?.wrist ?? 0));
    if (R.dining?.biteCount > 0) {
      ctx.beginPath();
      ctx.rect(-0.4, -0.4, 0.8, 0.8);
      ctx.moveTo(0.24, -0.10);
      ctx.arc(0.13, -0.10, 0.11, 0, Math.PI * 2);
      ctx.clip("evenodd");
    }
    ctx.lineJoin = "round";
    for (const [radius, color] of [[0.32, "#54794e"], [0.296, "#9cc653"], [0.255, "#fbefab"]]) {
      ctx.beginPath();
      ctx.arc(0, -0.10, radius, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, -0.085);
      ctx.arc(0, -0.10, 0.222, i * Math.PI / 4 + 0.08, (i + 1) * Math.PI / 4 - 0.08);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? "#c1d75c" : "#d5df77";
      ctx.fill();
    }
    ctx.restore();
  },
};
