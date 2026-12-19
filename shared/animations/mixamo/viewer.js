/* Viewer galeri Mixamo — engine bersama untuk semua kucing Halo.
 * Diekstrak dari halaman Pobo × Mixamo; konfigurasi per karakter lewat initMixamoViewer(cfg):
 *   { characterId, glb, gallery, outlineTexture, onlineUrl }
 * Pipeline render: material unlit warna asli + outline composite (mask ID + depth) gaya showcase.
 */
const VIEWER_CSS = "\n  :root {\n    --bg:#111214; --bg2:#15171a; --card:#1b1d21; --card2:#15171a;\n    --line:#2a2d33; --line2:#353941; --txt:#f3efe7; --mut:#a6a198;\n    --acc:#e2b56e; --acc2:#f4ce93; --green:#7fd6a4; --blue:#93b7ff;\n    --radius:16px;\n  }\n  * { box-sizing: border-box; }\n  [hidden] { display:none !important; }\n  html { scroll-behavior: smooth; }\n  body {\n    margin:0; color:var(--txt);\n    font:14.5px/1.55 system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif;\n    background:\n      radial-gradient(900px 500px at 85% -10%, rgba(226,181,110,.10), transparent 60%),\n      radial-gradient(700px 500px at -10% 30%, rgba(147,183,255,.06), transparent 60%),\n      var(--bg);\n    min-height:100vh;\n  }\n  a { color:var(--acc); text-decoration:none; }\n  a:hover { text-decoration:underline; }\n  code { font:12.5px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background:#24272c; color:#efe6d7; padding:1px 5px; border-radius:6px; }\n  button, select, input { font:inherit; color:inherit; }\n\n  header.top {\n    position:sticky; top:0; z-index:50;\n    background:rgba(17,18,20,.82); backdrop-filter:blur(12px);\n    border-bottom:1px solid var(--line);\n  }\n  .nav { max-width:1360px; margin:0 auto; padding:11px 20px; display:flex; align-items:center; gap:16px; flex-wrap:wrap; }\n  .brand { display:flex; align-items:center; gap:9px; font-weight:700; letter-spacing:-.01em; font-size:15.5px; white-space:nowrap; }\n  .brand .dot { width:10px; height:10px; border-radius:50%; background:var(--acc); box-shadow:0 0 0 4px rgba(226,181,110,.16); }\n  .brand span.t { color:var(--mut); font-weight:500; }\n  .nav .spacer { flex:1; }\n  .nav a.navlink { color:var(--mut); font-size:13px; padding:5px 9px; border-radius:8px; }\n  .nav a.navlink:hover { color:var(--txt); background:#202328; text-decoration:none; }\n  .nav a.navbtn { background:var(--acc); color:#1a150c; font-weight:650; font-size:13px; padding:6px 12px; border-radius:9px; }\n  .nav a.navbtn:hover { background:var(--acc2); text-decoration:none; }\n\n  main.layout {\n    max-width:1360px; margin:0 auto; padding:20px 20px 60px;\n    display:grid; grid-template-columns:minmax(330px, 41%) minmax(0, 1fr); gap:24px; align-items:start;\n  }\n  .viewer-col { position:sticky; top:66px; display:flex; flex-direction:column; gap:14px; min-width:0; }\n\n  .viewer-card { background:var(--card); border:1px solid var(--line); border-radius:var(--radius); overflow:hidden; }\n  .stage {\n    position:relative; aspect-ratio:1/1; width:100%; max-height:calc(100vh - 280px); min-height:290px;\n    background:\n      radial-gradient(ellipse at 50% 38%, #3b3835 0%, #27282b 52%, #181a1d 100%);\n    overflow:hidden; cursor:grab; touch-action:none; user-select:none;\n  }\n  .stage:active { cursor:grabbing; }\n  .stage canvas { display:block; width:100%; height:100%; }\n  .stage-top { position:absolute; left:12px; top:12px; right:12px; display:flex; justify-content:space-between; gap:8px; pointer-events:none; }\n  .pill { display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:600; letter-spacing:.02em; padding:4px 9px; border-radius:999px; background:rgba(17,18,20,.66); border:1px solid rgba(255,255,255,.10); color:var(--txt); backdrop-filter:blur(8px); }\n  .pill.accent { color:#1b160d; background:var(--acc); border-color:transparent; }\n  .pill.green { color:#0d1f16; background:var(--green); border-color:transparent; }\n  .stage-hint { position:absolute; right:12px; bottom:10px; font-size:11px; color:rgba(243,239,231,.5); pointer-events:none; text-align:right; }\n  .loading, .fallback {\n    position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px;\n    background:rgba(17,18,20,.86); text-align:center; padding:24px; z-index:5;\n  }\n  .loading[hidden], .fallback[hidden] { display:none; }\n  .spinner { width:28px; height:28px; border-radius:50%; border:3px solid rgba(255,255,255,.15); border-top-color:var(--acc); animation:spin .8s linear infinite; }\n  @keyframes spin { to { transform:rotate(360deg); } }\n  .loading-sub { font-size:12px; color:var(--mut); max-width:330px; line-height:1.7; }\n  .loading-sub a { color:var(--acc2); text-decoration:underline; text-underline-offset:2px; }\n  .fallback img { width:70%; max-width:280px; border-radius:12px; border:1px solid var(--line); }\n  .fallback p { color:var(--mut); max-width:380px; margin:0; font-size:13px; line-height:1.65; }\n  .fallback .fb-actions { display:flex; flex-wrap:wrap; gap:7px; justify-content:center; }\n\n  .controls { display:flex; align-items:center; gap:8px; padding:10px 12px; border-top:1px solid var(--line); flex-wrap:wrap; background:#191b1f; }\n  .ctl-btn {\n    width:34px; height:34px; border-radius:50%; border:1px solid var(--line2); background:#22252a; color:var(--txt);\n    display:inline-flex; align-items:center; justify-content:center; cursor:pointer; font-size:15px; line-height:1; padding:0; flex:0 0 auto;\n  }\n  .ctl-btn:hover { border-color:var(--acc); color:var(--acc2); }\n  .ctl-btn.primary { background:var(--acc); border-color:var(--acc); color:#1a150c; width:38px; height:38px; font-size:14px; font-weight:700; }\n  .ctl-btn.primary:hover { background:var(--acc2); color:#1a150c; }\n  .progress { flex:1 1 90px; height:6px; background:#2a2d33; border-radius:999px; overflow:hidden; cursor:pointer; min-width:70px; position:relative; }\n  .progress-fill { height:100%; width:0%; background:linear-gradient(90deg, #c9964f, var(--acc2)); border-radius:999px; }\n  .time { font:12px/1 ui-monospace, monospace; color:var(--mut); white-space:nowrap; min-width:74px; text-align:center; }\n  .controls label { display:inline-flex; align-items:center; gap:5px; font-size:12px; color:var(--mut); white-space:nowrap; }\n  .controls select { background:#22252a; border:1px solid var(--line2); border-radius:8px; padding:4px 6px; font-size:12px; color:var(--txt); }\n  .controls input[type=checkbox] { accent-color:var(--acc); }\n\n  .now { padding:14px 16px 15px; }\n  .now-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:4px; }\n  .now-num { font:12px/1 ui-monospace, monospace; color:var(--mut); }\n  .now h2 { margin:0 0 5px; font-size:23px; letter-spacing:-.02em; line-height:1.15; }\n  .now p.desc { margin:0 0 10px; color:var(--mut); font-size:13.5px; }\n  .specs { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:11px; }\n  .spec { font-size:11.5px; color:var(--mut); background:#22252a; border:1px solid var(--line); padding:3px 8px; border-radius:8px; }\n  .spec b { color:var(--txt); font-weight:600; }\n  .spec.act b { font-family:ui-monospace, monospace; font-size:11px; color:var(--acc2); }\n  .now-actions { display:flex; flex-wrap:wrap; gap:7px; }\n  .btn { display:inline-flex; align-items:center; gap:5px; font-size:12.5px; font-weight:600; padding:6px 11px; border-radius:9px; border:1px solid var(--line2); background:#22252a; color:var(--txt); cursor:pointer; }\n  .btn:hover { border-color:var(--acc); color:var(--acc2); text-decoration:none; }\n  .btn.primary { background:var(--acc); border-color:var(--acc); color:#1a150c; }\n  .btn.primary:hover { background:var(--acc2); color:#1a150c; }\n\n  .side-col { min-width:0; display:flex; flex-direction:column; gap:16px; }\n  .intro .eyebrow { color:var(--acc); font-size:11.5px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; margin-bottom:6px; }\n  .intro h1 { margin:0 0 8px; font-size:clamp(26px, 3.2vw, 38px); line-height:1.08; letter-spacing:-.03em; }\n  .intro h1 em { font-style:normal; color:var(--acc); }\n  .intro p { margin:0; color:var(--mut); max-width:70ch; }\n  .intro .statrow { display:flex; flex-wrap:wrap; gap:8px; margin-top:12px; }\n  .stat { background:var(--card); border:1px solid var(--line); border-radius:11px; padding:7px 11px; font-size:12px; color:var(--mut); }\n  .stat b { color:var(--txt); font-size:14px; margin-right:3px; }\n\n  .searchrow { display:flex; flex-direction:column; gap:10px; }\n  .searchbox { position:relative; }\n  .searchbox input {\n    width:100%; background:var(--card); border:1px solid var(--line); border-radius:11px; padding:10px 12px 10px 34px;\n    outline:none; color:var(--txt); font-size:13.5px;\n  }\n  .searchbox input:focus { border-color:var(--acc); box-shadow:0 0 0 3px rgba(226,181,110,.12); }\n  .searchbox::before { content:\"\u2315\"; position:absolute; left:12px; top:50%; transform:translateY(-52%); font-size:17px; color:var(--mut); }\n  .filters { display:flex; flex-wrap:wrap; gap:6px; }\n  .fchip {\n    background:var(--card); border:1px solid var(--line); color:var(--mut); border-radius:999px; padding:5px 11px; font-size:12.5px; cursor:pointer;\n    display:inline-flex; align-items:center; gap:6px;\n  }\n  .fchip span.n { font:11px/1 ui-monospace, monospace; color:#8a857c; }\n  .fchip:hover { color:var(--txt); border-color:var(--line2); }\n  .fchip.active { background:#2a2417; border-color:rgba(226,181,110,.55); color:var(--acc2); }\n  .fchip.active span.n { color:var(--acc); }\n\n  .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(190px, 1fr)); gap:12px; }\n  .card {\n    background:var(--card); border:1px solid var(--line); border-radius:13px; overflow:hidden; cursor:pointer; text-align:left; padding:0;\n    display:flex; flex-direction:column; transition:border-color .15s, transform .15s, box-shadow .15s; color:inherit; position:relative;\n  }\n  .card:hover { border-color:var(--line2); transform:translateY(-2px); }\n  .card:focus-visible { outline:2px solid var(--acc); outline-offset:2px; }\n  .card.active { border-color:rgba(226,181,110,.75); box-shadow:0 0 0 1px rgba(226,181,110,.45), 0 10px 26px -14px rgba(226,181,110,.35); }\n  .card .thumb { position:relative; aspect-ratio:1/1; background:radial-gradient(ellipse at 50% 42%, #393633 0%, #25272a 60%, #191b1e 100%); overflow:hidden; }\n  .card .thumb img { width:100%; height:100%; object-fit:cover; display:block; opacity:0; transition:opacity .25s; }\n  .card .thumb img.ready { opacity:1; }\n  .card .thumb .cat { position:absolute; left:8px; top:8px; font-size:10px; padding:2px 7px; }\n  .card .thumb .ip { position:absolute; right:8px; top:8px; font-size:10px; padding:2px 7px; background:rgba(127,214,164,.92); color:#0d1f16; }\n  .card .thumb .num { position:absolute; right:8px; bottom:6px; font:11px/1 ui-monospace, monospace; color:rgba(243,239,231,.4); }\n  .card.active .thumb .num { color:var(--acc2); }\n  .card .body { padding:8px 10px 10px; display:flex; flex-direction:column; gap:2px; }\n  .card .ttl { font-size:13.5px; font-weight:650; letter-spacing:-.01em; line-height:1.25; }\n  .card .meta { font-size:11.5px; color:var(--mut); display:flex; gap:6px; flex-wrap:wrap; align-items:center; }\n  .card .meta .act { font:10.5px/1.2 ui-monospace, monospace; color:#8f8a81; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; }\n  .empty { color:var(--mut); padding:26px 6px; text-align:center; }\n\n  .howto { background:var(--card); border:1px solid var(--line); border-radius:var(--radius); padding:15px 16px; }\n  .howto h3 { margin:0 0 8px; font-size:14.5px; }\n  .howto ol { margin:0 0 8px; padding-left:19px; color:var(--mut); }\n  .howto li { margin:3px 0; }\n  .howto .tiny { font-size:12px; color:#8f8a81; margin:0; }\n  footer.foot { color:#8a857c; font-size:12px; padding:4px 2px 20px; line-height:1.6; }\n  footer.foot a { color:var(--mut); text-decoration:underline; text-decoration-color:#454a53; }\n\n  @media (max-width: 980px) {\n    main.layout { grid-template-columns:1fr; gap:18px; padding-top:14px; }\n    .viewer-col { position:static; }\n    .stage { max-height:62vh; }\n    .grid { grid-template-columns:repeat(auto-fill, minmax(160px, 1fr)); }\n  }\n  @media (max-width: 560px) {\n    .nav { padding:9px 14px; gap:8px; }\n    .nav a.navlink { padding:4px 6px; font-size:12px; }\n    main.layout { padding:12px 12px 44px; }\n    .now h2 { font-size:20px; }\n    .time { min-width:72px; }\n    .controls { gap:6px; padding:9px; }\n    .grid { grid-template-columns:repeat(2, minmax(0, 1fr)); gap:9px; }\n  }\n";

