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
 * Full 3D Storybook Rooms — Batch 12 (Wonder & Play):
 *  1. `museum_dino`    — Museum Dinosaurus (vaulted skylight hall, T-Rex fossil on pedestal, ammonite cases, Stegosaurus poster, drawing table)
 *  2. `botanical_park` — Taman Sakura & Jembatan (sakura cherry blossom trees, arched coral bridge, turquoise lotus pond, cream gazebo, stone path)
 *  3. `playroom_toys`  — Ruang Mainan & Lego (sunlit bay window, pastel bunting, low toy cubbies with blocks/cars/plushies, book rack, teepee)
 *  4. `pet_shop`       — Toko Hewan & Peliharaan (4 glowing aquariums in oak wall unit, treat jars, cat climbing shelves, scratching post, arched window)
 */

// ============================================================================
// 1. MUSEUM DINOSAURUS (`museum_dino`)
// ============================================================================

export const FULL3D_MUSEUM_DINO_25D_PALETTE = {
  wallSage: 0xc8d4b2,
  wainscotOak: 0xe6a868,
  tilePeach: 0xfad2b4,
  tileCream: 0xfff8ec,
  pillarSand: 0xf4dfb4,
  boneCream: 0xfbf2d8,
  pedestalSand: 0xe8b878,
  ropeCoral: 0xd96e68,
  bannerCream: 0xfdf2cc,
  inkSepia: 0x7b563c,
} as const;

export function computeFull3DMuseumDinoBounds(floorY: number): Full3DRoomBounds {
  const width = 11.6;
  const depth = 10.0;
  const height = 4.95;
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
    maxDistance: 4.15,
    targetY: floorY + 1.24,
    cameraY: floorY + 1.44,
  };
}

export function getFull3DMuseumDinoFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'dino_north_trex_pedestal', minX: -2.25, maxX: 2.25, minZ: -4.9, maxZ: -2.6},
    {id: 'dino_west_fossil_cases', minX: -5.7, maxX: -3.6, minZ: -3.8, maxZ: 3.2},
    {id: 'dino_east_drawing_palm', minX: 3.3, maxX: 5.7, minZ: -2.8, maxZ: 3.0},
    {id: 'dino_south_ticket_desk', minX: -4.2, maxX: 4.2, minZ: 2.85, maxZ: 4.85},
  ];
}

function createMuseumCheckerTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const cells = 4;
    const cw = W / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#fad2b4' : '#fff8ec';
        ctx.fillRect(c * cw, r * cw, cw, cw);
        ctx.strokeStyle = 'rgba(138, 96, 66, 0.25)';
        ctx.lineWidth = 3;
        ctx.strokeRect(c * cw, r * cw, cw, cw);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.5, repeatY: 3.2, anisotropy});
}

function createDinoBannerTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fdf2cc';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#8a6246';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, W - 12, H - 12);
    const letters = 'DINO GALLERY';
    const colors = ['#e87464', '#f4b448', '#78ba68', '#5fa4d4', '#b882d4'];
    ctx.font = 'bold 52px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < letters.length; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillText(letters[i], 48 + i * 38, H / 2 + 2);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createStegoPosterTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 384;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff9ec';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#8b5e40';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.fillStyle = '#5e4638';
    ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STEGOSAURUS', W / 2, 48);
    // Stylized pastel stegosaurus silhouette
    ctx.fillStyle = '#a4c472';
    ctx.beginPath();
    ctx.ellipse(155, 165, 68, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e89658';
    for (let p = 0; p < 5; p++) {
      ctx.beginPath();
      ctx.moveTo(105 + p * 22, 134);
      ctx.lineTo(116 + p * 22, 108);
      ctx.lineTo(127 + p * 22, 134);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#9c8a92';
    ctx.beginPath();
    ctx.ellipse(290, 182, 42, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DMuseumDino(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DMuseumDinoBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_MUSEUM_DINO_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_museum_dino', floorY, [-3.0, 3.0, -3.5, 2.5], [0, 4.1, 0]);
  const {
    root,
    addBox,
    addRoundedBox,
    addArchFrame,
    addTubeCurve,
    addLathe,
    addPottedFoliage,
    addCyl,
    addSphere,
    addCone,
    addSoftShadowDisc,
    createCelMat,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({seed: 9901, hideFenceAndBushes: true, treePositions: []});

  const floorTex = trackTex(createMuseumCheckerTexture(maxAnisotropy));
  const bannerTex = trackTex(createDinoBannerTexture(maxAnisotropy));
  const posterTex = trackTex(createStegoPosterTexture(maxAnisotropy));
  const glassTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xd4a482, flatness: 0.88, sunPool: true});
  const wallSageMat = createCelMat({colorHex: P.wallSage, shadowTintHex: 0xa6b692, flatness: 0.88});
  const oakMat = createCelMat({colorHex: P.wainscotOak, shadowTintHex: 0xc28448, flatness: 0.82});
  const sandMat = createCelMat({colorHex: P.pillarSand, shadowTintHex: 0xd2bc90, flatness: 0.86});
  const boneMat = createCelMat({colorHex: P.boneCream, shadowTintHex: 0xdad0b2, flatness: 0.84});
  const pedestalMat = createCelMat({colorHex: P.pedestalSand, shadowTintHex: 0xc69458, flatness: 0.82});
  const ropeMat = createCelMat({colorHex: P.ropeCoral, flatness: 0.84});
  const brassMat = createCelMat({colorHex: 0xefc666, shadowTintHex: 0xcaa044, flatness: 0.82});
  const leafMat = createCelMat({colorHex: 0x86c46c, shadowTintHex: 0x66a050, flatness: 0.84});
  const potMat = createCelMat({colorHex: 0xde8e68, shadowTintHex: 0xbc704e, flatness: 0.82});
  const matCream = createCelMat({colorHex: 0xf8e8cc, shadowTintHex: 0xdccaa8, flatness: 0.88});
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // ---- VAULTED SKYLIGHT GALLERY ARCHITECTURE ----
  const archGroup = new THREE.Group();
  archGroup.name = 'museum_dino_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'museum_checker_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  // Gallery runner mat (y >= 0.025)
  const matMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.024, 2.0)), matCream);
  matMesh.name = 'museum_gallery_mat';
  matMesh.position.set(0, 0.026, 0.35);
  archGroup.add(matMesh);

  // Walls + North Grand Arched Apse window opening (-2.2..2.2, y=1.15..4.15)
  addBox(archGroup, 3.6, H, 0.24, wallSageMat, -4.0, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 3.6, H, 0.24, wallSageMat, 4.0, H / 2, -halfD - 0.12, null);
  addBox(archGroup, 4.4, 1.15, 0.24, wallSageMat, 0, 0.575, -halfD - 0.12, null);
  addBox(archGroup, 4.4, H - 4.15, 0.24, wallSageMat, 0, 4.15 + (H - 4.15) / 2, -halfD - 0.12, null);
  addBox(archGroup, W, H, 0.24, wallSageMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, 0.24, H, D, wallSageMat, -halfW - 0.12, H / 2, 0, null);
  addBox(archGroup, 0.24, H, D, wallSageMat, halfW + 0.12, H / 2, 0, null);

  // Wainscoting + Classic Sandstone Pilasters & Grand Curved Arch framing the T-Rex Apse
  addBox(archGroup, W, 1.05, 0.08, oakMat, 0, 0.525, -halfD + 0.04, ink);
  addBox(archGroup, W, 1.05, 0.08, oakMat, 0, 0.525, halfD - 0.04, ink);
  addBox(archGroup, 0.08, 1.05, D, oakMat, -halfW + 0.04, 0.525, 0, ink);
  addBox(archGroup, 0.08, 1.05, D, oakMat, halfW - 0.04, 0.525, 0, ink);
  for (const px of [-2.35, 2.35]) {
    addRoundedBox(archGroup, 0.44, 3.8, 0.44, 0.06, sandMat, px, 1.9, -halfD + 0.2, ink);
    addRoundedBox(archGroup, 0.56, 0.2, 0.56, 0.05, sandMat, px, 0.12, -halfD + 0.2, ink);
    addRoundedBox(archGroup, 0.56, 0.22, 0.56, 0.05, sandMat, px, 3.85, -halfD + 0.2, ink);
  }
  // Arched spandrel fill matching the curved apse arch so no rectangular sky corners peek out
  const apseSpandrel = new THREE.Shape();
  apseSpandrel.moveTo(-2.28, 0.9);
  apseSpandrel.lineTo(-2.28, 3.05);
  apseSpandrel.lineTo(2.28, 3.05);
  apseSpandrel.lineTo(2.28, 0.9);
  apseSpandrel.absarc(0, 0.9, 2.12, 0, Math.PI, false);
  apseSpandrel.closePath();
  const apseSpandrelGeo = trackGeo(new THREE.ExtrudeGeometry(apseSpandrel, {depth: 0.24, bevelEnabled: false, curveSegments: 20}));
  apseSpandrelGeo.translate(0, 0, -0.12);
  const apseSpandrelMesh = new THREE.Mesh(apseSpandrelGeo, wallSageMat);
  apseSpandrelMesh.position.set(0, 1.15, -halfD - 0.12);
  archGroup.add(apseSpandrelMesh);
  addArchFrame(archGroup, 4.2, 0.9, 0.34, 0.42, sandMat, 0, 1.15, -halfD + 0.2, ink);
  addRoundedBox(archGroup, 0.42, 0.46, 0.48, 0.06, brassMat, 0, 4.35, -halfD + 0.24, ink);
  addPottedFoliage(archGroup, -3.15, 0, -halfD + 0.72, 1.12, potMat, leafMat, null, ink);
  addPottedFoliage(archGroup, 3.15, 0, -halfD + 0.72, 1.12, potMat, leafMat, null, ink);

  // Vaulted curved ceiling ribs + skylight glass panes overhead
  for (const rz of [-halfD + 0.5, -1.6, 1.6, halfD - 0.5]) {
    addTubeCurve(
      archGroup,
      [
        [-halfW + 0.1, H - 0.48, rz],
        [-halfW * 0.45, H - 0.12, rz],
        [0, H - 0.04, rz],
        [halfW * 0.45, H - 0.12, rz],
        [halfW - 0.1, H - 0.48, rz],
      ],
      0.11,
      oakMat,
      20,
      8,
      ink,
    );
  }
  const skyPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, D - 1.2)), glassMat);
  skyPane.rotation.x = Math.PI / 2;
  skyPane.position.set(0, H - 0.04, 0);
  archGroup.add(skyPane);
  addBox(archGroup, 3.0, 0.18, D, sandMat, -4.3, H - 0.08, 0, ink);
  addBox(archGroup, 3.0, 0.18, D, sandMat, 4.3, H - 0.08, 0, ink);

  // ---- HERO 3D T-REX FOSSIL SKELETON ON STEPPED OCTAGONAL PEDESTAL ----
  const trexGroup = new THREE.Group();
  trexGroup.name = 'museum_trex_fossil_3d';
  root.add(trexGroup);
  const tz = -3.75;
  addSoftShadowDisc(trexGroup, 0, tz, 1.72, 1.26);
  addCyl(trexGroup, 1.48, 1.56, 0.16, 8, sandMat, 0, 0.08, tz, ink);
  addCyl(trexGroup, 1.36, 1.44, 0.62, 8, pedestalMat, 0, 0.45, tz, ink);
  addCyl(trexGroup, 1.42, 1.38, 0.1, 8, sandMat, 0, 0.8, tz, ink);
  addRoundedBox(trexGroup, 0.82, 0.3, 0.07, 0.04, brassMat, 0, 0.46, tz + 1.38, ink);
  addRoundedBox(trexGroup, 0.72, 0.22, 0.04, 0.03, boneMat, 0, 0.46, tz + 1.41, null);

  // Velvet rope stanchions with smoothly draped catenary ropes
  const stanchions: Array<[number, number]> = [
    [-1.45, tz + 0.55],
    [-0.78, tz + 1.28],
    [0.78, tz + 1.28],
    [1.45, tz + 0.55],
  ];
  for (const [sx, sz] of stanchions) {
    addCyl(trexGroup, 0.11, 0.14, 0.06, 12, brassMat, sx, 0.03, sz, ink);
    addCyl(trexGroup, 0.028, 0.032, 0.78, 10, brassMat, sx, 0.42, sz, ink);
    addSphere(trexGroup, 0.068, brassMat, sx, 0.84, sz, ink);
  }
  for (let s = 0; s < stanchions.length - 1; s++) {
    const [ax, az] = stanchions[s];
    const [bx, bz] = stanchions[s + 1];
    addTubeCurve(
      trexGroup,
      [
        [ax, 0.74, az],
        [(ax + bx) * 0.5, 0.54, (az + bz) * 0.5 + 0.04],
        [bx, 0.74, bz],
      ],
      0.03,
      ropeMat,
      14,
      8,
      null,
    );
  }

  // Sculpted Articulated 3D T-Rex Skeleton (curved spine, hollow ribcage, sculpted skull & teeth, claws, sweeping tail)
  const dino = new THREE.Group();
  dino.position.set(0, 0.85, tz);
  trexGroup.add(dino);
  const socketDarkMat = createCelMat({colorHex: 0x644a38, flatness: 0.9});

  for (const lz of [-0.24, 0.24]) {
    addSphere(dino, 0.12, boneMat, 0.24, 0.98, lz, ink, [1.1, 1.0, 0.85]);
    const femur = addCyl(dino, 0.085, 0.072, 0.52, 10, boneMat, 0.18, 0.74, lz, ink);
    femur.rotation.z = -0.24;
    addSphere(dino, 0.088, boneMat, 0.1, 0.5, lz, ink);
    const tibia = addCyl(dino, 0.068, 0.056, 0.46, 10, boneMat, 0.14, 0.28, lz, ink);
    tibia.rotation.z = 0.2;
    addSphere(dino, 0.07, boneMat, 0.16, 0.08, lz, ink);
    for (const ang of [-0.36, 0, 0.36]) {
      const claw = addCone(dino, 0.045, 0.28, 7, boneMat, 0.02, 0.05, lz + Math.sin(ang) * 0.12, ink);
      claw.rotation.z = Math.PI / 2 + 0.12;
      claw.rotation.y = ang;
    }
  }

  addRoundedBox(dino, 0.44, 0.26, 0.4, 0.09, boneMat, 0.24, 1.04, 0, ink);
  addTubeCurve(
    dino,
    [
      [-0.64, 1.54, 0],
      [-0.4, 1.38, 0],
      [-0.08, 1.24, 0],
      [0.24, 1.12, 0],
      [0.68, 1.06, 0],
      [1.18, 1.12, 0],
      [1.68, 1.22, 0],
      [2.12, 1.14, 0],
    ],
    0.068,
    boneMat,
    26,
    8,
    ink,
  );
  for (const [vx, vy, vr] of [
    [-0.48, 1.46, 0.062],
    [-0.26, 1.34, 0.068],
    [-0.04, 1.28, 0.072],
    [0.18, 1.2, 0.072],
    [0.44, 1.14, 0.068],
    [0.72, 1.12, 0.06],
    [1.02, 1.16, 0.054],
    [1.34, 1.22, 0.048],
    [1.66, 1.26, 0.042],
    [1.94, 1.2, 0.036],
  ]) {
    addSphere(dino, vr, boneMat, vx, vy, 0, ink, [1.0, 1.25, 0.85]);
  }

  for (let r = 0; r < 6; r++) {
    const rx = -0.34 + r * 0.135;
    const topY = 1.32 - r * 0.025;
    const ribSpan = 0.28 - Math.abs(r - 2.3) * 0.032;
    const ribDrop = 0.42 - Math.abs(r - 2.3) * 0.045;
    for (const side of [-1, 1]) {
      addTubeCurve(
        dino,
        [
          [rx, topY, side * 0.05],
          [rx + 0.02, topY - ribDrop * 0.35, side * ribSpan],
          [rx + 0.01, topY - ribDrop * 0.78, side * (ribSpan * 0.82)],
          [rx - 0.02, topY - ribDrop, side * 0.08],
        ],
        0.028,
        boneMat,
        12,
        6,
        ink,
      );
    }
  }

  // Sculpted T-Rex Skull, brow ridges, eye sockets, hinged jaw & sharp white teeth
  const skull = new THREE.Group();
  skull.position.set(-0.78, 1.62, 0);
  skull.rotation.z = 0.12;
  dino.add(skull);
  addRoundedBox(skull, 0.42, 0.36, 0.34, 0.09, boneMat, 0.14, 0.04, 0, ink);
  addRoundedBox(skull, 0.48, 0.26, 0.27, 0.08, boneMat, -0.22, 0.02, 0, ink);
  for (const ez of [-0.15, 0.15]) {
    addSphere(skull, 0.078, socketDarkMat, 0.06, 0.09, ez, null, [1.15, 1.0, 0.65]);
    addSphere(skull, 0.04, socketDarkMat, -0.36, 0.06, ez * 0.78, null, [1.2, 0.85, 0.7]);
    addSphere(skull, 0.06, boneMat, 0.05, 0.17, ez * 0.9, ink, [1.4, 0.65, 0.7]);
  }
  for (let th = 0; th < 5; th++) {
    for (const tzSide of [-0.09, 0.09]) {
      const tooth = addCone(skull, 0.024, 0.09, 6, boneMat, -0.38 + th * 0.1, -0.13, tzSide, ink);
      tooth.rotation.z = Math.PI;
    }
  }
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0.14, -0.14, 0);
  jawGroup.rotation.z = 0.32;
  skull.add(jawGroup);
  addRoundedBox(jawGroup, 0.68, 0.14, 0.25, 0.05, boneMat, -0.26, -0.02, 0, ink);
  for (let th = 0; th < 4; th++) {
    for (const tzSide of [-0.08, 0.08]) {
      addCone(jawGroup, 0.02, 0.075, 6, boneMat, -0.5 + th * 0.11, 0.08, tzSide, ink);
    }
  }
  for (const az of [-0.22, 0.22]) {
    addTubeCurve(
      dino,
      [
        [-0.3, 1.08, az],
        [-0.42, 0.94, az * 1.15],
        [-0.54, 0.92, az * 1.05],
      ],
      0.032,
      boneMat,
      8,
      6,
      ink,
    );
  }

  // ---- WEST FOSSIL DISPLAY CASES & GALLERY BENCH ----
  const westGroup = new THREE.Group();
  westGroup.name = 'museum_fossil_cases_west';
  root.add(westGroup);
  for (const cz of [-2.4, 1.65]) {
    addRoundedBox(westGroup, 0.86, 0.92, 1.16, 0.06, oakMat, -halfW + 0.52, 0.46, cz, ink);
    addRoundedBox(westGroup, 0.92, 0.1, 1.22, 0.03, sandMat, -halfW + 0.52, 0.94, cz, ink);
    addBox(westGroup, 0.82, 1.62, 1.12, glassMat, -halfW + 0.52, 1.76, cz, null);
    addRoundedBox(westGroup, 0.9, 0.12, 1.2, 0.04, oakMat, -halfW + 0.52, 2.6, cz, ink);
    const spiralPts: Array<[number, number, number]> = [];
    for (let s = 0; s <= 18; s++) {
      const ang = (s / 18) * Math.PI * 3.4;
      const rad = 0.04 + (s / 18) * 0.24;
      spiralPts.push([-halfW + 0.52, 2.08 + Math.sin(ang) * rad, cz + Math.cos(ang) * rad]);
    }
    addTubeCurve(westGroup, spiralPts, 0.048, boneMat, 22, 8, ink);
    addSphere(westGroup, 0.16, boneMat, -halfW + 0.52, 1.24, cz - 0.24, ink, [0.9, 1.32, 0.9]);
    addSphere(westGroup, 0.14, boneMat, -halfW + 0.52, 1.22, cz + 0.22, ink, [0.9, 1.25, 0.9]);
  }
  addRoundedBox(westGroup, 0.74, 0.12, 2.18, 0.05, oakMat, -halfW + 1.02, 0.5, -0.35, ink);
  addRoundedBox(westGroup, 0.66, 0.08, 2.04, 0.04, ropeMat, -halfW + 1.02, 0.59, -0.35, ink);
  for (const bz of [-1.22, 0.52]) {
    addCyl(westGroup, 0.055, 0.045, 0.46, 10, oakMat, -halfW + 0.78, 0.23, bz, ink);
    addCyl(westGroup, 0.055, 0.045, 0.46, 10, oakMat, -halfW + 1.26, 0.23, bz, ink);
  }

  // ---- EAST DINO GALLERY BANNER, STEGOSAURUS POSTER, DRAWING TABLE & PALM ----
  const eastGroup = new THREE.Group();
  eastGroup.name = 'museum_east_gallery_zone';
  root.add(eastGroup);
  const bannerMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.2, 0.72)),
    createCelMat({colorHex: 0xffffff, map: bannerTex, flatness: 0.9}),
  );
  bannerMesh.position.set(halfW - 0.14, 3.65, -0.1);
  bannerMesh.rotation.y = -Math.PI / 2;
  eastGroup.add(bannerMesh);

  const posterMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.65, 1.72)),
    createCelMat({colorHex: 0xffffff, map: posterTex, flatness: 0.9}),
  );
  posterMesh.position.set(halfW - 0.12, 2.28, -0.1);
  posterMesh.rotation.y = -Math.PI / 2;
  eastGroup.add(posterMesh);
  addRoundedBox(eastGroup, 0.1, 1.88, 2.82, 0.04, oakMat, halfW - 0.06, 2.28, -0.1, ink);

  addRoundedBox(eastGroup, 1.14, 0.1, 1.88, 0.04, oakMat, halfW - 1.02, 0.78, 0.25, ink);
  for (const lz of [-0.55, 1.05]) {
    addCyl(eastGroup, 0.055, 0.045, 0.76, 10, oakMat, halfW - 1.48, 0.38, lz, ink);
    addCyl(eastGroup, 0.055, 0.045, 0.76, 10, oakMat, halfW - 0.56, 0.38, lz, ink);
  }
  addRoundedBox(eastGroup, 0.58, 0.03, 0.44, 0.012, boneMat, halfW - 1.02, 0.84, 0.25, ink);
  addCyl(eastGroup, 0.02, 0.02, 0.16, 8, ropeMat, halfW - 0.88, 0.85, 0.65, null).rotation.z = Math.PI / 2;
  addCyl(eastGroup, 0.02, 0.02, 0.16, 8, leafMat, halfW - 0.94, 0.85, 0.74, null).rotation.z = Math.PI / 2;

  const palmX = halfW - 0.72;
  const palmZ = 2.15;
  addLathe(
    eastGroup,
    [
      [0, 0],
      [0.24, 0],
      [0.34, 0.42],
      [0.39, 0.45],
      [0.39, 0.54],
      [0.32, 0.54],
    ],
    14,
    potMat,
    palmX,
    0,
    palmZ,
    ink,
  );
  addTubeCurve(
    eastGroup,
    [
      [palmX, 0.48, palmZ],
      [palmX - 0.06, 1.15, palmZ - 0.04],
      [palmX, 1.88, palmZ],
    ],
    0.1,
    oakMat,
    12,
    8,
    ink,
  );
  for (let fr = 0; fr < 7; fr++) {
    const ang = (fr / 7) * Math.PI * 2;
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    addTubeCurve(
      eastGroup,
      [
        [palmX, 1.88, palmZ],
        [palmX + dx * 0.42, 2.12, palmZ + dz * 0.42],
        [palmX + dx * 0.86, 1.86, palmZ + dz * 0.86],
        [palmX + dx * 1.05, 1.58, palmZ + dz * 1.05],
      ],
      0.042,
      leafMat,
      10,
      6,
      ink,
    );
    const fan = addSphere(eastGroup, 0.24, leafMat, palmX + dx * 0.62, 1.98, palmZ + dz * 0.62, ink, [1.65, 0.28, 0.75]);
    fan.rotation.y = -ang;
    fan.rotation.z = -0.28;
  }

  // ---- SOUTH TICKET & GIFT COUNTER (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'museum_south_gift_desk';
  root.add(southGroup);
  addRoundedBox(southGroup, 3.22, 0.96, 0.84, 0.06, oakMat, 0, 0.48, 3.92, ink);
  addRoundedBox(southGroup, 3.36, 0.12, 0.94, 0.04, sandMat, 0, 0.98, 3.92, ink);
  for (const [dx, dm] of [
    [-0.85, leafMat],
    [0.85, ropeMat],
  ] as const) {
    addSphere(southGroup, 0.2, dm, dx, 1.2, 3.92, ink, [1.2, 0.95, 0.9]);
    addSphere(southGroup, 0.14, dm, dx - 0.16, 1.38, 3.92, ink);
    addCone(southGroup, 0.09, 0.26, 8, dm, dx + 0.24, 1.18, 3.92, ink).rotation.z = -Math.PI / 2.2;
  }

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. TAMAN SAKURA & JEMBATAN (`botanical_park`)
// ============================================================================

