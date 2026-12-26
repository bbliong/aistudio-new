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

/**
 * Full 3D Batch 8 — Cozy Retreats & Coastal Bungalow (3 ultra-detailed scenes):
 *  1. `house_cabin_pine`     — Kabin Kayu Pinus
 *  2. `house_attic_loft`     — Loteng Bintang
 *  3. `house_beach_bungalow` — Rumah Panggung Pantai
 *
 * Matched 1:1 to their 2.5D Bluey-style pastel clean plates, filled with abundant
 * sculpted 3D furniture, seasonal/celestial/coastal props, and custom exterior 3D vistas.
 */

// ============================================================================
// 1. KABIN KAYU PINUS (`house_cabin_pine`)
// ============================================================================

export const FULL3D_CABIN_PINE_25D_PALETTE = {
  pineLogLight: 0xf4bd84,
  pineLogMid: 0xe3a064,
  pineLogShadow: 0xc27b42,
  floorHoney: 0xf3ba74,
  stoneCream: 0xe8ded2,
  stoneWarm: 0xd9c8b8,
  stoneDark: 0xbaa796,
  fireOrange: 0xfc9844,
  fireGold: 0xffe478,
  pineTreeLight: 0x9cd294,
  pineTreeDark: 0x7cb87c,
  tartanRed: 0xe07466,
  tartanGreen: 0x78ad82,
  candleMint: 0xbce6c4,
  inkSepia: 0x8a512a,
} as const;

export function computeFull3DCabinPineBounds(floorY: number): Full3DRoomBounds {
  const width = 11.2;
  const depth = 9.6;
  const height = 4.35;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 4.05,
    minDistance: 1.5,
    maxDistance: 4.22,
    targetY: floorY + 1.26,
    cameraY: floorY + 1.46,
  };
}

export function getFull3DCabinPineFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'cabin_stone_fireplace', minX: -1.45, maxX: 1.45, minZ: -4.75, maxZ: -3.15},
    {id: 'cabin_firewood_chest_nw', minX: -2.8, maxX: -1.55, minZ: -4.45, maxZ: -3.2},
    {id: 'cabin_tartan_sofa_west', minX: -4.65, maxX: -2.2, minZ: -2.65, maxZ: -0.75},
    {id: 'cabin_log_coffee_table_east', minX: 2.1, maxX: 3.85, minZ: -2.25, maxZ: -0.55},
    {id: 'cabin_guitar_chair_east', minX: 3.45, maxX: 5.15, minZ: -3.85, maxZ: -2.0},
    {id: 'cabin_south_bookshelf_zone', minX: -3.8, maxX: 3.8, minZ: 2.65, maxZ: 4.6},
  ];
}

function createLogWallTexture(anisotropy: number, repeatY = 1.35): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const rows = 8;
    const rowH = H / rows;
    for (let i = 0; i < rows; i++) {
      const y = i * rowH;
      const grad = ctx.createLinearGradient(0, y, 0, y + rowH);
      grad.addColorStop(0.0, '#d8955c');
      grad.addColorStop(0.18, '#f6c38d');
      grad.addColorStop(0.58, '#efb57a');
      grad.addColorStop(0.88, '#da975d');
      grad.addColorStop(1.0, '#9c5f34');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, W, rowH);
      // Subtle wood grain streaks
      ctx.strokeStyle = 'rgba(156, 95, 52, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y + rowH * 0.44);
      ctx.quadraticCurveTo(W * 0.45, y + rowH * 0.34, W, y + rowH * 0.48);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY, anisotropy});
}

function createCabinPlankFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f3ba74';
    ctx.fillRect(0, 0, W, H);
    const cols = 8;
    const colW = W / cols;
    const rand = mulberry32(8123);
    for (let c = 0; c < cols; c++) {
      const tint = (rand() - 0.5) * 14;
      ctx.fillStyle = `rgb(${Math.round(243 + tint)}, ${Math.round(186 + tint * 0.85)}, ${Math.round(116 + tint * 0.7)})`;
      ctx.fillRect(c * colW + 2, 0, colW - 4, H);
      ctx.fillStyle = '#bd7f42';
      ctx.fillRect(c * colW, 0, 3, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.5, repeatY: 2, anisotropy});
}

function createCobblestoneTexture(anisotropy: number, repeatX = 1, repeatY = 1.5): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c4b1a0';
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(9901);
    const stones = ['#ebe1d5', '#dfd0c0', '#d4c3b2', '#e4d8ca', '#cbb9a8'];
    for (let r = 0; r < 7; r++) {
      const y = r * 72 + 8;
      let x = (r % 2) * 28 + 8;
      while (x < W - 20) {
        const sw = 56 + rand() * 44;
        const sh = 52 + rand() * 14;
        ctx.fillStyle = stones[Math.floor(rand() * stones.length)];
        ctx.beginPath();
        ctx.roundRect(x, y, Math.min(sw, W - x - 6), sh, 18);
        ctx.fill();
        ctx.strokeStyle = '#8b6852';
        ctx.lineWidth = 4;
        ctx.stroke();
        x += sw + 10;
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY, anisotropy});
}

function createTartanPlaidTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e07466';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(116, 174, 128, 0.72)';
    for (let i = 0; i < W; i += 64) {
      ctx.fillRect(i, 0, 22, H);
      ctx.fillRect(0, i, W, 22);
    }
    ctx.fillStyle = 'rgba(252, 232, 168, 0.85)';
    for (let i = 34; i < W; i += 64) {
      ctx.fillRect(i, 0, 6, H);
      ctx.fillRect(0, i, W, 6);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 1.5, anisotropy});
}

