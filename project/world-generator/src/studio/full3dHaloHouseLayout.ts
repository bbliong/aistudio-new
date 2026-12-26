import type {RoomPlateId} from './catalog';
import type {Full3DFootprintRect} from './full3dStorybookCore';

/**
 * Connected 2-Story Full 3D Rumah Halo — Pure Architectural Layout, Connectivity,
 * Walkable Staircase Elevation, Wall/Furniture Collision, and Cutaway Camera Presets.
 *
 * Zero DOM/Three.js dependency so every spatial invariant can be verified in Node unit tests.
 */

export const HALO_HOUSE_ROOM_IDS = [
  'living_stairs',
  'kitchen_sunny',
  'living_sofa',
  'bathroom_pastel',
  'playroom_toys',
  'bedroom_cozy',
  'naoki_bedroom',
] as const;

export type HaloHouseRoomId = (typeof HALO_HOUSE_ROOM_IDS)[number];

export type HaloHouseZoneId = HaloHouseRoomId | 'back_hallway' | 'upstairs_landing';

export type HaloHouseCutawayView = 'interior' | 'floor1' | 'floor2' | 'exterior';

export const HALO_HOUSE_FLOOR1_Y = 0;
export const HALO_HOUSE_FLOOR1_WALL_H = 4.35;
export const HALO_HOUSE_SLAB_THICKNESS = 0.25;
export const HALO_HOUSE_FLOOR2_Y = HALO_HOUSE_FLOOR1_WALL_H + HALO_HOUSE_SLAB_THICKNESS; // 4.60m
export const HALO_HOUSE_FLOOR2_WALL_H = 4.2;
export const HALO_HOUSE_ROOF_BASE_Y = HALO_HOUSE_FLOOR2_Y + HALO_HOUSE_FLOOR2_WALL_H; // 8.80m

export interface HaloHouseZoneDef {
  id: HaloHouseZoneId;
  /** Mapped RoomPlateId for HUD highlighting and studio state sync */
  roomPlateId: HaloHouseRoomId;
  label: string;
  shortLabel: string;
  floor: 1 | 2;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  ceilingY: number;
  spawnX: number;
  spawnZ: number;
  /** Default facing yaw (radians: 0 faces +Z, Math.PI faces -Z North) */
  defaultYaw: number;
}

export interface HaloHouseDoorwayDef {
  id: string;
  fromZone: HaloHouseZoneId;
  toZone: HaloHouseZoneId;
  floor: 1 | 2;
  /** Wall orientation: 'x' means wall sits at constant X (East-West passage), 'z' means constant Z (North-South passage) */
  wallAxis: 'x' | 'z';
  wallCoord: number;
  /** Opening span along the perpendicular axis */
  spanMin: number;
  spanMax: number;
  height: number;
  arched: boolean;
}

export interface HaloHouseStaircaseDef {
  minX: number;
  maxX: number;
  /** Z where step 1 begins at floor 1 (south foot of stairs) */
  startZ: number;
  /** Z where final step reaches floor 2 top (north top of stairs) */
  endZ: number;
  stepCount: number;
  bottomY: number;
  topY: number;
  /** Floor 2 side exit strip connecting stair top into upstairs_landing (west side of top step) */
  topLandingExitMinX: number;
  topLandingExitMaxX: number;
  topLandingExitMinZ: number;
  topLandingExitMaxZ: number;
}

export interface HaloHouseWallSegment {
  id: string;
  floor: 1 | 2;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface HaloHouseWalkState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  speed: number;
  walkCycle: number;
  isMoving: boolean;
  floor: 1 | 2;
  onStairs: boolean;
  zoneId: HaloHouseZoneId;
  roomPlateId: HaloHouseRoomId;
}

export interface HaloHouseWalkInput {
  moveX: number;
  moveZ: number;
  sprint?: boolean;
}

export interface HaloHouseCameraPreset {
  target: [number, number, number];
  position: [number, number, number];
  fovDeg: number;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
}

export function isHaloHouseRoom(roomId: RoomPlateId): roomId is HaloHouseRoomId {
  return (HALO_HOUSE_ROOM_IDS as readonly string[]).includes(roomId);
}

/**
 * All 9 physically connected zones of the 2-story Rumah Halo:
 * - Lantai 1 (U-shaped multi-wing ground floor):
 *     Kitchen (W) <-> Living & Stairs (Center) <-> Family Lounge (E)
 *                            ↕
 *                     Back Sunroom Hallway (N-Center)
 *                     ↙                    ↘
 *          Bathroom (N-W)            Playroom & Lego (N-E) <-> Family Lounge (E)
 * - Lantai 2 (connected directly via the real walkable staircase in Living & Stairs):
 *     Cozy Bedroom (W) <-> Upstairs Mezzanine Gallery (Center) <-> Naoki Bedroom (E)
 */
