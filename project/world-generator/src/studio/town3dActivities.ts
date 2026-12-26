import type {TownColliderBox} from './town3dLayout';
import {TOWN3D_WORLD_RADIUS} from './town3dLayout';

export type TownActivityMode = 'walk' | 'police_car' | 'fire_truck' | 'city_bus' | 'dino_play';

export type BusCameraViewMode = 'chase' | 'window';

export type DinoAttractionId =
  | 'dino_slide'
  | 'dino_swing'
  | 'dino_rider'
  | 'dino_trampoline';

export interface PoliceCarState {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  isDriving: boolean;
}

export interface FireTruckState extends PoliceCarState {
  ladderYaw: number;
}

export interface PoliceCarInput {
  throttle: number; // -1..1 (W / Up = +1, S / Down = -1)
  steer: number; // -1..1 (A / Left = +1 turn left, D / Right = -1 turn right)
  boost?: boolean;
}

export interface DinoPlaygroundZoneDef {
  id: 'dino_playground';
  label: string;
  shortLabel: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  spawnX: number;
  spawnZ: number;
  facingYaw: number;
}

export interface DinoAttractionDef {
  id: DinoAttractionId;
  label: string;
  shortLabel: string;
  accentHex: string;
  /** Local offset relative to TOWN3D_DINO_PLAYGROUND_ZONE center */
  localX: number;
  localZ: number;
  /** World coordinates */
  x: number;
  z: number;
  facingYaw: number;
  interactRadius: number;
}

export interface DinoPlayPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  scaleY: number;
  /** Animation parameter for the 3D attraction rig itself (e.g. swing angle, rocker pitch, mat dip) */
  rigPhase: number;
}

export interface NearbyTownActivity {
  kind: 'police_car' | 'fire_truck' | 'city_bus' | 'dino_attraction';
  id: string;
  label: string;
  actionLabel: string;
  accentHex: string;
  distance: number;
}

/**
 * Parked position of the player-drivable Bing-style Police Cruiser right along the
 * Northern Avenue forecourt in front of Kantor Polisi, facing west down the paved road.
 */
export const TOWN3D_POLICE_CAR_PARK_SPOT = {
  x: 23.8,
  z: -13.4,
  yaw: -Math.PI * 0.5,
} as const;

/**
 * Parked position of the player-drivable Bing-style Fire Truck ("PEMADAM") directly in front
 * of Pos Pemadam Kebakaran (pin_fire_station at x=35, z=-2.2), facing west toward the boulevard.
 */
export const TOWN3D_FIRE_TRUCK_PARK_SPOT = {
  x: 24.0,
  z: 2.0,
  yaw: -Math.PI * 0.5,
} as const;

/**
 * Sunny, 100% walkable 3D Playground Dino Courtyard nestled right beside Taman Dino Pelangi,
 * verified clear of roads, buildings, hills, and world boundaries.
 */
export const TOWN3D_DINO_PLAYGROUND_ZONE: DinoPlaygroundZoneDef = {
  id: 'dino_playground',
  label: 'Playground Dino Pelangi',
  shortLabel: 'Playground Dino',
  x: 49.5,
  z: -42.5,
  width: 14.0,
  depth: 13.0,
  spawnX: 43.4,
  spawnZ: -42.5,
  facingYaw: Math.PI * 0.5,
};

const PG_CX = TOWN3D_DINO_PLAYGROUND_ZONE.x;
const PG_CZ = TOWN3D_DINO_PLAYGROUND_ZONE.z;

