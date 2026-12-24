import {Euler,MathUtils,Quaternion,Vector3} from "three";
import {speech} from "./popo-acting.js";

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

// Measure each link on the actual r016 bind pose. Offsets below are in metres.
export function measure(joints){
  const rest={};
  for(const [name,[joint]] of joints)rest[name]={
    p:joint.getWorldPosition(v()),local:joint.quaternion.clone(),q:joint.getWorldQuaternion(new Quaternion())
  };
  return rest;
}
function chain(rest,rot,keys,base,target,pole,parent,end,roll=0,softReach=false){
  const [a,b,c]=keys;
  const u=rest[b].p.clone().sub(rest[a].p),w=rest[c].p.clone().sub(rest[b].p);
  const axis=target.clone().sub(base), l=u.length(), r=w.length();
  const d=MathUtils.clamp(axis.length(),Math.abs(l-r)+.001,l+r-(softReach?Math.min(l,r)*.1:.0001));
  axis.normalize();
  const x=(l*l-r*r+d*d)/(2*d);
  const first=axis.clone().multiplyScalar(x).addScaledVector(
    pole.addScaledVector(axis,-axis.dot(pole)).normalize(),Math.sqrt(Math.max(0,l*l-x*x)));
  const second=axis.multiplyScalar(d).sub(first);
  const upper=swing(u,first), lower=swing(w.clone().applyQuaternion(upper),second).multiply(upper);
  // Share pronation with the forearm, keeping both endpoints fixed.
  if(roll)lower.premultiply(new Quaternion().setFromAxisAngle(second.clone().normalize(),roll));
  // World-space changes -> local deltas accepted by actor.sample().
  for(const [key,prev,next] of [[a,parent,upper],[b,upper,lower],[c,lower,end]]){
    const bind=rest[key].q;
    rot[key]=bind.clone().invert().multiply(prev.clone().invert()).multiply(next).multiply(bind).normalize();
  }
  return base.clone().add(first).add(second);
}

// Wrist relative to chest, finger direction, palm roll, fist, extension of shoulder.
const poses={
  hang:  [.71,-.43,.21, .06,-1,.18,0,0,0],
  hip:   [.53,-.17,.46, -.44,.24,1,1.14,1,.08],
  guard: [.31,.01,.54, -.47,.66,.5,-.61,0,.32],
  offer: [.48,.05,.59, -.23,.27,1,.98,0,.27],
  open:  [.83,.08,.41, .45,.62,.77,.58,0,0],
  ready: [.38,.02,.53, -.51,.64,.51,1.03,1,.27],
  punch: [.38,.19,.88, -.13,.06,1,1.46,1,.54],
  block: [.675,.69,.433, -.34,.9,.2,-.49,0,.28],
  cheek: [.59,.29,.5, -.32,.93,.27,.22,0,.19],
  push:  [.43,.09,.68, -.06,.9,.32,-1.23,0,.42],
  salute:[.064,-.055,.565, -.16,.84,.12,-1.02,0,.52],
  fist:  [.218,.008,.566, -1,.09,.05,.08,1,.52],
  // Army grips: [x,y,z, fingerDir, roll, curl, reach] per side, wrist rel. chest.
  carry:{L:[.30,.04,.55, -.5,.5,.7,.9,1,.3],R:[.20,-.20,.46, -.2,.8,.4,-.6,1,.35]},
  aim:  {L:[.14,.24,.80, -.1,.15,1,.4,1,.45],R:[.30,.26,.32, -.6,.5,.6,-.8,1,.4]},
  cover:{L:[.20,-.02,.56, -.4,.6,.65,.8,1,.3],R:[.22,-.24,.44, -.2,.8,.4,-.6,1,.35]},
  fire: {L:[.12,.16,.82, -.1,.15,1,.4,1,.45],R:[.30,.18,.34, -.6,.5,.6,-.8,1,.4]},
  wipe: {L:[.34,.58,.34, -.5,.85,.3,.3,0,.2],R:[.32,-.44,.30, .05,-.9,.3,-.4,1,.15]},
  sling:{L:[.62,.34,.30, .5,.8,.3,.6,0,.1],R:[.34,-.02,.38, -.3,.7,.6,-.7,1,.3]},
  panic:{L:[.55,.42,.45, .3,.9,.3,.5,0,.2],R:[.45,.30,.50, -.3,.9,.3,-.5,0,.2]},
};
const rolls={hang:0,hip:.48,guard:-.7,offer:.55,open:.32,ready:.55,punch:.92,block:1.25,
  cheek:.88,push:-.94,salute:-1.09,fist:-.67};
