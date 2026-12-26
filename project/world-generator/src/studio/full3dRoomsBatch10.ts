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
import {buildDetailedCinemaArmchair} from './full3dDetailedProps';

/**
 * Full 3D Storybook Rooms — Batch 10 (Nightlife & Studio):
 *  1. `night_market` — Pasar Malam Lentera (cobblestone plaza, 4 pastel gabled stalls, glowing catenary lanterns, twilight horizon)
 *  2. `cinema_retro` — Bioskop Mini Retro (HALO CINEMA marquee, coral velvet curtains, popcorn cart, retro posters, concession jars)
 *  3. `music_studio` — Studio Musik & Rekaman (wood acoustic slats, geometric diffusers, control room window, 3 wall guitars, mint upright piano)
 *  4. `toy_workshop` — Bengkel Mainan & Robot (arched sunlit window, bunting, tool & gear pegboards, full cubby shelves with robots, trains & stars)
 */

// ============================================================================
// 1. PASAR MALAM LENTERA (`night_market`)
// ============================================================================

export const FULL3D_NIGHT_MARKET_25D_PALETTE = {
  cobbleWarm: 0xf4dcb8,
  cobbleCool: 0xc2b8d6,
  stallMint: 0x9cdbc0,
  stallCoral: 0xf29686,
  stallGold: 0xf5cc74,
  stallSky: 0x96c8e8,
  roofTerracotta: 0xd99e7c,
  lanternAmber: 0xffd074,
  lanternPeach: 0xffa87c,
  lanternCream: 0xfff0a4,
  twilightSky: 0x869ed4,
  inkSepia: 0x6f5356,
} as const;

export function computeFull3DNightMarketBounds(floorY: number): Full3DRoomBounds {
  const width = 12.2;
  const depth = 11.2;
  const height = 5.4;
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

export function getFull3DNightMarketFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'nm_west_stalls', minX: -6.1, maxX: -2.45, minZ: -5.4, maxZ: 3.6},
    {id: 'nm_east_stalls', minX: 2.45, maxX: 6.1, minZ: -5.4, maxZ: 3.6},
    {id: 'nm_north_distant_plaza', minX: -5.5, maxX: 5.5, minZ: -5.6, maxZ: -3.7},
    {id: 'nm_south_archway_bench', minX: -4.6, maxX: 4.6, minZ: 3.1, maxZ: 5.4},
  ];
}

function createCobblestonePlazaTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c8bed8';
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(4109);
    const tones = ['#f5dfb8', '#f0cfa8', '#e6c5b4', '#d8c4d4', '#f8e6c4'];
    const rows = 12;
    const rowH = H / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 8;
      const colW = W / cols;
      const offset = r % 2 === 0 ? 0 : colW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset + 3;
        const y = r * rowH + 3;
        const w = colW - 6;
        const h = rowH - 6;
        ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 8);
        ctx.fill();
        ctx.strokeStyle = '#927b8c';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.2, repeatY: 3.2, anisotropy});
}

