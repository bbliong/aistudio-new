import * as THREE from 'three';
import {
  CanvasLike,
  createFull3DRoomContext,
  createProceduralCanvas,
  createWindowGlassSheenTexture,
  Full3DFootprintRect,
  Full3DRoomBounds,
  Full3DRoomContext,
  Full3DRoomHandle,
  makeCanvasTexture,
  mulberry32,
} from './full3dStorybookCore';
import {buildDetailedOfficeWorkstation} from './full3dDetailedProps';

/**
 * Full 3D Batch 3 — 3 Iconic Town & Civic Locations (`kota` district):
 *   1. `city_street`    — Jalan Raya Kota (outdoor sunlit pastel boulevard: Bakery, Terracotta Shop,
 *                         Deli & Grocery, crosswalk, flower planters, trees, bus stop & family car)
 *   2. `fire_station`   — Pos Pemadam Kebakaran (cream & terracotta-brick garage, "FIRE STATION 1"
 *                         sign, 5 yellow helmets, arched window, hose/extinguisher bench, open
 *                         overhead garage door & sculpted 3D red fire engine)
 *   3. `police_station` — Kantor Polisi Ramah (sky-blue wall & honey-oak beadboard, cork board with
 *                         3D golden star & "COMMUNITY POLICE" plaque, arched glass entrance doors,
 *                         reception desk, waiting bench & community lockers)
 *
 * Every room matches its 2.5D Bluey-style clean plate palette, cel-shading (`toneMapped: false`),
 * warm sepia ink outlines, and Time-of-Day atmosphere, while keeping the center spawn clear.
 */

// ============================================================================
// SHARED PROCEDURAL TEXTURES & SCULPTED HELPERS
// ============================================================================

function createHoneyPlankFloorTexture(
  anisotropy: number,
  opts: {
    baseHex: string;
    plankHexes: string[];
    seamHex: string;
    grainHex: string;
    seed: number;
  },
): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = opts.baseHex;
    ctx.fillRect(0, 0, W, H);

    const rand = mulberry32(opts.seed);
    const plankCount = 8;
    const plankH = H / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const y = i * plankH;
      ctx.fillStyle = opts.plankHexes[i % opts.plankHexes.length];
      ctx.fillRect(0, y, W, plankH);

      ctx.strokeStyle = opts.grainHex;
      ctx.lineWidth = 1.4;
      for (let g = 0; g < 3; g++) {
        const gy = y + 9 + g * 18 + rand() * 7;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(W * 0.35, gy + (rand() - 0.5) * 4, W * 0.7, gy - (rand() - 0.5) * 4, W, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = opts.seamHex;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, y + 1);
      ctx.lineTo(W, y + 1);
      ctx.stroke();

      const jointX = ((i * 197 + 64) % (W - 96)) + 48;
      ctx.beginPath();
      ctx.moveTo(jointX, y);
      ctx.lineTo(jointX, y + plankH);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.0, repeatY: 3.0, anisotropy});
}

function createBeadboardTexture(
  anisotropy: number,
  opts: {baseHex: string; grooveHex: string; highlightHex: string},
): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = opts.baseHex;
    ctx.fillRect(0, 0, W, H);
    const slatW = 32;
    for (let x = 0; x < W; x += slatW) {
      ctx.fillStyle = x % 64 === 0 ? 'rgba(255, 244, 214, 0.16)' : 'rgba(176, 114, 58, 0.08)';
      ctx.fillRect(x, 0, slatW, H);
      ctx.fillStyle = opts.grooveHex;
      ctx.fillRect(x, 0, 2.2, H);
      ctx.fillStyle = opts.highlightHex;
      ctx.fillRect(x + 2.2, 0, 1.8, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4.5, repeatY: 1.0, anisotropy});
}

function createWarmBrickTexture(
  anisotropy: number,
  opts: {
    mortarHex: string;
    brickHexes: string[];
    seed: number;
    repeatX?: number;
    repeatY?: number;
  },
): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = opts.mortarHex;
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(opts.seed);
    const rows = 6;
    const cols = 6;
    const rowH = H / rows;
    const colW = W / cols;
    const pad = 4;

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : colW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const bx = c * colW + offset + pad * 0.5;
        const by = r * rowH + pad * 0.5;
        const bw = colW - pad;
        const bh = rowH - pad;
        ctx.fillStyle = opts.brickHexes[Math.floor(rand() * opts.brickHexes.length)];
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = 'rgba(255, 240, 224, 0.18)';
        ctx.fillRect(bx + 2, by + 2, bw - 4, 4);
      }
    }
  }
  return makeCanvasTexture(canvas, {
    srgb: true,
    repeatX: opts.repeatX ?? 3.6,
    repeatY: opts.repeatY ?? 1.2,
    anisotropy,
  });
}

function createGarageConcreteTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e7bf95';
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(4109);
    // Warm sunlit concrete slabs
    const slabW = 256;
    const slabH = 256;
    const tones = ['#e9c39b', '#e3b88d', '#ecc8a0', '#e5bc92'];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = tones[(r * 2 + c) % tones.length];
        ctx.fillRect(c * slabW, r * slabH, slabW, slabH);
      }
    }
    // Expansion joints
    ctx.strokeStyle = 'rgba(136, 88, 56, 0.42)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(W, 2);
    ctx.moveTo(0, slabH);
    ctx.lineTo(W, slabH);
    ctx.moveTo(2, 0);
    ctx.lineTo(2, H);
    ctx.moveTo(slabW, 0);
    ctx.lineTo(slabW, H);
    ctx.stroke();

    // Gentle storybook scuff dashes & speckles
    ctx.strokeStyle = 'rgba(148, 96, 62, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const sx = rand() * (W - 40) + 20;
      const sy = rand() * (H - 40) + 20;
      const len = 10 + rand() * 18;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len, sy + (rand() - 0.5) * 6);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.5, repeatY: 2.5, anisotropy});
}

function createSignboardTexture(
  anisotropy: number,
  opts: {
    width?: number;
    height?: number;
    bgHex: string;
    borderHex: string;
    textHex: string;
    text: string;
    subtext?: string;
    fontSize?: number;
    woodGrain?: boolean;
  },
): THREE.CanvasTexture {
  const W = opts.width ?? 512;
  const H = opts.height ?? 160;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = opts.bgHex;
    ctx.fillRect(0, 0, W, H);
    if (opts.woodGrain) {
      ctx.strokeStyle = 'rgba(154, 98, 52, 0.18)';
      ctx.lineWidth = 2;
      for (let y = 18; y < H; y += 22) {
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.bezierCurveTo(W * 0.35, y + 4, W * 0.7, y - 4, W - 10, y);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = opts.borderHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, W - 16, H - 16);

    ctx.fillStyle = opts.textHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fs = opts.fontSize ?? 52;
    ctx.font = `900 ${fs}px "Nunito", "Fredoka", "Trebuchet MS", sans-serif`;
    if (opts.subtext) {
      ctx.fillText(opts.text, W / 2, H * 0.42);
      ctx.font = `800 ${Math.round(fs * 0.54)}px "Nunito", "Trebuchet MS", sans-serif`;
      ctx.fillText(opts.subtext, W / 2, H * 0.76);
    } else {
      ctx.fillText(opts.text, W / 2, H * 0.53);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createPaintedArtworkTexture(
  anisotropy: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  width = 384,
  height = 256,
): THREE.CanvasTexture {
  const canvas: CanvasLike | null = createProceduralCanvas(width, height);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

/** Sculpted storybook tree with tapered trunk, branches & multi-puff sunlit foliage crown. */
function buildStorybookTree(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  z: number,
  scale: number,
  colors: {trunk: number; crownLight: number; crownMid: number; crownDeep: number; ink: number},
): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  const trunkMat = ctx.createCelMat({
    colorHex: colors.trunk,
    shadowTintHex: 0x9b7054,
    flatness: 0.8,
    isOutdoor: true,
  });
  const lightMat = ctx.createCelMat({
    colorHex: colors.crownLight,
    shadowTintHex: colors.crownMid,
    flatness: 0.84,
    isOutdoor: true,
  });
  const midMat = ctx.createCelMat({
    colorHex: colors.crownMid,
    shadowTintHex: colors.crownDeep,
    flatness: 0.84,
    isOutdoor: true,
  });

  ctx.addSoftShadowDisc(tree, 0, 0, 1.05 * scale, 0.9 * scale);
  ctx.addCyl(tree, 0.14 * scale, 0.24 * scale, 1.75 * scale, 10, trunkMat, 0, 0.88 * scale, 0, 0x8a5d42);
  // Forked upper boughs
  const leftBough = ctx.addCyl(tree, 0.08 * scale, 0.12 * scale, 0.72 * scale, 8, trunkMat, -0.22 * scale, 1.65 * scale, 0, 0x8a5d42);
  leftBough.rotation.z = 0.48;
  const rightBough = ctx.addCyl(tree, 0.08 * scale, 0.12 * scale, 0.68 * scale, 8, trunkMat, 0.2 * scale, 1.68 * scale, 0.08 * scale, 0x8a5d42);
  rightBough.rotation.z = -0.45;

  // Multi-puff sunlit pastel canopy
  ctx.addSphere(tree, 0.88 * scale, lightMat, 0, 2.75 * scale, 0.05 * scale, colors.ink);
  ctx.addSphere(tree, 0.74 * scale, midMat, -0.62 * scale, 2.28 * scale, 0.18 * scale, colors.ink);
  ctx.addSphere(tree, 0.72 * scale, midMat, 0.62 * scale, 2.34 * scale, -0.14 * scale, colors.ink);
  ctx.addSphere(tree, 0.65 * scale, lightMat, 0.12 * scale, 2.48 * scale, 0.56 * scale, colors.ink);
  ctx.addSphere(tree, 0.62 * scale, midMat, -0.18 * scale, 2.38 * scale, -0.52 * scale, colors.ink);
  ctx.addSphere(tree, 0.56 * scale, lightMat, 0.02 * scale, 3.35 * scale, -0.05 * scale, colors.ink);

  parent.add(tree);
  return tree;
}

/** Sculpted raised timber flower planter with rounded shrubs & colorful storybook blossoms. */
function buildFlowerPlanter(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  seed: number,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const rand = mulberry32(seed);
  const rimMat = ctx.createCelMat({colorHex: 0xdca47c, shadowTintHex: 0xba7d54, flatness: 0.78, isOutdoor: true});
  const soilMat = ctx.createCelMat({colorHex: 0x9b6e4e, shadowTintHex: 0x7c5338, flatness: 0.84, isOutdoor: true});
  const leafMat = ctx.createCelMat({colorHex: 0x8cc884, shadowTintHex: 0x6ea86c, flatness: 0.84, isOutdoor: true});
  const leafLightMat = ctx.createCelMat({colorHex: 0xb2dc90, shadowTintHex: 0x8cc276, flatness: 0.85, isOutdoor: true});
  const bloomMats = [0xf7c2d2, 0xc9b4ee, 0xffe486, 0xffffff].map((hex) =>
    ctx.createCelMat({colorHex: hex, flatness: 0.9, isOutdoor: true}),
  );

  ctx.addSoftShadowDisc(g, 0, 0, w * 0.58, d * 0.62);
  ctx.addBox(g, w, 0.22, d, rimMat, 0, 0.11, 0, 0x8c5938);
  ctx.addBox(g, w + 0.08, 0.06, d + 0.08, rimMat, 0, 0.23, 0, 0x8c5938);
  ctx.addBox(g, w - 0.12, 0.04, d - 0.12, soilMat, 0, 0.24, 0, null);

  // Leafy puffs
  const puffs = Math.max(3, Math.round(w * 2.4));
  for (let i = 0; i < puffs; i++) {
    const px = -w * 0.34 + (i / Math.max(1, puffs - 1)) * w * 0.68;
    const pz = (rand() - 0.5) * d * 0.26;
    const r = 0.2 + rand() * 0.08;
    ctx.addSphere(g, r, i % 2 === 0 ? leafMat : leafLightMat, px, 0.36 + rand() * 0.06, pz, 0x5c8c58, [1.15, 0.86, 1.0]);
  }
  // Flowers
  for (let f = 0; f < puffs * 2; f++) {
    const fx = (rand() - 0.5) * (w - 0.24);
    const fz = (rand() - 0.5) * (d - 0.18);
    const fy = 0.5 + rand() * 0.14;
    ctx.addSphere(g, 0.055, bloomMats[f % bloomMats.length], fx, fy, fz, 0x8c5938);
  }
  parent.add(g);
  return g;
}

/** Sculpted multi-part red cartoon fire extinguisher (for both Fire Station & Police Station). */
function buildFireExtinguisher(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1.0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const redMat = ctx.createCelMat({colorHex: 0xe95f52, shadowTintHex: 0xc23e36, flatness: 0.74});
  const metalMat = ctx.createCelMat({colorHex: 0x8ea0b2, shadowTintHex: 0x67788a, flatness: 0.72});
  const labelMat = ctx.createCelMat({colorHex: 0xfef4d8, shadowTintHex: 0xe6d4ae, flatness: 0.86});

  // Main cylinder + domed shoulder
  ctx.addCyl(g, 0.11, 0.11, 0.44, 14, redMat, 0, 0.22, 0, 0x863628);
  ctx.addSphere(g, 0.11, redMat, 0, 0.44, 0, 0x863628, [1, 0.72, 1]);
  // Label band
  ctx.addCyl(g, 0.114, 0.114, 0.14, 14, labelMat, 0, 0.24, 0, 0x863628);
  // Valve neck & trigger lever
  ctx.addCyl(g, 0.032, 0.04, 0.09, 10, metalMat, 0, 0.54, 0, 0x52606e);
  const lever = ctx.addBox(g, 0.13, 0.025, 0.03, metalMat, 0.05, 0.6, 0, 0x52606e);
  lever.rotation.z = 0.25;
  // Curved discharge hose + nozzle
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.56, 0),
    new THREE.Vector3(-0.15, 0.54, 0.04),
    new THREE.Vector3(-0.16, 0.34, 0.06),
    new THREE.Vector3(-0.15, 0.16, 0.04),
  ]);
  const hoseGeo = ctx.trackGeo(new THREE.TubeGeometry(curve, 14, 0.018, 8, false));
  const hose = new THREE.Mesh(hoseGeo, metalMat);
  ctx.addInkEdges(hose, 0x4b5764, 34, 0.6);
  g.add(hose);

  parent.add(g);
  return g;
}