function hand(id,s){
  if(id==="extend")id="punch";
  const spec=poses[id==="salute"&&s<0?"fist":id];
  const [x,y,z,dx,dy,dz,roll,curl,reach]=Array.isArray(spec)?spec:spec[s>0?"L":"R"];
  const dir=v(s*dx,dy,dz).normalize();
  const orientation=new Quaternion().setFromAxisAngle(dir,s*roll).multiply(swing(v(0,-1,0),dir));
  return {p:v(s*x,y,z),orientation,curl,reach,roll:s*(rolls[id==='salute'&&s<0?'fist':id]??0)};
}
function smoothHand(scene,t,i,s){const at=time=>{const [a,b,k]=segment(scene.hands,MathUtils.clamp(time,0,scene.duration),MathUtils.smoothstep),m=hand(a[i],s),n=hand(b[i],s),sweep=[a[i],b[i]].includes("block")&&a[i]!==b[i] ? .23*Math.sin(Math.PI*k):0;return {p:m.p.lerp(n.p,k).add(v(0,0,sweep)),orientation:m.orientation.slerp(n.orientation,k),curl:mix(m.curl,n.curl,k),reach:mix(m.reach,n.reach,k),roll:mix(m.roll,n.roll,k)};};const x=at(t-.1),y=at(t),z=at(t+.1);return {p:x.p.multiplyScalar(.25).addScaledVector(y.p,.5).addScaledVector(z.p,.25),orientation:x.orientation.slerp(y.orientation,2/3).slerp(z.orientation,.25),curl:.25*x.curl+.5*y.curl+.25*z.curl,reach:.25*x.reach+.5*y.reach+.25*z.reach,roll:.25*x.roll+.5*y.roll+.25*z.roll};}