function createAwningStripeTexture(
  colorA: string,
  colorB: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const stripes = 8;
    const sw = W / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * sw, 0, sw, H);
      ctx.strokeStyle = 'rgba(111, 83, 86, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i * sw, 0);
      ctx.lineTo(i * sw, H);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createStallSignTexture(
  title: string,
  bgCss: string,
  textCss: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const W = 384;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgCss;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#7e5a48';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.fillStyle = textCss;
    ctx.font = 'bold 40px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, W / 2, H / 2 + 2);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DNightMarket(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DNightMarketBounds(floorY);
  const P = FULL3D_NIGHT_MARKET_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext(
    'full3d_night_market',
    floorY,
    [-2.5, 2.5, -2.5, 2.5],
    [0, 3.6, -1.0],
  );
  const {
    root,
    addBox,
    addCyl,
    addSphere,
    addCone,
    addTorus,
    addRoundedBox,
    addArchFrame,
    addTubeCurve,
    addLathe,
    addPottedFoliage,
    addStorybookCottage,
    addSoftShadowDisc,
    createCelMat,
    registerEmissiveLampMat,
    trackGeo,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({
    seed: 9101,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -7.8, z: -8.5, scale: 1.25},
      {x: 7.8, z: -8.5, scale: 1.25},
      {x: -8.6, z: 6.8, scale: 1.15},
      {x: 8.6, z: 6.8, scale: 1.15},
    ],
  });

  const cobbleTex = trackTex(createCobblestonePlazaTexture(maxAnisotropy));
  const mintAwningTex = trackTex(createAwningStripeTexture('#8cd4b4', '#fff9eb', maxAnisotropy));
  const coralAwningTex = trackTex(createAwningStripeTexture('#f2927e', '#fff7e8', maxAnisotropy));
  const goldAwningTex = trackTex(createAwningStripeTexture('#f8cf6c', '#fff9ea', maxAnisotropy));
  const skyAwningTex = trackTex(createAwningStripeTexture('#8ec4e8', '#fffaf0', maxAnisotropy));

  const sweetSignTex = trackTex(createStallSignTexture('SWEET TREATS', '#fff5e2', '#b25852', maxAnisotropy));
  const teaSignTex = trackTex(createStallSignTexture('TEA & SNACKS', '#fff5e2', '#9e5246', maxAnisotropy));
  const spiceSignTex = trackTex(createStallSignTexture('SPICES', '#fff5e2', '#9c5c32', maxAnisotropy));
  const bakerySignTex = trackTex(createStallSignTexture('BAKERY', '#fff5e2', '#8c4e38', maxAnisotropy));

  const cobbleMat = createCelMat({
    colorHex: 0xffffff,
    map: cobbleTex,
    shadowTintHex: 0xb6a4c2,
    flatness: 0.88,
    sunPool: true,
    isOutdoor: true,
  });
  const centerCircleMat = createCelMat({
    colorHex: P.cobbleWarm,
    shadowTintHex: 0xd8ba98,
    flatness: 0.9,
    isOutdoor: true,
  });
  const mintMat = createCelMat({colorHex: P.stallMint, shadowTintHex: 0x7ab89e, flatness: 0.84, isOutdoor: true});
  const coralMat = createCelMat({colorHex: P.stallCoral, shadowTintHex: 0xd07468, flatness: 0.84, isOutdoor: true});
  const goldMat = createCelMat({colorHex: P.stallGold, shadowTintHex: 0xd6aa54, flatness: 0.84, isOutdoor: true});
  const skyMat = createCelMat({colorHex: P.stallSky, shadowTintHex: 0x74a6c8, flatness: 0.84, isOutdoor: true});
  const roofMat = createCelMat({colorHex: P.roofTerracotta, shadowTintHex: 0xb87e5e, flatness: 0.82, isOutdoor: true});
  const woodMat = createCelMat({colorHex: 0xe6b47e, shadowTintHex: 0xc2905c, flatness: 0.82, isOutdoor: true});
  const counterGlowMat = createCelMat({
    colorHex: 0xfff2c6,
    flatness: 0.92,
    emissiveBoost: 0.35,
    isOutdoor: true,
  });
  registerEmissiveLampMat(counterGlowMat, 0.35, 0.72);
  const windowGlowMat = createCelMat({
    colorHex: 0xffe496,
    flatness: 0.92,
    emissiveBoost: 0.45,
    isOutdoor: true,
  });
  registerEmissiveLampMat(windowGlowMat, 0.45, 0.85);
  const potMat = createCelMat({colorHex: 0xe29274, shadowTintHex: 0xc07258, flatness: 0.82, isOutdoor: true});
  const bushMat = createCelMat({colorHex: 0x90cc8a, shadowTintHex: 0x6ea86a, flatness: 0.84, isOutdoor: true});
  const hillMat = createCelMat({colorHex: 0x8ea2cf, shadowTintHex: 0x7286b6, flatness: 0.9, isOutdoor: true});
  const cordMat = createCelMat({colorHex: 0x5c4a58, flatness: 0.9, isOutdoor: true});

  const lanternAmberMat = createCelMat({
    colorHex: P.lanternAmber,
    flatness: 0.92,
    emissiveBoost: 0.55,
    isOutdoor: true,
  });
  const lanternPeachMat = createCelMat({
    colorHex: P.lanternPeach,
    flatness: 0.92,
    emissiveBoost: 0.52,
    isOutdoor: true,
  });
  const lanternCreamMat = createCelMat({
    colorHex: P.lanternCream,
    flatness: 0.92,
    emissiveBoost: 0.58,
    isOutdoor: true,
  });
  registerEmissiveLampMat(lanternAmberMat, 0.55, 0.92);
  registerEmissiveLampMat(lanternPeachMat, 0.52, 0.88);
  registerEmissiveLampMat(lanternCreamMat, 0.58, 0.95);

  // ---- COBBLESTONE MARKET SQUARE (OPEN OUTDOOR PERIMETER) ----
  const plazaGroup = new THREE.Group();
  plazaGroup.name = 'night_market_plaza_arch';
  root.add(plazaGroup);

  const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(24, 40)), cobbleMat);
  ground.name = 'night_market_cobble_ground';
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  plazaGroup.add(ground);

  // Warm central circular cobble medallion (y >= 0.025)
  const centerMedallion = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.1, 2.15, 0.024, 32)),
    centerCircleMat,
  );
  centerMedallion.name = 'night_market_plaza_medallion';
  centerMedallion.position.set(0, 0.025, 0.15);
  plazaGroup.add(centerMedallion);
  addTorus(plazaGroup, 2.12, 0.032, 8, 32, woodMat, 0, 0.03, 0.15, null).rotation.x = Math.PI / 2;

  // Distant twilight pastel village & hills on North horizon (natural outdoor perimeter)
  const horizonGroup = new THREE.Group();
  horizonGroup.name = 'night_market_twilight_horizon';
  root.add(horizonGroup);
  addSphere(horizonGroup, 6.2, hillMat, -8.2, -1.6, -15.5, null, [1.5, 0.72, 0.85]);
  addSphere(horizonGroup, 7.0, hillMat, 0.5, -2.0, -17.0, null, [1.6, 0.78, 0.85]);
  addSphere(horizonGroup, 6.4, hillMat, 9.0, -1.5, -15.2, null, [1.5, 0.72, 0.85]);

  // Distant pastel storybook gabled cottages with arched doors, chimneys & glowing windows
  const bgVillageMats = [mintMat, coralMat, goldMat, skyMat];
  const bgCottages = [
    {x: -4.2, z: -10.2, w: 2.1, h: 2.35, d: 1.75},
    {x: -1.75, z: -11.6, w: 1.85, h: 2.05, d: 1.6},
    {x: 1.85, z: -11.5, w: 1.95, h: 2.2, d: 1.65},
    {x: 4.35, z: -10.0, w: 2.15, h: 2.45, d: 1.8},
  ];
  bgCottages.forEach((c, idx) => {
    addStorybookCottage(
      horizonGroup,
      c.x,
      0,
      c.z,
      c.w,
      c.h,
      c.d,
      bgVillageMats[idx % 4],
      roofMat,
      woodMat,
      windowGlowMat,
      ink,
    );
    addSphere(horizonGroup, 0.72, bushMat, c.x - c.w * 0.65, 0.42, c.z + 0.55, 0x5c8a5a, [1.2, 0.85, 1.0]);
  });

  // Helper to build a detailed pastel storybook market stall facing inward toward the plaza
  const buildMarketStall = (
    parent: THREE.Object3D,
    opts: {
      x: number;
      z: number;
      facingRight: boolean;
      wallMat: THREE.Material;
      awningTex: THREE.CanvasTexture;
      signTex: THREE.CanvasTexture;
      wDepth: number;
      lenZ: number;
      h: number;
      hasStools?: boolean;
      jarColors: number[];
    },
  ) => {
    const sg = new THREE.Group();
    sg.position.set(opts.x, 0, opts.z);
    if (!opts.facingRight) sg.rotation.y = Math.PI;
    parent.add(sg);

    const w = opts.wDepth;
    const l = opts.lenZ;
    const h = opts.h;
    addSoftShadowDisc(sg, 0.1, 0, w * 0.65, l * 0.55);

    // Rounded storybook stall body & chamfered timber corner posts
    addRoundedBox(sg, w, h, l, 0.09, opts.wallMat, 0, h / 2, 0, ink);
    addRoundedBox(sg, w + 0.14, 0.2, l + 0.14, 0.04, woodMat, 0, 0.1, 0, ink);
    for (const pz of [-l / 2 + 0.12, l / 2 - 0.12]) {
      addRoundedBox(sg, 0.16, h + 0.15, 0.16, 0.035, woodMat, w / 2, (h + 0.15) / 2, pz, ink);
    }

    // Overhanging pitched roof eaves & sculpted gables
    addRoundedBox(sg, w + 0.36, 0.16, l + 0.34, 0.045, roofMat, 0, h + 0.32, 0, ink);
    const roofSlopeL = addRoundedBox(sg, w * 0.74, 0.15, l + 0.32, 0.045, roofMat, -w * 0.22, h + 0.56, 0, ink);
    roofSlopeL.rotation.z = 0.48;
    const roofSlopeR = addRoundedBox(sg, w * 0.74, 0.15, l + 0.32, 0.045, roofMat, w * 0.22, h + 0.56, 0, ink);
    roofSlopeR.rotation.z = -0.48;
    addCyl(sg, 0.09, 0.09, l + 0.38, 10, woodMat, 0, h + 0.84, 0, ink).rotation.x = Math.PI / 2;

    // Warm glowing arched attic dormer window on facade
    const atticArch = addArchFrame(sg, 0.36, 0.24, 0.06, 0.08, woodMat, w / 2 + 0.05, h + 0.16, 0, ink);
    atticArch.rotation.y = Math.PI / 2;
    addCyl(sg, 0.17, 0.17, 0.07, 12, windowGlowMat, w / 2 + 0.04, h + 0.38, 0, null).rotation.z = Math.PI / 2;

    // Recessed warm glowing shop interior window & rounded counter shelf
    addRoundedBox(sg, 0.16, 1.32, l * 0.78, 0.05, counterGlowMat, w / 2 + 0.01, 1.56, 0, ink);
    addRoundedBox(sg, 0.56, 0.12, l * 0.84, 0.04, woodMat, w / 2 + 0.19, 0.94, 0, ink);

    // Striped slanted awning + scalloped trim balls
    const awningMat = createCelMat({
      colorHex: 0xffffff,
      map: opts.awningTex,
      shadowTintHex: 0xcab8b0,
      flatness: 0.86,
      isOutdoor: true,
    });
    const awning = addRoundedBox(sg, 1.0, 0.09, l * 0.88, 0.03, awningMat, w / 2 + 0.38, 2.34, 0, ink);
    awning.rotation.z = -0.34;
    for (let i = -3; i <= 3; i++) {
      addSphere(sg, 0.095, opts.wallMat, w / 2 + 0.82, 2.16, i * (l * 0.115), ink, [0.85, 0.9, 1.1]);
    }

    // Rounded wooden signboard above awning
    const signMat = createCelMat({
      colorHex: 0xffffff,
      map: opts.signTex,
      flatness: 0.9,
      isOutdoor: true,
    });
    addRoundedBox(sg, 0.12, 0.54, l * 0.74, 0.05, woodMat, w / 2 + 0.06, 2.86, 0, ink);
    const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(l * 0.68, 0.44)), signMat);
    signFace.position.set(w / 2 + 0.13, 2.86, 0);
    signFace.rotation.y = Math.PI / 2;
    sg.add(signFace);

    // Interior shelves + lathe-turned candy/spice apothecary jars on counter
    addRoundedBox(sg, 0.24, 0.065, l * 0.68, 0.02, woodMat, w / 2 + 0.06, 1.48, 0, ink);
    addRoundedBox(sg, 0.24, 0.065, l * 0.68, 0.02, woodMat, w / 2 + 0.06, 1.84, 0, ink);
    const jarProfile: Array<[number, number]> = [
      [0.0, 0.0],
      [0.07, 0.0],
      [0.092, 0.05],
      [0.088, 0.15],
      [0.062, 0.19],
      [0.072, 0.21],
      [0.0, 0.22],
    ];
    for (let j = 0; j < 4; j++) {
      const jz = -l * 0.24 + j * (l * 0.16);
      const jMat = createCelMat({
        colorHex: opts.jarColors[j % opts.jarColors.length],
        flatness: 0.86,
        isOutdoor: true,
      });
      addLathe(sg, jarProfile, 12, jMat, w / 2 + 0.13, 1.51, jz, ink);
      addSphere(sg, 0.032, woodMat, w / 2 + 0.13, 1.75, jz, null);
      addLathe(sg, jarProfile, 12, jMat, w / 2 + 0.26, 0.99, jz * 0.85, ink);
      addSphere(sg, 0.03, woodMat, w / 2 + 0.26, 1.22, jz * 0.85, null);
    }

    // Optional rounded wooden counter stools with footrest rings
    if (opts.hasStools) {
      for (const sz of [-0.44, 0.44]) {
        addCyl(sg, 0.19, 0.17, 0.07, 14, woodMat, w / 2 + 0.56, 0.56, sz, ink);
        addTorus(sg, 0.13, 0.018, 6, 14, woodMat, w / 2 + 0.56, 0.22, sz, null).rotation.x = Math.PI / 2;
        for (let leg = 0; leg < 3; leg++) {
          const ang = (leg * Math.PI * 2) / 3;
          addCyl(
            sg,
            0.025,
            0.032,
            0.54,
            8,
            woodMat,
            w / 2 + 0.56 + Math.cos(ang) * 0.11,
            0.27,
            sz + Math.sin(ang) * 0.11,
            ink,
          );
        }
      }
    }

    // Sculpted terracotta potted foliage flanking stall corner
    addPottedFoliage(sg, w / 2 + 0.3, 0, l / 2 + 0.18, 0.92, potMat, bushMat, lanternPeachMat, ink);
  };

  // West Stalls (Sweet Treats + Tea & Snacks)
  const westStalls = new THREE.Group();
  westStalls.name = 'night_market_west_stalls';
  root.add(westStalls);
  buildMarketStall(westStalls, {
    x: -4.45,
    z: 1.05,
    facingRight: true,
    wallMat: mintMat,
    awningTex: mintAwningTex,
    signTex: sweetSignTex,
    wDepth: 2.1,
    lenZ: 3.1,
    h: 3.35,
    hasStools: false,
    jarColors: [0xffb4c8, 0xffe484, 0xa8e0c8, 0xcab6f2],
  });
  buildMarketStall(westStalls, {
    x: -4.45,
    z: -2.65,
    facingRight: true,
    wallMat: coralMat,
    awningTex: coralAwningTex,
    signTex: teaSignTex,
    wDepth: 2.1,
    lenZ: 2.9,
    h: 3.15,
    hasStools: true,
    jarColors: [0xf6b888, 0xffe094, 0xb8dca4, 0xf29ca8],
  });

  // East Stalls (Bakery + Spices)
  const eastStalls = new THREE.Group();
  eastStalls.name = 'night_market_east_stalls';
  root.add(eastStalls);
  buildMarketStall(eastStalls, {
    x: 4.45,
    z: 1.05,
    facingRight: false,
    wallMat: skyMat,
    awningTex: skyAwningTex,
    signTex: bakerySignTex,
    wDepth: 2.1,
    lenZ: 3.1,
    h: 3.35,
    hasStools: false,
    jarColors: [0xf6ca88, 0xffb2be, 0x9ed8ec, 0xeed896],
  });
  buildMarketStall(eastStalls, {
    x: 4.45,
    z: -2.65,
    facingRight: false,
    wallMat: goldMat,
    awningTex: goldAwningTex,
    signTex: spiceSignTex,
    wDepth: 2.1,
    lenZ: 2.9,
    h: 3.15,
    hasStools: true,
    jarColors: [0xee926e, 0xf8d46e, 0xa2cc7e, 0xd8a6e2],
  });

  // ---- OVERHEAD CATENARY FESTIVAL LANTERN STRINGS ----
  const lanternsGroup = new THREE.Group();
  lanternsGroup.name = 'night_market_lantern_strings';
  root.add(lanternsGroup);
  const lanternMats = [lanternPeachMat, lanternCreamMat, lanternAmberMat];
  const lanternRows = [
    {z: 1.5, yEnd: 4.25, sag: 0.72, count: 7},
    {z: -1.4, yEnd: 4.1, sag: 0.68, count: 7},
    {z: -4.2, yEnd: 3.95, sag: 0.62, count: 6},
  ];
  const lanternProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.08, 0.02],
    [0.18, 0.08],
    [0.24, 0.19],
    [0.24, 0.27],
    [0.18, 0.37],
    [0.09, 0.43],
    [0.0, 0.45],
  ];
  for (const row of lanternRows) {
    const pts: Array<[number, number, number]> = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const lx = THREE.MathUtils.lerp(-3.55, 3.55, t);
      const ly = row.yEnd - Math.sin(t * Math.PI) * row.sag;
      pts.push([lx, ly, row.z]);
    }
    addTubeCurve(lanternsGroup, pts, 0.02, cordMat, 20, 6, null);
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));

    for (let i = 0; i < row.count; i++) {
      const t = (i + 0.65) / (row.count + 0.3);
      const p = curve.getPoint(t);
      addCyl(lanternsGroup, 0.012, 0.012, 0.16, 6, cordMat, p.x, p.y - 0.08, p.z, null);
      addLathe(
        lanternsGroup,
        lanternProfile,
        14,
        lanternMats[(i + Math.round(Math.abs(row.z))) % lanternMats.length],
        p.x,
        p.y - 0.57,
        p.z,
        0x9e5f3c,
      );
      addCyl(lanternsGroup, 0.09, 0.09, 0.045, 10, woodMat, p.x, p.y - 0.13, p.z, ink);
      addCyl(lanternsGroup, 0.08, 0.08, 0.045, 10, woodMat, p.x, p.y - 0.58, p.z, ink);
      // Hanging golden tassel under each paper lantern
      addCyl(lanternsGroup, 0.018, 0.036, 0.16, 8, goldMat, p.x, p.y - 0.68, p.z, null);
    }
  }

  // ---- SOUTH ENTRANCE ARCH & BISTRO BENCH (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'night_market_south_archway';
  root.add(southGroup);
  addCyl(southGroup, 0.14, 0.17, 3.6, 12, woodMat, -2.9, 1.8, 4.45, ink);
  addCyl(southGroup, 0.14, 0.17, 3.6, 12, woodMat, 2.9, 1.8, 4.45, ink);
  addTubeCurve(
    southGroup,
    [
      [-3.35, 3.68, 4.45],
      [-1.7, 3.48, 4.45],
      [0, 3.44, 4.45],
      [1.7, 3.48, 4.45],
      [3.35, 3.68, 4.45],
    ],
    0.15,
    roofMat,
    20,
    8,
    ink,
  );
  addRoundedBox(southGroup, 5.8, 0.16, 0.18, 0.04, woodMat, 0, 3.1, 4.45, ink);
  for (let i = -2; i <= 2; i++) {
    addLathe(
      southGroup,
      lanternProfile,
      12,
      lanternMats[Math.abs(i) % 3],
      i * 1.15,
      2.56,
      4.45,
      0x9e5f3c,
    );
  }
  // Rounded wooden street bench on south-west
  addRoundedBox(southGroup, 1.65, 0.12, 0.56, 0.04, woodMat, -1.65, 0.48, 3.78, ink);
  addRoundedBox(southGroup, 1.65, 0.46, 0.09, 0.04, woodMat, -1.65, 0.78, 4.02, ink);
  addRoundedBox(southGroup, 0.12, 0.48, 0.48, 0.03, woodMat, -2.35, 0.24, 3.78, ink);
  addRoundedBox(southGroup, 0.12, 0.48, 0.48, 0.03, woodMat, -0.95, 0.24, 3.78, ink);

  // Rounded storybook street food cart on south-east
  addRoundedBox(southGroup, 1.48, 0.86, 0.74, 0.07, coralMat, 1.75, 0.58, 3.85, ink);
  addRoundedBox(southGroup, 1.58, 0.1, 0.84, 0.035, woodMat, 1.75, 1.04, 3.85, ink);
  addTorus(southGroup, 0.26, 0.045, 8, 16, woodMat, 1.12, 0.28, 3.85, ink);
  addTorus(southGroup, 0.26, 0.045, 8, 16, woodMat, 2.38, 0.28, 3.85, ink);
  addCyl(southGroup, 0.04, 0.04, 1.1, 8, woodMat, 1.08, 1.58, 3.52, ink);
  addCyl(southGroup, 0.04, 0.04, 1.1, 8, woodMat, 2.42, 1.58, 3.52, ink);
  addRoundedBox(southGroup, 1.72, 0.16, 0.98, 0.06, goldMat, 1.75, 2.16, 3.85, ink);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. BIOSKOP MINI RETRO (`cinema_retro`)