// ============================================================================
// 1. JALAN RAYA KOTA (`city_street`) — OUTDOOR PASTEL MAIN STREET
// ============================================================================

export const FULL3D_CITY_STREET_25D_PALETTE = {
  roadBlue: 0x9cb4cb,
  roadShadow: 0x819cb8,
  sidewalkCream: 0xf7e8c4,
  curbTan: 0xe6cb9c,
  crosswalkWhite: 0xfefcf6,
  bakeryYellow: 0xf7df94,
  bakeryRoof: 0xc98a5b,
  bakeryAwningGold: 0xf2bf66,
  cafeTerracotta: 0xe6a882,
  cafeTrim: 0xc97b58,
  deliMint: 0x9ad8b9,
  deliCream: 0xeaf6df,
  deliTextGreen: 0x3b725e,
  treeGoldLight: 0xd6df82,
  treeSageMid: 0x89ba82,
  treeDeep: 0x629670,
  carPastelBlue: 0x7eb8e2,
  carCreamRoof: 0xfdf5e2,
  lampBronze: 0x7c6858,
  inkWarm: 0x8d5f42,
} as const;

export function computeFull3DCityStreetBounds(floorY: number): Full3DRoomBounds {
  // Spacious open-sky boulevard so orbit stays comfortably between North & South storefronts
  const width = 13.0;
  const depth = 12.6;
  const height = 6.4;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 45,
    defaultRadius: 5.35,
    minDistance: 2.4,
    maxDistance: 5.65,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.54,
  };
}

export function getFull3DCityStreetFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'bakery_building', minX: -5.2, maxX: -1.65, minZ: -5.4, maxZ: -2.45},
    {id: 'terracotta_shop', minX: -1.65, maxX: 1.65, minZ: -5.4, maxZ: -2.55},
    {id: 'deli_grocery_building', minX: 1.65, maxX: 5.3, minZ: -5.4, maxZ: -2.45},
    {id: 'north_planter_left', minX: -2.05, maxX: -0.95, minZ: -2.55, maxZ: -1.85},
    {id: 'north_planter_right', minX: 1.05, maxX: 2.35, minZ: -2.55, maxZ: -1.75},
    {id: 'family_car_east', minX: 2.55, maxX: 4.9, minZ: -1.15, maxZ: 0.45},
    {id: 'bus_stop_south_west', minX: -4.4, maxX: -1.85, minZ: 3.15, maxZ: 4.95},
    {id: 'south_planter_east', minX: 2.35, maxX: 4.65, minZ: 3.05, maxZ: 4.65},
  ];
}

function createRoadAsphaltTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#96aec6');
    grad.addColorStop(0.5, '#a4bbd2');
    grad.addColorStop(1, '#92abc4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Subtle sunlit diagonal wash & pastel grain
    const rand = mulberry32(9901);
    ctx.fillStyle = 'rgba(255, 250, 238, 0.08)';
    for (let i = 0; i < 160; i++) {
      ctx.fillRect(rand() * W, rand() * H, 4 + rand() * 8, 2);
    }
    // Crisp road edge gutter lines
    ctx.fillStyle = 'rgba(246, 240, 224, 0.45)';
    ctx.fillRect(0, 12, W, 6);
    ctx.fillRect(0, H - 18, W, 6);
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4, repeatY: 1, anisotropy});
}

function createSidewalkPaverTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8e9c6';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(176, 134, 88, 0.38)';
    ctx.lineWidth = 3;
    const cols = 4;
    for (let c = 0; c <= cols; c++) {
      const x = (c / cols) * W;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, H * 0.5);
    ctx.lineTo(W, H * 0.5);
    ctx.stroke();
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 6, repeatY: 1, anisotropy});
}

function createScallopedAwningGroup(
  ctx: Full3DRoomContext,
  width: number,
  depth: number,
  colorA: number,
  colorB: number,
  stripes: number,
  inkHex: number,
): THREE.Group {
  const g = new THREE.Group();
  const matA = ctx.createCelMat({colorHex: colorA, shadowTintHex: 0xd9a864, flatness: 0.8, isOutdoor: true});
  const matB = ctx.createCelMat({colorHex: colorB, shadowTintHex: 0xe6d6b6, flatness: 0.84, isOutdoor: true});
  const sw = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = -width / 2 + sw * (i + 0.5);
    const mat = i % 2 === 0 ? matA : matB;
    const slope = ctx.addBox(g, sw, 0.08, depth, mat, sx, 0.14, depth * 0.45, inkHex);
    slope.rotation.x = 0.34;
    // Rounded front valance scallop
    const valance = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(sw * 0.48, sw * 0.48, 0.06, 12, 1, false, 0, Math.PI)),
      mat,
    );
    valance.rotation.x = Math.PI / 2;
    valance.rotation.z = Math.PI;
    valance.position.set(sx, -0.02, depth * 0.88);
    ctx.addInkEdges(valance, inkHex, 38, 0.55);
    g.add(valance);
  }
  return g;
}

/** Sculpted multi-part storybook family hatchback car (chassis, cabin, glass, 4 wheels, lamps). */
function buildPastelFamilyCar(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
): THREE.Group {
  const car = new THREE.Group();
  car.name = 'city_family_car';
  car.position.set(x, y, z);

  const P = FULL3D_CITY_STREET_25D_PALETTE;
  const bodyMat = ctx.createCelMat({colorHex: P.carPastelBlue, shadowTintHex: 0x5c96c2, flatness: 0.74, isOutdoor: true});
  const roofMat = ctx.createCelMat({colorHex: P.carCreamRoof, shadowTintHex: 0xe4d5b6, flatness: 0.82, isOutdoor: true});
  const bumperMat = ctx.createCelMat({colorHex: 0xf4e8d2, shadowTintHex: 0xd6c4a4, flatness: 0.8, isOutdoor: true});
  const tireMat = ctx.createCelMat({colorHex: 0x525a68, shadowTintHex: 0x3b424e, flatness: 0.8, isOutdoor: true});
  const hubMat = ctx.createCelMat({colorHex: 0xfdf5e2, shadowTintHex: 0xd8cdb4, flatness: 0.84, isOutdoor: true});
  const glassMat = ctx.createCelMat({colorHex: 0xd8f2fc, shadowTintHex: 0xaad2ea, flatness: 0.86, isOutdoor: true});
  const headlightMat = ctx.createCelMat({
    colorHex: 0xfff5c0,
    shadowTintHex: 0xf2d27a,
    flatness: 0.92,
    emissiveBoost: 0.16,
    isOutdoor: true,
  });
  ctx.registerEmissiveLampMat(headlightMat, 0.12, 0.72);
  const tailMat = ctx.createCelMat({
    colorHex: 0xf47a6c,
    shadowTintHex: 0xcc5248,
    flatness: 0.88,
    emissiveBoost: 0.08,
    isOutdoor: true,
  });
  ctx.registerEmissiveLampMat(tailMat, 0.06, 0.55);

  ctx.addSoftShadowDisc(car, 0, 0, 1.35, 0.78);

  // Lower sculpted body + rounded hood & trunk
  ctx.addBox(car, 2.24, 0.52, 1.12, bodyMat, 0, 0.46, 0, 0x4b6e8e);
  ctx.addBox(car, 2.34, 0.14, 1.16, bumperMat, 0, 0.25, 0, 0x8d6c4e);
  // Upper rounded cabin
  ctx.addBox(car, 1.28, 0.5, 1.0, roofMat, 0.08, 0.94, 0, 0x8d6c4e);
  // Windshield & rear/side windows
  ctx.addBox(car, 0.06, 0.36, 0.84, glassMat, -0.57, 0.94, 0, 0x567a98);
  ctx.addBox(car, 0.06, 0.34, 0.84, glassMat, 0.73, 0.94, 0, 0x567a98);
  ctx.addBox(car, 1.06, 0.34, 1.03, glassMat, 0.08, 0.94, 0, 0x567a98);
  // Center window pillar
  ctx.addBox(car, 0.1, 0.44, 1.05, roofMat, 0.08, 0.94, 0, 0x8d6c4e);
  // Roof luggage bar
  ctx.addBox(car, 0.92, 0.05, 0.8, bumperMat, 0.08, 1.22, 0, 0x8d6c4e);

  // Headlights (facing -X along street) & taillights (+X)
  for (const lz of [-0.36, 0.36]) {
    const hl = ctx.addCyl(car, 0.09, 0.09, 0.06, 12, headlightMat, -1.14, 0.52, lz, 0x8d6c4e);
    hl.rotation.z = Math.PI / 2;
    ctx.addBox(car, 0.05, 0.14, 0.16, tailMat, 1.14, 0.52, lz, 0x8c3a32);
  }
  // Chrome grille
  ctx.addBox(car, 0.05, 0.16, 0.44, bumperMat, -1.13, 0.45, 0, 0x8d6c4e);

  // 4 sculpted wheels with hubcaps
  for (const wx of [-0.72, 0.72]) {
    for (const wz of [-0.56, 0.56]) {
      const tire = ctx.addCyl(car, 0.25, 0.25, 0.16, 16, tireMat, wx, 0.25, wz, 0x2e3540);
      tire.rotation.x = Math.PI / 2;
      const hub = ctx.addCyl(car, 0.13, 0.13, 0.18, 12, hubMat, wx, 0.25, wz, 0x7b6a56);
      hub.rotation.x = Math.PI / 2;
    }
  }

  parent.add(car);
  return car;
}

