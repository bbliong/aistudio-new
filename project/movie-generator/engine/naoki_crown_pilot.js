import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { loadActor } from "../../showcase/engine/production/actor.js";
import { solveTwoLinkArmReach } from "../../showcase/engine/production/arm-reach.js";
import { evaluatePropHandoff } from "../../showcase/engine/production/prop-handoff.js";
import { evaluatePilotFrame } from "./naoki_crown_pilot_eval.js";

const qs = new URLSearchParams(location.search);
let currentMode = qs.get("mode") === "blocking" ? "blocking" : "acting";

const canvas = document.querySelector("#stage");
const captionEl = document.querySelector("#caption");
const hudEl = document.querySelector("#hud");
const statusEl = document.querySelector("#status");
const slider = document.querySelector("#frameSlider");
const playBtn = document.querySelector("#playBtn");
const modeBtn = document.querySelector("#modeBtn");
const audioEl = document.querySelector("#pilotAudio");

const draco = new DRACOLoader().setDecoderPath("/project/showcase/studio/draco/");
const loader = new GLTFLoader().setDRACOLoader(draco);

const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new T.Scene();
scene.background = new T.Color(0xf5ead9);
const camera = new T.PerspectiveCamera(32, 16 / 9, 0.05, 60);

// Warm Bluey-inspired pastel living room lighting
const hemiLight = new T.HemisphereLight(0xfffaf0, 0xe8c7a3, 1.45);
const keyLight = new T.DirectionalLight(0xfff1d6, 1.55);
keyLight.position.set(-2.5, 4.8, 4.2);
const fillLight = new T.DirectionalLight(0xd9ecff, 0.55);
fillLight.position.set(3.5, 2.6, 3.0);
scene.add(hemiLight, keyLight, fillLight);

