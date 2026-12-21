/**
 * Separate animation tracks out of the 11 Halo cat `*_showcase.glb` files and
 * `project/showcase/characters/naoki/naoki_remesh.glb` into shared animation-only GLBs:
 *   - `project/showcase/animations/halo_showcase_anims.glb` (154 clips, 0 meshes)
 *   - `project/showcase/animations/naoki_showcase_anims.glb` (330 clips, morph dummy only)
 *
 * Also repacks each character model GLB with `animations: []` and prunes
 * dead animation accessors/bufferViews while keeping all meshes, Draco
 * primitives, morph targets, skins, textures, and images bit-exact.
 *
 * Usage:
 *   node rig-gambar/tools/separate_showcase_animations.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { read, writer } from "./ido-meshy/glb.mjs";

export const HALO_CATS = [
  "popo", "bambang", "belang", "bobol", "cupi",
  "ido", "ireng", "pobi", "pobo", "poncat", "pontu",
];

function appendAligned(chunks, state, bytes) {
  const byteOffset = state.offset;
  const pad = (4 - (bytes.length % 4)) % 4;
  chunks.push(bytes);
  if (pad) chunks.push(Buffer.alloc(pad));
  state.offset += bytes.length + pad;
  return byteOffset;
}

function findRootIndices(doc) {
  const sc = doc.scenes?.[doc.scene ?? 0];
  return sc?.nodes || [];
}

function buildParentMap(doc) {
  const parentOf = new Map();
  for (let i = 0; i < (doc.nodes || []).length; i++) {
    for (const child of doc.nodes[i].children || []) {
      parentOf.set(child, i);
    }
  }
  return parentOf;
}

function collectUsedAccessorsForModels(doc) {
  const accs = new Set();
  const addAcc = (idx) => {
    if (Number.isInteger(idx)) accs.add(idx);
  };
  for (const mesh of doc.meshes || []) {
    for (const prim of mesh.primitives || []) {
      for (const idx of Object.values(prim.attributes || {})) addAcc(idx);
      addAcc(prim.indices);
      for (const tgt of prim.targets || []) {
        for (const idx of Object.values(tgt || {})) addAcc(idx);
      }
    }
  }
  for (const skin of doc.skins || []) {
    addAcc(skin.inverseBindMatrices);
  }
  return accs;
}

function collectUsedBufferViewsForModels(doc, keptAccessors) {
  const views = new Set();
  const addView = (idx) => {
    if (Number.isInteger(idx)) views.add(idx);
  };
  for (const idx of keptAccessors) {
    const acc = doc.accessors?.[idx];
    if (!acc) continue;
    addView(acc.bufferView);
    addView(acc.sparse?.indices?.bufferView);
    addView(acc.sparse?.values?.bufferView);
  }
  for (const img of doc.images || []) {
    addView(img.bufferView);
  }
  for (const mesh of doc.meshes || []) {
    for (const prim of mesh.primitives || []) {
      addView(prim.extensions?.KHR_draco_mesh_compression?.bufferView);
    }
  }
  return views;
}

/**
 * Strip all animations from a character GLB and repack bufferViews/accessors
 * so dead animation payloads are completely removed without altering geometry,
 * Draco buffers, morph targets, skins, or textures.
 */
