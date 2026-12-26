import {sampleLids} from "./gendong-lids.js";
import {headFollow} from "./gendong-gaze.js";
import {Euler, MathUtils, Quaternion, Vector3} from "three";
import {speech} from "./popo-acting.js";

const v = (...a) => new Vector3(...a);
const q = (...a) => new Quaternion().setFromEuler(new Euler(...a));
const identity = () => new Quaternion();
const swing = (a, b) => new Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
const S = MathUtils.smootherstep;
const clamp = MathUtils.clamp;
const pulse = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
const sides = ["L", "R"];

export function measure(joints) {
  const rest = {};
  for (const [name, list] of joints) {
    const joint = list[0];
    if (!joint) continue;
    rest[name] = {
      p: joint.getWorldPosition(v()),
      local: joint.quaternion.clone(),
      q: joint.getWorldQuaternion(new Quaternion()),
    };
  }
  return rest;
}

function decomposeTwist(dq, axis) {
  const n = axis.clone().normalize();
  const vPart = new Vector3(dq.x, dq.y, dq.z);
  const proj = n.clone().multiplyScalar(vPart.dot(n));
  const twist = new Quaternion(proj.x, proj.y, proj.z, dq.w);
  if (twist.lengthSq() < 1e-10) return {twist: new Quaternion(), angle: 0};
  twist.normalize();
  if (twist.w < 0) twist.set(-twist.x, -twist.y, -twist.z, -twist.w);
  const angle = 2 * Math.acos(clamp(twist.w, -1, 1));
  const sign = vPart.dot(n) >= 0 ? 1 : -1;
  return {twist, angle: angle * sign};
}

export function solveTwoBoneIK(rest, rot, keys, base, target, pole, parent, end) {
  const [a, b, c] = keys;
  const u = rest[b].p.clone().sub(rest[a].p);
  const w = rest[c].p.clone().sub(rest[b].p);
  const axis = target.clone().sub(base);
  const l = u.length();
  const r = w.length();
  const d = clamp(axis.length(), Math.abs(l - r) + 0.001, l + r - 0.0001);
  if (axis.lengthSq() < 1e-8) axis.set(0, -1, 0);
  else axis.normalize();
  const x = (l * l - r * r + d * d) / (2 * d);
  const orthoPole = pole.clone().addScaledVector(axis, -axis.dot(pole));
  if (orthoPole.lengthSq() < 1e-8) orthoPole.set(0, 0, 1);
  else orthoPole.normalize();
  const first = axis.clone().multiplyScalar(x).addScaledVector(orthoPole, Math.sqrt(Math.max(0, l * l - x * x)));
  const second = axis.clone().multiplyScalar(d).sub(first);
  const upper = swing(u, first);
  let lower = swing(w.clone().applyQuaternion(upper), second).multiply(upper);

  let handEnd = end.clone();
  if (c.startsWith("Hand.") && second.lengthSq() > 1e-8) {
    const fAxis = second.clone().normalize();
    const relWorld = handEnd.clone().multiply(lower.clone().invert()).normalize();
    const {angle} = decomposeTwist(relWorld, fAxis);
    const safeTwist = clamp(angle, -1.25, 1.25);
    const forearmTwist = new Quaternion().setFromAxisAngle(fAxis, safeTwist * 0.7);
    const excessDrop = safeTwist - angle;
    lower = forearmTwist.multiply(lower).normalize();
    if (Math.abs(excessDrop) > 1e-4) {
      handEnd = new Quaternion().setFromAxisAngle(fAxis, excessDrop).multiply(handEnd).normalize();
    }
    const finalRel = handEnd.clone().multiply(lower.clone().invert()).normalize();
    const relAngle = 2 * Math.acos(clamp(Math.abs(finalRel.w), 0, 1));
    if (relAngle > 0.96) {
      handEnd = lower.clone().slerp(handEnd, 0.96 / relAngle).normalize();
    }
  }

  for (const [key, prev, next] of [
    [a, parent, upper],
    [b, upper, lower],
    [c, lower, handEnd],
  ]) {
    const bind = rest[key].q;
    rot[key] = bind.clone().invert().multiply(prev.clone().invert()).multiply(next).multiply(bind).normalize();
  }
  return base.clone().add(first).add(second);
}

