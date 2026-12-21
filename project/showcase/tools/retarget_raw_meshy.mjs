/**
 * Retarget klip skeletal dari rig showcase lain (rig Naoki 31 tulang untuk pack
 * Mixamo, rig Popo halo 54 tulang untuk pack Monster) ke rig RAW Meshy Naoki
 * (`SmartRigArmature`, 34 tulang `mixamorig:*`) di ruang glTF Y-up.
 *
 * Matematika sama dengan `retarget_meshy_js.mjs` (world rest-delta rotation,
 * arc-align arah tulang untuk anggota gerak, Hips translation diskalakan dari
 * rasio tinggi Hips + detrend drift horizontal agar tetap in-place), tetapi
 * generalisasi: nama tulang sumber/target bebas dan rantai tulang antara yang
 * tidak dipetakan (mis. `Spine1` antara `Spine` dan `Spine2`, atau `Neck` pada
 * rig halo) mewarisi rotasi dunia induknya.
 */

import { Quaternion, Vector3 } from "../vendor/three/three.module.js";

const Y_UP = new Vector3(0, 1, 0);

/** Mapping pack Mixamo: rig Naoki (31 tulang) -> rig RAW Mixamo 34 tulang. */
export const MIXAMO_NAOKI_TO_RAW = [
  ["Hips", "mixamorig:Hips", false],
  ["Spine", "mixamorig:Spine", false],
  ["Chest", "mixamorig:Spine2", false],
  ["Neck", "mixamorig:Neck", false],
  ["Head", "mixamorig:Head", false],
  ["Shoulder.L", "mixamorig:LeftShoulder", false],
  ["UpperArm.L", "mixamorig:LeftArm", true],
  ["Forearm.L", "mixamorig:LeftForeArm", true],
  ["Hand.L", "mixamorig:LeftHand", true],
  ["Shoulder.R", "mixamorig:RightShoulder", false],
  ["UpperArm.R", "mixamorig:RightArm", true],
  ["Forearm.R", "mixamorig:RightForeArm", true],
  ["Hand.R", "mixamorig:RightHand", true],
  ["Thigh.L", "mixamorig:LeftUpLeg", true],
  ["Shin.L", "mixamorig:LeftLeg", true],
  ["Foot.L", "mixamorig:LeftFoot", true],
  ["Thigh.R", "mixamorig:RightUpLeg", true],
  ["Shin.R", "mixamorig:RightLeg", true],
  ["Foot.R", "mixamorig:RightFoot", true],
];

/** Mapping pack Monster: rig Popo halo (54 tulang; tanpa Neck) -> rig RAW Mixamo. */
export const MONSTER_HALO_TO_RAW = [
  ["Hips", "mixamorig:Hips", false],
  ["Spine", "mixamorig:Spine", false],
  ["Chest", "mixamorig:Spine2", false],
  ["Head", "mixamorig:Head", false],
  ["Shoulder.L", "mixamorig:LeftShoulder", false],
  ["UpperArm.L", "mixamorig:LeftArm", true],
  ["Forearm.L", "mixamorig:LeftForeArm", true],
  ["Hand.L", "mixamorig:LeftHand", true],
  ["Shoulder.R", "mixamorig:RightShoulder", false],
  ["UpperArm.R", "mixamorig:RightArm", true],
  ["Forearm.R", "mixamorig:RightForeArm", true],
  ["Hand.R", "mixamorig:RightHand", true],
  ["Thigh.L", "mixamorig:LeftUpLeg", true],
  ["Shin.L", "mixamorig:LeftLeg", true],
  ["Foot.L", "mixamorig:LeftFoot", true],
  ["Thigh.R", "mixamorig:RightUpLeg", true],
  ["Shin.R", "mixamorig:RightLeg", true],
  ["Foot.R", "mixamorig:RightFoot", true],
  ["FingerMiddle1.L", "mixamorig:LeftHandMiddle1", true],
  ["FingerMiddle2.L", "mixamorig:LeftHandMiddle2", true],
  ["FingerThumb1.L", "mixamorig:LeftHandThumb1", true],
  ["FingerThumb2.L", "mixamorig:LeftHandThumb2", true],
  ["FingerMiddle1.R", "mixamorig:RightHandMiddle1", true],
  ["FingerMiddle2.R", "mixamorig:RightHandMiddle2", true],
  ["FingerThumb1.R", "mixamorig:RightHandThumb1", true],
  ["FingerThumb2.R", "mixamorig:RightHandThumb2", true],
];