export function buildFull3DCityStreet(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DCityStreetBounds(floorY);
  const P = FULL3D_CITY_STREET_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_city_street', floorY, [-5.0, 5.0, -3.5, 3.5], [0, 3.8, 0]);

  // Open sky & green town hills beyond the street
  ctx.buildSkyAndBackyard({
    seed: 6101,
    fenceNorthZ: -12.5,
    fenceWestX: -12.5,
    treePositions: [
      {x: -8.6, z: -7.5, scale: 1.35},
      {x: -3.2, z: -8.6, scale: 1.55},
      {x: 3.4, z: -8.4, scale: 1.48},
      {x: 8.6, z: -7.2, scale: 1.38},
      {x: -9.4, z: 1.5, scale: 1.25},
      {x: 9.4, z: 1.2, scale: 1.25},
      {x: -6.2, z: 8.4, scale: 1.32},
      {x: 5.8, z: 8.6, scale: 1.35},
    ],
  });

  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  // ---- ROADWAY & SIDEWALKS (matching 2.5D blue-slate road + warm cream curbs) ----
  const roadTex = ctx.trackTex(createRoadAsphaltTexture(maxAnisotropy));
  const roadMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: roadTex,
    shadowTintHex: P.roadShadow,
    flatness: 0.86,
    sunPool: true,
    isOutdoor: true,
  });
  const road = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(34, 4.1)), roadMat);
  road.name = 'city_road_asphalt';
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.0, 0.05);
  arch.add(road);

  const sidewalkTex = ctx.trackTex(createSidewalkPaverTexture(maxAnisotropy));
  const sidewalkMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: sidewalkTex,
    shadowTintHex: P.curbTan,
    flatness: 0.86,
    isOutdoor: true,
  });
  const curbMat = ctx.createCelMat({
    colorHex: P.curbTan,
    shadowTintHex: 0xc9ab7c,
    flatness: 0.8,
    isOutdoor: true,
  });

  // North & South raised sidewalks (y = 0.08 top surface)
  ctx.addBox(arch, 34, 0.1, 4.4, sidewalkMat, 0, 0.03, -4.15, P.inkWarm);
  ctx.addBox(arch, 34, 0.11, 0.22, curbMat, 0, 0.035, -2.02, P.inkWarm);

  ctx.addBox(arch, 34, 0.1, 4.4, sidewalkMat, 0, 0.03, 4.25, P.inkWarm);
  ctx.addBox(arch, 34, 0.11, 0.22, curbMat, 0, 0.035, 2.12, P.inkWarm);

  // Crisp Zebra Crosswalk in center (y = 0.026 >= 0.02 so zero Z-fighting!)
  const crosswalk = new THREE.Group();
  crosswalk.name = 'city_crosswalk_marking';
  crosswalk.position.set(0, 0.026, 0.05);
  const stripeMat = ctx.createCelMat({
    colorHex: P.crosswalkWhite,
    shadowTintHex: 0xdce4ee,
    flatness: 0.92,
    isOutdoor: true,
  });
  for (let i = 0; i < 5; i++) {
    const sz = -1.28 + i * 0.64;
    ctx.addBox(crosswalk, 1.85, 0.014, 0.34, stripeMat, 0, 0, sz, 0x8ea4bc);
  }
  ctx.root.add(crosswalk);

  // Shared storefront materials
  const glassWarmMat = ctx.createCelMat({
    colorHex: 0xffe9aa,
    shadowTintHex: 0xf4c878,
    flatness: 0.9,
    emissiveBoost: 0.12,
    isOutdoor: true,
  });
  ctx.registerEmissiveLampMat(glassWarmMat, 0.1, 0.56);
  const glassCoolMat = ctx.createCelMat({
    colorHex: 0x9ec4d8,
    shadowTintHex: 0x7ea5be,
    flatness: 0.86,
    emissiveBoost: 0.08,
    isOutdoor: true,
  });
  ctx.registerEmissiveLampMat(glassCoolMat, 0.08, 0.48);
  const doorOakMat = ctx.createCelMat({colorHex: 0xd8a376, shadowTintHex: 0xb68156, flatness: 0.8, isOutdoor: true});
  const doorTrimMat = ctx.createCelMat({colorHex: 0xf5e5c8, shadowTintHex: 0xdac6a4, flatness: 0.82, isOutdoor: true});

  // ---- BUILDING 1 (NORTH-LEFT): PASTEL YELLOW BAKERY ----
  const bakery = new THREE.Group();
  bakery.name = 'city_bakery_storefront';
  bakery.position.set(-3.45, 0.08, -3.95);
  const bakeryWallMat = ctx.createCelMat({colorHex: P.bakeryYellow, shadowTintHex: 0xe2c374, flatness: 0.82, isOutdoor: true});
  const bakeryRoofMat = ctx.createCelMat({colorHex: P.bakeryRoof, shadowTintHex: 0xa66b42, flatness: 0.78, isOutdoor: true});
  const bakeryBaseMat = ctx.createCelMat({colorHex: 0xe6bd8a, shadowTintHex: 0xc49a68, flatness: 0.8, isOutdoor: true});

  ctx.addBox(bakery, 3.35, 2.75, 2.55, bakeryWallMat, 0, 1.38, 0, P.inkWarm);
  ctx.addBox(bakery, 3.42, 0.34, 2.62, bakeryBaseMat, 0, 0.17, 0, P.inkWarm);
  ctx.addBox(bakery, 3.52, 0.22, 2.72, bakeryRoofMat, 0, 2.8, 0, P.inkWarm);

  // Arched sculpted parapet crest (ExtrudeGeometry)
  const archShape = new THREE.Shape();
  archShape.absarc(0, 0, 1.15, 0, Math.PI, false);
  archShape.lineTo(-1.15, 0);
  const archGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(archShape, {depth: 0.28, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2}),
  );
  const bakeryArch = new THREE.Mesh(archGeo, bakeryRoofMat);
  bakeryArch.position.set(0, 2.84, 1.05);
  ctx.addInkEdges(bakeryArch, P.inkWarm, 28, 0.68);
  bakery.add(bakeryArch);
  const archInnerGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(archShape, {depth: 0.14, bevelEnabled: false}));
  const bakeryArchIn = new THREE.Mesh(archInnerGeo, bakeryWallMat);
  bakeryArchIn.scale.set(0.84, 0.82, 1);
  bakeryArchIn.position.set(0, 2.86, 1.24);
  ctx.addInkEdges(bakeryArchIn, P.inkWarm, 28, 0.62);
  bakery.add(bakeryArchIn);

  // "BAKERY" wooden signboard
  const bakerySignTex = ctx.trackTex(
    createSignboardTexture(maxAnisotropy, {
      bgHex: '#fdf2d6',
      borderHex: '#c48352',
      textHex: '#8d5336',
      text: 'BAKERY',
      fontSize: 82,
    }),
  );
  const bakerySignMat = ctx.createCelMat({colorHex: 0xffffff, map: bakerySignTex, flatness: 0.9, isOutdoor: true});
  ctx.addBox(bakery, 1.98, 0.56, 0.14, bakerySignMat, 0, 2.3, 1.32, P.inkWarm);

  // Scalloped gold-and-cream bakery awning
  const bakeryAwning = createScallopedAwningGroup(ctx, 3.32, 0.85, P.bakeryAwningGold, 0xfef5dc, 9, P.inkWarm);
  bakeryAwning.position.set(0, 1.72, 1.24);
  bakery.add(bakeryAwning);

  // Door + "OPEN" & "FRESH BREAD" display windows
  ctx.addBox(bakery, 0.72, 1.48, 0.12, doorOakMat, 0, 0.74, 1.28, P.inkWarm);
  ctx.addBox(bakery, 0.44, 0.52, 0.14, glassCoolMat, 0, 1.06, 1.29, P.inkWarm);
  ctx.addSphere(bakery, 0.045, doorTrimMat, 0.22, 0.72, 1.37, P.inkWarm);

  const openSignTex = ctx.trackTex(
    createSignboardTexture(maxAnisotropy, {
      width: 256,
      height: 256,
      bgHex: '#8eb1c9',
      borderHex: '#b87f52',
      textHex: '#fff9eb',
      text: 'OPEN',
      fontSize: 56,
    }),
  );
  const breadSignTex = ctx.trackTex(
    createSignboardTexture(maxAnisotropy, {
      width: 256,
      height: 256,
      bgHex: '#8eb1c9',
      borderHex: '#b87f52',
      textHex: '#fff9eb',
      text: 'FRESH',
      subtext: 'BREAD',
      fontSize: 48,
    }),
  );
  ctx.addBox(bakery, 0.88, 0.96, 0.14, doorOakMat, -1.04, 0.94, 1.28, P.inkWarm);
  ctx.addBox(bakery, 0.74, 0.82, 0.16, ctx.createCelMat({colorHex: 0xffffff, map: openSignTex, flatness: 0.9, isOutdoor: true}), -1.04, 0.94, 1.29, P.inkWarm);
  ctx.addBox(bakery, 0.88, 0.96, 0.14, doorOakMat, 1.04, 0.94, 1.28, P.inkWarm);
  ctx.addBox(bakery, 0.74, 0.82, 0.16, ctx.createCelMat({colorHex: 0xffffff, map: breadSignTex, flatness: 0.9, isOutdoor: true}), 1.04, 0.94, 1.29, P.inkWarm);
  ctx.root.add(bakery);

  // ---- BUILDING 2 (NORTH-CENTER): TERRACOTTA CAFE TOWNHOUSE ----
  const shopMid = new THREE.Group();
  shopMid.name = 'city_terracotta_shop';
  shopMid.position.set(0.0, 0.08, -4.05);
  const terraWallMat = ctx.createCelMat({colorHex: P.cafeTerracotta, shadowTintHex: 0xc98462, flatness: 0.8, isOutdoor: true});
  const terraTrimMat = ctx.createCelMat({colorHex: P.cafeTrim, shadowTintHex: 0xa66144, flatness: 0.78, isOutdoor: true});
  const terraCreamMat = ctx.createCelMat({colorHex: 0xf7dfc2, shadowTintHex: 0xdcb994, flatness: 0.84, isOutdoor: true});

  ctx.addBox(shopMid, 3.2, 2.58, 2.4, terraWallMat, 0, 1.29, 0, P.inkWarm);
  ctx.addBox(shopMid, 3.28, 0.3, 2.48, terraTrimMat, 0, 0.15, 0, P.inkWarm);
  ctx.addBox(shopMid, 3.36, 0.24, 2.56, terraTrimMat, 0, 2.54, 0, P.inkWarm);
  // Ornate scalloped parapet crown
  const midCrown = new THREE.Mesh(archGeo, terraTrimMat);
  midCrown.scale.set(0.82, 0.78, 0.95);
  midCrown.position.set(0, 2.58, 1.0);
  ctx.addInkEdges(midCrown, P.inkWarm, 28, 0.65);
  shopMid.add(midCrown);
  // Decorative frieze band + scallops
  ctx.addBox(shopMid, 2.9, 0.26, 0.12, terraCreamMat, 0, 2.16, 1.22, P.inkWarm);
  ctx.addBox(shopMid, 3.22, 0.18, 0.22, terraTrimMat, 0, 1.78, 1.26, P.inkWarm);
  // Center recessed doorway + sunlit warm windows
  ctx.addBox(shopMid, 0.86, 1.48, 0.12, terraCreamMat, 0, 0.74, 1.2, P.inkWarm);
  ctx.addBox(shopMid, 0.68, 1.38, 0.14, doorTrimMat, 0, 0.71, 1.22, P.inkWarm);
  ctx.addBox(shopMid, 0.44, 0.56, 0.16, glassWarmMat, 0, 1.06, 1.23, P.inkWarm);
  for (const wx of [-0.98, 0.98]) {
    ctx.addBox(shopMid, 0.9, 1.08, 0.12, terraCreamMat, wx, 0.96, 1.2, P.inkWarm);
    ctx.addBox(shopMid, 0.74, 0.58, 0.15, glassWarmMat, wx, 0.78, 1.22, P.inkWarm);
    ctx.addBox(shopMid, 0.74, 0.28, 0.15, glassWarmMat, wx, 1.28, 1.22, P.inkWarm);
  }
  ctx.root.add(shopMid);

  // ---- BUILDING 3 (NORTH-RIGHT): PASTEL MINT DELI & GROCERY ----
  const deli = new THREE.Group();
  deli.name = 'city_deli_storefront';
  deli.position.set(3.45, 0.08, -3.95);
  const deliWallMat = ctx.createCelMat({colorHex: P.deliMint, shadowTintHex: 0x76b898, flatness: 0.82, isOutdoor: true});
  const deliCreamMat = ctx.createCelMat({colorHex: P.deliCream, shadowTintHex: 0xcbe0be, flatness: 0.86, isOutdoor: true});
  const deliBaseMat = ctx.createCelMat({colorHex: 0x7bc2a0, shadowTintHex: 0x5ca082, flatness: 0.8, isOutdoor: true});

  ctx.addBox(deli, 3.4, 2.75, 2.55, deliWallMat, 0, 1.38, 0, 0x4b7a68);
  ctx.addBox(deli, 3.46, 0.34, 2.62, deliBaseMat, 0, 0.17, 0, 0x4b7a68);
  ctx.addBox(deli, 3.54, 0.22, 2.7, deliCreamMat, 0, 2.8, 0, 0x4b7a68);

  const deliArch = new THREE.Mesh(archGeo, deliCreamMat);
  deliArch.position.set(0, 2.84, 1.05);
  ctx.addInkEdges(deliArch, 0x4b7a68, 28, 0.65);
  deli.add(deliArch);
  const deliArchIn = new THREE.Mesh(archInnerGeo, deliWallMat);
  deliArchIn.scale.set(0.84, 0.82, 1);
  deliArchIn.position.set(0, 2.86, 1.24);
  ctx.addInkEdges(deliArchIn, 0x4b7a68, 28, 0.6);
  deli.add(deliArchIn);

  // "DELI & GROCERY" signboard
  const deliSignTex = ctx.trackTex(
    createSignboardTexture(maxAnisotropy, {
      width: 560,
      height: 150,
      bgHex: '#fdf7e3',
      borderHex: '#7bc2a0',
      textHex: '#356c58',
      text: 'DELI & GROCERY',
      fontSize: 54,
    }),
  );
  ctx.addBox(deli, 2.48, 0.56, 0.14, ctx.createCelMat({colorHex: 0xffffff, map: deliSignTex, flatness: 0.9, isOutdoor: true}), 0, 2.3, 1.32, 0x4b7a68);

  // Mint & cream awning
  const deliAwning = createScallopedAwningGroup(ctx, 3.36, 0.82, 0x8ccfb0, 0xfdf8e6, 9, 0x4b7a68);
  deliAwning.position.set(0, 1.72, 1.24);
  deli.add(deliAwning);

  // Door + "THE CORNER STORE" window + hanging corner sign
  ctx.addBox(deli, 0.72, 1.48, 0.12, doorOakMat, 0, 0.74, 1.28, 0x5c6e5c);
  ctx.addBox(deli, 0.44, 0.52, 0.14, glassCoolMat, 0, 1.06, 1.29, 0x5c6e5c);

  const cornerTex = ctx.trackTex(
    createSignboardTexture(maxAnisotropy, {
      width: 256,
      height: 256,
      bgHex: '#f6edd0',
      borderHex: '#8cb694',
      textHex: '#4f6e5c',
      text: 'CORNER',
      subtext: 'STORE',
      fontSize: 44,
    }),
  );
  ctx.addBox(deli, 0.9, 0.98, 0.14, deliCreamMat, -1.04, 0.94, 1.28, 0x4b7a68);
  ctx.addBox(deli, 0.76, 0.84, 0.16, glassCoolMat, -1.04, 0.94, 1.29, 0x4b7a68);
  ctx.addBox(deli, 0.9, 0.98, 0.14, deliCreamMat, 1.04, 0.94, 1.28, 0x4b7a68);
  ctx.addBox(deli, 0.76, 0.84, 0.16, ctx.createCelMat({colorHex: 0xffffff, map: cornerTex, flatness: 0.9, isOutdoor: true}), 1.04, 0.94, 1.29, 0x4b7a68);

  // Side projecting grocer blade sign
  ctx.addBox(deli, 0.48, 0.48, 0.08, deliCreamMat, 1.98, 2.02, 1.15, P.inkWarm);
  ctx.root.add(deli);

  // ---- STREET TREES, WOODEN FENCE, PLANTERS & VINTAGE STREETLAMPS ----
  const treeColors = {
    trunk: 0xc2936c,
    crownLight: P.treeGoldLight,
    crownMid: P.treeSageMid,
    crownDeep: P.treeDeep,
    ink: 0x568262,
  };
  const treesGroup = new THREE.Group();
  treesGroup.name = 'city_street_trees';
  buildStorybookTree(ctx, treesGroup, -5.8, -3.2, 1.12, treeColors);
  buildStorybookTree(ctx, treesGroup, 1.72, -2.28, 0.74, treeColors);
  buildStorybookTree(ctx, treesGroup, 5.95, -3.1, 1.16, treeColors);
  buildStorybookTree(ctx, treesGroup, -5.6, 3.6, 1.05, treeColors);
  buildStorybookTree(ctx, treesGroup, 5.4, 3.8, 1.08, treeColors);
  ctx.root.add(treesGroup);

  // Raised flower planters matching the 2.5D plate (North curb + South foreground corners)
  const planters = new THREE.Group();
  planters.name = 'city_flower_planters';
  buildFlowerPlanter(ctx, planters, -1.5, 0.08, -2.26, 1.12, 0.56, 310);
  buildFlowerPlanter(ctx, planters, 1.72, 0.08, -2.24, 1.18, 0.56, 311);
  buildFlowerPlanter(ctx, planters, 3.45, 0.08, 3.85, 1.85, 0.82, 312);
  buildFlowerPlanter(ctx, planters, -4.85, 0.08, 3.85, 1.25, 0.65, 313);
  ctx.root.add(planters);

  // Sculpted pastel wooden fence flanking the Bakery & Deli
  const fenceWoodMat = ctx.createCelMat({colorHex: 0xdba978, shadowTintHex: 0xb98758, flatness: 0.82, isOutdoor: true});
  for (const fxStart of [-7.8, 5.3]) {
    ctx.addBox(arch, 2.4, 0.08, 0.08, fenceWoodMat, fxStart + 1.2, 0.48, -3.6, P.inkWarm);
    ctx.addBox(arch, 2.4, 0.08, 0.08, fenceWoodMat, fxStart + 1.2, 0.96, -3.6, P.inkWarm);
    for (let i = 0; i < 8; i++) {
      ctx.addBox(arch, 0.24, 1.18, 0.06, fenceWoodMat, fxStart + i * 0.31 + 0.14, 0.64, -3.55, P.inkWarm);
    }
  }

  // ---- SCULPTED FAMILY CAR (parked along East curb, clearing Popo's center spawn) ----
  buildPastelFamilyCar(ctx, ctx.root, 3.75, 0.0, -0.35);

  // ---- SOUTH SIDEWALK: BUS STOP SHELTER, BENCH & STREETLAMPS (kept clear of center camera sightline) ----
  const busStop = new THREE.Group();
  busStop.name = 'city_bus_stop_zone';
  busStop.position.set(-3.15, 0.08, 4.15);
  const poleMat = ctx.createCelMat({colorHex: P.lampBronze, shadowTintHex: 0x5c4b3e, flatness: 0.78, isOutdoor: true});
  const canopyMat = ctx.createCelMat({colorHex: 0x8cc8dc, shadowTintHex: 0x6ca6bc, flatness: 0.8, isOutdoor: true});
  const benchWoodMat = ctx.createCelMat({colorHex: 0xe6b47a, shadowTintHex: 0xc28e58, flatness: 0.78, isOutdoor: true});

  // Shelter posts + slanted pastel roof + glass back panel
  ctx.addCyl(busStop, 0.05, 0.05, 2.25, 10, poleMat, -1.05, 1.12, 0.38, 0x4b3d32);
  ctx.addCyl(busStop, 0.05, 0.05, 2.25, 10, poleMat, 1.05, 1.12, 0.38, 0x4b3d32);
  const shelterRoof = ctx.addBox(busStop, 2.45, 0.12, 1.18, canopyMat, 0, 2.28, 0.06, 0x4d7788);
  shelterRoof.rotation.x = -0.14;
  ctx.addBox(busStop, 2.02, 1.55, 0.06, glassCoolMat, 0, 1.25, 0.38, 0x587c8c);

  // Cozy wooden waiting bench
  ctx.addSoftShadowDisc(busStop, 0, -0.05, 0.95, 0.35);
  ctx.addBox(busStop, 1.68, 0.08, 0.46, benchWoodMat, 0, 0.44, -0.04, P.inkWarm);
  ctx.addBox(busStop, 1.68, 0.36, 0.07, benchWoodMat, 0, 0.74, 0.18, P.inkWarm);
  for (const bx of [-0.68, 0.68]) {
    ctx.addBox(busStop, 0.08, 0.44, 0.42, poleMat, bx, 0.22, -0.04, 0x4b3d32);
  }
  // Bus stop lollipop sign
  ctx.addCyl(busStop, 0.04, 0.045, 2.45, 10, poleMat, 1.38, 1.22, -0.22, 0x4b3d32);
  const busSign = ctx.addCyl(busStop, 0.26, 0.26, 0.07, 18, canopyMat, 1.38, 2.38, -0.22, 0x4d7788);
  busSign.rotation.x = Math.PI / 2;
  ctx.root.add(busStop);

  // Vintage glowing streetlamps placed cleanly at outer corners (never obstructing front camera!)
  const lanternMat = ctx.createCelMat({
    colorHex: 0xfff5cb,
    shadowTintHex: 0xf4d68c,
    flatness: 0.94,
    emissiveBoost: 0.14,
    isOutdoor: true,
  });
  ctx.registerEmissiveLampMat(lanternMat, 0.12, 0.85);
  const lamps = new THREE.Group();
  lamps.name = 'city_street_lamps';
  for (const [lx, lz] of [
    [-5.15, -2.18],
    [5.15, -2.18],
    [-5.15, 2.85],
    [5.15, 2.85],
  ]) {
    ctx.addCyl(lamps, 0.12, 0.16, 0.35, 10, poleMat, lx, 0.25, lz, 0x4b3d32);
    ctx.addCyl(lamps, 0.045, 0.065, 2.8, 10, poleMat, lx, 1.72, lz, 0x4b3d32);
    ctx.addSphere(lamps, 0.2, lanternMat, lx, 3.22, lz, 0x8d6e46);
    ctx.addCyl(lamps, 0.04, 0.24, 0.14, 12, poleMat, lx, 3.44, lz, 0x4b3d32);
  }
  ctx.root.add(lamps);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. POS PEMADAM KEBAKARAN (`fire_station`) — WARM BRICK GARAGE & FIRE ENGINE
