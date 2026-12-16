import { loadCharacterPack } from "../engine/assets.js";
import { mergeProportionOverrides } from "../engine/multi_rig.js";
import { REST_RIG_POSE } from "../engine/rig_pose.js";
import { ANCHORS, dragRigPose, inverseRigPoint, moveRestAnchor } from "./rig-controls.js";
import { CHARACTERS, FPS, MOTIONS, POSES, presetForCharacter } from "./rig-library.js";
import { createRigPreview } from "./rig-preview.js";
import { createRigDocument, exportRigScene, MAX_FRAME, readManualRigScene, readRigProject, sampleAtFrame, setKey } from "./rig-project.js";

const byId = (id) => document.getElementById(id);
const stage = byId("stage");
const markers = byId("keys");
const preview = createRigPreview(byId("preview"), byId("handles"));
const picker = byId("character");
const storageKey = "puppet-studio-rig-v1";
const packs = new Map();

let project = { type: "puppet-studio-rig", version: 1, character: CHARACTERS[0].id, rigs: {} };
let pack = null;
let character = null;
let doc = null;
let scale = 1.25;
let mode = "pose";
let selected = null;
let drawing = null;
let current = null;
let dragging = null;
let movingMarker = null;
let placingPin = false;
let activePreset = null;
let playback = 0;
let loadCount = 0;

function status(message) {
  byId("status").textContent = message;
}

function store() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(project));
  } catch {
    status("Penyimpanan browser penuh atau tidak tersedia. Ekspor proyek untuk menyimpan perubahan.");
  }
}

const config = () => mergeProportionOverrides(pack.config, doc.offsets);

function draw() {
  if (!pack) return;
  current = sampleAtFrame(doc.keys, doc.frame);
  drawing = preview.draw({
    pack, charConfig: config(), pose: mode === "rig" ? REST_RIG_POSE : current.pose,
    expression: current.expression, pins: doc.pins, scale, mode,
    showPoints: byId("show-points").checked, selected, time: doc.frame / FPS,
  });
  byId("frame").value = doc.frame;
  byId("frame-readout").textContent = `F${doc.frame} · ${(doc.frame / FPS).toFixed(2)} s`;
  const hasKey = doc.keys.some((key) => key.frame === doc.frame);
  byId("delete-key").disabled = mode !== "pose" || !hasKey;
  byId("add-key").disabled = mode !== "pose";
  byId("expression").disabled = mode !== "pose";
  byId("expression").value = current.expression;
  for (const marker of markers.children) {
    marker.setAttribute("aria-current", String(Number(marker.dataset.frame) === doc.frame));
  }
}

function numericField(label, value, update, step = 1) {
  const field = document.createElement("label");
  field.className = "field";
  field.textContent = label;
  const input = document.createElement("input");
  input.type = "number";
  input.step = step;
  input.value = Number(value.toFixed(3));
  input.addEventListener("change", () => {
    if (Number.isFinite(input.valueAsNumber)) update(input.valueAsNumber);
    else input.value = Number(value.toFixed(3));
  });
  field.append(input);
  return field;
}

function updateInspector() {
  if (!drawing) return;
  const fields = byId("point-fields");
  fields.replaceChildren();
  const point = selected && drawing.points[selected];
  byId("reset-rig").hidden = mode !== "rig";
  byId("pin-actions").hidden = mode !== "pose";
  byId("delete-pin").hidden = !selected?.startsWith("pin-");
  byId("add-pin").disabled = !point?.controls.length || selected.startsWith("pin-") || doc.pins.length >= 30;
  byId("add-pin").textContent = placingPin ? "Batal tambah titik" : "Tambah titik di kanvas";
  byId("point-title").textContent = point?.label ?? (mode === "rig" ? "Posisi sendi" : "Kontrol pose");
  byId("point-help").textContent = placingPin
    ? "Klik posisi titik tambahan. Titik ini mengikuti bagian tubuh yang dipilih."
    : mode === "rig"
      ? "Tarik titik biru untuk menggeser pangkal sendi pada rig dasar."
      : "Tarik titik pada kanvas atau ubah nilainya di sini.";

  if (!point) return;
  if (mode === "rig") {
    const [, xKey, zKey, xRange, zRange] = ANCHORS[selected];
    for (const [key, label, range, value] of [
      [xKey, "Posisi X", xRange, point.rest[0]],
      [zKey, "Tinggi", zRange, point.rest[1] - drawing.R.torso_z0],
    ]) {
      if (!key) continue;
      fields.append(numericField(label, value, (next) => {
        doc.offsets[key] = Math.max(range[0], Math.min(range[1], next));
        refresh();
      }, 0.01));
    }
    return;
  }

  const channels = selected === "root"
    ? [["hip_x", "Posisi X"], ["hip_z", "Tinggi"], ["hip_deg", "Rotasi tubuh (°)"]]
    : point.controls.map(([channel, pivot]) => [channel, `Rotasi · ${drawing.points[pivot].label} (°)`]);
  for (const [channel, label] of channels) {
    fields.append(numericField(label, current.pose[channel], (value) => {
      stop();
      writeKey({ ...current, pose: { ...current.pose, [channel]: value } });
      refresh();
    }, channel === "hip_x" || channel === "hip_z" ? 0.01 : 1));
  }
}

