import { FINGER_INK } from "./finger_ink.js";
import { resolveFingerState } from "./finger_rig.js";
import { naokiPerformance } from "./naoki_face.js";

const smooth = (a,b,t) => {
  const x = Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
};

// A manual pose (including all zeroes) wins until the user returns to Auto.
export function handBeat(clip,u,seconds,override) {
  const pulse = (a,b,c,d) => smooth(a,b,u)*(1-smooth(c,d,u));
  const accent = pulse(.05,.28,.72,.96);
  const both = pose => ({L:pose,R:pose});
  if (override) return both(override);
  if (/_47_point$/.test(clip)) return {L:{},R:{Tunjuk:accent}};
  if (/_49_present$/.test(clip)) return {L:{Buka:.86},R:{}};
  if (/_pickup$|_catch$/.test(clip)) {
    const grab = clip.endsWith("_pickup");
    const grip = grab ? smooth(.33,.41,u) : smooth(.16,.24,u);
    const reach = smooth(.03,grab ? .26 : .15,u);
    const pose = {Buka:reach*(1-grip),Genggam:grip};
    return grab ? {L:{},R:pose} : both(pose);
  }
  if (/_book_release$/.test(clip)) {
    const release = smooth(.35,.54,u);
    return both({Genggam:1-release,Buka:release*(1-smooth(.72,.97,u))});
  }
  if (/cradle|carry|lift|swing_child|hug|huddle/.test(clip))
    return both({Genggam:.36+.42*accent});
  if (/run_|chase|sprint|kicks|rub|wash|EX_angry/.test(clip))
    return both({Kepal:.32+.58*accent});
  if (/high_arm|wave|ball_push|pounce|push_chair|touch_shoulder|EX_fear/.test(clip))
    return both({Buka:.55+.42*accent});
  if (/talk|answer|explain|palms|invite/.test(clip)) {
    const swing = Math.sin(seconds*5)*.28;
    return {L:{Buka:accent*(.62+swing)},R:{Buka:accent*(.62-swing)}};
  }
  return both(naokiPerformance(clip,u,seconds).hands);
}

// Two-link IK. Clamp to the reachable annulus and use an outside/down pole
// so the elbow keeps a stable side as the palm approaches the target.
export function solveReach(start,target,pole,a,b) {
  const axis = target.clone().sub(start);
  const distance = Math.min(a+b,Math.max(Math.abs(a-b),axis.length(),1e-6));
  if (axis.lengthSq()<1e-12) axis.set(0,0,1);
  axis.normalize();
  const bend = pole.clone().addScaledVector(axis,-pole.dot(axis));
  if (bend.lengthSq()<1e-10) {
    bend.set(1,0,0);
    if (Math.abs(axis.x)>.9) bend.set(0,-1,0);
    bend.addScaledVector(axis,-bend.dot(axis));
  }
  const along = (a*a-b*b+distance*distance)/(2*distance);
  return {
    elbow:start.clone().addScaledVector(axis,along)
      .addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,a*a-along*along))),
    wrist:start.clone().addScaledVector(axis,distance)
  };
}

// Remove the scan below the sloping cuff. Sample its skinned rim, not the
// wrist joint: the imported joint is offset from the centre of the sleeve.
function splitCuffs(geometry) {
  const p = geometry.attributes.position;
  const index = geometry.index.array;
  const kept = [], rims = {L:new Set(),R:new Set()};
  const below = i => {
    const x = Math.abs(p.getX(i));
    return x>.35 && p.getY(i)<.548+.36*(x-.44);
  };
  for (let i=0;i<index.length;i+=3) {
    const a=index[i], b=index[i+1], c=index[i+2];
    if (!below(a) && !below(b) && !below(c)) kept.push(a,b,c);
    else for (const v of [a,b,c]) if (!below(v)) rims[p.getX(v)>0?"L":"R"].add(v);
  }
  if (!rims.L.size || !rims.R.size) throw Error("Manset Naoki tidak ditemukan");
  geometry.setIndex(kept);
  return rims;
}

