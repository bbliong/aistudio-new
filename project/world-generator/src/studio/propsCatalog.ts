export type PropCategoryId =
  | 'all'
  | 'toys'
  | 'food'
  | 'furniture'
  | 'school_music'
  | 'nature'
  | 'gadgets'
  | 'party_adventure';

export interface PropCategoryDef {
  id: PropCategoryId;
  label: string;
  accentHex: string;
}

export const PROP_CATEGORIES: readonly PropCategoryDef[] = [
  {id: 'all', label: 'Semua', accentHex: '#E87A3E'},
  {id: 'toys', label: 'Mainan & Boneka', accentHex: '#F08A5D'},
  {id: 'food', label: 'Makanan & Kue', accentHex: '#E69F52'},
  {id: 'furniture', label: 'Perabot & Rumah', accentHex: '#C98A5B'},
  {id: 'school_music', label: 'Sekolah & Musik', accentHex: '#63A892'},
  {id: 'nature', label: 'Alam & Taman', accentHex: '#7CB368'},
  {id: 'gadgets', label: 'Gadget & Retro', accentHex: '#6C9FD4'},
  {id: 'party_adventure', label: 'Pesta & Fantasi', accentHex: '#D87AA4'},
] as const;

export type StagePropId =
  // 1. Mainan & Boneka (30)
  | 'ball'
  | 'star'
  | 'teddy_bear'
  | 'bunny_plush'
  | 'cat_plush'
  | 'rubber_duck'
  | 'toy_robot'
  | 'wooden_train'
  | 'toy_racecar'
  | 'toy_firetruck'
  | 'toy_airplane'
  | 'toy_rocket'
  | 'toy_sailboat'
  | 'abc_blocks'
  | 'rainbow_stacker'
  | 'rocking_horse'
  | 'spinning_top'
  | 'yoyo_toy'
  | 'pinwheel'
  | 'kite_toy'
  | 'toy_dino'
  | 'dollhouse_mini'
  | 'soccer_ball'
  | 'basketball'
  | 'volleyball'
  | 'kids_scooter'
  | 'skateboard'
  | 'tricycle'
  | 'toy_drum'
  | 'xylophone'
  // 2. Makanan & Camilan (20)
  | 'birthday_cake'
  | 'cupcake'
  | 'donut_stack'
  | 'ice_cream_cone'
  | 'ice_cream_sundae'
  | 'croissant_plate'
  | 'pizza_box'
  | 'burger_plate'
  | 'ramen_bowl'
  | 'bento_box'
  | 'milk_glass'
  | 'tea_set'
  | 'apple_basket'
  | 'watermelon_slice'
  | 'banana_bunch'
  | 'giant_lollipop'
  | 'cookie_jar'
  | 'picnic_basket'
  | 'orange_juice'
  | 'popcorn_bucket'
  // 3. Perabot & Rumah (18)
  | 'chair'
  | 'table'
  | 'mattress'
  | 'beanbag'
  | 'mini_sofa'
  | 'mini_bookshelf'
  | 'table_lamp'
  | 'floor_lamp'
  | 'alarm_clock'
  | 'wall_clock_stand'
  | 'round_rug'
  | 'cloud_pillow'
  | 'heart_pillow'
  | 'toy_chest'
  | 'play_teepee'
  | 'art_easel'
  | 'standing_mirror'
  | 'desk_fan'
  // 4. Sekolah, Seni & Musik (16)
  | 'book_stack'
  | 'open_book'
  | 'backpack'
  | 'world_globe'
  | 'magnifying_glass'
  | 'mini_telescope'
  | 'pencil_cup'
  | 'paint_palette'
  | 'mini_chalkboard'
  | 'acoustic_guitar'
  | 'ukulele'
  | 'mini_keyboard'
  | 'mic_stand'
  | 'retro_speaker'
  | 'gold_trophy'
  | 'clapperboard'
  // 5. Alam & Taman (14)
  | 'potted_monstera_prop'
  | 'potted_cactus'
  | 'sunflower_pot'
  | 'tulip_pot'
  | 'mini_bonsai'
  | 'watering_can'
  | 'garden_mushroom'
  | 'tree_stump'
  | 'garden_rocks'
  | 'mini_campfire'
  | 'camp_lantern'
  | 'beach_umbrella'
  | 'sand_bucket'
  | 'sandcastle'
  // 6. Gadget & Retro (10)
  | 'retro_tv'
  | 'pastel_laptop'
  | 'retro_camera'
  | 'game_console'
  | 'boombox'
  | 'walkie_talkie'
  | 'star_projector'
  | 'claw_machine'
  | 'gumball_machine'
  | 'hourglass'
  // 7. Pesta, Kostum & Fantasi (14)
  | 'gift_box'
  | 'party_balloons'
  | 'party_hat'
  | 'magic_wand'
  | 'royal_crown'
  | 'treasure_chest'
  | 'wooden_sword'
  | 'knight_shield'
  | 'duck_floatie'
  | 'donut_floatie'
  | 'vintage_suitcase'
  | 'rain_umbrella'
  | 'pet_bed'
  | 'pet_bowl';

export interface StagePropColors {
  primary: number;
  secondary: number;
  accent: number;
  trim?: number;
  ink?: number;
}

export interface StagePropDef {
  id: StagePropId;
  label: string;
  category: Exclude<PropCategoryId, 'all'>;
  colors: StagePropColors;
  defaultPosition: [number, number, number];
  scale?: number;
  rotY?: number;
  tags: readonly string[];
}

export interface PropQuickPack {
  id: string;
  label: string;
  description: string;
  propIds: readonly StagePropId[];
}

