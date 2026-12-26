import {releases} from "./perang-kue-action.js";
import {Euler, MathUtils, Quaternion, Vector3} from "three";
import {headFollow} from "./gendong-gaze.js";
import {sampleLids} from "./gendong-lids.js";
import {applySpeechVisemes, solveTwoBoneIK} from "./gendong-bayi-pose-bluey.js";

const q = (...a) => new Quaternion().setFromEuler(new Euler(...a));
const v = (...a) => new Vector3(...a);
const S = MathUtils.smootherstep;
const lids = {
  bobol: [[5,6.65,"starstruck_awe"],[6.65,8.48,"cheeky_smirk_crouch"],[8.7,10.65,"skeptical_side_smirk"],
    [10.68,12.43,"smug_sly"],[12.43,13.55,"awkward_wink_grin"],[13.58,14.35,"excited_cheer"],
    [14.4,16.4,"surprise_delight_open"],[16.7,18.35,"shrug_awkward"],[18.4,20.1,"nervous_grin"],
    [20.3,22.55,"please_face"],[23,24.7,"jump_cheer_star"],[25,27,"excited_cheer"],
    [27,28.4,"laugh_belly"],[28.45,30,"smug_sly"],[31.75,34.75,"laugh_belly"],[35,36.5,"innocent_smile"],[36.7,38,"laugh_belly"]],
  cupi: [[5.2,7.46,"innocent_smile"],[7.65,9.98,"cozy_sphinx_chill"],[10,11.65,"thinking_chin"],
    [11.69,13.4,"puzzled_glance_sit"],[14.42,16.43,"surprise_delight_open"],[16.5,18.38,"skeptical_side_smirk"],
    [18.52,20,"bored_chinrest"],[20,21.75,"suspicious_glare"],[21.75,23.1,"smug_sly"],
    [23.1,24.69,"excited_cheer"],[25,26.53,"suspicious_glare"],[26.55,28.55,"cheeky_smirk_crouch"],
    [28.57,30.1,"excited_cheer"],[31,32.11,"puzzled_glance_sit"],[32.42,34.95,"laugh_belly"],
    [35,36.1,"innocent_smile"],[36.28,37.53,"closed_cheeky_clasp"]],
  ireng: [[5.32,7.27,"cheeks_hopeful"],[7.43,8.84,"hand_ear_listen"],[8.9,10.2,"excited_cheer"],
    [10.21,11.53,"starstruck_awe"],[11.6,12.68,"innocent_smile"],[12.7,13.68,"surprise_delight_open"],
    [15.33,16.88,"door_peek_suspicious"],[17,18.88,"nervous_grin"],[19.12,21.02,"shrug_awkward"],
    [21.13,23,"please_face"],[23.22,24.87,"surprise_delight_open"],[26.52,27.77,"peek_grin"],
    [27.9,29.45,"suspicious_glare"],[31,32.02,"innocent_coy_clasp"],[32.09,34.52,"laugh_belly"],
    [34.85,36.17,"smug_sly"],[36.6,38,"laugh_belly"]]
};
const blinks={
  bobol:[6.52,8.6,11.02,13.34,16.66,18.18,19.65,22.26,23.6,26.29,28.59,30.03,31.48,34.91,36.49],
  cupi:[6.06,8.96,11.42,14.22,16.81,19.23,21.42,23.41,25.68,28.86,30.29,31.89,34.88,36.16],
  ireng:[5.87,7.66,9.88,12.33,16.05,18.02,20.53,22.86,25.04,27.79,29.77,31.28,34.72,36.15]
};

