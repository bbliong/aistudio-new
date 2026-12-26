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
 * Full 3D Batch 7 — Cultural & Tropical Homes (3 ultra-detailed scenes):
 *  1. `house_tatami`     — Rumah Tatami Jepang
 *  2. `house_grandma`    — Rumah Nenek Joglo
 *  3. `house_villa_bali` — Vila Tropis Taman
 *
 * Matched 1:1 to their 2.5D Bluey-style pastel clean plates, packed with abundant
 * sculpted 3D furniture, cultural props, plants, ceramics, snacks, and exterior 3D gardens.
 */

// ============================================================================
// 1. RUMAH TATAMI JEPANG (`house_tatami`)
// ============================================================================

export const FULL3D_TATAMI_25D_PALETTE = {
  tatamiSage: 0xdfe4bc,
  tatamiBorder: 0x9bb086,
  wallCream: 0xfbf4d8,
  timberPeach: 0xeeb486,
  timberShadow: 0xd69362,
  shojiPaper: 0xfffaf0,
  tokonomaBack: 0xf7e6cb,
  bambooMint: 0x8cd9a4,
  bambooLight: 0xb6ebc0,
  stoneLantern: 0xd6dcd4,
  sakuraPink: 0xf6a9b6,
  zabutonCoral: 0xf29c85,
  zabutonTeal: 0x84c9be,
  zabutonGold: 0xf6d57a,
  zabutonLilac: 0xcab8e8,
  inkSepia: 0x9c6742,
} as const;

export function computeFull3DTatamiBounds(floorY: number): Full3DRoomBounds {
  const width = 10.8;
  const depth = 9.4;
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
    defaultRadius: 3.95,
    minDistance: 1.5,
    maxDistance: 4.12,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.44,
  };
}

export function getFull3DTatamiFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'tatami_tokonoma_alcove', minX: -5.1, maxX: -2.0, minZ: -4.55, maxZ: -3.55},
    {id: 'tatami_chabudai_tea_set', minX: -3.45, maxX: -1.45, minZ: -2.65, maxZ: -1.05},
    {id: 'tatami_tansu_tea_cabinet', minX: -5.2, maxX: -4.1, minZ: -1.8, maxZ: 1.4},
    {id: 'tatami_bonsai_pedestal', minX: 2.35, maxX: 3.75, minZ: -3.85, maxZ: -2.55},
    {id: 'tatami_andon_lamp_corner', minX: 3.85, maxX: 5.1, minZ: -3.9, maxZ: -2.1},
    {id: 'tatami_south_kotatsu_zone', minX: -3.4, maxX: 3.4, minZ: 2.35, maxZ: 4.45},
  ];
}

function createTatamiMatFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 1024;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dfe4bc';
    ctx.fillRect(0, 0, W, H);

    // Subtle woven rush (igusa) horizontal & vertical micro-stripes per mat
    const rects = [
      {x: 0, y: 0, w: 512, h: 256, horiz: true},
      {x: 512, y: 0, w: 512, h: 256, horiz: true},
      {x: 0, y: 256, w: 256, h: 512, horiz: false},
      {x: 256, y: 256, w: 512, h: 256, horiz: true},
      {x: 256, y: 512, w: 512, h: 256, horiz: true},
      {x: 768, y: 256, w: 256, h: 512, horiz: false},
      {x: 0, y: 768, w: 512, h: 256, horiz: true},
      {x: 512, y: 768, w: 512, h: 256, horiz: true},
    ];
    const rand = mulberry32(4109);
    for (const r of rects) {
      const tint = (rand() - 0.5) * 8;
      ctx.fillStyle = `rgb(${Math.round(223 + tint)}, ${Math.round(228 + tint)}, ${Math.round(188 + tint)})`;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      ctx.strokeStyle = 'rgba(155, 168, 122, 0.25)';
      ctx.lineWidth = 2;
      if (r.horiz) {
        for (let y = r.y + 6; y < r.y + r.h; y += 8) {
          ctx.beginPath();
          ctx.moveTo(r.x + 12, y);
          ctx.lineTo(r.x + r.w - 12, y);
          ctx.stroke();
        }
      } else {
        for (let x = r.x + 6; x < r.x + r.w; x += 8) {
          ctx.beginPath();
          ctx.moveTo(x, r.y + 12);
          ctx.lineTo(x, r.y + r.h - 12);
          ctx.stroke();
        }
      }

      // Sage-green woven heri borders along long edges
      ctx.fillStyle = '#9bb086';
      if (r.horiz) {
        ctx.fillRect(r.x, r.y, r.w, 13);
        ctx.fillRect(r.x, r.y + r.h - 13, r.w, 13);
      } else {
        ctx.fillRect(r.x, r.y, 13, r.h);
        ctx.fillRect(r.x + r.w - 13, r.y, 13, r.h);
      }
      ctx.strokeStyle = '#7b8c67';
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 2, anisotropy});
}

function createFujiScrollTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 384;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Soft sky cream
    ctx.fillStyle = '#fff9d8';
    ctx.fillRect(0, 0, W, H);

    // Golden sun
    ctx.fillStyle = '#f8d86c';
    ctx.beginPath();
    ctx.arc(194, 96, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87240';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Fluffy clouds
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(64, 96, 22, 0, Math.PI * 2);
    ctx.arc(88, 92, 18, 0, Math.PI * 2);
    ctx.arc(46, 102, 16, 0, Math.PI * 2);
    ctx.fill();

    // Cute Mt. Fuji blue cone
    ctx.fillStyle = '#93c8f2';
    ctx.beginPath();
    ctx.moveTo(28, 310);
    ctx.lineTo(106, 128);
    ctx.lineTo(150, 128);
    ctx.lineTo(228, 310);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5f8bb0';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Snow cap
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(106, 128);
    ctx.lineTo(150, 128);
    ctx.lineTo(166, 168);
    ctx.lineTo(148, 158);
    ctx.lineTo(128, 174);
    ctx.lineTo(110, 158);
    ctx.lineTo(90, 168);
    ctx.closePath();
    ctx.fill();

    // Kawaii smiling face on Mt. Fuji (exact match to 2.5D clean plate!)
    ctx.fillStyle = '#4e5b73';
    ctx.beginPath();
    ctx.arc(106, 212, 6, 0, Math.PI * 2);
    ctx.arc(150, 212, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4e5b73';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(128, 216, 10, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#f6a8b2';
    ctx.beginPath();
    ctx.ellipse(94, 224, 9, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(162, 224, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft mint rolling hills at base
    ctx.fillStyle = '#c0e49c';
    ctx.beginPath();
    ctx.arc(76, 330, 74, Math.PI, 0);
    ctx.arc(192, 338, 80, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(0, 326, W, 60);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createByobuScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 320;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fdf3d2';
    ctx.fillRect(0, 0, W, H);
    // Soft gold cloud bands
    ctx.fillStyle = '#f7e1a4';
    ctx.fillRect(0, 26, W, 38);
    ctx.fillRect(0, 228, W, 42);
    // Painted cherry blossom branches
    ctx.strokeStyle = '#a06a44';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(20, 260);
    ctx.quadraticCurveTo(160, 180, 280, 120);
    ctx.quadraticCurveTo(380, 75, 480, 110);
    ctx.stroke();
    const petals = [
      [110, 200], [160, 172], [210, 152], [260, 126],
      [315, 106], [375, 96], [428, 102], [235, 178], [340, 140],
    ];
    for (const [px, py] of petals) {
      ctx.fillStyle = '#f7adc0';
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe994';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createPlasterWallTexture(anisotropy: number, baseHex: string): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(8221);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(205,172,130,0.08)';
      ctx.fillRect(rand() * W, rand() * H, 12 + rand() * 24, 3 + rand() * 6);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3, repeatY: 2, anisotropy});
}

export function buildFull3DTatamiRoom(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DTatamiBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_TATAMI_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_house_tatami', floorY, [-3.4, 3.4, -3.4, 1.4], [0, 3.2, 0]);
  const {root, addBox, addCyl, addSphere, addCone, addTorus, addSoftShadowDisc, createCelMat, trackGeo, trackTex} = ctx;

  // Sky dome & custom Japanese bamboo garden (no white picket fence!)
  ctx.buildSkyAndBackyard({
    seed: 9107,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -6.8, z: -8.6, scale: 1.05},
      {x: 6.4, z: -8.4, scale: 1.1},
      {x: 0.4, z: 9.2, scale: 1.0},
    ],
  });

  // Materials
  const tatamiTex = trackTex(createTatamiMatFloorTexture(maxAnisotropy));
  const plasterTex = trackTex(createPlasterWallTexture(maxAnisotropy, '#fbf4d8'));
  const fujiTex = trackTex(createFujiScrollTexture(maxAnisotropy));
  const byobuTex = trackTex(createByobuScreenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: tatamiTex, shadowTintHex: 0xc8cfa2, flatness: 0.86, sunPool: true});
  const wallMat = createCelMat({colorHex: 0xffffff, map: plasterTex, shadowTintHex: 0xe6d6b4, flatness: 0.84});
  const ceilingMat = createCelMat({colorHex: 0xefd3b2, shadowTintHex: 0xd9b58e, flatness: 0.86});
  const woodMat = createCelMat({colorHex: P.timberPeach, shadowTintHex: P.timberShadow, flatness: 0.78});
  const darkWoodMat = createCelMat({colorHex: 0xc47e4c, shadowTintHex: 0x9e5e32, flatness: 0.74});
  const shojiPaperMat = createCelMat({colorHex: P.shojiPaper, shadowTintHex: 0xf4e8d2, flatness: 0.92, opacity: 0.92});
  const tokoMat = createCelMat({colorHex: P.tokonomaBack, shadowTintHex: 0xe2cca8, flatness: 0.84});
  const bambooMat = createCelMat({colorHex: P.bambooMint, shadowTintHex: 0x6cb886, flatness: 0.82, isOutdoor: true});
  const bambooLightMat = createCelMat({colorHex: P.bambooLight, shadowTintHex: 0x8cc99a, flatness: 0.86, isOutdoor: true});
  const stoneMat = createCelMat({colorHex: P.stoneLantern, shadowTintHex: 0xb2bcb0, flatness: 0.8, isOutdoor: true});
  const gardenWallMat = createCelMat({colorHex: 0xf9f0d4, shadowTintHex: 0xe4d4b0, flatness: 0.86, isOutdoor: true});
  const sakuraMat = createCelMat({colorHex: P.sakuraPink, shadowTintHex: 0xde8292, flatness: 0.86});
  const coralMat = createCelMat({colorHex: P.zabutonCoral, shadowTintHex: 0xd47a64, flatness: 0.82});
  const tealMat = createCelMat({colorHex: P.zabutonTeal, shadowTintHex: 0x64a89d, flatness: 0.82});
  const goldMat = createCelMat({colorHex: P.zabutonGold, shadowTintHex: 0xd8b458, flatness: 0.84});
  const lilacMat = createCelMat({colorHex: P.zabutonLilac, shadowTintHex: 0xa892cc, flatness: 0.84});
  const whiteCeramicMat = createCelMat({colorHex: 0xfff8ee, shadowTintHex: 0xe6dac4, flatness: 0.84});
  const ironTeapotMat = createCelMat({colorHex: 0x5c6872, shadowTintHex: 0x3e4852, flatness: 0.72});
  const matchaMat = createCelMat({colorHex: 0x8fc96e, shadowTintHex: 0x6ea650, flatness: 0.86});
  const creamRugMat = createCelMat({colorHex: 0xf9f1d6, shadowTintHex: 0xe0d2b0, flatness: 0.88});
  const lampGlowMat = createCelMat({colorHex: 0xfff3c4, shadowTintHex: 0xf4dca0, flatness: 0.94, emissiveBoost: 0.42});
  ctx.registerEmissiveLampMat(lampGlowMat, 0.35, 0.95);

  // ---- ARCHITECTURE GROUP ----
  const archGroup = new THREE.Group();
  archGroup.name = 'tatami_room_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'tatami_woven_floor';
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0);
  archGroup.add(floor);

  // Wooden engawa verandah extending outside North shoji opening
  addBox(archGroup, 5.4, 0.08, 1.3, woodMat, 1.45, -0.02, -halfD - 0.65, ink);

  // Ceiling with Japanese timber grid beams
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, 0);
  archGroup.add(ceiling);
  for (let bz = -halfD + 1.2; bz <= halfD - 1.2; bz += 2.2) {
    addBox(archGroup, W, 0.14, 0.18, woodMat, 0, H - 0.08, bz, ink);
  }
  for (let bx = -halfW + 1.6; bx <= halfW - 1.6; bx += 2.6) {
    addBox(archGroup, 0.14, 0.12, D, woodMat, bx, H - 0.07, 0, ink);
  }

  // North Wall: Left side solid around Tokonoma alcove, Right side wide Shoji opening (-0.65 .. +3.95)
  addBox(archGroup, 4.85, H, 0.22, wallMat, -2.98, H / 2, -halfD - 0.11, null);
  addBox(archGroup, 1.55, H, 0.22, wallMat, 4.62, H / 2, -halfD - 0.11, null);
  addBox(archGroup, 4.75, 1.05, 0.22, wallMat, 1.55, H - 0.525, -halfD - 0.11, null);
  // Decorative timber lintels & posts on North wall
  addBox(archGroup, W, 0.16, 0.18, woodMat, 0, H - 1.02, -halfD + 0.04, ink);
  addBox(archGroup, W, 0.12, 0.16, woodMat, 0, H - 0.08, -halfD + 0.04, ink);
  addBox(archGroup, 0.18, H, 0.22, woodMat, -halfW + 0.1, H / 2, -halfD + 0.05, ink);
  addBox(archGroup, 0.18, H, 0.22, woodMat, -0.78, H / 2, -halfD + 0.05, ink);
  addBox(archGroup, 0.18, H, 0.22, woodMat, 3.92, H / 2, -halfD + 0.05, ink);
  addBox(archGroup, 0.18, H, 0.22, woodMat, halfW - 0.1, H / 2, -halfD + 0.05, ink);

  // West, East, and South Walls with warm Japanese timber framing
  addBox(archGroup, 0.22, H, D, wallMat, -halfW - 0.11, H / 2, 0, null);
  addBox(archGroup, 0.22, H, D, wallMat, halfW + 0.11, H / 2, 0, null);
  addBox(archGroup, W, H, 0.22, wallMat, 0, H / 2, halfD + 0.11, null);

  for (const side of [-1, 1]) {
    const wx = side * (halfW - 0.04);
    addBox(archGroup, 0.14, 0.14, D, woodMat, wx, 0.08, 0, ink);
    addBox(archGroup, 0.14, 0.16, D, woodMat, wx, H - 1.02, 0, ink);
    for (const pz of [-2.4, 0, 2.4]) {
      addBox(archGroup, 0.16, H, 0.18, woodMat, wx, H / 2, pz, ink);
    }
  }
  addBox(archGroup, W, 0.14, 0.14, woodMat, 0, 0.08, halfD - 0.04, ink);
  addBox(archGroup, W, 0.16, 0.14, woodMat, 0, H - 1.02, halfD - 0.04, ink);
  for (const px of [-3.4, -1.1, 1.1, 3.4]) {
    addBox(archGroup, 0.18, H, 0.16, woodMat, px, H / 2, halfD - 0.04, ink);
  }

  // Woven central accent tea mat (sits safely >= 0.025 above floor)
  const centerMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.02, 2.15)), creamRugMat);
  centerMat.name = 'tatami_accent_mat';
  centerMat.position.set(0.05, 0.026, -0.35);
  archGroup.add(centerMat);
  addBox(archGroup, 3.28, 0.024, 0.08, tealMat, 0.05, 0.026, -1.44, ink);
  addBox(archGroup, 3.28, 0.024, 0.08, tealMat, 0.05, 0.026, 0.74, ink);

  // ---- TOKONOMA ALCOVE (LEFT NORTH WALL — MT. FUJI SCROLL & SAKURA VASE) ----
  const tokoGroup = new THREE.Group();
  tokoGroup.name = 'tatami_tokonoma_alcove';
  root.add(tokoGroup);
  // Alcove frame & raised dais
  addBox(tokoGroup, 2.85, 0.24, 0.85, woodMat, -3.25, 0.12, -halfD + 0.42, ink);
  addBox(tokoGroup, 2.7, 3.05, 0.08, tokoMat, -3.25, 1.75, -halfD + 0.05, null);
  addBox(tokoGroup, 0.16, 3.25, 0.82, woodMat, -4.64, 1.64, -halfD + 0.41, ink);
  addBox(tokoGroup, 0.16, 3.25, 0.82, woodMat, -1.86, 1.64, -halfD + 0.41, ink);
  addBox(tokoGroup, 2.95, 0.18, 0.84, woodMat, -3.25, 3.25, -halfD + 0.42, ink);

  // Kakejiku hanging scroll with kawaii smiling Mt. Fuji
  const scrollBorderMat = createCelMat({colorHex: 0xc2d8e4, shadowTintHex: 0xa2bccb, flatness: 0.88});
  const scrollArtMat = createCelMat({colorHex: 0xffffff, map: fujiTex, flatness: 0.94});
  addBox(tokoGroup, 1.06, 1.66, 0.03, scrollBorderMat, -3.55, 1.98, -halfD + 0.12, ink);
  addBox(tokoGroup, 0.92, 1.32, 0.036, scrollArtMat, -3.55, 1.98, -halfD + 0.13, ink);
  addCyl(tokoGroup, 0.035, 0.035, 1.18, 12, woodMat, -3.55, 2.81, -halfD + 0.14, ink).rotation.z = Math.PI / 2;
  addCyl(tokoGroup, 0.042, 0.042, 1.2, 12, woodMat, -3.55, 1.15, -halfD + 0.14, ink).rotation.z = Math.PI / 2;

  // Sculpted Sakura Ceramic Vase + Blossoming Cherry Branches
  const vaseMat = createCelMat({colorHex: 0xecc4b6, shadowTintHex: 0xcfa090, flatness: 0.82});
  addSphere(tokoGroup, 0.21, vaseMat, -2.55, 0.44, -halfD + 0.44, ink, [0.95, 1.15, 0.95]);
  addCyl(tokoGroup, 0.08, 0.11, 0.18, 12, vaseMat, -2.55, 0.66, -halfD + 0.44, ink);
  // Branches + sakura flowers
  const branchSpecs = [
    {x: -2.58, y: 0.92, z: -halfD + 0.44, rz: 0.26, h: 0.68},
    {x: -2.44, y: 0.96, z: -halfD + 0.46, rz: -0.34, h: 0.64},
    {x: -2.52, y: 1.06, z: -halfD + 0.42, rz: 0.05, h: 0.78},
  ];
  for (const br of branchSpecs) {
    const bMesh = addCyl(tokoGroup, 0.016, 0.022, br.h, 8, darkWoodMat, br.x, br.y, br.z, null);
    bMesh.rotation.z = br.rz;
  }
  const blossoms = [
    [-2.74, 1.18, -halfD + 0.45], [-2.62, 1.34, -halfD + 0.44], [-2.46, 1.42, -halfD + 0.43],
    [-2.28, 1.24, -halfD + 0.47], [-2.36, 1.08, -halfD + 0.48], [-2.68, 0.98, -halfD + 0.46],
    [-2.52, 1.16, -halfD + 0.48], [-2.22, 1.35, -halfD + 0.45],
  ];
  for (const [bx, by, bz] of blossoms) {
    addSphere(tokoGroup, 0.072, sakuraMat, bx, by, bz, ink);
    addSphere(tokoGroup, 0.026, goldMat, bx, by, bz + 0.055, null);
  }
  // Incense burner & decorative wooden box in tokonoma
  addCyl(tokoGroup, 0.09, 0.08, 0.09, 12, tealMat, -4.18, 0.29, -halfD + 0.48, ink);
  addBox(tokoGroup, 0.28, 0.14, 0.22, darkWoodMat, -3.12, 0.31, -halfD + 0.56, ink);

  // ---- SLIDING SHOJI DOORS & 3D BAMBOO ZEN GARDEN ----
  const shojiGroup = new THREE.Group();
  shojiGroup.name = 'tatami_shoji_and_garden';
  root.add(shojiGroup);

  const buildShojiPanel = (centerX: number) => {
    const panelW = 1.35;
    const panelH = 3.22;
    const pz = -halfD + 0.02;
    addBox(shojiGroup, panelW, panelH, 0.05, shojiPaperMat, centerX, panelH / 2 + 0.04, pz, null);
    // Solid lower kickboard
    addBox(shojiGroup, panelW, 0.68, 0.07, woodMat, centerX, 0.38, pz, ink);
    // Outer stile & rail frame
    addBox(shojiGroup, 0.08, panelH, 0.08, woodMat, centerX - panelW / 2 + 0.04, panelH / 2 + 0.04, pz, ink);
    addBox(shojiGroup, 0.08, panelH, 0.08, woodMat, centerX + panelW / 2 - 0.04, panelH / 2 + 0.04, pz, ink);
    addBox(shojiGroup, panelW, 0.08, 0.08, woodMat, centerX, panelH + 0.02, pz, ink);
    // Lattice mullions (kumiko)
    for (const mx of [-0.34, 0, 0.34]) {
      addBox(shojiGroup, 0.032, panelH - 0.72, 0.065, woodMat, centerX + mx, 1.98, pz, null);
    }
    for (let my = 1.04; my <= 2.95; my += 0.46) {
      addBox(shojiGroup, panelW - 0.12, 0.032, 0.065, woodMat, centerX, my, pz, null);
    }
  };
  // Open sliding shoji panels flanking the wide bamboo garden view
  buildShojiPanel(-0.08);
  buildShojiPanel(3.25);

  // Exterior 3D Bamboo Garden (visible through open shoji doors)
  const gardenWall = addBox(shojiGroup, 13.5, 2.35, 0.3, gardenWallMat, 1.4, 1.15, -halfD - 5.2, ink);
  gardenWall.name = 'tatami_garden_wall';
  addBox(shojiGroup, 13.8, 0.18, 0.46, stoneMat, 1.4, 2.38, -halfD - 5.2, ink);

  // Lush 3D Mint Bamboo Stalks with segmented joints & leaves
  const bambooPositions = [
    {x: -0.2, z: -halfD - 2.4, h: 4.5, r: 0.085},
    {x: 0.18, z: -halfD - 3.1, h: 4.2, r: 0.075},
    {x: 0.55, z: -halfD - 2.6, h: 4.7, r: 0.08},
    {x: 1.05, z: -halfD - 3.7, h: 3.9, r: 0.07},
    {x: 1.45, z: -halfD - 4.1, h: 4.3, r: 0.075},
    {x: 2.65, z: -halfD - 2.5, h: 4.6, r: 0.085},
    {x: 3.05, z: -halfD - 3.0, h: 4.4, r: 0.08},
    {x: 3.45, z: -halfD - 2.3, h: 4.8, r: 0.088},
  ];
  for (let i = 0; i < bambooPositions.length; i++) {
    const bp = bambooPositions[i];
    const bMat = i % 2 === 0 ? bambooMat : bambooLightMat;
    addCyl(shojiGroup, bp.r * 0.92, bp.r, bp.h, 10, bMat, bp.x, bp.h / 2 - 0.05, bp.z, 0x5c9e72);
    // Bamboo nodes (rings)
    for (let ny = 0.75; ny < bp.h - 0.4; ny += 0.78) {
      addCyl(shojiGroup, bp.r * 1.16, bp.r * 1.16, 0.045, 10, bambooLightMat, bp.x, ny, bp.z, 0x5c9e72);
    }
    // Soft canopy tuft
    addSphere(shojiGroup, 0.46, bambooLightMat, bp.x, bp.h - 0.4, bp.z, 0x5c9e72, [1.2, 0.75, 1.0]);
  }
  // Stepping stones leading from engawa into bamboo zen garden
  const stoneSpots = [
    [1.25, -halfD - 1.65, 0.42, 0.28],
    [1.72, -halfD - 2.25, 0.46, 0.3],
    [1.15, -halfD - 2.85, 0.44, 0.28],
    [1.82, -halfD - 3.4, 0.4, 0.26],
  ];
  for (const [sx, sz, rx, rz] of stoneSpots) {
    addCyl(shojiGroup, rx, rx * 1.04, 0.08, 14, stoneMat, sx, 0.01, sz, 0x7a8878).scale.set(1, 1, rz / rx);
  }
  // Sculpted Japanese Stone Toro Lantern (iconic detail from 2.5D plate!)
  const tx = 2.28;
  const tz = -halfD - 2.55;
  addBox(shojiGroup, 0.56, 0.14, 0.56, stoneMat, tx, 0.08, tz, 0x768276);
  addCyl(shojiGroup, 0.14, 0.19, 0.54, 8, stoneMat, tx, 0.42, tz, 0x768276);
  addBox(shojiGroup, 0.48, 0.1, 0.48, stoneMat, tx, 0.72, tz, 0x768276);
  addBox(shojiGroup, 0.34, 0.32, 0.34, lampGlowMat, tx, 0.92, tz, 0x768276);
  addCone(shojiGroup, 0.46, 0.32, 6, stoneMat, tx, 1.24, tz, 0x768276);
  addSphere(shojiGroup, 0.08, stoneMat, tx, 1.44, tz, 0x768276);
  // Mossy shrubs flanking stepping stones
  addSphere(shojiGroup, 0.58, bambooMat, 0.35, 0.34, -halfD - 2.2, 0x5a996e, [1.3, 0.72, 1.0]);
  addSphere(shojiGroup, 0.52, bambooLightMat, 0.95, 0.28, -halfD - 3.6, 0x5a996e, [1.25, 0.65, 1.0]);
  addSphere(shojiGroup, 0.55, bambooMat, 3.05, 0.32, -halfD - 2.1, 0x5a996e, [1.2, 0.7, 1.0]);

  // ---- CHABUDAI TEA TABLE, ZABUTON CUSHIONS & TEA CEREMONY PROPS (LEFT MID) ----
  const teaGroup = new THREE.Group();
  teaGroup.name = 'tatami_tea_ceremony_3d';
  root.add(teaGroup);

  const tableX = -2.45;
  const tableZ = -1.85;
  addSoftShadowDisc(teaGroup, tableX, tableZ, 1.05, 0.82);
  // Low wooden chabudai table
  addBox(teaGroup, 1.52, 0.08, 1.05, darkWoodMat, tableX, 0.42, tableZ, ink);
  for (const lx of [-0.62, 0.62]) {
    for (const lz of [-0.38, 0.38]) {
      addBox(teaGroup, 0.09, 0.39, 0.09, darkWoodMat, tableX + lx, 0.2, tableZ + lz, ink);
    }
  }
  // Serving tray + Kyusu iron teapot + 3 matcha cups + wagashi sweets plate + bamboo whisk + origami cranes!
  addBox(teaGroup, 0.76, 0.03, 0.52, woodMat, tableX - 0.14, 0.475, tableZ, ink);
  addSphere(teaGroup, 0.125, ironTeapotMat, tableX - 0.28, 0.58, tableZ - 0.05, ink, [1.1, 0.85, 1.1]);
  addCyl(teaGroup, 0.06, 0.06, 0.04, 10, ironTeapotMat, tableX - 0.28, 0.69, tableZ - 0.05, ink);
  addTorus(teaGroup, 0.11, 0.015, 8, 16, ironTeapotMat, tableX - 0.28, 0.71, tableZ - 0.05, null);
  const spout = addCyl(teaGroup, 0.02, 0.032, 0.14, 8, ironTeapotMat, tableX - 0.14, 0.6, tableZ - 0.05, ink);
  spout.rotation.z = -0.78;
  // 3 Matcha Tea Cups (yunomi)
  const cupSpots = [
    [tableX + 0.06, tableZ - 0.12],
    [tableX + 0.12, tableZ + 0.09],
    [tableX - 0.14, tableZ + 0.14],
  ];
  for (const [cx, cz] of cupSpots) {
    addCyl(teaGroup, 0.055, 0.046, 0.09, 12, whiteCeramicMat, cx, 0.535, cz, ink);
    addCyl(teaGroup, 0.048, 0.048, 0.015, 12, matchaMat, cx, 0.576, cz, null);
  }
  // Plate of colorful pastel Wagashi / Dango mochi sweets
  addCyl(teaGroup, 0.18, 0.15, 0.025, 16, tealMat, tableX + 0.44, 0.475, tableZ + 0.06, ink);
  addSphere(teaGroup, 0.052, sakuraMat, tableX + 0.38, 0.525, tableZ + 0.02, ink, [1.1, 0.8, 1.1]);
  addSphere(teaGroup, 0.052, whiteCeramicMat, tableX + 0.47, 0.525, tableZ + 0.06, ink, [1.1, 0.8, 1.1]);
  addSphere(teaGroup, 0.052, matchaMat, tableX + 0.42, 0.525, tableZ + 0.14, ink, [1.1, 0.8, 1.1]);
  // Cute wooden tea canister & origami paper crane
  addCyl(teaGroup, 0.06, 0.06, 0.14, 12, coralMat, tableX + 0.44, 0.53, tableZ - 0.24, ink);
  addCone(teaGroup, 0.06, 0.09, 4, goldMat, tableX - 0.54, 0.51, tableZ + 0.28, ink);
  addCone(teaGroup, 0.05, 0.08, 4, sakuraMat, tableX - 0.42, 0.5, tableZ + 0.34, ink);

  // 4 Plush Zabuton Floor Cushions around Chabudai
  const zabutons = [
    {x: tableX, z: tableZ - 0.82, mat: coralMat},
    {x: tableX - 1.05, z: tableZ, mat: tealMat},
    {x: tableX + 1.05, z: tableZ + 0.04, mat: goldMat},
    {x: tableX, z: tableZ + 0.82, mat: lilacMat},
  ];
  for (const zb of zabutons) {
    addBox(teaGroup, 0.68, 0.11, 0.68, zb.mat, zb.x, 0.065, zb.z, ink);
    addSphere(teaGroup, 0.045, whiteCeramicMat, zb.x, 0.12, zb.z, ink);
  }

  // ---- RIGHT-SIDE BONSAI STAND, ANDON PAPER FLOOR LAMP & MANEKI-NEKO ----
  const rightProps = new THREE.Group();
  rightProps.name = 'tatami_bonsai_and_lamp';
  root.add(rightProps);

  // Low teak display stand with sculpted 3D Japanese Pine Bonsai
  const bx = 3.05;
  const bz = -3.2;
  addSoftShadowDisc(rightProps, bx, bz, 0.65, 0.55);
  addBox(rightProps, 0.92, 0.48, 0.62, darkWoodMat, bx, 0.24, bz, ink);
  addBox(rightProps, 0.98, 0.06, 0.68, woodMat, bx, 0.5, bz, ink);
  // Ceramic bonsai pot + gnarled trunk + 4 sculpted pine pads
  addBox(rightProps, 0.48, 0.16, 0.34, tealMat, bx - 0.12, 0.61, bz, ink);
  addCyl(rightProps, 0.045, 0.07, 0.36, 10, darkWoodMat, bx - 0.14, 0.84, bz, ink).rotation.z = 0.24;
  addCyl(rightProps, 0.032, 0.045, 0.28, 10, darkWoodMat, bx - 0.02, 0.96, bz, ink).rotation.z = -0.45;
  addSphere(rightProps, 0.22, matchaMat, bx - 0.26, 1.06, bz, 0x5c8c48, [1.3, 0.62, 1.0]);
  addSphere(rightProps, 0.2, bambooMat, bx + 0.08, 1.12, bz, 0x5c8c48, [1.25, 0.58, 1.0]);
  addSphere(rightProps, 0.18, matchaMat, bx - 0.08, 1.24, bz - 0.05, 0x5c8c48, [1.2, 0.56, 1.0]);
  // Cute Lucky Maneki-Neko (beckoning cat) figurine beside bonsai!
  const nx = bx + 0.3;
  addSphere(rightProps, 0.1, whiteCeramicMat, nx, 0.63, bz + 0.08, ink, [0.95, 1.15, 0.95]);
  addSphere(rightProps, 0.085, whiteCeramicMat, nx, 0.78, bz + 0.08, ink);
  addCone(rightProps, 0.03, 0.06, 6, sakuraMat, nx - 0.05, 0.87, bz + 0.08, ink);
  addCone(rightProps, 0.03, 0.06, 6, sakuraMat, nx + 0.05, 0.87, bz + 0.08, ink);
  addCyl(rightProps, 0.065, 0.065, 0.03, 12, coralMat, nx, 0.71, bz + 0.08, ink);
  addSphere(rightProps, 0.035, goldMat, nx, 0.69, bz + 0.16, ink);

  // Tall glowing Shoji Andon Floor Lamp (Right East-North corner)
  const lx = 4.45;
  const lz = -3.05;
  addSoftShadowDisc(rightProps, lx, lz, 0.45, 0.45);
  addBox(rightProps, 0.56, 0.08, 0.56, darkWoodMat, lx, 0.04, lz, ink);
  addBox(rightProps, 0.44, 1.12, 0.44, lampGlowMat, lx, 0.66, lz, ink);
  for (const fx of [-0.23, 0.23]) {
    for (const fz of [-0.23, 0.23]) {
      addBox(rightProps, 0.05, 1.26, 0.05, darkWoodMat, lx + fx, 0.66, lz + fz, ink);
    }
  }
  addBox(rightProps, 0.54, 0.06, 0.54, darkWoodMat, lx, 1.28, lz, ink);
  // Decorative ceramic umbrella / katana scroll stand & tea basket along East wall
  addCyl(rightProps, 0.18, 0.15, 0.58, 14, tealMat, 4.72, 0.29, -0.8, ink);
  addCyl(rightProps, 0.035, 0.035, 0.95, 10, coralMat, 4.68, 0.56, -0.78, ink).rotation.z = 0.12;
  addCyl(rightProps, 0.035, 0.035, 0.88, 10, goldMat, 4.78, 0.52, -0.84, ink).rotation.z = -0.14;
  // Wicker floor basket with rolled pastel yukata / blankets
  addCyl(rightProps, 0.34, 0.28, 0.42, 16, woodMat, 4.62, 0.21, 0.85, ink);
  addCyl(rightProps, 0.09, 0.09, 0.46, 12, coralMat, 4.54, 0.42, 0.78, ink).rotation.z = 0.22;
  addCyl(rightProps, 0.09, 0.09, 0.46, 12, tealMat, 4.7, 0.42, 0.9, ink).rotation.z = -0.18;

  // ---- WEST WALL TANSU STEPPED TEA CHEST & CERAMIC COLLECTION ----
  const westGroup = new THREE.Group();
  westGroup.name = 'tatami_tansu_cabinet';
  root.add(westGroup);
  addSoftShadowDisc(westGroup, -4.65, -0.2, 0.65, 1.75);
  // Stepped Japanese Tansu chest (3 tiers)
  addBox(westGroup, 0.72, 0.62, 2.55, darkWoodMat, -4.72, 0.31, -0.2, ink);
  addBox(westGroup, 0.72, 0.62, 1.72, darkWoodMat, -4.72, 0.93, -0.62, ink);
  addBox(westGroup, 0.72, 0.58, 0.88, darkWoodMat, -4.72, 1.53, -1.04, ink);
  // Drawer fronts & brass pulls
  for (const dz of [-1.04, -0.2, 0.64]) {
    addBox(westGroup, 0.04, 0.44, 0.72, woodMat, -4.35, 0.32, dz, ink);
    addBox(westGroup, 0.05, 0.05, 0.14, goldMat, -4.32, 0.32, dz, ink);
  }
  for (const dz of [-1.04, -0.2]) {
    addBox(westGroup, 0.04, 0.44, 0.72, woodMat, -4.35, 0.94, dz, ink);
    addBox(westGroup, 0.05, 0.05, 0.14, goldMat, -4.32, 0.94, dz, ink);
  }
  // Abundant ceramic tea jars, daruma doll, fan & stacked wooden bento boxes on Tansu steps!
  addSphere(westGroup, 0.16, coralMat, -4.72, 1.98, -1.04, ink); // Daruma doll!
  addSphere(westGroup, 0.09, whiteCeramicMat, -4.61, 2.02, -1.04, ink, [0.4, 0.65, 0.85]);
  addCyl(westGroup, 0.11, 0.14, 0.28, 12, tealMat, -4.72, 1.38, -0.18, ink);
  addCyl(westGroup, 0.09, 0.11, 0.22, 12, whiteCeramicMat, -4.72, 1.35, 0.08, ink);
  addBox(westGroup, 0.32, 0.12, 0.32, coralMat, -4.72, 0.68, 0.66, ink);
  addBox(westGroup, 0.28, 0.12, 0.28, goldMat, -4.72, 0.8, 0.66, ink);
  // Decorative folding paper fan on West wall
  addCyl(westGroup, 0.56, 0.08, 0.04, 12, sakuraMat, -5.28, 2.45, 0.4, ink).rotation.z = Math.PI / 2;

  // ---- SOUTH WALL ZONE (BALIK POV: BYOBU FOLDING SCREEN, FUTON STACK & PAPER LANTERNS) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'tatami_south_byobu_zone';
  root.add(southGroup);

  // 4-panel Painted Sakura Byobu Folding Screen
  const byobuMat = createCelMat({colorHex: 0xffffff, map: byobuTex, flatness: 0.88});
  const panelAngles = [0.22, -0.22, 0.22, -0.22];
  for (let p = 0; p < 4; p++) {
    const px = -1.65 + p * 0.78;
    const pz = halfD - 0.85 + (p % 2 === 0 ? 0.08 : -0.08);
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.rotation.y = panelAngles[p];
    addBox(pg, 0.78, 1.88, 0.06, darkWoodMat, 0, 0.94, 0, ink);
    addBox(pg, 0.68, 1.72, 0.072, byobuMat, 0, 0.94, 0, null);
    southGroup.add(pg);
  }
  // Folded pastel futon bedding stack + pillows (right South corner)
  addSoftShadowDisc(southGroup, 2.65, halfD - 1.05, 0.95, 0.7);
  addBox(southGroup, 1.38, 0.26, 0.92, whiteCeramicMat, 2.65, 0.14, halfD - 1.05, ink);
  addBox(southGroup, 1.32, 0.24, 0.88, sakuraMat, 2.65, 0.39, halfD - 1.05, ink);
  addBox(southGroup, 1.24, 0.22, 0.82, tealMat, 2.65, 0.62, halfD - 1.05, ink);
  addBox(southGroup, 0.56, 0.16, 0.36, goldMat, 2.45, 0.81, halfD - 1.05, ink);
  addBox(southGroup, 0.48, 0.15, 0.34, lilacMat, 3.0, 0.8, halfD - 1.05, ink);

  // Hanging Japanese Paper Lantern (Chochin) ceiling centerpiece
  const lampGroup = new THREE.Group();
  lampGroup.name = 'tatami_paper_lantern';
  root.add(lampGroup);
  addCyl(lampGroup, 0.018, 0.018, 0.75, 8, darkWoodMat, 0, H - 0.38, -0.35, null);
  addSphere(lampGroup, 0.38, lampGlowMat, 0, H - 0.98, -0.35, ink, [1.18, 0.88, 1.18]);
  addCyl(lampGroup, 0.16, 0.16, 0.06, 12, darkWoodMat, 0, H - 0.64, -0.35, ink);
  addCyl(lampGroup, 0.15, 0.15, 0.06, 12, darkWoodMat, 0, H - 1.32, -0.35, ink);
  // Twin smaller lantern accents near South corners
  for (const sx of [-3.4, 3.4]) {
    addCyl(lampGroup, 0.014, 0.014, 0.55, 8, darkWoodMat, sx, H - 0.28, halfD - 1.35, null);
    addSphere(lampGroup, 0.22, lampGlowMat, sx, H - 0.74, halfD - 1.35, ink, [1.0, 1.15, 1.0]);
  }

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. RUMAH NENEK JOGLO (`house_grandma`)
// ============================================================================

