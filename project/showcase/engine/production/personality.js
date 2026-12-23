/**
 * Deterministic, seed-stable personality modulation engine (Opsi B / B1).
 * Drives character-specific reaction stagger, natural blinks, breathing cadence,
 * eye-lead timing, and secondary ear/tail energy so cast members never move in unison.
 */

const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Evaluates a natural deterministic blink pulse [0..1] for an actor at global time tSec.
 */
export function evaluateNaturalBlink(personality, timeSec, seedOffset = 0) {
  const interval = Math.max(1.2, personality?.timing?.blinkIntervalSec ?? 3.6);
  const dur = clamp(personality?.timing?.blinkDurationSec ?? 0.14, 0.08, 0.35);
  const phaseShift = ((hashString(personality?.id ?? "actor") + seedOffset * 97) % 1000) / 1000;
  const shifted = timeSec + phaseShift * interval;
  const cycleIdx = Math.floor(shifted / interval);
  const local = shifted - cycleIdx * interval;
  // Deterministic slight jitter per cycle so blinks feel organic, never metronomic
  const jitter = ((hashString(`${personality?.id}:${cycleIdx}`) % 100) / 100) * Math.min(0.45, interval * 0.18);
  const start = interval - dur - jitter;
  if (local < start || local > start + dur) return 0;
  const u = (local - start) / dur;
  return Math.sin(Math.PI * u) ** 2;
}

/**
 * Computes staggered reaction progress [0..1] for an actor reacting to a stimulus at eventTimeSec.
 * Popo reacts fast (~0.08s), Ido hesitates (~0.32s), Bambang reacts heavily (~0.45s), Bobol lazily (~0.62s).
 */
export function evaluateReactionResponse(personality, timeSec, eventTimeSec, settleSec = 0.35) {
  const delay = Math.max(0, personality?.timing?.reactionDelaySec ?? 0.18);
  const tempo = Math.max(0.4, personality?.timing?.gestureTempo ?? 1.0);
  const span = Math.max(0.08, settleSec / tempo);
  const u = clamp((timeSec - (eventTimeSec + delay)) / span);
  return u * u * u * (u * (u * 6 - 15) + 10);
}

/**
 * Computes eye-lead offset in seconds (eyes shift before head reacts, 2-5 frames at 30 fps).
 */
export function getEyeLeadSec(personality, fps = 30) {
  const frames = personality?.timing?.eyeLeadFrames ?? 3;
  return frames / Math.max(1, fps);
}

/**
 * Applies gentle personality-driven natural blink and secondary ear/tail modulation
 * without overriding explicit strong scene expressions or disturbing planted feet.
 */
export function applyPersonalityOverlay(personality, timeSec, { controls = {}, secondary = null } = {}) {
  if (!personality) return { controls, secondary };
  const nextControls = { ...controls };
  const blink = evaluateNaturalBlink(personality, timeSec);
  if (blink > 0.01) {
    nextControls["face.blink.L"] = Math.max(nextControls["face.blink.L"] ?? 0, blink);
    nextControls["face.blink.R"] = Math.max(nextControls["face.blink.R"] ?? 0, blink);
  }
  const breathAmp = personality.posture?.breathingAmp ?? 0.012;
  const breathHz = personality.posture?.breathingHz ?? 0.33;
  const breath = Math.sin(2 * Math.PI * breathHz * timeSec) * breathAmp;

  let nextSecondary = secondary ? { ...secondary } : null;
  if (personality.family === "halo_cat") {
    const earScale = personality.secondary?.earResponsiveness ?? 1.0;
    const tailScale = personality.secondary?.tailEnergy ?? 1.0;
    const base = nextSecondary ?? { earL: 0, earR: 0, tailYaw: 0, tailPitch: 0 };
    nextSecondary = {
      earL: (base.earL ?? 0) * earScale + breath * 1.4 * earScale,
      earR: (base.earR ?? 0) * earScale - breath * 1.1 * earScale,
      tailYaw: (base.tailYaw ?? 0) * tailScale + Math.sin(2 * Math.PI * (breathHz * 1.35) * timeSec) * 0.05 * tailScale,
      tailPitch: (base.tailPitch ?? 0) * tailScale,
    };
  }
  return {
    controls: nextControls,
    secondary: nextSecondary,
    breath,
    eyeLeadSec: getEyeLeadSec(personality),
  };
}
