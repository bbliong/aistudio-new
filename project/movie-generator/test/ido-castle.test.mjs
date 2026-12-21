import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SHOWCASE_CHARACTERS} from '../../showcase/engine/showcase_catalog.js'
import {gallopCourse} from '../engine/poncat_course.js'
import {bindShowcaseMotion} from '../engine/poncat_motion.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3} from 'three'
import {contacts,pawPath} from '../engine/feline_stride.js'
import {buildDistrict} from '../engine/castle_district.js'
import {Object3D} from 'three'
import {canalPath} from '../engine/canal_path.js'

test('alley bends into rooftops and market without shifting the mill wall',()=>{
 const {district}=JSON.parse(readFileSync(new URL('../scenes/three/ido-castle.json',import.meta.url)))
 const route=canalPath(district.bends)
 for(const [x,z] of district.bends)assert.ok(Math.abs(route.offset(x)-z)<1e-9)
 assert.ok(route.heading(2)>.45 && route.heading(10)<-.45)
 assert.ok(route.length(15)-route.length(0)>16)
 for(let x=26;x<=32;x+=.1)assert.equal(route.offset(x),0)
 for(let x=-8;x<=53;x+=.05){
  const step=route.length(x+.05)-route.length(x)
  assert.ok(step>.049 && step<.08)
  assert.ok(Math.abs(route.heading(x+.05)-route.heading(x))<.08)
 }
})

test('canal district keeps the roof route and moving scenery stable when seeking',()=>{
 const {district:plan}=JSON.parse(readFileSync(new URL('../scenes/three/ido-castle.json',import.meta.url)))
 assert.deepEqual(plan.route,['quay','roof','roof','market','pier','bridge','garden'])
 const objects=[]
 function block(x,y,z){
  const o=new Object3D()
  o.position.set(x,y,z)
  objects.push(o)
  return o
 }
 const decks=plan.route.map((_,i)=>[i*5,i*5+4,0])
 const set=buildDistrict({plan,road:canalPath(plan.bends),block,tube:block,mesh:(_,x,y,z)=>block(x,y,z),beam:()=>{},decks,padX:41,rand:()=>.5})
 set.awning(21)
 set.mill(29)
 const at=t=>{
  set.update(t)
  return objects.flatMap(o=>[...o.position.toArray(),...o.quaternion.toArray()])
 }
 const first=at(1)
 assert.ok(first.every(Number.isFinite))
 assert.notDeepEqual(at(3),first)
 assert.deepEqual(at(1),first)
})

test('rotary gallop has four distinct contacts and a continuous planted sweep',()=>{
 assert.equal(new Set(contacts.map(([,phase])=>phase)).size,4)
 for(const front of [true,false]){
  for(const u of [0,.04,.08,.12,.16]){
   const {z,y}=pawPath(u,4,front)
   assert.equal(y,0)
   assert.ok(Math.abs(z+4*u-.32)<1e-6)
  }
  assert.deepEqual(pawPath(1,4,front),pawPath(0,4,front))
  assert.ok(pawPath(.46,4,front).y>.15)
 }
})

