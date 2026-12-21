/**
 * Bulk-retarget all 648 Meshy AI library animations for Naoki onto the
 * `ARM_Naoki` skeleton stored in `project/showcase/animations/naoki_showcase_anims.glb`.
 *
 * Sources come from the batch exports in `rig-gambar/tools/meshy-auto/downloads`
 * (47 batches × 14 + 1 repair GLB for the two clips dropped in batches 8 & 13).
 * Uses the same retarget math as `blender/tools/retarget_meshy.py` (world
 * rest-delta, limb alignment, 26°/10° hoodie arm abduction, in-place detrended
 * Hips translation) with the fast pure Node/Three.js port in
 * `retarget_meshy_js.mjs`.
 *
 * Existing `MESHY_*` clips in the target GLB are replaced by the freshly
 * retargeted 648 clips; all other animations (and the mouth morph track) are kept.
 * `project/showcase/animations/meshy_manifest.json` is rewritten to list all clips.
 *
 * Usage (from repo root):
 *   node rig-gambar/tools/retarget_meshy_bulk.mjs
 *   node rig-gambar/tools/retarget_meshy_bulk.mjs --dry-run
 *   node rig-gambar/tools/retarget_meshy_bulk.mjs --out <copy.glb> --manifest-out <copy.json>
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { read, skeleton, writer } from "./ido-meshy/glb.mjs";
import { retargetMeshyClipToNaoki } from "./retarget_meshy_js.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const MESHY_DIR = path.join(HERE, "meshy-auto");
const PLAN_PATH = path.join(MESHY_DIR, "state/plan.json");
const DOWNLOADS = path.join(MESHY_DIR, "downloads");
const TARGET = path.join(ROOT, "project/showcase/animations/naoki_showcase_anims.glb");
const MANIFEST = path.join(ROOT, "project/showcase/animations/meshy_manifest.json");
const SOURCE_FILE = "Meshy_AI_naoki_remesh_meshy_20261220_animate.glb";
const REPAIR_FILE = "naoki_meshy_repair_528-0.glb";
const BUILTINS = new Set(["Walking", "Running"]);

function parseArgs(argv) {
  const opts = { dryRun: false, abductDeg: 26, detrendDrift: true, out: TARGET, manifestOut: MANIFEST };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") opts.dryRun = true;
    else if (a === "--no-detrend") opts.detrendDrift = false;
    else if (a === "--abduct") opts.abductDeg = Number(argv[++i]);
    else if (a === "--out") opts.out = path.resolve(argv[++i]);
    else if (a === "--manifest-out") opts.manifestOut = path.resolve(argv[++i]);
    else throw new Error(`Argumen tidak dikenal: ${a}`);
  }
  if (!Number.isFinite(opts.abductDeg) || opts.abductDeg < 0) throw new Error("--abduct tidak valid");
  return opts;
}

function batchFileName(b) {
  return `naoki_meshy_b${String(b.batch).padStart(2, "0")}_${String(b.startIndex).padStart(3, "0")}-${String(b.endIndex).padStart(3, "0")}.glb`;
}

function slugClip(key) {
  return "meshy-" + key.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Match an expected clipKey against real animation names (handles Meshy's `_` prefix for leading digits). */
function findAnimationName(animNames, clipKey) {
  if (animNames.includes(clipKey)) return clipKey;
  if (animNames.includes(`_${clipKey}`)) return `_${clipKey}`;
  return null;
}