export function buildFull3DCabinPine(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DCabinPineBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_CABIN_PINE_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_house_cabin_pine', floorY, [-4.0, 1.5, -3.5, 1.8], [0, 3.1, 0]);
  const {root, addBox, addCyl, addSphere, addCone, addTorus, addSoftShadowDisc, createCelMat, trackGeo, trackMat, trackTex} = ctx;

  // Sky dome & pure Alpine pine mountain backdrop (hide white backyard picket fence!)
  ctx.buildSkyAndBackyard({
    seed: 7183,
    hideFenceAndBushes: true,
    treePositions: [],
  });

  // Materials
  const logTex = trackTex(createLogWallTexture(maxAnisotropy, 1.35));
  const logBandTex = trackTex(createLogWallTexture(maxAnisotropy, 0.34));
  const floorTex = trackTex(createCabinPlankFloorTexture(maxAnisotropy));
  const stoneTex = trackTex(createCobblestoneTexture(maxAnisotropy, 1.0, 1.35));
  const stonePierTex = trackTex(createCobblestoneTexture(maxAnisotropy, 0.34, 1.12));
  const stoneLintelTex = trackTex(createCobblestoneTexture(maxAnisotropy, 1.05, 0.34));
  const tartanTex = trackTex(createTartanPlaidTexture(maxAnisotropy));
  const glassSheenTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const logWallMat = createCelMat({colorHex: 0xffffff, map: logTex, shadowTintHex: 0xd08e58, flatness: 0.84});
  const logWallBandMat = createCelMat({colorHex: 0xffffff, map: logBandTex, shadowTintHex: 0xd08e58, flatness: 0.84});
  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xd89c5c, flatness: 0.85, sunPool: true});
  const stoneMat = createCelMat({colorHex: 0xffffff, map: stoneTex, shadowTintHex: 0xc2b0a0, flatness: 0.82});
  const stonePierMat = createCelMat({colorHex: 0xffffff, map: stonePierTex, shadowTintHex: 0xc2b0a0, flatness: 0.82});
  const stoneLintelMat = createCelMat({colorHex: 0xffffff, map: stoneLintelTex, shadowTintHex: 0xc2b0a0, flatness: 0.82});
  const stonePlainMat = createCelMat({colorHex: P.stoneCream, shadowTintHex: P.stoneDark, flatness: 0.82});
  const pineBeamMat = createCelMat({colorHex: P.pineLogMid, shadowTintHex: P.pineLogShadow, flatness: 0.78});
  const pineDarkMat = createCelMat({colorHex: 0xb6723c, shadowTintHex: 0x8f5326, flatness: 0.74});
  const tartanMat = createCelMat({colorHex: 0xffffff, map: tartanTex, shadowTintHex: 0xb85e52, flatness: 0.82});
  const redMat = createCelMat({colorHex: P.tartanRed, shadowTintHex: 0xbf584a, flatness: 0.82});
  const greenMat = createCelMat({colorHex: P.tartanGreen, shadowTintHex: 0x5c8e66, flatness: 0.82});
  const mustardMat = createCelMat({colorHex: 0xf4ca68, shadowTintHex: 0xd4a648, flatness: 0.84});
  const creamMat = createCelMat({colorHex: 0xfbf3df, shadowTintHex: 0xe0d2b6, flatness: 0.86});
  const candleMintMat = createCelMat({colorHex: P.candleMint, shadowTintHex: 0x94c69e, flatness: 0.86});
  const pineOuterLight = createCelMat({colorHex: P.pineTreeLight, shadowTintHex: 0x7cb678, flatness: 0.84, isOutdoor: true});
  const pineOuterDark = createCelMat({colorHex: P.pineTreeDark, shadowTintHex: 0x5d9660, flatness: 0.84, isOutdoor: true});
  const hillMat = createCelMat({colorHex: 0xd8eaac, shadowTintHex: 0xb8d488, flatness: 0.88, isOutdoor: true});
  const ironMat = createCelMat({colorHex: 0x585c66, shadowTintHex: 0x3b3e46, flatness: 0.72});
  const fireOrangeMat = createCelMat({colorHex: P.fireOrange, flatness: 0.94, emissiveBoost: 0.72});
  const fireGoldMat = createCelMat({colorHex: P.fireGold, flatness: 0.96, emissiveBoost: 0.85});
  ctx.registerEmissiveLampMat(fireOrangeMat, 0.55, 0.98);
  ctx.registerEmissiveLampMat(fireGoldMat, 0.7, 1.0);
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassSheenTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // ---- CABIN LOG ARCHITECTURE ----
  const archGroup = new THREE.Group();
  archGroup.name = 'cabin_log_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'cabin_pine_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Braided Oval Cabin Rug in center foreground (y >= 0.026)
  const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.72, 1.72, 0.024, 28)), creamMat);
  rug.name = 'cabin_braided_rug';
  rug.scale.set(1.22, 1, 0.76);
  rug.position.set(0, 0.026, -0.35);
  archGroup.add(rug);
  const rugRing1 = addTorus(archGroup, 1.48, 0.036, 8, 32, redMat, 0, 0.03, -0.35, null);
  rugRing1.rotation.x = Math.PI / 2;
  rugRing1.scale.set(1.22, 0.76, 1);
  const rugRing2 = addTorus(archGroup, 1.12, 0.036, 8, 32, greenMat, 0, 0.03, -0.35, null);
  rugRing2.rotation.x = Math.PI / 2;
  rugRing2.scale.set(1.22, 0.76, 1);

  // Timber ceiling & 4 exposed heavy ceiling log beams (exact match to 2.5D plate!)
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W + 0.4, D + 0.4)), logWallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, 0);
  archGroup.add(ceiling);
  for (const bx of [-3.6, -1.35, 1.35, 3.6]) {
    addBox(archGroup, 0.34, 0.3, D, pineBeamMat, bx, H - 0.14, 0, ink);
  }
  // Interlocking corner stacked log ends on all 4 corners!
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let ly = 0.25; ly < H - 0.15; ly += 0.46) {
        addCyl(archGroup, 0.18, 0.18, 0.42, 10, pineBeamMat, sx * (halfW - 0.14), ly, sz * (halfD - 0.14), ink).rotation.z = Math.PI / 2;
      }
    }
  }

  // North Wall with TWO sunlit 6-pane Alpine windows flanking the central cobblestone fireplace!
  // Openings: West-North window x = -3.75..-2.05, East-North window x = +2.05..+3.75, y = 0.95..3.35
  addBox(archGroup, 1.85, H, 0.28, logWallMat, -halfW + 0.92, H / 2, -halfD - 0.14, null);
  addBox(archGroup, 4.1, H, 0.28, logWallMat, 0, H / 2, -halfD - 0.14, null);
  addBox(archGroup, 1.85, H, 0.28, logWallMat, halfW - 0.92, H / 2, -halfD - 0.14, null);
  addBox(archGroup, W, 0.98, 0.28, logWallBandMat, 0, 0.49, -halfD - 0.14, null);
  addBox(archGroup, W, 1.02, 0.28, logWallBandMat, 0, H - 0.51, -halfD - 0.14, null);

  // Build 6-pane wooden cabin window helper
  const buildCabinWindow = (wx: number, wy: number, wz: number, winW: number, winH: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    addBox(wg, winW + 0.24, 0.14, 0.22, pineBeamMat, 0, winH / 2 + 0.06, 0.05, ink);
    addBox(wg, winW + 0.28, 0.14, 0.24, pineBeamMat, 0, -winH / 2 - 0.06, 0.06, ink);
    addBox(wg, 0.14, winH + 0.12, 0.2, pineBeamMat, -winW / 2 - 0.05, 0, 0.04, ink);
    addBox(wg, 0.14, winH + 0.12, 0.2, pineBeamMat, winW / 2 + 0.05, 0, 0.04, ink);
    // 2x3 mullions
    addBox(wg, 0.06, winH, 0.1, pineBeamMat, 0, 0, 0.04, ink);
    addBox(wg, winW, 0.06, 0.1, pineBeamMat, 0, winH * 0.17, 0.04, ink);
    addBox(wg, winW, 0.06, 0.1, pineBeamMat, 0, -winH * 0.17, 0.04, ink);
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(winW, winH)), glassMat);
    pane.position.set(0, 0, 0.02);
    wg.add(pane);
    archGroup.add(wg);
  };
  buildCabinWindow(-2.9, 2.15, -halfD, 1.72, 2.38, 0);
  buildCabinWindow(2.9, 2.15, -halfD, 1.72, 2.38, 0);

  // West Wall with wide 6-pane Alpine window (z = -2.2 .. +1.2)
  addBox(archGroup, 0.28, H, 2.6, logWallMat, -halfW - 0.14, H / 2, -halfD + 1.3, null);
  addBox(archGroup, 0.28, H, 3.6, logWallMat, -halfW - 0.14, H / 2, halfD - 1.8, null);
  addBox(archGroup, 0.28, 1.05, 3.6, logWallBandMat, -halfW - 0.14, 0.525, -0.5, null);
  addBox(archGroup, 0.28, 1.05, 3.6, logWallBandMat, -halfW - 0.14, H - 0.525, -0.5, null);
  buildCabinWindow(-halfW, 2.18, -0.5, 3.35, 2.25, Math.PI / 2);

  // East & South Log Walls
  addBox(archGroup, 0.28, H, D, logWallMat, halfW + 0.14, H / 2, 0, null);
  addBox(archGroup, W, H, 0.28, logWallMat, 0, H / 2, halfD + 0.14, null);

  // ---- EXTERIOR 3D ALPINE PINE FOREST & ROLLING HILLS ----
  const forestGroup = new THREE.Group();
  forestGroup.name = 'cabin_alpine_pine_forest';
  root.add(forestGroup);

  // Rolling sunny pastel green hills visible through North & West windows
  addSphere(forestGroup, 7.5, hillMat, -3.5, -2.5, -halfD - 11.5, null, [1.8, 0.85, 0.7]);
  addSphere(forestGroup, 7.2, hillMat, 4.2, -2.6, -halfD - 11.2, null, [1.8, 0.82, 0.7]);
  addSphere(forestGroup, 6.5, hillMat, -halfW - 10.5, -2.4, -0.5, null, [0.7, 0.85, 1.8]);

  // Multi-tiered sculpted 3D Pine Trees outside North & West windows!
  const addPineTree = (px: number, pz: number, scale: number, dark = false) => {
    const tg = new THREE.Group();
    tg.position.set(px, 0, pz);
    addCyl(tg, 0.12 * scale, 0.18 * scale, 1.2 * scale, 8, pineDarkMat, 0, 0.6 * scale, 0, ink);
    const mat = dark ? pineOuterDark : pineOuterLight;
    addCone(tg, 1.05 * scale, 1.65 * scale, 10, mat, 0, 1.65 * scale, 0, 0x528052);
    addCone(tg, 0.84 * scale, 1.45 * scale, 10, mat, 0, 2.55 * scale, 0, 0x528052);
    addCone(tg, 0.58 * scale, 1.2 * scale, 10, mat, 0, 3.35 * scale, 0, 0x528052);
    forestGroup.add(tg);
  };
  const pineSpots: Array<[number, number, number, boolean]> = [
    [-4.2, -halfD - 3.8, 1.08, false],
    [-2.7, -halfD - 4.8, 0.95, true],
    [-1.6, -halfD - 5.6, 1.12, false],
    [2.1, -halfD - 4.9, 1.02, true],
    [3.5, -halfD - 3.9, 1.15, false],
    [4.8, -halfD - 5.2, 0.96, true],
    [-halfW - 3.6, -2.6, 1.1, false],
    [-halfW - 4.4, -0.6, 0.96, true],
    [-halfW - 3.5, 1.4, 1.08, false],
  ];
  for (const [px, pz, sc, dk] of pineSpots) addPineTree(px, pz, sc, dk);

  // ---- GRAND COBBLESTONE FIREPLACE, GLOWING LOGS & MANTEL PROPS (CENTER NORTH) ----
  const fireGroup = new THREE.Group();
  fireGroup.name = 'cabin_stone_fireplace_3d';
  root.add(fireGroup);

  const fz = -halfD + 0.52;
  // Curved semi-circular stone hearth base
  addCyl(fireGroup, 1.38, 1.42, 0.24, 18, stonePlainMat, 0, 0.12, fz + 0.28, ink).scale.set(1, 1, 0.62);
  // Lower fireplace stonework pillars flanking recessed firebox (uniform cobblestone proportions!)
  addBox(fireGroup, 0.64, 1.88, 0.98, stonePierMat, -0.84, 1.08, fz, ink);
  addBox(fireGroup, 0.64, 1.88, 0.98, stonePierMat, 0.84, 1.08, fz, ink);
  addBox(fireGroup, 2.32, 0.54, 0.98, stoneLintelMat, 0, 1.76, fz, ink);
  // Dark recessed firebox interior
  addBox(fireGroup, 1.12, 1.36, 0.22, ironMat, 0, 0.84, fz - 0.34, null);
  // Glowing crackling campfire logs & cel-shaded 3D flames inside hearth!
  const log1 = addCyl(fireGroup, 0.1, 0.1, 0.78, 10, pineDarkMat, 0, 0.34, fz + 0.06, ink);
  log1.rotation.z = Math.PI / 2;
  log1.rotation.y = 0.25;
  const log2 = addCyl(fireGroup, 0.095, 0.095, 0.76, 10, pineDarkMat, 0, 0.38, fz + 0.12, ink);
  log2.rotation.z = Math.PI / 2;
  log2.rotation.y = -0.32;
  addCone(fireGroup, 0.24, 0.62, 8, fireOrangeMat, 0, 0.7, fz + 0.08, null);
  addCone(fireGroup, 0.16, 0.44, 8, fireOrangeMat, -0.18, 0.62, fz + 0.12, null);
  addCone(fireGroup, 0.15, 0.42, 8, fireOrangeMat, 0.18, 0.6, fz + 0.1, null);
  addCone(fireGroup, 0.14, 0.44, 8, fireGoldMat, 0, 0.62, fz + 0.16, null);
  // Chunky honey-pine mantelpiece shelf (protrudes proudly in front of chimney breast!)
  addBox(fireGroup, 2.66, 0.24, 1.24, pineBeamMat, 0, 2.12, fz + 0.14, ink);
  // Upper stone chimney breast rising cleanly into the ceiling (front face at fz + 0.38)
  addBox(fireGroup, 2.18, 2.25, 0.88, stoneMat, 0, 3.35, fz - 0.06, ink);
  // Mantelpiece Treasures placed proudly on the exposed front ledge (z = fz + 0.56)!
  const mantelZ = fz + 0.56;
  // 1) Tall Mint-green pillar candle on cream saucer with warm glowing flame (left, exact 2.5D plate match!)
  addCyl(fireGroup, 0.16, 0.13, 0.045, 14, creamMat, -0.78, 2.26, mantelZ, ink);
  addCyl(fireGroup, 0.105, 0.105, 0.38, 12, candleMintMat, -0.78, 2.47, mantelZ, ink);
  addCone(fireGroup, 0.038, 0.13, 8, fireGoldMat, -0.78, 2.72, mantelZ, null);
  // 2) Cluster of 3 sculpted pine cones + evergreen sprigs (right, exact 2.5D plate match!)
  addSphere(fireGroup, 0.15, pineDarkMat, 0.58, 2.38, mantelZ, ink, [0.88, 1.32, 0.88]);
  addSphere(fireGroup, 0.13, pineBeamMat, 0.8, 2.35, mantelZ + 0.04, ink, [0.92, 1.2, 0.92]);
  addSphere(fireGroup, 0.12, pineDarkMat, 0.36, 2.34, mantelZ + 0.03, ink, [0.88, 1.15, 0.88]);
  addSphere(fireGroup, 0.12, greenMat, 0.92, 2.3, mantelZ - 0.02, ink, [1.4, 0.5, 0.7]);
  addSphere(fireGroup, 0.11, greenMat, 0.24, 2.29, mantelZ - 0.02, ink, [1.3, 0.45, 0.7]);
  // 3) Vintage brass camping lantern & warm red cocoa mug on center-left mantel
  addCyl(fireGroup, 0.09, 0.11, 0.26, 10, mustardMat, -0.04, 2.37, mantelZ, ink);
  addCyl(fireGroup, 0.065, 0.065, 0.14, 10, fireGoldMat, -0.04, 2.39, mantelZ + 0.02, null);
  addCyl(fireGroup, 0.075, 0.07, 0.14, 10, redMat, -0.38, 2.31, mantelZ + 0.02, ink);

  // ---- ABUNDANT CABIN FURNITURE & ACCESSORIES (SOFA, FIREWOOD CHEST, COCOA TABLE, GUITAR) ----
  const propsGroup = new THREE.Group();
  propsGroup.name = 'cabin_cozy_furniture_3d';
  root.add(propsGroup);

  // 1. Firewood Chest overflowing with Split Pine Logs + Iron Fireplace Tools (flanking hearth!)
  const fwx = -2.1;
  const fwz = -3.7;
  addSoftShadowDisc(propsGroup, fwx, fwz, 0.65, 0.5);
  addBox(propsGroup, 0.96, 0.52, 0.58, pineDarkMat, fwx, 0.26, fwz, ink);
  addBox(propsGroup, 1.02, 0.07, 0.62, pineBeamMat, fwx, 0.54, fwz, ink);
  for (let l = 0; l < 5; l++) {
    const lx = fwx - 0.3 + (l % 3) * 0.28;
    const ly = 0.64 + Math.floor(l / 3) * 0.14;
    addCyl(propsGroup, 0.078, 0.078, 0.56, 8, pineBeamMat, lx, ly, fwz, ink).rotation.x = Math.PI / 2;
  }
  // Iron fireplace tool stand (poker, shovel, tongs) right of hearth
  addCyl(propsGroup, 0.16, 0.18, 0.05, 12, ironMat, 1.65, 0.03, -3.65, ink);
  addCyl(propsGroup, 0.02, 0.02, 0.84, 8, ironMat, 1.65, 0.45, -3.65, null);
  addCyl(propsGroup, 0.015, 0.015, 0.72, 6, ironMat, 1.56, 0.42, -3.62, null);
  addCyl(propsGroup, 0.015, 0.015, 0.72, 6, ironMat, 1.74, 0.42, -3.62, null);

  // 2. Plush Tartan Plaid Wool Cabin Sofa with Pillows & Knit Throw (West mid-back, visible in Depan!)
  const sx = -3.35;
  const sz = -1.65;
  addSoftShadowDisc(propsGroup, sx, sz, 1.15, 0.95);
  addBox(propsGroup, 1.28, 0.44, 1.98, tartanMat, sx, 0.28, sz, ink);
  addBox(propsGroup, 0.26, 0.96, 1.98, tartanMat, sx - 0.54, 0.68, sz, ink);
  addBox(propsGroup, 1.32, 0.64, 0.22, pineDarkMat, sx, 0.42, sz - 0.98, ink);
  addBox(propsGroup, 1.32, 0.64, 0.22, pineDarkMat, sx, 0.42, sz + 0.98, ink);
  // Cushions & cozy pillows
  addBox(propsGroup, 0.96, 0.16, 0.86, tartanMat, sx + 0.12, 0.54, sz - 0.44, ink);
  addBox(propsGroup, 0.96, 0.16, 0.86, tartanMat, sx + 0.12, 0.54, sz + 0.44, ink);
  addBox(propsGroup, 0.22, 0.44, 0.48, mustardMat, sx - 0.26, 0.84, sz - 0.45, ink);
  addBox(propsGroup, 0.22, 0.44, 0.48, greenMat, sx - 0.26, 0.84, sz + 0.2, ink);
  addBox(propsGroup, 0.2, 0.36, 0.42, creamMat, sx - 0.24, 0.8, sz + 0.66, ink);
  // Folded cream knit blanket draped over front arm
  addBox(propsGroup, 0.88, 0.12, 0.46, creamMat, sx + 0.16, 0.76, sz + 0.96, ink);

  // 3. Rustic Log-Slice Coffee Table with Steaming Hot Cocoa Mugs, Cookies & Books (East mid!)
  const tx = 2.95;
  const tz = -1.35;
  addSoftShadowDisc(propsGroup, tx, tz, 0.78, 0.78);
  addCyl(propsGroup, 0.68, 0.7, 0.12, 18, pineBeamMat, tx, 0.54, tz, ink);
  addCyl(propsGroup, 0.62, 0.62, 0.02, 18, creamMat, tx, 0.605, tz, null);
  for (let l = 0; l < 4; l++) {
    const ang = (l / 4) * Math.PI * 2 + 0.4;
    addCyl(propsGroup, 0.065, 0.075, 0.5, 8, pineDarkMat, tx + Math.cos(ang) * 0.42, 0.25, tz + Math.sin(ang) * 0.42, ink);
  }
  // 2 Hot Cocoa Mugs with white marshmallow puffs!
  for (const [mx, mz, mMat] of [
    [tx - 0.2, tz + 0.14, redMat],
    [tx + 0.14, tz + 0.24, greenMat],
  ] as Array<[number, number, THREE.Material]>) {
    addCyl(propsGroup, 0.068, 0.062, 0.14, 12, mMat, mx, 0.68, mz, ink);
    addSphere(propsGroup, 0.028, creamMat, mx - 0.02, 0.76, mz, null);
    addSphere(propsGroup, 0.026, creamMat, mx + 0.025, 0.76, mz + 0.015, null);
  }
  // Plate of Cinnamon / Gingerbread Cabin Cookies
  addCyl(propsGroup, 0.18, 0.15, 0.026, 14, creamMat, tx + 0.16, 0.63, tz - 0.16, ink);
  addCyl(propsGroup, 0.055, 0.055, 0.025, 10, pineDarkMat, tx + 0.1, 0.66, tz - 0.14, ink);
  addCyl(propsGroup, 0.055, 0.055, 0.025, 10, pineDarkMat, tx + 0.22, 0.66, tz - 0.19, ink);
  addCyl(propsGroup, 0.055, 0.055, 0.025, 10, pineBeamMat, tx + 0.15, 0.68, tz - 0.22, ink);
  // Stacked adventure field guidebooks
  addBox(propsGroup, 0.34, 0.06, 0.24, greenMat, tx - 0.24, 0.64, tz - 0.22, ink);
  addBox(propsGroup, 0.3, 0.06, 0.22, mustardMat, tx - 0.24, 0.7, tz - 0.22, ink);

  // 4. Acoustic Wooden Guitar + Cozy Wooden Armchair + Camping Backpack (North-East!)
  const gx = 4.35;
  const gz = -2.95;
  addSoftShadowDisc(propsGroup, gx, gz, 0.72, 0.72);
  addBox(propsGroup, 0.86, 0.12, 0.84, pineDarkMat, gx, 0.44, gz, ink);
  addBox(propsGroup, 0.84, 0.84, 0.12, pineDarkMat, gx, 0.86, gz - 0.38, ink);
  addBox(propsGroup, 0.74, 0.14, 0.72, tartanMat, gx, 0.55, gz + 0.02, ink);
  for (const ax of [-0.38, 0.38]) {
    addBox(propsGroup, 0.09, 0.44, 0.09, pineDarkMat, gx + ax, 0.22, gz - 0.34, ink);
    addBox(propsGroup, 0.09, 0.44, 0.09, pineDarkMat, gx + ax, 0.22, gz + 0.34, ink);
    addBox(propsGroup, 0.1, 0.08, 0.82, pineBeamMat, gx + ax, 0.72, gz, ink);
  }
  // Sculpted Acoustic Guitar leaning next to chair!
  const gGroup = new THREE.Group();
  gGroup.position.set(3.55, 0.56, -3.55);
  gGroup.rotation.z = 0.18;
  gGroup.rotation.y = -0.35;
  addSphere(gGroup, 0.24, pineBeamMat, 0, -0.14, 0, ink, [1.0, 1.05, 0.32]);
  addSphere(gGroup, 0.18, pineBeamMat, 0, 0.14, 0, ink, [1.0, 1.0, 0.32]);
  addCyl(gGroup, 0.065, 0.065, 0.05, 12, pineDarkMat, 0, 0.06, 0.065, ink).rotation.x = Math.PI / 2;
  addBox(gGroup, 0.085, 0.68, 0.04, pineDarkMat, 0, 0.64, 0, ink);
  addBox(gGroup, 0.12, 0.16, 0.045, pineDarkMat, 0, 1.04, 0, ink);
  propsGroup.add(gGroup);

  // ---- SOUTH WALL ZONE (BALIK POV: PINE BOOKSHELF, CAMPING GEAR, WOODEN SKIS & WHEEL CHANDELIER) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'cabin_south_adventure_zone';
  root.add(southGroup);

  // Rustic Pine Bookshelf & Dresser packed with Camping Gear, Kettles, Books & Lanterns
  const bx = -0.35;
  const bz = halfD - 0.58;
  addSoftShadowDisc(southGroup, bx, bz, 1.45, 0.55);
  addBox(southGroup, 2.4, 0.84, 0.68, pineDarkMat, bx, 0.42, bz, ink);
  addBox(southGroup, 2.34, 1.38, 0.08, pineBeamMat, bx, 1.53, bz + 0.28, ink);
  addBox(southGroup, 2.38, 0.09, 0.56, pineDarkMat, bx, 2.22, bz + 0.04, ink);
  addBox(southGroup, 0.1, 1.38, 0.56, pineDarkMat, bx - 1.14, 1.53, bz + 0.04, ink);
  addBox(southGroup, 0.1, 1.38, 0.56, pineDarkMat, bx + 1.14, 1.53, bz + 0.04, ink);
  addBox(southGroup, 2.18, 0.06, 0.5, pineBeamMat, bx, 1.5, bz + 0.04, ink);
  // Shelf 1: Colorful cabin books, red camping kettle & binoculars
  const bookMats = [redMat, greenMat, mustardMat, candleMintMat, pineBeamMat, redMat];
  for (let i = 0; i < 6; i++) {
    addBox(southGroup, 0.11, 0.34 + (i % 2) * 0.06, 0.26, bookMats[i], bx - 0.94 + i * 0.13, 1.04, bz - 0.02, ink);
  }
  addSphere(southGroup, 0.15, redMat, bx + 0.18, 1.02, bz - 0.02, ink, [1.05, 0.88, 1.05]);
  addTorus(southGroup, 0.12, 0.018, 8, 14, ironMat, bx + 0.18, 1.16, bz - 0.02, null);
  addCyl(southGroup, 0.08, 0.08, 0.28, 10, greenMat, bx + 0.72, 1.02, bz - 0.02, ink); // Thermos
  // Shelf 2: Brass lanterns, ceramic bowls, plush pine bear & compass
  addCyl(southGroup, 0.09, 0.1, 0.26, 10, mustardMat, bx - 0.75, 1.66, bz - 0.02, ink);
  addSphere(southGroup, 0.14, pineDarkMat, bx - 0.12, 1.68, bz - 0.02, ink); // Cute wooden bear carving
  addSphere(southGroup, 0.09, pineDarkMat, bx - 0.12, 1.84, bz - 0.02, ink);
  addCyl(southGroup, 0.14, 0.1, 0.16, 12, creamMat, bx + 0.42, 1.61, bz - 0.02, ink);
  addCyl(southGroup, 0.12, 0.12, 0.22, 12, candleMintMat, bx + 0.82, 1.64, bz - 0.02, ink);

  // Pair of Vintage Wooden Alpine Skis + Hiking Backpack leaning on South-East wall!
  for (const sxOff of [2.45, 2.72]) {
    const ski = addBox(southGroup, 0.14, 2.05, 0.04, redMat, sxOff, 1.04, halfD - 0.28, ink);
    ski.rotation.x = -0.14;
    addBox(southGroup, 0.15, 0.24, 0.05, mustardMat, sxOff, 1.55, halfD - 0.34, ink);
  }
  // Forest-green hiking backpack & rolled mustard sleeping pad (South-West)
  addBox(southGroup, 0.56, 0.68, 0.34, greenMat, -2.75, 0.36, halfD - 0.58, ink);
  addBox(southGroup, 0.42, 0.26, 0.14, mustardMat, -2.75, 0.28, halfD - 0.76, ink);
  addCyl(southGroup, 0.11, 0.11, 0.56, 12, redMat, -2.75, 0.76, halfD - 0.56, ink).rotation.z = Math.PI / 2;

  // Wagon-Wheel Timber Cabin Chandelier hanging overhead
  addCyl(southGroup, 0.02, 0.02, 0.72, 8, ironMat, 0, H - 0.36, -0.35, null);
  addTorus(southGroup, 0.56, 0.055, 8, 22, pineDarkMat, 0, H - 0.76, -0.35, ink).rotation.x = Math.PI / 2;
  for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * Math.PI * 2;
    addCyl(southGroup, 0.045, 0.045, 0.16, 8, creamMat, Math.cos(ang) * 0.56, H - 0.64, -0.35 + Math.sin(ang) * 0.56, ink);
    addSphere(southGroup, 0.06, fireGoldMat, Math.cos(ang) * 0.56, H - 0.54, -0.35 + Math.sin(ang) * 0.56, null);
  }

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. LOTENG BINTANG (`house_attic_loft`)
// ============================================================================

