/**
 * Pure DOM-free frame evaluator for Stage 8 full production episode (naoki-imajinasi-v2.json).
 * Stateless & seek-deterministic: evaluating frame N after any sequence of seeks produces
 * bit-identical camera, atmosphere, prop, and 12-cast layered actor states.
 *
 * v2.1 improvements:
 * - Fixed applyPersonalityOverlay argument order (previously wiped controls to {}).
 * - Added clipSegments with smooth crossfades + deterministic loop wrapping so walk/run/idle
 *   clips never freeze after 1 cycle.
 * - Added expressive dialog jaw/brow accents with strict bilabial M/B/P priority.
 */
import { applyPersonalityOverlay, getEyeLeadSec } from "../../showcase/engine/production/personality.js";
import { evaluateStanceTransition } from "../../showcase/engine/production/stance-transition.js";

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const smootherstep = (x) => {
  const t = clamp(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const lerp = (a, b, u) => a + (b - a) * u;
const lerpArr = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));

function sampleTrack(list, t, fallback) {
  if (!list || !list.length) return fallback;
  const getT = (item) => (Array.isArray(item) ? item[0] : item.t);
  const getV = (item) => (Array.isArray(item) ? item[1] : item.v);
  if (t <= getT(list[0])) return Array.isArray(getV(list[0])) ? [...getV(list[0])] : getV(list[0]);
  const last = list[list.length - 1];
  if (t >= getT(last)) return Array.isArray(getV(last)) ? [...getV(last)] : getV(last);
  for (let i = 0; i < list.length - 1; i++) {
    const t0 = getT(list[i]), t1 = getT(list[i + 1]);
    if (t >= t0 && t <= t1) {
      const u = smootherstep((t - t0) / Math.max(1e-6, t1 - t0));
      const v0 = getV(list[i]), v1 = getV(list[i + 1]);
      return Array.isArray(v0) ? lerpArr(v0, v1, u) : lerp(v0, v1, u);
    }
  }
  return fallback;
}

function sampleObjTrack(list, t, keysFallback = null) {
  if (!list || !list.length) return {};
  const keys = new Set(keysFallback ?? []);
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

function sampleRotations(list, t) {
  if (!list || !list.length) return {};
  const bones = new Set();
  for (const item of list) for (const k of Object.keys(item)) if (k !== "t") bones.add(k);
  const pick = (item, b) => item[b] ?? [0, 0, 0];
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
      for (const bone of bones) out[bone] = lerpArr(pick(a, bone), pick(b, bone), u);
      return out;
    }
  }
  return out;
}

function sampleDialogViseme(dialog, localT) {
  if (!dialog || localT < dialog.start || localT > dialog.end) return null;
  for (const seg of dialog.visemes ?? []) {
    if (localT >= seg.t0 && localT <= seg.t1) {
      const mid = (seg.t0 + seg.t1) * 0.5;
      const half = Math.max(0.02, (seg.t1 - seg.t0) * 0.5);
      const env = clamp(1 - Math.abs(localT - mid) / (half * 1.15), 0.25, 1);
      const w = seg.weight * env;
      if (seg.viseme === "MBP") return { MBP: w, viseme: "MBP", weight: w };
      return { viseme: seg.viseme, weight: w };
    }
  }
  return null;
}

function resolveGazeWorld(gazeSpec, localT, actorId, actorPositions, camPos, castSpec) {
  if (Array.isArray(gazeSpec)) {
    return sampleTrack(gazeSpec, localT, camPos);
  }
  if (gazeSpec === "camera") return [camPos[0], camPos[1] * 0.85, camPos[2]];
  if (gazeSpec === "floor") {
    const p = actorPositions[actorId] ?? [0, 0, 0];
    return [p[0], 0.04, p[2] + 0.45];
  }
  if (typeof gazeSpec === "string" && actorPositions[gazeSpec]) {
    const tp = actorPositions[gazeSpec];
    const th = castSpec[gazeSpec]?.stageHeight ?? 0.95;
    return [tp[0], tp[1] + th * 0.72, tp[2]];
  }
  return [camPos[0], 0.85, camPos[2]];
}

