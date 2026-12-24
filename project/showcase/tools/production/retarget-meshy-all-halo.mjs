import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Euler, Matrix4, Quaternion, Vector3 } from "../../node_modules/three/build/three.module.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const SRC_GLB = resolve(ROOT, "project/showcase/animations/naoki_meshy_raw_anims.glb");
const HALO_SKELETON_GLB = resolve(ROOT, "production/candidates/popo/r005/popo_showcase.glb");
const OUT_GLB = resolve(ROOT, "project/showcase/animations/halo_meshy_all_anims.glb");
const OUT_REPORT = resolve(ROOT, "production/registry/halo-meshy-all-report.json");

// Same topological parent-before-child bone map & chibi clearance damping as retarget_meshy_to_halo.py
const BONE_MAP = [
  ["mixamorig:Hips", "Hips", 1.0],
  ["mixamorig:Spine", "Spine", 0.88],
  ["mixamorig:Spine2", "Chest", 0.85],
  ["mixamorig:Head", "Head", 0.85],
  ["mixamorig:LeftShoulder", "Shoulder.L", 0.72],
  ["mixamorig:LeftArm", "UpperArm.L", 0.82],
  ["mixamorig:LeftForeArm", "Forearm.L", 0.86],
  ["mixamorig:LeftHand", "Hand.L", 0.85],
  ["mixamorig:RightShoulder", "Shoulder.R", 0.72],
  ["mixamorig:RightArm", "UpperArm.R", 0.82],
  ["mixamorig:RightForeArm", "Forearm.R", 0.86],
  ["mixamorig:RightHand", "Hand.R", 0.85],
  ["mixamorig:LeftUpLeg", "Thigh.L", 0.90],
  ["mixamorig:LeftLeg", "Shin.L", 0.92],
  ["mixamorig:LeftFoot", "Foot.L", 0.85],
  ["mixamorig:RightUpLeg", "Thigh.R", 0.90],
  ["mixamorig:RightLeg", "Shin.R", 0.92],
  ["mixamorig:RightFoot", "Foot.R", 0.85],
];

function readGlb(path) {
  const buf = readFileSync(path);
  const jsonLen = buf.readUInt32LE(12);
  const doc = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  const binOff = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binOff);
  const bin = buf.subarray(binOff + 8, binOff + 8 + binLen);
  return { doc, bin };
}

function readAccessor(glb, idx) {
  const acc = glb.doc.accessors[idx];
  const bv = glb.doc.bufferViews[acc.bufferView];
  const off = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type];
  const out = new Float32Array(acc.count * comps);
  const src = new Float32Array(glb.bin.buffer, glb.bin.byteOffset + off, acc.count * comps);
  out.set(src);
  return { data: out, count: acc.count, comps };
}

function buildRig(doc) {
  const nodes = doc.nodes || [];
  const parent = new Array(nodes.length).fill(-1);
  for (let i = 0; i < nodes.length; i++) {
    for (const c of nodes[i].children || []) parent[c] = i;
  }
  const order = [];
  const visited = new Uint8Array(nodes.length);
  function visit(i) {
    if (visited[i]) return;
    if (parent[i] >= 0) visit(parent[i]);
    visited[i] = 1;
    order.push(i);
  }
  for (let i = 0; i < nodes.length; i++) visit(i);

  const restT = nodes.map(n => new Vector3(...(n.translation || [0, 0, 0])));
  const restQ = nodes.map(n => new Quaternion(...(n.rotation || [0, 0, 0, 1])).normalize());
  const restS = nodes.map(n => new Vector3(...(n.scale || [1, 1, 1])));
  const byName = new Map();
  nodes.forEach((n, i) => { if (n.name && !byName.has(n.name)) byName.set(n.name, i); });

  const localM = new Matrix4();
  function computeWorld(tArr, qArr, sArr) {
    const worldM = new Array(nodes.length);
    const worldQ = new Array(nodes.length);
    const worldP = new Array(nodes.length);
    for (const i of order) {
      localM.compose(tArr[i], qArr[i], sArr[i]);
      const p = parent[i];
      if (p >= 0) {
        worldM[i] = worldM[p].clone().multiply(localM);
        worldQ[i] = worldQ[p].clone().multiply(qArr[i]).normalize();
      } else {
        worldM[i] = localM.clone();
        worldQ[i] = qArr[i].clone();
      }
      worldP[i] = new Vector3().setFromMatrixPosition(worldM[i]);
    }
    return { worldM, worldQ, worldP };
  }

  const rest = computeWorld(restT, restQ, restS);
  return { nodes, parent, order, restT, restQ, restS, byName, rest, computeWorld };
}

