export type RigType = 'halo_cat' | 'naoki';

export interface CharacterDef {
  id: string;
  name: string;
  description: string;
  canonicalScale: number;
  rigType: RigType;
  glbUrl: string;
  metaUrl: string;
  swatchColor: string;
  accentColor: string;
  /** Bluey-style Sel-Out colored line-art hex matched to this character's palette */
  inkColor: string;
}

export type ActionPackId =
  | 'all'
  | 'studi-gerak'
  | 'gerak-fisik'
  | 'gerak-kucing'
  | 'gerak-lari'
  | 'gerak-benda'
  | 'gerak-interaksi'
  | 'gerak-akting'
  | 'ekspresi-ekstrem'
  | 'mixamo'
  | 'katalog200'
  | 'kucing-cc0'
  | 'rubah'
  | 'monster'
  | 'bluey'
  | 'actorcore'
  | 'meshy'
  | 'dance'
  | 'khusus-naoki';

export type ActionRigFilter = 'halo_cat' | 'naoki' | 'both';

export interface ActionClipDef {
  action: string;
  title: string;
  pack: Exclude<ActionPackId, 'all'>;
  length: number;
  durationSec: number;
  soloClean: boolean;
  requiresProp: string | null;
  requiresPartner: string | null;
  naokiOnly?: boolean;
  rigFilter?: ActionRigFilter;
  category?: string;
}

export type HandShapeName = 'Netral' | 'Buka' | 'Kepal' | 'Tunjuk' | 'Genggam';

export {
  type PropCategoryId,
  type PropCategoryDef,
  type StagePropId,
  type StagePropDef,
  type PropQuickPack,
  PROP_CATEGORIES,
  STAGE_PROPS,
  STAGE_PROP_MAP,
  PROP_QUICK_PACKS,
  getStagePropDef,
  filterStageProps,
  getStagePropCategoryCounts,
  computeSmartPropPlacement,
} from './propsCatalog';

export interface ExpressionPreset {
  id: string;
  label: string;
  weights: Record<string, number>;
}

export interface CastPreset {
  id: string;
  label: string;
  description: string;
  actors: Array<{
    characterId: string;
    action: string;
    x: number;
    z: number;
    rotY: number;
    expressionId: string;
    handPose: HandShapeName;
  }>;
}

export type RoomPlateId =
  | 'living_stairs'
  | 'living_sofa'
  | 'bedroom_cozy'
  | 'naoki_bedroom'
  | 'kitchen_sunny'
  | 'bathroom_pastel'
  | 'school_classroom'
  | 'hospital_room'
  | 'city_street'
  | 'fire_station'
  | 'police_station'
  | 'bakery_cafe'
  | 'supermarket_mart'
  | 'library_bookshop'
  | 'playground_sunny'
  | 'gym_pastel'
  | 'pool_sunny'
  | 'beach_pier'
  | 'studio_sunlit'
  // 8 New Houses (Rumah Lainnya)
  | 'house_treehouse'
  | 'house_tatami'
  | 'house_grandma'
  | 'house_villa_bali'
  | 'house_cabin_pine'
  | 'house_attic_loft'
  | 'house_beach_bungalow'
  | 'house_greenhouse'
  // 7 New City & Commercial Places
  | 'station_train'
  | 'night_market'
  | 'clinic_vet'
  | 'cinema_retro'
  | 'music_studio'
  | 'toy_workshop'
  | 'ice_cream_parlor'
  // 5 New Nature & Village Destinations
  | 'camp_meadow'
  | 'farm_barn'
  | 'lighthouse_cliff'
  | 'museum_dino'
  | 'botanical_park'
  // 6 New Play, Sweet & Discovery Worlds
  | 'playroom_toys'
  | 'pet_shop'
  | 'amusement_park'
  | 'space_planetarium'
  | 'art_atelier'
  | 'candy_bakery'
  // 3 Enterable GLB Landmark Interiors (Taman Dino Pelangi, Benteng Gunung Utara, Pasar Pelabuhan Senja)
  | 'rainbow_dino_interior'
  | 'mountain_fortress_interior'
  | 'sunset_harbor_interior';

export type WorldDistrictId = 'rumah' | 'rumah_lain' | 'kota' | 'niaga' | 'rekreasi' | 'wisata';

export interface WorldDistrictDef {
  id: WorldDistrictId;
  label: string;
  description: string;
  accentHex: string;
}

export const WORLD_DISTRICTS: readonly WorldDistrictDef[] = [
  {
    id: 'rumah',
    label: 'Rumah Halo',
    description: '7 ruangan rumah utama bergaya tropis-modern hangat termasuk Kamar Naoki',
    accentHex: '#e87a3e',
  },
  {
    id: 'rumah_lain',
    label: 'Rumah Lainnya',
    description: '8 rumah unik: Rumah Pohon, Tatami, Joglo Nenek, Vila, Kabin, Loteng & Rumah Kaca',
    accentHex: '#c98842',
  },
  {
    id: 'kota',
    label: 'Layanan Kota',
    description: 'Sekolah, Rumah Sakit, Polisi, Pemadam, Jalan Raya, Stasiun & Klinik Hewan',
    accentHex: '#4f9c88',
  },
  {
    id: 'niaga',
    label: 'Niaga & Budaya',
    description: 'Pasar Malam, Bioskop, Studio Musik, Bengkel Mainan, Kedai Es Krim & Toko Roti',
    accentHex: '#d96f4a',
  },
  {
    id: 'rekreasi',
    label: 'Alam & Rekreasi',
    description: 'Taman Bermain, Gym, Kolam Renang, Pantai & Studio',
    accentHex: '#469ad4',
  },
  {
    id: 'wisata',
    label: 'Wisata & Desa',
    description: 'Perkemahan Bukit, Lumbung Desa, Mercusuar, Museum Dinosaurus & Taman Sakura',
    accentHex: '#6ea84f',
  },
];

export const WORLD_MAP_IMAGE_URL = '/src/assets/images/world_map_halo_town_full_1797604794630.jpg';

export interface WorldMapPinDef {
  id: string;
  label: string;
  shortLabel: string;
  district: WorldDistrictId;
  description: string;
  /** Percentage anchor X (0..100) aligned directly over landmark in WORLD_MAP_IMAGE_URL */
  mapX: number;
  /** Percentage anchor Y (0..100) aligned directly over landmark in WORLD_MAP_IMAGE_URL */
  mapY: number;
  accentHex: string;
  /** Single room id or list of interior room ids (e.g. Rumah Halo has 5 rooms) */
  roomIds: readonly RoomPlateId[];
}

