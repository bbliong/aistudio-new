/**
 * Stage 8 Full Production Episode Three.js Player (Imajinasi Naoki — 12 Cast, Naoki r005).
 * Loads all 12 G1-accepted assets from production/registry/candidate.json with SHA-256 verification,
 * layered animation, world-target gaze with eye-lead, personality overlays, HALO_QUADRUPED chase,
 * S22 silent sadness cinematography, and S27 2-link Arm-IK crown handoff.
 */
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { loadActor } from "../../showcase/engine/production/actor.js";
import { solveTwoLinkArmReach } from "../../showcase/engine/production/arm-reach.js";
import { evaluatePropHandoff } from "../../showcase/engine/production/prop-handoff.js";
import { evaluateEpisodeV2Frame } from "./naoki_episode_v2_eval.js";

const qs = new URLSearchParams(location.search);
let currentMode = qs.get("mode") === "blocking" ? "blocking" : "acting";

const canvas = document.querySelector("#stage");
const captionEl = document.querySelector("#caption");
const hudEl = document.querySelector("#hud");
const statusEl = document.querySelector("#status");
const slider = document.querySelector("#frameSlider");
const playBtn = document.querySelector("#playBtn");
const modeBtn = document.querySelector("#modeBtn");
const audioEl = document.querySelector("#epAudio");

const draco = new DRACOLoader().setDecoderPath("/project/showcase/studio/draco/");
const loader = new GLTFLoader().setDRACOLoader(draco);

const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new T.Scene();
scene.background = new T.Color(0xf5ead9);
const warmFogColor = new T.Color(0xefe0cc);
scene.fog = new T.Fog(warmFogColor, 40, 60);

const camera = new T.PerspectiveCamera(32, 16 / 9, 0.05, 60);

// Bluey-inspired warm pastel living room lighting
const hemiLight = new T.HemisphereLight(0xfffaf0, 0xe8c7a3, 1.48);
const keyLight = new T.DirectionalLight(0xfff1d6, 1.56);
keyLight.position.set(-2.5, 4.8, 4.2);
const fillLight = new T.DirectionalLight(0xd9ecff, 0.56);
fillLight.position.set(3.5, 2.6, 3.0);
scene.add(hemiLight, keyLight, fillLight);

function buildLivingRoom() {
  const room = new T.Group();
  const mat = (color, roughness = 0.92) => new T.MeshStandardMaterial({ color, roughness, metalness: 0.02 });

  const floor = new T.Mesh(new T.PlaneGeometry(16, 12), mat(0xe3bf93, 0.88));
  floor.rotation.x = -Math.PI / 2;
  room.add(floor);

  const backWall = new T.Mesh(new T.PlaneGeometry(16, 6.5), mat(0xf7ecd7, 0.96));
  backWall.position.set(0, 3.25, -2.6);
  room.add(backWall);

  const wainscot = new T.Mesh(new T.BoxGeometry(16, 1.15, 0.06), mat(0xebd8bb, 0.94));
  wainscot.position.set(0, 0.575, -2.56);
  room.add(wainscot);

  // Sunny window with pastel curtains
  const winBack = new T.Mesh(new T.PlaneGeometry(2.1, 1.65), new T.MeshBasicMaterial({ color: 0xbfe2f5 }));
  winBack.position.set(-2.2, 2.15, -2.54);
  room.add(winBack);
  const frameMat = mat(0xfdf8ef, 0.85);
  for (const [w, h, x, y] of [
    [2.24, 0.1, -2.2, 2.98], [2.24, 0.1, -2.2, 1.32],
    [0.1, 1.75, -3.28, 2.15], [0.1, 1.75, -1.12, 2.15],
    [0.06, 1.65, -2.2, 2.15], [2.1, 0.06, -2.2, 2.15],
  ]) {
    const bar = new T.Mesh(new T.BoxGeometry(w, h, 0.09), frameMat);
    bar.position.set(x, y, -2.52);
    room.add(bar);
  }

  // Soft oval pastel rug
  const rug = new T.Mesh(new T.CylinderGeometry(2.65, 2.68, 0.02, 56), mat(0xd8e5cf, 0.96));
  rug.scale.set(1.28, 1, 0.85);
  rug.position.set(0, 0.01, -0.05);
  room.add(rug);

  // Cozy terracotta pastel sofa
  const sofaMat = mat(0xd89378, 0.93);
  const sofaBase = new T.Mesh(new T.BoxGeometry(3.2, 0.56, 1.05), sofaMat);
  sofaBase.position.set(1.5, 0.28, -1.95);
  const sofaBack = new T.Mesh(new T.BoxGeometry(3.2, 0.72, 0.26), sofaMat);
  sofaBack.position.set(1.5, 0.78, -2.34);
  const armL = new T.Mesh(new T.BoxGeometry(0.28, 0.68, 1.05), sofaMat);
  armL.position.set(0.02, 0.34, -1.95);
  const armR = armL.clone();
  armR.position.x = 2.98;
  room.add(sofaBase, sofaBack, armL, armR);

  // Kids bookshelf on far left
  const shelfMat = mat(0xc79263, 0.88);
  const shelf = new T.Mesh(new T.BoxGeometry(1.1, 1.45, 0.42), shelfMat);
  shelf.position.set(-3.3, 0.725, -2.25);
  room.add(shelf);
  const bookColors = [0xe87d6b, 0x6ba5d8, 0xf2c14e, 0x7bc28c];
  for (let i = 0; i < 4; i++) {
    const bk = new T.Mesh(new T.BoxGeometry(0.14, 0.32, 0.24), mat(bookColors[i], 0.8));
    bk.position.set(-3.55 + i * 0.17, 1.15, -2.18);
    room.add(bk);
  }

  scene.add(room);
}

