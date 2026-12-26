import * as THREE from 'three';
import {RoomPlateId} from './catalog';

export type OutdoorPanoramaKind =
  | 'playground'
  | 'pool'
  | 'street'
  | 'beach'
  | 'camp_meadow'
  | 'sakura_park'
  | 'train_station'
  | 'night_market';

export interface IndoorWallTheme {
  kind: 'indoor';
  stripeA: string;
  stripeB: string;
  upperBg: string;
  trimColor: string;
  accentRail?: string;
  baseboardColor: string;
  outlineColor: string;
  ceilingColor: number;
  tileMode?: boolean;
  panelMode?: boolean;
  horizontalLogs?: boolean;
  glassMullions?: boolean;
  wainscotColor?: string;
}

export interface OutdoorPanoramaTheme {
  kind: 'outdoor';
  panorama: OutdoorPanoramaKind;
  ceilingColor: number;
}

export type OrbitEnclosureTheme = IndoorWallTheme | OutdoorPanoramaTheme;

export const ROOM_ENCLOSURE_THEMES: Record<RoomPlateId, OrbitEnclosureTheme> = {
  // === RUMAH HALO (5 main rooms — restyled warm pastel Halo palette) ===
  living_stairs: {
    kind: 'indoor',
    stripeA: '#FBF4E2',
    stripeB: '#F6ECD4',
    upperBg: '#FDF6E6',
    trimColor: '#FFFBF0',
    accentRail: '#E9AF74',
    wainscotColor: '#F6CCA8',
    baseboardColor: '#E8B37C',
    outlineColor: 'rgba(136, 86, 54, 0.24)',
    ceilingColor: 0xfff8ea,
    panelMode: true,
  },
  living_sofa: {
    kind: 'indoor',
    stripeA: '#FCEAD5',
    stripeB: '#F8DFC4',
    upperBg: '#FDF0DF',
    trimColor: '#FFFBF2',
    accentRail: '#E7B489',
    wainscotColor: '#F5D2B2',
    baseboardColor: '#E5B07C',
    outlineColor: 'rgba(130, 82, 54, 0.24)',
    ceilingColor: 0xfff6e8,
    panelMode: true,
  },
  bedroom_cozy: {
    kind: 'indoor',
    stripeA: '#F4F1D0',
    stripeB: '#ECE8BE',
    upperBg: '#F2F0CF',
    trimColor: '#FFFDF4',
    accentRail: '#E9C48E',
    baseboardColor: '#FFFBF0',
    outlineColor: 'rgba(110, 63, 45, 0.22)',
    ceilingColor: 0xfbf8e2,
  },
  naoki_bedroom: {
    kind: 'indoor',
    stripeA: '#FBF0D1',
    stripeB: '#F8EBC9',
    upperBg: '#FBF0D1',
    trimColor: '#FFFAF0',
    accentRail: '#DFB07A',
    baseboardColor: '#FCF5E4',
    outlineColor: 'rgba(138, 92, 54, 0.22)',
    ceilingColor: 0xfff9ec,
  },
  kitchen_sunny: {
    kind: 'indoor',
    stripeA: '#DDE7C9',
    stripeB: '#D2DFBA',
    upperBg: '#D9E3C6',
    trimColor: '#FAF6EB',
    accentRail: '#DFBA86',
    baseboardColor: '#F7F1E2',
    outlineColor: 'rgba(104, 72, 48, 0.22)',
    ceilingColor: 0xf7f5e4,
  },
  bathroom_pastel: {
    kind: 'indoor',
    stripeA: '#D2EDE5',
    stripeB: '#C5E5DC',
    upperBg: '#D0EBE3',
    trimColor: '#F8FBF9',
    accentRail: '#F2D6B8',
    baseboardColor: '#F6EFE6',
    outlineColor: 'rgba(84, 108, 100, 0.24)',
    ceilingColor: 0xedf9f5,
    tileMode: true,
  },

  // === ORIGINAL TOWN & RECREATION ===
  school_classroom: {
    kind: 'indoor',
    stripeA: '#F7EED2',
    stripeB: '#EFE4C2',
    upperBg: '#F4ECD0',
    trimColor: '#FFFDF5',
    accentRail: '#98C9A3',
    baseboardColor: '#E8C58E',
    outlineColor: 'rgba(116, 80, 48, 0.24)',
    ceilingColor: 0xfcf6e2,
  },
  hospital_room: {
    kind: 'indoor',
    stripeA: '#D9F1E8',
    stripeB: '#CDE9DF',
    upperBg: '#D5EEE5',
    trimColor: '#FFFDF8',
    accentRail: '#9AD8C4',
    baseboardColor: '#F7F1E2',
    outlineColor: 'rgba(74, 122, 112, 0.22)',
    ceilingColor: 0xf2faf6,
    panelMode: true,
  },
  city_street: {
    kind: 'outdoor',
    panorama: 'street',
    ceilingColor: 0xd3ecfa,
  },
  fire_station: {
    kind: 'indoor',
    stripeA: '#F7E7C8',
    stripeB: '#EFDCBA',
    upperBg: '#F7E8CB',
    trimColor: '#FFF9EC',
    accentRail: '#D9644C',
    baseboardColor: '#C87858',
    outlineColor: 'rgba(138, 60, 42, 0.26)',
    ceilingColor: 0xfaf0dc,
    panelMode: true,
  },
  police_station: {
    kind: 'indoor',
    stripeA: '#CBE6F5',
    stripeB: '#C0DFF1',
    upperBg: '#D8EAF5',
    trimColor: '#FBF4E4',
    accentRail: '#E2AC72',
    baseboardColor: '#D69A5E',
    outlineColor: 'rgba(92, 114, 140, 0.24)',
    ceilingColor: 0xebf5fc,
    panelMode: true,
  },
  bakery_cafe: {
    kind: 'indoor',
    stripeA: '#FBF0D1',
    stripeB: '#F4E4BE',
    upperBg: '#F7E8CF',
    trimColor: '#A9D6B6',
    accentRail: '#EC9373',
    baseboardColor: '#E1A16D',
    outlineColor: 'rgba(136, 78, 52, 0.24)',
    ceilingColor: 0xfdf4e2,
  },
  supermarket_mart: {
    kind: 'indoor',
    stripeA: '#DFF3E9',
    stripeB: '#D2ECE0',
    upperBg: '#DCF0E6',
    trimColor: '#FFFDF6',
    accentRail: '#9FD4B8',
    baseboardColor: '#E7D5B4',
    outlineColor: 'rgba(84, 126, 108, 0.22)',
    ceilingColor: 0xf2faf5,
    panelMode: true,
  },
  library_bookshop: {
    kind: 'indoor',
    stripeA: '#F6EBD2',
    stripeB: '#EDE0C2',
    upperBg: '#F4E8CE',
    trimColor: '#FBF6E8',
    accentRail: '#D99E64',
    baseboardColor: '#D19358',
    outlineColor: 'rgba(120, 74, 42, 0.24)',
    ceilingColor: 0xfaf2e0,
  },
  playground_sunny: {
    kind: 'outdoor',
    panorama: 'playground',
    ceilingColor: 0xd6eef7,
  },
  gym_pastel: {
    kind: 'indoor',
    stripeA: '#DCF3E6',
    stripeB: '#CEEBD9',
    upperBg: '#DAF2E5',
    trimColor: '#F7FBF8',
    accentRail: '#E3B982',
    baseboardColor: '#F5EFE2',
    outlineColor: 'rgba(92, 98, 86, 0.22)',
    ceilingColor: 0xf0faf4,
    panelMode: true,
  },
  pool_sunny: {
    kind: 'outdoor',
    panorama: 'pool',
    ceilingColor: 0xd2eefb,
  },
  beach_pier: {
    kind: 'outdoor',
    panorama: 'beach',
    ceilingColor: 0xcdeefb,
  },
  studio_sunlit: {
    kind: 'indoor',
    stripeA: '#FBF5E6',
    stripeB: '#F3EBD8',
    upperBg: '#FCF7EA',
    trimColor: '#FFFDF8',
    accentRail: '#E8C58E',
    baseboardColor: '#EFE3CA',
    outlineColor: 'rgba(110, 74, 48, 0.18)',
    ceilingColor: 0xfffaf0,
  },

  // === 8 NEW HOUSES (RUMAH LAINNYA) ===
  house_treehouse: {
    kind: 'indoor',
    stripeA: '#F7D4A0',
    stripeB: '#F0C588',
    upperBg: '#F9DFB4',
    trimColor: '#FFE8BE',
    accentRail: '#9BD094',
    baseboardColor: '#DF9F62',
    outlineColor: 'rgba(132, 78, 42, 0.26)',
    ceilingColor: 0xf5d6a4,
    horizontalLogs: true,
  },
  house_tatami: {
    kind: 'indoor',
    stripeA: '#FAF3DC',
    stripeB: '#F4EACC',
    upperBg: '#FCF6E4',
    trimColor: '#DDA068',
    accentRail: '#A6D4AC',
    wainscotColor: '#F3DFB6',
    baseboardColor: '#D89A60',
    outlineColor: 'rgba(130, 84, 48, 0.24)',
    ceilingColor: 0xfbf5e2,
    panelMode: true,
  },
  house_grandma: {
    kind: 'indoor',
    stripeA: '#FCF4DE',
    stripeB: '#F5EAD0',
    upperBg: '#FBF3DC',
    trimColor: '#FFF9EA',
    accentRail: '#D99B5E',
    wainscotColor: '#EBD6B2',
    baseboardColor: '#CD8C52',
    outlineColor: 'rgba(132, 82, 46, 0.25)',
    ceilingColor: 0xf7ebd2,
    panelMode: true,
  },
  house_villa_bali: {
    kind: 'indoor',
    stripeA: '#FFF6E6',
    stripeB: '#F8ECD6',
    upperBg: '#E6F7FA',
    trimColor: '#FFFBF2',
    accentRail: '#8AD6E0',
    wainscotColor: '#F2E2C4',
    baseboardColor: '#DEC6A2',
    outlineColor: 'rgba(120, 96, 72, 0.20)',
    ceilingColor: 0xfef8ec,
    panelMode: true,
  },
  house_cabin_pine: {
    kind: 'indoor',
    stripeA: '#F2C590',
    stripeB: '#E7B47B',
    upperBg: '#F6D1A2',
    trimColor: '#FBE0B4',
    accentRail: '#CF8B50',
    baseboardColor: '#C9844B',
    outlineColor: 'rgba(128, 72, 38, 0.28)',
    ceilingColor: 0xefc38e,
    horizontalLogs: true,
  },
  house_attic_loft: {
    kind: 'indoor',
    stripeA: '#F1EBF9',
    stripeB: '#E6DDF4',
    upperBg: '#EAE2F7',
    trimColor: '#FAF7FF',
    accentRail: '#ECC088',
    wainscotColor: '#F5E5D0',
    baseboardColor: '#E2B47C',
    outlineColor: 'rgba(98, 86, 132, 0.24)',
    ceilingColor: 0xeee8f8,
    panelMode: true,
  },
  house_beach_bungalow: {
    kind: 'indoor',
    stripeA: '#FFF9EE',
    stripeB: '#F5F0E4',
    upperBg: '#E8F7FC',
    trimColor: '#FFFFFF',
    accentRail: '#84D4E0',
    wainscotColor: '#C8EAF2',
    baseboardColor: '#E6CBA4',
    outlineColor: 'rgba(84, 128, 138, 0.22)',
    ceilingColor: 0xf7fcfd,
    panelMode: true,
  },
  house_greenhouse: {
    kind: 'indoor',
    stripeA: '#E2F5FD',
    stripeB: '#D4EEFB',
    upperBg: '#D8F2FC',
    trimColor: '#FFFFFF',
    accentRail: '#A4D8B8',
    wainscotColor: '#F4DFC8',
    baseboardColor: '#E5BE9E',
    outlineColor: 'rgba(92, 138, 114, 0.24)',
    ceilingColor: 0xe6f7fe,
    glassMullions: true,
  },

  // === 7 NEW CITY & COMMERCIAL PLACES ===
  station_train: {
    kind: 'outdoor',
    panorama: 'train_station',
    ceilingColor: 0xd8f1fb,
  },
  clinic_vet: {
    kind: 'indoor',
    stripeA: '#F4FBF7',
    stripeB: '#E8F5EE',
    upperBg: '#F0FAF5',
    trimColor: '#FFFFFF',
    accentRail: '#92DAC6',
    wainscotColor: '#CBECE0',
    baseboardColor: '#EBD9BC',
    outlineColor: 'rgba(78, 128, 116, 0.22)',
    ceilingColor: 0xf4fcf8,
    tileMode: true,
  },
  night_market: {
    kind: 'outdoor',
    panorama: 'night_market',
    ceilingColor: 0x9aaad9,
  },
  cinema_retro: {
    kind: 'indoor',
    stripeA: '#FAD9CC',
    stripeB: '#FCECD6',
    upperBg: '#F9E0D4',
    trimColor: '#FDE296',
    accentRail: '#E28698',
    wainscotColor: '#EBB0BA',
    baseboardColor: '#C97886',
    outlineColor: 'rgba(136, 72, 86, 0.26)',
    ceilingColor: 0xfbe8de,
  },
  music_studio: {
    kind: 'indoor',
    stripeA: '#FBF1D8',
    stripeB: '#F2E2C2',
    upperBg: '#F7EBD0',
    trimColor: '#FFF9EC',
    accentRail: '#E69A72',
    wainscotColor: '#ECC592',
    baseboardColor: '#D69A64',
    outlineColor: 'rgba(122, 82, 52, 0.24)',
    ceilingColor: 0xfaf2de,
    panelMode: true,
  },
  toy_workshop: {
    kind: 'indoor',
    stripeA: '#FCF3D2',
    stripeB: '#F4E6BC',
    upperBg: '#FAF0CC',
    trimColor: '#FFFBF0',
    accentRail: '#88C8DE',
    wainscotColor: '#D8EDD4',
    baseboardColor: '#E4AE74',
    outlineColor: 'rgba(124, 86, 52, 0.24)',
    ceilingColor: 0xfdf6de,
    panelMode: true,
  },
  ice_cream_parlor: {
    kind: 'indoor',
    stripeA: '#FFF2EA',
    stripeB: '#FDE2DC',
    upperBg: '#FFEDE6',
    trimColor: '#FFFFFF',
    accentRail: '#FAADC0',
    wainscotColor: '#C9EFE2',
    baseboardColor: '#F7B8C8',
    outlineColor: 'rgba(148, 92, 106, 0.22)',
    ceilingColor: 0xfff5f0,
  },

  // === 5 NEW NATURE & VILLAGE DESTINATIONS ===
  camp_meadow: {
    kind: 'outdoor',
    panorama: 'camp_meadow',
    ceilingColor: 0xd8f1fb,
  },
  farm_barn: {
    kind: 'indoor',
    stripeA: '#F7CE8C',
    stripeB: '#EEBC74',
    upperBg: '#F9D89E',
    trimColor: '#FFE8B6',
    accentRail: '#D97B62',
    baseboardColor: '#CF8B52',
    outlineColor: 'rgba(134, 80, 44, 0.26)',
    ceilingColor: 0xf7d69a,
    horizontalLogs: true,
  },
  lighthouse_cliff: {
    kind: 'indoor',
    stripeA: '#FBF4E4',
    stripeB: '#ECF3F8',
    upperBg: '#F4F8FB',
    trimColor: '#FFFFFF',
    accentRail: '#7EAAC9',
    wainscotColor: '#EBC28E',
    baseboardColor: '#D9A068',
    outlineColor: 'rgba(84, 110, 134, 0.24)',
    ceilingColor: 0xf7f9fb,
    panelMode: true,
  },
  museum_dino: {
    kind: 'indoor',
    stripeA: '#F9EFE0',
    stripeB: '#F2E2CC',
    upperBg: '#FBF3E6',
    trimColor: '#FFF9EF',
    accentRail: '#DFAD76',
    wainscotColor: '#EBC99E',
    baseboardColor: '#D4A06E',
    outlineColor: 'rgba(128, 92, 62, 0.24)',
    ceilingColor: 0xfdf6ea,
    panelMode: true,
  },
  botanical_park: {
    kind: 'outdoor',
    panorama: 'sakura_park',
    ceilingColor: 0xfceef4,
  },
  // === 6 NEW PLAY, SWEET & DISCOVERY WORLDS ===
  playroom_toys: {
    kind: 'indoor',
    stripeA: '#FFF6DB',
    stripeB: '#FCECC6',
    upperBg: '#FFF9E6',
    trimColor: '#FFFDF6',
    accentRail: '#F29C82',
    wainscotColor: '#D8F0E8',
    baseboardColor: '#E8B37C',
    outlineColor: 'rgba(132, 86, 56, 0.22)',
    ceilingColor: 0xfff8e6,
    panelMode: true,
  },
  pet_shop: {
    kind: 'indoor',
    stripeA: '#EBF9F2',
    stripeB: '#DDF3E8',
    upperBg: '#F2FBF6',
    trimColor: '#FFFDF8',
    accentRail: '#88C8B4',
    wainscotColor: '#FDE7CF',
    baseboardColor: '#E6B682',
    outlineColor: 'rgba(84, 126, 110, 0.22)',
    ceilingColor: 0xf4fcf8,
    panelMode: true,
  },
  amusement_park: {
    kind: 'outdoor',
    panorama: 'playground',
    ceilingColor: 0xd0eefb,
  },
  space_planetarium: {
    kind: 'indoor',
    stripeA: '#3E4A7C',
    stripeB: '#364170',
    upperBg: '#2E3866',
    trimColor: '#F6DF9A',
    accentRail: '#98CCF2',
    wainscotColor: '#515E96',
    baseboardColor: '#485488',
    outlineColor: 'rgba(246, 223, 154, 0.24)',
    ceilingColor: 0x2e3866,
    panelMode: true,
  },
  art_atelier: {
    kind: 'indoor',
    stripeA: '#FFF8EC',
    stripeB: '#F8EEDC',
    upperBg: '#FFFBF2',
    trimColor: '#FFFDF8',
    accentRail: '#E8A286',
    wainscotColor: '#F4E2C8',
    baseboardColor: '#E4B07A',
    outlineColor: 'rgba(130, 88, 56, 0.22)',
    ceilingColor: 0xfffaf0,
    panelMode: true,
  },
  candy_bakery: {
    kind: 'indoor',
    stripeA: '#FFF0F4',
    stripeB: '#FDE0EA',
    upperBg: '#FFF5F8',
    trimColor: '#FFFFFF',
    accentRail: '#F89EB4',
    wainscotColor: '#D8F4EA',
    baseboardColor: '#F6B8CA',
    outlineColor: 'rgba(148, 92, 108, 0.22)',
    ceilingColor: 0xfff5f8,
  },
  rainbow_dino_interior: {
    kind: 'outdoor',
    panorama: 'playground',
    ceilingColor: 0xd0eefb,
  },
  mountain_fortress_interior: {
    kind: 'indoor',
    stripeA: '#F2DFC2',
    stripeB: '#E7D1AE',
    upperBg: '#DEC49C',
    trimColor: '#FBF2E0',
    accentRail: '#B84A42',
    wainscotColor: '#D4BC96',
    baseboardColor: '#9C7E5C',
    outlineColor: 'rgba(92, 66, 44, 0.28)',
    ceilingColor: 0xd8bd94,
    panelMode: true,
  },
  sunset_harbor_interior: {
    kind: 'outdoor',
    panorama: 'beach',
    ceilingColor: 0xfad2a8,
  },
};

