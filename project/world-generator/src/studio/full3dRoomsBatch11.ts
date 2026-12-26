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
import {buildCeilingPendantLamp, buildParlorTableWithTreats} from './full3dDetailedProps';

/**
 * Full 3D Storybook Rooms — Batch 11 (Outdoor & Coastal):
 *  1. `ice_cream_parlor` — Kedai Es Krim & Wafel (mint checker floor, pink/cream striped walls, tricolor awning, street windows, cone/sundae art)
 *  2. `camp_meadow`      — Perkemahan Bukit Hijau (open meadow, coral-striped tent, bunting poles, stone campfire, pine hills & trees)
 *  3. `farm_barn`        — Peternakan & Lumbung Desa (post-and-beam honey barn, double open barn doors, wheat hill & pink windmill, hay bales, watering can)
 *  4. `lighthouse_cliff` — Mercusuar Tebing Laut (shiplap gallery, arched sea window, brass telescope, mint-striped rug, seashell shelf, curved spiral stairs)
 */

// ============================================================================
// 1. KEDAI ES KRIM & WAFEL (`ice_cream_parlor`)
// ============================================================================

export const FULL3D_ICE_CREAM_PARLOR_25D_PALETTE = {
  tileMint: 0x9cd8c2,
  tileCream: 0xfef8ec,
  stripePink: 0xfbc6be,
  stripeCream: 0xfef0dc,
  wainscotMint: 0xa4ddc4,
  awningPink: 0xf8b2ac,
  awningMint: 0x98d8be,
  woodTrim: 0xdfb282,
  runnerCream: 0xf8e2b2,
  inkSepia: 0x8a6452,
} as const;

export function computeFull3DIceCreamParlorBounds(floorY: number): Full3DRoomBounds {
  const width = 11.2;
  const depth = 9.6;
  const height = 4.45;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 3.72,
    minDistance: 1.5,
    maxDistance: 4.05,
    targetY: floorY + 1.22,
    cameraY: floorY + 1.42,
  };
}

export function getFull3DIceCreamParlorFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'ic_north_counter_awning', minX: -3.2, maxX: 3.2, minZ: -4.8, maxZ: -3.4},
    {id: 'ic_west_bistro_tables', minX: -4.65, maxX: -2.15, minZ: -2.45, maxZ: 2.15},
    {id: 'ic_east_bistro_tables', minX: 2.15, maxX: 4.65, minZ: -2.45, maxZ: 2.15},
    {id: 'ic_south_diner_booths', minX: -4.4, maxX: 4.4, minZ: 2.75, maxZ: 4.65},
  ];
}

function createMintCheckerTileTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const cells = 4;
    const cw = W / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#9cd8c2' : '#fef8ec';
        ctx.fillRect(c * cw, r * cw, cw, cw);
        ctx.strokeStyle = 'rgba(138, 100, 82, 0.25)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(c * cw, r * cw, cw, cw);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.5, repeatY: 3.0, anisotropy});
}

function createPinkStripeWallTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const bands = 6;
    const bw = W / bands;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fbc6be' : '#fef0dc';
      ctx.fillRect(i * bw, 0, bw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4.5, repeatY: 1, anisotropy});
}

