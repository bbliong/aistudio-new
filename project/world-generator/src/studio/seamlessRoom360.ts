import * as THREE from 'three';
import {ROOM_PLATES, RoomPlateId} from './catalog';
import {getRoomPovs, RoomPovId} from './roomPovs';
import {getOrbitEnclosureTheme, OutdoorPanoramaKind} from './roomEnclosureTextures';

export type SeamlessWallId = 'north' | 'east' | 'south' | 'west';

export const SEAMLESS_WALL_ORDER: readonly SeamlessWallId[] = [
  'north',
  'east',
  'south',
  'west',
] as const;

export interface SeamlessWallCropRect {
  /** Normalized left edge [0..1] */
  u0: number;
  /** Normalized top edge [0..1] */
  v0: number;
  /** Normalized right edge [0..1] */
  u1: number;
  /** Normalized bottom edge [0..1] */
  v1: number;
}

export interface SeamlessWallSource {
  wallId: SeamlessWallId;
  url: string;
  crop: SeamlessWallCropRect;
  flipX?: boolean;
  /** Optional flush floor baseboard strip (used to hide any perspective floor edge) */
  baseboardHex?: string;
  /** Optional top ceiling crown molding color */
  crownHex?: string;
  /** True when the wall comes from dedicated flat-elevation 360° connected art */
  isDedicatedElevation: boolean;
  /** True when crop.v1 should be refined automatically by pixel horizon detection */
  autoDetectFloorLine?: boolean;
  /** Optional unobstructed wallpaper/stripe sample on the same image for seamless 1:1 mirror-tiled padding */
  stripeTileCrop?: SeamlessWallCropRect;
  /**
   * Optional cleanup for flat orthographic elevations drawn on white paper margins at the bottom:
   * flood-fills outer white floor cutout behind foreground furniture feet and aligns the cream baseboard flush.
   */
  whiteCutoutCleanup?: {
    /** Unified baseboard height in canvas pixels (matched across all 4 room corners) */
    baseboardHeightPx: number;
    /** Normalized source-image V band of an elevated baseboard to erase in open wall gaps */
    elevatedBaseboardV?: {top: number; bottom: number};
    /** True when the image already has a bottom-aligned baseboard and only needs the thin white margin below it filled */
    extendExistingBaseboardOnly?: boolean;
  };
}

export interface Seamless360RoomGeometry {
  width: number;
  depth: number;
  height: number;
  halfW: number;
  halfD: number;
  floorY: number;
  wallCenterY: number;
  ceilingY: number;
  outdoorRadius: number;
  outdoorHeight: number;
  outdoorCenterY: number;
  fovDeg: number;
  defaultRadius: number;
  minDistance: number;
  maxDistance: number;
  targetY: number;
  cameraY: number;
}

/**
 * Dedicated seamlessly connected flat-elevation wall packs for flagship rooms and
 * newly illustrated 360° wall sheets (eliminating every plain SVG placeholder room).
 */
export const SEAMLESS_360_FLAGSHIP_ROOMS: Partial<
  Record<RoomPlateId, Record<SeamlessWallId, SeamlessWallSource>>
> = {
  living_stairs: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/pano_living_north_1797742348666.jpg',
      crop: {u0: 0.21, v0: 0.098, u1: 0.952, v1: 0.686},
      baseboardHex: '#e3a566',
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/pano_living_east_1797742351987.jpg',
      crop: {u0: 0.068, v0: 0.064, u1: 0.932, v1: 0.916},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/pano_living_south_1797742352984.jpg',
      crop: {u0: 0.064, v0: 0.072, u1: 0.936, v1: 0.818},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/pano_living_west_1797742355752.jpg',
      crop: {u0: 0.1, v0: 0.064, u1: 0.9, v1: 0.822},
      isDedicatedElevation: true,
    },
  },
  school_classroom: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/school_classroom_clean_plate_1797596608639.jpg',
      crop: {u0: 0.175, v0: 0.074, u1: 0.819, v1: 0.674},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/school_classroom_pov_side_1797657966230.jpg',
      crop: {u0: 0.175, v0: 0.074, u1: 0.819, v1: 0.674},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/school_classroom_pov_reverse_1797657963301.jpg',
      crop: {u0: 0.175, v0: 0.074, u1: 0.819, v1: 0.674},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/school_classroom_pov_corner_1797657966878.jpg',
      crop: {u0: 0.175, v0: 0.074, u1: 0.819, v1: 0.674},
      isDedicatedElevation: true,
    },
  },
  hospital_room: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/hospital_room_clean_plate_1797596609611.jpg',
      crop: {u0: 0.192, v0: 0.005, u1: 0.874, v1: 0.702},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/hospital_room_pov_side_1797661724460.jpg',
      crop: {u0: 0.162, v0: 0.005, u1: 0.902, v1: 0.702},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/hospital_room_pov_reverse_1797661722644.jpg',
      crop: {u0: 0.192, v0: 0.005, u1: 0.766, v1: 0.702},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/hospital_room_pov_side_1797661724460.jpg',
      crop: {u0: 0.162, v0: 0.005, u1: 0.902, v1: 0.702},
      flipX: true,
      isDedicatedElevation: true,
    },
  },
  kitchen_sunny: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/kitchen_sunny_clean_plate_1797565045034.jpg',
      crop: {u0: 0.184, v0: 0.096, u1: 0.858, v1: 0.732},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/kitchen_sunny_pov_reverse_1797651177745.jpg',
      crop: {u0: 0.116, v0: 0.025, u1: 0.838, v1: 0.805},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/kitchen_sunny_pov_reverse_1797651177745.jpg',
      crop: {u0: 0.116, v0: 0.025, u1: 0.838, v1: 0.805},
      flipX: true,
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/kitchen_sunny_clean_plate_1797565045034.jpg',
      crop: {u0: 0.184, v0: 0.096, u1: 0.858, v1: 0.732},
      flipX: true,
      isDedicatedElevation: true,
    },
  },
  living_sofa: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/living_sofa_pastel_halo_1797648212268.jpg',
      crop: {u0: 0.056, v0: 0.005, u1: 0.964, v1: 0.715},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/living_sofa_pov_side_1797661718816.jpg',
      crop: {u0: 0.068, v0: 0.005, u1: 0.816, v1: 0.715},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/living_sofa_pov_reverse_1797661719109.jpg',
      crop: {u0: 0.056, v0: 0.005, u1: 0.962, v1: 0.715},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/living_sofa_pov_side_1797661718816.jpg',
      crop: {u0: 0.068, v0: 0.005, u1: 0.816, v1: 0.715},
      flipX: true,
      isDedicatedElevation: true,
    },
  },
  fire_station: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/fire_station_clean_plate_1797596610884.jpg',
      crop: {u0: 0.278, v0: 0.072, u1: 0.796, v1: 0.622},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/fire_station_pov_side_1797661765477.jpg',
      crop: {u0: 0.256, v0: 0.106, u1: 0.858, v1: 0.628},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/fire_station_pov_reverse_1797661765265.jpg',
      crop: {u0: 0.266, v0: 0.106, u1: 0.832, v1: 0.628},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/fire_station_pov_side_1797661765477.jpg',
      crop: {u0: 0.256, v0: 0.106, u1: 0.858, v1: 0.628},
      flipX: true,
      isDedicatedElevation: true,
    },
  },
  police_station: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/police_station_clean_plate_1797604789932.jpg',
      crop: {u0: 0.124, v0: 0.092, u1: 0.496, v1: 0.667},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/police_station_pov_side_1797661768976.jpg',
      crop: {u0: 0.306, v0: 0.092, u1: 0.602, v1: 0.667},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/police_station_pov_reverse_1797661768931.jpg',
      crop: {u0: 0.145, v0: 0.092, u1: 0.725, v1: 0.667},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/police_station_pov_side_1797661768976.jpg',
      crop: {u0: 0.306, v0: 0.092, u1: 0.602, v1: 0.667},
      flipX: true,
      isDedicatedElevation: true,
    },
  },
  bedroom_cozy: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/pano_bedroom_half_a_1797742355843.jpg',
      crop: {u0: 0.098, v0: 0.078, u1: 0.494, v1: 0.916},
      stripeTileCrop: {u0: 0.01, v0: 0.078, u1: 0.088, v1: 0.916},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/pano_bedroom_half_a_1797742355843.jpg',
      crop: {u0: 0.496, v0: 0.078, u1: 0.903, v1: 0.916},
      stripeTileCrop: {u0: 0.01, v0: 0.078, u1: 0.088, v1: 0.916},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/pano_bedroom_half_b_1797742356633.jpg',
      crop: {u0: 0.088, v0: 0.058, u1: 0.48, v1: 0.95},
      stripeTileCrop: {u0: 0.008, v0: 0.058, u1: 0.084, v1: 0.95},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/pano_bedroom_half_b_1797742356633.jpg',
      crop: {u0: 0.488, v0: 0.058, u1: 0.91, v1: 0.95},
      stripeTileCrop: {u0: 0.008, v0: 0.058, u1: 0.084, v1: 0.95},
      isDedicatedElevation: true,
    },
  },
  naoki_bedroom: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/pano_naoki_north_1797845588083.jpg',
      crop: {u0: 0.004, v0: 0.075, u1: 0.996, v1: 0.934},
      isDedicatedElevation: true,
      autoDetectFloorLine: false,
      whiteCutoutCleanup: {
        baseboardHeightPx: 38,
        extendExistingBaseboardOnly: true,
      },
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/pano_naoki_east_1797845593064.jpg',
      crop: {u0: 0.004, v0: 0.070, u1: 0.996, v1: 0.948},
      isDedicatedElevation: true,
      autoDetectFloorLine: false,
      whiteCutoutCleanup: {
        baseboardHeightPx: 38,
        elevatedBaseboardV: {top: 0.774, bottom: 0.834},
      },
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/pano_naoki_south_1797845591356.jpg',
      crop: {u0: 0.088, v0: 0.060, u1: 0.916, v1: 0.956},
      isDedicatedElevation: true,
      autoDetectFloorLine: false,
      whiteCutoutCleanup: {
        baseboardHeightPx: 38,
        elevatedBaseboardV: {top: 0.760, bottom: 0.824},
      },
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/pano_naoki_west_1797845593042.jpg',
      crop: {u0: 0.004, v0: 0.018, u1: 0.996, v1: 0.944},
      isDedicatedElevation: true,
      autoDetectFloorLine: false,
      whiteCutoutCleanup: {
        baseboardHeightPx: 38,
        extendExistingBaseboardOnly: true,
      },
    },
  },
  bathroom_pastel: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/bathroom_pastel_clean_plate_1797565045889.jpg',
      crop: {u0: 0.275, v0: 0.178, u1: 0.725, v1: 0.742},
      stripeTileCrop: {u0: 0.285, v0: 0.178, u1: 0.445, v1: 0.742},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/bathroom_pastel_pov_side_1797661717922.jpg',
      crop: {u0: 0.275, v0: 0.178, u1: 0.725, v1: 0.742},
      stripeTileCrop: {u0: 0.278, v0: 0.178, u1: 0.4, v1: 0.742},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/bathroom_pastel_pov_reverse_1797661716285.jpg',
      crop: {u0: 0.275, v0: 0.178, u1: 0.725, v1: 0.742},
      stripeTileCrop: {u0: 0.278, v0: 0.178, u1: 0.365, v1: 0.742},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/bathroom_pastel_pov_side_1797661717922.jpg',
      crop: {u0: 0.275, v0: 0.178, u1: 0.725, v1: 0.742},
      stripeTileCrop: {u0: 0.278, v0: 0.178, u1: 0.4, v1: 0.742},
      flipX: true,
      isDedicatedElevation: true,
    },
  },
  supermarket_mart: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/supermarket_mart_clean_plate_1797604788534.jpg',
      crop: {u0: 0.252, v0: 0.13, u1: 0.87, v1: 0.59},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/supermarket_mart_pov_reverse_1797661776423.jpg',
      crop: {u0: 0.242, v0: 0.205, u1: 0.865, v1: 0.668},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/supermarket_mart_pov_reverse_1797661776423.jpg',
      crop: {u0: 0.242, v0: 0.205, u1: 0.865, v1: 0.668},
      flipX: true,
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/supermarket_mart_pov_reverse_1797661776423.jpg',
      crop: {u0: 0.242, v0: 0.205, u1: 0.865, v1: 0.668},
      isDedicatedElevation: true,
    },
  },
  gym_pastel: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/gym_pastel_clean_plate_1797577542425.jpg',
      crop: {u0: 0.162, v0: 0.096, u1: 0.858, v1: 0.664},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/gym_pastel_pov_corner_1797661813690.jpg',
      crop: {u0: 0.562, v0: 0.096, u1: 0.988, v1: 0.664},
      stripeTileCrop: {u0: 0.57, v0: 0.096, u1: 0.675, v1: 0.664},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/gym_pastel_pov_reverse_1797661812783.jpg',
      crop: {u0: 0.162, v0: 0.096, u1: 0.856, v1: 0.664},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/gym_pastel_pov_corner_1797661813690.jpg',
      crop: {u0: 0.562, v0: 0.096, u1: 0.988, v1: 0.664},
      stripeTileCrop: {u0: 0.57, v0: 0.096, u1: 0.675, v1: 0.664},
      flipX: true,
      isDedicatedElevation: true,
    },
  },
  house_treehouse: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/house_treehouse_pastel_1797648213813.jpg',
      crop: {u0: 0.172, v0: 0.055, u1: 0.828, v1: 0.732},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/house_treehouse_pov_side_1797661864947.jpg',
      crop: {u0: 0.21, v0: 0.055, u1: 0.835, v1: 0.732},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/house_treehouse_pov_reverse_1797661863062.jpg',
      crop: {u0: 0.165, v0: 0.055, u1: 0.835, v1: 0.732},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/house_treehouse_pastel_1797648213813.jpg',
      crop: {u0: 0.172, v0: 0.055, u1: 0.828, v1: 0.732},
      flipX: true,
      isDedicatedElevation: true,
    },
  },
  candy_bakery: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/candy_bakery_front_1797698770242.jpg',
      crop: {u0: 0.04, v0: 0.03, u1: 0.96, v1: 0.78},
      baseboardHex: '#f6e7d8',
      crownHex: '#fff9f2',
      isDedicatedElevation: true,
      autoDetectFloorLine: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/pano_candy_bakery_walls_1797782550046.jpg',
      crop: {u0: 0.132, v0: 0.145, u1: 0.398, v1: 0.812},
      baseboardHex: '#f6e7d8',
      crownHex: '#fff9f2',
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/pano_candy_bakery_walls_1797782550046.jpg',
      crop: {u0: 0.398, v0: 0.145, u1: 0.665, v1: 0.812},
      baseboardHex: '#f6e7d8',
      crownHex: '#fff9f2',
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/pano_candy_bakery_walls_1797782550046.jpg',
      crop: {u0: 0.665, v0: 0.145, u1: 0.878, v1: 0.812},
      baseboardHex: '#f6e7d8',
      crownHex: '#fff9f2',
      isDedicatedElevation: true,
    },
  },
  playroom_toys: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/playroom_toys_front_1797698765926.jpg',
      crop: {u0: 0.08, v0: 0.04, u1: 0.92, v1: 0.76},
      baseboardHex: '#e7be84',
      crownHex: '#f7dfba',
      isDedicatedElevation: true,
      autoDetectFloorLine: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/pano_playroom_toys_walls_1797782553030.jpg',
      crop: {u0: 0.015, v0: 0.19, u1: 0.355, v1: 0.805},
      baseboardHex: '#e7be84',
      crownHex: '#f7dfba',
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/pano_playroom_toys_walls_1797782553030.jpg',
      crop: {u0: 0.31, v0: 0.142, u1: 0.742, v1: 0.715},
      baseboardHex: '#e7be84',
      crownHex: '#f7dfba',
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/pano_playroom_toys_walls_1797782553030.jpg',
      crop: {u0: 0.735, v0: 0.142, u1: 0.992, v1: 0.79},
      baseboardHex: '#e7be84',
      crownHex: '#f7dfba',
      isDedicatedElevation: true,
    },
  },
  pet_shop: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/pet_shop_front_1797698766274.jpg',
      crop: {u0: 0.08, v0: 0.04, u1: 0.92, v1: 0.78},
      baseboardHex: '#e3b278',
      crownHex: '#bde0cc',
      isDedicatedElevation: true,
      autoDetectFloorLine: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/pano_pet_shop_walls_1797782555221.jpg',
      crop: {u0: 0.21, v0: 0.095, u1: 0.608, v1: 0.892},
      baseboardHex: '#e3b278',
      crownHex: '#bde0cc',
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/pano_pet_shop_walls_1797782555221.jpg',
      crop: {u0: 0.608, v0: 0.095, u1: 0.878, v1: 0.892},
      baseboardHex: '#e3b278',
      crownHex: '#bde0cc',
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/pano_pet_shop_walls_1797782555221.jpg',
      crop: {u0: 0.01, v0: 0.16, u1: 0.21, v1: 0.865},
      baseboardHex: '#e3b278',
      crownHex: '#bde0cc',
      isDedicatedElevation: true,
    },
  },
  amusement_park: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/amusement_park_front_1797698765552.jpg',
      crop: {u0: 0.02, v0: 0.015, u1: 0.98, v1: 0.78},
      isDedicatedElevation: true,
      autoDetectFloorLine: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/pano_amusement_park_walls_1797782554774.jpg',
      crop: {u0: 0.0, v0: 0.01, u1: 1.0, v1: 0.815},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/pano_amusement_park_walls_1797782554774.jpg',
      crop: {u0: 0.0, v0: 0.01, u1: 1.0, v1: 0.815},
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/amusement_park_front_1797698765552.jpg',
      crop: {u0: 0.02, v0: 0.015, u1: 0.98, v1: 0.78},
      isDedicatedElevation: true,
      autoDetectFloorLine: true,
    },
  },
  space_planetarium: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/space_planetarium_front_1797698769541.jpg',
      crop: {u0: 0.06, v0: 0.03, u1: 0.94, v1: 0.78},
      baseboardHex: '#b9936d',
      crownHex: '#7d88ba',
      isDedicatedElevation: true,
      autoDetectFloorLine: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/pano_space_planetarium_walls_1797782559754.jpg',
      crop: {u0: 0.0, v0: 0.0, u1: 0.288, v1: 0.945},
      baseboardHex: '#b9936d',
      crownHex: '#7d88ba',
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/pano_space_planetarium_walls_1797782559754.jpg',
      crop: {u0: 0.288, v0: 0.0, u1: 0.724, v1: 0.945},
      baseboardHex: '#b9936d',
      crownHex: '#7d88ba',
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/pano_space_planetarium_walls_1797782559754.jpg',
      crop: {u0: 0.724, v0: 0.0, u1: 1.0, v1: 0.945},
      baseboardHex: '#b9936d',
      crownHex: '#7d88ba',
      isDedicatedElevation: true,
    },
  },
  art_atelier: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/art_atelier_front_1797698767366.jpg',
      crop: {u0: 0.08, v0: 0.04, u1: 0.92, v1: 0.76},
      baseboardHex: '#d59d67',
      crownHex: '#c69362',
      isDedicatedElevation: true,
      autoDetectFloorLine: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/pano_art_atelier_walls_1797782559525.jpg',
      crop: {u0: 0.13, v0: 0.045, u1: 0.388, v1: 0.736},
      baseboardHex: '#d59d67',
      crownHex: '#c69362',
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/pano_art_atelier_walls_1797782559525.jpg',
      crop: {u0: 0.388, v0: 0.045, u1: 0.618, v1: 0.736},
      baseboardHex: '#d59d67',
      crownHex: '#c69362',
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/pano_art_atelier_walls_1797782559525.jpg',
      crop: {u0: 0.618, v0: 0.045, u1: 0.872, v1: 0.736},
      baseboardHex: '#d59d67',
      crownHex: '#c69362',
      isDedicatedElevation: true,
    },
  },
  rainbow_dino_interior: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/rainbow_dino_arena_front_1798001189383.jpg',
      crop: {u0: 0.06, v0: 0.04, u1: 0.94, v1: 0.76},
      baseboardHex: '#ffde3b',
      crownHex: '#9edbf9',
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/rainbow_dino_arena_reverse_1798001189175.jpg',
      crop: {u0: 0.06, v0: 0.04, u1: 0.94, v1: 0.76},
      baseboardHex: '#ffde3b',
      crownHex: '#9edbf9',
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/rainbow_dino_arena_reverse_1798001189175.jpg',
      crop: {u0: 0.06, v0: 0.04, u1: 0.94, v1: 0.76},
      flipX: true,
      baseboardHex: '#ffde3b',
      crownHex: '#9edbf9',
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/rainbow_dino_arena_front_1798001189383.jpg',
      crop: {u0: 0.06, v0: 0.04, u1: 0.94, v1: 0.76},
      flipX: true,
      baseboardHex: '#ffde3b',
      crownHex: '#9edbf9',
      isDedicatedElevation: true,
    },
  },
  mountain_fortress_interior: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/mountain_fortress_interior_front_1797997764171.jpg',
      crop: {u0: 0.06, v0: 0.04, u1: 0.94, v1: 0.76},
      baseboardHex: '#7d6b58',
      crownHex: '#9c8b78',
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/mountain_fortress_interior_reverse_1797997766268.jpg',
      crop: {u0: 0.06, v0: 0.04, u1: 0.94, v1: 0.76},
      baseboardHex: '#7d6b58',
      crownHex: '#9c8b78',
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/mountain_fortress_interior_reverse_1797997766268.jpg',
      crop: {u0: 0.06, v0: 0.04, u1: 0.94, v1: 0.76},
      flipX: true,
      baseboardHex: '#7d6b58',
      crownHex: '#9c8b78',
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/mountain_fortress_interior_front_1797997764171.jpg',
      crop: {u0: 0.06, v0: 0.04, u1: 0.94, v1: 0.76},
      flipX: true,
      baseboardHex: '#7d6b58',
      crownHex: '#9c8b78',
      isDedicatedElevation: true,
    },
  },
  sunset_harbor_interior: {
    north: {
      wallId: 'north',
      url: '/src/assets/images/sunset_harbor_interior_front_1797997767955.jpg',
      crop: {u0: 0.03, v0: 0.02, u1: 0.97, v1: 0.78},
      isDedicatedElevation: true,
    },
    east: {
      wallId: 'east',
      url: '/src/assets/images/sunset_harbor_interior_reverse_1797997767153.jpg',
      crop: {u0: 0.03, v0: 0.02, u1: 0.97, v1: 0.78},
      isDedicatedElevation: true,
    },
    south: {
      wallId: 'south',
      url: '/src/assets/images/sunset_harbor_interior_reverse_1797997767153.jpg',
      crop: {u0: 0.03, v0: 0.02, u1: 0.97, v1: 0.78},
      flipX: true,
      isDedicatedElevation: true,
    },
    west: {
      wallId: 'west',
      url: '/src/assets/images/sunset_harbor_interior_front_1797997767955.jpg',
      crop: {u0: 0.03, v0: 0.02, u1: 0.97, v1: 0.78},
      flipX: true,
      isDedicatedElevation: true,
    },
  },
};

