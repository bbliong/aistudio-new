import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {loadCuratedClips} from "../engine/production/clip-index.js";
import {selectMoves,bindMoves,applyMoves} from "../tools/production/kungfu-motion.js";
import {outfit} from "../tools/production/kungfu-costume.js";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Object3D,Vector3} from "three";
import {measure,evaluate} from "../tools/production/kungfu-pose.js";

const read=path=>readFileSync(new URL(path,import.meta.url));
const scene=JSON.parse(read("../tools/production/popo-kungfu.json"));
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

test("Kungfu costume is reversible and keeps the original rig",()=>{
  const body={name:"SM_Tubuh",isSkinnedMesh:true,material:{clone:()=>({})},
    skeleton:{bones:[]},geometry:{clone:()=>({attributes:{position:{count:0}},setAttribute(){}})}};
  const bib={name:"SM_Rumbai",visible:true},original={...body};
  const head=new Object3D(),chest=new Object3D();
  const dress=outfit({joints:new Map([["Head",[head]],["Chest",[chest]]]),scene:{traverse:f=>[body,bib].forEach(f)}});
  dress(true);
  assert.notEqual(body.material,original.material);
  assert.equal(bib.visible,false);
  dress("bee",1);
  const parts=[...head.children,...chest.children];
  assert.equal(parts.length,4);
  assert.ok(parts.every(o=>o.visible));
  dress("kungfu",2);
  assert.ok(parts.every(o=>!o.visible));
  dress(false);
  assert.deepEqual(body,original);
  assert.equal(bib.visible,true);
});

test("Kungfu keeps Popo r016 and Indonesian speech aligned to seven beats",()=>{
  assert.equal(scene.revision,"r016");
  assert.equal(scene.cuts.length,7);
  assert.equal(scene.transcript.length,28);
  let end=0;
  for(const l of scene.transcript){
    assert.ok(l.start>=end&&l.start<l.end&&l.end<=scene.duration);
    assert.equal(sample(l.start).cut.id,l.cutId);
    assert.equal(sample(l.end-.001).line.id,l.id);
    assert.equal(sample(l.end-.001).cut.id,l.cutId);
    end=l.end;
  }
});

test("Every base pose binds to r016 and scrubs without drift",()=>{
  const original=sample(67.7);
  let maxTurn=0,where="",prev,maxSlip=0,slipAt="";
  for(let i=0;i<=scene.fps*scene.duration;i++){
    const t=i/scene.fps;
    const {frame,feet}=sample(t);
    for(const [name,q] of Object.entries(frame.rotations)){
      assert.ok(profile.joints[name]&&Math.abs(q.length()-1)<1e-6,name);
      if(prev&&prev.rotations[name].angleTo(q)>maxTurn){maxTurn=prev.rotations[name].angleTo(q);where=name+" "+t;}
    }
    prev=frame;
    for(const [name,w] of Object.entries(frame.controls))assert.ok(profile.controls[name]&&w>=0&&w<=1,name);
    for(const key of Object.keys(frame.dialog))assert.ok(profile.controls["mouth."+key]);
    for(const s of ["R","L"]){
      if((s==="R"?t>58.93&&t<59.52:t>59.74&&t<60.36)||(s==="R"?t>38.41&&t<39.05:t>39.15&&t<39.88))continue;
      const slip=Math.abs(feet[s].y-.21);
      if(slip>maxSlip){maxSlip=slip;slipAt=s+" "+t;}
    }
  }
  assert.ok(maxSlip<.001,slipAt);
  assert.ok(maxTurn<1,where+" "+maxTurn);
  assert.deepEqual(original,sample(67.7));
});
test("Base gestures and right-fist salute",()=>{
  assert.ok(sample(11.62).wrists.R.z>.85&&sample(12.1).wrists.L.z>.85);
  assert.ok(sample(21.1).wrists.L.y>sample(21.1).wrists.R.y+.5);
  assert.ok(sample(38.72).feet.R.y>.3&&sample(39.5).feet.L.y>.3);
  for(const t of [66.54,67.7,68.3,69.5]){
    const {wrists,frame}=sample(t);
    assert.ok(frame.controls["paw.Kepal.R"]>0 && frame.controls["paw.Buka.L"]>.7);
    for(const finger of ["Index","Middle","Pinky"]){
      assert.ok(frame.rotations["Finger"+finger+"1.R"].x<-.5);
      assert.ok(Math.abs(frame.rotations["Finger"+finger+"1.L"].x)<1e-6);
    }
    assert.ok(wrists.L.distanceTo(wrists.R)<.34);
  }
});

