import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {loadActor} from "../../engine/production/actor.js";
import {measure,evaluateBattle} from "./army-battle-pose.js";
import {selectMoves,bindMoves,applyMoves} from "./army-motion.js";
import {outfit} from "./army-costume.js";
import {battleStage} from "./army-battle-stage.js";
import {applyCupiTeksturFur} from "./cupi-tekstur-fur.js";

const $=s=>document.querySelector(s);
const canvas=$("canvas"),ctx=canvas.getContext("2d");
const slider=$("#time"),play=$("#play");
const clock=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
const clamp=T.MathUtils.clamp;

// Posisi + arah hadap aktor dari trek JSON [detik,x,z,rotYderajat,y?];
// y opsional = ketinggian lompat (0 bila tidak ditulis).
function posAt(keys,t,linear=[]){
  const i=keys.findIndex(k=>k[0]>t);
  const b=i<0?keys.length-1:Math.max(1,i);
  const [a,c]=[keys[b-1],keys[b]];
  // Segmen lokomosi bergerak kecepatan tetap mengikuti stride klip;
  // smootherstep membuat badan berhenti-melesat-berhenti di tiap kunci
  // posisi sehingga kaki terlihat meluncur. Gerak lain (guling/lompat)
  // tetap smootherstep.
  const u=linear.some(([from,to])=>t>=from&&t<=to)
    ? T.MathUtils.clamp((t-a[0])/(c[0]-a[0]),0,1)
    : T.MathUtils.smootherstep(t,a[0],c[0]);
  return {x:T.MathUtils.lerp(a[1],c[1],u),z:T.MathUtils.lerp(a[2],c[2],u),
    y:T.MathUtils.lerp(a[4]??0,c[4]??0,u),
    rotY:T.MathUtils.degToRad(T.MathUtils.lerp(a[3],c[3],u))};
}
function facing(rotY){return new T.Vector3(Math.sin(rotY),0,Math.cos(rotY));}
function leftOf(rotY){return new T.Vector3(Math.cos(rotY),0,-Math.sin(rotY));}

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
  box(0,-.02,-.24,.075,.17,.34,wood,-.18);
  box(0,.02,.08,.085,.13,.42,body);
  box(0,.10,.02,.05,.07,.20,dark);
  cyl(0,.045,.52,.032,.52,dark);
  cyl(0,.045,.80,.042,.09,orange);
  box(0,-.15,.16,.06,.24,.10,dark,.35);
  box(0,-.13,-.05,.06,.18,.08,wood,.3);
  box(0,-.09,.42,.055,.13,.07,dark,.15);
  box(0,.115,.62,.03,.06,.04,dark);
  g.scale.setScalar(1.32);g.visible=false;
  return g;
}
function rifleTransform(mode,unit){
  const {actor,place}=unit;
  const hand=side=>actor.joints.get("Hand."+side)[0].getWorldPosition(new T.Vector3());
  const R=hand("R"),L=hand("L");
  const f=facing(place.rotY),left=leftOf(place.rotY);
  let origin,dir;
  if(mode==="low"){origin=R.clone();dir=f.clone().multiplyScalar(.95).add(new T.Vector3(0,-.28,0)).addScaledVector(left,-.12).normalize();}
  else if(mode==="sling"){
    const chest=actor.joints.get("Chest")[0].getWorldPosition(new T.Vector3());
    origin=chest.addScaledVector(left,.58).add(new T.Vector3(0,-.55,0)).addScaledVector(f,-.12);
    dir=new T.Vector3(0,1,0).addScaledVector(f,-.28).addScaledVector(left,.18).normalize();
  }else{
    dir=L.clone().sub(R);
    if(dir.lengthSq()<.01)dir.copy(f);
    dir.normalize();
    origin=R.clone().addScaledVector(dir,-.02);
  }
  const z=dir,x=new T.Vector3(0,1,0).cross(z);
  if(x.lengthSq()<.001)x.set(1,0,0);else x.normalize();
  const y=z.clone().cross(x);
  const quat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
  return {origin,quat};
}
function placeRifle(unit,t){
  const sched=unit.script.rifle;
  const seg=sched.findLast(r=>r[0]<=t),idx=sched.indexOf(seg);
  const cur=rifleTransform(seg[1],unit);
  let {origin,quat}=cur;
  if(idx>0&&t-seg[0]<.7){
    const prev=rifleTransform(sched[idx-1][1],unit);
    const k=T.MathUtils.smoothstep(t,seg[0],seg[0]+.7);
    origin=prev.origin.lerp(cur.origin,k);
    quat=prev.quat.slerp(cur.quat,k);
  }
  unit.rifle.position.copy(origin);unit.rifle.quaternion.copy(quat);unit.rifle.visible=true;
}