export function hasDedicatedSeamless360Walls(roomId: RoomPlateId): boolean {
  return Boolean(SEAMLESS_360_FLAGSHIP_ROOMS[roomId]);
}

/**
 * True when a room uses dedicated sliced wallpaper panels (`bedroom_cozy`, `candy_bakery`, etc.)
 * whose portrait/narrow slices must be aspect-locked at 1:1 onto the room's matching continuous
 * wallpaper base rather than stretched full-bleed.
 */
export function isSlicedWallpaperSheetRoom(roomId: RoomPlateId): boolean {
  return (
    roomId === 'candy_bakery' ||
    roomId === 'playroom_toys' ||
    roomId === 'pet_shop' ||
    roomId === 'space_planetarium' ||
    roomId === 'art_atelier'
  );
}

export function isFullSeamlessElevationRoom(roomId: RoomPlateId): boolean {
  // Full-width flat elevation rooms whose 4 walls align crisply edge-to-edge without slicing
  return (
    roomId === 'living_stairs' ||
    roomId === 'school_classroom' ||
    roomId === 'hospital_room' ||
    roomId === 'kitchen_sunny' ||
    roomId === 'living_sofa' ||
    roomId === 'fire_station' ||
    roomId === 'police_station' ||
    roomId === 'bedroom_cozy' ||
    roomId === 'naoki_bedroom' ||
    roomId === 'bathroom_pastel' ||
    roomId === 'supermarket_mart' ||
    roomId === 'gym_pastel' ||
    roomId === 'house_treehouse'
  );
}

function hexNumberToCss(hex: number): string {
  return `#${Math.max(0, Math.min(0xffffff, Math.round(hex)))
    .toString(16)
    .padStart(6, '0')}`;
}

/**
 * Resolves the 4 connected wall sources for ANY of the 44 rooms in Ruang 360° mode.
 * Flagship rooms & newly illustrated rooms use dedicated flat-elevation art; all other rooms
 * cleanly crop angled margins and auto-detect each POV's exact painted floor/ground horizon.
 */
export function getSeamless360WallSources(
  roomId: RoomPlateId,
): Record<SeamlessWallId, SeamlessWallSource> {
  const dedicated = SEAMLESS_360_FLAGSHIP_ROOMS[roomId];
  if (dedicated) {
    return dedicated;
  }

  const povs = getRoomPovs(roomId);
  const byId = new Map(povs.map((p) => [p.id, p]));
  const plate = ROOM_PLATES.find((r) => r.id === roomId) ?? ROOM_PLATES[0];
  const theme = getOrbitEnclosureTheme(roomId);
  const isOutdoor = theme.kind === 'outdoor';

  const baseboardHex =
    theme.kind === 'indoor' ? theme.baseboardColor : hexNumberToCss(plate.orbitPalette.floor);
  const crownHex = theme.kind === 'indoor' ? theme.trimColor : undefined;

  // Trim angled perspective side walls and ceiling wedges on indoor plates so focal art sits flat
  const fallbackCrop: SeamlessWallCropRect = isOutdoor
    ? {u0: 0.03, v0: 0.015, u1: 0.97, v1: 0.74}
    : {u0: 0.08, v0: 0.085, u1: 0.92, v1: 0.76};

  const pickUrl = (povId: RoomPovId) => byId.get(povId)?.url ?? plate.url;

  return {
    north: {
      wallId: 'north',
      url: pickUrl('front'),
      crop: fallbackCrop,
      baseboardHex,
      crownHex,
      isDedicatedElevation: false,
      autoDetectFloorLine: true,
    },
    east: {
      wallId: 'east',
      url: pickUrl('side'),
      crop: fallbackCrop,
      baseboardHex,
      crownHex,
      isDedicatedElevation: false,
      autoDetectFloorLine: true,
    },
    south: {
      wallId: 'south',
      url: pickUrl('reverse'),
      crop: fallbackCrop,
      baseboardHex,
      crownHex,
      isDedicatedElevation: false,
      autoDetectFloorLine: true,
    },
    west: {
      wallId: 'west',
      url: pickUrl('corner'),
      crop: fallbackCrop,
      baseboardHex,
      crownHex,
      isDedicatedElevation: false,
      autoDetectFloorLine: true,
    },
  };
}

/**
 * Computes closed interior 360° box dimensions + camera radius so the camera stays
 * strictly inside the 4 connected walls at every azimuth (0°..360°) and zoom level,
 * making gaps, floating edges, or wall clipping mathematically impossible.
 */
export function computeSeamless360RoomGeometry(floorWorldY: number): Seamless360RoomGeometry {
  const width = 9.6;
  const depth = 9.6;
  // 9.6 / 5.0 = 1.92 -> matches standard 1-point flat back-wall crops (~1.85..1.95) at ~1.00x zero stretch!
  const height = 5.0;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const outdoorRadius = 9.2;
  // 14.45m quadrant arc / 6.5m height = 2.223 physical aspect -> matches 16:9 cropped outdoor plates at 1.00x (zero stretch!)
  const outdoorHeight = 6.5;

  return {
    width,
    depth,
    height,
    halfW,
    halfD,
    floorY: floorWorldY,
    wallCenterY: floorWorldY + height * 0.5,
    ceilingY: floorWorldY + height,
    outdoorRadius,
    outdoorHeight,
    // Keep bottom of the outdoor horizon cylinder flush right at floorY (0.04m below to eliminate hairline gaps)
    outdoorCenterY: floorWorldY + outdoorHeight * 0.5 - 0.04,
    fovDeg: 44,
    defaultRadius: 3.85,
    minDistance: 2.1,
    maxDistance: 4.45,
    targetY: floorWorldY + 1.48,
    cameraY: floorWorldY + 1.72,
  };
}