export const FULL3D_JOGLO_25D_PALETTE = {
  teakWarm: 0xe6a662,
  teakDark: 0xc27e42,
  tegelTerracotta: 0xdca07c,
  tegelHighlight: 0xf4cfa6,
  wallCream: 0xfef8e6,
  shutterMint: 0x99deb6,
  shutterShadow: 0x76be96,
  batikBrown: 0xa66b3c,
  batikGold: 0xf4c86a,
  batikCoral: 0xeb8c72,
  fernGreen: 0x86c874,
  brassGold: 0xf4cf68,
  inkSepia: 0x8a512a,
} as const;

export function computeFull3DJogloBounds(floorY: number): Full3DRoomBounds {
  const width = 11.2;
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
    defaultRadius: 4.12,
    minDistance: 1.5,
    maxDistance: 4.32,
    targetY: floorY + 1.28,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DJogloFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'joglo_soko_pillar_nw', minX: -2.0, maxX: -1.3, minZ: -2.7, maxZ: -1.95},
    {id: 'joglo_soko_pillar_ne', minX: 1.3, maxX: 2.0, minZ: -2.7, maxZ: -1.95},
    {id: 'joglo_dipan_batik_west', minX: -4.75, maxX: -2.4, minZ: -2.85, maxZ: -1.05},
    {id: 'joglo_fern_and_guci_east', minX: 2.35, maxX: 4.65, minZ: -4.4, maxZ: -2.2},
    {id: 'joglo_tea_table_east', minX: 2.25, maxX: 3.95, minZ: -1.65, maxZ: -0.25},
    {id: 'joglo_south_bufet_and_chair', minX: -3.8, maxX: 3.8, minZ: 2.65, maxZ: 4.7},
  ];
}

function createTegelFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dda17c';
    ctx.fillRect(0, 0, W, H);
    const tile = 128;
    const rand = mulberry32(6613);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const delta = (rand() - 0.5) * 14;
        ctx.fillStyle = `rgb(${Math.round(221 + delta)}, ${Math.round(161 + delta * 0.85)}, ${Math.round(124 + delta * 0.7)})`;
        ctx.fillRect(c * tile + 3, r * tile + 3, tile - 6, tile - 6);
        // Subtle antique tegel corner rosette sheen
        ctx.fillStyle = 'rgba(255, 240, 214, 0.16)';
        ctx.fillRect(c * tile + 14, r * tile + 14, tile - 28, tile - 28);
      }
    }
    ctx.strokeStyle = '#b97e58';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * tile, 0);
      ctx.lineTo(i * tile, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * tile);
      ctx.lineTo(W, i * tile);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.5, repeatY: 3.0, anisotropy});
}

function createJogloRafterTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d79658';
    ctx.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? '#e3a567' : '#d29052';
      ctx.fillRect(x, 0, 30, H);
      ctx.fillStyle = '#9a5e32';
      ctx.fillRect(x + 29, 0, 3, H);
    }
    ctx.strokeStyle = 'rgba(138, 81, 42, 0.35)';
    ctx.lineWidth = 3;
    for (let y = 64; y < H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 2, anisotropy});
}

