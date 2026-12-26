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

/* ========================================================================== *
 * Exact 2.5D-matched Palettes (sampled from clean room plates)
 * ========================================================================== */

export const FULL3D_BEDROOM_25D_PALETTE = {
  stripeYellow: 0xf8eeae,
  stripePistachio: 0xdce5b8,
  baseboardCream: 0xfaf5e6,
  floorApricot: 0xf6ba74,
  floorInk: 0xc47c42,
  loftBeamCoral: 0xd87c54,
  stairStepHoney: 0xe59a5c,
  stairPostSage: 0xb8cfa0,
  cubbyWood: 0xc99768,
  windowCoral: 0xf29a72,
  curtainPeach: 0xfbc7a6,
  rugCream: 0xf8f1dc,
  rugLavender: 0xd6c2df,
  bedDuvetMint: 0xa7d8cf,
  woodInk: 0x9c5e36,
} as const;

export const FULL3D_KITCHEN_25D_PALETTE = {
  upperWallSage: 0xbfd0b6,
  tileYellow: 0xf7e48c,
  lowerWallCream: 0xf7eed8,
  floorHoney: 0xf1b269,
  cabinetOak: 0xf2bc82,
  counterOak: 0xf0b878,
  fridgeCoral: 0xf4967a,
  fridgeHandleBlue: 0xb8d4dc,
  windowCream: 0xfaf3e2,
  runnerPeach: 0xf3c4b2,
  woodInk: 0x9c6036,
} as const;

export const FULL3D_BATHROOM_25D_PALETTE = {
  upperWallAqua: 0xbce4dc,
  upperStripeLight: 0xcbece5,
  tileCream: 0xfdf5e2,
  tileDiamond: 0xd6aa7e,
  dadoOak: 0xd99f6b,
  floorCream: 0xf8e5cc,
  floorPattern: 0xedc89d,
  bathMatPeach: 0xf6b08a,
  tubPorcelain: 0xfffaf0,
  waterAqua: 0xb8e6f0,
  duckYellow: 0xfde068,
  towelYellow: 0xfae078,
  woodInk: 0x98613a,
} as const;

/* ========================================================================== *
 * Pure Bounds & Furniture Footprints (for camera safety & unit tests)
 * ========================================================================== */

export function computeFull3DBedroomBounds(floorY: number): Full3DRoomBounds {
  const width = 10.0;
  const depth = 10.0;
  const height = 4.95;
  return {
    width,
    depth,
    height,
    halfW: width * 0.5,
    halfD: depth * 0.5,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 48,
    defaultRadius: 3.9,
    minDistance: 1.65,
    maxDistance: 4.25,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.54,
  };
}

export function getFull3DBedroomFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'bed', minX: -1.55, maxX: 0.85, minZ: -4.45, maxZ: -2.25},
    {id: 'nightstand', minX: -2.55, maxX: -1.65, minZ: -4.65, maxZ: -3.75},
    {id: 'loft_stairs', minX: 2.0, maxX: 4.95, minZ: -4.92, maxZ: -0.9},
    {id: 'wardrobe', minX: -4.45, maxX: -2.55, minZ: 3.75, maxZ: 4.88},
    {id: 'study_desk', minX: 1.45, maxX: 3.85, minZ: 3.65, maxZ: 4.88},
    {id: 'toy_chest', minX: -1.85, maxX: -0.45, minZ: 3.85, maxZ: 4.75},
  ];
}

export function computeFull3DKitchenBounds(floorY: number): Full3DRoomBounds {
  const width = 10.0;
  const depth = 10.0;
  const height = 4.5;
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
    targetY: floorY + 1.08,
    cameraY: floorY + 1.5,
  };
}

export function getFull3DKitchenFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'retro_fridge', minX: -4.85, maxX: -3.45, minZ: -4.85, maxZ: -3.45},
    {id: 'sink_counter', minX: -3.15, maxX: 3.65, minZ: -4.92, maxZ: -3.55},
    {id: 'stove_unit', minX: 3.85, maxX: 4.92, minZ: -2.15, maxZ: -0.65},
    {id: 'dining_table', minX: 0.45, maxX: 3.25, minZ: 1.95, maxZ: 4.25},
    {id: 'pantry_shelf', minX: -4.45, maxX: -2.15, minZ: 4.05, maxZ: 4.92},
  ];
}

export function computeFull3DBathroomBounds(floorY: number): Full3DRoomBounds {
  const width = 9.2;
  const depth = 9.2;
  const height = 4.4;
  return {
    width,
    depth,
    height,
    halfW: width * 0.5,
    halfD: depth * 0.5,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 48,
    defaultRadius: 3.45,
    minDistance: 1.55,
    maxDistance: 3.85,
    targetY: floorY + 1.08,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DBathroomFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'bathtub', minX: -1.85, maxX: 1.05, minZ: -4.25, maxZ: -2.45},
    {id: 'vanity_sink', minX: 3.45, maxX: 4.55, minZ: -2.45, maxZ: -0.85},
    {id: 'linen_cabinet', minX: -3.85, maxX: -2.35, minZ: 3.45, maxZ: 4.48},
    {id: 'laundry_hamper', minX: 2.35, maxX: 3.45, minZ: 3.45, maxZ: 4.35},
  ];
}

/* ========================================================================== *
 * Shared Procedural Texture Helpers for Batch 1 Rooms
 * ========================================================================== */

function createPlankFloorTex(
  anisotropy: number,
  baseHex: string,
  planks: string[],
  seamHex: string,
  seed: number,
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
        ctx.strokeStyle = 'rgba(202, 134, 72, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + rowH * 0.45);
        ctx.lineTo(x + 150, y + rowH * 0.48);
        ctx.stroke();
        ctx.fillStyle = seamHex;
        ctx.fillRect(x + 168.2, y, 1.8, rowH);
      }
      ctx.fillStyle = seamHex;
      ctx.fillRect(0, y + rowH - 1.8, W, 1.8);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.5, repeatY: 3.5, anisotropy});
}

function createVerticalStripesTex(
  anisotropy: number,
  colorA: string,
  colorB: string,
  seamColor: string,
  stripes = 8,
  repeatX = 2.6,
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
      ctx.fillStyle = seamColor;
      ctx.fillRect(i * sw, 0, 2, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY: 1, anisotropy});
}

function createBedroomOvalRugTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d6c2df';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#f8f1dc';
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S * 0.415, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b49cc4';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Signature wavy lilac & peach ribbons from `bedroom_cozy_clean_plate`
    const drawWave = (xCenter: number, color: string, amp: number, phase: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let y = 70; y <= S - 70; y += 8) {
        const x = xCenter + Math.sin(y * 0.042 + phase) * amp;
        if (y === 70) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    ctx.save();
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S * 0.4, 0, Math.PI * 2);
    ctx.clip();
    drawWave(S * 0.28, '#cfc2df', 18, 0.2);
    drawWave(S * 0.43, '#f0cb94', 18, 1.4);
    drawWave(S * 0.58, '#c6b6dc', 18, 2.5);
    drawWave(S * 0.73, '#f0cb94', 16, 3.6);
    ctx.restore();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createRainbowArtTex(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e4f5fb';
    ctx.fillRect(0, 0, W, H);
    const arcs = [
      {r: 82, c: '#f59b94'},
      {r: 68, c: '#fbd18c'},
      {r: 54, c: '#f7ec98'},
      {r: 40, c: '#a9df9e'},
      {r: 26, c: '#a4d4f2'},
    ];
    for (const a of arcs) {
      ctx.strokeStyle = a.c;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.64, a.r, Math.PI, 0);
      ctx.stroke();
    }
    // Fluffy white clouds at rainbow ends
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#c8b4a0';
    ctx.lineWidth = 3;
    const drawCloud = (cx: number, cy: number) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.arc(cx - 18, cy + 6, 16, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy + 6, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    drawCloud(W * 0.26, H * 0.68);
    drawCloud(W * 0.74, H * 0.68);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createKitchenBacksplashTex(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(8123);
  if (ctx) {
    ctx.fillStyle = '#fbf4d0';
    ctx.fillRect(0, 0, W, H);
    const cols = 10;
    const rows = 4;
    const tw = W / cols;
    const th = H / rows;
    const shades = ['#f7e48c', '#f8e99b', '#f4de80', '#f9eb9e'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
        ctx.fillRect(c * tw + 2.5, r * th + 2.5, tw - 5, th - 5);
        ctx.fillStyle = 'rgba(255, 252, 232, 0.35)';
        ctx.fillRect(c * tw + 5, r * th + 5, tw - 14, 5);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.4, repeatY: 1, anisotropy});
}

function createKitchenRunnerTex(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8eed6';
    ctx.fillRect(0, 0, W, H);
    // Warm blush-peach end stripes matching `kitchen_sunny_clean_plate`
    ctx.fillStyle = '#f3c4b2';
    ctx.fillRect(28, 16, 76, H - 32);
    ctx.fillRect(W - 104, 16, 76, H - 32);
    ctx.strokeStyle = '#d8a68c';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    // Subtle woven speckles
    ctx.fillStyle = 'rgba(214, 168, 130, 0.35)';
    for (let x = 36; x < W - 36; x += 24) {
      for (let y = 34; y < H - 34; y += 26) {
        ctx.fillRect(x, y, 6, 3);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createFruitArtTex(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 320;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#faf5e4';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#eef4d8';
    ctx.fillRect(20, 20, W - 40, H - 40);
    // Orange
    ctx.fillStyle = '#f5a958';
    ctx.beginPath();
    ctx.arc(166, 118, 34, 0, Math.PI * 2);
    ctx.fill();
    // Pear
    ctx.fillStyle = '#c4dc7c';
    ctx.beginPath();
    ctx.arc(88, 126, 24, 0, Math.PI * 2);
    ctx.arc(88, 96, 15, 0, Math.PI * 2);
    ctx.fill();
    // Red apple
    ctx.fillStyle = '#ee7b6e';
    ctx.beginPath();
    ctx.arc(98, 214, 28, 0, Math.PI * 2);
    ctx.fill();
    // Melon slice
    ctx.fillStyle = '#9cd688';
    ctx.beginPath();
    ctx.arc(164, 214, 34, 0.1 * Math.PI, 0.85 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8e294';
    ctx.beginPath();
    ctx.arc(164, 210, 24, 0.15 * Math.PI, 0.8 * Math.PI);
    ctx.closePath();
    ctx.fill();
    // Leaves
    ctx.fillStyle = '#7bb868';
    ctx.beginPath();
    ctx.ellipse(168, 76, 12, 6, -0.4, 0, Math.PI * 2);
    ctx.ellipse(104, 180, 11, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createBathroomWallTileTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e2be96';
    ctx.fillRect(0, 0, S, S);
    const n = 4;
    const step = S / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        ctx.fillStyle = '#fdf5e2';
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
        // Subtle glossy tile corner shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(c * step + 10, r * step + 10, step * 0.45, 7);
      }
    }
    // Signature honey-tan diamond dots at tile intersections (matching `bathroom_pastel_clean_plate`)
    ctx.fillStyle = '#d6aa7e';
    for (let r = 0; r <= n; r++) {
      for (let c = 0; c <= n; c++) {
        const cx = c * step;
        const cy = r * step;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + 8, cy);
        ctx.lineTo(cx, cy + 8);
        ctx.lineTo(cx - 8, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 5.2, repeatY: 1.35, anisotropy});
}

function createBathroomFloorTileTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d6a97c';
    ctx.fillRect(0, 0, S, S);
    const n = 2;
    const step = S / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const x = c * step;
        const y = r * step;
        ctx.fillStyle = '#f8e5cc';
        ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
        // Vintage pastel caramel quatrefoil petal motif matching `bathroom_pastel_clean_plate`
        ctx.fillStyle = '#edc89d';
        const cx = x + step / 2;
        const cy = y + step / 2;
        const offsets = [
          [0, -48],
          [0, 48],
          [-48, 0],
          [48, 0],
        ];
        for (const [ox, oy] of offsets) {
          ctx.beginPath();
          ctx.ellipse(cx + ox, cy + oy, ox === 0 ? 30 : 42, oy === 0 ? 30 : 42, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#f8e5cc';
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4.0, repeatY: 4.0, anisotropy});
}

function createDuckArtTex(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e0f4f2';
    ctx.fillRect(0, 0, W, H);
    // Bubbles
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [bx, by, br] of [
      [62, 70, 18],
      [190, 66, 22],
      [204, 118, 12],
      [54, 130, 12],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cute duck silhouette
    ctx.fillStyle = '#fde068';
    ctx.beginPath();
    ctx.ellipse(126, 166, 52, 34, 0, 0, Math.PI * 2);
    ctx.arc(154, 118, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f49a52';
    ctx.beginPath();
    ctx.ellipse(186, 122, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4f3a2a';
    ctx.beginPath();
    ctx.arc(162, 112, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

/* ========================================================================== *
 * 1. FULL 3D BEDROOM (`bedroom_cozy` — Kamar Tidur)
 * ========================================================================== */

export function buildFull3DBedroom(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DBedroomBounds(floorY);
  const P = FULL3D_BEDROOM_25D_PALETTE;
  const ctx = createFull3DRoomContext(
    'full3d_bedroom_cozy',
    floorY,
    [-4.6, 0.8, -2.5, 2.2],
    [0, 3.3, -1.0],
  );

  ctx.buildSkyAndBackyard({
    seed: 5101,
    fenceNorthZ: -12.4,
    fenceWestX: -8.6,
    treePositions: [
      {x: -7.2, z: -0.6, scale: 1.15},
      {x: -7.6, z: -4.8, scale: 1.05},
      {x: -7.0, z: 4.2, scale: 1.1},
      {x: -0.5, z: 8.6, scale: 1.1},
      {x: 3.4, z: 8.4, scale: 1.0},
    ],
  });

  const wallStripeTex = ctx.trackTex(
    createVerticalStripesTex(maxAnisotropy, '#f8eeae', '#dce5b8', 'rgba(196, 178, 128, 0.35)', 8, 2.8),
  );
  const loftMintStripeTex = ctx.trackTex(
    createVerticalStripesTex(maxAnisotropy, '#bce0d0', '#cde9dc', 'rgba(138, 176, 158, 0.32)', 8, 1.8),
  );
  const floorTex = ctx.trackTex(
    createPlankFloorTex(
      maxAnisotropy,
      '#f6ba74',
      ['#f6ba74', '#f8c482', '#f2b168', '#f9c88a'],
      'rgba(190, 122, 62, 0.52)',
      5102,
    ),
  );
  const rugTex = ctx.trackTex(createBedroomOvalRugTex(maxAnisotropy));
  const rainbowTex = ctx.trackTex(createRainbowArtTex(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(202, 236, 252, 0.22)'));

  const wallMat = ctx.createCelMat({colorHex: 0xffffff, map: wallStripeTex, shadowTintHex: 0xebdcb8, flatness: 0.86});
  const loftMintWallMat = ctx.createCelMat({colorHex: 0xffffff, map: loftMintStripeTex, shadowTintHex: 0xa2ccb8, flatness: 0.86});
  const loftHallBackMat = ctx.createCelMat({colorHex: 0xefeaf4, shadowTintHex: 0xd8d0e4, flatness: 0.88});
  const loftAlcoveMat = ctx.createCelMat({colorHex: 0xd8dce8, shadowTintHex: 0xbec4d6, flatness: 0.9});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfdf6e6, shadowTintHex: 0xf2e4cc, flatness: 0.9});
  const creamTrimMat = ctx.createCelMat({colorHex: P.baseboardCream, shadowTintHex: 0xe6dac4, flatness: 0.82});
  const floorMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xe8bc88, flatness: 0.88, sunPool: true});
  const loftFloorMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xe4b57e, flatness: 0.86});
  const loftBeamMat = ctx.createCelMat({colorHex: P.loftBeamCoral, shadowTintHex: 0xc26e4a, flatness: 0.74});
  const stairStepMat = ctx.createCelMat({colorHex: P.stairStepHoney, shadowTintHex: 0xd0894f, flatness: 0.74});
  const stairPostSageMat = ctx.createCelMat({colorHex: P.stairPostSage, shadowTintHex: 0x9fb88a, flatness: 0.78});
  const cubbyMat = ctx.createCelMat({colorHex: P.cubbyWood, shadowTintHex: 0xb08056, flatness: 0.74});
  const windowCoralMat = ctx.createCelMat({colorHex: P.windowCoral, shadowTintHex: 0xd8825c, flatness: 0.76});
  const curtainMat = ctx.createCelMat({colorHex: P.curtainPeach, shadowTintHex: 0xe3ac8c, flatness: 0.76});
  const duvetMat = ctx.createCelMat({colorHex: P.bedDuvetMint, shadowTintHex: 0x86baa8, flatness: 0.74});
  const woodOakMat = ctx.createCelMat({colorHex: 0xeba464, shadowTintHex: 0xd18c52, flatness: 0.74});
  const pillowYellowMat = ctx.createCelMat({colorHex: 0xfbe28e, shadowTintHex: 0xe5c874, flatness: 0.76});
  const pillowCoralMat = ctx.createCelMat({colorHex: 0xf6b69c, shadowTintHex: 0xdc9a80, flatness: 0.76});
  const pillowCreamMat = ctx.createCelMat({colorHex: 0xfbf3e0, shadowTintHex: 0xe4d8c0, flatness: 0.78});
  const wardrobeMintMat = ctx.createCelMat({colorHex: 0xb6e1d2, shadowTintHex: 0x92c4b4, flatness: 0.76});
  const loftWindowRoseMat = ctx.createCelMat({colorHex: 0xc8747c, shadowTintHex: 0xae5f68, flatness: 0.76});
  const stainedPinkMat = ctx.createCelMat({colorHex: 0xf5b8c2, shadowTintHex: 0xe09aa6, flatness: 0.88});
  const stainedMintMat = ctx.createCelMat({colorHex: 0xbce6d6, shadowTintHex: 0x9ed2be, flatness: 0.88});
  const loftRunnerMat = ctx.createCelMat({colorHex: P.rugLavender, shadowTintHex: 0xbda6c8, flatness: 0.86});
  const lampShadeMat = ctx.createCelMat({colorHex: 0xfff0b2, shadowTintHex: 0xebd492, flatness: 0.85, emissiveBoost: 0.28});
  ctx.registerEmissiveLampMat(lampShadeMat, 0.25, 0.92);
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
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
  const loftY = 2.48;
  const loftBackZ = -9.4;
  const landingBackZ = -6.35;
  const loftLeftX = -3.35;
  const loftRightX = 2.35;

  // Ground Floor & Main Ceiling
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'hardwood_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  // Lower North Wall (y: 0 .. loftY) — ABOVE loftY the room opens into the real 3D 2nd floor!
  ctx.addBox(arch, W, loftY, 0.16, wallMat, 0, loftY * 0.5, -hd - 0.06, null);
  // Left Upper Framing Pier flanking the open 2nd-floor balcony (x: -5.0 .. loftLeftX)
  const leftPierW = loftLeftX - -hw;
  ctx.addBox(arch, leftPierW, H - loftY, 0.16, wallMat, -hw + leftPierW * 0.5, loftY + (H - loftY) * 0.5, -hd - 0.06, null);

  // East Wall: lower wall (z: -5..5) + upper wall extending seamlessly past stair landing to landingBackZ
  ctx.addBox(arch, 0.14, loftY, D, wallMat, hw + 0.05, loftY * 0.5, 0, null);
  const eastUpperDepth = hd - landingBackZ;
  ctx.addBox(
    arch,
    0.14,
    H - loftY,
    eastUpperDepth,
    wallMat,
    hw + 0.05,
    loftY + (H - loftY) * 0.5,
    (hd + landingBackZ) * 0.5,
    null,
  );

  // West Wall with real open window cut-out (z: -3.2 .. -0.2, y: 1.05 .. 3.05) so coral window & peach curtain frame the Depan view!
  ctx.addBox(arch, 0.14, H, 1.8, wallMat, -hw - 0.05, H / 2, -4.1, null);
  ctx.addBox(arch, 0.14, H, 5.2, wallMat, -hw - 0.05, H / 2, 2.4, null);
  ctx.addBox(arch, 0.14, 1.05, 3.0, wallMat, -hw - 0.05, 0.525, -1.7, null);
  ctx.addBox(arch, 0.14, H - 3.05, 3.0, wallMat, -hw - 0.05, 3.05 + (H - 3.05) / 2, -1.7, null);

  // South Wall with real open sunny window cut-out (x: -1.2 .. 1.2, y: 1.25 .. 3.15)
  ctx.addBox(arch, 3.8, H, 0.14, wallMat, -3.1, H / 2, hd + 0.05, null);
  ctx.addBox(arch, 3.8, H, 0.14, wallMat, 3.1, H / 2, hd + 0.05, null);
  ctx.addBox(arch, 2.4, 1.25, 0.14, wallMat, 0, 0.625, hd + 0.05, null);
  ctx.addBox(arch, 2.4, H - 3.15, 0.14, wallMat, 0, 3.15 + (H - 3.15) / 2, hd + 0.05, null);

  // Cream baseboards & mid-upper dado rail around ground-floor perimeter
  ctx.addBox(arch, W, 0.22, 0.08, creamTrimMat, 0, 0.11, -hd + 0.04, 0xc2aa8e);
  ctx.addBox(arch, W, 0.22, 0.08, creamTrimMat, 0, 0.11, hd - 0.04, 0xc2aa8e);
  ctx.addBox(arch, 0.08, 0.22, D, creamTrimMat, -hw + 0.04, 0.11, 0, 0xc2aa8e);
  ctx.addBox(arch, 0.08, 0.22, D, creamTrimMat, hw - 0.04, 0.11, 0, 0xc2aa8e);
  ctx.addBox(arch, W - 1.45, 0.09, 0.08, creamTrimMat, -0.725, 2.22, -hd + 0.04, 0xc2aa8e);

  // Center Oval Lavender-Border Rug (strictly >= 0.02 above floor!)
  const rugGroup = new THREE.Group();
  rugGroup.name = 'bedroom_oval_rug';
  rugGroup.position.set(0, 0.024, 0.32);
  const rugMat = ctx.createCelMat({colorHex: 0xffffff, map: rugTex, shadowTintHex: 0xe6d8c4, flatness: 0.9});
  const rugMesh = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(2.05, 2.08, 0.02, 40)), rugMat);
  rugMesh.scale.set(1.18, 1, 0.8);
  ctx.addInkEdges(rugMesh, 0xb59ec4, 30, 0.65);
  rugGroup.add(rugMesh);
  ctx.root.add(rugGroup);

  // Real 3D Second Floor Mezzanine & Recessed Upper Hallway (`bedroom_mezzanine` + `bedroom_second_floor`)
  const loft = new THREE.Group();
  loft.name = 'bedroom_mezzanine';
  ctx.root.add(loft);

  const secondFloor = new THREE.Group();
  secondFloor.name = 'bedroom_second_floor';
  loft.add(secondFloor);

  const loftHallW = loftRightX - loftLeftX; // 5.70
  const loftHallCenterX = (loftLeftX + loftRightX) * 0.5; // -0.50
  const loftHallD = -hd - loftBackZ; // 4.40
  const loftHallCenterZ = (-hd + loftBackZ) * 0.5; // -7.20
  const loftH = H - loftY; // 2.47

  // 1) Solid 3D 2nd Floor Hardwood Deck (strictly flush behind North wall — zero front protrusion!)
  const deckGroup = new THREE.Group();
  deckGroup.name = 'bedroom_second_floor_deck';
  deckGroup.position.set(0, loftY, 0);
  secondFloor.add(deckGroup);
  // Main loft corridor floor slab (z: -5.06 .. -9.4, top flush at world y = loftY)
  const deckMainD = -5.06 - loftBackZ;
  ctx.addBox(
    deckGroup,
    loftHallW + 0.14,
    0.16,
    deckMainD,
    loftFloorMat,
    loftHallCenterX,
    -0.08,
    (-5.06 + loftBackZ) * 0.5,
    P.woodInk,
  );
  // Right-side stair landing deck behind North wall (z: -5.04 .. landingBackZ)
  const landingW = hw - loftRightX; // 2.65
  const landingD = -5.04 - landingBackZ; // 1.31
  ctx.addBox(
    deckGroup,
    landingW + 0.1,
    0.16,
    landingD,
    loftFloorMat,
    loftRightX + landingW * 0.5,
    -0.08,
    (-5.04 + landingBackZ) * 0.5,
    P.woodInk,
  );
  // Stairway top-step bridge strictly inside the stair opening (x: 3.55 .. 5.0, z: -4.76 .. -5.06)
  ctx.addBox(deckGroup, 1.45, 0.16, 0.3, loftFloorMat, 4.275, -0.08, -4.91, P.woodInk);
  // Pastel lavender upstairs hallway runner rug sitting cleanly above the 2nd-floor planks
  ctx.addBox(deckGroup, 2.0, 0.024, 3.1, loftRunnerMat, loftHallCenterX, 0.016, -7.2, 0xa892b6);
  ctx.addBox(deckGroup, 1.55, 0.026, 2.65, pillowCreamMat, loftHallCenterX, 0.018, -7.2, 0xc8b8a4);

  // 2) Front Mezzanine Parapet Wall & Coral-Terracotta Balcony Rail (open at right for stair entry!)
  const railSpanW = 3.54 - -hw; // 8.54 (x: -5.0 .. +3.54)
  const railCenterX = -hw + railSpanW * 0.5; // -0.73
  ctx.addBox(secondFloor, railSpanW, 0.24, 0.16, wallMat, railCenterX, loftY + 0.12, -hd - 0.06, null);
  ctx.addBox(secondFloor, railSpanW + 0.04, 0.2, 0.28, loftBeamMat, railCenterX, loftY + 0.28, -hd + 0.02, P.woodInk);
  // Crisp vertical coral corner cap where balcony rail transitions to the staircase stringer
  ctx.addBox(secondFloor, 0.2, 0.36, 0.28, loftBeamMat, 3.52, loftY + 0.18, -hd + 0.02, P.woodInk);

  // 3) 2nd Floor Recessed Hallway Walls (Left Yellow-Striped, Right Mint-Striped, Back Landing & Far Hallway)
  // Left Loft Corridor Wall (x = loftLeftX, z: -hd .. loftBackZ)
  ctx.addBox(secondFloor, 0.16, loftH, loftHallD, wallMat, loftLeftX - 0.08, loftY + loftH * 0.5, loftHallCenterZ, null);
  ctx.addBox(secondFloor, 0.06, 0.2, loftHallD, creamTrimMat, loftLeftX + 0.03, loftY + 0.1, loftHallCenterZ, 0xc2aa8e);

  // Tall Cream-Framed 4-Panel Wooden Loft Door on Left Loft Wall (matching 2.5D plate upper-left!)
  const loftDoor = new THREE.Group();
  loftDoor.name = 'bedroom_loft_door';
  loftDoor.position.set(loftLeftX + 0.05, loftY, -5.85);
  secondFloor.add(loftDoor);
  ctx.addBox(loftDoor, 0.12, 1.92, 1.08, creamTrimMat, 0, 0.96, 0, 0xb29a80);
  ctx.addBox(loftDoor, 0.1, 1.74, 0.84, cubbyMat, 0.03, 0.91, 0, P.woodInk);
  // Four recessed door panels + brass doorknob
  for (const [py, pz] of [
    [1.34, -0.2],
    [1.34, 0.2],
    [0.54, -0.2],
    [0.54, 0.2],
  ]) {
    ctx.addBox(loftDoor, 0.04, 0.54, 0.3, woodOakMat, 0.08, py, pz, P.woodInk);
  }
  ctx.addSphere(loftDoor, 0.045, pillowYellowMat, 0.12, 0.9, 0.3, P.woodInk);

  // Right Stair Landing Back Wall (mint-aqua vertical stripes, z = landingBackZ, x: loftRightX .. hw)
  ctx.addBox(
    secondFloor,
    landingW + 0.16,
    loftH,
    0.16,
    loftMintWallMat,
    loftRightX + landingW * 0.5,
    loftY + loftH * 0.5,
    landingBackZ - 0.08,
    null,
  );
  ctx.addBox(
    secondFloor,
    landingW,
    0.2,
    0.06,
    creamTrimMat,
    loftRightX + landingW * 0.5,
    loftY + 0.1,
    landingBackZ + 0.03,
    0xc2aa8e,
  );
  // East stair landing baseboard
  ctx.addBox(
    secondFloor,
    0.06,
    0.2,
    -4.78 - landingBackZ,
    creamTrimMat,
    hw - 0.03,
    loftY + 0.1,
    (-4.78 + landingBackZ) * 0.5,
    0xc2aa8e,
  );

  // Large Rose-Terracotta Stained-Glass Loft Window on Stair Landing Back Wall (iconic upper-right feature!)
  const roseWinBig = new THREE.Group();
  roseWinBig.name = 'bedroom_loft_window_rose';
  roseWinBig.position.set(3.22, loftY + 1.12, landingBackZ + 0.06);
  secondFloor.add(roseWinBig);
  ctx.addBox(roseWinBig, 1.56, 1.72, 0.14, loftWindowRoseMat, 0, 0, 0, 0x8e4c54);
  // Two large bright center cream panes
  ctx.addBox(roseWinBig, 0.48, 0.86, 0.16, pillowCreamMat, -0.32, 0.04, 0.01, 0xb28a8c);
  ctx.addBox(roseWinBig, 0.48, 0.86, 0.16, pillowCreamMat, 0.32, 0.04, 0.01, 0xb28a8c);
  // Colorful pastel stained-glass top & bottom accent panes (pink & mint!)
  for (const [px, py, mat] of [
    [-0.46, 0.64, stainedPinkMat],
    [-0.16, 0.64, stainedMintMat],
    [0.16, 0.64, stainedPinkMat],
    [0.46, 0.64, stainedMintMat],
    [-0.46, -0.58, stainedMintMat],
    [-0.16, -0.58, stainedPinkMat],
    [0.16, -0.58, stainedMintMat],
    [0.46, -0.58, stainedPinkMat],
  ] as const) {
    ctx.addBox(roseWinBig, 0.24, 0.24, 0.16, mat, px, py, 0.01, 0xa2666e);
  }

  // Right Recessed Loft Corridor Wall (mint-aqua stripes, x = loftRightX, z: landingBackZ .. loftBackZ)
  const rightHallD = landingBackZ - loftBackZ; // 3.05
  const rightHallCenterZ = (landingBackZ + loftBackZ) * 0.5; // -7.875
  ctx.addBox(secondFloor, 0.16, loftH, rightHallD, loftMintWallMat, loftRightX + 0.08, loftY + loftH * 0.5, rightHallCenterZ, null);
  ctx.addBox(secondFloor, 0.06, 0.2, rightHallD, creamTrimMat, loftRightX - 0.03, loftY + 0.1, rightHallCenterZ, 0xc2aa8e);

  // Smaller Rose-Terracotta Window deeper along the right mint hallway wall (adds authentic 2nd-floor depth!)
  const roseWinSmall = new THREE.Group();
  roseWinSmall.position.set(loftRightX - 0.05, loftY + 0.88, -7.85);
  secondFloor.add(roseWinSmall);
  ctx.addBox(roseWinSmall, 0.12, 1.04, 0.94, loftWindowRoseMat, 0, 0, 0, 0x8e4c54);
  ctx.addBox(roseWinSmall, 0.14, 0.34, 0.32, pillowCreamMat, -0.01, 0.18, -0.2, 0xb28a8c);
  ctx.addBox(roseWinSmall, 0.14, 0.34, 0.32, pillowCreamMat, -0.01, 0.18, 0.2, 0xb28a8c);
  ctx.addBox(roseWinSmall, 0.14, 0.3, 0.32, stainedPinkMat, -0.01, -0.2, -0.2, 0xa2666e);
  ctx.addBox(roseWinSmall, 0.14, 0.3, 0.32, stainedMintMat, -0.01, -0.2, 0.2, 0xa2666e);

  // Back End of 2nd Floor Hallway (z = loftBackZ) with Recessed Upstairs Hallway Archway + Low Knee-Walls
  ctx.addBox(secondFloor, loftHallW + 0.2, loftH, 0.16, loftAlcoveMat, loftHallCenterX, loftY + loftH * 0.5, loftBackZ - 0.72, null);
  // Left & right upstairs archway piers
  ctx.addBox(secondFloor, 1.85, loftH, 0.2, loftHallBackMat, loftLeftX + 0.925, loftY + loftH * 0.5, loftBackZ, 0xc2b8cc);
  ctx.addBox(secondFloor, 1.85, loftH, 0.2, loftHallBackMat, loftRightX - 0.925, loftY + loftH * 0.5, loftBackZ, 0xc2b8cc);
  ctx.addBox(secondFloor, 2.0, 0.54, 0.2, loftHallBackMat, loftHallCenterX, H - 0.27, loftBackZ, 0xc2b8cc);
  // Low cream balustrade / baseboards flanking the upstairs doorway
  ctx.addBox(secondFloor, 1.85, 0.2, 0.08, creamTrimMat, loftLeftX + 0.925, loftY + 0.1, loftBackZ + 0.12, 0xc2aa8e);
  ctx.addBox(secondFloor, 1.85, 0.2, 0.08, creamTrimMat, loftRightX - 0.925, loftY + 0.1, loftBackZ + 0.12, 0xc2aa8e);
  // Cozy upstairs hallway console cabinet + potted plant along back-left of 2nd floor
  ctx.addBox(secondFloor, 0.95, 0.68, 0.44, woodOakMat, loftLeftX + 0.92, loftY + 0.34, loftBackZ + 0.38, P.woodInk);
  ctx.addBox(secondFloor, 0.78, 0.2, 0.04, pillowCreamMat, loftLeftX + 0.92, loftY + 0.44, loftBackZ + 0.61, P.woodInk);
  ctx.addCyl(secondFloor, 0.13, 0.1, 0.2, 10, pillowCoralMat, loftLeftX + 0.72, loftY + 0.78, loftBackZ + 0.38, P.woodInk);
  ctx.addSphere(secondFloor, 0.16, stairPostSageMat, loftLeftX + 0.72, loftY + 0.96, loftBackZ + 0.38, 0x5c824a);
  ctx.addBox(secondFloor, 0.26, 0.18, 0.22, duvetMat, loftLeftX + 1.12, loftY + 0.77, loftBackZ + 0.38, 0x5c9282);

  // 4) Continuous 2nd-Floor Ceiling + Crisp Perspective Cornice Moldings + Hanging Center Dome Lamp!
  const loftCeiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(loftHallW + 0.16, loftHallD + 0.8)), ceilingMat);
  loftCeiling.rotation.x = Math.PI / 2;
  loftCeiling.position.set(loftHallCenterX, H, loftHallCenterZ - 0.35);
  secondFloor.add(loftCeiling);
  const landingCeiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(landingW + 0.16, -4.78 - landingBackZ + 0.3)), ceilingMat);
  landingCeiling.rotation.x = Math.PI / 2;
  landingCeiling.position.set(loftRightX + landingW * 0.5, H, (-hd + landingBackZ) * 0.5);
  secondFloor.add(landingCeiling);
  // Converging ceiling cornice lines (defines the iconic 2nd-floor ceiling perspective!)
  ctx.addBox(secondFloor, 0.1, 0.12, loftHallD, creamTrimMat, loftLeftX + 0.05, H - 0.06, loftHallCenterZ, 0xb8a288);
  ctx.addBox(secondFloor, 0.1, 0.12, rightHallD, creamTrimMat, loftRightX - 0.05, H - 0.06, rightHallCenterZ, 0xb8a288);
  ctx.addBox(secondFloor, loftHallW, 0.12, 0.1, creamTrimMat, loftHallCenterX, H - 0.06, loftBackZ + 0.08, 0xb8a288);
  ctx.addBox(secondFloor, loftHallW + landingW, 0.14, 0.14, creamTrimMat, (-hw + leftPierW + hw) * 0.5, H - 0.07, -hd + 0.04, 0xb8a288);

  // Hanging center ceiling dome lamp centered in the 2nd-floor hallway (clearly visible below top toolbar!)
  const loftLampZ = -6.75;
  ctx.addCyl(secondFloor, 0.035, 0.035, 0.62, 8, loftBeamMat, loftHallCenterX, H - 0.31, loftLampZ, P.woodInk);
  ctx.addSphere(secondFloor, 0.36, loftBeamMat, loftHallCenterX, H - 0.62, loftLampZ, P.woodInk, [1.0, 0.45, 1.0]);
  ctx.addSphere(secondFloor, 0.27, lampShadeMat, loftHallCenterX, H - 0.71, loftLampZ, null, [1.0, 0.52, 1.0]);

  // Right-Side Loft Staircase Climbing Directly onto 2nd Floor Landing + Open Under-Stair Cubby (`bedroom_loft_stairs`)
  const stairs = new THREE.Group();
  stairs.name = 'bedroom_loft_stairs';
  ctx.root.add(stairs);
  const stepCount = 9;
  const stepRise = loftY / stepCount; // 0.2755m per step => step 8 top == loftY!
  for (let i = 0; i < stepCount; i++) {
    const stepTopY = (i + 1) * stepRise;
    const stepZ = -1.55 - i * 0.38; // i=8 => -4.59 (back edge -4.79 meets landing bridge flush!)
    if (i > 0) {
      const baseH = stepTopY - stepRise;
      ctx.addBox(stairs, 1.34, baseH, 0.38, stairPostSageMat, 4.26, baseH * 0.5, stepZ, null);
    }
    ctx.addBox(stairs, 1.4, stepRise, 0.4, stairStepMat, 4.26, stepTopY - stepRise * 0.5, stepZ, P.woodInk);
  }
  // Angled coral-terracotta stringer beam joining bottom newel post cleanly to the 2nd-floor coral balcony rail!
  const strTopY = loftY + 0.28;
  const strBotY = 0.76;
  const strDy = strTopY - strBotY;
  const strDz = -1.16 - -4.92;
  const strLen = Math.hypot(strDy, strDz);
  const stringer = ctx.addBox(
    stairs,
    0.18,
    0.26,
    strLen,
    loftBeamMat,
    3.52,
    (strTopY + strBotY) * 0.5,
    (-4.92 + -1.16) * 0.5,
    P.woodInk,
  );
  stringer.rotation.x = Math.atan2(strDy, strDz);

  // Entry newel posts on cream plinths + pistachio-sage bases + coral caps
  for (const nx of [3.52, 4.82]) {
    ctx.addBox(stairs, 0.38, 0.2, 0.4, creamTrimMat, nx, 0.1, -1.12, 0xc2aa8e);
    ctx.addBox(stairs, 0.34, 0.54, 0.36, stairPostSageMat, nx, 0.47, -1.12, 0x7b9868);
    ctx.addBox(stairs, 0.44, 0.15, 0.46, loftBeamMat, nx, 0.79, -1.12, P.woodInk);
  }

  // Open recessed wooden cubby bookshelf tucked beside/under stairs with pastel books & toy bin!
  const cubbyBackMat = ctx.createCelMat({colorHex: 0xb78458, shadowTintHex: 0x9f6e46, flatness: 0.8});
  ctx.addBox(stairs, 1.24, 1.72, 0.08, cubbyBackMat, 2.65, 0.86, -4.88, P.woodInk);
  ctx.addBox(stairs, 0.09, 1.72, 0.56, cubbyMat, 2.07, 0.86, -4.62, P.woodInk);
  ctx.addBox(stairs, 0.09, 1.72, 0.56, cubbyMat, 3.23, 0.86, -4.62, P.woodInk);
  for (const sy of [0.06, 0.6, 1.15, 1.7]) {
    ctx.addBox(stairs, 1.26, 0.08, 0.58, cubbyMat, 2.65, sy, -4.62, P.woodInk);
  }
  // Cute pastel books, wooden box, and plush ball on cubby shelves
  ctx.addBox(stairs, 0.11, 0.34, 0.24, loftWindowRoseMat, 2.28, 1.36, -4.6, P.woodInk);
  ctx.addBox(stairs, 0.11, 0.3, 0.24, duvetMat, 2.42, 1.34, -4.6, 0x5c9282);
  ctx.addBox(stairs, 0.11, 0.36, 0.24, pillowYellowMat, 2.56, 1.37, -4.6, 0xc2a256);
  ctx.addBox(stairs, 0.44, 0.32, 0.38, duvetMat, 2.88, 0.8, -4.58, 0x5c9282);
  ctx.addSphere(stairs, 0.17, pillowCoralMat, 2.38, 0.81, -4.58, 0xb8765e);
  ctx.addBox(stairs, 0.56, 0.34, 0.4, pillowYellowMat, 2.66, 0.27, -4.58, 0xc2a256);

  // Floating wall shelf above stairs on East wall with books + succulent
  ctx.addBox(stairs, 0.32, 0.08, 1.1, cubbyMat, hw - 0.18, 2.68, -1.65, P.woodInk);
  ctx.addBox(stairs, 0.18, 0.34, 0.1, loftWindowRoseMat, hw - 0.18, 2.89, -1.92, P.woodInk);
  ctx.addBox(stairs, 0.18, 0.3, 0.1, duvetMat, hw - 0.18, 2.87, -1.78, 0x5d8d7f);
  ctx.addCyl(stairs, 0.12, 0.09, 0.18, 10, pillowCoralMat, hw - 0.18, 2.81, -1.38, P.woodInk);
  ctx.addSphere(stairs, 0.14, stairPostSageMat, hw - 0.18, 2.98, -1.38, 0x5c824a);

  // West Window (`bedroom_window_west`) with Coral Frame + Peach Tie-Back Curtains (visible on left of Depan!)
  const winWest = new THREE.Group();
  winWest.name = 'bedroom_window_west';
  ctx.root.add(winWest);
  ctx.addBox(winWest, 0.18, 0.16, 3.24, windowCoralMat, -hw + 0.06, 1.05, -1.7, P.woodInk);
  ctx.addBox(winWest, 0.18, 0.16, 3.24, windowCoralMat, -hw + 0.06, 3.05, -1.7, P.woodInk);
  ctx.addBox(winWest, 0.18, 2.14, 0.16, windowCoralMat, -hw + 0.06, 2.05, -3.24, P.woodInk);
  ctx.addBox(winWest, 0.18, 2.14, 0.16, windowCoralMat, -hw + 0.06, 2.05, -0.16, P.woodInk);
  ctx.addBox(winWest, 0.1, 1.9, 0.1, windowCoralMat, -hw + 0.06, 2.05, -1.7, P.woodInk);
  ctx.addBox(winWest, 0.1, 0.1, 1.48, windowCoralMat, -hw + 0.06, 2.32, -2.48, P.woodInk);
  const wPane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.96, 1.88)), glassMat);
  wPane.rotation.y = Math.PI / 2;
  wPane.position.set(-hw + 0.03, 2.05, -1.7);
  winWest.add(wPane);
  // Curtain rod & gathered peach curtains
  ctx.addCyl(winWest, 0.035, 0.035, 3.9, 10, creamTrimMat, -hw + 0.24, 3.24, -1.7, 0xb89a82).rotation.x = Math.PI / 2;
  ctx.addCyl(winWest, 0.24, 0.3, 2.75, 12, curtainMat, -hw + 0.26, 1.88, -3.32, 0xc98a6c);
  ctx.addCyl(winWest, 0.24, 0.3, 2.75, 12, curtainMat, -hw + 0.26, 1.88, -0.08, 0xc98a6c);

  // Twin Rainbow Paintings on North Wall (`bedroom_rainbow_art`)
  const artGroup = new THREE.Group();
  artGroup.name = 'bedroom_rainbow_art';
  ctx.root.add(artGroup);
  const artMat = ctx.createCelMat({colorHex: 0xffffff, map: rainbowTex, flatness: 0.9});
  for (const ax of [-3.35, -2.25]) {
    ctx.addBox(artGroup, 0.78, 0.88, 0.06, woodOakMat, ax, 1.68, -hd + 0.06, P.woodInk);
    const canvasPlane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.64, 0.74)), artMat);
    canvasPlane.position.set(ax, 1.68, -hd + 0.095);
    artGroup.add(canvasPlane);
  }

  // Hero Cozy 3D Bed (`bedroom_bed_3d`) positioned cleanly at North-Center
  const bed = new THREE.Group();
  bed.name = 'bedroom_bed_3d';
  bed.position.set(-0.35, 0, -3.38);
  ctx.root.add(bed);
  ctx.addSoftShadowDisc(bed, 0, 0, 1.35, 1.15);
  // Headboard & footboard with decorative recessed molding
  ctx.addBox(bed, 2.15, 1.18, 0.14, woodOakMat, 0, 0.68, -0.98, P.woodInk);
  ctx.addBox(bed, 1.82, 0.68, 0.04, stairStepMat, 0, 0.78, -0.89, P.woodInk);
  ctx.addBox(bed, 2.15, 0.56, 0.12, woodOakMat, 0, 0.36, 0.98, P.woodInk);
  // Bed legs
  for (const [lx, lz] of [
    [-0.98, -0.96],
    [0.98, -0.96],
    [-0.98, 0.96],
    [0.98, 0.96],
  ]) {
    ctx.addCyl(bed, 0.06, 0.05, 0.22, 10, woodOakMat, lx, 0.11, lz, P.woodInk);
  }
  // Frame & plush mattress
  ctx.addBox(bed, 2.08, 0.22, 1.92, woodOakMat, 0, 0.26, 0, P.woodInk);
  ctx.addBox(bed, 1.98, 0.26, 1.84, pillowCreamMat, 0, 0.48, 0, 0xc6b49e);
  // Mint-sky quilted duvet + buttercream fold-over cuff
  ctx.addBox(bed, 2.06, 0.24, 1.32, duvetMat, 0, 0.52, 0.28, 0x5c9282);
  ctx.addBox(bed, 2.08, 0.16, 0.34, pillowYellowMat, 0, 0.61, -0.26, 0xc2a256);
  // Fluffy pillows
  const p1 = ctx.addBox(bed, 0.78, 0.22, 0.46, pillowCoralMat, -0.48, 0.72, -0.64, 0xc07e66);
  p1.rotation.x = 0.22;
  const p2 = ctx.addBox(bed, 0.78, 0.22, 0.46, pillowCreamMat, 0.46, 0.72, -0.64, 0xbba894);
  p2.rotation.x = 0.22;

  // Bedside Nightstand + Glowing Butter-Yellow Lamp (`bedroom_nightstand`)
  const ns = new THREE.Group();
  ns.name = 'bedroom_nightstand';
  ns.position.set(-2.1, 0, -4.18);
  ctx.root.add(ns);
  ctx.addSoftShadowDisc(ns, 0, 0, 0.52, 0.48);
  ctx.addBox(ns, 0.72, 0.66, 0.56, woodOakMat, 0, 0.38, 0, P.woodInk);
  ctx.addBox(ns, 0.58, 0.22, 0.04, pillowCreamMat, 0, 0.46, 0.29, P.woodInk);
  ctx.addSphere(ns, 0.04, loftBeamMat, 0, 0.46, 0.33, P.woodInk);
  ctx.addCyl(ns, 0.12, 0.16, 0.14, 12, duvetMat, 0, 0.78, 0, 0x5c9282);
  ctx.addCyl(ns, 0.16, 0.28, 0.32, 16, lampShadeMat, 0, 1.02, 0, 0xc4a456);

  // South Wall (`Balik` view): Pastel Wardrobe, Toy Chest, Study Desk, & South Window
  const backZone = new THREE.Group();
  backZone.name = 'bedroom_south_zone';
  ctx.root.add(backZone);
  // Pastel Mint Wardrobe (South-West) with recessed door panels
  ctx.addBox(backZone, 1.65, 2.25, 0.78, wardrobeMintMat, -3.5, 1.18, hd - 0.52, 0x5c9282);
  ctx.addBox(backZone, 0.68, 1.78, 0.04, duvetMat, -3.9, 1.2, hd - 0.92, 0x5c9282);
  ctx.addBox(backZone, 0.68, 1.78, 0.04, duvetMat, -3.1, 1.2, hd - 0.92, 0x5c9282);
  ctx.addBox(backZone, 1.74, 0.12, 0.84, woodOakMat, -3.5, 2.34, hd - 0.52, P.woodInk);
  ctx.addSphere(backZone, 0.055, woodOakMat, -3.65, 1.22, hd - 0.96, P.woodInk);
  ctx.addSphere(backZone, 0.055, woodOakMat, -3.35, 1.22, hd - 0.96, P.woodInk);

  // Wooden Toy Chest (South-Center-Left)
  ctx.addBox(backZone, 1.22, 0.62, 0.64, woodOakMat, -1.15, 0.34, hd - 0.48, P.woodInk);
  ctx.addBox(backZone, 1.28, 0.1, 0.68, loftBeamMat, -1.15, 0.68, hd - 0.48, P.woodInk);
  ctx.addBox(backZone, 0.2, 0.2, 0.2, pillowYellowMat, -1.35, 0.83, hd - 0.48, 0xb89648);
  ctx.addBox(backZone, 0.2, 0.2, 0.2, pillowCoralMat, -1.1, 0.83, hd - 0.46, P.woodInk);
  ctx.addSphere(backZone, 0.15, duvetMat, -0.82, 0.86, hd - 0.48, 0x5c9282);

  // Study Desk + Chair (South-East)
  ctx.addBox(backZone, 1.75, 0.1, 0.78, woodOakMat, 2.65, 0.78, hd - 0.52, P.woodInk);
  for (const [dx, dz] of [
    [1.86, hd - 0.82],
    [3.44, hd - 0.82],
    [1.86, hd - 0.22],
    [3.44, hd - 0.22],
  ]) {
    ctx.addBox(backZone, 0.08, 0.76, 0.08, woodOakMat, dx, 0.38, dz, P.woodInk);
  }
  ctx.addBox(backZone, 0.54, 0.08, 0.52, pillowCoralMat, 2.65, 0.46, hd - 1.12, P.woodInk);
  ctx.addBox(backZone, 0.54, 0.46, 0.08, pillowCoralMat, 2.65, 0.72, hd - 1.36, P.woodInk);
  // South Window Frame
  ctx.addBox(backZone, 2.58, 0.14, 0.18, windowCoralMat, 0, 1.25, hd - 0.06, P.woodInk);
  ctx.addBox(backZone, 2.58, 0.14, 0.18, windowCoralMat, 0, 3.25, hd - 0.06, P.woodInk);
  ctx.addBox(backZone, 0.14, 2.1, 0.18, windowCoralMat, -1.22, 2.25, hd - 0.06, P.woodInk);
  ctx.addBox(backZone, 0.14, 2.1, 0.18, windowCoralMat, 1.22, 2.25, hd - 0.06, P.woodInk);
  ctx.addBox(backZone, 0.08, 1.94, 0.1, windowCoralMat, 0, 2.25, hd - 0.06, P.woodInk);
  const sPane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.34, 1.94)), glassMat);
  sPane.position.set(0, 2.25, hd - 0.02);
  backZone.add(sPane);

  return ctx.createHandle(bounds);
}