function renderMarkers() {
  markers.replaceChildren();
  for (const { frame } of doc.keys) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = frame;
    button.title = "Tarik untuk memindah keyframe";
    button.setAttribute("aria-label", `Keyframe ${frame}`);
    button.dataset.frame = frame;
    button.style.left = `${frame / doc.duration * 100}%`;
    markers.append(button);
  }
}

function libraryButton(label, key, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset.preset = key;
  button.setAttribute("aria-current", String(activePreset === key));
  button.addEventListener("click", action);
  return button;
}

function renderLibrary() {
  byId("pose-library").replaceChildren(...POSES.map((item) => libraryButton(item.name, item.id, () => {
    applyPose(presetForCharacter(item, pack?.config).keys[0], item.id);
  })));
  const motions = MOTIONS.filter((item) => item.id !== "sleep-breath" || pack?.config.sleepArtwork);
  byId("motion-library").replaceChildren(...motions.map((item) => libraryButton(item.name, item.id, () => {
    if (!pack) return;
    if (doc.frame + item.duration > MAX_FRAME) {
      status("Geser playhead ke frame lebih awal agar seluruh gerakan muat.");
      return;
    }
    stop();
    setMode("pose", false);
    activePreset = item.id;
    const start = doc.frame;
    if (!doc.keys.length && start > 0) setKey(doc, sampleAtFrame([], 0));
    const motion = presetForCharacter(item, pack.config);
    for (const key of motion.keys) setKey(doc, { ...key, frame: start + key.frame });
    doc.duration = Math.max(doc.duration, start + item.duration);
    refresh();
    status(`${item.name} ditambahkan pada frame ${start}–${start + item.duration}.`);
  })));
  const saved = byId("saved-library");
  if (!doc?.saved.length) {
    const empty = document.createElement("p");
    empty.textContent = "Belum ada preset.";
    saved.replaceChildren(empty);
  } else {
    saved.replaceChildren(...doc.saved.map((item) => libraryButton(item.name, `saved-${item.name}`, () => {
      byId("preset-name").value = item.name;
      applyPose(item, `saved-${item.name}`);
    })));
  }
}

function refresh({ persist = true } = {}) {
  byId("frame").max = doc.duration;
  byId("duration").value = doc.duration;
  renderMarkers();
  renderLibrary();
  draw();
  updateInspector();
  if (persist) store();
}

function setMode(next, redraw = true) {
  mode = next;
  placingPin = false;
  stage.dataset.adding = "false";
  if (mode === "rig" && selected && !Object.hasOwn(ANCHORS, selected)) selected = null;
  byId("mode-pose").setAttribute("aria-pressed", String(mode === "pose"));
  byId("mode-rig").setAttribute("aria-pressed", String(mode === "rig"));
  if (redraw && pack) {
    draw();
    updateInspector();
  }
}

function writeKey(key) {
  if (!doc.keys.length && key.frame > 0) setKey(doc, sampleAtFrame([], 0));
  setKey(doc, { frame: key.frame, pose: { ...key.pose }, expression: key.expression });
}

function applyPose(key, id) {
  if (!pack) return;
  stop();
  setMode("pose", false);
  activePreset = id;
  writeKey({ ...key, frame: doc.frame });
  refresh();
}

function stop() {
  cancelAnimationFrame(playback);
  playback = 0;
  byId("play").textContent = "Putar";
  byId("play").setAttribute("aria-pressed", "false");
}

async function selectCharacter(id) {
  stop();
  dragging = null;
  movingMarker = null;
  const request = ++loadCount;
  pack = null;
  drawing = null;
  selected = null;
  activePreset = null;
  setMode("pose", false);
  character = CHARACTERS.find((item) => item.id === id);
  project.character = id;
  doc = project.rigs[id] ??= createRigDocument();
  picker.value = id;
  byId("handles").replaceChildren();
  byId("preview").getContext("2d").clearRect(0, 0, byId("preview").width, byId("preview").height);
  byId("stage-message").hidden = false;
  byId("stage-message").textContent = `Memuat rig ${character.name}…`;
  byId("add-pin").disabled = true;
  byId("export-scene").disabled = true;
  byId("play").disabled = true;

  if (!packs.has(id)) {
    packs.set(id, loadCharacterPack("..", character.path).catch((error) => {
      packs.delete(id);
      throw error;
    }));
  }
  try {
    const loaded = await packs.get(id);
    if (request !== loadCount) return;
    pack = loaded;
    scale = Math.max(1.12, Math.min(1.48, (pack.config.profile?.defaultScale ?? 1) * 1.4));
    byId("stage-message").hidden = true;
    byId("play").disabled = false;
    byId("export-scene").disabled = false;
    refresh();
  } catch (error) {
    if (request !== loadCount) return;
    byId("stage-message").textContent = error.message;
  }
}

