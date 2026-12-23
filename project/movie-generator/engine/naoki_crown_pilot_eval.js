import { applyPersonalityOverlay, getEyeLeadSec } from "../../showcase/engine/production/personality.js";

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const smootherstep = (x) => {
  const t = clamp(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

function lerp(a, b, u) {
  return a + (b - a) * u;
}

function lerpArray(a, b, u) {
  return a.map((v, i) => lerp(v, b[i], u));
}

function sampleKeyframes(list, t, fallback) {
  if (!list || !list.length) return fallback;
  if (t <= list[0].t) return list[0].v;
  const last = list[list.length - 1];
  if (t >= last.t) return last.v;
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = smootherstep((t - a.t) / Math.max(1e-6, b.t - a.t));
      return Array.isArray(a.v) ? lerpArray(a.v, b.v, u) : lerp(a.v, b.v, u);
    }
  }
  return last.v;
}

function sampleControlMap(list, t) {
  if (!list || !list.length) return {};
  const keys = new Set();
  for (const item of list) for (const k of Object.keys(item.v ?? {})) keys.add(k);
  const out = {};
  if (t <= list[0].t) {
    for (const k of keys) out[k] = list[0].v?.[k] ?? 0;
    return out;
  }
  const last = list[list.length - 1];
  if (t >= last.t) {
    for (const k of keys) out[k] = last.v?.[k] ?? 0;
    return out;
  }
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = smootherstep((t - a.t) / Math.max(1e-6, b.t - a.t));
      for (const k of keys) out[k] = lerp(a.v?.[k] ?? 0, b.v?.[k] ?? 0, u);
      return out;
    }
  }
  return out;
}

function sampleRotationEulers(list, t) {
  if (!list || !list.length) return {};
  const bones = new Set();
  for (const item of list) for (const k of Object.keys(item)) if (k !== "t") bones.add(k);
  const pick = (item, bone) => item[bone] ?? [0, 0, 0];
  const out = {};
  if (t <= list[0].t) {
    for (const b of bones) out[b] = [...pick(list[0], b)];
    return out;
  }
  const last = list[list.length - 1];
  if (t >= last.t) {
    for (const b of bones) out[b] = [...pick(last, b)];
    return out;
  }
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = smootherstep((t - a.t) / Math.max(1e-6, b.t - a.t));
      for (const bone of bones) out[bone] = lerpArray(pick(a, bone), pick(b, bone), u);
      return out;
    }
  }
  return out;
}

function sampleSecondary(list, t) {
  if (!list || !list.length) return null;
  const keys = ["earL", "earR", "tailYaw", "tailPitch"];
  const pick = (item, k) => item[k] ?? 0;
  const out = {};
  if (t <= list[0].t) {
    for (const k of keys) out[k] = pick(list[0], k);
    return out;
  }
  const last = list[list.length - 1];
  if (t >= last.t) {
    for (const k of keys) out[k] = pick(last, k);
    return out;
  }
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = smootherstep((t - a.t) / Math.max(1e-6, b.t - a.t));
      for (const k of keys) out[k] = lerp(pick(a, k), pick(b, k), u);
      return out;
    }
  }
  return out;
}

function sampleGaze(list, t) {
  if (!list || !list.length) return null;
  if (t <= list[0].t) return { ...list[0] };
  const last = list[list.length - 1];
  if (t >= last.t) return { ...last };
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = smootherstep((t - a.t) / Math.max(1e-6, b.t - a.t));
      if (a.target && b.target) {
        return {
          target: lerpArray(a.target, b.target, u),
          headWeight: lerp(a.headWeight ?? 0.3, b.headWeight ?? 0.3, u),
          chestWeight: lerp(a.chestWeight ?? 0.1, b.chestWeight ?? 0.1, u),
        };
      }
      if (!a.target && !b.target) {
        return { x: lerp(a.x ?? 0, b.x ?? 0, u), y: lerp(a.y ?? 0, b.y ?? 0, u) };
      }
      return u < 0.5 ? { ...a } : { ...b };
    }
  }
  return { ...last };
}

