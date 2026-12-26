import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  FULL3D_LIVING_25D_PALETTE,
  getFull3DFurnitureFootprints,
  isFull3DSpawnPointClear,
} from './full3dLivingRoom';
import {buildFull3DTownWorld} from './full3dTownWorld';
import {
  resolveFull3DVisualStyle,
  shouldShowActorOutlines,
  shouldSuppressPastelWash,
} from './stageLogic';
import {
  FULL3D_BATHROOM_25D_PALETTE,
  FULL3D_BEDROOM_25D_PALETTE,
  FULL3D_KITCHEN_25D_PALETTE,
} from './full3dRoomsBatch1';
import {
  FULL3D_HOSPITAL_25D_PALETTE,
  FULL3D_LIVING_SOFA_25D_PALETTE,
  FULL3D_SCHOOL_25D_PALETTE,
} from './full3dRoomsBatch2';
import {FULL3D_NAOKI_BEDROOM_PALETTE} from './full3dNaokiBedroom';
import {
  FULL3D_CITY_STREET_25D_PALETTE,
  FULL3D_FIRE_STATION_25D_PALETTE,
  FULL3D_POLICE_STATION_25D_PALETTE,
} from './full3dRoomsBatch3';
import {
  FULL3D_BAKERY_CAFE_25D_PALETTE,
  FULL3D_LIBRARY_BOOKSHOP_25D_PALETTE,
  FULL3D_SUPERMARKET_25D_PALETTE,
} from './full3dRoomsBatch4';
import {
  FULL3D_GYM_PASTEL_25D_PALETTE,
  FULL3D_PLAYGROUND_25D_PALETTE,
  FULL3D_POOL_SUNNY_25D_PALETTE,
} from './full3dRoomsBatch5';
import {
  FULL3D_BEACH_PIER_25D_PALETTE,
  FULL3D_STUDIO_SUNLIT_25D_PALETTE,
  FULL3D_TREEHOUSE_25D_PALETTE,
} from './full3dRoomsBatch6';
import {
  FULL3D_JOGLO_25D_PALETTE,
  FULL3D_TATAMI_25D_PALETTE,
  FULL3D_VILLA_BALI_25D_PALETTE,
} from './full3dRoomsBatch7';
import {
  FULL3D_ATTIC_LOFT_25D_PALETTE,
  FULL3D_BEACH_BUNGALOW_25D_PALETTE,
  FULL3D_CABIN_PINE_25D_PALETTE,
} from './full3dRoomsBatch8';
import {
  FULL3D_GREENHOUSE_25D_PALETTE,
  FULL3D_TRAIN_STATION_25D_PALETTE,
  FULL3D_VET_CLINIC_25D_PALETTE,
} from './full3dRoomsBatch9';
import {
  FULL3D_CINEMA_RETRO_25D_PALETTE,
  FULL3D_MUSIC_STUDIO_25D_PALETTE,
  FULL3D_NIGHT_MARKET_25D_PALETTE,
  FULL3D_TOY_WORKSHOP_25D_PALETTE,
} from './full3dRoomsBatch10';
import {
  FULL3D_CAMP_MEADOW_25D_PALETTE,
  FULL3D_FARM_BARN_25D_PALETTE,
  FULL3D_ICE_CREAM_PARLOR_25D_PALETTE,
  FULL3D_LIGHTHOUSE_CLIFF_25D_PALETTE,
} from './full3dRoomsBatch11';
import {
  FULL3D_BOTANICAL_PARK_25D_PALETTE,
  FULL3D_MUSEUM_DINO_25D_PALETTE,
  FULL3D_PET_SHOP_25D_PALETTE,
  FULL3D_PLAYROOM_TOYS_25D_PALETTE,
} from './full3dRoomsBatch12';
import {
  FULL3D_AMUSEMENT_PARK_25D_PALETTE,
  FULL3D_ART_ATELIER_25D_PALETTE,
  FULL3D_CANDY_BAKERY_25D_PALETTE,
  FULL3D_SPACE_PLANETARIUM_25D_PALETTE,
} from './full3dRoomsBatch13';
import {
  buildFull3DRoom,
  computeFull3DRoomBounds,
  FULL3D_SUPPORTED_ROOM_IDS,
  getFull3DRoomFootprints,
  isFull3DRoomSpawnPointClear,
  isFull3DRoomSupported,
} from './full3dRoomRegistry';
import {ROOM_PLATES, RoomPlateId} from './catalog';

test('Full 3D room registry supports all 48 ROOM_PLATES (Batch 0..14 + Kamar Naoki)', () => {
  assert.equal(FULL3D_SUPPORTED_ROOM_IDS.length, ROOM_PLATES.length);
  assert.equal(FULL3D_SUPPORTED_ROOM_IDS.length, 48);
  for (const plate of ROOM_PLATES) {
    assert.equal(isFull3DRoomSupported(plate.id), true, `expected ${plate.id} to support Full 3D`);
  }
  for (const id of FULL3D_SUPPORTED_ROOM_IDS) {
    assert.equal(isFull3DRoomSupported(id), true);
  }
});

