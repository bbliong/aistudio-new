import * as THREE from 'three';
import {type Full3DRoomContext, mulberry32} from './full3dStorybookCore';
import {type TownArchBuilder} from './town3dArchitecture';
import {createCurvedVehicleBodyGeometry} from './bingOrganicGeometry';

export type BusStopPhase = 'cruising' | 'arriving' | 'boarding' | 'departing';

export interface BusCycleState {
  phase: BusStopPhase;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  doorOpen: number;
  wheelAngle: number;
  /** 0..1 progress of waiting passengers walking from curb into bus */
  boardProgress: number;
  /** 0..1 progress of arriving passengers stepping off bus onto curb */
  alightProgress: number;
}

export interface TrafficLaneRoute {
  id: string;
  axis: 'x' | 'z';
  fixedCoord: number;
  minCoord: number;
  maxCoord: number;
  direction: 1 | -1;
  speed: number;
  phaseOffsetSec: number;
}

export interface TrafficVehiclePose {
  x: number;
  z: number;
  yaw: number;
  wheelAngle: number;
  bounceY: number;
}

export interface PedestrianPose {
  x: number;
  z: number;
  yaw: number;
  legSwing: number;
  bobY: number;
}

export type AnimalSpecies = 'puppy' | 'bunny' | 'kitty' | 'bear' | 'fox' | 'duck';

/**
 * Pure organic breeze wave for swaying trees: combines a traveling wind gust across (x, z)
 * with per-tree natural phase so the whole forest ripples smoothly without rigid sync.
 */
export function computeTreeSwayAngles(
  elapsedSec: number,
  x: number,
  z: number,
  phase: number,
  amplitude = 0.042,
): {rotX: number; rotZ: number} {
  const gust = Math.sin(elapsedSec * 1.45 + x * 0.085 + z * 0.065 + phase);
  const flutter = Math.sin(elapsedSec * 2.75 + phase * 1.9 + x * 0.14) * 0.35;
  const cross = Math.cos(elapsedSec * 1.15 + z * 0.095 - phase * 0.7) * 0.65;
  return {
    rotZ: (gust + flutter) * amplitude,
    rotX: cross * amplitude * 0.68,
  };
}

/**
 * Deterministic 28-second City Bus ("BIS KOTA HALO") stop-and-go cycle along Main Highway Westbound lane (z = 5.80).
 * Main Highway Westbound spans z ∈ [4.1, 7.5] (midpoint 5.80); keeping the bus strictly straight keeps it 0.50m inside
 * both the North curb (4.1, flush with Town Square plaza rim) and the centerline (7.5), with zero swerving or clipping!
 */
export const BUS_CYCLE_DURATION_SEC = 28;
export const BUS_STOP_X = -13.5;
export const BUS_LANE_Z = 5.8;
const BUS_START_X = 76;
const BUS_END_X = -88;

/** Canonical unobstructed lane routes for all 6 moving patrol cruisers & town cars */
export const TOWN3D_TRAFFIC_ROUTES: readonly (TrafficLaneRoute & {
  kind: 'police' | 'coral' | 'yellow' | 'mint' | 'blue';
  halfWidth: number;
  halfLength: number;
})[] = [
  {
    id: 'police_main_eastbound',
    kind: 'police',
    axis: 'x',
    fixedCoord: 9.2,
    minCoord: -96,
    maxCoord: 96,
    direction: 1,
    speed: 9.2,
    phaseOffsetSec: 9.8,
    halfWidth: 0.96,
    halfLength: 1.82,
  },
  {
    id: 'police_north_westbound',
    kind: 'police',
    axis: 'x',
    fixedCoord: -15.85,
    minCoord: -94,
    maxCoord: 24,
    direction: -1,
    speed: 8.6,
    phaseOffsetSec: 2.2,
    halfWidth: 0.96,
    halfLength: 1.82,
  },
  {
    id: 'car_main_east_coral',
    kind: 'coral',
    axis: 'x',
    fixedCoord: 9.2,
    minCoord: -98,
    maxCoord: 98,
    direction: 1,
    speed: 8.2,
    phaseOffsetSec: 17.5,
    halfWidth: 0.92,
    halfLength: 1.72,
  },
  {
    id: 'car_north_east_yellow',
    kind: 'yellow',
    axis: 'x',
    fixedCoord: -13.15,
    minCoord: -92,
    maxCoord: 24,
    direction: 1,
    speed: 7.4,
    phaseOffsetSec: 10.6,
    halfWidth: 0.92,
    halfLength: 1.72,
  },
  {
    id: 'car_north_highway_mint',
    kind: 'mint',
    axis: 'z',
    fixedCoord: 11.55,
    minCoord: -94,
    maxCoord: -17.5,
    direction: -1,
    speed: 8.8,
    phaseOffsetSec: 1.5,
    halfWidth: 0.92,
    halfLength: 1.72,
  },
  {
    id: 'car_south_causeway_blue',
    kind: 'blue',
    axis: 'z',
    fixedCoord: -0.35,
    minCoord: 11.5,
    maxCoord: 98,
    direction: 1,
    speed: 8.4,
    phaseOffsetSec: 2.2,
    halfWidth: 0.92,
    halfLength: 1.72,
  },
];

function busLaneZAtX(_x: number): number {
  return BUS_LANE_Z;
}

export function evaluateBusCycleState(elapsedSec: number): BusCycleState {
  // Shift initial clock so on first load the bus is pulled right into Halte Bay actively boarding & alighting!
  const t = (((elapsedSec + 10.6) % BUS_CYCLE_DURATION_SEC) + BUS_CYCLE_DURATION_SEC) % BUS_CYCLE_DURATION_SEC;

  // Timeline:
  // 0.0 .. 6.5s  : Cruising Westbound from +76 -> +1.5
  // 6.5 .. 9.5s  : Arriving / braking smoothly from +1.5 -> -13.5 (BUS_STOP_X)
  // 9.5 .. 17.5s : Stopped at HALTE KOTA (8.0s): doors open, passengers alight & board!
  // 17.5 .. 20.5s: Departing / accelerating smoothly from -13.5 -> -28.5
  // 20.5 .. 28.0s: Cruising Westbound from -28.5 -> -88
  const arriveStartX = BUS_STOP_X + 15.0;
  const departEndX = BUS_STOP_X - 15.0;

  let phase: BusStopPhase = 'cruising';
  let x = BUS_START_X;
  let speed = 0;
  let doorOpen = 0;
  let boardProgress = 0;
  let alightProgress = 0;

  if (t < 6.5) {
    phase = 'cruising';
    const u = t / 6.5;
    x = BUS_START_X + (arriveStartX - BUS_START_X) * u;
    speed = Math.abs(arriveStartX - BUS_START_X) / 6.5;
  } else if (t < 9.5) {
    phase = 'arriving';
    const u = (t - 6.5) / 3.0;
    const easeOut = 1 - (1 - u) * (1 - u);
    x = arriveStartX + (BUS_STOP_X - arriveStartX) * easeOut;
    speed = (2 * (1 - u) * Math.abs(BUS_STOP_X - arriveStartX)) / 3.0;
  } else if (t < 17.5) {
    phase = 'boarding';
    x = BUS_STOP_X;
    speed = 0;
    const localT = t - 9.5;
    if (localT < 0.7) {
      doorOpen = localT / 0.7;
    } else if (localT < 7.2) {
      doorOpen = 1;
    } else {
      doorOpen = Math.max(0, 1 - (localT - 7.2) / 0.8);
    }
    alightProgress = Math.max(0, Math.min(1, (localT - 0.8) / 3.0));
    boardProgress = Math.max(0, Math.min(1, (localT - 3.4) / 3.5));
  } else if (t < 20.5) {
    phase = 'departing';
    const u = (t - 17.5) / 3.0;
    const easeIn = u * u;
    x = BUS_STOP_X + (departEndX - BUS_STOP_X) * easeIn;
    speed = (2 * u * Math.abs(departEndX - BUS_STOP_X)) / 3.0;
    alightProgress = 1;
    boardProgress = 1;
  } else {
    phase = 'cruising';
    const u = (t - 20.5) / 7.5;
    x = departEndX + (BUS_END_X - departEndX) * u;
    speed = Math.abs(BUS_END_X - departEndX) / 7.5;
    alightProgress = 1;
    boardProgress = 1;
  }

  const z = busLaneZAtX(x);
  const zAhead = busLaneZAtX(x - 0.6);
  const yaw = Math.atan2(-0.6, zAhead - z);
  const distTraveled = Math.abs(BUS_START_X - x);
  const wheelAngle = distTraveled / 0.42;

  return {
    phase,
    x,
    z,
    yaw,
    speed,
    doorOpen,
    wheelAngle,
    boardProgress,
    alightProgress,
  };
}

