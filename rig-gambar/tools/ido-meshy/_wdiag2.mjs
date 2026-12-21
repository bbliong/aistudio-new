import { Vector3 } from "three";
import { read, skeleton } from "./glb.mjs";
const feet = process.argv[2] || "2";
const asset = read("C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion/rest" + feet + ".glb");
const rig = skeleton(asset);
const { doc, array } = asset;
const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
const prim = doc.meshes[mesh.mesh].primitives[0];
const pos = array(prim.attributes.POSITION), wts = array(prim.attributes.WEIGHTS_0), jts = array(prim.attributes.JOINTS_0);
const joints = doc.skins[mesh.skin].joints.map((i) => rig.bones[doc.nodes[i].name]);
const count = pos.length / 3;
// For selected bones, report all vertices carrying weight >= threshold, with rest coords and y histogram.
const names = [...new Set(joints.map(j => j.name))];
const byName = {};
for (let i = 0; i < count; i++) {
  for (let h = 4*i; h < 4*i+4; h++) {
    const w = wts[h]; if (w < 0.01) continue;
    const name = joints[jts[h]].name;
    const g = (byName[name] ||= { n:0, wsum:0, min:[9,9,9], max:[-9,-9,-9], yhist:{}, list:[] });
    g.n++; g.wsum += w;
    const x=pos[3*i], y=pos[3*i+1], z=pos[3*i+2];
    const mn=g.min, mx=g.max;
    if(x<mn[0])mn[0]=x; if(y<mn[1])mn[1]=y; if(z<mn[2])mn[2]=z;
    if(x>mx[0])mx[0]=x; if(y>mx[1])mx[1]=y; if(z>mx[2])mx[2]=z;
    if (w > 0.25) { const k = Math.floor(y*10)/10; g.yhist[k]=(g.yhist[k]||0)+1; }
  }
}
for (const name of ["Tail1","Tail2","Tail3","UpperArm.L","Forearm.L","Hand.L","UpperArm.R","Forearm.R","Hand.R","Head","Chest","Hips"]) {
  const g = byName[name]; if (!g) continue;
  const f = a => a.map(v=>+v.toFixed(2)).join(",");
  console.log(name.padEnd(11), "n(w>=.01)", String(g.n).padStart(5), "wsum", g.wsum.toFixed(0).padStart(4), "min", f(g.min), "max", f(g.max));
  const hist = Object.entries(g.yhist).sort((a,b)=>a[0]-b[0]).map(([k,v])=>k+":"+v).join(" ");
  if (/Tail3|Forearm|UpperArm/.test(name)) console.log("   yhist(w>.25):", hist);
}
// Count verts with w>0.25 to Tail3 above y=0.4, and list weight compositions for those
const comp = {};
for (let i = 0; i < count; i++) {
  if (pos[3*i+1] < 0.45) continue;
  let has = false;
  for (let h = 4*i; h < 4*i+4; h++) if (jts[h] !== undefined && joints[jts[h]]?.name === "Tail3" && wts[h] > 0.01) has = true;
  if (!has) continue;
  const parts = [];
  for (let h = 4*i; h < 4*i+4; h++) if (wts[h] > 0.001) parts.push(joints[jts[h]].name + ":" + wts[h].toFixed(2));
  const key = parts.map(p=>p.split(":")[0]).sort().join("+");
  comp[key] = (comp[key]||0)+1;
}
console.log("verts y>0.45 with Tail3 weight >0.01, by bone set:", comp);