export const HALO_HOUSE_ZONES: readonly HaloHouseZoneDef[] = [
  {
    id: 'living_stairs',
    roomPlateId: 'living_stairs',
    label: 'Ruang Tamu & Tangga',
    shortLabel: 'Ruang Tamu',
    floor: 1,
    minX: -5.0,
    maxX: 5.0,
    minZ: -5.0,
    maxZ: 5.0,
    floorY: HALO_HOUSE_FLOOR1_Y,
    ceilingY: HALO_HOUSE_FLOOR1_WALL_H,
    spawnX: 0,
    spawnZ: 0.45,
    defaultYaw: 0,
  },
  {
    id: 'kitchen_sunny',
    roomPlateId: 'kitchen_sunny',
    label: 'Dapur Cerah',
    shortLabel: 'Dapur',
    floor: 1,
    minX: -14.6,
    maxX: -5.0,
    minZ: -5.0,
    maxZ: 5.0,
    floorY: HALO_HOUSE_FLOOR1_Y,
    ceilingY: HALO_HOUSE_FLOOR1_WALL_H,
    spawnX: -8.35,
    spawnZ: 0.45,
    defaultYaw: 0,
  },
  {
    id: 'living_sofa',
    roomPlateId: 'living_sofa',
    label: 'Ruang Santai Keluarga',
    shortLabel: 'Ruang Santai',
    floor: 1,
    minX: 5.0,
    maxX: 14.6,
    minZ: -5.0,
    maxZ: 5.0,
    floorY: HALO_HOUSE_FLOOR1_Y,
    ceilingY: HALO_HOUSE_FLOOR1_WALL_H,
    spawnX: 9.8,
    spawnZ: 0.35,
    defaultYaw: 0,
  },
  {
    id: 'back_hallway',
    roomPlateId: 'living_stairs',
    label: 'Koridor Taman Belakang',
    shortLabel: 'Koridor',
    floor: 1,
    minX: -5.0,
    maxX: 5.0,
    minZ: -9.2,
    maxZ: -5.0,
    floorY: HALO_HOUSE_FLOOR1_Y,
    ceilingY: HALO_HOUSE_FLOOR1_WALL_H,
    spawnX: 0.2,
    spawnZ: -7.1,
    defaultYaw: 0,
  },
  {
    id: 'bathroom_pastel',
    roomPlateId: 'bathroom_pastel',
    label: 'Kamar Mandi Pastel',
    shortLabel: 'Kamar Mandi',
    floor: 1,
    minX: -14.2,
    maxX: -5.0,
    minZ: -13.8,
    maxZ: -5.0,
    floorY: HALO_HOUSE_FLOOR1_Y,
    ceilingY: HALO_HOUSE_FLOOR1_WALL_H,
    spawnX: -9.4,
    spawnZ: -8.9,
    defaultYaw: 0,
  },
  {
    id: 'playroom_toys',
    roomPlateId: 'playroom_toys',
    label: 'Ruang Mainan & Lego',
    shortLabel: 'Ruang Mainan',
    floor: 1,
    minX: 5.0,
    maxX: 14.6,
    minZ: -13.8,
    maxZ: -5.0,
    floorY: HALO_HOUSE_FLOOR1_Y,
    ceilingY: HALO_HOUSE_FLOOR1_WALL_H,
    spawnX: 9.8,
    spawnZ: -8.8,
    defaultYaw: 0,
  },
  {
    id: 'upstairs_landing',
    roomPlateId: 'bedroom_cozy',
    label: 'Lorong Lantai 2',
    shortLabel: 'Lorong Lt. 2',
    floor: 2,
    minX: -5.0,
    maxX: 5.0,
    minZ: -5.0,
    maxZ: 4.6,
    floorY: HALO_HOUSE_FLOOR2_Y,
    ceilingY: HALO_HOUSE_ROOF_BASE_Y,
    spawnX: -0.6,
    spawnZ: 0.4,
    defaultYaw: 0,
  },
  {
    id: 'bedroom_cozy',
    roomPlateId: 'bedroom_cozy',
    label: 'Kamar Tidur',
    shortLabel: 'Kamar Tidur',
    floor: 2,
    minX: -14.6,
    maxX: -5.0,
    minZ: -5.0,
    maxZ: 4.6,
    floorY: HALO_HOUSE_FLOOR2_Y,
    ceilingY: HALO_HOUSE_ROOF_BASE_Y,
    spawnX: -9.6,
    spawnZ: 0.35,
    defaultYaw: 0,
  },
  {
    id: 'naoki_bedroom',
    roomPlateId: 'naoki_bedroom',
    label: 'Kamar Naoki',
    shortLabel: 'Kamar Naoki',
    floor: 2,
    minX: 5.0,
    maxX: 14.6,
    minZ: -5.0,
    maxZ: 4.6,
    floorY: HALO_HOUSE_FLOOR2_Y,
    ceilingY: HALO_HOUSE_ROOF_BASE_Y,
    spawnX: 9.8,
    spawnZ: 0.35,
    defaultYaw: 0,
  },
] as const;

