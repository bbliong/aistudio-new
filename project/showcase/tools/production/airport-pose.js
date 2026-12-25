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
// dari dada (pelajaran demo solo): semua target di bawah menjaga jarak
// bahu-pergelangan ≤0,62 supaya lengan tidak lurus penuh menyilang torso
// dan tangan tidak tembus badan/koper/pasangan. Pelukan: tangan di sisi
// pasangan (x ±0,44, z 0,46) saat jarak antar-dada ±0,88 — melingkari,
// bukan menembus. Usap air mata pasangan: z 0,48 saja (jari nyaris pipi,
// bukan meraih melewati wajah).
const poses={
  idle:{L:[.46,-.38,.10, .05,-.95,.25,.25,.12,.1,1.1],R:[.46,-.38,.10, .05,-.95,.25,-.25,.12,.1,1.1]},
  // Genggam gagang koper di samping badan (kanan), tangan setinggi pinggul.
  grip:{L:[.46,-.38,.10, .05,-.95,.25,.25,.12,.1,1.1],R:[.48,-.42,-.04, -.1,-.9,.35,-.35,.85,.08,1.1]},
  // Melepas / meraih lagi gagang: tangan turun ke arah koper.
  release:{L:[.46,-.38,.10, .05,-.95,.25,.25,.12,.1,1.1],R:[.50,-.44,.14, -.1,-.85,.4,-.3,.45,.08,1.1]},
  // Menarik koper di belakang saat berjalan menjauh.
  pull:{L:[.46,-.36,.14, .05,-.95,.25,.25,.12,.1,1.1],R:[.46,-.36,-.24, -.1,-.8,-.45,-.35,.85,.08,1.1]},
  // Tangan terkatup di depan perut (menahan perasaan).
  clasp:{L:[.24,-.22,.36, -.35,-.55,.7,.7,.45,.14,1.2],R:[.24,-.22,.36, -.35,-.55,.7,-.7,.45,.14,1.2]},
  // Tangan menekan dada sendiri (pilu / pasrah).
  chest:{L:[.22,-.05,.38, -.4,.35,.85,.85,.3,.14,1.2],R:[.22,-.05,.38, -.4,.35,.85,-.85,.3,.14,1.2]},
  // Melangkah mendekat, tangan terulur ragu-ragu.
  reach:{L:[.30,-.16,.42, -.25,-.3,.9,.5,.2,.16,1.15],R:[.30,-.16,.42, -.25,-.3,.9,-.5,.2,.16,1.15]},
  // Mengusap air mata pasangan (kanan naik ke pipi pasangan, menyapu).
  wipePartner:{L:[.22,-.05,.38, -.4,.35,.85,.85,.3,.14,1.2],R:[.18,.34,.48, -.55,.75,.3,-.5,.25,.16,1.15]},
  wipePartner2:{L:[.22,-.05,.38, -.4,.35,.85,.85,.3,.14,1.2],R:[.26,.26,.46, -.5,.7,.35,-.55,.3,.16,1.15]},
  // Pelukan erat: kedua tangan melingkari sisi pasangan.
  hug:{L:[.46,.06,.50, -.75,.25,.6,.65,.45,.16,1.1],R:[.46,.06,.50, -.75,.25,.6,-.65,.45,.16,1.1]},
  hugLow:{L:[.46,-.06,.48, -.75,.1,.65,.65,.45,.16,1.1],R:[.46,-.06,.48, -.75,.1,.65,-.65,.45,.16,1.1]},
  // Menutup wajah saat tangis pecah (tangan di depan wajah sendiri).
  faceCover:{L:[.20,.30,.34, -.45,.8,.45,.6,.35,.14,1.15],R:[.20,.30,.34, -.45,.8,.45,-.6,.35,.14,1.15]},
  // Menyeka air mata sendiri.
  wipeOwn:{L:[.20,.34,.30, -.5,.8,.35,.55,.3,.14,1.15],R:[.24,-.22,.36, -.35,-.55,.7,-.7,.45,.14,1.2]},
  wipeOwn2:{L:[.28,.26,.32, -.45,.75,.4,.6,.35,.14,1.15],R:[.24,-.22,.36, -.35,-.55,.7,-.7,.45,.14,1.2]},
  // Lambaian kecil ragu-ragu (sapa pura kuat / perpisahan akhir).
  waveSmall:{L:[.30,.34,.26, -.5,.85,.3,.55,.1,.16,1.1],R:[.30,.34,.26, -.5,.85,.3,-.55,.1,.16,1.1]},
};
function hand(id,s){
  const spec=poses[id]??poses.idle;
  const [x,y,z,dx,dy,dz,roll,curl,reach,poleOut=.9]=spec[s>0?"L":"R"];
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
// Emosi perpisahan dari jadwal JSON per aktor: awkward (canggung senyum
// tipis dipaksakan), strong (pura-pura kuat senyum lebar mata berkaca-kaca
// bibir bergetar), guilty (pilu bersalah), sob (pecah tangis), tender
// (haru), closed (mata terpejam saat pelukan), resigned (pasrah),
// wistful (senyum sendu).
function emotionsAt(schedule,t){
  const out={awkward:0,strong:0,guilty:0,sob:0,tender:0,closed:0,resigned:0,wistful:0};
  for(const [a,b,name] of schedule){
    if(!(name in out))continue;
    const fade=Math.min(.9,(b-a)/2);
    out[name]=Math.min(1,out[name]+S(t,a,a+fade)*(1-S(t,b-fade,b)));
  }
  return out;
}
export function evaluateAirport(actor,t,rest){
  t=MathUtils.clamp(t,0,actor.duration);
  const line=actor.transcript.find(l=>l.start<=t&&t<l.end);
  const track=time=>{
    const [a,b,k]=segment(actor.body,time);
    return a.map((n,i)=>mix(n,b[i],k));
  };
  const [,dip,bank,turn,lean,look,pitch]=track(t);
  const gaze=track(t+.135).slice(7);
  const emo=emotionsAt(actor.emotions,t);
  const {awkward,strong,guilty,sob,tender,closed,resigned,wistful}=emo;
  // sad menggerakkan kilau mata + tetes air mata di halaman utama:
  // berkaca-kaca mulai ±0,4, tetes jatuh di atas 0,62.
  const sad=Math.min(1,Math.max(.28*awkward,.48*strong,.66*guilty,1*sob,.72*tender,.7*resigned,.55*wistful));
  const breath=.016*Math.sin(t*2.9)+awkward*.03*Math.sin(7.5*t)+strong*.04*Math.sin(9*t)
    +sob*.05*Math.sin(11*t)+tender*.028*Math.sin(6*t)+resigned*.02*Math.sin(5*t);
  const shoulderShake=(sob*.03+strong*.012)*Math.sin(13*t)+tender*.01*Math.sin(9*t);
  const nod=actor.transcript.reduce((n,l)=>n+pulse(t,l.start+.19,.17)-.45*pulse(t,l.start+.43,.19),0)
    +(strong*.5+resigned*.6)*pulse(t,10.8,.5)+(resigned)*pulse(t,59.6,.5);
  const hipsOffset=[-.05*bank+.014*awkward*Math.sin(6*t),-dip+.3*breath,0];
  const rot={
    Spine:q(lean*.62+breath,turn*.56,bank*.65+shoulderShake),
    Chest:q(lean*.38+.03*nod,turn*.44,bank*.35+shoulderShake*.7),
    Head:q(pitch+.04*nod-breath,look,-.35*bank+.035*Math.sin(2.1*t)+sob*.035*Math.sin(9*t))
  };
  const torso=rot.Spine.clone().multiply(rot.Chest), offset=v(...hipsOffset);
  const chest=rest.Spine.p.clone().add(offset).add(rest.Chest.p.clone().sub(rest.Spine.p).applyQuaternion(rot.Spine));
  // Bibir bergetar: paling kuat saat pura-pura kuat & pecah tangis.
  const quiver=Math.min(1,.3*awkward+.95*strong+.55*guilty+1*sob+.5*tender+.45*resigned+.35*wistful)
    *(.82+.18*Math.sin(23*t));
  const controls={
    // Senyum tipis dipaksakan (awkward), senyum lebar pura kuat (strong),
    // senyum sendu (wistful) — selalu bertarung dengan frown/cry.
    "mouth.smile":Math.min(1,.42*awkward+.95*strong+.18*tender+.5*wistful+.3*resigned),
    "mouth.open":Math.min(1,.16*awkward+.3*sob+.12*tender),
    "mouth.frown":Math.min(1,.3*awkward+.25*strong+.8*guilty+.7*sob+.5*tender+.45*resigned+.4*wistful),
    "mouth.cry":Math.min(1,.35*strong+.6*guilty+1*sob+.55*tender+.5*resigned),
    "face.Quiver":quiver,
    "face.NoseTwitch":Math.min(1,.45*sob+.3*strong),
  };
  const [a,b,k]=segment(actor.hands,t,MathUtils.smoothstep),wrists={},feet={};
  for(const side of ["L","R"]){
    const s=side==="L"?1:-1,i=s===1?1:2, key=n=>n+"."+side;
    const m=hand(a[i],s),n=hand(b[i],s);
    const curl=mix(m.curl,n.curl,k);
    // Mata terpejam saat pelukan (closed); kedip biasa di luar itu,
    // kedip lebih sering/berat saat menahan tangis.
    const blink=Math.max(closed*.97,...actor.blinks.map(at=>pulse(t,at+s*.012,.085)));
    const open=1-blink;
    const face={blink,
      EyeWide:open*Math.min(1,.4*awkward+.3*strong),
      Squint:open*Math.min(1,.35*strong+.5*sob+.3*tender+.35*wistful),
      BrowInnerUp:Math.min(1,.5*awkward+.75*strong+1*guilty+.95*sob+.8*tender+.7*resigned+.6*wistful),
      BrowOuterUp:Math.min(1,.35*awkward+.3*strong),
      BrowDown:Math.min(1,.2*guilty+.25*sob),
      LowerLidRaise:open*Math.min(1,.55*strong+.6*sob+.5*tender+.45*resigned+.4*wistful),
      PupilDilate:open*Math.min(1,.4*strong+.5*tender+.35*wistful),
      CheekRaise:Math.min(1,.55*strong+.25*wistful),
      BlushPop:Math.min(1,.3*tender+.2*strong)};
    for(const [name,w] of Object.entries(face))controls[key("face."+name)]=Math.min(1,w);
    controls[key("paw.Kepal")]=.25*curl;
    controls[key("paw.Genggam")]=curl*.8;
    for(const finger of ["Index","Middle","Pinky","Thumb"]){
      const thumb=finger==="Thumb";
      rot[key("Finger"+finger+"1")]=q(-(thumb?.52:1.12)*curl,0,thumb?.39*s*curl:0);
      rot[key("Finger"+finger+"2")]=q(-(thumb?.57:.96)*curl,0,0);
    }
    rot[key("Brow")]=q(0,0,s*(-.3*sad-.1*awkward));
    controls[key("SpriteHappy")]=0;
    controls[key("paw.Buka")]=(1-curl)*(.7-.45*sad);
    rot[key("Ear")]=q(-.1*awkward,0,-s*(.6*sad+.25*awkward));
    rot[key("EarTip")]=q(.06*Math.sin(t*3.4+s),0,-s*.15*sad);
    const reach=mix(m.reach,n.reach,k);
    const shoulder=key("Shoulder"), upper=key("UpperArm");
    const shrug=q(0,-s*reach,s*(.12*awkward-.16*sad)+shoulderShake*s);
    rot[shoulder]=rest[shoulder].q.clone().invert().multiply(shrug).multiply(rest[shoulder].q);
    const base=rest[shoulder].p.clone().sub(rest.Chest.p)
      .add(rest[upper].p.clone().sub(rest[shoulder].p).applyQuaternion(shrug)).applyQuaternion(torso).add(chest);
    // Tangan gemetar halus saat menahan tangis / memegang koper canggung.
    const tremble=.008*awkward+.012*strong+.016*sob+.01*tender;
    const target=m.p.lerp(n.p,k)
      .add(v(tremble*Math.sin(27*t+s*2),tremble*Math.sin(31*t+s),0))
      .applyQuaternion(torso).add(chest);
    const orientation=torso.clone().multiply(m.orientation.slerp(n.orientation,k));
    wrists[side]=chain(rest,rot,[upper,key("Forearm"),key("Hand")],base,target,
      v(s*mix(m.poleOut,n.poleOut,k),-1,-.32).applyQuaternion(torso),torso.clone().multiply(shrug),orientation);
    const foot=v(s*.336,.21,.042*s);
    feet[side]=chain(rest,rot,[key("Thigh"),key("Shin"),key("Foot")],rest[key("Thigh")].p.clone().add(offset),
      foot,v(s*.44,0,1),new Quaternion(),q(0,s*.23,0));
  }
  for(let i=1;i<=4;i++)rot["Tail.0"+i]=q(.06*Math.sin(1.7*t-i*.34),.1*Math.sin(2.2*t-i*.48)-.12*sad,0);
  return {line,wrists,feet,emotions:emo,sad,browDrop:.015*sad,
    frame:{rotations:rot,controls,gaze,hipsOffset,
      dialog:speech(line,t),
      spriteSquash:.12*nod-.18*awkward-.22*sob+.1*tender}};
}
