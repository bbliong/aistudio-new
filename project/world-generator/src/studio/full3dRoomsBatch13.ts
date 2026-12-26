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

/* ============================================================================
 * 1. AMUSEMENT PARK (Carnival Cobblestone Plaza, Ferris Wheel, Carousel & Tent)
 * ========================================================================== */

export const FULL3D_AMUSEMENT_PARK_25D_PALETTE = {
  cobbleLight: 0xf6dfbf,
  cobbleMid: 0xe8c79d,
  grassMeadow: 0xbce68c,
  tentCoral: 0xf48a78,
  tentCream: 0xfff5de,
  ferrisMint: 0x8cdbc4,
  ferrisPeach: 0xfac194,
  carouselPink: 0xf9b2c2,
  carouselGold: 0xfad774,
  woodWarm: 0xdca062,
  inkSepia: 0x8a5838,
} as const;

export function computeFull3DAmusementParkBounds(floorY: number): Full3DRoomBounds {
  const width = 16.0;
  const depth = 15.0;
  const height = 7.4;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 5.4,
    minDistance: 2.0,
    maxDistance: 6.8,
    targetY: floorY + 1.4,
    cameraY: floorY + 1.95,
  };
}

export function getFull3DAmusementParkFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'ticket_booth_west', minX: -6.4, maxX: -3.2, minZ: -3.8, maxZ: 1.6},
    {id: 'ferris_wheel_north', minX: -3.4, maxX: 3.4, minZ: -6.8, maxZ: -3.6},
    {id: 'carousel_east', minX: 3.2, maxX: 6.6, minZ: -3.6, maxZ: 1.8},
    {id: 'south_balloon_cart', minX: -4.2, maxX: -1.8, minZ: 3.8, maxZ: 5.6},
    {id: 'south_carnival_bench', minX: 1.8, maxX: 4.4, minZ: 3.8, maxZ: 5.4},
  ];
}

function createCobblePlazaTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e7c9a0';
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(1301);
    const tones = ['#f7e3c6', '#f2d4b0', '#fae9cf', '#e8c499', '#f5d9b8'];
    const rows = 12;
    const cols = 10;
    const rh = S / rows;
    const cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset + 3;
        const y = r * rh + 3;
        ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
        ctx.beginPath();
        ctx.roundRect(x, y, cw - 6, rh - 6, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 102, 62, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 5, repeatY: 5, anisotropy});
}

function createCarnivalMedallionTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(0, 0, S, S);
    const cx = S / 2;
    const cy = S / 2;
    const colors = ['#f9b2c2', '#9ee0ca', '#fce18d', '#fac194'];
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2;
      const a1 = ((i + 1) / 16) * Math.PI * 2;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, S * 0.45, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#fff5de';
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98856';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.24, 0, Math.PI * 2);
    ctx.stroke();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createStripeCanopyTexture(
  anisotropy: number,
  colA: string,
  colB: string,
  stripes = 12,
): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const sw = W / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colA : colB;
      ctx.fillRect(i * sw, 0, sw + 1, H);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, 0, W, H * 0.18);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createCarnivalSignTexture(anisotropy: number, label: string, bg: string): THREE.CanvasTexture {
  const W = 512;
  const H = 192;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#8a5838';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.fillStyle = '#fad774';
    for (let x = 28; x <= W - 28; x += 38) {
      ctx.beginPath();
      ctx.arc(x, 24, 5, 0, Math.PI * 2);
      ctx.arc(x, H - 24, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#754128';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W / 2, H / 2 + 4);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DAmusementPark(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DAmusementParkBounds(floorY);
  const ctx = createFull3DRoomContext('amusement_park_3d', floorY, [-4.5, 4.5, -4.5, 4.5], [0, 5.2, 0]);
  const P = FULL3D_AMUSEMENT_PARK_25D_PALETTE;
  const ink = P.inkSepia;

  ctx.buildSkyAndBackyard({
    seed: 1310,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -10.5, z: -8.5, scale: 1.45},
      {x: -11.2, z: 0.2, scale: 1.35},
      {x: -9.8, z: 8.8, scale: 1.3},
      {x: 10.6, z: -8.2, scale: 1.45},
      {x: 11.4, z: 1.0, scale: 1.35},
      {x: 9.6, z: 9.0, scale: 1.25},
      {x: 0.0, z: 11.5, scale: 1.35},
      {x: -4.8, z: -11.4, scale: 1.4},
      {x: 5.2, z: -11.2, scale: 1.4},
    ],
  });

  const cobbleTex = ctx.trackTex(createCobblePlazaTexture(maxAnisotropy));
  const medallionTex = ctx.trackTex(createCarnivalMedallionTexture(maxAnisotropy));
  const tentStripeTex = ctx.trackTex(createStripeCanopyTexture(maxAnisotropy, '#f48a78', '#fff5de', 12));
  const carouselStripeTex = ctx.trackTex(createStripeCanopyTexture(maxAnisotropy, '#8cdbc4', '#f9b2c2', 16));
  const ticketSignTex = ctx.trackTex(createCarnivalSignTexture(maxAnisotropy, 'TICKETS', '#fff4d4'));

  const cobbleMat = ctx.createCelMat({colorHex: 0xffffff, map: cobbleTex, flatness: 0.86, isOutdoor: true});
  const medallionMat = ctx.createCelMat({colorHex: 0xffffff, map: medallionTex, flatness: 0.88, isOutdoor: true});
  const tentStripeMat = ctx.createCelMat({colorHex: 0xffffff, map: tentStripeTex, flatness: 0.82, isOutdoor: true});
  const carouselStripeMat = ctx.createCelMat({colorHex: 0xffffff, map: carouselStripeTex, flatness: 0.82, isOutdoor: true});
  const ticketSignMat = ctx.createCelMat({colorHex: 0xffffff, map: ticketSignTex, flatness: 0.86, isOutdoor: true});

  const hillLightMat = ctx.createCelMat({colorHex: 0xc2eb92, shadowTintHex: 0x9ed472, flatness: 0.86, isOutdoor: true});
  const hillMidMat = ctx.createCelMat({colorHex: 0xa4dc7e, shadowTintHex: 0x84c262, flatness: 0.86, isOutdoor: true});
  const coralMat = ctx.createCelMat({colorHex: P.tentCoral, shadowTintHex: 0xd96e5c, flatness: 0.8, isOutdoor: true});
  const creamMat = ctx.createCelMat({colorHex: P.tentCream, shadowTintHex: 0xe6d4b2, flatness: 0.84, isOutdoor: true});
  const mintMat = ctx.createCelMat({colorHex: P.ferrisMint, shadowTintHex: 0x6ec0a8, flatness: 0.8, isOutdoor: true});
  const peachMat = ctx.createCelMat({colorHex: P.ferrisPeach, shadowTintHex: 0xe49f70, flatness: 0.8, isOutdoor: true});
  const pinkMat = ctx.createCelMat({colorHex: P.carouselPink, shadowTintHex: 0xdf92a6, flatness: 0.8, isOutdoor: true});
  const goldMat = ctx.createCelMat({colorHex: P.carouselGold, shadowTintHex: 0xe0b650, flatness: 0.78, isOutdoor: true});
  const skyMat = ctx.createCelMat({colorHex: 0x9cd8f4, shadowTintHex: 0x7cb8d8, flatness: 0.8, isOutdoor: true});
  const woodMat = ctx.createCelMat({colorHex: P.woodWarm, shadowTintHex: 0xb97c42, flatness: 0.8, isOutdoor: true});
  const lampGlowMat = ctx.createCelMat({colorHex: 0xfff2ba, flatness: 0.9, emissiveBoost: 0.45, isOutdoor: true});
  ctx.registerEmissiveLampMat(lampGlowMat, 0.35, 1.0);

  // 1. Landscape & Cobblestone Plaza
  const landscape = new THREE.Group();
  landscape.name = 'amusement_park_landscape';
  ctx.root.add(landscape);

  const plaza = new THREE.Mesh(ctx.trackGeo(new THREE.CircleGeometry(10.5, 40)), cobbleMat);
  plaza.name = 'amusement_cobble_plaza';
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.0, 0);
  landscape.add(plaza);

  // Decorative stone curb ring
  const curb = ctx.addTorus(landscape, 10.5, 0.16, 10, 44, creamMat, 0, 0.08, 0, null);
  curb.rotation.x = Math.PI / 2;

  // Center starburst medallion (rug)
  const medallion = new THREE.Mesh(ctx.trackGeo(new THREE.CircleGeometry(2.35, 36)), medallionMat);
  medallion.name = 'amusement_park_center_medallion';
  medallion.rotation.x = -Math.PI / 2;
  medallion.position.set(0, 0.026, 0.1);
  landscape.add(medallion);

  // Rolling pastel hills around 360° perimeter
  const hills: Array<[number, number, number, number, number]> = [
    [-12, -16, 8.5, 3.8, 6.2],
    [0, -18, 10.2, 4.4, 7.0],
    [13, -15, 8.8, 3.6, 6.5],
    [-16, -2, 7.5, 3.0, 7.5],
    [16, 0, 7.8, 3.2, 7.2],
    [-11, 15, 8.2, 3.1, 6.4],
    [2, 17, 9.5, 3.4, 6.6],
    [12, 15, 8.4, 3.0, 6.4],
  ];
  hills.forEach(([hx, hz, sx, sy, sz], i) => {
    ctx.addSphere(landscape, 1.0, i % 2 === 0 ? hillLightMat : hillMidMat, hx, -0.35, hz, null, [sx, sy, sz]);
  });

  // 2. West Coral-and-Cream Striped Ticket Booth Tent with Curved Golden Arch
  const ticketBooth = new THREE.Group();
  ticketBooth.name = 'amusement_ticket_booth_west';
  ticketBooth.position.set(-4.8, 0, -1.0);
  ticketBooth.rotation.y = Math.PI * 0.18;
  ctx.root.add(ticketBooth);
  ctx.addSoftShadowDisc(ticketBooth, 0, 0, 1.85, 1.6);

  ctx.addRoundedBox(ticketBooth, 2.72, 1.18, 2.12, 0.08, coralMat, 0, 0.59, 0, ink);
  ctx.addRoundedBox(ticketBooth, 2.9, 0.15, 2.3, 0.05, creamMat, 0, 1.22, 0, ink);
  // Front arched ticket window casing + side corner posts
  ctx.addArchFrame(ticketBooth, 1.88, 0.42, 0.18, 0.22, goldMat, 0, 1.26, 0.92, ink);
  for (const px of [-1.2, 1.2]) {
    ctx.addCyl(ticketBooth, 0.08, 0.09, 1.35, 10, creamMat, px, 1.9, -0.9, ink);
    ctx.addCyl(ticketBooth, 0.075, 0.085, 1.35, 10, creamMat, px, 1.9, 0.9, ink);
  }
  ctx.addRoundedBox(ticketBooth, 2.45, 1.35, 0.12, 0.04, creamMat, 0, 1.9, -0.92, ink);
  // Flared scalloped circus roof + finial + flag
  ctx.addLathe(
    ticketBooth,
    [
      [2.24, 0.0],
      [1.72, 0.44],
      [0.98, 1.02],
      [0.32, 1.48],
      [0.0, 1.72],
    ],
    18,
    tentStripeMat,
    0,
    2.54,
    0,
    ink,
  );
  for (let s = 0; s < 16; s++) {
    const a = (s / 16) * Math.PI * 2;
    ctx.addSphere(ticketBooth, 0.22, s % 2 === 0 ? coralMat : creamMat, Math.cos(a) * 2.08, 2.52, Math.sin(a) * 2.08, ink, [1.0, 0.8, 0.55]);
  }
  ctx.addCyl(ticketBooth, 0.04, 0.04, 0.72, 8, goldMat, 0, 4.42, 0, ink);
  ctx.addRoundedBox(ticketBooth, 0.56, 0.28, 0.05, 0.05, goldMat, 0.28, 4.62, 0, ink);
  ctx.addRoundedBox(ticketBooth, 1.82, 0.52, 0.12, 0.07, ticketSignMat, 0, 2.86, 1.18, ink);
  for (let gx = -0.8; gx <= 0.81; gx += 0.4) {
    ctx.addSphere(ticketBooth, 0.085, lampGlowMat, gx, 2.58, 1.16, null);
  }

  // 3. North Pastel Mint & Peach Ferris Wheel + Flanking Snack Stalls
  const ferrisGroup = new THREE.Group();
  ferrisGroup.name = 'amusement_ferris_wheel_north';
  ferrisGroup.position.set(0, 0, -5.4);
  ctx.root.add(ferrisGroup);
  ctx.addSoftShadowDisc(ferrisGroup, 0, 0, 3.4, 1.3);

  ctx.addRoundedBox(ferrisGroup, 5.45, 0.24, 1.94, 0.06, creamMat, 0, 0.12, 0, ink);
  for (const lz of [-0.52, 0.52]) {
    const legL = ctx.addCyl(ferrisGroup, 0.09, 0.12, 3.55, 10, mintMat, -0.92, 1.82, lz, ink);
    legL.rotation.z = -0.26;
    const legR = ctx.addCyl(ferrisGroup, 0.09, 0.12, 3.55, 10, mintMat, 0.92, 1.82, lz, ink);
    legR.rotation.z = 0.26;
  }
  const hub = ctx.addCyl(ferrisGroup, 0.36, 0.36, 1.34, 16, goldMat, 0, 3.45, 0, ink);
  hub.rotation.x = Math.PI / 2;

  const wheelR = 2.42;
  for (const rz of [-0.36, 0.36]) {
    ctx.addTorus(ferrisGroup, wheelR, 0.085, 8, 32, peachMat, 0, 3.45, rz, null);
    ctx.addTorus(ferrisGroup, wheelR * 0.56, 0.055, 8, 24, mintMat, 0, 3.45, rz, null);
  }
  const gondolaMats = [coralMat, mintMat, goldMat, pinkMat, skyMat, peachMat];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const gx = Math.cos(angle) * wheelR;
    const gy = 3.45 + Math.sin(angle) * wheelR;
    for (const rz of [-0.36, 0.36]) {
      const spoke = ctx.addBox(ferrisGroup, wheelR, 0.055, 0.055, creamMat, gx * 0.5, 3.45 + Math.sin(angle) * wheelR * 0.5, rz, null);
      spoke.rotation.z = angle;
    }
    const gMat = gondolaMats[i % gondolaMats.length];
    ctx.addCyl(ferrisGroup, 0.03, 0.03, 0.68, 8, woodMat, gx, gy, 0, null).rotation.x = Math.PI / 2;
    ctx.addRoundedBox(ferrisGroup, 0.58, 0.44, 0.5, 0.11, gMat, gx, gy - 0.34, 0, ink);
    ctx.addRoundedBox(ferrisGroup, 0.64, 0.12, 0.56, 0.05, creamMat, gx, gy - 0.06, 0, ink);
    ctx.addSphere(ferrisGroup, 0.075, lampGlowMat, gx, gy, 0.42, null);
  }

  // Two cute pastel snack booths with rounded counters & cotton candy puffs
  for (const [sx, sMat] of [
    [-3.85, pinkMat],
    [3.85, skyMat],
  ] as const) {
    const booth = new THREE.Group();
    booth.position.set(sx, 0, -0.1);
    ferrisGroup.add(booth);
    ctx.addRoundedBox(booth, 1.56, 0.96, 1.16, 0.07, sMat, 0, 0.48, 0, ink);
    ctx.addRoundedBox(booth, 1.68, 0.11, 1.28, 0.04, creamMat, 0, 0.98, 0, ink);
    ctx.addCyl(booth, 0.05, 0.055, 0.96, 8, woodMat, -0.7, 1.46, 0.45, ink);
    ctx.addCyl(booth, 0.05, 0.055, 0.96, 8, woodMat, 0.7, 1.46, 0.45, ink);
    ctx.addLathe(
      booth,
      [
        [1.18, 0],
        [0.82, 0.24],
        [0.36, 0.54],
        [0, 0.76],
      ],
      4,
      tentStripeMat,
      0,
      1.92,
      0,
      ink,
    ).rotation.y = Math.PI / 4;
    // Lathe candy jar & fluffy cotton candy on counter
    ctx.addLathe(
      booth,
      [
        [0, 0],
        [0.12, 0],
        [0.15, 0.14],
        [0.1, 0.28],
        [0.12, 0.32],
      ],
      12,
      goldMat,
      -0.36,
      1.03,
      0.1,
      ink,
    );
    ctx.addSphere(booth, 0.16, pinkMat, 0.32, 1.24, 0.12, ink, [1.0, 1.2, 1.0]);
    ctx.addCyl(booth, 0.018, 0.018, 0.22, 6, creamMat, 0.32, 1.08, 0.12, null);
  }

  // 4. East Pastel Striped Carousel with Sculpted Storybook Ponies
  const carousel = new THREE.Group();
  carousel.name = 'amusement_carousel_east';
  carousel.position.set(4.9, 0, -0.9);
  ctx.root.add(carousel);
  ctx.addSoftShadowDisc(carousel, 0, 0, 2.05, 2.05);

  ctx.addCyl(carousel, 1.88, 1.98, 0.28, 24, creamMat, 0, 0.14, 0, ink);
  ctx.addCyl(carousel, 1.76, 1.82, 0.1, 24, goldMat, 0, 0.32, 0, ink);
  ctx.addCyl(carousel, 0.36, 0.44, 2.35, 16, pinkMat, 0, 1.5, 0, ink);
  ctx.addLathe(
    carousel,
    [
      [2.16, 0.0],
      [1.68, 0.34],
      [0.98, 0.84],
      [0.34, 1.24],
      [0.0, 1.44],
    ],
    20,
    carouselStripeMat,
    0,
    2.78,
    0,
    ink,
  );
  ctx.addCyl(carousel, 1.96, 2.02, 0.24, 20, goldMat, 0, 2.74, 0, ink);
  ctx.addSphere(carousel, 0.19, goldMat, 0, 4.28, 0, ink);

  // 6 carousel brass poles + sculpted prancing storybook carousel ponies
  const horseMats = [creamMat, peachMat, skyMat, pinkMat, mintMat, goldMat];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const hx = Math.cos(a) * 1.25;
    const hz = Math.sin(a) * 1.25;
    ctx.addCyl(carousel, 0.036, 0.036, 2.35, 8, goldMat, hx, 1.52, hz, null);
    const hg = new THREE.Group();
    hg.position.set(hx, 1.18 + (i % 2) * 0.22, hz);
    hg.rotation.y = -a + Math.PI / 2;
    carousel.add(hg);
    const hm = horseMats[i % horseMats.length];
    // Plump rounded pony torso + arched curved neck + sculpted head & ears
    ctx.addSphere(hg, 0.21, hm, 0, 0, 0, ink, [1.48, 0.82, 0.72]);
    ctx.addTubeCurve(
      hg,
      [
        [0.16, 0.06, 0],
        [0.28, 0.2, 0],
        [0.34, 0.34, 0],
      ],
      0.078,
      hm,
      10,
      8,
      ink,
    );
    ctx.addSphere(hg, 0.11, hm, 0.37, 0.36, 0, ink, [1.25, 0.92, 0.82]);
    ctx.addSphere(hg, 0.072, hm, 0.48, 0.32, 0, ink, [1.2, 0.82, 0.72]);
    ctx.addCone(hg, 0.03, 0.09, 6, hm, 0.34, 0.46, -0.045, ink);
    ctx.addCone(hg, 0.03, 0.09, 6, hm, 0.34, 0.46, 0.045, ink);
    // Flowing golden mane & curved sweeping tail
    ctx.addTubeCurve(
      hg,
      [
        [0.3, 0.42, 0],
        [0.22, 0.28, 0],
        [0.14, 0.16, 0],
      ],
      0.042,
      goldMat,
      8,
      6,
      null,
    );
    ctx.addTubeCurve(
      hg,
      [
        [-0.28, 0.04, 0],
        [-0.4, -0.02, 0],
        [-0.46, -0.18, 0],
      ],
      0.042,
      goldMat,
      10,
      6,
      ink,
    );
    // 4 prancing legs
    const fl = ctx.addCyl(hg, 0.034, 0.028, 0.3, 8, hm, 0.22, -0.18, 0.08, ink);
    fl.rotation.z = 0.42;
    const fr = ctx.addCyl(hg, 0.034, 0.028, 0.3, 8, hm, 0.18, -0.2, -0.08, ink);
    fr.rotation.z = 0.22;
    const hl = ctx.addCyl(hg, 0.036, 0.028, 0.32, 8, hm, -0.2, -0.2, 0.08, ink);
    hl.rotation.z = -0.34;
    const hr = ctx.addCyl(hg, 0.036, 0.028, 0.32, 8, hm, -0.18, -0.22, -0.08, ink);
    hr.rotation.z = -0.18;
    // Scalloped coral saddle
    ctx.addRoundedBox(hg, 0.26, 0.08, 0.28, 0.035, coralMat, 0, 0.14, 0, ink);
    ctx.addSphere(carousel, 0.085, lampGlowMat, Math.cos(a) * 1.98, 2.75, Math.sin(a) * 1.98, null);
  }

  // 5. Overhead Bunting Garlands with Smooth Catenary Cords & Timber Light Poles
  const bunting = new THREE.Group();
  bunting.name = 'amusement_bunting_garlands';
  ctx.root.add(bunting);

  const poles: Array<[number, number]> = [
    [-5.8, 3.2],
    [5.8, 3.2],
    [-6.2, -4.4],
    [6.2, -4.4],
  ];
  for (const [px, pz] of poles) {
    ctx.addCyl(bunting, 0.08, 0.11, 4.2, 10, woodMat, px, 2.1, pz, ink);
    ctx.addSphere(bunting, 0.19, lampGlowMat, px, 4.28, pz, ink);
  }
  const flagMats = [coralMat, mintMat, goldMat, pinkMat, skyMat];
  const spans: Array<[[number, number, number], [number, number, number]]> = [
    [[-5.8, 3.9, 3.2], [5.8, 3.9, 3.2]],
    [[-6.2, 4.0, -4.4], [6.2, 4.0, -4.4]],
    [[-5.8, 3.9, 3.2], [-6.2, 4.0, -4.4]],
    [[5.8, 3.9, 3.2], [6.2, 4.0, -4.4]],
  ];
  spans.forEach(([a, b], sIdx) => {
    const count = 11;
    const cordPts: Array<[number, number, number]> = [a];
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const sag = Math.sin(t * Math.PI) * 0.65;
      const fx = a[0] + (b[0] - a[0]) * t;
      const fy = a[1] + (b[1] - a[1]) * t - sag;
      const fz = a[2] + (b[2] - a[2]) * t;
      cordPts.push([fx, fy + 0.16, fz]);
      const flag = ctx.addCone(bunting, 0.18, 0.34, 3, flagMats[(i + sIdx) % flagMats.length], fx, fy, fz, ink);
      flag.rotation.z = Math.PI;
    }
    cordPts.push(b);
    ctx.addTubeCurve(bunting, cordPts, 0.022, creamMat, 28, 6, null);
  });

  // 6. South Promenade (Sculpted Balloon Cart, Festive Planters & Rounded Park Bench)
  const southZone = new THREE.Group();
  southZone.name = 'amusement_south_promenade';
  ctx.root.add(southZone);

  const cart = new THREE.Group();
  cart.position.set(-3.0, 0, 4.65);
  cart.rotation.y = 0.25;
  southZone.add(cart);
  ctx.addSoftShadowDisc(cart, 0, 0, 1.0, 0.75);
  ctx.addRoundedBox(cart, 1.48, 0.72, 0.88, 0.08, pinkMat, 0, 0.66, 0, ink);
  ctx.addRoundedBox(cart, 1.58, 0.11, 0.98, 0.04, creamMat, 0, 1.04, 0, ink);
  ctx.addTubeCurve(
    cart,
    [
      [-0.72, 0.98, -0.32],
      [-0.98, 1.08, -0.32],
      [-0.98, 1.08, 0.32],
      [-0.72, 0.98, 0.32],
    ],
    0.032,
    woodMat,
    14,
    6,
    ink,
  );
  for (const wx of [-0.52, 0.52]) {
    ctx.addTorus(cart, 0.28, 0.045, 8, 18, woodMat, wx, 0.3, 0.45, ink);
    ctx.addCyl(cart, 0.06, 0.06, 0.1, 10, goldMat, wx, 0.3, 0.45, ink).rotation.x = Math.PI / 2;
  }
  const bPositions: Array<[number, number, number, THREE.ShaderMaterial]> = [
    [-0.25, 2.25, 0.0, coralMat],
    [0.18, 2.42, 0.1, skyMat],
    [0.0, 2.55, -0.14, goldMat],
    [0.32, 2.15, -0.1, mintMat],
    [-0.18, 2.02, 0.18, pinkMat],
  ];
  for (const [bx, by, bz, bMat] of bPositions) {
    ctx.addSphere(cart, 0.24, bMat, bx, by, bz, ink, [0.92, 1.12, 0.92]);
    ctx.addCyl(cart, 0.012, 0.012, by - 1.05, 4, creamMat, bx * 0.5, 1.05 + (by - 1.05) * 0.5, bz * 0.5, null);
  }

  const bench = new THREE.Group();
  bench.position.set(3.1, 0, 4.6);
  bench.rotation.y = -0.2;
  southZone.add(bench);
  ctx.addSoftShadowDisc(bench, 0, 0, 1.15, 0.55);
  ctx.addRoundedBox(bench, 1.98, 0.12, 0.58, 0.04, woodMat, 0, 0.48, 0, ink);
  ctx.addRoundedBox(bench, 1.98, 0.22, 0.09, 0.035, mintMat, 0, 0.72, 0.24, ink);
  ctx.addRoundedBox(bench, 1.98, 0.22, 0.09, 0.035, mintMat, 0, 0.98, 0.26, ink);
  for (const lx of [-0.84, 0.84]) {
    ctx.addTubeCurve(
      bench,
      [
        [lx, 0.04, -0.24],
        [lx, 0.58, -0.24],
        [lx, 0.64, 0.02],
        [lx, 0.54, 0.24],
        [lx, 0.04, 0.24],
      ],
      0.045,
      woodMat,
      14,
      8,
      ink,
    );
  }
  ctx.addPottedFoliage(southZone, -5.2, 0, 4.2, 0.95, coralMat, hillMidMat, goldMat, ink);
  ctx.addPottedFoliage(southZone, 5.2, 0, 4.2, 0.95, skyMat, hillMidMat, pinkMat, ink);

  return ctx.createHandle(bounds);
}