export function initMixamoViewer(cfg = {}) {
  // CSS disuntik sekali per halaman (shell hanya membawa critical CSS kecil).
  if (!document.getElementById('mixamo-viewer-style')) {
    const st = document.createElement('style');
    st.id = 'mixamo-viewer-style';
    st.textContent = VIEWER_CSS;
    document.head.appendChild(st);
  }
  // Pustaka 3D diimpor secara dinamis di dalam init() supaya kalau gagal (offline, diblokir, file://)
  // halaman menampilkan pesan + tombol unduhan, bukan spinner yang berputar terus.

const $ = (s) => document.querySelector(s);
const state = { clips: [], selected: -1, filter: 'Semua', query: '', playing: true, loop: true, speed: 1, ready: false };
const CAT_ORDER = ['Semua', 'Dance', 'Lokomosi', 'Aksi & Gestur', 'Idle'];
const POSTER_SIZE = 240;
const ONLINE_URL = cfg.onlineUrl || '';

let THREE = null, GLTFLoaderClass = null;
let renderer, scene, camera, model, mixer, posterMixer;
let actions = {}, clipObjs = {}, currentAction = null;
// Pipeline outline gaya showcase (mask ID + depth + composite), lihat setupOutlinePipeline().
let beautyRT = null, maskRT = null, maskDepthTex = null, postScene = null, postCam = null, compMat = null;
let beautyMats = new Map(), maskMats = new Map(), nonMaskObjects = [], shadowMesh = null;
let orbit = { az: 0.42, el: 0.10, dist: 3.4, target: null, dragging: false, x: 0, y: 0, baseDist: 3.4 };
let lastT = performance.now();
const posterState = { generated: new Set(), failed: new Set(), queued: new Set(), queue: [], busy: false, timer: 0 };

function fmtDur(s) { return (Math.round(s * 100) / 100).toFixed(2).replace('.', ',') + ' dtk'; }

function showFallback(msg) {
  const loading = $('#loading'); if (loading) loading.hidden = true;
  const fb = $('#fallback'); if (fb) fb.hidden = false;
  $('#loadingSub') && ($('#loadingSub').hidden = true);
  if (msg) $('#fallbackText').textContent = msg;
}

function withTimeout(promise, ms, label) {
  let timer = 0;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`waktu habis (${label})`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function init() {
  if (location.protocol === 'file:') {
    const link = $('#onlineLink'); if (link) link.hidden = false;
    showFallback('File index.html dibuka langsung dari komputer (file://), sehingga browser memblokir pemuatan modul 3D dan model. Buka lewat versi online di tombol hijau di samping, atau jalankan server lokal lalu akses http://localhost.');
    return;
  }
  let data;
  try {
    const r = await withTimeout(fetch(cfg.gallery, { cache: 'no-cache' }), 15000, 'gallery.json');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    data = await r.json();
  } catch (e) {
    showFallback('Gagal memuat gallery.json: ' + (e && e.message ? e.message : e) + '. Coba muat ulang halaman.');
    return;
  }
  state.clips = data.clips;
  state.meta = data;
  buildFilters();
  buildGrid();
  const hashClip = decodeURIComponent((location.hash || '').replace(/^#/, ''));
  let startIdx = state.clips.findIndex(c => c.clip === hashClip);
  if (startIdx < 0) startIdx = 0;
  selectClip(startIdx, { initial: true, skipHistory: true });

  $('#loadingText').textContent = 'Memuat mesin 3D…';
  try {
    THREE = await withTimeout(import('three'), 20000, 'three.js');
    const mod = await withTimeout(import('three/addons/loaders/GLTFLoader.js'), 20000, 'GLTFLoader.js');
    GLTFLoaderClass = mod.GLTFLoader;
    // Decoder Draco (GLB Naoki memakai KHR_draco_mesh_compression), path sama dengan engine showcase.
    try {
      const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
      const draco = new DRACOLoader();
      draco.setDecoderPath('/studio/draco/');
      window.__mixamoDraco = draco;   // dipasang ke loader saat model dimuat
    } catch (e) { /* non-fatal: GLB tanpa Draco tetap jalan */ }
  } catch (e) {
    showFallback('Gagal memuat pustaka 3D (three.js / GLTFLoader): ' + (e && e.message ? e.message : e) + '. Periksa koneksi internet lalu klik Muat ulang, atau buka versi online.');
    return;
  }
  orbit.target = new THREE.Vector3(0, 0.85, 0);

  const canvas = $('#canvas');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch (e) {
    showFallback('WebGL tidak tersedia di browser ini. Kamu tetap bisa melihat preview dan mengunduh file.');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  // Sama seperti showcase: shader material menulis sRGB langsung, jadi renderer bekerja linear.
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  setupOutlinePipeline();

  scene = new THREE.Scene();
  // Lensa tele 18° seperti showcase (150mm, vfov ~13.6°) supaya siluet 2D tidak terdistorsi perspektif lebar.
  camera = new THREE.PerspectiveCamera(18, 1, 0.05, 100);
  compMat.uniforms.uNear.value = camera.near;
  compMat.uniforms.uFar.value = camera.far;

  $('#loadingText').textContent = `Memuat model ${cfg.characterName || 'karakter'}…`;
  let gltf, outlineTex;
  try {
    const loader = new GLTFLoaderClass();
    if (window.__mixamoDraco) loader.setDRACOLoader(window.__mixamoDraco);
    const gltfPromise = new Promise((resolve, reject) => {
      const glbUrl = cfg.glb || data.glb;
      loader.load(glbUrl, resolve, (ev) => {
        if (ev && ev.total) $('#loadingText').textContent = `Memuat model ${cfg.characterName || 'karakter'}… ${Math.min(100, Math.round(ev.loaded / ev.total * 100))}%`;
        else if (ev && ev.loaded) $('#loadingText').textContent = `Memuat model ${cfg.characterName || 'karakter'}… ${(ev.loaded / 1048576).toFixed(1)} MB`;
      }, reject);
    });
    [gltf, outlineTex] = await withTimeout(Promise.all([gltfPromise, loadOutlineTexture()]), 45000, 'model 3D');
  } catch (e) {
    showFallback('Gagal memuat model 3D: ' + (e && e.message ? e.message : e) + '. Periksa koneksi lalu klik Muat ulang, atau buka versi online.');
    return;
  }
  model = gltf.scene;
  // Node yang dikeluarkan dari viewer (mis. partner Ido di dalam naoki_final.glb,
  // dilepas juga oleh engine showcase: partner.removeFromParent()).
  for (const ex of cfg.excludeNodes || []) {
    const obj = model.getObjectByName(ex);
    if (obj) obj.removeFromParent();
  }
  // naoki_final.glb: semua mesh asli hanyalah "sumber animasi" — engine produksi
  // menyembunyikan semuanya (layers.disableAll) dan hanya merender NaokiMeshyBody.
  if (cfg.onlyMeshes && cfg.onlyMeshes.length) {
    model.traverse((o) => {
      if (!o.isMesh) return;
      let keep = false;
      for (let p = o; p; p = p.parent) {
        if (cfg.onlyMeshes.includes(p.name)) { keep = true; break; }
      }
      if (!keep) o.visible = false;
    });
  }
  applyShowcaseMaterials(model, outlineTex);
  scene.add(model);
  window.__mixamoDebug = { model, scene, THREE, camera, orbit, mixer };   // handle inspeksi/tes

  // normalize: feet on y=0, centered on x/z
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;
  const h = size.y || 1.7;
  const footY = 0;
  const targetY = h * 0.52;
  orbit.target.set(0, targetY, 0);
  orbit.baseDist = (h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * 1.30;
  orbit.dist = orbit.baseDist;

  // soft blob shadow under the character
  const shTex = makeShadowTexture();
  const shMat = new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0.85 });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.95, h * 0.95), shMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, footY + 0.004, 0.02);
  scene.add(shadow);
  shadowMesh = shadow;

  // collect animation clips by name
  const clipMap = {};
  for (const cl of gltf.animations) clipMap[cl.name] = cl;
  mixer = new THREE.AnimationMixer(model);
  posterMixer = new THREE.AnimationMixer(model);
  for (const c of state.clips) {
    let ac = clipMap[c.action];
    if (!ac) {
      // fallback: match by clip stem or fuzzy
      const keys = Object.keys(clipMap);
      const hit = keys.find(k => k.includes(c.clip) || k.endsWith(c.action));
      if (hit) ac = clipMap[hit];
    }
    if (ac) {
      clipObjs[c.clip] = ac;
      actions[c.clip] = mixer.clipAction(ac);
    }
  }

  resize();
  // Tampilkan viewer & mulai animasi SEKARANG; thumbnail kartu dibuat progresif di latar belakang.
  $('#loadingSub') && ($('#loadingSub').hidden = true);
  $('#loading').hidden = true;
  state.ready = true;
  updateLiveUI();
  startSelectedAction();
  bindSceneControls();
  setupPosterQueue();
  renderMainNow();

  mixer.addEventListener('finished', () => {
    if (!state.loop) { state.playing = false; updatePlayButton(); }
  });

  window.addEventListener('resize', resize);
  // handle inspeksi/tes: mixer & orbit.target sudah terisi di titik ini
  Object.assign(window.__mixamoDebug, { mixer, orbit });
  lastT = performance.now();
  requestAnimationFrame(tick);
}

function renderMainNow() {
  if (!renderer || !scene || !camera) return;
  if (mixer) mixer.update(0);
  updateCamera();
  renderSceneNow();
}

function setupOutlinePipeline() {
  // Outline 2D gaya showcase: pass mask (Body_Outline + ID bagian + depth) lalu
  // composite fullscreen. Garis luar & garis dalam (seam kepala/ear/arm/eye) dihitung
  // dari perbedaan ID + depth, persis pipeline `three_2d_stage.js` milik showcase.
  const COMPOSITE_VERT = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }`;
  const COMPOSITE_FRAG = /* glsl */ `
    precision highp float;
    uniform sampler2D tBeauty;
    uniform sampler2D tMask;
    uniform sampler2D tDepth;
    uniform vec2 uResolution;
    uniform float uOutlinePx;
    uniform float uOutlineAlpha;
    uniform float uNear;
    uniform float uFar;
    varying vec2 vUv;

    float linearizeDepth(float d) {
      float z = d * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
    }

    void main() {
      vec4 beauty = texture2D(tBeauty, vUv);
      vec4 centerMask = texture2D(tMask, vUv);
      float cDepth = linearizeDepth(texture2D(tDepth, vUv).r);
      vec4 res = beauty;

      if (uOutlinePx > 0.05 && uOutlineAlpha > 0.01) {
        vec2 texel = 1.0 / uResolution;
        float minOuterDist = 999.0;
        float outerLimit = uOutlinePx;
        vec3 outerCol = vec3(0.54, 0.25, 0.09);
        int outerHits = 0;
        float bestInnerEdge = 0.0;
        vec3 innerCol = vec3(0.54, 0.25, 0.09);
        int innerHits = 0;

        // 16 angles x 3 radial rings (sama dengan showcase)
        const int TAPS = 16;
        for (int i = 0; i < TAPS; i++) {
          float ang = float(i) * (6.2831853 / float(TAPS));
          vec2 dir = vec2(cos(ang), sin(ang));

          for (int rStep = 1; rStep <= 3; rStep++) {
            float frac = float(rStep) / 3.0;
            float rad = uOutlinePx * frac;
            vec2 suv = vUv + dir * rad * texel;
            vec4 nMask = texture2D(tMask, suv);

            if (nMask.a > 0.05) {
              // Luar siluet: background / area non-mask di dekat bagian ber-mask
              if (centerMask.a < 0.05 && beauty.a < 0.96 && nMask.a > 0.15) {
                if (rad <= uOutlinePx + 0.55) {
                  outerHits++;
                  if (rad < minOuterDist) {
                    minOuterDist = rad;
                    outerLimit = uOutlinePx;
                    outerCol = nMask.rgb;
                  }
                }
              } else if (centerMask.a > 0.05) {
                float idDiff = abs(nMask.a - centerMask.a);
                float nDepth = linearizeDepth(texture2D(tDepth, suv).r);
                float depthGap = cDepth - nDepth;

                // Seam jari/kaki paw Halo (self-overlap dengan depth step nyata)
                if (idDiff <= 0.08 && centerMask.a > 0.52 && centerMask.a < 0.57
                    && nMask.a > 0.52 && nMask.a < 0.57 && depthGap > 0.012) {
                  float limP = uOutlinePx * 0.58;
                  if (rad <= limP + 0.35) {
                    innerHits++;
                    float wP = smoothstep(0.012, 0.04, depthGap) * smoothstep(limP + 0.45, limP * 0.18, rad) * 0.75;
                    if (wP > bestInnerEdge) { bestInnerEdge = wP; innerCol = mix(res.rgb, nMask.rgb, 0.75); }
                  }
                  continue;
                }

                bool isSelfJacketEdge = (idDiff <= 0.08 && abs(centerMask.a - 0.20) < 0.04 && abs(nMask.a - 0.20) < 0.04 && depthGap > 0.13);
                if (idDiff > 0.08 || isSelfJacketEdge) {
                  bool isEyeLidEdge = (centerMask.a < 0.14 && abs(nMask.a - 0.2) < 0.04);
                  bool isHaloPartSeam = (centerMask.a > 0.15 && nMask.a > 0.15);
                  bool isCenterArm = (centerMask.a >= 0.40 && centerMask.a <= 0.56);
                  bool isNeighborArm = (nMask.a >= 0.40 && nMask.a <= 0.56);
                  if (!isSelfJacketEdge && isHaloPartSeam && isCenterArm && isNeighborArm) continue;
                  bool isHaloChinSeam = (isHaloPartSeam && abs(centerMask.a - 0.20) < 0.04 && abs(nMask.a - 0.30) < 0.04);
                  bool isHaloArmOnTorso = (isHaloPartSeam && abs(centerMask.a - 0.20) < 0.04 && isNeighborArm);
                  bool isHaloTorsoOnArm = (isHaloPartSeam && isCenterArm && abs(nMask.a - 0.20) < 0.04);
                  bool isHaloLegOnTorso = (isHaloPartSeam && abs(centerMask.a - 0.20) < 0.04 && abs(nMask.a - 0.65) < 0.05);
                  bool isHaloEarOnHead = (isHaloPartSeam && abs(centerMask.a - 0.30) < 0.04 && abs(nMask.a - 0.82) < 0.05);
                  bool isHaloHairOnHead = (isHaloPartSeam && abs(centerMask.a - 0.30) < 0.04 && abs(nMask.a - 0.90) < 0.04);
                  if (isHaloEarOnHead) continue;

                  float armSeamFade = 1.0;
                  if (isHaloArmOnTorso || isHaloTorsoOnArm) {
                    float armId = isHaloArmOnTorso ? nMask.a : centerMask.a;
                    armSeamFade = clamp((armId - 0.425) / 0.115, 0.0, 1.0);
                    if (armSeamFade <= 0.01) continue;
                  }
                  float minGap = isSelfJacketEdge ? 0.13 : (isEyeLidEdge ? 0.010 : (isHaloPartSeam ? 0.008 : 0.075));
                  float maxGap = isSelfJacketEdge ? 0.22 : (isEyeLidEdge ? 0.040 : (isHaloPartSeam ? 0.045 : 0.15));
                  bool forceFlush = (isHaloArmOnTorso || isHaloLegOnTorso || isHaloChinSeam || isHaloHairOnHead);
                  float effGap = forceFlush ? max(depthGap, 0.032) : depthGap;
                  float hairThin = isHaloHairOnHead ? 0.76 : 1.0;
                  float effRadLimit = isHaloPartSeam ? (uOutlinePx * 0.72 * hairThin * mix(0.40, 1.0, armSeamFade)) : uOutlinePx;
                  if (effGap > minGap && rad <= effRadLimit + 0.35) {
                    innerHits++;
                    float distFade = smoothstep(effRadLimit + 0.45, effRadLimit * 0.30, rad);
                    float w = smoothstep(minGap, maxGap, effGap) * distFade * (isHaloPartSeam ? (isHaloHairOnHead ? 0.78 : 0.88) : 1.0) * armSeamFade;
                    if (w > bestInnerEdge) {
                      bestInnerEdge = w;
                      innerCol = isEyeLidEdge ? vec3(0.243, 0.114, 0.055) : nMask.rgb;
                    }
                  }
                }
              }
            }
          }
        }

        if (outerHits >= 2 && minOuterDist < 900.0) {
          float aa = smoothstep(outerLimit + 0.55, max(0.0, outerLimit - 0.55), minOuterDist) * uOutlineAlpha;
          // composite premultiplied di atas background transparan
          res.rgb = outerCol * aa + res.rgb * (1.0 - aa);
          res.a = aa + res.a * (1.0 - aa);
        } else if (innerHits >= 3 && bestInnerEdge > 0.02) {
          float w = clamp(bestInnerEdge * uOutlineAlpha, 0.0, 1.0);
          res.rgb = mix(res.rgb, innerCol * res.a, w);
        }
      }
      gl_FragColor = res;
    }`;

  postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene = new THREE.Scene();
  compMat = new THREE.ShaderMaterial({
    uniforms: {
      tBeauty: { value: null },
      tMask: { value: null },
      tDepth: { value: null },
      uResolution: { value: new THREE.Vector2(2, 2) },
      uOutlinePx: { value: 3.0 },
      uOutlineAlpha: { value: 1.0 },
      uNear: { value: 0.05 },
      uFar: { value: 100.0 },
    },
    vertexShader: COMPOSITE_VERT,
    fragmentShader: COMPOSITE_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat);
  quad.frustumCulled = false;
  postScene.add(quad);
  resizeOutlineRT();
}

function resizeOutlineRT(thicknessPx) {
  if (!renderer || !compMat) return;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const w = Math.max(2, Math.floor(size.x)), h = Math.max(2, Math.floor(size.y));
  if (!beautyRT || beautyRT.width !== w || beautyRT.height !== h) {
    if (beautyRT) beautyRT.dispose();
    if (maskRT) maskRT.dispose();
    if (maskDepthTex) maskDepthTex.dispose();
    beautyRT = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat,
      samples: 4, depthBuffer: true,
    });
    maskDepthTex = new THREE.DepthTexture(w, h);
    maskDepthTex.type = THREE.UnsignedIntType;
    maskRT = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat,
      depthBuffer: true, depthTexture: maskDepthTex,
    });
    compMat.uniforms.tBeauty.value = beautyRT.texture;
    compMat.uniforms.tMask.value = maskRT.texture;
    compMat.uniforms.tDepth.value = maskDepthTex;
    compMat.uniforms.uResolution.value.set(w, h);
  }
  const pr = Math.max(1, renderer.getPixelRatio());
  const pxDef = cfg.outlinePx !== undefined ? cfg.outlinePx : 3.0;
  compMat.uniforms.uOutlinePx.value = thicknessPx !== undefined ? thicknessPx : pxDef * pr;
}

function renderSceneNow() {
  if (!renderer || !scene || !camera || !beautyRT || !maskRT) return;
  // 1) Pass mask + depth: hanya mesh ber-outline (overlay & shadow disembunyikan).
  const savedVis = nonMaskObjects.map(o => o.visible);
  for (const o of nonMaskObjects) o.visible = false;
  if (shadowMesh) shadowMesh.visible = false;
  for (const [mesh, mat] of maskMats) mesh.material = mat;
  renderer.setRenderTarget(maskRT);
  renderer.setClearColor(0x000000, 0);
  renderer.clear(true, true, false);
  renderer.render(scene, camera);

  // 2) Pass beauty: semua mesh + blob shadow, material unlit warna asli.
  if (shadowMesh) shadowMesh.visible = true;
  for (let i = 0; i < nonMaskObjects.length; i++) nonMaskObjects[i].visible = savedVis[i];
  for (const [mesh, mat] of beautyMats) mesh.material = mat;
  renderer.setRenderTarget(beautyRT);
  renderer.setClearColor(0x000000, 0);
  renderer.clear(true, true, false);
  renderer.render(scene, camera);

  // 3) Composite fullscreen (outline + beauty) ke canvas transparan.
  renderer.setRenderTarget(null);
  renderer.setClearColor(0x000000, 0);
  renderer.clear(true, true, false);
  renderer.render(postScene, postCam);
  if (shadowMesh) shadowMesh.visible = true;
}

async function loadOutlineTexture() {
  // Karakter tanpa Body_Outline.png (mis. Naoki: outline prosedural warna solid) -> tanpa tekstur.
  if (!cfg.outlineTexture) return null;
  // Body_Outline.png = tekstur outline resmi showcase (warna garis hangat cokelat).
  try {
    const tex = await withTimeout(new Promise((resolve, reject) => {
      new THREE.TextureLoader().load(cfg.outlineTexture, resolve, undefined, () => reject(new Error('Body_Outline.png gagal dimuat')));
    }), 15000, 'Body_Outline.png');
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  } catch (e) {
    // Fallback warna garis hangat (#695551) bila tekstur tidak bisa diakses.
    const data = new Uint8Array([105, 85, 81, 255, 105, 85, 81, 255, 105, 85, 81, 255, 105, 85, 81, 255]);
    const tex = new THREE.DataTexture(data, 2, 2, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
}

function resolveHaloMeshRole(name = '', parentName = '') {
  // Salinan aturan `resolveHaloMeshRole` dari rig-gambar/engine/three_2d_stage.js.
  for (const raw of [name, parentName]) {
    const n = String(raw || '');
    if (!n) continue;
    if (/perekat|karet|kelopak|alis|hidung|mulut|senyum|bintik|lash|blush|jari/i.test(n)) return { role: 'overlay', outlineId: 0.0 };
    if (/tudung/i.test(n)) return { role: 'part', outlineId: 0.65 };
    if (/^(SM_)?Lengan/i.test(n) || /^Lipatan bahu/i.test(n)) return { role: 'part', outlineId: 0.45 };
    if (/tangan/i.test(n)) return { role: 'part', outlineId: 0.54 };
    if (/^(SM_)?Kaki/i.test(n) || /kaki/i.test(n)) return { role: 'part', outlineId: 0.65 };
    if (/^(SM_)?Telinga/i.test(n) || /^(SM_)?(Daun|Lipatan|Lekuk)/i.test(n)) return { role: 'part', outlineId: 0.82 };
    if (/^(SM_)?Ekor/i.test(n)) return { role: 'tail', outlineId: 1.0 };
    if (/rambut|jambul/i.test(n)) return { role: 'part', outlineId: 0.90 };
    if (/popok|pinggang/i.test(n)) return { role: 'part', outlineId: 0.76 };
    if (/^(SM_)?(Kepala|Pipi)/i.test(n) || /kepala/i.test(n)) return { role: 'part', outlineId: 0.3 };
    if (/^(SM_)?Torso/i.test(n) || /jaket|leher/i.test(n)) return { role: 'part', outlineId: 0.2 };
    if (/^(SM_)?Mata/i.test(n)) return { role: 'eye', outlineId: 0.1 };
  }
  return { role: 'overlay', outlineId: 0.0 };
}

function createOutlineMaskMaterial(outlineMap, meshId, options = null) {
  // Salinan `createOutlineMaskMaterial` showcase: RGB = warna garis dari Body_Outline,
  // alpha = ID bagian (untuk deteksi seam/silhouette di composite).
  // Tanpa tekstur (rig manusia Naoki): RGB = warna ink solid dari cfg.outlineColor.
  const armYRange = Array.isArray(options?.armYRange) && options.armYRange.length === 2 ? options.armYRange : null;
  const useArmGrad = armYRange && armYRange[1] > armYRange[0] ? 1.0 : 0.0;
  const ink = options?.ink || null;   // [r,g,b] 0..1 (sRGB) saat outlineMap null
  const mat = new THREE.MeshBasicMaterial({
    map: outlineMap || null,
    side: cfg.humanRig ? THREE.DoubleSide : THREE.FrontSide,
    transparent: false,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMeshId = { value: meshId };
    shader.uniforms.uArmYRange = { value: new THREE.Vector2(armYRange ? armYRange[0] : 0.0, armYRange ? armYRange[1] : 1.0) };
    shader.uniforms.uUseArmGrad = { value: useArmGrad };
    shader.uniforms.uInk = { value: new THREE.Vector3(ink ? ink[0] : 0.42, ink ? ink[1] : 0.34, ink ? ink[2] : 0.32) };
    shader.uniforms.uUseInk = { value: ink ? 1.0 : 0.0 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', /* glsl */ `
        #include <common>
        uniform float uMeshId;
        uniform vec2 uArmYRange;
        uniform float uUseArmGrad;
        varying float vMaskId;
      `)
      .replace('#include <begin_vertex>', /* glsl */ `
        #include <begin_vertex>
        float armAlong = clamp((uArmYRange.y - position.y) / max(0.001, uArmYRange.y - uArmYRange.x), 0.0, 1.0);
        float armGradId = mix(0.42, 0.54, smoothstep(0.32, 0.48, armAlong));
        vMaskId = mix(uMeshId, armGradId, uUseArmGrad);
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `
        #include <common>
        varying float vMaskId;
        uniform vec3 uInk;
        uniform float uUseInk;
      `)
      .replace('#include <map_fragment>', /* glsl */ `
        #include <map_fragment>
        // Mode ink solid (tanpa Body_Outline.png): warna garis langsung dari uInk (sRGB).
        if (uUseInk > 0.5) {
          diffuseColor = vec4(uInk, vMaskId);
        } else {
        // Kembalikan sampel linear ke sRGB (renderer linear) lalu beri tint garis hangat.
        vec3 srgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
        float luma = dot(srgb, vec3(0.2126, 0.7152, 0.0722));
        srgb = mix(vec3(luma), srgb, 1.18) * vec3(0.79, 0.73, 0.65);
        diffuseColor = vec4(clamp(srgb, 0.0, 1.0), vMaskId);
        }
      `)
      .replace('#include <opaque_fragment>', /* glsl */ `
        gl_FragColor = vec4(diffuseColor.rgb, vMaskId);
      `);
  };
  return mat;
}