function buildLivingRoom() {
  const room = new T.Group();
  const mat = (color, roughness = 0.92) => new T.MeshStandardMaterial({ color, roughness, metalness: 0.02 });

  // Timber floor
  const floor = new T.Mesh(new T.PlaneGeometry(14, 10), mat(0xe3bf93, 0.88));
  floor.rotation.x = -Math.PI / 2;
  room.add(floor);

  // Warm cream back wall & pastel wainscoting
  const backWall = new T.Mesh(new T.PlaneGeometry(14, 6), mat(0xf7ecd7, 0.96));
  backWall.position.set(0, 3, -2.2);
  room.add(backWall);

  const wainscot = new T.Mesh(new T.BoxGeometry(14, 1.15, 0.06), mat(0xebd8bb, 0.94));
  wainscot.position.set(0, 0.575, -2.16);
  room.add(wainscot);

  // Soft blue-sage window frame with sunny sky backing
  const windowSky = new T.Mesh(new T.PlaneGeometry(2.4, 1.8), new T.MeshBasicMaterial({ color: 0xcbe8f6 }));
  windowSky.position.set(-0.2, 2.25, -2.14);
  room.add(windowSky);
  const mullionV = new T.Mesh(new T.BoxGeometry(0.08, 1.84, 0.06), mat(0xfff8eb));
  mullionV.position.set(-0.2, 2.25, -2.11);
  const mullionH = new T.Mesh(new T.BoxGeometry(2.44, 0.08, 0.06), mat(0xfff8eb));
  mullionH.position.set(-0.2, 2.25, -2.11);
  room.add(mullionV, mullionH);

  // Soft oval living-room rug (terracotta & cream rings)
  const rugOuter = new T.Mesh(new T.CylinderGeometry(2.45, 2.45, 0.018, 48), mat(0xd8e5db, 0.96));
  rugOuter.scale.set(1.18, 1, 0.78);
  rugOuter.position.set(-0.15, 0.009, 0.25);
  room.add(rugOuter);

  const rugInner = new T.Mesh(new T.CylinderGeometry(1.85, 1.85, 0.022, 48), mat(0xf3dfbe, 0.96));
  rugInner.scale.set(1.18, 1, 0.78);
  rugInner.position.set(-0.15, 0.011, 0.25);
  room.add(rugInner);

  // Ido's cozy pastel left cushion/pillow at (-1.52, 0, 0.42), top surface at y ≈ 0.10m
  const cushion = new T.Mesh(new T.SphereGeometry(0.56, 28, 18), mat(0xf0a68b, 0.92));
  cushion.scale.set(1.18, 0.14, 1.05);
  cushion.position.set(-1.52, 0.03, 0.42);
  room.add(cushion);

  // Soft background sofa silhouette on far right-back for depth
  const sofaBase = new T.Mesh(new T.BoxGeometry(2.6, 0.56, 0.95), mat(0x95b8c7, 0.92));
  sofaBase.position.set(1.55, 0.28, -1.45);
  const sofaBack = new T.Mesh(new T.BoxGeometry(2.6, 0.72, 0.24), mat(0x84a8b8, 0.92));
  sofaBack.position.set(1.55, 0.76, -1.82);
  room.add(sofaBase, sofaBack);

  scene.add(room);
  return room;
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

buildLivingRoom();
const crownMesh = buildCrownProp();

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

const sceneData = await fetchJson("/project/movie-generator/scenes/three/naoki-crown-pilot.json");
const registry = await fetchJson("/production/registry/candidate.json");
const personalityDoc = sceneData.personalities
  ? await fetchJson("/" + sceneData.personalities)
  : { characters: {} };
const personalities = personalityDoc.characters ?? {};
const motionLibDoc = sceneData.motionLibrary
  ? await fetchJson("/" + sceneData.motionLibrary)
  : null;

const warmFogColor = new T.Color(0xefe0cc);
scene.fog = new T.Fog(warmFogColor, 40, 60);

const castRuntime = {};
const loadedAssets = {};

for (const [id, spec] of Object.entries(sceneData.cast)) {
  const draft = id === "naoki" && qs.has("r004");
  const profile = await fetchJson(draft ? "/production/candidates/naoki/r004/profile.json" : "/" + spec.profile);
  // Naoki's pilot performance uses keyed joints and facial controls only.
  const clipIndex = draft ? null : await fetchJson("/" + spec.clips);
  const actorDef = await loadActor(loader, profile, { draft, clipIndex, includeUnreviewed: true });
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
  scene.add(root);

  const shadowMat = new T.MeshBasicMaterial({ color: 0x6e4f37, transparent: true, opacity: 0.22, depthWrite: false });
  const shadow = new T.Mesh(new T.CircleGeometry(id === "naoki" ? 0.36 : 0.28, 36), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.024;
  scene.add(shadow);

  const clipMap = new Map(actorDef.clips.map((c) => [c.name, c.index]));
  castRuntime[id] = { id, profile, spec, scale, footLift, actorDef, inst, root, shadow, clipMap };
  loadedAssets[id] = {
    characterId: profile.characterId,
    variant: profile.variant,
    revision: profile.revision,
    decision: draft ? "draft" : registry.candidates?.[id]?.decision ?? "unknown",
    profileSha256: draft ? null : registry.candidates?.[id]?.profileSha256 ?? null,
    assetGlb: profile.asset.glb,
    assetSha256: profile.asset.sha256,
    clipCount: actorDef.clips.length,
  };
}

let currentFrame = 1;
let playing = false;
let rafId = null;
let playStartMs = 0;
let playStartFrame = 1;

const plantedAnchorCache = new Map();

function resolveActorSocket(actorId, socketName) {
  const entry = castRuntime[actorId];
  if (!entry) throw new Error("Unknown actor for socket: " + actorId);
  entry.root.updateMatrixWorld(true);
  return entry.inst.getSocket(socketName);
}

function sampleSingleActor(entry, pose) {
  entry.root.position.set(...pose.pos);
  entry.root.rotation.set(0, pose.yaw, 0);
  entry.root.updateMatrixWorld(true);

  const rotations = {};
  for (const [bone, eulerArr] of Object.entries(pose.rotations ?? {})) {
    rotations[bone] = new T.Quaternion().setFromEuler(new T.Euler(eulerArr[0], eulerArr[1], eulerArr[2], "YXZ"));
  }

  const isRestBlend = pose.blendClip === "REST";
  const clip = !isRestBlend && pose.clip && entry.clipMap.has(pose.clip) ? entry.clipMap.get(pose.clip) : null;
  const blendClip = isRestBlend
    ? (pose.clip && entry.clipMap.has(pose.clip) ? entry.clipMap.get(pose.clip) : null)
    : (pose.blendClip && entry.clipMap.has(pose.blendClip) ? entry.clipMap.get(pose.blendClip) : null);
  const blendWeight = isRestBlend ? (1 - pose.blendWeight) : pose.blendWeight;
  const blendTime = isRestBlend ? pose.clipTime : pose.blendTime;
  const faceClip = pose.faceClip && entry.clipMap.has(pose.faceClip) ? entry.clipMap.get(pose.faceClip) : null;

  const validControls = {};
  for (const [k, v] of Object.entries(pose.controls ?? {})) {
    if (Object.hasOwn(entry.profile.controls, k) ||
        (entry.profile.eyeMounts && ["face.LidHappy","face.LidSad","face.EyeWide","face.LowerLidRaise","mouth.frown"].includes(k))) validControls[k] = v;
  }

  entry.inst.sample({
    clip,
    time: pose.clipTime,
    blendClip,
    blendTime,
    blendWeight,
    faceClip,
    faceTime: pose.faceTime,
    gaze: pose.gaze,
    dialog: pose.dialog,
    secondary: pose.secondary,
    controls: validControls,
    rotations,
  });
  entry.root.updateMatrixWorld(true);
}

function footMidpoint(contacts) {
  const feet = contacts.filter((c) => c.joint.startsWith("Foot"));
  if (!feet.length) return null;
  const avg = [0, 0, 0];
  for (const f of feet) {
    avg[0] += f.position[0] / feet.length;
    avg[1] += f.position[1] / feet.length;
    avg[2] += f.position[2] / feet.length;
  }
  return avg;
}

/**
 * Stateless, seek-deterministic planted foot anchor evaluated at the exact start of a planted window.
 */
function getPlantedAnchor(cutId, actorId, plantedIdx, plantedWindowStart, mode) {
  const key = `${mode}:${cutId}:${actorId}:${plantedIdx}`;
  if (plantedAnchorCache.has(key)) return plantedAnchorCache.get(key);
  const cut = sceneData.cuts.find((c) => c.id === cutId);
  const frameAtStart = Math.max(1, Math.round((cut.start + plantedWindowStart) * sceneData.fps) + 1);
  const refState = evaluatePilotFrame(sceneData, frameAtStart, { mode, personalities });
  const refPose = refState.actors[actorId];
  const entry = castRuntime[actorId];
  sampleSingleActor(entry, refPose);
  const anchor = footMidpoint(entry.inst.getContacts());
  plantedAnchorCache.set(key, anchor);
  return anchor;
}

function applyFrame(frameNumber, mode = currentMode, { render = true } = {}) {
  const state = evaluatePilotFrame(sceneData, frameNumber, { mode, personalities });
  currentFrame = state.frame;

  camera.fov = state.camera.fov;
  camera.position.set(...state.camera.position);
  camera.lookAt(...state.camera.lookAt);
  camera.updateProjectionMatrix();

  // Subtle matte mode adjustment for blocking readability + P2 atmospheric depth/focus haze
  const focusDim = state.atmosphere?.focusDim ?? 0;
  keyLight.intensity = mode === "blocking" ? 1.25 : 1.55 * (1 - focusDim * 0.25);
  hemiLight.intensity = mode === "blocking" ? 1.65 : 1.45 * (1 - focusDim * 0.18);
  if (scene.fog) {
    scene.fog.near = state.atmosphere?.fogNear ?? 40;
    scene.fog.far = state.atmosphere?.fogFar ?? 60;
  }
  if (canvas?.parentElement) {
    const vig = state.atmosphere?.vignette ?? 0;
    canvas.parentElement.style.boxShadow = vig > 0.01
      ? `inset 0 0 ${Math.round(90 * vig)}px rgba(32, 24, 20, ${(vig * 0.55).toFixed(2)})`
      : "none";
  }

  for (const [id, pose] of Object.entries(state.actors)) {
    const entry = castRuntime[id];
    if (!entry) continue;
    let anchor = null;
    if (pose.planted && pose.plantedIdx >= 0 && pose.plantedWindowStart != null) {
      anchor = getPlantedAnchor(state.cutId, id, pose.plantedIdx, pose.plantedWindowStart, mode);
    }
    sampleSingleActor(entry, pose);
    if (anchor) {
      const currMid = footMidpoint(entry.inst.getContacts());
      if (currMid) {
        entry.root.position.x += anchor[0] - currMid[0];
        entry.root.position.y += anchor[1] - currMid[1];
        entry.root.position.z += anchor[2] - currMid[2];
        entry.root.updateMatrixWorld(true);
      }
    }
    entry.shadow.position.set(entry.root.position.x, 0.024, entry.root.position.z);
  }

  // Evaluate crown AFTER actor base FK poses (zero cyclic dependency!)
  const crownState = evaluatePropHandoff(sceneData.props.crown, resolveActorSocket, state.time);
  crownMesh.visible = crownState.visible;
  crownMesh.position.set(...crownState.position);
  crownMesh.quaternion.set(...crownState.quaternion);
  crownMesh.updateMatrixWorld(true);

  // Non-cyclic 2-link analytical IK arm reach: Naoki's Hand tracks the crown rim during P5 handoff
  let handReachResult = null;
  for (const [id, pose] of Object.entries(state.actors)) {
    if (!pose.handReachCrown) continue;
    const entry = castRuntime[id];
    const hr = pose.handReachCrown;
    const skinIdx = entry.inst.inspect().activeSkin ?? 0;
    const handJoint = entry.inst.joints.get("Hand." + hr.side)?.[skinIdx];
    const handBase = handJoint ? handJoint.getWorldPosition(new T.Vector3()).toArray() : crownState.position;
    const startOff = [
      handBase[0] - crownState.position[0],
      handBase[1] - crownState.position[1],
      handBase[2] - crownState.position[2],
    ];
    const uHandoff = crownState.mode === "handoff" ? (crownState.progress ?? 0) : 1;
    const endOff = hr.rimOffset;
    const rimTarget = [
      crownState.position[0] + startOff[0] + (endOff[0] - startOff[0]) * uHandoff,
      crownState.position[1] + startOff[1] + (endOff[1] - startOff[1]) * uHandoff,
      crownState.position[2] + startOff[2] + (endOff[2] - startOff[2]) * uHandoff,
    ];
    const reach = solveTwoLinkArmReach(entry.inst.joints, skinIdx, hr.side, rimTarget, {
      weight: hr.weight,
      shoulderAssist: hr.shoulderAssist,
    });
    entry.root.updateMatrixWorld(true);
    if (reach) {
      const sock = entry.inst.getSocket(hr.side === "R" ? "crown_hold_R" : "crown_hold_L");
      const distToRim = Math.hypot(
        sock.position[0] - rimTarget[0],
        sock.position[1] - rimTarget[1],
        sock.position[2] - rimTarget[2],
      );
      handReachResult = { actorId: id, ...reach, rimTarget, socketPos: sock.position, distToRim };
    }
  }

  const actorSnapshots = {};
  for (const [id, pose] of Object.entries(state.actors)) {
    const entry = castRuntime[id];
    if (!entry) continue;
    actorSnapshots[id] = {
      planted: pose.planted,
      plantedIdx: pose.plantedIdx,
      stageHeight: entry.spec.stageHeight,
      contacts: entry.inst.getContacts(),
      inspect: entry.inst.inspect(),
    };
  }

  if (captionEl) captionEl.textContent = state.caption;
  if (slider) slider.value = String(state.frame);
  if (hudEl) {
    hudEl.textContent = `${state.cutId} · f${String(state.frame).padStart(3, "0")}/${sceneData.frameCount} · ${state.time.toFixed(2)}s · ${mode} · crown:${crownState.owner}`;
  }

  if (render) renderer.render(scene, camera);
  return { state, crown: crownState, handReach: handReachResult, actors: actorSnapshots };
}

function resize() {
  const w = canvas.clientWidth || sceneData.width;
  const h = canvas.clientHeight || sceneData.height;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  applyFrame(currentFrame, currentMode);
}

function collectMetrics(mode = "acting") {
  const plantedBaselines = {};
  let worstFootHorizPctH = 0;
  let worstFootHorizDetail = null;
  let worstFootVertPctH = 0;
  let worstFootVertDetail = null;
  let worstHandToCrownPctH = 0;
  let worstHandToCrownDetail = null;
  let worstCrownJumpPctH = 0;
  let worstCrownJumpDetail = null;
  const handoffTrace = [];
  let prevCrown = null;
  const naokiH = castRuntime.naoki.spec.stageHeight;

  for (let f = 1; f <= sceneData.frameCount; f++) {
    const res = applyFrame(f, mode, { render: false });
    const { cutId } = res.state;
    // Foot planting horizontal & vertical drift inside planted intervals within same cut
    for (const [id, info] of Object.entries(res.actors)) {
      const key = `${cutId}:${id}:${info.plantedIdx}`;
      const feet = info.contacts.filter((c) => c.joint.startsWith("Foot"));
      if (info.planted && feet.length) {
        if (!plantedBaselines[key]) {
          plantedBaselines[key] = feet.map((c) => [...c.position]);
        } else {
          feet.forEach((c, i) => {
            const b = plantedBaselines[key][i];
            const driftXZ = Math.hypot(c.position[0] - b[0], c.position[2] - b[2]);
            const driftY = Math.abs(c.position[1] - b[1]);
            const pctXZ = (driftXZ / info.stageHeight) * 100;
            const pctY = (driftY / info.stageHeight) * 100;
            if (pctXZ > worstFootHorizPctH) {
              worstFootHorizPctH = pctXZ;
              worstFootHorizDetail = { frame: f, cutId, actorId: id, joint: c.joint, driftMeters: driftXZ, pctH: pctXZ };
            }
            if (pctY > worstFootVertPctH) {
              worstFootVertPctH = pctY;
              worstFootVertDetail = { frame: f, cutId, actorId: id, joint: c.joint, driftMeters: driftY, pctH: pctY };
            }
          });
        }
      }
    }

    if (res.crown.mode === "handoff" && res.handReach) {
      const pct = (res.handReach.residualDist / naokiH) * 100;
      if (pct > worstHandToCrownPctH) {
        worstHandToCrownPctH = pct;
        worstHandToCrownDetail = {
          frame: f,
          time: Number(res.state.time.toFixed(4)),
          residualMeters: Number(res.handReach.residualDist.toFixed(5)),
          pctH: Number(pct.toFixed(4)),
          reached: res.handReach.reached,
        };
      }
    }

    if (f >= 390 && f <= 405) {
      handoffTrace.push({
        frame: f,
        time: Number(res.state.time.toFixed(4)),
        mode: res.crown.mode,
        owner: res.crown.owner,
        position: res.crown.position.map((v) => Number(v.toFixed(4))),
        handWorld: res.handReach?.handWorld?.map((v) => Number(v.toFixed(4))) ?? null,
        handResidualMeters: res.handReach ? Number(res.handReach.residualDist.toFixed(5)) : null,
      });
    }
    if (prevCrown && f >= 390 && f <= 405) {
      const dist = Math.hypot(
        res.crown.position[0] - prevCrown.position[0],
        res.crown.position[1] - prevCrown.position[1],
        res.crown.position[2] - prevCrown.position[2],
      );
      const pct = (dist / naokiH) * 100;
      if (pct > worstCrownJumpPctH) {
        worstCrownJumpPctH = pct;
        worstCrownJumpDetail = { frame: f, distMeters: dist, pctH: pct, owner: res.crown.owner };
      }
    }
    prevCrown = res.crown;
  }

  // Exact boundary discontinuity around 13.0s and 13.4s (CONTRACT.md §4 <= 0.5% H)
  const boundaryJumps = [];
  for (const boundary of [13.0, 13.4]) {
    const fNear = Math.round(boundary * sceneData.fps) + 1;
    const st = evaluatePilotFrame(sceneData, fNear, { mode, personalities });
    for (const [id, pose] of Object.entries(st.actors)) sampleSingleActor(castRuntime[id], pose);
    const before = evaluatePropHandoff(sceneData.props.crown, resolveActorSocket, boundary - 1e-4);
    const after = evaluatePropHandoff(sceneData.props.crown, resolveActorSocket, boundary + 1e-4);
    const jumpMeters = Math.hypot(
      after.position[0] - before.position[0],
      after.position[1] - before.position[1],
      after.position[2] - before.position[2],
    );
    boundaryJumps.push({
      boundarySec: boundary,
      jumpMeters,
      pctH: (jumpMeters / naokiH) * 100,
      pass: jumpMeters <= 0.005 * naokiH,
    });
  }

  // 3x seek determinism test (CONTRACT.md §4)
  const checkFrames = [1, 68, 105, 199, 289, 397, 488, 540];
  const refSnaps = checkFrames.map((f) => {
    const r = applyFrame(f, mode, { render: false });
    return JSON.stringify({
      crown: r.crown.position,
      hand: r.handReach?.handWorld ?? null,
      ido: r.actors.ido.contacts,
      naoki: r.actors.naoki.contacts,
      popo: r.actors.popo.contacts,
    });
  });
  let seekDeterministic = true;
  for (let rep = 0; rep < 3; rep++) {
    for (let i = checkFrames.length - 1; i >= 0; i--) {
      const r = applyFrame(checkFrames[i], mode, { render: false });
      const s = JSON.stringify({
        crown: r.crown.position,
        hand: r.handReach?.handWorld ?? null,
        ido: r.actors.ido.contacts,
        naoki: r.actors.naoki.contacts,
        popo: r.actors.popo.contacts,
      });
      if (s !== refSnaps[i]) seekDeterministic = false;
    }
  }

  applyFrame(1, mode, { render: true });
  return {
    sceneId: sceneData.id,
    mode,
    frameCount: sceneData.frameCount,
    fps: sceneData.fps,
    loadedAssets,
    personalitiesLoaded: Object.keys(personalities).length,
    motionLibraryClips: motionLibDoc?.clips?.length ?? motionLibDoc?.summary?.totalClips ?? 0,
    worstFootHorizPctH: Number(worstFootHorizPctH.toFixed(4)),
    worstFootHorizDetail,
    worstFootVertPctH: Number(worstFootVertPctH.toFixed(4)),
    worstFootVertDetail,
    worstHandToCrownPctH: Number(worstHandToCrownPctH.toFixed(4)),
    worstHandToCrownDetail,
    worstCrownStepPctH: Number(worstCrownJumpPctH.toFixed(4)),
    worstCrownStepDetail: worstCrownJumpDetail,
    boundaryJumps,
    handoffTrace,
    seekDeterministic,
    contractChecks: {
      footHorizPass: worstFootHorizPctH <= 1.0,
      footVertPass: worstFootVertPctH <= 0.5,
      handContactPass: worstHandToCrownPctH <= 1.0,
      crownBoundaryPass: boundaryJumps.every((b) => b.pass),
      seekDeterministicPass: seekDeterministic,
    },
  };
}

function stopPlayback() {
  playing = false;
  if (rafId != null) cancelAnimationFrame(rafId);
  rafId = null;
  if (audioEl) audioEl.pause();
  if (playBtn) playBtn.textContent = "Putar";
}

function startPlayback() {
  if (playing) return stopPlayback();
  playing = true;
  playStartMs = performance.now();
  playStartFrame = currentFrame >= sceneData.frameCount ? 1 : currentFrame;
  if (playBtn) playBtn.textContent = "Jeda";
  if (audioEl && currentMode === "acting") {
    audioEl.currentTime = (playStartFrame - 1) / sceneData.fps;
    audioEl.play().catch(() => {});
  }
  const tick = (now) => {
    if (!playing) return;
    const elapsed = (now - playStartMs) / 1000;
    const next = playStartFrame + Math.floor(elapsed * sceneData.fps);
    if (next > sceneData.frameCount) {
      applyFrame(sceneData.frameCount, currentMode);
      stopPlayback();
      return;
    }
    applyFrame(next, currentMode);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

if (slider) {
  slider.max = String(sceneData.frameCount);
  slider.oninput = () => {
    stopPlayback();
    applyFrame(Number(slider.value), currentMode);
  };
}
if (playBtn) playBtn.onclick = startPlayback;
if (modeBtn) {
  modeBtn.textContent = currentMode === "blocking" ? "Mode: Blocking Tanpa Suara" : "Mode: Berakting + Audio";
  modeBtn.onclick = () => {
    stopPlayback();
    currentMode = currentMode === "blocking" ? "acting" : "blocking";
    modeBtn.textContent = currentMode === "blocking" ? "Mode: Blocking Tanpa Suara" : "Mode: Berakting + Audio";
    applyFrame(currentFrame, currentMode);
  };
}
document.querySelectorAll("[data-cut]").forEach((btn) => {
  btn.onclick = () => {
    stopPlayback();
    const c = sceneData.cuts.find((x) => x.id === btn.dataset.cut);
    if (c) applyFrame(Math.round(c.start * sceneData.fps) + 1, currentMode);
  };
});

window.__PILOT__ = {
  ready: true,
  sceneData,
  loadedAssets,
  glRenderer: (() => {
    const gl = renderer.getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  })(),
  seekFrame: (f, mode = currentMode) => applyFrame(f, mode),
  setMode: (mode) => { currentMode = mode; return applyFrame(currentFrame, currentMode); },
  collectMetrics,
};

new ResizeObserver(resize).observe(canvas);
resize();
if (statusEl) {
  statusEl.textContent = `Siap · ${Object.values(loadedAssets).map((a) => `${a.characterId}@${a.revision} (${a.decision})`).join(" · ")}`;
}
