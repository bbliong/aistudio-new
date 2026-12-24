import {selectMoves} from "../tools/production/army-motion.js";
import {outfit} from "../tools/production/army-costume.js";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Object3D} from "three";
import {measure,evaluate} from "../tools/production/army-pose.js";

const read=path=>readFileSync(new URL(path,import.meta.url));
const scene=JSON.parse(read("../tools/production/popo-army.json"));
const folder="../../../production/candidates/popo/r016/";
const profile=JSON.parse(read(folder+"profile.json"));
const binary=read(folder+"popo_showcase.glb");
const {nodes}=JSON.parse(binary.subarray(20,20+binary.readUInt32LE(12)));
const bones=nodes.map(n=>{
  const o=new Object3D();
  if(n.translation)o.position.fromArray(n.translation);
  if(n.rotation)o.quaternion.fromArray(n.rotation);
  if(n.scale)o.scale.fromArray(n.scale);
  return o;
});
nodes.forEach((n,i)=>n.children?.forEach(c=>bones[i].add(bones[c])));
const joints=new Map(Object.entries(profile.joints).map(([key,[ref]])=>[key,[bones[ref.node]]]));
const rest=measure(joints), sample=t=>evaluate(scene,t,rest);

test("Army keeps seven beats and Indonesian dialogue aligned",()=>{
  assert.equal(scene.cuts.length,7);
  assert.equal(scene.transcript.length,26);
  let end=0;
  for(const l of scene.transcript){
    assert.ok(l.start>=end&&l.start<l.end&&l.end<=scene.duration,l.id);
    assert.equal(sample(l.start).cut.id,l.cutId,l.id);
    assert.equal(sample(l.end-.001).line.id,l.id);
    end=l.end;
  }
  assert.deepEqual(scene.rifle.map(r=>r[1]),["hands","low","sling"]);
});

test("Army poses scrub the whole timeline without drift",()=>{
  const original=sample(42.5);
  for(let i=0;i<=scene.fps*scene.duration;i++){
    const t=i/scene.fps,{frame,feet,wrists}=sample(t);
    for(const [name,q] of Object.entries(frame.rotations))
      assert.ok(profile.joints[name]&&Math.abs(q.length()-1)<1e-6,name+" "+t);
    for(const [name,w] of Object.entries(frame.controls))
      assert.ok(profile.controls[name]&&w>=0&&w<=1,name+" "+t);
    for(const s of ["R","L"])assert.ok(Math.abs(feet[s].y-.21)<.001,"foot "+s+" "+t);
    assert.ok(wrists.L.isVector3&&wrists.R.isVector3);
  }
  assert.deepEqual(original,sample(42.5));
  // Genggam dua tangan: pergelangan berdekatan saat carry/aim, terpisah saat menyeka.
  assert.ok(sample(5).wrists.L.distanceTo(sample(5).wrists.R)<.85);
  assert.ok(sample(54).wrists.L.y>sample(54).wrists.R.y+.7);
});

test("Army clips exist in the shared library for the cast",()=>{
  const index=selectMoves(scene,JSON.parse(read(folder+"clips.json")));
  assert.equal(index.clips.length,9);
  assert.ok(index.clips.every(c=>c.libraryId==="halo_meshy_all_anims"));
});

test("Army costume is reversible and adds helmet/backpack/pouches",()=>{
  const body={name:"SM_Tubuh",isSkinnedMesh:true,material:{clone:()=>({})},
    skeleton:{bones:[]},geometry:{clone:()=>({attributes:{position:{count:0}},setAttribute(){}})}};
  const bib={name:"SM_Rumbai",visible:true},original={...body};
  const head=new Object3D(),chest=new Object3D(),hips=new Object3D();
  const dress=outfit({joints:new Map([["Head",[head]],["Chest",[chest]],["Hips",[hips]]]),
    scene:{traverse:f=>[body,bib].forEach(f)}});
  dress("army",1);
  assert.notEqual(body.material,original.material);
  assert.equal(bib.visible,false);
  const gear=[...head.children,...chest.children,...hips.children];
  assert.equal(gear.length,4);
  assert.ok(gear.every(o=>o.visible));
  dress("off",2);
  assert.ok(gear.every(o=>!o.visible));
  assert.deepEqual(body,original);
  assert.equal(bib.visible,true);
});