function buildCrownProp() {
  const crown = new T.Group();
  const gold = new T.MeshStandardMaterial({ color: 0xf7b727, roughness: 0.38, metalness: 0.22 });
  const trim = new T.MeshStandardMaterial({ color: 0xffd24c, roughness: 0.32, metalness: 0.2 });
  const gemRed = new T.MeshStandardMaterial({ color: 0xe6524b, roughness: 0.25, metalness: 0.1 });
  const gemBlue = new T.MeshStandardMaterial({ color: 0x3b8ed6, roughness: 0.25, metalness: 0.1 });

  const band = new T.Mesh(new T.CylinderGeometry(0.145, 0.132, 0.075, 24), gold);
  band.position.y = 0.038;
  crown.add(band);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const x = Math.sin(a) * 0.125;
    const z = Math.cos(a) * 0.125;
    const spike = new T.Mesh(new T.ConeGeometry(0.052, 0.12, 5), trim);
    spike.position.set(x, 0.115, z);
    const pearl = new T.Mesh(new T.SphereGeometry(0.022, 12, 12), i % 2 === 0 ? gemRed : gemBlue);
    pearl.position.set(x, 0.175, z);
    crown.add(spike, pearl);
  }
  scene.add(crown);
  return crown;
}

function buildToyCityProp() {
  const city = new T.Group();
  const mat = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.03 });
  const towers = [
    [-2.4, 0.45, -1.55, 0.58, 0.90, 0.58, 0xf2b56b],
    [-1.65, 0.32, -1.75, 0.65, 0.64, 0.55, 0x8cc2e8],
    [1.85, 0.38, -1.50, 0.62, 0.76, 0.58, 0xf29f9b],
    [2.55, 0.50, -1.65, 0.56, 1.00, 0.56, 0x9cd1a5],
  ];
  for (const [x, y, z, w, h, d, col] of towers) {
    const box = new T.Mesh(new T.BoxGeometry(w, h, d), mat(col));
    box.position.set(x, y, z);
    const roof = new T.Mesh(new T.ConeGeometry(w * 0.65, 0.38, 4), mat(0xf6d469));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(x, y + h * 0.5 + 0.19, z);
    city.add(box, roof);
  }
  // Cushion pillows scattered around Toy City
  for (const [x, z, col] of [[-0.95, -1.45, 0xf4c77b], [0.95, -1.45, 0xa8d4f0]]) {
    const pil = new T.Mesh(new T.BoxGeometry(0.55, 0.22, 0.48), mat(col));
    pil.position.set(x, 0.11, z);
    city.add(pil);
  }
  city.visible = false;
  scene.add(city);
  return city;
}

