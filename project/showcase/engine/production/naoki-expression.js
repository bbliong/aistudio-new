import { Euler, Quaternion, MathUtils } from "three";

const turn = (x,y,z) => new Quaternion().setFromEuler(new Euler(x,y,z));

export const beats = [
  [0,"Netral"], [.55,"Melirik"], [1.16,"Alis naik sebelah"], [1.96,"Menyadari sesuatu"],
  [2.84,"Senyum kecil"], [3.65,"Senyum jahil"], [4.5,"Menyipit"], [5.25,"Tertawa"], [6.98,"Tenang"],
];

export function expressionFrame(progress, transition) {
  const t = progress * 8;
  const arc = (a,b,c,d) => MathUtils.smootherstep(t,a,b)*(1-MathUtils.smootherstep(t,c,d));
  const glance = arc(.55,.72,1.95,2.22);
  const brow = arc(1.16,1.42,1.98,2.43);
  const surprise = arc(1.96,2.15,2.42,2.83);
  const smile = arc(2.84,3.43,4.7,5.3);
  const mischief = arc(3.65,4.12,4.92,5.38);
  const squint = arc(4.5,4.88,5.14,5.52);
  const laugh = arc(5.25,5.61,6.74,7.27);
  const pulse = Math.sin((t-5.44)*14);
  const look = arc(1.46,1.88,1.99,2.34);
  const lean = arc(1.78,2.08,2.18,2.54);
  const blink = arc(7.58,7.68,7.7,7.84);
  const grin = arc(3.65,4.12,5.06,5.25);
  const lift = arc(5.36,5.76,6.71,7.52);
  return {
    ...(transition && t>5.06 && t<7.54 ? {
      clip:transition.index,
      time:transition.duration*(t-5.06)/2.48,
    } : {}),
    gaze:[glance,0],
    controls:{
      "face.BrowLift.L":Math.max(brow,.88*surprise), "face.BrowOuterUp.L":brow, "face.BrowDrop.R":.68*brow*(1-surprise), "face.BrowLift.R":.95*surprise,
      "face.BrowInnerUp.L":.45*surprise, "face.EyeWide":.7*surprise,
      "mouth.smile":smile*(.8-.55*grin+.54*squint), "face.Smirk.L":grin*(1-.82*squint),
      "face.BrowOuterUp.R":.93*mischief, "face.BrowDrop.L":.55*mischief,
      "face.Squint.L":.56*squint, "face.Squint.R":.46*squint,
      "face.CheekRaise.L":.55*smile+.62*laugh,"face.CheekRaise.R":.32*smile+.62*laugh,
      ...(transition ? {"face.Blush":.68*lift} : {
        "mouth.laugh":laugh*(.88+.12*pulse),
        "face.Smile.L":.24*smile+.7*laugh,"face.Smile.R":.12*smile+.7*laugh,
      }),
      "face.blink.L":blink, "face.blink.R":blink,
    },
    rotations:{
      Head:turn(-.045*surprise-.08*lift+.065*pulse*laugh,.23*look,-.13*brow+.13*mischief),
      Spine2:turn(.1*lean-.08*lift+.046*lift*Math.sin((t-5.54)*14),.12*lean,-.065*mischief),
      "UpperArm.L":turn(-.16*lift,0,.13*lift),"UpperArm.R":turn(-.16*lift,0,-.13*lift),
    }
  };
}

export function expressionStudy(clips, single=false) {
  const transition=clips.find(c=>c.name==="Senyum ke Jahil Asli");
  if (!transition && !single) throw new Error("Klip Jahil asli tidak ditemukan");
  return {name:"Naoki · 9 tahap ekspresi", duration:8, beats, frame:t=>expressionFrame(t,transition)};
}
