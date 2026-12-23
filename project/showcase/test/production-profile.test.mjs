import test from "node:test";
import assert from "node:assert/strict";
import { validateProfile } from "../tools/production/validate-profile.mjs";
import { auditLibraries } from "../tools/production/audit-libraries.mjs";
import { readJson, roster } from "../tools/production/workspace.mjs";

function draft() {
  const p=readJson("docs/animation-production/profile.template.json");
  const c=roster.characters.find(c=>c.id==="ido");
  const a=readJson("production/reviews/ido/baseline/audit.json");
  const s=a.skins[0], j=s.joints.find(j=>j.name==="Head");
  Object.assign(p,{characterId:c.id,variant:c.variant,baselineSha256:c.model.sha256,family:"halo_cat"});
  Object.assign(p.asset,{glb:c.model.path,sha256:c.model.sha256});
  p.skins=[{index:0,driver:"primary",rootNode:s.rootNodes[0],meshNodes:s.meshNodes,jointCount:s.joints.length}];
  p.joints.head=[{skin:0,node:j.node,sourceName:j.name}];
  p.controls.nod=[{kind:"joint",joint:"head",axis:[1,0,0],rangeRad:[-0.3,0.3]}];
  p.capabilities.nod={status:"native",reason:"head joint"};
  return p;
}

test("draft accepts a valid binding, reports omissions and never implies release",()=>{
  const p=draft();
  assert.ok(validateProfile(p,{required:["nod"]}).missing.includes("presets"));
  assert.throws(()=>validateProfile(p,{release:true}),/Draft/);
  assert.throws(()=>validateProfile({...p,state:"candidate"}),/Incomplete candidate/);
});
test("rejects wrong hashes, external paths, missing controls and duplicate bindings",()=>{
  const p=draft();
  assert.throws(()=>validateProfile({...p,asset:{...p.asset,sha256:"bad"}}),/SHA-256/);
  for (const glb of ["../other.glb","/tmp/other.glb","C:/other.glb","a/../../other.glb"])
    assert.throws(()=>validateProfile({...p,asset:{...p.asset,glb}}),/Unsafe/);
  assert.throws(()=>validateProfile(p,{required:["face.blink.L"]}),/Missing required/);
  p.joints.head.push(p.joints.head[0]);
  assert.throws(()=>validateProfile(p),/Ambiguous/);
});
test("shared report scans the libraries and identifies the old movie model",()=>{
  const a=auditLibraries();
  assert.deepEqual(a,readJson("production/reviews/shared/baseline/libraries.json"));
  assert.deepEqual(a.characters.filter(c=>!c.sameAsset).map(c=>c.id),["naoki"]);
  assert.equal(a.movieFiltersMeshByOldName,true);
});
