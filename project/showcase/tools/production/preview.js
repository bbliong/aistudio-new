import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { loadActor } from "../../engine/production/actor.js";

const $=s=>document.querySelector(s);
const canvas=$("canvas"), status=$("#result"), time=$("#time"), menu=$("#action");
const draco=new DRACOLoader().setDecoderPath("/studio/draco/");
const loader=new GLTFLoader().setDRACOLoader(draco);
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new T.Scene(), camera=new T.OrthographicCamera(-2,2,1,-1,.01,50);
camera.position.set(0,0,8);
const sun=new T.DirectionalLight(0xfff2de,2.05);
sun.position.set(-3,4,5);
scene.add(sun,new T.HemisphereLight(0xfffaff,0xffd5bd,1.9));
const groups=[-1,1].map(()=>new T.Group());
scene.add(...groups);
const shadow=new T.MeshBasicMaterial({color:0x73533a,transparent:true,opacity:.15,depthWrite:false});
for (const x of [-1,1]) {
  const mesh=new T.Mesh(new T.CircleGeometry(1,48),shadow);
  mesh.scale.set(.44,.045,1);
  mesh.position.set(x,-.825,-2);
  scene.add(mesh);
}

const cache=new Map();
let pair, actions=[], playing=false, previous=0, generation=0;
function pose(t, controls, angle) {
  const w=Math.sin(Math.PI*t)**2;
  const head=new T.Quaternion().setFromEuler(new T.Euler(-.12*w,.29*w,angle*w));
  return {controls:Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,w*v])),rotations:{Head:head}};
}
function options(actor, family) {
  const embedded=actor.clips.map(({name,duration,index})=>({name,duration,frame:t=>({clip:index,time:t*duration})}));
  const ears=family==="halo_cat"?{"ear.L":.22,"ear.R":-.14}:{};
  const paws=family==="halo_cat"?{"paw.Buka.L":.85,"paw.Tunjuk.R":.9}:{};
  return [...embedded,
    {name:"Senyum dan menoleh",duration:2,frame:t=>pose(t,{"mouth.smile":.9,...ears,...paws},-.14)},
    {name:"Ragu",duration:2.4,frame:t=>pose(t,{"mouth.frown":.95,...ears},.14)},
    {name:"Kedip",duration:1.4,frame:t=>pose(t,{"face.blink.L":1,"face.blink.R":1},0)},
    {name:"Tertawa",duration:2,frame:t=>pose(t,{"mouth.laugh":1,...ears},-.1)}];
}
function draw(){
  if (!pair) return;
  const action=actions[menu.selectedIndex];
  const t=Number(time.value)/1000;
  pair[1].sample(action.frame(t));
  $("output").textContent=(t*action.duration).toFixed(2)+" dtk";
  renderer.render(scene,camera);
}
function resize() {
  const width=canvas.clientWidth, height=canvas.clientHeight;
  renderer.setSize(width,height,false);
  const y=Math.max(.95,2*height/width);
  camera.top=y;
  camera.bottom=-y;
  camera.left= -y*width/height;
  camera.right=-camera.left;
  camera.updateProjectionMatrix();
  draw();
}
function stop(){playing=false;$("#play").textContent="Putar";}
function tick(now) {
  if (!playing) return;
  const d=actions[menu.selectedIndex].duration;
  time.value=(now-previous)/d%1000;
  draw();
  requestAnimationFrame(tick);
}
function verify(actor, actions) {
  const [base,test]=[actor.create(),actor.create()];
  function snapshot(obj){
    const state=[];
    obj.scene.traverse(o=>{
      state.push(...o.matrixWorld.elements,o.visible,...(o.morphTargetInfluences??[]));
    });
    if(state.some(v=>typeof v==="number" && !Number.isFinite(v))) throw new Error("Pose tidak valid");
    return JSON.stringify(state);
  }
  const neutral=snapshot(base);
  for(const action of actions){
    test.sample(action.frame(.5));
    const target=snapshot(test);
    if (target===neutral) throw new Error("Pose statis "+action.name);
    test.sample(action.frame(.9));
    test.sample(action.frame(.5));
    if (snapshot(test)!==target) throw new Error("Seek berubah "+action.name);
    test.reset();
    if (snapshot(test)!==neutral || snapshot(base)!==neutral) throw new Error("Reset atau isolasi gagal");
  }
  return [base,test];
}

async function load(id){
  const run=++generation;
  stop();
  status.textContent="Memeriksa "+id+"…";
  document.querySelectorAll("[data-id]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.id===id)));
  try {
    if (!cache.has(id)){
      const p=await (await fetch("/project/showcase/pilot-profiles/"+id+".json")).json();
      const actor=await loadActor(loader,p,{draft:true,dances:id==="naoki",haloClips:id!=="naoki",
        previewUrl:p.asset.glb.startsWith("production/") ? "project/showcase/pilot-profiles/"+id+".glb" : undefined});
      const items=options(actor,p.family);
      cache.set(id,{items,p,actors:verify(actor,items)});
    }
    if(run!==generation)return;
    const entry=cache.get(id);
    pair=entry.actors;
    actions=entry.items;
    menu.replaceChildren(...actions.map(a=>new Option(a.name)));
    time.value=500;
    groups.forEach((group,i)=>{
      group.clear();
      pair[i].reset();
      group.add(pair[i].scene);
      const h=entry.p.asset.restHeight;
      group.scale.setScalar(1.65/h);
      const box=new T.Box3();
      group.position.set(0,0,0);
      group.updateMatrixWorld(true);
      pair[i].scene.traverseVisible(o=>{if(o.isMesh)box.expandByObject(o,true);});
      group.position.set((i?1:-1)-(box.min.x+box.max.x)/2,-.825-box.min.y,0);
    });
    resize();
    status.textContent=actions.length+" gerakan diuji pada dua salinan. Posisi tetap konsisten saat waktu digeser dan diulang.";
  } catch(e) {
    status.textContent="Gagal memuat "+id+" · "+e.message;
    console.error(e);
  }
}
document.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>load(b.dataset.id));
menu.onchange=()=>{stop();time.value=500;draw();};
time.oninput=()=>{stop();draw();};
$("#reset").onclick=()=>{stop();time.value=0;draw();};
$("#play").onclick=()=>{
  if(!pair)return;
  if(playing)return stop();
  playing=true;
  previous=performance.now()-Number(time.value)*actions[menu.selectedIndex].duration;
  $("#play").textContent="Jeda";
  requestAnimationFrame(tick);
};
new ResizeObserver(resize).observe(canvas);
load("naoki");
