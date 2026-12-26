import {WORLD_MAP_PINS, type RoomPlateId, type WorldDistrictId} from './catalog';

export type TownBuildingStyle =
  | 'halo_home'
  | 'unique_houses'
  | 'school'
  | 'hospital'
  | 'police_station'
  | 'bakery_market'
  | 'city_bus_stop'
  | 'cinema_mall'
  | 'fire_station'
  | 'carnival_park'
  | 'library'
  | 'gym_pavilion'
  | 'pool_club'
  | 'wisata_museum'
  | 'beach_lighthouse'
  | 'glb_harbor_market'
  | 'glb_dino_park'
  | 'glb_mountain_fortress';

export interface TownColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface TownLandmarkDef {
  id: string;
  pinId: string;
  label: string;
  shortLabel: string;
  district: WorldDistrictId;
  description: string;
  accentHex: string;
  style: TownBuildingStyle;
  /** World-space center of the landmark building/zone */
  x: number;
  z: number;
  /** Footprint dimensions of the solid building collider */
  width: number;
  depth: number;
  /** Facing angle (radians around Y; 0 faces +Z, Math.PI faces -Z) */
  facingYaw: number;
  /** Interactive glowing entrance pad where the character walks up to enter or exits onto */
  entranceX: number;
  entranceZ: number;
  /** Default interior rooms linked to this landmark */
  roomIds: readonly RoomPlateId[];
}

export interface TownWalkState {
  x: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  speed: number;
  walkCycle: number;
  isMoving: boolean;
}

export interface TownWalkInput {
  /** Camera-relative or world-space desired horizontal move X (-1..1) */
  moveX: number;
  /** Camera-relative or world-space desired horizontal move Z (-1..1) */
  moveZ: number;
  sprint?: boolean;
}

export const TOWN3D_WORLD_RADIUS = 78;
export const TOWN3D_SPAWN: Readonly<{x: number; z: number; yaw: number}> = {
  x: 0,
  z: 2.2,
  yaw: Math.PI, // Facing North (-Z) toward the sunlit Town Square Fountain, School & Ferris Wheel vista
};

/** Central Town Square fountain collider at (0, -7.2) */
export const TOWN3D_FOUNTAIN_COLLIDER: TownColliderBox = {
  id: 'town_central_fountain',
  minX: -2.4,
  maxX: 2.4,
  minZ: -9.6,
  maxZ: -4.8,
};

function getPinMeta(pinId: string) {
  const pin = WORLD_MAP_PINS.find((p) => p.id === pinId);
  if (!pin) {
    throw new Error(`Missing WORLD_MAP_PINS entry for ${pinId}`);
  }
  return pin;
}

interface RawLandmarkPlacement {
  pinId: string;
  style: TownBuildingStyle;
  x: number;
  z: number;
  width: number;
  depth: number;
  facingYaw: number;
  entranceOffsetX: number;
  entranceOffsetZ: number;
}

const RAW_LANDMARK_PLACEMENTS: readonly RawLandmarkPlacement[] = [
  // ---- NORTHERN HILLS & RESIDENTIAL AVENUE (z ≈ -23..-27, cleanly north of Northern Ave z = -17.3) ----
  {
    pinId: 'pin_home',
    style: 'halo_home',
    x: -26,
    z: -23.2,
    width: 9.2,
    depth: 7.4,
    facingYaw: 0,
    entranceOffsetX: 0,
    entranceOffsetZ: 5.5,
  },
  {
    pinId: 'pin_other_houses',
    style: 'unique_houses',
    x: -13,
    z: -26,
    width: 8.8,
    depth: 7.2,
    facingYaw: 0,
    entranceOffsetX: 0,
    entranceOffsetZ: 5.4,
  },
  {
    pinId: 'pin_school',
    style: 'school',
    x: 1.0,
    z: -27,
    width: 10.2,
    depth: 7.4,
    facingYaw: 0,
    entranceOffsetX: 0,
    entranceOffsetZ: 5.6,
  },
  {
    pinId: 'pin_hospital',
    style: 'hospital',
    x: 19.2,
    z: -25,
    width: 9.6,
    depth: 7.2,
    facingYaw: 0,
    entranceOffsetX: 0,
    entranceOffsetZ: 5.4,
  },
  {
    pinId: 'pin_police',
    style: 'police_station',
    x: 34.8,
    z: -19.5,
    width: 9.4,
    depth: 7.2,
    facingYaw: -Math.PI * 0.25,
    entranceOffsetX: -3.8,
    entranceOffsetZ: 4.8,
  },

  // ---- CENTRAL BOULEVARD & COMMERCIAL PLAZA (cleanly bounded between Northern Ave -11.7 & Main Highway +4.1) ----
  {
    pinId: 'pin_bakery',
    style: 'bakery_market',
    x: -28,
    z: -2.2,
    width: 9.4,
    depth: 7.2,
    facingYaw: Math.PI / 2,
    entranceOffsetX: 6.4,
    entranceOffsetZ: 0,
  },
  {
    pinId: 'pin_street',
    style: 'city_bus_stop',
    x: -11.2,
    z: -3.5,
    width: 4.2,
    depth: 2.2,
    facingYaw: 0,
    entranceOffsetX: 0,
    entranceOffsetZ: 2.6,
  },
  {
    pinId: 'pin_supermarket',
    style: 'cinema_mall',
    x: 15.0,
    z: -2,
    width: 10.4,
    depth: 7.4,
    facingYaw: 0,
    entranceOffsetX: 0,
    entranceOffsetZ: 5.5,
  },
  {
    pinId: 'pin_fire_station',
    style: 'fire_station',
    x: 35,
    z: -2.2,
    width: 9.2,
    depth: 7.6,
    facingYaw: -Math.PI / 2,
    entranceOffsetX: -6.4,
    entranceOffsetZ: 0,
  },

  // ---- SOUTHERN PARKS, RECREATION, WISATA & SUNNY COAST (cleanly clear of Causeway & SE Coastal Loop) ----
  {
    pinId: 'pin_playground',
    style: 'carnival_park',
    x: -27,
    z: 21,
    width: 9.8,
    depth: 8.6,
    facingYaw: Math.PI * 0.78,
    entranceOffsetX: 5.4,
    entranceOffsetZ: -5.4,
  },
  {
    pinId: 'pin_library',
    style: 'library',
    x: -10.8,
    z: 22,
    width: 8.6,
    depth: 6.8,
    facingYaw: Math.PI,
    entranceOffsetX: 0,
    entranceOffsetZ: -5.2,
  },
  {
    pinId: 'pin_gym',
    style: 'gym_pavilion',
    x: 6.8,
    z: 19.4,
    width: 8.2,
    depth: 6.4,
    facingYaw: Math.PI,
    entranceOffsetX: 0,
    entranceOffsetZ: -5.0,
  },
  {
    pinId: 'pin_pool',
    style: 'pool_club',
    x: 15,
    z: 34.6,
    width: 9.2,
    depth: 6.8,
    facingYaw: Math.PI,
    entranceOffsetX: 0,
    entranceOffsetZ: -5.2,
  },
  {
    pinId: 'pin_wisata',
    style: 'wisata_museum',
    x: 34.8,
    z: 19.0,
    width: 9.6,
    depth: 7.6,
    facingYaw: -Math.PI * 0.72,
    entranceOffsetX: -5.4,
    entranceOffsetZ: -4.8,
  },
  {
    pinId: 'pin_beach',
    style: 'beach_lighthouse',
    x: 37,
    z: 33,
    width: 8.2,
    depth: 7.2,
    facingYaw: -Math.PI * 0.75,
    entranceOffsetX: -5.6,
    entranceOffsetZ: -4.4,
  },
];

