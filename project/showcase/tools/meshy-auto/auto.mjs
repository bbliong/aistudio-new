#!/usr/bin/env node
/**
 * Meshy preset-animation batch exporter (Playwright).
 *
 * Flow per batch (default 14 animations):
 *   1. Add the batch's animations to the selected model (from the preset library, DOM order).
 *   2. Export "Semua Ditambahkan" (glb, Mixamo, single file) as a local download
 *      (Google Drive save is optional via --sink drive|both).
 *   3. Delete the batch's animations from the model.
 *   4. Repeat for the next batch. State is checkpointed in state/run-state.json so an
 *      interrupted run can resume without re-exporting finished batches.
 *
 * Login uses a persistent Chrome profile (.chrome-profile) so the Meshy session survives
 * between runs. Run once with --login-only (or just run normally and log in in the opened
 * window) and the script continues automatically after login is detected.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_TASK_ID = '01a291b4-19e6-737d-baf4-c9b3d9d55eab'; // naoki_remesh_meshy

const SEL = {
  loginBtn: '[data-testid="header-login-btn"]',
  avatarBtn: '[data-testid="header-avatar-btn"]',
  sidebarAnimate: '[data-testid="workspace-sidebar-animate-btn"]',
  sidebarAssets: '[data-testid="workspace-sidebar-assets-btn"]',
  cards: '[data-testid="animate-card"]',
  addBtn: '[data-testid="animate-card-add-btn"]',
  removeBtn: '[data-testid="animate-card-remove-btn"]',
  libraryTab: '[data-testid="animate-library-tab"]',
  addedTab: '[data-testid="animate-added-tab"]',
  viewerDownloadBtn: '[data-testid="viewer-download-btn"]',
  downloadDialog: '[role="dialog"]:has([data-testid="download-confirm-btn"])',
  formatBtn: '[data-testid="download-format-btn"]',
  skeletonBtn: '[data-testid="download-skeleton-template-select"]',
  scopeSelect: '[data-testid="download-animation-scope-select"]',
  singleFileSwitch: '[data-testid="download-single-file-switch"]',
  confirmBtn: '[data-testid="download-confirm-btn"]',
  cloudBtn: '[data-testid="download-save-to-cloud-btn"]',
};

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const opts = {
    batchSize: 14,
    startBatch: 1,
    endBatch: 0, // 0 = until last batch
    startIndex: 0, // 0 = derive from batches; >0 = 1-based animation index override
    sink: 'local', // local | drive | both
    out: path.join(__dirname, 'downloads'),
    profile: path.join(__dirname, '.chrome-profile'),
    model: 'naoki_remesh_meshy',
    taskId: DEFAULT_TASK_ID,
    format: 'glb',
    headless: false,
    loginOnly: false,
    clearAddedOnly: false,
    dryRun: false,
    noDelete: false,
    clearLeftovers: true,
    loginTimeoutSec: 900,
    exportTimeoutSec: 600,
    saveTimeoutSec: 900,
    retries: 2,
    fresh: false,
    uiMode: false, // false = API-driven (fast); true = legacy UI click flow
    repairSelections: '', // comma list of animationSelection ids for a one-off repair export
  };
  const boolKeys = new Set(['headless', 'loginOnly', 'clearAddedOnly', 'dryRun', 'noDelete', 'clearLeftovers', 'fresh', 'uiMode']);
  const numKeys = new Set(['batchSize', 'startBatch', 'endBatch', 'startIndex', 'loginTimeoutSec', 'exportTimeoutSec', 'saveTimeoutSec', 'retries']);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    let key = a.slice(2);
    let val;
    const eq = key.indexOf('=');
    if (eq >= 0) { val = key.slice(eq + 1); key = key.slice(0, eq); }
    if (key.startsWith('no-')) {
      key = key.slice(3).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      if (key in opts) opts[key] = false;
      else if (key === 'delete') opts.noDelete = true;
      continue;
    }
    key = key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (!(key in opts)) {
      console.warn(`[warn] arg tidak dikenal: --${a.slice(2)}`);
      continue;
    }
    if (boolKeys.has(key)) {
      opts[key] = val === undefined ? true : !/^(0|false|no)$/i.test(val);
    } else if (numKeys.has(key)) {
      if (val === undefined) val = argv[++i];
      opts[key] = Number(val);
    } else {
      if (val === undefined) val = argv[++i];
      opts[key] = val;
    }
  }
  if (!['both', 'local', 'drive'].includes(opts.sink)) throw new Error('--sink harus both|local|drive');
  opts.out = path.resolve(opts.out);
  opts.profile = path.resolve(opts.profile);
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const stateDir = path.join(__dirname, 'state');
const logsDir = path.join(__dirname, 'logs');
const shotsDir = path.join(__dirname, 'screenshots');
for (const d of [stateDir, logsDir, shotsDir, opts.out]) fs.mkdirSync(d, { recursive: true });

const runStamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const logFile = path.join(logsDir, `run-${runStamp}.log`);
const logStream = fs.createWriteStream(logFile, { flags: 'a' });
function log(msg) {
  const line = `[${new Date().toLocaleTimeString('id-ID', { hour12: false })}] ${msg}`;
  console.log(line);
  logStream.write(line + '\n');
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmtMB = (b) => `${(b / 1048576).toFixed(2)} MB`;

function readJson(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJsonAtomic(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

// ---------------------------------------------------------------------------
// Persistent browser + network capture
// ---------------------------------------------------------------------------
const netLog = [];
let deleteOkCount = 0;
let lastNetWrite = 0;
// Captured Meshy API credentials + preset library map (parsed from the app's
// JS chunk that defines every preset clip with its numeric animationSelection id).
let apiAuth = '';
let apiDeviceId = '';
let apiAuthAt = 0;
let presetEntries = null; // [{key, basename, selection, tag, ...}] in source order
function flushNetLog() {
  const now = Date.now();
  if (now - lastNetWrite < 1000) return;
  lastNetWrite = now;
  try { writeJsonAtomic(path.join(stateDir, 'last-network.json'), netLog.slice(-120)); } catch {}
}
// Parses the minified preset map from the app chunk:
//   Key_or_"Key":{previewUrl:t+"X.webm",animationSelection:N,category:"..",subCategory:"..",isFree:!0,clipPath:"..",tag:".."}
// Walking = -2 and Running = -1 are the two non-removable built-ins.
function parsePresetEntries(srcText) {
  const out = [];
  const re = /(?:"([^"]+)"|([\w$]+)):\{previewUrl:[^,]*?"([^"]+\.webm)",animationSelection:(-?\d+),category:"([^"]+)"(?:,subCategory:"([^"]*)")?(?:,isFree:(!?0|!?1|true|false))?(?:,clipPath:"([^"]*)")?(?:,tag:"([^"]*)")?\}/g;
  let m;
  while ((m = re.exec(srcText))) {
    out.push({
      key: m[1] ?? m[2],
      basename: m[3].replace(/\.webm$/i, ''),
      selection: Number(m[4]),
      category: m[5],
      sub: m[6] || '',
      tag: m[9] || '',
    });
  }
  return out;
}
function attachNetCapture(page) {
  page.on('request', async (req) => {
    if (!/meshyd-api/.test(req.url())) return;
    const now = Date.now();
    if (apiAuth && now - apiAuthAt < 30000) return;
    try {
      const h = await req.allHeaders();
      if (h.authorization && /^Bearer /.test(h.authorization)) {
        apiAuth = h.authorization;
        apiDeviceId = h['x-device-id'] || apiDeviceId;
        apiAuthAt = now;
      }
    } catch {}
  });
  page.on('response', async (res) => {
    try {
      const req = res.request();
      const url = res.url();
      if (req.method() === 'DELETE' && /\/animation-actions\//.test(url) && res.status() >= 200 && res.status() < 300) deleteOkCount++;
      // Capture the chunk that defines the preset animation library map.
      if (!presetEntries && /\.js(\?|$)/.test(url) && /meshy\.ai/.test(url)) {
        const ct = res.headers()['content-type'] || '';
        if (/javascript|ecmascript/i.test(ct)) {
          const text = await res.text().catch(() => '');
          if (text.includes('animationSelection:')) {
            const entries = parsePresetEntries(text);
            if (entries.length >= 300) {
              presetEntries = entries;
              try { writeJsonAtomic(path.join(stateDir, 'preset-map.json'), { capturedAt: new Date().toISOString(), entries }); } catch {}
              log(`  [preset] Peta library terekam dari chunk: ${entries.length} preset (Walking=-2, Running=-1).`);
            }
          }
        }
      }
      if (!/meshyd-api|meshy\.ai\/.*\/api\/|googleapis|drive|export|download|save/i.test(url)) return;
      if (/\.(js|css|png|jpg|jpeg|webp|svg|woff2?|webm|mp4|wasm)(\?|$)/i.test(url)) return;
      const method = req.method();
      const status = res.status();
      const interesting = method !== 'GET' || /drive|export|download|cloud|save|animat|googleapis/i.test(url) || status >= 400;
      const entry = { t: new Date().toISOString(), method, status, url: url.replace('https://www.meshy.ai', ''), body: '' };
      if (interesting && /meshyd-api|googleapis/i.test(url)) {
        try {
          const ct = res.headers()['content-type'] || '';
          if (/json|text/i.test(ct)) entry.body = (await res.text()).slice(0, 4000);
        } catch {}
      }
      netLog.push(entry);
      if (netLog.length > 600) netLog.shift();
      flushNetLog();
      if (interesting) {
        const b = entry.body ? ` :: ${entry.body.slice(0, 200).replace(/\s+/g, ' ')}` : '';
        log(`  [net] ${method} ${status} ${entry.url.slice(0, 170)}${b}`);
      }
    } catch {}
  });
  page.on('dialog', async (d) => {
    log(`  [browser dialog] ${d.type()}: ${d.message().slice(0, 200)}`);
    try { await d.accept(); } catch {}
  });
  page.on('pageerror', (err) => log(`  [pageerror] ${String(err).slice(0, 200)}`));
}

async function launchBrowser() {
  fs.mkdirSync(opts.profile, { recursive: true });
  const args = ['--disable-blink-features=AutomationControlled', '--hide-crash-restore-bubble'];
  if (!opts.headless) args.push('--start-maximized');
  const ctx = await chromium.launchPersistentContext(opts.profile, {
    channel: 'chrome',
    headless: opts.headless,
    viewport: opts.headless ? { width: 1600, height: 950 } : null,
    acceptDownloads: true,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    args,
    ignoreDefaultArgs: ['--enable-automation'],
  });
  ctx.setDefaultTimeout(30000);
  const page = ctx.pages()[0] || (await ctx.newPage());
  attachNetCapture(page);
  ctx.on('page', (p) => { if (p !== page) attachNetCapture(p); });
  return { ctx, page };
}

// ---------------------------------------------------------------------------
// Meshyd REST helpers (same-origin fetch with the browser's Bearer token)
// ---------------------------------------------------------------------------
async function requireAuth(page, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (!apiAuth && Date.now() < deadline) await sleep(300);
  if (!apiAuth) throw new Error('Token API Meshy tidak tertangkap (auth header kosong).');
}
// If the API returns 401 the JWT likely expired: reload the page so the app
// refreshes its token, wait for the new header, then the caller can retry.
async function recoverAuth(page) {
  log('  [auth] 401 — memuat ulang halaman untuk refresh token...');
  apiAuth = '';
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await sleep(2500);
  await requireAuth(page, 30000);
}
async function apiFetch(page, method, apiPath, body = null) {
  await requireAuth(page);
  const run = () => page.evaluate(async ({ method, apiPath, auth, deviceId, body }) => {
    const headers = { authorization: auth };
    if (deviceId) headers['x-device-id'] = deviceId;
    if (body) headers['content-type'] = 'application/json';
    const res = await fetch(apiPath, { method, headers, body: body ? JSON.stringify(body) : undefined });
    let text = '';
    try { text = await res.text(); } catch {}
    return { status: res.status, text };
  }, { method, apiPath, auth: apiAuth, deviceId: apiDeviceId, body });
  let r = await run().catch((e) => { throw new Error(`API ${method} ${apiPath} gagal: ${e.message}`); });
  if (r.status === 401) {
    await recoverAuth(page);
    r = await run();
  }
  return r;
}

// Current animations attached to the model (source of truth on the server):
// task.result.animate.actions = [{actionType, type, clipSlug, ...}].
// Walking & Running are the two permanent built-ins.
const BUILTIN_ACTIONS = new Set(['Walking', 'Running']);
async function getServerActions(page) {
  const r = await apiFetch(page, 'GET', `/meshyd-api/web/v2/tasks/${opts.taskId}`);
  if (r.status !== 200) throw new Error(`GET task gagal (${r.status}): ${r.text.slice(0, 200)}`);
  const j = JSON.parse(r.text);
  const actions = j?.result?.result?.animate?.actions;
  if (!Array.isArray(actions)) throw new Error('Struktur task JSON tidak berisi result.animate.actions.');
  return actions.map((a) => ({ actionType: String(a.actionType || ''), clipSlug: String(a.clipSlug || ''), type: String(a.type || '') }));
}
async function apiDeleteAction(page, actionType) {
  const r = await apiFetch(page, 'DELETE', `/meshyd-api/web/v2/tasks/${opts.taskId}/animation-actions/${encodeURIComponent(actionType)}`);
  return r.status;
}
// Removes every removable animation from the model (must leave built-ins only).
// API-driven: instant, no DOM clicking, no page refresh. Returns {initial, removed, remaining}.
async function clearAddedViaApi(page, logPrefix = '') {
  const actions = await getServerActions(page);
  const initial = actions.length;
  const removable = actions.filter((a) => !BUILTIN_ACTIONS.has(a.actionType));
  let removed = 0;
  for (const a of removable) {
    let st = await apiDeleteAction(page, a.actionType);
    if (st === 401) st = await apiDeleteAction(page, a.actionType); // token recovered inside apiFetch; retry once
    if (st === 404) {
      log(`${logPrefix}   [api] "${a.actionType}" sudah tidak ada di server (404) — dilewati.`);
      removed++;
      continue;
    }
    if (st < 200 || st >= 300) {
      // The server list can be eventually-consistent: an action deleted moments
      // ago may still appear in a fresh GET while DELETE now answers 400
      // "Invalid action". Confirm against a fresh GET before failing.
      await sleep(900);
      const stillListed = (await getServerActions(page)).some((x) => x.actionType === a.actionType);
      if (!stillListed) {
        log(`${logPrefix}   [api] "${a.actionType}" tidak lagi ada di GET task (HTTP ${st}) — dianggap sudah terhapus.`);
        removed++;
        continue;
      }
      st = await apiDeleteAction(page, a.actionType);
      if (st < 200 || st >= 300) throw new Error(`DELETE animation-actions/${a.actionType} gagal (HTTP ${st}).`);
    }
    removed++;
    if (logPrefix && (removed <= 3 || removed % 5 === 0)) log(`${logPrefix}   - (${removed}/${removable.length}) "${a.actionType}" dihapus via API`);
    await sleep(120 + Math.floor(Math.random() * 80));
  }
  // Verify the server list is back to built-ins only. Stale entries may flap
  // back into the GET right after a delete, so re-check (and re-delete) a few
  // rounds before giving up.
  let remaining = [];
  for (let round = 0; round < 4; round++) {
    remaining = (await getServerActions(page)).map((a) => a.actionType);
    const bad = remaining.filter((x) => !BUILTIN_ACTIONS.has(x));
    if (!bad.length) break;
    if (round < 3) {
      log(`${logPrefix}   [verify] GET masih memuat ${bad.length} animasi non-built-in (${bad.slice(0, 3).join(', ')}${bad.length > 3 ? ', ...' : ''}) — cek ulang ronde ${round + 1}...`);
      await sleep(1500);
      for (const x of bad) await apiDeleteAction(page, x).catch(() => {});
    }
  }
  const badRemain = remaining.filter((x) => !BUILTIN_ACTIONS.has(x));
  if (badRemain.length) throw new Error(`Masih ada animasi non-built-in setelah delete via API: ${badRemain.join(', ')}`);
  return { initial, removed, remaining };
}
// Adds one preset by its numeric animationSelection id (the same payload the
// UI posts: {"animationSelection": N}). No-op when already attached.
async function apiAddSelection(page, selection) {
  const r = await apiFetch(page, 'POST', `/meshyd-api/web/v2/tasks/${opts.taskId}/animation-actions`, { animationSelection: selection });
  return r;
}

// ---------------------------------------------------------------------------
// Preset library map → animationSelection assignment
// ---------------------------------------------------------------------------
// Resolves the map from the captured chunk (falls back to state/preset-map.json
// captured on an earlier run) and assigns a numeric animationSelection id to
// every plan card. Library cards only expose the preview basename, so names
// that map to 2 presets (base + "_inplace" twin sharing one preview) are
// disambiguated by consuming entries in source order — verified against real
// add clicks (Backflip → 452 then 601, walking_2 → 566 then 692). The one
// single-card twin (BackLeft_run) shows the InPlace variant (606) in the UI.
async function ensurePresetMap(page) {
  if (presetEntries?.length) return presetEntries;
  const deadline = Date.now() + 12000;
  while (!presetEntries && Date.now() < deadline) await sleep(300);
  if (presetEntries?.length) return presetEntries;
  const saved = readJson(path.join(stateDir, 'preset-map.json'));
  if (saved?.entries?.length >= 300) {
    presetEntries = saved.entries;
    log(`  [preset] Memakai peta preset tersimpan (${presetEntries.length} entri).`);
    return presetEntries;
  }
  throw new Error('Peta preset library belum terekam. Jalankan ulang (chunk JS akan dimuat saat halaman dibuka).');
}
function assignSelections(plan, entries) {
  const queues = new Map();
  for (const e of entries) {
    if (!queues.has(e.basename)) queues.set(e.basename, []);
    queues.get(e.basename).push(e.selection);
  }
  // Single-card twins: the sidebar shows the InPlace variant, so queue it first.
  const domCount = new Map();
  for (const c of plan.cards) domCount.set(c.action, (domCount.get(c.action) || 0) + 1);
  for (const [base, count] of domCount) {
    const q = queues.get(base) || [];
    const tags = (entries.filter((e) => e.basename === base) || []).map((e) => (e.tag === 'InPlace' ? 1 : 0));
    if (count === 1 && q.length > 1 && tags.includes(1)) {
      q.sort((a, b) => (entries.find((e) => e.selection === b).tag === 'InPlace' ? 1 : 0) - (entries.find((e) => e.selection === a).tag === 'InPlace' ? 1 : 0));
    }
  }
  const keyBySel = new Map(entries.map((e) => [e.selection, e.key]));
  const unresolved = [];
  plan.cards.forEach((c, i) => {
    const q = queues.get(c.action);
    const sel = q && q.length ? q.shift() : null;
    c.selection = sel;
    c.clipKey = sel != null ? (keyBySel.get(sel) || null) : null;
    if (sel == null) unresolved.push(i + 1);
  });
  if (unresolved.length) throw new Error(`Kartu tanpa selection ID: #${unresolved.join(', #')}`);
  for (const b of plan.batches) {
    b.selections = b.indices.map((i) => plan.cards[i].selection);
    b.clipKeys = b.indices.map((i) => plan.cards[i].clipKey);
  }
}

// ---------------------------------------------------------------------------
// Login (persistent profile keeps the session)
// ---------------------------------------------------------------------------
async function pageHasAvatar(page) {
  try {
    return await page.evaluate((sel) => !!document.querySelector(sel), SEL.avatarBtn);
  } catch { return false; }
}
async function anyLoggedInPage(ctx) {
  for (const p of ctx.pages()) {
    if (p.isClosed()) continue;
    if (await pageHasAvatar(p)) return p;
  }
  return null;
}

async function ensureLoggedIn(ctx, page) {
  try {
    await page.goto('https://www.meshy.ai/id/workspace?sidebar=animate', { waitUntil: 'domcontentloaded', timeout: 60000 });
  } catch (e) {
    log(`[login] goto gagal: ${e.message}`);
  }
  await sleep(4000);

  // Cloudflare interstitial can take a few seconds in headed Chrome.
  for (let i = 0; i < 6; i++) {
    if (await pageHasAvatar(page)) break;
    const title = await page.title().catch(() => '');
    if (!/Tunggu|Just a moment|Attention/i.test(title)) break;
    await sleep(2500);
  }

  if (await pageHasAvatar(page)) {
    log(`[login] Sudah login (profil: ${opts.profile})`);
    return page;
  }

  log('');
  log('====================================================================');
  log(' BELUM LOGIN — silakan login di jendela Chrome yang terbuka.');
  log(' Gunakan Google / kode email / password Meshy. Script menunggu otomatis');
  log(` (timeout ${opts.loginTimeoutSec} detik). Jangan tutup jendela Chrome itu.`);
  log('====================================================================');
  log('');

  const deadline = Date.now() + opts.loginTimeoutSec * 1000;
  let lastNotice = 0;
  while (Date.now() < deadline) {
    await sleep(1500);
    const p = await anyLoggedInPage(ctx);
    if (p) {
      log('[login] Login terdeteksi! Menyimpan sesi ke profil...');
      await sleep(1500);
      if (p !== page && !page.isClosed()) {
        // Another tab logged in; reload our page so it picks up the session.
        try { await page.reload({ waitUntil: 'domcontentloaded' }); } catch {}
        await sleep(2000);
      }
      await saveStorageState(ctx);
      return page;
    }
    if (Date.now() - lastNotice > 30000) {
      lastNotice = Date.now();
      const left = Math.round((deadline - Date.now()) / 1000);
      log(`[login] masih menunggu login... (${left}s)`);
    }
  }
  throw new Error('Timeout menunggu login Meshy. Jalankan ulang script dan login di jendela Chrome.');
}

async function saveStorageState(ctx) {
  try {
    const file = path.join(stateDir, 'storage.json');
    await ctx.storageState({ path: file });
    log(`[login] Profil tersimpan: ${opts.profile}`);
    log(`[login] Backup storageState: ${file}`);
  } catch (e) {
    log(`[login] Gagal simpan storageState: ${e.message}`);
  }
}

async function dismissOverlays(page) {
  for (let i = 0; i < 3; i++) {
    try { await page.keyboard.press('Escape'); } catch {}
    await sleep(200);
  }
}

// ---------------------------------------------------------------------------
// Select Naoki model and open it in the Animate workspace
// ---------------------------------------------------------------------------
async function isModelSelected(page) {
  try {
    return await page.evaluate((model) => {
      const txt = document.body.innerText || '';
      const notice = /Pilih Model \/ Model bertekstur untuk di-rig/i.test(txt);
      const nameOk = txt.includes(model);
      const cards = document.querySelectorAll('[data-testid="animate-card"]').length;
      return cards > 0 && nameOk && !notice;
    }, opts.model);
  } catch {
    return false;
  }
}

async function findModelAssetCardIndex(page) {
  return await page.evaluate(({ taskId, model }) => {
    const cards = [...document.querySelectorAll('[data-testid="assets-card"]')];
    const info = cards.map((c) => {
      const imgs = [...c.querySelectorAll('img')]
        .map((i) => (i.getAttribute('src') || '') + ' ' + (i.getAttribute('srcset') || ''))
        .join(' ');
      const txt = (c.innerText || '').replace(/\s+/g, ' ').trim();
      return { hasTask: imgs.includes(taskId), txt };
    });
    let idx = info.findIndex((x) => x.hasTask);
    if (idx < 0) idx = info.findIndex((x) => x.txt.includes(model));
    return { idx, count: cards.length, sample: info.slice(0, 4).map((x) => x.txt.slice(0, 40)) };
  }, { taskId: opts.taskId, model: opts.model });
}

async function selectModelAndOpenAnimate(ctx, page) {
  log(`[model] Membuka workspace Animate & memilih "${opts.model}" (task ${opts.taskId})...`);
  await page.goto('https://www.meshy.ai/id/workspace?sidebar=animate', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 8; i++) {
    const t = await page.title().catch(() => '');
    if (!/Tunggu|Just a moment|Attention/i.test(t)) break;
    await sleep(2000);
  }
  await sleep(3000);
  await dismissOverlays(page);

  if (!(await isModelSelected(page))) {
    // The asset panel on the right lists the account's assets; click the Naoki card.
    await page.waitForSelector('[data-testid="assets-card"]', { timeout: 30000 }).catch(() => {});
    await sleep(1000);
    const found = await findModelAssetCardIndex(page);
    log(`[model] Asset panel: ${found.count} kartu; kandidat Naoki idx=${found.idx}`);
    if (found.idx < 0) {
      await page.screenshot({ path: path.join(shotsDir, 'assets-no-match.jpg'), type: 'jpeg', quality: 70 }).catch(() => {});
      throw new Error(`Model "${opts.model}" (task ${opts.taskId}) tidak ditemukan di panel aset workspace.`);
    }
    const card = page.locator('[data-testid="assets-card"]').nth(found.idx);
    const img = card.locator('img').first();
    if (await img.count()) await img.click({ timeout: 15000 });
    else await card.click({ timeout: 15000 });

    let ok = false;
    for (let i = 0; i < 25; i++) {
      await sleep(900);
      if (await isModelSelected(page)) { ok = true; break; }
    }
    if (!ok) {
      await page.screenshot({ path: path.join(shotsDir, 'select-model-failed.jpg'), type: 'jpeg', quality: 70 }).catch(() => {});
      const body = await page.evaluate(() => document.body.innerText.slice(0, 800)).catch(() => '');
      throw new Error(`Gagal membuka model "${opts.model}" di workspace Animate. Body: ${body.replace(/\n/g, ' | ').slice(0, 400)}`);
    }
  }
  await dismissOverlays(page);
  await page.screenshot({ path: path.join(shotsDir, 'model-selected.jpg'), type: 'jpeg', quality: 65 }).catch(() => {});
  log(`[model] Terpilih di Animate: ${page.url()}`);

  // Make sure the full preset library tab is active and scrolled to top.
  const libTab = page.locator(SEL.libraryTab);
  if (await libTab.count()) await libTab.first().click().catch(() => {});
  await sleep(1200);
  await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-testid="animate-card"]')];
    let sc = cards[0]?.parentElement;
    while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 20)) sc = sc.parentElement;
    if (sc) sc.scrollTop = 0;
  });
  await sleep(800);
  const count = await page.locator(SEL.cards).count();
  log(`[model] Library siap: ${count} kartu animasi (tab Perpustakaan).`);
}

// ---------------------------------------------------------------------------
// Library scraping & plan
// ---------------------------------------------------------------------------
async function scrapeLibrary(page) {
  return await page.evaluate(async () => {
    const cards = [...document.querySelectorAll('[data-testid="animate-card"]')];
    let sc = cards[0]?.parentElement;
    while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 20)) sc = sc.parentElement;
    if (sc) {
      sc.scrollTop = 0;
      await new Promise((r) => setTimeout(r, 150));
      const step = Math.max(320, Math.floor(sc.clientHeight * 0.75));
      for (let y = 0; y <= sc.scrollHeight; y += step) {
        sc.scrollTop = y;
        await new Promise((r) => setTimeout(r, 70));
      }
      sc.scrollTop = sc.scrollHeight;
      await new Promise((r) => setTimeout(r, 450));
      sc.scrollTop = 0;
      await new Promise((r) => setTimeout(r, 250));
    }
    return cards.map((c) => {
      const v = c.querySelector('video');
      const label = c.querySelector('div.text-2xs')?.textContent?.trim() || '';
      const raw = (c.innerText || '').replace(/\s+/g, ' ').trim();
      const name = (label && !/^(Tambah|Hapus)$/i.test(label))
        ? label
        : (v?.getAttribute('aria-label') || raw.replace(/^(Tambah|Hapus)\s*/i, '').trim());
      const src = v?.getAttribute('src') || '';
      const action = src ? decodeURIComponent(src.split('/').pop().split('?')[0]).replace(/\.webm$/i, '') : '';
      return { name: name.replace(/\s+/g, ' ').trim(), action, status: c.getAttribute('data-status') || '' };
    });
  });
}

