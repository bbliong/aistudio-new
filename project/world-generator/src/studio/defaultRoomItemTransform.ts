import {
  clampPropTransform,
  normalizeAngleRad,
} from './propTransform';

export interface DefaultRoomItemInfo {
  id: string;
  label: string;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseRotY: number;
}

export interface DefaultRoomItemOverride {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  hidden: boolean;
}

export type DefaultRoomItemPatch = Partial<DefaultRoomItemOverride>;

const EXACT_LABELS: Record<string, string> = {
  sage_l_sofa: 'Sofa L Pastel',
  wooden_coffee_table: 'Meja Kopi Kayu',
  teal_3seat_sofa: 'Sofa 3 Dudukan',
  sofa_coffee_table: 'Meja Kopi',
  cozy_3d_bed: 'Kasur Nyaman',
  bedroom_nightstand: 'Meja Nakas',
  bedroom_toy_chest: 'Peti Mainan',
  bedroom_rug_toys: 'Mainan Karpet',
  kitchen_3d_sink_counter: 'Meja Wastafel',
  kitchen_3d_dining_set: 'Meja Makan',
  bathroom_3d_bathtub: 'Bak Mandi',
  bathroom_3d_vanity: 'Meja Wastafel',
  bathroom_bath_stool: 'Bangku Mandi',
  playground_3d_slide: 'Perosotan',
  playground_3d_bench: 'Bangku Taman',
  playground_3d_seesaw: 'Jungkat-Jungkit',
  playground_3d_toybox: 'Kotak Mainan',
  gym_3d_treadmill: 'Treadmill',
  gym_3d_bench: 'Bangku Gym',
  gym_3d_locker: 'Loker Gym',
  gym_3d_weights: 'Rak Barbel',
  gym_3d_yoga_ball: 'Bola Yoga',
  pool_3d_basin: 'Kolam Renang',
  pool_3d_lounger: 'Kursi Santai',
  pool_3d_cooler: 'Boks Es',
  school_3d_locker: 'Loker Sekolah',
  school_3d_lectern: 'Meja Guru',
  hospital_3d_bed: 'Ranjang Pasien',
  hospital_3d_medicine_cabinet: 'Lemari Obat',
  hospital_3d_cart: 'Troli Medis',
  street_3d_car: 'Mobil Kota',
  street_3d_bus_bench: 'Bangku Halte',
  fire_3d_truck: 'Truk Pemadam',
  fire_3d_brass_pole: 'Tiang Pemadam',
  bakery_3d_pastry_counter: 'Etalase Kue',
  bakery_3d_cafe_table: 'Meja Kafe',
  bakery_3d_cafe_chair: 'Kursi Kafe',
  market_3d_checkout: 'Meja Kasir',
  market_3d_fridge: 'Kulkas Minuman',
  market_3d_shopping_cart: 'Keranjang Belanja',
  police_3d_waiting_bench: 'Bangku Tunggu',
  police_3d_duty_desk: 'Meja Tugas',
  police_3d_gear_locker: 'Loker Polisi',
  police_3d_patrol_scooter: 'Skuter Patroli',
  library_3d_beanbag: 'Beanbag Baca',
  library_3d_reading_table: 'Meja Baca',
  library_3d_story_cabinet: 'Lemari Buku',
  beach_3d_umbrella_lounger: 'Payung Pantai',
  beach_3d_cooler: 'Boks Es Pantai',
  beach_3d_sandcastle: 'Istana Pasir',
  beach_3d_surfboard: 'Papan Selancar',
};