export function getOrbitEnclosureTheme(roomId: RoomPlateId): OrbitEnclosureTheme {
  return ROOM_ENCLOSURE_THEMES[roomId];
}

export function isOutdoorRoom(roomId: RoomPlateId): boolean {
  return ROOM_ENCLOSURE_THEMES[roomId].kind === 'outdoor';
}

const SKYLIGHT_GLASS_ROOMS = new Set<RoomPlateId>([
  'house_greenhouse',
  'house_attic_loft',
  'house_treehouse',
  'house_beach_bungalow',
  'house_villa_bali',
  'farm_barn',
  'lighthouse_cliff',
]);

/** True for indoor rooms with glass roofs, skylights, or open-sky verandas touching the top edge */
export function isSkylightGlassRoom(roomId: RoomPlateId): boolean {
  return SKYLIGHT_GLASS_ROOMS.has(roomId);
}

export function getOrbitCeilingColor(roomId: RoomPlateId): number {
  return ROOM_ENCLOSURE_THEMES[roomId].ceilingColor;
}

function drawIndoorWall(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cfg: IndoorWallTheme,
) {
  // Note: Canvas Y=0 is TOP (v=1), Y=h is BOTTOM (v=0, floor)
  // Visible room height occupies bottom ~46% of wall texture (y = 0.54*h .. 1.0*h)
  const roomTopY = Math.round(h * 0.54);
  const railY = Math.round(h * 0.635);
  const chairRailY = Math.round(h * 0.77);
  const baseboardY = Math.round(h * 0.962);

  // Upper ceiling / continuation gradient (blends smoothly into orbitPalette.bg)
  const upperGrad = ctx.createLinearGradient(0, 0, 0, roomTopY + 40);
  upperGrad.addColorStop(0, cfg.upperBg);
  upperGrad.addColorStop(1, cfg.stripeA);
  ctx.fillStyle = upperGrad;
  ctx.fillRect(0, 0, w, roomTopY + 40);

  // Main wall field
  if (cfg.glassMullions) {
    // Sunlit conservatory glass panes with soft diagonal sky glints
    ctx.fillStyle = cfg.stripeA;
    ctx.fillRect(0, roomTopY, w, chairRailY - roomTopY);
    const cols = 10;
    const pw = w / cols;
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = c % 2 === 0 ? cfg.stripeA : cfg.stripeB;
      ctx.fillRect(c * pw, roomTopY, pw + 1, chairRailY - roomTopY);
      // Soft sunlit diagonal glass glint
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.beginPath();
      ctx.moveTo(c * pw + pw * 0.16, roomTopY + 8);
      ctx.lineTo(c * pw + pw * 0.42, roomTopY + 8);
      ctx.lineTo(c * pw + pw * 0.24, chairRailY - 8);
      ctx.lineTo(c * pw + pw * 0.06, chairRailY - 8);
      ctx.closePath();
      ctx.fill();
    }
    // White conservatory mullions
    ctx.strokeStyle = cfg.trimColor;
    ctx.lineWidth = 6;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * pw, roomTopY);
      ctx.lineTo(c * pw, chairRailY);
      ctx.stroke();
    }
    const midGlassY = Math.round((roomTopY + chairRailY) * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, midGlassY);
    ctx.lineTo(w, midGlassY);
    ctx.stroke();
  } else if (cfg.horizontalLogs) {
    // Horizontal warm timber planks / cabin logs / barn boards
    const rows = 9;
    const rh = (baseboardY - roomTopY) / rows;
    for (let r = 0; r < rows; r++) {
      const y = roomTopY + r * rh;
      ctx.fillStyle = r % 2 === 0 ? cfg.stripeA : cfg.stripeB;
      ctx.fillRect(0, y, w, rh + 1);
      // Soft wood grain wave
      ctx.strokeStyle = 'rgba(130, 74, 38, 0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y + rh * 0.45);
      ctx.bezierCurveTo(w * 0.3, y + rh * 0.35, w * 0.7, y + rh * 0.6, w, y + rh * 0.45);
      ctx.stroke();
      // Plank seam
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (cfg.tileMode) {
    const tileCols = 16;
    const tileRows = 10;
    const tw = w / tileCols;
    const th = (baseboardY - roomTopY) / tileRows;
    for (let r = 0; r < tileRows; r++) {
      for (let c = 0; c < tileCols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? cfg.stripeA : cfg.stripeB;
        ctx.fillRect(c * tw, roomTopY + r * th, tw + 1, th + 1);
      }
    }
    ctx.strokeStyle = 'rgba(110, 96, 86, 0.14)';
    ctx.lineWidth = 1.5;
    for (let c = 0; c <= tileCols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * tw, roomTopY);
      ctx.lineTo(c * tw, baseboardY);
      ctx.stroke();
    }
    for (let r = 0; r <= tileRows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, roomTopY + r * th);
      ctx.lineTo(w, roomTopY + r * th);
      ctx.stroke();
    }
  } else {
    const stripeCount = cfg.panelMode ? 12 : 24;
    const sw = w / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? cfg.stripeA : cfg.stripeB;
      ctx.fillRect(i * sw, roomTopY, sw + 1, baseboardY - roomTopY);
    }
  }

  // Optional wainscoting / lower wall paneling
  if (cfg.wainscotColor) {
    ctx.fillStyle = cfg.wainscotColor;
    ctx.fillRect(0, chairRailY, w, baseboardY - chairRailY);
    const panelCount = 12;
    const pw = w / panelCount;
    ctx.strokeStyle = cfg.outlineColor;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < panelCount; i++) {
      const px = i * pw + 10;
      const py = chairRailY + 14;
      ctx.strokeRect(px, py, pw - 20, baseboardY - chairRailY - 24);
    }
  }

  // Soft sunlit warmth gradient near floor & subtle vertical shading
  const shadeGrad = ctx.createLinearGradient(0, roomTopY, 0, baseboardY);
  shadeGrad.addColorStop(0, 'rgba(255, 250, 236, 0.14)');
  shadeGrad.addColorStop(0.75, 'rgba(255, 250, 236, 0.0)');
  shadeGrad.addColorStop(1, 'rgba(120, 82, 52, 0.08)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(0, roomTopY, w, baseboardY - roomTopY);

  // Horizontal upper molding / cornice rail
  const railH = Math.round(h * 0.018);
  ctx.fillStyle = cfg.accentRail ?? cfg.trimColor;
  ctx.fillRect(0, railY, w, railH);
  ctx.strokeStyle = cfg.outlineColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, railY);
  ctx.lineTo(w, railY);
  ctx.moveTo(0, railY + railH);
  ctx.lineTo(w, railY + railH);
  ctx.stroke();

  // Horizontal chair rail
  ctx.fillStyle = cfg.trimColor;
  ctx.fillRect(0, chairRailY, w, Math.round(h * 0.012));
  ctx.strokeStyle = 'rgba(110, 63, 45, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, chairRailY);
  ctx.lineTo(w, chairRailY);
  ctx.moveTo(0, chairRailY + Math.round(h * 0.012));
  ctx.lineTo(w, chairRailY + Math.round(h * 0.012));
  ctx.stroke();

  // Clean baseboard / skirting resting flush on floor
  ctx.fillStyle = cfg.baseboardColor;
  ctx.fillRect(0, baseboardY, w, h - baseboardY);
  ctx.strokeStyle = cfg.outlineColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, baseboardY);
  ctx.lineTo(w, baseboardY);
  ctx.stroke();
}

