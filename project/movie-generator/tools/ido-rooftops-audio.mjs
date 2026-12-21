import {canalPath} from '../engine/canal_path.js'
import fs from 'node:fs'
import {contacts} from '../engine/feline_stride.js'
const cfg=JSON.parse(fs.readFileSync('project/movie-generator/scenes/three/ido-rooftops.json'))
import {gallopCourse} from '../engine/poncat_course.js'
const path=process.argv.includes('castle')?JSON.parse(fs.readFileSync('project/movie-generator/scenes/three/ido-castle.json')):null
const motion=process.argv.includes('poncat')?path?.acting.motion:null
const extra=motion?gallopCourse(cfg,path):0
const sr=48000, sound=new Float32Array(sr*(cfg.frameCount/cfg.fps))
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
// 160 bpm, four bars per six seconds. Drop out for the aerial turn.
const beat=.375
const chords=[[146.83,220,293.66,369.99,440],[110,164.81,277.18,329.63,440],
 [123.47,185,293.66,369.99,493.88],[98,146.83,246.94,293.66,392],
 [146.83,220,293.66,369.99,440],[98,146.83,246.94,293.66,392],
 [110,164.81,277.18,329.63,440],[146.83,220,293.66,369.99,440]]
for(let i=0;i<(motion?78:32);i++){
 const t=beat*i,c=chords[Math.floor(i/4)%chords.length]
 if(motion?(i<2||i===60||i===61||i===75):(i===24||i===25||i===31))continue
 note(t,.26,113,.31,-1.23)
 note(t,.35,c[i%4===3?1:0]/2,.24)
 if(i%2===1){
  note(t,.13,205,.13,-.25,.6)
  note(t+.012,.085,1,.13,0,1)
 }
 for(let j=0;j<2;j++)note(t+j*beat/2,.038,1,.05+j*.026,0,1)
 if(i%4!==3)for(const f of c.slice(2))note(t+.173,.185,f,.059,-.015)
 const melody=[2,4,3,4,3,2,1,2][i%8]
 note(t,.31,c[melody]*2,.068,.009)
 if(i%4===3)note(t+.19,.19,c[3]*2,.086)
}
if(motion){
 const {bends}=path.district
 const road=canalPath(bends),start=-extra*cfg.speed
 for(const t of [2.1,3.4,10.82,12.34,17.82,19.7,23.83,25.52,28.23]){
  note(t,.142,1810,.036,.48)
  note(t+.16,.183,2750,.03,-.27)
 }
 const end=road.length(start+(cfg.stop-cfg.launch-.2)*cfg.speed)-road.length(start)
 for(let d=0;d<end;d+=motion.stride){
  for(const [paw,phase] of contacts){
   const target=road.length(start)+d+motion.stride*phase
   let a=start,b=bends.at(-1)[0]
   for(let i=0;i<16;i++){
    const x=(a+b)/2
    if(road.length(x)<target)a=x
    else b=x
   }
   const hit=cfg.launch+.2+(b-start)/cfg.speed
   if(cfg.jumps.some(j=>hit>j.start&&hit<j.end)||hit>cfg.slide[0]&&hit<cfg.slide[3])continue
   note(hit,.065,paw.startsWith('Foot')?185:244,.109,-.57,.69)
  }
 }
}else for(let t=cfg.launch;t<cfg.finish;t+=1/6.5){
 if(!cfg.jumps.some(j=>t>j.start-.07&&t<j.end+.10))note(t,.074,208,.12,-.65,.65)
}
for(const j of cfg.jumps){
 note(j.start-.04,.21,318,.135,2.3)
 note(j.start,.6*(j.end-j.start),1,.12,0,1)
 note(j.end,.27,161,.35,-1.2,.38)
 note(j.end+.054,.14,192,.17,-.34,.57)
}
note(cfg.slide[0],.83,1,.16,0,1)
note(cfg.wall[1],.19,590,.11,-.3)
note(cfg.wall[2],.22,710,.11,.2)
for(const t of motion?cfg.jumps.map(j=>j.start+.13):[2.34,3.25,6.69,7.55,8.98,9.85])note(t,.31,0,.19,0,1)
for(const t of motion?cfg.recovery.map(t=>t+.04):[7.62,7.76,7.91])note(t,.127,133,.18,-.67,.57)
note(motion?cfg.pad:8.77,.32,99,.24,2.31)
note(motion?cfg.jumps.find(j=>j.pose==="twist").end:10.27,.36,78,.34,-.63)
if(motion){
 for(const t of [cfg.pad-.08,cfg.pad,cfg.pad+.09])note(t,.22,129,.16,-.32,.44)
}else note(8.81,.59,208,.23,4.7)
note(cfg.star,.54,1,.14,0,1)
note(cfg.stop,.59,1,.165,0,1)
if(!motion)for(const [i,f] of [784,988,1175,1568,2093].entries())note(cfg.star+i*.052,.74,f,.166)
for(const [i,f] of [440,587.33,739.99,880,1174.66].entries())note((motion?cfg.finish:11.12)+i*.066,.57,f,.125)
const forest=process.argv.includes('forest')
if(forest){
 for(const t of [.04,.44,3.78,5.28,7.03,10.97,11.57]){
  note(t,.118,2210,.047,.44)
  note(t+.137,.17,3180,.033,-.39)
 }
}
const castle=process.argv.includes('castle')
if(castle){
 const {breaths,fireballs}=path
 for(const [a,b] of breaths){
  note(a,b-a,87,.26,-.54,.43)
  note(a,b-a,0,.34,0,1)
  for(let t=a+.07;t<b-.09;t+=.083)note(t,.078,122,.07,-.6,.7)
 }
 for(const [a,b] of fireballs){
  note(a,.29,96,.18,-.6,.47)
  note(a+.16,b-a-.16,0,.29,0,1)
  note((a+b)/2,.33,410,.078,-.74)
 }
 for(const t of motion?[.03,3.87,9.92,12.75,16.9,22.37,27.95]:[.03,3.17,6.55,9.1,10.94]){
  for(const hz of [73.42,110,146.83])note(t,.91,hz,.096,-.04)
  note(t,.72,49,.24,-.54,.32)
 }
 for(let t=.33;t<(motion?29:11.6);t+=.77)note(t,.38,62,.118,-.62,.79)
}
const theme=castle?'castle':forest?'forest':'rooftops'
const actor=process.argv.includes('poncat')?'poncat':'ido'
fs.writeFileSync(process.env.TEMP+'/'+actor+'-'+theme+'/music.f32',Buffer.from(sound.buffer))