// Exercise the same retargeted animation channels and r016 hierarchy as the player.
const index=selectMoves(scene,JSON.parse(read(folder+"clips.json")));
const clips=await loadCuratedClips(new GLTFLoader(),profile,index,async(loader,path)=>{
  const b=read("../../../"+path);
  return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),"");
},{includeUnreviewed:true,targetDoc:{nodes}});
const moves=bindMoves(scene,clips,profile,rest);
const motion=t=>applyMoves(sample(t),t,rest,moves,scene);
const fk=t=>{
  const state=motion(t);
  for(const [name,[joint]] of joints){
    joint.quaternion.copy(rest[name].local);
    if(state.frame.rotations[name])joint.quaternion.multiply(state.frame.rotations[name]);
  }
  joints.get("Hips")[0].position.copy(rest.Hips.p).add(new Vector3(...state.frame.hipsOffset));
  const p=key=>joints.get(key)[0].getWorldPosition(new Vector3());
  return {state,p};
};
test("Popo uses the nine selected clips and fails visibly if the library is missing",()=>{
  assert.equal(clips.length,9);
  assert.ok(clips.every(c=>c.libraryId==="halo_meshy_all_anims"));
  assert.throws(()=>selectMoves(scene,{...index,clips:[]}),/Klip Popo/);
  const before=motion(31.91);
  motion(12.1);
  assert.deepEqual(before,motion(31.91));
  assert.ok(before.frame.rotations.Spine.angleTo(sample(31.91).frame.rotations.Spine)>.05);
  assert.deepEqual(motion(67.7),sample(67.7));
});

