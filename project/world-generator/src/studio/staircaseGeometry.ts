/**
 * Shared 3D Staircase Geometry & Discrete Footfall Evaluator for `living_stairs`.
 *
 * Pure TypeScript (zero Three.js / DOM dependencies) so BOTH the 3D hybrid stage builder
 * (`hybridStageBuilder.ts`) and the 1-shot choreography (`oneShotChoreography.ts`) read the
 * exact same step surfaces, guaranteeing 0.000m gap between character paws and 3D stair treads.
 */

export interface StairStepDef {
  id: string;
  flight: 'upper' | 'landing' | 'lower';
  /** Center X of walkable tread in world meters */
  x: number;
  /** Exact walkable top surface Y in world meters (0 = living room hardwood floor) */
  topY: number;
  /** Center Z of walkable tread in world meters */
  z: number;
  /** Tread width along X */
  width: number;
  /** Tread depth along Z */
  depth: number;
  /** Vertical riser height below topY */
  riserHeight: number;
  /** Natural character facing yaw (radians) while descending this step */
  facingRotY: number;
}

export interface StairHandrailSegmentDef {
  id: string;
  start: [number, number, number];
  end: [number, number, number];
  thickness: number;
  height: number;
}

/**
 * 10 walkable 3D orange stair treads aligned pixel-for-pixel to `living_stairs_clean_plate`
 * under the 85mm locked 2.5D camera (`groundOffsetY = -0.82`) while holding true 3D volume
 * in 3/4, High-Angle, and Orbit 3D views.
 */
export const LIVING_STAIRS_STEPS: readonly StairStepDef[] = [
  // Upper diagonal flight descending along +X (run along X = 0.20m, hallway width along Z = 0.56m — zero clipping into next step!)
  {id: 'upper_0', flight: 'upper', x: 2.74, topY: 1.96, z: -1.94, width: 0.21, depth: 0.56, riserHeight: 0.22, facingRotY: 0.48},
  {id: 'upper_1', flight: 'upper', x: 2.91, topY: 1.76, z: -1.89, width: 0.21, depth: 0.56, riserHeight: 0.21, facingRotY: 0.45},
  {id: 'upper_2', flight: 'upper', x: 3.08, topY: 1.56, z: -1.84, width: 0.21, depth: 0.56, riserHeight: 0.21, facingRotY: 0.40},
  {id: 'upper_3', flight: 'upper', x: 3.25, topY: 1.36, z: -1.79, width: 0.21, depth: 0.56, riserHeight: 0.21, facingRotY: 0.24},
  {id: 'upper_4', flight: 'upper', x: 3.42, topY: 1.16, z: -1.74, width: 0.21, depth: 0.56, riserHeight: 0.21, facingRotY: 0.22},
  {id: 'upper_5', flight: 'upper', x: 3.58, topY: 0.94, z: -1.68, width: 0.22, depth: 0.56, riserHeight: 0.22, facingRotY: 0.12},
  // Corner turn landing
  {id: 'landing', flight: 'landing', x: 3.68, topY: 0.68, z: -1.52, width: 0.56, depth: 0.44, riserHeight: 0.24, facingRotY: -0.08},
  // Lower 3 front-facing steps descending along +Z (depth along Z = 0.22m — zero clipping into step behind!)
  {id: 'lower_0', flight: 'lower', x: 3.60, topY: 0.44, z: -1.32, width: 0.68, depth: 0.22, riserHeight: 0.22, facingRotY: -0.22},
  {id: 'lower_1', flight: 'lower', x: 3.52, topY: 0.24, z: -1.12, width: 0.70, depth: 0.22, riserHeight: 0.20, facingRotY: -0.40},
  {id: 'lower_2', flight: 'lower', x: 3.42, topY: 0.08, z: -0.92, width: 0.72, depth: 0.22, riserHeight: 0.10, facingRotY: -0.72},
];

/** Floor touchdown point immediately forward-left off the bottom step, cleanly clearing the front newel post */
export const LIVING_STAIRS_FLOOR_EXIT = {
  x: 2.94,
  y: 0.0,
  z: -0.56,
  rotY: -1.12,
} as const;

/**
 * 3D coral handrail geometry shown exclusively in Orbit 3D / 3/4 / High-Angle views
 * (hidden in Locked 2.5D so there is zero double-drawing over the hand-painted 2D staircase plate).
 */
export const LIVING_STAIRS_HANDRAILS: readonly StairHandrailSegmentDef[] = [
  {
    id: 'upper_rail',
    start: [2.04, 2.64, -1.60],
    end: [3.34, 0.92, -1.24],
    thickness: 0.11,
    height: 0.12,
  },
  {
    id: 'lower_rail',
    start: [3.34, 0.92, -1.24],
    end: [3.02, 0.52, -0.94],
    thickness: 0.11,
    height: 0.12,
  },
];

export interface StairFootfallScheduleEntry {
  /** Index into LIVING_STAIRS_STEPS, or -1 for LIVING_STAIRS_FLOOR_EXIT */
  stepIndex: number;
  /** Time (seconds) when character is firmly planted on this step */
  arriveSec: number;
  /** Time (seconds) when character lifts off toward the next step */
  leaveSec: number;
}

