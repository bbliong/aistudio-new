import { Vector3 } from "three";
import { read, skeleton } from "./glb.mjs";
const asset = read("C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion/rest2.glb");
const rig = skeleton(asset);
const { doc, array } = asset;
for (const n of doc.nodes) if (n.mesh != null) console.log("mesh node", n.name, "skin", n.skin, "mesh", n.mesh);
const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
console.log("mesh node name:", mesh.name);
const prim = doc.meshes[mesh.mesh].primitives[0];
console.log("prims", doc.meshes[mesh.mesh].primitives.length, "attrs", Object.keys(prim.attributes));
const pos = array(prim.attributes.POSITION), wts = array(prim.attributes.WEIGHTS_0), jts = array(prim.attributes.JOINTS_0);
const joints = doc.skins[mesh.skin].joints.map((i) => rig.bones[doc.nodes[i].name]);
const count = pos.length / 3;
console.log("verts", count);
const groups = {};
for (let i = 0; i < count; i++) {
  let top = 0, topW = 0;
  for (let h = 4*i; h < 4*i+4; h++) if (wts[h] > topW) { topW = wts[h]; top = jts[h]; }
  const name = joints[top].name, b = joints[top];
  const p = new Vector3(pos[3*i], pos[3*i+1], pos[3*i+2]);
  const d = p.distanceTo(b.origin);
  const g = (groups[name] ||= { n:0, min:[9,9,9], max:[-9,-9,-9], dmax:0, far:0 });
  g.n++; g.dmax = Math.max(g.dmax, d); if (d > 0.16) g.far++;
  for (const [k,v] of [p.x,p.y,p.z].entries()) { g.min[k]=Math.min(g.min[k],v); g.max[k]=Math.max(g.max[k],v); }
}
for (const [name,g] of Object.entries(groups)) {
  const f = a => a.map(v=>+v.toFixed(2)).join(",");
  console.log(name.padEnd(12), String(g.n).padStart(5), "min", f(g.min), "max", f(g.max), "dmax", g.dmax.toFixed(2), "far>0.16:", g.far);
}
console.log("bone origins:");
for (const b of rig.order) console.log(" ", b.name.padEnd(12), b.origin.toArray().map(v=>+v.toFixed(3)).join(","));