function createBotanicalFrameTexture(anisotropy: number, flowerHex: string, accentHex: string): THREE.CanvasTexture {
  const W = 192;
  const H = 240;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff9ea';
    ctx.fillRect(0, 0, W, H);
    // Stem & leaves
    ctx.strokeStyle = '#6da664';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(96, 204);
    ctx.quadraticCurveTo(92, 140, 98, 92);
    ctx.stroke();
    ctx.fillStyle = '#8cc97c';
    ctx.beginPath();
    ctx.ellipse(68, 152, 22, 10, -0.5, 0, Math.PI * 2);
    ctx.ellipse(124, 144, 22, 10, 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Blooming petals
    const centers = [[96, 84], [74, 104], [118, 104]];
    for (const [cx, cy] of centers) {
      ctx.fillStyle = flowerHex;
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createBatikPatternTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d48d56';
    ctx.fillRect(0, 0, W, H);
    // Classic Kawung & Parang pastel storybook batik motifs
    for (let y = 16; y < H; y += 32) {
      for (let x = 16; x < W; x += 32) {
        ctx.fillStyle = '#f8d684';
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8c5228';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#eb8c72';
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 1, anisotropy});
}

export function buildFull3DJogloHouse(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DJogloBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_JOGLO_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_house_grandma', floorY, [-3.8, 3.8, -3.5, 1.5], [0, 3.3, 0]);
  const {root, addBox, addCyl, addSphere, addCone, addTorus, addSoftShadowDisc, createCelMat, trackGeo, trackTex} = ctx;

  // Sunny green yard & picket fence visible through mint krepyak shutters
  ctx.buildSkyAndBackyard({
    seed: 5517,
    fenceNorthZ: -9.8,
    fenceWestX: -8.6,
    treePositions: [
      {x: -7.4, z: -2.2, scale: 1.08},
      {x: -7.4, z: 2.2, scale: 1.0},
      {x: 7.4, z: -2.0, scale: 1.1},
      {x: 7.4, z: 2.4, scale: 1.04},
      {x: 0.4, z: -8.8, scale: 1.15},
    ],
  });

  // Materials
  const tegelTex = trackTex(createTegelFloorTexture(maxAnisotropy));
  const rafterTex = trackTex(createJogloRafterTexture(maxAnisotropy));
  const batikTex = trackTex(createBatikPatternTexture(maxAnisotropy));
  const flowerArt1 = trackTex(createBotanicalFrameTexture(maxAnisotropy, '#ef9686', '#fbe088'));
  const flowerArt2 = trackTex(createBotanicalFrameTexture(maxAnisotropy, '#f6c278', '#e67c68'));

  const floorMat = createCelMat({colorHex: 0xffffff, map: tegelTex, shadowTintHex: 0xc28662, flatness: 0.85, sunPool: true});
  const wallMat = createCelMat({colorHex: P.wallCream, shadowTintHex: 0xe6dac0, flatness: 0.85});
  const teakMat = createCelMat({colorHex: P.teakWarm, shadowTintHex: P.teakDark, flatness: 0.78});
  const teakDarkMat = createCelMat({colorHex: P.teakDark, shadowTintHex: 0x9b5c2c, flatness: 0.74});
  const rafterMat = createCelMat({colorHex: 0xffffff, map: rafterTex, shadowTintHex: 0xb87640, flatness: 0.8});
  const shutterMat = createCelMat({colorHex: P.shutterMint, shadowTintHex: P.shutterShadow, flatness: 0.82});
  const batikMat = createCelMat({colorHex: 0xffffff, map: batikTex, shadowTintHex: 0xb27042, flatness: 0.82});
  const batikCoralMat = createCelMat({colorHex: P.batikCoral, shadowTintHex: 0xcc6b52, flatness: 0.82});
  const goldMat = createCelMat({colorHex: P.brassGold, shadowTintHex: 0xd2a848, flatness: 0.8});
  const fernMat = createCelMat({colorHex: P.fernGreen, shadowTintHex: 0x62a454, flatness: 0.82});
  const creamCeramicMat = createCelMat({colorHex: 0xfff7e8, shadowTintHex: 0xe2d4ba, flatness: 0.84});
  const blirikGreenMat = createCelMat({colorHex: 0x6ba87c, shadowTintHex: 0x4f8460, flatness: 0.8});
  const pandanMat = createCelMat({colorHex: 0xebd7a6, shadowTintHex: 0xd0b984, flatness: 0.88});
  const lampGlowMat = createCelMat({colorHex: 0xfff2ba, shadowTintHex: 0xf4d68c, flatness: 0.94, emissiveBoost: 0.45});
  ctx.registerEmissiveLampMat(lampGlowMat, 0.35, 0.98);

  // ---- JOGLO ARCHITECTURE & ICONIC TUMPANG SARI ROOF ----
  const archGroup = new THREE.Group();
  archGroup.name = 'joglo_teak_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'joglo_tegel_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Woven Pandan Mat (Tikar Pandan) on center-front floor (sits >= 0.024 above floor)
  const tikar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.022, 2.2)), pandanMat);
  tikar.name = 'joglo_tikar_pandan';
  tikar.position.set(0, 0.026, -0.35);
  archGroup.add(tikar);
  addBox(archGroup, 3.48, 0.025, 0.08, batikCoralMat, 0, 0.026, -1.46, ink);
  addBox(archGroup, 3.48, 0.025, 0.08, batikCoralMat, 0, 0.026, 0.76, ink);

  // Sloped Joglo Wooden Ceiling & Cupola (sealed flush to all 4 walls!)
  const roofTop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W + 1.2, D + 1.2)), rafterMat);
  roofTop.rotation.x = Math.PI / 2;
  roofTop.position.set(0, H, 0);
  archGroup.add(roofTop);

  // Wide sloped perimeter eaves (4 angled ceiling skirts descending cleanly to wall beams at y=3.55!)
  const eaveN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + 0.6, 0.16, 3.2)), rafterMat);
  eaveN.position.set(0, H - 0.56, -halfD + 1.35);
  eaveN.rotation.x = 0.36;
  archGroup.add(eaveN);
  const eaveS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + 0.6, 0.16, 3.2)), rafterMat);
  eaveS.position.set(0, H - 0.56, halfD - 1.35);
  eaveS.rotation.x = -0.36;
  archGroup.add(eaveS);
  const eaveW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.16, D + 0.6)), rafterMat);
  eaveW.position.set(-halfW + 1.35, H - 0.56, 0);
  eaveW.rotation.z = -0.36;
  archGroup.add(eaveW);
  const eaveE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.16, D + 0.6)), rafterMat);
  eaveE.position.set(halfW - 1.35, H - 0.56, 0);
  eaveE.rotation.z = 0.36;
  archGroup.add(eaveE);

  // North & South Walls extended all the way to roof height (zero sky gaps above beams!)
  addBox(archGroup, W + 0.5, H + 0.2, 0.22, wallMat, 0, (H + 0.2) / 2, -halfD - 0.11, null);
  addBox(archGroup, W + 0.5, H + 0.2, 0.22, wallMat, 0, (H + 0.2) / 2, halfD + 0.11, null);
  // Perimeter top teak beams & baseboards
  addBox(archGroup, W, 0.22, 0.22, teakMat, 0, 3.55, -halfD + 0.04, ink);
  addBox(archGroup, W, 0.16, 0.14, teakMat, 0, 0.08, -halfD + 0.04, ink);
  addBox(archGroup, W, 0.22, 0.22, teakMat, 0, 3.55, halfD - 0.04, ink);
  addBox(archGroup, W, 0.16, 0.14, teakMat, 0, 0.08, halfD - 0.04, ink);
  for (const px of [-halfW + 0.12, -1.65, 1.65, halfW - 0.12]) {
    addBox(archGroup, 0.2, 3.6, 0.2, teakMat, px, 1.8, -halfD + 0.05, ink);
    addBox(archGroup, 0.2, 3.6, 0.2, teakMat, px, 1.8, halfD - 0.05, ink);
  }

  // ---- ICONIC SOKO GURU PILLARS & CARVED TUMPANG SARI BEAMS ----
  const sokoGroup = new THREE.Group();
  sokoGroup.name = 'joglo_soko_guru_pillars';
  root.add(sokoGroup);

  const pillarCoords = [
    [-1.65, -2.35],
    [1.65, -2.35],
    [-1.65, 3.85],
    [1.65, 3.85],
  ];
  for (const [px, pz] of pillarCoords) {
    // Tapered stone-and-teak umpak base
    addCyl(sokoGroup, 0.22, 0.28, 0.28, 4, teakDarkMat, px, 0.14, pz, ink).rotation.y = Math.PI / 4;
    // Tall teak soko guru pillar
    addBox(sokoGroup, 0.28, 3.72, 0.28, teakMat, px, 2.08, pz, ink);
    // Decorative carved corner brackets (konsol)
    addBox(sokoGroup, 0.44, 0.26, 0.18, teakDarkMat, px + (px < 0 ? 0.24 : -0.24), 3.38, pz, ink);
  }
  // Stepped Tumpang Sari overlapping beams crowning the 4 Soko Guru pillars
  addBox(sokoGroup, 3.85, 0.24, 0.3, teakMat, 0, 3.68, -2.35, ink);
  addBox(sokoGroup, 4.1, 0.22, 0.34, teakDarkMat, 0, 3.94, -2.35, ink);
  addBox(sokoGroup, 3.85, 0.24, 0.3, teakMat, 0, 3.68, 3.85, ink);
  addBox(sokoGroup, 0.28, 0.24, 6.4, teakMat, -1.65, 3.68, 0.75, ink);
  addBox(sokoGroup, 0.28, 0.24, 6.4, teakMat, 1.65, 3.68, 0.75, ink);
  // Central carved wooden medallion on the front crossbeam
  addBox(sokoGroup, 0.74, 0.3, 0.34, teakDarkMat, 0, 3.94, -2.35, ink);
  addSphere(sokoGroup, 0.1, goldMat, 0, 3.94, -2.16, ink);

  // Brass Javanese Lampu Robyong Chandelier hanging from cupola
  addCyl(sokoGroup, 0.02, 0.02, 1.0, 8, goldMat, 0, H - 0.5, 0.1, null);
  addTorus(sokoGroup, 0.36, 0.032, 8, 20, goldMat, 0, H - 1.05, 0.1, ink).rotation.x = Math.PI / 2;
  addSphere(sokoGroup, 0.22, lampGlowMat, 0, H - 1.12, 0.1, ink, [1.0, 0.85, 1.0]);
  for (let a = 0; a < 4; a++) {
    const ang = (a / 4) * Math.PI * 2;
    addSphere(sokoGroup, 0.095, lampGlowMat, Math.cos(ang) * 0.36, H - 1.02, 0.1 + Math.sin(ang) * 0.36, ink);
  }

  // ---- CENTRAL CARVED TEAK GEBYOK DOOR & BOTANICAL ARTWORKS (NORTH WALL) ----
  const northGroup = new THREE.Group();
  northGroup.name = 'joglo_gebyok_door_and_art';
  root.add(northGroup);

  // Central carved teak door
  addBox(northGroup, 1.66, 2.86, 0.16, teakDarkMat, 0, 1.43, -halfD + 0.04, ink);
  addBox(northGroup, 1.4, 2.38, 0.12, teakMat, 0, 1.2, -halfD + 0.08, ink);
  addBox(northGroup, 1.06, 0.92, 0.08, teakDarkMat, 0, 1.72, -halfD + 0.12, ink);
  addBox(northGroup, 1.06, 0.72, 0.08, teakDarkMat, 0, 0.68, -halfD + 0.12, ink);
  // Carved floral lintel above door
  addBox(northGroup, 1.44, 0.28, 0.14, teakMat, 0, 2.6, -halfD + 0.11, ink);
  addSphere(northGroup, 0.055, goldMat, 0.52, 1.16, -halfD + 0.18, ink);

  // Framed Botanical Floral Artworks flanking the central door (matching 2.5D plate!)
  const artMat1 = createCelMat({colorHex: 0xffffff, map: flowerArt1, flatness: 0.92});
  const artMat2 = createCelMat({colorHex: 0xffffff, map: flowerArt2, flatness: 0.92});
  const frames = [
    {x: -3.2, y: 2.15, w: 0.72, h: 0.92, mat: artMat1},
    {x: -2.4, y: 2.35, w: 0.56, h: 0.72, mat: artMat2},
    {x: -2.45, y: 1.56, w: 0.58, h: 0.68, mat: artMat1},
    {x: 2.55, y: 2.18, w: 0.64, h: 0.82, mat: artMat2},
    {x: 3.35, y: 2.28, w: 0.62, h: 0.78, mat: artMat1},
  ];
  for (const fr of frames) {
    addBox(northGroup, fr.w + 0.1, fr.h + 0.1, 0.05, teakMat, fr.x, fr.y, -halfD + 0.04, ink);
    addBox(northGroup, fr.w, fr.h, 0.06, fr.mat, fr.x, fr.y, -halfD + 0.05, null);
  }

  // ---- EAST & WEST WALLS WITH MINT LOUVERED KREPYAK SHUTTERS ----
  const shutterGroup = new THREE.Group();
  shutterGroup.name = 'joglo_krepyak_shutters';
  root.add(shutterGroup);

  for (const side of [-1, 1]) {
    const wx = side * halfW;
    // Wall pillars framing two wide tall openings per side + full-height upper header sealing to ceiling
    addBox(shutterGroup, 0.22, H + 0.2, 1.3, wallMat, wx + side * 0.11, (H + 0.2) / 2, -halfD + 0.65, null);
    addBox(shutterGroup, 0.22, H + 0.2, 1.25, wallMat, wx + side * 0.11, (H + 0.2) / 2, -0.35, null);
    addBox(shutterGroup, 0.22, H + 0.2, 2.3, wallMat, wx + side * 0.11, (H + 0.2) / 2, halfD - 1.15, null);
    addBox(shutterGroup, 0.22, 1.35, D + 0.4, wallMat, wx + side * 0.11, H - 0.55, 0, null);
    addBox(shutterGroup, 0.22, 0.22, D, teakMat, wx - side * 0.04, 3.55, 0, ink);
    // Upper transoms above windows
    addBox(shutterGroup, 0.2, 0.78, 2.7, teakMat, wx, 3.22, -2.4, ink);
    addBox(shutterGroup, 0.2, 0.78, 2.3, teakMat, wx, 3.22, 1.45, ink);
    // Wooden railing balustrade on rear window opening
    addBox(shutterGroup, 0.18, 0.12, 2.55, teakMat, wx, 1.05, -2.4, ink);
    for (let bz = -3.4; bz <= -1.4; bz += 0.32) {
      addBox(shutterGroup, 0.07, 0.96, 0.07, teakMat, wx, 0.52, bz, ink);
    }
    // Open Mint-Green Louvered Krepyak Shutter Doors (iconic signature of Rumah Nenek!)
    const buildShutterLeaf = (zPos: number, h: number, yCenter: number, swingAngle: number) => {
      const leaf = new THREE.Group();
      leaf.position.set(wx - side * 0.12, yCenter, zPos);
      leaf.rotation.y = swingAngle;
      addBox(leaf, 0.07, h, 0.82, shutterMat, 0, 0, 0.41, ink);
      // Louvered slats
      for (let sy = -h / 2 + 0.22; sy <= h / 2 - 0.18; sy += 0.16) {
        addBox(leaf, 0.09, 0.04, 0.64, shutterMat, 0, sy, 0.41, ink);
      }
      shutterGroup.add(leaf);
    };
    buildShutterLeaf(-3.45, 1.75, 1.92, side * 0.62);
    buildShutterLeaf(0.45, 2.65, 1.38, side * 0.48);
  }

  // ---- ABUNDANT JAVANESE HOME ACCESSORIES (DIPAN BATIK, FERN, TEA TABLE, BIRDCAGE, BUFET) ----
  const propsGroup = new THREE.Group();
  propsGroup.name = 'joglo_traditional_furniture_3d';
  root.add(propsGroup);

  // 1. Potted Tropical Fern on Wooden Plant Stand (North-East corner, exact plate match!)
  const fx = 3.25;
  const fz = -3.65;
  addSoftShadowDisc(propsGroup, fx, fz, 0.52, 0.52);
  for (const [lx, lz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) {
    addCyl(propsGroup, 0.032, 0.032, 0.54, 8, teakMat, fx + lx, 0.27, fz + lz, ink);
  }
  addCyl(propsGroup, 0.28, 0.21, 0.36, 14, creamCeramicMat, fx, 0.56, fz, ink);
  // 10 Sculpted radiating fern fronds
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const frond = addSphere(propsGroup, 0.18, fernMat, fx + Math.cos(ang) * 0.32, 0.94 + (i % 2) * 0.14, fz + Math.sin(ang) * 0.32, 0x4d8442, [1.55, 0.32, 0.65]);
    frond.rotation.y = -ang;
    frond.rotation.z = -0.38;
  }
  addSphere(propsGroup, 0.22, fernMat, fx, 0.92, fz, 0x4d8442);

  // Tall Porcelain Guci Ceramic Vase with Hibiscus Flowers beside fern
  addSphere(propsGroup, 0.24, creamCeramicMat, 4.18, 0.42, -3.55, ink, [0.92, 1.35, 0.92]);
  addCyl(propsGroup, 0.12, 0.15, 0.22, 12, blirikGreenMat, 4.18, 0.78, -3.55, ink);
  addSphere(propsGroup, 0.14, batikCoralMat, 4.18, 1.06, -3.55, ink);
  addSphere(propsGroup, 0.11, goldMat, 4.02, 0.98, -3.45, ink);
  addSphere(propsGroup, 0.11, fernMat, 4.32, 0.96, -3.5, ink);

  // 2. Carved Teak Dipan Batik Daybed with Bolsters & Batik Pillows (West mid-back, visible in Depan!)
  const dx = -3.45;
  const dz = -1.95;
  addSoftShadowDisc(propsGroup, dx, dz, 1.25, 0.85);
  // Carved wooden frame & 4 legs
  addBox(propsGroup, 2.05, 0.24, 1.08, teakMat, dx, 0.36, dz, ink);
  for (const lx of [-0.92, 0.92]) {
    for (const lz of [-0.46, 0.46]) {
      addBox(propsGroup, 0.11, 0.36, 0.11, teakDarkMat, dx + lx, 0.18, dz + lz, ink);
    }
  }
  // Curved backrest & armrests
  addBox(propsGroup, 2.05, 0.68, 0.12, teakDarkMat, dx, 0.78, dz - 0.48, ink);
  addBox(propsGroup, 0.12, 0.46, 1.06, teakMat, dx - 0.97, 0.64, dz, ink);
  addBox(propsGroup, 0.12, 0.46, 1.06, teakMat, dx + 0.97, 0.64, dz, ink);
  // Plush batik mattress + 2 guling bolsters + 2 throw pillows
  addBox(propsGroup, 1.84, 0.2, 0.94, batikMat, dx, 0.56, dz + 0.04, ink);
  addCyl(propsGroup, 0.12, 0.12, 0.68, 12, batikCoralMat, dx - 0.76, 0.76, dz + 0.02, ink).rotation.x = Math.PI / 2;
  addCyl(propsGroup, 0.12, 0.12, 0.68, 12, batikCoralMat, dx + 0.76, 0.76, dz + 0.02, ink).rotation.x = Math.PI / 2;
  addBox(propsGroup, 0.44, 0.36, 0.18, goldMat, dx - 0.26, 0.82, dz - 0.26, ink);
  addBox(propsGroup, 0.44, 0.36, 0.18, shutterMat, dx + 0.26, 0.82, dz - 0.26, ink);

  // 3. Round Teak Coffee Table with Teko Blirik, Cups, Toples Nastar & Pisang Goreng (East mid!)
  const tx = 3.1;
  const tz = -0.95;
  addSoftShadowDisc(propsGroup, tx, tz, 0.82, 0.82);
  addCyl(propsGroup, 0.68, 0.66, 0.08, 20, teakMat, tx, 0.62, tz, ink);
  addCyl(propsGroup, 0.1, 0.16, 0.58, 12, teakDarkMat, tx, 0.31, tz, ink);
  addCyl(propsGroup, 0.36, 0.4, 0.07, 16, teakDarkMat, tx, 0.04, tz, ink);
  // Lace doily + Enamel Teko Blirik teapot
  addCyl(propsGroup, 0.32, 0.32, 0.014, 16, creamCeramicMat, tx, 0.668, tz, ink);
  addCyl(propsGroup, 0.11, 0.13, 0.22, 12, blirikGreenMat, tx - 0.14, 0.78, tz - 0.06, ink);
  addSphere(propsGroup, 0.095, blirikGreenMat, tx - 0.14, 0.9, tz - 0.06, ink);
  addTorus(propsGroup, 0.08, 0.016, 8, 14, blirikGreenMat, tx - 0.26, 0.8, tz - 0.06, null);
  // 2 Enamel Tea Cups
  addCyl(propsGroup, 0.055, 0.048, 0.09, 10, creamCeramicMat, tx + 0.16, 0.71, tz + 0.16, ink);
  addCyl(propsGroup, 0.055, 0.048, 0.09, 10, creamCeramicMat, tx - 0.04, 0.71, tz + 0.26, ink);
  // Glass Toples Nastar cookie jar (golden cookies inside!)
  addCyl(propsGroup, 0.11, 0.11, 0.22, 12, goldMat, tx + 0.24, 0.77, tz - 0.14, ink);
  addCyl(propsGroup, 0.12, 0.12, 0.04, 12, batikCoralMat, tx + 0.24, 0.89, tz - 0.14, ink);
  // Plate of Pisang Goreng / Kue Tradisional
  addCyl(propsGroup, 0.17, 0.14, 0.03, 14, creamCeramicMat, tx + 0.06, 0.68, tz - 0.28, ink);
  addSphere(propsGroup, 0.055, goldMat, tx + 0.02, 0.72, tz - 0.26, ink, [1.4, 0.7, 0.8]);
  addSphere(propsGroup, 0.055, goldMat, tx + 0.11, 0.72, tz - 0.3, ink, [1.4, 0.7, 0.8]);
  addSphere(propsGroup, 0.05, fernMat, tx + 0.06, 0.72, tz - 0.2, ink, [1.1, 0.75, 1.1]); // Klepon!

  // Hanging Bamboo Sangkar Burung (Javanese Birdcage) with Cute Pastel Bird!
  const cx = -3.85;
  const cz = -3.35;
  addCyl(propsGroup, 0.014, 0.014, 1.15, 8, goldMat, cx, 3.42, cz, null);
  addCyl(propsGroup, 0.34, 0.34, 0.07, 16, teakMat, cx, 2.24, cz, ink);
  addCone(propsGroup, 0.36, 0.36, 14, teakMat, cx, 2.86, cz, ink);
  for (let b = 0; b < 10; b++) {
    const ang = (b / 10) * Math.PI * 2;
    addCyl(propsGroup, 0.012, 0.012, 0.56, 6, teakDarkMat, cx + Math.cos(ang) * 0.31, 2.52, cz + Math.sin(ang) * 0.31, null);
  }
  // Cute yellow songbird perched inside!
  addSphere(propsGroup, 0.085, goldMat, cx, 2.48, cz, ink, [1.2, 0.9, 0.9]);
  addSphere(propsGroup, 0.06, goldMat, cx + 0.08, 2.56, cz, ink);
  addCone(propsGroup, 0.022, 0.05, 6, batikCoralMat, cx + 0.14, 2.56, cz, null).rotation.z = -Math.PI / 2;

  // ---- SOUTH WALL ZONE (BALIK POV: BUFET KACA JATI, VINTAGE RADIO, CLOCK & ROCKING CHAIR) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'joglo_south_bufet_zone';
  root.add(southGroup);

  // Antique Teak Glass Display Cabinet (Bufet Jati) packed with Grandma's visible treasures!
  const bx = -0.3;
  const bz = halfD - 0.62;
  addSoftShadowDisc(southGroup, bx, bz, 1.35, 0.55);
  // Lower closed teak sideboard with carved doors & brass knobs
  addBox(southGroup, 2.25, 0.85, 0.72, teakDarkMat, bx, 0.425, bz, ink);
  for (const dx of [-0.72, 0, 0.72]) {
    addBox(southGroup, 0.62, 0.62, 0.05, teakMat, bx + dx, 0.44, bz - 0.36, ink);
    addSphere(southGroup, 0.032, goldMat, bx + dx + 0.2, 0.44, bz - 0.4, ink);
  }
  // Upper open-front display hutch (solid back panel on +Z side, open shelves facing -Z toward camera!)
  addBox(southGroup, 2.16, 1.16, 0.08, teakMat, bx, 1.43, bz + 0.3, ink);
  addBox(southGroup, 2.16, 0.08, 0.56, teakDarkMat, bx, 1.98, bz + 0.04, ink);
  addBox(southGroup, 0.1, 1.14, 0.56, teakMat, bx - 1.03, 1.43, bz + 0.04, ink);
  addBox(southGroup, 0.1, 1.14, 0.56, teakMat, bx + 1.03, 1.43, bz + 0.04, ink);
  addBox(southGroup, 1.98, 0.05, 0.5, teakMat, bx, 1.39, bz + 0.04, ink);
  // Top shelf items (clearly visible from Balik POV!)
  addCyl(southGroup, 0.11, 0.08, 0.2, 12, creamCeramicMat, bx - 0.68, 1.52, bz - 0.02, ink);
  addCyl(southGroup, 0.11, 0.08, 0.2, 12, shutterMat, bx - 0.36, 1.52, bz - 0.02, ink);
  addSphere(southGroup, 0.14, batikCoralMat, bx + 0.02, 1.54, bz - 0.02, ink);
  addCyl(southGroup, 0.1, 0.1, 0.24, 12, goldMat, bx + 0.42, 1.54, bz - 0.02, ink);
  addCyl(southGroup, 0.12, 0.12, 0.16, 12, blirikGreenMat, bx + 0.74, 1.5, bz - 0.02, ink);
  // Lower shelf items: vintage wooden radio, stacked ceramic plates & batik biscuit tin
  addBox(southGroup, 0.48, 0.3, 0.26, teakDarkMat, bx - 0.54, 1.0, bz - 0.02, ink);
  addBox(southGroup, 0.28, 0.16, 0.04, goldMat, bx - 0.6, 1.02, bz - 0.16, ink);
  for (let p = 0; p < 4; p++) {
    addCyl(southGroup, 0.16, 0.14, 0.04, 14, creamCeramicMat, bx + 0.18, 0.88 + p * 0.045, bz - 0.02, ink);
  }
  addBox(southGroup, 0.36, 0.24, 0.26, batikCoralMat, bx + 0.68, 0.98, bz - 0.02, ink);

  // Antique Pendulum Wall Clock above Bufet
  addBox(southGroup, 0.46, 0.88, 0.14, teakDarkMat, bx, 2.66, halfD - 0.14, ink);
  addCyl(southGroup, 0.16, 0.16, 0.04, 18, creamCeramicMat, bx, 2.86, halfD - 0.22, ink).rotation.x = Math.PI / 2;
  addCyl(southGroup, 0.06, 0.06, 0.04, 12, goldMat, bx, 2.42, halfD - 0.21, ink).rotation.x = Math.PI / 2;

  // Grandma's Cozy Teak Rocking Chair (Kursi Goyang) on South-East side
  const rx = 2.85;
  const rz = halfD - 1.35;
  addSoftShadowDisc(southGroup, rx, rz, 0.65, 0.65);
  addBox(southGroup, 0.84, 0.12, 0.8, teakMat, rx, 0.52, rz, ink);
  addBox(southGroup, 0.84, 0.86, 0.1, teakDarkMat, rx, 0.98, rz + 0.36, ink);
  addBox(southGroup, 0.72, 0.14, 0.72, batikMat, rx, 0.64, rz - 0.02, ink);
  for (const ax of [-0.38, 0.38]) {
    addBox(southGroup, 0.08, 0.46, 0.08, teakDarkMat, rx + ax, 0.28, rz - 0.3, ink);
    addBox(southGroup, 0.08, 0.46, 0.08, teakDarkMat, rx + ax, 0.28, rz + 0.3, ink);
    addBox(southGroup, 0.09, 0.08, 1.15, teakDarkMat, rx + ax, 0.06, rz, ink);
    addBox(southGroup, 0.09, 0.08, 0.78, teakMat, rx + ax, 0.82, rz, ink);
  }
  // Knitting basket with colorful yarn balls beside rocking chair!
  addCyl(southGroup, 0.26, 0.2, 0.32, 14, pandanMat, 3.68, 0.16, halfD - 1.25, ink);
  addSphere(southGroup, 0.1, batikCoralMat, 3.62, 0.34, halfD - 1.28, ink);
  addSphere(southGroup, 0.095, shutterMat, 3.74, 0.34, halfD - 1.18, ink);
  addSphere(southGroup, 0.09, goldMat, 3.68, 0.41, halfD - 1.24, ink);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 3. VILA TROPIS TAMAN (`house_villa_bali`)
