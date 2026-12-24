import {selectMoves} from "../tools/production/army-motion.js";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Object3D} from "three";
import {measure,evaluateBattle} from "../tools/production/army-battle-pose.js";

const read=path=>readFileSync(new URL(path,import.meta.url));
const scene=JSON.parse(read("../tools/production/popo-army-battle.json"));

function restFor(folder,glb){
  const profile=JSON.parse(read(folder+"profile.json"));
  const binary=read(folder+glb);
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
  return {profile,rest:measure(joints)};
}
const {profile,rest}=restFor("../../../production/candidates/popo/r016/","popo_showcase.glb");
const actorScript=id=>({...scene.actors.find(a=>a.id===id),duration:scene.duration,fps:scene.fps});

test("Battle keeps seven beats, two actors and alternating fire",()=>{
  assert.equal(scene.cuts.length,7);
  assert.equal(scene.actors.length,2);
  assert.equal(scene.transcript.length,25);
  let end=0;
  for(const l of scene.transcript){
    assert.ok(l.start>=end&&l.start<l.end&&l.end<=scene.duration,l.id);
    const cut=scene.cuts.find(c=>c.start<=l.start&&l.start<c.end);
    assert.equal(cut.id,l.cutId,l.id);
    end=l.end;
  }
  // Kedua sisi benar-benar menembak, dan tembakan bergantian per beat serangan.
  const byShooter={a:0,b:0};
  for(const [t,shooter] of scene.shots){
    assert.ok(t>=0&&t<=scene.duration);
    byShooter[shooter]++;
  }
  assert.ok(byShooter.a>=20&&byShooter.b>=20,JSON.stringify(byShooter));
  const inBeat=(s,e,who)=>scene.shots.some(([t,w])=>t>=s&&t<e&&w===who);
  assert.ok(inBeat(8,19,"a")&&!inBeat(8,19,"b"),"beat 2 hanya kiri menyerang");
  assert.ok(inBeat(19,29,"b")&&!inBeat(19,29,"a"),"beat 3 hanya kanan membalas");
  assert.ok(inBeat(29,40,"a")&&inBeat(29,40,"b"),"beat 4 duel dua arah");
  // Jeda hening sebelum serangan terakhir: tanpa tembakan & tanpa dialog.
  assert.ok(!scene.shots.some(([t])=>t>=50.2&&t<=51.8),"hening tanpa tembakan");
  assert.ok(!scene.transcript.some(l=>l.start<51.8&&l.end>50.2),"hening tanpa dialog");
  // Gerak baru benar-benar dipakai kedua aktor: lari, guling, lompat, merangkak.
  const clips=id=>scene.actors.find(a=>a.id===id).motion.map(m=>m.clip);
  for(const id of ["a","b"]){
    const c=clips(id);
    assert.ok(c.filter(n=>n==="Run_and_Shoot").length>=2,id+" lari menembak");
    assert.ok(c.filter(n=>n.startsWith("Roll_")).length>=3,id+" guling berkali-kali");
    assert.ok(c.filter(n=>n.includes("Jump")).length>=2,id+" lompat");
    assert.ok(c.filter(n=>n.startsWith("Crawl_")).length>=2,id+" merangkak");
  }
  // Kamera menutup seluruh durasi tanpa celah dan benar-benar berpindah shot.
  assert.ok(scene.camera.length>=20);
  let covered=0;
  for(const [a,b] of scene.camera){assert.equal(a,covered);covered=b;}
  assert.equal(covered,scene.duration);
});

test("Battle poses scrub the whole timeline for both actors without drift",()=>{
  for(const id of ["a","b"]){
    const script=actorScript(id),sample=t=>evaluateBattle(script,t,rest);
    const original=sample(48.5);
    for(let i=0;i<=scene.fps*scene.duration;i++){
      const t=i/scene.fps,{frame,feet,wrists}=sample(t);
      for(const [name,q] of Object.entries(frame.rotations))
        assert.ok(profile.joints[name]&&Math.abs(q.length()-1)<1e-6,id+" "+name+" "+t);
      for(const [name,w] of Object.entries(frame.controls))
        assert.ok(profile.controls[name]&&w>=-.001&&w<=1.001,id+" "+name+" "+t+" "+w);
      for(const s of ["R","L"])assert.ok(Math.abs(feet[s].y-.21)<.001,id+" foot "+s+" "+t);
      assert.ok(wrists.L.isVector3&&wrists.R.isVector3);
    }
    assert.deepEqual(original,sample(48.5));
    // Genggam dua tangan rapat saat menembak, terpisah saat menyeka keringat.
    assert.ok(sample(id==="a"?14:23).wrists.L.distanceTo(sample(id==="a"?14:23).wrists.R)<.95,id+" grip");
    assert.ok(sample(60).wrists.L.y>sample(60).wrists.R.y+.7,id+" wipe");
  }
  // Emosi mengikuti alur: penyerang marah, yang berlindung tegang/panik.
  assert.ok(evaluateBattle(actorScript("a"),13,rest).rage>.8);
  assert.ok(evaluateBattle(actorScript("b"),13,rest).stress>.8);
  assert.ok(evaluateBattle(actorScript("b"),22,rest).rage>.8);
  assert.ok(evaluateBattle(actorScript("a"),22,rest).stress>.5);
  assert.ok(evaluateBattle(actorScript("a"),65,rest).happy>.8);
  assert.ok(evaluateBattle(actorScript("b"),65,rest).happy>.8);
  // Fokus membidik saat jeda hening, lelah sesudah serangan terakhir.
  assert.ok(evaluateBattle(actorScript("b"),51,rest).focus>.8);
  assert.ok(evaluateBattle(actorScript("a"),60,rest).tired>.8);
});

test("Battle clips exist in the shared library for both default actors",()=>{
  for(const [id,characterId,revision] of [["a","cupi","r003"],["b","ireng","r003"]]){
    const folder=`../../../production/candidates/${characterId}/${revision}/`;
    const index=selectMoves({...actorScript(id),characterId,revision},
      JSON.parse(read(folder+"clips.json")));
    assert.ok(index.clips.length>=12,id);
    assert.ok(index.clips.every(c=>c.libraryId==="halo_meshy_all_anims"));
  }
});