/* ========================================================================== *
 * 2. FULL 3D KITCHEN (`kitchen_sunny` — Dapur)
 * ========================================================================== */

export function buildFull3DKitchen(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DKitchenBounds(floorY);
  const P = FULL3D_KITCHEN_25D_PALETTE;
  const ctx = createFull3DRoomContext(
    'full3d_kitchen_sunny',
    floorY,
    [-2.4, 2.4, -4.4, 1.6],
    [0, 3.4, 0],
  );

  // Frame sunny sky, white picket fence & pastel green bushes cleanly through the open kitchen window
  ctx.buildSkyAndBackyard({
    seed: 6201,
    fenceNorthZ: -8.6,
    fenceWestX: -9.0,
    treePositions: [
      {x: -3.6, z: -10.8, scale: 1.05},
      {x: 3.1, z: -10.6, scale: 1.1},
      {x: -7.8, z: 0.6, scale: 1.05},
      {x: -7.6, z: -4.4, scale: 1.0},
    ],
  });

  const floorTex = ctx.trackTex(
    createPlankFloorTex(
      maxAnisotropy,
      '#f1b269',
      ['#f1b269', '#f5bc76', '#eca95e', '#f6c280'],
      'rgba(182, 114, 56, 0.54)',
      6202,
    ),
  );
  const backsplashTex = ctx.trackTex(createKitchenBacksplashTex(maxAnisotropy));
  const runnerTex = ctx.trackTex(createKitchenRunnerTex(maxAnisotropy));
  const fruitArtTex = ctx.trackTex(createFruitArtTex(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(214, 240, 250, 0.26)'));

  const upperSageMat = ctx.createCelMat({colorHex: P.upperWallSage, shadowTintHex: 0xa6bc9c, flatness: 0.86});
  const lowerCreamMat = ctx.createCelMat({colorHex: P.lowerWallCream, shadowTintHex: 0xe6d8be, flatness: 0.86});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfbf4e4, shadowTintHex: 0xeee2cc, flatness: 0.9});
  const tileMat = ctx.createCelMat({colorHex: 0xffffff, map: backsplashTex, shadowTintHex: 0xe8d47c, flatness: 0.88});
  const floorMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xe2b27c, flatness: 0.88, sunPool: true});
  const oakCabinetMat = ctx.createCelMat({colorHex: P.cabinetOak, shadowTintHex: 0xd8a26a, flatness: 0.76});
  const counterOakMat = ctx.createCelMat({colorHex: P.counterOak, shadowTintHex: 0xd69e62, flatness: 0.74});
  const fridgeCoralMat = ctx.createCelMat({colorHex: P.fridgeCoral, shadowTintHex: 0xd87c62, flatness: 0.74});
  const chromeBlueMat = ctx.createCelMat({colorHex: P.fridgeHandleBlue, shadowTintHex: 0x94b4be, flatness: 0.72});
  const windowCreamMat = ctx.createCelMat({colorHex: P.windowCream, shadowTintHex: 0xe4d8c4, flatness: 0.8});
  const porcelainMat = ctx.createCelMat({colorHex: 0xfffcf2, shadowTintHex: 0xe8dfd0, flatness: 0.82});
  const mintAccentMat = ctx.createCelMat({colorHex: 0xa8dac8, shadowTintHex: 0x86baa8, flatness: 0.76});
  const pinkAccentMat = ctx.createCelMat({colorHex: 0xf6b6b2, shadowTintHex: 0xdc9a96, flatness: 0.76});
  const herbGreenMat = ctx.createCelMat({colorHex: 0x8ec86a, shadowTintHex: 0x6ea84e, flatness: 0.78});
  const potMat = ctx.createCelMat({colorHex: 0xe29268, shadowTintHex: 0xc87850, flatness: 0.76});
  const toastMat = ctx.createCelMat({colorHex: 0xe8b46e, shadowTintHex: 0xcc9650, flatness: 0.78});
  const lampGlowMat = ctx.createCelMat({colorHex: 0xfff3c4, shadowTintHex: 0xe8d8a2, flatness: 0.86, emissiveBoost: 0.26});
  ctx.registerEmissiveLampMat(lampGlowMat, 0.25, 0.94);

  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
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

  // Floor & Ceiling
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'hardwood_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  // North Wall with real center casement window opening (x: -1.15 .. 1.15, y: 1.78 .. 3.38)
  ctx.addBox(arch, W, 1.5, 0.14, lowerCreamMat, 0, 0.75, -hd - 0.05, null);
  ctx.addBox(arch, 3.85, 0.88, 0.14, tileMat, -3.075, 1.94, -hd - 0.04, null);
  ctx.addBox(arch, 3.85, 0.88, 0.14, tileMat, 3.075, 1.94, -hd - 0.04, null);
  ctx.addBox(arch, 2.3, 0.28, 0.14, tileMat, 0, 1.64, -hd - 0.04, null);
  ctx.addBox(arch, 3.85, H - 2.38, 0.14, upperSageMat, -3.075, 2.38 + (H - 2.38) / 2, -hd - 0.05, null);
  ctx.addBox(arch, 3.85, H - 2.38, 0.14, upperSageMat, 3.075, 2.38 + (H - 2.38) / 2, -hd - 0.05, null);
  ctx.addBox(arch, 2.3, H - 3.38, 0.14, upperSageMat, 0, 3.38 + (H - 3.38) / 2, -hd - 0.05, null);

  // East Wall (lower cream + upper sage)
  ctx.addBox(arch, 0.14, 1.5, D, lowerCreamMat, hw + 0.05, 0.75, 0, null);
  ctx.addBox(arch, 0.14, H - 1.5, D, upperSageMat, hw + 0.05, 1.5 + (H - 1.5) / 2, 0, null);
  ctx.addBox(arch, 0.1, 0.1, D, windowCreamMat, hw - 0.04, 1.5, 0, 0xc4b094);

  // South Wall (lower cream + upper sage)
  ctx.addBox(arch, W, 1.5, 0.14, lowerCreamMat, 0, 0.75, hd + 0.05, null);
  ctx.addBox(arch, W, H - 1.5, 0.14, upperSageMat, 0, 1.5 + (H - 1.5) / 2, hd + 0.05, null);
  ctx.addBox(arch, W, 0.1, 0.1, windowCreamMat, 0, 1.5, hd - 0.04, 0xc4b094);

  // West Wall with sunny side window (z: -0.6..2.0, y: 1.6..3.35)
  ctx.addBox(arch, 0.14, 1.5, D, lowerCreamMat, -hw - 0.05, 0.75, 0, null);
  ctx.addBox(arch, 0.14, H - 1.5, 4.4, upperSageMat, -hw - 0.05, 1.5 + (H - 1.5) / 2, -2.8, null);
  ctx.addBox(arch, 0.14, H - 1.5, 3.0, upperSageMat, -hw - 0.05, 1.5 + (H - 1.5) / 2, 3.5, null);
  ctx.addBox(arch, 0.14, H - 3.35, 2.6, upperSageMat, -hw - 0.05, 3.35 + (H - 3.35) / 2, 0.7, null);
  ctx.addBox(arch, 0.1, 0.1, D, windowCreamMat, -hw + 0.04, 1.5, 0, 0xc4b094);

  // Cream baseboards
  ctx.addBox(arch, W, 0.2, 0.07, windowCreamMat, 0, 0.1, -hd + 0.04, 0xc2aa8e);
  ctx.addBox(arch, W, 0.2, 0.07, windowCreamMat, 0, 0.1, hd - 0.04, 0xc2aa8e);
  ctx.addBox(arch, 0.07, 0.2, D, windowCreamMat, hw - 0.04, 0.1, 0, 0xc2aa8e);
  ctx.addBox(arch, 0.07, 0.2, D, windowCreamMat, -hw + 0.04, 0.1, 0, 0xc2aa8e);

  // Woven Cream & Peach Kitchen Runner Rug (`kitchen_runner_rug`)
  const runnerGroup = new THREE.Group();
  runnerGroup.name = 'kitchen_runner_rug';
  runnerGroup.position.set(0, 0.023, -2.18);
  const runnerMat = ctx.createCelMat({colorHex: 0xffffff, map: runnerTex, shadowTintHex: 0xe6d6be, flatness: 0.9});
  const runnerMesh = ctx.addBox(runnerGroup, 5.2, 0.02, 1.35, runnerMat, 0, 0, 0, 0xc99c80);
  runnerMesh.name = 'kitchen_runner_mesh';
  ctx.root.add(runnerGroup);

  // North Open Casement Window + Potted Herb (`kitchen_casement_window`)
  const winGroup = new THREE.Group();
  winGroup.name = 'kitchen_casement_window';
  ctx.root.add(winGroup);
  ctx.addBox(winGroup, 2.52, 0.14, 0.24, windowCreamMat, 0, 1.76, -hd + 0.08, 0xb8a288);
  ctx.addBox(winGroup, 2.46, 0.14, 0.18, windowCreamMat, 0, 3.38, -hd + 0.06, 0xb8a288);
  ctx.addBox(winGroup, 0.14, 1.66, 0.18, windowCreamMat, -1.18, 2.57, -hd + 0.06, 0xb8a288);
  ctx.addBox(winGroup, 0.14, 1.66, 0.18, windowCreamMat, 1.18, 2.57, -hd + 0.06, 0xb8a288);
  // Open inward casement sashes
  const leftSash = new THREE.Group();
  leftSash.position.set(-1.12, 2.56, -hd + 0.08);
  leftSash.rotation.y = 0.72;
  ctx.addBox(leftSash, 0.56, 1.44, 0.05, windowCreamMat, 0.28, 0, 0, 0xb8a288);
  const lsGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.42, 1.24)), glassMat);
  lsGlass.position.set(0.28, 0, 0.03);
  leftSash.add(lsGlass);
  winGroup.add(leftSash);

  const rightSash = new THREE.Group();
  rightSash.position.set(1.12, 2.56, -hd + 0.08);
  rightSash.rotation.y = -0.72;
  ctx.addBox(rightSash, 0.56, 1.44, 0.05, windowCreamMat, -0.28, 0, 0, 0xb8a288);
  const rsGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.42, 1.24)), glassMat);
  rsGlass.position.set(-0.28, 0, 0.03);
  rightSash.add(rsGlass);
  winGroup.add(rightSash);

  // Potted herb plant on windowsill right
  ctx.addCyl(winGroup, 0.13, 0.1, 0.22, 10, potMat, 0.76, 1.94, -hd + 0.12, P.woodInk);
  ctx.addSphere(winGroup, 0.16, herbGreenMat, 0.76, 2.16, -hd + 0.12, 0x5c8c42);
  ctx.addSphere(winGroup, 0.11, herbGreenMat, 0.68, 2.26, -hd + 0.14, 0x5c8c42);

  // Upper Hollow Glass-Front Honey Oak Wall Cabinets (`kitchen_wall_cabinets`)
  const wallCabs = new THREE.Group();
  wallCabs.name = 'kitchen_wall_cabinets';
  ctx.root.add(wallCabs);
  const cabInsideMat = ctx.createCelMat({colorHex: 0xdfb07c, shadowTintHex: 0xc69664, flatness: 0.82});
  const buildGlassCabinet = (cx: number) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 3.04, -hd + 0.34);
    // Proper hollow 5-panel oak shell so pastel bowls & plates are clearly visible behind the glass!
    ctx.addBox(cg, 1.88, 1.12, 0.06, cabInsideMat, 0, 0, -0.26, P.woodInk); // back
    ctx.addBox(cg, 1.88, 0.08, 0.58, oakCabinetMat, 0, 0.52, 0, P.woodInk); // top
    ctx.addBox(cg, 1.88, 0.08, 0.58, oakCabinetMat, 0, -0.52, 0, P.woodInk); // bottom
    ctx.addBox(cg, 0.08, 1.12, 0.58, oakCabinetMat, -0.9, 0, 0, P.woodInk); // left
    ctx.addBox(cg, 0.08, 1.12, 0.58, oakCabinetMat, 0.9, 0, 0, P.woodInk); // right
    // Inner middle shelf
    ctx.addBox(cg, 1.72, 0.06, 0.48, oakCabinetMat, 0, -0.02, -0.02, P.woodInk);
    // Cute pastel stacked dishes clearly sitting on the shelves inside!
    ctx.addCyl(cg, 0.21, 0.15, 0.16, 14, mintAccentMat, -0.44, 0.1, -0.02, 0x5f9482);
    ctx.addCyl(cg, 0.18, 0.13, 0.12, 14, porcelainMat, -0.44, 0.22, -0.02, 0xb8a898);
    ctx.addCyl(cg, 0.22, 0.22, 0.06, 14, porcelainMat, -0.44, -0.43, -0.02, 0xb8a898);
    ctx.addCyl(cg, 0.22, 0.22, 0.06, 14, mintAccentMat, -0.44, -0.36, -0.02, 0x5f9482);
    ctx.addCyl(cg, 0.22, 0.22, 0.06, 14, porcelainMat, -0.44, -0.29, -0.02, 0xb8a898);
    ctx.addCyl(cg, 0.19, 0.14, 0.15, 14, pinkAccentMat, 0.44, 0.09, -0.02, 0xb67e7a);
    ctx.addCyl(cg, 0.16, 0.12, 0.12, 14, pinkAccentMat, 0.44, 0.21, -0.02, 0xb67e7a);
    ctx.addCyl(cg, 0.12, 0.11, 0.2, 12, mintAccentMat, 0.34, -0.36, -0.02, 0x5f9482);
    ctx.addCyl(cg, 0.12, 0.11, 0.2, 12, porcelainMat, 0.58, -0.36, -0.02, 0xb8a898);
    // Front door frame mullions + translucent glass sheen + silver knobs
    ctx.addBox(cg, 0.1, 1.04, 0.06, oakCabinetMat, 0, 0, 0.28, P.woodInk);
    ctx.addBox(cg, 1.88, 0.09, 0.06, oakCabinetMat, 0, 0.51, 0.28, P.woodInk);
    ctx.addBox(cg, 1.88, 0.09, 0.06, oakCabinetMat, 0, -0.51, 0.28, P.woodInk);
    const gl = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.76, 0.92)), glassMat);
    gl.position.set(-0.44, 0, 0.29);
    cg.add(gl);
    const gr = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.76, 0.92)), glassMat);
    gr.position.set(0.44, 0, 0.29);
    cg.add(gr);
    ctx.addSphere(cg, 0.045, chromeBlueMat, -0.1, -0.36, 0.33, 0x6c8892);
    ctx.addSphere(cg, 0.045, chromeBlueMat, 0.1, -0.36, 0.33, 0x6c8892);
    wallCabs.add(cg);
  };
  buildGlassCabinet(-2.45);
  buildGlassCabinet(2.45);

  // Left Hero Retro Coral Fridge (`kitchen_retro_fridge`)
  const fridge = new THREE.Group();
  fridge.name = 'kitchen_retro_fridge';
  fridge.position.set(-4.22, 0, -4.18);
  ctx.root.add(fridge);
  ctx.addSoftShadowDisc(fridge, 0, 0, 0.72, 0.72);
  ctx.addBox(fridge, 1.12, 0.82, 0.94, fridgeCoralMat, 0, 0.44, 0, 0xa85842);
  ctx.addBox(fridge, 1.12, 1.72, 0.94, fridgeCoralMat, 0, 1.74, 0, 0xa85842);
  ctx.addBox(fridge, 1.04, 0.12, 0.88, fridgeCoralMat, 0, 2.64, 0, 0xa85842);
  ctx.addBox(fridge, 0.09, 0.56, 0.12, chromeBlueMat, 0.44, 1.48, 0.52, 0x6c8892);
  ctx.addBox(fridge, 0.46, 0.09, 0.12, chromeBlueMat, 0.14, 0.72, 0.52, 0x6c8892);
  ctx.addBox(fridge, 0.26, 0.32, 0.02, porcelainMat, -0.1, 1.98, 0.49, 0xb8a694);
  ctx.addBox(fridge, 0.14, 0.14, 0.02, mintAccentMat, -0.22, 2.18, 0.5, 0x649482);
  ctx.addBox(fridge, 1.18, 0.95, 0.72, oakCabinetMat, 0, 3.25, -0.1, P.woodInk);

  // North Farmhouse Sink Counter (`kitchen_sink_counter`)
  const counter = new THREE.Group();
  counter.name = 'kitchen_sink_counter';
  ctx.root.add(counter);
  ctx.addBox(counter, 6.2, 0.9, 0.94, lowerCreamMat, 0.25, 0.45, -hd + 0.52, 0xc2ab90);
  ctx.addBox(counter, 6.32, 0.1, 1.02, counterOakMat, 0.25, 0.95, -hd + 0.54, P.woodInk);
  for (const dx of [-2.05, -0.95, 1.45, 2.55]) {
    ctx.addBox(counter, 0.88, 0.3, 0.04, porcelainMat, dx, 0.66, -hd + 1.0, 0xc4b098);
    ctx.addBox(counter, 0.88, 0.36, 0.04, porcelainMat, dx, 0.28, -hd + 1.0, 0xc4b098);
    ctx.addSphere(counter, 0.035, chromeBlueMat, dx, 0.66, -hd + 1.04, 0x6c8892);
  }
  ctx.addBox(counter, 1.12, 0.18, 0.72, porcelainMat, 0.0, 0.98, -hd + 0.54, 0xb8a898);
  ctx.addCyl(counter, 0.035, 0.04, 0.34, 10, chromeBlueMat, 0.0, 1.22, -hd + 0.24, 0x6c8892);
  ctx.addBox(counter, 0.06, 0.06, 0.24, chromeBlueMat, 0.0, 1.38, -hd + 0.34, 0x6c8892);

  // Detailed Pastel Mint Tea Kettle (body + arched handle + spout + lid knob)
  ctx.addSphere(counter, 0.18, mintAccentMat, -1.65, 1.15, -hd + 0.55, 0x5d9080, [1.05, 0.86, 1.0]);
  ctx.addCyl(counter, 0.08, 0.1, 0.05, 12, chromeBlueMat, -1.65, 1.31, -hd + 0.55, 0x5d9080);
  const kettleHandle = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.14, 0.025, 8, 16, Math.PI)), chromeBlueMat);
  kettleHandle.position.set(-1.65, 1.26, -hd + 0.55);
  counter.add(kettleHandle);
  const spout = ctx.addCyl(counter, 0.025, 0.045, 0.16, 8, mintAccentMat, -1.46, 1.2, -hd + 0.55, 0x5d9080);
  spout.rotation.z = -0.68;

  // Detailed Blush Retro Toaster with Two Golden Toast Slices
  ctx.addBox(counter, 0.38, 0.24, 0.24, pinkAccentMat, 1.85, 1.12, -hd + 0.54, 0xb47c78);
  ctx.addBox(counter, 0.24, 0.12, 0.04, toastMat, 1.85, 1.27, -hd + 0.5, P.woodInk);
  ctx.addBox(counter, 0.24, 0.12, 0.04, toastMat, 1.85, 1.27, -hd + 0.58, P.woodInk);
  ctx.addSphere(counter, 0.03, chromeBlueMat, 2.06, 1.14, -hd + 0.54, 0x6c8892);

  // East Wall Fruit Art + Stove Range (`kitchen_fruit_art`)
  const eastZone = new THREE.Group();
  eastZone.name = 'kitchen_fruit_art';
  ctx.root.add(eastZone);
  ctx.addBox(eastZone, 0.08, 1.32, 1.02, oakCabinetMat, hw - 0.06, 2.58, -1.5, P.woodInk);
  const fruitPlane = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(0.84, 1.14)),
    ctx.createCelMat({colorHex: 0xffffff, map: fruitArtTex, flatness: 0.9}),
  );
  fruitPlane.rotation.y = -Math.PI / 2;
  fruitPlane.position.set(hw - 0.105, 2.58, -1.5);
  eastZone.add(fruitPlane);

  ctx.addBox(eastZone, 0.92, 0.96, 1.18, porcelainMat, hw - 0.52, 0.48, -1.4, 0xb8a898);
  ctx.addBox(eastZone, 0.06, 0.58, 0.88, mintAccentMat, hw - 0.99, 0.44, -1.4, 0x5c9080);
  ctx.addCyl(eastZone, 0.22, 0.2, 0.24, 14, fridgeCoralMat, hw - 0.52, 1.09, -1.22, 0xa85842);

  // South & West Zone (`Balik` view): Honey Oak Dining Table, 4 Chairs & Pantry Shelf (`kitchen_dining_set`)
  const dining = new THREE.Group();
  dining.name = 'kitchen_dining_set';
  ctx.root.add(dining);
  ctx.addSoftShadowDisc(dining, 1.85, 3.05, 1.25, 0.92);
  ctx.addBox(dining, 2.05, 0.1, 1.28, counterOakMat, 1.85, 0.78, 3.05, P.woodInk);
  for (const [lx, lz] of [
    [0.95, 2.52],
    [2.75, 2.52],
    [0.95, 3.58],
    [2.75, 3.58],
  ]) {
    ctx.addBox(dining, 0.09, 0.76, 0.09, counterOakMat, lx, 0.38, lz, P.woodInk);
  }
  ctx.addCyl(dining, 0.24, 0.15, 0.14, 14, fridgeCoralMat, 1.85, 0.9, 3.05, 0xa85842);
  ctx.addSphere(dining, 0.09, herbGreenMat, 1.78, 0.99, 3.04, 0x5a8a44);
  ctx.addSphere(dining, 0.09, counterOakMat, 1.92, 0.99, 3.06, P.woodInk);
  const addChair = (cx: number, cz: number, rotY: number, cushionMat: THREE.Material) => {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = rotY;
    ctx.addBox(ch, 0.54, 0.08, 0.5, counterOakMat, 0, 0.45, 0, P.woodInk);
    ctx.addBox(ch, 0.48, 0.07, 0.44, cushionMat, 0, 0.51, 0, P.woodInk);
    ctx.addBox(ch, 0.52, 0.5, 0.07, counterOakMat, 0, 0.72, -0.22, P.woodInk);
    for (const [clx, clz] of [
      [-0.22, -0.2],
      [0.22, -0.2],
      [-0.22, 0.2],
      [0.22, 0.2],
    ]) {
      ctx.addBox(ch, 0.06, 0.44, 0.06, counterOakMat, clx, 0.22, clz, P.woodInk);
    }
    dining.add(ch);
  };
  addChair(1.42, 2.24, 0, mintAccentMat);
  addChair(2.28, 2.24, 0, pinkAccentMat);
  addChair(1.42, 3.86, Math.PI, pinkAccentMat);
  addChair(2.28, 3.86, Math.PI, mintAccentMat);

  // South-West Pastel Pantry Bookcase
  ctx.addBox(dining, 1.95, 2.1, 0.56, oakCabinetMat, -3.3, 1.05, hd - 0.36, P.woodInk);
  for (const py of [0.65, 1.25, 1.82]) {
    ctx.addBox(dining, 1.8, 0.06, 0.5, counterOakMat, -3.3, py, hd - 0.38, P.woodInk);
  }
  ctx.addCyl(dining, 0.14, 0.14, 0.28, 12, mintAccentMat, -3.75, 1.42, hd - 0.38, 0x5c9080);
  ctx.addCyl(dining, 0.14, 0.14, 0.24, 12, fridgeCoralMat, -3.3, 1.4, hd - 0.38, 0xa85842);
  ctx.addCyl(dining, 0.14, 0.14, 0.3, 12, porcelainMat, -2.85, 1.43, hd - 0.38, 0xb8a898);

  // Center Ceiling Lamp
  ctx.addCyl(arch, 0.03, 0.03, 0.55, 8, oakCabinetMat, 0, H - 0.28, 0, P.woodInk);
  ctx.addSphere(arch, 0.34, lampGlowMat, 0, H - 0.62, 0, P.woodInk, [1.0, 0.55, 1.0]);

  // West Window Frame
  ctx.addBox(arch, 0.16, 0.12, 2.74, windowCreamMat, -hw + 0.05, 1.56, 0.7, 0xb8a288);
  ctx.addBox(arch, 0.16, 0.12, 2.74, windowCreamMat, -hw + 0.05, 3.38, 0.7, 0xb8a288);
  ctx.addBox(arch, 0.16, 1.88, 0.12, windowCreamMat, -hw + 0.05, 2.47, -0.62, 0xb8a288);
  ctx.addBox(arch, 0.16, 1.88, 0.12, windowCreamMat, -hw + 0.05, 2.47, 2.02, 0xb8a288);
  const wSideGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.54, 1.72)), glassMat);
  wSideGlass.rotation.y = Math.PI / 2;
  wSideGlass.position.set(-hw + 0.03, 2.47, 0.7);
  arch.add(wSideGlass);

  return ctx.createHandle(bounds);
}