const KEYWORD_LABELS: Array<[RegExp, string]> = [
  [/sofa|couch|daybed|loveseat|dipan/i, 'Sofa'],
  [/bed|kasur|cot|crib/i, 'Kasur'],
  [/table|desk|chabudai|counter|checkout|lectern|vanity/i, 'Meja'],
  [/chair|stool|bench|seat|beanbag|lounger|zabuton/i, 'Kursi / Bangku'],
  [/cabinet|locker|bufet|wardrobe|shelf|bookshelf|fridge|crate|chest|box/i, 'Lemari / Kotak'],
  [/bonsai|plant|tree|flower|pot/i, 'Tanaman'],
  [/cake|bakery|candy|pastry|donut|ice_cream/i, 'Meja Kue & Camilan'],
  [/toy|wagon|blocks|play|swing|slide|seesaw/i, 'Mainan'],
  [/telescope|globe|rocket|star|planet/i, 'Alat Planetarium'],
  [/easel|art|paint|canvas/i, 'Alat Lukis'],
  [/car|truck|scooter|cart|trolley|boat/i, 'Kendaraan / Troli'],
  [/fire|camp|tent|stump|picnic|hay/i, 'Properti Luar'],
  [/shoji|screen|door|gate/i, 'Sekat / Pintu'],
  [/pet|carrier|cage|bowl/i, 'Perlengkapan Hewan'],
];

/**
 * Formats a Three.js default room furniture group name into a friendly Indonesian label.
 */
export function formatDefaultRoomItemLabel(rawName: string, index: number): string {
  const clean = rawName.trim();
  if (clean && EXACT_LABELS[clean]) {
    return EXACT_LABELS[clean];
  }
  if (clean) {
    for (const [pattern, label] of KEYWORD_LABELS) {
      if (pattern.test(clean)) {
        return label;
      }
    }
    const readable = clean
      .replace(/^(pov_acc_|themed_|prop_|room_|\w+_3d_)/i, '')
      .replace(/[_-]+/g, ' ')
      .trim();
    if (readable.length >= 2) {
      return readable.replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
  }
  return `Item Ruangan ${index + 1}`;
}

export function getRoomOverrideKey(roomId: string, povId: string): string {
  return `${roomId}__${povId}`;
}

export function resolveDefaultRoomItemState(
  info: DefaultRoomItemInfo,
  override?: DefaultRoomItemOverride,
): DefaultRoomItemOverride {
  if (!override) {
    return {
      x: Math.round(info.baseX * 100) / 100,
      y: Math.round(info.baseY * 100) / 100,
      z: Math.round(info.baseZ * 100) / 100,
      rotY: normalizeAngleRad(info.baseRotY),
      scale: 1,
      hidden: false,
    };
  }
  const clamped = clampPropTransform({
    x: override.x,
    y: override.y,
    z: override.z,
    rotY: override.rotY,
    scale: override.scale,
  });
  return {
    ...clamped,
    hidden: Boolean(override.hidden),
  };
}

export function patchDefaultRoomItemOverride(
  roomMap: Record<string, DefaultRoomItemOverride>,
  info: DefaultRoomItemInfo,
  patch: DefaultRoomItemPatch,
): Record<string, DefaultRoomItemOverride> {
  const current = resolveDefaultRoomItemState(info, roomMap[info.id]);
  const clamped = clampPropTransform({
    x: patch.x ?? current.x,
    y: patch.y ?? current.y,
    z: patch.z ?? current.z,
    rotY: patch.rotY ?? current.rotY,
    scale: patch.scale ?? current.scale,
  });
  return {
    ...roomMap,
    [info.id]: {
      ...clamped,
      hidden: patch.hidden !== undefined ? patch.hidden : current.hidden,
    },
  };
}

export function rotateDefaultRoomItemByDeg(
  roomMap: Record<string, DefaultRoomItemOverride>,
  info: DefaultRoomItemInfo,
  deltaDeg: number,
): Record<string, DefaultRoomItemOverride> {
  const current = resolveDefaultRoomItemState(info, roomMap[info.id]);
  const nextRotY = normalizeAngleRad(current.rotY + (deltaDeg * Math.PI) / 180);
  return patchDefaultRoomItemOverride(roomMap, info, {rotY: nextRotY});
}

export function resetDefaultRoomItemOverride(
  roomMap: Record<string, DefaultRoomItemOverride>,
  itemId: string,
): Record<string, DefaultRoomItemOverride> {
  if (!(itemId in roomMap)) return roomMap;
  const next = {...roomMap};
  delete next[itemId];
  return next;
}