function buildSourcePlan(plan) {
  const cardsByKey = new Map(plan.cards.map((c) => [c.clipKey, c]));
  const batches = [...plan.batches].sort((a, b) => a.batch - b.batch);
  const sources = new Map(); // fileName -> { label, clipKeys, actual: Map<clipKey, animName>, names:Set }
  const errors = [];

  for (const b of batches) {
    const fileName = batchFileName(b);
    const file = path.join(DOWNLOADS, fileName);
    if (!fs.existsSync(file)) {
      errors.push(`File batch hilang: ${fileName}`);
      sources.set(fileName, { label: `b${b.batch}`, file, clipKeys: b.clipKeys, missing: b.clipKeys, extra: [] });
      continue;
    }
    const asset = read(file);
    const names = (asset.doc.animations || []).map((a) => a.name);
    const nameSet = new Set(names);
    const matched = new Map();
    const missing = [];
    for (const key of b.clipKeys) {
      if (BUILTINS.has(key) && nameSet.has(key)) {
        matched.set(key, key);
        continue;
      }
      const found = findAnimationName(names, key);
      if (found) matched.set(key, found);
      else missing.push(key);
    }
    const used = new Set(matched.values());
    const extra = names.filter((n) => !used.has(n) && !BUILTINS.has(n));
    sources.set(fileName, { label: `b${b.batch}`, file, clipKeys: b.clipKeys, matched, missing, extra, names, fileName });
  }

  // Repair GLB supplies clips dropped from their home batch exports (b8 Walk_Left_with_Gun, b13 Idle).
  const repairFile = path.join(DOWNLOADS, REPAIR_FILE);
  if (!fs.existsSync(repairFile)) {
    errors.push(`File repair hilang: ${REPAIR_FILE}`);
  } else {
    const asset = read(repairFile);
    const names = (asset.doc.animations || []).map((a) => a.name);
    const expected = new Set();
    for (const b of batches) {
      const src = sources.get(batchFileName(b));
      if (src?.missing?.length) for (const k of src.missing) expected.add(k);
    }
    const matched = new Map();
    const missing = [];
    for (const key of expected) {
      const found = findAnimationName(names, key);
      if (found) matched.set(key, found);
      else missing.push(key);
    }
    const used = new Set(matched.values());
    const extra = names.filter((n) => !used.has(n) && !BUILTINS.has(n));
    sources.set(REPAIR_FILE, { label: "repair", file: repairFile, clipKeys: [...expected], matched, missing, extra, names, fileName: REPAIR_FILE });
  }

  // Build the ordered job list from plan clipKeys; missing home-batch clips fall back to repair.
  const jobs = [];
  const seen = new Set();
  const repairSrc = sources.get(REPAIR_FILE);
  for (const b of batches) {
    const fileName = batchFileName(b);
    const src = sources.get(fileName);
    for (const key of b.clipKeys) {
      if (seen.has(key)) { errors.push(`clipKey ganda di plan: ${key}`); continue; }
      seen.add(key);
      let from = src;
      let animName = src?.matched?.get(key) || null;
      if (!animName && repairSrc?.matched?.has(key)) {
        from = repairSrc;
        animName = repairSrc.matched.get(key);
      }
      if (!animName) {
        errors.push(`Klip "${key}" (batch ${b.batch}) tidak ada di ${fileName} maupun ${REPAIR_FILE}`);
        continue;
      }
      jobs.push({ clipKey: key, card: cardsByKey.get(key), file: from.file, fileName: from.fileName, animName });
    }
  }
  if (seen.size !== plan.cards.length) errors.push(`Jumlah clipKey plan ${plan.cards.length}, terkumpul ${seen.size}`);

  // Report anomalies.
  for (const src of sources.values()) {
    if (src.missing?.length) {
      // Missing home-batch clips are only acceptable if the repair GLB supplies them.
      const unresolved = src.missing.filter((k) => !repairSrc?.matched?.has(k));
      if (unresolved.length && src.fileName !== REPAIR_FILE) errors.push(`${src.fileName}: klip hilang ${unresolved.join(", ")}`);
      else if (src.fileName !== REPAIR_FILE) console.log(`[repair-fallback] ${src.fileName}: ${src.missing.join(", ")} diambil dari ${REPAIR_FILE}`);
    }
    if (src.extra?.length) errors.push(`${src.fileName}: animasi tak terduga ${src.extra.join(", ")}`);
  }
  if (repairSrc?.missing?.length) errors.push(`${REPAIR_FILE}: klip repair hilang ${repairSrc.missing.join(", ")}`);
  if (repairSrc?.extra?.length) errors.push(`${REPAIR_FILE}: animasi tak terduga ${repairSrc.extra.join(", ")}`);

  return { jobs, errors, sources };
}