function buildPlan(cards) {
  const batches = [];
  const total = cards.length;
  for (let start = 0, b = 1; start < total; start += opts.batchSize, b++) {
    const end = Math.min(total, start + opts.batchSize);
    const indices = [];
    for (let i = start; i < end; i++) indices.push(i);
    batches.push({
      batch: b,
      startIndex: start + 1,
      endIndex: end,
      indices,
      names: indices.map((i) => cards[i].name),
      actions: indices.map((i) => cards[i].action),
    });
  }
  return batches;
}

async function getOrBuildPlan(page) {
  const planFile = path.join(stateDir, 'plan.json');
  const existing = readJson(planFile);
  const entries = await ensurePresetMap(page);
  if (!opts.fresh && existing?.cards?.length && existing?.batches?.length && existing.batchSize === opts.batchSize) {
    if (existing.cards.every((c) => typeof c.selection === 'number' && c.clipKey)) {
      log(`[plan] Memakai plan tersimpan (${existing.batches.length} batch @ ${opts.batchSize}, selection IDs ok).`);
      return existing;
    }
  }
  log(`[plan] Membaca daftar animasi (scroll seluruh library)...`);
  const cards = await scrapeLibrary(page);
  log(`[plan] Total kartu animasi: ${cards.length}`);
  if (cards.length === 0) throw new Error('Tidak ada kartu animasi di library.');
  const missingSrc = cards.filter((c) => !c.action).length;
  if (missingSrc) log(`[plan] Catatan: ${missingSrc} kartu tanpa src preview (nama tetap dipakai).`);

  const batches = buildPlan(cards);
  const plan = {
    createdAt: new Date().toISOString(),
    model: opts.model,
    taskId: opts.taskId,
    totalCards: cards.length,
    batchSize: opts.batchSize,
    cards: cards.map((c) => ({ name: c.name, action: c.action })),
    batches,
  };
  assignSelections(plan, entries);
  writeJsonAtomic(planFile, plan);
  log(`[plan] Plan dibuat: ${cards.length} animasi → ${batches.length} batch @ ${opts.batchSize}. Selection ID terpetakan. Disimpan: ${planFile}`);
  return plan;
}