export function stripAnimationsFromGlb(srcPath, dstPath = srcPath) {
  const { doc: rawDoc, bin } = read(srcPath);
  const doc = structuredClone(rawDoc);

  const keptAccSet = collectUsedAccessorsForModels(doc);
  const keptViewSet = collectUsedBufferViewsForModels(doc, keptAccSet);

  const oldViews = doc.bufferViews || [];
  const oldAccs = doc.accessors || [];
  const viewRemap = new Map();
  const accRemap = new Map();
  const newViews = [];
  const chunks = [];
  const state = { offset: 0 };

  for (let i = 0; i < oldViews.length; i++) {
    if (!keptViewSet.has(i)) continue;
    const bv = structuredClone(oldViews[i]);
    const start = bv.byteOffset || 0;
    const slice = bin.subarray(start, start + bv.byteLength);
    bv.byteOffset = appendAligned(chunks, state, slice);
    bv.buffer = 0;
    viewRemap.set(i, newViews.push(bv) - 1);
  }

  const newAccs = [];
  for (let i = 0; i < oldAccs.length; i++) {
    if (!keptAccSet.has(i)) continue;
    const acc = structuredClone(oldAccs[i]);
    if (Number.isInteger(acc.bufferView)) {
      acc.bufferView = viewRemap.get(acc.bufferView);
    }
    if (acc.sparse?.indices && Number.isInteger(acc.sparse.indices.bufferView)) {
      acc.sparse.indices.bufferView = viewRemap.get(acc.sparse.indices.bufferView);
    }
    if (acc.sparse?.values && Number.isInteger(acc.sparse.values.bufferView)) {
      acc.sparse.values.bufferView = viewRemap.get(acc.sparse.values.bufferView);
    }
    accRemap.set(i, newAccs.push(acc) - 1);
  }

  for (const mesh of doc.meshes || []) {
    for (const prim of mesh.primitives || []) {
      for (const [k, idx] of Object.entries(prim.attributes || {})) {
        prim.attributes[k] = accRemap.get(idx);
      }
      if (Number.isInteger(prim.indices)) {
        prim.indices = accRemap.get(prim.indices);
      }
      for (const tgt of prim.targets || []) {
        for (const [k, idx] of Object.entries(tgt || {})) {
          tgt[k] = accRemap.get(idx);
        }
      }
      const draco = prim.extensions?.KHR_draco_mesh_compression;
      if (draco && Number.isInteger(draco.bufferView)) {
        draco.bufferView = viewRemap.get(draco.bufferView);
      }
    }
  }
  for (const skin of doc.skins || []) {
    if (Number.isInteger(skin.inverseBindMatrices)) {
      skin.inverseBindMatrices = accRemap.get(skin.inverseBindMatrices);
    }
  }
  for (const img of doc.images || []) {
    if (Number.isInteger(img.bufferView)) {
      img.bufferView = viewRemap.get(img.bufferView);
    }
  }

  doc.bufferViews = newViews;
  doc.accessors = newAccs;
  doc.animations = [];
  doc.buffers = [{ byteLength: state.offset }];

  writer({ doc, bin: Buffer.concat(chunks) }).save(dstPath);
  return {
    animsRemaining: doc.animations.length,
    sizeMb: fs.statSync(dstPath).size / 1048576,
  };
}

/**
 * Extract all animations from a source GLB into a lightweight animation-only
 * GLB (skeleton nodes only, plus minimal zero-size dummy morph meshes when
 * morph weight channels exist so Three.js GLTFLoader preserves those tracks).
 */
