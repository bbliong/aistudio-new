import * as T from "three";
import { armStudy, palmStudy, spriteStudy } from "./sprite-study.js";
import { beats, expressionStudy } from "../../engine/production/naoki-expression.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { loadActor } from "../../engine/production/actor.js";
import { danceExpression } from "../../engine/production/naoki-v10.js";
import {
  HALO_EXTRA_LIBRARIES,
  buildHaloCatalogOptions,
  buildNaokiCatalogOptions,
} from "../../engine/production/halo-catalog.js";

const $ = s => document.querySelector(s);
const canvas = $("canvas"), status = $("#result"), time = $("#time"), menu = $("#action");
const searchInput = $("#search"), onlySharedInput = $("#onlyShared"), matchCountEl = $("#matchCount");
const compareBar = $("#compareBar"), labelsEl = $("#labels");

const draco = new DRACOLoader().setDecoderPath("/studio/draco/");
const loader = new GLTFLoader().setDRACOLoader(draco);
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new T.Scene(), camera = new T.OrthographicCamera(-2, 2, 1, -1, 0.01, 50);
camera.position.set(0, 0, 8);
const sun = new T.DirectionalLight(0xfff2de, 2.05);
sun.position.set(-3, 4, 5);
scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffd5bd, 1.9));

const ALL_CHARACTERS = [
  { id: "naoki", label: "Naoki" },
  { id: "popo", label: "Popo" },
  { id: "popo-r005", label: "Popo r005" },
  { id: "popo-r006", label: "Popo r006" },
  { id: "popo-r007", label: "Popo r007" },
  { id: "popo-r008", label: "Popo r008" },
  { id: "popo-r009", label: "Popo r009" },
  { id: "popo-r010", label: "Popo r010" },
  { id: "popo-r011", label: "Popo r011" },
  { id: "popo-r012", label: "Popo r012" },
  { id: "popo-r013", label: "Popo r013" },
  { id: "popo-r014", label: "Popo r014" },
  { id: "popo-r015", label: "Popo r015 (Cat Paw)" },
  { id: "popo-r016", label: "Popo r016 (r012 Mirror+Rig)" },
  { id: "ido", label: "Ido" },
  { id: "bambang", label: "Bambang" },
  { id: "belang", label: "Belang" },
  { id: "bobol", label: "Bobol" },
  { id: "cupi", label: "Cupi" },
  { id: "ireng", label: "Ireng" },
  { id: "pobi", label: "Pobi" },
  { id: "pobo", label: "Pobo" },
  { id: "poncat", label: "Poncat" },
  { id: "pontu", label: "Pontu" },
];
const CHAR_LABEL = Object.fromEntries(ALL_CHARACTERS.map(c => [c.id, c.label]));
const HALO_REVISIONS = {
  popo: "r016", ido: "r004", bambang: "r003", belang: "r003", bobol: "r003",
  cupi: "r003", ireng: "r003", pobi: "r003", pobo: "r003", poncat: "r003", pontu: "r003",
};
const MAX_SLOTS = 6;

const shadowMat = new T.MeshBasicMaterial({ color: 0x73533a, transparent: true, opacity: 0.15, depthWrite: false });
const shadowGeo = new T.CircleGeometry(1, 48);

// Cache loaded character definitions: id -> { actor, items, byKey, p }
const charCache = new Map();
let manifestPromise = null, retargetedClipsPromise = null, meshyAllClipsPromise = null;

// Active stage slots: [{ charId, mode: "rest"|"anim", instance, group, shadow, baseX }]
let slotConfigs = [{ charId: "naoki", mode: "rest" }, { charId: "naoki", mode: "anim" }];
let activeSlots = [];
let masterActions = [];   // Full list of actions available for current slot set
let visibleActions = [];  // Filtered list currently rendered in #action
let selectedCanonicalKey = null;
let playing = false, previous = 0, generation = 0;

function getManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch("/project/showcase/animations/showcase_all_manifest.json", { cache: "no-cache" }).then(r => r.json());
  }
  return manifestPromise;
}
function getRetargetedClips() {
  if (!retargetedClipsPromise) {
    retargetedClipsPromise = fetch("/production/candidates/popo/r003/clips.json", { cache: "no-cache" })
      .then(r => r.json()).then(j => j.clips.filter(c => c.libraryId === "halo_retargeted_anims"));
  }
  return retargetedClipsPromise;
}
function getMeshyAllClips() {
  if (!meshyAllClipsPromise) {
    meshyAllClipsPromise = fetch("/production/registry/halo-meshy-all-report.json", { cache: "no-cache" })
      .then(r => r.json()).then(j => j.clips || []);
  }
  return meshyAllClipsPromise;
}

function pose(t, controls, angle) {
  const w = Math.sin(Math.PI * t) ** 2;
  const head = new T.Quaternion().setFromEuler(new T.Euler(-0.12 * w, 0.29 * w, angle * w));
  return { controls: Object.fromEntries(Object.entries(controls).map(([k, v]) => [k, w * v])), rotations: { Head: head } };
}

function quickPresetsFor(profile) {
  const family = profile.family;
  const single = family === "naoki_human";
  const has = k => Object.hasOwn(profile.controls ?? {}, k);
  const only = obj => Object.fromEntries(Object.entries(obj).filter(([k]) => has(k)));
  const ears = family === "halo_cat" ? only({ "ear.L": 0.22, "ear.R": -0.14 }) : {};
  const paws = family === "halo_cat" ? only({ "paw.Buka.L": 0.85, "paw.Tunjuk.R": 0.9 }) : {};
  return [
    { name: "Senyum dan menoleh", duration: 2, frame: t => pose(t, only({ "mouth.smile": 0.9, ...ears, ...paws }), -0.14) },
    { name: "Ragu", duration: 2.4, frame: t => pose(t, only(single ? { "face.BrowSad.L": 0.95, "face.BrowInnerUp.R": 0.6 } : { "mouth.frown": 0.95, ...ears }), 0.14) },
    { name: "Kedip", duration: 1.4, frame: t => pose(t, only({ "face.blink.L": 1, "face.blink.R": 1 }), 0) },
    { name: "Tertawa", duration: 2, frame: t => pose(t, only({ "mouth.laugh": 1, ...ears }), -0.1) },
  ];
}

function buildOptionsFor(actor, profile, manifest) {
  const family = profile.family;
  if (family === "halo_cat") {
    const includeArchived = new URLSearchParams(location.search).get("archived") === "1";
    const options = buildHaloCatalogOptions(actor, profile, manifest, quickPresetsFor(profile), { includeArchived });
    if (profile.characterId === "popo" && ["r005", "r006", "r007", "r008", "r009", "r010", "r011", "r012", "r013", "r014", "r015", "r016"].includes(profile.revision)) {
      options.unshift({ name:"Sprite · Lirik, lompat dan sapa", canonicalKey:"sprite-study",
        group:"Studi rig Popo", duration:6, frame:spriteStudy });
      if (["r007","r008", "r009", "r010", "r011", "r012", "r013", "r014", "r015", "r016"].includes(profile.revision)) {
        options.unshift({name:"Angkat kedua lengan", canonicalKey:"popo-arms",
          group:"Studi rig Popo",duration:4,frame:armStudy});
        if (["r008","r009", "r010", "r011", "r012", "r013", "r014", "r015", "r016"].includes(profile.revision)) {
          options.unshift({name:"Buka telapak · Monolog", canonicalKey:"popo-palms",
            group:"Studi rig Popo", duration:4, frame:t=>palmStudy(t,profile.revision)});
        }
      }
    }
    return options;
  }
  const single = family === "naoki_human";
  const directions = [[0, 0], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [0, 0]];
  const gaze = {
    name: "Tatapan · 8 arah",
    duration: 9,
    frame: t => {
      const i = Math.min(8, Math.floor(t * 9)), w = T.MathUtils.smootherstep(t * 9 - i, 0.1, 0.44);
      return { gaze: directions[i].map((v, k) => T.MathUtils.lerp(v, directions[i + 1][k], w)) };
    },
  };
  const studyItems = single ? [expressionStudy(actor.clips, true), gaze]
    : family === "mixamo_multi" ? [expressionStudy(actor.clips)] : [];
  return buildNaokiCatalogOptions(actor, quickPresetsFor(profile), single ? danceExpression : null, studyItems);
}

