import {MathUtils,Quaternion,Vector3} from "three";

const identity=()=>new Quaternion();
const clamp=MathUtils.clamp, smooth=MathUtils.smoothstep;
const sides=["L","R"];
const prefix="AN_HaloRetarget_MESHY_";

// Use the same named, retargeted takes as Popo's motion preview. A source
// name can occur in two libraries with different rest poses.
export function selectMoves(scene,catalog){
  if(catalog.revision!==scene.revision||catalog.characterId!==scene.characterId)
    throw Error("Katalog tidak sesuai dengan pemeran");
  const clips=Array.from(new Set(scene.motion.map(m=>m.clip)),name=>{
    const clip=catalog.clips.find(c=>c.libraryId==="halo_meshy_all_anims"&&c.name===prefix+name);
    if(!clip)throw Error("Klip Popo tidak ditemukan · "+name);
    return {...clip,mask:"body",rootMode:"in_place"};
  });
  return {...catalog,clips};
}

// Convert absolute local tracks into bind-relative rotations, once per actor.
// Fingers, head, ears and tail have their own acting channels.
export function bindMoves(scene,clips,profile,rest){
  const roles=new Map(Object.entries(profile.joints).map(([name,[r]])=>[r.node,name]));
  const samplers=new Map();
  return scene.motion.map(m=>{
    const clip=clips.find(c=>c.name===prefix+m.clip);
    if(!clip||(!m.loop&&m.keys.at(-1)[1]>clip.duration*scene.fps+.01))throw Error("Rentang klip tidak valid · "+m.clip);
    if(!samplers.has(clip)){
      const tracks=[];
      for(const {node,path,source} of clip.tracks){
        const name=roles.get(node);
        if(!name||/^(Finger|Head|Tail|Ear|Brow)/.test(name))continue;
        if(path!=="rotation"&&!(name==="Hips"&&path==="translation"))continue;
        tracks.push({name,path,interp:source.createInterpolant(),inv:rest[name].local.clone().invert()});
      }
      samplers.set(clip,tracks);
    }
    return {...m,tracks:samplers.get(clip),duration:clip.duration};
  });
}

// Forward kinematics in the measured r016 bind basis. Returns world-space
// changes from bind, so the feet can be planted without erasing knee motion.
function limb(rest,rot,parent,part){
  const bind=rest[part].q;
  return parent.clone().multiply(bind).multiply(rot[part]??identity()).multiply(bind.clone().invert());
}
function child(rest,p,q,from,to){
  return rest[to].p.clone().sub(rest[from].p).applyQuaternion(q).add(p);
}
function legs(rest,rot,side){
  const a="Thigh."+side,b="Shin."+side,c="Foot."+side;
  const hip=rot.Hips??identity();
  const thigh=limb(rest,rot,hip,a),shin=limb(rest,rot,thigh,b);
  const base=child(rest,rest.Hips.p,hip,"Hips",a);
  const knee=child(rest,base,thigh,a,b);
  const foot=child(rest,knee,shin,b,c);
  return {a,b,c,base,knee,foot,thigh,shin};
}
function placeFeet(rest,state,influence,opts={}){
  const {rotations:rot,hipsOffset:shift}=state.frame;
  // Human hip yaw can drive the short thigh across the standing leg.
  // Pass the excess to the spine without changing the world chest pose.
  const source=rot.Hips.clone();
  if(opts.debugLeg)console.log("hip",opts.debugLeg,source.toArray());
  rot.Hips.slerp(identity(),.52);
  rot.Spine.premultiply(rot.Hips.clone().invert().multiply(source));
  const lower=sides.map(side=>legs(rest,rot,side));
  // The library is in place. Restore the pelvis travel implied by the
  // support ankle, keeping the two retreat steps on the scripted marks.
  const [left,right]=lower;
  const support=smooth(right.foot.y-left.foot.y,-.13,.13);
  const bias=right.foot.clone().sub(state.feet.R).lerp(left.foot.clone().sub(state.feet.L),support);
  shift[0]-=influence*clamp((bias.x+shift[0])*.52,-.095,.095);
  shift[2]-=influence*clamp((bias.z+shift[2])*.42,-.086,.086);
  const offset=new Vector3(...shift);
  for(const [i,{a,b,c,base,foot}] of lower.entries()){
    const ankle=state.feet[sides[i]];
    const lift=Math.max(0,foot.y-lower[1-i].foot.y-.045);
    ankle.y=Math.max(ankle.y,.21+influence*Math.min(.1,lift*.64));
    const length=(rest[a].p.distanceTo(rest[b].p)+rest[b].p.distanceTo(rest[c].p))*.998;
    const x=base.x+offset.x-ankle.x,z=base.z+offset.z-ankle.z;
    offset.y=Math.min(offset.y,ankle.y+Math.sqrt(Math.max(.01,length*length-x*x-z*z))-base.y);
  }
  state.frame.hipsOffset=offset.toArray();
  for(const [i,{a,b,c,base,knee,foot,thigh,shin}] of lower.entries()){
    const start=base.clone().add(offset),target=state.feet[sides[i]].clone().sub(start);
    const upper=knee.clone().sub(base),lowerLeg=foot.clone().sub(knee);
    const l=upper.length(),r=lowerLeg.length(),d=target.length();
    const axis=target.clone().normalize(),along=(l*l-r*r+d*d)/(2*d);
    const pole=upper.clone().addScaledVector(axis,-upper.dot(axis)).clampLength(0,.094);
    const outward=new Vector3(i===0 ? .42 : -.42,0,1);
  pole.addScaledVector(outward.addScaledVector(axis,-axis.dot(outward)),opts.stableLegPole?.5:.185);
    const next=axis.multiplyScalar(along).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,l*l-along*along)));
    if(opts.debugLeg)console.log("leg",opts.debugLeg,i,d,l,r,upper.clone().normalize().dot(next.clone().normalize()),target.toArray(),next.toArray());
    const align=(u,w,q)=>identity().setFromUnitVectors(u.normalize(),w.normalize()).multiply(q);
    const t=align(upper,next.clone(),thigh);
    const s=align(lowerLeg,target.sub(next),shin);
    const flat=identity().setFromAxisAngle(new Vector3(0,1,0),i===0 ? .23 : -.23);
    for(const [name,parent,result] of [[a,rot.Hips,t],[b,t,s],[c,s,flat]]){
      const q=rest[name].q;
      rot[name]=q.clone().invert().multiply(parent.clone().invert()).multiply(result).multiply(q).normalize();
    }
  }
}