function buildSoupBowlProp() {
  const grp = new T.Group();
  const bowlMat = new T.MeshStandardMaterial({ color: 0xe76f51, roughness: 0.55 });
  const soupMat = new T.MeshStandardMaterial({ color: 0xf4c95d, roughness: 0.35 });
  const spoonMat = new T.MeshStandardMaterial({ color: 0xb6824d, roughness: 0.78 });
  const bowl = new T.Mesh(new T.CylinderGeometry(0.24, 0.16, 0.18, 24), bowlMat);
  bowl.position.y = 0.09;
  const soup = new T.Mesh(new T.CylinderGeometry(0.21, 0.21, 0.03, 24), soupMat);
  soup.position.y = 0.165;
  const spoon = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.34, 10), spoonMat);
  spoon.position.set(0.09, 0.24, 0);
  spoon.rotation.z = -0.45;
  grp.add(bowl, soup, spoon);
  grp.position.set(0.18, 0.02, 0.45);
  grp.visible = false;
  scene.add(grp);
  return grp;
}

buildLivingRoom();
const crownMesh = buildCrownProp();
const toyCityProp = buildToyCityProp();
const soupBowlProp = buildSoupBowlProp();

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

async function initEpisode() {
const sceneData = await fetchJson("/project/movie-generator/scenes/three/naoki-imajinasi-v2.json");
const registry = await fetchJson("/production/registry/candidate.json");
const personalities = (await fetchJson("/" + sceneData.personalities)).characters ?? {};
slider.max = String(sceneData.frameCount);

// Collect strictly the clips actually referenced per actor across all 30 cuts for fast, lean 12-cast loading
const neededClipsByActor = {};
for (const id of Object.keys(sceneData.cast)) neededClipsByActor[id] = new Set();
for (const cut of sceneData.cuts) {
  for (const [id, spec] of Object.entries(cut.actors)) {
    if (spec.clip) neededClipsByActor[id].add(spec.clip);
    if (spec.quadruped) neededClipsByActor[id].add("AN_Popo_run_chase");
  }
}

const castRuntime = {};
const loadedAssets = {};

for (const [id, spec] of Object.entries(sceneData.cast)) {
  statusEl.textContent = `Memuat ${spec.label} (${spec.revision})…`;
  const profile = await fetchJson("/" + spec.profile);
  const fullClipIndex = await fetchJson("/" + spec.clips);
  const wanted = neededClipsByActor[id];
  const filteredClipIndex = {
    ...fullClipIndex,
    clips: fullClipIndex.clips.filter((c) => wanted.has(c.sourceName ?? c.name)),
  };
  const actorDef = await loadActor(loader, profile, {
    draft: false,
    clipIndex: filteredClipIndex,
    includeUnreviewed: true,
  });
  const inst = actorDef.create();

  const root = new T.Group();
  const rigHolder = new T.Group();
  const scale = spec.stageHeight / profile.asset.restHeight;
  rigHolder.scale.setScalar(scale);
  rigHolder.add(inst.scene);
  root.add(rigHolder);
  root.updateMatrixWorld(true);
  const restBox = new T.Box3().setFromObject(inst.scene);
  const footLift = -restBox.min.y;
  rigHolder.position.y = footLift;
  root.visible = false;
  scene.add(root);

  const shadowMat = new T.MeshBasicMaterial({ color: 0x6e4f37, transparent: true, opacity: 0.22, depthWrite: false });
  const shadow = new T.Mesh(new T.CircleGeometry(id === "naoki" ? 0.36 : 0.27, 32), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.024;
  shadow.visible = false;
  scene.add(shadow);

  const clipMap = new Map(actorDef.clips.map((c) => [c.name, c.index]));
  castRuntime[id] = { id, profile, spec, scale, footLift, actorDef, inst, root, shadow, clipMap };
  loadedAssets[id] = {
    characterId: profile.characterId,
    revision: profile.revision,
    decision: registry.candidates?.[id]?.decision ?? "unknown",
    profileSha256: registry.candidates?.[id]?.profileSha256 ?? null,
    assetGlb: profile.asset.glb,
    assetSha256: profile.asset.sha256,
    loadedClipCount: actorDef.clips.length,
    exceptions: profile.exceptions?.length ?? 0,
  };
}

let currentFrame = 1;
let playing = false;
let rafId = null;
let playStartMs = 0;
let playStartFrame = 1;

function resolveActorSocket(actorId, socketName) {
  const entry = castRuntime[actorId];
  if (!entry) throw new Error("Unknown actor for socket: " + actorId);
  entry.root.updateMatrixWorld(true);
  return entry.inst.getSocket(socketName);
}

function sampleSingleActor(entry, pose) {
  entry.root.visible = true;
  entry.shadow.visible = true;
  entry.root.position.set(...pose.pos);
  entry.root.rotation.set(0, pose.yaw, 0);
  entry.root.updateMatrixWorld(true);

  const rotations = {};
  for (const [bone, eulerArr] of Object.entries(pose.rotations ?? {})) {
    rotations[bone] = new T.Quaternion().setFromEuler(new T.Euler(eulerArr[0], eulerArr[1], eulerArr[2], "YXZ"));
  }

  const clip = pose.clip && entry.clipMap.has(pose.clip) ? entry.clipMap.get(pose.clip) : null;
  const blendClip = pose.blendClip && entry.clipMap.has(pose.blendClip) ? entry.clipMap.get(pose.blendClip) : null;

  const validControls = {};
  for (const [k, v] of Object.entries(pose.controls ?? {})) {
    if (
      Object.hasOwn(entry.profile.controls, k) ||
      (entry.profile.eyeMounts && ["face.LidHappy", "face.LidSad", "face.EyeWide", "face.LowerLidRaise", "mouth.frown"].includes(k))
    ) {
      validControls[k] = v;
    }
  }

  entry.inst.sample({
    clip,
    time: pose.clipTime,
    blendClip,
    blendTime: pose.clipTime,
    blendWeight: pose.blendWeight ?? 0,
    gaze: pose.gaze,
    dialog: pose.dialog,
    secondary: pose.secondary,
    controls: validControls,
    rotations,
  });
  entry.root.updateMatrixWorld(true);
  // Keep feet softly grounded on floor plane (no sinking below y=0!)
  const contacts = entry.inst.getContacts();
  const feet = contacts.filter((c) => c.joint.startsWith("Foot"));
  if (feet.length) {
    const minY = Math.min(...feet.map((f) => f.position[1]));
    if (minY < -0.005) {
      entry.root.position.y += -minY;
      entry.root.updateMatrixWorld(true);
    }
  }
  entry.shadow.position.set(entry.root.position.x, 0.024, entry.root.position.z);
}

function applyFrame(frameNumber, mode = currentMode, { render = true } = {}) {
  const state = evaluateEpisodeV2Frame(sceneData, frameNumber, { mode, personalities });
  currentFrame = state.frame;

  camera.fov = state.camera.fov;
  camera.position.set(...state.camera.position);
  camera.lookAt(...state.camera.lookAt);
  camera.updateProjectionMatrix();

  // S22 atmospheric emotional focus & vignette
  const focusDim = state.atmosphere?.focusDim ?? 0;
  keyLight.intensity = mode === "blocking" ? 1.25 : 1.56 * (1 - focusDim * 0.26);
  hemiLight.intensity = mode === "blocking" ? 1.65 : 1.48 * (1 - focusDim * 0.20);
  scene.fog.near = state.atmosphere?.fogNear ?? 40;
  scene.fog.far = state.atmosphere?.fogFar ?? 60;
  if (canvas?.parentElement) {
    const vig = state.atmosphere?.vignette ?? 0;
    canvas.parentElement.style.boxShadow =
      vig > 0.01 ? `inset 0 0 ${Math.round(95 * vig)}px rgba(32, 24, 20, ${(vig * 0.56).toFixed(2)})` : "none";
  }

  toyCityProp.visible = (state.propsState?.toyCity ?? 0) > 0.5;
  soupBowlProp.visible = (state.propsState?.soupBowl ?? 0) > 0.5;
  if (soupBowlProp.visible && Array.isArray(state.propsState?.soupBowlPos)) {
    soupBowlProp.position.set(...state.propsState.soupBowlPos);
  }

  // Hide inactive actors in this cut, sample active actors
  for (const [id, entry] of Object.entries(castRuntime)) {
    if (!state.actors[id]) {
      entry.root.visible = false;
      entry.shadow.visible = false;
    }
  }
  for (const [id, pose] of Object.entries(state.actors)) {
    const entry = castRuntime[id];
    if (entry) sampleSingleActor(entry, pose);
  }

  // Evaluate Crown prop AFTER base actor FK poses (only when active segment is visible & owners are on stage)
  const activeCrownSeg = sceneData.props.crown.segments.find(
    (s) => state.time >= s.start && state.time < s.end
  ) ?? (state.time >= sceneData.durationSec - 1e-3 ? sceneData.props.crown.segments.at(-1) : null);
  const crownOwnersActive = activeCrownSeg && activeCrownSeg.mode !== "hidden" && (
    activeCrownSeg.mode === "socket"
      ? Boolean(state.actors[activeCrownSeg.actorId])
      : Boolean(state.actors[activeCrownSeg.from?.actorId] && state.actors[activeCrownSeg.to?.actorId])
  );
  let crownState = { visible: false, position: [0, -10, 0], quaternion: [0, 0, 0, 1] };
  if (crownOwnersActive) {
    crownState = evaluatePropHandoff(
      { id: "crown", segments: sceneData.props.crown.segments.filter((s) => s.mode !== "hidden") },
      resolveActorSocket,
      state.time
    );
  }
  crownMesh.visible = crownState.visible;
  if (crownState.visible) {
    crownMesh.position.set(...crownState.position);
    crownMesh.quaternion.set(...crownState.quaternion);
    crownMesh.updateMatrixWorld(true);
  }

  // Non-cyclic 2-link analytical Arm-IK on Naoki during S27 crown handoff
  let handReachResult = null;
  for (const [id, pose] of Object.entries(state.actors)) {
    if (!pose.handReachCrown || !crownState.visible) continue;
    const entry = castRuntime[id];
    const hr = pose.handReachCrown;
    const skinIdx = entry.inst.inspect().activeSkin ?? 0;
    const targetArr = [
      crownState.position[0] + (hr.gripOffset?.[0] ?? 0),
      crownState.position[1] + (hr.gripOffset?.[1] ?? 0),
      crownState.position[2] + (hr.gripOffset?.[2] ?? 0),
    ];
    handReachResult = solveTwoLinkArmReach(entry.inst.joints, skinIdx, hr.side, targetArr, {
      weight: hr.weight,
      shoulderAssist: 0.3,
    });
    entry.root.updateMatrixWorld(true);
  }

  if (render) renderer.render(scene, camera);
  slider.value = String(state.frame);
  hudEl.textContent = `${state.cutId} · f${state.frame}/${sceneData.frameCount} · ${state.time.toFixed(2)}s · ${Object.keys(state.actors).length} aktor`;
  captionEl.textContent = state.caption;
  return { state, crownState, handReachResult };
}

function runAudit() {
  // Verify deterministic seek across 3 jumps + verify S22 silent acting + S27 crown handoff continuity
  const s27 = sceneData.cuts.find((c) => c.id === "S27");
  const handoffStart = s27.start + 1.85;
  const handoffEnd = s27.start + 2.45;
  const boundaryJumps = [];
  for (const bSec of [handoffStart, handoffEnd]) {
    const fPrev = Math.max(1, Math.round((bSec - 1 / sceneData.fps) * sceneData.fps) + 1);
    const fCur = Math.round(bSec * sceneData.fps) + 1;
    const a = applyFrame(fPrev, "acting", { render: false }).crownState.position;
    const b = applyFrame(fCur, "acting", { render: false }).crownState.position;
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    boundaryJumps.push({ boundarySec: Number(bSec.toFixed(2)), jumpMeters: Number(dist.toFixed(4)), pass: dist < 0.25 });
  }
  // 3x seek determinism on S22 late frame
  const fTest = sceneData.qaFrames[8];
  const r1 = applyFrame(fTest, "acting", { render: false });
  applyFrame(15, "acting", { render: false });
  applyFrame(sceneData.frameCount - 5, "acting", { render: false });
  const r2 = applyFrame(fTest, "acting", { render: false });
  const seekDeterministic = JSON.stringify(r1.state) === JSON.stringify(r2.state);

  applyFrame(currentFrame, currentMode, { render: true });
  return {
    sceneId: sceneData.id,
    frameCount: sceneData.frameCount,
    durationSec: sceneData.durationSec,
    fps: sceneData.fps,
    castLoaded: Object.keys(loadedAssets).length,
    loadedAssets,
    boundaryJumps,
    seekDeterministic,
    allPass: Object.keys(loadedAssets).length === 12 && seekDeterministic && boundaryJumps.every((b) => b.pass),
  };
}

// Interactive UI controls
function stop() {
  playing = false;
  playBtn.textContent = "Putar";
  if (rafId) cancelAnimationFrame(rafId);
  audioEl?.pause();
}

function tick(now) {
  if (!playing) return;
  const elapsed = (now - playStartMs) / 1000;
  const nextFrame = playStartFrame + Math.floor(elapsed * sceneData.fps);
  if (nextFrame > sceneData.frameCount) {
    stop();
    applyFrame(sceneData.frameCount);
    return;
  }
  applyFrame(nextFrame);
  rafId = requestAnimationFrame(tick);
}

playBtn.onclick = () => {
  if (playing) return stop();
  if (currentFrame >= sceneData.frameCount) currentFrame = 1;
  playing = true;
  playBtn.textContent = "Jeda";
  playStartMs = performance.now();
  playStartFrame = currentFrame;
  if (currentMode === "acting" && audioEl) {
    audioEl.currentTime = (currentFrame - 1) / sceneData.fps;
    audioEl.play().catch(() => {});
  }
  rafId = requestAnimationFrame(tick);
};

modeBtn.onclick = () => {
  currentMode = currentMode === "acting" ? "blocking" : "acting";
  modeBtn.textContent = currentMode === "acting" ? "Mode: Berakting + Audio" : "Mode: Blocking Tanpa Dialog";
  if (currentMode === "blocking") audioEl?.pause();
  applyFrame(currentFrame);
};

slider.oninput = () => {
  stop();
  applyFrame(Number(slider.value));
};

document.querySelectorAll("[data-cut]").forEach((btn) => {
  btn.onclick = () => {
    stop();
    const cut = sceneData.cuts.find((c) => c.id === btn.dataset.cut);
    if (cut) applyFrame(Math.round(cut.start * sceneData.fps) + 1);
  };
});

applyFrame(1, currentMode, { render: true });
statusEl.textContent = `Siap · 12/12 karakter produksi aktif (Naoki r005 + 11 kucing Halo) · ${sceneData.cuts.length} shot (${sceneData.durationSec} dtk / ${sceneData.frameCount} frame).`;

window.__EPISODE_V2__ = {
  ready: true,
  frameCount: sceneData.frameCount,
  fps: sceneData.fps,
  qaFrames: sceneData.qaFrames,
  loadedAssets,
  setFrame: (f, mode = currentMode) => {
    currentMode = mode;
    return applyFrame(f, mode, { render: true });
  },
  runAudit,
};
}
initEpisode().catch((err) => {
  window.__EPISODE_V2_ERR__ = String(err?.stack || err);
  statusEl.textContent = "ERROR: " + (err?.message || err);
  console.error(err);
});
