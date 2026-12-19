import { Quaternion, Vector3, Euler } from "three";

const q = () => new Quaternion();
const vec = (x, y, z) => new Vector3(x, y, z);
const up = vec(0, 1, 0);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const delta = (b) => (b ? b.wq.clone().multiply(b.rest.clone().invert()).normalize() : q());
const relative = (a, b) => a.clone().invert().multiply(b);
const limited = (r, max, gain = 1) => q().slerp(r, Math.min(gain, max / Math.max(0.00001, r.angleTo(q()))));
const turn = (x, y, z) => q().setFromEuler(new Euler(x, y, z, "YXZ"));
const direction = (b) => up.clone().applyQuaternion(b.wq);
const sides = ["L", "R"];

// Rows give the trunk, head, two forelimb segments, two hindlimb segments and tail.
const layouts = {
  human: "pelvis spine_03 head upperarm lowerarm thigh calf -",
  bird: "hips spine_3 head wing_1 wing_3 UpperLeg LowerLeg tail_",
  dragon: "hips spine_4 head front_leg front_ankle back_leg back_ankle tail_",
  horse: "hips ribcage_front head front_leg_upper front_leg_lower back_leg_upper back_leg_lower tail_",
  kaiju: "hips spine_3 head front_leg_upper front_leg_lower back_leg_upper back_leg_lower tail_",
  shark: "pelvis neck head front_fin_0 front_fin_2 back_fin_0 back_fin_2 tail_",
  snake: "tail07 neck head - - - - tail",
  spider: "hips spine_2 head leg_a_1 leg_a_2 leg_d_1 leg_d_2 tail_",
};

function mappedBones({ rig, species }) {
  const src = rig.bones;
  if (!species) return src;
  const [hips, chest, head, arm, lower, leg, shin, tail] = layouts[species].split(" ");
  const b = { Hips: src[hips], Chest: src[chest] || src[hips], Head: src[head] };
  for (const side of sides) {
    const suffix = "_" + (species === "bird" ? side : side.toLowerCase());
    for (const [to, from] of Object.entries({
      UpperArm: arm,
      Forearm: lower,
      Thigh: leg,
      Shin: shin,
      Foot: "foot",
      Hand: "hand",
      Ear: "ear_1",
    })) {
      b[to + "." + side] = src[from + suffix];
    }
  }
  for (let i = 1; i <= 3; i++) b["Tail.0" + i] = src[tail + (species === "snake" ? 8 + i * 3 : i)];
  return b;
}

function expression(r, item, time, phase, scale = 1) {
  const index = Math.round(time * 12);
  const read = (a) => a?.[Math.min(a.length - 1, index)] || 0;
  const sem = (name) => read(item.face?.sem?.[name]);
  const mouth = (name) => read(item.face?.mouth?.[name]);
  const peak = Math.min(1, Math.sin(Math.PI * phase) ** 2 * 1.65);
  const emotion = item.name.startsWith("EX_") ? item.name.slice(3) : "";
  const mood = (name) => (name === emotion ? peak : 0);
  const laugh = Math.max(sem("MoodLaugh"), mood("laugh"), mouth("Laugh"));
  const angry = Math.max(sem("BrowMad"), mood("angry"), sem("MoodAngry"));
  const sad = Math.max(sem("BrowSad"), mood("cry"), sem("MoodCry"), mouth("Frown"));
  const fear = Math.max(mood("fear"), sem("MoodFear"));
  const shy = Math.max(mood("shy"), sem("MoodShy"));
  const happy = Math.max(sem("BrowHappy"), laugh * 0.85, mouth("Grin") * 0.5);
  const talk = /talk|bicara|explain|singing|jaw|speak|bark|howl|roar/i.test(item.name)
    ? (0.44 + 0.46 * Math.sin(19 * time) ** 2) * Math.sin(phase * Math.PI) ** 0.4
    : 0;
  const quiver = Math.max(mouth("Quiver"), mood("cry") * 0.65) * (0.65 + 0.35 * Math.abs(Math.sin(time * 16)));
  const opening = Math.max(
    talk,
    mouth("Jaw Open"),
    mouth("Grin") * 0.72,
    mouth("Snarl") * 0.62,
    mouth("Mouth A"),
    mouth("Mouth O"),
    mouth("Mouth U") * 0.71,
    mouth("Mouth E") * 0.7,
    laugh,
    fear * 0.85,
    angry * 0.34,
    quiver,
  );
  const openClamp = clamp(opening);
  if (openClamp > 0.03) {
    r.Jaw.p.z += (0.018 + 0.016 * openClamp) * scale;
  }
  for (const side of sides) {
    const sign = side === "L" ? 1 : -1;
    const blink = clamp(1 - Math.abs(((time + 1.8) % 3.57) - 2.93) / 0.115);
    const closedAmt = Math.max(
      blink * (1 - fear * 0.85),
      sem("Blink" + side),
      sem("Lid" + side),
      sem("Squint" + side) * 0.55,
      sem("SmileEyes"),
      mood("cry") * 0.56,
      laugh * 0.96,
      angry * 0.42,
      shy * 0.16,
    );
    r["Lid." + side].p.z += 0.032 * scale * clamp(closedAmt);
    const lidTilt = 0.28 * angry - 0.22 * Math.max(mood("cry"), sad * 0.6);
    if (Math.abs(lidTilt) > 0.01) {
      r["Lid." + side].q.multiply(turn(0, 0, sign * clamp(lidTilt, -0.35, 0.35)));
    }
    const browAngle =
      0.38 * angry -
      0.34 * sad -
      0.30 * fear -
      0.18 * shy -
      0.15 * happy;
    r["Brow." + side].q.multiply(turn(0, 0, sign * clamp(browAngle, -0.45, 0.45)));
    r["Brow." + side].p.y += (0.034 * fear + 0.022 * happy + 0.014 * mood("cry") - 0.024 * angry) * scale;
  }
}