// ============================================================================

export const FULL3D_CINEMA_RETRO_25D_PALETTE = {
  wallBlush: 0xfbe2d4,
  stripeCoral: 0xf4a088,
  stripeCream: 0xfde8b8,
  wainscotOak: 0xe6a868,
  curtainRose: 0xf29682,
  screenCream: 0xfcf8ea,
  carpetRose: 0xe89c94,
  carpetGold: 0xfce08a,
  popcornRed: 0xe86e5e,
  chalkGreen: 0x4b5c54,
  inkSepia: 0x7b5244,
} as const;

export function computeFull3DCinemaRetroBounds(floorY: number): Full3DRoomBounds {
  const width = 11.4;
  const depth = 9.8;
  const height = 4.5;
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
    targetY: floorY + 1.22,
    cameraY: floorY + 1.42,
  };
}

export function getFull3DCinemaRetroFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'cinema_north_stage', minX: -5.5, maxX: 5.5, minZ: -4.9, maxZ: -3.6},
    {id: 'cinema_west_popcorn', minX: -5.5, maxX: -3.6, minZ: -2.2, maxZ: 2.2},
    {id: 'cinema_east_concession', minX: 3.7, maxX: 5.5, minZ: -3.2, maxZ: 2.4},
    {id: 'cinema_seats_west', minX: -3.55, maxX: -1.45, minZ: -1.65, maxZ: 4.15},
    {id: 'cinema_seats_east', minX: 1.45, maxX: 3.55, minZ: -1.65, maxZ: 4.15},
  ];
}

function createCinemaPlankFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const planks = 8;
    const pw = W / planks;
    const shades = ['#f0bc7e', '#e8b070', '#f4c68c', '#e4a664'];
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = shades[i % shades.length];
      ctx.fillRect(i * pw, 0, pw, H);
      ctx.strokeStyle = '#b47c4c';
      ctx.lineWidth = 3;
      ctx.strokeRect(i * pw, 0, pw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.4, repeatY: 2.0, anisotropy});
}

function createCinemaMarqueeTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff5dc';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#925e48';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.fillStyle = '#fde28a';
    ctx.strokeStyle = '#8b523e';
    ctx.lineWidth = 6;
    ctx.font = 'bold 54px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('HALO CINEMA', W / 2, H / 2 + 3);
    ctx.fillText('HALO CINEMA', W / 2, H / 2 + 3);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createMoviePosterTexture(
  title: string,
  skyCss: string,
  motif: 'cat' | 'sun' | 'now',
  anisotropy: number,
): THREE.CanvasTexture {
  const W = 256;
  const H = 360;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = skyCss;
    ctx.fillRect(0, 0, W, H);
    if (motif === 'cat') {
      ctx.fillStyle = '#d8cbb8';
      ctx.beginPath();
      ctx.arc(W / 2, H + 10, 125, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fff7e8';
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.64, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5e443c';
      ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, W / 2, 64);
    } else if (motif === 'sun') {
      ctx.fillStyle = '#b4dca2';
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
      ctx.fillStyle = '#fde074';
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.56, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6c5240';
      ctx.font = 'bold 32px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, W / 2, 68);
    } else {
      ctx.fillStyle = '#f8f2e4';
      ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NOW', W / 2, 110);
      ctx.fillText('SHOWING', W / 2, 165);
      ctx.fillStyle = '#fde088';
      ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('★ SPACE CAT ★', W / 2, 245);
    }
    ctx.strokeStyle = '#926046';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createCinemaFriezeStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const bands = 6;
    const bw = W / bands;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f4a088' : '#fde8b8';
      ctx.fillRect(i * bw, 0, bw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 5, repeatY: 1, anisotropy});
}

