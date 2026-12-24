import {Euler,MathUtils,Quaternion,Vector3} from "three";
import {speech} from "./popo-acting.js";
import {measure} from "./army-pose.js";

export {measure};

const v=(...a)=>new Vector3(...a);
const q=(...a)=>new Quaternion().setFromEuler(new Euler(...a));
const swing=(a,b)=>new Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
const S=MathUtils.smootherstep, mix=MathUtils.lerp;
const pulse=(t,c,w)=>Math.exp(-(((t-c)/w)**2));
function segment(keys,t,ease=S){
  const i=keys.findIndex(a=>a[0]>t);
  const b=i<0?keys.length-1:Math.max(1,i);
  return [keys[b-1],keys[b],ease(t,keys[b-1][0],keys[b][0])];
}

// Pose genggam senapan yang sama dengan army-pose.js (mode army satu karakter):
// [x,y,z, fingerDir, roll, curl, reach] per sisi, pergelangan relatif dada.
const poses={
  carry:{L:[.30,.04,.55, -.5,.5,.7,.9,1,.3],R:[.20,-.20,.46, -.2,.8,.4,-.6,1,.35]},
  aim:  {L:[.14,.24,.80, -.1,.15,1,.4,1,.45],R:[.30,.26,.32, -.6,.5,.6,-.8,1,.4]},
  cover:{L:[.20,-.02,.56, -.4,.6,.65,.8,1,.3],R:[.22,-.24,.44, -.2,.8,.4,-.6,1,.35]},
  fire: {L:[.12,.16,.82, -.1,.15,1,.4,1,.45],R:[.30,.18,.34, -.6,.5,.6,-.8,1,.4]},
  wipe: {L:[.34,.58,.34, -.5,.85,.3,.3,0,.2],R:[.32,-.44,.30, .05,-.9,.3,-.4,1,.15]},
  sling:{L:[.62,.34,.30, .5,.8,.3,.6,0,.1],R:[.34,-.02,.38, -.3,.7,.6,-.7,1,.3]},
  panic:{L:[.55,.42,.45, .3,.9,.3,.5,0,.2],R:[.45,.30,.50, -.3,.9,.3,-.5,0,.2]},
};
function hand(id,s){
  const spec=poses[id];
  const [x,y,z,dx,dy,dz,roll,curl,reach]=spec[s>0?"L":"R"];
  const dir=v(s*dx,dy,dz).normalize();
  const orientation=new Quaternion().setFromAxisAngle(dir,s*roll).multiply(swing(v(0,-1,0),dir));
  return {p:v(s*x,y,z),orientation,curl,reach,roll:0};
}

// Rantai dua tulang (bahu-siku-pergelangan / pinggul-lutut-ankle), sama seperti
// army-pose.js: perubahan ruang dunia -> delta lokal untuk actor.sample().
function chain(rest,rot,keys,base,target,pole,parent,end){
  const [a,b,c]=keys;
  const u=rest[b].p.clone().sub(rest[a].p),w=rest[c].p.clone().sub(rest[b].p);
  const axis=target.clone().sub(base), l=u.length(), r=w.length();
  const d=MathUtils.clamp(axis.length(),Math.abs(l-r)+.001,l+r-.0001);
  axis.normalize();
  const x=(l*l-r*r+d*d)/(2*d);
  const first=axis.clone().multiplyScalar(x).addScaledVector(
    pole.addScaledVector(axis,-axis.dot(pole)).normalize(),Math.sqrt(Math.max(0,l*l-x*x)));
  const second=axis.multiplyScalar(d).sub(first);
  const upper=swing(u,first), lower=swing(w.clone().applyQuaternion(upper),second).multiply(upper);
  for(const [key,prev,next] of [[a,parent,upper],[b,upper,lower],[c,lower,end]]){
    const bind=rest[key].q;
    rot[key]=bind.clone().invert().multiply(prev.clone().invert()).multiply(next).multiply(bind).normalize();
  }
  return base.clone().add(first).add(second);
}

// Emosi per aktor digerakkan jadwal JSON [[mulai,selesai,nama],...], bukan
// envelope waktu tetap seperti adegan latihan satu karakter.
function emotionsAt(schedule,t){
  const out={proud:0,focus:0,shock:0,stress:0,rage:0,tired:0,happy:0,laugh:0};
  for(const [a,b,name] of schedule){
    if(!(name in out))continue;
    const fade=Math.min(.45,(b-a)/2);
    out[name]=Math.min(1,out[name]+S(t,a,a+fade)*(1-S(t,b-fade,b)));
  }
  return out;
}

