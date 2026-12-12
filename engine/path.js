import { clamp01, easeInOutCubic, mix, sampleSmoothTrack, smootherstep } from "./math.js";
import {
  NEUTRAL_TURN,
  buildKeyframeTurnPlan,
  evaluateTurnaroundState,
  resolveKeyframeFacing,
} from "./turnaround.js";

export const DEFAULT_CAMERA = {
  camX: 0.05,
  camZ: 3.92,
  orthoW: 11.40,
};

export function createWorldProjectors(width = 1920, height = 1080, cam = DEFAULT_CAMERA) {
  const PPU = width / cam.orthoW;
  return {
    PPU,
    wx: (x) => (x - cam.camX) * PPU + width * 0.5,
    wz: (z) => height * 0.5 - (z - cam.camZ) * PPU,
  };
}

/**
 * Creates a pure function `samplePath(t) => { x, y, scale, dist, fx, view }`
 * supporting `"static"`, `"loop_and_approach"`, and `"keyframes"` modes.
 */
export function createPathEvaluator(sceneConfig, charConfig) {
  const width = sceneConfig.width || 1920;
  const height = sceneConfig.height || 1080;
  const fps = sceneConfig.fps || 30;
  const frameCount = sceneConfig.frameCount || 300;
  const duration = frameCount / fps;
  const floorZ = charConfig.proportions?.floor_z ?? 1.85;
  const { PPU, wx, wz } = createWorldProjectors(width, height);
  const baseFootX = wx(0.02);
  const baseFootY = wz(floorZ);

  const pathCfg = sceneConfig.path || { mode: "static" };

  if (pathCfg.mode === "static") {
    const staticState = {
      x: pathCfg.x ?? baseFootX,
      y: pathCfg.y ?? baseFootY,
      scale: pathCfg.scale ?? 1.0,
      dist: 0.0,
      fx: pathCfg.fx ?? 1.0,
      view: pathCfg.view ?? "right",
      turn: NEUTRAL_TURN,
    };
    return () => staticState;
  }

  if (pathCfg.mode === "keyframes") {
    const kfs = Array.isArray(pathCfg.keyframes) && pathCfg.keyframes.length > 0
      ? [...pathCfg.keyframes].sort((a, b) => a.t - b.t)
      : [{ t: 0, x: baseFootX, y: baseFootY, scale: 1.0, view: "right" }];

    const steps = 1200;
    const table = new Array(steps + 1);
    let cumDist = 0;

    function evalRawKf(t) {
      if (t <= kfs[0].t) {
        return {
          x: kfs[0].x ?? baseFootX,
          y: kfs[0].y ?? baseFootY,
          scale: kfs[0].scale ?? 1.0,
          view: kfs[0].view ?? "right",
        };
      }
      if (t >= kfs[kfs.length - 1].t) {
        const last = kfs[kfs.length - 1];
        return {
          x: last.x ?? baseFootX,
          y: last.y ?? baseFootY,
          scale: last.scale ?? 1.0,
          view: last.view ?? "right",
        };
      }
      for (let k = 0; k < kfs.length - 1; k++) {
        const a = kfs[k];
        const b = kfs[k + 1];
        if (t >= a.t && t <= b.t) {
          const u = easeInOutCubic((t - a.t) / Math.max(1e-5, b.t - a.t));
          const sample = (key, fallback) => pathCfg.interpolation === "smooth"
            ? sampleSmoothTrack(kfs, k, key, t, fallback)
            : mix(a[key] ?? fallback, b[key] ?? fallback, u);
          return {
            x: sample("x", baseFootX),
            y: sample("y", baseFootY),
            scale: sample("scale", 1.0),
            view: u < 0.5 ? (a.view ?? "right") : (b.view ?? a.view ?? "right"),
          };
        }
      }
      return { x: baseFootX, y: baseFootY, scale: 1.0, view: "right" };
    }

    let prev = evalRawKf(0);
    const turnPlan = buildKeyframeTurnPlan(kfs, charConfig, pathCfg);
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * duration;
      const cur = evalRawKf(t);
      if (i > 0) {
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const avgScale = 0.5 * (cur.scale + prev.scale);
        cumDist += Math.hypot(dx, dy * 1.45) / (PPU * Math.max(0.5, avgScale));
      }
      const pM = evalRawKf(Math.max(0, t - 0.04));
      const pP = evalRawKf(Math.min(duration, t + 0.04));
      const vx = (pP.x - pM.x) / 0.08;
      const vy = (pP.y - pM.y) / 0.08;
      const turn = evaluateTurnaroundState(t, turnPlan.transitions);
      let view = cur.view;
      let fxSign = 1.0;
      if (!cur.view) {
        fxSign = vx < -10 ? -1.0 : 1.0;
        view = fxSign < 0 ? "left" : "right";
      } else {
        const resolved = resolveKeyframeFacing(t, cur.view, kfs, turnPlan);
        view = resolved.view;
        fxSign = resolved.fxSign;
      }
      table[i] = {
        x: cur.x,
        y: cur.y,
        scale: cur.scale,
        dist: cumDist,
        vx,
        vy,
        speedWorld: Math.hypot(vx, vy * 1.45) / (PPU * cur.scale),
        fx: fxSign * turn.squashX,
        view,
        turn,
      };
      prev = cur;
    }

    return (t) => {
      const clamped = Math.max(0, Math.min(duration, t));
      const pos = (clamped / duration) * steps;
      const i0 = Math.min(steps - 1, Math.floor(pos));
      const f = pos - i0;
      const a = table[i0];
      const b = table[i0 + 1];
      const nearest = f < 0.5 ? a : b;
      const sameFacingSign = Math.sign(a.fx) === Math.sign(b.fx);
      return {
        x: mix(a.x, b.x, f),
        y: mix(a.y, b.y, f),
        scale: mix(a.scale, b.scale, f),
        dist: mix(a.dist, b.dist, f),
        vx: mix(a.vx, b.vx, f),
        vy: mix(a.vy, b.vy, f),
        speedWorld: mix(a.speedWorld, b.speedWorld, f),
        fx: sameFacingSign ? mix(a.fx, b.fx, f) : nearest.fx,
        view: nearest.view,
        turn: nearest.turn,
      };
    };
  }

  // Default: "loop_and_approach" multi-angle turnaround path
  const loopStart = pathCfg.loopStart ?? 0.85;
  const loopEnd = pathCfg.loopEnd ?? 7.0;
  const loopCy = pathCfg.loopCenterY ?? 895;
  const loopRx = pathCfg.loopRadiusX ?? 510;
  const loopRy = pathCfg.loopRadiusY ?? 102;
  const scaleFar = pathCfg.scaleFar ?? 0.73;
  const scaleNear = pathCfg.scaleNear ?? 1.12;
  const turnHalfRad = (pathCfg.turnHalfRadFactor ?? 0.17) * Math.PI;
  const approachStart = pathCfg.approachStart ?? 6.85;
  const approachEnd = pathCfg.approachEnd ?? 9.35;
  const approachFrontEnd = pathCfg.approachFrontEnd ?? 8.25;
  const targetEndY = pathCfg.targetEndY ?? 990;
  const targetEndScale = pathCfg.targetEndScale ?? 1.24;

  function evalRawPlacement(t) {
    if (t <= loopStart) {
      return { x: baseFootX, y: baseFootY, scale: 1.0 };
    }
    const uLoopRaw = clamp01((t - loopStart) / (loopEnd - loopStart));
    const loopEaseIn = smootherstep(loopStart, loopStart + 0.70, t);
    const uLoop = (uLoopRaw * (0.28 + 0.72 * loopEaseIn)) / (0.28 + 0.72);
    const theta = Math.PI * 0.5 - 3.0 * Math.PI * uLoop;
    const blendInLoop = smootherstep(loopStart, loopStart + 0.60, t);

    const loopX = mix(baseFootX, baseFootX + loopRx * Math.cos(theta), blendInLoop);
    const loopY = mix(baseFootY, loopCy + loopRy * Math.sin(theta), blendInLoop);
    const depthBias = Math.sin(theta);
    const loopScale = mix(1.0, mix(scaleFar, scaleNear, (depthBias + 1) * 0.5), blendInLoop);

    if (t <= approachStart) {
      return { x: loopX, y: loopY, scale: loopScale };
    }

    const uApp = easeInOutCubic(clamp01((t - approachStart) / (approachEnd - approachStart)));
    let brakeSpring = 0;
    if (t >= 9.20) {
      const ts = t - 9.20;
      brakeSpring = 0.055 * Math.exp(-5.5 * ts) * Math.sin(14.0 * ts);
    }

    return {
      x: mix(loopX, baseFootX, uApp),
      y: mix(loopY, targetEndY, uApp),
      scale: mix(loopScale, targetEndScale + brakeSpring, uApp),
    };
  }

  function evalViewAndFacing(t) {
    let view = "right";
    let fx = 1.0;
    let boundaryDist = 999;

    if (t >= loopStart && t <= loopEnd) {
      const uLoopRaw = clamp01((t - loopStart) / (loopEnd - loopStart));
      const loopEaseIn = smootherstep(loopStart, loopStart + 0.70, t);
      const uLoop = (uLoopRaw * (0.28 + 0.72 * loopEaseIn)) / (0.28 + 0.72);
      const theta = Math.PI * 0.5 - 3.0 * Math.PI * uLoop;

      if (theta > turnHalfRad) {
        view = "right";
        fx = 1.0;
        boundaryDist = theta - turnHalfRad;
      } else if (theta >= -turnHalfRad) {
        view = "back";
        fx = 1.0;
        boundaryDist = Math.min(turnHalfRad - theta, theta + turnHalfRad);
      } else if (theta > -Math.PI + turnHalfRad) {
        view = "left";
        fx = -1.0;
        boundaryDist = Math.min(-turnHalfRad - theta, theta - (-Math.PI + turnHalfRad));
      } else if (theta >= -Math.PI - turnHalfRad) {
        view = "front";
        fx = 1.0;
        boundaryDist = Math.min((-Math.PI + turnHalfRad) - theta, theta - (-Math.PI - turnHalfRad));
      } else if (theta > -2 * Math.PI + turnHalfRad) {
        view = "right";
        fx = 1.0;
        boundaryDist = Math.min((-Math.PI - turnHalfRad) - theta, theta - (-2 * Math.PI + turnHalfRad));
      } else if (theta >= -2 * Math.PI - turnHalfRad) {
        view = "back";
        fx = 1.0;
        boundaryDist = Math.min((-2 * Math.PI + turnHalfRad) - theta, theta - (-2 * Math.PI - turnHalfRad));
      } else {
        view = "left";
        fx = -1.0;
        boundaryDist = (-2 * Math.PI - turnHalfRad) - theta;
      }
    } else if (t > loopEnd && t < approachFrontEnd) {
      view = "front";
      fx = 1.0;
      boundaryDist = Math.min(t - loopEnd, approachFrontEnd - t) * 1.4;
    } else {
      view = "right";
      fx = 1.0;
      if (t >= approachFrontEnd && t < approachFrontEnd + 0.35) {
        boundaryDist = (t - approachFrontEnd) * 1.4;
      }
    }

    const pulse = Math.exp(-Math.pow(boundaryDist / 0.14, 2));
    const turnSquashX = 1.0 - 0.10 * pulse;
    return { view, fx: fx * turnSquashX };
  }

  const TABLE_STEPS = 2400;
  const pathTable = new Array(TABLE_STEPS + 1);
  let cumDist = 0;
  let prev = evalRawPlacement(0);

  for (let i = 0; i <= TABLE_STEPS; i++) {
    const t = (i / TABLE_STEPS) * duration;
    const cur = evalRawPlacement(t);
    if (i > 0) {
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const stepPx = Math.hypot(dx, dy);
      const avgScale = 0.5 * (cur.scale + prev.scale);
      const worldStep = Math.hypot(dx, dy * 1.45) / (PPU * Math.max(0.5, avgScale));
      const scaleStep = Math.abs(cur.scale - prev.scale) * 2.4;
      cumDist += Math.max(worldStep, stepPx > 0.01 ? scaleStep : 0);
    }
    const vf = evalViewAndFacing(t);
    pathTable[i] = { x: cur.x, y: cur.y, scale: cur.scale, dist: cumDist, fx: vf.fx, view: vf.view };
    prev = cur;
  }

  return function samplePath(t) {
    const clamped = Math.max(0, Math.min(duration, t));
    const pos = (clamped / duration) * TABLE_STEPS;
    const i0 = Math.min(TABLE_STEPS - 1, Math.floor(pos));
    const f = pos - i0;
    const a = pathTable[i0];
    const b = pathTable[i0 + 1];
    const nearest = f < 0.5 ? a : b;
    return {
      x: mix(a.x, b.x, f),
      y: mix(a.y, b.y, f),
      scale: mix(a.scale, b.scale, f),
      dist: mix(a.dist, b.dist, f),
      fx: nearest.view === a.view && nearest.view === b.view ? mix(a.fx, b.fx, f) : nearest.fx,
      view: nearest.view,
      turn: NEUTRAL_TURN,
    };
  };
}