function createIceCreamArtTexture(kind: 'cone' | 'sundae', anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 320;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff9ee';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#92684e';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, W - 12, H - 12);
    if (kind === 'cone') {
      ctx.fillStyle = '#e8b674';
      ctx.beginPath();
      ctx.moveTo(W / 2 - 42, 175);
      ctx.lineTo(W / 2 + 42, 175);
      ctx.lineTo(W / 2, 282);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b4e4c8';
      ctx.beginPath();
      ctx.arc(W / 2, 152, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8a8b4';
      ctx.beginPath();
      ctx.arc(W / 2, 102, 44, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#c8e4f0';
      ctx.beginPath();
      ctx.moveTo(W / 2 - 54, 155);
      ctx.lineTo(W / 2 + 54, 155);
      ctx.lineTo(W / 2 + 24, 245);
      ctx.lineTo(W / 2 - 24, 245);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff2d8';
      ctx.beginPath();
      ctx.arc(W / 2, 138, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b5c48';
      ctx.beginPath();
      ctx.arc(W / 2, 118, 36, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ee6868';
      ctx.beginPath();
      ctx.arc(W / 2, 82, 15, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DIceCreamParlor(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DIceCreamParlorBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_ICE_CREAM_PARLOR_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_ice_cream_parlor', floorY, [-3.6, 3.6, -2.5, 2.5], [0, 3.3, 0]);
  const {
    root,
    addBox,
    addCyl,
    addSphere,
    addCone,
    addRoundedBox,
    addTubeCurve,
    addLathe,
    addPottedFoliage,
    addSoftShadowDisc,
    createCelMat,
    registerEmissiveLampMat,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({
    seed: 9501,
    treePositions: [
      {x: -8.2, z: -2.0, scale: 1.05},
      {x: 8.2, z: -2.2, scale: 1.05},
      {x: -8.0, z: 3.4, scale: 1.0},
      {x: 8.0, z: 3.4, scale: 1.0},
    ],
  });

  const floorTex = trackTex(createMintCheckerTileTexture(maxAnisotropy));
  const wallTex = trackTex(createPinkStripeWallTexture(maxAnisotropy));
  const coneArtTex = trackTex(createIceCreamArtTexture('cone', maxAnisotropy));
  const sundaeArtTex = trackTex(createIceCreamArtTexture('sundae', maxAnisotropy));
  const glassTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0x82baa6, flatness: 0.88, sunPool: true});
  const wallMat = createCelMat({colorHex: 0xffffff, map: wallTex, shadowTintHex: 0xdfb2a8, flatness: 0.88});
  const ceilMat = createCelMat({colorHex: 0xfdf2dc, shadowTintHex: 0xe6dac4, flatness: 0.9});
  const mintMat = createCelMat({colorHex: P.wainscotMint, shadowTintHex: 0x7ebaa2, flatness: 0.84});
  const pinkMat = createCelMat({colorHex: P.awningPink, shadowTintHex: 0xd88c86, flatness: 0.84});
  const creamMat = createCelMat({colorHex: 0xfef5dc, shadowTintHex: 0xe0d4b8, flatness: 0.88});
  const woodMat = createCelMat({colorHex: P.woodTrim, shadowTintHex: 0xbc9062, flatness: 0.84});
  const runnerMat = createCelMat({colorHex: P.runnerCream, shadowTintHex: 0xdac292, flatness: 0.88});
  const bulbMat = createCelMat({colorHex: 0xfff8d8, flatness: 0.95, emissiveBoost: 0.5});
  registerEmissiveLampMat(bulbMat, 0.4, 0.9);
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // ---- PARLOR SHELL WITH TWIN OPEN STREET WINDOWS ----
  const archGroup = new THREE.Group();
  archGroup.name = 'ice_cream_parlor_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'ice_cream_checker_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  const ceil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  archGroup.add(ceil);

  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, -halfD - 0.12, null);
  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);

  // West & East walls with wide sunlit street window openings (z in -2.2..2.2, y in 1.1..3.5)
  for (const sx of [-halfW - 0.12, halfW + 0.12]) {
    addBox(archGroup, 0.24, H, 2.6, wallMat, sx, H / 2, -3.5, null);
    addBox(archGroup, 0.24, H, 2.6, wallMat, sx, H / 2, 3.5, null);
    addBox(archGroup, 0.24, 1.1, 4.4, wallMat, sx, 0.55, 0, null);
    addBox(archGroup, 0.24, H - 3.5, 4.4, wallMat, sx, 3.5 + (H - 3.5) / 2, 0, null);
  }

  // Mint beadboard wainscoting around perimeter
  addBox(archGroup, 2.6, 1.08, 0.12, mintMat, -4.3, 0.54, -halfD + 0.06, ink);
  addBox(archGroup, 2.6, 1.08, 0.12, mintMat, 4.3, 0.54, -halfD + 0.06, ink);
  addBox(archGroup, W, 1.08, 0.12, mintMat, 0, 0.54, halfD - 0.06, ink);
  addBox(archGroup, 0.12, 1.08, D, mintMat, -halfW + 0.06, 0.54, 0, ink);
  addBox(archGroup, 0.12, 1.08, D, mintMat, halfW - 0.06, 0.54, 0, ink);

  // Open casement window frames left & right
  for (const sign of [-1, 1]) {
    const wx = sign * halfW;
    addBox(archGroup, 0.22, 0.14, 4.6, woodMat, wx - sign * 0.04, 1.1, 0, ink);
    addBox(archGroup, 0.22, 0.14, 4.6, woodMat, wx - sign * 0.04, 3.5, 0, ink);
    addBox(archGroup, 0.18, 2.4, 0.14, woodMat, wx, 2.3, -2.2, ink);
    addBox(archGroup, 0.18, 2.4, 0.14, woodMat, wx, 2.3, 2.2, ink);
    // Open hinged sash leaf angled slightly inward
    const sash = addBox(archGroup, 0.1, 2.22, 1.1, creamMat, wx - sign * 0.45, 2.3, -1.65, ink);
    sash.rotation.y = sign * 0.65;
    const wg = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.3, 2.32)), glassMat);
    wg.position.set(wx, 2.3, 0);
    wg.rotation.y = sign * (Math.PI / 2);
    archGroup.add(wg);
  }

  // Fringed cream runner mat across center foreground (y >= 0.025)
  const runner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.024, 1.55)), runnerMat);
  runner.name = 'ice_cream_runner_mat';
  runner.position.set(0, 0.026, -1.55);
  archGroup.add(runner);

  // ---- NORTH TRICOLOR STRIPED AWNING, GELATO COUNTER & FRAMED ART ----
  const northGroup = new THREE.Group();
  northGroup.name = 'ice_cream_awning_and_art';
  root.add(northGroup);

  const awningMats = [pinkMat, creamMat, mintMat];
  const stripes = 9;
  const awningW = 5.4;
  const stripeW = awningW / stripes;
  for (let i = 0; i < stripes; i++) {
    const ax = -awningW / 2 + stripeW * (i + 0.5);
    const mat = awningMats[i % 3];
    const slat = addBox(northGroup, stripeW - 0.02, 0.1, 1.12, mat, ax, 3.22, -halfD + 0.54, ink);
    slat.rotation.x = 0.46;
    addSphere(northGroup, stripeW * 0.48, mat, ax, 2.94, -halfD + 1.02, ink, [1.0, 0.85, 0.45]);
  }

  // Rounded gelato display freezer counter under awning (pushed back near north wall)
  addSoftShadowDisc(northGroup, 0, -halfD + 0.72, 2.2, 0.6);
  addRoundedBox(northGroup, 4.14, 0.94, 0.94, 0.08, mintMat, 0, 0.47, -halfD + 0.68, ink);
  addRoundedBox(northGroup, 4.24, 0.1, 1.04, 0.04, creamMat, 0, 0.97, -halfD + 0.68, ink);
  addBox(northGroup, 2.4, 0.48, 0.72, glassMat, -0.45, 1.24, -halfD + 0.68, null);
  // Chrome curved display case rail
  addTubeCurve(
    northGroup,
    [
      [-1.65, 1.02, -halfD + 1.04],
      [-1.65, 1.48, -halfD + 1.04],
      [0.75, 1.48, -halfD + 1.04],
      [0.75, 1.02, -halfD + 1.04],
    ],
    0.02,
    creamMat,
    18,
    6,
    ink,
  );
  const scoopColors = [0xf8a6b6, 0x9ce0c4, 0xfde286, 0xd0b8f0, 0xf8c294];
  for (let sc = 0; sc < 5; sc++) {
    const sm = createCelMat({colorHex: scoopColors[sc], flatness: 0.86});
    addSphere(northGroup, 0.19, sm, -1.25 + sc * 0.4, 1.09, -halfD + 0.68, ink, [1.05, 0.78, 1.05]);
  }
  // Stacked waffle cones with double pastel scoops on right side of counter
  for (let c = 0; c < 3; c++) {
    const cx = 1.18 + c * 0.28;
    addCone(northGroup, 0.09, 0.28, 12, woodMat, cx, 1.14, -halfD + 0.68, ink).rotation.x = Math.PI;
    addSphere(northGroup, 0.095, c % 2 === 0 ? pinkMat : mintMat, cx, 1.32, -halfD + 0.68, ink);
    addSphere(northGroup, 0.075, creamMat, cx, 1.43, -halfD + 0.68, null);
  }
  // Potted pastel parlor plants flanking counter
  const parlorLeafMat = createCelMat({colorHex: 0x82c87e, shadowTintHex: 0x60a45c, flatness: 0.84});
  addPottedFoliage(northGroup, -3.45, 0, -halfD + 0.62, 1.05, pinkMat, parlorLeafMat, creamMat, ink);
  addPottedFoliage(northGroup, 3.45, 0, -halfD + 0.62, 1.05, mintMat, parlorLeafMat, pinkMat, ink);

  // Framed Cone & Sundae Wall Artworks with rounded wood frames
  const coneArt = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.92, 1.18)),
    createCelMat({colorHex: 0xffffff, map: coneArtTex, flatness: 0.9}),
  );
  coneArt.position.set(-4.1, 2.45, -halfD + 0.11);
  northGroup.add(coneArt);
  addRoundedBox(northGroup, 1.06, 1.32, 0.09, 0.05, woodMat, -4.1, 2.45, -halfD + 0.05, ink);

  const sundaeArt = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.92, 1.18)),
    createCelMat({colorHex: 0xffffff, map: sundaeArtTex, flatness: 0.9}),
  );
  sundaeArt.position.set(4.1, 2.45, -halfD + 0.11);
  northGroup.add(sundaeArt);
  addRoundedBox(northGroup, 1.06, 1.32, 0.09, 0.05, woodMat, 4.1, 2.45, -halfD + 0.05, ink);

  // Topping jars (sprinkles, cherries, choc chips) & retro pastel waffle maker on counter left
  const toppingCols = [0xf8a6b6, 0xfde286, 0xa8e2cc];
  for (let tj = 0; tj < 3; tj++) {
    const tMat = createCelMat({colorHex: toppingCols[tj], flatness: 0.86});
    addCyl(northGroup, 0.06, 0.06, 0.16, 12, tMat, -1.92 + tj * 0.17, 1.10, -halfD + 0.56, ink);
    addCyl(northGroup, 0.065, 0.065, 0.03, 12, creamMat, -1.92 + tj * 0.17, 1.19, -halfD + 0.56, ink);
  }
  // Retro cash register on far right of counter
  addRoundedBox(northGroup, 0.42, 0.22, 0.34, 0.04, pinkMat, 1.92, 1.13, -halfD + 0.68, ink);
  addBox(northGroup, 0.24, 0.12, 0.04, creamMat, 1.92, 1.30, -halfD + 0.64, ink);

  // Center + Side Mint Sculpted Flared Pendant Lamps
  const lampGroup = new THREE.Group();
  lampGroup.name = 'ice_cream_pendant_lamp';
  root.add(lampGroup);
  addCyl(lampGroup, 0.03, 0.03, 0.72, 8, mintMat, 0, H - 0.36, -0.35, ink);
  addLathe(
    lampGroup,
    [
      [0.42, 0.0],
      [0.38, 0.1],
      [0.26, 0.24],
      [0.12, 0.34],
      [0.0, 0.36],
    ],
    16,
    mintMat,
    0,
    H - 1.04,
    -0.35,
    ink,
  );
  addSphere(lampGroup, 0.24, bulbMat, 0, H - 1.04, -0.35, null);
  for (const lx of [-3.15, 3.15]) {
    buildCeilingPendantLamp(ctx, lampGroup, {
      x: lx,
      ceilingY: H,
      z: -0.35,
      dropLength: 0.68,
      shadeMat: pinkMat,
      rodMat: creamMat,
      bulbMat,
      inkHex: ink,
    });
  }

  // ---- 4 SUNLIT PARLOR BISTRO TABLES & 8 CHAIRS WITH SUNDAES, MILKSHAKES & WAFFLES (CLEAR OF POPO!) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'ice_cream_south_booths';
  root.add(southGroup);

  const parlorTables: Array<{x: number; z: number; chairMat: THREE.Material}> = [
    {x: -3.35, z: -1.45, chairMat: pinkMat},
    {x: -3.35, z: 0.95, chairMat: mintMat},
    {x: 3.35, z: -1.45, chairMat: mintMat},
    {x: 3.35, z: 0.95, chairMat: pinkMat},
  ];
  parlorTables.forEach((pt, idx) => {
    buildParlorTableWithTreats(ctx, southGroup, {
      name: `ice_cream_table_${idx + 1}`,
      x: pt.x,
      z: pt.z,
      chairMat: pt.chairMat,
      mintMat,
      pinkMat,
      creamMat,
      woodMat,
      inkHex: ink,
      variant: idx,
    });
  });
  const sundaeGlassProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.08, 0.0],
    [0.03, 0.04],
    [0.03, 0.1],
    [0.11, 0.22],
    [0.09, 0.24],
    [0.0, 0.22],
  ];
  for (const bx of [-2.4, 2.4]) {
    addRoundedBox(southGroup, 1.88, 0.44, 0.8, 0.12, pinkMat, bx, 0.34, 3.85, ink);
    addRoundedBox(southGroup, 1.88, 0.72, 0.26, 0.12, pinkMat, bx, 0.8, 4.16, ink);
    addCyl(southGroup, 0.58, 0.56, 0.08, 18, creamMat, bx, 0.76, 3.05, ink);
    addLathe(
      southGroup,
      [
        [0.0, 0.0],
        [0.24, 0.0],
        [0.16, 0.08],
        [0.06, 0.16],
        [0.055, 0.74],
      ],
      14,
      mintMat,
      bx,
      0.0,
      3.05,
      ink,
    );
    // Turned sundae glasses with ice cream scoops & curved straws
    addLathe(southGroup, sundaeGlassProfile, 12, pinkMat, bx - 0.18, 0.8, 3.05, ink);
    addSphere(southGroup, 0.085, creamMat, bx - 0.18, 1.07, 3.05, null);
    addLathe(southGroup, sundaeGlassProfile, 12, mintMat, bx + 0.18, 0.8, 3.05, ink);
    addSphere(southGroup, 0.085, pinkMat, bx + 0.18, 1.07, 3.05, null);
  }

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. PERKEMAHAN BUKIT HIJAU (`camp_meadow`)
// ============================================================================

