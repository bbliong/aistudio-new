// Run from the repository root with the directory containing rest2.glb and rest4.glb.
import { Vector3 } from "three";
import { read, skeleton, writer } from "./glb.mjs";
import { library } from "./library.mjs";
import { mapper, sampleFaceExtras } from "./pose.mjs";
import { repairWeights } from "./weights.mjs";
import { MESHY_CATS_ENABLED } from "../../engine/showcase_catalog.js";
import { mkdirSync } from "node:fs";

// Sample the lower envelope of each limb in bind space. Only the vertical
// component of skinning is needed to place a pose on the ground.
function ground({ doc, array }, rig) {
  const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
  const a = doc.meshes[mesh.mesh].primitives[0].attributes;
  const p = array(a.POSITION),
    w = array(a.WEIGHTS_0),
    j = array(a.JOINTS_0);
  const joints = doc.skins[mesh.skin].joints.map((i) => rig.bones[doc.nodes[i].name]);
  const grid = new Map();
  for (let i = 0; i < p.length / 3; i++) {
    const key = [0, 1, 2].map((k) => Math.floor(p[3 * i + k] / (k === 1 ? 0.14 : 0.055))).join(",");
    if (!grid.has(key) || p[3 * i + 1] < p[3 * grid.get(key) + 1]) grid.set(key, i);
  }
  const samples = [];
  for (const i of grid.values()) {
    const parts = [];
    for (let h = 4 * i; h < 4 * i + 4; h++) {
      if (!w[h]) continue;
      const b = joints[j[h]];
      const v = new Vector3()
        .fromArray(p, 3 * i)
        .sub(b.origin)
        .applyQuaternion(b.rest.clone().invert());
      parts.push({ b, v, w: w[h] });
    }
    samples.push(parts);
  }
  return () => {
    for (const b of joints) {
      const { x, y, z, w } = b.wq;
      b.vertical ??= new Vector3();
      b.vertical.set(2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w));
    }
    let min = Infinity;
    for (const parts of samples) {
      let height = 0;
      for (const { b, v, w } of parts) height += w * (b.vertical.dot(v) + b.wp.y);
      min = Math.min(min, height);
    }
    return min;
  };
}

const args = process.argv.slice(2);
const arg = (k, def) => (args.includes(k) ? args[args.indexOf(k) + 1] : def);
const charId = (arg("--char", "ido") || "ido").toLowerCase();
if (!/^[a-z0-9_-]+$/.test(charId)) throw new Error("Invalid character id");
const outputDir = MESHY_CATS_ENABLED ? `project/showcase/characters/${charId}` : `blender/out/meshy-cats/${charId}`;
const charCap = charId.charAt(0).toUpperCase() + charId.slice(1);
const restDir = arg("--rest", args[0] && !args[0].startsWith("--") ? args[0] : "");
const feetList = (arg("--feet", charId === "bambang" ? "2" : "2,4") || "2,4")
  .split(",")
  .map((s) => Number(s.trim()))
  .filter((n) => n === 2 || n === 4);

function model(feet) {
  const asset = read(restDir + "/rest" + feet + ".glb");
  const rig = skeleton(asset),
    floor = ground(asset, rig),
    repaired = repairWeights(asset, rig, Number(feet)),
    output = writer(asset);
  const initial = asset.doc.animations[0];
  initial.name = `${charCap}_Menoleh`;
  initial.extras = { group: charCap, title: "Menoleh" };
  function bake(item, times) {
    const pose = mapper(item, rig, feet);
    let radius = 0,
      height = 0;
    const tracks = rig.order
      .filter((b) => b.parent)
      .flatMap((b) => {
        const list = [];
        const hasMove = /^(Root|Jaw|Lid\.|Brow\.)/.test(b.name);
        const hasRot = !/^(Root|Jaw)/.test(b.name);
        if (hasMove) {
          list.push({
            index: b.index,
            path: "translation",
            value: b.p,
            rest: b.pos,
            size: 3,
            data: new Float32Array(times.length * 3),
            used: false,
          });
        }
        if (hasRot) {
          list.push({
            index: b.index,
            path: "rotation",
            value: b.q,
            rest: b.rot,
            size: 4,
            data: new Float32Array(times.length * 4),
            used: false,
          });
        }
        return list;
      });
    return (i) => {
      const rise = pose(times[i], times[i] / times.at(-1));
      const dy = rise - floor();
      rig.bones.Root.p.y += dy;
      for (const { wp } of rig.order) {
        radius = Math.max(radius, Math.hypot(wp.x, wp.z));
        height = Math.max(height, wp.y + dy);
      }
      for (const tr of tracks) {
        const { value, rest, size, data } = tr,
          at = i * size;
        if (!Number.isFinite(value.lengthSq())) throw Error(item.name + " " + tr.index + " " + i);
        tr.used ||= size === 4 ? value.angleTo(rest) > 0.00001 : value.distanceTo(rest) > 0.00001;
        value.toArray(data, at);
        if (i && size === 4) {
          let dot = 0;
          for (let k = 0; k < 4; k++) dot += data[at + k] * data[at + k - 4];
          if (dot < 0) for (let k = 0; k < 4; k++) data[at + k] *= -1;
        }
      }
      if (i === times.length - 1) {
        const bounds = [radius, height].map((v) => Math.ceil(v * 100) / 100);
        const faceExtras = sampleFaceExtras(item, times);
        output.append(
          item.name,
          times,
          tracks.filter((t) => t.used),
          { ...item.info, bounds, ...(faceExtras ? { face: faceExtras } : {}) },
        );
      }
    };
  }
  return { bake, save: () => output.save(`${outputDir}/${charId}_meshy_${feet}.glb`) };
}

const models = feetList.map((f) => model(f));
const names = new Set([`${charCap}_Menoleh`]);
let count = 0;
for (const item of library()) {
  if (names.has(item.name)) throw Error("Duplicate " + item.name);
  names.add(item.name);
  const clip = item.rig.clip(item.animation);
  if (!(clip.duration > 0)) throw Error("No motion " + item.name);
  const intervals = Math.max(1, Math.round(clip.duration * 15));
  const times = Float32Array.from({ length: intervals + 1 }, (_, i) => (clip.duration * i) / intervals);
  clip.sample(0);
  const bakers = models.map((m) => m.bake(item, times));
  for (let i = 0; i < times.length; i++) {
    clip.sample(times[i]);
    for (const bake of bakers) bake(i);
  }
  count += times.length;
}
mkdirSync(outputDir, { recursive: true });
console.log("Output:", outputDir);
for (const m of models) m.save();
console.log(names.size, "actions per rig,", count, "resampled poses");
