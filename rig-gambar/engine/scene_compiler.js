/**
 * Pure, DOM-free Semantic Scene Compiler for Puppet Studio 2D.
 *
 * Allows AI agents and creators to author high-level scenes using named stage
 * spots, semantic framing (`WS`, `MS`, `MCU`, `CU`), purposeful acting beats,
 * and camera targets — compiling deterministically to valid `multi_rig` JSON
 * without guessing raw pixel coordinates or zoom centers.
 */

export const STAGE_PRESETS = Object.freeze({
  sky_intro_stage: {
    width: 1920,
    height: 1080,
    background: "backgrounds/sky_intro_stage.png",
    spots: {
      dad_left:      { x: 430,  y: 930, scale: 1.16, depth: "front" },
      sis_mid_left:  { x: 800,  y: 935, scale: 0.86, depth: "front" },
      lil_mid_right: { x: 1120, y: 940, scale: 0.72, depth: "front" },
      mom_right:     { x: 1470, y: 930, scale: 0.98, depth: "front" },
      center_left:   { x: 740,  y: 945, scale: 0.92, depth: "front" },
      center_front:  { x: 960,  y: 950, scale: 0.92, depth: "front" },
      parents_right: { x: 1490, y: 935, scale: 1.05, depth: "front" },
    },
  },
  living_room: {
    width: 1920,
    height: 1080,
    background: "backgrounds/living_room.jpg",
    spots: {
      doorway:     { x: 1420, y: 810, scale: 0.78, depth: "mid" },
      sofa_left:   { x: 640,  y: 880, scale: 0.95, depth: "front" },
      sofa_right:  { x: 1220, y: 880, scale: 0.95, depth: "front" },
      rug_left:    { x: 520,  y: 955, scale: 1.0,  depth: "front" },
      rug_center:  { x: 960,  y: 960, scale: 1.0,  depth: "front" },
      rug_right:   { x: 1400, y: 955, scale: 1.0,  depth: "front" },
    },
  },
  garden_lunch: {
    width: 1920,
    height: 1080,
    background: "backgrounds/shot07_garden_lunch.png",
    spots: {
      lawn_left:   { x: 460,  y: 950, scale: 1.0, depth: "front" },
      lawn_center: { x: 960,  y: 960, scale: 1.0, depth: "front" },
      lawn_right:  { x: 1440, y: 950, scale: 1.0, depth: "front" },
      bench_left:  { x: 620,  y: 880, scale: 0.92, depth: "front" },
      bench_right: { x: 1320, y: 880, scale: 0.92, depth: "front" },
    },
  },
});

const FRAMING_ZOOM = Object.freeze({
  WS: 1.0,
  LS: 1.15,
  MS: 1.38,
  MCU: 1.72,
  CU: 2.15,
});

function resolveSpotPlacement(spotName, spots, castScale = 1.0, fallbackW = 1920, fallbackH = 1080) {
  if (typeof spotName === "object" && spotName !== null && Number.isFinite(spotName.x)) {
    return {
      x: spotName.x,
      y: spotName.y ?? fallbackH * 0.88,
      scale: spotName.scale ?? castScale,
      depth: spotName.depth ?? null,
    };
  }
  const s = spots[spotName];
  if (!s) {
    return { x: fallbackW * 0.5, y: fallbackH * 0.88, scale: castScale, depth: "front" };
  }
  return {
    x: s.x,
    y: s.y,
    scale: castScale ?? s.scale ?? 1.0,
    depth: s.depth ?? null,
  };
}

/**
 * Compile a semantic storyboard specification into a valid `multi_rig` Puppet Studio JSON scene.
 */