export const FULL3D_CAMP_MEADOW_25D_PALETTE = {
  meadowLight: 0xd4ea94,
  meadowMid: 0xc2df84,
  hillSage: 0xa4cc9e,
  hillDeep: 0x86b28c,
  tentCoral: 0xf49678,
  tentCream: 0xfef4d4,
  stoneGray: 0xc8c0b4,
  logBrown: 0xc48e66,
  emberGold: 0xffd272,
  inkSepia: 0x76644c,
} as const;

export function computeFull3DCampMeadowBounds(floorY: number): Full3DRoomBounds {
  const width = 12.6;
  const depth = 11.4;
  const height = 5.6;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 3.78,
    minDistance: 1.5,
    maxDistance: 4.35,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.44,
  };
}

export function getFull3DCampMeadowFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'camp_nw_tent', minX: -5.4, maxX: -1.85, minZ: -4.8, maxZ: -1.3},
    {id: 'camp_ne_campfire', minX: 2.1, maxX: 5.2, minZ: -4.4, maxZ: -1.6},
    {id: 'camp_west_trees', minX: -6.3, maxX: -4.4, minZ: -3.5, maxZ: 4.5},
    {id: 'camp_east_trees', minX: 4.4, maxX: 6.3, minZ: -3.5, maxZ: 4.5},
    {id: 'camp_south_sign_picnic', minX: -4.2, maxX: 4.2, minZ: 3.1, maxZ: 5.4},
  ];
}

function createMeadowGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d4ea94';
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(6201);
    ctx.fillStyle = '#c4e082';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.ellipse(rand() * W, rand() * H, 45 + rand() * 55, 28 + rand() * 35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#8cb264';
    ctx.lineWidth = 3;
    for (let t = 0; t < 48; t++) {
      const gx = rand() * W;
      const gy = rand() * H;
      ctx.beginPath();
      ctx.moveTo(gx - 4, gy + 6);
      ctx.quadraticCurveTo(gx, gy - 8, gx + 4, gy + 6);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 5, repeatY: 5, anisotropy});
}

function createTentStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const bands = 6;
    const bw = W / bands;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f49678' : '#fef4d4';
      ctx.fillRect(i * bw, 0, bw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createGinghamPicnicTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff6e4';
    ctx.fillRect(0, 0, W, H);
    const step = 32;
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        const rx = (x / step) % 2 === 0;
        const ry = (y / step) % 2 === 0;
        if (rx && ry) ctx.fillStyle = '#f29a84';
        else if (rx || ry) ctx.fillStyle = '#fad0c2';
        else continue;
        ctx.fillRect(x, y, step, step);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 2, anisotropy});
}