function sampleTrack(times, vals, comps, t, isQuat, outV, outQ) {
  const n = times.length;
  if (n === 0) return;
  let lo = 0, hi = n - 1;
  if (t <= times[0]) {
    if (isQuat) outQ.set(vals[0], vals[1], vals[2], vals[3]).normalize();
    else outV.set(vals[0], vals[1], vals[2]);
    return;
  }
  if (t >= times[hi]) {
    const o = hi * comps;
    if (isQuat) outQ.set(vals[o], vals[o + 1], vals[o + 2], vals[o + 3]).normalize();
    else outV.set(vals[o], vals[o + 1], vals[o + 2]);
    return;
  }
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid; else hi = mid;
  }
  const dt = times[hi] - times[lo];
  const u = dt > 1e-8 ? (t - times[lo]) / dt : 0;
  const o0 = lo * comps, o1 = hi * comps;
  if (isQuat) {
    const q0 = new Quaternion(vals[o0], vals[o0 + 1], vals[o0 + 2], vals[o0 + 3]).normalize();
    const q1 = new Quaternion(vals[o1], vals[o1 + 1], vals[o1 + 2], vals[o1 + 3]).normalize();
    outQ.copy(q0).slerp(q1, u).normalize();
  } else {
    outV.set(
      vals[o0] + (vals[o1] - vals[o0]) * u,
      vals[o0 + 1] + (vals[o1 + 1] - vals[o0 + 1]) * u,
      vals[o0 + 2] + (vals[o1 + 2] - vals[o0 + 2]) * u,
    );
  }
}

const t0 = Date.now();
const srcGlb = readGlb(SRC_GLB);
const haloGlb = readGlb(HALO_SKELETON_GLB);
const srcRig = buildRig(srcGlb.doc);
const tgtRig = buildRig(haloGlb.doc);

const srcHipsIdx = srcRig.byName.get("mixamorig:Hips");
const tgtHipsIdx = tgtRig.byName.get("Hips");
const tgtFootLIdx = tgtRig.byName.get("Foot.L");
const tgtFootRIdx = tgtRig.byName.get("Foot.R");
const tgtHeadIdx = tgtRig.byName.get("Head");
const srcHipsRestY = srcRig.rest.worldP[srcHipsIdx].y;
const tgtHipsRestY = tgtRig.rest.worldP[tgtHipsIdx].y;
const tgtFootRestY = Math.min(tgtRig.rest.worldP[tgtFootLIdx].y, tgtRig.rest.worldP[tgtFootRIdx].y);
const hipsScale = (tgtHipsRestY / Math.max(0.05, srcHipsRestY)) * 0.72;

const resolved = BONE_MAP
  .map(([sName, tName, damp]) => [srcRig.byName.get(sName), tgtRig.byName.get(tName), sName, tName, damp])
  .filter(([si, ti]) => si != null && ti != null);
const mappedTgtSet = new Set(resolved.map(([, ti]) => ti));

// 16 Halo finger bones driven by Naoki's finger curl amount using the calibrated v3-paw curl axes
const FINGER_NAMES = ["Thumb", "Index", "Middle", "Pinky"];
const fingerTargets = [];
for (const side of ["L", "R"]) {
  const sign = side === "L" ? 1 : -1;
  const srcPrefix = side === "L" ? "mixamorig:LeftHand" : "mixamorig:RightHand";
  const srcMid1 = srcRig.byName.get(`${srcPrefix}Middle1`);
  const srcMid2 = srcRig.byName.get(`${srcPrefix}Middle2`);
  const srcThumb1 = srcRig.byName.get(`${srcPrefix}Thumb1`);
  const srcThumb2 = srcRig.byName.get(`${srcPrefix}Thumb2`);
  const bones = [];
  for (const name of FINGER_NAMES) {
    for (const seg of [1, 2]) {
      const ti = tgtRig.byName.get(`Finger${name}${seg}.${side}`);
      if (ti != null) bones.push({ ti, name, seg });
    }
  }
  fingerTargets.push({ side, sign, srcMid1, srcMid2, srcThumb1, srcThumb2, bones });
}
const allFingerIndices = fingerTargets.flatMap(ft => ft.bones.map(b => b.ti));