/**
 * Retarget satu klip ke rig target.
 * @returns {{ times: Float32Array, tracks: Array<{name:string, path:"translation"|"rotation", data:Float32Array}>, frames:number, durationSec:number }}
 */
export function retargetClipToRig(srcAsset, srcAnim, srcRig, tgtRig, boneMap, {
  detrendDrift = true,
  alignLimbs = true,
  targetName = null,
} = {}) {
  const { array } = srcAsset;
  const srcHipsName = boneMap[0][0];
  const tgtHipsName = boneMap[0][1];
  const srcHips = srcRig.bones[srcHipsName];
  const tgtHips = tgtRig.bones[tgtHipsName];
  if (!srcHips || !tgtHips) throw new Error(`Hips tidak ditemukan (${srcHipsName} -> ${tgtHipsName})`);
  const activeMap = boneMap
    .map(([s, t, align]) => [s, t, Boolean(align) && alignLimbs])
    .filter(([s, t]) => srcRig.bones[s] && tgtRig.bones[t]);
  // Pastikan semua tulang target yang dipetakan ada di rantai rig target.
  for (const [s, t] of activeMap) {
    if (!srcRig.bones[s]) throw new Error(`Tulang sumber "${s}" hilang`);
    if (!tgtRig.bones[t]) throw new Error(`Tulang target "${t}" hilang`);
  }

  const sampler = srcRig.clip(srcAnim);
  // Pilih accessor waktu dengan key terbanyak (klip halo menyimpan kanal konstan dengan 2 key).
  let bestInput = null;
  let bestCount = 0;
  for (const s of srcAnim.samplers || []) {
    const count = srcAsset.doc?.accessors?.[s.input]?.count || 0;
    if (count > bestCount) {
      bestCount = count;
      bestInput = s.input;
    }
  }
  const srcTimes = Number.isInteger(bestInput) ? array(bestInput) : null;
  const duration = Math.max(0.1, srcTimes?.length ? srcTimes[srcTimes.length - 1] : sampler.duration);
  const times = srcTimes && srcTimes.length >= 2
    ? Float32Array.from(srcTimes)
    : Float32Array.from({ length: Math.max(2, Math.round(duration * 30) + 1) }, (_, i, a) => (i * duration) / (a.length - 1));
  const frameCount = times.length;

  const scale = tgtHips.origin.y / Math.max(0.01, srcHips.origin.y);
  const mappedTargets = new Set(activeMap.map(([, t]) => t));
  const rotTracks = new Map(activeMap.map(([, t]) => [t, new Float32Array(frameCount * 4)]));
  const hipsWorldRaw = [];
  const hipsPosData = new Float32Array(frameCount * 3);

  const rootWorldInv = (tgtHips.parent ? tgtHips.parent.rest : new Quaternion()).clone().invert();
  const rootPos = tgtHips.parent ? tgtHips.parent.origin : new Vector3();
  const parentRestLocal = new Map();
  for (const tb of tgtRig.order) {
    parentRestLocal.set(tb.name, tb.parent ? tb.parent.rest.clone().invert().multiply(tb.rest).normalize() : tb.rest.clone());
  }

  for (let i = 0; i < frameCount; i++) {
    const t = times[i];
    sampler.sample(t);
    hipsWorldRaw.push(srcHips.wp.clone());

    const desiredWorld = new Map();
    for (const [s, tgtName, align] of activeMap) {
      const sb = srcRig.bones[s];
      const tb = tgtRig.bones[tgtName];
      const delta = sb.wq.clone().multiply(sb.rest.clone().invert()).normalize();
      let rot = delta.multiply(tb.rest).normalize();
      if (align) {
        const yCur = Y_UP.clone().applyQuaternion(rot).normalize();
        const ySrc = Y_UP.clone().applyQuaternion(sb.wq).normalize();
        if (yCur.dot(ySrc) < 0.9999) {
          rot = new Quaternion().setFromUnitVectors(yCur, ySrc).multiply(rot).normalize();
        }
      }
      desiredWorld.set(tgtName, rot);
    }

    // Resolusi world/local top-down; tulang tak dipetakan mewarisi induknya.
    const resolvedWorld = new Map();
    for (const tb of tgtRig.order) {
      const parentWorld = tb.parent
        ? (resolvedWorld.get(tb.parent.name) ?? tb.parent.rest)
        : new Quaternion();
      const isMapped = mappedTargets.has(tb.name) && desiredWorld.has(tb.name);
      const worldQ = isMapped ? desiredWorld.get(tb.name) : parentWorld.clone().multiply(parentRestLocal.get(tb.name)).normalize();
      resolvedWorld.set(tb.name, worldQ);
      const track = rotTracks.get(tb.name);
      if (track) {
        const localQ = parentWorld.clone().invert().multiply(worldQ).normalize();
        track.set([localQ.x, localQ.y, localQ.z, localQ.w], i * 4);
      }
    }
  }

  // Detrend drift horizontal agar klip tetap in-place (mulai & selesai di titik sama).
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
    { name: tgtHipsName, path: "translation", data: hipsPosData },
    ...activeMap.map(([, t]) => ({ name: t, path: "rotation", data: rotTracks.get(t) })),
  ];
  return {
    name: targetName || srcAnim.name,
    times,
    tracks,
    frames: frameCount,
    durationSec: Number(times[frameCount - 1].toFixed(3)),
  };
}