// ---------------------------------------------------------------------------
// Card helpers
//
// DOM facts (live Meshy workspace, Dec 2026):
// - Library tab ("Perpustakaan"): animate-card[data-status] is hover-driven:
//     DEFAULT (not hovered) -> PREPARE_TO_ADD (add btn shown) or ADDED (remove
//     btn shown if removable). Non-removable/built-in entries (Berjalan,
//     Berlari = Walking/Running) show ADDED with no buttons on hover.
// - Added tab ("Ditambahkan"): lists every animation attached to the model,
//     including the 2 non-removable built-ins (Berjalan, Berlari). Removable
//     cards expose an enabled [data-testid="animate-card-remove-btn"] on hover
//     and disappear from the list when clicked; built-ins show a disabled
//     "Hapus" button without that testid.
// ---------------------------------------------------------------------------
const BUILTIN_ADDED = (card) =>
  (/^(Walking|Running)$/i.test(card.action || '') && /^(Berjalan|Berlari)$/i.test(card.name || ''))
  || /^(Berjalan|Berlari)$/i.test(card.name || '');

async function getCurrentCardNames(page) {
  return await page.evaluate(() => {
    const bad = /^(Tambah|Hapus|Klik untuk melihat pratinjau)$/i;
    return [...document.querySelectorAll('[data-testid="animate-card"]')].map((c) => {
      const v = c.querySelector('video');
      const aria = (v?.getAttribute('aria-label') || '').trim();
      const label = (c.querySelector('div.text-2xs')?.textContent || '').replace(/\s+/g, ' ').trim();
      const name = aria || (!bad.test(label) ? label : '');
      const src = v?.getAttribute('src') || '';
      const action = src ? decodeURIComponent(src.split('/').pop().split('?')[0]).replace(/\.webm$/i, '') : '';
      return { name: name.replace(/\s+/g, ' ').trim(), action };
    });
  });
}
async function getCardDisplayName(page, idx) {
  return await page.evaluate(({ sel, idx }) => {
    const c = document.querySelectorAll(sel)[idx];
    if (!c) return '';
    const v = c.querySelector('video');
    const aria = (v?.getAttribute('aria-label') || '').trim();
    const label = c.querySelector('div.text-2xs')?.textContent?.trim();
    if (aria) return aria;
    if (label && !/^(Tambah|Hapus|Klik untuk melihat pratinjau)$/i.test(label)) return label;
    return (c.innerText || '').replace(/\s+/g, ' ').trim();
  }, { sel: SEL.cards, idx });
}
async function moveMouseAway(page) {
  try { await page.mouse.move(5, 5); } catch {}
  await sleep(250);
}

