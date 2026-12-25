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
// [x,y,z, fingerDir, roll, curl, reach, poleOut] per sisi, pergelangan
// relatif dada. Panjang lengan total ±0,63 dan bahu di x ±0,54, y +0,17
// dari dada: target surat lama (x ±0,20, y -0,34, z 0,58) berjarak ±0,78
// dari bahu sehingga lengan lurus penuh menyilang torso — lengan atas
// tenggelam di badan/kostum dan siku di dalam badan. Target di bawah
// menjaga jarak bahu-pergelangan ≤0,60, tangan selebar tepi surat
// (±0,27), setinggi dada, dan poleOut besar menahan siku di luar torso.
const poses={
  // Duduk bersandar: tangan kanan memeluk senapan di dada, kiri di lutut.
  sitRifle:{L:[.42,-.36,.32, -.1,-.35,.9,.7,.3,.1,1.15],R:[.24,-.20,.44, -.3,.55,.6,-.6,.85,.22,1.15]},
  // Mengeluarkan surat dari saku: kanan ke saku pinggang, kiri di lutut.
  pocket:{L:[.40,-.36,.34, -.1,-.3,.9,.7,.35,.1,1.1],R:[.42,-.40,.26, -.2,-.8,.4,-.5,.7,.12,1.1]},
  // Membuka/membaca surat: dua tangan di tepi bawah surat setinggi dada,
  // jari naik mengikuti tepi kertas, siku menekuk di luar torso.
  letter:{L:[.27,-.11,.44, -.18,.82,.5,.9,.45,.16,1.25],R:[.27,-.11,.44, -.18,.82,.5,-.9,.45,.16,1.25]},
  letterHold:{L:[.27,-.15,.43, -.18,.82,.5,.9,.55,.16,1.25],R:[.27,-.15,.43, -.18,.82,.5,-.9,.55,.16,1.25]},
  // Meremas surat: dua kepalan rapat menekan di depan dada.
  crumple:{L:[.18,-.06,.44, -.55,.45,.65,1.05,1,.26,1.15],R:[.18,-.06,.44, -.55,.45,.65,-1.05,1,.26,1.15]},
  // Surat masuk saku, tangan kanan ke saku, kiri mulai meraih senapan.
  stow:{L:[.38,-.32,.38, -.3,.5,.7,.7,.7,.18,1.1],R:[.42,-.40,.26, -.2,-.8,.4,-.5,.8,.12,1.1]},
  carry:{L:[.30,.04,.55, -.5,.5,.7,.9,1,.3,.74],R:[.20,-.20,.46, -.2,.8,.4,-.6,1,.35,.74]},
  fire:{L:[.12,.16,.82, -.1,.15,1,.4,1,.45,.74],R:[.30,.18,.34, -.6,.5,.6,-.8,1,.4,.74]},
};
function hand(id,s){
  const spec=poses[id];
  const [x,y,z,dx,dy,dz,roll,curl,reach,poleOut=.74]=spec[s>0?"L":"R"];
  const dir=v(s*dx,dy,dz).normalize();
  const orientation=new Quaternion().setFromAxisAngle(dir,s*roll).multiply(swing(v(0,-1,0),dir));
  return {p:v(s*x,y,z),orientation,curl,reach,poleOut};
}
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
// Emosi solo: tense (tegang), grief (sedih/rindu), sob (pilu), heartbreak
// (patah hati), resolve (tegar), brave (berani). Jadwal dari JSON.
function emotionsAt(schedule,t){
  const out={tense:0,grief:0,sob:0,heartbreak:0,resolve:0,brave:0};
  for(const [a,b,name] of schedule){
    if(!(name in out))continue;
    const fade=Math.min(.8,(b-a)/2);
    out[name]=Math.min(1,out[name]+S(t,a,a+fade)*(1-S(t,b-fade,b)));
  }
  return out;
}
export function evaluateSolo(scene,t,rest){
  t=MathUtils.clamp(t,0,scene.duration);
  const cut=scene.cuts.findLast(c=>c.start<=t);
  const line=scene.transcript.find(l=>l.start<=t&&t<l.end);
  const track=time=>{
    const [a,b,k]=segment(scene.body,time);
    return a.map((n,i)=>mix(n,b[i],k));
  };
  const [,dip,bank,turn,lean,look,pitch]=track(t);
  const gaze=track(t+.135).slice(7);
  const emo=emotionsAt(scene.emotions,t);
  const {tense,grief,sob,heartbreak,resolve,brave}=emo;
  const sad=Math.max(grief,sob,heartbreak*.9,resolve*.55);
  const attacks=scene.impacts;
  const hit=attacks.length?Math.max(...attacks.map(h=>pulse(t,h[0],.16))):0;
  const breath=.02*Math.sin(t*3.1)+tense*.055*Math.sin(8.5*t)+sob*.035*Math.sin(11*t)
    +heartbreak*.03*Math.sin(6*t)+brave*.025*Math.sin(9*t);
  const shoulderShake=(sob*.022+heartbreak*.03)*Math.sin(13*t)+tense*.012*Math.sin(17*t);
  const nod=scene.transcript.reduce((n,l)=>n+pulse(t,l.start+.19,.17)-.45*pulse(t,l.start+.43,.19),0);
  const hipsOffset=[-.05*bank+.018*tense*Math.sin(7*t),-dip+.3*breath,0];
  const rot={
    Spine:q(lean*.62+breath,turn*.56,bank*.65+shoulderShake),
    Chest:q(lean*.38+.03*nod+.06*hit,turn*.44,bank*.35+shoulderShake*.7),
    Head:q(pitch+.04*nod-breath,look,-.35*bank+.04*Math.sin(2.1*t)+sob*.03*Math.sin(9*t))
  };
  const torso=rot.Spine.clone().multiply(rot.Chest), offset=v(...hipsOffset);
  const chest=rest.Spine.p.clone().add(offset).add(rest.Chest.p.clone().sub(rest.Spine.p).applyQuaternion(rot.Spine));
  // Bibir bergetar: Quiver + cry + frown berdenyut halus saat pilu/patah hati.
  const quiver=Math.min(1,.35*tense+.75*grief+1*sob+.9*heartbreak+.45*resolve)
    *(.82+.18*Math.sin(23*t));
  const controls={
    "mouth.smile":Math.min(1,.22*sob+.1*resolve+.18*brave),
    "mouth.open":Math.min(1,.3*tense+.18*sob+.55*brave*pulse(t,62.4,1.4)),
    "mouth.frown":Math.min(1,.45*tense+.8*grief+.65*sob+.9*heartbreak+.55*resolve),
    "mouth.cry":Math.min(1,.55*grief+.9*sob+1*heartbreak+.4*resolve),
    "mouth.snarl":Math.min(1,.5*resolve+.75*brave),
    "face.Quiver":quiver,
    "face.NoseTwitch":Math.min(1,.4*sob+.5*heartbreak),
  };
  const [a,b,k]=segment(scene.hands,t,MathUtils.smoothstep),wrists={},feet={};
  for(const side of ["L","R"]){
    const s=side==="L"?1:-1,i=s===1?2:1, key=n=>n+"."+side;
    const m=hand(a[i],s),n=hand(b[i],s);
    const curl=mix(m.curl,n.curl,k);
    // Mata terpejam erat saat patah hati; kedip biasa di luar itu.
    const blink=Math.max(heartbreak*.96,...scene.blinks.map(at=>pulse(t,at+s*.012,.085)));
    const open=1-blink;
    const face={blink,
      EyeWide:open*Math.min(1,.75*tense+.35*brave),
      Squint:open*Math.min(1,.3*grief+.45*sob+.7*resolve+.8*brave),
      BrowInnerUp:Math.min(1,.55*tense+1*grief+.95*sob+.9*heartbreak+.6*resolve),
      BrowOuterUp:Math.min(1,.4*tense+.25*brave),
      BrowDown:Math.min(1,.35*tense+.55*resolve+.7*brave),
      BrowAngry:Math.min(1,.45*resolve+.85*brave),
      LowerLidRaise:open*Math.min(1,.5*grief+.65*sob+.4*resolve),
      PupilDilate:open*Math.min(1,.45*tense+.5*grief+.35*brave),
      CheekRaise:Math.min(1,.25*sob+.2*brave)};
    for(const [name,w] of Object.entries(face))controls[key("face."+name)]=Math.min(1,w);
    controls[key("paw.Kepal")]=.25*curl;
    controls[key("paw.Genggam")]=curl*.8;
    for(const finger of ["Index","Middle","Pinky","Thumb"]){
      const thumb=finger==="Thumb";
      rot[key("Finger"+finger+"1")]=q(-(thumb?.52:1.12)*curl,0,thumb?.39*s*curl:0);
      rot[key("Finger"+finger+"2")]=q(-(thumb?.57:.96)*curl,0,0);
    }
    rot[key("Brow")]=q(0,0,s*(.5*brave+.25*resolve-.38*sad-.15*tense));
    controls[key("SpriteHappy")]=0;
    controls[key("paw.Buka")]=(1-curl)*(.72-.5*sad);
    rot[key("Ear")]=q(-.35*brave+.1*tense,0,-s*(.65*sad+.45*tense+.3*brave));
    rot[key("EarTip")]=q(.06*Math.sin(t*3.4+s)-.2*hit,0,-s*.16*sad);
    const reach=mix(m.reach,n.reach,k);
    const shoulder=key("Shoulder"), upper=key("UpperArm");
    const shrug=q(0,-s*reach,s*(.14*tense-.16*sad+.05*hit)+shoulderShake*s);
    rot[shoulder]=rest[shoulder].q.clone().invert().multiply(shrug).multiply(rest[shoulder].q);
    const base=rest[shoulder].p.clone().sub(rest.Chest.p)
      .add(rest[upper].p.clone().sub(rest[shoulder].p).applyQuaternion(shrug)).applyQuaternion(torso).add(chest);
    // Tangan gemetar saat memegang surat.
    const tremble=.012*grief+.018*sob+.02*resolve;
    const target=m.p.lerp(n.p,k)
      .add(v(tremble*Math.sin(27*t+s*2),tremble*Math.sin(31*t+s),.02*tense*Math.sin(19*t)))
      .applyQuaternion(torso).add(chest);
    const orientation=torso.clone().multiply(m.orientation.slerp(n.orientation,k));
    wrists[side]=chain(rest,rot,[upper,key("Forearm"),key("Hand")],base,target,
      v(s*mix(m.poleOut,n.poleOut,k),-1,-.32).applyQuaternion(torso),torso.clone().multiply(shrug),orientation);
    // Duduk bersandar: kaki di tanah di depan badan, lutut menekuk wajar
    // (target lama kaki berdiri di bawah pinggul membuat pose berlutut).
    // Berdiri lagi saat menerjang: target kembali ke kaki berdiri.
    const seat=1-S(t,53,56.5);
    const foot=v(s*.336,.21,.042*s).lerp(v(s*(s>0?.44:.42),.21,s>0?.40:.34),seat);
    feet[side]=chain(rest,rot,[key("Thigh"),key("Shin"),key("Foot")],rest[key("Thigh")].p.clone().add(offset),
      foot,v(s*.44,0,1),new Quaternion(),q(0,s*.23,0));
  }
  for(let i=1;i<=4;i++)rot["Tail.0"+i]=q(.06*Math.sin(1.7*t-i*.34),.1*Math.sin(2.2*t-i*.48),0);
  return {cut,line,wrists,feet,hit,emotions:emo,sad,
    browDrop:.05*brave+.02*resolve,
    frame:{rotations:rot,controls,gaze,hipsOffset,
      dialog:speech(line,t),
      spriteSquash:.12*nod+.25*hit-.2*tense+.18*brave}};
}
