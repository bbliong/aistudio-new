import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Bone, Group, Quaternion, Vector3 } from "three";
import { prepareActor } from "../engine/production/actor.js";
import { loadCuratedClips } from "../engine/production/clip-index.js";
import { danceExpression, gazeRotation, v10Controls } from "../engine/production/naoki-v10.js";
import { expressionStudy } from "../engine/production/naoki-expression.js";
import { indexedClips } from "../engine/production/indexed-clips.js";
import { loadGlb } from "../tools/production/glb.mjs";
import { localFile, readJson, selectedCharacters, sha256 } from "../tools/production/workspace.mjs";
import { validateProfile } from "../tools/production/validate-profile.mjs";

// Exercise the real hierarchy and keyframes without decoding Draco or creating a GPU context.
function poseFixture({doc,bin}) {
  const associations=new Map(),scene=new Group();
  const objects=doc.nodes.map((n,nodes)=>{
    const obj=new Bone();
    obj.name=n.name;
    if (n.scale) obj.scale.fromArray(n.scale);
    if (n.rotation) obj.quaternion.fromArray(n.rotation);
    if (n.translation) obj.position.fromArray(n.translation);
    associations.set(obj,{nodes});
    return obj;
  });
  for (const [i,n] of doc.nodes.entries()) for(const child of n.children??[])objects[i].add(objects[child]);
  for (const i of doc.scenes[doc.scene??0].nodes) scene.add(objects[i]);
  return {scene,parser:{json:doc,associations,getDependency(_,idx){
    const a=doc.accessors[idx],v=doc.bufferViews[a.bufferView];
    const start=bin.byteOffset+(v.byteOffset??0)+(a.byteOffset??0);
    return {count:a.count,array:new Float32Array(bin.buffer,start,a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]))};
  }}};
}

const v10=readJson("production/candidates/naoki/r004/profile.json");
test("Naoki v10 uses rigid eye rotations with the GLB default centered and separate smile beats",()=>{
  const {doc}=loadGlb({path:v10.asset.glb,sha256:v10.asset.sha256});
  for(const mount of v10.eyeMounts){
    assert.deepEqual(gazeRotation(mount,0,0).toArray(),doc.nodes[mount.node].rotation);
    const poses=new Set();
    for(const x of [-1,0,1])for(const y of [-1,0,1]){
      const rotation=gazeRotation(mount,x,y);
      assert.ok(Math.abs(rotation.length()-1)<1e-7);
      poses.add(rotation.toArray().join());
    }
    assert.equal(poses.size,9);
  }
  const study=expressionStudy([],true);
  const at=t=>v10Controls(study.frame(t/8).controls);
  for(let i=0;i<=240;i++){
    const values=at(i/30);
    for(const [role,w] of Object.entries(values)){
      assert.ok(v10.controls[role] && w>=0 && w<=1,role+" at "+i);
    }
    if(i/30<1.96 || i/30>2.83)assert.equal(values["face.Surprise.L"],0);
  }
  assert.ok(at(3.45)["mouth.smile"]>.7 && at(3.45)["face.Smirk.L"]===0);
  assert.ok(at(4.26)["face.Smirk.L"]>.95 && at(4.26)["mouth.smile"]<.3);
  assert.ok(at(6)["mouth.laugh"]>.7);
  assert.equal(at(7.69)["face.blink.R"],1);
  assert.deepEqual(at(8),at(0));
});