export function buildFull3DCampMeadow(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DCampMeadowBounds(floorY);
  const P = FULL3D_CAMP_MEADOW_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_camp_meadow', floorY, [-3.0, 3.0, -3.0, 3.0], [3.5, 1.2, -3.0]);
  const {
    root,
    addBox,
    addCyl,
    addSphere,
    addCone,
    addRoundedBox,
    addTubeCurve,
    addLathe,
    addSoftShadowDisc,
    createCelMat,
    registerEmissiveLampMat,
    trackGeo,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({
    seed: 9602,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -6.4, z: -2.6, scale: 1.55},
      {x: 6.4, z: -2.4, scale: 1.55},
      {x: -6.8, z: 3.4, scale: 1.35},
      {x: 6.8, z: 3.4, scale: 1.35},
    ],
  });

  const grassTex = trackTex(createMeadowGrassTexture(maxAnisotropy));
  const tentTex = trackTex(createTentStripeTexture(maxAnisotropy));
  const picnicTex = trackTex(createGinghamPicnicTexture(maxAnisotropy));

  const meadowMat = createCelMat({colorHex: 0xffffff, map: grassTex, shadowTintHex: 0xa4c66c, flatness: 0.88, sunPool: true, isOutdoor: true});
  const hillSageMat = createCelMat({colorHex: P.hillSage, shadowTintHex: 0x80ac7e, flatness: 0.88, isOutdoor: true});
  const hillDeepMat = createCelMat({colorHex: P.hillDeep, shadowTintHex: 0x6a9670, flatness: 0.88, isOutdoor: true});
  const tentMat = createCelMat({colorHex: 0xffffff, map: tentTex, shadowTintHex: 0xd47e66, flatness: 0.84, isOutdoor: true});
  const tentInsideMat = createCelMat({colorHex: 0x9c6e5c, flatness: 0.9, isOutdoor: true});
  const logMat = createCelMat({colorHex: P.logBrown, shadowTintHex: 0x9e6e4c, flatness: 0.82, isOutdoor: true});
  const stoneMat = createCelMat({colorHex: P.stoneGray, shadowTintHex: 0xa29a8e, flatness: 0.84, isOutdoor: true});
  const fireCoreMat = createCelMat({colorHex: P.emberGold, flatness: 0.94, emissiveBoost: 0.55, isOutdoor: true});
  const fireTipMat = createCelMat({colorHex: 0xff9458, flatness: 0.92, emissiveBoost: 0.5, isOutdoor: true});
  registerEmissiveLampMat(fireCoreMat, 0.45, 0.95);
  registerEmissiveLampMat(fireTipMat, 0.4, 0.9);
  const poleMat = createCelMat({colorHex: 0xc2b2b8, shadowTintHex: 0x9c8e94, flatness: 0.86, isOutdoor: true});
  const picnicMat = createCelMat({colorHex: 0xffffff, map: picnicTex, shadowTintHex: 0xd6b09c, flatness: 0.88, isOutdoor: true});
  const buntingMats = [
    createCelMat({colorHex: 0xf8b2be, flatness: 0.88, isOutdoor: true}),
    createCelMat({colorHex: 0xfde284, flatness: 0.88, isOutdoor: true}),
    createCelMat({colorHex: 0x9cd8ee, flatness: 0.88, isOutdoor: true}),
    createCelMat({colorHex: 0xa6e0b8, flatness: 0.88, isOutdoor: true}),
    createCelMat({colorHex: 0xd0b8f0, flatness: 0.88, isOutdoor: true}),
  ];

  // ---- OPEN SUNLIT MEADOW & ROLLING PINE HILLS PERIMETER ----
  const terrainGroup = new THREE.Group();
  terrainGroup.name = 'camp_meadow_landscape';
  root.add(terrainGroup);

  const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(30, 44)), meadowMat);
  ground.name = 'camp_meadow_grass';
  ground.rotation.x = -Math.PI / 2;
  terrainGroup.add(ground);

  // Rolling sage mountain hills encircling the valley naturally (360° outdoor vista)
  const hills = [
    {x: -10.5, z: -14.0, r: 7.2, sx: 1.5, sy: 0.85, mat: hillSageMat},
    {x: 6.8, z: -13.5, r: 7.8, sx: 1.45, sy: 0.96, mat: hillSageMat},
    {x: -1.5, z: -16.5, r: 6.5, sx: 1.7, sy: 0.72, mat: hillDeepMat},
    {x: -14.5, z: 2.0, r: 6.8, sx: 1.2, sy: 0.78, mat: hillDeepMat},
    {x: 14.5, z: 2.0, r: 6.8, sx: 1.2, sy: 0.78, mat: hillDeepMat},
    {x: -5.5, z: 14.8, r: 7.2, sx: 1.5, sy: 0.78, mat: hillSageMat},
    {x: 6.2, z: 14.5, r: 7.4, sx: 1.5, sy: 0.82, mat: hillDeepMat},
  ];
  for (const h of hills) {
    addSphere(terrainGroup, h.r, h.mat, h.x, -1.2, h.z, null, [h.sx, h.sy, 0.9]);
  }
  // Distant evergreen pine silhouettes along ridge
  for (let p = 0; p < 16; p++) {
    const ang = (p / 16) * Math.PI * 2;
    const dist = 10.4 + (p % 3) * 1.4;
    const px = Math.cos(ang) * dist;
    const pz = Math.sin(ang) * dist;
    addCone(terrainGroup, 0.85, 2.5, 7, hillDeepMat, px, 1.35, pz, 0x5c8462);
    addCone(terrainGroup, 0.65, 1.8, 7, hillSageMat, px, 2.45, pz, 0x5c8462);
  }

  // Gingham picnic blanket (y >= 0.025)
  const blanket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.024, 1.95)), picnicMat);
  blanket.name = 'camp_picnic_blanket';
  blanket.position.set(0.15, 0.026, -0.45);
  terrainGroup.add(blanket);

  // ---- STRIPED CORAL A-FRAME TENT & BUNTING POLES ----
  const tentGroup = new THREE.Group();
  tentGroup.name = 'camp_striped_tent_and_bunting';
  root.add(tentGroup);

  const tx = -3.35;
  const tz = -3.05;
  addSoftShadowDisc(tentGroup, tx, tz, 1.85, 1.45);
  // Triangular A-frame tent with rounded canvas panels, finials, hanging entrance lantern & cozy roll
  const slopeL = addRoundedBox(tentGroup, 0.11, 2.34, 2.66, 0.04, tentMat, tx - 0.62, 1.06, tz, ink);
  slopeL.rotation.z = -0.52;
  const slopeR = addRoundedBox(tentGroup, 0.11, 2.34, 2.66, 0.04, tentMat, tx + 0.62, 1.06, tz, ink);
  slopeR.rotation.z = 0.52;
  addCyl(tentGroup, 0.055, 0.055, 2.86, 10, logMat, tx, 2.08, tz, ink).rotation.x = Math.PI / 2;
  addSphere(tentGroup, 0.08, fireCoreMat, tx, 2.08, tz + 1.44, ink);
  addSphere(tentGroup, 0.08, fireCoreMat, tx, 2.08, tz - 1.44, ink);
  // Warm hanging camp lantern dangling at front tent ridge
  addCyl(tentGroup, 0.015, 0.015, 0.22, 6, poleMat, tx, 1.94, tz + 1.32, null);
  addLathe(
    tentGroup,
    [
      [0.0, 0.0],
      [0.09, 0.02],
      [0.12, 0.1],
      [0.1, 0.2],
      [0.13, 0.24],
      [0.0, 0.29],
    ],
    12,
    fireCoreMat,
    tx,
    1.56,
    tz + 1.32,
    ink,
  );
  addCone(tentGroup, 1.24, 2.05, 3, tentInsideMat, tx, 1.02, tz - 0.1, null).scale.set(1.0, 1.0, 0.12);
  // Cozy rolled sleeping bag & cushion peeking out of tent
  addCyl(tentGroup, 0.18, 0.18, 0.78, 12, buntingMats[2], tx - 0.25, 0.18, tz + 0.65, ink).rotation.z = Math.PI / 2;
  // Tent corner wooden pegs & guy ropes
  for (const px of [-1.28, 1.28]) {
    for (const pz of [-1.25, 1.25]) {
      addCyl(tentGroup, 0.04, 0.03, 0.24, 6, logMat, tx + px, 0.1, tz + pz, ink);
    }
  }

  // Tall bunting poles & curved rope with pastel pennants behind the tent
  for (const [px, pz, ph] of [
    [-4.8, -4.6, 3.2],
    [-2.2, -4.8, 3.0],
    [0.2, -5.0, 2.7],
  ]) {
    addCyl(tentGroup, 0.055, 0.065, ph, 10, poleMat, px, ph / 2, pz, ink);
    addSphere(tentGroup, 0.085, logMat, px, ph + 0.04, pz, ink);
  }
  const campCordPts: Array<[number, number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const bx = THREE.MathUtils.lerp(-4.65, 0.05, t);
    const by = THREE.MathUtils.lerp(2.95, 2.48, t) - Math.sin(((t * 2) % 1) * Math.PI) * 0.22;
    campCordPts.push([bx, by + 0.16, -4.82]);
    const flag = addCone(tentGroup, 0.18, 0.34, 3, buntingMats[i % buntingMats.length], bx, by, -4.82, ink);
    flag.rotation.x = Math.PI;
  }
  addTubeCurve(tentGroup, campCordPts, 0.018, logMat, 22, 6, null);

  // ---- STONE-RINGED CAMPFIRE WITH SCULPTED TEARDROP FLAMES & SITTING LOGS ----
  const fireGroup = new THREE.Group();
  fireGroup.name = 'camp_campfire_and_logs';
  root.add(fireGroup);
  const fx = 3.55;
  const fz = -2.95;
  addSoftShadowDisc(fireGroup, fx, fz, 1.15, 1.05);
  for (let s = 0; s < 12; s++) {
    const ang = (s / 12) * Math.PI * 2;
    addSphere(
      fireGroup,
      0.19 + (s % 2) * 0.03,
      stoneMat,
      fx + Math.cos(ang) * 0.68,
      0.13,
      fz + Math.sin(ang) * 0.56,
      ink,
      [1.18, 0.72, 0.96],
    );
  }
  // Crossed firewood logs + multi-layered sculpted organic teardrop flames (not sharp cones!)
  const log1 = addCyl(fireGroup, 0.09, 0.1, 0.98, 10, logMat, fx, 0.18, fz, ink);
  log1.rotation.z = Math.PI / 2;
  log1.rotation.y = 0.5;
  const log2 = addCyl(fireGroup, 0.09, 0.1, 0.98, 10, logMat, fx, 0.22, fz, ink);
  log2.rotation.z = Math.PI / 2;
  log2.rotation.y = -0.65;

  const flameOuterProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.2, 0.06],
    [0.26, 0.18],
    [0.19, 0.36],
    [0.1, 0.54],
    [0.03, 0.68],
    [0.0, 0.74],
  ];
  const flameInnerProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.14, 0.05],
    [0.18, 0.16],
    [0.12, 0.32],
    [0.04, 0.45],
    [0.0, 0.5],
  ];
  addLathe(fireGroup, flameOuterProfile, 12, fireTipMat, fx, 0.22, fz, null);
  const sideFlameA = addLathe(fireGroup, flameInnerProfile, 10, fireTipMat, fx - 0.14, 0.2, fz + 0.06, null);
  sideFlameA.rotation.z = 0.24;
  const sideFlameB = addLathe(fireGroup, flameInnerProfile, 10, fireTipMat, fx + 0.14, 0.2, fz - 0.05, null);
  sideFlameB.rotation.z = -0.22;
  addLathe(fireGroup, flameInnerProfile, 12, fireCoreMat, fx, 0.24, fz + 0.04, null);
  // Warm floating ember sparks above campfire
  addSphere(fireGroup, 0.04, fireCoreMat, fx - 0.12, 1.05, fz + 0.05, null);
  addSphere(fireGroup, 0.032, fireCoreMat, fx + 0.15, 1.18, fz - 0.08, null);

  // Cozy sitting log bench & soft camp pillows beside campfire
  addCyl(fireGroup, 0.24, 0.26, 1.54, 12, logMat, fx - 0.95, 0.24, fz - 0.85, ink).rotation.z = Math.PI / 2;
  addSphere(fireGroup, 0.22, buntingMats[0], 0.65, 0.15, -0.78, ink, [1.2, 0.55, 1.0]);
  addSphere(fireGroup, 0.2, buntingMats[2], -0.45, 0.14, -0.22, ink, [1.15, 0.55, 1.0]);

  // ---- SOUTH CAMP TRAILHEAD SIGN, WICKER PICNIC BASKET & LANTERN STUMP (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'camp_south_trailhead';
  root.add(southGroup);
  addCyl(southGroup, 0.07, 0.08, 2.25, 10, logMat, -2.55, 1.125, 4.1, ink);
  addRoundedBox(southGroup, 1.14, 0.28, 0.09, 0.05, tentMat, -2.15, 1.88, 4.1, ink);
  addRoundedBox(southGroup, 0.98, 0.26, 0.09, 0.05, buntingMats[2], -2.85, 1.52, 4.1, ink);
  // Tree stump with turned glowing camp lantern & rounded wicker picnic basket with curved handle
  addCyl(southGroup, 0.36, 0.42, 0.56, 14, logMat, 2.45, 0.28, 3.85, ink);
  addLathe(
    southGroup,
    [
      [0.0, 0.0],
      [0.14, 0.0],
      [0.12, 0.06],
      [0.14, 0.22],
      [0.11, 0.32],
      [0.16, 0.35],
      [0.0, 0.44],
    ],
    12,
    fireCoreMat,
    2.45,
    0.56,
    3.85,
    ink,
  );
  addRoundedBox(southGroup, 0.74, 0.42, 0.54, 0.08, logMat, 0.85, 0.21, 3.75, ink);
  addTubeCurve(
    southGroup,
    [
      [0.54, 0.42, 3.75],
      [0.64, 0.7, 3.75],
      [1.06, 0.7, 3.75],
      [1.16, 0.42, 3.75],
    ],
    0.028,
    logMat,
    14,
    6,
    ink,
  );

  return ctx.createHandle(bounds);
}

