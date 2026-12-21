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
const edges = []; const eAdj = Array.from({length:count},()=>[]);
for (let t=0;t<idx.length;t+=3) for (let k=0;k<3;k++){ const a=idx[t+k], b=idx[t+(k+1)%3]; const l=restPos[a].distanceTo(restPos[b]); if(l>0.002){ const ei=edges.length; edges.push([a,b,l]); eAdj[a].push(ei); eAdj[b].push(ei);} }
const item = [...library()].find((i) => i.name === "AN_Mixamo_YmcaDance");
const clip = item.rig.clip(item.animation); const pose = mapper(item, rig, 2);
const maxRatio = new Float32Array(count).fill(1);
for (const time of [0.3,0.6,1.0,1.5,1.6,1.7]) {
  clip.sample(time); pose(time, time / clip.duration);
  const sk = new Float32Array(count*3);
  for (let i=0;i<count;i++){ const v=restPos[i]; let x=0,y=0,z=0; for(let h=4*i;h<4*i+4;h++){ const w=wts[h]; if(!w) continue; const b=joints[jts[h]]; const p=new Vector3(v.x-b.origin.x,v.y-b.origin.y,v.z-b.origin.z).applyQuaternion(b.rest.clone().invert()).applyQuaternion(b.wq); x+=w*(p.x+b.wp.x); y+=w*(p.y+b.wp.y); z+=w*(p.z+b.wp.z); } sk[3*i]=x; sk[3*i+1]=y; sk[3*i+2]=z; }
  for (let ei=0; ei<edges.length; ei++){ const [a,b,l]=edges[ei]; const d=Math.hypot(sk[3*a]-sk[3*b], sk[3*a+1]-sk[3*b+1], sk[3*a+2]-sk[3*b+2]); const r=d/l; if(r>maxRatio[a]) maxRatio[a]=r; if(r>maxRatio[b]) maxRatio[b]=r; }
}
// For L side arm-weighted verts: group by rest ybin 0.02 and xbin 0.02: n, avg arm weight, avg maxRatio, max ratio
console.log("L side, verts with arm weight>0.02: ybin/xbin: n avgArm avgRatio");
const rows = [];
for (let i=0;i<count;i++){ if(pos[3*i]<=0.15) continue; const a=W(i,"UpperArm.L")+W(i,"Forearm.L")+W(i,"Hand.L"); if(a<=0.02) continue; rows.push({i,x:pos[3*i],y:pos[3*i+1],z:pos[3*i+2],a,r:maxRatio[i]}); }
const ybin = {}; for (const v of rows){ const k=v.y.toFixed(2).slice(0,4); const b=Math.floor(v.y/0.02)*0.02; const key=b.toFixed(2); const s=(ybin[key] ||= {n:0,a:0,r:0,rmax:0,hi:0}); s.n++; s.a+=v.a; s.r+=v.r; s.rmax=Math.max(s.rmax,v.r); if(v.r>2.5) s.hi++; }
for (const k of Object.keys(ybin).sort()) { const s=ybin[k]; console.log(`y ${k}: n=${String(s.n).padStart(3)} avgArm ${(s.a/s.n).toFixed(2)} avgRatio ${(s.r/s.n).toFixed(2)} maxRatio ${s.rmax.toFixed(1)} n(ratio>2.5)=${s.hi}`); }
console.log("\nBy xbin for y 0.44-0.50:");
const xb={}; for (const v of rows){ if(v.y<0.44||v.y>=0.50) continue; const k=(Math.floor(v.x/0.02)*0.02).toFixed(2); const s=(xb[k] ||= {n:0,a:0,r:0,rmax:0,hi:0}); s.n++; s.a+=v.a; s.r+=v.r; s.rmax=Math.max(s.rmax,v.r); if(v.r>2.5) s.hi++; }
for (const k of Object.keys(xb).sort()) { const s=xb[k]; console.log(`x ${k}: n=${String(s.n).padStart(3)} avgArm ${(s.a/s.n).toFixed(2)} avgRatio ${(s.r/s.n).toFixed(2)} maxRatio ${s.rmax.toFixed(1)} hi=${s.hi}`); }
// worst arm-weighted verts with y<0.5
rows.sort((p,q)=>q.r-p.r);
console.log("\nTop stretched arm-weighted verts:"); for (const v of rows.slice(0,25)) console.log(` v${v.i} rest(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) arm ${v.a.toFixed(2)} ratio ${v.r.toFixed(1)}`);
