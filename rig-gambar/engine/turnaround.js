/**
 * Pure, DOM-free 2D turnaround kinematics module for Puppet Studio 2D.
 *
 * Replaces abrupt cardboard-like horizontal flips with organic cartoon body turns:
 * 1. Automatic `front`/`back` bridge view synthesis when a multi-angle character pack
 *    transitions directly between `left` and `right`.
 * 2. Symmetric facing-sign preservation across `front`/`back` poses so limbs & tail
 *    never double-flip during camera glances (e.g. `left -> front -> left`).
 * 3. Continuous turnaround secondary motion: anticipation dip, pivot foot lift,
 *    head-lead / hip-lag torsional twist, automatic 2-frame turn-blink, arm wrap-in,
 *    delayed tail whip, and damped overshoot settle.
 */
import { clamp01 } from "./math.js";

export const NEUTRAL_TURN = Object.freeze({
  active: false,
  pulse: 0,
  anticipation: 0,
  followThrough: 0,
  squashX: 1,
  stretchZ: 1,
  yaw: 1,
  torsoTwist: 0,
  headLeadX: 0,
  hipLagX: 0,
  blinkPhase: null,
  pivotLift: 0,
  armTuck: 0,
  tailLagDeg: 0,
  headDipDeg: 0,
  spineTwistDeg: 0,
});

function isSideView(v) {
  return v === "left" || v === "right";
}

function isCardView(v) {
  return v === "front" || v === "back";
}

/**
 * Inspects sorted keyframes and derives:
 * - `bridgeWindows`: synthesized `front`/`back` poses for direct `left <-> right` turns
 *   when the character pack provides the corresponding card-facing torso sprite.
 * - `transitions`: timestamped turnaround events driving organic anticipation, twist,
 *   blink, foot pivot, arm tuck, and tail follow-through.
 */
export function buildKeyframeTurnPlan(kfs, charConfig = null, pathCfg = {}) {
  const sprites = charConfig?.sprites || {};
  const hasFront = Boolean(sprites.torso_front);
  const hasBack = Boolean(sprites.torso_back);
  const defaultTurnVia = pathCfg.turnVia === "back" ? "back" : "front";

  const bridgeWindows = [];
  const transitions = [];

  for (let k = 0; k < kfs.length - 1; k++) {
    const a = kfs[k];
    const b = kfs[k + 1];
    const va = a.view ?? "right";
    const vb = b.view ?? va;
    if (va === vb) continue;

    const dt = Math.max(0.04, b.t - a.t);
    const tMid = (a.t + b.t) * 0.5;
    const isDirect180 = isSideView(va) && isSideView(vb) && va !== vb;

    if (isDirect180) {
      const requestedVia = a.turnVia || b.turnVia || defaultTurnVia;
      let bridgeView = null;
      if (requestedVia === "back" && hasBack) bridgeView = "back";
      else if (requestedVia === "front" && hasFront) bridgeView = "front";
      else if (hasFront) bridgeView = "front";
      else if (hasBack) bridgeView = "back";

      const bridgeHalf = bridgeView ? Math.min(0.068, dt * 0.26) : 0;
      if (bridgeView && bridgeHalf >= 0.025) {
        bridgeWindows.push({
          tStart: tMid - bridgeHalf,
          tMid,
          tEnd: tMid + bridgeHalf,
          view: bridgeView,
          fromView: va,
          toView: vb,
        });
      }

      transitions.push({
        tSwitch: tMid,
        halfDur: Math.min(0.24, Math.max(0.15, dt * 0.65)),
        fromView: va,
        toView: vb,
        kind: bridgeView ? "bridged180" : "flip180",
        dir: vb === "right" ? 1 : -1,
        hasBridge: Boolean(bridgeView),
      });
    } else {
      // Explicit quarter-turn (e.g. left -> front or front -> right)
      transitions.push({
        tSwitch: tMid,
        halfDur: Math.min(0.20, Math.max(0.12, dt * 0.55)),
        fromView: va,
        toView: vb,
        kind: "quarter",
        dir: vb === "right" || va === "left" ? 1 : -1,
        hasBridge: isCardView(va) || isCardView(vb),
      });
    }
  }

  return { bridgeWindows, transitions };
}

/**
 * Resolves the active `view` and facing sign `fxSign` (+1 or -1) at time `t`,
 * applying synthesized multi-angle bridges and smart sign preservation on
 * symmetrical `front`/`back` views so limbs never double-flip on camera glances.
 */
