import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {loadActor} from "../../engine/production/actor.js";
import {measure,evaluate} from "./kungfu-pose.js";
import {selectMoves,bindMoves,applyMoves} from "./kungfu-motion.js";
import {outfit} from "./kungfu-costume.js";
import {stage} from "./kungfu-stage.js";

const $=s=>document.querySelector(s);
const canvas=$("canvas"),ctx=canvas.getContext("2d");
const slider=$("#time"),play=$("#play");
const clock=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
function camera(cam,script,t,state){
  const [a,b,from,to,d1,d2,h1,h2,elevation,roll]=script.camera.findLast(k=>k[0]<=t);
  const u=(t-a)/(b-a),yaw=T.MathUtils.lerp(from,to,u);
  const d=T.MathUtils.lerp(d1,d2,u)-state.hit*.19;
  const h=T.MathUtils.lerp(h1,h2,u)+.08+Math.max(0,4.8-d)*.16;
  const [x,,z]=state.frame.hipsOffset;
  cam.position.set(x*.52+d*Math.sin(yaw),h+elevation,z*.68+d*Math.cos(yaw));
  cam.lookAt(x*.52,h,z*.68);cam.rotateZ(roll+.014*state.hit);
}
function streak(t,start,x,y,dir,color){
  const k=(t-start)/.34;
  if(k<0||k>1)return;
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  ctx.globalAlpha=Math.sin(Math.PI*k)*.86;
  for(let j=0;j<5;j++){
    const r=(j-2)*22;
    ctx.fillStyle=j%2?color:"#fff9ce";
    ctx.beginPath();ctx.moveTo(-340+580*k,r*1.7);
    ctx.quadraticCurveTo(10,r*.5-13,280*k,r*.46);
    ctx.quadraticCurveTo(10,r*.5-5,-340+580*k,r*1.7);ctx.fill();
  }
  ctx.restore();
}
async function mount(){
  const script=await (await fetch("./popo-kungfu.json",{cache:"no-cache"})).json();
  const cast=$("#cast"),params=new URLSearchParams(location.search);
  const revisions={popo:"r016",ido:"r004",bambang:"r003",belang:"r003",bobol:"r003",cupi:"r003",
    ireng:"r003",pobi:"r003",pobo:"r003",poncat:"r003",pontu:"r003"};
  for(const id of Object.keys(revisions))cast.add(new Option(id[0].toUpperCase()+id.slice(1),id));
  if(Object.hasOwn(revisions,params.get("character")))cast.value=params.get("character");
  let current;
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setSize(canvas.width,canvas.height);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,16/9,.04,60);
  const sun=new T.DirectionalLight(0xffebd4,1.66),rim=new T.DirectionalLight(0xffda98,2.34);
  sun.position.set(-4,6,5);rim.position.set(3,4,-4);
  scene.add(sun,rim,new T.HemisphereLight(0xfffcf0,0xffb693,1.56));
  const animate=stage(scene);
  const shade=ctx.createLinearGradient(0,528,0,720);
  shade.addColorStop(0,"rgba(24,19,30,0)");shade.addColorStop(1,"rgba(35,15,23,.69)");
  const chapters=script.cuts.map((cut,i)=>{
    const b=document.createElement("button");
    b.textContent=cut.label;b.onclick=()=>{pause();show(cut.start);resume()};
    $("nav").append(b);return b;
  });
  function show(t){
    if(!current)return;
    const {actor,rest,moves,dress,profile}=current;
    const state=applyMoves(evaluate(script,t,rest),t,rest,moves,script);
    const {frame,line,cut}=state;
    for(const key of Object.keys(frame.controls))if(!profile.controls[key])delete frame.controls[key];
    actor.sample(frame);
    dress($("#uniform").value,t);
    for(const side of ["L","R"]){
      const [brow]=actor.joints.get("Brow."+side);
      brow.position.y-=state.browDrop;
      brow.position.z+=1.24*state.browDrop;
    }
    animate(t,state);camera(cam,script,t,state);
    sun.intensity=1.66-.47*state.tired;
    renderer.render(scene,cam);
    ctx.drawImage(renderer.domElement,0,0);
    for(const [at,side] of script.impacts){
      if(t<at-.13||t>at+.21)continue;
      const p=actor.joints.get("Hand."+side)[0].getWorldPosition(new T.Vector3()).project(cam);
      streak(t,at-.13,640*(1+p.x),360*(1-p.y),cam.position.x<0?1:-1,"#ffb949");
    }
    for(const at of [20.7,20.93,38.16,38.8,39.39])streak(t,at,1120-(t-at)*2000,at<30?241:352,-1,"#d2fcfc");
    if(line){
      ctx.fillStyle=shade;ctx.fillRect(0,528,1280,192);
      ctx.save();ctx.textAlign="center";ctx.fillStyle="#fffce9";
      ctx.font="bold 40px Segoe UI, sans-serif";ctx.lineJoin="round";
      ctx.strokeStyle="#371d21";ctx.lineWidth=7;
      ctx.strokeText(line.text,640,670,1170);ctx.fillText(line.text,640,670,1170);ctx.restore();
    }
    slider.value=t;
    $("output").textContent=clock(t)+" / "+clock(script.duration);
    chapters.forEach((b,i)=>b.setAttribute("aria-pressed",String(cut===script.cuts[i])));
    canvas.setAttribute("aria-label",cut.label+" · "+(line?.text??""));
  }
  let playing=false,raf,origin;
  function pause(){playing=false;cancelAnimationFrame(raf);play.textContent="Putar"}
  function tick(now){
    const t=T.MathUtils.clamp((now-origin)/1000,0,script.duration);
    show(t);if(t>=script.duration)pause();else raf=requestAnimationFrame(tick);
  }
  function resume(){
    playing=true;play.textContent="Jeda";
    origin=performance.now()-(+slider.value>=script.duration?0:+slider.value*1000);
    raf=requestAnimationFrame(tick);
  }
  const costume=new URLSearchParams(location.search).get("costume");
  if(costume==="1"||costume==="kungfu")$("#uniform").value="kungfu";
  if(costume==="off")$("#uniform").value="off";
  function saveChoice(){
    const url=new URL(location.href);
    url.searchParams.set("character",current.id);
    url.searchParams.set("costume",$("#uniform").value);
    history.replaceState(null,"",url);
  }
  $("#uniform").onchange=()=>{show(+slider.value);if(current)saveChoice()};
  async function swap(){
    const id=cast.value,name=cast.selectedOptions[0].text,revision=revisions[id];
    const run=playing||!current;
    pause();cast.disabled=true;play.disabled=true;
    $("#result").textContent="Memuat "+name+"…";
    const previous=current;
    try{
      const base="/production/candidates/"+id+"/"+revision+"/";
      const [profile,index]=await Promise.all(["profile","clips"].map(async f=>(await fetch(base+f+".json")).json()));
      const clipIndex=selectMoves({...script,characterId:id,revision},index);
      const pack=await loadActor(new GLTFLoader(),profile,{clipIndex,includeUnreviewed:true});
      const actor=pack.create();
      // Single-actor shot: normalize the cast scale before measuring IK in metres.
      const scale=actor.joints.get("Hips")[0].getWorldScale(new T.Vector3()).y;
      const mount=new T.Group();
      mount.scale.setScalar(1/scale);
      mount.add(actor.scene);
      mount.updateMatrixWorld(true);
      const rest=measure(actor.joints);
      const moves=bindMoves(script,pack.clips,profile,rest);
      current={id,mount,actor,rest,profile,moves,dress:outfit(actor)};
      if(previous)scene.remove(previous.mount);
      scene.add(mount);
      show(+slider.value);
      saveChoice();
      $("#rig").href="./preview.html?char="+id+"&revision="+revision;
      $("#rig").textContent="Uji rig · "+name+" "+revision+" ↗";
      $("#result").textContent="Tanpa suara · "+name+" "+revision+" · "+clipIndex.clips.length+" klip gerak";
      if(previous){
        previous.dress(false);
        previous.dress.dispose();
        previous.actor.scene.traverse(o=>{
          o.geometry?.dispose();o.skeleton?.dispose();
          if(o.material){
            for(const m of [o.material].flat()){
              for(const tex of Object.values(m))if(tex?.isTexture)tex.dispose();
              m.dispose();
            }
          }
        });
      }
    }catch(e){
      if(current!==previous)scene.remove(current.mount);
      current=previous;
      if(previous){cast.value=previous.id;scene.add(previous.mount);show(+slider.value)}
      $("#result").textContent="Gagal memuat "+name+" · "+e.message;
    }finally{
      cast.disabled=false;play.disabled=!current;
      if(run&&current)resume();
    }
  }
  cast.onchange=swap;
  slider.max=script.duration;
  slider.oninput=()=>{pause();show(+slider.value)};
  play.onclick=()=>playing?pause():resume();
  $("#reset").onclick=()=>{pause();show(0)};
  await swap();
}
mount().catch(e=>{$("#result").textContent="Gagal memuat Popo · "+e.message;console.error(e)});