export const PROP_QUICK_PACKS: readonly PropQuickPack[] = [
  {
    id: 'pack_toys',
    label: 'Pesta Mainan',
    description: '8 mainan favorit anak',
    propIds: [
      'teddy_bear',
      'wooden_train',
      'abc_blocks',
      'rainbow_stacker',
      'toy_robot',
      'toy_rocket',
      'rubber_duck',
      'toy_drum',
    ],
  },
  {
    id: 'pack_party',
    label: 'Ulang Tahun',
    description: 'Kue, balon, kado & topi',
    propIds: [
      'birthday_cake',
      'party_balloons',
      'gift_box',
      'party_hat',
      'cupcake',
      'donut_stack',
      'giant_lollipop',
    ],
  },
  {
    id: 'pack_picnic',
    label: 'Piknik & Camilan',
    description: 'Keranjang piknik, buah & teh',
    propIds: [
      'picnic_basket',
      'tea_set',
      'watermelon_slice',
      'apple_basket',
      'croissant_plate',
      'orange_juice',
      'round_rug',
    ],
  },
  {
    id: 'pack_band',
    label: 'Konser Musik',
    description: 'Gitar, keyboard, mic & drum',
    propIds: [
      'acoustic_guitar',
      'mini_keyboard',
      'mic_stand',
      'toy_drum',
      'retro_speaker',
      'xylophone',
    ],
  },
  {
    id: 'pack_art',
    label: 'Studio Lukis',
    description: 'Easel, palet, pensil & buku',
    propIds: [
      'art_easel',
      'paint_palette',
      'pencil_cup',
      'book_stack',
      'mini_chalkboard',
      'world_globe',
    ],
  },
  {
    id: 'pack_adventure',
    label: 'Kemah & Fantasi',
    description: 'Teepee, api unggun & harta karun',
    propIds: [
      'play_teepee',
      'mini_campfire',
      'camp_lantern',
      'treasure_chest',
      'tree_stump',
      'mini_telescope',
    ],
  },
];

// Deterministic non-overlapping floor slots distributed cleanly around center actor (x=0, z=0)
const FLOOR_ARC_SLOTS: ReadonlyArray<[number, number, number]> = [
  [-1.35, 0, 0.55],
  [1.35, 0, 0.52],
  [-0.95, 0, 1.08],
  [0.95, 0, 1.05],
  [-1.85, 0, 0.12],
  [1.85, 0, 0.10],
  [-1.45, 0, -0.45],
  [1.45, 0, -0.48],
  [-0.55, 0, 1.32],
  [0.55, 0, 1.30],
  [-2.15, 0, 0.85],
  [2.15, 0, 0.82],
  [-0.78, 0, -0.82],
  [0.78, 0, -0.85],
  [-1.95, 0, -0.88],
  [1.95, 0, -0.90],
  [0.0, 0, 1.48],
  [-2.35, 0, -0.25],
  [2.35, 0, -0.28],
  [-1.12, 0, 0.08],
  [1.12, 0, 0.06],
  [-1.62, 0, 1.25],
  [1.62, 0, 1.22],
  [-0.32, 0, -1.05],
];

function slotFor(idx: number): [number, number, number] {
  const base = FLOOR_ARC_SLOTS[idx % FLOOR_ARC_SLOTS.length];
  const ring = Math.floor(idx / FLOOR_ARC_SLOTS.length);
  const jitterX = ((ring * 37) % 5 - 2) * 0.11;
  const jitterZ = ((ring * 23) % 5 - 2) * 0.09;
  return [
    Math.round((base[0] + jitterX) * 100) / 100,
    0,
    Math.round((base[2] + jitterZ) * 100) / 100,
  ];
}

