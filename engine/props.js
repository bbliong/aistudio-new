import { DEG, clamp01, easeInOutCubic, matTransform, mix, sampleSmoothTrack } from "./math.js";

/**
 * Scene props (toy car, generic sprites) live in the same screen-pixel space as
 * the path evaluator: `x`/`y` are the ground-contact point in px at 1920x1080.
 *
 * Each track keyframe may override: x, y, scale, rot, opacity (interpolated)
 * and visible, layer (discrete: value from the nearest keyframe).
 */
export function createPropEvaluator(sceneConfig) {
  const props = (sceneConfig.props ?? []).map((cfg) => ({
    cfg,
    kfs: [...(cfg.track ?? [{ t: 0 }])].sort((a, b) => a.t - b.t),
  }));

  function sampleOne(cfg, kfs, t) {
    const base = {
      id: cfg.id,
      kind: cfg.kind ?? "image",
      sizeWorld: cfg.sizeWorld,
      layer: cfg.layer ?? "behind",
      x: cfg.x ?? 960,
      y: cfg.y ?? 880,
      groundY: cfg.groundY,
      scale: cfg.scale ?? 1.0,
      scaleX: cfg.scaleX ?? 1.0,
      scaleY: cfg.scaleY ?? 1.0,
      color: cfg.color ?? null,
      trim: cfg.trim ?? null,
      rot: cfg.rot ?? 0.0,
      flip: cfg.flip ?? 1.0,
      opacity: cfg.opacity ?? 1.0,
      visible: cfg.visible ?? true,
      shadowOpacity: cfg.shadowOpacity ?? 1,
    };
    if (kfs.length === 0) return { ...base };

    const at = (k) => ({
      x: k.x ?? base.x,
      y: k.y ?? base.y,
      scale: k.scale ?? base.scale,
      scaleX: k.scaleX ?? base.scaleX,
      scaleY: k.scaleY ?? base.scaleY,
      rot: k.rot ?? base.rot,
      opacity: k.opacity ?? base.opacity,
      visible: k.visible ?? base.visible,
      layer: k.layer ?? base.layer,
      flip: k.flip ?? base.flip,
    });

    if (t <= kfs[0].t) return { ...base, ...at(kfs[0]) };
    if (t >= kfs[kfs.length - 1].t) return { ...base, ...at(kfs[kfs.length - 1]) };

    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i];
      const b = kfs[i + 1];
      if (t < a.t || t > b.t) continue;
      const u = easeInOutCubic(clamp01((t - a.t) / Math.max(1e-5, b.t - a.t)));
      const ka = at(a);
      const kb = at(b);
      const sample = (key) => cfg.interpolation === "smooth"
        ? sampleSmoothTrack(kfs, i, key, t, base[key])
        : mix(ka[key], kb[key], u);
      return {
        ...base,
        x: sample("x"),
        y: sample("y"),
        scale: sample("scale"),
        scaleX: sample("scaleX"),
        scaleY: sample("scaleY"),
        rot: sample("rot"),
        opacity: mix(ka.opacity, kb.opacity, u),
        visible: u < 0.5 ? ka.visible : kb.visible,
        layer: u < 0.5 ? ka.layer : kb.layer,
        flip: u < 0.5 ? ka.flip : kb.flip,
      };
    }
    return { ...base };
  }

  return function sampleProps(t, ctx) {
    return props.map(({ cfg, kfs }) => {
      const state = sampleOne(cfg, kfs, t);
      if (ctx?.rig?.propStates?.[cfg.id]) return ctx.rig.propStates[cfg.id];
      const attach = cfg.attach;
      if (!attach || !ctx?.rig) return state;

      const win = (attach.windows ?? []).find(
        (w) => t >= (w.from ?? w[0]) && t <= (w.to ?? w[1]),
      );
      if (!win) return state;

      const boneName = win.bone ?? attach.bone ?? "near_hand";
      const bone =
        boneName === "far_hand"
          ? ctx.rig.M_af_h
          : boneName === "head"
            ? ctx.rig.M_head
            : ctx.rig.M_an_h;
      const isFar = boneName === "far_hand";
      const tipX = isFar
        ? ctx.rig.sh_far_x - 0.12 + ctx.rig.arm_len
        : ctx.rig.sh_near_x + 0.12 - ctx.rig.arm_len;
      const tipZ = isFar ? ctx.rig.sh_far_z : ctx.rig.sh_near_z;

      const local = matTransform(bone, tipX, tipZ);
      const from = win.from ?? win[0];
      const to = win.to ?? win[1];
      const fade = Math.max(1e-4, attach.fade ?? 0.10);
      const env = Math.min(1, (t - from) / fade, (to - t) / fade);
      if (env <= 0) return state;

      const ps = ctx.pathState;
      const handX = ps.x + (ctx.wx(local[0]) - ctx.baseFootX) * ps.fx * ps.scale;
      const handY = ps.y + (ctx.wz(local[1]) - ctx.baseFootY) * ps.scale;

      const [dx, dy] = win.offset ?? attach.offset ?? [0, 0];
      const boneDeg = (Math.atan2(bone.b, bone.a) * 180) / Math.PI;
      const rot = (win.rot ?? attach.rot ?? 0) - boneDeg * (win.followRot ?? attach.followRot ?? 0.25);
      const flip = attach.flipWithView && ps.fx < 0 ? -state.flip : state.flip;

      return {
        ...state,
        x: mix(state.x, handX + dx * ps.fx, env),
        y: mix(state.y, handY + dy, env),
        rot: mix(state.rot, rot, env),
        flip,
      };
    });
  };
}

