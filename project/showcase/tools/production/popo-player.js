import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadActor } from "../../engine/production/actor.js";
import { evaluate } from "./popo-acting.js";

const $=s=>document.querySelector(s);
const canvas=$("canvas"), ctx=canvas.getContext("2d"), slider=$("#time"), play=$("#play");
const clock=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");

async function mount(){
  const bg=new Image();
  bg.src="/backgrounds/living_room.jpg";
  const script=await (await fetch("./popo-monolog.json",{cache:"no-cache"})).json();
  const profile=await (await fetch(`/production/candidates/popo/${script.revision}/profile.json`)).json();
  const actor=(await loadActor(new GLTFLoader(),profile)).create();
  await bg.decode();
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(1280,720);
  const scene=new T.Scene(), cam=new T.OrthographicCamera(-2,2,1.125,-1.125,.01,30);
  const sun=new T.DirectionalLight(0xffead8,1.62);
  sun.position.set(4,4,5);
  scene.add(actor.scene,sun,new T.HemisphereLight(0xfffaff,0xffc299,1.48));
  const backdrop=document.createElement("canvas");
  backdrop.width=1400;backdrop.height=788;
  const b=backdrop.getContext("2d");
  b.filter="blur(6px)";
  b.drawImage(bg,-24,-14,1448,815);
  const shade=ctx.createLinearGradient(0,490,0,720);
  shade.addColorStop(0,"rgba(42,22,24,0)");
  shade.addColorStop(1,"rgba(30,18,21,.86)");
  let raf,origin,playing=false;
  const chapters=script.cuts.map((cut,i)=>{
    const button=document.createElement("button");
    button.textContent=cut.label;
    button.onclick=()=>{pause();show(cut.start);resume();};
    $("nav").append(button);
    return button;
  });
  function show(t){
    const {cut,line,zoom,frame}=evaluate(script,t);
    actor.sample(frame);
    cam.position.set(0,2.03+(zoom-1)*.59,8);
    cam.zoom=.86*zoom;cam.updateProjectionMatrix();
    const screenOff=T.MathUtils.smootherstep(t,20.05,20.23)*(1-T.MathUtils.smootherstep(t,56.36,56.9));
    sun.intensity=1.62-.46*screenOff;
    renderer.render(scene,cam);
    ctx.drawImage(backdrop,-60-frame.gaze[0]*14,-34,1400,788);
    ctx.fillStyle="rgba(34,45,81,"+(.16*screenOff)+")";
    ctx.fillRect(0,0,1280,720);
    ctx.drawImage(renderer.domElement,0,0);
    ctx.fillStyle=shade;ctx.fillRect(0,490,1280,230);
    const index=script.cuts.indexOf(cut);
    ctx.fillStyle="#153f3c";
    ctx.beginPath();ctx.roundRect(36,34,230,56,28);ctx.fill();
    ctx.font="bold 25px Segoe UI, sans-serif";ctx.textAlign="left";
    ctx.fillStyle="#ffdb84";ctx.fillText("0"+(index+1),59,70);
    ctx.fillStyle="white";ctx.fillText(cut.label,113,70);
    if(line){
      ctx.textAlign="center";
      ctx.font="bold 40px Segoe UI, sans-serif";
      ctx.lineJoin="round";ctx.lineWidth=7;ctx.strokeStyle="#382827";
      const lines=[""];
      for(const word of line.text.split(" ")){
        const next=(lines.at(-1)+" "+word).trim();
        if(ctx.measureText(next).width>1100) lines.push(word);
        else lines[lines.length-1]=next;
      }
      lines.forEach((text,i)=>{
        const y=662-(lines.length-1-i)*52;
        ctx.strokeText(text,640,y);ctx.fillText(text,640,y);
      });
    }
    slider.value=t;
    $("output").textContent=clock(t)+" / "+clock(script.duration);
    chapters.forEach((button,i)=>button.setAttribute("aria-pressed",String(index===i)));
    canvas.setAttribute("aria-label",cut.label+" · "+(line?.text??""));
  }
  function pause(){playing=false;cancelAnimationFrame(raf);play.textContent="Putar";}
  function tick(now){
    const t=Math.min(script.duration,Math.max(0,(now-origin)/1000));
    show(t);
    if(t>=script.duration) pause();
    else raf=requestAnimationFrame(tick);
  }
  function resume(){
    playing=true;play.textContent="Jeda";
    origin=performance.now()-(+slider.value>=script.duration?0:+slider.value*1000);
    raf=requestAnimationFrame(tick);
  }
  slider.max=script.duration;
  slider.oninput=()=>{pause();show(+slider.value);};
  play.onclick=()=>playing?pause():resume();
  $("#reset").onclick=()=>{pause();show(0);};
  show(0);play.disabled=false;
  $("#result").textContent="Tanpa suara · Pilih emosi untuk memutar dari bagian itu.";
}
mount().catch(e=>{$("#result").textContent="Gagal memuat demo · "+e.message;console.error(e);});
