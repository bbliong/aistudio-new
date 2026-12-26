import {HandShapeName, RigType, ROOM_PLATES, RoomPlateId, StageCameraMode} from './catalog';
import {Locked25DViewState} from './stageLogic';
import {
  evaluateDiscreteStairDescent,
  LIVING_STAIRS_FLOOR_EXIT,
  LIVING_STAIRS_STEPS,
} from './staircaseGeometry';

export type OneShotId = 'stairs_to_sofa' | 'ball_chase' | 'bed_toss';

export type OneShotPhaseId =
  | 'stairs_start'
  | 'stairs_hesitate'
  | 'walk_to_sofa'
  | 'hop_to_sofa'
  | 'sofa_laugh'
  | 'sofa_relax'
  | 'cut1_front_wide'
  | 'cut2_side_chase'
  | 'cut3_low_loom'
  | 'cut4_shock_impact'
  | 'cut5_whoosh_clear'
  | 'cut6_floor_splat'
  | 'bed_prep_toss1'
  | 'bed_toss1_bounce'
  | 'bed_scoop_launch2'
  | 'bed_air_ceiling_dutch'
  | 'bed_splat_landing';

export interface OneShotOrbitCameraState {
  position: [number, number, number];
  target: [number, number, number];
  fovDeg: number;
  rollRad?: number;
}

export interface OneShotYogaBallState {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  radius: number;
  spinX: number;
  spinZ: number;
  squashX: number;
  squashY: number;
  squashZ: number;
  impactBurst: number;
}

export interface OneShotSwivelChairState {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  rotY: number;
  tiltZ?: number;
}

export interface OneShotFaceRigState {
  /** Eyebrow vertical lift [-1..+1]: +1 = high surprised/ecstatic brows, -1 = low furrowed effort */
  browRaise?: number;
  /** Eyebrow inner-corner tilt [-1..+1]: +1 = cheeky/effort V-angle, -1 = worried/dizzy ^-angle */
  browTilt?: number;
  /** Ear perk [-1..+1]: +1 = alert perked ears, -1 = pinned/flattened ears in wind or splat */
  earPerk?: number;
  /** Rosy cheek blush emphasis [0..1] for giggles, big laughs, and dizzy splat */
  blushBoost?: number;
  /** Additive Head bone pitch (rad): negative looks UP at flying kid, positive dips/nods down */
  headPitch?: number;
  /** Additive Head bone yaw (rad): turns head gently toward camera/partner so expressions read clearly */
  headYaw?: number;
  /** Additive Head bone roll (rad): playful cartoon head-tilt acting accent */
  headRoll?: number;
}

export interface OneShotSupportingActorState {
  role: 'parent' | 'sibling';
  visible: boolean;
  x: number;
  y: number;
  z: number;
  rotY: number;
  bodyPitchRad?: number;
  bodyRollRad?: number;
  scaleMultiplier: number;
  groundFeet: boolean;
  centerHorizontal: boolean;
  airFactor: number;
  isSeatedOnSofa: boolean;
  actionName: string;
  clipTimeSec: number;
  morphWeights: Record<string, number>;
  faceRig?: OneShotFaceRigState;
  handLeft: HandShapeName;
  handRight: HandShapeName;
}

export interface OneShotFrameState {
  timeSec: number;
  durationSec: number;
  phaseId: OneShotPhaseId;
  phaseLabel: string;
  expressionLabel: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  /** Optional body pitch/roll accents for dynamic lean or comic floor splat */
  bodyPitchRad?: number;
  bodyRollRad?: number;
  /** Allows hiding actor cleanly during empty corridor whoosh beats */
  actorVisible?: boolean;
  /** Calibrated actor scale multiplier so character fits stairs, doors, and sofa like a Bluey episode */
  scaleMultiplier: number;
  /** Pin actual animated lowest foot bone to y=0 inside wrapper (prevents baked clip floating on stairs) */
  groundFeet: boolean;
  /** Cancel baked horizontal root-bone drift inside clips so character stays squarely on the path */
  centerHorizontal: boolean;
  /** Extra vertical air-lift factor [0..1] for subtle mid-air contact shadow softening */
  airFactor: number;
  /** True when the character is seated on the sofa/bed cushion (drives auto squish) */
  isSeatedOnSofa: boolean;
  /** True during the brief touchdown window onto the sofa/bed cushion to fire a spring bounce */
  triggerSofaImpact: boolean;
  /** Optional identifier so multi-impact scenes (e.g. Kid #1 + Kid #2 landings) trigger separate bounces */
  impactId?: string;
  actionName: string;
  clipTimeSec: number;
  morphWeights: Record<string, number>;
  /** Optional procedural facial acting (eyebrow lift/tilt, ear perk, rosy blush boost) */
  faceRig?: OneShotFaceRigState;
  handLeft: HandShapeName;
  handRight: HandShapeName;
  /** Camera mode for this frame/cut ('locked25d' by default) */
  cameraMode?: StageCameraMode;
  view25d: Locked25DViewState;
  /** Exact Orbit 3D camera framing when cameraMode === 'orbit3d' */
  orbitCamera?: OneShotOrbitCameraState;
  /** Optional giant 3D yoga ball state (active during 'ball_chase') */
  yogaBall?: OneShotYogaBallState;
  /** Optional 3D pastel swivel desk chair state (active during 'bed_toss') */
  swivelChair?: OneShotSwivelChairState;
  /** Optional supporting cast poses synchronized with the star character (e.g. Parent + Sibling in 'bed_toss') */
  extraActors?: OneShotSupportingActorState[];
  /** When true, hides room center 3D props so unobstructed corridors or sky/ceiling cuts stay clean */
  hideRoomProps?: boolean;
  /** When true, switches camera instantaneously (hard editorial cut) instead of damping */
  hardCut?: boolean;
}

export const STAIRS_TO_SOFA_DURATION_SEC = 10.5;
export const BALL_CHASE_DURATION_SEC = 5.8;
export const BED_TOSS_DURATION_SEC = 6.6;

export function getOneShotDurationSec(id: OneShotId): number {
  if (id === 'ball_chase') return BALL_CHASE_DURATION_SEC;
  if (id === 'bed_toss') return BED_TOSS_DURATION_SEC;
  return STAIRS_TO_SOFA_DURATION_SEC;
}

const LIVING_STAIRS_SOFA =
  ROOM_PLATES.find((r) => r.id === 'living_stairs')?.sofaSeatPosition ?? {
    x: -0.18,
    y: 0.42,
    z: 0.84,
  };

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

interface ExpressionKeyframe {
  t: number;
  label: string;
  weights: Record<string, number>;
}

const EXPRESSION_KEYFRAMES: ExpressionKeyframe[] = [
  {
    // 0.0s: Cautious & curious at top of the orange stairs
    t: 0.0,
    label: 'Penasaran di Tangga',
    weights: {'Mouth O': 0.38, 'Lid.L': 0.22, 'Lid.R': 0.22, 'Jaw Mid': 0.12, Worry: 0.25},
  },
  {
    // 1.3s: Brief playful hesitation mid-stairs
    t: 1.3,
    label: 'Ragu Sebentar',
    weights: {Frown: 0.42, Quiver: 0.48, 'Squint.L': 0.25, 'Squint.R': 0.25, Worry: 0.65},
  },
  {
    // 2.6s: Relieved warm smile reaching the lower steps
    t: 2.6,
    label: 'Senyum Lega',
    weights: {Smile: 0.88, 'Squint.L': 0.3, 'Squint.R': 0.3, Happy: 0.7},
  },
  {
    // 4.0s: Cheerful grin trotting across the living room toward the sofa
    t: 4.0,
    label: 'Ceria Menuju Sofa',
    weights: {Grin: 0.92, 'Jaw Mid': 0.28, 'Squint.L': 0.45, 'Squint.R': 0.45, Happy: 0.9},
  },
  {
    // 5.15s: Anticipation "Ooh!" right before hopping up
    t: 5.15,
    label: 'Siap Lompat!',
    weights: {'Mouth O': 0.65, 'Jaw Open': 0.28, Smile: 0.45, Happy: 0.75},
  },
  {
    // 5.85s: Joyful mid-air leap "Weee!"
    t: 5.85,
    label: 'Lompat Seru!',
    weights: {
      Laugh: 0.92,
      'Jaw Open': 0.58,
      'Mouth A': 0.35,
      'Squint.L': 0.68,
      'Squint.R': 0.68,
      Happy: 1.0,
    },
  },
  {
    // 6.85s: Big laugh bouncing onto the squishy orange sofa cushion
    t: 6.85,
    label: 'Tertawa di Sofa',
    weights: {
      Laugh: 1.0,
      'Jaw Open': 0.62,
      'Squint.L': 0.82,
      'Squint.R': 0.82,
      Happy: 1.0,
      Flush: 0.35,
    },
  },
  {
    // 8.2s: Cozy warm smile relaxing on the sofa
    t: 8.2,
    label: 'Senyum Nyaman',
    weights: {Smile: 0.94, 'Squint.L': 0.36, 'Squint.R': 0.36, Happy: 0.92, Flush: 0.2},
  },
  {
    // 9.3s: Playful expressive chat/smirk to camera
    t: 9.3,
    label: 'Ceria Menyapa',
    weights: {
      Grin: 0.8,
      'Mouth A': 0.42,
      'Jaw Mid': 0.32,
      'Smirk.L': 0.24,
      'Squint.L': 0.42,
      'Squint.R': 0.42,
      Happy: 0.9,
    },
  },
  {
    // 10.5s: Content soft smile holding the ending frame
    t: 10.5,
    label: 'Santai & Bahagia',
    weights: {Smile: 0.9, 'Squint.L': 0.4, 'Squint.R': 0.4, Happy: 0.95},
  },
];