/* ============================================================================
 * 2. SPACE PLANETARIUM (Timber-Ribbed Star Dome, Hanging Planets & Moon Globe)
 * ========================================================================== */

export const FULL3D_SPACE_PLANETARIUM_25D_PALETTE = {
  domePeriwinkle: 0x4b639a,
  domeDeepBlue: 0x2f4374,
  wallCream: 0xf7ecd2,
  timberOak: 0xdca064,
  floorOak: 0xe6b274,
  moonGlow: 0xfff0b2,
  stoolBlue: 0x7cb6e4,
  stoolYellow: 0xfad76e,
  saturnPeach: 0xf5b182,
  inkSepia: 0x6f4a32,
} as const;

export function computeFull3DSpacePlanetariumBounds(floorY: number): Full3DRoomBounds {
  const width = 12.0;
  const depth = 11.2;
  const height = 5.8;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 4.6,
    minDistance: 1.9,
    maxDistance: 4.9,
    targetY: floorY + 1.35,
    cameraY: floorY + 1.85,
  };
}

export function getFull3DSpacePlanetariumFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'star_map_bench_west', minX: -5.4, maxX: -3.2, minZ: -3.0, maxZ: 1.4},
    {id: 'moon_vitrine_east', minX: 2.5, maxX: 4.6, minZ: -3.6, maxZ: -1.6},
    {id: 'bookcase_east', minX: 4.5, maxX: 5.7, minZ: -1.4, maxZ: 2.0},
    {id: 'south_telescope_nook', minX: -4.2, maxX: 4.2, minZ: 3.6, maxZ: 5.2},
  ];
}

function createOakPlankFloorTexture(anisotropy: number, baseHex: string, lineHex: string): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(1321);
    const planks = 10;
    const ph = S / planks;
    for (let i = 0; i < planks; i++) {
      const shade = (rand() - 0.5) * 14;
      ctx.fillStyle = shade > 0 ? 'rgba(255,244,218,0.16)' : 'rgba(156,102,52,0.10)';
      ctx.fillRect(0, i * ph, S, ph);
      ctx.strokeStyle = lineHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, i * ph);
      ctx.lineTo(S, i * ph);
      ctx.stroke();
      const joint = (i * 157 + 80) % S;
      ctx.beginPath();
      ctx.moveTo(joint, i * ph);
      ctx.lineTo(joint, (i + 1) * ph);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3, repeatY: 3, anisotropy});
}

function createStarryDomeTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#2a3d6e');
    grad.addColorStop(0.55, '#4b639a');
    grad.addColorStop(1, '#6c82b8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(1322);
    // Soft constellation lines
    ctx.strokeStyle = 'rgba(255, 240, 185, 0.42)';
    ctx.lineWidth = 1.6;
    for (let c = 0; c < 6; c++) {
      let px = 40 + c * 80;
      let py = 45 + (c % 2) * 55;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let s = 0; s < 4; s++) {
        px += (rand() - 0.35) * 48;
        py += (rand() - 0.45) * 38;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Twinkling stars
    for (let i = 0; i < 160; i++) {
      const sx = rand() * W;
      const sy = rand() * H;
      const sr = 1 + rand() * 2.4;
      ctx.fillStyle = i % 4 === 0 ? '#ffe89c' : '#fff8e2';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createPlanetariumRugTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 320;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const stripes = ['#7db4e0', '#fce294', '#f3a18d', '#98d6be', '#b8a6dc', '#fce294'];
    const sh = H / stripes.length;
    stripes.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * sh, W, sh + 1);
    });
    ctx.strokeStyle = '#754e32';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, W - 12, H - 12);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createStarMapPosterTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#33487a';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#f8df96';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    const rand = mulberry32(1323);
    ctx.fillStyle = '#fff2be';
    for (let i = 0; i < 45; i++) {
      ctx.beginPath();
      ctx.arc(32 + rand() * 192, 32 + rand() * 192, 1.5 + rand() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createMoonSurfaceTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff1be';
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(1324);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = 'rgba(210, 178, 120, 0.42)';
      ctx.beginPath();
      ctx.arc(rand() * S, rand() * S, 6 + rand() * 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DSpacePlanetarium(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DSpacePlanetariumBounds(floorY);
  const ctx = createFull3DRoomContext('space_planetarium_3d', floorY, [-2.2, 2.2, -3.0, 2.2], [0, 3.6, 0]);
  const P = FULL3D_SPACE_PLANETARIUM_25D_PALETTE;
  const ink = P.inkSepia;

  ctx.buildSkyAndBackyard({seed: 1320, hideFenceAndBushes: true});

  const floorTex = ctx.trackTex(createOakPlankFloorTexture(maxAnisotropy, '#e8b67a', 'rgba(136, 86, 46, 0.35)'));
  const domeTex = ctx.trackTex(createStarryDomeTexture(maxAnisotropy));
  const rugTex = ctx.trackTex(createPlanetariumRugTexture(maxAnisotropy));
  const starMapTex = ctx.trackTex(createStarMapPosterTexture(maxAnisotropy));
  const moonTex = ctx.trackTex(createMoonSurfaceTexture(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(204, 232, 255, 0.22)'));

  const floorMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTex, flatness: 0.84, sunPool: true});
  const domeMat = ctx.createCelMat({colorHex: 0xffffff, map: domeTex, flatness: 0.9, side: THREE.BackSide, emissiveBoost: 0.25});
  const rugMat = ctx.createCelMat({colorHex: 0xffffff, map: rugTex, flatness: 0.86});
  const starMapMat = ctx.createCelMat({colorHex: 0xffffff, map: starMapTex, flatness: 0.86});
  const moonGlowMat = ctx.createCelMat({colorHex: 0xffffff, map: moonTex, flatness: 0.9, emissiveBoost: 0.55});
  ctx.registerEmissiveLampMat(moonGlowMat, 0.45, 1.0);

  const wallMat = ctx.createCelMat({colorHex: P.wallCream, shadowTintHex: 0xe2d0b0, flatness: 0.84});
  const timberMat = ctx.createCelMat({colorHex: P.timberOak, shadowTintHex: 0xb87c44, flatness: 0.78});
  const stoolBlueMat = ctx.createCelMat({colorHex: P.stoolBlue, shadowTintHex: 0x5c96c6, flatness: 0.8});
  const stoolYellowMat = ctx.createCelMat({colorHex: P.stoolYellow, shadowTintHex: 0xdfb84e, flatness: 0.8});
  const saturnMat = ctx.createCelMat({colorHex: P.saturnPeach, shadowTintHex: 0xd48e5e, flatness: 0.8});
  const coralMat = ctx.createCelMat({colorHex: 0xf18a74, shadowTintHex: 0xd06a56, flatness: 0.8});
  const mintMat = ctx.createCelMat({colorHex: 0x8cd8be, shadowTintHex: 0x6cb89e, flatness: 0.8});
  const starGoldMat = ctx.createCelMat({colorHex: 0xffe484, flatness: 0.9, emissiveBoost: 0.55});
  ctx.registerEmissiveLampMat(starGoldMat, 0.4, 1.0);
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // 1. Architecture (Walls, Central Arched Doorway, Timber Ribs)
  const arch = new THREE.Group();
  arch.name = 'planetarium_hall_architecture';
  ctx.root.add(arch);

  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(bounds.width, bounds.depth)), floorMat);
  floor.name = 'planetarium_oak_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  // Colorful striped floor rug (y >= 0.025)
  const rug = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(3.8, 2.35)), rugMat);
  rug.name = 'planetarium_striped_rug';
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.026, 0.25);
  arch.add(rug);

  const wallH = 3.2;
  // North wall with central arched doorway opening
  ctx.addBox(arch, 4.7, wallH, 0.22, wallMat, -3.65, wallH / 2, -bounds.halfD, ink);
  ctx.addBox(arch, 4.7, wallH, 0.22, wallMat, 3.65, wallH / 2, -bounds.halfD, ink);
  ctx.addBox(arch, 2.6, 0.85, 0.22, wallMat, 0, wallH - 0.425, -bounds.halfD, ink);
  // Warm enclosed hallway alcove behind central arched doorway (oak floor + ceiling + back wall + poster)
  ctx.addBox(arch, 2.7, 0.08, 1.55, floorMat, 0, -0.03, -bounds.halfD - 0.72, null);
  ctx.addBox(arch, 2.7, 0.14, 1.55, timberMat, 0, 2.52, -bounds.halfD - 0.72, ink);
  ctx.addBox(arch, 2.75, 2.65, 0.16, wallMat, 0, 1.32, -bounds.halfD - 1.42, ink);
  ctx.addRoundedBox(arch, 0.96, 1.16, 0.06, 0.03, starMapMat, 0, 1.55, -bounds.halfD - 1.31, ink);
  ctx.addBox(arch, 0.14, 2.55, 1.48, timberMat, -1.28, 1.27, -bounds.halfD - 0.7, ink);
  ctx.addBox(arch, 0.14, 2.55, 1.48, timberMat, 1.28, 1.27, -bounds.halfD - 0.7, ink);
  // True semicircular arched timber doorway casing
  ctx.addArchFrame(arch, 2.4, 1.25, 0.2, 0.34, timberMat, 0, 0, -bounds.halfD + 0.06, ink);

  // West, East, South walls + baseboards
  ctx.addBox(arch, 0.22, wallH, bounds.depth, wallMat, -bounds.halfW, wallH / 2, 0, ink);
  ctx.addBox(arch, 0.22, wallH, bounds.depth, wallMat, bounds.halfW, wallH / 2, 0, ink);
  ctx.addBox(arch, bounds.width, wallH, 0.22, wallMat, 0, wallH / 2, bounds.halfD, ink);
  ctx.addBox(arch, bounds.width, 0.22, 0.26, timberMat, 0, wallH, -bounds.halfD + 0.06, ink);
  ctx.addBox(arch, bounds.width, 0.22, 0.26, timberMat, 0, wallH, bounds.halfD - 0.06, ink);
  ctx.addBox(arch, 0.26, 0.22, bounds.depth, timberMat, -bounds.halfW + 0.06, wallH, 0, ink);
  ctx.addBox(arch, 0.26, 0.22, bounds.depth, timberMat, bounds.halfW - 0.06, wallH, 0, ink);
  for (const [px, pz] of [
    [-5.85, -5.4],
    [5.85, -5.4],
    [-5.85, 0],
    [5.85, 0],
    [-5.85, 5.4],
    [5.85, 5.4],
    [-1.4, -5.45],
    [1.4, -5.45],
  ]) {
    ctx.addRoundedBox(arch, 0.24, wallH, 0.24, 0.04, timberMat, px, wallH / 2, pz, ink);
  }

  // 2. Starry Constellation Dome Ceiling + Curved Timber Ribs + Hanging Planets & 3D Crescent Moon
  const domeGroup = new THREE.Group();
  domeGroup.name = 'planetarium_star_dome_and_planets';
  ctx.root.add(domeGroup);

  const domeMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.SphereGeometry(7.9, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    domeMat,
  );
  domeMesh.scale.set(1.0, 0.42, 0.96);
  domeMesh.position.set(0, 2.75, 0);
  domeGroup.add(domeMesh);

  // Smooth curved timber dome arches hugging the starry vault up to center oculus ring
  const oculus = ctx.addTorus(domeGroup, 0.95, 0.11, 8, 24, timberMat, 0, 5.6, 0, null);
  oculus.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.addTubeCurve(
      domeGroup,
      [
        [ca * 5.7, 3.2, sa * 5.3],
        [ca * 4.2, 4.35, sa * 3.95],
        [ca * 2.45, 5.2, sa * 2.3],
        [ca * 0.95, 5.6, sa * 0.95],
      ],
      0.088,
      timberMat,
      16,
      8,
      ink,
    );
  }

  // Hanging 3D Planets & Carved Glowing 3D Crescent Moon Mobile
  const planets: Array<{x: number; y: number; z: number; r: number; mat: THREE.ShaderMaterial; ringed?: boolean}> = [
    {x: -2.05, y: 3.18, z: -2.2, r: 0.4, mat: saturnMat, ringed: true},
    {x: 1.85, y: 3.28, z: -2.3, r: 0.32, mat: stoolBlueMat},
    {x: -0.35, y: 3.45, z: -2.7, r: 0.28, mat: coralMat},
    {x: 2.35, y: 3.45, z: 0.9, r: 0.26, mat: mintMat},
    {x: -2.25, y: 3.55, z: 1.1, r: 0.24, mat: stoolYellowMat},
  ];
  for (const pl of planets) {
    ctx.addSphere(domeGroup, pl.r, pl.mat, pl.x, pl.y, pl.z, ink);
    ctx.addCyl(domeGroup, 0.015, 0.015, 5.5 - pl.y, 6, timberMat, pl.x, pl.y + (5.5 - pl.y) * 0.5, pl.z, null);
    if (pl.ringed) {
      const ring = ctx.addTorus(domeGroup, pl.r * 1.65, 0.055, 8, 24, starGoldMat, pl.x, pl.y, pl.z, null);
      ring.rotation.x = Math.PI * 0.36;
      ring.rotation.y = 0.3;
    }
  }
  // Carved 3D Crescent Moon hanging in front-center
  const moonShape = new THREE.Shape();
  moonShape.absarc(0, 0, 0.36, 0.55, Math.PI * 2 - 0.55, false);
  moonShape.absarc(0.16, 0, 0.28, -0.68, 0.68, true);
  const crescentGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(moonShape, {depth: 0.1, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2}),
  );
  crescentGeo.translate(0, 0, -0.05);
  const crescent = new THREE.Mesh(crescentGeo, starGoldMat);
  crescent.position.set(0.55, 3.18, -1.1);
  crescent.rotation.z = -0.22;
  domeGroup.add(crescent);
  ctx.addCyl(domeGroup, 0.015, 0.015, 2.25, 6, timberMat, 0.55, 4.38, -1.1, null);

  // 3. West Star-Map Wall, Fairy-Light Shelf & Pastel Stools
  const westZone = new THREE.Group();
  westZone.name = 'planetarium_west_starmap_zone';
  ctx.root.add(westZone);

  ctx.addRoundedBox(westZone, 0.12, 1.58, 1.58, 0.05, timberMat, -bounds.halfW + 0.16, 2.05, -0.8, ink);
  ctx.addBox(westZone, 0.04, 1.35, 1.35, starMapMat, -bounds.halfW + 0.22, 2.05, -0.8, null);

  ctx.addRoundedBox(westZone, 0.54, 0.1, 3.24, 0.04, timberMat, -bounds.halfW + 0.36, 1.05, -0.8, ink);
  const fairyPts: Array<[number, number, number]> = [];
  for (let lz = -2.2; lz <= 0.65; lz += 0.4) {
    const dip = Math.sin(((lz + 2.2) / 2.8) * Math.PI * 3) * 0.05;
    fairyPts.push([-bounds.halfW + 0.64, 0.96 - Math.abs(dip), lz]);
    ctx.addSphere(westZone, 0.065, starGoldMat, -bounds.halfW + 0.64, 0.94 - Math.abs(dip), lz, null);
  }
  ctx.addTubeCurve(westZone, fairyPts, 0.012, timberMat, 24, 6, null);
  ctx.addSphere(westZone, 0.16, saturnMat, -bounds.halfW + 0.38, 1.28, -1.7, ink);
  ctx.addTorus(westZone, 0.21, 0.022, 8, 20, starGoldMat, -bounds.halfW + 0.38, 1.28, -1.7, null).rotation.y = Math.PI / 2;
  ctx.addRoundedBox(westZone, 0.24, 0.32, 0.24, 0.05, stoolBlueMat, -bounds.halfW + 0.36, 1.26, 0.1, ink);

  const stoolSpecs: Array<[number, number, THREE.ShaderMaterial]> = [
    [-4.3, -2.0, stoolBlueMat],
    [-4.2, -0.6, stoolYellowMat],
    [-4.3, 0.7, stoolBlueMat],
  ];
  for (const [sx, sz, sMat] of stoolSpecs) {
    ctx.addSoftShadowDisc(westZone, sx, sz, 0.42, 0.42);
    ctx.addCyl(westZone, 0.34, 0.34, 0.12, 16, sMat, sx, 0.52, sz, ink);
    for (let l = 0; l < 3; l++) {
      const la = (l / 3) * Math.PI * 2;
      ctx.addCyl(westZone, 0.035, 0.03, 0.48, 8, timberMat, sx + Math.cos(la) * 0.2, 0.24, sz + Math.sin(la) * 0.2, ink);
    }
  }

  // 4. East Glowing Moon Globe Glass Vitrine + Astronomy Bookcase
  const eastZone = new THREE.Group();
  eastZone.name = 'planetarium_east_moon_vitrine';
  ctx.root.add(eastZone);

  const vx = 3.55;
  const vz = -2.6;
  ctx.addSoftShadowDisc(eastZone, vx, vz, 0.95, 0.95);
  ctx.addRoundedBox(eastZone, 1.34, 0.95, 1.34, 0.07, timberMat, vx, 0.475, vz, ink);
  ctx.addRoundedBox(eastZone, 1.46, 0.12, 1.46, 0.04, wallMat, vx, 0.98, vz, ink);
  ctx.addSphere(eastZone, 0.46, moonGlowMat, vx, 1.64, vz, ink);
  ctx.addLathe(
    eastZone,
    [
      [0, 0],
      [0.24, 0],
      [0.14, 0.08],
      [0.16, 0.18],
      [0.26, 0.24],
    ],
    14,
    timberMat,
    vx,
    1.04,
    vz,
    ink,
  );
  const vitrineGlass = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.18, 1.24, 1.18)), glassMat);
  vitrineGlass.position.set(vx, 1.64, vz);
  eastZone.add(vitrineGlass);
  ctx.addRoundedBox(eastZone, 1.26, 0.1, 1.26, 0.04, timberMat, vx, 2.28, vz, ink);

  const bx = 5.2;
  const bz = 0.3;
  ctx.addSoftShadowDisc(eastZone, bx - 0.15, bz, 0.65, 1.6);
  ctx.addRoundedBox(eastZone, 0.7, 2.56, 2.88, 0.06, timberMat, bx, 1.28, bz, ink);
  const bookMats = [stoolBlueMat, coralMat, stoolYellowMat, mintMat, saturnMat];
  for (let row = 0; row < 4; row++) {
    const sy = 0.48 + row * 0.56;
    ctx.addBox(eastZone, 0.62, 0.06, 2.7, wallMat, bx - 0.05, sy, bz, ink);
    for (let b = 0; b < 8; b++) {
      ctx.addRoundedBox(
        eastZone,
        0.34,
        0.34 + ((b + row) % 3) * 0.05,
        0.22,
        0.025,
        bookMats[(b + row) % bookMats.length],
        bx - 0.12,
        sy + 0.2,
        bz - 1.1 + b * 0.31,
        ink,
      );
    }
  }

  // 5. South Observatory Nook (Lathe Brass Telescope, Sculpted Finned Rocket & Rounded Bench)
  const southZone = new THREE.Group();
  southZone.name = 'planetarium_south_observatory';
  ctx.root.add(southZone);

  const tx = -2.4;
  const tz = 4.35;
  ctx.addSoftShadowDisc(southZone, tx, tz, 0.65, 0.65);
  for (let l = 0; l < 3; l++) {
    const a = (l / 3) * Math.PI * 2;
    const leg = ctx.addCyl(southZone, 0.035, 0.03, 1.22, 8, timberMat, tx + Math.cos(a) * 0.25, 0.58, tz + Math.sin(a) * 0.25, ink);
    leg.rotation.z = -Math.cos(a) * 0.22;
    leg.rotation.x = Math.sin(a) * 0.22;
  }
  const scope = ctx.addLathe(
    southZone,
    [
      [0.045, -0.58],
      [0.055, -0.44],
      [0.085, -0.42],
      [0.105, 0.18],
      [0.135, 0.22],
      [0.142, 0.58],
      [0.12, 0.58],
    ],
    14,
    stoolYellowMat,
    tx,
    1.38,
    tz,
    ink,
  );
  scope.rotation.x = Math.PI * 0.36;
  scope.rotation.z = 0.25;

  ctx.addSoftShadowDisc(southZone, 0.3, 4.55, 1.2, 0.5);
  ctx.addRoundedBox(southZone, 2.12, 0.14, 0.64, 0.04, timberMat, 0.3, 0.5, 4.55, ink);
  ctx.addRoundedBox(southZone, 2.0, 0.14, 0.56, 0.06, stoolBlueMat, 0.3, 0.63, 4.55, ink);
  ctx.addCyl(southZone, 0.06, 0.05, 0.48, 10, timberMat, -0.62, 0.24, 4.55, ink);
  ctx.addCyl(southZone, 0.06, 0.05, 0.48, 10, timberMat, 1.22, 0.24, 4.55, ink);

  // Sculpted Retro Finned Space Rocket on Rounded Plinth (South-East)
  const rx = 2.9;
  const rz = 4.35;
  ctx.addSoftShadowDisc(southZone, rx, rz, 0.58, 0.58);
  ctx.addRoundedBox(southZone, 0.84, 0.56, 0.84, 0.07, timberMat, rx, 0.28, rz, ink);
  ctx.addLathe(
    southZone,
    [
      [0.14, 0.0],
      [0.24, 0.12],
      [0.3, 0.55],
      [0.27, 0.95],
      [0.16, 1.26],
      [0.0, 1.48],
    ],
    16,
    wallMat,
    rx,
    0.58,
    rz,
    ink,
  );
  ctx.addCone(southZone, 0.18, 0.36, 14, coralMat, rx, 1.9, rz, ink);
  ctx.addTorus(southZone, 0.11, 0.028, 8, 16, starGoldMat, rx, 1.28, rz - 0.26, ink);
  ctx.addSphere(southZone, 0.095, stoolBlueMat, rx, 1.28, rz - 0.25, ink);
  for (let f = 0; f < 3; f++) {
    const fa = (f / 3) * Math.PI * 2 + 0.4;
    const fin = ctx.addRoundedBox(southZone, 0.28, 0.38, 0.06, 0.02, coralMat, rx + Math.cos(fa) * 0.28, 0.78, rz + Math.sin(fa) * 0.28, ink);
    fin.rotation.y = -fa;
    fin.rotation.z = -0.22;
  }

  return ctx.createHandle(bounds);
}