function handPose(p, dx, dy, dz, roll, curl, s, restDir) {
  const dir = v(s * dx, dy, dz).normalize();
  const baseDir = restDir ?? v(s, 0, 0);
  const orientation = new Quaternion().setFromAxisAngle(dir, s * roll).multiply(swing(baseDir, dir));
  return {p: v(s * p[0], p[1], p[2]), orientation, curl};
}

export function applySpeechVisemes(controls, line, role, t) {
  if (!line || line.speaker !== role) return;
  // Keep the shot and subtitle clock intact. Use each recorded word's own
  // interval for the mouth so a pause inside a line stays a pause.
  const word = line.words?.find(w => t >= w.start && t < w.end);
  if (line.words && !word) {
    controls["bluey.MouthA2"] *= .18;
    return;
  }
  const vis = speech(word ?? line, t);
  const mbp = clamp(vis.MBP ?? 0, 0, 1);
  if (Object.keys(vis).length === 0) return;
  controls["bluey.Smile"] *= 0.6;
  controls["bluey.MouthA"] = Math.max(controls["bluey.MouthA"], clamp(vis.A ?? 0, 0, 1));
  controls["bluey.MouthI"] = Math.max(controls["bluey.MouthI"], clamp(vis.I ?? 0, 0, 1));
  controls["bluey.MouthU"] = Math.max(controls["bluey.MouthU"], clamp(vis.U ?? 0, 0, 1));
  controls["bluey.MouthE"] = Math.max(controls["bluey.MouthE"], clamp((vis.E ?? 0) + 0.3 * (vis.SZ ?? 0), 0, 1));
  controls["bluey.MouthO"] = Math.max(controls["bluey.MouthO"], clamp(vis.O ?? 0, 0, 1));
  const mid = clamp((vis.TD ?? 0) * 0.45 + (vis.FV ?? 0) * 0.35, 0, 1);
  if (mid > 0.01) controls["bluey.MouthA2"] = Math.max(controls["bluey.MouthA2"], mid);
  if (mbp > 0.02) {
    const keep = 1 - mbp;
    for (const k of ["bluey.MouthA", "bluey.MouthA2", "bluey.MouthI", "bluey.MouthU", "bluey.MouthE", "bluey.MouthO", "bluey.Smile"]) {
      controls[k] *= keep;
    }
    controls["bluey.MouthClose"] = mbp;
  }
}

