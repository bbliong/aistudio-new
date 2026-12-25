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
  assert.ok(scene.camera.length>=36,"shot list sinematik rapat");
  let covered=0;
  for(const [a,b] of scene.camera){assert.equal(a,covered);covered=b;}
  assert.equal(covered,scene.duration);
  // Kamera tidak boleh kembali flat menyamping seperti 2D: mayoritas shot
  // polar/orbit/over-shoulder relatif aktor, ada whip pan & bullet-cam
  // (ease whip/in), FOV bervariasi lebar aksi vs sempit close-up, dan
  // cut baku tembak (8-58 dtk) rapat, bukan shot lebar panjang.
  const polar=scene.camera.filter(s=>[s[2],s[3]].some(p=>p?.polar));
  assert.ok(polar.length>=24,"orbit/tracking/OTS polar "+polar.length);
  const eases=scene.camera.map(s=>s[6]?.ease);
  assert.ok(eases.filter(e=>e==="whip").length>=3,"whip pan antar petempur");
  assert.ok(eases.filter(e=>e==="in").length>=6,"dolly/bullet-cam menyerbu");
  const fovs=scene.camera.flatMap(s=>s[6]?.fov??[]);
  assert.ok(Math.max(...fovs)>=58&&Math.min(...fovs)<=40,"FOV lebar aksi + sempit tegang");
  assert.ok(scene.camera.some(s=>s[6]?.roll),"dutch angle/roll");
  const battleShots=scene.camera.filter(s=>s[0]>=8&&s[1]<=58.2);
  assert.ok(battleShots.every(s=>s[1]-s[0]<=2.5),
    "cut baku tembak rapat: "+battleShots.map(s=>s[1]-s[0]).join(","));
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

test("Battle locomotion uses full clip legs, full cycles and stride-matched travel",()=>{
  // Regression: placeFeet IK used to pin both feet to the static base pose,
  // so walk/run clips read as gliding. Locomotion entries must opt out of
  // that (locomotion:1, body:1), loop the whole clip cycle instead of a
  // truncated sawtooth, and travel roughly one stride per cycle while
  // facing the direction of travel.
  const cycleFrames={Run_and_Shoot:20,Walking:31};
  let seen=0;
  for(const actor of scene.actors){
    for(const m of actor.motion.filter(m=>m.locomotion)){
      seen++;
      assert.equal(m.body,1,actor.id+" "+m.clip+" body penuh");
      assert.equal(m.loop,true,actor.id+" "+m.clip+" loop siklus penuh");
      assert.equal(m.keys.length,2,actor.id+" "+m.clip+" kunci loop sederhana");
      const [start,end]=[m.keys[0][0],m.keys.at(-1)[0]];
      const cycles=m.keys.at(-1)[1]/cycleFrames[m.clip];
      assert.ok(cycles>=1.5&&(m.clip==="Walking"||Number.isInteger(cycles)),actor.id+" "+m.clip+" siklus utuh");
      const keys=actor.pos.filter(k=>k[0]>=start&&k[0]<=end);
      assert.equal(keys[0][0],start,actor.id+" kunci posisi di awal lokomosi");
      assert.equal(keys.at(-1)[0],end,actor.id+" kunci posisi di akhir lokomosi");
      let dist=0;
      for(let i=1;i<keys.length;i++)
        dist+=Math.hypot(keys[i][1]-keys[i-1][1],keys[i][2]-keys[i-1][2]);
      const stride=dist/cycles;
      const [lo,hi]=m.clip==="Walking"?[.25,.5]:[.55,.9];
      assert.ok(stride>=lo&&stride<=hi,
        actor.id+" "+m.clip+" @"+start+" stride "+stride.toFixed(2));
      const dx=keys.at(-1)[1]-keys[0][1],dz=keys.at(-1)[2]-keys[0][2];
      const heading=Math.atan2(dx,dz)*180/Math.PI;
      const facing=keys.reduce((n,k)=>n+k[3],0)/keys.length;
      let diff=Math.abs(((heading-facing+540)%360)-180);
      assert.ok(diff<=42,actor.id+" "+m.clip+" @"+start+" hadap "+facing.toFixed(0)+" vs arah "+heading.toFixed(0));
    }
  }
  assert.equal(seen,7,"5 lari + 2 jalan");
});

test("Battle rolls travel a full body length facing the roll direction",()=>{
  // Regression: klip Roll_Dodge library in-place (hips X/Z persis 0) dan
  // trek pos lama hanya 0,7-1,8 m smootherstep dengan arah hadap menyamping,
  // jadi guling terbaca jungkir di tempat. Entri roll harus ditandai roll:1
  // body:1 (lepas IK kaki placeFeet), trek pos hanya kunci awal/akhir
  // berjarak sekitar satu putaran badan, hadap searah guling.
  let seen=0;
  for(const actor of scene.actors){
    for(const m of actor.motion.filter(m=>m.clip.startsWith("Roll_"))){
      seen++;
      assert.equal(m.roll,1,actor.id+" "+m.clip+" @"+m.keys[0][0]+" roll:1");
      assert.equal(m.body,1,actor.id+" "+m.clip+" body penuh");
      const [start,end]=[m.keys[0][0],m.keys.at(-1)[0]];
      const keys=actor.pos.filter(k=>k[0]>=start&&k[0]<=end);
      assert.equal(keys.length,2,actor.id+" roll @"+start+" tanpa kunci tengah");
      assert.equal(keys[0][0],start);assert.equal(keys[1][0],end);
      const dx=keys[1][1]-keys[0][1],dz=keys[1][2]-keys[0][2];
      const dist=Math.hypot(dx,dz);
      assert.ok(dist>=2.1&&dist<=2.8,actor.id+" roll @"+start+" jarak "+dist.toFixed(2));
      const heading=Math.atan2(dx,dz)*180/Math.PI;
      for(const k of keys){
        const diff=Math.abs(((heading-k[3]+540)%360)-180);
        assert.ok(diff<=2,actor.id+" roll @"+start+" hadap "+k[3]+" vs arah "+heading.toFixed(0));
      }
    }
  }
  assert.equal(seen,10,"5 guling per aktor");
});
