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
// x histogram for L verts in arm slab y 0.40..0.56 z 0.09..0.23
console.log("x-histogram (0.005 bins) for left verts y 0.40-0.56, z 0.09-0.23:");
console.log(" xbin   n  avgArm avgFA avgHand avgUA avgChest avgHips  yRange");
for (let xb=0.25; xb<0.44; xb+=0.005) {
  let n=0, aw=0, fa=0, ha=0, ua=0, ch=0, hi=0, ymin=9, ymax=-9;
  for(let i=0;i<count;i++){ const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2]; if(x<xb||x>=xb+0.005||y<0.40||y>=0.56||z<0.09||z>=0.23) continue; n++; aw+=W(i,"UpperArm.L")+W(i,"Forearm.L")+W(i,"Hand.L"); ua+=W(i,"UpperArm.L"); fa+=W(i,"Forearm.L"); ha+=W(i,"Hand.L"); ch+=W(i,"Chest"); hi+=W(i,"Hips"); ymin=Math.min(ymin,y); ymax=Math.max(ymax,y); }
  if(n) console.log(` ${xb.toFixed(3)} ${String(n).padStart(3)}  ${(aw/n).toFixed(2)}  ${(fa/n).toFixed(2)}  ${(ha/n).toFixed(2)}  ${(ua/n).toFixed(2)}  ${(ch/n).toFixed(2)}  ${(hi/n).toFixed(2)}   y[${ymin.toFixed(2)},${ymax.toFixed(2)}]`);
}
// Also composition at shoulder top y 0.56-0.63, x 0.22-0.36, z 0.06-0.25
console.log("shoulder top y 0.56-0.64, x 0.22-0.36: avg weights");
for (const [x0,x1] of [[0.22,0.26],[0.26,0.29],[0.29,0.32],[0.32,0.36]]) {
  let n=0,ua=0,fa=0,ha=0,ch=0;
  for(let i=0;i<count;i++){ const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2]; if(x<x0||x>=x1||y<0.56||y>=0.64||z<0.06||z>=0.25) continue; n++; ua+=W(i,"UpperArm.L"); fa+=W(i,"Forearm.L"); ha+=W(i,"Hand.L"); ch+=W(i,"Chest"); }
  if(n) console.log(` x ${x0}-${x1} n=${n} UA ${(ua/n).toFixed(2)} FA ${(fa/n).toFixed(2)} Hand ${(ha/n).toFixed(2)} Chest ${(ch/n).toFixed(2)}`);
}
// z profile of tail-weighted verts y 0.28..0.50 x>=0
console.log("z-histogram for verts with tail weight>0.01, y 0.28-0.50:");
for (let zb=-0.46; zb<-0.10; zb+=0.02) {
  let n=0, tw=0, ymin=9, ymax=-9, xmax=0;
  for(let i=0;i<count;i++){ const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2]; if(x<0||z<zb||z>=zb+0.02||y<0.28||y>=0.50) continue; const t=W(i,"Tail1")+W(i,"Tail2")+W(i,"Tail3"); if(t<=0.01) continue; n++; tw+=t; ymin=Math.min(ymin,y); ymax=Math.max(ymax,y); xmax=Math.max(xmax,x); }
  if(n) console.log(` z ${zb.toFixed(2)}..${(zb+0.02).toFixed(2)}: n=${String(n).padStart(3)} avgTail ${(tw/n).toFixed(2)} y[${ymin.toFixed(2)},${ymax.toFixed(2)}] x<=${xmax.toFixed(2)}`);
}
