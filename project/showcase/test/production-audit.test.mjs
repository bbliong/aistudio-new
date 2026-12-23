import test from "node:test";
import assert from "node:assert/strict";
import { audit, baseline } from "../tools/production/audit-glb.mjs";
import { parseGlb } from "../tools/production/glb.mjs";
import { readJson, selectedCharacters } from "../tools/production/workspace.mjs";

function fixture(doc) {
  const json = Buffer.from(JSON.stringify({asset:{version:"2.0"},...doc}));
  const buf = Buffer.alloc(20 + Math.ceil(json.length/4)*4,32);
  buf.write("glTF");
  buf.writeUInt32LE(2,4);
  buf.writeUInt32LE(buf.length,8);
  buf.writeUInt32LE(buf.length-20,12);
  buf.write("JSON",16);
  json.copy(buf,20);
  return buf;
}

test("GLB rejects truncation, oversized chunks and invalid references",()=>{
  const b = fixture({});
  assert.throws(()=>parseGlb(b.subarray(0,13)),/header/);
  assert.throws(()=>parseGlb(b.subarray(0,-1)),/length/);
  b.writeUInt32LE(b.length,12);
  assert.throws(()=>parseGlb(b),/chunk/);
  for (const nodes of [[{children:[4]}],[{children:[0]}],[{mesh:9}],[{skin:0}]])
    assert.throws(()=>audit(parseGlb(fixture({nodes})),"bad"),/Invalid|Cycle/);
});

test("GLB reports ambiguous names by index and respects scene membership",()=>{
  const nodes=[{name:"Ear.L",children:[1],scale:[0,0,0]},{name:"Ear.L"},{name:"EarL"}];
  const a=audit(parseGlb(fixture({nodes,scenes:[{nodes:[0]}]})),"unit");
  assert.deepEqual(a.ambiguous.nodes["Ear.L"],[0,1]);
  assert.deepEqual(a.ambiguous.sanitizedNodes.EarL,[0,1,2]);
  assert.equal(a.nodes[1].parent,0);
  assert.equal(a.nodes[1].restVisible,false);
  assert.equal(a.nodes[2].inScene,false);
});

test("pilot reports match the actual binaries, skin slots, morph and clip targets",()=>{
  for (const {id,model} of selectedCharacters([])) {
    const a = baseline(model,id);
    assert.deepEqual(a,readJson(`production/reviews/${id}/baseline/audit.json`));
    assert.throws(()=>baseline({...model,bytes:0},id),/Roster mismatch/);
    if (id==="naoki") {
      assert.equal(a.ambiguous.nodes["mixamorig:Hips"].length,7);
      assert.equal(a.animations.length,14);
      assert.equal(a.skins[5].meshNodes.length,2);
      assert.ok(a.animations.some(c=>c.tracks.some(t=>t.path==="weights")));
    } else {
      assert.ok(a.skins[0].joints.some(j=>j.name==="Ear.L"));
      assert.equal(a.animations.length,0);
    }
  }
});