function fingerCurlEuler(name, seg, curl01, sign) {
  const isThumb = name === "Thumb";
  const curl = isThumb ? (0.12 + (0.49 - 0.12) * curl01) : (0.10 + (0.96 - 0.10) * curl01);
  const spreadDeg = isThumb
    ? (15 + (-46 - 15) * curl01)
    : name === "Index" ? (7 * (1 - curl01))
    : name === "Pinky" ? (-10 * (1 - curl01))
    : 0;
  const maxSeg = isThumb ? [62, 54] : [72, 62];
  const deg = curl * maxSeg[seg - 1];
  return new Euler(
    -(deg * Math.PI) / 180,
    0,
    seg === 1 ? -sign * ((spreadDeg * Math.PI) / 180) : 0,
    "ZYX",
  );
}

// Rest-pose direction alignment for limbs whose rest pose differs between Naoki (A-pose, ~25-30° out)
// and Halo cats (I-pose, ~6° / -2° tucked in). Without this pre-alignment, inward arm swings push
// Halo elbows and hands into the torso.
const LIMB_CHILD_PAIRS = [
  ["mixamorig:LeftArm", "mixamorig:LeftForeArm", "UpperArm.L", "Forearm.L"],
  ["mixamorig:LeftForeArm", "mixamorig:LeftHand", "Forearm.L", "Hand.L"],
  ["mixamorig:RightArm", "mixamorig:RightForeArm", "UpperArm.R", "Forearm.R"],
  ["mixamorig:RightForeArm", "mixamorig:RightHand", "Forearm.R", "Hand.R"],
];
const alignedTgtRestWorldQ = new Map();
for (const [, ti] of resolved) alignedTgtRestWorldQ.set(ti, tgtRig.rest.worldQ[ti].clone());
for (const [sParent, sChild, tParent, tChild] of LIMB_CHILD_PAIRS) {
  const spi = srcRig.byName.get(sParent), sci = srcRig.byName.get(sChild);
  const tpi = tgtRig.byName.get(tParent), tci = tgtRig.byName.get(tChild);
  if (spi == null || sci == null || tpi == null || tci == null) continue;
  const sDir = srcRig.rest.worldP[sci].clone().sub(srcRig.rest.worldP[spi]).normalize();
  const tDir = tgtRig.rest.worldP[tci].clone().sub(tgtRig.rest.worldP[tpi]).normalize();
  const alignQ = new Quaternion().setFromUnitVectors(tDir, sDir).normalize();
  alignedTgtRestWorldQ.set(tpi, alignQ.multiply(tgtRig.rest.worldQ[tpi]).normalize());
}
const tgtParentOfHips = tgtRig.parent[tgtHipsIdx];
const tgtHipsParentWorldInv = tgtParentOfHips >= 0
  ? tgtRig.rest.worldQ[tgtParentOfHips].clone().invert()
  : new Quaternion();

const binChunks = [];
let binBytes = 0;
const bufferViews = [];
const accessors = [];

function pushFloatAccessor(arr, type, needMinMax = false) {
  const bytes = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
  const pad = (4 - (binBytes % 4)) % 4;
  if (pad) {
    binChunks.push(Buffer.alloc(pad));
    binBytes += pad;
  }
  const bvIndex = bufferViews.length;
  bufferViews.push({ buffer: 0, byteOffset: binBytes, byteLength: bytes.length });
  binChunks.push(bytes);
  binBytes += bytes.length;

  const comps = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type];
  const count = arr.length / comps;
  const acc = { bufferView: bvIndex, componentType: 5126, count, type };
  if (needMinMax && count > 0) {
    const mn = new Array(comps).fill(Infinity);
    const mx = new Array(comps).fill(-Infinity);
    for (let i = 0; i < count; i++) {
      for (let c = 0; c < comps; c++) {
        const v = arr[i * comps + c];
        if (v < mn[c]) mn[c] = v;
        if (v > mx[c]) mx[c] = v;
      }
    }
    acc.min = mn;
    acc.max = mx;
  }
  const accIndex = accessors.length;
  accessors.push(acc);
  return accIndex;
}