/** 4 interactive composite 3D attractions arranged cleanly around the open Dino Playground courtyard */
export const DINO_PLAYGROUND_ATTRACTIONS: readonly DinoAttractionDef[] = [
  {
    id: 'dino_slide',
    label: 'Perosotan Dino',
    shortLabel: 'Perosotan',
    accentHex: '#5FD3A2',
    localX: -2.4,
    localZ: -3.2,
    x: PG_CX - 2.4,
    z: PG_CZ - 3.2,
    facingYaw: 0,
    interactRadius: 3.1,
  },
  {
    id: 'dino_swing',
    label: 'Ayunan Pelangi',
    shortLabel: 'Ayunan',
    accentHex: '#FF9E6B',
    localX: 3.1,
    localZ: -3.0,
    x: PG_CX + 3.1,
    z: PG_CZ - 3.0,
    facingYaw: 0,
    interactRadius: 3.0,
  },
  {
    id: 'dino_rider',
    label: 'Dino Goyang',
    shortLabel: 'Dino Goyang',
    accentHex: '#7BC4FA',
    localX: -2.2,
    localZ: 3.1,
    x: PG_CX - 2.2,
    z: PG_CZ + 3.1,
    facingYaw: Math.PI * 0.35,
    interactRadius: 2.8,
  },
  {
    id: 'dino_trampoline',
    label: 'Trampolin Awan',
    shortLabel: 'Trampolin',
    accentHex: '#F7CE5B',
    localX: 3.1,
    localZ: 3.0,
    x: PG_CX + 3.1,
    z: PG_CZ + 3.0,
    facingYaw: -Math.PI * 0.25,
    interactRadius: 3.0,
  },
];

export function createInitialPoliceCarState(): PoliceCarState {
  return {
    x: TOWN3D_POLICE_CAR_PARK_SPOT.x,
    z: TOWN3D_POLICE_CAR_PARK_SPOT.z,
    yaw: TOWN3D_POLICE_CAR_PARK_SPOT.yaw,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    isDriving: false,
  };
}

export function createInitialFireTruckState(): FireTruckState {
  return {
    x: TOWN3D_FIRE_TRUCK_PARK_SPOT.x,
    z: TOWN3D_FIRE_TRUCK_PARK_SPOT.z,
    yaw: TOWN3D_FIRE_TRUCK_PARK_SPOT.yaw,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    isDriving: false,
    ladderYaw: 0,
  };
}

export const WALK_CAMERA_TURN_SPEED_RAD_PER_SEC = 1.95;

/**
 * Rotates a camera position horizontally around a look target in Three.js Y-up coordinates
 * so pressing A/D (or ArrowLeft/ArrowRight) smoothly turns the player's camera POV left/right
 * without needing the mouse cursor.
 *
 * `turnStrafe`: -1 = turn left (A / ArrowLeft, +yaw CCW), +1 = turn right (D / ArrowRight, -yaw CW).
 */