export const FULL3D_BOTANICAL_PARK_25D_PALETTE = {
  grassLight: 0xcbe88c,
  pathCream: 0xfbf0d6,
  pondTurquoise: 0xa6e4d6,
  bridgeCoral: 0xf49880,
  sakuraPink: 0xffcad8,
  sakuraDeep: 0xf6a8be,
  gazeboCream: 0xfdf2d8,
  hillSage: 0x9ec49c,
  inkSepia: 0x866254,
} as const;

export function computeFull3DBotanicalParkBounds(floorY: number): Full3DRoomBounds {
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

export function getFull3DBotanicalParkFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'bp_north_pond_bridge', minX: -5.2, maxX: 5.2, minZ: -5.6, maxZ: -1.8},
    {id: 'bp_west_sakura_trees', minX: -6.3, maxX: -4.1, minZ: -4.2, maxZ: 4.5},
    {id: 'bp_east_sakura_gazebo', minX: 3.8, maxX: 6.3, minZ: -4.8, maxZ: 4.5},
    {id: 'bp_south_park_bench', minX: -4.2, maxX: 4.2, minZ: 3.1, maxZ: 5.4},
  ];
}

function createParkPathTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fbf0d6';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f2e0be';
    for (let y = 0; y < H; y += 64) {
      ctx.fillRect(0, y, W, 6);
    }
    ctx.strokeStyle = '#c8aa8a';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 6, repeatY: 1, anisotropy});
}

function createPondWaterTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#a6e4d6';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(20 + (i % 3) * 70, 28 + i * 28);
      ctx.quadraticCurveTo(60 + (i % 3) * 70, 20 + i * 28, 100 + (i % 3) * 70, 28 + i * 28);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 2, anisotropy});
}

function createSakuraGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#cbe88c';
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(8812);
    // Fallen pink cherry blossom petals scattered across spring lawn!
    for (let i = 0; i < 75; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ffd0dc' : '#fff0f4';
      ctx.beginPath();
      ctx.ellipse(rand() * W, rand() * H, 7, 4, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 5, repeatY: 5, anisotropy});
}

export function buildFull3DBotanicalPark(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DBotanicalParkBounds(floorY);
  const P = FULL3D_BOTANICAL_PARK_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_botanical_park', floorY, [-3.0, 3.0, -3.0, 3.0], [0, 4.0, 0]);
  const {
    root,
    addRoundedBox,
    addTubeCurve,
    addLathe,
    addCyl,
    addSphere,
    addSoftShadowDisc,
    createCelMat,
    trackGeo,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({seed: 9902, hideFenceAndBushes: true, treePositions: []});

  const grassTex = trackTex(createSakuraGrassTexture(maxAnisotropy));
  const pathTex = trackTex(createParkPathTexture(maxAnisotropy));
  const waterTex = trackTex(createPondWaterTexture(maxAnisotropy));

  const grassMat = createCelMat({colorHex: 0xffffff, map: grassTex, shadowTintHex: 0xa2c66a, flatness: 0.88, sunPool: true, isOutdoor: true});
  const pathMat = createCelMat({colorHex: 0xffffff, map: pathTex, shadowTintHex: 0xdcc8a6, flatness: 0.9, isOutdoor: true});
  const pondMat = createCelMat({colorHex: 0xffffff, map: waterTex, shadowTintHex: 0x7ec6b8, flatness: 0.92, isOutdoor: true});
  const bridgeMat = createCelMat({colorHex: P.bridgeCoral, shadowTintHex: 0xd47660, flatness: 0.84, isOutdoor: true});
  const sakuraLightMat = createCelMat({colorHex: P.sakuraPink, shadowTintHex: 0xe6a6ba, flatness: 0.86, isOutdoor: true});
  const sakuraDeepMat = createCelMat({colorHex: P.sakuraDeep, shadowTintHex: 0xd6849e, flatness: 0.86, isOutdoor: true});
  const trunkMat = createCelMat({colorHex: 0xb68874, shadowTintHex: 0x906856, flatness: 0.82, isOutdoor: true});
  const gazeboMat = createCelMat({colorHex: P.gazeboCream, shadowTintHex: 0xdfd0b4, flatness: 0.86, isOutdoor: true});
  const hillMat = createCelMat({colorHex: P.hillSage, shadowTintHex: 0x7ea67e, flatness: 0.88, isOutdoor: true});
  const lotusMat = createCelMat({colorHex: 0x7ec87e, flatness: 0.86, isOutdoor: true});

  // ---- OPEN SAKURA PARK TERRAIN & STONE WALKING PATH ----
  const landscapeGroup = new THREE.Group();
  landscapeGroup.name = 'botanical_park_landscape';
  root.add(landscapeGroup);

  const lawn = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(30, 44)), grassMat);
  lawn.name = 'botanical_park_grass';
  lawn.rotation.x = -Math.PI / 2;
  landscapeGroup.add(lawn);

  // Cream stone footpath running East-West right through center stage (y >= 0.025)
  const path = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(26, 0.024, 2.35)), pathMat);
  path.name = 'botanical_stone_path';
  path.position.set(0, 0.026, 0.25);
  landscapeGroup.add(path);

  // Rolling pastel sage hills encircling the botanical valley
  for (const [hx, hz, r, sx, sy] of [
    [-9.5, -14.5, 6.8, 1.5, 0.82],
    [7.8, -14.0, 7.6, 1.5, 0.92],
    [-1.0, -16.8, 6.5, 1.6, 0.72],
    [-13.5, 6.0, 6.8, 1.3, 0.75],
    [13.5, 6.0, 6.8, 1.3, 0.75],
    [0, 15.5, 7.2, 1.8, 0.78],
  ]) {
    addSphere(landscapeGroup, r, hillMat, hx, -1.2, hz, null, [sx, sy, 0.85]);
  }

  // ---- TURQUOISE LOTUS POND & ARCHED CORAL WOODEN FOOTBRIDGE ----
  const pondGroup = new THREE.Group();
  pondGroup.name = 'botanical_pond_and_bridge';
  root.add(pondGroup);

  const pond = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 4.4, 0.03, 36)), pondMat);
  pond.scale.set(1.35, 1, 0.48);
  pond.position.set(0.35, 0.022, -4.35);
  pondGroup.add(pond);
  // Floating lily pads & multi-petal pink lotus blossoms
  const lotusGoldMat = createCelMat({colorHex: 0xfde27c, flatness: 0.88, isOutdoor: true});
  for (const [lx, lz] of [
    [2.6, -4.2],
    [3.3, -4.7],
    [-3.1, -4.6],
    [1.4, -3.6],
  ]) {
    addCyl(pondGroup, 0.28, 0.28, 0.03, 14, lotusMat, lx, 0.045, lz, null);
    for (let pt = 0; pt < 5; pt++) {
      const pa = (pt / 5) * Math.PI * 2;
      addSphere(pondGroup, 0.068, sakuraDeepMat, lx + Math.cos(pa) * 0.08, 0.095, lz + Math.sin(pa) * 0.08, null, [1.2, 0.72, 0.8]);
    }
    addSphere(pondGroup, 0.048, lotusGoldMat, lx, 0.115, lz, null);
  }

  // Smooth Curved Arched Coral-Red Wooden Footbridge spanning pond
  const bxCenter = -0.65;
  const bzCenter = -4.15;
  for (let seg = -5; seg <= 5; seg++) {
    const t = seg / 5;
    const x = bxCenter + t * 2.55;
    const archY = 0.18 + (1 - t * t) * 0.66;
    const plank = addRoundedBox(pondGroup, 0.54, 0.1, 1.38, 0.035, bridgeMat, x, archY, bzCenter, ink);
    plank.rotation.z = -t * 0.36;
  }
  for (const rz of [-0.66, 0.66]) {
    const deckPts: Array<[number, number, number]> = [];
    const midPts: Array<[number, number, number]> = [];
    const topPts: Array<[number, number, number]> = [];
    for (let s = -4; s <= 4; s++) {
      const t = s / 4;
      const x = bxCenter + t * 2.6;
      const archY = 0.18 + (1 - t * t) * 0.66;
      deckPts.push([x, archY + 0.02, bzCenter + rz]);
      midPts.push([x, archY + 0.44, bzCenter + rz]);
      topPts.push([x, archY + 0.78, bzCenter + rz]);
      addCyl(pondGroup, 0.048, 0.056, 0.76, 10, bridgeMat, x, archY + 0.4, bzCenter + rz, ink);
      if (Math.abs(s) === 4 || s === 0) {
        addSphere(pondGroup, 0.09, gazeboMat, x, archY + 0.88, bzCenter + rz, ink);
      }
    }
    addTubeCurve(pondGroup, deckPts, 0.068, bridgeMat, 22, 8, ink);
    addTubeCurve(pondGroup, midPts, 0.036, bridgeMat, 20, 6, null);
    addTubeCurve(pondGroup, topPts, 0.058, bridgeMat, 22, 8, ink);
  }

  // ---- CHERRY BLOSSOM (SAKURA) TREES & CREAM PARK GAZEBO ----
  const sakuraGroup = new THREE.Group();
  sakuraGroup.name = 'botanical_sakura_trees_and_gazebo';
  root.add(sakuraGroup);

  const buildSakuraTree = (tx: number, tz: number, sc: number) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    addSoftShadowDisc(tg, 0, 0, 1.8 * sc, 1.5 * sc);
    addCyl(tg, 0.24 * sc, 0.36 * sc, 2.75 * sc, 10, trunkMat, 0, 1.38 * sc, 0, ink);
    addSphere(tg, 1.65 * sc, sakuraLightMat, 0, 3.2 * sc, 0, 0xd48ca4, [1.2, 0.9, 1.1]);
    addSphere(tg, 1.25 * sc, sakuraDeepMat, -1.05 * sc, 2.85 * sc, 0.3 * sc, 0xd48ca4);
    addSphere(tg, 1.2 * sc, sakuraLightMat, 1.05 * sc, 2.9 * sc, -0.25 * sc, 0xd48ca4);
    addSphere(tg, 1.1 * sc, sakuraDeepMat, 0.15 * sc, 3.85 * sc, 0.15 * sc, 0xd48ca4);
    sakuraGroup.add(tg);
  };
  buildSakuraTree(-5.6, -2.2, 1.25);
  buildSakuraTree(5.8, -2.0, 1.25);
  buildSakuraTree(-5.9, 3.8, 1.1);
  buildSakuraTree(5.9, 3.8, 1.1);

  // Cream White Hexagonal Gazebo with Flared Storybook Roof
  const gx = 4.95;
  const gz = -5.65;
  addCyl(sakuraGroup, 1.48, 1.58, 0.24, 6, gazeboMat, gx, 0.12, gz, ink);
  for (let p = 0; p < 6; p++) {
    const ang = (p / 6) * Math.PI * 2;
    addCyl(sakuraGroup, 0.08, 0.09, 2.1, 10, gazeboMat, gx + Math.cos(ang) * 1.18, 1.25, gz + Math.sin(ang) * 1.18, ink);
  }
  addLathe(
    sakuraGroup,
    [
      [1.82, 0],
      [1.46, 0.28],
      [0.88, 0.72],
      [0.32, 1.12],
      [0.0, 1.32],
    ],
    6,
    gazeboMat,
    gx,
    2.24,
    gz,
    ink,
  );
  addSphere(sakuraGroup, 0.14, bridgeMat, gx, 3.62, gz, ink);

  // ---- SOUTH PARK BENCH & FLOWER BEDS (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'botanical_south_bench_and_flowers';
  root.add(southGroup);
  addRoundedBox(southGroup, 2.18, 0.11, 0.58, 0.04, gazeboMat, -1.45, 0.48, 3.95, ink);
  addRoundedBox(southGroup, 2.18, 0.2, 0.08, 0.03, gazeboMat, -1.45, 0.7, 4.2, ink);
  addRoundedBox(southGroup, 2.18, 0.2, 0.08, 0.03, gazeboMat, -1.45, 0.94, 4.22, ink);
  for (const bx of [-2.38, -0.52]) {
    addTubeCurve(
      southGroup,
      [
        [bx, 0.04, 3.74],
        [bx, 0.56, 3.74],
        [bx, 0.64, 3.96],
        [bx, 0.54, 4.18],
        [bx, 0.04, 4.18],
      ],
      0.045,
      bridgeMat,
      14,
      8,
      ink,
    );
  }
  for (const [fx, fz] of [
    [1.6, 3.95],
    [2.6, 4.15],
    [3.4, 3.85],
  ]) {
    addSphere(southGroup, 0.52, lotusMat, fx, 0.36, fz, 0x5c8c58);
    addSphere(southGroup, 0.14, sakuraPinkMatOr(sakuraLightMat), fx - 0.14, 0.65, fz, null);
    addSphere(southGroup, 0.14, sakuraDeepMat, fx + 0.16, 0.62, fz + 0.1, null);
  }

  return ctx.createHandle(bounds);
}

