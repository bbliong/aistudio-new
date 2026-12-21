/**
 * Merge skeletal animations from one or more animation-only GLBs into the
 * separated shared animation-only libraries (`halo_showcase_anims.glb` and
 * `naoki_showcase_anims.glb`), keeping character model GLBs animation-free.
 *
 * Usage:
 *   node rig-gambar/tools/merge_showcase_glbs.mjs --halo-src scratch/halo_276_clips.glb
 *   node rig-gambar/tools/merge_showcase_glbs.mjs --naoki
 */

import fs from "node:fs";
import path from "node:path";
import { read, writer } from "./ido-meshy/glb.mjs";

const ALL_HALO_CATS = [
  "popo", "bambang", "belang", "bobol", "cupi",
  "ido", "ireng", "pobi", "pobo", "poncat", "pontu",
];

function jointNameMap(doc) {
  const map = new Map();
  const skin = doc.skins?.[0];
  if (!skin) throw new Error("Target GLB missing skins[0]");
  for (const idx of skin.joints) {
    const name = doc.nodes[idx]?.name;
    if (name && !map.has(name)) map.set(name, idx);
  }
  return map;
}

function appendBytes(parts, state, bytes) {
  const byteOffset = state.offset;
  const pad = (4 - (bytes.length % 4)) % 4;
  parts.push(Buffer.from(bytes));
  if (pad) parts.push(Buffer.alloc(pad));
  state.offset += bytes.length + pad;
  return byteOffset;
}

function cloneAccessor(src, accIndex, doc, parts, state) {
  const srcAcc = src.doc.accessors[accIndex];
  const raw = src.array(accIndex);
  const bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  const byteOffset = appendBytes(parts, state, bytes);
  const bvIndex = doc.bufferViews.push({
    buffer: 0,
    byteOffset,
    byteLength: bytes.length,
  }) - 1;
  const nextAcc = {
    bufferView: bvIndex,
    componentType: srcAcc.componentType,
    count: srcAcc.count,
    type: srcAcc.type,
  };
  if (srcAcc.min) nextAcc.min = [...srcAcc.min];
  if (srcAcc.max) nextAcc.max = [...srcAcc.max];
  if (srcAcc.normalized) nextAcc.normalized = true;
  return doc.accessors.push(nextAcc) - 1;
}

/**
 * Strip existing animations from a glTF document when replacing cleanly,
 * keeping geometry, textures, skins, and morph targets untouched.
 */
function clearAnimations(doc) {
  doc.animations = [];
}

function mergeAnimationsIntoTarget(targetPath, sourceSpecs, { replace = false } = {}) {
  const dst = read(targetPath);
  const doc = dst.doc;
  const parts = [dst.bin];
  const state = { offset: dst.bin.length };
  const dstJoints = jointNameMap(doc);

  if (replace) clearAnimations(doc);
  doc.animations ||= [];
  const seen = new Set(doc.animations.map((a) => a.name));

  let added = 0;
  for (const { file, filter } of sourceSpecs) {
    const src = read(file);
    for (const anim of src.doc.animations || []) {
      if (filter && !filter(anim.name)) continue;
      if (seen.has(anim.name)) continue;

      const samplerCache = new Map();
      const mapSampler = (idx) => {
        if (samplerCache.has(idx)) return samplerCache.get(idx);
        const s = anim.samplers[idx];
        const next = {
          input: cloneAccessor(src, s.input, doc, parts, state),
          interpolation: s.interpolation || "LINEAR",
          output: cloneAccessor(src, s.output, doc, parts, state),
        };
        const outIdx = samplers.push(next) - 1;
        samplerCache.set(idx, outIdx);
        return outIdx;
      };

      const samplers = [];
      const channels = [];
      for (const ch of anim.channels || []) {
        if (ch.target.node === undefined) continue;
        const bname = src.doc.nodes[ch.target.node]?.name;
        const dstNode = bname ? dstJoints.get(bname) : undefined;
        if (dstNode === undefined) continue;
        channels.push({
          sampler: mapSampler(ch.sampler),
          target: { node: dstNode, path: ch.target.path },
        });
      }
      if (!channels.length) continue;

      doc.animations.push({ name: anim.name, channels, samplers });
      seen.add(anim.name);
      added++;
    }
  }

  writer({ doc, bin: Buffer.concat(parts) }).save(targetPath);
  return { total: doc.animations.length, added, sizeMb: fs.statSync(targetPath).size / 1024 / 1024 };
}

function main() {
  const args = process.argv.slice(2);
  const arg = (k, d = null) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);

  const haloSrc = arg("--halo-src");
  if (haloSrc) {
    const target = "project/showcase/animations/halo_showcase_anims.glb";
    const res = mergeAnimationsIntoTarget(target, [{ file: haloSrc }], { replace: true });
    console.log(`[merge-halo] ${target} -> ${res.total} anims (${res.sizeMb.toFixed(2)} MB)`);
  }

  if (args.includes("--naoki")) {
    const target = "project/showcase/animations/naoki_showcase_anims.glb";
    const sources = [
      { file: "project/showcase/animations/katalog200_naoki_b.glb" },
      { file: "project/showcase/animations/katalog200_naoki_d.glb" },
      { file: "project/showcase/animations/mesh2motion_naoki.glb" },
      { file: "project/showcase/animations/mixamo_naoki.glb" },
      { file: "project/showcase/animations/actorcore_naoki.glb" },
      { file: "shared/archive/animations/meshy_naoki.glb" },
    ];
    const res = mergeAnimationsIntoTarget(target, sources, { replace: false });
    console.log(`[merge-naoki] ${target} -> ${res.total} anims (+${res.added} added, ${res.sizeMb.toFixed(2)} MB)`);
  }
}

main();
