/**
 * Pure, DOM-free anatomical character performance module for Puppet Studio 2D.
 *
 * Focuses on solid-volume human/character kinematics rather than rubbery warping:
 * - Asymmetric anatomical walk cycle (58% grounded stance + 42% snappy knee-led swing)
 * - Staggered joint-trigger cascades (Eyes -> Head -> Chest -> Shoulder -> Elbow -> Hand)
 * - Snappy ease-out timing into clean readable holds, with relaxed unhurried returns
 * - Dynamic eye gaze with eye-lead, calm micro-saccades, natural auto-blinks, and
 *   independent asymmetric eyebrows.
 */
import { clamp01, mix, plateauC2, smootherstep } from "./math.js";

export const BROW_MOOD_PRESETS = Object.freeze({
  // 8+ expression set matching Bluey micro-expressions (curved lower-lid cheek squint + asymmetric brows)
  neutral:   { nearLift:  0.00, farLift:  0.00, nearTilt:  0.00, farTilt:  0.00, arch:  0.00, upperLid: 0.00, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 1.00, closedHappy: false }, // Netral
  happy:     { nearLift:  0.22, farLift:  0.20, nearTilt: -0.04, farTilt:  0.04, arch:  0.22, upperLid: 0.00, lowerLid: 0.16, lowerAsym: 0.08, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 1.00, closedHappy: false }, // Senyum
  shy:       { nearLift:  0.28, farLift:  0.08, nearTilt: -0.10, farTilt:  0.10, arch:  0.24, upperLid: 0.00, lowerLid: 0.34, lowerAsym: 0.24, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 1.00, closedHappy: false }, // Tersipu (Bingo style)
  smug:      { nearLift:  0.36, farLift: -0.14, nearTilt: -0.10, farTilt:  0.14, arch:  0.20, upperLid: 0.22, lowerLid: 0.30, lowerAsym: 0.22, lidTilt:  0.00, lidAsym: 0.06, pupilScale: 0.98, closedHappy: false }, // Jail/Smug
  focused:   { nearLift: -0.16, farLift: -0.14, nearTilt:  0.10, farTilt: -0.10, arch: -0.10, upperLid: 0.00, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 1.00, closedHappy: false }, // Alert/Focused (wide eyes!)
  excited:   { nearLift:  0.48, farLift:  0.44, nearTilt: -0.06, farTilt:  0.06, arch:  0.34, upperLid: 0.00, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 1.00, closedHappy: false }, // Excited (wide eyes!)
  curious:   { nearLift:  0.50, farLift: -0.06, nearTilt: -0.14, farTilt:  0.10, arch:  0.34, upperLid: 0.00, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 1.00, closedHappy: false }, // Curious (wide eyes!)
  surprised: { nearLift:  0.66, farLift:  0.62, nearTilt: -0.08, farTilt:  0.08, arch:  0.44, upperLid: 0.00, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 0.76, closedHappy: false }, // Kaget
  warm:      { nearLift:  0.14, farLift:  0.14, nearTilt: -0.06, farTilt:  0.06, arch:  0.14, upperLid: 0.44, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 1.00, closedHappy: false }, // Setengah terpejam
  relaxed:   { nearLift:  0.12, farLift:  0.12, nearTilt: -0.05, farTilt:  0.05, arch:  0.12, upperLid: 0.46, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 1.00, closedHappy: false }, // Setengah terpejam
  skeptical: { nearLift:  0.34, farLift: -0.18, nearTilt: -0.08, farTilt:  0.12, arch:  0.18, upperLid: 0.46, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.00, lidAsym: 0.08, pupilScale: 0.96, closedHappy: false }, // Curiga
  cheeky:    { nearLift:  0.34, farLift: -0.10, nearTilt: -0.08, farTilt:  0.10, arch:  0.22, upperLid: 0.12, lowerLid: 0.28, lowerAsym: 0.22, lidTilt:  0.00, lidAsym: 0.05, pupilScale: 1.00, closedHappy: false }, // Curiga/Playful
  worried:   { nearLift:  0.36, farLift:  0.42, nearTilt: -0.22, farTilt:  0.22, arch:  0.20, upperLid: 0.28, lowerLid: 0.00, lowerAsym: 0.00, lidTilt: -0.22, lidAsym: 0.00, pupilScale: 0.96, closedHappy: false }, // Sedih
  sad:       { nearLift:  0.36, farLift:  0.42, nearTilt: -0.22, farTilt:  0.22, arch:  0.20, upperLid: 0.30, lowerLid: 0.00, lowerAsym: 0.00, lidTilt: -0.24, lidAsym: 0.00, pupilScale: 0.96, closedHappy: false }, // Sedih
  angry:     { nearLift: -0.24, farLift: -0.24, nearTilt:  0.26, farTilt: -0.26, arch: -0.24, upperLid: 0.34, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.24, lidAsym: 0.00, pupilScale: 0.94, closedHappy: false }, // Marah
  laugh:     { nearLift:  0.36, farLift:  0.34, nearTilt: -0.06, farTilt:  0.06, arch:  0.30, upperLid: 1.00, lowerLid: 0.00, lowerAsym: 0.00, lidTilt:  0.00, lidAsym: 0.00, pupilScale: 1.00, closedHappy: true  }, // Tertawa
});

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(u) {
  const c = clamp01(u);
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function easeInOutQuad(u) {
  const c = clamp01(u);
  return c < 0.5 ? 2 * c * c : 1 - 2 * (1 - c) * (1 - c);
}

function hashSeed(str = "") {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * Anatomical pose-trigger envelope with snappy cubic ease-out initiation,
 * subtle critically-damped micro-settle (+3.5% max, never rubbery), a clean
 * readable pose HOLD, and an unhurried relaxed release.
 */
export function evaluateTriggerEnvelope(t, start, attack = 0.16, hold = 0.35, release = 0.28) {
  const dt = t - start;
  const att = Math.max(0.05, attack);
  const hld = Math.max(0.0, hold);
  const rel = Math.max(0.06, release);
  if (dt <= 0 || dt >= att + hld + rel) return 0;

  if (dt < att) {
    const u = dt / att;
    // Fast human initiation with tiny crisp deceleration into the pose
    const base = easeOutCubic(u);
    const settle = 0.035 * Math.sin(Math.PI * clamp01((u - 0.55) / 0.45));
    return base + settle;
  }

  if (dt <= att + hld) {
    // Clean, steady moving hold (tiny 1.5% natural settle decay after arrival)
    const holdU = hld > 1e-4 ? (dt - att) / hld : 1;
    return 1.0 + 0.015 * Math.exp(-6 * holdU) * (1 - holdU);
  }

  const relU = (dt - att - hld) / rel;
  return 1 - smootherstep(0, 1, relU);
}

/**
 * Pure ballistic jump physics evaluator with asymmetric Earth-gravity kinematics:
 *   - Phase 1 (crouchStart..airStart): Coiled spring anticipation with rapid pre-launch uncoil
 *   - Phase 2-4 (airStart..airEnd): C1 piecewise-quadratic ballistic parabola peaking early at
 *     `uPeak` (~0.45) for an explosive launch, readable buoyant apex hang, and accelerating gravity drop
 *   - Phase 5 (airEnd..airEnd+landDur): Crisp grounded impact shock absorption with subtle damped rebound.
 */
export function evaluateJumpPhysics(
  t,
  {
    crouchStart = 0,
    airStart = 0.28,
    airEnd = 0.86,
    landDur = 0.30,
    peakHeight = 1.42,
    uPeak = 0.45,
  } = {},
) {
  const crouchDur = Math.max(0.10, airStart - crouchStart);
  const airDur = Math.max(0.24, airEnd - airStart);
  const peakU = clamp(uPeak, 0.35, 0.55);

  // Phase 1: Deep coiled anticipation (rises smoothly into full coil, then smoothly uncoils into launch)
  let crouchAmt = 0;
  if (t > crouchStart && t < airStart + 0.04) {
    const uC = (t - crouchStart) / crouchDur;
    if (uC < 0.62) {
      crouchAmt = smootherstep(0, 0.62, uC);
    } else if (uC < 1.0) {
      // Smooth athletic spring uncoil into launch
      crouchAmt = 1 - smootherstep(0.62, 1.0, uC);
    } else {
      crouchAmt = 0;
    }
  }

  // Phase 2-4: Exact C1 asymmetric quadratic gravity parabola + normalized vertical velocity velZ in [-1, +1]
  const inAir = t >= airStart && t <= airEnd;
  const uAir = inAir ? clamp01((t - airStart) / airDur) : 0;
  let parabola = 0;
  let velZ = 0;
  if (inAir) {
    if (uAir <= peakU) {
      const a = (peakU - uAir) / peakU; // 1 at launch -> 0 at apex
      parabola = 1 - a * a;
      velZ = a; // +1 explosive upward -> 0 at apex
    } else {
      const d = (uAir - peakU) / (1 - peakU); // 0 at apex -> 1 at impact
      parabola = 1 - d * d;
      velZ = -d; // 0 at apex -> -1 accelerating gravity impact
    }
  }

  // Smooth continuous sub-phase envelopes (ZERO discontinuous jumps!)
  const airSmooth = inAir ? Math.sin(Math.PI * uAir) : 0;
  // Takeoff push-off impulse begins smoothly during uncoil (airStart - 0.12s) and peaks right after launch
  let takeoffPush = 0;
  const pushLead = 0.12;
  const pushTail = airDur * 0.36;
  if (t >= airStart - pushLead && t <= airStart + pushTail) {
    const uPush = (t - (airStart - pushLead)) / (pushLead + pushTail);
    const s = Math.sin(Math.PI * clamp01(uPush));
    takeoffPush = s * s * Math.pow(1 - clamp01(uPush) * 0.45, 0.7);
  }
  const apexTuck = inAir ? plateauC2(0.14, 0.34, 0.58, 0.78, uAir) : 0;
  let landReach = 0;
  if (inAir) {
    landReach = smootherstep(0.56, 0.96, uAir);
  } else if (t > airEnd && t < airEnd + 0.08) {
    // Smooth 2.5-frame touchdown handoff into landAbsorb (zero discontinuity at airEnd!)
    landReach = 1 - smootherstep(airEnd, airEnd + 0.08, t);
  }

  // Phase 5: Crisp grounded shock-absorption cushion right on touchdown + gentle elastic rebound
  const landAbsorb = evaluateTriggerEnvelope(t, airEnd, 0.085, 0.055, Math.max(0.10, landDur - 0.14));
  const dtLand = t - airEnd;
  const landRebound =
    dtLand > 0.10 && dtLand < landDur + 0.12
      ? 0.25 * Math.sin(Math.PI * clamp01((dtLand - 0.10) / Math.max(0.12, landDur)))
      : 0;

  return {
    inAir,
    uAir,
    parabola,
    height: peakHeight * parabola,
    velZ,
    crouchAmt,
    takeoffPush,
    apexTuck,
    landReach,
    airSmooth,
    landAbsorb,
    landRebound,
  };
}

/**
 * Evaluates a single leg's asymmetric human/character gait over normalized cycle u in [0, 1):
 *   u = 0.00       : Heel-strike (Contact)
 *   u in [0, 0.58] : Stance phase (58%) — foot planted firmly on ground, sweeping backward
 *                    under body weight with brief knee shock-absorption at contact
 *   u in (0.58, 1) : Swing phase (42%) — toe-off, snappy knee flexion lifting heel cleanly,
 *                    accelerated thigh recovery, shin extension into next heel-strike.
 */
export function evaluateAnatomicalLegPhase(rawPhase) {
  const u = ((rawPhase % 1) + 1) % 1;
  const STANCE_END = 0.58;

  if (u <= STANCE_END) {
    const s = u / STANCE_END; // 0 = heel-strike, 0.5 = mid-stance, 1 = toe-off
    // Steady grounded sweep from forward contact (-30 deg) to rear push-off (+26 deg)
    const thighDeg = mix(-30.0, 26.0, s) - 2.5 * Math.sin(Math.PI * s);

    // Subtle knee shock-absorption right after heel-strike, straight at mid-stance, unlocks at toe-off
    const impactFlex = 11.0 * Math.sin(Math.PI * clamp01(s / 0.36)) * (s < 0.36 ? 1 : 0);
    const preToeUnlock = 15.0 * Math.pow(clamp01((s - 0.72) / 0.28), 1.6);
    const shinDeg = 2.0 + impactFlex + preToeUnlock;

    // Foot stays flat on floor through mid-stance; dorsiflexed at heel-strike, plantarflexed at toe-off
    const heelStrike = -10.0 * (1 - smootherstep(0.0, 0.18, s));
    const toePush = 14.0 * smootherstep(0.75, 1.0, s);
    const footDeg = heelStrike + toePush;

    return {
      thighDeg,
      shinDeg,
      footDeg,
      lift: 0,
      inStance: true,
    };
  }

  // Swing phase (42% of stride): snappy recovery
  const s = (u - STANCE_END) / (1 - STANCE_END); // 0 = toe-off, 0.5 = passing, 1 = heel-strike

  // Thigh swings forward quickly with slight pre-contact reach overshoot (-34 deg at s=0.84 -> -30 deg)
  let thighDeg;
  if (s < 0.84) {
    thighDeg = mix(26.0, -34.0, easeInOutQuad(s / 0.84));
  } else {
    thighDeg = mix(-34.0, -30.0, smootherstep(0.84, 1.0, s));
  }

  // Knee bends sharply FIRST in early swing (peaking ~54 deg at s=0.36), then extends cleanly before contact
  let shinDeg;
  if (s < 0.36) {
    shinDeg = mix(17.0, 54.0, easeOutCubic(s / 0.36));
  } else {
    shinDeg = mix(54.0, 3.0, smootherstep(0.36, 0.96, s));
  }

  // Clean vertical foot clearance peaking at passing (s = 0.42), returning cleanly to 0 at heel-strike
  const lift = 0.135 * Math.pow(Math.sin(Math.PI * clamp01(s)), 1.15);

  // Foot trails softly behind toe-off, then lifts toe for crisp heel-strike
  const footDeg = mix(14.0, -10.0, smootherstep(0.18, 0.92, s));

  return {
    thighDeg,
    shinDeg,
    footDeg,
    lift,
    inStance: false,
  };
}

/**
 * Computes deterministic speaking and listening envelopes from the scene's
 * dialogue transcript (falling back to `torso_talk` expression cues).
 */
export function getSpeechEnvelope(t, actorId, transcript = [], exprKey = "torso_smile") {
  let speaking = 0;
  let listening = 0;
  let activeLineStart = 0;
  let mouthTrack;
  let lineDuration;

  if (Array.isArray(transcript) && transcript.length > 0) {
    for (const line of transcript) {
      const s = line.start ?? 0;
      const e = line.end ?? s;
      if (e <= s) continue;
      const env = plateauC2(s - 0.05, s + 0.07, Math.max(s + 0.08, e - 0.08), e + 0.05, t);
      if (env <= 0) continue;
      if (line.actorId === actorId) {
        if (env > speaking) {
          speaking = env;
          activeLineStart = s;
          mouthTrack = line.mouthOpen;
          lineDuration = e - s;
        }
      } else if (env > listening) {
        listening = env;
      }
    }
  }

  if (speaking <= 0.01 && (exprKey === "torso_talk" || exprKey === "torso_talk_mid")) {
    speaking = exprKey === "torso_talk" ? 0.92 : 0.65;
  }

  const localT = Math.max(0, t - activeLineStart);
  const phrasePause = 0.55 + 0.45 * Math.sin(localT * 3.0 + 0.4);
  const rawSyl =
    0.52 * Math.abs(Math.sin(localT * 9.6 + 0.2)) +
    0.32 * Math.abs(Math.sin(localT * 15.2 + 1.0)) +
    0.16 * Math.abs(Math.sin(localT * 5.0));
  let syllable = clamp01(rawSyl * (0.60 + 0.40 * phrasePause)) * speaking;
  if (mouthTrack?.length >= 2) {
    const frame = clamp01(localT / lineDuration) * (mouthTrack.length - 1);
    const i = Math.min(Math.floor(frame), mouthTrack.length - 2);
    syllable = clamp01(mix(mouthTrack[i], mouthTrack[i + 1], frame - i)) * speaking;
  }

  const accentWave = Math.max(0, Math.sin(localT * 3.8 + 0.3) * Math.cos(localT * 1.9 - 0.2));
  const accent = clamp01(accentWave * 1.15) * speaking;

  return {
    speaking,
    listening: listening * (1 - speaking),
    syllable,
    accent,
  };
}

function sampleMaxEnvelope(windows, t) {
  let m = 0;
  for (const [a, b, c, d] of windows ?? []) {
    m = Math.max(m, plateauC2(a, b, c, d, t));
  }
  return m;
}

function resolveGazeTargetVector(kf, actorPath, allActorStates, fallbackDir) {
  if (!kf) return fallbackDir;
  const fxSign = Math.sign(actorPath?.fx || 1) || 1;

  if (kf.target === "camera") {
    return { x: kf.dx ?? -0.10, y: kf.dy ?? 0.06 };
  }
  if (kf.target === "dir") {
    return {
      x: clamp(kf.dx ?? 0.25, -0.95, 0.95),
      y: clamp(kf.dy ?? 0.0, -0.85, 0.85),
    };
  }

  let targetX = null;
  let targetY = null;

  if (kf.target === "point" && Number.isFinite(kf.wx) && Number.isFinite(kf.wy)) {
    targetX = kf.wx;
    targetY = kf.wy;
  } else if (typeof kf.target === "string" && kf.target.startsWith("actor:")) {
    const targetId = kf.target.slice("actor:".length);
    const other = allActorStates.find((a) => a.id === targetId);
    if (other?.pathState) {
      targetX = other.pathState.x + (kf.offsetX ?? 0);
      targetY = other.pathState.y - 290 * (other.pathState.scale ?? 1) + (kf.offsetY ?? 0);
    }
  }

  if (targetX !== null && targetY !== null && actorPath) {
    const eyeWorldX = actorPath.x + fxSign * 26 * (actorPath.scale ?? 1);
    const eyeWorldY = actorPath.y - 285 * (actorPath.scale ?? 1);
    const dxWorld = targetX - eyeWorldX;
    const dyWorld = targetY - eyeWorldY;

    const localDx = dxWorld * fxSign;
    const localDy = -dyWorld;
    const normDist = Math.max(240, Math.hypot(dxWorld, dyWorld));

    const gx = clamp(Math.tanh((localDx / normDist) * 1.45) * 0.92 + (kf.biasX ?? 0), -0.92, 0.92);
    const gy = clamp(Math.tanh((localDy / normDist) * 1.65) * 0.82 + (kf.biasY ?? 0), -0.82, 0.82);
    return { x: gx, y: gy };
  }

  return fallbackDir;
}

function sampleGazeTrack(t, gazeKeys, actorPath, allActorStates, leadSec = 0.10) {
  const defaultVec = { x: 0.25, y: 0.04 };
  if (!Array.isArray(gazeKeys) || gazeKeys.length === 0) {
    return { x: defaultVec.x, y: defaultVec.y, jumpMag: 0, transitionProgress: 1 };
  }

  const tLead = t + leadSec;
  if (tLead <= gazeKeys[0].t) {
    const v = resolveGazeTargetVector(gazeKeys[0], actorPath, allActorStates, defaultVec);
    return { x: v.x, y: v.y, jumpMag: 0, transitionProgress: 1 };
  }

  let idx = 0;
  for (let i = 0; i < gazeKeys.length; i++) {
    if (gazeKeys[i].t <= tLead) idx = i;
    else break;
  }

  const curr = gazeKeys[idx];
  const prev = idx > 0 ? gazeKeys[idx - 1] : null;
  const currVec = resolveGazeTargetVector(curr, actorPath, allActorStates, defaultVec);
  if (!prev) {
    return { x: currVec.x, y: currVec.y, jumpMag: 0, transitionProgress: 1 };
  }

  const prevVec = resolveGazeTargetVector(prev, actorPath, allActorStates, defaultVec);
  // Real human eye saccades are fast (~80–110ms) and crisp
  const saccadeDur = curr.dur ?? 0.095;
  const elapsed = tLead - curr.t;
  const jumpMag = Math.hypot(currVec.x - prevVec.x, currVec.y - prevVec.y);

  if (elapsed >= saccadeDur) {
    return { x: currVec.x, y: currVec.y, jumpMag: 0, transitionProgress: 1 };
  }

  const u = easeOutCubic(elapsed / Math.max(1e-4, saccadeDur));
  return {
    x: mix(prevVec.x, currVec.x, u),
    y: mix(prevVec.y, currVec.y, u),
    jumpMag,
    transitionProgress: u,
  };
}

function resolveBrowValues(kf) {
  const preset = BROW_MOOD_PRESETS[kf?.mood] || BROW_MOOD_PRESETS.neutral;
  return {
    nearLift: kf?.nearLift ?? preset.nearLift,
    farLift: kf?.farLift ?? preset.farLift,
    nearTilt: kf?.nearTilt ?? preset.nearTilt,
    farTilt: kf?.farTilt ?? preset.farTilt,
    arch: kf?.arch ?? preset.arch,
    upperLid: kf?.upperLid ?? preset.upperLid ?? 0,
    lowerLid: kf?.lowerLid ?? preset.lowerLid ?? 0,
    lowerAsym: kf?.lowerAsym ?? preset.lowerAsym ?? 0,
    lidTilt: kf?.lidTilt ?? preset.lidTilt ?? 0,
    lidAsym: kf?.lidAsym ?? preset.lidAsym ?? 0,
    pupilScale: kf?.pupilScale ?? preset.pupilScale ?? 1.0,
    closedHappy: kf?.closedHappy ?? preset.closedHappy ?? false,
    mood: kf?.mood || "neutral",
  };
}

function sampleBrowTrack(t, browKeys) {
  if (!Array.isArray(browKeys) || browKeys.length === 0) {
    return { ...BROW_MOOD_PRESETS.neutral, mood: "neutral" };
  }
  if (t <= browKeys[0].t) {
    return resolveBrowValues(browKeys[0]);
  }

  let idx = 0;
  for (let i = 0; i < browKeys.length; i++) {
    if (browKeys[i].t <= t) idx = i;
    else break;
  }

  const curr = browKeys[idx];
  const prev = idx > 0 ? browKeys[idx - 1] : null;
  const currVal = resolveBrowValues(curr);
  if (!prev) return currVal;

  const prevVal = resolveBrowValues(prev);
  const dur = curr.dur ?? 0.16;
  const elapsed = t - curr.t;
  if (elapsed >= dur) return currVal;

  // Crisp human brow & eyelid transition (easeOutCubic — arrives quickly and holds cleanly)
  const blend = easeOutCubic(elapsed / Math.max(1e-4, dur));
  return {
    nearLift: mix(prevVal.nearLift, currVal.nearLift, blend),
    farLift: mix(prevVal.farLift, currVal.farLift, blend),
    nearTilt: mix(prevVal.nearTilt, currVal.nearTilt, blend),
    farTilt: mix(prevVal.farTilt, currVal.farTilt, blend),
    arch: mix(prevVal.arch, currVal.arch, blend),
    upperLid: mix(prevVal.upperLid, currVal.upperLid, blend),
    lowerLid: mix(prevVal.lowerLid, currVal.lowerLid, blend),
    lowerAsym: mix(prevVal.lowerAsym, currVal.lowerAsym, blend),
    lidTilt: mix(prevVal.lidTilt, currVal.lidTilt, blend),
    lidAsym: mix(prevVal.lidAsym, currVal.lidAsym, blend),
    pupilScale: mix(prevVal.pupilScale, currVal.pupilScale, blend),
    closedHappy: blend >= 0.5 ? currVal.closedHappy : prevVal.closedHappy,
    mood: currVal.mood,
  };
}

/**
 * Deterministic organic auto-blink generator (never holds halfblink > 2 frames).
 */
export function evaluateAutoBlink(t, seed = 0.3, gazeJumpMag = 0, gazeTransU = 1) {
  if (gazeJumpMag > 0.68 && gazeTransU > 0.12 && gazeTransU < 0.85) {
    if (gazeTransU > 0.26 && gazeTransU < 0.70) return "blink";
    return "halfblink";
  }

  const period = 3.4 + seed * 1.1;
  const phase = (t + seed * 2.1) % period;
  const blinkStart = period - 0.155;
  const dt = phase - blinkStart;
  if (dt < 0 || dt > 0.13) return null;
  if (dt < 0.030) return "halfblink";
  if (dt < 0.095) return "blink";
  return "halfblink";
}

/**
 * Evaluates dynamic facial performance (eye gaze with eye-lead, calm micro-saccades,
 * natural auto-blinks, and independent eyebrows).
 */
export function evaluateFacePerformance(
  t,
  actorDef,
  { pathState, allActors = [], transcript = [], exprKey = "torso_smile" } = {},
) {
  const acting = actorDef?.acting;
  if (!acting || acting.enabled === false) {
    return null;
  }

  const seed = hashSeed(actorDef.id || actorDef.label || "actor");
  const speech = getSpeechEnvelope(t, actorDef.id, transcript, exprKey);

  const leadSec = acting.eyeLeadSec ?? 0.10;
  const baseGaze = sampleGazeTrack(t, acting.gaze, pathState, allActors, leadSec);

  // Calm, realistic fixation micro-saccades (quick 90ms eye flick every ~1.2s, steady hold in between)
  const saccadeIntensity = acting.microSaccade ?? 1.0;
  const cellLen = 1.15 + seed * 0.35;
  const cellIdx = Math.floor((t + seed * 4.0) / cellLen);
  const cellFrac = ((t + seed * 4.0) / cellLen) - cellIdx;
  const nextCellIdx = cellIdx + 1;
  const dart = easeOutCubic(clamp01((cellFrac - 0.90) / 0.09));
  const sX0 = Math.sin(cellIdx * 12.9898 + seed * 78.233);
  const sY0 = Math.cos(cellIdx * 7.233 + seed * 41.15);
  const sX1 = Math.sin(nextCellIdx * 12.9898 + seed * 78.233);
  const sY1 = Math.cos(nextCellIdx * 7.233 + seed * 41.15);
  const saccadeAmp = (0.055 + 0.04 * speech.speaking) * saccadeIntensity;
  const microX = mix(sX0, sX1, dart) * saccadeAmp;
  const microY = mix(sY0, sY1, dart) * (saccadeAmp * 0.65);

  const gazeX = clamp(baseGaze.x + microX, -0.94, 0.94);
  const gazeY = clamp(baseGaze.y + microY, -0.84, 0.84);

  const isManualBlinkOrLaugh =
    exprKey === "torso_blink" ||
    exprKey === "torso_halfblink" ||
    exprKey === "torso_laugh" ||
    Boolean(pathState?.turn?.blinkPhase);
  const autoBlink =
    acting.autoBlink === false || isManualBlinkOrLaugh
      ? null
      : evaluateAutoBlink(t, seed, baseGaze.jumpMag, baseGaze.transitionProgress);

  const browBase = sampleBrowTrack(t, acting.brows);
  const speechBrowNear = 0.24 * speech.accent + 0.07 * speech.syllable;
  const speechBrowFar = 0.15 * speech.accent + 0.05 * speech.syllable;
  const listeningBrow = 0.09 * speech.listening * Math.max(0, Math.sin(t * 2.1 + seed * 3.1));

  let blinkDip = 0;
  if (autoBlink === "blink" || exprKey === "torso_blink" || pathState?.turn?.blinkPhase === "blink") {
    blinkDip = -0.26;
  } else if (
    autoBlink === "halfblink" ||
    exprKey === "torso_halfblink" ||
    pathState?.turn?.blinkPhase === "halfblink"
  ) {
    blinkDip = -0.11;
  }

  const laughLift = exprKey === "torso_laugh" ? 0.38 : exprKey === "torso_grin_ee" ? 0.20 : 0;
  const gazeBrowCoupling = gazeY * 0.14;

  const brows = {
    nearLift: clamp(
      browBase.nearLift + speechBrowNear + listeningBrow + blinkDip + laughLift + gazeBrowCoupling,
      -0.88,
      1.15,
    ),
    farLift: clamp(
      browBase.farLift + speechBrowFar + listeningBrow * 0.78 + blinkDip + laughLift + gazeBrowCoupling,
      -0.88,
      1.15,
    ),
    nearTilt: clamp(browBase.nearTilt - 0.05 * speech.accent, -0.45, 0.45),
    farTilt: clamp(browBase.farTilt + 0.04 * speech.accent, -0.45, 0.45),
    arch: clamp(browBase.arch + 0.16 * speech.accent + (exprKey === "torso_laugh" ? 0.20 : 0), -0.50, 0.85),
  };

  // Micro-expression eyelids: upper lids + curved Duchenne lower cheek squints
  const closedHappy = Boolean(browBase.closedHappy || exprKey === "torso_laugh");
  const baseUpper = closedHappy ? 1.0 : (browBase.upperLid ?? 0);
  const lids = {
    upper: clamp(baseUpper, 0, 1.0),
    lower: clamp(closedHappy ? 0 : (browBase.lowerLid ?? 0), 0, 0.55),
    lowerAsym: clamp(browBase.lowerAsym ?? 0, -0.35, 0.35),
    tilt: clamp(browBase.lidTilt ?? 0, -0.32, 0.32),
    asym: clamp(browBase.lidAsym ?? 0, -0.15, 0.15),
    pupilScale: clamp(browBase.pupilScale ?? 1.0, 0.68, 1.05),
    closedHappy,
  };

  return {
    enabled: true,
    gazeX,
    gazeY,
    baseGazeX: baseGaze.x,
    baseGazeY: baseGaze.y,
    autoBlink,
    speechOpen: speech.syllable,
    speaking: speech.speaking,
    listening: speech.listening,
    brows,
    lids,
    mood: browBase.mood,
  };
}

/**
 * Applies a natural, solid-volume human/character walk cycle:
 * - Asymmetric stance (58% planted) vs swing (42% snappy knee-bent recovery)
 * - Natural gravity hip curve (dips slightly on contact absorption, vaults gently over mid-stance)
 * - Stabilized head & subtle forward lean
 * - Opposite arm swings driven from the shoulder with lagged forearm & wrist follow-through.
 */
function applyAnatomicalWalkCycle(angles, t, pathState, choreo, { runAmt, carryAmt, energy }) {
  if (runAmt <= 0.001) return;
  const isCardFacing = pathState.view === "front" || pathState.view === "back";
  const strideWorld = choreo.strideWorld ?? 1.15;
  const cycleU = pathState.dist / strideWorld;
  const strideLateral = isCardFacing ? 0.25 : 1.0;

  const nearLeg = evaluateAnatomicalLegPhase(cycleU);
  const farLeg = evaluateAnatomicalLegPhase(cycleU + 0.5);

  angles.ln_t = mix(angles.ln_t, nearLeg.thighDeg * strideLateral, runAmt);
  angles.ln_s = mix(angles.ln_s, nearLeg.shinDeg * strideLateral, runAmt);
  angles.ln_f = mix(angles.ln_f, nearLeg.footDeg * strideLateral, runAmt);
  angles.ln_lift = mix(angles.ln_lift || 0, nearLeg.lift, runAmt);

  angles.lf_t = mix(angles.lf_t, farLeg.thighDeg * strideLateral, runAmt);
  angles.lf_s = mix(angles.lf_s, farLeg.shinDeg * strideLateral, runAmt);
  angles.lf_f = mix(angles.lf_f, farLeg.footDeg * strideLateral, runAmt);
  angles.lf_lift = mix(angles.lf_lift || 0, farLeg.lift, runAmt);

  // Natural human gravity hip arc: dips slightly at double-support contact (0.08/0.58),
  // rises cleanly over the planted leg at mid-stance (0.31/0.81). Solid volume (no rubber squash!).
  const stepU = (cycleU * 2) % 1;
  const contactDip = Math.sin(Math.PI * clamp01(stepU / 0.30)) * (stepU < 0.30 ? 1 : 0);
  const midStanceVault = Math.sin(Math.PI * clamp01((stepU - 0.26) / 0.56)) * (stepU >= 0.26 && stepU <= 0.82 ? 1 : 0);
  const naturalHipBob = (0.042 * midStanceVault - 0.032 * contactDip) * runAmt * energy;

  // Replace the base rig's artificial sinusoidal walk bounce cleanly with anatomical hip height
  const baseWalkBob = 0.075 * Math.abs(Math.sin((2 * Math.PI * pathState.dist) / strideWorld)) * runAmt;
  angles.hip_z = angles.hip_z - baseWalkBob + naturalHipBob;

  // Tiny solid-body heel-strike compression (1% max — feels grounded, never jelly!)
  const impactSz = 1 - 0.012 * contactDip * runAmt;
  angles.sz = (angles.sz || 1) * impactSz;
  angles.sx = (angles.sx || 1) / impactSz;

  // Steady forward momentum posture + stabilized head (vestibulo-ocular reflex)
  const stepPhaseRad = 2 * Math.PI * cycleU;
  const chestCounter = Math.sin(stepPhaseRad - 0.35);
  angles.spine_deg = mix(angles.spine_deg, (4.2 + 1.8 * contactDip) * (isCardFacing ? 0.2 : 1.0), runAmt);
  angles.chest_deg = mix(angles.chest_deg, (2.2 + 2.0 * chestCounter) * (isCardFacing ? 0.2 : 1.0), runAmt);
  angles.head_deg = mix(angles.head_deg, -3.4 - 1.6 * Math.sin(2 * stepPhaseRad - 0.85), runAmt);
  angles.ear_deg = mix(angles.ear_deg, -5.5 - 4.2 * Math.sin(2 * stepPhaseRad - 1.35), runAmt);

  // Opposite arm swings: natural pendulum from shoulder with lagged elbow bend & soft wrist drag
  const nearFree = clamp01(1 - carryAmt);
  const nearArmPhase = Math.sin(stepPhaseRad + Math.PI - 0.15);
  const farArmPhase = Math.sin(stepPhaseRad - 0.15);

  if (nearFree > 0.05) {
    const shNear = -80.0 + 28.0 * nearArmPhase;
    // Elbow flexes naturally on forward swing, opens gently on backswing (lagged behind shoulder)
    const elbNear = -14.0 - 14.0 * Math.max(0, Math.sin(stepPhaseRad + Math.PI - 0.55));
    const wrNear = 8.0 * Math.sin(stepPhaseRad + Math.PI - 1.05);
    angles.an_u = mix(angles.an_u, shNear, runAmt * nearFree);
    angles.an_f = mix(angles.an_f, elbNear, runAmt * nearFree);
    angles.an_h = mix(angles.an_h, wrNear, runAmt * nearFree);
  } else {
    // Carrying umbrella: arm holds steady with tiny natural weight absorption on each heel-strike
    angles.an_u += -2.4 * contactDip * runAmt;
    angles.an_f += 2.0 * midStanceVault * runAmt;
  }

  const shFar = 80.0 - 26.0 * farArmPhase;
  const elbFar = -12.0 - 14.0 * Math.max(0, Math.sin(stepPhaseRad - 0.55));
  const wrFar = -7.0 * Math.sin(stepPhaseRad - 1.05);
  angles.af_u = mix(angles.af_u, shFar, runAmt);
  angles.af_f = mix(angles.af_f, elbFar, runAmt);
  angles.af_h = mix(angles.af_h, wrFar, runAmt);

  // Subtle counter-balance tail follow-through
  angles.t1_deg += 5.5 * Math.sin(stepPhaseRad - 0.6) * runAmt;
  angles.t2_deg += 7.5 * Math.sin(stepPhaseRad - 1.1) * runAmt;
  angles.t3_deg += 9.5 * Math.sin(stepPhaseRad - 1.6) * runAmt;
}

/**
 * Pure damped cushion-spring bounce curve (`0..maxDur`) for playful plush landings.
 */
export function evaluateCushionBounce(dt, { freq = 16.0, decay = 6.0, maxDur = 0.65 } = {}) {
  if (dt <= 0 || dt >= maxDur) return 0;
  return Math.exp(-decay * dt) * Math.sin(freq * dt) * (1 - smootherstep(maxDur * 0.68, maxDur, dt));
}

/**
 * Pure asymmetric ballistic jump arc peaking at `uPeak` (fast springy ascent,
 * buoyant hang around apex, accelerating gravity drop).
 */
export function evaluateAsymmetricArc(u, uPeak = 0.42) {
  if (u <= 0 || u >= 1) return 0;
  const p = clamp(uPeak, 0.25, 0.65);
  if (u < p) {
    return 1 - Math.pow(1 - u / p, 2.15);
  }
  return 1 - Math.pow((u - p) / (1 - p), 2.1);
}

function applyCushionLandingBounce(angles, dtPost, amp) {
  if (dtPost <= 0 || dtPost >= 0.65) return;
  const b = evaluateCushionBounce(dtPost);
  const bHead = evaluateCushionBounce(dtPost - 0.03);
  const bEar = evaluateCushionBounce(dtPost - 0.045);
  const bTail1 = evaluateCushionBounce(dtPost - 0.055);
  const bTail2 = evaluateCushionBounce(dtPost - 0.085);

  angles.hip_z += -0.14 * b * amp;
  angles.hip_deg += -6.5 * b * amp;
  const sq = clamp(1 - 0.052 * b * amp, 0.90, 1.07);
  angles.sz = (angles.sz || 1) * sq;
  angles.sx = (angles.sx || 1) / sq;

  angles.spine_deg += 4.5 * bHead * amp;
  angles.chest_deg += 3.5 * bHead * amp;
  angles.head_deg += 5.5 * bHead * amp;
  angles.ear_deg += 12.0 * bEar * amp;
  angles.t1_deg += 12.0 * bTail1 * amp;
  angles.t2_deg += 16.0 * bTail2 * amp;
  angles.t3_deg += 20.0 * bTail2 * amp;
}

/**
 * Evaluates discrete, human-motivated anatomical pose triggers (`acting.triggers`).
 * Each trigger cascades sequentially down the kinematic chain:
 *   Head (+0ms) -> Spine/Chest (+55ms) -> Shoulder (+75ms) -> Elbow (+125ms) -> Wrist (+165ms)
 * with snappy ease-out initiation, a clean readable hold, and a smooth unhurried return.
 */
function applyAnatomicalTriggers(
  angles,
  t,
  triggers,
  { jumpAmt = 0, sitAmt = 0, writeAmt, carryAmt, cradleAmt, deskHoldAmt, energy },
) {
  if (!Array.isArray(triggers) || triggers.length === 0) return;
  angles.hip_x = angles.hip_x || 0;
  angles.hip_deg = angles.hip_deg || 0;
  const nearFree = clamp01(1 - writeAmt - carryAmt - cradleAmt - deskHoldAmt);
  const farFree = clamp01(1 - writeAmt - cradleAmt);

  for (const trig of triggers) {
    const t0 = trig.t ?? 0;
    const attack = trig.attack ?? 0.16;
    const hold = trig.hold ?? 0.35;
    const release = trig.release ?? 0.28;
    const amp = (trig.amp ?? 1.0) * energy;

    let maxWindow = attack + hold + release + 0.35;
    if (trig.type === "hop_settle") maxWindow = 1.65;
    else if (trig.type === "sofa_vault" || trig.type === "tumble_flop") maxWindow = (trig.dur ?? 0.9) + 0.70;
    else if (trig.type === "sofa_climb") maxWindow = (trig.climbDur ?? 0.58) + (trig.flopDur ?? 0.68) + 0.70;
    if (t < t0 - 0.05 || t > t0 + maxWindow) continue;

    // Successive breaking of joints (anatomical trigger hierarchy)
    const eHead = evaluateTriggerEnvelope(t, t0, attack, hold, release);
    const eSpine = evaluateTriggerEnvelope(t, t0 + 0.055, attack * 1.15, hold, release * 1.05);
    const eShoulder = evaluateTriggerEnvelope(t, t0 + 0.075, attack * 1.05, hold, release);
    const eElbow = evaluateTriggerEnvelope(t, t0 + 0.125, attack * 0.95, hold, release * 0.95);
    const eHand = evaluateTriggerEnvelope(t, t0 + 0.165, attack * 0.90, hold, release * 0.90);
    const eEar = evaluateTriggerEnvelope(t, t0 + 0.11, attack * 1.1, hold, release * 1.1);

    switch (trig.type) {
      case "alert_look": {
        // Crisp human reaction / double-take: head lifts & pulls slightly back, chest follows,
        // subtle attentive hand raise, holds cleanly — zero jelly distortion!
        angles.head_deg += -7.5 * eHead * amp;
        angles.chest_deg += -3.2 * eSpine * amp;
        angles.spine_deg += -2.4 * eSpine * amp;
        angles.ear_deg += 8.5 * eEar * amp;
        angles.an_u += 18.0 * eShoulder * nearFree * amp;
        angles.an_f += 16.0 * eElbow * nearFree * amp;
        angles.an_h += 10.0 * eHand * nearFree * amp;
        break;
      }

      case "lean_in": {
        // Motivated inquisitive forward weight shift (asking a question / peeking closer):
        // Head tilts first -> upper torso leans slightly -> questioning paw unfolds -> holds cleanly.
        angles.head_deg += -7.0 * eHead * amp;
        angles.spine_deg += 5.5 * eSpine * amp;
        angles.chest_deg += 3.8 * eSpine * amp;
        angles.ear_deg += 5.5 * eEar * amp;
        angles.an_u += 22.0 * eShoulder * nearFree * amp;
        angles.an_f += 18.0 * eElbow * nearFree * amp;
        angles.an_h += 12.0 * eHand * nearFree * amp;
        angles.af_u -= 14.0 * eShoulder * farFree * amp;
        angles.t1_deg += 8.0 * eEar * amp;
        break;
      }

      case "point_gesture": {
        // Clear conversational beat gesture (shoulder -> elbow -> wrist cascade into a clean hold)
        const side = trig.side === "far" ? -1 : 1;
        angles.head_deg += -5.0 * eHead * amp;
        angles.spine_deg += 3.6 * eSpine * amp;
        angles.chest_deg += 3.2 * eSpine * amp;
        angles.ear_deg += 6.0 * eEar * amp;
        if (side > 0) {
          angles.an_u += 32.0 * eShoulder * (0.20 + 0.80 * nearFree) * amp;
          angles.an_f += 24.0 * eElbow * (0.15 + 0.85 * nearFree) * amp;
          angles.an_h += 16.0 * eHand * (0.15 + 0.85 * nearFree) * amp;
          angles.af_u -= 12.0 * eShoulder * farFree * amp;
        } else {
          angles.af_u -= 30.0 * eShoulder * (0.20 + 0.80 * farFree) * amp;
          angles.af_f -= 22.0 * eElbow * (0.15 + 0.85 * farFree) * amp;
          angles.af_h += 14.0 * eHand * (0.15 + 0.85 * farFree) * amp;
        }
        break;
      }

      case "hands_on_hips": {
        // Sikap tegas/bangga: kedua siku keluar, tangan menempel pinggang,
        // dada naik, dagu sedikit terangkat; hold lama terbaca sebagai sikap.
        angles.head_deg += -6.0 * eHead * amp;
        angles.chest_deg += -3.5 * eSpine * amp;
        angles.spine_deg += -2.5 * eSpine * amp;
        angles.ear_deg += 6.0 * eEar * amp;
        angles.an_u += -52.0 * eShoulder * amp;
        angles.an_f += 74.0 * eElbow * amp;
        angles.an_h += 18.0 * eHand * amp;
        angles.af_u += 52.0 * eShoulder * amp;
        angles.af_f += -74.0 * eElbow * amp;
        angles.af_h += -18.0 * eHand * amp;
        break;
      }

      case "nod_ack": {
        // Realistic single or double human nod — crisp downward tilt, soft chest/ear follow, clean hold
        const count = trig.count ?? 1;
        let nod = 0;
        let nodLag = 0;
        for (let i = 0; i < count; i++) {
          const st = t0 + i * 0.28;
          nod += evaluateTriggerEnvelope(t, st, 0.10, 0.06, 0.14);
          nodLag += evaluateTriggerEnvelope(t, st + 0.06, 0.11, 0.05, 0.15);
        }
        angles.head_deg += 8.5 * nod * amp;
        angles.chest_deg += 2.4 * nodLag * amp;
        angles.ear_deg += -7.0 * nodLag * amp;
        break;
      }

      case "write_stroke": {
        // Realistic human desk writing: wrist & forearm trace discrete pen strokes with natural
        // pauses between words while upper body stays calm and focused (zero rubbery swaying!)
        const dur = Math.max(0.4, (trig.attack ?? 0.15) + (trig.hold ?? 1.8) + (trig.release ?? 0.25));
        const activeEnv = plateauC2(t0, t0 + 0.15, t0 + dur - 0.22, t0 + dur, t);
        if (activeEnv <= 0) break;
        const dt = t - t0;
        // 3 natural writing bursts separated by brief human pauses (looking at what was written)
        const burst =
          evaluateTriggerEnvelope(t, t0 + 0.05, 0.10, 0.45, 0.12) +
          evaluateTriggerEnvelope(t, t0 + 0.82, 0.10, 0.48, 0.12) +
          evaluateTriggerEnvelope(t, t0 + 1.60, 0.10, 0.35, 0.12);
        const penOsc = Math.sin(dt * 11.5) * clamp01(burst);
        const wristLag = Math.sin(dt * 11.5 - 0.55) * clamp01(burst);
        angles.af_u += 6.5 * penOsc * activeEnv * amp;
        angles.af_f += -12.5 * wristLag * activeEnv * amp;
        angles.af_h += 10.5 * Math.sin(dt * 11.5 - 1.0) * clamp01(burst) * activeEnv * amp;
        // Subtle head focus downward during writing bursts, tiny relaxed lift during pauses
        angles.head_deg += (3.5 * clamp01(burst) - 1.8 * (1 - clamp01(burst))) * activeEnv * amp;
        angles.spine_deg += 2.2 * clamp01(burst) * activeEnv * amp;
        break;
      }

      case "turn_greet": {
        // Natural human welcoming posture after turning: head opens warmly -> chest settles ->
        // free arm gestures politely -> clean calm hold
        angles.head_deg += -5.2 * eHead * amp;
        angles.chest_deg += 3.0 * eSpine * amp;
        angles.spine_deg += 2.2 * eSpine * amp;
        angles.ear_deg += 5.0 * eEar * amp;
        angles.af_u -= 18.0 * eShoulder * amp;
        angles.af_f -= 16.0 * eElbow * amp;
        angles.af_h += 12.0 * eHand * amp;
        break;
      }

      case "offer_present": {
        // Polite, grounded offering gesture (offering umbrella to Bluey):
        // Head tilts warmly -> torso leans gently -> umbrella arm eases slightly forward ->
        // free paw opens cleanly toward Bluey and holds!
        angles.head_deg += -5.5 * eHead * amp;
        angles.spine_deg += 4.8 * eSpine * amp;
        angles.chest_deg += 3.4 * eSpine * amp;
        angles.ear_deg += 5.5 * eEar * amp;
        angles.an_u += 8.0 * eShoulder * amp;
        angles.an_f += 5.0 * eElbow * amp;
        angles.af_u -= 24.0 * eShoulder * amp;
        angles.af_f -= 20.0 * eElbow * amp;
        angles.af_h += 14.0 * eHand * amp;
        break;
      }

      case "hop_settle": {
        // Athletic 5-phase ballistic gravity jump (solid volume, ZERO rubbery jelly wobble):
        //   1) Deep coiled spring anticipation (feet planted, hips low, torso pitched, arms swept back)
        //   2) Explosive launch uncoil & diagonal push-off (arms drive up, legs extend, angled push FX)
        //   3) Asymmetric ballistic gravity arc (fast ascent -> readable tucked apex -> accelerating drop)
        //   4) Pre-landing leg reach & aerodynamic ear/tail float from downward acceleration
        //   5) Grounded shock-absorption cushion + rebound + floor dust puffs -> smooth flow into sit!
        const crouchStart = t0;
        const airStart = trig.airStart ?? t0 + 0.28;
        const airEnd = trig.airEnd ?? airStart + 0.58;
        const peakHeight = (trig.peakHeight ?? 1.42) * amp;
        const uPeak = trig.uPeak ?? 0.45;
        const landDur = trig.landDur ?? 0.30;

        const phys = evaluateJumpPhysics(t, { crouchStart, airStart, airEnd, landDur, peakHeight, uPeak });
        const {
          inAir,
          velZ,
          crouchAmt,
          takeoffPush,
          apexTuck,
          landReach,
          airSmooth,
          landAbsorb,
          landRebound,
        } = phys;

        // Replace base rig's flat-top trapezoid jump cleanly with ballistic gravity parabola
        const baseFlatJumpHz = 0.78 * jumpAmt;
        const seatScale = 1 - 0.55 * sitAmt;

        // Vertical height & floor shadow separation (crisp daylight beneath paws across apex)
        const jumpArcZ = phys.height;
        angles.hip_z =
          angles.hip_z -
          baseFlatJumpHz +
          jumpArcZ -
          0.30 * crouchAmt * amp -
          0.25 * landAbsorb * seatScale * amp +
          0.03 * landRebound * seatScale * amp;
        angles.shadowHeight = Math.max(0, (angles.shadowHeight || 0) - baseFlatJumpHz + jumpArcZ);

        // Subtle solid-volume physical compression on coil & impact (strictly within [0.91, 1.05])
        const physSz = 1 + (-0.030 * crouchAmt + 0.012 * takeoffPush - 0.025 * landAbsorb) * amp;
        angles.sz = (angles.sz || 1) * physSz;
        angles.sx = (angles.sx || 1) / physSz;

        // Legs: continuous 5-phase athletic articulation (coil -> push-off -> tight apex tuck -> reach -> absorb)
        if (crouchAmt > 0.01) {
          angles.ln_t = mix(angles.ln_t, -56.0, crouchAmt);
          angles.ln_s = mix(angles.ln_s, 80.0, crouchAmt);
          angles.ln_f = mix(angles.ln_f, -24.0, crouchAmt);
          angles.lf_t = mix(angles.lf_t, -60.0, crouchAmt);
          angles.lf_s = mix(angles.lf_s, 84.0, crouchAmt);
          angles.lf_f = mix(angles.lf_f, -24.0, crouchAmt);
        }
        if (inAir || takeoffPush > 0.02) {
          const wPush = takeoffPush;
          const wTuck = apexTuck;
          const wReach = landReach;
          const wAirSum = Math.max(1e-4, wPush + wTuck + wReach);

          const nearThigh = (34.0 * wPush - 50.0 * wTuck - 32.0 * wReach) / wAirSum;
          const nearShin = (4.0 * wPush + 88.0 * wTuck + 14.0 * wReach) / wAirSum;
          const nearFoot = (32.0 * wPush + 18.0 * wTuck + 20.0 * wReach) / wAirSum;

          const farThigh = (26.0 * wPush - 32.0 * wTuck - 14.0 * wReach) / wAirSum;
          const farShin = (6.0 * wPush + 76.0 * wTuck + 12.0 * wReach) / wAirSum;
          const farFoot = (28.0 * wPush + 16.0 * wTuck + 16.0 * wReach) / wAirSum;

          const airMix = clamp01(Math.max(airSmooth * 1.65, takeoffPush * 1.15));
          angles.ln_t = mix(angles.ln_t, nearThigh, airMix);
          angles.ln_s = mix(angles.ln_s, nearShin, airMix);
          angles.ln_f = mix(angles.ln_f, nearFoot, airMix);
          angles.ln_lift = mix(angles.ln_lift || 0, 0.26 * apexTuck, airMix);

          angles.lf_t = mix(angles.lf_t, farThigh, airMix);
          angles.lf_s = mix(angles.lf_s, farShin, airMix);
          angles.lf_f = mix(angles.lf_f, farFoot, airMix);
          angles.lf_lift = mix(angles.lf_lift || 0, 0.22 * apexTuck, airMix);
        }
        if (landAbsorb > 0.01 && sitAmt < 0.75) {
          const landMix = landAbsorb * (1 - 0.65 * sitAmt);
          angles.ln_t = mix(angles.ln_t, -46.0, landMix);
          angles.ln_s = mix(angles.ln_s, 70.0, landMix);
          angles.ln_f = mix(angles.ln_f, -20.0, landMix);
          angles.lf_t = mix(angles.lf_t, -50.0, landMix);
          angles.lf_s = mix(angles.lf_s, 74.0, landMix);
          angles.lf_f = mix(angles.lf_f, -20.0, landMix);
        }

        // Torso pitch, head target-tracking & aerodynamic ear inertia coupled to vertical velocity!
        const riseAmt = Math.max(0, velZ);
        const fallAmt = Math.max(0, -velZ);
        angles.spine_deg +=
          (20.0 * crouchAmt - 10.5 * takeoffPush + 5.0 * apexTuck + 6.5 * landReach + 15.5 * landAbsorb) * amp;
        angles.chest_deg +=
          (9.5 * crouchAmt - 6.5 * takeoffPush + 4.0 * apexTuck + 3.5 * landReach + 8.5 * landAbsorb) * amp;
        angles.head_deg +=
          (-14.5 * crouchAmt - 4.0 * takeoffPush + 2.0 * apexTuck + 8.5 * landReach + 8.0 * landAbsorb) * amp;
        angles.ear_deg +=
          (9.0 * crouchAmt - 18.0 * riseAmt - 6.0 * apexTuck + 14.0 * fallAmt + 18.0 * landAbsorb) * amp;

        // Smooth continuous weighted arm swing (ZERO discontinuous pops!):
        //   Coiled back (-108/+102) -> fluid upward takeoff drive (+22/-20) -> balanced mid-air tuck -> cushioned land
        const wArmCrouch = crouchAmt;
        const wArmPush = takeoffPush * 1.25;
        const wArmTuck = apexTuck;
        const wArmReach = landReach * 0.9;
        const wArmLand = landAbsorb * (1 - 0.55 * sitAmt);
        const wArmTotal = wArmCrouch + wArmPush + wArmTuck + wArmReach + wArmLand;

        if (wArmTotal > 0.01) {
          const armNearBlend =
            (-108.0 * wArmCrouch + 22.0 * wArmPush - 22.0 * wArmTuck + 6.0 * wArmReach - 56.0 * wArmLand) /
            wArmTotal;
          const armNearFore =
            (-14.0 * wArmCrouch + 16.0 * wArmPush - 26.0 * wArmTuck - 6.0 * wArmReach - 20.0 * wArmLand) /
            wArmTotal;
          const armFarBlend =
            (102.0 * wArmCrouch - 20.0 * wArmPush + 18.0 * wArmTuck - 6.0 * wArmReach + 50.0 * wArmLand) /
            wArmTotal;
          const armFarFore =
            (-12.0 * wArmCrouch - 14.0 * wArmPush - 22.0 * wArmTuck + 6.0 * wArmReach + 16.0 * wArmLand) /
            wArmTotal;

          const jumpArmMix = clamp01(wArmTotal * 1.15);
          angles.an_u = mix(angles.an_u, armNearBlend, jumpArmMix * nearFree);
          angles.an_f = mix(angles.an_f, armNearFore, jumpArmMix * nearFree);
          angles.af_u = mix(angles.af_u, armFarBlend, jumpArmMix * farFree);
          angles.af_f = mix(angles.af_f, armFarFore, jumpArmMix * farFree);
        }

        // Velocity-coupled tail inertia: coils low on crouch, streams down on launch, floats HIGH while falling, whips on land!
        angles.t1_deg += (-14.0 * crouchAmt - 18.0 * riseAmt + 14.0 * apexTuck + 22.0 * fallAmt - 14.0 * landAbsorb) * amp;
        angles.t2_deg += (-18.0 * crouchAmt - 24.0 * riseAmt + 18.0 * apexTuck + 30.0 * fallAmt - 18.0 * landAbsorb) * amp;
        angles.t3_deg += (-22.0 * crouchAmt - 28.0 * riseAmt + 22.0 * apexTuck + 36.0 * fallAmt - 22.0 * landAbsorb) * amp;

        // Crisp Bluey-style takeoff & landing floor dust FX
        if (t >= airStart - 0.02 && t <= airStart + 0.22) {
          angles.jumpEffect = { phase: "takeoff", progress: clamp01((t - (airStart - 0.02)) / 0.24) };
        } else if (t >= airEnd - 0.015 && t <= airEnd + 0.30) {
          angles.jumpEffect = { phase: "land", progress: clamp01((t - (airEnd - 0.015)) / 0.315) };
        }
        break;
      }

      case "warm_laugh": {
        // Natural human chuckle (3 crisp shoulder/head laugh beats tapering calmly into a warm hold)
        const b1 = evaluateTriggerEnvelope(t, t0 + 0.00, 0.08, 0.04, 0.11);
        const b2 = evaluateTriggerEnvelope(t, t0 + 0.22, 0.08, 0.04, 0.11);
        const b3 = evaluateTriggerEnvelope(t, t0 + 0.44, 0.09, 0.06, 0.16);
        const pulse = b1 + 0.85 * b2 + 0.65 * b3;
        const holdEnv = evaluateTriggerEnvelope(t, t0, 0.14, hold, release);

        angles.head_deg += (-4.2 * holdEnv - 4.0 * pulse) * amp;
        angles.chest_deg += (2.5 * pulse) * amp;
        angles.spine_deg += (-2.2 * holdEnv + 1.8 * pulse) * amp;
        angles.ear_deg += (-5.5 * pulse) * amp;
        // Gentle shoulder lift on each chuckle (works naturally even while cradling box!)
        angles.an_u += 6.5 * pulse * amp;
        angles.af_u -= 6.5 * pulse * amp;
        angles.t1_deg += 9.0 * pulse * amp;
        angles.t2_deg += 12.0 * pulse * amp;
        break;
      }

      case "desk_hunch": {
        // Chilli Image 3: focused forward C-curve lean over desk/table, hip shifts back for balance, tail rises
        angles.spine_deg += 6.5 * eSpine * amp;
        angles.chest_deg += 4.5 * eSpine * amp;
        angles.head_deg += 3.8 * eHead * amp;
        angles.hip_x += -0.065 * eSpine * amp;
        angles.t1_deg += 10.0 * eEar * amp;
        angles.t2_deg += 6.0 * eEar * amp;
        break;
      }

      case "chest_tuck": {
        // Chilli Image 1: alert un-hunch back upright + casual bent free hand tucked near chest
        const side = trig.side === "far" ? "far" : "near";
        angles.spine_deg -= 5.0 * eSpine * amp;
        angles.chest_deg -= 3.5 * eSpine * amp;
        angles.hip_x += 0.045 * eSpine * amp;
        angles.hip_z += 0.025 * eSpine * amp;
        angles.head_deg -= 4.8 * eHead * amp;
        angles.ear_deg += 5.5 * eEar * amp;
        angles.t1_deg -= 5.5 * eEar * amp;
        if (side === "near") {
          const w = clamp01(eShoulder * nearFree * amp);
          angles.an_u = mix(angles.an_u, -52.0, w);
          angles.an_f = mix(angles.an_f, -68.0, clamp01(eElbow * nearFree * amp));
          angles.an_h = mix(angles.an_h, 16.0, clamp01(eHand * nearFree * amp));
        } else {
          const w = clamp01(eShoulder * farFree * amp);
          angles.af_u = mix(angles.af_u, 52.0, w);
          angles.af_f = mix(angles.af_f, 68.0, clamp01(eElbow * farFree * amp));
          angles.af_h = mix(angles.af_h, -16.0, clamp01(eHand * farFree * amp));
        }
        break;
      }

      case "open_explain": {
        // Chilli Image 2: conversational chest-open + planted-foot weight shift + open-palm gesture on free arm
        const side = trig.side === "far" ? "far" : "near";
        const dir = trig.dir ?? -1;
        angles.hip_x += 0.055 * dir * eSpine * amp;
        angles.hip_z += 0.028 * eSpine * amp;
        angles.spine_deg -= 3.8 * eSpine * amp;
        angles.chest_deg -= 3.2 * eSpine * amp;
        angles.head_deg -= 4.5 * eHead * amp;
        angles.ear_deg += 6.0 * eEar * amp;
        angles.t1_deg -= 6.5 * eEar * amp;
        if (side === "far") {
          const w = clamp01(eShoulder * farFree * amp);
          angles.af_u = mix(angles.af_u, 14.0, w);
          angles.af_f = mix(angles.af_f, -26.0, clamp01(eElbow * farFree * amp));
          angles.af_h = mix(angles.af_h, -12.0, clamp01(eHand * farFree * amp));
        } else {
          const w = clamp01(eShoulder * nearFree * amp);
          angles.an_u = mix(angles.an_u, -14.0, w);
          angles.an_f = mix(angles.an_f, 26.0, clamp01(eElbow * nearFree * amp));
          angles.an_h = mix(angles.an_h, 12.0, clamp01(eHand * nearFree * amp));
        }
        break;
      }

      case "weight_shift": {
        // Subtle planted-foot conversational weight shift (+1 forward / -1 back) with counter-balanced head/tail
        const dir = trig.dir ?? 1;
        angles.hip_x += 0.072 * dir * eSpine * amp;
        angles.spine_deg += 3.2 * dir * eSpine * amp;
        angles.chest_deg += 2.0 * dir * eSpine * amp;
        angles.head_deg -= 2.4 * dir * eHead * amp;
        angles.ear_deg += 3.5 * dir * eEar * amp;
        angles.t1_deg += 6.0 * dir * eEar * amp;
        break;
      }

      case "sofa_vault": {
        // Chilli Image 2: anticipation crouch -> springy vault over sofa backrest -> overlapping follow-through -> plush cushion bounce
        const dur = trig.dur ?? 0.84;
        const dt = t - t0;
        if (dt < 0) break;
        if (dt >= dur) {
          applyCushionLandingBounce(angles, dt - dur, amp);
          break;
        }
        const u = clamp01(dt / dur);
        const peakHeight = (trig.peakHeight ?? 0.82) * amp;
        const vaultDeg = trig.vaultDeg ?? 104;
        const endDeg = trig.endDeg ?? -44;

        const crouch = u < 0.14 ? Math.sin(Math.PI * clamp01(u / 0.14)) : 0;
        const uAir = clamp01((u - 0.10) / 0.90);
        const lift = evaluateAsymmetricArc(uAir, 0.40) * peakHeight;
        const nextLift = evaluateAsymmetricArc(clamp01(uAir + 0.025), 0.40) * peakHeight;
        const velZ = (nextLift - lift) / Math.max(0.05, dur * 0.025);

        angles.hip_z += lift - 0.16 * crouch * amp;
        angles.shadowHeight = Math.max(0, (angles.shadowHeight || 0) + lift);
        const vStretch = clamp(1 - 0.045 * crouch + 0.018 * velZ, 0.93, 1.055);
        angles.sz = (angles.sz || 1) * vStretch;
        angles.sx = (angles.sx || 1) / vStretch;

        const evalVaultHip = (uu) => {
          if (uu < 0.12) return -14.0 * Math.sin(Math.PI * clamp01(uu / 0.12));
          if (uu < 0.46) return mix(-6.0, vaultDeg, smootherstep(0.12, 0.46, uu));
          if (uu < 0.88) return mix(vaultDeg, endDeg, smootherstep(0.46, 0.88, uu));
          return endDeg;
        };
        const vaultHip = evalVaultHip(u);
        const dHip = evalVaultHip(clamp01(u + 0.025)) - evalVaultHip(clamp01(u - 0.025));
        const omega = clamp(dHip / 14.0, -1.0, 1.0);
        const handoff = u < 0.88 ? 1 : 1 - smootherstep(0.88, 1.0, u);
        angles.hip_deg = mix(angles.hip_deg, vaultHip, handoff);

        const vaultPhase = evaluateAsymmetricArc(uAir, 0.42);
        const bracePhase = Math.sin(Math.PI * clamp01((u - 0.16) / 0.48));
        // Bracing far arm reaches onto cushion while near arm tucks cleanly; scissor legs asymmetrically
        angles.af_u = mix(angles.af_u, -4.0, bracePhase * farFree);
        angles.af_f = mix(angles.af_f, 10.0, bracePhase * farFree);
        angles.an_u = mix(angles.an_u, -48.0, vaultPhase * nearFree);
        angles.an_f = mix(angles.an_f, -66.0, vaultPhase * nearFree);
        angles.ln_t = mix(angles.ln_t, -46.0 + 14.0 * Math.sin(uAir * Math.PI * 1.4), vaultPhase);
        angles.ln_s = mix(angles.ln_s, 72.0, vaultPhase);
        angles.lf_t = mix(angles.lf_t, -22.0 - 14.0 * Math.sin(uAir * Math.PI * 1.4), vaultPhase);
        angles.lf_s = mix(angles.lf_s, 52.0, vaultPhase);

        // Angular-velocity overlapping follow-through (head leads, spine/ears/3-segment tail trail rotation)
        angles.spine_deg += -9.0 * omega * amp;
        angles.chest_deg += -7.0 * omega * amp;
        angles.head_deg += (-12.0 * vaultPhase + 4.5 * omega) * amp;
        angles.ear_deg += (-14.0 * omega + 5.0 * vaultPhase) * amp;
        angles.t1_deg += (22.0 * vaultPhase - 16.0 * omega) * amp;
        angles.t2_deg += (16.0 * vaultPhase - 22.0 * omega) * amp;
        angles.t3_deg += (12.0 * vaultPhase - 28.0 * omega) * amp;
        break;
      }

      case "sofa_climb": {
        // Bluey Images 2 & 3: lively all-fours backrest crawl -> coiled push-off -> ballistic back-flop -> cushion bounce
        const climbDur = trig.climbDur ?? 0.58;
        const flopDur = trig.flopDur ?? 0.68;
        const totalDur = climbDur + flopDur;
        const dt = t - t0;
        if (dt < 0) break;
        if (dt >= totalDur) {
          applyCushionLandingBounce(angles, dt - totalDur, amp);
          break;
        }
        const peakHeight = (trig.peakHeight ?? 0.76) * amp;
        const endDeg = trig.endDeg ?? -44;

        if (dt < climbDur) {
          const p = clamp01(dt / climbDur);
          const climbIn = smootherstep(0, 0.22, p);
          const stepOsc = Math.sin(p * Math.PI * 3.8);
          const preCoil = p > 0.80 ? Math.sin(Math.PI * clamp01((p - 0.80) / 0.20)) : 0;
          angles.hip_deg = mix(angles.hip_deg, 74.0, climbIn);
          angles.hip_z += 0.14 * climbIn - 0.08 * preCoil * amp;
          const climbSq = clamp(1 - 0.04 * preCoil, 0.94, 1.02);
          angles.sz = (angles.sz || 1) * climbSq;
          angles.sx = (angles.sx || 1) / climbSq;

          angles.an_u = mix(angles.an_u, -12.0 + 20.0 * stepOsc, climbIn * nearFree);
          angles.an_f = mix(angles.an_f, 12.0 - 8.0 * Math.max(0, stepOsc), climbIn * nearFree);
          angles.af_u = mix(angles.af_u, 12.0 - 20.0 * stepOsc, climbIn * farFree);
          angles.af_f = mix(angles.af_f, -12.0 + 8.0 * Math.max(0, -stepOsc), climbIn * farFree);
          angles.ln_t = mix(angles.ln_t, -18.0 - 24.0 * stepOsc, climbIn);
          angles.ln_s = mix(angles.ln_s, 42.0, climbIn);
          angles.lf_t = mix(angles.lf_t, -18.0 + 24.0 * stepOsc, climbIn);
          angles.lf_s = mix(angles.lf_s, 42.0, climbIn);
          angles.head_deg += (-32.0 * climbIn + 4.5 * Math.sin(p * Math.PI * 4.0)) * amp;
          angles.ear_deg += -6.0 * stepOsc * climbIn * amp;
          angles.t1_deg += (16.0 * climbIn + 10.0 * stepOsc) * amp;
          angles.t2_deg += 12.0 * Math.sin(p * Math.PI * 3.8 - 0.6) * amp;
        } else {
          const fU = clamp01((dt - climbDur) / flopDur);
          const arc = evaluateAsymmetricArc(fU, 0.42) * peakHeight;
          const nextArc = evaluateAsymmetricArc(clamp01(fU + 0.025), 0.42) * peakHeight;
          const velZ = (nextArc - arc) / Math.max(0.05, flopDur * 0.025);

          angles.hip_z += arc;
          angles.shadowHeight = Math.max(0, (angles.shadowHeight || 0) + arc);
          const fStretch = clamp(1 + 0.018 * velZ, 0.94, 1.055);
          angles.sz = (angles.sz || 1) * fStretch;
          angles.sx = (angles.sx || 1) / fStretch;

          const evalFlopHip = (uu) => {
            if (uu < 0.52) return mix(74.0, -78.0, smootherstep(0, 0.52, uu));
            if (uu < 0.88) return mix(-78.0, endDeg, smootherstep(0.52, 0.88, uu));
            return endDeg;
          };
          const flopHip = evalFlopHip(fU);
          const dHip = evalFlopHip(clamp01(fU + 0.025)) - evalFlopHip(clamp01(fU - 0.025));
          const omega = clamp(dHip / 16.0, -1.0, 1.0);
          const handoff = fU < 0.88 ? 1 : 1 - smootherstep(0.88, 1.0, fU);
          angles.hip_deg = mix(angles.hip_deg, flopHip, handoff);

          const flopAir = evaluateAsymmetricArc(fU, 0.44);
          const kickN = Math.sin(fU * Math.PI * 2.4);
          const kickF = Math.sin(fU * Math.PI * 2.4 - 1.1);
          angles.an_u = mix(angles.an_u, -24.0 + 10.0 * kickN, flopAir * nearFree);
          angles.an_f = mix(angles.an_f, 22.0, flopAir * nearFree);
          angles.af_u = mix(angles.af_u, 24.0 - 10.0 * kickF, flopAir * farFree);
          angles.af_f = mix(angles.af_f, -22.0, flopAir * farFree);
          angles.ln_t = mix(angles.ln_t, -52.0 + 18.0 * kickN, flopAir);
          angles.ln_s = mix(angles.ln_s, 46.0 + 12.0 * kickN, flopAir);
          angles.lf_t = mix(angles.lf_t, -42.0 + 18.0 * kickF, flopAir);
          angles.lf_s = mix(angles.lf_s, 38.0 + 12.0 * kickF, flopAir);

          angles.spine_deg += -9.0 * omega * amp;
          angles.chest_deg += -7.0 * omega * amp;
          angles.head_deg += (16.0 * flopAir + 4.5 * omega) * amp;
          angles.ear_deg += (-14.0 * omega) * amp;
          angles.t1_deg += -16.0 * omega * amp;
          angles.t2_deg += -22.0 * omega * amp;
          angles.t3_deg += -28.0 * omega * amp;
        }
        break;
      }

      case "tumble_flop": {
        // Bingo Images 2 & 3: spring crouch -> head-first somersault arc -> open-out & plush cushion bounce
        const dur = trig.dur ?? 0.86;
        const dt = t - t0;
        if (dt < 0) break;
        if (dt >= dur) {
          applyCushionLandingBounce(angles, dt - dur, amp);
          break;
        }
        const u = clamp01(dt / dur);
        const peakHeight = (trig.peakHeight ?? 0.72) * amp;
        const endDeg = trig.endDeg ?? -84;
        const wrappedEnd = 360 + endDeg;

        const crouch = u < 0.12 ? Math.sin(Math.PI * clamp01(u / 0.12)) : 0;
        const uAir = clamp01((u - 0.08) / 0.92);
        const arc = evaluateAsymmetricArc(uAir, 0.43) * peakHeight;
        const nextArc = evaluateAsymmetricArc(clamp01(uAir + 0.025), 0.43) * peakHeight;
        const velZ = (nextArc - arc) / Math.max(0.05, dur * 0.025);

        angles.hip_z += arc - 0.14 * crouch * amp;
        angles.shadowHeight = Math.max(0, (angles.shadowHeight || 0) + arc);
        const tStretch = clamp(1 - 0.04 * crouch + 0.016 * velZ, 0.93, 1.055);
        angles.sz = (angles.sz || 1) * tStretch;
        angles.sx = (angles.sx || 1) / tStretch;

        const evalTumbleHip = (uu) => {
          if (uu < 0.08) return -8.0 * Math.sin(Math.PI * clamp01(uu / 0.08));
          if (uu < 0.52) return mix(-4.0, 162.0, smootherstep(0.08, 0.52, uu));
          if (uu < 0.90) return mix(162.0, wrappedEnd, smootherstep(0.52, 0.90, uu));
          return wrappedEnd;
        };
        const tumbleHip = evalTumbleHip(u);
        const dHip = evalTumbleHip(clamp01(u + 0.025)) - evalTumbleHip(clamp01(u - 0.025));
        const omega = clamp(dHip / 18.0, -1.0, 1.0);
        angles.hip_deg = tumbleHip;

        const airTumble = evaluateAsymmetricArc(uAir, 0.44);
        const tuckPeak = Math.sin(Math.PI * clamp01((u - 0.20) / 0.48));
        angles.an_u = mix(angles.an_u, -48.0, airTumble * nearFree);
        angles.an_f = mix(angles.an_f, -26.0, airTumble * nearFree);
        angles.af_u = mix(angles.af_u, 48.0, airTumble * farFree);
        angles.af_f = mix(angles.af_f, 26.0, airTumble * farFree);
        angles.ln_t = mix(angles.ln_t, -24.0 * tuckPeak - 8.0, airTumble);
        angles.ln_s = mix(angles.ln_s, 36.0 * tuckPeak + 10.0, airTumble);
        angles.lf_t = mix(angles.lf_t, -18.0 * tuckPeak - 6.0, airTumble);
        angles.lf_s = mix(angles.lf_s, 30.0 * tuckPeak + 8.0, airTumble);

        angles.spine_deg += (-8.0 * omega + 6.0 * tuckPeak) * amp;
        angles.chest_deg += -6.0 * omega * amp;
        angles.ear_deg += -14.0 * omega * amp;
        angles.t1_deg += -16.0 * omega * amp;
        angles.t2_deg += -22.0 * omega * amp;
        angles.t3_deg += -28.0 * omega * amp;
        break;
      }

      default:
        break;
    }
  }
}

/**
 * Enhances evaluated FK rig angles with solid-volume anatomical walk mechanics,
 * staggered joint-trigger gestures, calm breathing holds, and natural transitions.
 *
 * Strictly opt-in via `actorDef.acting.enabled` (keeping Shots 01–04 100% unchanged).
 */
export function applyLivingBodyPerformance(
  angles,
  t,
  pathState,
  sceneConfig,
  { actorId = "", transcript = [], exprKey = "torso_smile", faceState = null } = {},
) {
  const acting = sceneConfig?.acting;
  if (!acting || acting.enabled === false) return angles;

  // Solid-volume rule: NEVER apply rubbery FFD warping that makes 2D art look like jello
  angles.ffdSkew = 0;
  angles.ffdBend = 0;
  angles.ffdBulge = 0;

  const choreo = sceneConfig.choreography || {};
  const seed = hashSeed(actorId || sceneConfig.id || "actor");
  const energy = acting.bodyEnergy ?? 1.0;

  const runAmt = sampleMaxEnvelope(choreo.runs, t);
  const jumpAmt = sampleMaxEnvelope(choreo.jumps, t);
  const sitAmt = sampleMaxEnvelope(choreo.sits, t);
  const loungeAmt = sampleMaxEnvelope(choreo.lounges, t);
  const writeAmt = sampleMaxEnvelope(choreo.writes, t);
  const carryAmt = sampleMaxEnvelope(choreo.carries, t);
  const cradleAmt = sampleMaxEnvelope(choreo.cradles, t);
  const deskHoldAmt = sampleMaxEnvelope(choreo.deskHoldTurn, t);
  const reachAmt = sampleMaxEnvelope(choreo.reaches, t);

  angles.hip_x = angles.hip_x || 0;
  angles.hip_deg = angles.hip_deg || 0;
  angles.footPlantWeight = clamp01(1 - runAmt - jumpAmt - sitAmt - loungeAmt);

  // Engaged writing C-curve posture + hip counter-balance + tail lift (Chilli Image 3)
  if (writeAmt > 0.001) {
    angles.spine_deg += 5.2 * writeAmt * energy;
    angles.chest_deg += 3.8 * writeAmt * energy;
    angles.hip_x += -0.072 * writeAmt * energy;
    angles.t1_deg += 11.0 * writeAmt * energy;
    angles.t2_deg += 6.0 * writeAmt * energy;
  }

  // 1. Asymmetric Anatomical Walk Cycle (58% grounded stance + 42% snappy knee-led swing)
  applyAnatomicalWalkCycle(angles, t, pathState, choreo, { runAmt, carryAmt, energy });

  // 2. Clean Critically-Damped Braking Settle when coming to a stop from walking
  for (const [, , rOutStart, rEnd] of choreo.runs ?? []) {
    const stopT = (rOutStart + rEnd) * 0.5;
    const brakeSettle = evaluateTriggerEnvelope(t, stopT, 0.11, 0.04, 0.22);
    if (brakeSettle > 1e-4) {
      angles.spine_deg += 3.2 * brakeSettle * energy;
      angles.chest_deg += 2.2 * brakeSettle * energy;
      angles.head_deg -= 2.8 * brakeSettle * energy;
      angles.ear_deg -= 4.5 * brakeSettle * energy;
    }
  }

  // 3. Calm Moving Hold (Quiet Human Breathing — NO constant sinusoidal body wobble!)
  // Stillness contrast makes triggered gestures read crisp and human.
  const calmWeight = clamp01(1 - 0.90 * runAmt - 0.90 * jumpAmt);
  const breathPhase = t * 1.65 + seed * 6.283; // ~3.8s calm human breath cycle
  const breath = Math.sin(breathPhase);
  const breathLag = Math.sin(breathPhase - 0.55);

  const breathScale = 0.006 * breath * calmWeight * energy;
  angles.sz = (angles.sz || 1) * (1 + breathScale);
  angles.sx = (angles.sx || 1) / (1 + breathScale);
  angles.chest_deg += 0.8 * breath * calmWeight * energy;
  angles.head_deg += -0.7 * breathLag * calmWeight * energy;
  angles.ear_deg += -1.5 * breathLag * calmWeight * energy;

  // 4. Anatomical Follow-Through on Choreography Transitions (sits / reaches / turns)
  const dt = 0.04;
  const velAt = (windows, time) => (sampleMaxEnvelope(windows, time + dt) - sampleMaxEnvelope(windows, time - dt)) / (2 * dt);
  const sitVel = velAt(choreo.sits, t);
  const sitVelLag = velAt(choreo.sits, t - 0.10);
  const reachVel = velAt(choreo.reaches, t - 0.08);
  const deskTurnVel = velAt(choreo.deskHoldTurn, t - 0.09);

  angles.spine_deg += clamp(sitVel * 1.8, -4.5, 4.5) * energy;
  angles.chest_deg += clamp(sitVelLag * 2.0, -5.0, 5.0) * energy;
  angles.head_deg += clamp(-sitVelLag * 3.0 + reachVel * 2.2 + deskTurnVel * 3.2, -7.5, 7.5) * energy;
  angles.ear_deg += clamp(-sitVelLag * 5.0 - velAt(choreo.jumps, t - 0.11) * 6.5, -10.0, 10.0) * energy;

  // 5. Restrained Speech Micro-Cadence (Real gestures come from discrete `triggers`, not flapping!)
  const speech = getSpeechEnvelope(t, actorId, transcript, exprKey);
  if (speech.speaking > 0.01) {
    const speakW = speech.speaking * calmWeight * energy;
    const standW = angles.footPlantWeight ?? 1;
    const talkMicro = Math.sin(t * 5.6 + seed * 2.5) * speech.syllable;
    angles.head_deg += (-2.0 * speech.accent + 1.4 * talkMicro) * speakW;
    angles.chest_deg += (1.1 * speech.accent) * speakW * (1 - 0.4 * writeAmt);
    angles.ear_deg += (2.5 * speech.accent) * speakW;
    angles.hip_x += 0.018 * speech.accent * speakW * standW * (1 - 0.7 * writeAmt);
    angles.hip_z += 0.010 * speech.accent * speakW * standW * (1 - 0.5 * writeAmt);
  }

  // 6. Staggered Anatomical Triggers (`acting.triggers`)
  const triggers = acting.triggers || acting.beats;
  applyAnatomicalTriggers(angles, t, triggers, { jumpAmt, sitAmt, writeAmt, carryAmt, cradleAmt, deskHoldAmt, energy });
  angles.hip_x = clamp(angles.hip_x, -0.14, 0.14);
  if (Math.abs(angles.hip_deg) > 1.0) angles.footPlantWeight = 0;

  // 7. Eye-Lead Head Follow (Head tracks gaze height gently ~100ms after eyes dart)
  if (faceState?.enabled) {
    const gazeHeadTilt = -faceState.baseGazeY * 5.0 * calmWeight * energy;
    angles.head_deg += gazeHeadTilt;
  }

  // 8. Calm Resting Arm Settle & Natural Tail Wag
  const armIdleNear = clamp01(1 - runAmt - writeAmt - carryAmt - cradleAmt - deskHoldAmt);
  const armIdleFar = clamp01(1 - runAmt - writeAmt - cradleAmt - reachAmt);
  angles.an_u += 1.6 * breathLag * armIdleNear * energy;
  angles.an_f += 1.8 * Math.sin(breathPhase - 0.85) * armIdleNear * energy;
  angles.af_u -= 1.4 * breathLag * armIdleFar * energy;
  angles.af_f -= 1.6 * Math.sin(breathPhase - 0.85) * armIdleFar * energy;

  // Tail stays calm when quiet and wags gently when happy/speaking
  const tailJoy = 0.35 + 0.65 * speech.speaking + (exprKey === "torso_laugh" || exprKey === "torso_grin_ee" ? 0.9 : 0);
  const tailFreq = 4.2 + 1.8 * speech.speaking;
  const tailAmp = 4.5 * tailJoy * calmWeight * energy;
  angles.t1_deg += tailAmp * 0.7 * Math.sin(tailFreq * t + seed * 5.0);
  angles.t2_deg += tailAmp * 1.0 * Math.sin(tailFreq * t + seed * 5.0 - 0.6);
  angles.t3_deg += tailAmp * 1.25 * Math.sin(tailFreq * t + seed * 5.0 - 1.15);

  return angles;
}
