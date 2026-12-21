/**
 * Build the showcase assets for the RAW (non-retargeted) Meshy download model:
 *   - `project/showcase/characters/naoki/naoki_meshy_raw.glb`
 *       Model persis hasil unduhan Meshy (mesh `Cute_Big_Head_Baby_Remeshed`,
 *       rig auto `SmartRigArmature` 34 tulang `mixamorig:*`, tekstur PNG) dengan
 *       animasi dibuang supaya model tetap "1-GLB tanpa animasi".
 *   - `project/showcase/animations/naoki_meshy_raw_anims.glb`
 *       Pustaka animasi-only untuk rig RAW 34 tulang:
 *       • 648 klip RAW gabungan dari 48 file unduhan batch (`downloads/`), tiap
 *         klip dinamai `MESHY_<clipKey>` supaya sama dengan nama aksi showcase
 *         yang sekarang (`meshy_manifest.json`). Nilai rotasi/posisi asli Meshy
 *         tidak diubah (tanpa retarget); track konstan yang sama dengan rest pose
 *         tulang dibuang agar file kecil.
 *       • 30 klip pack Mixamo (`AN_Mixamo_*`, sumber rig Naoki 31 tulang) dan
 *         10 klip pack Monster (`AN_Popo_kaiju_*` / `AN_Popo_dragon_*`, sumber
 *         rig Popo halo) yang di-retarget ke rig RAW lewat `retarget_raw_meshy.mjs`.
 *   - `project/showcase/animations/meshy_raw_manifest.json`
 *       Manifest penghubung (hash, jumlah klip, sumber per klip).
 *
 * Semua 48 GLB unduhan punya skeleton identik (nama, urutan, rest TRS), jadi
 * klip dari batch mana pun aman diputar pada model yang sama.
 *
 * Usage (from repo root):
 *   node rig-gambar/tools/build_meshy_raw_showcase.mjs
 *   node rig-gambar/tools/build_meshy_raw_showcase.mjs --dry-run
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { read, skeleton, writer } from "./ido-meshy/glb.mjs";
import { retargetClipToRig, MIXAMO_NAOKI_TO_RAW, MONSTER_HALO_TO_RAW } from "./retarget_raw_meshy.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const DOWNLOADS = path.join(HERE, "meshy-auto/downloads");
const INDEX_PATH = path.join(ROOT, "project/showcase/animations/meshy_downloads_index.json");
const MANIFEST_PATH = path.join(ROOT, "project/showcase/animations/meshy_manifest.json");
const SHOWCASE_MANIFEST_PATH = path.join(ROOT, "project/showcase/animations/showcase_all_manifest.json");
const OUT_MODEL = path.join(ROOT, "project/showcase/characters/naoki/naoki_meshy_raw.glb");
const OUT_ANIMS = path.join(ROOT, "project/showcase/animations/naoki_meshy_raw_anims.glb");
const OUT_MANIFEST = path.join(ROOT, "project/showcase/animations/meshy_raw_manifest.json");

// Pack tambahan yang di-retarget ke rig RAW (sumber: pustaka showcase lain).
const EXTRA_PACKS = [
  {
    pack: "mixamo",
    glb: path.join(ROOT, "project/showcase/animations/naoki_showcase_anims.glb"),
    manifestList: "naokiClips",
    mapping: MIXAMO_NAOKI_TO_RAW,
  },
  {
    pack: "monster",
    glb: path.join(ROOT, "project/showcase/animations/halo_showcase_anims.glb"),
    manifestList: "haloClips",
    mapping: MONSTER_HALO_TO_RAW,
  },
];

const REST_EPS = 1e-5;

function parseArgs(argv) {
  const opts = { dryRun: false };
  if (argv.includes("--dry-run")) opts.dryRun = true;
  else if (argv.length) throw new Error(`Argumen tidak dikenal: ${argv.join(" ")}`);
  return opts;
}

/** Drop accessors/bufferViews orphaned by removed animations and repack the BIN chunk.
 *  (Sama seperti compactAsset di `retarget_meshy_bulk.mjs`.) */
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

