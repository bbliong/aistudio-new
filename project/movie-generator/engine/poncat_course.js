import {extendChase} from './poncat_long_take.js'
// Insert an extra approach on the existing straight rampart. The obstacles
// stay fixed in world space, and all attack, sound and cut cues stay in sync.
export function gallopCourse(cfg,path){
 const {motion}=path.acting
 const {seconds,keys}=motion.approach
 const start=keys[0][0],frames=Math.round(seconds*cfg.fps)
 const shift=t=>t>start?t+seconds:t
 cfg.frameCount+=frames
 for(const k of ['stop','finish','star'])cfg[k]+=seconds
 for(const k of ['slide','wall','recovery'])cfg[k]=cfg[k].map(shift)
 for(const j of cfg.jumps){j.start+=seconds;j.end+=seconds}
 for(const track of [cfg.weave,cfg.camera,path.dragon,path.acting.beats]){
  for(const row of track)row[0]=shift(row[0])
 }
 for(const row of [...path.breaths,...path.fireballs]){row[0]+=seconds;row[1]+=seconds}
 for(const shot of path.shots.slice(1))for(const key of shot.keys)key[0]+=seconds
 path.shots.splice(1,0,{id:'gallop',keys})
 motion.blend[2]+=seconds
 motion.blend[3]+=seconds
 for(const cue of motion.expressions.slice(1))cue[2]+=seconds
 for(const cue of motion.expressions.slice(2))cue[1]+=seconds
 path.acting.beats.splice(4,0,[.75,0,.02,1,.24,.06,.26,-.02,0,0,-.18,.15])
 const qa=path.qaFrames.map(n=>n>start*cfg.fps?n+frames:n)
 for(let i=1;i<=frames;i+=2)qa.push(Math.round(start*cfg.fps)+i)
 path.qaFrames=[...new Set(qa)].sort((a,b)=>a-b)
 return path.longTake?extendChase(cfg,path):seconds
}