export const HALO_HOUSE_DOORWAYS: readonly HaloHouseDoorwayDef[] = [
  // Lantai 1 interior connections
  {
    id: 'door_living_kitchen',
    fromZone: 'living_stairs',
    toZone: 'kitchen_sunny',
    floor: 1,
    wallAxis: 'x',
    wallCoord: -5.0,
    spanMin: 0.1,
    spanMax: 2.5,
    height: 2.85,
    arched: true,
  },
  {
    id: 'door_living_sofa',
    fromZone: 'living_stairs',
    toZone: 'living_sofa',
    floor: 1,
    wallAxis: 'x',
    wallCoord: 5.0,
    spanMin: 0.4,
    spanMax: 2.8,
    height: 2.85,
    arched: true,
  },
  {
    id: 'door_living_backhall',
    fromZone: 'living_stairs',
    toZone: 'back_hallway',
    floor: 1,
    wallAxis: 'z',
    wallCoord: -5.0,
    spanMin: 0.15,
    spanMax: 2.15,
    height: 2.8,
    arched: true,
  },
  {
    id: 'door_backhall_bathroom',
    fromZone: 'back_hallway',
    toZone: 'bathroom_pastel',
    floor: 1,
    wallAxis: 'x',
    wallCoord: -5.0,
    spanMin: -8.1,
    spanMax: -6.1,
    height: 2.7,
    arched: false,
  },
  {
    id: 'door_backhall_playroom',
    fromZone: 'back_hallway',
    toZone: 'playroom_toys',
    floor: 1,
    wallAxis: 'x',
    wallCoord: 5.0,
    spanMin: -8.3,
    spanMax: -5.9,
    height: 2.85,
    arched: true,
  },
  {
    id: 'door_sofa_playroom',
    fromZone: 'living_sofa',
    toZone: 'playroom_toys',
    floor: 1,
    wallAxis: 'z',
    wallCoord: -5.0,
    spanMin: 8.5,
    spanMax: 11.1,
    height: 2.85,
    arched: true,
  },
  // Lantai 2 interior connections
  {
    id: 'door_landing_bedroom',
    fromZone: 'upstairs_landing',
    toZone: 'bedroom_cozy',
    floor: 2,
    wallAxis: 'x',
    wallCoord: -5.0,
    spanMin: -1.1,
    spanMax: 1.3,
    height: 2.8,
    arched: true,
  },
  {
    id: 'door_landing_naoki',
    fromZone: 'upstairs_landing',
    toZone: 'naoki_bedroom',
    floor: 2,
    wallAxis: 'x',
    wallCoord: 5.0,
    spanMin: -1.1,
    spanMax: 1.3,
    height: 2.8,
    arched: true,
  },
] as const;

export const HALO_HOUSE_STAIRCASE: HaloHouseStaircaseDef = {
  minX: 2.95,
  maxX: 4.82,
  startZ: -0.35,
  endZ: -4.45,
  stepCount: 16,
  bottomY: HALO_HOUSE_FLOOR1_Y,
  topY: HALO_HOUSE_FLOOR2_Y,
  topLandingExitMinX: 1.85,
  topLandingExitMaxX: 3.15,
  topLandingExitMinZ: -4.85,
  topLandingExitMaxZ: -3.55,
};

/**
 * Stairwell floor cutout on Lantai 2 (open air above the stairs so Lantai 1 & Lantai 2 visually connect).
 */
export const HALO_HOUSE_STAIRWELL_CUTOUT = {
  minX: 2.75,
  maxX: 4.92,
  minZ: -4.82,
  maxZ: -0.25,
} as const;

export function getHaloHouseZoneById(zoneId: HaloHouseZoneId): HaloHouseZoneDef {
  return HALO_HOUSE_ZONES.find((z) => z.id === zoneId) ?? HALO_HOUSE_ZONES[0];
}

export function getHaloHouseZoneForRoom(roomId: RoomPlateId): HaloHouseZoneDef {
  return HALO_HOUSE_ZONES.find((z) => z.id === roomId) ?? HALO_HOUSE_ZONES[0];
}

/**
 * Furniture collision rectangles per floor inside the connected Rumah Halo.
 * Every room spawn point and every doorway threshold stays strictly clear!
 */
