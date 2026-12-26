import {RoomPlateDef, RoomPlateId} from './catalog';
import {RoomPovId} from './roomPovs';

export type NonFrontPovId = Exclude<RoomPovId, 'front'>;

export type PovAccessoryPropId =
  | 'pouf_floor_cushion'
  | 'ottoman_window_bench'
  | 'side_coffee_table'
  | 'potted_monstera'
  | 'woven_toy_basket'
  | 'floor_lamp_arch'
  | 'low_bookshelf_crate'
  | 'vintage_tv_cart'
  | 'kitchen_tea_trolley'
  | 'pantry_hinged_crate'
  | 'bath_hamper_duck'
  | 'bath_towel_stool'
  | 'school_art_easel'
  | 'school_cubby_pack'
  | 'hospital_care_cart'
  | 'street_planter_sign'
  | 'fire_gear_stand'
  | 'police_desk_caddy'
  | 'bakery_cake_trolley'
  | 'market_produce_cart'
  | 'library_book_trolley'
  | 'playground_toy_chest'
  | 'playground_sand_set'
  | 'gym_gear_rack'
  | 'pool_float_caddy'
  | 'beach_surf_set'
  | 'studio_light_tripod'
  | 'studio_director_chair'
  | 'camp_pack_lantern'
  | 'farm_wheelbarrow'
  | 'nautical_barrel_buoy'
  | 'museum_fossil_cart'
  | 'sakura_stone_lantern'
  | 'tatami_andon_tea'
  | 'joglo_brass_tray'
  | 'bali_lotus_lantern'
  | 'music_amp_vinyl'
  | 'toy_blocks_wagon'
  | 'ice_cream_bistro'
  | 'night_market_lantern'
  | 'train_luggage_stack'
  | 'vet_pet_carrier'
  | 'greenhouse_potting_cart'
  | 'attic_star_globe'
  | 'cinema_reel_stanchion'
  | 'hinged_storage_trunk'
  | 'hinged_picnic_cooler';

export interface PovAccessoryPalette {
  primary: number;
  secondary: number;
  accent: number;
  wood: number;
  fabric: number;
  ink: number;
}

export interface PovAccessoryPlacement {
  propId: PovAccessoryPropId;
  label: string;
  x: number;
  z: number;
  rotY: number;
  scale?: number;
  isSeat?: boolean;
  isInteractive?: boolean;
}

export interface PovAccessoryPlan {
  roomId: RoomPlateId;
  povId: NonFrontPovId;
  seatLabel: string;
  doorOpenLabel: string;
  doorCloseLabel: string;
  squishLabel: string;
  seatPosition: {x: number; y: number; z: number};
  seatBounds: {minX: number; maxX: number; minZ: number; maxZ: number};
  palette: PovAccessoryPalette;
  items: readonly PovAccessoryPlacement[];
}

interface PovSlotSpec {
  propId: PovAccessoryPropId;
  label: string;
  scale?: number;
}

interface RoomPovAccessoryConfig {
  palette: PovAccessoryPalette;
  seatLabel: string;
  doorOpenLabel: string;
  doorCloseLabel: string;
  squishLabel: string;
  reverse: {
    backLeft: PovSlotSpec;
    seat: PovSlotSpec;
    interactive: PovSlotSpec;
    frontLeft: PovSlotSpec;
    frontRight: PovSlotSpec;
  };
  side: {
    farLeft: PovSlotSpec;
    interactive: PovSlotSpec;
    seat: PovSlotSpec;
    frontRight: PovSlotSpec;
    frontLeft: PovSlotSpec;
  };
  corner: {
    seat: PovSlotSpec;
    companion: PovSlotSpec;
    farLeft: PovSlotSpec;
    interactive: PovSlotSpec;
    frontRight: PovSlotSpec;
  };
}

