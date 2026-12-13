/**
 * Unified rigged actor body drawer shared by both single-rig scenes (Shots 01-03)
 * and multi-rig scenes (Shot 04+). Eliminates duplicated limb/torso rendering logic.
 */
import { getAccessory, isAccessoryActiveAt } from "./accessories/index.js";
import { drawProceduralExpressionOverlay } from "./expressions.js";
import { matTransform } from "./math.js";
import { drawModularFullRigBody } from "./modular_actor.js";
import { drawProp } from "./props.js";
import { drawRigArtwork, getRigArtwork } from "./rig_pose_art.js";
import {
  drawMeshHorizontalChain,
  drawMeshTorso,
  drawMeshVerticalChain,
  drawSkinnedHorizontalChain,
  drawSkinnedTorso,
  drawSkinnedVerticalChain,
} from "./skinning.js";

export function resolveTorsoImageKey(pathState, images, exprKey, faceState = null) {
  if (images.torso_body && (images.eyes || images.mouth_smile)) return "torso_body";
  if (pathState.view === "front" && images.torso_front) return "torso_front";
  if (pathState.view === "back" && images.torso_back) return "torso_back";
  const blink = pathState.turn?.blinkPhase || faceState?.autoBlink;
  if (exprKey !== "torso_laugh") {
    if (blink === "blink" && images.torso_blink) return "torso_blink";
    if (blink === "halfblink" && images.torso_halfblink) return "torso_halfblink";
  }
  return exprKey;
}

/**
 * Draws optional separated 2.5D facial & ear rig layers (CelAction2D / Bluey style).
 * When a character pack provides `torso_body` + `eyes` / `mouth_*` / `ear_*`, the body
 * stays full-width without flipping while ears, eyes, and snout slide smoothly across
 * the cylindrical head according to `pathState.turn.yaw`.
 */
function drawSeparatedFaceAndEars(ctx, { images, pathState, R, projectors, exprKey }) {
  if (!images.torso_body) return;
  const { PPU, wx, wz } = projectors;
  const rawYaw = pathState.turn?.active
    ? pathState.turn.yaw
    : pathState.view === "left"
      ? -1
      : pathState.view === "right"
        ? 1
        : 0;
  // Convert world yaw into actor-local facing coordinates
  const fxSign = Math.sign(pathState.fx || 1) || 1;
  const localYaw = rawYaw * fxSign;

  const drawHeadAttachment = (img, localX, localZ, scaleX = 1, scaleY = 1, rotRad = 0) => {
    if (!img) return;
    const wWorld = (img.naturalWidth || img.width) / (R.ppu_torso || 200);
    const hWorld = (img.naturalHeight || img.height) / (R.ppu_torso || 200);
    const pt = matTransform(R.M_head, localX, localZ);
    ctx.save();
    ctx.translate(wx(pt[0]), wz(pt[1]));
    ctx.rotate(-R.a_head + rotRad);
    ctx.scale(R.sx * scaleX, R.sz * scaleY);
    const dw = wWorld * PPU;
    const dh = hWorld * PPU;
    ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
    ctx.restore();
  };

  const earBaseZ = R.torso_z0 + R.th * 0.88;
  const earSpanX = R.tw * 0.24;
  drawHeadAttachment(images.ear_far, earSpanX - localYaw * 0.08, earBaseZ, 1, 1, -R.a_ear * 0.45);
  drawHeadAttachment(images.ear_near, -earSpanX - localYaw * 0.06, earBaseZ, 1, 1, -R.a_ear * 0.45);

  const eyeZ = R.torso_z0 + R.th * 0.62;
  const eyeX = localYaw * R.tw * 0.18;
  const blink = pathState.turn?.blinkPhase;
  const eyeImg =
    (blink === "blink" && images.eyes_blink) ||
    (blink === "halfblink" && images.eyes_halfblink) ||
    images.eyes;
  drawHeadAttachment(eyeImg, eyeX, eyeZ);

  const mouthZ = R.torso_z0 + R.th * 0.46;
  const mouthX = localYaw * R.tw * 0.22;
  const mouthKey = exprKey ? exprKey.replace(/^torso_/, "mouth_") : "mouth_smile";
  const mouthImg = images[mouthKey] || images.mouth_smile || images.snout;
  drawHeadAttachment(mouthImg, mouthX, mouthZ);
}