export const HALO_HOUSE_FURNITURE_COLLIDERS_F1: readonly Full3DFootprintRect[] = [
  // Ruang Tamu (`living_stairs`)
  {id: 'f1_living_sofa', minX: -1.85, maxX: 1.15, minZ: -2.48, maxZ: -1.38},
  {id: 'f1_living_coffee', minX: -2.95, maxX: -1.65, minZ: -1.0, maxZ: -0.05},
  {id: 'f1_living_tv_credenza', minX: 0.45, maxX: 3.65, minZ: 4.05, maxZ: 4.9},
  {id: 'f1_living_window_bench', minX: -3.85, maxX: -0.95, minZ: 4.08, maxZ: 4.9},
  {id: 'f1_living_pouf', minX: 1.75, maxX: 2.45, minZ: 0.25, maxZ: 0.95},
  // Dapur (`kitchen_sunny`)
  {id: 'f1_kitchen_fridge', minX: -14.4, maxX: -13.1, minZ: -4.82, maxZ: -3.45},
  {id: 'f1_kitchen_counter_north', minX: -12.85, maxX: -6.35, minZ: -4.85, maxZ: -3.65},
  {id: 'f1_kitchen_counter_west', minX: -14.45, maxX: -13.35, minZ: -3.25, maxZ: 1.85},
  {id: 'f1_kitchen_dining', minX: -12.45, maxX: -9.75, minZ: 1.95, maxZ: 3.95},
  {id: 'f1_kitchen_pantry', minX: -14.25, maxX: -12.15, minZ: 3.95, maxZ: 4.85},
  // Ruang Santai (`living_sofa`)
  {id: 'f1_lounge_couch', minX: 7.75, maxX: 11.85, minZ: 3.05, maxZ: 4.55},
  {id: 'f1_lounge_armchair', minX: 12.15, maxX: 14.15, minZ: -3.85, maxZ: -2.15},
  {id: 'f1_lounge_bookcase', minX: 13.45, maxX: 14.48, minZ: -1.35, maxZ: 2.15},
  {id: 'f1_lounge_coffee', minX: 8.85, maxX: 10.75, minZ: 1.55, maxZ: 2.45},
  // Kamar Mandi (`bathroom_pastel`)
  {id: 'f1_bath_tub', minX: -12.35, maxX: -9.25, minZ: -13.55, maxZ: -11.75},
  {id: 'f1_bath_vanity', minX: -14.05, maxX: -12.75, minZ: -10.45, maxZ: -7.55},
  {id: 'f1_bath_toilet', minX: -7.55, maxX: -6.25, minZ: -13.55, maxZ: -12.15},
  {id: 'f1_bath_linen', minX: -12.95, maxX: -11.45, minZ: -6.15, maxZ: -5.15},
  // Ruang Mainan (`playroom_toys`)
  {id: 'f1_play_cubbies_north', minX: 6.45, maxX: 12.65, minZ: -13.65, maxZ: -12.55},
  {id: 'f1_play_teepee', minX: 12.15, maxX: 14.25, minZ: -11.45, maxZ: -9.35},
  {id: 'f1_play_lego_table', minX: 8.65, maxX: 11.15, minZ: -10.95, maxZ: -9.75},
  {id: 'f1_play_bookrack', minX: 13.45, maxX: 14.48, minZ: -8.35, maxZ: -5.85},
] as const;

export const HALO_HOUSE_FURNITURE_COLLIDERS_F2: readonly Full3DFootprintRect[] = [
  // Lorong Lantai 2 (`upstairs_landing`)
  {id: 'f2_landing_bench', minX: -2.4, maxX: 1.2, minZ: 3.45, maxZ: 4.45},
  {id: 'f2_landing_console', minX: -3.6, maxX: -1.4, minZ: -4.82, maxZ: -3.95},
  // Kamar Tidur (`bedroom_cozy`)
  {id: 'f2_bed_main', minX: -11.2, maxX: -8.5, minZ: -4.45, maxZ: -2.15},
  {id: 'f2_bed_nightstand', minX: -12.25, maxX: -11.35, minZ: -4.65, maxZ: -3.75},
  {id: 'f2_bed_wardrobe', minX: -14.35, maxX: -12.35, minZ: 3.45, maxZ: 4.48},
  {id: 'f2_bed_desk', minX: -8.55, maxX: -6.25, minZ: 3.35, maxZ: 4.48},
  // Kamar Naoki (`naoki_bedroom`)
  {id: 'f2_naoki_bed', minX: 11.75, maxX: 14.35, minZ: -4.35, maxZ: -1.85},
  {id: 'f2_naoki_kitchen', minX: 8.15, maxX: 10.65, minZ: -4.85, maxZ: -3.85},
  {id: 'f2_naoki_slide', minX: 6.25, maxX: 7.75, minZ: -4.15, maxZ: -2.45},
  {id: 'f2_naoki_ballpit', minX: 12.15, maxX: 14.15, minZ: 1.85, maxZ: 3.85},
  {id: 'f2_naoki_art_table', minX: 7.45, maxX: 9.65, minZ: 2.55, maxZ: 4.15},
] as const;

