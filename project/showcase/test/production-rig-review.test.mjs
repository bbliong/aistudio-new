import test from "node:test";
import assert from "node:assert/strict";
import { expressionStudy } from "../engine/production/naoki-expression.js";
import { readJson } from "../tools/production/workspace.mjs";
import { assetPath } from "../tools/asset-paths.mjs";
import { jahilControls } from "../engine/production/actor.js";
import { validateProfile } from "../tools/production/validate-profile.mjs";

test("r003 keeps painted eyes and widens them only on the surprise beat",()=>{
  const p=readJson("production/candidates/naoki/r003/profile.json");
  validateProfile(p);
  const body=p.controls["face.BrowLift.L"][0].node;
  for(const key of ["face.LookLeft","face.LookRight","face.LookUp","face.LookDown","face.EyeWide","mouth.smile","face.Smirk.L","face.Smirk.R"]){
    assert.equal(p.controls[key][0].node,body);
  }
  const a=expressionStudy([{name:"Senyum ke Jahil Asli",index:0,duration:4.54}]);
  let rises=0, wide=false;
  for(let i=0;i<=240;i++){
    const f=a.frame(i/240);
    const c=jahilControls({...f.controls,"face.LookLeft":f.gaze[0]},true);
    assert.equal(c["face.EyeActive"],0);
    if(!wide && c["face.EyeWide"]>0)rises++;
    wide=c["face.EyeWide"]>0;
    if(wide)assert.ok(i/30>=1.96 && i/30<=2.83);
    if(i/30>=3 && i/30<=5)assert.ok(!c["face.MouthActive"]);
  }
  assert.equal(rises,1);
  assert.equal(a.frame(3.45/8).controls["face.Smirk.L"],0);
  assert.equal(a.frame(4.26/8).controls["face.Smirk.L"],1);
});

test("Nine acting beats lead with gaze and return to neutral, r002 stays available",()=>{
  const p=readJson("production/candidates/naoki/r003/profile.json");
  assert.equal(assetPath("project/showcase/pilot-profiles/r002/naoki.glb"),readJson(assetPath("project/showcase/pilot-profiles/r002/naoki.json")).asset.glb);
  const a=expressionStudy([{name:"Senyum ke Jahil Asli",index:3,duration:4.54}]);
  assert.equal(a.beats.length,9);
  assert.deepEqual(a.frame(0),a.frame(1));
  assert.equal(a.frame(.1).gaze[0],1);
  assert.equal(a.frame(.1).controls["face.BrowLift.L"],0);
  assert.equal(a.frame(.75).clip,3);
  for(let i=0;i<=240;i++){
    const f=a.frame(i/240);
    for(const [key,v] of Object.entries(f.controls))assert.ok(p.controls[key] && v>=0 && v<=1,key);
    for(const [key,q] of Object.entries(f.rotations))assert.ok(p.joints[key] && Math.abs(1-q.length())<1e-6);
  }
});

test("FK results require real evaluated bilateral rotations and nonempty edge samples",()=>{
  const cast=readJson("production/registry/candidate.json").candidates;
  assert.equal(Object.keys(cast).length,12);
  for(const id of Object.keys(cast)){
    const a=readJson("production/reviews/rig-audit/"+id+".json");
    for(const [name,count] of [["hip_sit_squat",2],["knee_deep_bend",4]]){
      const r=a.poses[name];
      assert.equal(Object.keys(r.rotationErrorDeg).length,count);
      assert.ok(Math.max(...Object.values(r.rotationErrorDeg))<.2);
      assert.ok(r.healthy && r.evaluatedEdges>0 && r.p99EdgeStretchRatio>1);
    }
  }
});
