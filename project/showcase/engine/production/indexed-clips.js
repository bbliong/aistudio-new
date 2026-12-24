import { InterpolateDiscrete, InterpolateLinear, NumberKeyframeTrack, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from "three";

export const FACE_NODE_PATTERN = /^(Brow|Ear|EarTip|Gaze|Eyelid|Lid|Eye|Pupil|Mouth|Jaw|Snout|SM_Rongga|Rongga|Alis|Blush|Lash|Mulut|Hidung|Kilau)/i;
export const ROOT_NODE_PATTERN = /^(Root|Hips|mixamorig:Hips)$/i;

/**
 * Audits a parsed clip for empty tracks, non-monotonic timestamps, non-finite values,
 * duplicate (node, path) targets, and missing node names per CONTRACT.md §3.
 */
export function auditClip(clip, nodeNames = []) {
  const issues = [];
  const seen = new Set();
  const tracks = clip?.tracks ?? [];
  if (!tracks.length) issues.push({ kind: "empty_clip", detail: "Clip contains zero tracks" });
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    const key = `${t.node}:${t.path}`;
    if (seen.has(key)) issues.push({ kind: "duplicate_track", track: i, node: t.node, path: t.path });
    seen.add(key);
    if (nodeNames.length && (t.node < 0 || t.node >= nodeNames.length || !nodeNames[t.node])) {
      issues.push({ kind: "missing_target", track: i, node: t.node, path: t.path });
    }
    const times = t.source?.times;
    const values = t.source?.values;
    if (!times?.length || !values?.length) {
      issues.push({ kind: "empty_track", track: i, node: t.node, path: t.path });
      continue;
    }
    for (let k = 0; k < times.length; k++) {
      if (!Number.isFinite(times[k])) {
        issues.push({ kind: "non_finite_time", track: i, index: k });
        break;
      }
      if (k > 0 && times[k] < times[k - 1]) {
        issues.push({ kind: "non_monotonic_time", track: i, index: k, prev: times[k - 1], curr: times[k] });
        break;
      }
    }
    for (let k = 0; k < values.length; k++) {
      if (!Number.isFinite(values[k])) {
        issues.push({ kind: "non_finite_value", track: i, index: k });
        break;
      }
    }
  }
  return {
    ok: issues.length === 0,
    name: clip?.name ?? "",
    trackCount: tracks.length,
    duration: clip?.duration ?? 0,
    issues,
  };
}

export function filterClipTracks(clip, nodeNames, mask = "all") {
  if (!mask || mask === "all") return { ...clip, mask: "all", discarded: [] };
  const tracks = [];
  const discarded = [];
  for (const track of clip.tracks) {
    const name = nodeNames[track.node] ?? "";
    const isFace = track.path === "weights" || FACE_NODE_PATTERN.test(name);
    const keep = mask === "face" ? isFace : mask === "body" ? !isFace : true;
    if (keep) tracks.push(track);
    else discarded.push({ node: track.node, name, path: track.path, reason: `filtered_by_${mask}_mask` });
  }
  return { ...clip, mask, tracks, discarded };
}

function makeInPlaceTrack(track) {
  const src = track.source;
  const values = new Float32Array(src.values);
  if (values.length >= 3) {
    const x0 = values[0], z0 = values[2];
    for (let i = 0; i < values.length; i += 3) {
      values[i] = x0;
      values[i + 2] = z0;
    }
  }
  const copy = new VectorKeyframeTrack(src.name, new Float32Array(src.times), values, src.getInterpolation());
  return { ...track, source: copy };
}

function computeRestWorldQuats(doc) {
  const nodes = doc?.nodes ?? [];
  const parent = new Array(nodes.length).fill(-1);
  for (let i = 0; i < nodes.length; i++) {
    for (const c of nodes[i].children ?? []) parent[c] = i;
  }
  const localQ = nodes.map(n => new Quaternion(...(n.rotation ?? [0, 0, 0, 1])).normalize());
  const localT = nodes.map(n => n.translation ?? [0, 0, 0]);
  const worldQ = new Array(nodes.length);
  function getW(i) {
    if (worldQ[i]) return worldQ[i];
    worldQ[i] = parent[i] >= 0 ? getW(parent[i]).clone().multiply(localQ[i]).normalize() : localQ[i].clone();
    return worldQ[i];
  }
  for (let i = 0; i < nodes.length; i++) getW(i);
  return { parent, localQ, localT, worldQ };
}

function remapTranslationTrackRestOffset(track, srcRest, srcNode, tgtRest, tgtNode) {
  const sT = srcRest.localT[srcNode];
  const tT = tgtRest.localT[tgtNode];
  const dx = tT[0] - sT[0], dy = tT[1] - sT[1], dz = tT[2] - sT[2];
  if (dx * dx + dy * dy + dz * dz < 1e-10) return track;
  const src = track.source;
  const vals = new Float32Array(src.values.length);
  for (let i = 0; i < vals.length; i += 3) {
    vals[i] = src.values[i] + dx;
    vals[i + 1] = src.values[i + 1] + dy;
    vals[i + 2] = src.values[i + 2] + dz;
  }
  const copy = new VectorKeyframeTrack(src.name, new Float32Array(src.times), vals, src.getInterpolation());
  return { ...track, source: copy };
}

