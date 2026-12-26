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
 * Full 3D Storybook Rooms — Batch 9 (2.5D Bluey-style exact palette & cel-shader match):
 *  1. `house_greenhouse` — Rumah Kaca Bunga (sunlit glass conservatory, terracotta checker floor, hanging ivy baskets, 20+ potted flowers & potting bench)
 *  2. `station_train`    — Stasiun Kereta Klasik (Sunny Hills mint canopy, brass hanging clock, wooden ticket booth, railway & rolling hills, platform benches & luggage)
 *  3. `clinic_vet`       — Klinik Hewan Ceria (mint & cream checker floor, sunny yellow curtains, pawprint wall art, glass treat cabinets, exam table & pet waiting nook)
 *
 * Every room follows strict Full 3D constraints:
 *  - `toneMapped: false` cel-shaded storybook materials with warm sepia ink outlines
 *  - Center stage spawn `(0, 0.28)` (r=0.45) and partner `(0.72, 0.28)` (r=0.42) strictly clear
 *  - Camera orbit bounds strictly inside walls (`defaultRadius <= maxDistance < halfD - 0.5`)
 *  - Rich 360° props visible in both `Depan` and `Balik` POVs with zero Z-fighting
 */

// ============================================================================
// 1. RUMAH KACA BUNGA (`house_greenhouse`)
// ============================================================================

export const FULL3D_GREENHOUSE_25D_PALETTE = {
  tilePeach: 0xe6b692,
  tileCream: 0xfdf6e6,
  frameCream: 0xf8efd8,
  mullionSage: 0xa6cca6,
  terracottaPot: 0xde916a,
  potRimDark: 0xc27652,
  leafFresh: 0x8cd07c,
  leafDeep: 0x6cb068,
  blossomPink: 0xf8b2be,
  blossomYellow: 0xfde27e,
  blossomLavender: 0xc9b4ea,
  wateringCoral: 0xf2967c,
  inkSepia: 0x7b5c46,
} as const;

export function computeFull3DGreenhouseBounds(floorY: number): Full3DRoomBounds {
  const width = 11.2;
  const depth = 9.6;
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
    maxDistance: 4.05,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.44,
  };
}

export function getFull3DGreenhouseFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'gh_west_flower_border', minX: -5.45, maxX: -2.95, minZ: -4.55, maxZ: 2.2},
    {id: 'gh_east_flower_border', minX: 2.95, maxX: 5.45, minZ: -4.55, maxZ: 2.2},
    {id: 'gh_north_flanking_pots', minX: -4.5, maxX: -1.45, minZ: -4.65, maxZ: -3.25},
    {id: 'gh_north_flanking_pots_r', minX: 1.45, maxX: 4.5, minZ: -4.65, maxZ: -3.25},
    {id: 'gh_south_potting_cabinet', minX: -3.9, maxX: 3.9, minZ: 2.75, maxZ: 4.65},
  ];
}

function createGreenhouseCheckerFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const cells = 4;
    const cw = W / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#e6b692' : '#fdf6e6';
        ctx.fillRect(c * cw, r * cw, cw, cw);
        ctx.strokeStyle = '#c89e7e';
        ctx.lineWidth = 3;
        ctx.strokeRect(c * cw + 1.5, r * cw + 1.5, cw - 3, cw - 3);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.5, repeatY: 3.0, anisotropy});
}

function createWovenJuteTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e6c89a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d2ae7c';
    for (let y = 0; y < H; y += 16) {
      for (let x = (y / 16) % 2 === 0 ? 0 : 16; x < W; x += 32) {
        ctx.fillRect(x, y, 16, 12);
      }
    }
    ctx.strokeStyle = 'rgba(138, 102, 66, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 0; y < H; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3, repeatY: 3, anisotropy});
}

function createBotanicalStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const bands = 8;
    const bw = W / bands;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#a6cca6' : '#f8f2e0';
      ctx.fillRect(i * bw, 0, bw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 2, anisotropy});
}

