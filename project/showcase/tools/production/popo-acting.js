import { presentPalm } from "./popo-palm.js";
import { Euler, MathUtils, Quaternion, Vector3 } from "three";

const smooth = (x,a,b) => MathUtils.smootherstep(x,a,b);
const bell = (x,center,width) => Math.exp(-(((x-center)/width)**2));
const q = (x,y,z) => new Quaternion().setFromEuler(new Euler(x,y,z));
function poseAt(keys,t) {
  const i = Math.max(1, keys.findIndex(row=>row[0]>=Math.min(t,keys.at(-1)[0])));
  const a=keys[i-1], b=keys[i], u=smooth(t,a[0],b[0]);
  return a.map((v,j)=>v+(b[j]-v)*u);
}

// Orthographic approximation for the silent reading track. Give bilabials
// their own closure and leave real gaps at punctuation.
export function speech(line,t) {
  const shapes = {};
  if (!line) return shapes;
  const chars = line.text.toLowerCase().replace(/[^a-z .,!?]/g,"");
  const position = (t-line.start)/(line.end-line.start)*chars.length-.5;
  const edge = smooth(t-line.start,0,.065)*smooth(line.end-t,0,.09);
  for(let i=0;i<chars.length;i++){
    const c=chars[i], shape = "mbp".includes(c)?"MBP":"aiueo".includes(c)?c.toUpperCase():
      "fv".includes(c)?"FV":"sz".includes(c)?"SZ":"td".includes(c)?"TD":null;
    if (!shape) continue;
    const width = shape==="MBP" ? .86 : 1.12;
    const w = bell(position,i,width)*edge*(shape==="MBP"?1:.72);
    shapes[shape]=Math.max(w,shapes[shape]??0);
  }
  const sum=Object.values(shapes).reduce((a,b)=>a+b,0);
  if(sum>.86) for(const k in shapes) if(k!=="MBP") shapes[k]*=.86/sum;
  return shapes;
}

export function evaluate(scene,t){
  t=MathUtils.clamp(t,0,scene.duration);
  const line=scene.transcript.find(l=>t>=l.start && t<l.end);
  const cut=scene.cuts.findLast(c=>t>=c.start);
  const [,pitch,yaw,tilt,left,right,zoom]=poseAt(scene.poses,t);
  const gaze=poseAt(scene.poses,t+.14).slice(7);
  const pulse=(a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
  const bright=pulse(7.55,8.36,17.9,18.6), shock=pulse(19.99,20.27,22.81,23.43)+.66*pulse(25.3,26.1,26.5,26.99);
  const worry=pulse(22.8,23.45,25.27,26)+pulse(26.55,27.24,35.54,36.16);
  const anger=pulse(35.48,36.26,44.48,45.47), sad=pulse(44.81,46,55.95,56.91);
  const realize=pulse(56.21,56.64,58.34,59.46), relieved=smooth(t,58.16,61.15);
  const calm=1-smooth(t,7.58,8.21), smile=.26*calm+.79*bright+.86*relieved;
  const exhale=pulse(61.36,61.79,62.13,62.84);
  const breath=Math.sin(t*3.1)*.017+worry*.038*Math.sin(t*7.9)-.085*bell(t,61.32,.43)+.08*bell(t,62.17,.5);
  const nod=scene.transcript.reduce((v,l)=>v+bell(t,l.start+.19,.17)-.44*bell(t,l.start+.46,.21),0);
  const controls={"mouth.smile":smile,"mouth.frown":.69*sad+.45*worry+.4*anger,
    "mouth.open":.27*shock+.13*realize,"face.Quiver":.23*sad,"mouth.snarl":.16*anger,
    "face.Smirk.L":.18*calm,"face.NoseTwitch":bell(t,56.48,.14)*.78};
  const rotations={
    Spine:q(.11*sad-.13*shock+.09*anger+breath,yaw*.27,tilt*.3),
    Chest:q(.04*nod+.055*sad-.07*shock+breath*.54,yaw*.2,tilt*.22),
    Head:q(pitch+.042*nod-breath*.53,yaw*.74,tilt*.8)
  };
  for(const side of ["L","R"]){
    const sign=side==="L"?1:-1, strength=sign===1?left:right;
    const blink=Math.max(exhale,...scene.blinks.map(b=>bell(t,b+.009*sign,.078)));
    const open=1-blink;
    const up=(shock+.66*realize)*open;
    Object.assign(controls,{
      ["face.blink."+side]:blink,["face.EyeWide."+side]:up,
      ["face.Squint."+side]:open*(.73*anger+.18*sad),
      ["face.BrowOuterUp."+side]:.64*bright+.65*up+.21*relieved+(sign===1?.19*calm:0),
      ["face.BrowInnerUp."+side]:.85*worry+.94*sad+.3*up,
      ["face.BrowAngry."+side]:.96*anger,
      ["face.BrowDown."+side]:.32*worry,
      ["face.BlushPop."+side]:.58*bright+.31*relieved,
      ["face.PupilDilate."+side]:.74*bright+.32*relieved,
      ["face.LowerLidRaise."+side]:.19*smile*open,
      ["paw.Kepal."+side]:anger*.94,
      ["paw.Buka."+side]:Math.min(1,strength)*(1-anger)
    });
    // Local arm axes include the pronation baked into Popo's bind pose.
    const lift=(x,y,z,a)=>new Quaternion().setFromAxisAngle(new Vector3(sign*x,y,z).normalize(),sign*a);
    const wave=sign===1?pulse(.27,.73,1.42,1.91):0;
    const follow=poseAt(scene.poses,t-.115)[sign===1?4:5];
    // Ease into the donor's open pose without folding the elbow above the shoulder.
    const reach = a => ["r012","r013","r014","r015","r016"].includes(scene.revision) && a > .88 ? .88+.14*Math.tanh((a-.88)/.14) : a;
    rotations["UpperArm."+side]=lift(.239,.133,-.962,1.11*reach(strength)-.1*sad);
    rotations["Forearm."+side]=lift(.816,.365,-.449,(scene.revision === "r010" ? .69 : .85)*reach(follow)+.21*wave);
    rotations["Hand."+side]=lift(.926,.04,-.377,.22*reach(follow)+.55*wave*Math.sin(12*t)+.1*worry*Math.sin(9*t));
    // Open the palm toward the listener as the arm rises. Share the
    // turn across the forearm and wrist, returning to inward palms at rest.
    if (["r009","r010","r011","r012","r013","r014","r015","r016"].includes(scene.revision)) {
      const palmSign = (scene.revision === "r015" || scene.revision === "r016") ? -1 : 1;
      presentPalm(rotations,side,palmSign*smooth(follow,.04,.92)*(1-.85*anger));
    }
    rotations["Ear."+side]=q(-.26*anger,0,-sign*(.47*sad+.22*worry+.29*anger-.08*bright));
    rotations["EarTip."+side]=q(.08*Math.sin(t*3+sign)+.25*bell(t,20.41,.17),0,-sign*.18*sad);
  }
  for(let i=1;i<=4;i++) rotations["Tail.0"+i]=q(.08*Math.sin(2*t-.2*i),.11*Math.sin(t*2.5-.28*i),0);
  return {cut,line,zoom,frame:{controls,rotations,gaze,dialog:speech(line,t),
    spriteSquash:.19*nod-.72*shock+.21*bright+.24*anger+.49*exhale+.15*relieved}};
}
