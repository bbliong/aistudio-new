import { presentPalm } from "./popo-palm.js";
import { Euler, Quaternion, MathUtils, Vector3 } from "three";
import { dancePose } from "./sprite-motion.js";

const q = (x,y,z) => new Quaternion().setFromEuler(new Euler(x,y,z));
// Front-plane axis projected into each pronated r005/r006 bone's bind frame.
const lift = (axis,angle) => new Quaternion().setFromAxisAngle(new Vector3(...axis).normalize(),angle);
const pulse = (t,a,b,c,d) => MathUtils.smootherstep(t,a,b)*(1-MathUtils.smootherstep(t,c,d));

// Both revisions receive the same performance. Only the r006 adapter uses
// squash and derives corrective morphs. All cues are absolute for seeking.
export function palmStudy(t,revision) {
  const a = pulse(t,0,.43,.57,1);
  const rotations = {}, controls = {};
  for (const side of ["L","R"]) {
    const sign = side === "L" ? 1 : -1;
    rotations["UpperArm."+side] = lift([sign*.239,.133,-.962],sign*1.11*a);
    rotations["Forearm."+side] = lift([sign*.816,.365,-.449],sign*.85*a);
    rotations["Hand."+side] = lift([sign*.926,.04,-.377],sign*.22*a);
    controls["paw.Buka."+side] = a;
    if (revision === "r015" || revision === "r016") presentPalm(rotations,side,-a);
    else if (["r009","r010","r011","r012","r013","r014"].includes(revision)) presentPalm(rotations,side,a);
  }
  return {controls, rotations};
}

export function armStudy(t) {
  const angle = 1.68*pulse(t,0,.45,.55,1);
  return { controls:{}, rotations:{
    "UpperArm.L":lift([.239,.133,-.962],angle),
    "UpperArm.R":lift([-.239,.133,-.962],-angle)
  }};
}

export function spriteStudy(t) {
  const s = t*6;
  const glance = pulse(s,.15,.34,1.12,1.41)-.42*pulse(s,1.51,1.72,1.93,2.19);
  const turn = pulse(s,.34,.92,1.6,2.29);
  const surprise = pulse(s,.7,1,1.25,1.7);
  const anticipation = pulse(s,1.39,1.68,1.73,2.1);
  const smile = pulse(s,1.65,2.24,2.55,2.94);
  const laugh = pulse(s,2.52,2.91,3.29,3.66)+.94*pulse(s,3.88,4.14,4.26,4.62);
  const dance = pulse(s,1.69,2.09,4.34,4.85);
  const bounce = Math.sin((s-2.65)*Math.PI*4);
  const wave = pulse(s,4.18,4.79,5.08,5.72);
  const wrist = pulse(s,4.52,4.94,5.17,5.87);
  const breath = Math.sin(2*Math.PI*s/3);
  const blink = pulse(s,1.45,1.55,1.61,1.76)+pulse(s,4.38,4.46,4.52,4.66);
  const controls = { "mouth.smile":smile, "mouth.laugh":laugh*(.93+.07*bounce),
    "mouth.open":.45*surprise, "face.BrowOuterUp.L":.72*turn, "paw.Buka.L":wave,
    "paw.Buka.R":dance*.7, "face.BrowInnerUp.R":.46*surprise,
    "face.Smirk.L":.43*pulse(s,1.74,1.98,2.2,2.49),
    "ear.L":.23*surprise-.16*anticipation+.17*pulse(s,.06,.16,.21,.38),
    "ear.R":-.16*surprise+.14*pulse(s,.14,.26,.31,.47) };
  for (const side of ["L","R"]) {
    controls["face.blink."+side] = blink;
    controls["face.EyeWide."+side] = surprise*.78;
    controls["face.BlushPop."+side] = .65*laugh;
  }
  const rotations = {
      Head:q(.12*anticipation-.09*surprise-.13*laugh*bounce,.32*turn,-.13*smile-.1*wave),
      Chest:q(.12*anticipation-.06*laugh*bounce+.025*breath,.13*turn,-.07*wave),
      "UpperArm.L":lift([.239,.133,-.962],1.24*wave),
      "Forearm.L":lift([.816,.365,-.449],.91*wave),
      "Hand.L":lift([.926,.04,-.377],wrist*(.34+.48*Math.sin(12*s))),
      "UpperArm.R":lift([-.239,.133,-.962],-.26*wave+.28*anticipation),
      "Forearm.R":lift([-.816,.365,-.449],-.29*turn-.22*wave),
      "Hand.R":q(.19*dance*Math.sin(9*s),.18*wave,0),
    };
  const hipsOffset = dancePose(s,rotations,dance,anticipation,turn);
  const spring = dance*Math.sin((s-2.02)*2*Math.PI/.7);
  for (let i=1;i<=4;i++) {
    const lag = s-i*.065;
    rotations["Tail.0"+i] = q(.13*Math.sin(lag*Math.PI*2/3)+.16*dance*Math.sin(9*lag),
      .14*turn,.12*pulse(lag,1.48,1.87,2.3,2.79));
  }
  for(const side of ["L","R"]) {
    const lag = s-(side==="L"?.08:.13);
    rotations["EarTip."+side] = q(.2*dance*Math.sin(9*lag),0,.09*wave);
  }
  return { controls, rotations, hipsOffset, gaze:[.76*glance,.18*surprise],
    spriteSquash:-.74*surprise+.8*anticipation+.16*smile+.48*laugh-.31*spring };
}
