import { easeInOutCubic, mix } from "./math.js";

export const REST_RIG_POSE = Object.freeze({
  hip_x: 0, hip_z: 0, hip_deg: 0, sleep_art: 0, sleep_breath: 0,
  wake_art: 0, wake_rise: 1, wake_gaze: 1, wake_blink: 0,
  spine_deg: 0, chest_deg: 0, head_deg: 0, ear_deg: 0,
  an_u: -67, an_f: -12, an_h: -4,
  af_u: 67, af_f: 12, af_h: 4,
  ln_t: 0, ln_s: 0, ln_f: 0, ln_lift: 0,
  lf_t: 0, lf_s: 0, lf_f: 0, lf_lift: 0,
  t1_deg: -2, t2_deg: 0, t3_deg: 0,
});

export function normalizeRigPose(pose, base = REST_RIG_POSE) {
  const normalized = {};
  for (const [key, fallback] of Object.entries(REST_RIG_POSE)) {
    normalized[key] = Number.isFinite(pose?.[key]) ? pose[key] : base?.[key] ?? fallback;
  }
  return normalized;
}

export function sampleRigPose(keys, time, fallback = REST_RIG_POSE) {
  if (!Array.isArray(keys)) return normalizeRigPose(fallback);
  let before;
  let after;
  for (const key of keys) {
    if (!Number.isFinite(key?.t)) continue;
    if (key.t <= time && (!before || key.t >= before.t)) before = key;
    if (key.t > time && (!after || key.t <= after.t)) after = key;
  }
  if (!before || !after) return normalizeRigPose((before || after)?.pose, fallback);
  const u = easeInOutCubic((time - before.t) / (after.t - before.t));
  const a = normalizeRigPose(before.pose, fallback);
  const b = normalizeRigPose(after.pose, fallback);
  for (const channel of Object.keys(a)) {
    if (channel !== "sleep_art" && channel !== "wake_art") {
      a[channel] = mix(a[channel], b[channel], u);
    }
  }
  return a;
}