const IDENTITY_Q = new Quaternion();
const animations = [];
const reportClips = [];
const srcAnims = srcGlb.doc.animations || [];
console.log(`Retargeting ${srcAnims.length} clips (hipsScale=${hipsScale.toFixed(3)}, tgtFootRestY=${tgtFootRestY.toFixed(3)})...`);

const accCache = new Map();
const getAcc = (idx) => {
  if (!accCache.has(idx)) accCache.set(idx, readAccessor(srcGlb, idx));
  return accCache.get(idx);
};

for (let ai = 0; ai < srcAnims.length; ai++) {
  const anim = srcAnims[ai];
  const chByNode = new Map();
  let maxT = 0;
  for (const ch of anim.channels || []) {
    const nidx = ch.target?.node;
    const path = ch.target?.path;
    if (nidx == null || (path !== "translation" && path !== "rotation")) continue;
    const samp = anim.samplers[ch.sampler];
    const times = getAcc(samp.input).data;
    const vals = getAcc(samp.output);
    if (times.length) maxT = Math.max(maxT, times[times.length - 1]);
    if (!chByNode.has(nidx)) chByNode.set(nidx, {});
    chByNode.get(nidx)[path] = { times, data: vals.data, comps: vals.comps };
  }

  const fps = 30;
  const totalFrames = Math.max(2, Math.round(maxT * fps) + 1);
  const step = totalFrames > 90 ? 2 : 1;
  const frames = [];
  for (let f = 0; f < totalFrames; f += step) frames.push(f);
  if (frames[frames.length - 1] !== totalFrames - 1) frames.push(totalFrames - 1);

  const nKeys = frames.length;
  const timesArr = new Float32Array(nKeys);
  const hipsPosArr = new Float32Array(nKeys * 3);
  const rotArrs = new Map([
    ...resolved.map(([, ti]) => [ti, new Float32Array(nKeys * 4)]),
    ...allFingerIndices.map(ti => [ti, new Float32Array(nKeys * 4)]),
  ]);

  const curSrcT = srcRig.restT.map(v => v.clone());
  const curSrcQ = srcRig.restQ.map(q => q.clone());
  const curTgtT = tgtRig.restT.map(v => v.clone());
  const curTgtQ = tgtRig.restQ.map(q => q.clone());

  let minFootY = 999;
  let groundedFrames = 0;
  const prevLocalQ = new Map();

  for (let fi = 0; fi < nKeys; fi++) {
    const tSec = Math.min(maxT, frames[fi] / fps);
    timesArr[fi] = tSec;

    for (let i = 0; i < srcRig.nodes.length; i++) {
      curSrcT[i].copy(srcRig.restT[i]);
      curSrcQ[i].copy(srcRig.restQ[i]);
    }
    for (const [nidx, tracks] of chByNode.entries()) {
      if (tracks.translation) sampleTrack(tracks.translation.times, tracks.translation.data, 3, tSec, false, curSrcT[nidx], null);
      if (tracks.rotation) sampleTrack(tracks.rotation.times, tracks.rotation.data, 4, tSec, true, null, curSrcQ[nidx]);
    }
    const srcW = srcRig.computeWorld(curSrcT, curSrcQ, srcRig.restS);

    for (let i = 0; i < tgtRig.nodes.length; i++) {
      curTgtT[i].copy(tgtRig.restT[i]);
      curTgtQ[i].copy(tgtRig.restQ[i]);
    }

    // 1. In-place vertical Hips transfer
    const dy = (srcW.worldP[srcHipsIdx].y - srcHipsRestY) * hipsScale;
    const deltaLocal = new Vector3(0, dy, 0).applyQuaternion(tgtHipsParentWorldInv);
    curTgtT[tgtHipsIdx].add(deltaLocal);

    // 2. Topological world-space rest-delta rotation transfer (using A-pose-aligned arm rest)
    const desiredWorldQ = new Map();
    for (const [si, ti, , , damp] of resolved) {
      let drW = srcW.worldQ[si].clone().multiply(srcRig.rest.worldQ[si].clone().invert()).normalize();
      if (damp < 0.999) {
        if (drW.w < 0) drW.set(-drW.x, -drW.y, -drW.z, -drW.w);
        drW = IDENTITY_Q.clone().slerp(drW, damp).normalize();
      }
      desiredWorldQ.set(ti, drW.multiply(alignedTgtRestWorldQ.get(ti)).normalize());
    }

    const resolvedWorldQ = new Array(tgtRig.nodes.length);
    for (const i of tgtRig.order) {
      const p = tgtRig.parent[i];
      const pWQ = p >= 0 ? resolvedWorldQ[p] : IDENTITY_Q;
      if (mappedTgtSet.has(i)) {
        const wq = desiredWorldQ.get(i);
        resolvedWorldQ[i] = wq;
        const lq = pWQ.clone().invert().multiply(wq).normalize();
        const prev = prevLocalQ.get(i);
        if (prev && prev.dot(lq) < 0) lq.set(-lq.x, -lq.y, -lq.z, -lq.w);
        prevLocalQ.set(i, lq.clone());
        curTgtQ[i].copy(lq);
        rotArrs.get(i).set([lq.x, lq.y, lq.z, lq.w], fi * 4);
      } else {
        resolvedWorldQ[i] = pWQ.clone().multiply(tgtRig.restQ[i]).normalize();
      }
    }

    // 2b. Retarget Naoki finger curl -> 16 Halo paw finger bones using calibrated v3-paw curl axes
    const quatAngle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b))));
    for (const ft of fingerTargets) {
      const m1 = ft.srcMid1 != null ? quatAngle(curSrcQ[ft.srcMid1], srcRig.restQ[ft.srcMid1]) : 0;
      const m2 = ft.srcMid2 != null ? quatAngle(curSrcQ[ft.srcMid2], srcRig.restQ[ft.srcMid2]) : 0;
      const t1 = ft.srcThumb1 != null ? quatAngle(curSrcQ[ft.srcThumb1], srcRig.restQ[ft.srcThumb1]) : 0;
      const t2 = ft.srcThumb2 != null ? quatAngle(curSrcQ[ft.srcThumb2], srcRig.restQ[ft.srcThumb2]) : 0;
      const midCurl = Math.max(0, Math.min(1, (m1 + m2) / 1.35));
      const thumbCurl = Math.max(0, Math.min(1, Math.max((t1 + t2) / 1.25, midCurl * 0.85)));
      for (const { ti, name, seg } of ft.bones) {
        const c01 = name === "Thumb" ? thumbCurl : midCurl;
        const fQ = new Quaternion().setFromEuler(fingerCurlEuler(name, seg, c01, ft.sign));
        const lq = tgtRig.restQ[ti].clone().multiply(fQ).normalize();
        const prev = prevLocalQ.get(ti);
        if (prev && prev.dot(lq) < 0) lq.set(-lq.x, -lq.y, -lq.z, -lq.w);
        prevLocalQ.set(ti, lq.clone());
        curTgtQ[ti].copy(lq);
        rotArrs.get(ti).set([lq.x, lq.y, lq.z, lq.w], fi * 4);
      }
    }

    // 3. Floor contact clamp (feet & head never sink below floor)
    const tgtW = tgtRig.computeWorld(curTgtT, curTgtQ, tgtRig.restS);
    const lowFootY = Math.min(tgtW.worldP[tgtFootLIdx].y, tgtW.worldP[tgtFootRIdx].y);
    const lowHeadY = tgtHeadIdx != null ? tgtW.worldP[tgtHeadIdx].y - 0.35 : lowFootY;
    const lowY = Math.min(lowFootY, lowHeadY);
    let clampedFootY = lowFootY;
    if (lowY < tgtFootRestY - 0.01) {
      const lift = tgtFootRestY - lowY;
      curTgtT[tgtHipsIdx].add(new Vector3(0, lift, 0).applyQuaternion(tgtHipsParentWorldInv));
      clampedFootY = lowFootY + lift;
    }
    if (clampedFootY < minFootY) minFootY = clampedFootY;
    if (clampedFootY <= tgtFootRestY + 0.08) groundedFrames++;

    hipsPosArr.set([curTgtT[tgtHipsIdx].x, curTgtT[tgtHipsIdx].y, curTgtT[tgtHipsIdx].z], fi * 3);
  }

  const timeAcc = pushFloatAccessor(timesArr, "SCALAR", true);
  const samplers = [];
  const channels = [];

  const hipsAcc = pushFloatAccessor(hipsPosArr, "VEC3", false);
  samplers.push({ input: timeAcc, interpolation: "LINEAR", output: hipsAcc });
  channels.push({ sampler: 0, target: { node: tgtHipsIdx, path: "translation" } });

  for (const ti of [...resolved.map(([, idx]) => idx), ...allFingerIndices]) {
    const rotAcc = pushFloatAccessor(rotArrs.get(ti), "VEC4", false);
    const sIdx = samplers.length;
    samplers.push({ input: timeAcc, interpolation: "LINEAR", output: rotAcc });
    channels.push({ sampler: sIdx, target: { node: ti, path: "rotation" } });
  }

  const tgtName = `AN_HaloRetarget_${anim.name}`;
  animations.push({ name: tgtName, channels, samplers });
  reportClips.push({
    name: tgtName,
    sourceAction: anim.name,
    frameCount: totalFrames,
    sampledKeyframes: nKeys,
    durationSec: +maxT.toFixed(4),
    footContact: {
      groundedRatio: +(groundedFrames / Math.max(1, nKeys)).toFixed(3),
      minFootY: +minFootY.toFixed(4),
      hasFootPlant: groundedFrames >= Math.max(1, Math.floor(nKeys * 0.4)),
    },
    rootMode: "in_place",
  });
}