// Every pose is evaluated in stage time, including a seek into the held reaction.
// Film time drives lips even when the body holds its pose.
export function recordedMouth(controls,take,time){
  const t=time-take.start;
  const {energy,phones}=take;
  const k=Math.floor(t*24);
  const volume=j=>(energy[j]??0)/100;
  const rms=.18*volume(k-1)+.58*volume(k)+.24*volume(k+1);
  const open=MathUtils.clamp((rms-.025)*1.65,0,1)**.64;
  let seal=0,best=0,vowel="a";
  for(const [ch,a,b] of phones){
    const distance=Math.max(0,a-t,t-b);
    if("mbp".includes(ch)){
      seal=Math.max(seal,1-S(distance,0,.041));
    }else{
      const weight=1-S(distance,0,.09);
      if(weight>best){best=weight;vowel=ch}
    }
  }
  const jaw=open*(1-seal);
  for(const ch of "AIUEO"){
    const match=ch===vowel.toUpperCase();
    controls["bluey.Mouth"+ch]=jaw*(match?(ch==="A"?1:.83):0);
  }
  controls["bluey.MouthA2"]=jaw*(vowel==="a"?.32:.52);
  controls["bluey.MouthWide"]*=.5*jaw;
  controls["bluey.MouthClose"]=seal;
  controls["bluey.Smile"]*=.54*(1-seal);
}

