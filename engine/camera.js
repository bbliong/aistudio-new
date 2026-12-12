/**
 * Pure, DOM-free camera evaluator for Puppet Studio 2D.
 * Supports `"static"` framing and `"push_in"` logarithmic zoom with head tracking & bokeh.
 */
import { clamp01, easeInOutCubic, matTransform, mix, smoothstep } from "./math.js";

export function evaluateCamera(t, sceneConfig, projectors, R, pathState) {
  const W = sceneConfig.width || 1920;
  const H = sceneConfig.height || 1080;
  const { wx, wz } = projectors;
  const baseFootX = wx(0.02);
  const baseFootY = wz(R.floor_z);
  const camCfg = sceneConfig.camera || { mode: "static" };

  if (camCfg.mode !== "push_in") {
    return {
      zoom: camCfg.zoom ?? 1.0,
      targetX: W * 0.5,
      targetY: H * 0.5,
      driftX: 0,
      driftY: 0,
      blurPx: camCfg.maxBlurPx ?? 0.0,
    };
  }

  const headLocalPos = matTransform(R.M_head, 0.0, R.torso_z0 + 2.28);
  const headLocalPx = wx(headLocalPos[0]);
  const headLocalPy = wz(headLocalPos[1]);
  const headScreenX = pathState.x + (headLocalPx - baseFootX) * pathState.fx * pathState.scale;
  const headScreenY = pathState.y + (headLocalPy - baseFootY) * pathState.scale;

  const uZoom = easeInOutCubic(
    clamp01(
      (t - (camCfg.zoomStart ?? 7.4)) /
        Math.max(0.01, (camCfg.zoomEnd ?? 9.65) - (camCfg.zoomStart ?? 7.4)),
    ),
  );
  const zoom = Math.exp(mix(Math.log(1.0), Math.log(camCfg.targetZoom ?? 1.72), uZoom));
  const uTrack = smoothstep(camCfg.trackStart ?? 7.45, camCfg.trackEnd ?? 9.65, t);
  const targetX = mix(W * 0.5, headScreenX + (camCfg.headOffsetX ?? 18), uTrack);
  const targetY = mix(H * 0.5, headScreenY + (camCfg.headOffsetY ?? 22), uTrack);

  const driftAmp =
    smoothstep(camCfg.driftStart ?? 9.4, camCfg.driftEnd ?? 10.2, t) * (camCfg.driftPx ?? 3.0);

  return {
    zoom,
    targetX,
    targetY,
    driftX: driftAmp * Math.sin(1.4 * t),
    driftY: driftAmp * Math.cos(1.1 * t + 0.6),
    blurPx: uZoom * (camCfg.maxBlurPx ?? 5.5),
  };
}
