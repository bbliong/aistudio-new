#!/usr/bin/env node
// Audits every downloaded Meshy batch GLB in downloads/ against state/plan.json.
// Read-only: reads downloads/*.glb, state/plan.json (and run-state.json for context),
// writes state/glb-audit.json + state/glb-audit.md.
//
// Usage: node report-glb.mjs
// Exit code 1 if any file is MISMATCH/BAD-GLB/UNKNOWN, otherwise 0.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DOWNLOADS = path.join(HERE, 'downloads');
const STATE = path.join(HERE, 'state');
const OUT_JSON = path.join(STATE, 'glb-audit.json');
const OUT_MD = path.join(STATE, 'glb-audit.md');

// Meshy always appends these two template animations on top of the added clips.
const BUILTIN = ['Walking', 'Running'];

const FILE_RE = /^(?<prefix>.+?)_b(?<batch>\d{2})_(?<start>\d{3})-(?<end>\d{3})\.glb$/i;

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function mb(bytes) {
  return +(bytes / 1048576).toFixed(2);
}

function unique(list) {
  return [...new Set(list)];
}

// Parses the JSON chunk of a GLB without loading the whole binary payload.
function readGlb(file) {
  const stat = fs.statSync(file);
  const fd = fs.openSync(file, 'r');
  try {
    if (stat.size < 20) throw new Error(`file hanya ${stat.size} byte, terlalu kecil untuk GLB`);

    const head = Buffer.alloc(12);
    fs.readSync(fd, head, 0, 12, 0);
    if (head.toString('utf8', 0, 4) !== 'glTF') throw new Error('magic bukan "glTF"');
    const version = head.readUInt32LE(4);
    if (version !== 2) throw new Error(`versi glTF ${version} tidak didukung`);
    const declaredBytes = head.readUInt32LE(8);

    const chunkHead = Buffer.alloc(8);
    fs.readSync(fd, chunkHead, 0, 8, 12);
    const chunkLen = chunkHead.readUInt32LE(0);
    const chunkType = chunkHead.toString('utf8', 4, 8);
    if (chunkType !== 'JSON') throw new Error(`chunk pertama "${chunkType}", bukan "JSON"`);
    if (20 + chunkLen > stat.size) {
      throw new Error(`chunk JSON ${chunkLen} byte melebihi ukuran file ${stat.size} byte (file terpotong?)`);
    }

    const jsonBuf = Buffer.alloc(chunkLen);
    fs.readSync(fd, jsonBuf, 0, chunkLen, 20);
    const doc = JSON.parse(jsonBuf.toString('utf8'));

    return {
      animations: (doc.animations || []).map((a) => a?.name || '(unnamed)'),
      meshes: (doc.meshes || []).length,
      skins: (doc.skins || []).length,
      nodes: (doc.nodes || []).length,
      materials: (doc.materials || []).length,
      version,
      declaredBytes,
      bytes: stat.size,
      truncated: declaredBytes !== stat.size,
    };
  } finally {
    fs.closeSync(fd);
  }
}

function compare(expectedList, animations) {
  const expectedSet = new Set(expectedList);
  const gotCounts = new Map();
  for (const name of animations) gotCounts.set(name, (gotCounts.get(name) || 0) + 1);

  const missing = expectedList.filter((name) => !gotCounts.has(name)).sort();
  const unexpected = [...gotCounts.keys()].filter((name) => !expectedSet.has(name)).sort();
  const duplicates = [...gotCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));

  // Meshy prefixes names that start with a digit with "_" (e.g. 360_Power_Spin_Jump
  // becomes _360_Power_Spin_Jump). Surface that as a rename, not a lost clip.
  const unexpectedSet = new Set(unexpected);
  const renamed = missing
    .filter((name) => unexpectedSet.has(`_${name}`))
    .map((name) => ({ expected: name, actual: `_${name}` }));

  return { missing, unexpected, duplicates, renamed };
}

