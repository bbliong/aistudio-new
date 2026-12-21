#!/usr/bin/env node
// Builds a small JSON index for the raw Meshy download review page
// (rig-gambar/naoki-meshy-raw.html) from the batch GLBs in downloads/.
// Usage: node build_downloads_index.mjs [--out <path>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const DOWNLOADS = path.join(HERE, 'downloads');
const MANIFEST = path.join(REPO_ROOT, 'project', 'showcase', 'animations', 'meshy_manifest.json');
const PLAN = path.join(HERE, 'state', 'plan.json');
const OUT = path.join(REPO_ROOT, 'project', 'showcase', 'animations', 'meshy_downloads_index.json');
const BASE_URL = '/tools/meshy-auto/downloads';
const BUILTIN = new Set(['Walking', 'Running']);

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function readGlbJson(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 20 || buf.toString('utf8', 0, 4) !== 'glTF') throw new Error(`bukan GLB valid: ${path.basename(file)}`);
  const version = buf.readUInt32LE(4);
  if (version !== 2) throw new Error(`versi glTF ${version} tidak didukung: ${path.basename(file)}`);
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.toString('utf8', 16, 20);
  if (jsonType !== 'JSON') throw new Error(`chunk pertama bukan JSON: ${path.basename(file)}`);
  return { json: JSON.parse(buf.toString('utf8', 20, 20 + jsonLen).trim()), bytes: buf.length };
}

function clipDuration(gltf, anim) {
  let maxT = 0;
  for (const sampler of anim.samplers || []) {
    const accessor = gltf.accessors?.[sampler.input];
    if (accessor?.max?.length) maxT = Math.max(maxT, Number(accessor.max[0]) || 0);
  }
  return Math.round(maxT * 1000) / 1000;
}

function describeGlb(gltf, bytes, fileName) {
  const skins = gltf.skins || [];
  const joints = skins[0]?.joints?.length || 0;
  let vertices = 0;
  let triangles = 0;
  for (const mesh of gltf.meshes || []) {
    for (const prim of mesh.primitives || []) {
      const pos = prim.attributes?.POSITION;
      if (pos !== undefined) vertices += gltf.accessors?.[pos]?.count || 0;
      const idx = prim.indices;
      if (idx !== undefined) triangles += Math.floor((gltf.accessors?.[idx]?.count || 0) / 3);
      else if (pos !== undefined) triangles += Math.floor((gltf.accessors?.[pos]?.count || 0) / 3);
    }
  }
  const m = /^naoki_meshy_b(\d+)_(\d+)-(\d+)\.glb$/.exec(fileName);
  const repair = /^naoki_meshy_repair_(\d+)/.exec(fileName);
  let batch = null;
  let range = null;
  let label = fileName;
  if (m) {
    batch = Number(m[1]);
    range = `${m[2]}-${m[3]}`;
    label = `Batch ${String(batch).padStart(2, '0')} · ${m[2]}–${m[3]}`;
  } else if (repair) {
    label = `Perbaikan #${repair[1]}`;
  }
  return {
    file: fileName,
    batch,
    range,
    label,
    isRepair: Boolean(repair),
    sizeBytes: bytes,
    meta: {
      generator: gltf.asset?.generator || null,
      nodes: (gltf.nodes || []).length,
      meshes: (gltf.meshes || []).length,
      skins: skins.length,
      bones: joints,
      vertices,
      triangles,
      materials: (gltf.materials || []).length,
      materialNames: (gltf.materials || []).map((x) => x.name || '(unnamed)'),
      images: (gltf.images || []).length,
      imageTypes: (gltf.images || []).map((x) => x.mimeType || x.name || null),
      extensionsUsed: gltf.extensionsUsed || [],
    },
  };
}