/**
 * Rotation around Y (radians) for an inward-flipped CylinderGeometry (`geometry.scale(-1, 1, 1)`)
 * so that:
 * - u = 0.125 (front / quadrant 0 center) faces -Z (North, Depan)
 * - u = 0.375 (side / quadrant 1 center) faces +X (East, Samping)
 * - u = 0.625 (reverse / quadrant 2 center) faces +Z (South, Balik)
 * - u = 0.875 (corner / quadrant 3 center) faces -X (West, Pojok)
 * while preserving natural left-to-right text orientation (never mirrored backwards!).
 */
export function getOutdoorCylinderRotationYForFront(): number {
  return -Math.PI * 0.75;
}

/**
 * Wraps any radian angle into (-PI, PI].
 */
export function normalizeAngleRad(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a <= -Math.PI) a += Math.PI * 2;
  if (a > Math.PI) a -= Math.PI * 2;
  return a;
}

/**
 * Shortest signed angular difference from `fromRad` to `toRad` in [-PI, PI].
 */
export function shortestAngleDeltaRad(fromRad: number, toRad: number): number {
  return normalizeAngleRad(toRad - fromRad);
}

/**
 * Maps each POV button to the camera azimuth (in Three.js OrbitControls convention
 * where x = r * sin(az), z = r * cos(az)) facing that wall inside the 360° room:
 * - front (Depan):   az =  0       -> camera at (0, y, +r) facing North wall (-Z)
 * - side (Samping):  az = -PI / 2  -> camera at (-r, y, 0) facing East wall (+X)
 * - reverse (Balik): az =  PI      -> camera at (0, y, -r) facing South wall (+Z)
 * - corner (Pojok):  az = +PI / 2  -> camera at (+r, y, 0) facing West wall (-X)
 */
export function getPanoramaAzimuthForPov(povId: RoomPovId): number {
  switch (povId) {
    case 'front':
      return 0;
    case 'side':
      return -Math.PI * 0.5;
    case 'reverse':
      return Math.PI;
    case 'corner':
      return Math.PI * 0.5;
  }
}

/**
 * Infers the nearest semantic POV from any live 360° camera azimuth angle.
 */
export function inferPovFromPanoramaAzimuth(azimuthRad: number): RoomPovId {
  const a = normalizeAngleRad(azimuthRad);
  const absA = Math.abs(a);
  if (absA <= Math.PI * 0.25) return 'front';
  if (absA >= Math.PI * 0.75) return 'reverse';
  return a < 0 ? 'side' : 'corner';
}

export function computePanoramaCameraPosition(
  azimuthRad: number,
  radius: number,
  cameraY: number,
): [number, number, number] {
  return [Math.sin(azimuthRad) * radius, cameraY, Math.cos(azimuthRad) * radius];
}

/**
 * Pure pixel-level painted floor/road horizon detector.
 * Scans rows in the lower portion of a probe RGBA buffer to locate the strongest
 * horizontal architectural boundary where the painted floor/road/sidewalk begins,
 * preventing slanted perspective floors from getting pasted vertically onto 360° walls.
 */
export function detectPaintedGroundHorizonV(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  isOutdoor: boolean,
  fallbackV = isOutdoor ? 0.74 : 0.76,
): number {
  if (width < 8 || height < 8 || rgba.length < width * height * 4) {
    return fallbackV;
  }

  const x0 = Math.floor(width * 0.14);
  const x1 = Math.ceil(width * 0.86);
  const span = Math.max(1, x1 - x0);

  const rowR = new Float32Array(height);
  const rowG = new Float32Array(height);
  const rowB = new Float32Array(height);
  const rowEdge = new Float32Array(height);

  for (let y = 0; y < height; y++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let hDiff = 0;
    let prevL = -1;
    const base = y * width * 4;
    for (let x = x0; x < x1; x++) {
      const idx = base + x * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      sr += r;
      sg += g;
      sb += b;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (prevL >= 0) hDiff += Math.abs(lum - prevL);
      prevL = lum;
    }
    rowR[y] = sr / span;
    rowG[y] = sg / span;
    rowB[y] = sb / span;
    rowEdge[y] = hDiff / span;
  }

  // Compute bottom ground reference color (bottom 10% of image is almost always floor/road)
  const groundStart = Math.floor(height * 0.88);
  let gr = 0;
  let gg = 0;
  let gb = 0;
  let gCount = 0;
  for (let y = groundStart; y < height; y++) {
    gr += rowR[y];
    gg += rowG[y];
    gb += rowB[y];
    gCount++;
  }
  if (gCount > 0) {
    gr /= gCount;
    gg /= gCount;
    gb /= gCount;
  }

  const minY = Math.floor(height * (isOutdoor ? 0.62 : 0.64));
  const maxY = Math.floor(height * (isOutdoor ? 0.82 : 0.85));

  let bestY = Math.round(fallbackV * height);
  let bestScore = -Infinity;

  for (let y = minY; y <= maxY; y++) {
    const up = Math.max(0, y - 3);
    const dn = Math.min(height - 1, y + 3);
    // Color jump across candidate floor-line row
    const jump =
      Math.abs(rowR[dn] - rowR[up]) +
      Math.abs(rowG[dn] - rowG[up]) +
      Math.abs(rowB[dn] - rowB[up]);

    // How closely the rows right below `y` match the bottom ground color
    const groundDist =
      Math.abs(rowR[dn] - gr) + Math.abs(rowG[dn] - gg) + Math.abs(rowB[dn] - gb);
    const groundMatch = Math.max(0, 120 - groundDist) * 0.45;

    // Floors/roads tend to have calmer horizontal edge texture than walls/furniture above
    const smoothnessBonus = Math.max(0, (rowEdge[up] - rowEdge[dn]) * 2.2);

    // Gentle prior favoring typical Bluey baseboard/curb height (~0.74-0.78)
    const vNorm = y / height;
    const prior = -Math.abs(vNorm - fallbackV) * 90;

    const score = jump * 1.15 + groundMatch + smoothnessBonus + prior;
    if (score > bestScore) {
      bestScore = score;
      bestY = y;
    }
  }

  return Math.max(isOutdoor ? 0.62 : 0.64, Math.min(isOutdoor ? 0.82 : 0.85, bestY / height));
}

/**
 * Computes a gentle clamped brightness multiplier to harmonize adjacent 360° wall plates
 * toward the room's primary (`front`) wall so lighting feels continuous around all 4 sides.
 */
export function computeExposureHarmonizeGain(refLuma: number, targetLuma: number): number {
  if (!Number.isFinite(refLuma) || !Number.isFinite(targetLuma) || targetLuma < 8) {
    return 1;
  }
  const raw = refLuma / targetLuma;
  // Blend halfway toward exact match and clamp softly so art stays natural
  const blended = 1 + (raw - 1) * 0.55;
  return Math.max(0.88, Math.min(1.14, blended));
}

/**
 * Clamps an outdoor quadrant's detected ground horizon `panelV1` tightly around panel 0's
 * reference `refV1` so adjacent sidewalks, pool walls, and beaches meet smoothly across seams.
 */
export function harmonizeOutdoorHorizonV(
  refV1: number,
  panelV1: number,
  maxDelta = 0.03,
): number {
  if (!Number.isFinite(refV1) || !Number.isFinite(panelV1)) {
    return Number.isFinite(refV1) ? refV1 : 0.74;
  }
  const delta = Math.max(-maxDelta, Math.min(maxDelta, panelV1 - refV1));
  return Math.max(0.62, Math.min(0.82, refV1 + delta));
}

/**
 * Sanitizes a 1-pixel-wide vertical RGB profile (`height * 3` bytes) sampled from a wall crop's
 * left or right edge before extending it horizontally into architectural padding margins.
 * Replaces upper-wall non-wall outlier rows (such as green window foliage, vines, shelves, or frames
 * touching the crop edge) with `cleanWallRgb`, eliminating ugly horizontal streak artifacts!
 */
export function sanitizeEdgeColumnProfile(
  rowRgb: Uint8Array,
  height: number,
  cleanWallRgb: RgbTuple,
  upperWallEndRatio = 0.66,
  maxUpperColorDist = 62,
): Uint8Array {
  const out = new Uint8Array(rowRgb);
  if (height < 4 || rowRgb.length < height * 3) return out;

  const upperEndY = Math.max(1, Math.min(height, Math.round(height * upperWallEndRatio)));

  // 1. Guard upper-wall rows against foliage/window/frame contamination
  for (let y = 0; y < upperEndY; y++) {
    const i = y * 3;
    const dist =
      Math.abs(out[i] - cleanWallRgb.r) +
      Math.abs(out[i + 1] - cleanWallRgb.g) +
      Math.abs(out[i + 2] - cleanWallRgb.b);
    if (dist > maxUpperColorDist) {
      out[i] = Math.round(cleanWallRgb.r);
      out[i + 1] = Math.round(cleanWallRgb.g);
      out[i + 2] = Math.round(cleanWallRgb.b);
    }
  }

  // 2. Guard lower-wall (wainscoting/baseboard) rows against furniture/pot outlier streaks
  const lowerLen = height - upperEndY;
  if (lowerLen >= 6) {
    const lrs: number[] = [];
    const lgs: number[] = [];
    const lbs: number[] = [];
    const sampleEnd = Math.max(upperEndY + 2, height - Math.round(height * 0.08));
    for (let y = upperEndY; y < sampleEnd; y++) {
      const i = y * 3;
      lrs.push(out[i]);
      lgs.push(out[i + 1]);
      lbs.push(out[i + 2]);
    }
    if (lrs.length > 0) {
      lrs.sort((a, b) => a - b);
      lgs.sort((a, b) => a - b);
      lbs.sort((a, b) => a - b);
      const mid = lrs.length >> 1;
      const lr = lrs[mid];
      const lg = lgs[mid];
      const lb = lbs[mid];
      for (let y = upperEndY; y < sampleEnd; y++) {
        const i = y * 3;
        const dist = Math.abs(out[i] - lr) + Math.abs(out[i + 1] - lg) + Math.abs(out[i + 2] - lb);
        if (dist > 110) {
          out[i] = lr;
          out[i + 1] = lg;
          out[i + 2] = lb;
        }
      }
    }
  }

  return out;
}

export interface FlatElevationWhiteCutoutOptions {
  wallRgb: RgbTuple;
  baseboardRgb: RgbTuple;
  outlineRgb: RgbTuple;
  baseboardHeightPx: number;
  elevatedBaseboardBandPx?: {topY: number; bottomY: number};
  extendExistingBaseboardOnly?: boolean;
}

/**
 * Pure pixel post-processor for flat orthographic 360° wall elevations that have a white paper
 * floor margin around foreground furniture legs (e.g. Kamar Naoki's East/South/North/West plates).
 * Flood-fills ONLY exterior near-white margin pixels from the bottom edge upward (leaving enclosed
 * white highlights inside pillows, lamps, and paper 100% untouched), optionally removes an elevated
 * open-wall baseboard band, and paints a unified flush cream baseboard behind foreground furniture.
 */