test("Naoki v10 library retargets 688 distinct motions onto the new skeleton",async()=>{
  const index=readJson(v10.clipIndex);
  const clips=await loadCuratedClips(null,v10,index,(_,path,sha256)=>poseFixture(loadGlb({path,sha256})),{includeUnreviewed:true});
  assert.equal(new Set(clips.map(c=>c.name)).size,688);
  assert.ok(clips.audits.every(a=>a.ok));
  const names=new Set(Object.values(v10.joints).map(([j])=>j.node));
  for(const name of ["AN_Mixamo_GangnamStyle","AN_Mixamo_MacarenaDance"]){
    const clip=clips.find(c=>c.name===name);
    assert.ok(clip.adaptArms);
    const face=t=>danceExpression(t,clip.duration);
    assert.deepEqual(face(0),face(1));
    assert.equal(face(.31).controls["face.blink.L"],1);
    assert.ok(face(.64).controls["mouth.laugh"]>.7);
  }
  const still=[];
  for(const clip of clips){
    assert.ok(clip.tracks.length && clip.tracks.every(t=>names.has(t.node)));
    const samples=[.1,.5,.9].map(t=>clip.tracks.flatMap(({source})=>
      Array.from(source.createInterpolant().evaluate(clip.duration*t))));
    assert.ok(samples.flat().every(Number.isFinite));
    if(!samples.slice(1).some(s=>s.some((v,i)=>Math.abs(v-samples[0][i])>1e-5)))still.push(clip.name);
  }
  assert.deepEqual(still,[]);
});

for(const {id} of selectedCharacters([])){
  test(id+" profile validates as release candidate, matches READY manifest, and every head follows the same delta independently",async()=>{
    const p=readJson("production/candidates/"+id+"/r001/profile.json");
    assert.deepEqual(validateProfile(p,{release:true}),{id,state:"candidate",missing:[]});
    const ready=readJson("production/candidates/"+id+"/r001/READY.json");
    assert.equal(ready.id,id);
    assert.equal(ready.revision,"r001");
    assert.equal(ready.profileSha256,ready.files["profile.json"]);
    for(const [rel,digest] of Object.entries(ready.files)){
      assert.equal(sha256(readFileSync(localFile("production/candidates/"+id+"/r001/"+rel))),digest,`${id}/${rel}`);
    }
    const fixture=poseFixture(loadGlb({path:p.asset.glb,sha256:p.asset.sha256}));
    // Mesh bindings are tested by the browser viewer. Here only evaluate transforms.
    p.controls={}; p.requiredControls=[];
    fixture.parser.json.animations?.forEach(c=>{c.channels=c.channels.filter(t=>t.target.path!=="weights");});
    const extra=[];
    if(p.family==="halo_cat"){
      const lib=p.libraries.find(l=>l.id==="halo_showcase_anims");
      const srcFixture=poseFixture(loadGlb(lib));
      const selected=await indexedClips(srcFixture.parser,c=>/^(AN_Popo_(06_sway|chair|run_chase|leap|49_present|back_to_side)|AN_Mixamo_Walk|EX_(shy|cry|laugh))$/.test(c.name));
      assert.equal(selected.length,10);
      const targets=new Map(Object.values(p.joints).map(refs=>[refs[0].sourceName,refs]));
      for(const clip of selected){
        extra.push({...clip,tracks:clip.tracks.flatMap(track=>{
          const refs=targets.get(srcFixture.parser.json.nodes[track.node].name);
          return refs?refs.map(ref=>({...track,node:ref.node})):[];
        })});
      }
    }
    const actor=await prepareActor(fixture,p,extra);
    const a=actor.create(),b=actor.create();
    const heads=a.joints.get("Head");
    const q=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),.4);
    const original=heads.map(h=>h.quaternion.clone());
    a.sample({rotations:{Head:q}});
    heads.forEach((head,i)=>{
      assert.deepEqual(head.quaternion.toArray(),original[i].clone().multiply(q).toArray());
      assert.deepEqual(b.joints.get("Head")[i].quaternion.toArray(),original[i].toArray());
    });
    if(id==="naoki"){
      assert.equal(heads.length,7);
      const visible=new Set();
      for(let frame=0;frame<=108;frame++){
        a.sample({clip:0,time:frame/24});
        const stages=p.skins.map(s=>a.nodes.get(s.stageNode)).filter(o=>o.visible);
        assert.equal(stages.length,1);
        assert.equal(stages[0].scale.x,1);
        visible.add(stages[0]);
      }
      assert.equal(visible.size,7);
    } else {
      assert.equal(actor.clips.length,10);
      const runClip=actor.clips.find(c=>c.name==="AN_Popo_run_chase");
      const swayClip=actor.clips.find(c=>c.name==="AN_Popo_06_sway");
      a.sample({clip:runClip.index,time:0.5});
      const hipsAtHalf=a.joints.get("Hips")[0].position.toArray();
      const bHipsRest=b.joints.get("Hips")[0].position.toArray();
      a.sample({clip:swayClip.index,time:0.25});
      a.sample({clip:runClip.index,time:0.5});
      assert.deepEqual(a.joints.get("Hips")[0].position.toArray(),hipsAtHalf);
      assert.deepEqual(b.joints.get("Hips")[0].position.toArray(),bHipsRest);
    }
    a.reset();
    heads.forEach((head,i)=>assert.deepEqual(head.quaternion.toArray(),original[i].toArray()));
    assert.throws(()=>b.sample({clip:999}),/missing clip/);
  });
}