// Titik kamera: [x,y,z] mutlak | {actor,off:[maju,atas,samping]} |
// {actor,chest} | {actor,polar:[jarak,tinggi,derajat]}. Polar diukur dari
// arah hadap aktor: 0 = kamera di depan aktor (melihat wajahnya), 180 =
// di belakang bahunya (over-shoulder ke arah lawan), +-90 = menyamping.
// Shot boleh membawa opsi ke-7 {fov:[awal,akhir],roll:[awal,akhir] derajat,
// ease:"linear"|"in"|"out"|"whip",shake:pengali goyangan}.
function resolvePoint(spec,units){
  if(Array.isArray(spec))return new T.Vector3(...spec);
  const unit=units[spec.actor];
  if(spec.chest){
    return unit.actor.joints.get("Chest")[0].getWorldPosition(new T.Vector3())
      .add(new T.Vector3(0,.18,0));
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
// Interpolasi dua titik kamera. Bila keduanya polar pada aktor yang sama,
// sudut/jarak/tinggi diinterpolasi sendiri supaya kamera benar-benar
// mengorbit melengkung mengelilingi aktor, bukan memotong lurus (chord)
// yang membuat jarak menyusut di tengah dan terasa datar.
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
  // Ease per shot: whip = lambat-cepat-lambat ekstrem (pan menyapu antar
  // petempur), in = makin cepat (bullet-cam/dolly menyerbu), out = cepat
  // lalu mengerem (zoom punch berhenti di reaksi), linear = tracking stabil.
  const u=opts.ease==="linear"?raw
    :opts.ease==="in"?raw*raw*(2-raw)
    :opts.ease==="out"?1-Math.pow(1-raw,3)
    :opts.ease==="whip"?raw<.5?4*raw*raw*raw:1-Math.pow(-2*raw+2,3)/2
    :T.MathUtils.smootherstep(t,a,b);
  const pos=blendPoint(shot[2],shot[3],u,units);
  const look=blendPoint(shot[4],shot[5],u,units);
  // FOV lebar (48-58) untuk aksi supaya kedalaman/parallax terasa dan
  // foreground lewat; sempit (38-44) untuk over-shoulder/close-up tegang.
  // FOV lama tetap 36 tele yang memampatkan ruang jadi terasa 2D.
  const fov=opts.fov?T.MathUtils.lerp(opts.fov[0],opts.fov[1],u):48;
  if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix();}
  // Goyangan tangan handheld: selalu ada sedikit, menguat saat baku tembak
  // (pengali per shot), plus hentakan impuls tiap tembakan meluruh cepat.
  let shake=0;
  for(const [at] of script.shots){
    const dt=t-at;
    if(dt>=0&&dt<.4)shake+=Math.exp(-dt*9)*Math.sin(dt*72);
  }
  const grip=(opts.shake??1);
  pos.x+=(.02*Math.sin(t*1.7)+.012*Math.sin(t*4.3))*grip+.05*shake*grip;
  pos.y+=(.016*Math.sin(t*2.3+1)+.009*Math.sin(t*5.1))*grip+.036*shake*grip;
  pos.z+=.014*Math.sin(t*1.3+2)*grip;
  look.x+=.024*shake*grip;look.y+=.016*shake*grip;
  cam.position.copy(pos);cam.lookAt(look);
  // Roll/dutch angle per shot + sisa hentakan tembakan.
  const roll=opts.roll?T.MathUtils.lerp(opts.roll[0],opts.roll[1],u):0;
  cam.rotateZ(T.MathUtils.degToRad(roll)+.012*shake*grip);
}
// Letterbox sinematik: bar masuk di pembuka, membuka lagi di penutup hangat.
function letterboxAt(t,duration){
  const masuk=T.MathUtils.smoothstep(t,0,1.6);
  const keluar=T.MathUtils.smoothstep(t,duration-5.5,duration-1.2);
  return 54*masuk*(1-keluar);
}

