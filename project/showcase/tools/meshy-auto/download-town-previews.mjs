#!/usr/bin/env node
/**
 * Simpan HANYA preview (thumbnail cover) + metadata model komunitas Meshy hasil
 * pencarian (default: "town", kind=model) ke `downloads/town-preview/`:
 *   - previews/NNN_<nama>.<ext>   gambar cover tiap model (thumbnailUrl)
 *   - manifest.json               metadata semua model + status unduhan gambar
 *   - index.html                  galeri HTML statis (cari/filter, lazy-load gambar)
 *
 * Ringan: tidak mengunduh GLB (yang bisa 25–250 MB per model). Cocok untuk
 * menjelajah katalog tanpa memenuhi disk. Pencarian memakai endpoint yang sama
 * dengan `download-town.mjs` (Bearer token + x-device-id dari `.chrome-profile`,
 * Chrome dibuka terlihat sebentar untuk Cloudflare).
 *
 * Bisa dilanjutkan (resume): progres halaman (pageNum + pageToken) dan daftar
 * item disimpan di manifest.json. Kalau kena rate-limit 429, script berhenti
 * dengan rapi; jalankan ulang perintah yang sama untuk melanjutkan.
 *
 * Usage (dari folder ini):
 *   node download-town-previews.mjs                 # semua hasil pencarian "town"
 *   node download-town-previews.mjs --limit 200     # 200 teratas saja
 *   node download-town-previews.mjs --concurrency 6
 *   node download-town-previews.mjs --gallery-only  # hanya rebuild index.html
 *   node download-town-previews.mjs --fresh         # mulai ulang dari nol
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
    limit: 0,            // 0 = semua
    out: path.join(__dirname, 'downloads/town-preview'),
    profile: path.join(__dirname, '.chrome-profile'),
    concurrency: 6,
    delayMs: 700,        // jeda antar halaman pencarian (hindari 429)
    galleryOnly: false,
    fresh: false,
    headless: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--gallery-only') opts.galleryOnly = true;
    else if (a === '--fresh') opts.fresh = true;
    else if (a === '--headless') opts.headless = true;
    else if (a === '--search') opts.search = argv[++i];
    else if (a === '--kind') opts.kind = argv[++i];
    else if (a === '--limit') opts.limit = Number(argv[++i]);
    else if (a === '--out') opts.out = path.resolve(argv[++i]);
    else if (a === '--profile') opts.profile = path.resolve(argv[++i]);
    else if (a === '--concurrency') opts.concurrency = Math.max(1, Number(argv[++i]));
    else if (a === '--delay') opts.delayMs = Math.max(0, Number(argv[++i]));
    else throw new Error(`Argumen tidak dikenal: ${a}`);
  }
  if (!Number.isFinite(opts.limit) || opts.limit < 0) throw new Error('--limit tidak valid');
  if (!Number.isFinite(opts.delayMs)) throw new Error('--delay tidak valid');
  return opts;
}

const OPTS = parseArgs(process.argv.slice(2));
const PREVIEW_DIR = path.join(OPTS.out, 'previews');
const LOG_PATH = path.join(OPTS.out, 'download.log');
const MANIFEST_PATH = path.join(OPTS.out, 'manifest.json');
const GALLERY_PATH = path.join(OPTS.out, 'index.html');
fs.mkdirSync(PREVIEW_DIR, { recursive: true });
if (!OPTS.galleryOnly) fs.writeFileSync(LOG_PATH, '');

function log(...a) {
  const line = `[${new Date().toLocaleTimeString('id-ID', { hour12: false })}] ${a.join(' ')}`;
  console.log(line);
  try { fs.appendFileSync(LOG_PATH, line + '\n'); } catch {}
}

function slugify(s, max = 56) {
  const base = String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, max);
  return base || 'model';
}

function loadManifest() {
  if (!OPTS.fresh && fs.existsSync(MANIFEST_PATH)) {
    try {
      const m = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      m.items ||= [];
      m.pages ||= [];
      m.pagination ||= { nextPageNum: 1, nextPageToken: '', hasMore: true, completed: false };
      return m;
    } catch {}
  }
  return {
    version: 1, search: OPTS.search, kind: OPTS.kind,
    createdAt: nowIso(), updatedAt: nowIso(),
    pagination: { nextPageNum: 1, nextPageToken: '', hasMore: true, completed: false },
    pages: [], items: [],
  };
}
function saveManifest(m) {
  m.updatedAt = nowIso();
  const tmp = `${MANIFEST_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(m, null, 1) + '\n', 'utf8');
  fs.renameSync(tmp, MANIFEST_PATH);
}

function pickThumb(it) {
  const ci = it.coverItem || (it.items || []).find((x) => x.kind === 'model') || {};
  return ci.thumbnails?.thumbnailUrl
    || ci.tracedThumbnails?.thumbnailUrl
    || ci.thumbnails?.thumbnailNoBgUrl
    || ci.tracedThumbnails?.thumbnailNoBgUrl
    || ci.thumbnails?.solidThumbnailUrl
    || (Array.isArray(ci.imageUrls) ? ci.imageUrls[0] : '')
    || '';
}

function itemToRecord(it, index) {
  const ci = it.coverItem || (it.items || []).find((x) => x.kind === 'model') || {};
  const title = (it.title || ci.objectPrompt || it.slug || '').trim();
  return {
    index,
    postId: it.id,
    taskId: ci.refId || '',
    slug: it.slug || '',
    title: title.length > 140 ? title.slice(0, 137) + '…' : title || `Model #${index}`,
    fullTitle: title,
    author: it.author?.nickname || '',
    categories: it.categories || [],
    tags: (it.tags || []).slice(0, 12),
    stats: it.stats ? {
      views: it.stats.viewsCount ?? 0,
      downloads: it.stats.downloadsCount ?? 0,
      likes: it.stats.likesCount ?? 0,
      remixes: it.stats.remixesCount ?? 0,
    } : null,
    createdAt: it.createdAt || it.publishedAt || null,
    postUrl: `https://www.meshy.ai/id/posts/${it.slug ? it.slug + '-' : ''}${it.id}`,
    thumbUrl: pickThumb(it),
    local: '',
    bytes: 0,
    status: 'pending',
  };
}

function extFromUrlAndType(url, ct) {
  const u = (url.split('?')[0] || '').toLowerCase();
  if (u.endsWith('.png')) return '.png';
  if (u.endsWith('.webp')) return '.webp';
  if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return '.jpg';
  if (/png/i.test(ct || '')) return '.png';
  if (/webp/i.test(ct || '')) return '.webp';
  if (/jpe?g/i.test(ct || '')) return '.jpg';
  return '.img';
}

// ---------------------------------------------------------------------------
// Galeri HTML statis (self-contained, data dari manifest)
// ---------------------------------------------------------------------------
function buildGallery(m) {
  const items = (m.items || []).filter((x) => x.status === 'done' && x.local);
  const data = items.map((x) => ({
    i: x.index, t: x.title, a: x.author, f: x.local,
    d: x.stats?.downloads ?? 0, l: x.stats?.likes ?? 0, v: x.stats?.views ?? 0,
    k: (x.tags || []).join(' '), u: x.postUrl,
  }));
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  const title = `Meshy "${OPTS.search}" — Galeri Preview (${items.length} model)`;
  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title.replace(/"/g, '&quot;')}</title>
<link rel="icon" href="data:," />
<style>
  :root { --bg:#0b0f17; --panel:#111827; --border:#223049; --text:#e6edf8; --muted:#93a3b8; --accent:#38bdf8; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--text); font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; font-size:13px; }
  header { position:sticky; top:0; z-index:5; background:rgba(11,15,23,.92); backdrop-filter:blur(8px); border-bottom:1px solid var(--border); padding:12px 16px; display:flex; flex-wrap:wrap; align-items:center; gap:10px; }
  header h1 { font-size:15px; margin:0; letter-spacing:.01em; }
  .pill { font-size:11px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:#7dd3fc; background:#10283b; border:1px solid #1c4a68; border-radius:999px; padding:3px 9px; white-space:nowrap; }
  .pill.soft { color:#a5b4cc; background:#182033; border-color:#2a3a57; }
  .spacer { flex:1 1 auto; }
  #q { background:#0d1420; border:1px solid var(--border); border-radius:9px; color:var(--text); padding:7px 11px; font:inherit; width:min(320px,100%); outline:none; }
  #q:focus { border-color:var(--accent); }
  main { padding:14px 16px 40px; }
  #grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(190px, 1fr)); gap:12px; }
  .card { background:var(--panel); border:1px solid var(--border); border-radius:12px; overflow:hidden; display:flex; flex-direction:column; min-width:0; }
  .card .thumb { position:relative; aspect-ratio:1/1; background:#0a0e16; overflow:hidden; }
  .card img { width:100%; height:100%; object-fit:cover; display:block; transition:transform .25s ease; }
  .card:hover img { transform:scale(1.04); }
  .card .num { position:absolute; top:7px; left:7px; font:600 10.5px ui-monospace,Consolas,monospace; background:rgba(8,12,19,.72); color:#cfe3f8; border:1px solid rgba(56,90,140,.6); border-radius:6px; padding:2px 6px; }
  .card .body { padding:8px 9px 10px; display:flex; flex-direction:column; gap:4px; min-width:0; flex:1 1 auto; }
  .card .ttl { font-size:12.5px; font-weight:600; line-height:1.35; color:#e8f1fd; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; overflow-wrap:anywhere; }
  .card .auth { font-size:11px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .card .meta { margin-top:auto; display:flex; align-items:center; justify-content:space-between; gap:6px; font-size:11px; color:var(--muted); }
  .card .meta a { color:#7dd3fc; text-decoration:none; white-space:nowrap; }
  .card .meta a:hover { text-decoration:underline; }
  #empty { padding:40px 10px; text-align:center; color:var(--muted); display:none; }
</style>
</head>
<body>
<header>
  <h1>🏘️ Meshy "<span id="term"></span>" — Galeri Preview</h1>
  <span class="pill" id="countPill">—</span>
  <span class="pill soft">hanya preview (thumbnail), bukan GLB</span>
  <span class="spacer"></span>
  <input id="q" type="search" placeholder="Cari judul, pembuat, tag…" autocomplete="off" />
</header>
<main>
  <div id="grid"></div>
  <div id="empty">Tidak ada model yang cocok dengan pencarian.</div>
</main>
<script>
const ITEMS = ${json};
const TERM = ${JSON.stringify(OPTS.search)};
document.getElementById("term").textContent = TERM;
const grid = document.getElementById("grid");
const countPill = document.getElementById("countPill");
const q = document.getElementById("q");
const empty = document.getElementById("empty");
const frag = document.createDocumentFragment();
for (const it of ITEMS) {
  const card = document.createElement("div");
  card.className = "card";
  card.dataset.hay = (it.t + " " + it.a + " " + it.k).toLowerCase();
  const img = document.createElement("img");
  img.loading = "lazy"; img.decoding = "async"; img.src = it.f; img.alt = it.t;
  const th = document.createElement("div"); th.className = "thumb";
  th.appendChild(img);
  const num = document.createElement("span"); num.className = "num"; num.textContent = "#" + String(it.i).padStart(3, "0");
  th.appendChild(num);
  const body = document.createElement("div"); body.className = "body";
  const ttl = document.createElement("div"); ttl.className = "ttl"; ttl.textContent = it.t; ttl.title = it.t;
  const auth = document.createElement("div"); auth.className = "auth"; auth.textContent = "@" + (it.a || "unknown");
  const meta = document.createElement("div"); meta.className = "meta";
  const stats = document.createElement("span"); stats.textContent = "⬇ " + it.d + " · ♥ " + it.l;
  const link = document.createElement("a"); link.href = it.u; link.target = "_blank"; link.rel = "noopener"; link.textContent = "Meshy ↗";
  meta.appendChild(stats); meta.appendChild(link);
  body.appendChild(ttl); body.appendChild(auth); body.appendChild(meta);
  card.appendChild(th); card.appendChild(body);
  frag.appendChild(card);
}
grid.appendChild(frag);
function applyFilter() {
  const term = q.value.trim().toLowerCase();
  let shown = 0;
  for (const c of grid.children) {
    const ok = !term || c.dataset.hay.includes(term);
    c.style.display = ok ? "" : "none";
    if (ok) shown++;
  }
  countPill.textContent = (term ? shown + " / " : "") + ITEMS.length + " model";
  empty.style.display = shown ? "none" : "block";
}
q.addEventListener("input", applyFilter);
applyFilter();
</script>
</body>
</html>
`;
  fs.writeFileSync(GALLERY_PATH, html, 'utf8');
  return items.length;
}

// ---------------------------------------------------------------------------
async function main() {
  const manifest = loadManifest();
  if (OPTS.galleryOnly) {
    const n = buildGallery(manifest);
    log(`Galeri dibangun ulang: ${GALLERY_PATH} (${n} preview)`);
    return 0;
  }

  log(`Membuka Chrome${OPTS.headless ? ' (headless)' : ''} dengan profil ${OPTS.profile}`);
  fs.mkdirSync(OPTS.profile, { recursive: true });
  const args = ['--disable-blink-features=AutomationControlled', '--hide-crash-restore-bubble'];
  if (!OPTS.headless) args.push('--start-maximized');
  const ctx = await chromium.launchPersistentContext(OPTS.profile, {
    channel: 'chrome', headless: OPTS.headless,
    viewport: OPTS.headless ? { width: 1500, height: 950 } : null,
    acceptDownloads: true, locale: 'id-ID', timezoneId: 'Asia/Jakarta',
    args, ignoreDefaultArgs: ['--enable-automation'],
  });
  ctx.setDefaultTimeout(30000);
  const page = ctx.pages()[0] || (await ctx.newPage());
  let auth = '', deviceId = '';
  page.on('request', (req) => {
    const h = req.headers();
    if (h.authorization && /^Bearer /.test(h.authorization)) auth = h.authorization;
    if (h['x-device-id']) deviceId = h['x-device-id'];
  });
  const waitAuth = async (ms = 45000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (auth) return; await sleep(300); }
    throw new Error('Token API Meshy tidak tertangkap (login di .chrome-profile dulu).');
  };
  async function apiGet(apiPath) {
    const r = await page.evaluate(async ({ apiPath, auth, deviceId }) => {
      const headers = { authorization: auth };
      if (deviceId) headers['x-device-id'] = deviceId;
      const res = await fetch(apiPath, { headers });
      const text = await res.text();
      return { status: res.status, text };
    }, { apiPath, auth, deviceId });
    let json = null; try { json = JSON.parse(r.text); } catch {}
    if (r.status === 401) {
      log('  [auth] 401 — reload halaman untuk refresh token…');
      auth = '';
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      await waitAuth(45000);
      return apiGet(apiPath);
    }
    return { status: r.status, json, text: r.text };
  }

  try {
    const searchUrl = `https://www.meshy.ai/id/search/${encodeURIComponent(OPTS.search)}?kind=${encodeURIComponent(OPTS.kind)}`;
    log(`Buka ${searchUrl}`);
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await waitAuth(45000);
    log('Auth tertangkap. Menelusuri halaman pencarian…');

    const seenRefs = new Set(manifest.items.map((x) => x.taskId).filter(Boolean));
    const seenPosts = new Set(manifest.items.map((x) => x.postId).filter(Boolean));
    let { nextPageNum, nextPageToken, hasMore, completed } = manifest.pagination;
    let pagesFetched = 0;
    let rateLimited = false;
    if (!completed && manifest.items.length >= 20 && OPTS.limit && manifest.items.length >= OPTS.limit) {
      hasMore = false; // limit sudah terpenuhi dari run sebelumnya
    }
    while (hasMore && !completed && (OPTS.limit === 0 || manifest.items.length < OPTS.limit)) {
      const qs = nextPageNum === 1
        ? `/meshyd-api/web/v1/community/posts/search?locale=id&search=${encodeURIComponent(OPTS.search)}`
        : `/meshyd-api/web/v1/community/posts/search?locale=id&search=${encodeURIComponent(OPTS.search)}&pageNum=${nextPageNum}&pageToken=${encodeURIComponent(nextPageToken)}`;
      let res = null;
      let attempt = 0;
      const waits = [15000, 30000, 45000, 60000, 90000];
      while (true) {
        res = await apiGet(qs);
        if (res.status === 200 && res.json?.result) break;
        if (res.status === 429) {
          if (attempt >= waits.length) { rateLimited = true; break; }
          const w = waits[attempt++];
          log(`  [429] rate-limit di halaman ${nextPageNum} — tunggu ${Math.round(w / 1000)}s (percobaan ${attempt}/${waits.length})…`);
          await sleep(w);
          continue;
        }
        throw new Error(`Search API gagal halaman ${nextPageNum}: HTTP ${res.status} ${String(res.text).slice(0, 160)}`);
      }
      if (rateLimited) { log('  Rate-limit belum pulih; progres disimpan, jalankan ulang nanti untuk lanjut.'); break; }
      const items = res.json.result.items || [];
      let added = 0;
      for (const it of items) {
        const ci = it.coverItem || (it.items || []).find((x) => x.kind === 'model') || {};
        if ((ci.kind || 'model') !== 'model') continue;
        if (seenPosts.has(it.id)) continue;
        seenPosts.add(it.id);
        if (ci.refId) seenRefs.add(ci.refId);
        const rec = itemToRecord(it, manifest.items.length + 1);
        manifest.items.push(rec);
        added++;
        if (OPTS.limit && manifest.items.length >= OPTS.limit) break;
      }
      manifest.pages.push({ pageNum: nextPageNum, items: items.length, added, at: nowIso() });
      nextPageToken = res.json.result.nextPageToken || '';
      hasMore = Boolean(res.json.result.hasMore && nextPageToken);
      if (!items.length) { hasMore = false; }
      if (!hasMore) completed = true;
      nextPageNum++;
      manifest.pagination = { nextPageNum, nextPageToken, hasMore, completed };
      saveManifest(manifest);
      pagesFetched++;
      if (pagesFetched === 1 || pagesFetched % 5 === 0 || !hasMore) {
        log(`  halaman ${nextPageNum - 1}: +${added} model (total ${manifest.items.length})${hasMore ? '' : ' — selesai'}`);
      }
      if (hasMore && (OPTS.limit === 0 || manifest.items.length < OPTS.limit)) await sleep(OPTS.delayMs);
    }
    log(`Penelusuran selesai: ${manifest.items.length} model (halaman ${pagesFetched} diproses run ini)${completed ? '' : ', masih ada halaman berikutnya — jalankan ulang untuk lanjut'}.`);

    // ---- Unduh thumbnail yang belum punya file lokal ----------------------
    const usedNames = new Set(manifest.items.map((x) => path.basename(x.local || '')).filter(Boolean));
    const queue = [];
    for (const it of manifest.items) {
      if (it.local && it.status === 'done' && fs.existsSync(path.join(OPTS.out, it.local))) continue;
      if (!it.thumbUrl) { it.status = 'no-thumb'; continue; }
      if (it.local && fs.existsSync(path.join(OPTS.out, it.local))) {
        it.status = 'done'; it.bytes = fs.statSync(path.join(OPTS.out, it.local)).size; continue;
      }
      queue.push(it);
    }
    log(`Thumbnail perlu diunduh: ${queue.length} (sudah ada: ${manifest.items.length - queue.length})`);
    let nextIdx = 0, okCount = 0, failCount = 0, totalBytes = 0;
    async function fetchOne(it) {
      for (let attempt = 1; attempt <= 4; attempt++) {
        try {
          const res = await fetch(it.thumbUrl, { redirect: 'follow' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const ct = res.headers.get('content-type') || '';
          const buf = Buffer.from(await res.arrayBuffer());
          if (!buf.length) throw new Error('kosong');
          const ext = extFromUrlAndType(it.thumbUrl, ct);
          let stem = `${String(it.index).padStart(3, '0')}_${slugify(it.title)}`;
          if (usedNames.has(stem + ext)) stem += `_${it.postId.slice(0, 8)}`;
          if (usedNames.has(stem + ext)) stem += `_${it.index}`;
          const name = stem + ext;
          fs.writeFileSync(path.join(PREVIEW_DIR, name), buf);
          usedNames.add(name);
          it.local = `previews/${name}`;
          it.bytes = buf.length;
          it.status = 'done';
          it.downloadedAt = nowIso();
          it.error = undefined;
          totalBytes += buf.length;
          return true;
        } catch (e) {
          it.error = String(e.message || e).slice(0, 160);
          if (attempt < 4) await sleep(800 * attempt);
        }
      }
      it.status = 'error';
      return false;
    }
    async function worker() {
      while (nextIdx < queue.length) {
        const it = queue[nextIdx++];
        const ok = await fetchOne(it);
        if (ok) okCount++; else failCount++;
        if ((okCount + failCount) % 25 === 0) {
          saveManifest(manifest);
          log(`  thumbnail ${okCount + failCount}/${queue.length} (${(totalBytes / 1048576).toFixed(1)} MB)`);
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(OPTS.concurrency, Math.max(1, queue.length)) }, () => worker()));

    const done = manifest.items.filter((x) => x.status === 'done').length;
    manifest.summary = {
      models: manifest.items.length,
      previewsDone: done,
      previewsFailed: failCount,
      previewsNoThumb: manifest.items.filter((x) => x.status === 'no-thumb').length,
      totalPreviewMB: Number((manifest.items.reduce((a, x) => a + (x.bytes || 0), 0) / 1048576).toFixed(1)),
      pagesVisited: manifest.pages.length,
      completed,
      rateLimited,
    };
    saveManifest(manifest);
    const galleryCount = buildGallery(manifest);
    log(`SELESAI: ${done}/${manifest.items.length} preview tersimpan (${(manifest.items.reduce((a, x) => a + (x.bytes || 0), 0) / 1048576).toFixed(1)} MB), ${failCount} gagal.`);
    log(`Manifest: ${MANIFEST_PATH}`);
    log(`Galeri  : ${GALLERY_PATH} (${galleryCount} gambar)`);
    return 0;
  } finally {
    await ctx.close().catch(() => {});
  }
}

main().then((code) => process.exit(code || 0)).catch((e) => {
  log('ERROR:', String(e?.stack || e).slice(0, 700));
  process.exit(1);
});
