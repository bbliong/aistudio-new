/**
 * Compositing, grounding shadows, environmental lighting, and occlusion masks
 * for Puppet Studio 2D. Keeps character-to-background integration modular and declarative.
 */
import { clamp01, DEG, matTransform, mix } from "./math.js";

export function sampleLightningIntensity(keyframes, t) {
  if (!keyframes?.length || t < keyframes[0].t || t > keyframes.at(-1).t) return 0;
  const next = keyframes.findIndex((key) => key.t >= t);
  if (next === 0) return clamp01(keyframes[0].intensity);
  const a = keyframes[next - 1];
  const b = keyframes[next];
  return clamp01(mix(a.intensity, b.intensity, (t - a.t) / (b.t - a.t)));
}

export function drawLightning(ctx, W, H, t, lightning) {
  const intensity = sampleLightningIntensity(lightning?.keyframes, t);
  if (intensity === 0) return;
  const x = W * (lightning.sourceX ?? 1);
  const y = H * (lightning.sourceY ?? 0.28);
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, W * 1.25);
  gradient.addColorStop(0, `rgba(226, 242, 255, ${0.85 * intensity})`);
  gradient.addColorStop(0.48, `rgba(165, 214, 255, ${0.55 * intensity})`);
  gradient.addColorStop(1, `rgba(120, 180, 241, ${0.09 * intensity})`);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/**
 * Pure helper: build the depth-aware CSS Canvas filter string for an actor layer.
 */
export function buildActorFilterString(finish, comp = null, depth = "front") {
  if (!finish) return "none";
  const isMid = depth === "mid" && Boolean(comp);
  const contrast = (finish.contrast ?? 1) * (isMid ? 0.96 : 1);
  const sat = (finish.saturation ?? 1) * (isMid ? 0.95 : 1);
  const bright = (finish.brightness ?? 1) * (isMid ? 1.015 : 1);
  const sepia = (finish.sepia ?? 0) + (isMid ? 0.015 : 0);
  const blurPx = (finish.edgeSoftnessPx ?? 0) + (isMid ? (comp.midBlurPx ?? 0.4) : 0);

  const parts = [
    `contrast(${contrast.toFixed(3)})`,
    `saturate(${sat.toFixed(3)})`,
    `brightness(${bright.toFixed(3)})`,
  ];
  if (sepia > 0.0005) parts.push(`sepia(${sepia.toFixed(3)})`);
  parts.push(`blur(${blurPx.toFixed(2)}px)`);
  return parts.join(" ");
}

/**
 * Draw polygon occlusion masks sampled directly from the background image
 * so mid-depth actors seamlessly emerge from / vanish behind doorways or furniture.
 */
export function drawOcclusionMasks(ctx, bgImg, W, H, masks = []) {
  if (!bgImg || !masks.length) return;
  for (const poly of masks) {
    if (!Array.isArray(poly) || poly.length < 3) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) {
      ctx.lineTo(poly[i][0], poly[i][1]);
    }
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(bgImg, 0, 0, W, H);
    ctx.restore();
  }
}

/**
 * Soft window sunbeam shafts for interior living-room scenes.
 */
