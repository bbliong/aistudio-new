/**
 * Retarget animations from a Meshy AI animated GLB (`SmartRigArmature`, Mixamo
 * standard bones) onto `ARM_Naoki` in pure Node/Three.js, then merge into
 * `project/showcase/animations/naoki_showcase_anims.glb`.
 *
 * Uses the same world rest-delta rotation, limb-axis alignment, hoodie arm
 * abduction, and drift-detrended Hips translation as `blender/tools/retarget_meshy.py`
 * adapted directly to glTF Y-up space.
 *
 * Usage:
 *   node rig-gambar/tools/retarget_meshy_js.mjs \
 *     "project/showcase/characters/naoki/animations/Meshy_AI_naoki_remesh_meshy_20261220_animate (1).glb" \
 *     Rifle_Aim_Turn_Right,Sit_Thumbs_Up_Right,kettlebell_swing
 */

import fs from "node:fs";
import { Euler, Quaternion, Vector3 } from "../vendor/three/three.module.js";
import { read, skeleton, writer } from "./ido-meshy/glb.mjs";

const BONE_MAP = [
  ["mixamorig:Hips", "Hips", false],
  ["mixamorig:Spine1", "Spine", false],
  ["mixamorig:Spine2", "Chest", false],
  ["mixamorig:Neck", "Neck", false],
  ["mixamorig:Head", "Head", false],
];
for (const [srcSide, s] of [["Left", "L"], ["Right", "R"]]) {
  BONE_MAP.push([`mixamorig:${srcSide}Shoulder`, `Shoulder.${s}`, false]);
  BONE_MAP.push([`mixamorig:${srcSide}Arm`, `UpperArm.${s}`, true]);
  BONE_MAP.push([`mixamorig:${srcSide}ForeArm`, `Forearm.${s}`, true]);
  BONE_MAP.push([`mixamorig:${srcSide}Hand`, `Hand.${s}`, true]);
  BONE_MAP.push([`mixamorig:${srcSide}UpLeg`, `Thigh.${s}`, true]);
  BONE_MAP.push([`mixamorig:${srcSide}Leg`, `Shin.${s}`, true]);
  BONE_MAP.push([`mixamorig:${srcSide}Foot`, `Foot.${s}`, true]);
  for (const [src, dst] of [
    ["Thumb", "FingerThumb"],
    ["Index", "FingerIndex"],
    ["Middle", "FingerMiddle"],
    ["Pinky", "FingerPinky"],
  ]) {
    BONE_MAP.push([`mixamorig:${srcSide}Hand${src}1`, `${dst}1.${s}`, true]);
    BONE_MAP.push([`mixamorig:${srcSide}Hand${src}2`, `${dst}2.${s}`, true]);
  }
}

const Y_UP = new Vector3(0, 1, 0);

function abductGltf(rotWorldQ, side, maxDeg) {
  const dir = Y_UP.clone().applyQuaternion(rotWorldQ);
  const down = Math.max(0, Math.min(1, -dir.y));
  if (down <= 0.01) return rotWorldQ;
  const sign = side === "L" ? 1 : -1;
  const rad = Math.PI / 180;
  const outQ = new Quaternion().setFromEuler(
    new Euler(-8 * rad * down, 0, sign * maxDeg * rad * down, "XYZ"),
  );
  return outQ.multiply(rotWorldQ).normalize();
}

