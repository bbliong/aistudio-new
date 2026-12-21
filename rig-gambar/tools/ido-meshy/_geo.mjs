import { read, skeleton } from "./glb.mjs";
const asset = read("C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion/rest2.glb");
const rig = skeleton(asset);
const { doc, array } = asset;
const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
const prim = doc.meshes[mesh.mesh].primitives[0];
const pos = array(prim.attributes.POSITION), wts = array(prim.attributes.WEIGHTS_0), jts = array(prim.attributes.JOINTS_0), idx = array(prim.indices);
const joints = doc.skins[mesh.skin].joints.map((i) => rig.bones[doc.nodes[i].name]);
const count = pos.length / 3;
const W = (i, name) => { for (let h=4*i;h<4*i+4;h++) if (joints[jts[h]].name===name) return wts[h]; return 0; };
// weld by quantized position
const keyOf = (i) => `${Math.round(pos[3*i]*2000)}_${Math.round(pos[3*i+1]*2000)}_${Math.round(pos[3*i+2]*2000)}`;
const map = new Map(); const rep = new Int32Array(count);
for (let i=0;i<count;i++){ const k=keyOf(i); if(!map.has(k)) map.set(k,i); rep[i]=map.get(k); }
const nW = map.size;
// adjacency on welded graph using all original triangle edges
const adj = Array.from({length:count},()=>new Set());
for (let t=0;t<idx.length;t+=3) for (let k=0;k<3;k++){ const a=rep[idx[t+k]], b=rep[idx[t+(k+1)%3]]; if(a!==b){ adj[a].add(b); adj[b].add(a); } }
console.log("verts", count, "welded", nW);
function dijkstra(seeds) {
  const D = new Float64Array(count).fill(Infinity); const done = new Uint8Array(count);
  const heap = [];
  const push = (d,i) => { heap.push([d,i]); let c=heap.length-1; while(c>0){ const p=(c-1)>>1; if(heap[p][0]<=heap[c][0]) break; [heap[p],heap[c]]=[heap[c],heap[p]]; c=p; } };
  const pop = () => { const top=heap[0]; const last=heap.pop(); if(heap.length){ heap[0]=last; let c=0; for(;;){ let l=2*c+1,r=l+1,m=c; if(l<heap.length&&heap[l][0]<heap[m][0])m=l; if(r<heap.length&&heap[r][0]<heap[m][0])m=r; if(m===c)break; [heap[m],heap[c]]=[heap[c],heap[m]]; c=m; } } return top; };
  for (const s of seeds) { if (D[s] > 0) { D[s]=0; push(0,s); } }
  while (heap.length) {
    const [d, u] = pop(); if (done[u]) continue; done[u]=1;
    const ux=pos[3*u], uy=pos[3*u+1], uz=pos[3*u+2];
    for (const v of adj[u]) { if (done[v]) continue; const nd = d + Math.hypot(ux-pos[3*v], uy-pos[3*v+1], uz-pos[3*v+2]); if (nd < D[v] - 1e-9) { D[v]=nd; push(nd, v); } }
  }
  // fill duplicates with rep's dist
  for (let i=0;i<count;i++) D[i]=D[rep[i]];
  return D;
}
const arm = (i, side) => W(i,"UpperArm."+side)+W(i,"Forearm."+side)+W(i,"Hand."+side);
const seedsL = [], seedsR = [], seedsT = [];
for (let i=0;i<count;i++){ if (arm(i,"L")>0.9 && pos[3*i]>0.36) seedsL.push(rep[i]); if (arm(i,"R")>0.9 && pos[3*i]<-0.36) seedsR.push(rep[i]); const t=W(i,"Tail1")+W(i,"Tail2")+W(i,"Tail3"); if (t>0.8 && pos[3*i+2] < -0.24) seedsT.push(rep[i]); }
const DL = dijkstra(seedsL), DR = dijkstra(seedsR), DT = dijkstra(seedsT);
const fmt=(x)=>x.toFixed(3);
// Stats: arm-weighted L verts grouped by geodesic distance bins (0.025m)
console.log("\nLEFT ARM: verts with arm weight>0.02 by DL bins:");
const bins = {};
for (let i=0;i<count;i++){ if(pos[3*i]<=0.15) continue; const a=arm(i,"L"); if(a<=0.02) continue; const d=DL[i]; const b=Math.floor(d/0.025); const s=(bins[b] ||= {n:0,a:0,pts:[]}); s.n++; s.a+=a; if(s.pts.length<6 && a>0.3) s.pts.push(`(${fmt(pos[3*i])},${fmt(pos[3*i+1])},${fmt(pos[3*i+2])})a${a.toFixed(2)}`); }
for (const b of Object.keys(bins).map(Number).sort((a,b)=>a-b)) { const s=bins[b]; console.log(` d ${(b*0.025).toFixed(3)}-${((b+1)*0.025).toFixed(3)}: n=${String(s.n).padStart(3)} avgArm ${(s.a/s.n).toFixed(2)}  ${s.pts.join(" ")}`); }
// All L-side verts with DL > 0.08 that still have arm weight > 0.02
let far=[]; for (let i=0;i<count;i++){ if(pos[3*i]<=0.15) continue; const a=arm(i,"L"); if(a>0.02 && DL[i]>0.10) far.push([DL[i],i,a]); }
far.sort((x,y)=>x[0]-y[0]);
console.log(`\nL verts arm>0.02 and DL>0.10: ${far.length}`);
for (const [d,i,a] of far.slice(0,25)) console.log(` DL ${d.toFixed(3)} v${i} (${fmt(pos[3*i])},${fmt(pos[3*i+1])},${fmt(pos[3*i+2])}) arm ${a.toFixed(2)} [UA ${W(i,"UpperArm.L").toFixed(2)} FA ${W(i,"Forearm.L").toFixed(2)} H ${W(i,"Hand.L").toFixed(2)} Chest ${W(i,"Chest").toFixed(2)} Hips ${W(i,"Hips").toFixed(2)}]`);
// Choose a cut: for verts within DL < 0.10, what fraction of arm-weighted total is covered?
let totA=0, inA=0, totC=0; for(let i=0;i<count;i++){ if(pos[3*i]<=0.15) continue; const a=arm(i,"L"); totA+=a; if(DL[i]<0.085) inA+=a; const y=pos[3*i+1]; if(a>0.25 && y<0.44) totC++; }
console.log(`L arm weight total ${totA.toFixed(1)}; within DL<0.085: ${inA.toFixed(1)} (${(100*inA/totA).toFixed(1)}%); flank verts y<0.44 arm>0.25: ${totC}`);