export const TOWN3D_LANDMARKS: readonly TownLandmarkDef[] = RAW_LANDMARK_PLACEMENTS.map((raw) => {
  const pin = getPinMeta(raw.pinId);
  const roomIds: readonly RoomPlateId[] =
    raw.pinId === 'pin_supermarket' && !pin.roomIds.includes('studio_sunlit')
      ? [...pin.roomIds, 'studio_sunlit']
      : pin.roomIds;
  return {
    id: raw.pinId,
    pinId: raw.pinId,
    label: pin.label,
    shortLabel: pin.shortLabel,
    district: pin.district,
    description: pin.description,
    accentHex: pin.accentHex,
    style: raw.style,
    x: raw.x,
    z: raw.z,
    width: raw.width,
    depth: raw.depth,
    facingYaw: raw.facingYaw,
    entranceX: raw.x + raw.entranceOffsetX,
    entranceZ: raw.z + raw.entranceOffsetZ,
    roomIds,
  };
});

/** Solid colliders for the 4 bustling Kedai / Ruko Jualan market shophouses */
export const TOWN3D_MARKET_STALL_COLLIDERS: readonly TownColliderBox[] = [
  {id: 'kedai_kopi_roti', minX: 10.9, maxX: 15.5, minZ: 12.8, maxZ: 16.0},
  {id: 'kedai_buah_jus', minX: 16.3, maxX: 20.9, minZ: 12.8, maxZ: 16.0},
  {id: 'kedai_eskrim_jajan', minX: -18.1, maxX: -13.5, minZ: 12.8, maxZ: 16.0},
  {id: 'warung_mie_bakso', minX: 13.1, maxX: 17.7, minZ: -11.2, maxZ: -8.0},
];

/** Scenic Southwest Waterfront Marketplace (mounted 3D GLB landmark: Sunset Harbor Marketplace) */
export const TOWN3D_HARBOR_MARKET_SPOT = {
  id: 'sunset_harbor_marketplace',
  label: 'Pasar Pelabuhan Senja',
  shortLabel: 'Pelabuhan Senja',
  x: -21,
  z: 49.5,
  width: 21.5,
  depth: 23.6,
  facingYaw: Math.PI, // Entrance faces North (-Z) toward the coastal promenade road
  entranceX: -21,
  entranceZ: 35.8,
  assetUrl: '/api/gdrive-assets/sunset_harbor_marketplace',
} as const;

export const TOWN3D_HARBOR_MARKET_COLLIDER: TownColliderBox = {
  id: TOWN3D_HARBOR_MARKET_SPOT.id,
  minX: TOWN3D_HARBOR_MARKET_SPOT.x - TOWN3D_HARBOR_MARKET_SPOT.width * 0.5,
  maxX: TOWN3D_HARBOR_MARKET_SPOT.x + TOWN3D_HARBOR_MARKET_SPOT.width * 0.5,
  minZ: TOWN3D_HARBOR_MARKET_SPOT.z - TOWN3D_HARBOR_MARKET_SPOT.depth * 0.5,
  maxZ: TOWN3D_HARBOR_MARKET_SPOT.z + TOWN3D_HARBOR_MARKET_SPOT.depth * 0.5,
};

/** Cheerful Rainbow Dino Inflatable Adventure Park mounted at the Northern Highway Plaza (replacing the flat fortress spot) */
export const TOWN3D_DINO_PARK_SPOT = {
  id: 'rainbow_dino_park',
  label: 'Taman Dino Pelangi',
  shortLabel: 'Taman Dino',
  x: 29,
  z: -43.5,
  elevationY: 0,
  width: 21.0,
  depth: 21.0,
  facingYaw: -Math.PI / 2, // Entrance faces West (-X) directly toward North Valley Highway
  entranceX: 16.5,
  entranceZ: -43.5,
  assetUrl: '/api/gdrive-assets/rainbow_dino_park',
} as const;

export const TOWN3D_DINO_PARK_COLLIDER: TownColliderBox = {
  id: TOWN3D_DINO_PARK_SPOT.id,
  minX: TOWN3D_DINO_PARK_SPOT.x - TOWN3D_DINO_PARK_SPOT.width * 0.5,
  maxX: TOWN3D_DINO_PARK_SPOT.x + TOWN3D_DINO_PARK_SPOT.width * 0.5,
  minZ: TOWN3D_DINO_PARK_SPOT.z - TOWN3D_DINO_PARK_SPOT.depth * 0.5,
  maxZ: TOWN3D_DINO_PARK_SPOT.z + TOWN3D_DINO_PARK_SPOT.depth * 0.5,
};

/** Shared geometric blueprint for the Northern Fortress Hill and its 2-leg scenic walkable uphill road */
export const TOWN3D_FORTRESS_HILL = {
  centerX: -26.5,
  centerZ: -61.5,
  summitY: 7.0,
  midY: 3.5,
  summitRadius: 13.8,
  baseRadius: 21.5,
  /** Leg 1: climbs West along z = -43.5 from North Valley Highway turnoff (x = 7.0, y = 0) up to Mid-Hill Overlook (x = -8.0, y = 3.5) */
  leg1: {
    z: -43.5,
    halfWidth: 2.55,
    startX: 7.0,
    endX: -8.0,
  },
  /** Flat Mid-Hill Overlook switchback terrace at y = 3.5 */
  midLanding: {
    minX: -14.0,
    maxX: -8.0,
    minZ: -46.5,
    maxZ: -40.5,
  },
  /** Leg 2: climbs North along x = -11.0 from Mid-Hill Overlook (z = -46.5, y = 3.5) up to Summit Forecourt (z = -57.5, y = 7.0) */
  leg2: {
    x: -11.0,
    halfWidth: 2.55,
    startZ: -46.5,
    endZ: -57.5,
  },
  /** Flat Summit Forecourt terrace at y = 7.0 right in front of Benteng Gunung Utara */
  summitForecourt: {
    minX: -15.4,
    maxX: -7.8,
    minZ: -65.5,
    maxZ: -57.5,
  },
} as const;

/** Majestic Hilltop Mountain Fortress perched atop Bukit Utara (mounted 3D GLB landmark: Warcraft Mountain Fortress) */
export const TOWN3D_FORTRESS_SPOT = {
  id: 'warcraft_mountain_fortress',
  label: 'Benteng Gunung Utara',
  shortLabel: 'Benteng Gunung',
  x: TOWN3D_FORTRESS_HILL.centerX,
  z: TOWN3D_FORTRESS_HILL.centerZ,
  elevationY: TOWN3D_FORTRESS_HILL.summitY,
  width: 20.4,
  depth: 21.6,
  facingYaw: Math.PI / 2, // Entrance faces East (+X) toward the Summit Forecourt & overlooking Kota Halo
  entranceX: -11.0,
  entranceZ: -61.5,
  assetUrl: '/api/gdrive-assets/warcraft_mountain_fortress',
} as const;

export const TOWN3D_FORTRESS_COLLIDER: TownColliderBox = {
  id: TOWN3D_FORTRESS_SPOT.id,
  minX: TOWN3D_FORTRESS_SPOT.x - TOWN3D_FORTRESS_SPOT.width * 0.5,
  maxX: TOWN3D_FORTRESS_SPOT.x + TOWN3D_FORTRESS_SPOT.width * 0.5,
  minZ: TOWN3D_FORTRESS_SPOT.z - TOWN3D_FORTRESS_SPOT.depth * 0.5,
  maxZ: TOWN3D_FORTRESS_SPOT.z + TOWN3D_FORTRESS_SPOT.depth * 0.5,
};

export type TownStorybookNeighborhoodId =
  | 'tetangga_utara'
  | 'tetangga_seberang'
  | 'tetangga_taman';