/* ============================================================================
 * 3. ART ATELIER (Sunlit Honey-Wood Studio, Easel, Rainbow Paint Jars & Corkboard)
 * ========================================================================== */

export const FULL3D_ART_ATELIER_25D_PALETTE = {
  wallCream: 0xfef4dc,
  woodHoney: 0xe6ad6c,
  rafterOak: 0xd49656,
  corkWarm: 0xdca876,
  canvasWhite: 0xfffbf0,
  paintCoral: 0xf48476,
  paintYellow: 0xfce072,
  paintMint: 0x8cdab8,
  paintSky: 0x8ac8f0,
  paintLilac: 0xc2a8e6,
  inkSepia: 0x8a5838,
} as const;

export function computeFull3DArtAtelierBounds(floorY: number): Full3DRoomBounds {
  const width = 11.8;
  const depth = 11.0;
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
    defaultRadius: 4.5,
    minDistance: 1.9,
    maxDistance: 4.85,
    targetY: floorY + 1.3,
    cameraY: floorY + 1.8,
  };
}

export function getFull3DArtAtelierFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'easel_zone_west', minX: -4.6, maxX: -2.2, minZ: -3.2, maxZ: 1.0},
    {id: 'paint_shelves_west', minX: -5.6, maxX: -4.4, minZ: -3.4, maxZ: 1.8},
    {id: 'credenza_east', minX: 2.3, maxX: 5.5, minZ: -4.8, maxZ: -2.6},
    {id: 'east_art_wall_table', minX: 4.3, maxX: 5.6, minZ: -1.6, maxZ: 2.0},
    {id: 'south_supply_cabinet', minX: -3.8, maxX: 3.8, minZ: 3.6, maxZ: 5.1},
  ];
}

function createArtDropMatTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 320;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fcf2dc';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#d4a678';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    const rand = mulberry32(1331);
    const splatters = ['#f48476', '#fce072', '#8cdab8', '#8ac8f0', '#c2a8e6'];
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = splatters[i % splatters.length];
      ctx.beginPath();
      ctx.arc(36 + rand() * (W - 72), 36 + rand() * (H - 72), 4 + rand() * 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createCorkboardArtTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 320;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dca876';
    ctx.fillRect(0, 0, W, H);
    // Pinned kids' watercolor paintings
    const cards: Array<[number, number, number, number, string, string]> = [
      [26, 26, 130, 118, '#fffaf0', '#8ac8f0'],
      [182, 22, 140, 122, '#fffaf0', '#f48476'],
      [348, 30, 134, 115, '#fffaf0', '#8cdab8'],
      [44, 170, 146, 120, '#fffaf0', '#fce072'],
      [220, 168, 136, 122, '#fffaf0', '#c2a8e6'],
      [376, 174, 108, 112, '#fffaf0', '#fab482'],
    ];
    for (const [x, y, w, h, paper, art] of cards) {
      ctx.fillStyle = paper;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = art;
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.56, Math.min(w, h) * 0.28, 0, Math.PI * 2);
      ctx.fill();
      // Rainbow stroke
      ctx.strokeStyle = '#f48476';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.65, w * 0.22, Math.PI, 0);
      ctx.stroke();
      // Pushpin
      ctx.fillStyle = '#e85d56';
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + 10, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createEaselCanvasTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fffbf0';
    ctx.fillRect(0, 0, S, S);
    // Playful storybook rainbow & hills painting in progress
    ctx.fillStyle = '#c4ecff';
    ctx.fillRect(16, 16, S - 32, S * 0.55);
    const arcs = ['#f48476', '#fce072', '#8cdab8', '#8ac8f0'];
    arcs.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(S / 2, S * 0.66, 78 - i * 13, Math.PI, 0);
      ctx.stroke();
    });
    ctx.fillStyle = '#b4e48e';
    ctx.fillRect(16, S * 0.64, S - 32, S * 0.28);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DArtAtelier(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DArtAtelierBounds(floorY);
  const ctx = createFull3DRoomContext('art_atelier_3d', floorY, [-2.4, 2.4, -3.5, 2.4], [0, 3.8, 0]);
  const P = FULL3D_ART_ATELIER_25D_PALETTE;
  const ink = P.inkSepia;

  ctx.buildSkyAndBackyard({seed: 1330});

  const floorTex = ctx.trackTex(createOakPlankFloorTexture(maxAnisotropy, '#eab372', 'rgba(146, 94, 48, 0.34)'));
  const matTex = ctx.trackTex(createArtDropMatTexture(maxAnisotropy));
  const corkTex = ctx.trackTex(createCorkboardArtTexture(maxAnisotropy));
  const easelArtTex = ctx.trackTex(createEaselCanvasTexture(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(220, 245, 255, 0.25)'));

  const floorMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTex, flatness: 0.84, sunPool: true});
  const dropMat = ctx.createCelMat({colorHex: 0xffffff, map: matTex, flatness: 0.86});
  const corkMat = ctx.createCelMat({colorHex: 0xffffff, map: corkTex, flatness: 0.86});
  const easelArtMat = ctx.createCelMat({colorHex: 0xffffff, map: easelArtTex, flatness: 0.88});

  const wallMat = ctx.createCelMat({colorHex: P.wallCream, shadowTintHex: 0xe6d4b6, flatness: 0.86});
  const woodMat = ctx.createCelMat({colorHex: P.woodHoney, shadowTintHex: 0xc4884c, flatness: 0.8});
  const rafterMat = ctx.createCelMat({colorHex: P.rafterOak, shadowTintHex: 0xb0743c, flatness: 0.78});
  const whiteTrimMat = ctx.createCelMat({colorHex: 0xfffaf0, shadowTintHex: 0xe6dcc8, flatness: 0.86});
  const terracottaMat = ctx.createCelMat({colorHex: 0xe49272, shadowTintHex: 0xc27052, flatness: 0.8});
  const leafMat = ctx.createCelMat({colorHex: 0x8ed486, shadowTintHex: 0x6cb468, flatness: 0.82});
  const skylightGlowMat = ctx.createCelMat({colorHex: 0xdef6ff, flatness: 0.92, emissiveBoost: 0.45});
  ctx.registerEmissiveLampMat(skylightGlowMat, 0.4, 0.2);

  const rainbowMats = [
    ctx.createCelMat({colorHex: P.paintCoral, flatness: 0.8}),
    ctx.createCelMat({colorHex: 0xf9b478, flatness: 0.8}),
    ctx.createCelMat({colorHex: P.paintYellow, flatness: 0.8}),
    ctx.createCelMat({colorHex: P.paintMint, flatness: 0.8}),
    ctx.createCelMat({colorHex: P.paintSky, flatness: 0.8}),
    ctx.createCelMat({colorHex: P.paintLilac, flatness: 0.8}),
  ];
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // 1. Architecture (Sunlit Walls, Honey Floor, Vaulted Skylight Rafters)
  const arch = new THREE.Group();
  arch.name = 'art_atelier_architecture';
  ctx.root.add(arch);

  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(bounds.width, bounds.depth)), floorMat);
  floor.name = 'atelier_honey_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  const canvasMat = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(3.6, 2.35)), dropMat);
  canvasMat.name = 'atelier_canvas_mat';
  canvasMat.rotation.x = -Math.PI / 2;
  canvasMat.position.set(0, 0.026, 0.25);
  arch.add(canvasMat);

  const wallH = 3.55;
  // North wall split around central tall arched garden window
  ctx.addBox(arch, 4.35, wallH, 0.22, wallMat, -3.725, wallH / 2, -bounds.halfD, ink);
  ctx.addBox(arch, 4.35, wallH, 0.22, wallMat, 3.725, wallH / 2, -bounds.halfD, ink);
  ctx.addBox(arch, 3.1, 0.9, 0.22, wallMat, 0, 0.45, -bounds.halfD, ink);
  ctx.addBox(arch, 3.1, 0.55, 0.22, wallMat, 0, wallH - 0.275, -bounds.halfD, ink);
  // West, East, South walls
  ctx.addBox(arch, 0.22, wallH, bounds.depth, wallMat, -bounds.halfW, wallH / 2, 0, ink);
  ctx.addBox(arch, 0.22, wallH, bounds.depth, wallMat, bounds.halfW, wallH / 2, 0, ink);
  ctx.addBox(arch, bounds.width, wallH, 0.22, wallMat, 0, wallH / 2, bounds.halfD, ink);

  // 2. Central Arched Sunlit Window + Vaulted Skylight Ceiling + Potted Sill Plants
  const windowSkylight = new THREE.Group();
  windowSkylight.name = 'atelier_arched_window_and_skylight';
  ctx.root.add(windowSkylight);

  // True semicircular arched sunlit garden window frame, muntins & glass
  const winPane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.9, 2.1)), glassMat);
  winPane.position.set(0, 1.95, -bounds.halfD + 0.05);
  windowSkylight.add(winPane);
  ctx.addRoundedBox(windowSkylight, 3.22, 0.14, 0.46, 0.04, woodMat, 0, 0.92, -bounds.halfD + 0.12, ink);
  ctx.addArchFrame(windowSkylight, 2.86, 0.84, 0.16, 0.28, whiteTrimMat, 0, 0.92, -bounds.halfD + 0.05, ink);
  ctx.addBox(windowSkylight, 0.08, 2.15, 0.12, whiteTrimMat, 0, 2.02, -bounds.halfD + 0.05, ink);
  ctx.addBox(windowSkylight, 2.9, 0.08, 0.12, whiteTrimMat, 0, 1.92, -bounds.halfD + 0.05, ink);

  // 3 Lush Sculpted Potted Plants on Windowsill
  ctx.addPottedFoliage(windowSkylight, -0.96, 0.99, -bounds.halfD + 0.22, 0.56, terracottaMat, leafMat, rainbowMats[0], ink);
  ctx.addPottedFoliage(windowSkylight, 0.0, 0.99, -bounds.halfD + 0.22, 0.48, whiteTrimMat, leafMat, rainbowMats[2], ink);
  ctx.addPottedFoliage(windowSkylight, 0.96, 0.99, -bounds.halfD + 0.22, 0.54, terracottaMat, leafMat, rainbowMats[5], ink);

  // Vaulted ceiling slopes + enclosed North/South triangular gable walls + skylight panels + rafters
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-bounds.halfW - 0.15, 3.5);
  gableShape.lineTo(bounds.halfW + 0.15, 3.5);
  gableShape.lineTo(0, 5.28);
  gableShape.closePath();
  const gableGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(gableShape, {depth: 0.22, bevelEnabled: false}));
  const northGable = new THREE.Mesh(gableGeo, wallMat);
  northGable.position.set(0, 0, -bounds.halfD - 0.11);
  windowSkylight.add(northGable);
  const southGable = new THREE.Mesh(gableGeo, wallMat);
  southGable.position.set(0, 0, bounds.halfD - 0.11);
  windowSkylight.add(southGable);

  const roofL = ctx.addBox(windowSkylight, 6.6, 0.18, bounds.depth + 0.4, wallMat, -3.1, 4.45, 0, ink);
  roofL.rotation.z = 0.28;
  const roofR = ctx.addBox(windowSkylight, 6.6, 0.18, bounds.depth + 0.4, wallMat, 3.1, 4.45, 0, ink);
  roofR.rotation.z = -0.28;
  // Bright skylight glass strips
  const skyL = ctx.addBox(windowSkylight, 2.2, 0.08, 6.4, skylightGlowMat, -1.7, 4.78, -0.4, ink);
  skyL.rotation.z = 0.28;
  const skyR = ctx.addBox(windowSkylight, 2.2, 0.08, 6.4, skylightGlowMat, 1.7, 4.78, -0.4, ink);
  skyR.rotation.z = -0.28;
  // Ridge beam & rafters
  ctx.addBox(windowSkylight, 0.24, 0.28, bounds.depth, rafterMat, 0, 5.2, 0, ink);
  for (let rz = -4.2; rz <= 4.3; rz += 2.1) {
    ctx.addBox(windowSkylight, bounds.width - 0.3, 0.18, 0.18, rafterMat, 0, 3.62, rz, ink);
  }

  // 3. West A-Frame Wooden Easel, Paint Table & Rainbow Paint-Jar Shelves
  const westZone = new THREE.Group();
  westZone.name = 'atelier_easel_and_paints_west';
  ctx.root.add(westZone);

  // Wooden A-frame Easel
  const easel = new THREE.Group();
  easel.position.set(-3.15, 0, -1.35);
  easel.rotation.y = 0.42;
  westZone.add(easel);
  ctx.addSoftShadowDisc(easel, 0, 0, 0.78, 0.65);

  const eLegL = ctx.addBox(easel, 0.09, 2.15, 0.09, rafterMat, -0.42, 1.05, 0.05, ink);
  eLegL.rotation.z = -0.14;
  eLegL.rotation.x = -0.1;
  const eLegR = ctx.addBox(easel, 0.09, 2.15, 0.09, rafterMat, 0.42, 1.05, 0.05, ink);
  eLegR.rotation.z = 0.14;
  eLegR.rotation.x = -0.1;
  const eLegBack = ctx.addBox(easel, 0.09, 2.05, 0.09, rafterMat, 0, 0.98, -0.45, ink);
  eLegBack.rotation.x = 0.32;
  // Canvas ledge & painted stretched canvas
  ctx.addRoundedBox(easel, 1.18, 0.09, 0.18, 0.03, woodMat, 0, 0.95, 0.14, ink);
  const canvasBoard = ctx.addRoundedBox(easel, 1.06, 1.14, 0.07, 0.025, easelArtMat, 0, 1.54, 0.06, ink);
  canvasBoard.rotation.x = -0.1;

  // Small Side Paint Table with Palette & Lathe Brush Cup
  const ptx = -3.7;
  const ptz = 0.25;
  ctx.addSoftShadowDisc(westZone, ptx, ptz, 0.6, 0.5);
  ctx.addRoundedBox(westZone, 0.98, 0.09, 0.7, 0.04, woodMat, ptx, 0.72, ptz, ink);
  for (const [lx, lz] of [
    [-0.38, -0.25],
    [0.38, -0.25],
    [-0.38, 0.25],
    [0.38, 0.25],
  ]) {
    ctx.addCyl(westZone, 0.038, 0.032, 0.7, 10, rafterMat, ptx + lx, 0.35, ptz + lz, ink);
  }
  ctx.addCyl(westZone, 0.23, 0.23, 0.03, 16, woodMat, ptx - 0.12, 0.78, ptz + 0.05, ink);
  rainbowMats.slice(0, 5).forEach((rm, i) => {
    const a = (i / 5) * Math.PI * 1.4 - 0.5;
    ctx.addSphere(westZone, 0.038, rm, ptx - 0.12 + Math.cos(a) * 0.13, 0.81, ptz + 0.05 + Math.sin(a) * 0.13, null);
  });
  ctx.addLathe(
    westZone,
    [
      [0, 0],
      [0.075, 0],
      [0.098, 0.1],
      [0.088, 0.21],
      [0.095, 0.23],
    ],
    12,
    whiteTrimMat,
    ptx + 0.24,
    0.76,
    ptz - 0.08,
    ink,
  );
  for (let b = 0; b < 3; b++) {
    const brush = ctx.addCyl(westZone, 0.015, 0.015, 0.34, 6, rainbowMats[b * 2], ptx + 0.22 + b * 0.03, 1.02, ptz - 0.08, null);
    brush.rotation.z = (b - 1) * 0.18;
  }

  // Two West-wall rounded oak shelves packed with lathe-turned rainbow paint jars
  for (const sy of [1.55, 2.22]) {
    ctx.addRoundedBox(westZone, 0.38, 0.09, 3.64, 0.03, woodMat, -bounds.halfW + 0.28, sy, -0.6, ink);
    for (let j = 0; j < 10; j++) {
      const jz = -2.1 + j * 0.33;
      ctx.addLathe(
        westZone,
        [
          [0, 0],
          [0.075, 0],
          [0.09, 0.1],
          [0.082, 0.21],
          [0.06, 0.24],
        ],
        10,
        rainbowMats[j % rainbowMats.length],
        -bounds.halfW + 0.3,
        sy + 0.04,
        jz,
        ink,
      );
      ctx.addCyl(westZone, 0.07, 0.07, 0.045, 10, whiteTrimMat, -bounds.halfW + 0.3, sy + 0.3, jz, ink);
    }
  }

  // 4. East & North-East Corkboard Gallery, Paper Credenza & Studio Plant
  const eastZone = new THREE.Group();
  eastZone.name = 'atelier_corkboard_and_credenza_east';
  ctx.root.add(eastZone);

  ctx.addRoundedBox(eastZone, 2.48, 1.5, 0.09, 0.04, woodMat, 3.7, 2.18, -bounds.halfD + 0.15, ink);
  ctx.addBox(eastZone, 2.25, 1.28, 0.04, corkMat, 3.7, 2.18, -bounds.halfD + 0.2, null);

  ctx.addSoftShadowDisc(eastZone, 3.7, -4.45, 1.35, 0.55);
  ctx.addRoundedBox(eastZone, 2.58, 0.92, 0.86, 0.06, woodMat, 3.7, 0.46, -4.5, ink);
  ctx.addRoundedBox(eastZone, 2.68, 0.09, 0.94, 0.04, rafterMat, 3.7, 0.94, -4.5, ink);
  for (const kx of [3.15, 4.25]) {
    ctx.addSphere(eastZone, 0.04, whiteTrimMat, kx, 0.62, -4.05, ink);
    ctx.addSphere(eastZone, 0.04, whiteTrimMat, kx, 0.3, -4.05, ink);
  }
  rainbowMats.slice(0, 4).forEach((rm, i) => {
    ctx.addRoundedBox(eastZone, 0.56, 0.05, 0.42, 0.015, rm, 2.95, 1.0 + i * 0.055, -4.5, ink);
  });
  for (let i = 0; i < 4; i++) {
    ctx.addCyl(eastZone, 0.075, 0.075, 0.2, 10, rainbowMats[(i + 2) % rainbowMats.length], 3.85 + i * 0.22, 1.08, -4.55, ink);
  }
  ctx.addPottedFoliage(eastZone, 5.2, 0, -4.2, 0.92, terracottaMat, leafMat, rainbowMats[2], ink);

  ctx.addRoundedBox(eastZone, 0.09, 1.44, 2.58, 0.04, woodMat, bounds.halfW - 0.15, 2.08, 0.2, ink);
  ctx.addBox(eastZone, 0.04, 1.22, 2.35, corkMat, bounds.halfW - 0.2, 2.08, 0.2, null);
  ctx.addSoftShadowDisc(eastZone, 4.95, 0.2, 0.65, 1.4);
  ctx.addRoundedBox(eastZone, 0.88, 0.78, 2.48, 0.06, woodMat, 5.05, 0.39, 0.2, ink);
  for (let c = 0; c < 4; c++) {
    ctx.addRoundedBox(eastZone, 0.44, 0.28, 0.44, 0.06, rainbowMats[c], 5.02, 0.92, -0.68 + c * 0.48, ink);
  }

  // 5. South Craft Zone (Rounded Pottery Table, Lathe Ceramic Vases & Rolling Supply Cart)
  const southZone = new THREE.Group();
  southZone.name = 'atelier_south_craft_zone';
  ctx.root.add(southZone);

  ctx.addSoftShadowDisc(southZone, -1.6, 4.35, 1.15, 0.55);
  ctx.addRoundedBox(southZone, 2.14, 0.1, 0.86, 0.04, woodMat, -1.6, 0.84, 4.35, ink);
  for (const [lx, lz] of [
    [-0.9, -0.32],
    [0.9, -0.32],
    [-0.9, 0.32],
    [0.9, 0.32],
  ]) {
    ctx.addCyl(southZone, 0.048, 0.04, 0.82, 10, rafterMat, -1.6 + lx, 0.41, 4.35 + lz, ink);
  }
  // 3 Sculpted Lathe-Turned Ceramic Pottery Vases
  ctx.addLathe(
    southZone,
    [
      [0, 0],
      [0.11, 0],
      [0.18, 0.14],
      [0.14, 0.28],
      [0.09, 0.36],
      [0.12, 0.42],
    ],
    14,
    terracottaMat,
    -2.1,
    0.89,
    4.3,
    ink,
  );
  ctx.addLathe(
    southZone,
    [
      [0, 0],
      [0.1, 0],
      [0.16, 0.12],
      [0.15, 0.22],
      [0.11, 0.28],
      [0.13, 0.32],
    ],
    14,
    rainbowMats[3],
    -1.6,
    0.89,
    4.38,
    ink,
  );
  ctx.addLathe(
    southZone,
    [
      [0, 0],
      [0.09, 0],
      [0.15, 0.16],
      [0.08, 0.32],
      [0.12, 0.44],
    ],
    14,
    rainbowMats[4],
    -1.1,
    0.89,
    4.3,
    ink,
  );

  ctx.addSoftShadowDisc(southZone, 1.8, 4.35, 0.85, 0.55);
  ctx.addRoundedBox(southZone, 1.38, 0.96, 0.7, 0.07, rainbowMats[3], 1.8, 0.54, 4.35, ink);
  ctx.addRoundedBox(southZone, 1.46, 0.09, 0.78, 0.04, woodMat, 1.8, 1.05, 4.35, ink);
  ctx.addTubeCurve(
    southZone,
    [
      [2.48, 0.98, 4.12],
      [2.68, 1.06, 4.12],
      [2.68, 1.06, 4.58],
      [2.48, 0.98, 4.58],
    ],
    0.028,
    rafterMat,
    14,
    6,
    ink,
  );
  ctx.addCyl(southZone, 0.26, 0.26, 0.08, 16, woodMat, 0.3, 0.54, 4.2, ink);
  ctx.addCyl(southZone, 0.05, 0.05, 0.52, 10, rafterMat, 0.3, 0.26, 4.2, ink);

  return ctx.createHandle(bounds);
}

