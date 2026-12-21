import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadParkourAsset} from '../engine/ido_parkour_asset.js'
test('Parkour can use either location of the same Ido model',async()=>{
 const legacy='/shared/characters/ido/ido_meshy_4.glb'
 assert.equal(await loadParkourAsset({loadAsync:async path=>path},cfg.model),cfg.model)
 const loader={async loadAsync(path){
  if(path===cfg.model)throw Object.assign(new Error('missing'),{response:{status:404}})
  return path
 }}
 assert.equal(await loadParkourAsset(loader,cfg.model),legacy)
})
const cfg=JSON.parse(readFileSync(new URL('../scenes/three/ido-rooftops.json',import.meta.url)))
test('The recovery roll fits between the wall landing and the springboard jump',()=>{
 const [start,end]=cfg.recovery
 assert.ok(cfg.wall[3]<=start && start<end && end<cfg.jumps.at(-2).start)
 assert.equal(cfg.weave[0][0],0)
 assert.equal(cfg.weave.at(-1)[0],cfg.frameCount/cfg.fps)
 assert.ok(cfg.weave.every(([t,z],i)=>Math.abs(z)<1 && (!i||t>cfg.weave[i-1][0])))
})
test('Ido crosses the roofs with continuous heights and timed wall contacts',()=>{
 let y=0,t=cfg.launch
 for(const jump of cfg.jumps){
  assert.equal(jump.from,y)
  assert.ok(t<jump.start && jump.start<jump.end && jump.arc>0)
  t=jump.end
  y=jump.to
 }
 assert.equal(y,0)
 assert.deepEqual(cfg.wall,cfg.jumps.slice(3,5).flatMap(j=>[j.start,j.end]))
 assert.ok(cfg.jumps.at(-1).start<cfg.star && cfg.star<t && t<cfg.stop)
 assert.ok(cfg.camera.every(([time],i)=>!i||time>cfg.camera[i-1][0]))
 assert.equal(cfg.camera.at(-1)[0],cfg.frameCount/cfg.fps)
})