export interface TownStorybookHouseSpot {
  id: string;
  label: string;
  shortLabel: string;
  neighborhood: TownStorybookNeighborhoodId;
  neighborhoodLabel: string;
  accentHex: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  targetSpan: number;
  facingYaw: number;
  entranceX: number;
  entranceZ: number;
  assetUrl: string;
}

export type StorybookHouseViewMode = 'interior' | 'floorplan' | 'exterior';

export const STORYBOOK_INTERIOR_SCALE = 1.88;

export interface StorybookHouseRoomZone {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  floorY: number;
}

export interface TownStorybookHouseInteriorBounds {
  houseId: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  ceilingY: number;
  spawnX: number;
  spawnZ: number;
  rooms: StorybookHouseRoomZone[];
}

export interface StorybookHouseCameraPreset {
  target: [number, number, number];
  position: [number, number, number];
  fovDeg: number;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
}

/**
 * All 15 custom enterable storybook 3D house GLB models clustered right next to Rumah Halo
 * (x = -26, z = -23.2) along Northern Hillside Ave and the adjacent west residential garden blocks:
 * - Baris 1 & 2 (Tetangga Utara · Sebelah Rumah Halo, 6 houses)
 * - Baris 3 (Seberang Rumah Halo, 3 houses directly across Northern Hillside Ave)
 * - Baris 4 & 5 (Taman Tetangga · Barat Daya Rumah Halo, 6 houses)
 */
export const TOWN3D_STORYBOOK_HOUSE_SPOTS: readonly TownStorybookHouseSpot[] = [
  // ---- BARIS 1: SEBELAH KIRI RUMAH HALO (z = -24.2, menghadap Selatan ke Jl. Bukit) ----
  {
    id: 'house_daun_nara',
    label: 'Rumah Daun Nara',
    shortLabel: 'Daun Nara',
    neighborhood: 'tetangga_utara',
    neighborhoodLabel: 'Tetangga Rumah Halo',
    accentHex: '#7BC96F',
    x: -39.0,
    z: -24.2,
    width: 10.6,
    depth: 8.2,
    targetSpan: 11.4,
    facingYaw: 0,
    entranceX: -39.0,
    entranceZ: -18.4,
    assetUrl: '/assets/town_houses/158-Rumah-Daun-Nara.glb',
  },
  {
    id: 'house_kelinci_semanggi',
    label: 'Rumah Kelinci Semanggi',
    shortLabel: 'Kelinci Semanggi',
    neighborhood: 'tetangga_utara',
    neighborhoodLabel: 'Tetangga Rumah Halo',
    accentHex: '#93D684',
    x: -52.0,
    z: -24.2,
    width: 9.8,
    depth: 7.4,
    targetSpan: 10.8,
    facingYaw: 0,
    entranceX: -52.0,
    entranceZ: -18.4,
    assetUrl: '/assets/town_houses/167-Rumah-Kelinci-Semanggi.glb',
  },
  {
    id: 'house_kincir_vanila',
    label: 'Rumah Kincir Vanila',
    shortLabel: 'Kincir Vanila',
    neighborhood: 'tetangga_utara',
    neighborhoodLabel: 'Tetangga Rumah Halo',
    accentHex: '#F5DFB0',
    x: -64.4,
    z: -24.2,
    width: 10.2,
    depth: 6.8,
    targetSpan: 11.2,
    facingYaw: 0,
    entranceX: -64.4,
    entranceZ: -18.4,
    assetUrl: '/assets/town_houses/162-Rumah-Kincir-Vanila.glb',
  },

  // ---- BARIS 2: BELAKANG SEBELAH RUMAH HALO (z = -36.4, menghadap Selatan ke gang taman) ----
  {
    id: 'house_teh_menara',
    label: 'Rumah Teh Menara',
    shortLabel: 'Teh Menara',
    neighborhood: 'tetangga_utara',
    neighborhoodLabel: 'Tetangga Rumah Halo',
    accentHex: '#B695E8',
    x: -39.5,
    z: -36.4,
    width: 10.0,
    depth: 8.2,
    targetSpan: 11.0,
    facingYaw: 0,
    entranceX: -39.5,
    entranceZ: -30.6,
    assetUrl: '/assets/town_houses/160-Rumah-Teh-Menara.glb',
  },
  {
    id: 'house_salju_karamel',
    label: 'Rumah Salju Karamel',
    shortLabel: 'Salju Karamel',
    neighborhood: 'tetangga_utara',
    neighborhoodLabel: 'Tetangga Rumah Halo',
    accentHex: '#E8A86C',
    x: -51.8,
    z: -36.4,
    width: 9.8,
    depth: 9.0,
    targetSpan: 10.8,
    facingYaw: 0,
    entranceX: -51.8,
    entranceZ: -30.5,
    assetUrl: '/assets/town_houses/164-Rumah-Salju-Karamel.glb',
  },
  {
    id: 'house_bintang_awan',
    label: 'Rumah Bintang Awan',
    shortLabel: 'Bintang Awan',
    neighborhood: 'tetangga_utara',
    neighborhoodLabel: 'Tetangga Rumah Halo',
    accentHex: '#9EB8F8',
    x: -63.8,
    z: -35.6,
    width: 10.0,
    depth: 7.4,
    targetSpan: 10.8,
    facingYaw: 0,
    entranceX: -63.8,
    entranceZ: -30.2,
    assetUrl: '/assets/town_houses/172-Rumah-Bintang-Awan.glb',
  },

  // ---- BARIS 3: SEBERANG DEPAN RUMAH HALO (z = -3.8, menghadap Utara ke Rumah Halo & Jl. Bukit) ----
  {
    id: 'house_pir_madu',
    label: 'Rumah Pir Madu',
    shortLabel: 'Pir Madu',
    neighborhood: 'tetangga_seberang',
    neighborhoodLabel: 'Seberang Rumah Halo',
    accentHex: '#F2C94C',
    x: -40.2,
    z: -3.8,
    width: 9.8,
    depth: 6.6,
    targetSpan: 10.8,
    facingYaw: Math.PI,
    entranceX: -40.2,
    entranceZ: -9.8,
    assetUrl: '/assets/town_houses/161-Rumah-Pir-Madu.glb',
  },
  {
    id: 'house_hujan_kaca',
    label: 'Rumah Hujan Kaca',
    shortLabel: 'Hujan Kaca',
    neighborhood: 'tetangga_seberang',
    neighborhoodLabel: 'Seberang Rumah Halo',
    accentHex: '#7CC6EE',
    x: -52.4,
    z: -3.8,
    width: 9.8,
    depth: 6.6,
    targetSpan: 10.8,
    facingYaw: Math.PI,
    entranceX: -52.4,
    entranceZ: -9.8,
    assetUrl: '/assets/town_houses/163-Rumah-Hujan-Kaca.glb',
  },
  {
    id: 'house_jembatan_kembar',
    label: 'Rumah Jembatan Kembar',
    shortLabel: 'Jembatan Kembar',
    neighborhood: 'tetangga_seberang',
    neighborhoodLabel: 'Seberang Rumah Halo',
    accentHex: '#E5956B',
    x: -65.2,
    z: -3.8,
    width: 11.2,
    depth: 6.8,
    targetSpan: 11.8,
    facingYaw: Math.PI,
    entranceX: -65.2,
    entranceZ: -9.8,
    assetUrl: '/assets/town_houses/166-Rumah-Jembatan-Kembar.glb',
  },

  // ---- BARIS 4: TAMAN TETANGGA SELATAN (z = 19.2, menghadap Utara ke Jl. Utama Barat) ----
  {
    id: 'house_lentera_nanas',
    label: 'Rumah Lentera Nanas',
    shortLabel: 'Lentera Nanas',
    neighborhood: 'tetangga_taman',
    neighborhoodLabel: 'Taman Tetangga',
    accentHex: '#F7B733',
    x: -40.2,
    z: 19.2,
    width: 10.4,
    depth: 6.8,
    targetSpan: 11.2,
    facingYaw: Math.PI,
    entranceX: -40.2,
    entranceZ: 13.4,
    assetUrl: '/assets/town_houses/165-Rumah-Lentera-Nanas.glb',
  },
  {
    id: 'house_teko_rosela',
    label: 'Rumah Teko Rosela',
    shortLabel: 'Teko Rosela',
    neighborhood: 'tetangga_taman',
    neighborhoodLabel: 'Taman Tetangga',
    accentHex: '#EC7C8C',
    x: -52.8,
    z: 19.2,
    width: 9.8,
    depth: 7.4,
    targetSpan: 10.8,
    facingYaw: Math.PI,
    entranceX: -52.8,
    entranceZ: 13.4,
    assetUrl: '/assets/town_houses/169-Rumah-Teko-Rosela.glb',
  },
  {
    id: 'house_telaga_teratai',
    label: 'Rumah Telaga Teratai',
    shortLabel: 'Telaga Teratai',
    neighborhood: 'tetangga_taman',
    neighborhoodLabel: 'Taman Tetangga',
    accentHex: '#F29CC3',
    x: -65.2,
    z: 19.6,
    width: 10.2,
    depth: 9.4,
    targetSpan: 11.0,
    facingYaw: Math.PI,
    entranceX: -65.2,
    entranceZ: 13.2,
    assetUrl: '/assets/town_houses/175-Rumah-Telaga-Teratai.glb',
  },

  // ---- BARIS 5: TAMAN TETANGGA PESISIR (z = 31.8..32.4, menghadap Utara ke gang taman) ----
  {
    id: 'house_kerang_pantai',
    label: 'Rumah Kerang Pantai',
    shortLabel: 'Kerang Pantai',
    neighborhood: 'tetangga_taman',
    neighborhoodLabel: 'Taman Tetangga',
    accentHex: '#F6B89E',
    x: -40.2,
    z: 31.8,
    width: 9.8,
    depth: 8.2,
    targetSpan: 10.8,
    facingYaw: Math.PI,
    entranceX: -40.2,
    entranceZ: 25.8,
    assetUrl: '/assets/town_houses/174-Rumah-Kerang-Pantai.glb',
  },
  {
    id: 'house_panggung_tiram',
    label: 'Rumah Panggung Tiram',
    shortLabel: 'Panggung Tiram',
    neighborhood: 'tetangga_taman',
    neighborhoodLabel: 'Taman Tetangga',
    accentHex: '#7DD4D8',
    x: -52.8,
    z: 32.2,
    width: 10.6,
    depth: 8.0,
    targetSpan: 11.4,
    facingYaw: Math.PI,
    entranceX: -52.8,
    entranceZ: 26.2,
    assetUrl: '/assets/town_houses/159-Rumah-Panggung-Tiram.glb',
  },
  {
    id: 'house_perahu_terbalik',
    label: 'Rumah Perahu Terbalik',
    shortLabel: 'Perahu Terbalik',
    neighborhood: 'tetangga_taman',
    neighborhoodLabel: 'Taman Tetangga',
    accentHex: '#6EB5E5',
    x: -64.4,
    z: 32.4,
    width: 7.6,
    depth: 10.6,
    targetSpan: 11.2,
    facingYaw: Math.PI,
    entranceX: -64.4,
    entranceZ: 25.6,
    assetUrl: '/assets/town_houses/168-Rumah-Perahu-Terbalik.glb',
  },
];

