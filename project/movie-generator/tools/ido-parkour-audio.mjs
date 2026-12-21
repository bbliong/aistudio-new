import fs from 'node:fs'
const cfg=JSON.parse(fs.readFileSync('project/movie-generator/scenes/three/ido-parkour.json'))
const sr=48000, sound=new Float32Array(sr*cfg.frameCount/cfg.fps)
let seed=123
function note(start,len,hz,gain,slide=0,air=0){
 let smooth=0
 for(let i=0;i<len*sr;i++){
  const t=i/sr,u=t/len
  seed=seed*16807%2147483647
  smooth=.87*smooth+.13*(seed/1073741824-1)
  const a=2*Math.PI*hz*t*(1+slide*u*.5)
  const wave=(Math.sin(a)+.23*Math.sin(2.006*a))*(1-air)+smooth*air*3
  const envelope=air===1?Math.sin(Math.PI*u)**2:Math.min(1,t/.006)*Math.exp(-5*u)
  const k=Math.round(start*sr)+i
  if(k<sound.length)sound[k]+=wave*gain*envelope
 }
}
for(let i=0;i<32;i++){
 const base=[261.63,220,174.61,196][Math.floor(i/8)]
 note(i/4,.43,base*[2,3,4,2.5,3,2,2.5,3][i%8],i%2?.048:.095)
 if(i%2===0)note(i/4,.48,base*.5,.12)
}
for(let t=cfg.launch;t<cfg.finish;t+=1/5.7){
 if(!cfg.jumps.some(j=>t>j.start-.07&&t<j.end+.11))note(t,.091,175,.14,-.5,.67)
}
for(const j of cfg.jumps){
 note(j.start-.03,.36,360,.20,2)
 note(j.start,.68,1,.16,0,1)
 note(j.end,.26,129,.4,-.85,.35)
 note(j.end+.07,.18,180,.18,-.4,.55)
}
for(const [i,f] of [784,988,1175,1568,2093].entries())note(6.93+i*.094,.66,f,.16)
fs.writeFileSync(process.env.TEMP+'/ido-parkour/music.f32',Buffer.from(sound.buffer))