function applyShowcaseMaterials(root, outlineTex) {
  // Material unlit gaya showcase (createHaloUnlitMaterial): tekstur/warna asli Pobo,
  // encoding sRGB manual karena renderer.outputColorSpace = LinearSRGBColorSpace.
  root.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const origMat = Array.isArray(o.material) ? o.material[0] : o.material;
    const meshName = o.name || '';
    const parentName = o.parent?.name || '';
    const info = resolveHaloMeshRole(meshName, parentName);
    const isEyeRim = /Tepi mata/i.test(origMat?.name || '');
    const map = isEyeRim ? null : (origMat?.map || origMat?.emissiveMap || null);
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.flipY = false;
      map.needsUpdate = true;
    }
    let baseCol;
    if (isEyeRim) {
      // Rim mata showcase: baseCol linear (0.01, 0.005, 0.003) -> cokelat gelap hangat.
      baseCol = new THREE.Color(0.01, 0.005, 0.003);
    } else if (map) {
      baseCol = origMat?.emissive && (origMat.emissive.r + origMat.emissive.g + origMat.emissive.b) > 0.001
        ? origMat.emissive.clone()
        : new THREE.Color(1, 1, 1);
    } else if (origMat?.emissive && (origMat.emissive.r + origMat.emissive.g + origMat.emissive.b) > 0.001) {
      baseCol = origMat.emissive.clone();
    } else {
      baseCol = origMat?.color ? origMat.color.clone() : new THREE.Color(1, 1, 1);
    }
    const isOverlay = info.role === 'overlay';
    const shadeTint = info.role === 'tail' ? [0.955, 0.935, 0.91] : [1.0, 1.0, 1.0];
    const mat = new THREE.MeshBasicMaterial({
      map,
      color: baseCol,
      transparent: !!origMat?.transparent,
      opacity: origMat?.opacity !== undefined ? origMat.opacity : 1,
      alphaTest: origMat?.alphaTest || 0,
      side: isOverlay ? THREE.DoubleSide : (origMat?.side ?? THREE.FrontSide),
      polygonOffset: isOverlay,
      polygonOffsetFactor: isOverlay ? -4 : 0,
      polygonOffsetUnits: isOverlay ? -4 : 0,
      depthWrite: origMat?.depthWrite !== false,
      depthTest: origMat?.depthTest !== false,
      toneMapped: false,
    });
    mat.name = origMat?.name || '';
    const tint = new THREE.Vector3(...shadeTint);
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uShadeTint = { value: tint };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', /* glsl */ `
          #include <common>
          uniform vec3 uShadeTint;
        `)
        .replace('#include <map_fragment>', /* glsl */ `
          #include <map_fragment>
          diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2)) * uShadeTint;
        `);
    };
    mat.customProgramCacheKey = () => 'pobo-showcase-unlit-v1';
    beautyMats.set(o, mat);
    o.material = mat;

    if (isOverlay) {
      nonMaskObjects.push(o);
    } else {
      let maskOpts = null;
      const isCatArm = /^(SM_)?Lengan/i.test(meshName) || /^(SM_)?Lengan/i.test(parentName);
      // Rig manusia (Naoki): tanpa gradien mask lengan kucing, mask two-sided, ink warna solid.
      if (cfg.humanRig) {
        maskOpts = { ink: cfg.outlineColor || [0.39, 0.2, 0.14] };
      } else if (isCatArm && Math.abs(info.outlineId - 0.45) < 0.02 && o.geometry) {
        o.geometry.computeBoundingBox();
        const bb = o.geometry.boundingBox;
        if (bb && bb.max.y > bb.min.y) maskOpts = { armYRange: [bb.min.y, bb.max.y] };
      }
      maskMats.set(o, createOutlineMaskMaterial(outlineTex, info.outlineId, maskOpts));
    }
  });
}

function makeShadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,0.62)');
  grd.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}

function resize() {
  if (!renderer) return;
  const stage = $('#stage');
  const w = Math.max(240, stage.clientWidth), hgt = Math.max(240, stage.clientHeight);
  // stage is square via CSS aspect-ratio; keep drawing buffer matched
  const canvas = renderer.domElement;
  const cw = stage.clientWidth, ch = stage.clientHeight;
  renderer.setSize(cw, ch, false);
  canvas.style.width = '100%'; canvas.style.height = '100%';
  if (camera) { camera.aspect = cw / ch; camera.updateProjectionMatrix(); }
  resizeOutlineRT();
  updateCamera();
}

function updateCamera() {
  if (!camera) return;
  const t = orbit.target;
  const ce = Math.cos(orbit.el), se = Math.sin(orbit.el);
  camera.position.set(
    t.x + Math.sin(orbit.az) * ce * orbit.dist,
    t.y + se * orbit.dist,
    t.z + Math.cos(orbit.az) * ce * orbit.dist
  );
  camera.lookAt(t);
}

function setupPosterQueue() {
  ensurePoster(state.clips[state.selected]?.clip, true);
  const cards = document.querySelectorAll('.card');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const ent of entries) {
        if (!ent.isIntersecting) continue;
        const c = state.clips[Number(ent.target.dataset.idx)];
        if (c) ensurePoster(c.clip);
        io.unobserve(ent.target);
      }
    }, { rootMargin: '300px 0px' });
    cards.forEach(card => io.observe(card));
  } else {
    state.clips.forEach(c => ensurePoster(c.clip));
  }
}

function ensurePoster(clipKey, front) {
  if (!clipKey || posterState.generated.has(clipKey) || posterState.failed.has(clipKey) || posterState.queued.has(clipKey)) return;
  posterState.queued.add(clipKey);
  if (front) posterState.queue.unshift(clipKey); else posterState.queue.push(clipKey);
  schedulePosterDrain();
}

function schedulePosterDrain() {
  if (posterState.busy || posterState.timer) return;
  posterState.timer = setTimeout(() => { posterState.timer = 0; drainPosterQueue(); }, 40);
}

function drainPosterQueue() {
  if (posterState.busy) return;
  const clipKey = posterState.queue.shift();
  if (!clipKey) return;
  posterState.queued.delete(clipKey);
  posterState.busy = true;
  try {
    renderPoster(clipKey);
    posterState.generated.add(clipKey);
  } catch (e) {
    posterState.failed.add(clipKey);
    console.warn('poster error', clipKey, e);
  }
  posterState.busy = false;
  if (posterState.queue.length) schedulePosterDrain();
}

function renderPoster(clipKey) {
  const clip = clipObjs[clipKey];
  if (!clip || !renderer || !scene || !camera) return;
  const c = state.clips.find(x => x.clip === clipKey);
  const img = c ? document.querySelector(`.card[data-clip="${cssEsc(c.clip)}"] img.poster`) : null;
  if (!img) return;

  // Render pose ke buffer kecil → salin ke canvas 2D → pulihkan frame utama dalam task yang sama (tanpa kedip).
  const stage = $('#stage');
  const cw = Math.max(240, stage.clientWidth), ch = Math.max(240, stage.clientHeight);
  const dpr = renderer.getPixelRatio();
  const prevAspect = camera.aspect;
  renderer.setPixelRatio(1);
  renderer.setSize(POSTER_SIZE, POSTER_SIZE, false);
  camera.aspect = 1; camera.updateProjectionMatrix();
  resizeOutlineRT(1.6);

  posterMixer.stopAllAction();
  const a = posterMixer.clipAction(clip);
  a.reset(); a.play();
  const t = Math.min(Math.max(clip.duration * 0.34, 0.08), Math.max(0.08, clip.duration - 0.05));
  posterMixer.setTime(t);
  renderSceneNow();

  const pc = document.createElement('canvas'); pc.width = pc.height = POSTER_SIZE;
  const g2 = pc.getContext('2d');
  g2.drawImage(renderer.domElement, 0, 0, POSTER_SIZE, POSTER_SIZE);
  let dataUrl = '';
  try { dataUrl = pc.toDataURL('image/webp', 0.86); } catch (e) { dataUrl = ''; }
  if (!dataUrl || !dataUrl.startsWith('data:image/')) { try { dataUrl = pc.toDataURL('image/png'); } catch (e) { dataUrl = ''; } }
  if (dataUrl) {
    img.addEventListener('load', () => img.classList.add('ready'), { once: true });
    img.src = dataUrl;
    if (img.complete && img.naturalWidth) img.classList.add('ready');
  }

  // Pulihkan ukuran, aspect, dan pose animasi utama sebelum task selesai.
  posterMixer.stopAllAction();
  renderer.setPixelRatio(dpr);
  camera.aspect = prevAspect; camera.updateProjectionMatrix();
  renderer.setSize(cw, ch, false);
  resizeOutlineRT();
  if (mixer) mixer.update(0);
  updateCamera();
  renderSceneNow();
}

function cssEsc(s) { return (window.CSS && CSS.escape) ? CSS.escape(s) : s.replace(/"/g, '\\"'); }

function buildFilters() {
  const counts = {};
  for (const c of state.clips) counts[c.category] = (counts[c.category] || 0) + 1;
  const wrap = $('#filters'); wrap.innerHTML = '';
  for (const cat of CAT_ORDER) {
    const n = cat === 'Semua' ? state.clips.length : (counts[cat] || 0);
    if (!n) continue;
    const b = document.createElement('button');
    b.className = 'fchip' + (cat === state.filter ? ' active' : '');
    b.dataset.cat = cat;
    b.innerHTML = `${cat} <span class="n">${n}</span>`;
    b.addEventListener('click', () => {
      state.filter = cat;
      document.querySelectorAll('.fchip').forEach(x => x.classList.toggle('active', x.dataset.cat === cat));
      applyFilter();
    });
    wrap.appendChild(b);
  }
}

function buildGrid() {
  const grid = $('#grid'); grid.innerHTML = '';
  state.clips.forEach((c, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.dataset.clip = c.clip;
    card.dataset.cat = c.category;
    card.dataset.idx = idx;
    card.innerHTML = `
      <div class="thumb">
        <img class="poster" alt="Pose ${c.title}" loading="lazy">
        <span class="pill accent cat">${c.category}</span>
        ${c.in_place ? '<span class="pill ip">in-place</span>' : ''}
        <span class="num">${String(idx + 1).padStart(2, '0')}</span>
      </div>
      <div class="body">
        <div class="ttl">${c.title}</div>
        <div class="meta"><span>${c.frames} fr</span><span>·</span><span>${fmtDur(c.duration)}</span></div>
        <div class="meta"><span class="act">${c.action}</span></div>
      </div>`;
    card.addEventListener('click', () => selectClip(idx));
    grid.appendChild(card);
  });
  applyFilter();
}

function applyFilter() {
  const q = state.query.trim().toLowerCase();
  let visible = 0;
  document.querySelectorAll('.card').forEach(card => {
    const c = state.clips[Number(card.dataset.idx)];
    const okCat = state.filter === 'Semua' || c.category === state.filter;
    const hay = `${c.title} ${c.clip} ${c.action} ${c.category} ${c.description} ${c.source_desc}`.toLowerCase();
    const okQ = !q || hay.includes(q);
    const show = okCat && okQ;
    card.style.display = show ? '' : 'none';
    if (show) visible++;
  });
  $('#empty').hidden = visible > 0;
  $('#search').value = state.query;
}

function selectClip(idx, opts = {}) {
  const c = state.clips[idx];
  if (!c) return;
  state.selected = idx;
  const activeCard = document.querySelector(`.card[data-idx="${idx}"]`);
  document.querySelectorAll('.card').forEach(el => el.classList.toggle('active', Number(el.dataset.idx) === idx));
  if (!opts.initial && activeCard && activeCard.scrollIntoView) {
    activeCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  $('#stageCat').textContent = c.category;
  $('#stageIP').hidden = !c.in_place;
  $('#nowCat').textContent = c.category;
  $('#nowNum').textContent = `${String(idx + 1).padStart(2, '0')} / ${state.clips.length}`;
  $('#nowTitle').textContent = c.title;
  $('#nowDesc').textContent = c.description;
  $('#dlSource').href = c.source_fbx;
  $('#specs').innerHTML = [
    `<span class="spec"><b>${c.frames}</b> frame @ ${c.fps} fps</span>`,
    `<span class="spec"><b>${fmtDur(c.duration)}</b></span>`,
    `<span class="spec act">Action <b>${c.action}</b></span>`,
    c.in_place ? `<span class="spec"><b>in-place</b> · drift ${c.drift_flat.toFixed(2)} dihapus</span>` : '',
    `<span class="spec">Sumber: <b>${c.source_file}</b></span>`,
  ].join('');
  if (!opts.skipHistory) {
    try { history.replaceState(null, '', '#' + encodeURIComponent(c.clip)); } catch (e) {}
  }
  if (state.ready) {
    if (!opts.keepPlayState) { state.playing = true; }
    startSelectedAction();
    updatePlayButton();
    ensurePoster(c.clip, true);
  }
}

function startSelectedAction() {
  if (!mixer) return;
  const c = state.clips[state.selected];
  if (!c) return;
  mixer.stopAllAction();
  const act = actions[c.clip];
  if (!act) return;
  currentAction = act;
  act.reset();
  act.setLoop(state.loop ? THREE.LoopRepeat : THREE.LoopOnce, state.loop ? Infinity : 1);
  act.clampWhenFinished = !state.loop;
  act.play();
  mixer.timeScale = state.playing ? state.speed : 0;
  lastT = performance.now();
  updateProgress();
}

function updateLiveUI() {
  $('#navCount').textContent = `${state.clips.length} animasi · model showcase v2`;
}

function updatePlayButton() {
  $('#playBtn').textContent = state.playing ? '❚❚' : '▶';
}

function updateProgress() {
  const c = state.clips[state.selected];
  const clip = clipObjs[c.clip];
  if (!clip || !currentAction) return;
  const d = clip.duration || c.duration;
  const t = Math.min(currentAction.time || 0, d);
  $('#progressFill').style.width = `${Math.min(100, (t / d) * 100)}%`;
  $('#timeLabel').textContent = `${t.toFixed(1)} / ${d.toFixed(1)} dtk`;
}

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (mixer && state.ready) {
    mixer.update(dt);
    updateProgress();
  }
  updateCamera();
  renderSceneNow();
}

function bindSceneControls() {
  const stage = $('#stage');
  stage.addEventListener('pointerdown', (e) => {
    orbit.dragging = true; orbit.x = e.clientX; orbit.y = e.clientY;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  });
  stage.addEventListener('pointermove', (e) => {
    if (!orbit.dragging) return;
    const dx = e.clientX - orbit.x, dy = e.clientY - orbit.y;
    orbit.x = e.clientX; orbit.y = e.clientY;
    orbit.az -= dx * 0.008;
    orbit.el = Math.max(-0.25, Math.min(0.95, orbit.el + dy * 0.006));
  });
  const end = (e) => { orbit.dragging = false; };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    orbit.dist = Math.max(orbit.baseDist * 0.62, Math.min(orbit.baseDist * 1.9, orbit.dist * (1 + Math.sign(e.deltaY) * 0.08)));
  }, { passive: false });
  stage.addEventListener('dblclick', () => { orbit.az = 0.42; orbit.el = 0.10; orbit.dist = orbit.baseDist; });

  $('#prevBtn').addEventListener('click', () => selectClip((state.selected - 1 + state.clips.length) % state.clips.length));
  $('#nextBtn').addEventListener('click', () => selectClip((state.selected + 1) % state.clips.length));
  $('#playBtn').addEventListener('click', togglePlay);
  $('#speedSel').addEventListener('change', (e) => {
    state.speed = Number(e.target.value) || 1;
    if (mixer) mixer.timeScale = state.playing ? state.speed : 0;
  });
  $('#loopChk').addEventListener('change', (e) => {
    state.loop = e.target.checked;
    if (currentAction) {
      currentAction.setLoop(state.loop ? THREE.LoopRepeat : THREE.LoopOnce, state.loop ? Infinity : 1);
      currentAction.clampWhenFinished = !state.loop;
      if (!state.loop && currentAction.time >= (clipObjs[state.clips[state.selected].clip]?.duration || 1e9) - 0.01) {
        currentAction.reset().play();
      }
    }
  });
  $('#outlineChk')?.addEventListener('change', (e) => {
    if (compMat) compMat.uniforms.uOutlineAlpha.value = e.target.checked ? 1.0 : 0.0;
    renderMainNow();
  });
  $('#progress').addEventListener('click', (e) => {
    const c = state.clips[state.selected]; const clip = clipObjs[c.clip];
    if (!currentAction || !clip) return;
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    currentAction.time = ratio * (clip.duration || c.duration);
    mixer.update(0);
    updateProgress();
  });
  $('#search').addEventListener('input', (e) => { state.query = e.target.value; applyFilter(); });
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); $('#prevBtn').click(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); $('#nextBtn').click(); }
    else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
  });
}

function togglePlay() {
  if (!mixer) return;
  state.playing = !state.playing;
  mixer.timeScale = state.playing ? state.speed : 0;
  if (state.playing && !state.loop) {
    // if clip finished while paused, restart
    const clip = clipObjs[state.clips[state.selected].clip];
    if (clip && currentAction && currentAction.time >= clip.duration - 0.01) {
      currentAction.reset().play();
    }
  }
  updatePlayButton();
}

window.addEventListener('error', (ev) => {
  if (!state.ready) showFallback('Terjadi kesalahan saat memuat viewer: ' + (ev.message || 'tidak diketahui') + '. Klik Muat ulang atau buka versi online.');
});
window.addEventListener('unhandledrejection', (ev) => {
  if (!state.ready) {
    const r = ev.reason;
    showFallback('Terjadi kesalahan saat memuat viewer: ' + (r && r.message ? r.message : r) + '. Klik Muat ulang atau buka versi online.');
  }
});
init().catch(err => {
  console.error(err);
  showFallback('Terjadi kesalahan saat memuat viewer: ' + (err && err.message ? err.message : err) + '. Klik Muat ulang atau buka versi online.');
});

}