function buildWallCollidersForFloor(floor: 1 | 2): HaloHouseWallSegment[] {
  const t = 0.16;
  const segs: HaloHouseWallSegment[] = [];

  const pushXWall = (
    id: string,
    x: number,
    zMin: number,
    zMax: number,
    gaps: Array<[number, number]> = [],
  ) => {
    const sorted = [...gaps].sort((a, b) => a[0] - b[0]);
    let cur = zMin;
    let idx = 0;
    for (const [gMin, gMax] of sorted) {
      if (gMin > cur + 0.05) {
        segs.push({id: `${id}_${idx++}`, floor, minX: x - t, maxX: x + t, minZ: cur, maxZ: gMin});
      }
      cur = Math.max(cur, gMax);
    }
    if (zMax > cur + 0.05) {
      segs.push({id: `${id}_${idx++}`, floor, minX: x - t, maxX: x + t, minZ: cur, maxZ: zMax});
    }
  };

  const pushZWall = (
    id: string,
    z: number,
    xMin: number,
    xMax: number,
    gaps: Array<[number, number]> = [],
  ) => {
    const sorted = [...gaps].sort((a, b) => a[0] - b[0]);
    let cur = xMin;
    let idx = 0;
    for (const [gMin, gMax] of sorted) {
      if (gMin > cur + 0.05) {
        segs.push({id: `${id}_${idx++}`, floor, minX: cur, maxX: gMin, minZ: z - t, maxZ: z + t});
      }
      cur = Math.max(cur, gMax);
    }
    if (xMax > cur + 0.05) {
      segs.push({id: `${id}_${idx++}`, floor, minX: cur, maxX: xMax, minZ: z - t, maxZ: z + t});
    }
  };

  if (floor === 1) {
    // South exterior wall across entire ground floor (-14.6 .. +14.6)
    pushZWall('f1_south_ext', 5.0, -14.6, 14.6);
    // West exterior walls (Kitchen & Bathroom)
    pushXWall('f1_west_kitchen', -14.6, -5.0, 5.0);
    pushXWall('f1_west_bath', -14.2, -13.8, -5.0);
    // East exterior wall (Lounge & Playroom)
    pushXWall('f1_east_ext', 14.6, -13.8, 5.0);
    // North exterior walls (Bathroom, Back Hallway garden wall, Playroom)
    pushZWall('f1_north_bath', -13.8, -14.2, -5.0);
    pushZWall('f1_north_hall', -9.2, -5.0, 5.0);
    pushZWall('f1_north_play', -13.8, 5.0, 14.6);
    // Courtyard wing returns (between Bathroom/Playroom and Back Patio)
    pushXWall('f1_courtyard_west', -5.0, -13.8, -9.2);
    pushXWall('f1_courtyard_east', 5.0, -13.8, -9.2);

    // Interior partition walls with REAL doorway gaps!
    pushXWall('f1_part_kitchen_living', -5.0, -5.0, 5.0, [[0.1, 2.5]]);
    pushXWall('f1_part_living_sofa', 5.0, -5.0, 5.0, [[0.4, 2.8]]);
    pushZWall('f1_part_kitchen_bath', -5.0, -14.6, -5.0);
    pushZWall('f1_part_living_hall', -5.0, -5.0, 5.0, [[0.15, 2.15]]);
    pushZWall('f1_part_sofa_play', -5.0, 5.0, 14.6, [[8.5, 11.1]]);
    pushXWall('f1_part_bath_hall', -5.0, -9.2, -5.0, [[-8.1, -6.1]]);
    pushXWall('f1_part_hall_play', 5.0, -9.2, -5.0, [[-8.3, -5.9]]);

    // Staircase left railing guard on Floor 1 (keeps walking into side of stairs neat; front south entry stays open!)
    segs.push({
      id: 'f1_stair_side_guard',
      floor: 1,
      minX: HALO_HOUSE_STAIRCASE.minX - 0.2,
      maxX: HALO_HOUSE_STAIRCASE.minX + 0.05,
      minZ: HALO_HOUSE_STAIRCASE.endZ - 0.35,
      maxZ: HALO_HOUSE_STAIRCASE.startZ - 0.15,
    });
  } else {
    // Lantai 2 exterior perimeter (-14.6..+14.6, -5.0..+4.6)
    pushZWall('f2_north_ext', -5.0, -14.6, 14.6);
    pushZWall('f2_south_ext', 4.6, -14.6, 14.6);
    pushXWall('f2_west_ext', -14.6, -5.0, 4.6);
    pushXWall('f2_east_ext', 14.6, -5.0, 4.6);

    // Lantai 2 interior partitions with real open archways
    pushXWall('f2_part_bedroom_landing', -5.0, -5.0, 4.6, [[-1.1, 1.3]]);
    pushXWall('f2_part_landing_naoki', 5.0, -5.0, 4.6, [[-1.1, 1.3]]);

    // Stairwell protective railing on Floor 2 (blocks falling into the stairwell except at the top landing exit!)
    // South rail of stairwell
    segs.push({
      id: 'f2_stairwell_south_rail',
      floor: 2,
      minX: HALO_HOUSE_STAIRWELL_CUTOUT.minX - 0.1,
      maxX: HALO_HOUSE_STAIRWELL_CUTOUT.maxX + 0.1,
      minZ: HALO_HOUSE_STAIRWELL_CUTOUT.maxZ - 0.12,
      maxZ: HALO_HOUSE_STAIRWELL_CUTOUT.maxZ + 0.12,
    });
    // West rail of stairwell (south portion below the top landing exit)
    segs.push({
      id: 'f2_stairwell_west_rail',
      floor: 2,
      minX: HALO_HOUSE_STAIRWELL_CUTOUT.minX - 0.12,
      maxX: HALO_HOUSE_STAIRWELL_CUTOUT.minX + 0.12,
      minZ: HALO_HOUSE_STAIRCASE.topLandingExitMaxZ,
      maxZ: HALO_HOUSE_STAIRWELL_CUTOUT.maxZ,
    });
  }

  return segs;
}