export function rotateCameraHorizontalAroundTarget(
  camX: number,
  camZ: number,
  targetX: number,
  targetZ: number,
  turnStrafe: number,
  dt: number,
  turnSpeedRadPerSec = WALK_CAMERA_TURN_SPEED_RAD_PER_SEC,
): {
  camX: number;
  camZ: number;
  forwardX: number;
  forwardZ: number;
  headingYaw: number;
} {
  const safeDt = Math.min(Math.max(dt, 0), 0.12);
  const deltaYaw = -clamp(turnStrafe, -1, 1) * turnSpeedRadPerSec * safeDt;
  const ox = camX - targetX;
  const oz = camZ - targetZ;
  const cos = Math.cos(deltaYaw);
  const sin = Math.sin(deltaYaw);
  const rotOx = ox * cos + oz * sin;
  const rotOz = -ox * sin + oz * cos;
  const nextCamX = targetX + rotOx;
  const nextCamZ = targetZ + rotOz;

  const dist = Math.hypot(rotOx, rotOz);
  const forwardX = dist > 1e-5 ? -rotOx / dist : 0;
  const forwardZ = dist > 1e-5 ? -rotOz / dist : -1;
  const headingYaw = Math.atan2(forwardX, forwardZ);

  return {
    camX: nextCamX,
    camZ: nextCamZ,
    forwardX,
    forwardZ,
    headingYaw,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function isPointCollidingWithBoxes(
  x: number,
  z: number,
  radius: number,
  colliders: readonly TownColliderBox[],
): boolean {
  for (const box of colliders) {
    if (
      x + radius > box.minX &&
      x - radius < box.maxX &&
      z + radius > box.minZ &&
      z - radius < box.maxZ
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Pure frame-rate-independent driving physics for the drivable Police Car.
 * Forward heading follows Three.js vehicle convention (+Z local rotated by yaw):
 * fwdX = sin(yaw), fwdZ = cos(yaw).
 */
export function resolvePoliceCarDriveStep(
  prev: PoliceCarState,
  input: PoliceCarInput,
  dt: number,
  colliders: readonly TownColliderBox[],
  worldRadius = TOWN3D_WORLD_RADIUS - 3.0,
): PoliceCarState {
  const safeDt = Math.min(Math.max(dt, 0), 0.08);
  const throttle = clamp(input.throttle, -1, 1);
  const steerInput = clamp(input.steer, -1, 1);

  const maxForwardSpeed = input.boost ? 19.5 : 14.5;
  const maxReverseSpeed = 7.0;
  const accelRate = 16.5;
  const brakeRate = 24.0;
  const coastDrag = 7.5;

  let speed = prev.speed;
  if (Math.abs(throttle) > 0.04) {
    const acceleratingOpposite =
      (throttle > 0 && speed < -0.15) || (throttle < 0 && speed > 0.15);
    const rate = acceleratingOpposite ? brakeRate : accelRate;
    speed += throttle * rate * safeDt;
    speed = clamp(speed, -maxReverseSpeed, maxForwardSpeed);
  } else {
    const decay = coastDrag * safeDt;
    if (Math.abs(speed) <= decay) {
      speed = 0;
    } else {
      speed -= Math.sign(speed) * decay;
    }
  }

  // Smooth front wheel steering angle (-0.52..0.52 rad)
  const targetSteerAngle = steerInput * 0.52;
  const steerLerp = 1 - Math.exp(-12 * safeDt);
  const steerAngle = prev.steerAngle + (targetSteerAngle - prev.steerAngle) * steerLerp;

  // Turn yaw proportionally to forward/reverse speed (also allows gentle turning at low crawl speed)
  let yaw = prev.yaw;
  if (Math.abs(speed) > 0.12) {
    const speedFactor = clamp(Math.abs(speed) / 6.0, 0.25, 1.0);
    const reverseSign = speed >= 0 ? 1 : -1;
    yaw += steerInput * reverseSign * 2.15 * speedFactor * safeDt;
  }

  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  let nextX = prev.x + fwdX * speed * safeDt;
  let nextZ = prev.z + fwdZ * speed * safeDt;

  const carRadius = 1.38;
  // Sliding collision against town buildings & landmarks
  for (const box of colliders) {
    const minX = box.minX - carRadius;
    const maxX = box.maxX + carRadius;
    const minZ = box.minZ - carRadius;
    const maxZ = box.maxZ + carRadius;
    if (nextX > minX && nextX < maxX && nextZ > minZ && nextZ < maxZ) {
      const penLeft = Math.abs(nextX - minX);
      const penRight = Math.abs(maxX - nextX);
      const penTop = Math.abs(nextZ - minZ);
      const penBottom = Math.abs(maxZ - nextZ);
      const minPen = Math.min(penLeft, penRight, penTop, penBottom);
      if (minPen === penLeft) nextX = minX;
      else if (minPen === penRight) nextX = maxX;
      else if (minPen === penTop) nextZ = minZ;
      else nextZ = maxZ;
      speed *= 0.45;
    }
  }

  // Clamp cleanly inside island perimeter
  const r = Math.hypot(nextX, nextZ);
  if (r > worldRadius) {
    const scale = worldRadius / r;
    nextX *= scale;
    nextZ *= scale;
    speed *= 0.5;
  }

  const wheelRadius = 0.36;
  const wheelSpin = prev.wheelSpin + (speed * safeDt) / wheelRadius;

  return {
    x: nextX,
    z: nextZ,
    yaw,
    speed,
    steerAngle,
    wheelSpin,
    isDriving: Math.abs(speed) > 0.12,
  };
}

/**
 * Pure frame-rate-independent driving physics for the drivable Fire Truck ("PEMADAM").
 * Supports steering, boost, sliding collision, and a rotating roof ladder turntable.
 */
export function resolveFireTruckDriveStep(
  prev: FireTruckState,
  input: PoliceCarInput,
  dt: number,
  colliders: readonly TownColliderBox[],
  worldRadius = TOWN3D_WORLD_RADIUS - 3.0,
  ladderSpin = true,
): FireTruckState {
  const safeDt = Math.min(Math.max(dt, 0), 0.08);
  const throttle = clamp(input.throttle, -1, 1);
  const steerInput = clamp(input.steer, -1, 1);

  const maxForwardSpeed = input.boost ? 18.0 : 13.5;
  const maxReverseSpeed = 6.5;
  const accelRate = 14.5;
  const brakeRate = 22.0;
  const coastDrag = 6.8;

  let speed = prev.speed;
  if (Math.abs(throttle) > 0.04) {
    const acceleratingOpposite =
      (throttle > 0 && speed < -0.15) || (throttle < 0 && speed > 0.15);
    const rate = acceleratingOpposite ? brakeRate : accelRate;
    speed += throttle * rate * safeDt;
    speed = clamp(speed, -maxReverseSpeed, maxForwardSpeed);
  } else {
    const decay = coastDrag * safeDt;
    if (Math.abs(speed) <= decay) {
      speed = 0;
    } else {
      speed -= Math.sign(speed) * decay;
    }
  }

  const targetSteerAngle = steerInput * 0.52;
  const steerLerp = 1 - Math.exp(-11 * safeDt);
  const steerAngle = prev.steerAngle + (targetSteerAngle - prev.steerAngle) * steerLerp;

  let yaw = prev.yaw;
  if (Math.abs(speed) > 0.12) {
    const speedFactor = clamp(Math.abs(speed) / 6.0, 0.25, 1.0);
    const reverseSign = speed >= 0 ? 1 : -1;
    yaw += steerInput * reverseSign * 2.05 * speedFactor * safeDt;
  }

  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  let nextX = prev.x + fwdX * speed * safeDt;
  let nextZ = prev.z + fwdZ * speed * safeDt;

  const truckRadius = 1.52;
  for (const box of colliders) {
    const minX = box.minX - truckRadius;
    const maxX = box.maxX + truckRadius;
    const minZ = box.minZ - truckRadius;
    const maxZ = box.maxZ + truckRadius;
    if (nextX > minX && nextX < maxX && nextZ > minZ && nextZ < maxZ) {
      const penLeft = Math.abs(nextX - minX);
      const penRight = Math.abs(maxX - nextX);
      const penTop = Math.abs(nextZ - minZ);
      const penBottom = Math.abs(maxZ - nextZ);
      const minPen = Math.min(penLeft, penRight, penTop, penBottom);
      if (minPen === penLeft) nextX = minX;
      else if (minPen === penRight) nextX = maxX;
      else if (minPen === penTop) nextZ = minZ;
      else nextZ = maxZ;
      speed *= 0.45;
    }
  }

  const r = Math.hypot(nextX, nextZ);
  if (r > worldRadius) {
    const scale = worldRadius / r;
    nextX *= scale;
    nextZ *= scale;
    speed *= 0.5;
  }

  const wheelRadius = 0.42;
  const wheelSpin = prev.wheelSpin + (speed * safeDt) / wheelRadius;
  const ladderYaw = (prev.ladderYaw + (ladderSpin ? safeDt * 0.9 : 0)) % (Math.PI * 2);

  return {
    x: nextX,
    z: nextZ,
    yaw,
    speed,
    steerAngle,
    wheelSpin,
    isDriving: Math.abs(speed) > 0.12,
    ladderYaw,
  };
}

/**
 * Finds an unobstructed curb/roadside position when stepping out of the Police Car or City Bus.
 */
export function findSafeVehicleAlightPos(
  vehX: number,
  vehZ: number,
  vehYaw: number,
  sideOffset: number,
  colliders: readonly TownColliderBox[],
  worldRadius = TOWN3D_WORLD_RADIUS - 2.0,
): {x: number; z: number; yaw: number} {
  // Local right vector when forward is (sin(yaw), cos(yaw)) is (cos(yaw), -sin(yaw))
  const rightX = Math.cos(vehYaw);
  const rightZ = -Math.sin(vehYaw);
  const fwdX = Math.sin(vehYaw);
  const fwdZ = Math.cos(vehYaw);

  const candidates: Array<{x: number; z: number}> = [
    {x: vehX - rightX * sideOffset, z: vehZ - rightZ * sideOffset},
    {x: vehX + rightX * sideOffset, z: vehZ + rightZ * sideOffset},
    {x: vehX - fwdX * (sideOffset + 1.2), z: vehZ - fwdZ * (sideOffset + 1.2)},
    {x: vehX + fwdX * (sideOffset + 1.2), z: vehZ + fwdZ * (sideOffset + 1.2)},
    {x: vehX, z: vehZ - sideOffset},
    {x: vehX, z: vehZ + sideOffset},
  ];

  for (const cand of candidates) {
    if (
      Math.hypot(cand.x, cand.z) <= worldRadius &&
      !isPointCollidingWithBoxes(cand.x, cand.z, 0.72, colliders)
    ) {
      return {x: cand.x, z: cand.z, yaw: vehYaw};
    }
  }

  const clampedR = Math.hypot(vehX, vehZ);
  if (clampedR > worldRadius) {
    const s = worldRadius / clampedR;
    return {x: vehX * s, z: vehZ * s, yaw: vehYaw};
  }
  return {x: vehX, z: vehZ, yaw: vehYaw};
}

export function isInsideDinoPlayground(x: number, z: number, margin = 1.6): boolean {
  const hw = TOWN3D_DINO_PLAYGROUND_ZONE.width * 0.5 + margin;
  const hd = TOWN3D_DINO_PLAYGROUND_ZONE.depth * 0.5 + margin;
  return (
    Math.abs(x - TOWN3D_DINO_PLAYGROUND_ZONE.x) <= hw &&
    Math.abs(z - TOWN3D_DINO_PLAYGROUND_ZONE.z) <= hd
  );
}

export function findNearbyDinoAttraction(
  x: number,
  z: number,
  maxBonusDist = 0,
): {attraction: DinoAttractionDef; distance: number} | null {
  let best: {attraction: DinoAttractionDef; distance: number} | null = null;
  for (const attr of DINO_PLAYGROUND_ATTRACTIONS) {
    const d = Math.hypot(x - attr.x, z - attr.z);
    if (d <= attr.interactRadius + maxBonusDist && (!best || d < best.distance)) {
      best = {attraction: attr, distance: d};
    }
  }
  return best;
}

/**
 * Evaluates looping 3D character pose and attraction rig phase when playing on any of the
 * 4 Dino Playground attractions.
 */
export function evaluateDinoPlayPose(
  attractionId: DinoAttractionId,
  elapsedSec: number,
): DinoPlayPose {
  const attr =
    DINO_PLAYGROUND_ATTRACTIONS.find((a) => a.id === attractionId) ??
    DINO_PLAYGROUND_ATTRACTIONS[0];

  if (attractionId === 'dino_slide') {
    // 4.4s joyful loop: hop at top (0..0.22), swoosh down curved slide chute (0.22..0.72),
    // celebratory bounce at bottom (0.72..1.0)
    const cycle = ((elapsedSec % 4.4) + 4.4) % 4.4;
    const t = cycle / 4.4;
    if (t < 0.22) {
      const p = t / 0.22;
      const hop = Math.sin(p * Math.PI) * 0.14;
      return {
        x: attr.x,
        y: 2.15 + hop,
        z: attr.z - 1.15,
        yaw: 0,
        pitch: 0.08,
        roll: Math.sin(p * Math.PI * 2) * 0.06,
        scaleY: 1,
        rigPhase: p,
      };
    }
    if (t < 0.72) {
      const p = (t - 0.22) / 0.5;
      // Smooth ease-in-out slide down the chute from z = -1.15 -> +1.65, y = 2.15 -> 0.34
      const ease = p * p * (3 - 2 * p);
      const slideZ = -1.15 + ease * 2.8;
      const slideY = 2.15 - ease * 1.81 + Math.sin(ease * Math.PI) * 0.06;
      return {
        x: attr.x,
        y: slideY,
        z: attr.z + slideZ,
        yaw: 0,
        pitch: -0.32,
        roll: Math.sin(p * Math.PI * 3) * 0.04,
        scaleY: 0.96,
        rigPhase: ease,
      };
    }
    const p = (t - 0.72) / 0.28;
    const cheerHop = Math.abs(Math.sin(p * Math.PI * 2)) * 0.26;
    return {
      x: attr.x,
      y: 0.18 + cheerHop,
      z: attr.z + 1.85,
      yaw: Math.sin(p * Math.PI) * 0.28,
      pitch: 0,
      roll: Math.sin(p * Math.PI * 2) * 0.08,
      scaleY: 1 + cheerHop * 0.15,
      rigPhase: 1,
    };
  }

  if (attractionId === 'dino_swing') {
    // Pendulum swing pivoted at y = 2.85, rope length = 1.92
    const swingAngle = Math.sin(elapsedSec * 2.35) * 0.54;
    const pivotY = 2.85;
    const ropeLen = 1.92;
    const offsetZ = Math.sin(swingAngle) * ropeLen;
    const seatY = pivotY - Math.cos(swingAngle) * ropeLen;
    return {
      x: attr.x,
      y: seatY + 0.08,
      z: attr.z + offsetZ,
      yaw: 0,
      pitch: -swingAngle * 0.65,
      roll: 0,
      scaleY: 1,
      rigPhase: swingAngle,
    };
  }

  if (attractionId === 'dino_rider') {
    // Bouncy coiled-spring baby dinosaur rocker
    const rock = Math.sin(elapsedSec * 4.2) * 0.28;
    const bounce = Math.abs(Math.cos(elapsedSec * 4.2)) * 0.14;
    const dirX = Math.sin(attr.facingYaw);
    const dirZ = Math.cos(attr.facingYaw);
    return {
      x: attr.x + dirX * rock * 0.32,
      y: 0.88 + bounce,
      z: attr.z + dirZ * rock * 0.32,
      yaw: attr.facingYaw,
      pitch: rock * 0.9,
      roll: Math.sin(elapsedSec * 2.1) * 0.07,
      scaleY: 1 + bounce * 0.18,
      rigPhase: rock,
    };
  }

  // dino_trampoline: joyful rhythmic high jump with cute squash-and-stretch!
  const cycle = ((elapsedSec % 1.35) + 1.35) % 1.35;
  const t = cycle / 1.35;
  let jumpY = 0;
  let scaleY = 1;
  let matDip = 0;
  if (t < 0.22) {
    // Soft mat dip & squash right before takeoff
    const p = Math.sin((t / 0.22) * Math.PI);
    matDip = p * 0.16;
    jumpY = -matDip;
    scaleY = 1 - p * 0.16;
  } else {
    // Parabolic air arc!
    const airT = (t - 0.22) / 0.78;
    const arc = 4 * airT * (1 - airT);
    jumpY = arc * 1.48;
    scaleY = 1 + (arc > 0.35 ? 0.1 : -0.04);
  }
  return {
    x: attr.x,
    y: 0.56 + jumpY,
    z: attr.z,
    yaw: attr.facingYaw + Math.sin(elapsedSec * 1.8) * 0.35,
    pitch: 0,
    roll: Math.sin(elapsedSec * 3.2) * 0.09,
    scaleY,
    rigPhase: matDip,
  };
}
