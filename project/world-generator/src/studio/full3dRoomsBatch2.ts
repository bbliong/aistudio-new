import * as THREE from 'three';
import {
  createFull3DRoomContext,
  createProceduralCanvas,
  createWindowGlassSheenTexture,
  Full3DFootprintRect,
  Full3DRoomBounds,
  Full3DRoomHandle,
  makeCanvasTexture,
  mulberry32,
} from './full3dStorybookCore';
import {
  buildCeilingPendantLamp,
  buildClassroomArtEasel,
  buildClassroomReadingNook,
  buildDetailedOfficeWorkstation,
  buildDetailedStudentDeskSet,
  buildDetailedTeacherDeskSet,
  buildEducationalWallPoster,
} from './full3dDetailedProps';

/* ========================================================================== *
 * Exact 2.5D-matched Palettes (sampled from clean room plates)
 * ========================================================================== */

export const FULL3D_LIVING_SOFA_25D_PALETTE = {
  upperWallPeach: 0xfce6c2,
  wainscotCream: 0xfbf4d8,
  dadoTrimOak: 0xf2c68c,
  floorApricot: 0xf7bb72,
  archOak: 0xeba868,
  armchairCream: 0xfce9c6,
  rugMint: 0xbde6d8,
  rugPink: 0xf9c8cc,
  rugYellow: 0xfbe8a4,
  lampBlush: 0xf8b9b4,
  couchSage: 0x9cd4c8,
  woodInk: 0x9c6036,
} as const;

export const FULL3D_SCHOOL_25D_PALETTE = {
  upperWallButter: 0xf7eab2,
  lowerWallSage: 0xcde0b6,
  trimCream: 0xfbf5e6,
  floorHoney: 0xf2b268,
  chalkboardGreen: 0x3b604e,
  chalkboardFrame: 0x9f6b48,
  cubbyOak: 0xe6ad72,
  hallwayPeach: 0xf6d8b4,
  welcomeMatYellow: 0xe7d882,
  clockRimBlue: 0xaac4cc,
  woodInk: 0x8a5836,
} as const;

export const FULL3D_HOSPITAL_25D_PALETTE = {
  upperWallAqua: 0xc4ece2,
  wainscotCream: 0xfaf4df,
  floorMaple: 0xf6c788,
  curtainButter: 0xfbe696,
  frameCoral: 0xf19478,
  bedMint: 0xace0d4,
  bedBlanketYellow: 0xfbe7a0,
  crossCoral: 0xee8572,
  monitorTeal: 0x7bc8be,
  woodInk: 0x96603b,
} as const;

/* ========================================================================== *
 * Pure Bounds & Furniture Footprints (camera safety + spawn clearance)
 * ========================================================================== */

export function computeFull3DLivingSofaBounds(floorY: number): Full3DRoomBounds {
  const width = 10.0;
  const depth = 10.0;
  const height = 4.55;
  return {
    width,
    depth,
    height,
    halfW: width * 0.5,
    halfD: depth * 0.5,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 3.75,
    minDistance: 1.65,
    maxDistance: 4.25,
    targetY: floorY + 1.1,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DLivingSofaFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'armchair_left', minX: -4.4, maxX: -2.45, minZ: -4.55, maxZ: -2.75},
    {id: 'lamp_stool_right', minX: 3.35, maxX: 4.65, minZ: -4.55, maxZ: -3.25},
    {id: 'family_couch_south', minX: -1.95, maxX: 1.95, minZ: 3.15, maxZ: 4.65},
    {id: 'window_bench_west', minX: -4.92, maxX: -3.85, minZ: -2.35, maxZ: 0.95},
    {id: 'side_console_south', minX: 2.65, maxX: 4.35, minZ: 3.75, maxZ: 4.78},
  ];
}

export function computeFull3DSchoolBounds(floorY: number): Full3DRoomBounds {
  const width = 10.4;
  const depth = 10.0;
  const height = 4.6;
  return {
    width,
    depth,
    height,
    halfW: width * 0.5,
    halfD: depth * 0.5,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 48,
    defaultRadius: 3.85,
    minDistance: 1.65,
    maxDistance: 4.3,
    targetY: floorY + 1.12,
    cameraY: floorY + 1.5,
  };
}

export function getFull3DSchoolFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'cubby_left', minX: -2.45, maxX: -0.25, minZ: -4.92, maxZ: -4.15},
    {id: 'cubby_right', minX: -0.05, maxX: 2.15, minZ: -4.92, maxZ: -4.15},
    {id: 'teacher_desk_nw', minX: -4.45, maxX: -2.25, minZ: -4.15, maxZ: -2.65},
    {id: 'art_easel_ne', minX: 2.95, maxX: 4.15, minZ: -4.75, maxZ: -3.55},
    {id: 'desk_wing_west', minX: -4.35, maxX: -1.60, minZ: -1.50, maxZ: 1.65},
    {id: 'desk_wing_east', minX: 1.60, maxX: 4.35, minZ: -1.50, maxZ: 1.65},
    {id: 'reading_nook_sw', minX: -4.65, maxX: -2.35, minZ: 2.35, maxZ: 4.15},
    {id: 'science_corner_se', minX: 2.35, maxX: 4.65, minZ: 2.35, maxZ: 4.15},
    {id: 'lockers_south', minX: -2.65, maxX: 2.65, minZ: 4.25, maxZ: 4.95},
  ];
}

export function computeFull3DHospitalBounds(floorY: number): Full3DRoomBounds {
  const width = 9.8;
  const depth = 9.8;
  const height = 4.45;
  return {
    width,
    depth,
    height,
    halfW: width * 0.5,
    halfD: depth * 0.5,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 3.65,
    minDistance: 1.6,
    maxDistance: 4.15,
    targetY: floorY + 1.08,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DHospitalFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'hospital_bed', minX: -1.65, maxX: 0.95, minZ: -4.55, maxZ: -2.35},
    {id: 'bedside_cart', minX: -2.95, maxX: -1.85, minZ: -4.55, maxZ: -3.55},
    {id: 'vital_monitor', minX: 1.55, maxX: 2.65, minZ: -4.55, maxZ: -3.55},
    {id: 'doctor_desk_east', minX: 2.55, maxX: 4.45, minZ: -2.15, maxZ: -0.35},
    {id: 'med_trolley_west', minX: -4.45, maxX: -3.15, minZ: -2.15, maxZ: -1.15},
    {id: 'toy_corner_west', minX: -4.45, maxX: -2.35, minZ: 0.75, maxZ: 2.35},
    {id: 'sink_station_east', minX: 3.75, maxX: 4.82, minZ: 0.55, maxZ: 2.25},
    {id: 'visitor_sofa_south', minX: 0.55, maxX: 3.15, minZ: 3.45, maxZ: 4.72},
  ];
}

/* ========================================================================== *
 * Procedural Storybook Canvas Textures for Batch 2 Rooms
 * ========================================================================== */

function createPlankFloorTex(
  anisotropy: number,
  baseHex: string,
  planks: string[],
  seamHex: string,
  seed: number,
  repeatX = 3.4,
  repeatY = 3.4,
): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(seed);
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, W, H);
    const rows = 8;
    const rowH = H / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 128;
      for (let c = -1; c < 4; c++) {
        const x = c * 170 + offset;
        ctx.fillStyle = planks[Math.floor(rand() * planks.length)];
        ctx.fillRect(x, y, 169, rowH - 1.8);
        ctx.strokeStyle = 'rgba(196, 128, 66, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 14, y + rowH * 0.46);
        ctx.lineTo(x + 148, y + rowH * 0.49);
        ctx.stroke();
        ctx.fillStyle = seamHex;
        ctx.fillRect(x + 168.2, y, 1.8, rowH);
      }
      ctx.fillStyle = seamHex;
      ctx.fillRect(0, y + rowH - 1.8, W, 1.8);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY, anisotropy});
}

function createVerticalPanelTex(
  anisotropy: number,
  colorA: string,
  colorB: string,
  seamHex: string,
  stripes = 12,
  repeatX = 3.2,
): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const sw = W / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * sw, 0, sw, H);
      ctx.fillStyle = seamHex;
      ctx.fillRect(i * sw, 0, 2.2, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY: 1, anisotropy});
}

function createHorizontalShiplapTex(
  anisotropy: number,
  baseHex: string,
  altHex: string,
  seamHex: string,
  rows = 8,
): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const rh = H / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r % 2 === 0 ? baseHex : altHex;
      ctx.fillRect(0, r * rh, W, rh);
      ctx.fillStyle = seamHex;
      ctx.fillRect(0, r * rh + rh - 2.4, W, 2.4);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.0, repeatY: 1.0, anisotropy});
}

function createLivingSofaRugTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Signature concentric pastel rings matching `living_sofa_pastel_halo`
    const rings: Array<{r: number; color: string}> = [
      {r: 0.5, color: '#bde6d8'},
      {r: 0.435, color: '#f9c8cc'},
      {r: 0.375, color: '#fbe8a4'},
      {r: 0.315, color: '#c4e6ee'},
      {r: 0.255, color: '#f9d4d2'},
      {r: 0.2, color: '#fbf4de'},
    ];
    ctx.fillStyle = '#bde6d8';
    ctx.fillRect(0, 0, S, S);
    for (const ring of rings) {
      ctx.fillStyle = ring.color;
      ctx.beginPath();
      ctx.arc(S / 2, S / 2, S * ring.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(154, 126, 98, 0.35)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createChalkboardTex(anisotropy: number): THREE.CanvasTexture {
  const W = 768;
  const H = 384;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3b604e';
    ctx.fillRect(0, 0, W, H);
    // Subtle chalk dust clouds
    const grd = ctx.createRadialGradient(W * 0.48, H * 0.52, 20, W * 0.48, H * 0.52, 340);
    grd.addColorStop(0, 'rgba(255, 255, 240, 0.08)');
    grd.addColorStop(1, 'rgba(25, 48, 36, 0.14)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    const drawStar = (cx: number, cy: number, r: number, stroke: string) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.44;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = cx + Math.cos(ang) * rad;
        const y = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    };

    // Chalk stars on left & right (matching `school_classroom_clean_plate`)
    drawStar(86, 86, 28, '#f8f2d4');
    drawStar(145, 72, 16, '#f8f2d4');
    drawStar(64, 152, 18, '#f8f2d4');
    drawStar(118, 126, 15, '#f6e7a6');
    drawStar(74, 294, 24, '#f8f2d4');
    drawStar(124, 316, 15, '#f8f2d4');

    // Cheerful chalk sun at top-right
    ctx.strokeStyle = '#fae8a2';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(656, 84, 30, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      ctx.beginPath();
      ctx.moveTo(656 + Math.cos(a) * 38, 84 + Math.sin(a) * 38);
      ctx.lineTo(656 + Math.cos(a) * 52, 84 + Math.sin(a) * 52);
      ctx.stroke();
    }
    drawStar(586, 62, 14, '#f8f2d4');
    drawStar(698, 204, 22, '#f8f2d4');
    drawStar(556, 316, 18, '#f8f2d4');

    // Playful chalk loops bottom-right
    ctx.strokeStyle = '#f2eed8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.02) {
      const x = 594 + t * 124 + Math.sin(t * Math.PI * 6) * 14;
      const y = 310 + Math.cos(t * Math.PI * 6) * 16;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createAlphabetBannerTex(anisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 160;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, W, H);
    const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
    const cardBgs = [
      '#fad4d2',
      '#d5ecc8',
      '#fce7b2',
      '#cde3f8',
      '#fad2be',
      '#d9edd4',
      '#e2d4f4',
      '#d2eed8',
      '#fce5b6',
      '#f2d0e6',
      '#d5ecc8',
      '#cde3f8',
    ];
    const textColors = [
      '#c25c54',
      '#5b8c52',
      '#c48636',
      '#4f7ea8',
      '#c66b46',
      '#4f8c66',
      '#785ea4',
      '#588c58',
      '#c07a32',
      '#a65282',
      '#5b8c52',
      '#4f7ea8',
    ];
    // Hanging string
    ctx.strokeStyle = '#9a7a5c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(16, 20);
    ctx.quadraticCurveTo(W / 2, 54, W - 16, 20);
    ctx.stroke();

    const step = (W - 64) / letters.length;
    for (let i = 0; i < letters.length; i++) {
      const cx = 32 + step * (i + 0.5);
      const t = i / (letters.length - 1);
      const sag = Math.sin(t * Math.PI) * 20;
      const cy = 78 + sag;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((t - 0.5) * -0.14);
      ctx.fillStyle = cardBgs[i];
      ctx.strokeStyle = '#9e7454';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-30, -42, 60, 84, 10);
      ctx.fill();
      ctx.stroke();
      // Mini clothespin at top
      ctx.fillStyle = '#d89b62';
      ctx.fillRect(-5, -50, 10, 14);
      ctx.fillStyle = textColors[i];
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letters[i], 0, -4);
      // Cute pastel dot doodle under letter
      ctx.fillStyle = textColors[i];
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(0, 26, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createClockFaceTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fbf7ec';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#7b8c94';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5c524a';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
      const r = S * 0.36;
      ctx.beginPath();
      ctx.arc(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r, i % 3 === 0 ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Clock hands at 10:10
    ctx.strokeStyle = '#4e4640';
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(S / 2, S / 2);
    ctx.lineTo(S / 2 - 42, S / 2 - 26);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(S / 2, S / 2);
    ctx.lineTo(S / 2 + 52, S / 2 - 34);
    ctx.stroke();
    ctx.fillStyle = '#c8725a';
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createBulletinBoardTex(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 320;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d9b58c';
    ctx.fillRect(0, 0, W, H);
    // Pinned children's drawings
    const cards = [
      {x: 24, y: 24, w: 94, h: 108, bg: '#fffaf0', pin: '#6a9ec8', accent: '#6fa8dc'},
      {x: 138, y: 20, w: 94, h: 112, bg: '#fffaf0', pin: '#6a9ec8', accent: '#f2b84b'},
      {x: 28, y: 158, w: 104, h: 120, bg: '#fffaf0', pin: '#e87e70', accent: '#82c47c'},
      {x: 148, y: 180, w: 84, h: 110, bg: '#fbf3d6', pin: '#6a9ec8', accent: '#d88ca4'},
    ];
    for (const c of cards) {
      ctx.fillStyle = c.bg;
      ctx.strokeStyle = '#b4987c';
      ctx.lineWidth = 2.5;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      // Simple stick-figure / sun doodle
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c.x + c.w * 0.5, c.y + c.h * 0.42, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(c.x + c.w * 0.5, c.y + c.h * 0.56);
      ctx.lineTo(c.x + c.w * 0.5, c.y + c.h * 0.82);
      ctx.stroke();
      ctx.fillStyle = c.pin;
      ctx.beginPath();
      ctx.arc(c.x + c.w * 0.5, c.y + 8, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createHospitalRainbowSunTex(anisotropy: number): THREE.CanvasTexture {
  const W = 384;
  const H = 288;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fbf6e8';
    ctx.fillRect(0, 0, W, H);
    const cx = W * 0.5;
    const cy = H * 0.78;
    const arcs = [
      {r: 122, c: '#f48678'},
      {r: 106, c: '#f9be72'},
      {r: 90, c: '#f9e682'},
      {r: 74, c: '#8ed6b8'},
      {r: 58, c: '#94c8f0'},
    ];
    for (const a of arcs) {
      ctx.strokeStyle = a.c;
      ctx.lineWidth = 17;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, a.r, Math.PI * 1.04, -Math.PI * 0.04);
      ctx.stroke();
    }
    // Smiling pastel sun tucked under the rainbow (matching `hospital_room_clean_plate`)
    ctx.fillStyle = '#fbd478';
    ctx.strokeStyle = '#c4864a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 38, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Sun rays
    for (let i = 1; i <= 5; i++) {
      const ang = Math.PI + (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 44, cy + 4 + Math.sin(ang) * 44);
      ctx.lineTo(cx + Math.cos(ang) * 54, cy + 4 + Math.sin(ang) * 54);
      ctx.stroke();
    }
    // Cute smiling face
    ctx.fillStyle = '#7c563a';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 12, 3.8, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy - 12, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c563a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#f6a89c';
    ctx.beginPath();
    ctx.arc(cx - 20, cy - 6, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 20, cy - 6, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createHospitalMonitorTex(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 192;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2d5a58';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(176, 236, 224, 0.22)';
    ctx.lineWidth = 1.5;
    for (let x = 24; x < W; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 24; y < H; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // Friendly pastel mint heartbeat wave
    ctx.strokeStyle = '#9ef0c8';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(12, 108);
    ctx.lineTo(66, 108);
    ctx.lineTo(82, 86);
    ctx.lineTo(96, 132);
    ctx.lineTo(114, 54);
    ctx.lineTo(132, 136);
    ctx.lineTo(148, 108);
    ctx.lineTo(244, 108);
    ctx.stroke();
    // Cute coral heart icon
    ctx.fillStyle = '#f89c8e';
    ctx.beginPath();
    ctx.arc(204, 42, 12, 0, Math.PI * 2);
    ctx.arc(222, 42, 12, 0, Math.PI * 2);
    ctx.moveTo(193, 47);
    ctx.lineTo(213, 68);
    ctx.lineTo(233, 47);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

/* ========================================================================== *
 * 1. FULL 3D FAMILY LOUNGE (`living_sofa` — Ruang Santai Keluarga, 5/44)
 * ========================================================================== */

export function buildFull3DLivingSofa(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DLivingSofaBounds(floorY);
  const P = FULL3D_LIVING_SOFA_25D_PALETTE;
  const ctx = createFull3DRoomContext(
    'full3d_living_sofa',
    floorY,
    [-2.8, 2.8, -4.6, 2.2],
    [0, 3.3, -1.2],
  );

  ctx.buildSkyAndBackyard({
    seed: 7101,
    fenceNorthZ: -9.8,
    fenceWestX: -8.8,
    treePositions: [
      {x: -1.45, z: -7.6, scale: 1.05},
      {x: 1.55, z: -7.8, scale: 1.08},
      {x: -0.2, z: -11.4, scale: 0.88},
      {x: -7.4, z: -1.2, scale: 1.1},
      {x: -7.2, z: 3.4, scale: 1.05},
    ],
  });

  const floorTex = ctx.trackTex(
    createPlankFloorTex(
      maxAnisotropy,
      '#f7bb72',
      ['#f7bb72', '#f9c684', '#f3b064', '#faca8c'],
      'rgba(186, 120, 62, 0.52)',
      7102,
    ),
  );
  const wainscotTex = ctx.trackTex(
    createVerticalPanelTex(maxAnisotropy, '#fbf4d8', '#f8efd0', 'rgba(202, 168, 122, 0.42)', 14, 3.4),
  );
  const rugTex = ctx.trackTex(createLivingSofaRugTex(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(196, 234, 252, 0.2)'));

  const upperWallMat = ctx.createCelMat({colorHex: P.upperWallPeach, shadowTintHex: 0xebd0a8, flatness: 0.88});
  const wainscotMat = ctx.createCelMat({colorHex: 0xffffff, map: wainscotTex, shadowTintHex: 0xe6dac0, flatness: 0.86});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfef8ea, shadowTintHex: 0xf2e6d0, flatness: 0.9});
  const floorMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xe8ba84, flatness: 0.88, sunPool: true});
  const oakMat = ctx.createCelMat({colorHex: P.archOak, shadowTintHex: 0xd08e52, flatness: 0.74});
  const trimMat = ctx.createCelMat({colorHex: P.dadoTrimOak, shadowTintHex: 0xd6a872, flatness: 0.78});
  const armchairMat = ctx.createCelMat({colorHex: 0xf9e2ba, shadowTintHex: 0xd9b382, flatness: 0.68});
  const couchMat = ctx.createCelMat({colorHex: P.couchSage, shadowTintHex: 0x7cb8ac, flatness: 0.74});
  const lampBlushMat = ctx.createCelMat({colorHex: P.lampBlush, shadowTintHex: 0xdc9a94, flatness: 0.72});
  const lampShadeMat = ctx.createCelMat({colorHex: 0xfff5d4, shadowTintHex: 0xeadcb8, flatness: 0.86, emissiveBoost: 0.25});
  ctx.registerEmissiveLampMat(lampShadeMat, 0.22, 0.92);
  const bookMintMat = ctx.createCelMat({colorHex: 0xaae0ca, shadowTintHex: 0x84c0aa, flatness: 0.78});
  const bookPinkMat = ctx.createCelMat({colorHex: 0xf7a8b4, shadowTintHex: 0xdc8896, flatness: 0.78});
  const bookYellowMat = ctx.createCelMat({colorHex: 0xfce48c, shadowTintHex: 0xe2c86e, flatness: 0.78});
  const bookBlueMat = ctx.createCelMat({colorHex: 0xa6c4ec, shadowTintHex: 0x86a6d2, flatness: 0.78});
  const leafMat = ctx.createCelMat({colorHex: 0x9ed28a, shadowTintHex: 0x7cb268, flatness: 0.78});
  const potMat = ctx.createCelMat({colorHex: 0xf4dec4, shadowTintHex: 0xdac0a2, flatness: 0.78});
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.76,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const hw = bounds.halfW;
  const hd = bounds.halfD;
  const dadoH = 1.28;

  // Floor & Ceiling
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'hardwood_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  // North Wall with REAL Open Arched Window Cut-Out (single non-crossing contour so Earcut stays 100% open!)
  const archW = 2.96; // x: -1.48 .. +1.48
  const archR = archW * 0.5; // 1.48
  const archSillY = 1.14;
  const archSpringY = 2.18; // arch top reaches 2.18 + 1.48 = 3.66m (cleanly clears top toolbar!)
  const northUpperShape = new THREE.Shape();
  northUpperShape.moveTo(-hw, dadoH);
  northUpperShape.lineTo(-archR, dadoH);
  northUpperShape.lineTo(-archR, archSpringY);
  northUpperShape.absarc(0, archSpringY, archR, Math.PI, 0, true);
  northUpperShape.lineTo(archR, dadoH);
  northUpperShape.lineTo(hw, dadoH);
  northUpperShape.lineTo(hw, H);
  northUpperShape.lineTo(-hw, H);
  northUpperShape.closePath();

  const northUpperGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(northUpperShape, {depth: 0.16, bevelEnabled: false, curveSegments: 32}),
  );
  const northUpperMesh = new THREE.Mesh(northUpperGeo, upperWallMat);
  northUpperMesh.position.set(0, 0, -hd - 0.14);
  arch.add(northUpperMesh);

  // Lower North Wainscot (solid below sill + flanking sides up to dadoH)
  ctx.addBox(arch, W, archSillY, 0.16, wainscotMat, 0, archSillY * 0.5, -hd - 0.06, null);
  ctx.addBox(arch, hw - archR, dadoH - archSillY, 0.16, wainscotMat, (-hw - archR) * 0.5, (dadoH + archSillY) * 0.5, -hd - 0.06, null);
  ctx.addBox(arch, hw - archR, dadoH - archSillY, 0.16, wainscotMat, (hw + archR) * 0.5, (dadoH + archSillY) * 0.5, -hd - 0.06, null);

  // East Wall (solid warm peach upper + cream beadboard lower)
  ctx.addBox(arch, 0.14, dadoH, D, wainscotMat, hw + 0.05, dadoH * 0.5, 0, null);
  ctx.addBox(arch, 0.14, H - dadoH, D, upperWallMat, hw + 0.05, dadoH + (H - dadoH) * 0.5, 0, null);

  // South Wall (solid)
  ctx.addBox(arch, W, dadoH, 0.14, wainscotMat, 0, dadoH * 0.5, hd + 0.05, null);
  ctx.addBox(arch, W, H - dadoH, 0.14, upperWallMat, 0, dadoH + (H - dadoH) * 0.5, hd + 0.05, null);

  // West Wall with open sunny reading-nook window (z: -2.0 .. +0.6, y: 1.28 .. 3.28)
  ctx.addBox(arch, 0.14, dadoH, D, wainscotMat, -hw - 0.05, dadoH * 0.5, 0, null);
  ctx.addBox(arch, 0.14, H - dadoH, 3.0, upperWallMat, -hw - 0.05, dadoH + (H - dadoH) * 0.5, -3.5, null);
  ctx.addBox(arch, 0.14, H - dadoH, 4.4, upperWallMat, -hw - 0.05, dadoH + (H - dadoH) * 0.5, 2.8, null);
  ctx.addBox(arch, 0.14, H - 3.28, 2.6, upperWallMat, -hw - 0.05, 3.28 + (H - 3.28) * 0.5, -0.7, null);

  // Perimeter baseboards & dado chair rail
  ctx.addBox(arch, W, 0.18, 0.07, wainscotMat, 0, 0.09, -hd + 0.035, 0xc9a47c);
  ctx.addBox(arch, W, 0.18, 0.07, wainscotMat, 0, 0.09, hd - 0.035, 0xc9a47c);
  ctx.addBox(arch, 0.07, 0.18, D, wainscotMat, -hw + 0.035, 0.09, 0, 0xc9a47c);
  ctx.addBox(arch, 0.07, 0.18, D, wainscotMat, hw - 0.035, 0.09, 0, 0xc9a47c);
  // Dado rails (split around arched window on North wall)
  ctx.addBox(arch, hw - archR, 0.1, 0.09, trimMat, (-hw - archR) * 0.5, dadoH, -hd + 0.04, P.woodInk);
  ctx.addBox(arch, hw - archR, 0.1, 0.09, trimMat, (hw + archR) * 0.5, dadoH, -hd + 0.04, P.woodInk);
  ctx.addBox(arch, W, 0.1, 0.09, trimMat, 0, dadoH, hd - 0.04, P.woodInk);
  ctx.addBox(arch, 0.09, 0.1, D, trimMat, -hw + 0.04, dadoH, 0, P.woodInk);
  ctx.addBox(arch, 0.09, 0.1, D, trimMat, hw - 0.04, dadoH, 0, P.woodInk);

  // Hero Arched North Window Frame, Mullions & Glass (`living_sofa_arched_window`)
  const archWin = new THREE.Group();
  archWin.name = 'living_sofa_arched_window';
  ctx.root.add(archWin);
  // Sill ledge & vertical side jambs
  ctx.addBox(archWin, archW + 0.44, 0.16, 0.26, oakMat, 0, archSillY, -hd + 0.06, P.woodInk);
  ctx.addBox(archWin, 0.16, archSpringY - archSillY, 0.2, oakMat, -archR + 0.06, (archSillY + archSpringY) * 0.5, -hd + 0.02, P.woodInk);
  ctx.addBox(archWin, 0.16, archSpringY - archSillY, 0.2, oakMat, archR - 0.06, (archSillY + archSpringY) * 0.5, -hd + 0.02, P.woodInk);
  // Extruded curved oak arch ring
  const archFrameShape = new THREE.Shape();
  archFrameShape.absarc(0, 0, archR + 0.08, 0, Math.PI, false);
  archFrameShape.absarc(0, 0, archR - 0.1, Math.PI, 0, true);
  archFrameShape.closePath();
  const archRingGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(archFrameShape, {depth: 0.2, bevelEnabled: false, curveSegments: 28}),
  );
  const archRingMesh = new THREE.Mesh(archRingGeo, oakMat);
  archRingMesh.position.set(0, archSpringY, -hd - 0.08);
  ctx.addInkEdges(archRingMesh, P.woodInk, 28, 0.85);
  archWin.add(archRingMesh);
  // Center vertical & horizontal wooden mullions
  ctx.addBox(archWin, 0.1, archSpringY + archR - archSillY - 0.1, 0.12, oakMat, 0, (archSillY + archSpringY + archR) * 0.5 - 0.04, -hd + 0.01, P.woodInk);
  ctx.addBox(archWin, archW - 0.16, 0.1, 0.12, oakMat, 0, archSpringY + 0.02, -hd + 0.01, P.woodInk);
  // Translucent arched glass pane
  const archGlassShape = new THREE.Shape();
  archGlassShape.moveTo(-archR + 0.08, archSillY + 0.06);
  archGlassShape.lineTo(archR - 0.08, archSillY + 0.06);
  archGlassShape.lineTo(archR - 0.08, archSpringY);
  archGlassShape.absarc(0, archSpringY, archR - 0.08, 0, Math.PI, false);
  archGlassShape.closePath();
  const archGlassMesh = new THREE.Mesh(ctx.trackGeo(new THREE.ShapeGeometry(archGlassShape, 24)), glassMat);
  archGlassMesh.position.set(0, 0, -hd - 0.02);
  archWin.add(archGlassMesh);

  // Center Concentric-Ring Pastel Oval Rug (`living_sofa_oval_rug`, strictly >= 0.02 above floor!)
  const rugGroup = new THREE.Group();
  rugGroup.name = 'living_sofa_oval_rug';
  rugGroup.position.set(0, 0.024, 0.15);
  const rugMat = ctx.createCelMat({colorHex: 0xffffff, map: rugTex, shadowTintHex: 0xe2d8c4, flatness: 0.9});
  const rugMesh = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(2.12, 2.15, 0.02, 44)), rugMat);
  rugMesh.scale.set(1.22, 1, 0.78);
  ctx.addInkEdges(rugMesh, 0x8bb6a8, 30, 0.7);
  rugGroup.add(rugMesh);
  ctx.root.add(rugGroup);

  // Left Cozy Cream Reading Armchair (`living_sofa_armchair`)
  const chair = new THREE.Group();
  chair.name = 'living_sofa_armchair';
  chair.position.set(-3.42, 0, -3.65);
  chair.rotation.y = 0.28;
  ctx.root.add(chair);
  ctx.addSoftShadowDisc(chair, 0, 0, 0.92, 0.86);
  for (const [lx, lz] of [
    [-0.56, -0.52],
    [0.56, -0.52],
    [-0.56, 0.52],
    [0.56, 0.52],
  ]) {
    ctx.addCyl(chair, 0.065, 0.05, 0.18, 10, oakMat, lx, 0.09, lz, P.woodInk);
  }
  ctx.addBox(chair, 1.28, 0.34, 1.18, armchairMat, 0, 0.34, 0, P.woodInk);
  ctx.addBox(chair, 0.92, 0.22, 0.92, armchairMat, 0, 0.56, 0.08, P.woodInk);
  ctx.addBox(chair, 1.22, 0.96, 0.28, armchairMat, 0, 0.88, -0.45, P.woodInk);
  ctx.addBox(chair, 0.24, 0.62, 1.14, armchairMat, -0.56, 0.62, 0.04, P.woodInk);
  ctx.addBox(chair, 0.24, 0.62, 1.14, armchairMat, 0.56, 0.62, 0.04, P.woodInk);
  ctx.addCyl(chair, 0.12, 0.12, 1.14, 10, armchairMat, -0.56, 0.92, 0.04, P.woodInk).rotation.x = Math.PI / 2;
  ctx.addCyl(chair, 0.12, 0.12, 1.14, 10, armchairMat, 0.56, 0.92, 0.04, P.woodInk).rotation.x = Math.PI / 2;
  // Soft pastel coral throw pillow tucked into armchair corner
  const chairPillow = ctx.addBox(chair, 0.42, 0.38, 0.18, bookPinkMat, -0.18, 0.84, -0.2, 0xb86874);
  chairPillow.rotation.z = 0.16;
  chairPillow.rotation.x = -0.18;

  // Right Floating Bookshelves + Pastel Books + Trailing Ivy Plant (`living_sofa_shelves`)
  const shelves = new THREE.Group();
  shelves.name = 'living_sofa_shelves';
  shelves.position.set(3.25, 0, -hd + 0.22);
  ctx.root.add(shelves);
  for (const sy of [2.02, 2.84]) {
    ctx.addBox(shelves, 1.92, 0.11, 0.36, oakMat, 0, sy, 0, P.woodInk);
    ctx.addBox(shelves, 0.1, 0.22, 0.28, oakMat, -0.68, sy - 0.16, -0.02, P.woodInk);
    ctx.addBox(shelves, 0.1, 0.22, 0.28, oakMat, 0.68, sy - 0.16, -0.02, P.woodInk);
  }
  // Top shelf books & cascading potted ivy
  ctx.addBox(shelves, 0.18, 0.56, 0.24, bookMintMat, -0.66, 3.18, 0, 0x5d927e);
  ctx.addBox(shelves, 0.15, 0.52, 0.24, bookPinkMat, -0.48, 3.16, 0, 0xb86874);
  ctx.addBox(shelves, 0.16, 0.58, 0.24, bookYellowMat, -0.31, 3.19, 0, 0xc2a24a);
  const leaningTop = ctx.addBox(shelves, 0.14, 0.48, 0.24, bookBlueMat, -0.1, 3.12, 0, 0x5c7ca4);
  leaningTop.rotation.z = -0.24;
  ctx.addCyl(shelves, 0.2, 0.15, 0.28, 12, potMat, 0.56, 3.04, 0, P.woodInk);
  for (const [lx, ly, lz, r] of [
    [0.56, 3.24, 0, 0.2],
    [0.38, 3.22, 0.08, 0.14],
    [0.72, 3.18, 0.06, 0.15],
    [0.82, 2.94, 0.1, 0.13],
    [0.86, 2.68, 0.12, 0.12],
    [0.82, 2.44, 0.1, 0.1],
  ]) {
    ctx.addSphere(shelves, r, leafMat, lx, ly, lz, 0x5a8c4a);
  }
  // Bottom shelf books (stacked + upright leaning)
  ctx.addBox(shelves, 0.52, 0.1, 0.24, bookMintMat, -0.58, 2.13, 0, 0x5d927e);
  ctx.addBox(shelves, 0.48, 0.1, 0.24, bookPinkMat, -0.56, 2.23, 0, 0xb86874);
  const botLean1 = ctx.addBox(shelves, 0.16, 0.46, 0.24, bookYellowMat, 0.04, 2.3, 0, 0xc2a24a);
  botLean1.rotation.z = 0.16;
  ctx.addBox(shelves, 0.18, 0.54, 0.24, bookPinkMat, 0.24, 2.35, 0, 0xb86874);
  const botLean2 = ctx.addBox(shelves, 0.16, 0.48, 0.24, bookBlueMat, 0.46, 2.3, 0, 0x5c7ca4);
  botLean2.rotation.z = -0.2;

  // Right Side Stool + Blush Ceramic Table Lamp (`living_sofa_lamp_table`)
  const lampGroup = new THREE.Group();
  lampGroup.name = 'living_sofa_lamp_table';
  lampGroup.position.set(4.02, 0, -3.92);
  ctx.root.add(lampGroup);
  ctx.addSoftShadowDisc(lampGroup, 0, 0, 0.48, 0.48);
  ctx.addCyl(lampGroup, 0.36, 0.36, 0.09, 18, oakMat, 0, 0.52, 0, P.woodInk);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.4;
    const leg = ctx.addCyl(lampGroup, 0.045, 0.035, 0.52, 8, oakMat, Math.cos(a) * 0.2, 0.25, Math.sin(a) * 0.2, P.woodInk);
    leg.rotation.z = -Math.cos(a) * 0.12;
    leg.rotation.x = Math.sin(a) * 0.12;
  }
  ctx.addSphere(lampGroup, 0.28, lampBlushMat, 0, 0.82, 0, 0xba7c76, [1.0, 0.92, 1.0]);
  ctx.addCyl(lampGroup, 0.21, 0.34, 0.44, 18, lampShadeMat, 0, 1.32, 0, 0xb89a74);

  // West Wall Reading Bay Window & Cushioned Bench (`living_sofa_west_nook`)
  const westNook = new THREE.Group();
  westNook.name = 'living_sofa_west_nook';
  ctx.root.add(westNook);
  ctx.addBox(westNook, 0.18, 0.14, 2.8, oakMat, -hw + 0.06, 1.28, -0.7, P.woodInk);
  ctx.addBox(westNook, 0.18, 0.14, 2.8, oakMat, -hw + 0.06, 3.28, -0.7, P.woodInk);
  ctx.addBox(westNook, 0.18, 2.1, 0.14, oakMat, -hw + 0.06, 2.28, -2.04, P.woodInk);
  ctx.addBox(westNook, 0.18, 2.1, 0.14, oakMat, -hw + 0.06, 2.28, 0.64, P.woodInk);
  ctx.addBox(westNook, 0.1, 1.9, 0.1, oakMat, -hw + 0.06, 2.28, -0.7, P.woodInk);
  const wGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.58, 1.92)), glassMat);
  wGlass.rotation.y = Math.PI / 2;
  wGlass.position.set(-hw + 0.02, 2.28, -0.7);
  westNook.add(wGlass);
  // Cushioned window seat bench + pillows
  ctx.addBox(westNook, 0.88, 0.56, 2.95, oakMat, -hw + 0.48, 0.28, -0.7, P.woodInk);
  ctx.addBox(westNook, 0.84, 0.16, 2.88, bookYellowMat, -hw + 0.48, 0.64, -0.7, 0xc2a24a);
  ctx.addBox(westNook, 0.26, 0.44, 0.46, bookPinkMat, -hw + 0.34, 0.92, -1.62, 0xb86874);
  ctx.addBox(westNook, 0.26, 0.44, 0.46, bookMintMat, -hw + 0.34, 0.92, 0.24, 0x5d927e);

  // South Wall (`Balik` view): Cozy 3-Seater Family Sofa + Side Console + East Paneled Door (`living_sofa_south_zone`)
  const southZone = new THREE.Group();
  southZone.name = 'living_sofa_south_zone';
  ctx.root.add(southZone);
  // 3-Seater Pastel Sage Family Sofa facing North
  ctx.addSoftShadowDisc(southZone, 0, 3.88, 2.1, 0.82);
  ctx.addBox(southZone, 3.55, 0.42, 1.15, couchMat, 0, 0.35, 3.92, 0x5b8f82);
  ctx.addBox(southZone, 3.55, 0.86, 0.26, couchMat, 0, 0.86, 4.38, 0x5b8f82);
  ctx.addBox(southZone, 0.28, 0.64, 1.15, couchMat, -1.66, 0.64, 3.92, 0x5b8f82);
  ctx.addBox(southZone, 0.28, 0.64, 1.15, couchMat, 1.66, 0.64, 3.92, 0x5b8f82);
  for (const cx of [-0.95, 0, 0.95]) {
    ctx.addBox(southZone, 0.92, 0.2, 0.86, couchMat, cx, 0.6, 3.84, 0x5b8f82);
  }
  ctx.addBox(southZone, 0.46, 0.42, 0.22, bookYellowMat, -1.12, 0.88, 4.12, 0xc2a24a);
  ctx.addBox(southZone, 0.46, 0.42, 0.22, bookPinkMat, 1.12, 0.88, 4.12, 0xb86874);
  for (const [lx, lz] of [
    [-1.55, 3.45],
    [1.55, 3.45],
    [-1.55, 4.35],
    [1.55, 4.35],
  ]) {
    ctx.addCyl(southZone, 0.055, 0.045, 0.16, 8, oakMat, lx, 0.08, lz, P.woodInk);
  }
  // Framed landscape painting above South sofa
  ctx.addBox(southZone, 1.65, 1.05, 0.07, oakMat, 0, 2.38, hd - 0.06, P.woodInk);
  ctx.addBox(southZone, 1.44, 0.84, 0.08, bookMintMat, 0, 2.38, hd - 0.08, null);
  ctx.addSphere(southZone, 0.22, bookYellowMat, -0.35, 2.52, hd - 0.12, null, [1, 1, 0.2]);
  // South-East console & potted houseplant
  ctx.addBox(southZone, 1.38, 0.72, 0.62, oakMat, 3.48, 0.36, 4.25, P.woodInk);
  ctx.addCyl(southZone, 0.24, 0.18, 0.36, 12, potMat, 3.55, 0.9, 4.25, P.woodInk);
  ctx.addSphere(southZone, 0.34, leafMat, 3.55, 1.32, 4.25, 0x5a8c4a);
  // East Wall paneled room door
  ctx.addBox(southZone, 0.12, 2.42, 1.24, wainscotMat, hw - 0.06, 1.21, 1.45, P.woodInk);
  ctx.addBox(southZone, 0.14, 2.26, 1.04, oakMat, hw - 0.07, 1.16, 1.45, P.woodInk);
  ctx.addSphere(southZone, 0.05, bookYellowMat, hw - 0.16, 1.12, 1.05, P.woodInk);

  return ctx.createHandle(bounds);
}

