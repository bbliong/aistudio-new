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
const armW = i => W(i,"UpperArm.L")+W(i,"Forearm.L")+W(i,"Hand.L");
// grid: rows y, cols z; each cell avg arm weight for x in [0.24,0.30) and count
for (const [lo,hi,label] of [[0.24,0.30,"x 0.24-0.30 (torso side)"],[0.30,0.34,"x 0.30-0.34"],[0.34,0.46,"x 0.34-0.46 (paw)"]]) {
  console.log("=== "+label);
  const ys=[0.34,0.38,0.42,0.46,0.50,0.54,0.58,0.62], zs=[0.0,0.05,0.10,0.15,0.20,0.25,0.30,0.35];
  let head="       "; for(let z=0;z<zs.length-1;z++) head+=`z${zs[z].toFixed(2)} `.padEnd(8); console.log(head);
  for(let y=0;y<ys.length-1;y++){
    let line=`y${ys[y].toFixed(2)} `;
    for(let z=0;z<zs.length-1;z++){
      let n=0,aw=0,ua=0,fa=0,ha=0,torso=0;
      for(let i=0;i<count;i++){ const x=pos[3*i],py=pos[3*i+1],pz=pos[3*i+2]; if(x<lo||x>=hi||py<ys[y]||py>=ys[y+1]||pz<zs[z]||pz>=zs[z+1]) continue; n++; aw+=armW(i); ua+=W(i,"UpperArm.L"); fa+=W(i,"Forearm.L"); ha+=W(i,"Hand.L"); torso+=W(i,"Chest")+W(i,"Hips"); }
      line += (n? `${(aw/n).toFixed(2)}(${n})`.padEnd(8) : "   .    ");
    }
    console.log(line);
  }
}
// summary of arm weights by region
let tot=0, below=0, side=0, arm=0;
for(let i=0;i<count;i++){ const x=pos[3*i],y=pos[3*i+1]; if(x<=0) continue; const aw=armW(i); tot+=aw; if(y<0.445 && x<0.30) below+=aw; else if(x<0.30) side+=aw; else arm+=aw; }
console.log(`Left arm weight sums: total ${tot.toFixed(1)} | flank(y<.445,x<.30) ${below.toFixed(1)} | shoulder-side(x<.30,y>=.445) ${side.toFixed(1)} | protruding arm(x>=.30) ${arm.toFixed(1)}`);
// what if we sum by vertex count with arm weight > 0.25 in flank:
let nf=0; for(let i=0;i<count;i++){ if(pos[3*i]>0 && pos[3*i]<0.30 && pos[3*i+1]<0.445 && armW(i)>0.25) nf++; } console.log("flank verts with arm weight >0.25:", nf);