export const TOWN3D_STORYBOOK_HOUSE_COLLIDERS: readonly TownColliderBox[] =
  TOWN3D_STORYBOOK_HOUSE_SPOTS.map((h) => ({
    id: h.id,
    minX: h.x - h.width * 0.5,
    maxX: h.x + h.width * 0.5,
    minZ: h.z - h.depth * 0.5,
    maxZ: h.z + h.depth * 0.5,
  }));

/** Quick-warp scenic avenue spots to admire all 15 enterable neighbor houses right beside Rumah Halo */
export const TOWN3D_STORYBOOK_NEIGHBORHOOD_WARPS = [
  {
    id: 'warp_tetangga_utara',
    neighborhood: 'tetangga_utara' as const,
    label: 'Tetangga Rumah Halo (6 Rumah)',
    shortLabel: 'Tetangga Rumah',
    x: -36.5,
    z: -24.2,
    entranceX: -34.5,
    entranceZ: -14.8,
    facingYaw: 0,
  },
  {
    id: 'warp_tetangga_seberang',
    neighborhood: 'tetangga_seberang' as const,
    label: 'Seberang Rumah Halo (3 Rumah)',
    shortLabel: 'Seberang Rumah',
    x: -46.5,
    z: -3.8,
    entranceX: -46.5,
    entranceZ: -12.6,
    facingYaw: Math.PI,
  },
  {
    id: 'warp_tetangga_taman',
    neighborhood: 'tetangga_taman' as const,
    label: 'Taman Tetangga (6 Rumah)',
    shortLabel: 'Taman Tetangga',
    x: -46.5,
    z: 19.2,
    entranceX: -46.5,
    entranceZ: 12.6,
    facingYaw: Math.PI,
  },
] as const;

export interface NearbyStorybookHouse {
  house: TownStorybookHouseSpot;
  distance: number;
}

export function findNearbyStorybookHouse(
  x: number,
  z: number,
  maxDistance = 6.2,
): NearbyStorybookHouse | null {
  let best: NearbyStorybookHouse | null = null;
  for (const house of TOWN3D_STORYBOOK_HOUSE_SPOTS) {
    const dist = Math.hypot(x - house.entranceX, z - house.entranceZ);
    if (dist <= maxDistance && (!best || dist < best.distance)) {
      best = {house, distance: dist};
    }
  }
  return best;
}

export function formatStorybookRoomLabel(rawName: string): string {
  const cleaned = rawName
    .replace(/_Mesh$/i, '')
    .replace(/^Lantai_?/i, '')
    .replace(/_/g, ' ')
    .trim();
  if (!cleaned) return 'Ruang Utama';
  const low = cleaned.toLowerCase();
  if (low === 'tamu' || low === 'ruang tamu') return 'Ruang Tamu';
  if (low === 'tamu dapur') return 'Ruang Tamu & Dapur';
  if (low === 'dapur' || low === 'galley') return 'Dapur';
  if (low === 'mandi' || low === 'kamar mandi' || low === 'mandi ubin' || low === 'mandi kerang') {
    return 'Kamar Mandi';
  }
  if (low === 'kamar' || low === 'tidur' || low === 'kamar tidur' || low === 'tidur kerang') {
    return 'Kamar Tidur';
  }
  if (low === 'lounge') return 'Ruang Santai';
  if (low === 'keluarga') return 'Ruang Keluarga';
  if (low === 'salon') return 'Ruang Salon';
  if (low === 'baca' || low === 'ruang baca') return 'Ruang Baca';
  if (low === 'sudut baca') return 'Sudut Baca';
  if (low === 'haluan') return 'Ruang Haluan';
  if (low === 'vestibul') return 'Serambi Depan';
  if (low === 'belakang') return 'Ruang Belakang';
  if (low === 'jembatan') return 'Ruang Jembatan';
  if (low === 'menara bawah') return 'Ruang Menara';
  return cleaned
    .split(/\s+/)
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
}

export interface StorybookFurnitureObstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Picks an unobstructed open-floor spawn point inside a storybook room zone so Popo/Halo
 * never spawns clipped inside a centered dining table, coffee table, bed, or sofa.
 */