export function drawSunBeams(ctx, sunBeams, projectors) {
  const { PPU, wx, wz } = projectors;
  for (const sb of sunBeams ?? []) {
    ctx.save();
    ctx.translate(wx(sb.cx), wz(sb.cz));
    ctx.rotate((sb.angleDeg ?? -38) * DEG);
    ctx.scale((sb.rx ?? 0.8) * PPU, (sb.rz ?? 4.5) * PPU);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0, `rgba(255, 246, 214, ${sb.alpha ?? 0.045})`);
    grad.addColorStop(1, "rgba(255, 246, 214, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Pure helper: compute grounded shadow placement and radii in actor-local world
 * space. For upright actors it tracks both feet along `floor_z`; for deeply
 * reclined or flat-lying actors on cushions/sofas it hugs the underside of the
 * spine/hip/thigh contour so bodies look pressed into the cushion.
 */
export function computeGroundedShadowSpan(R, { isReplaceProp = false } = {}) {
  const nearFoot = matTransform(R.M_ln_f, R.leg_near_cx, R.floor_z);
  const farFoot = matTransform(R.M_lf_f, R.leg_far_cx, R.floor_z);
  const footMidX = (nearFoot[0] + farFoot[0]) * 0.5;
  const footSpread = Math.abs(nearFoot[0] - farFoot[0]);

  const uprightZ = R.floor_z + (isReplaceProp ? 0.0 : 0.015);
  const uprightRx = isReplaceProp ? 1.46 : 0.98 + footSpread * 0.34;
  const uprightRy = isReplaceProp ? 0.20 : 0.185;

  const tiltAmt = Math.max(0, Math.min(1, (Math.abs(R.a_hip || 0) - 0.22) / 0.52));
  const airFade = Math.max(0, Math.min(1, (R.shadowHeight || 0) / 0.24));
  const contactBlend = isReplaceProp ? 0 : tiltAmt * (1 - airFade);

  if (contactBlend <= 1e-4 && tiltAmt <= 1e-4) {
    return {
      centerX: isReplaceProp ? 0.02 : footMidX,
      shadowZ: uprightZ,
      rxWorld: uprightRx,
      ryWorld: uprightRy,
      contactBlend: 0,
      showFootDots: !isReplaceProp,
      nearFoot,
      farFoot,
    };
  }

  const nearKnee = matTransform(R.M_ln_t, R.leg_near_cx, R.floor_z + 0.54);
  const farKnee = matTransform(R.M_lf_t, R.leg_far_cx, R.floor_z + 0.54);
  const hipBack = matTransform(R.M_hip, -0.30 * R.tw, R.torso_z0 + 0.06 * R.th);
  const spineBack = matTransform(R.M_spine, -0.34 * R.tw, R.torso_z0 + 0.36 * R.th);
  const chestBack = matTransform(R.M_chest, -0.30 * R.tw, R.torso_z0 + 0.72 * R.th);
  const headBack = matTransform(R.M_head, -0.20 * R.tw, (R.headPivotZ ?? (R.torso_z0 + 2.05)) + 0.22);

  const pts = [hipBack, spineBack, chestBack, headBack, nearKnee, farKnee, nearFoot, farFoot];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  for (const [px, pz] of pts) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
  }

  const bodyMidX = (minX + maxX) * 0.5;
  const centerX = isReplaceProp ? 0.02 : footMidX + (bodyMidX - footMidX) * Math.max(contactBlend, tiltAmt * 0.65);
  const shadowZ = uprightZ + ((minZ - 0.04) - uprightZ) * contactBlend;
  const bodyRx = Math.max(1.06, (maxX - minX) * 0.56);
  const rxWorld = uprightRx + (bodyRx - uprightRx) * contactBlend;
  const ryWorld = uprightRy + (0.24 - uprightRy) * contactBlend;

  return {
    centerX,
    shadowZ,
    rxWorld,
    ryWorld,
    contactBlend,
    showFootDots: !isReplaceProp && contactBlend < 0.35,
    nearFoot,
    farFoot,
  };
}

/**
 * Ground contact shadow beneath a rigged actor.
 * Supports both legacy soft radial shadow (Shots 01-03) and Bluey-style
 * warm multiply cel shadows with FK-tracked per-foot contact ellipses.
 */
export function drawGroundShadow(
  sceneCtx,
  { pathState, R, projectors, baseFootX, baseFootY, comp = null, accessoryMode = null, depth = "front" },
) {
  const { PPU, wx, wz } = projectors;
  const isReplaceProp = accessoryMode === "replace";
  if (comp && (comp.bodyShadowAlpha ?? 1) <= 0 && (comp.footShadowAlpha ?? 1) <= 0) return;
  const shScale = 1.0 / (1.0 + 0.60 * Math.max(0, R.shadowHeight || 0));

  sceneCtx.save();
  sceneCtx.translate(pathState.x, pathState.y);
  sceneCtx.scale(
    (comp?.celMultiplyShadow ? pathState.fx : Math.abs(pathState.fx)) * pathState.scale,
    pathState.scale,
  );
  sceneCtx.translate(-baseFootX, -baseFootY);

  if (comp?.celMultiplyShadow) {
    sceneCtx.globalCompositeOperation = "multiply";
    const span = computeGroundedShadowSpan(R, { isReplaceProp });
    const depthShadowMult = depth === "mid" ? 0.82 : 1.0;

    // Layer A: Wide crisp cel-shaded body ground / cushion shadow
    const bodyRx = span.rxWorld * shScale * R.sx * PPU;
    const bodyRy = span.ryWorld * Math.max(0.5, shScale) * PPU;
    const aBody = (comp.bodyShadowAlpha ?? 0.34) * depthShadowMult;
    sceneCtx.save();
    sceneCtx.translate(wx(span.centerX), wz(span.shadowZ));
    sceneCtx.scale(bodyRx, bodyRy);
    const celGrad = sceneCtx.createRadialGradient(0, 0, 0.0, 0, 0, 1.0);
    celGrad.addColorStop(0.0, `rgba(148, 76, 56, ${aBody.toFixed(3)})`);
    celGrad.addColorStop(0.76, `rgba(148, 76, 56, ${(aBody * 0.92).toFixed(3)})`);
    celGrad.addColorStop(0.94, `rgba(148, 76, 56, ${(aBody * 0.32).toFixed(3)})`);
    celGrad.addColorStop(1.0, "rgba(148, 76, 56, 0)");
    sceneCtx.fillStyle = celGrad;
    sceneCtx.beginPath();
    sceneCtx.arc(0, 0, 1.0, 0, Math.PI * 2);
    sceneCtx.fill();
    sceneCtx.restore();

    // Layer A2: Tighter cushion-crease contact shadow directly beneath nestled body
    if (span.contactBlend > 0.20) {
      const aCrease = aBody * 0.58 * span.contactBlend;
      sceneCtx.save();
      sceneCtx.translate(wx(span.centerX), wz(span.shadowZ + 0.03));
      sceneCtx.scale(bodyRx * 0.78, bodyRy * 0.44);
      const creaseGrad = sceneCtx.createRadialGradient(0, 0, 0.0, 0, 0, 1.0);
      creaseGrad.addColorStop(0.0, `rgba(124, 54, 38, ${aCrease.toFixed(3)})`);
      creaseGrad.addColorStop(0.75, `rgba(124, 54, 38, ${(aCrease * 0.75).toFixed(3)})`);
      creaseGrad.addColorStop(1.0, "rgba(124, 54, 38, 0)");
      sceneCtx.fillStyle = creaseGrad;
      sceneCtx.beginPath();
      sceneCtx.arc(0, 0, 1.0, 0, Math.PI * 2);
      sceneCtx.fill();
      sceneCtx.restore();
    }

    // Layer B: Tight FK-tracked per-foot contact shadows (upright poses only)
    if (span.showFootDots) {
      const drawFootContact = (footPt) => {
        const lift = Math.max(0, footPt[1] - R.floor_z);
        const contact = 1.0 / (1.0 + lift * 3.2);
        if (contact < 0.12) return;
        const fRx = (0.34 + lift * 0.14) * R.sx * PPU;
        const fRy = (0.085 + lift * 0.03) * PPU;
        const fAlpha = (comp.footShadowAlpha ?? 0.28) * contact * depthShadowMult;
        sceneCtx.save();
        sceneCtx.translate(wx(footPt[0]), wz(R.floor_z + 0.01));
        sceneCtx.scale(fRx, fRy);
        const fGrad = sceneCtx.createRadialGradient(0, 0, 0, 0, 0, 1.0);
        fGrad.addColorStop(0.0, `rgba(116, 52, 38, ${fAlpha.toFixed(3)})`);
        fGrad.addColorStop(0.72, `rgba(116, 52, 38, ${(fAlpha * 0.8).toFixed(3)})`);
        fGrad.addColorStop(1.0, "rgba(116, 52, 38, 0)");
        sceneCtx.fillStyle = fGrad;
        sceneCtx.beginPath();
        sceneCtx.arc(0, 0, 1.0, 0, Math.PI * 2);
        sceneCtx.fill();
        sceneCtx.restore();
      };
      drawFootContact(span.farFoot);
      drawFootContact(span.nearFoot);
    }
  } else {
    const shadowZ = R.floor_z + 0.055;
    const sRx = (isReplaceProp ? 1.15 : 0.85) * shScale * R.sx * PPU;
    const sRz = 0.14 * Math.max(0.45, shScale) * PPU;
    sceneCtx.save();
    sceneCtx.translate(wx(0.02), wz(shadowZ));
    sceneCtx.scale(sRx, sRz);
    const shGrad = sceneCtx.createRadialGradient(0, 0, 0.12, 0, 0, 1.0);
    shGrad.addColorStop(0, "rgba(61, 36, 28, 0.29)");
    shGrad.addColorStop(1, "rgba(61, 36, 28, 0)");
    sceneCtx.fillStyle = shGrad;
    sceneCtx.beginPath();
    sceneCtx.arc(0, 0, 1.0, 0, Math.PI * 2);
    sceneCtx.fill();
    sceneCtx.restore();
  }

  sceneCtx.restore();
}

/**
 * Per-actor `source-atop` environmental lighting pass clipped strictly to the
 * actor's alpha silhouette (overhead ceiling rim + floor bounce + mid-depth haze).
 */
export function applyActorLightingPass(
  ctx,
  { R, projectors, comp, accessoryMode = null, depth = "front" },
) {
  if (!comp) return;
  const { wx, wz } = projectors;
  const isReplaceProp = accessoryMode === "replace";
  const minX = wx(-2.6);
  const maxX = wx(2.6);
  const topY = wz(isReplaceProp ? R.floor_z + 2.0 : R.torso_z1 + 0.5);
  const midY = wz(isReplaceProp ? R.floor_z + 0.85 : R.torso_z0 + R.th * 0.36);
  const botY = wz(R.floor_z - 0.15);

  ctx.save();
  ctx.globalCompositeOperation = "source-atop";

  const topAlpha = comp.topLightAlpha ?? 0.12;
  if (topAlpha > 0) {
    const topGrad = ctx.createLinearGradient(0, topY, 0, midY);
    topGrad.addColorStop(0, `rgba(255, 251, 228, ${topAlpha})`);
    topGrad.addColorStop(1, "rgba(255, 251, 228, 0)");
    ctx.fillStyle = topGrad;
    ctx.fillRect(minX, topY, maxX - minX, midY - topY);
  }

  const bounceAlpha = (comp.floorBounceAlpha ?? 0.16) * (depth === "mid" ? 0.85 : 1.0);
  if (bounceAlpha > 0) {
    const botGrad = ctx.createLinearGradient(0, botY, 0, midY);
    botGrad.addColorStop(0, `rgba(255, 164, 96, ${bounceAlpha})`);
    botGrad.addColorStop(0.55, `rgba(255, 184, 126, ${(bounceAlpha * 0.42).toFixed(3)})`);
    botGrad.addColorStop(1, "rgba(255, 184, 126, 0)");
    ctx.fillStyle = botGrad;
    ctx.fillRect(minX, midY, maxX - minX, botY - midY);
  }

  if (depth === "mid" && (comp.midHazeAlpha ?? 0) > 0) {
    ctx.fillStyle = `rgba(202, 228, 218, ${comp.midHazeAlpha})`;
    ctx.fillRect(minX, topY, maxX - minX, botY - topY);
  }

  ctx.restore();
}

/**
 * Unified scene-wide overhead glow and gentle edge vignette applied over BOTH
 * background and actors so they inhabit one shared optical space.
 */
export function drawSceneAtmosphere(ctx, W, H, comp) {
  if (comp?.ambientColor && comp.ambientAlpha) {
    ctx.save();
    ctx.globalAlpha = clamp01(comp.ambientAlpha);
    ctx.fillStyle = comp.ambientColor;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (!comp?.sceneGlowAlpha) return;
  ctx.save();
  const ceilingGlow = ctx.createRadialGradient(
    W * 0.50,
    H * 0.10,
    W * 0.05,
    W * 0.50,
    H * 0.36,
    H * 0.62,
  );
  ceilingGlow.addColorStop(0, `rgba(255, 250, 226, ${comp.sceneGlowAlpha})`);
  ceilingGlow.addColorStop(0.55, `rgba(255, 246, 218, ${(comp.sceneGlowAlpha * 0.35).toFixed(3)})`);
  ceilingGlow.addColorStop(1, "rgba(255, 246, 218, 0)");
  ctx.fillStyle = ceilingGlow;
  ctx.fillRect(0, 0, W, H);

  const softVig = ctx.createRadialGradient(
    W * 0.50,
    H * 0.52,
    W * 0.36,
    W * 0.50,
    H * 0.52,
    H * 0.72,
  );
  softVig.addColorStop(0, "rgba(74, 48, 34, 0)");
  softVig.addColorStop(1, "rgba(74, 48, 34, 0.055)");
  ctx.fillStyle = softVig;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/**
 * Deterministic cartoon rain weather FX (streaks, ground splash droplets,
 * expanding puddle ripples, and subtle overcast rain tint) matching Bluey's cel aesthetic.
 */
export function drawRainWeather(ctx, W, H, t, weather) {
  if (!weather || weather.type !== "rain") return;
  const intensity = Math.max(0.1, Math.min(2.0, weather.intensity ?? 1.0));
  const slant = weather.slant ?? -0.06;
  const groundY = weather.groundY ?? H * 0.89;
  const coolAlpha = weather.coolTintAlpha ?? 0.055;

  ctx.save();

  // 1. Subtle overcast cool-blue atmospheric wash so actors & yard share rainy air
  if (coolAlpha > 0) {
    ctx.fillStyle = `rgba(166, 202, 224, ${coolAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  // 2. Deterministic falling rain streaks (pastel-white with soft translucent glow)
  const dropCount = Math.round(34 * intensity);
  ctx.lineCap = "round";
  for (let i = 0; i < dropCount; i++) {
    const seed = (i * 197.31 + 13.7) % 1;
    const speed = 1.15 + ((i * 37) % 10) * 0.085;
    const phase = (t * speed + seed) % 1;
    const xBase = (((i * 73.13) % 1) * 1.12 - 0.06) * W;
    const dropLen = (48 + (i % 5) * 18) * (H / 1080);
    const yHead = -dropLen + phase * (groundY + dropLen * 1.3);
    const xHead = xBase + yHead * slant;
    const alpha = 0.54 + (i % 3) * 0.16;

    ctx.strokeStyle = `rgba(244, 250, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = (3.4 + (i % 2) * 1.6) * (W / 1920);
    ctx.beginPath();
    ctx.moveTo(xHead - slant * dropLen, yHead - dropLen);
    ctx.lineTo(xHead, yHead);
    ctx.stroke();

    // Small V-splash when droplet impacts ground zone
    if (phase > 0.86 && !weather.puddleRipples) {
      const spU = (phase - 0.86) / 0.14;
      const sx = xBase + groundY * slant;
      const sy = groundY + ((i * 29) % 45) * (H / 1080);
      const r = (9 + spU * 24) * (W / 1920);
      ctx.strokeStyle = `rgba(248, 253, 255, ${((1 - spU) * 0.72).toFixed(2)})`;
      ctx.lineWidth = 2.8 * (W / 1920);
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.65, sy - r * 0.42 * (1 - spU * 0.5));
      ctx.quadraticCurveTo(sx, sy + r * 0.12, sx + r * 0.65, sy - r * 0.42 * (1 - spU * 0.5));
      ctx.stroke();
    }
  }

  // 3. Dedicated close-up puddle ripples & bright cel splash crowns (e.g., Cut 2 paw prints)
  const ripples = weather.puddleRipples;
  if (Array.isArray(ripples) && ripples.length > 0) {
    ripples.forEach(([rx, ry], idx) => {
      const cycle = (t * 1.35 + idx * 0.23) % 1;
      const scale = W / 1920;

      // Incoming tall droplet streak right before splash
      if (cycle < 0.24) {
        const uDrop = cycle / 0.24;
        const yTop = -80 * scale + uDrop * (ry + 60 * scale);
        const hDrop = 230 * scale * (1 - uDrop * 0.30);
        ctx.fillStyle = "rgba(238, 248, 255, 0.82)";
        ctx.beginPath();
        ctx.roundRect(rx - 7 * scale, yTop - hDrop, 14 * scale, hDrop, 7 * scale);
        ctx.fill();
      } else {
        // Cartoon cel splash crown + expanding concentric ripple ring
        const sp = (cycle - 0.24) / 0.76;
        const fade = Math.max(0, 1 - sp);

        // Expanding water ripple ellipse
        ctx.strokeStyle = `rgba(246, 252, 255, ${(fade * 0.88).toFixed(2)})`;
        ctx.lineWidth = (5.4 - sp * 2.8) * scale;
        ctx.beginPath();
        ctx.ellipse(rx, ry, (22 + sp * 92) * scale, (10 + sp * 34) * scale, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Cute white cartoon splash crown right at impact
        if (sp < 0.48) {
          const cu = sp / 0.48;
          const crownH = Math.sin(Math.PI * cu) * 76 * scale;
          const crownW = (38 + cu * 54) * scale;
          ctx.fillStyle = `rgba(248, 253, 255, ${(0.92 * (1 - cu * 0.45)).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(rx - crownW, ry - crownH * 0.85);
          ctx.quadraticCurveTo(rx - crownW * 0.45, ry + 16 * scale, rx, ry + 12 * scale);
          ctx.quadraticCurveTo(rx + crownW * 0.45, ry + 16 * scale, rx + crownW, ry - crownH * 0.72);
          ctx.quadraticCurveTo(rx + crownW * 0.35, ry - crownH * 0.10, rx, ry - crownH * 0.38);
          ctx.quadraticCurveTo(rx - crownW * 0.35, ry - crownH * 0.10, rx - crownW, ry - crownH * 0.85);
          ctx.closePath();
          ctx.fill();
        }
      }
    });
  }

  ctx.restore();
}

