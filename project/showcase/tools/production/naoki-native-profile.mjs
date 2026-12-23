import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ROOT, readJson, sha256 } from "./workspace.mjs";
import { validateProfile } from "./validate-profile.mjs";

const base="production/candidates/naoki/";
const p=readJson(base+"r002/profile.json");
const dir=resolve(ROOT,base+"r003");
if(existsSync(resolve(dir,"READY.json"))||existsSync(resolve(dir,"profile.json")))throw Error("Existing revision");
p.state="draft";
p.revision="r003";
p.evidence={};
p.source.buildCommand="blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/production/upgrade_facial_rig.py -- --native-gaze --id naoki --source "+p.source.blend+" --output "+base+"r003";
p.source.blenderVersion="5.3.1";
for(const [obj,k] of [[p.asset,"glb"],[p.source,"blend"]]){
  obj[k]=obj[k].replace("/r002/","/r003/");
  obj.sha256=sha256(readFileSync(resolve(ROOT,obj[k])));
}
for(const [role,target] of Object.entries({
  "face.LookLeft":"GazeLeft","face.LookRight":"GazeRight","face.LookUp":"GazeUp","face.LookDown":"GazeDown",
  "mouth.smile":"SoftSmile","face.Smirk.L":"CrookedSmile_L","face.Smirk.R":"CrookedSmile_R",
  "face.EyeWide":"StartledEyes","face.Squint.L":"Squint_L","face.Squint.R":"Squint_R"
})){
  p.controls[role]??=[{kind:"morph",range:[0,1],gain:1}];
  p.capabilities[role]??={status:"native",fallback:null};
  Object.assign(p.controls[role][0],{node:p.controls["face.BrowLift.L"][0].node,target});
  p.capabilities[role].reason="Naoki_Senyum / "+target;
}
console.log(validateProfile(p));
writeFileSync(resolve(dir,"profile.json"),JSON.stringify(p,null,2)+"\n");
