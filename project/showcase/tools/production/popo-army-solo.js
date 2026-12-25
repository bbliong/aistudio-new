import {createPoseDebug} from "./cupi-pose-debug.js";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {loadActor} from "../../engine/production/actor.js";
import {measure,evaluateSolo} from "./army-solo-pose.js";
import {selectMoves,bindMoves,applyMoves} from "./army-motion.js";
import {outfit} from "./army-costume.js";
import {soloStage} from "./army-solo-stage.js";
import {applyCupiTeksturFur} from "./cupi-tekstur-fur.js";

const $=s=>document.querySelector(s);
const canvas=$("canvas"),ctx=canvas.getContext("2d");
const slider=$("#time"),play=$("#play");
const clock=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
function segAt(keys,t){
  const i=keys.findIndex(k=>k[0]>t);
  const b=i<0?keys.length-1:Math.max(1,i);
  const a=keys[b-1],c=keys[b];
  const u=T.MathUtils.smootherstep(t,a[0],c[0]);
  return [a,c,u];
}
function camera(cam,script,t,state){
  const [a,b,u]=segAt(script.camera,t);
  const pos=new T.Vector3(...a[1]).lerp(new T.Vector3(...b[1]),u);
  const look=new T.Vector3(...a[2]).lerp(new T.Vector3(...b[2]),u);
  const shake=.008+.02*warAt(script,t)+.05*state.hit;
  pos.x+=shake*Math.sin(t*7.3);pos.y+=shake*.7*Math.sin(t*9.1+1);
  cam.position.copy(pos);cam.lookAt(look);
  cam.rotateZ(T.MathUtils.lerp(a[4],b[4],u)+.02*state.hit);
  cam.fov=T.MathUtils.lerp(a[3],b[3],u);cam.updateProjectionMatrix();
}
function warAt(script,t){
  const [a,b,u]=segAt(script.war,t);
  return T.MathUtils.lerp(a[1],b[1],u);
}
function posAt(script,t){
  const [a,b,u]=segAt(script.pos,t);
  const k=t>56.5?T.MathUtils.clamp((t-a[0])/(b[0]-a[0]),0,1):u;
  return {x:T.MathUtils.lerp(a[1],b[1],k),z:T.MathUtils.lerp(a[2],b[2],k),
    yaw:T.MathUtils.degToRad(T.MathUtils.lerp(a[3],b[3],u))};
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

// Senapan mainan: sumbu +Z ke moncong, origin di gagang belakang, ujung oranye.
function buildRifle(){
  const g=new T.Group();
  const body=new T.MeshStandardMaterial({color:0x3a4038});
  const dark=new T.MeshStandardMaterial({color:0x272b26});
  const wood=new T.MeshStandardMaterial({color:0x8a5f3a});
  const orange=new T.MeshStandardMaterial({color:0xff7a1a});
  const box=(x,y,z,w,h,dep,mat,rx=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,dep),mat);
    m.position.set(x,y,z);m.rotation.x=rx;g.add(m);return m;};
  const cyl=(x,y,z,r,len,mat)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,len,14),mat);
    m.position.set(x,y,z);m.rotation.x=Math.PI/2;g.add(m);return m;};
  box(0,-.02,-.24,.075,.17,.34,wood,-.18);          // popor
  box(0,.02,.08,.085,.13,.42,body);                  // badan
  box(0,.10,.02,.05,.07,.20,dark);                   // bidikan belakang
  cyl(0,.045,.52,.032,.52,dark);                     // laras
  cyl(0,.045,.80,.042,.09,orange);                   // ujung mainan
  box(0,-.15,.16,.06,.24,.10,dark,.35);              // magazen
  box(0,-.13,-.05,.06,.18,.08,wood,.3);              // gagang
  box(0,-.09,.42,.055,.13,.07,dark,.15);             // pegangan depan
  box(0,.115,.62,.03,.06,.04,dark);                  // pisir depan
  g.scale.setScalar(1.32);g.visible=false;
  return g;
}
function rifleTransform(mode,actor,state){
  const hand=side=>actor.joints.get("Hand."+side)[0].getWorldPosition(new T.Vector3());
  const R=hand("R"),L=hand("L");
  let origin,dir;
  if(mode==="hug"){origin=R.clone().add(new T.Vector3(-.05,-.08,.12));dir=new T.Vector3(-.62,.5,-.25).normalize();}
  else if(mode==="lean"){origin=new T.Vector3(-2.02,.42,-.05);dir=new T.Vector3(-.28,.92,-.18).normalize();}
  else if(mode==="low"){origin=R.clone();dir=new T.Vector3(-.12,-.28,.95).normalize();}
  else if(mode==="sling"){
    origin=new T.Vector3(state.frame.hipsOffset[0]-.64,.98+state.frame.hipsOffset[1],state.frame.hipsOffset[2]+.14);
    dir=new T.Vector3(-.30,1,-.08).normalize();
  }else{
    dir=L.clone().sub(R);
    if(dir.lengthSq()<.01)dir.set(0,.2,1);
    dir.normalize();
    origin=R.clone().addScaledVector(dir,-.02);
  }
  const z=dir,x=new T.Vector3(0,1,0).cross(z);
  if(x.lengthSq()<.001)x.set(1,0,0);else x.normalize();
  const y=z.clone().cross(x);
  const quat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
  return {origin,quat};
}
function placeRifle(rifle,script,t,actor,state){
  const seg=script.rifle.findLast(r=>r[0]<=t),idx=script.rifle.indexOf(seg);
  const cur=rifleTransform(seg[1],actor,state);
  let {origin,quat}=cur;
  if(idx>0&&t-seg[0]<.7){
    const prev=rifleTransform(script.rifle[idx-1][1],actor,state);
    const k=T.MathUtils.smoothstep(t,seg[0],seg[0]+.7);
    origin=prev.origin.lerp(cur.origin,k);
    quat=prev.quat.slerp(cur.quat,k);
  }
  rifle.position.copy(origin);rifle.quaternion.copy(quat);rifle.visible=true;
}