/* ========================================================================== *
 * 2. FULL 3D SUNNY CLASSROOM (`school_classroom` — Sekolah Ceria, 6/44)
 * ========================================================================== */

export function buildFull3DSchoolClassroom(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DSchoolBounds(floorY);
  const P = FULL3D_SCHOOL_25D_PALETTE;
  const ctx = createFull3DRoomContext(
    'full3d_school_classroom',
    floorY,
    [-4.8, 0.6, -2.6, 2.0],
    [0, 3.4, -0.8],
  );

  ctx.buildSkyAndBackyard({
    seed: 8201,
    fenceNorthZ: -10.5,
    fenceWestX: -9.0,
    treePositions: [
      {x: -7.4, z: -1.4, scale: 1.2},
      {x: -7.6, z: -5.2, scale: 1.1},
      {x: -7.2, z: 3.6, scale: 1.1},
      {x: -1.2, z: 8.8, scale: 1.05},
      {x: 2.8, z: 8.8, scale: 1.05},
    ],
  });

  const floorTex = ctx.trackTex(
    createPlankFloorTex(
      maxAnisotropy,
      '#f2b268',
      ['#f2b268', '#f6be78', '#eca75c', '#f8c584'],
      'rgba(176, 112, 54, 0.54)',
      8202,
    ),
  );
  const upperWallTex = ctx.trackTex(
    createVerticalPanelTex(maxAnisotropy, '#f7eab2', '#f2e3a4', 'rgba(198, 174, 118, 0.38)', 12, 3.0),
  );
  const lowerWallTex = ctx.trackTex(
    createVerticalPanelTex(maxAnisotropy, '#cde0b6', '#c4d8ac', 'rgba(148, 176, 126, 0.36)', 12, 3.0),
  );
  const chalkboardTex = ctx.trackTex(createChalkboardTex(maxAnisotropy));
  const bannerTex = ctx.trackTex(createAlphabetBannerTex(maxAnisotropy));
  const clockTex = ctx.trackTex(createClockFaceTex(maxAnisotropy));
  const bulletinTex = ctx.trackTex(createBulletinBoardTex(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(218, 244, 255, 0.24)'));

  const upperWallMat = ctx.createCelMat({colorHex: 0xffffff, map: upperWallTex, shadowTintHex: 0xe6d69e, flatness: 0.86});
  const lowerWallMat = ctx.createCelMat({colorHex: 0xffffff, map: lowerWallTex, shadowTintHex: 0xb2ca9c, flatness: 0.86});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfdf6e4, shadowTintHex: 0xf0e4cc, flatness: 0.9});
  const trimMat = ctx.createCelMat({colorHex: P.trimCream, shadowTintHex: 0xe4dac4, flatness: 0.82});
  const floorMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xe2b27c, flatness: 0.88, sunPool: true});
  const boardFrameMat = ctx.createCelMat({colorHex: P.chalkboardFrame, shadowTintHex: 0x865638, flatness: 0.74});
  const boardFaceMat = ctx.createCelMat({colorHex: 0xffffff, map: chalkboardTex, shadowTintHex: 0x2f5040, flatness: 0.92});
  const cubbyMat = ctx.createCelMat({colorHex: P.cubbyOak, shadowTintHex: 0xcc925a, flatness: 0.76});
  const cubbyBackMat = ctx.createCelMat({colorHex: 0xc9925c, shadowTintHex: 0xb07c48, flatness: 0.8});
  const hallwayWallMat = ctx.createCelMat({colorHex: P.hallwayPeach, shadowTintHex: 0xe0be96, flatness: 0.86});
  const welcomeMat = ctx.createCelMat({colorHex: P.welcomeMatYellow, shadowTintHex: 0xcfc06e, flatness: 0.86});
  const clockRimMat = ctx.createCelMat({colorHex: P.clockRimBlue, shadowTintHex: 0x8ea8b0, flatness: 0.78});
  const clockFaceMat = ctx.createCelMat({colorHex: 0xffffff, map: clockTex, flatness: 0.92});
  const bulletinFaceMat = ctx.createCelMat({colorHex: 0xffffff, map: bulletinTex, flatness: 0.9});
  const binCoralMat = ctx.createCelMat({colorHex: 0xf28d78, shadowTintHex: 0xd87460, flatness: 0.76});
  const binTealMat = ctx.createCelMat({colorHex: 0x7cbac4, shadowTintHex: 0x62a0aa, flatness: 0.76});
  const binYellowMat = ctx.createCelMat({colorHex: 0xf6db74, shadowTintHex: 0xdcc05a, flatness: 0.76});
  const binPinkMat = ctx.createCelMat({colorHex: 0xe88ca2, shadowTintHex: 0xce7288, flatness: 0.76});
  const binGreenMat = ctx.createCelMat({colorHex: 0x90cc7e, shadowTintHex: 0x74b064, flatness: 0.76});
  const binBlueMat = ctx.createCelMat({colorHex: 0x8a9ad8, shadowTintHex: 0x7080be, flatness: 0.76});
  const lockerBlueMat = ctx.createCelMat({colorHex: 0x9bcce0, shadowTintHex: 0x7fb0c6, flatness: 0.76});
  const bannerMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: bannerTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const hw = bounds.halfW;
  const hd = bounds.halfD;
  const dadoH = 1.66;

  // Floor & Ceiling
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'hardwood_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  // North Wall (two-tone butter upper + sage lower)
  ctx.addBox(arch, W, dadoH, 0.14, lowerWallMat, 0, dadoH * 0.5, -hd - 0.05, null);
  ctx.addBox(arch, W, H - dadoH, 0.14, upperWallMat, 0, dadoH + (H - dadoH) * 0.5, -hd - 0.05, null);

  // West Wall with open double-casement classroom window (z: -3.2 .. +0.2, y: 1.1 .. 3.45)
  ctx.addBox(arch, 0.14, dadoH, 1.8, lowerWallMat, -hw - 0.05, dadoH * 0.5, -4.1, null);
  ctx.addBox(arch, 0.14, dadoH, 4.8, lowerWallMat, -hw - 0.05, dadoH * 0.5, 2.6, null);
  ctx.addBox(arch, 0.14, 1.1, 3.4, lowerWallMat, -hw - 0.05, 0.55, -1.5, null);
  ctx.addBox(arch, 0.14, H - dadoH, 1.8, upperWallMat, -hw - 0.05, dadoH + (H - dadoH) * 0.5, -4.1, null);
  ctx.addBox(arch, 0.14, H - dadoH, 4.8, upperWallMat, -hw - 0.05, dadoH + (H - dadoH) * 0.5, 2.6, null);
  ctx.addBox(arch, 0.14, H - 3.45, 3.4, upperWallMat, -hw - 0.05, 3.45 + (H - 3.45) * 0.5, -1.5, null);

  // East Wall with REAL Open Classroom Doorway leading into Recessed School Hallway (z: -3.2 .. -1.65, y: 0 .. 3.15)
  ctx.addBox(arch, 0.14, dadoH, 1.8, lowerWallMat, hw + 0.05, dadoH * 0.5, -4.1, null);
  ctx.addBox(arch, 0.14, H - dadoH, 1.8, upperWallMat, hw + 0.05, dadoH + (H - dadoH) * 0.5, -4.1, null);
  ctx.addBox(arch, 0.14, dadoH, 6.65, lowerWallMat, hw + 0.05, dadoH * 0.5, 1.675, null);
  ctx.addBox(arch, 0.14, H - dadoH, 6.65, upperWallMat, hw + 0.05, dadoH + (H - dadoH) * 0.5, 1.675, null);
  ctx.addBox(arch, 0.14, H - 3.15, 1.55, upperWallMat, hw + 0.05, 3.15 + (H - 3.15) * 0.5, -2.425, null);

  // South Wall with sunny rear window (x: -1.3 .. 1.3, y: 1.66 .. 3.45)
  ctx.addBox(arch, W, dadoH, 0.14, lowerWallMat, 0, dadoH * 0.5, hd + 0.05, null);
  ctx.addBox(arch, 3.9, H - dadoH, 0.14, upperWallMat, -3.25, dadoH + (H - dadoH) * 0.5, hd + 0.05, null);
  ctx.addBox(arch, 3.9, H - dadoH, 0.14, upperWallMat, 3.25, dadoH + (H - dadoH) * 0.5, hd + 0.05, null);
  ctx.addBox(arch, 2.6, H - 3.45, 0.14, upperWallMat, 0, 3.45 + (H - 3.45) * 0.5, hd + 0.05, null);

  // Cream baseboards, dado rails & ceiling crown trim
  ctx.addBox(arch, W, 0.2, 0.07, trimMat, 0, 0.1, -hd + 0.035, 0xbca88e);
  ctx.addBox(arch, W, 0.2, 0.07, trimMat, 0, 0.1, hd - 0.035, 0xbca88e);
  ctx.addBox(arch, 0.07, 0.2, D, trimMat, -hw + 0.035, 0.1, 0, 0xbca88e);
  ctx.addBox(arch, 0.07, 0.2, 6.6, trimMat, hw - 0.035, 0.1, 1.7, 0xbca88e);
  ctx.addBox(arch, 0.07, 0.2, 1.75, trimMat, hw - 0.035, 0.1, -4.12, 0xbca88e);
  ctx.addBox(arch, W, 0.1, 0.08, trimMat, 0, dadoH, -hd + 0.04, 0xbca88e);
  ctx.addBox(arch, W, 0.1, 0.08, trimMat, 0, dadoH, hd - 0.04, 0xbca88e);
  ctx.addBox(arch, 0.08, 0.1, 6.6, trimMat, hw - 0.04, dadoH, 1.7, 0xbca88e);
  ctx.addBox(arch, 0.08, 0.1, 1.75, trimMat, hw - 0.04, dadoH, -4.12, 0xbca88e);

  // Classroom Welcome Mat inside Doorway (`school_welcome_mat`, strictly >= 0.02 above floor!)
  const welcomeMatGroup = new THREE.Group();
  welcomeMatGroup.name = 'school_welcome_mat';
  welcomeMatGroup.position.set(hw - 0.65, 0.022, -2.42);
  ctx.addBox(welcomeMatGroup, 0.92, 0.02, 1.38, welcomeMat, 0, 0, 0, 0xa8964e);
  ctx.root.add(welcomeMatGroup);

  // Hero North Chalkboard + Alphabet Bunting + Wall Clock + Bulletin Board (`school_chalkboard`)
  const boardGroup = new THREE.Group();
  boardGroup.name = 'school_chalkboard';
  boardGroup.position.set(-0.2, 2.38, -hd + 0.1);
  ctx.root.add(boardGroup);
  // Thick chestnut wooden frame & chalk tray
  ctx.addBox(boardGroup, 4.72, 1.88, 0.12, boardFrameMat, 0, 0, 0, 0x623e24);
  const boardFace = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(4.36, 1.54)), boardFaceMat);
  boardFace.position.set(0, 0, 0.068);
  boardGroup.add(boardFace);
  ctx.addBox(boardGroup, 4.9, 0.12, 0.24, boardFrameMat, 0, -0.96, 0.08, 0x623e24);
  // Chalk sticks & eraser on tray
  ctx.addBox(boardGroup, 0.18, 0.035, 0.04, binYellowMat, 0.72, -0.88, 0.12, null);
  ctx.addBox(boardGroup, 0.18, 0.035, 0.04, trimMat, 1.04, -0.88, 0.12, null);
  ctx.addBox(boardGroup, 0.26, 0.08, 0.1, boardFrameMat, 1.48, -0.86, 0.12, 0x422a18);

  // Alphabet Pennant Bunting (`school_alphabet_bunting`) strung above chalkboard
  const bunting = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(5.35, 0.82)), bannerMat);
  bunting.name = 'school_alphabet_bunting';
  bunting.position.set(-0.2, 3.64, -hd + 0.18);
  ctx.root.add(bunting);

  // Round Wall Clock + Cork Bulletin Board on North-Right (`school_wall_clock`, `school_bulletin_board`)
  const clockGroup = new THREE.Group();
  clockGroup.name = 'school_wall_clock';
  clockGroup.position.set(3.22, 3.45, -hd + 0.1);
  ctx.root.add(clockGroup);
  ctx.addCyl(clockGroup, 0.36, 0.36, 0.1, 24, clockRimMat, 0, 0, 0, 0x667c84).rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(ctx.trackGeo(new THREE.CircleGeometry(0.31, 24)), clockFaceMat);
  clockFace.position.z = 0.056;
  clockGroup.add(clockFace);

  const bulletin = new THREE.Group();
  bulletin.name = 'school_bulletin_board';
  bulletin.position.set(3.22, 2.25, -hd + 0.09);
  ctx.root.add(bulletin);
  ctx.addBox(bulletin, 1.38, 1.48, 0.09, cubbyMat, 0, 0, 0, P.woodInk);
  const bPlane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(1.18, 1.28)), bulletinFaceMat);
  bPlane.position.z = 0.052;
  bulletin.add(bPlane);

  // Twin Hollow Wooden Cubby Shelving Units with 6 Pastel Supply Bins (`school_cubby_shelves`)
  const cubbies = new THREE.Group();
  cubbies.name = 'school_cubby_shelves';
  ctx.root.add(cubbies);
  const binRows: Array<{cx: number; mats: THREE.Material[]}> = [
    {cx: -1.35, mats: [binCoralMat, binTealMat, binYellowMat]},
    {cx: 1.05, mats: [binPinkMat, binGreenMat, binBlueMat]},
  ];
  for (const unit of binRows) {
    // Hollow 5-panel cubby shell
    ctx.addBox(cubbies, 2.18, 0.68, 0.07, cubbyBackMat, unit.cx, 0.34, -hd + 0.1, P.woodInk);
    ctx.addBox(cubbies, 2.18, 0.07, 0.56, cubbyMat, unit.cx, 0.04, -hd + 0.36, P.woodInk);
    ctx.addBox(cubbies, 2.18, 0.07, 0.56, cubbyMat, unit.cx, 0.65, -hd + 0.36, P.woodInk);
    for (const dx of [-1.05, -0.35, 0.35, 1.05]) {
      ctx.addBox(cubbies, 0.07, 0.68, 0.56, cubbyMat, unit.cx + dx, 0.34, -hd + 0.36, P.woodInk);
    }
    // 3 colorful cubby bins with white label cards
    for (let i = 0; i < 3; i++) {
      const bx = unit.cx + (i - 1) * 0.7;
      ctx.addBox(cubbies, 0.56, 0.42, 0.46, unit.mats[i], bx, 0.3, -hd + 0.39, P.woodInk);
      ctx.addBox(cubbies, 0.28, 0.14, 0.03, trimMat, bx, 0.32, -hd + 0.63, 0xb8a288);
    }
  }
  // Top-of-cubby art supply trays & colored pencil cup
  ctx.addBox(cubbies, 0.44, 0.2, 0.3, binCoralMat, -1.78, 0.79, -hd + 0.38, P.woodInk);
  ctx.addBox(cubbies, 0.44, 0.2, 0.3, binTealMat, -1.24, 0.79, -hd + 0.38, P.woodInk);
  ctx.addCyl(cubbies, 0.1, 0.09, 0.24, 12, binBlueMat, 1.65, 0.8, -hd + 0.38, P.woodInk);
  for (const [px, mat] of [
    [1.6, binCoralMat],
    [1.65, binYellowMat],
    [1.7, binGreenMat],
  ] as const) {
    ctx.addCyl(cubbies, 0.018, 0.018, 0.32, 6, mat, px, 0.92, -hd + 0.38, null);
  }

  // West Wall Open Double-Casement Classroom Window (`school_window_west`)
  const winWest = new THREE.Group();
  winWest.name = 'school_window_west';
  ctx.root.add(winWest);
  ctx.addBox(winWest, 0.22, 0.15, 3.68, trimMat, -hw + 0.08, 1.1, -1.5, P.woodInk);
  ctx.addBox(winWest, 0.18, 0.14, 3.58, trimMat, -hw + 0.06, 3.45, -1.5, P.woodInk);
  ctx.addBox(winWest, 0.18, 2.42, 0.15, trimMat, -hw + 0.06, 2.28, -3.22, P.woodInk);
  ctx.addBox(winWest, 0.18, 2.42, 0.15, trimMat, -hw + 0.06, 2.28, 0.22, P.woodInk);
  ctx.addBox(winWest, 0.12, 2.25, 0.12, trimMat, -hw + 0.06, 2.28, -1.5, P.woodInk);
  ctx.addBox(winWest, 0.1, 0.1, 3.35, trimMat, -hw + 0.06, 2.58, -1.5, P.woodInk);
  const wPane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(3.32, 2.24)), glassMat);
  wPane.rotation.y = Math.PI / 2;
  wPane.position.set(-hw + 0.02, 2.28, -1.5);
  winWest.add(wPane);

  // East Wall Open Doorway + REAL 3D Recessed School Hallway Alcove (`school_hallway_door`)
  const hallGroup = new THREE.Group();
  hallGroup.name = 'school_hallway_door';
  ctx.root.add(hallGroup);
  // Crisp white door jambs, header & transom window bar
  ctx.addBox(hallGroup, 0.2, 3.22, 0.16, trimMat, hw - 0.02, 1.61, -3.22, P.woodInk);
  ctx.addBox(hallGroup, 0.2, 3.22, 0.16, trimMat, hw - 0.02, 1.61, -1.62, P.woodInk);
  ctx.addBox(hallGroup, 0.2, 0.16, 1.78, trimMat, hw - 0.02, 3.16, -2.42, P.woodInk);
  ctx.addBox(hallGroup, 0.16, 0.12, 1.56, trimMat, hw - 0.02, 2.52, -2.42, P.woodInk);
  // Recessed 3D hallway box extending +1.8m outside East wall (x: hw .. hw + 1.8)
  ctx.addBox(hallGroup, 1.85, 0.12, 2.2, floorMat, hw + 0.92, -0.06, -2.42, null);
  ctx.addBox(hallGroup, 1.85, 0.12, 2.2, ceilingMat, hw + 0.92, 3.4, -2.42, null);
  ctx.addBox(hallGroup, 0.14, 3.45, 2.2, hallwayWallMat, hw + 1.78, 1.72, -2.42, null);
  ctx.addBox(hallGroup, 1.85, 3.45, 0.14, hallwayWallMat, hw + 0.92, 1.72, -3.52, null);
  ctx.addBox(hallGroup, 1.85, 3.45, 0.14, hallwayWallMat, hw + 0.92, 1.72, -1.32, null);
  // Hallway wooden coat-hook rail + hanging jackets/backpack + coral hallway runner rug
  ctx.addBox(hallGroup, 0.08, 0.24, 1.56, cubbyMat, hw + 1.66, 1.38, -2.42, P.woodInk);
  ctx.addBox(hallGroup, 0.24, 0.68, 0.42, binBlueMat, hw + 1.54, 1.02, -2.06, 0x4f6096);
  ctx.addBox(hallGroup, 0.22, 0.56, 0.36, binYellowMat, hw + 1.54, 1.04, -2.62, 0xc2a24a);
  ctx.addBox(hallGroup, 1.2, 0.022, 1.65, binCoralMat, hw + 0.9, 0.015, -2.42, P.woodInk);

  // Potted classroom plants on the sunlit West windowsill + North-West corner planter
  const potTerracottaMat = ctx.createCelMat({colorHex: 0xe89f7c, shadowTintHex: 0xc27858, flatness: 0.78});
  const classroomLeafMat = ctx.createCelMat({colorHex: 0x92cc7e, shadowTintHex: 0x6ea85c, flatness: 0.82});
  const flowerYellowMat = ctx.createCelMat({colorHex: 0xffe484, flatness: 0.9});
  ctx.addPottedFoliage(winWest, -hw + 0.28, 1.18, -2.75, 0.48, potTerracottaMat, classroomLeafMat, flowerYellowMat, P.woodInk);
  ctx.addPottedFoliage(winWest, -hw + 0.28, 1.18, -0.25, 0.45, binTealMat, classroomLeafMat, binPinkMat, P.woodInk);
  ctx.addPottedFoliage(winWest, -hw + 0.65, 0, -4.35, 1.12, potTerracottaMat, classroomLeafMat, flowerYellowMat, P.woodInk);

  // ---- FULL MULTI-ROW CLASSROOM: 8 STUDENT DESKS & CHAIRS + TEACHER'S DESK + ART EASEL + READING & SCIENCE CORNERS ----
  const southZone = new THREE.Group();
  southZone.name = 'school_student_desks';
  ctx.root.add(southZone);

  const studentAccentMats: THREE.Material[] = [
    binCoralMat,
    binTealMat,
    binYellowMat,
    binPinkMat,
    binGreenMat,
    binBlueMat,
  ];

  // 1. Teacher's Desk & Chair up front (North-West) with 3D World Globe, shiny apple, books, bell & lamp
  buildDetailedTeacherDeskSet(ctx, southZone, {
    name: 'school_teacher_desk',
    x: -3.45,
    z: -3.35,
    rotY: 0.24,
    maxAnisotropy,
    woodMat: cubbyMat,
    woodDarkMat: cubbyBackMat,
    trimCreamMat: trimMat,
    chairMat: binTealMat,
    accentMats: studentAccentMats,
    inkHex: P.woodInk,
  });

  // 2. Wooden Painting Easel with colorful Bluey-style artwork & paint pots (North-East, clear of doorway)
  buildClassroomArtEasel(ctx, southZone, {
    name: 'school_art_easel',
    x: 3.55,
    z: -4.15,
    rotY: -0.45,
    maxAnisotropy,
    woodMat: cubbyMat,
    accentMats: studentAccentMats,
    inkHex: P.woodInk,
  });

  // 3. 8 Richly Detailed Student Desks & Chairs in 2 Full Classroom Rows (4 West Wing + 4 East Wing),
  // flanking a wide sunny central aisle (x in [-1.60, +1.60]) so Popo & Partner spawn cleanly unobstructed!
  const studentDeskLayout: Array<{x: number; z: number; chairMat: THREE.Material; rotY: number}> = [
    // Row 1 (Front Row facing chalkboard)
    {x: -3.75, z: -1.10, chairMat: binGreenMat, rotY: 0.03},
    {x: -2.20, z: -1.10, chairMat: binYellowMat, rotY: -0.02},
    {x: 2.20, z: -1.10, chairMat: binCoralMat, rotY: 0.02},
    {x: 3.75, z: -1.10, chairMat: binBlueMat, rotY: -0.03},
    // Row 2 (Middle Row flanking central stage aisle)
    {x: -3.75, z: 0.85, chairMat: binPinkMat, rotY: -0.02},
    {x: -2.20, z: 0.85, chairMat: binTealMat, rotY: 0.03},
    {x: 2.20, z: 0.85, chairMat: binBlueMat, rotY: -0.02},
    {x: 3.75, z: 0.85, chairMat: binGreenMat, rotY: 0.02},
  ];
  studentDeskLayout.forEach((slot, idx) => {
    buildDetailedStudentDeskSet(ctx, southZone, {
      name: `school_student_desk_${idx + 1}`,
      x: slot.x,
      z: slot.z,
      variant: idx,
      rotY: slot.rotY,
      withBackpack: true,
      palette: {
        woodMat: cubbyMat,
        woodDarkMat: cubbyBackMat,
        chairMat: slot.chairMat,
        trimCreamMat: trimMat,
        accentMats: studentAccentMats,
        inkHex: P.woodInk,
      },
    });
  });

  // 4. Classroom Reading Nook in South-West Corner (round pastel rug, 14-book shelf, plush bear & cushions)
  buildClassroomReadingNook(ctx, southZone, {
    name: 'school_reading_nook',
    x: -3.55,
    z: 3.25,
    rotY: 0.36,
    woodMat: cubbyMat,
    woodDarkMat: cubbyBackMat,
    accentMats: studentAccentMats,
    inkHex: P.woodInk,
  });

  // 5. Classroom Science, Abacus & Blocks Activity Table in South-East Corner
  const scienceCorner = new THREE.Group();
  scienceCorner.name = 'school_science_corner';
  scienceCorner.position.set(3.55, 0, 3.25);
  scienceCorner.rotation.y = -0.32;
  southZone.add(scienceCorner);
  ctx.addSoftShadowDisc(scienceCorner, 0, 0, 0.95, 0.72);
  ctx.addRoundedBox(scienceCorner, 1.48, 0.08, 0.82, 0.04, cubbyMat, 0, 0.64, 0, P.woodInk);
  for (const [lx, lz] of [
    [-0.62, -0.30],
    [0.62, -0.30],
    [-0.62, 0.30],
    [0.62, 0.30],
  ]) {
    ctx.addCyl(scienceCorner, 0.032, 0.026, 0.62, 10, cubbyMat, lx, 0.31, lz, P.woodInk);
  }
  // Wooden colorful bead abacus on science table
  ctx.addBox(scienceCorner, 0.42, 0.34, 0.05, cubbyBackMat, -0.38, 0.85, -0.14, P.woodInk);
  for (let row = 0; row < 3; row++) {
    const ry = 0.76 + row * 0.09;
    ctx.addCyl(scienceCorner, 0.008, 0.008, 0.36, 6, trimMat, -0.38, ry, -0.14, null).rotation.z = Math.PI / 2;
    for (let bead = 0; bead < 4; bead++) {
      ctx.addSphere(
        scienceCorner,
        0.026,
        studentAccentMats[(row * 2 + bead) % studentAccentMats.length],
        -0.50 + bead * 0.075,
        ry,
        -0.14,
        P.woodInk,
      );
    }
  }
  // Plant terrarium dome jar + colorful stacking wooden blocks + 2 tucked round kid stools
  ctx.addCyl(scienceCorner, 0.14, 0.14, 0.06, 14, potTerracottaMat, 0.34, 0.71, -0.12, P.woodInk);
  ctx.addSphere(scienceCorner, 0.10, classroomLeafMat, 0.34, 0.82, -0.12, 0x568848);
  ctx.addCyl(scienceCorner, 0.15, 0.15, 0.28, 16, glassMat, 0.34, 0.86, -0.12, null);
  ctx.addBox(scienceCorner, 0.13, 0.13, 0.13, binCoralMat, -0.02, 0.745, 0.14, P.woodInk);
  ctx.addBox(scienceCorner, 0.13, 0.13, 0.13, binYellowMat, 0.13, 0.745, 0.16, P.woodInk);
  ctx.addBox(scienceCorner, 0.12, 0.12, 0.12, binTealMat, 0.05, 0.865, 0.15, P.woodInk).rotation.y = 0.25;
  for (const [sx, sMat] of [
    [-0.36, binYellowMat],
    [0.36, binCoralMat],
  ] as const) {
    ctx.addCyl(scienceCorner, 0.19, 0.19, 0.06, 14, sMat, sx, 0.38, 0.56, P.woodInk);
    for (const [slx, slz] of [
      [-0.1, -0.1],
      [0.1, -0.1],
      [-0.1, 0.1],
      [0.1, 0.1],
    ]) {
      ctx.addCyl(scienceCorner, 0.02, 0.016, 0.36, 8, cubbyMat, sx + slx, 0.18, 0.56 + slz, P.woodInk);
    }
  }

  // 6. Educational Wall Posters along East Wall (1-2-3 Numbers Chart & Solar System Chart)
  buildEducationalWallPoster(ctx, southZone, {
    name: 'school_poster_numbers',
    x: hw - 0.08,
    y: 2.38,
    z: 0.45,
    width: 1.05,
    height: 1.42,
    rotY: -Math.PI / 2,
    kind: 'numbers',
    frameMat: cubbyMat,
    inkHex: P.woodInk,
    maxAnisotropy,
  });
  buildEducationalWallPoster(ctx, southZone, {
    name: 'school_poster_solar',
    x: hw - 0.08,
    y: 2.38,
    z: 2.25,
    width: 1.05,
    height: 1.42,
    rotY: -Math.PI / 2,
    kind: 'solar',
    frameMat: cubbyMat,
    inkHex: P.woodInk,
    maxAnisotropy,
  });

  // 7. 6 Pastel Student Cubby Lockers neatly below the sunny South window (`x = -2.15 .. +2.15`)
  for (let i = 0; i < 6; i++) {
    const lx = -2.15 + i * 0.86;
    ctx.addRoundedBox(southZone, 0.78, 1.48, 0.56, 0.03, lockerBlueMat, lx, 0.74, hd - 0.36, 0x5c8aa0);
    ctx.addBox(southZone, 0.60, 1.26, 0.04, i % 2 === 0 ? binTealMat : lockerBlueMat, lx, 0.74, hd - 0.65, 0x5c8aa0);
    // Nameplate card + louver vents + brass knob
    ctx.addBox(southZone, 0.24, 0.09, 0.02, trimMat, lx, 1.18, hd - 0.68, 0xb8a288);
    ctx.addSphere(southZone, 0.032, binYellowMat, lx + 0.20, 0.78, hd - 0.68, P.woodInk);
  }
  // Stacked supply boxes & soccer ball resting atop lockers
  ctx.addBox(southZone, 0.42, 0.24, 0.34, binCoralMat, -1.72, 1.60, hd - 0.36, P.woodInk);
  ctx.addSphere(southZone, 0.14, trimMat, 1.72, 1.62, hd - 0.36, P.woodInk);

  // South Window Frame
  ctx.addBox(southZone, 2.74, 0.14, 0.18, trimMat, 0, 1.66, hd - 0.06, P.woodInk);
  ctx.addBox(southZone, 2.74, 0.14, 0.18, trimMat, 0, 3.45, hd - 0.06, P.woodInk);
  ctx.addBox(southZone, 0.14, 1.9, 0.18, trimMat, -1.32, 2.55, hd - 0.06, P.woodInk);
  ctx.addBox(southZone, 0.14, 1.9, 0.18, trimMat, 1.32, 2.55, hd - 0.06, P.woodInk);
  const sPane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.54, 1.7)), glassMat);
  sPane.position.set(0, 2.55, hd - 0.02);
  southZone.add(sPane);

  // 8. 3 Warm Hanging Classroom Pendant Lamps (`school_ceiling_lamps`)
  const ceilingLamps = new THREE.Group();
  ceilingLamps.name = 'school_ceiling_lamps';
  ctx.root.add(ceilingLamps);
  const pendantBulbMat = ctx.createCelMat({
    colorHex: 0xfff6cf,
    shadowTintHex: 0xf2da98,
    flatness: 0.94,
    emissiveBoost: 0.22,
  });
  ctx.registerEmissiveLampMat(pendantBulbMat, 0.18, 0.88);
  const pendantShadeMat = ctx.createCelMat({colorHex: 0xf6de8a, shadowTintHex: 0xd8bc64, flatness: 0.82});
  for (const lx of [-2.45, 0, 2.45]) {
    buildCeilingPendantLamp(ctx, ceilingLamps, {
      x: lx,
      ceilingY: H,
      z: -0.35,
      dropLength: 0.62,
      shadeMat: pendantShadeMat,
      rodMat: trimMat,
      bulbMat: pendantBulbMat,
      inkHex: P.woodInk,
    });
  }

  return ctx.createHandle(bounds);
}

