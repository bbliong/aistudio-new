import {selectMoves} from "../tools/production/army-motion.js";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Object3D} from "three";
import {measure,evaluateAirport} from "../tools/production/airport-pose.js";

const read=path=>readFileSync(new URL(path,import.meta.url));
const scene=JSON.parse(read("../tools/production/popo-airport-farewell.json"));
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
const rest=measure(joints);
const actors=Object.fromEntries(scene.actors.map(a=>[a.id,{...a,duration:scene.duration,fps:scene.fps}]));
const sample=(id,t)=>evaluateAirport(actors[id],t,rest);

test("Airport keeps seven beats and the farewell dialogue aligned",()=>{
  assert.equal(scene.cuts.length,7);
  assert.equal(scene.duration,76);
  let end=0;
  for(const l of scene.transcript){
    assert.ok(l.start>=end&&l.start<l.end&&l.end<=scene.duration,l.id);
    const cut=scene.cuts.find(c=>c.id===l.cutId);
    assert.ok(cut&&l.start>=cut.start&&l.end<=cut.end,l.id);
    assert.equal(sample(l.speaker,l.end-.001).line.id,l.id);
    assert.ok(!l.text.includes("["),l.id);
    end=l.end;
  }
  // Dialog bergantian A/B persis urutan naskah 7 beat.
  assert.deepEqual([...new Set(scene.transcript.map(l=>l.cutId))],
    ["F01","F02","F03","F04","F05","F06","F07"]);
  assert.deepEqual(scene.suitcase.map(r=>r[1]),["held","stand","pull","held"]);
  // Kamera menutup seluruh durasi tanpa celah.
  let camEnd=0;
  for(const shot of scene.camera){assert.equal(shot[0],camEnd);camEnd=shot[1];}
  assert.equal(camEnd,scene.duration);
});

test("Airport poses scrub the whole timeline without drift",()=>{
  const original=sample("b",36);
  for(const id of ["a","b"]){
    for(let i=0;i<=scene.fps*scene.duration;i++){
      const t=i/scene.fps,{frame,wrists}=sample(id,t);
      for(const [name,q] of Object.entries(frame.rotations))
        assert.ok(profile.joints[name]&&Math.abs(q.length()-1)<1e-6,name+" "+t);
      for(const [name,w] of Object.entries(frame.controls))
        assert.ok(profile.controls[name]&&w>=0&&w<=1,name+" "+t);
      assert.ok(wrists.L.isVector3&&wrists.R.isVector3);
    }
  }
  assert.deepEqual(original,sample("b",36));
  // Pelukan: kedua tangan lebar melingkari sisi pasangan, setinggi dada.
  const hug=sample("a",50).wrists;
  assert.ok(hug.L.distanceTo(hug.R)>.7);
  assert.ok(hug.L.y>.8&&hug.R.y>.8);
  // Usap air mata pasangan: tangan kanan naik setinggi wajah.
  assert.ok(sample("a",44.6).wrists.R.y>1.25);
  // Genggam koper: tangan kanan turun setinggi pinggul di samping badan.
  const grip=sample("a",4).wrists.R;
  assert.ok(grip.y<.95&&Math.abs(grip.x)>.35);
  // Emosi: B berkaca-kaca saat pura kuat, pecah tangis, mata terpejam
  // saat pelukan; A sendu di akhir.
  assert.ok(sample("b",15).sad>.4&&sample("b",15).sad<.62);
  assert.ok(sample("b",36).sad>.9);
  assert.ok(sample("b",50).emotions.closed>.9);
  assert.ok(sample("a",72).emotions.wistful>.9);
  assert.ok(Math.max(...Array.from({length:61},(_,i)=>sample("b",12+i*.1).frame.controls["face.Quiver"]))>.8);
});

test("Airport clips exist in the shared library for the cast",()=>{
  const index=JSON.parse(read(folder+"clips.json"));
  for(const id of ["a","b"]){
    const moves=selectMoves({...actors[id],characterId:"popo",revision:"r016"},index);
    assert.ok(moves.clips.length>=3);
    assert.ok(moves.clips.every(c=>c.libraryId==="halo_meshy_all_anims"));
  }
});