// ============================================================================

export const FULL3D_FIRE_STATION_25D_PALETTE = {
  upperWallCream: 0xfbf0d2,
  upperWallShadow: 0xecd9b2,
  brickTerracotta: 0xee926f,
  brickShadow: 0xd27252,
  mortarCream: 0xf7d6ba,
  concreteTan: 0xe7bf95,
  safetyYellow: 0xfde06a,
  woodSignTan: 0xe6b582,
  woodFrame: 0xc28050,
  helmetYellow: 0xfbe056,
  brassBell: 0xf0c45a,
  truckRed: 0xe85a4f,
  truckRedShadow: 0xc23e36,
  truckChrome: 0xdce6f0,
  hoseCream: 0xe8ce9e,
  trackSteel: 0x9aaec2,
  inkWarm: 0x8b5234,
} as const;

export function computeFull3DFireStationBounds(floorY: number): Full3DRoomBounds {
  const width = 10.8;
  const depth = 11.4;
  const height = 4.65;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 44,
    defaultRadius: 3.75,
    minDistance: 2.1,
    maxDistance: 4.1,
    targetY: floorY + 1.15,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DFireStationFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'brick_pillar_nw', minX: -5.35, maxX: -4.35, minZ: -5.65, maxZ: -4.75},
    {id: 'hose_bench_west', minX: -5.3, maxX: -4.25, minZ: -4.55, maxZ: -2.45},
    {id: 'gear_lockers_west_south', minX: -5.3, maxX: -4.35, minZ: 1.85, maxZ: 4.35},
    {id: 'fire_engine_south', minX: -2.05, maxX: 2.35, minZ: 3.95, maxZ: 5.55},
    {id: 'fire_pole_sw', minX: -3.95, maxX: -3.05, minZ: 3.95, maxZ: 4.95},
    {id: 'tool_workbench_se', minX: 3.25, maxX: 5.05, minZ: 4.15, maxZ: 5.45},
  ];
}

/** Sculpted multi-part yellow firefighter helmet with crown ridge, brim & clear visor shield. */
function buildFireHelmet(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  hasVisor: boolean,
): THREE.Group {
  const P = FULL3D_FIRE_STATION_25D_PALETTE;
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const helmetMat = ctx.createCelMat({colorHex: P.helmetYellow, shadowTintHex: 0xdfb438, flatness: 0.76});
  const shieldMat = ctx.createCelMat({colorHex: 0xf4f0e4, shadowTintHex: 0xd4ccbc, flatness: 0.84});
  const clipMat = ctx.createCelMat({colorHex: 0x6c7582, shadowTintHex: 0x4c5460, flatness: 0.78});
  const strapMat = ctx.createCelMat({colorHex: P.woodFrame, shadowTintHex: 0x9c6138, flatness: 0.78});

  // Wooden peg hook
  ctx.addCyl(g, 0.045, 0.045, 0.16, 10, strapMat, 0, 0.24, 0.04, P.inkWarm);
  // Dome shell (hanging outward facing +Z)
  ctx.addSphere(g, 0.22, helmetMat, 0, -0.02, 0.14, P.inkWarm, [0.95, 1.05, 0.72]);
  // Raised center comb crest
  ctx.addBox(g, 0.065, 0.34, 0.1, helmetMat, 0, 0.02, 0.24, P.inkWarm);
  // Wide protective rear brim
  const brim = ctx.addCyl(g, 0.26, 0.29, 0.05, 16, helmetMat, 0, -0.05, 0.06, P.inkWarm);
  brim.rotation.x = Math.PI / 2;
  if (hasVisor) {
    ctx.addBox(g, 0.32, 0.14, 0.06, shieldMat, 0, -0.19, 0.14, 0x8b7e68);
    ctx.addBox(g, 0.05, 0.07, 0.05, clipMat, -0.22, -0.12, 0.14, null);
    ctx.addBox(g, 0.05, 0.07, 0.05, clipMat, 0.22, -0.12, 0.14, null);
  }
  parent.add(g);
  return g;
}

/** Sculpted multi-part red storybook Fire Engine Truck (cab, windshield, siren, compartments, ladder, 4 wheels). */
function buildFireEngineTruck(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
): THREE.Group {
  const P = FULL3D_FIRE_STATION_25D_PALETTE;
  const truck = new THREE.Group();
  truck.name = 'fire_station_truck_3d';
  truck.position.set(x, y, z);

  const redMat = ctx.createCelMat({colorHex: P.truckRed, shadowTintHex: P.truckRedShadow, flatness: 0.74});
  const stripeMat = ctx.createCelMat({colorHex: 0xfef4d8, shadowTintHex: 0xe6d4ae, flatness: 0.86});
  const chromeMat = ctx.createCelMat({colorHex: P.truckChrome, shadowTintHex: 0xb4c6d8, flatness: 0.76});
  const glassMat = ctx.createCelMat({colorHex: 0xc2e6f7, shadowTintHex: 0x90c4e2, flatness: 0.86});
  const tireMat = ctx.createCelMat({colorHex: 0x4e5662, shadowTintHex: 0x383e48, flatness: 0.8});
  const ladderMat = ctx.createCelMat({colorHex: 0xf0cf8a, shadowTintHex: 0xcfa45e, flatness: 0.78});
  const sirenMat = ctx.createCelMat({
    colorHex: 0x76ccff,
    shadowTintHex: 0x4ca4e6,
    flatness: 0.9,
    emissiveBoost: 0.25,
  });
  ctx.registerEmissiveLampMat(sirenMat, 0.2, 0.85);
  const headlightMat = ctx.createCelMat({
    colorHex: 0xfff3b8,
    shadowTintHex: 0xf0cf72,
    flatness: 0.92,
    emissiveBoost: 0.16,
  });
  ctx.registerEmissiveLampMat(headlightMat, 0.12, 0.75);

  ctx.addSoftShadowDisc(truck, 0, 0, 2.25, 0.95);

  // Main rear body + cab (facing +X toward open garage bay!)
  ctx.addBox(truck, 2.55, 1.18, 1.48, redMat, -0.58, 0.96, 0, 0x843028);
  ctx.addBox(truck, 1.24, 1.32, 1.44, redMat, 1.26, 1.03, 0, 0x843028);
  // Crisp white safety stripe along truck body
  ctx.addBox(truck, 3.84, 0.16, 1.52, stripeMat, 0.04, 0.82, 0, 0x843028);
  // Chrome bumpers & roll-up equipment compartment doors
  ctx.addBox(truck, 0.18, 0.2, 1.56, chromeMat, 1.94, 0.46, 0, 0x627386);
  ctx.addBox(truck, 0.16, 0.2, 1.56, chromeMat, -1.92, 0.46, 0, 0x627386);
  for (const cx of [-1.25, -0.25]) {
    ctx.addBox(truck, 0.78, 0.68, 1.54, chromeMat, cx, 0.98, 0, 0x627386);
  }
  // Cab windshield & side windows
  ctx.addBox(truck, 0.06, 0.56, 1.22, glassMat, 1.88, 1.28, 0, 0x527690);
  ctx.addBox(truck, 0.78, 0.52, 1.48, glassMat, 1.28, 1.28, 0, 0x527690);
  // Front radiator grille + headlights
  ctx.addBox(truck, 0.06, 0.34, 0.68, chromeMat, 1.89, 0.68, 0, 0x627386);
  for (const hz of [-0.52, 0.52]) {
    const hl = ctx.addCyl(truck, 0.11, 0.11, 0.08, 12, headlightMat, 1.9, 0.68, hz, 0x843028);
    hl.rotation.z = Math.PI / 2;
  }
  // Roof lightbar & blue-amber beacon domes
  ctx.addBox(truck, 0.26, 0.1, 0.92, chromeMat, 1.32, 1.74, 0, 0x627386);
  ctx.addSphere(truck, 0.14, sirenMat, 1.32, 1.84, -0.32, 0x3b6e98);
  ctx.addSphere(truck, 0.14, redMat, 1.32, 1.84, 0.32, 0x843028);

  // Wooden extension ladder mounted on roof rack
  for (const lz of [-0.22, 0.22]) {
    ctx.addBox(truck, 2.65, 0.09, 0.07, ladderMat, -0.45, 1.74, lz, P.inkWarm);
  }
  for (let r = -1.6; r <= 0.7; r += 0.32) {
    ctx.addBox(truck, 0.06, 0.06, 0.44, ladderMat, r, 1.74, 0, P.inkWarm);
  }

  // 4 chunky cartoon wheels with chrome rims
  for (const wx of [-1.15, 1.18]) {
    for (const wz of [-0.74, 0.74]) {
      const wheel = ctx.addCyl(truck, 0.36, 0.36, 0.2, 16, tireMat, wx, 0.36, wz, 0x2e343e);
      wheel.rotation.x = Math.PI / 2;
      const rim = ctx.addCyl(truck, 0.19, 0.19, 0.22, 12, chromeMat, wx, 0.36, wz, 0x627386);
      rim.rotation.x = Math.PI / 2;
    }
  }

  parent.add(truck);
  return truck;
}

