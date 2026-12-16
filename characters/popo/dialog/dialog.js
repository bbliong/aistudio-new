import { createThree2DStage } from "../../../engine/three_2d_stage.js";
import { POPO_EMOTIONS } from "../../../engine/popo_expression.js";

const pick = selector => document.querySelector(selector);
const film = pick("video"), gain = pick("#gain"), yaw = pick("#yaw");
const beats = await (await fetch("./timeline.json")).json();
let stage, model, current;
const buttons = beats.map((b,i) => {
  const btn = document.createElement("button");
  btn.textContent = (i+1)+" · "+(b.text || b.motion.title);
  btn.onclick = () => { film.currentTime = (b.start-1)/24; draw(); };
  pick("nav").append(btn);
  return btn;
});

function draw() {
  const frame = Math.min(beats.at(-1).end,1+Math.floor(film.currentTime*24));
  const beat = beats.find(b => b.start<=frame && frame<=b.end);
  if (!beat) return;
  if (current !== beat) {
    buttons.forEach((btn,i)=>btn.setAttribute("aria-current",String(beats[i]===beat)));
    current = beat;
  }
  if (!model) return;
  const speaking = beat.speaker==="popo";
  const emotion = ({warm:"joy",alert:"curious"})[beat.emotion] || beat.emotion;
  const mood = speaking ? emotion : beat.emotion==="joy" ? "joy" : "curious";
  const clip = model.studies.find(s=>speaking && beat.motion.clips.includes(s.id)) ||
               model.studies.find(s=>s.id===(speaking?43:25));
  const u = (frame-beat.start)/(beat.end-beat.start+1);
  const letter = beat.text[Math.floor(u*beat.text.length)]?.toUpperCase();
  const t = (frame-beat.start)/24;
  const viseme = speaking && letter && "AIUEO".includes(letter) ? letter : "rest";
  const intensity = Number(gain.value)/100;
  stage.setTime((clip.start-1+u*(clip.end-clip.start))/24,{
    seconds:t,viseme,intensity,acting:intensity ? {
      cues:[[0,mood]],cueTime:t,accents:(speaking?[.18,.72]:[.36]).map(t=>({t,power:.8})),intensity
    }:null
  });
  pick("output").value = gain.value+"%";
  pick("#note").textContent = (speaking?"Berbicara":"Menyimak")+" · "+POPO_EMOTIONS[mood]+" · Frame "+frame;
}
function tick() {
  draw();
  if (!film.paused && !film.ended) requestAnimationFrame(tick);
}
film.onplay=tick;
film.onseeked=film.onpause=gain.oninput=draw;
draw();
try {
  stage=createThree2DStage(pick("canvas"));
  stage.setPlaying(false);
  model=await stage.loadCharacter("/characters/popo/bicara/popo_bicara.json");
  stage.setTransform({scale:1.45,posY:-1.6});
  yaw.oninput=()=>{ stage.setOrbitYaw(Number(yaw.value)); draw(); };
  window.addEventListener("resize",()=>{stage.resize();draw();});
  draw();
} catch (err) {
  pick("#note").textContent="Rig tidak tersedia. Periksa WebGL 2 dan aset Popo.";
  console.error(err);
}