export const FULL3D_ATTIC_LOFT_25D_PALETTE = {
  stripeLilac: 0xd6c7ec,
  stripeCream: 0xf7eef4,
  rafterOak: 0xdfa264,
  floorHoney: 0xf2b97a,
  windowFrameCream: 0xfaf2e2,
  nightIndigo: 0x5c72b8,
  nightLavender: 0xa492d4,
  moonCyan: 0xdcf8ff,
  starGlowGold: 0xfff0a4,
  starMint: 0xc2f2d8,
  beanbagLilac: 0xbda2e6,
  beanbagMint: 0x9ce2cc,
  trunkCoral: 0xeb927c,
  trunkTeal: 0x86c8ce,
  inkSepia: 0x8a5e54,
} as const;

export function computeFull3DAtticLoftBounds(floorY: number): Full3DRoomBounds {
  const width = 10.6;
  const depth = 9.4;
  const height = 4.65;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 3.92,
    minDistance: 1.5,
    maxDistance: 4.12,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.44,
  };
}

export function getFull3DAtticLoftFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'attic_vintage_trunks_nw', minX: -3.9, maxX: -2.0, minZ: -4.2, maxZ: -2.8},
    {id: 'attic_beanbag_lounge_west', minX: -4.2, maxX: -2.1, minZ: -2.4, maxZ: 0.4},
    {id: 'attic_telescope_ne', minX: 1.85, maxX: 3.65, minZ: -3.65, maxZ: -2.05},
    {id: 'attic_reading_table_east', minX: 1.95, maxX: 3.65, minZ: -1.7, maxZ: -0.1},
    {id: 'attic_south_bookshelf_zone', minX: -3.8, maxX: 3.8, minZ: 2.65, maxZ: 4.55},
  ];
}

function createLilacStripeWallTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const stripes = 8;
    const sw = W / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#d6c7ec' : '#f7eef4';
      ctx.fillRect(i * sw, 0, sw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.5, repeatY: 1, anisotropy});
}

function createStarryNightWindowTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 640;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, '#4f65ad');
    grad.addColorStop(0.45, '#7e86cc');
    grad.addColorStop(0.78, '#b5a2de');
    grad.addColorStop(1.0, '#cdb8e6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Dreamy glowing crescent moon (exact match to 2.5D plate!)
    const mx = W * 0.5;
    const my = H * 0.36;
    const glow = ctx.createRadialGradient(mx, my, 18, mx, my, 110);
    glow.addColorStop(0, 'rgba(220, 248, 255, 0.55)');
    glow.addColorStop(1, 'rgba(220, 248, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e0f8ff';
    ctx.beginPath();
    ctx.arc(mx, my, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f7cc2';
    ctx.beginPath();
    ctx.arc(mx + 22, my - 14, 46, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling pastel stars
    const rand = mulberry32(5051);
    for (let i = 0; i < 65; i++) {
      const sx = 24 + rand() * (W - 48);
      const sy = 24 + rand() * (H * 0.78);
      const sr = 2.5 + rand() * 5;
      ctx.fillStyle = i % 3 === 0 ? '#fff3b0' : '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soft lavender night clouds at bottom
    ctx.fillStyle = '#c5b0e4';
    ctx.beginPath();
    ctx.arc(120, H - 50, 120, Math.PI, 0);
    ctx.arc(340, H - 35, 140, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(0, H - 55, W, 60);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DAtticLoft(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DAtticLoftBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_ATTIC_LOFT_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_house_attic_loft', floorY, [-2.5, 2.5, -3.5, 1.5], [0, 3.4, 0]);
  const {root, addBox, addCyl, addSphere, addCone, addTorus, addSoftShadowDisc, createCelMat, trackGeo, trackTex} = ctx;

  ctx.buildSkyAndBackyard({seed: 4412, hideFenceAndBushes: true, treePositions: []});

  // Materials
  const stripeTex = trackTex(createLilacStripeWallTexture(maxAnisotropy));
  const roofStripeTex = trackTex(createLilacStripeWallTexture(maxAnisotropy));
  roofStripeTex.center.set(0.5, 0.5);
  roofStripeTex.rotation = Math.PI / 2;
  roofStripeTex.repeat.set(3.2, 1);
  const floorTex = trackTex(createCabinPlankFloorTexture(maxAnisotropy));
  const nightSkyTex = trackTex(createStarryNightWindowTexture(maxAnisotropy));
  nightSkyTex.wrapS = THREE.ClampToEdgeWrapping;
  nightSkyTex.wrapT = THREE.ClampToEdgeWrapping;

  const wallMat = createCelMat({colorHex: 0xffffff, map: stripeTex, shadowTintHex: 0xc2b2d8, flatness: 0.86});
  const roofWallMat = createCelMat({colorHex: 0xffffff, map: roofStripeTex, shadowTintHex: 0xc2b2d8, flatness: 0.86});
  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xdca066, flatness: 0.85, sunPool: true});
  const rafterMat = createCelMat({colorHex: P.rafterOak, shadowTintHex: 0xbd8248, flatness: 0.78});
  const trimCreamMat = createCelMat({colorHex: P.windowFrameCream, shadowTintHex: 0xe2d4c2, flatness: 0.88});
  const nightWindowMat = createCelMat({colorHex: 0xffffff, map: nightSkyTex, flatness: 0.96, emissiveBoost: 0.35});
  const starGoldMat = createCelMat({colorHex: P.starGlowGold, flatness: 0.96, emissiveBoost: 0.75});
  const starMintMat = createCelMat({colorHex: P.starMint, flatness: 0.94, emissiveBoost: 0.45});
  const starPinkMat = createCelMat({colorHex: 0xfad2e4, flatness: 0.94, emissiveBoost: 0.42});
  ctx.registerEmissiveLampMat(starGoldMat, 0.55, 1.0);
  const lilacMat = createCelMat({colorHex: P.beanbagLilac, shadowTintHex: 0x9b80c4, flatness: 0.84});
  const mintMat = createCelMat({colorHex: P.beanbagMint, shadowTintHex: 0x76bfa8, flatness: 0.84});
  const coralMat = createCelMat({colorHex: P.trunkCoral, shadowTintHex: 0xc9705c, flatness: 0.82});
  const tealMat = createCelMat({colorHex: P.trunkTeal, shadowTintHex: 0x62a4aa, flatness: 0.82});
  const skyBlueMat = createCelMat({colorHex: 0x96cef2, shadowTintHex: 0x72aad0, flatness: 0.84});
  const brassMat = createCelMat({colorHex: 0xf2ca64, shadowTintHex: 0xcda444, flatness: 0.8});
  const plumMat = createCelMat({colorHex: 0x6c6294, shadowTintHex: 0x4e4672, flatness: 0.76});

  // ---- A-FRAME ATTIC ARCHITECTURE (100% SEALED GABLE WALLS & PITCHED RAFTERS!) ----
  const archGroup = new THREE.Group();
  archGroup.name = 'attic_aframe_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'attic_oak_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Soft Circular Cloud & Star Rug (y >= 0.026)
  const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.65, 1.65, 0.024, 28)), trimCreamMat);
  rug.name = 'attic_star_rug';
  rug.position.set(0, 0.026, -0.3);
  archGroup.add(rug);
  addTorus(archGroup, 1.65, 0.03, 8, 32, lilacMat, 0, 0.03, -0.3, null).rotation.x = Math.PI / 2;

  // Knee walls (low vertical side walls on East & West, height 1.25m) + full-height oversized North/South gable walls!
  addBox(archGroup, 0.24, 1.45, D + 0.4, wallMat, -halfW - 0.12, 0.725, 0, null);
  addBox(archGroup, 0.24, 1.45, D + 0.4, wallMat, halfW + 0.12, 0.725, 0, null);
  addBox(archGroup, W + 0.8, H + 0.8, 0.24, wallMat, 0, (H + 0.8) / 2, -halfD - 0.12, null);
  addBox(archGroup, W + 0.8, H + 0.8, 0.24, wallMat, 0, (H + 0.8) / 2, halfD + 0.12, null);
  // Crisp cream baseboards all around
  addBox(archGroup, W, 0.2, 0.12, trimCreamMat, 0, 0.1, -halfD + 0.04, ink);
  addBox(archGroup, W, 0.2, 0.12, trimCreamMat, 0, 0.1, halfD - 0.04, ink);
  addBox(archGroup, 0.12, 0.2, D, trimCreamMat, -halfW + 0.04, 0.1, 0, ink);
  addBox(archGroup, 0.12, 0.2, D, trimCreamMat, halfW - 0.04, 0.1, 0, ink);

  // Sloped A-Frame Roof Panels descending cleanly from central ridge (0, H) to knee wall tops (±halfW, 1.35)
  const roofDx = halfW + 0.35;
  const roofDy = H - 1.24;
  const slopeLen = Math.hypot(roofDx, roofDy) + 0.55;
  const slopeAngle = Math.atan2(roofDy, roofDx); // ~0.55 rad
  const roofL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(slopeLen, 0.2, D + 0.6)), roofWallMat);
  roofL.position.set(-halfW / 2 - 0.08, (H + 1.26) / 2, 0);
  roofL.rotation.z = slopeAngle;
  archGroup.add(roofL);
  const roofR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(slopeLen, 0.2, D + 0.6)), roofWallMat);
  roofR.position.set(halfW / 2 + 0.08, (H + 1.26) / 2, 0);
  roofR.rotation.z = -slopeAngle;
  archGroup.add(roofR);

  // Continuous horizontal oak knee-wall cap beams so every sloped rafter seats cleanly!
  addBox(archGroup, 0.26, 0.22, D + 0.2, rafterMat, -halfW + 0.05, 1.38, 0, ink);
  addBox(archGroup, 0.26, 0.22, D + 0.2, rafterMat, halfW - 0.05, 1.38, 0, ink);

  // Heavy Central Honey-Oak Ridge Beam + 4 Pairs of Sloped Attic Rafters seated flush into knee-wall cap beams!
  addBox(archGroup, 0.36, 0.34, D + 0.2, rafterMat, 0, H - 0.14, 0, ink);
  for (const rz of [-3.5, -1.15, 1.25, 3.6]) {
    const bL = addBox(archGroup, slopeLen + 0.05, 0.24, 0.24, rafterMat, -halfW / 2 - 0.02, (H + 1.18) / 2, rz, ink);
    bL.rotation.z = slopeAngle;
    const bR = addBox(archGroup, slopeLen + 0.05, 0.24, 0.24, rafterMat, halfW / 2 + 0.02, (H + 1.18) / 2, rz, ink);
    bR.rotation.z = -slopeAngle;
  }

  // ---- ARCHED STARRY-NIGHT WINDOW, GLOWING STARS & FAIRY LIGHT GARLANDS (NORTH GABLE) ----
  const winGroup = new THREE.Group();
  winGroup.name = 'attic_starry_window_and_lights';
  root.add(winGroup);

  const wz = -halfD + 0.06;
  // Single unified Arched Starry Sky Backdrop with normalized [0..1] UVs -> ONE glowing crescent moon!
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.99, 0.88);
  archShape.lineTo(0.99, 0.88);
  archShape.lineTo(0.99, 2.54);
  archShape.absarc(0, 2.54, 0.99, 0, Math.PI, false);
  archShape.lineTo(-0.99, 0.88);
  const archGeo = trackGeo(new THREE.ShapeGeometry(archShape, 32));
  const posAttr = archGeo.attributes.position;
  const uvAttr = archGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    uvAttr.setXY(i, (px + 0.99) / 1.98, (py - 0.88) / 2.65);
  }
  uvAttr.needsUpdate = true;
  const archSkyMesh = new THREE.Mesh(archGeo, nightWindowMat);
  archSkyMesh.position.set(0, 0, wz + 0.02);
  winGroup.add(archSkyMesh);
  // Sculpted cream arched casing + inner crescent mullion ring & spokes
  addBox(winGroup, 2.28, 0.18, 0.18, trimCreamMat, 0, 0.88, wz + 0.05, ink);
  addBox(winGroup, 0.18, 1.74, 0.18, trimCreamMat, -1.04, 1.74, wz + 0.05, ink);
  addBox(winGroup, 0.18, 1.74, 0.18, trimCreamMat, 1.04, 1.74, wz + 0.05, ink);
  const outerArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.04, 0.11, 10, 26, Math.PI)), trimCreamMat);
  outerArch.position.set(0, 2.56, wz + 0.05);
  winGroup.add(outerArch);
  ctx.addInkEdges(outerArch, ink, 30, 0.65);
  const innerArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.055, 8, 22, Math.PI)), trimCreamMat);
  innerArch.position.set(0, 2.48, wz + 0.07);
  winGroup.add(innerArch);
  // Vertical side mullions & sunburst top spokes
  addBox(winGroup, 0.09, 1.56, 0.1, trimCreamMat, -0.62, 1.7, wz + 0.07, ink);
  addBox(winGroup, 0.09, 1.56, 0.1, trimCreamMat, 0.62, 1.7, wz + 0.07, ink);
  addBox(winGroup, 0.42, 0.07, 0.1, trimCreamMat, -0.82, 1.72, wz + 0.07, ink);
  addBox(winGroup, 0.42, 0.07, 0.1, trimCreamMat, 0.82, 1.72, wz + 0.07, ink);
  for (const ang of [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]) {
    const spoke = addBox(winGroup, 0.07, 0.44, 0.09, trimCreamMat, Math.cos(ang) * 0.82, 2.52 + Math.sin(ang) * 0.82, wz + 0.07, ink);
    spoke.rotation.z = ang - Math.PI / 2;
  }

  // Glowing Pastel Star Stickers flanking the Arched Window
  const starSpecs: Array<[number, number, number, THREE.Material]> = [
    [-2.15, 2.05, 0.16, starPinkMat],
    [-1.65, 2.45, 0.1, lilacMat],
    [-1.85, 1.62, 0.14, starMintMat],
    [-2.65, 1.78, 0.1, starGoldMat],
    [1.82, 2.24, 0.12, starGoldMat],
    [2.05, 1.75, 0.16, starMintMat],
    [2.58, 1.96, 0.11, starPinkMat],
    [2.42, 1.48, 0.09, starGoldMat],
  ];
  for (const [sx, sy, sr, sm] of starSpecs) {
    addSphere(winGroup, sr, sm, sx, sy, wz + 0.04, ink, [1.0, 1.0, 0.35]);
  }

  // Draped Golden Fairy Light String Garlands across the rafters!
  const addFairyStrand = (x1: number, y1: number, x2: number, y2: number, z: number, bulbs: number) => {
    for (let i = 0; i <= bulbs; i++) {
      const t = i / bulbs;
      const bx = x1 + (x2 - x1) * t;
      const sag = Math.sin(t * Math.PI) * 0.38;
      const by = y1 + (y2 - y1) * t - sag;
      addSphere(winGroup, 0.058, starGoldMat, bx, by, z, ink);
    }
  };
  addFairyStrand(-3.8, 2.2, -0.2, H - 0.35, -halfD + 0.38, 9);
  addFairyStrand(0.2, H - 0.35, 3.8, 2.2, -halfD + 0.38, 9);
  addFairyStrand(-4.2, 2.0, -0.3, H - 0.42, -1.15, 8);
  addFairyStrand(0.3, H - 0.42, 4.2, 2.0, -1.15, 8);

  // ---- ABUNDANT ATTIC LOFT 3D OBJECTS (BEANBAGS, VINTAGE TRUNKS, TELESCOPE, BOOKS, PLUSHIES) ----
  const propsGroup = new THREE.Group();
  propsGroup.name = 'attic_cozy_props_3d';
  root.add(propsGroup);

  // 1. Stacked Vintage Travel Trunks / Antique Suitcases + Star-Jar Lamp & Camera (North-West!)
  const vx = -2.85;
  const vz = -3.45;
  addSoftShadowDisc(propsGroup, vx, vz, 0.82, 0.62);
  addBox(propsGroup, 1.24, 0.56, 0.72, coralMat, vx, 0.28, vz, ink);
  addBox(propsGroup, 0.1, 0.58, 0.75, brassMat, vx - 0.36, 0.28, vz, ink);
  addBox(propsGroup, 0.1, 0.58, 0.75, brassMat, vx + 0.36, 0.28, vz, ink);
  // Second tilted teal antique suitcase stacked on top
  const topTrunk = new THREE.Group();
  topTrunk.position.set(vx + 0.06, 0.74, vz);
  topTrunk.rotation.y = 0.18;
  addBox(topTrunk, 0.92, 0.34, 0.54, tealMat, 0, 0, 0, ink);
  addBox(topTrunk, 0.08, 0.36, 0.57, rafterMat, -0.26, 0, 0, ink);
  addBox(topTrunk, 0.08, 0.36, 0.57, rafterMat, 0.26, 0, 0, ink);
  addBox(topTrunk, 0.22, 0.06, 0.06, brassMat, 0, 0, 0.3, ink);
  propsGroup.add(topTrunk);
  // Glowing glass star-jar fairy lamp & retro camera on top of suitcase!
  addCyl(propsGroup, 0.12, 0.12, 0.26, 12, starGoldMat, vx - 0.16, 1.04, vz + 0.04, ink);
  addCyl(propsGroup, 0.1, 0.1, 0.05, 12, rafterMat, vx - 0.16, 1.18, vz + 0.04, ink);
  addBox(propsGroup, 0.24, 0.17, 0.14, plumMat, vx + 0.26, 1.0, vz + 0.04, ink);
  addCyl(propsGroup, 0.055, 0.055, 0.07, 12, trimCreamMat, vx + 0.26, 1.0, vz + 0.12, ink).rotation.x = Math.PI / 2;

  // 2. Twin Plush Beanbag Lounge Chairs + Fluffy Teddy Bear & Star Pillow (West mid!)
  const bbx = -3.05;
  const bbz = -1.35;
  addSoftShadowDisc(propsGroup, bbx, bbz, 0.85, 0.85);
  addSphere(propsGroup, 0.72, lilacMat, bbx, 0.44, bbz, ink, [1.08, 0.68, 1.08]);
  addSphere(propsGroup, 0.52, lilacMat, bbx - 0.22, 0.72, bbz - 0.18, ink, [0.95, 0.9, 0.9]);
  // Second Mint Beanbag right beside it
  addSoftShadowDisc(propsGroup, -3.45, 0.05, 0.68, 0.68);
  addSphere(propsGroup, 0.58, mintMat, -3.45, 0.36, 0.05, ink, [1.05, 0.66, 1.05]);
  // Adorable Teddy Bear plushie sitting on the lilac beanbag!
  addSphere(propsGroup, 0.16, rafterMat, bbx + 0.08, 0.88, bbz + 0.06, ink, [0.95, 1.1, 0.9]);
  addSphere(propsGroup, 0.14, rafterMat, bbx + 0.08, 1.1, bbz + 0.08, ink);
  addSphere(propsGroup, 0.048, rafterMat, bbx - 0.04, 1.22, bbz + 0.08, ink);
  addSphere(propsGroup, 0.048, rafterMat, bbx + 0.2, 1.22, bbz + 0.08, ink);
  addSphere(propsGroup, 0.06, trimCreamMat, bbx + 0.08, 1.07, bbz + 0.19, ink);
  // Star-shaped yellow pillow on mint beanbag
  addSphere(propsGroup, 0.22, starGoldMat, -3.35, 0.74, 0.05, ink, [1.1, 1.05, 0.45]);

  // 3. Tall Stargazing Refractor Telescope on Wooden Tripod + Celestial Globe (North-East!)
  const telX = 2.65;
  const telZ = -2.85;
  addSoftShadowDisc(propsGroup, telX, telZ, 0.58, 0.58);
  for (let l = 0; l < 3; l++) {
    const ang = (l / 3) * Math.PI * 2 + 0.3;
    const leg = addCyl(propsGroup, 0.028, 0.024, 1.48, 8, rafterMat, telX + Math.cos(ang) * 0.24, 0.72, telZ + Math.sin(ang) * 0.24, ink);
    leg.rotation.z = Math.cos(ang) * 0.28;
    leg.rotation.x = -Math.sin(ang) * 0.28;
  }
  const tube = addCyl(propsGroup, 0.11, 0.075, 1.22, 14, skyBlueMat, telX, 1.62, telZ, ink);
  tube.rotation.x = -0.62;
  tube.rotation.z = 0.28;
  const lensCap = addCyl(propsGroup, 0.125, 0.125, 0.12, 14, brassMat, telX - 0.16, 1.98, telZ - 0.3, ink);
  lensCap.rotation.x = -0.62;
  lensCap.rotation.z = 0.28;

  // 4. Round Starry Reading Table with Open Storybook, Pencil Cup, Moon Lamp & Globe (East mid!)
  const rtx = 2.75;
  const rtz = -0.9;
  addSoftShadowDisc(propsGroup, rtx, rtz, 0.72, 0.72);
  addCyl(propsGroup, 0.62, 0.6, 0.08, 18, trimCreamMat, rtx, 0.52, rtz, ink);
  for (let l = 0; l < 3; l++) {
    const ang = (l / 3) * Math.PI * 2;
    addCyl(propsGroup, 0.036, 0.03, 0.5, 8, rafterMat, rtx + Math.cos(ang) * 0.36, 0.25, rtz + Math.sin(ang) * 0.36, ink);
  }
  // Open illustrated storybook
  addBox(propsGroup, 0.38, 0.04, 0.28, skyBlueMat, rtx - 0.12, 0.58, rtz + 0.12, ink);
  addBox(propsGroup, 0.34, 0.045, 0.24, trimCreamMat, rtx - 0.12, 0.59, rtz + 0.12, ink);
  // Pastel Celestial Globe on brass stand
  addCyl(propsGroup, 0.09, 0.11, 0.06, 12, brassMat, rtx + 0.22, 0.59, rtz - 0.14, ink);
  addSphere(propsGroup, 0.16, plumMat, rtx + 0.22, 0.8, rtz - 0.14, ink);
  addTorus(propsGroup, 0.2, 0.016, 8, 18, brassMat, rtx + 0.22, 0.8, rtz - 0.14, null).rotation.z = 0.4;
  // Pencil jar with colorful pastel pencils & glowing moon nightlight
  addCyl(propsGroup, 0.055, 0.05, 0.14, 10, coralMat, rtx - 0.26, 0.63, rtz - 0.2, ink);
  addCyl(propsGroup, 0.012, 0.012, 0.22, 6, starGoldMat, rtx - 0.28, 0.7, rtz - 0.2, null).rotation.z = 0.18;
  addCyl(propsGroup, 0.012, 0.012, 0.22, 6, mintMat, rtx - 0.24, 0.7, rtz - 0.19, null).rotation.z = -0.15;
  addSphere(propsGroup, 0.1, starGoldMat, rtx + 0.2, 0.66, rtz + 0.24, ink);

  // Hanging Solar System Planet Mobile from the central ridge beam!
  const mobileY = H - 1.15;
  addCyl(propsGroup, 0.012, 0.012, 0.9, 6, brassMat, 0, H - 0.65, -0.3, null);
  addCyl(propsGroup, 0.016, 0.016, 1.35, 8, brassMat, 0, mobileY, -0.3, null).rotation.z = Math.PI / 2;
  addSphere(propsGroup, 0.14, starGoldMat, 0, mobileY - 0.22, -0.3, ink); // Sun
  addSphere(propsGroup, 0.1, coralMat, -0.52, mobileY - 0.34, -0.3, ink); // Saturn
  addTorus(propsGroup, 0.16, 0.018, 6, 16, brassMat, -0.52, mobileY - 0.34, -0.3, null).rotation.x = 1.2;
  addSphere(propsGroup, 0.09, skyBlueMat, 0.54, mobileY - 0.28, -0.3, ink); // Neptune

  // 5. Star-Gazer Sketching Easel & Stack of Astronomy Books (East-Front corner!)
  const ex = 2.95;
  const ez = 1.15;
  addSoftShadowDisc(propsGroup, ex, ez, 0.52, 0.52);
  addCyl(propsGroup, 0.024, 0.024, 1.38, 8, rafterMat, ex - 0.24, 0.68, ez, ink).rotation.z = -0.14;
  addCyl(propsGroup, 0.024, 0.024, 1.38, 8, rafterMat, ex + 0.24, 0.68, ez, ink).rotation.z = 0.14;
  addCyl(propsGroup, 0.024, 0.024, 1.34, 8, rafterMat, ex, 0.66, ez + 0.34, ink).rotation.x = 0.24;
  addBox(propsGroup, 0.66, 0.05, 0.08, rafterMat, ex, 0.64, ez - 0.06, ink);
  addBox(propsGroup, 0.58, 0.66, 0.04, trimCreamMat, ex, 0.98, ez - 0.04, ink);
  addBox(propsGroup, 0.48, 0.54, 0.045, plumMat, ex, 0.98, ez - 0.05, null);
  addSphere(propsGroup, 0.065, starGoldMat, ex - 0.08, 1.08, ez - 0.075, null);
  addSphere(propsGroup, 0.045, starMintMat, ex + 0.11, 0.92, ez - 0.075, null);
  // Stack of oversized bedtime picture books & glowing brass lantern beside the trunks
  const bkCols = [coralMat, skyBlueMat, lilacMat, mintMat, starGoldMat];
  for (let b = 0; b < 5; b++) {
    const bk = addBox(propsGroup, 0.44 - b * 0.02, 0.08, 0.32 - b * 0.01, bkCols[b], -2.05, 0.045 + b * 0.082, -2.55, ink);
    bk.rotation.y = (b % 2 === 0 ? 1 : -1) * 0.14;
  }
  addCyl(propsGroup, 0.11, 0.12, 0.05, 10, brassMat, -2.05, 0.48, -2.55, ink);
  addCyl(propsGroup, 0.085, 0.085, 0.2, 10, starGoldMat, -2.05, 0.6, -2.55, ink);
  addCone(propsGroup, 0.11, 0.09, 10, brassMat, -2.05, 0.74, -2.55, ink);

  // ---- SOUTH GABLE ZONE (BALIK POV: OPEN ATTIC BOOKSHELF, VINYL PLAYER, ROCKET & FLOOR PILLOWS) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'attic_south_hobby_zone';
  root.add(southGroup);

  const sbx = -0.15;
  const sbz = halfD - 0.58;
  addSoftShadowDisc(southGroup, sbx, sbz, 1.48, 0.56);
  // Open-front cabinet frame (thin back on +Z side, open shelves facing -Z!)
  addBox(southGroup, 2.48, 1.42, 0.06, trimCreamMat, sbx, 0.71, sbz + 0.3, ink);
  addBox(southGroup, 0.08, 1.42, 0.58, trimCreamMat, sbx - 1.2, 0.71, sbz + 0.04, ink);
  addBox(southGroup, 0.08, 1.42, 0.58, trimCreamMat, sbx + 1.2, 0.71, sbz + 0.04, ink);
  addBox(southGroup, 0.06, 1.36, 0.52, trimCreamMat, sbx - 0.4, 0.71, sbz + 0.04, ink);
  addBox(southGroup, 0.06, 1.36, 0.52, trimCreamMat, sbx + 0.4, 0.71, sbz + 0.04, ink);
  addBox(southGroup, 2.52, 0.08, 0.62, rafterMat, sbx, 1.44, sbz + 0.04, ink);
  addBox(southGroup, 2.38, 0.06, 0.54, rafterMat, sbx, 0.76, sbz + 0.04, ink);
  addBox(southGroup, 2.38, 0.08, 0.56, rafterMat, sbx, 0.06, sbz + 0.04, ink);

  // Open cubby contents (colorful woven storage baskets, stacked comics, wooden toy plane!)
  const bCols = [lilacMat, mintMat, coralMat, skyBlueMat, starGoldMat];
  // Bottom row: 3 pastel woven toy bins with brass handles
  for (let c = 0; c < 3; c++) {
    const cx = sbx - 0.8 + c * 0.8;
    addBox(southGroup, 0.64, 0.46, 0.44, bCols[c], cx, 0.34, sbz + 0.02, ink);
    addBox(southGroup, 0.16, 0.05, 0.05, brassMat, cx, 0.42, sbz - 0.21, ink);
  }
  // Middle row left: colorful upright storybooks
  for (let i = 0; i < 6; i++) {
    addBox(southGroup, 0.08, 0.34 + (i % 2) * 0.06, 0.24, bCols[i % bCols.length], sbx - 1.04 + i * 0.1, 0.98, sbz + 0.02, ink);
  }
  // Middle row center: wooden vintage toy biplane!
  addBox(southGroup, 0.42, 0.1, 0.12, coralMat, sbx, 0.92, sbz, ink);
  addBox(southGroup, 0.14, 0.03, 0.44, starGoldMat, sbx, 0.98, sbz, ink);
  addBox(southGroup, 0.04, 0.14, 0.14, skyBlueMat, sbx + 0.18, 0.96, sbz, ink);
  // Middle row right: stacked board game boxes & piggy bank
  addBox(southGroup, 0.56, 0.12, 0.36, skyBlueMat, sbx + 0.8, 0.86, sbz + 0.02, ink);
  addBox(southGroup, 0.5, 0.11, 0.32, lilacMat, sbx + 0.8, 0.98, sbz + 0.02, ink);
  addSphere(southGroup, 0.11, coralMat, sbx + 0.8, 1.15, sbz, ink, [1.2, 0.95, 0.95]);

  // Top of cabinet: Vinyl record player, toy rocket ship with fins, stacked books & potted plant!
  addBox(southGroup, 0.58, 0.14, 0.42, coralMat, sbx - 0.72, 1.55, sbz, ink);
  addCyl(southGroup, 0.16, 0.16, 0.025, 16, plumMat, sbx - 0.76, 1.63, sbz, ink);
  addCyl(southGroup, 0.05, 0.05, 0.03, 12, starGoldMat, sbx - 0.76, 1.64, sbz, null);
  addBox(southGroup, 0.24, 0.025, 0.025, brassMat, sbx - 0.54, 1.65, sbz - 0.06, ink);
  // Cute Toy Rocket Ship with 3 fins!
  addCyl(southGroup, 0.09, 0.12, 0.36, 12, trimCreamMat, sbx + 0.06, 1.67, sbz, ink);
  addCone(southGroup, 0.1, 0.2, 12, coralMat, sbx + 0.06, 1.95, sbz, ink);
  addSphere(southGroup, 0.048, skyBlueMat, sbx + 0.06, 1.71, sbz - 0.09, ink);
  addBox(southGroup, 0.08, 0.16, 0.03, coralMat, sbx - 0.06, 1.56, sbz, ink);
  addBox(southGroup, 0.08, 0.16, 0.03, coralMat, sbx + 0.18, 1.56, sbz, ink);
  // Colorful stacked books & potted trailing plant on right of cabinet
  for (let i = 0; i < 5; i++) {
    addBox(southGroup, 0.09, 0.32 + (i % 2) * 0.06, 0.24, bCols[i], sbx + 0.44 + i * 0.11, 1.65, sbz, ink);
  }
  addCyl(southGroup, 0.13, 0.1, 0.18, 10, coralMat, sbx + 1.06, 1.58, sbz, ink);
  addSphere(southGroup, 0.15, mintMat, sbx + 1.06, 1.76, sbz, ink, [1.1, 0.9, 1.0]);
  addSphere(southGroup, 0.09, mintMat, sbx + 1.18, 1.66, sbz - 0.08, ink);
  addSphere(southGroup, 0.08, mintMat, sbx + 1.2, 1.54, sbz - 0.12, ink);

  // Framed constellation poster & crescent moon art above south cabinet
  addBox(southGroup, 1.38, 0.96, 0.06, plumMat, sbx, 2.52, halfD - 0.1, ink);
  addBox(southGroup, 1.48, 1.06, 0.04, rafterMat, sbx, 2.52, halfD - 0.08, ink);
  addSphere(southGroup, 0.08, starGoldMat, sbx - 0.28, 2.66, halfD - 0.14, null);
  addSphere(southGroup, 0.06, starMintMat, sbx + 0.22, 2.48, halfD - 0.14, null);
  addSphere(southGroup, 0.07, trimCreamMat, sbx + 0.02, 2.74, halfD - 0.14, null);

  // Cozy floor cushion piles left & right + Plush Bunny sitting on the right cushion!
  addSoftShadowDisc(southGroup, -2.35, halfD - 1.0, 0.65, 0.6);
  addSphere(southGroup, 0.44, coralMat, -2.35, 0.22, halfD - 1.0, ink, [1.2, 0.45, 1.1]);
  addSphere(southGroup, 0.38, starGoldMat, -2.35, 0.48, halfD - 1.0, ink, [1.1, 0.42, 1.05]);
  addSoftShadowDisc(southGroup, 2.3, halfD - 1.0, 0.65, 0.6);
  addSphere(southGroup, 0.44, skyBlueMat, 2.3, 0.22, halfD - 1.0, ink, [1.2, 0.45, 1.1]);
  addSphere(southGroup, 0.15, trimCreamMat, 2.3, 0.56, halfD - 1.0, ink, [0.95, 1.15, 0.95]);
  addSphere(southGroup, 0.12, trimCreamMat, 2.3, 0.78, halfD - 1.0, ink);
  addSphere(southGroup, 0.036, trimCreamMat, 2.24, 0.98, halfD - 1.0, ink, [0.9, 2.4, 0.8]);
  addSphere(southGroup, 0.036, trimCreamMat, 2.36, 0.98, halfD - 1.0, ink, [0.9, 2.4, 0.8]);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 3. RUMAH PANGGUNG PANTAI (`house_beach_bungalow`)