function sakuraPinkMatOr<T>(m: T): T {
  return m;
}

// ============================================================================
// 3. RUANG MAINAN & LEGO (`playroom_toys`)
// ============================================================================

export const FULL3D_PLAYROOM_TOYS_25D_PALETTE = {
  wallButter: 0xfef2c6,
  wallStripe: 0xf9e5ae,
  floorHoney: 0xf2b672,
  cubbyOak: 0xe6ac6e,
  blockCoral: 0xf49684,
  blockSky: 0x96cbe8,
  blockMint: 0xa4dcb8,
  blockYellow: 0xfde07e,
  blockLavender: 0xcbb6ec,
  inkSepia: 0x865d42,
} as const;

export function computeFull3DPlayroomToysBounds(floorY: number): Full3DRoomBounds {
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

export function getFull3DPlayroomToysFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'pr_north_toy_cubbies', minX: -5.4, maxX: 5.4, minZ: -4.8, maxZ: -3.55},
    {id: 'pr_west_bay_window', minX: -5.6, maxX: -4.4, minZ: -2.8, maxZ: 2.8},
    {id: 'pr_east_teepee_lego', minX: 3.55, maxX: 5.6, minZ: -2.4, maxZ: 2.6},
    {id: 'pr_south_beanbags_chest', minX: -4.2, maxX: 4.2, minZ: 2.85, maxZ: 4.65},
  ];
}

function createPlayroomStripeWallTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const stripes = 8;
    const sw = W / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fef2c6' : '#f9e5ae';
      ctx.fillRect(i * sw, 0, sw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4.5, repeatY: 1, anisotropy});
}

function createRainbowPlayRugTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff5dc';
    ctx.fillRect(0, 0, W, H);
    const rings = ['#f49c8c', '#fde082', '#a4dcb8', '#96cbe8', '#fff5dc'];
    rings.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 120 - i * 20, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createPlayroomFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const planks = 8;
    const pw = W / planks;
    const shades = ['#f2b672', '#eab068', '#f6c07e', '#e6a65e'];
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = shades[i % shades.length];
      ctx.fillRect(i * pw, 0, pw, H);
      ctx.strokeStyle = '#b47a44';
      ctx.lineWidth = 3;
      ctx.strokeRect(i * pw, 0, pw, H);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.4, repeatY: 2.0, anisotropy});
}

