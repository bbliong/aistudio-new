import test from "node:test";
import assert from "node:assert/strict";
import { Object3D } from "three";
import { readFileSync } from "node:fs";
import { bindSpriteRig } from "../engine/production/sprite-rig.js";
import { palmStudy, spriteStudy } from "../tools/production/sprite-study.js";

test("Popo r011 preserves the v2 donor outside the shoulder in the open pose", () => {
  const path = new URL("../../../production/candidates/popo/r011/graft.json",import.meta.url);
  const {source,arms} = JSON.parse(readFileSync(path));
  assert.equal(source,"figur-karakter-v2.glb");
  for (const side of ["L","R"]) {
    const arm = arms[side];
    assert.ok(arm.distalCount > 9000 && arm.distalCount <= arm.vertices);
    assert.ok(arm.distalMax < 1e-6);
    assert.equal(arm.triangles, 2*arm.vertices-arm.ring-2);
  }
});

for (const revision of ["r012","r013"]) test(`Popo ${revision} shoulder fit preserves the r011 open paw geometry`, () => {
  const path = new URL(`../../../production/candidates/popo/${revision}/arm-fit.json`,import.meta.url);
  const {lockedVertices,maxOpenDelta,maxResidual} = JSON.parse(readFileSync(path));
  assert.ok(lockedVertices >= 18000);
  assert.ok(maxOpenDelta < 1e-6);
  assert.ok(maxResidual < 1e-5);
});

test("Popo shows both palms without changing the raised shoulders or neutral pose", () => {
  for (const t of [0,1]) assert.deepEqual(palmStudy(t,"r008"),palmStudy(t,"r009"));
  const before = palmStudy(.5,"r008").rotations;
  assert.deepEqual(palmStudy(.5,"r013"),palmStudy(.5,"r012"));
  assert.deepEqual(palmStudy(.5,"r012"),palmStudy(.5,"r011"));
  assert.deepEqual(palmStudy(.5,"r011"),palmStudy(.5,"r010"));
  assert.deepEqual(palmStudy(.5,"r010"),palmStudy(.5,"r009"));
  const after = palmStudy(.5,"r009").rotations;
  for (const side of ["L","R"]) {
    for (const [part,turn] of [["UpperArm",0],["Forearm",.62],["Hand",.48]]) {
      const name = part+"."+side;
      assert.ok(Math.abs(before[name].angleTo(after[name])-turn)<1e-6);
    }
  }
});

test("Sprite follows local joint angles and preserves head volume", () => {
  const hand = new Object3D(), head = new Object3D();
  hand.rotation.y = 1.2;
  const joints = new Map([["Head",[head]],["Hand.L",[hand]]]);
  const profile = {spriteRig:{joints:[{bone:"Hand.L",target:"wrist",start:.2,end:1.2}]},controls:{}};
  assert.equal(bindSpriteRig({},joints),null);
  const sample = bindSpriteRig(profile,joints);
  const neutral = {};
  sample(neutral);
  assert.equal(neutral.wrist,0);
  hand.rotateX(.7);
  const wave = {};
  sample(wave,2);
  assert.ok(Math.abs(wave.wrist-.5)<1e-6);
  assert.ok(Math.abs(head.scale.x*head.scale.y*head.scale.z-1)<1e-6);
  assert.equal(head.scale.y,.885);
});

test("Popo underarm correction follows swing independently of twist", () => {
  const arm = new Object3D(), head = new Object3D();
  arm.rotation.z = .32;
  const joints = new Map([["Head",[head]],["UpperArm.L",[arm]]]);
  const profile = {spriteRig:{joints:[{bone:"UpperArm.L",target:"pit",start:.12,end:1.1,swing:true}]},controls:{}};
  const sample = bindSpriteRig(profile,joints);
  const read = () => { const values = {}; sample(values); return values.pit; };
  const rest = arm.quaternion.clone();
  arm.rotateY(1.6);
  assert.equal(read(),0);
  arm.quaternion.copy(rest);
  arm.rotateX(.61).rotateY(1.6);
  assert.ok(Math.abs(read()-.5)<1e-6);
  arm.quaternion.copy(rest);
  arm.rotateZ(-1.65);
  assert.equal(read(),1);
  arm.quaternion.copy(rest);
  assert.equal(read(),0);
});