export const STAGE_PROPS: readonly StagePropDef[] = [
  // =========================================================================
  // 1. MAINAN & BONEKA (30 items)
  // =========================================================================
  {id: 'ball', label: 'Bola Pantai', category: 'toys', colors: {primary: 0xf49d4b, secondary: 0xfdf5e6, accent: 0x6ab4d8}, defaultPosition: [-1.15, 0, 0.65], tags: ['bola', 'ball', 'pantai', 'mainan']},
  {id: 'star', label: 'Bintang Bantal', category: 'toys', colors: {primary: 0xf8cf58, secondary: 0x76a8cf, accent: 0xfff5c0}, defaultPosition: [0.95, 0, 0.85], tags: ['bintang', 'star', 'bantal', 'mainan']},
  {id: 'teddy_bear', label: 'Beruang Teddy', category: 'toys', colors: {primary: 0xd99b66, secondary: 0xf6d9b3, accent: 0xe67c6b}, defaultPosition: slotFor(0), tags: ['beruang', 'boneka', 'teddy', 'plush', 'mainan']},
  {id: 'bunny_plush', label: 'Boneka Kelinci', category: 'toys', colors: {primary: 0xf7ece2, secondary: 0xf6b3bc, accent: 0x9cd1b8}, defaultPosition: slotFor(1), tags: ['kelinci', 'boneka', 'bunny', 'plush', 'mainan']},
  {id: 'cat_plush', label: 'Boneka Kucing', category: 'toys', colors: {primary: 0xf2b97e, secondary: 0xfff4e2, accent: 0x7ab9d6}, defaultPosition: slotFor(2), tags: ['kucing', 'boneka', 'cat', 'plush', 'mainan']},
  {id: 'rubber_duck', label: 'Bebek Karet', category: 'toys', colors: {primary: 0xfbd85d, secondary: 0xf28c4b, accent: 0xfff5c6}, defaultPosition: slotFor(3), tags: ['bebek', 'duck', 'karet', 'mandi', 'mainan']},
  {id: 'toy_robot', label: 'Robot Mainan', category: 'toys', colors: {primary: 0x7bb4d4, secondary: 0xf28b6e, accent: 0xf8d96b}, defaultPosition: slotFor(4), tags: ['robot', 'mainan', 'sci-fi']},
  {id: 'wooden_train', label: 'Kereta Kayu', category: 'toys', colors: {primary: 0xe87b64, secondary: 0x6eaed1, accent: 0xf6ce64, trim: 0xdca064}, defaultPosition: slotFor(5), tags: ['kereta', 'train', 'kayu', 'mainan']},
  {id: 'toy_racecar', label: 'Mobil Balap', category: 'toys', colors: {primary: 0xea6d5e, secondary: 0xfdf2d8, accent: 0xf7cf5c}, defaultPosition: slotFor(6), tags: ['mobil', 'car', 'balap', 'mainan']},
  {id: 'toy_firetruck', label: 'Truk Pemadam Mini', category: 'toys', colors: {primary: 0xe45e52, secondary: 0xf7e8c8, accent: 0x7fc4e2}, defaultPosition: slotFor(7), tags: ['truk', 'pemadam', 'mobil', 'firetruck', 'mainan']},
  {id: 'toy_airplane', label: 'Pesawat Kayu', category: 'toys', colors: {primary: 0x7ab9db, secondary: 0xf4cf6b, accent: 0xe87a62}, defaultPosition: slotFor(8), tags: ['pesawat', 'airplane', 'terbang', 'mainan']},
  {id: 'toy_rocket', label: 'Roket Luar Angkasa', category: 'toys', colors: {primary: 0xf7efe4, secondary: 0xe86e5c, accent: 0x76b8de}, defaultPosition: slotFor(9), tags: ['roket', 'rocket', 'angkasa', 'mainan']},
  {id: 'toy_sailboat', label: 'Kapal Layar Mini', category: 'toys', colors: {primary: 0x6ca9ce, secondary: 0xfcf4e3, accent: 0xf08c68}, defaultPosition: slotFor(10), tags: ['kapal', 'perahu', 'boat', 'layar', 'mainan']},
  {id: 'abc_blocks', label: 'Menara Balok ABC', category: 'toys', colors: {primary: 0xee856e, secondary: 0x8ccba2, accent: 0xf7d46c, trim: 0x7eb8dc}, defaultPosition: slotFor(11), tags: ['balok', 'blocks', 'lego', 'abc', 'mainan']},
  {id: 'rainbow_stacker', label: 'Cincin Susun Pelangi', category: 'toys', colors: {primary: 0xee7b68, secondary: 0xf8ce62, accent: 0x7fc69d, trim: 0x78b4db}, defaultPosition: slotFor(12), tags: ['pelangi', 'cincin', 'stacker', 'susun', 'mainan']},
  {id: 'rocking_horse', label: 'Kuda Goyang Kayu', category: 'toys', colors: {primary: 0xe4a86e, secondary: 0xe67e68, accent: 0xf7e8cb}, defaultPosition: slotFor(13), tags: ['kuda', 'goyang', 'horse', 'kayu', 'mainan']},
  {id: 'spinning_top', label: 'Gasing Warna', category: 'toys', colors: {primary: 0x82bedc, secondary: 0xf5916e, accent: 0xf8d868}, defaultPosition: slotFor(14), tags: ['gasing', 'top', 'putar', 'mainan']},
  {id: 'yoyo_toy', label: 'Yo-Yo Pastel', category: 'toys', colors: {primary: 0xf28fa4, secondary: 0xf9de7e, accent: 0xfcf6ea}, defaultPosition: slotFor(15), tags: ['yoyo', 'yo-yo', 'mainan']},
  {id: 'pinwheel', label: 'Kincir Angin Warna', category: 'toys', colors: {primary: 0xf0856e, secondary: 0x88c9a8, accent: 0xf8d468, trim: 0x7eb7dc}, defaultPosition: slotFor(16), tags: ['kincir', 'pinwheel', 'angin', 'mainan']},
  {id: 'kite_toy', label: 'Layang-Layang', category: 'toys', colors: {primary: 0xf5a162, secondary: 0x7fc4df, accent: 0xf8d96e}, defaultPosition: slotFor(17), tags: ['layangan', 'kite', 'angin', 'mainan']},
  {id: 'toy_dino', label: 'Dinosaurus Mainan', category: 'toys', colors: {primary: 0x86c68a, secondary: 0xf7d87c, accent: 0xf0966e}, defaultPosition: slotFor(18), tags: ['dino', 'dinosaurus', 'mainan']},
  {id: 'dollhouse_mini', label: 'Rumah Boneka Mini', category: 'toys', colors: {primary: 0xf7d8c4, secondary: 0xee8d82, accent: 0x8cc9b6}, defaultPosition: slotFor(19), tags: ['rumah', 'boneka', 'dollhouse', 'mainan']},
  {id: 'soccer_ball', label: 'Bola Sepak', category: 'toys', colors: {primary: 0xfaf6ee, secondary: 0x5c534c, accent: 0x89c492}, defaultPosition: slotFor(20), tags: ['bola', 'sepak', 'soccer', 'olahraga', 'mainan']},
  {id: 'basketball', label: 'Bola Basket', category: 'toys', colors: {primary: 0xea8646, secondary: 0x6b4530, accent: 0xf6c48c}, defaultPosition: slotFor(21), tags: ['bola', 'basket', 'olahraga', 'mainan']},
  {id: 'volleyball', label: 'Bola Voli Pastel', category: 'toys', colors: {primary: 0xfaf2d6, secondary: 0x78b7d8, accent: 0xf4b668}, defaultPosition: slotFor(22), tags: ['bola', 'voli', 'pantai', 'mainan']},
  {id: 'kids_scooter', label: 'Skuter Anak', category: 'toys', colors: {primary: 0x7ec2b4, secondary: 0xf4936e, accent: 0xf8d96e}, defaultPosition: slotFor(23), tags: ['skuter', 'scooter', 'sepeda', 'mainan']},
  {id: 'skateboard', label: 'Skateboard Pastel', category: 'toys', colors: {primary: 0xf2a766, secondary: 0x76b8d8, accent: 0xee7976}, defaultPosition: slotFor(24), tags: ['skateboard', 'papan', 'roda', 'mainan']},
  {id: 'tricycle', label: 'Sepeda Roda Tiga', category: 'toys', colors: {primary: 0xea7964, secondary: 0xf8d468, accent: 0x7ab9d4}, defaultPosition: slotFor(25), tags: ['sepeda', 'tricycle', 'roda', 'mainan']},
  {id: 'toy_drum', label: 'Drum Mainan', category: 'toys', colors: {primary: 0xea7562, secondary: 0xfbf3e0, accent: 0xf7cf5c}, defaultPosition: slotFor(26), tags: ['drum', 'musik', 'mainan']},
  {id: 'xylophone', label: 'Xylophone Pelangi', category: 'toys', colors: {primary: 0xe2a86e, secondary: 0xee7b68, accent: 0x7fc4a4, trim: 0xf8d466}, defaultPosition: slotFor(27), tags: ['xylophone', 'kolintang', 'musik', 'pelangi', 'mainan']},

  // =========================================================================
  // 2. MAKANAN & CAMILAN (20 items)
  // =========================================================================
  {id: 'birthday_cake', label: 'Kue Ulang Tahun', category: 'food', colors: {primary: 0xfcf2e0, secondary: 0xf498a6, accent: 0xf8d462}, defaultPosition: slotFor(28), tags: ['kue', 'cake', 'ulang tahun', 'pesta', 'makanan']},
  {id: 'cupcake', label: 'Cupcake Stroberi', category: 'food', colors: {primary: 0xf49eb0, secondary: 0x8cc9b6, accent: 0xe65e62}, defaultPosition: slotFor(29), tags: ['cupcake', 'kue', 'stroberi', 'makanan']},
  {id: 'donut_stack', label: 'Tumpukan Donat', category: 'food', colors: {primary: 0xe8ab6c, secondary: 0xf49eb4, accent: 0x9cd8c8, trim: 0xf8d96e}, defaultPosition: slotFor(30), tags: ['donat', 'donut', 'kue', 'makanan']},
  {id: 'ice_cream_cone', label: 'Es Krim Cone', category: 'food', colors: {primary: 0xe8b272, secondary: 0xf6a6b8, accent: 0xa2dcbe}, defaultPosition: slotFor(31), tags: ['es krim', 'ice cream', 'cone', 'makanan']},
  {id: 'ice_cream_sundae', label: 'Es Krim Sundae', category: 'food', colors: {primary: 0xd8eef6, secondary: 0xf5a2b2, accent: 0xf8d974}, defaultPosition: slotFor(32), tags: ['es krim', 'sundae', 'gelas', 'makanan']},
  {id: 'croissant_plate', label: 'Piring Croissant', category: 'food', colors: {primary: 0xeaa65a, secondary: 0xfcf6ea, accent: 0xf8dc84}, defaultPosition: slotFor(33), tags: ['roti', 'croissant', 'sarapan', 'makanan']},
  {id: 'pizza_box', label: 'Kotak Pizza', category: 'food', colors: {primary: 0xf4d274, secondary: 0xe46b56, accent: 0xf2e1c4}, defaultPosition: slotFor(34), tags: ['pizza', 'kotak', 'makanan']},
  {id: 'burger_plate', label: 'Burger Ceria', category: 'food', colors: {primary: 0xe8a45c, secondary: 0xa66b46, accent: 0x88c474, trim: 0xf8d258}, defaultPosition: slotFor(35), tags: ['burger', 'roti', 'makanan']},
  {id: 'ramen_bowl', label: 'Mangkuk Ramen', category: 'food', colors: {primary: 0xe27262, secondary: 0xf5d482, accent: 0x8bc27a}, defaultPosition: slotFor(36), tags: ['ramen', 'mie', 'mangkuk', 'makanan']},
  {id: 'bento_box', label: 'Kotak Bento', category: 'food', colors: {primary: 0xe68472, secondary: 0xfcf6ea, accent: 0x8bc482}, defaultPosition: slotFor(37), tags: ['bento', 'bekal', 'nasi', 'makanan']},
  {id: 'milk_glass', label: 'Susu & Gelas', category: 'food', colors: {primary: 0xfaf6ee, secondary: 0x7cb9dc, accent: 0xf6cf68}, defaultPosition: slotFor(38), tags: ['susu', 'milk', 'minuman', 'makanan']},
  {id: 'tea_set', label: 'Teko & Cangkir Teh', category: 'food', colors: {primary: 0x92c8a8, secondary: 0xfbf4e4, accent: 0xe6ac6e}, defaultPosition: slotFor(39), tags: ['teh', 'teko', 'cangkir', 'minuman']},
  {id: 'apple_basket', label: 'Keranjang Apel', category: 'food', colors: {primary: 0xdba066, secondary: 0xe66858, accent: 0x84c274}, defaultPosition: slotFor(40), tags: ['apel', 'buah', 'keranjang', 'makanan']},
  {id: 'watermelon_slice', label: 'Potongan Semangka', category: 'food', colors: {primary: 0xef7476, secondary: 0x78b874, accent: 0xf7f2dc}, defaultPosition: slotFor(41), tags: ['semangka', 'buah', 'makanan']},
  {id: 'banana_bunch', label: 'Sisir Pisang', category: 'food', colors: {primary: 0xf8d85a, secondary: 0xb68646, accent: 0xfff0a4}, defaultPosition: slotFor(42), tags: ['pisang', 'buah', 'makanan']},
  {id: 'giant_lollipop', label: 'Permen Lolipop Besar', category: 'food', colors: {primary: 0xf48da6, secondary: 0x9cd8ca, accent: 0xfcf6ea}, defaultPosition: slotFor(43), tags: ['permen', 'lolipop', 'candy', 'makanan']},
  {id: 'cookie_jar', label: 'Toples Kue Kering', category: 'food', colors: {primary: 0xddf0f4, secondary: 0xdca064, accent: 0xe87b64}, defaultPosition: slotFor(44), tags: ['toples', 'kue', 'cookie', 'biskuit', 'makanan']},
  {id: 'picnic_basket', label: 'Keranjang Piknik', category: 'food', colors: {primary: 0xdfa264, secondary: 0xee8272, accent: 0xfcf5e6}, defaultPosition: slotFor(45), tags: ['piknik', 'keranjang', 'makanan']},
  {id: 'orange_juice', label: 'Jus Jeruk Segar', category: 'food', colors: {primary: 0xf8ad4c, secondary: 0xfcf6ea, accent: 0xee7864}, defaultPosition: slotFor(46), tags: ['jus', 'jeruk', 'minuman']},
  {id: 'popcorn_bucket', label: 'Popcorn Bioskop', category: 'food', colors: {primary: 0xee7262, secondary: 0xfcf4e4, accent: 0xf8df88}, defaultPosition: slotFor(47), tags: ['popcorn', 'bioskop', 'camilan', 'makanan']},

  // =========================================================================
  // 3. PERABOT & RUMAH (18 items)
  // =========================================================================
  {id: 'chair', label: 'Kursi Kayu', category: 'furniture', colors: {primary: 0xdca066, secondary: 0xb87c4a, accent: 0xe67c64}, defaultPosition: [1.55, 0, -0.35], tags: ['kursi', 'chair', 'kayu', 'perabot']},
  {id: 'table', label: 'Meja Rendah', category: 'furniture', colors: {primary: 0xe2ad74, secondary: 0xbe8652, accent: 0xfaf2e4}, defaultPosition: [-1.55, 0, -0.45], tags: ['meja', 'table', 'kayu', 'perabot']},
  {id: 'mattress', label: 'Kasur Lipat', category: 'furniture', colors: {primary: 0xf6ebd8, secondary: 0x86bdb0, accent: 0xf4ba76}, defaultPosition: [0.0, 0, -0.95], tags: ['kasur', 'mattress', 'tidur', 'perabot']},
  {id: 'beanbag', label: 'Beanbag Empuk', category: 'furniture', colors: {primary: 0xf29678, secondary: 0xf8d482, accent: 0xfcf4e6}, defaultPosition: slotFor(48), tags: ['beanbag', 'bantal', 'duduk', 'perabot']},
  {id: 'mini_sofa', label: 'Sofa Mini Pastel', category: 'furniture', colors: {primary: 0x8dc9b8, secondary: 0xf5d484, accent: 0xd89d68}, defaultPosition: slotFor(49), tags: ['sofa', 'kursi', 'perabot']},
  {id: 'mini_bookshelf', label: 'Rak Buku Mini', category: 'furniture', colors: {primary: 0xe4aa6e, secondary: 0x8bc9a8, accent: 0xee8572, trim: 0x7cb8dc}, defaultPosition: slotFor(50), tags: ['rak', 'buku', 'lemari', 'perabot']},
  {id: 'table_lamp', label: 'Lampu Meja Hangat', category: 'furniture', colors: {primary: 0xfbe9b4, secondary: 0x84c2b8, accent: 0xf4c868}, defaultPosition: slotFor(51), tags: ['lampu', 'lamp', 'meja', 'perabot']},
  {id: 'floor_lamp', label: 'Lampu Lantai Lengkung', category: 'furniture', colors: {primary: 0xfbe8b0, secondary: 0xd89d68, accent: 0xf4a86e}, defaultPosition: slotFor(52), tags: ['lampu', 'lantai', 'lamp', 'perabot']},
  {id: 'alarm_clock', label: 'Jam Weker', category: 'furniture', colors: {primary: 0xf28d82, secondary: 0xfcf6e8, accent: 0xf7cf62}, defaultPosition: slotFor(53), tags: ['jam', 'weker', 'clock', 'perabot']},
  {id: 'wall_clock_stand', label: 'Jam Bandul Mini', category: 'furniture', colors: {primary: 0xd89a64, secondary: 0xfcf4e2, accent: 0xf4c862}, defaultPosition: slotFor(54), tags: ['jam', 'clock', 'bandul', 'perabot']},
  {id: 'round_rug', label: 'Karpet Bulat Pastel', category: 'furniture', colors: {primary: 0xf5dcb4, secondary: 0x98d0bc, accent: 0xf29e88}, defaultPosition: [0, 0, 0.35], tags: ['karpet', 'rug', 'lantai', 'perabot']},
  {id: 'cloud_pillow', label: 'Bantal Awan', category: 'furniture', colors: {primary: 0xfaf7f2, secondary: 0xc8e4f6, accent: 0xf6b8c2}, defaultPosition: slotFor(55), tags: ['bantal', 'awan', 'pillow', 'perabot']},
  {id: 'heart_pillow', label: 'Bantal Hati', category: 'furniture', colors: {primary: 0xf48fa0, secondary: 0xfbc6cf, accent: 0xfcf4e8}, defaultPosition: slotFor(56), tags: ['bantal', 'hati', 'heart', 'pillow', 'perabot']},
  {id: 'toy_chest', label: 'Peti Mainan Kayu', category: 'furniture', colors: {primary: 0xe6aa6e, secondary: 0x8cc9a8, accent: 0xf8d468}, defaultPosition: slotFor(57), tags: ['peti', 'kotak', 'mainan', 'chest', 'perabot']},
  {id: 'play_teepee', label: 'Tenda Teepee Anak', category: 'furniture', colors: {primary: 0xfaf0dc, secondary: 0x8ec8b4, accent: 0xf08c72, trim: 0xd4965e}, defaultPosition: slotFor(58), tags: ['tenda', 'teepee', 'kemah', 'perabot']},
  {id: 'art_easel', label: 'Kuda-Kuda Lukis', category: 'furniture', colors: {primary: 0xdfa266, secondary: 0xfcf8ef, accent: 0x82bedc}, defaultPosition: slotFor(59), tags: ['easel', 'lukis', 'kanvas', 'seni', 'perabot']},
  {id: 'standing_mirror', label: 'Cermin Berdiri', category: 'furniture', colors: {primary: 0xe4ab72, secondary: 0xd8eff8, accent: 0xf8d682}, defaultPosition: slotFor(60), tags: ['cermin', 'kaca', 'mirror', 'perabot']},
  {id: 'desk_fan', label: 'Kipas Angin Pastel', category: 'furniture', colors: {primary: 0x8ecbc4, secondary: 0xfcf4e4, accent: 0xf4a874}, defaultPosition: slotFor(61), tags: ['kipas', 'fan', 'angin', 'perabot']},

  // =========================================================================
  // 4. SEKOLAH, SENI & MUSIK (16 items)
  // =========================================================================
  {id: 'book_stack', label: 'Tumpukan Buku', category: 'school_music', colors: {primary: 0xee8a78, secondary: 0x8ac9a8, accent: 0x7cb6dc}, defaultPosition: slotFor(62), tags: ['buku', 'book', 'sekolah']},
  {id: 'open_book', label: 'Buku Cerita Terbuka', category: 'school_music', colors: {primary: 0xfcf7ea, secondary: 0x7ab4d8, accent: 0xf4c868}, defaultPosition: slotFor(63), tags: ['buku', 'cerita', 'book', 'sekolah']},
  {id: 'backpack', label: 'Tas Ransel Sekolah', category: 'school_music', colors: {primary: 0xf08c68, secondary: 0xf8d46c, accent: 0x7cb8d8}, defaultPosition: slotFor(64), tags: ['tas', 'ransel', 'backpack', 'sekolah']},
  {id: 'world_globe', label: 'Globe Dunia', category: 'school_music', colors: {primary: 0x78bede, secondary: 0x90ca86, accent: 0xdc9e62}, defaultPosition: slotFor(65), tags: ['globe', 'dunia', 'peta', 'sekolah']},
  {id: 'magnifying_glass', label: 'Kaca Pembesar', category: 'school_music', colors: {primary: 0xd89a60, secondary: 0xd4eef8, accent: 0xf4c862}, defaultPosition: slotFor(66), tags: ['kaca', 'pembesar', 'detektif', 'sekolah']},
  {id: 'mini_telescope', label: 'Teleskop Bintang', category: 'school_music', colors: {primary: 0x7eb4d8, secondary: 0xf4cf6a, accent: 0xd89c64}, defaultPosition: slotFor(67), tags: ['teleskop', 'bintang', 'planet', 'sekolah']},
  {id: 'pencil_cup', label: 'Wadah Pensil Warna', category: 'school_music', colors: {primary: 0x8cc9b6, secondary: 0xf08272, accent: 0xf8d466, trim: 0x7ab8dc}, defaultPosition: slotFor(68), tags: ['pensil', 'warna', 'lukis', 'sekolah']},
  {id: 'paint_palette', label: 'Palet Cat Air', category: 'school_music', colors: {primary: 0xead0a8, secondary: 0xee7868, accent: 0x78b8de, trim: 0xf8d262}, defaultPosition: slotFor(69), tags: ['palet', 'cat', 'lukis', 'seni']},
  {id: 'mini_chalkboard', label: 'Papan Tulis Mini', category: 'school_music', colors: {primary: 0x527868, secondary: 0xdfa266, accent: 0xfcf6e8}, defaultPosition: slotFor(70), tags: ['papan', 'tulis', 'sekolah']},
  {id: 'acoustic_guitar', label: 'Gitar Akustik', category: 'school_music', colors: {primary: 0xe6a664, secondary: 0xa46a42, accent: 0xfaf0d8}, defaultPosition: slotFor(71), tags: ['gitar', 'guitar', 'musik']},
  {id: 'ukulele', label: 'Ukulele Pastel', category: 'school_music', colors: {primary: 0x8ec9bc, secondary: 0xdc9e64, accent: 0xfaf2de}, defaultPosition: slotFor(72), tags: ['ukulele', 'gitar', 'musik']},
  {id: 'mini_keyboard', label: 'Keyboard Piano Mini', category: 'school_music', colors: {primary: 0xf49c88, secondary: 0xfcf8f0, accent: 0x564c46}, defaultPosition: slotFor(73), tags: ['piano', 'keyboard', 'musik']},
  {id: 'mic_stand', label: 'Mikrofon Stand', category: 'school_music', colors: {primary: 0x7caac8, secondary: 0xf4c868, accent: 0x5e544c}, defaultPosition: slotFor(74), tags: ['mic', 'mikrofon', 'nyanyi', 'musik']},
  {id: 'retro_speaker', label: 'Speaker Musik Retro', category: 'school_music', colors: {primary: 0xdc9c64, secondary: 0x6c5e54, accent: 0xf6d478}, defaultPosition: slotFor(75), tags: ['speaker', 'musik', 'audio']},
  {id: 'gold_trophy', label: 'Piala Emas Juara', category: 'school_music', colors: {primary: 0xf8cf54, secondary: 0xb67a44, accent: 0xfff2a8}, defaultPosition: slotFor(76), tags: ['piala', 'trophy', 'juara', 'sekolah']},
  {id: 'clapperboard', label: 'Papan Klaper Film', category: 'school_music', colors: {primary: 0x564e48, secondary: 0xfaf4e8, accent: 0xee8464}, defaultPosition: slotFor(77), tags: ['film', 'klaper', 'sutradara', 'kamera']},

  // =========================================================================
  // 5. ALAM & TAMAN (14 items)
  // =========================================================================
  {id: 'potted_monstera_prop', label: 'Pot Tanaman Monstera', category: 'nature', colors: {primary: 0x88c47e, secondary: 0xe6986c, accent: 0xb6dc98}, defaultPosition: slotFor(78), tags: ['tanaman', 'pot', 'daun', 'taman']},
  {id: 'potted_cactus', label: 'Pot Kaktus Mini', category: 'nature', colors: {primary: 0x82be7c, secondary: 0xe89c72, accent: 0xf698a8}, defaultPosition: slotFor(79), tags: ['kaktus', 'pot', 'tanaman', 'taman']},
  {id: 'sunflower_pot', label: 'Pot Bunga Matahari', category: 'nature', colors: {primary: 0xf8cf52, secondary: 0x9c623a, accent: 0x86c276, trim: 0xe49a6c}, defaultPosition: slotFor(80), tags: ['bunga', 'matahari', 'pot', 'taman']},
  {id: 'tulip_pot', label: 'Pot Bunga Tulip', category: 'nature', colors: {primary: 0xf48ca2, secondary: 0x88c47e, accent: 0xf8d478, trim: 0xf4e4c8}, defaultPosition: slotFor(81), tags: ['bunga', 'tulip', 'pot', 'taman']},
  {id: 'mini_bonsai', label: 'Bonsai Mini', category: 'nature', colors: {primary: 0x88c284, secondary: 0xba8050, accent: 0x7cb2bc}, defaultPosition: slotFor(82), tags: ['bonsai', 'pohon', 'tanaman', 'taman']},
  {id: 'watering_can', label: 'Penyiram Tanaman', category: 'nature', colors: {primary: 0x88c9b4, secondary: 0xf6d068, accent: 0xfcf4e4}, defaultPosition: slotFor(83), tags: ['penyiram', 'taman', 'kebun']},
  {id: 'garden_mushroom', label: 'Jamur Taman Lucu', category: 'nature', colors: {primary: 0xee7a6a, secondary: 0xfbf2de, accent: 0xfcf8ee}, defaultPosition: slotFor(84), tags: ['jamur', 'mushroom', 'hutan', 'taman']},
  {id: 'tree_stump', label: 'Tunggul Kayu Duduk', category: 'nature', colors: {primary: 0xc88a58, secondary: 0xf2d4a4, accent: 0x8ec47e}, defaultPosition: slotFor(85), tags: ['kayu', 'tunggul', 'hutan', 'alam']},
  {id: 'garden_rocks', label: 'Tumpukan Batu Taman', category: 'nature', colors: {primary: 0xbec6c0, secondary: 0xd8d6cc, accent: 0x94c686}, defaultPosition: slotFor(86), tags: ['batu', 'taman', 'alam']},
  {id: 'mini_campfire', label: 'Api Unggun Kemah', category: 'nature', colors: {primary: 0xf8964c, secondary: 0xfce074, accent: 0xb47c4c}, defaultPosition: slotFor(87), tags: ['api', 'unggun', 'kemah', 'alam']},
  {id: 'camp_lantern', label: 'Lentera Kemah', category: 'nature', colors: {primary: 0xee8466, secondary: 0xfff0aa, accent: 0x6a5a4e}, defaultPosition: slotFor(88), tags: ['lentera', 'lampu', 'kemah', 'alam']},
  {id: 'beach_umbrella', label: 'Payung Pantai', category: 'nature', colors: {primary: 0xf48c78, secondary: 0xfcf4e0, accent: 0x7ec2d8}, defaultPosition: slotFor(89), tags: ['payung', 'pantai', 'alam']},
  {id: 'sand_bucket', label: 'Ember & Sekop Pasir', category: 'nature', colors: {primary: 0x7cc0dc, secondary: 0xf8d262, accent: 0xee8472}, defaultPosition: slotFor(90), tags: ['ember', 'pasir', 'pantai', 'mainan']},
  {id: 'sandcastle', label: 'Istana Pasir', category: 'nature', colors: {primary: 0xf0cf96, secondary: 0xdcb478, accent: 0xee7e6c}, defaultPosition: slotFor(91), tags: ['istana', 'pasir', 'pantai']},

  // =========================================================================
  // 6. GADGET & RETRO (10 items)
  // =========================================================================
  {id: 'retro_tv', label: 'TV Retro Pastel', category: 'gadgets', colors: {primary: 0x8cc9be, secondary: 0xd8eff6, accent: 0xf4c86a}, defaultPosition: slotFor(92), tags: ['tv', 'televisi', 'retro', 'gadget']},
  {id: 'pastel_laptop', label: 'Laptop Pastel', category: 'gadgets', colors: {primary: 0xf2b4bc, secondary: 0xdcf0fa, accent: 0xfcf6ee}, defaultPosition: slotFor(93), tags: ['laptop', 'komputer', 'gadget']},
  {id: 'retro_camera', label: 'Kamera Foto Retro', category: 'gadgets', colors: {primary: 0x82bed2, secondary: 0xfcf4e4, accent: 0xf4a06e}, defaultPosition: slotFor(94), tags: ['kamera', 'foto', 'camera', 'gadget']},
  {id: 'game_console', label: 'Konsol Game Mini', category: 'gadgets', colors: {primary: 0x98c4e4, secondary: 0xf28c7c, accent: 0xf8d468}, defaultPosition: slotFor(95), tags: ['game', 'konsol', 'mainan', 'gadget']},
  {id: 'boombox', label: 'Radio Kaset Boombox', category: 'gadgets', colors: {primary: 0xf2967a, secondary: 0x6a5e56, accent: 0xf8d672}, defaultPosition: slotFor(96), tags: ['radio', 'musik', 'boombox', 'gadget']},
  {id: 'walkie_talkie', label: 'Walkie-Talkie', category: 'gadgets', colors: {primary: 0xf6cc5e, secondary: 0x7ab4d2, accent: 0xee7c68}, defaultPosition: slotFor(97), tags: ['walkie', 'radio', 'petualang', 'gadget']},
  {id: 'star_projector', label: 'Proyektor Bintang', category: 'gadgets', colors: {primary: 0x8fa8dc, secondary: 0xfff0a4, accent: 0xf4b6c4}, defaultPosition: slotFor(98), tags: ['proyektor', 'bintang', 'lampu', 'gadget']},
  {id: 'claw_machine', label: 'Mesin Capit Mainan', category: 'gadgets', colors: {primary: 0xf49aa8, secondary: 0xdaf2f8, accent: 0xf8d468}, defaultPosition: slotFor(99), tags: ['capit', 'mesin', 'arcade', 'mainan', 'gadget']},
  {id: 'gumball_machine', label: 'Mesin Permen Gumball', category: 'gadgets', colors: {primary: 0xee786c, secondary: 0xdff2f6, accent: 0xf8d468, trim: 0x84c9b2}, defaultPosition: slotFor(100), tags: ['permen', 'gumball', 'mesin', 'gadget']},
  {id: 'hourglass', label: 'Jam Pasir Emas', category: 'gadgets', colors: {primary: 0xdca064, secondary: 0xdef2f6, accent: 0xf8d478}, defaultPosition: slotFor(101), tags: ['jam', 'pasir', 'waktu', 'gadget']},

  // =========================================================================
  // 7. PESTA, KOSTUM & FANTASI (14 items)
  // =========================================================================
  {id: 'gift_box', label: 'Kotak Kado Pita', category: 'party_adventure', colors: {primary: 0xf496a4, secondary: 0xf8d464, accent: 0xfcf4e6}, defaultPosition: slotFor(102), tags: ['kado', 'hadiah', 'gift', 'pesta']},
  {id: 'party_balloons', label: 'Balon Pesta Warna', category: 'party_adventure', colors: {primary: 0xf48c9c, secondary: 0x82c6dc, accent: 0xf8d66c}, defaultPosition: slotFor(103), tags: ['balon', 'pesta', 'ulang tahun']},
  {id: 'party_hat', label: 'Topi Ulang Tahun', category: 'party_adventure', colors: {primary: 0x88c4de, secondary: 0xf8d464, accent: 0xf48ea2}, defaultPosition: slotFor(104), tags: ['topi', 'pesta', 'ulang tahun']},
  {id: 'magic_wand', label: 'Tongkat Sihir Bintang', category: 'party_adventure', colors: {primary: 0xf8d25a, secondary: 0xf49cb4, accent: 0xc4b0e6}, defaultPosition: slotFor(105), tags: ['sihir', 'tongkat', 'bintang', 'fantasi']},
  {id: 'royal_crown', label: 'Mahkota Raja & Ratu', category: 'party_adventure', colors: {primary: 0xf8cf54, secondary: 0xee767a, accent: 0x7ec0dc}, defaultPosition: slotFor(106), tags: ['mahkota', 'crown', 'raja', 'fantasi']},
  {id: 'treasure_chest', label: 'Peti Harta Karun', category: 'party_adventure', colors: {primary: 0xc8844c, secondary: 0xf6cf58, accent: 0x84c4dc}, defaultPosition: slotFor(107), tags: ['peti', 'harta', 'karun', 'fantasi']},
  {id: 'wooden_sword', label: 'Pedang Kayu Ksatria', category: 'party_adventure', colors: {primary: 0xe6b47c, secondary: 0x7ab4d4, accent: 0xf6cf5c}, defaultPosition: slotFor(108), tags: ['pedang', 'ksatria', 'kayu', 'fantasi', 'mainan']},
  {id: 'knight_shield', label: 'Perisai Ksatria', category: 'party_adventure', colors: {primary: 0x7cb4d8, secondary: 0xf8cf5c, accent: 0xee7c6a}, defaultPosition: slotFor(109), tags: ['perisai', 'ksatria', 'fantasi', 'mainan']},
  {id: 'duck_floatie', label: 'Pelampung Bebek', category: 'party_adventure', colors: {primary: 0xfad85c, secondary: 0xf28c4c, accent: 0xfff4c2}, defaultPosition: slotFor(110), tags: ['pelampung', 'bebek', 'renang', 'kolam']},
  {id: 'donut_floatie', label: 'Ban Renang Donat', category: 'party_adventure', colors: {primary: 0xf498b0, secondary: 0xe8b276, accent: 0x92d6c4}, defaultPosition: slotFor(111), tags: ['pelampung', 'ban', 'donat', 'renang']},
  {id: 'vintage_suitcase', label: 'Koper Liburan', category: 'party_adventure', colors: {primary: 0x84c2b6, secondary: 0xdca064, accent: 0xf8d46c}, defaultPosition: slotFor(112), tags: ['koper', 'liburan', 'travel']},
  {id: 'rain_umbrella', label: 'Payung Hujan Pastel', category: 'party_adventure', colors: {primary: 0x8ac2e0, secondary: 0xf8d66e, accent: 0xd89a64}, defaultPosition: slotFor(113), tags: ['payung', 'hujan', 'umbrella']},
  {id: 'pet_bed', label: 'Kasur Kucing Empuk', category: 'party_adventure', colors: {primary: 0xf4a896, secondary: 0xfcf2dc, accent: 0x92c8b4}, defaultPosition: slotFor(114), tags: ['kasur', 'kucing', 'hewan', 'pet']},
  {id: 'pet_bowl', label: 'Mangkuk Makan Kucing', category: 'party_adventure', colors: {primary: 0x88c6d8, secondary: 0xd69a62, accent: 0xf8d468}, defaultPosition: slotFor(115), tags: ['mangkuk', 'kucing', 'hewan', 'pet']},
];

