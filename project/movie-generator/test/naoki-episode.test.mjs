import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>JSON.parse(readFileSync(new URL('../scenes/three/'+name+'.json',import.meta.url)))
test('Naoki episode has 30 consecutive captioned shots with known actors',()=>{
 const cuts=read('naoki-episode'),base=read('naoki-imajinasi')
 const cast=new Set(['naoki',...base.cats.map(c=>c.id)])
 assert.equal(cuts.length,30)
 cuts.forEach(({start,text,cast:actors,camera},i)=>{
  assert.equal(start,3*i)
  assert.ok(cast.has(cuts[i].speaker)||cuts[i].speaker==="all")
  assert.ok(cuts[i].action&&cuts[i].face)
  assert.ok(text&&camera&&actors.length)
  for(const id of actors)assert.ok(cast.has(id))
 })
 assert.equal(cuts[21].cast[0],'ido')
 assert.equal(cuts.at(-1).camera,'photo')
})
import {facial,reach,perform,prepare} from '../engine/naoki_acting.js'
import * as T from 'three'

test('facial layer excludes arm and torso rotations',()=>{
 for(const name of ['EarL','BrowR','Gaze','SM_MataL'])assert.ok(facial(name+'.quaternion'))
 for(const name of ['Root','Head','Chest','HandL','Spine','Hips'])assert.equal(facial(name+'.quaternion'),false)
})

test('reach gets closer without changing arm length',()=>{
 const root=new T.Group(),arm=new T.Bone(),elbow=new T.Bone(),hand=new T.Bone()
 root.add(arm);arm.add(elbow);elbow.add(hand)
 elbow.position.x=hand.position.x=1
 const goal=new T.Vector3(1,1,0)
 reach([hand,elbow,arm],goal,1)
 assert.ok(hand.getWorldPosition(new T.Vector3()).distanceTo(goal)<.3)
 assert.equal(elbow.position.length(),1)
 assert.equal(hand.position.length(),1)
})

test('speech and blink affect separate morphs',()=>{
 const a={model:new T.Group()},mouth=new T.Mesh()
 mouth.morphTargetDictionary={'Jaw Open':0,'Blink.L':1}
 mouth.morphTargetInfluences=[0,0]
 a.model.add(mouth)
 prepare(a,false)
 perform(a,1.47,0,0,0,0)
 assert.deepEqual(mouth.morphTargetInfluences,[0,1])
 perform(a,1,0,0,1,1)
 assert.ok(mouth.morphTargetInfluences[0]>0)
 assert.equal(mouth.morphTargetInfluences[1],0)
})
