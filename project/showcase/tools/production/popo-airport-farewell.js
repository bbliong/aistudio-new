import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {loadActor} from "../../engine/production/actor.js";
import {measure,evaluateAirport} from "./airport-pose.js";
import {selectMoves,bindMoves,applyMoves} from "./army-motion.js";
import {outfit} from "./army-costume.js";
import {airportStage} from "./airport-stage.js";
import {applyCupiTeksturFur} from "./cupi-tekstur-fur.js";

const $=s=>document.querySelector(s);
const canvas=$("canvas"),ctx=canvas.getContext("2d");
const slider=$("#time"),play=$("#play");
const clock=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
const clamp=T.MathUtils.clamp;

// Posisi + arah hadap aktor dari trek JSON [detik,x,z,rotYderajat];
// segmen lokomosi (jalan) bergerak kecepatan tetap mengikuti stride klip.
function posAt(keys,t,linear=[]){
  const i=keys.findIndex(k=>k[0]>t);
  const b=i<0?keys.length-1:Math.max(1,i);
  const [a,c]=[keys[b-1],keys[b]];
  const u=linear.some(([from,to])=>t>=from&&t<=to)
    ? T.MathUtils.clamp((t-a[0])/(c[0]-a[0]),0,1)
    : T.MathUtils.smootherstep(t,a[0],c[0]);
  return {x:T.MathUtils.lerp(a[1],c[1],u),z:T.MathUtils.lerp(a[2],c[2],u),y:0,
    rotY:T.MathUtils.degToRad(T.MathUtils.lerp(a[3],c[3],u))};
}
function facing(rotY){return new T.Vector3(Math.sin(rotY),0,Math.cos(rotY));}
function leftOf(rotY){return new T.Vector3(Math.cos(rotY),0,-Math.sin(rotY));}

// Koper kabin A: badan mustard + tali + gagang teleskopik + roda.
// Origin di tengah badan; palang gagang di y +0,48 tempat tangan menggenggam.
function buildSuitcase(){
  const g=new T.Group();
  const bodyMat=new T.MeshStandardMaterial({color:0xd9a441,roughness:.5});
  const trimMat=new T.MeshStandardMaterial({color:0x5a4038,roughness:.65});
  const metalMat=new T.MeshStandardMaterial({color:0xb8bcc2,roughness:.35,metalness:.7});
  const box=(x,y,z,w,h,d,mat)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);g.add(m);return m;};
  box(0,0,0,.58,.68,.28,bodyMat);
  box(0,.27,0,.60,.06,.30,trimMat);
  box(0,-.27,0,.60,.06,.30,trimMat);
  box(-.17,0,.145,.06,.68,.02,trimMat);
  box(.17,0,.145,.06,.68,.02,trimMat);
  box(0,.08,.15,.20,.15,.02,new T.MeshStandardMaterial({color:0xf3e3c2,roughness:.8})); // label bagasi
  for(const sx of[-.13,.13]){
    const rod=new T.Mesh(new T.CylinderGeometry(.022,.022,.20,8),metalMat);
    rod.position.set(sx,.40,-.05);g.add(rod);
  }
  // Palang gagang di y +0,48 dari origin: origin tegak 0,42 -> palang 0,90,
  // setinggi tangan kanan pose grip (±0,86) supaya tangan benar di gagang.
  box(0,.46,-.05,.36,.055,.07,trimMat);
  for(const sx of[-.17,.17])for(const sz of[-.07,.07]){
    const wheel=new T.Mesh(new T.CylinderGeometry(.055,.055,.045,14),
      new T.MeshStandardMaterial({color:0x2a2a2e,roughness:.6}));
    wheel.position.set(sx,-.395,sz);wheel.rotation.z=Math.PI/2;g.add(wheel);
  }
  return g;
}
// Transform koper per mode. held: berdiri di samping A, gagang di tangan
// kanan. stand: ditinggal berdiri saat A melangkah mendekat. pull: miring
// ditarik di belakang A yang berjalan ke gerbang, gagang tetap di tangan.
function suitcaseTransform(mode,unit){
  const {actor,place}=unit;
  const handR=actor.joints.get("Hand.R")[0].getWorldPosition(new T.Vector3());
  const f=facing(place.rotY),left=leftOf(place.rotY);
  if(mode==="stand"){
    return {origin:new T.Vector3(-.98,.44,.66),
      quat:new T.Quaternion().setFromEuler(new T.Euler(0,.5,0))};
  }
  if(mode==="pull"){
    const origin=handR.clone().addScaledVector(f,-.52).add(new T.Vector3(0,-.34,0));
    origin.y=Math.max(origin.y,.40);
    const quat=new T.Quaternion().setFromEuler(new T.Euler(-.42,place.rotY,0,"YXZ"));
    return {origin,quat};
  }
  // held: badan koper tegak di bawah tangan, sedikit di belakang-samping.
  const origin=new T.Vector3(handR.x,.44,handR.z).addScaledVector(f,-.08).addScaledVector(left,-.16);
  const quat=new T.Quaternion().setFromEuler(new T.Euler(0,place.rotY,0));
  return {origin,quat};
}
function placeSuitcase(suitcase,script,t,unit){
  const sched=script.suitcase;
  const seg=sched.findLast(r=>r[0]<=t),idx=sched.indexOf(seg);
  const cur=suitcaseTransform(seg[1],unit);
  let {origin,quat}=cur;
  if(idx>0&&t-seg[0]<.9){
    const prev=suitcaseTransform(sched[idx-1][1],unit);
    const k=T.MathUtils.smoothstep(t,seg[0],seg[0]+.9);
    origin=prev.origin.lerp(cur.origin,k);
    quat=prev.quat.slerp(cur.quat,k);
  }
  suitcase.position.copy(origin);suitcase.quaternion.copy(quat);suitcase.visible=true;
}

