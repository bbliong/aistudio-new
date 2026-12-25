import {selectMoves} from "../tools/production/army-motion.js";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Object3D} from "three";
import {measure,evaluateSolo} from "../tools/production/army-solo-pose.js";

const read=path=>readFileSync(new URL(path,import.meta.url));
const scene=JSON.parse(read("../tools/production/popo-army-solo.json"));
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
const rest=measure(joints), sample=t=>evaluateSolo(scene,t,rest);

test("Solo keeps six beats and the letter dialogue aligned",()=>{
  assert.equal(scene.cuts.length,6);
  assert.equal(scene.duration,66);
  let end=0;
  for(const l of scene.transcript){
    assert.ok(l.start>=end&&l.start<l.end&&l.end<=scene.duration,l.id);
    assert.equal(sample(l.start).cut.id,l.cutId,l.id);
    assert.equal(sample(l.end-.001).line.id,l.id);
    assert.ok(!l.text.includes("["),l.id);
    end=l.end;
  }
  assert.deepEqual(scene.letter.map(r=>r[1]),["hidden","pocket","open","crumple","stow"]);
  assert.deepEqual(scene.rifle.map(r=>r[1]),["hug","lean","hands"]);
});

test("Solo poses scrub the whole timeline without drift",()=>{
  const original=sample(26);
  for(let i=0;i<=scene.fps*scene.duration;i++){
    const t=i/scene.fps,{frame,wrists}=sample(t);
    for(const [name,q] of Object.entries(frame.rotations))
      assert.ok(profile.joints[name]&&Math.abs(q.length()-1)<1e-6,name+" "+t);
    for(const [name,w] of Object.entries(frame.controls))
      assert.ok(profile.controls[name]&&w>=0&&w<=1,name+" "+t);
    assert.ok(wrists.L.isVector3&&wrists.R.isVector3);
  }
  assert.deepEqual(original,sample(26));
  // Tangan selebar tepi surat setinggi dada, lalu meremas lebih rapat.
  // Target lama terlalu rendah/jauh dari bahu: lengan lurus penuh
  // menyilang torso dan tangan tenggelam di badan/surat.
  const hold=sample(16).wrists;
  assert.ok(hold.L.distanceTo(hold.R)>.45&&hold.L.distanceTo(hold.R)<.6);
  assert.ok(hold.L.y>.45&&hold.R.y>.45);
  assert.ok(sample(50).wrists.L.distanceTo(sample(50).wrists.R)<.45);
  // Duduk bersandar: kaki di tanah di depan badan, bukan target kaki
  // berdiri di bawah pinggul (pose berlutut); berdiri lagi saat lari.
  assert.ok(sample(26).feet.L.z>.3&&sample(26).feet.R.z>.25);
  assert.ok(Math.abs(sample(60).feet.L.z)<.1&&Math.abs(sample(60).feet.R.z)<.1);
  // Kesedihan memuncak di beat pilu/patah hati, berani di akhir.
  assert.ok(sample(26).sad>.8);
  assert.ok(sample(38).sad>.8);
  assert.ok(sample(62).emotions.brave>.9);
});

test("Solo clips exist in the shared library for the cast",()=>{
  const index=selectMoves(scene,JSON.parse(read(folder+"clips.json")));
  assert.equal(index.clips.length,5);
  assert.ok(index.clips.every(c=>c.libraryId==="halo_meshy_all_anims"));
});
