import {ROOT,readJson,sha256} from "./workspace.mjs";
import {join} from "node:path";
import fs from "node:fs";
import dotenv from "dotenv";
dotenv.config({path:join(ROOT,".env"),quiet:true});
if(!process.env.ELEVENLABS_API_KEY)throw Error("ELEVENLABS_API_KEY belum dimuat");
const {ElevenLabsClient}=await import("@elevenlabs/elevenlabs-js");
const api=new ElevenLabsClient({apiKey:process.env.ELEVENLABS_API_KEY});
const scene=readJson("project/showcase/tools/production/perang-kue.json");
const {characters}=readJson("production/registry/personalities.json");
const dir=join(ROOT,"production/reviews/perang-kue/r256");
fs.mkdirSync(dir,{recursive:true});
const roles=Object.keys(scene.cast);
async function run(){
 for(const role of roles){
  const id=characters[role].elevenLabs.voiceId;
  if(!/^[a-zA-Z0-9]{20}$/.test(id))throw Error(role+" ID invalid");
  const r=await fetch("https://api.elevenlabs.io/v1/voices/"+id,{headers:{"xi-api-key":process.env.ELEVENLABS_API_KEY}});
  const data=await r.json();
  console.log(role,r.status,data.name??data.detail?.status);
  if(!r.ok||data.voice_id!==id||data.name.toLowerCase()!==role)throw Error("Periksa profil "+role);
 }
 if(!process.argv.includes("--generate"))return;
 for(const [i,line] of scene.transcript.entries()){
  for(const role of line.speaker==="semua"?roles:[line.speaker]){
   const voiceId=characters[role].elevenLabs.voiceId;
   const directions=[
    "[awed] Wah... lihat kue krim ini! [mischievously] Kayaknya terlalu sayang deh... kalau cuma dimakan biasa...",
    "[curious] Maksudmu... kita bagi tiga sekarang? [excited] Aku mau bagian yang ada cerinya!",
    "[playfully] Tentu saja! [pause] Nih, tangkap bagianmu, Ireng... [shouts] Hyaaah!",
    "[startled] Whoa! Meluncur!",
    "[in disbelief] Kalian barusan... lempar kue... [annoyed] ke mukaku?",
    "[nervous] Ehh... Cupi! Maaf! [hesitates] Tadinya aku ngincer Ireng, sumpah!",
    "[sarcastic] Oh, begitu? [pause] Bagus. [mischievously] Sekarang... giliran kalian! [shouts] Serang!",
    "[panicked] Aduh! Ampun, Cupi! [pleading] Aku kan nggak ikut lempar!",
    "[laughs] Ini baru namanya pesta kue! [urgent] Awas atas!",
    "[laughs] Hahaha! [giggles] Hihihi!",
    "[chuckles] Oke... jujur, ini seru banget... [delighted] dan krimnya enak!"
   ];
   const request={text:directions[i],modelId:"eleven_v3",languageCode:"id",outputFormat:"mp3_44100_128",voiceSettings:{speed:1,stability:.5,similarityBoost:.8}};
   const file=join(dir,(i+1)+"-"+role+"-"+sha256(JSON.stringify([voiceId,request])).slice(0,10)+".json");
   if(fs.existsSync(file))continue;
   const take=await api.textToSpeech.convertWithTimestamps(voiceId,request,{maxRetries:0});
   fs.writeFileSync(file,JSON.stringify({i,role,voiceId,caption:line.text,request,...take}),{flag:"wx"});
   console.log(i+1,role,take.alignment?.characterEndTimesSeconds?.at(-1),Object.keys(take));
  }
 }
}
run().catch(e=>{console.error(e.statusCode??e.cause?.code??e.name,e.body?.detail?.status??"",String(e.body?.detail?.message??e.message).replaceAll(process.env.ELEVENLABS_API_KEY,"***").slice(0,180));process.exitCode=1});