// Surat kertas lusuh: dua halaman berengsel yang membuka, lalu diremas
// (skala menyusut + permukaan berkerut) dan dimasukkan ke saku.
function buildLetter(){
  const g=new T.Group();
  const tex=(()=>{const c=document.createElement("canvas");c.width=256;c.height=340;
    const x=c.getContext("2d");x.fillStyle="#e9dfc8";x.fillRect(0,0,256,340);
    x.fillStyle="rgba(150,125,90,.35)";
    for(let i=0;i<26;i++)x.fillRect((i*47)%256,(i*83)%340,18+(i%5)*9,3);
    x.strokeStyle="rgba(90,75,60,.75)";x.lineWidth=2;
    for(let row=0;row<11;row++){x.beginPath();
      const y=44+row*25;x.moveTo(26,y);
      for(let px=26;px<225;px+=9)x.lineTo(px,y+Math.sin(px*.24+row*2.1)*2.6);
      x.stroke();}
    x.fillStyle="rgba(120,70,55,.8)";x.beginPath();x.arc(208,302,15,0,Math.PI*2);x.fill();
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;})();
  const mat=new T.MeshLambertMaterial({map:tex,emissive:0x4a4033,emissiveIntensity:.4});
  const backMat=new T.MeshLambertMaterial({color:0xe6dcc2,emissive:0x7a6c52,emissiveIntensity:.55});
  const pages=[];
  for(const side of [-1,1]){
    const geo=new T.PlaneGeometry(.21,.29,6,8);
    const page=new T.Mesh(geo,mat);
    page.position.x=side*.105;
    // Punggung kertas polos menghadap kamera; tulisan menghadap pembaca.
    const backGeo=new T.PlaneGeometry(.21,.29,6,8);
    const back=new T.Mesh(backGeo,backMat);
    back.position.set(side*.105,0,-.0025);back.rotation.y=Math.PI;
    const hinge=new T.Group();hinge.add(page,back);g.add(hinge);
    pages.push({hinge,geos:[geo,backGeo],base:geo.attributes.position.array.slice(),side});
  }
  g.visible=false;
  return {group:g,pages};
}
function placeLetter(letter,script,t,actor){
  const seg=script.letter.findLast(r=>r[0]<=t);
  const mode=seg[1];
  if(mode==="hidden"){letter.group.visible=false;return;}
  const hand=side=>actor.joints.get("Hand."+side)[0].getWorldPosition(new T.Vector3());
  const L=hand("L"),R=hand("R"),mid=L.clone().add(R).multiplyScalar(.5);
  let open=0,crumple=0,scale=1;
  if(mode==="pocket"){open=T.MathUtils.smoothstep(t,10.8,12.2)*.25;scale=.55+.45*open;}
  else if(mode==="open"){open=.25+.75*T.MathUtils.smoothstep(t,12.2,14.2);}
  else if(mode==="crumple"){open=1;crumple=T.MathUtils.smoothstep(t,43.6,47.5);}
  else if(mode==="stow"){open=1;crumple=1;scale=1-.75*T.MathUtils.smoothstep(t,53.2,55.2);}
  if(scale<.3){letter.group.visible=false;return;}
  letter.group.visible=true;
  // Surat disejajarkan sumbu kedua tangan yang memegang tepi bawahnya,
  // miring wajar ke wajah pembaca. Cara lama (tengah tangan + offset
  // dunia, lookAt kepala) membuat surat jadi nampan horizontal di
  // pangkuan, lebih lebar dari jarak tangan, jari menembus kertas.
  const xAxis=R.clone().sub(L);
  if(xAxis.lengthSq()<.01)xAxis.set(-1,0,0);
  xAxis.normalize();
  const away=new T.Vector3(0,1,0).cross(xAxis).normalize();
  const normal=away.clone().multiplyScalar(-.88)
    .add(new T.Vector3(0,.45-.18*crumple,0)).normalize();
  const yAxis=new T.Vector3().crossVectors(normal,xAxis).normalize();
  const zAxis=new T.Vector3().crossVectors(xAxis,yAxis).normalize();
  letter.group.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(xAxis,yAxis,zAxis));
  letter.group.position.copy(mid)
    .addScaledVector(yAxis,.09*scale*(1-.35*crumple))
    .addScaledVector(away,.035);
  letter.group.scale.setScalar(1.38*(1-.22*crumple)*scale);
  for(const {hinge,geos,base,side} of letter.pages){
    hinge.rotation.y=side*(1-open)*1.15+side*crumple*.45;
    for(const geo of geos){
      const posAttr=geo.attributes.position;
      for(let i=0;i<posAttr.count;i++){
        const bx=base[i*3],by=base[i*3+1];
        posAttr.setZ(i,crumple*.035*Math.sin(bx*55+by*37+side*2));
      }
      posAttr.needsUpdate=true;
    }
  }
}
// Air mata: kilau di mata + tetes jatuh saat pilu/patah hati.
function buildTears(scene){
  const mat=new T.MeshBasicMaterial({color:0xcfe6f5,transparent:true,opacity:.9});
  const drops=Array.from({length:10},()=>{
    const m=new T.Mesh(new T.SphereGeometry(.023,8,8),mat.clone());
    m.scale.y=1.7;m.visible=false;scene.add(m);return m;
  });
  const glisten=Array.from({length:2},()=>{
    const m=new T.Mesh(new T.SphereGeometry(.032,8,8),mat.clone());
    m.visible=false;scene.add(m);return m;
  });
  return {drops,glisten};
}
function placeTears(tears,t,actor,state){
  const sad=state.sad;
  const headJoint=actor.joints.get("Head")[0];
  const head=headJoint.getWorldPosition(new T.Vector3());
  const quat=headJoint.getWorldQuaternion(new T.Quaternion());
  const eye=side=>head.clone().add(new T.Vector3(side*.13,.1,.3).applyQuaternion(quat));
  tears.glisten.forEach((m,i)=>{
    const side=i===0?1:-1;
    m.visible=sad>.35;
    m.position.copy(eye(side));
    m.material.opacity=.35+.55*sad*(.7+.3*Math.sin(t*5+i*2));
    const s=.7+.6*sad;m.scale.set(s,s*1.25,s);
  });
  tears.drops.forEach((m,i)=>{
    const side=i%2?1:-1;
    const cycle=2.6+(i%3)*.7;
    const k=((t+i*.83)%cycle)/cycle;
    const active=sad>.62&&k<.55;
    m.visible=active;
    if(!active)return;
    const start=eye(side);
    m.position.set(start.x,start.y-k*.62,start.z+.015*k);
    m.material.opacity=.95*(1-k/.55)*Math.min(1,(sad-.55)*2.4);
  });
}
// Audio perang prosedural: angin/asap + tembakan & ledakan jauh.
// Teredam (lowpass + volume kecil) saat membaca surat, penuh saat menerjang.
function buildAudio(script){
  let ctx=null,master,filter,noiseGain,started=false,muted=false;
  function ensure(){
    if(ctx)return;
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=500;
    master=ctx.createGain();master.gain.value=0;
    filter.connect(master).connect(ctx.destination);
    const len=ctx.sampleRate*3,buf=ctx.createBuffer(1,len,ctx.sampleRate);
    const data=buf.getChannelData(0);let last=0;
    for(let i=0;i<len;i++){const white=Math.random()*2-1;last=(last+.02*white)/1.02;data[i]=last*3.2;}
    const noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;
    noiseGain=ctx.createGain();noiseGain.gain.value=.5;
    noise.connect(noiseGain).connect(filter);noise.start();
  }
  function boom(war){
    if(!ctx||muted)return;
    const t0=ctx.currentTime;
    const osc=ctx.createOscillator(),g=ctx.createGain();
    osc.type="sine";osc.frequency.setValueAtTime(72,t0);
    osc.frequency.exponentialRampToValueAtTime(34,t0+.7);
    g.gain.setValueAtTime(.0001,t0);
    g.gain.exponentialRampToValueAtTime(.25+.75*war,t0+.03);
    g.gain.exponentialRampToValueAtTime(.0001,t0+.85);
    osc.connect(g).connect(filter);osc.start(t0);osc.stop(t0+.9);
  }
  function shots(war){
    if(!ctx||muted)return;
    for(let i=0;i<3;i++){
      const t0=ctx.currentTime+i*.13+Math.random()*.05;
      const src=ctx.createBufferSource();
      const len=ctx.sampleRate*.07,buf=ctx.createBuffer(1,len,ctx.sampleRate);
      const d=buf.getChannelData(0);
      for(let j=0;j<len;j++)d[j]=(Math.random()*2-1)*(1-j/len);
      src.buffer=buf;
      const g=ctx.createGain();g.gain.value=.12+.5*war;
      src.connect(g).connect(filter);src.start(t0);
    }
  }
  let lastBoom=-9,lastShots=-9;
  return {
    start(){ensure();ctx.resume();started=true;},
    stop(){if(master)master.gain.linearRampToValueAtTime(0,ctx.currentTime+.25);started=false;},
    toggleMute(){muted=!muted;if(master&&muted)master.gain.value=0;return muted;},
    update(t,playing){
      if(!ctx||!started||muted)return;
      const war=warAt(script,t);
      master.gain.linearRampToValueAtTime(playing?.16+.5*war:0,ctx.currentTime+.18);
      filter.frequency.linearRampToValueAtTime(380+5200*war*war,ctx.currentTime+.25);
      noiseGain.gain.value=.35+.65*war;
      if(playing&&t-lastBoom>4.5+((t*7)%3)){boom(war);lastBoom=t;}
      if(playing&&t-lastShots>2.2+((t*11)%2)){shots(war);lastShots=t;}
    }
  };
}