/* ============================================================================
 * 4. CANDY BAKERY (Pink/Mint Striped Sweet-Shop Storefront & Checker Terrace)
 * ========================================================================== */

export const FULL3D_CANDY_BAKERY_25D_PALETTE = {
  facadePink: 0xfad0dc,
  facadeMint: 0xbcead8,
  tilePeach: 0xf5c09e,
  tileCream: 0xfff5e0,
  awningCoral: 0xf08572,
  doorCoral: 0xef8d76,
  frostingYellow: 0xfde27c,
  macaronLilac: 0xd2b6ee,
  woodWarm: 0xdca064,
  inkSepia: 0x8a5838,
} as const;

export function computeFull3DCandyBakeryBounds(floorY: number): Full3DRoomBounds {
  const width = 13.6;
  const depth = 12.6;
  const height = 6.0;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 5.0,
    minDistance: 2.0,
    maxDistance: 5.6,
    targetY: floorY + 1.35,
    cameraY: floorY + 1.85,
  };
}

export function getFull3DCandyBakeryFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'storefront_north', minX: -6.2, maxX: 6.2, minZ: -5.8, maxZ: -2.8},
    {id: 'west_candy_display_patio', minX: -6.0, maxX: -3.6, minZ: -2.4, maxZ: 2.2},
    {id: 'east_bistro_patio', minX: 3.6, maxX: 6.0, minZ: -2.4, maxZ: 2.2},
    {id: 'south_candy_cart', minX: -4.0, maxX: -1.8, minZ: 3.8, maxZ: 5.4},
    {id: 'south_patio_bistro', minX: 1.8, maxX: 4.2, minZ: 3.8, maxZ: 5.4},
  ];
}

function createCheckerTerraceTexture(anisotropy: number, colA: string, colB: string): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const n = 8;
    const cell = S / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? colA : colB;
        ctx.fillRect(c * cell, r * cell, cell, cell);
        ctx.strokeStyle = 'rgba(154, 104, 68, 0.22)';
        ctx.lineWidth = 2;
        ctx.strokeRect(c * cell, r * cell, cell, cell);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4, repeatY: 4, anisotropy});
}

function createCandyWelcomeMatTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fbe0e8';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#ef8572';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, W - 24, H - 24);
    ctx.fillStyle = '#9cdcc4';
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5e0';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SWEETS', W / 2, H / 2 + 2);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DCandyBakery(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DCandyBakeryBounds(floorY);
  const ctx = createFull3DRoomContext('candy_bakery_3d', floorY, [-4.0, 4.0, -3.2, 3.6], [0, 4.2, -1.8]);
  const P = FULL3D_CANDY_BAKERY_25D_PALETTE;
  const ink = P.inkSepia;

  ctx.buildSkyAndBackyard({
    seed: 1340,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -9.8, z: -6.5, scale: 1.35},
      {x: -9.6, z: 3.5, scale: 1.25},
      {x: 9.8, z: -6.2, scale: 1.35},
      {x: 9.6, z: 3.8, scale: 1.25},
      {x: -4.2, z: 10.6, scale: 1.25},
      {x: 4.5, z: 10.4, scale: 1.3},
    ],
  });

  const checkerTex = ctx.trackTex(createCheckerTerraceTexture(maxAnisotropy, '#f5c09e', '#fff5e0'));
  const facadeStripeTex = ctx.trackTex(createStripeCanopyTexture(maxAnisotropy, '#fad0dc', '#bcead8', 16));
  const awningTex = ctx.trackTex(createStripeCanopyTexture(maxAnisotropy, '#f08572', '#fff5e0', 14));
  const crestSignTex = ctx.trackTex(createCarnivalSignTexture(maxAnisotropy, 'SWEET SHOP', '#fff3da'));
  const welcomeMatTex = ctx.trackTex(createCandyWelcomeMatTexture(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(255, 240, 246, 0.24)'));

  const checkerMat = ctx.createCelMat({colorHex: 0xffffff, map: checkerTex, flatness: 0.86, sunPool: true});
  const facadeStripeMat = ctx.createCelMat({colorHex: 0xffffff, map: facadeStripeTex, flatness: 0.84});
  const awningMat = ctx.createCelMat({colorHex: 0xffffff, map: awningTex, flatness: 0.82});
  const crestSignMat = ctx.createCelMat({colorHex: 0xffffff, map: crestSignTex, flatness: 0.86});
  const welcomeMat = ctx.createCelMat({colorHex: 0xffffff, map: welcomeMatTex, flatness: 0.86});

  const pinkMat = ctx.createCelMat({colorHex: P.facadePink, shadowTintHex: 0xdfb2c0, flatness: 0.82});
  const mintMat = ctx.createCelMat({colorHex: P.facadeMint, shadowTintHex: 0x99cdb8, flatness: 0.82});
  const coralMat = ctx.createCelMat({colorHex: P.doorCoral, shadowTintHex: 0xd06d58, flatness: 0.8});
  const creamMat = ctx.createCelMat({colorHex: P.tileCream, shadowTintHex: 0xe6d6bc, flatness: 0.86});
  const yellowMat = ctx.createCelMat({colorHex: P.frostingYellow, shadowTintHex: 0xdfc25a, flatness: 0.82});
  const lilacMat = ctx.createCelMat({colorHex: P.macaronLilac, shadowTintHex: 0xb294d0, flatness: 0.82});
  const woodMat = ctx.createCelMat({colorHex: P.woodWarm, shadowTintHex: 0xb87c44, flatness: 0.8});
  const leafMat = ctx.createCelMat({colorHex: 0x92d688, shadowTintHex: 0x70b668, flatness: 0.84});
  const warmInteriorGlowMat = ctx.createCelMat({colorHex: 0xfff0c4, flatness: 0.9, emissiveBoost: 0.55});
  ctx.registerEmissiveLampMat(warmInteriorGlowMat, 0.45, 1.0);
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // 1. Terrace Architecture & Checkerboard Plaza Floor
  const arch = new THREE.Group();
  arch.name = 'candy_bakery_architecture';
  ctx.root.add(arch);

  const terraceFloor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(bounds.width + 2.4, bounds.depth + 2.4)), checkerMat);
  terraceFloor.name = 'candy_bakery_checker_floor';
  terraceFloor.rotation.x = -Math.PI / 2;
  arch.add(terraceFloor);

  // Welcome mat in front of bakery door (y >= 0.025)
  const mat = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.4, 1.25)), welcomeMat);
  mat.name = 'candy_bakery_welcome_mat';
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(0, 0.026, -1.6);
  arch.add(mat);

  // Low pastel garden hedge border around terrace perimeter
  for (const hz of [bounds.halfD + 0.3]) {
    ctx.addBox(arch, 12.6, 0.62, 0.55, leafMat, 0, 0.31, hz, ink);
  }
  for (const hx of [-bounds.halfW - 0.3, bounds.halfW + 0.3]) {
    ctx.addBox(arch, 0.55, 0.62, 11.8, leafMat, hx, 0.31, 0.4, ink);
  }

  // 2. North Pink & Mint Striped Storefront Facade, Scalloped Awning & Tiled Roof
  const storefront = new THREE.Group();
  storefront.name = 'candy_bakery_storefront_facade';
  storefront.position.set(0, 0, -4.85);
  ctx.root.add(storefront);

  // Main striped storefront building block (recessed behind display windows)
  ctx.addBox(storefront, 12.4, 3.75, 2.0, facadeStripeMat, 0, 1.875, -0.95, ink);
  // Lower wainscot & trim SPLIT left & right so center doorway is cleanly open!
  ctx.addBox(storefront, 5.15, 0.92, 0.24, mintMat, -3.68, 0.46, 0.18, ink);
  ctx.addBox(storefront, 5.15, 0.92, 0.24, mintMat, 3.68, 0.46, 0.18, ink);
  ctx.addBox(storefront, 5.2, 0.12, 0.32, creamMat, -3.68, 0.95, 0.22, ink);
  ctx.addBox(storefront, 5.2, 0.12, 0.32, creamMat, 3.68, 0.95, 0.22, ink);

  // Center Open Coral Dutch Doorway with True Semicircular Cream Arch & Glowing Bakery Interior
  ctx.addBox(storefront, 2.05, 2.55, 0.16, warmInteriorGlowMat, 0, 1.28, -0.78, ink);
  ctx.addRoundedBox(storefront, 1.46, 0.86, 0.48, 0.06, pinkMat, 0, 0.43, -0.45, ink);
  ctx.addRoundedBox(storefront, 1.54, 0.09, 0.56, 0.03, creamMat, 0, 0.88, -0.45, ink);
  ctx.addArchFrame(storefront, 2.02, 1.62, 0.2, 0.38, creamMat, 0, 0, 0.22, ink);
  const openDoor = ctx.addRoundedBox(storefront, 0.96, 2.38, 0.1, 0.04, coralMat, 1.34, 1.2, 0.62, ink);
  openDoor.rotation.y = -0.68;
  ctx.addLathe(
    storefront,
    [
      [0, 0],
      [0.14, 0.08],
      [0.22, 0.22],
      [0.16, 0.34],
      [0, 0.36],
    ],
    14,
    warmInteriorGlowMat,
    0,
    1.98,
    -0.22,
    null,
  );
  // Lush flowering planters flanking the bakery entrance
  ctx.addPottedFoliage(storefront, -1.52, 0, 0.58, 0.78, mintMat, leafMat, pinkMat, ink);
  ctx.addPottedFoliage(storefront, 1.72, 0, 0.72, 0.78, pinkMat, leafMat, yellowMat, ink);

  // Scalloped Coral-Terracotta Striped Awning across storefront
  const awningSlope = ctx.addRoundedBox(storefront, 12.6, 0.12, 1.35, 0.03, awningMat, 0, 3.04, 0.82, ink);
  awningSlope.rotation.x = 0.32;
  for (let sx = -6.0; sx <= 6.01; sx += 0.5) {
    ctx.addSphere(storefront, 0.21, sx % 1 === 0 ? coralMat : creamMat, sx, 2.78, 1.44, ink, [1.0, 0.85, 0.45]);
  }

  // Terracotta Tiled Roof, Rounded Chimney & Ornate Crest Signboard
  const roofSlope = ctx.addRoundedBox(storefront, 13.0, 0.24, 3.0, 0.05, coralMat, 0, 4.18, -0.55, ink);
  roofSlope.rotation.x = 0.32;
  ctx.addRoundedBox(storefront, 0.94, 1.26, 0.94, 0.07, pinkMat, -4.4, 4.75, -1.05, ink);
  ctx.addRoundedBox(storefront, 1.1, 0.18, 1.1, 0.05, creamMat, -4.4, 5.4, -1.05, ink);
  // Framed Ornate Crest Signboard mounted cleanly above the striped awning (clear of roof slope)
  ctx.addRoundedBox(storefront, 3.44, 1.02, 0.16, 0.12, creamMat, 0, 3.56, 0.88, ink);
  ctx.addBox(storefront, 3.16, 0.82, 0.06, crestSignMat, 0, 3.56, 0.96, ink);

  // Curved Wrought-Iron Scroll Brackets & Swirl-Lollipop Blade Signs on East & West corners
  for (const side of [-1, 1]) {
    ctx.addTubeCurve(
      storefront,
      [
        [side * 6.05, 2.45, 0.28],
        [side * 6.32, 2.75, 0.28],
        [side * 6.82, 2.75, 0.28],
      ],
      0.035,
      woodMat,
      12,
      6,
      ink,
    );
    ctx.addCyl(storefront, 0.34, 0.34, 0.1, 16, side > 0 ? pinkMat : mintMat, side * 6.56, 2.34, 0.28, ink).rotation.x = Math.PI / 2;
    ctx.addTorus(storefront, 0.2, 0.045, 8, 18, creamMat, side * 6.56, 2.34, 0.34, null);
    ctx.addTorus(storefront, 0.09, 0.038, 8, 14, coralMat, side * 6.56, 2.34, 0.35, null);
  }

  // 3. Left & Right Open Shadow-Box Showcase Windows Packed with Sculpted Sweets + Flower Boxes
  const displays = new THREE.Group();
  displays.name = 'candy_bakery_window_displays';
  displays.position.set(0, 0, -4.85);
  ctx.root.add(displays);

  const sweetMats = [pinkMat, mintMat, yellowMat, lilacMat, coralMat];
  for (const wx of [-3.65, 3.65]) {
    ctx.addBox(displays, 3.5, 1.76, 0.08, warmInteriorGlowMat, wx, 1.9, -0.32, null);
    ctx.addRoundedBox(displays, 3.7, 0.15, 0.56, 0.04, creamMat, wx, 2.78, 0.04, ink);
    ctx.addRoundedBox(displays, 3.7, 0.15, 0.56, 0.04, creamMat, wx, 1.04, 0.04, ink);
    ctx.addRoundedBox(displays, 0.16, 1.85, 0.56, 0.04, creamMat, wx - 1.76, 1.91, 0.04, ink);
    ctx.addRoundedBox(displays, 0.16, 1.85, 0.56, 0.04, creamMat, wx + 1.76, 1.91, 0.04, ink);
    const pane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(3.38, 1.64)), glassMat);
    pane.position.set(wx, 1.91, 0.34);
    displays.add(pane);
    ctx.addRoundedBox(displays, 3.35, 0.08, 0.52, 0.025, woodMat, wx, 1.24, 0.02, ink);

    for (let s = 0; s < 5; s++) {
      const sx = wx - 1.2 + s * 0.6;
      const sm = sweetMats[(s + (wx > 0 ? 2 : 0)) % sweetMats.length];
      if (s === 2) {
        // Multi-tier frosted layer cake with piped icing dollops & cherry on turned cake stand
        ctx.addLathe(
          displays,
          [
            [0, 0],
            [0.16, 0],
            [0.06, 0.08],
            [0.28, 0.13],
            [0.28, 0.16],
          ],
          14,
          creamMat,
          sx,
          1.28,
          0.08,
          ink,
        );
        ctx.addCyl(displays, 0.25, 0.25, 0.2, 16, pinkMat, sx, 1.54, 0.08, ink);
        ctx.addCyl(displays, 0.18, 0.18, 0.18, 16, yellowMat, sx, 1.73, 0.08, ink);
        for (let p = 0; p < 8; p++) {
          const pa = (p / 8) * Math.PI * 2;
          ctx.addSphere(displays, 0.036, creamMat, sx + Math.cos(pa) * 0.22, 1.64, 0.08 + Math.sin(pa) * 0.22, null);
        }
        ctx.addSphere(displays, 0.068, coralMat, sx, 1.88, 0.08, ink);
      } else if (s % 2 === 0) {
        // Lathe-turned glass apothecary candy jar + swirl lollipop
        ctx.addLathe(
          displays,
          [
            [0, 0],
            [0.12, 0],
            [0.175, 0.14],
            [0.165, 0.3],
            [0.11, 0.38],
            [0.14, 0.42],
            [0.08, 0.45],
          ],
          14,
          sm,
          sx,
          1.28,
          0.08,
          ink,
        );
        ctx.addSphere(displays, 0.055, creamMat, sx, 1.78, 0.08, ink);
        ctx.addCyl(displays, 0.018, 0.018, 0.34, 6, creamMat, sx + 0.16, 1.74, 0.08, null);
        ctx.addTorus(displays, 0.09, 0.032, 8, 14, coralMat, sx + 0.16, 1.96, 0.08, ink);
      } else {
        // Lathe-turned fluted cupcake & frosted swirl dome
        ctx.addLathe(
          displays,
          [
            [0, 0],
            [0.1, 0],
            [0.14, 0.14],
            [0.13, 0.16],
          ],
          12,
          creamMat,
          sx,
          1.28,
          0.1,
          ink,
        );
        ctx.addSphere(displays, 0.135, sm, sx, 1.48, 0.1, ink, [1.05, 0.85, 1.05]);
        ctx.addSphere(displays, 0.085, sweetMats[(s + 1) % sweetMats.length], sx, 1.59, 0.1, ink);
        ctx.addSphere(displays, 0.04, coralMat, sx, 1.68, 0.1, null);
      }
    }
    ctx.addRoundedBox(displays, 2.84, 0.36, 0.42, 0.05, woodMat, wx, 0.88, 0.52, ink);
    for (let f = 0; f < 6; f++) {
      ctx.addSphere(displays, 0.15, leafMat, wx - 1.05 + f * 0.42, 1.1, 0.52, ink);
      ctx.addSphere(displays, 0.085, sweetMats[f % sweetMats.length], wx - 1.05 + f * 0.42, 1.22, 0.58, null);
    }
  }

  // 4. West & East Terrace Café Wings (Fluted Bistro Tables, Curved Bentwood Chairs & Umbrellas)
  const wings = new THREE.Group();
  wings.name = 'candy_bakery_terrace_wings';
  ctx.root.add(wings);

  for (const [bx, bz, uMat] of [
    [-4.8, -0.3, pinkMat],
    [4.8, -0.3, mintMat],
  ] as const) {
    ctx.addSoftShadowDisc(wings, bx, bz, 0.95, 0.95);
    ctx.addCyl(wings, 0.68, 0.68, 0.08, 18, creamMat, bx, 0.78, bz, ink);
    ctx.addLathe(
      wings,
      [
        [0, 0],
        [0.26, 0],
        [0.12, 0.12],
        [0.06, 0.42],
        [0.14, 0.74],
      ],
      14,
      woodMat,
      bx,
      0,
      bz,
      ink,
    );
    ctx.addCyl(wings, 0.04, 0.04, 1.65, 8, woodMat, bx, 1.58, bz, ink);
    ctx.addLathe(
      wings,
      [
        [1.24, 0],
        [0.92, 0.24],
        [0.44, 0.48],
        [0, 0.6],
      ],
      14,
      awningMat,
      bx,
      2.22,
      bz,
      ink,
    );
    for (const cz of [-0.95, 0.95]) {
      const dir = cz > 0 ? 1 : -1;
      ctx.addCyl(wings, 0.28, 0.28, 0.08, 14, uMat, bx, 0.46, bz + cz, ink);
      ctx.addCyl(wings, 0.05, 0.05, 0.44, 8, woodMat, bx, 0.22, bz + cz, ink);
      // Curved bentwood café chair backrest hoop
      ctx.addTubeCurve(
        wings,
        [
          [bx - 0.22, 0.48, bz + cz + dir * 0.2],
          [bx - 0.2, 0.88, bz + cz + dir * 0.24],
          [bx, 0.98, bz + cz + dir * 0.26],
          [bx + 0.2, 0.88, bz + cz + dir * 0.24],
          [bx + 0.22, 0.48, bz + cz + dir * 0.2],
        ],
        0.026,
        creamMat,
        14,
        6,
        ink,
      );
    }
    ctx.addCyl(wings, 0.2, 0.2, 0.05, 14, yellowMat, bx, 0.85, bz, ink);
    ctx.addSphere(wings, 0.08, coralMat, bx - 0.06, 0.94, bz, ink);
    ctx.addSphere(wings, 0.08, lilacMat, bx + 0.07, 0.94, bz + 0.04, ink);
  }

  // 5. South Promenade (Sculpted Striped Candy Cart with Spoked Wheels & Curved Patio Bench)
  const southZone = new THREE.Group();
  southZone.name = 'candy_bakery_south_promenade';
  ctx.root.add(southZone);

  const cart = new THREE.Group();
  cart.position.set(-2.9, 0, 4.55);
  cart.rotation.y = 0.22;
  southZone.add(cart);
  ctx.addSoftShadowDisc(cart, 0, 0, 1.05, 0.72);
  ctx.addRoundedBox(cart, 1.56, 0.72, 0.88, 0.08, mintMat, 0, 0.66, 0, ink);
  ctx.addRoundedBox(cart, 1.68, 0.11, 0.98, 0.04, creamMat, 0, 1.04, 0, ink);
  ctx.addCyl(cart, 0.04, 0.04, 1.16, 8, woodMat, -0.68, 1.62, -0.32, ink);
  ctx.addCyl(cart, 0.04, 0.04, 1.16, 8, woodMat, 0.68, 1.62, -0.32, ink);
  ctx.addRoundedBox(cart, 1.76, 0.14, 1.08, 0.05, awningMat, 0, 2.24, 0, ink);
  ctx.addTubeCurve(
    cart,
    [
      [-0.78, 0.96, -0.32],
      [-1.02, 1.08, -0.32],
      [-1.02, 1.08, 0.32],
      [-0.78, 0.96, 0.32],
    ],
    0.03,
    woodMat,
    14,
    6,
    ink,
  );
  for (const wx of [-0.54, 0.54]) {
    ctx.addTorus(cart, 0.28, 0.042, 8, 18, woodMat, wx, 0.28, 0.45, ink);
    ctx.addCyl(cart, 0.06, 0.06, 0.1, 10, yellowMat, wx, 0.28, 0.45, ink).rotation.x = Math.PI / 2;
  }
  for (let l = 0; l < 3; l++) {
    const lx = -0.45 + l * 0.45;
    ctx.addCyl(cart, 0.025, 0.025, 0.56, 8, creamMat, lx, 1.35, 0, null);
    ctx.addCyl(cart, 0.19, 0.19, 0.06, 16, sweetMats[l], lx, 1.68, 0, ink).rotation.x = Math.PI / 2;
    ctx.addTorus(cart, 0.11, 0.028, 8, 16, creamMat, lx, 1.68, 0.04, null);
  }

  ctx.addSoftShadowDisc(southZone, 3.0, 4.55, 1.1, 0.6);
  ctx.addRoundedBox(southZone, 1.94, 0.12, 0.58, 0.045, pinkMat, 3.0, 0.48, 4.75, ink);
  ctx.addRoundedBox(southZone, 1.94, 0.22, 0.09, 0.035, creamMat, 3.0, 0.72, 5.0, ink);
  ctx.addRoundedBox(southZone, 1.94, 0.22, 0.09, 0.035, creamMat, 3.0, 0.98, 5.02, ink);
  for (const lx of [-0.78, 0.78]) {
    ctx.addTubeCurve(
      southZone,
      [
        [3.0 + lx, 0.04, 4.52],
        [3.0 + lx, 0.56, 4.52],
        [3.0 + lx, 0.64, 4.76],
        [3.0 + lx, 0.54, 4.98],
        [3.0 + lx, 0.04, 4.98],
      ],
      0.042,
      woodMat,
      14,
      8,
      ink,
    );
  }

  return ctx.createHandle(bounds);
}