// actor: {duration,transcript,hands,body,blinks,impacts,emotions} dari JSON
// pertempuran. impacts = detik tembakan lawan mendarat dekat aktor ini.
export function evaluateBattle(actor,t,rest){
  t=MathUtils.clamp(t,0,actor.duration);
  const line=actor.transcript.find(l=>l.start<=t&&t<l.end);
  const track=time=>{
    const [a,b,k]=segment(actor.body,time);
    return a.map((n,i)=>mix(n,b[i],k));
  };
  const [,dip,bank,turn,lean,look,pitch]=track(t);
  const gaze=track(t+.135).slice(7);
  const emo=emotionsAt(actor.emotions,t);
  const {proud,focus,shock,stress,rage,tired,happy,laugh}=emo;
  const confident=proud;
  const attacks=actor.impacts;
  const hit=attacks.length?Math.max(...attacks.map(h=>pulse(t,h[0],.145))):0;
  const twist=attacks.reduce((n,h)=>n+(h[1]==="R"?1:-1)*pulse(t,h[0],.173),0);
  const breath=.016*Math.sin(t*2.7)+stress*.055*Math.sin(9*t)+rage*.03*Math.sin(11*t)+laugh*.07*Math.sin(t*17);
  const nod=actor.transcript.reduce((n,l)=>n+pulse(t,l.start+.19,.17)-.45*pulse(t,l.start+.43,.19),0);
  const hipsOffset=[-.086*bank+.032*stress*Math.sin(7*t)+.014*rage*Math.sin(13*t),-dip+.34*breath,0];
  const rot={
    Spine:q(lean*.62+breath,turn*.56+twist*.18,bank*.65),
    Chest:q(lean*.38+.035*nod+.074*hit,turn*.44+twist*.27,bank*.35),
    Head:q(pitch+.045*nod-breath,look-.36*twist,-.4*bank+.055*Math.sin(2.4*t))
  };
  const torso=rot.Spine.clone().multiply(rot.Chest), offset=v(...hipsOffset);
  const chest=rest.Spine.p.clone().add(offset).add(rest.Chest.p.clone().sub(rest.Spine.p).applyQuaternion(rot.Spine));
  const controls={"mouth.smile":.8*proud+.98*happy,"face.Smirk.L":.6*proud,
    "mouth.open":Math.min(1,.88*shock+.32*stress+.58*rage+.3*laugh),"mouth.laugh":.8*laugh,
    "mouth.frown":.68*stress+.92*tired,"mouth.snarl":.78*rage,"face.Quiver":.45*tired+.38*stress};
  for(const k of Object.keys(controls))controls[k]=Math.min(1,controls[k]);
  const [a,b,k]=segment(actor.hands,t,MathUtils.smoothstep),wrists={},feet={};
  for(const side of ["L","R"]){
    const s=side==="L"?1:-1,i=s===1?2:1, key=n=>n+"."+side;
    const m=hand(a[i],s),n=hand(b[i],s);
    const curl=mix(m.curl,n.curl,k);
    const blink=Math.max(0,...actor.blinks.map(at=>pulse(t,at+s*.012,.079)));
    const open=1-blink;
    const face={blink,EyeWide:open*(1*shock+.78*stress),Squint:open*(.92*focus+1*rage+.68*laugh+.14*happy)+(s<0?.7*focus*open:0),
      BrowInnerUp:1*tired+1*stress+.72*shock,BrowOuterUp:1*shock+.5*happy+(s===1?.95:0)*confident,
      BrowDown:.78*focus+.72*rage,BrowAngry:1*rage,LowerLidRaise:open*.22*happy,
      BlushPop:.34*happy,PupilDilate:.45*happy+.3*shock,CheekRaise:.72*happy+.4*laugh};
    for(const [name,w] of Object.entries(face))controls[key("face."+name)]=Math.min(1,w);
    controls[key("paw.Kepal")]=.25*curl;
    for(const finger of ["Index","Middle","Pinky","Thumb"]){
      const thumb=finger==="Thumb";
      rot[key("Finger"+finger+"1")]=q(-(thumb ? .52 : 1.12)*curl,0,thumb ? .39*s*curl : 0);
      rot[key("Finger"+finger+"2")]=q(-(thumb ? .57 : .96)*curl,0,0);
    }
    rot[key("Brow")]=q(0,0,s*(.62*rage+.16*focus-.4*tired-.34*stress+.22*confident*s));
    controls[key("SpriteHappy")]=0;
    controls[key("paw.Buka")]=(1-curl)*(.78-.64*tired);
    rot[key("Ear")]=q(-.42*rage+.16*shock,0,-s*(.72*tired+.5*stress+.42*rage-.2*shock));
    rot[key("EarTip")]=q(.07*Math.sin(t*4+s)-.23*hit,0,-s*.14*tired);
    const reach=mix(m.reach,n.reach,k);
    const shoulder=key("Shoulder"), upper=key("UpperArm");
    const shrug=q(0,-s*reach,s*(.12*stress-.18*tired+.04*hit));
    rot[shoulder]=rest[shoulder].q.clone().invert().multiply(shrug).multiply(rest[shoulder].q);
    const base=rest[shoulder].p.clone().sub(rest.Chest.p)
      .add(rest[upper].p.clone().sub(rest[shoulder].p).applyQuaternion(shrug)).applyQuaternion(torso).add(chest);
    const target=m.p.lerp(n.p,k).add(v(.032*stress*Math.sin(33*t+s),.04*stress*Math.sin(t*29+s)-.07*tired,0))
      .applyQuaternion(torso).add(chest);
    const orientation=torso.clone().multiply(m.orientation.slerp(n.orientation,k));
    wrists[side]=chain(rest,rot,[upper,key("Forearm"),key("Hand")],base,target,
      v(s*.74,-1,-.32).applyQuaternion(torso),torso.clone().multiply(shrug),orientation);
    const foot=v(s*.336,.21,.042*s);
    feet[side]=chain(rest,rot,[key("Thigh"),key("Shin"),key("Foot")],rest[key("Thigh")].p.clone().add(offset),
      foot,v(s*.44,0,1),new Quaternion(),q(0,s*.23,0));
  }
  for(let i=1;i<=4;i++)rot["Tail.0"+i]=q(.08*Math.sin(2*t-i*.34),.135*Math.sin(2.6*t-i*.48)+.12*twist,0);
  return {line,wrists,feet,hit,stress,tired,proud,focus,shock,rage,happy,emotions:emo,
    browDrop:.095*rage+.045*focus,frame:{rotations:rot,controls,gaze,hipsOffset,
    dialog:speech(line,t),spriteSquash:.14*nod+.3*hit-.68*shock+.34*laugh+.1*rage*Math.sin(13*t)}};
}