// ============================================================================

export const FULL3D_VILLA_BALI_25D_PALETTE = {
  limestoneCream: 0xfbf4df,
  tileIvory: 0xf7ecd2,
  sandstoneCarve: 0xf0d2a4,
  teakStair: 0xe6aa66,
  poolTurquoise: 0x6cd8e8,
  monsteraGreen: 0x86c874,
  palmGreen: 0x74be74,
  frangipaniPink: 0xf698a4,
  frangipaniYellow: 0xfbe288,
  terracottaPot: 0xea9a7a,
  rattanWarm: 0xdca066,
  cushionTeal: 0x78ccc6,
  cushionCoral: 0xf49c84,
  inkSepia: 0x98643c,
} as const;

export function computeFull3DVillaBaliBounds(floorY: number): Full3DRoomBounds {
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
    defaultRadius: 4.05,
    minDistance: 1.5,
    maxDistance: 4.22,
    targetY: floorY + 1.26,
    cameraY: floorY + 1.46,
  };
}

export function getFull3DVillaBaliFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'villa_monstera_nw', minX: -4.4, maxX: -2.9, minZ: -4.5, maxZ: -3.1},
    {id: 'villa_teak_staircase_east', minX: 3.15, maxX: 5.5, minZ: -4.4, maxZ: 2.2},
    {id: 'villa_rattan_daybed_west', minX: -4.85, maxX: -2.4, minZ: -2.35, maxZ: -0.45},
    {id: 'villa_tropical_table_west', minX: -3.2, maxX: -1.75, minZ: -0.2, maxZ: 1.05},
    {id: 'villa_south_console_and_board', minX: -3.8, maxX: 3.8, minZ: 2.55, maxZ: 4.6},
  ];
}

function createLimestoneFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f7ecd2';
    ctx.fillRect(0, 0, W, H);
    const tile = 128;
    const rand = mulberry32(3197);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const d = (rand() - 0.5) * 10;
        ctx.fillStyle = `rgb(${Math.round(247 + d)}, ${Math.round(236 + d)}, ${Math.round(210 + d)})`;
        ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
      }
    }
    ctx.strokeStyle = '#d8c29e';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * tile, 0);
      ctx.lineTo(i * tile, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * tile);
      ctx.lineTo(W, i * tile);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3, repeatY: 2.6, anisotropy});
}

function createVillaPoolWaterTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#6cd8e8';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 4;
    const rand = mulberry32(4821);
    for (let i = 0; i < 48; i++) {
      const rx = rand() * W;
      const ry = rand() * H;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 18 + rand() * 24, 6 + rand() * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 1, anisotropy});
}

function createSandstoneCarvingTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f0d2a4';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c89b66';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, W - 24, H - 24);
    // Balinese floral lotus relief motif
    ctx.beginPath();
    ctx.arc(128, 128, 56, 0, Math.PI * 2);
    ctx.stroke();
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(ang) * 34, 128 + Math.sin(ang) * 34, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