export function normalizeFlatElevationWhiteFloorCutout(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  opts: FlatElevationWhiteCutoutOptions,
): void {
  if (width < 8 || height < 8 || rgba.length < width * height * 4) return;

  const minFloodY = Math.max(0, Math.floor(height * 0.7));
  const total = width * height;
  const mask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isNearWhite = (pIdx: number, thresh = 236): boolean => {
    const o = pIdx * 4;
    return rgba[o] >= thresh && rgba[o + 1] >= thresh && rgba[o + 2] >= thresh;
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= width || y < minFloodY || y >= height) return;
    const pIdx = y * width + x;
    if (mask[pIdx]) return;
    if (!isNearWhite(pIdx)) return;
    mask[pIdx] = 1;
    queue[tail++] = pIdx;
  };

  // Seed along bottom edge + bottom 6px on left/right borders
  for (let x = 0; x < width; x++) {
    enqueue(x, height - 1);
    enqueue(x, height - 2);
  }
  for (let y = Math.max(minFloodY, height - 8); y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const pIdx = queue[head++];
    const x = pIdx % width;
    const y = (pIdx - x) / width;
    enqueue(x - 1, y);
    enqueue(x + 1, y);
    enqueue(x, y - 1);
    enqueue(x, y + 1);
  }

  // Dilate 1px into bright anti-aliased fringe pixels next to outlines
  const dilated = new Uint8Array(mask);
  for (let y = minFloodY; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pIdx = y * width + x;
      if (mask[pIdx]) continue;
      const touches =
        (x > 0 && mask[pIdx - 1]) ||
        (x + 1 < width && mask[pIdx + 1]) ||
        (y > minFloodY && mask[pIdx - width]) ||
        (y + 1 < height && mask[pIdx + width]);
      if (touches && isNearWhite(pIdx, 212)) {
        dilated[pIdx] = 1;
      }
    }
  }

  const baseTopY = Math.max(minFloodY, height - Math.max(2, Math.round(opts.baseboardHeightPx)));

  // Optionally erase elevated baseboard band ONLY on actual cream baseboard / thin horizontal border pixels
  // (never overwriting colorful or wooden foreground furniture like table legs, pink/mint stools, or bed frames!)
  if (opts.elevatedBaseboardBandPx && !opts.extendExistingBaseboardOnly) {
    const ebTop = Math.max(0, Math.min(height - 1, Math.round(opts.elevatedBaseboardBandPx.topY)));
    const ebBot = Math.max(ebTop, Math.min(height - 1, Math.round(opts.elevatedBaseboardBandPx.bottomY)));
    const probeY = Math.min(height - 1, ebBot + 6);

    const isCreamOrWall = (r: number, g: number, b: number): boolean => {
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const nearBase =
        Math.abs(r - opts.baseboardRgb.r) +
          Math.abs(g - opts.baseboardRgb.g) +
          Math.abs(b - opts.baseboardRgb.b) <
        64;
      const nearWall =
        Math.abs(r - opts.wallRgb.r) +
          Math.abs(g - opts.wallRgb.g) +
          Math.abs(b - opts.wallRgb.b) <
        64;
      return (nearBase || nearWall) && minC >= 186 && maxC - minC <= 56;
    };

    const isNeutralLine = (r: number, g: number, b: number): boolean => {
      // Thin sepia/brown baseboard stroke: moderately muted warm gray-brown, not saturated pink/mint/orange furniture
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      return r >= g - 6 && g >= b - 8 && maxC - minC <= 64 && maxC >= 70;
    };

    // Snapshot original pixels inside band so neighborhood checks aren't disturbed mid-pass
    const bandTop = Math.max(0, ebTop - 6);
    const bandBot = Math.min(height - 1, ebBot + 8);
    const bandH = bandBot - bandTop + 1;
    const orig = new Uint8ClampedArray(width * bandH * 4);
    for (let y = bandTop; y <= bandBot; y++) {
      const srcStart = y * width * 4;
      const dstStart = (y - bandTop) * width * 4;
      orig.set(rgba.subarray(srcStart, srcStart + width * 4), dstStart);
    }

    const origPixel = (x: number, y: number): [number, number, number] => {
      const cy = Math.max(bandTop, Math.min(bandBot, y));
      const o = ((cy - bandTop) * width + x) * 4;
      return [orig[o], orig[o + 1], orig[o + 2]];
    };

    for (let x = 0; x < width; x++) {
      let reaches = false;
      for (let py = Math.max(ebTop, ebBot - 2); py <= probeY; py++) {
        if (dilated[py * width + x]) {
          reaches = true;
          break;
        }
      }
      if (!reaches) continue;

      const [sr, sg, sb] = origPixel(x, ebTop - 4);
      const isWallLike = isCreamOrWall(sr, sg, sb);
      const wr = isWallLike ? sr : opts.wallRgb.r;
      const wg = isWallLike ? sg : opts.wallRgb.g;
      const wb = isWallLike ? sb : opts.wallRgb.b;

      for (let y = ebTop; y <= Math.min(height - 1, ebBot + 3); y++) {
        const [r, g, b] = origPixel(x, y);
        const off = (y * width + x) * 4;
        if (isCreamOrWall(r, g, b)) {
          rgba[off] = wr;
          rgba[off + 1] = wg;
          rgba[off + 2] = wb;
        } else if (isNeutralLine(r, g, b)) {
          // Erase thin horizontal baseboard ink line ONLY if sandwiched vertically by wall/cream/white
          const [ar, ag, ab] = origPixel(x, y - 4);
          const [br, bg, bb] = origPixel(x, y + 4);
          const aboveClean = isCreamOrWall(ar, ag, ab) || (ar >= 235 && ag >= 235 && ab >= 235);
          const belowClean =
            isCreamOrWall(br, bg, bb) ||
            (br >= 235 && bg >= 235 && bb >= 235) ||
            dilated[Math.min(height - 1, y + 4) * width + x] === 1;
          if (aboveClean && belowClean) {
            rgba[off] = wr;
            rgba[off + 1] = wg;
            rgba[off + 2] = wb;
          }
        }
      }
    }
  }

  // Paint open-wall pixels & flush unified cream baseboard behind foreground furniture
  for (let y = minFloodY; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pIdx = y * width + x;
      if (!dilated[pIdx]) continue;
      const off = pIdx * 4;
      if (opts.extendExistingBaseboardOnly) {
        // Fill thin bottom white margin seamlessly with cream baseboard color
        rgba[off] = Math.round(opts.baseboardRgb.r);
        rgba[off + 1] = Math.round(opts.baseboardRgb.g);
        rgba[off + 2] = Math.round(opts.baseboardRgb.b);
      } else if (y < baseTopY) {
        rgba[off] = Math.round(opts.wallRgb.r);
        rgba[off + 1] = Math.round(opts.wallRgb.g);
        rgba[off + 2] = Math.round(opts.wallRgb.b);
      } else if (y <= baseTopY + 1) {
        // Crisp warm sepia-brown baseboard top outline
        rgba[off] = Math.round(opts.outlineRgb.r * 0.55 + opts.baseboardRgb.r * 0.45);
        rgba[off + 1] = Math.round(opts.outlineRgb.g * 0.55 + opts.baseboardRgb.g * 0.45);
        rgba[off + 2] = Math.round(opts.outlineRgb.b * 0.55 + opts.baseboardRgb.b * 0.45);
      } else {
        rgba[off] = Math.round(opts.baseboardRgb.r);
        rgba[off + 1] = Math.round(opts.baseboardRgb.g);
        rgba[off + 2] = Math.round(opts.baseboardRgb.b);
      }
    }
  }

  // On walls extending an existing baseboard, also soften the bottom ink line right above the filled sliver
  if (opts.extendExistingBaseboardOnly) {
    for (let x = 0; x < width; x++) {
      let topFillY = -1;
      for (let y = minFloodY; y < height; y++) {
        if (dilated[y * width + x]) {
          topFillY = y;
          break;
        }
      }
      if (topFillY >= Math.floor(height * 0.92)) {
        for (let dy = 1; dy <= 3; dy++) {
          const sy = topFillY - dy;
          if (sy < 0) break;
          const off = (sy * width + x) * 4;
          // Only soften the thin horizontal baseboard bottom line if above it is cream baseboard
          const aboveOff = (Math.max(0, sy - 6) * width + x) * 4;
          const aboveIsCream =
            Math.abs(rgba[aboveOff] - opts.baseboardRgb.r) +
              Math.abs(rgba[aboveOff + 1] - opts.baseboardRgb.g) +
              Math.abs(rgba[aboveOff + 2] - opts.baseboardRgb.b) <
            54;
          if (aboveIsCream) {
            rgba[off] = Math.round(opts.baseboardRgb.r);
            rgba[off + 1] = Math.round(opts.baseboardRgb.g);
            rgba[off + 2] = Math.round(opts.baseboardRgb.b);
          }
        }
      }
    }
  }
}

export interface RgbTuple {
  r: number;
  g: number;
  b: number;
}

export interface AspectLockedPlacementOptions {
  marginLeftPx?: number;
  marginRightPx?: number;
  marginTopPx?: number;
  marginBottomPx?: number;
  maxHeightRatio?: number;
  verticalAnchor?: 'bottom' | 'center';
}

export interface AspectLockedPlacement {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  /** Resulting physical world aspect ratio (width_m / height_m) on the 3D mesh */
  dstPhysicalAspect: number;
  /** Natural source pixel aspect ratio (srcW / srcH) */
  srcAspect: number;
  /** dstPhysicalAspect / srcAspect (guaranteed === 1.000 within floating-point precision) */
  aspectDistortion: number;
}

/**
 * Computes a strictly 1:1 physical aspect-locked placement rectangle inside a texture canvas
 * mapped onto a 3D wall or cylinder quadrant of known physical world aspect ratio.
 * Guarantees ZERO horizontal or vertical stretching (aspectDistortion === 1.0) regardless of
 * whether the cropped artwork is portrait (0.65), square (1.0), or wide panoramic (2.25).
 */
export function computeAspectLockedWallPlacement(
  srcW: number,
  srcH: number,
  canvasW: number,
  canvasH: number,
  physicalAspect: number,
  opts: AspectLockedPlacementOptions = {},
): AspectLockedPlacement {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const safeCanvasW = Math.max(1, canvasW);
  const safeCanvasH = Math.max(1, canvasH);
  const safePhysicalAspect = Math.max(0.1, physicalAspect);

  const marginLeft = Math.max(0, opts.marginLeftPx ?? 0);
  const marginRight = Math.max(0, opts.marginRightPx ?? 0);
  const marginTop = Math.max(0, opts.marginTopPx ?? 0);
  const marginBottom = Math.max(0, opts.marginBottomPx ?? 0);
  const maxHeightRatio = Math.max(0.1, Math.min(1, opts.maxHeightRatio ?? 1));
  const verticalAnchor = opts.verticalAnchor ?? 'bottom';

  const availW = Math.max(1, safeCanvasW - marginLeft - marginRight);
  const availH = Math.max(
    1,
    Math.min(safeCanvasH - marginTop - marginBottom, safeCanvasH * maxHeightRatio),
  );

  const srcAspect = safeSrcW / safeSrcH;
  const canvasAspect = safeCanvasW / safeCanvasH;
  // Physical width / height ratio of a single canvas pixel on the 3D surface
  const pxAspect = safePhysicalAspect / canvasAspect;
  // Required canvas pixel dw/dh so world-space (dw * mPerPxX) / (dh * mPerPxY) === srcAspect
  const targetCanvasRatio = srcAspect / pxAspect;

  let dw: number;
  let dh: number;
  if (availW / availH > targetCanvasRatio) {
    dh = availH;
    dw = dh * targetCanvasRatio;
  } else {
    dw = availW;
    dh = dw / targetCanvasRatio;
  }

  const dx = marginLeft + (availW - dw) * 0.5;
  const dy =
    verticalAnchor === 'center'
      ? marginTop + (availH - dh) * 0.5
      : safeCanvasH - marginBottom - dh;

  const dstPhysicalAspect = (dw / Math.max(1e-6, dh)) * pxAspect;
  const aspectDistortion = dstPhysicalAspect / srcAspect;

  return {dx, dy, dw, dh, dstPhysicalAspect, srcAspect, aspectDistortion};
}

/**
 * Pure sampler extracting the dominant upper-wall RGB color from a probe RGBA buffer
 * using median per channel so bright ceiling lamps or dark frames don't skew the room tint.
 */
export function sampleUpperWallRgb(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  crop: SeamlessWallCropRect = {u0: 0.08, v0: 0.08, u1: 0.92, v1: 0.76},
): RgbTuple {
  if (width < 4 || height < 4 || rgba.length < width * height * 4) {
    return {r: 242, g: 234, b: 214};
  }
  const spanX = Math.max(0.05, crop.u1 - crop.u0);
  const spanY = Math.max(0.05, crop.v1 - crop.v0);
  const x0 = Math.max(0, Math.floor((crop.u0 + spanX * 0.1) * width));
  const x1 = Math.min(width - 1, Math.ceil((crop.u1 - spanX * 0.1) * width));
  const y0 = Math.max(0, Math.floor((crop.v0 + spanY * 0.05) * height));
  const y1 = Math.min(height - 1, Math.ceil((crop.v0 + spanY * 0.28) * height));

  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x += 2) {
      const idx = (y * width + x) * 4;
      rs.push(rgba[idx]);
      gs.push(rgba[idx + 1]);
      bs.push(rgba[idx + 2]);
    }
  }
  if (rs.length === 0) {
    return {r: 242, g: 234, b: 214};
  }
  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const mid = Math.floor(rs.length * 0.5);
  return {r: rs[mid], g: gs[mid], b: bs[mid]};
}

export interface DetectedBackWallRect extends SeamlessWallCropRect {
  /** True when the image's floor line slopes sharply left-to-right (3/4 diagonal corridor/corner shot) */
  isDiagonal: boolean;
}

/**
 * Measures vertical busyness (high-contrast color/luma transitions across wall rows)
 * at column `x` and locates the cleanest plain-wall column inside `[xStart..xEnd]` so
 * automatic 360° crops avoid slicing right through windows, shelves, plants, or frames.
 */
export function findCleanWallColumnX(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  xStart: number,
  xEnd: number,
  yTop: number,
  yBottom: number,
  preferEdgeX: number,
): number {
  const safeX0 = Math.max(1, Math.min(width - 2, Math.min(xStart, xEnd)));
  const safeX1 = Math.max(1, Math.min(width - 2, Math.max(xStart, xEnd)));
  const safeY0 = Math.max(1, Math.min(height - 3, yTop));
  const safeY1 = Math.max(safeY0 + 2, Math.min(height - 2, yBottom));
  const ySpan = Math.max(1, safeY1 - safeY0);

  let bestX = Math.max(safeX0, Math.min(safeX1, Math.round(preferEdgeX)));
  let bestScore = Infinity;

  for (let x = safeX0; x <= safeX1; x++) {
    let vGrad = 0;
    let hGrad = 0;
    let prevR = rgba[(safeY0 * width + x) * 4];
    let prevG = rgba[(safeY0 * width + x) * 4 + 1];
    let prevB = rgba[(safeY0 * width + x) * 4 + 2];

    for (let y = safeY0 + 1; y <= safeY1; y++) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const diffV = Math.abs(r - prevR) + Math.abs(g - prevG) + Math.abs(b - prevB);
      if (diffV > 18) vGrad += diffV;
      prevR = r;
      prevG = g;
      prevB = b;

      const idxL = (y * width + (x - 1)) * 4;
      const idxR = (y * width + (x + 1)) * 4;
      const diffH =
        Math.abs(rgba[idxR] - rgba[idxL]) +
        Math.abs(rgba[idxR + 1] - rgba[idxL + 1]) +
        Math.abs(rgba[idxR + 2] - rgba[idxL + 2]);
      if (diffH > 22) hGrad += diffH;
    }

    const busyness = (vGrad * 1.15 + hGrad * 0.85) / ySpan;
    // Gentle distance penalty so we stay close to the true room corner unless an object is sliced
    const distPenalty = Math.abs(x - preferEdgeX) * 0.65;
    const score = busyness + distPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestX = x;
    }
  }
  return bestX;
}

/**
 * Pure computer-vision detector for 1-point perspective indoor room plates.
 * Locates the flat central back wall bounded by:
 * - 5-band horizontal baseboard/floor profile (`v1`) detecting BOTH 3/4 diagonal slopes
 *   AND 2-point V-shaped room-corner shots (`isDiagonal = true`)
 * - Interior center vertical corner crease check (two distinct walls meeting down the center)
 * - Top horizontal ceiling boundary (`v0`) if visible
 * - Wide-range left & right vertical room corner creases (`u0` in [0.05..0.34], `u1` in [0.64..0.95])
 * - Object-safe clean-wall edge nudging so windows, shelves, plants, and frames are never sliced!
 */
