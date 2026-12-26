import {rally,directAction} from "./perang-kue-action.js";
import {film,pose} from "./perang-kue-clock.mjs";
import * as T from "three";
import {mountHaloMovie} from "./halo-movie-player.js";
import {trackEyes} from "./gendong-gaze.js";
import {performCat} from "./perang-kue-pose.js";

const v=(...a)=>new T.Vector3(...a);
const S=T.MathUtils.smootherstep;
const tau=2*Math.PI;
const cream=0xffefca, sponge=0xe69d51, jam=0xcd4559;
const sphere=new T.SphereGeometry(1,18,12);
const materials=new Map();
function mesh(parent,geo,color,x=0,y=0,z=0) {
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:color===jam?.26:.84}));
  const o=new T.Mesh(geo,materials.get(color));
  o.position.set(x,y,z);
  o.castShadow=o.receiveShadow=true;
  parent.add(o);
  return o;
}
function drop(g,color,x,y,z,r,h=r,d=r){
  const o=mesh(g,sphere,color,x,y,z);
  o.scale.set(r,h,d);
  return o;
}
function cherry(g,x,y,z) {
  const fruit=new T.Group();
  fruit.position.set(x,y,z);g.add(fruit);
  drop(fruit,jam,0,0,0,.064,.059,.064);
  drop(fruit,0xffa6a2,-.021,.026,.05,.012,.01,.008);
  const curve=new T.QuadraticBezierCurve3(v(0,.048,0),v(-.01,.135,0),v(.068,.155,.008));
  mesh(fruit,new T.TubeGeometry(curve,8,.005,6),0x683726);
  drop(fruit,0x79934c,.046,.119,0,.042,.014,.023).rotation.z=-.32;
  return fruit;
}
function cakePart(start,length){
  const g=new T.Group();
  for(const [y,r,h,color] of [[.06,.45,.12,sponge],[.13,.45,.029,jam],[.165,.455,.05,cream],[.235,.45,.096,sponge],[.31,.464,.068,cream]]){
    const geo=new T.CylinderGeometry(r,r,h,54,1,false,start,length);
    // Fill the cut faces of each layer.
    for(const angle of [start,start+length]){
      const face=mesh(g,new T.BoxGeometry(.004,h,r),color,Math.sin(angle)*r/2,y,Math.cos(angle)*r/2);
      face.rotation.y=angle;
    }
    mesh(g,geo,color,0,y,0);
  }
  for(let n=0;n<24;n++){
    const a=-Math.PI/2+(n+.5)*tau/24;
    if(a<start || a>=start+length)continue;
    const x=Math.sin(a),z=Math.cos(a);
    drop(g,cream,x*.438,.282,z*.438,.039,.052+.032*Math.cos(n*2),.042);
    drop(g,cream,x*.444,.031,z*.444,.063,.044,.061);
    if(n%2===0)for(let k=0;k<3;k++)drop(g,0xfff6e1,x*.36+k*.009,.364+k*.035,z*.36,.083-.021*k,.044,.078-.02*k);
    if(n%8===1)cherry(g,x*.24,.408,z*.24);
  }
  return g;
}
function cupcake(color) {
  const g=new T.Group();
  mesh(g,new T.CylinderGeometry(.135,.097,.158,20),color,0,.079);
  for(let j=0;j<16;j++){
    const a=tau*j/16;
    drop(g,color,.113*Math.sin(a),.085,.113*Math.cos(a),.018,.084,.018).rotation.set(.21*Math.cos(a),0,-.21*Math.sin(a));
  }
  for(let k=0;k<3;k++)drop(g,cream,.014*k,.17+k*.056,0,.15-k*.033,.067,.15-k*.033);
  cherry(g,.036,.366,0);
  return g;
}
function arc(o,a,b,u,h){
  o.position.copy(a).lerp(b,u);
  o.position.y+=4*u*(1-u)*h;
  o.rotation.set(4*u,2*u,-6*u);
}
function mess(obj,role){
  const {head,sockets,restRotation}=obj.eyes;
  const site=new T.Group();
  site.position.copy(sockets[0].local).lerp(sockets[1].local,.5);
  site.quaternion.copy(restRotation).invert();
  head.add(site);
  const top=cherry(site,0,role==='cupi'?.594:.576,-.227);
  top.scale.setScalar(1.78);
  drop(top,cream,0,-.062,0,.107,.052,.095);
  const patch=new T.Group();
  patch.position.z=.121;
  site.add(patch);
  for(const side of [-1,1]){
    for(const [x,y,z,r] of [[.425,-.09,-.085,.125],[.358,-.2,-.064,.108],[.285,-.26,-.029,.078],[.318,.257,-.14,.104],[.106,.312,-.03,.119]]){
      drop(patch,cream,x*side,y,z,r,r*.81,r*.75);
    }
    drop(patch,cream,.37*side,-.18,-.052,.041,side===1?.174:.139,.054);
  }
  const smear=drop(site,cream,-.26,.085,.196,.15,.119,.072);
  obj.wipeTarget=smear;
  const chest=new T.Group();
  obj.actor.joints.get("Chest")[0].add(chest);
  chest.quaternion.copy(obj.rest.Chest.q).invert();
  for(let k=0;k<7;k++)drop(chest,cream,.27*Math.sin(k*2),-.39-.22*Math.cos(k*3),.514,.071,.085,.058);
  return t=>{
    const hit=role==="cupi"?14.45:role==="bobol"?29.99:30.19;
    top.visible=patch.visible=t>=hit;
    chest.visible=t>=30.1;
    smear.visible=role==="cupi" && t>=14.45 && t<20.84;
    smear.scale.set(.147,.119,.072).multiplyScalar(1-S(t,20.38,20.84));
    smear.position.x=-.26+.18*S(t,20.38,20.84);
    smear.position.y=.085-.23*S(t,20.38,20.84);
    const u=S(t,hit,hit+.6);
    top.position.y=(role==="cupi"?.594:.576)+.16*(1-u)**2;
    top.rotation.z=.32*Math.sin(9*u)*(1-u);
    patch.scale.setScalar(1+.08*Math.sin(u*Math.PI));
  };
}
function directKitchen({scene,castActors:cast,script,updateStage}) {
  const set=scene.getObjectByName("KitchenIsland");
  const stage=new T.Group();
  scene.add(stage);
  const table=new T.Group();
  stage.add(table);
  table.position.set(-.33,1.28,.21);
  mesh(table,new T.CylinderGeometry(.58,.52,.045,64),0x78a9b2,0,.031);
  mesh(table,new T.CylinderGeometry(.56,.53,.035,64),0xfff7e9,0,.057);
  const whole=cakePart(-Math.PI/6,tau*5/6),slice=cakePart(-Math.PI/2,Math.PI/3);
  table.add(whole);whole.position.y=.077;
  stage.add(slice);
  const wedges=[cupcake(0xea8293),cupcake(0x679cac)];
  stage.add(...wedges);
  const stains=Object.entries(cast).map(([id,obj])=>{
    obj.lashes=[];
    obj.actor.scene.traverse(mesh=>{
      const idx=mesh.morphTargetDictionary?.Kedip;
      if(idx!==undefined && /Lashes/i.test(mesh.name))
        obj.lashes.push({mesh,idx,side: /-1$/.test(mesh.name)?"R":"L"});
    });
    return mess(obj,id);
  });
  const palm=(id,side)=>cast[id].actor.joints.get("FingerMiddle1."+side)[0].getWorldPosition(v());
  const face=id=>{
    const {head,sockets}=cast[id].eyes;
    return head.localToWorld(sockets[0].local.clone().lerp(sockets[1].local,.5));
  };
  const sliceGrip=()=>palm("bobol","L").add(v(.13,.012,-.07));
  const cupGrip=s=>palm("cupi",s).add(v(s==="L"?.039:-.039,.013,0));
  // Measure actual release positions once, independent of scrub order.
  const acting=script.dubbed?{...script,transcript:script.transcript.map(l=>({...l,start:pose(l.start),end:pose(l.end)}))}:script;
  const poses=t=>{for(const [id,obj] of Object.entries(cast))performCat(obj,id,acting,t,script.dubbed?film(t):t,script.dubbed?film:undefined)};
  poses(13.46);
  const origin=sliceGrip();
  poses(script.dubbed?pose(28.5):13.8);
  const deflect=palm("ireng","R");
  poses(14.45);
  const hit=face("cupi").add(v(0,0,.23));
  const launches=[23.5,24.17].map((t,k)=>{poses(t);return cupGrip(k?"R":"L")});
  const floor=new T.Group();
  stage.add(floor);
  const rubble=[];
  for(let n=0;n<62;n++){
    const x=3.25*Math.sin(5.37*n),z=.53+1.34*Math.cos(4.69*n);
    const piece=drop(floor,n%3?cream:sponge,x,.027,z,.056+n%4*.039,.023,.062+n%3*.07);
    rubble.push(piece);
    if(n%9===0)cherry(floor,x,.074,z);
  }
  const shadowMap=new T.DataTexture(new Uint8Array(64*64*4),64,64);
  for(let i=0;i<64*64;i++){
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    shadowMap.image.data.set([255,255,255,Math.round(255*(1-S(r,.12,1)))],4*i);
  }
  shadowMap.needsUpdate=true;
  const shadows=Object.values(cast).map(()=>{
    const plane=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x66331f,map:shadowMap,transparent:true,opacity:.42,depthWrite:false}));
    plane.rotation.x=-Math.PI/2;floor.add(plane);return plane;
  });
  const volley=rally.map(([at,role,side,victim,duration,h],n)=>{
    const o=n%3===0?cupcake(0xf39373):n%3===1?cakePart(-Math.PI/2,Math.PI/3):cherry(new T.Group(),0,0,0);
    o.scale.setScalar(n%3===2?1.65:.78);stage.add(o);
    poses(at);
    const a=palm(role,side);
    poses(at+duration);
    const b=face(victim).add(v(0,-.06,.22));
    if(![0,3,6,7].includes(n))b.add(v(victim==="bobol"?-.84:.8,.43,.39));
    return {o,at,a,b,h,duration,role,side,size:o.scale.x};
  });
  const sprays=[14.45,24.05,24.67,27.78,28.92,30.03,30.18].map((at,n)=>{
    const p=n===0?hit:n<3?v(n===1?1.36:-1.36,1.93,-.29):volley[[0,3,6,7][n-3]].b;
    const beads=Array.from({length:24},(_,j)=>drop(stage,j%5?cream:sponge,0,0,0,.026+j%4*.011,.041,.034));
    return {at,p,beads};
  });
  return (camTime,t,panel,ext)=>{
    if(script.dubbed)t=pose(t);
    updateStage(camTime,panel);
    stage.visible=!ext;
    if(ext)return;
    stains.forEach(fn=>fn(t));
    poses(t);
    const onFloor=t>=24.7;
    // Cut to the clear floor on the other side of the island.
    set.visible=table.visible=!onFloor;
    floor.visible=onFloor;
    Object.values(cast).forEach(({holder},j)=>{
      shadows[j].position.copy(holder.position).setY(.04);
      if(t>=31)shadows[j].position.z+=.27;
      shadows[j].scale.set(.91,.57,1).multiplyScalar(1-.29*holder.position.y);
    });
    rubble.forEach((o,n)=>o.visible=t>=24.7+n*.094);
    slice.visible=t<14.45;
    slice.rotation.set(0,0,0);
    if(t<13.46){
      const lift=S(t,10.96,11.72);
      slice.scale.setScalar(1-.34*lift);
      slice.position.set(-.33,1.357,.21).lerp(sliceGrip(),lift);
      slice.position.y+=.17*Math.sin(Math.PI*lift);
      slice.rotation.z=-.12*lift;
    }else {
      const u=(t-13.46)/.99;
      slice.scale.setScalar(.66);
      const elapsed=script.dubbed?film(t)-27.55:u*2.8;
      const rim=deflect, bounce=v(.78,1.42,.45);
      if(elapsed<.95)arc(slice,origin,rim,elapsed/.95,.38);
      else if(elapsed<2.05)arc(slice,rim,bounce,(elapsed-.95)/1.1,.49);
      else arc(slice,bounce,hit,(elapsed-2.05)/.75,.5);
      slice.rotation.set(elapsed*4,elapsed*2,-.12-6*elapsed);
    }
    wedges.forEach((o,k)=>{
      const at=k?24.17:23.5;
      o.visible=t<at+.59;
      o.rotation.set(0,0,0);
      if(t<at){
        o.position.set(k?-1.91:1.82,1.283,k?.32:.17).lerp(cupGrip(k?"R":"L"),S(t,k?21.24:20.52,k?21.95:21.27));
      }else arc(o,launches[k],v(k?-1.36:1.36,1.93,-.29),S(t,at,at+.59),.47);
    });
    for(const {at,o,a,b,h,duration,role,side,size} of volley){
      const u=(t-at)/duration;
      o.visible=t>=at-.32 && u<1;
      o.scale.setScalar(size*S(t,at-.32,at-.23));
      if(o.visible && u<0){
        o.position.copy(palm(role,side));
        o.rotation.set(0,0,0);
      }else if(o.visible){
        arc(o,a,b,u,h);
        o.position.z+=.57*4*u*(1-u);
      }
    }
    for(const {at,p,beads} of sprays){
      const age=t-at-(at===14.45 && t>=15.25?.8:0);
      beads.forEach((o,j)=>{
        o.visible=(at!==14.45 || j%3===0) && age>=0 && age<.57;
        if(!o.visible)return;
        const a=j*2.4,r=(.17+age)*(.94+j%7*.31);
        o.position.copy(p).add(v(r*Math.cos(a),r*Math.sin(a)+.11-3.4*age*age,.12+age*(j%4)*.35));
        o.scale.setScalar((.023+.013*(j%4))*(1-S(age,.28,.57)));
      });
    }
    const targets={cake:v(-.33,1.75,.16),slice:slice.position.clone(),cup:wedges[0].position.clone().add(v(0,.22,0)),front:v(.12,2.3,3)};
    if(onFloor)targets.cup.copy(volley.find(a=>a.o.visible)?.o.position??face("cupi"));
    targets.left=wedges[1].position;targets.right=wedges[0].position;
    if(t>31)targets.cake=face("cupi").add(v(0,-.48,.58));
    trackEyes(cast,targets,script.dubbed?film(t):t);
    const shot=script.camera.find(([a,b])=>camTime>=a&&camTime<b);
    const opts=shot?.[6];
    if(opts?.track!=null){
      const moving=volley[opts.track]?.o;
      opts.follow=moving?(moving.visible?moving.position:volley[opts.track].b):targets[opts.track];
      if(opts.follow)return opts.follow;
    }
    if(t<6.08)return targets.cake;
    if(t>=11.1 && t<13.45)return targets.slice.clone().lerp(face("bobol"),S(t,11.35,12.12));
    if(t>=14.45 && t<17.75 || t>=20.06 && t<23.5 || t>=34.97 && t<36.82)return face("cupi");
    return null;
  };
}
async function mount(){
  const script=await (await fetch("./perang-kue.json",{cache:"no-cache"})).json();
  const dub="/production/reviews/perang-kue/r256/";
  let soundtrack="./perang-kue.m4a";
  if(new URLSearchParams(location.search).get("dub")!=="0"){
    const response=await fetch(dub+"timing.json",{cache:"no-cache"});
    if(response.ok){
      const lines=await response.json();
      if(lines.length!==script.transcript.length || lines.some((l,i)=>l.text!==script.transcript[i].text||l.speaker!==script.transcript[i].speaker))
        throw Error("Dialog rekaman berbeda dari naskah");
      script.duration=film(script.duration);
      for(const panel of script.panels){
        panel.start=film(panel.start); panel.end=film(panel.end);
        if(panel.freeze)panel.freeze=panel.freeze.map(film);
      }
      for(const shot of script.camera){
        shot[0]=film(shot[0]); shot[1]=film(shot[1]);
        if(shot[6]?.holdUntil)shot[6].holdUntil=film(shot[6].holdUntil);
      }
      const mouths=await (await fetch(dub+"mouths.json",{cache:"no-cache"})).json();
      lines.forEach((line,i)=>line.mouths=mouths[i]);
      script.transcript=lines;
      script.dubbed=true;
      directAction(script,film);
      for(const [role,plan] of Object.entries(script.attention)){
        const cues={
          bobol:[[8.46,"ireng"],[17.68,"cake"],[25.15,"ireng"],[28.34,"slice"],[38.7,"cupi"],[42.58,"ireng"],[43.27,"cupi"],[53.27,"left"],[60.38,"ireng"],[62.29,"cup"]],
          cupi:[[28,"slice"],[32.16,"bobol"],[36.41,"ireng"],[47.84,"bobol"],[50.34,"ireng"],[53.06,"bobol"],[74.29,"cake"]],
          ireng:[[17.57,"cake"],[20.72,"bobol"],[27.51,"slice"],[52.63,"right"],[54.52,"cupi"],[60.06,"cup"],[61,"bobol"]]
        };
        script.attention[role]=[...plan.map(([t,id])=>[film(t),id]),...cues[role]].sort((a,b)=>a[0]-b[0]);
      }
      soundtrack=dub+"dialog.m4a";
    }
  }
  const speakers={...script.cast,semua:{label:"Bersama",color:"#ffe082"}};
  await mountHaloMovie(script,{
    speakers,direct:directKitchen,props:({contact})=>contact(-.33,.6,1.4,1.29),
    soundtrack,renderKey:"__perangKue",readyKey:"__perangKueReady"
  });
}
mount().catch(e=>{
  document.querySelector("#result").textContent="Gagal memuat Perang Kue · "+e.message;
  console.error(e);
});