export function retargetMeshyClipToNaoki(
  srcAsset,
  srcAnim,
  tgtRig,
  { prefix = "MESHY_", abductDeg = 0, detrendDrift = false } = {},
) {
  const srcRig = skeleton(srcAsset);
  const sampler = srcRig.clip(srcAnim);
  const duration = Math.max(0.1, sampler.duration);
  // Preserve native source sample timestamps (30 fps on Meshy GLBs) so zero keyframes are dropped.
  const firstInput = srcAnim.samplers?.[0]?.input;
  const srcTimes = Number.isInteger(firstInput) ? srcAsset.array(firstInput) : null;
  const times = srcTimes && srcTimes.length >= 2
    ? Float32Array.from(srcTimes)
    : Float32Array.from({ length: Math.max(2, Math.round(duration * 30) + 1) }, (_, i, a) => (i * duration) / (a.length - 1));
  const frameCount = times.length;
  const activeMap = BONE_MAP.filter(([s, t]) => srcRig.bones[s] && tgtRig.bones[t]);

  const srcHips = srcRig.bones["mixamorig:Hips"];
  const tgtHips = tgtRig.bones.Hips;
  const scale = tgtHips.origin.y / Math.max(0.01, srcHips.origin.y);

  const rotTracks = new Map(activeMap.map(([, t]) => [t, new Float32Array(frameCount * 4)]));
  const hipsWorldRaw = [];
  const hipsPosData = new Float32Array(frameCount * 3);

  const rootWorldInv = (tgtHips.parent ? tgtHips.parent.rest : new Quaternion()).clone().invert();
  const rootPos = tgtHips.parent ? tgtHips.parent.origin : new Vector3();

  // Sample strictly in ascending time order (glb.mjs tracks advance monotonically).
  for (let i = 0; i < frameCount; i++) {
    const t = times[i];
    sampler.sample(t);
    hipsWorldRaw.push(srcHips.wp.clone());

    const desiredWorldQ = new Map();
    for (const [srcName, tgtName, align] of activeMap) {
      const sb = srcRig.bones[srcName];
      const tb = tgtRig.bones[tgtName];
      const delta = sb.wq.clone().multiply(sb.rest.clone().invert()).normalize();
      let rot = delta.multiply(tb.rest).normalize();
      if (align) {
        const yCur = Y_UP.clone().applyQuaternion(rot).normalize();
        const ySrc = Y_UP.clone().applyQuaternion(sb.wq).normalize();
        if (yCur.dot(ySrc) < 0.9999) {
          const arc = new Quaternion().setFromUnitVectors(yCur, ySrc);
          rot = arc.multiply(rot).normalize();
        }
      }
      if (abductDeg > 0 && (tgtName.startsWith("UpperArm.") || tgtName.startsWith("Forearm."))) {
        const deg = tgtName.startsWith("UpperArm.") ? abductDeg : 10;
        rot = abductGltf(rot, tgtName.slice(-1), deg);
      }
      desiredWorldQ.set(tgtName, rot);
    }

    for (const [, tgtName] of activeMap) {
      const tb = tgtRig.bones[tgtName];
      const wq = desiredWorldQ.get(tgtName);
      const parentWq = tb.parent
        ? (desiredWorldQ.get(tb.parent.name) || tb.parent.rest)
        : new Quaternion();
      const localQ = parentWq.clone().invert().multiply(wq).normalize();
      rotTracks.get(tgtName).set([localQ.x, localQ.y, localQ.z, localQ.w], i * 4);
    }
  }

  // Reference standing rest origin so crouching/sitting preserves true vertical hip drop.
  const drift = detrendDrift
    ? hipsWorldRaw[frameCount - 1].clone().sub(hipsWorldRaw[0])
    : new Vector3();
  drift.y = 0;
  for (let i = 0; i < frameCount; i++) {
    const u = i / Math.max(1, frameCount - 1);
    const deltaHips = hipsWorldRaw[i]
      .clone()
      .sub(srcHips.origin)
      .sub(drift.clone().multiplyScalar(u))
      .multiplyScalar(scale);
    const hipsWorldPos = tgtHips.origin.clone().add(deltaHips);
    hipsWorldPos.y = Math.max(0.03, hipsWorldPos.y);
    const hipsLocalPos = hipsWorldPos.clone().sub(rootPos).applyQuaternion(rootWorldInv);
    hipsPosData.set([hipsLocalPos.x, hipsLocalPos.y, hipsLocalPos.z], i * 3);
  }

  const tracks = [
    { index: tgtHips.index, path: "translation", data: hipsPosData },
    ...activeMap.map(([, t]) => ({ index: tgtRig.bones[t].index, path: "rotation", data: rotTracks.get(t) })),
  ];
  return { name: `${prefix}${srcAnim.name}`, times, tracks, frames: frameCount, durationSec: Number(duration.toFixed(3)) };
}

function main() {
  const [srcPath, clipListArg] = process.argv.slice(2);
  if (!srcPath) {
    console.error("Usage: node rig-gambar/tools/retarget_meshy_js.mjs <source.glb> [clip1,clip2]");
    process.exit(1);
  }
  const tgtPath = "project/showcase/animations/naoki_showcase_anims.glb";
  const srcAsset = read(srcPath);
  const tgtAsset = read(tgtPath);
  const tgtRig = skeleton(tgtAsset);
  const wanted = clipListArg ? new Set(clipListArg.split(",").map((s) => s.trim())) : null;

  const existing = new Set((tgtAsset.doc.animations || []).map((a) => a.name));
  const out = writer(tgtAsset);
  const added = [];
  for (const anim of srcAsset.doc.animations || []) {
    if (wanted && !wanted.has(anim.name)) continue;
    const outName = `MESHY_${anim.name}`;
    if (existing.has(outName)) {
      console.log(`[skip] ${outName} already exists in naoki_showcase_anims.glb`);
      continue;
    }
    const baked = retargetMeshyClipToNaoki(srcAsset, anim, tgtRig);
    out.append(baked.name, baked.times, baked.tracks);
    existing.add(baked.name);
    added.push(baked);
    console.log(`[added] ${baked.name}: ${baked.frames} frames (${baked.durationSec}s)`);
  }
  if (added.length) {
    out.save(tgtPath);
    console.log(`Saved ${tgtPath} (+${added.length} clips, total ${tgtAsset.doc.animations.length})`);
  }
}

if (process.argv[1]?.endsWith("retarget_meshy_js.mjs")) {
  main();
}
