/**
 * Package Naoki v10 armpit-fixed revision r005 from Blender output:
 *   1. Patches Gaze Mount.L/R rest rotation in production/candidates/naoki/r005/naoki-v10.glb
 *      to exact gazeRotation(mount, 0, 0) ("Mata Tengah") while preserving binary chunk untouched.
 *   2. Generates production/candidates/naoki/r005/{profile.json,clips.json,presets.json}
 *      with 41 native morph controls, 2 rigid 3D eyeMounts, 688 clips, and ZERO exceptions.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { gazeRotation } from "../../engine/production/naoki-v10.js";

const dir = "production/candidates/naoki/r005/";
const revDir = "production/reviews/naoki/r005/";
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const hash = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const save = (file, data) => writeFileSync(dir + file + ".json", JSON.stringify(data, null, 2) + "\n");

assert(!existsSync(dir + "READY.json"), "Refusing to overwrite sealed r005 READY.json");

const p = json("production/candidates/naoki/r004/profile.json");
const poses = json(dir + "gaze.json");
const glbPath = dir + "naoki-v10.glb";
const blendPath = dir + "Naoki.blend";

const file = readFileSync(glbPath);
const end = 20 + file.readUInt32LE(12);
const model = JSON.parse(file.subarray(20, end).toString("utf8"));
const node = (name) => model.nodes.findIndex((n) => n.name === name);
const body = node("Naoki · Face & Body");

assert.equal(model.skins.length, 1, "Expected exactly 1 skin in r005 GLB");
assert(body >= 0, "Missing Naoki · Face & Body node");

p.eyeMounts = ["L", "R"].map((side, i) => {
  const index = node("Gaze Mount." + side);
  assert(index >= 0, "Missing Gaze Mount." + side);
  const mount = { node: index, rest: model.nodes[index].rotation };
  for (const k of ["left", "right", "center", "up"]) mount[k] = poses[k][i];
  model.nodes[index].rotation = gazeRotation(mount, 0, 0).toArray();
  return mount;
});

const data = Buffer.from(JSON.stringify(model));
const padded = Buffer.alloc(Math.ceil(data.length / 4) * 4, 32);
data.copy(padded);
const out = Buffer.concat([file.subarray(0, 20), padded, file.subarray(end)]);
out.writeUInt32LE(out.length, 8);
out.writeUInt32LE(padded.length, 12);
writeFileSync(glbPath, out);

p.source = {
  blend: blendPath,
  sha256: hash(blendPath),
  blenderVersion: "5.3.0",
  buildCommand:
    "blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/production/fix_naoki_v10_armpit.py -- --out-dir production/candidates/naoki/r005 --review-dir production/reviews/naoki/r005 && node project/showcase/tools/production/package-naoki-r005.mjs",
  inputBlend: "production/candidates/naoki/r004/Naoki.blend",
  inputBlendSha256: hash("production/candidates/naoki/r004/Naoki.blend"),
};
p.asset = { ...p.asset, glb: glbPath, sha256: hash(glbPath), restPose: "Mata Tengah" };
Object.assign(p, {
  family: "naoki_human",
  revision: "r005",
  state: "candidate",
  controls: {},
  capabilities: {},
  visibility: [],
  exceptions: [],
  evidence: {
    turnaround: revDir + "turnaround.png",
    deformation: revDir + "deformation.png",
    acting: revDir + "acting.png",
    metrics: revDir + "metrics.json",
  },
  clipIndex: dir + "clips.json",
  presets: dir + "presets.json",
});

p.skins = [{ index: 0, rootNode: node("mixamorig:Hips"), jointCount: 34, meshNodes: [body], driver: "Naoki · Body Rig" }];
for (const [role, [{ sourceName }]] of Object.entries(p.joints)) {
  const jNode = node(sourceName);
  assert(model.skins[0].joints.includes(jNode), `Joint ${sourceName} missing from skin 0`);
  p.joints[role] = [{ skin: 0, node: jNode, sourceName }];
}

const roles = {
  Senyum: "mouth.grin",
  SoftSmile: "mouth.smile",
  "Mulut A": "mouth.open",
  "Mulut Tertawa": "mouth.laugh",
  "S/Z · Koreksi gigi transisi": "mouth.teeth",
};
const targets = model.meshes[model.nodes[body].mesh].extras.targetNames;
for (const target of targets) {
  const role =
    roles[target] ??
    target
      .replace(/^Mulut /, "mouth.")
      .replaceAll("/", "")
      .replace(/^(?!mouth\.)/, "face.")
      .replace("_", ".")
      .replace("CrookedSmile", "Smirk")
      .replace("Blink", "blink");
  p.controls[role] = [{ kind: "morph", node: body, target, range: [0, 1], gain: 1 }];
  p.capabilities[role] = { status: "native", reason: target };
}
assert.equal(Object.keys(p.controls).length, 41, `Expected 41 controls, got ${Object.keys(p.controls).length}`);

// Copy curated 688 clips index structure for r005
const clips = json("production/candidates/naoki/r004/clips.json").clips;
assert.equal(new Set(clips.map((c) => c.sourceName)).size, 688);
save("clips", { contractVersion: "1.0", characterId: "naoki", revision: "r005", clips });
save("presets", json("production/candidates/naoki/r004/presets.json"));
save("profile", p);

console.log("PACKAGED_R005:", {
  glbSha256: p.asset.sha256,
  blendSha256: p.source.sha256,
  profileSha256: hash(dir + "profile.json"),
  controls: Object.keys(p.controls).length,
  exceptions: p.exceptions.length,
});