function footwork(state,t,steps){
  const shift=state.frame.hipsOffset;
  for(const side of sides){
    const path=steps[side];
    const i=path.findIndex(k=>k[0]>t);
    if(i<=0)continue;
    const [a,x,z]=path[i-1], [b,dx,dz,rise]=path[i];
    const u=smooth(t,a,b),foot=state.feet[side];
    const changeX=MathUtils.lerp(x,dx,u),changeZ=MathUtils.lerp(z,dz,u);
    foot.x+=changeX;foot.z+=changeZ;
    foot.y+=rise*Math.sin(Math.PI*u);
    shift[0]+=.5*changeX;shift[2]+=.5*changeZ;
  }
}

export function applyMoves(state,t,rest,moves,scene,opts={}){
  const fps=scene.fps;
  const {rotations:rot,controls,hipsOffset}=state.frame;
  const facing=rot.Spine.clone().multiply(rot.Chest).multiply(rot.Head);
  let influence=0,locomotion=0,roll=0;
  for(const {keys,tracks,fadeIn,fadeOut,body,arms,fist,loop,locomotion:loco,roll:rolling,duration} of moves){
    const w=smooth(t,keys[0][0],keys[0][0]+fadeIn)*(1-smooth(t,keys.at(-1)[0]-fadeOut,keys.at(-1)[0]));
    if(!w)continue;
    const j=keys.findIndex(k=>k[0]>t);
    const [a,x]=keys[j-1],[b,y]=keys[j];
    let frame=MathUtils.lerp(x,y,(t-a)/(b-a));
    // Klip lokomosi di-loop pada siklus penuhnya (frame terakhir = frame
    // pertama), bukan dipotong di tengah siklus lalu melompat balik.
    if(loop){const cycle=duration*fps;frame=((frame%cycle)+cycle)%cycle;}
    const time=frame/fps;
    influence=MathUtils.lerp(influence,1,w*body);
    if(loco)locomotion=Math.max(locomotion,w*loco);
    if(rolling)roll=Math.max(roll,w*rolling);
    for(const {name,path,interp,inv} of tracks){
      const value=interp.evaluate(time);
      if(path==="translation"){
        hipsOffset[1]=MathUtils.lerp(hipsOffset[1],value[1]-rest.Hips.p.y-.044,w*body);
      }else{
        const delta=identity().fromArray(value).premultiply(inv).normalize();
        const arm=/^(Shoulder|UpperArm|Forearm|Hand)/.test(name);
        if(name.startsWith("Hand.")){
          // Pass through a relaxed wrist on transitions instead of slerping
          // between opposing palm rolls at the quaternion hemisphere boundary.
          const weight=w*arms*fist;
          rot[name].slerp(identity(),smooth(weight,0,.53)).slerp(delta,smooth(weight,.53,1));
          continue;
        }
        if(opts.debugLeg&&name==="Hips")console.log("blend",opts.debugLeg,w,body,delta.toArray());
        if(opts.hipNlerp&&name==="Hips"){const q=rot[name]??=identity(), k=w*body; q.set(q.x+(delta.x-q.x)*k,q.y+(delta.y-q.y)*k,q.z+(delta.z-q.z)*k,q.w+(delta.w-q.w)*k).normalize(); continue;}
        (rot[name]??=identity()).slerp(delta,w*(arm?arms:body));
      }
    }
    for(const side of sides){
      const curl=w*arms*fist;
      controls["paw.Buka."+side]*=1-curl;
      controls["paw.Kepal."+side]=MathUtils.lerp(controls["paw.Kepal."+side],.25,curl);
      for(const finger of ["Index","Middle","Pinky","Thumb"]){
        for(const seg of [1,2]){
          const angle=(finger==="Thumb"?[.52,.57]:[1.12,.96])[seg-1];
          rot["Finger"+finger+seg+"."+side].slerp(identity().setFromAxisAngle(new Vector3(1,0,0),-angle),curl);
        }
      }
    }
  }
  if(!influence)return state;
  footwork(state,t,scene.steps);
  // placeFeet meng-IK kaki ke target diam (pose dasar) — itu yang membuat
  // jalan/lari tidak terbaca: ayunan kaki klip ditimpa kaki menanam diam
  // sementara badan meluncur. Untuk lokomosi, simpan rotasi kaki klip,
  // lalu kembalikan sesudah IK sesuai bobot lokomosi; IK tetap dipakai
  // penuh untuk pose diam/menembak/reload.
  const legNames=["Hips","Spine",...sides.flatMap(side=>["Thigh.","Shin.","Foot."].map(n=>n+side))];
  // Guling sama: klip roll library in-place (hips X/Z persis 0), jadi
  // perpindahannya dari trek pos scene. placeFeet meredam putaran hips
  // (slerp .52) dan menanam kaki ke target diam, sehingga badan terbaca
  // jungkir di tempat. Kembalikan rotasi klip penuh sesudah IK; tanpa
  // penanaman kaki terendah (kaki memang terangkat saat jungkir).
  const free=Math.max(locomotion,roll);
  const clipLegs=free?Object.fromEntries(legNames.map(n=>[n,rot[n]?.clone()])):null;
  const clipHips=free?[...hipsOffset]:null;
  placeFeet(rest,state,influence,opts);
  if(free){
    for(const name of legNames)if(clipLegs[name])rot[name].slerp(clipLegs[name],free);
    for(let i=0;i<3;i++)state.frame.hipsOffset[i]=
      MathUtils.lerp(state.frame.hipsOffset[i],clipHips[i],free);
    // Tanam kaki terendah ke tanah (ankle y=.21 seperti pose dasar) supaya
    // beda tinggi hips antar-karakter tidak membuat aktor melayang/tenggelam,
    // tanpa mengunci ayunan fore-aft kaki.
    if(locomotion){
      const offset=new Vector3(...state.frame.hipsOffset);
      const feet=sides.map(side=>legs(rest,rot,side).foot.add(offset));
      const lift=clamp(.21-Math.min(...feet.map(f=>f.y)),-.14,.14)*locomotion;
      state.frame.hipsOffset[1]+=lift;
      sides.forEach((side,i)=>{state.feet[side]=feet[i].add(new Vector3(0,lift,0));});
    }
  }
  const torso=rot.Hips.clone().multiply(rot.Spine).multiply(rot.Chest);
  // Counter-rotate the neck towards the acting target. Keep part of the
  // shoulder turn so the eyes lead naturally through a strike.
  rot.Head.slerp(torso.clone().invert().multiply(facing),.74*influence*(1-roll));
  return state;
}
