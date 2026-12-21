import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const shot=JSON.parse(readFileSync(new URL('../scenes/three/ido-parkour.json',import.meta.url)))
test('Ido parkour covers both landings and keeps the continuous camera through the final pose',()=>{
  assert.equal(shot.frameCount,8*shot.fps)
  assert.equal(shot.camera[0][0],0)
  assert.ok(shot.camera.at(-1)[0]>=(shot.frameCount-1)/shot.fps)
  assert.ok(shot.camera.every(([t],i)=>!i||t>shot.camera[i-1][0]))
  for(const jump of shot.jumps){
    assert.ok(jump.start>shot.launch && jump.start<jump.end && jump.end<shot.stop)
    assert.ok(shot.qaFrames.some(n=>Math.abs((n-1)/shot.fps-jump.end)<.12))
  }
})