function mergeHaloLibraries(profile) {
  const existing = new Set((profile.libraries ?? []).map(l => l.id));
  const extra = HALO_EXTRA_LIBRARIES.filter(l => !existing.has(l.id));
  return extra.length ? { ...profile, libraries: [...(profile.libraries ?? []), ...extra] } : profile;
}

function buildHaloFullClipIndex(profile, manifest, popoR003Clips, meshyAllClips) {
  const clips = [];
  const seen = new Set();
  for (const entry of manifest?.haloClips ?? []) {
    seen.add(entry.action);
    clips.push({
      id: entry.action, libraryId: "halo_showcase_anims", sourceName: entry.action, name: entry.action,
      layer: "body", mask: "all", rootMode: "in_place", status: "approved",
    });
  }
  clips.push({
    id: "DANCE_192", libraryId: "halo_dance_192", sourceName: "AN_Popo_Expressive_Baked",
    name: "AN_Popo_Expressive_Baked", layer: "body", mask: "all", rootMode: "in_place", status: "approved",
  });
  // Use halo_meshy_all_anims (with A-pose -> I-pose arm rest alignment) for all 688 Meshy/Mixamo clips
  for (const c of meshyAllClips ?? []) {
    if (!seen.has(c.name)) {
      seen.add(c.name);
      clips.push({
        id: c.name, libraryId: "halo_meshy_all_anims", sourceName: c.name, name: c.name,
        layer: "body", mask: "all", rootMode: "in_place", status: "unreviewed",
      });
    }
  }
  for (const c of popoR003Clips ?? []) {
    const nm = c.sourceName || c.name;
    if (c.libraryId === "halo_retargeted_anims" && !seen.has(nm)) {
      seen.add(nm);
      clips.push(c);
    }
  }
  return { contractVersion: "1.0", characterId: profile.characterId, revision: profile.revision, clips };
}

function verifyActor(actor, items) {
  const [base, test] = [actor.create(), actor.create()];
  function snapshot(obj) {
    const state = [];
    obj.scene.traverse(o => {
      state.push(...o.matrixWorld.elements, o.visible, ...(o.morphTargetInfluences ?? []));
    });
    if (state.some(v => typeof v === "number" && !Number.isFinite(v))) throw new Error("Pose tidak valid");
    return JSON.stringify(state);
  }
  const neutral = snapshot(base);
  for (const action of items) {
    test.sample(action.frame(0.5));
    const target = snapshot(test);
    if (target === neutral) throw new Error("Pose statis " + action.name);
    test.sample(action.frame(0.9));
    test.sample(action.frame(0.5));
    if (snapshot(test) !== target) throw new Error("Seek berubah " + action.name);
    test.reset();
    if (snapshot(test) !== neutral || snapshot(base) !== neutral) throw new Error("Reset atau isolasi gagal");
  }
}

async function ensureCharacter(id) {
  if (charCache.has(id)) return charCache.get(id);
  const params = new URLSearchParams(location.search);
  const requested = params.get("revision");
  const naokiRev = ["r003", "r004", "r005"].includes(requested) ? requested : "r005";
  const popoParam = params.get("popo");
  const popoSlot = id === "popo-r005" || id === "popo-r006" || id === "popo-r007" || id === "popo-r008" || id === "popo-r009" || id === "popo-r010" || id === "popo-r011" || id === "popo-r012" || id === "popo-r013" || id === "popo-r014" || id === "popo-r015" || id === "popo-r016";
  const catRev = popoSlot ? id.slice(5) : id === "popo" && ["r001", "r002", "r003", "r004", "r005", "r006", "r007", "r008", "r009", "r010", "r011", "r012", "r013", "r014", "r015", "r016"].includes(popoParam) ? popoParam : (HALO_REVISIONS[id] || "r001");
  const path = id === "naoki"
    ? `production/candidates/naoki/${naokiRev}/profile`
    : `production/candidates/${popoSlot ? "popo" : id}/${catRev}/profile`;
  const rawProfile = await (await fetch("/" + path + ".json", { cache: "no-cache" })).json();
  const isHalo = rawProfile.family === "halo_cat";
  const p = isHalo ? mergeHaloLibraries(rawProfile) : rawProfile;
  const manifest = isHalo ? await getManifest() : null;
  let clipIndex = null;
  if (p.family === "naoki_human") {
    clipIndex = await (await fetch("/" + p.clipIndex, { cache: "no-store" })).json();
  } else if (isHalo) {
    const [retargeted, meshyAll] = await Promise.all([getRetargetedClips(), getMeshyAllClips()]);
    clipIndex = buildHaloFullClipIndex(p, manifest, retargeted, meshyAll);
  }
  const actor = await loadActor(loader, p, {
    draft: true, clipIndex, includeUnreviewed: true, dances: id === "naoki", haloClips: false, previewUrl: p.asset.glb,
  });
  const items = buildOptionsFor(actor, p, manifest);
  verifyActor(actor, items);
  const byKey = new Map();
  for (const it of items) {
    if (it.canonicalKey && !byKey.has(it.canonicalKey)) byKey.set(it.canonicalKey, it);
  }
  const entry = { id, actor, items, byKey, p };
  charCache.set(id, entry);
  return entry;
}