function wrapClipTime(rawTime, durationSec, loop = true) {
  if (!Number.isFinite(rawTime)) return 0;
  const t = Math.max(0, rawTime);
  if (!durationSec || durationSec <= 0.05) return t;
  if (!loop) return Math.min(durationSec, t);
  // Keep strictly inside [0, durationSec - 1e-4] for clean seamless looping
  return t % durationSec;
}

function resolveClipState(spec, localT) {
  if (!Array.isArray(spec.clipSegments) || !spec.clipSegments.length) {
    const rate = spec.clipRate ?? 1.0;
    const offset = spec.clipOffset ?? 0.0;
    const loop = spec.clipLoop !== false;
    const raw = (localT + offset) * rate;
    return {
      clip: spec.clip,
      clipTime: wrapClipTime(raw, spec.clipDuration ?? 0, loop),
      clipLoop: loop,
      blendClip: null,
      blendTime: 0,
      blendWeight: 0,
      planted: spec.planted !== false,
    };
  }

  const segs = spec.clipSegments;
  let idx = segs.length - 1;
  for (let i = 0; i < segs.length; i++) {
    if (localT >= segs[i].start && localT < segs[i].end) {
      idx = i;
      break;
    }
  }
  const seg = segs[idx];
  const segLocal = Math.max(0, localT - seg.start);
  const segRate = seg.clipRate ?? 1.0;
  const segOffset = seg.clipOffset ?? 0.0;
  const segLoop = seg.loop !== false;
  const clipTime = wrapClipTime((segLocal + segOffset) * segRate, seg.clipDuration ?? 0, segLoop);

  let blendClip = null;
  let blendTime = 0;
  let blendWeight = 0;
  const xf = seg.crossfadeSec ?? 0.22;
  if (idx > 0 && xf > 0 && localT - seg.start < xf) {
    const prev = segs[idx - 1];
    const u = smootherstep((localT - seg.start) / xf);
    blendClip = prev.clip;
    const prevLocal = Math.max(0, localT - prev.start);
    blendTime = wrapClipTime((prevLocal + (prev.clipOffset ?? 0)) * (prev.clipRate ?? 1.0), prev.clipDuration ?? 0, prev.loop !== false);
    blendWeight = 1 - u;
  }

  return {
    clip: seg.clip,
    clipTime,
    clipLoop: segLoop,
    blendClip,
    blendTime,
    blendWeight,
    planted: seg.planted !== undefined ? seg.planted : (spec.planted !== false),
  };
}

