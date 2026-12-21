// Imajinasi Naoki — scene interior pertama movie-generator.
// Pola sama dengan movie chase yang ada: HTML tipis + engine prosedural +
// JSON koreografi (scenes/three/naoki-imajinasi.json) + window.drawFrame(n)
// deterministik untuk capture per frame. Bedanya: interior kamar, banyak
// karakter, dialog caption, dan aturan dunia serialnya — kucing berdiri dan
// bicara hanya dengan Naoki; orang dewasa masuk, kucing jadi biasa dan wajah
// orang dewasa tidak pernah diperlihatkan (hanya siluet).
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';

const cfg = await (await fetch(new URL('../scenes/three/naoki-imajinasi.json', import.meta.url))).json();
const wrap = document.getElementById('wrap');
const captionEl = document.getElementById('caption');
const titleEl = document.getElementById('title');

const renderer = new THREE.WebGLRenderer({antialias: false, preserveDrawingBuffer: true});
renderer.setSize(cfg.width, cfg.height, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
wrap.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf3e3c2);
const camera = new THREE.PerspectiveCamera(58, cfg.width / cfg.height, 0.1, 60);

scene.add(new THREE.HemisphereLight(0xfff6e0, 0xc9a06a, 1.55));
const sun = new THREE.DirectionalLight(0xffe8bd, 1.9);
sun.position.set(4, 6, 5);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xbcd8ff, 0.55);
fill.position.set(-5, 3, 4);
scene.add(fill);

const mat = (c) => new THREE.MeshLambertMaterial({color: c});
function box(w, h, d, c, x = 0, y = 0, z = 0, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
}
function ball(r, c, x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat(c));
  m.position.set(x, y, z); scene.add(m); return m;
}

// --- Kamar Naoki: lantai, dinding, pintu besar, sofa, rak, mainan ---
box(11, 0.1, 8, 0xd9a86c, 0, -0.05, 0.4);                       // lantai kayu
box(11, 4.6, 0.15, 0xf6e7c8, 0, 2.3, -2.75);                    // dinding belakang
box(0.15, 4.6, 8, 0xf0dcb4, -5.2, 2.3, 0.4);                    // dinding kiri
box(0.15, 4.6, 8, 0xf0dcb4, 5.2, 2.3, 0.4);                     // dinding kanan
for (let i = -4; i <= 4; i++) box(0.06, 4.6, 0.03, 0xe8d3a8, i * 1.15, 2.3, -2.66); // panel dinding
const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 0.035, 40), mat(0xf2b8a0));
rug.position.set(0, 0.02, 0.1); rug.scale.z = 0.78; scene.add(rug);
const rugIn = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.04, 40), mat(0xf7d9b0));
rugIn.position.set(0, 0.025, 0.1); rugIn.scale.z = 0.78; scene.add(rugIn);

// Pintu besar (gerbang imajinasi) di dinding belakang kiri, berengsel.
box(1.95, 3.25, 0.12, 0x9a6a3d, -3.25, 1.62, -2.68);            // kusen
box(1.7, 3.0, 0.06, 0x5d4630, -3.25, 1.5, -2.72);               // gelap di balik pintu
const doorPivot = new THREE.Group();
doorPivot.position.set(-4.05, 0, -2.62); scene.add(doorPivot);
const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.0, 0.09), mat(0xc98d54));
door.position.set(0.8, 1.5, 0); doorPivot.add(door);
for (const py of [0.75, 1.65, 2.45]) {
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.68, 0.03), mat(0xbd7f47));
  panel.position.set(0.8, py, 0.06); doorPivot.add(panel);
}
const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), mat(0xe8b84b));
knob.position.set(1.42, 1.35, 0.1); doorPivot.add(knob);

// Jendela kanan + tirai
box(1.7, 1.9, 0.08, 0xffffff, 3.7, 2.45, -2.66);
box(1.45, 1.65, 0.04, 0xbfe3f5, 3.7, 2.45, -2.62);
box(0.32, 2.1, 0.06, 0xf2a65a, 2.72, 2.4, -2.58);
box(0.32, 2.1, 0.06, 0xf2a65a, 4.68, 2.4, -2.58);
ball(0.22, 0xffd54f, 4.15, 2.95, -2.58);                        // matahari di jendela