export function buildFull3DCinemaRetro(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DCinemaRetroBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_CINEMA_RETRO_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_cinema_retro', floorY, [-3.0, 3.0, -3.0, 2.5], [0, 3.5, 0]);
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
    addSoftShadowDisc,
    createCelMat,
    registerEmissiveLampMat,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({seed: 9202, hideFenceAndBushes: true, treePositions: []});

  const floorTex = trackTex(createCinemaPlankFloorTexture(maxAnisotropy));
  const marqueeTex = trackTex(createCinemaMarqueeTexture(maxAnisotropy));
  const friezeTex = trackTex(createCinemaFriezeStripeTexture(maxAnisotropy));
  const spaceCatTex = trackTex(createMoviePosterTexture('SPACE CAT', '#7c92c2', 'cat', maxAnisotropy));
  const sunnyDayTex = trackTex(createMoviePosterTexture('SUNNY DAY', '#d8f0fc', 'sun', maxAnisotropy));
  const nowShowingTex = trackTex(createMoviePosterTexture('NOW SHOWING', '#4b5c54', 'now', maxAnisotropy));
  const glassTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xc88e58, flatness: 0.84, sunPool: true});
  const wallMat = createCelMat({colorHex: P.wallBlush, shadowTintHex: 0xdec0b0, flatness: 0.88});
  const ceilingMat = createCelMat({colorHex: 0xd9a89c, shadowTintHex: 0xc29084, flatness: 0.9});
  const friezeMat = createCelMat({colorHex: 0xffffff, map: friezeTex, shadowTintHex: 0xd49682, flatness: 0.88});
  const wainscotMat = createCelMat({colorHex: P.wainscotOak, shadowTintHex: 0xc6884c, flatness: 0.82});
  const curtainMat = createCelMat({colorHex: P.curtainRose, shadowTintHex: 0xd07462, flatness: 0.82});
  const goldTrimMat = createCelMat({colorHex: P.carpetGold, shadowTintHex: 0xdcc06a, flatness: 0.86});
  const carpetMat = createCelMat({colorHex: P.carpetRose, shadowTintHex: 0xcc7e76, flatness: 0.86});
  const screenMat = createCelMat({colorHex: P.screenCream, flatness: 0.94, emissiveBoost: 0.25});
  const screenFrameMat = createCelMat({colorHex: 0x76645e, shadowTintHex: 0x5c4c46, flatness: 0.82});
  const marqueeMat = createCelMat({colorHex: 0xffffff, map: marqueeTex, flatness: 0.92, emissiveBoost: 0.28});
  const bulbMat = createCelMat({colorHex: 0xfff3b6, flatness: 0.94, emissiveBoost: 0.65});
  registerEmissiveLampMat(bulbMat, 0.55, 0.95);
  registerEmissiveLampMat(screenMat, 0.22, 0.65);
  const popcornRedMat = createCelMat({colorHex: P.popcornRed, shadowTintHex: 0xc45042, flatness: 0.82});
  const creamMat = createCelMat({colorHex: 0xfdf4dc, shadowTintHex: 0xdfd2b6, flatness: 0.86});
  const leafMat = createCelMat({colorHex: 0x7ec274, shadowTintHex: 0x5ea058, flatness: 0.82});
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // ---- AUDITORIUM SHELL ----
  const archGroup = new THREE.Group();
  archGroup.name = 'cinema_retro_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'cinema_hardwood_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  const ceil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  archGroup.add(ceil);

  // Walls + wainscoting + upper striped frieze
  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, -halfD - 0.12, null);
  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, 0.24, H, D, wallMat, -halfW - 0.12, H / 2, 0, null);
  addBox(archGroup, 0.24, H, D, wallMat, halfW + 0.12, H / 2, 0, null);

  // Wainscoting panels around all walls
  addBox(archGroup, W, 1.05, 0.08, wainscotMat, 0, 0.525, -halfD + 0.04, ink);
  addBox(archGroup, W, 1.05, 0.08, wainscotMat, 0, 0.525, halfD - 0.04, ink);
  addBox(archGroup, 0.08, 1.05, D, wainscotMat, -halfW + 0.04, 0.525, 0, ink);
  addBox(archGroup, 0.08, 1.05, D, wainscotMat, halfW - 0.04, 0.525, 0, ink);

  // Upper striped retro frieze along top of walls
  addBox(archGroup, W, 0.85, 0.1, friezeMat, 0, H - 0.425, -halfD + 0.05, ink);
  addBox(archGroup, W, 0.85, 0.1, friezeMat, 0, H - 0.425, halfD - 0.05, ink);
  addBox(archGroup, 0.1, 0.85, D, friezeMat, -halfW + 0.05, H - 0.425, 0, ink);
  addBox(archGroup, 0.1, 0.85, D, friezeMat, halfW - 0.05, H - 0.425, 0, ink);

  // Rose-pink scalloped aisle carpet runner (y >= 0.025)
  const runner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.024, D - 1.4)), carpetMat);
  runner.name = 'cinema_aisle_runner';
  runner.position.set(0, 0.026, 0.35);
  archGroup.add(runner);
  addBox(archGroup, 0.09, 0.028, D - 1.4, goldTrimMat, -1.24, 0.028, 0.35, null);
  addBox(archGroup, 0.09, 0.028, D - 1.4, goldTrimMat, 1.24, 0.028, 0.35, null);

  // ---- NORTH PROSCENIUM STAGE, SCREEN, CURTAINS & HALO CINEMA MARQUEE ----
  const stageGroup = new THREE.Group();
  stageGroup.name = 'cinema_screen_and_marquee';
  root.add(stageGroup);

  // Rounded retro screen frame + illuminated silver screen + Art Deco arched proscenium trim
  addRoundedBox(stageGroup, 6.24, 2.98, 0.2, 0.12, screenFrameMat, 0, 1.92, -halfD + 0.16, ink);
  addRoundedBox(stageGroup, 5.76, 2.6, 0.08, 0.08, screenMat, 0, 1.92, -halfD + 0.27, null);
  addArchFrame(stageGroup, 6.45, 0.95, 0.16, 0.22, goldTrimMat, 0, 0.04, -halfD + 0.34, ink);

  // Velvet curtain folds left & right + scalloped top pelmet swags + curved golden tiebacks
  for (let i = 0; i < 5; i++) {
    addCyl(stageGroup, 0.22, 0.27, 3.35, 12, curtainMat, -3.22 + i * 0.19, 1.72, -halfD + 0.44, ink);
    addCyl(stageGroup, 0.22, 0.27, 3.35, 12, curtainMat, 3.22 - i * 0.19, 1.72, -halfD + 0.44, ink);
  }
  for (let s = -2; s <= 2; s++) {
    addSphere(stageGroup, 0.56, curtainMat, s * 1.15, 3.32, -halfD + 0.46, ink, [1.3, 0.62, 0.52]);
    addTubeCurve(
      stageGroup,
      [
        [s * 1.15 - 0.55, 3.36, -halfD + 0.68],
        [s * 1.15, 3.04, -halfD + 0.72],
        [s * 1.15 + 0.55, 3.36, -halfD + 0.68],
      ],
      0.032,
      goldTrimMat,
      14,
      6,
      null,
    );
  }
  addTorus(stageGroup, 0.28, 0.048, 8, 16, goldTrimMat, -2.95, 1.25, -halfD + 0.58, null);
  addTorus(stageGroup, 0.28, 0.048, 8, 16, goldTrimMat, 2.95, 1.25, -halfD + 0.58, null);

  // HALO CINEMA rounded illuminated marquee sign & 19 marquee bulbs
  addRoundedBox(stageGroup, 4.72, 0.76, 0.24, 0.14, goldTrimMat, 0, 3.92, -halfD + 0.36, ink);
  const marqueeFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.45, 0.62)), marqueeMat);
  marqueeFace.position.set(0, 3.92, -halfD + 0.49);
  stageGroup.add(marqueeFace);
  for (let b = -7; b <= 7; b++) {
    addSphere(stageGroup, 0.068, bulbMat, b * 0.33, 4.32, -halfD + 0.45, null);
    addSphere(stageGroup, 0.058, bulbMat, b * 0.33, 3.52, -halfD + 0.45, null);
  }
  // Sculpted Art Deco tulip wall sconces flanking proscenium
  const sconceProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.08, 0.04],
    [0.14, 0.18],
    [0.18, 0.34],
    [0.14, 0.36],
  ];
  for (const sx of [-3.75, 3.75]) {
    addLathe(stageGroup, sconceProfile, 12, bulbMat, sx, 2.22, -halfD + 0.26, ink);
    addRoundedBox(stageGroup, 0.12, 0.2, 0.18, 0.04, goldTrimMat, sx, 2.14, -halfD + 0.18, ink);
  }

  // ---- WEST WALL: SCULPTED POPCORN CART & RETRO MOVIE POSTERS ----
  const westGroup = new THREE.Group();
  westGroup.name = 'cinema_popcorn_and_posters';
  root.add(westGroup);

  const pCart = new THREE.Group();
  pCart.position.set(-4.35, 0, 0.35);
  pCart.rotation.y = Math.PI / 2;
  westGroup.add(pCart);
  addSoftShadowDisc(pCart, 0, 0, 0.85, 0.6);
  addRoundedBox(pCart, 1.18, 0.84, 0.76, 0.08, popcornRedMat, 0, 0.82, 0, ink);
  addRoundedBox(pCart, 0.68, 0.5, 0.08, 0.06, creamMat, 0, 0.82, 0.38, ink);
  // Curved brass push handle on cart side
  addTubeCurve(
    pCart,
    [
      [0.58, 1.02, -0.26],
      [0.82, 1.08, -0.22],
      [0.85, 1.08, 0.22],
      [0.58, 1.02, 0.26],
    ],
    0.028,
    goldTrimMat,
    14,
    6,
    ink,
  );
  // Glass popcorn chamber + turned brass kettle + fluffy popcorn mound + domed scalloped canopy
  addBox(pCart, 1.05, 0.82, 0.68, glassMat, 0, 1.64, 0, null);
  for (const cx of [-0.5, 0.5]) {
    for (const cz of [-0.32, 0.32]) {
      addCyl(pCart, 0.035, 0.035, 0.84, 8, goldTrimMat, cx, 1.64, cz, ink);
    }
  }
  addLathe(
    pCart,
    [
      [0.0, 0.0],
      [0.12, 0.02],
      [0.16, 0.12],
      [0.14, 0.22],
      [0.0, 0.24],
    ],
    12,
    goldTrimMat,
    0,
    1.62,
    0,
    ink,
  );
  for (let p = 0; p < 12; p++) {
    addSphere(pCart, 0.14, goldTrimMat, -0.34 + (p % 6) * 0.135, 1.32 + Math.floor(p / 6) * 0.12, p % 2 === 0 ? -0.1 : 0.12, null);
  }
  addRoundedBox(pCart, 1.28, 0.24, 0.88, 0.09, popcornRedMat, 0, 2.15, 0, ink);
  addSphere(pCart, 0.12, goldTrimMat, 0, 2.34, 0, ink);
  // Side tray with 2 striped popcorn buckets
  addRoundedBox(pCart, 0.44, 0.07, 0.58, 0.03, creamMat, -0.76, 1.24, 0, ink);
  for (const bz of [-0.14, 0.14]) {
    addCyl(pCart, 0.11, 0.08, 0.24, 12, popcornRedMat, -0.76, 1.38, bz, ink);
    addSphere(pCart, 0.115, goldTrimMat, -0.76, 1.54, bz, null);
  }
  // Spoked wheels with hubcaps
  for (const wx of [-0.36, 0.36]) {
    for (const wz of [-0.4, 0.4]) {
      addTorus(pCart, 0.36, 0.04, 8, 18, wainscotMat, wx, 0.38, wz, ink);
      addSphere(pCart, 0.065, goldTrimMat, wx, 0.38, wz, ink);
    }
  }

  // Framed retro movie posters on West wall with rounded oak frames
  const posterA = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.12, 1.54)),
    createCelMat({colorHex: 0xffffff, map: spaceCatTex, flatness: 0.9}),
  );
  posterA.position.set(-halfW + 0.13, 2.38, -1.65);
  posterA.rotation.y = Math.PI / 2;
  westGroup.add(posterA);
  addRoundedBox(westGroup, 0.1, 1.68, 1.26, 0.05, wainscotMat, -halfW + 0.06, 2.38, -1.65, ink);

  const posterB = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.12, 1.54)),
    createCelMat({colorHex: 0xffffff, map: sunnyDayTex, flatness: 0.9}),
  );
  posterB.position.set(-halfW + 0.13, 2.38, 0.85);
  posterB.rotation.y = Math.PI / 2;
  westGroup.add(posterB);
  addRoundedBox(westGroup, 0.1, 1.68, 1.26, 0.05, wainscotMat, -halfW + 0.06, 2.38, 0.85, ink);

  // ---- EAST WALL: TURNED CONCESSION CANDY JARS, NOW SHOWING BOARD & POTTED FOLIAGE ----
  const eastGroup = new THREE.Group();
  eastGroup.name = 'cinema_concession_and_plant';
  root.add(eastGroup);

  const candyColors = [0xffb4c6, 0xffe484, 0xa8e2cc, 0xcab8f2, 0x9cd4f2];
  const candyJarProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.11, 0.0],
    [0.15, 0.09],
    [0.145, 0.24],
    [0.105, 0.31],
    [0.12, 0.34],
    [0.0, 0.36],
  ];
  for (let row = 0; row < 3; row++) {
    const sy = 1.28 + row * 0.68;
    addRoundedBox(eastGroup, 0.4, 0.09, 2.24, 0.03, wainscotMat, halfW - 0.22, sy, -0.6, ink);
    for (let j = 0; j < 4; j++) {
      const jz = -1.35 + j * 0.5;
      const jm = createCelMat({colorHex: candyColors[(row * 3 + j) % candyColors.length], flatness: 0.86});
      addLathe(eastGroup, candyJarProfile, 12, jm, halfW - 0.22, sy + 0.04, jz, ink);
      addSphere(eastGroup, 0.045, creamMat, halfW - 0.22, sy + 0.42, jz, ink);
    }
  }
  const boardMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.45, 1.85)),
    createCelMat({colorHex: 0xffffff, map: nowShowingTex, flatness: 0.9}),
  );
  boardMesh.position.set(halfW - 0.13, 2.38, 1.55);
  boardMesh.rotation.y = -Math.PI / 2;
  eastGroup.add(boardMesh);
  addRoundedBox(eastGroup, 0.1, 2.0, 1.6, 0.05, wainscotMat, halfW - 0.06, 2.38, 1.55, ink);

  // Lush potted foliage at East-North corner
  addPottedFoliage(eastGroup, halfW - 0.65, 0, -2.85, 1.35, creamMat, leafMat, goldTrimMat, ink);

  // ---- MULTI-ROW TIERED VELVET CINEMA SEATING (12 PLUSH ARMCHAIRS IN 3 ROWS) & PROJECTOR BOOTH ----
  const southGroup = new THREE.Group();
  southGroup.name = 'cinema_south_seating_zone';
  root.add(southGroup);

  // Subtle tiered wooden risers under Row 2 & Row 3 (flanking central carpet aisle x in [-1.45, +1.45])
  for (const side of [-2.50, 2.50]) {
    addRoundedBox(southGroup, 2.15, 0.14, 1.32, 0.03, wainscotMat, side, 0.07, 1.15, ink);
    addRoundedBox(southGroup, 2.15, 0.28, 1.42, 0.03, wainscotMat, side, 0.14, 3.45, ink);
  }
  // Golden aisle step-lights flanking the rose carpet runner
  for (const lz of [-1.2, 0.0, 1.2, 2.4, 3.5]) {
    for (const lx of [-1.30, 1.30]) {
      addSphere(southGroup, 0.045, bulbMat, lx, 0.06, lz, null);
    }
  }
  // 12 Sculpted Plush Velvet Cinema Armchairs (3 rows × 4 seats: 2 West wing + 2 East wing)
  const cinemaRows: Array<{z: number; riserY: number}> = [
    {z: -1.10, riserY: 0.0},
    {z: 1.15, riserY: 0.14},
    {z: 3.45, riserY: 0.28},
  ];
  const seatXs = [-3.02, -1.96, 1.96, 3.02];
  let seatIndex = 0;
  for (const row of cinemaRows) {
    for (const sx of seatXs) {
      seatIndex++;
      const snack = seatIndex % 3 === 1 ? 'popcorn' : seatIndex % 3 === 2 ? 'soda' : 'none';
      buildDetailedCinemaArmchair(ctx, southGroup, {
        name: `cinema_seat_${seatIndex}`,
        x: sx,
        y: row.riserY,
        z: row.z,
        velvetMat: curtainMat,
        woodMat: wainscotMat,
        goldMat: goldTrimMat,
        popcornMat: popcornRedMat,
        creamMat,
        inkHex: ink,
        snack,
      });
    }
  }
  // Arched projector booth window & warm projector lens
  addRoundedBox(southGroup, 2.46, 1.14, 0.18, 0.1, wainscotMat, 0, 3.05, halfD - 0.12, ink);
  addBox(southGroup, 2.1, 0.82, 0.1, glassMat, 0, 3.05, halfD - 0.16, null);
  addCyl(southGroup, 0.16, 0.16, 0.22, 14, bulbMat, 0, 3.05, halfD - 0.24, ink).rotation.x = Math.PI / 2;

  return ctx.createHandle(bounds);
}