export function extractAnimationsOnlyGlb(srcPath, dstPath) {
  const src = read(srcPath);
  const { doc } = src;
  const parentOf = buildParentMap(doc);

  // Determine minimal node set needed for all targeted animation channels.
  const weightMorphCounts = new Map();
  const keptNodeSet = new Set();
  for (const anim of doc.animations || []) {
    for (const ch of anim.channels || []) {
      const idx = ch.target?.node;
      if (!Number.isInteger(idx)) continue;
      let cur = idx;
      while (cur !== undefined && !keptNodeSet.has(cur)) {
        keptNodeSet.add(cur);
        cur = parentOf.get(cur);
      }
      if (ch.target.path === "weights") {
        const meshIdx = doc.nodes[idx]?.mesh;
        const srcMesh = Number.isInteger(meshIdx) ? doc.meshes?.[meshIdx] : null;
        const prims = srcMesh?.primitives || [];
        const primCount = Math.max(1, prims.length);
        const targetCount = Math.max(1, ...(prims.map((p) => p.targets?.length || 0)), 1);
        const prev = weightMorphCounts.get(idx);
        weightMorphCounts.set(idx, {
          meshName: srcMesh?.name || doc.nodes[idx]?.name || "morph",
          primCount: Math.max(prev?.primCount || 0, primCount),
          targetCount: Math.max(prev?.targetCount || 0, targetCount),
        });
      }
    }
  }

  const outDoc = {
    asset: { version: "2.0", generator: "puppet-aistudio separate_showcase_animations" },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
    animations: [],
  };

  const chunks = [];
  const state = { offset: 0 };

  const oldToNewNode = new Map();
  const orderedNodes = [...keptNodeSet].sort((a, b) => a - b);
  for (const oldIdx of orderedNodes) {
    const n = doc.nodes[oldIdx];
    const copy = {};
    if (n.name !== undefined) copy.name = n.name;
    if (n.translation) copy.translation = [...n.translation];
    if (n.rotation) copy.rotation = [...n.rotation];
    if (n.scale) copy.scale = [...n.scale];
    oldToNewNode.set(oldIdx, outDoc.nodes.push(copy) - 1);
  }

  for (const oldIdx of orderedNodes) {
    const n = doc.nodes[oldIdx];
    const children = (n.children || [])
      .filter((c) => oldToNewNode.has(c))
      .map((c) => oldToNewNode.get(c));
    if (children.length) outDoc.nodes[oldToNewNode.get(oldIdx)].children = children;
  }

  const rootSet = new Set(findRootIndices(doc));
  for (const oldIdx of orderedNodes) {
    if (!parentOf.has(oldIdx) || rootSet.has(oldIdx)) {
      outDoc.scenes[0].nodes.push(oldToNewNode.get(oldIdx));
    }
  }

  // Attach minimal morph-capable dummy mesh for any weights-targeted node so
  // Three.js GLTFLoader emits `<name>.morphTargetInfluences` tracks.
  if (weightMorphCounts.size > 0) {
    const zeroPos = new Float32Array(9);
    const bvIdx = outDoc.bufferViews.push({
      buffer: 0,
      byteOffset: appendAligned(chunks, state, Buffer.from(zeroPos.buffer)),
      byteLength: zeroPos.byteLength,
    }) - 1;
    const posAcc = outDoc.accessors.push({
      bufferView: bvIdx,
      componentType: 5126,
      count: 3,
      type: "VEC3",
      min: [0, 0, 0],
      max: [0, 0, 0],
    }) - 1;
    for (const [oldIdx, spec] of weightMorphCounts.entries()) {
      const { meshName, primCount, targetCount } = spec;
      const meshIdx = outDoc.meshes.push({
        name: meshName,
        weights: new Array(targetCount).fill(0),
        primitives: Array.from({ length: primCount }, () => ({
          attributes: { POSITION: posAcc },
          targets: Array.from({ length: targetCount }, () => ({ POSITION: posAcc })),
        })),
      }) - 1;
      outDoc.nodes[oldToNewNode.get(oldIdx)].mesh = meshIdx;
    }
  } else {
    delete outDoc.meshes;
  }

  // Clone each animation's samplers/channels cleanly using source accessors.
  const accCache = new Map();
  const cloneAnimAccessor = (srcAccIdx) => {
    if (accCache.has(srcAccIdx)) return accCache.get(srcAccIdx);
    const srcAcc = doc.accessors[srcAccIdx];
    const data = src.array(srcAccIdx);
    // Export normalized integer animation tracks as uncompressed Float32Array or
    // keep native float32 directly for universal GLTFLoader compatibility.
    const f32 = data instanceof Float32Array ? data : Float32Array.from(data);
    const bytes = Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength);
    const bvIdx = outDoc.bufferViews.push({
      buffer: 0,
      byteOffset: appendAligned(chunks, state, bytes),
      byteLength: bytes.length,
    }) - 1;
    const nextAcc = {
      bufferView: bvIdx,
      componentType: 5126,
      count: srcAcc.count,
      type: srcAcc.type,
    };
    if (srcAcc.type === "SCALAR" && f32.length > 0) {
      let min = Infinity;
      let max = -Infinity;
      for (let i = 0; i < f32.length; i++) {
        if (f32[i] < min) min = f32[i];
        if (f32[i] > max) max = f32[i];
      }
      nextAcc.min = [min];
      nextAcc.max = [max];
    }
    const outIdx = outDoc.accessors.push(nextAcc) - 1;
    accCache.set(srcAccIdx, outIdx);
    return outIdx;
  };

  for (const anim of doc.animations || []) {
    const samplers = (anim.samplers || []).map((s) => ({
      input: cloneAnimAccessor(s.input),
      interpolation: s.interpolation || "LINEAR",
      output: cloneAnimAccessor(s.output),
    }));
    const channels = [];
    for (const ch of anim.channels || []) {
      const targetNode = oldToNewNode.get(ch.target?.node);
      if (targetNode === undefined) continue;
      channels.push({
        sampler: ch.sampler,
        target: { node: targetNode, path: ch.target.path },
      });
    }
    if (!channels.length) continue;
    outDoc.animations.push({ name: anim.name, channels, samplers });
  }

  outDoc.buffers[0].byteLength = state.offset;
  fs.mkdirSync(path.dirname(dstPath), { recursive: true });
  writer({ doc: outDoc, bin: Buffer.concat(chunks) }).save(dstPath);
  return {
    animations: outDoc.animations.length,
    nodes: outDoc.nodes.length,
    sizeMb: fs.statSync(dstPath).size / 1048576,
  };
}