export const HALO_HOUSE_WALL_COLLIDERS_F1: readonly HaloHouseWallSegment[] =
  buildWallCollidersForFloor(1);
export const HALO_HOUSE_WALL_COLLIDERS_F2: readonly HaloHouseWallSegment[] =
  buildWallCollidersForFloor(2);

/**
 * Checks whether `(x, z)` lies inside the walkable staircase flight footprint.
 */
export function isPointOnHaloHouseStairs(x: number, z: number): boolean {
  const s = HALO_HOUSE_STAIRCASE;
  return x >= s.minX - 0.15 && x <= s.maxX + 0.15 && z <= s.startZ + 0.25 && z >= s.endZ - 0.35;
}

/**
 * Computes smooth walkable floor elevation `y` (relative to Lantai 1 = 0) at `(x, z)`
 * taking the walkable staircase flight into account.
 */
export function getHaloHouseElevationAt(
  x: number,
  z: number,
  currentFloor: 1 | 2,
  onStairs: boolean,
): {y: number; floor: 1 | 2; onStairs: boolean} {
  const s = HALO_HOUSE_STAIRCASE;
  const inStairFootprint = x >= s.minX - 0.1 && x <= s.maxX + 0.1 && z <= s.startZ + 0.2 && z >= s.endZ - 0.35;

  // Entering stairs from Floor 1 foot (south) or continuing on stairs, or stepping down from Floor 2 top landing
  const atBottomEntry = currentFloor === 1 && inStairFootprint && z >= s.startZ - 0.9;
  const atTopEntry =
    currentFloor === 2 &&
    x >= s.topLandingExitMinX &&
    x <= s.maxX + 0.1 &&
    z >= s.topLandingExitMinZ &&
    z <= s.topLandingExitMaxZ;

  if (onStairs || atBottomEntry || atTopEntry) {
    if (!inStairFootprint) {
      // Stepped off the stairs: top exit -> Floor 2, bottom exit -> Floor 1
      if (z < (s.startZ + s.endZ) * 0.5) {
        return {y: HALO_HOUSE_FLOOR2_Y, floor: 2, onStairs: false};
      }
      return {y: HALO_HOUSE_FLOOR1_Y, floor: 1, onStairs: false};
    }
    const t = Math.max(0, Math.min(1, (s.startZ - z) / (s.startZ - s.endZ)));
    const y = s.bottomY + t * (s.topY - s.bottomY);
    const nextFloor: 1 | 2 = t >= 0.55 ? 2 : 1;
    return {y, floor: nextFloor, onStairs: true};
  }

  return {
    y: currentFloor === 2 ? HALO_HOUSE_FLOOR2_Y : HALO_HOUSE_FLOOR1_Y,
    floor: currentFloor,
    onStairs: false,
  };
}

/**
 * Determines which connected house zone (and RoomPlateId) contains `(x, z, y)`.
 */