// ============================================================================
// 3. STUDIO MUSIK & REKAMAN (`music_studio`)
// ============================================================================

export const FULL3D_MUSIC_STUDIO_25D_PALETTE = {
  wallCream: 0xfbf4e4,
  slatOak: 0xe6a862,
  slatDark: 0xd08e48,
  diffuserPeach: 0xf0c6a4,
  diffuserTerra: 0xe49876,
  pianoMint: 0xa6dec2,
  pianoMintDark: 0x80bc9e,
  lampCoral: 0xefa07e,
  floorHoney: 0xf2b870,
  inkSepia: 0x7c543c,
} as const;

export function computeFull3DMusicStudioBounds(floorY: number): Full3DRoomBounds {
  const width = 11.4;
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

export function getFull3DMusicStudioFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'ms_north_booth_wall', minX: -5.5, maxX: 5.5, minZ: -4.8, maxZ: -3.95},
    {id: 'ms_west_guitar_zone', minX: -5.5, maxX: -4.1, minZ: -3.2, maxZ: 2.2},
    {id: 'ms_east_piano_cymbal', minX: 3.25, maxX: 5.5, minZ: -2.4, maxZ: 2.2},
    {id: 'ms_south_sofa_amp', minX: -4.2, maxX: 4.2, minZ: 2.75, maxZ: 4.65},
  ];
}

function createStudioDiffuserTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fae8d4';
    ctx.fillRect(0, 0, W, H);
    const cells = 2;
    const cs = W / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const x = c * cs;
        const y = r * cs;
        ctx.fillStyle = '#f2caa8';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cs, y);
        ctx.lineTo(x + cs / 2, y + cs / 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e8b68e';
        ctx.beginPath();
        ctx.moveTo(x + cs, y);
        ctx.lineTo(x + cs, y + cs);
        ctx.lineTo(x + cs / 2, y + cs / 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#9c6e50';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, cs, cs);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cs, y + cs);
        ctx.moveTo(x + cs, y);
        ctx.lineTo(x, y + cs);
        ctx.stroke();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 3, anisotropy});
}

function createControlRoomBackdropTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f6ecd4';
    ctx.fillRect(0, 0, W, H);
    // EQ Monitor screen left
    ctx.fillStyle = '#9ea6a0';
    ctx.fillRect(42, 34, 178, 126);
    ctx.strokeStyle = '#6c5a4e';
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 34, 178, 126);
    const barHeights = [72, 95, 58, 102, 84, 62];
    barHeights.forEach((bh, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#a8e4a8' : '#f4e696';
      ctx.fillRect(58 + idx * 25, 150 - bh, 16, bh);
    });
    // Fader panel right
    ctx.fillStyle = '#eee4ce';
    ctx.fillRect(284, 42, 168, 118);
    ctx.strokeRect(284, 42, 168, 118);
    for (let f = 0; f < 5; f++) {
      const fx = 306 + f * 30;
      ctx.strokeStyle = '#7e6c5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx, 58);
      ctx.lineTo(fx, 144);
      ctx.stroke();
      ctx.fillStyle = '#b4b8b2';
      ctx.fillRect(fx - 8, 72 + (f % 3) * 22, 16, 12);
    }
    // Mixing desk silhouette along bottom
    ctx.fillStyle = '#c4c2ba';
    ctx.fillRect(16, 186, W - 32, 62);
    ctx.strokeRect(16, 186, W - 32, 62);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createStudioFloorPlanksTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const cols = 8;
    const cw = W / cols;
    const tones = ['#f4bc74', '#eeb268', '#f6c480', '#eaa85c'];
    for (let i = 0; i < cols; i++) {
      ctx.fillStyle = tones[i % tones.length];
      ctx.fillRect(i * cw, 0, cw, H);
      ctx.strokeStyle = '#bc7e46';
      ctx.lineWidth = 3;
      ctx.strokeRect(i * cw, 0, cw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.5, repeatY: 2.0, anisotropy});
}

