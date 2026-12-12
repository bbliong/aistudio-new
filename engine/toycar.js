import { DEG, clamp01, matTransform, mix, plateauC2, smootherstep } from "./math.js";
import { createPropEvaluator } from "./props.js";
import { createWorldProjectors } from "./path.js";

const propEvaluators = new WeakMap();
const envelope = (windows, t) => Math.max(0, ...(windows ?? []).map((w) => plateauC2(...w, t)));

export function evaluateToycarAngles(t, ps, cfg) {
  const walk = envelope(cfg.walks, t) * smootherstep(0, 0.45, ps.speedWorld ?? 0);
  const crouch = envelope(cfg.crouches, t);
  const hop = envelope(cfg.hops, t);
  const land = envelope(cfg.landings, t);
  const anticipate = envelope(cfg.anticipations, t);
  const phase = 2 * Math.PI * ps.dist / (cfg.strideWorld ?? 1.05);
  const near = Math.sin(phase), far = Math.sin(phase + Math.PI);
  const recovery = (p) => Math.pow(Math.max(0, Math.sin(p - 0.6)), 2);
  const breath = 0.004 * Math.sin(t * 2.7);
  const bob = walk * 0.025 * Math.cos(2 * phase - 0.4);
  const sz = 1 + breath - 0.025 * crouch - 0.035 * anticipate - 0.035 * land;
  const look = (cfg.headPhrases ?? []).reduce((sum, h) => sum + h.deg * plateauC2(...h.window, t), 0);
  return {
    hip_z: bob - 0.43 * crouch - 0.09 * anticipate - 0.06 * land,
    sx: 1 / sz, sz, shadowHeight: 0.38 * hop,
    spine_deg: 2 * walk + 7 * crouch + 4 * anticipate - 3 * hop,
    chest_deg: 1.2 * walk + 3 * crouch + 1.5 * anticipate,
    head_deg: look + 5 * crouch - 2 * walk + 0.5 * Math.sin(phase - 0.6) * walk,
    ear_deg: -1.5 * walk * Math.sin(phase - 0.8) - 3 * land,
    an_u: -82 + 13 * walk * near, an_f: -10 - 9 * walk, an_h: 2,
    af_u: 82 - 13 * walk * near, af_f: 10 + 9 * walk, af_h: -2,
    ln_t: mix(-24 * near * walk, -36, crouch) + 17 * hop,
    ln_s: mix(32 * recovery(phase) * walk, 60, crouch) - 12 * hop,
    ln_f: mix(8 * near * walk, -24, crouch), ln_lift: 0,
    lf_t: mix(-24 * far * walk, -40, crouch) - 20 * hop,
    lf_s: mix(32 * recovery(phase + Math.PI) * walk, 64, crouch) + 28 * hop,
    lf_f: mix(8 * far * walk, -24, crouch), lf_lift: 0,
    t1_deg: -3 + (2 + 2 * walk) * Math.sin(3.5 * t),
    t2_deg: -2 + (3 + 3 * walk) * Math.sin(3.5 * t - 0.7),
    t3_deg: (4 + 3 * walk) * Math.sin(3.5 * t - 1.4),
  };
}

function inversePoint(m, x, z) {
  const det = m.a * m.d - m.b * m.c;
  const dx = x - m.tx, dz = z - m.ty;
  return [(m.d * dx - m.c * dz) / det, (-m.b * dx + m.a * dz) / det];
}

export function plantToycarFeet(t, ps, cfg, R, angles) {
  const hop = envelope(cfg.hops, t);
  if (hop > 0.999) return;
  const walk = envelope(cfg.walks, t) * smootherstep(0, 0.45, ps.speedWorld ?? 0);
  const stride = cfg.strideWorld ?? 1.1;
  const hipZ = R.leg_z1 - 0.06, kneeZ = R.floor_z + 0.54, ankleZ = R.floor_z + 0.22;
  const l1 = hipZ - kneeZ, l2 = kneeZ - ankleZ;
  for (const [side, cx, phaseOffset] of [["ln", R.leg_near_cx, 0], ["lf", R.leg_far_cx, 0.5]]) {
    const phase = ((ps.dist / stride + phaseOffset) % 1 + 1) % 1;
    // A planted foot travels backwards at the root's speed. The shorter swing
    // returns it with a soft toe lift; the sole stays level through a crouch.
    const stance = 0.62;
    let offset, lift;
    if (phase < stance) {
      offset = stride * (stance * 0.5 - phase);
      lift = 0;
    } else {
      const u = (phase - stance) / (1 - stance);
      offset = stride * stance * (smootherstep(0, 1, u) - 0.5);
      lift = 0.17 * Math.pow(Math.sin(Math.PI * u), 2);
    }
    const [x, z] = inversePoint(R.M_hip, cx + walk * offset, ankleZ + walk * lift);
    const dx = x - cx, dy = hipZ - z;
    const distance = Math.max(Math.abs(l1 - l2) + 0.0001, Math.min(l1 + l2 - 0.0001, Math.hypot(dx, dy)));
    const knee = Math.acos(Math.max(-1, Math.min(1, (distance * distance - l1 * l1 - l2 * l2) / (2 * l1 * l2))));
    const thigh = (Math.atan2(dy, dx) - Math.atan2(l2 * Math.sin(knee), l1 + l2 * Math.cos(knee))) / DEG - 90;
    angles[`${side}_t`] = mix(thigh, angles[`${side}_t`], hop);
    angles[`${side}_s`] = mix(knee / DEG, angles[`${side}_s`], hop);
    angles[`${side}_f`] = mix(-thigh - knee / DEG, angles[`${side}_f`], hop);
  }
}