test('Full 3D palettes match their 2.5D room plates', () => {
  assert.equal(FULL3D_LIVING_25D_PALETTE.sofaSage, 0x8dceb9);
  assert.equal(FULL3D_LIVING_25D_PALETTE.upperWall, 0xfdf6e2);
  assert.equal(FULL3D_BEDROOM_25D_PALETTE.stripeYellow, 0xf8eeae);
  assert.equal(FULL3D_BEDROOM_25D_PALETTE.stripePistachio, 0xdce5b8);
  assert.equal(FULL3D_KITCHEN_25D_PALETTE.upperWallSage, 0xbfd0b6);
  assert.equal(FULL3D_KITCHEN_25D_PALETTE.fridgeCoral, 0xf4967a);
  assert.equal(FULL3D_BATHROOM_25D_PALETTE.upperWallAqua, 0xbce4dc);
  assert.equal(FULL3D_BATHROOM_25D_PALETTE.duckYellow, 0xfde068);
  assert.equal(FULL3D_LIVING_SOFA_25D_PALETTE.upperWallPeach, 0xfce6c2);
  assert.equal(FULL3D_SCHOOL_25D_PALETTE.chalkboardGreen, 0x3b604e);
  assert.equal(FULL3D_HOSPITAL_25D_PALETTE.upperWallAqua, 0xc4ece2);
  assert.equal(FULL3D_NAOKI_BEDROOM_PALETTE.giantDoorOak, 0xdca064);
  assert.equal(FULL3D_NAOKI_BEDROOM_PALETTE.bedBlanketBlue, 0x6ea2d6);
  assert.equal(FULL3D_CITY_STREET_25D_PALETTE.bakeryYellow, 0xf7df94);
  assert.equal(FULL3D_CITY_STREET_25D_PALETTE.deliMint, 0x9ad8b9);
  assert.equal(FULL3D_FIRE_STATION_25D_PALETTE.brickTerracotta, 0xee926f);
  assert.equal(FULL3D_FIRE_STATION_25D_PALETTE.truckRed, 0xe85a4f);
  assert.equal(FULL3D_POLICE_STATION_25D_PALETTE.wallSkyBlue, 0xb7dff0);
  assert.equal(FULL3D_POLICE_STATION_25D_PALETTE.badgeGold, 0xf9d35c);
  assert.equal(FULL3D_BAKERY_CAFE_25D_PALETTE.tilePeach, 0xf2b594);
  assert.equal(FULL3D_BAKERY_CAFE_25D_PALETTE.wainscotMint, 0x9ad8b6);
  assert.equal(FULL3D_SUPERMARKET_25D_PALETTE.wallMint, 0xc8eee0);
  assert.equal(FULL3D_LIBRARY_BOOKSHOP_25D_PALETTE.bookcaseOak, 0xe6a866);
  assert.equal(FULL3D_PLAYGROUND_25D_PALETTE.grassLight, 0xcbe88c);
  assert.equal(FULL3D_GYM_PASTEL_25D_PALETTE.wallMintA, 0xbcead8);
  assert.equal(FULL3D_POOL_SUNNY_25D_PALETTE.waterAqua, 0x74dcf2);
  assert.equal(FULL3D_BEACH_PIER_25D_PALETTE.seaAqua, 0x84d8dc);
  assert.equal(FULL3D_STUDIO_SUNLIT_25D_PALETTE.wallMintA, 0xc4e4cb);
  assert.equal(FULL3D_TREEHOUSE_25D_PALETTE.plankApricot, 0xf6c27e);
  assert.equal(FULL3D_TATAMI_25D_PALETTE.tatamiSage, 0xdfe4bc);
  assert.equal(FULL3D_JOGLO_25D_PALETTE.teakWarm, 0xe6a662);
  assert.equal(FULL3D_VILLA_BALI_25D_PALETTE.poolTurquoise, 0x6cd8e8);
  assert.equal(FULL3D_CABIN_PINE_25D_PALETTE.pineLogLight, 0xf4bd84);
  assert.equal(FULL3D_ATTIC_LOFT_25D_PALETTE.stripeLilac, 0xd6c7ec);
  assert.equal(FULL3D_BEACH_BUNGALOW_25D_PALETTE.oceanTurquoise, 0x62d8ea);
  assert.equal(FULL3D_GREENHOUSE_25D_PALETTE.tilePeach, 0xe6b692);
  assert.equal(FULL3D_TRAIN_STATION_25D_PALETTE.canopyMint, 0x9eddc0);
  assert.equal(FULL3D_VET_CLINIC_25D_PALETTE.wallMint, 0xbce8d6);
  assert.equal(FULL3D_NIGHT_MARKET_25D_PALETTE.stallMint, 0x9cdbc0);
  assert.equal(FULL3D_CINEMA_RETRO_25D_PALETTE.curtainRose, 0xf29682);
  assert.equal(FULL3D_MUSIC_STUDIO_25D_PALETTE.slatOak, 0xe6a862);
  assert.equal(FULL3D_TOY_WORKSHOP_25D_PALETTE.shelfOak, 0xe6ad74);
  assert.equal(FULL3D_ICE_CREAM_PARLOR_25D_PALETTE.tileMint, 0x9cd8c2);
  assert.equal(FULL3D_CAMP_MEADOW_25D_PALETTE.tentCoral, 0xf49678);
  assert.equal(FULL3D_FARM_BARN_25D_PALETTE.hayGold, 0xfad87c);
  assert.equal(FULL3D_LIGHTHOUSE_CLIFF_25D_PALETTE.rugMint, 0xa2dfd0);
  assert.equal(FULL3D_MUSEUM_DINO_25D_PALETTE.wallSage, 0xc8d4b2);
  assert.equal(FULL3D_BOTANICAL_PARK_25D_PALETTE.pondTurquoise, 0xa6e4d6);
  assert.equal(FULL3D_PLAYROOM_TOYS_25D_PALETTE.wallButter, 0xfef2c6);
  assert.equal(FULL3D_PET_SHOP_25D_PALETTE.tankAqua, 0x9ce2e2);
  assert.equal(FULL3D_AMUSEMENT_PARK_25D_PALETTE.ferrisMint, 0x8cdbc4);
  assert.equal(FULL3D_SPACE_PLANETARIUM_25D_PALETTE.domePeriwinkle, 0x4b639a);
  assert.equal(FULL3D_ART_ATELIER_25D_PALETTE.woodHoney, 0xe6ad6c);
  assert.equal(FULL3D_CANDY_BAKERY_25D_PALETTE.facadePink, 0xfad0dc);
});