// Sofa belakang kanan
box(2.5, 0.55, 0.95, 0xf2a0a0, 2.6, 0.42, -2.05);
box(2.5, 0.85, 0.28, 0xe88f8f, 2.6, 0.95, -2.42);
box(0.35, 0.75, 0.95, 0xe88f8f, 1.42, 0.62, -2.05);
box(0.35, 0.75, 0.95, 0xe88f8f, 3.78, 0.62, -2.05);
box(0.55, 0.55, 0.16, 0xf7d9b0, 2.0, 0.85, -2.25, 0.3);
box(0.55, 0.55, 0.16, 0xa8d8b9, 3.2, 0.85, -2.25, -0.25);

// Rak mainan kanan, kasur kecil kiri depan, meja dapur mainan
box(0.12, 2.0, 1.7, 0xc98d54, 4.95, 1.0, -0.6);
for (let i = 0; i < 4; i++) box(0.55, 0.07, 1.7, 0xd9a86c, 4.72, 0.25 + i * 0.55, -0.6);
const toyCols = [0xef6f6f, 0xf2b84b, 0x6fb7ef, 0x7fc97f, 0xb48ce8, 0xf28bb4];
for (let i = 0; i < 12; i++) box(0.3, 0.3, 0.3, toyCols[i % 6], 4.72, 0.45 + (i % 4) * 0.55, -1.25 + Math.floor(i / 4) * 0.6, i * 0.4);
box(1.9, 0.35, 1.05, 0xffffff, -4.0, 0.3, 1.9);
box(1.9, 0.18, 1.05, 0x7fb2e8, -4.0, 0.52, 1.9);
box(0.7, 0.16, 0.5, 0xffffff, -4.55, 0.62, 1.9);
box(1.1, 0.85, 0.55, 0xa8d8b9, -4.55, 0.43, -0.9);             // dapur mainan
box(1.1, 0.08, 0.6, 0xffffff, -4.55, 0.9, -0.9);
// Balok, bola, kereta mainan berserakan
for (let i = 0; i < 10; i++) box(0.26, 0.26, 0.26, toyCols[i % 6], -2.6 + (i % 5) * 0.34, 0.13 + Math.floor(i / 5) * 0.27, 2.15, i * 0.35);
ball(0.24, 0xef6f6f, 3.3, 0.24, 1.9); ball(0.19, 0x6fb7ef, 3.75, 0.19, 1.55);
ball(0.16, 0xf2b84b, -3.4, 0.16, 0.6); ball(0.3, 0xf28bb4, 4.35, 0.3, 0.9);
box(0.62, 0.3, 0.34, 0xef6f6f, 2.2, 0.28, 2.3); box(0.5, 0.26, 0.34, 0x6fb7ef, 2.85, 0.26, 2.3);
for (const [x, z] of [[2.0, 2.48], [2.42, 2.48], [2.68, 2.48], [3.04, 2.48]]) {
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 14), mat(0x444444));
  w.rotation.x = Math.PI / 2; w.position.set(x, 0.11, z); scene.add(w);
}
// Bantal-bantal yang beterbangan saat kekacauan
const pillows = [];
for (let i = 0; i < 6; i++) {
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.55), mat(toyCols[i % 6]));
  p.userData.home = new THREE.Vector3(-1.9 + i * 0.75, 0.12, 1.95 - (i % 2) * 0.35);
  p.position.copy(p.userData.home); scene.add(p); pillows.push(p);
}
// Siluet Ibu: hanya punggung/bahu/tangan, wajah tidak pernah terlihat.
const ibu = new THREE.Group();
const ibuMat = new THREE.MeshBasicMaterial({color: 0x3a2a20});
const ibuBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.95, 6, 14), ibuMat);
ibuBody.position.y = 1.05; ibu.add(ibuBody);
const ibuHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), ibuMat);
ibuHead.position.y = 1.95; ibu.add(ibuHead);
const ibuHair = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), ibuMat);
ibuHair.position.set(0, 1.88, -0.06); ibuHair.scale.set(1, 1.25, 0.8); ibu.add(ibuHair);
for (const s of [-1, 1]) {
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.62, 5, 10), ibuMat);
  arm.position.set(s * 0.42, 1.12, 0.05); arm.rotation.z = s * 0.35; ibu.add(arm);
}
ibu.visible = false; scene.add(ibu);