export function installNaokiHands(T,body,donor,bones,register) {
  const rims = splitCuffs(body.geometry);
  const hands = {};
  const skin = new T.MeshBasicMaterial({color:new T.Color(.98,.763,.66)});
  const finger = skin.clone();
  finger.onBeforeCompile = shader => {
    shader.vertexShader="varying float facing;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nfacing=abs(normalize(normalMatrix*normal).z);");
    shader.fragmentShader="varying float facing;\n"+shader.fragmentShader.replace("#include <color_fragment>",
      `#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(${FINGER_INK.naokiSide.map(v=>v.toFixed(3)).join(',')}),diffuseColor.rgb,smoothstep(.04,.26,facing));`);
  };
  const down = new T.Vector3(0,-1,0);
  const pos = new T.Vector3();
  for (const side of ["L","R"]) {
    const sign = side==="L"?1:-1;
    const group = new T.Group();
    const joint = bones.get("Hand"+side).bone;
    const bind = body.skeleton.boneInverses[body.skeleton.bones.indexOf(joint)].clone().invert();
    const rest = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(bind));
    const align = new T.Quaternion().setFromUnitVectors(down,new T.Vector3(0,1,0).applyQuaternion(rest));
    const offset = rest.invert().multiply(align);
    donor.traverse(source => {
      if (!source.isMesh || !new RegExp("^(?:Donor)?Tangan(?:_?jari[0-3])?"+side+"$").test(source.name)) return;
      const part = new T.Mesh(source.geometry,source.name.includes("jari") ? finger : skin);
      if (part.material===finger && !part.geometry.attributes.normal) part.geometry.computeVertexNormals();
      // Emphasize the extended index against the rounded palm in silhouette.
      if (source.name.includes("jari1")) {
        part.geometry=source.geometry.clone();
        const tip=part.geometry.morphAttributes.position[source.morphTargetDictionary.Tunjuk];
        const p=part.geometry.attributes.position;
        for (let i=0;i<p.count;i++)
          tip.setY(i,tip.getY(i)-.092*smooth(.575,.40,p.getY(i)));
      }
      part.name = "Naoki_"+source.name;
      const fm = source.name.match(/jari([0-3])/);
      // Fan the finger meshes a little apart in rest pose: donor fingers
      // overlap laterally and merge into one lobe at normal showcase size.
      // Bases stay inside the palm volume, so no joint gap opens up.
      const spread = fm ? [-0.020, -0.010, 0.002, 0.016][+fm[1]] : 0;
      part.position.set(-sign*.3275 + sign*spread,-.626,0);
      if (source.morphTargetDictionary) part.morphTargetDictionary = {...source.morphTargetDictionary};
      group.add(part);
      const fid = fm ? [0.502, 0.514, 0.526, 0.553][+fm[1]] : 0.540;
      register(part, fid);
    });
    if (group.children.length!==5) throw Error("Jari Naoki tidak lengkap: "+side);
    group.scale.setScalar(.56);
    body.add(group);
    hands[side]={group,joint,offset};
  }
  return (clip,u,time,override) => {
    const poses=handBeat(clip,u,time,override);
    body.parent.updateWorldMatrix(true,true);
    const inverse = body.getWorldQuaternion(new T.Quaternion()).invert();
    for (const side of ["L","R"]) {
      const {group,joint,offset}=hands[side];
      group.position.set(0,0,0);
      for (const i of rims[side]) {
        pos.fromBufferAttribute(body.geometry.attributes.position,i);
        group.position.add(body.applyBoneTransform(i,pos));
      }
      group.position.divideScalar(rims[side].size);
      group.quaternion.copy(inverse).multiply(joint.getWorldQuaternion(new T.Quaternion())).multiply(offset);
      const fingerState = resolveFingerState(override);
      for (const mesh of group.children) {
        const dict = mesh.morphTargetDictionary || {};
        if (fingerState && /jari[0-3]/.test(mesh.name)) {
          // Kontrol per jari: morph tiap mesh jari digerakkan sendiri.
          // jari0=ibu jari, jari1=telunjuk, jari2=tengah, jari3=kelingking.
          const name = ["Thumb","Index","Middle","Pinky"][+mesh.name.match(/jari([0-3])/)[1]];
          const { curl, spread } = fingerState[name];
          for (const [key,index] of Object.entries(dict)) mesh.morphTargetInfluences[index]=0;
          if (dict.Kepal !== undefined) mesh.morphTargetInfluences[dict.Kepal]=Math.max(0,Math.min(1,curl));
          if (dict.Buka !== undefined) mesh.morphTargetInfluences[dict.Buka]=Math.max(0,Math.min(1,Math.abs(spread)/14))*(curl<.3?1:0);
        } else {
          for (const [key,index] of Object.entries(dict))
            mesh.morphTargetInfluences[index]=poses[side][key] ?? 0;
        }
      }
    }
    // Follow the actual cuff after the grip closes, including wrist rotation.
    const star = body.props.star;
    if (star.parent) {
      const grip = hands.R.group;
      pos.set(0,-.089,0).applyQuaternion(grip.quaternion).add(grip.position);
      pos.y-=.094;
      pos.x-=.041;
      pos.z-=.036;
      star.position.lerp(pos,smooth(.39,.47,u));
    }
  };
}