async function clickLibraryTab(page) {
  const tab = page.locator(SEL.libraryTab).first();
  await tab.waitFor({ state: 'visible', timeout: 15000 });
  await tab.click();
  await sleep(900);
  await moveMouseAway(page);
}
async function clickAddedTab(page) {
  const tab = page.locator(SEL.addedTab).first();
  await tab.waitFor({ state: 'visible', timeout: 15000 });
  await tab.click();
  await sleep(1100);
  await moveMouseAway(page);
}
async function getAddedTabCards(page) {
  return await getCurrentCardNames(page);
}
function countValues(list) {
  const m = new Map();
  for (const v of list) m.set(v, (m.get(v) || 0) + 1);
  return m;
}
// True when every name in `needles` appears at least as many times in `haystack`.
function multisetContains(haystackCards, needles) {
  const have = countValues(haystackCards.map((c) => c.name || c));
  const need = countValues(needles.map((x) => x.name || x));
  for (const [k, v] of need) if ((have.get(k) || 0) < v) return false;
  return true;
}
function multisetDiff(haveCards, expectedNames) {
  const have = countValues(haveCards.map((c) => c.name || c));
  const want = countValues(expectedNames);
  const missing = [];
  const extra = [];
  for (const [k, v] of want) {
    const h = have.get(k) || 0;
    for (let i = h; i < v; i++) missing.push(k);
  }
  for (const [k, v] of have) {
    const w = want.get(k) || 0;
    for (let i = w; i < v; i++) extra.push(k);
  }
  return { missing, extra };
}

// Hovers a library card and waits until its hover state resolves. Returns
// { status, hasAdd, hasRemove, hasDisabledRemove }.
async function hoverLibraryCard(page, idx, timeoutMs = 6000) {
  const card = page.locator(SEL.cards).nth(idx);
  await card.scrollIntoViewIfNeeded({ timeout: 10000 });
  await sleep(100);
  await card.hover({ timeout: 8000 });
  await page.waitForFunction(({ sel, idx }) => {
    const c = document.querySelectorAll(sel)[idx];
    if (!c) return false;
    const s = c.getAttribute('data-status') || '';
    if (s === 'PREPARE_TO_ADD' || s === 'ADDED') return true;
    const btns = [...c.querySelectorAll('button')].filter((b) => b.offsetParent !== null);
    return btns.some((b) => /Tambah|Hapus/i.test(b.innerText || '') || b.getAttribute('data-testid'));
  }, { sel: SEL.cards, idx }, { timeout: timeoutMs, polling: 100 }).catch(() => {});
  await sleep(150);
  return await page.evaluate(({ sel, idx }) => {
    const c = document.querySelectorAll(sel)[idx];
    if (!c) return null;
    const visible = (el) => el && el.offsetParent !== null;
    const btns = [...c.querySelectorAll('button')].filter(visible);
    const add = c.querySelector('[data-testid="animate-card-add-btn"]');
    const rem = c.querySelector('[data-testid="animate-card-remove-btn"]');
    const dis = btns.find((b) => /Hapus/i.test(b.innerText || '') && (b.disabled || b.getAttribute('aria-disabled') === 'true') && !b.getAttribute('data-testid'));
    return {
      status: c.getAttribute('data-status') || '',
      hasAdd: visible(add) && !add.disabled,
      hasRemove: visible(rem) && !rem.disabled,
      hasDisabledRemove: !!dis || (btns.some((b) => /Hapus/i.test(b.innerText || '')) && !visible(rem)),
    };
  }, { sel: SEL.cards, idx });
}

// Adds one library animation. Returns { already: boolean }.
// - Normal library card: hover -> add btn -> click -> status ADDED while hovered.
// - Built-in/already-present card (e.g. Berjalan/Berlari): hover shows ADDED
//   with no add button -> treated as already added (cannot be added again).
async function addOne(page, idx, retries) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const st = await hoverLibraryCard(page, idx);
      if (!st) throw new Error('kartu tidak ditemukan');
      if (st.hasAdd) {
        const card = page.locator(SEL.cards).nth(idx);
        await card.locator(SEL.addBtn).click({ timeout: 8000 });
        // After clicking, the hovered card flips to ADDED (or exposes remove btn).
        try {
          await page.waitForFunction(({ sel, idx }) => {
            const c = document.querySelectorAll(sel)[idx];
            if (!c) return false;
            if (c.getAttribute('data-status') === 'ADDED') return true;
            const r = c.querySelector('[data-testid="animate-card-remove-btn"]');
            return !!(r && r.offsetParent !== null);
          }, { sel: SEL.cards, idx }, { timeout: 30000, polling: 120 });
        } catch {
          const now = await hoverLibraryCard(page, idx, 1500).catch(() => null);
          throw new Error(`status tidak menjadi ADDED setelah klik tambah (sekarang: ${now?.status || '?'} / add=${now?.hasAdd})`);
        }
        await sleep(180 + Math.floor(Math.random() * 160));
        return { already: false };
      }
      if (st.status === 'ADDED' || st.hasRemove || st.hasDisabledRemove) {
        return { already: true };
      }
      throw new Error(`tombol tambah tidak muncul (status: ${st.status})`);
    } catch (e) {
      lastErr = e;
      log(`  [add] idx ${idx} percobaan ${attempt + 1} gagal: ${e.message.split('\n')[0]}`);
      await page.mouse.move(5, 5).catch(() => {});
      await sleep(800);
    }
  }
  throw lastErr;
}

// Reloads the workspace from scratch and re-selects the target model. Needed
// because the Ditambahkan list can stay stale after deleting one of two
// same-named cards (e.g. Backflip / Backflip_inplace): the DELETE succeeds on
// the server but React keeps the old card in the grid until a full reload.
async function refreshWorkspace(page) {
  log('  [refresh] Memuat ulang workspace untuk menyegarkan daftar animasi...');
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 8; i++) {
    const t = await page.title().catch(() => '');
    if (!/Tunggu|Just a moment|Attention/i.test(t)) break;
    await sleep(1500);
  }
  await sleep(3000);
  await dismissOverlays(page);
  if (!(await isModelSelected(page))) {
    await page.waitForSelector('[data-testid="assets-card"]', { timeout: 30000 }).catch(() => {});
    await sleep(800);
    const found = await findModelAssetCardIndex(page);
    if (found.idx >= 0) {
      const card = page.locator('[data-testid="assets-card"]').nth(found.idx);
      const img = card.locator('img').first();
      if (await img.count()) await img.click({ timeout: 15000 });
      else await card.click({ timeout: 15000 });
    }
    for (let i = 0; i < 25; i++) {
      await sleep(800);
      if (await isModelSelected(page)) break;
    }
  }
  await dismissOverlays(page);
  if (!(await isModelSelected(page))) throw new Error('Gagal memuat ulang model setelah refresh halaman.');
}