// --- Karakter GLB dari showcase ---
const draco = new DRACOLoader();
draco.setDecoderPath('/project/showcase/studio/draco/');
const loader = new GLTFLoader();
loader.setDRACOLoader(draco);
const load = (url) => loader.loadAsync(url);
const [naokiGltf, animLib, faceLib, ...catGltfs] = await Promise.all([
  load(cfg.naoki.model), load(cfg.animationLibrary), load(cfg.faceLibrary),
  ...cfg.cats.map((c) => load(`/project/showcase/characters/${c.id}/${c.id}_showcase.glb`)),
]);
const clipByName = (gltf, name) => gltf.animations.find((a) => a.name === name);

function makeActor(gltf, scale) {
  const group = new THREE.Group();
  const model = gltf.scene;
  model.scale.setScalar(scale);
  group.add(model); scene.add(group);
  return {group, model, mixer: new THREE.AnimationMixer(model), actions: new Map()};
}
function actionFor(actor, clip) {
  if (!clip) return null;
  if (!actor.actions.has(clip.name)) {
    const act = actor.mixer.clipAction(clip);
    act.enabled = true; act.play(); act.weight = 0;
    actor.actions.set(clip.name, act);
  }
  return actor.actions.get(clip.name);
}
function playOnly(actor, entries, t) {
  // entries: [[clip, weight, localTime], ...] — scrub deterministik per frame.
  const active = new Set();
  for (const [clip, weight, localTime] of entries) {
    const act = actionFor(actor, clip);
    if (!act) continue;
    active.add(act);
    act.weight = weight;
    act.time = ((localTime % clip.duration) + clip.duration) % clip.duration;
  }
  for (const act of actor.actions.values()) if (!active.has(act)) act.weight = 0;
  actor.mixer.update(0);
}

const naoki = makeActor(naokiGltf, cfg.naoki.scale);
// naoki_final.glb memuat badan Meshy + tangan donor + mesh basis flat +
// partner Ido dalam satu file. Yang tampil hanya badan Meshy + tangan donor;
// basis dan partner disembunyikan (sama seperti showcase memperlakukannya).
naoki.model.traverse((obj) => {
  if (obj.isMesh && obj.name !== 'NaokiMeshyBody' && !/^DonorTangan/.test(obj.name)) obj.visible = false;
});
const naokiClip = clipByName(naokiGltf, cfg.naoki.clip);
const cats = cfg.cats.map((c, i) => ({
  cfg: c, actor: makeActor(catGltfs[i], 0.46),
  ordinary: clipByName(animLib, c.ordinary),
  heboh: clipByName(animLib, c.heboh),
  chaos: clipByName(animLib, c.chaos),
  face: clipByName(faceLib, c.face),
}));

// --- Util waktu ---
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, k) => a + (b - a) * k;
function angleLerp(a, b, k) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}
const hop = (k) => Math.sin(k * Math.PI) * 0.35;