function evaluateRaw(scene,t,rest,options={}){
  t=MathUtils.clamp(t,0,scene.duration);
  const cut=scene.cuts.findLast(c=>c.start<=t);
  const line=scene.transcript.find(l=>l.start<=t&&t<l.end);
  const track=time=>{
    const [a,b,k]=segment(scene.body,time);
    return a.map((n,i)=>mix(n,b[i],k));
  };
  const [,dip,bank,turn,lean,look,pitch]=track(t);
  const gaze=track(t+.135).slice(7);
  const envelope=(a,b,c,d)=>S(t,a,b)*(1-S(t,c,d));
  const proud=envelope(0,.9,9.6,10.4),focus=envelope(9.8,10.8,19.6,20.3);
  const shock=envelope(20.2,20.65,28.4,29.4),stress=envelope(29,30,38.6,39.6);
  const rage=envelope(38.8,39.8,48.6,49.6),tired=envelope(49,50.2,58.6,59.6);
  const happy=S(t,59.2,60.4),confident=proud;
  const laugh=envelope(59.4,60.1,61.2,62.2),bow=0;
  const attacks=scene.impacts;
  const hit=Math.max(...attacks.map(h=>pulse(t,h[0],.145)));
  const twist=attacks.reduce((n,h)=>n+(h[1]==="R"?1:-1)*pulse(t,h[0],.173),0);
  const breath=.014*Math.sin(t*2.7)+stress*.038*Math.sin(8*t)+laugh*.048*Math.sin(t*17);
  const nod=scene.transcript.reduce((n,l)=>n+pulse(t,l.start+.19,.17)-.45*pulse(t,l.start+.43,.19),0);
  const step1=0,step2=0;
  const hipsOffset=[.08*step1+.08*step2+.067*Math.sin(step1*Math.PI)-.065*Math.sin(step2*Math.PI)
    -.086*bank+.018*stress*Math.sin(6*t),-dip+.28*breath,-.225*(step1+step2)];
  const rot={
    Spine:q(lean*.62+breath,turn*.56+twist*.18,bank*.65),
    Chest:q(lean*.38+.035*nod+.074*hit,turn*.44+twist*.27,bank*.35),
    Head:q(pitch+.045*nod-breath,look-.36*twist,-.4*bank+.055*Math.sin(2.4*t))
  };
  const torso=rot.Spine.clone().multiply(rot.Chest), offset=v(...hipsOffset);
  const chest=rest.Spine.p.clone().add(offset).add(rest.Chest.p.clone().sub(rest.Spine.p).applyQuaternion(rot.Spine));
  const controls={"mouth.smile":.72*proud+.94*happy,"face.Smirk.L":.45*proud,
    "mouth.open":.55*shock+.14*stress+.5*pulse(t,40.6,.4)+.45*pulse(t,21.2,.35),"mouth.laugh":.49*laugh,
    "mouth.frown":.44*stress+.79*tired,"mouth.snarl": .36*rage,"face.Quiver":.27*tired+.2*stress};
  const [a,b,k]=segment(scene.hands,t,MathUtils.smoothstep),wrists={},feet={};
  for(const side of ["L","R"]){
    const s=side==="L"?1:-1,i=s===1?2:1, key=n=>n+"."+side;
    const m=options.smoothArm?smoothHand(scene,t,i,s):hand(a[i],s),n=options.smoothArm?m:hand(b[i],s);
    const curl=mix(m.curl,n.curl,k);
    const blink=Math.max(.92*envelope(4.7,5.1,5.8,6.3),.82*envelope(53.2,53.6,54.3,54.9),
      ...scene.blinks.map(at=>pulse(t,at+s*.012,.079)));
    const open=1-blink;
    const face={blink,EyeWide:open*(.96*shock+.49*stress),Squint:open*(.72*focus+.86*rage+.52*laugh+.1*happy)+(s<0?.55*focus*open:0),
      BrowInnerUp:.96*tired+.85*stress+.48*shock,BrowOuterUp:.89*shock+.37*happy+(s===1?.86:0)*confident,
      BrowDown:.51*focus+.41*rage,BrowAngry:.98*rage,LowerLidRaise:open*.11*happy,
      BlushPop:.17*happy,PupilDilate:.33*happy,CheekRaise:.48*happy};
    for(const [name,w] of Object.entries(face))controls[key("face."+name)]=Math.min(1,w);
    // The remapped r016 fingers need both knuckles to flex, not only the palm morph.
    controls[key("paw.Kepal")]=.25*curl;
    for(const finger of ["Index","Middle","Pinky","Thumb"]){
      const thumb=finger==="Thumb";
      rot[key("Finger"+finger+"1")]=q(-(thumb ? .52 : 1.12)*curl,0,thumb ? .39*s*curl : 0);
      rot[key("Finger"+finger+"2")]=q(-(thumb ? .57 : .96)*curl,0,0);
    }
    rot[key("Brow")]=q(0,0,s*(.43*rage+.09*focus-.29*tired-.22*stress+.16*confident*s));
    controls[key("SpriteHappy")]=0;
    controls[key("paw.Buka")]=(1-curl)*(.78-.64*tired);
    rot[key("Ear")]=q(-.29*rage+.1*shock,0,-s*(.52*tired+.32*stress+.27*rage-.13*shock));
    rot[key("EarTip")]=q(.07*Math.sin(t*4+s)-.23*hit,0,-s*.14*tired);
    const reach=mix(m.reach,n.reach,k);
    const shoulder=key("Shoulder"), upper=key("UpperArm");
    const shrug=q(0,-s*reach,s*(.12*stress-.18*tired+.04*hit));
    rot[shoulder]=rest[shoulder].q.clone().invert().multiply(shrug).multiply(rest[shoulder].q);
    const base=rest[shoulder].p.clone().sub(rest.Chest.p)
      .add(rest[upper].p.clone().sub(rest[shoulder].p).applyQuaternion(shrug)).applyQuaternion(torso).add(chest);
    const sweep=[a[i],b[i]].includes("block")&&a[i]!==b[i] ? Math.sin(Math.PI*k)*(options.smoothArm?0:0.23) : 0;
    const target=m.p.lerp(n.p,k).add(v(0,0,sweep)).add(v(.019*stress*Math.sin(33*t+s),.025*stress*Math.sin(t*29+s)-.056*tired,0))
      .applyQuaternion(torso).add(chest);
    const orientation=torso.clone().multiply(m.orientation.slerp(n.orientation,k));
    wrists[side]=chain(rest,rot,[upper,key("Forearm"),key("Hand")],base,target,
      v(s*(options.smoothArm?2.0:options.wideElbow?1.0:.74),-1,-.32).applyQuaternion(torso),torso.clone().multiply(shrug),orientation,mix(m.roll,n.roll,k),options.smoothArm);
    const step=s<0?step1:step2;
    const stand=1;
    const foot=v(s*.336+.16*step+s*.163*(1-stand),.21+.12*Math.sin(Math.PI*step)+.048*Math.sin(stand*Math.PI),
      .042*s-.45*step);
    feet[side]=chain(rest,rot,[key("Thigh"),key("Shin"),key("Foot")],rest[key("Thigh")].p.clone().add(offset),
      foot,v(s*.44,0,1),new Quaternion(),q(0,s*.23,0));
  }
  for(let i=1;i<=4;i++)rot["Tail.0"+i]=q(.08*Math.sin(2*t-i*.34),.135*Math.sin(2.6*t-i*.48)+.12*twist,0);
  return {cut,line,wrists,feet,hit,stress,tired,proud,focus,shock,rage,happy,browDrop:.06*rage+.022*focus,frame:{rotations:rot,controls,gaze,hipsOffset,
    dialog:speech(line,t),spriteSquash:.12*nod+.24*hit-.52*shock+.24*laugh}};
}

export function evaluate(scene,t,rest,options={}){const state=evaluateRaw(scene,t,rest,options);if(!options.jointSmooth)return state;const taps=[[-.12,1],[-.06,2],[0,3],[.06,2],[.12,1]].map(([dt,w])=>[dt?evaluateRaw(scene,t+dt,rest,options).frame.rotations:state.frame.rotations,w]);for(const key of Object.keys(state.frame.rotations)){if(!/^(Shoulder|UpperArm|Forearm|Hand)\.[LR]$/.test(key))continue;const ref=state.frame.rotations[key],sum=new Quaternion(0,0,0,0);for(const [rot,w] of taps){const q=rot[key],s=q.dot(ref)<0?-w:w;sum.set(sum.x+q.x*s,sum.y+q.y*s,sum.z+q.z*s,sum.w+q.w*s);}state.frame.rotations[key]=sum.normalize();}return state;}