export function resolveKeyframeFacing(t, rawView, kfs, turnPlan) {
  // 1. Check synthesized bridge window (direct right <-> left on multi-angle packs)
  for (const bw of turnPlan.bridgeWindows) {
    if (t >= bw.tStart && t <= bw.tEnd) {
      // First half keeps outgoing side's fxSign; second half flips seamlessly
      // right at the center of the symmetrical front/back torso.
      const fxSign = t < bw.tMid
        ? (bw.fromView === "left" ? -1 : 1)
        : (bw.toView === "left" ? -1 : 1);
      return { view: bw.view, fxSign };
    }
  }

  // 2. Standard side views directly dictate fxSign
  if (rawView === "left") return { view: "left", fxSign: -1 };
  if (rawView === "right") return { view: "right", fxSign: 1 };

  // 3. Explicit symmetrical card view (`front` / `back`):
  //    Find nearest preceding and following side views in keyframes.
  //    - `left -> front -> left`: keep fxSign = -1 throughout (zero limb flip!)
  //    - `right -> front -> right`: keep fxSign = +1 throughout
  //    - `right -> front -> left` (or vice versa): flip cleanly at the center of the front window.
  let prevSide = null;
  let nextSide = null;
  let cardStart = t;
  let cardEnd = t;

  for (let i = 0; i < kfs.length; i++) {
    const v = kfs[i].view ?? "right";
    if (kfs[i].t <= t) {
      if (isSideView(v)) {
        prevSide = v;
        cardStart = kfs[i].t;
      }
    } else if (nextSide === null && isSideView(v)) {
      nextSide = v;
      cardEnd = kfs[i].t;
      break;
    }
  }

  if (prevSide && nextSide) {
    if (prevSide === nextSide) {
      return { view: rawView, fxSign: prevSide === "left" ? -1 : 1 };
    }
    const mid = (cardStart + cardEnd) * 0.5;
    const activeSide = t < mid ? prevSide : nextSide;
    return { view: rawView, fxSign: activeSide === "left" ? -1 : 1 };
  }
  if (prevSide) {
    return { view: rawView, fxSign: prevSide === "left" ? -1 : 1 };
  }
  if (nextSide) {
    return { view: rawView, fxSign: nextSide === "left" ? -1 : 1 };
  }
  return { view: rawView, fxSign: 1 };
}

/**
 * Evaluates smooth, volumetric turnaround kinematics at time `t`.
 * All values decay cleanly to neutral outside turnaround windows.
 */
export function evaluateTurnaroundState(t, transitions = []) {
  if (!transitions || transitions.length === 0) return NEUTRAL_TURN;

  let best = null;
  let bestAbsU = Infinity;

  for (const tr of transitions) {
    const u = (t - tr.tSwitch) / Math.max(0.05, tr.halfDur);
    if (Math.abs(u) < 1.35 && Math.abs(u) < bestAbsU) {
      bestAbsU = Math.abs(u);
      best = { tr, u };
    }
  }

  if (!best) return NEUTRAL_TURN;

  const { tr, u } = best;
  const isFull180 = tr.kind === "flip180";
  const isBridged = tr.kind === "bridged180";
  const strength = isFull180 ? 1.0 : isBridged ? 0.85 : 0.62;

  // Bell curve centered on the exact view swap (u = 0)
  const pulse = Math.exp(-Math.pow(u / 0.44, 2));

  // Anticipation curve peaking just before the swap (u ≈ -0.45)
  const anticipation = u < 0 ? Math.exp(-Math.pow((u + 0.45) / 0.42, 2)) * clamp01(-u / 0.12) : 0;

  // Damped elastic follow-through settling after the swap (u > 0)
  const followThrough =
    u > 0 ? Math.exp(-3.2 * u) * Math.sin(Math.PI * 1.35 * u) * clamp01(u / 0.08) : 0;

  // Keep full chunky Bluey volume (NO horizontal squishing / gepeng: always >= 0.96!).
  // Subtle micro-elasticity only, never flattening the silhouette.
  const squashDepth = isFull180 ? 0.035 : isBridged ? 0.025 : 0.015;
  const squashX = Math.max(
    0.96,
    1.0 - squashDepth * pulse + 0.012 * strength * Math.max(0, followThrough),
  );
  const stretchZ = 1.0 + squashDepth * 0.25 * pulse - 0.008 * strength * Math.max(0, followThrough);

  // Continuous 2.5D cylindrical yaw (-1 = left, 0 = front, +1 = right) for separated
  // eyes/mouth/ear rigs (CelAction2D / Bluey style: body stays solid while facial features slide).
  const fromYaw = tr.fromView === "left" ? -1 : tr.fromView === "right" ? 1 : 0;
  const toYaw = tr.toView === "left" ? -1 : tr.toView === "right" ? 1 : 0;
  const yawProgress = clamp01((u + 1.0) * 0.5);
  const yawSmooth = yawProgress * yawProgress * (3 - 2 * yawProgress);
  const yaw = fromYaw + (toYaw - fromYaw) * yawSmooth;

  // Gentle head-lead / hip-lag torsional curve (kept subtle so face proportions stay crisp)
  let torsoTwist = 0;
  if (u < 0) {
    torsoTwist = -Math.exp(-Math.pow((u + 0.26) / 0.40, 2)) * strength;
  } else {
    torsoTwist =
      (Math.exp(-Math.pow((u - 0.20) / 0.36, 2)) + 0.25 * followThrough) * strength;
  }

  const headLeadX = torsoTwist * 0.065;
  const hipLagX = -torsoTwist * 0.025;

  // Classic 2D animation turn-blink (used automatically if character has blink sprites)
  let blinkPhase = null;
  if (strength >= 0.60) {
    if (pulse > 0.72) blinkPhase = "blink";
    else if (pulse > 0.40) blinkPhase = "halfblink";
  }

  // Foot pivot lift & body weight dip so the character steps through the turn
  const pivotLift = 0.14 * strength * pulse;

  // Arms tuck closer to body at peak turn (conservation of angular momentum)
  const armTuck = 0.75 * strength * pulse;

  // Delayed tail whip: lags behind turn and snaps through on follow-through
  const tailWave =
    u < 0
      ? -10.0 * anticipation
      : 22.0 * Math.exp(-2.8 * u) * Math.sin(Math.PI * 1.15 * u);
  const tailLagDeg = tailWave * strength;

  // Subtle head arc dip down on pivot + spring recovery
  const headDipDeg = (5.5 * pulse - 4.2 * followThrough) * strength;
  const spineTwistDeg = (3.8 * anticipation - 4.5 * followThrough) * strength;

  return {
    active: true,
    pulse,
    anticipation,
    followThrough,
    squashX,
    stretchZ,
    yaw,
    torsoTwist,
    headLeadX,
    hipLagX,
    blinkPhase,
    pivotLift,
    armTuck,
    tailLagDeg,
    headDipDeg,
    spineTwistDeg,
  };
}