export function buildFull3DFireStation(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DFireStationBounds(floorY);
  const {width: W, depth: D, height: H, halfW, halfD} = bounds;
  const P = FULL3D_FIRE_STATION_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_fire_station', floorY, [-2.5, 4.8, -3.4, 2.8], [0, H - 0.65, 0]);

  ctx.buildSkyAndBackyard({
    seed: 6202,
    fenceNorthZ: -9.8,
    fenceWestX: -9.6,
    treePositions: [
      {x: 8.4, z: -3.2, scale: 1.25},
      {x: 8.8, z: 2.8, scale: 1.2},
      {x: -8.6, z: -2.4, scale: 1.15},
      {x: 2.6, z: -8.4, scale: 1.2},
      {x: -2.8, z: -8.6, scale: 1.15},
    ],
  });

  // Neighborhood pastel cottage visible outside the huge East garage bay & West doorway!
  const exteriorHouse = new THREE.Group();
  exteriorHouse.name = 'fire_station_exterior_houses';
  const houseCream = ctx.createCelMat({colorHex: 0xfbe6bc, shadowTintHex: 0xe2c796, flatness: 0.84, isOutdoor: true});
  const roofSalmon = ctx.createCelMat({colorHex: 0xec9784, shadowTintHex: 0xc97566, flatness: 0.82, isOutdoor: true});
  const roofBlue = ctx.createCelMat({colorHex: 0x9abbe0, shadowTintHex: 0x789cc4, flatness: 0.82, isOutdoor: true});
  ctx.addBox(exteriorHouse, 3.2, 2.4, 2.8, houseCream, 10.6, 1.2, -1.2, P.inkWarm);
  const eRoof = ctx.addCyl(exteriorHouse, 0.08, 2.55, 1.45, 4, roofSalmon, 10.6, 3.12, -1.2, P.inkWarm);
  eRoof.rotation.y = Math.PI / 4;
  ctx.addBox(exteriorHouse, 2.6, 2.1, 2.4, houseCream, -10.2, 1.05, 0.4, P.inkWarm);
  const wRoof = ctx.addCyl(exteriorHouse, 0.08, 2.15, 1.25, 4, roofBlue, -10.2, 2.72, 0.4, 0x5c7a98);
  wRoof.rotation.y = Math.PI / 4;
  ctx.root.add(exteriorHouse);

  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  const wallMat = ctx.createCelMat({
    colorHex: P.upperWallCream,
    shadowTintHex: P.upperWallShadow,
    flatness: 0.84,
    sunPool: true,
    sunDir: [0.65, 0.7, 0.12],
  });
  const brickTex = ctx.trackTex(
    createWarmBrickTexture(maxAnisotropy, {
      mortarHex: '#f8dcc0',
      brickHexes: ['#ef9472', '#e98866', '#f29e7d', '#e47f5e'],
      seed: 2401,
      repeatX: 3.4,
      repeatY: 1.0,
    }),
  );
  const brickMat = ctx.createCelMat({colorHex: 0xffffff, map: brickTex, shadowTintHex: P.brickShadow, flatness: 0.8});
  const brickPillarTex = ctx.trackTex(
    createWarmBrickTexture(maxAnisotropy, {
      mortarHex: '#f8dcc0',
      brickHexes: ['#ef9472', '#e98866', '#f29e7d'],
      seed: 2402,
      repeatX: 0.6,
      repeatY: 3.2,
    }),
  );
  const brickPillarMat = ctx.createCelMat({colorHex: 0xffffff, map: brickPillarTex, shadowTintHex: P.brickShadow, flatness: 0.8});
  const woodTrimMat = ctx.createCelMat({colorHex: P.woodFrame, shadowTintHex: 0x9a6038, flatness: 0.78});
  const ceilingMat = ctx.createCelMat({colorHex: 0xf2dbb6, shadowTintHex: 0xdcc098, flatness: 0.86});

  // ---- CONCRETE GARAGE FLOOR + YELLOW SAFETY LINE ----
  const floorTex = ctx.trackTex(createGarageConcreteTexture(maxAnisotropy));
  const floorMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: floorTex,
    shadowTintHex: 0xc99c72,
    flatness: 0.84,
    sunPool: true,
    sunDir: [0.65, 0.7, 0.12],
  });
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'concrete_garage_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  const safetyStripe = new THREE.Group();
  safetyStripe.name = 'fire_safety_stripe_mat';
  safetyStripe.position.set(0, 0.025, 1.42);
  const yellowStripeMat = ctx.createCelMat({colorHex: P.safetyYellow, shadowTintHex: 0xe2bc46, flatness: 0.9});
  ctx.addBox(safetyStripe, W - 0.18, 0.014, 0.24, yellowStripeMat, 0, 0, 0, P.inkWarm);
  ctx.root.add(safetyStripe);

  // Ceiling
  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  const wainscotH = 1.05;

  // ---- NORTH WALL (with cutout for the arched sunburst window on North-Right!) ----
  const winCenterX = 2.45;
  const winW = 1.9;
  const winBotY = 1.02;
  const winTopY = 3.55;
  // Brick wainscoting across North wall
  ctx.addBox(arch, W, wainscotH, 0.2, brickMat, 0, wainscotH / 2, -halfD, P.inkWarm);
  // Upper wall left of window
  const leftSecW = winCenterX - winW / 2 - -halfW;
  ctx.addBox(arch, leftSecW, H - wainscotH, 0.18, wallMat, -halfW + leftSecW / 2, wainscotH + (H - wainscotH) / 2, -halfD, P.inkWarm);
  // Upper wall right of window
  const rightSecW = halfW - (winCenterX + winW / 2);
  ctx.addBox(arch, rightSecW, H - wainscotH, 0.18, wallMat, halfW - rightSecW / 2, wainscotH + (H - wainscotH) / 2, -halfD, P.inkWarm);
  // Header above window
  ctx.addBox(arch, winW, H - winTopY, 0.18, wallMat, winCenterX, winTopY + (H - winTopY) / 2, -halfD, P.inkWarm);

  // Iconic brick corner pillar on North-West matching 2.5D plate!
  ctx.addBox(arch, 0.92, H, 0.72, brickPillarMat, -halfW + 0.46, H / 2, -halfD + 0.36, P.inkWarm);

  // ---- ARCHED SUNBURST GARAGE WINDOW (NORTH-RIGHT) ----
  const archedWin = new THREE.Group();
  archedWin.name = 'fire_station_arched_window';
  archedWin.position.set(winCenterX, winBotY, -halfD + 0.04);
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(218, 244, 255, 0.24)'));
  const glassPaneMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({map: glassTex, transparent: true, opacity: 0.78, depthWrite: false, toneMapped: false}),
  );
  // Window sill + side jambs + rectangular lower frame
  ctx.addBox(archedWin, winW + 0.34, 0.14, 0.34, woodTrimMat, 0, 0.05, 0.08, P.inkWarm);
  ctx.addBox(archedWin, 0.14, 1.68, 0.24, woodTrimMat, -winW / 2 + 0.07, 0.92, 0.04, P.inkWarm);
  ctx.addBox(archedWin, 0.14, 1.68, 0.24, woodTrimMat, winW / 2 - 0.07, 0.92, 0.04, P.inkWarm);
  ctx.addBox(archedWin, winW, 0.14, 0.24, woodTrimMat, 0, 1.72, 0.04, P.inkWarm);
  // Center vertical sash & horizontal muntins (2x3 panes on each side)
  ctx.addBox(archedWin, 0.12, 1.62, 0.18, woodTrimMat, 0, 0.92, 0.06, P.inkWarm);
  ctx.addBox(archedWin, 0.06, 1.56, 0.12, woodTrimMat, -0.45, 0.92, 0.05, P.inkWarm);
  ctx.addBox(archedWin, 0.06, 1.56, 0.12, woodTrimMat, 0.45, 0.92, 0.05, P.inkWarm);
  ctx.addBox(archedWin, winW - 0.2, 0.06, 0.12, woodTrimMat, 0, 0.64, 0.05, P.inkWarm);
  ctx.addBox(archedWin, winW - 0.2, 0.06, 0.12, woodTrimMat, 0, 1.18, 0.05, P.inkWarm);
  // Brass casement handles
  ctx.addBox(archedWin, 0.03, 0.14, 0.06, ctx.createCelMat({colorHex: P.brassBell, flatness: 0.8}), -0.09, 0.92, 0.16, P.inkWarm);
  ctx.addBox(archedWin, 0.03, 0.14, 0.06, ctx.createCelMat({colorHex: P.brassBell, flatness: 0.8}), 0.09, 0.92, 0.16, P.inkWarm);
  // Arched sunburst transom ring + radial spokes
  const archRingGeo = ctx.trackGeo(new THREE.TorusGeometry(winW / 2 - 0.05, 0.08, 10, 24, Math.PI));
  const archRing = new THREE.Mesh(archRingGeo, woodTrimMat);
  archRing.position.set(0, 1.72, 0.05);
  ctx.addInkEdges(archRing, P.inkWarm, 34, 0.65);
  archedWin.add(archRing);
  const innerHub = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.28, 0.05, 8, 16, Math.PI)), woodTrimMat);
  innerHub.position.set(0, 1.72, 0.05);
  archedWin.add(innerHub);
  for (const ang of [Math.PI * 0.22, Math.PI * 0.4, Math.PI * 0.6, Math.PI * 0.78]) {
    const spoke = ctx.addBox(archedWin, 0.055, 0.66, 0.1, woodTrimMat, Math.cos(ang) * 0.56, 1.72 + Math.sin(ang) * 0.56, 0.05, P.inkWarm);
    spoke.rotation.z = ang - Math.PI / 2;
  }
  // Glass sheen panes
  const lowerGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(winW - 0.2, 1.62)), glassPaneMat);
  lowerGlass.position.set(0, 0.92, 0.02);
  archedWin.add(lowerGlass);
  const archGlass = new THREE.Mesh(ctx.trackGeo(new THREE.CircleGeometry(winW / 2 - 0.08, 22, 0, Math.PI)), glassPaneMat);
  archGlass.position.set(0, 1.72, 0.02);
  archedWin.add(archGlass);
  ctx.root.add(archedWin);

  // ---- "FIRE STATION 1" SIGN + 5 YELLOW HELMETS RACK (NORTH-CENTER) ----
  const signGroup = new THREE.Group();
  signGroup.name = 'fire_station_sign_and_helmets';
  const signTex = ctx.trackTex(
    createSignboardTexture(maxAnisotropy, {
      width: 640,
      height: 144,
      bgHex: '#e7b987',
      borderHex: '#a3653c',
      textHex: '#6c3b20',
      text: 'FIRE STATION 1',
      fontSize: 64,
      woodGrain: true,
    }),
  );
  ctx.addBox(signGroup, 2.95, 0.62, 0.12, ctx.createCelMat({colorHex: 0xffffff, map: signTex, flatness: 0.88}), -1.25, 3.05, -halfD + 0.14, P.inkWarm);

  // Peg rack rail + 5 yellow fire helmets matching the 2.5D plate
  ctx.addBox(signGroup, 3.25, 0.24, 0.12, woodTrimMat, -1.25, 2.26, -halfD + 0.14, P.inkWarm);
  for (let i = 0; i < 5; i++) {
    const hx = -2.55 + i * 0.65;
    buildFireHelmet(ctx, signGroup, hx, 2.04, -halfD + 0.16, i === 1 || i === 3 || i === 4);
  }
  ctx.root.add(signGroup);

  // ---- WEST WALL: OPEN SIDE DOORWAY, CORK SAFETY BOARD, BRASS BELL & HOSE BENCH ----
  const westDoorZ = -0.35;
  const westDoorW = 1.65;
  // North half of West wall (between NW corner & doorway)
  const wNorthLen = westDoorZ - westDoorW / 2 - -halfD;
  ctx.addBox(arch, 0.2, wainscotH, wNorthLen, brickMat, -halfW, wainscotH / 2, -halfD + wNorthLen / 2, P.inkWarm);
  ctx.addBox(arch, 0.18, H - wainscotH, wNorthLen, wallMat, -halfW, wainscotH + (H - wainscotH) / 2, -halfD + wNorthLen / 2, P.inkWarm);
  // South half of West wall
  const wSouthLen = halfD - (westDoorZ + westDoorW / 2);
  ctx.addBox(arch, 0.2, wainscotH, wSouthLen, brickMat, -halfW, wainscotH / 2, halfD - wSouthLen / 2, P.inkWarm);
  ctx.addBox(arch, 0.18, H - wainscotH, wSouthLen, wallMat, -halfW, wainscotH + (H - wainscotH) / 2, halfD - wSouthLen / 2, P.inkWarm);
  // Doorway header & timber frame
  ctx.addBox(arch, 0.22, H - 3.35, westDoorW + 0.2, wallMat, -halfW, 3.35 + (H - 3.35) / 2, westDoorZ, P.inkWarm);
  ctx.addBox(arch, 0.28, 3.4, 0.18, woodTrimMat, -halfW + 0.04, 1.7, westDoorZ - westDoorW / 2, P.inkWarm);
  ctx.addBox(arch, 0.28, 3.4, 0.18, woodTrimMat, -halfW + 0.04, 1.7, westDoorZ + westDoorW / 2, P.inkWarm);
  ctx.addBox(arch, 0.28, 0.18, westDoorW + 0.28, woodTrimMat, -halfW + 0.04, 3.38, westDoorZ, P.inkWarm);

  // Cork "Safety" bulletin board + brass fire bell + wooden hose & extinguisher bench
  const westGear = new THREE.Group();
  westGear.name = 'fire_station_west_gear';
  const boardTex = ctx.trackTex(
    createPaintedArtworkTexture(maxAnisotropy, (c, w, h) => {
      c.fillStyle = '#d9a473';
      c.fillRect(0, 0, w, h);
      // Safety sheet
      c.fillStyle = '#fffdf5';
      c.fillRect(28, 28, 130, 110);
      c.strokeStyle = '#9c6036';
      c.lineWidth = 4;
      c.strokeRect(28, 28, 130, 110);
      c.fillStyle = '#d95348';
      c.font = 'bold 34px "Nunito", sans-serif';
      c.fillText('Safety', 42, 68);
      c.fillStyle = '#4f7a68';
      c.fillRect(44, 84, 92, 6);
      c.fillRect(44, 102, 74, 6);
      // Blue & green memos
      c.fillStyle = '#bde0f5';
      c.fillRect(194, 36, 128, 92);
      c.strokeRect(194, 36, 128, 92);
      c.fillStyle = '#f8e6a2';
      c.fillRect(126, 114, 72, 62);
      c.strokeRect(126, 114, 72, 62);
      c.fillStyle = '#f9d8e2';
      c.fillRect(36, 152, 92, 82);
      c.strokeRect(36, 152, 92, 82);
      c.fillStyle = '#c4e6b4';
      c.fillRect(204, 146, 116, 86);
      c.strokeRect(204, 146, 116, 86);
    }),
  );
  ctx.addBox(westGear, 0.12, 1.38, 1.18, woodTrimMat, -halfW + 0.14, 2.38, -2.98, P.inkWarm);
  ctx.addBox(westGear, 0.14, 1.18, 0.98, ctx.createCelMat({colorHex: 0xffffff, map: boardTex, flatness: 0.9}), -halfW + 0.16, 2.38, -2.98, P.inkWarm);

  // Brass wall fire bell + pull rope
  const brassMat = ctx.createCelMat({colorHex: P.brassBell, shadowTintHex: 0xc99636, flatness: 0.76});
  ctx.addBox(westGear, 0.34, 0.08, 0.08, brassMat, -halfW + 0.28, 2.86, -4.08, P.inkWarm);
  ctx.addCyl(westGear, 0.09, 0.24, 0.36, 14, brassMat, -halfW + 0.42, 2.6, -4.08, P.inkWarm);
  ctx.addCyl(westGear, 0.025, 0.03, 0.42, 8, ctx.createCelMat({colorHex: P.hoseCream, flatness: 0.84}), -halfW + 0.42, 2.22, -4.08, P.inkWarm);

  // Low wooden bench with coiled canvas fire hose + sculpted red extinguisher
  ctx.addSoftShadowDisc(westGear, -halfW + 0.56, -3.45, 0.45, 0.98);
  ctx.addBox(westGear, 0.62, 0.1, 1.72, woodTrimMat, -halfW + 0.54, 0.38, -3.45, P.inkWarm);
  for (const lz of [-4.14, -2.76]) {
    ctx.addBox(westGear, 0.52, 0.36, 0.1, woodTrimMat, -halfW + 0.54, 0.18, lz, P.inkWarm);
  }
  const hoseMat = ctx.createCelMat({colorHex: P.hoseCream, shadowTintHex: 0xc4a472, flatness: 0.8});
  const nozzleMat = ctx.createCelMat({colorHex: P.trackSteel, shadowTintHex: 0x708498, flatness: 0.76});
  const hoseCoil = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.32, 0.11, 12, 22)), hoseMat);
  hoseCoil.rotation.y = Math.PI / 2;
  hoseCoil.position.set(-halfW + 0.52, 0.82, -3.22);
  ctx.addInkEdges(hoseCoil, P.inkWarm, 36, 0.65);
  westGear.add(hoseCoil);
  const nozzle = ctx.addCyl(westGear, 0.055, 0.08, 0.26, 10, nozzleMat, -halfW + 0.56, 0.58, -2.78, 0x566878);
  nozzle.rotation.x = 0.45;
  buildFireExtinguisher(ctx, westGear, -halfW + 0.52, 0.43, -3.95, 1.15);
  ctx.root.add(westGear);

  // ---- EAST WALL: HUGE OPEN GARAGE BAY DOOR + OVERHEAD TRACKS ----
  const bayGroup = new THREE.Group();
  bayGroup.name = 'fire_station_garage_bay';
  const bayW = 5.6;
  const bayTopY = 3.55;
  // Flanking piers + top lintel on East wall
  const eSideLen = (D - bayW) / 2;
  ctx.addBox(arch, 0.24, H, eSideLen, wallMat, halfW, H / 2, -halfD + eSideLen / 2, P.inkWarm);
  ctx.addBox(arch, 0.24, H, eSideLen, wallMat, halfW, H / 2, halfD - eSideLen / 2, P.inkWarm);
  ctx.addBox(arch, 0.24, H - bayTopY, bayW + 0.2, wallMat, halfW, bayTopY + (H - bayTopY) / 2, 0, P.inkWarm);
  // Curved overhead steel tracks & raised sectional wooden garage door panels
  const trackMat = ctx.createCelMat({colorHex: P.trackSteel, shadowTintHex: 0x74889c, flatness: 0.78});
  const garageDoorMat = ctx.createCelMat({colorHex: 0xe6c8a0, shadowTintHex: 0xc8a47c, flatness: 0.84});
  for (const tz of [-bayW / 2 + 0.14, bayW / 2 - 0.14]) {
    ctx.addBox(bayGroup, 0.09, bayTopY, 0.1, trackMat, halfW - 0.24, bayTopY / 2, tz, 0x526476);
    ctx.addBox(bayGroup, 4.2, 0.09, 0.1, trackMat, halfW - 2.45, bayTopY + 0.36, tz, 0x526476);
    const curveTrack = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.36, 0.045, 8, 12, Math.PI / 2)), trackMat);
    curveTrack.position.set(halfW - 0.6, bayTopY, tz);
    bayGroup.add(curveTrack);
  }
  // Raised overhead sectional door slats
  for (let s = 0; s < 4; s++) {
    ctx.addBox(bayGroup, 0.92, 0.08, bayW - 0.32, garageDoorMat, halfW - 0.85 - s * 0.96, bayTopY + 0.42, 0, P.inkWarm);
  }
  ctx.root.add(bayGroup);

  // ---- SOUTH WALL + SCULPTED RED FIRE ENGINE + BRASS FIRE POLE + GEAR LOCKERS ----
  // Placed along South bay (z = 4.75) behind the Front camera (z = 3.75) so Depan has 0 occlusion
  // and Balik/Orbit reveals the full sculpted Fire Engine Truck!
  ctx.addBox(arch, W, wainscotH, 0.2, brickMat, 0, wainscotH / 2, halfD, P.inkWarm);
  ctx.addBox(arch, W, H - wainscotH, 0.18, wallMat, 0, wainscotH + (H - wainscotH) / 2, halfD, P.inkWarm);

  buildFireEngineTruck(ctx, ctx.root, 0.15, 0, 4.72);

  // Brass Fireman's Pole + safety floor ring (South-West)
  const poleZone = new THREE.Group();
  poleZone.name = 'fire_station_south_zone';
  ctx.addCyl(poleZone, 0.42, 0.44, 0.06, 18, yellowStripeMat, -3.5, 0.03, 4.45, P.inkWarm);
  ctx.addCyl(poleZone, 0.075, 0.075, H, 14, brassMat, -3.5, H / 2, 4.45, P.inkWarm);

  // Red turnout-gear cubbies on West-South wall
  const lockerRedMat = ctx.createCelMat({colorHex: P.truckRed, shadowTintHex: P.truckRedShadow, flatness: 0.78});
  ctx.addSoftShadowDisc(poleZone, -halfW + 0.5, 3.1, 0.42, 1.15);
  ctx.addBox(poleZone, 0.65, 2.05, 2.1, lockerRedMat, -halfW + 0.44, 1.03, 3.1, 0x843028);
  for (let i = 0; i < 3; i++) {
    ctx.addBox(poleZone, 0.08, 1.82, 0.56, woodTrimMat, -halfW + 0.76, 1.03, 2.43 + i * 0.67, P.inkWarm);
  }

  // Tool workbench on South-East
  ctx.addSoftShadowDisc(poleZone, 4.15, 4.82, 0.85, 0.48);
  ctx.addBox(poleZone, 1.55, 0.92, 0.72, woodTrimMat, 4.15, 0.46, 4.85, P.inkWarm);
  ctx.addBox(poleZone, 0.52, 0.28, 0.32, lockerRedMat, 3.88, 1.06, 4.85, 0x843028);
  ctx.root.add(poleZone);

  // Overhead warm industrial garage ceiling lamps
  const lampGroup = new THREE.Group();
  lampGroup.name = 'fire_station_ceiling_lamps';
  const bulbMat = ctx.createCelMat({colorHex: 0xfff6cf, shadowTintHex: 0xf4dc96, flatness: 0.94, emissiveBoost: 0.16});
  ctx.registerEmissiveLampMat(bulbMat, 0.14, 0.82);
  for (const lx of [-2.2, 1.4]) {
    ctx.addCyl(lampGroup, 0.03, 0.03, 0.55, 8, trackMat, lx, H - 0.28, -0.55, 0x526476);
    ctx.addCyl(lampGroup, 0.14, 0.46, 0.24, 16, lockerRedMat, lx, H - 0.62, -0.55, 0x843028);
    ctx.addSphere(lampGroup, 0.14, bulbMat, lx, H - 0.74, -0.55, null);
  }
  ctx.root.add(lampGroup);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 3. KANTOR POLISI RAMAH (`police_station`) — SKY BLUE & HONEY OAK STATION