export function filterAnimationsOnlyGlb(srcPath, dstPath, keepPredicate) {
  const src = read(srcPath);
  const filteredDoc = structuredClone(src.doc);
  filteredDoc.animations = (filteredDoc.animations || []).filter((a) => keepPredicate(a.name));
  const outDoc = {
    asset: filteredDoc.asset,
    scene: filteredDoc.scene ?? 0,
    scenes: filteredDoc.scenes,
    nodes: filteredDoc.nodes,
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
    animations: [],
  };
  if (filteredDoc.meshes) outDoc.meshes = structuredClone(filteredDoc.meshes);
  const chunks = [];
  const state = { offset: 0 };

  const keptMeshViews = new Map();
  const keptMeshAccs = new Map();
  for (const mesh of outDoc.meshes || []) {
    for (const prim of mesh.primitives || []) {
      for (const [k, oldAcc] of Object.entries(prim.attributes || {})) {
        if (!keptMeshAccs.has(oldAcc)) {
          const srcAcc = src.doc.accessors[oldAcc];
          const srcBv = src.doc.bufferViews[srcAcc.bufferView];
          if (!keptMeshViews.has(srcAcc.bufferView)) {
            const raw = src.bin.subarray(srcBv.byteOffset || 0, (srcBv.byteOffset || 0) + srcBv.byteLength);
            const nbv = { ...srcBv, buffer: 0, byteOffset: appendAligned(chunks, state, raw) };
            keptMeshViews.set(srcAcc.bufferView, outDoc.bufferViews.push(nbv) - 1);
          }
          const nacc = { ...srcAcc, bufferView: keptMeshViews.get(srcAcc.bufferView) };
          keptMeshAccs.set(oldAcc, outDoc.accessors.push(nacc) - 1);
        }
        prim.attributes[k] = keptMeshAccs.get(oldAcc);
      }
      for (const tgt of prim.targets || []) {
        for (const [k, oldAcc] of Object.entries(tgt || {})) {
          tgt[k] = keptMeshAccs.get(oldAcc);
        }
      }
    }
  }

  const accCache = new Map();
  const cloneAnimAcc = (srcAccIdx) => {
    if (accCache.has(srcAccIdx)) return accCache.get(srcAccIdx);
    const srcAcc = src.doc.accessors[srcAccIdx];
    const data = src.array(srcAccIdx);
    const f32 = data instanceof Float32Array ? data : Float32Array.from(data);
    const bytes = Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength);
    const bvIdx = outDoc.bufferViews.push({
      buffer: 0,
      byteOffset: appendAligned(chunks, state, bytes),
      byteLength: bytes.length,
    }) - 1;
    const nextAcc = {
      bufferView: bvIdx,
      componentType: 5126,
      count: srcAcc.count,
      type: srcAcc.type,
    };
    if (srcAcc.min) nextAcc.min = [...srcAcc.min];
    if (srcAcc.max) nextAcc.max = [...srcAcc.max];
    const outIdx = outDoc.accessors.push(nextAcc) - 1;
    accCache.set(srcAccIdx, outIdx);
    return outIdx;
  };

  for (const anim of filteredDoc.animations) {
    const samplers = (anim.samplers || []).map((s) => ({
      input: cloneAnimAcc(s.input),
      interpolation: s.interpolation || "LINEAR",
      output: cloneAnimAcc(s.output),
    }));
    outDoc.animations.push({ name: anim.name, channels: anim.channels, samplers });
  }
  outDoc.buffers[0].byteLength = state.offset;
  writer({ doc: outDoc, bin: Buffer.concat(chunks) }).save(dstPath);
  return {
    animations: outDoc.animations.length,
    nodes: outDoc.nodes.length,
    sizeMb: fs.statSync(dstPath).size / 1048576,
  };
}