export function sampleFaceExtras(item, times) {
  const emotion = item.name.startsWith("EX_") ? item.name.slice(3) : "";
  const hasSemGaze = Boolean(item.face?.sem?.GazeX?.length || item.face?.sem?.GazeY?.length);
  const hasMouth = Boolean(item.face?.mouth && Object.keys(item.face.mouth).length);
  if (!emotion && !hasSemGaze && !hasMouth) return null;

  const duration = times.at(-1) || 1;
  const gaze = [];
  const mouth = [];
  let maxGaze = 0;
  let hasMouthShape = false;

  for (const time of times) {
    const phase = time / duration;
    const index = Math.round(time * 12);
    const read = (a) => a?.[Math.min(a.length - 1, index)] || 0;
    const sem = (name) => read(item.face?.sem?.[name]);
    const m = (name) => read(item.face?.mouth?.[name]);
    const peak = Math.min(1, Math.sin(Math.PI * phase) ** 2 * 1.65);

    let gx = sem("GazeX") * 0.028;
    let gy = sem("GazeY") * 0.024;
    if (emotion === "cry") gy -= 0.022 * peak;
    else if (emotion === "fear") {
      gx += 0.020 * Math.sin(time * 3.8) * peak;
      gy += 0.012 * peak;
    } else if (emotion === "shy") {
      gx -= 0.026 * peak;
      gy -= 0.016 * peak;
    } else if (emotion === "angry") {
      gy += 0.008 * peak;
    }
    maxGaze = Math.max(maxGaze, Math.abs(gx), Math.abs(gy));
    gaze.push(Number(gx.toFixed(4)), Number(gy.toFixed(4)));

    const round = Math.max(m("Mouth O"), m("Mouth U") * 0.85, emotion === "fear" ? peak * 0.9 : 0);
    const wide = Math.max(m("Mouth E"), m("Grin"), m("Laugh"), emotion === "laugh" ? peak : 0);
    const sx = 1.0 - 0.34 * clamp(round) + 0.18 * clamp(wide) * (1 - clamp(round));
    if (Math.abs(sx - 1.0) > 0.03) hasMouthShape = true;
    mouth.push(Number(sx.toFixed(3)));
  }

  const out = {};
  if (maxGaze > 0.002) out.gaze = gaze;
  if (hasMouthShape) out.mouthX = mouth;
  return Object.keys(out).length ? out : null;
}

function world(b, offset) {
  b.wq.copy(offset).multiply(b.rest).normalize();
  b.q.copy(b.wq);
  if (b.parent) b.q.premultiply(b.parent.wq.clone().invert());
}

function swing(b, dir, parentDelta, max) {
  const basis = up.clone().applyQuaternion(b.rest);
  const swing = q().setFromUnitVectors(basis, dir.clone().normalize());
  world(b, parentDelta.clone().multiply(limited(swing, max)));
}

// The biped's head is a wide ellipsoid around the neck pivot; its arms are
// short, so raised paws would otherwise fold through the cheeks/chin. Swing
// any arm that penetrates the head outward until paw and limb segments clear.
const headCentre = vec(0, 0.288, 0.052);
const headRadius = vec(0.36, 0.33, 0.285);
const pawClear = 1.22;
const limbClear = 1.06;