export function getHaloHouseZoneAt(x: number, z: number, y: number): HaloHouseZoneDef {
  const floor: 1 | 2 = y >= HALO_HOUSE_FLOOR2_Y * 0.55 ? 2 : 1;
  for (const zone of HALO_HOUSE_ZONES) {
    if (zone.floor !== floor) continue;
    if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
      return zone;
    }
  }
  // Nearest zone on the same floor as graceful fallback
  let best = HALO_HOUSE_ZONES[0];
  let bestDistSq = Infinity;
  for (const zone of HALO_HOUSE_ZONES) {
    if (zone.floor !== floor) continue;
    const cx = Math.max(zone.minX, Math.min(x, zone.maxX));
    const cz = Math.max(zone.minZ, Math.min(z, zone.maxZ));
    const dSq = (x - cx) ** 2 + (z - cz) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = zone;
    }
  }
  return best;
}

function pushOutOfRect(
  x: number,
  z: number,
  rect: {minX: number; maxX: number; minZ: number; maxZ: number},
  radius: number,
): [number, number] {
  const cx = Math.max(rect.minX, Math.min(x, rect.maxX));
  const cz = Math.max(rect.minZ, Math.min(z, rect.maxZ));
  const dx = x - cx;
  const dz = z - cz;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return [x, z];

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return [x + (dx / dist) * push, z + (dz / dist) * push];
  }

  // Point inside rectangle: push out toward nearest edge
  const left = Math.abs(x - rect.minX);
  const right = Math.abs(rect.maxX - x);
  const top = Math.abs(z - rect.minZ);
  const bottom = Math.abs(rect.maxZ - z);
  const m = Math.min(left, right, top, bottom);
  if (m === left) return [rect.minX - radius, z];
  if (m === right) return [rect.maxX + radius, z];
  if (m === top) return [x, rect.minZ - radius];
  return [x, rect.maxZ + radius];
}

export function createInitialHaloHouseWalkState(roomId: RoomPlateId): HaloHouseWalkState {
  const zone = getHaloHouseZoneForRoom(roomId);
  return {
    x: zone.spawnX,
    y: zone.floorY,
    z: zone.spawnZ,
    yaw: zone.defaultYaw,
    vx: 0,
    vz: 0,
    speed: 0,
    walkCycle: 0,
    isMoving: false,
    floor: zone.floor,
    onStairs: false,
    zoneId: zone.id,
    roomPlateId: zone.roomPlateId,
  };
}

/**
 * Pure frame-rate independent walking + staircase + doorway collision resolver inside Connected Rumah Halo.
 */
export function resolveHaloHouseWalkStep(
  prev: HaloHouseWalkState,
  input: HaloHouseWalkInput,
  dt: number,
): HaloHouseWalkState {
  const clampedDt = Math.min(Math.max(dt, 0.001), 0.1);
  const mag = Math.hypot(input.moveX, input.moveZ);
  const maxSpeed = input.sprint ? 5.8 : 3.9;
  const targetVx = mag > 0.04 ? (input.moveX / Math.max(1, mag)) * maxSpeed : 0;
  const targetVz = mag > 0.04 ? (input.moveZ / Math.max(1, mag)) * maxSpeed : 0;

  const accel = mag > 0.04 ? 14 : 16;
  const blend = 1 - Math.exp(-accel * clampedDt);
  const vx = prev.vx + (targetVx - prev.vx) * blend;
  const vz = prev.vz + (targetVz - prev.vz) * blend;
  const speed = Math.hypot(vx, vz);

  let nextX = prev.x + vx * clampedDt;
  let nextZ = prev.z + vz * clampedDt;

  // Evaluate staircase transition before wall push-out so stair travel stays smooth
  const elev = getHaloHouseElevationAt(nextX, nextZ, prev.floor, prev.onStairs);
  const playerRadius = 0.36;

  if (elev.onStairs) {
    // Clamp gently inside the stair flight walls while climbing
    const s = HALO_HOUSE_STAIRCASE;
    const nearTop = nextZ <= s.topLandingExitMaxZ;
    const minStairX = nearTop ? s.topLandingExitMinX - 0.5 : s.minX + 0.18;
    nextX = Math.max(minStairX, Math.min(s.maxX - 0.18, nextX));
    nextZ = Math.max(s.endZ - 0.2, Math.min(s.startZ + 0.35, nextZ));
  } else {
    const wallColliders =
      elev.floor === 2 ? HALO_HOUSE_WALL_COLLIDERS_F2 : HALO_HOUSE_WALL_COLLIDERS_F1;
    const furnColliders =
      elev.floor === 2 ? HALO_HOUSE_FURNITURE_COLLIDERS_F2 : HALO_HOUSE_FURNITURE_COLLIDERS_F1;

    // Two solver passes prevent corner jitter around door jambs
    for (let pass = 0; pass < 2; pass++) {
      for (const wall of wallColliders) {
        [nextX, nextZ] = pushOutOfRect(nextX, nextZ, wall, playerRadius);
      }
      for (const furn of furnColliders) {
        [nextX, nextZ] = pushOutOfRect(nextX, nextZ, furn, playerRadius);
      }
    }
  }

  const finalElev = getHaloHouseElevationAt(nextX, nextZ, elev.floor, elev.onStairs);
  const zone = getHaloHouseZoneAt(nextX, nextZ, finalElev.y);

  let yaw = prev.yaw;
  if (speed > 0.15) {
    const desiredYaw = Math.atan2(vx, vz);
    let diff = desiredYaw - yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    yaw += diff * (1 - Math.exp(-14 * clampedDt));
  }

  const isMoving = speed > 0.18;
  const walkCycle = isMoving ? prev.walkCycle + clampedDt * (speed * 2.75) : prev.walkCycle;

  return {
    x: nextX,
    y: finalElev.y,
    z: nextZ,
    yaw,
    vx: isMoving ? vx : 0,
    vz: isMoving ? vz : 0,
    speed: isMoving ? speed : 0,
    walkCycle,
    isMoving,
    floor: finalElev.floor,
    onStairs: finalElev.onStairs,
    zoneId: zone.id,
    roomPlateId: zone.roomPlateId,
  };
}