// ============================================================================

export const FULL3D_POLICE_STATION_25D_PALETTE = {
  wallSkyBlue: 0xb7dff0,
  wallSkyShadow: 0x94c4db,
  eastWallCream: 0xfbf0d4,
  eastWallShadow: 0xead8b0,
  wainscotOak: 0xe3b176,
  wainscotShadow: 0xc28d54,
  trimOak: 0xc98b54,
  floorHoney: 0xedb874,
  corkTan: 0xdfb282,
  badgeGold: 0xf9d35c,
  badgeGoldShadow: 0xdca532,
  welcomeMatSlate: 0x738496,
  deskOak: 0xdca064,
  cushionBlue: 0x7eb4dc,
  lockerBlue: 0x9ccce8,
  terracottaPot: 0xe29776,
  plantSage: 0x95cfa0,
  inkWarm: 0x8c5936,
} as const;

export function computeFull3DPoliceStationBounds(floorY: number): Full3DRoomBounds {
  const width = 10.6;
  const depth = 10.8;
  const height = 4.35;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 44,
    defaultRadius: 3.65,
    minDistance: 2.1,
    maxDistance: 4.05,
    targetY: floorY + 1.12,
    cameraY: floorY + 1.46,
  };
}

export function getFull3DPoliceStationFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'north_corner_plant', minX: 2.75, maxX: 3.65, minZ: -5.35, maxZ: -4.45},
    {id: 'nw_files_and_cooler', minX: -5.15, maxX: -3.55, minZ: -5.25, maxZ: -3.55},
    {id: 'officer_desk_west_1', minX: -4.45, maxX: -2.25, minZ: -1.15, maxZ: 0.65},
    {id: 'officer_desk_west_2', minX: -4.45, maxX: -2.25, minZ: 1.05, maxZ: 2.85},
    {id: 'safety_gear_east', minX: 3.25, maxX: 4.95, minZ: 1.75, maxZ: 3.15},
    {id: 'reception_desk_south', minX: -1.45, maxX: 1.55, minZ: 4.05, maxZ: 5.25},
    {id: 'waiting_bench_sw', minX: -4.75, maxX: -2.25, minZ: 3.85, maxZ: 5.15},
    {id: 'police_lockers_se', minX: 2.35, maxX: 4.55, minZ: 4.15, maxZ: 5.25},
  ];
}

/** Sculpted 3D 5-point sheriff star emblem for the Community Police bulletin board. */
function createStarEmblemGeometry(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
}