/**
 * Pure deterministic lane-cruising pose evaluator for driving town cars & patrolling police cruisers.
 */
export function evaluateTrafficVehiclePose(
  route: TrafficLaneRoute,
  elapsedSec: number,
): TrafficVehiclePose {
  const span = Math.max(1, route.maxCoord - route.minCoord);
  const rawDist = ((elapsedSec + route.phaseOffsetSec) * route.speed) % span;
  const dist = rawDist < 0 ? rawDist + span : rawDist;
  const coord = route.direction === 1 ? route.minCoord + dist : route.maxCoord - dist;

  const x = route.axis === 'x' ? coord : route.fixedCoord;
  const z = route.axis === 'z' ? coord : route.fixedCoord;
  const yaw =
    route.axis === 'x'
      ? route.direction === 1
        ? Math.PI / 2
        : -Math.PI / 2
      : route.direction === 1
        ? 0
        : Math.PI;

  const wheelAngle = (elapsedSec * route.speed) / 0.36;
  const bounceY = Math.abs(Math.sin(elapsedSec * 12.5 + route.phaseOffsetSec)) * 0.022;

  return {x, z, yaw, wheelAngle, bounceY};
}

/**
 * Pure closed-loop sidewalk strolling evaluator for animated storybook animal pedestrians.
 */
export function evaluatePedestrianLoopPose(
  waypoints: ReadonlyArray<readonly [number, number]>,
  speed: number,
  phaseOffsetSec: number,
  elapsedSec: number,
): PedestrianPose {
  if (waypoints.length < 2) {
    const p = waypoints[0] ?? [0, 0];
    return {x: p[0], z: p[1], yaw: 0, legSwing: 0, bobY: 0};
  }

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < waypoints.length; i++) {
    const a = waypoints[i];
    const b = waypoints[(i + 1) % waypoints.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segLens.push(len);
    totalLen += len;
  }

  if (totalLen <= 1e-4) {
    return {x: waypoints[0][0], z: waypoints[0][1], yaw: 0, legSwing: 0, bobY: 0};
  }

  const rawD = ((elapsedSec + phaseOffsetSec) * speed) % totalLen;
  let d = rawD < 0 ? rawD + totalLen : rawD;

  let segIdx = 0;
  while (segIdx < segLens.length - 1 && d > segLens[segIdx]) {
    d -= segLens[segIdx];
    segIdx++;
  }

  const a = waypoints[segIdx];
  const b = waypoints[(segIdx + 1) % waypoints.length];
  const segLen = Math.max(1e-4, segLens[segIdx]);
  const t = d / segLen;
  const x = a[0] + (b[0] - a[0]) * t;
  const z = a[1] + (b[1] - a[1]) * t;
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);

  const walkCycle = (elapsedSec + phaseOffsetSec) * (speed * 3.15);
  const legSwing = Math.sin(walkCycle) * 0.52;
  const bobY = Math.abs(Math.sin(walkCycle)) * 0.065;

  return {x, z, yaw, legSwing, bobY};
}

export interface LivingLifeMaterials {
  creamMat: THREE.Material;
  woodMat: THREE.Material;
  darkWoodMat: THREE.Material;
  stoneMasonryMat: THREE.Material;
  chromeMat: THREE.Material;
  carGlassMat: THREE.Material;
  lampGlowMat: THREE.Material;
  brassMat: THREE.Material;
  skyBlueMat: THREE.Material;
  navyDomeMat: THREE.Material;
  fireRedMat: THREE.Material;
  coralMat: THREE.Material;
  sunnyYellowMat: THREE.Material;
  mintMat: THREE.Material;
  pinkMat: THREE.Material;
  lilacMat: THREE.Material;
  terracottaMat: THREE.Material;
  leafLightMat: THREE.Material;
  coralStripeMat: THREE.Material;
  mintStripeMat: THREE.Material;
  redStripeMat: THREE.Material;
  blueWallMat: THREE.Material;
  creamWallMat: THREE.Material;
  yellowWallMat: THREE.Material;
  pinkWallMat: THREE.Material;
  sageWallMat: THREE.Material;
  createSignMat: (text: string, bgHex: string, textHex: string, borderHex: string) => THREE.Material;
  makeCelMat: (colorHex: number, shadowTintHex?: number) => THREE.Material;
}

interface AnimatedCitizenRig {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  head: THREE.Object3D;
  tail: THREE.Object3D | null;
}

interface TrafficActor {
  group: THREE.Group;
  route: TrafficLaneRoute;
  wheels: THREE.Object3D[];
  isPolice?: boolean;
}

export interface TownLivingLifeHandle {
  group: THREE.Group;
  marketGroup: THREE.Group;
  trafficGroup: THREE.Group;
  citizensGroup: THREE.Group;
  busGroup: THREE.Group;
  getBusWorldPose: () => BusCycleState;
  updateAnimation: (dt: number, elapsedSec: number) => void;
}

/**
 * Builds the living, breathing Bluey Town layer:
 * 1) Moving traffic cars + 2 flashing Police Patrol Cruisers ("POLISI")
 * 2) Animated City Bus ("BIS KOTA HALO") stopping at HALTE KOTA with boarding/alighting passengers
 * 3) 4 Bustling Kedai / Ruko Jualan market shophouses with striped awnings, food props & café tables
 * 4) 28 cute animated storybook animal villagers (shopkeepers, market crowds, strollers, bus riders)
 */
