import { Vector3 } from "three";
import { read, skeleton } from "./glb.mjs";
import { library } from "./library.mjs";
import { mapper } from "./pose.mjs";
const REST = "C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion";
const asset = read(REST + "/rest2.glb");
const rig = skeleton(asset);
const { doc, array } = asset;
const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
const prim = doc.meshes[mesh.mesh].primitives[0];
const pos = array(prim.attributes.POSITION), wts = array(prim.attributes.WEIGHTS_0), jts = array(prim.attributes.JOINTS_0), idx = array(prim.indices);
const joints = doc.skins[mesh.skin].joints.map((i) => rig.bones[doc.nodes[i].name]);
const count = pos.length / 3;
const W = (i, name) => { for (let h=4*i;h<4*i+4;h++) if (joints[jts[h]].name===name) return wts[h]; return 0; };
const restPos = []; for (let i=0;i<count;i++) restPos.push(new Vector3(pos[3*i],pos[3*i+1],pos[3*i+2]));
const edges = [];
for (let t=0;t<idx.length;t+=3) for (let k=0;k<3;k++){ const a=idx[t+k], b=idx[t+(k+1)%3]; const l=restPos[a].distanceTo(restPos[b]); if(l>0.002) edges.push([a,b,l]); }
const item = [...library()].find((i) => i.name === "AN_Mixamo_YmcaDance");
const clip = item.rig.clip(item.animation); const pose = mapper(item, rig, 2);
const maxRatio = new Float32Array(count).fill(1);
for (const time of [1.0,1.3,1.5,1.6,1.7,1.9,2.2]) {
  clip.sample(time); pose(time, time / clip.duration);
  const sk = new Float32Array(count*3);
  for (let i=0;i<count;i++){ const v=restPos[i]; let x=0,y=0,z=0; for(let h=4*i;h<4*i+4;h++){ const w=wts[h]; if(!w) continue; const b=joints[jts[h]]; const p=new Vector3(v.x-b.origin.x,v.y-b.origin.y,v.z-b.origin.z).applyQuaternion(b.rest.clone().invert()).applyQuaternion(b.wq); x+=w*(p.x+b.wp.x); y+=w*(p.y+b.wp.y); z+=w*(p.z+b.wp.z); } sk[3*i]=x; sk[3*i+1]=y; sk[3*i+2]=z; }
  for (const [a,b,l] of edges){ const d=Math.hypot(sk[3*a]-sk[3*b], sk[3*a+1]-sk[3*b+1], sk[3*a+2]-sk[3*b+2]); const r=d/l; if(r>maxRatio[a]) maxRatio[a]=r; if(r>maxRatio[b]) maxRatio[b]=r; }
}
console.log("tail-weighted verts (tail>0.02) by y bin 0.03: n avgTail avgRatio maxRatio hi(>2.5) z-range");
const bins = {};
for (let i=0;i<count;i++){ const t=W(i,"Tail1")+W(i,"Tail2")+W(i,"Tail3"); if(t<=0.02) continue; const y=pos[3*i+1]; const k=(Math.floor(y/0.03)*0.03).toFixed(2); const s=(bins[k] ||= {n:0,t:0,r:0,rmax:0,hi:0,zmin:9,zmax:-9,xmax:0}); s.n++; s.t+=t; s.r+=maxRatio[i]; s.rmax=Math.max(s.rmax,maxRatio[i]); if(maxRatio[i]>2.5)s.hi++; s.zmin=Math.min(s.zmin,pos[3*i+2]); s.zmax=Math.max(s.zmax,pos[3*i+2]); s.xmax=Math.max(s.xmax,Math.abs(pos[3*i])); }
for (const k of Object.keys(bins).sort((a,b)=>Number(a)-Number(b))) { const s=bins[k]; console.log(`y ${k}: n=${String(s.n).padStart(3)} avgTail ${(s.t/s.n).toFixed(2)} avgR ${(s.r/s.n).toFixed(2)} maxR ${s.rmax.toFixed(1)} hi=${String(s.hi).padStart(2)} z[${s.zmin.toFixed(2)},${s.zmax.toFixed(2)}] |x|max ${s.xmax.toFixed(2)}`); }