test('All 4 Full 3D rooms keep orbit bounds inside walls and center stage spawn spots clear', () => {
  const floorY = -1.105;
  for (const roomId of FULL3D_SUPPORTED_ROOM_IDS) {
    const bounds = computeFull3DRoomBounds(roomId, floorY);
    assert.ok(bounds.maxDistance < bounds.halfW - 0.5, `${roomId}: maxDistance clears East/West`);
    assert.ok(bounds.maxDistance < bounds.halfD - 0.5, `${roomId}: maxDistance clears North/South`);
    assert.ok(bounds.minDistance < bounds.defaultRadius && bounds.defaultRadius <= bounds.maxDistance);
    assert.ok(bounds.cameraY > bounds.floorY + 1.0 && bounds.cameraY < bounds.ceilingY - 1.0);

    // Center actor spawn spot must be clear of furniture in every Full 3D room
    assert.equal(isFull3DRoomSpawnPointClear(roomId, 0, 0.28, 0.45), true, `${roomId}: center spawn clear`);
    assert.equal(isFull3DRoomSpawnPointClear(roomId, 0.72, 0.28, 0.42), true, `${roomId}: partner spawn clear`);
    assert.ok(getFull3DRoomFootprints(roomId).length >= 4, `${roomId}: has furniture footprints`);
  }

  // Living room specific collision checks
  assert.equal(isFull3DSpawnPointClear(0, -1.9, 0.4), false);
  assert.equal(isFull3DSpawnPointClear(-1.95, -0.45, 0.4), false);
  assert.equal(isFull3DSpawnPointClear(3.8, -2.0, 0.4), false);
  assert.ok(getFull3DFurnitureFootprints().length >= 6);
});