export function detectFlatBackWallRect(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  targetWallAspect = 1.92,
  fallback: SeamlessWallCropRect = {u0: 0.16, v0: 0.05, u1: 0.84, v1: 0.72},
): DetectedBackWallRect {
  if (width < 16 || height < 16 || rgba.length < width * height * 4) {
    return {...fallback, isDiagonal: false};
  }

  const lumaAt = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(width - 1, x));
    const cy = Math.max(0, Math.min(height - 1, y));
    const idx = (cy * width + cx) * 4;
    return 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
  };

  // Helper: detect floor boundary within a restricted horizontal slice [uStart..uEnd]
  const detectFloorInBand = (uStart: number, uEnd: number): number => {
    const x0 = Math.max(0, Math.floor(uStart * width));
    const x1 = Math.min(width, Math.ceil(uEnd * width));
    const span = Math.max(1, x1 - x0);
    const rowR = new Float32Array(height);
    const rowG = new Float32Array(height);
    const rowB = new Float32Array(height);
    for (let y = 0; y < height; y++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      const base = y * width * 4;
      for (let x = x0; x < x1; x++) {
        const idx = base + x * 4;
        sr += rgba[idx];
        sg += rgba[idx + 1];
        sb += rgba[idx + 2];
      }
      rowR[y] = sr / span;
      rowG[y] = sg / span;
      rowB[y] = sb / span;
    }

    // Bottom floor reference color
    const gStart = Math.floor(height * 0.88);
    let gr = 0;
    let gg = 0;
    let gb = 0;
    let gc = 0;
    for (let y = gStart; y < height; y++) {
      gr += rowR[y];
      gg += rowG[y];
      gb += rowB[y];
      gc++;
    }
    if (gc > 0) {
      gr /= gc;
      gg /= gc;
      gb /= gc;
    }

    const minY = Math.floor(height * 0.58);
    const maxY = Math.floor(height * 0.85);
    let bestY = Math.round(fallback.v1 * height);
    let bestScore = -Infinity;
    for (let y = minY; y <= maxY; y++) {
      const up = Math.max(0, y - 3);
      const dn = Math.min(height - 1, y + 3);
      const jump =
        Math.abs(rowR[dn] - rowR[up]) +
        Math.abs(rowG[dn] - rowG[up]) +
        Math.abs(rowB[dn] - rowB[up]);
      const groundDist =
        Math.abs(rowR[dn] - gr) + Math.abs(rowG[dn] - gg) + Math.abs(rowB[dn] - gb);
      const groundMatch = Math.max(0, 115 - groundDist) * 0.5;
      const prior = -Math.abs(y / height - 0.72) * 50;
      const score = jump * 1.2 + groundMatch + prior;
      if (score > bestScore) {
        bestScore = score;
        bestY = y;
      }
    }
    return bestY / height;
  };

  // 1. 5-band floor profile: catches sloped 3/4 corridors AND 2-point V-corner shots!
  const v1FarL = detectFloorInBand(0.08, 0.24);
  const v1MidL = detectFloorInBand(0.24, 0.40);
  const v1Ctr = detectFloorInBand(0.42, 0.58);
  const v1MidR = detectFloorInBand(0.60, 0.76);
  const v1FarR = detectFloorInBand(0.76, 0.92);
  let v1 = detectFloorInBand(0.28, 0.72);

  const lrSlope = Math.abs(v1MidL - v1MidR) > 0.055 || Math.abs(v1FarL - v1FarR) > 0.085;
  const outerFloorAvg = (v1FarL + v1FarR) * 0.5;
  const vCornerPeak =
    outerFloorAvg - v1Ctr > 0.042 &&
    Math.min(v1FarL, v1FarR) > v1Ctr + 0.02;

  // 2. Detect top horizontal ceiling line in center band (0.01..0.14)
  let v0 = 0.005;
  {
    const x0 = Math.floor(width * 0.26);
    const x1 = Math.ceil(width * 0.74);
    const span = Math.max(1, x1 - x0);
    let bestCeilY = -1;
    let bestCeilScore = 0;
    const minY = Math.max(2, Math.floor(height * 0.02));
    const maxY = Math.floor(height * 0.14);
    for (let y = minY; y <= maxY; y++) {
      let darkCount = 0;
      let jumpSum = 0;
      for (let x = x0; x < x1; x++) {
        const up = lumaAt(x, y - 2);
        const mid = lumaAt(x, y);
        const dn = lumaAt(x, y + 2);
        if (up - mid > 8 && dn - mid > 5) darkCount++;
        jumpSum += Math.abs(up - dn);
      }
      const lineRatio = darkCount / span;
      const avgJump = jumpSum / span;
      const score = lineRatio * 100 + avgJump * 1.4;
      if (lineRatio > 0.32 && score > bestCeilScore) {
        bestCeilScore = score;
        bestCeilY = y;
      }
    }
    if (bestCeilY > 0) {
      v0 = Math.min(0.14, (bestCeilY + 1) / height);
    }
  }

  // 2b. Interior center vertical corner check (catches 2-point room-corner shots where two distinct walls meet in center)
  let hasCenterCornerCrease = false;
  {
    const cxMin = Math.floor(width * 0.36);
    const cxMax = Math.ceil(width * 0.64);
    const yStart = Math.floor((v0 + 0.05) * height);
    const yEnd = Math.floor((v1 - 0.05) * height);
    const ySpan = Math.max(1, yEnd - yStart);
    for (let x = cxMin; x <= cxMax; x++) {
      let creaseRows = 0;
      let colorStepSum = 0;
      for (let y = yStart; y < yEnd; y++) {
        const l = lumaAt(x - 2, y);
        const c = lumaAt(x, y);
        const r = lumaAt(x + 2, y);
        if ((l + r) * 0.5 - c > 7) creaseRows++;
        const idxL = (y * width + Math.max(0, x - 6)) * 4;
        const idxR = (y * width + Math.min(width - 1, x + 6)) * 4;
        colorStepSum +=
          Math.abs(rgba[idxL] - rgba[idxR]) +
          Math.abs(rgba[idxL + 1] - rgba[idxR + 1]) +
          Math.abs(rgba[idxL + 2] - rgba[idxR + 2]);
      }
      const creaseCov = creaseRows / ySpan;
      const avgStep = colorStepSum / ySpan;
      if (creaseCov > 0.58 && avgStep > 32) {
        hasCenterCornerCrease = true;
        break;
      }
    }
  }

  const isDiagonal = lrSlope || vCornerPeak || hasCenterCornerCrease;

  // 3. Wide-range vertical room corner creases on left [0.05..0.34] and right [0.64..0.95]
  const findVerticalCorner = (uMin: number, uMax: number, defaultU: number): number => {
    const xMin = Math.max(2, Math.floor(uMin * width));
    const xMax = Math.min(width - 3, Math.ceil(uMax * width));
    const yStart = Math.floor((v0 + 0.04) * height);
    const yEnd = Math.floor((v1 - 0.04) * height);
    const ySpan = Math.max(1, yEnd - yStart);

    let bestX = -1;
    let bestScore = 0;
    for (let x = xMin; x <= xMax; x++) {
      let darkLineRows = 0;
      let contrastSum = 0;
      for (let y = yStart; y < yEnd; y++) {
        const l = lumaAt(x - 2, y);
        const c = lumaAt(x, y);
        const r = lumaAt(x + 2, y);
        const dip = (l + r) * 0.5 - c;
        if (dip > 6) darkLineRows++;
        contrastSum += Math.max(0, dip) + Math.abs(l - r) * 0.4;
      }
      const coverage = darkLineRows / ySpan;
      const score = coverage * 95 + contrastSum / ySpan;
      if (coverage > 0.36 && score > bestScore) {
        bestScore = score;
        bestX = x;
      }
    }
    return bestX > 0 ? bestX / width : defaultU;
  };

  let u0 = findVerticalCorner(0.05, 0.34, 0.14) + 0.005;
  let u1 = findVerticalCorner(0.64, 0.95, 0.86) - 0.005;

  // 3b. Object-safe clean-wall edge nudging: step slightly inward off any sliced window/shelf/plant
  const upperWallY0 = Math.floor((v0 + 0.06) * height);
  const upperWallY1 = Math.floor((v1 - 0.16) * height);
  if (u1 - u0 > 0.44 && upperWallY1 > upperWallY0 + 6) {
    const maxNudgeU = Math.min(0.06, (u1 - u0 - 0.38) * 0.4);
    if (maxNudgeU > 0.01) {
      const leftStart = Math.round(u0 * width);
      const leftEnd = Math.round((u0 + maxNudgeU) * width);
      const rightStart = Math.round((u1 - maxNudgeU) * width);
      const rightEnd = Math.round(u1 * width);
      u0 = findCleanWallColumnX(rgba, width, height, leftStart, leftEnd, upperWallY0, upperWallY1, leftStart) / width;
      u1 = findCleanWallColumnX(rgba, width, height, rightStart, rightEnd, upperWallY0, upperWallY1, rightEnd) / width;
    }
  }

  // 4. Gently guard excessively wide crops (> +14%), while allowing narrower true flat back walls
  //    to render at exact 1:1 via seamless per-row architectural edge extension!
  const imgAspect = width / height;
  const maxAspect = targetWallAspect * 1.14;
  const curAspect = ((u1 - u0) * imgAspect) / Math.max(0.1, v1 - v0);

  if (curAspect > maxAspect) {
    const desiredSpanU = (maxAspect * (v1 - v0)) / imgAspect;
    const centerU = (u0 + u1) * 0.5;
    u0 = Math.max(0.02, centerU - desiredSpanU * 0.5);
    u1 = Math.min(0.98, centerU + desiredSpanU * 0.5);
  }

  v1 = Math.max(v0 + 0.42, Math.min(0.86, v1));
  return {u0, v0, u1, v1, isDiagonal};
}

function parseHexToRgb(hex: string, fallback: RgbTuple = {r: 242, g: 234, b: 214}): RgbTuple {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return fallback;
  const num = Number.parseInt(clean, 16);
  if (!Number.isFinite(num)) return fallback;
  return {r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255};
}

function rgbToHex(rgb: RgbTuple): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    clamp(rgb.r).toString(16).padStart(2, '0') +
    clamp(rgb.g).toString(16).padStart(2, '0') +
    clamp(rgb.b).toString(16).padStart(2, '0')
  );
}

function blendRgb(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
  const k = Math.max(0, Math.min(1, t));
  return {
    r: a.r + (b.r - a.r) * k,
    g: a.g + (b.g - a.g) * k,
    b: a.b + (b.b - a.b) * k,
  };
}

function probeImageStats(
  img: HTMLImageElement,
  crop: SeamlessWallCropRect,
  isOutdoor: boolean,
  autoDetectFloorLine: boolean,
): {
  v1: number;
  avgLuma: number;
  groundEdgeHex: string;
  upperWallRgb: RgbTuple;
  skyTopHex: string;
  skyMidHex: string;
} {
  const pw = 160;
  const ph = 90;
  const probe = document.createElement('canvas');
  probe.width = pw;
  probe.height = ph;
  const pCtx = probe.getContext('2d', {willReadFrequently: true});
  if (!pCtx || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return {
      v1: crop.v1,
      avgLuma: 210,
      groundEdgeHex: '#ebd6b8',
      upperWallRgb: {r: 242, g: 234, b: 214},
      skyTopHex: '#cbe6fa',
      skyMidHex: '#eaf5fc',
    };
  }

  pCtx.drawImage(img, 0, 0, pw, ph);
  let rgba: Uint8ClampedArray;
  try {
    rgba = pCtx.getImageData(0, 0, pw, ph).data;
  } catch {
    return {
      v1: crop.v1,
      avgLuma: 210,
      groundEdgeHex: '#ebd6b8',
      upperWallRgb: {r: 242, g: 234, b: 214},
      skyTopHex: '#cbe6fa',
      skyMidHex: '#eaf5fc',
    };
  }

  const detectedV1 = autoDetectFloorLine
    ? detectPaintedGroundHorizonV(rgba, pw, ph, isOutdoor, crop.v1)
    : crop.v1;

  // Measure average wall luminance inside crop region
  const y0 = Math.max(0, Math.floor(crop.v0 * ph));
  const y1 = Math.min(ph - 1, Math.floor(detectedV1 * ph));
  const x0 = Math.max(0, Math.floor(crop.u0 * pw));
  const x1 = Math.min(pw - 1, Math.floor(crop.u1 * pw));
  let lumaSum = 0;
  let lumaCount = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = (y * pw + x) * 4;
      lumaSum += 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
      lumaCount++;
    }
  }
  const avgLuma = lumaCount > 0 ? lumaSum / lumaCount : 210;

  const upperWallRgb = sampleUpperWallRgb(rgba, pw, ph, {
    u0: crop.u0,
    v0: crop.v0,
    u1: crop.u1,
    v1: detectedV1,
  });

  const skyTopRgb = sampleUpperWallRgb(rgba, pw, ph, {u0: 0.06, v0: 0.02, u1: 0.94, v1: 0.26});
  const skyMidRgb = sampleUpperWallRgb(rgba, pw, ph, {u0: 0.06, v0: 0.2, u1: 0.94, v1: 0.45});

  // Sample ground color right below detected horizon
  const gRow = Math.min(ph - 1, Math.max(0, Math.round(Math.min(0.95, detectedV1 + 0.05) * ph)));
  let gr = 0;
  let gg = 0;
  let gb = 0;
  let gc = 0;
  for (let x = Math.floor(pw * 0.2); x < Math.floor(pw * 0.8); x++) {
    const idx = (gRow * pw + x) * 4;
    gr += rgba[idx];
    gg += rgba[idx + 1];
    gb += rgba[idx + 2];
    gc++;
  }
  const groundEdgeHex = rgbToHex({
    r: gc > 0 ? gr / gc : 235,
    g: gc > 0 ? gg / gc : 214,
    b: gc > 0 ? gb / gc : 184,
  });

  return {
    v1: detectedV1,
    avgLuma,
    groundEdgeHex,
    upperWallRgb,
    skyTopHex: rgbToHex(skyTopRgb),
    skyMidHex: rgbToHex(skyMidRgb),
  };
}

/**
 * Paints ONE mathematically identical continuous storybook room wall base across all 4 walls
 * of an indoor room (matching stripe rhythm, crown molding, wainscoting rail, and baseboard)
 * so every 90° corner joins seamlessly with zero mismatches or perspective ceiling wedges.
 */
