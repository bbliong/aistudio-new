import { Vector3 } from "three";
import { read, skeleton } from "./glb.mjs";
import { library } from "./library.mjs";
import { mapper } from "./pose.mjs";
import { repairWeights } from "./weights.mjs";
const REST = "C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion";
const want = process.argv[2] || "AN_Mixamo_YmcaDance";
const times = (process.argv[3] || "0.3,1.0,1.6").split(",").map(Number);
const asset = read(REST + "/rest2.glb");
const rig = skeleton(asset);
if (!process.env.NOREPAIR) repairWeights(asset, rig, 2);
const { doc, array } = asset;
const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
const prim = doc.meshes[mesh.mesh].primitives[0];
const pos = array(prim.attributes.POSITION), wts = array(prim.attributes.WEIGHTS_0), jts = array(prim.attributes.JOINTS_0), idx = array(prim.indices);
const joints = doc.skins[mesh.skin].joints.map((i) => rig.bones[doc.nodes[i].name]);
const count = pos.length / 3;
const restPos = [];
for (let i = 0; i < count; i++) restPos.push(new Vector3(pos[3*i], pos[3*i+1], pos[3*i+2]));
// rest edge lengths
const edges = [];
for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) {
  const a = idx[t+k], b = idx[t+(k+1)%3];
  if (a < b) edges.push([a, b, restPos[a].distanceTo(restPos[b])]);
}
const item = [...library()].find((i) => i.name === want);
const clip = item.rig.clip(item.animation);
const pose = mapper(item, rig, 2);
for (const time of times) {
  clip.sample(time); pose(time, time / clip.duration);
  // skin
  const sk = new Float32Array(count * 3);
  const disp = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const v = restPos[i]; let x=0,y=0,z=0;
    for (let h = 4*i; h < 4*i+4; h++) {
      const w = wts[h]; if (!w) continue;
      const b = joints[jts[h]];
      const lx = v.x - b.origin.x, ly = v.y - b.origin.y, lz = v.z - b.origin.z;
      const inv = b.rest.clone().invert();
      const p = new Vector3(lx, ly, lz).applyQuaternion(inv).applyQuaternion(b.wq);
      x += w*(p.x + b.wp.x); y += w*(p.y + b.wp.y); z += w*(p.z + b.wp.z);
    }
    sk[3*i]=x; sk[3*i+1]=y; sk[3*i+2]=z;
    disp[i] = Math.hypot(x-restPos[i].x, y-restPos[i].y, z-restPos[i].z);
  }
  const stretched = [];
  for (const [a,b,l] of edges) {
    if (l < 0.004) continue;
    const dx = sk[3*a]-sk[3*b], dy = sk[3*a+1]-sk[3*b+1], dz = sk[3*a+2]-sk[3*b+2];
    const d = Math.hypot(dx,dy,dz), ratio = d / l;
    if (ratio > 2.2) stretched.push({ a, b, ratio, l });
  }
  stretched.sort((u,v)=>v.ratio-u.ratio);
  console.log(`\n=== ${want} t=${time}: edges stretched >2.2x: ${stretched.length}`);
  const seen = new Set();
  for (const e of stretched.slice(0, 14)) {
    const info = (i) => {
      const parts=[];
      for (let h=4*i;h<4*i+4;h++) if(wts[h]>0.01) parts.push(joints[jts[h]].name+":"+wts[h].toFixed(2));
      return `v${i} rest(${restPos[i].toArray().map(v=>v.toFixed(2)).join(",")}) [${parts.join(" ")}]`;
    };
    console.log(` x${e.ratio.toFixed(1)} len ${e.l.toFixed(3)}  ${info(e.a)}  <->  ${info(e.b)}`);
  }
  // Also summarize stretched edges by dominant bone pair
  const pairs = {};
  for (const e of stretched) {
    const dom = (i) => { let top=0,tw=0; for(let h=4*i;h<4*i+4;h++) if(wts[h]>tw){tw=wts[h];top=h;} return joints[jts[top]].name; };
    const k = [dom(e.a), dom(e.b)].sort().join("~");
    pairs[k] = (pairs[k]||0)+1;
  }
  console.log(" by dominant bones:", Object.entries(pairs).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>k+":"+v).join(", "));
}