/** Drop accessors/bufferViews orphaned by removed animations and repack the BIN chunk. */
function compactAsset(asset) {
  const { doc, bin } = asset;
  const usedAccessors = new Set();
  const addAcc = (i) => { if (Number.isInteger(i)) usedAccessors.add(i); };
  for (const a of doc.animations || []) {
    for (const s of a.samplers || []) {
      addAcc(s.input);
      addAcc(s.output);
    }
  }
  for (const m of doc.meshes || []) {
    for (const p of m.primitives || []) {
      if (p.indices != null) addAcc(p.indices);
      for (const v of Object.values(p.attributes || {})) addAcc(v);
      for (const t of p.targets || []) for (const v of Object.values(t)) addAcc(v);
    }
  }
  for (const s of doc.skins || []) {
    if (s.inverseBindMatrices != null) addAcc(s.inverseBindMatrices);
  }
  const accRemap = new Map();
  const newAccessors = [];
  (doc.accessors || []).forEach((acc, oldIndex) => {
    if (!usedAccessors.has(oldIndex)) return;
    accRemap.set(oldIndex, newAccessors.length);
    newAccessors.push(acc);
  });

  const usedViews = new Set();
  const addView = (i) => { if (Number.isInteger(i)) usedViews.add(i); };
  for (const acc of newAccessors) {
    addView(acc.bufferView);
    if (acc.sparse) {
      addView(acc.sparse.indices?.bufferView);
      addView(acc.sparse.values?.bufferView);
    }
  }
  for (const img of doc.images || []) addView(img.bufferView);

  const viewRemap = new Map();
  const newViews = [];
  const chunks = [];
  let offset = 0;
  (doc.bufferViews || []).forEach((bv, oldIndex) => {
    if (!usedViews.has(oldIndex)) return;
    const start = (bv.byteOffset || 0) + (doc.buffers?.[bv.buffer || 0]?.byteOffset || 0);
    const data = bin.subarray(start, start + bv.byteLength);
    const pad = (4 - (offset % 4)) % 4;
    if (pad) {
      chunks.push(Buffer.alloc(pad));
      offset += pad;
    }
    const copy = { ...bv, buffer: 0, byteOffset: offset };
    chunks.push(Buffer.from(data));
    offset += bv.byteLength;
    viewRemap.set(oldIndex, newViews.length);
    newViews.push(copy);
  });

  for (const acc of newAccessors) {
    if (acc.bufferView != null) acc.bufferView = viewRemap.get(acc.bufferView);
    if (acc.sparse) {
      if (acc.sparse.indices?.bufferView != null) acc.sparse.indices.bufferView = viewRemap.get(acc.sparse.indices.bufferView);
      if (acc.sparse.values?.bufferView != null) acc.sparse.values.bufferView = viewRemap.get(acc.sparse.values.bufferView);
    }
  }
  for (const m of doc.meshes || []) {
    for (const p of m.primitives || []) {
      if (p.indices != null) p.indices = accRemap.get(p.indices);
      if (p.attributes) for (const k of Object.keys(p.attributes)) p.attributes[k] = accRemap.get(p.attributes[k]);
      if (p.targets) for (const t of p.targets) for (const k of Object.keys(t)) t[k] = accRemap.get(t[k]);
    }
  }
  for (const s of doc.skins || []) {
    if (s.inverseBindMatrices != null) s.inverseBindMatrices = accRemap.get(s.inverseBindMatrices);
  }
  for (const a of doc.animations || []) {
    for (const s of a.samplers || []) {
      s.input = accRemap.get(s.input);
      s.output = accRemap.get(s.output);
    }
  }
  for (const img of doc.images || []) {
    if (img.bufferView != null) img.bufferView = viewRemap.get(img.bufferView);
  }
  doc.accessors = newAccessors;
  doc.bufferViews = newViews;
  doc.buffers = [{ byteLength: offset }];
  asset.bin = Buffer.concat(chunks);
  return asset;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const t0 = Date.now();
  const plan = JSON.parse(fs.readFileSync(PLAN_PATH, "utf8"));
  console.log(`[retarget] Plan: ${plan.batches.length} batch, ${plan.cards.length} clipKey`);
  const { jobs, errors, sources } = buildSourcePlan(plan);
  if (errors.length) {
    for (const e of errors) console.error(`[error] ${e}`);
    throw new Error(`${errors.length} masalah sumber; target tidak diubah.`);
  }
  console.log(`[retarget] Sumber valid: ${sources.size} GLB, ${jobs.length} klip siap diretarget.`);
  console.log(`[retarget] Opsi: abductDeg=${opts.abductDeg}, detrendDrift=${opts.detrendDrift}`);
  if (opts.dryRun) {
    console.log("[retarget] --dry-run: target tidak diubah.");
    return;
  }

  const tgtAsset = read(opts.out);
  const tgtRig = skeleton(tgtAsset);
  const beforeNames = (tgtAsset.doc.animations || []).map((a) => a.name);
  const keepCount = beforeNames.filter((n) => !n.startsWith("MESHY_")).length;
  tgtAsset.doc.animations = (tgtAsset.doc.animations || []).filter((a) => !a.name.startsWith("MESHY_"));
  compactAsset(tgtAsset);
  const existing = new Set(tgtAsset.doc.animations.map((a) => a.name));

  const out = writer(tgtAsset);
  const clips = [];
  const added = new Set();
  const srcCache = new Map();
  const failed = [];
  let lastLog = Date.now();

  for (let n = 0; n < jobs.length; n++) {
    const job = jobs[n];
    try {
      let srcAsset = srcCache.get(job.file);
      if (!srcAsset) {
        srcAsset = read(job.file);
        srcCache.set(job.file, srcAsset);
      }
      const srcAnim = srcAsset.doc.animations.find((a) => a.name === job.animName);
      if (!srcAnim) throw new Error(`animasi "${job.animName}" hilang dari ${job.fileName}`);
      const baked = retargetMeshyClipToNaoki(srcAsset, srcAnim, tgtRig, {
        prefix: "MESHY_",
        abductDeg: opts.abductDeg,
        detrendDrift: opts.detrendDrift,
      });
      const outName = `MESHY_${job.clipKey}`;
      baked.name = outName;
      if (existing.has(outName) || added.has(outName)) throw new Error(`nama output ganda: ${outName}`);
      // Validate finite data before adding.
      for (const tr of baked.tracks) {
        for (let i = 0; i < tr.data.length; i++) {
          if (!Number.isFinite(tr.data[i])) throw new Error(`nilai non-finite pada ${baked.name} track ${tr.path}`);
        }
      }
      out.append(baked.name, baked.times, baked.tracks);
      added.add(outName);
      const card = job.card;
      const label = `${card?.name || job.clipKey} (Meshy AI)`;
      clips.push({
        action: outName,
        clip: slugClip(job.clipKey),
        label,
        frames: baked.frames,
        durationSec: baked.durationSec,
        source: "Meshy AI",
      });
      if (n === 0 || (n + 1) % 25 === 0 || Date.now() - lastLog > 15000 || n === jobs.length - 1) {
        lastLog = Date.now();
        console.log(`[retarget] ${n + 1}/${jobs.length} ${outName} (${baked.frames}f, ${baked.durationSec}s) — ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      }
    } catch (e) {
      failed.push({ clipKey: job.clipKey, error: String(e?.message || e) });
      console.error(`[retarget] GAGAL ${job.clipKey}: ${e?.message || e}`);
    }
  }
  if (failed.length) {
    for (const f of failed) console.error(`[error] ${f.clipKey}: ${f.error}`);
    throw new Error(`${failed.length} klip gagal diretarget; target tidak diubah.`);
  }

  const allNames = tgtAsset.doc.animations.map((a) => a.name);
  if (new Set(allNames).size !== allNames.length) throw new Error("Nama animasi ganda di target.");
  const expectedTotal = keepCount + jobs.length;
  if (allNames.length !== expectedTotal) throw new Error(`Jumlah animasi target ${allNames.length}, harap ${expectedTotal}.`);

  const tmp = `${opts.out}.tmp`;
  fs.rmSync(tmp, { force: true });
  out.save(tmp);
  fs.renameSync(tmp, opts.out);
  const sizeMb = fs.statSync(opts.out).size / 1048576;
  const glbHash = crypto.createHash("sha256").update(fs.readFileSync(opts.out)).digest("hex").slice(0, 12);
  console.log(`[retarget] Tersimpan: ${opts.out} (${sizeMb.toFixed(2)} MB) — ${keepCount} lama + ${jobs.length} MESHY = ${allNames.length} animasi`);

  const manifest = {
    naoki: {
      glb: "/project/showcase/animations/naoki_showcase_anims.glb",
      glbHash,
      source: "Meshy AI",
      sourceFile: SOURCE_FILE,
      license: "Meshy Pro (commercial output; not CC0)",
      fps: 30,
      clips,
      failed: [],
    },
  };
  fs.mkdirSync(path.dirname(opts.manifestOut), { recursive: true });
  fs.writeFileSync(opts.manifestOut, JSON.stringify(manifest, null, 1) + "\n", "utf8");
  console.log(`[retarget] Manifest: ${opts.manifestOut} (${clips.length} klip, hash ${glbHash})`);
  console.log(`[retarget] Selesai dalam ${((Date.now() - t0) / 1000).toFixed(1)}s.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
