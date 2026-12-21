import { read, skeleton } from "./glb.mjs";
const asset = read("C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion/rest2.glb");
const rig = skeleton(asset);
const { doc, array } = asset;
const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
const prim = doc.meshes[mesh.mesh].primitives[0];
const pos = array(prim.attributes.POSITION), wts = array(prim.attributes.WEIGHTS_0), jts = array(prim.attributes.JOINTS_0);
const joints = doc.skins[mesh.skin].joints.map((i) => rig.bones[doc.nodes[i].name]);
const count = pos.length / 3;
const W = (i, name) => { for (let h=4*i;h<4*i+4;h++) if (joints[jts[h]].name===name) return wts[h]; return 0; };
// torso pure (Chest+Hips>=0.99) max x per y bin on left side
console.log("pure torso max x per y bin:");
for (let yb=0.3; yb<0.62; yb+=0.04) {
  let maxx=0, minxT=9, armMinX=9, armMaxX=0, armN=0, armMinY=9, armMaxY=0, armMinZ=9, armMaxZ=-9;
  for (let i=0;i<count;i++){ const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2]; if(y<yb||y>=yb+0.04) continue;
    const torso=W(i,"Chest")+W(i,"Hips"); const arm=W(i,"UpperArm.L")+W(i,"Forearm.L")+W(i,"Hand.L");
    if (torso>=0.99 && x>0) maxx=Math.max(maxx,x);
    if (x>0.2 && arm>=0.5) { armN++; armMinX=Math.min(armMinX,x); armMaxX=Math.max(armMaxX,x); armMinY=Math.min(armMinY,y); armMaxY=Math.max(armMaxY,y); armMinZ=Math.min(armMinZ,z); armMaxZ=Math.max(armMaxZ,z); }
  }
  console.log(` y ${yb.toFixed(2)}: torso max x ${maxx.toFixed(3)} | arm-dominant x[${armMinX.toFixed(2)},${armMaxX.toFixed(2)}] y[${armMinY.toFixed(2)},${armMaxY.toFixed(2)}] z[${armMinZ.toFixed(2)},${armMaxZ.toFixed(2)}] n=${armN}`);
}
// Topology: build adjacency from indices, label connected components of the subgraph induced by verts with x>0.285? Instead: for each vertex with arm weight>0, compute geodesic distance (BFS edges) from paw-core set (arm weight>0.9 and x>0.36). Report arm weight vs geodesic dist.
const idx = array(prim.indices);
const adj = Array.from({length:count},()=>[]);
for (let t=0;t<idx.length;t+=3) for (let k=0;k<3;k++){ const a=idx[t+k],b=idx[t+(k+1)%3]; adj[a].push(b); adj[b].push(a); }
const dist = new Int32Array(count).fill(-1); const q=[];
for (let i=0;i<count;i++){ const x=pos[3*i]; const arm=W(i,"UpperArm.L")+W(i,"Forearm.L")+W(i,"Hand.L"); if (x>0.36 && arm>0.9){ dist[i]=0; q.push(i);} }
for (let h=0; h<q.length; h++){ const v=q[h]; for(const u of adj[v]) if(dist[u]<0){dist[u]=dist[v]+1; q.push(u);} }
console.log("geodesic from paw tip core: unvisited (other parts):", [...dist].filter(d=>d<0).length);
// distribution of arm weight by geodesic distance for left side x>0.2
const stats={};
for (let i=0;i<count;i++){ if(pos[3*i]<0.2) continue; const arm=W(i,"UpperArm.L")+W(i,"Forearm.L")+W(i,"Hand.L"); if(arm<=0.005) continue; const d=dist[i]; if(d<0||d>25) continue; const s=(stats[d] ||= {n:0,aw:0,xmin:9,xmax:-9,ymin:9,ymax:-9}); s.n++; s.aw+=arm; s.xmin=Math.min(s.xmin,pos[3*i]); s.xmax=Math.max(s.xmax,pos[3*i]); s.ymin=Math.min(s.ymin,pos[3*i+1]); s.ymax=Math.max(s.ymax,pos[3*i+1]); }
for (const d of Object.keys(stats).map(Number).sort((a,b)=>a-b)) { const s=stats[d]; console.log(` d=${String(d).padStart(2)} n=${String(s.n).padStart(3)} avgArm ${(s.aw/s.n).toFixed(2)} x[${s.xmin.toFixed(2)},${s.xmax.toFixed(2)}] y[${s.ymin.toFixed(2)},${s.ymax.toFixed(2)}]`); }