function clearArms(r, target, s = 1) {
  target.fk();
  const toHead = r.Head.wq.clone().invert();
  const centre = r.Head.wp.clone().add(headCentre.clone().multiplyScalar(s).applyQuaternion(r.Head.wq));
  const scale = vec(1 / (headRadius.x * s), 1 / (headRadius.y * s), 1 / (headRadius.z * s));
  const local = (p) => p.clone().sub(centre).applyQuaternion(toHead).multiply(scale);
  const segment = (a, b) => {
    const ab = b.clone().sub(a);
    const len = ab.lengthSq();
    const t = len > 1e-9 ? clamp(-a.dot(ab) / len) : 0;
    return a.clone().addScaledVector(ab, t).length();
  };
  const axes = [vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1)];
  const step = 0.09;
  for (const side of sides) {
    const upper = r["UpperArm." + side],
      forearm = r["Forearm." + side],
      hand = r["Hand." + side];
    const shoulder = upper.wp.clone();
    const base = local(shoulder),
      arm = forearm.wp.clone().sub(shoulder),
      paw = hand.wp.clone().sub(shoulder);
    const score = (rot) => {
      const elbow = local(shoulder.clone().add(arm.clone().applyQuaternion(rot)));
      const tip = local(shoulder.clone().add(paw.clone().applyQuaternion(rot)));
      return Math.min(tip.length() / pawClear, segment(base, elbow) / limbClear, segment(elbow, tip) / limbClear);
    };
    let total = q(),
      best = score(total);
    if (best >= 1) continue;
    const start = best;
    for (let i = 0; i < 28 && best < 1; i++) {
      let pick = null,
        pickScore = best;
      for (const axis of axes) {
        for (const dir of [1, -1]) {
          const trial = q().setFromAxisAngle(axis, dir * step).multiply(total);
          const value = score(trial);
          if (value > pickScore + 1e-4) {
            pick = trial;
            pickScore = value;
          }
        }
      }
      if (!pick) break;
      total = pick;
      best = pickScore;
    }
    if (best <= start + 1e-4) continue;
    const parent = upper.parent;
    upper.q.premultiply(parent.wq.clone().invert().multiply(total).multiply(parent.wq));
  }
}