function slotX(index, count) {
  const spacing = count <= 2 ? 2.0 : count === 3 ? 1.85 : 1.72;
  return (index - (count - 1) / 2) * spacing;
}

function buildMasterActionList() {
  const animSlots = activeSlots.filter(s => s.mode === "anim");
  const refSlots = animSlots.length ? animSlots : activeSlots;
  const seen = new Set();
  const merged = [];
  for (const s of refSlots) {
    for (const it of s.entry.items) {
      if (seen.has(it.canonicalKey)) continue;
      seen.add(it.canonicalKey);
      const supportedCount = refSlots.filter(other => other.entry.byKey.has(it.canonicalKey)).length;
      merged.push({
        ...it,
        sharedAll: supportedCount === refSlots.length,
        supportedCount,
        totalAnimSlots: refSlots.length,
      });
    }
  }
  return merged;
}

function currentAction() {
  const idx = Number(menu.value);
  return visibleActions[idx] || visibleActions[0] || masterActions[0] || null;
}

function renderActionMenu(preserveKey = true) {
  const q = (searchInput.value || "").trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const onlyShared = Boolean(onlySharedInput.checked);
  const prevKey = preserveKey ? (selectedCanonicalKey || currentAction()?.canonicalKey) : null;

  visibleActions = masterActions.filter(a => {
    if (onlyShared && !a.sharedAll) return false;
    if (!tokens.length) return true;
    const hay = `${a.name} ${a.group || ""} ${a.id || ""} ${a.rawName || ""} ${a.canonicalKey || ""}`.toLowerCase();
    return tokens.every(tok => hay.includes(tok));
  });

  menu.replaceChildren();
  const groupsMap = new Map();
  visibleActions.forEach((a, i) => {
    const g = a.group || "Lainnya";
    if (!groupsMap.has(g)) groupsMap.set(g, []);
    groupsMap.get(g).push([a, i]);
  });
  for (const [label, list] of groupsMap.entries()) {
    const og = document.createElement("optgroup");
    og.label = `${label} (${list.length})`;
    for (const [a, i] of list) {
      const suffix = (a.totalAnimSlots > 1 && !a.sharedAll) ? ` · [${a.supportedCount}/${a.totalAnimSlots}]` : "";
      og.append(new Option(a.name + suffix, String(i)));
    }
    menu.append(og);
  }

  matchCountEl.textContent = `${visibleActions.length} / ${masterActions.length} gerakan`;
  if (!visibleActions.length) {
    menu.append(new Option("(Tidak ada animasi yang cocok)", "-1"));
    menu.value = "-1";
    return;
  }
  const keepIdx = prevKey ? visibleActions.findIndex(a => a.canonicalKey === prevKey) : -1;
  menu.value = String(keepIdx >= 0 ? keepIdx : 0);
  selectedCanonicalKey = visibleActions[Number(menu.value)]?.canonicalKey ?? null;
}