/** Ukur error arah tulang (derajat) antara sumber & target pada beberapa frame. */
export function measureDirectionError(srcAsset, srcAnim, srcRig, tgtAsset, tgtAnimName, tgtRig, boneMap) {
  const srcSampler = srcRig.clip(srcAnim);
  const tgtSampler = tgtRig.clip(tgtAsset.doc.animations.find((a) => a.name === tgtAnimName));
  const dur = Math.max(0.05, srcSampler.duration);
  const pairs = [
    ["UpperArm.L", "mixamorig:LeftArm", "Forearm.L", "mixamorig:LeftForeArm"],
    ["UpperArm.R", "mixamorig:RightArm", "Forearm.R", "mixamorig:RightForeArm"],
    ["Thigh.L", "mixamorig:LeftUpLeg", "Shin.L", "mixamorig:LeftLeg"],
    ["Thigh.R", "mixamorig:RightUpLeg", "Shin.R", "mixamorig:RightLeg"],
    ["Spine", "mixamorig:Spine", "Chest", "mixamorig:Spine2"],
  ].filter(([sp, tp]) => srcRig.bones[sp] && tgtRig.bones[tp]);
  let worst = 0, mean = 0, n = 0;
  for (let k = 0; k <= 10; k++) {
    const t = (dur * k) / 10;
    srcSampler.sample(t);
    tgtSampler.sample(Math.min(t, tgtSampler.duration));
    for (const [sp, tp, sc, tc] of pairs) {
      const sb = srcRig.bones[sp], tb = tgtRig.bones[tp];
      const sd = srcRig.bones[sc].wp.clone().sub(sb.wp).normalize();
      const td = tgtRig.bones[tc].wp.clone().sub(tb.wp).normalize();
      const ang = Math.acos(Math.min(1, Math.max(-1, sd.dot(td)))) * 180 / Math.PI;
      worst = Math.max(worst, ang);
      mean += ang;
      n++;
    }
  }
  return { worst: Number(worst.toFixed(1)), mean: n ? Number((mean / n).toFixed(1)) : 0 };
}