function sampleDialog(dialogList, actorId, localTime) {
  for (const line of dialogList ?? []) {
    if (line.actorId !== actorId) continue;
    if (localTime < line.startLocal || localTime > line.endLocal) continue;
    const vs = line.visemes ?? [];
    if (!vs.length) return { activeText: line.text, viseme: null };
    let current = vs[0];
    for (let i = 0; i < vs.length; i++) {
      if (localTime >= vs[i].t) current = vs[i];
      else break;
    }
    return {
      activeText: line.text,
      viseme: current.v === "REST" ? null : { viseme: current.v, weight: current.w },
    };
  }
  return { activeText: "", viseme: null };
}

function sampleCamera(cameraDef, localTime, mode) {
  if (mode === "blocking" && cameraDef.blocking) {
    return {
      fov: cameraDef.fov ?? 32,
      position: [...cameraDef.blocking.position],
      lookAt: [...cameraDef.blocking.lookAt],
    };
  }
  const kfs = cameraDef.keyframes ?? [];
  if (!kfs.length) {
    return {
      fov: cameraDef.fov ?? 32,
      position: [...(cameraDef.blocking?.position ?? [0, 1.2, 4])],
      lookAt: [...(cameraDef.blocking?.lookAt ?? [0, 0.7, 0])],
    };
  }
  if (localTime <= kfs[0].t) {
    return { fov: cameraDef.fov ?? 32, position: [...kfs[0].position], lookAt: [...kfs[0].lookAt] };
  }
  const last = kfs[kfs.length - 1];
  if (localTime >= last.t) {
    return { fov: cameraDef.fov ?? 32, position: [...last.position], lookAt: [...last.lookAt] };
  }
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i], b = kfs[i + 1];
    if (localTime >= a.t && localTime <= b.t) {
      const u = smootherstep((localTime - a.t) / Math.max(1e-6, b.t - a.t));
      return {
        fov: cameraDef.fov ?? 32,
        position: lerpArray(a.position, b.position, u),
        lookAt: lerpArray(a.lookAt, b.lookAt, u),
      };
    }
  }
  return { fov: cameraDef.fov ?? 32, position: [...last.position], lookAt: [...last.lookAt] };
}

/**
 * Pure, deterministic evaluator for a single 1-indexed frame of naoki-crown-pilot.json.
 * Zero shot-number branching: all choreography, gaze, dialog, personality overlays,
 * secondary momentum, atmosphere/DOF, and camera derive strictly from cut & registry data.
 */