// Air mata per aktor: kilau mata berkaca-kaca + tetes jatuh (pola solo).
function buildTears(scene){
  const mat=new T.MeshBasicMaterial({color:0xd8ecf8,transparent:true,opacity:.9});
  const drops=Array.from({length:10},()=>{
    const m=new T.Mesh(new T.SphereGeometry(.031,8,8),mat.clone());
    m.scale.y=1.7;m.visible=false;scene.add(m);return m;
  });
  const glisten=Array.from({length:2},()=>{
    const m=new T.Mesh(new T.SphereGeometry(.04,8,8),mat.clone());
    m.visible=false;scene.add(m);return m;
  });
  return {drops,glisten};
}
function placeTears(tears,t,actor,sad){
  const headJoint=actor.joints.get("Head")[0];
  const head=headJoint.getWorldPosition(new T.Vector3());
  const quat=headJoint.getWorldQuaternion(new T.Quaternion());
  const eye=side=>head.clone().add(new T.Vector3(side*.13,.1,.3).applyQuaternion(quat));
  tears.glisten.forEach((m,i)=>{
    const side=i===0?1:-1;
    m.visible=sad>.32;
    m.position.copy(eye(side));
    m.material.opacity=.3+.6*sad*(.7+.3*Math.sin(t*5+i*2));
    const s=.65+.65*sad;m.scale.set(s,s*1.25,s);
  });
  tears.drops.forEach((m,i)=>{
    const side=i%2?1:-1;
    const cycle=2.4+(i%3)*.7;
    const k=((t+i*.83)%cycle)/cycle;
    const active=sad>.62&&k<.55;
    m.visible=active;
    if(!active)return;
    const start=eye(side);
    m.position.set(start.x,start.y-k*.6,start.z+.015*k);
    m.material.opacity=.95*(1-k/.55)*Math.min(1,(sad-.55)*2.4);
  });
}

