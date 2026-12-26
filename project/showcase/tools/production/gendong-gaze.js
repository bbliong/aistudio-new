import {Box3, MathUtils, Quaternion, Vector3} from "three";

// Dialogue determines who is listening. Object and reaction beats override the
// conversation only until the next cue. All times are absolute for scrubbing.
export function attentionPlan(script, role) {
  if (script.attention?.[role]) return script.attention[role];
  const dad = role === "bambang";
  const beats = [[0, dad ? "sponge" : "bambang"]];
  let lastSpeaker = dad ? "poncat" : "bambang";
  for (const line of script.transcript) {
    if (line.speaker !== role) lastSpeaker = line.speaker;
    if (line.start < 6 || (line.start >= 18.8 && line.start < 32.5)) continue;
    beats.push([line.start + (role === line.speaker ? -.16 : .12), lastSpeaker]);
  }
  if (dad) beats.push(
    [6.56,"poncat"],[7.04,"sponge"],[7.97,"poncat"],
    [10.15,"sponge"],[11.43,"ireng"],[13.8,"ireng"],[15.46,"poncat"],
    [18.45,"sponge"],[18.85,"below"],[24.54,"toy"],
    [26.36,"ireng"],[26.97,"toy"],[28.15,"ireng"],[30.56,"toy"],
    [31.48,"ireng"],[31.93,"toy"],[32.72,"ireng"],[37.18,"ireng"]
  );
  else beats.push(
    [7.59,"bambang"],[10.38,"sponge"],
    [11.45,"bambang"],[16.03,"bambang"],[17.41,"bambang"],
    [18.91,"bambang"],
    [25.19,"toy"],[27.71,"bambang"],
    [29.25,"toy"],[29.99,"bambang"],[31.95,"toy"],[32.69,"bambang"],
    [35.62,"bambang"]
  );
  if (role === "ireng") beats.push([6.65,"poncat"],[15.64,"poncat"],[20.57,"poncat"],[21.55,"bambang"]);
  return beats.sort((a,b) => a[0]-b[0]).filter((beat,i,list) => !i || beat[1] !== list[i-1][1]);
}

// Ease the larger gesture after the eye dart. Evaluate the cue list rather
// than integrating over playback frames, so seeking keeps the same acting.
export function headFollow(plan, t, weight) {
  let value = weight(plan[0][1]);
  for (const [at,subject] of plan) {
    if (t < at+.14) break;
    value = MathUtils.lerp(value,weight(subject),MathUtils.smootherstep(t,at+.14,at+.47));
  }
  return value;
}

// Measure each eye before parenting the actor to its scaled stage holder.
// Both meshes are bound to Head, but their UV samplers must be independent.
export function bindEyes(actor, eyes, script, role) {
  const head = actor.joints.get("Head")[0];
  const restRotation = head.getWorldQuaternion(new Quaternion());
  if (eyes.length !== 2) throw new Error("Rig mata tidak lengkap untuk " + role);
  const sockets = eyes.map(({mesh,map}) => {
    // Read skinned positions: the exported bind matrix offsets the raw GLB
    // vertices from the evaluated sockets and differs for each character.
    const center = new Box3().setFromObject(mesh,true).getCenter(new Vector3());
    return {map, local:head.worldToLocal(center)};
  });
  return {head,restRotation,sockets,plan:attentionPlan(script,role)};
}

export function eyeOffset(direction) {
  // Positive texture offset moves the painted pupil left/up. Constrain
  // diagonal glances to the oval of the exposed eye, even for rear targets.
  const z = Math.max(.12,direction.z);
  const x = -Math.atan2(direction.x,z) / .88;
  const y = Math.atan2(direction.y,Math.hypot(direction.x,z)) / .68;
  const radius = Math.max(1,Math.hypot(x,y));
  return {x:.046*x/radius,y:.068*y/radius};
}

export function trackEyes(cast, props, time) {
  // Resolve all target poses before solving the first pair. No frame history
  // or camera coordinates enter the solution.
  const points = {...props};
  for (const [role,{eyes}] of Object.entries(cast)) {
    const {head,sockets} = eyes;
    points[role] = head.localToWorld(sockets[0].local.clone().lerp(sockets[1].local,.5));
  }
  if (points.bambang) points.below = points.bambang.clone().add(new Vector3(0,-.85,.32));
  for (const [role,{eyes}] of Object.entries(cast)) {
    const {head,sockets,plan,restRotation} = eyes;
    const inverse = head.getWorldQuaternion(new Quaternion()).invert().premultiply(restRotation);
    const index = plan.findLastIndex(([at]) => time >= at);
    const [start,subject] = plan[index];
    const previous = plan[Math.max(0,index-1)][1];
    const blend = MathUtils.smootherstep(time,start,start+.125);
    for (const {local,map} of sockets) {
      // Partial convergence avoids cross-eyes on a prop held near the nose.
      const origin = head.localToWorld(local.clone()).lerp(points[role],.72);
      const aim = id => eyeOffset(points[id].clone().sub(origin).normalize().applyQuaternion(inverse));
      const from = aim(previous), to = aim(subject);
      map.offset.set(MathUtils.lerp(from.x,to.x,blend),MathUtils.lerp(from.y,to.y,blend));
    }
  }
}