test("naoki r001 candidate passes release validation, READY manifest, and Mixamo dance arm clearance",async()=>{
  const p=readJson("production/candidates/naoki/r001/profile.json");
  assert.deepEqual(validateProfile(p,{release:true}),{id:"naoki",state:"candidate",missing:[]});
  const ready=readJson("production/candidates/naoki/r001/READY.json");
  assert.equal(ready.id,"naoki");
  assert.equal(ready.revision,"r001");
  assert.equal(ready.profileSha256,ready.files["profile.json"]);
  for(const [rel,digest] of Object.entries(ready.files)){
    assert.equal(sha256(readFileSync(localFile("production/candidates/naoki/r001/"+rel))),digest,rel);
  }

  const fixture=poseFixture(loadGlb({path:p.asset.glb,sha256:p.asset.sha256}));
  p.controls={}; p.requiredControls=[];
  fixture.parser.json.animations?.forEach(c=>{c.channels=c.channels.filter(t=>t.target.path!=="weights");});
  const lib=p.libraries.find(l=>l.id==="naoki_meshy_raw_anims");
  const srcFixture=poseFixture(loadGlb(lib));
  const selected=await indexedClips(srcFixture.parser,c=>/^AN_Mixamo_(GangnamStyle|MacarenaDance)$/.test(c.name));
  const targets=new Map(Object.values(p.joints).map(refs=>[refs[0].sourceName,refs]));
  const extra=selected.map(clip=>({...clip,adaptArms:true,tracks:clip.tracks.flatMap(track=>{
    const refs=targets.get(srcFixture.parser.json.nodes[track.node].name);
    return refs.map(ref=>({...track,node:ref.node}));
  })}));
  const actor=await prepareActor(fixture,p,extra);
  const inst=actor.create();
  for(const clip of actor.clips.filter(c=>c.adaptArms)){
    for(let i=0;i<=16;i++){
      const t=(i/16)*clip.duration;
      inst.sample({clip:clip.index,time:t});
      const spine=inst.joints.get("Spine")[5];
      const head=inst.joints.get("Head")[5];
      const sScale=spine.getWorldScale(new Vector3()).x;
      const hScale=head.getWorldScale(new Vector3()).x;
      for(const role of ["Forearm.L","Forearm.R","Hand.L","Hand.R","HandMiddle3.L","HandMiddle3.R"]){
        const w=inst.joints.get(role)[5].getWorldPosition(new Vector3());
        const ps=spine.worldToLocal(w.clone()).multiplyScalar(sScale);
        if(ps.y>-0.15 && ps.y<0.52){
          const minTorso=role.startsWith("Forearm")?0.90:1.0;
          assert.ok(Math.hypot(ps.x/0.34,ps.z/0.31)>=minTorso,`${clip.name} ${role} at ${t.toFixed(3)}s inside torso`);
        }
        const ph=head.worldToLocal(w.clone()).multiplyScalar(hScale);
        assert.ok(Math.hypot(ph.x/0.40,(ph.y-0.28)/0.32,ph.z/0.41)>=1.0,`${clip.name} ${role} at ${t.toFixed(3)}s inside head`);
      }
    }
  }
  const macarena=actor.clips.find(c=>c.name==="AN_Mixamo_MacarenaDance");
  inst.sample({clip:macarena.index,time:4.125});
  const at4125=inst.joints.get("Hand.L")[5].getWorldPosition(new Vector3()).toArray();
  inst.sample({clip:macarena.index,time:1.0});
  inst.sample({clip:macarena.index,time:4.125});
  assert.deepEqual(inst.joints.get("Hand.L")[5].getWorldPosition(new Vector3()).toArray(),at4125);
});