export function buildFull3DPlayroomToys(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DPlayroomToysBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_PLAYROOM_TOYS_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_playroom_toys', floorY, [-4.4, 0.8, -2.5, 2.5], [0, 3.6, 0]);
  const {
    root,
    addBox,
    addRoundedBox,
    addTubeCurve,
    addLathe,
    addPottedFoliage,
    addCyl,
    addSphere,
    addCone,
    addSoftShadowDisc,
    createCelMat,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({
    seed: 9903,
    fenceWestX: -8.4,
    treePositions: [
      {x: -7.6, z: -1.8, scale: 1.15},
      {x: -7.8, z: 2.6, scale: 1.05},
    ],
  });

  const floorTex = trackTex(createPlayroomFloorTexture(maxAnisotropy));
  const wallTex = trackTex(createPlayroomStripeWallTexture(maxAnisotropy));
  const rugTex = trackTex(createRainbowPlayRugTexture(maxAnisotropy));
  const glassTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xc68848, flatness: 0.84, sunPool: true});
  const wallMat = createCelMat({colorHex: 0xffffff, map: wallTex, shadowTintHex: 0xdec896, flatness: 0.88});
  const ceilMat = createCelMat({colorHex: 0xfef8e4, shadowTintHex: 0xe6dec6, flatness: 0.9});
  const oakMat = createCelMat({colorHex: P.cubbyOak, shadowTintHex: 0xc0864c, flatness: 0.82});
  const trimWhiteMat = createCelMat({colorHex: 0xfdf8ec, shadowTintHex: 0xdfd8c6, flatness: 0.88});
  const rugMat = createCelMat({colorHex: 0xffffff, map: rugTex, shadowTintHex: 0xd6b898, flatness: 0.88});
  const coralMat = createCelMat({colorHex: P.blockCoral, flatness: 0.84});
  const skyMat = createCelMat({colorHex: P.blockSky, flatness: 0.84});
  const mintMat = createCelMat({colorHex: P.blockMint, flatness: 0.84});
  const yellowMat = createCelMat({colorHex: P.blockYellow, flatness: 0.84});
  const lavMat = createCelMat({colorHex: P.blockLavender, flatness: 0.84});
  const teddyMat = createCelMat({colorHex: 0xdfaa74, shadowTintHex: 0xba8652, flatness: 0.84});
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

  // ---- PLAYROOM SHELL WITH SUNLIT WEST BAY WINDOW ----
  const archGroup = new THREE.Group();
  archGroup.name = 'playroom_toys_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'playroom_oak_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  const ceil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  archGroup.add(ceil);

  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, -halfD - 0.12, null);
  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, 0.24, H, D, wallMat, halfW + 0.12, H / 2, 0, null);

  // West wall with wide sunlit Bay Window opening (z in -2.3..2.3, y in 1.0..3.4)
  addBox(archGroup, 0.24, H, 2.5, wallMat, -halfW - 0.12, H / 2, -3.55, null);
  addBox(archGroup, 0.24, H, 2.5, wallMat, -halfW - 0.12, H / 2, 3.55, null);
  addBox(archGroup, 0.24, 1.0, 4.6, wallMat, -halfW - 0.12, 0.5, 0, null);
  addBox(archGroup, 0.24, H - 3.4, 4.6, wallMat, -halfW - 0.12, 3.4 + (H - 3.4) / 2, 0, null);

  // White baseboards
  addBox(archGroup, W, 0.18, 0.08, trimWhiteMat, 0, 0.09, -halfD + 0.04, ink);
  addBox(archGroup, W, 0.18, 0.08, trimWhiteMat, 0, 0.09, halfD - 0.04, ink);
  addBox(archGroup, 0.08, 0.18, D, trimWhiteMat, -halfW + 0.04, 0.09, 0, ink);
  addBox(archGroup, 0.08, 0.18, D, trimWhiteMat, halfW - 0.04, 0.09, 0, ink);

  // Bay window wooden seat with plush cushions, mullions & potted succulents on sill
  addRoundedBox(archGroup, 0.52, 0.14, 4.88, 0.04, oakMat, -halfW + 0.18, 1.02, 0, ink);
  addRoundedBox(archGroup, 0.4, 0.1, 1.35, 0.05, skyMat, -halfW + 0.22, 1.14, -1.25, ink);
  addRoundedBox(archGroup, 0.4, 0.1, 1.35, 0.05, yellowMat, -halfW + 0.22, 1.14, 0.15, ink);
  addBox(archGroup, 0.24, 0.14, 4.85, oakMat, -halfW + 0.04, 3.42, 0, ink);
  for (const wz of [-2.3, -0.95, 0.95, 2.3]) {
    addBox(archGroup, 0.18, 2.4, 0.14, oakMat, -halfW + 0.04, 2.22, wz, ink);
  }
  const wg = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.5, 2.35)), glassMat);
  wg.position.set(-halfW, 2.22, 0);
  wg.rotation.y = Math.PI / 2;
  archGroup.add(wg);
  addPottedFoliage(archGroup, -halfW + 0.24, 1.09, 1.42, 0.48, coralMat, mintMat, yellowMat, ink);
  addPottedFoliage(archGroup, -halfW + 0.24, 1.09, 1.92, 0.44, lavMat, mintMat, coralMat, ink);

  // Rainbow circular play rug (y >= 0.025)
  const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 0.024, 32)), rugMat);
  rug.name = 'playroom_center_rug';
  rug.position.set(0.1, 0.026, 0.15);
  archGroup.add(rug);

  // ---- NORTH BUNTING, LOW TOY CUBBIES, BLOCKS, CARS & TEDDY BEAR ----
  const northGroup = new THREE.Group();
  northGroup.name = 'playroom_north_cubbies_and_toys';
  root.add(northGroup);

  const toyMats = [skyMat, yellowMat, mintMat, coralMat, lavMat];
  const buntingPts: Array<[number, number, number]> = [];
  for (let i = 0; i < 11; i++) {
    const bx = -4.6 + i * 0.92;
    const by = 4.05 - Math.sin(((i % 5) / 4) * Math.PI) * 0.28;
    buntingPts.push([bx, by + 0.12, -halfD + 0.16]);
    const flag = addCone(northGroup, 0.24, 0.44, 3, toyMats[i % toyMats.length], bx, by - 0.1, -halfD + 0.16, ink);
    flag.rotation.x = Math.PI;
  }
  addTubeCurve(northGroup, buntingPts, 0.018, oakMat, 32, 6, null);

  addSoftShadowDisc(northGroup, 0, -halfD + 0.55, 4.8, 0.55);
  addRoundedBox(northGroup, 2.68, 0.88, 0.74, 0.06, oakMat, -3.45, 0.44, -halfD + 0.42, ink);
  addRoundedBox(northGroup, 2.18, 0.88, 0.74, 0.06, oakMat, -0.85, 0.44, -halfD + 0.42, ink);
  addRoundedBox(northGroup, 1.78, 1.48, 0.74, 0.06, oakMat, 1.32, 0.74, -halfD + 0.42, ink);
  addRoundedBox(northGroup, 1.48, 0.92, 0.6, 0.06, oakMat, 3.15, 0.46, -halfD + 0.36, ink);
  for (let b = 0; b < 5; b++) {
    addRoundedBox(northGroup, 0.68, 0.34, 0.14, 0.05, toyMats[b % 5], -4.25 + b * 0.98, 0.36, -halfD + 0.76, ink);
  }

  for (let b = 0; b < 6; b++) {
    addRoundedBox(northGroup, 0.24, 0.22, 0.24, 0.04, toyMats[b % 5], -4.35 + b * 0.36, 0.99, -halfD + 0.42, ink);
  }
  addRoundedBox(northGroup, 0.24, 0.22, 0.24, 0.04, yellowMat, -4.0, 1.21, -halfD + 0.42, ink);
  addRoundedBox(northGroup, 0.24, 0.22, 0.24, 0.04, coralMat, -3.28, 1.21, -halfD + 0.42, ink);

  for (const [cx, cm] of [
    [-1.32, coralMat],
    [-0.36, skyMat],
  ] as const) {
    addRoundedBox(northGroup, 0.58, 0.18, 0.28, 0.06, cm, cx, 1.0, -halfD + 0.42, ink);
    addRoundedBox(northGroup, 0.32, 0.17, 0.24, 0.06, cm, cx - 0.02, 1.15, -halfD + 0.42, ink);
    for (const wx of [-0.16, 0.16]) {
      addCyl(northGroup, 0.085, 0.085, 0.32, 12, oakMat, cx + wx, 0.94, -halfD + 0.42, ink).rotation.x = Math.PI / 2;
      addSphere(northGroup, 0.036, yellowMat, cx + wx, 0.94, -halfD + 0.58, null);
    }
  }

  addSphere(northGroup, 0.22, teddyMat, 1.68, 1.72, -halfD + 0.42, ink);
  addSphere(northGroup, 0.18, teddyMat, 1.68, 2.02, -halfD + 0.42, ink);
  addSphere(northGroup, 0.075, trimWhiteMat, 1.68, 1.98, -halfD + 0.56, ink);
  addSphere(northGroup, 0.06, teddyMat, 1.54, 2.16, -halfD + 0.42, ink);
  addSphere(northGroup, 0.06, teddyMat, 1.82, 2.16, -halfD + 0.42, ink);
  addSphere(northGroup, 0.08, teddyMat, 1.52, 1.62, -halfD + 0.52, ink);
  addSphere(northGroup, 0.08, teddyMat, 1.84, 1.62, -halfD + 0.52, ink);
  for (let r = 0; r < 4; r++) {
    addCyl(northGroup, 0.15 - r * 0.025, 0.15 - r * 0.025, 0.08, 14, toyMats[r], 0.92, 1.52 + r * 0.085, -halfD + 0.42, ink);
  }
  addLathe(
    northGroup,
    [
      [0, 0],
      [0.03, 0.06],
      [0.14, 0.18],
      [0.03, 0.24],
      [0.025, 0.32],
      [0, 0.33],
    ],
    14,
    lavMat,
    3.15,
    0.92,
    -halfD + 0.36,
    ink,
  );

  // ---- EAST PLAY TEEPEE TENT WITH CROSSED POLES & ROUNDED LEGO TABLE ----
  const eastGroup = new THREE.Group();
  eastGroup.name = 'playroom_east_teepee_and_lego';
  root.add(eastGroup);
  const tpx = halfW - 1.15;
  const tpz = -1.25;
  addCone(eastGroup, 0.98, 2.35, 6, trimWhiteMat, tpx, 1.18, tpz, ink);
  for (let p = 0; p < 4; p++) {
    const pa = (p / 4) * Math.PI * 2 + 0.4;
    const pole = addCyl(eastGroup, 0.03, 0.035, 2.85, 8, oakMat, tpx + Math.cos(pa) * 0.26, 1.38, tpz + Math.sin(pa) * 0.26, ink);
    pole.rotation.z = Math.cos(pa) * 0.26;
    pole.rotation.x = -Math.sin(pa) * 0.26;
  }
  addSphere(eastGroup, 0.32, coralMat, tpx - 0.12, 0.22, tpz + 0.22, ink, [1.1, 0.65, 1.0]);

  addRoundedBox(eastGroup, 1.16, 0.1, 1.28, 0.04, oakMat, halfW - 1.05, 0.58, 1.2, ink);
  addRoundedBox(eastGroup, 0.88, 0.04, 0.98, 0.02, mintMat, halfW - 1.05, 0.65, 1.2, ink);
  for (const lz of [0.7, 1.7]) {
    addCyl(eastGroup, 0.05, 0.042, 0.56, 10, oakMat, halfW - 1.5, 0.28, lz, ink);
    addCyl(eastGroup, 0.05, 0.042, 0.56, 10, oakMat, halfW - 0.6, 0.28, lz, ink);
  }
  addRoundedBox(eastGroup, 0.18, 0.16, 0.18, 0.03, coralMat, halfW - 1.18, 0.75, 1.05, ink);
  addRoundedBox(eastGroup, 0.16, 0.24, 0.16, 0.03, yellowMat, halfW - 0.9, 0.79, 1.32, ink);
  addRoundedBox(eastGroup, 0.14, 0.12, 0.22, 0.03, skyMat, halfW - 1.05, 0.73, 1.48, ink);

  // ---- SOUTH TOY CHEST & BEANBAGS (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'playroom_south_zone';
  root.add(southGroup);
  addRoundedBox(southGroup, 1.88, 0.72, 0.78, 0.07, oakMat, -1.45, 0.36, 3.85, ink);
  addRoundedBox(southGroup, 1.96, 0.14, 0.86, 0.06, yellowMat, -1.45, 0.76, 3.85, ink);
  addSphere(southGroup, 0.65, skyMat, 1.45, 0.45, 3.65, ink, [1.1, 0.72, 1.05]);
  addSphere(southGroup, 0.58, coralMat, 2.75, 0.42, 3.78, ink, [1.05, 0.7, 1.05]);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 4. TOKO HEWAN & PELIHARAAN (`pet_shop`)