function paintUnifiedIndoorWallBase(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  roomId: RoomPlateId,
  sampledWallRgb?: RgbTuple,
) {
  const theme = getOrbitEnclosureTheme(roomId);
  const indoor = theme.kind === 'indoor' ? theme : null;

  const baseA = parseHexToRgb(indoor?.stripeA ?? '#F6EEDB');
  const baseB = parseHexToRgb(indoor?.stripeB ?? '#EFE4CC');
  const stripeDelta = {
    r: baseB.r - baseA.r,
    g: baseB.g - baseA.g,
    b: baseB.b - baseA.b,
  };

  // Blend room theme wall color with the real sampled front-wall paint color so focal art melts invisibly
  const sampleWeight =
    roomId === 'space_planetarium'
      ? 0.82
      : roomId === 'candy_bakery' || roomId === 'bedroom_cozy'
        ? 0.32
        : 0.62;
  const colA = sampledWallRgb ? blendRgb(baseA, sampledWallRgb, sampleWeight) : baseA;
  const colB: RgbTuple = {
    r: colA.r + stripeDelta.r * 0.85,
    g: colA.g + stripeDelta.g * 0.85,
    b: colA.b + stripeDelta.b * 0.85,
  };

  if (roomId === 'naoki_bedroom') {
    // Smooth warm cream plaster wall matching Kamar Naoki's sunlit stucco finish (no vertical stripes)
    ctx.fillStyle = rgbToHex(colA);
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else {
    // Exact integer number of stripe pairs (16 pairs = 32 stripes of 32px across 1024px)
    // guarantees x = 0 and x = 1024 align seamlessly across every 90° corner!
    const stripeCount = 32;
    const stripeW = canvasW / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = rgbToHex(i % 2 === 0 ? colA : colB);
      ctx.fillRect(Math.floor(i * stripeW), 0, Math.ceil(stripeW) + 1, canvasH);
    }
  }

  // Soft sunlit vertical wall warmth gradient
  const wallGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
  wallGrad.addColorStop(0, 'rgba(255, 252, 242, 0.14)');
  wallGrad.addColorStop(0.65, 'rgba(255, 252, 242, 0)');
  wallGrad.addColorStop(1, 'rgba(130, 92, 62, 0.08)');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Special subtle starry motif for space_planetarium continuous wall
  if (roomId === 'space_planetarium') {
    const starPositions: Array<[number, number, number]> = [
      [48, 72, 3.2], [116, 134, 2.2], [192, 64, 2.8], [268, 176, 2.0],
      [350, 94, 3.0], [428, 148, 2.2], [516, 68, 2.6], [608, 128, 2.0],
      [690, 82, 3.1], [776, 162, 2.3], [858, 76, 2.8], [946, 140, 2.5],
      [88, 242, 2.0], [920, 256, 2.2], [156, 310, 2.4], [864, 304, 2.0],
    ];
    for (const [sx, sy, sr] of starPositions) {
      ctx.fillStyle = 'rgba(255, 238, 172, 0.72)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle ceramic tile grid for tile-mode rooms (e.g. bathroom)
  if (indoor?.tileMode) {
    ctx.strokeStyle = indoor.outlineColor;
    ctx.lineWidth = 1.2;
    const tileS = 32;
    for (let x = tileS; x < canvasW; x += tileS) {
      ctx.beginPath();
      ctx.moveTo(x, 20);
      ctx.lineTo(x, canvasH - 22);
      ctx.stroke();
    }
    for (let y = 20 + tileS; y < canvasH - 22; y += tileS) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvasW, y);
      ctx.stroke();
    }
  }

  // Continuous horizontal lower wainscoting / dado band so lower wall ties all 4 corners together
  const baseboardH = 22;
  const wainscotY =
    roomId === 'candy_bakery'
      ? Math.round(canvasH * 0.74)
      : roomId === 'bedroom_cozy' || roomId === 'space_planetarium' || roomId === 'naoki_bedroom'
        ? canvasH - baseboardH
        : Math.round(canvasH * 0.71);

  if (wainscotY < canvasH - baseboardH - 12 && indoor?.wainscotColor) {
    ctx.fillStyle = indoor.wainscotColor;
    ctx.fillRect(0, wainscotY, canvasW, canvasH - wainscotY - baseboardH);

    // Subtle vertical beadboard lines aligned on integer grid across 0..canvasW
    ctx.strokeStyle = indoor.outlineColor;
    ctx.lineWidth = 1.1;
    const beadCount = 32;
    const beadW = canvasW / beadCount;
    for (let i = 1; i < beadCount; i++) {
      const bx = Math.round(i * beadW);
      ctx.beginPath();
      ctx.moveTo(bx, wainscotY + 6);
      ctx.lineTo(bx, canvasH - baseboardH);
      ctx.stroke();
    }

    // Crisp wainscot top rail
    ctx.fillStyle = indoor.trimColor;
    ctx.fillRect(0, wainscotY - 3, canvasW, 6);
    ctx.fillStyle = 'rgba(130, 86, 54, 0.34)';
    ctx.fillRect(0, wainscotY - 4, canvasW, 1.5);
    ctx.fillRect(0, wainscotY + 3, canvasW, 1.5);
  } else if (
    indoor?.accentRail &&
    roomId !== 'bedroom_cozy' &&
    roomId !== 'space_planetarium' &&
    roomId !== 'naoki_bedroom'
  ) {
    // Subtle continuous storybook chair rail running across all 4 walls
    const railY = Math.round(canvasH * 0.72);
    ctx.fillStyle = 'rgba(255, 250, 238, 0.28)';
    ctx.fillRect(0, railY, canvasW, canvasH - railY - baseboardH);
    ctx.fillStyle = indoor.accentRail;
    ctx.fillRect(0, railY - 3, canvasW, 6);
    ctx.fillStyle = 'rgba(130, 86, 54, 0.28)';
    ctx.fillRect(0, railY - 4, canvasW, 1.5);
    ctx.fillRect(0, railY + 3, canvasW, 1.5);
  }
}

/**
 * Draws a cropped source rectangle onto a scratch canvas with smooth cosine alpha feathering
 * along left, right, and top edges (keeping bottom crisp & solid to sit flush on floor/baseboard),
 * then composites it cleanly onto `targetCtx` at exact 1:1 aspect-locked coordinates.
 */
function compositeFeatheredArtwork(
  targetCtx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  opts: {
    gain?: number;
    flipX?: boolean;
    featherLeftPx?: number;
    featherRightPx?: number;
    featherTopPx?: number;
    featherBottomPx?: number;
  },
) {
  const pw = Math.max(2, Math.round(dw));
  const ph = Math.max(2, Math.round(dh));
  const scratch = document.createElement('canvas');
  scratch.width = pw;
  scratch.height = ph;
  const sCtx = scratch.getContext('2d');
  if (!sCtx) return;

  sCtx.save();
  const gain = opts.gain ?? 1;
  if (Math.abs(gain - 1) > 0.015) {
    sCtx.filter = `brightness(${gain.toFixed(3)})`;
  }
  if (opts.flipX) {
    sCtx.translate(pw, 0);
    sCtx.scale(-1, 1);
  }
  sCtx.drawImage(img, sx, sy, sw, sh, 0, 0, pw, ph);
  sCtx.restore();

  // Apply soft alpha feathering on edges so artwork melts seamlessly into the unified wall/sky
  const fL = Math.min(pw * 0.28, Math.max(0, opts.featherLeftPx ?? 0));
  const fR = Math.min(pw * 0.28, Math.max(0, opts.featherRightPx ?? 0));
  const fT = Math.min(ph * 0.25, Math.max(0, opts.featherTopPx ?? 0));
  const fB = Math.min(ph * 0.2, Math.max(0, opts.featherBottomPx ?? 0));

  sCtx.globalCompositeOperation = 'destination-in';
  if (fL > 1 || fR > 1) {
    const hGrad = sCtx.createLinearGradient(0, 0, pw, 0);
    if (fL > 1) {
      hGrad.addColorStop(0, 'rgba(0,0,0,0)');
      hGrad.addColorStop((fL * 0.45) / pw, 'rgba(0,0,0,0.42)');
      hGrad.addColorStop(fL / pw, 'rgba(0,0,0,1)');
    } else {
      hGrad.addColorStop(0, 'rgba(0,0,0,1)');
    }
    if (fR > 1) {
      hGrad.addColorStop(1 - fR / pw, 'rgba(0,0,0,1)');
      hGrad.addColorStop(1 - (fR * 0.45) / pw, 'rgba(0,0,0,0.42)');
      hGrad.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      hGrad.addColorStop(1, 'rgba(0,0,0,1)');
    }
    sCtx.fillStyle = hGrad;
    sCtx.fillRect(0, 0, pw, ph);
  }

  if (fT > 1 || fB > 1) {
    const vGrad = sCtx.createLinearGradient(0, 0, 0, ph);
    if (fT > 1) {
      vGrad.addColorStop(0, 'rgba(0,0,0,0)');
      vGrad.addColorStop((fT * 0.45) / ph, 'rgba(0,0,0,0.45)');
      vGrad.addColorStop(fT / ph, 'rgba(0,0,0,1)');
    } else {
      vGrad.addColorStop(0, 'rgba(0,0,0,1)');
    }
    if (fB > 1) {
      vGrad.addColorStop(1 - fB / ph, 'rgba(0,0,0,1)');
      vGrad.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      vGrad.addColorStop(1, 'rgba(0,0,0,1)');
    }
    sCtx.fillStyle = vGrad;
    sCtx.fillRect(0, 0, pw, ph);
  }
  sCtx.globalCompositeOperation = 'source-over';

  targetCtx.drawImage(scratch, Math.round(dx), Math.round(dy), pw, ph);
}

/**
 * Builds a razor-sharp, zero-stretch 360° indoor wall texture:
 * - Flagship & standard 1-point indoor rooms render 100% opaque, full-bleed, edge-to-edge
 *   cropped strictly to their flat central back-wall rectangle (zero ghostly feathering,
 *   zero fake striped wallpaper overlays, zero angled perspective side walls!).
 * - Dedicated sliced wallpaper sheets (`bedroom_cozy`, `candy_bakery`, `playroom_toys`,
 *   `pet_shop`, `space_planetarium`, `art_atelier`) place each narrow slice at exact 1:1
 *   aspect ratio over the room's continuous matching wallpaper & wainscoting with a crisp
 *   tight seam blend.
 */