/* ========================================================================== *
 * 3. FULL 3D BATHROOM (`bathroom_pastel` — Kamar Mandi)
 * ========================================================================== */

export function buildFull3DBathroom(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DBathroomBounds(floorY);
  const P = FULL3D_BATHROOM_25D_PALETTE;
  const ctx = createFull3DRoomContext(
    'full3d_bathroom_pastel',
    floorY,
    [-4.3, 0.6, -2.6, 1.6],
    [0, 3.35, 0],
  );

  ctx.buildSkyAndBackyard({
    seed: 7301,
    fenceNorthZ: -9.0,
    fenceWestX: -8.2,
    treePositions: [
      {x: -7.0, z: -1.8, scale: 1.1},
      {x: -7.2, z: 2.6, scale: 1.0},
      {x: -7.2, z: -5.2, scale: 1.05},
    ],
  });

  const beadboardTex = ctx.trackTex(
    createVerticalStripesTex(maxAnisotropy, '#bce4dc', '#cbece5', 'rgba(130, 178, 170, 0.34)', 10, 3.0),
  );
  const wallTileTex = ctx.trackTex(createBathroomWallTileTex(maxAnisotropy));
  const floorTileTex = ctx.trackTex(createBathroomFloorTileTex(maxAnisotropy));
  const duckArtTex = ctx.trackTex(createDuckArtTex(maxAnisotropy));
  const frostedGlassTex = ctx.trackTex(
    createWindowGlassSheenTexture(maxAnisotropy, 'rgba(255, 248, 224, 0.42)'),
  );

  const upperAquaMat = ctx.createCelMat({colorHex: 0xffffff, map: beadboardTex, shadowTintHex: 0xa2cec6, flatness: 0.86});
  const wallTileMat = ctx.createCelMat({colorHex: 0xffffff, map: wallTileTex, shadowTintHex: 0xebd8be, flatness: 0.88});
  const floorTileMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTileTex, shadowTintHex: 0xe6c8a8, flatness: 0.88, sunPool: true});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfbf4e4, shadowTintHex: 0xeee2cc, flatness: 0.9});
  const dadoOakMat = ctx.createCelMat({colorHex: P.dadoOak, shadowTintHex: 0xbe8654, flatness: 0.76});
  const bathMatPeachMat = ctx.createCelMat({colorHex: P.bathMatPeach, shadowTintHex: 0xdc9470, flatness: 0.82});
  const tubMat = ctx.createCelMat({colorHex: P.tubPorcelain, shadowTintHex: 0xe6dcd0, flatness: 0.8});
  const tubTrimMat = ctx.createCelMat({colorHex: 0xf6ebd8, shadowTintHex: 0xdfd2bc, flatness: 0.8});
  const waterMat = ctx.createCelMat({colorHex: P.waterAqua, shadowTintHex: 0x94c8d8, flatness: 0.86});
  const bubbleMat = ctx.createCelMat({colorHex: 0xffffff, shadowTintHex: 0xdfeff4, flatness: 0.88});
  const duckYellowMat = ctx.createCelMat({colorHex: P.duckYellow, shadowTintHex: 0xe2c24e, flatness: 0.76});
  const duckBeakMat = ctx.createCelMat({colorHex: 0xf4964c, shadowTintHex: 0xd87c38, flatness: 0.74});
  const duckEyeMat = ctx.createCelMat({colorHex: 0x4b3526, flatness: 0.95});
  const towelYellowMat = ctx.createCelMat({colorHex: P.towelYellow, shadowTintHex: 0xdec25a, flatness: 0.78});
  const towelLavMat = ctx.createCelMat({colorHex: 0xc7b6df, shadowTintHex: 0xa898c2, flatness: 0.78});
  const towelPinkMat = ctx.createCelMat({colorHex: 0xf4b5b0, shadowTintHex: 0xd89894, flatness: 0.78});
  const shelfSageMat = ctx.createCelMat({colorHex: 0xb6cfc4, shadowTintHex: 0x94b2a6, flatness: 0.78});
  const chromeMat = ctx.createCelMat({colorHex: 0xc2d8de, shadowTintHex: 0x9ab4bc, flatness: 0.72});
  const doorMintMat = ctx.createCelMat({colorHex: 0xa8dccf, shadowTintHex: 0x86baa8, flatness: 0.78});
  const windowCreamMat = ctx.createCelMat({colorHex: 0xfaf3e2, shadowTintHex: 0xe6dac4, flatness: 0.82});
  const plantLeafMat = ctx.createCelMat({colorHex: 0x8ec86a, shadowTintHex: 0x6ea84e, flatness: 0.8});
  const lampDomeMat = ctx.createCelMat({colorHex: 0xe5a264, shadowTintHex: 0xc9884c, flatness: 0.76});
  const lampBulbMat = ctx.createCelMat({colorHex: 0xfff6d4, shadowTintHex: 0xebdcb0, flatness: 0.88, emissiveBoost: 0.34});
  ctx.registerEmissiveLampMat(lampBulbMat, 0.34, 0.96);

  const frostedGlassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: frostedGlassTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.86,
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
  const tileH = 1.48;

  // Floor & Ceiling
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorTileMat);
  floor.name = 'porcelain_tile_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  // North, East, South walls (lower ceramic tile + honey dado rail + upper aqua beadboard)
  ctx.addBox(arch, W, tileH, 0.14, wallTileMat, 0, tileH / 2, -hd - 0.05, null);
  ctx.addBox(arch, W, H - tileH, 0.14, upperAquaMat, 0, tileH + (H - tileH) / 2, -hd - 0.05, null);
  ctx.addBox(arch, W, 0.12, 0.12, dadoOakMat, 0, tileH, -hd + 0.04, P.woodInk);
  ctx.addBox(arch, W, 0.18, 0.1, dadoOakMat, 0, 0.09, -hd + 0.04, P.woodInk);

  ctx.addBox(arch, 0.14, tileH, D, wallTileMat, hw + 0.05, tileH / 2, 0, null);
  ctx.addBox(arch, 0.14, H - tileH, D, upperAquaMat, hw + 0.05, tileH + (H - tileH) / 2, 0, null);
  ctx.addBox(arch, 0.12, 0.12, D, dadoOakMat, hw - 0.04, tileH, 0, P.woodInk);
  ctx.addBox(arch, 0.1, 0.18, D, dadoOakMat, hw - 0.04, 0.09, 0, P.woodInk);

  ctx.addBox(arch, W, tileH, 0.14, wallTileMat, 0, tileH / 2, hd + 0.05, null);
  ctx.addBox(arch, W, H - tileH, 0.14, upperAquaMat, 0, tileH + (H - tileH) / 2, hd + 0.05, null);
  ctx.addBox(arch, W, 0.12, 0.12, dadoOakMat, 0, tileH, hd - 0.04, P.woodInk);
  ctx.addBox(arch, W, 0.18, 0.1, dadoOakMat, 0, 0.09, hd - 0.04, P.woodInk);

  // West Wall with Frosted Window Opening positioned forward enough (z: -3.0..-0.6) to shine in Depan view!
  ctx.addBox(arch, 0.14, tileH, D, wallTileMat, -hw - 0.05, tileH / 2, 0, null);
  ctx.addBox(arch, 0.14, H - tileH, 1.6, upperAquaMat, -hw - 0.05, tileH + (H - tileH) / 2, -3.8, null);
  ctx.addBox(arch, 0.14, H - tileH, 5.2, upperAquaMat, -hw - 0.05, tileH + (H - tileH) / 2, 2.0, null);
  ctx.addBox(arch, 0.14, H - 3.45, 2.4, upperAquaMat, -hw - 0.05, 3.45 + (H - 3.45) / 2, -1.8, null);
  ctx.addBox(arch, 0.12, 0.12, D, dadoOakMat, -hw + 0.04, tileH, 0, P.woodInk);
  ctx.addBox(arch, 0.1, 0.18, D, dadoOakMat, -hw + 0.04, 0.09, 0, P.woodInk);

  // Center Hanging Amber Dome Pendant Lamp (`bathroom_pendant_lamp`)
  const pendant = new THREE.Group();
  pendant.name = 'bathroom_pendant_lamp';
  ctx.root.add(pendant);
  ctx.addCyl(pendant, 0.035, 0.035, 0.68, 8, windowCreamMat, 0, H - 0.34, -0.6, 0xb8a288);
  ctx.addSphere(pendant, 0.42, lampDomeMat, 0, H - 0.72, -0.6, P.woodInk, [1.0, 0.46, 1.0]);
  ctx.addSphere(pendant, 0.28, lampBulbMat, 0, H - 0.84, -0.6, null, [1.0, 0.48, 1.0]);

  // Fluffy Peach-Coral Fringed Bath Mat (`bathroom_bath_mat`) strictly >= 0.02 above floor
  const matGroup = new THREE.Group();
  matGroup.name = 'bathroom_bath_mat';
  matGroup.position.set(0, 0.024, 0.35);
  ctx.addBox(matGroup, 2.35, 0.032, 1.38, bathMatPeachMat, 0, 0, 0, 0xc27b58);
  for (let fz = -0.56; fz <= 0.56; fz += 0.22) {
    ctx.addBox(matGroup, 0.14, 0.022, 0.11, bathMatPeachMat, -1.24, -0.004, fz, 0xc27b58);
    ctx.addBox(matGroup, 0.14, 0.022, 0.11, bathMatPeachMat, 1.24, -0.004, fz, 0xc27b58);
  }
  ctx.root.add(matGroup);

  // West Frosted Window & Rolled Pastel Towels Shelf (`bathroom_window_west`)
  const westZone = new THREE.Group();
  westZone.name = 'bathroom_window_west';
  ctx.root.add(westZone);
  ctx.addBox(westZone, 0.18, 0.14, 2.58, windowCreamMat, -hw + 0.06, 1.62, -1.8, 0xb8a288);
  ctx.addBox(westZone, 0.18, 0.14, 2.58, windowCreamMat, -hw + 0.06, 3.45, -1.8, 0xb8a288);
  ctx.addBox(westZone, 0.18, 1.92, 0.14, windowCreamMat, -hw + 0.06, 2.53, -3.02, 0xb8a288);
  ctx.addBox(westZone, 0.18, 1.92, 0.14, windowCreamMat, -hw + 0.06, 2.53, -0.58, 0xb8a288);
  ctx.addBox(westZone, 0.1, 0.09, 2.36, windowCreamMat, -hw + 0.06, 2.86, -1.8, 0xb8a288);
  const bGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.34, 1.76)), frostedGlassMat);
  bGlass.rotation.y = Math.PI / 2;
  bGlass.position.set(-hw + 0.03, 2.53, -1.8);
  westZone.add(bGlass);

  // Floating Pastel-Sage Shelf + 3 Rolled Pastel Towels
  ctx.addBox(westZone, 0.38, 0.09, 1.15, shelfSageMat, -hw + 0.22, 2.85, 0.45, 0x6f8e82);
  const t1 = ctx.addCyl(westZone, 0.14, 0.14, 0.56, 12, towelYellowMat, -hw + 0.24, 3.04, 0.28, 0xc2a246);
  t1.rotation.z = Math.PI / 2;
  const t2 = ctx.addCyl(westZone, 0.13, 0.13, 0.54, 12, towelPinkMat, -hw + 0.24, 3.03, 0.62, 0xc0807c);
  t2.rotation.z = Math.PI / 2;
  const t3 = ctx.addCyl(westZone, 0.14, 0.14, 0.54, 12, towelLavMat, -hw + 0.24, 3.28, 0.44, 0x8a7ba6);
  t3.rotation.z = Math.PI / 2;

  // North Wall Bath Accessories Shelf + Potted Bath Plant (frames the bathtub cleanly!)
  ctx.addBox(westZone, 1.15, 0.08, 0.28, shelfSageMat, -2.85, 2.15, -hd + 0.18, 0x6f8e82);
  ctx.addCyl(westZone, 0.08, 0.08, 0.26, 10, towelPinkMat, -3.15, 2.32, -hd + 0.18, 0xb87672);
  ctx.addCyl(westZone, 0.07, 0.08, 0.22, 10, towelLavMat, -2.9, 2.3, -hd + 0.18, 0x8a7ba6);
  ctx.addCyl(westZone, 0.11, 0.09, 0.18, 10, dadoOakMat, -2.52, 2.28, -hd + 0.18, P.woodInk);
  ctx.addSphere(westZone, 0.15, plantLeafMat, -2.52, 2.46, -hd + 0.18, 0x5c8a44);

  // East Wall Oval Mirror, Vanity Sink & Yellow Hand Towel (`bathroom_vanity_east`) — positioned so it frames Depan cleanly!
  const eastZone = new THREE.Group();
  eastZone.name = 'bathroom_vanity_east';
  ctx.root.add(eastZone);
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(hw - 0.08, 2.48, -1.65);
  const ovalFrame = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.62, 0.09, 12, 28)), dadoOakMat);
  ovalFrame.rotation.y = Math.PI / 2;
  ovalFrame.scale.set(0.76, 1.18, 1.0);
  ctx.addInkEdges(ovalFrame, P.woodInk, 34, 0.6);
  mirrorGroup.add(ovalFrame);
  const ovalGlass = new THREE.Mesh(
    ctx.trackGeo(new THREE.CircleGeometry(0.58, 24)),
    ctx.createCelMat({colorHex: 0xdff2fa, map: frostedGlassTex, flatness: 0.92}),
  );
  ovalGlass.rotation.y = -Math.PI / 2;
  ovalGlass.scale.set(0.76, 1.18, 1.0);
  ovalGlass.position.x = -0.02;
  mirrorGroup.add(ovalGlass);
  eastZone.add(mirrorGroup);

  // Pink toothbrush rail & Butter-Yellow Hanging Hand Towel on Chrome Rail
  ctx.addCyl(eastZone, 0.035, 0.035, 0.52, 10, towelPinkMat, hw - 0.12, 1.72, -2.75, 0xb87672).rotation.x = Math.PI / 2;
  ctx.addCyl(eastZone, 0.035, 0.035, 0.72, 10, chromeMat, hw - 0.14, 1.74, -0.55, 0x6f8e98).rotation.x = Math.PI / 2;
  ctx.addBox(eastZone, 0.08, 0.62, 0.44, towelYellowMat, hw - 0.16, 1.46, -0.55, 0xc2a246);

  // Cream & Oak Vanity Sink beneath oval mirror
  ctx.addSoftShadowDisc(eastZone, hw - 0.52, -1.65, 0.58, 0.92);
  ctx.addBox(eastZone, 0.78, 0.86, 1.42, tubMat, hw - 0.46, 0.43, -1.65, 0xc4b4a2);
  ctx.addBox(eastZone, 0.86, 0.09, 1.52, dadoOakMat, hw - 0.48, 0.9, -1.65, P.woodInk);
  ctx.addCyl(eastZone, 0.34, 0.24, 0.18, 16, tubMat, hw - 0.46, 1.0, -1.65, 0xb8a898);
  ctx.addCyl(eastZone, 0.03, 0.035, 0.22, 8, chromeMat, hw - 0.2, 1.08, -1.65, 0x6f8e98);
  ctx.addCyl(eastZone, 0.06, 0.07, 0.16, 10, towelPinkMat, hw - 0.44, 1.03, -1.15, 0xb87672);

  // North Wall Hero Bubble Bathtub + Yellow Rubber Ducky (`bathroom_bathtub_3d`)
  const tub = new THREE.Group();
  tub.name = 'bathroom_bathtub_3d';
  tub.position.set(-0.35, 0, -3.28);
  ctx.root.add(tub);
  ctx.addSoftShadowDisc(tub, 0, 0, 1.55, 0.88);
  for (const [fx, fz] of [
    [-1.08, -0.45],
    [1.08, -0.45],
    [-1.08, 0.45],
    [1.08, 0.45],
  ]) {
    ctx.addSphere(tub, 0.11, dadoOakMat, fx, 0.1, fz, P.woodInk);
  }
  ctx.addBox(tub, 2.48, 0.68, 1.18, tubMat, 0, 0.46, 0, 0xbcaea0);
  // Subtle recessed porcelain panel on front of tub
  ctx.addBox(tub, 2.06, 0.42, 0.04, tubTrimMat, 0, 0.46, 0.6, 0xcabca8);
  ctx.addBox(tub, 2.62, 0.11, 1.3, tubMat, 0, 0.82, 0, 0xbcaea0);
  ctx.addBox(tub, 2.34, 0.06, 1.02, waterMat, 0, 0.84, 0, null);
  const bubbleCoords: Array<[number, number, number, number]> = [
    [-0.78, 0.94, 0.12, 0.22],
    [-0.55, 0.98, -0.14, 0.26],
    [-0.25, 0.95, 0.18, 0.24],
    [0.05, 0.98, -0.08, 0.28],
    [0.38, 0.95, 0.16, 0.23],
    [0.68, 0.96, -0.12, 0.25],
    [0.88, 0.92, 0.08, 0.19],
    [-0.92, 0.91, -0.18, 0.18],
    [-0.12, 1.06, 0.06, 0.16],
    [0.24, 1.05, -0.16, 0.17],
  ];
  for (const [bx, by, bz, br] of bubbleCoords) {
    ctx.addSphere(tub, br, bubbleMat, bx, by, bz, 0xb2ccd6);
  }
  ctx.addCyl(tub, 0.04, 0.045, 0.42, 10, chromeMat, 1.24, 1.04, 0, 0x6f8e98);
  ctx.addBox(tub, 0.28, 0.07, 0.07, chromeMat, 1.12, 1.22, 0, 0x6f8e98);
  // Adorable 3D Yellow Rubber Ducky with cute eyes!
  const duck = new THREE.Group();
  duck.name = 'rubber_ducky_3d';
  duck.position.set(0.32, 0.98, 0.22);
  duck.rotation.y = -0.45;
  ctx.addSphere(duck, 0.16, duckYellowMat, 0, 0.06, 0, 0xc29c32, [1.2, 0.85, 0.95]);
  ctx.addSphere(duck, 0.11, duckYellowMat, 0.12, 0.2, 0, 0xc29c32);
  ctx.addSphere(duck, 0.055, duckBeakMat, 0.22, 0.19, 0, 0xb26226, [1.35, 0.65, 0.9]);
  ctx.addSphere(duck, 0.022, duckEyeMat, 0.16, 0.23, 0.085, null);
  ctx.addSphere(duck, 0.022, duckEyeMat, 0.16, 0.23, -0.085, null);
  tub.add(duck);

  // South Wall (`Balik` view): Mint Door, Paneled Linen Cabinet, Wicker Hamper & Duck Art
  const southZone = new THREE.Group();
  southZone.name = 'bathroom_south_zone';
  ctx.root.add(southZone);
  ctx.addBox(southZone, 1.38, 2.52, 0.14, windowCreamMat, 0, 1.26, hd - 0.08, 0xb8a288);
  ctx.addBox(southZone, 1.18, 2.38, 0.16, doorMintMat, 0, 1.22, hd - 0.09, 0x5d9082);
  ctx.addSphere(southZone, 0.06, dadoOakMat, -0.42, 1.18, hd - 0.2, P.woodInk);

  // Tall Cream Paneled Linen Cabinet (South-West) with recessed doors, drawer & oak knobs!
  ctx.addBox(southZone, 1.28, 2.08, 0.66, tubMat, -3.1, 1.12, hd - 0.42, 0xc0b09e);
  for (const [lx, lz] of [
    [-3.64, hd - 0.68],
    [-2.56, hd - 0.68],
    [-3.64, hd - 0.16],
    [-2.56, hd - 0.16],
  ]) {
    ctx.addBox(southZone, 0.1, 0.12, 0.1, dadoOakMat, lx, 0.06, lz, P.woodInk);
  }
  ctx.addBox(southZone, 0.52, 1.24, 0.04, tubTrimMat, -3.38, 1.42, hd - 0.76, 0xc2b09a);
  ctx.addBox(southZone, 0.52, 1.24, 0.04, tubTrimMat, -2.82, 1.42, hd - 0.76, 0xc2b09a);
  ctx.addBox(southZone, 1.1, 0.44, 0.04, tubTrimMat, -3.1, 0.46, hd - 0.76, 0xc2b09a);
  ctx.addSphere(southZone, 0.045, dadoOakMat, -3.18, 1.38, hd - 0.8, P.woodInk);
  ctx.addSphere(southZone, 0.045, dadoOakMat, -3.02, 1.38, hd - 0.8, P.woodInk);
  ctx.addSphere(southZone, 0.045, dadoOakMat, -3.1, 0.46, hd - 0.8, P.woodInk);
  ctx.addBox(southZone, 1.36, 0.1, 0.72, dadoOakMat, -3.1, 2.18, hd - 0.42, P.woodInk);
  ctx.addBox(southZone, 0.46, 0.12, 0.44, towelYellowMat, -3.32, 2.29, hd - 0.42, 0xc2a246);
  ctx.addBox(southZone, 0.46, 0.12, 0.44, towelLavMat, -2.84, 2.29, hd - 0.42, 0x8a7ba6);

  // Wicker Laundry Hamper (South-East)
  ctx.addCyl(southZone, 0.36, 0.3, 0.78, 14, dadoOakMat, 2.88, 0.4, hd - 0.58, P.woodInk);
  ctx.addCyl(southZone, 0.38, 0.38, 0.08, 14, windowCreamMat, 2.88, 0.82, hd - 0.58, 0xb8a288);
  // Framed Duck & Bubbles Painting on South-East Wall
  ctx.addBox(southZone, 0.92, 0.92, 0.06, dadoOakMat, 2.65, 2.38, hd - 0.07, P.woodInk);
  const duckPlane = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(0.76, 0.76)),
    ctx.createCelMat({colorHex: 0xffffff, map: duckArtTex, flatness: 0.9}),
  );
  duckPlane.rotation.y = Math.PI;
  duckPlane.position.set(2.65, 2.38, hd - 0.105);
  southZone.add(duckPlane);

  return ctx.createHandle(bounds);
}
