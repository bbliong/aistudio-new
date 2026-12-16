import { normalizeRigPose, sampleRigPose } from "../engine/rig_pose.js";
import { ANCHORS } from "./rig-controls.js";
import { CHARACTERS, FLOOR, FPS, HEIGHT, WIDTH } from "./rig-library.js";

export const MAX_FRAME = 900;
export const EXPRESSIONS = ["torso_smile", "torso_blink", "torso_laugh", "torso_surprised", "torso_worried"];
const PIN_SOURCES = ["bodyTurn", "spine", "chest", "head", "tail", "shoulderNear", "shoulderFar",
  "elbowNear", "elbowFar", "wristNear", "wristFar", "handNear", "handFar",
  "kneeNear", "kneeFar", "ankleNear", "ankleFar", "footNear", "footFar"];

export function createRigDocument() {
  return { offsets: {}, pins: [], duration: 120, frame: 0, keys: [], saved: [] };
}

export function sampleAtFrame(keys, frame) {
  const current = keys.findLast((entry) => entry.frame <= frame) || keys[0];
  return {
    frame,
    expression: current?.expression ?? "torso_smile",
    pose: sampleRigPose(keys.map((entry) => ({ t: entry.frame, pose: entry.pose })), frame),
  };
}

export function setKey(document, key) {
  const index = document.keys.findIndex((entry) => entry.frame === key.frame);
  if (index >= 0) document.keys[index] = key;
  else document.keys.push(key);
  document.keys.sort((a, b) => a.frame - b.frame);
}

export function readRigProject(raw) {
  if (raw?.type !== "puppet-studio-rig" || raw.version !== 1 || !raw.rigs
    || !CHARACTERS.some(({ id }) => id === raw.character)) {
    throw new Error("Pilih berkas proyek rig Puppet Studio yang valid.");
  }

  const rigs = {};
  for (const { id } of CHARACTERS) {
    const source = raw.rigs[id];
    if (!source || typeof source !== "object") continue;
    const doc = createRigDocument();
    doc.duration = Number.isInteger(source.duration) ? Math.min(MAX_FRAME, Math.max(1, source.duration)) : doc.duration;
    doc.frame = Number.isInteger(source.frame) ? Math.min(doc.duration, Math.max(0, source.frame)) : 0;

    for (const [, x, z, xRange, zRange] of Object.values(ANCHORS)) {
      for (const [key, range] of [[x, xRange], [z, zRange]]) {
        if (key && Number.isFinite(source.offsets?.[key])) {
          doc.offsets[key] = Math.max(range[0], Math.min(range[1], source.offsets[key]));
        }
      }
    }
    for (const pin of Array.isArray(source.pins) ? source.pins.slice(0, 30) : []) {
      if (!PIN_SOURCES.includes(pin?.source) || !/^pin-\d+$/.test(pin.id) ||
        !Number.isFinite(pin.x) || !Number.isFinite(pin.z) || doc.pins.some(({ id }) => id === pin.id)) continue;
      doc.pins.push({ id: pin.id, source: pin.source, x: pin.x, z: pin.z, label: String(pin.label ?? "Titik tambahan").slice(0, 60) });
    }
    for (const key of Array.isArray(source.keys) ? source.keys.slice(0, MAX_FRAME + 1) : []) {
      if (!Number.isInteger(key?.frame) || key.frame < 0 || key.frame > doc.duration) continue;
      setKey(doc, sanitizeKey(key));
    }
    for (const saved of Array.isArray(source.saved) ? source.saved.slice(0, 50) : []) {
      if (typeof saved?.name !== "string" || !saved.name.trim()) continue;
      const name = saved.name.trim().slice(0, 60);
      if (!doc.saved.some((item) => item.name === name)) doc.saved.push({ ...sanitizeKey(saved), name });
    }
    rigs[id] = doc;
  }
  return { type: raw.type, version: 1, character: raw.character, rigs };
}

export function readManualRigScene(scene) {
  const actor = scene?.actors?.[0];
  const character = CHARACTERS.find(({ path }) => path === actor?.character);
  const track = actor?.choreography;
  if (scene?.mode !== "multi_rig" || scene.actors.length !== 1 || !character ||
    track?.preset !== "manual" || !Array.isArray(track.rigKeyframes) ||
    !Number.isInteger(scene.frameCount) || !(scene.fps > 0)) {
    throw new Error("Pilih adegan Puppet Studio dengan satu karakter dan timeline rig manual.");
  }
  const expressions = Array.isArray(actor.expressions) ? actor.expressions : [];
  const timeScale = FPS / scene.fps;
  const duration = Math.round((scene.frameCount - 1) * timeScale);
  const keys = track.rigKeyframes.filter(({ t }) => Number.isFinite(t)).map(({ t, pose }) => ({
    frame: Math.round(t * FPS),
    pose: normalizeRigPose(pose, track.rigPose),
    expression: expressions.findLast(([frame]) => (frame - 1) / scene.fps <= t)?.[1],
  }));
  return readRigProject({
    type: "puppet-studio-rig", version: 1, character: character.id,
    rigs: { [character.id]: { duration, keys, offsets: actor.proportionOverrides } },
  });
}

function sanitizeKey(key) {
  return {
    frame: key.frame,
    pose: normalizeRigPose(key.pose),
    expression: EXPRESSIONS.includes(key.expression) ? key.expression : "torso_smile",
  };
}

export function exportRigScene(character, document, scale) {
  const keys = document.keys.length ? document.keys : [sampleAtFrame([], 0)];
  const first = keys[0];
  const background = "shared/backgrounds/living_room.jpg";
  return {
    id: `rig_${character.id}`,
    title: `Pose & Gerakan · ${character.name}`,
    mode: "multi_rig",
    character: character.path,
    background,
    width: WIDTH,
    height: HEIGHT,
    fps: FPS,
    frameCount: document.duration + 1,
    qaFrames: [...new Set([1, ...keys.map((key) => key.frame + 1), document.duration + 1])],
    rendering: { meshSkinning: true },
    compositing: { celMultiplyShadow: true, bodyShadowAlpha: 0.26, footShadowAlpha: 0.18, topLightAlpha: 0.10, floorBounceAlpha: 0.06 },
    cuts: [{ id: "utama", label: "Utama", start: 0, end: (document.duration + 1) / FPS, background, camera: { zoom: 1 } }],
    actors: [{
      id: character.id,
      character: character.path,
      depth: "front",
      proportionOverrides: { ...document.offsets },
      path: { mode: "static", view: "right", x: WIDTH / 2, y: FLOOR, scale },
      choreography: { preset: "manual", rigKeyframes: keys.map(({ frame, pose }) => ({ t: frame / FPS, pose })) },
      expressions: [[1, first.expression], ...keys.filter((key) => key.frame > 0).map((key) => [key.frame + 1, key.expression])],
    }],
  };
}