async function mount(){
  const script=await (await fetch("./popo-army-solo.json",{cache:"no-cache"})).json();
  const cast=$("#cast"),params=new URLSearchParams(location.search);
  const poseDebug=createPoseDebug(params,()=>show(+slider.value));
  const revisions={popo:"r016",ido:"r004",bambang:"r003",belang:"r003",bobol:"r003",cupi:"r003",
    ireng:"r003",pobi:"r003",pobo:"r003",poncat:"r003",pontu:"r003"};
  const variants={
    cupi_tekstur:{
      label:"Cupi (Tekstur)",
      baseId:"cupi",
      revision:"r003",
      profile:"/production/reviews/cupi/tekstur/profile.json",
      furMeta:"/production/reviews/cupi/tekstur/fur_meta.json",
      statusSuffix:"sumber Cupi_Tekstur.blend",
      rigLabel:"Uji rig · Cupi r003 ↗",
    }
  };
  for(const id of Object.keys(revisions)){
    cast.add(new Option(id[0].toUpperCase()+id.slice(1),id));
    if(id==="cupi")for(const [vid,v] of Object.entries(variants))cast.add(new Option(v.label,vid));
  }
  const requested=params.get("character");
  if(requested&&(Object.hasOwn(revisions,requested)||Object.hasOwn(variants,requested)))cast.value=requested;
  let current;
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setSize(canvas.width,canvas.height);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,16/9,.04,60);
  const sun=new T.DirectionalLight(0xffd9ae,1.25),rim=new T.DirectionalLight(0xffc98f,1.7);
  sun.position.set(-4,6,5);rim.position.set(3,4,-4);
  scene.add(sun,rim,new T.HemisphereLight(0xcfd4d8,0x6b5a48,1.05));
  const animate=soloStage(scene);
  const letter=buildLetter();scene.add(letter.group);
  const tears=buildTears(scene);
  const audio=buildAudio(script);
  const rifle=buildRifle();scene.add(rifle);
  const shade=ctx.createLinearGradient(0,528,0,720);
  shade.addColorStop(0,"rgba(24,19,30,0)");shade.addColorStop(1,"rgba(35,15,23,.69)");
  const chapters=script.cuts.map((cut,i)=>{
    const b=document.createElement("button");
    b.textContent=cut.label;b.onclick=()=>{pause();show(cut.start);resume()};
    $("nav").append(b);return b;
  });
  let playing=false;
  function show(t){
    if(!current)return;
    const {actor,rest,moves,dress,profile}=current;
    const state=applyMoves(evaluateSolo(script,t,rest),t,rest,moves,script);
    const {frame,line,cut}=state;
    for(const key of Object.keys(frame.controls))if(!profile.controls[key])delete frame.controls[key];
    const actorPos=posAt(script,t);
    current.mount.position.set(actorPos.x,0,actorPos.z);
    current.mount.rotation.y=actorPos.yaw;
    actor.sample(frame);
    current.mount.updateMatrixWorld(true);
    if(actor.poseTrial){const p=actor.poseTrial,q=p.restInverse.clone().multiply(p.bone.quaternion);if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);p.weight=T.MathUtils.clamp((-0.43826*q.x-0.19602*q.y+0.24117*q.z)/0.28865,0,1);for(const [mesh,i] of p.targets)mesh.morphTargetInfluences[i]=p.weight;p.delta=q;}
    dress($("#uniform").value,t);
    placeRifle(rifle,script,t,actor,state);
    placeLetter(letter,script,t,actor);
    placeTears(tears,t,actor,state);
    for(const side of ["L","R"]){
      const [brow]=actor.joints.get("Brow."+side);
      brow.position.y-=state.browDrop;
      brow.position.z+=1.24*state.browDrop;
    }
    animate(t,actorPos,warAt(script,t));camera(cam,script,t,state);audio.update(t,playing);poseDebug?.(cam,actor,t);
    sun.intensity=1.05+.45*warAt(script,t);
    renderer.render(scene,cam);
    ctx.drawImage(renderer.domElement,0,0);
    const bar=54-22*T.MathUtils.smoothstep(t,56,60);
    ctx.fillStyle="#0d0b09";ctx.fillRect(0,0,1280,bar);ctx.fillRect(0,720-bar,1280,bar);
    const vig=ctx.createRadialGradient(640,360,300,640,360,760);
    vig.addColorStop(0,"rgba(20,16,12,0)");vig.addColorStop(1,"rgba(20,16,12,.42)");
    ctx.fillStyle=vig;ctx.fillRect(0,0,1280,720);
    // Kilatan moncong + garis peluru imajiner saat menembak balas.
    for(const [at] of script.impacts.slice(1)){
      if(t<at||t>at+.16)continue;
      const muzzle=rifle.localToWorld(new T.Vector3(0,.045,.86)).project(cam);
      const mx=640*(1+muzzle.x),my=360*(1-muzzle.y),k=1-(t-at)/.16;
      ctx.save();ctx.globalAlpha=k;ctx.fillStyle="#ffd76a";
      ctx.beginPath();
      for(let j=0;j<8;j++){const a=j*Math.PI/4,r=j%2?16:44;
        ctx.lineTo(mx+r*Math.cos(a),my+r*Math.sin(a));}
      ctx.closePath();ctx.fill();
      ctx.strokeStyle="#fff3c4";ctx.lineWidth=3;ctx.beginPath();
      ctx.moveTo(mx,my);ctx.lineTo(mx+520*k,my-36*k);ctx.stroke();ctx.restore();
    }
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
  let raf,origin;
  function pause(){playing=false;cancelAnimationFrame(raf);play.textContent="Putar";audio.stop()}
  function tick(now){
    const t=T.MathUtils.clamp((now-origin)/1000,0,script.duration);
    show(t);if(t>=script.duration)pause();else raf=requestAnimationFrame(tick);
  }
  function resume(){
    playing=true;play.textContent="Jeda";audio.start();
    origin=performance.now()-(+slider.value>=script.duration?0:+slider.value*1000);
    raf=requestAnimationFrame(tick);
  }
  const costume=new URLSearchParams(location.search).get("costume");
  if(costume==="off")$("#uniform").value="off";
  else $("#uniform").value="army";
  function saveChoice(){
    const url=new URL(location.href);
    url.searchParams.set("character",current.id);
    url.searchParams.set("costume",$("#uniform").value);
    history.replaceState(null,"",url);
  }
  $("#uniform").onchange=()=>{show(+slider.value);if(current)saveChoice()};
  async function swap(){
    const id=cast.value,variant=variants[id],baseId=variant?.baseId??id;
    const name=cast.selectedOptions[0].text,revision=variant?.revision??revisions[id];
    const run=(playing||!current)&&!params.has("t");
    pause();cast.disabled=true;play.disabled=true;
    $("#result").textContent="Memuat "+name+"…";
    const previous=current;
    try{
      const base="/production/candidates/"+baseId+"/"+revision+"/";
      const profileUrl=variant?.profile??(base+"profile.json");
      const [profile,index,furMeta]=await Promise.all([
        fetch(profileUrl,{cache:variant?"no-store":"default"}).then(r=>{if(!r.ok)throw Error("Profil tidak ditemukan · "+profileUrl);return r.json()}),
        fetch(base+"clips.json").then(r=>{if(!r.ok)throw Error("Klip tidak ditemukan");return r.json()}),
        variant?.furMeta?fetch(variant.furMeta,{cache:"no-store"}).then(r=>r.ok?r.json():null):Promise.resolve(null),
      ]);
      const clipIndex=selectMoves({...script,characterId:baseId,revision},index);
      if(id==="pontu" && params.get("coat")!=="original"){
        const sample=await fetch("/production/reviews/pontu/r003/coat/pontu.json",{cache:"no-store"});
        if(sample.ok)Object.assign(profile.asset,await sample.json());
      }
    if(id==="cupi_tekstur" && params.get("poseTrial")==="1") profile.asset.glb="production/candidates/cupi/r003/Cupi_PoseTrial.glb";
    if(id==="cupi_tekstur" && params.get("poseTrial")==="1") profile.asset.sha256="480bd4176a87ae8c7cfa8196c90d8b9b75ac2b756a75957688180b258f845d7a";
    if(id==="cupi_tekstur" && params.get("poseTrial")==="1" && params.get("poseFix")==="1"){profile.asset.glb="production/candidates/cupi/r003/cupifix.glb";profile.asset.sha256="f48d3ea70f5527fa801c06c8b6897535b5c0240861afc43a997906ecfdf8c3e9";}
    if(id==="cupi_tekstur" && params.get("poseTrial")==="1" && params.get("poseFix")==="3"){profile.asset.glb="production/candidates/cupi/r003/cupifix3.glb";profile.asset.sha256="15b90e2873dbcfeeb7747a89f7450302981ac654fb9d3d3f559902f2118fdd32";}
    if(id==="cupi_tekstur" && params.get("poseTrial")==="1" && params.get("poseFix")==="4"){profile.asset.glb="production/candidates/cupi/r003/cupifix4.glb";profile.asset.sha256="27c364a9a0e92e43c8d67b43e5e29700b4494f00936c3f78f7f31658301e37e6";}
      const pack=await loadActor(new GLTFLoader(),profile,{clipIndex,includeUnreviewed:true});
      const actor=pack.create();
    if(id==="cupi_tekstur"&&params.get("poseTrial")==="1"&&params.get("poseDriver")==="1"){const bone=actor.joints.get("Forearm.L")?.[0],targets=[];actor.scene.traverse(o=>{const i=o.morphTargetDictionary?.["ElbowBend.L"];if(i!==undefined&&o.morphTargetInfluences)targets.push([o,i]);});if(!bone||!targets.length)throw new Error("Cupi pose trial: missing bone or morph");actor.poseTrial={bone,targets,restInverse:bone.quaternion.clone().invert(),weight:0};window.__cupiPoseTrial=actor.poseTrial;}
      if(id==="cupi_tekstur"&&params.get("armNormals")!=="original")actor.scene.traverse(o=>{if(o.isSkinnedMesh&&o.name.includes("SM_Tubuh")){o.geometry=o.geometry.clone();for(const [name,i] of Object.entries(o.morphTargetDictionary||{})){if(name.startsWith("SpriteVolume.")||name.startsWith("SpriteAxilla.")){const a=o.geometry.morphAttributes.normal?.[i];if(a){a.array.fill(0);a.needsUpdate=true;}}}}}); // Cupi shading workaround: retain corrective positions but ignore their stale normals. armNormals=original restores the baseline.
      const disposeFur=furMeta?applyCupiTeksturFur(actor,furMeta):()=>{};
      // Single-actor shot: normalize the cast scale before measuring IK in metres.
      const scale=actor.joints.get("Hips")[0].getWorldScale(new T.Vector3()).y;
      const mount=new T.Group();
      mount.scale.setScalar(1/scale);
      mount.add(actor.scene);
      mount.updateMatrixWorld(true);
      const rest=measure(actor.joints);
      const moves=bindMoves(script,pack.clips,profile,rest);
      current={id,mount,actor,rest,profile,moves,dress:outfit(actor),disposeFur};
      if(previous)scene.remove(previous.mount);
      scene.add(mount);
      show(+slider.value);
      saveChoice();
      $("#rig").href="./preview.html?char="+baseId+"&revision="+revision;
      $("#rig").textContent=variant?.rigLabel??("Uji rig · "+name+" "+revision+" ↗");
      $("#result").textContent="Audio perang prosedural · "+name+(variant?" · "+variant.statusSuffix:" "+revision)+" · "+clipIndex.clips.length+" klip gerak";
      if(previous){
        previous.dress(false);
        previous.dress.dispose();
        previous.disposeFur?.();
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
  if(params.has("t"))slider.value=T.MathUtils.clamp(+params.get("t")||0,0,script.duration);
  slider.oninput=()=>{pause();show(+slider.value)};
  play.onclick=()=>playing?pause():resume();
  $("#reset").onclick=()=>{pause();show(0)};
  const muteBtn=document.createElement("button");muteBtn.textContent="Suara: nyala";
  muteBtn.onclick=()=>{muteBtn.textContent=audio.toggleMute()?"Suara: mati":"Suara: nyala"};
  $("#reset").after(muteBtn);
  await swap();
}
mount().catch(e=>{$("#result").textContent="Gagal memuat Popo · "+e.message;console.error(e)});