export function evaluateEpisodeV2Frame(scene, frameNumber, { mode = "acting", personalities = {} } = {}) {
  const frame = clamp(Math.round(frameNumber), 1, scene.frameCount);
  const time = Number(((frame - 1) / scene.fps).toFixed(4));

  let cut = scene.cuts[scene.cuts.length - 1];
  for (const c of scene.cuts) {
    if (time >= c.start && time < c.end) {
      cut = c;
      break;
    }
  }
  const localT = clamp(time - cut.start, 0, cut.durationSec);

  const camPos = sampleTrack(cut.camera.pos, localT, [0, 1.3, 3.6]);
  const camLook = sampleTrack(cut.camera.lookAt, localT, [0, 0.75, 0]);
  const camFov = typeof cut.camera.fov === "number" ? cut.camera.fov : sampleTrack(cut.camera.fov, localT, 32);

  const atmosphere = cut.atmosphere
    ? {
        focusDim: sampleTrack(cut.atmosphere.focusDim, localT, 0),
        fogNear: sampleTrack(cut.atmosphere.fogNear, localT, 40),
        fogFar: sampleTrack(cut.atmosphere.fogFar, localT, 60),
        vignette: sampleTrack(cut.atmosphere.vignette, localT, 0),
      }
    : { focusDim: 0, fogNear: 40, fogFar: 60, vignette: 0 };

  // Pre-compute actor world positions for world-target gaze resolution
  const actorPositions = {};
  for (const [id, spec] of Object.entries(cut.actors)) {
    actorPositions[id] = sampleTrack(spec.pos, localT, [0, 0, 0]);
  }

  const actors = {};
  for (const [id, spec] of Object.entries(cut.actors)) {
    const pers = personalities[id] ?? null;
    const family = scene.cast[id]?.family ?? "halo_cat";
    const delay = pers?.timing?.reactionDelaySec ?? pers?.reactionDelaySec ?? 0;
    // Personality-staggered reaction time (keeps choreography responsive while breaking robotic unison)
    const reactT = Math.max(0, localT - Math.min(0.24, delay * 0.30));
    const eyeLead = getEyeLeadSec(pers);

    const pos = [...actorPositions[id]];
    const yaw = sampleTrack(spec.yaw, localT, 0);
    const clipState = resolveClipState(spec, localT);

    // Quadruped stance transition (e.g., Popo S18-S19 chase!)
    let rotations = sampleRotations(spec.rotations, reactT);
    let quadrupedAlpha = 0;
    let blendClip = clipState.blendClip;
    let blendTime = clipState.blendTime;
    let blendWeight = clipState.blendWeight;
    if (spec.quadruped) {
      quadrupedAlpha = clamp(sampleTrack(spec.quadruped, localT, 0), 0, 1);
      if (quadrupedAlpha > 0.001) {
        const st = evaluateStanceTransition({
          fromStance: "bipedal",
          toStance: "quadruped",
          progress: quadrupedAlpha,
          bipedalClip: "AN_Popo_run_chase",
          quadrupedClip: clipState.clip,
          bipedalTime: clipState.clipTime,
          quadrupedTime: clipState.clipTime,
        });
        pos[1] += st.hipDipMeters;
        const headPrev = rotations.Head ?? [0, 0, 0];
        rotations.Head = [headPrev[0] + st.headCounterPitch, headPrev[1], headPrev[2]];
        if (st.quadWeight < 0.99) {
          blendClip = "AN_Popo_run_chase";
          blendTime = clipState.clipTime;
          blendWeight = 1 - st.quadWeight;
        }
      }
    }

    // Eye-lead world gaze: eyes shift `eyeLead` seconds BEFORE head/body!
    const gazeT = Math.min(cut.durationSec, localT + eyeLead);
    const gazeWorld = resolveGazeWorld(spec.gazeTarget, gazeT, id, actorPositions, camPos, scene.cast);

    // Facial controls & secondary motion (disabled in silent blocking mode for silhouette QA!)
    let controls = mode === "blocking" ? {} : sampleObjTrack(spec.controls, reactT);
    let secondary = mode === "blocking"
      ? { earL: 0, earR: 0, tailYaw: 0, tailPitch: 0 }
      : sampleObjTrack(spec.secondary, reactT, ["earL", "earR", "tailYaw", "tailPitch"]);

    // Synchronized lip-sync for active speaker (or group shout "all") with jaw/brow accents + MBP priority
    const isSpeaking = mode !== "blocking" && (cut.speaker === id || (cut.speaker === "all" && id !== "bobol" && id !== "ido"));
    const dialog = isSpeaking ? sampleDialogViseme(cut.dialog, localT) : null;
    if (dialog) {
      if (dialog.MBP > 0.2) {
        const keep = clamp(1 - dialog.MBP, 0, 1);
        for (const k of ["mouth.laugh", "mouth.open", "mouth.grin", "face.Grin", "mouth.stretch", "mouth.tongueOut", "face.Jaw.Mid"]) {
          if (k in controls) controls[k] = Number((controls[k] * keep).toFixed(3));
        }
      } else {
        // Bluey-style lively jaw + subtle brow accent on stressed open vowels
        const w = clamp(dialog.weight ?? 0.7, 0, 1);
        const isWideVowel = dialog.viseme === "A" || dialog.viseme === "O" || dialog.viseme === "E";
        if (family === "halo_cat") {
          if (isWideVowel) {
            controls["face.Jaw.Mid"] = Math.max(controls["face.Jaw.Mid"] ?? 0, Number((w * 0.52).toFixed(3)));
            controls["mouth.open"] = Math.max(controls["mouth.open"] ?? 0, Number((w * 0.36).toFixed(3)));
          }
          // Subtle expressive brow lift on vocal peaks (without overwriting sad inner-brow acting)
          if ((controls["mouth.frown"] ?? 0) < 0.4) {
            controls["face.BrowOuterUp.L"] = clamp((controls["face.BrowOuterUp.L"] ?? 0) + w * 0.14);
            controls["face.BrowOuterUp.R"] = clamp((controls["face.BrowOuterUp.R"] ?? 0) + w * 0.14);
          }
        } else if (family === "naoki_human") {
          if (isWideVowel) {
            controls["mouth.open"] = Math.max(controls["mouth.open"] ?? 0, Number((w * 0.42).toFixed(3)));
          }
          if ((controls["face.BrowSad.L"] ?? 0) < 0.4) {
            controls["face.BrowLift.L"] = clamp((controls["face.BrowLift.L"] ?? 0) + w * 0.14);
            controls["face.BrowLift.R"] = clamp((controls["face.BrowLift.R"] ?? 0) + w * 0.14);
          }
        }
      }
    }

    // Personality overlay (natural deterministic blinks, subtle ear/tail life, gentle breathing)
    // NOTE: applyPersonalityOverlay signature is (personality, timeSec, { controls, secondary })!
    if (mode !== "blocking" && pers) {
      const suppressBlink = (controls["face.blink.L"] ?? 0) > 0.5 || id === "bobol";
      const prevBlinkL = controls["face.blink.L"] ?? 0;
      const prevBlinkR = controls["face.blink.R"] ?? 0;
      const overlaid = applyPersonalityOverlay(pers, time, { controls, secondary });
      if (overlaid.controls) {
        controls = overlaid.controls;
        if (suppressBlink) {
          if (prevBlinkL > 0) controls["face.blink.L"] = prevBlinkL;
          else delete controls["face.blink.L"];
          if (prevBlinkR > 0) controls["face.blink.R"] = prevBlinkR;
          else delete controls["face.blink.R"];
        }
      }
      if (overlaid.secondary) {
        secondary = overlaid.secondary;
      }
    }

    // Clean out tiny zero weights for compact deterministic state
    const cleanControls = {};
    for (const [k, v] of Object.entries(controls)) {
      if (Number.isFinite(v) && v > 1e-4) cleanControls[k] = Number(clamp(v, 0, 1).toFixed(4));
    }

    // Optional 2-link analytical Arm-IK reach window for S27 crown handoff
    let handReachCrown = null;
    if (spec.handReachCrown && localT >= spec.handReachCrown.start && localT <= spec.handReachCrown.end) {
      const hr = spec.handReachCrown;
      const mid = (hr.start + hr.end) * 0.5;
      const half = Math.max(0.05, (hr.end - hr.start) * 0.5);
      const weight = smootherstep(1 - Math.abs(localT - mid) / half);
      handReachCrown = { side: hr.side, weight, gripOffset: hr.gripOffset ?? [0, 0, 0] };
    }

    actors[id] = {
      id,
      visible: true,
      pos,
      yaw,
      clip: clipState.clip,
      clipTime: Number(clipState.clipTime.toFixed(4)),
      clipLoop: clipState.clipLoop,
      blendClip,
      blendTime: Number(blendTime.toFixed(4)),
      blendWeight: Number(blendWeight.toFixed(4)),
      quadrupedAlpha: Number(quadrupedAlpha.toFixed(3)),
      gaze: { target: gazeWorld },
      controls: cleanControls,
      secondary,
      rotations,
      dialog,
      handReachCrown,
      planted: clipState.planted,
    };
  }

  return {
    frame,
    time,
    mode,
    cutId: cut.id,
    cutLabel: cut.label,
    localT: Number(localT.toFixed(4)),
    speaker: cut.speaker,
    caption: mode === "blocking" ? `[BLOCKING] ${cut.label}` : `${cut.speaker === "all" ? "Semua" : scene.cast[cut.speaker]?.label ?? cut.speaker}: ${cut.text}`,
    camera: { position: camPos, lookAt: camLook, fov: camFov },
    atmosphere,
    propsState: cut.propsState ?? { toyCity: 0, soupBowl: 0 },
    actors,
  };
}