function evaluateExpressionAt(tSec: number): {label: string; weights: Record<string, number>} {
  const t = Math.max(0, Math.min(STAIRS_TO_SOFA_DURATION_SEC, tSec));
  let k0 = EXPRESSION_KEYFRAMES[0];
  let k1 = EXPRESSION_KEYFRAMES[EXPRESSION_KEYFRAMES.length - 1];

  for (let i = 0; i < EXPRESSION_KEYFRAMES.length - 1; i++) {
    if (t >= EXPRESSION_KEYFRAMES[i].t && t <= EXPRESSION_KEYFRAMES[i + 1].t) {
      k0 = EXPRESSION_KEYFRAMES[i];
      k1 = EXPRESSION_KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(1e-4, k1.t - k0.t);
  const alpha = smoothstep((t - k0.t) / span);
  const allKeys = new Set([...Object.keys(k0.weights), ...Object.keys(k1.weights)]);
  const weights: Record<string, number> = {};
  for (const key of allKeys) {
    const val = lerp(k0.weights[key] ?? 0, k1.weights[key] ?? 0, alpha);
    if (val > 0.005) {
      weights[key] = Math.round(val * 1000) / 1000;
    }
  }

  return {
    label: alpha < 0.5 ? k0.label : k1.label,
    weights,
  };
}

interface CameraKeyframe {
  t: number;
  zoom: number;
  /** Target screen anchor X [0..1] in full unzoomed frame */
  focusNormX: number;
  /** Target screen anchor Y [0..1] in full unzoomed frame */
  focusNormY: number;
}

const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  // Starts framed on the upper-right orange staircase with breathing room above ears
  {t: 0.0, zoom: 1.15, focusNormX: 0.84, focusNormY: 0.36},
  // Tracks smoothly down the right staircase toward the lower landing
  {t: 2.5, zoom: 1.12, focusNormX: 0.82, focusNormY: 0.54},
  // Opens slightly to follow the cheerful walk across the sunlit living room
  {t: 4.4, zoom: 1.06, focusNormX: 0.58, focusNormY: 0.58},
  // Keeps full leap arc + orange sofa cleanly framed
  {t: 5.8, zoom: 1.1, focusNormX: 0.49, focusNormY: 0.52},
  // Warm medium close-up showcasing joyful facial expressions & squished orange sofa clearly above dock
  {t: 7.4, zoom: 1.48, focusNormX: 0.48, focusNormY: 0.62},
  {t: 10.5, zoom: 1.52, focusNormX: 0.48, focusNormY: 0.62},
];

function evaluateCameraAt(tSec: number, isPortrait: boolean): Locked25DViewState {
  const t = Math.max(0, Math.min(STAIRS_TO_SOFA_DURATION_SEC, tSec));
  let k0 = CAMERA_KEYFRAMES[0];
  let k1 = CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1];

  for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
    if (t >= CAMERA_KEYFRAMES[i].t && t <= CAMERA_KEYFRAMES[i + 1].t) {
      k0 = CAMERA_KEYFRAMES[i];
      k1 = CAMERA_KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(1e-4, k1.t - k0.t);
  const alpha = smoothstep((t - k0.t) / span);
  const rawZoom = lerp(k0.zoom, k1.zoom, alpha);
  const zoom = isPortrait ? Math.max(1.0, rawZoom * 0.9) : rawZoom;
  const focusX = lerp(k0.focusNormX, k1.focusNormX, alpha);
  const focusY = lerp(k0.focusNormY, k1.focusNormY, alpha);

  const spanNorm = 1 / zoom;
  const maxOff = Math.max(0, 1 - spanNorm);
  const offsetNormX = Math.max(0, Math.min(maxOff, focusX - spanNorm * 0.5));
  const offsetNormY = Math.max(0, Math.min(maxOff, focusY - spanNorm * 0.5));

  return {zoom, offsetNormX, offsetNormY};
}

/**
 * Pure deterministic choreographer for the continuous 1-shot sequence in Ruang Tangga & Pintu:
 * 1. Descending the painted orange staircase step-by-step (petite Bluey proportions, feet grounded to treads)
 * 2. Trotting happily across the sunlit living room floor toward the 3D orange sofa
 * 3. Hopping playfully in an arc onto the soft cushion (firing real 3D sofa squish on touchdown)
 * 4. Settling snugly into the orange sofa while laughing, smiling, and reacting into a smooth 1-take push-in.
 */
export function evaluateStairsToSofaShot(
  rawTimeSec: number,
  rigType: RigType,
  isPortrait = false,
): OneShotFrameState {
  const durationSec = STAIRS_TO_SOFA_DURATION_SEC;
  const t = Math.max(0, Math.min(durationSec, rawTimeSec));
  const expr = evaluateExpressionAt(t);
  const view25d = evaluateCameraAt(t, isPortrait);

  const sofaX = LIVING_STAIRS_SOFA.x;
  // Snug seated height inside the orange cushion (hips nestle cozily into the plush seat)
  const sofaSitY = Math.max(0.28, LIVING_STAIRS_SOFA.y - 0.11);
  const sofaZ = LIVING_STAIRS_SOFA.z;

  // Natural Bluey proportions: petite on the back 3D stairs (0.48×) growing subtly as character comes forward to sofa (0.58×)
  let scaleMultiplier = 0.48;
  let groundFeet = true;
  const centerHorizontal = true;
  const firstStep = LIVING_STAIRS_STEPS[0];
  let x = firstStep.x;
  let y = firstStep.topY;
  let z = firstStep.z;
  let rotY = firstStep.facingRotY;
  let airFactor = 0;
  let isSeatedOnSofa = false;
  let triggerSofaImpact = false;
  let phaseId: OneShotPhaseId = 'stairs_start';
  let phaseLabel = 'Menuruni Tangga';
  let actionName = rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_stairs_hesitate';
  let clipTimeSec = t;
  let handLeft: HandShapeName = 'Genggam';
  let handRight: HandShapeName = 'Buka';

  if (t < 3.1) {
    // Phase 1 (0.0s - 3.1s): Crisp discrete footsteps directly on the 10 real 3D orange stair treads
    const footfall = evaluateDiscreteStairDescent(t);
    x = footfall.x;
    y = footfall.y;
    z = footfall.z;
    rotY = footfall.rotY;
    airFactor = footfall.stepLiftFactor;
    scaleMultiplier = lerp(0.48, 0.53, t / 3.1);
    groundFeet = true;
    phaseId = t >= 1.0 && t < 2.0 ? 'stairs_hesitate' : 'stairs_start';
    phaseLabel =
      t < 1.0 ? 'Menuruni Tangga' : t < 2.15 ? 'Ragu di Tangga' : 'Tiba di Lantai';
    actionName = rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_stairs_hesitate';
    clipTimeSec = t * 0.95;
    handLeft = t < 2.15 ? 'Genggam' : 'Buka';
    handRight = t >= 1.0 && t < 2.0 ? 'Genggam' : 'Buka';
  } else if (t < 5.25) {
    // Phase 2 (3.1s - 5.25s): Cheerful Bluey trot across the hardwood floor toward the sofa
    const u = (t - 3.1) / 2.15;
    const s = smoothstep(u);
    const bounce = Math.abs(Math.sin(u * Math.PI * 6)) * 0.04;
    const arcZ = Math.sin(u * Math.PI) * -0.10;
    x = lerp(LIVING_STAIRS_FLOOR_EXIT.x, 0.24, s);
    y = bounce;
    z = lerp(LIVING_STAIRS_FLOOR_EXIT.z, 0.24, s) + arcZ;
    rotY = lerpAngle(LIVING_STAIRS_FLOOR_EXIT.rotY, -0.42, s);
    scaleMultiplier = lerp(0.53, 0.57, s);
    groundFeet = true;
    phaseId = 'walk_to_sofa';
    phaseLabel = 'Berjalan ke Sofa';
    actionName = rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_run_front_read';
    clipTimeSec = (t - 3.1) * 1.15;
    handLeft = 'Buka';
    handRight = 'Buka';
  } else if (t < 6.4) {
    // Phase 3 (5.25s - 6.4s): Playful cartoon hop arc onto the orange sofa cushion
    const u = (t - 5.25) / 1.15;
    const s = smoothstep(u);
    const arcLift = Math.sin(u * Math.PI);
    x = lerp(0.24, sofaX, s);
    y = lerp(0.0, sofaSitY, s) + arcLift * 0.26;
    z = lerp(0.24, sofaZ, s);
    rotY = lerpAngle(-0.42, -0.18, s);
    scaleMultiplier = lerp(0.57, 0.58, s);
    groundFeet = false;
    airFactor = arcLift;
    isSeatedOnSofa = u > 0.88;
    triggerSofaImpact = u >= 0.86 && u <= 0.99;
    phaseId = 'hop_to_sofa';
    phaseLabel = 'Lompat ke Sofa!';
    actionName = rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_leap';
    clipTimeSec = u * 1.65;
    handLeft = 'Buka';
    handRight = 'Buka';
  } else {
    // Phase 4 (6.4s - 10.5s): Seated snugly on the squished orange sofa cushion with rich expressions
    const u = (t - 6.4) / (durationSec - 6.4);
    x = sofaX;
    y = sofaSitY;
    z = sofaZ;
    rotY = -0.18 + Math.sin(u * Math.PI * 2) * 0.05;
    scaleMultiplier = 0.58;
    groundFeet = true;
    airFactor = 0;
    isSeatedOnSofa = true;
    triggerSofaImpact = t >= 6.4 && t <= 6.52;
    phaseId = t < 7.8 ? 'sofa_laugh' : 'sofa_relax';
    phaseLabel = t < 7.8 ? 'Duduk & Tertawa di Sofa' : 'Santai di Sofa';
    actionName = rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_seated_answer';
    clipTimeSec = (t - 6.4) % 3.0;
    handLeft = t > 8.6 && t < 9.7 ? 'Tunjuk' : 'Buka';
    handRight = 'Buka';
  }

  return {
    timeSec: t,
    durationSec,
    phaseId,
    phaseLabel,
    expressionLabel: expr.label,
    x,
    y,
    z,
    rotY,
    actorVisible: true,
    scaleMultiplier,
    groundFeet,
    centerHorizontal,
    airFactor,
    isSeatedOnSofa,
    triggerSofaImpact,
    actionName,
    clipTimeSec,
    morphWeights: expr.weights,
    handLeft,
    handRight,
    cameraMode: 'locked25d',
    view25d,
    hideRoomProps: false,
    hardCut: false,
  };
}

function makeCentered25DView(zoom: number, focusX: number, focusY: number): Locked25DViewState {
  const safeZoom = Math.max(1.0, zoom);
  const span = 1 / safeZoom;
  const maxOff = Math.max(0, 1 - span);
  return {
    zoom: safeZoom,
    offsetNormX: Math.max(0, Math.min(maxOff, focusX - span * 0.5)),
    offsetNormY: Math.max(0, Math.min(maxOff, focusY - span * 0.5)),
  };
}

/**
 * Pure deterministic choreographer for the Bluey "Yoga Ball / Raiders" multi-cut chase sequence.
 * Works seamlessly in ALL 18 locations of Kota Halo (Rumah, Sekolah, Rumah Sakit, Polisi,
 * Toko Roti, Supermarket, Perpustakaan, Jalan Raya, Pemadam, Taman, Gym, Kolam, Pantai, Studio):
 *
 *  Cut 1 (0.00s - 1.15s): Wide-angle low-front tracking shot (giant mint yoga ball looming right behind hero)
 *  Cut 2 (1.15s - 2.25s): Flat 2.5D side-scroll chase right-to-left across the location's painted background
 *  Cut 3 (2.25s - 3.15s): Dramatic worm's-eye upward angle with ball closing in behind character
 *  Cut 4 (3.15s - 3.72s): Tight shock close-up (arms up + "O" mouth) -> BAM! ball impact & comic puff burst
 *  Cut 5 (3.72s - 4.18s): Empty upward corridor/sky whoosh beat as ball rolls right past the lens
 *  Cut 6 (4.18s - 5.80s): Flat 2.5D master punchline — character splatted face-down on the floor while ball exits!
 */
export function evaluateBallChaseShot(
  rawTimeSec: number,
  rigType: RigType,
  roomId: RoomPlateId,
  groundOffsetY?: number,
  isPortrait = false,
): OneShotFrameState {
  const durationSec = BALL_CHASE_DURATION_SEC;
  const t = Math.max(0, Math.min(durationSec, rawTimeSec));
  const plate = ROOM_PLATES.find((r) => r.id === roomId) ?? ROOM_PLATES[0];
  const floorY = typeof groundOffsetY === 'number' ? groundOffsetY : plate.defaultGroundOffsetY;
  const fovBonus = isPortrait ? 10 : 0;

  // Petite Bluey-proportioned character scale so every room feels spacious and uncropped
  const scaleMultiplier = 0.52;

  // Cut 1: 0.00s - 1.15s — Wide Front-Low Chase (Ref 00:00)
  if (t < 1.15) {
    const u = t / 1.15;
    const charX = lerp(-0.34, -0.26, u);
    const charZ = lerp(-0.35, 0.78, u);
    const strideBounce = Math.abs(Math.sin(u * Math.PI * 7)) * 0.055;
    const ballBounce = Math.abs(Math.sin(u * Math.PI * 4.5));
    const ballSquash = 1 - ballBounce * 0.055;
    const camBob = Math.sin(u * Math.PI * 10) * 0.022;
    const ballRadius = 1.04;

    return {
      timeSec: t,
      durationSec,
      phaseId: 'cut1_front_wide',
      phaseLabel: 'Cut 1 · Lari Depan (Wide)',
      expressionLabel: 'Panik Dikejar Bola!',
      x: charX,
      y: strideBounce,
      z: charZ,
      rotY: 0.14 + Math.sin(u * Math.PI * 4) * 0.05,
      bodyPitchRad: 0.08,
      bodyRollRad: Math.sin(u * Math.PI * 7) * 0.06,
      actorVisible: true,
      scaleMultiplier,
      groundFeet: true,
      centerHorizontal: true,
      airFactor: strideBounce * 3,
      isSeatedOnSofa: false,
      triggerSofaImpact: false,
      actionName: rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_run_front_read',
      clipTimeSec: u * 2.2,
      morphWeights: {
        Frown: 0.52,
        Quiver: 0.68,
        'Jaw Mid': 0.28,
        'Mouth E': 0.36,
        Worry: 0.88,
      },
      handLeft: 'Kepal',
      handRight: 'Kepal',
      cameraMode: 'orbit3d',
      view25d: {zoom: 1, offsetNormX: 0, offsetNormY: 0},
      orbitCamera: {
        position: [charX + 0.08, floorY + 0.62 + camBob, charZ + 3.15],
        target: [0.06, floorY + 0.88, charZ - 1.45],
        fovDeg: 60 + fovBonus,
        rollRad: Math.sin(u * Math.PI * 5) * 0.018,
      },
      yogaBall: {
        visible: true,
        x: 0.24,
        y: ballBounce * 0.06,
        z: charZ - ballRadius - 0.56,
        radius: ballRadius,
        spinX: u * 8.2,
        spinZ: 0,
        squashX: 1 + (1 - ballSquash) * 0.5,
        squashY: ballSquash,
        squashZ: 1 + (1 - ballSquash) * 0.5,
        impactBurst: 0,
      },
      hideRoomProps: true,
      hardCut: true,
    };
  }

  // Cut 2: 1.15s - 2.25s — Flat 2.5D Side Profile Chase right-to-left (Ref 00:01)
  if (t < 2.25) {
    const u = (t - 1.15) / 1.1;
    const charX = lerp(1.68, -1.88, u);
    const strideBounce = Math.abs(Math.sin(u * Math.PI * 8)) * 0.045;
    const ballX = charX + lerp(1.42, 1.24, u);
    const ballBounce = Math.abs(Math.sin(u * Math.PI * 5.5));
    const ballSquash = 1 - ballBounce * 0.05;

    return {
      timeSec: t,
      durationSec,
      phaseId: 'cut2_side_chase',
      phaseLabel: 'Cut 2 · Lari Samping 2.5D',
      expressionLabel: 'Ngebut Menghindar!',
      x: charX,
      y: strideBounce,
      z: 0.48,
      rotY: -1.15,
      bodyPitchRad: 0.12,
      bodyRollRad: 0,
      actorVisible: true,
      scaleMultiplier: 0.46,
      groundFeet: true,
      centerHorizontal: true,
      airFactor: strideBounce * 2.5,
      isSeatedOnSofa: false,
      triggerSofaImpact: false,
      actionName: rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_run_chase',
      clipTimeSec: u * 2.15,
      morphWeights: {
        Frown: 0.62,
        Quiver: 0.72,
        'Mouth E': 0.42,
        'Jaw Mid': 0.25,
        Worry: 0.92,
      },
      handLeft: 'Kepal',
      handRight: 'Kepal',
      cameraMode: 'locked25d',
      view25d: {zoom: 1, offsetNormX: 0, offsetNormY: 0},
      yogaBall: {
        visible: true,
        x: ballX,
        y: ballBounce * 0.04,
        z: 0.48,
        radius: 0.52,
        spinX: 0,
        spinZ: u * 10.5,
        squashX: 1 + (1 - ballSquash) * 0.45,
        squashY: ballSquash,
        squashZ: 1,
        impactBurst: 0,
      },
      hideRoomProps: true,
      hardCut: true,
    };
  }

  // Cut 3: 2.25s - 3.15s — Dramatic Worm's-Eye Low Upward Angle (Ref 00:02)
  if (t < 3.15) {
    const u = (t - 2.25) / 0.9;
    const charZ = lerp(-0.28, 0.78, u);
    const strideBounce = Math.abs(Math.sin(u * Math.PI * 7.5)) * 0.045;
    const ballRadius = lerp(0.96, 1.08, u);
    // Keep front surface of giant ball strictly behind character's back (zero penetration!)
    const ballClearance = lerp(0.46, 0.28, smoothstep(u));
    const camShake = Math.sin(u * Math.PI * 16) * 0.022 * u;

    return {
      timeSec: t,
      durationSec,
      phaseId: 'cut3_low_loom',
      phaseLabel: 'Cut 3 · Sudut Bawah (Bola Membesar)',
      expressionLabel: 'Gawat, Makin Dekat!',
      x: 0,
      y: strideBounce,
      z: charZ,
      rotY: 0.04 * Math.sin(u * Math.PI * 6),
      bodyPitchRad: 0.06,
      bodyRollRad: Math.sin(u * Math.PI * 8) * 0.05,
      actorVisible: true,
      scaleMultiplier: 0.48,
      groundFeet: true,
      centerHorizontal: true,
      airFactor: strideBounce * 2.5,
      isSeatedOnSofa: false,
      triggerSofaImpact: false,
      actionName: rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_run_to_cam',
      clipTimeSec: u * 2.0,
      morphWeights: {
        Frown: 0.58,
        Quiver: 0.84,
        'Mouth O': 0.35,
        'Jaw Mid': 0.36,
        Worry: 1.0,
      },
      handLeft: 'Buka',
      handRight: 'Buka',
      cameraMode: 'orbit3d',
      view25d: {zoom: 1, offsetNormX: 0, offsetNormY: 0},
      orbitCamera: {
        position: [camShake, floorY + 0.3, charZ + 2.88],
        target: [0, floorY + 1.66, charZ - 1.45],
        fovDeg: 66 + fovBonus,
        rollRad: camShake * 0.5,
      },
      yogaBall: {
        visible: true,
        x: 0,
        y: Math.abs(Math.sin(u * Math.PI * 5)) * 0.04,
        z: charZ - ballRadius - ballClearance,
        radius: ballRadius,
        spinX: 9.0 + u * 9.5,
        spinZ: 0,
        squashX: 1.03,
        squashY: 0.96,
        squashZ: 1.03,
        impactBurst: 0,
      },
      hideRoomProps: true,
      hardCut: true,
    };
  }

  // Cut 4: 3.15s - 3.72s — Tight Shock Close-Up + Impact Engulf! (Ref 00:03)
  if (t < 3.72) {
    const u = (t - 3.15) / 0.57;
    const isImpact = u >= 0.58;
    const impU = isImpact ? clamp01((u - 0.58) / 0.42) : 0;
    const shakeAmp = isImpact ? (1 - impU) * 0.095 : 0.012;
    const shakeX = Math.sin(u * Math.PI * 26) * shakeAmp;
    const shakeY = Math.cos(u * Math.PI * 22) * shakeAmp;

    const charZ = 0.72;
    const ballRadius = 1.22;
    // Strictly behind hero's ears/back during Shock anticipation, then surges over hero on Impact!
    const preImpactBallZ = charZ - ballRadius - lerp(0.34, 0.24, clamp01(u / 0.58));
    const ballZ = isImpact
      ? lerp(charZ - ballRadius - 0.24, charZ - 0.12, smoothstep(impU))
      : preImpactBallZ;
    const charY = isImpact ? lerp(0.05, -0.32, smoothstep(impU)) : Math.sin(u * Math.PI * 2.2) * 0.05;
    const sqPulse = isImpact ? Math.sin(impU * Math.PI) : 0;

    return {
      timeSec: t,
      durationSec,
      phaseId: 'cut4_shock_impact',
      phaseLabel: isImpact ? 'Cut 4 · BRUK! Ketabrak Bola!' : 'Cut 4 · Close-Up Kaget!',
      expressionLabel: isImpact ? 'Bruk! Melayang!' : 'Waaah!! Kaget!',
      x: 0,
      y: charY,
      z: charZ,
      rotY: 0,
      bodyPitchRad: isImpact ? lerp(0, 0.45, impU) : -0.05,
      bodyRollRad: isImpact ? Math.sin(impU * Math.PI) * 0.12 : 0,
      actorVisible: true,
      scaleMultiplier: 0.56,
      groundFeet: true,
      centerHorizontal: true,
      airFactor: 0.4,
      isSeatedOnSofa: false,
      triggerSofaImpact: false,
      actionName: rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_high_arm_sway',
      clipTimeSec: 0.55 + u * 0.45,
      morphWeights: {
        'Mouth O': 0.98,
        'Jaw Open': 0.76,
        Quiver: 0.55,
        Worry: 1.0,
        Tears: 0.35,
      },
      handLeft: 'Buka',
      handRight: 'Buka',
      cameraMode: 'orbit3d',
      view25d: {zoom: 1, offsetNormX: 0, offsetNormY: 0},
      orbitCamera: {
        position: [shakeX, floorY + 0.78 + shakeY, charZ + 2.28],
        target: [0, floorY + 0.84, charZ - 0.95],
        fovDeg: 50 + fovBonus * 0.7,
        rollRad: shakeX * 0.8,
      },
      yogaBall: {
        visible: true,
        x: 0,
        y: 0,
        z: ballZ,
        radius: ballRadius,
        spinX: 18.5 + u * 8.0,
        spinZ: 0,
        squashX: 1 + sqPulse * 0.14,
        squashY: 1 - sqPulse * 0.15,
        squashZ: 1 + sqPulse * 0.12,
        impactBurst: isImpact ? impU : 0,
      },
      hideRoomProps: true,
      hardCut: true,
    };
  }

  // Cut 5: 3.72s - 4.18s — Empty Upward Corridor / Sky Whoosh Beat (Ref 00:04)
  if (t < 4.18) {
    const u = (t - 3.72) / 0.46;
    const ballZ = lerp(1.65, 4.2, smoothstep(u));
    const settleShake = (1 - u) * 0.045;

    return {
      timeSec: t,
      durationSec,
      phaseId: 'cut5_whoosh_clear',
      phaseLabel: 'Cut 5 · Bola Melintas!',
      expressionLabel: 'Wuuush...',
      x: 0,
      y: 0,
      z: 0,
      rotY: 0,
      actorVisible: false,
      scaleMultiplier,
      groundFeet: true,
      centerHorizontal: true,
      airFactor: 0,
      isSeatedOnSofa: false,
      triggerSofaImpact: false,
      actionName: rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_prone_land',
      clipTimeSec: 1.2,
      morphWeights: {},
      handLeft: 'Buka',
      handRight: 'Buka',
      cameraMode: 'orbit3d',
      view25d: {zoom: 1, offsetNormX: 0, offsetNormY: 0},
      orbitCamera: {
        position: [Math.sin(u * 20) * settleShake, floorY + 0.34, 2.35],
        target: [0, floorY + 1.95, -1.6],
        fovDeg: 66 + fovBonus,
        rollRad: 0,
      },
      yogaBall: {
        visible: u < 0.45,
        x: 0,
        y: 0.08,
        z: ballZ,
        radius: 1.22,
        spinX: 26.5 + u * 8.0,
        spinZ: 0,
        squashX: 1,
        squashY: 1,
        squashZ: 1,
        impactBurst: 0,
      },
      hideRoomProps: true,
      hardCut: true,
    };
  }

  // Cut 6: 4.18s - 5.80s — Flat 2.5D Master Punchline Splat on Floor (Ref 00:05)
  const u = (t - 4.18) / (durationSec - 4.18);
  const sighWiggle = Math.sin(u * Math.PI * 3) * 0.02;
  const exitBallX = lerp(-2.05, -4.25, smoothstep(clamp01(u * 1.15)));

  return {
    timeSec: t,
    durationSec,
    phaseId: 'cut6_floor_splat',
    phaseLabel: 'Cut 6 · Tengkurap Lucu (2.5D)',
    expressionLabel: 'Aduh... Pusing Lucu',
    x: -0.45,
    y: 0.04,
    z: 0.38,
    rotY: Math.PI * 0.48,
    bodyPitchRad: 0.04 + sighWiggle,
    bodyRollRad: 0,
    actorVisible: true,
    scaleMultiplier: 0.44,
    groundFeet: true,
    centerHorizontal: true,
    airFactor: 0,
    isSeatedOnSofa: false,
    triggerSofaImpact: false,
    actionName: rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_prone_land',
    // Hold the comedic flat prone landing pose near the end of AN_Popo_prone_land
    clipTimeSec: lerp(1.08, 1.44, u),
    morphWeights: {
      Frown: 0.55,
      Quiver: 0.65,
      'Squint.L': 0.72,
      'Squint.R': 0.72,
      'Mouth O': 0.22,
      Worry: 0.8,
      Flush: 0.35,
    },
    handLeft: 'Buka',
    handRight: 'Buka',
    cameraMode: 'locked25d',
    view25d: {zoom: 1, offsetNormX: 0, offsetNormY: 0},
    yogaBall: {
      visible: u < 0.72,
      x: exitBallX,
      y: 0,
      z: 0.38,
      radius: 0.52,
      spinX: 0,
      spinZ: 10.5 + u * 6.5,
      squashX: 1,
      squashY: 1,
      squashZ: 1,
      impactBurst: 0,
    },
    hideRoomProps: true,
    hardCut: true,
  };
}

/** Quick crisp eye-blink pulse [0..0.92] centered at `center` with width `halfWidth` */
function pulseBlink(u: number, center: number, halfWidth = 0.05): number {
  const d = Math.abs(u - center);
  if (d >= halfWidth) return 0;
  return Math.sin(((halfWidth - d) / halfWidth) * Math.PI * 0.5) * 0.92;
}

/**
 * 5-Camera-Point Bluey "Terbang ke Kasur" (Bed Toss) family choreography inside 'bedroom_cozy'.
 * Starring the user's selected character as Kid #2 (who flies across the iconic Dutch-angle ceiling shot
 * and lands splat on the bouncy 3D mattress!) alongside Parent (tossing) and Kid #1 (tossed first):
 *  - Cut 1 (0.00-1.00s): Master 2.5D Wide Bedroom — Parent chats & winds up Kid #1; Kid #2 cheers on sage swivel chair.
 *  - Cut 2 (1.00-2.15s): Master 2.5D Follow onto Bed — Parent launches Kid #1, laughs, then gives a cheeky look toward Kid #2!
 *  - Cut 3 (2.15-3.65s): Medium Close-Up on Chair & Parent — 4-beat living comedy: Ticklish Scoop -> Dramatic Effort Dip -> Explosive Throw Shout -> Triumphant Follow-Through!
 *  - Cut 4 (3.65-5.00s): Iconic Orbit 3D Tilted Dutch-Angle Ceiling Shot (-31 deg roll) — Kid #2 floats under ceiling lamp!
 *  - Cut 5 (5.00-6.60s): Hard Cut back to Master 2.5D Wide Bedroom -> Snappy Reaction Close-Up on bouncy mattress!
 */
export function evaluateBedTossShot(
  rawTimeSec: number,
  starRigType: RigType,
  groundOffsetY?: number,
  isPortrait = false,
): OneShotFrameState {
  const durationSec = BED_TOSS_DURATION_SEC;
  const t = Math.max(0, Math.min(durationSec, rawTimeSec));
  const bedPlate = ROOM_PLATES.find((r) => r.id === 'bedroom_cozy') ?? ROOM_PLATES[0];
  const floorY = typeof groundOffsetY === 'number' ? groundOffsetY : bedPlate.defaultGroundOffsetY;
  const fovBonus = isPortrait ? 10 : 0;

  // Spatial anchors aligned to cozy_3d_bed (center x=0.25, z=-0.78, mattress top y=0.64)
  const chairX = -2.02;
  const chairZ = 0.42;
  const chairSeatY = 0.29;
  const parentX = -1.08;
  const parentZ = 0.22;
  const bedTopY = 0.62;
  const sibBedX = 0.82;
  const sibBedZ = -0.58;
  const starBedX = -0.04;
  const starBedZ = -0.52;

  const starScale = 0.43;
  const parentScale = 0.46;
  const sibScale = 0.42;

  // Cut 1: 0.00s - 1.00s — Master 2.5D Wide Bedroom: Parent chats & winds up Kid #1 (unobstructed faces!); Star cheers on chair
  if (t < 1.0) {
    const u = t / 1.0;
    const windup = Math.sin(u * Math.PI);
    const isChatBeat = u < 0.48;
    const isHeaveBeat = u >= 0.72;
    const chatter = Math.abs(Math.sin(u * Math.PI * 6));
    const chairWiggle = Math.sin(u * Math.PI * 5) * 0.05;
    const parentBlink = pulseBlink(u, 0.5, 0.045);

    const parentEyeMorphs: Record<string, number> =
      parentBlink > 0.2
        ? {'Blink.L': parentBlink, 'Blink.R': parentBlink}
        : isHeaveBeat
          ? {'Lid.L': 0.64, 'Lid.R': 0.64, 'Squint.L': 0.78, 'Squint.R': 0.78}
          : isChatBeat
            ? {'Lid.L': 0.36, 'Lid.R': 0.36, 'Squint.L': 0.68, 'Squint.R': 0.68}
            : {'Lid.L': 0.52, 'Lid.R': 0.52, 'Squint.L': 0.75, 'Squint.R': 0.75};

    return {
      timeSec: t,
      durationSec,
      phaseId: 'bed_prep_toss1',
      phaseLabel: 'Shot 1 · Siap Lempar Paket Pertama',
      expressionLabel: isHeaveBeat ? 'Satu... Dua... WUUUSH!' : 'Hore! Giliranku Sebentar Lagi!',
      x: chairX,
      y: chairSeatY + Math.abs(Math.sin(u * Math.PI * 4)) * 0.035,
      z: chairZ + 0.04,
      // Face 3/4 toward camera so Star's eager animated grin reads vividly
      rotY: 0.34 + chairWiggle,
      bodyPitchRad: 0.04,
      bodyRollRad: chairWiggle * 0.5,
      actorVisible: true,
      scaleMultiplier: starScale,
      groundFeet: false,
      centerHorizontal: true,
      airFactor: 0,
      isSeatedOnSofa: false,
      triggerSofaImpact: false,
      actionName: starRigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_chair_ride',
      clipTimeSec: u * 1.4,
      morphWeights: isHeaveBeat
        ? {
            'Mouth O': 0.94,
            'Jaw Open': 0.82,
            Happy: 1.0,
            Flush: 0.55,
          }
        : {
            Laugh: 0.88,
            'Mouth A': 0.52 + chatter * 0.4,
            'Jaw Open': 0.5 + chatter * 0.36,
            'Lid.L': 0.34,
            'Lid.R': 0.34,
            'Squint.L': 0.78,
            'Squint.R': 0.78,
            Happy: 1.0,
            Flush: 0.55,
          },
      faceRig: isHeaveBeat
        ? {browRaise: 1.0, browTilt: 0.05, earPerk: 1.0, blushBoost: 0.6, headPitch: -0.08, headYaw: -0.1}
        : {
            browRaise: 0.6 + chatter * 0.28,
            browTilt: 0.18,
            earPerk: 0.88,
            blushBoost: 0.55,
            headRoll: Math.sin(u * Math.PI * 5) * 0.08,
          },
      handLeft: 'Buka',
      handRight: 'Buka',
      cameraMode: 'locked25d',
      view25d: {zoom: 1, offsetNormX: 0, offsetNormY: 0},
      swivelChair: {
        visible: true,
        x: chairX,
        y: 0,
        z: chairZ,
        rotY: 0.16 + chairWiggle * 0.8,
        tiltZ: chairWiggle * 0.4,
      },
      extraActors: [
        {
          role: 'parent',
          visible: true,
          x: parentX - windup * 0.07,
          y: 0,
          z: parentZ,
          // Open 3/4 toward viewer so Bambang's face is 100% clear & expressive
          rotY: lerp(0.32, 0.24, windup),
          bodyPitchRad: 0.06 + windup * 0.1,
          scaleMultiplier: parentScale,
          groundFeet: true,
          centerHorizontal: true,
          airFactor: 0,
          isSeatedOnSofa: false,
          actionName: 'AN_Popo_swing_child',
          clipTimeSec: lerp(0.12, 0.72, u),
          morphWeights: isHeaveBeat
            ? {
                Snarl: 0.76,
                'Mouth E': 0.96,
                'Jaw Open': 0.78,
                ...parentEyeMorphs,
                Happy: 0.95,
              }
            : isChatBeat
              ? {
                  Grin: 1.0,
                  Laugh: 0.72,
                  'Mouth A': 0.48 + chatter * 0.42,
                  'Jaw Open': 0.48 + chatter * 0.36,
                  'Smirk.L': 0.45,
                  ...parentEyeMorphs,
                  Happy: 1.0,
                }
              : {
                  Snarl: 0.55,
                  'Mouth E': 0.86,
                  'Jaw Open': 0.6,
                  ...parentEyeMorphs,
                  Happy: 0.95,
                },
          faceRig: isHeaveBeat
            ? {
                browRaise: -0.62,
                browTilt: 1.0,
                earPerk: -0.78,
                blushBoost: 0.55,
                headPitch: 0.16,
                headYaw: 0.08,
                headRoll: -0.1,
              }
            : isChatBeat
              ? {
                  browRaise: 0.5 + chatter * 0.32,
                  browTilt: 0.48,
                  earPerk: 0.72,
                  blushBoost: 0.35,
                  headPitch: 0.04,
                  headYaw: 0.06,
                  headRoll: Math.sin(u * Math.PI * 5) * 0.08,
                }
              : {
                  browRaise: -0.35,
                  browTilt: 0.85,
                  earPerk: -0.45,
                  blushBoost: 0.45,
                  headPitch: 0.12,
                  headYaw: 0.08,
                  headRoll: -0.06,
                },
          handLeft: 'Genggam',
          handRight: 'Genggam',
        },
        {
          role: 'sibling',
          visible: true,
          // Offset cleanly to Parent's right-front so Cupi NEVER occludes Bambang's face!
          x: parentX + 0.58 - windup * 0.1,
          y: 0.44 + windup * 0.08,
          z: parentZ + 0.12,
          rotY: 0.22,
          bodyPitchRad: -0.08,
          scaleMultiplier: sibScale,
          groundFeet: false,
          centerHorizontal: true,
          airFactor: 0.55,
          isSeatedOnSofa: false,
          actionName: 'AN_Popo_high_arm_sway',
          clipTimeSec: 0.2 + u * 0.65,
          morphWeights: isHeaveBeat
            ? {'Mouth O': 1.0, 'Jaw Open': 0.92, Happy: 1.0}
            : {
                Laugh: 0.95,
                'Mouth A': 0.62 + chatter * 0.32,
                'Jaw Open': 0.6 + chatter * 0.3,
                'Lid.L': 0.36,
                'Lid.R': 0.36,
                'Squint.L': 0.78,
                'Squint.R': 0.78,
                Happy: 1.0,
              },
          faceRig: isHeaveBeat
            ? {browRaise: 1.0, browTilt: 0, earPerk: 1.0, blushBoost: 0.6, headPitch: -0.1}
            : {browRaise: 0.75, browTilt: 0.15, earPerk: 0.85, blushBoost: 0.7},
          handLeft: 'Buka',
          handRight: 'Buka',
        },
      ],
      hideRoomProps: false,
      hardCut: true,
    };
  }

  // Cut 2: 1.00s - 2.15s — Master 2.5D Gentle Follow: Toss #1 arcs & bounces -> Bambang laughs & gives a cheeky look over at Popo!
  if (t < 2.15) {
    const u = (t - 1.0) / 1.15;
    const inFlight = u < 0.42;
    const flyU = clamp01(u / 0.42);
    const landU = inFlight ? 0 : clamp01((u - 0.42) / 0.58);
    const isImpactBeat = !inFlight && landU < 0.38;
    const isParentRelease = u < 0.34;
    const isParentTurnToStar = u >= 0.68;
    const laughPulse = Math.abs(Math.sin(u * Math.PI * 7));
    const parentBlink = pulseBlink(u, 0.71, 0.045);
    const bounce1 = inFlight ? 0 : Math.abs(Math.sin(landU * Math.PI * 2.2)) * (1 - landU) * 0.26;

    const sibX = inFlight ? lerp(parentX + 0.42, sibBedX, flyU) : sibBedX;
    const sibZ = inFlight ? lerp(parentZ + 0.1, sibBedZ, flyU) : sibBedZ;
    const sibY = inFlight
      ? lerp(0.58, bedTopY, flyU) + Math.sin(flyU * Math.PI) * 1.18
      : bedTopY + bounce1;
    const sibPitch = inFlight
      ? lerp(-0.18, 0.35, flyU)
      : lerp(0.28, 0.0, smoothstep(clamp01(landU * 1.6)));
    const sibTriggerImpact = t >= 1.46 && t <= 1.62;
    const cheerBounce = Math.abs(Math.sin(u * Math.PI * 5)) * 0.045;

    const parentShot2Eye: Record<string, number> =
      parentBlink > 0.2
        ? {'Blink.L': parentBlink, 'Blink.R': parentBlink}
        : isParentRelease
          ? {'Squint.L': 0.42, 'Squint.R': 0.42}
          : isParentTurnToStar
            ? {'Lid.L': 0.52, 'Lid.R': 0.52, 'Squint.L': 0.68, 'Squint.R': 0.68}
            : {'Lid.L': 0.44, 'Lid.R': 0.44, 'Squint.L': 0.85, 'Squint.R': 0.85};

    return {
      timeSec: t,
      durationSec,
      phaseId: 'bed_toss1_bounce',
      phaseLabel: isParentTurnToStar
        ? 'Shot 2 · Nah, Sekarang Giliran Paket Kedua!'
        : 'Shot 2 · Lempar Pertama & Memantul di Kasur',
      expressionLabel: inFlight
        ? 'WOOOW!! Terbang Tinggi!'
        : isImpactBeat
          ? 'BOING!! Empuk Banget!'
          : isParentTurnToStar
            ? 'Hehe... Siap-Siap Giliranku!'
            : 'Hahaha! Seru Banget!',
      x: chairX,
      y: chairSeatY + cheerBounce,
      z: chairZ + 0.04,
      rotY: 0.34,
      bodyPitchRad: 0.06,
      bodyRollRad: Math.sin(u * Math.PI * 5) * 0.05,
      actorVisible: true,
      scaleMultiplier: starScale,
      groundFeet: false,
      centerHorizontal: true,
      airFactor: 0,
      isSeatedOnSofa: false,
      triggerSofaImpact: sibTriggerImpact,
      impactId: sibTriggerImpact ? 'bed_toss_impact_1' : undefined,
      actionName: starRigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_chair_ride',
      clipTimeSec: 1.4 + u * 1.6,
      morphWeights: inFlight
        ? {
            'Mouth O': 1.0,
            'Jaw Open': 0.88,
            Happy: 1.0,
          }
        : {
            Laugh: 1.0,
            'Mouth A': 0.84,
            'Jaw Open': 0.72 + laughPulse * 0.26,
            'Lid.L': 0.4,
            'Lid.R': 0.4,
            'Squint.L': 0.88,
            'Squint.R': 0.88,
            Happy: 1.0,
            Flush: 0.8,
          },
      faceRig: inFlight
        ? {browRaise: 1.0, browTilt: 0, earPerk: 1.0, blushBoost: 0.5, headPitch: -0.14}
        : {
            browRaise: 0.72 + laughPulse * 0.2,
            browTilt: 0.18,
            earPerk: 0.88,
            blushBoost: 0.85,
            headRoll: Math.sin(u * Math.PI * 6) * 0.09,
          },
      handLeft: 'Buka',
      handRight: 'Buka',
      cameraMode: 'locked25d',
      view25d: makeCentered25DView(1.06, lerp(0.48, 0.52, smoothstep(u)), 0.52),
      swivelChair: {
        visible: true,
        x: chairX,
        y: 0,
        z: chairZ,
        rotY: 0.18,
        tiltZ: Math.sin(u * Math.PI * 5) * 0.04,
      },
      extraActors: [
        {
          role: 'parent',
          visible: true,
          x: parentX + smoothstep(clamp01(u * 2.4)) * 0.1 - (isParentTurnToStar ? (u - 0.68) * 0.35 : 0),
          y: 0,
          z: parentZ,
          rotY: isParentTurnToStar
            ? lerp(0.42, -0.18, smoothstep((u - 0.68) / 0.32))
            : 0.42,
          bodyPitchRad: lerp(0.14, 0.02, u),
          scaleMultiplier: parentScale,
          groundFeet: true,
          centerHorizontal: true,
          airFactor: 0,
          isSeatedOnSofa: false,
          actionName: u < 0.45 ? 'AN_Popo_swing_child' : 'AN_Popo_49_present',
          clipTimeSec: u < 0.45 ? lerp(0.85, 2.2, u / 0.45) : (u - 0.45) * 2.0,
          morphWeights: isParentRelease
            ? {
                Laugh: 0.92,
                'Mouth A': 1.0,
                'Jaw Open': 1.0,
                ...parentShot2Eye,
                Happy: 1.0,
              }
            : isParentTurnToStar
              ? {
                  Grin: 1.0,
                  Laugh: 0.78,
                  'Mouth A': 0.58 + laughPulse * 0.28,
                  'Jaw Open': 0.56 + laughPulse * 0.24,
                  'Smirk.L': 0.72,
                  ...parentShot2Eye,
                  Happy: 1.0,
                }
              : {
                  Laugh: 1.0,
                  'Mouth A': 0.84,
                  'Jaw Open': 0.72 + laughPulse * 0.26,
                  ...parentShot2Eye,
                  Happy: 1.0,
                },
          faceRig: isParentRelease
            ? {
                browRaise: 1.0,
                browTilt: 0.28,
                earPerk: 0.85,
                blushBoost: 0.6,
                headPitch: -0.22,
                headYaw: 0.1,
              }
            : isParentTurnToStar
              ? {
                  browRaise: 0.62,
                  browTilt: 0.82,
                  earPerk: 0.72,
                  blushBoost: 0.5,
                  headPitch: 0.06,
                  headYaw: -0.22,
                  headRoll: -0.1,
                }
              : {
                  browRaise: 0.68 + laughPulse * 0.22,
                  browTilt: 0.24,
                  earPerk: 0.72,
                  blushBoost: 0.65,
                  headPitch: -0.06 + laughPulse * 0.08,
                  headRoll: Math.sin(u * Math.PI * 6) * 0.07,
                },
          handLeft: 'Buka',
          handRight: 'Buka',
        },
        {
          role: 'sibling',
          visible: true,
          x: sibX,
          y: sibY,
          z: sibZ,
          rotY: inFlight ? 0.28 : lerp(0.24, -0.35, smoothstep(landU)),
          bodyPitchRad: sibPitch,
          bodyRollRad: inFlight ? Math.sin(flyU * Math.PI) * 0.25 : 0,
          scaleMultiplier: sibScale,
          groundFeet: false,
          centerHorizontal: true,
          airFactor: inFlight ? 0.95 : bounce1 * 2.0,
          isSeatedOnSofa: !inFlight,
          actionName: inFlight || landU < 0.42 ? 'AN_Popo_bed_glide' : 'AN_Popo_seated_answer',
          clipTimeSec: inFlight ? lerp(0.1, 1.15, flyU) : lerp(1.15, 1.95, landU),
          morphWeights: inFlight
            ? {
                Laugh: 0.95,
                'Mouth A': 1.0,
                'Jaw Open': 1.0,
                Happy: 1.0,
              }
            : isImpactBeat
              ? {
                  'Lid.L': 0.72,
                  'Lid.R': 0.72,
                  'Squint.L': 0.82,
                  'Squint.R': 0.82,
                  'Mouth O': 0.85,
                  Quiver: 0.88,
                  Worry: 0.45,
                }
              : {
                  Laugh: 1.0,
                  'Mouth A': 0.84,
                  'Jaw Open': 0.78 + laughPulse * 0.2,
                  'Lid.L': 0.42,
                  'Lid.R': 0.42,
                  'Squint.L': 0.84,
                  'Squint.R': 0.84,
                  Happy: 1.0,
                  Flush: 0.75,
                },
          faceRig: inFlight
            ? {browRaise: 1.0, browTilt: 0, earPerk: -0.65, blushBoost: 0.6, headPitch: -0.1}
            : isImpactBeat
              ? {browRaise: -0.25, browTilt: -0.82, earPerk: -0.95, blushBoost: 0.85}
              : {browRaise: 0.72, browTilt: 0.14, earPerk: 0.78, blushBoost: 0.8},
          handLeft: 'Buka',
          handRight: 'Buka',
        },
      ],
      hideRoomProps: false,
      hardCut: false,
    };
  }

  // Cut 3: 2.15s - 3.65s (1.50s!) — Medium Close-Up Push-In on Chair & Parent:
  // 4-Beat Living Comedy right before Cut 4:
  //   3A (0.00..0.34): Ticklish Scoop & Playful Dad Chat (side-by-side unobstructed faces!)
  //   3B (0.34..0.60): Dramatic Dip & Effort Wind-Up (Bambang clenched effort face + Popo wide-eyed WHOA gasp!)
  //   3C (0.60..0.82): Explosive Throw Release! (Bambang wide-open "WUUUSH!" heave shout + Popo rockets skyward!)
  //   3D (0.82..1.00): Joyful Laughing Follow-Through looking UP after Popo before the hard cut to Shot 4!
  if (t < 3.65) {
    const u = (t - 2.15) / 1.5;
    const isScoop = u < 0.34;
    const isDipEffort = u >= 0.34 && u < 0.6;
    const isThrow = u >= 0.6 && u < 0.82;
    const isFollowThrough = u >= 0.82;
    const isLaunchPhase = u >= 0.6;

    const scoopU = clamp01(u / 0.34);
    const dipU = isDipEffort ? clamp01((u - 0.34) / 0.26) : 0;
    const launchU = isLaunchPhase ? clamp01((u - 0.6) / 0.4) : 0;
    const throwU = isThrow ? clamp01((u - 0.6) / 0.22) : 0;
    const followU = isFollowThrough ? clamp01((u - 0.82) / 0.18) : 0;

    const chatter = Math.abs(Math.sin(u * Math.PI * 10));
    const dipArc = Math.sin(dipU * Math.PI);

    // Clear horizontal separation (|parentX - starX| >= 0.72m during Scoop & Dip) so BOTH expressive close-up faces read 100% unobstructed!
    const parentPosX = isScoop
      ? lerp(-1.02, -1.06, smoothstep(scoopU))
      : isDipEffort
        ? lerp(-1.06, -1.12, dipArc)
        : lerp(-1.06, -0.84, smoothstep(launchU));

    const starX = isScoop
      ? lerp(chairX, -1.84, smoothstep(scoopU))
      : isDipEffort
        ? lerp(-1.84, -1.8, dipArc)
        : lerp(-1.82, -0.42, smoothstep(launchU));

    const starY = isScoop
      ? lerp(chairSeatY, 0.56, smoothstep(scoopU))
      : isDipEffort
        ? 0.56 - dipArc * 0.1 + dipU * 0.08
        : lerp(0.62, 2.02, launchU) + Math.sin(launchU * Math.PI) * 0.16;

    const starZ = isScoop
      ? lerp(chairZ + 0.06, parentZ + 0.34, smoothstep(scoopU))
      : isDipEffort
        ? parentZ + 0.34
        : lerp(parentZ + 0.34, 0.04, launchU);

    // Bambang stays 3/4 toward camera through Scoop -> Dip -> Throw so his eyes, brows & mouth ALWAYS shine!
    const parentTurn = isScoop
      ? lerp(-0.14, -0.24, smoothstep(scoopU))
      : isDipEffort
        ? lerp(-0.24, -0.14, dipU)
        : lerp(-0.14, 0.32, smoothstep(launchU));

    // Bambang's crisp animated blink in Beat 3A + tight effort eye-squeeze in peak Beat 3B (never stacking Blink + Lid!)
    const scoopBlink = isScoop ? pulseBlink(u, 0.23, 0.04) : 0;
    const effortSqueeze = isDipEffort && dipU >= 0.24 && dipU <= 0.8 ? 0.88 : 0;

    const parentMorphs: Record<string, number> = isScoop
      ? {
          Grin: 1.0,
          Laugh: 0.78,
          'Mouth A': 0.52 + chatter * 0.42,
          'Jaw Open': 0.58 + chatter * 0.34,
          'Smirk.L': 0.54,
          ...(scoopBlink > 0.2
            ? {'Blink.L': scoopBlink, 'Blink.R': scoopBlink}
            : {'Lid.L': 0.48, 'Lid.R': 0.48, 'Squint.L': 0.74, 'Squint.R': 0.74}),
          Happy: 1.0,
        }
      : isDipEffort
        ? {
            Snarl: 0.94,
            'Mouth E': 1.0,
            'Jaw Open': 0.82 + dipArc * 0.18,
            ...(effortSqueeze > 0.2
              ? {'Blink.L': effortSqueeze, 'Blink.R': effortSqueeze}
              : {'Lid.L': 0.68, 'Lid.R': 0.68, 'Squint.L': 0.82, 'Squint.R': 0.82}),
            Happy: 0.9,
          }
        : isThrow
          ? {
              'Mouth A': 1.0,
              'Jaw Open': 1.0,
              Laugh: 0.98,
              'Lid.L': 0.36,
              'Lid.R': 0.36,
              'Squint.L': 0.68,
              'Squint.R': 0.68,
              Happy: 1.0,
            }
          : {
              Laugh: 1.0,
              'Mouth A': 0.9,
              'Jaw Open': 0.84 + Math.abs(Math.sin(followU * Math.PI * 3)) * 0.16,
              'Lid.L': 0.48,
              'Lid.R': 0.48,
              'Squint.L': 0.9,
              'Squint.R': 0.9,
              Happy: 1.0,
            };

    const parentFaceRig: OneShotFaceRigState = isScoop
      ? {
          browRaise: 0.58 + chatter * 0.34,
          browTilt: 0.64,
          earPerk: 0.82,
          blushBoost: 0.5,
          // Counteract AN_Popo_cradle's downward bow so Bambang's face & smile read cleanly to camera!
          headPitch: -0.18,
          headYaw: 0.16,
          headRoll: Math.sin(u * Math.PI * 8) * 0.09,
        }
      : isDipEffort
        ? {
            browRaise: -0.82,
            browTilt: 1.0,
            earPerk: -0.92,
            blushBoost: 0.82,
            // Slight lift against cradle's downward bow so BOTH clenched eyes AND gritted effort teeth shine!
            headPitch: -0.1,
            headYaw: 0.14,
            headRoll: -0.14,
          }
        : isThrow
          ? {
              browRaise: 1.0,
              browTilt: 0.38,
              earPerk: 0.92,
              blushBoost: 0.78,
              headPitch: lerp(-0.16, -0.34, smoothstep(throwU)),
              headYaw: 0.08,
              headRoll: 0.1,
            }
          : {
              browRaise: 0.88,
              browTilt: 0.28,
              earPerk: 0.82,
              blushBoost: 0.8,
              headPitch: -0.36,
              headYaw: 0.06,
              headRoll: 0.08 + Math.sin(followU * Math.PI * 3) * 0.05,
            };

    return {
      timeSec: t,
      durationSec,
      phaseId: 'bed_scoop_launch2',
      phaseLabel: isFollowThrough
        ? 'Shot 3 · Hahaha! Terbang Tinggi!'
        : isThrow
          ? 'Shot 3 · WUUUSH! Dilempar Tinggi!'
          : isDipEffort
            ? 'Shot 3 · Satu... Dua... HUP!!'
            : 'Shot 3 · Medium Scoop & Geli!',
      expressionLabel: isLaunchPhase
        ? 'WAAAH!! Terbang!!'
        : isDipEffort
          ? 'WHOA!! Siap Terbang!'
          : 'Hihihi... Geli!!',
      x: starX,
      y: starY,
      z: starZ,
      // Keep Popo open toward camera (with headYaw compensation against AN_Popo_chair_to_hug's baked sideways turn!)
      rotY: isLaunchPhase ? lerp(0.14, 0.34, launchU) : 0.14,
      bodyPitchRad: isLaunchPhase ? lerp(-0.08, -0.34, launchU) : isDipEffort ? 0.1 * dipArc : 0.04,
      bodyRollRad: isLaunchPhase ? -launchU * 0.2 : Math.sin(u * Math.PI * 10) * 0.06,
      actorVisible: true,
      scaleMultiplier: starScale,
      groundFeet: false,
      centerHorizontal: true,
      airFactor: isLaunchPhase ? 0.98 : isDipEffort ? 0.55 : scoopU * 0.45,
      isSeatedOnSofa: false,
      triggerSofaImpact: false,
      actionName:
        starRigType === 'naoki'
          ? 'AN_Naoki_Expressive_192f'
          : isLaunchPhase
            ? 'AN_Popo_air_float'
            : 'AN_Popo_chair_to_hug',
      clipTimeSec: isLaunchPhase ? launchU * 0.85 : clamp01(u / 0.6) * 1.65,
      morphWeights: isLaunchPhase
        ? {
            'Mouth A': 1.0,
            'Jaw Open': 1.0,
            Laugh: 1.0,
            Happy: 1.0,
            Flush: 0.9,
          }
        : isDipEffort
          ? {
              'Mouth O': 1.0,
              'Jaw Open': 0.96,
              Quiver: 0.38,
              Happy: 0.95,
              Flush: 0.72,
            }
          : {
              Laugh: 1.0,
              'Mouth A': 0.68 + chatter * 0.3,
              'Jaw Open': 0.64 + chatter * 0.32,
              'Lid.L': 0.42,
              'Lid.R': 0.42,
              'Squint.L': 0.92,
              'Squint.R': 0.92,
              Happy: 1.0,
              Flush: 0.95,
            },
      faceRig: isLaunchPhase
        ? {
            browRaise: 1.0,
            browTilt: 0.1,
            earPerk: -0.85,
            blushBoost: 0.9,
            headPitch: -0.18,
            headYaw: -0.12,
            headRoll: -0.14,
          }
        : isDipEffort
          ? {
              browRaise: 1.0,
              browTilt: -0.15,
              earPerk: 1.0,
              blushBoost: 0.7,
              headPitch: -0.12,
              headYaw: -0.32,
              headRoll: 0.08,
            }
          : {
              browRaise: 0.72 + chatter * 0.24,
              browTilt: 0.24,
              earPerk: 0.82,
              blushBoost: 1.0,
              headPitch: -0.06,
              headYaw: -0.34,
              headRoll: -0.1 + Math.sin(u * Math.PI * 10) * 0.08,
            },
      handLeft: 'Buka',
      handRight: 'Buka',
      cameraMode: 'locked25d',
      // Tight expressive Medium Close-Up centered cleanly on Popo & Bambang's faces, tracking upward cleanly on launch!
      view25d: makeCentered25DView(
        isPortrait ? 1.24 : 1.44,
        lerp(0.32, 0.41, smoothstep(u)),
        lerp(0.56, 0.38, smoothstep(launchU)),
      ),
      swivelChair: {
        visible: true,
        x: chairX - (isLaunchPhase ? launchU * 0.1 : 0),
        y: 0,
        z: chairZ,
        rotY: 0.16 + (isLaunchPhase ? Math.sin(launchU * Math.PI * 2) * 0.28 : 0),
        tiltZ: isLaunchPhase ? Math.sin(launchU * Math.PI * 2.5) * 0.08 : 0,
      },
      extraActors: [
        {
          role: 'parent',
          visible: true,
          x: parentPosX,
          y: 0,
          z: parentZ - 0.04,
          rotY: parentTurn,
          bodyPitchRad: isDipEffort
            ? 0.05 + dipArc * 0.06
            : isThrow
              ? lerp(0.04, -0.1, smoothstep(throwU))
              : isFollowThrough
                ? -0.08
                : 0.04,
          bodyRollRad: isDipEffort ? -0.07 * dipArc : isThrow ? 0.07 * throwU : 0,
          scaleMultiplier: parentScale,
          groundFeet: true,
          centerHorizontal: true,
          airFactor: 0,
          isSeatedOnSofa: false,
          actionName: isLaunchPhase ? 'AN_Popo_swing_child' : 'AN_Popo_cradle',
          clipTimeSec: isLaunchPhase
            ? lerp(1.66, 2.38, launchU)
            : isDipEffort
              ? lerp(1.35, 2.05, dipU)
              : lerp(0.35, 1.35, scoopU),
          morphWeights: parentMorphs,
          faceRig: parentFaceRig,
          handLeft: isLaunchPhase ? 'Buka' : 'Genggam',
          handRight: isLaunchPhase ? 'Buka' : 'Genggam',
        },
        {
          role: 'sibling',
          visible: true,
          x: sibBedX,
          y: bedTopY - 0.04,
          z: sibBedZ,
          rotY: -0.42,
          scaleMultiplier: sibScale,
          groundFeet: false,
          centerHorizontal: true,
          airFactor: 0,
          isSeatedOnSofa: true,
          actionName: 'AN_Popo_seated_answer',
          clipTimeSec: 0.4 + u * 1.6,
          morphWeights: isLaunchPhase
            ? {'Mouth A': 0.96, 'Jaw Open': 0.92, Laugh: 0.95, Happy: 1.0}
            : isDipEffort
              ? {'Mouth O': 0.96, 'Jaw Open': 0.82, Happy: 1.0}
              : {
                  Grin: 1.0,
                  'Mouth A': 0.45 + chatter * 0.25,
                  'Jaw Open': 0.45 + chatter * 0.22,
                  'Lid.L': 0.36,
                  'Lid.R': 0.36,
                  'Squint.L': 0.72,
                  'Squint.R': 0.72,
                  Happy: 1.0,
                },
          faceRig: isLaunchPhase
            ? {browRaise: 1.0, browTilt: 0.1, earPerk: 1.0, blushBoost: 0.7, headPitch: -0.22}
            : isDipEffort
              ? {browRaise: 0.95, browTilt: 0, earPerk: 0.95, blushBoost: 0.55}
              : {browRaise: 0.55, browTilt: 0.15, earPerk: 0.75, blushBoost: 0.55},
          handLeft: 'Buka',
          handRight: 'Buka',
        },
      ],
      hideRoomProps: false,
      hardCut: u < 0.06,
    };
  }

  // Cut 4: 3.65s - 5.00s — HARD CUT to Iconic Tilted Dutch-Angle Ceiling Flight with 3-Beat Facial Acting! (Ref 00:04!)
  if (t < 5.0) {
    const u = (t - 3.65) / 1.35;
    const arcU = smoothstep(u);
    const charX = lerp(-0.46, 0.52, arcU);
    // Center vertical framing cleanly so Star's ears stay well clear of the top header bar!
    const charY = 1.16 + Math.sin(u * Math.PI) * 0.16;
    const charZ = lerp(0.28, -0.14, u);
    const dutchRoll = -0.56 + Math.sin(u * Math.PI) * 0.03;

    // 3 distinct mid-air facial beats: 4A Rising Awe ("WOOOAH!") -> 4B Weightless Giggle ("WIIIIII!") -> 4C Falling Brace ("UH-OH!!")
    const isRiseAwe = u < 0.34;
    const isFallBrace = u >= 0.72;
    const giggleWave = Math.abs(Math.sin(u * Math.PI * 10));

    return {
      timeSec: t,
      durationSec,
      phaseId: 'bed_air_ceiling_dutch',
      phaseLabel: isFallBrace
        ? 'Shot 4 · Kamera Plafon Miring (Uh-Oh Mau Jatuh!)'
        : 'Shot 4 · Kamera Plafon Miring (Terbang!)',
      expressionLabel: isRiseAwe
        ? 'WOOOAH!! Tinggi Sekali!'
        : isFallBrace
          ? 'UH-OH!! Siap Mendarat!!'
          : 'WIIIIII!! Terbang Bebas!',
      x: charX,
      y: charY,
      z: charZ,
      rotY: lerp(0.2, -0.16, arcU),
      bodyPitchRad: lerp(0.48, 0.7, arcU),
      bodyRollRad: lerp(-0.22, 0.24, arcU) + (isFallBrace ? Math.sin(u * 45) * 0.04 : 0),
      actorVisible: true,
      scaleMultiplier: 0.52,
      groundFeet: false,
      centerHorizontal: true,
      airFactor: 1.0,
      isSeatedOnSofa: false,
      triggerSofaImpact: false,
      actionName: starRigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_air_float',
      clipTimeSec: lerp(0.08, 1.48, u),
      morphWeights: isRiseAwe
        ? {
            'Mouth O': 1.0,
            'Jaw Open': 0.95,
            Quiver: 0.32,
            Happy: 0.95,
            Flush: 0.55,
          }
        : isFallBrace
          ? {
              'Lid.L': 0.62,
              'Lid.R': 0.62,
              'Squint.L': 0.32,
              'Squint.R': 0.32,
              Frown: 0.88,
              Quiver: 1.0,
              'Mouth E': 0.88,
              'Jaw Mid': 0.48,
              Worry: 1.0,
              Flush: 0.8,
            }
          : {
              Laugh: 1.0,
              'Mouth A': 0.95,
              'Jaw Open': 0.84 + giggleWave * 0.16,
              'Lid.L': 0.34,
              'Lid.R': 0.34,
              'Squint.L': 0.88,
              'Squint.R': 0.88,
              Happy: 1.0,
              Flush: 0.92,
            },
      faceRig: isRiseAwe
        ? {browRaise: 1.0, browTilt: 0, earPerk: 0.85, blushBoost: 0.55, headPitch: -0.06}
        : isFallBrace
          ? {browRaise: 0.25, browTilt: -0.95, earPerk: -1.0, blushBoost: 0.85, headPitch: 0.1}
          : {
              browRaise: 0.85,
              browTilt: 0.15,
              earPerk: -0.65,
              blushBoost: 1.0,
              headRoll: Math.sin(u * Math.PI * 8) * 0.06,
            },
      handLeft: 'Buka',
      handRight: 'Buka',
      cameraMode: 'orbit3d',
      view25d: {zoom: 1, offsetNormX: 0, offsetNormY: 0},
      orbitCamera: {
        position: [lerp(0.88, 1.06, u), floorY + 0.46, 2.58],
        target: [lerp(-0.2, 0.2, arcU), floorY + 1.82, -0.45],
        fovDeg: lerp(56, 51, arcU) + fovBonus * 0.75,
        rollRad: dutchRoll,
      },
      swivelChair: {
        visible: false,
        x: chairX,
        y: 0,
        z: chairZ,
        rotY: 0.16,
      },
      extraActors: [
        {
          role: 'parent',
          visible: false,
          x: parentX,
          y: 0,
          z: parentZ,
          rotY: 0.62,
          scaleMultiplier: parentScale,
          groundFeet: true,
          centerHorizontal: true,
          airFactor: 0,
          isSeatedOnSofa: false,
          actionName: 'AN_Popo_49_present',
          clipTimeSec: 0.4,
          morphWeights: {Smile: 0.9},
          handLeft: 'Buka',
          handRight: 'Buka',
        },
        {
          role: 'sibling',
          visible: false,
          x: sibBedX,
          y: bedTopY - 0.04,
          z: sibBedZ,
          rotY: -0.38,
          scaleMultiplier: sibScale,
          groundFeet: false,
          centerHorizontal: true,
          airFactor: 0,
          isSeatedOnSofa: true,
          actionName: 'AN_Popo_seated_answer',
          clipTimeSec: 0.8,
          morphWeights: {Laugh: 0.9},
          handLeft: 'Buka',
          handRight: 'Buka',
        },
      ],
      hideRoomProps: true,
      hardCut: true,
    };
  }

  // Cut 5: 5.00s - 6.60s — HARD CUT back to Master 2.5D Bedroom -> Snappy Bluey Reaction Close-Up on Mattress! (Ref 00:05 + close-up!)
  const u = (t - 5.0) / (durationSec - 5.0);
  const dropPhase = u < 0.17;
  const dropU = clamp01(u / 0.17);
  const settleU = dropPhase ? 0 : clamp01((u - 0.17) / 0.83);
  const isReactionCloseup = u >= 0.48;
  const isPeekUpBeat = u >= 0.74;
  const laughWave5 = Math.abs(Math.sin(u * Math.PI * 7));
  const mattressBounce = dropPhase
    ? 0
    : Math.abs(Math.sin(settleU * Math.PI * 2.5)) * Math.pow(1 - settleU, 1.5) * 0.24;

  const starX = dropPhase ? lerp(starBedX - 0.48, starBedX, dropU) : starBedX;
  const starY = dropPhase
    ? lerp(1.98, bedTopY, dropU * dropU)
    : bedTopY + mattressBounce;
  const starTriggerImpact = t >= 5.25 && t <= 5.44;
  const chairSettle = Math.sin(u * Math.PI * 2.5) * (1 - u) * 0.08;

  return {
    timeSec: t,
    durationSec,
    phaseId: 'bed_splat_landing',
    phaseLabel: isReactionCloseup
      ? 'Shot 5 · Ekspresi Close-Up di Kasur!'
      : 'Shot 5 · BOING! Mendarat Empuk di Kasur',
    expressionLabel: dropPhase
      ? 'WAAAH!! Mendarat!!'
      : isPeekUpBeat
        ? 'Hehe... Empuk & Seru Banget!'
        : 'Pufff... Muka Nempel Kasur!',
    x: starX,
    y: starY,
    z: starBedZ,
    rotY: isPeekUpBeat ? lerp(0.64, 0.46, clamp01((u - 0.74) / 0.26)) : 0.64,
    bodyPitchRad: dropPhase
      ? lerp(-0.3, 0.18, dropU)
      : isPeekUpBeat
        ? lerp(0.06, -0.04, clamp01((u - 0.74) / 0.26))
        : 0.08 + Math.sin(settleU * Math.PI * 4) * 0.025,
    bodyRollRad: 0,
    actorVisible: true,
    scaleMultiplier: starScale,
    groundFeet: false,
    centerHorizontal: true,
    airFactor: dropPhase ? 0.9 : mattressBounce * 2.2,
    isSeatedOnSofa: !dropPhase,
    triggerSofaImpact: starTriggerImpact,
    impactId: starTriggerImpact ? 'bed_toss_impact_2' : undefined,
    actionName: starRigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : 'AN_Popo_prone_land',
    clipTimeSec: dropPhase ? lerp(0.15, 0.65, dropU) : lerp(0.75, 1.44, settleU),
    morphWeights: dropPhase
      ? {
          'Mouth O': 0.96,
          'Jaw Open': 0.86,
          Quiver: 0.85,
          'Squint.L': 0.62,
          'Squint.R': 0.62,
          Worry: 0.75,
        }
      : isPeekUpBeat
        ? {
            'Squint.L': 0.52,
            'Lid.R': 0.76,
            'Smirk.L': 0.92,
            Grin: 0.95,
            'Jaw Mid': 0.36,
            Flush: 0.85,
            Happy: 1.0,
          }
        : {
            'Lid.L': 0.76,
            'Lid.R': 0.76,
            Quiver: 1.0,
            Frown: 0.86,
            'Mouth E': 0.68,
            'Jaw Mid': 0.3,
            Worry: 0.85,
            Flush: 0.9,
          },
    faceRig: dropPhase
      ? {browRaise: 0.9, browTilt: -0.7, earPerk: -0.95, blushBoost: 0.6}
      : isPeekUpBeat
        ? {browRaise: 0.62, browTilt: 0.35, earPerk: 0.72, blushBoost: 0.9, headRoll: 0.1}
        : {browRaise: -0.15, browTilt: -0.95, earPerk: -1.0, blushBoost: 0.95},
    handLeft: 'Buka',
    handRight: 'Buka',
    cameraMode: 'locked25d',
    view25d: isReactionCloseup
      ? makeCentered25DView(isPortrait ? 1.32 : 1.54, 0.57, 0.58)
      : {zoom: 1, offsetNormX: 0, offsetNormY: 0},
    swivelChair: {
      visible: true,
      x: chairX - 0.08,
      y: 0,
      z: chairZ,
      rotY: 0.28 + chairSettle,
      tiltZ: chairSettle * 0.4,
    },
    extraActors: [
      {
        role: 'parent',
        visible: true,
        x: parentX + 0.06,
        y: 0,
        z: parentZ,
        rotY: 0.54,
        bodyPitchRad: 0.02,
        scaleMultiplier: parentScale,
        groundFeet: true,
        centerHorizontal: true,
        airFactor: 0,
        isSeatedOnSofa: false,
        actionName: 'AN_Popo_49_present',
        clipTimeSec: 0.6 + u * 2.4,
        morphWeights: {
          Laugh: 1.0,
          'Mouth A': 0.84,
          'Jaw Open': 0.76 + laughWave5 * 0.22,
          'Lid.L': 0.48,
          'Lid.R': 0.48,
          'Squint.L': 0.88,
          'Squint.R': 0.88,
          Happy: 1.0,
          Flush: 0.65,
        },
        faceRig: {
          browRaise: 0.72 + laughWave5 * 0.2,
          browTilt: 0.26,
          earPerk: 0.82,
          blushBoost: 0.7,
          headPitch: -0.05 + laughWave5 * 0.08,
          headRoll: Math.sin(u * Math.PI * 5) * 0.07,
        },
        handLeft: 'Buka',
        handRight: 'Buka',
      },
      {
        role: 'sibling',
        visible: true,
        x: sibBedX,
        y: bedTopY - 0.04 + mattressBounce * 0.55,
        z: sibBedZ,
        rotY: -0.38,
        scaleMultiplier: sibScale,
        groundFeet: false,
        centerHorizontal: true,
        airFactor: 0,
        isSeatedOnSofa: true,
        actionName: 'AN_Popo_seated_answer',
        clipTimeSec: 0.35 + u * 1.8,
        morphWeights: u < 0.36
          ? {
              'Mouth O': 0.94,
              'Jaw Open': 0.78,
              Quiver: 0.45,
              Happy: 0.9,
            }
          : {
              Grin: 1.0,
              'Mouth E': 0.92,
              'Jaw Mid': 0.44 + laughWave5 * 0.2,
              'Smirk.R': 0.52,
              'Lid.L': 0.42,
              'Lid.R': 0.42,
              'Squint.L': 0.58,
              'Squint.R': 0.58,
              Happy: 1.0,
              Flush: 0.78,
            },
        faceRig: u < 0.36
          ? {browRaise: 1.0, browTilt: -0.25, earPerk: 0.95, blushBoost: 0.5}
          : {browRaise: 0.48, browTilt: 0.52, earPerk: 0.7, blushBoost: 0.85, headRoll: -0.08},
        handLeft: 'Buka',
        handRight: 'Buka',
      },
    ],
    hideRoomProps: false,
    hardCut: dropPhase || (u >= 0.48 && u < 0.53),
  };
}