// ============================================================================
// 3. PETERNAKAN & LUMBUNG DESA (`farm_barn`)
// ============================================================================

export const FULL3D_FARM_BARN_25D_PALETTE = {
  wallCreamWood: 0xfae6b8,
  beamHoney: 0xdf9e64,
  floorPine: 0xefb46e,
  doorOak: 0xe6a66c,
  hayGold: 0xfad87c,
  wateringMint: 0x9cd8b8,
  windmillPink: 0xf09ea4,
  wheatHill: 0xf6d688,
  inkSepia: 0x82543a,
} as const;

export function computeFull3DFarmBarnBounds(floorY: number): Full3DRoomBounds {
  const width = 11.4;
  const depth = 9.8;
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
    defaultRadius: 3.72,
    minDistance: 1.5,
    maxDistance: 4.1,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.44,
  };
}

export function getFull3DFarmBarnFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'barn_west_watering_bucket', minX: -5.6, maxX: -3.6, minZ: -4.4, maxZ: -1.6},
    {id: 'barn_east_hay_stack', minX: 2.95, maxX: 5.6, minZ: -4.4, maxZ: -1.4},
    {id: 'barn_north_flanks', minX: -5.6, maxX: -2.0, minZ: -4.9, maxZ: -4.0},
    {id: 'barn_south_stall_crates', minX: -4.2, maxX: 4.2, minZ: 2.85, maxZ: 4.75},
  ];
}

function createBarnPlankWallTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const boards = 6;
    const bw = W / boards;
    for (let i = 0; i < boards; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fae6b8' : '#f4dca8';
      ctx.fillRect(i * bw, 0, bw, H);
      ctx.strokeStyle = 'rgba(130, 84, 58, 0.34)';
      ctx.lineWidth = 3;
      ctx.strokeRect(i * bw, 0, bw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.5, repeatY: 1, anisotropy});
}

function createBarnFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const planks = 7;
    const pw = W / planks;
    const tones = ['#efb46e', '#e8aa62', '#f4be7a', '#e4a25a'];
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = tones[i % tones.length];
      ctx.fillRect(i * pw, 0, pw, H);
      ctx.strokeStyle = '#9c6840';
      ctx.lineWidth = 3;
      ctx.strokeRect(i * pw, 0, pw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.2, repeatY: 2.0, anisotropy});
}

function createHayBaleTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fad87c';
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(7209);
    ctx.strokeStyle = '#d4a64c';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 65; i++) {
      const sx = rand() * W;
      const sy = rand() * H;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 18 + rand() * 14, sy + (rand() - 0.5) * 10);
      ctx.stroke();
    }
    // Twine bindings
    ctx.fillStyle = '#a8764a';
    ctx.fillRect(W * 0.28, 0, 8, H);
    ctx.fillRect(W * 0.72, 0, 8, H);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DFarmBarn(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DFarmBarnBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_FARM_BARN_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_farm_barn', floorY, [-2.2, 2.2, -4.5, 2.0], [0, 3.7, 0]);
  const {
    root,
    addBox,
    addCyl,
    addSphere,
    addCone,
    addTorus,
    addRoundedBox,
    addArchFrame,
    addLathe,
    addPottedFoliage,
    addSoftShadowDisc,
    createCelMat,
    trackGeo,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({
    seed: 9703,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -7.5, z: -10.0, scale: 1.15},
      {x: 7.5, z: -10.5, scale: 1.15},
    ],
  });

  const floorTex = trackTex(createBarnFloorTexture(maxAnisotropy));
  const wallTex = trackTex(createBarnPlankWallTexture(maxAnisotropy));
  const hayTex = trackTex(createHayBaleTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xc28648, flatness: 0.84, sunPool: true});
  const wallMat = createCelMat({colorHex: 0xffffff, map: wallTex, shadowTintHex: 0xdcc494, flatness: 0.86});
  const beamMat = createCelMat({colorHex: P.beamHoney, shadowTintHex: 0xb87a44, flatness: 0.8});
  const roofDarkMat = createCelMat({colorHex: 0xc88e5c, shadowTintHex: 0xa46e42, flatness: 0.84});
  const hayMat = createCelMat({colorHex: 0xffffff, map: hayTex, shadowTintHex: 0xd8b45c, flatness: 0.84});
  const mintMat = createCelMat({colorHex: P.wateringMint, shadowTintHex: 0x78b698, flatness: 0.84});
  const bucketMat = createCelMat({colorHex: 0xc8986c, shadowTintHex: 0xa4764e, flatness: 0.82});
  const metalMat = createCelMat({colorHex: 0xa6a8aa, shadowTintHex: 0x828488, flatness: 0.84});
  const wheatHillMat = createCelMat({colorHex: P.wheatHill, shadowTintHex: 0xdcb86a, flatness: 0.88, isOutdoor: true});
  const windmillMat = createCelMat({colorHex: P.windmillPink, shadowTintHex: 0xce7c82, flatness: 0.86, isOutdoor: true});
  const rugMat = createCelMat({colorHex: 0xf7e4d2, shadowTintHex: 0xdac2ae, flatness: 0.88});

  // ---- TIMBER POST-AND-BEAM BARN ARCHITECTURE ----
  const archGroup = new THREE.Group();
  archGroup.name = 'farm_barn_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'farm_barn_plank_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Woven country barn rug (y >= 0.025)
  const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 0.024, 2.2)), rugMat);
  rug.name = 'farm_barn_rug';
  rug.position.set(0, 0.026, 0.85);
  archGroup.add(rug);

  // North wall flanking wide double barn doors (-1.95..1.95, y=0..3.15)
  addBox(archGroup, 3.75, H, 0.24, wallMat, -3.825, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 3.75, H, 0.24, wallMat, 3.825, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 3.9, H - 3.15, 0.24, wallMat, 0, 3.15 + (H - 3.15) / 2, -halfD - 0.12, null);

  // South, West, East walls
  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, 0.24, H, D, wallMat, -halfW - 0.12, H / 2, 0, null);
  addBox(archGroup, 0.24, H, D, wallMat, halfW + 0.12, H / 2, 0, null);

  // Exposed timber beams, vertical posts, diagonal knee braces & pitched ceiling rafters
  addBox(archGroup, W, 0.28, 0.28, beamMat, 0, 3.65, -halfD + 0.14, ink);
  addBox(archGroup, W, 0.28, 0.28, beamMat, 0, 3.65, halfD - 0.14, ink);
  for (const px of [-halfW + 0.2, -2.05, 2.05, halfW - 0.2]) {
    addBox(archGroup, 0.26, 3.65, 0.26, beamMat, px, 1.825, -halfD + 0.14, ink);
  }
  for (const pz of [-halfD + 0.2, -1.5, 1.8, halfD - 0.2]) {
    addBox(archGroup, 0.26, 3.65, 0.26, beamMat, -halfW + 0.14, 1.825, pz, ink);
    addBox(archGroup, 0.26, 3.65, 0.26, beamMat, halfW - 0.14, 1.825, pz, ink);
  }
  // Diagonal barn knee braces
  for (const [bx, rotZ] of [
    [-4.85, -0.78],
    [4.85, 0.78],
  ]) {
    const brace = addBox(archGroup, 0.18, 1.15, 0.18, beamMat, bx, 3.22, -halfD + 0.18, ink);
    brace.rotation.z = rotZ;
  }
  // Pitched barn roof slopes
  const roofL = addBox(archGroup, 6.2, 0.16, D + 0.2, roofDarkMat, -halfW / 2, H - 0.25, 0, ink);
  roofL.rotation.z = 0.22;
  const roofR = addBox(archGroup, 6.2, 0.16, D + 0.2, roofDarkMat, halfW / 2, H - 0.25, 0, ink);
  roofR.rotation.z = -0.22;

  // ---- OPEN DOUBLE BARN DOORS & WHEAT FIELD + PINK WINDMILL VISTA ----
  const doorsGroup = new THREE.Group();
  doorsGroup.name = 'farm_barn_doors_and_windmill';
  root.add(doorsGroup);

  const buildBarnDoorLeaf = (hingeX: number, swingAngle: number) => {
    const dg = new THREE.Group();
    dg.position.set(hingeX, 0, -halfD + 0.1);
    dg.rotation.y = swingAngle;
    const dir = hingeX < 0 ? 1 : -1;
    addBox(dg, 1.85, 3.08, 0.12, beamMat, dir * 0.92, 1.54, 0, ink);
    addBox(dg, 1.55, 2.76, 0.14, wallMat, dir * 0.92, 1.54, 0, ink);
    // Z-brace cross timber
    addBox(dg, 1.65, 0.16, 0.16, beamMat, dir * 0.92, 1.54, 0, ink);
    const diag = addBox(dg, 1.95, 0.14, 0.16, beamMat, dir * 0.92, 2.25, 0, ink);
    diag.rotation.z = dir * 0.52;
    doorsGroup.add(dg);
  };
  buildBarnDoorLeaf(-1.95, 1.12);
  buildBarnDoorLeaf(1.95, -1.12);

  // Charming arched barn hayloft trim above double doors
  addArchFrame(doorsGroup, 1.15, 0.15, 0.12, 0.16, beamMat, 0, 3.38, -halfD + 0.08, ink);

  // Rolling golden wheat hill & sculpted pastel pink windmill outside North barn doors!
  addSphere(doorsGroup, 6.8, wheatHillMat, 0.5, -3.4, -12.4, null, [1.8, 0.8, 0.85]);
  addLathe(
    doorsGroup,
    [
      [0.0, 0.0],
      [0.65, 0.0],
      [0.44, 2.15],
      [0.5, 2.24],
      [0.0, 2.8],
    ],
    14,
    windmillMat,
    1.65,
    1.15,
    -10.8,
    ink,
  );
  addSphere(doorsGroup, 0.14, beamMat, 1.65, 3.3, -10.34, ink);
  for (let b = 0; b < 4; b++) {
    const blade = addRoundedBox(doorsGroup, 0.22, 1.45, 0.06, 0.04, windmillMat, 1.65, 3.3, -10.38, ink);
    blade.rotation.z = Math.PI / 4 + (b * Math.PI) / 2;
  }

  // ---- ROUNDED HAY BALES, MILK CHURN, OAK BARREL & WATERING CAN ----
  const propsGroup = new THREE.Group();
  propsGroup.name = 'farm_barn_hay_and_tools';
  root.add(propsGroup);

  // Soft pillowy rounded golden hay bales on East side
  addSoftShadowDisc(propsGroup, 4.0, -3.05, 1.15, 0.85);
  addRoundedBox(propsGroup, 1.72, 0.72, 1.05, 0.14, hayMat, 4.02, 0.36, -3.05, ink);
  addRoundedBox(propsGroup, 1.68, 0.72, 1.02, 0.14, hayMat, 4.06, 1.08, -3.05, ink);
  addRoundedBox(propsGroup, 1.55, 0.68, 0.96, 0.14, hayMat, 4.18, 0.34, -1.75, ink);

  // Pastel mint watering can, lathe-turned milk churn & curved oak barrel on West side
  addSoftShadowDisc(propsGroup, -4.35, -3.1, 0.95, 0.65);
  addCyl(propsGroup, 0.24, 0.28, 0.56, 14, mintMat, -4.55, 0.28, -2.95, ink);
  const spout = addCyl(propsGroup, 0.05, 0.08, 0.58, 8, mintMat, -4.92, 0.36, -2.95, ink);
  spout.rotation.z = 0.85;
  addTorus(propsGroup, 0.18, 0.035, 8, 16, mintMat, -4.55, 0.62, -2.95, ink);
  // Turned metal farm milk churn
  addLathe(
    propsGroup,
    [
      [0.0, 0.0],
      [0.2, 0.0],
      [0.21, 0.42],
      [0.12, 0.56],
      [0.14, 0.64],
      [0.0, 0.68],
    ],
    14,
    metalMat,
    -3.72,
    0.0,
    -2.55,
    ink,
  );
  // Bulged wooden farm barrel with metal hoops
  addLathe(
    propsGroup,
    [
      [0.0, 0.0],
      [0.24, 0.0],
      [0.32, 0.28],
      [0.26, 0.56],
      [0.0, 0.56],
    ],
    14,
    bucketMat,
    -3.65,
    0.0,
    -3.45,
    ink,
  );
  addTorus(propsGroup, 0.31, 0.024, 6, 16, metalMat, -3.65, 0.4, -3.45, null).rotation.x = Math.PI / 2;
  addTorus(propsGroup, 0.28, 0.024, 6, 16, metalMat, -3.65, 0.16, -3.45, null).rotation.x = Math.PI / 2;
  // Cheerful potted sunflowers flanking barn entrance
  const barnLeafMat = createCelMat({colorHex: 0x86c46a, shadowTintHex: 0x62a04a, flatness: 0.84});
  addPottedFoliage(propsGroup, -2.55, 0, -halfD + 0.55, 0.95, bucketMat, barnLeafMat, hayMat, ink);
  addPottedFoliage(propsGroup, 2.55, 0, -halfD + 0.55, 0.95, bucketMat, barnLeafMat, hayMat, ink);

  // ---- SOUTH WOODEN STALL GATE & ROUNDED HARVEST CRATES (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'farm_barn_south_harvest';
  root.add(southGroup);
  addRoundedBox(southGroup, 2.8, 1.15, 0.16, 0.05, beamMat, -1.8, 0.58, 3.85, ink);
  addRoundedBox(southGroup, 0.94, 0.56, 0.7, 0.06, beamMat, 1.65, 0.28, 3.75, ink);
  addRoundedBox(southGroup, 0.88, 0.52, 0.66, 0.06, beamMat, 2.75, 0.26, 3.75, ink);
  const appleMat = createCelMat({colorHex: 0xef7464, flatness: 0.84});
  for (let a = 0; a < 6; a++) {
    addSphere(southGroup, 0.125, appleMat, 1.42 + (a % 3) * 0.22, 0.62, 3.6 + Math.floor(a / 3) * 0.24, ink);
  }
  // Plump harvest pumpkin on second crate
  addSphere(southGroup, 0.22, createCelMat({colorHex: 0xf4a056, flatness: 0.84}), 2.75, 0.68, 3.75, ink, [1.15, 0.85, 1.15]);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 4. MERCUSUAR TEBING LAUT (`lighthouse_cliff`)