// ============================================================================

export const FULL3D_BEACH_BUNGALOW_25D_PALETTE = {
  wallStripeBlue: 0xc2e6f5,
  wallStripeWhite: 0xfefcf6,
  trimSkyBlue: 0xaad8ee,
  driftwoodFloor: 0xe6d4be,
  driftwoodBeam: 0xd0b090,
  oceanTurquoise: 0x62d8ea,
  oceanFoam: 0xe8fbff,
  sandCream: 0xfbe7b4,
  linenWhite: 0xfffcf4,
  coralAccent: 0xf49680,
  sunYellow: 0xfce07a,
  palmGreen: 0x8ad27e,
  inkSepia: 0x6d7d8c,
} as const;

export function computeFull3DBeachBungalowBounds(floorY: number): Full3DRoomBounds {
  const width = 11.2;
  const depth = 9.6;
  const height = 4.35;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 4.05,
    minDistance: 1.5,
    maxDistance: 4.22,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.44,
  };
}

export function getFull3DBeachBungalowFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'bungalow_maritime_chest_nw', minX: -4.45, maxX: -2.85, minZ: -4.3, maxZ: -2.9},
    {id: 'bungalow_linen_sofa_west', minX: -4.75, maxX: -2.3, minZ: -2.55, maxZ: -0.6},
    {id: 'bungalow_coastal_table_east', minX: 2.25, maxX: 4.0, minZ: -2.15, maxZ: -0.45},
    {id: 'bungalow_palm_and_lantern_ne', minX: 3.0, maxX: 4.55, minZ: -4.25, maxZ: -2.75},
    {id: 'bungalow_south_sideboard_zone', minX: -3.8, maxX: 3.8, minZ: 2.65, maxZ: 4.6},
  ];
}