export function drawPropShadow(ctx, state, PPU) {
  if (!state.visible || state.shadowOpacity === 0) return;
  const w = (state.sizeWorld?.w ?? 0.9) * PPU * state.scale;
  if (w < 2) return;
  const groundY = state.groundY ?? state.y;
  const lift = Math.max(0, groundY - state.y);
  const h = w * 0.16;
  ctx.save();
  ctx.translate(state.x, groundY - 0.01 * w);
  ctx.scale(w * 0.5, h * 0.5);
  const grad = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1.0);
  grad.addColorStop(0, `rgba(61, 36, 28, ${0.26 * state.opacity * (state.shadowOpacity ?? 1) / (1 + lift / 120)})`);
  grad.addColorStop(1, "rgba(61, 36, 28, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function toyCarPath(ctx) {
  // Body
  roundRectPath(ctx, -0.50, -0.315, 1.0, 0.20, 0.085);
  // Cabin (front-biased)
  ctx.moveTo(-0.275, -0.315);
  ctx.quadraticCurveTo(-0.235, -0.505, -0.115, -0.505);
  ctx.lineTo(0.135, -0.505);
  ctx.quadraticCurveTo(0.235, -0.505, 0.275, -0.315);
  ctx.closePath();
}

export function drawToyCarSprite(ctx, state, PPU) {
  const px = (state.sizeWorld?.w ?? 0.95) * PPU * (state.scale ?? 1.0);
  if (px < 2) return;
  ctx.save();
  ctx.globalAlpha = state.opacity ?? 1.0;
  ctx.translate(state.x, state.y);
  ctx.rotate((state.rot ?? 0) * DEG);
  ctx.scale((state.flip ?? 1.0) * px, px);

  const outline = "#5a4434";

  const wheel = (cx) => {
    ctx.beginPath();
    ctx.fillStyle = "#4a3a30";
    ctx.arc(cx, -0.108, 0.106, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = "#f7ead2";
    ctx.arc(cx, -0.108, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = "#c7ae86";
    ctx.arc(cx, -0.108, 0.02, 0, Math.PI * 2);
    ctx.fill();
  };
  wheel(-0.27);
  wheel(0.27);

  // Body + cabin silhouette
  toyCarPath(ctx);
  ctx.fillStyle = "#f0a23f";
  ctx.fill();
  ctx.lineWidth = 0.018;
  ctx.strokeStyle = outline;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Cream side stripe
  ctx.save();
  roundRectPath(ctx, -0.455, -0.235, 0.91, 0.05, 0.025);
  ctx.fillStyle = "#fbe7c4";
  ctx.fill();
  ctx.restore();

  // Window
  ctx.beginPath();
  ctx.moveTo(-0.205, -0.33);
  ctx.quadraticCurveTo(-0.19, -0.455, -0.10, -0.455);
  ctx.lineTo(0.115, -0.455);
  ctx.quadraticCurveTo(0.19, -0.455, 0.218, -0.33);
  ctx.closePath();
  ctx.fillStyle = "#bfe6f2";
  ctx.fill();
  ctx.lineWidth = 0.014;
  ctx.strokeStyle = "#5a8ea0";
  ctx.stroke();
  // Window shine
  ctx.beginPath();
  ctx.moveTo(-0.13, -0.44);
  ctx.lineTo(-0.02, -0.44);
  ctx.lineTo(-0.10, -0.345);
  ctx.lineTo(-0.19, -0.345);
  ctx.closePath();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fill();

  // Headlight + taillight
  ctx.beginPath();
  ctx.fillStyle = "#ffe9a8";
  ctx.arc(0.435, -0.215, 0.034, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = "#e0604f";
  ctx.arc(-0.44, -0.215, 0.026, 0, Math.PI * 2);
  ctx.fill();

  // Bumpers
  ctx.lineWidth = 0.03;
  ctx.strokeStyle = "#d9c6a2";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0.47, -0.155);
  ctx.lineTo(0.505, -0.155);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-0.505, -0.155);
  ctx.lineTo(-0.47, -0.155);
  ctx.stroke();

  // Roof highlight
  ctx.beginPath();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 0.02;
  ctx.moveTo(-0.06, -0.492);
  ctx.quadraticCurveTo(0.02, -0.505, 0.09, -0.495);
  ctx.stroke();

  ctx.restore();
}

/**
 * Bluey-style floor cushion prop (kind: "cushion"). Anchored at its ground
 * contact point; `color`/`trim` come from the scene prop config so one kind
 * covers the pink/yellow/teal cushions of the living-room reference.
 */
export function drawCushionSprite(ctx, state, PPU) {
  const px = (state.sizeWorld?.w ?? 1.6) * PPU * (state.scale ?? 1.0);
  if (px < 2) return;
  ctx.save();
  ctx.globalAlpha = state.opacity ?? 1.0;
  ctx.translate(state.x, state.y);
  ctx.rotate((state.rot ?? 0) * DEG);
  ctx.scale((state.flip ?? 1.0) * px * (state.scaleX ?? 1.0), px * (state.scaleY ?? 1.0));
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-0.5, -0.10);
  ctx.quadraticCurveTo(-0.52, -0.30, -0.30, -0.33);
  ctx.quadraticCurveTo(0, -0.38, 0.30, -0.33);
  ctx.quadraticCurveTo(0.52, -0.30, 0.5, -0.10);
  ctx.quadraticCurveTo(0.46, -0.01, 0.30, 0);
  ctx.lineTo(-0.30, 0);
  ctx.quadraticCurveTo(-0.46, -0.01, -0.5, -0.10);
  ctx.closePath();
  ctx.fillStyle = state.color || "#f2a7bb";
  ctx.fill();
  ctx.lineWidth = 0.016;
  ctx.strokeStyle = "#7a4a3a";
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(122, 74, 58, 0.18)";
  ctx.fillRect(-0.52, -0.10, 1.04, 0.10);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-0.5, -0.13);
  ctx.quadraticCurveTo(0, -0.04, 0.5, -0.13);
  ctx.lineWidth = 0.028;
  ctx.strokeStyle = state.trim || "#fff3d6";
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.fillStyle = "rgba(122, 74, 58, 0.35)";
  for (const bx of [-0.24, 0, 0.24]) {
    ctx.beginPath();
    ctx.ellipse(bx, -0.22, 0.028, 0.016, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Stretchy cartoon cat-tail prop (kind: "tail_rope") for tail gags: a thick
 * tapered black fluffy tail drawn from its anchor point (the cat end, at
 * state.x/state.y) to the held tip one unit to the right, sagging in the
 * middle. Stretch it with track `scaleX`, aim it with `rot`, flip with
 * `flip: -1`. Purely declarative: the scene track positions it between the
 * cat and whoever is holding the tail.
 */
export function drawTailRopeSprite(ctx, state, PPU) {
  const px = (state.sizeWorld?.w ?? 1.0) * PPU * (state.scale ?? 1.0);
  if (px < 2) return;
  ctx.save();
  ctx.globalAlpha = state.opacity ?? 1.0;
  ctx.translate(state.x, state.y);
  ctx.rotate((state.rot ?? 0) * DEG);
  ctx.scale((state.flip ?? 1.0) * px * (state.scaleX ?? 1.0), px * (state.scaleY ?? 1.0));
  ctx.lineCap = "round";
  // Fluffy tapered body: layered strokes, thick at the cat end, thin at tip.
  const passes = [
    [0.30, "#2e2a33"],
    [0.22, "#3a3542"],
    [0.13, "#4a4356"],
  ];
  for (const [width, color] of passes) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0.45, 0.16, 1.0, -0.02);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  // Soft top highlight so it reads as fur, not a cable.
  ctx.beginPath();
  ctx.moveTo(0.04, -0.09);
  ctx.quadraticCurveTo(0.45, 0.05, 0.92, -0.07);
  ctx.lineWidth = 0.05;
  ctx.strokeStyle = "rgba(255, 244, 230, 0.35)";
  ctx.stroke();
  // Rounded fluffy tip.
  ctx.beginPath();
  ctx.ellipse(1.0, -0.02, 0.10, 0.085, -0.2, 0, Math.PI * 2);
  ctx.fillStyle = "#3a3542";
  ctx.fill();
  ctx.restore();
}

function drawYogaBall(ctx, state, PPU) {
  const r = (state.sizeWorld?.w ?? 1.15) * PPU * state.scale * 0.5;
  ctx.save();
  ctx.translate(state.x, state.y);
  ctx.scale(state.scaleX, state.scaleY);
  ctx.translate(0, -r);
  ctx.globalAlpha *= state.opacity;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 2 * Math.PI);
  ctx.fillStyle = state.color ?? "#8ccea7";
  ctx.fill();
  ctx.strokeStyle = "#639d82";
  ctx.lineWidth = Math.max(2, r * 0.025);
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.rotate((state.rot ?? 0) * DEG);
  ctx.strokeStyle = "#6fb593";
  ctx.lineWidth = r * 0.022;
  for (const y of [-0.27, -0.12, 0.03]) {
    ctx.beginPath();
    ctx.moveTo(-1.03 * r, y * r);
    ctx.quadraticCurveTo(0, (y + 0.37) * r, 1.03 * r, y * r);
    ctx.stroke();
  }
  ctx.fillStyle = "#cee9bf";
  ctx.beginPath();
  ctx.ellipse(-0.3 * r, -0.51 * r, 0.41 * r, 0.105 * r, -0.40, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}


/** Bluey-style yoga ball prop (kind: "yoga_ball"), anchored at ground contact. */
export function drawYogaBallSprite(ctx, state, PPU) {
  const px = (state.sizeWorld?.w ?? 1.5) * PPU * (state.scale ?? 1.0);
  if (px < 2) return;
  ctx.save();
  ctx.globalAlpha = state.opacity ?? 1.0;
  ctx.translate(state.x, state.y);
  ctx.scale((state.flip ?? 1.0) * px * (state.scaleX ?? 1.0), px * (state.scaleY ?? 1.0));
  ctx.beginPath(); ctx.arc(0, -0.5, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = state.color || "#7fd8c8"; ctx.fill();
  ctx.lineWidth = 0.018; ctx.strokeStyle = "#7a4a3a"; ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.fillStyle = "rgba(122,74,58,0.16)"; ctx.fillRect(-0.5, -0.22, 1, 0.22);
  ctx.strokeStyle = state.trim || "#4aa89a"; ctx.lineWidth = 0.035;
  for (const yy of [-0.78, -0.5, -0.22]) { ctx.beginPath(); ctx.moveTo(-0.5, yy); ctx.quadraticCurveTo(0, yy + 0.12, 0.5, yy); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(-0.18, -0.78, 0.16, 0.09, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fill();
  ctx.restore();
}

export function drawProp(ctx, state, PPU, image) {
  if (!state.visible) return;
  if (state.kind === "toycar") {
    drawToyCarSprite(ctx, state, PPU);
    return;
  }
  if (state.kind === "cushion") {
    drawCushionSprite(ctx, state, PPU);
    return;
  }
  if (state.kind === "yoga_ball") {
    drawYogaBallSprite(ctx, state, PPU);
    return;
  }
  if (state.kind === "tail_rope") {
    drawTailRopeSprite(ctx, state, PPU);
    return;
  }
  if (state.kind === "yoga_ball") {
    drawYogaBall(ctx, state, PPU);
    return;
  }
  if (!image) return;
  const w = (state.sizeWorld?.w ?? 1.0) * PPU * (state.scale ?? 1.0);
  const h = (state.sizeWorld?.h ?? state.sizeWorld?.w ?? 1.0) * PPU * (state.scale ?? 1.0);
  ctx.save();
  ctx.globalAlpha = state.opacity ?? 1.0;
  ctx.translate(state.x, state.y);
  ctx.rotate((state.rot ?? 0) * DEG);
  ctx.scale((state.flip ?? 1.0), 1.0);
  ctx.drawImage(image, -w * 0.5, -h, w, h);
  ctx.restore();
}