function renderCompareBar() {
  compareBar.replaceChildren();
  slotConfigs.forEach((cfg, idx) => {
    const chip = document.createElement("div");
    chip.className = "slot-chip";
    const tag = document.createElement("span");
    tag.textContent = slotConfigs.length === 2 ? (idx === 0 ? "Kiri" : "Kanan") : `Slot ${idx + 1}`;
    const sel = document.createElement("select");
    sel.setAttribute("aria-label", `Karakter slot ${idx + 1}`);
    if (idx === 0) {
      const refChar = slotConfigs[1]?.charId || cfg.charId;
      sel.append(new Option(`Pose Acuan (${CHAR_LABEL[refChar] || refChar})`, "__rest__"));
    }
    for (const c of ALL_CHARACTERS) sel.append(new Option(c.label, c.id));
    sel.value = cfg.mode === "rest" ? "__rest__" : cfg.charId;
    sel.onchange = () => {
      if (sel.value === "__rest__") {
        slotConfigs[idx] = { charId: slotConfigs[1]?.charId || cfg.charId, mode: "rest" };
      } else {
        slotConfigs[idx] = { charId: sel.value, mode: "anim" };
      }
      applySlots();
    };
    chip.append(tag, sel);
    if (slotConfigs.length > 2) {
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "rm";
      rm.title = "Hapus slot";
      rm.textContent = "×";
      rm.onclick = () => {
        slotConfigs.splice(idx, 1);
        applySlots();
      };
      chip.append(rm);
    }
    compareBar.append(chip);
  });

  if (slotConfigs.length < MAX_SLOTS) {
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn-ghost";
    addBtn.id = "addSlot";
    addBtn.textContent = `+ Tambah Slot (${slotConfigs.length}/${MAX_SLOTS})`;
    addBtn.onclick = () => {
      const used = new Set(slotConfigs.map(s => s.charId));
      const next = ALL_CHARACTERS.find(c => !used.has(c.id))?.id || "popo";
      if (slotConfigs[0]?.mode === "rest") slotConfigs[0] = { charId: slotConfigs[0].charId, mode: "anim" };
      slotConfigs.push({ charId: next, mode: "anim" });
      applySlots();
    };
    compareBar.append(addBtn);
  }

  const vsBtn = document.createElement("button");
  vsBtn.type = "button";
  vsBtn.className = "btn-ghost";
  vsBtn.id = "presetNaokiPopo";
  vsBtn.textContent = "Naoki vs Popo";
  vsBtn.onclick = () => {
    slotConfigs = [{ charId: "naoki", mode: "anim" }, { charId: "popo", mode: "anim" }];
    onlySharedInput.checked = true;
    applySlots();
  };
  compareBar.append(vsBtn);
  const spriteBtn = document.createElement("button");
  spriteBtn.type = "button";
  spriteBtn.textContent = "Popo r005 vs r006";
  spriteBtn.onclick = () => {
    slotConfigs = ["popo-r005","popo-r006"].map(charId => ({charId,mode:"anim"}));
    onlySharedInput.checked = true;
    searchInput.value = "";
    selectedCanonicalKey = "sprite-study";
    applySlots();
  };
  const armBtn = document.createElement("button");
  armBtn.textContent = "Popo r012 vs r016";
  armBtn.onclick = () => {
    slotConfigs = ["popo-r012","popo-r016"].map(charId => ({charId,mode:"anim"}));
    onlySharedInput.checked = true;
    searchInput.value = "";
    selectedCanonicalKey = "popo-palms";
    applySlots();
  };
  compareBar.append(spriteBtn,armBtn);
}

function clearStageSlots() {
  for (const s of activeSlots) {
    scene.remove(s.group);
    scene.remove(s.shadow);
  }
  activeSlots = [];
}

