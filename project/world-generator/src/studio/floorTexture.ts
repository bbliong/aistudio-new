import * as THREE from 'three';
import {RoomPlateId} from './catalog';

export type FloorStyleKind =
  | 'wood_planks'
  | 'pastel_tiles'
  | 'meadow_grass'
  | 'cobblestone_sakura'
  | 'cobblestone_night'
  | 'station_platform'
  | 'tatami_mats'
  | 'terrazzo'
  | 'beach_sand'
  | 'street_asphalt'
  | 'garage_sandstone';

export function getRoomFloorKind(roomId: RoomPlateId): FloorStyleKind {
  switch (roomId) {
    case 'playground_sunny':
    case 'camp_meadow':
      return 'meadow_grass';
    case 'botanical_park':
      return 'cobblestone_sakura';
    case 'night_market':
      return 'cobblestone_night';
    case 'station_train':
      return 'station_platform';
    case 'house_tatami':
      return 'tatami_mats';
    case 'supermarket_mart':
      return 'terrazzo';
    case 'beach_pier':
      return 'beach_sand';
    case 'city_street':
      return 'street_asphalt';
    case 'fire_station':
    case 'mountain_fortress_interior':
      return 'garage_sandstone';
    case 'bathroom_pastel':
    case 'bakery_cafe':
    case 'pool_sunny':
    case 'house_grandma':
    case 'house_villa_bali':
    case 'house_greenhouse':
    case 'clinic_vet':
    case 'ice_cream_parlor':
    case 'museum_dino':
    case 'candy_bakery':
    case 'space_planetarium':
    case 'amusement_park':
    case 'rainbow_dino_interior':
      return 'pastel_tiles';
    default:
      return 'wood_planks';
  }
}

function drawWoodPlanks(
  ctx: CanvasRenderingContext2D,
  size: number,
  baseColors: [string, string, string],
  lineColor: string,
  grainColor: string,
) {
  const plankCount = 8;
  const plankH = size / plankCount;

  for (let row = 0; row < plankCount; row++) {
    ctx.fillStyle = baseColors[row % baseColors.length];
    ctx.fillRect(0, row * plankH, size, plankH + 1);

    ctx.strokeStyle = grainColor;
    ctx.lineWidth = 2;
    for (let g = 0; g < 3; g++) {
      const y = row * plankH + plankH * (0.24 + g * 0.26);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        size * 0.33,
        y + (g % 2 === 0 ? 3 : -3),
        size * 0.66,
        y + (g % 2 === 0 ? -2 : 2),
        size,
        y,
      );
      ctx.stroke();
    }

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, row * plankH);
    ctx.lineTo(size, row * plankH);
    ctx.stroke();

    const jointX = ((row * 173 + 96) % (size - 80)) + 40;
    ctx.beginPath();
    ctx.moveTo(jointX, row * plankH);
    ctx.lineTo(jointX, (row + 1) * plankH);
    ctx.stroke();
  }
}

function drawPastelTiles(
  ctx: CanvasRenderingContext2D,
  size: number,
  tileA: string,
  tileB: string,
  groutColor: string,
) {
  const cols = 6;
  const step = size / cols;
  for (let r = 0; r < cols; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? tileA : tileB;
      ctx.fillRect(c * step, r * step, step + 1, step + 1);
    }
  }
  ctx.strokeStyle = groutColor;
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= cols; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
}

