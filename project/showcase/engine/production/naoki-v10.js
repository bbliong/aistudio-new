import { Euler, Quaternion, MathUtils } from "three";

// Blender XYZ Euler drivers. Convert from Z-up into the glTF bone frame.
export function gazeRotation({rest, center, left, right, up}, x, y) {
  const [a,b,c] = center.map((v,i)=>MathUtils.lerp(v,(x<0?left:right)[i],Math.abs(x)) + y*(up[i]-v));
  const q = new Quaternion().setFromEuler(new Euler(a,b,c,"ZYX"));
  return new Quaternion(...rest).multiply(new Quaternion(q.x,q.z,-q.y,q.w)).normalize();
}

export function v10Controls(input) {
  const out={...input};
  for(const side of ["L","R"]){
    const set=(name,w)=>{ const k="face."+name+"."+side; out[k]=Math.max(out[k]??0,w); };
    const blink=out["face.blink."+side]??0;
    set("Surprise",out["face.EyeWide"]??0);
    set("Smile",out["face.LidHappy"]??0);
    set("LowerClose",out["face.LowerLidRaise"]??0);
    set("UpperClose",.55*(out["face.LidSad"]??0));
    set("BrowSad",out["mouth.frown"]??0);
    for(const role of ["Surprise","Smile","LowerClose","UpperClose","Squint"]){
      const k="face."+role+"."+side;
      if(out[k]) out[k]*=1-blink;
    }
  }
  if(out["mouth.A"]!=null) out["mouth.open"]=Math.max(out["mouth.open"]??0,out["mouth.A"]);
  if(out["mouth.SZ"]!=null) out["mouth.teeth"]=4*out["mouth.SZ"]*(1-out["mouth.SZ"]);
  for(const k of ["mouth.A","mouth.frown","face.EyeWide","face.LidHappy","face.LidSad","face.LowerLidRaise"]) delete out[k];
  return out;
}

// Facial overlay for the dance preview. Leave the source motion and head rotation intact.
export function danceExpression(t, duration) {
  const arc=(a,b,c,d)=>MathUtils.smootherstep(t,a,b)*(1-MathUtils.smootherstep(t,c,d));
  const blinkAt=u=>1-MathUtils.smootherstep(Math.abs(t-u)*duration,.014,.102);
  const blink=Math.max(blinkAt(.31),blinkAt(.79));
  const grin=arc(.08,.19,.32,.44), laugh=arc(.49,.6,.72,.86);
  return {
    gaze:[.65*arc(.06,.09,.21,.27)-.66*arc(.41,.44,.62,.7),.14*laugh],
    controls:{
      "face.blink.L":blink,"face.blink.R":blink,
      "mouth.smile":.56*(1-laugh)*(1-grin),"face.Smirk.L":.86*grin,
      "face.BrowOuterUp.R":.8*grin,"face.CheekRaise.L":.32+.28*laugh,
      "face.CheekRaise.R":.26+.34*laugh,"mouth.laugh":.82*laugh,
      "face.Smile.L":.42*laugh,"face.Smile.R":.42*laugh,
    },
  };
}
