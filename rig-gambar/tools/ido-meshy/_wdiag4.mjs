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
const W = (i, name) => { for (let h=4*i;h<4*i+4;h++) if (joints[jts[h]].name===name) return wts[h]; return 0; };
if (feet === "2") {
  // 2D table for Left side (x>0): rows y bins, cols x bins; cell = count + avg weights (Chest,Hips,UA,FA,Hand)
  console.log("LEFT SIDE: x bins from 0.20 to 0.46, y bins 0.30..0.65");
  const xs = [0.20,0.24,0.27,0.29,0.31,0.33,0.36,0.40,0.46];
  const ys = [0.30,0.35,0.40,0.45,0.50,0.55,0.60,0.66];
  for (let yi=0; yi<ys.length-1; yi++) {
    for (let xi=0; xi<xs.length-1; xi++) {
      let n=0, c=0, h=0, ua=0, fa=0, ha=0, zlo=9, zhi=-9;
      for (let i=0;i<count;i++){ const x=pos[3*i], y=pos[3*i+1]; if(x<xs[xi]||x>=xs[xi+1]||y<ys[yi]||y>=ys[yi+1]) continue; n++; c+=W(i,"Chest"); h+=W(i,"Hips"); ua+=W(i,"UpperArm.L"); fa+=W(i,"Forearm.L"); ha+=W(i,"Hand.L"); const z=pos[3*i+2]; zlo=Math.min(zlo,z); zhi=Math.max(zhi,z); }
      if (n) console.log(` y${ys[yi].toFixed(2)} x${xs[xi].toFixed(2)} n=${String(n).padStart(3)} Chest ${(c/n).toFixed(2)} Hips ${(h/n).toFixed(2)} UA ${(ua/n).toFixed(2)} FA ${(fa/n).toFixed(2)} Hand ${(ha/n).toFixed(2)} z[${zlo.toFixed(2)},${zhi.toFixed(2)}]`);
    }
  }
  console.log("\nTAIL REGION: tail-weighted verts y>0.25: (y,z) bins with avg tail weight and dominant counts");
  const th = [0.25,0.30,0.35,0.40,0.45,0.50,0.60,0.75,0.85,0.95,1.05,1.15];
  const zs = [-0.45,-0.35,-0.28,-0.22,-0.18,-0.14,-0.08];
  for (let yi=0; yi<th.length-1; yi++) for (let zi=0; zi<zs.length-1; zi++) {
    let n=0, tw=0, hw=0, cw=0, t3=0, t1=0, xhi=0;
    for (let i=0;i<count;i++){ const x=pos[3*i], y=pos[3*i+1], z=pos[3*i+2]; if(y<th[yi]||y>=th[yi+1]||z<zs[zi]||z>=zs[zi+1]||x<0) continue; const t=W(i,"Tail1")+W(i,"Tail2")+W(i,"Tail3"); if(t<=0.01) continue; n++; tw+=t; hw+=W(i,"Head"); cw+=W(i,"Chest"); t3+=W(i,"Tail3"); t1+=W(i,"Tail1"); xhi=Math.max(xhi,x); }
    if (n) console.log(` y ${th[yi].toFixed(2)}-${th[yi+1].toFixed(2)} z ${zs[zi].toFixed(2)}..${zs[zi+1].toFixed(2)}: n=${String(n).padStart(3)} avgTail ${(tw/n).toFixed(2)} (T1 ${(t1/n).toFixed(2)} T3 ${(t3/n).toFixed(2)}) Head ${(hw/n).toFixed(2)} Chest ${(cw/n).toFixed(2)} x<=${xhi.toFixed(2)}`);
  }
}