export function buildFull3DGreenhouse(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DGreenhouseBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_GREENHOUSE_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_house_greenhouse', floorY, [-3.5, 3.5, -3.5, 2.0], [0, 3.6, 0]);
  const {root, addBox, addCyl, addSphere, addCone, addTorus, addSoftShadowDisc, createCelMat, trackGeo, trackMat, trackTex} = ctx;

  // Bright morning blossom sky + garden base (hide default bushes so center garden doorway stays wide open)
  ctx.buildSkyAndBackyard({seed: 3341, hideFenceAndBushes: true, treePositions: []});

  const floorTex = trackTex(createGreenhouseCheckerFloorTexture(maxAnisotropy));
  const juteTex = trackTex(createWovenJuteTexture(maxAnisotropy));
  const cushionTex = trackTex(createBotanicalStripeTexture(maxAnisotropy));
  const glassSheenTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xd0a27e, flatness: 0.86, sunPool: true});
  const frameCreamMat = createCelMat({colorHex: P.frameCream, shadowTintHex: 0xdcd0b6, flatness: 0.86});
  const sageMat = createCelMat({colorHex: P.mullionSage, shadowTintHex: 0x82ab84, flatness: 0.84});
  const cushionStripeMat = createCelMat({colorHex: 0xffffff, map: cushionTex, shadowTintHex: 0x8cb28e, flatness: 0.86});
  const potMat = createCelMat({colorHex: P.terracottaPot, shadowTintHex: P.potRimDark, flatness: 0.8});
  const soilMat = createCelMat({colorHex: 0x8f6b52, shadowTintHex: 0x6c4e3a, flatness: 0.78});
  const woodMat = createCelMat({colorHex: 0xe2ae76, shadowTintHex: 0xbe8a54, flatness: 0.8});
  const leafLightMat = createCelMat({colorHex: P.leafFresh, shadowTintHex: 0x6aae5e, flatness: 0.84});
  const leafDarkMat = createCelMat({colorHex: P.leafDeep, shadowTintHex: 0x4f904c, flatness: 0.82});
  const leafOuterMat = createCelMat({colorHex: 0x9cd68c, shadowTintHex: 0x7cb86e, flatness: 0.86, isOutdoor: true});
  const pinkMat = createCelMat({colorHex: P.blossomPink, shadowTintHex: 0xdc8c9c, flatness: 0.86});
  const pinkOuterMat = createCelMat({colorHex: 0xf8cad4, shadowTintHex: 0xe2a8b6, flatness: 0.88, isOutdoor: true});
  const yellowMat = createCelMat({colorHex: P.blossomYellow, shadowTintHex: 0xdec05e, flatness: 0.86});
  const lavenderMat = createCelMat({colorHex: P.blossomLavender, shadowTintHex: 0xa68ec8, flatness: 0.86});
  const coralMat = createCelMat({colorHex: P.wateringCoral, shadowTintHex: 0xd4765e, flatness: 0.84});
  const skyBlueMat = createCelMat({colorHex: 0x9ad4ee, shadowTintHex: 0x76b2d0, flatness: 0.86});
  const juteMat = createCelMat({colorHex: 0xffffff, map: juteTex, shadowTintHex: 0xc6a678, flatness: 0.86});
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassSheenTex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // ---- CONSERVATORY GLASS & CREAM TIMBER ARCH ARCHITECTURE ----
  const archGroup = new THREE.Group();
  archGroup.name = 'greenhouse_glass_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'greenhouse_checker_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Woven Botanical Center Garden Runner Mat (y >= 0.025)
  const matMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.52, 1.52, 0.024, 28)), juteMat);
  matMesh.name = 'greenhouse_garden_mat';
  matMesh.position.set(0, 0.025, -0.25);
  archGroup.add(matMesh);
  addTorus(archGroup, 1.52, 0.028, 8, 28, sageMat, 0, 0.029, -0.25, null).rotation.x = Math.PI / 2;

  // Low knee plinths on East & West sides + flanking North doorway
  addBox(archGroup, 0.26, 0.42, D, frameCreamMat, -halfW - 0.08, 0.21, 0, ink);
  addBox(archGroup, 0.26, 0.42, D, frameCreamMat, halfW + 0.08, 0.21, 0, ink);
  addBox(archGroup, 4.1, 0.42, 0.26, frameCreamMat, -3.55, 0.21, -halfD - 0.08, ink);
  addBox(archGroup, 4.1, 0.42, 0.26, frameCreamMat, 3.55, 0.21, -halfD - 0.08, ink);
  addBox(archGroup, W, 0.42, 0.26, frameCreamMat, 0, 0.21, halfD + 0.08, ink);

  // Horizontal eaves cornice beams at y = 3.12 all around
  addBox(archGroup, 0.24, 0.22, D + 0.3, frameCreamMat, -halfW, 3.12, 0, ink);
  addBox(archGroup, 0.24, 0.22, D + 0.3, frameCreamMat, halfW, 3.12, 0, ink);
  addBox(archGroup, W + 0.3, 0.22, 0.24, frameCreamMat, 0, 3.12, -halfD, ink);
  addBox(archGroup, W + 0.3, 0.22, 0.24, frameCreamMat, 0, 3.12, halfD, ink);

  // Central high ridge beam (y = H) + 5 pairs of pitched glass skylight rafters!
  addBox(archGroup, 0.28, 0.26, D + 0.3, frameCreamMat, 0, H - 0.08, 0, ink);
  const roofDx = halfW;
  const roofDy = H - 3.12;
  const slopeLen = Math.hypot(roofDx, roofDy) + 0.16;
  const slopeAng = Math.atan2(roofDy, roofDx);
  for (const rz of [-halfD, -halfD * 0.5, 0, halfD * 0.5, halfD]) {
    const rL = addBox(archGroup, slopeLen, 0.18, 0.18, frameCreamMat, -halfW / 2, (H + 3.06) / 2, rz, ink);
    rL.rotation.z = slopeAng;
    const rR = addBox(archGroup, slopeLen, 0.18, 0.18, frameCreamMat, halfW / 2, (H + 3.06) / 2, rz, ink);
    rR.rotation.z = -slopeAng;
    // Decorative curved cream arch ribs on side bays matching the 2.5D plate!
    if (Math.abs(rz) < halfD - 0.1) {
      addBox(archGroup, 0.2, 3.12, 0.2, frameCreamMat, -halfW, 1.56, rz, ink);
      addBox(archGroup, 0.2, 3.12, 0.2, frameCreamMat, halfW, 1.56, rz, ink);
    }
  }
  // Pitched glass skylight panes + sage-green purlins
  const roofGlassL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(slopeLen, D)), glassMat);
  roofGlassL.position.set(-halfW / 2, (H + 3.12) / 2, 0);
  roofGlassL.rotation.x = Math.PI / 2;
  roofGlassL.rotation.y = -slopeAng;
  archGroup.add(roofGlassL);
  const roofGlassR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(slopeLen, D)), glassMat);
  roofGlassR.position.set(halfW / 2, (H + 3.12) / 2, 0);
  roofGlassR.rotation.x = Math.PI / 2;
  roofGlassR.rotation.y = slopeAng;
  archGroup.add(roofGlassR);
  for (const frac of [0.35, 0.68]) {
    const px = halfW * frac;
    const py = H - roofDy * frac;
    addBox(archGroup, 0.08, 0.08, D, sageMat, -px, py, 0, ink);
    addBox(archGroup, 0.08, 0.08, D, sageMat, px, py, 0, ink);
  }

  // North Gable Wall: Open Center Garden Doorway (-1.45 .. +1.45) topped by semicircular transom arch + Twin Arched Bays left & right!
  const northPillars = [-halfW, -3.55, -1.5, 1.5, 3.55, halfW];
  for (const px of northPillars) {
    const colH = Math.abs(px) < 2.0 ? H - 0.42 : Math.abs(px) < 4.0 ? H - 1.05 : 3.12;
    addBox(archGroup, 0.18, colH, 0.18, frameCreamMat, px, colH / 2, -halfD, ink);
  }
  // Sage-green door jambs & arched transom over open doorway!
  addBox(archGroup, 0.12, 3.04, 0.14, sageMat, -1.42, 1.52, -halfD + 0.04, ink);
  addBox(archGroup, 0.12, 3.04, 0.14, sageMat, 1.42, 1.52, -halfD + 0.04, ink);
  const centerTransom = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.38, 0.09, 10, 24, Math.PI)), frameCreamMat);
  centerTransom.position.set(0, 3.14, -halfD + 0.02);
  archGroup.add(centerTransom);
  ctx.addInkEdges(centerTransom, ink, 28, 0.6);
  // Twin arched sage-green conservatory windows flanking the doorway
  for (const ax of [-4.55, -2.52, 2.52, 4.55]) {
    const archTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.86, 0.075, 8, 20, Math.PI)), sageMat);
    archTrim.position.set(ax, 2.18, -halfD + 0.02);
    archGroup.add(archTrim);
    ctx.addInkEdges(archTrim, ink, 28, 0.6);
    addBox(archGroup, 0.08, 2.6, 0.08, sageMat, ax, 1.65, -halfD + 0.02, ink);
    addBox(archGroup, 1.82, 0.08, 0.08, sageMat, ax, 2.16, -halfD + 0.02, ink);
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 2.68)), glassMat);
    pane.position.set(ax, 1.75, -halfD);
    archGroup.add(pane);
  }

  // East & West Arched Glass Conservatory Side Walls!
  for (const side of [-1, 1]) {
    const wx = side * halfW;
    for (const az of [-3.6, -1.2, 1.2, 3.6]) {
      const sideArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.02, 0.075, 8, 20, Math.PI)), sageMat);
      sideArch.position.set(wx - side * 0.03, 2.02, az);
      sideArch.rotation.y = Math.PI / 2;
      archGroup.add(sideArch);
      addBox(archGroup, 0.08, 2.62, 0.08, sageMat, wx - side * 0.02, 1.65, az, ink);
      addBox(archGroup, 0.08, 0.08, 2.2, sageMat, wx - side * 0.02, 2.02, az, ink);
    }
    const sideGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(D, 2.7)), glassMat);
    sideGlass.position.set(wx, 1.76, 0);
    sideGlass.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    archGroup.add(sideGlass);
  }
  // South Glass Wall with vertical cream mullions
  for (const sx of [-halfW, -3.5, -1.5, 1.5, 3.5, halfW]) {
    const colH = Math.abs(sx) < 2.0 ? H - 0.42 : Math.abs(sx) < 4.0 ? H - 1.05 : 3.12;
    addBox(archGroup, 0.18, colH, 0.18, frameCreamMat, sx, colH / 2, halfD, ink);
  }
  const southGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, 2.7)), glassMat);
  southGlass.position.set(0, 1.76, halfD);
  archGroup.add(southGlass);

  // ---- EXTERIOR PASTEL CHERRY-BLOSSOM & SPRING FLOWER GARDEN ----
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'greenhouse_blossom_garden';
  root.add(gardenGroup);

  // Stepping stone garden path leading straight out the open conservatory doorway!
  for (let i = 0; i < 5; i++) {
    addBox(gardenGroup, 1.65, 0.06, 0.72, frameCreamMat, 0, 0.02, -halfD - 0.65 - i * 0.92, ink);
  }
  // Raised wooden exterior flowerbeds with pastel blossoms & crisp white picket garden fence!
  for (const bx of [-2.4, 2.4]) {
    addBox(gardenGroup, 2.1, 0.42, 0.9, woodMat, bx, 0.21, -halfD - 3.6, ink);
    for (let f = 0; f < 5; f++) {
      addSphere(gardenGroup, 0.24, f % 2 === 0 ? pinkOuterMat : lavenderMat, bx - 0.72 + f * 0.36, 0.56, -halfD - 3.6, ink);
    }
  }
  // White picket fence framing the spring flower garden behind the stepping stones
  addBox(gardenGroup, 14.5, 0.1, 0.08, frameCreamMat, 0, 0.96, -halfD - 5.3, ink);
  addBox(gardenGroup, 14.5, 0.1, 0.08, frameCreamMat, 0, 0.38, -halfD - 5.3, ink);
  for (let fx = -6.8; fx <= 6.8; fx += 0.52) {
    addBox(gardenGroup, 0.2, 1.22, 0.08, frameCreamMat, fx, 0.61, -halfD - 5.3, ink);
  }
  // Lush Sakura Cherry-Blossom & Mint Garden Trees visible all around the glass conservatory!
  const addGardenTree = (tx: number, tz: number, isPink: boolean, sc: number) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    addCyl(tg, 0.22 * sc, 0.3 * sc, 2.1 * sc, 10, woodMat, 0, 1.05 * sc, 0, ink);
    const crownMat = isPink ? pinkOuterMat : leafOuterMat;
    addSphere(tg, 1.35 * sc, crownMat, 0, 2.65 * sc, 0, 0x8f7a72, [1.2, 0.95, 1.1]);
    addSphere(tg, 1.05 * sc, crownMat, -0.85 * sc, 2.25 * sc, 0.2 * sc, 0x8f7a72);
    addSphere(tg, 1.0 * sc, crownMat, 0.85 * sc, 2.32 * sc, -0.15 * sc, 0x8f7a72);
    gardenGroup.add(tg);
  };
  addGardenTree(-4.2, -halfD - 4.2, true, 1.05);
  addGardenTree(4.3, -halfD - 4.4, true, 1.0);
  addGardenTree(0.2, -halfD - 7.4, true, 1.15);
  addGardenTree(-halfW - 3.8, -1.8, true, 1.05);
  addGardenTree(-halfW - 3.6, 2.2, false, 0.98);
  addGardenTree(halfW + 3.8, -2.0, false, 1.08);
  addGardenTree(halfW + 3.6, 2.0, true, 0.96);

  // ---- 4 LUSH HANGING WOVEN IVY PLANT BASKETS (EXACT 2.5D PLATE SIGNATURE!) ----
  const hangingGroup = new THREE.Group();
  hangingGroup.name = 'greenhouse_hanging_baskets_3d';
  root.add(hangingGroup);

  const addHangingBasket = (hx: number, hy: number, hz: number, sc: number) => {
    const bg = new THREE.Group();
    bg.position.set(hx, hy, hz);
    bg.scale.setScalar(sc);
    // 3 braided jute suspension ropes up to the roof arch
    for (let r = 0; r < 3; r++) {
      const ang = (r / 3) * Math.PI * 2;
      const rope = addCyl(bg, 0.018, 0.018, 1.15, 6, juteMat, Math.cos(ang) * 0.16, 0.62, Math.sin(ang) * 0.16, null);
      rope.rotation.z = Math.cos(ang) * 0.26;
      rope.rotation.x = -Math.sin(ang) * 0.26;
    }
    // Woven terracotta/rattan basket bowl
    addCyl(bg, 0.38, 0.22, 0.34, 14, potMat, 0, 0, 0, ink);
    addTorus(bg, 0.38, 0.036, 8, 18, juteMat, 0, 0.14, 0, ink).rotation.x = Math.PI / 2;
    // Lush mound of fresh green ivy leaves + 4 cascading trailing vines!
    addSphere(bg, 0.36, leafLightMat, 0, 0.24, 0, ink, [1.28, 0.82, 1.28]);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      addSphere(bg, 0.18, i % 2 === 0 ? leafDarkMat : leafLightMat, Math.cos(ang) * 0.38, 0.18, Math.sin(ang) * 0.38, ink);
      // Cascading vine drops hanging down below the basket
      if (i % 2 === 0) {
        addSphere(bg, 0.11, leafLightMat, Math.cos(ang) * 0.42, -0.06, Math.sin(ang) * 0.42, ink);
        addSphere(bg, 0.095, leafDarkMat, Math.cos(ang) * 0.44, -0.24, Math.sin(ang) * 0.44, ink);
        addSphere(bg, 0.075, leafLightMat, Math.cos(ang) * 0.42, -0.4, Math.sin(ang) * 0.42, ink);
      }
    }
    hangingGroup.add(bg);
  };
  addHangingBasket(-2.85, 2.92, -0.95, 1.05);
  addHangingBasket(2.85, 2.92, -0.95, 1.05);
  addHangingBasket(-2.45, 2.86, -3.1, 0.84);
  addHangingBasket(2.45, 2.86, -3.1, 0.84);

  // ---- ABUNDANT 3D TERRACOTTA FLOWERPOTS, POTTING BENCH, GARDEN BENCH & PROPS ----
  const propsGroup = new THREE.Group();
  propsGroup.name = 'greenhouse_botanical_props_3d';
  root.add(propsGroup);

  const addTerracottaPlant = (
    px: number,
    pz: number,
    sc: number,
    style: 'geranium' | 'fern' | 'lavender' | 'daisy',
  ) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.scale.setScalar(sc);
    addSoftShadowDisc(pg, 0, 0, 0.36, 0.36);
    addCyl(pg, 0.28, 0.2, 0.42, 14, potMat, 0, 0.21, 0, ink);
    addCyl(pg, 0.31, 0.29, 0.09, 14, potMat, 0, 0.41, 0, ink);
    addCyl(pg, 0.25, 0.25, 0.04, 12, soilMat, 0, 0.44, 0, null);
    if (style === 'geranium') {
      addSphere(pg, 0.28, leafDarkMat, 0, 0.62, 0, ink, [1.25, 0.85, 1.25]);
      addSphere(pg, 0.14, pinkMat, -0.14, 0.86, 0.06, ink);
      addSphere(pg, 0.15, pinkMat, 0.12, 0.92, -0.04, ink);
      addSphere(pg, 0.12, pinkMat, 0.02, 0.82, 0.16, ink);
    } else if (style === 'fern') {
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2;
        const frond = addSphere(pg, 0.16, leafLightMat, Math.cos(ang) * 0.26, 0.74, Math.sin(ang) * 0.26, ink, [1.85, 0.32, 0.65]);
        frond.rotation.y = -ang;
        frond.rotation.z = 0.55;
      }
    } else if (style === 'lavender') {
      addSphere(pg, 0.24, leafDarkMat, 0, 0.6, 0, ink, [1.1, 0.85, 1.1]);
      for (const ox of [-0.1, 0, 0.1]) {
        addCone(pg, 0.06, 0.36, 8, lavenderMat, ox, 0.86 + Math.abs(ox) * 0.3, ox * 0.5, ink);
      }
    } else {
      addSphere(pg, 0.25, leafLightMat, 0, 0.6, 0, ink, [1.15, 0.8, 1.15]);
      for (const [fx, fz] of [
        [-0.12, 0.08],
        [0.12, 0.06],
        [0, -0.1],
      ]) {
        addSphere(pg, 0.1, frameCreamMat, fx, 0.84, fz, ink);
        addSphere(pg, 0.045, yellowMat, fx, 0.88, fz, null);
      }
    }
    propsGroup.add(pg);
  };

  // Row of lush terracotta flowerpots flanking the North doorway & curving down West & East walls!
  addTerracottaPlant(-2.05, -4.1, 0.88, 'fern');
  addTerracottaPlant(-2.95, -4.1, 0.94, 'lavender');
  addTerracottaPlant(-3.85, -4.05, 1.02, 'geranium');
  addTerracottaPlant(2.05, -4.1, 0.88, 'fern');
  addTerracottaPlant(2.95, -4.1, 0.94, 'daisy');
  addTerracottaPlant(3.85, -4.05, 1.02, 'geranium');
  // West lush flower border
  addTerracottaPlant(-4.65, -3.2, 1.05, 'fern');
  addTerracottaPlant(-4.72, -2.15, 1.1, 'geranium');
  addTerracottaPlant(-4.62, 1.45, 1.08, 'geranium');
  // East lush flower border
  addTerracottaPlant(4.65, -3.2, 1.05, 'fern');
  addTerracottaPlant(4.62, 1.45, 1.08, 'geranium');

  // 1. Gardener's Wooden Potting Workbench with Watering Can, Mini Pots, Seed Bags & Trowel (West Mid!)
  const pbx = -4.25;
  const pbz = -0.35;
  addSoftShadowDisc(propsGroup, pbx, pbz, 0.88, 1.25);
  addBox(propsGroup, 1.1, 0.09, 2.05, woodMat, pbx, 0.86, pbz, ink);
  addBox(propsGroup, 0.98, 0.07, 1.88, woodMat, pbx, 0.34, pbz, ink);
  for (const lx of [-0.46, 0.46]) {
    for (const lz of [-0.92, 0.92]) {
      addBox(propsGroup, 0.09, 0.86, 0.09, woodMat, pbx + lx, 0.43, pbz + lz, ink);
    }
  }
  // Pastel Coral Watering Can with spout & curved handle on potting bench!
  addCyl(propsGroup, 0.14, 0.16, 0.28, 14, coralMat, pbx + 0.12, 1.04, pbz - 0.45, ink);
  const spout = addCyl(propsGroup, 0.025, 0.04, 0.34, 8, coralMat, pbx + 0.3, 1.08, pbz - 0.45, ink);
  spout.rotation.z = -0.88;
  addTorus(propsGroup, 0.12, 0.02, 8, 14, coralMat, pbx - 0.04, 1.06, pbz - 0.45, null);
  // 3 Stacked Mini Terracotta Pots + Bag of Organic Soil + Seed Packets on bench
  addCyl(propsGroup, 0.1, 0.07, 0.14, 12, potMat, pbx + 0.05, 0.98, pbz + 0.25, ink);
  addCyl(propsGroup, 0.1, 0.07, 0.14, 12, potMat, pbx + 0.05, 1.1, pbz + 0.25, ink);
  addSphere(propsGroup, 0.18, juteMat, pbx - 0.15, 0.54, pbz + 0.35, ink, [0.9, 1.15, 1.1]);
  addBox(propsGroup, 0.14, 0.22, 0.04, yellowMat, pbx + 0.18, 1.02, pbz + 0.68, ink);
  addBox(propsGroup, 0.14, 0.22, 0.04, pinkMat, pbx + 0.04, 1.02, pbz + 0.74, ink);

  // 2. Cushioned Pastel Botanical Garden Bench with Floral Pillows & Straw Hat (East Mid!)
  const gbx = 4.18;
  const gbz = -0.65;
  addSoftShadowDisc(propsGroup, gbx, gbz, 0.85, 1.18);
  addBox(propsGroup, 0.92, 0.1, 1.92, woodMat, gbx, 0.46, gbz, ink);
  addBox(propsGroup, 0.14, 0.62, 1.92, woodMat, gbx + 0.42, 0.78, gbz, ink);
  for (const lz of [-0.88, 0.88]) {
    addBox(propsGroup, 0.92, 0.52, 0.1, sageMat, gbx, 0.26, gbz + lz, ink);
  }
  // Plush Striped Botanical Seat Pad + Pink & Butter-Yellow Pillows + Straw Sunhat!
  addBox(propsGroup, 0.82, 0.12, 1.76, cushionStripeMat, gbx - 0.02, 0.56, gbz, ink);
  addBox(propsGroup, 0.18, 0.38, 0.44, pinkMat, gbx + 0.22, 0.78, gbz - 0.42, ink);
  addBox(propsGroup, 0.18, 0.36, 0.42, yellowMat, gbx + 0.22, 0.76, gbz + 0.22, ink);
  // Straw Gardener's Hat resting on bench
  addCyl(propsGroup, 0.26, 0.26, 0.03, 16, yellowMat, gbx - 0.08, 0.64, gbz + 0.58, ink);
  addCyl(propsGroup, 0.13, 0.15, 0.13, 14, yellowMat, gbx - 0.08, 0.71, gbz + 0.58, ink);
  addCyl(propsGroup, 0.145, 0.145, 0.035, 14, pinkMat, gbx - 0.08, 0.67, gbz + 0.58, null);

  // ---- SOUTH POTTING & SEED CABINET ZONE (BALIK POV!) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'greenhouse_south_potting_zone';
  root.add(southGroup);

  const sbx = -0.35;
  const sbz = halfD - 0.34;
  addSoftShadowDisc(southGroup, sbx, sbz, 1.48, 0.44);
  // Open-front wooden garden cabinet flush against South wall (thin back on +Z side, open shelves facing -Z!)
  addBox(southGroup, 2.52, 1.68, 0.06, woodMat, sbx, 0.84, sbz + 0.22, ink);
  addBox(southGroup, 0.09, 1.68, 0.46, woodMat, sbx - 1.22, 0.84, sbz + 0.01, ink);
  addBox(southGroup, 0.09, 1.68, 0.46, woodMat, sbx + 1.22, 0.84, sbz + 0.01, ink);
  addBox(southGroup, 0.07, 1.62, 0.42, woodMat, sbx - 0.4, 0.84, sbz + 0.01, ink);
  addBox(southGroup, 0.07, 1.62, 0.42, woodMat, sbx + 0.4, 0.84, sbz + 0.01, ink);
  addBox(southGroup, 2.58, 0.09, 0.5, frameCreamMat, sbx, 1.7, sbz + 0.01, ink);
  addBox(southGroup, 2.42, 0.07, 0.42, woodMat, sbx, 0.92, sbz + 0.01, ink);
  addBox(southGroup, 2.42, 0.08, 0.44, woodMat, sbx, 0.08, sbz + 0.01, ink);
  // Stocked Cubby Shelves: Pastel Watering Cans, Seed Jars, Terracotta Stacks & Fertilizer Tins!
  for (let i = 0; i < 3; i++) {
    addCyl(southGroup, 0.13, 0.13, 0.34, 12, [skyBlueMat, yellowMat, pinkMat][i], sbx - 0.98 + i * 0.24, 1.14, sbz, ink);
  }
  addCyl(southGroup, 0.14, 0.11, 0.26, 12, potMat, sbx - 0.1, 1.09, sbz, ink);
  addSphere(southGroup, 0.15, leafLightMat, sbx - 0.1, 1.32, sbz, ink);
  addCyl(southGroup, 0.13, 0.13, 0.3, 12, sageMat, sbx + 0.78, 1.12, sbz, ink);
  // Bottom row woven garden baskets
  for (const cx of [-0.8, 0, 0.8]) {
    addBox(southGroup, 0.64, 0.48, 0.34, juteMat, sbx + cx, 0.36, sbz, ink);
  }
  // Top of cabinet: Glass Bell Terrarium + Hanging Orchid Pot + Botanical Books!
  addCyl(southGroup, 0.2, 0.2, 0.06, 14, woodMat, sbx - 0.68, 1.78, sbz, ink);
  addSphere(southGroup, 0.18, leafLightMat, sbx - 0.68, 1.94, sbz, ink, [0.95, 1.15, 0.95]);
  addCyl(southGroup, 0.18, 0.14, 0.24, 12, potMat, sbx + 0.15, 1.88, sbz, ink);
  addSphere(southGroup, 0.15, lavenderMat, sbx + 0.15, 2.12, sbz, ink);
  addBox(southGroup, 0.42, 0.1, 0.28, sageMat, sbx + 0.82, 1.8, sbz, ink);
  addBox(southGroup, 0.36, 0.09, 0.24, coralMat, sbx + 0.82, 1.9, sbz, ink);

  // Rolling Brass Plant Trolley with Blooming Bouquets (South-East) & Basket of Cut Roses (South-West)
  const cartX = 2.65;
  const cartZ = halfD - 1.05;
  addSoftShadowDisc(southGroup, cartX, cartZ, 0.72, 0.56);
  addBox(southGroup, 1.12, 0.07, 0.68, frameCreamMat, cartX, 0.78, cartZ, ink);
  addBox(southGroup, 1.06, 0.06, 0.62, frameCreamMat, cartX, 0.32, cartZ, ink);
  for (const cx of [-0.5, 0.5]) {
    for (const cz of [-0.28, 0.28]) {
      addCyl(southGroup, 0.03, 0.03, 0.76, 8, yellowMat, cartX + cx, 0.42, cartZ + cz, ink);
      addCyl(southGroup, 0.08, 0.08, 0.05, 10, soilMat, cartX + cx, 0.08, cartZ + cz, null).rotation.z = Math.PI / 2;
    }
  }
  addCyl(southGroup, 0.15, 0.11, 0.24, 12, potMat, cartX - 0.24, 0.94, cartZ, ink);
  addSphere(southGroup, 0.18, pinkMat, cartX - 0.24, 1.16, cartZ, ink);
  addCyl(southGroup, 0.15, 0.11, 0.24, 12, skyBlueMat, cartX + 0.24, 0.94, cartZ, ink);
  addSphere(southGroup, 0.18, yellowMat, cartX + 0.24, 1.16, cartZ, ink);

  // Big Woven Flower Harvest Basket (South-West)
  addSoftShadowDisc(southGroup, -2.75, halfD - 0.95, 0.54, 0.54);
  addCyl(southGroup, 0.42, 0.3, 0.38, 14, juteMat, -2.75, 0.2, halfD - 0.95, ink);
  addTorus(southGroup, 0.38, 0.035, 8, 18, juteMat, -2.75, 0.44, halfD - 0.95, ink);
  addSphere(southGroup, 0.22, pinkMat, -2.86, 0.48, halfD - 0.95, ink);
  addSphere(southGroup, 0.2, yellowMat, -2.62, 0.49, halfD - 0.92, ink);
  addSphere(southGroup, 0.18, lavenderMat, -2.75, 0.54, halfD - 1.02, ink);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. STASIUN KERETA KLASIK (`station_train`)