test("Final r016 hits, retreat and ankle placement survive the clip blends",()=>{
  let last,hips;
  for(let i=0;i<=scene.duration*scene.fps;i++){
    const t=i/scene.fps,{state,p}=fk(t);
    for(const [k,q] of Object.entries(state.frame.rotations)){
      assert.ok(profile.joints[k]&&Math.abs(q.length()-1)<1e-5,k);
      if(last?.[k])assert.ok(q.angleTo(last[k])<.65,k+" at "+t);
    }
    for(const side of ["L","R"]){
      const ankle=p("Foot."+side);
      assert.ok(ankle.distanceTo(state.feet[side])<1e-4,"ankle "+side+" at "+t);
      assert.ok(ankle.y>.209,"floor at "+t);
    }
    if(hips)assert.ok(hips.distanceTo(p("Hips"))<.05,"hip pop at "+t);
    hips=p("Hips");
    last=state.frame.rotations;
  }
  for(const [t,side] of scene.impacts){
    const {p}=fk(t);
    assert.ok(p("Hand."+side).z-p("Hips").z>.84,"strike "+side+" at "+t);
  }
  assert.ok(fk(21.1).p("Head").x<-.25);
  assert.ok(fk(38.73).p("Foot.R").y>.3);
  assert.ok(fk(39.5).p("Foot.L").y>.3);
  for(const s of ["L","R"]){
    const z=fk(38.38).p("Foot."+s).z;
    assert.ok(z-fk(40.25).p("Foot."+s).z>.43);
  }
});
test("Wide elbow base rotations stay continuous",()=>{let prev,max=0,where="";for(let i=0;i<=scene.fps*scene.duration;i++){const t=i/scene.fps,frame=evaluate(scene,t,rest,{smoothArm:true}).frame;for(const [name,q] of Object.entries(frame.rotations)){assert.ok(Number.isFinite(q.length())&&Math.abs(q.length()-1)<1e-6,name);if(prev&&prev[name]){const a=prev[name].angleTo(q);if(a>max){max=a;where=name+" "+t;}}}prev=frame.rotations;}assert.ok(max<.1,where+" "+max);});
test("diagnose rapid arm",()=>{let prev;for(let i=972;i<=990;i++){const t=i/30,r=sample(t).frame.rotations;if(prev)console.log(t.toFixed(3),...["Shoulder.R","UpperArm.R","Forearm.R","Hand.R"].map(k=>r[k].angleTo(prev[k]).toFixed(3)));prev=r;}});
test("Cupi base arm scan",()=>{const dir="../../../production/reviews/cupi/tekstur/",p=JSON.parse(read(dir+"profile.json")),b=read(dir+"cupi_tekstur_showcase.glb"),ns=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))).nodes,os=ns.map(n=>{const o=new Object3D();if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});ns.forEach((n,i)=>n.children?.forEach(c=>os[i].add(os[c])));const r=measure(new Map(Object.entries(p.joints).map(([k,ref])=>[k,[os[ref[0].node]]])));const cm=bindMoves(scene,clips,p,r);for(const flag of [false,true,"joint"]){let prev,max=0,where="";for(let i=0;i<=scene.fps*scene.duration;i++){const t=i/scene.fps,rot=applyMoves(evaluate(scene,t,r,{smoothArm:!!flag,jointSmooth:flag==="joint"}),t,r,cm,scene,{stableLegPole:true,debugLeg:t>=39.2&&t<=39.3?t:0}).frame.rotations;for(const [k,q] of Object.entries(rot)){if(prev&&prev[k]){const a=prev[k].angleTo(q);if(a>max){max=a;where=k+" "+t;}}}prev=rot;}console.log("Cupi smoothArm",flag,max,where);}});
test("Cupi peak diagnosis",()=>{const dir="../../../production/reviews/cupi/tekstur/",p=JSON.parse(read(dir+"profile.json")),b=read(dir+"cupi_tekstur_showcase.glb"),ns=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))).nodes,os=ns.map(n=>{const o=new Object3D();if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});ns.forEach((n,i)=>n.children?.forEach(c=>os[i].add(os[c])));const r=measure(new Map(Object.entries(p.joints).map(([k,ref])=>[k,[os[ref[0].node]]]))),cm=bindMoves(scene,clips,p,r);for(const opts of [{},{smoothArm:true},{smoothArm:true,jointSmooth:true}]){let prevRaw,prevFinal;const peaks={raw:{},final:{}};for(let i=0;i<=scene.fps*scene.duration;i++){const t=i/scene.fps,state=evaluate(scene,t,r,opts),raw=Object.fromEntries(Object.entries(state.frame.rotations).map(([k,q])=>[k,q.clone()])),fin=applyMoves(state,t,r,cm,scene).frame.rotations;for(const [kind,cur,prev] of [["raw",raw,prevRaw],["final",fin,prevFinal]])for(const [k,q] of Object.entries(cur))if(prev?.[k]&&/^(Shoulder|UpperArm|Forearm|Hand)\.[LR]$/.test(k)){const a=prev[k].angleTo(q);if(!peaks[kind][k]||a>peaks[kind][k].a)peaks[kind][k]={a,t};}prevRaw=raw;prevFinal=fin;}console.log("Cupi peaks",opts,JSON.stringify(peaks));}});
test("Cupi joint smoothing fidelity",()=>{const dir="../../../production/reviews/cupi/tekstur/",p=JSON.parse(read(dir+"profile.json")),b=read(dir+"cupi_tekstur_showcase.glb"),ns=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))).nodes,os=ns.map(n=>{const o=new Object3D();if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});ns.forEach((n,i)=>n.children?.forEach(c=>os[i].add(os[c])));const joints=new Map(Object.entries(p.joints).map(([k,ref])=>[k,[os[ref[0].node]]])),r=measure(joints),cm=bindMoves(scene,clips,p,r);const positions=state=>{for(const [name,[joint]] of joints){joint.quaternion.copy(r[name].local);if(state.frame.rotations[name])joint.quaternion.multiply(state.frame.rotations[name]);}joints.get("Hips")[0].position.copy(r.Hips.p).add(new Vector3(...state.frame.hipsOffset));return Object.fromEntries(["L","R"].map(s=>[s,joints.get("Hand."+s)[0].getWorldPosition(new Vector3())]));};const peaks={raw:{a:0},final:{a:0},wrist:{a:0}},sums={raw:0,final:0,wrist:0};let count=0;const add=(kind,a,t,side)=>{sums[kind]+=a;if(a>peaks[kind].a)peaks[kind]={a,t,side};};for(let i=0;i<=scene.fps*scene.duration;i++){const t=i/scene.fps,base=evaluate(scene,t,r,{smoothArm:true}),candidate=evaluate(scene,t,r,{smoothArm:true,jointSmooth:true}),bp=positions(base),cp=positions(candidate);for(const side of ["L","R"]){add("raw",bp[side].distanceTo(cp[side]),t,side);add("wrist",cp[side].distanceTo(candidate.wrists[side]),t,side);}const bf=positions(applyMoves(base,t,r,cm,scene)),cf=positions(applyMoves(candidate,t,r,cm,scene));for(const side of ["L","R"])add("final",bf[side].distanceTo(cf[side]),t,side);count+=2;}console.log("Cupi fidelity",JSON.stringify({peaks,means:Object.fromEntries(Object.entries(sums).map(([k,v])=>[k,v/count]))}));});
test("diagnose thigh blend",()=>{const smooth=(x,a,b)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};for(const t of [39.2,39.233333333,39.266666667,39.3]){const q=sample(t).frame.rotations["Thigh.R"].clone();for(const m of moves){const w=smooth(t,m.keys[0][0],m.keys[0][0]+m.fadeIn)*(1-smooth(t,m.keys.at(-1)[0]-m.fadeOut,m.keys.at(-1)[0]));if(!w)continue;const j=m.keys.findIndex(k=>k[0]>t);const [a,x]=m.keys[j-1],[b,y]=m.keys[j];const tr=m.tracks.find(tr=>tr.name==="Thigh.R"&&tr.path==="rotation");if(!tr)continue;const d=q.clone().identity().fromArray(tr.interp.evaluate((x+(y-x)*(t-a)/(b-a))/scene.fps)).premultiply(tr.inv).normalize();console.log("thigh blend",t,m.clip,w*m.body,q.dot(d));q.slerp(d,w*m.body);}}});
test("diagnose clip jump",()=>{const m=moves.find(m=>m.clip==="Walk_Fight_Back");const f=t=>{const j=m.keys.findIndex(k=>k[0]>t),[a,x]=m.keys[j-1],[b,y]=m.keys[j];return (x+(y-x)*(t-a)/(b-a))/scene.fps;};for(const tr of m.tracks){if(tr.path!=="rotation")continue;const q=bones[0].quaternion.clone().fromArray(tr.interp.evaluate(f(39.233333333))).normalize(),p=q.clone().fromArray(tr.interp.evaluate(f(39.266666667))).normalize(),angle=q.angleTo(p);if(angle>.2)console.log("clip jump",tr.name,angle);}});