export function evaluatePilotFrame(sceneData, frameNumber, { mode = "acting", personalities = null } = {}) {
  const fps = sceneData.fps || 30;
  const clampedFrame = Math.max(1, Math.min(sceneData.frameCount, Math.round(frameNumber)));
  const time = (clampedFrame - 1) / fps;
  const cuts = sceneData.cuts ?? [];
  const cut = cuts.find((c, idx) => time >= c.start && (time < c.end || idx === cuts.length - 1)) ?? cuts[cuts.length - 1];
  const cutDur = Math.max(1e-6, cut.end - cut.start);
  const localTime = clamp(time - cut.start, 0, cutDur);

  const camera = sampleCamera(cut.camera, localTime, mode);
  const atmRaw = cut.atmosphere ?? null;
  const atmosphere = mode === "blocking" || !atmRaw
    ? { focusDim: 0, fogNear: 40, fogFar: 60, vignette: 0 }
    : {
        focusDim: clamp(atmRaw.focusDim ?? 0, 0, 0.8) * smootherstep(localTime / Math.min(0.65, cutDur)),
        fogNear: atmRaw.fogNear ?? 3.0,
        fogFar: atmRaw.fogFar ?? 9.0,
        vignette: clamp(atmRaw.vignette ?? 0, 0, 0.7) * smootherstep(localTime / Math.min(0.65, cutDur)),
      };
  const actors = {};
  let activeCaption = "";
  let activeSpeaker = null;

  for (const [actorId, def] of Object.entries(cut.actors ?? {})) {
    const personality = personalities?.[actorId] ?? null;
    const eyeLeadSec = mode === "acting" && personality ? getEyeLeadSec(personality, fps) : 0;
    const pos = sampleKeyframes(def.pos, localTime, [0, 0, 0]);
    const yaw = sampleKeyframes(def.yaw, localTime, 0);
    const rotations = sampleRotationEulers(def.rotations, localTime);
    const gazeTime = clamp(localTime + eyeLeadSec, 0, cutDur);
    const gaze = sampleGaze(def.gaze, gazeTime);
    let controls = mode === "blocking" ? {} : sampleControlMap(def.controls, localTime);
    let secondary = mode === "blocking" ? null : sampleSecondary(def.secondary, localTime);
    let breath = 0;

    if (mode === "acting" && personality) {
      const overlay = applyPersonalityOverlay(personality, time, { controls, secondary });
      controls = overlay.controls;
      secondary = overlay.secondary;
      breath = overlay.breath ?? 0;

      // Subtle deterministic breathing & walking-momentum secondary motion (hoodie/head follow-through)
      const dt = 1 / fps;
      const posPrev = sampleKeyframes(def.pos, Math.max(0, localTime - dt), pos);
      const speedXZ = Math.hypot(pos[0] - posPrev[0], pos[2] - posPrev[2]) / dt;
      const lean = clamp(speedXZ * 0.045, 0, 0.12);
      const spine = rotations.Spine ? [...rotations.Spine] : [0, 0, 0];
      spine[0] += breath + lean;
      rotations.Spine = spine;
      if (lean > 0.005) {
        const head = rotations.Head ? [...rotations.Head] : [0, 0, 0];
        head[0] -= lean * 0.45;
        rotations.Head = head;
      }
    }
    const dlg = sampleDialog(cut.dialog, actorId, localTime);
    if (dlg.activeText) {
      activeCaption = mode === "blocking" ? "" : dlg.activeText;
      activeSpeaker = actorId;
    }

    let blendWeight = 0;
    if (def.blendClip && Array.isArray(def.blendWindow) && def.blendWindow.length === 2) {
      const [b0, b1] = def.blendWindow;
      if (localTime >= b0) blendWeight = smootherstep((localTime - b0) / Math.max(1e-6, b1 - b0));
    }

    let clipTime = localTime;
    if (Array.isArray(def.clipTimeRange) && def.clipTimeRange.length === 2) {
      const [t0, t1] = def.clipTimeRange;
      clipTime = lerp(t0, t1, localTime / cutDur);
    }

    const plantedIdx = (def.plantedWindows ?? []).findIndex(([w0, w1]) => localTime >= w0 && localTime <= w1);
    const planted = plantedIdx >= 0;
    const plantedWindowStart = planted ? def.plantedWindows[plantedIdx][0] : null;

    let handReachCrown = null;
    if (def.handReachCrown) {
      const hr = def.handReachCrown;
      let w = 0;
      if (localTime >= hr.start && localTime < hr.holdStart) {
        w = smootherstep((localTime - hr.start) / Math.max(1e-6, hr.holdStart - hr.start));
      } else if (localTime >= hr.holdStart && localTime <= hr.holdEnd) {
        w = 1;
      } else if (localTime > hr.holdEnd && localTime <= hr.releaseEnd) {
        w = 1 - smootherstep((localTime - hr.holdEnd) / Math.max(1e-6, hr.releaseEnd - hr.holdEnd));
      }
      if (w > 1e-4) {
        handReachCrown = {
          side: hr.side ?? "R",
          weight: w,
          rimOffset: hr.rimOffset ?? [0.09, 0.0, 0.03],
          shoulderAssist: hr.shoulderAssist ?? 0.38,
        };
      }
    }

    actors[actorId] = {
      pos,
      yaw,
      clip: def.clip ?? null,
      clipTime,
      blendClip: def.blendClip ?? null,
      blendTime: def.blendWindow ? Math.max(0, localTime - def.blendWindow[0]) : localTime,
      blendWeight,
      faceClip: mode === "blocking" ? null : (def.faceClip ?? null),
      faceTime: localTime,
      gaze,
      dialog: mode === "blocking" ? null : dlg.viseme,
      controls,
      rotations,
      secondary,
      planted,
      plantedIdx,
      plantedWindowStart,
      handReachCrown,
    };
  }

  return {
    frame: clampedFrame,
    time,
    cutId: cut.id,
    cutLabel: cut.label,
    localTime,
    mode,
    camera,
    atmosphere,
    actors,
    caption: activeCaption,
    speaker: activeSpeaker,
  };
}

export function getAllQaFrames(sceneData) {
  return [...new Set((sceneData.cuts ?? []).flatMap((c) => c.qaFrames ?? []))].sort((a, b) => a - b);
}