// ============================================================================

export const FULL3D_LIGHTHOUSE_CLIFF_25D_PALETTE = {
  wallCream: 0xfbf4df,
  wainscotOak: 0xe6a868,
  floorHoney: 0xf0b874,
  rugMint: 0xa2dfd0,
  rugWhite: 0xfaf7ee,
  seaTurquoise: 0x90dde2,
  cliffGrass: 0xc2df9c,
  brassGold: 0xe6ba5c,
  shellPink: 0xfac2c4,
  inkSepia: 0x7e563c,
} as const;

export function computeFull3DLighthouseCliffBounds(floorY: number): Full3DRoomBounds {
  const width = 11.2;
  const depth = 9.6;
  const height = 4.45;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 3.72,
    minDistance: 1.5,
    maxDistance: 4.05,
    targetY: floorY + 1.22,
    cameraY: floorY + 1.42,
  };
}

export function getFull3DLighthouseCliffFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'lh_north_telescope_window', minX: -3.0, maxX: 3.0, minZ: -4.8, maxZ: -3.75},
    {id: 'lh_west_shell_zone', minX: -5.6, maxX: -4.3, minZ: -3.2, maxZ: 2.5},
    {id: 'lh_east_spiral_stairs', minX: 3.65, maxX: 5.6, minZ: -3.2, maxZ: 3.4},
    {id: 'lh_south_captain_chest', minX: -4.2, maxX: 4.2, minZ: 2.8, maxZ: 4.65},
  ];
}

function createShiplapWallTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const boards = 8;
    const bw = W / boards;
    for (let i = 0; i < boards; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fbf4df' : '#f7eed4';
      ctx.fillRect(i * bw, 0, bw, H);
      ctx.strokeStyle = 'rgba(126, 86, 60, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i * bw, 0);
      ctx.lineTo(i * bw, H);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4, repeatY: 1, anisotropy});
}

function createMintStripedRugTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const bands = 8;
    const bw = W / bands;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#a2dfd0' : '#faf7ee';
      ctx.fillRect(i * bw, 0, bw, H);
    }
    ctx.strokeStyle = '#6da89a';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DLighthouseCliff(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DLighthouseCliffBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_LIGHTHOUSE_CLIFF_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_lighthouse_cliff', floorY, [-2.5, 2.5, -3.5, 2.2], [0, 3.5, 0]);
  const {
    root,
    addBox,
    addCyl,
    addSphere,
    addTorus,
    addRoundedBox,
    addArchFrame,
    addTubeCurve,
    addLathe,
    addPottedFoliage,
    createCelMat,
    registerEmissiveLampMat,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({seed: 9804, hideFenceAndBushes: true, treePositions: []});

  const floorTex = trackTex(createBarnFloorTexture(maxAnisotropy));
  const wallTex = trackTex(createShiplapWallTexture(maxAnisotropy));
  const rugTex = trackTex(createMintStripedRugTexture(maxAnisotropy));
  const glassTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xc88e4e, flatness: 0.84, sunPool: true});
  const wallMat = createCelMat({colorHex: 0xffffff, map: wallTex, shadowTintHex: 0xe2d6b6, flatness: 0.88});
  const ceilMat = createCelMat({colorHex: 0xfdf6e4, shadowTintHex: 0xe6dcc4, flatness: 0.9});
  const oakMat = createCelMat({colorHex: P.wainscotOak, shadowTintHex: 0xc28448, flatness: 0.82});
  const rugMat = createCelMat({colorHex: 0xffffff, map: rugTex, shadowTintHex: 0x82b8aa, flatness: 0.88});
  const mintShelfMat = createCelMat({colorHex: 0xd0e8d6, shadowTintHex: 0xadc8b4, flatness: 0.84});
  const seaMat = createCelMat({colorHex: P.seaTurquoise, shadowTintHex: 0x6cbac2, flatness: 0.9, isOutdoor: true});
  const cliffMat = createCelMat({colorHex: P.cliffGrass, shadowTintHex: 0x9ec078, flatness: 0.86, isOutdoor: true});
  const brassMat = createCelMat({colorHex: P.brassGold, shadowTintHex: 0xc4943c, flatness: 0.8});
  const shellPinkMat = createCelMat({colorHex: P.shellPink, flatness: 0.86});
  const shellLavMat = createCelMat({colorHex: 0xd2c0ec, flatness: 0.86});
  const leafMat = createCelMat({colorHex: 0x88cc76, flatness: 0.84});
  const lanternGlowMat = createCelMat({colorHex: 0xfff0a8, flatness: 0.94, emissiveBoost: 0.5});
  registerEmissiveLampMat(lanternGlowMat, 0.35, 0.92);
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // ---- COASTAL SHIPLAP GALLERY ARCHITECTURE ----
  const archGroup = new THREE.Group();
  archGroup.name = 'lighthouse_gallery_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'lighthouse_plank_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  const ceil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  archGroup.add(ceil);

  // North wall with arched coastal window opening (-1.7..1.7, y=1.18..3.55)
  addBox(archGroup, 3.9, H, 0.24, wallMat, -3.65, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 3.9, H, 0.24, wallMat, 3.65, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 3.4, 1.18, 0.24, wallMat, 0, 0.59, -halfD - 0.12, null);
  addBox(archGroup, 3.4, H - 3.55, 0.24, wallMat, 0, 3.55 + (H - 3.55) / 2, -halfD - 0.12, null);

  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, 0.24, H, D, wallMat, -halfW - 0.12, H / 2, 0, null);
  addBox(archGroup, 0.24, H, D, wallMat, halfW + 0.12, H / 2, 0, null);

  // Honey-oak wainscoting around all walls
  addBox(archGroup, W, 1.25, 0.08, oakMat, 0, 0.625, -halfD + 0.04, ink);
  addBox(archGroup, W, 1.25, 0.08, oakMat, 0, 0.625, halfD - 0.04, ink);
  addBox(archGroup, 0.08, 1.25, D, oakMat, -halfW + 0.04, 0.625, 0, ink);
  addBox(archGroup, 0.08, 1.25, D, oakMat, halfW - 0.04, 0.625, 0, ink);

  // Mint & white striped coastal floor rug (y >= 0.025)
  const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 0.024, 2.35)), rugMat);
  rug.name = 'lighthouse_coastal_rug';
  rug.position.set(0, 0.026, -0.35);
  archGroup.add(rug);

  // ---- ARCHED OCEAN WINDOW, SEA CLIFF VISTA & BRASS TELESCOPE ----
  const seaGroup = new THREE.Group();
  seaGroup.name = 'lighthouse_window_and_telescope';
  root.add(seaGroup);

  // True Curved Arched Coastal Window Frame & Mullions
  addRoundedBox(seaGroup, 3.78, 0.18, 0.36, 0.045, oakMat, 0, 1.22, -halfD + 0.12, ink);
  addArchFrame(seaGroup, 3.36, 0.76, 0.2, 0.26, oakMat, 0, 1.24, -halfD + 0.06, ink);
  addBox(seaGroup, 3.32, 0.1, 0.18, oakMat, 0, 2.48, -halfD + 0.04, ink);
  addBox(seaGroup, 0.1, 1.95, 0.18, oakMat, 0, 2.25, -halfD + 0.04, ink);
  const wGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.32, 2.32)), glassMat);
  wGlass.position.set(0, 2.38, -halfD);
  seaGroup.add(wGlass);

  // Sparkling Turquoise Ocean & Grassy Cliff outside window!
  const ocean = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(40, 24)), seaMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, -0.04, -17.5);
  seaGroup.add(ocean);
  addSphere(seaGroup, 5.2, cliffMat, 4.6, -1.2, -12.5, null, [1.4, 0.85, 0.9]);

  // Stepped Lathe-Turned Brass Tripod Telescope perched on windowsill
  const scopeX = -0.58;
  const scopeZ = -halfD + 0.18;
  for (let leg = 0; leg < 3; leg++) {
    const ang = (leg * Math.PI * 2) / 3;
    const lg = addCyl(seaGroup, 0.02, 0.026, 0.56, 8, brassMat, scopeX + Math.cos(ang) * 0.12, 1.54, scopeZ + Math.sin(ang) * 0.1, ink);
    lg.rotation.z = -Math.cos(ang) * 0.25;
    lg.rotation.x = Math.sin(ang) * 0.25;
  }
  const barrel = addLathe(
    seaGroup,
    [
      [0.0, 0.0],
      [0.036, 0.0],
      [0.042, 0.18],
      [0.062, 0.2],
      [0.068, 0.5],
      [0.095, 0.54],
      [0.1, 0.74],
      [0.085, 0.74],
    ],
    14,
    brassMat,
    scopeX - 0.28,
    1.8,
    scopeZ,
    ink,
  );
  barrel.rotation.z = -1.12;

  // ---- WEST SEASHELL SHELF, COASTAL FERN & EAST CURVED SPIRAL LIGHTHOUSE STAIRS ----
  const decorGroup = new THREE.Group();
  decorGroup.name = 'lighthouse_shells_and_stairs';
  root.add(decorGroup);

  addRoundedBox(decorGroup, 0.36, 0.1, 1.74, 0.035, mintShelfMat, -halfW + 0.2, 2.25, -1.1, ink);
  addRoundedBox(decorGroup, 0.24, 0.2, 0.1, 0.03, mintShelfMat, -halfW + 0.16, 2.1, -1.65, ink);
  addRoundedBox(decorGroup, 0.24, 0.2, 0.1, 0.03, mintShelfMat, -halfW + 0.16, 2.1, -0.55, ink);
  addSphere(decorGroup, 0.18, shellPinkMat, -halfW + 0.22, 2.44, -1.55, ink, [0.55, 1.0, 1.1]);
  addSphere(decorGroup, 0.15, shellLavMat, -halfW + 0.22, 2.42, -1.1, ink, [0.85, 0.9, 1.1]);
  addPottedFoliage(decorGroup, -halfW + 0.24, 2.3, -0.68, 0.58, oakMat, leafMat, null, ink);
  addPottedFoliage(decorGroup, -halfW + 0.65, 0, -2.75, 1.05, mintShelfMat, leafMat, shellPinkMat, ink);

  // Curved wooden spiral lighthouse stairs with rounded treads & continuous smooth tube handrail
  const stairRailPts: Array<[number, number, number]> = [];
  for (let st = 0; st < 8; st++) {
    const sy = 0.22 + st * 0.34;
    const sz = 2.6 - st * 0.52;
    addRoundedBox(decorGroup, 1.26, 0.16, 0.58, 0.05, oakMat, halfW - 0.68, sy, sz, ink);
    addCyl(decorGroup, 0.04, 0.045, 0.74, 8, oakMat, halfW - 1.24, sy + 0.39, sz, ink);
    stairRailPts.push([halfW - 1.24, sy + 0.78, sz]);
  }
  addTubeCurve(decorGroup, stairRailPts, 0.055, oakMat, 22, 8, ink);

  // ---- SOUTH CAPTAIN'S ARCHED SEA CHEST, HELM & FRESNEL SHIP LANTERN (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'lighthouse_south_captain_zone';
  root.add(southGroup);
  addRoundedBox(southGroup, 1.86, 0.82, 0.78, 0.08, oakMat, -1.45, 0.41, 3.85, ink);
  addRoundedBox(southGroup, 1.92, 0.14, 0.84, 0.05, brassMat, -1.45, 0.84, 3.85, ink);
  // Nautical ship steering wheel mounted on South wall
  addTorus(southGroup, 0.56, 0.06, 10, 22, oakMat, 1.55, 2.35, halfD - 0.16, ink);
  addSphere(southGroup, 0.12, brassMat, 1.55, 2.35, halfD - 0.15, ink);
  for (let sp = 0; sp < 8; sp++) {
    const spoke = addCyl(southGroup, 0.03, 0.03, 1.38, 8, oakMat, 1.55, 2.35, halfD - 0.16, ink);
    spoke.rotation.z = (sp * Math.PI) / 4;
  }
  // Turned Fresnel glowing brass ship lantern on rounded bench
  addRoundedBox(southGroup, 1.48, 0.46, 0.6, 0.07, mintShelfMat, 1.55, 0.23, 3.85, ink);
  addLathe(
    southGroup,
    [
      [0.0, 0.0],
      [0.16, 0.0],
      [0.14, 0.06],
      [0.16, 0.24],
      [0.14, 0.36],
      [0.18, 0.4],
      [0.0, 0.52],
    ],
    14,
    lanternGlowMat,
    2.05,
    0.46,
    3.85,
    ink,
  );

  // Coastal timber ceiling rafters & sculpted brass Fresnel pendant ship lamp
  for (let rz = -3.4; rz <= 3.41; rz += 1.7) {
    addRoundedBox(archGroup, W - 0.2, 0.16, 0.18, 0.04, oakMat, 0, H - 0.12, rz, ink);
  }
  addCyl(archGroup, 0.03, 0.03, 0.65, 8, brassMat, 0, H - 0.38, 0, ink);
  addLathe(
    archGroup,
    [
      [0.34, 0.0],
      [0.3, 0.12],
      [0.2, 0.24],
      [0.08, 0.32],
      [0.0, 0.34],
    ],
    16,
    brassMat,
    0,
    H - 0.84,
    0,
    ink,
  );
  addSphere(archGroup, 0.22, lanternGlowMat, 0, H - 0.92, 0, ink);

  // Nautical life-preserver ring on West wall + coiled rope & wooden barrel stool
  const buoy = addTorus(decorGroup, 0.46, 0.12, 10, 20, shellPinkMat, -halfW + 0.16, 2.25, 1.35, ink);
  buoy.rotation.y = Math.PI / 2;
  for (let b = 0; b < 4; b++) {
    const ba = (b * Math.PI) / 2;
    addRoundedBox(decorGroup, 0.26, 0.14, 0.14, 0.04, wallMat, -halfW + 0.16, 2.25 + Math.cos(ba) * 0.46, 1.35 + Math.sin(ba) * 0.46, ink);
  }
  // Rope coil & captain's stool near North-West corner
  addTorus(decorGroup, 0.28, 0.07, 8, 18, brassMat, -3.5, 0.09, -3.2, ink).rotation.x = Math.PI / 2;
  addTorus(decorGroup, 0.22, 0.065, 8, 18, brassMat, -3.5, 0.2, -3.2, ink).rotation.x = Math.PI / 2;
  addLathe(
    decorGroup,
    [
      [0.0, 0.0],
      [0.26, 0.0],
      [0.34, 0.28],
      [0.3, 0.56],
      [0.0, 0.56],
    ],
    14,
    oakMat,
    -3.6,
    0.0,
    0.95,
    ink,
  );
  addCyl(decorGroup, 0.34, 0.34, 0.07, 14, mintShelfMat, -3.6, 0.58, 0.95, ink);

  return ctx.createHandle(bounds);
}