export function buildFull3DMusicStudio(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DMusicStudioBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_MUSIC_STUDIO_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_music_studio', floorY, [-3.0, 3.0, -3.0, 2.2], [0, 3.6, 0]);
  const {
    root,
    addBox,
    addCyl,
    addSphere,
    addTorus,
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

  ctx.buildSkyAndBackyard({seed: 9303, hideFenceAndBushes: true, treePositions: []});

  const floorTex = trackTex(createStudioFloorPlanksTexture(maxAnisotropy));
  const diffuserTex = trackTex(createStudioDiffuserTexture(maxAnisotropy));
  const controlTex = trackTex(createControlRoomBackdropTexture(maxAnisotropy));
  const glassTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xc88a48, flatness: 0.84, sunPool: true});
  const wallMat = createCelMat({colorHex: P.wallCream, shadowTintHex: 0xe2d6be, flatness: 0.88});
  const slatMat = createCelMat({colorHex: P.slatOak, shadowTintHex: P.slatDark, flatness: 0.82});
  const diffuserMat = createCelMat({colorHex: 0xffffff, map: diffuserTex, shadowTintHex: 0xd4a482, flatness: 0.84});
  const foamTerraMat = createCelMat({colorHex: P.diffuserTerra, shadowTintHex: 0xc47858, flatness: 0.82});
  const pianoMintMat = createCelMat({colorHex: P.pianoMint, shadowTintHex: P.pianoMintDark, flatness: 0.82});
  const lampCoralMat = createCelMat({colorHex: P.lampCoral, shadowTintHex: 0xcc7c5c, flatness: 0.82});
  const bulbGlowMat = createCelMat({colorHex: 0xfff5c8, flatness: 0.94, emissiveBoost: 0.55});
  const onAirMat = createCelMat({colorHex: 0xf46c60, flatness: 0.94, emissiveBoost: 0.6});
  registerEmissiveLampMat(bulbGlowMat, 0.5, 0.92);
  registerEmissiveLampMat(onAirMat, 0.55, 0.95);
  const ivoryMat = createCelMat({colorHex: 0xfffcf2, flatness: 0.9});
  const ebonyMat = createCelMat({colorHex: 0x4e423c, flatness: 0.82});
  const brassMat = createCelMat({colorHex: 0xf4cf72, shadowTintHex: 0xd0a84c, flatness: 0.82});
  const creamRugMat = createCelMat({colorHex: 0xf6e6c4, shadowTintHex: 0xd8c6a0, flatness: 0.88});
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // ---- STUDIO ROOM SHELL ----
  const archGroup = new THREE.Group();
  archGroup.name = 'music_studio_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'music_studio_oak_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  const ceil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), wallMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  archGroup.add(ceil);

  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, -halfD - 0.12, null);
  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, 0.24, H, D, wallMat, -halfW - 0.12, H / 2, 0, null);
  addBox(archGroup, 0.24, H, D, wallMat, halfW + 0.12, H / 2, 0, null);

  // Baseboards
  addBox(archGroup, W, 0.18, 0.08, slatMat, 0, 0.09, -halfD + 0.04, ink);
  addBox(archGroup, W, 0.18, 0.08, slatMat, 0, 0.09, halfD - 0.04, ink);
  addBox(archGroup, 0.08, 0.18, D, slatMat, -halfW + 0.04, 0.09, 0, ink);
  addBox(archGroup, 0.08, 0.18, D, slatMat, halfW - 0.04, 0.09, 0, ink);

  // Round acoustic studio floor rug (y >= 0.025)
  const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.65, 1.65, 0.024, 32)), creamRugMat);
  rug.name = 'music_studio_rug';
  rug.position.set(0, 0.026, 0.15);
  archGroup.add(rug);
  addTorus(archGroup, 1.65, 0.032, 8, 32, pianoMintMat, 0, 0.03, 0.15, null).rotation.x = Math.PI / 2;

  // ---- NORTH ACOUSTIC SLATS, DIFFUSER WALL & CONTROL ROOM WINDOW ----
  const boothGroup = new THREE.Group();
  boothGroup.name = 'music_studio_control_booth';
  root.add(boothGroup);

  // Vertical honey-oak acoustic slats across left 70% of North wall
  for (let sx = -halfW + 0.22; sx <= 2.35; sx += 0.26) {
    // Skip window middle opening
    if (sx > -2.35 && sx < 2.05) {
      addBox(boothGroup, 0.16, 1.22, 0.1, slatMat, sx, 0.61, -halfD + 0.06, ink);
      addBox(boothGroup, 0.16, 1.4, 0.1, slatMat, sx, H - 0.7, -halfD + 0.06, ink);
    } else {
      addBox(boothGroup, 0.16, H - 0.18, 0.1, slatMat, sx, H / 2, -halfD + 0.06, ink);
    }
  }
  // Geometric cream-peach diffuser panel on North-East section
  addBox(boothGroup, 3.1, H - 0.2, 0.1, diffuserMat, 4.05, H / 2, -halfD + 0.06, ink);

  // Rounded Framed Control Room Window + Console Backdrop
  addRoundedBox(boothGroup, 4.72, 2.12, 0.22, 0.1, slatMat, -0.15, 2.22, -halfD + 0.1, ink);
  const consoleBackdrop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.25, 1.68)),
    createCelMat({colorHex: 0xffffff, map: controlTex, flatness: 0.92}),
  );
  consoleBackdrop.position.set(-0.15, 2.22, -halfD + 0.19);
  boothGroup.add(consoleBackdrop);
  const winGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.25, 1.68)), glassMat);
  winGlass.position.set(-0.15, 2.22, -halfD + 0.24);
  boothGroup.add(winGlass);
  // Glowing rounded ON AIR sign box above control window
  addRoundedBox(boothGroup, 1.18, 0.36, 0.18, 0.1, onAirMat, -0.15, 3.56, -halfD + 0.18, ink);

  // 5 Sculpted Coral Dome Studio Pendant Lamps overhead (turned lathe shades)
  const lampsGroup = new THREE.Group();
  lampsGroup.name = 'music_studio_pendant_lamps';
  root.add(lampsGroup);
  const domeShadeProfile: Array<[number, number]> = [
    [0.44, 0.0],
    [0.41, 0.12],
    [0.32, 0.24],
    [0.16, 0.34],
    [0.08, 0.39],
    [0.0, 0.4],
  ];
  const lampCoords: Array<[number, number, number]> = [
    [-3.6, 3.55, 0.4],
    [-2.0, 3.38, -2.5],
    [0.0, 3.45, -0.4],
    [2.2, 3.38, -2.5],
    [3.6, 3.55, 0.4],
  ];
  for (const [lx, ly, lz] of lampCoords) {
    addCyl(lampsGroup, 0.025, 0.025, H - (ly + 0.2), 8, lampCoralMat, lx, (H + ly + 0.2) / 2, lz, ink);
    addLathe(lampsGroup, domeShadeProfile, 16, lampCoralMat, lx, ly - 0.14, lz, ink);
    addSphere(lampsGroup, 0.17, bulbGlowMat, lx, ly - 0.1, lz, null);
  }

  // ---- WEST WALL: 3 SCULPTED PASTEL ACOUSTIC GUITARS ON WALL RACK ----
  const guitarsGroup = new THREE.Group();
  guitarsGroup.name = 'music_studio_wall_guitars';
  root.add(guitarsGroup);
  addRoundedBox(guitarsGroup, 0.14, 0.24, 3.44, 0.05, slatMat, -halfW + 0.08, 2.95, -0.4, ink);
  const guitarBodies = [
    {z: -1.45, hex: 0xa6dec2},
    {z: -0.4, hex: 0xfbf4e4},
    {z: 0.65, hex: 0xfce08c},
  ];
  for (const g of guitarBodies) {
    const gm = createCelMat({colorHex: g.hex, flatness: 0.84});
    addCyl(guitarsGroup, 0.35, 0.35, 0.15, 18, gm, -halfW + 0.2, 1.56, g.z, ink).rotation.z = Math.PI / 2;
    addCyl(guitarsGroup, 0.27, 0.27, 0.15, 18, gm, -halfW + 0.2, 1.98, g.z, ink).rotation.z = Math.PI / 2;
    addCyl(guitarsGroup, 0.095, 0.095, 0.17, 14, ebonyMat, -halfW + 0.22, 1.85, g.z, null).rotation.z = Math.PI / 2;
    addTorus(guitarsGroup, 0.125, 0.016, 6, 16, brassMat, -halfW + 0.28, 1.85, g.z, null).rotation.y = Math.PI / 2;
    addRoundedBox(guitarsGroup, 0.09, 0.92, 0.11, 0.025, slatMat, -halfW + 0.2, 2.66, g.z, ink);
    addRoundedBox(guitarsGroup, 0.1, 0.24, 0.18, 0.04, gm, -halfW + 0.2, 3.18, g.z, ink);
    addRoundedBox(guitarsGroup, 0.06, 0.08, 0.24, 0.02, ebonyMat, -halfW + 0.28, 1.48, g.z, null);
  }
  const studioLeafMat = createCelMat({colorHex: 0x82c67c, shadowTintHex: 0x62a45e, flatness: 0.84});
  addPottedFoliage(guitarsGroup, -halfW + 0.68, 0, -3.55, 1.15, lampCoralMat, studioLeafMat, null, ink);

  // ---- EAST WALL: ROUNDED MINT UPRIGHT PIANO, HI-HAT CYMBAL & ACOUSTIC FOAM PANEL ----
  const pianoGroup = new THREE.Group();
  pianoGroup.name = 'music_studio_upright_piano';
  root.add(pianoGroup);
  addSoftShadowDisc(pianoGroup, halfW - 0.9, 0.35, 0.95, 1.25);

  const pX = halfW - 0.72;
  const pZ = 0.45;
  addRoundedBox(pianoGroup, 0.7, 1.48, 1.94, 0.07, pianoMintMat, pX, 0.74, pZ, ink);
  addRoundedBox(pianoGroup, 0.78, 0.12, 2.04, 0.04, pianoMintMat, pX - 0.02, 1.52, pZ, ink);
  // Music desk & cream sheet music perched above keys
  const sheet = addRoundedBox(pianoGroup, 0.05, 0.32, 0.56, 0.02, ivoryMat, pX - 0.38, 1.26, pZ, ink);
  sheet.rotation.z = 0.24;
  // Keyboard bed + ivory & ebony keys
  addRoundedBox(pianoGroup, 0.48, 0.18, 1.9, 0.05, pianoMintMat, pX - 0.46, 0.84, pZ, ink);
  addRoundedBox(pianoGroup, 0.34, 0.06, 1.72, 0.02, ivoryMat, pX - 0.48, 0.94, pZ, ink);
  for (let k = -6; k <= 6; k++) {
    if (Math.abs(k) % 4 === 2) continue;
    addBox(pianoGroup, 0.2, 0.05, 0.07, ebonyMat, pX - 0.42, 0.99, pZ + k * 0.125, null);
  }
  // Turned support legs + 3 brass pedals
  addCyl(pianoGroup, 0.07, 0.05, 0.78, 10, pianoMintMat, pX - 0.62, 0.39, pZ - 0.82, ink);
  addCyl(pianoGroup, 0.07, 0.05, 0.78, 10, pianoMintMat, pX - 0.62, 0.39, pZ + 0.82, ink);
  for (const pz of [-0.14, 0, 0.14]) {
    addRoundedBox(pianoGroup, 0.18, 0.05, 0.065, 0.02, brassMat, pX - 0.38, 0.1, pZ + pz, ink);
  }
  // Hi-hat cymbal stand with lathe-profiled bell cymbals next to piano
  addCyl(pianoGroup, 0.025, 0.03, 1.45, 8, ebonyMat, pX - 0.38, 0.74, -1.22, ink);
  const cymbalProfile: Array<[number, number]> = [
    [0.36, 0.0],
    [0.24, 0.025],
    [0.12, 0.05],
    [0.06, 0.09],
    [0.0, 0.095],
  ];
  addLathe(pianoGroup, cymbalProfile, 16, brassMat, pX - 0.38, 1.44, -1.22, ink);
  addCyl(pianoGroup, 0.36, 0.32, 0.03, 16, brassMat, pX - 0.38, 1.38, -1.22, ink);

  // Rounded terracotta geometric acoustic foam wall panel above piano
  addRoundedBox(pianoGroup, 0.12, 1.48, 2.68, 0.05, foamTerraMat, halfW - 0.08, 2.75, 0.45, ink);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      addRoundedBox(
        pianoGroup,
        0.09,
        0.38,
        0.56,
        0.05,
        lampCoralMat,
        halfW - 0.14,
        2.25 + r * 0.48,
        -0.48 + c * 0.62,
        ink,
      );
    }
  }

  // ---- SOUTH STUDIO LOUNGE & TURNED MIC STAND (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'music_studio_south_lounge';
  root.add(southGroup);
  addRoundedBox(southGroup, 2.48, 0.42, 0.96, 0.12, pianoMintMat, -1.55, 0.38, 3.85, ink);
  addRoundedBox(southGroup, 2.48, 0.66, 0.28, 0.12, pianoMintMat, -1.55, 0.8, 4.22, ink);
  addRoundedBox(southGroup, 0.26, 0.56, 0.94, 0.1, pianoMintMat, -2.68, 0.52, 3.85, ink);
  addRoundedBox(southGroup, 0.26, 0.56, 0.94, 0.1, pianoMintMat, -0.42, 0.52, 3.85, ink);
  addSphere(southGroup, 0.22, lampCoralMat, -2.15, 0.72, 3.88, ink, [1.1, 0.95, 0.6]);
  addSphere(southGroup, 0.22, brassMat, -0.95, 0.72, 3.88, ink, [1.1, 0.95, 0.6]);
  // Vintage condenser mic stand with curved cable & vinyl turntable console on south-east
  addCyl(southGroup, 0.2, 0.24, 0.06, 14, ebonyMat, 0.95, 0.04, 3.6, ink);
  addCyl(southGroup, 0.025, 0.025, 1.55, 8, ebonyMat, 0.95, 0.82, 3.6, ink);
  addLathe(
    southGroup,
    [
      [0.0, 0.0],
      [0.06, 0.02],
      [0.085, 0.1],
      [0.08, 0.2],
      [0.0, 0.24],
    ],
    12,
    brassMat,
    0.95,
    1.52,
    3.55,
    ink,
  );
  addTubeCurve(
    southGroup,
    [
      [0.95, 1.5, 3.58],
      [1.15, 0.95, 3.72],
      [1.35, 0.14, 3.85],
      [1.8, 0.1, 3.95],
    ],
    0.016,
    ebonyMat,
    14,
    6,
    null,
  );
  addRoundedBox(southGroup, 1.88, 0.92, 0.66, 0.06, slatMat, 2.55, 0.46, 4.0, ink);
  addCyl(southGroup, 0.24, 0.24, 0.04, 16, ebonyMat, 2.35, 0.96, 4.0, ink);
  addRoundedBox(southGroup, 0.56, 0.78, 0.48, 0.06, ebonyMat, 3.85, 0.39, 3.92, ink);
  addCyl(southGroup, 0.18, 0.18, 0.05, 14, brassMat, 3.85, 0.44, 3.67, null).rotation.x = Math.PI / 2;

  return ctx.createHandle(bounds);
}