// Head rolls in radians, independent of the eye target.
const rolls = {
  bambang: [
    [5,0],[6.51,.045],[6.96,-.03],
    [7.94,.07],[9.31,.025],[10.14,-.07],
    [11.42,.04],[12.83,.075],[13.91,-.045],
    [15.43,.085],[16.24,.02],[17.72,-.08],
    [18.49,0],[24.48,-.07],[25.4,.06],
    [26.29,.13],[26.94,.08],[28.12,-.055],
    [29.68,.035],[30.55,.09],[31.44,.03],
    [31.94,-.07],[32.67,.085],[34.51,-.055],
    [35.64,.07],[37.14,.035]
  ],
  ireng: [
    [5,0],[6.18,-.04],[6.63,.08],
    [7.59,-.07],[9.26,.04],[10.38,-.06],
    [11.8,0],[13.29,.09],[14.7,-.065],
    [15.65,.05],[16.04,-.05],[17.48,.08],
    [18.95,-.04],[20.66,.065],[21.54,-.04],
    [23.15,.09],[24.58,-.08],[25.17,.04],
    [26.1,.07],[27.82,0],[29.26,-.07],
    [29.94,.05],[31.94,.02],[32.7,-.05],
    [34.71,.06],[35.55,-.08],[37.2,.03]
  ],
  poncat: [
    [5,0],[5.84,.06],[6.88,-.09],
    [7.32,.07],[8.79,.01],[10.62,-.065],
    [11.32,.045],[13.45,.08],[14.17,-.07],
    [15.87,.02],[17.47,.095],[18.99,0],
    [21.31,-.06],[22.14,.045],[23.57,0],
    [24.64,.08],[26.14,-.04],[27.35,-.075],
    [29.26,.09],[31.38,.01],[32.22,.05],
    [33.18,-.07],[34.75,.04],[36.12,-.09]
  ]
};
const blinks = {
  bambang:[6.89,9.97,11.84,15.22,18.62,26.77,28.03,30.44,32.56,36.72],
  ireng:[5.83,7.52,11.68,15.54,17.83,23.52,26.42,29.83,33.8,37.34],
  poncat:[6.81,8.33,11.13,14.05,17.26,22.04,24.24,27.17,30.85,34.24,36.6]
};
function celebrate(t,...starts) {
  return starts.reduce((h,at) => {
    const u = clamp((t-at)/.49,0,1);
    return h + 4*u*(1-u) - .23*pulse(t,at-.09,.074) - .18*pulse(t,at+.55,.07);
  },0);
}
export function evaluateGendongCharacter(role, script, t, rest, actorWorldPos, plan) {
  const panel = script.panels.find((p) => p.start <= t && t < p.end) ?? script.panels.at(-1);
  const line = (script.transcript ?? []).find((l) => l.speaker === role && l.start <= t && t < l.end) ?? null;
  const pid = panel.id;
  const isSpeaking = line?.speaker === role;

  const breath = 0.012 * Math.sin(t * 2.5 + (role === "ireng" ? 1 : role === "poncat" ? 2 : 0));
  const nod = line ? .072*pulse(t,line.start+.31,.14) - .035*pulse(t,line.start+.59,.17)
    + .055*pulse(t,line.end-.34,.19) : 0;

  let hipsOffset = [0, 0, 0];
  let spineRot = q(breath, 0, 0);
  let chestRot = q(nod * 0.5, 0, 0);
  let headRot = q(nod, 0, 0);
  let tailSpeed = 2.6;
  let tailAmp = 0.14;
  let blinkClosed = false;
  let handSpec = {L: null, R: null};

  const controls = {
    "bluey.BrowHappy": 0,
    "bluey.BrowSad": 0,
    "bluey.BrowMad": 0,
    "bluey.Smile": 0.35,
    "bluey.Sad": 0,
    "bluey.MouthA": 0,
    "bluey.MouthA2": 0,
    "bluey.MouthI": 0,
    "bluey.MouthU": 0,
    "bluey.MouthE": 0,
    "bluey.MouthO": 0,
    "bluey.MouthClose": 0,
    "bluey.MouthWide": 0,
  };

  const autoBlink = Math.max(...blinks[role].map(at=>S(t,at-.075,at)-S(t,at+.035,at+.15)));
  let roll = 0;
  for (const [at,tilt] of rolls[role]) {
    if (at>t) break;
    roll += (tilt-roll)*S(t,at+.12,at+.46);
  }

  if (role === "bambang") {
    // Dad faces slightly left toward the kids (-0.36 rad yaw)
    const faceYaw = -0.34;
    if (pid === "P2") {
      // Leaning slightly, scrubbing counter with sponge in near hand
      const scrub = Math.sin(t * 5.8);
      spineRot = q(0.14 + breath, faceYaw, 0.02 * scrub);
      chestRot = q(0.12, -0.06, 0.03 * scrub);
      headRot = q(0.10 + nod, -0.14, 0.02);
      controls["bluey.BrowSad"] = 0.25;
      controls["bluey.Smile"] = 0.25;
      handSpec.R = [[0.22 + scrub * 0.16, -0.04, 0.62], -0.2, -0.45, 0.9, -0.2, 0.8];
      handSpec.L = [[0.42, -0.08, 0.50], 0.15, -0.5, 0.85, 0.2, 0.3];
    } else if (pid === "P3") {
      // Upright, opens his palms to the kids, negotiating warmly
      spineRot = q(0.02 + breath, faceYaw, 0);
      chestRot = q(0.02 + 0.03 * nod, 0, 0);
      headRot = q(0.10 + nod, -0.30, 0.05 * Math.sin(t * 1.6));
      controls["bluey.BrowSad"] = 0.62;
      controls["bluey.Smile"] = 0.20;
      controls["bluey.MouthO"] = isSpeaking ? 0.12 : 0;
      handSpec.L = [[0.14, 0.02, 0.54], -0.55, 0.25, 0.78, 0.4, 0.5];
      handSpec.R = [[0.14, -0.02, 0.54], -0.55, 0.25, 0.78, -0.4, 0.5];
    } else if (pid === "P4") {
      // Ducks behind wooden counter — only ear tips peek up! Includes 0.5s comedic pause before P5!
      const down = S(t, 18.8, 19.35);
      // Rummage, settle at 24.00, then hold the ear silhouette for exactly 12 frames.
      const search = S(t,19.35,19.8) * (1-S(t,23.42,24));
      hipsOffset = [.29*search*Math.sin((t-19.35)*3.1), -1.88*down-.11*search*Math.sin(4*t)**2, -.97*S(t,18.8,19.065)];
      spineRot = q(0.18 * down, faceYaw, 0);
      headRot = q(0.12 * down, .16*search*Math.sin(t*3), .12*search*Math.sin(t*3.1));
      handSpec.L = [[0.35, -0.35, 0.48], 0.1, -0.8, 0.5, 0.1, 0.6];
      handSpec.R = [[0.35, -0.35, 0.48], -0.1, -0.8, 0.5, -0.1, 0.6];
    } else if (pid === "P5") {
      // Pops right back up holding the tiny baby-carrier toy in right hand!
      const pop = S(t, 24.5, 24.92);
      hipsOffset = [0, -1.88 * (1 - pop), -.97 * (1 - S(t,24.76,25.12))];
      spineRot = q(breath, faceYaw + 0.08 * pop, 0);
      chestRot = q(0.02, -0.04, 0);
      headRot = q(-0.04 + nod, -0.26, -0.05);
      controls["bluey.BrowHappy"] = 0.45;
      controls["bluey.BrowSad"] = 0.45;
      controls["bluey.Smile"] = 0.08;
      controls["bluey.MouthO"] = 0.42;
      handSpec.R = [[0.62, 0.44, 0.56], 0.25, 0.85, 0.45, -0.4, 0.6];
      handSpec.L = [[0.46, -0.035, 0.53], 0.2, -0.5, 0.8, 0.1, 0.2];
    } else if (pid === "P6") {
      // Loving dad smile, gently sets tiny toy back down on table
      const drop = S(t, 31.8, 32.55);
      spineRot = q(0.04 + breath, faceYaw, 0);
      headRot = q(0.05, -0.16, 0.06);
      controls["bluey.BrowHappy"] = 0.85;
      controls["bluey.Smile"] = 0.92;
      controls["bluey.MouthWide"] = 0.28;
      handSpec.R = [
        [0.62 - 0.16 * drop, 0.44 - 0.56 * drop, 0.56],
        0.1,
        0.85 - 1.35 * drop,
        0.55,
        -0.2,
        0.3,
      ];
      handSpec.L = [[0.46, -0.025, 0.54], 0.2, -0.55, 0.82, 0.15, 0.2];
    }
  } else if (role === "ireng") {
    // Older sibling (Bluey role), faces slightly right toward Bambang
    const faceYaw = 0.46;
    if (pid === "P2" || pid === "P3") {
      const leanIn = pid === "P3" && isSpeaking ? 0.12 : 0.08;
      spineRot = q(leanIn + breath, faceYaw, 0);
      headRot = q(-0.04 + nod, 0.16, pid === "P3" ? 0.04 * Math.sin(t * 2.5) : 0);
      controls["bluey.BrowHappy"] = pid === "P3" ? 0.88 : 0.72;
      controls["bluey.Smile"] = 0.85;
      controls["bluey.MouthA2"] = pid === "P3" && isSpeaking ? 0.25 : 0;
      handSpec.L = [[0.36, -0.18, 0.56], -0.15, -0.55, 0.82, 0.2, 0.25];
      handSpec.R = [[0.36, -0.18, 0.56], 0.15, -0.55, 0.82, -0.2, 0.25];
      tailSpeed = 4.2;
    } else if (pid === "P4") {
      // Laughing happily watching dad duck down
      const laugh = Math.sin(t * 7.2);
      spineRot = q(0.10 + 0.02 * laugh, faceYaw, 0);
      headRot = q(-0.06 + 0.04 * laugh, 0.20, 0);
      controls["bluey.BrowHappy"] = 0.92;
      controls["bluey.Smile"] = 1.0;
      controls["bluey.MouthA2"] = 0.48;
      handSpec.L = [[0.38, -0.16, 0.54], -0.1, -0.5, 0.82, 0.1, 0.25];
      handSpec.R = [[0.38, -0.16, 0.54], 0.1, -0.5, 0.82, -0.1, 0.25];
      tailSpeed = 6.5;
      tailAmp = 0.28;
    } else if (pid === "P5") {
      // Proudly pointing right at the tiny toy!
      spineRot = q(0.08 + breath, faceYaw + 0.10, 0);
      headRot = q(-0.08 + nod, 0.22, 0);
      controls["bluey.BrowHappy"] = 0.95;
      controls["bluey.Smile"] = 0.95;
      controls["bluey.MouthA2"] = 0.35;
      handSpec.L = [[0.62, 0.24, 0.72], 0.55, 0.35, 0.78, 0.3, 0.1];
      handSpec.R = [[0.38, -0.16, 0.54], 0.1, -0.5, 0.8, -0.1, 0.25];
      tailSpeed = 5.0;
    } else if (pid === "P6") {
      // Jumping cheerfully with BOTH arms raised high & happy closed eyes!
      const hop = celebrate(t,32.15,33.86,35.78);
      hipsOffset = [0, 0.24 * hop, 0];
      spineRot = q(-0.05 + breath, faceYaw * 0.7, 0);
      headRot = q(-0.10, 0.10, 0.06 * Math.sin(t * 4.5));
      controls["bluey.BrowHappy"] = 1.0;
      controls["bluey.Smile"] = 1.0;
      controls["bluey.MouthA2"] = 0.62;
      blinkClosed = hop > .72;
      handSpec.L = [[0.58, 0.78, 0.42], 0.42, 0.9, 0.25, 0.3, 0.0];
      handSpec.R = [[0.58, 0.78, 0.42], -0.42, 0.9, 0.25, -0.3, 0.0];
      tailSpeed = 8.0;
      tailAmp = 0.32;
    }
  } else {
    // Poncat (Bingo role), smallest sibling, faces right toward Bambang
    const faceYaw = 0.50;
    if (pid === "P2" || pid === "P3") {
      const bounce = pid === "P2" && isSpeaking ? Math.abs(Math.sin(t * 6.0)) * 0.08 : 0;
      hipsOffset = [0, bounce, 0];
      spineRot = q(0.10 + breath, faceYaw, 0);
      headRot = q(-0.06 + nod + (pid === "P3" ? 0.05 * Math.sin(t * 4.8) : 0), 0.18, 0);
      controls["bluey.BrowHappy"] = 0.85;
      controls["bluey.Smile"] = 0.92;
      controls["bluey.MouthA2"] = pid === "P2" && isSpeaking ? 0.32 : 0.15;
      handSpec.L = [[0.36, -0.16, 0.56], -0.15, -0.5, 0.85, 0.2, 0.25];
      handSpec.R = [[0.36, -0.16, 0.56], 0.15, -0.5, 0.85, -0.2, 0.25];
      tailSpeed = 5.4;
      tailAmp = 0.24;
    } else if (pid === "P4") {
      // Crouches slightly, covers mouth with BOTH hands giggling, eyes closed happy!
      const giggle = Math.sin(t * 8.2);
      hipsOffset = [0, -0.10 + 0.02 * giggle, 0];
      spineRot = q(0.14, faceYaw, 0);
      headRot = q(0.02 + 0.03 * giggle, 0.16, 0.05);
      controls["bluey.BrowHappy"] = 1.0;
      controls["bluey.Smile"] = 0.95;
      blinkClosed = t>19.43 && t<20.26;
      handSpec.L = [[0.18, 0.42, 0.56], -0.45, 0.65, 0.58, 0.45, 0.3];
      handSpec.R = [[0.18, 0.42, 0.56], 0.45, 0.65, 0.58, -0.45, 0.3];
      tailSpeed = 7.0;
      tailAmp = 0.28;
    } else if (pid === "P5") {
      spineRot = q(0.08 + breath, faceYaw + 0.08, 0);
      headRot = q(-0.08, 0.22, 0);
      controls["bluey.BrowHappy"] = 0.92;
      controls["bluey.Smile"] = 0.95;
      controls["bluey.MouthA2"] = 0.22;
      handSpec.L = [[0.38, -0.16, 0.54], -0.1, -0.5, 0.85, 0.15, 0.2];
      handSpec.R = [[0.38, -0.16, 0.54], 0.1, -0.5, 0.85, -0.15, 0.2];
      tailSpeed = 5.6;
    } else if (pid === "P6") {
      // Jumping joyfully with BOTH arms raised high!
      const hop = celebrate(t,32.47,34.31,35.24,36.64);
      hipsOffset = [0, 0.28 * hop, 0];
      spineRot = q(-0.05 + breath, faceYaw * 0.75, 0);
      headRot = q(-0.12, 0.12, -0.05 * Math.sin(t * 5.0));
      controls["bluey.BrowHappy"] = 1.0;
      controls["bluey.Smile"] = 1.0;
      controls["bluey.MouthA2"] = 0.70;
      blinkClosed = hop > .72;
      handSpec.L = [[0.56, 0.78, 0.40], 0.45, 0.9, 0.2, 0.3, 0.0];
      handSpec.R = [[0.56, 0.78, 0.40], -0.45, 0.9, 0.2, -0.3, 0.0];
      tailSpeed = 8.4;
      tailAmp = 0.34;
    }
  }

  const dad = role === "bambang";
  // Clear the back edge before descending. Stay a little behind it after
  // the reveal so the bib and free paw cannot pass through the wood.
  if (dad) hipsOffset[2] -= .115*S(t,12,12.39);
  const duck = S(t,18.88,19.52)-S(t,24.54,25.05);
  const toy = S(t,24.55,24.85)-S(t,29.15,29.4);
  if (dad) {
    const focus = 1-S(t,8.08,8.46);
    const lookDown = headFollow(plan,t,id => id === 'toy' || id === 'sponge' || id === 'below' ? 1 : 0);
    headRot.multiply(q(.14*lookDown+.10*focus+.08*toy+.09*(1-focus)*(1-duck)*(1-toy),-.30+.30*lookDown+.075*toy,roll));
    controls["bluey.BrowSad"] *= 1-.45*pulse(t,14.4,.62);
    controls["bluey.BrowHappy"] += .33*pulse(t,8.33,.25)+.35*pulse(t,25.31,.33);
  } else {
    const turn = role === "ireng" ? headFollow(plan,t,id => id === "poncat" ? 1 : 0) : 0;
    headRot.multiply(q(-.10+.30*duck+.14*toy+.13*turn,.14-1.10*turn,roll));
    controls["bluey.BrowHappy"] *= .75+.24*pulse(t,role==="ireng"?16.42:6.44,.4);
  }
  headRot.multiply(q(.05*autoBlink,0,0));
  applySpeechVisemes(controls, line, role, t);

  const open = blinkClosed ? 0 : clamp(1 - autoBlink, 0, 1);
  Object.assign(controls, sampleLids(role,t,open));

  const rot = {
    Hips: identity(),
    Spine: spineRot,
    Chest: chestRot,
    Head: headRot,
  };
  const torso = spineRot.clone().multiply(chestRot);
  const offset = v(...hipsOffset);
  const chest = rest.Spine.p
    .clone()
    .add(offset)
    .add(rest.Chest.p.clone().sub(rest.Spine.p).applyQuaternion(spineRot));

  const wrists = {};
  const armSpanScale = clamp(
    (rest["UpperArm.L"].p.distanceTo(rest["Forearm.L"].p) + rest["Forearm.L"].p.distanceTo(rest["Hand.L"].p)) / 0.62,
    0.75,
    1.35,
  );

  for (const side of sides) {
    const s = side === "L" ? 1 : -1;
    const key = (n) => n + "." + side;
    const restHandDir = rest[key("Hand")].p.clone().sub(rest[key("Forearm")].p).normalize();
    const spec = handSpec[side] ?? [[0.52, -0.34, 0.28], 0.1, -0.9, 0.2, 0.0, 0.2];
    const hp = handPose(spec[0], spec[1], spec[2], spec[3], spec[4], spec[5], s, restHandDir);

    for (const finger of ["Index", "Middle", "Pinky", "Thumb"]) {
      const thumb = finger === "Thumb";
      rot[key("Finger" + finger + "1")] = q(-(thumb ? 0.52 : 1.05) * hp.curl, 0, thumb ? 0.35 * s * hp.curl : 0);
      rot[key("Finger" + finger + "2")] = q(-(thumb ? 0.55 : 0.90) * hp.curl, 0, 0);
    }

    const earTime = role === "bambang" && pid === "P4" ? Math.min(24,t) : t;
    rot[key("Ear")] = q(0.05 * Math.sin(earTime * 2.5 + s), 0, 0.05 * s * (blinkClosed ? -1 : 1));
    rot[key("Shoulder")] = identity();

    const base = rest[key("Shoulder")].p
      .clone()
      .sub(rest.Chest.p)
      .add(rest[key("UpperArm")].p.clone().sub(rest[key("Shoulder")].p))
      .applyQuaternion(torso)
      .add(chest);

    const target = hp.p.clone().multiplyScalar(armSpanScale).applyQuaternion(torso).add(chest);
    if (role === "bambang" && pid === "P2" && side === "L")
      target.set(-.12+.24*Math.sin(t*5.8),1.324,.77);
    if (role === "bambang" && pid === "P2" && side === "R")
      target.set(-.72,1.19,.55);
    if (role === "bambang" && pid === "P3")
      target.set(-.16+.48*s,1.32+.08*pulse(t,s>0?13.2:14.4,.38),.79);
    if (role !== "bambang" && (pid === "P2" || pid === "P3"))
      target.set(.42*s,role === "poncat" ? 1.56 : 1.49,.68);
    if (role === "ireng" && pid === "P3" && side === "L") {
      const pledge = S(t,16.05,16.48) - S(t,18.04,18.55);
      target.lerp(base.clone().add(v(.36,.38+.07*pulse(t,17.93,.13),.48)),pledge);
    }
    if (role === "poncat" && pid === "P4")
      target.set(s*.15, 1.83+.03*Math.sin(t*8.2), .68);
    if (role !== "bambang" && pid === "P6") {
      target.copy(base).add(v(.45*s,.16 + .36*S(hipsOffset[1],-.045,.16)
        + .18*pulse(t,role==="ireng"?32.8:35.8,.8),.36));
      target.lerp(v(.42*s,role === 'poncat' ? 1.56 : 1.49,.68), S(t,36.84,37.58));
    }
    const orientation = torso.clone().multiply(hp.orientation);
    const wLocal = solveTwoBoneIK(
      rest,
      rot,
      [key("UpperArm"), key("Forearm"), key("Hand")],
      base,
      target,
      v(s * 0.85, -1, -0.32).applyQuaternion(torso),
      torso,
      orientation,
    );
    wrists[side] = {
      x: actorWorldPos.x + wLocal.x * actorWorldPos.scale,
      y: wLocal.y * actorWorldPos.scale,
      z: actorWorldPos.z + wLocal.z * actorWorldPos.scale,
    };

    const restFoot = rest[key("Foot")]?.p;
    const footY = restFoot ? restFoot.y : 0.18;
    const footX = restFoot ? Math.abs(restFoot.x) : 0.23;
    const foot = v(s * Math.max(footX, 0.23), footY, 0.04 * s);
    solveTwoBoneIK(
      rest,
      rot,
      [key("Thigh"), key("Shin"), key("Foot")],
      rest[key("Thigh")].p.clone().add(offset),
      foot,
      v(s * 0.44, 0, 1),
      identity(),
      q(0, s * 0.18, 0),
    );
  }

  for (let i = 1; i <= 4; i++) {
    rot["Tail.0" + i] = q(
      0.08 * Math.sin(tailSpeed * t - i * 0.35),
      tailAmp * Math.sin(tailSpeed * t - i * 0.5),
      0,
    );
  }

  return {
    panel,
    line,
    wrists,
    frame: {
      rotations: rot,
      controls,
      gaze: null,
      hipsOffset,
      dialog: null,
      spriteSquash: 0,
    },
  };
}