export function createTownLivingLifeSystem(
  ctx: Full3DRoomContext,
  arch: TownArchBuilder,
  mats: LivingLifeMaterials,
  ink: number,
): TownLivingLifeHandle {
  const {addBox, addRoundedBox, addCyl, addSphere, addCone, addTorus, trackGeo, trackMat} = ctx;

  const root = new THREE.Group();
  root.name = 'town3d_living_life';

  const marketGroup = new THREE.Group();
  marketGroup.name = 'town3d_market_rukos';
  root.add(marketGroup);

  const trafficGroup = new THREE.Group();
  trafficGroup.name = 'town3d_moving_traffic';
  root.add(trafficGroup);

  const citizensGroup = new THREE.Group();
  citizensGroup.name = 'town3d_animal_citizens';
  root.add(citizensGroup);

  // ---- Shared Animal Citizen Materials (all toneMapped: false Bluey cel harmony!) ----
  const furCreamMat = mats.makeCelMat(0xfff1dc, 0xcab09c);
  const furCaramelMat = mats.makeCelMat(0xdea068, 0xa86f4c);
  const furFoxMat = mats.makeCelMat(0xea8b56, 0xb25f42);
  const furBrownMat = mats.makeCelMat(0x9e6c4b, 0x6c4636);
  const furGreyMat = mats.makeCelMat(0xc8ceda, 0x8e96aa);
  const furDuckMat = mats.makeCelMat(0xffe178, 0xcfa44a);
  const noseDarkMat = mats.makeCelMat(0x3a2e38, 0x221a24);
  const eyeWhiteMat = mats.makeCelMat(0xffffff, 0xd8dce8);
  const beakOrangeMat = mats.makeCelMat(0xf4923e, 0xc26828);
  const policeBlueMat = mats.makeCelMat(0x2e5fa8, 0x1c3a6e);
  const busBodyBlueMat = mats.makeCelMat(0x52a6e6, 0x3574b0);
  const sirenRedGlowMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xff3b3b, toneMapped: false}),
  );
  const sirenBlueGlowMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0x389bff, toneMapped: false}),
  );
  const sirenOffMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0x62708a, toneMapped: false}),
  );

  // Shared citizen geometries (built once, reused across all 28 villagers!)
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.075, 0.34, 10));
  const armGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.064, 0.34, 10));
  const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.25, 0.46, 14));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.26, 16, 14));
  const snoutGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
  const noseGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 8));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.044, 8, 8));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.024, 8, 8));
  const earConeGeo = trackGeo(new THREE.ConeGeometry(0.085, 0.22, 10));
  const bunnyEarGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.066, 0.36, 10));
  const roundEarGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 10));
  const tailGeo = trackGeo(new THREE.SphereGeometry(0.095, 10, 10));

  const buildAnimalCitizen = (
    parent: THREE.Object3D,
    species: AnimalSpecies,
    outfitMat: THREE.Material,
    scale = 1.0,
    propKind: 'none' | 'bag' | 'icecream' | 'coffee' | 'apron' = 'none',
  ): AnimatedCitizenRig => {
    const g = new THREE.Group();
    g.scale.setScalar(scale);
    parent.add(g);

    arch.addCastShadow(g, 0.08, 0.08, 0.44, 0.38, 0.045, 0.62);

    const furMat =
      species === 'puppy'
        ? furCaramelMat
        : species === 'bunny'
          ? furCreamMat
          : species === 'kitty'
            ? furGreyMat
            : species === 'bear'
              ? furBrownMat
              : species === 'fox'
                ? furFoxMat
                : furDuckMat;

    // Legs (pivoted at hip y = 0.36)
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.1, 0.36, 0);
    const lMesh = new THREE.Mesh(legGeo, furMat);
    lMesh.position.y = -0.17;
    leftLeg.add(lMesh);
    g.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.1, 0.36, 0);
    const rMesh = new THREE.Mesh(legGeo, furMat);
    rMesh.position.y = -0.17;
    rightLeg.add(rMesh);
    g.add(rightLeg);

    // Colorful pastel torso shirt/dress
    const torso = new THREE.Mesh(torsoGeo, outfitMat);
    torso.position.set(0, 0.58, 0);
    g.add(torso);

    if (propKind === 'apron') {
      addRoundedBox(g, 0.32, 0.34, 0.08, 0.03, mats.creamMat, 0, 0.54, 0.21, null);
    }

    // Arms (pivoted at shoulder y = 0.74)
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.26, 0.74, 0);
    const laMesh = new THREE.Mesh(armGeo, furMat);
    laMesh.position.y = -0.14;
    laMesh.rotation.z = 0.14;
    leftArm.add(laMesh);
    g.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.26, 0.74, 0);
    const raMesh = new THREE.Mesh(armGeo, furMat);
    raMesh.position.y = -0.14;
    raMesh.rotation.z = -0.14;
    rightArm.add(raMesh);
    g.add(rightArm);

    // Optional handheld storybook prop (shopping bag, ice-cream cone, or coffee cup)
    if (propKind === 'bag') {
      addRoundedBox(rightArm, 0.18, 0.2, 0.11, 0.03, mats.sunnyYellowMat, 0.04, -0.32, 0.06, ink);
    } else if (propKind === 'icecream') {
      const cone = addCone(rightArm, 0.06, 0.16, 8, mats.woodMat, 0.02, -0.22, 0.12, null);
      cone.rotation.x = Math.PI;
      addSphere(rightArm, 0.075, mats.pinkMat, 0.02, -0.12, 0.12, null);
    } else if (propKind === 'coffee') {
      addCyl(rightArm, 0.055, 0.044, 0.14, 8, mats.creamMat, 0.02, -0.22, 0.12, null);
    }

    // Expressive Head Group (pivoted at neck y = 0.96)
    const head = new THREE.Group();
    head.position.set(0, 0.96, 0);
    g.add(head);

    const skull = new THREE.Mesh(headGeo, furMat);
    skull.scale.set(1.04, 0.96, 1.0);
    head.add(skull);

    // Snout / Beak
    if (species === 'duck') {
      const beak = new THREE.Mesh(snoutGeo, beakOrangeMat);
      beak.position.set(0, -0.04, 0.25);
      beak.scale.set(1.25, 0.55, 1.35);
      head.add(beak);
    } else {
      const snout = new THREE.Mesh(snoutGeo, furCreamMat);
      snout.position.set(0, -0.05, 0.22);
      snout.scale.set(1.1, 0.78, 0.9);
      head.add(snout);
      const nose = new THREE.Mesh(noseGeo, noseDarkMat);
      nose.position.set(0, -0.02, 0.31);
      head.add(nose);
    }

    // Friendly Bluey-style wide oval eyes
    for (const ex of [-0.095, 0.095]) {
      const eyeW = new THREE.Mesh(eyeGeo, eyeWhiteMat);
      eyeW.position.set(ex, 0.04, 0.22);
      eyeW.scale.set(0.95, 1.22, 0.6);
      head.add(eyeW);
      const pup = new THREE.Mesh(pupilGeo, noseDarkMat);
      pup.position.set(ex, 0.04, 0.245);
      head.add(pup);
    }

    // Species-specific silhouette ears (instantly recognizable!)
    if (species === 'bunny') {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(bunnyEarGeo, furMat);
        ear.position.set(sx * 0.11, 0.34, -0.02);
        ear.rotation.z = -sx * 0.14;
        head.add(ear);
      }
    } else if (species === 'puppy' || species === 'fox' || species === 'kitty') {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(earConeGeo, species === 'fox' ? furFoxMat : furMat);
        ear.position.set(sx * 0.15, 0.26, -0.02);
        ear.rotation.z = -sx * 0.24;
        head.add(ear);
      }
    } else if (species === 'bear') {
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(roundEarGeo, furMat);
        ear.position.set(sx * 0.18, 0.22, -0.02);
        head.add(ear);
      }
    } else if (species === 'duck') {
      const tuft = new THREE.Mesh(earConeGeo, furDuckMat);
      tuft.position.set(0, 0.26, 0.02);
      tuft.scale.set(0.6, 0.75, 0.6);
      head.add(tuft);
    }

    // Wagging tail
    let tail: THREE.Object3D | null = null;
    if (species !== 'duck') {
      const tailMesh = new THREE.Mesh(tailGeo, species === 'fox' ? furCreamMat : furMat);
      tailMesh.position.set(0, 0.44, -0.24);
      if (species === 'fox' || species === 'kitty') {
        tailMesh.scale.set(0.75, 0.85, 1.85);
      }
      g.add(tailMesh);
      tail = tailMesh;
    }

    return {group: g, leftLeg, rightLeg, leftArm, rightArm, head, tail};
  };

  // ---- 1. FOUR BUSTLING KEDAI / RUKO JUALAN MARKET SHOPHOUSES ----
  interface KedaiSpec {
    name: string;
    signTitle: string;
    x: number;
    z: number;
    rotY: number;
    wallMat: THREE.Material;
    awningMat: THREE.Material;
    accentHex: string;
    borderHex: string;
    bgHex: string;
    theme: 'kopi' | 'buah' | 'eskrim' | 'bakso';
    keeperSpecies: AnimalSpecies;
    keeperShirt: THREE.Material;
  }

  const kedaiSpecs: KedaiSpec[] = [
    {
      name: 'kedai_kopi_roti',
      signTitle: 'KEDAI KOPI & ROTI',
      x: 13.2,
      z: 14.4,
      rotY: Math.PI, // Facing North toward Main Highway & Town Square!
      wallMat: mats.creamWallMat,
      awningMat: mats.coralStripeMat,
      bgHex: '#fff6ea',
      accentHex: '#7d3f1e',
      borderHex: '#d97f4c',
      theme: 'kopi',
      keeperSpecies: 'bear',
      keeperShirt: mats.coralMat,
    },
    {
      name: 'kedai_buah_jus',
      signTitle: 'KEDAI BUAH & JUS',
      x: 18.6,
      z: 14.4,
      rotY: Math.PI,
      wallMat: mats.yellowWallMat,
      awningMat: mats.mintStripeMat,
      bgHex: '#f4fce9',
      accentHex: '#2f6a34',
      borderHex: '#6eb856',
      theme: 'buah',
      keeperSpecies: 'bunny',
      keeperShirt: mats.mintMat,
    },
    {
      name: 'kedai_eskrim_jajan',
      signTitle: 'KEDAI ES KRIM',
      x: -15.8,
      z: 14.4,
      rotY: Math.PI,
      wallMat: mats.pinkWallMat,
      awningMat: mats.redStripeMat,
      bgHex: '#fff0f6',
      accentHex: '#943058',
      borderHex: '#e26a99',
      theme: 'eskrim',
      keeperSpecies: 'kitty',
      keeperShirt: mats.skyBlueMat,
    },
    {
      name: 'warung_mie_bakso',
      signTitle: 'WARUNG MIE & BAKSO',
      x: 15.4,
      z: -9.6,
      rotY: 0, // Facing South toward Pasar & Town Square!
      wallMat: mats.sageWallMat,
      awningMat: mats.coralStripeMat,
      bgHex: '#fff8e6',
      accentHex: '#8a3520',
      borderHex: '#de6a3b',
      theme: 'bakso',
      keeperSpecies: 'fox',
      keeperShirt: mats.sunnyYellowMat,
    },
  ];

  const animatedIdleShoppers: Array<{
    rig: AnimatedCitizenRig;
    baseY: number;
    phase: number;
    mode: 'keeper' | 'browse' | 'chat';
  }> = [];

  for (const kd of kedaiSpecs) {
    const kg = new THREE.Group();
    kg.name = `town3d_ruko_${kd.name}`;
    kg.position.set(kd.x, 0, kd.z);
    kg.rotation.y = kd.rotY;
    marketGroup.add(kg);

    arch.addCastShadow(kg, 0.55, 0.45, 2.85, 2.15, 0.032, 0.68);
    // Softly rounded Bing-style stone plinth & curved pastel ruko shell (zero boxy corner pilasters!)
    arch.addStonePlinth(kg, 4.4, 0.34, 2.9, 0, 0, mats.stoneMasonryMat);
    arch.addStorybookBuildingBody(kg, 4.35, 3.15, 2.8, kd.wallMat, 0, 2.04, -0.05, {
      cornerRadius: 0.44,
      wallBow: 0.014,
      topTaper: 0.025,
    });
    // Warm recessed open stall interior back wall
    addRoundedBox(kg, 3.45, 1.48, 0.09, 0.04, mats.darkWoodMat, 0, 1.78, 1.35, null);
    // Softly rounded wooden serving counter projecting cleanly at front
    addRoundedBox(kg, 3.85, 0.96, 0.72, 0.14, mats.woodMat, 0, 0.94, 1.48, ink);
    arch.addRoundedSidewalkApron(kg, 4.04, 0.88, 0.14, mats.creamMat, 0, 1.46, 1.5, 0.2);

    // Softly rounded cantilevered striped market awning + rounded parapet roof crown
    const awning = arch.addRoundedSidewalkApron(kg, 4.55, 1.52, 0.2, kd.awningMat, 0, 2.74, 1.82, 0.28);
    awning.rotation.x = 0.32;
    arch.addRoundedSidewalkApron(kg, 4.65, 3.15, 0.24, mats.creamMat, 0, 3.72, -0.05, 0.48);
    arch.addRoundedSidewalkApron(kg, 4.45, 2.95, 0.36, kd.awningMat, 0, 3.96, -0.05, 0.46);

    // Crisp Indonesian Market Signboard mounted high above the awning
    const signMat = mats.createSignMat(kd.signTitle, kd.bgHex, kd.accentHex, kd.borderHex);
    addRoundedBox(kg, 3.65, 0.74, 0.16, 0.08, mats.creamMat, 0, 3.44, 1.44, ink);
    addBox(kg, 3.42, 0.56, 0.06, signMat, 0, 3.44, 1.53, null);

    // Theme-specific 3D merchandise, roof mascot & outdoor café/market props!
    if (kd.theme === 'kopi') {
      // Giant steaming ceramic coffee cup mascot on roof + croissants & jars on counter + cozy bistro table!
      addCyl(kg, 0.44, 0.34, 0.62, 14, mats.creamMat, 0, 4.45, 0.3, ink);
      addTorus(kg, 0.22, 0.06, 8, 14, mats.creamMat, 0.44, 4.46, 0.3, ink);
      addCyl(kg, 0.36, 0.36, 0.06, 12, mats.darkWoodMat, 0, 4.74, 0.3, null);
      // Pastry display dome + coffee jars on counter
      addSphere(kg, 0.24, mats.carGlassMat, -0.95, 1.66, 1.52, null);
      addSphere(kg, 0.12, mats.sunnyYellowMat, -0.95, 1.58, 1.52, null);
      addCyl(kg, 0.11, 0.11, 0.28, 10, mats.coralMat, 0.95, 1.66, 1.52, ink);
      // Outdoor pastel bistro umbrella table tucked neatly beside the stall courtyard
      addCyl(kg, 0.06, 0.07, 0.82, 8, mats.darkWoodMat, -2.7, 0.45, 1.15, null);
      addCyl(kg, 0.58, 0.58, 0.08, 14, mats.creamMat, -2.7, 0.88, 1.15, ink);
      addCyl(kg, 0.04, 0.04, 1.45, 8, mats.woodMat, -2.7, 1.58, 1.15, null);
      addCone(kg, 1.02, 0.44, 10, mats.coralStripeMat, -2.7, 2.38, 1.15, ink);
    } else if (kd.theme === 'buah') {
      // Wooden fruit crates packed with apples, oranges, melons & smoothies!
      const fruitMats = [mats.fireRedMat, mats.sunnyYellowMat, mats.leafLightMat, mats.coralMat];
      for (let c = 0; c < 3; c++) {
        const cx = (c - 1) * 1.15;
        addRoundedBox(kg, 0.92, 0.44, 0.58, 0.04, mats.woodMat, cx, 0.36, 2.15, ink);
        for (let f = 0; f < 5; f++) {
          const fx = cx + ((f % 3) - 1) * 0.24;
          const fz = 2.02 + Math.floor(f / 3) * 0.22;
          addSphere(kg, 0.13, fruitMats[(c + f) % fruitMats.length], fx, 0.64, fz, null);
        }
      }
      // Roof pineapple/orange mascot
      addSphere(kg, 0.42, mats.sunnyYellowMat, 0, 4.46, 0.3, ink, [1, 1.15, 1]);
      addCone(kg, 0.28, 0.42, 6, mats.leafLightMat, 0, 5.02, 0.3, ink);
    } else if (kd.theme === 'eskrim') {
      // Giant pastel strawberry-vanilla ice-cream cone mascot on roof + colorful gelato scoops!
      const cone = addCone(kg, 0.34, 0.85, 12, mats.woodMat, 0, 4.45, 0.3, ink);
      cone.rotation.x = Math.PI;
      addSphere(kg, 0.36, mats.pinkMat, 0, 4.92, 0.3, ink);
      addSphere(kg, 0.26, mats.mintMat, 0.12, 5.26, 0.3, ink);
      // Colorful counter scoop tubs
      for (let s = 0; s < 4; s++) {
        const sm = [mats.pinkMat, mats.mintMat, mats.sunnyYellowMat, mats.lilacMat][s];
        addSphere(kg, 0.15, sm, -1.05 + s * 0.7, 1.62, 1.52, null);
      }
      // Cute pastel umbrella table tucked neatly beside the ice-cream stall
      addCyl(kg, 0.06, 0.07, 0.82, 8, mats.darkWoodMat, -2.7, 0.45, 1.15, null);
      addCyl(kg, 0.58, 0.58, 0.08, 14, mats.creamMat, -2.7, 0.88, 1.15, ink);
      addCyl(kg, 0.04, 0.04, 1.45, 8, mats.woodMat, -2.7, 1.58, 1.15, null);
      addCone(kg, 1.02, 0.44, 10, mats.mintStripeMat, -2.7, 2.38, 1.15, ink);
    } else {
      // Warung Mie & Bakso: glowing red paper lanterns hanging under the awning + steaming noodle bowl mascot!
      for (const lx of [-1.45, -0.5, 0.5, 1.45]) {
        addSphere(kg, 0.2, mats.fireRedMat, lx, 2.48, 2.18, ink, [0.95, 1.25, 0.95]);
        addSphere(kg, 0.1, mats.lampGlowMat, lx, 2.48, 2.18, null);
      }
      // Giant ceramic ramen bowl mascot on roof
      addCyl(kg, 0.54, 0.32, 0.44, 16, mats.coralMat, 0, 4.38, 0.3, ink);
      addSphere(kg, 0.36, mats.sunnyYellowMat, 0, 4.62, 0.3, null, [1.1, 0.35, 1.1]);
      // Wooden warung bar stools along the front counter
      for (const sx of [-1.2, 0, 1.2]) {
        addCyl(kg, 0.06, 0.08, 0.52, 8, mats.darkWoodMat, sx, 0.28, 2.25, null);
        addCyl(kg, 0.24, 0.24, 0.08, 10, mats.woodMat, sx, 0.56, 2.25, ink);
      }
    }

    // Friendly waving Animal Shopkeeper standing behind the counter!
    const keeper = buildAnimalCitizen(kg, kd.keeperSpecies, kd.keeperShirt, 0.96, 'apron');
    keeper.group.position.set(0, 0.52, 1.08);
    animatedIdleShoppers.push({
      rig: keeper,
      baseY: 0.52,
      phase: kd.x * 0.31 + kd.z * 0.17,
      mode: 'keeper',
    });
  }

  // ---- 2. TWELVE LIVELY MARKET & CAFÉ ANIMAL VISITORS BROWSING THE 4 KEDAI RUKO ----
  const marketVisitors: Array<{
    x: number;
    z: number;
    yaw: number;
    species: AnimalSpecies;
    shirt: THREE.Material;
    scale: number;
    prop: 'none' | 'bag' | 'icecream' | 'coffee';
    mode: 'browse' | 'chat';
  }> = [
    // Crowd at KEDAI KOPI & ROTI (13.2, 14.4, facing North -> front is z ≈ 11.6..12.3)
    {x: 12.2, z: 12.2, yaw: 0.12, species: 'puppy', shirt: mats.skyBlueMat, scale: 0.98, prop: 'coffee', mode: 'browse'},
    {x: 13.5, z: 12.05, yaw: -0.18, species: 'bunny', shirt: mats.pinkMat, scale: 0.92, prop: 'bag', mode: 'browse'},
    {x: 14.8, z: 11.95, yaw: -1.15, species: 'duck', shirt: mats.mintMat, scale: 0.84, prop: 'none', mode: 'chat'},

    // Crowd at KEDAI BUAH & JUS (18.6, 14.4, crates at z ≈ 12.25 -> visitors stand cleanly at z ≈ 11.55..11.75)
    {x: 17.5, z: 11.72, yaw: 0.2, species: 'fox', shirt: mats.sunnyYellowMat, scale: 0.96, prop: 'bag', mode: 'browse'},
    {x: 18.8, z: 11.62, yaw: -0.15, species: 'bear', shirt: mats.lilacMat, scale: 1.04, prop: 'none', mode: 'browse'},
    {x: 20.1, z: 11.78, yaw: -0.7, species: 'kitty', shirt: mats.coralMat, scale: 0.9, prop: 'bag', mode: 'chat'},

    // Crowd at KEDAI ES KRIM (-15.8, 14.4, front is z ≈ 11.4..12.4)
    {x: -16.8, z: 12.05, yaw: 0.15, species: 'bunny', shirt: mats.sunnyYellowMat, scale: 0.88, prop: 'icecream', mode: 'browse'},
    {x: -15.4, z: 11.85, yaw: -0.25, species: 'puppy', shirt: mats.mintMat, scale: 0.96, prop: 'icecream', mode: 'browse'},
    {x: -14.2, z: 11.55, yaw: -1.2, species: 'duck', shirt: mats.skyBlueMat, scale: 0.82, prop: 'icecream', mode: 'chat'},

    // Crowd at WARUNG MIE & BAKSO (15.4, -9.6, facing South -> front is z ≈ -6.5..-7.4)
    {x: 14.2, z: -7.1, yaw: Math.PI + 0.12, species: 'bear', shirt: mats.skyBlueMat, scale: 1.02, prop: 'none', mode: 'browse'},
    {x: 15.5, z: -6.95, yaw: Math.PI - 0.15, species: 'kitty', shirt: mats.pinkMat, scale: 0.92, prop: 'bag', mode: 'browse'},
    {x: 16.7, z: -6.65, yaw: Math.PI - 0.9, species: 'puppy', shirt: mats.coralMat, scale: 0.95, prop: 'none', mode: 'chat'},
  ];

  marketVisitors.forEach((v, idx) => {
    const rig = buildAnimalCitizen(citizensGroup, v.species, v.shirt, v.scale, v.prop);
    rig.group.position.set(v.x, 0.04, v.z);
    rig.group.rotation.y = v.yaw;
    animatedIdleShoppers.push({
      rig,
      baseY: 0.04,
      phase: idx * 1.13 + 0.4,
      mode: v.mode,
    });
  });

  // ---- 3. EIGHT STROLLING ANIMAL PEDESTRIANS WALKING AROUND TOWN SQUARE & SIDEWALKS ----
  const strollerSpecs: Array<{
    species: AnimalSpecies;
    shirt: THREE.Material;
    scale: number;
    prop: 'none' | 'bag' | 'icecream';
    speed: number;
    phase: number;
    waypoints: Array<[number, number]>;
  }> = [
    // 3 villagers cheerfully strolling cleanly inside the cobblestone Town Square promenade (r <= 6.2 around (0, -3.5))!
    {
      species: 'puppy',
      shirt: mats.coralMat,
      scale: 0.96,
      prop: 'bag',
      speed: 2.05,
      phase: 0.5,
      waypoints: [
        [-4.8, -1.6],
        [-4.6, -6.2],
        [-3.4, -8.4],
        [3.6, -8.4],
        [4.8, -6.0],
        [4.8, -1.2],
        [0.8, 1.4],
      ],
    },
    {
      species: 'bunny',
      shirt: mats.lilacMat,
      scale: 0.9,
      prop: 'icecream',
      speed: 2.2,
      phase: 9.2,
      waypoints: [
        [4.6, -1.4],
        [4.4, -6.4],
        [3.2, -8.2],
        [-3.4, -8.2],
        [-4.6, -6.0],
        [-4.6, -1.4],
        [-0.6, 1.4],
      ],
    },
    {
      species: 'duck',
      shirt: mats.skyBlueMat,
      scale: 0.85,
      prop: 'none',
      speed: 1.85,
      phase: 4.1,
      waypoints: [
        [-3.4, 1.2],
        [3.4, 1.2],
        [4.2, -2.8],
        [-4.0, -2.8],
      ],
    },
    // 2 villagers strolling along South Main Street sidewalk in front of Kedai Kopi, Buah & Gym!
    {
      species: 'fox',
      shirt: mats.mintMat,
      scale: 0.96,
      prop: 'bag',
      speed: 2.15,
      phase: 1.8,
      waypoints: [
        [3.4, 11.4],
        [20.8, 11.4],
        [20.8, 12.1],
        [3.4, 12.1],
      ],
    },
    {
      species: 'kitty',
      shirt: mats.pinkMat,
      scale: 0.92,
      prop: 'icecream',
      speed: 2.0,
      phase: 6.4,
      waypoints: [
        [-19.2, 11.4],
        [-6.2, 11.4],
        [-6.2, 12.1],
        [-19.2, 12.1],
      ],
    },
    // 2 villagers strolling along Northern Residential Sidewalk (cleanly north of Northern Ave z = -17.3!)
    {
      species: 'bear',
      shirt: mats.sunnyYellowMat,
      scale: 1.02,
      prop: 'bag',
      speed: 1.9,
      phase: 2.5,
      waypoints: [
        [-27.0, -18.5],
        [5.8, -18.5],
        [5.8, -17.9],
        [-27.0, -17.9],
      ],
    },
    {
      species: 'puppy',
      shirt: mats.skyBlueMat,
      scale: 0.94,
      prop: 'none',
      speed: 2.1,
      phase: 8.1,
      waypoints: [
        [14.2, -18.5],
        [26.5, -18.5],
        [26.5, -17.9],
        [14.2, -17.9],
      ],
    },
    // 1 villager strolling near Pasar & Bioskop front promenade
    {
      species: 'bunny',
      shirt: mats.coralMat,
      scale: 0.92,
      prop: 'bag',
      speed: 1.95,
      phase: 3.3,
      waypoints: [
        [11.2, 3.3],
        [21.2, 3.3],
        [21.2, 2.4],
        [11.2, 2.4],
      ],
    },
  ];

  const strollers = strollerSpecs.map((spec) => ({
    spec,
    rig: buildAnimalCitizen(citizensGroup, spec.species, spec.shirt, spec.scale, spec.prop),
  }));

  // ---- 4. ROADSIDE HALTE BUS BAY + ANIMATED CITY BUS ("BIS KOTA HALO") + BOARDING/ALIGHTING PASSENGERS ----
  // Curbside bus bay stop pole & waiting bench at (-10.5, 3.15) right alongside Main Highway (z = 5.65)
  const halteBay = new THREE.Group();
  halteBay.name = 'town3d_bus_stop_bay';
  halteBay.position.set(BUS_STOP_X, 0, 3.15);
  marketGroup.add(halteBay);
  // Yellow bus-bay road strip on the edge of Main Highway
  addBox(halteBay, 7.6, 0.02, 0.24, mats.sunnyYellowMat, 0, 0.056, 1.05, null);
  // Iconic blue lollipop bus-stop sign pole
  addCyl(halteBay, 0.06, 0.08, 2.55, 8, mats.darkWoodMat, 2.35, 1.28, 0.2, ink);
  const stopDisc = addCyl(halteBay, 0.42, 0.42, 0.09, 16, busBodyBlueMat, 2.35, 2.52, 0.2, ink);
  stopDisc.rotation.x = Math.PI / 2;
  addSphere(halteBay, 0.14, mats.sunnyYellowMat, 2.35, 2.52, 0.26, null);
  // Waiting wooden bench facing the arriving bus
  addRoundedBox(halteBay, 2.2, 0.1, 0.48, 0.03, mats.woodMat, -0.8, 0.48, -0.15, ink);
  addRoundedBox(halteBay, 2.2, 0.34, 0.08, 0.03, mats.woodMat, -0.8, 0.78, -0.36, ink);

  // Build composite 16-part Bluey City Bus ("BIS KOTA HALO")
  const busGroup = new THREE.Group();
  busGroup.name = 'town3d_city_bus';
  trafficGroup.add(busGroup);

  const busBody = new THREE.Group();
  busGroup.add(busBody);

  arch.addCastShadow(busGroup, 0.35, 0.25, 2.1, 3.6, 0.035, 0.72);
  // Bubbly curved Bing-style pastel City Bus lower hull + domed cream cabin + sunny belt stripe
  const busLowerGeo = trackGeo(
    createCurvedVehicleBodyGeometry(2.44, 1.24, 6.52, {
      roundness: 2.1,
      topTaper: 0.06,
      bottomTuck: 0.16,
    }),
  );
  const busUpperGeo = trackGeo(
    createCurvedVehicleBodyGeometry(2.38, 1.26, 6.34, {
      roundness: 2.02,
      topTaper: 0.18,
      bottomTuck: 0.04,
    }),
  );
  const busAcPodGeo1 = trackGeo(createCurvedVehicleBodyGeometry(1.42, 0.26, 1.62, {roundness: 2.0, topTaper: 0.24, bottomTuck: 0.04, segs: [10, 6, 12]}));
  const busAcPodGeo2 = trackGeo(createCurvedVehicleBodyGeometry(1.24, 0.22, 1.15, {roundness: 2.0, topTaper: 0.24, bottomTuck: 0.04, segs: [10, 6, 10]}));
  const busLowerMesh = new THREE.Mesh(busLowerGeo, busBodyBlueMat);
  busLowerMesh.position.set(0, 1.02, 0);
  busLowerMesh.castShadow = true;
  busBody.add(busLowerMesh);

  const busUpperMesh = new THREE.Mesh(busUpperGeo, mats.creamMat);
  busUpperMesh.position.set(0, 1.98, 0);
  busUpperMesh.castShadow = true;
  busBody.add(busUpperMesh);

  addRoundedBox(busBody, 2.34, 0.16, 5.86, 0.08, mats.sunnyYellowMat, 0, 1.48, 0, null);
  // Softly domed rear AC pod + cheerful Open-Top Sightseeing Deck ("Dek Wisata") on front roof so Popo rides visibly in the sunshine!
  const acPod1 = new THREE.Mesh(busAcPodGeo1, mats.creamMat);
  acPod1.position.set(0, 2.66, -1.55);
  busBody.add(acPod1);
  // Open-air sightseeing floor deck, yellow bench, and sleek low pastel safety rails
  addRoundedBox(busBody, 1.94, 0.1, 2.35, 0.04, mats.skyBlueMat, 0, 2.58, 0.95, null);
  addRoundedBox(busBody, 1.38, 0.18, 0.68, 0.06, mats.sunnyYellowMat, 0, 2.7, 0.88, ink);
  addRoundedBox(busBody, 1.38, 0.36, 0.14, 0.06, mats.coralMat, 0, 2.9, 0.56, ink);
  for (const rx of [-0.94, 0.94]) {
    addRoundedBox(busBody, 0.08, 0.26, 2.28, 0.04, mats.creamMat, rx, 2.76, 0.95, ink);
  }
  addRoundedBox(busBody, 1.96, 0.26, 0.08, 0.04, mats.creamMat, 0, 2.76, 2.08, ink);
  // Panoramic rounded front windshield + destination sign ("BIS KOTA") + side windows
  addRoundedBox(busBody, 1.88, 0.84, 0.12, 0.06, mats.carGlassMat, 0, 1.96, 3.08, null);
  const busHeaderMat = mats.createSignMat('BIS KOTA', '#243c5e', '#ffe478', '#52a6e6');
  addBox(busBody, 1.46, 0.3, 0.06, busHeaderMat, 0, 2.42, 3.1, null);
  // Rear window
  addRoundedBox(busBody, 1.78, 0.7, 0.12, 0.06, mats.carGlassMat, 0, 1.98, -3.08, null);
  // Side passenger windows along both flanks
  for (const sx of [-1.15, 1.15]) {
    for (const wz of [-2.02, -0.68, 0.68]) {
      addRoundedBox(busBody, 0.1, 0.72, 1.12, 0.05, mats.carGlassMat, sx, 1.98, wz, null);
    }
    // Cute rounded teardrop side mirrors
    addSphere(busBody, 0.16, mats.darkWoodMat, sx * 1.16, 1.72, 2.86, ink, [0.75, 1.15, 0.65]);
  }
  // Animated sliding side passenger door on the curb side (-X in local bus space when facing -X = North curb!)
  const busDoorRecess = addBox(busBody, 0.08, 1.62, 1.1, mats.darkWoodMat, -1.12, 1.32, 2.02, null);
  busDoorRecess.name = 'bus_door_opening';
  const busSlidingDoor = new THREE.Group();
  busSlidingDoor.position.set(-1.2, 1.32, 2.02);
  addRoundedBox(busSlidingDoor, 0.1, 1.58, 1.04, 0.05, mats.sunnyYellowMat, 0, 0, 0, ink);
  addRoundedBox(busSlidingDoor, 0.12, 0.72, 0.8, 0.04, mats.carGlassMat, -0.01, 0.28, 0, null);
  busBody.add(busSlidingDoor);

  // Pill-rounded chrome bumpers, glowing round headlights & ruby taillights
  const busFrontBumper = addCyl(busBody, 0.11, 0.11, 2.1, 12, mats.chromeMat, 0, 0.48, 3.18, ink);
  busFrontBumper.rotation.z = Math.PI / 2;
  const busRearBumper = addCyl(busBody, 0.11, 0.11, 2.1, 12, mats.chromeMat, 0, 0.48, -3.18, ink);
  busRearBumper.rotation.z = Math.PI / 2;
  for (const hx of [-0.76, 0.76]) {
    addSphere(busBody, 0.16, mats.lampGlowMat, hx, 0.84, 3.16, ink);
    addSphere(busBody, 0.14, mats.fireRedMat, hx, 0.84, -3.16, null);
  }

  // 4 spinning bus wheels with chrome rims
  const busWheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [[-1.18, 1.98], [1.18, 1.98], [-1.18, -1.98], [1.18, -1.98]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.44, wz);
    const tire = addCyl(wg, 0.44, 0.44, 0.28, 16, mats.darkWoodMat, 0, 0, 0, ink);
    tire.rotation.z = Math.PI / 2;
    const hub = addCyl(wg, 0.24, 0.24, 0.3, 10, mats.chromeMat, 0, 0, 0, null);
    hub.rotation.z = Math.PI / 2;
    addBox(wg, 0.32, 0.06, 0.36, mats.darkWoodMat, 0, 0, 0, null);
    busGroup.add(wg);
    busWheels.push(wg);
  }

  // 4 Animated Bus Passengers (2 Boarding from Halte -> Bus, 2 Alighting from Bus -> Sidewalk!)
  const boarder1 = buildAnimalCitizen(citizensGroup, 'puppy', mats.sunnyYellowMat, 0.94, 'bag');
  const boarder2 = buildAnimalCitizen(citizensGroup, 'kitty', mats.pinkMat, 0.9, 'none');
  const alighter1 = buildAnimalCitizen(citizensGroup, 'fox', mats.mintMat, 0.95, 'bag');
  const alighter2 = buildAnimalCitizen(citizensGroup, 'bunny', mats.skyBlueMat, 0.88, 'none');

  // ---- 5. MOVING TRAFFIC CARS + 2 FLASHING POLICE PATROL CRUISERS ("POLISI") ----
  const policeRedBeacons: THREE.Mesh[] = [];
  const policeBlueBeacons: THREE.Mesh[] = [];

  const policeHullGeo = trackGeo(
    createCurvedVehicleBodyGeometry(1.94, 0.72, 3.6, {
      roundness: 2.02,
      topTaper: 0.12,
      bottomTuck: 0.18,
    }),
  );
  const policeCabinGeo = trackGeo(
    createCurvedVehicleBodyGeometry(1.62, 0.72, 1.98, {
      roundness: 1.92,
      topTaper: 0.24,
      bottomTuck: 0.04,
    }),
  );
  const sirenDomeGeo = trackGeo(new THREE.SphereGeometry(0.15, 16, 12));

  const buildMovingPoliceCruiser = (): {group: THREE.Group; wheels: THREE.Object3D[]} => {
    const cg = new THREE.Group();
    cg.name = 'town3d_police_cruiser';
    trafficGroup.add(cg);

    arch.addCastShadow(cg, 0.35, 0.25, 1.65, 2.25, 0.032, 0.72);
    // Bubbly curved white & navy-blue storybook police patrol hull
    const hull = new THREE.Mesh(policeHullGeo, mats.creamMat);
    hull.position.set(0, 0.62, 0);
    hull.castShadow = true;
    cg.add(hull);
    addRoundedBox(cg, 1.84, 0.16, 3.04, 0.08, policeBlueMat, 0, 0.62, 0, null);
    const cabin = new THREE.Mesh(policeCabinGeo, policeBlueMat);
    cabin.position.set(0, 1.15, -0.08);
    cabin.castShadow = true;
    cg.add(cabin);
    // Hood star emblem + sloped rounded windshields & side windows
    addSphere(cg, 0.14, mats.brassMat, 0, 0.96, 1.15, null, [1, 0.25, 1]);
    const fg = addRoundedBox(cg, 1.28, 0.42, 0.12, 0.06, mats.carGlassMat, 0, 1.14, 0.8, null);
    fg.rotation.x = -0.36;
    const rg = addRoundedBox(cg, 1.24, 0.38, 0.12, 0.06, mats.carGlassMat, 0, 1.14, -0.96, null);
    rg.rotation.x = 0.32;
    for (const sx of [-0.76, 0.76]) {
      addRoundedBox(cg, 0.08, 0.36, 1.22, 0.06, mats.carGlassMat, sx, 1.14, -0.08, null);
    }
    // Roof Police Siren Lightbar with soft rounded dome beacons (zero boxy siren blocks!)
    addRoundedBox(cg, 1.04, 0.12, 0.28, 0.06, mats.chromeMat, 0, 1.52, -0.08, ink);
    const redL = new THREE.Mesh(sirenDomeGeo, sirenRedGlowMat);
    redL.position.set(-0.28, 1.62, -0.08);
    redL.scale.set(1.28, 0.82, 0.95);
    cg.add(redL);
    policeRedBeacons.push(redL);

    const blueR = new THREE.Mesh(sirenDomeGeo, sirenBlueGlowMat);
    blueR.position.set(0.28, 1.62, -0.08);
    blueR.scale.set(1.28, 0.82, 0.95);
    cg.add(blueR);
    policeBlueBeacons.push(blueR);

    // Pill-rounded chrome bumpers + glowing headlights & ruby taillights
    const pFrontB = addCyl(cg, 0.085, 0.085, 1.6, 12, mats.chromeMat, 0, 0.38, 1.72, ink);
    pFrontB.rotation.z = Math.PI / 2;
    const pRearB = addCyl(cg, 0.085, 0.085, 1.6, 12, mats.chromeMat, 0, 0.38, -1.72, ink);
    pRearB.rotation.z = Math.PI / 2;
    for (const hx of [-0.58, 0.58]) {
      addSphere(cg, 0.14, mats.lampGlowMat, hx, 0.66, 1.7, ink);
      addSphere(cg, 0.11, mats.fireRedMat, hx, 0.65, -1.7, null);
    }

    // 4 spinning wheels
    const wheels: THREE.Object3D[] = [];
    for (const [wx, wz] of [[-0.92, 1.06], [0.92, 1.06], [-0.92, -1.06], [0.92, -1.06]]) {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.36, wz);
      const wheel = addCyl(wg, 0.36, 0.36, 0.24, 14, mats.darkWoodMat, 0, 0, 0, ink);
      wheel.rotation.z = Math.PI / 2;
      const hub = addCyl(wg, 0.19, 0.19, 0.26, 10, mats.chromeMat, 0, 0, 0, null);
      hub.rotation.z = Math.PI / 2;
      addBox(wg, 0.28, 0.05, 0.3, mats.darkWoodMat, 0, 0, 0, null);
      cg.add(wg);
      wheels.push(wg);
    }
    return {group: cg, wheels};
  };

  const buildMovingTownCar = (bodyMat: THREE.Material): {group: THREE.Group; wheels: THREE.Object3D[]} => {
    const cg = arch.addDetailedCar(
      trafficGroup,
      0,
      0,
      0,
      bodyMat,
      mats.creamMat,
      mats.darkWoodMat,
      mats.chromeMat,
      mats.carGlassMat,
      mats.lampGlowMat,
      mats.fireRedMat,
    );
    return {group: cg, wheels: []};
  };

  const trafficActors: TrafficActor[] = [];
  const carColorMap: Record<'coral' | 'yellow' | 'mint' | 'blue', THREE.Material> = {
    coral: mats.coralMat,
    yellow: mats.sunnyYellowMat,
    mint: mats.mintMat,
    blue: mats.skyBlueMat,
  };

  for (const route of TOWN3D_TRAFFIC_ROUTES) {
    if (route.kind === 'police') {
      const cop = buildMovingPoliceCruiser();
      trafficActors.push({
        group: cop.group,
        wheels: cop.wheels,
        isPolice: true,
        route,
      });
    } else {
      const car = buildMovingTownCar(carColorMap[route.kind]);
      trafficActors.push({
        group: car.group,
        wheels: car.wheels,
        route,
      });
    }
  }

  // ---- ZERO-ALLOCATION FRAME UPDATE ----
  const applyCitizenWalkPose = (rig: AnimatedCitizenRig, swing: number, bobY: number, baseY = 0.04) => {
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.85;
    rig.rightArm.rotation.x = swing * 0.85;
    rig.head.rotation.z = Math.sin(swing * 1.4) * 0.05;
    rig.group.position.y = baseY + bobY;
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(swing * 2.2) * 0.35;
    }
  };

  let latestBusPose: BusCycleState = evaluateBusCycleState(0);

  const updateAnimation = (_dt: number, elapsedSec: number) => {
    // 1. Update City Bus ("BIS KOTA HALO") + Sliding Door + Boarding/Alighting Passengers
    const bus = evaluateBusCycleState(elapsedSec);
    latestBusPose = bus;
    busGroup.position.set(bus.x, 0.05, bus.z);
    busGroup.rotation.y = bus.yaw;
    busBody.position.y = bus.speed > 0.2 ? Math.abs(Math.sin(elapsedSec * 11)) * 0.024 : 0;
    busSlidingDoor.position.z = 2.02 - bus.doorOpen * 0.92;
    busSlidingDoor.position.x = -1.22 - bus.doorOpen * 0.05;
    for (const w of busWheels) {
      w.rotation.x = bus.wheelAngle;
    }

    // Door world coordinates when stopped at BUS_STOP_X (-10.5, z = 5.65, yaw = -PI/2):
    // Local (+1.22, 0, +2.02) rotated -PI/2 around Y -> world (BUS_STOP_X - 2.02, 0, BUS_LANE_Z - 1.22) = (-12.52, 4.43)!
    const doorWorldX = BUS_STOP_X - 2.02;
    const doorWorldZ = BUS_LANE_Z - 1.15;

    // 2 Boarding Passengers: wait cheerfully at Halte curb (z ≈ 3.45), then walk into open bus door!
    const boarders = [
      {rig: boarder1, waitX: doorWorldX + 0.55, waitZ: 3.42, delay: 0.0},
      {rig: boarder2, waitX: doorWorldX + 1.45, waitZ: 3.35, delay: 0.22},
    ];
    for (const b of boarders) {
      if (bus.phase === 'boarding') {
        const p = Math.max(0, Math.min(1, (bus.boardProgress - b.delay) / (1 - b.delay)));
        if (p >= 0.96) {
          b.rig.group.visible = false;
        } else {
          b.rig.group.visible = true;
          const bx = b.waitX + (doorWorldX - b.waitX) * p;
          const bz = b.waitZ + (doorWorldZ + 0.35 - b.waitZ) * p;
          b.rig.group.position.set(bx, 0.04, bz);
          b.rig.group.rotation.y = Math.atan2(doorWorldX - b.waitX, doorWorldZ + 0.35 - b.waitZ);
          const walking = p > 0.02;
          const swing = walking ? Math.sin(elapsedSec * 9.5 + b.delay * 5) * 0.5 : 0;
          applyCitizenWalkPose(b.rig, swing, walking ? Math.abs(swing) * 0.09 : 0);
        }
      } else if (bus.phase === 'cruising' || bus.phase === 'arriving') {
        // Standing & shifting happily at Halte awaiting the approaching bus
        b.rig.group.visible = true;
        b.rig.group.position.set(b.waitX, 0.04, b.waitZ);
        b.rig.group.rotation.y = 0.15;
        applyCitizenWalkPose(b.rig, 0, 0);
        b.rig.head.rotation.y = Math.sin(elapsedSec * 1.6 + b.delay * 6) * 0.25;
      } else {
        // Already boarded inside departing bus!
        b.rig.group.visible = false;
      }
    }

    // 2 Alighting Passengers: step OUT of open bus door onto sidewalk & walk cheerfully toward Town Square!
    const alighters = [
      {rig: alighter1, destX: doorWorldX - 3.6, destZ: 2.95, delay: 0.0},
      {rig: alighter2, destX: doorWorldX - 2.3, destZ: 2.55, delay: 0.24},
    ];
    for (const a of alighters) {
      if (bus.phase === 'boarding' && bus.alightProgress > a.delay) {
        const p = Math.max(0, Math.min(1, (bus.alightProgress - a.delay) / (1 - a.delay)));
        a.rig.group.visible = true;
        const ax = doorWorldX + (a.destX - doorWorldX) * p;
        const az = doorWorldZ + 0.25 + (a.destZ - (doorWorldZ + 0.25)) * p;
        a.rig.group.position.set(ax, 0.04, az);
        a.rig.group.rotation.y = Math.atan2(a.destX - doorWorldX, a.destZ - (doorWorldZ + 0.25));
        const walking = p < 0.96;
        const swing = walking ? Math.sin(elapsedSec * 9.2 + a.delay * 4) * 0.48 : 0;
        applyCitizenWalkPose(a.rig, swing, walking ? Math.abs(swing) * 0.09 : 0);
      } else if (bus.phase === 'departing') {
        // Strolling happily on sidewalk after getting off
        a.rig.group.visible = true;
        a.rig.group.position.set(a.destX, 0.04, a.destZ);
        a.rig.group.rotation.y = Math.PI * 0.35;
        applyCitizenWalkPose(a.rig, 0, 0);
        a.rig.head.rotation.y = Math.sin(elapsedSec * 2.1 + a.delay * 5) * 0.2;
      } else {
        a.rig.group.visible = false;
      }
    }

    // 2. Update Moving Traffic Cars & Flashing Police Patrol Cruisers
    const sirenFlashOn = Math.floor(elapsedSec * 6.5) % 2 === 0;
    for (const redM of policeRedBeacons) {
      redM.material = sirenFlashOn ? sirenRedGlowMat : sirenOffMat;
    }
    for (const blueM of policeBlueBeacons) {
      blueM.material = sirenFlashOn ? sirenOffMat : sirenBlueGlowMat;
    }

    for (const actor of trafficActors) {
      const pose = evaluateTrafficVehiclePose(actor.route, elapsedSec);
      actor.group.position.set(pose.x, 0.05 + pose.bounceY, pose.z);
      actor.group.rotation.y = pose.yaw;
      for (const w of actor.wheels) {
        w.rotation.x = pose.wheelAngle;
      }
    }

    // 3. Update Strolling Town Square & Sidewalk Pedestrians
    for (const s of strollers) {
      const pose = evaluatePedestrianLoopPose(s.spec.waypoints, s.spec.speed, s.spec.phase, elapsedSec);
      s.rig.group.position.set(pose.x, 0.04 + pose.bobY, pose.z);
      s.rig.group.rotation.y = pose.yaw;
      applyCitizenWalkPose(s.rig, pose.legSwing, pose.bobY, 0.04);
    }

    // 4. Update Shopkeepers & Bustling Market Visitors (waving, nodding, chatting, happy bounce!)
    for (const item of animatedIdleShoppers) {
      const ph = elapsedSec * 2.6 + item.phase;
      item.rig.head.rotation.y = Math.sin(ph * 0.72) * 0.24;
      item.rig.head.rotation.x = Math.sin(ph * 1.15) * 0.08;
      if (item.mode === 'keeper') {
        // Warmly waving right arm to welcome passersby!
        item.rig.rightArm.rotation.z = -2.45 + Math.sin(elapsedSec * 5.2 + item.phase) * 0.32;
        item.rig.group.position.y = item.baseY + Math.abs(Math.sin(ph * 0.8)) * 0.035;
      } else if (item.mode === 'chat') {
        item.rig.leftArm.rotation.x = -0.35 + Math.sin(ph * 1.4) * 0.22;
        item.rig.rightArm.rotation.x = -0.25 - Math.sin(ph * 1.2) * 0.18;
        item.rig.group.position.y = item.baseY + Math.abs(Math.sin(ph * 1.1)) * 0.04;
      } else {
        // Browsing counter happily
        item.rig.group.position.y = item.baseY + Math.abs(Math.sin(ph * 0.9)) * 0.03;
      }
      if (item.rig.tail) {
        item.rig.tail.rotation.y = Math.sin(elapsedSec * 5.8 + item.phase) * 0.36;
      }
    }
  };

  // Run initial frame at t = 0 so every vehicle, bus, and villager starts on its exact live pose!
  updateAnimation(0, 0);

  return {
    group: root,
    marketGroup,
    trafficGroup,
    citizensGroup,
    busGroup,
    getBusWorldPose: () => latestBusPose,
    updateAnimation,
  };
}
