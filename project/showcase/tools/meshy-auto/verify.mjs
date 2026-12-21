#!/usr/bin/env node
// Verifies downloaded Meshy batch GLBs against state/plan.json.
// Usage: node verify.mjs [--only 1,2,3] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BUILTIN = new Set(['Walking', 'Running']);

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function glbAnimationNames(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 20 || buf.toString('utf8', 0, 4) !== 'glTF') throw new Error('bukan GLB valid');
  const version = buf.readUInt32LE(4);
  if (version !== 2) throw new Error(`versi glTF ${version} tidak didukung`);
  const chunkLen = buf.readUInt32LE(12);
  const chunkType = buf.toString('utf8', 16, 20);
  if (chunkType !== 'JSON') throw new Error('chunk pertama bukan JSON');
  const json = JSON.parse(buf.toString('utf8', 20, 20 + chunkLen));
  return {
    animations: (json.animations || []).map((a) => a.name || '(unnamed)'),
    meshes: (json.meshes || []).length,
    skins: (json.skins || []).length,
    nodes: (json.nodes || []).length,
  };
}

function parseArgs(argv) {
  const out = { only: null, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--only') out.only = new Set(argv[++i].split(',').map((x) => Number(x.trim())));
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const plan = readJson(path.join(HERE, 'state', 'plan.json'));
const runState = readJson(path.join(HERE, 'state', 'run-state.json'));

// Duplicate clipKey across the whole plan would mean the same clip is exported twice.
const seen = new Map();
const dupes = [];
for (const b of plan.batches) {
  for (const key of b.clipKeys) {
    if (seen.has(key)) dupes.push({ key, first: seen.get(key), again: b.batch });
    else seen.set(key, b.batch);
  }
}

const rows = [];
const problems = [];
for (const b of plan.batches) {
  if (args.only && !args.only.has(b.batch)) continue;
  const st = runState.batches[String(b.batch)];
  const expected = new Set([...b.clipKeys, ...BUILTIN]);
  const row = { batch: b.batch, range: `${b.startIndex}-${b.endIndex}`, state: st?.status || 'missing', expected: b.clipKeys.length };

  if (!st || st.status !== 'done' || !st.local?.path) {
    row.result = st?.status === 'failed' ? 'FAILED' : 'PENDING';
    rows.push(row);
    continue;
  }
  const file = st.local.path;
  if (!fs.existsSync(file)) {
    row.result = 'NO-FILE';
    problems.push({ batch: b.batch, kind: 'file-missing', detail: file });
    rows.push(row);
    continue;
  }
  let info;
  try {
    info = glbAnimationNames(file);
  } catch (err) {
    row.result = 'BAD-GLB';
    problems.push({ batch: b.batch, kind: 'bad-glb', detail: err.message });
    rows.push(row);
    continue;
  }
  const got = new Set(info.animations);
  const missing = [...expected].filter((x) => !got.has(x));
  const extra = [...got].filter((x) => !expected.has(x));
  row.glb = info.animations.length;
  row.mb = +(fs.statSync(file).size / 1048576).toFixed(2);
  row.skins = info.skins;
  if (missing.length) problems.push({ batch: b.batch, kind: 'missing-clips', detail: missing });
  if (extra.length) problems.push({ batch: b.batch, kind: 'extra-clips', detail: extra });
  if (info.skins < 1) problems.push({ batch: b.batch, kind: 'no-skin', detail: info.skins });
  row.result = missing.length || extra.length ? 'MISMATCH' : 'OK';
  rows.push(row);
}

// Coverage across the whole plan.
const doneBatches = rows.filter((r) => r.state === 'done').length;
const okBatches = rows.filter((r) => r.result === 'OK').length;
const plannedClips = plan.batches.reduce((n, b) => n + b.clipKeys.length, 0);

if (args.json) {
  console.log(JSON.stringify({ rows, problems, dupes, doneBatches, okBatches, plannedClips }, null, 2));
} else {
  const pad = (s, n) => String(s).padEnd(n);
  console.log(pad('batch', 6) + pad('range', 10) + pad('state', 9) + pad('result', 10) + pad('glb', 5) + pad('size', 9) + 'skins');
  for (const r of rows) {
    console.log(
      pad(r.batch, 6) + pad(r.range, 10) + pad(r.state, 9) + pad(r.result, 10) +
      pad(r.glb ?? '-', 5) + pad(r.mb ? `${r.mb} MB` : '-', 9) + (r.skins ?? '-'),
    );
  }
  console.log('');
  console.log(`Batch selesai : ${doneBatches}/${plan.batches.length}`);
  console.log(`Batch valid   : ${okBatches}/${plan.batches.length}`);
  console.log(`Clip terjadwal: ${plannedClips}`);
  if (dupes.length) {
    console.log(`\nDUPLIKAT clipKey di plan: ${dupes.length}`);
    for (const d of dupes.slice(0, 20)) console.log(`  - ${d.key} (batch ${d.first} & ${d.again})`);
  }
  if (problems.length) {
    console.log(`\nMASALAH: ${problems.length}`);
    for (const p of problems) {
      const d = Array.isArray(p.detail) ? p.detail.join(', ') : p.detail;
      console.log(`  - [b${p.batch}] ${p.kind}: ${d}`);
    }
  } else {
    console.log('\nTidak ada masalah pada batch yang sudah diunduh.');
  }
}

process.exitCode = problems.length || dupes.length ? 1 : 0;