/**
 * Applies smooth turnaround secondary motion onto evaluated FK rig angles.
 * Safe for constrained presets (e.g. `toycar_natural`) when `lockLimbs` is true.
 */
export function applyTurnaroundToAngles(angles, pathState, { lockLimbs = false } = {}) {
  const turn = pathState?.turn;
  if (!turn || !turn.active) {
    angles.turnTwist = 0;
    angles.turnHeadLeadX = 0;
    angles.turnHipLagX = 0;
    return angles;
  }

  // Gentle weight dip at pivot + volume-preserving vertical stretch
  const weightDip = -0.055 * turn.pulse + 0.02 * turn.followThrough;
  if (!lockLimbs) {
    angles.hip_z += weightDip;
    angles.sz *= turn.stretchZ;
    angles.sx = (angles.sx || 1) / Math.max(0.92, turn.stretchZ);

    // Subtle pivot step: lift near foot slightly while planting far foot
    angles.ln_lift = (angles.ln_lift || 0) + turn.pivotLift;
    angles.ln_s = (angles.ln_s || 0) + 14.0 * turn.pulse;
    angles.lf_s = (angles.lf_s || 0) + 8.0 * turn.anticipation;

    // Wrap arms softly inward toward torso during peak pivot, then release
    const armScale = turn.armTuck;
    angles.an_u += 14.0 * armScale - 6.0 * turn.followThrough;
    angles.an_f -= 18.0 * armScale;
    angles.af_u -= 14.0 * armScale - 6.0 * turn.followThrough;
    angles.af_f += 16.0 * armScale;
  }

  // Head-dip arc, torso lead, ear drag, and delayed tail whip apply cleanly to all rigs
  angles.spine_deg += turn.spineTwistDeg;
  angles.chest_deg += turn.spineTwistDeg * 0.75 + 2.2 * turn.pulse;
  angles.head_deg += turn.headDipDeg;
  angles.ear_deg += -5.0 * turn.pulse + 4.5 * turn.followThrough;

  angles.t1_deg += turn.tailLagDeg * 0.55;
  angles.t2_deg += turn.tailLagDeg * 0.85;
  angles.t3_deg += turn.tailLagDeg * 1.15;

  angles.turnTwist = turn.torsoTwist;
  angles.turnHeadLeadX = turn.headLeadX;
  angles.turnHipLagX = turn.hipLagX;
  return angles;
}