function trsOf(node) {
  return {
    t: node.translation || [0, 0, 0],
    r: node.rotation || [0, 0, 0, 1],
    s: node.scale || [1, 1, 1],
  };
}

function trsEqual(a, b, eps) {
  return a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= eps);
}

/** Klip track konstan = nilai rest tulang? Kalau ya, track boleh dibuang
 *  karena pose evaluasi Three.js akan jatuh ke transform rest node. */
function trackIsRedundantRest(values, frames, rest, comp) {
  for (let f = 0; f < frames; f++) {
    for (let c = 0; c < comp; c++) {
      if (Math.abs(values[f * comp + c] - rest[c]) > REST_EPS) return false;
    }
  }
  return true;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const t0 = Date.now();
  if (!fs.existsSync(INDEX_PATH)) {
    throw new Error(`Indeks unduhan hilang: ${INDEX_PATH}. Jalankan node rig-gambar/tools/meshy-auto/build_downloads_index.mjs dulu.`);
  }
  const index = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const showcaseManifest = JSON.parse(fs.readFileSync(SHOWCASE_MANIFEST_PATH, "utf8"));
  const manifestActions = new Set(manifest.naoki.clips.map((c) => c.action));
  const manifestByAction = new Map(manifest.naoki.clips.map((c) => [c.action, c]));

  // ---- 1. Peta aksi showcase -> (file unduhan, nama animasi RAW) ----------
  const sourceByAction = new Map(); // action -> { file, raw, label, builtin }
  const errors = [];
  for (const entry of index.files) {
    for (const clip of entry.clips) {
      if (!clip.action || sourceByAction.has(clip.action)) continue;
      sourceByAction.set(clip.action, {
        file: entry.file,
        raw: clip.name,
        label: clip.label || "",
        builtin: Boolean(clip.builtin),
      });
    }
  }
  for (const action of manifestActions) {
    if (!sourceByAction.has(action)) errors.push(`Aksi ${action} tidak ada di file unduhan mana pun`);
  }
  const extraActions = [...sourceByAction.keys()].filter((a) => !manifestActions.has(a));
  if (extraActions.length) errors.push(`Aksi di unduhan tidak ada di manifest: ${extraActions.join(", ")}`);
  if (errors.length) {
    for (const e of errors) console.error(`[error] ${e}`);
    throw new Error(`${errors.length} masalah pemetaan aksi; output tidak diubah.`);
  }
  console.log(`[raw] Pemetaan valid: ${sourceByAction.size} aksi MESHY_* dari ${index.files.length} file unduhan.`);
  if (opts.dryRun) {
    console.log("[raw] --dry-run: output tidak diubah.");
    return;
  }

  // ---- 2. Model RAW (b01) tanpa animasi ----------------------------------
  const baseFile = path.join(DOWNLOADS, index.defaultFile);
  if (!fs.existsSync(baseFile)) throw new Error(`File unduhan default hilang: ${baseFile}`);
  const base = read(baseFile);
  const { doc: bd, bin: bbin, array: barray } = base;

  // Validasi skeleton identik di semua file unduhan.
  const baseJoints = bd.skins[0].joints.map((i) => ({ name: bd.nodes[i].name, ...trsOf(bd.nodes[i]) }));
  const baseRoot = bd.nodes[bd.scenes[0].nodes[0]].name;
  for (const entry of index.files) {
    const file = path.join(DOWNLOADS, entry.file);
    if (!fs.existsSync(file)) throw new Error(`File unduhan hilang: ${entry.file}`);
    const src = read(file);
    const { doc } = src;
    if (doc.skins?.[0]?.joints?.length !== baseJoints.length) {
      throw new Error(`${entry.file}: jumlah joint ${doc.skins?.[0]?.joints?.length} != ${baseJoints.length}`);
    }
    if (doc.nodes[doc.scenes[0].nodes[0]].name !== baseRoot) {
      throw new Error(`${entry.file}: root node "${doc.nodes[doc.scenes[0].nodes[0]].name}" != "${baseRoot}"`);
    }
    for (let j = 0; j < baseJoints.length; j++) {
      const n = doc.nodes[doc.skins[0].joints[j]];
      const b = baseJoints[j];
      if (n.name !== b.name) throw new Error(`${entry.file}: joint ${j} "${n.name}" != "${b.name}"`);
      const trs = trsOf(n);
      if (!trsEqual(trs.t, b.t, REST_EPS) || !trsEqual(trs.r, b.r, REST_EPS) || !trsEqual(trs.s, b.s, REST_EPS)) {
        throw new Error(`${entry.file}: rest TRS joint "${b.name}" berbeda dari ${index.defaultFile}`);
      }
    }
  }
  console.log(`[raw] Skeleton ${baseJoints.length} tulang identik di ${index.files.length} file unduhan.`);

  // Model: buang animasi + compact, sisakan mesh/rig/tekstur persis unduhan.
  const modelAsset = { doc: JSON.parse(JSON.stringify(bd)), bin: bbin };
  modelAsset.doc.animations = [];
  compactAsset(modelAsset);
  modelAsset.doc.asset = {
    version: "2.0",
    generator: "puppet-aistudio build_meshy_raw_showcase (raw Meshy download)",
  };
  writer({ doc: modelAsset.doc, bin: modelAsset.bin }).save(OUT_MODEL);
  console.log(`[raw] Model: ${OUT_MODEL} (${(fs.statSync(OUT_MODEL).size / 1048576).toFixed(2)} MB, ${modelAsset.doc.animations.length} animasi)`);

  // ---- 3. Pustaka animasi RAW (648 klip, nama MESHY_*) --------------------
  const jointIndexInBase = new Map(bd.skins[0].joints.map((i, j) => [bd.nodes[i].name, j]));
  const meshNodeInBase = bd.nodes.findIndex((n) => n.mesh != null);

  // Dokumen pustaka: root + 34 tulang (tanpa mesh), hierarki & rest TRS dari b01.
  const animDoc = {
    asset: { version: "2.0", generator: "puppet-aistudio build_meshy_raw_showcase" },
    scene: 0,
    scenes: [{ name: "NaokiMeshyRawAnims", nodes: [0] }],
    nodes: [],
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
    animations: [],
  };
  const nodeIndexByBase = new Map(); // index GLB sumber -> index pustaka
  const rootNodeBase = bd.scenes[0].nodes[0];
  nodeIndexByBase.set(rootNodeBase, animDoc.nodes.length);
  animDoc.nodes.push({
    name: bd.nodes[rootNodeBase].name,
    ...(bd.nodes[rootNodeBase].translation ? { translation: [...bd.nodes[rootNodeBase].translation] } : {}),
    ...(bd.nodes[rootNodeBase].rotation ? { rotation: [...bd.nodes[rootNodeBase].rotation] } : {}),
    ...(bd.nodes[rootNodeBase].scale ? { scale: [...bd.nodes[rootNodeBase].scale] } : {}),
    children: [],
  });
  for (const j of bd.skins[0].joints) {
    const n = bd.nodes[j];
    nodeIndexByBase.set(j, animDoc.nodes.length);
    animDoc.nodes.push({
      name: n.name,
      ...(n.translation ? { translation: [...n.translation] } : {}),
      ...(n.rotation ? { rotation: [...n.rotation] } : {}),
      ...(n.scale ? { scale: [...n.scale] } : {}),
      children: [],
    });
  }
  // Pasangkan parent -> child untuk semua node tulang (termasuk tulang yang urutannya
  // terbalik di daftar skin, dan root mengambil semua anak non-mesh).
  for (let old = 0; old < bd.nodes.length; old++) {
    if (old === meshNodeInBase || !nodeIndexByBase.has(old)) continue;
    const parentOld = bd.nodes.findIndex((n) => (n.children || []).includes(old));
    const parentNew = nodeIndexByBase.get(parentOld);
    const childNew = nodeIndexByBase.get(old);
    if (parentNew != null && childNew != null) animDoc.nodes[parentNew].children.push(childNew);
  }
  const libIndexByName = new Map(animDoc.nodes.map((n, i) => [n.name, i]));

  const out = writer({ doc: animDoc, bin: Buffer.alloc(0) });
  const srcCache = new Map();
  const clips = [];
  let lastLog = Date.now();
  const orderedActions = manifest.naoki.clips.map((c) => c.action); // urutan showcase
  for (let n = 0; n < orderedActions.length; n++) {
    const action = orderedActions[n];
    const src = sourceByAction.get(action);
    const file = path.join(DOWNLOADS, src.file);
    let asset = srcCache.get(src.file);
    if (!asset) {
      asset = read(file);
      srcCache.set(src.file, asset);
    }
    const { doc, array } = asset;
    const anim = doc.animations.find((a) => a.name === src.raw);
    if (!anim) throw new Error(`Animasi "${src.raw}" hilang dari ${src.file}`);

    // Semua sampler harus berbagi waktu yang sama (Meshy: 1 input per klip).
    const inputArrays = new Set(anim.samplers.map((s) => array(s.input).join(",")));
    if (inputArrays.size !== 1) {
      throw new Error(`${src.file}/${src.raw}: ${inputArrays.size} array waktu berbeda, tak bisa digabung 1 input per klip`);
    }
    const times = Float32Array.from(array(anim.samplers[0].input));
    const frames = times.length;
    if (frames < 2 || !Number.isFinite(times[frames - 1]) || times[frames - 1] <= 0) {
      throw new Error(`${src.file}/${src.raw}: waktu tidak valid (${frames} frame)`);
    }

    const tracks = [];
    const emitted = new Set();
    for (const ch of anim.channels) {
      const nodeName = doc.nodes[ch.target.node].name;
      const jointIdx = jointIndexInBase.get(nodeName);
      if (jointIdx == null) continue; // node non-tulang (harusnya tidak ada)
      const key = `${nodeName}.${ch.target.path}`;
      if (emitted.has(key)) continue;
      emitted.add(key);
      const sampler = anim.samplers[ch.sampler];
      const values = Float32Array.from(array(sampler.output));
      const comp = ch.target.path === "rotation" ? 4 : 3;
      if (values.length !== frames * comp) {
        throw new Error(`${src.file}/${src.raw}: panjang data ${ch.target.path} ${nodeName} ${values.length} != ${frames}×${comp}`);
      }
      for (let i = 0; i < values.length; i++) {
        if (!Number.isFinite(values[i])) throw new Error(`${src.file}/${src.raw}: nilai non-finite pada ${key}`);
      }
      const nodeInLib = nodeIndexByBase.get(bd.skins[0].joints[jointIdx]);
      const rest = trsOf(bd.nodes[bd.skins[0].joints[jointIdx]]);
      if (ch.target.path !== "rotation") {
        const restValues = ch.target.path === "translation" ? rest.t : rest.s;
        if (trackIsRedundantRest(values, frames, restValues, comp)) continue; // sama dengan rest -> track dibuang
      }
      // Track konstan yang nilainya BEDA dari rest tetap disimpan penuh (bukan 1-key),
      // karena glTF mewajibkan jumlah output accessor == jumlah input (times) bersama.
      tracks.push({ index: nodeInLib, path: ch.target.path, data: values });
    }
    if (!tracks.some((t) => t.path === "rotation")) {
      throw new Error(`${src.file}/${src.raw}: tidak ada track rotasi`);
    }
    out.append(action, times, tracks);
    const dur = Number(times[frames - 1].toFixed(3));
    clips.push({
      action,
      raw: src.raw,
      label: src.label || manifestByAction.get(action)?.label || "",
      sourceFile: src.file,
      builtin: src.builtin || undefined,
      frames,
      durationSec: dur,
    });
    if (n === 0 || (n + 1) % 50 === 0 || Date.now() - lastLog > 15000 || n === orderedActions.length - 1) {
      lastLog = Date.now();
      console.log(`[raw] ${n + 1}/${orderedActions.length} ${action} (${frames}f, ${dur}s) — ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    }
  }

  // ---- 3b. Pack Mixamo & Monster di-retarget ke rig RAW -------------------
  const tgtRig = skeleton(base);
  const retargetedPacks = [];
  for (const cfg of EXTRA_PACKS) {
    const items = (showcaseManifest[cfg.manifestList] || []).filter((c) => c.pack === cfg.pack);
    if (!items.length) throw new Error(`Manifest showcase tidak punya klip pack "${cfg.pack}"`);
    if (!fs.existsSync(cfg.glb)) throw new Error(`Pustaka sumber pack ${cfg.pack} hilang: ${cfg.glb}`);
    const libAsset = read(cfg.glb);
    const srcRig = skeleton(libAsset);
    const packActions = [];
    for (const item of items) {
      const srcAnim = libAsset.doc.animations.find((a) => a.name === item.action);
      if (!srcAnim) throw new Error(`Animasi "${item.action}" (pack ${cfg.pack}) tidak ada di ${cfg.glb}`);
      const baked = retargetClipToRig(libAsset, srcAnim, srcRig, tgtRig, cfg.mapping, {
        detrendDrift: true,
        alignLimbs: true,
        targetName: item.action,
      });
      const tracks = baked.tracks.map((tr) => {
        const index = libIndexByName.get(tr.name);
        if (index == null) throw new Error(`Tulang target "${tr.name}" tidak ada di pustaka RAW`);
        const expected = baked.frames * (tr.path === "rotation" ? 4 : 3);
        if (tr.data.length !== expected) throw new Error(`${item.action} ${tr.path}: panjang data ${tr.data.length} != ${expected}`);
        for (let i = 0; i < tr.data.length; i++) {
          if (!Number.isFinite(tr.data[i])) throw new Error(`${item.action}: nilai non-finite pada ${tr.name}.${tr.path}`);
        }
        return { index, path: tr.path, data: tr.data };
      });
      out.append(item.action, baked.times, tracks);
      const entry = {
        action: item.action,
        raw: null,
        pack: cfg.pack,
        label: item.title || item.label || "",
        sourceFile: path.relative(ROOT, cfg.glb).replace(/\\/g, "/"),
        retargeted: true,
        frames: baked.frames,
        durationSec: baked.durationSec,
      };
      clips.push(entry);
      packActions.push(item.action);
      console.log(`[raw] +${cfg.pack} ${item.action} (${baked.frames}f, ${baked.durationSec}s)`);
    }
    retargetedPacks.push({
      pack: cfg.pack,
      count: packActions.length,
      library: `/${path.relative(ROOT, cfg.glb).replace(/\\/g, "/")}`,
      clips: packActions,
    });
    console.log(`[raw] Pack ${cfg.pack}: ${packActions.length} klip di-retarget ke rig Mixamo RAW.`);
  }

  const packCounts = {};
  for (const c of clips) {
    const key = c.pack || "meshy";
    packCounts[key] = (packCounts[key] || 0) + 1;
  }

  const tmp = `${OUT_ANIMS}.tmp`;
  fs.rmSync(tmp, { force: true });
  out.save(tmp);
  fs.renameSync(tmp, OUT_ANIMS);
  const sizeMb = (fs.statSync(OUT_ANIMS).size / 1048576).toFixed(2);
  console.log(`[raw] Animasi: ${OUT_ANIMS} (${sizeMb} MB, ${clips.length} klip)`);

  // ---- 4. Manifest --------------------------------------------------------
  const hash = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").slice(0, 12);
  const outManifest = {
    version: 1,
    modelGlb: "/project/showcase/characters/naoki/naoki_meshy_raw.glb",
    animsGlb: "/project/showcase/animations/naoki_meshy_raw_anims.glb",
    modelHash: hash(OUT_MODEL),
    animsHash: hash(OUT_ANIMS),
    source: "Meshy AI",
    license: "Meshy Pro + Mixamo + CC0 mesh2motion (lihat manifest showcase)",
    rig: {
      root: baseRoot,
      joints: baseJoints.length,
      bonePrefix: "mixamorig:",
      retargeted: false,
    },
    defaultClip: "MESHY_Idle",
    fps: 30,
    clipCount: clips.length,
    packCounts,
    retargetedPacks,
    clips,
  };
  fs.writeFileSync(OUT_MANIFEST, JSON.stringify(outManifest, null, 1) + "\n", "utf8");
  console.log(`[raw] Manifest: ${OUT_MANIFEST} (${clips.length} klip, hash ${outManifest.animsHash})`);
  console.log(`[raw] Selesai dalam ${((Date.now() - t0) / 1000).toFixed(1)}s.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