function createCoastalStripeTexture(anisotropy: number, repeatX = 3.5): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const stripes = 8;
    const sw = W / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#c2e6f5' : '#fefcf6';
      ctx.fillRect(i * sw, 0, sw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY: 1, anisotropy});
}

function createDriftwoodPlankTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e6d4be';
    ctx.fillRect(0, 0, W, H);
    const cols = 8;
    const colW = W / cols;
    const rand = mulberry32(3119);
    for (let c = 0; c < cols; c++) {
      const d = (rand() - 0.5) * 10;
      ctx.fillStyle = `rgb(${Math.round(230 + d)}, ${Math.round(212 + d)}, ${Math.round(190 + d)})`;
      ctx.fillRect(c * colW + 2, 0, colW - 4, H);
      ctx.fillStyle = '#c4ae96';
      ctx.fillRect(c * colW, 0, 2, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.5, repeatY: 2, anisotropy});
}

function createBungalowOceanTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.0, '#4bc6e2');
    grad.addColorStop(0.55, '#72e0ee');
    grad.addColorStop(0.86, '#a4eef6');
    grad.addColorStop(1.0, '#ffffff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    const rand = mulberry32(7211);
    for (let i = 0; i < 42; i++) {
      ctx.fillRect(rand() * W, 30 + rand() * (H - 50), 22 + rand() * 54, 4);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3, repeatY: 1, anisotropy});
}