// Titik kamera pola battle: polar [jarak,tinggi,derajat dari arah hadap]
// 0=depan wajah, 180=belakang bahu (over-shoulder ke lawan).
function resolvePoint(spec,units){
  if(Array.isArray(spec))return new T.Vector3(...spec);
  const unit=units[spec.actor];
  if(spec.chest){
    return unit.actor.joints.get("Chest")[0].getWorldPosition(new T.Vector3())
      .add(new T.Vector3(0,.22,0));
  }
  if(spec.polar){
    const [radius,height,deg]=spec.polar;
    const ang=unit.place.rotY+T.MathUtils.degToRad(deg);
    return new T.Vector3(
      unit.place.x+Math.sin(ang)*radius,
      unit.place.y+height,
      unit.place.z+Math.cos(ang)*radius);
  }
  const [fwd,up,side]=spec.off;
  return new T.Vector3(unit.place.x,unit.place.y,unit.place.z)
    .addScaledVector(facing(unit.place.rotY),fwd)
    .addScaledVector(leftOf(unit.place.rotY),side)
    .add(new T.Vector3(0,up,0));
}
function blendPoint(from,to,u,units){
  if(from?.polar&&to?.polar&&from.actor===to.actor){
    const unit=units[from.actor];
    let sweep=to.polar[2]-from.polar[2];
    sweep=((sweep+540)%360)-180;
    const radius=T.MathUtils.lerp(from.polar[0],to.polar[0],u);
    const height=T.MathUtils.lerp(from.polar[1],to.polar[1],u);
    const ang=unit.place.rotY+T.MathUtils.degToRad(from.polar[2]+sweep*u);
    return new T.Vector3(
      unit.place.x+Math.sin(ang)*radius,
      unit.place.y+height,
      unit.place.z+Math.cos(ang)*radius);
  }
  return resolvePoint(from,units).lerp(resolvePoint(to,units),u);
}
function cameraAt(cam,script,t,units){
  const shot=script.camera.findLast(s=>s[0]<=t)??script.camera[0];
  const [a,b]=shot;
  const opts=shot[6]??{};
  const raw=T.MathUtils.clamp((t-a)/(b-a),0,1);
  const u=opts.ease==="linear"?raw
    :opts.ease==="out"?1-Math.pow(1-raw,3)
    :T.MathUtils.smootherstep(t,a,b);
  const pos=blendPoint(shot[2],shot[3],u,units);
  const look=blendPoint(shot[4],shot[5],u,units);
  const fov=opts.fov?T.MathUtils.lerp(opts.fov[0],opts.fov[1],u):42;
  if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix();}
  // Goyangan handheld sangat halus, khas close-up K-Drama.
  const grip=(opts.shake??1);
  pos.x+=(.012*Math.sin(t*1.5)+.006*Math.sin(t*3.9))*grip;
  pos.y+=(.010*Math.sin(t*2.1+1)+.005*Math.sin(t*4.7))*grip;
  pos.z+=.008*Math.sin(t*1.2+2)*grip;
  cam.position.copy(pos);cam.lookAt(look);
}
function letterboxAt(t,duration){
  const masuk=T.MathUtils.smoothstep(t,0,1.8);
  const keluar=T.MathUtils.smoothstep(t,duration-6,duration-1.5);
  return 54*masuk*(1-keluar*.65);
}

