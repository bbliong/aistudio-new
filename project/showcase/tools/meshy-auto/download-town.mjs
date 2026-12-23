#!/usr/bin/env node
/**
 * Download model komunitas Meshy dari halaman pencarian (default: "town", kind=model)
 * ke `downloads/town/` sebagai file GLB + manifest JSON (`manifest.json`).
 *
 * Model komunitas diunduh lewat endpoint yang sama dengan tombol "Unduh" di web Meshy:
 *   GET /meshyd-api/web/v2/tasks/<taskId>/asset-url?type=Showcase&format=glb&postId=<postId>
 * Hasilnya URL CDN bertanda tangan (assets.meshy.ai/artifacts/...glb) yang bisa diunduh
 * langsung tanpa kredensial tambahan. Pencarian memakai:
 *   GET /meshyd-api/web/v1/community/posts/search?locale=id&search=<q>[&pageNum=N&pageToken=...]
 *
 * Memakai profil Chrome persisten `.chrome-profile` (sesi login + clearance Cloudflare),
 * jadi Chrome dibuka dalam mode terlihat (headed) — sama seperti `auto.mjs`.
 *
 * Usage (dari folder ini):
 *   node download-town.mjs --limit 100
 *   node download-town.mjs --limit 20 --search town --concurrency 3
 *   node download-town.mjs --limit 100 --out ../../../../D/...   # folder lain
 *   node download-town.mjs --list-only --limit 100                # hanya manifest, tanpa unduh
 *   node download-town.mjs --limit 100 --offset 100 --out downloads/town-batch02   # rank 101-200
 *
 * Sifat: idempoten / bisa dilanjutkan. File yang sudah ada di manifest dan masih ada di
 * disk (ukuran cocok) dilewati. Setiap unduhan ditulis ke `<file>.part` lalu di-rename.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nowIso = () => new Date().toISOString();

function parseArgs(argv) {
  const opts = {
    search: 'town',
    kind: 'model',
    limit: 100,
    offset: 0,
    format: 'glb',
    out: path.join(__dirname, 'downloads/town'),
    profile: path.join(__dirname, '.chrome-profile'),
    concurrency: 3,
    listOnly: false,
    retryFailed: false,
    headless: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list-only') opts.listOnly = true;
    else if (a === '--retry-failed') opts.retryFailed = true;
    else if (a === '--headless') opts.headless = true;
    else if (a === '--search') opts.search = argv[++i];
    else if (a === '--kind') opts.kind = argv[++i];
    else if (a === '--limit') opts.limit = Number(argv[++i]);
    else if (a === '--offset') opts.offset = Number(argv[++i]);
    else if (a === '--format') opts.format = argv[++i];
    else if (a === '--out') opts.out = path.resolve(argv[++i]);
    else if (a === '--profile') opts.profile = path.resolve(argv[++i]);
    else if (a === '--concurrency') opts.concurrency = Math.max(1, Number(argv[++i]));
    else throw new Error(`Argumen tidak dikenal: ${a}`);
  }
  if (!Number.isFinite(opts.limit) || opts.limit < 1) throw new Error('--limit tidak valid');
  if (!Number.isInteger(opts.offset) || opts.offset < 0) throw new Error('--offset tidak valid');
  if (!['glb', 'fbx', 'obj', 'usdz', 'stl', 'blend', '3mf', 'dxf'].includes(opts.format)) {
    throw new Error(`--format tidak didukung: ${opts.format}`);
  }
  return opts;
}

const OPTS = parseArgs(process.argv.slice(2));
fs.mkdirSync(OPTS.out, { recursive: true });
const LOG_PATH = path.join(OPTS.out, 'download.log');
const MANIFEST_PATH = path.join(OPTS.out, 'manifest.json');
fs.writeFileSync(LOG_PATH, '');
function log(...a) {
  const line = `[${new Date().toLocaleTimeString('id-ID', { hour12: false })}] ${a.join(' ')}`;
  console.log(line);
  try { fs.appendFileSync(LOG_PATH, line + '\n'); } catch {}
}

function slugify(s, max = 64) {
  const base = String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, max);
  return base || 'model';
}

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    return { version: 1, search: OPTS.search, kind: OPTS.kind, format: OPTS.format, generatedAt: nowIso(), items: [] };
  }
  try { return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')); }
  catch { return { version: 1, search: OPTS.search, kind: OPTS.kind, format: OPTS.format, generatedAt: nowIso(), items: [] }; }
}
function saveManifest(m) {
  const tmp = `${MANIFEST_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(m, null, 1) + '\n', 'utf8');
  fs.renameSync(tmp, MANIFEST_PATH);
}

// ---------------------------------------------------------------------------
// 1. Buka Chrome (profil tersimpan) & tangkap Bearer token + x-device-id
// ---------------------------------------------------------------------------
log(`Membuka Chrome${OPTS.headless ? ' (headless)' : ''} dengan profil ${OPTS.profile}`);
fs.mkdirSync(OPTS.profile, { recursive: true });
const args = ['--disable-blink-features=AutomationControlled', '--hide-crash-restore-bubble'];
if (!OPTS.headless) args.push('--start-maximized');
const ctx = await chromium.launchPersistentContext(OPTS.profile, {
  channel: 'chrome',
  headless: OPTS.headless,
  viewport: OPTS.headless ? { width: 1500, height: 950 } : null,
  acceptDownloads: true,
  locale: 'id-ID',
  timezoneId: 'Asia/Jakarta',
  args,
  ignoreDefaultArgs: ['--enable-automation'],
});
ctx.setDefaultTimeout(30000);
const page = ctx.pages()[0] || (await ctx.newPage());
let auth = '';
let deviceId = '';
page.on('request', (req) => {
  const h = req.headers();
  if (h.authorization && /^Bearer /.test(h.authorization)) auth = h.authorization;
  if (h['x-device-id']) deviceId = h['x-device-id'];
});

async function waitAuth(timeoutMs = 45000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (auth) return;
    await sleep(300);
  }
  throw new Error('Token API Meshy tidak tertangkap (pastikan sudah login di .chrome-profile).');
}

async function apiGet(apiPath, { retries = 4 } = {}) {
  let last = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const r = await page.evaluate(async ({ apiPath, auth, deviceId }) => {
      const headers = { authorization: auth };
      if (deviceId) headers['x-device-id'] = deviceId;
      const res = await fetch(apiPath, { headers });
      const text = await res.text();
      return { status: res.status, text };
    }, { apiPath, auth, deviceId });
    let json = null;
    try { json = JSON.parse(r.text); } catch {}
    if (r.status === 200 && json) return json;
    last = { status: r.status, text: r.text.slice(0, 200) };
    if (r.status === 401) {
      // token kedaluwarsa → muat ulang halaman untuk refresh
      log('  [auth] 401 — reload halaman untuk refresh token…');
      auth = '';
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      await waitAuth(45000);
      continue;
    }
    if (r.status === 429 || r.status >= 500) {
      const wait = (r.status === 429 ? 10000 : 3000) * (attempt + 1);
      log(`  [retry] ${r.status} ${apiPath.slice(0, 90)} — tunggu ${wait}ms`);
      await sleep(wait);
      continue;
    }
    break;
  }
  throw new Error(`API gagal ${apiPath.slice(0, 120)}: ${JSON.stringify(last)}`);
}

let exitCode = 0;
try {
  const searchUrl = `https://www.meshy.ai/id/search/${encodeURIComponent(OPTS.search)}?kind=${encodeURIComponent(OPTS.kind)}`;
  log(`Buka ${searchUrl}`);
  await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await waitAuth(45000);
  log('Auth tertangkap. Mengambil daftar hasil pencarian…');

  // -------------------------------------------------------------------------
  // 2. Kumpulkan `limit` model unik (urut relevansi) dari search API
  //    (kecuali --retry-failed: pakai item belum selesai dari manifest yang ada)
  // -------------------------------------------------------------------------
  const collected = [];
  if (OPTS.retryFailed) {
    const mf = loadManifest();
    for (const x of mf.items || []) if (x.status !== 'done' && x.file) collected.push(x);
    log(`--retry-failed: ${collected.length} item belum selesai diambil dari manifest (tanpa re-koleksi).`);
  } else {
  const seenRefs = new Set();
  let pageNum = 1;
  let token = '';
  let hasMore = true;
  let rank = 0;
  const targetEnd = OPTS.offset + OPTS.limit;
  while (rank < targetEnd && collected.length < OPTS.limit && hasMore && pageNum <= 400) {
    const qs = pageNum === 1
      ? `/meshyd-api/web/v1/community/posts/search?locale=id&search=${encodeURIComponent(OPTS.search)}`
      : `/meshyd-api/web/v1/community/posts/search?locale=id&search=${encodeURIComponent(OPTS.search)}&pageNum=${pageNum}&pageToken=${encodeURIComponent(token)}`;
    const j = await apiGet(qs);
    const items = j.result?.items || [];
    for (const it of items) {
      const ci = it.coverItem || (it.items || []).find((x) => x.kind === 'model') || {};
      if ((ci.kind || 'model') !== 'model') continue;
      const taskId = ci.refId;
      if (!taskId || seenRefs.has(taskId)) continue;
      seenRefs.add(taskId);
      rank++;
      if (rank <= OPTS.offset) continue; // lewati rank yang sudah masuk batch sebelumnya
      collected.push({
        index: rank,
        postId: it.id,
        taskId,
        slug: it.slug || '',
        title: it.title || ci.objectPrompt || '',
        author: it.author?.nickname || '',
        pageNum,
        postUrl: `https://www.meshy.ai/id/posts/${it.slug ? it.slug + '-' : ''}${it.id}`,
        thumbnailUrl: ci.thumbnails?.thumbnailUrl || ci.tracedThumbnails?.thumbnailUrl || '',
        coverModelPrompt: ci.objectPrompt || '',
        stats: it.stats || null,
      });
      if (collected.length >= OPTS.limit) break;
    }
    token = j.result?.nextPageToken || '';
    hasMore = Boolean(j.result?.hasMore && token);
    log(`  halaman ${pageNum}: ${items.length} hasil, rank ${rank}, terkumpul ${collected.length}/${OPTS.limit}${hasMore ? '' : ' (habis)'}`);
    pageNum++;
    if (collected.length < OPTS.limit && hasMore) await sleep(350);
  }
  log(`Terkumpul ${collected.length} model unik (rank ${OPTS.offset + 1}-${OPTS.offset + collected.length}).`);

  // -------------------------------------------------------------------------
  // 3. Resolve detail task + URL unduhan untuk tiap model
  // -------------------------------------------------------------------------
  for (const item of collected) {
    try {
      const detail = await apiGet(`/meshyd-api/web/public/v2/tasks/${item.taskId}`);
      const t = detail.result || {};
      item.name = t.name || item.title || item.slug || `model_${item.index}`;
      item.license = t.license || '';
      item.triangles = t.triangleCount ?? null;
      item.vertices = t.vertexCount ?? null;
      item.author = t.author?.nickname || item.author;
    } catch (e) {
      item.detailError = String(e.message || e).slice(0, 180);
      item.name = item.title || item.slug || `model_${item.index}`;
    }
    await sleep(120);
  }

  // Filenames: 001_Nama_Model.glb (tambah potongan postId kalau bentrok)
  const usedNames = new Set();
  for (const item of collected) {
    let stem = `${String(item.index).padStart(3, '0')}_${slugify(item.name)}`;
    if (usedNames.has(stem)) stem += `_${item.postId.slice(0, 8)}`;
    usedNames.add(stem);
    item.file = `${stem}.${OPTS.format}`;
  }
  }

  const manifest = loadManifest();
  manifest.search = OPTS.search;
  manifest.kind = OPTS.kind;
  manifest.format = OPTS.format;
  if (!OPTS.retryFailed) manifest.offset = OPTS.offset;
  manifest.updatedAt = nowIso();
  const byTask = new Map((manifest.items || []).map((x) => [x.taskId, x]));
  for (const item of collected) {
    const prev = byTask.get(item.taskId);
    if (prev) {
      // Gabungkan field lama (mis. assetUrl/sizeBytes/status) ke objek `item` yang sama,
      // supaya update status saat mengunduh ikut tersimpan ke manifest.
      for (const [k, v] of Object.entries(prev)) if (item[k] === undefined) item[k] = v;
    }
    byTask.set(item.taskId, item);
  }
  // Manifest = window aktif saja (entri lama yang sudah bergeser keluar ranking dibuang).
  // Pada --retry-failed, pertahankan semua item manifest (hanya subset gagal yang diproses).
  manifest.items = (OPTS.retryFailed ? [...byTask.values()] : collected.slice()).sort((a, b) => (a.index || 0) - (b.index || 0));
  // Sinkronkan status dengan file yang sudah ada di disk (resume / setelah stop).
  for (const item of manifest.items) {
    const full = item.file ? path.join(OPTS.out, item.file) : '';
    const sz = full && fs.existsSync(full) ? fs.statSync(full).size : 0;
    if (sz > 1024) {
      item.status = 'done';
      item.sizeBytes = sz;
      if (!item.downloadedAt) item.downloadedAt = nowIso();
    } else if (item.status === 'done') {
      item.status = 'pending';
      item.sizeBytes = 0;
    }
  }

  if (OPTS.listOnly) {
    saveManifest(manifest);
    log(`--list-only: manifest ditulis (${manifest.items.length} item) → ${MANIFEST_PATH}`);
  } else {
    // -----------------------------------------------------------------------
    // 4. Resolve asset-url (berurutan, sopan terhadap rate limit)
    // -----------------------------------------------------------------------
    const todo = [];
    for (const item of collected) {
      const full = path.join(OPTS.out, item.file);
      if (fs.existsSync(full) && fs.statSync(full).size > 1024 && (item.sizeBytes === fs.statSync(full).size || !item.sizeBytes)) {
        item.status = 'done';
        item.sizeBytes = fs.statSync(full).size;
        if (!item.assetUrl) item.assetUrl = '(cached)';
        continue;
      }
      // Selalu resolve URL segar (URL CDN bertanda tangan bisa kedaluwarsa antar-run).
      {
        try {
          const j = await apiGet(`/meshyd-api/web/v2/tasks/${item.taskId}/asset-url?type=Showcase&format=${encodeURIComponent(OPTS.format)}&postId=${encodeURIComponent(item.postId)}`);
          item.assetUrl = typeof j.result === 'string' ? j.result : '';
          if (!item.assetUrl) throw new Error('asset-url kosong');
          item.urlError = undefined;
        } catch (e) {
          item.urlError = String(e.message || e).slice(0, 180);
          item.status = 'error-url';
          log(`  GAGAL url #${item.index} ${item.name}: ${item.urlError}`);
          saveManifest(manifest);
          if (/429|TooManyRequest/i.test(item.urlError)) {
            log('  [cooldown] kena rate limit — jeda 20s sebelum lanjut…');
            await sleep(20000);
          } else {
            await sleep(300);
          }
          continue;
        }
        saveManifest(manifest);
        await sleep(220);
      }
      todo.push(item);
    }
    log(`Perlu diunduh: ${todo.length} file (${todo.length ? (todo.reduce((a, x) => a + 1, 0)) : 0}) → ${OPTS.out}`);

    // -----------------------------------------------------------------------
    // 5. Unduh paralel (streaming) dengan retry + resume .part
    // -----------------------------------------------------------------------
    let nextIdx = 0;
    let doneCount = 0;
    let totalBytes = 0;
    let failCount = 0;
    async function downloadOne(item) {
      const full = path.join(OPTS.out, item.file);
      const part = `${full}.part`;
      for (let attempt = 1; attempt <= 4; attempt++) {
        try {
          const res = await fetch(item.assetUrl, { redirect: 'follow' });
          if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
          const total = Number(res.headers.get('content-length') || 0);
          fs.mkdirSync(path.dirname(full), { recursive: true });
          const out = fs.createWriteStream(part);
          let got = 0;
          for await (const chunk of res.body) {
            out.write(chunk);
            got += chunk.length;
          }
          await new Promise((resolve, reject) => out.end((err) => (err ? reject(err) : resolve())));
          if (total && got !== total) throw new Error(`ukuran tidak cocok ${got} != ${total}`);
          fs.renameSync(part, full);
          item.sizeBytes = got;
          item.status = 'done';
          item.downloadedAt = nowIso();
          item.downloadError = undefined;
          totalBytes += got;
          log(`  OK #${item.index} ${item.file} (${(got / 1048576).toFixed(1)} MB)`);
          return true;
        } catch (e) {
          try { fs.rmSync(part, { force: true }); } catch {}
          item.downloadError = String(e.message || e).slice(0, 180);
          if (attempt < 4) {
            const wait = 1500 * attempt;
            log(`  retry #${item.index} (${attempt}/4): ${item.downloadError} — tunggu ${wait}ms`);
            await sleep(wait);
          }
        }
      }
      item.status = 'error-download';
      log(`  GAGAL unduh #${item.index} ${item.file}: ${item.downloadError}`);
      return false;
    }
    async function worker() {
      while (nextIdx < todo.length) {
        const item = todo[nextIdx++];
        const ok = await downloadOne(item);
        if (ok) doneCount++; else failCount++;
        saveManifest(manifest);
      }
    }
    const workers = Array.from({ length: Math.min(OPTS.concurrency, Math.max(1, todo.length)) }, () => worker());
    await Promise.all(workers);

    manifest.updatedAt = nowIso();
    manifest.summary = {
      requested: manifest.items.length,
      done: manifest.items.filter((x) => x.status === 'done').length,
      failed: manifest.items.filter((x) => x.status && x.status.startsWith('error')).length,
    };
    saveManifest(manifest);
    log(`SELESAI: ${doneCount} baru diunduh, ${failCount} gagal, total ${manifest.summary.done}/${manifest.summary.requested} siap. Manifest: ${MANIFEST_PATH}`);
    if (failCount) exitCode = 2;
  }
} catch (e) {
  log('ERROR:', String(e?.stack || e).slice(0, 600));
  exitCode = 1;
} finally {
  await ctx.close().catch(() => {});
}
process.exit(exitCode);