test("naoki r005 eyes center without double-applied yaw divergence and dance arm clearance stays C1-smooth",async()=>{
  const p=readJson("production/candidates/naoki/r005/profile.json");
  for(let i=0;i<p.eyeMounts.length;i++){
    const centeredR5=gazeRotation(p.eyeMounts[i],0,0).toArray();
    const centeredR4=gazeRotation(v10.eyeMounts[i],0,0).toArray();
    for(let k=0;k<4;k++) assert.ok(Math.abs(centeredR5[k]-centeredR4[k])<1e-5,`r005 eye ${i} axis ${k} diverged from r004 center`);
  }
  const fixture=poseFixture(loadGlb({path:p.asset.glb,sha256:p.asset.sha256}));
  p.controls={}; p.requiredControls=[]; p.eyeMounts=undefined;
  const lib=p.libraries.find(l=>l.id==="naoki_meshy_raw_anims");
  const srcFixture=poseFixture(loadGlb(lib));
  const selected=await indexedClips(srcFixture.parser,c=>/^AN_Mixamo_(GangnamStyle|MacarenaDance)$/.test(c.name));
  const targets=new Map(Object.values(p.joints).map(refs=>[refs[0].sourceName,refs]));
  const extra=selected.map(clip=>({...clip,adaptArms:true,tracks:clip.tracks.flatMap(track=>{
    const refs=targets.get(srcFixture.parser.json.nodes[track.node].name);
    return refs?refs.map(ref=>({...track,node:ref.node})):[];
  })}));
  const actor=await prepareActor(fixture,p,extra);
  const inst=actor.create();
  const armRoles=["Shoulder.L","UpperArm.L","Forearm.L","Hand.L","Shoulder.R","UpperArm.R","Forearm.R","Hand.R"];
  for(const clip of actor.clips.filter(c=>c.adaptArms)){
    const steps=Math.round(clip.duration*60);
    const prevQ=new Map(), prevP=new Map();
    for(let i=0;i<=steps;i++){
      const t=(i/steps)*clip.duration;
      inst.sample({clip:clip.index,time:t});
      for(const role of armRoles){
        const b=inst.joints.get(role)[0];
        const q=b.quaternion.clone();
        const pos=b.getWorldPosition(new Vector3());
        if(prevQ.has(role)){
          const ang=2*Math.acos(Math.min(1,Math.abs(prevQ.get(role).dot(q))))*180/Math.PI;
          const dp=pos.distanceTo(prevP.get(role));
          assert.ok(ang<=25,`${clip.name} ${role} snapped ${ang.toFixed(1)}deg at ${t.toFixed(3)}s`);
          assert.ok(dp<=0.08,`${clip.name} ${role} jumped ${dp.toFixed(3)}m at ${t.toFixed(3)}s`);
        }
        prevQ.set(role,q); prevP.set(role,pos);
      }
    }
  }
});
