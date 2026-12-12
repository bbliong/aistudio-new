/**
 * Declarative acting-pose track for illustrated full-body pose sprites.
 * Keyframes: { t, pose, height, lean, bob, flip } — pose/flip are discrete,
 * height/lean/bob interpolate; a short squash-settle plays on pose change.
 */
import { clamp01, easeInOutCubic, mix } from "./math.js";

export function evaluatePoseTrack(track, t) {
  if (!Array.isArray(track) || track.length === 0) return null;
  const kfs = [...track].sort((a, b) => a.t - b.t);
  let cur = kfs[0];
  for (const k of kfs) if (t >= k.t) cur = k;
  const idx = kfs.indexOf(cur);
  const next = kfs[idx + 1] || null;
  let height = cur.height ?? 520, lean = cur.lean ?? 0, bob = cur.bob ?? 0;
  if (next) {
    const u = easeInOutCubic(clamp01((t - cur.t) / Math.max(1e-5, next.t - cur.t)));
    height = mix(height, next.height ?? height, u);
    lean = mix(lean, next.lean ?? lean, u);
    bob = mix(bob, next.bob ?? bob, u);
  }
  const since = t - cur.t;
  const settle = since < 0.22 ? Math.sin((since / 0.22) * Math.PI) * 0.03 : 0;
  return { pose: cur.pose, height, lean, bob, flip: cur.flip ?? 1, squash: settle };
}