async function mount(){
  const script=await (await fetch("./popo-army-battle.json",{cache:"no-cache"})).json();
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
  const wantA=params.get("character"),wantB=params.get("enemy")??params.get("opponent");
  selects.a.value=known(wantA)?wantA:"cupi_tekstur";
  selects.b.value=known(wantB)?wantB:"ireng";
  $("#uniform").value=params.get("costume")==="off"?"off":"army";

  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setSize(canvas.width,canvas.height);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,16/9,.04,120);
  // Matahari sore miring hangat dari kiri-atas (searah berkas cahaya stage),
  // rim keemasan dari belakang kanan, langit/tanah hutan sebagai pengisi.
  const sun=new T.DirectionalLight(0xffc98a,2.5),rim=new T.DirectionalLight(0xffb066,2.1);
  sun.position.set(-8,3.4,3.5);rim.position.set(5,3.2,-6);
  scene.add(sun,rim,new T.HemisphereLight(0xd8e8c8,0x7a5c38,1.05));
  // Kilatan cahaya sesaat di moncong tiap tembakan.
  const muzzleLight=new T.PointLight(0xffc266,0,7,2);
  scene.add(muzzleLight);
  const animate=battleStage(scene);
  const impacts=script.shots.map(([t,,x,y,z])=>[t,x,y,z]);
  const shade=ctx.createLinearGradient(0,528,0,720);
  shade.addColorStop(0,"rgba(24,19,30,0)");shade.addColorStop(1,"rgba(35,15,23,.69)");
  const vignette=ctx.createRadialGradient(640,340,300,640,360,820);
  vignette.addColorStop(0,"rgba(20,14,8,0)");
  vignette.addColorStop(.72,"rgba(20,14,8,.12)");
  vignette.addColorStop(1,"rgba(16,10,6,.52)");
  const chapters=script.cuts.map(cut=>{
    const b=document.createElement("button");
    b.textContent=cut.label;b.onclick=()=>{pause();show(cut.start+.01);resume()};
    $("nav").append(b);return b;
  });

  let units=null; // {a:unit,b:unit}
  function show(t){
    if(!units)return;
    t=clamp(t,0,script.duration);
    const cut=script.cuts.findLast(c=>c.start<=t)??script.cuts[0];
    const world=[];
    for(const key of ["a","b"]){
      const unit=units[key];
      unit.place=posAt(unit.script.pos,t,unit.linear);
      unit.mount.position.set(unit.place.x,unit.place.y,unit.place.z);
      unit.mount.rotation.y=unit.place.rotY;
      const state=applyMoves(evaluateBattle(unit.script,t,unit.rest),t,unit.rest,unit.moves,unit.script);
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
      placeRifle(unit,t);
      const rot=new T.Matrix4().makeRotationY(unit.place.rotY);
      const toWorld=p=>p.clone().applyMatrix4(rot).add(new T.Vector3(unit.place.x,unit.place.y,unit.place.z));
      world.push({feetL:toWorld(state.feet.L),feetR:toWorld(state.feet.R),
        body:toWorld(new T.Vector3(...state.frame.hipsOffset))});
    }
    animate(t,world,impacts);
    cameraAt(cam,script,t,units);
    // Kilatan moncong menyinari frame ini juga (bukan frame berikutnya).
    muzzleLight.intensity=0;
    for(const [at,shooter] of script.shots){
      if(t>=at&&t<=at+.15){
        muzzleLight.position.copy(units[shooter].rifle.localToWorld(new T.Vector3(0,.05,.95)));
        muzzleLight.intensity=14*(1-(t-at)/.15);
      }
    }
    renderer.render(scene,cam);
    ctx.drawImage(renderer.domElement,0,0);
    // Kilatan moncong + garis peluru + percikan debu di titik kena.
    for(const [at,shooter,ix,iy,iz] of script.shots){
      if(t<at||t>at+.15)continue;
      const k=1-(t-at)/.15;
      const muzzle=units[shooter].rifle.localToWorld(new T.Vector3(0,.045,.86)).project(cam);
      const hit=new T.Vector3(ix,iy,iz).project(cam);
      const mx=640*(1+muzzle.x),my=360*(1-muzzle.y);
      const hx=640*(1+hit.x),hy=360*(1-hit.y);
      const glow=ctx.createRadialGradient(mx,my,0,mx,my,190);
      glow.addColorStop(0,"rgba(255,205,110,"+(.5*k)+")");
      glow.addColorStop(1,"rgba(255,180,80,0)");
      ctx.fillStyle=glow;ctx.fillRect(mx-190,my-190,380,380);
      ctx.save();ctx.globalAlpha=k;
      ctx.strokeStyle="#fff3c4";ctx.lineWidth=3;ctx.beginPath();
      ctx.moveTo(mx,my);ctx.lineTo(mx+(hx-mx)*Math.min(1,(t-at)/.05),my+(hy-my)*Math.min(1,(t-at)/.05));ctx.stroke();
      ctx.fillStyle="#ffd76a";ctx.beginPath();
      for(let j=0;j<8;j++){const ang=j*Math.PI/4,r=j%2?15:42;
        ctx.lineTo(mx+r*Math.cos(ang),my+r*Math.sin(ang));}
      ctx.closePath();ctx.fill();
      ctx.fillStyle="#e8d5a8";ctx.beginPath();
      for(let j=0;j<6;j++){const ang=j*Math.PI/3+.4,r=j%2?8:22;
        ctx.lineTo(hx+r*Math.cos(ang),hy+r*Math.sin(ang));}
      ctx.closePath();ctx.fill();ctx.restore();
    }
    // Grade hangat sore + vignette halus + letterbox sinematik.
    ctx.fillStyle="rgba(255,158,64,.055)";ctx.fillRect(0,0,1280,720);
    const bar=letterboxAt(t,script.duration);
    ctx.save();
    ctx.globalAlpha=.55+.45*(bar/54);
    ctx.fillStyle=vignette;ctx.fillRect(0,0,1280,720);
    ctx.restore();
    if(bar>.5){
      ctx.fillStyle="#0d0a07";
      ctx.fillRect(0,0,1280,bar);ctx.fillRect(0,720-bar,1280,bar);
    }
    const line=script.transcript.find(l=>l.start<=t&&t<l.end);
    if(line){
      const name=units[line.speaker].label;
      ctx.fillStyle=shade;ctx.fillRect(0,528-bar,1280,192);
      ctx.save();ctx.textAlign="center";ctx.fillStyle="#fffce9";
      ctx.font="bold 40px Segoe UI, sans-serif";ctx.lineJoin="round";
      ctx.strokeStyle="#371d21";ctx.lineWidth=7;
      const text=name+": "+line.text;
      const captionY=720-bar-20;
      ctx.strokeText(text,640,captionY,1170);ctx.fillText(text,640,captionY,1170);ctx.restore();
    }
    slider.value=t;
    $("output").textContent=clock(t)+" / "+clock(script.duration);
    chapters.forEach((b,i)=>b.setAttribute("aria-pressed",String(cut===script.cuts[i])));
    canvas.setAttribute("aria-label",cut.label+" · "+(line?.text??""));
    canvas.dataset.ready="1";window.__battleReady=true;
  }

  let playing=false,raf,origin;
  function pause(){playing=false;cancelAnimationFrame(raf);play.textContent="Putar"}
  function tick(now){
    const t=clamp((now-origin)/1000,0,script.duration);
    show(t);if(t>=script.duration)pause();else raf=requestAnimationFrame(tick);
  }
  function resume(){
    playing=true;play.textContent="Jeda";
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
    // Normalisasi skala cast sebelum IK diukur dalam meter (pola popo-army).
    const scale=actor.joints.get("Hips")[0].getWorldScale(new T.Vector3()).y;
    const mount=new T.Group();
    mount.scale.setScalar(1/scale);
    mount.add(actor.scene);
    mount.updateMatrixWorld(true);
    const rest=measure(actor.joints);
    const moves=bindMoves(actorScript,pack.clips,profile,rest);
    const rifle=buildRifle();scene.add(rifle);
    const linear=actorScript.motion.filter(m=>m.locomotion||m.roll)
      .map(m=>[m.keys[0][0],m.keys.at(-1)[0]]);
    return {id,label,script:actorScript,mount,actor,rest,profile,moves,linear,
      dress:outfit(actor),disposeFur,rifle,place:posAt(actorScript.pos,0),
      clipCount:clipIndex.clips.length};
  }
  function disposeUnit(unit){
    scene.remove(unit.mount);scene.remove(unit.rifle);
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
    $("#result").textContent="Memuat dua petempur…";
    const previous=units;
    try{
      const [a,b]=await Promise.all([loadUnit("a"),loadUnit("b")]);
      units={a,b};
      if(previous){disposeUnit(previous.a);disposeUnit(previous.b);}
      scene.add(a.mount,b.mount);
      show(+slider.value);
      saveChoice();
      $("#result").textContent="Tanpa suara · "+a.label+" (kiri) vs "+b.label+" (kanan) · "+
        a.clipCount+"+"+b.clipCount+" klip gerak";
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
  window.addEventListener("forest-ready",()=>{if(units)show(+slider.value)});
  await swap();
}
mount().catch(e=>{$("#result").textContent="Gagal memuat pertempuran · "+e.message;console.error(e)});