test('Poncat gallop and expression cues sample the installed Halo library deterministically',async()=>{
 const load=name=>JSON.parse(readFileSync(new URL('../scenes/three/'+name+'.json',import.meta.url)))
 const path=load('ido-castle'),cfg=load(path.course)
 gallopCourse(cfg,path)
 assert.equal(cfg.frameCount,900)
 assert.equal(cfg.frameCount/cfg.fps,30)
 assert.equal(cfg.jumps.length,16)
 for(const [i,j] of cfg.jumps.entries()){
  if(i)assert.ok(j.start>cfg.jumps[i-1].end)
  assert.ok(path.qaFrames.includes(Math.ceil((j.start+j.end)*cfg.fps/2)))
 }
 for(const shot of path.shots){
  assert.ok(shot.keys.length>=2)
  assert.ok(path.qaFrames.includes(Math.ceil(shot.keys[0][0]*cfg.fps)+1))
 }
 assert.equal(path.shots.at(-1).keys.at(-1)[0],cfg.frameCount/cfg.fps)
 assert.equal(path.shots.find(s=>s.id==='look back').keys[0][0],path.breaths[0][0])
 const data=readFileSync(new URL('../../../project/showcase/animations/halo_showcase_anims.glb',import.meta.url))
 const {animations,scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
 const bones={}
 for(const name of ['Hips','Head','ThighL','ThighR','ShinL','ShinR','UpperArmL','UpperArmR','Tail01','BrowL']){
  bones[name]=scene.getObjectByName(name)
 }
 scene.traverse(o=>{if(o.name)bones[o.name]=o})
 const driver=bindShowcaseMotion(bones,animations,path.acting.motion)
 const at=x=>{
  driver.reset()
  driver.locomotion(x,1,cfg.jumps,driver.weight(1))
  return Object.values(bones).map(b=>b.quaternion.toArray())
 }
 const first=at(.1),next=at(.94)
 assert.ok(first[0][0]>.55)
 for(const i of [2,3,6,7])assert.notDeepEqual(first[i],next[i])
 assert.equal(driver.expression(.26,0).clipName,'EX_fear')
 assert.equal(driver.expression(1.6,1).clipName,'EX_angry')
 assert.equal(driver.expression(29.75,0).clipName,'EX_laugh')
 assert.deepEqual(first,at(.1))
 // At full extension the paws should frame a low, almost horizontal torso.
 for(const phase of [.34,.36,.38]){
  at(phase*path.acting.motion.stride)
  const point=name=>bones[name].getWorldPosition(new Vector3())
  const hip=point('Hips'),chest=point('Chest')
  assert.ok(hip.y<.59 && Math.abs(chest.y-hip.y)<.035)
  for(const side of ['L','R']){
   assert.ok(point('Hand'+side).z-chest.z>.72)
   assert.ok(hip.z-point('Foot'+side).z>.46)
  }
 }
 for(const [name,phase] of contacts){
  const point=u=>{
   at((phase+u)*path.acting.motion.stride)
   return bones[name].getWorldPosition(new Vector3())
  }
  const a=point(.03),b=point(.13)
  assert.ok(Math.abs(a.y-b.y)<.012,name)
  assert.ok(Math.abs((a.z-b.z)*.47-.1*path.acting.motion.stride)<.01,name)
 }
})

test('Poncat reacts to fire, braces for the landing and relaxes at the finish',()=>{
 const {acting,breaths}=JSON.parse(readFileSync(new URL('../scenes/three/ido-castle.json',import.meta.url)))
 const {beats,channels}=acting
 for(const [i,key] of beats.entries()){
  assert.equal(key.length,channels.length)
  assert.ok(key.every(Number.isFinite))
  assert.ok(!i||key[0]>beats[i-1][0])
 }
 for(const [start] of breaths)assert.ok(beats.some(([t,,,,,,,,jaw])=>t<start&&t>start-1&&jaw>.7))
 assert.ok(beats.some(([t,,,,lid])=>t>10&&lid>.9))
 assert.equal(beats.at(-1)[channels.indexOf('smile')],1)
})

test('Poncat castle uses the final showcase rig with both paws and four tail joints',()=>{
 const entry=SHOWCASE_CHARACTERS.find(c=>c.id==='poncat')
 const read=path=>readFileSync(new URL('../../..'+path,import.meta.url))
 const meta=JSON.parse(read(entry.metaUrl))
 assert.equal(meta.glb,'/project/showcase/characters/poncat/poncat_showcase.glb')
 const glb=read(meta.glb)
 const model=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
 const nodes=new Set(model.nodes.map(n=>n.name))
 for(const part of ['SM_Kaki.L','SM_Kaki.R','Shoulder.L','Shoulder.R','Head','Tail.01','Tail.02','Tail.03','Tail.04']){
  assert.ok(nodes.has(part),part)
 }
})

test('Dragon flight covers the full Ido course behind the wall and runner',()=>{
 const scene=name=>JSON.parse(readFileSync(new URL('../scenes/three/'+name+'.json',import.meta.url)))
 const {course,dragon}=scene('ido-castle')
 const {fps,frameCount}=scene(course)
 assert.equal(dragon[0][0],0)
 assert.equal(dragon.at(-1)[0],frameCount/fps)
 for(const [i,row] of dragon.entries()){
  assert.equal(row.length,6)
  assert.ok(row.every(Number.isFinite))
  assert.ok(!i||row[0]>dragon[i-1][0])
  assert.ok(row[3]<-2)
 }
})

test('Castle shots cover the course, with QA on both sides of each cut',()=>{
 const load=name=>JSON.parse(readFileSync(new URL('../scenes/three/'+name+'.json',import.meta.url)))
 const {shots,course,qaFrames,cameraChannels,povChannels,breaths,fireballs}=load('ido-castle')
 const {fps,frameCount}=load(course)
 let end=0
 for(const {keys,pov} of shots){
  assert.equal(keys[0][0],end)
  const cut=Math.ceil(end*fps)
  if(cut)assert.ok(qaFrames.includes(cut))
  assert.ok(qaFrames.includes(cut+1))
  for(const [i,key] of keys.entries()){
   assert.equal(key.length,(pov?povChannels:cameraChannels).length)
   assert.ok(key.every(Number.isFinite))
   assert.ok(!i||key[0]>keys[i-1][0])
   if(pov)assert.ok(key[4]>0&&key[4]<100&&key[5]>=0&&key[5]<=1)
   else assert.ok(key[2]>0&&key[7]>0&&key[7]<100)
  }
  end=keys.at(-1)[0]
 }
 assert.equal(end*fps,frameCount)
 const viewAt=t=>shots.findLast(s=>s.keys[0][0]<=t).pov
 assert.equal(viewAt(breaths[0][0]-1/fps),'dragon')
 for(const [start,stop] of breaths){
  assert.equal(viewAt(start),'ido')
  assert.equal(viewAt((start+stop)/2),'ido')
 }
 let last=0
 for(const [a,b] of [...breaths,...fireballs]){
  assert.ok(a>=last&&b>a&&b<=end)
  assert.ok(qaFrames.some(n=>(n-1)/fps>a&&(n-1)/fps<b))
  last=b
 }
})
