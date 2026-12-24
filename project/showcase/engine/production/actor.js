import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { gazeRotation, stabilizeV10FaceWeights, v10Controls } from "./naoki-v10.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { adaptMixamoDanceArms } from "./arm-clearance.js";
import { bindSpriteRig } from "./sprite-rig.js";
import { solveTwoLinkArmReach } from "./arm-reach.js";
import { loadCuratedClips } from "./clip-index.js";
import { bindAdditiveBlendClip, bindClip, filterClipTracks, indexedClips, retargetClip } from "./indexed-clips.js";

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

const NAOKI_VISEME_MAP = {
  A: { "mouth.open": 0.85 },
  E: { "mouth.open": 0.52, "mouth.smile": 0.35 },
  I: { "mouth.smile": 0.55, "mouth.open": 0.22 },
  O: { "mouth.O": 0.9 },
  U: { "mouth.O": 0.65 },
  FV: { "mouth.open": 0.2, "mouth.frown": 0.12 },
  L: { "mouth.open": 0.32 },
  SZ: { "mouth.smile": 0.25, "mouth.open": 0.16 },
  TD: { "mouth.open": 0.28 },
  REST: {},
};

const OPEN_MOUTH_ROLES = [
  "mouth.open", "mouth.laugh", "mouth.O", "mouth.A", "mouth.E",
  "mouth.I", "mouth.U", "mouth.L", "mouth.TD", "mouth.FV", "mouth.SZ", "face.Jaw.Mid",
];

export function jahilControls(values, nativeFace=false, surpriseWeight=0) {
  const out = { ...values };
  for (const side of ["L", "R"]) {
    const name = "face.blink." + side;
    if (!(name in out)) continue;
    const w = clamp(out[name]);
    out[name] = clamp((w - 0.45) / 0.55);
    out["face.HalfLidTop." + side] = Math.min(w / 0.45, (1 - w) / 0.55);
    out["face.BlinkBot." + side] = w;
  }
  const active = pattern => Object.entries(out).some(([k, v]) => pattern.test(k) && v > 1e-4);
  if (nativeFace) {
    // The r002 clips key the replacement eyeballs directly. Suppress those
    // tracks after sampling, retaining lids and the original textured eyes.
    out["face.EyeActive"] = 0;
    out["face.EyeWide"] = out["face.EyeWide"] ?? surpriseWeight;
    for (const role of ["PupilShrink","PupilDilate","EyeSparkle"]) out["face."+role]=0;
    if (active(/^mouth\.(?!baseSmile|smile)/)) out["face.MouthActive"] = 1;
  } else {
    if (active(/^face\.(blink|HalfLidTop|BlinkBot|Look|Lid|LowerLid|Eye|Pupil)/)) out["face.EyeActive"] = 1;
    if (active(/^(mouth\.(?!baseSmile)|face\.Smirk)/)) out["face.MouthActive"] = 1;
  }
  return out;
}