export function buildFull3DBeachBungalow(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DBeachBungalowBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_BEACH_BUNGALOW_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_house_beach_bungalow', floorY, [-3.6, 3.6, -3.5, 1.5], [0, 3.2, 0]);
  const {root, addBox, addCyl, addSphere, addCone, addTorus, addSoftShadowDisc, createCelMat, trackGeo, trackMat, trackTex} = ctx;

  // Open turquoise ocean sky dome (sink default green backyard lawn far below ocean!)
  ctx.buildSkyAndBackyard({seed: 2917, hideFenceAndBushes: true, treePositions: []});
  const bgGarden = root.getObjectByName('backyard_garden_3d');
  if (bgGarden) bgGarden.position.y = -4.2;

  // Materials — uniform ~0.36m stripe pitch on EVERY wall segment (zero moiré!)
  const stripeFullTex = trackTex(createCoastalStripeTexture(maxAnisotropy, 3.8));
  const stripeMidTex = trackTex(createCoastalStripeTexture(maxAnisotropy, 1.35));
  const stripeSmallTex = trackTex(createCoastalStripeTexture(maxAnisotropy, 0.48));
  const stripePillarTex = trackTex(createCoastalStripeTexture(maxAnisotropy, 0.24));
  const floorTex = trackTex(createDriftwoodPlankTexture(maxAnisotropy));
  const oceanTex = trackTex(createBungalowOceanTexture(maxAnisotropy));
  const glassSheenTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const wallMat = createCelMat({colorHex: 0xffffff, map: stripeFullTex, shadowTintHex: 0xb2d4e4, flatness: 0.88});
  const wallMidMat = createCelMat({colorHex: 0xffffff, map: stripeMidTex, shadowTintHex: 0xb2d4e4, flatness: 0.88});
  const wallSmallMat = createCelMat({colorHex: 0xffffff, map: stripeSmallTex, shadowTintHex: 0xb2d4e4, flatness: 0.88});
  const wallPillarMat = createCelMat({colorHex: 0xffffff, map: stripePillarTex, shadowTintHex: 0xb2d4e4, flatness: 0.88});
  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xc8b298, flatness: 0.86, sunPool: true});
  const trimBlueMat = createCelMat({colorHex: P.trimSkyBlue, shadowTintHex: 0x86b8d2, flatness: 0.84});
  const driftwoodMat = createCelMat({colorHex: P.driftwoodBeam, shadowTintHex: 0xb09070, flatness: 0.8});
  const deckWoodMat = createCelMat({colorHex: 0xf4d8a6, shadowTintHex: 0xd6b482, flatness: 0.84, isOutdoor: true});
  const oceanMat = createCelMat({colorHex: 0xffffff, map: oceanTex, flatness: 0.92, isOutdoor: true});
  const sandMat = createCelMat({colorHex: P.sandCream, shadowTintHex: 0xe2c892, flatness: 0.88, isOutdoor: true});
  const linenMat = createCelMat({colorHex: P.linenWhite, shadowTintHex: 0xe2dfd4, flatness: 0.88});
  const coralMat = createCelMat({colorHex: P.coralAccent, shadowTintHex: 0xd47662, flatness: 0.84});
  const sunYellowMat = createCelMat({colorHex: P.sunYellow, shadowTintHex: 0xdcbd5c, flatness: 0.86});
  const tealMat = createCelMat({colorHex: 0x6ecad6, shadowTintHex: 0x4ea8b6, flatness: 0.84});
  const palmMat = createCelMat({colorHex: P.palmGreen, shadowTintHex: 0x68b062, flatness: 0.84, isOutdoor: true});
  const juteMat = createCelMat({colorHex: 0xe6cda0, shadowTintHex: 0xcab082, flatness: 0.88});
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassSheenTex,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // ---- COASTAL BUNGALOW ARCHITECTURE ----
  const archGroup = new THREE.Group();
  archGroup.name = 'bungalow_coastal_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'bungalow_driftwood_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Round braided Jute & Sky-Blue Nautical Rug (y >= 0.026)
  const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.68, 1.68, 0.024, 28)), juteMat);
  rug.name = 'bungalow_jute_rug';
  rug.position.set(0, 0.026, -0.32);
  archGroup.add(rug);
  addTorus(archGroup, 1.68, 0.032, 8, 32, trimBlueMat, 0, 0.03, -0.32, null).rotation.x = Math.PI / 2;
  addTorus(archGroup, 1.24, 0.026, 8, 28, linenMat, 0, 0.03, -0.32, null).rotation.x = Math.PI / 2;

  // Exposed Driftwood Ceiling & Crossbeams (exact 2.5D plate match!)
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W + 0.5, D + 0.5)), driftwoodMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, 0);
  archGroup.add(ceiling);
  for (const bx of [-2.4, 2.4]) {
    addBox(archGroup, 0.26, 0.26, D, driftwoodMat, bx, H - 0.14, 0, ink);
  }
  for (const bz of [-2.6, 0.2, 2.8]) {
    addBox(archGroup, W, 0.22, 0.24, driftwoodMat, 0, H - 0.12, bz, ink);
  }

  // Hanging Seashell Wind-Chime Chandelier right in the center-front (exact 2.5D plate signature!)
  const chimeGroup = new THREE.Group();
  chimeGroup.name = 'bungalow_seashell_chime';
  root.add(chimeGroup);
  addCyl(chimeGroup, 0.016, 0.016, 0.62, 8, driftwoodMat, 0, H - 0.32, -2.55, null);
  addTorus(chimeGroup, 0.32, 0.032, 8, 20, driftwoodMat, 0, H - 0.68, -2.55, ink).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const sx = Math.cos(ang) * 0.28;
    const sz = -2.55 + Math.sin(ang) * 0.28;
    addCyl(chimeGroup, 0.008, 0.008, 0.55, 6, linenMat, sx, H - 0.96, sz, null);
    addSphere(chimeGroup, 0.055, i % 2 === 0 ? linenMat : coralMat, sx, H - 0.88, sz, ink, [1.0, 1.25, 0.55]);
    addSphere(chimeGroup, 0.06, i % 2 === 0 ? sunYellowMat : trimBlueMat, sx, H - 1.18, sz, ink, [1.1, 1.2, 0.55]);
  }

  // North Wall: Wide Open Central French Doors (-1.5 .. +1.5) flanked by Twin Coastal Windows (-4.3..-2.1 & +2.1..+4.3)
  addBox(archGroup, 1.35, H, 0.24, wallSmallMat, -halfW + 0.675, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 0.68, H, 0.24, wallPillarMat, -1.8, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 0.68, H, 0.24, wallPillarMat, 1.8, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 1.35, H, 0.24, wallSmallMat, halfW - 0.675, H / 2, -halfD - 0.12, null);
  addBox(archGroup, W, 1.12, 0.24, wallMat, 0, H - 0.56, -halfD - 0.12, null);
  addBox(archGroup, 4.15, 1.18, 0.24, wallMidMat, -3.55, 0.59, -halfD - 0.12, null);
  addBox(archGroup, 4.15, 1.18, 0.24, wallMidMat, 3.55, 0.59, -halfD - 0.12, null);
  // Crisp sky-blue baseboards & door casing
  addBox(archGroup, 4.15, 0.16, 0.12, trimBlueMat, -3.55, 0.08, -halfD + 0.04, ink);
  addBox(archGroup, 4.15, 0.16, 0.12, trimBlueMat, 3.55, 0.08, -halfD + 0.04, ink);
  addBox(archGroup, 3.16, 0.16, 0.22, trimBlueMat, 0, 3.24, -halfD + 0.04, ink);

  // Open Double Sky-Blue French Cottage Doors swinging gracefully inward!
  const buildFrenchDoorLeaf = (hingeX: number, dir: 1 | -1) => {
    const dg = new THREE.Group();
    dg.position.set(hingeX, 0, -halfD + 0.05);
    dg.rotation.y = dir * 1.15;
    addBox(dg, 1.32, 0.55, 0.08, trimBlueMat, dir * 0.66, 0.28, 0, ink);
    addBox(dg, 0.12, 3.14, 0.09, trimBlueMat, dir * 0.06, 1.57, 0, ink);
    addBox(dg, 0.12, 3.14, 0.09, trimBlueMat, dir * 1.26, 1.57, 0, ink);
    addBox(dg, 1.32, 0.14, 0.09, trimBlueMat, dir * 0.66, 3.08, 0, ink);
    // 2x4 grid panes
    addBox(dg, 0.06, 2.52, 0.07, trimBlueMat, dir * 0.66, 1.82, 0, ink);
    for (const my of [1.18, 1.82, 2.46]) {
      addBox(dg, 1.18, 0.06, 0.07, trimBlueMat, dir * 0.66, my, 0, ink);
    }
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.12, 2.46)), glassMat);
    pane.position.set(dir * 0.66, 1.82, 0);
    dg.add(pane);
    // Brass door knobs on both sides
    addSphere(dg, 0.06, sunYellowMat, dir * 1.14, 1.38, 0.08, ink);
    addSphere(dg, 0.06, sunYellowMat, dir * 1.14, 1.38, -0.08, ink);
    archGroup.add(dg);
  };
  buildFrenchDoorLeaf(-1.46, 1);
  buildFrenchDoorLeaf(1.46, -1);

  // Coastal window helper (sky-blue frame + white sunlit sill)
  const buildCoastalWindow = (wx: number, wy: number, wz: number, winW: number, winH: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    addBox(wg, winW + 0.24, 0.14, 0.2, trimBlueMat, 0, winH / 2 + 0.05, 0.04, ink);
    addBox(wg, winW + 0.3, 0.15, 0.24, trimBlueMat, 0, -winH / 2 - 0.05, 0.06, ink);
    addBox(wg, 0.14, winH + 0.1, 0.2, trimBlueMat, -winW / 2 - 0.05, 0, 0.04, ink);
    addBox(wg, 0.14, winH + 0.1, 0.2, trimBlueMat, winW / 2 + 0.05, 0, 0.04, ink);
    addBox(wg, 0.06, winH, 0.1, trimBlueMat, 0, 0, 0.04, ink);
    addBox(wg, winW, 0.06, 0.1, trimBlueMat, 0, 0.15, 0.04, ink);
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(winW, winH)), glassMat);
    wg.add(pane);
    archGroup.add(wg);
  };
  buildCoastalWindow(-3.2, 2.22, -halfD, 2.15, 2.02, 0);
  buildCoastalWindow(3.2, 2.22, -halfD, 2.15, 2.02, 0);

  // East & West Walls with wide coastal sea-view windows (uniform stripe pitch!)
  for (const side of [-1, 1]) {
    const wx = side * halfW;
    addBox(archGroup, 0.24, H, 2.5, wallMidMat, wx + side * 0.12, H / 2, -halfD + 1.25, null);
    addBox(archGroup, 0.24, H, 3.6, wallMidMat, wx + side * 0.12, H / 2, halfD - 1.8, null);
    addBox(archGroup, 0.24, 1.2, 3.6, wallMidMat, wx + side * 0.12, 0.6, -0.5, null);
    addBox(archGroup, 0.24, 1.1, 3.6, wallMidMat, wx + side * 0.12, H - 0.55, -0.5, null);
    addBox(archGroup, 0.12, 0.16, D, trimBlueMat, wx - side * 0.04, 0.08, 0, ink);
    buildCoastalWindow(wx, 2.24, -0.5, 3.45, 2.02, side === -1 ? Math.PI / 2 : -Math.PI / 2);
  }
  // South Wall
  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, W, 0.16, 0.12, trimBlueMat, 0, 0.08, halfD - 0.04, ink);

  // ---- EXTERIOR WOODEN BEACH VERANDA DECK, GOLDEN SAND, TURQUOISE OCEAN & PALMS ----
  const seaGroup = new THREE.Group();
  seaGroup.name = 'bungalow_ocean_deck_and_palms';
  root.add(seaGroup);

  // Sunlit Wooden Stilt Deck & Railings outside North French Doors!
  addBox(seaGroup, 13.5, 0.18, 3.1, deckWoodMat, 0, -0.09, -halfD - 1.55, ink);
  // Left & Right wooden deck railings leaving center beach stair opening (-1.2 .. +1.2)
  for (const rx of [-3.9, 3.9]) {
    addBox(seaGroup, 5.2, 0.12, 0.14, driftwoodMat, rx, 1.05, -halfD - 2.98, ink);
    addBox(seaGroup, 5.2, 0.08, 0.1, driftwoodMat, rx, 0.54, -halfD - 2.98, ink);
    for (let px = -2.4; px <= 2.4; px += 0.8) {
      addBox(seaGroup, 0.12, 1.06, 0.12, driftwoodMat, rx + px, 0.53, -halfD - 2.98, ink);
    }
  }
  // Golden Beach Sand & Sparkling Turquoise Ocean stretching unobstructed to horizon!
  const beachSand = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(78, 10.5)), sandMat);
  beachSand.rotation.x = -Math.PI / 2;
  beachSand.position.set(0, -0.18, -halfD - 5.2);
  seaGroup.add(beachSand);
  const oceanPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(96, 48)), oceanMat);
  oceanPlane.rotation.x = -Math.PI / 2;
  oceanPlane.position.set(0, -0.14, -halfD - 28.5);
  seaGroup.add(oceanPlane);
  // Crisp white shoreline seafoam ribbon & rolling horizon wave highlights
  addBox(seaGroup, 68, 0.03, 0.55, linenMat, 0, -0.14, -halfD - 8.6, null);
  addBox(seaGroup, 68, 0.03, 0.35, linenMat, 0, -0.12, -halfD - 11.4, null);
  // Side ocean vistas outside East & West windows too!
  const oceanSide = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(96, 44)), oceanMat);
  oceanSide.rotation.x = -Math.PI / 2;
  oceanSide.position.set(0, -0.22, 6.0);
  seaGroup.add(oceanSide);
  // Cute Pastel Sailboats bobbing on the turquoise sea outside the open French doors & left window!
  const addSailboat = (bx: number, bz: number, sc: number, hullMat: THREE.Material) => {
    const bg = new THREE.Group();
    bg.position.set(bx, -0.05, bz);
    bg.scale.setScalar(sc);
    addBox(bg, 1.35, 0.34, 0.42, hullMat, 0, 0.17, 0, ink);
    addCyl(bg, 0.03, 0.03, 1.65, 8, driftwoodMat, 0, 1.0, 0, null);
    addCone(bg, 0.65, 1.35, 4, linenMat, 0.2, 1.05, 0, ink).scale.set(1, 1, 0.14);
    seaGroup.add(bg);
  };
  addSailboat(-0.4, -halfD - 14.5, 1.05, coralMat);
  addSailboat(-5.2, -halfD - 12.2, 0.85, sunYellowMat);
  // Distant tropical green coral island silhouette on left horizon
  addSphere(seaGroup, 3.8, palmMat, -9.5, -0.5, -halfD - 22.0, null, [2.2, 0.48, 0.7]);

  // Swaying Coastal Coconut Palm Trees framing BOTH left and right ocean views!
  const addCoastalPalm = (px: number, pz: number, h: number, tiltZ: number) => {
    const pg = new THREE.Group();
    pg.position.set(px, -0.2, pz);
    const trunk = addCyl(pg, 0.12, 0.22, h, 10, driftwoodMat, 0, h / 2, 0, ink);
    trunk.rotation.z = tiltZ;
    const topX = -Math.sin(tiltZ) * (h * 0.5);
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const frond = addSphere(pg, 0.36, palmMat, topX + Math.cos(ang) * 0.96, h - 0.1, Math.sin(ang) * 0.96, 0x529250, [2.3, 0.22, 0.8]);
      frond.rotation.y = -ang;
      frond.rotation.z = -0.36;
    }
    seaGroup.add(pg);
  };
  addCoastalPalm(4.3, -halfD - 3.7, 4.35, 0.22);
  addCoastalPalm(-4.5, -halfD - 4.1, 4.15, -0.2);
  addCoastalPalm(halfW + 3.2, -1.8, 4.2, 0.24);
  addCoastalPalm(-halfW - 3.6, -2.4, 4.1, -0.18);

  // ---- ABUNDANT COASTAL BUNGALOW 3D PROPS (SOFA, TREASURE CHEST, LEMONADE TABLE, NAUTICAL DECOR) ----
  const propsGroup = new THREE.Group();
  propsGroup.name = 'bungalow_coastal_furniture_3d';
  root.add(propsGroup);

  // 1. Maritime Driftwood & Sky-Blue Treasure Chest with Ship-in-a-Bottle & Conch Shell (North-West!)
  const cx = -3.65;
  const cz = -3.6;
  addSoftShadowDisc(propsGroup, cx, cz, 0.78, 0.56);
  addBox(propsGroup, 1.25, 0.62, 0.66, trimBlueMat, cx, 0.31, cz, ink);
  addBox(propsGroup, 1.32, 0.12, 0.72, driftwoodMat, cx, 0.66, cz, ink);
  addBox(propsGroup, 0.1, 0.68, 0.7, sunYellowMat, cx - 0.38, 0.34, cz, ink);
  addBox(propsGroup, 0.1, 0.68, 0.7, sunYellowMat, cx + 0.38, 0.34, cz, ink);
  // Conch shell, coiled nautical rope & glass fishing float on chest!
  addSphere(propsGroup, 0.15, tealMat, cx - 0.32, 0.86, cz, ink);
  addTorus(propsGroup, 0.16, 0.04, 8, 16, juteMat, cx + 0.08, 0.76, cz, ink).rotation.x = Math.PI / 2;
  addCone(propsGroup, 0.11, 0.24, 10, coralMat, cx + 0.42, 0.84, cz + 0.04, ink).rotation.z = -1.1;

  // 2. Plush White Linen Coastal Sofa with Coral/Aqua Striped Pillows & Starfish Plush (West mid!)
  const sx = -3.55;
  const sz = -1.55;
  addSoftShadowDisc(propsGroup, sx, sz, 1.15, 0.96);
  addBox(propsGroup, 1.24, 0.42, 1.98, linenMat, sx, 0.28, sz, ink);
  addBox(propsGroup, 0.26, 0.94, 1.98, linenMat, sx - 0.52, 0.68, sz, ink);
  addBox(propsGroup, 1.26, 0.62, 0.2, driftwoodMat, sx, 0.42, sz - 0.96, ink);
  addBox(propsGroup, 1.26, 0.62, 0.2, driftwoodMat, sx, 0.42, sz + 0.96, ink);
  addBox(propsGroup, 0.92, 0.16, 0.86, linenMat, sx + 0.12, 0.54, sz - 0.44, ink);
  addBox(propsGroup, 0.92, 0.16, 0.86, linenMat, sx + 0.12, 0.54, sz + 0.44, ink);
  // Nautical coral, teal & sun-yellow pillows + coral throw
  addBox(propsGroup, 0.22, 0.42, 0.48, tealMat, sx - 0.24, 0.84, sz - 0.46, ink);
  addBox(propsGroup, 0.22, 0.42, 0.48, coralMat, sx - 0.24, 0.84, sz + 0.18, ink);
  addBox(propsGroup, 0.2, 0.36, 0.42, sunYellowMat, sx - 0.22, 0.8, sz + 0.64, ink);
  addBox(propsGroup, 0.86, 0.1, 0.42, trimBlueMat, sx + 0.18, 0.74, sz + 0.94, ink);

  // 3. Whitewashed Coastal Tea Table with Lemonade Pitcher, Tumblers, Straw Hat & Starfish (East mid!)
  const tx = 3.1;
  const tz = -1.3;
  addSoftShadowDisc(propsGroup, tx, tz, 0.76, 0.76);
  addCyl(propsGroup, 0.66, 0.64, 0.08, 18, linenMat, tx, 0.52, tz, ink);
  for (let l = 0; l < 4; l++) {
    const ang = (l / 4) * Math.PI * 2 + 0.4;
    addCyl(propsGroup, 0.042, 0.036, 0.5, 8, driftwoodMat, tx + Math.cos(ang) * 0.4, 0.25, tz + Math.sin(ang) * 0.4, ink);
  }
  // Pitcher of fresh Lemonade + 2 striped tumblers with straws!
  addCyl(propsGroup, 0.1, 0.12, 0.28, 14, sunYellowMat, tx - 0.14, 0.7, tz - 0.12, ink);
  addTorus(propsGroup, 0.075, 0.016, 8, 14, linenMat, tx - 0.26, 0.72, tz - 0.12, null);
  addCyl(propsGroup, 0.055, 0.048, 0.14, 12, tealMat, tx + 0.12, 0.63, tz + 0.16, ink);
  addCyl(propsGroup, 0.055, 0.048, 0.14, 12, coralMat, tx - 0.16, 0.63, tz + 0.24, ink);
  // Wide-brimmed Straw Beach Hat + Coral Starfish on table!
  addCyl(propsGroup, 0.28, 0.28, 0.03, 18, sunYellowMat, tx + 0.26, 0.58, tz - 0.18, ink);
  addCyl(propsGroup, 0.14, 0.16, 0.14, 14, sunYellowMat, tx + 0.26, 0.66, tz - 0.18, ink);
  addCyl(propsGroup, 0.155, 0.155, 0.04, 14, coralMat, tx + 0.26, 0.61, tz - 0.18, null);
  addSphere(propsGroup, 0.11, coralMat, tx + 0.02, 0.59, tz - 0.34, ink, [1.3, 0.3, 1.3]);

  // 4. Potted Indoor Palm + Woven Rope Floor Lantern + Life Preserver Ring (North-East!)
  addSoftShadowDisc(propsGroup, 3.85, -3.55, 0.52, 0.52);
  addCyl(propsGroup, 0.3, 0.22, 0.46, 14, juteMat, 3.85, 0.23, -3.55, ink);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const frond = addSphere(propsGroup, 0.22, palmMat, 3.85 + Math.cos(ang) * 0.38, 0.92 + (i % 2) * 0.16, -3.55 + Math.sin(ang) * 0.38, 0x529250, [1.6, 0.24, 0.65]);
    frond.rotation.y = -ang;
    frond.rotation.z = -0.35;
  }
  // Nautical Red/White Life Preserver Ring mounted on East pier
  addTorus(propsGroup, 0.34, 0.095, 10, 22, linenMat, halfW - 0.08, 2.38, 2.4, ink).rotation.y = Math.PI / 2;
  addBox(propsGroup, 0.22, 0.16, 0.12, coralMat, halfW - 0.08, 2.72, 2.4, ink);
  addBox(propsGroup, 0.22, 0.16, 0.12, coralMat, halfW - 0.08, 2.04, 2.4, ink);

  // ---- SOUTH WALL ZONE (BALIK POV: COASTAL SIDEBOARD, SAILBOAT MODEL, LIGHTHOUSE, PADDLES & CHAIR) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'bungalow_south_nautical_zone';
  root.add(southGroup);

  // Whitewashed Coastal Sideboard packed with Nautical Treasures
  const sbx = -0.25;
  const sbz = halfD - 0.62;
  addSoftShadowDisc(southGroup, sbx, sbz, 1.45, 0.55);
  addBox(southGroup, 2.4, 0.86, 0.66, linenMat, sbx, 0.43, sbz, ink);
  addBox(southGroup, 2.48, 0.08, 0.72, driftwoodMat, sbx, 0.89, sbz, ink);
  for (const dx of [-0.74, 0, 0.74]) {
    addBox(southGroup, 0.64, 0.62, 0.05, trimBlueMat, sbx + dx, 0.44, sbz - 0.33, ink);
    addSphere(southGroup, 0.035, sunYellowMat, sbx + dx, 0.44, sbz - 0.38, ink);
  }
  // Miniature Wooden Sailboat Model on sideboard!
  addBox(southGroup, 0.56, 0.16, 0.2, coralMat, sbx - 0.65, 1.01, sbz, ink);
  addCyl(southGroup, 0.015, 0.015, 0.56, 8, driftwoodMat, sbx - 0.65, 1.32, sbz, null);
  addCone(southGroup, 0.22, 0.46, 4, linenMat, sbx - 0.58, 1.32, sbz, ink).scale.set(1, 1, 0.15);
  // Ceramic Striped Lighthouse figurine, sea-glass jars & stacked coastal books!
  addCyl(southGroup, 0.09, 0.13, 0.44, 12, linenMat, sbx + 0.12, 1.15, sbz, ink);
  addCyl(southGroup, 0.115, 0.12, 0.1, 12, coralMat, sbx + 0.12, 1.15, sbz, null);
  addCone(southGroup, 0.11, 0.16, 12, coralMat, sbx + 0.12, 1.45, sbz, ink);
  addBox(southGroup, 0.4, 0.08, 0.28, tealMat, sbx + 0.72, 0.97, sbz, ink);
  addBox(southGroup, 0.36, 0.08, 0.26, sunYellowMat, sbx + 0.72, 1.05, sbz, ink);
  addSphere(southGroup, 0.12, trimBlueMat, sbx + 0.72, 1.21, sbz, ink);

  // Crossed Wooden Canoe Paddles & Ship Wheel cleanly layered in Z (zero Z-fighting!)
  const p1 = addBox(southGroup, 0.14, 1.55, 0.04, driftwoodMat, sbx, 2.28, halfD - 0.09, ink);
  p1.rotation.z = 0.68;
  const p2 = addBox(southGroup, 0.14, 1.55, 0.04, trimBlueMat, sbx, 2.28, halfD - 0.15, ink);
  p2.rotation.z = -0.68;
  addTorus(southGroup, 0.36, 0.045, 8, 18, driftwoodMat, sbx, 2.28, halfD - 0.23, ink);
  addSphere(southGroup, 0.08, sunYellowMat, sbx, 2.28, halfD - 0.24, ink);

  // Pastel Striped Coastal Surfboard leaning against South-West wall + Woven Towel Basket!
  const surf = new THREE.Group();
  surf.position.set(-3.35, 1.08, halfD - 0.28);
  surf.rotation.x = -0.14;
  surf.rotation.z = 0.06;
  addSphere(surf, 0.34, coralMat, 0, 0, 0, ink, [0.85, 3.05, 0.16]);
  addBox(surf, 0.56, 0.18, 0.11, sunYellowMat, 0, 0.18, 0, null);
  addBox(surf, 0.54, 0.14, 0.11, linenMat, 0, -0.04, 0, null);
  southGroup.add(surf);

  // Striped Beach Sling Lounge Chair & Woven Beach Tote Bag (South-East & South-West)
  const lcx = 2.65;
  const lcz = halfD - 1.25;
  addSoftShadowDisc(southGroup, lcx, lcz, 0.68, 0.68);
  addBox(southGroup, 0.88, 0.09, 1.02, driftwoodMat, lcx, 0.44, lcz, ink);
  const sling = addBox(southGroup, 0.76, 0.08, 1.12, coralMat, lcx, 0.68, lcz + 0.05, ink);
  sling.rotation.x = 0.48;
  for (const ax of [-0.42, 0.42]) {
    addBox(southGroup, 0.08, 0.56, 0.08, driftwoodMat, lcx + ax, 0.28, lcz - 0.42, ink);
    addBox(southGroup, 0.08, 0.72, 0.08, driftwoodMat, lcx + ax, 0.36, lcz + 0.42, ink);
  }
  // Woven Beach Tote Bag with Rolled Towels & Coastal Lantern (South-West)
  addBox(southGroup, 0.64, 0.46, 0.36, juteMat, -2.55, 0.24, halfD - 0.75, ink);
  addCyl(southGroup, 0.09, 0.09, 0.46, 12, tealMat, -2.66, 0.48, halfD - 0.75, ink).rotation.z = 0.22;
  addCyl(southGroup, 0.09, 0.09, 0.46, 12, coralMat, -2.42, 0.48, halfD - 0.75, ink).rotation.z = -0.2;
  addCyl(southGroup, 0.16, 0.18, 0.38, 12, juteMat, -1.9, 0.2, halfD - 0.65, ink);
  addCyl(southGroup, 0.08, 0.08, 0.16, 10, sunYellowMat, -1.9, 0.24, halfD - 0.65, null);

  return ctx.createHandle(bounds);
}