export function findClearStorybookRoomSpawn(
  room: Pick<StorybookHouseRoomZone, 'minX' | 'maxX' | 'minZ' | 'maxZ'>,
  obstacles: readonly StorybookFurnitureObstacle[],
  wallMargin = 0.36,
): {x: number; z: number} {
  const cx = (room.minX + room.maxX) * 0.5;
  const cz = (room.minZ + room.maxZ) * 0.5;
  const loX = Math.min(cx, room.minX + wallMargin);
  const hiX = Math.max(cx, room.maxX - wallMargin);
  const loZ = Math.min(cz, room.minZ + wallMargin);
  const hiZ = Math.max(cz, room.maxZ - wallMargin);

  // Filter obstacles to ones near/overlapping this room
  const localObs = obstacles.filter(
    (o) =>
      o.maxX >= room.minX - 0.4 &&
      o.minX <= room.maxX + 0.4 &&
      o.maxZ >= room.minZ - 0.4 &&
      o.minZ <= room.maxZ + 0.4,
  );
  if (localObs.length === 0) {
    return {x: cx, z: cz};
  }

  const steps = 8;
  let bestX = cx;
  let bestZ = cz;
  let bestScore = -Infinity;

  for (let ix = 0; ix <= steps; ix++) {
    const tx = steps > 0 ? ix / steps : 0.5;
    const x = loX + (hiX - loX) * tx;
    for (let iz = 0; iz <= steps; iz++) {
      const tz = steps > 0 ? iz / steps : 0.5;
      const z = loZ + (hiZ - loZ) * tz;

      let minClearance = Infinity;
      for (const o of localObs) {
        const clampedX = Math.max(o.minX, Math.min(x, o.maxX));
        const clampedZ = Math.max(o.minZ, Math.min(z, o.maxZ));
        const d = Math.hypot(x - clampedX, z - clampedZ);
        if (d === 0) {
          // Inside furniture footprint — strong negative depth penalty
          const pen = Math.min(
            Math.abs(x - o.minX),
            Math.abs(o.maxX - x),
            Math.abs(z - o.minZ),
            Math.abs(o.maxZ - z),
          );
          minClearance = Math.min(minClearance, -0.35 - pen);
        } else {
          minClearance = Math.min(minClearance, d);
        }
      }

      const distFromCenter = Math.hypot(x - cx, z - cz);
      const wallClearance = Math.min(
        x - room.minX,
        room.maxX - x,
        z - room.minZ,
        room.maxZ - z,
      );
      const clampedClear = Math.min(minClearance, 0.85);
      const score = clampedClear * 3.2 + Math.min(wallClearance, 0.6) * 0.5 - distFromCenter * 0.16;
      if (score > bestScore) {
        bestScore = score;
        bestX = x;
        bestZ = z;
      }
    }
  }

  return {x: bestX, z: bestZ};
}

function getStorybookRoomPriority(label: string): number {
  const low = label.toLowerCase();
  if (low.includes('tamu') || low.includes('salon') || low.includes('santai') || low.includes('keluarga')) {
    return 0;
  }
  if (low.includes('haluan') || low.includes('konservatori') || low.includes('baca') || low.includes('utama')) {
    return 1;
  }
  if (low.includes('dapur')) return 2;
  if (low.includes('tidur') || low.includes('kamar')) return 3;
  if (low.includes('mandi')) return 4;
  return 5;
}

export function sortStorybookRooms(rooms: StorybookHouseRoomZone[]): StorybookHouseRoomZone[] {
  return [...rooms].sort((a, b) => {
    const prioDiff = getStorybookRoomPriority(a.label) - getStorybookRoomPriority(b.label);
    if (prioDiff !== 0) return prioDiff;
    const areaA = (a.maxX - a.minX) * (a.maxZ - a.minZ);
    const areaB = (b.maxX - b.minX) * (b.maxZ - b.minZ);
    return areaB - areaA;
  });
}

export function getDefaultStorybookHouseInteriorBounds(
  spot: TownStorybookHouseSpot,
): TownStorybookHouseInteriorBounds {
  const halfW = Math.max(1.8, spot.width * 0.36);
  const halfD = Math.max(1.6, spot.depth * 0.34);
  const defaultRoom: StorybookHouseRoomZone = {
    id: 'ruang_utama',
    label: 'Ruang Utama',
    minX: spot.x - halfW,
    maxX: spot.x + halfW,
    minZ: spot.z - halfD,
    maxZ: spot.z + halfD,
    centerX: spot.x,
    centerZ: spot.z,
    floorY: 0.28,
  };
  return {
    houseId: spot.id,
    minX: spot.x - halfW,
    maxX: spot.x + halfW,
    minZ: spot.z - halfD,
    maxZ: spot.z + halfD,
    floorY: 0.28,
    ceilingY: 2.35,
    spawnX: spot.x,
    spawnZ: spot.z,
    rooms: [defaultRoom],
  };
}

/**
 * Scales a storybook house's measured interior bounds & room zones uniformly around its anchor center (spot.x, 0, spot.z)
 * so walking inside feels spacious and roomy like Rumah Halo (full ~6-11m rooms and ~4.3m ceilings).
 */
export function scaleStorybookHouseInteriorBounds(
  base: TownStorybookHouseInteriorBounds,
  spot: TownStorybookHouseSpot,
  scaleFactor: number,
): TownStorybookHouseInteriorBounds {
  if (Math.abs(scaleFactor - 1) < 1e-4) return base;
  const sx = (v: number) => spot.x + (v - spot.x) * scaleFactor;
  const sz = (v: number) => spot.z + (v - spot.z) * scaleFactor;
  const sy = (v: number) => v * scaleFactor;
  return {
    houseId: base.houseId,
    minX: sx(base.minX),
    maxX: sx(base.maxX),
    minZ: sz(base.minZ),
    maxZ: sz(base.maxZ),
    floorY: sy(base.floorY),
    ceilingY: sy(base.ceilingY),
    spawnX: sx(base.spawnX),
    spawnZ: sz(base.spawnZ),
    rooms: base.rooms.map((r) => ({
      ...r,
      minX: sx(r.minX),
      maxX: sx(r.maxX),
      minZ: sz(r.minZ),
      maxZ: sz(r.maxZ),
      centerX: sx(r.centerX),
      centerZ: sz(r.centerZ),
      floorY: sy(r.floorY),
    })),
  };
}

export function findStorybookRoomAt(
  rooms: readonly StorybookHouseRoomZone[],
  x: number,
  z: number,
): StorybookHouseRoomZone | null {
  if (rooms.length === 0) return null;
  for (const room of rooms) {
    if (x >= room.minX - 0.15 && x <= room.maxX + 0.15 && z >= room.minZ - 0.15 && z <= room.maxZ + 0.15) {
      return room;
    }
  }
  let best = rooms[0];
  let bestDist = Infinity;
  for (const room of rooms) {
    const cx = Math.max(room.minX, Math.min(x, room.maxX));
    const cz = Math.max(room.minZ, Math.min(z, room.maxZ));
    const d = Math.hypot(x - cx, z - cz);
    if (d < bestDist) {
      bestDist = d;
      best = room;
    }
  }
  return best;
}

/**
 * Computes calibrated Rumah-Halo-style camera presets for any entered 3D Storybook GLB house:
 * - `interior` (Dalam): Cozy eye-level cartoon POV strictly INSIDE the active spacious room (no cramped overhead view!).
 * - `floorplan` (Denah): Elevated 3/4 open-roof dollhouse cutaway framing the full interior layout.
 * - `exterior` (Bentuk Rumah): Full 360° exterior architectural showcase of the storybook house.
 */
