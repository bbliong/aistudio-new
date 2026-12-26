// Use the local morning mix, leaving the cast dialogue channel free.
import {film} from "./perang-kue-clock.mjs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const cwd=fileURLToPath(new URL(".",import.meta.url));
const ff=(args,input)=>execFileSync(process.env.FFMPEG || process.env.FF || "ffmpeg",["-v","error",...args],{cwd,input,maxBuffer:48*1024*1024});
const hz=48000;
const raw=["-f","f32le","-ar",String(hz),"-ac","2"];
const buffer=ff(["-i","gendong-pagi.m4a","-filter_complex","[0:a]asplit=3[a][b][c];[a]atrim=end=25[a1];[b]atrim=start=5:end=28,asetpts=PTS-STARTPTS[b1];[c]atrim=start=5,asetpts=PTS-STARTPTS[c1];[a1][b1]acrossfade=d=1[ab];[ab][c1]acrossfade=d=1,apad,atrim=end=78",...raw,"pipe:1"]);
const pcm=new Float32Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/4);
const swish=[13.46,23.5,24.17,26.9,27.28,27.86,28.38,28.75,29.04,29.4,29.59,29.78].map(film);
const splat=[14.45,24.05,24.67,27.78,28.92,30.03,30.18].map(film);
for(let i=0;i<pcm.length;i+=2){
  const t=i/(hz*2);
  const gain=t<film(14.45)?Math.min(1,(film(14.45)-t)*200):Math.max(0,Math.min(1,(t-film(15.25))*4));
  pcm[i]*=gain;pcm[i+1]*=gain;
}
let seed=517;
const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
function effect(start,duration,pan,hit){
  let low=0,high=0;
  for(let n=0;n<duration*hz;n++){
    const i=2*(Math.round(start*hz)+n),t=n/hz,u=t/duration;
    const sample=noise();
    low+=.043*(sample-low);
    high+=.48*(sample-high);
    const flutter=1+.33*Math.sin(233*t)+.22*Math.sin(367*t);
    const value=hit?
      (.47*(high-low)*flutter+.34*Math.sin(1150*t/(1+10*t)))*Math.exp(-5.1*u):
      .41*low*Math.sin(Math.PI*u)**2;
    const x=hit?pan:pan*(2*u-1);
    pcm[i]+=value*(1-x);pcm[i+1]+=value*(1+x);
  }
}
swish.forEach((t,i)=>effect(t,i===0?.66:.35,i%2?-.49:.49,false));
// Lead the cut by two frames so the held reaction is completely silent.
splat.forEach((t,i)=>effect(i===0?t-2/24:t,i===0?2/24:.26,i===0?0:i%2?.38:-.38,true));
ff(["-y",...raw,"-i","pipe:0","-c:a","aac","-b:a","192k","perang-kue-acting.m4a"],buffer);