// Solve in chest space, preserving the paw's full distal segment. Car contact
// drives the arms, so walking, depth scaling and body lean cannot break a grip.
function reachPaw(R, angles, side, x, z, weight) {
  if (weight <= 0) return;
  const near = side === "near";
  const prefix = near ? "an" : "af";
  const shX = near ? R.sh_near_x : R.sh_far_x;
  const shZ = near ? R.sh_near_z : R.sh_far_z;
  const [tx, tz] = inversePoint(R.M_chest, x, z);
  const dx = tx - shX, dz = tz - shZ;
  const l1 = 0.5 * R.arm_len, l2 = 0.5 * R.arm_len - 0.12;
  const dist = Math.max(0.001, Math.min(l1 + l2 - 0.0001, Math.hypot(dx, dz)));
  const elbow = (near ? -1 : 1) * Math.acos(Math.max(-1, Math.min(1, (dist * dist - l1 * l1 - l2 * l2) / (2 * l1 * l2))));
  let upper = (Math.atan2(-dz, dx) - Math.atan2(l2 * Math.sin(elbow), l1 + l2 * Math.cos(elbow))) / DEG - (near ? 180 : 0);
  while (upper < -180) upper += 360;
  while (upper > 180) upper -= 360;
  angles[`${prefix}_u`] = mix(angles[`${prefix}_u`], upper, weight);
  angles[`${prefix}_f`] = mix(angles[`${prefix}_f`], elbow / DEG, weight);
  angles[`${prefix}_h`] = mix(angles[`${prefix}_h`], 0, weight);
}

export function applyToycarInteraction(t, scene, ps, R, angles) {
  if (!propEvaluators.has(scene)) propEvaluators.set(scene, createPropEvaluator(scene));
  const props = propEvaluators.get(scene)(t);
  const { PPU, wx, wz } = createWorldProjectors(scene.width, scene.height);
  const baseX = wx(0.02), baseY = wz(R.floor_z);
  const cfg = scene.choreography;
  const carry = envelope(cfg.carries, t);
  const lift = envelope(cfg.lifts, t);
  const car = props.find((p) => p.id === cfg.carId);
  if (!car) return {};
  const localToScreen = (x, z) => [ps.x + (wx(x) - baseX) * ps.fx * ps.scale, ps.y + (wz(z) - baseY) * ps.scale];
  const screenToLocal = (x, y) => [0.02 + (x - ps.x) / (PPU * ps.fx * ps.scale), R.floor_z - (y - ps.y) / (PPU * ps.scale)];
  const sway = 0.012 * Math.sin(3.2 * t);
  const heldPoint = matTransform(R.M_chest, 0.06 + sway, R.torso_z0 - 0.12 + 0.24 * lift);
  const [hx, hy] = localToScreen(...heldPoint);
  const carriedScale = ps.scale;
  car.x = mix(car.x, hx, carry);
  car.y = mix(car.y, hy, carry);
  car.scale = mix(car.scale, carriedScale, carry);
  car.rot = mix(car.rot, (-R.a_chest / DEG + 1.2 * Math.sin(3.2 * t - 0.5) - 4 * lift) * Math.sign(ps.fx), carry);
  car.shadowOpacity = 1 - carry;
  // Keep the same occlusion order through pickup and placement.
  car.layer = "hold";
  car.flip = ps.fx < 0 ? -1 : 1;
  const carWidth = (car.sizeWorld?.w ?? 0.9) * PPU * car.scale;
  const nearWeight = envelope(cfg.nearContacts, t);
  const farWeight = envelope(cfg.farContacts, t);
  const grip = envelope(cfg.grips, t);
  for (const side of ["near", "far"]) {
    const weight = Math.max(grip, side === "near" ? nearWeight : farWeight);
    // Push with a palm on the roof; cradle opposite ends when carrying.
    const contactX = mix(-0.06, side === "near" ? -0.36 : 0.36, grip);
    const contactY = mix(-0.47, -0.23, grip);
    const rad = car.rot * DEG;
    const ox = contactX * carWidth * Math.sign(ps.fx), oy = contactY * carWidth;
    const x = car.x + Math.cos(rad) * ox - Math.sin(rad) * oy;
    const y = car.y + Math.sin(rad) * ox + Math.cos(rad) * oy;
    const target = screenToLocal(x, y);
    reachPaw(R, angles, side, ...target, clamp01(weight));
  }
  return { [car.id]: car };
}