function main() {
  const planPath = path.join(STATE, 'plan.json');
  const plan = readJson(planPath);
  const planByBatch = new Map(plan.batches.map((b) => [b.batch, b]));

  let runState = null;
  try {
    runState = readJson(path.join(STATE, 'run-state.json'));
  } catch {
    // Optional context only; the audit does not depend on it.
  }

  const scheduledClips = plan.batches.reduce((n, b) => n + b.clipKeys.length, 0);
  const files = fs.existsSync(DOWNLOADS)
    ? fs.readdirSync(DOWNLOADS).filter((f) => f.toLowerCase().endsWith('.glb')).sort((a, b) => a.localeCompare(b))
    : [];

  const fileEntries = [];
  const byBatch = new Map();

  for (const name of files) {
    const fullPath = path.join(DOWNLOADS, name);
    const match = FILE_RE.exec(name);
    const entry = {
      file: name,
      path: fullPath,
      bytes: null,
      mb: null,
      batch: null,
      range: null,
      result: 'UNKNOWN',
      reason: null,
      animations: [],
      animationCount: 0,
      expectedClipKeys: 0,
      expectedTotal: 0,
      missing: [],
      unexpected: [],
      duplicates: [],
      renamed: [],
      builtinCollisions: [],
      skins: null,
      nodes: null,
      meshes: null,
      materials: null,
      truncated: false,
    };

    try {
      const info = readGlb(fullPath);
      Object.assign(entry, {
        bytes: info.bytes,
        mb: mb(info.bytes),
        animations: info.animations,
        animationCount: info.animations.length,
        skins: info.skins,
        nodes: info.nodes,
        meshes: info.meshes,
        materials: info.materials,
        truncated: info.truncated,
      });
    } catch (err) {
      entry.result = 'BAD-GLB';
      entry.reason = err.message;
      entry.bytes = fs.statSync(fullPath).size;
      entry.mb = mb(entry.bytes);
      fileEntries.push(entry);
      if (match) byBatch.set(Number(match.groups.batch), entry);
      continue;
    }

    if (!match) {
      entry.reason = 'nama file tidak mengikuti pola <prefix>_b<XX>_<start>-<end>.glb';
      fileEntries.push(entry);
      continue;
    }

    const batchNo = Number(match.groups.batch);
    entry.batch = batchNo;
    entry.range = `${match.groups.start}-${match.groups.end}`;
    const planBatch = planByBatch.get(batchNo);

    if (!planBatch) {
      entry.reason = `batch ${batchNo} tidak ada di plan.json`;
      fileEntries.push(entry);
      continue;
    }

    const expectedList = unique([...planBatch.clipKeys, ...BUILTIN]);
    const diff = compare(expectedList, entry.animations);
    Object.assign(entry, {
      expectedClipKeys: planBatch.clipKeys.length,
      expectedTotal: expectedList.length,
      missing: diff.missing,
      unexpected: diff.unexpected,
      duplicates: diff.duplicates,
      renamed: diff.renamed,
      builtinCollisions: planBatch.clipKeys.filter((key) => BUILTIN.includes(key)),
      planRange: `${String(planBatch.startIndex).padStart(3, '0')}-${String(planBatch.endIndex).padStart(3, '0')}`,
    });

    const problems = [];
    if (entry.missing.length) problems.push('missing-clips');
    if (entry.unexpected.length) problems.push('extra-clips');
    if (entry.duplicates.length) problems.push('duplicate-clips');
    if (!entry.skins) problems.push('no-skin');
    if (entry.truncated) problems.push('size-mismatch');
    entry.result = entry.missing.length || entry.unexpected.length || entry.duplicates.length ? 'MISMATCH' : 'OK';
    entry.reason = problems.length ? problems.join(', ') : null;

    fileEntries.push(entry);
    byBatch.set(batchNo, entry);
  }

  // Per-plan-batch view, including batches whose GLB has not arrived yet.
  const batches = plan.batches.map((b) => {
    const found = byBatch.get(b.batch);
    const run = runState?.batches?.[String(b.batch)];
    const base = {
      batch: b.batch,
      startIndex: b.startIndex,
      endIndex: b.endIndex,
      expectedClipKeys: b.clipKeys.length,
      clipKeys: b.clipKeys,
      runStateStatus: run?.status ?? 'missing',
    };
    if (!found) return { ...base, status: 'PENDING', file: null };
    return {
      ...base,
      status: found.result,
      file: found.file,
      mb: found.mb,
      animationCount: found.animationCount,
      skins: found.skins,
      nodes: found.nodes,
      missing: found.missing,
      unexpected: found.unexpected,
      duplicates: found.duplicates,
      renamed: found.renamed,
      builtinCollisions: found.builtinCollisions,
      reason: found.reason,
    };
  });

  const knownFiles = fileEntries.filter((f) => f.batch !== null && planByBatch.has(f.batch));
  const okFiles = knownFiles.filter((f) => f.result === 'OK');
  const mismatchFiles = knownFiles.filter((f) => f.result === 'MISMATCH');
  const badFiles = fileEntries.filter((f) => f.result === 'BAD-GLB');
  const unknownFiles = fileEntries.filter((f) => f.result === 'UNKNOWN');

  const pendingBatches = batches.filter((b) => b.status === 'PENDING');
  const verifiedClips = okFiles.reduce((n, f) => n + f.expectedClipKeys, 0);
  const mismatchedClips = knownFiles
    .filter((f) => f.result !== 'OK')
    .reduce((n, f) => n + f.expectedClipKeys, 0);
  const pendingClips = pendingBatches.reduce((n, b) => n + b.expectedClipKeys, 0);

  const summary = {
    generatedAt: new Date().toISOString(),
    downloadsDir: DOWNLOADS,
    planFile: planPath,
    planBatches: plan.batches.length,
    scheduledClipKeys: scheduledClips,
    filesOnDisk: fileEntries.length,
    filesAudited: fileEntries.length,
    filesOk: okFiles.length,
    filesMismatch: mismatchFiles.length,
    filesBadGlb: badFiles.length,
    filesUnknown: unknownFiles.length,
    batchesOk: okFiles.length,
    batchesMismatch: mismatchFiles.length,
    batchesPending: pendingBatches.length,
    verifiedClipKeys: verifiedClips,
    mismatchedClipKeys: mismatchedClips,
    pendingClipKeys: pendingClips,
    builtinAnimations: BUILTIN,
  };
  summary.fullyAudited = summary.verifiedClipKeys + summary.mismatchedClipKeys + summary.pendingClipKeys === scheduledClips;

  const report = {
    summary,
    files: fileEntries,
    batches,
    problems: [
      ...mismatchFiles.map((f) => ({
        batch: f.batch,
        file: f.file,
        kind: 'mismatch',
        missing: f.missing,
        unexpected: f.unexpected,
        duplicates: f.duplicates,
        renamed: f.renamed,
      })),
      ...badFiles.map((f) => ({ batch: f.batch, file: f.file, kind: 'bad-glb', detail: f.reason })),
      ...unknownFiles.map((f) => ({ batch: null, file: f.file, kind: 'unknown-file', detail: f.reason })),
    ],
  };

  fs.mkdirSync(STATE, { recursive: true });
  fs.writeFileSync(OUT_JSON, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_MD, renderMarkdown(report, plan), 'utf8');

  // Console summary (kept short; the full detail lives in the report files).
  const pad = (v, n) => String(v ?? '-').padEnd(n);
  console.log(pad('batch', 7) + pad('file', 30) + pad('anims', 7) + pad('exp', 5) + pad('MB', 8) + pad('skins', 7) + 'result');
  for (const f of fileEntries) {
    console.log(
      pad(f.batch === null ? '-' : `b${String(f.batch).padStart(2, '0')}`, 7) +
      pad(f.file, 30) +
      pad(f.animationCount, 7) +
      pad(f.expectedClipKeys || '-', 5) +
      pad(f.mb ?? '-', 8) +
      pad(f.skins ?? '-', 7) +
      (f.result === 'OK' ? 'OK' : `${f.result}${f.reason ? ` (${f.reason})` : ''}`),
    );
  }
  console.log('');
  console.log(`File GLB diaudit : ${summary.filesAudited} (OK ${summary.filesOk}, MISMATCH ${summary.filesMismatch}, BAD-GLB ${summary.filesBadGlb}, UNKNOWN ${summary.filesUnknown})`);
  console.log(`Batch            : ${summary.batchesOk}/${summary.planBatches} OK, ${summary.batchesMismatch} MISMATCH, ${summary.batchesPending} pending`);
  console.log(`Clip terjadwal   : ${summary.scheduledClipKeys}`);
  console.log(`Clip terverifikasi OK : ${summary.verifiedClipKeys}`);
  console.log(`Clip mismatch    : ${summary.mismatchedClipKeys}`);
  console.log(`Clip pending     : ${summary.pendingClipKeys}`);
  console.log(`Laporan          : ${OUT_JSON}`);
  console.log(`                   ${OUT_MD}`);

  if (report.problems.length) {
    console.log(`\nMASALAH (${report.problems.length}):`);
    for (const p of report.problems) {
      if (p.kind === 'mismatch') {
        const bits = [];
        if (p.missing.length) bits.push(`hilang: ${p.missing.join(', ')}`);
        if (p.unexpected.length) bits.push(`tak terduga: ${p.unexpected.join(', ')}`);
        if (p.duplicates.length) bits.push(`duplikat: ${p.duplicates.map((d) => `${d.name} x${d.count}`).join(', ')}`);
        if (p.renamed?.length) bits.push(`kemungkinan rename: ${p.renamed.map((r) => `${r.expected} -> ${r.actual}`).join(', ')}`);
        console.log(`  - [b${p.batch}] ${p.file}: ${bits.join(' | ')}`);
      } else {
        console.log(`  - [${p.batch === null ? '?' : `b${p.batch}`}] ${p.file}: ${p.kind} — ${p.detail}`);
      }
    }
  }

  process.exitCode = summary.filesMismatch || summary.filesBadGlb || summary.filesUnknown ? 1 : 0;
}