function catPose(cat, t, i) {
  const c = cat.cfg;
  const stand = ease(seg(t, 7.0 + i * 0.07, 7.7 + i * 0.07));   // pintu ditutup: berdiri
  const drop = ease(seg(t, 25.7 + i * 0.05, 26.4 + i * 0.05));  // Ibu masuk: jadi biasa
  const awake = stand * (1 - drop);
  const toPlay = ease(seg(t, 7.4, 8.8));
  const toCircle = ease(seg(t, 18.0, 19.4));
  const backHome = ease(seg(t, 25.8, 26.9));
  let x = lerp(c.home[0], c.play[0], toPlay);
  let z = lerp(c.home[1], c.play[1], toPlay);
  let y = hop(toPlay) * (1 - toCircle);
  // Lingkaran kekacauan mengelilingi Naoki.
  const ang = (i / cats.length) * Math.PI * 2 + Math.max(0, t - 19.4) * 0.55;
  const radius = c.id === 'bobol' ? 0.85 : 2.05;
  const cx = Math.cos(ang) * radius, cz = 0.1 + Math.sin(ang) * radius * 0.72;
  x = lerp(x, cx, toCircle); z = lerp(z, cz, toCircle);
  y += toCircle * (c.id === 'bobol' ? 0 : Math.abs(Math.sin(t * 5 + i * 1.7)) * 0.16);
  x = lerp(x, c.home[0], backHome); z = lerp(z, c.home[1], backHome);
  y *= 1 - backHome;
  const faceCam = 0.15 * Math.sin(i * 2.3);
  const faceCenter = Math.atan2(-cx, -(cz - 0.1)) + Math.PI;
  let ry = lerp(faceCam, faceCenter, toCircle);
  ry = lerp(ry, faceCam, backHome);
  cat.actor.group.position.set(x, y, z);
  cat.actor.group.rotation.y = ry;
  // Kucing biasa: lebih rendah/menggumpal; berdiri: tegak penuh.
  const squash = lerp(0.88, 1, awake);
  cat.actor.group.scale.set(1, squash, 1);
  const clip = t < 7 ? cat.ordinary : t < 18 ? cat.heboh : t < 25.7 ? cat.chaos : cat.ordinary;
  const entries = [[clip, 1, t + c.offset]];
  if (awake > 0.05 && cat.face) entries.push([cat.face, 0.75 * awake, t * 0.7 + c.offset]);
  playOnly(cat.actor, entries, t);
}

function naokiPose(t) {
  const enter = ease(seg(t, 0.4, 3.6));
  let x = lerp(-3.25, 0, enter), z = lerp(-2.1, 0.25, enter);
  let y = Math.abs(Math.sin(t * 7)) * 0.07 * (enter < 1 ? 1 : 0.35);
  if (t >= 4 && t < 7) y += Math.abs(Math.sin((t - 4) * 6.5)) * 0.22;      // teriak sambil lompat
  if (t >= 15 && t < 18) y += Math.abs(Math.sin((t - 15) * 7)) * 0.3;      // SEMUA MAIN BARENG
  if (t >= 18 && t < 25) { y += Math.abs(Math.sin(t * 6)) * 0.18; }        // joget di tengah
  const toIbu = ease(seg(t, 27.2, 29.0));
  x = lerp(x, -1.55, toIbu); z = lerp(z, 0.9, toIbu);
  let ry = lerp(0.5, 0, enter);
  if (t >= 9 && t < 15) ry = Math.sin((t - 9) * 1.4) * 0.75;               // menoleh ke sana-sini
  if (t >= 18 && t < 25) ry = Math.sin(t * 2.2) * 0.9;                     // berputar joget
  ry = lerp(ry, 0.35, toIbu);
  naoki.group.position.set(x, y, z);
  naoki.group.rotation.y = ry;
  const speed = t < 4 ? 1.5 : t < 18 ? 1.15 : 1.6;
  playOnly(naoki, [[naokiClip, 1, t * speed]], t);
}

function cameraPose(t) {
  const shot = [...cfg.shots].reverse().find((s) => t >= s.keys[0][0]) || cfg.shots[0];
  const [a, b] = shot.keys;
  const k = ease(seg(t, a[0], b[0]));
  const v = a.map((av, i) => lerp(av, b[i], i === 0 ? 0 : k));
  camera.position.set(v[1], v[2], v[3]);
  camera.fov = v[7]; camera.updateProjectionMatrix();
  camera.lookAt(v[4], v[5], v[6]);
  camera.rotation.z += v[8];
}