function parseArgs(argv) {
  const out = { out: OUT };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out' && argv[i + 1]) out.out = path.resolve(argv[++i]);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const manifest = readJson(MANIFEST);
const manifestByAction = new Map((manifest.naoki?.clips || []).map((c) => [c.action, c]));
const plan = fs.existsSync(PLAN) ? readJson(PLAN) : { batches: [] };
const planByBatch = new Map((plan.batches || []).map((b) => [b.batch, b]));

const files = fs.readdirSync(DOWNLOADS)
  .filter((f) => f.toLowerCase().endsWith('.glb'))
  .sort((a, b) => {
    const ba = /^naoki_meshy_b(\d+)_/.exec(a);
    const bb = /^naoki_meshy_b(\d+)_/.exec(b);
    if (ba && bb) return Number(ba[1]) - Number(bb[1]);
    if (ba) return -1;
    if (bb) return 1;
    return a.localeCompare(b);
  });

const entries = [];
const uniqueClips = new Set();
let totalClipEntries = 0;

for (const fileName of files) {
  const { json: gltf, bytes } = readGlbJson(path.join(DOWNLOADS, fileName));
  const info = describeGlb(gltf, bytes, fileName);
  const clips = (gltf.animations || []).map((anim) => {
    const name = anim.name || '(unnamed)';
    const action = BUILTIN.has(name)
      ? `MESHY_${name}`
      : manifestByAction.has(`MESHY_${name}`)
        ? `MESHY_${name}`
        : manifestByAction.has(`MESHY_${name.replace(/^_+/, '')}`)
          ? `MESHY_${name.replace(/^_+/, '')}`
          : null;
    const manifestClip = action ? manifestByAction.get(action) : null;
    uniqueClips.add(name);
    totalClipEntries += 1;
    return {
      name,
      duration: clipDuration(gltf, anim),
      channels: (anim.channels || []).length,
      builtin: BUILTIN.has(name),
      action,
      label: manifestClip?.label || null,
    };
  });
  const batchPlan = info.batch ? planByBatch.get(info.batch) : null;
  const actual = new Set(clips.map((c) => c.name.replace(/^_+/, '')));
  const missingFromPlan = batchPlan
    ? (batchPlan.clipKeys || []).filter((k) => !actual.has(k.replace(/^_+/, '')))
    : [];
  entries.push({
    ...info,
    clips,
    missingFromPlan,
  });
}

const expectedUnique = (manifest.naoki?.clips || []).length;
const index = {
  version: 1,
  generatedAt: new Date().toISOString(),
  sourceDir: 'rig-gambar/tools/meshy-auto/downloads',
  baseUrl: BASE_URL,
  defaultFile: entries.find((e) => e.batch === 1)?.file || entries[0]?.file || null,
  notes: [
    'File GLB mentah hasil unduhan Meshy (sebelum retarget ke rig Naoki).',
    'Tulang memakai nama mixamorig:* (34 tulang) dan setiap batch berisi 2 klip bawaan Meshy: Running & Walking.',
    'Halaman review: rig-gambar/naoki-meshy-raw.html',
  ],
  manifestClipCount: expectedUnique,
  uniqueClipCount: uniqueClips.size,
  totalClipEntries,
  files: entries,
};

fs.mkdirSync(path.dirname(args.out), { recursive: true });
fs.writeFileSync(args.out, `${JSON.stringify(index, null, 2)}\n`, 'utf8');

const totalBytes = entries.reduce((a, e) => a + e.sizeBytes, 0);
console.log(`Wrote ${path.relative(REPO_ROOT, args.out)}`);
console.log(`  files: ${entries.length} (${(totalBytes / 1048576).toFixed(1)} MB total)`);
console.log(`  clip entries: ${totalClipEntries}, unique raw clip names: ${uniqueClips.size} (manifest: ${expectedUnique})`);
for (const e of entries) {
  if (e.missingFromPlan.length) console.log(`  ! ${e.file} missing from plan: ${e.missingFromPlan.join(', ')}`);
  if (e.clips.length < 16 && !e.isRepair) console.log(`  - ${e.file}: ${e.clips.length} anims`);
}