function drawMeadowGrass(ctx: CanvasRenderingContext2D, size: number) {
  ctx.fillStyle = '#C4E28A';
  ctx.fillRect(0, 0, size, size);

  const patches = [
    {x: 90, y: 110, rx: 72, ry: 44, color: 'rgba(218, 240, 158, 0.55)'},
    {x: 340, y: 140, rx: 90, ry: 52, color: 'rgba(164, 206, 108, 0.35)'},
    {x: 210, y: 340, rx: 96, ry: 56, color: 'rgba(218, 240, 158, 0.5)'},
    {x: 420, y: 400, rx: 68, ry: 42, color: 'rgba(164, 206, 108, 0.32)'},
  ];
  for (const p of patches) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(104, 150, 68, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const gx = ((i * 113 + 37) % (size - 40)) + 20;
    const gy = ((i * 197 + 53) % (size - 40)) + 20;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 5, gy - 10);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 1, gy - 12);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 6, gy - 9);
    ctx.stroke();

    if (i % 4 === 0) {
      ctx.fillStyle = '#FFF5B8';
      ctx.beginPath();
      ctx.arc(gx + 14, gy - 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCobblestoneFloor(
  ctx: CanvasRenderingContext2D,
  size: number,
  bg: string,
  stoneColors: [string, string, string],
  grout: string,
  petals?: boolean,
) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 6;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset + 4;
      const y = r * rh + 4;
      const w = cw - 8;
      const h = rh - 8;
      ctx.fillStyle = stoneColors[(r * 3 + c + 6) % stoneColors.length];
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();
      ctx.strokeStyle = grout;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  if (petals) {
    for (let i = 0; i < 28; i++) {
      const px = (i * 107 + 23) % size;
      const py = (i * 163 + 41) % size;
      ctx.fillStyle = i % 2 === 0 ? '#FFD0E0' : '#FFE8F0';
      ctx.beginPath();
      ctx.ellipse(px, py, 6, 3.5, (i % 6) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTatamiMatFloor(ctx: CanvasRenderingContext2D, size: number) {
  ctx.fillStyle = '#E8E2B8';
  ctx.fillRect(0, 0, size, size);

  // Subtle woven rush texture lines
  ctx.strokeStyle = 'rgba(154, 152, 102, 0.22)';
  ctx.lineWidth = 1.5;
  for (let y = 4; y < size; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  // Classic sage-emerald brocade borders dividing tatami rectangles
  const half = size / 2;
  ctx.fillStyle = '#89B896';
  ctx.fillRect(0, 0, size, 12);
  ctx.fillRect(0, half - 6, size, 12);
  ctx.fillRect(0, 0, 12, size);
  ctx.fillRect(half - 6, 0, 12, half);
  ctx.fillRect(size - 12, half, 12, half);
}

function drawStationPlatformFloor(ctx: CanvasRenderingContext2D, size: number) {
  drawPastelTiles(ctx, size, '#F7E3C6', '#EFE0C6', 'rgba(148, 114, 78, 0.20)');
  // Cheerful yellow platform tactile safety band
  ctx.fillStyle = 'rgba(252, 218, 112, 0.72)';
  ctx.fillRect(0, size * 0.44, size, 24);
  ctx.strokeStyle = 'rgba(176, 134, 52, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.44);
  ctx.lineTo(size, size * 0.44);
  ctx.moveTo(0, size * 0.44 + 24);
  ctx.lineTo(size, size * 0.44 + 24);
  ctx.stroke();
}

function drawStreetAsphaltFloor(ctx: CanvasRenderingContext2D, size: number) {
  ctx.fillStyle = '#99ADC2';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(255, 250, 240, 0.08)';
  for (let i = 0; i < 18; i++) {
    const x = (i * 137 + 29) % size;
    const y = (i * 97 + 41) % size;
    ctx.fillRect(x, y, 42, 14);
  }

  ctx.fillStyle = 'rgba(255, 246, 224, 0.65)';
  ctx.fillRect(0, size * 0.48, size * 0.36, 12);
  ctx.fillRect(size * 0.56, size * 0.48, size * 0.36, 12);
}

function drawGarageSandstoneFloor(ctx: CanvasRenderingContext2D, size: number) {
  ctx.fillStyle = '#E8C59B';
  ctx.fillRect(0, 0, size, size);

  const step = size / 4;
  ctx.strokeStyle = 'rgba(138, 92, 56, 0.16)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= 4; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(253, 224, 115, 0.45)';
  ctx.fillRect(0, size - 22, size, 12);
}

function drawTerrazzoFloor(ctx: CanvasRenderingContext2D, size: number) {
  ctx.fillStyle = '#F3E7CE';
  ctx.fillRect(0, 0, size, size);

  const step = size / 4;
  ctx.strokeStyle = 'rgba(148, 122, 86, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const colors = ['#D7A87A', '#9FC8AF', '#E9B98A', '#C8A586'];
  for (let i = 0; i < 64; i++) {
    const x = (i * 89 + 23) % size;
    const y = (i * 151 + 37) % size;
    const rx = 3 + (i % 4);
    const ry = 2 + ((i + 1) % 3);
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBeachSandFloor(ctx: CanvasRenderingContext2D, size: number) {
  ctx.fillStyle = '#F6DFB0';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(204, 164, 102, 0.24)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 8; row++) {
    const y = row * (size / 8) + 28;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.32, y + 10, size * 0.68, y - 10, size, y);
    ctx.stroke();
  }

  for (let i = 0; i < 42; i++) {
    const x = (i * 127 + 19) % size;
    const y = (i * 179 + 43) % size;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(255, 250, 236, 0.55)' : 'rgba(188, 144, 86, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 3.2 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Generates a tileable painted CanvasTexture for the 3D Orbit/High-Angle/Top-Down floor
 * tailored to every single one of the 38 locations.
 */
export function createRoomFloorTexture(
  roomId: RoomPlateId,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    switch (roomId) {
      case 'bathroom_pastel':
        drawPastelTiles(ctx, size, '#F5E2CC', '#EFE8DA', 'rgba(130, 104, 88, 0.22)');
        break;
      case 'bakery_cafe':
        drawPastelTiles(ctx, size, '#FFF4E0', '#F3C09E', 'rgba(146, 94, 62, 0.20)');
        break;
      case 'supermarket_mart':
        drawTerrazzoFloor(ctx, size);
        break;
      case 'beach_pier':
        drawBeachSandFloor(ctx, size);
        break;
      case 'pool_sunny':
        drawPastelTiles(ctx, size, '#F7DFB2', '#F2D49E', 'rgba(158, 114, 72, 0.24)');
        break;
      case 'playground_sunny':
      case 'camp_meadow':
        drawMeadowGrass(ctx, size);
        break;
      case 'botanical_park':
        drawCobblestoneFloor(
          ctx,
          size,
          '#E7D4BC',
          ['#F8ECDC', '#F2E0C8', '#FAF2E4'],
          'rgba(154, 122, 92, 0.24)',
          true,
        );
        break;
      case 'night_market':
        drawCobblestoneFloor(
          ctx,
          size,
          '#C9AC96',
          ['#E8CCB0', '#DFC0A4', '#EFD7BE'],
          'rgba(110, 78, 66, 0.26)',
          false,
        );
        break;
      case 'station_train':
        drawStationPlatformFloor(ctx, size);
        break;
      case 'house_tatami':
        drawTatamiMatFloor(ctx, size);
        break;
      case 'house_grandma':
        drawPastelTiles(ctx, size, '#FAF0DC', '#EAD6B4', 'rgba(134, 96, 62, 0.22)');
        break;
      case 'house_villa_bali':
        drawPastelTiles(ctx, size, '#FAF0DE', '#EFE0C6', 'rgba(146, 122, 92, 0.18)');
        break;
      case 'house_greenhouse':
        drawPastelTiles(ctx, size, '#FDECD8', '#F2CBB0', 'rgba(148, 98, 68, 0.22)');
        break;
      case 'clinic_vet':
        drawPastelTiles(ctx, size, '#FFFCF4', '#DFF4EA', 'rgba(92, 134, 120, 0.18)');
        break;
      case 'ice_cream_parlor':
      case 'candy_bakery':
        drawPastelTiles(ctx, size, '#FFF9F2', '#FCD8E2', 'rgba(162, 106, 120, 0.20)');
        break;
      case 'space_planetarium':
        drawPastelTiles(ctx, size, '#6E79AC', '#616C9E', 'rgba(246, 223, 154, 0.16)');
        break;
      case 'amusement_park':
        drawPastelTiles(ctx, size, '#FAECD2', '#F2DFBE', 'rgba(154, 114, 78, 0.18)');
        break;
      case 'museum_dino':
        drawPastelTiles(ctx, size, '#FFF7EC', '#F6D3B6', 'rgba(146, 102, 72, 0.20)');
        break;
      case 'city_street':
        drawStreetAsphaltFloor(ctx, size);
        break;
      case 'fire_station':
        drawGarageSandstoneFloor(ctx, size);
        break;
      case 'police_station':
        drawWoodPlanks(ctx, size, ['#F0C68A', '#E8BB7D', '#F4CE97'], 'rgba(128, 78, 44, 0.22)', 'rgba(164, 104, 56, 0.12)');
        break;
      case 'library_bookshop':
      case 'house_cabin_pine':
      case 'music_studio':
        drawWoodPlanks(ctx, size, ['#EBB976', '#E3AE68', '#F0C284'], 'rgba(124, 72, 38, 0.24)', 'rgba(158, 96, 52, 0.13)');
        break;
      case 'school_classroom':
      case 'house_treehouse':
      case 'farm_barn':
        drawWoodPlanks(ctx, size, ['#F2C276', '#EBB96B', '#F5CA82'], 'rgba(128, 78, 44, 0.22)', 'rgba(164, 104, 56, 0.13)');
        break;
      case 'house_beach_bungalow':
      case 'lighthouse_cliff':
        drawWoodPlanks(ctx, size, ['#F2D6B0', '#E8C9A0', '#F6DEC0'], 'rgba(134, 100, 68, 0.20)', 'rgba(168, 128, 86, 0.12)');
        break;
      case 'house_attic_loft':
      case 'toy_workshop':
      case 'playroom_toys':
      case 'pet_shop':
      case 'art_atelier':
        drawWoodPlanks(ctx, size, ['#F3C992', '#EBBE84', '#F6D2A0'], 'rgba(126, 80, 48, 0.20)', 'rgba(160, 108, 66, 0.12)');
        break;
      case 'cinema_retro':
        drawWoodPlanks(ctx, size, ['#F3BF82', '#EBB474', '#F6C992'], 'rgba(132, 74, 54, 0.22)', 'rgba(166, 98, 68, 0.13)');
        break;
      case 'hospital_room':
        drawWoodPlanks(ctx, size, ['#F4DBA8', '#EED29C', '#F7E2B4'], 'rgba(132, 96, 62, 0.16)', 'rgba(166, 124, 78, 0.10)');
        break;
      case 'living_sofa':
      case 'living_stairs':
        drawWoodPlanks(ctx, size, ['#F5C480', '#EFBA72', '#F8CC8E'], 'rgba(128, 76, 48, 0.20)', 'rgba(164, 104, 58, 0.12)');
        break;
      case 'bedroom_cozy':
        drawWoodPlanks(ctx, size, ['#F2C582', '#EDBE78', '#F5CC8B'], 'rgba(128, 76, 46, 0.20)', 'rgba(168, 108, 62, 0.12)');
        break;
      case 'naoki_bedroom':
        // Warm golden honey-oak wood planks matching Kamar Naoki's 2D storybook plates
        drawWoodPlanks(ctx, size, ['#EBB474', '#E3A967', '#F0BE82'], 'rgba(128, 78, 44, 0.28)', 'rgba(166, 102, 54, 0.15)');
        break;
      case 'kitchen_sunny':
        drawWoodPlanks(ctx, size, ['#ECC082', '#E6B777', '#F0C78C'], 'rgba(122, 74, 44, 0.22)', 'rgba(154, 98, 56, 0.13)');
        break;
      case 'gym_pastel':
        drawWoodPlanks(ctx, size, ['#EED5A1', '#E8CB92', '#F2DBAB'], 'rgba(126, 88, 52, 0.18)', 'rgba(156, 112, 68, 0.11)');
        break;
      case 'studio_sunlit':
      default:
        drawWoodPlanks(ctx, size, ['#F5CB84', '#F0C379', '#F8D18E'], 'rgba(128, 76, 48, 0.20)', 'rgba(164, 104, 58, 0.12)');
        break;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 14);
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Radial 360° outdoor ground disc texture (`1024×1024`) crafted specifically for Ruang 360°
 * so street scenes feature a wide warm-cream tiled sidewalk + raised stone curb right under
 * every building storefront (never giant stretched asphalt dashes crashing into doors!),
 * while parks, beaches, and night markets transition naturally into their 360° horizons.
 */
export function createPanoramaOutdoorGroundTexture(
  roomId: RoomPlateId,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    if (roomId === 'city_street') {
      // Base: warm sunlit cream sidewalk stones around the entire building perimeter
      ctx.fillStyle = '#EFE3CF';
      ctx.fillRect(0, 0, size, size);

      // Subtle storybook sidewalk paving grid
      ctx.strokeStyle = 'rgba(154, 126, 98, 0.22)';
      ctx.lineWidth = 2;
      const tile = 48;
      for (let x = 0; x <= size; x += tile) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
      for (let y = 0; y <= size; y += tile) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }

      // Soft warm contact shadow right under the outer storefront facades (r = 0.88..1.0)
      const wallShadow = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R);
      wallShadow.addColorStop(0, 'rgba(136, 102, 74, 0)');
      wallShadow.addColorStop(1, 'rgba(136, 102, 74, 0.20)');
      ctx.fillStyle = wallShadow;
      ctx.fillRect(0, 0, size, size);

      // Raised pastel stone curb ring separating sidewalk from town-square road
      const curbR = R * 0.72;
      ctx.fillStyle = '#DFCBB2';
      ctx.beginPath();
      ctx.arc(cx, cy, curbR + 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 100, 74, 0.38)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner town-square pastel slate-blue cartoon asphalt plaza
      ctx.fillStyle = '#BAC6D4';
      ctx.beginPath();
      ctx.arc(cx, cy, curbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(116, 128, 146, 0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Gentle storybook asphalt pebble grain
      ctx.fillStyle = 'rgba(246, 248, 252, 0.16)';
      for (let i = 0; i < 420; i++) {
        const ang = (i * 2.39996) % (Math.PI * 2);
        const rad = Math.sqrt((i + 0.5) / 420) * (curbR - 14);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle dashed white roundabout lane ring inside the road (never touches buildings!)
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 252, 240, 0.65)';
      ctx.lineWidth = 7;
      ctx.setLineDash([28, 24]);
      ctx.beginPath();
      ctx.arc(cx, cy, curbR * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Four neat pastel pedestrian crosswalk bands radiating cleanly toward the 4 sidewalks
      ctx.fillStyle = 'rgba(255, 251, 242, 0.72)';
      for (let q = 0; q < 4; q++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(q * Math.PI * 0.5);
        for (let s = -2; s <= 2; s++) {
          ctx.beginPath();
          ctx.roundRect(s * 18 - 5, curbR - 58, 10, 44, 3);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (
      roomId === 'playground_sunny' ||
      roomId === 'camp_meadow' ||
      roomId === 'farm_barn'
    ) {
      // Soft lush sage-mint meadow around outer perimeter blending seamlessly into horizon trees
      ctx.fillStyle = '#B8DF9F';
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 320; i++) {
        const ang = (i * 2.39996) % (Math.PI * 2);
        const rad = Math.sqrt((i + 0.5) / 320) * R * 0.96;
        const gx = cx + Math.cos(ang) * rad;
        const gy = cy + Math.sin(ang) * rad;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(154, 206, 128, 0.45)' : 'rgba(208, 236, 168, 0.45)';
        ctx.beginPath();
        ctx.ellipse(gx, gy, 14, 7, ang, 0, Math.PI * 2);
        ctx.fill();
      }

      // Warm sunlit sandy park clearing in the center where Popo & props stand
      const clearGrad = ctx.createRadialGradient(cx, cy, R * 0.25, cx, cy, R * 0.68);
      clearGrad.addColorStop(0, '#F5E5BF');
      clearGrad.addColorStop(0.7, '#F0DDB4');
      clearGrad.addColorStop(1, 'rgba(184, 223, 159, 0)');
      ctx.fillStyle = clearGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2);
      ctx.fill();
    } else if (roomId === 'amusement_park' || roomId === 'botanical_park') {
      // Outer manicured meadow ring matching park horizon foliage
      ctx.fillStyle = '#BBE0A4';
      ctx.fillRect(0, 0, size, size);

      // Wide warm cream storybook park plaza promenade
      const plazaR = R * 0.80;
      ctx.fillStyle = '#F6E8CE';
      ctx.beginPath();
      ctx.arc(cx, cy, plazaR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(154, 122, 92, 0.34)';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Concentric pastel cobblestone rings
      ctx.strokeStyle = 'rgba(154, 122, 92, 0.18)';
      ctx.lineWidth = 2;
      for (let rr = 64; rr < plazaR; rr += 56) {
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 64, cy + Math.sin(ang) * 64);
        ctx.lineTo(cx + Math.cos(ang) * plazaR, cy + Math.sin(ang) * plazaR);
        ctx.stroke();
      }
    } else if (roomId === 'beach_pier' || roomId === 'lighthouse_cliff') {
      // Warm sunlit golden storybook sand
      ctx.fillStyle = '#F6E3B8';
      ctx.fillRect(0, 0, size, size);
      const sandGrad = ctx.createRadialGradient(cx, cy, R * 0.15, cx, cy, R);
      sandGrad.addColorStop(0, '#FBECC8');
      sandGrad.addColorStop(0.75, '#F4DDA9');
      sandGrad.addColorStop(1, '#EAD09B');
      ctx.fillStyle = sandGrad;
      ctx.fillRect(0, 0, size, size);

      // Gentle sand ripples
      ctx.strokeStyle = 'rgba(196, 152, 98, 0.20)';
      ctx.lineWidth = 3;
      for (let rr = 70; rr < R; rr += 68) {
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (roomId === 'pool_sunny') {
      // Sunlit sandstone pool deck tiles
      drawPastelTiles(ctx, size, '#F7DFB2', '#F1D49E', 'rgba(158, 114, 72, 0.20)');
      const edgeGrad = ctx.createRadialGradient(cx, cy, R * 0.78, cx, cy, R);
      edgeGrad.addColorStop(0, 'rgba(164, 120, 74, 0)');
      edgeGrad.addColorStop(1, 'rgba(164, 120, 74, 0.14)');
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, 0, size, size);
    } else if (roomId === 'station_train') {
      // Warm station platform paving + subtle tactile safety ring near platform edge
      drawPastelTiles(ctx, size, '#EFE4D2', '#E8DAC4', 'rgba(140, 114, 88, 0.20)');
      ctx.strokeStyle = '#F4D47A';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.84, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Night market or other outdoor plaza: warm lantern-lit cobblestone square
      drawCobblestoneFloor(
        ctx,
        size,
        '#C9AC96',
        ['#E8CCB0', '#DFC0A4', '#EFD7BE'],
        'rgba(110, 78, 66, 0.22)',
        false,
      );
      const curbGrad = ctx.createRadialGradient(cx, cy, R * 0.80, cx, cy, R);
      curbGrad.addColorStop(0, 'rgba(98, 68, 56, 0)');
      curbGrad.addColorStop(1, 'rgba(98, 68, 56, 0.22)');
      ctx.fillStyle = curbGrad;
      ctx.fillRect(0, 0, size, size);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function drawNaokiCloudStarRug(ctx: CanvasRenderingContext2D, size: number) {
  const rx = Math.round(size * 0.16);
  const ry = Math.round(size * 0.17);
  const rw = size - rx * 2;
  const rh = size - ry * 2;

  ctx.save();
  // Soft warm shadow beneath rug edge on honey-oak planks
  ctx.fillStyle = 'rgba(126, 78, 42, 0.18)';
  ctx.beginPath();
  ctx.roundRect(rx + 6, ry + 8, rw, rh, 22);
  ctx.fill();

  // Warm cream woven play-rug base
  ctx.fillStyle = '#FAF2DE';
  ctx.strokeStyle = '#8F6244';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 20);
  ctx.fill();
  ctx.stroke();

  // Soft inner stitched trim border
  ctx.strokeStyle = 'rgba(154, 114, 80, 0.28)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.roundRect(rx + 14, ry + 14, rw - 28, rh - 28, 12);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle woven cream fleece dots
  ctx.fillStyle = 'rgba(196, 168, 128, 0.18)';
  for (let i = 0; i < 160; i++) {
    const px = rx + 24 + ((i * 97 + 19) % (rw - 48));
    const py = ry + 24 + ((i * 139 + 37) % (rh - 48));
    ctx.fillRect(px, py, 3, 2);
  }

  const drawCloud = (cx: number, cy: number, s: number, fill: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = fill;
    ctx.strokeStyle = 'rgba(143, 98, 68, 0.36)';
    ctx.lineWidth = 2.2 / s;
    ctx.beginPath();
    ctx.arc(-20, 4, 14, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(-6, -8, 18, Math.PI, Math.PI * 1.95);
    ctx.arc(14, -4, 15, Math.PI * 1.15, Math.PI * 0.05);
    ctx.arc(24, 5, 13, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const drawStar = (cx: number, cy: number, r: number, fill: string, rot = 0) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.strokeStyle = 'rgba(143, 98, 68, 0.32)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.48;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const drawMiniRainbow = (cx: number, cy: number, s: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    const arcs: Array<[number, string]> = [
      [26, '#F2A99D'],
      [20, '#F6DD8C'],
      [14, '#B5D7EB'],
    ];
    ctx.lineCap = 'round';
    for (const [rad, col] of arcs) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 6, rad, Math.PI, 0);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Scattered pastel clouds matching Kamar Naoki's landscape rug
  const clouds: Array<[number, number, number, string]> = [
    [0.27, 0.28, 1.05, '#BED8EA'],
    [0.52, 0.25, 1.15, '#FFFDF6'],
    [0.74, 0.32, 0.95, '#C6DFB8'],
    [0.34, 0.50, 1.10, '#FFFDF6'],
    [0.66, 0.52, 1.05, '#BED8EA'],
    [0.28, 0.72, 1.00, '#C6DFB8'],
    [0.54, 0.75, 1.15, '#FFFDF6'],
    [0.73, 0.70, 0.96, '#BED8EA'],
  ];
  for (const [u, v, s, col] of clouds) {
    drawCloud(u * size, v * size, s, col);
  }

  // Scattered pastel butter-yellow & sage stars
  const stars: Array<[number, number, number, string, number]> = [
    [0.40, 0.27, 17, '#F5DC89', 0.15],
    [0.64, 0.26, 15, '#F5DC89', -0.2],
    [0.24, 0.44, 16, '#F5DC89', 0.3],
    [0.50, 0.42, 18, '#C8DFB4', -0.1],
    [0.76, 0.48, 16, '#F5DC89', 0.25],
    [0.44, 0.62, 17, '#F5DC89', -0.18],
    [0.62, 0.65, 15, '#F3B6AE', 0.22],
    [0.38, 0.76, 16, '#C8DFB4', 0.1],
    [0.68, 0.77, 17, '#F5DC89', -0.25],
  ];
  for (const [u, v, r, col, rot] of stars) {
    drawStar(u * size, v * size, r, col, rot);
  }

  // Cute pastel mini rainbow accents
  drawMiniRainbow(0.27 * size, 0.58 * size, 0.92);
  drawMiniRainbow(0.70 * size, 0.39 * size, 0.88);
  drawMiniRainbow(0.51 * size, 0.60 * size, 0.96);

  ctx.restore();
}

/**
 * Indoor 360° room floor texture (`1024×1024`) tiled at true storybook scale across the 9.6m room
 * with a soft warm perimeter contact ambient-occlusion border so the floor locks seamlessly
 * against all 4 room walls and baseboards.
 */
export function createPanoramaIndoorFloorTexture(
  roomId: RoomPlateId,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const baseTex = createRoomFloorTexture(roomId, 1);
  const baseCanvas = baseTex.image as HTMLCanvasElement;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx && baseCanvas) {
    // Tile 2x2 at crisp architectural scale across the 9.6m interior floor
    const half = size / 2;
    ctx.drawImage(baseCanvas, 0, 0, half, half);
    ctx.drawImage(baseCanvas, half, 0, half, half);
    ctx.drawImage(baseCanvas, 0, half, half, half);
    ctx.drawImage(baseCanvas, half, half, half, half);

    // Subtle warm contact shadow hugging all 4 walls so floor & baseboard anchor naturally
    const border = 44;
    const drawEdgeShade = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      rx: number,
      ry: number,
      rw: number,
      rh: number,
    ) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(110, 74, 46, 0.16)');
      g.addColorStop(1, 'rgba(110, 74, 46, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx, ry, rw, rh);
    };
    drawEdgeShade(0, 0, 0, border, 0, 0, size, border);
    drawEdgeShade(0, size, 0, size - border, 0, size - border, size, border);
    drawEdgeShade(0, 0, border, 0, 0, 0, border, size);
    drawEdgeShade(size, 0, size - border, 0, size - border, 0, border, size);

    if (roomId === 'naoki_bedroom') {
      drawNaokiCloudStarRug(ctx, size);
    }
  }
  baseTex.dispose();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