/**
 * Draws the full rigged body (or a `mode: "replace"` accessory) in actor-local world space.
 * Caller is responsible for translating/scaling `ctx` into the actor's local coordinate frame.
 */
export function drawRiggedBody(
  ctx,
  {
    charConfig = null,
    images,
    pathState,
    R,
    projectors,
    finish = null,
    draft = false,
    exprKey = "torso_smile",
    faceState = null,
    showArcs = false,
    accessory = null,
    accessoryWindows = null,
    accessoryOptions = null,
    props = [],
    propImages = {},
    baseFootX = 0,
    baseFootY = 0,
    arcCount = 3,
    t = 0,
  },
) {
  const { PPU, wx, wz } = projectors;
  const torsoImgKey = resolveTorsoImageKey(pathState, images, exprKey, faceState);
  const torsoImg = images[torsoImgKey] || images.torso_smile;
  const accessoryDef = isAccessoryActiveAt(accessoryWindows, t) ? getAccessory(accessory) : null;

  if (accessoryDef?.mode === "replace") {
    accessoryDef.render(ctx, { torsoImg, images, pathState, R, projectors, t, accessoryOptions });
    return;
  }

  const horizontalChain = finish?.meshSkinning ? drawMeshHorizontalChain : drawSkinnedHorizontalChain;
  const verticalChain = finish?.meshSkinning ? drawMeshVerticalChain : drawSkinnedVerticalChain;
  const torso = finish?.meshSkinning ? drawMeshTorso : drawSkinnedTorso;

  const drawMotionArcs = () => {
    if (!showArcs || !images.tail) return;
    const tip_x = R.tail_root_x - R.tail_len + 0.10;
    const tip_z = R.tail_root_z + 0.08;
    const arcs = [
      [[tip_x + 0.10, tip_z + 0.30], [tip_x - 0.12, tip_z + 0.16], [tip_x - 0.18, tip_z - 0.05], 0.022],
      [[tip_x + 0.00, tip_z + 0.38], [tip_x - 0.24, tip_z + 0.20], [tip_x - 0.30, tip_z - 0.06], 0.018],
      [[tip_x + 0.12, tip_z - 0.30], [tip_x - 0.08, tip_z - 0.24], [tip_x - 0.18, tip_z - 0.10], 0.018],
    ].slice(0, arcCount);
    ctx.save();
    ctx.strokeStyle = "#5E564E";
    ctx.lineCap = "round";
    for (const [p0, p1, p2, lineW] of arcs) {
      const a = matTransform(R.M_t3, p0[0], p0[1]);
      const b = matTransform(R.M_t3, p1[0], p1[1]);
      const c = matTransform(R.M_t3, p2[0], p2[1]);
      ctx.lineWidth = lineW * PPU;
      ctx.beginPath();
      ctx.moveTo(wx(a[0]), wz(a[1]));
      ctx.quadraticCurveTo(wx(b[0]), wz(b[1]), wx(c[0]), wz(c[1]));
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawJumpImpactFX = () => {
    const fx = R.jumpEffect;
    if (!fx || fx.progress >= 0.99) return;
    const p = fx.progress;
    const alpha = Math.max(0, (1 - p) * (p < 0.2 ? p / 0.2 : 1));
    if (alpha <= 0.02) return;

    const floorY = wz(R.floor_z + 0.02);
    const cx = wx(0);
    const u = PPU * (R.tw / 1.85);
    ctx.save();

    if (fx.phase === "land") {
      // Soft pastel dust puffs blooming outward on floor touchdown (slightly stronger forward puff!)
      const spread = (0.44 + p * 1.25) * u;
      const puffR = (0.24 + p * 0.18) * u;
      const liftY = p * 0.28 * u;
      ctx.fillStyle = `rgba(254, 248, 238, ${(0.84 * alpha).toFixed(3)})`;
      ctx.strokeStyle = `rgba(154, 122, 92, ${(0.58 * alpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 0.028 * u);
      for (const dir of [-1, 1]) {
        const fwdBoost = dir > 0 ? 1.15 : 0.92;
        const px = cx + dir * spread * fwdBoost;
        const py = floorY - liftY - puffR * 0.36;
        ctx.beginPath();
        ctx.arc(px, py, puffR * 0.78 * fwdBoost, 0, Math.PI * 2);
        ctx.arc(px - dir * puffR * 0.58, py + puffR * 0.16, puffR * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Crisp subtle impact accent ticks
      ctx.strokeStyle = `rgba(116, 90, 72, ${(0.72 * alpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.8, 0.034 * u);
      ctx.lineCap = "round";
      for (const dir of [-1, 1]) {
        const tx = cx + dir * (0.88 + p * 0.68) * u;
        const ty = floorY - (0.36 + p * 0.26) * u;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + dir * 0.30 * u, ty - 0.22 * u);
        ctx.stroke();
      }
    } else if (fx.phase === "takeoff") {
      // Diagonal push-off launch speed lines (angled back-down opposite launch vector) + spring puff
      const lift = p * 0.52 * u;
      const backDrift = p * 0.32 * u;
      ctx.strokeStyle = `rgba(116, 94, 76, ${(0.72 * alpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.8, 0.035 * u);
      ctx.lineCap = "round";
      for (const ox of [-0.62, -0.18, 0.48]) {
        const sx = cx + ox * u - backDrift;
        const sy = floorY - lift;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 0.18 * u, sy - 0.48 * u);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(254, 248, 238, ${(0.76 * alpha).toFixed(3)})`;
      ctx.strokeStyle = `rgba(164, 134, 104, ${(0.50 * alpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.4, 0.024 * u);
      ctx.beginPath();
      ctx.ellipse(cx - 0.16 * u - backDrift * 0.5, floorY - 0.06 * u, (0.52 + p * 0.58) * u, (0.14 + p * 0.08) * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  };

  const drawTail = () => {
    if (!images.tail) return;
    horizontalChain(
      ctx,
      images.tail,
      wx, wz, PPU,
      R.tail_root_x - R.tail_len + 0.12,
      R.tail_root_x + 0.12,
      R.tail_root_z - 0.45 * R.tail_h,
      R.tail_root_z + 0.55 * R.tail_h,
      R.tail_root_x,
      R.tail_root_x - R.tail_len,
      0.36, 0.70, 0.16,
      R.M_t1, R.a_t1, R.M_t2, R.a_t2, R.M_t3, R.a_t3,
      R.sx, R.sz,
      true,
      draft ? 20 : 40,
    );
  };

  const drawLegFar = () => {
    const img = images.leg_far || images.leg_near;
    if (!img) return;
    verticalChain(
      ctx,
      img,
      wx, wz, PPU,
      R.leg_far_x0, R.leg_far_x1, R.leg_z0, R.leg_z1,
      R.leg_z1 - 0.06, R.floor_z,
      0.42, 0.78, 0.18,
      R.M_lf_t, R.a_lf_t, R.M_lf_s, R.a_lf_s, R.M_lf_f, R.a_lf_f,
      R.sx, R.sz,
      draft ? 20 : 36,
    );
  };

  const drawLegNear = () => {
    const img = images.leg_near || images.leg_far;
    if (!img) return;
    verticalChain(
      ctx,
      img,
      wx, wz, PPU,
      R.leg_near_x0, R.leg_near_x1, R.leg_z0, R.leg_z1,
      R.leg_z1 - 0.06, R.floor_z,
      0.42, 0.78, 0.18,
      R.M_ln_t, R.a_ln_t, R.M_ln_s, R.a_ln_s, R.M_ln_f, R.a_ln_f,
      R.sx, R.sz,
      draft ? 20 : 36,
    );
  };

  const drawArmFar = (inFront = false, uMin = 0) => {
    const img = images.arm_far || images.arm_near_open;
    if (!img) return;
    ctx.save();
    if (!finish) {
      if (inFront) ctx.filter = "brightness(1.14)";
      else if (!images.arm_far) ctx.filter = "brightness(0.92)";
    }
    horizontalChain(
      ctx,
      img,
      wx, wz, PPU,
      R.sh_far_x - 0.12,
      R.sh_far_x - 0.12 + R.arm_len,
      R.sh_far_z - 0.50 * R.arm_h,
      R.sh_far_z + 0.50 * R.arm_h,
      R.sh_far_x,
      R.sh_far_x + R.arm_len - 0.12,
      0.48, 0.78, 0.18,
      R.M_af_u, R.a_af_u, R.M_af_f, R.a_af_f, R.M_af_h, R.a_af_h,
      R.sx, R.sz,
      false,
      draft ? 26 : 60,
      uMin,
    );
    ctx.restore();
  };

  const drawArmNear = () => {
    const img = images.arm_near_open || images.arm_far;
    if (!img) return;
    horizontalChain(
      ctx,
      img,
      wx, wz, PPU,
      R.sh_near_x + 0.12 - R.arm_len,
      R.sh_near_x + 0.12,
      R.sh_near_z - 0.50 * R.arm_h,
      R.sh_near_z + 0.50 * R.arm_h,
      R.sh_near_x,
      R.sh_near_x - R.arm_len + 0.12,
      0.48, 0.78, 0.18,
      R.M_an_u, R.a_an_u, R.M_an_f, R.a_an_f, R.M_an_h, R.a_an_h,
      R.sx, R.sz,
      true,
      draft ? 26 : 60,
    );
  };

  const drawTorso = () => {
    if (!torsoImg) return;
    torso(ctx, torsoImg, R, wx, wz, PPU, draft ? 30 : 52);
    if (torsoImgKey === "torso_body") {
      drawSeparatedFaceAndEars(ctx, { images, pathState, R, projectors, exprKey });
    } else {
      drawProceduralExpressionOverlay(ctx, {
        charConfig,
        images,
        pathState,
        R,
        projectors,
        exprKey,
        torsoImgKey,
        faceState,
        t,
      });
    }
  };

  const drawHeldProps = () => {
    for (const p of props) {
      if (!p.visible || p.layer !== "hold") continue;
      const localX = (p.x - pathState.x) / (pathState.fx * pathState.scale) + baseFootX;
      const localY = (p.y - pathState.y) / pathState.scale + baseFootY;
      drawProp(
        ctx,
        {
          ...p,
          x: localX,
          y: localY,
          scale: p.scale / pathState.scale,
          rot: p.rot * pathState.fx,
          flip: p.flip * pathState.fx,
        },
        PPU,
        propImages[p.id],
      );
    }
  };

  if (charConfig?.rigMode === "modular_full") {
    const artwork = getRigArtwork(R, charConfig);
    const artworkImage = images[artwork?.sprite];
    if (artworkImage) {
      const attachment = { charConfig, torsoImg, images, pathState, R, projectors, t, accessoryOptions };
      accessoryDef?.renderBehind?.(ctx, attachment);
      drawMotionArcs();
      drawRigArtwork(ctx, artwork, artworkImage, projectors, draft, images[artwork.blinkSprite]);
      drawHeldProps();
      accessoryDef?.render?.(ctx, attachment);
      drawJumpImpactFX();
      return;
    }
    drawModularFullRigBody(ctx, {
      charConfig,
      images,
      pathState,
      R,
      projectors,
      finish,
      draft,
      exprKey,
      faceState,
      showArcs,
      accessoryDef,
      accessoryOptions,
      props,
      propImages,
      baseFootX,
      baseFootY,
      arcCount,
      t,
      drawHeldProps,
      drawMotionArcs,
      drawJumpImpactFX,
    });
    return;
  }

  const hasHeldProp = props.some((p) => p.visible && p.layer === "hold");

  if (accessoryDef?.mode === "overlay" && typeof accessoryDef.renderBehind === "function") {
    accessoryDef.renderBehind(ctx, { charConfig, torsoImg, images, pathState, R, projectors, t, accessoryOptions });
  }

  if (pathState.view === "back") {
    drawLegFar();
    drawLegNear();
    if (!hasHeldProp) drawArmFar();
    drawArmNear();
    drawTorso();
    drawHeldProps();
    if (hasHeldProp) drawArmFar();
    drawMotionArcs();
    drawTail();
  } else {
    drawMotionArcs();
    drawTail();
    drawLegFar();
    if (!hasHeldProp) drawArmFar();
    drawLegNear();
    drawTorso();
    drawHeldProps();
    if (hasHeldProp) drawArmFar(true);
    else if (accessoryDef?.armFarForearmInFront) drawArmFar(false, 0.44);
    drawArmNear();
  }

  if (accessoryDef?.mode === "overlay") {
    accessoryDef.render(ctx, { charConfig, torsoImg, images, pathState, R, projectors, t, accessoryOptions });
  }
  drawJumpImpactFX();
}
