/**
 * Pluggable bone-tracked accessory: Cute mint-green scalloped umbrella with pink polka dots,
 * hanging pastel yellow/pink bobbles, pale-blue shaft, curved pink J-handle gripped inside
 * a curled paw clasp, and live rain bounces.
 * Mode: "overlay" — anchored to the actor's near paw (`R.M_an_h`) and angled cleanly overhead.
 */
import { matTransform } from "../math.js";

export const polkaUmbrellaAccessory = {
  id: "polka_umbrella",
  mode: "overlay",
  render(ctx, { R, projectors, t = 0 }) {
    const { PPU, wx, wz } = projectors;
    const handPt = matTransform(R.M_an_h, R.sh_near_x - R.arm_len + 0.16, R.sh_near_z);
    const hx = wx(handPt[0]);
    const hy = wz(handPt[1]);
    const u = PPU * (R.tw / 1.85);

    const gentleSway = Math.sin(t * 3.1) * 0.024;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-0.24 + gentleSway);
    ctx.scale(R.sx, R.sz);

    const poleLen = 2.75 * u;
    const canopyR = 2.22 * u;
    const canopyH = 1.24 * u;

    // 1. Curved pink J-handle gripped at the paw
    ctx.beginPath();
    ctx.moveTo(0, -0.10 * u);
    ctx.lineTo(0, 0.24 * u);
    ctx.arc(0.22 * u, 0.24 * u, 0.22 * u, Math.PI, 0, true);
    ctx.lineWidth = 0.15 * u;
    ctx.strokeStyle = "#5c3b4c";
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.lineWidth = 0.095 * u;
    ctx.strokeStyle = "#f997ba";
    ctx.stroke();

    // Small white clasp collar right above J-handle
    ctx.fillStyle = "#e6f2f7";
    ctx.strokeStyle = "#4d5d6b";
    ctx.lineWidth = 0.026 * u;
    ctx.beginPath();
    ctx.roundRect(-0.075 * u, -0.16 * u, 0.15 * u, 0.11 * u, 0.03 * u);
    ctx.fill();
    ctx.stroke();

    // 2. Pale sky-blue umbrella shaft
    ctx.beginPath();
    ctx.moveTo(-0.048 * u, -0.16 * u);
    ctx.lineTo(-0.042 * u, -poleLen);
    ctx.lineTo(0.042 * u, -poleLen);
    ctx.lineTo(0.048 * u, -0.16 * u);
    ctx.closePath();
    ctx.fillStyle = "#c4e2ec";
    ctx.fill();
    ctx.lineWidth = 0.030 * u;
    ctx.strokeStyle = "#4c626e";
    ctx.stroke();

    // 2b. Curled cream paw fingers wrapping OVER the handle grip so the umbrella is physically held
    ctx.fillStyle = "#fbf2e3";
    ctx.strokeStyle = "#967459";
    ctx.lineWidth = 0.028 * u;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.ellipse(-0.01 * u, (-0.06 + i * 0.095) * u, 0.14 * u, 0.052 * u, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 3. Underside shadow inside canopy dome
    ctx.save();
    ctx.translate(0, -poleLen);

    ctx.beginPath();
    ctx.ellipse(0, 0.06 * u, canopyR * 0.94, 0.26 * u, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#5ca96c";
    ctx.fill();
    ctx.lineWidth = 0.034 * u;
    ctx.strokeStyle = "#3f6e4b";
    ctx.stroke();

    ctx.fillStyle = "#c4e2ec";
    ctx.beginPath();
    ctx.roundRect(-0.11 * u, -0.06 * u, 0.22 * u, 0.16 * u, 0.04 * u);
    ctx.fill();
    ctx.stroke();

    // 4. Scalloped mint-green dome canopy
    const buildCanopyPath = () => {
      ctx.beginPath();
      ctx.moveTo(-canopyR, 0.04 * u);
      ctx.bezierCurveTo(
        -canopyR * 0.92, -canopyH * 0.98,
        -canopyR * 0.36, -canopyH * 1.18,
        0, -canopyH * 1.16,
      );
      ctx.bezierCurveTo(
        canopyR * 0.36, -canopyH * 1.18,
        canopyR * 0.92, -canopyH * 0.98,
        canopyR, 0.04 * u,
      );
      const sPts = [-canopyR, -canopyR * 0.36, canopyR * 0.36, canopyR];
      for (let i = sPts.length - 1; i > 0; i--) {
        const x1 = sPts[i];
        const x0 = sPts[i - 1];
        const xm = (x0 + x1) * 0.5;
        ctx.quadraticCurveTo(xm, -0.10 * u, x0, 0.04 * u);
      }
      ctx.closePath();
    };

    buildCanopyPath();
    const domeGrad = ctx.createLinearGradient(0, -canopyH * 1.16, 0, 0.08 * u);
    domeGrad.addColorStop(0, "#a6f09e");
    domeGrad.addColorStop(0.55, "#87e083");
    domeGrad.addColorStop(1, "#6ecf70");
    ctx.fillStyle = domeGrad;
    ctx.fill();

    ctx.save();
    buildCanopyPath();
    ctx.clip();

    const dots = [
      [-1.12, -0.44, 0.22, 0.16, -0.25],
      [-0.36, -0.78, 0.23, 0.17, -0.10],
      [0.48, -0.66, 0.24, 0.17, 0.16],
      [1.24, -0.34, 0.21, 0.15, 0.28],
      [-0.78, -0.12, 0.19, 0.14, -0.15],
      [0.14, -0.22, 0.22, 0.16, 0.05],
      [0.92, -0.06, 0.18, 0.13, 0.18],
    ];
    ctx.fillStyle = "#ffc0d6";
    for (const [dx, dy, rx, ry, rot] of dots) {
      ctx.beginPath();
      ctx.ellipse(dx * u, dy * u, rx * u, ry * u, rot, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(63, 110, 75, 0.45)";
    ctx.lineWidth = 0.032 * u;
    for (const tx of [-canopyR * 0.36, canopyR * 0.36]) {
      ctx.beginPath();
      ctx.moveTo(0, -canopyH * 1.16);
      ctx.quadraticCurveTo(tx * 0.65, -canopyH * 0.68, tx, 0.04 * u);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
    ctx.lineWidth = 0.075 * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, -0.12 * u, canopyR * 0.66, -Math.PI * 0.72, -Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();

    buildCanopyPath();
    ctx.lineWidth = 0.044 * u;
    ctx.strokeStyle = "#3f6e4b";
    ctx.lineJoin = "round";
    ctx.stroke();

    // 5. Pastel yellow & pink pom-pom bobbles hanging from tips + top finial bead
    const bobbles = [
      [-canopyR, 0.08 * u, "#ff97ba"],
      [-canopyR * 0.36, 0.10 * u, "#ffe586"],
      [canopyR * 0.36, 0.10 * u, "#ff97ba"],
      [canopyR, 0.08 * u, "#ffe586"],
      [0, -canopyH * 1.20, "#ffe586"],
    ];
    for (const [bx, by, color] of bobbles) {
      ctx.beginPath();
      ctx.arc(bx, by, 0.115 * u, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 0.030 * u;
      ctx.strokeStyle = "#4d594b";
      ctx.stroke();
    }

    // 6. Animated tiny white raindrop bounces splashing on top of canopy
    const splashes = [
      [-0.75 * u, -0.86 * u, 0.0],
      [0.42 * u, -1.04 * u, 0.45],
      [1.06 * u, -0.68 * u, 0.78],
    ];
    for (const [sx, sy, offset] of splashes) {
      const cyc = (t * 2.1 + offset) % 1;
      if (cyc > 0.42) continue;
      const uSp = cyc / 0.42;
      const spread = (0.08 + uSp * 0.16) * u;
      const lift = Math.sin(Math.PI * uSp) * 0.18 * u;
      ctx.strokeStyle = `rgba(245, 252, 255, ${(1 - uSp * 0.8).toFixed(2)})`;
      ctx.lineWidth = 0.032 * u;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sx - spread, sy - lift);
      ctx.lineTo(sx - spread * 0.35, sy);
      ctx.moveTo(sx + spread * 0.35, sy);
      ctx.lineTo(sx + spread, sy - lift);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
  },
};