function downloadJson(value, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2) + "\n"], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

picker.replaceChildren(...CHARACTERS.map(({ id, name }) => new Option(name, id)));
picker.addEventListener("change", () => void selectCharacter(picker.value));
byId("mode-pose").addEventListener("click", () => setMode("pose"));
byId("mode-rig").addEventListener("click", () => {
  stop();
  setMode("rig");
});
byId("show-points").addEventListener("change", draw);

stage.addEventListener("pointerdown", (event) => {
  if (!drawing || !event.isPrimary || event.button !== 0) return;
  const target = preview.worldAt(event, scale, drawing.R.floor_z);
  if (placingPin) {
    const source = drawing.points[selected];
    const [x, z] = inverseRigPoint(drawing.R[source.matrix], target);
    const id = `pin-${Math.max(0, ...doc.pins.map((pin) => Number(pin.id.slice(4)))) + 1}`;
    doc.pins.push({ id, label: `Titik ${source.label} ${doc.pins.length + 1}`, source: selected, x, z });
    selected = id;
    placingPin = false;
    stage.dataset.adding = "false";
    refresh();
    return;
  }

  const id = event.target.closest("[data-point]")?.dataset.point;
  if (!id) return;
  stop();
  selected = id;
  const contact = drawing.points[id].at;
  dragging = {
    pointer: event.pointerId,
    delta: [contact[0] - target[0], contact[1] - target[1]],
    pose: current.pose,
    position: [event.clientX, event.clientY],
    moved: false,
  };
  stage.setPointerCapture(event.pointerId);
  draw();
  updateInspector();
});

stage.addEventListener("pointermove", (event) => {
  if (dragging?.pointer !== event.pointerId) return;
  if (!dragging.moved && Math.hypot(event.clientX - dragging.position[0], event.clientY - dragging.position[1]) < 2) return;
  dragging.moved = true;
  const target = preview.worldAt(event, scale, drawing.R.floor_z).map((value, i) => value + dragging.delta[i]);
  if (mode === "rig") {
    Object.assign(doc.offsets, moveRestAnchor(selected, drawing.R, target));
  } else {
    dragging.pose = dragRigPose(dragging.pose, config(), doc.pins, selected, target);
    writeKey({ ...current, pose: dragging.pose });
  }
  draw();
});

function finishDrag(event) {
  if (dragging?.pointer !== event.pointerId) return;
  const moved = dragging.moved;
  dragging = null;
  if (moved) refresh();
}
stage.addEventListener("pointerup", finishDrag);
stage.addEventListener("pointercancel", finishDrag);
stage.addEventListener("lostpointercapture", finishDrag);

byId("handles").addEventListener("click", (event) => {
  if (event.detail !== 0 || !event.target.dataset.point) return;
  selected = event.target.dataset.point;
  draw();
  updateInspector();
});

byId("add-pin").addEventListener("click", () => {
  stop();
  placingPin = !placingPin;
  if (placingPin) byId("show-points").checked = true;
  stage.dataset.adding = String(placingPin);
  draw();
  updateInspector();
});

byId("delete-pin").addEventListener("click", () => {
  doc.pins = doc.pins.filter((pin) => pin.id !== selected);
  selected = null;
  refresh();
});
byId("reset-rig").addEventListener("click", () => {
  doc.offsets = {};
  refresh();
  status("Pangkal sendi dikembalikan ke rig bawaan.");
});

byId("expression").addEventListener("change", (event) => {
  if (!pack) return;
  stop();
  const expression = event.target.value;
  const pose = expression === "torso_blink" ? current.pose : { ...current.pose, sleep_art: 0 };
  writeKey({ ...current, expression, pose });
  refresh();
});

byId("save-preset").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = byId("preset-name").value.trim();
  if (!pack || !name) return;
  const index = doc.saved.findIndex((item) => item.name === name);
  const saved = { ...current, name };
  if (index >= 0) doc.saved[index] = saved;
  else if (doc.saved.length < 50) doc.saved.push(saved);
  else {
    status("Batas 50 preset per karakter tercapai. Gunakan nama preset yang sudah ada untuk memperbaruinya.");
    return;
  }
  activePreset = `saved-${name}`;
  renderLibrary();
  status(`Pose “${name}” disimpan untuk ${character.name}.`);
  store();
});

