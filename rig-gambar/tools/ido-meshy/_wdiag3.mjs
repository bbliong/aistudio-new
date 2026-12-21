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
console.log("=== feet", feet, "verts", count, "bone names:", [...new Set(joints.map(j=>j.name))].join(","));
// dominant bone per vertex
const dom = new Array(count), top = new Array(count);
const W = (i, name) => { for (let h=4*i;h<4*i+4;h++) if (joints[jts[h]].name===name) return wts[h]; return 0; };
for (let i=0;i<count;i++){ let t=0,tw=0; for(let h=4*i;h<4*i+4;h++) if(wts[h]>tw){tw=wts[h];t=h;} dom[i]=joints[jts[t]].name; top[i]=tw; }
// tail weight stats by y bin
console.log("Tail weight (>0.01) verts by ybin: count / dominant breakdown / z-range");
const tailBones = [...new Set(joints.map(j=>j.name))].filter(n=>/Tail/i.test(n));
for (let yb=0; yb<1.35; yb+=0.1) {
  let n=0, zmin=9, zmax=-9, doms={};
  for (let i=0;i<count;i++){
    const y=pos[3*i+1]; if (y<yb||y>=yb+0.1) continue;
    let tw=0; for(const tb of tailBones) tw+=W(i,tb);
    if (tw>0.01){ n++; const z=pos[3*i+2]; zmin=Math.min(zmin,z); zmax=Math.max(zmax,z); doms[dom[i]]=(doms[dom[i]]||0)+1; }
  }
  if (n) console.log(` y ${yb.toFixed(1)}-${(yb+0.1).toFixed(1)}: n=${n} z[${zmin.toFixed(2)},${zmax.toFixed(2)}] dom:`, Object.entries(doms).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+":"+v).join(" "));
}
// arm weight verts by y bin (same side L)
console.log("Left arm weight (>0.01) verts by ybin: count, x-range, dominant breakdown");
const armBones = ["UpperArm.L","Forearm.L","Hand.L"];
for (let yb=0.3; yb<0.7; yb+=0.05) {
  let n=0, xmin=9, xmax=-9, doms={};
  for (let i=0;i<count;i++){
    const y=pos[3*i+1]; if (y<yb||y>=yb+0.05) continue;
    let aw=0; for(const ab of armBones) aw+=W(i,ab);
    if (aw>0.01){ const x=pos[3*i]; if(x<0) continue; n++; xmin=Math.min(xmin,x); xmax=Math.max(xmax,x); doms[dom[i]]=(doms[dom[i]]||0)+1; }
  }
  if (n) console.log(` y ${yb.toFixed(2)}-${(yb+0.05).toFixed(2)}: n=${n} x[${xmin.toFixed(2)},${xmax.toFixed(2)}] dom:`, Object.entries(doms).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+":"+v).join(" "));
}
// weight distribution for suspicious sets:
// (a) tail weight on y>0.35
let aN=0, aHead=0, aTail1=0, aTail3=0, aTail2=0, aChest=0, aHips=0, aOther=0;
for (let i=0;i<count;i++){ if(pos[3*i+1]<=0.35) continue; const tw=tailBones.reduce((s,tb)=>s+W(i,tb),0); if(tw<=0.01) continue; aN++; aHead+=W(i,"Head"); aChest+=W(i,"Chest"); aHips+=W(i,"Hips"); aTail1+=W(i,"Tail1"); aTail2+=W(i,"Tail2"); aTail3+=W(i,"Tail3"); }
console.log(`tail-weighted verts y>0.35: n=${aN} sum weights avg: Head ${(aHead/aN).toFixed(2)} Chest ${(aChest/aN).toFixed(2)} Hips ${(aHips/aN).toFixed(2)} Tail1 ${(aTail1/aN).toFixed(2)} Tail2 ${(aTail2/aN).toFixed(2)} Tail3 ${(aTail3/aN).toFixed(2)}`);
// (b) arm weight on y<0.43 (below paw bottom ~0.41) for L
for (const side of ["L","R"]) {
  const sign = side==="L"?1:-1;
  const ab = ["UpperArm."+side,"Forearm."+side,"Hand."+side];
  let n=0, sum=0, xmax=0, zmin=9, zmax=-9, ymin=9, ymax=-9;
  for (let i=0;i<count;i++){ const x=pos[3*i]*sign; if(x<0) continue; const aw=ab.reduce((s,b)=>s+W(i,b),0); if(aw<=0.01) continue; const y=pos[3*i+1]; if(y>0.435) continue; n++; sum+=aw; xmax=Math.max(xmax,pos[3*i]*sign); ymin=Math.min(ymin,y); ymax=Math.max(ymax,y); zmin=Math.min(zmin,pos[3*i+2]); zmax=Math.max(zmax,pos[3*i+2]); }
  console.log(`arm-weighted ${side} verts y<=0.435: n=${n} avg arm weight ${(sum/Math.max(1,n)).toFixed(2)} ymax ${ymax.toFixed(2)} x up to ${xmax.toFixed(2)} z[${zmin.toFixed(2)},${zmax.toFixed(2)}]`);
}