/**
 * Checks whether a room's spawn point clears all furniture & wall colliders on its floor.
 */
export function isHaloHouseRoomSpawnClear(roomId: HaloHouseRoomId, radius = 0.42): boolean {
  const zone = getHaloHouseZoneForRoom(roomId);
  const furnColliders =
    zone.floor === 2 ? HALO_HOUSE_FURNITURE_COLLIDERS_F2 : HALO_HOUSE_FURNITURE_COLLIDERS_F1;
  const wallColliders =
    zone.floor === 2 ? HALO_HOUSE_WALL_COLLIDERS_F2 : HALO_HOUSE_WALL_COLLIDERS_F1;

  for (const rect of [...furnColliders, ...wallColliders]) {
    const cx = Math.max(rect.minX, Math.min(zone.spawnX, rect.maxX));
    const cz = Math.max(rect.minZ, Math.min(zone.spawnZ, rect.maxZ));
    if (Math.hypot(zone.spawnX - cx, zone.spawnZ - cz) < radius) {
      return false;
    }
  }
  return true;
}

/**
 * Computes calibrated camera presets for Interior room view AND the 3 Dollhouse / House-Shape views:
 * - `interior`: Warm storybook eye-level orbit inside the current room (with open archways visible!).
 * - `floor1`: Elevated 3/4 cutaway dollhouse framing all 5 ground-floor rooms + hallway + rear patio.
 * - `floor2`: Elevated 3/4 cutaway framing Lantai 2 bedrooms + open stairwell gallery + Lantai 1 wings.
 * - `exterior`: Full 2-story storybook Rumah Halo exterior showcase with pitched terracotta roofs & garden.
 */
export function getHaloHouseCameraPreset(
  roomId: RoomPlateId,
  cutawayView: HaloHouseCutawayView,
  floorWorldY: number,
  azimuthRad = 0,
): HaloHouseCameraPreset {
  if (cutawayView === 'floor1') {
    return {
      target: [0, floorWorldY + 1.2, -3.2],
      position: [13.5, floorWorldY + 19.5, 22.5],
      fovDeg: 44,
      minDistance: 8,
      maxDistance: 46,
      minPolarAngle: 0.25,
      maxPolarAngle: Math.PI * 0.46,
    };
  }
  if (cutawayView === 'floor2') {
    return {
      target: [0, floorWorldY + HALO_HOUSE_FLOOR2_Y + 0.8, -1.0],
      position: [-12.5, floorWorldY + HALO_HOUSE_FLOOR2_Y + 16.5, 21.5],
      fovDeg: 44,
      minDistance: 8,
      maxDistance: 46,
      minPolarAngle: 0.25,
      maxPolarAngle: Math.PI * 0.46,
    };
  }
  if (cutawayView === 'exterior') {
    return {
      target: [0, floorWorldY + 3.8, -2.0],
      position: [19.8, floorWorldY + 12.2, 30.8],
      fovDeg: 43,
      minDistance: 12,
      maxDistance: 56,
      minPolarAngle: 0.22,
      maxPolarAngle: Math.PI * 0.48,
    };
  }

  const zone = getHaloHouseZoneForRoom(roomId);
  const radius = 3.85;
  const targetY = floorWorldY + zone.floorY + 1.08;
  const camY = floorWorldY + zone.floorY + 1.52;
  return {
    target: [zone.spawnX, targetY, zone.spawnZ],
    position: [
      zone.spawnX + Math.sin(azimuthRad) * radius,
      camY,
      zone.spawnZ + Math.cos(azimuthRad) * radius,
    ],
    fovDeg: 47,
    minDistance: 1.65,
    maxDistance: 4.55,
    minPolarAngle: 0.34,
    maxPolarAngle: Math.PI * 0.56,
  };
}