export function performCat(obj, role, script, t, speechTime=t, clock=x=>x) {
  const {info,rest,actor,holder,eyes,profile}=obj;
  const b=role==="bobol", c=role==="cupi", i=role==="ireng";
  const dir=b?1:i?-1:0, phase=b?0:i?1.6:3.2;
  const floor=t>=24.7, sit=t>=31;
  const cue=(a,z)=>S(t,a,z);
  const hold=(a,z,d,e)=>cue(a,z)-cue(d,e);
  const beat=(at,w)=>Math.exp(-(((t-at)/w)**2));
  const cueLine=script.transcript.find(l=>(l.speaker===role || l.wordsByRole?.[role]) && t>=l.start && t<l.end);
  const line=cueLine?.wordsByRole ? {...cueLine,speaker:role,words:cueLine.wordsByRole[role]} : cueLine;
  const nodBase=line?.start!=null ? .086*beat(line.start+.29,.12)-.046*beat(line.start+.56,.17)+.063*beat(line.end-.29,.15) : 0;
  // Accents in seconds relative to the recorded syllables, independent of shot length.
  const pulse=(at,width=.14)=>Math.exp(-(((speechTime-at)/width)**2));
  const accents=b?[6.4,9.62,21.26,24.08,26.81,39.89,40.4,42.77,61.02,62.49]:
    c?[32.89,34.12,36.74,45.97,48.06,50.6,52.42,72.32,75.13]:
    [13.86,16.36,17.83,19.18,28.57,29.07,53.57,54.3,56.04];
  const stress=Math.max(...accents.map(at=>pulse(at,.18)));
  const nod=nodBase*.35+.117*stress-.062*Math.max(...accents.map(at=>pulse(at-.19)));
  const throwTime=releases.filter(r=>r[1]===role).sort((a,b)=>Math.abs(clock(a[0])-speechTime)-Math.abs(clock(b[0])-speechTime))[0];
  const age=speechTime-clock(throwTime[0]),sign=throwTime[2]==="L"?1:-1;
  const pull=S(age,-.4,-.16)-S(age,-.16,-.015);
  const snap=S(age,-.16,0)-S(age,.025,.29);
  const follow=S(age,0,.12)-S(age,.12,.33);
  const recoil=(b?pulse(61.97)+pulse(63.08):i?pulse(60.96)+pulse(63.14):pulse(31.86));
  const wind=b?hold(11.08,12.43,13.17,13.5):0;
  const pitch=b?hold(13.2,13.51,13.82,14.32):0;
  const duck=i?S(speechTime,clock(13.46)+.79,clock(13.46)+1.13)-cue(15.26,16.08):0;
  const shock=hold(14.1,14.45,15.6,17.32);
  const guilt=b?hold(15.9,17.58,22.85,23.7):0;
  const wipe=c?hold(19.84,20.37,20.58,21.12):0;
  const glare=c?hold(16.65,20.36,26.3,29):0;
  const attack=c?beat(23.53,.16)+beat(24.22,.15)+beat(26.91,.17)+beat(28.41,.14):0;
  const panic=i?hold(20.24,22.64,29.27,30.62):0;
  const laugh=cue(b?31.48:i?31.78:32.16,b?31.92:i?32.2:32.62)*(1-.83*hold(34.6,35.02,37.25,37.8));
  const chuckle=laugh*Math.sin(13*speechTime+phase);
  const impact=beat(14.43,.13);
  const startle=beat(30.03+phase*.08,.17);
  const stride=(speechTime-clock(24.7))*12.6;
  const elapsed=speechTime-clock(24.7);
  const run=i&&floor?1-S(elapsed,.73,1.05)+S(elapsed,4.3,4.55)-S(elapsed,4.95,5.32):0;
  const evade=hold(27.12,27.48,28.08,28.55)+hold(29,29.25,29.71,30.19);
  const hopAt=at=>{const u=MathUtils.clamp((speechTime-clock(at))/.68,0,1);return 4*u*(1-u)};
  const hop=b?hopAt(23.62)+hopAt(26.57)+hopAt(28.21):0;
  const crouch=b?beat(23.5,.1)+beat(26.45,.11)+beat(27.32,.1)+beat(28.11,.11)+beat(28.96,.12):0;
  const down=duck*1.06+.39*evade*(i?1:c?.25:0)+.14*crouch;
  const tilt=headFollow(eyes.plan,speechTime,id=>({
    cake:.29*dir,front:0,bobol:-.65,ireng:.65,cupi:.64*dir,
    slice:b?.12:.42*dir,cup:.43*dir
  })[id]??0);
  const lookDown=headFollow(eyes.plan,speechTime,id=>id==="cake"?.25:id==="cup"?.12:id==="cupi"?-.14:c&&id!=="front"?.12:0);
  const breath=.012*Math.sin(2.52*speechTime+phase);
  const blink=Math.max(...blinks[role].map(at=>S(speechTime,clock(at)-.075,clock(at))-S(speechTime,clock(at)+.035,clock(at)+.15)));
  const close=Math.max(blink,duck, startle, laugh*(.94+.06*Math.sin(6*t+phase)),b?.85*hop:0);
  const grin=b?hold(6.18,7.24,14.06,14.36):0;
  const joy=Math.max(laugh,b?hold(23.67,24.36,29.18,29.96):0,1-cue(12.47,14.24));
  const controls={
    "bluey.BrowHappy":joy*(.64+.3*beat(line?.start+.35||0,.31))+.28*grin,
    "bluey.BrowSad":Math.max(guilt,panic,.86*shock),
    "bluey.BrowMad":glare,"bluey.Sad":.43*guilt+.48*glare,
    "bluey.Smile":Math.max(.9*joy,.97*grin,.4*cue(31,31.49),.37*beat(22.04,.46)),
    "bluey.MouthA":.54*panic,"bluey.MouthA2":Math.max(.11*joy,.73*laugh+.21*chuckle,.69*hop),
    "bluey.MouthI":0,"bluey.MouthU":0,"bluey.MouthE":0,
    "bluey.MouthO":Math.max(.8*shock,.36*guilt,.37*startle),
    "bluey.MouthClose":0,"bluey.MouthWide":.48*joy,
    ...sampleLids(role,t,1-close,lids)
  };
  if(c){
    // Lower the brow-side upper lid first, then release into the counterthrow.
    const narrow=hold(18.04,19.71,22.72,23.22);
    for(const side of ["L","R"]){
      controls["bluey.BlinkTop"+side]*=(1-.56*narrow);
      controls["bluey.BlinkBottom"+side]*=(1-.31*narrow);
    }
    const shut=hold(20.10,20.19,20.69,20.79);
    for(const k of ["BlinkTopR","BlinkBottomR","SquntR","KedipBukaR"]) controls["bluey."+k]*=1-shut;
    controls["bluey.LashesKedipR"]=Math.max(shut,controls["bluey.LashesKedipR"]);
  }
  controls["bluey.BrowHappy"]+=stress*(1-glare)*.44;
  controls["bluey.BrowMad"]+=glare*stress*.45;
  controls["bluey.BrowSad"]+=.31*recoil;
  controls["bluey.MouthO"]+=.4*recoil;
  const take=line?.mouths?.[role];
  if(take)recordedMouth(controls,take,speechTime);
  else applySpeechVisemes(controls,line,role,speechTime);
  for(const {mesh,idx,side} of obj.lashes)
    mesh.morphTargetInfluences[idx]=controls["bluey.LashesKedip"+side];
  for(const k in controls) {
    if(!profile.controls[k]) delete controls[k];
    else controls[k]=MathUtils.clamp(controls[k],0,1);
  }
  const lean=.055-.15*pull+.21*snap+.12*follow-.18*recoil+breath+.23*duck+.22*attack+.19*pitch-.15*shock+.24*run*Number(floor)+.1*chuckle;
  const twist=sign*(-.33*pull+.36*snap+.2*follow)+.45*tilt*(1-wipe)-.41*wind+.43*pitch;
  const spine=q(lean,twist,.084*wind-.17*pitch+.116*evade*dir-.12*hop);
  const chest=q(.45*nod,0,0);
  const torso=spine.clone().multiply(chest);
  const rotation={
    Hips:q(),Spine:spine,Chest:chest,
    Head:q(nod+lookDown-.09*wipe-.13*shock-.045*glare+.05*blink-.12*laugh-.15*startle,
      .55*tilt*(1-wipe)+.24*wind-.15*pitch,.115*grin-.125*guilt+.09*glare+.135*wipe+.056*chuckle+.046*Math.sin(t*2.13+phase))
  };
  let x=info.x,y=info.y,z=info.z;
  if(floor) {
    x=b?-1.52+.24*hop:c?-.16:1.92-1.05*S(elapsed,0,1.05)+.6*S(elapsed,4.3,5.32);
    y=0; z=c?-.47:b?.14:.38;
    if(sit){x=-dir*1.38;z=c?.06:.24;}
  }
  holder.position.set(x,y+hop*.66,z);
  const offset=v(sign*(.15*snap-.11*pull)+.08*pitch-.076*wind-.33*duck,-.11*pull-.09*recoil-down-.12*startle-.09*attack+.028*chuckle+(sit?-.49:0),-.33*duck-.09*shock);
  if(floor && run)offset.y+=run*.055*Math.abs(Math.sin(stride));
  const center=rest.Spine.p.clone().add(offset).add(rest.Chest.p.clone().sub(rest.Spine.p).applyQuaternion(spine));
  for(const side of ["L","R"]){
    const s=side==="L"?1:-1;
    const key=n=>n+"."+side;
    const arm=key("UpperArm"),fore=key("Forearm"),hand=key("Hand");
    const base=rest[arm].p.clone().sub(rest.Chest.p).applyQuaternion(torso).add(center);
    const target=v(.44*s,(1.38-y)/info.scale,.68);
    if(floor || duck>.01)target.copy(base).add(v(.1*s,-.45,.25));
    let lift=0;
    if(b && s===1) {
      target.lerp(v(.73,1.46,.55),hold(10.56,11.08,11.21,11.57));
      target.lerp(base.clone().add(v(.23,.27,.38)),wind);
      target.lerp(base.clone().add(v(.39,.12,.36)),pitch);
      lift=wind;
    }
    if(b)target.lerp(v(.49*s,1.81,.52),guilt);
    if(c){
      lift=hold(s===1?20.56:21.22,s===1?21.3:22.04,28.53,29.25);
      target.lerp(base.clone().add(v(.2*s,.22,.44)),lift);
      if(s===-1)target.lerp(v(-.60+.28*cue(20.37,20.86),2.14-.21*cue(20.37,20.86),.95),wipe);
      const thrust=s>0?beat(23.53,.16)+beat(26.91,.17):beat(24.22,.15)+beat(28.41,.14);
      target.lerp(base.clone().add(v(.39*s,.05,.41)),thrust);
    }
    if(i)target.lerp(base.clone().add(v(.21*s,.32,.38)),panic*(1-run*Number(floor)));
    if(floor && run)target.lerp(base.clone().add(v(.08*s,-.24,.47*s*Math.sin(stride)+.06)),run);
    if(hop)target.lerp(base.clone().add(v(.29*s,.52,.21)),hop);
    if(sit)target.copy(center).add(v(.31*s,-.32+.041*chuckle,.5));
    if(s===sign){
      target.lerp(base.clone().add(v(.41*s,.39,-.18)),pull);
      target.lerp(base.clone().add(v(.62*s,.14,.37)),snap);
      target.lerp(base.clone().add(v(.12*s,-.19,.59)),follow);
      lift=Math.max(lift,pull)*(1-snap);
    }else{
      target.lerp(base.clone().add(v(.22*s,-.12,.48)),pull);
      target.lerp(base.clone().add(v(.47*s,-.21,-.19)),snap);
    }
    if(i&&s<0)target.lerp(base.clone().add(v(-.13,.24,.57)),pulse(clock(13.46)+.95,.18));
    const forward=v(.13*s,lift?.53*lift:sit?-.52:-.26,1);
    if(c && s===-1) forward.lerp(v(.22,.86,.43),wipe);
    if(s===sign)forward.lerp(v(.68*s,-.65,.4),Math.max(snap,follow));
    forward.normalize();
    const orientation=new Quaternion().setFromUnitVectors(rest[hand].p.clone().sub(rest[fore].p).normalize(),forward);
    solveTwoBoneIK(rest,rotation,[arm,fore,hand],base,target,v(.85*s,-1,-.32).applyQuaternion(torso),torso,orientation);
    for(const finger of ["Thumb","Index","Middle","Pinky"]){
      rotation[key("Finger"+finger+"1")]=q(-.1-.37*lift);
      rotation[key("Finger"+finger+"2")]=q(-.09-.24*lift);
    }
    rotation[key("Ear")]=q(.07*Math.sin(t*3+s+phase)-.27*shock,0,s*(.06-.23*guilt-.34*glare-.23*panic));
    const foot=rest[key("Foot")].p.clone();
    if(sit)foot.set(.36*s,.17,.56);
    else {
      foot.x+=run*.18*s*Math.sin(stride)*(elapsed<2?-1:1);
      foot.z+=run*.09*s*Math.sin(stride)+hop*.28*s;
      foot.y+=run*.24*Math.max(0,s*Math.cos(stride))+hop*(.29-.11*s);
    }
    solveTwoBoneIK(rest,rotation,[key("Thigh"),key("Shin"),key("Foot")],rest[key("Thigh")].p.clone().add(offset),
      foot,v(.34*s,0,1),q(),q(sit?-1.16:0,.15*s,0));
  }
  for(let n=1;n<=4;n++)rotation["Tail.0"+n]=q(.07*Math.sin(3*t-n*.3),(.12+.15*panic+.1*joy)*Math.sin(4*t-n*.54+phase),0);
  actor.sample({controls,rotations:rotation,hipsOffset:offset.toArray(),gaze:null});
  if(wipe){
    // A shrug brings the fingertips to the frosting without lengthening either bone.
    const shoulder=actor.joints.get("UpperArm.R")[0];
    const finger=actor.joints.get("FingerMiddle2.R")[0];
    const dest=obj.wipeTarget.getWorldPosition(v()).add(v(0,-.025,.064));
    const correction=shoulder.parent.worldToLocal(dest)
      .sub(shoulder.parent.worldToLocal(finger.getWorldPosition(v())));
    shoulder.position.addScaledVector(correction.clampLength(0,.44),wipe);
  }
  actor.scene.updateMatrixWorld(true);
}
