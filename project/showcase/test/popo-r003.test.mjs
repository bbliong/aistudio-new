import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { localFile, readJson, sha256 } from "../tools/production/workspace.mjs";
import { validateProfile } from "../tools/production/validate-profile.mjs";

import { loadGlb } from "../tools/production/glb.mjs";

function bindings(profile){
  const {doc}=loadGlb({path:profile.asset.glb,sha256:profile.asset.sha256});
  // Blender exports may reorder nodes. Compare the names actually bound to each role.
  return JSON.parse(JSON.stringify([profile.joints,profile.controls],
    (key,value)=>key==="node"?doc.nodes[value].name:value));
}

test("Popo v4 retains Halo bindings with separate left and right morphs on the unified body",()=>{
  const dir="production/candidates/popo/r003/";
  const ready=readJson(dir+"READY.json");
  for(const [path,hash] of Object.entries(ready.files)){
    assert.equal(sha256(readFileSync(localFile(dir+path))),hash,path);
  }
  const current=readJson(dir+"profile.json");
  const previous=readJson("production/candidates/popo/r002/profile.json");
  assert.deepEqual(validateProfile(current,{release:true}).missing,[]);
  assert.notEqual(current.asset.sha256,previous.asset.sha256);
  const expected=bindings(previous);
  for(const side of ["L","R"]) for(const pose of ["Kepal","Buka","Tunjuk","Genggam"]){
    const [ref]=expected[1]["paw."+pose+"."+side];
    ref.node="SM_Tubuh menyatu";
    ref.target=pose+"."+side;
  }
  assert.deepEqual(bindings(current),expected);
  const indexed=readJson(current.clipIndex);
  const baseline=readJson(previous.clipIndex);
  assert.deepEqual(indexed.clips.slice(0,baseline.clips.length),baseline.clips);
  const retargeted=indexed.clips.filter(c=>c.libraryId==="halo_retargeted_anims");
  assert.equal(retargeted.length,25);
  assert.ok(retargeted.every(c=>c.status==="unreviewed" && c.fbxSource));
  const showcase=indexed.clips.filter(c=>c.libraryId==="halo_showcase_anims");
  const dance=indexed.clips.filter(c=>c.libraryId==="halo_dance_192");
  assert.equal(showcase.length,154);
  assert.equal(dance.length,1);
  assert.equal(indexed.clips.length,188);
});
