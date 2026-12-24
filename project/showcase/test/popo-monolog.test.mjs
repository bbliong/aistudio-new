import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluate } from "../tools/production/popo-acting.js";

const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url)));
const scene = read("../tools/production/popo-monolog.json");
const profile = read(`../../../production/candidates/popo/${scene.revision}/profile.json`);

test("Popo monologue has seven chapters with readable, non-overlapping cues",()=>{
  assert.deepEqual(scene.cuts.map(c=>c.label),["Netral","Senang","Terkejut","Cemas","Marah","Sedih","Lega"]);
  assert.equal(scene.transcript.length,24);
  let previous=0;
  for(const line of scene.transcript){
    assert.ok(line.start>=previous && line.start<line.end && line.end<=scene.duration);
    assert.equal(evaluate(scene,line.start).cut.id,line.cutId);
    assert.equal(evaluate(scene,line.end-.001).line.id,line.id);
    assert.equal(line.actorId,profile.characterId);
    previous=line.end;
  }
});

test("Popo shoulder refit keeps r012 choreography and expression timing",()=>{
  for(const t of [0,1,6.94,9.26,10.3,20.5,29,41,49,63]){
    assert.deepEqual(evaluate({...scene,revision:"r013"},t),evaluate({...scene,revision:"r012"},t));
  }
});

test("All silent Popo frames use available joints, visemes and controls",()=>{
  for(let i=0;i<scene.duration*30;i++){
    const {frame,line}=evaluate(scene,i/30);
    if(!line) assert.deepEqual(frame.dialog,{});
    for(const [name,rotation] of Object.entries(frame.rotations)){
      assert.ok(profile.joints[name],name);
      assert.ok(Math.abs(rotation.length()-1)<1e-6);
    }
    for(const [name,w] of Object.entries(frame.controls)){
      assert.ok(profile.controls[name],name);
      assert.ok(w>=0 && w<=1,name);
    }
    for(const key of Object.keys(frame.dialog)) assert.ok(profile.controls["mouth."+key],key);
  }
  const first=evaluate(scene,20.5);
  evaluate(scene,62);
  assert.deepEqual(first,evaluate(scene,20.5));
  assert.ok(first.frame.controls["face.EyeWide.L"]>.9);
  assert.ok(evaluate(scene,49).frame.controls["mouth.frown"]>.6);
  assert.ok(evaluate(scene,64).frame.controls["mouth.smile"]>.8);
});
