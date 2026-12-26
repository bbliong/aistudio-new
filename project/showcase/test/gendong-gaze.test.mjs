import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Group, Quaternion, Vector2, Vector3} from "three";
import {attentionPlan, bindEyes, eyeOffset, headFollow, trackEyes} from "../tools/production/gendong-gaze.js";

const script = JSON.parse(readFileSync(new URL("../tools/production/gendong-bayi-bluey.json", import.meta.url)));
const cast = () => Object.fromEntries(Object.keys(script.cast).map(role => {
  const head = new Group();
  const sockets = [-.2,.2].map(x => ({map:{offset:new Vector2()}, local:new Vector3(x,0,0)}));
  return [role,{eyes:{head, sockets, restRotation:new Quaternion(), plan:attentionPlan(script,role)}}];
}));

test("Gendong: cue transitions leave time for eyes before head, never self-target", () => {
  for (const role of Object.keys(script.cast)) {
    const plan = attentionPlan(script,role);
    for (const [i,[time,id]] of plan.entries()) {
      assert.notEqual(id,role);
      if (i) assert.ok(time - plan[i-1][0] >= .125);
    }
  }
  const plan = attentionPlan(script,"ireng");
  const turn = id => Number(id === "poncat");
  assert.equal(headFollow(plan,6.77,turn),0);
  assert.equal(headFollow(plan,7.2,turn),1);
});

test("Gendong: face and moving prop drive both pupils, stable on seek", () => {
  const actors = cast();
  const {ireng,bambang} = actors;
  const props = {sponge:new Vector3(0,-1,2), toy:new Vector3(-1,1,2)};
  const left = ireng.eyes.sockets[0].map.offset;
  const right = ireng.eyes.sockets[1].map.offset;
  bambang.eyes.head.position.set(1,1,2);
  trackEyes(actors,props,9);
  assert.ok(left.x < right.x && right.x < 0 && right.y > 0);
  const first = left.clone();
  bambang.eyes.head.position.x = -1;
  trackEyes(actors,props,9);
  assert.ok(left.x > 0);
  trackEyes(actors,props,25.9);
  assert.ok(left.x > 0 && left.y > 0);
  props.toy.set(1,-1,2);
  trackEyes(actors,props,25.9);
  assert.ok(left.x < 0 && left.y < 0);
  ireng.eyes.head.rotation.y = Math.PI/3;
  trackEyes(actors,props,25.9);
  assert.ok(left.x > 0);
  ireng.eyes.head.rotation.y = 0;
  bambang.eyes.head.position.x = 1;
  trackEyes(actors,props,9);
  assert.deepEqual(left,first);
});

test("Gendong: rear and near targets stay in the exposed oval, require two sockets", () => {
  for (const x of [-1,0,1]) for (const y of [-1,0,1]) for (const z of [-1,0,1]) {
    const uv = eyeOffset(new Vector3(x,y,z).normalize());
    assert.ok(Math.hypot(uv.x/.046,uv.y/.068) <= 1.000001);
  }
  assert.throws(()=>bindEyes({joints:new Map([["Head",[new Group()]]])},[],script,"ireng"),/Rig mata/);
});