function renderMarkdown(report, plan) {
  const s = report.summary;
  const lines = [];
  const esc = (v) => String(v ?? '-').replace(/\|/g, '\\|');

  lines.push('# Audit GLB Meshy — Naoki');
  lines.push('');
  lines.push(`- Dibuat: ${s.generatedAt}`);
  lines.push(`- Plan: \`${s.planFile}\` (${s.planBatches} batch, ${s.scheduledClipKeys} clipKey terjadwal)`);
  lines.push(`- Folder unduhan: \`${s.downloadsDir}\``);
  lines.push(`- Animasi bawaan Meshy yang selalu ikut: ${s.builtinAnimations.map((x) => `\`${x}\``).join(', ')}`);
  lines.push('');
  lines.push('## Ringkasan');
  lines.push('');
  lines.push('| Metrik | Nilai |');
  lines.push('| --- | ---: |');
  lines.push(`| File GLB di \`downloads/\` | ${s.filesOnDisk} |`);
  lines.push(`| File diaudit | ${s.filesAudited} |`);
  lines.push(`| Batch OK | ${s.batchesOk} / ${s.planBatches} |`);
  lines.push(`| Batch MISMATCH | ${s.batchesMismatch} |`);
  lines.push(`| Batch pending (belum ada file) | ${s.batchesPending} |`);
  lines.push(`| File GLB rusak | ${s.filesBadGlb} |`);
  lines.push(`| File tak dikenal | ${s.filesUnknown} |`);
  lines.push(`| ClipKey terjadwal | ${s.scheduledClipKeys} |`);
  lines.push(`| ClipKey terverifikasi OK | ${s.verifiedClipKeys} |`);
  lines.push(`| ClipKey pada batch mismatch | ${s.mismatchedClipKeys} |`);
  lines.push(`| ClipKey pending | ${s.pendingClipKeys} |`);
  lines.push(`| Rekonsiliasi 648 = OK + mismatch + pending | ${s.fullyAudited ? 'ya' : 'TIDAK'} |`);
  lines.push('');
  const collisions = report.files.filter((f) => f.builtinCollisions?.length);
  if (collisions.length) {
    lines.push(
      `Catatan: ${collisions.map((f) => `batch ${f.batch} (${f.builtinCollisions.join(', ')})`).join('; ')} ` +
      'memakai clipKey yang namanya sama dengan animasi bawaan, sehingga jumlah animasi unik di GLB lebih kecil dari clipKey + 2.',
    );
    lines.push('');
  }

  lines.push('## Tabel batch');
  lines.push('');
  lines.push('| Batch | File | Range | MB | Animasi | ClipKey | Skin | Node | Hasil |');
  lines.push('| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |');
  for (const b of report.batches) {
    const f = report.files.find((x) => x.file === b.file);
    const result =
      b.status === 'OK' ? 'OK' :
      b.status === 'PENDING' ? 'PENDING' :
      `${b.status}${b.reason ? ` (${b.reason})` : ''}`;
    lines.push(
      `| ${b.batch} | ${b.file ? `\`${esc(b.file)}\`` : '—'} | ${b.startIndex}-${b.endIndex} | ` +
      `${f?.mb ?? '—'} | ${f?.animationCount ?? '—'} | ${b.expectedClipKeys} | ${f?.skins ?? '—'} | ${f?.nodes ?? '—'} | ${esc(result)} |`,
    );
  }
  lines.push('');

  const problems = report.files.filter((f) => f.result === 'MISMATCH' || f.result === 'BAD-GLB' || f.result === 'UNKNOWN');
  lines.push('## Masalah');
  lines.push('');
  if (!problems.length) {
    lines.push('Tidak ada masalah: semua file yang ada cocok dengan `plan.json`.');
  } else {
    for (const f of problems) {
      lines.push(`### ${f.batch === null ? 'File tak dikenal' : `Batch ${f.batch}`} — \`${f.file}\``);
      lines.push('');
      lines.push(`- Hasil: **${f.result}**${f.reason ? ` — ${f.reason}` : ''}`);
      if (f.missing?.length) lines.push(`- Klip hilang (${f.missing.length}): ${f.missing.map((x) => `\`${x}\``).join(', ')}`);
      if (f.unexpected?.length) lines.push(`- Klip tak terduga (${f.unexpected.length}): ${f.unexpected.map((x) => `\`${x}\``).join(', ')}`);
      if (f.duplicates?.length) lines.push(`- Klip duplikat: ${f.duplicates.map((d) => `\`${d.name}\` x${d.count}`).join(', ')}`);
      if (f.renamed?.length) lines.push(`- Kemungkinan rename oleh Meshy: ${f.renamed.map((r) => `\`${r.expected}\` → \`${r.actual}\``).join(', ')}`);
      lines.push('');
    }
  }
  lines.push('');

  lines.push('## Animasi per file');
  lines.push('');
  lines.push('Urutan mengikuti isi GLB. `Walking` dan `Running` adalah animasi bawaan Meshy.');
  lines.push('');
  const sortedFiles = [...report.files].sort((a, b) => (a.batch ?? 999) - (b.batch ?? 999) || a.file.localeCompare(b.file));
  for (const f of sortedFiles) {
    const title = f.batch === null ? f.file : `Batch ${f.batch} — \`${f.file}\``;
    lines.push(`### ${title}`);
    lines.push('');
    lines.push(
      `Ukuran **${f.mb ?? '—'} MB** · animasi **${f.animationCount}** · clipKey diharapkan **${f.expectedClipKeys || '—'}** · ` +
      `skin **${f.skins ?? '—'}** · node **${f.nodes ?? '—'}** · mesh **${f.meshes ?? '—'}** · material **${f.materials ?? '—'}** · hasil **${f.result}**`,
    );
    if (f.reason) lines.push('', `Catatan: ${f.reason}`);
    if (f.renamed?.length) {
      lines.push('', `Rename terdeteksi: ${f.renamed.map((r) => `\`${r.expected}\` → \`${r.actual}\``).join(', ')}`);
    }
    if (f.builtinCollisions?.length) {
      lines.push('', `clipKey yang bentrok dengan nama animasi bawaan: ${f.builtinCollisions.map((x) => `\`${x}\``).join(', ')} (satu animasi memenuhi keduanya)`);
    }
    lines.push('');
    lines.push('```text');
    if (!f.animations.length) lines.push('(tidak ada animasi)');
    for (const name of f.animations) {
      const tags = [];
      if (BUILTIN.includes(name)) tags.push('bawaan');
      if (f.unexpected?.includes(name)) tags.push('TAK TERDUGA');
      lines.push(tags.length ? `${name}  [${tags.join(', ')}]` : name);
    }
    lines.push('```');
    if (f.missing?.length) {
      lines.push('');
      lines.push(`Hilang: ${f.missing.map((x) => `\`${x}\``).join(', ')}`);
    }
    lines.push('');
  }

  const pending = report.batches.filter((b) => b.status === 'PENDING');
  lines.push('## Batch pending');
  lines.push('');
  if (!pending.length) {
    lines.push('Semua batch di plan sudah punya file GLB.');
  } else {
    lines.push('| Batch | Range | ClipKey | Status run-state |');
    lines.push('| ---: | --- | ---: | --- |');
    for (const b of pending) {
      lines.push(`| ${b.batch} | ${b.startIndex}-${b.endIndex} | ${b.expectedClipKeys} | ${esc(b.runStateStatus)} |`);
    }
    lines.push('');
    lines.push(`Total clipKey pending: **${pending.reduce((n, b) => n + b.expectedClipKeys, 0)}** dari ${plan.batches.length} batch.`);
  }
  lines.push('');

  return `${lines.join('\n')}\n`;
}

main();
