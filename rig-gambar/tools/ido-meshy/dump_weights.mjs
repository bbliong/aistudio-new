// Dump the repaired biped weights as JSON for the Blender master sync.
// Usage: node rig-gambar/tools/ido-meshy/dump_weights.mjs <restDir> <outJson>
import fs from "node:fs";
import { read, skeleton } from "./glb.mjs";
import { repairWeights } from "./weights.mjs";

const restDir = process.argv[2];
const outPath = process.argv[3];
if (!restDir || !outPath) throw Error("usage: dump_weights.mjs <restDir> <outJson>");

const asset = read(restDir + "/rest2.glb");
const rig = skeleton(asset);
const repaired = repairWeights(asset, rig, 2);
const { doc, array } = asset;
const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
const prim = doc.meshes[mesh.mesh].primitives[0];
const pos = array(prim.attributes.POSITION);
const wts = array(prim.attributes.WEIGHTS_0);
const jts = array(prim.attributes.JOINTS_0);
const names = doc.skins[mesh.skin].joints.map((i) => doc.nodes[i].name);
const count = pos.length / 3;
const keyOf = (i) => {
  const k = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]].map((v) => Math.round(v * 1000));
  return k.join("_");
};
const weights = {};
for (let i = 0; i < count; i++) {
  const key = keyOf(i);
  if (weights[key]) continue;
  const list = [];
  for (let h = 4 * i; h < 4 * i + 4; h++) {
    const w = wts[h];
    if (w > 1e-5) list.push([names[jts[h]], Math.round(w * 1e6) / 1e6]);
  }
  list.sort((a, b) => b[1] - a[1]);
  weights[key] = list;
}
fs.writeFileSync(outPath, JSON.stringify({ feet: 2, repaired, nodes: Object.keys(weights).length, weights }));
console.log("wrote", outPath, "nodes", Object.keys(weights).length, "repaired", repaired);