export function buildFull3DVillaBali(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DVillaBaliBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_VILLA_BALI_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_house_villa_bali', floorY, [-4.2, 2.8, -3.6, 1.4], [0, 3.3, 0]);
  const {root, addBox, addCyl, addSphere, addCone, addTorus, addSoftShadowDisc, createCelMat, trackGeo, trackMat, trackTex} = ctx;

  // Sky dome & lush tropical palm garden (custom pool + garden wall, no default white fence)
  ctx.buildSkyAndBackyard({
    seed: 6411,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -7.8, z: -7.4, scale: 1.15},
      {x: 7.4, z: -7.2, scale: 1.2},
      {x: -0.4, z: 9.2, scale: 1.05},
    ],
  });

  // Materials
  const floorTex = trackTex(createLimestoneFloorTexture(maxAnisotropy));
  const poolTex = trackTex(createVillaPoolWaterTexture(maxAnisotropy));
  const carveTex = trackTex(createSandstoneCarvingTexture(maxAnisotropy));
  const glassSheenTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xe2cca8, flatness: 0.86, sunPool: true});
  const wallMat = createCelMat({colorHex: P.limestoneCream, shadowTintHex: 0xe6d8bc, flatness: 0.86});
  const sandstoneMat = createCelMat({colorHex: P.sandstoneCarve, shadowTintHex: 0xd4b080, flatness: 0.8});
  const carveMat = createCelMat({colorHex: 0xffffff, map: carveTex, shadowTintHex: 0xd2ac78, flatness: 0.82});
  const teakMat = createCelMat({colorHex: P.teakStair, shadowTintHex: 0xc68646, flatness: 0.78});
  const rattanMat = createCelMat({colorHex: P.rattanWarm, shadowTintHex: 0xb87e46, flatness: 0.8});
  const poolWaterMat = createCelMat({colorHex: 0xffffff, map: poolTex, shadowTintHex: 0x4eb8cc, flatness: 0.9, isOutdoor: true});
  const monsteraMat = createCelMat({colorHex: P.monsteraGreen, shadowTintHex: 0x62a454, flatness: 0.82});
  const palmMat = createCelMat({colorHex: P.palmGreen, shadowTintHex: 0x529654, flatness: 0.82, isOutdoor: true});
  const frangiPinkMat = createCelMat({colorHex: P.frangipaniPink, shadowTintHex: 0xd67482, flatness: 0.86, isOutdoor: true});
  const frangiYellowMat = createCelMat({colorHex: P.frangipaniYellow, shadowTintHex: 0xdec064, flatness: 0.88, isOutdoor: true});
  const potMat = createCelMat({colorHex: P.terracottaPot, shadowTintHex: 0xc9785a, flatness: 0.82});
  const tealMat = createCelMat({colorHex: P.cushionTeal, shadowTintHex: 0x5aa8a2, flatness: 0.84});
  const coralMat = createCelMat({colorHex: P.cushionCoral, shadowTintHex: 0xd67862, flatness: 0.84});
  const whiteFrameMat = createCelMat({colorHex: 0xfffcf4, shadowTintHex: 0xe4dcc8, flatness: 0.88});
  const seagrassMat = createCelMat({colorHex: 0xead4a6, shadowTintHex: 0xcfb684, flatness: 0.88});
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassSheenTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  const lampGlowMat = createCelMat({colorHex: 0xfff2c0, shadowTintHex: 0xf4d68c, flatness: 0.94, emissiveBoost: 0.45});
  ctx.registerEmissiveLampMat(lampGlowMat, 0.35, 0.95);

  // ---- VILLA ARCHITECTURE: TWIN BALINESE ARCHES & FRENCH PATIO DOORS ----
  const archGroup = new THREE.Group();
  archGroup.name = 'villa_bali_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'villa_limestone_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Round woven seagrass rug (sits safely >= 0.025 above floor)
  const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 0.024, 28)), seagrassMat);
  rug.name = 'villa_seagrass_rug';
  rug.position.set(-0.2, 0.026, -0.2);
  archGroup.add(rug);
  addTorus(archGroup, 1.75, 0.026, 8, 32, tealMat, -0.2, 0.03, -0.2, null).rotation.x = Math.PI / 2;

  // Ceiling with exposed wooden Villa beams
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), wallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, 0);
  archGroup.add(ceiling);
  addBox(archGroup, W, 0.24, 0.26, teakMat, 0, H - 0.12, -1.6, ink);
  addBox(archGroup, W, 0.24, 0.26, teakMat, 0, H - 0.12, 1.8, ink);
  addBox(archGroup, 0.24, 0.22, D, teakMat, 0, H - 0.12, 0, ink);

  // Woven Rattan Dome Pendant Lamp hanging from center beam (exact match to 2.5D plate!)
  const lampGroup = new THREE.Group();
  lampGroup.name = 'villa_rattan_pendant';
  root.add(lampGroup);
  addCyl(lampGroup, 0.024, 0.024, 0.82, 8, teakMat, 0, H - 0.52, -1.6, ink);
  const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), rattanMat);
  dome.position.set(0, H - 1.16, -1.6);
  lampGroup.add(dome);
  addTorus(lampGroup, 0.45, 0.028, 8, 22, teakMat, 0, H - 1.15, -1.6, ink).rotation.x = Math.PI / 2;
  addSphere(lampGroup, 0.11, lampGlowMat, 0, H - 1.06, -1.6, null);

  // North Wall with TWIN BALINESE OGEE-ARCHED DOORWAYS (openings at x=-1.45 & x=+1.45, width 2.15 each)
  addBox(archGroup, 3.05, H, 0.28, wallMat, -4.08, H / 2, -halfD - 0.14, null);
  addBox(archGroup, 0.78, H, 0.28, wallMat, 0, H / 2, -halfD - 0.14, null);
  addBox(archGroup, 3.05, H, 0.28, wallMat, 4.08, H / 2, -halfD - 0.14, null);
  addBox(archGroup, W, 1.35, 0.28, wallMat, 0, H - 0.675, -halfD - 0.14, null);
  // Carved sandstone wainscot panels on North wall flanking the arches
  addBox(archGroup, 2.75, 1.15, 0.08, carveMat, -4.05, 0.58, -halfD + 0.04, ink);
  addBox(archGroup, 2.75, 1.15, 0.08, carveMat, 4.05, 0.58, -halfD + 0.04, ink);

  // Build twin sculpted Balinese arched limestone portals
  const buildBalineseArch = (cx: number) => {
    const portal = new THREE.Group();
    portal.position.set(cx, 0, -halfD);
    // Pilaster jambs & bases
    for (const side of [-1, 1]) {
      addBox(portal, 0.26, 2.35, 0.36, sandstoneMat, side * 1.08, 1.175, 0, ink);
      addBox(portal, 0.34, 0.18, 0.42, sandstoneMat, side * 1.08, 0.09, 0, ink);
      addBox(portal, 0.34, 0.14, 0.42, sandstoneMat, side * 1.08, 2.32, 0, ink);
    }
    // Semicircular carved limestone arch crown + pointed Balinese ogee finial
    const archRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.08, 0.15, 10, 24, Math.PI)),
      sandstoneMat,
    );
    archRing.position.set(0, 2.32, 0);
    portal.add(archRing);
    ctx.addInkEdges(archRing, ink, 30, 0.6);
    // Pointed finial crown at apex
    addCone(portal, 0.22, 0.38, 6, sandstoneMat, 0, 3.55, 0.02, ink);
    archGroup.add(portal);
  };
  buildBalineseArch(-1.45);
  buildBalineseArch(1.45);

  // West Wall: Wide White French Glass Sliding Patio Doors opening onto pool & palm garden!
  addBox(archGroup, 0.24, H, 2.2, wallMat, -halfW - 0.12, H / 2, -halfD + 1.1, null);
  addBox(archGroup, 0.24, H, 2.6, wallMat, -halfW - 0.12, H / 2, halfD - 1.3, null);
  addBox(archGroup, 0.24, 1.05, 5.2, wallMat, -halfW - 0.12, H - 0.525, -0.2, null);
  // White patio door frames + glass panes + handles
  for (const dz of [-1.4, 0.95]) {
    addBox(archGroup, 0.14, 3.4, 0.14, whiteFrameMat, -halfW + 0.02, 1.7, dz - 1.1, ink);
    addBox(archGroup, 0.14, 3.4, 0.14, whiteFrameMat, -halfW + 0.02, 1.7, dz + 1.1, ink);
    addBox(archGroup, 0.14, 0.16, 2.34, whiteFrameMat, -halfW + 0.02, 3.32, dz, ink);
    addBox(archGroup, 0.14, 0.16, 2.34, whiteFrameMat, -halfW + 0.02, 0.08, dz, ink);
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.08, 3.08)), glassMat);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(-halfW + 0.02, 1.7, dz);
    archGroup.add(pane);
  }
  addBox(archGroup, 0.06, 0.28, 0.06, whiteFrameMat, -halfW + 0.12, 1.55, -0.35, ink);
  addBox(archGroup, 0.06, 0.28, 0.06, whiteFrameMat, -halfW + 0.12, 1.55, -0.1, ink);

  // East & South Walls
  addBox(archGroup, 0.24, H, D, wallMat, halfW + 0.12, H / 2, 0, null);
  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, W, 1.15, 0.08, carveMat, 0, 0.58, halfD - 0.04, ink);

  // ---- GRAND HONEY-TEAK STAIRCASE (EAST WALL — GROUNDED SOLID PANELING & SLOPED HANDRAIL!) ----
  const stairGroup = new THREE.Group();
  stairGroup.name = 'villa_teak_staircase_3d';
  root.add(stairGroup);
  const steps = 11;
  for (let s = 0; s < steps; s++) {
    const topY = 0.24 + s * 0.26;
    const sz = 1.65 - s * 0.44;
    // Solid full-height stair riser block grounded flush to y=0 (zero floating stair blocks!)
    addBox(stairGroup, 1.78, topY, 0.46, teakMat, halfW - 0.94, topY / 2, sz, ink);
    // Warm overhanging stair tread nose
    addBox(stairGroup, 1.84, 0.06, 0.5, sandstoneMat, halfW - 0.94, topY + 0.01, sz + 0.02, ink);
  }
  // Solid enclosed upper landing deck & pillar support
  addBox(stairGroup, 1.88, 3.12, 1.48, teakMat, halfW - 0.96, 1.56, -3.55, ink);
  // Decorative carved inset wainscot panels on the solid under-stair side wall!
  addBox(stairGroup, 0.06, 0.88, 1.35, sandstoneMat, halfW - 1.85, 0.58, -0.35, ink);
  addBox(stairGroup, 0.06, 1.45, 1.35, sandstoneMat, halfW - 1.85, 0.95, -2.15, ink);
  // Smooth continuous sloped teak balustrade wall & rounded handrail cap!
  const railSpan = 5.45;
  const railSlope = Math.atan2(steps * 0.26, steps * 0.44); // ~0.534 rad
  const sideGuard = addBox(stairGroup, 0.14, 0.96, railSpan, teakMat, halfW - 1.82, 2.02, -0.58, ink);
  sideGuard.rotation.x = railSlope;
  const handrailCap = addBox(stairGroup, 0.2, 0.1, railSpan + 0.16, sandstoneMat, halfW - 1.82, 2.52, -0.58, ink);
  handrailCap.rotation.x = railSlope;
  // Grounded front newel post with carved finial
  addBox(stairGroup, 0.24, 1.32, 0.24, teakMat, halfW - 1.82, 0.66, 1.88, ink);
  addSphere(stairGroup, 0.14, sandstoneMat, halfW - 1.82, 1.38, 1.88, ink);

  // ---- EXTERIOR COURTYARD POOL, FRANGIPANI TREES & PALMS (VISIBLE THROUGH BOTH ARCHES & PATIO DOORS!) ----
  const poolGarden = new THREE.Group();
  poolGarden.name = 'villa_pool_and_frangipani_garden';
  root.add(poolGarden);

  // Sunlit stone pool deck wrapping North & West exterior
  addBox(poolGarden, 20.0, 0.12, 6.8, floorMat, 0, -0.05, -halfD - 3.4, ink);
  addBox(poolGarden, 6.2, 0.12, 14.0, floorMat, -halfW - 3.1, -0.05, 0, ink);
  // Sparkling turquoise courtyard pool visible right through both arches AND West glass doors!
  const poolSurface = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.6, 0.06, 2.75)), poolWaterMat);
  poolSurface.name = 'villa_courtyard_pool_water';
  poolSurface.position.set(-0.6, 0.01, -halfD - 1.95);
  poolGarden.add(poolSurface);
  addBox(poolGarden, 14.0, 0.14, 0.24, sandstoneMat, -0.6, 0.04, -halfD - 0.55, ink);
  addBox(poolGarden, 14.0, 0.14, 0.24, sandstoneMat, -0.6, 0.04, -halfD - 3.35, ink);
  // Floating pastel coral ring floatie, turquoise beach ball & floating kamboja blossoms in the pool!
  addTorus(poolGarden, 0.42, 0.14, 10, 22, coralMat, -1.45, 0.1, -halfD - 1.95, ink).rotation.x = Math.PI / 2;
  addSphere(poolGarden, 0.22, frangiYellowMat, 1.45, 0.16, -halfD - 1.85, ink);
  for (const [fx, fz] of [[0.9, -halfD - 1.7], [1.8, -halfD - 2.2], [-2.5, -halfD - 1.5], [1.1, -halfD - 2.4]]) {
    addSphere(poolGarden, 0.085, frangiPinkMat, fx, 0.06, fz, null, [1.2, 0.45, 1.2]);
  }
  // Tropical garden perimeter limestone wall (pushed back so palms & frangipani trees stand vividly in front!)
  addBox(poolGarden, 22.0, 2.3, 0.3, wallMat, 0, 1.15, -halfD - 7.6, ink);
  addBox(poolGarden, 0.3, 2.3, 16.0, wallMat, -halfW - 6.4, 1.15, 0, ink);

  // Lush 3D Frangipani (Kamboja) Trees loaded with pink & cream-yellow blossoms right behind BOTH arches!
  const buildFrangipaniTree = (tx: number, tz: number, scale: number) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    addCyl(tg, 0.14 * scale, 0.22 * scale, 1.85 * scale, 10, teakMat, 0, 0.92 * scale, 0, ink);
    addSphere(tg, 1.18 * scale, palmMat, 0, 2.15 * scale, 0, 0x4e8c4e, [1.25, 0.92, 1.0]);
    addSphere(tg, 0.88 * scale, monsteraMat, -0.78 * scale, 1.9 * scale, 0.25 * scale, 0x4e8c4e);
    addSphere(tg, 0.85 * scale, palmMat, 0.76 * scale, 1.95 * scale, -0.15 * scale, 0x4e8c4e);
    const bloomOffsets = [
      [-0.72, 2.2, 0.78], [-0.25, 2.52, 0.92], [0.35, 2.38, 0.85], [0.85, 2.08, 0.75],
      [-0.5, 1.78, 0.86], [0.1, 1.98, 0.96], [0.65, 2.58, 0.68], [-0.95, 2.02, 0.58],
    ];
    for (let i = 0; i < bloomOffsets.length; i++) {
      const [bx, by, bz] = bloomOffsets[i];
      const fMat = i % 2 === 0 ? frangiPinkMat : frangiYellowMat;
      addSphere(tg, 0.18 * scale, fMat, bx * scale, by * scale, bz * scale, ink);
      addSphere(tg, 0.072 * scale, frangiYellowMat, bx * scale, by * scale, (bz + 0.14) * scale, null);
    }
    poolGarden.add(tg);
  };
  buildFrangipaniTree(-1.8, -halfD - 4.25, 1.08);
  buildFrangipaniTree(1.25, -halfD - 4.35, 1.04);
  buildFrangipaniTree(3.9, -halfD - 4.5, 1.0);
  buildFrangipaniTree(-4.4, -halfD - 4.4, 0.98);

  // Lush tropical hibiscus shrubs right along the far pool edge
  for (const [bx, bz] of [[-2.9, -halfD - 3.85], [-0.2, -halfD - 3.95], [2.4, -halfD - 3.85], [4.8, -halfD - 3.9]]) {
    addSphere(poolGarden, 0.68, monsteraMat, bx, 0.45, bz, 0x4a8646, [1.35, 0.85, 1.0]);
    addSphere(poolGarden, 0.13, frangiPinkMat, bx - 0.22, 0.76, bz + 0.35, ink);
    addSphere(poolGarden, 0.12, frangiYellowMat, bx + 0.24, 0.72, bz + 0.32, ink);
  }

  // Swaying Tropical Palm Trees visible behind arches and West patio doors
  const buildPalmTree = (px: number, pz: number, h: number) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    addCyl(pg, 0.12, 0.2, h, 10, rattanMat, 0, h / 2, 0, ink);
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const frond = addSphere(pg, 0.32, palmMat, Math.cos(ang) * 0.85, h - 0.05, Math.sin(ang) * 0.85, 0x488a4a, [2.15, 0.22, 0.78]);
      frond.rotation.y = -ang;
      frond.rotation.z = -0.35;
    }
    addSphere(pg, 0.12, teakMat, 0.14, h - 0.22, 0.12, ink);
    addSphere(pg, 0.12, teakMat, -0.14, h - 0.24, 0.08, ink);
    poolGarden.add(pg);
  };
  buildPalmTree(2.45, -halfD - 5.1, 3.85);
  buildPalmTree(-3.45, -halfD - 5.2, 3.65);
  buildPalmTree(5.2, -halfD - 5.0, 3.7);
  buildPalmTree(-halfW - 3.6, -1.6, 3.55);
  buildPalmTree(-halfW - 3.8, 1.8, 3.4);

  // ---- ABUNDANT TROPICAL VILLA 3D FURNITURE & ACCESSORIES ----
  const propsGroup = new THREE.Group();
  propsGroup.name = 'villa_tropical_accessories_3d';
  root.add(propsGroup);

  // Helper: Potted Sculpted Monstera Plant (matching the iconic pots in the 2.5D plate!)
  const addMonsteraPot = (mx: number, mz: number, scale = 1.0) => {
    addSoftShadowDisc(propsGroup, mx, mz, 0.42 * scale, 0.42 * scale);
    addCyl(propsGroup, 0.3 * scale, 0.22 * scale, 0.46 * scale, 14, potMat, mx, 0.23 * scale, mz, ink);
    addCyl(propsGroup, 0.33 * scale, 0.31 * scale, 0.07 * scale, 14, potMat, mx, 0.45 * scale, mz, ink);
    const leaves = [
      [-0.3, 0.96, 0.18, 0.35, -0.4],
      [0.3, 1.02, 0.16, -0.35, 0.38],
      [-0.18, 1.24, -0.14, 0.22, -0.18],
      [0.24, 1.22, -0.16, -0.25, 0.22],
      [0.02, 1.06, 0.32, 0.45, 0.05],
    ];
    for (const [lx, ly, lz, rx, rz] of leaves) {
      const stem = addCyl(propsGroup, 0.018, 0.022, 0.56 * scale, 6, monsteraMat, mx + lx * 0.45 * scale, (ly - 0.26) * scale, mz + lz * 0.45 * scale, null);
      stem.rotation.z = rz;
      const leaf = addSphere(propsGroup, 0.24 * scale, monsteraMat, mx + lx * scale, ly * scale, mz + lz * scale, 0x4c8848, [1.05, 0.16, 1.2]);
      leaf.rotation.x = rx;
      leaf.rotation.z = rz;
    }
  };
  addMonsteraPot(-3.55, -3.75, 1.08);
  addMonsteraPot(4.65, 2.35, 1.04);
  addMonsteraPot(2.95, -3.75, 0.92);

  // 1. Plush Balinese Rattan Daybed with Teal/Coral Cushions & Throw Blanket (West mid-back, visible in Depan!)
  const dbx = -3.65;
  const dbz = -1.4;
  addSoftShadowDisc(propsGroup, dbx, dbz, 1.15, 0.95);
  addBox(propsGroup, 1.25, 0.34, 1.88, rattanMat, dbx, 0.28, dbz, ink);
  for (const lx of [-0.52, 0.52]) {
    for (const lz of [-0.82, 0.82]) {
      addCyl(propsGroup, 0.055, 0.045, 0.22, 8, teakMat, dbx + lx, 0.11, dbz + lz, ink);
    }
  }
  addBox(propsGroup, 0.12, 0.62, 1.88, rattanMat, dbx - 0.58, 0.68, dbz, ink);
  addBox(propsGroup, 1.16, 0.22, 1.78, whiteFrameMat, dbx + 0.04, 0.54, dbz, ink);
  // Colorful tropical pillows & folded teal resort throw
  addBox(propsGroup, 0.22, 0.42, 0.52, tealMat, dbx - 0.36, 0.82, dbz - 0.44, ink);
  addBox(propsGroup, 0.22, 0.42, 0.52, coralMat, dbx - 0.36, 0.82, dbz + 0.12, ink);
  addBox(propsGroup, 0.2, 0.38, 0.46, frangiYellowMat, dbx - 0.34, 0.8, dbz + 0.62, ink);
  addBox(propsGroup, 1.22, 0.08, 0.54, tealMat, dbx + 0.06, 0.67, dbz + 0.58, ink);

  // 2. Round Teak Resort Coffee Table with Fresh Young Coconuts, Tropical Fruit Bowl & Kamboja Dish!
  const tbx = -2.42;
  const tbz = 0.42;
  addSoftShadowDisc(propsGroup, tbx, tbz, 0.65, 0.65);
  addCyl(propsGroup, 0.54, 0.52, 0.07, 18, teakMat, tbx, 0.46, tbz, ink);
  for (let l = 0; l < 3; l++) {
    const ang = (l / 3) * Math.PI * 2;
    addCyl(propsGroup, 0.038, 0.032, 0.44, 8, rattanMat, tbx + Math.cos(ang) * 0.32, 0.22, tbz + Math.sin(ang) * 0.32, ink);
  }
  // 2 Young Green Coconut Drinks (Es Kelapa Muda) with pastel straws!
  for (const [cx, cz, strawMat] of [
    [tbx - 0.2, tbz - 0.12, coralMat],
    [tbx + 0.02, tbz + 0.2, frangiYellowMat],
  ] as Array<[number, number, THREE.Material]>) {
    addSphere(propsGroup, 0.105, monsteraMat, cx, 0.58, cz, ink);
    addCyl(propsGroup, 0.07, 0.07, 0.03, 12, whiteFrameMat, cx, 0.68, cz, ink);
    const straw = addCyl(propsGroup, 0.012, 0.012, 0.24, 6, strawMat, cx + 0.03, 0.76, cz, null);
    straw.rotation.z = -0.32;
  }
  // Carved Wooden Fruit Bowl with Mango, Dragonfruit & Pineapple!
  addCyl(propsGroup, 0.2, 0.12, 0.1, 14, teakMat, tbx + 0.2, 0.54, tbz - 0.1, ink);
  addSphere(propsGroup, 0.075, frangiYellowMat, tbx + 0.14, 0.62, tbz - 0.06, ink, [1.25, 0.85, 0.9]);
  addSphere(propsGroup, 0.072, frangiPinkMat, tbx + 0.25, 0.62, tbz - 0.14, ink);
  addSphere(propsGroup, 0.08, coralMat, tbx + 0.18, 0.66, tbz - 0.16, ink, [0.9, 1.2, 0.9]);
  addCone(propsGroup, 0.045, 0.09, 6, palmMat, tbx + 0.18, 0.78, tbz - 0.16, null);

  // 3. Woven Rattan Lounge Pouf & Lantern near East Staircase
  addSoftShadowDisc(propsGroup, 2.55, 0.95, 0.45, 0.45);
  addCyl(propsGroup, 0.38, 0.34, 0.34, 16, rattanMat, 2.55, 0.18, 0.95, ink);
  addCyl(propsGroup, 0.34, 0.34, 0.08, 16, tealMat, 2.55, 0.38, 0.95, ink);
  // Floor bamboo lantern with glowing candle
  addCyl(propsGroup, 0.16, 0.18, 0.46, 12, rattanMat, 2.95, 0.23, -2.55, ink);
  addCyl(propsGroup, 0.08, 0.08, 0.24, 10, lampGlowMat, 2.95, 0.24, -2.55, null);

  // ---- SOUTH WALL ZONE (BALIK POV: BALINESE TEAK CONSOLE, CERAMICS, TOWEL BASKET & SURFBOARD) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'villa_south_resort_zone';
  root.add(southGroup);

  // Carved Balinese Teak Credenza Console with Vases, Scented Candles & Framed Island Art
  const sx = -0.35;
  const sz = halfD - 0.68;
  addSoftShadowDisc(southGroup, sx, sz, 1.35, 0.52);
  addBox(southGroup, 2.3, 0.82, 0.66, teakMat, sx, 0.48, sz, ink);
  for (const lx of [-1.02, 1.02]) {
    addBox(southGroup, 0.1, 0.18, 0.56, rattanMat, sx + lx, 0.09, sz, ink);
  }
  // Carved rattan door panels
  for (const dx of [-0.72, 0, 0.72]) {
    addBox(southGroup, 0.62, 0.64, 0.05, rattanMat, sx + dx, 0.48, sz - 0.33, ink);
    addSphere(southGroup, 0.035, sandstoneMat, sx + dx, 0.48, sz - 0.38, ink);
  }
  // Abundant resort tabletop decor: ceramic vases, scented candles, reed diffuser, stacked art books
  addSphere(southGroup, 0.18, tealMat, sx - 0.78, 1.08, sz, ink, [0.9, 1.25, 0.9]);
  addCyl(southGroup, 0.08, 0.1, 0.18, 12, tealMat, sx - 0.78, 1.32, sz, ink);
  addBox(southGroup, 0.42, 0.08, 0.32, coralMat, sx - 0.1, 0.93, sz, ink);
  addBox(southGroup, 0.38, 0.08, 0.28, whiteFrameMat, sx - 0.1, 1.01, sz, ink);
  addCyl(southGroup, 0.075, 0.075, 0.18, 12, lampGlowMat, sx + 0.42, 0.98, sz + 0.06, ink);
  addCyl(southGroup, 0.06, 0.06, 0.12, 12, lampGlowMat, sx + 0.58, 0.95, sz - 0.04, ink);
  addCyl(southGroup, 0.14, 0.11, 0.22, 12, potMat, sx + 0.86, 1.0, sz, ink);
  addSphere(southGroup, 0.15, monsteraMat, sx + 0.86, 1.22, sz, 0x4c8848);

  // Round Woven Rattan Wall Mirror above Console
  addCyl(southGroup, 0.68, 0.68, 0.06, 22, rattanMat, sx, 2.28, halfD - 0.14, ink).rotation.x = Math.PI / 2;
  addCyl(southGroup, 0.54, 0.54, 0.07, 22, createCelMat({colorHex: 0xdff4fa, flatness: 0.94}), sx, 2.28, halfD - 0.15, ink).rotation.x = Math.PI / 2;

  // Woven Resort Towel Basket with Rolled Pastel Beach Towels (South-West)
  addSoftShadowDisc(southGroup, -2.95, halfD - 0.95, 0.48, 0.48);
  addCyl(southGroup, 0.38, 0.3, 0.52, 16, rattanMat, -2.95, 0.26, halfD - 0.95, ink);
  addCyl(southGroup, 0.1, 0.1, 0.56, 12, tealMat, -3.04, 0.5, halfD - 0.98, ink).rotation.z = 0.2;
  addCyl(southGroup, 0.1, 0.1, 0.56, 12, coralMat, -2.84, 0.5, halfD - 0.9, ink).rotation.z = -0.18;
  addCyl(southGroup, 0.1, 0.1, 0.54, 12, frangiYellowMat, -2.95, 0.52, halfD - 0.85, ink).rotation.x = 0.22;

  // Tropical Surfboard leaning against South-East wall
  const boardGroup = new THREE.Group();
  boardGroup.position.set(2.55, 1.15, halfD - 0.45);
  boardGroup.rotation.z = 0.14;
  boardGroup.rotation.x = -0.16;
  addSphere(boardGroup, 0.34, tealMat, 0, 0, 0, ink, [1.0, 3.1, 0.18]);
  addBox(boardGroup, 0.12, 1.85, 0.14, coralMat, 0, 0, -0.02, null);
  southGroup.add(boardGroup);

  return ctx.createHandle(bounds);
}