export function mapper(item, target, feet) {
  const src = mappedBones(item),
    r = target.bones;
  const quad = feet === 4;
  const animal = item.species && item.species !== "human";
  const locomotion = /walk|trot|run|crawl|sprint|catwalk|jog|chase|sneak|gallop|stairs/i.test(item.name);
  const flying =
    /jump|lompat|loncat|hop|leap|pounce|flip|tumbling|float|fly|glide|levitate|take-off|land|burpee/i.test(
      item.name,
    );
  const first = src.Hips.wp.clone();
  const height = Math.max(0.38, Math.abs(src.Hips.origin.y));
  const diff = (b) => relative(delta(src.Hips), delta(b));
  const length = (b) => b.wp.y - b.origin.y;
  const stance = Math.min(...sides.map((side) => src["Foot." + side]?.wp.y ?? first.y));
  const nonHuman = animal || item.name.startsWith("Fox_");
  const somersault = /flip|roll|tumbling/i.test(item.name);
  const s = Math.max(0.25, Math.abs(r.Head.origin.y) / 0.637);
  const previous = new Map();
  return (time, phase) => {
    for (const b of target.order) {
      b.p.copy(b.pos);
      b.q.copy(b.rot);
      b.wq.copy(b.rest);
    }
    const hip = delta(src.Hips);
    // A small horizontal shift keeps hip accents while the root stays on the preview stage.
    const drift = src.Hips.wp
      .clone()
      .sub(first)
      .multiplyScalar(0.32 / height);
    r.Root.p.x = 0.105 * s * Math.tanh(drift.x / 0.16);
    r.Root.p.z = 0.085 * s * Math.tanh(drift.z / 0.16);
    const euler = new Euler().setFromQuaternion(hip, "YXZ");
    const yaw = turn(0, euler.y, 0);
    const pelvis = somersault
      ? hip
      : turn(
          clamp(euler.x * (quad ? 0.48 : 0.89), -0.98, 1.15),
          euler.y,
          clamp(euler.z * (quad ? 0.55 : 0.86), -1.26, 1.26),
        );
    world(r.Hips, pelvis);
    const chest = pelvis.clone().multiply(limited(diff(src.Chest), quad ? 0.49 : 0.77, quad ? 0.58 : 0.88));
    world(r.Chest, chest);
    const head = chest.clone().multiply(limited(relative(delta(src.Chest), delta(src.Head)), 0.77, 0.94));
    world(r.Head, head);
    const bodySpace = delta(src.Chest).invert();
    for (const side of sides) {
      const sign = side === "L" ? 1 : -1;
      const at = (name) => src[name + "." + side];
      const to = (name) => r[name + "." + side];
      const aim = (name, frame) => {
        const bone = at(name);
        if (!bone) return vec(0, -1, 0);
        if (animal) return up.clone().applyQuaternion(to(name).rest).applyQuaternion(diff(bone));
        return direction(bone).applyQuaternion(frame);
      };
      const legs = ["Thigh", "Shin"].map((name) => aim(name, hip.clone().invert()));
      for (const [i, name] of ["Thigh", "Shin"].entries()) {
        const dir = legs[i];
        dir.x = sign * clamp(sign * dir.x, -0.24, 0.8);
        if (quad) dir.lerp(up.clone().applyQuaternion(to(name).rest), 0.39);
        swing(to(name), dir, pelvis, i ? 1.29 : 1.46);
      }
      const ankle = at("Foot");
      const ankleRot = ankle ? limited(relative(yaw, delta(ankle)), 0.74, 0.66) : q();
      world(to("Foot"), (somersault ? pelvis : yaw).clone().multiply(ankleRot));
      const shoulder = quad ? pelvis : chest;
      for (const [i, name] of ["UpperArm", "Forearm"].entries()) {
        const dir = aim(name, bodySpace);
        if (quad) {
          const neutral = up.clone().applyQuaternion(to(name).rest);
          if (locomotion && !nonHuman) {
            const hind = src[(i ? "Shin." : "Thigh.") + (side === "L" ? "R" : "L")];
            if (hind) dir.copy(direction(hind)).applyQuaternion(hip.clone().invert());
          }
          dir.x = sign * clamp(sign * dir.x, -0.22, 0.8);
          dir.lerp(neutral, locomotion ? 0.28 : 0.39);
        } else {
          // Keep the short upper arm clear of the wide chest.
          const down = clamp(-dir.y);
          const out = i ? -0.48 : 0.22 + 0.19 * down - 0.19 * clamp(dir.z);
          if (dir.x * sign < out) {
            dir.z = Math.max(dir.z, 0.2 + (out - dir.x * sign) * 0.56);
            dir.x = sign * out;
          }
        }
        swing(to(name), dir, shoulder, quad ? 1.21 : i ? 2.44 : 2.31);
      }
      const wrist = at("Hand");
      const hand = relative(to("Forearm").rest, to("Hand").rest);
      to("Hand").q.copy(hand);
      if (wrist && at("Forearm")) {
        const bend = limited(relative(delta(at("Forearm")), delta(wrist)), 0.52, 0.36);
        to("Hand").q.multiply(bend);
      }
      const ear = at("Ear");
      const twitch = 0.038 * Math.sin(time * 5 + sign);
      const earDelta = ear ? limited(relative(delta(src.Head), delta(ear)), 0.43, 0.64) : q();
      world(
        to("Ear"),
        head
          .clone()
          .multiply(earDelta)
          .multiply(turn(0, 0, sign * twitch)),
      );
    }
    if (!quad) clearArms(r, target, s);
    for (let i = 1; i <= 3; i++) {
      const tail = src["Tail.0" + i];
      const wave = Math.sin(4 * time - i * 0.62);
      const offset = tail
        ? limited(diff(tail), 0.68, 0.51)
        : turn(0.08 * wave, 0.11 * i * wave, 0.085 * i * wave);
      world(r["Tail" + i], pelvis.clone().multiply(offset));
    }
    expression(r, item, time, phase, s);
    // Limit discontinuities when a limb crosses the antipode of its bind axis.
    for (const b of target.order) {
      const last = previous.get(b);
      if (last) {
        last.rotateTowards(b.q, b === r.Hips && somersault ? 1.5 : 0.94);
        b.q.copy(last);
      } else previous.set(b, b.q.clone());
    }
    target.fk();
    // Balance the nearest front and rear paw around the hips, without
    // levelling intentional aerial rotations or a rear-up on the hind legs.
    if (quad && !somersault && !/rear|death|fall|sleep|lay-|sit|duduk/i.test(item.name)) {
      const contact = (part) => Math.min(...sides.map((side) => r[part + "." + side].wp.y));
      const pitch = clamp(Math.atan2(contact("Hand") - contact("Foot"), 0.6 * s), -0.35, 0.35);
      const axis = vec(1, 0, 0).applyQuaternion(yaw);
      r.Hips.q.premultiply(q().setFromAxisAngle(axis, pitch));
      target.fk();
    }
    const support = Math.min(...sides.map((side) => src["Foot." + side]?.wp.y ?? src.Hips.wp.y));
    const rise = nonHuman ? support - stance : Math.min(support - stance, length(src.Hips) + 0.035);
    return clamp(((rise - 0.012) / height) * 0.47, 0, flying ? 0.42 : 0.055) * s;
  };
}
