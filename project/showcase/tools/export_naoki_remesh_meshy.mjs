/**
 * Export a clean, single-character, Meshy-compatible GLB from
 * `project/showcase/characters/naoki/naoki_remesh.glb` ->
 * `project/showcase/characters/naoki/naoki_remesh_meshy.glb`:
 *   - Keeps only `Cute_Big_Head_Baby_Remeshed` (1 mesh) + `NaokiMeshySkin` (1 rig, 31 bones)
 *   - Drops partner Ido (`NaokiPartnerIdo`), duplicate `ARM_Naoki`, 94 flat/donor parts, and all animations
 *   - Decodes `image/webp` PBR maps to `image/png` via headless Chrome canvas
 *   - Bakes `KHR_texture_transform` directly into `TEXCOORD_0` so zero glTF extensions are required
 *
 * Usage:
 *   node rig-gambar/tools/export_naoki_remesh_meshy.mjs
 */

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { read, writer } from "./ido-meshy/glb.mjs";

function chromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/opt/google/chrome/chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  const bin = candidates.find((p) => p && fs.existsSync(p));
  if (!bin) throw new Error("Chrome tidak ditemukan untuk konversi WebP -> PNG.");
  return bin;
}

async function decodeWebpBuffersToPng(webpBuffers) {
  const inputs = webpBuffers.map((b) => Buffer.from(b).toString("base64"));
  let resolveDone;
  let rejectDone;
  const donePromise = new Promise((res, rej) => {
    resolveDone = res;
    rejectDone = rej;
  });

  const html = `<!doctype html><script>(async()=>{
    try {
      const inputs = ${JSON.stringify(inputs)};
      const out = [];
      for (const b64 of inputs) {
        const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const bmp = await createImageBitmap(new Blob([bin], { type: "image/webp" }));
        const c = document.createElement("canvas");
        c.width = bmp.width; c.height = bmp.height;
        c.getContext("2d").drawImage(bmp, 0, 0);
        bmp.close();
        out.push(c.toDataURL("image/png").split(",")[1]);
      }
      await fetch("/done", { method: "POST", body: JSON.stringify({ ok: true, out }) });
    } catch (e) {
      await fetch("/done", { method: "POST", body: JSON.stringify({ ok: false, error: String(e) }) });
    }
  })();</script>`;

  const server = http.createServer((req, res) => {
    if (req.url === "/done" && req.method === "POST") {
      const body = [];
      req.on("data", (d) => body.push(d));
      req.on("end", () => {
        res.end("ok");
        try {
          const parsed = JSON.parse(Buffer.concat(body).toString("utf8"));
          if (parsed.ok) resolveDone(parsed.out.map((b64) => Buffer.from(b64, "base64")));
          else rejectDone(new Error(parsed.error));
        } catch (err) {
          rejectDone(err);
        }
      });
      return;
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(html);
  });

  await new Promise((res) => server.listen(0, "127.0.0.1", res));
  const { port } = server.address();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "naoki-webp-png-"));
  const chrome = spawn(chromeBinary(), [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    `--user-data-dir=${userDataDir}`,
    `http://127.0.0.1:${port}/`,
  ], { stdio: "ignore" });

  const timer = setTimeout(() => rejectDone(new Error("WebP->PNG Chrome timeout")), 20000);
  try {
    return await donePromise;
  } finally {
    clearTimeout(timer);
    chrome.kill();
    server.close();
    await new Promise((res) => {
      chrome.once("exit", res);
      setTimeout(res, 600);
    });
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

function appendAligned(chunks, state, bytes) {
  const byteOffset = state.offset;
  const pad = (4 - (bytes.length % 4)) % 4;
  chunks.push(bytes);
  if (pad) chunks.push(Buffer.alloc(pad));
  state.offset += bytes.length + pad;
  return byteOffset;
}

function buildParentMap(doc) {
  const parentOf = new Map();
  for (let i = 0; i < (doc.nodes || []).length; i++) {
    for (const c of doc.nodes[i].children || []) parentOf.set(c, i);
  }
  return parentOf;
}

export async function exportNaokiRemeshMeshy(
  srcPath = "project/showcase/characters/naoki/naoki_remesh.glb",
  dstPath = "project/showcase/characters/naoki/naoki_remesh_meshy.glb",
) {
  const src = read(srcPath);
  const { doc, bin } = src;

  const bodyNodeIdx = doc.nodes.findIndex((n) => n.name === "NaokiMeshyBody");
  if (bodyNodeIdx < 0) throw new Error("NaokiMeshyBody tidak ditemukan di " + srcPath);
  const bodyNode = doc.nodes[bodyNodeIdx];
  const srcMesh = doc.meshes[bodyNode.mesh];
  const srcPrim = srcMesh.primitives[0];
  const srcMat = doc.materials[srcPrim.material];
  const srcSkinIdx = bodyNode.skin;
  const srcSkin = doc.skins[srcSkinIdx];

  // Collect PBR texture entries & convert embedded WebP -> PNG.
  const texSlots = [
    { name: "baseColor", info: srcMat.pbrMetallicRoughness?.baseColorTexture },
    { name: "metallicRoughness", info: srcMat.pbrMetallicRoughness?.metallicRoughnessTexture },
    { name: "normal", info: srcMat.normalTexture },
  ].filter((s) => s.info && Number.isInteger(s.info.index));

  const slotWebpBuffers = [];
  const slotImgMeta = [];
  for (const slot of texSlots) {
    const tex = doc.textures[slot.info.index];
    const imgIdx = tex?.extensions?.EXT_texture_webp?.source ?? tex?.source;
    const img = doc.images[imgIdx];
    const bv = doc.bufferViews[img.bufferView];
    const raw = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    slotWebpBuffers.push({ mime: img.mimeType, raw });
    slotImgMeta.push({ slot, tex, img });
  }

  const webpIdxs = slotWebpBuffers
    .map((x, i) => (x.mime === "image/webp" ? i : -1))
    .filter((i) => i >= 0);
  const pngFromWebp = webpIdxs.length
    ? await decodeWebpBuffersToPng(webpIdxs.map((i) => slotWebpBuffers[i].raw))
    : [];
  const pngMap = new Map(webpIdxs.map((idx, pos) => [idx, pngFromWebp[pos]]));

  // Build minimal standalone glTF 2.0 document (0 extensions, 1 mesh, 1 skin, 0 animations).
  const parentOf = buildParentMap(doc);
  const keptNodeSet = new Set([bodyNodeIdx]);
  for (const j of srcSkin.joints || []) {
    let cur = j;
    while (cur !== undefined && !keptNodeSet.has(cur)) {
      keptNodeSet.add(cur);
      cur = parentOf.get(cur);
    }
  }
  if (Number.isInteger(srcSkin.skeleton)) {
    let cur = srcSkin.skeleton;
    while (cur !== undefined && !keptNodeSet.has(cur)) {
      keptNodeSet.add(cur);
      cur = parentOf.get(cur);
    }
  }

  const outDoc = {
    asset: { version: "2.0", generator: "puppet-aistudio export_naoki_remesh_meshy" },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    skins: [],
    meshes: [],
    materials: [],
    textures: [],
    samplers: [],
    images: [],
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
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
    const children = (doc.nodes[oldIdx].children || [])
      .filter((c) => oldToNewNode.has(c))
      .map((c) => oldToNewNode.get(c));
    if (children.length) outDoc.nodes[oldToNewNode.get(oldIdx)].children = children;
  }

  const sceneRoots = new Set(doc.scenes?.[doc.scene ?? 0]?.nodes || []);
  for (const oldIdx of orderedNodes) {
    if (!keptNodeSet.has(parentOf.get(oldIdx)) || sceneRoots.has(oldIdx)) {
      outDoc.scenes[0].nodes.push(oldToNewNode.get(oldIdx));
    }
  }

  const addBufferAccessor = (typedArray, type, componentType, includeBounds = false) => {
    const bytes = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const bvIdx = outDoc.bufferViews.push({
      buffer: 0,
      byteOffset: appendAligned(chunks, state, bytes),
      byteLength: bytes.length,
    }) - 1;
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
    const acc = {
      bufferView: bvIdx,
      componentType,
      count: typedArray.length / width,
      type,
    };
    if (includeBounds && width <= 4) {
      const min = Array(width).fill(Infinity);
      const max = Array(width).fill(-Infinity);
      for (let i = 0; i < typedArray.length; i += width) {
        for (let k = 0; k < width; k++) {
          if (typedArray[i + k] < min[k]) min[k] = typedArray[i + k];
          if (typedArray[i + k] > max[k]) max[k] = typedArray[i + k];
        }
      }
      acc.min = min;
      acc.max = max;
    }
    return outDoc.accessors.push(acc) - 1;
  };

  // Copy mesh attributes, baking KHR_texture_transform into TEXCOORD_0 so zero extensions remain.
  const uvXform = srcMat.pbrMetallicRoughness?.baseColorTexture?.extensions?.KHR_texture_transform
    || srcMat.normalTexture?.extensions?.KHR_texture_transform;
  const attrs = {};
  for (const [key, accIdx] of Object.entries(srcPrim.attributes || {})) {
    const srcAcc = doc.accessors[accIdx];
    let arr = src.array(accIdx);
    let comp = srcAcc.componentType;
    if (key === "TEXCOORD_0" && uvXform) {
      const ox = uvXform.offset?.[0] ?? 0;
      const oy = uvXform.offset?.[1] ?? 0;
      const sx = uvXform.scale?.[0] ?? 1;
      const sy = uvXform.scale?.[1] ?? 1;
      const baked = new Float32Array(arr.length);
      for (let i = 0; i < arr.length; i += 2) {
        baked[i] = arr[i] * sx + ox;
        baked[i + 1] = arr[i + 1] * sy + oy;
      }
      arr = baked;
      comp = 5126;
    }
    attrs[key] = addBufferAccessor(arr, srcAcc.type, comp, key === "POSITION");
  }

  const indAcc = doc.accessors[srcPrim.indices];
  const indices = addBufferAccessor(src.array(srcPrim.indices), indAcc.type, indAcc.componentType, false);

  // Copy PNG textures & build clean core glTF PBR material.
  const samplerIdx = outDoc.samplers.push({
    magFilter: 9729,
    minFilter: 9987,
    wrapS: 10497,
    wrapT: 10497,
  }) - 1;

  const texIndexBySlot = {};
  for (let i = 0; i < texSlots.length; i++) {
    const { slot } = slotImgMeta[i];
    const pngBuf = pngMap.has(i) ? pngMap.get(i) : Buffer.from(slotWebpBuffers[i].raw);
    const bvIdx = outDoc.bufferViews.push({
      buffer: 0,
      byteOffset: appendAligned(chunks, state, pngBuf),
      byteLength: pngBuf.byteLength,
    }) - 1;
    const imgIdx = outDoc.images.push({
      name: `naoki_${slot.name}`,
      mimeType: "image/png",
      bufferView: bvIdx,
    }) - 1;
    const texIdx = outDoc.textures.push({
      sampler: samplerIdx,
      source: imgIdx,
    }) - 1;
    texIndexBySlot[slot.name] = texIdx;
  }

  const outMat = {
    name: "Naoki_Material",
    doubleSided: Boolean(srcMat.doubleSided),
    pbrMetallicRoughness: {
      metallicFactor: srcMat.pbrMetallicRoughness?.metallicFactor ?? 1,
      roughnessFactor: srcMat.pbrMetallicRoughness?.roughnessFactor ?? 1,
    },
  };
  if (texIndexBySlot.baseColor !== undefined) {
    outMat.pbrMetallicRoughness.baseColorTexture = { index: texIndexBySlot.baseColor };
  }
  if (texIndexBySlot.metallicRoughness !== undefined) {
    outMat.pbrMetallicRoughness.metallicRoughnessTexture = { index: texIndexBySlot.metallicRoughness };
  }
  if (texIndexBySlot.normal !== undefined) {
    outMat.normalTexture = { index: texIndexBySlot.normal };
  }
  const matIdx = outDoc.materials.push(outMat) - 1;

  const meshIdx = outDoc.meshes.push({
    name: srcMesh.name || "Naoki_Remesh",
    primitives: [{ attributes: attrs, indices, material: matIdx }],
  }) - 1;

  const ibmAcc = doc.accessors[srcSkin.inverseBindMatrices];
  const ibmOut = addBufferAccessor(src.array(srcSkin.inverseBindMatrices), ibmAcc.type, ibmAcc.componentType, false);
  const skinIdx = outDoc.skins.push({
    name: srcSkin.name || "NaokiSkin",
    joints: srcSkin.joints.map((j) => oldToNewNode.get(j)),
    inverseBindMatrices: ibmOut,
    ...(Number.isInteger(srcSkin.skeleton) ? { skeleton: oldToNewNode.get(srcSkin.skeleton) } : {}),
  }) - 1;

  const newBodyNode = outDoc.nodes[oldToNewNode.get(bodyNodeIdx)];
  newBodyNode.mesh = meshIdx;
  newBodyNode.skin = skinIdx;

  outDoc.buffers[0].byteLength = state.offset;
  writer({ doc: outDoc, bin: Buffer.concat(chunks) }).save(dstPath);
  return {
    sizeMb: fs.statSync(dstPath).size / 1048576,
    meshes: outDoc.meshes.length,
    skins: outDoc.skins.length,
    joints: outDoc.skins[0].joints.length,
    images: outDoc.images.map((i) => i.mimeType),
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` ||
    process.argv[1]?.endsWith("export_naoki_remesh_meshy.mjs")) {
  const res = await exportNaokiRemeshMeshy();
  console.log("[naoki-meshy-clean]", res);
}
