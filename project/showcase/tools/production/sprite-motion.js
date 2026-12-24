import { Quaternion, Vector3, MathUtils } from "three";
import { cycle } from "./sprite-dance.js";

// Periodic cubic interpolation with a small symmetric filter for the 24 fps keys.
function landmarks(frame) {
  const i = Math.floor(frame), u = frame-i;
  const at = n => filtered[MathUtils.euclideanModulo(i+n,cycle.length)];
  const [a,b,c,d,e,f] = [-2,-1,0,1,2,3].map(at);
  return c.map((v,j) => {
    const p = .16*a[j]+.68*b[j]+.16*v, q = .16*b[j]+.68*v+.16*d[j];
    const r = .16*v+.68*d[j]+.16*e[j], s = .16*d[j]+.68*e[j]+.16*f[j];
    return q+.5*u*((r-p)+u*((2*p-5*q+4*r-s)+u*(3*(q-r)+s-p)));
  });
}

// Spread the source's one-frame impact poses over neighbouring frames before
// solving the shorter legs. Wrap the filter across the seam of the cycle.
const filtered = cycle.map((row,i) => row.map((_,j) => {
  const sigma = [0,5,12].includes(j) ? 1.45 : 1.12;
  let sum = 0, total = 0;
  for (let k=-4;k<=4;k++) {
    const weight = Math.exp(-.5*(k/sigma)**2);
    sum += weight*cycle[(i+k+cycle.length)%cycle.length][j];
    total += weight;
  }
  return sum/total;
}));

const vec = (...xyz) => new Vector3(...xyz);
const up = vec(0,1,0);
// World-space bind quaternions shared by Popo r005 and r006, mirrored on X.
const bind = (x,y,z,w,sign) => new Quaternion(x,sign*y,sign*z,w).normalize();
const aim = (rest,dir) => new Quaternion().setFromUnitVectors(up.clone().applyQuaternion(rest),dir.normalize());
function local(rest,parentDelta,delta) {
  return rest.clone().invert().multiply(parentDelta.clone().invert()).multiply(delta).multiply(rest).normalize();
}

// Keep the supporting ankle in place. Solve a forward-facing knee on Popo's
// own leg lengths and cancel the accumulated ankle rotation.
function leg(rot,side,sign,shift,height,lift) {
  const thigh = bind(.9929449,.0652131,.0652126,.0745316,sign);
  const shin = bind(.9963685,0,0,-.0851456,sign);
  const foot = bind(.035815,-.7061991,-.7061992,-.0358171,sign);
  const a = .28050235, b = .25875184;
  const ankle = vec(.0336*sign-shift,lift-height-.53,0);
  const dist = ankle.length(), dir = ankle.clone().normalize();
  const along = (dist*dist+a*a-b*b)/(2*dist);
  const pole = vec(.0336*sign,-.275,.0439);
  // Use the bind knee pole projected perpendicular to the rest ankle.
  const restDir = vec(.0336*sign,-.53,0).normalize();
  pole.addScaledVector(restDir,-pole.dot(restDir));
  pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  const knee = dir.multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
  const upper = aim(thigh,knee.clone()), lower = aim(shin,ankle.sub(knee));
  rot["Thigh."+side] = local(thigh,new Quaternion(),upper);
  rot["Shin."+side] = local(shin,upper,lower);
  rot["Foot."+side] = local(foot,lower,new Quaternion());
}

export function dancePose(s,rot,weight,anticipation,turn) {
  const frame = (s-1.86)*20;
  const data = landmarks(frame);
  const lift = i => Math.max(0,data[i]-13)*.010*weight;
  const left = lift(5), right = lift(12);
  const shift = weight*.125*Math.tanh((left-right)*6)-.047*turn;
  const dip = .029+.077*MathUtils.smootherstep(38-data[0],0,13);
  // Rounded minimum prevents an abrupt change of velocity as support switches.
  const air = .5*(left+right-Math.hypot(left-right,.048*weight))+.024*weight;
  const height = air-dip*weight-.085*anticipation-.012*turn;
  const tilt = -data[1]*.016*weight;
  rot.Spine = new Quaternion().setFromAxisAngle(vec(0,0,1),tilt);
  const chest = rot.Spine.clone().multiply(rot.Chest);
  for (const [side,sign,index,h] of [["L",1,6,left],["R",-1,13,right]]) {
    leg(rot,side,sign,shift,height,h);
    const upper = bind(-.9631953,-.2307692,-.1327687,-.0370551,sign);
    const fore = bind(-.8304385,-.1865482,-.5145099,-.1041707,sign);
    const direction = j => vec(data[j],data[j+1],data[j+2]).applyQuaternion(chest.clone().invert());
    const arm = aim(upper,direction(index));
    const elbow = aim(fore,direction(index+3));
    rot["UpperArm."+side].slerp(local(upper,new Quaternion(),arm),weight);
    rot["Forearm."+side].slerp(local(fore,arm,elbow),weight);
  }
  const delay = landmarks(frame-1.6);
  rot.Head.premultiply(new Quaternion().setFromAxisAngle(vec(0,0,1),-tilt-delay[3]*weight));
  rot.Head.multiply(new Quaternion().setFromAxisAngle(vec(1,0,0),delay[2]*weight));
  return [shift,height,0];
}