// ============================================================================

export const FULL3D_PET_SHOP_25D_PALETTE = {
  wallCream: 0xfef4d8,
  cabinetOak: 0xe8ac64,
  floorHoney: 0xf0b872,
  tankAqua: 0x9ce2e2,
  tankGlow: 0xc2f6f0,
  catBedLav: 0xdcc6ec,
  sisalCream: 0xf2dcb0,
  fishOrange: 0xf69c68,
  coralPink: 0xf49eb4,
  inkSepia: 0x82563c,
} as const;

export function computeFull3DPetShopBounds(floorY: number): Full3DRoomBounds {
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

export function getFull3DPetShopFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'ps_north_aquarium_unit', minX: -5.2, maxX: 5.2, minZ: -4.8, maxZ: -3.55},
    {id: 'ps_west_cat_tree_bed', minX: -5.6, maxX: -3.85, minZ: -2.8, maxZ: 2.6},
    {id: 'ps_east_arched_window', minX: 4.5, maxX: 5.6, minZ: -2.6, maxZ: 2.6},
    {id: 'ps_south_boutique_counter', minX: -4.2, maxX: 4.2, minZ: 2.85, maxZ: 4.65},
  ];
}

function createAquariumBackdropTexture(seed: number, anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 160;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#c2f6f0');
    grad.addColorStop(0.75, '#9ce2e2');
    grad.addColorStop(1, '#f2dfb8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    const rand = mulberry32(seed);
    // Seaweed fronds
    ctx.fillStyle = '#7ec27e';
    for (let s = 0; s < 4; s++) {
      const sx = 24 + s * 64 + rand() * 14;
      ctx.beginPath();
      ctx.ellipse(sx, H - 36, 12, 34, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cute colorful tropical fish
    const fishColors = ['#f69c68', '#fde074', '#8cc2ec', '#d4a2ec'];
    for (let f = 0; f < 3; f++) {
      const fx = 54 + f * 72;
      const fy = 52 + (f % 2) * 32;
      ctx.fillStyle = fishColors[(f + seed) % fishColors.length];
      ctx.beginPath();
      ctx.ellipse(fx, fy, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - 16, fy);
      ctx.lineTo(fx - 28, fy - 9);
      ctx.lineTo(fx - 28, fy + 9);
      ctx.closePath();
      ctx.fill();
    }
    // Bubbles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let b = 0; b < 8; b++) {
      ctx.beginPath();
      ctx.arc(30 + rand() * 196, 22 + rand() * 90, 3 + rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createBraidedPetMatTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f6dfb2';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c89e68';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = '#dfb882';
    ctx.lineWidth = 4;
    for (let y = 32; y < H - 24; y += 22) {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(W - 22, y);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function buildFull3DPetShop(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DPetShopBounds(floorY);
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = W / 2;
  const halfD = D / 2;
  const P = FULL3D_PET_SHOP_25D_PALETTE;
  const ink = P.inkSepia;

  const ctx = createFull3DRoomContext('full3d_pet_shop', floorY, [-1.5, 4.4, -2.5, 2.5], [0, 3.6, 0]);
  const {
    root,
    addBox,
    addRoundedBox,
    addArchFrame,
    addTubeCurve,
    addLathe,
    addPottedFoliage,
    addCyl,
    addSphere,
    addTorus,
    addSoftShadowDisc,
    createCelMat,
    registerEmissiveLampMat,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  ctx.buildSkyAndBackyard({
    seed: 9904,
    treePositions: [
      {x: 8.2, z: -2.0, scale: 1.1},
      {x: 8.2, z: 2.8, scale: 1.05},
    ],
  });

  const floorTex = trackTex(createPlayroomFloorTexture(maxAnisotropy));
  const matTex = trackTex(createBraidedPetMatTexture(maxAnisotropy));
  const tankTexA = trackTex(createAquariumBackdropTexture(101, maxAnisotropy));
  const tankTexB = trackTex(createAquariumBackdropTexture(202, maxAnisotropy));
  const glassTex = trackTex(createWindowGlassSheenTexture(maxAnisotropy));

  const floorMat = createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xc68848, flatness: 0.84, sunPool: true});
  const wallMat = createCelMat({colorHex: P.wallCream, shadowTintHex: 0xe2d4b4, flatness: 0.88});
  const oakMat = createCelMat({colorHex: P.cabinetOak, shadowTintHex: 0xc08244, flatness: 0.82});
  const matBraided = createCelMat({colorHex: 0xffffff, map: matTex, shadowTintHex: 0xd4b686, flatness: 0.88});
  const tankMatA = createCelMat({colorHex: 0xffffff, map: tankTexA, flatness: 0.92, emissiveBoost: 0.35});
  const tankMatB = createCelMat({colorHex: 0xffffff, map: tankTexB, flatness: 0.92, emissiveBoost: 0.35});
  registerEmissiveLampMat(tankMatA, 0.35, 0.78);
  registerEmissiveLampMat(tankMatB, 0.35, 0.78);
  const lavMat = createCelMat({colorHex: P.catBedLav, shadowTintHex: 0xb69ec8, flatness: 0.84});
  const sisalMat = createCelMat({colorHex: P.sisalCream, shadowTintHex: 0xd4bc8e, flatness: 0.84});
  const coralMat = createCelMat({colorHex: P.coralPink, flatness: 0.84});
  const mintMat = createCelMat({colorHex: 0xa2dcb8, flatness: 0.84});
  const skyMat = createCelMat({colorHex: 0x98cce8, flatness: 0.84});
  const yellowMat = createCelMat({colorHex: 0xfde286, flatness: 0.84});
  const lanternGlowMat = createCelMat({colorHex: 0xfff0a8, flatness: 0.95, emissiveBoost: 0.5});
  registerEmissiveLampMat(lanternGlowMat, 0.4, 0.9);
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // ---- PET SHOP BOUTIQUE SHELL WITH EAST ARCHED WINDOW ----
  const archGroup = new THREE.Group();
  archGroup.name = 'pet_shop_architecture';
  root.add(archGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'pet_shop_oak_floor';
  floor.rotation.x = -Math.PI / 2;
  archGroup.add(floor);

  const ceil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), wallMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  archGroup.add(ceil);
  // Exposed timber ceiling beams + sculpted hanging brass bell lantern
  addBox(archGroup, 0.28, 0.24, D, oakMat, -1.8, H - 0.12, 0, ink);
  addBox(archGroup, 0.28, 0.24, D, oakMat, 1.8, H - 0.12, 0, ink);
  addCyl(archGroup, 0.028, 0.028, 0.56, 8, oakMat, 0, H - 0.28, -1.2, ink);
  addLathe(
    archGroup,
    [
      [0.06, 0.28],
      [0.24, 0.22],
      [0.32, 0.08],
      [0.28, 0.0],
    ],
    14,
    oakMat,
    0,
    H - 0.72,
    -1.2,
    ink,
  );
  addLathe(
    archGroup,
    [
      [0.0, 0.0],
      [0.14, 0.06],
      [0.18, 0.18],
      [0.14, 0.3],
      [0.0, 0.32],
    ],
    14,
    lanternGlowMat,
    0,
    H - 0.96,
    -1.2,
    null,
  );

  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, -halfD - 0.12, null);
  addBox(archGroup, W, H, 0.24, wallMat, 0, H / 2, halfD + 0.12, null);
  addBox(archGroup, 0.24, H, D, wallMat, -halfW - 0.12, H / 2, 0, null);

  // East wall with wide arched storefront window (z in -2.0..2.0, y in 0.9..3.6)
  addBox(archGroup, 0.24, H, 2.8, wallMat, halfW + 0.12, H / 2, -3.4, null);
  addBox(archGroup, 0.24, H, 2.8, wallMat, halfW + 0.12, H / 2, 3.4, null);
  addBox(archGroup, 0.24, 0.9, 4.0, wallMat, halfW + 0.12, 0.45, 0, null);
  addBox(archGroup, 0.24, H - 3.6, 4.0, wallMat, halfW + 0.12, 3.6 + (H - 3.6) / 2, 0, null);
  addRoundedBox(archGroup, 0.3, 0.16, 4.24, 0.04, oakMat, halfW - 0.06, 0.92, 0, ink);
  const eastArch = addArchFrame(archGroup, 3.84, 0.84, 0.2, 0.24, oakMat, halfW - 0.04, 0.92, 0, ink);
  eastArch.rotation.y = -Math.PI / 2;
  const wg = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.9, 2.62)), glassMat);
  wg.position.set(halfW, 2.26, 0);
  wg.rotation.y = -Math.PI / 2;
  archGroup.add(wg);
  addPottedFoliage(archGroup, halfW - 0.45, 0, 2.45, 0.85, coralMat, mintMat, yellowMat, ink);

  // Braided woven boutique floor mat (y >= 0.025)
  const matMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.024, 2.1)), matBraided);
  matMesh.name = 'pet_shop_center_mat';
  matMesh.position.set(0, 0.026, 1.35);
  archGroup.add(matMesh);

  // ---- NORTH BUILT-IN OAK AQUARIUM WALL (4 GLOWING FISH TANKS + LATHE TREAT JARS) ----
  const aquaGroup = new THREE.Group();
  aquaGroup.name = 'pet_shop_aquarium_wall';
  root.add(aquaGroup);
  addSoftShadowDisc(aquaGroup, 0, -halfD + 0.55, 4.4, 0.55);

  addRoundedBox(aquaGroup, 8.24, 3.42, 0.76, 0.07, oakMat, 0, 1.71, -halfD + 0.42, ink);
  addRoundedBox(aquaGroup, 8.42, 0.14, 0.86, 0.04, oakMat, 0, 3.44, -halfD + 0.42, ink);

  const tanks: Array<{x: number; y: number; w: number; h: number; mat: THREE.Material}> = [
    {x: -2.65, y: 1.36, w: 2.35, h: 1.12, mat: tankMatA},
    {x: 0, y: 2.48, w: 2.35, h: 1.05, mat: tankMatB},
    {x: 0, y: 1.14, w: 2.35, h: 0.78, mat: tankMatA},
    {x: 2.65, y: 1.36, w: 2.35, h: 1.12, mat: tankMatB},
  ];
  for (const t of tanks) {
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(t.w, t.h)), t.mat);
    face.position.set(t.x, t.y, -halfD + 0.8);
    aquaGroup.add(face);
    const gl = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(t.w, t.h)), glassMat);
    gl.position.set(t.x, t.y, -halfD + 0.83);
    aquaGroup.add(gl);
    addRoundedBox(aquaGroup, t.w + 0.12, 0.07, 0.08, 0.02, wallMat, t.x, t.y + t.h / 2 + 0.02, -halfD + 0.82, ink);
    addRoundedBox(aquaGroup, t.w + 0.12, 0.07, 0.08, 0.02, wallMat, t.x, t.y - t.h / 2 - 0.02, -halfD + 0.82, ink);
  }
  const jarMats = [coralMat, mintMat, skyMat, yellowMat, lavMat];
  for (let j = 0; j < 8; j++) {
    const jx = j < 4 ? -3.45 + j * 0.52 : 1.85 + (j - 4) * 0.52;
    addLathe(
      aquaGroup,
      [
        [0, 0],
        [0.11, 0],
        [0.145, 0.12],
        [0.14, 0.26],
        [0.095, 0.32],
        [0.115, 0.36],
        [0.08, 0.38],
      ],
      12,
      jarMats[j % 5],
      jx,
      2.6,
      -halfD + 0.56,
      ink,
    );
    addSphere(aquaGroup, 0.045, wallMat, jx, 3.01, -halfD + 0.56, ink);
    addLathe(
      aquaGroup,
      [
        [0, 0],
        [0.17, 0],
        [0.15, 0.11],
        [0.12, 0.12],
      ],
      12,
      jarMats[(j + 2) % 5],
      jx,
      2.12,
      -halfD + 0.58,
      ink,
    );
  }

  // ---- WEST CAT TREE, SCRATCHING POST, PET BED & FLOATING CAT SHELVES ----
  const catGroup = new THREE.Group();
  catGroup.name = 'pet_shop_cat_zone_west';
  root.add(catGroup);
  addRoundedBox(catGroup, 0.74, 0.09, 0.74, 0.04, oakMat, -halfW + 0.65, 0.045, 1.45, ink);
  addCyl(catGroup, 0.11, 0.11, 0.96, 14, sisalMat, -halfW + 0.65, 0.56, 1.45, ink);
  addRoundedBox(catGroup, 0.7, 0.09, 0.7, 0.04, oakMat, -halfW + 0.65, 1.06, 1.45, ink);
  addTubeCurve(
    catGroup,
    [
      [-halfW + 0.9, 1.02, 1.45],
      [-halfW + 0.96, 0.8, 1.5],
      [-halfW + 0.92, 0.64, 1.45],
    ],
    0.015,
    sisalMat,
    8,
    6,
    null,
  );
  addSphere(catGroup, 0.075, coralMat, -halfW + 0.92, 0.6, 1.45, ink);
  const donutBed = addTorus(catGroup, 0.36, 0.13, 10, 20, lavMat, -halfW + 0.88, 0.14, 0.15, ink);
  donutBed.rotation.x = Math.PI / 2;
  addCyl(catGroup, 0.34, 0.34, 0.08, 16, yellowMat, -halfW + 0.88, 0.08, 0.15, null);
  addLathe(
    catGroup,
    [
      [0, 0],
      [0.24, 0],
      [0.2, 0.16],
      [0.16, 0.16],
    ],
    14,
    mintMat,
    -halfW + 0.78,
    0,
    -0.75,
    ink,
  );
  addRoundedBox(catGroup, 0.58, 0.1, 1.18, 0.04, oakMat, -halfW + 0.32, 1.56, 0.35, ink);
  addRoundedBox(catGroup, 0.58, 0.1, 1.18, 0.04, oakMat, -halfW + 0.32, 2.22, -0.75, ink);
  addRoundedBox(catGroup, 0.64, 0.64, 0.82, 0.07, oakMat, -halfW + 0.35, 2.75, -1.65, ink);
  const catHole = addArchFrame(catGroup, 0.36, 0.16, 0.06, 0.08, lavMat, -halfW + 0.68, 2.48, -1.65, ink);
  catHole.rotation.y = Math.PI / 2;

  // ---- SOUTH PET BOUTIQUE CHECKOUT & GROOMING DESK (BALIK VIEW) ----
  const southGroup = new THREE.Group();
  southGroup.name = 'pet_shop_south_counter';
  root.add(southGroup);
  addRoundedBox(southGroup, 3.24, 0.96, 0.84, 0.06, oakMat, 0, 0.48, 3.9, ink);
  addRoundedBox(southGroup, 3.36, 0.12, 0.92, 0.04, wallMat, 0, 0.98, 3.9, ink);
  addRoundedBox(southGroup, 0.6, 0.44, 0.46, 0.09, mintMat, -0.75, 1.24, 3.9, ink);
  addTubeCurve(
    southGroup,
    [
      [-0.92, 1.44, 3.9],
      [-0.75, 1.62, 3.9],
      [-0.58, 1.44, 3.9],
    ],
    0.028,
    oakMat,
    10,
    6,
    ink,
  );
  addRoundedBox(southGroup, 0.76, 0.52, 0.54, 0.08, skyMat, 0.95, 1.29, 3.9, ink);

  return ctx.createHandle(bounds);
}
