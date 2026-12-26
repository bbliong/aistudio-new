import {execFileSync} from "node:child_process";
import fs from "node:fs";
import {join} from "node:path";
import {ROOT,readJson} from "./workspace.mjs";
const dir=join(ROOT,"production/reviews/perang-kue/r256");
import {film,starts} from "./perang-kue-clock.mjs";
const out=join(dir,"../r256");
fs.mkdirSync(out,{recursive:true});
const scene=readJson("project/showcase/tools/production/perang-kue.json");
const {characters}=readJson("production/registry/personalities.json");
const takes=fs.readdirSync(dir).filter(n=>/^\d+-.*json$/.test(n)).map(n=>JSON.parse(fs.readFileSync(join(dir,n))));
const ff=(args,input)=>execFileSync(process.env.FFMPEG||"ffmpeg",["-v","error",...args],{input,maxBuffer:48e6});
const rate=48000,raw=["-ar","48000","-ac","2","-f","f32le"];
const mix=new Float32Array(rate*film(scene.duration)*2);
function decode(file,filter,input){
 const buf=ff(["-i",file,"-af",filter,...raw,"-"],input);
 return new Float32Array(buf.buffer,buf.byteOffset,buf.length/4);
}
mix.set(decode(join(ROOT,"project/showcase/tools/production/perang-kue-acting.m4a"),"anull").subarray(0,mix.length));
const lines=[],mouths=[];
for(const [i,line] of scene.transcript.entries()){
 line.start=starts[i]; line.end=line.start;
 const group=line.speaker==="semua";
 const roles=group?Object.keys(scene.cast):[line.speaker];
 const wordsByRole={};
 mouths.push({});
 for(const [j,role] of roles.entries()){
  const matches=takes.filter(t=>t.i===i&&t.role===role&&t.voiceId===characters[role].elevenLabs.voiceId&&t.caption===line.text);
  if(matches.length!==1)throw Error("Take "+(i+1)+" "+role+" count "+matches.length);
  const {audioBase64,alignment:a}=matches[0];
  const words=[];
  // Preserve offsets while removing silent direction tags from the lips.
  const spoken=a.characters.join("").replace(/\[[^\]]+\]/g,tag=>" ".repeat(tag.length));
  for(const [k,ch] of [...spoken].entries()){
   if(/\s/.test(ch))continue;
   if(!k||/\s/.test(spoken[k-1]))words.push({text:"",start:a.characterStartTimesSeconds[k]});
   words.at(-1).text+=ch;
   words.at(-1).end=a.characterEndTimesSeconds[k];
  }
  const input=Buffer.from(audioBase64,"base64");
  const start=line.start+j*.19;
  const src=decode("-","anull",input);
  let n=src.length;
  while(n>0&&Math.abs(src[n-1])<.004)n--;
  const dur=Math.min(src.length/(2*rate),n/(2*rate)+.06);
  const tempo=1;
  line.end=Math.max(line.end,start+dur+.16);
  const pcm=src.subarray(0,Math.ceil(dur*rate)*2);
  let peak=0,sum=0;
  for(const x of pcm){peak=Math.max(peak,Math.abs(x));sum+=x*x}
  if(!peak)throw Error("Audio kosong");
  const gain=Math.min(.8/peak,.102/Math.sqrt(sum/pcm.length))*(group?.56:1);
  // RMS per frame from the isolated take, normalized to its own loudness.
  const energy=[];
  for(let k=0;k<pcm.length;k+=4000){
    let power=0;
    for(let j=k;j<Math.min(k+4000,pcm.length);j++)power+=pcm[j]**2;
    energy.push(Math.round(Math.min(1,Math.sqrt(power/4000)*gain/(group?.077:.14))*100));
  }
  const phones=[];
  for(const [k,ch] of [...spoken.toLowerCase()].entries()){
    if(/[aiueombp]/.test(ch))phones.push([ch,a.characterStartTimesSeconds[k],a.characterEndTimesSeconds[k]]);
  }
  mouths[i][role]={start,energy,phones};
  const offset=Math.round(start*rate)*2,len=pcm.length;
  for(let k=0;k<len;k++)mix[offset+k]+=pcm[k]*gain*Math.min(1,k/180,(len-k)/560);
  const time=t=>start+Math.min(dur,t);
  wordsByRole[role]=words.map(w=>({text:w.text,start:time(w.start),end:time(w.end)})).filter(w=>w.end>w.start);
  console.log(i+1,role,dur.toFixed(2),tempo.toFixed(2),wordsByRole[role].length);
 }
 if(line.end>(starts[i+1]??film(scene.duration)))throw Error("Extend scene "+i);
 lines.push({...line,wordsByRole});
}
fs.writeFileSync(join(out,"mouths.json"),JSON.stringify(mouths));
if(process.argv.includes("--mouths-only"))process.exit(0);
ff(["-y",...raw,"-i","-","-af","alimiter=limit=0.94:level=false:latency=true","-c:a","aac","-b:a","192k",join(out,"dialog.m4a")],Buffer.from(mix.buffer));
fs.writeFileSync(join(out,"timing.json"),JSON.stringify(lines,null,2));
