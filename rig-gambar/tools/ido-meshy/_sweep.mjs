import { Vector3 } from "three";
import { read, skeleton } from "./glb.mjs";
import { library } from "./library.mjs";
import { mapper } from "./pose.mjs";
import { repairWeights } from "./weights.mjs";
const REST = "C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion";
const want = (process.argv[2] || "AN_Mixamo_YmcaDance").split(",");
const step = Number(process.argv[3] || 0.1);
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
for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = idx[t+k], b = idx[t+(k+1)%3]; if (a < b) { const l = restPos[a].distanceTo(restPos[b]); if (l >= 0.004) { const isTail = tailW(a) > 0.03 || tailW(b) > 0.03 || (pos[3*a+2] < -0.10 && pos[3*a+1] > 0.3 && pos[3*b+2] < -0.10 && pos[3*b+1] > 0.3); const isArm = armW(a) > 0.03 || armW(b) > 0.03 || (Math.abs(pos[3*a]) > 0.2 && pos[3*a+1] > 0.3 && pos[3*a+1] < 0.68 && Math.abs(pos[3*b]) > 0.2 && pos[3*b+1] > 0.3 && pos[3*b+1] < 0.68 && pos[3*a+2] > 0 && pos[3*b+2] > 0 && pos[3*a+2] < 0.3 && pos[3*b+2] < 0.3); edges.push([a, b, l, isTail ? 1 : isArm ? 2 : 0]); } } }
const lib = [...library()];
const fmt = (i) => { const l=[]; for(let k=0;k<4;k++){ const w=wts[4*i+k]; if(w>0.02) l.push(jnames[jts[4*i+k]].replace("Forearm","FA").replace("UpperArm","UA")+":"+w.toFixed(2)); } return `v${i}(${pos[3*i].toFixed(3)},${pos[3*i+1].toFixed(3)},${pos[3*i+2].toFixed(3)})[${l.join(" ")}]`; };
for (const name of want) {
  const item = lib.find((i) => i.name === name);
  if (!item) { console.log("missing clip", name); continue; }
  const clip = item.rig.clip(item.animation);
  const pose = mapper(item, rig, 2);
  let mA=0, mAe="", mAt=0, cA25=0, cA30=0, mT=0, mTe="", mTt=0, cT30=0, mO=0, mOe="", mOt=0, cO30=0;
  for (let time = 0; time <= clip.duration + 1e-6; time += step) {
    const t = Math.min(time, clip.duration);
    clip.sample(t); pose(t, t / clip.duration);
    const sk = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { const v = restPos[i]; let x=0,y=0,z=0; for (let h = 4*i; h < 4*i+4; h++) { const w = wts[h]; if (!w) continue; const b = joints[jts[h]]; const p = new Vector3(v.x-b.origin.x, v.y-b.origin.y, v.z-b.origin.z).applyQuaternion(b.rest.clone().invert()).applyQuaternion(b.wq); x += w*(p.x+b.wp.x); y += w*(p.y+b.wp.y); z += w*(p.z+b.wp.z); } sk[3*i]=x; sk[3*i+1]=y; sk[3*i+2]=z; }
    for (const [a, b, l, cat] of edges) {
      const d = Math.hypot(sk[3*a]-sk[3*b], sk[3*a+1]-sk[3*b+1], sk[3*a+2]-sk[3*b+2]); const r = d / l;
      if (cat === 2) { if (r > mA) { mA = r; mAe = `${fmt(a)} <-> ${fmt(b)}`; mAt = t; } if (r > 2.5) cA25++; if (r > 3.0) cA30++; }
      else if (cat === 1) { if (r > mT) { mT = r; mTe = `${fmt(a)} <-> ${fmt(b)}`; mTt = t; } if (r > 3.0) cT30++; }
      else { if (r > mO) { mO = r; mOe = `${fmt(a)} <-> ${fmt(b)}`; mOt = t; } if (r > 3.0) cO30++; }
    }
  }
  console.log(`\n${name} (dur ${clip.duration.toFixed(1)}s, step ${step}):`);
  console.log(`  ARM max ${mA.toFixed(2)}x @t=${mAt.toFixed(2)} (edges>2.5: ${cA25}, >3.0: ${cA30})  ${mAe}`);
  console.log(`  TAIL max ${mT.toFixed(2)}x @t=${mTt.toFixed(2)} (edges>3.0: ${cT30})  ${mTe}`);
  console.log(`  OTHER max ${mO.toFixed(2)}x @t=${mOt.toFixed(2)} (edges>3.0: ${cO30})  ${mOe}`);
}