// ============================================================================

export const FULL3D_TRAIN_STATION_25D_PALETTE = {
  canopyMint: 0x9eddc0,
  canopyMintDark: 0x7bc2a4,
  paverCream: 0xf7e2c6,
  paverPeach: 0xf0ccaa,
  timberOak: 0xe8b27c,
  timberWarm: 0xd4965e,
  clockGold: 0xf2c664,
  clockFace: 0xfffaf0,
  hillGreenLight: 0xbfe88c,
  hillGreenMid: 0x98d474,
  railSteel: 0x9ca4ae,
  luggageCoral: 0xee8a76,
  luggageSky: 0x8ec8ea,
  inkSepia: 0x7d583e,
} as const;

export function computeFull3DTrainStationBounds(floorY: number): Full3DRoomBounds {
  const width = 11.4;
  const depth = 9.6;
  const height = 4.6;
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
    maxDistance: 4.08,
    targetY: floorY + 1.28,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DTrainStationFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'station_ticket_booth_west', minX: -5.6, maxX: -2.0, minZ: -3.2, maxZ: 1.25},
    {id: 'station_east_waiting_bench', minX: 2.55, maxX: 5.2, minZ: -2.4, maxZ: 0.7},
    {id: 'station_luggage_trolley_ne', minX: 2.55, maxX: 4.45, minZ: -4.15, maxZ: -2.65},
    {id: 'station_south_concourse', minX: -4.5, maxX: 4.5, minZ: 2.75, maxZ: 4.65},
  ];
}

function createStationPaverTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f7e2c6';
    ctx.fillRect(0, 0, W, H);
    const cols = 4;
    const rows = 6;
    const cw = W / cols;
    const rh = H / rows;
    const rand = mulberry32(4117);
    const tones = ['#f7e2c6', '#f2d3b2', '#fae9d2', '#efd0ae'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
        ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
        ctx.strokeStyle = '#d4ae8c';
        ctx.lineWidth = 3;
        ctx.strokeRect(c * cw + 1.5, r * rh + 1.5, cw - 3, rh - 3);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.2, repeatY: 2.4, anisotropy});
}