export const WORLD_MAP_PINS: readonly WorldMapPinDef[] = [
  {
    id: 'pin_home',
    label: 'Rumah Halo',
    shortLabel: 'Rumah Halo',
    district: 'rumah',
    description: '7 ruangan interior: Ruang Tamu Modern, Kamar Tidur, Kamar Naoki, Dapur, Kamar Mandi, Ruang Santai & Ruang Mainan',
    mapX: 14.5,
    mapY: 22.0,
    accentHex: '#e87a3e',
    roomIds: ['living_stairs', 'bedroom_cozy', 'naoki_bedroom', 'kitchen_sunny', 'bathroom_pastel', 'living_sofa', 'playroom_toys'],
  },
  {
    id: 'pin_other_houses',
    label: 'Kompleks Rumah Unik',
    shortLabel: '8 Rumah Lain',
    district: 'rumah_lain',
    description: '8 rumah tematik: Rumah Pohon, Tatami Jepang, Rumah Nenek Joglo, Vila Tropis, Kabin Pinus, Loteng Bintang, Rumah Pantai & Rumah Kaca',
    mapX: 27.0,
    mapY: 32.0,
    accentHex: '#c98842',
    roomIds: [
      'house_treehouse',
      'house_tatami',
      'house_grandma',
      'house_villa_bali',
      'house_cabin_pine',
      'house_attic_loft',
      'house_beach_bungalow',
      'house_greenhouse',
    ],
  },
  {
    id: 'pin_school',
    label: 'Sekolah Ceria',
    shortLabel: 'Sekolah',
    district: 'kota',
    description: 'Ruang kelas cerah dengan meja kayu 3D, kursi empuk & loker berengsel',
    mapX: 39.0,
    mapY: 20.0,
    accentHex: '#d89b2b',
    roomIds: ['school_classroom'],
  },
  {
    id: 'pin_hospital',
    label: 'Kesehatan Kota',
    shortLabel: 'RS & Klinik',
    district: 'kota',
    description: 'Rumah Sakit Hangat & Klinik Hewan Ceria lengkap dengan perabot 3D empuk',
    mapX: 64.5,
    mapY: 19.0,
    accentHex: '#4b9e8a',
    roomIds: ['hospital_room', 'clinic_vet'],
  },
  {
    id: 'pin_police',
    label: 'Kantor Polisi & Stasiun',
    shortLabel: 'Polisi & Stasiun',
    district: 'kota',
    description: 'Kantor Polisi Ramah & Stasiun Kereta Klasik di ujung bukit kota',
    mapX: 86.5,
    mapY: 19.0,
    accentHex: '#4e84c4',
    roomIds: ['police_station', 'station_train'],
  },
  {
    id: 'pin_bakery',
    label: 'Kuliner & Kedai Manis',
    shortLabel: 'Kafe & Es Krim',
    district: 'niaga',
    description: 'Toko Roti Pastel, Toko Permen & Donat, Kedai Es Krim & Wafel, serta Pasar Malam Lentera',
    mapX: 16.5,
    mapY: 50.0,
    accentHex: '#e37b63',
    roomIds: ['bakery_cafe', 'candy_bakery', 'ice_cream_parlor', 'night_market'],
  },
  {
    id: 'pin_street',
    label: 'Jalan Raya Kota',
    shortLabel: 'Jalan Raya',
    district: 'kota',
    description: 'Jalan utama kota dengan mobil 3D berpintu & bangku halte duduk',
    mapX: 39.5,
    mapY: 51.0,
    accentHex: '#5c85b8',
    roomIds: ['city_street'],
  },
  {
    id: 'pin_supermarket',
    label: 'Pusat Niaga & Hiburan',
    shortLabel: 'Pasar & Bioskop',
    district: 'niaga',
    description: 'Supermarket Kota, Toko Hewan & Peliharaan, Bioskop Mini Retro, Studio Musik, Studio Lukis & Bengkel Mainan',
    mapX: 62.5,
    mapY: 48.0,
    accentHex: '#4ca67a',
    roomIds: ['supermarket_mart', 'pet_shop', 'cinema_retro', 'music_studio', 'art_atelier', 'toy_workshop'],
  },
  {
    id: 'pin_fire_station',
    label: 'Pos Pemadam Kebakaran',
    shortLabel: 'Pemadam',
    district: 'kota',
    description: 'Garasi pemadam hangat lengkap dengan truk pemadam merah 3D & kompartemen',
    mapX: 87.5,
    mapY: 48.5,
    accentHex: '#d9543e',
    roomIds: ['fire_station'],
  },
  {
    id: 'pin_playground',
    label: 'Taman Bermain',
    shortLabel: 'Taman',
    district: 'rekreasi',
    description: 'Taman Bermain Ceria & Taman Hiburan Karnaval dengan bianglala, perosotan & bangku 3D',
    mapX: 12.5,
    mapY: 84.0,
    accentHex: '#6ea84f',
    roomIds: ['playground_sunny', 'amusement_park'],
  },
  {
    id: 'pin_library',
    label: 'Perpustakaan & Pojok Baca',
    shortLabel: 'Perpustakaan',
    district: 'niaga',
    description: 'Pojok baca hangat dengan beanbag 3D empuk, meja buku & lemari cerita berengsel',
    mapX: 35.0,
    mapY: 80.5,
    accentHex: '#c98842',
    roomIds: ['library_bookshop'],
  },
  {
    id: 'pin_gym',
    label: 'Ruang Gym',
    shortLabel: 'Gym',
    district: 'rekreasi',
    description: 'Ruang gym dengan treadmill 3D, bangku beban & loker engsel',
    mapX: 54.5,
    mapY: 71.5,
    accentHex: '#4f9086',
    roomIds: ['gym_pastel'],
  },
  {
    id: 'pin_pool',
    label: 'Kolam Renang',
    shortLabel: 'Kolam',
    district: 'rekreasi',
    description: 'Kolam renang 3D beriak dengan pelampung donat & kursi santai',
    mapX: 60.5,
    mapY: 86.5,
    accentHex: '#4593c7',
    roomIds: ['pool_sunny'],
  },
  {
    id: 'pin_wisata',
    label: 'Wisata Alam & Desa',
    shortLabel: 'Wisata Desa',
    district: 'wisata',
    description: '6 tujuan petualangan: Perkemahan Bukit, Lumbung Desa, Mercusuar, Museum Dinosaurus, Planetarium & Taman Sakura',
    mapX: 74.5,
    mapY: 66.0,
    accentHex: '#6ea84f',
    roomIds: ['camp_meadow', 'farm_barn', 'lighthouse_cliff', 'museum_dino', 'space_planetarium', 'botanical_park'],
  },
  {
    id: 'pin_beach',
    label: 'Pantai Cerah & Dermaga',
    shortLabel: 'Pantai',
    district: 'rekreasi',
    description: 'Pantai pasir emas dengan payung & kursi santai 3D, istana pasir & cooler engsel',
    mapX: 85.5,
    mapY: 82.0,
    accentHex: '#2f9fb8',
    roomIds: ['beach_pier'],
  },
  {
    id: 'pin_rainbow_dino',
    label: 'Taman Dino Pelangi',
    shortLabel: 'Taman Dino',
    district: 'rekreasi',
    description: 'Paviliun petualangan dino tiup pelangi dengan perosotan dino raksasa, kolam bola, kios camilan & pojok foto telur dino',
    mapX: 54.0,
    mapY: 11.5,
    accentHex: '#5fd3a2',
    roomIds: ['rainbow_dino_interior'],
  },
  {
    id: 'pin_mountain_fortress',
    label: 'Benteng Gunung Utara',
    shortLabel: 'Benteng Gunung',
    district: 'wisata',
    description: 'Aula kastil megah di puncak Bukit Utara dengan singgasana, panji kerajaan, perapian batu, jendela langit & meja peta',
    mapX: 26.5,
    mapY: 11.0,
    accentHex: '#6fa0e8',
    roomIds: ['mountain_fortress_interior'],
  },
  {
    id: 'pin_sunset_harbor',
    label: 'Pasar Pelabuhan Senja',
    shortLabel: 'Pelabuhan Senja',
    district: 'niaga',
    description: 'Dermaga kayu pasar senja dengan kios buah & kerang bergaris, lampion hangat, perahu layar & kafe tepi laut',
    mapX: 23.0,
    mapY: 89.0,
    accentHex: '#e87a3e',
    roomIds: ['sunset_harbor_interior'],
  },
];

export type HybridPropMode = 'off' | 'hero3d' | 'projected';
export type ColorManagementMode = 'standard' | 'aces';
export type CameraLensMm = 50 | 85 | 150;
export type StageCameraMode = 'locked25d' | 'orbit3d' | 'panorama360' | 'full3d' | 'town3d';

export type CameraPresetId =
  | 'far'
  | 'full'
  | 'medium'
  | 'closeup'
  | 'ecu'
  | 'high'
  | 'topdown'
  | 'low'
  | 'angle34';

export type ShotCategory = 'straight25d' | 'angle3d';

export interface ShotPresetDef {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  category: ShotCategory;
  description: string;
  shortcut: string;
}

export const SHOT_PRESETS: ShotPresetDef[] = [
  {
    id: 'far',
    label: 'Jauh (Wide)',
    shortLabel: 'Jauh',
    category: 'straight25d',
    description: 'Shot lebar menampilkan seluruh panggung dan ruangan',
    shortcut: '1',
  },
  {
    id: 'full',
    label: 'Lurus (Master)',
    shortLabel: 'Lurus',
    category: 'straight25d',
    description: 'Shot lurus sejajar mata khas episode Bluey (1×)',
    shortcut: '2',
  },
  {
    id: 'medium',
    label: 'Zoom Sedang',
    shortLabel: 'Sedang',
    category: 'straight25d',
    description: 'Medium shot fokus dialog dan gestur karakter',
    shortcut: '3',
  },
  {
    id: 'closeup',
    label: 'Zoom Wajah',
    shortLabel: 'Zoom',
    category: 'straight25d',
    description: 'Close-up ekspresi wajah dan reaksi karakter',
    shortcut: '4',
  },
  {
    id: 'ecu',
    label: 'Ekstrem Dekat',
    shortLabel: 'Dekat',
    category: 'straight25d',
    description: 'Zoom sangat dekat ke mata dan ekspresi lucu',
    shortcut: '5',
  },
  {
    id: 'high',
    label: 'Dari Atas',
    shortLabel: 'Atas',
    category: 'angle3d',
    description: 'Sudut tinggi 45° melihat karakter dan perabot dari atas',
    shortcut: '6',
  },
  {
    id: 'topdown',
    label: 'Top-Down',
    shortLabel: 'Top-Down',
    category: 'angle3d',
    description: 'Bidikan tegak dari langit-langit (bird-eye view)',
    shortcut: '7',
  },
  {
    id: 'low',
    label: 'Dari Bawah',
    shortLabel: 'Bawah',
    category: 'angle3d',
    description: 'Low-angle dari dekat lantai menatap ke karakter',
    shortcut: '8',
  },
  {
    id: 'angle34',
    label: 'Sudut 3/4',
    shortLabel: '3/4',
    category: 'angle3d',
    description: 'Sudut samping 3/4 menampilkan kedalaman ruang 3D',
    shortcut: '9',
  },
];

export const AUTO_SHOT_SEQUENCE: CameraPresetId[] = [
  'full',
  'medium',
  'high',
  'closeup',
  'topdown',
  'low',
  'angle34',
];

export interface RoomPlateDef {
  id: RoomPlateId;
  district: WorldDistrictId;
  label: string;
  url: string;
  description: string;
  hasHybridSet: boolean;
  hasDoors: boolean;
  seatLabel?: string;
  doorOpenLabel?: string;
  doorCloseLabel?: string;
  squishLabel?: string;
  orbitPalette: {bg: number; floor: number};
  sofaSeatPosition: {x: number; y: number; z: number};
  sofaBounds: {minX: number; maxX: number; minZ: number; maxZ: number};
  defaultGroundOffsetY: number;
}