const ROOM_POV_ACCESSORY_CONFIGS: Record<RoomPlateId, RoomPovAccessoryConfig> = {
  living_stairs: {
    palette: {primary: 0x8cc0a8, secondary: 0xf4b678, accent: 0xf6d776, wood: 0xde9e64, fabric: 0xa0d0b8, ink: 0x4b5c4d},
    seatLabel: 'Duduk di Pouf',
    doorOpenLabel: 'Buka Peti Ruang',
    doorCloseLabel: 'Tutup Peti Ruang',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'vintage_tv_cart', label: 'Troli TV Retro'},
      seat: {propId: 'pouf_floor_cushion', label: 'Pouf Rajut Sage'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Penyimpanan Kayu'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Monstera Rimba'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Buku & Kakao'},
    },
    side: {
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Lantai Lengkung'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Koridor Kayu'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Koridor Empuk'},
      frontRight: {propId: 'potted_monstera', label: 'Tanaman Sudut Teras'},
      frontLeft: {propId: 'woven_toy_basket', label: 'Keranjang Boneka Rotan'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Sudut Baca'},
      companion: {propId: 'side_coffee_table', label: 'Meja Teh Bundar'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Baca Hangat'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Buku Cerita'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Buku Mini'},
    },
  },
  living_sofa: {
    palette: {primary: 0x7eb8dc, secondary: 0xf5a988, accent: 0xffe08a, wood: 0xe2a86e, fabric: 0x9ccce8, ink: 0x3b586e},
    seatLabel: 'Duduk di Bantal',
    doorOpenLabel: 'Buka Peti Santai',
    doorCloseLabel: 'Tutup Peti Santai',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'vintage_tv_cart', label: 'Konsol TV Pastel'},
      seat: {propId: 'pouf_floor_cushion', label: 'Pouf Biru Langit'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Majalah Kayu'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Ficus Cerah'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Mainan'},
    },
    side: {
      farLeft: {propId: 'low_bookshelf_crate', label: 'Rak Cerita Keluarga'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Selimut'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Santai Biru'},
      frontRight: {propId: 'floor_lamp_arch', label: 'Lampu Berdiri Krim'},
      frontLeft: {propId: 'side_coffee_table', label: 'Meja Cangkir Teh'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Jendela Empuk'},
      companion: {propId: 'side_coffee_table', label: 'Meja Kopi Rendah'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Daun Tropis'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Permainan Papan'},
      frontRight: {propId: 'floor_lamp_arch', label: 'Lampu Sudut Hangat'},
    },
  },
  bedroom_cozy: {
    palette: {primary: 0xf4a594, secondary: 0x9cd2be, accent: 0xfde08c, wood: 0xe4aa72, fabric: 0xffc6b8, ink: 0x7c4e38},
    seatLabel: 'Duduk di Bantal',
    doorOpenLabel: 'Buka Peti Mainan',
    doorCloseLabel: 'Tutup Peti Mainan',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'woven_toy_basket', label: 'Keranjang Boneka Beruang'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Lantai Pastel'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Mainan Kamar'},
      frontLeft: {propId: 'toy_blocks_wagon', label: 'Gerobak Balok ABC'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Buku Dongeng'},
    },
    side: {
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Tidur Lengkung'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Bantal & Boneka'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Jendela Pelangi'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Selimut'},
      frontLeft: {propId: 'side_coffee_table', label: 'Meja Susu Hangat'},
    },
    corner: {
      seat: {propId: 'pouf_floor_cushion', label: 'Pouf Pojok Loteng'},
      companion: {propId: 'low_bookshelf_crate', label: 'Rak Buku Bawah Tangga'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Bintang Hangat'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Harta Mainan'},
      frontRight: {propId: 'toy_blocks_wagon', label: 'Gerobak Balok Warna'},
    },
  },
  naoki_bedroom: {
    palette: {primary: 0x7eb0de, secondary: 0x9cc89e, accent: 0xf7d26a, wood: 0xdfaa70, fabric: 0xf4e4c8, ink: 0x865634},
    seatLabel: 'Duduk di Bantal Lantai',
    doorOpenLabel: 'Buka Peti Mainan',
    doorCloseLabel: 'Tutup Peti Mainan',
    squishLabel: 'Tekanan Bantal Lantai (Squish)',
    reverse: {
      backLeft: {propId: 'woven_toy_basket', label: 'Keranjang Kelinci Plushie'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Lantai Polkadot'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Mainan Naoki'},
      frontLeft: {propId: 'toy_blocks_wagon', label: 'Kereta Balok Warna'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Buku Bergambar'},
    },
    side: {
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Bintang Tidur'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Bola & Balok'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Jendela Naoki'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Boneka Gajah'},
      frontLeft: {propId: 'side_coffee_table', label: 'Meja Gambar Naoki'},
    },
    corner: {
      seat: {propId: 'pouf_floor_cushion', label: 'Beanbag Krem Empuk'},
      companion: {propId: 'low_bookshelf_crate', label: 'Rak Mainan Kayu'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Awan Hangat'},
      interactive: {propId: 'playground_toy_chest', label: 'Kotak Mainan Pintu Besar'},
      frontRight: {propId: 'toy_blocks_wagon', label: 'Kereta Kayu Naoki'},
    },
  },
  kitchen_sunny: {
    palette: {primary: 0x92cfb8, secondary: 0xf7c96c, accent: 0xf28d78, wood: 0xdf9f62, fabric: 0xfce6a8, ink: 0x744d34},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Pantri',
    doorCloseLabel: 'Tutup Peti Pantri',
    squishLabel: 'Tekanan Kursi (Squish)',
    reverse: {
      backLeft: {propId: 'kitchen_tea_trolley', label: 'Troli Sarapan & Teko'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Sarapan Gingham'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Roti & Selai'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Herba Dapur'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Kue Pagi'},
    },
    side: {
      farLeft: {propId: 'kitchen_tea_trolley', label: 'Troli Bumbu & Teh'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Kotak Bahan Masak'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bangku Dapur Empuk'},
      frontRight: {propId: 'market_produce_cart', label: 'Keranjang Buah Segar'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Daun Mint'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Pantri'},
      companion: {propId: 'kitchen_tea_trolley', label: 'Troli Croissant'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Tanaman Jendela'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Roti Segar'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Teh & Biskuit'},
    },
  },
  bathroom_pastel: {
    palette: {primary: 0x8cd2c6, secondary: 0xfae188, accent: 0xf6a498, wood: 0xe6b682, fabric: 0xc8eee4, ink: 0x4f746d},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Keranjang Handuk',
    doorCloseLabel: 'Tutup Keranjang Handuk',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'bath_towel_stool', label: 'Bangku Handuk & Bebek'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bangku Mandi Empuk'},
      interactive: {propId: 'bath_hamper_duck', label: 'Keranjang Linen Berengsel'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Pakis Lembap'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Mainan Mandi'},
    },
    side: {
      farLeft: {propId: 'potted_monstera', label: 'Tanaman Sudut Mint'},
      interactive: {propId: 'bath_hamper_duck', label: 'Keranjang Handuk Lipat'},
      seat: {propId: 'bath_towel_stool', label: 'Bangku Kayu & Bebek'},
      frontRight: {propId: 'pouf_floor_cushion', label: 'Keset Bantal Empuk'},
      frontLeft: {propId: 'side_coffee_table', label: 'Meja Sabun & Spons'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Linen'},
      companion: {propId: 'bath_towel_stool', label: 'Bangku Handuk Gulung'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Pakis Jendela'},
      interactive: {propId: 'bath_hamper_duck', label: 'Keranjang Cucian Pastel'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Bebek Karet'},
    },
  },
  school_classroom: {
    palette: {primary: 0xf4c468, secondary: 0x84c4a8, accent: 0xf08c78, wood: 0xdf9f62, fabric: 0xaad8c2, ink: 0x7a5132},
    seatLabel: 'Duduk di Bantal',
    doorOpenLabel: 'Buka Kotak Alat',
    doorCloseLabel: 'Tutup Kotak Alat',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'school_cubby_pack', label: 'Rak Tas & Ransel Kelas'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Duduk Belajar'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Krayon & Karya'},
      frontLeft: {propId: 'school_art_easel', label: 'Easel Lukis Krayon'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Buku Pelajaran'},
    },
    side: {
      farLeft: {propId: 'school_art_easel', label: 'Papan Lukis Jendela'},
      interactive: {propId: 'school_cubby_pack', label: 'Loker Alat Warna'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Jendela Kelas'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Tanaman Sains'},
      frontLeft: {propId: 'toy_blocks_wagon', label: 'Keranjang Balok Huruf'},
    },
    corner: {
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Pojok Baca'},
      companion: {propId: 'low_bookshelf_crate', label: 'Rak Buku Bergambar'},
      farLeft: {propId: 'school_art_easel', label: 'Easel Lukis Sudut'},
      interactive: {propId: 'school_cubby_pack', label: 'Kotak Perlengkapan Seni'},
      frontRight: {propId: 'library_book_trolley', label: 'Troli Cerita Kelas'},
    },
  },
  hospital_room: {
    palette: {primary: 0x88cfb8, secondary: 0xf7b29c, accent: 0xffe48c, wood: 0xe6b882, fabric: 0xbce6d8, ink: 0x4a7b70},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Kotak Medis',
    doorCloseLabel: 'Tutup Kotak Medis',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'hospital_care_cart', label: 'Troli Bunga & Boneka'},
      seat: {propId: 'pouf_floor_cushion', label: 'Pouf Penjenguk Hangat'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak P3K & Selimut'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Bunga Segar'},
      frontRight: {propId: 'vintage_tv_cart', label: 'Troli TV Ruang Rawat'},
    },
    side: {
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Baca Lembut'},
      interactive: {propId: 'hospital_care_cart', label: 'Kotak Perawatan Klinik'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Sisi Lorong'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Buku Hiburan'},
      frontLeft: {propId: 'woven_toy_basket', label: 'Keranjang Boneka Lucu'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Tunggu Keluarga'},
      companion: {propId: 'side_coffee_table', label: 'Meja Teh Penjenguk'},
      farLeft: {propId: 'potted_monstera', label: 'Tanaman Hijau Tenang'},
      interactive: {propId: 'hospital_care_cart', label: 'Troli Perawatan Ramah'},
      frontRight: {propId: 'floor_lamp_arch', label: 'Lampu Sudut Hangat'},
    },
  },
  city_street: {
    palette: {primary: 0x7cb0d4, secondary: 0xf5a082, accent: 0xfbe082, wood: 0xdca068, fabric: 0xa2cce8, ink: 0x4a6680},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Kotak Pos',
    doorCloseLabel: 'Tutup Kotak Pos',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'street_planter_sign', label: 'Pot Bunga & Papan Kafe'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Trotoar Toko'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Boks Paket Kafe'},
      frontLeft: {propId: 'bakery_cake_trolley', label: 'Kereta Kue Trotoar'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Tanaman Jalan'},
    },
    side: {
      farLeft: {propId: 'street_planter_sign', label: 'Papan Halte & Hidran'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Pos Trotoar'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Halte Bus'},
      frontRight: {propId: 'train_luggage_stack', label: 'Tumpukan Koper Pelancong'},
      frontLeft: {propId: 'ice_cream_bistro', label: 'Meja Kafe Pinggir Jalan'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Kafe'},
      companion: {propId: 'ice_cream_bistro', label: 'Meja Bistro Trotoar'},
      farLeft: {propId: 'street_planter_sign', label: 'Pot Tulip & Papan Menu'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Keranjang Bunga Kafe'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Palem Sudut'},
    },
  },
  fire_station: {
    palette: {primary: 0xeb7864, secondary: 0xfad872, accent: 0x8cc8dc, wood: 0xd99b62, fabric: 0xf4a494, ink: 0x8f3326},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Alat',
    doorCloseLabel: 'Tutup Peti Alat',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'fire_gear_stand', label: 'Rak Helm & Selang'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Kru Siaga'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Peralatan Darurat'},
      frontLeft: {propId: 'police_desk_caddy', label: 'Kerucut & Megafon'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Kopi Pos'},
    },
    side: {
      farLeft: {propId: 'fire_gear_stand', label: 'Tiang Helm Pemadam'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kompartemen Selang'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bangku Istirahat Pos'},
      frontRight: {propId: 'street_planter_sign', label: 'Hidran & Papan Siaga'},
      frontLeft: {propId: 'police_desk_caddy', label: 'Kerucut Keselamatan'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Santai Kru'},
      companion: {propId: 'side_coffee_table', label: 'Meja Panggilan & Mug'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Gantung Hangat'},
      interactive: {propId: 'fire_gear_stand', label: 'Peti Helm & Alat'},
      frontRight: {propId: 'potted_monstera', label: 'Tanaman Pos Pemadam'},
    },
  },
  police_station: {
    palette: {primary: 0x76a6d4, secondary: 0xf6d578, accent: 0x98d0b8, wood: 0xdca26c, fabric: 0xa2c8e8, ink: 0x3f628a},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Kotak Berkas',
    doorCloseLabel: 'Tutup Kotak Berkas',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'police_desk_caddy', label: 'Kerucut & Walkie-Talkie'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Konter Laporan'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Arsip Komunitas'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Tanaman Lobi'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Buku Panduan'},
    },
    side: {
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Koridor Kantor'},
      interactive: {propId: 'police_desk_caddy', label: 'Peti Perlengkapan Patroli'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bangku Koridor Biru'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Arsip Rapi'},
      frontLeft: {propId: 'street_planter_sign', label: 'Papan Informasi Ramah'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Tunggu Nyaman'},
      companion: {propId: 'side_coffee_table', label: 'Meja Donat & Kopi'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Daun Sudut'},
      interactive: {propId: 'police_desk_caddy', label: 'Kotak Laporan Ramah'},
      frontRight: {propId: 'floor_lamp_arch', label: 'Lampu Baca Lobi'},
    },
  },
  bakery_cafe: {
    palette: {primary: 0xf6a294, secondary: 0xfce198, accent: 0x92d4bc, wood: 0xe3a872, fabric: 0xffc8be, ink: 0x8f523a},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Kotak Kue',
    doorCloseLabel: 'Tutup Kotak Kue',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'bakery_cake_trolley', label: 'Troli Kue Stroberi'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Bar Espresso'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Kotak Roti Croissant'},
      frontLeft: {propId: 'street_planter_sign', label: 'Papan Menu Kafe'},
      frontRight: {propId: 'ice_cream_bistro', label: 'Meja Kopi & Kue'},
    },
    side: {
      farLeft: {propId: 'street_planter_sign', label: 'Papan Promo Roti'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Kemasan Kue'},
      seat: {propId: 'pouf_floor_cushion', label: 'Pouf Kafe Pastel'},
      frontRight: {propId: 'bakery_cake_trolley', label: 'Rak Kue Lapis'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Tanaman Kafe'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Sofa Jendela Teh Sore'},
      companion: {propId: 'ice_cream_bistro', label: 'Meja Teh & Tart'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Kafe Hangat'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Kotak Biskuit Segar'},
      frontRight: {propId: 'bakery_cake_trolley', label: 'Troli Pastry Mini'},
    },
  },
  supermarket_mart: {
    palette: {primary: 0x7ecba0, secondary: 0xf7b078, accent: 0xfde27e, wood: 0xdfa66e, fabric: 0xa8e0c0, ink: 0x487a62},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Buah',
    doorCloseLabel: 'Tutup Peti Buah',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'market_produce_cart', label: 'Kereta Buah & Sayur'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bangku Istirahat Pasar'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Apel & Jeruk'},
      frontLeft: {propId: 'street_planter_sign', label: 'Papan Diskon Segar'},
      frontRight: {propId: 'kitchen_tea_trolley', label: 'Troli Belanja Mini'},
    },
    side: {
      farLeft: {propId: 'street_planter_sign', label: 'Papan Lorong Camilan'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Stok Buah'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Tunggu Belanja'},
      frontRight: {propId: 'market_produce_cart', label: 'Keranjang Sayur Segar'},
      frontLeft: {propId: 'hinged_picnic_cooler', label: 'Pendingin Minuman'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Area Promosi'},
      companion: {propId: 'side_coffee_table', label: 'Meja Tester Camilan'},
      farLeft: {propId: 'market_produce_cart', label: 'Pajangan Buah Tropis'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Kotak Es Minuman'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Hijau Sudut'},
    },
  },
  library_bookshop: {
    palette: {primary: 0xdca066, secondary: 0x86bfa6, accent: 0xf2a68a, wood: 0xd08e54, fabric: 0xf4cfa0, ink: 0x7c4c2c},
    seatLabel: 'Duduk di Bantal',
    doorOpenLabel: 'Buka Peti Buku',
    doorCloseLabel: 'Tutup Peti Buku',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'library_book_trolley', label: 'Troli Buku Pustaka'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Baca Empuk'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Koleksi Dongeng'},
      frontLeft: {propId: 'floor_lamp_arch', label: 'Lampu Baca Klasik'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Kotak Buku Bergambar'},
    },
    side: {
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Lorong Buku'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Pengembalian Buku'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Lorong Baca'},
      frontRight: {propId: 'library_book_trolley', label: 'Kereta Buku Baru'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Tanaman Baca'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Cerita'},
      companion: {propId: 'side_coffee_table', label: 'Meja Buku & Teh'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Baca Hangat'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Atlas & Cerita'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Buku Anak'},
    },
  },
  playground_sunny: {
    palette: {primary: 0xf59d78, secondary: 0x8ad0a2, accent: 0xfce07e, wood: 0xdfa064, fabric: 0xffc6a4, ink: 0x7c4e32},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Mainan',
    doorCloseLabel: 'Tutup Peti Mainan',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'playground_sand_set', label: 'Ember Pasir & Bola'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Area Ayunan'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Mainan Taman'},
      frontLeft: {propId: 'toy_blocks_wagon', label: 'Gerobak Mainan Taman'},
      frontRight: {propId: 'hinged_picnic_cooler', label: 'Kotak Bekal Piknik'},
    },
    side: {
      farLeft: {propId: 'potted_monstera', label: 'Semak Bunga Taman'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Bola & Sekop'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Benteng Main'},
      frontRight: {propId: 'playground_sand_set', label: 'Set Istana Pasir'},
      frontLeft: {propId: 'toy_blocks_wagon', label: 'Gerobak Balok Ceria'},
    },
    corner: {
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Piknik Teduh'},
      companion: {propId: 'playground_sand_set', label: 'Ember & Istana Pasir'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Rimbun Taman'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Mainan Bak Pasir'},
      frontRight: {propId: 'hinged_picnic_cooler', label: 'Keranjang Camilan'},
    },
  },
  gym_pastel: {
    palette: {primary: 0x82c8be, secondary: 0xf4a088, accent: 0xfce082, wood: 0xdea672, fabric: 0xaadcd4, ink: 0x4b6a68},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Loker Gym',
    doorCloseLabel: 'Tutup Loker Gym',
    squishLabel: 'Tekanan Matras (Squish)',
    reverse: {
      backLeft: {propId: 'gym_gear_rack', label: 'Rak Barbel & Matras'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Peregangan'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Perlengkapan Gym'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Hijau Studio'},
      frontRight: {propId: 'bath_towel_stool', label: 'Bangku Handuk & Botol'},
    },
    side: {
      farLeft: {propId: 'gym_gear_rack', label: 'Rak Matras Yoga'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Tali Lompat'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Istirahat Gym'},
      frontRight: {propId: 'bath_towel_stool', label: 'Bangku Handuk Segar'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Tanaman Segar'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Peregangan'},
      companion: {propId: 'gym_gear_rack', label: 'Rak Barbel Pastel'},
      farLeft: {propId: 'potted_monstera', label: 'Tanaman Jendela Gym'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Cooler Minuman Isotonik'},
      frontRight: {propId: 'bath_towel_stool', label: 'Handuk Gulung & Botol'},
    },
  },
  pool_sunny: {
    palette: {primary: 0x76c4dc, secondary: 0xf8b082, accent: 0xfee07e, wood: 0xe6b47e, fabric: 0xa4dff0, ink: 0x3b7c94},
    seatLabel: 'Duduk di Kursi',
    doorOpenLabel: 'Buka Cooler Kolam',
    doorCloseLabel: 'Tutup Cooler Kolam',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'pool_float_caddy', label: 'Ban Donat & Rak Handuk'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Gazebo Kolam'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Cooler Minuman Dingin'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Palem Kolam'},
      frontRight: {propId: 'ice_cream_bistro', label: 'Meja Minuman Tropis'},
    },
    side: {
      farLeft: {propId: 'pool_float_caddy', label: 'Stand Ban Pelampung'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Kotak Es Tepi Kolam'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Santai Payung'},
      frontRight: {propId: 'bath_towel_stool', label: 'Handuk & Sandal Kolam'},
      frontLeft: {propId: 'playground_sand_set', label: 'Bola Air & Ember'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Kursi Cabana Teduh'},
      companion: {propId: 'ice_cream_bistro', label: 'Meja Es Kelapa'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Palem Cabana'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Cooler Buah Segar'},
      frontRight: {propId: 'pool_float_caddy', label: 'Ban Donat Pink'},
    },
  },
  beach_pier: {
    palette: {primary: 0x72c8d4, secondary: 0xf6a678, accent: 0xfee080, wood: 0xe2ae74, fabric: 0xa4e2ea, ink: 0x3b7d8c},
    seatLabel: 'Duduk di Bantal',
    doorOpenLabel: 'Buka Cooler Pantai',
    doorCloseLabel: 'Tutup Cooler Pantai',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'beach_surf_set', label: 'Papan Selancar & Bintang Laut'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Pasir Kios'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Cooler Kios Pantai'},
      frontLeft: {propId: 'nautical_barrel_buoy', label: 'Tong Kayu & Pelampung'},
      frontRight: {propId: 'playground_sand_set', label: 'Ember Pasir & Sekop'},
    },
    side: {
      farLeft: {propId: 'beach_surf_set', label: 'Papan Selancar Garis'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Kotak Bekal Pantai'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Dermaga Kayu'},
      frontRight: {propId: 'nautical_barrel_buoy', label: 'Tong Dermaga & Tali'},
      frontLeft: {propId: 'playground_sand_set', label: 'Bola Pantai & Ember'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Santai Laut'},
      companion: {propId: 'side_coffee_table', label: 'Meja Kelapa Muda'},
      farLeft: {propId: 'beach_surf_set', label: 'Selancar & Lentera Pantai'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Keranjang Piknik Pantai'},
      frontRight: {propId: 'pool_float_caddy', label: 'Ban Renang & Handuk'},
    },
  },
  studio_sunlit: {
    palette: {primary: 0xf2a672, secondary: 0x8cc6c0, accent: 0xfbe082, wood: 0xdfa66e, fabric: 0xf6c89c, ink: 0x6b4730},
    seatLabel: 'Duduk di Kursi',
    doorOpenLabel: 'Buka Peti Properti',
    doorCloseLabel: 'Tutup Peti Properti',
    squishLabel: 'Tekanan Kursi (Squish)',
    reverse: {
      backLeft: {propId: 'studio_light_tripod', label: 'Lampu Softbox Studio'},
      seat: {propId: 'studio_director_chair', label: 'Kursi Sutradara'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Properti Studio'},
      frontLeft: {propId: 'cinema_reel_stanchion', label: 'Gulungan Film & Klaper'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Monstera Studio'},
    },
    side: {
      farLeft: {propId: 'studio_light_tripod', label: 'Tripod Lampu Utama'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Koper Lensa & Kabel'},
      seat: {propId: 'studio_director_chair', label: 'Kursi Kru Lipat'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Naskah & Kopi'},
      frontLeft: {propId: 'cinema_reel_stanchion', label: 'Tiang Pembatas Studio'},
    },
    corner: {
      seat: {propId: 'studio_director_chair', label: 'Kursi Sutradara Pojok'},
      companion: {propId: 'side_coffee_table', label: 'Meja Storyboard'},
      farLeft: {propId: 'studio_light_tripod', label: 'Lampu Fill Hangat'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Kostum & Properti'},
      frontRight: {propId: 'floor_lamp_arch', label: 'Lampu Sudut Studio'},
    },
  },
  house_treehouse: {
    palette: {primary: 0x9ece7a, secondary: 0xf4ba7c, accent: 0xfee48a, wood: 0xeea968, fabric: 0xc8e49c, ink: 0xa65e32},
    seatLabel: 'Duduk di Bantal',
    doorOpenLabel: 'Buka Peti Petualang',
    doorCloseLabel: 'Tutup Peti Petualang',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'camp_pack_lantern', label: 'Ransel & Lentera Rimba'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Daun Rimba'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Peta Harta'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Pakis Pohon'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Kotak Buku Petualang'},
    },
    side: {
      farLeft: {propId: 'camp_pack_lantern', label: 'Lentera Dinding Kayu'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Tali & Kompas'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Log Rimba'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Teropong'},
      frontLeft: {propId: 'potted_monstera', label: 'Tanaman Kanopi'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Pengintai'},
      companion: {propId: 'side_coffee_table', label: 'Meja Tunggul Pohon'},
      farLeft: {propId: 'camp_pack_lantern', label: 'Lentera & Ransel'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Harta Karun'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Rimbun Hutan'},
    },
  },
  house_tatami: {
    palette: {primary: 0xa0cb88, secondary: 0xf4bc8c, accent: 0xf9de8e, wood: 0xe6a66c, fabric: 0xc2e0a8, ink: 0x8e5936},
    seatLabel: 'Duduk di Zabuton',
    doorOpenLabel: 'Buka Kotak Teh',
    doorCloseLabel: 'Tutup Kotak Teh',
    squishLabel: 'Tekanan Zabuton (Squish)',
    reverse: {
      backLeft: {propId: 'tatami_andon_tea', label: 'Lentera Andon & Teko Matcha'},
      seat: {propId: 'pouf_floor_cushion', label: 'Zabuton Tenun Hijau'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Teh Kayu Hinoki'},
      frontLeft: {propId: 'sakura_stone_lantern', label: 'Lentera Taman Bambu'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Bonsai Hijau'},
    },
    side: {
      farLeft: {propId: 'tatami_andon_tea', label: 'Lampu Kertas Shoji'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Keramik Teh'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Tatami Empuk'},
      frontRight: {propId: 'sakura_stone_lantern', label: 'Lentera Batu Mini'},
      frontLeft: {propId: 'side_coffee_table', label: 'Meja Chabudai Rendah'},
    },
    corner: {
      seat: {propId: 'pouf_floor_cushion', label: 'Zabuton Pojok Teh'},
      companion: {propId: 'tatami_andon_tea', label: 'Set Teh Matcha & Kue'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Kertas Hangat'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Upacara Teh'},
      frontRight: {propId: 'potted_monstera', label: 'Bonsai Sudut Tenang'},
    },
  },
  house_grandma: {
    palette: {primary: 0xd89c62, secondary: 0x8cb898, accent: 0xf5d27a, wood: 0xb87644, fabric: 0xeec088, ink: 0x6e4328},
    seatLabel: 'Duduk di Dipan',
    doorOpenLabel: 'Buka Peti Jati',
    doorCloseLabel: 'Tutup Peti Jati',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'joglo_brass_tray', label: 'Meja Kendi & Kue Nenek'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Batik Jati'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Pusaka Kayu Jati'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Sri Rejeki'},
      frontRight: {propId: 'vintage_tv_cart', label: 'Meja TV Klasik Nenek'},
    },
    side: {
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Antik Kuningan'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Kain Batik'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Lorong Gebyok'},
      frontRight: {propId: 'joglo_brass_tray', label: 'Nampan Kuningan & Teko'},
      frontLeft: {propId: 'woven_toy_basket', label: 'Keranjang Anyaman Pandan'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Kursi Pojok Nenek'},
      companion: {propId: 'joglo_brass_tray', label: 'Meja Teh & Toples Kue'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Sudut Joglo'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Kenangan Jati'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Tanaman Teras'},
    },
  },
  house_villa_bali: {
    palette: {primary: 0x7ec8be, secondary: 0xf5be88, accent: 0xfee292, wood: 0xdca066, fabric: 0xb2e6de, ink: 0x5c6e62},
    seatLabel: 'Duduk di Daybed',
    doorOpenLabel: 'Buka Peti Rotan',
    doorCloseLabel: 'Tutup Peti Rotan',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'bali_lotus_lantern', label: 'Guci Teratai & Lentera Rotan'},
      seat: {propId: 'pouf_floor_cushion', label: 'Pouf Resor Toska'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Peti Handuk & Kelapa'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Monstera Vila'},
      frontRight: {propId: 'bath_towel_stool', label: 'Keranjang Handuk Spa'},
    },
    side: {
      farLeft: {propId: 'bali_lotus_lantern', label: 'Lentera Batu Kamboja'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Rotan Terbuka'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Koridor Vila'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Palem Tropis'},
      frontLeft: {propId: 'side_coffee_table', label: 'Meja Minuman Kelapa'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Bantal Toska'},
      companion: {propId: 'bali_lotus_lantern', label: 'Mangkuk Kamboja & Lentera'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Monstera Besar'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Peti Minuman Tropis'},
      frontRight: {propId: 'bath_towel_stool', label: 'Handuk Gulung Vila'},
    },
  },
  house_cabin_pine: {
    palette: {primary: 0xd98468, secondary: 0x86b892, accent: 0xf7d682, wood: 0xc2804c, fabric: 0xefa890, ink: 0x73442a},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Kayu',
    doorCloseLabel: 'Tutup Peti Kayu',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'vintage_tv_cart', label: 'Kredenza Kayu Kabin'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Tartan Hangat'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Kayu Bakar'},
      frontLeft: {propId: 'camp_pack_lantern', label: 'Lentera & Ransel Pinus'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Kakao Panas'},
    },
    side: {
      farLeft: {propId: 'camp_pack_lantern', label: 'Lentera Dinding Log'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Selimut Wol'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Kayu Pinus'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Buku Kabin'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Cemara Mini'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Tartan Pojok'},
      companion: {propId: 'side_coffee_table', label: 'Meja Tunggul & Cokelat'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Kabin Hangat'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Perlengkapan Gunung'},
      frontRight: {propId: 'camp_pack_lantern', label: 'Lentera Kuningan'},
    },
  },
  house_attic_loft: {
    palette: {primary: 0xa49cd6, secondary: 0xf7d882, accent: 0x8ec8dc, wood: 0xd9a270, fabric: 0xc8c0ee, ink: 0x574c7d},
    seatLabel: 'Duduk di Bantal',
    doorOpenLabel: 'Buka Koper Antik',
    doorCloseLabel: 'Tutup Koper Antik',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'attic_star_globe', label: 'Globe Bintang & Atlas'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Bintang Lavender'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Koper Kenangan Loteng'},
      frontLeft: {propId: 'vintage_tv_cart', label: 'TV Retro Loteng'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Peta Langit'},
    },
    side: {
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Langit Malam'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Teleskop & Lensa'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Koridor Loteng'},
      frontRight: {propId: 'attic_star_globe', label: 'Bola Dunia Bercahaya'},
      frontLeft: {propId: 'train_luggage_stack', label: 'Tumpukan Koper Antik'},
    },
    corner: {
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Bintang Pojok'},
      companion: {propId: 'attic_star_globe', label: 'Globe Langit & Lentera'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Baca Bintang'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Buku Astronomi'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Atlas Bintang'},
    },
  },
  house_beach_bungalow: {
    palette: {primary: 0x7cccd6, secondary: 0xf6b888, accent: 0xfee086, wood: 0xdfb07c, fabric: 0xb0e4ec, ink: 0x437882},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Bahari',
    doorCloseLabel: 'Tutup Peti Bahari',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'beach_surf_set', label: 'Papan Selancar Pastel'},
      seat: {propId: 'pouf_floor_cushion', label: 'Pouf Linen Ombak'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Kerang & Bahari'},
      frontLeft: {propId: 'nautical_barrel_buoy', label: 'Pelampung & Lentera Laut'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Kayu Apung'},
    },
    side: {
      farLeft: {propId: 'beach_surf_set', label: 'Selancar Beranda Laut'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Peti Handuk Pantai'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Koridor Pesisir'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Palem Pesisir'},
      frontLeft: {propId: 'nautical_barrel_buoy', label: 'Tong Kayu Bahari'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Jendela Toska'},
      companion: {propId: 'side_coffee_table', label: 'Meja Minuman Tropis'},
      farLeft: {propId: 'beach_surf_set', label: 'Selancar & Bintang Laut'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Koleksi Kerang'},
      frontRight: {propId: 'pool_float_caddy', label: 'Ban Renang & Handuk'},
    },
  },
  house_greenhouse: {
    palette: {primary: 0x86c696, secondary: 0xe89a7c, accent: 0xfbe088, wood: 0xd9a068, fabric: 0xb4dfc0, ink: 0x4b7858},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Kotak Benih',
    doorCloseLabel: 'Tutup Kotak Benih',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'greenhouse_potting_cart', label: 'Troli Pot & Cloche Kaca'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Kebun Sage'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Kotak Benih & Alat Kebun'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Monstera Subur'},
      frontRight: {propId: 'farm_wheelbarrow', label: 'Gerobak Pot Bunga'},
    },
    side: {
      farLeft: {propId: 'potted_monstera', label: 'Pot Pakis Konservatori'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Pupuk & Sekop'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bangku Lorong Bunga'},
      frontRight: {propId: 'greenhouse_potting_cart', label: 'Meja Tanam Roda'},
      frontLeft: {propId: 'sakura_stone_lantern', label: 'Lentera Kebun Batu'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Botani'},
      companion: {propId: 'greenhouse_potting_cart', label: 'Troli Tanaman Herba'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Monstera Tinggi'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Kotak Biji Bunga'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Teh Kebun'},
    },
  },
  station_train: {
    palette: {primary: 0x7eb8b2, secondary: 0xeb8c76, accent: 0xf8d87a, wood: 0xd49860, fabric: 0xaad8d2, ink: 0x456e6a},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Koper Peron',
    doorCloseLabel: 'Tutup Koper Peron',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'train_luggage_stack', label: 'Tumpukan Koper Klasik'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Gedung Tiket'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Bagasi Stasiun'},
      frontLeft: {propId: 'street_planter_sign', label: 'Papan Jadwal & Pot'},
      frontRight: {propId: 'camp_pack_lantern', label: 'Lentera Sinyal Kereta'},
    },
    side: {
      farLeft: {propId: 'street_planter_sign', label: 'Tiang Papan Peron'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Koper Bagasi Berengsel'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Tunggu Rel'},
      frontRight: {propId: 'train_luggage_stack', label: 'Koper Kulit Pelancong'},
      frontLeft: {propId: 'side_coffee_table', label: 'Meja Kopi Peron'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Loket'},
      companion: {propId: 'train_luggage_stack', label: 'Tumpukan Koper Tiket'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Peron Klasik'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Loker Bagasi Mini'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Tanaman Stasiun'},
    },
  },
  clinic_vet: {
    palette: {primary: 0x86d0bc, secondary: 0xf6a68c, accent: 0xfee086, wood: 0xe2ae76, fabric: 0xb6e6d8, ink: 0x477a6e},
    seatLabel: 'Duduk di Bantal',
    doorOpenLabel: 'Buka Kandang Pet',
    doorCloseLabel: 'Tutup Kandang Pet',
    squishLabel: 'Tekanan Kasur Pet (Squish)',
    reverse: {
      backLeft: {propId: 'hospital_care_cart', label: 'Troli Vitamin & Camilan'},
      seat: {propId: 'pouf_floor_cushion', label: 'Kasur Kucing Empuk'},
      interactive: {propId: 'vet_pet_carrier', label: 'Kandang Hewan & Mangkuk'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Hijau Klinik'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Mainan Hewan'},
    },
    side: {
      farLeft: {propId: 'low_bookshelf_crate', label: 'Rak Buku Hewan'},
      interactive: {propId: 'vet_pet_carrier', label: 'Pet Carrier Mint'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Koridor Klinik'},
      frontRight: {propId: 'hospital_care_cart', label: 'Troli Perawatan Hewan'},
      frontLeft: {propId: 'woven_toy_basket', label: 'Keranjang Bola & Tulang'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Tunggu Hewan'},
      companion: {propId: 'vet_pet_carrier', label: 'Mangkuk Paw & Carrier'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Tanaman Ramah'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Camilan Kucing'},
      frontRight: {propId: 'pouf_floor_cushion', label: 'Bantal Tidur Hewan'},
    },
  },
  night_market: {
    palette: {primary: 0xf0846e, secondary: 0xfad672, accent: 0x82c4bc, wood: 0xc98a52, fabric: 0xf7ae98, ink: 0x7c3e2e},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Kotak Jajan',
    doorCloseLabel: 'Tutup Kotak Jajan',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'night_market_lantern', label: 'Tiang Lampion & Ramen'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Kedai Jajanan'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Kotak Takoyaki Hangat'},
      frontLeft: {propId: 'bakery_cake_trolley', label: 'Gerobak Camilan Malam'},
      frontRight: {propId: 'tatami_andon_tea', label: 'Lentera Kertas & Teh'},
    },
    side: {
      farLeft: {propId: 'night_market_lantern', label: 'Lampion Gang Ramen'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Bahan Mi & Kuah'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bangku Kedai Kayu'},
      frontRight: {propId: 'market_produce_cart', label: 'Keranjang Jajanan Pasar'},
      frontLeft: {propId: 'tatami_andon_tea', label: 'Lentera Lantai Hangat'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Lampion'},
      companion: {propId: 'night_market_lantern', label: 'Meja Ramen & Lampion'},
      farLeft: {propId: 'tatami_andon_tea', label: 'Lentera Kertas Merah'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Kotak Camilan Manis'},
      frontRight: {propId: 'ice_cream_bistro', label: 'Meja Minuman Malam'},
    },
  },
  cinema_retro: {
    palette: {primary: 0xe67c8e, secondary: 0xf6d47e, accent: 0x88ccd8, wood: 0xbf7e54, fabric: 0xf4a4b2, ink: 0x7c3e50},
    seatLabel: 'Duduk di Kursi',
    doorOpenLabel: 'Buka Kotak Snack',
    doorCloseLabel: 'Tutup Kotak Snack',
    squishLabel: 'Tekanan Kursi (Squish)',
    reverse: {
      backLeft: {propId: 'cinema_reel_stanchion', label: 'Rol Film & Tiang Beludru'},
      seat: {propId: 'studio_director_chair', label: 'Kursi Ruang Proyektor'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Kaset & Snack'},
      frontLeft: {propId: 'studio_light_tripod', label: 'Lampu Sorot Teater'},
      frontRight: {propId: 'ice_cream_bistro', label: 'Meja Popcorn & Soda'},
    },
    side: {
      farLeft: {propId: 'cinema_reel_stanchion', label: 'Tiang Pembatas Marquee'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Poster & Tiket'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Lorong Bioskop'},
      frontRight: {propId: 'street_planter_sign', label: 'Papan Poster Film'},
      frontLeft: {propId: 'ice_cream_bistro', label: 'Meja Popcorn Retro'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Beludru VIP'},
      companion: {propId: 'ice_cream_bistro', label: 'Meja Soda & Popcorn'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Retro Emas'},
      interactive: {propId: 'cinema_reel_stanchion', label: 'Kotak Rol Film Klasik'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Palem Lobi'},
    },
  },
  music_studio: {
    palette: {primary: 0x8e9ed8, secondary: 0xf4a47c, accent: 0xfce082, wood: 0xd49660, fabric: 0xb6c2ec, ink: 0x4c527a},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Vinyl',
    doorCloseLabel: 'Tutup Peti Vinyl',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'music_amp_vinyl', label: 'Amp Gitar & Peti Vinyl'},
      seat: {propId: 'pouf_floor_cushion', label: 'Pouf Ruang Mixing'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Flight-Case Kabel & Mic'},
      frontLeft: {propId: 'studio_light_tripod', label: 'Lampu Rekaman Hangat'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Headphone & Kopi'},
    },
    side: {
      farLeft: {propId: 'music_amp_vinyl', label: 'Amp Akustik & Ukulele'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Piringan Hitam'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Koridor Akustik'},
      frontRight: {propId: 'floor_lamp_arch', label: 'Lampu Studio Lengkung'},
      frontLeft: {propId: 'low_bookshelf_crate', label: 'Rak Partitur Musik'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Latihan Akustik'},
      companion: {propId: 'music_amp_vinyl', label: 'Amp Tabung & Vinyl'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Sudut Rekaman'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Efek & Tamborin'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Hijau Studio'},
    },
  },
  toy_workshop: {
    palette: {primary: 0x7cb8e0, secondary: 0xf6a078, accent: 0xfde07e, wood: 0xdfa264, fabric: 0xa8d4f0, ink: 0x5c5240},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Suku Cadang',
    doorCloseLabel: 'Tutup Peti Suku Cadang',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'toy_blocks_wagon', label: 'Gerobak Robot & Balok'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bangku Konter Rakit'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Suku Cadang Mainan'},
      frontLeft: {propId: 'school_art_easel', label: 'Papan Sketsa Mainan'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Boneka Kayu'},
    },
    side: {
      farLeft: {propId: 'school_art_easel', label: 'Papan Blueprint Robot'},
      interactive: {propId: 'playground_toy_chest', label: 'Kotak Palu & Gir Kayu'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Lorong Mainan'},
      frontRight: {propId: 'toy_blocks_wagon', label: 'Kereta Balok ABC'},
      frontLeft: {propId: 'low_bookshelf_crate', label: 'Rak Katalog Mainan'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Desain'},
      companion: {propId: 'toy_blocks_wagon', label: 'Robot Tin & Menara Cincin'},
      farLeft: {propId: 'floor_lamp_arch', label: 'Lampu Kerja Pengrajin'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Koleksi Mainan'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Mainan Jadi'},
    },
  },
  ice_cream_parlor: {
    palette: {primary: 0xffa8be, secondary: 0x92dcc4, accent: 0xffe694, wood: 0xe6b27e, fabric: 0xffccd9, ink: 0x8f5062},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Boks Gelato',
    doorCloseLabel: 'Tutup Boks Gelato',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'ice_cream_bistro', label: 'Meja Sundae Stroberi'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Bar Wafel'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Freezer Gelato Mini'},
      frontLeft: {propId: 'street_planter_sign', label: 'Papan Rasa Es Krim'},
      frontRight: {propId: 'bakery_cake_trolley', label: 'Troli Wafel & Topping'},
    },
    side: {
      farLeft: {propId: 'street_planter_sign', label: 'Papan Cone Es Krim'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Boks Es Krim Mint'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bangku Koridor Manis'},
      frontRight: {propId: 'ice_cream_bistro', label: 'Meja Bistro Pastel'},
      frontLeft: {propId: 'bakery_cake_trolley', label: 'Kereta Kue & Wafel'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Sundae'},
      companion: {propId: 'ice_cream_bistro', label: 'Meja Sundae & Wafel'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Bunga Kedai'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Kotak Es Krim Stroberi'},
      frontRight: {propId: 'floor_lamp_arch', label: 'Lampu Pastel Kedai'},
    },
  },
  camp_meadow: {
    palette: {primary: 0x86cca8, secondary: 0xf59d7a, accent: 0xfce082, wood: 0xd4945a, fabric: 0xf8b89a, ink: 0x7d5538},
    seatLabel: 'Duduk di Bantal',
    doorOpenLabel: 'Buka Cooler Kemah',
    doorCloseLabel: 'Tutup Cooler Kemah',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'camp_pack_lantern', label: 'Ransel & Lentera Danau'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Piknik Dermaga'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Cooler Bekal Kemah'},
      frontLeft: {propId: 'nautical_barrel_buoy', label: 'Tong Kayu & Pelampung'},
      frontRight: {propId: 'side_coffee_table', label: 'Tunggul Mug Kakao'},
    },
    side: {
      farLeft: {propId: 'camp_pack_lantern', label: 'Tiang Lentera Kemah'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Cooler Camper Van'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Kayu Kemah'},
      frontRight: {propId: 'train_luggage_stack', label: 'Tas & Selimut Kemah'},
      frontLeft: {propId: 'farm_wheelbarrow', label: 'Gerobak Kayu Bakar'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Api Unggun'},
      companion: {propId: 'camp_pack_lantern', label: 'Lentera & Kompas'},
      farLeft: {propId: 'potted_monstera', label: 'Semak Pinus Bukit'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Kotak Camilan Kemah'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Enamel & Marshmallow'},
    },
  },
  farm_barn: {
    palette: {primary: 0xe67c6e, secondary: 0xf5cc72, accent: 0x98cc84, wood: 0xd99a5e, fabric: 0xfce096, ink: 0x8f623c},
    seatLabel: 'Duduk di Jerami',
    doorOpenLabel: 'Buka Peti Panen',
    doorCloseLabel: 'Tutup Peti Panen',
    squishLabel: 'Tekanan Jerami (Squish)',
    reverse: {
      backLeft: {propId: 'farm_wheelbarrow', label: 'Gerobak Labu & Jerami'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Jerami Loteng'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Apel & Wortel'},
      frontLeft: {propId: 'market_produce_cart', label: 'Keranjang Hasil Kebun'},
      frontRight: {propId: 'nautical_barrel_buoy', label: 'Tong Kayu Lumbung'},
    },
    side: {
      farLeft: {propId: 'farm_wheelbarrow', label: 'Gerobak Panen Desa'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Kotak Berry & Jagung'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Sisi Lumbung'},
      frontRight: {propId: 'market_produce_cart', label: 'Keranjang Sayur Desa'},
      frontLeft: {propId: 'camp_pack_lantern', label: 'Lentera Lumbung'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Jerami Pojok'},
      companion: {propId: 'farm_wheelbarrow', label: 'Gerobak Labu Oranye'},
      farLeft: {propId: 'camp_pack_lantern', label: 'Lentera Gantung Desa'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Panen Pagi'},
      frontRight: {propId: 'greenhouse_potting_cart', label: 'Pot Bunga Desa'},
    },
  },
  lighthouse_cliff: {
    palette: {primary: 0x78a6c7, secondary: 0xf28c7c, accent: 0xf6cf76, wood: 0xd99e66, fabric: 0xf8f2e4, ink: 0x56748e},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Peta',
    doorCloseLabel: 'Tutup Peti Peta',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'nautical_barrel_buoy', label: 'Tong Kapal & Pelampung'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Navigasi Laut'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Peta & Kompas'},
      frontLeft: {propId: 'attic_star_globe', label: 'Globe Samudra Kuningan'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Catatan Kapten'},
    },
    side: {
      farLeft: {propId: 'nautical_barrel_buoy', label: 'Pelampung & Lentera Laut'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Koleksi Kerang'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Jendela Bulat'},
      frontRight: {propId: 'attic_star_globe', label: 'Bola Dunia Navigasi'},
      frontLeft: {propId: 'train_luggage_stack', label: 'Koper Pelayar Klasik'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Pelaut'},
      companion: {propId: 'side_coffee_table', label: 'Meja Kompas & Teh'},
      farLeft: {propId: 'nautical_barrel_buoy', label: 'Tong Tali & Lentera'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Teropong Kapten'},
      frontRight: {propId: 'attic_star_globe', label: 'Globe Kuningan'},
    },
  },
  museum_dino: {
    palette: {primary: 0x7eaab8, secondary: 0xebd3b0, accent: 0xf6cf7e, wood: 0xcfa472, fabric: 0xa4ccd6, ink: 0x7d654d},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Peti Fosil',
    doorCloseLabel: 'Tutup Peti Fosil',
    squishLabel: 'Tekanan Bangku (Squish)',
    reverse: {
      backLeft: {propId: 'museum_fossil_cart', label: 'Troli Fosil & Kaca Pembesar'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Galeri Amonit'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Artefak Galian'},
      frontLeft: {propId: 'cinema_reel_stanchion', label: 'Tiang Pembatas Kuningan'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Ensiklopedia Dino'},
    },
    side: {
      farLeft: {propId: 'cinema_reel_stanchion', label: 'Tiang Galeri Museum'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Spesimen Fosil'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Koridor Fosil'},
      frontRight: {propId: 'museum_fossil_cart', label: 'Kereta Kurator Fosil'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Pakis Prasejarah'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Sketsa'},
      companion: {propId: 'museum_fossil_cart', label: 'Meja Sketsa & Fosil'},
      farLeft: {propId: 'school_art_easel', label: 'Easel Gambar Dinosaurus'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Kuas & Tulang'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Tanaman Museum'},
    },
  },
  botanical_park: {
    palette: {primary: 0xffc2d6, secondary: 0x8cc8b0, accent: 0xfce08c, wood: 0xdfa274, fabric: 0xffe0ec, ink: 0x8c5a54},
    seatLabel: 'Duduk di Bangku',
    doorOpenLabel: 'Buka Keranjang Piknik',
    doorCloseLabel: 'Tutup Keranjang Piknik',
    squishLabel: 'Tekanan Bantal (Squish)',
    reverse: {
      backLeft: {propId: 'sakura_stone_lantern', label: 'Lentera Batu & Teh Sakura'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Kolam Koi'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Keranjang Piknik Sakura'},
      frontLeft: {propId: 'greenhouse_potting_cart', label: 'Troli Bonsai Sakura'},
      frontRight: {propId: 'tatami_andon_tea', label: 'Set Teh Gazebo'},
    },
    side: {
      farLeft: {propId: 'sakura_stone_lantern', label: 'Lentera Jalan Kelopak'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Keranjang Bekal Taman'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Piknik Sakura'},
      frontRight: {propId: 'greenhouse_potting_cart', label: 'Pot Bunga Mekar'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Taman Rimbun'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pergola Bunga'},
      companion: {propId: 'tatami_andon_tea', label: 'Meja Teh & Mochi'},
      farLeft: {propId: 'sakura_stone_lantern', label: 'Lentera Batu Taman'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Keranjang Piknik Gingham'},
      frontRight: {propId: 'greenhouse_potting_cart', label: 'Troli Bunga Pastel'},
    },
  },
  playroom_toys: {
    palette: {primary: 0xf6b092, secondary: 0x8ccce0, accent: 0xfce084, wood: 0xe6b47e, fabric: 0xb8e6d2, ink: 0x8c5e42},
    seatLabel: 'Duduk di Bangku Mainan',
    doorOpenLabel: 'Buka Peti Mainan',
    doorCloseLabel: 'Tutup Peti Mainan',
    squishLabel: 'Tekanan Bantal Mainan (Squish)',
    reverse: {
      backLeft: {propId: 'toy_blocks_wagon', label: 'Gerobak Balok Kayu'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Ruang Main'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Mainan Pastel'},
      frontLeft: {propId: 'woven_toy_basket', label: 'Keranjang Boneka Main'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Cerita & Lego'},
    },
    side: {
      farLeft: {propId: 'school_art_easel', label: 'Easel Gambar Anak'},
      interactive: {propId: 'playground_toy_chest', label: 'Kotak Koleksi Boneka'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Tenda Teepee'},
      frontRight: {propId: 'toy_blocks_wagon', label: 'Susunan Balok ABC'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Dekor Ceria'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Sudut Pelangi'},
      companion: {propId: 'low_bookshelf_crate', label: 'Rak Buku & Mobilan'},
      farLeft: {propId: 'toy_blocks_wagon', label: 'Balok Warna-Warni'},
      interactive: {propId: 'playground_toy_chest', label: 'Peti Mainan Engsel'},
      frontRight: {propId: 'woven_toy_basket', label: 'Keranjang Bola Pastel'},
    },
  },
  pet_shop: {
    palette: {primary: 0x88d4be, secondary: 0xf6b898, accent: 0xfce08c, wood: 0xe2b27c, fabric: 0xffebd6, ink: 0x5c7c6e},
    seatLabel: 'Duduk di Bangku Hewan',
    doorOpenLabel: 'Buka Peti Camilan',
    doorCloseLabel: 'Tutup Peti Camilan',
    squishLabel: 'Tekanan Bantal Hewan (Squish)',
    reverse: {
      backLeft: {propId: 'vet_pet_carrier', label: 'Keranjang Kucing Empuk'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Butik Hewan'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Camilan Hewan'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Tanaman Ramah Hewan'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Mangkuk & Mainan'},
    },
    side: {
      farLeft: {propId: 'vet_pet_carrier', label: 'Kasur Anak Kucing'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Kalung & Bola'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Main Kucing'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Mint Butik'},
      frontLeft: {propId: 'low_bookshelf_crate', label: 'Rak Vitamin Hewan'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Adopsi'},
      companion: {propId: 'vet_pet_carrier', label: 'Keranjang Tidur Hewan'},
      farLeft: {propId: 'potted_monstera', label: 'Pot Segar Toko'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Makanan Kucing'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Sisir & Boneka'},
    },
  },
  amusement_park: {
    palette: {primary: 0xf69a86, secondary: 0x8ccce4, accent: 0xfce084, wood: 0xe6b47e, fabric: 0xffe4ec, ink: 0x8c5c48},
    seatLabel: 'Duduk di Bangku Karnaval',
    doorOpenLabel: 'Buka Peti Hadiah',
    doorCloseLabel: 'Tutup Peti Hadiah',
    squishLabel: 'Tekanan Bangku Karnaval (Squish)',
    reverse: {
      backLeft: {propId: 'cinema_reel_stanchion', label: 'Tiang Pita Karnaval'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Plaza Bianglala'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Peti Hadiah Karnaval'},
      frontLeft: {propId: 'bakery_cake_trolley', label: 'Troli Gulali & Camilan'},
      frontRight: {propId: 'ice_cream_bistro', label: 'Meja Es Krim Karnaval'},
    },
    side: {
      farLeft: {propId: 'ice_cream_bistro', label: 'Stand Es Krim Ceria'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Kotak Tiket & Hadiah'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Santai Taman'},
      frontRight: {propId: 'bakery_cake_trolley', label: 'Troli Camilan Pastel'},
      frontLeft: {propId: 'night_market_lantern', label: 'Lentera Hias Karnaval'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Wahana'},
      companion: {propId: 'ice_cream_bistro', label: 'Meja Permen Kapas'},
      farLeft: {propId: 'bakery_cake_trolley', label: 'Gerobak Camilan'},
      interactive: {propId: 'hinged_picnic_cooler', label: 'Peti Boneka Hadiah'},
      frontRight: {propId: 'cinema_reel_stanchion', label: 'Tiang Antrean Wahana'},
    },
  },
  space_planetarium: {
    palette: {primary: 0x88b4f0, secondary: 0xf6d884, accent: 0xf29e8c, wood: 0x7a88b8, fabric: 0xc2d4f8, ink: 0x2e365c},
    seatLabel: 'Duduk di Bangku Galaksi',
    doorOpenLabel: 'Buka Peti Teleskop',
    doorCloseLabel: 'Tutup Peti Teleskop',
    squishLabel: 'Tekanan Bantal Bintang (Squish)',
    reverse: {
      backLeft: {propId: 'attic_star_globe', label: 'Bola Bintang Planetarium'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Kubah Bintang'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Lensa & Peta Langit'},
      frontLeft: {propId: 'side_coffee_table', label: 'Meja Bola Dunia & Roket'},
      frontRight: {propId: 'studio_light_tripod', label: 'Tripod Proyektor Langit'},
    },
    side: {
      farLeft: {propId: 'attic_star_globe', label: 'Globe Rasi Bulan'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Koper Astronot Mini'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Kubah Galaksi'},
      frontRight: {propId: 'low_bookshelf_crate', label: 'Rak Atlas Galaksi'},
      frontLeft: {propId: 'studio_light_tripod', label: 'Lampu Peneliti Langit'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Rasi Bintang'},
      companion: {propId: 'side_coffee_table', label: 'Meja Peta Galaksi'},
      farLeft: {propId: 'attic_star_globe', label: 'Globe Bintang Kubah'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Proyektor Bintang'},
      frontRight: {propId: 'studio_light_tripod', label: 'Tripod Teleskop'},
    },
  },
  art_atelier: {
    palette: {primary: 0xf2a288, secondary: 0x8ecce0, accent: 0xfce086, wood: 0xe2ae78, fabric: 0xfbe8cf, ink: 0x8c5e44},
    seatLabel: 'Duduk di Bangku Pelukis',
    doorOpenLabel: 'Buka Kotak Cat',
    doorCloseLabel: 'Tutup Kotak Cat',
    squishLabel: 'Tekanan Bantal Studio (Squish)',
    reverse: {
      backLeft: {propId: 'school_art_easel', label: 'Easel Lukis Kanvas'},
      seat: {propId: 'studio_director_chair', label: 'Kursi Pelukis Kayu'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Cat & Kuas'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Tanaman Studio'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Palet & Keramik'},
    },
    side: {
      farLeft: {propId: 'school_art_easel', label: 'Easel Jendela Cerah'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Kertas & Pastel'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Sketsa Jendela'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Daun Hijau'},
      frontLeft: {propId: 'low_bookshelf_crate', label: 'Rak Buku & Kanvas'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Pojok Seni'},
      companion: {propId: 'side_coffee_table', label: 'Meja Cat Air'},
      farLeft: {propId: 'school_art_easel', label: 'Kanvas Utama'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Peralatan Lukis'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Studio Hangat'},
    },
  },
  candy_bakery: {
    palette: {primary: 0xf8a4be, secondary: 0x9ce2cf, accent: 0xfce28e, wood: 0xeab688, fabric: 0xffd8e6, ink: 0x9c5c6e},
    seatLabel: 'Duduk di Booth Permen',
    doorOpenLabel: 'Buka Etalase Donat',
    doorCloseLabel: 'Tutup Etalase Donat',
    squishLabel: 'Tekanan Booth Permen (Squish)',
    reverse: {
      backLeft: {propId: 'bakery_cake_trolley', label: 'Troli Kue & Donat'},
      seat: {propId: 'ottoman_window_bench', label: 'Booth Permen Stroberi'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Etalase Donat Kayu'},
      frontLeft: {propId: 'ice_cream_bistro', label: 'Meja Lolipop & Es Krim'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Toples Permen'},
    },
    side: {
      farLeft: {propId: 'bakery_cake_trolley', label: 'Rak Cupcake Pastel'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Kotak Donat Hangat'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Makaron Empuk'},
      frontRight: {propId: 'ice_cream_bistro', label: 'Stand Manis Pastel'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Bunga Kedai'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Sofa Pojok Lolipop'},
      companion: {propId: 'ice_cream_bistro', label: 'Meja Teh & Makaron'},
      farLeft: {propId: 'bakery_cake_trolley', label: 'Troli Kue Manis'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Etalase Kue Pastel'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Kotak Hadiah'},
    },
  },
  rainbow_dino_interior: {
    palette: {primary: 0x7fd8b4, secondary: 0xf8b0c0, accent: 0xfce088, wood: 0xe6b482, fabric: 0xffe4b8, ink: 0x8a5d42},
    seatLabel: 'Duduk di Bantal Dino',
    doorOpenLabel: 'Buka Peti Mainan Dino',
    doorCloseLabel: 'Tutup Peti Mainan Dino',
    squishLabel: 'Tekanan Bantal Dino (Squish)',
    reverse: {
      backLeft: {propId: 'low_bookshelf_crate', label: 'Rak Boneka Dino'},
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Pelangi Empuk'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Mainan Dino'},
      frontLeft: {propId: 'potted_monstera', label: 'Tanaman Tropis Dino'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Tiket & Stiker'},
    },
    side: {
      farLeft: {propId: 'bakery_cake_trolley', label: 'Gerobak Popcorn Pelangi'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Bola Warna'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Jendela Dino'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Camilan Taman'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Pakis Prasejarah'},
    },
    corner: {
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Pojok Telur Dino'},
      companion: {propId: 'side_coffee_table', label: 'Meja Foto Dino'},
      farLeft: {propId: 'low_bookshelf_crate', label: 'Rak Telur & Mainan'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Kotak Kostum Dino'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Palem Pastel'},
    },
  },
  mountain_fortress_interior: {
    palette: {primary: 0xb84a42, secondary: 0xe2b862, accent: 0x6fa0e8, wood: 0x8c5e3c, fabric: 0xc8584e, ink: 0x5c3e2b},
    seatLabel: 'Duduk di Singgasana',
    doorOpenLabel: 'Buka Peti Harta Kastil',
    doorCloseLabel: 'Tutup Peti Harta Kastil',
    squishLabel: 'Tekanan Bantal Singgasana (Squish)',
    reverse: {
      backLeft: {propId: 'low_bookshelf_crate', label: 'Rak Gulungan Kerajaan'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Perapian Kastil'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Harta Kastil'},
      frontLeft: {propId: 'side_coffee_table', label: 'Meja Peta Benteng'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Pakis Batu'},
    },
    side: {
      farLeft: {propId: 'low_bookshelf_crate', label: 'Lemari Pustaka Raja'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Perlengkapan Kesatria'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Jendela Gotik'},
      frontRight: {propId: 'side_coffee_table', label: 'Meja Teleskop Bukit'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Hias Menara'},
    },
    corner: {
      seat: {propId: 'ottoman_window_bench', label: 'Kursi Meja Strategi'},
      companion: {propId: 'side_coffee_table', label: 'Meja Peta & Kompas'},
      farLeft: {propId: 'low_bookshelf_crate', label: 'Rak Peta Kuno'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Mahkota & Gulungan'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Daun Kastil'},
    },
  },
  sunset_harbor_interior: {
    palette: {primary: 0xe87a3e, secondary: 0x5aa8a6, accent: 0xf7c96e, wood: 0xb67b4b, fabric: 0xf8c88c, ink: 0x73492e},
    seatLabel: 'Duduk di Bangku Dermaga',
    doorOpenLabel: 'Buka Peti Pelabuhan',
    doorCloseLabel: 'Tutup Peti Pelabuhan',
    squishLabel: 'Tekanan Bantal Dermaga (Squish)',
    reverse: {
      backLeft: {propId: 'bakery_cake_trolley', label: 'Gerobak Roti Pelabuhan'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Kafe Dermaga'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Hasil Laut & Buah'},
      frontLeft: {propId: 'ice_cream_bistro', label: 'Meja Kafe Senja'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Palem Pesisir'},
    },
    side: {
      farLeft: {propId: 'pantry_hinged_crate', label: 'Peti Kayu Pelaut'},
      interactive: {propId: 'hinged_storage_trunk', label: 'Peti Suvenir Kerang'},
      seat: {propId: 'ottoman_window_bench', label: 'Bangku Tepi Perahu'},
      frontRight: {propId: 'ice_cream_bistro', label: 'Meja Minuman Tropis'},
      frontLeft: {propId: 'potted_monstera', label: 'Pot Daun Tropis'},
    },
    corner: {
      seat: {propId: 'pouf_floor_cushion', label: 'Bantal Santai Dermaga'},
      companion: {propId: 'ice_cream_bistro', label: 'Meja Kerang & Lentera'},
      farLeft: {propId: 'bakery_cake_trolley', label: 'Stand Camilan Pesisir'},
      interactive: {propId: 'pantry_hinged_crate', label: 'Peti Koleksi Kerang'},
      frontRight: {propId: 'potted_monstera', label: 'Pot Kelapa Mini'},
    },
  },
};

function computeSeatOffsetForProp(propId: PovAccessoryPropId): {y: number; zOffset: number} {
  switch (propId) {
    case 'pouf_floor_cushion':
      return {y: 0.4, zOffset: 0.22};
    case 'studio_director_chair':
      return {y: 0.51, zOffset: 0.2};
    case 'bath_towel_stool':
      return {y: 0.48, zOffset: 0.2};
    default:
      return {y: 0.54, zOffset: 0.24};
  }
}

export function getPovAccessoryPlan(roomId: RoomPlateId, povId: NonFrontPovId): PovAccessoryPlan {
  const cfg = ROOM_POV_ACCESSORY_CONFIGS[roomId];
  let items: PovAccessoryPlacement[];
  let seatSlot: PovAccessoryPlacement;

  if (povId === 'reverse') {
    const r = cfg.reverse;
    seatSlot = {
      propId: r.seat.propId,
      label: r.seat.label,
      x: -0.84,
      z: -0.84,
      rotY: 0.14,
      scale: (r.seat.scale ?? 1) * 0.90,
      isSeat: true,
    };
    items = [
      {
        propId: r.backLeft.propId,
        label: r.backLeft.label,
        x: -1.80,
        z: -0.66,
        rotY: 0.24,
        scale: (r.backLeft.scale ?? 1) * 0.88,
      },
      seatSlot,
      {
        propId: r.interactive.propId,
        label: r.interactive.label,
        x: 1.66,
        z: -0.68,
        rotY: -0.24,
        scale: (r.interactive.scale ?? 1) * 0.88,
        isInteractive: true,
      },
      {
        propId: r.frontLeft.propId,
        label: r.frontLeft.label,
        x: -1.96,
        z: 0.34,
        rotY: 0.28,
        scale: (r.frontLeft.scale ?? 0.94) * 0.88,
      },
      {
        propId: r.frontRight.propId,
        label: r.frontRight.label,
        x: 1.92,
        z: 0.36,
        rotY: -0.28,
        scale: (r.frontRight.scale ?? 0.94) * 0.88,
      },
    ];
  } else if (povId === 'side') {
    const s = cfg.side;
    seatSlot = {
      propId: s.seat.propId,
      label: s.seat.label,
      x: 1.32,
      z: -0.68,
      rotY: -0.32,
      scale: (s.seat.scale ?? 1) * 0.88,
      isSeat: true,
    };
    items = [
      {
        propId: s.farLeft.propId,
        label: s.farLeft.label,
        x: -1.96,
        z: -0.58,
        rotY: 0.32,
        scale: (s.farLeft.scale ?? 1) * 0.86,
      },
      {
        propId: s.interactive.propId,
        label: s.interactive.label,
        x: -1.24,
        z: -0.84,
        rotY: 0.28,
        scale: (s.interactive.scale ?? 1) * 0.86,
        isInteractive: true,
      },
      seatSlot,
      {
        propId: s.frontRight.propId,
        label: s.frontRight.label,
        x: 1.94,
        z: 0.36,
        rotY: -0.34,
        scale: (s.frontRight.scale ?? 0.95) * 0.86,
      },
      {
        propId: s.frontLeft.propId,
        label: s.frontLeft.label,
        x: -1.78,
        z: 0.42,
        rotY: 0.32,
        scale: (s.frontLeft.scale ?? 0.92) * 0.86,
      },
    ];
  } else {
    const c = cfg.corner;
    seatSlot = {
      propId: c.seat.propId,
      label: c.seat.label,
      x: -1.16,
      z: -0.78,
      rotY: 0.34,
      scale: (c.seat.scale ?? 1) * 0.88,
      isSeat: true,
    };
    items = [
      seatSlot,
      {
        propId: c.companion.propId,
        label: c.companion.label,
        x: 0.56,
        z: -0.94,
        rotY: -0.34,
        scale: (c.companion.scale ?? 0.92) * 0.84,
      },
      {
        propId: c.farLeft.propId,
        label: c.farLeft.label,
        x: -1.98,
        z: 0.16,
        rotY: 0.36,
        scale: (c.farLeft.scale ?? 0.96) * 0.86,
      },
      {
        propId: c.interactive.propId,
        label: c.interactive.label,
        x: 1.62,
        z: -0.68,
        rotY: -0.34,
        scale: (c.interactive.scale ?? 1) * 0.86,
        isInteractive: true,
      },
      {
        propId: c.frontRight.propId,
        label: c.frontRight.label,
        x: 1.92,
        z: 0.38,
        rotY: -0.36,
        scale: (c.frontRight.scale ?? 0.94) * 0.86,
      },
    ];
  }

  const {y: seatY, zOffset} = computeSeatOffsetForProp(seatSlot.propId);
  return {
    roomId,
    povId,
    seatLabel: cfg.seatLabel,
    doorOpenLabel: cfg.doorOpenLabel,
    doorCloseLabel: cfg.doorCloseLabel,
    squishLabel: cfg.squishLabel,
    seatPosition: {x: seatSlot.x, y: seatY, z: seatSlot.z + zOffset},
    seatBounds: {
      minX: seatSlot.x - 0.65,
      maxX: seatSlot.x + 0.65,
      minZ: seatSlot.z - 0.48,
      maxZ: seatSlot.z + 0.64,
    },
    palette: cfg.palette,
    items,
  };
}

export interface ActivePovPropMeta {
  hasProps: boolean;
  hasDoors: boolean;
  seatLabel: string;
  doorOpenLabel: string;
  doorCloseLabel: string;
  squishLabel: string;
  seatPosition: {x: number; y: number; z: number};
  seatBounds: {minX: number; maxX: number; minZ: number; maxZ: number};
  accessoryLabels: readonly string[];
}

export function getActivePovPropMeta(plate: RoomPlateDef, povId: RoomPovId): ActivePovPropMeta {
  if (povId === 'front') {
    return {
      hasProps: plate.hasHybridSet,
      hasDoors: plate.hasDoors,
      seatLabel: plate.seatLabel ?? 'Duduk di Sofa',
      doorOpenLabel: plate.doorOpenLabel ?? 'Buka Pintu',
      doorCloseLabel: plate.doorCloseLabel ?? 'Tutup Pintu',
      squishLabel: plate.squishLabel ?? 'Tekanan Bantal (Squish)',
      seatPosition: plate.sofaSeatPosition,
      seatBounds: plate.sofaBounds,
      accessoryLabels: [],
    };
  }

  const plan = getPovAccessoryPlan(plate.id, povId);
  return {
    hasProps: true,
    hasDoors: true,
    seatLabel: plan.seatLabel,
    doorOpenLabel: plan.doorOpenLabel,
    doorCloseLabel: plan.doorCloseLabel,
    squishLabel: plan.squishLabel,
    seatPosition: plan.seatPosition,
    seatBounds: plan.seatBounds,
    accessoryLabels: plan.items.map((item) => item.label),
  };
}