function drawFluffyClouds(ctx: CanvasRenderingContext2D, w: number, h: number, tint = 'rgba(255, 253, 246, 0.88)') {
  const clouds = [
    {x: 0.14, y: 0.60, rx: 86, ry: 28},
    {x: 0.21, y: 0.58, rx: 58, ry: 26},
    {x: 0.48, y: 0.55, rx: 102, ry: 30},
    {x: 0.55, y: 0.53, rx: 64, ry: 26},
    {x: 0.82, y: 0.62, rx: 94, ry: 28},
    {x: 0.88, y: 0.60, rx: 54, ry: 24},
  ];
  ctx.fillStyle = tint;
  for (const c of clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x * w, c.y * h, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOutdoorPanorama(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 'playground' | 'pool' | 'street',
) {
  const skyTop = variant === 'pool' ? '#C7EBF9' : '#CBEAF7';
  const skyMid = variant === 'pool' ? '#DEF3FC' : '#E2F4FA';
  const horizonY = Math.round(h * 0.80);
  const fenceTopY = Math.round(h * 0.875);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, skyTop);
  skyGrad.addColorStop(1, skyMid);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  drawFluffyClouds(ctx, w, h);

  ctx.fillStyle = variant === 'pool' ? '#A4D8A0' : '#A9DA8C';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 40);
  for (let x = 0; x <= w; x += 64) {
    const wave = Math.sin((x / w) * Math.PI * 6) * 18 + Math.cos((x / w) * Math.PI * 10) * 10;
    ctx.lineTo(x, horizonY - 12 + wave);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  const bushColor = variant === 'pool' ? '#8EC88A' : '#8CC970';
  ctx.fillStyle = bushColor;
  ctx.strokeStyle = 'rgba(72, 118, 62, 0.28)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const bx = (i + 0.5) * (w / 12);
    const br = 44 + (i % 3) * 14;
    ctx.beginPath();
    ctx.arc(bx, fenceTopY - 4, br, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  }

  const plankCount = 24;
  const pw = w / plankCount;
  for (let i = 0; i < plankCount; i++) {
    ctx.fillStyle =
      variant === 'pool'
        ? i % 2 === 0
          ? '#F1D4A5'
          : '#E9C893'
        : i % 2 === 0
          ? '#EBC289'
          : '#E3B67B';
    ctx.fillRect(i * pw, fenceTopY, pw + 1, h - fenceTopY);
    ctx.strokeStyle = 'rgba(128, 78, 44, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(i * pw, fenceTopY, pw, h - fenceTopY);
  }

  ctx.fillStyle = variant === 'pool' ? '#F6E0BA' : '#F2CFA0';
  ctx.fillRect(0, fenceTopY + 12, w, 10);
}

function drawBeachPanorama(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const horizonY = Math.round(h * 0.78);
  const shoreY = Math.round(h * 0.91);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#C6EAFB');
  skyGrad.addColorStop(1, '#E3F6FD');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, horizonY);

  drawFluffyClouds(ctx, w, h, 'rgba(255, 250, 236, 0.92)');

  const seaGrad = ctx.createLinearGradient(0, horizonY, 0, shoreY);
  seaGrad.addColorStop(0, '#7DD0D4');
  seaGrad.addColorStop(1, '#A4E2DF');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, w, shoreY - horizonY);

  ctx.strokeStyle = 'rgba(255, 253, 246, 0.78)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const wx = i * (w / 6) + 34;
    const wy = horizonY + 18 + (i % 2) * 16;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 42, wy - 6, wx + 84, wy + 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#F6DFB0';
  ctx.fillRect(0, shoreY, w, h - shoreY);
  ctx.fillStyle = 'rgba(255, 253, 246, 0.85)';
  ctx.fillRect(0, shoreY - 4, w, 7);
}