function draw(phase) {
  if (!activeSlots.length) return;
  const action = currentAction();
  const t = typeof phase === "number" ? phase : Number(time.value) / 1000;
  const labelSpans = labelsEl.children;

  activeSlots.forEach((slot, i) => {
    if (slot.mode === "rest" || !action) {
      slot.instance.reset();
      slot.group.position.x = slot.baseX;
      if (labelSpans[i]) {
        const ver = slot.entry.p.source?.version ? `${slot.entry.p.source.version} · ` : "";
        labelSpans[i].textContent = `${ver}${CHAR_LABEL[slot.charId] || slot.charId} · Pose acuan`;
      }
      return;
    }
    const matched = slot.entry.byKey.get(action.canonicalKey);
    if (!matched) {
      slot.instance.reset();
      slot.group.position.x = slot.baseX;
      if (labelSpans[i]) {
        labelSpans[i].textContent = `${CHAR_LABEL[slot.charId] || slot.charId} · (tidak tersedia)`;
      }
      return;
    }
    const poseFrame = matched.frame(t);
    slot.instance.sample(poseFrame);
    if (poseFrame.hipsOffset) {
      slot.group.position.x = slot.slotCenterX;
    } else if (slot.entry.p.family === "halo_cat") {
      const hips = slot.instance.joints.get("Hips")[0].getWorldPosition(new T.Vector3());
      slot.group.position.x += slot.slotCenterX - hips.x;
    }
    if (labelSpans[i]) {
      const beatText = matched.beats ? beats.filter(([start]) => start <= t * matched.duration).at(-1)[1] : matched.name;
      labelSpans[i].textContent = `${CHAR_LABEL[slot.charId] || slot.charId} · ${beatText}`;
    }
  });

  $("output").textContent = action ? (t * action.duration).toFixed(2) + " dtk" : "0.00 dtk";
  renderer.render(scene, camera);
}

function resize() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  renderer.setSize(width, height, false);
  const n = Math.max(2, activeSlots.length || slotConfigs.length);
  const halfWNeeded = n <= 2 ? 2.0 : (n * 1.72) / 2 + 0.35;
  const aspect = width / height;
  const y = Math.max(0.95, halfWNeeded / aspect);
  camera.top = y;
  camera.bottom = -y;
  camera.left = -y * aspect;
  camera.right = y * aspect;
  camera.updateProjectionMatrix();
  draw();
}

let playbackFrame;
function stop() {
  cancelAnimationFrame(playbackFrame);
  playing = false;
  $("#play").textContent = "Putar";
}

function tick(now) {
  if (!playing) return;
  const action = currentAction();
  if (!action || !action.duration) return stop();
  const phase = Math.max(0,now-previous) / (action.duration*1000) % 1;
  time.value = phase*1000;
  draw(phase);
  playbackFrame = requestAnimationFrame(tick);
}

async function applySlots({ initialHash = false } = {}) {
  const run = ++generation;
  stop();
  renderCompareBar();
  const uniqueIds = [...new Set(slotConfigs.map(s => s.charId))];
  const primaryId = slotConfigs.find(s => s.mode === "anim")?.charId || slotConfigs[0].charId;
  document.querySelectorAll("nav [data-id]").forEach(b => {
    const isSingle = slotConfigs.length === 2 && slotConfigs[0].mode === "rest" && slotConfigs[1].charId === b.dataset.id;
    const isMulti = !(slotConfigs.length === 2 && slotConfigs[0].mode === "rest") && uniqueIds.includes(b.dataset.id);
    b.setAttribute("aria-pressed", String(isSingle || isMulti));
  });
  status.textContent = `Memeriksa ${uniqueIds.map(id => CHAR_LABEL[id] || id).join(", ")}…`;

  try {
    const entries = await Promise.all(uniqueIds.map(ensureCharacter));
    if (run !== generation) return;
    const byId = new Map(entries.map(e => [e.id, e]));

    clearStageSlots();
    const count = slotConfigs.length;
    labelsEl.style.gridTemplateColumns = `repeat(${count}, 1fr)`;
    labelsEl.replaceChildren(...slotConfigs.map(() => document.createElement("span")));

    activeSlots = slotConfigs.map((cfg, i) => {
      const entry = byId.get(cfg.charId);
      const inst = entry.actor.create();
      const group = new T.Group();
      inst.reset();
      group.add(inst.scene);
      const h = entry.p.asset.restHeight;
      // Preserve true relative cast heights across all Halo cats (Bambang tallest ~3.77m, Ido/Pobo/Pobi smallest ~2.33m)
      const HALO_REF_HEIGHT = 3.85;
      const stageScale = entry.p.family === "halo_cat"
        ? (1.68 / HALO_REF_HEIGHT)
        : (1.68 * (3.05 / HALO_REF_HEIGHT)) / h;
      group.scale.setScalar(stageScale);
      const box = new T.Box3();
      group.position.set(0, 0, 0);
      group.updateMatrixWorld(true);
      inst.scene.traverseVisible(o => { if (o.isMesh) box.expandByObject(o, true); });
      const cx = slotX(i, count);
      const baseX = cx - (box.min.x + box.max.x) / 2;
      group.position.set(baseX, -0.825 - box.min.y, 0);
      scene.add(group);

      const sh = new T.Mesh(shadowGeo, shadowMat);
      const shRx = Math.max(0.24, Math.min(0.58, (box.max.x - box.min.x) * 0.36));
      sh.scale.set(shRx, 0.045, 1);
      sh.position.set(cx, -0.825, -2);
      scene.add(sh);

      return { charId: cfg.charId, mode: cfg.mode, entry, instance: inst, group, shadow: sh, baseX, slotCenterX: cx };
    });

    masterActions = buildMasterActionList();
    renderActionMenu(!initialHash);
    time.value = primaryId === "popo-r006" && uniqueIds.includes("popo-r007") ? 0 : 500;

    if (initialHash && primaryId === "naoki") {
      const wanted = new Map([
        ["#mata", "naoki:Tatapan · 8 arah"],
        ["#gangnam", "AN_Mixamo_GangnamStyle"],
        ["#macarena", "AN_Mixamo_MacarenaDance"],
        ["#ekspresi", "naoki:Naoki · 9 tahap ekspresi"],
      ]);
      const wantKey = wanted.get(location.hash);
      const index = wantKey ? visibleActions.findIndex(a => a.canonicalKey === wantKey) : -1;
      if (index >= 0 || byId.get("naoki")?.p.eyeMounts) {
        menu.value = String(Math.max(0, index));
        selectedCanonicalKey = visibleActions[Number(menu.value)]?.canonicalKey ?? null;
        time.value = 0;
      }
    }

    resize();
    const sharedTotal = masterActions.filter(a => a.sharedAll).length;
    const animCount = activeSlots.filter(s => s.mode === "anim").length;
    status.textContent = animCount > 1
      ? `${masterActions.length} gerakan siap (${sharedTotal} animasi bersama pada ${animCount} karakter). Seek dan reset terverifikasi.`
      : `${masterActions.length} gerakan diuji pada dua salinan. Posisi tetap konsisten saat waktu digeser dan diulang.`;
  } catch (e) {
    status.textContent = "Gagal memuat · " + e.message;
    console.error(e);
  }
}