export function buildCroppedWallCanvasTexture(
  img: HTMLImageElement,
  source: SeamlessWallSource,
  roomId: RoomPlateId,
  maxAnisotropy = 4,
  refLuma?: number,
  sharedWallRgb?: RgbTuple,
  overrideCrop?: SeamlessWallCropRect,
): THREE.CanvasTexture {
  const geom = computeSeamless360RoomGeometry(0);
  const physicalWallAspect = geom.width / geom.height; // 9.6 / 5.0 = 1.92
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  // 1024 / 534 = 1.918 -> exact 1:1 square pixels in 3D world space!
  canvas.height = 534;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});

  if (ctx && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const slicedSheet = isSlicedWallpaperSheetRoom(roomId);

    if (slicedSheet) {
      // Track B: Dedicated sliced wallpaper sheet rooms (`bedroom_cozy`, `candy_bakery`, etc.)
      const stats = probeImageStats(img, source.crop, false, Boolean(source.autoDetectFloorLine));
      const sx = Math.max(0, Math.min(iw - 1, Math.round(source.crop.u0 * iw)));
      const sy = Math.max(0, Math.min(ih - 1, Math.round(source.crop.v0 * ih)));
      const sw = Math.max(1, Math.round((source.crop.u1 - source.crop.u0) * iw));
      const sh = Math.max(1, Math.round((stats.v1 - source.crop.v0) * ih));
      const gain = refLuma ? computeExposureHarmonizeGain(refLuma, stats.avgLuma) : 1;

      const theme = getOrbitEnclosureTheme(roomId);
      const indoor = theme.kind === 'indoor' ? theme : null;
      const wallRgb = sharedWallRgb ?? stats.upperWallRgb;

      paintUnifiedIndoorWallBase(ctx, canvas.width, canvas.height, roomId, wallRgb);

      const baseboardH = 20;
      const crownH = 14;
      const isNaokiFullWall = roomId === 'naoki_bedroom';
      const placement = computeAspectLockedWallPlacement(
        sw,
        sh,
        canvas.width,
        canvas.height,
        physicalWallAspect,
        {
          marginLeftPx: isNaokiFullWall ? 12 : 32,
          marginRightPx: isNaokiFullWall ? 12 : 32,
          marginTopPx: crownH + (isNaokiFullWall ? 2 : 4),
          marginBottomPx: baseboardH - 2,
          maxHeightRatio: isNaokiFullWall ? 0.96 : 0.92,
          verticalAnchor: 'bottom',
        },
      );

      // Tight clean seam blend so artwork stays razor sharp and melts smoothly into cream plaster
      compositeFeatheredArtwork(
        ctx,
        img,
        sx,
        sy,
        sw,
        sh,
        placement.dx,
        placement.dy,
        placement.dw,
        placement.dh,
        {
          gain,
          flipX: source.flipX,
          featherLeftPx: isNaokiFullWall ? 22 : 12,
          featherRightPx: isNaokiFullWall ? 22 : 12,
          featherTopPx: isNaokiFullWall ? 14 : 8,
          featherBottomPx: 0,
        },
      );

      // Unified crisp crown molding & flush baseboard
      const crownColor = source.crownHex ?? indoor?.trimColor ?? '#FFFBF2';
      ctx.fillStyle = crownColor;
      ctx.fillRect(0, 0, canvas.width, crownH);
      ctx.fillStyle = 'rgba(130, 86, 54, 0.28)';
      ctx.fillRect(0, crownH, canvas.width, 2);

      const baseColor = source.baseboardHex ?? indoor?.baseboardColor ?? '#E8B884';
      const stripY = canvas.height - baseboardH;
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, stripY, canvas.width, baseboardH);
      ctx.fillStyle = 'rgba(130, 82, 50, 0.36)';
      ctx.fillRect(0, stripY, canvas.width, 2);
      ctx.fillStyle = 'rgba(255, 248, 232, 0.30)';
      ctx.fillRect(0, stripY + 2, canvas.width, 3);
      ctx.fillStyle = 'rgba(104, 68, 42, 0.16)';
      ctx.fillRect(0, canvas.height - 4, canvas.width, 4);
    } else {
      // Track A: Full-bleed, 100% opaque, razor-sharp flat back-wall elevation (ZERO blur/fog!)
      const activeCrop = overrideCrop ?? source.crop;
      const stats = probeImageStats(img, activeCrop, false, false);
      const sx = Math.max(0, Math.min(iw - 1, Math.round(activeCrop.u0 * iw)));
      const sy = Math.max(0, Math.min(ih - 1, Math.round(activeCrop.v0 * ih)));
      const sw = Math.max(1, Math.round((activeCrop.u1 - activeCrop.u0) * iw));
      const sh = Math.max(1, Math.round((activeCrop.v1 - activeCrop.v0) * ih));
      const gain =
        refLuma && !isFullSeamlessElevationRoom(roomId)
          ? computeExposureHarmonizeGain(refLuma, stats.avgLuma)
          : 1;

      const srcAspect = sw / Math.max(1, sh);
      const needsArchitecturalPadding = srcAspect < 1.64;

      if (needsArchitecturalPadding) {
        // Render narrow flat back wall at EXACT 1:1 physical aspect (ZERO stretch!)
        const placement = computeAspectLockedWallPlacement(
          sw,
          sh,
          canvas.width,
          canvas.height,
          physicalWallAspect,
          {marginLeftPx: 0, marginRightPx: 0, marginTopPx: 0, marginBottomPx: 0, maxHeightRatio: 1},
        );
        const dx = Math.max(1, Math.round(placement.dx));
        const dw = Math.min(canvas.width - dx * 2, Math.max(2, Math.round(placement.dw)));

        // Draw crisp 1:1 artwork first in the center
        ctx.save();
        if (Math.abs(gain - 1) > 0.015) {
          ctx.filter = `brightness(${gain.toFixed(3)})`;
        }
        if (source.flipX) {
          ctx.translate(dx + dw, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, canvas.height);
        } else {
          ctx.drawImage(img, sx, sy, sw, sh, dx, 0, dw, canvas.height);
        }
        ctx.restore();

        if (source.stripeTileCrop) {
          // Seamless 1:1 mirror-tiled wallpaper extension for striped/tiled rooms
          // (guarantees pixel-identical stripes, crown beam, tile wainscoting & baseboard!)
          const tc = source.stripeTileCrop;
          const tsx = Math.max(0, Math.min(iw - 1, Math.round(tc.u0 * iw)));
          const tsy = Math.max(0, Math.min(ih - 1, Math.round(tc.v0 * ih)));
          const tsw = Math.max(2, Math.round((tc.u1 - tc.u0) * iw));
          const tsh = Math.max(2, Math.round((tc.v1 - tc.v0) * ih));
          const tileW = Math.max(24, Math.round((tsw / Math.max(1, tsh)) * canvas.height));

          const drawMirrorTiledBand = (bandX: number, bandW: number, anchorRight: boolean) => {
            if (bandW <= 0) return;
            ctx.save();
            ctx.beginPath();
            ctx.rect(bandX, 0, bandW, canvas.height);
            ctx.clip();
            if (Math.abs(gain - 1) > 0.015) {
              ctx.filter = `brightness(${gain.toFixed(3)})`;
            }
            const steps = Math.ceil(bandW / tileW) + 1;
            for (let k = 0; k < steps; k++) {
              const xPos = anchorRight ? bandX + bandW - (k + 1) * tileW : bandX + k * tileW;
              const mirror = k % 2 === 1;
              ctx.save();
              if (mirror) {
                ctx.translate(xPos + tileW, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(img, tsx, tsy, tsw, tsh, 0, 0, tileW, canvas.height);
              } else {
                ctx.drawImage(img, tsx, tsy, tsw, tsh, xPos, 0, tileW, canvas.height);
              }
              ctx.restore();
            }
            ctx.restore();
          };

          drawMirrorTiledBand(0, dx + 1, true);
          drawMirrorTiledBand(dx + dw - 1, canvas.width - (dx + dw - 1), false);
        } else {
          // Sample sanitized per-row median RGB right inside left & right edges of the drawn artwork
          // so crown molding, wall paint, wainscoting rail, and baseboard extend seamlessly WITHOUT
          // ever smearing window leaves, vines, or furniture horizontally across the wall!
          try {
            const sampleBandW = Math.max(4, Math.min(10, Math.floor(dw * 0.03)));
            const leftData = ctx.getImageData(dx + 2, 0, sampleBandW, canvas.height).data;
            const rightData = ctx.getImageData(
              Math.max(dx + 2, dx + dw - sampleBandW - 2),
              0,
              sampleBandW,
              canvas.height,
            ).data;
            const cleanWallRgb = sharedWallRgb ?? stats.upperWallRgb;

            const fillEdgeStrip = (
              band: Uint8ClampedArray,
              destX: number,
              destW: number,
            ) => {
              if (destW <= 0) return;
              const rs = new Uint8Array(sampleBandW);
              const gs = new Uint8Array(sampleBandW);
              const bs = new Uint8Array(sampleBandW);
              const mid = sampleBandW >> 1;
              const rawProfile = new Uint8Array(canvas.height * 3);
              for (let y = 0; y < canvas.height; y++) {
                const rowBase = y * sampleBandW * 4;
                for (let k = 0; k < sampleBandW; k++) {
                  const idx = rowBase + k * 4;
                  rs[k] = band[idx];
                  gs[k] = band[idx + 1];
                  bs[k] = band[idx + 2];
                }
                rs.sort();
                gs.sort();
                bs.sort();
                const pIdx = y * 3;
                rawProfile[pIdx] = rs[mid];
                rawProfile[pIdx + 1] = gs[mid];
                rawProfile[pIdx + 2] = bs[mid];
              }

              const safeProfile = sanitizeEdgeColumnProfile(rawProfile, canvas.height, cleanWallRgb);
              const outImg = ctx.createImageData(destW, canvas.height);
              const outPx = outImg.data;
              for (let y = 0; y < canvas.height; y++) {
                const pIdx = y * 3;
                const mr = safeProfile[pIdx];
                const mg = safeProfile[pIdx + 1];
                const mb = safeProfile[pIdx + 2];
                const dstRow = y * destW * 4;
                for (let x = 0; x < destW; x++) {
                  const dIdx = dstRow + x * 4;
                  outPx[dIdx] = mr;
                  outPx[dIdx + 1] = mg;
                  outPx[dIdx + 2] = mb;
                  outPx[dIdx + 3] = 255;
                }
              }
              ctx.putImageData(outImg, destX, 0);
            };

            fillEdgeStrip(leftData, 0, dx + 2);
            fillEdgeStrip(rightData, dx + dw - 2, canvas.width - (dx + dw - 2));
          } catch {
            // Fallback: draw full-bleed if canvas readback is restricted
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          }
        }
      } else {
        ctx.save();
        if (Math.abs(gain - 1) > 0.015) {
          ctx.filter = `brightness(${gain.toFixed(3)})`;
        }
        if (source.flipX) {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      }

      if (source.whiteCutoutCleanup) {
        try {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const theme = getOrbitEnclosureTheme(roomId);
          const indoor = theme.kind === 'indoor' ? theme : null;
          const wallRgb = sharedWallRgb ?? parseHexToRgb(indoor?.stripeA ?? '#FBF0D1');
          const baseboardRgb = parseHexToRgb(indoor?.baseboardColor ?? '#FCF5E4');
          const outlineRgb = {r: 138, g: 92, b: 56};
          const vSpan = Math.max(0.05, activeCrop.v1 - activeCrop.v0);
          const ebV = source.whiteCutoutCleanup.elevatedBaseboardV;
          const elevatedBaseboardBandPx = ebV
            ? {
                topY: ((ebV.top - activeCrop.v0) / vSpan) * canvas.height,
                bottomY: ((ebV.bottom - activeCrop.v0) / vSpan) * canvas.height,
              }
            : undefined;
          normalizeFlatElevationWhiteFloorCutout(imgData.data, canvas.width, canvas.height, {
            wallRgb,
            baseboardRgb,
            outlineRgb,
            baseboardHeightPx: source.whiteCutoutCleanup.baseboardHeightPx,
            elevatedBaseboardBandPx,
            extendExistingBaseboardOnly: source.whiteCutoutCleanup.extendExistingBaseboardOnly,
          });
          ctx.putImageData(imgData, 0, 0);
        } catch {
          // Ignore if canvas readback is restricted
        }
      }

      // Optional flush baseboard only when explicitly declared (e.g. living_stairs north)
      if (source.baseboardHex && source.isDedicatedElevation) {
        const stripH = 18;
        const stripY = canvas.height - stripH;
        ctx.fillStyle = source.baseboardHex;
        ctx.fillRect(0, stripY, canvas.width, stripH);
        ctx.fillStyle = 'rgba(130, 82, 50, 0.36)';
        ctx.fillRect(0, stripY, canvas.width, 2);
      }

      // Ultra-subtle floor contact shadow (4px) + gentle corner crease shadow (18px)
      ctx.fillStyle = 'rgba(104, 68, 42, 0.14)';
      ctx.fillRect(0, canvas.height - 4, canvas.width, 4);

      const aoW = 18;
      const leftAo = ctx.createLinearGradient(0, 0, aoW, 0);
      leftAo.addColorStop(0, 'rgba(116, 80, 54, 0.11)');
      leftAo.addColorStop(1, 'rgba(116, 80, 54, 0)');
      ctx.fillStyle = leftAo;
      ctx.fillRect(0, 0, aoW, canvas.height);

      const rightAo = ctx.createLinearGradient(canvas.width - aoW, 0, canvas.width, 0);
      rightAo.addColorStop(0, 'rgba(116, 80, 54, 0)');
      rightAo.addColorStop(1, 'rgba(116, 80, 54, 0.11)');
      ctx.fillStyle = rightAo;
      ctx.fillRect(canvas.width - aoW, 0, aoW, canvas.height);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Analyzes an indoor POV image on an offscreen 160x90 probe to detect its flat central
 * back-wall rectangle and whether the image is a sharply angled 3/4 diagonal shot.
 */
export function analyzeIndoorWallImage(
  img: HTMLImageElement,
  fallbackCrop: SeamlessWallCropRect,
): DetectedBackWallRect {
  const geom = computeSeamless360RoomGeometry(0);
  const targetAspect = geom.width / geom.height;
  const pw = 160;
  const ph = 90;
  const probe = document.createElement('canvas');
  probe.width = pw;
  probe.height = ph;
  const pCtx = probe.getContext('2d', {willReadFrequently: true});
  if (!pCtx || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return {...fallbackCrop, isDiagonal: false};
  }
  pCtx.drawImage(img, 0, 0, pw, ph);
  try {
    const rgba = pCtx.getImageData(0, 0, pw, ph).data;
    return detectFlatBackWallRect(rgba, pw, ph, targetAspect, fallbackCrop);
  } catch {
    return {...fallbackCrop, isDiagonal: false};
  }
}

/**
 * Paints a continuous 360° storybook sky, soft clouds, and distant pastel hills/hedges backdrop
 * across the outdoor cylinder before compositing 1:1 unstretched outdoor quadrant plates.
 */
function paintContinuousOutdoorSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  kind: OutdoorPanoramaKind,
  skyTopHex: string,
  skyMidHex: string,
  pxAspect: number,
) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
  skyGrad.addColorStop(0, skyTopHex);
  skyGrad.addColorStop(0.58, skyMidHex);
  skyGrad.addColorStop(
    1,
    kind === 'beach' || kind === 'pool'
      ? '#f3e3bd'
      : kind === 'street' || kind === 'train_station'
        ? '#f2e8d4'
        : '#d3eab8',
  );
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Fluffy pastel clouds scaled by 1/pxAspect so they remain round on the 3D cylinder
  ctx.save();
  const clouds: Array<[number, number, number]> = [
    [160, 92, 34], [480, 118, 28], [820, 84, 38], [1160, 108, 30],
    [1490, 90, 36], [1840, 114, 28], [2160, 88, 34], [2440, 106, 26],
  ];
  for (const [cx, cy, r] of clouds) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1 / pxAspect, 1);
    ctx.fillStyle = 'rgba(255, 253, 245, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.arc(-r * 0.85, r * 0.25, r * 0.72, 0, Math.PI * 2);
    ctx.arc(r * 0.9, r * 0.22, r * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Gentle distant rolling meadow hills / hedge line near the lower horizon (wraps seamlessly 0..canvasW)
  const hillColor =
    kind === 'beach'
      ? '#b5e3ea'
      : kind === 'night_market'
        ? '#8c7e98'
        : kind === 'street' || kind === 'train_station'
          ? '#c7dfb5'
          : '#b7dc9e';
  ctx.fillStyle = hillColor;
  ctx.beginPath();
  ctx.moveTo(0, canvasH);
  for (let x = 0; x <= canvasW; x += 32) {
    const t = (x / canvasW) * Math.PI * 2;
    const hy = canvasH * 0.76 + Math.sin(t * 4) * 16 + Math.cos(t * 8) * 7;
    ctx.lineTo(x, hy);
  }
  ctx.lineTo(canvasW, canvasH);
  ctx.closePath();
  ctx.fill();
}

/**
 * Paints a charming Bluey-style outdoor architectural divider right over a quadrant seam
 * between two distinct outdoor POV plates. Scales horizontally by 1 / pxAspect so lamps,
 * tree crowns, and blossoms render 100% round in 3D space (zero oval stretching!).
 */
function paintOutdoorSeamTransition(
  ctx: CanvasRenderingContext2D,
  seamX: number,
  canvasW: number,
  canvasH: number,
  kind: OutdoorPanoramaKind,
  pxAspect: number,
) {
  const drawAt = (cx: number) => {
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(1 / Math.max(0.5, pxAspect), 1);

    const ink = '#8F6248';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (kind === 'street' || kind === 'train_station' || kind === 'night_market') {
      // Full opaque boulevard tree + warm vintage lamp + wide pastel brick planter box
      // so adjacent storefronts transition cleanly with zero ghostly fadeouts!
      const canopyY = Math.round(canvasH * 0.34);
      const baseTop = Math.round(canvasH * 0.78);

      // Sturdy tree trunk behind planter
      ctx.fillStyle = '#C99B72';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-17, canopyY + 12, 34, baseTop - canopyY, 8);
      ctx.fill();
      ctx.stroke();

      // Secondary upper branch
      ctx.beginPath();
      ctx.moveTo(-4, canopyY + 58);
      ctx.lineTo(-32, canopyY + 24);
      ctx.moveTo(6, canopyY + 50);
      ctx.lineTo(34, canopyY + 18);
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#C99B72';
      ctx.stroke();

      // Wide lush multi-puff street-tree canopy covering the entire upper seam
      const treePuffs: Array<[number, number, number, string]> = [
        [-48, canopyY + 16, 42, '#97CB8F'],
        [48, canopyY + 14, 42, '#97CB8F'],
        [-30, canopyY - 26, 46, '#AEDD9E'],
        [32, canopyY - 24, 44, '#A8D89A'],
        [0, canopyY - 46, 52, '#BCE6AE'],
        [0, canopyY + 6, 48, '#B4E0A4'],
        [-16, canopyY - 6, 36, '#C8ECA4'],
      ];
      for (const [ox, oy, r, col] of treePuffs) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(116, 86, 58, 0.44)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Cozy vintage streetlamp nestled beside the tree trunk
      const lampX = 28;
      const poleTop = Math.round(canvasH * 0.32);
      ctx.fillStyle = kind === 'night_market' ? '#A67A62' : '#739197';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(lampX - 5, poleTop, 10, baseTop - poleTop + 8, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 234, 168, 0.46)';
      ctx.beginPath();
      ctx.arc(lampX, poleTop - 12, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF6CF';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(lampX, poleTop - 12, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = kind === 'night_market' ? '#D9866A' : '#637E84';
      ctx.beginPath();
      ctx.arc(lampX, poleTop - 22, 11, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dense pastel flower hedge spanning wide across the planter
      const bushColors = ['#97CB8F', '#B2E0A6', '#A4D69A', '#C1E8B4'];
      const puffs: Array<[number, number, number]> = [
        [-48, baseTop - 8, 28],
        [48, baseTop - 8, 28],
        [-24, baseTop - 22, 30],
        [24, baseTop - 20, 30],
        [0, baseTop - 28, 34],
      ];
      puffs.forEach(([ox, oy, r], idx) => {
        ctx.fillStyle = bushColors[idx % bushColors.length];
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(116, 86, 58, 0.48)';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      const flowers: Array<[number, number, string]> = [
        [-42, baseTop - 16, '#FAD0C4'],
        [-16, baseTop - 32, '#FFE699'],
        [10, baseTop - 26, '#F7B7C5'],
        [38, baseTop - 14, '#FFF7DE'],
        [0, baseTop - 14, '#FAD0C4'],
        [24, baseTop - 32, '#FFE699'],
      ];
      for (const [fx, fy, col] of flowers) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx, fy, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wide warm terracotta sidewalk planter box anchoring seam cleanly to ground
      ctx.fillStyle = '#E3AE7A';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-62, baseTop, 124, canvasH - baseTop + 4, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F2CA9B';
      ctx.fillRect(-66, baseTop - 6, 132, 12);
      ctx.strokeRect(-66, baseTop - 6, 132, 12);
    } else if (kind === 'pool') {
      // Lush resort wooden pergola column + wide sandstone hedge planter + tropical palm crown
      const colTop = Math.round(canvasH * 0.2);
      const baseTop = Math.round(canvasH * 0.72);

      // Resort pergola post
      ctx.fillStyle = '#E5BA88';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-16, colTop, 32, canvasH - colTop, 5);
      ctx.fill();
      ctx.stroke();

      // Overhead spreading tropical palm fronds
      const frondSpecs: Array<[number, number, number, string]> = [
        [-2.75, 52, 16, '#8EC98A'],
        [-2.25, 58, 17, '#A4D89C'],
        [-1.65, 54, 16, '#B8E5AA'],
        [-1.0, 56, 17, '#A4D89C'],
        [-0.4, 52, 16, '#8EC98A'],
        [0.15, 48, 15, '#9BD194'],
      ];
      for (const [ang, rx, ry, col] of frondSpecs) {
        ctx.save();
        ctx.translate(0, colTop + 14);
        ctx.rotate(ang);
        ctx.fillStyle = col;
        ctx.strokeStyle = 'rgba(110, 88, 60, 0.52)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(rx * 0.85, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Lush tropical hedge cluster hiding pool-wall height transitions
      const bushes: Array<[number, number, number, string]> = [
        [-58, baseTop - 4, 34, '#8FC78C'],
        [58, baseTop - 4, 34, '#8FC78C'],
        [-32, baseTop - 26, 38, '#A6D89E'],
        [32, baseTop - 24, 38, '#A6D89E'],
        [0, baseTop - 36, 44, '#BCE6AE'],
      ];
      for (const [ox, oy, r, col] of bushes) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(110, 86, 58, 0.46)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Bright resort hibiscus blossoms
      for (const [fx, fy, col] of [
        [-42, baseTop - 16, '#FF9EAB'],
        [14, baseTop - 34, '#FFE38E'],
        [44, baseTop - 12, '#FF9EAB'],
        [-12, baseTop - 22, '#FFF3C4'],
      ] as Array<[number, number, string]>) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx, fy, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wide sandstone resort planter wall at ground level
      ctx.fillStyle = '#F2DAB4';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-72, baseTop, 144, canvasH - baseTop + 4, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FAEAD0';
      ctx.fillRect(-76, baseTop - 7, 152, 13);
      ctx.strokeRect(-76, baseTop - 7, 152, 13);
    } else if (kind === 'beach') {
      // Coastal twin-palm grove + wide sandy dune & tropical hibiscus bushes
      // completely hiding ocean-vs-sand edge cuts behind natural beach scenery!
      const drawCurvedPalm = (
        baseX: number,
        topX: number,
        topY: number,
        trunkW: number,
        scale: number,
      ) => {
        ctx.save();
        ctx.strokeStyle = ink;
        ctx.lineWidth = trunkW + 4.4;
        ctx.beginPath();
        ctx.moveTo(baseX, canvasH - 12);
        ctx.quadraticCurveTo((baseX + topX) * 0.5 + (topX - baseX) * 0.35, (canvasH + topY) * 0.5, topX, topY);
        ctx.stroke();

        ctx.strokeStyle = '#DFB17E';
        ctx.lineWidth = trunkW;
        ctx.beginPath();
        ctx.moveTo(baseX, canvasH - 12);
        ctx.quadraticCurveTo((baseX + topX) * 0.5 + (topX - baseX) * 0.35, (canvasH + topY) * 0.5, topX, topY);
        ctx.stroke();

        // Lush arching palm fronds
        const fronds: Array<[number, number, number, string]> = [
          [-2.95, 58 * scale, 16 * scale, '#8DC988'],
          [-2.4, 64 * scale, 17 * scale, '#A5DA9B'],
          [-1.75, 58 * scale, 16 * scale, '#BBE6AE'],
          [-1.1, 62 * scale, 17 * scale, '#A5DA9B'],
          [-0.45, 58 * scale, 16 * scale, '#8DC988'],
          [0.15, 50 * scale, 15 * scale, '#9BD294'],
        ];
        for (const [ang, rx, ry, col] of fronds) {
          ctx.save();
          ctx.translate(topX, topY);
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.strokeStyle = 'rgba(110, 88, 60, 0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(rx * 0.82, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        // Cute coconuts at palm crown
        ctx.fillStyle = '#B87E52';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        for (const [cxOff, cyOff] of [[-7, 8], [7, 8], [0, 14]]) {
          ctx.beginPath();
          ctx.arc(topX + cxOff, topY + cyOff, 6.5 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      };

      drawCurvedPalm(-16, -34, Math.round(canvasH * 0.24), 18, 1.02);
      drawCurvedPalm(18, 38, Math.round(canvasH * 0.32), 15, 0.88);

      // Wide rolling golden sand dune + coastal sea-grass bushes anchoring the entire base
      const duneY = Math.round(canvasH * 0.78);
      ctx.fillStyle = '#F5DFB0';
      ctx.strokeStyle = 'rgba(143, 98, 72, 0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, canvasH + 6, 98, canvasH - duneY + 18, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      const duneBushes: Array<[number, number, number, string]> = [
        [-64, duneY + 16, 26, '#9AD092'],
        [62, duneY + 18, 26, '#9AD092'],
        [-32, duneY + 4, 30, '#AFDE9F'],
        [30, duneY + 6, 30, '#AFDE9F'],
        [0, duneY - 4, 34, '#C0E8AE'],
      ];
      for (const [ox, oy, r, col] of duneBushes) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(112, 86, 56, 0.44)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      for (const [fx, fy, col] of [
        [-40, duneY + 8, '#FFA7B4'],
        [0, duneY - 8, '#FFE494'],
        [36, duneY + 10, '#FFA7B4'],
      ] as Array<[number, number, string]>) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx, fy, 5.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Wide lush Bluey storybook oak tree + wide rolling pastel garden bushes
      const trunkW = 34;
      const canopyY = Math.round(canvasH * 0.42);
      ctx.fillStyle = '#CFA178';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-trunkW / 2, canopyY, trunkW, canvasH - canopyY, 7);
      ctx.fill();
      ctx.stroke();

      const leaves: Array<[number, number, number, string]> = [
        [-58, canopyY + 16, 48, '#9CD092'],
        [58, canopyY + 14, 48, '#9CD092'],
        [-34, canopyY - 30, 50, '#B2E0A2'],
        [36, canopyY - 28, 48, '#AEDD9E'],
        [0, canopyY - 52, 58, '#C2E9B2'],
        [0, canopyY + 6, 54, '#B7E2A6'],
      ];
      for (const [ox, oy, r, col] of leaves) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(112, 86, 56, 0.44)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      const hedgeY = canvasH - 18;
      for (const [ox, oy, r, col] of [
        [-64, hedgeY, 32, '#94C98C'],
        [64, hedgeY, 32, '#94C98C'],
        [-30, hedgeY - 12, 36, '#A9D99B'],
        [30, hedgeY - 12, 36, '#A9D99B'],
        [0, hedgeY - 18, 40, '#BCE6AE'],
      ] as Array<[number, number, number, string]>) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(112, 86, 56, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  drawAt(seamX);
  if (seamX <= 140) {
    drawAt(seamX + canvasW);
  } else if (seamX >= canvasW - 140) {
    drawAt(seamX - canvasW);
  }
}

/**
 * Stitches 4 outdoor POV plates (front, side, reverse, corner) horizontally into a seamless
 * 360° wraparound panoramic cylinder texture with crisp full-width panels, harmonized horizons,
 * continuous sky backdrop, and lush opaque aspect-corrected storybook dividers.
 */
export function buildOutdoorPanoramaCanvasTexture(
  images: readonly HTMLImageElement[],
  sources: readonly SeamlessWallSource[],
  roomId: RoomPlateId,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const geom = computeSeamless360RoomGeometry(0);
  const quadrantArcMeters = (2 * Math.PI * geom.outdoorRadius) / 4; // 14.451m
  const quadrantPhysicalAspect = quadrantArcMeters / geom.outdoorHeight; // 2.223

  const canvas = document.createElement('canvas');
  canvas.width = 2560;
  canvas.height = 576;
  const ctx = canvas.getContext('2d');

  if (ctx && images.length > 0) {
    const count = 4;
    const panelW = canvas.width / count; // 640px per 90° quadrant
    const pxAspect = quadrantPhysicalAspect / (panelW / canvas.height); // ~2.001
    const theme = getOrbitEnclosureTheme(roomId);
    const outdoorKind: OutdoorPanoramaKind =
      theme.kind === 'outdoor' ? theme.panorama : 'street';

    // Probe every quadrant first so horizons, sky palette, & exposure harmonize cleanly to panel 0
    const stats = images.map((img, i) => {
      const src = sources[i % sources.length];
      return probeImageStats(img, src.crop, true, Boolean(src.autoDetectFloorLine));
    });
    const refLuma = stats[0]?.avgLuma ?? 215;
    const refV1 = stats[0]?.v1 ?? 0.74;
    const refSkyTop = stats[0]?.skyTopHex ?? '#cbe6fa';
    const refSkyMid = stats[0]?.skyMidHex ?? '#eaf5fc';

    // Pass 0: Continuous 360° sky gradient + fluffy clouds + distant rolling horizon
    paintContinuousOutdoorSkyBackdrop(
      ctx,
      canvas.width,
      canvas.height,
      outdoorKind,
      refSkyTop,
      refSkyMid,
      pxAspect,
    );

    // Pass 1: Draw all 4 quadrants crisply edge-to-edge with harmonized horizons (ZERO ghostly fades!)
    for (let i = 0; i < count; i++) {
      const img = images[i % images.length];
      const src = sources[i % sources.length];
      const st = stats[i % stats.length];
      if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) continue;

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const syncedV1 = i === 0 ? st.v1 : harmonizeOutdoorHorizonV(refV1, st.v1, 0.03);
      const sx = Math.max(0, Math.min(iw - 1, Math.round(src.crop.u0 * iw)));
      const sy = Math.max(0, Math.min(ih - 1, Math.round(src.crop.v0 * ih)));
      const sw = Math.max(1, Math.round((src.crop.u1 - src.crop.u0) * iw));
      const sh = Math.max(1, Math.round((syncedV1 - src.crop.v0) * ih));
      const gain = i === 0 ? 1 : computeExposureHarmonizeGain(refLuma, st.avgLuma);

      const placement = computeAspectLockedWallPlacement(
        sw,
        sh,
        panelW,
        canvas.height,
        quadrantPhysicalAspect,
        {
          marginLeftPx: 0,
          marginRightPx: 0,
          marginTopPx: 4,
          marginBottomPx: 4,
          maxHeightRatio: 0.99,
          verticalAnchor: 'bottom',
        },
      );

      // Keep panels opaque right to the seam edge (4px micro-blend) so buildings, beaches & pools
      // never fade ghostily into the sky behind the lush storybook seam bridge!
      const fillFullWidth = placement.dw >= panelW * 0.86;
      const dstX = fillFullWidth ? i * panelW : i * panelW + placement.dx;
      const dstW = fillFullWidth ? panelW + 1 : placement.dw;

      compositeFeatheredArtwork(
        ctx,
        img,
        sx,
        sy,
        sw,
        sh,
        dstX,
        placement.dy,
        dstW,
        placement.dh,
        {
          gain,
          flipX: src.flipX,
          featherLeftPx: 4,
          featherRightPx: 4,
          featherTopPx: 20,
          featherBottomPx: 0,
        },
      );
    }

    // Pass 2: Lush opaque storybook outdoor bridges at quadrant transitions (aspect-corrected!)
    for (let i = 0; i < count; i++) {
      const seamX = ((i + 1) * panelW) % canvas.width;
      paintOutdoorSeamTransition(ctx, seamX, canvas.width, canvas.height, outdoorKind, pxAspect);
    }

    // Pass 3: Subtle continuous bottom sidewalk/meadow ground anchor strip flush with 3D ground disc
    const skirtH = 14;
    const skirtColor =
      outdoorKind === 'street' || outdoorKind === 'train_station'
        ? '#EDE1CC'
        : outdoorKind === 'beach'
          ? '#F3DFB4'
          : outdoorKind === 'pool'
            ? '#F3DBAE'
            : outdoorKind === 'night_market'
              ? '#D9BEA2'
              : '#B7DE9E';
    const skirtGrad = ctx.createLinearGradient(0, canvas.height - skirtH * 1.8, 0, canvas.height);
    skirtGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    skirtGrad.addColorStop(0.55, skirtColor);
    skirtGrad.addColorStop(1, skirtColor);
    ctx.fillStyle = skirtGrad;
    ctx.fillRect(0, canvas.height - skirtH * 2, canvas.width, skirtH * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Measures both average luminance and dominant upper-wall RGB tint from a room's primary wall
 * so East/South/West walls harmonize cleanly in exposure and continuous wall color.
 */
export function measureWallSourceReference(
  img: HTMLImageElement,
  source: SeamlessWallSource,
): {avgLuma: number; upperWallRgb: RgbTuple} {
  const stats = probeImageStats(img, source.crop, false, Boolean(source.autoDetectFloorLine));
  return {avgLuma: stats.avgLuma, upperWallRgb: stats.upperWallRgb};
}

/**
 * Helper to compute average luminance of a loaded image's main wall region.
 */
export function measureWallSourceLuma(img: HTMLImageElement, source: SeamlessWallSource): number {
  return probeImageStats(img, source.crop, false, Boolean(source.autoDetectFloorLine)).avgLuma;
}