// Audio prosedural: pengumuman bandara samar ber-echo (chime dua nada +
// dengung formant teredam, bukan suara manusia) di awal & saat A menjauh,
// berganti piano sedih minimalis (arpeggio Am–F–C–G pelan) sejak B menangis.
// Belum ada voice acting — dialog caption + lip-sync saja.
function buildAudio(){
  let ctx=null,master,echo,started=false,muted=false;
  let lastT=-1,announced=new Set(),pianoIdx=0;
  // Jadwal piano: [detik, frekuensi, gain] — nada jarang, banyak jeda.
  const piano=[];
  const chords=[[220,261.63,329.63],[174.61,220,261.63],[130.81,196,261.63],[196,246.94,293.66]];
  for(let bar=0;bar<11;bar++){
    const t0=30.5+bar*4.2,ch=chords[bar%4];
    piano.push([t0,ch[0]/2,.16],[t0+.9,ch[1],.11],[t0+1.9,ch[2],.10],[t0+2.9,ch[1]*1.5,.07]);
  }
  function ensure(){
    if(ctx)return;
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    master=ctx.createGain();master.gain.value=0;
    const comp=ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    // Echo terminal: delay + feedback teredam.
    const delay=ctx.createDelay(1);delay.delayTime.value=.34;
    const fb=ctx.createGain();fb.gain.value=.38;
    const damp=ctx.createBiquadFilter();damp.type="lowpass";damp.frequency.value=1400;
    delay.connect(damp).connect(fb).connect(delay);
    echo=ctx.createGain();echo.gain.value=.5;
    echo.connect(delay);delay.connect(master);
    // Dengung ruang tunggu sangat pelan.
    const len=ctx.sampleRate*3,buf=ctx.createBuffer(1,len,ctx.sampleRate);
    const data=buf.getChannelData(0);let last=0;
    for(let i=0;i<len;i++){const white=Math.random()*2-1;last=(last+.02*white)/1.02;data[i]=last*2.4;}
    const noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;
    const nf=ctx.createBiquadFilter();nf.type="lowpass";nf.frequency.value=420;
    const ng=ctx.createGain();ng.gain.value=.16;
    noise.connect(nf).connect(ng).connect(master);noise.start();
  }
  function tone(freq,at,dur,gain,type="sine",dest=master){
    const osc=ctx.createOscillator(),g=ctx.createGain();
    osc.type=type;osc.frequency.value=freq;
    g.gain.setValueAtTime(.0001,at);
    g.gain.exponentialRampToValueAtTime(gain,at+.03);
    g.gain.exponentialRampToValueAtTime(.0001,at+dur);
    osc.connect(g).connect(dest);osc.start(at);osc.stop(at+dur+.05);
  }
  function announcement(){
    if(!ctx||muted)return;
    const t0=ctx.currentTime+.05;
    // Chime bandara dua nada + dengung pengumuman samar ber-echo.
    tone(659.25,t0,1.1,.14,"sine",echo);
    tone(523.25,t0+.55,1.4,.14,"sine",echo);
    for(let i=0;i<7;i++){
      const at=t0+1.5+i*.42;
      tone(180+70*Math.sin(i*2.1),at,.34,.035,"sawtooth",echo);
      tone(720+260*Math.sin(i*1.3+1),at,.3,.016,"triangle",echo);
    }
  }
  function pianoNote(freq,gain){
    if(!ctx||muted)return;
    const t0=ctx.currentTime+.02;
    tone(freq,t0,2.6,gain,"triangle",master);
    tone(freq*2,t0,1.4,gain*.32,"sine",master);
    tone(freq,t0,2.2,gain*.5,"sine",echo);
  }
  return {
    start(){ensure();ctx.resume();started=true;},
    stop(){if(master)master.gain.linearRampToValueAtTime(0,ctx.currentTime+.25);started=false;},
    toggleMute(){muted=!muted;if(master&&muted)master.gain.value=0;return muted;},
    update(t,playing){
      if(!ctx||!started||muted)return;
      master.gain.linearRampToValueAtTime(playing?.85:0,ctx.currentTime+.2);
      if(!playing)return;
      if(t<lastT-.5){announced.clear();pianoIdx=piano.findIndex(n=>n[0]>t);if(pianoIdx<0)pianoIdx=piano.length;}
      lastT=t;
      for(const at of[.6,62.4]){
        if(t>=at&&t<at+1.2&&!announced.has(at)){announced.add(at);announcement();}
      }
      while(pianoIdx<piano.length&&piano[pianoIdx][0]<=t){
        if(t-piano[pianoIdx][0]<.6)pianoNote(piano[pianoIdx][1],piano[pianoIdx][2]);
        pianoIdx++;
      }
    }
  };
}