export const STAGE_PROP_MAP: ReadonlyMap<StagePropId, StagePropDef> = new Map(
  STAGE_PROPS.map((prop) => [prop.id, prop]),
);

export function getStagePropDef(id: StagePropId): StagePropDef | undefined {
  return STAGE_PROP_MAP.get(id);
}

export function filterStageProps(
  category: PropCategoryId,
  query: string,
): StagePropDef[] {
  const q = query.trim().toLowerCase();
  return STAGE_PROPS.filter((prop) => {
    if (category !== 'all' && prop.category !== category) return false;
    if (!q) return true;
    return (
      prop.label.toLowerCase().includes(q) ||
      prop.id.toLowerCase().includes(q) ||
      prop.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}

export function getStagePropCategoryCounts(): Record<PropCategoryId, number> {
  const counts: Record<PropCategoryId, number> = {
    all: STAGE_PROPS.length,
    toys: 0,
    food: 0,
    furniture: 0,
    school_music: 0,
    nature: 0,
    gadgets: 0,
    party_adventure: 0,
  };
  for (const prop of STAGE_PROPS) {
    counts[prop.category]++;
  }
  return counts;
}

/**
 * Computes clean non-overlapping floor positions for active standalone props so
 * spawning 1 to 30+ items distributes them in a scenic semicircle around the hero actor.
 */
export function computeSmartPropPlacement(
  propId: StagePropId,
  orderIndex: number,
  totalActive: number,
): [number, number, number] {
  const def = STAGE_PROP_MAP.get(propId);
  if (totalActive <= 1 && def) {
    return [...def.defaultPosition];
  }
  if (propId === 'round_rug') {
    return [0, 0, 0.35];
  }
  const slot = FLOOR_ARC_SLOTS[orderIndex % FLOOR_ARC_SLOTS.length];
  const ring = Math.floor(orderIndex / FLOOR_ARC_SLOTS.length);
  if (ring === 0) return [slot[0], 0, slot[2]];
  const spread = 1 + ring * 0.14;
  return [
    Math.max(-2.75, Math.min(2.75, Math.round(slot[0] * spread * 100) / 100)),
    0,
    Math.max(-1.25, Math.min(1.65, Math.round((slot[2] + ring * 0.16) * 100) / 100)),
  ];
}