/* ========================================================================== *
 * 3. FULL 3D WARM HOSPITAL ROOM (`hospital_room` — Rumah Sakit Hangat, 7/44)
 * ========================================================================== */

export function buildFull3DHospitalRoom(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DHospitalBounds(floorY);
  const P = FULL3D_HOSPITAL_25D_PALETTE;
  const ctx = createFull3DRoomContext(
    'full3d_hospital_room',
    floorY,
    [-4.6, 0.9, -2.5, 2.0],
    [0, 3.3, -0.8],
  );

  ctx.buildSkyAndBackyard({
    seed: 9301,
    fenceNorthZ: -9.8,
    fenceWestX: -8.6,
    treePositions: [
      {x: -7.1, z: -1.4, scale: 1.15},
      {x: -7.5, z: -5.2, scale: 1.05},
      {x: -7.0, z: 3.6, scale: 1.1},
    ],
  });

  const floorTex = ctx.trackTex(
    createPlankFloorTex(
      maxAnisotropy,
      '#f6c788',
      ['#f6c788', '#f9d098', '#f2be7c', '#fad4a0'],
      'rgba(188, 134, 78, 0.46)',
      9302,
    ),
  );
  const shiplapTex = ctx.trackTex(
    createHorizontalShiplapTex(maxAnisotropy, '#c4ece2', '#bce7dc', 'rgba(136, 188, 176, 0.42)', 8),
  );
  const rainbowSunTex = ctx.trackTex(createHospitalRainbowSunTex(maxAnisotropy));
  const monitorTex = ctx.trackTex(createHospitalMonitorTex(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(218, 246, 255, 0.24)'));

  const upperWallMat = ctx.createCelMat({colorHex: 0xffffff, map: shiplapTex, shadowTintHex: 0xa6d6ca, flatness: 0.88});
  const wainscotMat = ctx.createCelMat({colorHex: P.wainscotCream, shadowTintHex: 0xe6dec6, flatness: 0.86});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfefaf0, shadowTintHex: 0xf2ead6, flatness: 0.9});
  const floorMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xe4b882, flatness: 0.88, sunPool: true});
  const curtainMat = ctx.createCelMat({colorHex: P.curtainButter, shadowTintHex: 0xe4ce7c, flatness: 0.78});
  const frameCoralMat = ctx.createCelMat({colorHex: P.frameCoral, shadowTintHex: 0xd87a60, flatness: 0.74});
  const bedMintMat = ctx.createCelMat({colorHex: P.bedMint, shadowTintHex: 0x8cc6b8, flatness: 0.74});
  const blanketYellowMat = ctx.createCelMat({colorHex: P.bedBlanketYellow, shadowTintHex: 0xe4ce82, flatness: 0.78});
  const crossCoralMat = ctx.createCelMat({colorHex: P.crossCoral, shadowTintHex: 0xd26a58, flatness: 0.74});
  const monitorTealMat = ctx.createCelMat({colorHex: P.monitorTeal, shadowTintHex: 0x5eaea4, flatness: 0.74});
  const woodOakMat = ctx.createCelMat({colorHex: 0xebb072, shadowTintHex: 0xd29658, flatness: 0.76});
  const pillowPinkMat = ctx.createCelMat({colorHex: 0xf8c2be, shadowTintHex: 0xdca4a0, flatness: 0.78});
  const leafMat = ctx.createCelMat({colorHex: 0x9cd286, shadowTintHex: 0x7cb266, flatness: 0.78});
  const metalSilverMat = ctx.createCelMat({colorHex: 0xd6e2e4, shadowTintHex: 0xb4c4c8, flatness: 0.72});
  const lampShadeMat = ctx.createCelMat({colorHex: 0xfff4c2, shadowTintHex: 0xebd89e, flatness: 0.86, emissiveBoost: 0.28});
  ctx.registerEmissiveLampMat(lampShadeMat, 0.25, 0.92);
  const artMat = ctx.createCelMat({colorHex: 0xffffff, map: rainbowSunTex, flatness: 0.92});
  const monitorScreenMat = ctx.createCelMat({colorHex: 0xffffff, map: monitorTex, flatness: 0.94, emissiveBoost: 0.24});
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const hw = bounds.halfW;
  const hd = bounds.halfD;
  const dadoH = 1.38;

  // Floor & Ceiling
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'hardwood_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  // North, East & South Walls (aqua horizontal shiplap upper + crisp cream lower wainscoting)
  ctx.addBox(arch, W, dadoH, 0.14, wainscotMat, 0, dadoH * 0.5, -hd - 0.05, null);
  ctx.addBox(arch, W, H - dadoH, 0.14, upperWallMat, 0, dadoH + (H - dadoH) * 0.5, -hd - 0.05, null);
  ctx.addBox(arch, 0.14, dadoH, D, wainscotMat, hw + 0.05, dadoH * 0.5, 0, null);
  ctx.addBox(arch, 0.14, H - dadoH, D, upperWallMat, hw + 0.05, dadoH + (H - dadoH) * 0.5, 0, null);
  ctx.addBox(arch, W, dadoH, 0.14, wainscotMat, 0, dadoH * 0.5, hd + 0.05, null);
  ctx.addBox(arch, W, H - dadoH, 0.14, upperWallMat, 0, dadoH + (H - dadoH) * 0.5, hd + 0.05, null);

  // West Wall with open tall sunlit hospital window (z: -3.45 .. -0.65, y: 1.02 .. 3.45)
  ctx.addBox(arch, 0.14, dadoH, 1.45, wainscotMat, -hw - 0.05, dadoH * 0.5, -4.175, null);
  ctx.addBox(arch, 0.14, dadoH, 5.55, wainscotMat, -hw - 0.05, dadoH * 0.5, 2.125, null);
  ctx.addBox(arch, 0.14, 1.02, 2.8, wainscotMat, -hw - 0.05, 0.51, -2.05, null);
  ctx.addBox(arch, 0.14, H - dadoH, 1.45, upperWallMat, -hw - 0.05, dadoH + (H - dadoH) * 0.5, -4.175, null);
  ctx.addBox(arch, 0.14, H - dadoH, 5.55, upperWallMat, -hw - 0.05, dadoH + (H - dadoH) * 0.5, 2.125, null);
  ctx.addBox(arch, 0.14, H - 3.45, 2.8, upperWallMat, -hw - 0.05, 3.45 + (H - 3.45) * 0.5, -2.05, null);

  // Cream baseboards & rounded dado rail trim
  ctx.addBox(arch, W, 0.2, 0.07, wainscotMat, 0, 0.1, -hd + 0.035, 0xc2b298);
  ctx.addBox(arch, W, 0.2, 0.07, wainscotMat, 0, 0.1, hd - 0.035, 0xc2b298);
  ctx.addBox(arch, 0.07, 0.2, D, wainscotMat, -hw + 0.035, 0.1, 0, 0xc2b298);
  ctx.addBox(arch, 0.07, 0.2, D, wainscotMat, hw - 0.035, 0.1, 0, 0xc2b298);
  ctx.addBox(arch, W, 0.12, 0.09, wainscotMat, 0, dadoH, -hd + 0.045, 0xc2b298);
  ctx.addBox(arch, W, 0.12, 0.09, wainscotMat, 0, dadoH, hd - 0.045, 0xc2b298);
  ctx.addBox(arch, 0.09, 0.12, D, wainscotMat, hw - 0.045, dadoH, 0, 0xc2b298);
  ctx.addBox(arch, 0.09, 0.12, 1.45, wainscotMat, -hw + 0.045, dadoH, -4.175, 0xc2b298);
  ctx.addBox(arch, 0.09, 0.12, 5.55, wainscotMat, -hw + 0.045, dadoH, 2.125, 0xc2b298);

  // Soft Mint-Pastel Floor Mat near Center Stage (`hospital_floor_mat`, strictly >= 0.02 above floor!)
  const matGroup = new THREE.Group();
  matGroup.name = 'hospital_floor_mat';
  matGroup.position.set(0, 0.022, 0.35);
  ctx.addBox(matGroup, 3.2, 0.02, 2.0, bedMintMat, 0, 0, 0, 0x7cb6a8);
  ctx.addBox(matGroup, 2.75, 0.024, 1.58, wainscotMat, 0, 0.002, 0, 0xc6baa4);
  ctx.root.add(matGroup);

  // Signature Coral-Framed Smiling Sun & Rainbow Art on North Wall (`hospital_rainbow_art`)
  const artGroup = new THREE.Group();
  artGroup.name = 'hospital_rainbow_art';
  artGroup.position.set(0, 2.86, -hd + 0.09);
  ctx.root.add(artGroup);
  ctx.addBox(artGroup, 1.98, 1.48, 0.09, frameCoralMat, 0, 0, 0, P.woodInk);
  const artPlane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(1.68, 1.22)), artMat);
  artPlane.position.z = 0.052;
  artGroup.add(artPlane);

  // Cozy Pediatric Hospital Bed (`hospital_patient_bed`) at North-Center
  const bed = new THREE.Group();
  bed.name = 'hospital_patient_bed';
  bed.position.set(-0.35, 0, -3.45);
  ctx.root.add(bed);
  ctx.addSoftShadowDisc(bed, 0, 0, 1.35, 1.15);
  // Rolling caster legs + cream/mint bedframe
  for (const [lx, lz] of [
    [-0.95, -0.92],
    [0.95, -0.92],
    [-0.95, 0.92],
    [0.95, 0.92],
  ]) {
    ctx.addCyl(bed, 0.06, 0.06, 0.32, 10, metalSilverMat, lx, 0.16, lz, 0x7a8e94);
  }
  ctx.addBox(bed, 2.06, 0.24, 1.96, wainscotMat, 0, 0.38, 0, 0x9aaea8);
  // Rounded mint headboard & footboard
  ctx.addBox(bed, 2.12, 1.02, 0.14, bedMintMat, 0, 0.84, -0.96, 0x6ea89a);
  ctx.addBox(bed, 2.12, 0.56, 0.12, bedMintMat, 0, 0.62, 0.96, 0x6ea89a);
  // Soft cream mattress + mint/butter folded blanket + pillows
  ctx.addBox(bed, 1.96, 0.26, 1.84, wainscotMat, 0, 0.62, 0, 0xc2b6a0);
  ctx.addBox(bed, 2.02, 0.24, 1.24, bedMintMat, 0, 0.66, 0.28, 0x6ea89a);
  ctx.addBox(bed, 2.04, 0.14, 0.3, blanketYellowMat, 0, 0.74, -0.24, 0xc8ae62);
  const p1 = ctx.addBox(bed, 0.76, 0.2, 0.44, pillowPinkMat, -0.45, 0.84, -0.62, 0xc28a86);
  p1.rotation.x = 0.2;
  const p2 = ctx.addBox(bed, 0.76, 0.2, 0.44, wainscotMat, 0.45, 0.84, -0.62, 0xbab09c);
  p2.rotation.x = 0.2;
  // Side safety rail on right
  ctx.addBox(bed, 0.06, 0.06, 1.24, metalSilverMat, 1.03, 0.96, 0.05, 0x7a8e94);
  ctx.addBox(bed, 0.05, 0.36, 0.05, metalSilverMat, 1.03, 0.78, -0.48, 0x7a8e94);
  ctx.addBox(bed, 0.05, 0.36, 0.05, metalSilverMat, 1.03, 0.78, 0.58, 0x7a8e94);

  // Bedside Medical Nightstand + First-Aid Kit + Cheerful Daisy + Lamp (`hospital_bedside_cart`)
  const cart = new THREE.Group();
  cart.name = 'hospital_bedside_cart';
  cart.position.set(-2.38, 0, -4.08);
  ctx.root.add(cart);
  ctx.addSoftShadowDisc(cart, 0, 0, 0.56, 0.5);
  ctx.addBox(cart, 0.86, 0.76, 0.62, wainscotMat, 0, 0.42, 0, 0x9aaea8);
  ctx.addBox(cart, 0.92, 0.08, 0.68, bedMintMat, 0, 0.82, 0, 0x6ea89a);
  ctx.addBox(cart, 0.68, 0.24, 0.04, bedMintMat, 0, 0.58, 0.32, 0x6ea89a);
  ctx.addSphere(cart, 0.04, woodOakMat, 0, 0.58, 0.36, P.woodInk);
  // First-aid box with coral cross
  ctx.addBox(cart, 0.36, 0.24, 0.26, wainscotMat, -0.18, 0.98, 0.04, 0x9aaea8);
  ctx.addBox(cart, 0.14, 0.045, 0.03, crossCoralMat, -0.18, 0.98, 0.18, null);
  ctx.addBox(cart, 0.045, 0.14, 0.03, crossCoralMat, -0.18, 0.98, 0.18, null);
  // Glowing bedside lamp
  ctx.addCyl(cart, 0.1, 0.13, 0.14, 12, monitorTealMat, 0.22, 0.93, -0.06, 0x529288);
  ctx.addCyl(cart, 0.14, 0.24, 0.28, 16, lampShadeMat, 0.22, 1.15, -0.06, 0xc2a860);

  // Friendly Rolling Heartbeat Monitor Stand (`hospital_vital_monitor`) on North-Right
  const monitor = new THREE.Group();
  monitor.name = 'hospital_vital_monitor';
  monitor.position.set(2.08, 0, -4.05);
  monitor.rotation.y = -0.24;
  ctx.root.add(monitor);
  ctx.addSoftShadowDisc(monitor, 0, 0, 0.48, 0.48);
  ctx.addCyl(monitor, 0.34, 0.38, 0.08, 14, metalSilverMat, 0, 0.08, 0, 0x7a8e94);
  ctx.addCyl(monitor, 0.05, 0.05, 1.24, 10, metalSilverMat, 0, 0.72, 0, 0x7a8e94);
  ctx.addBox(monitor, 0.84, 0.64, 0.24, monitorTealMat, 0, 1.56, 0, 0x4f9288);
  const mScreen = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.68, 0.48)), monitorScreenMat);
  mScreen.position.set(0, 1.58, 0.128);
  monitor.add(mScreen);
  // IV pole beside monitor
  ctx.addCyl(monitor, 0.028, 0.028, 2.05, 8, metalSilverMat, 0.44, 1.06, -0.12, 0x7a8e94);
  ctx.addBox(monitor, 0.16, 0.26, 0.08, glassMat, 0.34, 1.88, -0.12, 0x8ab8c4);

  // West Wall Tall Sunlit Window + Gathered Butter-Yellow Curtains (`hospital_window_west`)
  const winWest = new THREE.Group();
  winWest.name = 'hospital_window_west';
  ctx.root.add(winWest);
  ctx.addBox(winWest, 0.18, 0.15, 3.04, wainscotMat, -hw + 0.06, 1.02, -2.05, 0xb8a890);
  ctx.addBox(winWest, 0.18, 0.15, 3.04, wainscotMat, -hw + 0.06, 3.45, -2.05, 0xb8a890);
  ctx.addBox(winWest, 0.18, 2.52, 0.15, wainscotMat, -hw + 0.06, 2.24, -3.48, 0xb8a890);
  ctx.addBox(winWest, 0.18, 2.52, 0.15, wainscotMat, -hw + 0.06, 2.24, -0.62, 0xb8a890);
  const wPane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.76, 2.34)), glassMat);
  wPane.rotation.y = Math.PI / 2;
  wPane.position.set(-hw + 0.02, 2.24, -2.05);
  winWest.add(wPane);
  // Curtain rod & soft butter-yellow curtains
  ctx.addCyl(winWest, 0.036, 0.036, 3.85, 10, metalSilverMat, -hw + 0.24, 3.62, -2.05, 0x869ea4).rotation.x = Math.PI / 2;
  ctx.addCyl(winWest, 0.24, 0.3, 3.05, 12, curtainMat, -hw + 0.26, 2.04, -3.54, 0xcab05c);
  ctx.addCyl(winWest, 0.24, 0.3, 3.05, 12, curtainMat, -hw + 0.26, 2.04, -0.56, 0xcab05c);
  // Cheerful potted corner plant by the hospital window (matching `hospital_room_clean_plate`)
  ctx.addSoftShadowDisc(winWest, -hw + 0.85, -4.18, 0.36, 0.36);
  ctx.addCyl(winWest, 0.25, 0.19, 0.42, 12, pillowPinkMat, -hw + 0.85, 0.21, -4.18, P.woodInk);
  ctx.addSphere(winWest, 0.32, leafMat, -hw + 0.85, 0.72, -4.18, 0x5a8c4a, [0.95, 1.35, 0.95]);
  ctx.addSphere(winWest, 0.22, leafMat, -hw + 0.68, 0.96, -4.08, 0x5a8c4a, [0.85, 1.2, 0.85]);
  ctx.addSphere(winWest, 0.22, leafMat, -hw + 1.02, 0.92, -4.12, 0x5a8c4a, [0.85, 1.2, 0.85]);

  // East Wall Pediatric Sink Cabinet & South Visitor Sofa + Hospital Door (`hospital_south_zone`)
  const southZone = new THREE.Group();
  southZone.name = 'hospital_south_zone';
  ctx.root.add(southZone);
  // East Sink & Medicine Cabinet
  ctx.addBox(southZone, 0.78, 0.86, 1.56, wainscotMat, hw - 0.44, 0.43, 1.4, 0x9aaea8);
  ctx.addBox(southZone, 0.82, 0.08, 1.62, bedMintMat, hw - 0.44, 0.88, 1.4, 0x6ea89a);
  ctx.addCyl(southZone, 0.04, 0.04, 0.24, 8, metalSilverMat, hw - 0.22, 1.04, 1.4, 0x7a8e94);
  ctx.addBox(southZone, 0.42, 0.92, 1.15, wainscotMat, hw - 0.24, 2.24, 1.4, 0x9aaea8);
  ctx.addBox(southZone, 0.04, 0.26, 0.08, crossCoralMat, hw - 0.46, 2.24, 1.4, null);
  ctx.addBox(southZone, 0.04, 0.08, 0.26, crossCoralMat, hw - 0.46, 2.24, 1.4, null);

  // South Visitor Butter-Yellow Sofa + Get-Well Bouquet Table
  ctx.addSoftShadowDisc(southZone, 1.85, 4.05, 1.45, 0.74);
  ctx.addBox(southZone, 2.45, 0.42, 1.04, curtainMat, 1.85, 0.34, 4.1, 0xcab05c);
  ctx.addBox(southZone, 2.45, 0.78, 0.24, curtainMat, 1.85, 0.82, 4.5, 0xcab05c);
  ctx.addBox(southZone, 0.24, 0.58, 1.04, curtainMat, 0.74, 0.58, 4.1, 0xcab05c);
  ctx.addBox(southZone, 0.24, 0.58, 1.04, curtainMat, 2.96, 0.58, 4.1, 0xcab05c);
  ctx.addBox(southZone, 0.42, 0.38, 0.2, pillowPinkMat, 1.22, 0.82, 4.28, 0xc28a86);
  // Small visitor plant table
  ctx.addCyl(southZone, 0.34, 0.34, 0.07, 16, woodOakMat, -0.25, 0.54, 4.12, P.woodInk);
  ctx.addCyl(southZone, 0.06, 0.08, 0.52, 10, woodOakMat, -0.25, 0.26, 4.12, P.woodInk);
  ctx.addCyl(southZone, 0.14, 0.11, 0.22, 10, bedMintMat, -0.25, 0.68, 4.12, 0x6ea89a);
  ctx.addSphere(southZone, 0.18, leafMat, -0.25, 0.88, 4.12, 0x5a8c4a);
  ctx.addSphere(southZone, 0.09, frameCoralMat, -0.18, 0.96, 4.08, P.woodInk);
  ctx.addSphere(southZone, 0.09, curtainMat, -0.32, 0.95, 4.16, 0xcab05c);

  // South-West Hospital Room Door with Observation Window
  ctx.addBox(southZone, 1.32, 2.48, 0.12, wainscotMat, -2.55, 1.24, hd - 0.06, 0x9aaea8);
  ctx.addBox(southZone, 1.12, 2.32, 0.14, bedMintMat, -2.55, 1.18, hd - 0.07, 0x6ea89a);
  ctx.addBox(southZone, 0.54, 0.64, 0.16, glassMat, -2.55, 1.72, hd - 0.08, 0x86a8aa);
  ctx.addSphere(southZone, 0.055, metalSilverMat, -2.14, 1.12, hd - 0.16, 0x7a8e94);

  // ---- ENRICHED PEDIATRIC WARD PROPS: DOCTOR DESK, ROLLING MED TROLLEY, KID TOY CORNER & GIRAFFE HEIGHT CHART ----
  // 1. Doctor's Checkup Workstation on East side (facing West toward center aisle, completely clear of Popo!)
  buildDetailedOfficeWorkstation(ctx, southZone, {
    name: 'hospital_doctor_desk',
    x: 3.42,
    z: -1.25,
    rotY: -Math.PI / 2,
    deskMat: bedMintMat,
    topMat: wainscotMat,
    chairMat: monitorTealMat,
    accentMat: frameCoralMat,
    inkHex: P.woodInk,
    theme: 'hospital',
  });

  // 2. Giraffe Pediatric Growth Height Chart on East-North wall
  buildEducationalWallPoster(ctx, southZone, {
    name: 'hospital_height_chart',
    x: hw - 0.08,
    y: 1.95,
    z: -3.15,
    width: 0.78,
    height: 1.62,
    rotY: -Math.PI / 2,
    kind: 'height_chart',
    frameMat: woodOakMat,
    inkHex: P.woodInk,
    maxAnisotropy,
  });

  // 3. Rolling 2-Tier Medical Supply Trolley beside West window
  const medTrolley = new THREE.Group();
  medTrolley.name = 'hospital_med_trolley';
  medTrolley.position.set(-3.78, 0, -1.65);
  southZone.add(medTrolley);
  ctx.addSoftShadowDisc(medTrolley, 0, 0, 0.52, 0.42);
  ctx.addRoundedBox(medTrolley, 0.78, 0.06, 0.50, 0.02, bedMintMat, 0, 0.24, 0, 0x6ea89a);
  ctx.addRoundedBox(medTrolley, 0.78, 0.06, 0.50, 0.02, bedMintMat, 0, 0.78, 0, 0x6ea89a);
  for (const [tx, tz] of [
    [-0.34, -0.20],
    [0.34, -0.20],
    [-0.34, 0.20],
    [0.34, 0.20],
  ]) {
    ctx.addCyl(medTrolley, 0.02, 0.02, 0.84, 8, metalSilverMat, tx, 0.46, tz, 0x7a8e94);
    ctx.addSphere(medTrolley, 0.04, metalSilverMat, tx, 0.04, tz, 0x7a8e94);
  }
  // Bandage box, cotton jar & pastel medicine bottles on top tier
  ctx.addBox(medTrolley, 0.26, 0.14, 0.18, wainscotMat, -0.18, 0.88, 0, 0x9aaea8);
  ctx.addBox(medTrolley, 0.10, 0.03, 0.02, crossCoralMat, -0.18, 0.88, 0.10, null);
  ctx.addBox(medTrolley, 0.03, 0.10, 0.02, crossCoralMat, -0.18, 0.88, 0.10, null);
  ctx.addCyl(medTrolley, 0.06, 0.06, 0.16, 12, glassMat, 0.10, 0.89, -0.06, 0x8ab8c4);
  ctx.addCyl(medTrolley, 0.04, 0.04, 0.12, 10, monitorTealMat, 0.24, 0.87, 0.08, 0x4f9288);
  ctx.addCyl(medTrolley, 0.04, 0.04, 0.11, 10, pillowPinkMat, 0.14, 0.865, 0.12, 0xc28a86);

  // 4. Pediatric Play & Get-Well Corner on West-Mid (kids' table, 2 stools, teddy bear, blocks & floating balloons!)
  const toyCorner = new THREE.Group();
  toyCorner.name = 'hospital_toy_corner';
  toyCorner.position.set(-3.45, 0, 1.55);
  southZone.add(toyCorner);
  ctx.addSoftShadowDisc(toyCorner, 0, 0, 0.86, 0.86);
  ctx.addCyl(toyCorner, 0.56, 0.56, 0.07, 18, woodOakMat, 0, 0.54, 0, P.woodInk);
  for (const ang of [0.6, 2.1, 3.7, 5.2]) {
    ctx.addCyl(toyCorner, 0.028, 0.022, 0.52, 8, woodOakMat, Math.cos(ang) * 0.36, 0.26, Math.sin(ang) * 0.36, P.woodInk);
  }
  // 2 round pastel toddler stools
  for (const [sx, sz, smat] of [
    [0.64, -0.22, curtainMat],
    [0.52, 0.48, pillowPinkMat],
  ] as const) {
    ctx.addCyl(toyCorner, 0.18, 0.18, 0.055, 14, smat, sx, 0.34, sz, P.woodInk);
    ctx.addCyl(toyCorner, 0.035, 0.05, 0.32, 10, woodOakMat, sx, 0.16, sz, P.woodInk);
  }
  // Coloring book, crayon cup & plush get-well teddy bear on play table
  ctx.addBox(toyCorner, 0.32, 0.03, 0.24, wainscotMat, -0.14, 0.59, 0.12, 0xbab09c);
  ctx.addBox(toyCorner, 0.11, 0.11, 0.11, frameCoralMat, 0.18, 0.63, -0.12, P.woodInk);
  ctx.addBox(toyCorner, 0.10, 0.10, 0.10, bedMintMat, 0.20, 0.73, -0.12, 0x6ea89a).rotation.y = 0.25;
  ctx.addSphere(toyCorner, 0.11, woodOakMat, -0.18, 0.67, -0.16, P.woodInk, [1, 1.1, 0.9]);
  ctx.addSphere(toyCorner, 0.085, woodOakMat, -0.18, 0.81, -0.16, P.woodInk);
  ctx.addSphere(toyCorner, 0.03, woodOakMat, -0.25, 0.88, -0.16, P.woodInk);
  ctx.addSphere(toyCorner, 0.03, woodOakMat, -0.11, 0.88, -0.16, P.woodInk);
  // 3 Cheerful Floating Pastel "Get Well" Balloons anchored beside play table!
  const balloonAnchorX = -0.64;
  const balloonAnchorZ = -0.35;
  ctx.addCyl(toyCorner, 0.08, 0.10, 0.08, 12, frameCoralMat, balloonAnchorX, 0.04, balloonAnchorZ, P.woodInk);
  const balloons: Array<{dx: number; dy: number; dz: number; mat: THREE.Material}> = [
    {dx: -0.10, dy: 1.78, dz: -0.04, mat: pillowPinkMat},
    {dx: 0.12, dy: 1.94, dz: 0.05, mat: curtainMat},
    {dx: -0.02, dy: 2.12, dz: -0.08, mat: monitorTealMat},
  ];
  for (const b of balloons) {
    ctx.addTubeCurve(
      toyCorner,
      [
        [balloonAnchorX, 0.08, balloonAnchorZ],
        [balloonAnchorX + b.dx * 0.5, b.dy * 0.52, balloonAnchorZ + b.dz * 0.5],
        [balloonAnchorX + b.dx, b.dy - 0.16, balloonAnchorZ + b.dz],
      ],
      0.008,
      wainscotMat,
      10,
      6,
      null,
    );
    ctx.addSphere(toyCorner, 0.16, b.mat, balloonAnchorX + b.dx, b.dy, balloonAnchorZ + b.dz, P.woodInk, [0.92, 1.12, 0.92]);
  }

  // Round Soft Ceiling Dome Lights (`hospital_ceiling_lamp`)
  const cLamp = new THREE.Group();
  cLamp.name = 'hospital_ceiling_lamp';
  cLamp.position.set(0, H, -0.6);
  ctx.addCyl(cLamp, 0.42, 0.42, 0.08, 20, bedMintMat, 0, -0.04, 0, 0x6ea89a);
  ctx.addSphere(cLamp, 0.34, lampShadeMat, 0, -0.1, 0, null, [1.0, 0.42, 1.0]);
  ctx.addCyl(cLamp, 0.34, 0.34, 0.07, 18, bedMintMat, 0, -0.035, 2.4, 0x6ea89a);
  ctx.addSphere(cLamp, 0.27, lampShadeMat, 0, -0.09, 2.4, null, [1.0, 0.42, 1.0]);
  ctx.root.add(cLamp);

  return ctx.createHandle(bounds);
}
