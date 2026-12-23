// Run after naoki_v10.py, passing the original v10.glb from the same export.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { gazeRotation } from "../../engine/production/naoki-v10.js";
const dir="production/candidates/naoki/r004/";
const json=path=>JSON.parse(readFileSync(path));
const hash=path=>createHash("sha256").update(readFileSync(path)).digest("hex");
const save=(file,data)=>writeFileSync(dir+file+".json",JSON.stringify(data,null,2)+"\n");
assert(!existsSync(dir+"READY.json"));
const p=json("production/candidates/naoki/r002/profile.json");
const poses=json(dir+"gaze.json");
const file=readFileSync(process.argv[2]), end=20+file.readUInt32LE(12);
const model=JSON.parse(file.subarray(20,end));
const node=name=>model.nodes.findIndex(n=>n.name===name);
const body=node("Naoki · Face & Body");
assert.equal(model.skins.length,1);
p.eyeMounts=["L","R"].map((side,i)=>{
  const index=node("Gaze Mount."+side);
  const mount={node:index,rest:model.nodes[index].rotation};
  for(const k of ["left","right","center","up"])mount[k]=poses[k][i];
  model.nodes[index].rotation=gazeRotation(mount,0,0).toArray();
  return mount;
});
// Preserve the entire binary chunk, including all shape keys, UVs and textures.
const data=Buffer.from(JSON.stringify(model));
const padded=Buffer.alloc(Math.ceil(data.length/4)*4,32);
data.copy(padded);
const out=Buffer.concat([file.subarray(0,20),padded,file.subarray(end)]);
out.writeUInt32LE(out.length,8);
out.writeUInt32LE(padded.length,12);
const glb=dir+"naoki-v10.glb", blend=dir+"Naoki.blend";
writeFileSync(glb,out);
p.source={blend,sha256:hash(blend),blenderVersion:"5.3.1",buildCommand:"blender -b --factory-startup --disable-autoexec -P blender/tools/production/naoki_v10.py -- Naoki-eye-rig-v10.blend && node project/showcase/tools/production/naoki-v10.mjs Naoki-eye-rig-v10.glb",inputGlbSha256:hash(process.argv[2])};
p.asset={...p.asset,glb,sha256:hash(glb),restPose:"Mata Tengah"};
Object.assign(p,{family:"naoki_human",revision:"r004",state:"draft",controls:{},capabilities:{},visibility:[],exceptions:[],evidence:{},clipIndex:dir+"clips.json",presets:dir+"presets.json"});
p.skins=[{index:0,rootNode:node("mixamorig:Hips"),jointCount:34,meshNodes:[body],driver:"Naoki · Body Rig"}];
for(const [role,[{sourceName}]] of Object.entries(p.joints)){
  assert(model.skins[0].joints.includes(node(sourceName)));
  p.joints[role]=[{skin:0,node:node(sourceName),sourceName}];
}
const roles={Senyum:"mouth.grin",SoftSmile:"mouth.smile","Mulut A":"mouth.open","Mulut Tertawa":"mouth.laugh","S/Z · Koreksi gigi transisi":"mouth.teeth"};
const targets=model.meshes[model.nodes[body].mesh].extras.targetNames;
for(const target of targets){
  const role=roles[target]??target.replace(/^Mulut /,"mouth.").replaceAll("/","").replace(/^(?!mouth\.)/,"face.").replace("_",".").replace("CrookedSmile","Smirk").replace("Blink","blink");
  p.controls[role]=[{kind:"morph",node:body,target,range:[0,1],gain:1}];
  p.capabilities[role]={status:"native",reason:target};
}
assert.equal(Object.keys(p.controls).length,41);
const clips=json("production/registry/motion-library.json").clips.filter(c=>c.library===p.libraries[0].id)
  .map(({id,sourceName,library,sourceIndex,durationSec,fbxSource,category,loopable})=>({
    id,sourceName,library,sourceIndex,duration:durationSec,fbxSource,category,loop:loopable,
    rig:p.family,mask:"all",rootMode:"in_place",adaptArms:category==="dance"||/GangnamStyle|MacarenaDance/.test(sourceName),status:"unreviewed"
  }));
assert.equal(new Set(clips.map(c=>c.sourceName)).size,688);
save("clips",{contractVersion:"1.0",characterId:"naoki",revision:p.revision,clips});
save("presets",{soft:{"mouth.smile":.85},jahil:{"face.Smirk.L":1,"face.BrowOuterUp.R":.93},surprise:{"face.EyeWide":.7}});
save("profile",p);