function remapFingerLocalDelta(track, srcRest, srcNode, tgtRest, tgtNode) {
  const sL = srcRest.localQ[srcNode];
  const tL = tgtRest.localQ[tgtNode];
  // q_tgt = tL * inv(sL) * q_src -> preserves exact local curl/spread delta around finger's own palm plane!
  const sLInv = sL.clone().invert();
  if (Math.abs(tL.dot(sL)) > 0.99999) return track;
  const src = track.source;
  const vals = new Float32Array(src.values.length);
  const q = new Quaternion();
  for (let i = 0; i < vals.length; i += 4) {
    q.set(src.values[i], src.values[i + 1], src.values[i + 2], src.values[i + 3]).normalize();
    q.premultiply(sLInv).premultiply(tL).normalize();
    if (i > 0 && (vals[i - 4] * q.x + vals[i - 3] * q.y + vals[i - 2] * q.z + vals[i - 1] * q.w) < 0) {
      q.set(-q.x, -q.y, -q.z, -q.w);
    }
    vals[i] = q.x; vals[i + 1] = q.y; vals[i + 2] = q.z; vals[i + 3] = q.w;
  }
  const copy = new QuaternionKeyframeTrack(src.name, new Float32Array(src.times), vals, src.getInterpolation());
  return { ...track, source: copy };
}

function remapRotationTrackRestBasis(track, srcRest, srcNode, tgtRest, tgtNode) {
  const sp = srcRest.parent[srcNode];
  const tp = tgtRest.parent[tgtNode];
  const sPW = sp >= 0 ? srcRest.worldQ[sp] : new Quaternion();
  const tPW = tp >= 0 ? tgtRest.worldQ[tp] : new Quaternion();
  const sW = srcRest.worldQ[srcNode];
  const tW = tgtRest.worldQ[tgtNode];
  // L = inv(tPW) * sPW, R = inv(sW) * tW -> q_tgt = L * q_src * R
  const L = tPW.clone().invert().multiply(sPW).normalize();
  const R = sW.clone().invert().multiply(tW).normalize();
  if (Math.abs(L.w) > 0.99999 && Math.abs(R.w) > 0.99999) return track;
  const src = track.source;
  const vals = new Float32Array(src.values.length);
  const q = new Quaternion();
  for (let i = 0; i < vals.length; i += 4) {
    q.set(src.values[i], src.values[i + 1], src.values[i + 2], src.values[i + 3]).normalize();
    q.premultiply(L).multiply(R).normalize();
    if (i > 0 && (vals[i - 4] * q.x + vals[i - 3] * q.y + vals[i - 2] * q.z + vals[i - 1] * q.w) < 0) {
      q.set(-q.x, -q.y, -q.z, -q.w);
    }
    vals[i] = q.x; vals[i + 1] = q.y; vals[i + 2] = q.z; vals[i + 3] = q.w;
  }
  const copy = new QuaternionKeyframeTrack(src.name, new Float32Array(src.times), vals, src.getInterpolation());
  return { ...track, source: copy };
}

export function retargetClip(clip, sourceNodeNames, targets, {
  mask = "all",
  adaptArms = false,
  rootMode = "clip_root",
  morphTargets = null,
  sourceDoc = null,
  targetDoc = null,
} = {}) {
  const filtered = filterClipTracks(clip, sourceNodeNames, mask);
  const discarded = [...(filtered.discarded ?? [])];
  const tracks = [];
  const srcRest = sourceDoc && targetDoc ? computeRestWorldQuats(sourceDoc) : null;
  const tgtRest = sourceDoc && targetDoc ? computeRestWorldQuats(targetDoc) : null;
  for (const track of filtered.tracks) {
    const name = sourceNodeNames[track.node] ?? "";
    if (track.path === "weights") {
      const mRefs = morphTargets?.get(name);
      if (mRefs?.length) {
        for (const ref of mRefs) tracks.push({ ...track, node: ref.node });
      } else {
        discarded.push({ node: track.node, name, path: track.path, reason: "unmapped_morph_node" });
      }
      continue;
    }
    const refs = targets.get(name);
    if (!refs?.length) {
      discarded.push({ node: track.node, name, path: track.path, reason: "unmapped_joint" });
      continue;
    }
    const prepared = rootMode === "in_place" && track.path === "translation" && ROOT_NODE_PATTERN.test(name)
      ? makeInPlaceTrack(track)
      : track;
    for (const ref of refs) {
      if (srcRest && tgtRest && /^Finger/i.test(name) && (prepared.path === "translation" || prepared.path === "scale")) {
        continue;
      }
      const aligned = srcRest && tgtRest && prepared.path === "rotation"
        ? (/^Finger/i.test(name)
            ? remapFingerLocalDelta(prepared, srcRest, track.node, tgtRest, ref.node)
            : remapRotationTrackRestBasis(prepared, srcRest, track.node, tgtRest, ref.node))
        : (srcRest && tgtRest && prepared.path === "translation" && !ROOT_NODE_PATTERN.test(name)
            ? remapTranslationTrackRestOffset(prepared, srcRest, track.node, tgtRest, ref.node)
            : prepared);
      tracks.push({ ...aligned, node: ref.node });
    }
  }
  return { ...filtered, adaptArms, rootMode, tracks, discarded };
}