function instance(gltf, profile, clips) {
  const scene = clone(gltf.scene), nodes = new Map(), primitiveMap = new Map(), rest = [];
  const fail = msg => { throw new Error(profile.characterId + "/" + profile.revision + " " + msg); };
  function walk(src, obj, current) {
    const index = gltf.parser.associations.get(src)?.nodes;
    if (index != null) {
      if (nodes.has(index)) fail("duplicate node " + index);
      nodes.set(index, obj);
      current = index;
      primitiveMap.set(index, []);
    }
    if (obj.isMesh) {
      primitiveMap.get(current)?.push(obj);
      if (obj.isSkinnedMesh) obj.frustumCulled = false;
    }
    const pos = obj.position.clone(), rot = obj.quaternion.clone(), scale = obj.scale.clone(), show = obj.visible;
    const weights = obj.morphTargetInfluences?.slice();
    rest.push(() => {
      obj.position.copy(pos);
      obj.quaternion.copy(rot);
      obj.scale.copy(scale);
      obj.visible = show;
      if (weights) for (let i = 0; i < weights.length; i++) obj.morphTargetInfluences[i] = weights[i];
    });
    src.children.forEach((child, i) => walk(child, obj.children[i], current));
  }
  walk(gltf.scene, scene);
  if (profile.eyeMounts) {
    for (const mount of profile.eyeMounts) {
      const obj = nodes.get(mount.node);
      if (obj) {
        const centered = gazeRotation(mount, 0, 0);
        obj.quaternion.copy(centered);
        rest.push(() => obj.quaternion.copy(centered));
      }
    }
  }
  const meshes = index => primitiveMap.get(index) ?? [];
  const joints = new Map();
  for (const [role, refs] of Object.entries(profile.joints)) {
    const unique = new Set();
    for (const { node, skin, sourceName } of refs) {
      if (!nodes.has(node) || gltf.parser.json.nodes[node].name !== sourceName ||
          !gltf.parser.json.skins[skin]?.joints.includes(node)) fail("invalid joint " + role + " node " + node);
      unique.add(nodes.get(node));
    }
    joints.set(role, [...unique]);
  }
  if (profile.eyeMounts) stabilizeV10FaceWeights(scene, joints);
  const controls = new Map();
  for (const [role, bindings] of Object.entries(profile.controls)) {
    const apply = bindings.flatMap(b => {
      if (b.kind === "morph") {
        const outputs = meshes(b.node).filter(o => Object.hasOwn(o.morphTargetDictionary ?? {}, b.target));
        if (!outputs.length) fail("missing morph " + role + " / " + b.target);
        return outputs.map(o => {
          const index = o.morphTargetDictionary[b.target];
          return v => { o.morphTargetInfluences[index] = Math.max(b.range[0], Math.min(b.range[1], v * b.gain)); };
        });
      }
      if (b.kind === "joint") {
        const axis = new Vector3(...b.axis).normalize(), q = new Quaternion();
        return joints.get(b.joint).map(o => v => o.quaternion.multiply(q.setFromAxisAngle(axis,
          Math.max(b.rangeRad[0], Math.min(b.rangeRad[1], v)))));
      }
      if (b.kind === "visibility" && nodes.has(b.node)) return [v => { nodes.get(b.node).visible = v > 0.5; }];
      fail("unsupported control " + role);
    });
    controls.set(role, apply);
  }
  for (const role of profile.requiredControls ?? []) if (!controls.get(role)?.length) fail("missing required " + role);

  const samplers = new Map();
  const blendSamplers = new Map();
  const faceSamplers = new Map();
  const gazeRest = (joints.get("Gaze") ?? []).map(o => o.position.clone());
  const nodeNames = gltf.parser.json.nodes.map(n => n.name ?? "");
  const multi = profile.family === "mixamo_multi";
  const nativeFace = profile.controls["face.LookLeft"]?.[0]?.target==="GazeLeft";
  const stages = multi ? profile.skins.map(s => nodes.get(s.stageNode)) : [];
  const overlay = multi ? meshes(profile.controls["face.EyeActive"]?.[0].node) : [];
  if (stages.some(x => !x)) fail("missing transition rig");

  let lastInspection = null;

  function activeSkinIndex() {
    if (!multi) return 0;
    const idx = stages.findIndex(s => s.visible);
    return idx >= 0 ? idx : 0;
  }

  function applyControl(role, value) {
    if (!controls.has(role) || !Number.isFinite(value)) fail("unknown or invalid control " + role);
    for (const apply of controls.get(role)) apply(value);
  }

  function resolveGaze(gaze, mergedControls, warnings) {
    let cx = 0, cy = 0, targetWorld = null;
    if (Array.isArray(gaze)) {
      [cx, cy] = gaze;
    } else if (gaze && Array.isArray(gaze.target) && gaze.target.length === 3) {
      targetWorld = gaze.target;
      scene.updateMatrixWorld(true);
      const headList = joints.get("Head");
      const head = headList?.[activeSkinIndex()] ?? headList?.[0];
      if (head) {
        const invHead = head.matrixWorld.clone().invert();
        const local = new Vector3(...gaze.target).applyMatrix4(invHead);
        const yaw = Math.atan2(local.x, Math.max(0.05, local.z));
        const pitch = Math.atan2(local.y - 0.15, Math.hypot(local.x, Math.max(0.05, local.z)));
        const maxYaw = gaze.maxYawRad ?? 0.55;
        const maxPitch = gaze.maxPitchRad ?? 0.38;
        const headW = clamp(gaze.headWeight ?? 0.35, 0, 0.75);
        const chestW = clamp(gaze.chestWeight ?? 0.12, 0, 0.35);
        const chestYaw = clamp(yaw, -maxYaw, maxYaw) * chestW;
        const headYaw = clamp(yaw, -maxYaw, maxYaw) * headW;
        const headPitch = clamp(-pitch, -maxPitch, maxPitch) * headW;
        if (Math.abs(chestYaw) > 1e-4 && (joints.has("Chest") || joints.has("Spine2"))) {
          const qC = new Quaternion().setFromEuler(new Euler(0, chestYaw, 0, "YXZ"));
          for (const obj of (joints.get("Chest") ?? joints.get("Spine2"))) obj.quaternion.multiply(qC);
        }
        if (Math.abs(headYaw) > 1e-4 || Math.abs(headPitch) > 1e-4) {
          const qH = new Quaternion().setFromEuler(new Euler(headPitch, headYaw, 0, "YXZ"));
          for (const obj of headList) obj.quaternion.multiply(qH);
        }
        const remYaw = yaw - chestYaw - headYaw;
        const remPitch = pitch + headPitch;
        cx = clamp(remYaw / maxYaw, -1, 1);
        cy = clamp(remPitch / maxPitch, -1, 1);
      } else {
        warnings.push("gaze_missing_head_joint");
      }
    } else if (gaze && typeof gaze === "object") {
      cx = gaze.x ?? 0;
      cy = gaze.y ?? 0;
    }
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) fail("invalid gaze");
    cx = clamp(cx, -1, 1);
    cy = clamp(cy, -1, 1);

    if (profile.eyeMounts) {
      for (const mount of profile.eyeMounts) nodes.get(mount.node).quaternion.copy(gazeRotation(mount,cx,cy));
    } else if (controls.has("face.LookLeft") || controls.has("face.LookRight")) {
      // Character-local +X is character-left -> LookLeft; -X is character-right -> LookRight
      if (controls.has("face.LookLeft")) mergedControls["face.LookLeft"] = Math.max(mergedControls["face.LookLeft"] ?? 0, clamp(cx));
      if (controls.has("face.LookRight")) mergedControls["face.LookRight"] = Math.max(mergedControls["face.LookRight"] ?? 0, clamp(-cx));
      if (controls.has("face.LookUp")) mergedControls["face.LookUp"] = Math.max(mergedControls["face.LookUp"] ?? 0, clamp(cy));
      if (controls.has("face.LookDown")) mergedControls["face.LookDown"] = Math.max(mergedControls["face.LookDown"] ?? 0, clamp(-cy));
    } else if (joints.has("Gaze")) {
      // Calibrated against halo_face_anims.glb Gaze excursion (±0.0126 X, -0.0063..+0.0081 Y)
      joints.get("Gaze").forEach((obj, i) => {
        obj.position.x = gazeRest[i].x + cx * 0.014;
        obj.position.y = gazeRest[i].y + cy * 0.009;
      });
    }
    return { x: cx, y: cy, target: targetWorld };
  }

  function mergeDialogControls(dialog, mergedControls, warnings) {
    const raw = dialog?.viseme ? { [dialog.viseme]: dialog.weight ?? 1 } : dialog;
    if (!raw || typeof raw !== "object") return;
    let mbp = 0;
    for (const [key, val] of Object.entries(raw)) {
      if (!Number.isFinite(val)) fail("invalid dialog weight " + key);
      const w = clamp(val);
      const clean = key.replace(/^mouth\./, "");
      if (clean === "MBP") {
        mbp = Math.max(mbp, w);
        continue;
      }
      const directRole = key.startsWith("mouth.") ? key : "mouth." + clean;
      if (controls.has(directRole)) {
        mergedControls[directRole] = Math.max(mergedControls[directRole] ?? 0, w);
      } else if ((multi || profile.eyeMounts) && Object.hasOwn(NAOKI_VISEME_MAP, clean)) {
        for (const [mappedRole, scale] of Object.entries(NAOKI_VISEME_MAP[clean])) {
          if (controls.has(mappedRole)) {
            mergedControls[mappedRole] = Math.max(mergedControls[mappedRole] ?? 0, clamp(w * scale));
          }
        }
      } else if (clean !== "REST") {
        warnings.push("unmapped_viseme_" + clean);
      }
    }
    // CONTRACT.md §3 step 4: Prioritize bilabial closure on M/B/P even while emotion is active.
    if (mbp > 0) {
      const keepOpen = 1 - mbp;
      for (const role of OPEN_MOUTH_ROLES) {
        if (role in mergedControls) mergedControls[role] *= keepOpen;
        else if (controls.has(role)) mergedControls[role] = 0;
      }
      if (controls.has("mouth.MBP")) {
        mergedControls["mouth.MBP"] = Math.max(mergedControls["mouth.MBP"] ?? 0, mbp);
      } else if (multi && controls.has("mouth.smile")) {
        mergedControls["mouth.smile"] = Math.max(mergedControls["mouth.smile"] ?? 0, mbp * 0.18);
      }
    }
  }

  function applySecondary(secondary) {
    if (!secondary || typeof secondary !== "object") return;
    if (Number.isFinite(secondary.earL) && joints.has("Ear.L")) {
      const q = new Quaternion().setFromEuler(new Euler(0, 0, clamp(secondary.earL, -0.7, 0.7)));
      for (const obj of joints.get("Ear.L")) obj.quaternion.multiply(q);
    }
    if (Number.isFinite(secondary.earR) && joints.has("Ear.R")) {
      const q = new Quaternion().setFromEuler(new Euler(0, 0, clamp(secondary.earR, -0.7, 0.7)));
      for (const obj of joints.get("Ear.R")) obj.quaternion.multiply(q);
    }
    const tailYaw = Number.isFinite(secondary.tailYaw) ? clamp(secondary.tailYaw, -0.8, 0.8) : 0;
    const tailPitch = Number.isFinite(secondary.tailPitch) ? clamp(secondary.tailPitch, -0.6, 0.6) : 0;
    if (Math.abs(tailYaw) > 1e-4 || Math.abs(tailPitch) > 1e-4) {
      const q = new Quaternion().setFromEuler(new Euler(tailPitch, tailYaw, 0));
      for (const role of ["Tail.01", "Tail.02", "Tail.03", "Tail.04"]) {
        if (!joints.has(role)) continue;
        for (const obj of joints.get(role)) obj.quaternion.multiply(q);
      }
    }
  }

  const sprite = bindSpriteRig(profile, joints, meshes);
  function sample({
    spriteSquash,
    hipsOffset,
    clip = null,
    time = 0,
    blendClip = null,
    blendTime = null,
    blendWeight = 0,
    faceClip = null,
    faceTime = null,
    gaze = null,
    dialog = null,
    secondary = null,
    armReach = null,
    controls: values = {},
    rotations = {},
  } = {}) {
    if (!Number.isFinite(time)) fail("invalid sample time");
    const warnings = [];
    for (const reset of rest) reset();

    // Step 1: Base body clip + optional phase crossfade
    if (clip != null) {
      if (!Number.isInteger(clip) || !clips[clip]) fail("missing clip " + clip);
      if (!samplers.has(clip)) samplers.set(clip, bindClip(clips[clip], nodes, meshes));
      samplers.get(clip)(time);
    }
    if (blendClip != null && blendWeight > 0) {
      if (!Number.isInteger(blendClip) || !clips[blendClip]) fail("missing blend clip " + blendClip);
      const bt = blendTime ?? time;
      if (!Number.isFinite(bt)) fail("invalid blend time");
      if (!blendSamplers.has(blendClip)) blendSamplers.set(blendClip, bindAdditiveBlendClip(clips[blendClip], nodes, meshes));
      blendSamplers.get(blendClip)(bt, blendWeight);
    }

    // Step 2: Face-masked layer (never overwrites legs/hips/arms)
    if (faceClip != null) {
      if (!Number.isInteger(faceClip) || !clips[faceClip]) fail("missing face clip " + faceClip);
      const ft = faceTime ?? time;
      if (!Number.isFinite(ft)) fail("invalid face time");
      if (!faceSamplers.has(faceClip)) {
        const masked = clips[faceClip].mask === "face" ? clips[faceClip] : filterClipTracks(clips[faceClip], nodeNames, "face");
        faceSamplers.set(faceClip, bindClip(masked, nodes, meshes));
      }
      faceSamplers.get(faceClip)(ft);
    }

    // Multi-skin stage selection (preserve full volume at transition midpoint)
    if (multi) {
      const scales = stages.map(o => Math.abs(o.scale.x));
      const current = scales.indexOf(Math.max(...scales));
      stages.forEach((obj, i) => {
        obj.visible = i === current;
        if (obj.visible) obj.scale.setScalar(1);
      });
    }
    if (clip != null && clips[clip].adaptArms) {
      scene.updateMatrixWorld(true);
      adaptMixamoDanceArms(joints, profile.skins.length);
    }

    // Step 3: Explicit joint rotations & optional 2-link arm reach (non-cyclic)
    if (hipsOffset) {
      if (hipsOffset.length !== 3 || !hipsOffset.every(Number.isFinite)) fail("invalid hips offset");
      for (const hips of joints.get("Hips")) hips.position.add(new Vector3(...hipsOffset));
    }
    for (const [role, q] of Object.entries(rotations)) {
      if (!joints.has(role) || !q?.isQuaternion) fail("unknown joint or invalid rotation " + role);
      for (const obj of joints.get(role)) obj.quaternion.multiply(q);
    }
    if (armReach != null) {
      scene.updateMatrixWorld(true);
      const list = Array.isArray(armReach) ? armReach : [armReach];
      const skinIdx = activeSkinIndex();
      for (const req of list) {
        if (!req || !req.side || !req.target) continue;
        solveTwoLinkArmReach(joints, skinIdx, req.side, req.target, {
          weight: req.weight ?? 1,
          poleWorld: req.poleWorld ?? null,
          shoulderAssist: req.shoulderAssist ?? 0.25,
        });
      }
    }

    // Step 4: Gaze (eye-first + subtle head/chest split), emotion controls, and M/B/P-priority dialog
    const mergedControls = { ...values };
    const gazeState = gaze != null ? resolveGaze(gaze, mergedControls, warnings) : null;
    if (dialog != null) mergeDialogControls(dialog, mergedControls, warnings);
    const surpriseWeight = nativeFace && clips[clip]?.name==="Naoki_Surprised"
      ? Math.max(0,...overlay.map(m=>m.morphTargetInfluences[m.morphTargetDictionary.EyeActive])) : 0;
    const finalControls = multi ? jahilControls(mergedControls,nativeFace,surpriseWeight)
      : profile.eyeMounts ? v10Controls(mergedControls) : mergedControls;
    for (const [role, value] of Object.entries(finalControls)) {
      applyControl(role, value);
    }

    if (sprite) {
      sprite(finalControls, spriteSquash);
      for (const target of Object.keys(profile.spriteRig.targets)) applyControl(target, finalControls[target]);
    }

    // Step 5: Secondary follow-through (ears & tail)
    if (secondary != null) applySecondary(secondary);

    if (overlay.length) {
      const active = overlay.some(mesh => mesh.morphTargetInfluences?.some(w => Math.abs(w) > 1e-4));
      for (const mesh of overlay) mesh.visible = active;
    }
    scene.updateMatrixWorld(true);

    lastInspection = {
      characterId: profile.characterId,
      revision: profile.revision,
      family: profile.family,
      clip: clip != null ? clips[clip].name : null,
      blendClip: blendClip != null && blendWeight > 0 ? clips[blendClip].name : null,
      blendWeight,
      faceClip: faceClip != null ? clips[faceClip].name : null,
      activeSkin: activeSkinIndex(),
      controls: finalControls,
      gaze: gazeState,
      dialog: dialog ?? null,
      warnings,
    };
    return scene;
  }

  function getSocket(name) {
    const socket = profile.attachments?.[name];
    if (!socket) fail("unknown socket " + name);
    const list = joints.get(socket.joint);
    const joint = list?.[activeSkinIndex()] ?? list?.[0];
    if (!joint) fail("missing socket joint " + socket.joint);
    const local = new Matrix4().compose(
      new Vector3(...socket.offset),
      new Quaternion(...socket.quaternion),
      new Vector3(1, 1, 1),
    );
    const world = joint.matrixWorld.clone().multiply(local);
    const position = new Vector3(), quaternion = new Quaternion(), scale = new Vector3();
    world.decompose(position, quaternion, scale);
    return { joint: socket.joint, position: position.toArray(), quaternion: quaternion.toArray() };
  }

  function getContacts() {
    const skin = activeSkinIndex();
    return (profile.contacts ?? []).map(c => {
      const list = joints.get(c.joint);
      const joint = list?.[skin] ?? list?.[0];
      if (!joint) fail("missing contact joint " + c.joint);
      const local = new Vector3(...c.offset).applyMatrix4(joint.matrixWorld);
      return { joint: c.joint, space: c.space, radius: c.radius, position: local.toArray() };
    });
  }

  function inspect() {
    const visibleNodes = [];
    for (const [idx, obj] of nodes.entries()) {
      if (obj.visible) visibleNodes.push(idx);
    }
    return {
      ...(lastInspection ?? {}),
      contacts: getContacts(),
      visibleNodeCount: visibleNodes.length,
    };
  }

  sample();
  return { scene, nodes, joints, sample, reset: () => sample(), meshes, getSocket, getContacts, inspect };
}