function main() {
  const haloAnimOut = "project/showcase/animations/halo_showcase_anims.glb";
  const naokiAnimOut = "project/showcase/animations/naoki_showcase_anims.glb";
  const naokiEval = JSON.parse(fs.readFileSync("project/showcase/animations/naoki_evaluasi_pilihan.json", "utf8"));
  const naokiDrop = new Set(naokiEval.drop || []);

  // Extract animation libraries BEFORE stripping source character GLBs.
  const popoSrc = "project/showcase/characters/popo/popo_showcase.glb";
  if (read(popoSrc).doc.animations?.length) {
    const res = extractAnimationsOnlyGlb(popoSrc, haloAnimOut);
    console.log(`[extract-halo] ${haloAnimOut} -> ${res.animations} anims, ${res.nodes} nodes (${res.sizeMb.toFixed(2)} MB)`);
  }

  const naokiSrc = "project/showcase/characters/naoki/naoki_remesh.glb";
  if (read(naokiSrc).doc.animations?.length) {
    const res = extractAnimationsOnlyGlb(naokiSrc, naokiAnimOut);
    console.log(`[extract-naoki] ${naokiAnimOut} -> ${res.animations} anims, ${res.nodes} nodes (${res.sizeMb.toFixed(2)} MB)`);
  }

  // Filter Naoki animation library to match Halo's pattern (drop evaluated `drop` clips).
  if (fs.existsSync(naokiAnimOut) && naokiDrop.size > 0) {
    const beforeCount = read(naokiAnimOut).doc.animations?.length || 0;
    const beforeMb = fs.statSync(naokiAnimOut).size / 1048576;
    if (beforeCount > 141) {
      const filteredRes = filterAnimationsOnlyGlb(naokiAnimOut, naokiAnimOut, (name) => !naokiDrop.has(name));
      console.log(`[filter-naoki] ${naokiAnimOut} ${beforeCount} (${beforeMb.toFixed(2)} MB) -> ${filteredRes.animations} anims (${filteredRes.sizeMb.toFixed(2)} MB)`);
    }
  }

  for (const cid of HALO_CATS) {
    const glbPath = path.join("project/showcase/characters", cid, `${cid}_showcase.glb`);
    const beforeMb = fs.statSync(glbPath).size / 1048576;
    const res = stripAnimationsFromGlb(glbPath);
    console.log(`[strip-halo] ${cid.padEnd(8)} ${beforeMb.toFixed(2)} MB -> ${res.sizeMb.toFixed(2)} MB (${res.animsRemaining} anims)`);
  }

  const naokiBeforeMb = fs.statSync(naokiSrc).size / 1048576;
  const naokiRes = stripAnimationsFromGlb(naokiSrc);
  console.log(`[strip-naoki] naoki_remesh.glb ${naokiBeforeMb.toFixed(2)} MB -> ${naokiRes.sizeMb.toFixed(2)} MB (${naokiRes.animsRemaining} anims)`);
}

if (process.argv[1] && (
    import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` ||
    process.argv[1].endsWith("separate_showcase_animations.mjs")
)) {
  main();
}