const ROOM_TEST_SPECS: Array<{
  roomId: RoomPlateId;
  requiredNames: string[];
  rugName: string;
  minMeshes: number;
  minCelShaders: number;
  minOutlines: number;
}> = [
  {
    roomId: 'living_stairs',
    requiredNames: [
      'room_architecture',
      'hardwood_floor',
      'woven_area_rug',
      'french_patio_doors',
      'arched_door_left',
      'arched_door_right',
      'honey_oak_staircase',
      'family_sofa_3d',
      'oak_coffee_table',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'woven_area_rug',
    minMeshes: 120,
    minCelShaders: 80,
    minOutlines: 40,
  },
  {
    roomId: 'bedroom_cozy',
    requiredNames: [
      'room_architecture',
      'hardwood_floor',
      'bedroom_oval_rug',
      'bedroom_mezzanine',
      'bedroom_second_floor',
      'bedroom_second_floor_deck',
      'bedroom_loft_door',
      'bedroom_loft_window_rose',
      'bedroom_loft_stairs',
      'bedroom_window_west',
      'bedroom_rainbow_art',
      'bedroom_bed_3d',
      'bedroom_nightstand',
      'bedroom_south_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'bedroom_oval_rug',
    minMeshes: 95,
    minCelShaders: 70,
    minOutlines: 45,
  },
  {
    roomId: 'naoki_bedroom',
    requiredNames: [
      'room_architecture',
      'hardwood_floor',
      'naoki_giant_door',
      'naoki_toddler_slide',
      'naoki_play_kitchen',
      'naoki_toy_shelf',
      'naoki_cloud_shelf',
      'naoki_window_east',
      'naoki_toddler_bed',
      'naoki_star_nightstand',
      'naoki_bunny_basket',
      'naoki_play_rug',
      'naoki_ball_pit',
      'naoki_beanbag',
      'naoki_blocks_castle',
      'naoki_wooden_train',
      'naoki_stacking_rings',
      'naoki_south_play_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'naoki_play_rug',
    minMeshes: 180,
    minCelShaders: 140,
    minOutlines: 80,
  },
  {
    roomId: 'kitchen_sunny',
    requiredNames: [
      'room_architecture',
      'hardwood_floor',
      'kitchen_runner_rug',
      'kitchen_casement_window',
      'kitchen_wall_cabinets',
      'kitchen_retro_fridge',
      'kitchen_sink_counter',
      'kitchen_fruit_art',
      'kitchen_dining_set',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'kitchen_runner_rug',
    minMeshes: 70,
    minCelShaders: 50,
    minOutlines: 35,
  },
  {
    roomId: 'bathroom_pastel',
    requiredNames: [
      'room_architecture',
      'porcelain_tile_floor',
      'bathroom_bath_mat',
      'bathroom_pendant_lamp',
      'bathroom_window_west',
      'bathroom_vanity_east',
      'bathroom_bathtub_3d',
      'rubber_ducky_3d',
      'bathroom_south_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'bathroom_bath_mat',
    minMeshes: 65,
    minCelShaders: 45,
    minOutlines: 30,
  },
  {
    roomId: 'living_sofa',
    requiredNames: [
      'room_architecture',
      'hardwood_floor',
      'living_sofa_arched_window',
      'living_sofa_oval_rug',
      'living_sofa_armchair',
      'living_sofa_shelves',
      'living_sofa_lamp_table',
      'living_sofa_west_nook',
      'living_sofa_south_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'living_sofa_oval_rug',
    minMeshes: 80,
    minCelShaders: 60,
    minOutlines: 40,
  },
  {
    roomId: 'school_classroom',
    requiredNames: [
      'room_architecture',
      'hardwood_floor',
      'school_welcome_mat',
      'school_chalkboard',
      'school_alphabet_bunting',
      'school_wall_clock',
      'school_bulletin_board',
      'school_cubby_shelves',
      'school_window_west',
      'school_hallway_door',
      'school_student_desks',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'school_welcome_mat',
    minMeshes: 85,
    minCelShaders: 60,
    minOutlines: 40,
  },
  {
    roomId: 'hospital_room',
    requiredNames: [
      'room_architecture',
      'hardwood_floor',
      'hospital_floor_mat',
      'hospital_rainbow_art',
      'hospital_patient_bed',
      'hospital_bedside_cart',
      'hospital_vital_monitor',
      'hospital_window_west',
      'hospital_south_zone',
      'hospital_ceiling_lamp',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'hospital_floor_mat',
    minMeshes: 75,
    minCelShaders: 55,
    minOutlines: 35,
  },
  {
    roomId: 'city_street',
    requiredNames: [
      'room_architecture',
      'city_road_asphalt',
      'city_crosswalk_marking',
      'city_bakery_storefront',
      'city_terracotta_shop',
      'city_deli_storefront',
      'city_street_trees',
      'city_flower_planters',
      'city_family_car',
      'city_bus_stop_zone',
      'city_street_lamps',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'city_crosswalk_marking',
    minMeshes: 150,
    minCelShaders: 110,
    minOutlines: 70,
  },
  {
    roomId: 'fire_station',
    requiredNames: [
      'room_architecture',
      'concrete_garage_floor',
      'fire_safety_stripe_mat',
      'fire_station_arched_window',
      'fire_station_sign_and_helmets',
      'fire_station_west_gear',
      'fire_station_garage_bay',
      'fire_station_truck_3d',
      'fire_station_south_zone',
      'fire_station_ceiling_lamps',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'fire_safety_stripe_mat',
    minMeshes: 110,
    minCelShaders: 80,
    minOutlines: 50,
  },
  {
    roomId: 'police_station',
    requiredNames: [
      'room_architecture',
      'hardwood_floor',
      'police_welcome_rug',
      'police_community_board',
      'police_golden_star_emblem',
      'police_arched_entrance',
      'police_south_zone',
      'police_ceiling_lamp',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'police_welcome_rug',
    minMeshes: 85,
    minCelShaders: 60,
    minOutlines: 40,
  },
  {
    roomId: 'bakery_cafe',
    requiredNames: [
      'room_architecture',
      'bakery_checker_floor',
      'bakery_cafe_mat',
      'bakery_arched_window',
      'bakery_menu_chalkboard',
      'bakery_wall_shelves',
      'bakery_pastry_showcase_3d',
      'bakery_bistro_tables',
      'bakery_wall_decor',
      'bakery_south_oven_zone',
      'bakery_pendant_lamps',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'bakery_cafe_mat',
    minMeshes: 220,
    minCelShaders: 180,
    minOutlines: 110,
  },
  {
    roomId: 'supermarket_mart',
    requiredNames: [
      'room_architecture',
      'supermarket_terrazzo_floor',
      'supermarket_entry_mat',
      'supermarket_aisle_signs',
      'supermarket_north_shelves',
      'supermarket_west_groceries',
      'supermarket_east_bakery',
      'supermarket_mid_accessories',
      'supermarket_shopping_cart_3d',
      'supermarket_south_checkout',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'supermarket_entry_mat',
    minMeshes: 280,
    minCelShaders: 220,
    minOutlines: 140,
  },
  {
    roomId: 'library_bookshop',
    requiredNames: [
      'room_architecture',
      'hardwood_floor',
      'library_reading_rug',
      'library_arched_window',
      'library_pastel_bunting',
      'library_stocked_bookcases',
      'library_reading_nook_west',
      'library_study_desk_east',
      'library_world_globe_3d',
      'library_rolling_book_cart',
      'library_south_librarian_zone',
      'library_ceiling_lamps',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'library_reading_rug',
    minMeshes: 350,
    minCelShaders: 300,
    minOutlines: 200,
  },
  {
    roomId: 'playground_sunny',
    requiredNames: [
      'playground_landscape_arch',
      'playground_grass_lawn',
      'playground_picket_fence',
      'playground_sandpit_3d',
      'playground_sandpit_surface',
      'playground_tower_slide_3d',
      'playground_swing_set_3d',
      'playground_mid_toys_3d',
      'playground_south_bench_and_toys',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'playground_sandpit_surface',
    minMeshes: 260,
    minCelShaders: 220,
    minOutlines: 150,
  },
  {
    roomId: 'gym_pastel',
    requiredNames: [
      'gym_pastel_architecture',
      'gym_oak_floor',
      'gym_center_exercise_mat',
      'gym_north_studio_mirror',
      'gym_wall_fixtures',
      'gym_hero_equipment_3d',
      'gym_side_accessories_3d',
      'gym_south_lockers_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'gym_center_exercise_mat',
    minMeshes: 150,
    minCelShaders: 110,
    minOutlines: 80,
  },
  {
    roomId: 'pool_sunny',
    requiredNames: [
      'pool_courtyard_architecture',
      'pool_sandstone_deck',
      'pool_east_cabana_booth',
      'pool_sparkling_water_3d',
      'pool_water_surface',
      'pool_west_lounge_zone',
      'pool_east_cooler_zone',
      'pool_south_lounge_and_shower',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'pool_water_surface',
    minMeshes: 160,
    minCelShaders: 120,
    minOutlines: 80,
  },
  {
    roomId: 'beach_pier',
    requiredNames: [
      'beach_coastal_landscape',
      'beach_golden_sand',
      'beach_turquoise_ocean',
      'beach_wooden_pier_and_lighthouse',
      'beach_east_dunes',
      'beach_hero_accessories_3d',
      'beach_south_picnic_and_boat',
      'beach_picnic_blanket',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'beach_picnic_blanket',
    minMeshes: 130,
    minCelShaders: 95,
    minOutlines: 65,
  },
  {
    roomId: 'studio_sunlit',
    requiredNames: [
      'studio_sunlit_architecture',
      'studio_oak_floor',
      'studio_stage_floor_mat',
      'studio_coral_patio_door',
      'studio_center_pendant_lamp',
      'studio_hero_equipment_3d',
      'studio_vintage_camera_3d',
      'studio_south_props_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'studio_stage_floor_mat',
    minMeshes: 140,
    minCelShaders: 100,
    minOutlines: 70,
  },
  {
    roomId: 'house_treehouse',
    requiredNames: [
      'treehouse_cabin_architecture',
      'treehouse_timber_floor',
      'treehouse_woven_rug',
      'treehouse_twin_canopy_windows',
      'treehouse_pastel_bunting',
      'treehouse_side_shelves_3d',
      'treehouse_adventure_props_3d',
      'treehouse_south_clubhouse_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'treehouse_woven_rug',
    minMeshes: 150,
    minCelShaders: 110,
    minOutlines: 75,
  },
  {
    roomId: 'house_tatami',
    requiredNames: [
      'tatami_room_architecture',
      'tatami_woven_floor',
      'tatami_accent_mat',
      'tatami_tokonoma_alcove',
      'tatami_shoji_and_garden',
      'tatami_tea_ceremony_3d',
      'tatami_bonsai_and_lamp',
      'tatami_tansu_cabinet',
      'tatami_south_byobu_zone',
      'tatami_paper_lantern',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'tatami_accent_mat',
    minMeshes: 210,
    minCelShaders: 170,
    minOutlines: 100,
  },
  {
    roomId: 'house_grandma',
    requiredNames: [
      'joglo_teak_architecture',
      'joglo_tegel_floor',
      'joglo_tikar_pandan',
      'joglo_soko_guru_pillars',
      'joglo_gebyok_door_and_art',
      'joglo_krepyak_shutters',
      'joglo_traditional_furniture_3d',
      'joglo_south_bufet_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'joglo_tikar_pandan',
    minMeshes: 240,
    minCelShaders: 190,
    minOutlines: 120,
  },
  {
    roomId: 'house_villa_bali',
    requiredNames: [
      'villa_bali_architecture',
      'villa_limestone_floor',
      'villa_seagrass_rug',
      'villa_rattan_pendant',
      'villa_teak_staircase_3d',
      'villa_pool_and_frangipani_garden',
      'villa_courtyard_pool_water',
      'villa_tropical_accessories_3d',
      'villa_south_resort_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'villa_seagrass_rug',
    minMeshes: 220,
    minCelShaders: 180,
    minOutlines: 110,
  },
  {
    roomId: 'house_cabin_pine',
    requiredNames: [
      'cabin_log_architecture',
      'cabin_pine_floor',
      'cabin_braided_rug',
      'cabin_alpine_pine_forest',
      'cabin_stone_fireplace_3d',
      'cabin_cozy_furniture_3d',
      'cabin_south_adventure_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'cabin_braided_rug',
    minMeshes: 210,
    minCelShaders: 165,
    minOutlines: 95,
  },
  {
    roomId: 'house_attic_loft',
    requiredNames: [
      'attic_aframe_architecture',
      'attic_oak_floor',
      'attic_star_rug',
      'attic_starry_window_and_lights',
      'attic_cozy_props_3d',
      'attic_south_hobby_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'attic_star_rug',
    minMeshes: 210,
    minCelShaders: 165,
    minOutlines: 95,
  },
  {
    roomId: 'house_beach_bungalow',
    requiredNames: [
      'bungalow_coastal_architecture',
      'bungalow_driftwood_floor',
      'bungalow_jute_rug',
      'bungalow_seashell_chime',
      'bungalow_ocean_deck_and_palms',
      'bungalow_coastal_furniture_3d',
      'bungalow_south_nautical_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'bungalow_jute_rug',
    minMeshes: 210,
    minCelShaders: 165,
    minOutlines: 95,
  },
  {
    roomId: 'house_greenhouse',
    requiredNames: [
      'greenhouse_glass_architecture',
      'greenhouse_checker_floor',
      'greenhouse_garden_mat',
      'greenhouse_blossom_garden',
      'greenhouse_hanging_baskets_3d',
      'greenhouse_botanical_props_3d',
      'greenhouse_south_potting_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'greenhouse_garden_mat',
    minMeshes: 220,
    minCelShaders: 175,
    minOutlines: 105,
  },
  {
    roomId: 'station_train',
    requiredNames: [
      'station_canopy_architecture',
      'station_paver_floor',
      'station_welcome_mat',
      'station_railway_hills_3d',
      'station_ticket_booth_3d',
      'station_platform_props_3d',
      'station_south_concourse_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'station_welcome_mat',
    minMeshes: 220,
    minCelShaders: 175,
    minOutlines: 100,
  },
  {
    roomId: 'clinic_vet',
    requiredNames: [
      'vet_clinic_architecture',
      'vet_checker_floor',
      'vet_welcome_mat',
      'vet_north_cabinets_and_art',
      'vet_exam_and_care_3d',
      'vet_south_reception_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'vet_welcome_mat',
    minMeshes: 190,
    minCelShaders: 155,
    minOutlines: 95,
  },
  {
    roomId: 'night_market',
    requiredNames: [
      'night_market_plaza_arch',
      'night_market_cobble_ground',
      'night_market_plaza_medallion',
      'night_market_twilight_horizon',
      'night_market_west_stalls',
      'night_market_east_stalls',
      'night_market_lantern_strings',
      'night_market_south_archway',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'night_market_plaza_medallion',
    minMeshes: 90,
    minCelShaders: 70,
    minOutlines: 40,
  },
  {
    roomId: 'cinema_retro',
    requiredNames: [
      'cinema_retro_architecture',
      'cinema_hardwood_floor',
      'cinema_aisle_runner',
      'cinema_screen_and_marquee',
      'cinema_popcorn_and_posters',
      'cinema_concession_and_plant',
      'cinema_south_seating_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'cinema_aisle_runner',
    minMeshes: 90,
    minCelShaders: 70,
    minOutlines: 40,
  },
  {
    roomId: 'music_studio',
    requiredNames: [
      'music_studio_architecture',
      'music_studio_oak_floor',
      'music_studio_rug',
      'music_studio_control_booth',
      'music_studio_pendant_lamps',
      'music_studio_wall_guitars',
      'music_studio_upright_piano',
      'music_studio_south_lounge',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'music_studio_rug',
    minMeshes: 90,
    minCelShaders: 70,
    minOutlines: 40,
  },
  {
    roomId: 'toy_workshop',
    requiredNames: [
      'toy_workshop_architecture',
      'toy_workshop_oak_floor',
      'toy_workshop_center_mat',
      'toy_workshop_window_and_pegboards',
      'toy_workshop_cubby_shelves',
      'toy_workshop_south_workbench',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'toy_workshop_center_mat',
    minMeshes: 90,
    minCelShaders: 70,
    minOutlines: 40,
  },
  {
    roomId: 'ice_cream_parlor',
    requiredNames: [
      'ice_cream_parlor_architecture',
      'ice_cream_checker_floor',
      'ice_cream_runner_mat',
      'ice_cream_awning_and_art',
      'ice_cream_pendant_lamp',
      'ice_cream_south_booths',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'ice_cream_runner_mat',
    minMeshes: 80,
    minCelShaders: 60,
    minOutlines: 35,
  },
  {
    roomId: 'camp_meadow',
    requiredNames: [
      'camp_meadow_landscape',
      'camp_meadow_grass',
      'camp_picnic_blanket',
      'camp_striped_tent_and_bunting',
      'camp_campfire_and_logs',
      'camp_south_trailhead',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'camp_picnic_blanket',
    minMeshes: 80,
    minCelShaders: 60,
    minOutlines: 35,
  },
  {
    roomId: 'farm_barn',
    requiredNames: [
      'farm_barn_architecture',
      'farm_barn_plank_floor',
      'farm_barn_rug',
      'farm_barn_doors_and_windmill',
      'farm_barn_hay_and_tools',
      'farm_barn_south_harvest',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'farm_barn_rug',
    minMeshes: 80,
    minCelShaders: 60,
    minOutlines: 35,
  },
  {
    roomId: 'lighthouse_cliff',
    requiredNames: [
      'lighthouse_gallery_architecture',
      'lighthouse_plank_floor',
      'lighthouse_coastal_rug',
      'lighthouse_window_and_telescope',
      'lighthouse_shells_and_stairs',
      'lighthouse_south_captain_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'lighthouse_coastal_rug',
    minMeshes: 80,
    minCelShaders: 60,
    minOutlines: 35,
  },
  {
    roomId: 'museum_dino',
    requiredNames: [
      'museum_dino_architecture',
      'museum_checker_floor',
      'museum_gallery_mat',
      'museum_trex_fossil_3d',
      'museum_fossil_cases_west',
      'museum_east_gallery_zone',
      'museum_south_gift_desk',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'museum_gallery_mat',
    minMeshes: 90,
    minCelShaders: 70,
    minOutlines: 40,
  },
  {
    roomId: 'botanical_park',
    requiredNames: [
      'botanical_park_landscape',
      'botanical_park_grass',
      'botanical_stone_path',
      'botanical_pond_and_bridge',
      'botanical_sakura_trees_and_gazebo',
      'botanical_south_bench_and_flowers',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'botanical_stone_path',
    minMeshes: 85,
    minCelShaders: 65,
    minOutlines: 35,
  },
  {
    roomId: 'playroom_toys',
    requiredNames: [
      'playroom_toys_architecture',
      'playroom_oak_floor',
      'playroom_center_rug',
      'playroom_north_cubbies_and_toys',
      'playroom_east_teepee_and_lego',
      'playroom_south_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'playroom_center_rug',
    minMeshes: 90,
    minCelShaders: 70,
    minOutlines: 40,
  },
  {
    roomId: 'pet_shop',
    requiredNames: [
      'pet_shop_architecture',
      'pet_shop_oak_floor',
      'pet_shop_center_mat',
      'pet_shop_aquarium_wall',
      'pet_shop_cat_zone_west',
      'pet_shop_south_counter',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'pet_shop_center_mat',
    minMeshes: 85,
    minCelShaders: 65,
    minOutlines: 40,
  },
  {
    roomId: 'amusement_park',
    requiredNames: [
      'amusement_park_landscape',
      'amusement_cobble_plaza',
      'amusement_park_center_medallion',
      'amusement_ticket_booth_west',
      'amusement_ferris_wheel_north',
      'amusement_carousel_east',
      'amusement_bunting_garlands',
      'amusement_south_promenade',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'amusement_park_center_medallion',
    minMeshes: 120,
    minCelShaders: 95,
    minOutlines: 60,
  },
  {
    roomId: 'space_planetarium',
    requiredNames: [
      'planetarium_hall_architecture',
      'planetarium_oak_floor',
      'planetarium_striped_rug',
      'planetarium_star_dome_and_planets',
      'planetarium_west_starmap_zone',
      'planetarium_east_moon_vitrine',
      'planetarium_south_observatory',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'planetarium_striped_rug',
    minMeshes: 100,
    minCelShaders: 80,
    minOutlines: 50,
  },
  {
    roomId: 'art_atelier',
    requiredNames: [
      'art_atelier_architecture',
      'atelier_honey_floor',
      'atelier_canvas_mat',
      'atelier_arched_window_and_skylight',
      'atelier_easel_and_paints_west',
      'atelier_corkboard_and_credenza_east',
      'atelier_south_craft_zone',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'atelier_canvas_mat',
    minMeshes: 110,
    minCelShaders: 85,
    minOutlines: 55,
  },
  {
    roomId: 'candy_bakery',
    requiredNames: [
      'candy_bakery_architecture',
      'candy_bakery_checker_floor',
      'candy_bakery_welcome_mat',
      'candy_bakery_storefront_facade',
      'candy_bakery_window_displays',
      'candy_bakery_terrace_wings',
      'candy_bakery_south_promenade',
      'backyard_garden_3d',
      'backyard_sky_dome',
    ],
    rugName: 'candy_bakery_welcome_mat',
    minMeshes: 110,
    minCelShaders: 85,
    minOutlines: 55,
  },
];

for (const spec of ROOM_TEST_SPECS) {
  test(`buildFull3DRoom("${spec.roomId}") builds 2.5D-matched cel-shaded 3D room, warm ink outlines, TOD sync & clean dispose`, () => {
    const handle = buildFull3DRoom(spec.roomId, -1.1, 4);

    for (const name of spec.requiredNames) {
      assert.ok(
        handle.group.getObjectByName(name),
        `${spec.roomId}: expected object named "${name}"`,
      );
    }

    let meshCount = 0;
    let celShaderCount = 0;
    let checkedColorMaps = 0;
    let outlineLineCount = 0;
    handle.group.traverse((obj) => {
      if ((obj as THREE.LineSegments).isLineSegments) {
        outlineLineCount++;
        return;
      }
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      meshCount++;
      const mat = mesh.material as THREE.ShaderMaterial | THREE.MeshBasicMaterial;
      assert.equal(
        mat.toneMapped,
        false,
        `${spec.roomId}: all storybook materials must disable tone mapping to match 2.5D`,
      );
      if (mat instanceof THREE.ShaderMaterial && mat.uniforms?.uMap) {
        celShaderCount++;
        const tex = mat.uniforms.uMap.value as THREE.Texture | null;
        if (tex && mat.uniforms.uHasMap?.value > 0.5) {
          assert.equal(tex.colorSpace, THREE.SRGBColorSpace);
          checkedColorMaps++;
        }
      }
    });

    assert.ok(meshCount >= spec.minMeshes, `${spec.roomId}: meshCount=${meshCount} < ${spec.minMeshes}`);
    assert.ok(celShaderCount >= spec.minCelShaders, `${spec.roomId}: celShaderCount=${celShaderCount}`);
    assert.ok(checkedColorMaps >= 3, `${spec.roomId}: expected sRGB procedural maps, got ${checkedColorMaps}`);
    assert.ok(outlineLineCount >= spec.minOutlines, `${spec.roomId}: outlineLineCount=${outlineLineCount}`);

    // Rug / bath mat sits strictly >= 0.02 above floor to avoid Z-fighting
    const rug = handle.group.getObjectByName(spec.rugName)!;
    assert.ok(rug.position.y >= 0.02, `${spec.roomId}: rug Y must be >= 0.02, got ${rug.position.y}`);

    if (spec.roomId === 'bedroom_cozy') {
      const deck = handle.group.getObjectByName('bedroom_second_floor_deck')!;
      assert.ok(deck.position.y >= 2.4, `bedroom_cozy: 2nd floor deck must be elevated, got ${deck.position.y}`);
    }

    handle.updateTimeOfDay('noon');
    handle.updateTimeOfDay('afternoon');
    handle.updateTimeOfDay('night');
    handle.updateTimeOfDay('morning');
    handle.setFloorY(-1.25);
    assert.equal(handle.group.position.y, -1.25);

    assert.doesNotThrow(() => handle.dispose());
  });
}

test('Upgraded public & multi-seat interiors contain dense multi-part furniture and keep central aisles clear', () => {
  // 1. Sekolah Ceria: 8 student desks + teacher desk + art easel + reading/science corners + posters + pendant lamps
  const school = buildFull3DRoom('school_classroom', -1.1, 4);
  for (let i = 1; i <= 8; i++) {
    assert.ok(
      school.group.getObjectByName(`school_student_desk_${i}`),
      `school_classroom: missing student desk #${i}`,
    );
  }
  for (const name of [
    'school_teacher_desk',
    'school_teacher_globe',
    'school_art_easel',
    'school_reading_nook',
    'school_science_corner',
    'school_poster_numbers',
    'school_poster_solar',
    'school_ceiling_lamps',
  ]) {
    assert.ok(school.group.getObjectByName(name), `school_classroom: missing ${name}`);
  }
  let schoolMeshes = 0;
  school.group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) schoolMeshes++;
  });
  assert.ok(schoolMeshes >= 400, `school_classroom expected >= 400 meshes, got ${schoolMeshes}`);
  school.dispose();

  // 2. Cinema Retro: 12 tiered plush velvet armchairs (3 rows x 4 seats)
  const cinema = buildFull3DRoom('cinema_retro', -1.1, 4);
  for (let i = 1; i <= 12; i++) {
    assert.ok(cinema.group.getObjectByName(`cinema_seat_${i}`), `cinema_retro: missing seat #${i}`);
  }
  cinema.dispose();

  // 3. Ice Cream Parlor: 4 sunlit bistro tables + booths
  const parlor = buildFull3DRoom('ice_cream_parlor', -1.1, 4);
  for (let i = 1; i <= 4; i++) {
    assert.ok(parlor.group.getObjectByName(`ice_cream_table_${i}`), `ice_cream_parlor: missing table #${i}`);
  }
  parlor.dispose();

  // 4. Hospital Room: doctor workstation, height chart, med trolley & pediatric toy corner
  const hospital = buildFull3DRoom('hospital_room', -1.1, 4);
  for (const name of [
    'hospital_doctor_desk',
    'hospital_height_chart',
    'hospital_med_trolley',
    'hospital_toy_corner',
  ]) {
    assert.ok(hospital.group.getObjectByName(name), `hospital_room: missing ${name}`);
  }
  hospital.dispose();

  // 5. Police Station: 2 officer workstations, filing cabinets/water cooler & traffic safety cones
  const police = buildFull3DRoom('police_station', -1.1, 4);
  for (const name of [
    'police_officer_desk_1',
    'police_officer_desk_2',
    'police_water_cooler_and_files',
    'police_safety_gear',
  ]) {
    assert.ok(police.group.getObjectByName(name), `police_station: missing ${name}`);
  }
  police.dispose();

  // 6. Bakery Cafe: 4 full bistro tables (8 chairs)
  const cafe = buildFull3DRoom('bakery_cafe', -1.1, 4);
  for (let i = 1; i <= 4; i++) {
    assert.ok(cafe.group.getObjectByName(`bakery_bistro_table_${i}`), `bakery_cafe: missing table #${i}`);
  }
  cafe.dispose();
});

test('Bing 3D visual style helpers resolve room style and suppress comic outlines', () => {
  assert.equal(resolveFull3DVisualStyle('flat2d'), 'bluey');
  assert.equal(resolveFull3DVisualStyle('soft3d'), 'bluey');
  assert.equal(resolveFull3DVisualStyle('bing3d'), 'bing');

  assert.equal(shouldShowActorOutlines('flat2d', 1.0), true);
  assert.equal(shouldShowActorOutlines('soft3d', 1.0), true);
  assert.equal(shouldShowActorOutlines('flat2d', 0.0), false);
  assert.equal(shouldShowActorOutlines('bing3d', 1.0), false);
  assert.equal(shouldShowActorOutlines('bing3d', 2.0), false);

  assert.equal(shouldSuppressPastelWash('bing3d', 'pastel_harmony'), true);
  assert.equal(shouldSuppressPastelWash('bing3d', 'golden_sunset'), false);
  assert.equal(shouldSuppressPastelWash('bing3d', 'natural'), false);
  assert.equal(shouldSuppressPastelWash('flat2d', 'pastel_harmony'), false);
  assert.equal(shouldSuppressPastelWash('soft3d', 'pastel_harmony'), false);
});

test('setVisualStyle("bing") toggles uBingMode and hides all comic outlines across rooms & Town 3D cleanly', () => {
  const verifyToggle = (
    label: string,
    group: THREE.Group,
    setVisualStyle: ((style: 'bluey' | 'bing') => void) | undefined,
  ) => {
    assert.ok(typeof setVisualStyle === 'function', `${label}: missing setVisualStyle()`);

    const inspect = () => {
      let outlineTotal = 0;
      let outlineVisible = 0;
      let bingUniformCount = 0;
      let bingUniformActive = 0;
      group.traverse((obj) => {
        if (obj.userData.isStorybookOutline) {
          outlineTotal++;
          if (obj.visible) outlineVisible++;
        }
        const m = obj as THREE.Mesh;
        if (m.isMesh && m.material instanceof THREE.ShaderMaterial && m.material.uniforms.uBingMode) {
          bingUniformCount++;
          if (m.material.uniforms.uBingMode.value > 0.5) bingUniformActive++;
        }
      });
      return {outlineTotal, outlineVisible, bingUniformCount, bingUniformActive};
    };

    // Default Bluey state: outlines visible, uBingMode = 0
    const before = inspect();
    assert.ok(before.outlineTotal > 20, `${label}: expected > 20 tracked outlines, got ${before.outlineTotal}`);
    assert.equal(before.outlineVisible, before.outlineTotal, `${label}: outlines should start visible`);
    assert.ok(before.bingUniformCount > 10, `${label}: expected shader materials with uBingMode`);
    assert.equal(before.bingUniformActive, 0, `${label}: uBingMode should default to 0`);

    // Switch to Bing 3D: all outlines hidden, all uBingMode = 1
    setVisualStyle!('bing');
    const bing = inspect();
    assert.equal(bing.outlineVisible, 0, `${label}: all comic outlines must be hidden in bing mode`);
    assert.equal(bing.bingUniformActive, bing.bingUniformCount, `${label}: all shader materials must activate uBingMode=1`);

    // Switch back to Bluey 2D: all outlines restored, uBingMode = 0
    setVisualStyle!('bluey');
    const restored = inspect();
    assert.equal(restored.outlineVisible, restored.outlineTotal, `${label}: outlines must restore in bluey mode`);
    assert.equal(restored.bingUniformActive, 0, `${label}: uBingMode must return to 0`);
  };

  const school = buildFull3DRoom('school_classroom', -1.1, 4);
  verifyToggle('school_classroom', school.group, school.setVisualStyle);
  school.dispose();

  const living = buildFull3DRoom('living_stairs', -1.1, 4);
  verifyToggle('living_stairs', living.group, living.setVisualStyle);
  living.dispose();

  const town = buildFull3DTownWorld(-1.1, 4);
  verifyToggle('town3d', town.group, town.setVisualStyle);
  town.dispose();
});


