// Popo v3 only. Run from repo root with the original Popo-v3.glb.
import fs from "node:fs";
import {createHash} from "node:crypto";
import {Vector3,MathUtils} from "three";
import assert from "node:assert/strict";

const dir="production/candidates/popo/r003/";
const src=fs.readFileSync(process.argv[2]);
const hash=data=>createHash("sha256").update(data).digest("hex");
const profile=JSON.parse(fs.readFileSync(dir+"profile.json"));
assert.equal(hash(src),profile.source.inputGlbSha256??profile.asset.sha256);
assert(!fs.existsSync(dir+"READY.json"),"Use an unsealed working copy");
const end=20+src.readUInt32LE(12);
const doc=JSON.parse(src.subarray(20,end));
function vectors(index){
  const a=doc.accessors[index],v=doc.bufferViews[a.bufferView];
  assert(a.type==="VEC3" && a.componentType===5126 && !a.sparse && !v.byteStride);
  return new Float32Array(src.buffer,src.byteOffset+end+8+v.byteOffset+(a.byteOffset??0),a.count*3);
}
const smooth=MathUtils.smootherstep;
for(const [side,sign] of [["L",1],["R",-1]])for(const part of ["Lengan","Tangan"]){
  const node=doc.nodes.find(n=>n.name==="SM_"+part+"."+side);
  const {POSITION,NORMAL}=doc.meshes[node.mesh].primitives[0].attributes;
  const positions=vectors(POSITION),normals=vectors(NORMAL);
  const p=new Vector3(),n=new Vector3(),target=new Vector3();
  const min=new Vector3(Infinity,Infinity,Infinity),max=min.clone().negate();
  for(let i=0;i<positions.length;i+=3){
    p.fromArray(positions,i);
    n.fromArray(normals,i);
    // Use a shared elliptical cross-section at the wrist. Keep palm and fingers intact.
    const w=smooth(p.y,.795,.866)*(1-smooth(p.y,.90,1.025));
    if(w>0){
      const x=sign*(.432+.08*(p.y-.88)),z=.189-.16*(p.y-.88);
      const dx=p.x-x,dz=p.z-z;
      const r=Math.hypot(dx/.089,dz/.077);
      if(r>.35){
        const scale=MathUtils.lerp(1,1/r,w*smooth(r,.35,.86));
        p.x=x+dx*scale;
        p.z=z+dz*scale;
        target.set(dx,.16*dz-.08*sign*dx,dz*1.34).normalize();
        n.lerp(target,w).normalize();
      }
    }
    if(part==="Lengan" && p.y>1.31){
      // Fade the shoulder cap into the chest lighting near their intersection.
      const radius=Math.hypot(p.x/.41,p.z/.36);
      target.set(p.x,.11,p.z*1.25).normalize();
      n.lerp(target,smooth(p.y,1.31,1.49)*(1-smooth(radius,1,1.32))).normalize();
    }
    min.min(p);max.max(p);
    p.toArray(positions,i);n.toArray(normals,i);
  }
  Object.assign(doc.accessors[POSITION],{min:min.toArray(),max:max.toArray()});
}
const json=Buffer.from(JSON.stringify(doc));
const padded=Buffer.alloc(Math.ceil(json.length/4)*4,32);
json.copy(padded);
const out=Buffer.concat([src.subarray(0,20),padded,src.subarray(end)]);
out.writeUInt32LE(out.length,8);
out.writeUInt32LE(padded.length,12);
fs.writeFileSync(profile.asset.glb,out);
profile.source.inputGlbSha256??=profile.asset.sha256;
profile.source.buildCommand="node project/showcase/tools/production/smooth-popo-wrists.mjs Popo-v3.glb";
profile.asset.sha256=hash(out);
profile.state="draft";
fs.writeFileSync(dir+"profile.json",JSON.stringify(profile,null,2)+"\n");