byId("frame").addEventListener("input", (event) => {
  if (!pack) return;
  stop();
  doc.frame = event.target.valueAsNumber;
  draw();
  updateInspector();
});
byId("frame").addEventListener("change", store);

byId("duration").addEventListener("change", (event) => {
  if (!pack) return;
  const next = event.target.valueAsNumber;
  if (!Number.isFinite(next)) {
    event.target.value = doc.duration;
    return;
  }
  stop();
  const last = doc.keys.at(-1)?.frame ?? 0;
  doc.duration = Math.max(1, last, Math.min(MAX_FRAME, Math.round(next)));
  doc.frame = Math.min(doc.frame, doc.duration);
  refresh();
  if (next < last) status(`Keyframe terakhir masih berada di frame ${last}.`);
});

byId("add-key").addEventListener("click", () => {
  if (!pack) return;
  stop();
  writeKey(current);
  refresh();
});
byId("delete-key").addEventListener("click", () => {
  if (!pack) return;
  stop();
  doc.keys = doc.keys.filter((key) => key.frame !== doc.frame);
  refresh();
});

markers.addEventListener("pointerdown", (event) => {
  const marker = event.target.closest("[data-frame]");
  if (!pack || !marker || event.button !== 0) return;
  stop();
  markers.setPointerCapture(event.pointerId);
  const start = Number(marker.dataset.frame);
  movingMarker = { marker, pointer: event.pointerId, start, x: event.clientX, end: start };
  doc.frame = start;
  draw();
  updateInspector();
});
markers.addEventListener("pointermove", (event) => {
  if (movingMarker?.pointer !== event.pointerId) return;
  const delta = (event.clientX - movingMarker.x) / markers.clientWidth * doc.duration;
  const frame = Math.max(0, Math.min(doc.duration, Math.round(movingMarker.start + delta)));
  movingMarker.end = frame;
  movingMarker.marker.style.left = `${frame / doc.duration * 100}%`;
  movingMarker.marker.textContent = frame;
});
function finishMarker(event) {
  if (movingMarker?.pointer !== event.pointerId) return;
  const { start, end } = movingMarker;
  movingMarker = null;
  if (event.type === "pointerup" && end !== start) {
    if (doc.keys.some(({ frame }) => frame === end)) {
      status(`Frame ${end} sudah berisi keyframe.`);
    } else {
      const key = doc.keys.find(({ frame }) => frame === start);
      doc.keys = doc.keys.filter(({ frame }) => frame !== start);
      setKey(doc, { ...key, frame: end });
      doc.frame = end;
    }
  }
  refresh();
}
markers.addEventListener("pointerup", finishMarker);
markers.addEventListener("pointercancel", finishMarker);
markers.addEventListener("lostpointercapture", finishMarker);
markers.addEventListener("click", (event) => {
  if (!pack || event.detail !== 0 || !event.target.dataset.frame) return;
  stop();
  doc.frame = Number(event.target.dataset.frame);
  draw();
  updateInspector();
  store();
});

byId("play").addEventListener("click", () => {
  if (!pack) return;
  if (playback) {
    stop();
    updateInspector();
    store();
    return;
  }
  setMode("pose");
  const start = performance.now() - (doc.frame === doc.duration ? 0 : doc.frame / FPS * 1000);
  byId("play").textContent = "Jeda";
  byId("play").setAttribute("aria-pressed", "true");
  function tick(now) {
    const next = Math.floor((now - start) / 1000 * FPS) % (doc.duration + 1);
    if (doc.frame !== next) {
      doc.frame = next;
      draw();
    }
    playback = requestAnimationFrame(tick);
  }
  playback = requestAnimationFrame(tick);
});

byId("import").addEventListener("click", () => byId("project-file").click());
byId("project-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    project = data?.mode === "multi_rig" ? readManualRigScene(data) : readRigProject(data);
    await selectCharacter(project.character);
    status("Proyek rig dimuat.");
  } catch (error) {
    status(error.message);
  } finally {
    event.target.value = "";
  }
});
byId("export-project").addEventListener("click", () => {
  downloadJson(project, "proyek-rig.puppet.json");
});
byId("export-scene").addEventListener("click", () => {
  if (!pack) return;
  downloadJson(exportRigScene(character, doc, scale), `rig_${character.id}.json`);
});

try {
  const existing = localStorage.getItem(storageKey);
  if (existing) project = readRigProject(JSON.parse(existing));
} catch {
  status("Proyek lokal tidak bisa dibaca. Kamu bisa membuka cadangan dengan Impor proyek.");
}
void selectCharacter(project.character);