export async function prepareActor(gltf, profile, extra = []) {
  if (profile.contractVersion !== "1.0" || !["halo_cat", "mixamo_multi", "naoki_human"].includes(profile.family))
    throw new Error("Unsupported pilot profile");
  const clips = await indexedClips(gltf.parser);
  for (const clip of extra) clips.push({ ...clip, index: clips.length });
  return { clips, create: () => instance(gltf, profile, clips) };
}

async function verifiedGlb(loader, path, expected) {
  if (!/^[\w./-]+\.glb$/.test(path) || path.startsWith("/") || path.includes("..")) throw new Error("Invalid model path");
  const response = await fetch("/" + path + "?v=" + encodeURIComponent(expected));
  if (!response.ok) throw new Error("GLB " + response.status + ": " + path);
  const buffer = await response.arrayBuffer();
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)), n => n.toString(16).padStart(2, "0")).join("");
  if (hash !== expected) throw new Error("Model changed: " + path);
  return loader.parseAsync(buffer, "");
}

const _libGlbCache = new Map();
function verifiedLibGlb(loader, path, expected) {
  const key = `${path}:${expected}`;
  if (!_libGlbCache.has(key)) {
    const p = verifiedGlb(loader, path, expected).catch((err) => {
      _libGlbCache.delete(key);
      throw err;
    });
    _libGlbCache.set(key, p);
  }
  return _libGlbCache.get(key);
}