export function buildFull3DPoliceStation(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DPoliceStationBounds(floorY);
  const {width: W, depth: D, height: H, halfW, halfD} = bounds;
  const P = FULL3D_POLICE_STATION_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_police_station', floorY, [-1.5, 4.5, -3.2, 2.8], [0, H - 0.55, 0]);

  ctx.buildSkyAndBackyard({
    seed: 6303,
    fenceNorthZ: -9.8,
    fenceWestX: -9.8,
    treePositions: [
      {x: 8.2, z: -2.2, scale: 1.28},
      {x: 8.6, z: 2.4, scale: 1.18},
      {x: -8.6, z: -2.8, scale: 1.15},
      {x: 1.8, z: -8.6, scale: 1.2},
    ],
  });

  // Neighborhood house + sidewalk outside East arched entrance
  const exterior = new THREE.Group();
  exterior.name = 'police_exterior_street';
  const roadMat = ctx.createCelMat({colorHex: 0xa4b8cc, shadowTintHex: 0x889eb4, flatness: 0.86, isOutdoor: true});
  const walkMat = ctx.createCelMat({colorHex: 0xf5e8c8, shadowTintHex: 0xddcaa4, flatness: 0.86, isOutdoor: true});
  ctx.addBox(exterior, 2.4, 0.04, 14, walkMat, halfW + 1.3, 0.0, 0, P.inkWarm);
  ctx.addBox(exterior, 3.8, 0.02, 16, roadMat, halfW + 4.3, -0.02, 0, null);
  ctx.addBox(exterior, 3.2, 2.2, 2.8, ctx.createCelMat({colorHex: 0xfbe8c2, flatness: 0.84, isOutdoor: true}), halfW + 8.5, 1.1, 1.6, P.inkWarm);
  const extRoof = ctx.addCyl(exterior, 0.08, 2.5, 1.35, 4, ctx.createCelMat({colorHex: 0xc2a8d8, flatness: 0.82, isOutdoor: true}), halfW + 8.5, 2.85, 1.6, 0x6c5c84);
  extRoof.rotation.y = Math.PI / 4;
  ctx.root.add(exterior);

  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  const blueWallMat = ctx.createCelMat({
    colorHex: P.wallSkyBlue,
    shadowTintHex: P.wallSkyShadow,
    flatness: 0.84,
    sunPool: true,
    sunDir: [0.64, 0.72, 0.14],
  });
  const eastCreamMat = ctx.createCelMat({
    colorHex: P.eastWallCream,
    shadowTintHex: P.eastWallShadow,
    flatness: 0.84,
  });
  const beadTex = ctx.trackTex(
    createBeadboardTexture(maxAnisotropy, {
      baseHex: '#e3b278',
      grooveHex: 'rgba(156, 98, 54, 0.42)',
      highlightHex: 'rgba(255, 238, 206, 0.35)',
    }),
  );
  const wainscotMat = ctx.createCelMat({colorHex: 0xffffff, map: beadTex, shadowTintHex: P.wainscotShadow, flatness: 0.8});
  const oakTrimMat = ctx.createCelMat({colorHex: P.trimOak, shadowTintHex: 0xa46c3c, flatness: 0.78});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfbf0d4, shadowTintHex: 0xe6d4ae, flatness: 0.88});

  // ---- HONEY-OAK PLANK FLOOR + WELCOME RUG ----
  const floorTex = ctx.trackTex(
    createHoneyPlankFloorTexture(maxAnisotropy, {
      baseHex: '#eeb874',
      plankHexes: ['#f0bd7a', '#e9b06b', '#f3c382', '#e5a964'],
      seamHex: 'rgba(154, 96, 52, 0.44)',
      grainHex: 'rgba(176, 114, 62, 0.18)',
      seed: 6308,
    }),
  );
  const floorMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: floorTex,
    shadowTintHex: 0xd09658,
    flatness: 0.84,
    sunPool: true,
    sunDir: [0.64, 0.72, 0.14],
  });
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'hardwood_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  // Welcome mat at East arched entrance (y >= 0.024)
  const welcomeMat = new THREE.Group();
  welcomeMat.name = 'police_welcome_rug';
  welcomeMat.position.set(halfW - 0.78, 0.026, -0.35);
  const slateMat = ctx.createCelMat({colorHex: P.welcomeMatSlate, shadowTintHex: 0x566676, flatness: 0.86});
  ctx.addBox(welcomeMat, 1.05, 0.024, 1.75, slateMat, 0, 0, 0, 0x455260);
  ctx.root.add(welcomeMat);

  // Ceiling
  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  const wainscotH = 1.24;

  // ---- NORTH WALL (Sky Blue + Honey Beadboard Wainscoting) ----
  ctx.addBox(arch, W, wainscotH, 0.2, wainscotMat, 0, wainscotH / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, W, 0.1, 0.26, oakTrimMat, 0, wainscotH + 0.04, -halfD + 0.03, P.inkWarm);
  ctx.addBox(arch, W, H - wainscotH, 0.18, blueWallMat, 0, wainscotH + (H - wainscotH) / 2, -halfD, 0x7aa5bc);

  // ---- COMMUNITY POLICE BULLETIN BOARD, 3D GOLDEN STAR, CLOCK, ART & EXTINGUISHER ----
  const northDisplay = new THREE.Group();
  northDisplay.name = 'police_community_board';

  // Bulletin board textured with pinned safety notices & kids drawings
  const corkTex = ctx.trackTex(
    createPaintedArtworkTexture(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#dfb182';
        c.fillRect(0, 0, w, h);
        const drawNote = (x: number, y: number, nw: number, nh: number, bg: string, header?: string) => {
          c.fillStyle = bg;
          c.fillRect(x, y, nw, nh);
          c.strokeStyle = '#8b5936';
          c.lineWidth = 3;
          c.strokeRect(x, y, nw, nh);
          if (header) {
            c.fillStyle = '#4c7399';
            c.font = 'bold 24px "Nunito", sans-serif';
            c.fillText(header, x + 10, y + 30);
          }
          c.fillStyle = '#7b8c9c';
          c.fillRect(x + 12, y + 44, nw - 24, 5);
          c.fillRect(x + 12, y + 58, nw - 32, 5);
        };
        drawNote(24, 24, 96, 108, '#ffffff', 'SAFETY');
        drawNote(134, 28, 72, 84, '#d9f2b8');
        drawNote(28, 146, 78, 92, '#fff5e2');
        drawNote(118, 138, 86, 102, '#e2e6ff');
        drawNote(404, 24, 82, 92, '#e8f5ff');
        drawNote(442, 118, 66, 72, '#f5d4f7');
        drawNote(362, 152, 74, 88, '#fffdf0');
        drawNote(444, 198, 78, 48, '#d8f4d4');
      },
      540,
      268,
    ),
  );
  // Cork board frame & backing
  ctx.addBox(northDisplay, 3.66, 1.84, 0.14, oakTrimMat, -1.05, 2.38, -halfD + 0.13, P.inkWarm);
  ctx.addBox(northDisplay, 3.4, 1.6, 0.16, ctx.createCelMat({colorHex: 0xffffff, map: corkTex, flatness: 0.9}), -1.05, 2.38, -halfD + 0.14, P.inkWarm);

  // 3D Sculpted Golden 5-Point Sheriff Star + "COMMUNITY POLICE" brass plaque!
  const goldMat = ctx.createCelMat({colorHex: P.badgeGold, shadowTintHex: P.badgeGoldShadow, flatness: 0.74});
  const starGeo = ctx.trackGeo(createStarEmblemGeometry(0.42, 0.19, 0.08));
  const starMesh = new THREE.Mesh(starGeo, goldMat);
  starMesh.name = 'police_golden_star_emblem';
  starMesh.position.set(-1.05, 2.6, -halfD + 0.24);
  ctx.addInkEdges(starMesh, P.inkWarm, 30, 0.7);
  northDisplay.add(starMesh);
  // Ring halo behind star
  const starRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.32, 0.045, 10, 24)), goldMat);
  starRing.position.set(-1.05, 2.6, -halfD + 0.25);
  ctx.addInkEdges(starRing, P.inkWarm, 36, 0.65);
  northDisplay.add(starRing);

  const plaqueTex = ctx.trackTex(
    createSignboardTexture(maxAnisotropy, {
      width: 360,
      height: 120,
      bgHex: '#f6d478',
      borderHex: '#9c6334',
      textHex: '#5a3318',
      text: 'COMMUNITY',
      subtext: 'POLICE',
      fontSize: 44,
    }),
  );
  ctx.addBox(northDisplay, 1.05, 0.42, 0.1, ctx.createCelMat({colorHex: 0xffffff, map: plaqueTex, flatness: 0.9}), -1.05, 1.9, -halfD + 0.24, P.inkWarm);

  // Round wooden wall clock (top-left)
  const clockTex = ctx.trackTex(
    createPaintedArtworkTexture(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#fffdf5';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#6c4830';
        c.lineWidth = 8;
        c.beginPath();
        c.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = '#5a3a24';
        c.lineWidth = 10;
        c.beginPath();
        c.moveTo(w / 2, h / 2);
        c.lineTo(w / 2, h * 0.22);
        c.moveTo(w / 2, h / 2);
        c.lineTo(w * 0.74, h * 0.48);
        c.stroke();
      },
      256,
      256,
    ),
  );
  const clockRim = ctx.addCyl(northDisplay, 0.36, 0.36, 0.1, 20, oakTrimMat, -3.72, 3.38, -halfD + 0.12, P.inkWarm);
  clockRim.rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(
    ctx.trackGeo(new THREE.CircleGeometry(0.29, 20)),
    ctx.createCelMat({colorHex: 0xffffff, map: clockTex, flatness: 0.92}),
  );
  clockFace.position.set(-3.72, 3.38, -halfD + 0.18);
  northDisplay.add(clockFace);

  // 3 framed pictures + wall-mounted extinguisher + terracotta potted plant on North-Right
  const landscapeTex = ctx.trackTex(
    createPaintedArtworkTexture(maxAnisotropy, (c, w, h) => {
      c.fillStyle = '#d6f0fc';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#c2e4a8';
      c.beginPath();
      c.moveTo(0, h);
      c.quadraticCurveTo(w * 0.35, h * 0.42, w, h * 0.62);
      c.lineTo(w, h);
      c.fill();
      c.fillStyle = '#a2d288';
      c.beginPath();
      c.moveTo(0, h);
      c.quadraticCurveTo(w * 0.65, h * 0.56, w, h * 0.78);
      c.lineTo(w, h);
      c.fill();
    }),
  );
  ctx.addBox(northDisplay, 1.38, 0.68, 0.08, oakTrimMat, 1.98, 2.96, -halfD + 0.13, P.inkWarm);
  ctx.addBox(northDisplay, 1.2, 0.52, 0.09, ctx.createCelMat({colorHex: 0xffffff, map: landscapeTex, flatness: 0.9}), 1.98, 2.96, -halfD + 0.14, P.inkWarm);
  ctx.addBox(northDisplay, 0.58, 0.82, 0.08, oakTrimMat, 1.58, 2.08, -halfD + 0.13, P.inkWarm);
  ctx.addBox(northDisplay, 0.44, 0.68, 0.09, ctx.createCelMat({colorHex: 0xe6f2e2, flatness: 0.9}), 1.58, 2.08, -halfD + 0.14, P.inkWarm);
  ctx.addBox(northDisplay, 0.52, 0.64, 0.08, oakTrimMat, 2.32, 2.02, -halfD + 0.13, P.inkWarm);
  ctx.addBox(northDisplay, 0.38, 0.5, 0.09, ctx.createCelMat({colorHex: 0xf7ecd4, flatness: 0.9}), 2.32, 2.02, -halfD + 0.14, P.inkWarm);

  buildFireExtinguisher(ctx, northDisplay, 3.02, 1.65, -halfD + 0.24, 1.0);

  // Potted corner plant (North-Right floor)
  const potMat = ctx.createCelMat({colorHex: P.terracottaPot, shadowTintHex: 0xc27658, flatness: 0.78});
  const plantMat = ctx.createCelMat({colorHex: P.plantSage, shadowTintHex: 0x73b080, flatness: 0.84});
  ctx.addSoftShadowDisc(northDisplay, 3.22, -halfD + 0.46, 0.32, 0.32);
  ctx.addCyl(northDisplay, 0.22, 0.16, 0.36, 12, potMat, 3.22, 0.18, -halfD + 0.46, P.inkWarm);
  ctx.addCyl(northDisplay, 0.25, 0.24, 0.08, 12, potMat, 3.22, 0.36, -halfD + 0.46, P.inkWarm);
  ctx.addSphere(northDisplay, 0.18, plantMat, 3.22, 0.62, -halfD + 0.46, 0x568862, [0.7, 1.35, 0.7]);
  ctx.addSphere(northDisplay, 0.15, plantMat, 3.06, 0.56, -halfD + 0.48, 0x568862, [0.8, 1.15, 0.7]);
  ctx.addSphere(northDisplay, 0.15, plantMat, 3.38, 0.58, -halfD + 0.44, 0x568862, [0.8, 1.2, 0.7]);
  ctx.root.add(northDisplay);

  // ---- EAST WALL: WARM CREAM WALL WITH ARCHED GLASS ENTRANCE DOORS (HALF OPEN!) ----
  const archDoorZ = -0.35;
  const archDoorW = 2.65;
  const archSpringY = 2.65;
  const eNorthLen = archDoorZ - archDoorW / 2 - -halfD;
  const eSouthLen = halfD - (archDoorZ + archDoorW / 2);

  // East wainscoting + cream upper wall segments flanking the arched door
  ctx.addBox(arch, 0.2, wainscotH, eNorthLen, wainscotMat, halfW, wainscotH / 2, -halfD + eNorthLen / 2, P.inkWarm);
  ctx.addBox(arch, 0.18, H - wainscotH, eNorthLen, eastCreamMat, halfW, wainscotH + (H - wainscotH) / 2, -halfD + eNorthLen / 2, P.inkWarm);
  ctx.addBox(arch, 0.2, wainscotH, eSouthLen, wainscotMat, halfW, wainscotH / 2, halfD - eSouthLen / 2, P.inkWarm);
  ctx.addBox(arch, 0.18, H - wainscotH, eSouthLen, eastCreamMat, halfW, wainscotH + (H - wainscotH) / 2, halfD - eSouthLen / 2, P.inkWarm);
  ctx.addBox(arch, 0.2, H - (archSpringY + 1.1), archDoorW + 0.3, eastCreamMat, halfW, archSpringY + 1.1 + (H - (archSpringY + 1.1)) / 2, archDoorZ, P.inkWarm);

  // Sculpted arched entrance frame + transom glass + slightly ajar wooden-glass door leaf
  const entrance = new THREE.Group();
  entrance.name = 'police_arched_entrance';
  entrance.position.set(halfW - 0.02, 0, archDoorZ);
  ctx.addBox(entrance, 0.24, archSpringY, 0.16, oakTrimMat, 0, archSpringY / 2, -archDoorW / 2, P.inkWarm);
  ctx.addBox(entrance, 0.24, archSpringY, 0.16, oakTrimMat, 0, archSpringY / 2, archDoorW / 2, P.inkWarm);
  ctx.addBox(entrance, 0.2, 0.14, archDoorW, oakTrimMat, 0, archSpringY, 0, P.inkWarm);
  const entranceArchRing = new THREE.Mesh(
    ctx.trackGeo(new THREE.TorusGeometry(archDoorW / 2, 0.1, 10, 26, Math.PI)),
    oakTrimMat,
  );
  entranceArchRing.rotation.y = Math.PI / 2;
  entranceArchRing.position.set(0, archSpringY, 0);
  ctx.addInkEdges(entranceArchRing, P.inkWarm, 34, 0.65);
  entrance.add(entranceArchRing);

  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(210, 242, 255, 0.25)'));
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({map: glassTex, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false}),
  );
  const transomGlass = new THREE.Mesh(ctx.trackGeo(new THREE.CircleGeometry(archDoorW / 2 - 0.08, 22, 0, Math.PI)), glassMat);
  transomGlass.rotation.y = -Math.PI / 2;
  transomGlass.position.set(0, archSpringY, 0);
  entrance.add(transomGlass);

  // Left sidelight + open hinged glass door leaf swung inward like the 2.5D plate!
  const ajarDoor = new THREE.Group();
  ajarDoor.position.set(0, 0, -archDoorW / 2 + 0.14);
  ajarDoor.rotation.y = 0.78;
  ctx.addBox(ajarDoor, 0.1, 2.58, 0.14, oakTrimMat, 0, 1.29, 0.07, P.inkWarm);
  ctx.addBox(ajarDoor, 0.1, 2.58, 0.14, oakTrimMat, 0, 1.29, 1.15, P.inkWarm);
  ctx.addBox(ajarDoor, 0.1, 0.22, 1.22, oakTrimMat, 0, 0.11, 0.61, P.inkWarm);
  ctx.addBox(ajarDoor, 0.1, 0.18, 1.22, oakTrimMat, 0, 2.5, 0.61, P.inkWarm);
  ctx.addBox(ajarDoor, 0.1, 0.14, 1.12, oakTrimMat, 0, 1.15, 0.61, P.inkWarm);
  const doorGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.96, 2.18)), glassMat);
  doorGlass.rotation.y = -Math.PI / 2;
  doorGlass.position.set(0, 1.32, 0.61);
  ajarDoor.add(doorGlass);
  entrance.add(ajarDoor);
  ctx.root.add(entrance);

  // ---- WEST WALL: OPEN HALLWAY PASSAGE + LIGHT SWITCH ----
  ctx.addBox(arch, 0.2, wainscotH, D, wainscotMat, -halfW, wainscotH / 2, 0, P.inkWarm);
  ctx.addBox(arch, 0.26, 0.1, D, oakTrimMat, -halfW + 0.03, wainscotH + 0.04, 0, P.inkWarm);
  ctx.addBox(arch, 0.18, H - wainscotH, D, blueWallMat, -halfW, wainscotH + (H - wainscotH) / 2, 0, 0x7aa5bc);
  // Recessed hallway arch trim + light switch plate on West wall
  ctx.addBox(arch, 0.16, 2.75, 1.85, ctx.createCelMat({colorHex: 0xdfeff7, flatness: 0.86}), -halfW + 0.1, 1.38, -2.05, 0x7aa5bc);
  ctx.addBox(arch, 0.18, 2.75, 0.16, oakTrimMat, -halfW + 0.12, 1.38, -3.0, P.inkWarm);
  ctx.addBox(arch, 0.18, 2.75, 0.16, oakTrimMat, -halfW + 0.12, 1.38, -1.1, P.inkWarm);
  ctx.addBox(arch, 0.18, 0.18, 2.06, oakTrimMat, -halfW + 0.12, 2.78, -2.05, P.inkWarm);
  // Light switch plate
  ctx.addBox(arch, 0.06, 0.24, 0.14, ctx.createCelMat({colorHex: 0xfef8e6, flatness: 0.9}), -halfW + 0.14, 1.72, -3.95, P.inkWarm);

  // ---- SOUTH WALL + RECEPTION DUTY DESK + WAITING BENCH + COMMUNITY LOCKERS ----
  // Positioned cleanly behind the Front camera (z = 4.65 vs camera z = 3.65) so Depan has 0 occlusion
  // and Balik/Orbit reveals the full Community Police desk, bench & lockers!
  ctx.addBox(arch, W, wainscotH, 0.2, wainscotMat, 0, wainscotH / 2, halfD, P.inkWarm);
  ctx.addBox(arch, W, 0.1, 0.26, oakTrimMat, 0, wainscotH + 0.04, halfD - 0.03, P.inkWarm);
  ctx.addBox(arch, W, H - wainscotH, 0.18, blueWallMat, 0, wainscotH + (H - wainscotH) / 2, halfD, 0x7aa5bc);

  const southZone = new THREE.Group();
  southZone.name = 'police_south_zone';

  // Sculpted Community Police Reception Desk (South-Center, facing North toward Popo!)
  const deskMat = ctx.createCelMat({colorHex: P.deskOak, shadowTintHex: 0xba7c44, flatness: 0.78});
  const deskTopMat = ctx.createCelMat({colorHex: 0xf6e2be, shadowTintHex: 0xdac096, flatness: 0.82});
  const monitorMat = ctx.createCelMat({colorHex: 0x6c8094, shadowTintHex: 0x4c5e70, flatness: 0.76});
  const screenMat = ctx.createCelMat({colorHex: 0xc2ecfa, shadowTintHex: 0x90cce0, flatness: 0.92, emissiveBoost: 0.16});
  ctx.registerEmissiveLampMat(screenMat, 0.12, 0.65);

  ctx.addSoftShadowDisc(southZone, 0.05, 4.65, 1.55, 0.65);
  ctx.addBox(southZone, 2.68, 0.94, 0.96, deskMat, 0.05, 0.47, 4.65, P.inkWarm);
  ctx.addBox(southZone, 2.82, 0.1, 1.12, deskTopMat, 0.05, 0.98, 4.65, P.inkWarm);
  // Front raised counter ledge + brass emblem badge on desk front
  ctx.addBox(southZone, 2.5, 0.22, 0.24, deskTopMat, 0.05, 1.14, 4.23, P.inkWarm);
  const deskStar = new THREE.Mesh(ctx.trackGeo(createStarEmblemGeometry(0.18, 0.08, 0.04)), goldMat);
  deskStar.rotation.y = Math.PI;
  deskStar.position.set(0.05, 0.56, 4.13);
  southZone.add(deskStar);
  // Desktop monitor + warm desk lamp + coffee mug
  ctx.addBox(southZone, 0.64, 0.44, 0.08, monitorMat, -0.58, 1.38, 4.71, 0x425260);
  ctx.addBox(southZone, 0.54, 0.34, 0.09, screenMat, -0.58, 1.38, 4.7, null);
  ctx.addCyl(southZone, 0.05, 0.12, 0.16, 10, monitorMat, -0.58, 1.1, 4.71, 0x425260);
  const deskLampShade = ctx.createCelMat({colorHex: 0xfff3c0, shadowTintHex: 0xebd082, flatness: 0.92, emissiveBoost: 0.18});
  ctx.registerEmissiveLampMat(deskLampShade, 0.16, 0.82);
  ctx.addCyl(southZone, 0.12, 0.14, 0.06, 12, oakTrimMat, 0.88, 1.06, 4.63, P.inkWarm);
  ctx.addCyl(southZone, 0.025, 0.025, 0.44, 8, oakTrimMat, 0.88, 1.28, 4.63, P.inkWarm);
  ctx.addCyl(southZone, 0.12, 0.22, 0.22, 14, deskLampShade, 0.88, 1.54, 4.63, P.inkWarm);

  // Cozy waiting bench with pastel blue cushion (South-West)
  const cushionMat = ctx.createCelMat({colorHex: P.cushionBlue, shadowTintHex: 0x5c94be, flatness: 0.8});
  ctx.addSoftShadowDisc(southZone, -3.5, 4.55, 1.15, 0.48);
  ctx.addBox(southZone, 2.15, 0.12, 0.64, deskMat, -3.5, 0.42, 4.55, P.inkWarm);
  ctx.addBox(southZone, 2.02, 0.16, 0.56, cushionMat, -3.5, 0.54, 4.54, 0x4b7496);
  ctx.addBox(southZone, 2.15, 0.52, 0.12, deskMat, -3.5, 0.86, 4.86, P.inkWarm);
  for (const bx of [-4.38, -2.62]) {
    ctx.addBox(southZone, 0.12, 0.42, 0.56, oakTrimMat, bx, 0.21, 4.55, P.inkWarm);
  }

  // Pastel blue officer lockers (South-East)
  const lockerMat = ctx.createCelMat({colorHex: P.lockerBlue, shadowTintHex: 0x76accb, flatness: 0.8});
  ctx.addSoftShadowDisc(southZone, 3.45, 4.72, 1.05, 0.48);
  ctx.addBox(southZone, 1.95, 2.28, 0.68, lockerMat, 3.45, 1.14, 4.78, 0x527c98);
  for (let i = 0; i < 3; i++) {
    const lx = 2.82 + i * 0.63;
    ctx.addBox(southZone, 0.56, 2.06, 0.06, lockerMat, lx, 1.14, 4.42, 0x527c98);
    ctx.addBox(southZone, 0.04, 0.18, 0.08, goldMat, lx + 0.18, 1.24, 4.38, P.inkWarm);
  }
  // ---- ENRICHED POLICE STATION PROPS: 2 OFFICER WORKSTATIONS, FILING CABINETS, WATER COOLER & SAFETY CONES ----
  buildDetailedOfficeWorkstation(ctx, southZone, {
    name: 'police_officer_desk_1',
    x: -3.35,
    z: -0.25,
    rotY: Math.PI / 2,
    deskMat,
    topMat: deskTopMat,
    chairMat: cushionMat,
    accentMat: goldMat,
    inkHex: P.inkWarm,
    theme: 'police',
  });
  buildDetailedOfficeWorkstation(ctx, southZone, {
    name: 'police_officer_desk_2',
    x: -3.35,
    z: 1.95,
    rotY: Math.PI / 2,
    deskMat,
    topMat: deskTopMat,
    chairMat: lockerMat,
    accentMat: cushionMat,
    inkHex: P.inkWarm,
    theme: 'police',
  });

  // North-West Pastel Filing Cabinets + Office Water Cooler with Aqua Jug
  const filesAndCooler = new THREE.Group();
  filesAndCooler.name = 'police_water_cooler_and_files';
  southZone.add(filesAndCooler);
  ctx.addSoftShadowDisc(filesAndCooler, -4.35, -4.45, 0.85, 0.55);
  for (const fx of [-4.65, -4.02]) {
    ctx.addRoundedBox(filesAndCooler, 0.58, 1.32, 0.56, 0.03, lockerMat, fx, 0.66, -4.78, 0x527c98);
    for (let dr = 0; dr < 3; dr++) {
      ctx.addBox(filesAndCooler, 0.48, 0.34, 0.04, cushionMat, fx, 0.24 + dr * 0.40, -4.48, 0x4b7496);
      ctx.addBox(filesAndCooler, 0.14, 0.04, 0.04, goldMat, fx, 0.28 + dr * 0.40, -4.45, P.inkWarm);
    }
  }
  // Stacked case binders atop filing cabinets
  ctx.addBox(filesAndCooler, 0.34, 0.08, 0.26, goldMat, -4.62, 1.36, -4.76, P.inkWarm);
  ctx.addBox(filesAndCooler, 0.32, 0.07, 0.24, cushionMat, -4.60, 1.43, -4.76, 0x4b7496).rotation.y = 0.15;
  // Office Water Cooler
  const coolerCreamMat = ctx.createCelMat({colorHex: 0xfbf5e6, shadowTintHex: 0xe2d6bc, flatness: 0.86});
  const waterJugMat = ctx.createCelMat({colorHex: 0x9ce2f6, shadowTintHex: 0x72c2dc, flatness: 0.88});
  ctx.addRoundedBox(filesAndCooler, 0.42, 0.96, 0.42, 0.04, coolerCreamMat, -3.28, 0.48, -4.78, 0x8ea2b0);
  ctx.addCyl(filesAndCooler, 0.16, 0.16, 0.46, 16, waterJugMat, -3.28, 1.20, -4.78, 0x5a9cb4);
  ctx.addSphere(filesAndCooler, 0.16, waterJugMat, -3.28, 1.42, -4.78, null, [1, 0.55, 1]);
  ctx.addCyl(filesAndCooler, 0.045, 0.036, 0.16, 10, coolerCreamMat, -3.02, 0.84, -4.76, 0x8ea2b0);

  // South-East Traffic Safety Corner (3 pastel coral traffic cones with white stripes)
  const safetyCorner = new THREE.Group();
  safetyCorner.name = 'police_safety_gear';
  southZone.add(safetyCorner);
  const coneCoralMat = ctx.createCelMat({colorHex: 0xf48668, shadowTintHex: 0xd06246, flatness: 0.82});
  for (const [cx, cz] of [
    [4.28, 2.15],
    [4.55, 2.65],
    [3.88, 2.62],
  ]) {
    ctx.addBox(safetyCorner, 0.34, 0.05, 0.34, coneCoralMat, cx, 0.025, cz, P.inkWarm);
    ctx.addCone(safetyCorner, 0.13, 0.48, 14, coneCoralMat, cx, 0.28, cz, P.inkWarm);
    ctx.addCyl(safetyCorner, 0.078, 0.095, 0.09, 14, coolerCreamMat, cx, 0.30, cz, null);
  }

  ctx.root.add(southZone);

  // Soft ceiling dome lamp
  const lampGroup = new THREE.Group();
  lampGroup.name = 'police_ceiling_lamp';
  const domeMat = ctx.createCelMat({colorHex: 0xfff8de, shadowTintHex: 0xf0deb0, flatness: 0.94, emissiveBoost: 0.16});
  ctx.registerEmissiveLampMat(domeMat, 0.14, 0.8);
  ctx.addCyl(lampGroup, 0.46, 0.5, 0.1, 20, oakTrimMat, 0, H - 0.06, 0, P.inkWarm);
  ctx.addSphere(lampGroup, 0.4, domeMat, 0, H - 0.14, 0, P.inkWarm, [1, 0.55, 1]);
  ctx.root.add(lampGroup);

  return ctx.createHandle(bounds);
}