// Assemble clean animation-only GLB using the exact 54-bone Halo node hierarchy (strip mesh/skin refs)
const cleanNodes = haloGlb.doc.nodes.map(n => {
  const copy = { ...n };
  delete copy.mesh;
  delete copy.skin;
  return copy;
});
const outDoc = {
  asset: { version: "2.0", generator: "puppet-studio retarget-meshy-all-halo.mjs" },
  scene: haloGlb.doc.scene ?? 0,
  scenes: haloGlb.doc.scenes,
  nodes: cleanNodes,
  buffers: [{ byteLength: binBytes }],
  bufferViews,
  accessors,
  animations,
};

const jsonBufRaw = Buffer.from(JSON.stringify(outDoc), "utf8");
const jsonPad = (4 - (jsonBufRaw.length % 4)) % 4;
const jsonBuf = jsonPad ? Buffer.concat([jsonBufRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonBufRaw;

const binPad = (4 - (binBytes % 4)) % 4;
if (binPad) {
  binChunks.push(Buffer.alloc(binPad));
  binBytes += binPad;
}
const binBuf = Buffer.concat(binChunks);

const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
const header = Buffer.alloc(12);
header.write("glTF", 0, 4, "ascii");
header.writeUInt32LE(2, 4);
header.writeUInt32LE(totalLen, 8);

const jHdr = Buffer.alloc(8);
jHdr.writeUInt32LE(jsonBuf.length, 0);
jHdr.write("JSON", 4, 4, "ascii");

const bHdr = Buffer.alloc(8);
bHdr.writeUInt32LE(binBuf.length, 0);
bHdr.write("BIN\0", 4, 4, "ascii");

const finalGlb = Buffer.concat([header, jHdr, jsonBuf, bHdr, binBuf]);
mkdirSync(dirname(OUT_GLB), { recursive: true });
writeFileSync(OUT_GLB, finalGlb);

const sha256 = createHash("sha256").update(finalGlb).digest("hex");
mkdirSync(dirname(OUT_REPORT), { recursive: true });
writeFileSync(OUT_REPORT, JSON.stringify({
  contractVersion: "1.0",
  sourceGlb: "project/showcase/animations/naoki_meshy_raw_anims.glb",
  outputGlb: "project/showcase/animations/halo_meshy_all_anims.glb",
  sha256,
  bytes: finalGlb.length,
  targetRigFamily: "HALO_BIPED",
  targetBoneCount: tgtRig.nodes.length,
  retargetedClipCount: reportClips.length,
  clips: reportClips,
}, null, 2) + "\n");

const sec = ((Date.now() - t0) / 1000).toFixed(2);
console.log(`Done in ${sec}s! Exported halo_meshy_all_anims.glb (${(finalGlb.length / 1048576).toFixed(2)} MB, sha256=${sha256}, clips=${animations.length})`);