/**
 * Timed discrete step-by-step descent schedule (0.0s .. 3.10s).
 * Notice the natural Bluey-style rhythm: brief planted stance on every 3D tread,
 * longer playful hesitation hold on `upper_3` (1.00s..1.48s), then crisp descent
 * down the lower steps onto the hardwood floor.
 */
export const STAIR_DESCENT_SCHEDULE: readonly StairFootfallScheduleEntry[] = [
  {stepIndex: 0, arriveSec: 0.0, leaveSec: 0.24},
  {stepIndex: 1, arriveSec: 0.42, leaveSec: 0.56},
  {stepIndex: 2, arriveSec: 0.74, leaveSec: 0.86},
  // Hesitation pause squarely planted on mid-stair step 3
  {stepIndex: 3, arriveSec: 1.04, leaveSec: 1.48},
  {stepIndex: 4, arriveSec: 1.66, leaveSec: 1.76},
  {stepIndex: 5, arriveSec: 1.92, leaveSec: 2.02},
  {stepIndex: 6, arriveSec: 2.16, leaveSec: 2.26},
  {stepIndex: 7, arriveSec: 2.40, leaveSec: 2.48},
  {stepIndex: 8, arriveSec: 2.62, leaveSec: 2.70},
  {stepIndex: 9, arriveSec: 2.82, leaveSec: 2.90},
  {stepIndex: -1, arriveSec: 3.10, leaveSec: 3.10},
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * clamp01(t);
}

function getStepAnchor(stepIndex: number): {x: number; y: number; z: number; rotY: number} {
  if (stepIndex < 0 || stepIndex >= LIVING_STAIRS_STEPS.length) {
    return {
      x: LIVING_STAIRS_FLOOR_EXIT.x,
      y: LIVING_STAIRS_FLOOR_EXIT.y,
      z: LIVING_STAIRS_FLOOR_EXIT.z,
      rotY: LIVING_STAIRS_FLOOR_EXIT.rotY,
    };
  }
  const s = LIVING_STAIRS_STEPS[stepIndex];
  return {x: s.x, y: s.topY, z: s.z, rotY: s.facingRotY};
}

export interface StairFootfallPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
  /** 0 when firmly planted on a 3D step tread, >0 during brief step-down transition */
  stepLiftFactor: number;
  /** Current or landing step index (-1 for floor) */
  stepIndex: number;
  /** True when firmly planted flat on a 3D step surface */
  isPlanted: boolean;
}

/**
 * Evaluates crisp, non-floating discrete stair-stepping coordinates anchored directly
 * onto `LIVING_STAIRS_STEPS`.
 */
export function evaluateDiscreteStairDescent(tSec: number): StairFootfallPose {
  const schedule = STAIR_DESCENT_SCHEDULE;
  if (tSec <= schedule[0].arriveSec) {
    const a = getStepAnchor(schedule[0].stepIndex);
    return {...a, stepLiftFactor: 0, stepIndex: schedule[0].stepIndex, isPlanted: true};
  }

  const last = schedule[schedule.length - 1];
  if (tSec >= last.arriveSec) {
    const a = getStepAnchor(last.stepIndex);
    return {...a, stepLiftFactor: 0, stepIndex: last.stepIndex, isPlanted: true};
  }

  for (let i = 0; i < schedule.length; i++) {
    const cur = schedule[i];
    // Firmly planted stance flat on step_i.topY (zero vertical floating!)
    if (tSec >= cur.arriveSec && tSec <= cur.leaveSec) {
      const a = getStepAnchor(cur.stepIndex);
      return {...a, stepLiftFactor: 0, stepIndex: cur.stepIndex, isPlanted: true};
    }

    // Crisp step-down arc from cur -> next
    const next = schedule[i + 1];
    if (next && tSec > cur.leaveSec && tSec < next.arriveSec) {
      const u = clamp01((tSec - cur.leaveSec) / Math.max(1e-4, next.arriveSec - cur.leaveSec));
      const a = getStepAnchor(cur.stepIndex);
      const b = getStepAnchor(next.stepIndex);
      const s = smoothstep(u);
      // Small natural foot-clearing lift over step edge, then crisp touchdown on b.y
      const liftArc = Math.sin(u * Math.PI);
      const edgeClearance = 0.032 * liftArc;
      // Slightly delayed drop curve so foot clears riser cleanly before descending onto next tread
      const dropCurve = Math.pow(s, 1.15);
      return {
        x: lerp(a.x, b.x, s),
        y: lerp(a.y, b.y, dropCurve) + edgeClearance,
        z: lerp(a.z, b.z, s),
        rotY: lerpAngle(a.rotY, b.rotY, s),
        stepLiftFactor: liftArc * 0.42,
        stepIndex: u < 0.5 ? cur.stepIndex : next.stepIndex,
        isPlanted: false,
      };
    }
  }

  const fallback = getStepAnchor(last.stepIndex);
  return {...fallback, stepLiftFactor: 0, stepIndex: last.stepIndex, isPlanted: true};
}