// ============================================================================
// 4. BENGKEL MAINAN & ROBOT (`toy_workshop`)
// ============================================================================

export const FULL3D_TOY_WORKSHOP_25D_PALETTE = {
  wallCream: 0xfbf0c8,
  wainscotButter: 0xf6e4b6,
  shelfOak: 0xe6ad74,
  floorHoney: 0xf0b46c,
  pegMint: 0xc2d8d0,
  pegYellow: 0xf8dc8c,
  robotBlue: 0x9ec4d8,
  trainCoral: 0xf29c94,
  starYellow: 0xfde27e,
  inkSepia: 0x825b44,
} as const;

export function computeFull3DToyWorkshopBounds(floorY: number): Full3DRoomBounds {
  const width = 11.4;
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

export function getFull3DToyWorkshopFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'tw_north_window_wall', minX: -5.5, maxX: 5.5, minZ: -4.8, maxZ: -3.9},
    {id: 'tw_west_cubbies', minX: -5.6, maxX: -4.1, minZ: -4.2, maxZ: 3.6},
    {id: 'tw_east_cubbies', minX: 4.1, maxX: 5.6, minZ: -4.2, maxZ: 3.6},
    {id: 'tw_south_workbench', minX: -3.8, maxX: 3.8, minZ: 2.85, maxZ: 4.65},
  ];
}

function createPegboardTexture(bgCss: string, dotCss: string, anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 192;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgCss;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = dotCss;
    for (let y = 18; y < H - 10; y += 22) {
      for (let x = 18; x < W - 10; x += 22) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#8c664e';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createWorkshopPlankWallTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const strips = 8;
    const sw = W / strips;
    for (let i = 0; i < strips; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fbf0c8' : '#f7e6b8';
      ctx.fillRect(i * sw, 0, sw, H);
      ctx.strokeStyle = 'rgba(156, 118, 84, 0.26)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i * sw, 0);
      ctx.lineTo(i * sw, H);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4, repeatY: 1, anisotropy});
}