// Work in character space so orbit, placement and render scale never change
// the contact. Target coordinates are the centre of the object in metres.
export function contactPose(bones,root,clip,u,target) {
  const pickup = !target && clip.endsWith("_pickup");
  const catchBall = !target && clip.endsWith("_catch");
  const hold = !target && /cradle|lift_from_ball|swing_child|carry_to_prone|chair_to_hug|hug_two_stairs/.test(clip);
  if (!target && !pickup && !catchBall && !hold) return null;
  const local = name => {
    const b = bones.get(name).bone;
    return root.worldToLocal(b.getWorldPosition(b.position.clone()));
  };
  const left = local("UpperArmL"), right = local("UpperArmR");
  const center = left.clone().lerp(right,.5);
  const lateral = left.clone().sub(right);
  lateral.y=0;
  lateral.normalize();
  const up = center.clone().set(0,1,0);
  const front = lateral.clone().cross(up);
  const radius = target?.radius ?? (pickup ? .16 : hold ? .11 : .162);
  const lift = smooth(.41,.79,u);
  const goal = center.clone().addScaledVector(front,.328).addScaledVector(up,-.16);
  if (target) goal.fromArray(target.center);
  else if (pickup) {
    goal.set(-.46,.14,.265).lerp(right.clone().addScaledVector(lateral,-.31)
      .addScaledVector(front,.25).addScaledVector(up,.04),lift);
  } else if (hold) {
    goal.y += -.075+.018*Math.sin(u*Math.PI*2);
    goal.addScaledVector(front,.09);
    if (clip.endsWith("_cradle")) {
      const carry = smooth(.22,.335,u)*(1-smooth(.705,.82,u));
      goal.y=.24+(goal.y-.24)*carry;
      goal.z=.39;
    }
  }
  const arms = {};
  for (const side of ["L","R"]) {
    const sign = side==="L"?1:-1;
    const start = side==="L"?left:right;
    const elbow = local("Forearm"+side);
    const wrist = local("Hand"+side);
    if (pickup && side==="L") continue;
    const open = catchBall ? .16*(1-smooth(.09,.22,u)) : 0;
    const wish = pickup ? goal.clone().addScaledVector(up,.109-.14*lift)
      .addScaledVector(front,-.06).addScaledVector(lateral,.105*lift) :
      goal.clone().addScaledVector(lateral,sign*(radius+(hold ? .028 : .077)+open))
        .addScaledVector(front,hold ? -.09 : -.035).addScaledVector(up,hold ? -.17 : -.106);
    const pole = lateral.clone().multiplyScalar(sign*.75).sub(up).addScaledVector(front,-.3);
    const solved = solveReach(start,wish,pole,start.distanceTo(elbow),elbow.distanceTo(wrist));
    const direction = v => v.transformDirection(root.matrixWorld);
    arms[side] = [
      direction(solved.elbow.clone().sub(start)),
      direction(solved.wrist.clone().sub(solved.elbow)),
      direction(pickup ? up.clone().negate().lerp(lateral.clone().negate(),lift) :
        front.clone().addScaledVector(lateral,-sign*.9).addScaledVector(up,hold ? .48 : .03))
    ];
  }
  const prop = goal.clone();
  if (catchBall && !target) {
    const flight=1-smooth(.02,.21,u);
    prop.addScaledVector(front,flight*.54).addScaledVector(up,flight*.55);
    prop.addScaledVector(lateral,flight*.5);
  }
  const kind=pickup ? "star" : hold ? "partner" : !target || target.showBall ? "ball" : null;
  return {arms,prop,radius,kind,
    mix:target || catchBall ? 1 : pickup ? smooth(0,.32,u) : smooth(0,.2,u)*(1-smooth(.82,1,u))};
}