function createStationSignTexture(anisotropy: number, text: string, bg: string, fg: string): THREE.CanvasTexture {
  const W = 1024;
  const H = 220;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#5c947a';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.fillStyle = fg;
    ctx.font = 'bold 76px "Fredoka", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#6c503c';
    ctx.strokeText(text, W / 2, H / 2 + 4);
    ctx.fillText(text, W / 2, H / 2 + 4);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createStationClockTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7d583e';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#6d4b34';
    ctx.font = 'bold 46px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labels: Array<[string, number]> = [
      ['12', 0],
      ['3', Math.PI / 2],
      ['6', Math.PI],
      ['9', (Math.PI * 3) / 2],
    ];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(S / 2 + Math.cos(ang) * 204, S / 2 + Math.sin(ang) * 204, i % 3 === 0 ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [txt, a] of labels) {
      const rad = a - Math.PI / 2;
      ctx.fillText(txt, S / 2 + Math.cos(rad) * 158, S / 2 + Math.sin(rad) * 158);
    }
    // Clock hands (10:10 cheerful smile!)
    ctx.strokeStyle = '#7d583e';
    ctx.lineCap = 'round';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(S / 2, S / 2);
    ctx.lineTo(S / 2 - 84, S / 2 - 52);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(S / 2, S / 2);
    ctx.lineTo(S / 2 + 106, S / 2 - 68);
    ctx.stroke();
    ctx.fillStyle = '#e8b256';
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DTrainStation(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DTrainStationBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_TRAIN_STATION_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_station_train', floorY, [-3.8, 3.8, -3.6, 1.8], [0, 3.6, 0]);
  const {root, addBox, addCyl, addSphere, addCone, addTorus, addSoftShadowDisc, createCelMat, trackGeo, trackTex} = ctx;

  // Sunny blue hilltop sky dome (sink default backyard lawn so railway tracks & crossties stay 100% exposed!)
  ctx.buildSkyAndBackyard({seed: 6021, hideFenceAndBushes: true, treePositions: []});
  const stationBg = root.getObjectByName('backyard_garden_3d');
  if (stationBg) stationBg.position.y = -4.2;

  const paverTex = trackTex(createStationPaverTexture(maxAnisotropy));
  const stationSignTex = trackTex(createStationSignTexture(maxAnisotropy, '~ SUNNY HILLS STATION ~', '#a6e4c8', '#fff4c8'));
  const ticketSignTex = trackTex(createStationSignTexture(maxAnisotropy, 'TICKETS', '#fdf3dc', '#7d583e'));
  const openSignTex = trackTex(createStationSignTexture(maxAnisotropy, 'OPEN', '#c6ebd8', '#527c68'));
  const clockTex = trackTex(createStationClockTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: paverTex, shadowTintHex: 0xdab894, flatness: 0.86, sunPool: true});
  const mintMat = createCelMat({colorHex: P.canopyMint, shadowTintHex: P.canopyMintDark, flatness: 0.84});
  const mintDeepMat = createCelMat({colorHex: P.canopyMintDark, shadowTintHex: 0x5da486, flatness: 0.82});
  const oakMat = createCelMat({colorHex: P.timberOak, shadowTintHex: P.timberWarm, flatness: 0.82});
  const oakDarkMat = createCelMat({colorHex: P.timberWarm, shadowTintHex: 0xb0723e, flatness: 0.78});
  const goldMat = createCelMat({colorHex: P.clockGold, shadowTintHex: 0xcfa042, flatness: 0.84});
  const creamMat = createCelMat({colorHex: P.clockFace, shadowTintHex: 0xe6dac4, flatness: 0.88});
  const lampGlowMat = createCelMat({colorHex: 0xfff5c0, flatness: 0.96, emissiveBoost: 0.75});
  ctx.registerEmissiveLampMat(lampGlowMat, 0.5, 0.98);
  const hillLightMat = createCelMat({colorHex: P.hillGreenLight, shadowTintHex: 0x9ac86c, flatness: 0.88, isOutdoor: true});
  const hillMidMat = createCelMat({colorHex: P.hillGreenMid, shadowTintHex: 0x76b256, flatness: 0.86, isOutdoor: true});
  const railMat = createCelMat({colorHex: P.railSteel, shadowTintHex: 0x78828e, flatness: 0.8, isOutdoor: true});
  const coralMat = createCelMat({colorHex: P.luggageCoral, shadowTintHex: 0xc86a58, flatness: 0.84});
  const skyBlueMat = createCelMat({colorHex: P.luggageSky, shadowTintHex: 0x6ba6c8, flatness: 0.84});
  const pinkMat = createCelMat({colorHex: 0xf6a8b8, shadowTintHex: 0xd48496, flatness: 0.86});
  const yellowMat = createCelMat({colorHex: 0xfce078, shadowTintHex: 0xdcbd56, flatness: 0.86});
  const signMainMat = createCelMat({colorHex: 0xffffff, map: stationSignTex, flatness: 0.92});
  const ticketSignMat = createCelMat({colorHex: 0xffffff, map: ticketSignTex, flatness: 0.9});
  const openSignMat = createCelMat({colorHex: 0xffffff, map: openSignTex, flatness: 0.9});
  const clockFaceMat = createCelMat({colorHex: 0xffffff, map: clockTex, flatness: 0.94});

  // ---- STATION CANOPY, TIMBER PILLARS, HANGING CLOCK & RAILINGS ----
  const archGroup = new THREE.Group();
  archGroup.name = 'station_canopy_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'station_paver_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Subtle pastel woven platform runner mat at center (y >= 0.024)
  const welcomeMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.024, 1.85)), creamMat);
  welcomeMat.name = 'station_welcome_mat';
  welcomeMat.position.set(0, 0.024, -0.3);
  archGroup.add(welcomeMat);
  addBox(archGroup, 3.05, 0.026, 1.7, mintMat, 0, 0.025, -0.3, null);

  // Yellow tactile safety edge strip along North platform trackside
  addBox(archGroup, W, 0.03, 0.24, yellowMat, 0, 0.018, -halfD + 0.16, ink);

  // Mint-Green Station Canopy Roof + Scalloped "SUNNY HILLS STATION" Crest Banner framed clearly in Depan POV!
  const canopyY = 3.96;
  const beamY = 3.74;
  const signZ = -halfD + 0.52;
  addBox(archGroup, W + 1.4, 0.24, D + 1.2, mintMat, 0, canopyY, 0, ink);
  addBox(archGroup, W + 1.5, 0.36, 0.22, mintMat, 0, canopyY - 0.04, -halfD - 0.45, ink);
  addBox(archGroup, W + 1.5, 0.36, 0.22, mintMat, 0, canopyY - 0.04, halfD + 0.45, ink);
  // Central arched "SUNNY HILLS STATION" crest banner facing South (clearly inside upper Depan frame!)
  addBox(archGroup, 5.2, 0.82, 0.18, mintMat, 0, 3.48, signZ, ink);
  const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.95, 0.72)), signMainMat);
  signFace.position.set(0, 3.48, signZ + 0.1);
  archGroup.add(signFace);
  // Decorative scalloped crown dome atop crest
  const crown = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.95, 22, 0, Math.PI)), mintMat);
  crown.position.set(0, 3.86, signZ + 0.02);
  archGroup.add(crown);

  // 4 Heavy Honey-Oak Timber Support Pillars with Upward-Flaring Knee Braces!
  const pillarCoords: Array<[number, number]> = [
    [-2.7, -halfD + 0.45],
    [2.7, -halfD + 0.45],
    [-4.6, 1.85],
    [4.6, 1.85],
  ];
  for (const [px, pz] of pillarCoords) {
    addBox(archGroup, 0.28, beamY + 0.12, 0.28, oakMat, px, (beamY + 0.12) / 2, pz, ink);
    for (const dir of [-1, 1]) {
      const brace = addBox(archGroup, 0.14, 0.95, 0.14, oakMat, px + dir * 0.34, beamY - 0.36, pz, ink);
      brace.rotation.z = -dir * 0.72;
    }
  }
  // Overhead timber roof crossbeams + 4 glowing pastel tube platform lamps!
  for (const bz of [-halfD + 0.45, -1.6, 1.85]) {
    addBox(archGroup, W, 0.22, 0.24, oakMat, 0, beamY, bz, ink);
  }
  for (const [lx, lz] of [
    [-2.05, -2.15],
    [2.05, -2.15],
    [-3.6, 0.2],
    [3.6, 0.2],
  ]) {
    addCyl(archGroup, 0.025, 0.025, 0.46, 8, mintDeepMat, lx - 0.42, beamY - 0.22, lz, null);
    addCyl(archGroup, 0.025, 0.025, 0.46, 8, mintDeepMat, lx + 0.42, beamY - 0.22, lz, null);
    addBox(archGroup, 1.15, 0.1, 0.18, mintMat, lx, beamY - 0.46, lz, ink);
    addBox(archGroup, 1.06, 0.06, 0.12, lampGlowMat, lx, beamY - 0.52, lz, null);
  }

  // Iconic Double-Sided Suspended Round Brass Station Clock directly beneath the SUNNY HILLS banner!
  addCyl(archGroup, 0.032, 0.032, 0.42, 8, oakDarkMat, 0, 2.98, signZ, ink);
  const clockDrum = addCyl(archGroup, 0.44, 0.44, 0.16, 24, goldMat, 0, 2.58, signZ, ink);
  clockDrum.rotation.x = Math.PI / 2;
  const clockFront = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.38, 24)), clockFaceMat);
  clockFront.position.set(0, 2.58, signZ + 0.09);
  archGroup.add(clockFront);
  const clockBack = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.38, 24)), clockFaceMat);
  clockBack.position.set(0, 2.58, signZ - 0.09);
  clockBack.rotation.y = Math.PI;
  archGroup.add(clockBack);

  // Decorative Mint Wrought-Iron Platform Railings on Left & Right of North Edge!
  const addIronRailing = (rx: number, rw: number, rz: number, rotY = 0) => {
    const rg = new THREE.Group();
    rg.position.set(rx, 0, rz);
    rg.rotation.y = rotY;
    addBox(rg, rw, 0.08, 0.08, mintDeepMat, 0, 0.96, 0, ink);
    addBox(rg, rw, 0.06, 0.06, mintDeepMat, 0, 0.16, 0, ink);
    const posts = Math.max(4, Math.floor(rw / 0.38));
    for (let i = 0; i <= posts; i++) {
      const px = -rw / 2 + (i / posts) * rw;
      addCyl(rg, 0.024, 0.024, 0.96, 8, mintMat, px, 0.48, 0, ink);
    }
    addSphere(rg, 0.075, mintMat, -rw / 2, 1.04, 0, ink);
    addSphere(rg, 0.075, mintMat, rw / 2, 1.04, 0, ink);
    archGroup.add(rg);
  };
  addIronRailing(-4.15, 2.75, -halfD + 0.08, 0);
  addIronRailing(4.15, 2.75, -halfD + 0.08, 0);
  addIronRailing(halfW - 0.15, 2.8, -1.8, Math.PI / 2);

  // ---- EXTERIOR 3D RAILWAY TRACKS, PASTEL STORYBOOK TRAIN & ROLLING SUNNY HILLS ----
  const railGroup = new THREE.Group();
  railGroup.name = 'station_railway_hills_3d';
  root.add(railGroup);

  // Sunlit pastel meadow ground plane beneath tracks & countryside hills
  const meadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(80, 56)), hillLightMat);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.set(0, -0.36, -halfD - 18);
  railGroup.add(meadow);
  // Gravel trackbed & steel rails with wooden crossties just North of the platform!
  addBox(railGroup, 54, 0.14, 2.9, creamMat, 0, -0.28, -halfD - 1.75, null);
  addBox(railGroup, 54, 0.08, 0.11, railMat, 0, -0.14, -halfD - 1.15, ink);
  addBox(railGroup, 54, 0.08, 0.11, railMat, 0, -0.14, -halfD - 2.35, ink);
  for (let tx = -18; tx <= 18; tx += 0.72) {
    addBox(railGroup, 0.22, 0.06, 1.65, oakDarkMat, tx, -0.2, -halfD - 1.75, null);
  }
  // Cute Pastel Mint & Cream Storybook Train Coach parked gently on the far-right siding!
  const trainX = 7.4;
  const trainZ = -halfD - 1.75;
  addBox(railGroup, 4.8, 1.75, 1.48, mintMat, trainX, 0.95, trainZ, ink);
  addBox(railGroup, 4.95, 0.22, 1.56, creamMat, trainX, 1.88, trainZ, ink);
  addBox(railGroup, 4.82, 0.24, 1.5, goldMat, trainX, 0.78, trainZ, null);
  for (const wx of [-1.4, -0.45, 0.45, 1.4]) {
    addBox(railGroup, 0.68, 0.62, 1.52, skyBlueMat, trainX + wx, 1.32, trainZ, ink);
  }
  for (const cx of [-1.6, 1.6]) {
    addCyl(railGroup, 0.24, 0.24, 1.56, 12, railMat, trainX + cx, 0.06, trainZ, ink).rotation.x = Math.PI / 2;
  }

  // Rolling Sunlit Green Hills & Miniature Pastel Village Cottages in the distance!
  addSphere(railGroup, 9.5, hillLightMat, -6.5, -3.4, -halfD - 14.5, null, [1.8, 0.82, 0.7]);
  addSphere(railGroup, 10.2, hillMidMat, 6.2, -3.5, -halfD - 16.0, null, [1.9, 0.88, 0.75]);
  addSphere(railGroup, 8.8, hillLightMat, 0.8, -3.6, -halfD - 19.5, null, [2.1, 0.8, 0.65]);
  // Tiny pastel hillside village cottages
  for (const [vx, vy, vz] of [
    [1.6, 0.35, -halfD - 10.5],
    [2.75, 0.48, -halfD - 11.4],
    [3.65, 0.28, -halfD - 10.2],
  ]) {
    addBox(railGroup, 0.64, 0.5, 0.54, creamMat, vx, vy, vz, ink);
    addCone(railGroup, 0.5, 0.36, 4, coralMat, vx, vy + 0.42, vz, ink).rotation.y = Math.PI / 4;
  }
  // Distant rounded hill trees
  for (const [tx, tz] of [
    [-4.8, -halfD - 7.8],
    [-2.4, -halfD - 9.2],
    [5.4, -halfD - 8.5],
    [7.8, -halfD - 9.6],
  ]) {
    addCyl(railGroup, 0.14, 0.18, 0.9, 8, oakDarkMat, tx, 0.35, tz, null);
    addSphere(railGroup, 0.72, hillMidMat, tx, 1.15, tz, 0x5c9652);
  }

  // ---- WOODEN TICKET BOOTH ("TICKETS" + "OPEN" + FLOWERPOTS, WEST FOREGROUND!) ----
  const boothGroup = new THREE.Group();
  boothGroup.name = 'station_ticket_booth_3d';
  root.add(boothGroup);

  const bx = -4.25;
  const bz = -1.15;
  addSoftShadowDisc(boothGroup, bx, bz, 1.35, 1.85);
  addBox(boothGroup, 2.25, 2.38, 2.55, oakMat, bx, 1.19, bz, ink);
  // Sloped mint booth roof
  addBox(boothGroup, 2.58, 0.22, 2.86, mintMat, bx + 0.05, 2.48, bz, ink);
  addBox(boothGroup, 2.22, 0.26, 2.52, mintDeepMat, bx + 0.02, 2.66, bz, ink);
  // Arched Ticket Window facing East (+X) with wooden counter shelf, potted flower & vintage lantern!
  addBox(boothGroup, 0.08, 1.05, 0.94, skyBlueMat, bx + 1.14, 1.5, bz, ink);
  addBox(boothGroup, 0.36, 0.1, 1.32, oakDarkMat, bx + 1.24, 0.98, bz, ink);
  // "TICKETS" Plaque above ticket window & "OPEN" sign on front (+Z) face!
  const ticketPlaque = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 0.3)), ticketSignMat);
  ticketPlaque.position.set(bx + 1.15, 2.18, bz);
  ticketPlaque.rotation.y = Math.PI / 2;
  boothGroup.add(ticketPlaque);
  const openPlaque = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 0.34)), openSignMat);
  openPlaque.position.set(bx + 0.1, 1.56, bz + 1.29);
  boothGroup.add(openPlaque);
  // Brass Station Lantern & Mini Potted Flower on the ticket counter ledge!
  addCyl(boothGroup, 0.08, 0.095, 0.22, 10, goldMat, bx + 1.26, 1.14, bz - 0.36, ink);
  addCyl(boothGroup, 0.055, 0.055, 0.12, 10, lampGlowMat, bx + 1.26, 1.16, bz - 0.36, null);
  addCyl(boothGroup, 0.09, 0.07, 0.14, 10, coralMat, bx + 1.26, 1.1, bz + 0.36, ink);
  addSphere(boothGroup, 0.11, pinkMat, bx + 1.26, 1.22, bz + 0.36, ink);
  // 3 Cheerful Ceramic Flowerpots (Pink, Yellow, Sky-Blue) clustered cleanly beside Ticket Booth corner in Depan POV!
  const potSpecs: Array<[number, number, THREE.Material, THREE.Material]> = [
    [-3.18, 0.28, pinkMat, coralMat],
    [-2.72, 0.36, yellowMat, yellowMat],
    [-2.26, 0.24, skyBlueMat, skyBlueMat],
  ];
  for (const [fx, fz, pMat, flMat] of potSpecs) {
    addCyl(boothGroup, 0.22, 0.16, 0.34, 12, pMat, fx, 0.17, fz, ink);
    addSphere(boothGroup, 0.2, hillMidMat, fx, 0.4, fz, ink);
    addSphere(boothGroup, 0.11, flMat, fx - 0.06, 0.58, fz, ink);
    addSphere(boothGroup, 0.1, creamMat, fx + 0.08, 0.54, fz + 0.05, ink);
  }

  // ---- PLATFORM WAITING BENCH, STACKED TRAVEL SUITCASES & BRASS LUGGAGE TROLLEY (EAST!) ----
  const propsGroup = new THREE.Group();
  propsGroup.name = 'station_platform_props_3d';
  root.add(propsGroup);

  // 1. Classic Honey-Oak & Mint-Iron Platform Bench (East Mid)
  const wbx = 3.85;
  const wbz = -0.85;
  addSoftShadowDisc(propsGroup, wbx, wbz, 0.88, 1.28);
  addBox(propsGroup, 0.78, 0.09, 2.25, oakMat, wbx, 0.48, wbz, ink);
  addBox(propsGroup, 0.09, 0.54, 2.25, oakMat, wbx + 0.35, 0.82, wbz, ink);
  for (const lz of [-1.02, 0, 1.02]) {
    addBox(propsGroup, 0.76, 0.48, 0.09, mintDeepMat, wbx, 0.24, wbz + lz, ink);
  }
  // Stacked Pastel Vintage Travel Suitcases & Yellow Umbrella beside/on bench!
  addBox(propsGroup, 0.58, 0.38, 0.86, coralMat, wbx - 0.18, 0.72, wbz - 0.45, ink);
  addBox(propsGroup, 0.6, 0.4, 0.08, oakDarkMat, wbx - 0.18, 0.72, wbz - 0.72, ink);
  addBox(propsGroup, 0.6, 0.4, 0.08, oakDarkMat, wbx - 0.18, 0.72, wbz - 0.18, ink);
  addBox(propsGroup, 0.44, 0.28, 0.62, skyBlueMat, wbx - 0.16, 1.05, wbz - 0.42, ink);
  // Cute Yellow Travel Umbrella resting on bench seat
  addCyl(propsGroup, 0.04, 0.02, 0.92, 8, yellowMat, wbx - 0.08, 0.56, wbz + 0.46, ink).rotation.x = Math.PI / 2;

  // 2. Vintage Brass Station Luggage Trolley (North-East!)
  const ltx = 3.35;
  const ltz = -3.35;
  addSoftShadowDisc(propsGroup, ltx, ltz, 0.75, 0.6);
  addBox(propsGroup, 1.25, 0.1, 0.78, coralMat, ltx, 0.22, ltz, ink);
  addTorus(propsGroup, 0.42, 0.036, 8, 18, goldMat, ltx, 0.96, ltz, ink);
  addCyl(propsGroup, 0.03, 0.03, 0.78, 8, goldMat, ltx - 0.42, 0.6, ltz, ink);
  addCyl(propsGroup, 0.03, 0.03, 0.78, 8, goldMat, ltx + 0.42, 0.6, ltz, ink);
  // Luggage & round hatbox piled on trolley!
  addBox(propsGroup, 0.68, 0.42, 0.52, skyBlueMat, ltx - 0.15, 0.48, ltz, ink);
  addCyl(propsGroup, 0.2, 0.2, 0.26, 14, pinkMat, ltx + 0.34, 0.4, ltz, ink);
  addBox(propsGroup, 0.46, 0.26, 0.36, yellowMat, ltx - 0.12, 0.82, ltz, ink);

  // ---- SOUTH CONCOURSE ZONE (BALIK POV: LUGGAGE LOCKERS, DEPARTURE BOARD, SNACK KIOSK!) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'station_south_concourse_zone';
  root.add(southGroup);

  // Timber Concourse Backdrop Wall along South edge
  addBox(southGroup, W, H - 0.55, 0.24, creamMat, 0, (H - 0.55) / 2, halfD + 0.12, null);
  addBox(southGroup, W, 1.18, 0.14, oakMat, 0, 0.59, halfD - 0.04, ink);

  // Open-Front Baggage Locker & Lost-and-Found Unit flush against South concourse wall
  const lbx = -0.35;
  const lbz = halfD - 0.34;
  addSoftShadowDisc(southGroup, lbx, lbz, 1.55, 0.44);
  addBox(southGroup, 2.7, 1.65, 0.06, mintMat, lbx, 0.825, lbz + 0.22, ink);
  addBox(southGroup, 0.09, 1.65, 0.46, mintDeepMat, lbx - 1.32, 0.825, lbz + 0.01, ink);
  addBox(southGroup, 0.09, 1.65, 0.46, mintDeepMat, lbx + 1.32, 0.825, lbz + 0.01, ink);
  addBox(southGroup, 0.07, 1.58, 0.42, mintDeepMat, lbx - 0.44, 0.825, lbz + 0.01, ink);
  addBox(southGroup, 0.07, 1.58, 0.42, mintDeepMat, lbx + 0.44, 0.825, lbz + 0.01, ink);
  addBox(southGroup, 2.78, 0.09, 0.5, oakMat, lbx, 1.68, lbz + 0.01, ink);
  addBox(southGroup, 2.6, 0.07, 0.42, oakMat, lbx, 0.86, lbz + 0.01, ink);
  addBox(southGroup, 2.6, 0.08, 0.44, oakMat, lbx, 0.06, lbz + 0.01, ink);
  // Suitcases, Parcels, Hats & Lanterns stored inside open baggage cubbies!
  addBox(southGroup, 0.58, 0.44, 0.32, coralMat, lbx - 0.88, 0.32, lbz, ink);
  addBox(southGroup, 0.54, 0.4, 0.32, skyBlueMat, lbx, 0.3, lbz, ink);
  addBox(southGroup, 0.52, 0.38, 0.3, yellowMat, lbx + 0.88, 0.29, lbz, ink);
  addCyl(southGroup, 0.16, 0.16, 0.24, 14, pinkMat, lbx - 0.88, 1.04, lbz, ink);
  addBox(southGroup, 0.44, 0.3, 0.28, oakMat, lbx, 1.06, lbz, ink);
  addCyl(southGroup, 0.11, 0.13, 0.28, 10, goldMat, lbx + 0.88, 1.05, lbz, ink);
  // Framed Departure Schedule Board mounted above the baggage cubbies!
  addBox(southGroup, 2.25, 1.02, 0.08, oakDarkMat, lbx, 2.62, halfD - 0.08, ink);
  addBox(southGroup, 2.08, 0.86, 0.09, mintDeepMat, lbx, 2.62, halfD - 0.1, null);
  for (let row = 0; row < 4; row++) {
    addBox(southGroup, 1.75, 0.08, 0.04, row === 0 ? yellowMat : creamMat, lbx, 2.86 - row * 0.18, halfD - 0.15, null);
  }

  // Retro Pastel Coral Postbox (South-West) & Second Cozy Waiting Bench (South-East)
  addSoftShadowDisc(southGroup, -3.15, halfD - 0.72, 0.45, 0.45);
  addCyl(southGroup, 0.28, 0.3, 1.24, 14, coralMat, -3.15, 0.62, halfD - 0.72, ink);
  addSphere(southGroup, 0.3, coralMat, -3.15, 1.26, halfD - 0.72, ink);
  addBox(southGroup, 0.28, 0.07, 0.08, goldMat, -3.15, 1.02, halfD - 1.01, ink);

  // Cozy South-East Station Coffee & Pastry Cart
  const skx = 2.85;
  const skz = halfD - 0.92;
  addSoftShadowDisc(southGroup, skx, skz, 0.95, 0.6);
  addBox(southGroup, 1.55, 0.92, 0.76, creamMat, skx, 0.46, skz, ink);
  addBox(southGroup, 1.64, 0.09, 0.84, oakMat, skx, 0.95, skz, ink);
  addBox(southGroup, 1.66, 0.24, 0.86, coralMat, skx, 2.18, skz, ink);
  addCyl(southGroup, 0.04, 0.04, 1.22, 8, oakDarkMat, skx - 0.72, 1.56, skz - 0.34, ink);
  addCyl(southGroup, 0.04, 0.04, 1.22, 8, oakDarkMat, skx + 0.72, 1.56, skz - 0.34, ink);
  // Espresso pot, pastel cups & pastry dome on cart!
  addCyl(southGroup, 0.12, 0.14, 0.28, 12, mintMat, skx - 0.38, 1.14, skz, ink);
  addSphere(southGroup, 0.2, yellowMat, skx + 0.18, 1.08, skz, ink, [1.2, 0.85, 1.2]);
  addCyl(southGroup, 0.06, 0.05, 0.13, 10, pinkMat, skx + 0.56, 1.06, skz - 0.12, ink);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 3. KLINIK HEWAN CERIA (`clinic_vet`)
