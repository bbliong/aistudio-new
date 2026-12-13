import { drawRiggedBody } from "../engine/actor_drawer.js";
import { createWorldProjectors } from "../engine/path.js";
import { getRigArtwork } from "../engine/rig_pose_art.js";
import { ANCHORS, evaluateManualRig, getRigPoints, LINES } from "./rig-controls.js";
import { FLOOR, HEIGHT, WIDTH } from "./rig-library.js";

const view = { view: "right", fx: 1, speed: 0, scale: 1 };
const projectors = createWorldProjectors(WIDTH, HEIGHT);
const finish = { meshSkinning: true };

export function createRigPreview(canvas, overlay) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const ground = document.createElement("canvas");
  ground.width = WIDTH;
  ground.height = HEIGHT;
  const grid = ground.getContext("2d");
  grid.fillStyle = "#26303d";
  grid.fillRect(0, 0, WIDTH, HEIGHT);
  grid.fillStyle = "#222a34";
  grid.fillRect(0, FLOOR, WIDTH, HEIGHT - FLOOR);
  grid.strokeStyle = "#ffffff09";
  grid.beginPath();
  for (let x = 0; x <= WIDTH; x += 40) {
    grid.moveTo(x, 0);
    grid.lineTo(x, HEIGHT);
  }
  for (let y = FLOOR % 40; y < HEIGHT; y += 40) {
    grid.moveTo(0, y);
    grid.lineTo(WIDTH, y);
  }
  grid.stroke();
  grid.fillStyle = "#8ba5bd57";
  grid.fillRect(0, FLOOR, WIDTH, 1);

  function draw({ pack, charConfig, pose, expression, pins, scale, mode, showPoints, selected, time }) {
    const R = evaluateManualRig(pose, charConfig);
    const points = getRigPoints(R, charConfig, pins);
    const baseX = projectors.wx(0.02);
    const baseY = projectors.wz(R.floor_z);
    const toCanvas = ([x, z]) => [
      WIDTH / 2 + (projectors.wx(x) - baseX) * scale,
      FLOOR + (projectors.wz(z) - baseY) * scale,
    ];
    const screen = Object.fromEntries(Object.entries(points).map(([id, point]) => [id, toCanvas(point.at)]));

    ctx.drawImage(ground, 0, 0);
    const artwork = getRigArtwork(R, charConfig);
    const contact = artwork ? toCanvas(artwork.project(0.5, 1)) : screen.root;
    const shadowWidth = artwork ? 188 : Math.abs(R.hip_deg) > 50 ? 130 : 83;
    ctx.save();
    ctx.translate(contact[0], artwork ? contact[1] + 4 : FLOOR + 6);
    ctx.scale(shadowWidth * scale, 13 * scale);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, "#090e18b3");
    shadow.addColorStop(1, "#090e1800");
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    ctx.save();
    ctx.translate(WIDTH / 2, FLOOR);
    ctx.scale(scale, scale);
    ctx.translate(-baseX, -baseY);
    ctx.imageSmoothingQuality = "high";
    drawRiggedBody(ctx, {
      charConfig, images: pack.images, pathState: view, R, projectors,
      finish, draft: true, exprKey: expression, t: time, baseFootX: baseX, baseFootY: baseY,
    });
    ctx.restore();

    const onArtwork = (id) => !artwork || Object.hasOwn(artwork.pins, id);
    const visible = showPoints
      ? Object.keys(points).filter((id) => {
        if (mode === "rig") return Object.hasOwn(ANCHORS, id);
        if (id.startsWith("pin-")) return true;
        return onArtwork(id) && (id === "root" || points[id].controls.length);
      })
      : [];
    if (visible.length) {
      ctx.strokeStyle = mode === "rig" ? "#97dffe9c" : "#adffc6a8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const [a, b] of LINES) {
        if (!onArtwork(a) || !onArtwork(b)) continue;
        ctx.moveTo(...screen[a]);
        ctx.lineTo(...screen[b]);
      }
      for (const pin of pins) {
        ctx.moveTo(...screen[pin.source]);
        ctx.lineTo(...screen[pin.id]);
      }
      ctx.stroke();
    }

    for (const button of overlay.children) {
      if (!visible.includes(button.dataset.point)) button.remove();
    }
    for (const id of visible) {
      let button = overlay.children.namedItem(id);
      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.id = id;
        button.dataset.point = id;
        button.title = points[id].label;
        button.setAttribute("aria-label", points[id].label);
        overlay.append(button);
      }
      button.classList.toggle("calibrate", mode === "rig");
      button.classList.toggle("custom", id.startsWith("pin-"));
      button.style.left = `${screen[id][0] / WIDTH * 100}%`;
      button.style.top = `${screen[id][1] / HEIGHT * 100}%`;
      button.setAttribute("aria-pressed", String(id === selected));
    }
    return { R, points };
  }

  return {
    draw,
    worldAt(event, scale, floorZ) {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width * WIDTH;
      const y = (event.clientY - rect.top) / rect.height * HEIGHT;
      return [0.02 + (x - WIDTH / 2) / (scale * projectors.PPU), floorZ + (FLOOR - y) / (scale * projectors.PPU)];
    },
  };
}