async function mount(){
  const script=await (await fetch("./popo-airport-farewell.json",{cache:"no-cache"})).json();
  const params=new URLSearchParams(location.search);
  const revisions={popo:"r016",ido:"r004",bambang:"r003",belang:"r003",bobol:"r003",cupi:"r003",
    ireng:"r003",pobi:"r003",pobo:"r003",poncat:"r003",pontu:"r003"};
  const variants={
    cupi_tekstur:{label:"Cupi (Tekstur)",baseId:"cupi",revision:"r003",
      profile:"/production/reviews/cupi/tekstur/profile.json",
      furMeta:"/production/reviews/cupi/tekstur/fur_meta.json",
      statusSuffix:"sumber Cupi_Tekstur.blend"}
  };
  const selects={a:$("#castA"),b:$("#castB")};
  for(const sel of Object.values(selects)){
    for(const id of Object.keys(revisions)){
      sel.add(new Option(id[0].toUpperCase()+id.slice(1),id));
      if(id==="cupi")for(const [vid,v] of Object.entries(variants))sel.add(new Option(v.label,vid));
    }
  }
  const known=id=>Object.hasOwn(revisions,id)||Object.hasOwn(variants,id);
  const wantA=params.get("character")??params.get("characterA");
  const wantB=params.get("enemy")??params.get("opponent")??params.get("characterB");
  selects.a.value=known(wantA)?wantA:"popo";
  selects.b.value=known(wantB)?wantB:"ireng";
  // Kostum mati secara bawaan (bukan army); ?costume=army menyalakannya.
  $("#uniform").value=params.get("costume")==="army"?"army":"off";

  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setSize(canvas.width,canvas.height);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.0;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(44,16/9,.04,90);
  // Golden hour: matahari rendah hangat dari jendela belakang-kiri,
  // rim keemasan, pengisi langit senja / lantai hangat.
  const sun=new T.DirectionalLight(0xffb066,2.6),rim=new T.DirectionalLight(0xffc98a,1.9);
  sun.position.set(-5,3.2,-6);rim.position.set(4,2.6,-5);
  const fill=new T.DirectionalLight(0xffe0c0,.75);fill.position.set(2,4,7);
  scene.add(sun,rim,fill,new T.HemisphereLight(0xf7cfa0,0x8a6a52,.72));
  const animate=airportStage(scene);
  const suitcase=buildSuitcase();scene.add(suitcase);
  const audio=buildAudio();
  const shade=ctx.createLinearGradient(0,528,0,720);
  shade.addColorStop(0,"rgba(40,20,26,0)");shade.addColorStop(1,"rgba(46,20,28,.72)");
  const vignette=ctx.createRadialGradient(640,330,300,640,360,830);
  vignette.addColorStop(0,"rgba(50,26,14,0)");
  vignette.addColorStop(.72,"rgba(50,26,14,.12)");
  vignette.addColorStop(1,"rgba(40,18,10,.5)");
  const chapters=script.cuts.map(cut=>{
    const b=document.createElement("button");
    b.textContent=cut.label;b.onclick=()=>{pause();show(cut.start+.01);resume()};
    $("nav").append(b);return b;
  });

  let units=null;
  function show(t){
    if(!units)return;
    t=clamp(t,0,script.duration);
    const cut=script.cuts.findLast(c=>c.start<=t)??script.cuts[0];
    for(const key of ["a","b"]){
      const unit=units[key];
      unit.place=posAt(unit.script.pos,t,unit.linear);
      unit.mount.position.set(unit.place.x,unit.place.y,unit.place.z);
      unit.mount.rotation.y=unit.place.rotY;
      const state=applyMoves(evaluateAirport(unit.script,t,unit.rest),t,unit.rest,unit.moves,unit.script);
      unit.state=state;
      for(const k of Object.keys(state.frame.controls))if(!unit.profile.controls[k])delete state.frame.controls[k];
      unit.actor.sample(state.frame);
      unit.dress($("#uniform").value,t);
      for(const side of ["L","R"]){
        const [brow]=unit.actor.joints.get("Brow."+side);
        brow.position.y-=state.browDrop;
        brow.position.z+=1.24*state.browDrop;
      }
      unit.mount.updateMatrixWorld(true);
      placeTears(unit.tears,t,unit.actor,state.sad);
    }
    placeSuitcase(suitcase,script,t,units.a);
    animate(t);
    cameraAt(cam,script,t,units);
    audio.update(t,playing);
    renderer.render(scene,cam);
    ctx.drawImage(renderer.domElement,0,0);
    // Warm melancholic grading + bokeh latar (lingkaran cahaya lembut di
    // tepi frame, menguat saat close-up) + vignette + letterbox.
    ctx.fillStyle="rgba(255,150,70,.07)";ctx.fillRect(0,0,1280,720);
    ctx.save();ctx.globalCompositeOperation="lighter";
    const bokehSeed=[[90,120,64],[180,560,44],[1180,110,72],[1100,590,50],[60,330,36],[1225,360,40]];
    bokehSeed.forEach(([x,y,r],i)=>{
      const rr=r*(1+.08*Math.sin(t*.6+i*1.7));
      const g=ctx.createRadialGradient(x,y,0,x,y,rr);
      g.addColorStop(0,"rgba(255,205,140,.20)");g.addColorStop(1,"rgba(255,180,110,0)");
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,rr,0,Math.PI*2);ctx.fill();
    });
    ctx.restore();
    const bar=letterboxAt(t,script.duration);
    ctx.fillStyle=vignette;ctx.fillRect(0,0,1280,720);
    if(bar>.5){
      ctx.fillStyle="#140d0a";
      ctx.fillRect(0,0,1280,bar);ctx.fillRect(0,720-bar,1280,bar);
    }
    const line=script.transcript.find(l=>l.start<=t&&t<l.end);
    if(line){
      const name=units[line.speaker].label;
      ctx.fillStyle=shade;ctx.fillRect(0,528-bar,1280,192);
      ctx.save();ctx.textAlign="center";ctx.fillStyle="#fff8ea";
      ctx.font="bold 39px Segoe UI, sans-serif";ctx.lineJoin="round";
      ctx.strokeStyle="#3d1f26";ctx.lineWidth=7;
      const text=name+": "+line.text;
      const captionY=720-bar-20;
      ctx.strokeText(text,640,captionY,1170);ctx.fillText(text,640,captionY,1170);ctx.restore();
    }
    slider.value=t;
    $("output").textContent=clock(t)+" / "+clock(script.duration);
    chapters.forEach((b,i)=>b.setAttribute("aria-pressed",String(cut===script.cuts[i])));
    canvas.setAttribute("aria-label",cut.label+" · "+(line?.text??""));
    canvas.dataset.ready="1";window.__airportReady=true;
  }

  let playing=false,raf,origin;
  function pause(){playing=false;cancelAnimationFrame(raf);play.textContent="Putar";audio.stop()}
  function tick(now){
    const t=clamp((now-origin)/1000,0,script.duration);
    show(t);if(t>=script.duration)pause();else raf=requestAnimationFrame(tick);
  }
  function resume(){
    playing=true;play.textContent="Jeda";audio.start();
    origin=performance.now()-(+slider.value>=script.duration?0:+slider.value*1000);
    raf=requestAnimationFrame(tick);
  }
  function saveChoice(){
    const url=new URL(location.href);
    url.searchParams.set("character",selects.a.value);
    url.searchParams.set("enemy",selects.b.value);
    url.searchParams.set("costume",$("#uniform").value);
    history.replaceState(null,"",url);
  }
  $("#uniform").onchange=()=>{show(+slider.value);if(units)saveChoice()};

  async function loadUnit(key){
    const id=selects[key].value,variant=variants[id],baseId=variant?.baseId??id;
    const revision=variant?.revision??revisions[id];
    const label=selects[key].selectedOptions[0].text.replace(" (Tekstur)","");
    const actorScript={...script.actors.find(a=>a.id===key),duration:script.duration,fps:script.fps};
    const base="/production/candidates/"+baseId+"/"+revision+"/";
    const profileUrl=variant?.profile??(base+"profile.json");
    const [profile,index,furMeta]=await Promise.all([
      fetch(profileUrl,{cache:variant?"no-store":"default"}).then(r=>{if(!r.ok)throw Error("Profil tidak ditemukan · "+profileUrl);return r.json()}),
      fetch(base+"clips.json").then(r=>{if(!r.ok)throw Error("Klip tidak ditemukan");return r.json()}),
      variant?.furMeta?fetch(variant.furMeta,{cache:"no-store"}).then(r=>r.ok?r.json():null):Promise.resolve(null),
    ]);
    const clipIndex=selectMoves({...actorScript,characterId:baseId,revision},index);
    if(id==="pontu"&&params.get("coat")!=="original"){
      const sample=await fetch("/production/reviews/pontu/r003/coat/pontu.json",{cache:"no-store"});
      if(sample.ok)Object.assign(profile.asset,await sample.json());
    }
    const pack=await loadActor(new GLTFLoader(),profile,{clipIndex,includeUnreviewed:true});
    const actor=pack.create();
    if(id==="cupi_tekstur"&&params.get("armNormals")!=="original")actor.scene.traverse(o=>{if(o.isSkinnedMesh&&o.name.includes("SM_Tubuh")){o.geometry=o.geometry.clone();for(const [name,i] of Object.entries(o.morphTargetDictionary||{})){if(name.startsWith("SpriteVolume.")||name.startsWith("SpriteAxilla.")){const a=o.geometry.morphAttributes.normal?.[i];if(a){a.array.fill(0);a.needsUpdate=true;}}}}});
    const disposeFur=furMeta?applyCupiTeksturFur(actor,furMeta):()=>{};
    const scale=actor.joints.get("Hips")[0].getWorldScale(new T.Vector3()).y;
    const mount=new T.Group();
    mount.scale.setScalar(1/scale);
    mount.add(actor.scene);
    mount.updateMatrixWorld(true);
    const rest=measure(actor.joints);
    const moves=bindMoves(actorScript,pack.clips,profile,rest);
    const linear=actorScript.motion.filter(m=>m.locomotion)
      .map(m=>[m.keys[0][0],m.keys.at(-1)[0]]);
    return {id,label,script:actorScript,mount,actor,rest,profile,moves,linear,
      dress:outfit(actor),disposeFur,tears:buildTears(scene),
      place:posAt(actorScript.pos,0),clipCount:clipIndex.clips.length};
  }
  function disposeUnit(unit){
    scene.remove(unit.mount);
    for(const m of[...unit.tears.drops,...unit.tears.glisten])scene.remove(m);
    unit.dress(false);unit.dress.dispose();unit.disposeFur?.();
    unit.actor.scene.traverse(o=>{
      o.geometry?.dispose();o.skeleton?.dispose();
      if(o.material)for(const m of [o.material].flat()){
        for(const tex of Object.values(m))if(tex?.isTexture)tex.dispose();
        m.dispose();
      }
    });
  }
  async function swap(){
    const run=(playing||!units)&&!params.has("t");
    pause();
    for(const sel of Object.values(selects))sel.disabled=true;
    play.disabled=true;
    $("#result").textContent="Memuat dua pemeran perpisahan…";
    const previous=units;
    try{
      const [a,b]=await Promise.all([loadUnit("a"),loadUnit("b")]);
      units={a,b};
      if(previous){disposeUnit(previous.a);disposeUnit(previous.b);}
      scene.add(a.mount,b.mount);
      show(+slider.value);
      saveChoice();
      $("#result").textContent="Audio pengumuman + piano prosedural · "+a.label+" pergi, "+
        b.label+" mengantar · "+a.clipCount+"+"+b.clipCount+" klip gerak";
    }catch(e){
      units=previous;
      if(previous){selects.a.value=previous.a.id;selects.b.value=previous.b.id;show(+slider.value);}
      $("#result").textContent="Gagal memuat · "+e.message;
      console.error(e);
    }finally{
      for(const sel of Object.values(selects))sel.disabled=false;
      play.disabled=!units;
      if(run&&units)resume();
    }
  }
  selects.a.onchange=swap;selects.b.onchange=swap;
  slider.max=script.duration;
  if(params.has("t"))slider.value=clamp(+params.get("t")||0,0,script.duration);
  slider.oninput=()=>{pause();show(+slider.value)};
  play.onclick=()=>playing?pause():resume();
  $("#reset").onclick=()=>{pause();show(0)};
  const muteBtn=document.createElement("button");muteBtn.textContent="Suara: nyala";
  muteBtn.onclick=()=>{muteBtn.textContent=audio.toggleMute()?"Suara: mati":"Suara: nyala"};
  $("#reset").after(muteBtn);
  await swap();
}
mount().catch(e=>{$("#result").textContent="Gagal memuat perpisahan bandara · "+e.message;console.error(e)});