export function computeStorybookHouseCameraPreset(params: {
  spot: TownStorybookHouseSpot;
  bounds: TownStorybookHouseInteriorBounds;
  activeRoom: StorybookHouseRoomZone | null;
  playerX: number;
  playerZ: number;
  viewMode: StorybookHouseViewMode;
  azimuthRad: number;
  floorWorldY: number;
}): StorybookHouseCameraPreset {
  const {spot, bounds, activeRoom, playerX, playerZ, viewMode, azimuthRad, floorWorldY} = params;
  const outX = spot.entranceX - spot.x;
  const outZ = spot.entranceZ - spot.z;
  const outLen = Math.hypot(outX, outZ) || 1;
  const nx = outX / outLen;
  const nz = outZ / outLen;

  if (viewMode === 'floorplan') {
    const cx = (bounds.minX + bounds.maxX) * 0.5;
    const cz = (bounds.minZ + bounds.maxZ) * 0.5;
    const span = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ, 12);
    const camDist = Math.max(12.5, span * 0.78);
    const camHeight = Math.max(15.5, span * 0.96);
    return {
      target: [cx, floorWorldY + bounds.floorY + 1.2, cz],
      position: [
        cx + nx * camDist - nz * (camDist * 0.28),
        floorWorldY + bounds.floorY + camHeight,
        cz + nz * camDist + nx * (camDist * 0.28),
      ],
      fovDeg: 44,
      minDistance: 6.5,
      maxDistance: 46,
      minPolarAngle: 0.22,
      maxPolarAngle: Math.PI * 0.47,
    };
  }

  if (viewMode === 'exterior') {
    const cx = spot.x;
    const cz = spot.z;
    const span = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ, 14);
    const camDist = Math.max(18.5, span * 1.15);
    return {
      target: [cx, floorWorldY + bounds.floorY + 3.4, cz],
      position: [
        cx + nx * camDist - nz * (camDist * 0.45),
        floorWorldY + bounds.floorY + 9.2,
        cz + nz * camDist + nx * (camDist * 0.45),
      ],
      fovDeg: 43,
      minDistance: 9.5,
      maxDistance: 56,
      minPolarAngle: 0.2,
      maxPolarAngle: Math.PI * 0.48,
    };
  }

  // `interior` (Dalam) — Spacious Rumah-Halo-style eye-level camera strictly inside the active room
  const room = activeRoom ?? bounds.rooms[0];
  const wallPad = 0.28;
  const rMinX = room ? Math.min(room.centerX - 0.85, room.minX + wallPad) : bounds.minX + wallPad;
  const rMaxX = room ? Math.max(room.centerX + 0.85, room.maxX - wallPad) : bounds.maxX - wallPad;
  const rMinZ = room ? Math.min(room.centerZ - 0.85, room.minZ + wallPad) : bounds.minZ + wallPad;
  const rMaxZ = room ? Math.max(room.centerZ + 0.85, room.maxZ - wallPad) : bounds.maxZ - wallPad;

  const focusX = Math.max(rMinX + 0.2, Math.min(rMaxX - 0.2, playerX));
  const focusZ = Math.max(rMinZ + 0.2, Math.min(rMaxZ - 0.2, playerZ));

  // Aim along a welcoming 3/4 room diagonal so Depan frames two walls, doorways, and furniture in depth
  // instead of staring straight across a centered coffee table
  const worldAz = spot.facingYaw + azimuthRad + 0.52;
  const dx = Math.sin(worldAz);
  const dz = Math.cos(worldAz);

  // Ray-box intersection from (focusX, focusZ) to keep camera strictly inside the active room walls!
  let maxRay = 5.2;
  if (Math.abs(dx) > 1e-4) {
    const tx = dx > 0 ? (rMaxX - focusX) / dx : (rMinX - focusX) / dx;
    if (tx > 0) maxRay = Math.min(maxRay, tx);
  }
  if (Math.abs(dz) > 1e-4) {
    const tz = dz > 0 ? (rMaxZ - focusZ) / dz : (rMinZ - focusZ) / dz;
    if (tz > 0) maxRay = Math.min(maxRay, tz);
  }

  const camRadius = Math.max(2.15, Math.min(4.75, maxRay));
  const roomHeight = Math.max(3.4, bounds.ceilingY - bounds.floorY);
  const targetY = floorWorldY + bounds.floorY + 0.96;
  const camY = floorWorldY + bounds.floorY + Math.min(2.02, Math.max(1.76, roomHeight * 0.44));

  // Keep camera position safely inside the room box even if Popo stood close to a wall
  const camX = Math.max(rMinX, Math.min(rMaxX, focusX + dx * camRadius));
  const camZ = Math.max(rMinZ, Math.min(rMaxZ, focusZ + dz * camRadius));

  const roomSpan = Math.max(rMaxX - rMinX, rMaxZ - rMinZ, 4.0);
  return {
    target: [focusX, targetY, focusZ],
    position: [camX, camY, camZ],
    fovDeg: 58,
    minDistance: 1.35,
    maxDistance: Math.max(3.8, Math.min(5.6, roomSpan * 0.72)),
    minPolarAngle: 0.34,
    maxPolarAngle: Math.PI * 0.56,
  };
}

/**
 * Pure walking physics inside any entered 3D Storybook GLB house.
 * Moves smoothly at a cozy indoor pace and keeps Popo/Halo safely inside the interior floor bounds.
 */
export function resolveStorybookHouseInteriorStep(
  state: TownWalkState,
  input: TownWalkInput,
  dt: number,
  bounds: TownStorybookHouseInteriorBounds,
): TownWalkState {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  const mag = Math.hypot(input.moveX, input.moveZ);
  const hasInput = mag > 0.04;
  const normX = hasInput ? input.moveX / Math.max(1, mag) : 0;
  const normZ = hasInput ? input.moveZ / Math.max(1, mag) : 0;

  const maxSpeed = input.sprint ? 6.6 : 4.5;
  const targetVx = normX * maxSpeed;
  const targetVz = normZ * maxSpeed;

  const accel = hasInput ? 14.0 : 16.0;
  const blend = 1 - Math.exp(-accel * safeDt);
  let vx = state.vx + (targetVx - state.vx) * blend;
  let vz = state.vz + (targetVz - state.vz) * blend;

  const speed = Math.hypot(vx, vz);
  if (speed < 0.04 && !hasInput) {
    vx = 0;
    vz = 0;
  }

  const pad = 0.42;
  const loX = Math.min(bounds.minX + pad, bounds.spawnX);
  const hiX = Math.max(bounds.maxX - pad, bounds.spawnX);
  const loZ = Math.min(bounds.minZ + pad, bounds.spawnZ);
  const hiZ = Math.max(bounds.maxZ - pad, bounds.spawnZ);

  const nextX = Math.max(loX, Math.min(hiX, state.x + vx * safeDt));
  const nextZ = Math.max(loZ, Math.min(hiZ, state.z + vz * safeDt));

  const finalSpeed = Math.hypot(vx, vz);
  let nextYaw = state.yaw;
  if (finalSpeed > 0.22) {
    const targetYaw = Math.atan2(vx, vz);
    const turnBlend = 1 - Math.exp(-13.0 * safeDt);
    nextYaw = state.yaw + shortestAngleDelta(state.yaw, targetYaw) * turnBlend;
  }

  const isMoving = finalSpeed > 0.25;
  const walkCycle = isMoving
    ? (state.walkCycle + safeDt * (finalSpeed * 1.55)) % (Math.PI * 200)
    : state.walkCycle;

  return {
    x: nextX,
    z: nextZ,
    yaw: nextYaw,
    vx,
    vz,
    speed: finalSpeed,
    walkCycle,
    isMoving,
  };
}

/**
 * Enterable TownLandmarkDef entries for the 3 external GLB landmark buildings
 * (Pasar Pelabuhan Senja, Taman Dino Pelangi, Benteng Gunung Utara) so players
 * can walk up, trigger the entrance prompt (E), enter their multi-POV interiors,
 * and exit right back onto their respective exterior plazas.
 */