function drawFrame(n) {
  const t = Math.min(cfg.duration, Math.max(0, (n - 1) / cfg.fps));
  // Pintu: terbuka saat Naoki masuk, ditutup 6.6-7.2, dibuka lagi 25.4-26.2.
  const open = 1 - ease(seg(t, 6.6, 7.2)) + ease(seg(t, 25.4, 26.2));
  doorPivot.rotation.y = -Math.min(1, open) * 1.85;
  ibu.visible = t >= 26.0;
  if (ibu.visible) {
    const k = ease(seg(t, 26.0, 27.4));
    ibu.position.set(lerp(-3.25, -2.35, k), 0, lerp(-2.35, 0.75, k));
    ibu.rotation.y = lerp(0.2, 2.75, k); // punggung ke kamera, menghadap Naoki
  }
  naokiPose(t);
  cats.forEach((cat, i) => catPose(cat, t, i));
  pillows.forEach((p, i) => {
    const fly = seg(t, 19 + i * 0.55, 20.1 + i * 0.55) * (1 - seg(t, 23.6 + i * 0.2, 24.8 + i * 0.2));
    const h = p.userData.home;
    p.position.set(h.x + Math.sin(i * 2.4) * fly * 0.8, h.y + Math.sin(fly * Math.PI) * (0.9 + (i % 3) * 0.35), h.z - fly * 0.9);
    p.rotation.set(fly * (2 + i), fly * i * 1.3, fly * 1.7);
  });
  cameraPose(t);
  const cap = cfg.captions.find(([a, b]) => t >= a && t <= b);
  captionEl.textContent = cap ? cap[2] : '';
  titleEl.textContent = t < 3.4 ? 'Imajinasi Naoki' : '';
  renderer.render(scene, camera);
}

window.drawFrame = drawFrame;
window.parkourCapture = {frameCount: cfg.frameCount, fps: cfg.fps, qaFrames: cfg.qaFrames};

const params = new URLSearchParams(location.search);
if (params.has('capture')) {
  // Capture per frame: gambar frame, POST JPEG ke tool lokal, lanjut.
  const full = params.get('capture') === 'full';
  const frames = full ? Array.from({length: cfg.frameCount}, (_, i) => i + 1) : cfg.qaFrames;
  (async () => {
    for (const n of frames) {
      drawFrame(n);
      const comp = document.createElement('canvas');
      comp.width = cfg.width; comp.height = cfg.height;
      const ctx = comp.getContext('2d');
      ctx.drawImage(renderer.domElement, 0, 0);
      if (titleEl.textContent) {
        ctx.font = '900 40px Verdana, sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#b3541e'; ctx.fillText(titleEl.textContent, cfg.width / 2, 60);
        ctx.fillStyle = '#fff7e8'; ctx.fillText(titleEl.textContent, cfg.width / 2, 57);
      }
      if (captionEl.textContent) {
        ctx.font = '800 23px Verdana, sans-serif'; ctx.textAlign = 'center';
        const w = ctx.measureText(captionEl.textContent).width + 56;
        ctx.fillStyle = 'rgba(43,28,16,.82)';
        ctx.beginPath(); ctx.roundRect((cfg.width - w) / 2, cfg.height - 60, w, 40, 20); ctx.fill();
        ctx.fillStyle = '#fff7e8';
        ctx.fillText(captionEl.textContent, cfg.width / 2, cfg.height - 33);
      }
      const blob = await new Promise((r) => comp.toBlob(r, 'image/jpeg', 0.92));
      await fetch(`/frame/${n}`, {method: 'POST', body: blob});
    }
    await fetch('/done', {method: 'POST'});
    document.title = 'CAPTURE-DONE';
  })();
} else {
  const start = performance.now();
  const loop = () => {
    const t = ((performance.now() - start) / 1000) % cfg.duration;
    drawFrame(Math.floor(t * cfg.fps) + 1);
    requestAnimationFrame(loop);
  };
  loop();
}
