// Map the short chase's story cues onto a longer street. Do not slow down
// skeletal playback: paws still follow actual road distance.
export function extendChase(cfg,path){
 const {beats,stunts,inserts,duration,speed,startX,decks,bends}=path.longTake
 function retime(t){
  const i=beats.findIndex(([a])=>a>=t)
  if(i===0)return 0
  if(i<0)return duration+t-beats.at(-1)[0]
  const [a,b]=beats[i-1],[c,d]=beats[i]
  return b+(d-b)*(t-a)/(c-a)
 }
 const x=t=>startX+speed*(t-cfg.launch-.2)
 const {district,acting}=path
 cfg.frameCount=duration*cfg.fps
 cfg.speed=speed
 cfg.decks=decks
 cfg.gate=retime(6.27)
 cfg.mill=retime(7.9)
 cfg.pad=retime(10.29)
 cfg.brake=retime(11.81)
 for(const k of ['stop','finish','star'])cfg[k]=retime(cfg[k])
 for(const k of ['slide','wall','recovery'])cfg[k]=cfg[k].map(retime)
 for(const j of cfg.jumps){j.start=retime(j.start);j.end=retime(j.end)}
 district.obstacles=[]
 for(const [start,end,base,arc,pose,prop] of stunts){
  cfg.jumps.push({start,end,from:base,to:base,pose,arc,follow:start<2?.62:.22})
  district.obstacles.push([x((start+end)/2),base,prop])
 }
 cfg.jumps.sort((a,b)=>a.start-b.start)
 district.bends=bends
 for(const key of ['pursuit','flightLift'])district[key].at(-1)[0]=110
 district.stalls=[[30.5,-1.38],[32.6,-1.38],[37,-1.4],[43,-1.4],[46,-1.42]]
 district.orchard=[76,79,82,85,88,91,94,97].map(u=>[u,-1.54])
 district.trees=[-11,-5,2,14,18,25,34,45,55,61,65,74,98]
 for(const [u,w,h] of district.houses.slice(1,12))district.houses.push([u+71,w,h])
 district.laundry.push([61,65],[74,79],[90,94])
 for(const track of [cfg.weave,cfg.camera,path.dragon,acting.beats,...path.shots.map(s=>s.keys)]){
  for(const row of track)row[0]=retime(row[0])
 }
 for(const row of [...path.breaths,...path.fireballs]){
  row[0]=retime(row[0]);row[1]=retime(row[1])
 }
 for(const [a,b,from,to] of path.fireballs){
  const mid=x((a+b)/2)
  from[0]=mid+4;to[0]=mid-4
 }
 acting.motion.blend=acting.motion.blend.map(retime)
 for(const cue of acting.motion.expressions){cue[1]=retime(cue[1]);cue[2]=retime(cue[2])}
 const qa=new Set(path.qaFrames.map(n=>Math.round(retime((n-1)/cfg.fps)*cfg.fps)+1))
 path.shots.find(s=>s.id==='plunge').keys=path.longTake.landing
 for(const insert of inserts){
  const start=insert.keys[0][0],end=insert.keys.at(-1)[0]
  const prev=path.shots.findLast(s=>s.keys[0][0]<=start+.001)
  const next=path.shots.find(s=>s.keys[0][0]>start+.001)
  if(Math.abs(prev.keys[0][0]-start)<.5/cfg.fps)path.shots.splice(path.shots.indexOf(prev),1)
  path.shots.push(insert)
  if(end+.001<(next?.keys[0][0]??duration)){
   const keys=prev.keys.filter(k=>k[0]>end+.08)
   path.shots.push({id:prev.id+' exit',keys:[[...insert.keys.at(-1)],...keys]})
  }
  path.shots.sort((a,b)=>a.keys[0][0]-b.keys[0][0])
 }
 for(const t of [...path.shots.flatMap(s=>s.keys.map(k=>k[0])),...cfg.jumps.flatMap(j=>[j.start,(j.start+j.end)/2,j.end])]){
  const n=Math.ceil(t*cfg.fps)
  if(n>0)qa.add(n)
  if(n<cfg.frameCount)qa.add(n+1)
 }
 path.qaFrames=[...qa].sort((a,b)=>a-b)
 return -startX/speed
}
