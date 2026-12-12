/**
 * Pure, DOM-free multi-character cast evaluator for Puppet Studio 2D.
 * Drives any `mode: "multi_rig"` scene using real `characters/<id>/character.json` packs.
 */
import { evaluateFacePerformance } from "./acting.js";
import { mix, smootherstep } from "./math.js";
import { createPathEvaluator } from "./path.js";
import { evaluateRig, getExpressionAtTime, showMotionArcsAtTime } from "./rig.js";

export function resolveActiveCut(t, sceneConfig) {
  const cuts = sceneConfig?.cuts;
  if (!Array.isArray(cuts) || cuts.length === 0) return null;
  for (const cut of cuts) {
    const start = cut.start ?? 0;
    const end = cut.end ?? Infinity;
    if (t >= start && t < end) return cut;
  }
  return t < (cuts[0].start ?? 0) ? cuts[0] : cuts[cuts.length - 1];
}

/**
 * Pure per-cut camera evaluator for `multi_rig` scenes.
 * Supports static framing (`zoom`, `focusX`, `focusY`) or smooth C2 pan/push-in
 * (`startZoom` -> `endZoom`, `startFocusX` -> `endFocusX`, `startFocusY` -> `endFocusY`).
 */
export function evaluateCutCamera(t, cut, W = 1920, H = 1080) {
  const cam = cut?.camera;
  if (!cam) {
    return { zoom: 1.0, focusX: W * 0.5, focusY: H * 0.5 };
  }
  const start = cut.start ?? 0;
  const end = cut.end ?? start + 1;
  const u = smootherstep(start, Math.max(start + 1e-4, end), t);
  const zoom = mix(cam.startZoom ?? cam.zoom ?? 1.0, cam.endZoom ?? cam.zoom ?? 1.0, u);
  const focusX = mix(cam.startFocusX ?? cam.focusX ?? W * 0.5, cam.endFocusX ?? cam.focusX ?? W * 0.5, u);
  const focusY = mix(cam.startFocusY ?? cam.focusY ?? H * 0.5, cam.endFocusY ?? cam.focusY ?? H * 0.5, u);
  return { zoom, focusX, focusY };
}

export function mergeProportionOverrides(baseConfig, overrides) {
  if (!overrides || !baseConfig) return baseConfig;
  return {
    ...baseConfig,
    proportions: {
      ...baseConfig.proportions,
      ...overrides,
    },
  };
}

export function createMultiRigEvaluators(sceneConfig, charConfigsByPath) {
  const actorDefs = sceneConfig.actors ?? [];
  const evaluators = actorDefs.map((actorDef) => {
    const baseConfig = charConfigsByPath[actorDef.character];
    const charConfig = mergeProportionOverrides(baseConfig, actorDef.proportionOverrides);
    const actorSceneProxy = {
      id: actorDef.id,
      width: sceneConfig.width || 720,
      height: sceneConfig.height || 1280,
      fps: sceneConfig.fps || 30,
      frameCount: sceneConfig.frameCount || 360,
      path: actorDef.path || { mode: "static" },
      choreography: actorDef.choreography || { preset: "custom" },
      acting: actorDef.acting || null,
      expressions: actorDef.expressions || [],
      motionArcs: actorDef.motionArcs || [],
    };
    const samplePath = createPathEvaluator(actorSceneProxy, charConfig);
    return {
      def: actorDef,
      charConfig,
      sceneProxy: actorSceneProxy,
      samplePath,
    };
  });

  const duration = (sceneConfig.frameCount || 360) / (sceneConfig.fps || 30);
  const transcript = sceneConfig.transcript || [];

  return function evaluateMultiRigFrame(t) {
    // Pass 1: sample all active actor world placements so cross-actor `lookAt` gaze has exact targets
    const staged = [];
    for (const entry of evaluators) {
      const { def, charConfig, sceneProxy, samplePath } = entry;
      const start = def.start ?? 0;
      const end = def.end ?? duration;
      if (t < start || t > end) continue;

      const pathState = samplePath(t);
      const exprKey = getExpressionAtTime(t, sceneProxy.fps, def.expressions);
      const showArcs = showMotionArcsAtTime(t, sceneProxy.fps, def.motionArcs);
      staged.push({
        id: def.id,
        def,
        charConfig,
        sceneProxy,
        pathState,
        exprKey,
        showArcs,
      });
    }

    // Pass 2: evaluate dynamic face performance (gaze/brows/blink) and living body FK rig
    return staged.map((item) => {
      const { def, charConfig, sceneProxy, pathState, exprKey, showArcs } = item;
      const faceState = evaluateFacePerformance(t, def, {
        pathState,
        allActors: staged,
        transcript,
        exprKey,
      });
      const rig = evaluateRig(t, sceneProxy, pathState, charConfig, {
        actorId: def.id,
        transcript,
        exprKey,
        faceState,
      });
      return {
        id: def.id,
        label: def.label || charConfig?.name || def.id,
        character: def.character,
        depth: def.depth || "front",
        accessory: def.accessory || null,
        charConfig,
        pathState,
        rig,
        exprKey,
        faceState,
        showArcs,
      };
    });
  };
}

export function inspectMultiRigFrame(t, evaluateFrame, sceneConfig = null) {
  const actors = evaluateFrame(t);
  const cut = resolveActiveCut(t, sceneConfig);
  const cam = evaluateCutCamera(t, cut, sceneConfig?.width || 1920, sceneConfig?.height || 1080);
  if (actors.length === 0) {
    return {
      view: cut?.label || "Lorong Kosong",
      fx: 1,
      scale: 1,
      expression: cut?.id || "jeda_komedi",
      zoom: cam.zoom,
    };
  }
  const lead = actors.find((a) => a.depth === "front") ?? actors[0];
  const viewMap = {
    right: "3/4 Kanan",
    left: "3/4 Kiri",
    front: "Depan",
    back: "Belakang",
  };
  const depthLabel = cut?.label || (lead.depth === "mid" ? "Pintu Tengah" : "Depan");
  return {
    view: `${depthLabel} · ${viewMap[lead.pathState.view] || lead.pathState.view}`,
    fx: lead.pathState.fx,
    scale: lead.pathState.scale,
    expression: `${lead.label} · ${lead.exprKey}`,
    zoom: cam.zoom,
  };
}