export function compileSemanticScene(spec) {
  const stage = STAGE_PRESETS[spec.stage] || STAGE_PRESETS.sky_intro_stage;
  const W = spec.width ?? stage.width ?? 1920;
  const H = spec.height ?? stage.height ?? 1080;
  const fps = spec.fps ?? 30;
  const cutsSpec = Array.isArray(spec.cuts) ? spec.cuts : [];
  const lastEnd = cutsSpec.reduce((mx, c) => Math.max(mx, c.end ?? 0), spec.durationSec ?? 10);
  const durationSec = spec.durationSec ?? lastEnd;
  const frameCount = Math.max(1, Math.round(durationSec * fps));

  const castEntries = Object.entries(spec.cast ?? {});
  const actorBuilders = Object.fromEntries(
    castEntries.map(([id, def]) => [
      id,
      {
        id,
        label: def.label || id,
        character: def.character,
        depth: def.depth || "front",
        start: 0,
        end: durationSec,
        keyframes: [],
        runs: [],
        jumps: [],
        expressions: [],
        gaze: [],
        brows: [],
        vocals: [],
        triggers: [],
        motionClips: [],
      },
    ]),
  );

  const compiledCuts = [];
  const captionCues = [];
  const qaFramesSet = new Set([1, frameCount]);

  for (const cut of cutsSpec) {
    const cStart = cut.start ?? 0;
    const cEnd = cut.end ?? cStart + 2;
    const cMidFrame = Math.min(frameCount, Math.max(1, Math.round(((cStart + cEnd) * 0.5) * fps) + 1));
    qaFramesSet.add(Math.max(1, Math.round((cStart + 0.35) * fps) + 1));
    qaFramesSet.add(cMidFrame);

    const cutStage = cut.stage ? STAGE_PRESETS[cut.stage] || stage : stage;
    const spots = { ...(cutStage.spots || {}), ...(spec.spots || {}) };
    const actions = cut.actions || {};

    for (const [actorId, act] of Object.entries(actions)) {
      const builder = actorBuilders[actorId];
      if (!builder) continue;
      const castDef = spec.cast[actorId] || {};
      const castScale = castDef.scale ?? 1.0;

      const startPos = act.spot
        ? resolveSpotPlacement(act.spot, spots, castScale, W, H)
        : builder.keyframes.at(-1) || { x: W * 0.5, y: H * 0.88, scale: castScale, depth: "front" };
      const scaleStart = act.scale ?? castScale;
      const view = act.view || "right";
      builder.depth = act.depth || castDef.depth || startPos.depth || builder.depth;

      // Keyframe at cut start + multi-waypoint moves (or single walkTo)
      builder.keyframes.push({ t: Number(cStart.toFixed(3)), x: Math.round(startPos.x), y: Math.round(startPos.y), scale: scaleStart, view });
      let lastPos = startPos;
      let lastScale = scaleStart;
      let lastView = view;
      let prevMoveEnd = cStart;

      if (Array.isArray(act.moves) && act.moves.length > 0) {
        for (const mv of act.moves) {
          const mvStartOffset = mv.startOffset ?? mv.offset ?? 0;
          const mvT = Math.max(prevMoveEnd + 0.04, Math.min(cEnd - 0.04, cStart + (mv.tOffset ?? 0.5)));
          const mvPos = mv.spot ? resolveSpotPlacement(mv.spot, spots, lastScale, W, H) : lastPos;
          const mvScale = mv.scale ?? lastScale;
          const mvView = mv.view || lastView;
          const movedDist = Math.hypot(mvPos.x - lastPos.x, mvPos.y - lastPos.y);
          if (mv.holdBefore != null) {
            const holdT = Math.max(prevMoveEnd + 0.02, cStart + mv.holdBefore);
            builder.keyframes.push({ t: Number(holdT.toFixed(3)), x: Math.round(lastPos.x), y: Math.round(lastPos.y), scale: lastScale, view: lastView });
            prevMoveEnd = holdT;
          }
          if (mv.run !== false && movedDist > 24) {
            const runStart = Math.max(cStart, cStart + mvStartOffset, prevMoveEnd);
            if (mvT > runStart + 0.18) {
              builder.runs.push([
                Number(runStart.toFixed(3)),
                Number((runStart + 0.1).toFixed(3)),
                Number((mvT - 0.08).toFixed(3)),
                Number(mvT.toFixed(3)),
              ]);
            }
          }
          builder.keyframes.push({ t: Number(mvT.toFixed(3)), x: Math.round(mvPos.x), y: Math.round(mvPos.y), scale: mvScale, view: mvView });
          lastPos = mvPos;
          lastScale = mvScale;
          lastView = mvView;
          prevMoveEnd = mvT;
        }
      } else if (act.walkTo) {
        const endPos = resolveSpotPlacement(act.walkTo, spots, scaleStart, W, H);
        const moveEnd = Math.max(cStart + 0.3, Math.min(cEnd - 0.15, act.walkEnd ?? cEnd - 0.25));
        builder.runs.push([
          Number(cStart.toFixed(3)),
          Number((cStart + 0.12).toFixed(3)),
          Number(moveEnd.toFixed(3)),
          Number((moveEnd + 0.12).toFixed(3)),
        ]);
        builder.keyframes.push({
          t: Number(moveEnd.toFixed(3)),
          x: Math.round(endPos.x),
          y: Math.round(endPos.y),
          scale: act.endScale ?? scaleStart,
          view: act.endView || view,
        });
        lastPos = endPos;
        lastScale = act.endScale ?? scaleStart;
        lastView = act.endView || view;
      }

      builder.keyframes.push({
        t: Number(Math.max(cStart + 0.05, cEnd - 0.02).toFixed(3)),
        x: Math.round(lastPos.x),
        y: Math.round(lastPos.y),
        scale: act.endScale ?? lastScale,
        view: act.endView || lastView,
      });

      const fStart = Math.max(1, Math.round(cStart * fps) + 1);
      if (act.expr) builder.expressions.push([fStart, act.expr]);
      for (const ex of act.expressions ?? []) {
        builder.expressions.push([Math.max(1, Math.round((cStart + (ex.offset ?? 0)) * fps) + 1), ex.expr]);
      }
      if (act.mood) builder.brows.push({ t: Number(cStart.toFixed(3)), mood: act.mood, dur: 0.16 });
      for (const br of act.brows ?? []) {
        builder.brows.push({ t: Number((cStart + (br.offset ?? 0)).toFixed(3)), mood: br.mood, dur: br.dur ?? 0.16 });
      }
      if (act.lookAt) {
        if (act.lookAt === "camera") {
          builder.gaze.push({ t: Number(cStart.toFixed(3)), target: "camera" });
        } else if (actorBuilders[act.lookAt]) {
          builder.gaze.push({ t: Number(cStart.toFixed(3)), target: `actor:${act.lookAt}` });
        }
      }
      for (const lk of act.looks ?? []) {
        const lt = Number((cStart + (lk.offset ?? 0)).toFixed(3));
        if (lk.target === "camera") builder.gaze.push({ t: lt, target: "camera" });
        else if (lk.point) builder.gaze.push({ t: lt, target: "point", wx: lk.point[0], wy: lk.point[1] });
        else if (lk.target && actorBuilders[lk.target]) builder.gaze.push({ t: lt, target: `actor:${lk.target}` });
      }

      if (act.dance) {
        const style = typeof act.dance === "string" ? act.dance : act.dance.style || "sway";
        const bpm = typeof act.dance === "object" ? act.dance.bpm ?? 138 : 138;
        builder.triggers.push({
          t: Number(cStart.toFixed(3)),
          type: "dance_groove",
          style,
          bpm,
          attack: 0.18,
          hold: Math.max(0.4, cEnd - cStart - 0.36),
          release: 0.18,
        });
      }
      if (act.freeze) {
        builder.triggers.push({
          t: Number(cStart.toFixed(3)),
          type: "freeze_hold",
          attack: 0.08,
          hold: Math.max(0.3, cEnd - cStart - 0.2),
          release: 0.12,
        });
      }
      for (const trig of act.triggers ?? []) {
        builder.triggers.push({ t: Number((cStart + (trig.offset ?? 0.05)).toFixed(3)), ...trig });
      }
      const clipList = [...(act.motionClips ?? []), ...(act.motionClip ? [act.motionClip] : [])];
      for (const clip of clipList) {
        if (!clip || !Array.isArray(clip.keyframes) || clip.keyframes.length === 0) continue;
        const clipStart = Number((cStart + (clip.offset ?? 0)).toFixed(3));
        const clipEnd = Number(
          (clip.end ?? (clip.dur != null ? clipStart + clip.dur : cEnd)).toFixed(3),
        );
        builder.motionClips.push({ ...clip, start: clipStart, end: clipEnd });
      }
      for (const voc of act.vocals ?? []) {
        const vs = cStart + (voc.offset ?? 0);
        const ve = voc.endOffset != null ? cStart + voc.endOffset : vs + (voc.dur ?? 0.55);
        builder.vocals.push({
          start: Number(vs.toFixed(3)),
          end: Number(ve.toFixed(3)),
          energy: voc.energy ?? 1.0,
          round: voc.round ?? 0,
        });
      }
    }

    // Semantic camera resolution anchored cleanly inside stage bounds for wide/long shots
    const framingZoom = FRAMING_ZOOM[cut.framing || "WS"] ?? 1.0;
    const endZoom = FRAMING_ZOOM[cut.endFraming || cut.framing || "WS"] ?? framingZoom;
    const computeFocus = (zoomVal) => {
      if (zoomVal <= 1.01 || !cut.focusTarget || cut.focusTarget === "stage" || !actions[cut.focusTarget]) {
        return { x: W * 0.5, y: H * 0.5 };
      }
      const fAct = actions[cut.focusTarget];
      const fPos = resolveSpotPlacement(fAct.spot, spots, spec.cast[cut.focusTarget]?.scale ?? 1, W, H);
      const scale = fAct.scale ?? spec.cast[cut.focusTarget]?.scale ?? 1;
      const halfW = W / (2 * zoomVal);
      const halfH = H / (2 * zoomVal);
      const rawX = zoomVal <= 1.25 ? (W * 0.5 + fPos.x) * 0.5 : fPos.x;
      const rawY = fPos.y - 250 * scale;
      return {
        x: Math.max(halfW, Math.min(W - halfW, rawX)),
        y: Math.max(halfH, Math.min(H - halfH, rawY)),
      };
    };
    const fStart = computeFocus(framingZoom);
    const fEnd = computeFocus(endZoom);

    compiledCuts.push({
      id: cut.id,
      label: cut.label || cut.id,
      start: cStart,
      end: cEnd,
      background: cut.background || cutStage.background,
      camera:
        Math.abs(endZoom - framingZoom) > 1e-3 || Math.abs(fEnd.x - fStart.x) > 1 || Math.abs(fEnd.y - fStart.y) > 1
          ? {
              startZoom: framingZoom,
              endZoom,
              startFocusX: Math.round(fStart.x),
              endFocusX: Math.round(fEnd.x),
              startFocusY: Math.round(fStart.y),
              endFocusY: Math.round(fEnd.y),
            }
          : { zoom: framingZoom, focusX: Math.round(fStart.x), focusY: Math.round(fStart.y) },
    });

    if (cut.caption) {
      const capStart = cStart + (cut.caption.offset ?? 0.15);
      const capEnd = cut.caption.dur ? capStart + cut.caption.dur : Math.max(capStart + 0.5, cEnd - 0.15);
      captionCues.push({
        start: Number(capStart.toFixed(3)),
        end: Number(capEnd.toFixed(3)),
        text: cut.caption.text,
        big: Boolean(cut.caption.big),
        ...(cut.caption.xRatio != null ? { xRatio: cut.caption.xRatio } : {}),
        ...(cut.caption.yRatio != null ? { yRatio: cut.caption.yRatio } : {}),
        ...(cut.caption.style ? { style: cut.caption.style } : {}),
        ...(cut.caption.fillColor ? { fillColor: cut.caption.fillColor } : {}),
        ...(cut.caption.strokeColor ? { strokeColor: cut.caption.strokeColor } : {}),
        ...(cut.caption.tiltDeg != null ? { tiltDeg: cut.caption.tiltDeg } : {}),
        highlightWords: cut.caption.highlightWords || [cut.caption.text],
      });
    }
  }

  const actors = Object.values(actorBuilders).map((b) => ({
    id: b.id,
    label: b.label,
    character: b.character,
    depth: b.depth,
    start: b.start,
    end: b.end,
    path: {
      mode: "keyframes",
      interpolation: "smooth",
      keyframes: b.keyframes,
    },
    choreography: {
      preset: "custom",
      strideWorld: 1.1,
      ...(b.runs.length ? { runs: b.runs } : {}),
      ...(b.motionClips.length ? { motionClips: b.motionClips } : {}),
    },
    expressions: b.expressions.length ? b.expressions : [[1, "torso_smile"]],
    acting: {
      enabled: true,
      eyeLeadSec: 0.1,
      gaze: b.gaze,
      brows: b.brows,
      ...(b.vocals.length ? { vocals: b.vocals } : {}),
      triggers: b.triggers,
    },
  }));

  return {
    id: spec.id,
    title: spec.title || spec.id,
    mode: "multi_rig",
    character: actors[0]?.character || "characters/bambang/character-full.json",
    background: stage.background,
    width: W,
    height: H,
    fps,
    frameCount,
    autoSfx: spec.autoSfx ?? true,
    qaFrames: [...qaFramesSet].sort((a, b) => a - b),
    rendering: {
      meshSkinning: true,
      supersample: 2,
      contrast: 0.95,
      saturation: 0.96,
      brightness: 1.02,
      sepia: 0.04,
      edgeSoftnessPx: 0.3,
    },
    compositing: {
      celMultiplyShadow: true,
      bodyShadowAlpha: 0.28,
      footShadowAlpha: 0.24,
      topLightAlpha: 0.11,
      floorBounceAlpha: 0.15,
      midHazeAlpha: spec.compositing?.midHazeAlpha ?? 0.0,
      midBlurPx: spec.compositing?.midBlurPx ?? 0.0,
      sceneGlowAlpha: 0.06,
      ...(spec.compositing || {}),
    },
    ...(captionCues.length ? { captions: { enabled: true, yRatio: 0.86, fontScale: 1.1, ...(spec.captions || {}) }, captionCues } : {}),
    ...(spec.sfxCues ? { sfxCues: spec.sfxCues } : {}),
    cuts: compiledCuts,
    actors,
  };
}