test("Sprite laughter follows clip morphs, yields to blink and preserves closed lips", () => {
  const weights = [1,1,1];
  const roles = ["mouth.laugh","face.blink.L","mouth.MBP"];
  const controls = Object.fromEntries(roles.map(role=>[role,[{kind:"morph",target:role}]]));
  const meshes = () => [{morphTargetDictionary:Object.fromEntries(roles.map((r,i)=>[r,i])),morphTargetInfluences:weights}];
  const sample = bindSpriteRig({spriteRig:{joints:[]},controls},new Map([["Head",[new Object3D()]]]),meshes);
  const values = {};
  sample(values);
  assert.equal(values["SpriteHappy.L"],0);
  assert.equal(values["SpriteHappy.R"],1);
  assert.equal(values.SpriteCorners,0);
});

test("Popo comparison loops cleanly and stays within driver limits", () => {
  const { rotations: start, ...a } = spriteStudy(0);
  const { rotations: end, ...b } = spriteStudy(1);
  assert.deepEqual(a,b);
  for(const name of Object.keys(start)) assert.ok(start[name].angleTo(end[name])<1e-6);
  for(let i=0;i<=180;i++){
    const frame = spriteStudy(i/180);
    assert.ok(Math.abs(frame.spriteSquash)<=1);
    for(const q of Object.values(frame.rotations)) assert.ok(Math.abs(q.length()-1)<1e-6);
  }
});

test("Sprite hops alternate planted feet on both Popo rigs without sliding", () => {
  for (const revision of ["r005","r006","r007","r008","r009","r010","r011","r012","r013"]) {
    const file = new URL(`../../../production/candidates/popo/${revision}/popo_showcase.glb`,import.meta.url);
    const bytes = readFileSync(file);
    const {nodes} = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
    const bones = {};
    function build(index) {
      const node = nodes[index], obj = new Object3D();
      if (node.translation) obj.position.fromArray(node.translation);
      if (node.rotation) obj.quaternion.fromArray(node.rotation);
      bones[node.name] = obj;
      for(const child of node.children ?? []) obj.add(build(child));
      return obj;
    }
    const root = build(nodes.findIndex(n=>n.name==="Root"));
    const rest = Object.fromEntries(Object.entries(bones).map(([name,obj])=>[name,obj.quaternion.clone()]));
    const hips = bones.Hips.position.clone();
    root.updateMatrixWorld(true);
    const feet = ["Foot.L","Foot.R"].map(n=>bones[n]);
    const anchors = feet.map(o=>o.matrixWorld.clone());
    let previous, maxAngle=0, slip=0, low=0, peak=0;
    const support = new Set();
    for(let i=0;i<=360;i++){
      const {rotations,hipsOffset} = spriteStudy(i/360);
      bones.Hips.position.copy(hips).add(hips.clone().fromArray(hipsOffset));
      for(const [name,q] of Object.entries(rotations)){
        bones[name].quaternion.copy(rest[name]).multiply(q);
        if(previous) maxAngle=Math.max(maxAngle,previous[name].angleTo(q));
      }
      previous = rotations;
      root.updateMatrixWorld(true);
      const heights = feet.map((foot,j)=>{
        const m = foot.matrixWorld.elements, ref = anchors[j].elements;
        slip = Math.max(slip,Math.hypot(m[12]-ref[12],m[14]-ref[14]));
        return m[13]-ref[13];
      });
      low = Math.min(low,...heights);
      peak = Math.max(peak,Math.min(...heights));
      if(Math.min(...heights)<.001 && Math.max(...heights)>.12) support.add(heights[0]<heights[1]?"L":"R");
    }
    console.log({revision,slip,low,peak,maxAngleDeg:maxAngle*180/Math.PI});
    assert.ok(slip<.001 && low>-.001 && peak>.1 && maxAngle<.31);
    assert.equal(support.size,2);
  }
});