export const TOWN3D_GLB_LANDMARKS: readonly TownLandmarkDef[] = [
  (() => {
    const pin = getPinMeta('pin_sunset_harbor');
    return {
      id: TOWN3D_HARBOR_MARKET_SPOT.id,
      pinId: pin.id,
      label: pin.label,
      shortLabel: pin.shortLabel,
      district: pin.district,
      description: pin.description,
      accentHex: pin.accentHex,
      style: 'glb_harbor_market' as const,
      x: TOWN3D_HARBOR_MARKET_SPOT.x,
      z: TOWN3D_HARBOR_MARKET_SPOT.z,
      width: TOWN3D_HARBOR_MARKET_SPOT.width,
      depth: TOWN3D_HARBOR_MARKET_SPOT.depth,
      facingYaw: TOWN3D_HARBOR_MARKET_SPOT.facingYaw,
      entranceX: TOWN3D_HARBOR_MARKET_SPOT.entranceX,
      entranceZ: TOWN3D_HARBOR_MARKET_SPOT.entranceZ,
      roomIds: pin.roomIds,
    };
  })(),
  (() => {
    const pin = getPinMeta('pin_rainbow_dino');
    return {
      id: TOWN3D_DINO_PARK_SPOT.id,
      pinId: pin.id,
      label: pin.label,
      shortLabel: pin.shortLabel,
      district: pin.district,
      description: pin.description,
      accentHex: pin.accentHex,
      style: 'glb_dino_park' as const,
      x: TOWN3D_DINO_PARK_SPOT.x,
      z: TOWN3D_DINO_PARK_SPOT.z,
      width: TOWN3D_DINO_PARK_SPOT.width,
      depth: TOWN3D_DINO_PARK_SPOT.depth,
      facingYaw: TOWN3D_DINO_PARK_SPOT.facingYaw,
      entranceX: TOWN3D_DINO_PARK_SPOT.entranceX,
      entranceZ: TOWN3D_DINO_PARK_SPOT.entranceZ,
      roomIds: pin.roomIds,
    };
  })(),
  (() => {
    const pin = getPinMeta('pin_mountain_fortress');
    return {
      id: TOWN3D_FORTRESS_SPOT.id,
      pinId: pin.id,
      label: pin.label,
      shortLabel: pin.shortLabel,
      district: pin.district,
      description: pin.description,
      accentHex: pin.accentHex,
      style: 'glb_mountain_fortress' as const,
      x: TOWN3D_FORTRESS_SPOT.x,
      z: TOWN3D_FORTRESS_SPOT.z,
      width: TOWN3D_FORTRESS_SPOT.width,
      depth: TOWN3D_FORTRESS_SPOT.depth,
      facingYaw: TOWN3D_FORTRESS_SPOT.facingYaw,
      entranceX: TOWN3D_FORTRESS_SPOT.entranceX,
      entranceZ: TOWN3D_FORTRESS_SPOT.entranceZ,
      roomIds: pin.roomIds,
    };
  })(),
];

/** All 18 enterable 3D Town landmarks (15 procedural district buildings + 3 GLB landmark buildings) */
export const TOWN3D_ALL_ENTERABLE_LANDMARKS: readonly TownLandmarkDef[] = [
  ...TOWN3D_LANDMARKS,
  ...TOWN3D_GLB_LANDMARKS,
];

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Pure deterministic ground height evaluator for the 3D Town world.
 * Returns 0 on flat Kota Halo roads/parks, smoothly climbs the 2-leg scenic mountain route
 * (0 -> 3.5m -> 7.0m), and rests flush on the Benteng Gunung Utara hilltop plateau (7.0m).
 */
export function getTownGroundHeightAt(x: number, z: number): number {
  const h = TOWN3D_FORTRESS_HILL;
  let y = 0;

  // 1) Natural circular hillside mound under Benteng Gunung Utara
  const hillDist = Math.hypot(x - h.centerX, z - h.centerZ);
  if (hillDist <= h.summitRadius) {
    y = Math.max(y, h.summitY);
  } else if (hillDist < h.baseRadius) {
    const t = (h.baseRadius - hillDist) / (h.baseRadius - h.summitRadius);
    y = Math.max(y, h.summitY * smoothstep01(t));
  }

  // 2) Summit Forecourt flat stone plaza (y = 7.0)
  const sf = h.summitForecourt;
  if (x >= sf.minX && x <= sf.maxX && z >= sf.minZ && z <= sf.maxZ) {
    y = Math.max(y, h.summitY);
  }

  // 3) Leg 2 uphill road (Northbound along x = -11.0, z = -46.5 -> -57.5, y = 3.5 -> 7.0)
  const l2 = h.leg2;
  if (Math.abs(x - l2.x) <= l2.halfWidth + 0.35 && z <= l2.startZ && z >= l2.endZ) {
    const t = (l2.startZ - z) / (l2.startZ - l2.endZ);
    const rampY = h.midY + (h.summitY - h.midY) * Math.max(0, Math.min(1, t));
    y = Math.max(y, rampY);
  }

  // 4) Mid-Hill Overlook flat switchback terrace (y = 3.5)
  const ml = h.midLanding;
  if (x >= ml.minX && x <= ml.maxX && z >= ml.minZ && z <= ml.maxZ) {
    y = Math.max(y, h.midY);
  }

  // 5) Leg 1 uphill road (Westbound along z = -43.5, x = 7.0 -> -8.0, y = 0 -> 3.5)
  const l1 = h.leg1;
  if (Math.abs(z - l1.z) <= l1.halfWidth + 0.35 && x <= l1.startX && x >= l1.endX) {
    const t = (l1.startX - x) / (l1.startX - l1.endX);
    const rampY = h.midY * Math.max(0, Math.min(1, t));
    y = Math.max(y, rampY);
  }

  return y;
}

export function getTownColliders(
  landmarks: readonly TownLandmarkDef[] = TOWN3D_LANDMARKS,
): TownColliderBox[] {
  const boxes: TownColliderBox[] = [
    TOWN3D_FOUNTAIN_COLLIDER,
    TOWN3D_HARBOR_MARKET_COLLIDER,
    TOWN3D_DINO_PARK_COLLIDER,
    TOWN3D_FORTRESS_COLLIDER,
    ...TOWN3D_MARKET_STALL_COLLIDERS,
    ...TOWN3D_STORYBOOK_HOUSE_COLLIDERS,
  ];
  for (const lm of landmarks) {
    const hw = lm.width * 0.5;
    const hd = lm.depth * 0.5;
    boxes.push({
      id: lm.id,
      minX: lm.x - hw,
      maxX: lm.x + hw,
      minZ: lm.z - hd,
      maxZ: lm.z + hd,
    });
  }
  return boxes;
}

