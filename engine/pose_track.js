/**
 * Declarative acting-pose track with continuous in-betweening.
 * Keyframes: { t, pose, height, lean, bob, flip, blend, life }
 * life: { breath, sway, step, shake } amplitudes; all oscillate
 * continuously so a held pose never freezes (breathing, weight sway,
 * stepping bob, tickle shake). Pose changes crossfade over `blend`
 * seconds centred on the keyframe time instead of hard-swapping.
 */
import { clamp01, easeInOutCubic, mix } from "./math.js";

const LIFE_PRESETS = {
  breath: { breath: 1, sway: 0.6 },
  bounce: { breath: 0.6, sway: 1, step: 10 },
  walk: { breath: 0.5, sway: 0.8, step: 8 },
  still: { breath: 0.7, sway: 0.3 },
};
export function evaluatePoseTrack(track, t) {
  // Accept the Yoga Ball call shape evaluatePoseTrack(t, track, phase) too.
  if (typeof track === "number" && Array.isArray(t)) { const tmp = track; track = t; t = tmp; }
  if (!Array.isArray(track) || track.length === 0) return null;
  const kfs = [...track].sort((a, b) => a.t - b.t);
  let cur = kfs[0];
  for (const k of kfs) if (t >= k.t) cur = k;
  const idx = kfs.indexOf(cur);
  const next = kfs[idx + 1] || null;
  const prev = kfs[idx - 1] || null;
  let height = cur.height ?? 520, lean = cur.lean ?? 0, bob = cur.bob ?? 0;
  const lifeOf = (k) => (typeof k?.life === "string" ? (LIFE_PRESETS[k.life] ?? {}) : (k?.life ?? {}));
  let life = { ...lifeOf(cur) };
  if (next) {
    const u = easeInOutCubic(clamp01((t - cur.t) / Math.max(1e-5, next.t - cur.t)));
    height = mix(height, next.height ?? height, u);
    lean = mix(lean, next.lean ?? lean, u);
    bob = mix(bob, next.bob ?? bob, u);
    for (const key of ["breath", "sway", "step", "shake"]) {
      life[key] = mix(lifeOf(cur)[key] ?? 0, lifeOf(next)[key] ?? 0, u);
    }
  }
  // Crossfade layers around pose-change keyframes.
  const layers = [{ pose: cur.pose, alpha: 1, flip: cur.flip ?? 1 }];
  const blend = cur.blend ?? 0.32;
  if (prev && prev.pose !== cur.pose && t - cur.t < blend / 2) {
    const a = clamp01((t - (cur.t - blend / 2)) / blend);
    layers[0].alpha = a;
    layers.unshift({ pose: prev.pose, alpha: 1 - a, flip: prev.flip ?? 1 });
  } else if (next && next.pose !== cur.pose && next.t - t < blend / 2) {
    const a = clamp01((t - (next.t - blend / 2)) / blend);
    layers[0].alpha = 1 - a;
    layers.push({ pose: next.pose, alpha: a, flip: next.flip ?? 1 });
  }
  // Continuous life: breathing, sway, stepping, shake.
  const breath = Math.sin(t * 2.4) * (life.breath ?? 0);
  const sway = Math.sin(t * 1.7 + 0.6) * (life.sway ?? 0);
  const stepPhase = Math.abs(Math.sin(t * 7.2));
  const stepBob = -stepPhase * (life.step ?? 0);
  const stepLean = Math.sin(t * 7.2) * (life.step ?? 0) * 0.35;
  const shake = Math.sin(t * 26) * (life.shake ?? 0);
  const since = t - cur.t;
  const settle = since < 0.22 ? Math.sin((since / 0.22) * Math.PI) * 0.018 : 0;
  const modularAlpha = layers
    .filter((l) => l.pose === "__modular__")
    .reduce((sum, l) => sum + l.alpha, 0);
  return {
    pose: cur.pose, layers: layers.filter((l) => l.pose !== "__modular__"), modularAlpha, height,
    lean: lean + sway + stepLean + shake,
    bob: bob + stepBob + breath * 6,
    flip: cur.flip ?? 1,
    squash: settle + breath * 0.012,
    dy: bob + stepBob + breath * 6,
    rot: ((lean + sway + stepLean + shake) * Math.PI) / 180,
    scaleY: 1 - (settle + breath * 0.012),
    scaleX: 1 + (settle + breath * 0.012),
  };
}
