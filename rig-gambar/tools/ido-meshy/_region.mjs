import { Vector3 } from "three";
import { read, skeleton } from "./glb.mjs";
import { library } from "./library.mjs";
import { mapper } from "./pose.mjs";
import { repairWeights } from "./weights.mjs";
const REST = "C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion";
const want = process.argv[2] || "AN_Mixamo_YmcaDance";
const times = (process.argv[3] || "0.3,1.0,1.5,1.7").split(",").map(Number);
const asset = read(REST + "/rest2.glb");
const rig = skeleton(asset);
if (!process.env.NOREPAIR) repairWeights(asset, rig, 2);
const { doc, array } = asset;
const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
const prim = doc.meshes[mesh.mesh].primitives[0];
const pos = array(prim.attributes.POSITION), wts = array(prim.attributes.WEIGHTS_0), jts = array(prim.attributes.JOINTS_0), idx = array(prim.indices);
const skin = doc.skins[mesh.skin];
const jnames = skin.joints.map((i) => doc.nodes[i].name);
const joints = skin.joints.map((i) => rig.bones[doc.nodes[i].name]);
const count = pos.length / 3;
const restPos = []; for (let i=0;i<count;i++) restPos.push(new Vector3(pos[3*i],pos[3*i+1],pos[3*i+2]));
const armW=(i)=>{ let s=0; for(let k=0;k<4;k++) if(/^(UpperArm|Forearm|Hand)\./.test(jnames[jts[4*i+k]])) s+=wts[4*i+k]; return s; };
const tailW=(i)=>{ let s=0; for(let k=0;k<4;k++) if(/^Tail/.test(jnames[jts[4*i+k]])) s+=wts[4*i+k]; return s; };
const edges = [];
for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = idx[t+k], b = idx[t+(k+1)%3]; if (a < b) { const l = restPos[a].distanceTo(restPos[b]); if (l >= 0.004) edges.push([a, b, l]); } }
const item = [...library()].find((i) => i.name === want);
const clip = item.rig.clip(item.animation);
const pose = mapper(item, rig, 2);
for (const time of times) {
  clip.sample(time); pose(time, time / clip.duration);
  const sk = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const v = restPos[i]; let x=0,y=0,z=0;
    for (let h = 4*i; h < 4*i+4; h++) { const w = wts[h]; if (!w) continue; const b = joints[jts[h]]; const p = new Vector3(v.x-b.origin.x, v.y-b.origin.y, v.z-b.origin.z).applyQuaternion(b.rest.clone().invert()).applyQuaternion(b.wq); x += w*(p.x+b.wp.x); y += w*(p.y+b.wp.y); z += w*(p.z+b.wp.z); }
    sk[3*i]=x; sk[3*i+1]=y; sk[3*i+2]=z;
  }
  const cats = { arm: [], tail: [], other: [] };
  for (const [a, b, l] of edges) {
    const d = Math.hypot(sk[3*a]-sk[3*b], sk[3*a+1]-sk[3*b+1], sk[3*a+2]-sk[3*b+2]);
    const r = d / l;
    if (r <= 2.2) continue;
    const ax = Math.abs(pos[3*a]), ay = pos[3*a+1], az = pos[3*a+2], bx = Math.abs(pos[3*b]), by = pos[3*b+1], bz = pos[3*b+2];
    const isTailEdge = tailW(a) > 0.03 || tailW(b) > 0.03 || (az < -0.10 && ay > 0.3 && bz < -0.10 && by > 0.3);
    const isArmEdge = armW(a) > 0.03 || armW(b) > 0.03 || (ax > 0.2 && ay > 0.3 && ay < 0.68 && bx > 0.2 && by > 0.3 && by < 0.68 && az > 0.0 && bz > 0.0 && az < 0.3 && bz < 0.3);
    const cat = isTailEdge ? "tail" : isArmEdge ? "arm" : "other";
    cats[cat].push([r, a, b]);
  }
  const fmt = (i) => { const l=[]; for(let k=0;k<4;k++){ const w=wts[4*i+k]; if(w>0.02) l.push(jnames[jts[4*i+k]].replace("Forearm","FA").replace("UpperArm","UA")+":"+w.toFixed(2)); } return `v${i}(${pos[3*i].toFixed(3)},${pos[3*i+1].toFixed(3)},${pos[3*i+2].toFixed(3)})[${l.join(" ")}]`; };
  const brief = (arr) => arr.length ? `n=${arr.length} max=${arr[0][0].toFixed(1)}x  ${fmt(arr[0][1])} <-> ${fmt(arr[0][2])}` : "n=0";
  for (const k of Object.keys(cats)) cats[k].sort((u,v)=>v[0]-u[0]);
  console.log(`t=${time} | ARM: ${brief(cats.arm)} | TAIL: ${brief(cats.tail)} | OTHER: ${brief(cats.other)}`);
}