// Removes every removable animation currently listed in the "Ditambahkan" tab
// (must be the active tab), leaving non-removable built-ins (Berjalan/Berlari).
// Returns { initial, removed, remaining }.
async function removeRemovableAddedCards(page, logPrefix = '') {
  const initialCards = await getCurrentCardNames(page);
  const initial = initialCards.length;
  let removed = 0;
  let i = 0;
  let guard = 0;
  let staleRefreshes = 0;
  let clickMisses = 0;
  while (guard++ < 1200) {
    const count = await page.locator(SEL.cards).count();
    if (count === 0 || i >= count) break;
    const card = page.locator(SEL.cards).nth(i);
    const cardName = (await getCurrentCardNames(page))[i]?.name || '';
    await card.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {});
    await card.hover({ timeout: 8000 });
    await page.waitForFunction(({ sel, idx }) => {
      const c = document.querySelectorAll(sel)[idx];
      if (!c) return false;
      if (c.querySelector('[data-testid="animate-card-remove-btn"]')) return true;
      const s = c.getAttribute('data-status') || '';
      if (/PREPARE|REMOVE/i.test(s)) return true;
      return [...c.querySelectorAll('button')].some((b) => b.offsetParent !== null && /Hapus/i.test(b.innerText || ''));
    }, { sel: SEL.cards, idx: i }, { timeout: 3000, polling: 100 }).catch(() => {});
    const btn = card.locator(SEL.removeBtn);
    const enabled = (await btn.count()) > 0 && (await btn.first().isVisible().catch(() => false)) && !(await btn.first().isDisabled().catch(() => true));
    if (!enabled) {
      i++; // non-removable card (built-in), skip
      continue;
    }
    const before = await page.locator(SEL.cards).count();
    const delBefore = deleteOkCount;
    await btn.first().click({ timeout: 8000 });
    let uiShrunk = false;
    let delOk = false;
    const deadline = Date.now() + 9000;
    while (Date.now() < deadline) {
      await sleep(200);
      if ((await page.locator(SEL.cards).count()) < before) { uiShrunk = true; break; }
      if (deleteOkCount > delBefore) { delOk = true; break; }
    }
    if (uiShrunk) {
      await sleep(200 + Math.floor(Math.random() * 150));
      removed++;
      clickMisses = 0;
      const now = await page.locator(SEL.cards).count();
      if (logPrefix && (removed <= 2 || removed % 5 === 0 || now <= 2)) {
        log(`${logPrefix}   - (${removed}) "${cardName}" dihapus, sisa ${now}`);
      }
      i = 0; // restart scan from top after list shifts
      continue;
    }
    if (delOk) {
      // Server deleted it but the card grid is stale -> reload and re-read.
      staleRefreshes++;
      log(`${logPrefix}   [stale-ui] "${cardName}" terhapus di server (DELETE 200) tapi grid belum update — refresh halaman (#${staleRefreshes})...`);
      await refreshWorkspace(page);
      await clickAddedTab(page);
      const after = await getCurrentCardNames(page);
      const shrunk = after.length < before;
      log(`${logPrefix}   [refresh] Daftar Ditambahkan sekarang ${after.length} kartu: ${after.map((c) => c.name).join(', ')}`);
      if (shrunk) {
        removed++;
        clickMisses = 0;
        // Re-check from the top; if the refreshed list has no removable cards left, loop ends.
        i = 0;
        if (after.length === 0 || after.every((c) => BUILTIN_ADDED(c))) break;
        continue;
      }
      // Deletion did not reduce the server list after refresh; fall through to retry clicking.
    }
    // No UI change and no DELETE 2xx observed -> retry the click on the same card.
    clickMisses++;
    log(`${logPrefix}   [delete] "${cardName}" belum terhapus (UI ${before} kartu, delete ${delOkCount - delBefore}); percobaan ulang ${clickMisses}/3`);
    await page.mouse.move(5, 5).catch(() => {});
    await sleep(600);
    if (clickMisses >= 3) {
      // Try a full refresh once before giving up.
      clickMisses = 0;
      await refreshWorkspace(page);
      await clickAddedTab(page);
      const after = await getCurrentCardNames(page);
      log(`${logPrefix}   [refresh] Daftar Ditambahkan sekarang ${after.length} kartu: ${after.map((c) => c.name).join(', ')}`);
      if (after.length < before) {
        removed++;
        i = 0;
        if (after.length === 0 || after.every((c) => BUILTIN_ADDED(c))) break;
        continue;
      }
      await page.screenshot({ path: path.join(shotsDir, `delete-failed-${Date.now()}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
      throw new Error(`Gagal menghapus "${cardName}" dari tab Ditambahkan (tersisa ${after.length} kartu).`);
    }
    i++; // try next card for now; will retry remaining on next pass
    if (i >= (await page.locator(SEL.cards).count())) i = 0;
  }
  await page.mouse.move(5, 5).catch(() => {});
  await sleep(500);
  const remaining = await getCurrentCardNames(page);
  return { initial, removed, remaining };
}

// Clears all removable animations from the "Ditambahkan" tab and returns to the
// library tab. Non-removable built-ins (Berjalan/Berlari) are left in place.
async function clearAddedAnimations(page, logPrefix = '') {
  await clickAddedTab(page);
  await sleep(400);
  const cards = await getCurrentCardNames(page);
  if (cards.length === 0) {
    if (logPrefix) log(`${logPrefix} Tab Ditambahkan kosong.`);
    await clickLibraryTab(page);
    return { initial: 0, removed: 0, remaining: [] };
  }
  if (logPrefix) {
    log(`${logPrefix} Tab Ditambahkan berisi ${cards.length} animasi: ${cards.slice(0, 4).map((c) => c.name).join(', ')}${cards.length > 4 ? ', ...' : ''}`);
  }
  const res = await removeRemovableAddedCards(page, logPrefix);
  if (logPrefix) {
    if (res.remaining.length) {
      log(`${logPrefix} Tersisa ${res.remaining.length} animasi non-removable (built-in): ${res.remaining.map((c) => c.name).join(', ')}`);
    }
    log(`${logPrefix} Tab Ditambahkan dibersihkan: ${res.removed}/${res.initial} dihapus.`);
  }
  await clickLibraryTab(page);
  return res;
}

// ---------------------------------------------------------------------------
// Download / export dialog
// ---------------------------------------------------------------------------
async function openDownloadDialog(page) {
  const dlg = page.locator(SEL.downloadDialog);
  if ((await dlg.count()) > 0 && (await dlg.first().isVisible())) return;
  const btn = page.locator(SEL.viewerDownloadBtn);
  await btn.first().waitFor({ state: 'visible', timeout: 15000 });
  await btn.first().click();
  await dlg.first().waitFor({ state: 'visible', timeout: 15000 });
  await sleep(400);
}

async function configureDialog(page) {
  // Format (default glb).
  const fmtBtn = page.locator(SEL.formatBtn);
  const fmtNow = (await fmtBtn.innerText().catch(() => '')).trim().toLowerCase();
  if (fmtNow !== opts.format.toLowerCase()) {
    await fmtBtn.click();
    await sleep(400);
    const opt = page.getByRole('option', { name: new RegExp(`^${opts.format}$`, 'i') }).first();
    if (await opt.count()) await opt.click();
    else await page.getByText(new RegExp(`^${opts.format}$`, 'i')).last().click();
    await sleep(400);
  }
  // Skeleton template Mixamo (keep default if already Mixamo).
  const skel = page.locator(SEL.skeletonBtn);
  const skelTxt = (await skel.innerText().catch(() => '')).trim();
  if (skelTxt && !/mixamo/i.test(skelTxt)) {
    await skel.click();
    await sleep(400);
    const mix = page.getByRole('option', { name: /mixamo/i }).first();
    if (await mix.count()) await mix.click();
    await sleep(300);
  }
  // Scope: Semua Ditambahkan.
  const scope = page.locator(SEL.scopeSelect);
  const all = scope.getByRole('radio', { name: /Semua Ditambahkan/i }).first();
  if ((await all.getAttribute('aria-checked')) !== 'true') await all.click();
  // Single file ON.
  const sw = page.locator(SEL.singleFileSwitch);
  const swState = await sw.getAttribute('aria-checked').catch(() => null);
  if (swState !== 'true') await sw.click();
  await sleep(250);
  const final = {
    format: (await fmtBtn.innerText().catch(() => '')).trim(),
    skeleton: (await skel.innerText().catch(() => '')).trim(),
    scope: await page.evaluate((sel) => {
      const r = document.querySelector(sel)?.querySelector('[aria-checked="true"]');
      return r ? (r.innerText || '').trim() : '';
    }, SEL.scopeSelect),
    singleFile: await sw.getAttribute('aria-checked').catch(() => ''),
  };
  if (final.scope !== 'Semua Ditambahkan' || final.singleFile !== 'true') {
    throw new Error(`Pengaturan dialog tidak sesuai: ${JSON.stringify(final)}`);
  }
  return final;
}

async function ensureDialogClosed(page) {
  for (let i = 0; i < 4; i++) {
    if ((await page.locator(SEL.downloadDialog).count()) === 0) return;
    try { await page.keyboard.press('Escape'); } catch {}
    await sleep(350);
  }
  // click outside as fallback
  try { await page.mouse.click(30, 300); } catch {}
  await sleep(300);
}

async function downloadLocalTo(page, target, logPrefix) {
  const tmp = target + '.part';
  await openDownloadDialog(page);
  const cfg = await configureDialog(page);
  log(`${logPrefix} Dialog: format=${cfg.format}, skeleton=${cfg.skeleton}, scope=${cfg.scope}, singleFile=${cfg.singleFile}`);
  try { fs.rmSync(tmp, { force: true }); } catch {}
  const dlPromise = page.waitForEvent('download', { timeout: opts.exportTimeoutSec * 1000 });
  await page.locator(SEL.confirmBtn).click();
  const dl = await dlPromise;
  const suggested = dl.suggestedFilename();
  const failure = await dl.failure();
  if (failure) throw new Error(`Download lokal gagal: ${failure}`);
  await dl.saveAs(tmp);
  if (!fs.existsSync(tmp) || fs.statSync(tmp).size < 1024) throw new Error('File hasil download kosong/terlalu kecil.');
  fs.renameSync(tmp, target);
  const bytes = fs.statSync(target).size;
  log(`${logPrefix} ⬇️  Lokal: ${target} (${fmtMB(bytes)}) [asli: ${suggested}]`);
  await sleep(600);
  return { path: target, bytes, suggested };
}

async function exportLocal(page, batch, logPrefix) {
  const ext = opts.format.toLowerCase();
  const fileName = `naoki_meshy_b${String(batch.batch).padStart(2, '0')}_${String(batch.startIndex).padStart(3, '0')}-${String(batch.endIndex).padStart(3, '0')}.${ext}`;
  return downloadLocalTo(page, path.join(opts.out, fileName), logPrefix);
}

// ---------------------------------------------------------------------------
// Google Drive save (Meshy cloud save)
// ---------------------------------------------------------------------------
function cloudMenuInfo() {
  const menu = document.querySelector('[data-testid="download-save-to-cloud-menu"]');
  const providers = [...document.querySelectorAll('[data-testid="download-save-to-cloud-provider"]')].map((el) => {
    const r = el.getBoundingClientRect();
    const txt = (el.innerText || '').replace(/\s+/g, ' ').trim();
    return { visible: r.width > 0 && r.height > 0, text: txt, disabled: el.disabled || el.getAttribute('aria-disabled') === 'true', tag: el.tagName };
  });
  const dlg = document.querySelector('[role="dialog"]:has([data-testid="download-confirm-btn"])');
  return { menuText: menu ? (menu.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 400) : '', providers, dlgText: dlg ? (dlg.innerText || '').replace(/\s+/g, ' ').trim().slice(-300) : '' };
}

async function clickGoogleDriveMenuItem(page) {
  const provider = page.locator('[data-testid="download-save-to-cloud-provider"]').filter({ hasText: /Google Drive/i }).first();
  if (await provider.count()) {
    const info = (await provider.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    await provider.click();
    return { via: 'testid', text: info };
  }
  const clicked = await page.evaluate(() => {
    const all = [...document.querySelectorAll('[role="menuitem"], [role="option"], button, [role="button"], li, div')];
    const cands = all.filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      const txt = (el.innerText || '').replace(/\s+/g, ' ').trim();
      return /^Google Drive(\s+Terhubung)?$/i.test(txt);
    });
    cands.sort((a, b) => {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return ra.width * ra.height - rb.width * rb.height;
    });
    const el = cands[0];
    if (!el) return null;
    const target = el.closest('button,[role="menuitem"],[role="option"],[role="button"]') || el;
    target.click();
    return { text: (el.innerText || '').trim(), tag: target.tagName, disabled: target.disabled || target.getAttribute('aria-disabled') };
  });
  return clicked ? { via: 'fallback', ...clicked } : null;
}

async function ensureDriveConnected(page, batch, logPrefix) {
  await page.locator(SEL.cloudBtn).click();
  await sleep(800);
  const before = await page.evaluate(cloudMenuInfo);
  log(`${logPrefix} Drive: menu = ${JSON.stringify(before.providers)}`);
  const driveProv = before.providers.find((p) => /Google Drive/i.test(p.text));
  if (!driveProv) throw new Error('Menu "Google Drive" tidak ditemukan setelah klik "Simpan ke".');
  const connected = /Terhubung/i.test(driveProv.text) && !/Hubungkan/i.test(driveProv.text);
  if (!connected) {
    log(`${logPrefix} Google Drive belum terhubung di profil Chrome ini. Membuka otorisasi Google Drive...`);
    const popupPromise = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null);
    await clickGoogleDriveMenuItem(page);
    const popup = await popupPromise;
    if (popup) {
      log(`${logPrefix} Popup OAuth terbuka. Silakan login/pilih akun Google & izinkan akses Google Drive...`);
      attachNetCapture(popup);
    } else {
      log(`${logPrefix} Tidak ada popup terdeteksi; cek jendela Chrome (mungkin popup diblokir atau sudah terhubung).`);
    }
    const deadline = Date.now() + Math.max(120, opts.loginTimeoutSec) * 1000;
    let ok = false;
    let lastNotice = 0;
    while (Date.now() < deadline) {
      await sleep(2000);
      // close popups if any remain, after they navigated back
      const info = await page.evaluate(cloudMenuInfo).catch(() => null);
      const p = info?.providers.find((x) => /Google Drive/i.test(x.text));
      if (p && /Terhubung/i.test(p.text) && !/Hubungkan/i.test(p.text)) { ok = true; break; }
      // Menu might have closed; reopen occasionally to check connection state.
      if (!info?.providers?.length && Date.now() - lastNotice > 8000) {
        lastNotice = Date.now();
        await page.locator(SEL.cloudBtn).click().catch(() => {});
        await sleep(600);
      }
    }
    if (!ok) {
      await page.screenshot({ path: path.join(shotsDir, `drive-connect-b${batch.batch}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
      throw new Error('Google Drive belum terhubung / otorisasi belum selesai. Jalankan ulang dan selesaikan login Google Drive di popup.');
    }
    log(`${logPrefix} Google Drive terhubung ✓`);
    // Make sure menu is open for the real save click.
    const info2 = await page.evaluate(cloudMenuInfo).catch(() => null);
    if (!info2?.providers?.length) {
      await page.locator(SEL.cloudBtn).click().catch(() => {});
      await sleep(700);
    }
  }
  return true;
}

async function snapshotUiSignals(page) {
  return await page.evaluate(() => {
    const txt = (el) => (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 180);
    const dlg = document.querySelector('[role="dialog"]:has([data-testid="download-confirm-btn"])');
    const toasts = [...document.querySelectorAll('[data-sonner-toast], [role="status"], [role="alert"], [data-sonner-toaster] li')].map(txt).filter(Boolean);
    const cloudBtn = document.querySelector('[data-testid="download-save-to-cloud-btn"]');
    const confirmBtn = document.querySelector('[data-testid="download-confirm-btn"]');
    const dialogButtons = dlg ? [...dlg.querySelectorAll('button')].map((b) => ({ text: txt(b), disabled: b.disabled, tid: b.getAttribute('data-testid') })).filter((b) => b.text) : [];
    return { toasts, dialogButtons, cloud: cloudBtn ? { text: txt(cloudBtn), disabled: cloudBtn.disabled } : null, confirm: confirmBtn ? { text: txt(confirmBtn), disabled: confirmBtn.disabled } : null, bodyTail: document.body.innerText.slice(-300) };
  });
}

async function saveToDrive(page, batch, logPrefix) {
  await openDownloadDialog(page);
  const cfg = await configureDialog(page);
  log(`${logPrefix} Drive: dialog siap (format=${cfg.format}, ${cfg.scope}, singleFile=${cfg.singleFile})`);
  const netStart = netLog.length;
  await ensureDriveConnected(page, batch, logPrefix);
  const before = await snapshotUiSignals(page);
  log(`${logPrefix} Drive: tombol sebelum = ${JSON.stringify({ cloud: before.cloud, confirm: before.confirm })}`);

  await page.screenshot({ path: path.join(shotsDir, `drive-menu-b${batch.batch}.jpg`), type: 'jpeg', quality: 65 }).catch(() => {});
  const clicked = await clickGoogleDriveMenuItem(page);
  if (!clicked) throw new Error('Menu "Google Drive" tidak ditemukan setelah klik "Simpan ke".');
  log(`${logPrefix} Drive: klik menu ${JSON.stringify(clicked)}`);
  await sleep(1500);
  await page.screenshot({ path: path.join(shotsDir, `drive-progress-b${batch.batch}.jpg`), type: 'jpeg', quality: 65 }).catch(() => {});

  const started = Date.now();
  const deadline = started + opts.saveTimeoutSec * 1000;
  let sawProgress = false;
  let lastSig = '';
  let successEvidence = '';
  let errorEvidence = '';
  let lastLog = 0;

  while (Date.now() < deadline) {
    await sleep(1200);
    const sig = await snapshotUiSignals(page).catch(() => null);
    if (!sig) continue;
    const newNet = netLog.slice(netStart);
    // Log any toast changes.
    const toastLine = sig.toasts.join(' || ');
    const stateLine = `toasts=[${toastLine.slice(0, 200)}] cloud=${JSON.stringify(sig.cloud)} confirm=${JSON.stringify(sig.confirm)}`;
    if (stateLine !== lastSig) {
      lastSig = stateLine;
      log(`${logPrefix} Drive: ${stateLine}`);
    } else if (Date.now() - lastLog > 30000) {
      lastLog = Date.now();
      const el = Math.round((Date.now() - started) / 1000);
      log(`${logPrefix} Drive: masih memproses... (${el}s) ${stateLine}`);
    }

    // Progress text anywhere.
    if (/menyimpan|menyiapkan|mengunggah|uploading|saving|\d+%/i.test(`${toastLine} ${sig.cloud?.text || ''} ${sig.confirm?.text || ''}`)) {
      sawProgress = true;
    }

    // Error detection.
    const allText = `${toastLine} ${sig.cloud?.text || ''} ${sig.confirm?.text || ''} ${sig.bodyTail}`;
    if (/gagal|error|failed|tidak dapat|kuota|quota|terhubung ulang|reconnect/i.test(allText)) {
      errorEvidence = allText.slice(0, 300);
      log(`${logPrefix} Drive: terdeteksi kemungkinan error -> ${errorEvidence}`);
      break;
    }

    // Success detection: toast success.
    const successToast = sig.toasts.find((t) => /berhasil|tersimpan|disimpan|terunggah|success|saved/i.test(t) && !/gagal|error/i.test(t));
    if (successToast) {
      successEvidence = `toast: ${successToast}`;
      break;
    }

    // Success detection: dedicated drive network call returned 2xx.
    const driveNet = newNet.find((n) => /drive|cloud|upload/i.test(n.url) && n.status >= 200 && n.status < 300 && n.method !== 'GET');
    if (driveNet) {
      log(`${logPrefix} Drive: respons API ${driveNet.method} ${driveNet.status} ${driveNet.url} ${driveNet.body ? ':: ' + driveNet.body.slice(0, 240) : ''}`);
      // Wait a moment for the UI toast/progress, then decide.
      await sleep(1500);
      const sig2 = await snapshotUiSignals(page).catch(() => null);
      const stillBusy = sig2 && /menyimpan|mengunggah|saving|\d+%/i.test(`${sig2.toasts.join(' ')} ${sig2.cloud?.text || ''}`);
      if (!stillBusy) {
        successEvidence = `api: ${driveNet.method} ${driveNet.status} ${driveNet.url}`;
        break;
      }
      if (/failed|gagal|error/i.test(driveNet.body || '')) {
        errorEvidence = `api: ${driveNet.body.slice(0, 200)}`;
        break;
      }
    }

    // Fallback success: saw progress, then cloud button idle & enabled again with no busy text.
    const busyNow = /menyimpan|mengunggah|uploading|saving|\d+%/i.test(`${sig.toasts.join(' ')} ${sig.cloud?.text || ''} ${sig.confirm?.text || ''}`);
    if (sawProgress && !busyNow && sig.cloud && !sig.cloud.disabled && /^Simpan ke$/i.test(sig.cloud.text) && Date.now() - started > 5000) {
      successEvidence = 'ui: progress selesai, tombol kembali normal';
      break;
    }

    // Also treat dialog closing as finished if we saw progress.
    if (sawProgress && (await page.locator(SEL.downloadDialog).count()) === 0) {
      successEvidence = 'ui: dialog tertutup setelah progres';
      break;
    }
  }

  if (!successEvidence) {
    const tail = netLog.slice(netStart).slice(-8).map((n) => `${n.method} ${n.status} ${n.url.slice(0, 120)}${n.body ? ' ' + n.body.slice(0, 120) : ''}`).join(' | ');
    await page.screenshot({ path: path.join(shotsDir, `drive-failed-b${batch.batch}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
    throw new Error(errorEvidence ? `Simpan ke Google Drive gagal: ${errorEvidence}` : `Timeout menunggu Google Drive selesai (${Math.round((Date.now() - started) / 1000)}s). Net: ${tail}`);
  }
  log(`${logPrefix} ☁️  Drive OK: ${successEvidence}`);
  await sleep(1200);
  return { evidence: successEvidence, net: netLog.slice(netStart).slice(-12) };
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
const stateFile = path.join(stateDir, 'run-state.json');
function loadState() {
  return readJson(stateFile, { batches: {} }) || { batches: {} };
}
function saveState(state) {
  state.updatedAt = new Date().toISOString();
  writeJsonAtomic(stateFile, state);
}

function selectedBatches(plan) {
  let list = plan.batches;
  if (opts.startBatch > 1) list = list.filter((b) => b.batch >= opts.startBatch);
  if (opts.endBatch > 0) list = list.filter((b) => b.batch <= opts.endBatch);
  return list;
}

function batchOutBase(b) {
  return `naoki_meshy_b${String(b.batch).padStart(2, '0')}_${String(b.startIndex).padStart(3, '0')}-${String(b.endIndex).padStart(3, '0')}`;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  log(`=== Meshy auto batch export ===`);
  log(`Profil Chrome : ${opts.profile}`);
  log(`Output lokal  : ${opts.out}`);
  log(`Model target  : ${opts.model} (${opts.taskId})`);
  log(`Batch size    : ${opts.batchSize} | sink: ${opts.sink} | delete: ${!opts.noDelete}`);

  let { ctx, page } = await launchBrowser();
  let exitCode = 0;
  try {
    page = await ensureLoggedIn(ctx, page);
    if (opts.loginOnly) {
      log('[login] --login-only selesai. Tutup browser.');
      await sleep(800);
      await ctx.close();
      return;
    }

    await selectModelAndOpenAnimate(ctx, page);
    if (opts.clearAddedOnly) {
      const res = await clearAddedViaApi(page, '[clear]');
      log(`[clear] Selesai. ${res.removed} animasi dihapus via API; tersisa built-in: ${res.remaining.join(', ')}.`);
      await sleep(800);
      await ctx.close();
      return;
    }
    if (opts.repairSelections) {
      const sels = String(opts.repairSelections).split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n));
      if (!sels.length) throw new Error('--repair-selections kosong/invalid');
      log(`[repair] Mode perbaikan: selection ${sels.join(', ')}`);
      const cleared = await clearAddedViaApi(page, '[repair]');
      log(`[repair] Leftover dibersihkan: ${cleared.removed} dihapus; tersisa built-in: ${cleared.remaining.map((x) => x.actionType || x.name || x).join(', ')}.`);
      for (const sel of sels) {
        const r = await apiAddSelection(page, sel);
        if (r.status < 200 || r.status >= 300) throw new Error(`POST add selection ${sel} HTTP ${r.status}: ${r.text.slice(0, 200)}`);
        log(`[repair] + selection ${sel}`);
        await sleep(500);
      }
      let actions = await getServerActions(page);
      const deadline = Date.now() + 25000;
      while (actions.length < sels.length + 2 && Date.now() < deadline) {
        await sleep(800);
        actions = await getServerActions(page);
      }
      log(`[repair] Verifikasi API: ${actions.length} animasi terpasang (harap ${sels.length} + 2 built-in).`);
      await sleep(3000); // let Meshy's export snapshot settle
      const target = path.join(opts.out, `naoki_meshy_repair_${sels.join('-')}.${opts.format.toLowerCase()}`);
      const dl = await downloadLocalTo(page, target, '[repair]');
      await ensureDialogClosed(page);
      log(`[repair] ✅ Diekspor: ${dl.path} (${fmtMB(dl.bytes)})`);
      if (!opts.noDelete) {
        const res = await clearAddedViaApi(page, '[repair]');
        log(`[repair] Delete: ${res.removed} dihapus; tersisa built-in: ${res.remaining.map((x) => x.actionType || x.name || x).join(', ')}.`);
      }
      await sleep(600);
      await ctx.close();
      return;
    }
    const plan = await getOrBuildPlan(page);
    const batches = selectedBatches(plan);
    log(`[plan] Batch dipilih: ${batches.length ? `${batches[0].batch}..${batches[batches.length - 1].batch}` : '(kosong)'} dari total ${plan.batches.length}`);

    if (opts.dryRun) {
      for (const b of batches) {
        log(`  Batch ${String(b.batch).padStart(2, '0')} [${b.startIndex}-${b.endIndex}] (${b.indices.length}): ${b.names.slice(0, 4).join(', ')}${b.names.length > 4 ? ', ...' : ''}`);
      }
      log(`[dry-run] Selesai tanpa perubahan. Plan: ${path.join(stateDir, 'plan.json')}`);
      await ctx.close();
      return;
    }

    const state = loadState();
    state.model = opts.model;
    state.taskId = opts.taskId;
    state.totalCards = plan.totalCards;
    state.batchSize = opts.batchSize;
    state.updatedAt = new Date().toISOString();
    saveState(state);

    for (const b of batches) {
      const key = String(b.batch);
      const st = state.batches[key] || (state.batches[key] = { batch: b.batch, startIndex: b.startIndex, endIndex: b.endIndex, status: 'pending' });
      if (st.status === 'done') {
        log(`[batch ${key}] sudah selesai sebelumnya — dilewati.`);
        continue;
      }
      const logPrefix = `[b${String(b.batch).padStart(2, '0')} ${b.startIndex}-${b.endIndex}]`;
      log(`\n${logPrefix} ===== MULAI (${st.status}) =====`);
      st.startedAt = st.startedAt || new Date().toISOString();
      st.names = b.names;
      st.actions = b.actions;
      saveState(state);

      const localTarget = path.join(opts.out, `${batchOutBase(b)}.${opts.format.toLowerCase()}`);
      const needLocal = opts.sink === 'both' || opts.sink === 'local';
      const existingLocal = needLocal && !opts.fresh && fs.existsSync(localTarget) && fs.statSync(localTarget).size > 1024;

      try {
        // ---- 1. Clean slate: remove every non-built-in animation via API ----
        // The model permanently carries the 2 built-ins (Walking/Berjalan,
        // Running/Berlari); everything else gets deleted so each batch starts clean.
        if (opts.clearLeftovers) {
          st.status = 'clearing-leftovers';
          saveState(state);
          const res = opts.uiMode ? await clearAddedAnimations(page, logPrefix) : await clearAddedViaApi(page, logPrefix);
          if (res.removed) log(`${logPrefix} Leftover dibersihkan: ${res.removed} dihapus. Tersisa built-in: ${res.remaining.map((x) => x.actionType || x.name || x).join(', ')}.`);
          else log(`${logPrefix} Tidak ada leftover; tersisa built-in: ${res.remaining.map((x) => x.actionType || x.name || x).join(', ')}.`);
        }

        if (existingLocal) {
          log(`${logPrefix} File lokal batch sudah ada — tidak tambah/export ulang: ${localTarget}`);
          if (!st.local?.path || st.local.path !== localTarget) {
            st.local = { path: localTarget, bytes: fs.statSync(localTarget).size, suggested: null, reused: true };
            saveState(state);
          }
        } else if (opts.uiMode) {
          // ---- 2a. Add via UI clicks (legacy fallback) ----
          st.status = 'adding';
          saveState(state);
          log(`${logPrefix} Menambah ${b.indices.length} animasi ke model (mode UI)...`);
          let n = 0;
          for (const idx of b.indices) {
            n++;
            const expectedName = plan.cards[idx]?.name || '';
            const curName = await getCardDisplayName(page, idx);
            if (expectedName && curName && curName !== expectedName) {
              log(`${logPrefix} [warn] idx ${idx} nama berubah: plan="${expectedName}" sekarang="${curName}"`);
            }
            const r = await addOne(page, idx, opts.retries);
            if (n <= 3 || n === b.indices.length || n % 6 === 0) {
              log(`${logPrefix}   + (${n}/${b.indices.length}) idx ${idx} "${expectedName}"${r.already ? ' (sudah ada / built-in, dilewati)' : ' → ADDED'}`);
            }
          }
          await moveMouseAway(page);

          // Verify via the Ditambahkan tab (library data-status is hover-driven).
          await clickAddedTab(page);
          let cards = await getCurrentCardNames(page);
          const deadline = Date.now() + 15000;
          while (!multisetContains(cards, b.names) && Date.now() < deadline) {
            await sleep(600);
            cards = await getCurrentCardNames(page);
          }
          const diff = multisetDiff(cards, b.names);
          if (diff.missing.length) {
            await page.screenshot({ path: path.join(shotsDir, `add-verify-b${key}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
            throw new Error(`Animasi tidak ditemukan di tab Ditambahkan setelah tambah: ${diff.missing.join(', ')}`);
          }
          log(`${logPrefix} Verifikasi Ditambahkan: ${cards.length} kartu; semua ${b.indices.length} animasi batch ada${diff.extra.length ? `; tambahan: ${diff.extra.join(', ')}` : ''}.`);
          await clickLibraryTab(page);
          st.addedAt = new Date().toISOString();
          saveState(state);
        } else {
          // ---- 2b. Add via REST API (fast, no DOM interaction) ----
          st.status = 'adding';
          saveState(state);
          const expected = b.indices.map((i) => plan.cards[i]).filter((c) => typeof c.selection === 'number' && c.selection >= 0);
          const builtinsSkipped = b.indices.map((i) => plan.cards[i]).filter((c) => typeof c.selection === 'number' && c.selection < 0);
          if (builtinsSkipped.length) log(`${logPrefix} (built-in dilewati: ${builtinsSkipped.map((c) => c.name).join(', ')})`);
          const server0 = await getServerActions(page);
          const have0 = new Set(server0.map((a) => a.actionType));
          const todo = expected.filter((c) => !have0.has(c.clipKey));
          log(`${logPrefix} Menambah ${todo.length}/${b.indices.length} animasi via API...`);
          let n = 0;
          for (const c of todo) {
            n++;
            const r = await apiAddSelection(page, c.selection);
            if (r.status < 200 || r.status >= 300) throw new Error(`POST add "${c.clipKey}" (selection ${c.selection}) HTTP ${r.status}: ${r.text.slice(0, 200)}`);
            if (n <= 3 || n === todo.length || n % 6 === 0) log(`${logPrefix}   + (${n}/${todo.length}) "${c.name}" (${c.clipKey}, sel ${c.selection})`);
            await sleep(220 + Math.floor(Math.random() * 260));
          }
          // Verify against the server's own list (SET of clip keys).
          const want = new Set(expected.map((c) => c.clipKey));
          let missing = [];
          const deadline = Date.now() + 25000;
          for (;;) {
            const setNow = new Set((await getServerActions(page)).map((a) => a.actionType));
            missing = [...want].filter((k) => !setNow.has(k));
            if (!missing.length || Date.now() > deadline) break;
            await sleep(1000);
          }
          if (missing.length) {
            // Retry each missing selection once, then fall back to twin variants
            // (basename siblings, e.g. the InPlace twin) if the primary id fails.
            for (const k of missing) {
              const c = expected.find((x) => x.clipKey === k);
              log(`${logPrefix}   [retry] "${k}" belum terdaftar — POST ulang selection ${c.selection}`);
              await apiAddSelection(page, c.selection);
              await sleep(800);
            }
            const set2 = new Set((await getServerActions(page)).map((a) => a.actionType));
            missing = [...want].filter((k) => !set2.has(k));
            if (missing.length) {
              for (const k of missing) {
                const c = expected.find((x) => x.clipKey === k);
                const twins = (presetEntries || []).filter((e) => e.basename === c.action && e.selection !== c.selection);
                for (const t of twins) {
                  log(`${logPrefix}   [twin] mencoba selection ${t.selection} (${t.key}) untuk "${c.name}"`);
                  await apiAddSelection(page, t.selection);
                  await sleep(800);
                }
              }
              const set3 = new Set((await getServerActions(page)).map((a) => a.actionType));
              missing = [...want].filter((k) => !set3.has(k));
            }
          }
          if (missing.length) {
            await page.screenshot({ path: path.join(shotsDir, `add-verify-b${key}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
            throw new Error(`Animasi tidak terdaftar di server setelah tambah: ${missing.join(', ')}`);
          }
          const finalActions = await getServerActions(page);
          log(`${logPrefix} Verifikasi API: ${finalActions.length} animasi terpasang; semua ${expected.length} animasi batch terdaftar.`);
          st.addedAt = new Date().toISOString();
          saveState(state);
          // Let Meshy's export snapshot settle so the last-added clip isn't
          // dropped from the exported GLB (rare race seen in batch 8).
          await sleep(2500);
        }

        // ---- 3. Local download ----
        if (opts.sink === 'both' || opts.sink === 'local') {
          if (existingLocal) {
            if (!st.local?.path || st.local.path !== localTarget) {
              st.local = { path: localTarget, bytes: fs.statSync(localTarget).size, suggested: null, reused: true };
              saveState(state);
            }
            log(`${logPrefix} Lokal sudah ada — export dilewati: ${localTarget}`);
          } else {
            st.status = 'exporting-local';
            saveState(state);
            st.local = await exportLocal(page, b, logPrefix);
            saveState(state);
            await ensureDialogClosed(page);
          }
        }

        // ---- 4. Save to Google Drive ----
        if (opts.sink === 'both' || opts.sink === 'drive') {
          st.status = 'exporting-drive';
          saveState(state);
          st.drive = await saveToDrive(page, b, logPrefix);
          st.driveSavedAt = new Date().toISOString();
          saveState(state);
          await ensureDialogClosed(page);
        }

        // ---- 5. Delete batch animations ----
        if (!opts.noDelete) {
          st.status = 'deleting';
          saveState(state);
          if (opts.uiMode) {
            log(`${logPrefix} Menghapus animasi batch dari model (tab Ditambahkan, mode UI)...`);
            await clickAddedTab(page);
            const res = await removeRemovableAddedCards(page, logPrefix);
            const badRemain = res.remaining.filter((c) => !BUILTIN_ADDED(c));
            if (badRemain.length) {
              await page.screenshot({ path: path.join(shotsDir, `delete-verify-b${key}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
              throw new Error(`Masih ada animasi di luar built-in setelah delete: ${badRemain.map((c) => c.name).join(', ')}`);
            }
            await clickLibraryTab(page);
            log(`${logPrefix} Delete selesai: ${res.removed} dihapus, ${res.remaining.length} tersisa (built-in: ${res.remaining.map((c) => c.name).join(', ') || '-'}).`);
          } else {
            const res = await clearAddedViaApi(page, logPrefix);
            log(`${logPrefix} Delete selesai via API: ${res.removed} dihapus, tersisa built-in: ${res.remaining.join(', ')}.`);
          }
          st.deletedAt = new Date().toISOString();
        } else {
          log(`${logPrefix} --no-delete: animasi dibiarkan tetap ADDED.`);
        }

        st.status = 'done';
        st.finishedAt = new Date().toISOString();
        saveState(state);
        log(`${logPrefix} ✅ SELESAI`);
      } catch (e) {
        st.status = 'failed';
        st.error = String(e?.stack || e).slice(0, 2000);
        st.failedAt = new Date().toISOString();
        saveState(state);
        await page.screenshot({ path: path.join(shotsDir, `error-b${key}-${Date.now()}.jpg`), type: 'jpeg', quality: 75 }).catch(() => {});
        log(`${logPrefix} ❌ GAGAL: ${e.message}`);
        log(`${logPrefix} Jalankan ulang perintah yang sama untuk melanjutkan (leftover akan dibersihkan lalu batch diulang dari tambah).`);
        throw e;
      }
    }

    const done = Object.values(state.batches).filter((x) => x.status === 'done').length;
    log(`\n=== Semua batch yang dipilih selesai. Total batch done di state: ${done} ===`);
    log(`Log: ${logFile}`);
  } catch (e) {
    exitCode = 1;
    log(`FATAL: ${e?.message || e}`);
    log(String(e?.stack || '').split('\n').slice(0, 6).join('\n'));
    try { await page.screenshot({ path: path.join(shotsDir, `fatal-${Date.now()}.jpg`), type: 'jpeg', quality: 70 }); } catch {}
  } finally {
    try { await ctx.close(); } catch {}
    logStream.end();
  }
  process.exit(exitCode);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