function drawCampMeadowPanorama(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const horizonY = Math.round(h * 0.76);
  const meadowY = Math.round(h * 0.89);

  // Crisp mountain morning sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#CBEBFA');
  skyGrad.addColorStop(1, '#E9F8FD');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  drawFluffyClouds(ctx, w, h);

  // Soft pastel blue-green distant mountain peaks
  ctx.fillStyle = '#B7DFCA';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 20);
  const peaks = [0, 0.14, 0.28, 0.44, 0.62, 0.78, 0.92, 1.0];
  const heights = [0, -54, -22, -68, -26, -58, -32, 0];
  for (let i = 0; i < peaks.length; i++) {
    ctx.lineTo(peaks[i] * w, horizonY + heights[i]);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Midground rolling meadow hill
  ctx.fillStyle = '#BCE28B';
  ctx.beginPath();
  ctx.moveTo(0, meadowY);
  for (let x = 0; x <= w; x += 64) {
    const wave = Math.sin((x / w) * Math.PI * 4) * 16;
    ctx.lineTo(x, horizonY + 26 + wave);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Stylized cartoon pine tree silhouettes along ridge
  for (let i = 0; i < 14; i++) {
    const px = (i + 0.4) * (w / 14);
    const py = meadowY - 8 - (i % 3) * 10;
    const th = 52 + (i % 3) * 16;
    ctx.fillStyle = '#B47E52';
    ctx.fillRect(px - 4, py - 8, 8, 16);
    ctx.fillStyle = i % 2 === 0 ? '#7EBD74' : '#8FC97E';
    ctx.beginPath();
    ctx.moveTo(px, py - th);
    ctx.lineTo(px - 24, py - 6);
    ctx.lineTo(px + 24, py - 6);
    ctx.closePath();
    ctx.fill();
  }

  // Sunlit meadow grass band at bottom blending seamlessly to grass floor
  ctx.fillStyle = '#C8E48A';
  ctx.fillRect(0, meadowY, w, h - meadowY);
}

function drawSakuraParkPanorama(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const horizonY = Math.round(h * 0.77);
  const pathY = Math.round(h * 0.90);

  // Soft spring pastel sky with blush horizon
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#D4EEFC');
  skyGrad.addColorStop(0.65, '#EFF7FC');
  skyGrad.addColorStop(1, '#FCECF2');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  drawFluffyClouds(ctx, w, h, 'rgba(255, 250, 252, 0.9)');

  // Gentle spring green garden hills
  ctx.fillStyle = '#B9DF9C';
  ctx.beginPath();
  ctx.moveTo(0, pathY);
  for (let x = 0; x <= w; x += 64) {
    const wave = Math.sin((x / w) * Math.PI * 5) * 14;
    ctx.lineTo(x, horizonY + 14 + wave);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Blooming pink sakura tree canopies
  for (let i = 0; i < 8; i++) {
    const tx = (i + 0.5) * (w / 8);
    const ty = pathY - 36 - (i % 2) * 14;
    ctx.fillStyle = '#B88464';
    ctx.fillRect(tx - 6, ty + 10, 12, 34);
    ctx.fillStyle = i % 2 === 0 ? '#FFD0DF' : '#FFBCCE';
    ctx.beginPath();
    ctx.arc(tx, ty, 38, 0, Math.PI * 2);
    ctx.arc(tx - 24, ty + 10, 26, 0, Math.PI * 2);
    ctx.arc(tx + 24, ty + 8, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Floating sakura petals
  ctx.fillStyle = '#FFE4EE';
  for (let i = 0; i < 24; i++) {
    const px = (i * 97 + 28) % w;
    const py = Math.round(h * 0.58) + ((i * 53) % Math.round(h * 0.30));
    ctx.beginPath();
    ctx.ellipse(px, py, 5, 3, i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Low cream stone garden curb blending into cobblestone path
  ctx.fillStyle = '#F5E8D6';
  ctx.fillRect(0, pathY, w, h - pathY);
  ctx.fillStyle = '#E6D2BC';
  ctx.fillRect(0, pathY, w, 6);
}

function drawTrainStationPanorama(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const horizonY = Math.round(h * 0.77);
  const railY = Math.round(h * 0.87);

  // Sunny hillside sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#CBEBFB');
  skyGrad.addColorStop(1, '#EBF7FD');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  drawFluffyClouds(ctx, w, h);

  // Rolling countryside hills
  ctx.fillStyle = '#B3DE98';
  ctx.beginPath();
  ctx.moveTo(0, railY);
  for (let x = 0; x <= w; x += 64) {
    const wave = Math.sin((x / w) * Math.PI * 4) * 18;
    ctx.lineTo(x, horizonY + 12 + wave);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Mint classic station canopy fascia strip near upper wall band
  const fasciaY = Math.round(h * 0.55);
  ctx.fillStyle = '#92D4C4';
  ctx.fillRect(0, fasciaY, w, 18);
  ctx.fillStyle = '#FFF7E4';
  ctx.fillRect(0, fasciaY + 18, w, 6);

  // Platform white-and-mint safety railing along bottom edge
  ctx.fillStyle = '#F7DFC0';
  ctx.fillRect(0, railY, w, h - railY);
  ctx.strokeStyle = '#7BB8AC';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, railY + 6);
  ctx.lineTo(w, railY + 6);
  ctx.moveTo(0, railY + 24);
  ctx.lineTo(w, railY + 24);
  ctx.stroke();
  for (let i = 0; i <= 16; i++) {
    const px = i * (w / 16);
    ctx.beginPath();
    ctx.moveTo(px, railY + 4);
    ctx.lineTo(px, h);
    ctx.stroke();
  }
}

function drawNightMarketPanorama(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const stallTopY = Math.round(h * 0.77);
  const groundY = Math.round(h * 0.92);

  // Pastel periwinkle twilight sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, stallTopY);
  skyGrad.addColorStop(0, '#8596CA');
  skyGrad.addColorStop(0.65, '#A3B0DE');
  skyGrad.addColorStop(1, '#D2C5DF');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Twinkling pastel golden stars
  ctx.fillStyle = '#FFF5C4';
  for (let i = 0; i < 36; i++) {
    const sx = (i * 113 + 31) % w;
    const sy = Math.round(h * 0.42) + ((i * 67) % Math.round(h * 0.30));
    const sr = i % 3 === 0 ? 3.2 : 2;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draped glowing warm paper lantern strings across sky
  const wireY = Math.round(h * 0.65);
  ctx.strokeStyle = 'rgba(92, 66, 98, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, wireY);
  for (let i = 0; i < 4; i++) {
    const x0 = i * (w / 4);
    const xm = x0 + w / 8;
    const x1 = x0 + w / 4;
    ctx.quadraticCurveTo(xm, wireY + 26, x1, wireY);
  }
  ctx.stroke();

  const lanternColors = ['#FFB97A', '#FFDF88', '#FFA498', '#FFE8A2'];
  for (let i = 0; i < 16; i++) {
    const lx = (i + 0.5) * (w / 16);
    const phase = ((i % 4) + 0.5) / 4;
    const sag = Math.sin(phase * Math.PI) * 20;
    const ly = wireY + sag + 10;
    // Soft lantern glow
    ctx.fillStyle = 'rgba(255, 232, 156, 0.28)';
    ctx.beginPath();
    ctx.arc(lx, ly, 20, 0, Math.PI * 2);
    ctx.fill();
    // Paper lantern body
    ctx.fillStyle = lanternColors[i % lanternColors.length];
    ctx.beginPath();
    ctx.ellipse(lx, ly, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pastel wooden night-market stall rooflines & striped awnings
  const stallCount = 8;
  const sw = w / stallCount;
  for (let i = 0; i < stallCount; i++) {
    const sx = i * sw;
    ctx.fillStyle = i % 2 === 0 ? '#E8B684' : '#DFAA76';
    ctx.fillRect(sx + 6, stallTopY + 18, sw - 12, groundY - stallTopY - 18);
    // Warm glowing stall window
    ctx.fillStyle = '#FFE7B2';
    ctx.fillRect(sx + 18, stallTopY + 26, sw - 36, 30);
    // Scalloped pastel awning
    ctx.fillStyle = i % 2 === 0 ? '#F79D88' : '#8AD0BE';
    ctx.fillRect(sx + 2, stallTopY, sw - 4, 20);
  }

  // Warm lantern-lit cobblestone curb
  ctx.fillStyle = '#E8CCB0';
  ctx.fillRect(0, groundY, w, h - groundY);
}

/**
 * Generates a seamless pastel cartoon side-wall / horizon extension texture tailored to every
 * single one of the 38 rooms so Orbit 3D never falls back to mismatched green walls.
 */
export function createRoomWallTexture(
  roomId: RoomPlateId,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const theme = getOrbitEnclosureTheme(roomId);
    if (theme.kind === 'outdoor') {
      switch (theme.panorama) {
        case 'playground':
          drawOutdoorPanorama(ctx, w, h, 'playground');
          break;
        case 'pool':
          drawOutdoorPanorama(ctx, w, h, 'pool');
          break;
        case 'street':
          drawOutdoorPanorama(ctx, w, h, 'street');
          break;
        case 'beach':
          drawBeachPanorama(ctx, w, h);
          break;
        case 'camp_meadow':
          drawCampMeadowPanorama(ctx, w, h);
          break;
        case 'sakura_park':
          drawSakuraParkPanorama(ctx, w, h);
          break;
        case 'train_station':
          drawTrainStationPanorama(ctx, w, h);
          break;
        case 'night_market':
          drawNightMarketPanorama(ctx, w, h);
          break;
      }
    } else {
      drawIndoorWall(ctx, w, h, theme);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}