// ============================================================================

export const FULL3D_VET_CLINIC_25D_PALETTE = {
  wallMint: 0xbce8d6,
  wainscotCream: 0xf9f0db,
  trimPeach: 0xe6c8a8,
  tileMint: 0xa6dcc6,
  tileWhite: 0xfbf8ee,
  curtainYellow: 0xfce484,
  clockLilac: 0xdabce6,
  heartCoral: 0xf49682,
  cabinetCream: 0xfaf0d6,
  backsplashTile: 0xf3ddb4,
  examPadAqua: 0x8cd8cc,
  woodWarm: 0xdca472,
  inkSepia: 0x7c5e4a,
} as const;

export function computeFull3DVetClinicBounds(floorY: number): Full3DRoomBounds {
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
    defaultRadius: 3.75,
    minDistance: 1.5,
    maxDistance: 4.08,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.44,
  };
}

export function getFull3DVetClinicFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'vet_west_waiting_sofa', minX: -4.85, maxX: -2.45, minZ: -2.6, maxZ: 0.4},
    {id: 'vet_nw_cat_tree_and_scale', minX: -4.75, maxX: -2.65, minZ: -4.45, maxZ: -2.95},
    {id: 'vet_east_exam_table', minX: 2.2, maxX: 4.2, minZ: -2.4, maxZ: 0.1},
    {id: 'vet_ne_supply_counter', minX: 2.5, maxX: 5.15, minZ: -4.5, maxZ: -2.95},
    {id: 'vet_south_reception', minX: -4.1, maxX: 4.1, minZ: 2.75, maxZ: 4.65},
  ];
}

function createVetCheckerFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const cells = 4;
    const cw = W / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#a6dcc6' : '#fbf8ee';
        ctx.fillRect(c * cw, r * cw, cw, cw);
        ctx.strokeStyle = '#92c2b0';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(c * cw + 1.25, r * cw + 1.25, cw - 2.5, cw - 2.5);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.5, repeatY: 3.0, anisotropy});
}

function createBacksplashTileTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f3ddb4';
    ctx.fillRect(0, 0, W, H);
    const cells = 6;
    const cw = W / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f6e3be' : '#eed4a6';
        ctx.fillRect(c * cw + 2, r * cw + 2, cw - 4, cw - 4);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3, repeatY: 1, anisotropy});
}

function createPawArtTexture(anisotropy: number, withHeart: boolean): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fdf6e4';
    ctx.fillRect(0, 0, S, S);
    if (withHeart) {
      ctx.fillStyle = '#f49682';
      ctx.beginPath();
      ctx.moveTo(S / 2, 204);
      ctx.bezierCurveTo(36, 146, 36, 56, S / 2, 86);
      ctx.bezierCurveTo(220, 56, 220, 146, S / 2, 204);
      ctx.fill();
      ctx.strokeStyle = '#7c5e4a';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    const pawCol = withHeart ? '#fdf6e4' : '#dba880';
    ctx.fillStyle = pawCol;
    const scale = withHeart ? 0.62 : 1.0;
    const cy = withHeart ? 136 : 148;
    // Main pad
    ctx.beginPath();
    ctx.ellipse(S / 2, cy, 42 * scale, 32 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    // 4 toe beans
    const toes: Array<[number, number]> = [
      [-46, -28],
      [-18, -50],
      [18, -50],
      [46, -28],
    ];
    for (const [tx, ty] of toes) {
      ctx.beginPath();
      ctx.ellipse(S / 2 + tx * scale, cy + ty * scale, 15 * scale, 20 * scale, tx * 0.008, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DVetClinic(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DVetClinicBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_VET_CLINIC_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_clinic_vet', floorY, [-3.6, 3.6, -3.5, 1.5], [0, 3.2, 0]);
  const {root, addBox, addCyl, addSphere, addCone, addTorus, addSoftShadowDisc, createCelMat, trackGeo, trackMat, trackTex} = ctx;

  // Sunny garden trees strictly framed outside the North window (zero foliage clipping into West/East/South walls!)
  ctx.buildSkyAndBackyard({
    seed: 8831,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -3.1, z: -halfD - 3.8, scale: 1.05},
      {x: -1.7, z: -halfD - 5.2, scale: 1.15},
    ],
  });

  const floorTex = trackTex(createVetCheckerFloorTexture(maxAnisotropy));
  const backsplashTex = trackTex(createBacksplashTileTexture(maxAnisotropy));
  const pawTex = trackTex(createPawArtTexture(maxAnisotropy, false));
  const heartPawTex = trackTex(createPawArtTexture(maxAnisotropy, true));
  const clockTex = trackTex(createStationClockTexture(maxAnisotropy));
  const glassSheenTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0x8cc2ae, flatness: 0.88, sunPool: true});
  const wallMintMat = createCelMat({colorHex: P.wallMint, shadowTintHex: 0x98cab6, flatness: 0.88});
  const wainscotMat = createCelMat({colorHex: P.wainscotCream, shadowTintHex: 0xe2d4ba, flatness: 0.88});
  const trimPeachMat = createCelMat({colorHex: P.trimPeach, shadowTintHex: 0xc8a888, flatness: 0.84});
  const curtainMat = createCelMat({colorHex: P.curtainYellow, shadowTintHex: 0xdec260, flatness: 0.86});
  const lilacMat = createCelMat({colorHex: P.clockLilac, shadowTintHex: 0xb898c6, flatness: 0.86});
  const coralMat = createCelMat({colorHex: P.heartCoral, shadowTintHex: 0xd47664, flatness: 0.84});
  const cabinetMat = createCelMat({colorHex: P.cabinetCream, shadowTintHex: 0xe2d4b8, flatness: 0.86});
  const backsplashMat = createCelMat({colorHex: 0xffffff, map: backsplashTex, shadowTintHex: 0xd6bc92, flatness: 0.86});
  const aquaMat = createCelMat({colorHex: P.examPadAqua, shadowTintHex: 0x6ab8ac, flatness: 0.84});
  const woodMat = createCelMat({colorHex: P.woodWarm, shadowTintHex: 0xb88052, flatness: 0.82});
  const skyBlueMat = createCelMat({colorHex: 0xa4daf2, shadowTintHex: 0x80b8d4, flatness: 0.86});
  const pawArtMat = createCelMat({colorHex: 0xffffff, map: pawTex, flatness: 0.92});
  const heartArtMat = createCelMat({colorHex: 0xffffff, map: heartPawTex, flatness: 0.92});
  const clockFaceMat = createCelMat({colorHex: 0xffffff, map: clockTex, flatness: 0.94});
  const lampGlowMat = createCelMat({colorHex: 0xfff8d6, flatness: 0.96, emissiveBoost: 0.72});
  ctx.registerEmissiveLampMat(lampGlowMat, 0.5, 0.96);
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

  // ---- MINT & CREAM VET CLINIC ARCHITECTURE ----
  const archGroup = new THREE.Group();
  archGroup.name = 'vet_clinic_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'vet_checker_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Soft Pastel Center Clinic Welcome Mat (y >= 0.025)
  const matMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.5, 0.024, 28)), wainscotMat);
  matMesh.name = 'vet_welcome_mat';
  matMesh.position.set(0, 0.025, -0.3);
  archGroup.add(matMesh);
  addTorus(archGroup, 1.5, 0.03, 8, 28, aquaMat, 0, 0.029, -0.3, null).rotation.x = Math.PI / 2;

  // Ceiling & Warm Pastel Dome Ceiling Lamp
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W + 0.4, D + 0.4)), wainscotMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, 0);
  archGroup.add(ceiling);
  addCyl(archGroup, 0.56, 0.56, 0.12, 20, trimPeachMat, 0, H - 0.06, -0.25, ink);
  addSphere(archGroup, 0.48, lampGlowMat, 0, H - 0.14, -0.25, ink, [1, 0.48, 1]);

  // North Wall with Left Sunny Garden Window (x = -3.85 .. -1.85, y = 1.65 .. 3.45)!
  // Lower cream wainscoting across entire North wall (y = 0 .. 1.52)
  addBox(archGroup, W, 1.52, 0.24, wainscotMat, 0, 0.76, -halfD - 0.12, null);
  addBox(archGroup, W, 0.14, 0.12, trimPeachMat, 0, 1.52, -halfD + 0.04, ink);
  addBox(archGroup, W, 0.18, 0.12, trimPeachMat, 0, 0.09, -halfD + 0.04, ink);
  // Upper Mint North wall around window opening
  addBox(archGroup, 1.78, H - 1.52, 0.24, wallMintMat, -halfW + 0.89, 1.52 + (H - 1.52) / 2, -halfD - 0.12, null);
  addBox(archGroup, 7.48, H - 1.52, 0.24, wallMintMat, 1.86, 1.52 + (H - 1.52) / 2, -halfD - 0.12, null);
  addBox(archGroup, 2.2, 0.92, 0.24, wallMintMat, -2.85, H - 0.46, -halfD - 0.12, null);
  addBox(archGroup, 2.2, 0.2, 0.24, wallMintMat, -2.85, 1.62, -halfD - 0.12, null);
  // Window casing, mullions, butter-yellow rod & flowing curtains (exact 2.5D plate match!)
  const winX = -2.85;
  addBox(archGroup, 2.16, 0.12, 0.18, wainscotMat, winX, 3.45, -halfD + 0.04, ink);
  addBox(archGroup, 2.24, 0.12, 0.22, wainscotMat, winX, 1.68, -halfD + 0.06, ink);
  addBox(archGroup, 0.12, 1.84, 0.18, wainscotMat, winX - 1.02, 2.56, -halfD + 0.04, ink);
  addBox(archGroup, 0.12, 1.84, 0.18, wainscotMat, winX + 1.02, 2.56, -halfD + 0.04, ink);
  addBox(archGroup, 0.07, 1.72, 0.1, wainscotMat, winX, 2.56, -halfD + 0.04, ink);
  const winPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.94, 1.72)), glassMat);
  winPane.position.set(winX, 2.56, -halfD);
  archGroup.add(winPane);
  // Curtain rod & twin flowing butter-yellow curtains
  addCyl(archGroup, 0.036, 0.036, 2.68, 10, wainscotMat, winX, 3.62, -halfD + 0.14, ink).rotation.z = Math.PI / 2;
  addSphere(archGroup, 0.08, wainscotMat, winX - 1.38, 3.62, -halfD + 0.14, ink);
  addSphere(archGroup, 0.08, wainscotMat, winX + 1.38, 3.62, -halfD + 0.14, ink);
  addBox(archGroup, 0.56, 2.18, 0.12, curtainMat, winX - 0.94, 2.52, -halfD + 0.14, ink);
  addBox(archGroup, 0.56, 2.18, 0.12, curtainMat, winX + 0.94, 2.52, -halfD + 0.14, ink);

  // East, West & South Walls (mint upper + cream wainscoting + peach trim!)
  for (const side of [-1, 1]) {
    const wx = side * halfW;
    addBox(archGroup, 0.24, 1.52, D, wainscotMat, wx + side * 0.12, 0.76, 0, null);
    addBox(archGroup, 0.24, H - 1.52, D, wallMintMat, wx + side * 0.12, 1.52 + (H - 1.52) / 2, 0, null);
    addBox(archGroup, 0.12, 0.14, D, trimPeachMat, wx - side * 0.04, 1.52, 0, ink);
    addBox(archGroup, 0.12, 0.18, D, trimPeachMat, wx - side * 0.04, 0.09, 0, ink);
  }
  addBox(archGroup, W, 1.52, 0.24, wainscotMat, 0, 0.76, halfD + 0.12, null);
  addBox(archGroup, W, H - 1.52, 0.24, wallMintMat, 0, 1.52 + (H - 1.52) / 2, halfD + 0.12, null);
  addBox(archGroup, W, 0.14, 0.12, trimPeachMat, 0, 1.52, halfD - 0.04, ink);
  addBox(archGroup, W, 0.18, 0.12, trimPeachMat, 0, 0.09, halfD - 0.04, ink);
  // Warm cream backsplash tiles on North-East & East corner matching the 2.5D plate!
  addBox(archGroup, 3.6, 0.88, 0.06, backsplashMat, 3.75, 2.02, -halfD + 0.03, ink);
  addBox(archGroup, 0.06, 0.88, 3.6, backsplashMat, halfW - 0.03, 2.02, -halfD + 1.85, ink);

  // ---- NORTH WALL CLOCK, PAWPRINT ART & GLASS-FRONT TREAT CABINETS (EXACT PLATE MATCH!) ----
  const northArtGroup = new THREE.Group();
  northArtGroup.name = 'vet_north_cabinets_and_art';
  root.add(northArtGroup);

  // Round Pastel Lilac Wall Clock (center North)
  const clkRim = addCyl(northArtGroup, 0.42, 0.42, 0.09, 22, lilacMat, 0.05, 3.38, -halfD + 0.06, ink);
  clkRim.rotation.x = Math.PI / 2;
  const clkFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.34, 22)), clockFaceMat);
  clkFace.position.set(0.05, 3.38, -halfD + 0.115);
  northArtGroup.add(clkFace);

  // Twin Framed Pawprint & Heart-Paw Wall Prints below clock!
  for (const [ax, artMat] of [
    [-0.58, pawArtMat],
    [0.68, heartArtMat],
  ] as Array<[number, THREE.Material]>) {
    addBox(northArtGroup, 0.96, 0.96, 0.07, woodMat, ax, 2.28, -halfD + 0.05, ink);
    const artPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.8, 0.8)), artMat);
    artPlane.position.set(ax, 2.28, -halfD + 0.092);
    northArtGroup.add(artPlane);
  }

  // L-Shaped Cream Glass-Front Upper Cabinets packed with Treat Jars & Rolled Pastel Towels!
  const cabX = 3.65;
  const cabZ = -halfD + 0.34;
  addBox(northArtGroup, 2.85, 1.15, 0.06, cabinetMat, cabX, 3.12, cabZ - 0.28, ink);
  addBox(northArtGroup, 2.85, 0.08, 0.56, cabinetMat, cabX, 3.68, cabZ, ink);
  addBox(northArtGroup, 2.85, 0.08, 0.56, cabinetMat, cabX, 2.56, cabZ, ink);
  addBox(northArtGroup, 2.75, 0.06, 0.48, cabinetMat, cabX, 3.1, cabZ, ink);
  addBox(northArtGroup, 0.08, 1.15, 0.56, cabinetMat, cabX - 1.4, 3.12, cabZ, ink);
  addBox(northArtGroup, 0.08, 1.15, 0.56, cabinetMat, cabX + 1.4, 3.12, cabZ, ink);
  addBox(northArtGroup, 0.07, 1.1, 0.52, cabinetMat, cabX, 3.12, cabZ, ink);
  // Visible 3D Biscuit Jars, Vitamin Bottles & Rolled Towels inside the open/glass cabinet!
  for (let j = 0; j < 2; j++) {
    addCyl(northArtGroup, 0.13, 0.13, 0.28, 12, j === 0 ? woodMat : coralMat, cabX - 1.02 + j * 0.44, 3.28, cabZ, ink);
    addCyl(northArtGroup, 0.12, 0.12, 0.06, 12, aquaMat, cabX - 1.02 + j * 0.44, 3.44, cabZ, ink);
    addCyl(northArtGroup, 0.12, 0.12, 0.24, 12, j === 0 ? lilacMat : curtainMat, cabX - 1.02 + j * 0.44, 2.74, cabZ, ink);
  }
  // Rolled pastel cream & sky-blue towels in right bay!
  for (const [tx, ty, tMat] of [
    [0.42, 3.22, wainscotMat],
    [0.72, 3.22, wainscotMat],
    [1.02, 3.22, wainscotMat],
    [0.57, 3.38, wainscotMat],
    [0.42, 2.7, skyBlueMat],
    [0.72, 2.7, skyBlueMat],
    [1.02, 2.7, skyBlueMat],
    [0.57, 2.86, skyBlueMat],
  ] as Array<[number, number, THREE.Material]>) {
    addCyl(northArtGroup, 0.095, 0.095, 0.34, 12, tMat, cabX + tx, ty, cabZ, ink).rotation.x = Math.PI / 2;
  }
  // Transparent glass cabinet doors + knobs
  const cabGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.65, 1.02)), glassMat);
  cabGlass.position.set(cabX, 3.12, cabZ + 0.29);
  northArtGroup.add(cabGlass);
  addSphere(northArtGroup, 0.045, skyBlueMat, cabX - 0.14, 2.72, cabZ + 0.32, ink);
  addSphere(northArtGroup, 0.045, skyBlueMat, cabX + 0.14, 2.72, cabZ + 0.32, ink);

  // ---- ABUNDANT VET CLINIC 3D EQUIPMENT, EXAM TABLE, CAT TREE, PET CARRIER & SOFA ----
  const careGroup = new THREE.Group();
  careGroup.name = 'vet_exam_and_care_3d';
  root.add(careGroup);

  // 1. Cushioned Veterinary Exam Table with Medical Tray, Stethoscope, Bandages & Plush Puppy (East Mid!)
  const ex = 3.12;
  const ez = -1.25;
  addSoftShadowDisc(careGroup, ex, ez, 1.05, 1.28);
  addBox(careGroup, 1.28, 0.64, 1.95, cabinetMat, ex, 0.36, ez, ink);
  addBox(careGroup, 1.38, 0.12, 2.08, trimPeachMat, ex, 0.74, ez, ink);
  // Soft Aqua Exam Mattress Pad
  addBox(careGroup, 1.12, 0.12, 1.72, aquaMat, ex - 0.02, 0.86, ez, ink);
  // Cute Plush Golden Puppy sitting patiently on the exam pad (with face, collar & tail)!
  addSphere(careGroup, 0.18, woodMat, ex - 0.05, 1.08, ez - 0.35, ink, [0.95, 1.15, 1.1]);
  addSphere(careGroup, 0.15, woodMat, ex - 0.05, 1.32, ez - 0.25, ink);
  addSphere(careGroup, 0.06, trimPeachMat, ex - 0.18, 1.3, ez - 0.25, ink, [0.6, 1.5, 0.8]);
  addSphere(careGroup, 0.06, trimPeachMat, ex + 0.08, 1.3, ez - 0.25, ink, [0.6, 1.5, 0.8]);
  addSphere(careGroup, 0.042, wainscotMat, ex - 0.05, 1.28, ez - 0.12, ink, [1.2, 0.9, 0.9]);
  addSphere(careGroup, 0.022, coralMat, ex - 0.05, 1.3, ez - 0.08, null);
  addCyl(careGroup, 0.11, 0.11, 0.04, 12, coralMat, ex - 0.05, 1.2, ez - 0.3, ink);
  addSphere(careGroup, 0.032, curtainMat, ex - 0.05, 1.17, ez - 0.2, ink);
  addCyl(careGroup, 0.03, 0.02, 0.18, 8, woodMat, ex - 0.05, 1.06, ez - 0.56, ink).rotation.x = -0.65;
  // Vet Clipboard, Pastel Stethoscope, Bandage Roll, Cotton Swab Jar & Pet Vitamin Bottle on Exam Table!
  addBox(careGroup, 0.28, 0.03, 0.36, woodMat, ex + 0.25, 0.94, ez + 0.55, ink);
  addBox(careGroup, 0.22, 0.035, 0.28, wainscotMat, ex + 0.25, 0.95, ez + 0.55, null);
  addTorus(careGroup, 0.12, 0.018, 8, 18, lilacMat, ex - 0.14, 0.94, ez + 0.28, ink).rotation.x = Math.PI / 2;
  addCyl(careGroup, 0.042, 0.042, 0.025, 12, skyBlueMat, ex - 0.26, 0.94, ez + 0.36, ink);
  addCyl(careGroup, 0.07, 0.07, 0.12, 12, coralMat, ex - 0.22, 0.98, ez + 0.62, ink);
  addCyl(careGroup, 0.06, 0.06, 0.18, 12, skyBlueMat, ex - 0.02, 1.01, ez + 0.7, ink);
  addCyl(careGroup, 0.055, 0.055, 0.14, 12, wainscotMat, ex + 0.28, 0.99, ez + 0.15, ink);
  addCyl(careGroup, 0.058, 0.058, 0.03, 12, aquaMat, ex + 0.28, 1.07, ez + 0.15, ink);

  // 1b. Rolling 2-Tier Pastel Veterinary Supply Trolley beside the Exam Table (East Corner!)
  const vx = 4.48;
  const vz = -2.28;
  addSoftShadowDisc(careGroup, vx, vz, 0.56, 0.44);
  addBox(careGroup, 0.88, 0.06, 0.56, cabinetMat, vx, 0.84, vz, ink);
  addBox(careGroup, 0.84, 0.05, 0.52, cabinetMat, vx, 0.42, vz, ink);
  for (const lx of [-0.38, 0.38]) {
    for (const lz of [-0.24, 0.24]) {
      addCyl(careGroup, 0.024, 0.024, 0.82, 8, skyBlueMat, vx + lx, 0.45, vz + lz, ink);
      addCyl(careGroup, 0.045, 0.045, 0.04, 10, woodMat, vx + lx, 0.045, vz + lz, ink).rotation.x = Math.PI / 2;
    }
  }
  addBox(careGroup, 0.32, 0.05, 0.24, skyBlueMat, vx - 0.22, 0.89, vz, ink);
  addCyl(careGroup, 0.05, 0.05, 0.18, 10, coralMat, vx + 0.06, 0.96, vz - 0.08, ink);
  addCyl(careGroup, 0.05, 0.05, 0.16, 10, lilacMat, vx + 0.2, 0.95, vz - 0.06, ink);
  addCyl(careGroup, 0.055, 0.055, 0.14, 10, curtainMat, vx + 0.12, 0.94, vz + 0.12, ink);
  addBox(careGroup, 0.36, 0.18, 0.3, aquaMat, vx, 0.54, vz, ink);

  // 2. North-East Veterinary Supply Counter with Sink Basin, Soap Pump & Treat Jars!
  const ncx = 3.75;
  const ncz = -3.85;
  addSoftShadowDisc(careGroup, ncx, ncz, 1.32, 0.58);
  addBox(careGroup, 2.45, 0.92, 0.78, cabinetMat, ncx, 0.46, ncz, ink);
  addBox(careGroup, 2.54, 0.09, 0.86, trimPeachMat, ncx, 0.96, ncz, ink);
  // Stainless Sink & Curved Faucet + Pastel Soap Dispenser & Treat Jar
  addBox(careGroup, 0.76, 0.05, 0.52, skyBlueMat, ncx - 0.55, 1.01, ncz, ink);
  addCyl(careGroup, 0.03, 0.03, 0.36, 8, skyBlueMat, ncx - 0.55, 1.18, ncz - 0.24, ink);
  addCyl(careGroup, 0.07, 0.07, 0.2, 10, coralMat, ncx + 0.18, 1.1, ncz, ink);
  addCyl(careGroup, 0.13, 0.13, 0.28, 12, curtainMat, ncx + 0.72, 1.14, ncz, ink);

  // 3. Pastel Cat Tree Scratching Post + Digital Pet Weighing Scale & Bowls (North-West!)
  const ctxX = -3.95;
  const ctxZ = -3.75;
  addSoftShadowDisc(careGroup, ctxX, ctxZ, 0.65, 0.65);
  addBox(careGroup, 0.85, 0.1, 0.85, trimPeachMat, ctxX, 0.06, ctxZ, ink);
  addCyl(careGroup, 0.1, 0.1, 0.88, 12, woodMat, ctxX - 0.16, 0.52, ctxZ, ink);
  addBox(careGroup, 0.68, 0.1, 0.62, aquaMat, ctxX - 0.08, 0.98, ctxZ, ink);
  addCyl(careGroup, 0.09, 0.09, 0.56, 12, woodMat, ctxX + 0.12, 1.28, ctxZ - 0.08, ink);
  addCyl(careGroup, 0.32, 0.3, 0.12, 16, curtainMat, ctxX + 0.12, 1.58, ctxZ - 0.08, ink);
  // Cute Little Pastel Kitty Plush & Hanging Pom-Pom Ball on the Cat Tree!
  addSphere(careGroup, 0.14, lilacMat, ctxX + 0.12, 1.74, ctxZ - 0.08, ink, [1.1, 0.9, 1.1]);
  addCone(careGroup, 0.042, 0.09, 6, lilacMat, ctxX + 0.05, 1.88, ctxZ - 0.08, ink);
  addCone(careGroup, 0.042, 0.09, 6, lilacMat, ctxX + 0.19, 1.88, ctxZ - 0.08, ink);
  addSphere(careGroup, 0.075, coralMat, ctxX - 0.24, 1.11, ctxZ + 0.12, ink);
  // Digital Pet Weighing Scale beside Cat Tree!
  const scX = -2.18;
  const scZ = -3.85;
  addBox(careGroup, 0.72, 0.08, 0.54, cabinetMat, scX, 0.05, scZ, ink);
  addBox(careGroup, 0.62, 0.04, 0.44, aquaMat, scX, 0.1, scZ, ink);
  addCyl(careGroup, 0.028, 0.028, 0.68, 8, skyBlueMat, scX, 0.42, scZ - 0.24, ink);
  addBox(careGroup, 0.32, 0.2, 0.08, cabinetMat, scX, 0.78, scZ - 0.22, ink);
  addBox(careGroup, 0.24, 0.12, 0.04, skyBlueMat, scX, 0.78, scZ - 0.18, null);
  // Pet Food & Water Bowl Stand beside Cat Tree
  addBox(careGroup, 0.68, 0.12, 0.34, woodMat, -2.95, 0.07, -3.95, ink);
  addCyl(careGroup, 0.13, 0.11, 0.1, 14, coralMat, -3.13, 0.16, -3.95, ink);
  addCyl(careGroup, 0.13, 0.11, 0.1, 14, skyBlueMat, -2.77, 0.16, -3.95, ink);

  // 4. Cozy Waiting Bench Sofa, Pet Carrier Crate & Toy Bone (West Mid!)
  const wfx = -3.75;
  const wfz = -1.1;
  addSoftShadowDisc(careGroup, wfx, wfz, 1.05, 1.32);
  addBox(careGroup, 1.12, 0.44, 2.25, cabinetMat, wfx, 0.28, wfz, ink);
  addBox(careGroup, 0.24, 0.96, 2.25, aquaMat, wfx - 0.48, 0.72, wfz, ink);
  addBox(careGroup, 0.92, 0.16, 2.1, aquaMat, wfx + 0.08, 0.54, wfz, ink);
  addBox(careGroup, 0.2, 0.4, 0.44, curtainMat, wfx - 0.24, 0.82, wfz - 0.52, ink);
  addBox(careGroup, 0.2, 0.4, 0.44, coralMat, wfx - 0.24, 0.82, wfz + 0.45, ink);
  // Cute Dog Chew Bone resting on sofa cushion
  addCyl(careGroup, 0.032, 0.032, 0.26, 8, wainscotMat, wfx + 0.18, 0.65, wfz + 0.05, ink).rotation.x = Math.PI / 2;
  addSphere(careGroup, 0.055, wainscotMat, wfx + 0.18, 0.65, wfz - 0.09, ink);
  addSphere(careGroup, 0.055, wainscotMat, wfx + 0.18, 0.65, wfz + 0.19, ink);
  // Cute Pastel Coral Pet Carrier sitting beside the waiting sofa!
  addBox(careGroup, 0.68, 0.52, 0.88, coralMat, wfx + 0.12, 0.28, wfz + 1.65, ink);
  addBox(careGroup, 0.7, 0.1, 0.9, wainscotMat, wfx + 0.12, 0.3, wfz + 1.65, ink);
  addBox(careGroup, 0.06, 0.34, 0.44, skyBlueMat, wfx + 0.47, 0.28, wfz + 1.65, ink);

  // ---- SOUTH RECEPTION & PET PHARMACY ZONE (BALIK POV!) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'vet_south_reception_zone';
  root.add(southGroup);

  // Open-Front Pet Pharmacy & Supply Cabinet flush against South wall (open facing -Z!)
  const sbx = -0.35;
  const sbz = halfD - 0.34;
  addSoftShadowDisc(southGroup, sbx, sbz, 1.48, 0.44);
  addBox(southGroup, 2.55, 1.62, 0.06, cabinetMat, sbx, 0.81, sbz + 0.22, ink);
  addBox(southGroup, 0.09, 1.62, 0.46, cabinetMat, sbx - 1.24, 0.81, sbz + 0.01, ink);
  addBox(southGroup, 0.09, 1.62, 0.46, cabinetMat, sbx + 1.24, 0.81, sbz + 0.01, ink);
  addBox(southGroup, 0.07, 1.56, 0.42, cabinetMat, sbx - 0.42, 0.81, sbz + 0.01, ink);
  addBox(southGroup, 0.07, 1.56, 0.42, cabinetMat, sbx + 0.42, 0.81, sbz + 0.01, ink);
  addBox(southGroup, 2.62, 0.09, 0.5, trimPeachMat, sbx, 1.64, sbz + 0.01, ink);
  addBox(southGroup, 2.45, 0.07, 0.42, trimPeachMat, sbx, 0.86, sbz + 0.01, ink);
  addBox(southGroup, 2.45, 0.08, 0.44, trimPeachMat, sbx, 0.06, sbz + 0.01, ink);
  // Stocked Kibble Bags, Pet Shampoo Bottles, Medicine Boxes & First-Aid Kit!
  const bottleMats = [aquaMat, coralMat, curtainMat, lilacMat, skyBlueMat];
  for (let i = 0; i < 4; i++) {
    addCyl(southGroup, 0.07, 0.07, 0.28 + (i % 2) * 0.06, 10, bottleMats[i], sbx - 1.05 + i * 0.16, 1.06, sbz, ink);
  }
  addBox(southGroup, 0.52, 0.38, 0.3, wainscotMat, sbx, 1.08, sbz, ink);
  addBox(southGroup, 0.18, 0.05, 0.04, coralMat, sbx, 1.12, sbz - 0.16, null);
  addBox(southGroup, 0.05, 0.18, 0.04, coralMat, sbx, 1.12, sbz - 0.16, null);
  for (const cx of [-0.82, 0, 0.82]) {
    addBox(southGroup, 0.56, 0.54, 0.34, cx < 0 ? curtainMat : cx === 0 ? aquaMat : coralMat, sbx + cx, 0.37, sbz, ink);
  }
  // Top of reception cabinet: Pastel Monitor, Paw Mug & Potted Clinic Plant!
  addBox(southGroup, 0.58, 0.42, 0.07, skyBlueMat, sbx - 0.58, 1.96, sbz, ink);
  addBox(southGroup, 0.12, 0.16, 0.12, cabinetMat, sbx - 0.58, 1.74, sbz, ink);
  addCyl(southGroup, 0.15, 0.11, 0.24, 12, coralMat, sbx + 0.85, 1.8, sbz, ink);
  addSphere(southGroup, 0.18, wallMintMat, sbx + 0.85, 2.04, sbz, ink);
  // Framed Heart-Paw Welcome Sign above reception + West-wall Paw Poster for Balik POV!
  addBox(southGroup, 1.32, 1.02, 0.07, woodMat, sbx, 2.75, halfD - 0.08, ink);
  const southArt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.14, 0.86)), heartArtMat);
  southArt.position.set(sbx, 2.75, halfD - 0.122);
  southArt.rotation.y = Math.PI;
  southGroup.add(southArt);
  addBox(southGroup, 0.07, 1.06, 1.06, woodMat, -halfW + 0.06, 2.48, 1.45, ink);
  const westArt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.9, 0.9)), pawArtMat);
  westArt.position.set(-halfW + 0.1, 2.48, 1.45);
  westArt.rotation.y = Math.PI / 2;
  southGroup.add(westArt);

  // Cozy Donut Pet Bed, Potted Clinic Plant & Pastel Toy Basket flanking South Reception!
  addSoftShadowDisc(southGroup, -2.55, halfD - 0.95, 0.6, 0.6);
  addTorus(southGroup, 0.44, 0.15, 10, 22, curtainMat, -2.55, 0.16, halfD - 0.95, ink).rotation.x = Math.PI / 2;
  addCyl(southGroup, 0.42, 0.42, 0.09, 18, wainscotMat, -2.55, 0.07, halfD - 0.95, null);
  addSphere(southGroup, 0.14, coralMat, -2.42, 0.24, halfD - 0.95, ink); // rubber ball in bed
  addCyl(southGroup, 0.26, 0.2, 0.44, 14, coralMat, -4.35, 0.22, halfD - 0.85, ink);
  addSphere(southGroup, 0.34, aquaMat, -4.35, 0.66, halfD - 0.85, ink, [1.15, 0.9, 1.15]);
  addSoftShadowDisc(southGroup, 2.45, halfD - 0.95, 0.56, 0.56);
  addCyl(southGroup, 0.36, 0.28, 0.36, 14, trimPeachMat, 2.45, 0.19, halfD - 0.95, ink);
  addSphere(southGroup, 0.14, aquaMat, 2.35, 0.42, halfD - 0.92, ink);
  addSphere(southGroup, 0.13, lilacMat, 2.56, 0.44, halfD - 0.98, ink);

  return ctx.createHandle(bounds);
}