document.querySelectorAll("nav [data-id]").forEach(b => {
  b.onclick = () => {
    const id = b.dataset.id;
    slotConfigs = [{ charId: id, mode: "rest" }, { charId: id, mode: "anim" }];
    onlySharedInput.checked = false;
    applySlots();
  };
});

searchInput.oninput = () => {
  stop();
  renderActionMenu(true);
  draw();
};
onlySharedInput.onchange = () => {
  stop();
  renderActionMenu(true);
  draw();
};
menu.onchange = () => {
  stop();
  selectedCanonicalKey = currentAction()?.canonicalKey ?? null;
  time.value = 500;
  draw();
};
time.oninput = () => { stop(); draw(); };
$("#reset").onclick = () => { stop(); time.value = 0; draw(); };
$("#play").onclick = () => {
  if (!activeSlots.length) return;
  if (playing) return stop();
  const action = currentAction();
  if (!action || !action.duration) return;
  playing = true;
  previous = performance.now() - Number(time.value) * action.duration;
  $("#play").textContent = "Jeda";
  playbackFrame = requestAnimationFrame(tick);
};
new ResizeObserver(resize).observe(canvas);

const initParams = new URLSearchParams(location.search);
const compareParam = initParams.get("compare");
if (compareParam) {
  const ids = compareParam.split(",").map(s => s.trim().toLowerCase()).filter(id => CHAR_LABEL[id]).slice(0, MAX_SLOTS);
  if (ids.length >= 2) {
    slotConfigs = ids.map(charId => ({ charId, mode: "anim" }));
    onlySharedInput.checked = true;
  }
} else {
  const initChar = initParams.get("char") || (["r003", "r004", "r005", "r006", "r007", "r008", "r009", "r010", "r011", "r012", "r013", "r014", "r015", "r016"].includes(initParams.get("popo")) ? "popo" : "naoki");
  const cid = CHAR_LABEL[initChar] ? initChar : "naoki";
  slotConfigs = [{ charId: cid, mode: "rest" }, { charId: cid, mode: "anim" }];
}
applySlots({ initialHash: !compareParam });
