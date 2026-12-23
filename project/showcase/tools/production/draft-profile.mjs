import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { check } from "./glb.mjs";
import { ROOT, readJson, roster, selectedCharacters, isMain } from "./workspace.mjs";
import { validateProfile } from "./validate-profile.mjs";

function jointName(name) {
  const clean = name.replace(/^mixamorig:/,"");
  const match = /^(Left|Right)(.*)$/.exec(clean);
  if (!match) return clean;
  const limb = {Arm:"UpperArm",ForeArm:"Forearm",UpLeg:"Thigh",Leg:"Shin"}[match[2]] ?? match[2];
  return limb+"."+match[1][0];
}

function morphName(name,mesh) {
  if (["Kepal","Buka","Tunjuk","Genggam"].includes(name)) return "paw."+name+"."+mesh.match(/\.([LR])/)[1];
  if (/^Pose /.test(name)) return "transition."+name.slice(5);
  const aliases = {MouthOpen:"open","Jaw Open":"open",MouthLaugh:"laugh",Laugh:"laugh",
    SmileSmall:"smile",Smile:"smile",Frown:"frown",MouthFrown:"frown",MouthO:"O","Mouth O":"O",
    MouthSnarl:"snarl",Snarl:"snarl",Senyum:"baseSmile"};
  if (aliases[name]) return "mouth."+aliases[name];
  if (name.startsWith("Mouth ")) return "mouth."+name.slice(6);
  if (/^(Blink\.|BlinkTop_)/.test(name)) return "face.blink."+name.at(-1);
  return "face."+name.replace(/[ _]/g,".");
}

export function draft(c) {
  const base = "production/reviews/"+c.id+"/baseline/";
  const a = readJson(base+"audit.json"), comparison = readJson(base+"blender.json");
  check(a.summary.sha256===c.model.sha256 && comparison.glb.sha256===c.model.sha256 &&
    comparison.master.sha256===c.masterSha256,"Stale comparison "+c.id);
  const hero = c.variant==="jahil";
  const p = readJson("docs/animation-production/profile.template.json");
  Object.assign(p,{characterId:c.id,variant:c.variant,family:hero?"mixamo_multi":"halo_cat",
    baselineSha256:c.model.sha256,requiredControls:["face.blink.L","face.blink.R","mouth.open","mouth.smile"]});
  // A different rig cannot serve as the editable source of the Jahil export.
  if (!hero) Object.assign(p.source,{blend:c.masterCandidate,sha256:c.masterSha256});
  Object.assign(p.asset,{glb:c.model.path,sha256:c.model.sha256,metersPerUnit:1,forward:"+Z",up:"+Y",
    restHeight:comparison.glb.height,restPose:hero?"Naoki_Senyum":"REST"});
  p.evidence.turnaround=base+"glb.png";
  p.evidence.metrics=base+"blender.json";
  for (const s of a.skins) {
    const rootNode=s.rootNodes[0];
    const stageNode=a.nodes[rootNode].parent;
    const driver = hero ? a.nodes[stageNode].name : "primary";
    p.skins.push({index:s.index,rootNode,jointCount:s.joints.length,meshNodes:s.meshNodes,driver,stageNode});
    for (const j of s.joints) {
      (p.joints[jointName(j.name)]??=[]).push({skin:s.index,node:j.node,sourceName:j.name});
    }
  }
  for (const node of a.activeMeshNodes) {
    const n=a.nodes[node], m=a.meshes[n.mesh];
    const state=hero?p.skins[n.skin].driver:"primary";
    p.visibility.push({node,defaultVisible:!hero || state==="SmartRigArmature",owner:hero?"stage":"actor",states:[state]});
    for (const target of m.targets) {
      const role=morphName(target,m.name);
      (p.controls[role]??=[]).push({kind:"morph",node,target,range:[0,1],gain:1});
      p.capabilities[role]={status:"native",reason:"GLB morph "+target,fallback:null};
    }
  }
  for (const side of ["L","R"]) {
    const role="ear."+side;
    if (!hero) {
      p.controls[role]=[{kind:"joint",joint:"Ear."+side,axis:[1,0,0],rangeRad:[-.35,.35]}];
      p.requiredControls.push(role);
    }
    p.capabilities[role]={status:hero?"not_applicable":"native",reason:hero?"Human":"Ear."+side,fallback:null};
  }
  if (hero) p.capabilities["mouth.MBP"]={status:"missing",reason:"No dedicated lip seal",fallback:null};
  p.libraries=c.libraries.map(id=>({id,path:roster.libraries[id].path,sha256:roster.libraries[id].sha256}));
  p.exceptions.push({id:"source",owner:"Blender",impact:"Unverified round trip",
    reason:hero?"Different legacy armature":"Rest scale differs from GLB",
    workaround:"Keep baseline GLB unchanged until candidate comparison passes"});
  return p;
}

if (isMain(import.meta.url)) {
  for (const c of selectedCharacters(process.argv.slice(2))) {
    const p=draft(c);
    const result=validateProfile(p);
    const dir=resolve(ROOT,"production/candidates",c.id,p.revision);
    check(!existsSync(resolve(dir,"READY.json")),"Frozen package");
    mkdirSync(dir,{recursive:true});
    writeFileSync(resolve(dir,"profile.json"),JSON.stringify(p,null,2)+"\n",{flag:"wx"});
    console.log(result.id,Object.keys(p.joints).length,"roles",Object.keys(p.controls).length,"controls");
  }
}