export const ROOM_PLATES: RoomPlateDef[] = [
  {
    id: 'living_stairs',
    district: 'rumah',
    label: 'Ruang Tamu & Tangga',
    url: '/src/assets/images/living_stairs_pastel_halo_1797648210405.jpg',
    description: 'Ruang tamu modern pastel krem-persik berpintu lengkung kayu madu, tangga oak cerah & sofa L hijau sage 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Sofa',
    doorOpenLabel: 'Buka Pintu',
    doorCloseLabel: 'Tutup Pintu',
    squishLabel: 'Tekanan Bantal Sofa (Squish)',
    orbitPalette: {bg: 0xfbf3de, floor: 0xf5c07a},
    sofaSeatPosition: {x: -0.18, y: 0.42, z: 0.84},
    sofaBounds: {minX: -0.75, maxX: 1.45, minZ: 0.35, maxZ: 1.45},
    defaultGroundOffsetY: -0.82,
  },
  {
    id: 'bedroom_cozy',
    district: 'rumah',
    label: 'Kamar Tidur',
    url: '/src/assets/images/bedroom_cozy_clean_plate_1797565043543.jpg',
    description: 'Kamar pastel hangat dengan kasur 3D empuk, meja nakas, lampu & peti mainan',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Kasur',
    doorOpenLabel: 'Buka Peti',
    doorCloseLabel: 'Tutup Peti',
    squishLabel: 'Tekanan Kasur (Squish)',
    orbitPalette: {bg: 0xf2f0cf, floor: 0xf0be78},
    sofaSeatPosition: {x: 0.25, y: 0.56, z: -0.68},
    sofaBounds: {minX: -0.95, maxX: 1.45, minZ: -1.35, maxZ: 0.05},
    defaultGroundOffsetY: -0.78,
  },
  {
    id: 'naoki_bedroom',
    district: 'rumah',
    label: 'Kamar Naoki',
    url: '/src/assets/images/naoki_bedroom_front_1797844321089.jpg',
    description: 'Kamar Naoki hangat dengan pintu kayu besar, kolam bola, perosotan mini, dapur mainan, kereta kayu, rak boneka & kasur biru',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Kasur Naoki',
    doorOpenLabel: 'Buka Pintu Besar',
    doorCloseLabel: 'Tutup Pintu Besar',
    squishLabel: 'Tekanan Bantal Lantai (Squish)',
    orbitPalette: {bg: 0xfbf0d1, floor: 0xf0be7a},
    sofaSeatPosition: {x: 0.88, y: 0.48, z: -0.68},
    sofaBounds: {minX: 0.2, maxX: 1.55, minZ: -1.3, maxZ: -0.05},
    defaultGroundOffsetY: -0.76,
  },
  {
    id: 'kitchen_sunny',
    district: 'rumah',
    label: 'Dapur',
    url: '/src/assets/images/kitchen_sunny_clean_plate_1797565045034.jpg',
    description: 'Dapur cerah dengan wastafel 3D berlemari, meja makan kayu & perabotan',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Meja',
    doorOpenLabel: 'Buka Kabinet',
    doorCloseLabel: 'Tutup Kabinet',
    squishLabel: 'Tekanan Kursi Makan (Squish)',
    orbitPalette: {bg: 0xd9e3c6, floor: 0xeab879},
    sofaSeatPosition: {x: 0.92, y: 0.45, z: 0.72},
    sofaBounds: {minX: 0.45, maxX: 1.45, minZ: 0.25, maxZ: 1.2},
    defaultGroundOffsetY: -0.62,
  },
  {
    id: 'bathroom_pastel',
    district: 'rumah',
    label: 'Kamar Mandi',
    url: '/src/assets/images/bathroom_pastel_clean_plate_1797565045889.jpg',
    description: 'Kamar mandi pastel dengan bak mandi 3D berbusa, bebek karet & wastafel cermin',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Masuk Bak Mandi',
    doorOpenLabel: 'Buka Lemari',
    doorCloseLabel: 'Tutup Lemari',
    squishLabel: 'Riak Busa Bak (Squish)',
    orbitPalette: {bg: 0xd0ebe3, floor: 0xf5ddc4},
    sofaSeatPosition: {x: -0.78, y: 0.42, z: -0.62},
    sofaBounds: {minX: -1.65, maxX: 0.1, minZ: -1.1, maxZ: -0.1},
    defaultGroundOffsetY: -0.64,
  },
  {
    id: 'living_sofa',
    district: 'rumah',
    label: 'Ruang Santai Keluarga',
    url: '/src/assets/images/living_sofa_pastel_halo_1797648212268.jpg',
    description: 'Ruang keluarga pastel aprikot-krem berjendela taman lengkung, rak buku ceria, karpet pastel & sofa biru langit 3D',
    hasHybridSet: true,
    hasDoors: false,
    seatLabel: 'Duduk di Sofa',
    squishLabel: 'Tekanan Bantal Sofa (Squish)',
    orbitPalette: {bg: 0xfbe8d0, floor: 0xf5be7a},
    sofaSeatPosition: {x: 0, y: 0.56, z: -0.72},
    sofaBounds: {minX: -1.45, maxX: 1.45, minZ: -1.35, maxZ: -0.25},
    defaultGroundOffsetY: -0.76,
  },
  {
    id: 'school_classroom',
    district: 'kota',
    label: 'Sekolah Ceria',
    url: '/src/assets/images/school_classroom_clean_plate_1797596608639.jpg',
    description: 'Ruang kelas pastel cerah dengan meja belajar kayu 3D, kursi empuk & loker kelas',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Loker',
    doorCloseLabel: 'Tutup Loker',
    squishLabel: 'Tekanan Kursi Kelas (Squish)',
    orbitPalette: {bg: 0xf4ecd0, floor: 0xf0be72},
    sofaSeatPosition: {x: -0.58, y: 0.43, z: 0.34},
    sofaBounds: {minX: -1.25, maxX: 0.95, minZ: -0.15, maxZ: 0.85},
    defaultGroundOffsetY: -0.74,
  },
  {
    id: 'hospital_room',
    district: 'kota',
    label: 'Rumah Sakit Hangat',
    url: '/src/assets/images/hospital_room_clean_plate_1797596609611.jpg',
    description: 'Ruang rawat anak pastel ramah dengan ranjang rumah sakit 3D empuk & lemari obat',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Naik ke Ranjang',
    doorOpenLabel: 'Buka Lemari Obat',
    doorCloseLabel: 'Tutup Lemari Obat',
    squishLabel: 'Tekanan Kasur Rawat (Squish)',
    orbitPalette: {bg: 0xd5eee5, floor: 0xf3d7a3},
    sofaSeatPosition: {x: 0.14, y: 0.56, z: -0.56},
    sofaBounds: {minX: -0.95, maxX: 1.25, minZ: -1.15, maxZ: 0.05},
    defaultGroundOffsetY: -0.74,
  },
  {
    id: 'city_street',
    district: 'kota',
    label: 'Jalan Raya Kota',
    url: '/src/assets/images/city_street_clean_plate_1797596610135.jpg',
    description: 'Jalan utama kota pastel dengan mobil keluarga 3D berpintu engsel & bangku halte',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Halte',
    doorOpenLabel: 'Buka Pintu Mobil',
    doorCloseLabel: 'Tutup Pintu Mobil',
    squishLabel: 'Suspensi Mobil (Squish)',
    orbitPalette: {bg: 0xd3ecfa, floor: 0x9aaec4},
    sofaSeatPosition: {x: -1.32, y: 0.44, z: -0.56},
    sofaBounds: {minX: -1.85, maxX: 1.85, minZ: -1.1, maxZ: 0.85},
    defaultGroundOffsetY: -0.70,
  },
  {
    id: 'fire_station',
    district: 'kota',
    label: 'Pos Pemadam Kebakaran',
    url: '/src/assets/images/fire_station_clean_plate_1797596610884.jpg',
    description: 'Garasi pemadam hangat dengan truk pemadam merah 3D, kompartemen engsel & tangga',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Naik Truk Pemadam',
    doorOpenLabel: 'Buka Kompartemen',
    doorCloseLabel: 'Tutup Kompartemen',
    squishLabel: 'Suspensi Truk (Squish)',
    orbitPalette: {bg: 0xf7e8cb, floor: 0xe8c499},
    sofaSeatPosition: {x: 0.42, y: 0.50, z: 0.34},
    sofaBounds: {minX: -1.25, maxX: 1.75, minZ: -1.15, maxZ: 0.75},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'police_station',
    district: 'kota',
    label: 'Kantor Polisi Ramah',
    url: '/src/assets/images/police_station_clean_plate_1797604789932.jpg',
    description: 'Kantor polisi komunitas dengan meja piket 3D, loker engsel, bangku tunggu & skuter patroli',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Loker Polisi',
    doorCloseLabel: 'Tutup Loker Polisi',
    squishLabel: 'Tekanan Bangku Tunggu (Squish)',
    orbitPalette: {bg: 0xd8eaf5, floor: 0xebc692},
    sofaSeatPosition: {x: -1.28, y: 0.46, z: -0.58},
    sofaBounds: {minX: -1.85, maxX: -0.68, minZ: -1.05, maxZ: -0.1},
    defaultGroundOffsetY: -0.74,
  },
  {
    id: 'bakery_cafe',
    district: 'niaga',
    label: 'Toko Roti & Kafe Pastel',
    url: '/src/assets/images/bakery_cafe_clean_plate_1797604787148.jpg',
    description: 'Kafe roti pastel hangat dengan etalase kue 3D berpintu engsel, meja kafe & kursi empuk',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Kafe',
    doorOpenLabel: 'Buka Etalase Kue',
    doorCloseLabel: 'Tutup Etalase Kue',
    squishLabel: 'Tekanan Kursi Kafe (Squish)',
    orbitPalette: {bg: 0xf7e8cf, floor: 0xeac9a6},
    sofaSeatPosition: {x: 1.64, y: 0.46, z: -0.22},
    sofaBounds: {minX: 1.15, maxX: 2.12, minZ: -0.72, maxZ: 0.35},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'supermarket_mart',
    district: 'niaga',
    label: 'Supermarket Kota',
    url: '/src/assets/images/supermarket_mart_clean_plate_1797604788534.jpg',
    description: 'Supermarket cerah dengan kasir 3D, kulkas minuman berengsel, troli belanja & peti buah',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Naik Troli Belanja',
    doorOpenLabel: 'Buka Kulkas',
    doorCloseLabel: 'Tutup Kulkas',
    squishLabel: 'Tekanan Dudukan Troli (Squish)',
    orbitPalette: {bg: 0xdcf0e6, floor: 0xefe2ca},
    sofaSeatPosition: {x: 1.15, y: 0.56, z: -0.05},
    sofaBounds: {minX: 0.55, maxX: 1.75, minZ: -0.58, maxZ: 0.52},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'library_bookshop',
    district: 'niaga',
    label: 'Perpustakaan & Pojok Baca',
    url: '/src/assets/images/library_bookshop_clean_plate_1797604790450.jpg',
    description: 'Ruang baca hangat dengan beanbag 3D empuk, meja buku & lemari cerita berengsel',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Beanbag',
    doorOpenLabel: 'Buka Lemari Cerita',
    doorCloseLabel: 'Tutup Lemari Cerita',
    squishLabel: 'Tekanan Beanbag Baca (Squish)',
    orbitPalette: {bg: 0xf4e8ce, floor: 0xe6b676},
    sofaSeatPosition: {x: -0.96, y: 0.44, z: -0.34},
    sofaBounds: {minX: -1.58, maxX: -0.34, minZ: -0.92, maxZ: 0.28},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'playground_sunny',
    district: 'rekreasi',
    label: 'Taman Bermain',
    url: '/src/assets/images/playground_sunny_clean_plate_1797577542003.jpg',
    description: 'Taman bermain cerah dengan perosotan 3D, bangku empuk, jungkat-jungkit & kotak mainan',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Kotak',
    doorCloseLabel: 'Tutup Kotak',
    squishLabel: 'Tekanan Bangku Taman (Squish)',
    orbitPalette: {bg: 0xd6eef7, floor: 0xbfe087},
    sofaSeatPosition: {x: 1.18, y: 0.48, z: -0.64},
    sofaBounds: {minX: 0.55, maxX: 1.82, minZ: -1.05, maxZ: -0.25},
    defaultGroundOffsetY: -0.62,
  },
  {
    id: 'gym_pastel',
    district: 'rekreasi',
    label: 'Ruang Gym',
    url: '/src/assets/images/gym_pastel_clean_plate_1797577542425.jpg',
    description: 'Ruang gym pastel dengan treadmill 3D, bangku angkat beban, dumbbell & loker engsel',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Gym',
    doorOpenLabel: 'Buka Loker',
    doorCloseLabel: 'Tutup Loker',
    squishLabel: 'Tekanan Bantalan Gym (Squish)',
    orbitPalette: {bg: 0xdaf2e5, floor: 0xedd19b},
    sofaSeatPosition: {x: 0.62, y: 0.46, z: -0.68},
    sofaBounds: {minX: -0.05, maxX: 1.30, minZ: -1.10, maxZ: -0.25},
    defaultGroundOffsetY: -0.68,
  },
  {
    id: 'pool_sunny',
    district: 'rekreasi',
    label: 'Kolam Renang',
    url: '/src/assets/images/pool_sunny_clean_plate_1797577542564.jpg',
    description: 'Kolam renang pastel 3D dengan air beriak, pelampung donat, kursi santai & cooler',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Masuk Kolam',
    doorOpenLabel: 'Buka Cooler',
    doorCloseLabel: 'Tutup Cooler',
    squishLabel: 'Riak Air Kolam (Squish)',
    orbitPalette: {bg: 0xd2eefb, floor: 0xf7dca9},
    sofaSeatPosition: {x: -0.62, y: 0.34, z: -1.04},
    sofaBounds: {minX: -1.75, maxX: 0.52, minZ: -1.65, maxZ: -0.45},
    defaultGroundOffsetY: -0.68,
  },
  {
    id: 'beach_pier',
    district: 'rekreasi',
    label: 'Pantai Cerah & Dermaga',
    url: '/src/assets/images/beach_pier_clean_plate_1797604792959.jpg',
    description: 'Pantai pasir emas dengan payung & kursi santai 3D, istana pasir, cooler engsel & papan selancar',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Santai di Pantai',
    doorOpenLabel: 'Buka Cooler Pantai',
    doorCloseLabel: 'Tutup Cooler Pantai',
    squishLabel: 'Tekanan Kursi Pantai (Squish)',
    orbitPalette: {bg: 0xcdeefb, floor: 0xf6dfb0},
    sofaSeatPosition: {x: -1.04, y: 0.38, z: -0.44},
    sofaBounds: {minX: -1.72, maxX: -0.35, minZ: -1.02, maxZ: 0.16},
    defaultGroundOffsetY: -0.68,
  },
  {
    id: 'studio_sunlit',
    district: 'rekreasi',
    label: 'Latar Studio',
    url: '/src/assets/images/studio_bluey_clean_plate_1797566131450.jpg',
    description: 'Panggung studio cerah dengan lantai kayu terbuka',
    hasHybridSet: false,
    hasDoors: false,
    orbitPalette: {bg: 0xe4f0d8, floor: 0xf4c77e},
    sofaSeatPosition: {x: 0, y: 0, z: 0},
    sofaBounds: {minX: 0, maxX: 0, minZ: 0, maxZ: 0},
    defaultGroundOffsetY: -0.76,
  },
  // === 8 RUMAH LAINNYA (NEW HOUSES) ===
  {
    id: 'house_treehouse',
    district: 'rumah_lain',
    label: 'Rumah Pohon Rimba',
    url: '/src/assets/images/house_treehouse_pastel_1797648213813.jpg',
    description: 'Rumah pohon kayu pastel cerah di kanopi hijau dengan jendela bundar, bendera pastel, bangku rimba & peti petualang 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Pohon',
    doorOpenLabel: 'Buka Peti Petualang',
    doorCloseLabel: 'Tutup Peti Petualang',
    squishLabel: 'Tekanan Bantal Rimba (Squish)',
    orbitPalette: {bg: 0xf8deb4, floor: 0xf3be78},
    sofaSeatPosition: {x: 0, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.1, maxX: 1.1, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'house_tatami',
    district: 'rumah_lain',
    label: 'Rumah Tatami Jepang',
    url: '/src/assets/images/house_tatami_pastel_1797648212046.jpg',
    description: 'Ruang tatami pastel cerah berpintu shoji dan taman bambu mint lengkap dengan bantal zabuton empuk & lemari teh 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Zabuton',
    doorOpenLabel: 'Buka Lemari Teh',
    doorCloseLabel: 'Tutup Lemari Teh',
    squishLabel: 'Tekanan Zabuton (Squish)',
    orbitPalette: {bg: 0xfaf2d6, floor: 0xe6e0b8},
    sofaSeatPosition: {x: -0.18, y: 0.24, z: -0.58},
    sofaBounds: {minX: -1.1, maxX: 0.9, minZ: -1.1, maxZ: -0.05},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'house_grandma',
    district: 'rumah_lain',
    label: 'Rumah Nenek Joglo',
    url: '/src/assets/images/house_grandma_front_halo_1797667687487.jpg',
    description: 'Rumah kayu jati Joglo hangat berukir gebyok, lantai tegel antik, dipan batik empuk & bufet kaca 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Dipan Batik',
    doorOpenLabel: 'Buka Bufet Jati',
    doorCloseLabel: 'Tutup Bufet Jati',
    squishLabel: 'Tekanan Dipan (Squish)',
    orbitPalette: {bg: 0xf0e2c8, floor: 0xd4be9c},
    sofaSeatPosition: {x: -0.12, y: 0.48, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'house_villa_bali',
    district: 'rumah_lain',
    label: 'Vila Tropis Taman',
    url: '/src/assets/images/house_villa_bali_front_halo_1797667692608.jpg',
    description: 'Vila tropis terbuka berpelengkung batu kapur, kolam taman kamboja, daybed rotan empuk & kabinet kayu 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Santai di Daybed',
    doorOpenLabel: 'Buka Kabinet Vila',
    doorCloseLabel: 'Tutup Kabinet Vila',
    squishLabel: 'Tekanan Daybed (Squish)',
    orbitPalette: {bg: 0xdaf2f5, floor: 0xe6d2b8},
    sofaSeatPosition: {x: -0.1, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'house_cabin_pine',
    district: 'rumah_lain',
    label: 'Kabin Kayu Pinus',
    url: '/src/assets/images/house_cabin_pine_front_halo_1797667728613.jpg',
    description: 'Kabin pegunungan hangat dengan perapian batu menyala, sofa wol tartan empuk & peti kayu bakar 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Sofa Kabin',
    doorOpenLabel: 'Buka Peti Kayu',
    doorCloseLabel: 'Tutup Peti Kayu',
    squishLabel: 'Tekanan Sofa Kabin (Squish)',
    orbitPalette: {bg: 0xd9a87a, floor: 0xc28650},
    sofaSeatPosition: {x: -0.15, y: 0.48, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'house_attic_loft',
    district: 'rumah_lain',
    label: 'Loteng Bintang',
    url: '/src/assets/images/house_attic_loft_front_halo_1797667760325.jpg',
    description: 'Loteng atap miring berjendela langit malam berbintang, lampu gantung hangat, beanbag empuk & koper antik 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Beanbag',
    doorOpenLabel: 'Buka Koper Antik',
    doorCloseLabel: 'Tutup Koper Antik',
    squishLabel: 'Tekanan Beanbag (Squish)',
    orbitPalette: {bg: 0xeee8f7, floor: 0xefc695},
    sofaSeatPosition: {x: -0.22, y: 0.4, z: -0.62},
    sofaBounds: {minX: -1.0, maxX: 0.6, minZ: -1.15, maxZ: -0.1},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'house_beach_bungalow',
    district: 'rumah_lain',
    label: 'Rumah Panggung Pantai',
    url: '/src/assets/images/house_beach_bungalow_front_halo_1797667765335.jpg',
    description: 'Rumah kayu pesisir berjendela krepyak toska menghadap laut biru, sofa linen putih & peti bahari 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Sofa Pantai',
    doorOpenLabel: 'Buka Peti Bahari',
    doorCloseLabel: 'Tutup Peti Bahari',
    squishLabel: 'Tekanan Sofa Pantai (Squish)',
    orbitPalette: {bg: 0xd2f0f7, floor: 0xdac09b},
    sofaSeatPosition: {x: -0.1, y: 0.48, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'house_greenhouse',
    district: 'rumah_lain',
    label: 'Rumah Kaca Bunga',
    url: '/src/assets/images/house_greenhouse_front_halo_1797667799685.jpg',
    description: 'Konservatori kaca bermandikan cahaya pagi, penuh pot terakota, bangku taman berbantal & lemari kebun 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Bunga',
    doorOpenLabel: 'Buka Lemari Kebun',
    doorCloseLabel: 'Tutup Lemari Kebun',
    squishLabel: 'Tekanan Bantal Kebun (Squish)',
    orbitPalette: {bg: 0xdff2e4, floor: 0xe3b892},
    sofaSeatPosition: {x: -0.12, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  // === 7 TEMPAT KOTA & NIAGA BARU ===
  {
    id: 'station_train',
    district: 'kota',
    label: 'Stasiun Kereta Klasik',
    url: '/src/assets/images/station_train_pastel_1797648215518.jpg',
    description: 'Peron stasiun bukit pastel cerah beratap mint, jam bundar, bangku peron & loker bagasi 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Peron',
    doorOpenLabel: 'Buka Loker Bagasi',
    doorCloseLabel: 'Tutup Loker Bagasi',
    squishLabel: 'Tekanan Bangku Peron (Squish)',
    orbitPalette: {bg: 0xd8f1fb, floor: 0xf7dfc0},
    sofaSeatPosition: {x: -0.15, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'clinic_vet',
    district: 'kota',
    label: 'Klinik Hewan Ceria',
    url: '/src/assets/images/clinic_vet_front_halo_1797667833832.jpg',
    description: 'Klinik hewan pastel mint ramah berjendela taman, meja periksa berbantal empuk & lemari obat hewan 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Naik Meja Periksa',
    doorOpenLabel: 'Buka Lemari Klinik',
    doorCloseLabel: 'Tutup Lemari Klinik',
    squishLabel: 'Tekanan Bantal Klinik (Squish)',
    orbitPalette: {bg: 0xe6f7ee, floor: 0xf7efe0},
    sofaSeatPosition: {x: -0.12, y: 0.48, z: -0.68},
    sofaBounds: {minX: -1.1, maxX: 0.9, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'night_market',
    district: 'niaga',
    label: 'Pasar Malam Lentera',
    url: '/src/assets/images/night_market_pastel_1797648217077.jpg',
    description: 'Jalan pasar malam pastel berbintang penuh lampion hangat, kedai ceria, bangku kedai empuk & etalase jajanan 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Kedai',
    doorOpenLabel: 'Buka Etalase Jajanan',
    doorCloseLabel: 'Tutup Etalase Jajanan',
    squishLabel: 'Tekanan Bangku Kedai (Squish)',
    orbitPalette: {bg: 0x9aaad9, floor: 0xf0d6ba},
    sofaSeatPosition: {x: -0.14, y: 0.44, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'cinema_retro',
    district: 'niaga',
    label: 'Bioskop Mini Retro',
    url: '/src/assets/images/cinema_retro_halo_detailed_1797649093508.jpg',
    description: 'Teater film butik pastel mawar-krem berlampu marquee HALO CINEMA, gerobak popcorn, poster retro, kursi empuk & kabinet 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Kursi Bioskop',
    doorOpenLabel: 'Buka Kabinet Popcorn',
    doorCloseLabel: 'Tutup Kabinet Popcorn',
    squishLabel: 'Tekanan Kursi Bioskop (Squish)',
    orbitPalette: {bg: 0xf7e0d6, floor: 0xf2be82},
    sofaSeatPosition: {x: -0.12, y: 0.48, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'music_studio',
    district: 'niaga',
    label: 'Studio Musik & Rekaman',
    url: '/src/assets/images/music_studio_front_halo_1797667864434.jpg',
    description: 'Studio rekaman akustik kayu kenari dengan lampu ON AIR, sofa studio empuk & loker instrumen 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Sofa Studio',
    doorOpenLabel: 'Buka Loker Alat Musik',
    doorCloseLabel: 'Tutup Loker Alat Musik',
    squishLabel: 'Tekanan Sofa Studio (Squish)',
    orbitPalette: {bg: 0xe6d6c0, floor: 0xc8925c},
    sofaSeatPosition: {x: -0.14, y: 0.48, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'toy_workshop',
    district: 'niaga',
    label: 'Bengkel Mainan & Robot',
    url: '/src/assets/images/toy_workshop_front_halo_1797667871295.jpg',
    description: 'Bengkel pengrajin mainan kayu dengan papan perkakas, bangku kerja empuk & lemari suku cadang 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Bengkel',
    doorOpenLabel: 'Buka Lemari Mainan',
    doorCloseLabel: 'Tutup Lemari Mainan',
    squishLabel: 'Tekanan Bangku Kerja (Squish)',
    orbitPalette: {bg: 0xf2e2c2, floor: 0xd4a26c},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'ice_cream_parlor',
    district: 'niaga',
    label: 'Kedai Es Krim & Wafel',
    url: '/src/assets/images/ice_cream_parlor_front_halo_1797667906584.jpg',
    description: 'Kedai gelato mint & stroberi ceria dengan sofa booth empuk & lemari freezer es krim 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Booth Es Krim',
    doorOpenLabel: 'Buka Freezer Es Krim',
    doorCloseLabel: 'Tutup Freezer Es Krim',
    squishLabel: 'Tekanan Sofa Booth (Squish)',
    orbitPalette: {bg: 0xfce9da, floor: 0xf7cbb2},
    sofaSeatPosition: {x: -0.14, y: 0.48, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  // === 5 DESTINASI WISATA & DESA BARU ===
  {
    id: 'camp_meadow',
    district: 'wisata',
    label: 'Perkemahan Bukit Hijau',
    url: '/src/assets/images/camp_meadow_front_halo_1797661676132.jpg',
    description: 'Padang perkemahan bukit bermandikan sinar matahari, tenda kanvas garis koral, api unggun cerek merah, selimut piknik & boks kemah 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Kemah',
    doorOpenLabel: 'Buka Boks Kemah',
    doorCloseLabel: 'Tutup Boks Kemah',
    squishLabel: 'Tekanan Bantal Kemah (Squish)',
    orbitPalette: {bg: 0xd8f1fb, floor: 0xc8e48a},
    sofaSeatPosition: {x: -0.15, y: 0.44, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.70,
  },
  {
    id: 'farm_barn',
    district: 'wisata',
    label: 'Peternakan & Lumbung Desa',
    url: '/src/assets/images/farm_barn_front_halo_1797661677084.jpg',
    description: 'Lumbung kayu madu hangat berpintu ganda menghadap kincir angin & bukit gandum, keranjang panen, jerami empuk & peti panen 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Jerami Empuk',
    doorOpenLabel: 'Buka Peti Panen',
    doorCloseLabel: 'Tutup Peti Panen',
    squishLabel: 'Tekanan Jerami (Squish)',
    orbitPalette: {bg: 0xf7d698, floor: 0xf2bf78},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'lighthouse_cliff',
    district: 'wisata',
    label: 'Mercusuar Tebing Laut',
    url: '/src/assets/images/lighthouse_cliff_front_halo_1797661678356.jpg',
    description: 'Galeri mercusuar pesisir berjendela lengkung laut toska, teleskop kuningan, tangga spiral, rak kerang, bangku pelaut & lemari peta 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Laut',
    doorOpenLabel: 'Buka Lemari Peta',
    doorCloseLabel: 'Tutup Lemari Peta',
    squishLabel: 'Tekanan Bangku Pelaut (Squish)',
    orbitPalette: {bg: 0xfbf4e4, floor: 0xf0c282},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'museum_dino',
    district: 'wisata',
    label: 'Museum Dinosaurus',
    url: '/src/assets/images/museum_dino_halo_detailed_1797649089934.jpg',
    description: 'Aula fosil batu pasir cerah berkubah skylight, kerangka T-Rex, lemari kaca amonit, meja gambar fosil, bangku galeri & kotak artefak 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Galeri',
    doorOpenLabel: 'Buka Kotak Artefak',
    doorCloseLabel: 'Tutup Kotak Artefak',
    squishLabel: 'Tekanan Bangku Galeri (Squish)',
    orbitPalette: {bg: 0xe6eccf, floor: 0xfbe7d0},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'botanical_park',
    district: 'wisata',
    label: 'Taman Sakura & Jembatan',
    url: '/src/assets/images/botanical_park_front_halo2_1797661713715.jpg',
    description: 'Taman bunga sakura cerah dengan jembatan kayu koral, kolam teratai, gazebo putih, keranjang piknik, bangku taman & peti piknik 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Sakura',
    doorOpenLabel: 'Buka Keranjang Piknik',
    doorCloseLabel: 'Tutup Keranjang Piknik',
    squishLabel: 'Tekanan Bantal Taman (Squish)',
    orbitPalette: {bg: 0xfceef4, floor: 0xf5e8d6},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.70,
  },
  // === 6 NEW PLAY, SWEET & DISCOVERY WORLDS ===
  {
    id: 'playroom_toys',
    district: 'rumah',
    label: 'Ruang Mainan & Lego',
    url: '/src/assets/images/playroom_toys_front_1797698765926.jpg',
    description: 'Ruang bermain pastel penuh rak mainan, tenda teepee, meja lego, karpet pelangi, bangku mainan & peti mainan 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Mainan',
    doorOpenLabel: 'Buka Peti Mainan',
    doorCloseLabel: 'Tutup Peti Mainan',
    squishLabel: 'Tekanan Bantal Mainan (Squish)',
    orbitPalette: {bg: 0xfff6db, floor: 0xebc287},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'pet_shop',
    district: 'niaga',
    label: 'Toko Hewan & Peliharaan',
    url: '/src/assets/images/pet_shop_front_1797698766274.jpg',
    description: 'Butik hewan peliharaan mint & krem dengan cat tree, akuarium ceria, rak camilan, sofa bantal cakar & peti camilan 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Hewan',
    doorOpenLabel: 'Buka Peti Camilan',
    doorCloseLabel: 'Tutup Peti Camilan',
    squishLabel: 'Tekanan Bantal Hewan (Squish)',
    orbitPalette: {bg: 0xebf9f2, floor: 0xefc68c},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'amusement_park',
    district: 'rekreasi',
    label: 'Taman Hiburan Karnaval',
    url: '/src/assets/images/amusement_park_front_1797698765552.jpg',
    description: 'Taman hiburan ceria berbianglala pastel, komidi putar, gerobak balon, bangku karnaval & peti hadiah 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Karnaval',
    doorOpenLabel: 'Buka Peti Hadiah',
    doorCloseLabel: 'Tutup Peti Hadiah',
    squishLabel: 'Tekanan Bangku Karnaval (Squish)',
    orbitPalette: {bg: 0xd0eefb, floor: 0xf2dec0},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.70,
  },
  {
    id: 'space_planetarium',
    district: 'wisata',
    label: 'Planetarium & Roket',
    url: '/src/assets/images/space_planetarium_front_1797698769541.jpg',
    description: 'Kubah planetarium langit bintang dengan planet Saturnus gantung, roket mainan, bangku galaksi & peti teleskop 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Galaksi',
    doorOpenLabel: 'Buka Peti Teleskop',
    doorCloseLabel: 'Tutup Peti Teleskop',
    squishLabel: 'Tekanan Bantal Bintang (Squish)',
    orbitPalette: {bg: 0x3b4878, floor: 0x6b76a8},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'art_atelier',
    district: 'niaga',
    label: 'Studio Lukis & Kerajinan',
    url: '/src/assets/images/art_atelier_front_1797698767366.jpg',
    description: 'Studio seni bermandikan cahaya dengan jendela lengkung, rak cat warna, easel kanvas, bangku pelukis & kotak cat 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Pelukis',
    doorOpenLabel: 'Buka Kotak Cat',
    doorCloseLabel: 'Tutup Kotak Cat',
    squishLabel: 'Tekanan Bantal Studio (Squish)',
    orbitPalette: {bg: 0xfff8ec, floor: 0xebc48a},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'candy_bakery',
    district: 'niaga',
    label: 'Toko Permen & Donat',
    url: '/src/assets/images/candy_bakery_front_1797698770242.jpg',
    description: 'Toko permen & donat stroberi-krem dengan toples lolipop raksasa, rak donat pelangi, sofa booth permen & etalase kue 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Booth Permen',
    doorOpenLabel: 'Buka Etalase Donat',
    doorCloseLabel: 'Tutup Etalase Donat',
    squishLabel: 'Tekanan Booth Permen (Squish)',
    orbitPalette: {bg: 0xfff0f4, floor: 0xfad6e2},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  // === 3 ENTERABLE GLB LANDMARK INTERIORS ===
  {
    id: 'rainbow_dino_interior',
    district: 'rekreasi',
    label: 'Taman Dino Pelangi (Outdoor)',
    url: '/src/assets/images/rainbow_dino_arena_front_1798001189383.jpg',
    description: 'Arena balon raksasa outdoor Taman Dino Pelangi: terowongan mulut T-Rex biru, menara kastil atap pink, mega-slide biru-hijau, kubah polkadot pink & lorong rintangan pelangi 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bantal Dino',
    doorOpenLabel: 'Buka Peti Mainan Dino',
    doorCloseLabel: 'Tutup Peti Mainan Dino',
    squishLabel: 'Tekanan Bantal Dino (Squish)',
    orbitPalette: {bg: 0xc2e9fc, floor: 0xfde264},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'mountain_fortress_interior',
    district: 'wisata',
    label: 'Aula Kastil Benteng Gunung',
    url: '/src/assets/images/mountain_fortress_interior_front_1797997764171.jpg',
    description: 'Aula agung kastil batu Bukit Utara dengan singgasana kayu ukir, panji kerajaan, perapian batu menyala, jendela gotik & meja peta 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Singgasana',
    doorOpenLabel: 'Buka Peti Harta Kastil',
    doorCloseLabel: 'Tutup Peti Harta Kastil',
    squishLabel: 'Tekanan Bantal Singgasana (Squish)',
    orbitPalette: {bg: 0xf0dfbe, floor: 0xdcc59e},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.72,
  },
  {
    id: 'sunset_harbor_interior',
    district: 'niaga',
    label: 'Pasar Pelabuhan Senja (Interior)',
    url: '/src/assets/images/sunset_harbor_interior_front_1797997767955.jpg',
    description: 'Promenade dermaga kayu pasar senja berhias kios kanvas bergaris, lampion gantung, peti buah tropis, kafe tepi laut & perahu layar 3D',
    hasHybridSet: true,
    hasDoors: true,
    seatLabel: 'Duduk di Bangku Dermaga',
    doorOpenLabel: 'Buka Peti Pelabuhan',
    doorCloseLabel: 'Tutup Peti Pelabuhan',
    squishLabel: 'Tekanan Bantal Dermaga (Squish)',
    orbitPalette: {bg: 0xfcd7ae, floor: 0xdca778},
    sofaSeatPosition: {x: -0.14, y: 0.46, z: -0.68},
    sofaBounds: {minX: -1.15, maxX: 0.95, minZ: -1.2, maxZ: -0.15},
    defaultGroundOffsetY: -0.70,
  },
];

export const USER_BACKGROUND_URL =
  '/src/assets/images/living_stairs_pastel_halo_1797648210405.jpg';

export const FALLBACK_STUDIO_BACKDROP =
  '/src/assets/images/studio_bluey_clean_plate_1797566131450.jpg';

export const HALO_CLIPS_GLB_URL = '/api/studio/project/showcase/animations/halo_showcase_anims.glb';
export const HALO_BLUEY_CLIPS_GLB_URL = '/api/studio/project/showcase/animations/halo_bluey_anims.glb';
export const HALO_BLUEY_MANIFEST_URL = '/api/studio/project/showcase/animations/halo_bluey_manifest.json';
export const HALO_FACE_CLIPS_GLB_URL = '/api/studio/project/showcase/animations/halo_face_anims.glb';
export const NAOKI_CLIPS_GLB_URL = '/api/studio/project/showcase/animations/naoki_showcase_anims.glb';
export const HALO_CLIPS_MANIFEST_URL =
  '/api/studio/project/showcase/animations/showcase_all_manifest.json';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'popo',
    name: 'Popo',
    description: 'Kucing Putih Mungil · Utama',
    canonicalScale: 0.7,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/popo/popo_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/popo/popo_showcase_meta.json',
    swatchColor: '#F6F1E9',
    accentColor: '#E8A87C',
    inkColor: '#8E6E5D',
  },
  {
    id: 'cupi',
    name: 'Cupi',
    description: 'Putih Medium · Heterokromia',
    canonicalScale: 0.96,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/cupi/cupi_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/cupi/cupi_showcase_meta.json',
    swatchColor: '#F3EFEA',
    accentColor: '#6EB5E5',
    inkColor: '#747D94',
  },
  {
    id: 'bambang',
    name: 'Bambang',
    description: 'Oranye Besar · Lonceng Merah',
    canonicalScale: 1.18,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/bambang/bambang_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/bambang/bambang_showcase_meta.json',
    swatchColor: '#E99443',
    accentColor: '#D6453A',
    inkColor: '#8F4720',
  },
  {
    id: 'belang',
    name: 'Belang',
    description: 'Calico Tiga Warna · Ibu',
    canonicalScale: 0.98,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/belang/belang_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/belang/belang_showcase_meta.json',
    swatchColor: '#EED9C4',
    accentColor: '#C86F38',
    inkColor: '#855336',
  },
  {
    id: 'bobol',
    name: 'Bobol',
    description: 'Loreng Oranye Mungil',
    canonicalScale: 0.72,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/bobol/bobol_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/bobol/bobol_showcase_meta.json',
    swatchColor: '#F0AE65',
    accentColor: '#B85C28',
    inkColor: '#944D23',
  },
  {
    id: 'ido',
    name: 'Ido',
    description: 'Hitam Belang Mungil',
    canonicalScale: 0.7,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/ido/ido_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/ido/ido_showcase_meta.json',
    swatchColor: '#4A4744',
    accentColor: '#D4B896',
    inkColor: '#3D3530',
  },
  {
    id: 'ireng',
    name: 'Ireng',
    description: 'Hitam Medium · Jantan',
    canonicalScale: 1.0,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/ireng/ireng_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/ireng/ireng_showcase_meta.json',
    swatchColor: '#2B2928',
    accentColor: '#D9A74A',
    inkColor: '#4D3D2B',
  },
  {
    id: 'pobi',
    name: 'Taytay',
    description: 'Kembar Kecil · Abu-Cokelat (Pobi)',
    canonicalScale: 0.7,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/pobi/pobi_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/pobi/pobi_showcase_meta.json',
    swatchColor: '#9C8F84',
    accentColor: '#6E5A4C',
    inkColor: '#5F5148',
  },
  {
    id: 'pobo',
    name: 'Pobo',
    description: 'Kembar Kecil · Cokelat Hangat',
    canonicalScale: 0.7,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/pobo/pobo_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/pobo/pobo_showcase_meta.json',
    swatchColor: '#A87D58',
    accentColor: '#6E4A30',
    inkColor: '#69442B',
  },
  {
    id: 'poncat',
    name: 'Poncat',
    description: 'Putih-Krem · Jantan',
    canonicalScale: 0.7,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/poncat/poncat_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/poncat/poncat_showcase_meta.json',
    swatchColor: '#EFE4D2',
    accentColor: '#C99B6B',
    inkColor: '#8E6A4E',
  },
  {
    id: 'pontu',
    name: 'Pontu',
    description: 'Putih-Krem · Betina',
    canonicalScale: 0.7,
    rigType: 'halo_cat',
    glbUrl: '/api/studio/project/showcase/characters/pontu/pontu_showcase.glb',
    metaUrl: '/api/studio/project/showcase/characters/pontu/pontu_showcase_meta.json',
    swatchColor: '#F3E9DB',
    accentColor: '#D99E9A',
    inkColor: '#946968',
  },
  {
    id: 'naoki',
    name: 'Naoki',
    description: 'Hoodie Biru-Kuning · Rig Manusia',
    canonicalScale: 0.68,
    rigType: 'naoki',
    glbUrl: '/api/studio/project/showcase/characters/naoki/naoki_remesh.glb',
    metaUrl: '/api/studio/project/showcase/characters/naoki/naoki_2d_flat_meta.json',
    swatchColor: '#3E7CC2',
    accentColor: '#F0C946',
    inkColor: '#2F4F7A',
  },
];

export const ACTION_PACKS: Array<{id: ActionPackId; label: string}> = [
  {id: 'all', label: 'Semua'},
  {id: 'bluey', label: 'Bluey'},
  {id: 'studi-gerak', label: 'Studi Gerak'},
  {id: 'gerak-fisik', label: 'Fisik'},
  {id: 'gerak-kucing', label: 'Kucing'},
  {id: 'gerak-lari', label: 'Lari & Lompat'},
  {id: 'gerak-benda', label: 'Benda'},
  {id: 'gerak-interaksi', label: 'Interaksi'},
  {id: 'gerak-akting', label: 'Akting'},
  {id: 'ekspresi-ekstrem', label: 'Ekspresi Ekstrem'},
  {id: 'mixamo', label: 'Mixamo'},
  {id: 'katalog200', label: 'Katalog 200'},
  {id: 'kucing-cc0', label: 'Kucing CC0'},
  {id: 'rubah', label: 'Rubah'},
  {id: 'monster', label: 'Monster'},
  {id: 'dance', label: 'Dance 192f'},
  {id: 'actorcore', label: 'ActorCore'},
  {id: 'meshy', label: 'Meshy AI'},
];

export const EXTREME_EXPRESSIONS: ActionClipDef[] = [
  {
    action: 'EX_laugh',
    title: 'Tertawa Lepas',
    pack: 'ekspresi-ekstrem',
    length: 54,
    durationSec: 2.25,
    soloClean: true,
    requiresProp: null,
    requiresPartner: null,
  },
  {
    action: 'EX_cry',
    title: 'Menangis',
    pack: 'ekspresi-ekstrem',
    length: 54,
    durationSec: 2.25,
    soloClean: true,
    requiresProp: null,
    requiresPartner: null,
  },
  {
    action: 'EX_angry',
    title: 'Marah',
    pack: 'ekspresi-ekstrem',
    length: 54,
    durationSec: 2.25,
    soloClean: true,
    requiresProp: null,
    requiresPartner: null,
  },
  {
    action: 'EX_fear',
    title: 'Takut',
    pack: 'ekspresi-ekstrem',
    length: 54,
    durationSec: 2.25,
    soloClean: true,
    requiresProp: null,
    requiresPartner: null,
  },
  {
    action: 'EX_shy',
    title: 'Malu',
    pack: 'ekspresi-ekstrem',
    length: 54,
    durationSec: 2.25,
    soloClean: true,
    requiresProp: null,
    requiresPartner: null,
  },
];

export const NAOKI_SPECIAL_CLIP: ActionClipDef = {
  action: 'AN_Naoki_Expressive_192f',
  title: 'Tarian Ekspresif Naoki (8 Beat)',
  pack: 'khusus-naoki',
  length: 192,
  durationSec: 8.0,
  soloClean: true,
  requiresProp: null,
  requiresPartner: null,
  naokiOnly: true,
};

export const FALLBACK_CATALOG_ACTIONS: ActionClipDef[] = [
  {action: 'AN_Popo_47_point', title: 'Menunjuk dengan jari dan arah pandang', pack: 'studi-gerak', length: 28, durationSec: 1.167, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_44_rub', title: 'Mengusap telapak tangan', pack: 'studi-gerak', length: 32, durationSec: 1.333, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_12_kicks', title: 'Tendangan kecil bergantian', pack: 'studi-gerak', length: 22, durationSec: 0.917, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_25_glance', title: 'Melirik cepat ke samping', pack: 'studi-gerak', length: 21, durationSec: 0.875, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_06_sway', title: 'Mengayun badan santai', pack: 'studi-gerak', length: 39, durationSec: 1.625, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_46_soften', title: 'Melembutkan gestur dan tatapan', pack: 'studi-gerak', length: 41, durationSec: 1.708, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_43_explain', title: 'Menjelaskan dengan kedua tangan', pack: 'studi-gerak', length: 115, durationSec: 4.792, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_49_present', title: 'Menawarkan atau mempersembahkan', pack: 'studi-gerak', length: 108, durationSec: 4.5, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_leap', title: 'Lompat dan mendarat', pack: 'gerak-fisik', length: 48, durationSec: 2.0, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_pickup', title: 'Ambil bintang', pack: 'gerak-fisik', length: 66, durationSec: 2.75, soloClean: false, requiresProp: 'Bintang / benda kecil lantai', requiresPartner: null},
  {action: 'AN_Popo_catch', title: 'Tangkap dan bawa bola', pack: 'gerak-fisik', length: 76, durationSec: 3.167, soloClean: false, requiresProp: 'Bola', requiresPartner: null},
  {action: 'AN_Popo_chair', title: 'Naik dan turun kursi', pack: 'gerak-fisik', length: 80, durationSec: 3.333, soloClean: false, requiresProp: 'Kursi', requiresPartner: null},
  {action: 'AN_Popo_cradle', title: 'Angkat, gendong dan turunkan', pack: 'gerak-fisik', length: 104, durationSec: 4.333, soloClean: false, requiresProp: null, requiresPartner: 'Partner kucing kecil (Ido 0.417)'},
  {action: 'AN_Popo_feline', title: 'Empat kaki, duduk dan rebah', pack: 'gerak-fisik', length: 144, durationSec: 6.0, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_wake', title: 'Terbangun dan mencari suara', pack: 'gerak-kucing', length: 68, durationSec: 2.833, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_stretch', title: 'Menggeliat dan menguap', pack: 'gerak-kucing', length: 68, durationSec: 2.833, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_wash', title: 'Membersihkan wajah', pack: 'gerak-kucing', length: 86, durationSec: 3.583, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_pounce', title: 'Mengintai dan menerkam bola', pack: 'gerak-kucing', length: 90, durationSec: 3.75, soloClean: false, requiresProp: 'Bola mini', requiresPartner: null},
  {action: 'AN_Popo_run_chase', title: 'Lari samping dikejar bola', pack: 'gerak-lari', length: 48, durationSec: 2.0, soloClean: false, requiresProp: 'Bola pengejar', requiresPartner: null},
  {action: 'AN_Popo_stairs_hesitate', title: 'Menuruni tangga lalu ragu', pack: 'gerak-lari', length: 72, durationSec: 3.0, soloClean: false, requiresProp: 'Tangga', requiresPartner: null},
  {action: 'AN_Popo_delayed_chase', title: 'Berangkat disusul setelah jeda', pack: 'gerak-lari', length: 64, durationSec: 2.667, soloClean: false, requiresProp: null, requiresPartner: 'Partner pelari pengejar (Ido)'},
  {action: 'AN_Popo_run_to_cam', title: 'Lari ke kamera melewati tepi', pack: 'gerak-lari', length: 52, durationSec: 2.167, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_hallway_duo', title: 'Dua pelari dalam satu lorong', pack: 'gerak-lari', length: 52, durationSec: 2.167, soloClean: false, requiresProp: null, requiresPartner: 'Partner pelari lorong (Ido)'},
  {action: 'AN_Popo_run_front_read', title: 'Membaca fase lari dari depan', pack: 'gerak-lari', length: 52, durationSec: 2.167, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_start_sprint', title: 'Bersiap lalu menyusul dari diam', pack: 'gerak-lari', length: 44, durationSec: 1.833, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_spin_star', title: 'Berputar lalu buka pose bintang', pack: 'gerak-lari', length: 44, durationSec: 1.833, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_side_dodge', title: 'Melompat menyamping hindari bola', pack: 'gerak-lari', length: 44, durationSec: 1.833, soloClean: false, requiresProp: 'Bola melintas', requiresPartner: null},
  {action: 'AN_Popo_bed_glide', title: 'Luncuran dan mendarat di kasur', pack: 'gerak-lari', length: 48, durationSec: 2.0, soloClean: false, requiresProp: 'Kasur', requiresPartner: null},
  {action: 'AN_Popo_air_float', title: 'Melayang dari sudut bawah', pack: 'gerak-lari', length: 40, durationSec: 1.667, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_prone_land', title: 'Tengkurap setelah melayang', pack: 'gerak-lari', length: 36, durationSec: 1.5, soloClean: false, requiresProp: 'Kasur', requiresPartner: null},
  {action: 'AN_Popo_kick_pivot', title: 'Menendang sambil berpindah poros', pack: 'gerak-lari', length: 64, durationSec: 2.667, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_spin_brake', title: 'Putar berulang lalu rem lengan', pack: 'gerak-lari', length: 40, durationSec: 1.667, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_back_to_side', title: 'Langkah dari belakang ke samping', pack: 'gerak-lari', length: 44, durationSec: 1.833, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_high_arm_sway', title: 'Berayun dengan tangan tetap tinggi', pack: 'gerak-lari', length: 64, durationSec: 2.667, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_walk_to_crawl', title: 'Dari jalan ke merangkak kolong', pack: 'gerak-lari', length: 68, durationSec: 2.833, soloClean: false, requiresProp: 'Meja / kolong rendah', requiresPartner: null},
  {action: 'AN_Popo_crawl_to_stand', title: 'Keluar kolong dan bangun jongkok', pack: 'gerak-lari', length: 48, durationSec: 2.0, soloClean: false, requiresProp: 'Meja / kolong rendah', requiresPartner: null},
  {action: 'AN_Popo_ball_stand', title: 'Berdiri dari bola menggelinding', pack: 'gerak-benda', length: 48, durationSec: 2.0, soloClean: false, requiresProp: 'Bola yoga', requiresPartner: null},
  {action: 'AN_Popo_table_peek', title: 'Jongkok belakang meja lalu muncul', pack: 'gerak-benda', length: 88, durationSec: 3.667, soloClean: false, requiresProp: 'Meja', requiresPartner: null},
  {action: 'AN_Popo_ball_balance', title: 'Menjaga keseimbangan di atas bola', pack: 'gerak-benda', length: 60, durationSec: 2.5, soloClean: false, requiresProp: 'Bola yoga', requiresPartner: null},
  {action: 'AN_Popo_chair_ride', title: 'Duduk di kursi bergerak', pack: 'gerak-benda', length: 48, durationSec: 2.0, soloClean: false, requiresProp: 'Kursi bergerak', requiresPartner: null},
  {action: 'AN_Popo_cheek_talk', title: 'Berbicara dengan pipi menempel', pack: 'gerak-benda', length: 72, durationSec: 3.0, soloClean: false, requiresProp: 'Meja / tumpuan pipi', requiresPartner: null},
  {action: 'AN_Popo_low_rise_cross', title: 'Bangkit dari rendah lalu melintas', pack: 'gerak-benda', length: 48, durationSec: 2.0, soloClean: false, requiresProp: 'Meja / kolong rendah', requiresPartner: null},
  {action: 'AN_Popo_ball_bounce_duo', title: 'Pantulan bersama di atas bola', pack: 'gerak-benda', length: 48, durationSec: 2.0, soloClean: false, requiresProp: 'Bola yoga', requiresPartner: null},
  {action: 'AN_Popo_ball_push', title: 'Mendorong dan melepas bola', pack: 'gerak-benda', length: 40, durationSec: 1.667, soloClean: false, requiresProp: 'Bola yoga', requiresPartner: null},
  {action: 'AN_Popo_ball_stairs', title: 'Bola turun tangga dan memantul', pack: 'gerak-benda', length: 84, durationSec: 3.5, soloClean: false, requiresProp: 'Tangga + bola', requiresPartner: null},
  {action: 'AN_Popo_ball_peek', title: 'Mengintip berulang di atas bola', pack: 'gerak-benda', length: 52, durationSec: 2.167, soloClean: false, requiresProp: 'Bola yoga', requiresPartner: null},
  {action: 'AN_Popo_table_hold_talk', title: 'Menahan benda di meja sambil bicara', pack: 'gerak-benda', length: 52, durationSec: 2.167, soloClean: false, requiresProp: 'Meja + benda kecil', requiresPartner: null},
  {action: 'AN_Popo_book_release', title: 'Dari memegang bacaan ke tangan bebas', pack: 'gerak-benda', length: 64, durationSec: 2.667, soloClean: false, requiresProp: 'Buku bacaan', requiresPartner: null},
  {action: 'AN_Popo_push_chair_board', title: 'Mendorong kursi sambil bawa papan', pack: 'gerak-benda', length: 108, durationSec: 4.5, soloClean: false, requiresProp: 'Kursi + papan', requiresPartner: null},
  {action: 'AN_Popo_carry_to_prone', title: 'Dari gendongan tegak ke tengkurap', pack: 'gerak-interaksi', length: 64, durationSec: 2.667, soloClean: false, requiresProp: 'Bola yoga', requiresPartner: 'Ido 0.48'},
  {action: 'AN_Popo_swing_child', title: 'Mengayun anak dengan dua tangan', pack: 'gerak-interaksi', length: 64, durationSec: 2.667, soloClean: false, requiresProp: 'Bola yoga', requiresPartner: 'Ido 0.48'},
  {action: 'AN_Popo_lift_from_ball', title: 'Angkat dari bola lalu baringkan lagi', pack: 'gerak-interaksi', length: 60, durationSec: 2.5, soloClean: false, requiresProp: 'Bola yoga', requiresPartner: 'Ido 0.48'},
  {action: 'AN_Popo_chair_to_hug', title: 'Dari kursi ke pelukan sebelum layang', pack: 'gerak-interaksi', length: 48, durationSec: 2.0, soloClean: false, requiresProp: 'Kursi', requiresPartner: 'Ido 0.48'},
  {action: 'AN_Popo_eye_level_talk', title: 'Menemani anak sejajar mata', pack: 'gerak-interaksi', length: 64, durationSec: 2.667, soloClean: false, requiresProp: null, requiresPartner: 'Ido 0.76'},
  {action: 'AN_Popo_wait_left_behind', title: 'Menunggu saat ditinggal', pack: 'gerak-interaksi', length: 64, durationSec: 2.667, soloClean: false, requiresProp: null, requiresPartner: 'Belang 1.16'},
  {action: 'AN_Popo_laugh_together', title: 'Tertawa bersahutan', pack: 'gerak-interaksi', length: 64, durationSec: 2.667, soloClean: false, requiresProp: null, requiresPartner: 'Bobol 0.92'},
  {action: 'AN_Popo_kneel_touch_shoulder', title: 'Berlutut dan menyentuh bahu anak', pack: 'gerak-interaksi', length: 72, durationSec: 3.0, soloClean: false, requiresProp: null, requiresPartner: 'Ido 0.68'},
  {action: 'AN_Popo_head_pat_receive', title: 'Menerima sentuhan di kepala', pack: 'gerak-interaksi', length: 72, durationSec: 3.0, soloClean: false, requiresProp: null, requiresPartner: 'Belang 1.32'},
  {action: 'AN_Popo_door_peek_turns', title: 'Mengintip dari pintu bergiliran', pack: 'gerak-interaksi', length: 52, durationSec: 2.167, soloClean: false, requiresProp: 'Kusen & daun pintu', requiresPartner: 'Ido 0.62'},
  {action: 'AN_Popo_palms_respond', title: 'Menanggapi teman dengan dua telapak', pack: 'gerak-interaksi', length: 64, durationSec: 2.667, soloClean: false, requiresProp: null, requiresPartner: 'Bobol 0.92'},
  {action: 'AN_Popo_let_runner_pass', title: 'Membiarkan pelari lewat lalu diam', pack: 'gerak-interaksi', length: 60, durationSec: 2.5, soloClean: false, requiresProp: 'Bola yoga', requiresPartner: 'Ido 0.78'},
  {action: 'AN_Popo_hug_two_stairs', title: 'Merangkul dua anak di tangga', pack: 'gerak-interaksi', length: 56, durationSec: 2.333, soloClean: false, requiresProp: 'Tangga', requiresPartner: 'Ido 0.62 + Bobol 0.62'},
  {action: 'AN_Popo_join_group_huddle', title: 'Masuk ke kelompok dan merapat', pack: 'gerak-interaksi', length: 56, durationSec: 2.333, soloClean: false, requiresProp: null, requiresPartner: 'Bobol 0.90 + Ido 0.78'},
  {action: 'AN_Popo_prone_follow_ball', title: 'Mata mengikuti bola saat badan rebah', pack: 'gerak-akting', length: 56, durationSec: 2.333, soloClean: false, requiresProp: 'Bola + karpet', requiresPartner: null},
  {action: 'AN_Popo_hold_doubt_gaze', title: 'Menahan tatapan ketika ragu', pack: 'gerak-akting', length: 60, durationSec: 2.5, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_explain_to_hip', title: 'Menjelaskan lalu bertolak pinggang', pack: 'gerak-akting', length: 80, durationSec: 3.333, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_balustrade_turn', title: 'Menoleh di balik pagar tangga', pack: 'gerak-akting', length: 72, durationSec: 3.0, soloClean: false, requiresProp: 'Pagar tangga', requiresPartner: null},
  {action: 'AN_Popo_focus_art_and_person', title: 'Berganti fokus antara gambar dan orang', pack: 'gerak-akting', length: 72, durationSec: 3.0, soloClean: false, requiresProp: 'Meja gambar', requiresPartner: 'Bobol 0.94'},
  {action: 'AN_Popo_plead_hands_cheek', title: 'Memohon sambil menempelkan tangan pipi', pack: 'gerak-akting', length: 68, durationSec: 2.833, soloClean: true, requiresProp: null, requiresPartner: null},
  {action: 'AN_Popo_redirect_invite_lr', title: 'Mengalihkan ajakan dari kiri ke kanan', pack: 'gerak-akting', length: 76, durationSec: 3.167, soloClean: false, requiresProp: null, requiresPartner: 'Ido 0.78 + Bobol 0.86'},
  {action: 'AN_Popo_seated_answer', title: 'Menjawab sambil tetap duduk', pack: 'gerak-akting', length: 72, durationSec: 3.0, soloClean: false, requiresProp: 'Kasur', requiresPartner: null},
  ...EXTREME_EXPRESSIONS,
  NAOKI_SPECIAL_CLIP,
];

export const MOUTH_MORPH_NAMES = [
  'Jaw Mid',
  'Jaw Open',
  'Mouth A',
  'Mouth I',
  'Mouth U',
  'Mouth E',
  'Mouth O',
  'Mouth MBP',
  'Mouth FV',
  'Mouth SZ',
  'Mouth L',
  'Mouth TD',
  'Smile',
  'Grin',
  'Laugh',
  'Frown',
  'Quiver',
  'Snarl',
  'Smirk.L',
  'Smirk.R',
] as const;

export const EYE_MORPH_NAMES = [
  'Blink.L',
  'Blink.R',
  'Squint.L',
  'Squint.R',
  'Lid.L',
  'Lid.R',
] as const;

export const NAOKI_EXTRA_MORPHS = ['Flush', 'Tears', 'Happy', 'Worry', 'Angry'] as const;

export const HAND_SHAPES: HandShapeName[] = ['Netral', 'Buka', 'Kepal', 'Tunjuk', 'Genggam'];

export const EXPRESSION_PRESETS: ExpressionPreset[] = [
  {id: 'neutral', label: 'Netral', weights: {}},
  {id: 'smile', label: 'Senyum', weights: {Smile: 0.85, 'Squint.L': 0.25, 'Squint.R': 0.25}},
  {id: 'grin', label: 'Ceria', weights: {Grin: 0.9, 'Jaw Mid': 0.25, 'Squint.L': 0.45, 'Squint.R': 0.45}},
  {id: 'laugh', label: 'Tertawa', weights: {Laugh: 1.0, 'Jaw Open': 0.65, 'Squint.L': 0.8, 'Squint.R': 0.8}},
  {id: 'frown', label: 'Cemberut', weights: {Frown: 0.9, 'Lid.L': 0.35, 'Lid.R': 0.35}},
  {id: 'quiver', label: 'Gemetar', weights: {Quiver: 0.95, Frown: 0.35, Tears: 0.7, Worry: 0.8}},
  {id: 'snarl', label: 'Galak', weights: {Snarl: 0.9, 'Jaw Mid': 0.35, Angry: 0.9}},
  {id: 'smirk', label: 'Miring', weights: {'Smirk.L': 0.85, 'Lid.R': 0.25}},
];

export const VISEME_QUICK_LIST: Array<{id: string; label: string; weights: Record<string, number>}> = [
  {id: 'v_a', label: 'A', weights: {'Mouth A': 0.9, 'Jaw Open': 0.45}},
  {id: 'v_i', label: 'I', weights: {'Mouth I': 0.9, 'Jaw Mid': 0.2}},
  {id: 'v_u', label: 'U', weights: {'Mouth U': 0.95, 'Jaw Mid': 0.15}},
  {id: 'v_e', label: 'E', weights: {'Mouth E': 0.9, 'Jaw Mid': 0.3}},
  {id: 'v_o', label: 'O', weights: {'Mouth O': 0.95, 'Jaw Open': 0.35}},
  {id: 'v_mbp', label: 'MBP', weights: {'Mouth MBP': 1.0}},
  {id: 'v_fv', label: 'FV', weights: {'Mouth FV': 0.95}},
  {id: 'v_sz', label: 'SZ', weights: {'Mouth SZ': 0.9}},
];


export const CAST_PRESETS: CastPreset[] = [
  {
    id: 'popo_solo',
    label: 'Popo Solo',
    description: 'Popo tampil sendiri di tengah panggung',
    actors: [
      {
        characterId: 'popo',
        action: 'AN_Popo_49_present',
        x: 0,
        z: 0,
        rotY: 0,
        expressionId: 'smile',
        handPose: 'Buka',
      },
    ],
  },
  {
    id: 'popo_naoki',
    label: 'Popo & Naoki',
    description: 'Duet Popo dan Naoki dalam skala kanon',
    actors: [
      {
        characterId: 'popo',
        action: 'AN_Popo_06_sway',
        x: -1.05,
        z: 0.05,
        rotY: 0.22,
        expressionId: 'smile',
        handPose: 'Buka',
      },
      {
        characterId: 'naoki',
        action: 'AN_Naoki_Expressive_192f',
        x: 1.05,
        z: -0.05,
        rotY: -0.22,
        expressionId: 'grin',
        handPose: 'Buka',
      },
    ],
  },
  {
    id: 'keluarga_halo',
    label: 'Keluarga Halo',
    description: 'Popo, Bambang (1.18×), Belang (0.98×), dan Ido',
    actors: [
      {
        characterId: 'belang',
        action: 'AN_Popo_46_soften',
        x: -2.05,
        z: -0.25,
        rotY: 0.26,
        expressionId: 'smile',
        handPose: 'Netral',
      },
      {
        characterId: 'popo',
        action: 'AN_Popo_49_present',
        x: -0.62,
        z: 0.25,
        rotY: 0.06,
        expressionId: 'grin',
        handPose: 'Buka',
      },
      {
        characterId: 'ido',
        action: 'AN_Popo_12_kicks',
        x: 0.68,
        z: 0.25,
        rotY: -0.12,
        expressionId: 'smile',
        handPose: 'Tunjuk',
      },
      {
        characterId: 'bambang',
        action: 'AN_Popo_43_explain',
        x: 2.15,
        z: -0.2,
        rotY: -0.28,
        expressionId: 'grin',
        handPose: 'Buka',
      },
    ],
  },
];