export function shortestAngleDelta(fromRad: number, toRad: number): number {
  let diff = ((toRad - fromRad + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Pure circle-vs-AABB collision & open-world walking physics step.
 * Smoothly accelerates, turns character toward velocity, slides along building walls,
 * and keeps the character cleanly inside the sunlit coastal island perimeter.
 */
export function resolveTownWalkStep(
  state: TownWalkState,
  input: TownWalkInput,
  dt: number,
  colliders: readonly TownColliderBox[] = getTownColliders(),
  worldRadius = TOWN3D_WORLD_RADIUS,
): TownWalkState {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  const mag = Math.hypot(input.moveX, input.moveZ);
  const hasInput = mag > 0.04;
  const normX = hasInput ? input.moveX / Math.max(1, mag) : 0;
  const normZ = hasInput ? input.moveZ / Math.max(1, mag) : 0;

  const maxSpeed = input.sprint ? 12.2 : 7.6;
  const targetVx = normX * maxSpeed;
  const targetVz = normZ * maxSpeed;

  const accel = hasInput ? 12.5 : 14.0;
  const blend = 1 - Math.exp(-accel * safeDt);
  let vx = state.vx + (targetVx - state.vx) * blend;
  let vz = state.vz + (targetVz - state.vz) * blend;

  const speed = Math.hypot(vx, vz);
  if (speed < 0.04 && !hasInput) {
    vx = 0;
    vz = 0;
  }

  let nextX = state.x + vx * safeDt;
  let nextZ = state.z + vz * safeDt;

  // Circle-vs-AABB sliding collision against all buildings and central fountain
  const playerRadius = 0.85;
  for (let pass = 0; pass < 2; pass++) {
    for (const box of colliders) {
      const closestX = Math.max(box.minX, Math.min(nextX, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(nextZ, box.maxZ));
      const dx = nextX - closestX;
      const dz = nextZ - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < playerRadius * playerRadius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = playerRadius - dist;
          nextX += (dx / dist) * push;
          nextZ += (dz / dist) * push;
        } else {
          // Inside box fallback: push out along nearest face
          const penLeft = Math.abs(nextX - box.minX);
          const penRight = Math.abs(box.maxX - nextX);
          const penTop = Math.abs(nextZ - box.minZ);
          const penBottom = Math.abs(box.maxZ - nextZ);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) nextX = box.minX - playerRadius;
          else if (minPen === penRight) nextX = box.maxX + playerRadius;
          else if (minPen === penTop) nextZ = box.minZ - playerRadius;
          else nextZ = box.maxZ + playerRadius;
        }
      }
    }
  }

  // Keep player cleanly inside playable coastal town island radius
  const radialDist = Math.hypot(nextX, nextZ);
  if (radialDist > worldRadius) {
    const scale = worldRadius / radialDist;
    nextX *= scale;
    nextZ *= scale;
  }

  const finalSpeed = Math.hypot(vx, vz);
  let nextYaw = state.yaw;
  if (finalSpeed > 0.25) {
    // In Halo Stage, character rig faces +Z when rotation.y = 0, so atan2(vx, vz) aligns front with travel vector
    const targetYaw = Math.atan2(vx, vz);
    const turnBlend = 1 - Math.exp(-12.0 * safeDt);
    nextYaw = state.yaw + shortestAngleDelta(state.yaw, targetYaw) * turnBlend;
  }

  const isMoving = finalSpeed > 0.3;
  const walkCycle = isMoving ? (state.walkCycle + safeDt * (finalSpeed * 1.45)) % (Math.PI * 200) : state.walkCycle;

  return {
    x: nextX,
    z: nextZ,
    yaw: nextYaw,
    vx,
    vz,
    speed: finalSpeed,
    walkCycle,
    isMoving,
  };
}

export interface NearbyTownLandmark {
  landmark: TownLandmarkDef;
  distance: number;
}

export function findNearbyTownLandmark(
  x: number,
  z: number,
  landmarks: readonly TownLandmarkDef[] = TOWN3D_ALL_ENTERABLE_LANDMARKS,
  maxDistance = 6.2,
): NearbyTownLandmark | null {
  let best: NearbyTownLandmark | null = null;
  for (const lm of landmarks) {
    const dist = Math.hypot(x - lm.entranceX, z - lm.entranceZ);
    if (dist <= maxDistance && (!best || dist < best.distance)) {
      best = {landmark: lm, distance: dist};
    }
  }
  return best;
}

export function getTownLandmarkForRoomId(
  roomId: RoomPlateId,
  landmarks: readonly TownLandmarkDef[] = TOWN3D_ALL_ENTERABLE_LANDMARKS,
): TownLandmarkDef | null {
  return landmarks.find((lm) => lm.roomIds.includes(roomId)) ?? null;
}

export function getTownSpawnForRoomId(
  roomId: RoomPlateId,
  landmarks: readonly TownLandmarkDef[] = TOWN3D_ALL_ENTERABLE_LANDMARKS,
): {x: number; z: number; yaw: number; landmark: TownLandmarkDef | null} {
  const lm = getTownLandmarkForRoomId(roomId, landmarks);
  if (!lm) {
    return {...TOWN3D_SPAWN, landmark: null};
  }
  // Place player right on the welcoming sidewalk pad facing outward away from the building
  const outX = lm.entranceX - lm.x;
  const outZ = lm.entranceZ - lm.z;
  const yaw = Math.hypot(outX, outZ) > 0.1 ? Math.atan2(outX, outZ) : lm.facingYaw;
  return {
    x: lm.entranceX,
    z: lm.entranceZ,
    yaw,
    landmark: lm,
  };
}

export function getTownDistrictLabelAt(
  x: number,
  z: number,
  landmarks: readonly TownLandmarkDef[] = TOWN3D_LANDMARKS,
): string {
  const harborDist = Math.hypot(
    x - TOWN3D_HARBOR_MARKET_SPOT.entranceX,
    z - TOWN3D_HARBOR_MARKET_SPOT.entranceZ,
  );
  if (harborDist <= 12.5) return 'Pasar Pelabuhan Senja · Dermaga';
  const dinoDist = Math.hypot(
    x - TOWN3D_DINO_PARK_SPOT.entranceX,
    z - TOWN3D_DINO_PARK_SPOT.entranceZ,
  );
  const dinoCenterDist = Math.hypot(
    x - TOWN3D_DINO_PARK_SPOT.x,
    z - TOWN3D_DINO_PARK_SPOT.z,
  );
  if (x >= 13.0 && (dinoDist <= 11.0 || dinoCenterDist <= 17.5)) {
    return 'Taman Dino Pelangi · Utara';
  }
  const groundY = getTownGroundHeightAt(x, z);
  const fortressDist = Math.hypot(
    x - TOWN3D_FORTRESS_SPOT.entranceX,
    z - TOWN3D_FORTRESS_SPOT.entranceZ,
  );
  const fortressCenterDist = Math.hypot(
    x - TOWN3D_FORTRESS_SPOT.x,
    z - TOWN3D_FORTRESS_SPOT.z,
  );
  if (groundY >= 6.0 || fortressDist <= 10.5 || fortressCenterDist <= 16.5) {
    return 'Benteng Gunung Utara · Puncak Bukit';
  }
  if (groundY >= 0.35) {
    return 'Jalur Bukit · Menuju Benteng';
  }
  const near = findNearbyTownLandmark(x, z, landmarks, 9.5);
  if (near) return near.landmark.label;
  let nearestStoryHouse: {spot: TownStorybookHouseSpot; dist: number} | null = null;
  for (const spot of TOWN3D_STORYBOOK_HOUSE_SPOTS) {
    const d = Math.min(
      Math.hypot(x - spot.entranceX, z - spot.entranceZ),
      Math.hypot(x - spot.x, z - spot.z),
    );
    if (d <= 5.6 && (!nearestStoryHouse || d < nearestStoryHouse.dist)) {
      nearestStoryHouse = {spot, dist: d};
    }
  }
  if (nearestStoryHouse) {
    return `${nearestStoryHouse.spot.label} · ${nearestStoryHouse.spot.neighborhoodLabel}`;
  }
  if (z < -38) return 'Jalur Keluar Kota · Utara';
  if (z > 40) return 'Jembatan Pesisir · Selatan';
  if (x < -42) return 'Jalur Bukit Cemara · Barat';
  if (x > 44) return 'Jalur Lembah Timur · Keluar Kota';
  if (Math.hypot(x, z + 3) < 11) return 'Alun-Alun Kota Halo';
  if (z < -12) return 'Kawasan Bukit & Perumahan';
  if (x > 22 && z > 16) return 'Pesisir Pantai & Wisata';
  if (z > 14) return 'Taman Rekreasi Selatan';
  return 'Jalan Raya Kota Halo';
}