const DEFAULT_HALO_PREVIEW = /^(AN_Popo_(06_sway|chair|run_chase|leap|49_present|back_to_side)|AN_Mixamo_Walk|EX_(shy|cry|laugh))$/;

export async function loadActor(loader, profile, {
  draft = false,
  previewUrl,
  dances = false,
  haloClips = false,
  faceClips = false,
  clipIndex = null,
  includeUnreviewed = false,
} = {}) {
  if (profile.state !== "candidate" && !(draft && profile.state === "draft")) throw new Error("Draft requires explicit preview");
  const gltf = await verifiedGlb(loader, previewUrl ?? profile.asset.glb, profile.asset.sha256);
  const extra = [];
  const targets = new Map(Object.values(profile.joints).map(refs => [refs[0].sourceName, refs]));
  async function loadFromLib(libId, filter, { mask = "all", adaptArms = false, rootMode = "clip_root" } = {}) {
    const lib = profile.libraries.find(l => l.id === libId);
    if (!lib) throw new Error("Missing library " + libId);
    const source = await verifiedLibGlb(loader, lib.path, lib.sha256);
    const sourceNodeNames = source.parser.json.nodes.map(n => n.name ?? "");
    const selected = await indexedClips(source.parser, filter);
    for (const clip of selected) {
      extra.push(retargetClip(clip, sourceNodeNames, targets, {
        mask, adaptArms, rootMode, sourceDoc: source.parser.json, targetDoc: gltf.parser.json,
      }));
    }
    return selected.length;
  }
  if (clipIndex) {
    extra.push(...await loadCuratedClips(loader, profile, clipIndex,
      (l, p, s) => verifiedLibGlb(l, p, s), { includeUnreviewed, targetDoc: gltf.parser.json }));
  } else {
    if (dances) {
      if (profile.family !== "mixamo_multi") throw new Error("Dance preview requires matching Jahil rig");
      const count = await loadFromLib("naoki_meshy_raw_anims", c => /^AN_Mixamo_(GangnamStyle|MacarenaDance)$/.test(c.name), { adaptArms: true });
      if (count !== 2) throw new Error("Missing dance clips");
    }
    if (haloClips && profile.family === "halo_cat") {
      const filter = haloClips instanceof RegExp ? c => haloClips.test(c.name)
        : Array.isArray(haloClips) ? c => haloClips.includes(c.name) : c => DEFAULT_HALO_PREVIEW.test(c.name);
      const count = await loadFromLib("halo_showcase_anims", filter);
      if (!count) throw new Error("Missing Halo preview clips");
    }
    if (faceClips && profile.family === "halo_cat") {
      const filter = faceClips instanceof RegExp ? c => faceClips.test(c.name)
        : Array.isArray(faceClips) ? c => faceClips.includes(c.name) : () => true;
      const count = await loadFromLib("halo_face_anims", filter, { mask: "face" });
      if (!count) throw new Error("Missing Halo face clips");
    }
  }
  return prepareActor(gltf, profile, extra);
}