// Resolve by glTF index. Names can repeat for each transition rig.
export async function indexedClips(parser, select = () => true) {
  const accessors = new Map();
  function read(index) {
    if (!accessors.has(index)) accessors.set(index, parser.getDependency("accessor", index));
    return accessors.get(index);
  }
  return Promise.all((parser.json.animations ?? []).filter(select).map(async (clip, index) => {
    const tracks = await Promise.all(clip.channels.map(async ({ sampler, target }) => {
      const { node, path } = target;
      const { input, output, interpolation = "LINEAR" } = clip.samplers[sampler];
      if (!["LINEAR", "STEP"].includes(interpolation)) throw new Error("Unsupported pilot interpolation: " + interpolation);
      const [time, value] = await Promise.all([read(input), read(output)]);
      const Track = path === "rotation" ? QuaternionKeyframeTrack : path === "weights" ? NumberKeyframeTrack : VectorKeyframeTrack;
      const source = new Track(node + "." + path, time.array, value.array,
        interpolation === "STEP" ? InterpolateDiscrete : InterpolateLinear);
      return { node, path, source, last: time.count ? time.array[time.count - 1] : 0 };
    }));
    const duration = tracks.length ? Math.max(...tracks.map(t => t.last)) : 0;
    return { index, name: clip.name, duration, tracks };
  }));
}

export function bindClip(clip, nodes, meshes) {
  const samples = clip.tracks.map(({ node, path, source }) => {
    const sample = source.createInterpolant();
    const object = nodes.get(node);
    if (!object) throw new Error("Missing clip target " + node);
    if (path === "weights") {
      const outputs = meshes(node).map(o => o.morphTargetInfluences).filter(Boolean);
      if (!outputs.length || outputs.some(x => x.length !== source.getValueSize())) throw new Error("Morph width mismatch " + node);
      return time => {
        const weights = sample.evaluate(time);
        for (const output of outputs) for (let i = 0; i < weights.length; i++) output[i] = weights[i];
      };
    }
    const out = object[{ translation: "position", rotation: "quaternion", scale: "scale" }[path]];
    if (!out) throw new Error("Unsupported track " + path);
    return time => out.fromArray(sample.evaluate(time));
  });
  return t => {
    const time = Math.max(0, Math.min(clip.duration, t));
    for (const apply of samples) apply(time);
  };
}

/**
 * Evaluates a clip and blends it on top of the current node transforms/weights with alpha in [0, 1].
 * Uses quaternion SLERP for rotations and linear interpolation for translation/scale/morphs.
 */
export function bindAdditiveBlendClip(clip, nodes, meshes) {
  const tmpVec = new Vector3();
  const tmpQuat = new Quaternion();
  const samples = clip.tracks.map(({ node, path, source }) => {
    const sample = source.createInterpolant();
    const object = nodes.get(node);
    if (!object) throw new Error("Missing clip target " + node);
    if (path === "weights") {
      const outputs = meshes(node).map(o => o.morphTargetInfluences).filter(Boolean);
      if (!outputs.length || outputs.some(x => x.length !== source.getValueSize())) throw new Error("Morph width mismatch " + node);
      return (time, alpha) => {
        const weights = sample.evaluate(time);
        for (const output of outputs) {
          for (let i = 0; i < weights.length; i++) output[i] += (weights[i] - output[i]) * alpha;
        }
      };
    }
    if (path === "rotation") {
      return (time, alpha) => {
        tmpQuat.fromArray(sample.evaluate(time));
        object.quaternion.slerp(tmpQuat, alpha);
      };
    }
    const out = object[{ translation: "position", scale: "scale" }[path]];
    if (!out) throw new Error("Unsupported track " + path);
    return (time, alpha) => {
      tmpVec.fromArray(sample.evaluate(time));
      out.lerp(tmpVec, alpha);
    };
  });
  return (t, alpha) => {
    const w = Math.max(0, Math.min(1, alpha));
    if (w <= 0) return;
    const time = Math.max(0, Math.min(clip.duration, t));
    for (const apply of samples) apply(time, w);
  };
}
