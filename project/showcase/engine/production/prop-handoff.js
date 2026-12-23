import { Quaternion, Vector3 } from "three";

const smootherstep = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

function applyOffset(base, offsetPos, offsetQuat) {
  const qBase = new Quaternion(...base.quaternion).normalize();
  const pos = new Vector3(...base.position);
  if (offsetPos) pos.add(new Vector3(...offsetPos).applyQuaternion(qBase));
  const quat = offsetQuat ? qBase.multiply(new Quaternion(...offsetQuat).normalize()) : qBase;
  return { position: pos.toArray(), quaternion: quat.toArray() };
}

/**
 * Deterministic world-space prop attachment and socket handoff evaluator (CONTRACT.md §3 step 3 & §4).
 * Evaluates prop transform AFTER actor sockets are resolved (zero cyclic dependency),
 * and interpolates smoothly across handoff windows so parent switches have <= 0.5% H jump.
 */
export function evaluatePropHandoff(track, resolveSocket, time) {
  if (!Number.isFinite(time)) throw new Error("Invalid prop evaluation time");
  const segments = track?.segments ?? [];
  if (!segments.length) throw new Error("Prop track has no segments");

  const seg = segments.find((s, i) => time >= s.start && (time < s.end || i === segments.length - 1))
    ?? (time < segments[0].start ? segments[0] : segments[segments.length - 1]);

  if (seg.mode === "world") {
    return {
      visible: seg.visible ?? true,
      mode: "world",
      owner: "world",
      position: [...(seg.position ?? [0, 0, 0])],
      quaternion: [...(seg.quaternion ?? [0, 0, 0, 1])],
    };
  }

  if (seg.mode === "socket") {
    const raw = resolveSocket(seg.actorId, seg.socket);
    const xf = applyOffset(raw, seg.offset, seg.quaternionOffset);
    return {
      visible: seg.visible ?? true,
      mode: "socket",
      owner: `${seg.actorId}:${seg.socket}`,
      ...xf,
    };
  }

  if (seg.mode === "handoff") {
    const span = Math.max(1e-6, seg.end - seg.start);
    const u = smootherstep((time - seg.start) / span);
    const fromRaw = resolveSocket(seg.from.actorId, seg.from.socket);
    const toRaw = resolveSocket(seg.to.actorId, seg.to.socket);
    const fromXf = applyOffset(fromRaw, seg.from.offset, seg.from.quaternionOffset);
    const toXf = applyOffset(toRaw, seg.to.offset, seg.to.quaternionOffset);
    const pA = new Vector3(...fromXf.position);
    const pB = new Vector3(...toXf.position);
    const pos = pA.lerp(pB, u);
    if (seg.arcHeight) pos.y += Math.sin(Math.PI * u) * seg.arcHeight;
    const qA = new Quaternion(...fromXf.quaternion).normalize();
    const qB = new Quaternion(...toXf.quaternion).normalize();
    const quat = qA.slerp(qB, u).normalize();
    return {
      visible: seg.visible ?? true,
      mode: "handoff",
      progress: u,
      owner: u < 0.5 ? `${seg.from.actorId}:${seg.from.socket}` : `${seg.to.actorId}:${seg.to.socket}`,
      position: pos.toArray(),
      quaternion: quat.toArray(),
    };
  }

  throw new Error(`Unsupported prop segment mode: ${seg.mode}`);
}