export function buildFull3DToyWorkshop(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DToyWorkshopBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_TOY_WORKSHOP_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_toy_workshop', floorY, [-2.5, 2.5, -3.5, 2.2], [0, 3.6, 0]);
  const {
    root,
    addBox,
    addCyl,
    addSphere,
    addCone,
    addTorus,
    addRoundedBox,
    addArchFrame,
    addTubeCurve,
    addLathe,
    addPottedFoliage,
    createCelMat,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({
    seed: 9404,
    fenceNorthZ: -8.6,
    treePositions: [
      {x: -3.2, z: -7.8, scale: 1.0},
      {x: 3.4, z: -8.0, scale: 1.05},
    ],
  });

  const floorTex = trackTex(createStudioFloorPlanksTexture(maxAnisotropy));
  const wallTex = trackTex(createWorkshopPlankWallTexture(maxAnisotropy));
  const pegMintTex = trackTex(createPegboardTexture('#c2d8d0', '#708a84', maxAnisotropy));
  const pegYellowTex = trackTex(createPegboardTexture('#f8dc8c', '#9c7e48', maxAnisotropy));
  const glassTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xc6884a, flatness: 0.84, sunPool: true});
  const wallMat = createCelMat({colorHex: 0xffffff, map: wallTex, shadowTintHex: 0xdccaa0, flatness: 0.88});
  const ceilMat = createCelMat({colorHex: 0xfdf5df, shadowTintHex: 0xe6dcc4, flatness: 0.9});
  const oakMat = createCelMat({colorHex: P.shelfOak, shadowTintHex: 0xc28a56, flatness: 0.82});
  const trimCreamMat = createCelMat({colorHex: 0xfaf2d6, shadowTintHex: 0xded4b4, flatness: 0.86});
  const pegMintMat = createCelMat({colorHex: 0xffffff, map: pegMintTex, flatness: 0.88});
  const pegYellowMat = createCelMat({colorHex: 0xffffff, map: pegYellowTex, flatness: 0.88});
  const robotMat = createCelMat({colorHex: P.robotBlue, shadowTintHex: 0x7ca2b8, flatness: 0.82});
  const coralMat = createCelMat({colorHex: P.trainCoral, shadowTintHex: 0xd07a72, flatness: 0.82});
  const yellowMat = createCelMat({colorHex: P.starYellow, shadowTintHex: 0xdcc05c, flatness: 0.84});
  const mintMat = createCelMat({colorHex: 0xa6e0be, shadowTintHex: 0x82be9c, flatness: 0.84});
  const lavenderMat = createCelMat({colorHex: 0xcbb6ec, shadowTintHex: 0xa892cc, flatness: 0.84});
  const rugMat = createCelMat({colorHex: 0xf9df9c, shadowTintHex: 0xdcc07c, flatness: 0.88});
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

  // ---- WORKSHOP SHELL ----
  const archGroup = new THREE.Group();
  archGroup.name = 'toy_workshop_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'toy_workshop_oak_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  const ceil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  archGroup.add(ceil);

  // North wall with central sunlit window opening (-1.35..1.35, y=1.15..3.55)
  addBox(archGroup, 4.35, H, 0.24, wallMat, -3.525, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 4.35, H, 0.24, wallMat, 3.525, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 2.7, 1.15, 0.24, wallMat, 0, 0.575, -halfD - 0.12, null);
  addBox(archGroup, 2.7, H - 3.55, 0.24, wallMat, 0, 3.55 + (H - 3.55) / 2, -halfD - 0.12, null);

  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, 0.24, H, D, wallMat, -halfW - 0.12, H / 2, 0, null);
  addBox(archGroup, 0.24, H, D, wallMat, halfW + 0.12, H / 2, 0, null);

  // Chair rail molding
  addBox(archGroup, 4.3, 0.12, 0.08, trimCreamMat, -3.55, 1.48, -halfD + 0.04, ink);
  addBox(archGroup, 4.3, 0.12, 0.08, trimCreamMat, 3.55, 1.48, -halfD + 0.04, ink);

  // Warm woven center play/work rug (y >= 0.025)
  const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.024, 2.65)), rugMat);
  rug.name = 'toy_workshop_center_mat';
  rug.position.set(0, 0.026, -0.1);
  archGroup.add(rug);

  // ---- NORTH ARCHED WINDOW, BUNTING & PEGBOARDS ----
  const northGroup = new THREE.Group();
  northGroup.name = 'toy_workshop_window_and_pegboards';
  root.add(northGroup);

  // True Curved Arched Casement Window Frame, Mullions & Windowsill Plant
  addRoundedBox(northGroup, 2.98, 0.16, 0.3, 0.04, trimCreamMat, 0, 1.15, -halfD + 0.1, ink);
  addArchFrame(northGroup, 2.66, 1.12, 0.18, 0.24, trimCreamMat, 0, 1.18, -halfD + 0.04, ink);
  addBox(northGroup, 0.11, 2.38, 0.16, trimCreamMat, 0, 2.35, -halfD + 0.02, ink);
  addBox(northGroup, 2.64, 0.1, 0.14, trimCreamMat, 0, 2.02, -halfD + 0.02, ink);
  addBox(northGroup, 2.52, 0.1, 0.14, trimCreamMat, 0, 2.75, -halfD + 0.02, ink);
  const wGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 2.35)), glassMat);
  wGlass.position.set(0, 2.35, -halfD);
  northGroup.add(wGlass);
  const sillLeafMat = createCelMat({colorHex: 0x86cc7a, shadowTintHex: 0x62a85a, flatness: 0.84});
  addPottedFoliage(northGroup, -0.92, 1.22, -halfD + 0.14, 0.52, coralMat, sillLeafMat, yellowMat, ink);

  // Curved bunting cord & pastel triangular pennants across North wall
  const buntingMats = [coralMat, yellowMat, mintMat, robotMat, lavenderMat];
  const cordPts: Array<[number, number, number]> = [];
  for (let i = 0; i < 12; i++) {
    const bx = -4.6 + i * 0.84;
    const by = 4.02 - Math.sin(((i % 6) / 5) * Math.PI) * 0.28;
    cordPts.push([bx, by + 0.2, -halfD + 0.16]);
    const flag = addCone(northGroup, 0.24, 0.42, 3, buntingMats[i % buntingMats.length], bx, by, -halfD + 0.16, ink);
    flag.rotation.x = Math.PI;
  }
  addTubeCurve(northGroup, cordPts, 0.018, oakMat, 22, 6, null);

  // Left Mint Pegboard with rounded wooden mallets & paintbrushes
  addRoundedBox(northGroup, 2.58, 1.5, 0.1, 0.06, pegMintMat, -3.15, 2.55, -halfD + 0.08, ink);
  for (const mx of [-3.95, -3.45]) {
    addCyl(northGroup, 0.04, 0.04, 0.62, 8, oakMat, mx, 2.48, -halfD + 0.18, ink);
    addRoundedBox(northGroup, 0.36, 0.22, 0.16, 0.05, oakMat, mx, 2.84, -halfD + 0.18, ink);
  }
  const brushMats = [coralMat, lavenderMat, mintMat, yellowMat];
  for (let b = 0; b < 4; b++) {
    const bx = -2.92 + (b % 2) * 0.44;
    const by = b < 2 ? 2.84 : 2.24;
    addRoundedBox(northGroup, 0.18, 0.26, 0.08, 0.03, brushMats[b], bx, by - 0.14, -halfD + 0.16, ink);
    addCyl(northGroup, 0.035, 0.045, 0.28, 8, oakMat, bx, by + 0.1, -halfD + 0.16, ink);
  }

  // Right Yellow Pegboard with wooden gears & rainbow ribbon spools
  addRoundedBox(northGroup, 2.58, 1.5, 0.1, 0.06, pegYellowMat, 3.15, 2.55, -halfD + 0.08, ink);
  addTorus(northGroup, 0.24, 0.06, 8, 14, lavenderMat, 2.38, 2.84, -halfD + 0.18, ink);
  addTorus(northGroup, 0.18, 0.05, 8, 14, mintMat, 2.84, 2.94, -halfD + 0.18, ink);
  addTorus(northGroup, 0.16, 0.045, 8, 14, coralMat, 2.66, 2.54, -halfD + 0.18, ink);
  for (let r = 0; r < 3; r++) {
    const ry = 2.96 - r * 0.42;
    addCyl(northGroup, 0.025, 0.025, 0.96, 8, oakMat, 3.68, ry, -halfD + 0.18, ink).rotation.z = Math.PI / 2;
    for (let s = 0; s < 4; s++) {
      addCyl(
        northGroup,
        0.11,
        0.11,
        0.14,
        12,
        buntingMats[(r + s) % buntingMats.length],
        3.35 + s * 0.22,
        ry,
        -halfD + 0.18,
        ink,
      ).rotation.z = Math.PI / 2;
    }
  }

  // ---- WEST & EAST FLOOR-TO-CEILING CUBBY TOY SHELVES ----
  const shelvesGroup = new THREE.Group();
  shelvesGroup.name = 'toy_workshop_cubby_shelves';
  root.add(shelvesGroup);

  const topProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.04, 0.05],
    [0.16, 0.16],
    [0.14, 0.22],
    [0.04, 0.26],
    [0.03, 0.34],
    [0.0, 0.36],
  ];
  const buildCubbyWall = (sideX: number, facingSign: number) => {
    addRoundedBox(shelvesGroup, 0.72, 3.85, 6.4, 0.05, oakMat, sideX, 1.925, -0.35, ink);
    for (let row = 0; row < 4; row++) {
      const sy = 0.56 + row * 0.86;
      addRoundedBox(shelvesGroup, 0.78, 0.09, 6.44, 0.03, oakMat, sideX + facingSign * 0.04, sy, -0.35, ink);
      for (let col = 0; col < 4; col++) {
        const cz = -2.65 + col * 1.55;
        const tx = sideX + facingSign * 0.2;
        if ((row + col) % 4 === 0) {
          // Sculpted Wooden Toy Train (rounded cab + cylindrical boiler + funnel)
          addRoundedBox(shelvesGroup, 0.28, 0.28, 0.26, 0.05, coralMat, tx, sy + 0.24, cz - 0.12, ink);
          addCyl(shelvesGroup, 0.12, 0.12, 0.34, 12, mintMat, tx, sy + 0.2, cz + 0.12, ink).rotation.x = Math.PI / 2;
          addCyl(shelvesGroup, 0.075, 0.05, 0.18, 10, yellowMat, tx, sy + 0.36, cz + 0.18, ink);
          addCyl(shelvesGroup, 0.09, 0.09, 0.32, 10, oakMat, tx, sy + 0.1, cz - 0.16, ink).rotation.z = Math.PI / 2;
          addCyl(shelvesGroup, 0.09, 0.09, 0.32, 10, oakMat, tx, sy + 0.1, cz + 0.16, ink).rotation.z = Math.PI / 2;
        } else if ((row + col) % 4 === 1) {
          // Cute Rounded Tin Toy Robot with glowing antenna ball
          addRoundedBox(shelvesGroup, 0.22, 0.3, 0.26, 0.06, robotMat, tx, sy + 0.28, cz, ink);
          addRoundedBox(shelvesGroup, 0.19, 0.19, 0.22, 0.06, robotMat, tx, sy + 0.53, cz, ink);
          addSphere(shelvesGroup, 0.045, yellowMat, tx, sy + 0.68, cz, ink);
          addCyl(shelvesGroup, 0.04, 0.04, 0.18, 8, coralMat, tx, sy + 0.1, cz - 0.07, ink);
          addCyl(shelvesGroup, 0.04, 0.04, 0.18, 8, coralMat, tx, sy + 0.1, cz + 0.07, ink);
        } else if ((row + col) % 4 === 2) {
          // Turned wooden spinning top + rounded stacking blocks
          addLathe(shelvesGroup, topProfile, 12, lavenderMat, tx, sy + 0.04, cz + 0.14, ink);
          addRoundedBox(shelvesGroup, 0.22, 0.2, 0.22, 0.045, mintMat, tx, sy + 0.14, cz - 0.16, ink);
          addRoundedBox(shelvesGroup, 0.18, 0.18, 0.18, 0.045, yellowMat, tx, sy + 0.33, cz - 0.16, ink);
        } else {
          // Smiling plush pastel cushion & rainbow wooden ring
          addSphere(shelvesGroup, 0.26, row % 2 === 0 ? yellowMat : coralMat, tx, sy + 0.28, cz, ink, [0.58, 1.0, 1.0]);
          addTorus(shelvesGroup, 0.16, 0.035, 8, 16, mintMat, tx, sy + 0.26, cz + 0.26, null);
        }
      }
    }
  };
  buildCubbyWall(-halfW + 0.42, 1);
  buildCubbyWall(halfW - 0.42, -1);

  // ---- SOUTH CARPENTER WORKBENCH & SCULPTED TOOL CHEST (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'toy_workshop_south_workbench';
  root.add(southGroup);
  addRoundedBox(southGroup, 3.24, 0.14, 0.98, 0.045, oakMat, 0, 0.88, 3.85, ink);
  for (const bx of [-1.38, 1.38]) {
    for (const bz of [3.48, 4.22]) {
      addCyl(southGroup, 0.065, 0.075, 0.86, 10, oakMat, bx, 0.43, bz, ink);
    }
  }
  // Half-built rounded wooden robot & handled toolbox on workbench
  addRoundedBox(southGroup, 0.42, 0.48, 0.36, 0.08, robotMat, -0.55, 1.18, 3.82, ink);
  addRoundedBox(southGroup, 0.32, 0.28, 0.3, 0.07, robotMat, -0.55, 1.56, 3.82, ink);
  addSphere(southGroup, 0.06, yellowMat, -0.55, 1.78, 3.82, ink);
  addRoundedBox(southGroup, 0.64, 0.34, 0.4, 0.06, coralMat, 0.68, 1.11, 3.82, ink);
  addTubeCurve(
    southGroup,
    [
      [0.45, 1.28, 3.82],
      [0.52, 1.44, 3.82],
      [0.84, 1.44, 3.82],
      [0.91, 1.28, 3.82],
    ],
    0.025,
    oakMat,
    12,
    6,
    ink,
  );
  addCyl(southGroup, 0.24, 0.22, 0.07, 14, oakMat, 0.1, 0.52, 3.12, ink);
  addCyl(southGroup, 0.045, 0.055, 0.5, 10, oakMat, 0.1, 0.25, 3.12, ink);

  return ctx.createHandle(bounds);
}
