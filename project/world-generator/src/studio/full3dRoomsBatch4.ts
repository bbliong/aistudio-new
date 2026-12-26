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

/**
 * Full 3D Batch 4 — 3 Accessory-Rich Commerce & Reading Spaces (`niaga` district):
 *   1. `bakery_cafe`      — Toko Roti & Kafe Pastel (checkered peach-cream tiles, mint/coral striped
 *                           beadboard, arched awning window, HALO BAKERY chalkboard, 3-tier shelves,
 *                           glass pastry showcase packed with 3D cakes/cupcakes/croissants/donuts,
 *                           espresso machine, cash register, bistro tables & brick oven)
 *   2. `supermarket_mart` — Supermarket Kota (terrazzo speckled floor, mint walls, twin skylights,
 *                           hanging GROCERIES/SNACKS/PRODUCE/BAKERY signs, stocked 3D shelves,
 *                           overflowing fruit baskets, 3D shopping cart, market crates, checkout & fridge)
 *   3. `library_bookshop` — Perpustakaan & Pojok Baca (honey-oak planks, arched central window,
 *                           pastel bunting garlands, dense 3D bookcases, beanbag reading nook,
 *                           open storybooks, study desk with 3D globe & banker's lamp, rolling book cart
 *                           & librarian check-out desk)
 *
 * Every room matches its 2.5D Bluey-style clean plate palette, cel-shading (`toneMapped: false`),
 * warm sepia ink outlines, and Time-of-Day atmosphere, while keeping the center spawn and front
 * camera sightline completely unobstructed.
 */

// ============================================================================
// SHARED PROCEDURAL TEXTURES & SCULPTED 3D ACCESSORY HELPERS
// ============================================================================

function createPaintedCanvasTex(
  anisotropy: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  width = 512,
  height = 512,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas: CanvasLike | null = createProceduralCanvas(width, height);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY, anisotropy});
}

function createPlankFloorTexture(
  anisotropy: number,
  opts: {
    baseHex: string;
    plankHexes: string[];
    seamHex: string;
    grainHex: string;
    seed: number;
  },
): THREE.CanvasTexture {
  return createPaintedCanvasTex(
    anisotropy,
    (ctx, W, H) => {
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
    },
    512,
    512,
    3.0,
    3.0,
  );
}

/** Builds a curved swooping bunting garland of colorful pastel triangular pennants. */
function buildPastelBunting(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3,
  sag: number,
  count: number,
  colors: number[],
  inkHex: number,
): THREE.Group {
  const g = new THREE.Group();
  const ropeMat = ctx.createCelMat({colorHex: 0xf4e3be, shadowTintHex: 0xd4be92, flatness: 0.86});
  const mid = start.clone().lerp(end, 0.5);
  mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const ropeMesh = new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(curve, 18, 0.018, 6, false)), ropeMat);
  g.add(ropeMesh);

  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.14, 0);
  flagShape.lineTo(0.14, 0);
  flagShape.lineTo(0, -0.3);
  flagShape.closePath();
  const flagGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(flagShape, {depth: 0.016, bevelEnabled: false}));

  const mats = colors.map((hex) => ctx.createCelMat({colorHex: hex, flatness: 0.88}));
  const dir = end.clone().sub(start);
  const yaw = Math.atan2(dir.x, dir.z) - Math.PI / 2;

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const p = curve.getPoint(t);
    const flag = new THREE.Mesh(flagGeo, mats[i % mats.length]);
    flag.position.copy(p);
    flag.rotation.y = yaw;
    ctx.addInkEdges(flag, inkHex, 30, 0.6);
    g.add(flag);
  }
  parent.add(g);
  return g;
}

/** Sculpted potted pastel houseplant with ceramic pot, rim, soil & multi-leaf clusters. */
function buildPottedPlant(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale: number,
  potHex = 0xe9a382,
  inkHex = 0x8b5636,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const potMat = ctx.createCelMat({colorHex: potHex, shadowTintHex: 0xc27c5c, flatness: 0.78});
  const leafA = ctx.createCelMat({colorHex: 0x9ad48c, shadowTintHex: 0x74b26a, flatness: 0.84});
  const leafB = ctx.createCelMat({colorHex: 0xb7e29e, shadowTintHex: 0x8bc276, flatness: 0.86});

  ctx.addCyl(g, 0.16, 0.12, 0.24, 12, potMat, 0, 0.12, 0, inkHex);
  ctx.addCyl(g, 0.18, 0.17, 0.05, 12, potMat, 0, 0.24, 0, inkHex);
  ctx.addSphere(g, 0.14, leafA, 0, 0.38, 0, 0x52804e, [0.95, 1.15, 0.95]);
  ctx.addSphere(g, 0.11, leafB, -0.11, 0.34, 0.06, 0x52804e, [1.1, 0.85, 0.9]);
  ctx.addSphere(g, 0.11, leafA, 0.12, 0.35, -0.05, 0x52804e, [1.05, 0.9, 0.9]);
  ctx.addSphere(g, 0.09, leafB, 0.04, 0.48, 0.04, 0x52804e, [0.9, 1.0, 0.9]);
  parent.add(g);
  return g;
}

/** Sculpted 3D cupcake with fluted liner, frosting swirl & cherry on top. */
function buildCupcake3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  frostingHex: number,
  linerHex = 0xf4d8b2,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const linerMat = ctx.createCelMat({colorHex: linerHex, shadowTintHex: 0xd6b488, flatness: 0.8});
  const frostMat = ctx.createCelMat({colorHex: frostingHex, shadowTintHex: 0xd4a4a8, flatness: 0.86});
  const cherryMat = ctx.createCelMat({colorHex: 0xe95f5c, shadowTintHex: 0xc23e3e, flatness: 0.78});
  ctx.addCyl(g, 0.055, 0.04, 0.065, 10, linerMat, 0, 0.032, 0, 0x8d5a38);
  ctx.addSphere(g, 0.062, frostMat, 0, 0.075, 0, 0x8d5a38, [1.0, 0.72, 1.0]);
  ctx.addSphere(g, 0.04, frostMat, 0, 0.11, 0, null, [1.0, 0.78, 1.0]);
  ctx.addSphere(g, 0.018, cherryMat, 0, 0.14, 0, 0x7a2b28);
  parent.add(g);
  return g;
}

/** Sculpted 3D glazed donut with colorful sprinkles. */
function buildDonut3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  glazeHex: number,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const doughMat = ctx.createCelMat({colorHex: 0xe6b472, shadowTintHex: 0xc48e4c, flatness: 0.8});
  const glazeMat = ctx.createCelMat({colorHex: glazeHex, shadowTintHex: 0xc8989c, flatness: 0.86});
  const torus = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.055, 0.025, 8, 16)), doughMat);
  torus.rotation.x = Math.PI / 2;
  torus.position.y = 0.025;
  ctx.addInkEdges(torus, 0x8d5a38, 38, 0.55);
  g.add(torus);
  const glaze = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.055, 0.022, 8, 16)), glazeMat);
  glaze.rotation.x = Math.PI / 2;
  glaze.position.y = 0.033;
  g.add(glaze);
  parent.add(g);
  return g;
}

/** Sculpted 3D golden croissant (curved 3-segment puff). */
function buildCroissant3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  rotY = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const crustMat = ctx.createCelMat({colorHex: 0xe9ae62, shadowTintHex: 0xc6863c, flatness: 0.78});
  ctx.addSphere(g, 0.055, crustMat, 0, 0.04, 0, 0x8a522a, [1.25, 0.72, 0.88]);
  ctx.addSphere(g, 0.042, crustMat, -0.068, 0.032, 0.028, 0x8a522a, [1.0, 0.7, 0.8]);
  ctx.addSphere(g, 0.042, crustMat, 0.068, 0.032, 0.028, 0x8a522a, [1.0, 0.7, 0.8]);
  parent.add(g);
  return g;
}

/** Sculpted woven basket filled with crusty loaves or colorful produce spheres. */
function buildWovenBasket3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  contents: 'bread' | 'fruit',
  fruitHex = 0xec6a5c,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const basketMat = ctx.createCelMat({colorHex: 0xe2b278, shadowTintHex: 0xbd8b52, flatness: 0.8});
  const rimMat = ctx.createCelMat({colorHex: 0xd29c60, shadowTintHex: 0xab773e, flatness: 0.78});
  ctx.addBox(g, w, h, d, basketMat, 0, h / 2, 0, 0x8a5632);
  ctx.addBox(g, w + 0.04, 0.04, d + 0.04, rimMat, 0, h, 0, 0x8a5632);

  if (contents === 'bread') {
    const loafMat = ctx.createCelMat({colorHex: 0xdf9e56, shadowTintHex: 0xb87834, flatness: 0.78});
    const loafA = ctx.addSphere(g, w * 0.24, loafMat, -w * 0.18, h + 0.06, 0, 0x854d26, [1.25, 0.82, 0.85]);
    loafA.rotation.z = 0.25;
    const loafB = ctx.addSphere(g, w * 0.24, loafMat, w * 0.18, h + 0.06, 0.02, 0x854d26, [1.25, 0.82, 0.85]);
    loafB.rotation.z = -0.22;
  } else {
    const fMat = ctx.createCelMat({colorHex: fruitHex, shadowTintHex: 0xb05a4c, flatness: 0.82});
    const r = Math.min(w, d) * 0.18;
    const cols = 3;
    for (let i = 0; i < cols; i++) {
      const fx = -w * 0.28 + (i / (cols - 1)) * w * 0.56;
      ctx.addSphere(g, r, fMat, fx, h + r * 0.45, -d * 0.12, 0x7c4832);
      ctx.addSphere(g, r, fMat, fx * 0.85, h + r * 0.45, d * 0.14, 0x7c4832);
    }
    ctx.addSphere(g, r * 1.05, fMat, 0, h + r * 1.15, 0, 0x7c4832);
  }
  parent.add(g);
  return g;
}

// ============================================================================
// 1. TOKO ROTI & KAFE PASTEL (`bakery_cafe`)
// ============================================================================

export const FULL3D_BAKERY_CAFE_25D_PALETTE = {
  wallYellowA: 0xfbf2c4,
  wallYellowB: 0xf5e5a6,
  wainscotMint: 0x9ad8b6,
  wainscotCoral: 0xec8f73,
  tilePeach: 0xf2b594,
  tileCream: 0xfef6e6,
  woodOak: 0xd69362,
  woodDark: 0xb67244,
  chalkboardDark: 0x454a4e,
  awningCoral: 0xef8f72,
  awningCream: 0xfdf2d8,
  espressoMint: 0x8ad0ba,
  cakePink: 0xf9b8c8,
  cakeCream: 0xfff8e8,
  inkWarm: 0x8b5636,
} as const;

export function computeFull3DBakeryCafeBounds(floorY: number): Full3DRoomBounds {
  const width = 10.8;
  const depth = 11.4;
  const height = 4.5;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 44,
    defaultRadius: 3.72,
    minDistance: 2.1,
    maxDistance: 4.1,
    targetY: floorY + 1.14,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DBakeryCafeFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'bakery_pastry_counter', minX: -1.15, maxX: 4.35, minZ: -5.45, maxZ: -3.55},
    {id: 'bistro_table_west_north', minX: -4.45, maxX: -2.45, minZ: -2.35, maxZ: -0.45},
    {id: 'bistro_table_east_north', minX: 2.45, maxX: 4.45, minZ: -1.65, maxZ: 0.25},
    {id: 'bistro_table_west_south', minX: -4.45, maxX: -2.45, minZ: 0.85, maxZ: 2.65},
    {id: 'bistro_table_east_south', minX: 2.45, maxX: 4.45, minZ: 0.95, maxZ: 2.75},
    {id: 'bakery_oven_south', minX: -4.45, maxX: -1.65, minZ: 4.05, maxZ: 5.55},
    {id: 'cooling_rack_south_east', minX: 1.95, maxX: 4.55, minZ: 4.15, maxZ: 5.45},
  ];
}

function buildBistroTableSet(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  z: number,
  chairHex: number,
  cakeHex: number,
): THREE.Group {
  const P = FULL3D_BAKERY_CAFE_25D_PALETTE;
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const woodMat = ctx.createCelMat({colorHex: P.woodOak, shadowTintHex: P.woodDark, flatness: 0.78});
  const topMat = ctx.createCelMat({colorHex: 0xfef6e6, shadowTintHex: 0xe6d4b6, flatness: 0.84});
  const chairMat = ctx.createCelMat({colorHex: chairHex, shadowTintHex: 0x7eb69a, flatness: 0.8});
  const mugMat = ctx.createCelMat({colorHex: 0xfff8ec, shadowTintHex: 0xe2d4ba, flatness: 0.88});
  const teaMat = ctx.createCelMat({colorHex: 0xf6b8c4, shadowTintHex: 0xd68c9c, flatness: 0.82});

  ctx.addSoftShadowDisc(g, 0, 0, 0.92, 0.88);
  // Pedestal bistro table
  ctx.addCyl(g, 0.34, 0.38, 0.06, 16, woodMat, 0, 0.03, 0, P.inkWarm);
  ctx.addCyl(g, 0.065, 0.08, 0.72, 12, woodMat, 0, 0.4, 0, P.inkWarm);
  ctx.addCyl(g, 0.56, 0.56, 0.07, 20, topMat, 0, 0.78, 0, P.inkWarm);

  // 2 sculpted bistro chairs flanking table
  for (const dir of [-1, 1]) {
    const cx = dir * 0.72;
    ctx.addSoftShadowDisc(g, cx, 0, 0.32, 0.32);
    ctx.addCyl(g, 0.24, 0.24, 0.07, 14, chairMat, cx, 0.46, 0, P.inkWarm);
    for (const lx of [-0.14, 0.14]) {
      for (const lz of [-0.14, 0.14]) {
        ctx.addCyl(g, 0.024, 0.02, 0.44, 8, woodMat, cx + lx, 0.22, lz, P.inkWarm);
      }
    }
    ctx.addBox(g, 0.06, 0.46, 0.36, chairMat, cx + dir * 0.2, 0.72, 0, P.inkWarm);
  }

  // Tabletop 3D café accessories: ceramic teapot, 2 latte mugs, dessert plate + cake slice + mini flower vase!
  ctx.addSphere(g, 0.11, teaMat, -0.14, 0.9, -0.1, P.inkWarm, [1.0, 0.85, 1.0]);
  ctx.addSphere(g, 0.04, mugMat, -0.14, 1.0, -0.1, P.inkWarm);
  const spout = ctx.addCyl(g, 0.018, 0.026, 0.11, 8, teaMat, -0.24, 0.93, -0.1, P.inkWarm);
  spout.rotation.z = 0.75;
  ctx.addCyl(g, 0.055, 0.048, 0.09, 10, mugMat, 0.18, 0.86, 0.16, P.inkWarm);
  ctx.addCyl(g, 0.055, 0.048, 0.09, 10, mugMat, -0.2, 0.86, 0.22, P.inkWarm);
  // Plate + cupcake
  ctx.addCyl(g, 0.13, 0.11, 0.02, 14, mugMat, 0.14, 0.825, -0.16, P.inkWarm);
  buildCupcake3D(ctx, g, 0.14, 0.835, -0.16, cakeHex);
  // Tiny daisy vase in center
  ctx.addCyl(g, 0.042, 0.055, 0.14, 10, chairMat, 0.0, 0.89, 0.04, P.inkWarm);
  ctx.addSphere(g, 0.045, ctx.createCelMat({colorHex: 0xffe484, flatness: 0.9}), 0.0, 1.01, 0.04, P.inkWarm);
  ctx.addSphere(g, 0.036, ctx.createCelMat({colorHex: 0xf7b8c8, flatness: 0.9}), 0.04, 0.98, 0.02, P.inkWarm);

  parent.add(g);
  return g;
}

export function buildFull3DBakeryCafe(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DBakeryCafeBounds(floorY);
  const {width: W, depth: D, height: H, halfW, halfD} = bounds;
  const P = FULL3D_BAKERY_CAFE_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_bakery_cafe', floorY, [-4.5, 2.5, -4.5, 2.0], [0, H - 0.65, 0]);

  ctx.buildSkyAndBackyard({
    seed: 7101,
    fenceNorthZ: -9.8,
    fenceWestX: -9.8,
    treePositions: [
      {x: -4.2, z: -8.6, scale: 1.2},
      {x: -0.6, z: -8.8, scale: 1.15},
      {x: 3.4, z: -8.5, scale: 1.25},
      {x: -8.4, z: -2.0, scale: 1.15},
    ],
  });

  // Pastel neighbor houses visible through the arched bakery window!
  const extHouses = new THREE.Group();
  extHouses.name = 'bakery_exterior_houses';
  ctx.addBox(extHouses, 2.5, 2.2, 2.2, ctx.createCelMat({colorHex: 0xfde8c2, flatness: 0.84, isOutdoor: true}), -4.4, 1.1, -9.2, P.inkWarm);
  const r1 = ctx.addCyl(extHouses, 0.08, 2.0, 1.2, 4, ctx.createCelMat({colorHex: 0xef9c82, flatness: 0.82, isOutdoor: true}), -4.4, 2.8, -9.2, P.inkWarm);
  r1.rotation.y = Math.PI / 4;
  ctx.addBox(extHouses, 2.4, 2.1, 2.2, ctx.createCelMat({colorHex: 0xebe4f7, flatness: 0.84, isOutdoor: true}), -1.2, 1.05, -9.4, 0x7b6b96);
  const r2 = ctx.addCyl(extHouses, 0.08, 1.9, 1.15, 4, ctx.createCelMat({colorHex: 0xb6a4d8, flatness: 0.82, isOutdoor: true}), -1.2, 2.65, -9.4, 0x7b6b96);
  r2.rotation.y = Math.PI / 4;
  ctx.root.add(extHouses);

  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  // ---- CHECKERBOARD PEACH & CREAM TILE FLOOR ----
  const checkerTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        const n = 4;
        const sw = w / n;
        const sh = h / n;
        for (let r = 0; r < n; r++) {
          for (let col = 0; col < n; col++) {
            c.fillStyle = (r + col) % 2 === 0 ? '#fef6e6' : '#f2b594';
            c.fillRect(col * sw, r * sh, sw, sh);
            c.strokeStyle = 'rgba(176, 118, 82, 0.25)';
            c.lineWidth = 3;
            c.strokeRect(col * sw, r * sh, sw, sh);
          }
        }
      },
      512,
      512,
      4.5,
      4.5,
    ),
  );
  const floorMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: checkerTex,
    shadowTintHex: 0xdca07c,
    flatness: 0.86,
    sunPool: true,
    sunDir: [-0.55, 0.72, -0.25],
  });
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'bakery_checker_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  // Cozy braided pastel mat in front of pastry counter (y >= 0.025)
  const cafeMat = new THREE.Group();
  cafeMat.name = 'bakery_cafe_mat';
  cafeMat.position.set(1.2, 0.026, -2.55);
  const matTex = ctx.trackTex(
    createPaintedCanvasTex(maxAnisotropy, (c, w, h) => {
      c.fillStyle = '#fae8c8';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#9ad8b6';
      c.lineWidth = 24;
      c.strokeRect(18, 18, w - 36, h - 36);
      c.strokeStyle = '#ec8f73';
      c.lineWidth = 10;
      c.strokeRect(42, 42, w - 84, h - 84);
    }, 384, 192),
  );
  ctx.addBox(cafeMat, 2.8, 0.02, 1.05, ctx.createCelMat({colorHex: 0xffffff, map: matTex, flatness: 0.88}), 0, 0, 0, P.inkWarm);
  ctx.root.add(cafeMat);

  // ---- STRIPED YELLOW WALLPAPER & MINT/CORAL WAINSCOTING ----
  const yellowStripeTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        const stripes = 8;
        const sw = w / stripes;
        for (let i = 0; i < stripes; i++) {
          c.fillStyle = i % 2 === 0 ? '#fbf2c4' : '#f5e6a8';
          c.fillRect(i * sw, 0, sw, h);
        }
      },
      256,
      256,
      3.5,
      1,
    ),
  );
  const wallMat = ctx.createCelMat({colorHex: 0xffffff, map: yellowStripeTex, shadowTintHex: 0xe6d294, flatness: 0.86});

  const wainscotStripeTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        // Alternating wide mint & coral beadboard blocks matching 2.5D plate!
        c.fillStyle = '#9ad8b6';
        c.fillRect(0, 0, w / 2, h);
        c.fillStyle = '#ec8f73';
        c.fillRect(w / 2, 0, w / 2, h);
        c.fillStyle = 'rgba(139, 86, 54, 0.22)';
        for (let x = 0; x < w; x += 32) {
          c.fillRect(x, 0, 2.5, h);
        }
      },
      256,
      256,
      4.0,
      1,
    ),
  );
  const wainscotMat = ctx.createCelMat({colorHex: 0xffffff, map: wainscotStripeTex, shadowTintHex: 0xc27e66, flatness: 0.82});
  const mintRailMat = ctx.createCelMat({colorHex: P.wainscotMint, shadowTintHex: 0x78b896, flatness: 0.82});
  const oakMat = ctx.createCelMat({colorHex: P.woodOak, shadowTintHex: P.woodDark, flatness: 0.78});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfdf5e2, shadowTintHex: 0xe8dac0, flatness: 0.88});

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  const wainscotH = 1.28;
  // North wall with arched window cutout at x = -2.85
  const winX = -2.85;
  const winW = 2.05;
  const winBotY = 1.08;
  const winTopY = 3.55;
  const wLeftLen = winX - winW / 2 - -halfW;
  const wRightLen = halfW - (winX + winW / 2);

  ctx.addBox(arch, W, winBotY, 0.2, wainscotMat, 0, winBotY / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, wLeftLen, wainscotH - winBotY, 0.2, wainscotMat, -halfW + wLeftLen / 2, winBotY + (wainscotH - winBotY) / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, wRightLen, wainscotH - winBotY, 0.2, wainscotMat, halfW - wRightLen / 2, winBotY + (wainscotH - winBotY) / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, wLeftLen, 0.12, 0.24, mintRailMat, -halfW + wLeftLen / 2, wainscotH + 0.04, -halfD + 0.02, P.inkWarm);
  ctx.addBox(arch, wRightLen, 0.12, 0.24, mintRailMat, halfW - wRightLen / 2, wainscotH + 0.04, -halfD + 0.02, P.inkWarm);
  ctx.addBox(arch, W, 0.18, 0.24, oakMat, 0, 0.09, -halfD + 0.02, P.inkWarm);
  // Upper North wall around window
  ctx.addBox(arch, wLeftLen, H - wainscotH, 0.18, wallMat, -halfW + wLeftLen / 2, wainscotH + (H - wainscotH) / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, wRightLen, H - wainscotH, 0.18, wallMat, halfW - wRightLen / 2, wainscotH + (H - wainscotH) / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, winW, H - winTopY, 0.18, wallMat, winX, winTopY + (H - winTopY) / 2, -halfD, P.inkWarm);

  // West, East, South walls
  for (const side of [-1, 1]) {
    ctx.addBox(arch, 0.2, wainscotH, D, wainscotMat, side * halfW, wainscotH / 2, 0, P.inkWarm);
    ctx.addBox(arch, 0.24, 0.12, D, mintRailMat, side * (halfW - 0.02), wainscotH + 0.04, 0, P.inkWarm);
    ctx.addBox(arch, 0.24, 0.18, D, oakMat, side * (halfW - 0.02), 0.09, 0, P.inkWarm);
    ctx.addBox(arch, 0.18, H - wainscotH, D, wallMat, side * halfW, wainscotH + (H - wainscotH) / 2, 0, P.inkWarm);
  }
  ctx.addBox(arch, W, wainscotH, 0.2, wainscotMat, 0, wainscotH / 2, halfD, P.inkWarm);
  ctx.addBox(arch, W, 0.12, 0.24, mintRailMat, 0, wainscotH + 0.04, halfD - 0.02, P.inkWarm);
  ctx.addBox(arch, W, 0.18, 0.24, oakMat, 0, 0.09, halfD - 0.02, P.inkWarm);
  ctx.addBox(arch, W, H - wainscotH, 0.18, wallMat, 0, wainscotH + (H - wainscotH) / 2, halfD, P.inkWarm);

  // ---- ARCHED AWNING WINDOW (NORTH-LEFT) ----
  const winGroup = new THREE.Group();
  winGroup.name = 'bakery_arched_window';
  winGroup.position.set(winX, winBotY, -halfD + 0.05);
  ctx.addBox(winGroup, winW + 0.3, 0.15, 0.34, oakMat, 0, 0.04, 0.08, P.inkWarm);
  ctx.addBox(winGroup, 0.15, 1.52, 0.24, oakMat, -winW / 2 + 0.07, 0.82, 0.04, P.inkWarm);
  ctx.addBox(winGroup, 0.15, 1.52, 0.24, oakMat, winW / 2 - 0.07, 0.82, 0.04, P.inkWarm);
  const archFrame = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(winW / 2 - 0.04, 0.085, 10, 24, Math.PI)), oakMat);
  archFrame.position.set(0, 1.56, 0.05);
  ctx.addInkEdges(archFrame, P.inkWarm, 34, 0.65);
  winGroup.add(archFrame);

  // Scalloped coral & cream arched canopy inside window matching the 2.5D plate!
  const coralAwn = ctx.createCelMat({colorHex: P.awningCoral, shadowTintHex: 0xcc6e54, flatness: 0.84});
  const creamAwn = ctx.createCelMat({colorHex: P.awningCream, shadowTintHex: 0xe4d4b4, flatness: 0.88});
  const stripeCount = 5;
  const sw = (winW - 0.22) / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const sx = -(winW - 0.22) / 2 + sw * (i + 0.5);
    const mat = i % 2 === 0 ? coralAwn : creamAwn;
    const flap = ctx.addBox(winGroup, sw, 0.65, 0.14, mat, sx, 1.88, 0.14, P.inkWarm);
    flap.rotation.x = 0.22;
    ctx.addSphere(winGroup, sw * 0.48, mat, sx, 1.55, 0.2, P.inkWarm, [1.0, 0.65, 0.7]);
  }
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(220, 246, 255, 0.2)'));
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({map: glassTex, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false}),
  );
  const winPane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(winW - 0.24, 1.52)), glassMat);
  winPane.position.set(0, 0.82, 0.02);
  winGroup.add(winPane);
  // Window sill accessory: potted herb & mini croissant plate!
  buildPottedPlant(ctx, winGroup, -0.58, 0.11, 0.12, 0.68, 0xf2b594, P.inkWarm);
  buildCroissant3D(ctx, winGroup, 0.55, 0.12, 0.12, 0.2);
  ctx.root.add(winGroup);

  // ---- "HALO BAKERY" CHALKBOARD MENU (NORTH-CENTER) ----
  const menuGroup = new THREE.Group();
  menuGroup.name = 'bakery_menu_chalkboard';
  const menuTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#43484c';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#687076';
        c.lineWidth = 6;
        c.strokeRect(10, 10, w - 20, h - 20);
        c.fillStyle = '#fef3c8';
        c.textAlign = 'center';
        c.font = '900 54px "Nunito", sans-serif';
        c.fillText('HALO BAKERY', w / 2, 74);
        c.fillStyle = '#f2cc88';
        c.fillRect(72, 92, w - 144, 5);
        c.font = '800 28px "Nunito", sans-serif';
        c.fillText("TODAY'S BAKES:", w / 2, 134);
        c.textAlign = 'left';
        c.fillStyle = '#fff9ec';
        c.font = '700 32px "Nunito", sans-serif';
        const items = [
          ['Croissants', '$4'],
          ['Cupcakes', '$5'],
          ['Sourdough', '$8'],
          ['Coffee', '$5'],
        ];
        items.forEach(([label, price], idx) => {
          const y = 188 + idx * 54;
          c.fillText(label, 96, y);
          c.fillText(price, w - 132, y);
        });
      },
      512,
      416,
    ),
  );
  ctx.addBox(menuGroup, 2.38, 1.76, 0.12, oakMat, -0.05, 2.86, -halfD + 0.12, P.inkWarm);
  ctx.addBox(menuGroup, 2.16, 1.54, 0.14, ctx.createCelMat({colorHex: 0xffffff, map: menuTex, flatness: 0.92}), -0.05, 2.86, -halfD + 0.13, P.inkWarm);
  ctx.root.add(menuGroup);

  // ---- NORTH-RIGHT 3-TIER WALL SHELVES WITH 3D FLOUR/SUGAR JARS, BREAD BASKETS & PLANT ----
  const wallShelves = new THREE.Group();
  wallShelves.name = 'bakery_wall_shelves';
  const jarGlassMat = ctx.createCelMat({colorHex: 0xeef8fc, shadowTintHex: 0xcce2ec, flatness: 0.88});
  const lidPinkMat = ctx.createCelMat({colorHex: 0xf4a6a6, shadowTintHex: 0xd48080, flatness: 0.82});
  const lidMintMat = ctx.createCelMat({colorHex: 0x9cd8d2, shadowTintHex: 0x76b8b0, flatness: 0.82});

  for (let s = 0; s < 3; s++) {
    const sy = 2.02 + s * 0.66;
    ctx.addBox(wallShelves, 2.48, 0.1, 0.38, oakMat, 2.85, sy, -halfD + 0.24, P.inkWarm);
    for (const bx of [1.88, 3.82]) {
      ctx.addBox(wallShelves, 0.1, 0.22, 0.28, oakMat, bx, sy - 0.15, -halfD + 0.2, P.inkWarm);
    }
  }
  // Top shelf: FLOUR jar, SUGAR jar, spice jar, trailing potted plant
  ctx.addCyl(wallShelves, 0.16, 0.16, 0.42, 12, jarGlassMat, 2.0, 3.6, -halfD + 0.26, P.inkWarm);
  ctx.addCyl(wallShelves, 0.14, 0.14, 0.08, 12, lidPinkMat, 2.0, 3.84, -halfD + 0.26, P.inkWarm);
  ctx.addCyl(wallShelves, 0.14, 0.14, 0.34, 12, jarGlassMat, 2.45, 3.56, -halfD + 0.26, P.inkWarm);
  ctx.addCyl(wallShelves, 0.12, 0.12, 0.07, 12, lidMintMat, 2.45, 3.76, -halfD + 0.26, P.inkWarm);
  ctx.addCyl(wallShelves, 0.11, 0.11, 0.26, 12, jarGlassMat, 2.82, 3.52, -halfD + 0.26, P.inkWarm);
  ctx.addCyl(wallShelves, 0.1, 0.1, 0.06, 12, lidPinkMat, 2.82, 3.68, -halfD + 0.26, P.inkWarm);
  buildPottedPlant(ctx, wallShelves, 3.58, 3.39, -halfD + 0.28, 0.92, 0xfef4de, P.inkWarm);

  // Middle shelf: Woven bread basket with loaves + "FRESH BAKES DAILY" mini sign
  buildWovenBasket3D(ctx, wallShelves, 2.32, 2.73, -halfD + 0.28, 0.88, 0.22, 0.34, 'bread');
  const dailyTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#44484d';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#fff6e0';
        c.textAlign = 'center';
        c.font = '800 36px "Nunito", sans-serif';
        c.fillText('FRESH BAKES', w / 2, 58);
        c.fillText('DAILY', w / 2, 102);
      },
      280,
      140,
    ),
  );
  ctx.addBox(wallShelves, 0.82, 0.42, 0.08, oakMat, 3.38, 2.94, -halfD + 0.28, P.inkWarm);
  ctx.addBox(wallShelves, 0.72, 0.32, 0.09, ctx.createCelMat({colorHex: 0xffffff, map: dailyTex, flatness: 0.92}), 3.38, 2.94, -halfD + 0.29, P.inkWarm);

  // Bottom shelf: 2 mini jars, bread basket with buns, large cookie jar
  ctx.addCyl(wallShelves, 0.1, 0.1, 0.26, 10, jarGlassMat, 1.98, 2.2, -halfD + 0.26, P.inkWarm);
  ctx.addCyl(wallShelves, 0.09, 0.09, 0.06, 10, lidMintMat, 1.98, 2.36, -halfD + 0.26, P.inkWarm);
  buildWovenBasket3D(ctx, wallShelves, 2.75, 2.07, -halfD + 0.28, 0.82, 0.2, 0.32, 'bread');
  ctx.addCyl(wallShelves, 0.15, 0.15, 0.36, 12, jarGlassMat, 3.55, 2.25, -halfD + 0.26, P.inkWarm);
  ctx.addCyl(wallShelves, 0.13, 0.13, 0.07, 12, lidPinkMat, 3.55, 2.46, -halfD + 0.26, P.inkWarm);
  ctx.root.add(wallShelves);

  // ---- HERO 3D PASTRY DISPLAY CASE, CAKES, CUPCAKES, CROISSANTS, DONUTS, ESPRESSO MACHINE & REGISTER ----
  const counter = new THREE.Group();
  counter.name = 'bakery_pastry_showcase_3d';
  counter.position.set(1.55, 0, -4.42);
  const creamCounterMat = ctx.createCelMat({colorHex: 0xfef4dc, shadowTintHex: 0xe6d4b2, flatness: 0.84});
  const counterTopMat = ctx.createCelMat({colorHex: P.woodOak, shadowTintHex: P.woodDark, flatness: 0.78});
  const displayGlassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({map: glassTex, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false}),
  );

  ctx.addSoftShadowDisc(counter, 0, 0, 2.65, 0.72);
  // Main counter cabinet body + beadboard panels + wood countertop
  ctx.addBox(counter, 4.95, 0.92, 1.05, creamCounterMat, 0, 0.46, 0, P.inkWarm);
  ctx.addBox(counter, 5.1, 0.1, 1.18, counterTopMat, 0, 0.96, 0, P.inkWarm);
  for (let p = -2; p <= 2; p++) {
    ctx.addBox(counter, 0.82, 0.64, 0.06, mintRailMat, p * 0.96, 0.46, 0.53, P.inkWarm);
  }

  // Curved glass pastry showcase on the left-center of the counter (x = -1.15..+0.95)
  ctx.addBox(counter, 2.35, 0.05, 0.88, creamCounterMat, -0.45, 1.02, 0.04, P.inkWarm);
  ctx.addBox(counter, 2.25, 0.04, 0.62, creamCounterMat, -0.45, 1.34, -0.02, P.inkWarm);
  // Glass front & top panels + oak end pillars
  ctx.addBox(counter, 0.07, 0.68, 0.88, oakMat, -1.62, 1.36, 0.04, P.inkWarm);
  ctx.addBox(counter, 0.07, 0.68, 0.88, oakMat, 0.72, 1.36, 0.04, P.inkWarm);
  const frontGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.3, 0.66)), displayGlassMat);
  frontGlass.position.set(-0.45, 1.36, 0.48);
  counter.add(frontGlass);
  const topGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.3, 0.86)), displayGlassMat);
  topGlass.rotation.x = -Math.PI / 2;
  topGlass.position.set(-0.45, 1.7, 0.04);
  counter.add(topGlass);

  // PASTRIES INSIDE SHOWCASE — Bottom Tier: 2-tier strawberry cake, plate of 4 glazed donuts, 3 croissants!
  const plateMat = ctx.createCelMat({colorHex: 0xffffff, shadowTintHex: 0xe6e0d4, flatness: 0.9});
  const cakePinkMat = ctx.createCelMat({colorHex: P.cakePink, shadowTintHex: 0xdc92a4, flatness: 0.86});
  const cakeCreamMat = ctx.createCelMat({colorHex: P.cakeCream, shadowTintHex: 0xe6d8be, flatness: 0.9});
  const berryMat = ctx.createCelMat({colorHex: 0xe95f5c, shadowTintHex: 0xc23e3e, flatness: 0.78});
  // Pedestal 2-tier Strawberry Cake
  ctx.addCyl(counter, 0.24, 0.22, 0.03, 16, plateMat, -1.2, 1.06, 0.06, P.inkWarm);
  ctx.addCyl(counter, 0.2, 0.2, 0.14, 16, cakePinkMat, -1.2, 1.15, 0.06, P.inkWarm);
  ctx.addCyl(counter, 0.13, 0.13, 0.11, 14, cakeCreamMat, -1.2, 1.27, 0.06, P.inkWarm);
  for (let b = 0; b < 5; b++) {
    const ba = (b / 5) * Math.PI * 2;
    ctx.addSphere(counter, 0.025, berryMat, -1.2 + Math.cos(ba) * 0.08, 1.34, 0.06 + Math.sin(ba) * 0.08, 0x7c2a28);
  }
  // Tray of 4 colorful glazed donuts
  ctx.addBox(counter, 0.66, 0.03, 0.44, oakMat, -0.46, 1.05, 0.08, P.inkWarm);
  buildDonut3D(ctx, counter, -0.62, 1.065, -0.02, 0xf8aec2);
  buildDonut3D(ctx, counter, -0.32, 1.065, -0.02, 0x9c6b4e);
  buildDonut3D(ctx, counter, -0.62, 1.065, 0.18, 0x9ee0c2);
  buildDonut3D(ctx, counter, -0.32, 1.065, 0.18, 0xffe484);
  // Tray of 3 golden croissants
  ctx.addBox(counter, 0.62, 0.03, 0.44, oakMat, 0.28, 1.05, 0.08, P.inkWarm);
  buildCroissant3D(ctx, counter, 0.14, 1.065, -0.02, 0.15);
  buildCroissant3D(ctx, counter, 0.42, 1.065, 0.04, -0.2);
  buildCroissant3D(ctx, counter, 0.26, 1.065, 0.18, 0.05);

  // PASTRIES INSIDE SHOWCASE — Upper Tier: Row of 5 cupcakes + braided baguette basket
  const cupcakeColors = [0xf8b2c4, 0x9ee0c4, 0xffe48e, 0xd4bcf2, 0xf8c298];
  for (let c = 0; c < 5; c++) {
    buildCupcake3D(ctx, counter, -1.32 + c * 0.26, 1.36, 0.02, cupcakeColors[c]);
  }
  buildWovenBasket3D(ctx, counter, 0.28, 1.36, -0.02, 0.56, 0.13, 0.3, 'bread');

  // SCULPTED RETRO ESPRESSO MACHINE + CUPS + CASH REGISTER (right side of counter)
  const espressoMat = ctx.createCelMat({colorHex: P.espressoMint, shadowTintHex: 0x62ad96, flatness: 0.76});
  const chromeMat = ctx.createCelMat({colorHex: 0xe2ebf2, shadowTintHex: 0xb4c6d4, flatness: 0.78});
  ctx.addBox(counter, 0.78, 0.52, 0.52, espressoMat, 1.35, 1.27, -0.08, 0x4b7e6e);
  ctx.addBox(counter, 0.72, 0.12, 0.56, chromeMat, 1.35, 1.07, -0.04, 0x667888);
  ctx.addBox(counter, 0.78, 0.14, 0.58, espressoMat, 1.35, 1.54, -0.04, 0x4b7e6e);
  // Portafilter handle + coffee cups beneath
  ctx.addCyl(counter, 0.05, 0.045, 0.08, 10, chromeMat, 1.2, 1.44, 0.18, 0x566878);
  ctx.addCyl(counter, 0.05, 0.045, 0.08, 10, chromeMat, 1.5, 1.44, 0.18, 0x566878);
  ctx.addCyl(counter, 0.05, 0.045, 0.08, 10, plateMat, 1.2, 1.18, 0.14, P.inkWarm);
  ctx.addCyl(counter, 0.05, 0.045, 0.08, 10, plateMat, 1.5, 1.18, 0.14, P.inkWarm);
  // Stacked ceramic cups on espresso warmer top
  for (let u = 0; u < 3; u++) {
    ctx.addCyl(counter, 0.05, 0.042, 0.075, 10, plateMat, 1.12 + u * 0.16, 1.65, -0.08, P.inkWarm);
  }
  // Vintage pastel peach Cash Register
  const regMat = ctx.createCelMat({colorHex: 0xf4b28e, shadowTintHex: 0xd08c68, flatness: 0.78});
  ctx.addBox(counter, 0.52, 0.16, 0.44, regMat, 2.08, 1.09, 0.06, P.inkWarm);
  ctx.addBox(counter, 0.44, 0.24, 0.32, regMat, 2.08, 1.28, -0.02, P.inkWarm);
  ctx.addBox(counter, 0.28, 0.14, 0.05, ctx.createCelMat({colorHex: 0xdaf4fc, flatness: 0.92}), 2.08, 1.48, -0.04, P.inkWarm);
  ctx.root.add(counter);

  // ---- COZY BISTRO TABLES WITH TEAPOTS, MUGS & CAKES (4 FULL TABLES / 8 CHAIRS, CLEAR OF POPO) ----
  const bistroZone = new THREE.Group();
  bistroZone.name = 'bakery_bistro_tables';
  buildBistroTableSet(ctx, bistroZone, -3.45, -1.4, P.wainscotMint, 0xf8b2c4).name = 'bakery_bistro_table_1';
  buildBistroTableSet(ctx, bistroZone, 3.45, -0.7, P.wainscotCoral, 0xffe486).name = 'bakery_bistro_table_2';
  buildBistroTableSet(ctx, bistroZone, -3.45, 1.75, P.wainscotCoral, 0x9ee0c4).name = 'bakery_bistro_table_3';
  buildBistroTableSet(ctx, bistroZone, 3.45, 1.85, P.wainscotMint, 0xd4bcf2).name = 'bakery_bistro_table_4';
  ctx.root.add(bistroZone);

  // ---- WEST & EAST WALL ART, EXTRA JARS SHELVES & FESTIVE BUNTING ----
  const decor = new THREE.Group();
  decor.name = 'bakery_wall_decor';
  buildPastelBunting(
    ctx,
    decor,
    new THREE.Vector3(-halfW + 0.14, 3.92, -halfD + 0.18),
    new THREE.Vector3(-halfW + 0.14, 3.92, -1.8),
    0.58,
    7,
    [P.awningCoral, P.wainscotMint, P.awningCream],
    P.inkWarm,
  );
  buildPastelBunting(
    ctx,
    decor,
    new THREE.Vector3(halfW - 0.14, 3.92, -halfD + 0.18),
    new THREE.Vector3(halfW - 0.14, 3.92, -1.8),
    0.58,
    7,
    [P.awningCoral, P.awningCream, P.wainscotMint],
    P.inkWarm,
  );
  // Framed bakery portrait on West wall
  ctx.addBox(decor, 0.1, 0.92, 0.72, oakMat, -halfW + 0.12, 2.45, -3.55, P.inkWarm);
  ctx.addBox(decor, 0.11, 0.74, 0.56, ctx.createCelMat({colorHex: 0xfef5dc, flatness: 0.9}), -halfW + 0.13, 2.45, -3.55, P.inkWarm);
  // East wall extra pastry ingredient shelves with cookie tins
  for (const sy of [2.15, 2.85]) {
    ctx.addBox(decor, 0.34, 0.09, 1.85, oakMat, halfW - 0.22, sy, -3.4, P.inkWarm);
  }
  ctx.addBox(decor, 0.24, 0.28, 0.28, mintRailMat, halfW - 0.24, 3.04, -3.8, P.inkWarm);
  ctx.addBox(decor, 0.24, 0.34, 0.28, coralAwn, halfW - 0.24, 3.07, -3.3, P.inkWarm);
  ctx.addCyl(decor, 0.11, 0.11, 0.26, 10, jarGlassMat, halfW - 0.24, 2.34, -3.65, P.inkWarm);
  ctx.addCyl(decor, 0.11, 0.11, 0.26, 10, jarGlassMat, halfW - 0.24, 2.34, -3.15, P.inkWarm);
  ctx.root.add(decor);

  // ---- SOUTH WALL: WARM BRICK BAKERY OVEN + ROLLING PASTRY RACK (BEHIND FRONT CAMERA) ----
  const southBakery = new THREE.Group();
  southBakery.name = 'bakery_south_oven_zone';
  const ovenBrickMat = ctx.createCelMat({colorHex: 0xe69578, shadowTintHex: 0xc27258, flatness: 0.8});
  const glowMat = ctx.createCelMat({colorHex: 0xffd078, shadowTintHex: 0xf09c44, flatness: 0.94, emissiveBoost: 0.32});
  ctx.registerEmissiveLampMat(glowMat, 0.24, 0.9);
  ctx.addSoftShadowDisc(southBakery, -3.05, 4.78, 1.25, 0.65);
  ctx.addBox(southBakery, 2.25, 2.15, 1.12, ovenBrickMat, -3.05, 1.08, 4.82, P.inkWarm);
  ctx.addBox(southBakery, 1.15, 0.85, 0.2, glowMat, -3.05, 1.32, 4.24, P.inkWarm);
  ctx.addCyl(southBakery, 0.34, 0.42, 1.35, 12, ovenBrickMat, -3.05, 2.82, 4.82, P.inkWarm);

  // Rolling 4-tier wooden pastry cooling rack loaded with pies & loaves (South-East)
  ctx.addSoftShadowDisc(southBakery, 3.25, 4.78, 1.05, 0.52);
  for (const rx of [2.35, 4.15]) {
    ctx.addBox(southBakery, 0.08, 2.15, 0.72, oakMat, rx, 1.12, 4.82, P.inkWarm);
  }
  for (let tier = 0; tier < 4; tier++) {
    const ty = 0.45 + tier * 0.5;
    ctx.addBox(southBakery, 1.82, 0.06, 0.68, oakMat, 3.25, ty, 4.82, P.inkWarm);
    buildWovenBasket3D(ctx, southBakery, 2.82, ty + 0.03, 4.82, 0.68, 0.14, 0.42, 'bread');
    buildCroissant3D(ctx, southBakery, 3.65, ty + 0.04, 4.82, 0.1);
  }
  ctx.root.add(southBakery);

  // ---- HANGING WOVEN PENDANT LAMPS ----
  const lamps = new THREE.Group();
  lamps.name = 'bakery_pendant_lamps';
  const bulbMat = ctx.createCelMat({colorHex: 0xfff6cf, shadowTintHex: 0xf4dc96, flatness: 0.94, emissiveBoost: 0.18});
  ctx.registerEmissiveLampMat(bulbMat, 0.15, 0.86);
  for (const lx of [-2.4, 2.2]) {
    ctx.addCyl(lamps, 0.02, 0.02, 0.72, 8, oakMat, lx, H - 0.36, -1.2, P.inkWarm);
    ctx.addCyl(lamps, 0.16, 0.42, 0.32, 14, ctx.createCelMat({colorHex: 0xf2cb8e, flatness: 0.82}), lx, H - 0.82, -1.2, P.inkWarm);
    ctx.addSphere(lamps, 0.12, bulbMat, lx, H - 0.96, -1.2, null);
  }
  ctx.root.add(lamps);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. SUPERMARKET KOTA (`supermarket_mart`)
// ============================================================================

export const FULL3D_SUPERMARKET_25D_PALETTE = {
  wallMint: 0xc8eee0,
  wallMintShadow: 0xa4d8c6,
  ceilingCream: 0xf8f1d4,
  terrazzoBase: 0xf6e8c8,
  shelfCream: 0xfef5df,
  shelfOak: 0xdeb07e,
  signPink: 0xf9e4e2,
  cartCoral: 0xf08472,
  cartSteel: 0xc4d4e2,
  fridgeMint: 0xaadcc8,
  inkWarm: 0x8b6246,
} as const;

export function computeFull3DSupermarketBounds(floorY: number): Full3DRoomBounds {
  const width = 11.4;
  const depth = 11.6;
  const height = 4.65;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 45,
    defaultRadius: 3.85,
    minDistance: 2.15,
    maxDistance: 4.25,
    targetY: floorY + 1.18,
    cameraY: floorY + 1.5,
  };
}

export function getFull3DSupermarketFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'north_grocery_shelves', minX: -5.4, maxX: 3.25, minZ: -5.7, maxZ: -4.45},
    {id: 'west_cereal_shelves', minX: -5.6, maxX: -4.45, minZ: -4.45, maxZ: 3.6},
    {id: 'east_bakery_shelves', minX: 4.45, maxX: 5.6, minZ: -3.25, maxZ: 3.4},
    {id: 'produce_crate_island_west', minX: -3.95, maxX: -2.25, minZ: -2.05, maxZ: -0.35},
    {id: 'shopping_cart_east', minX: 2.15, maxX: 3.85, minZ: -2.1, maxZ: -0.45},
    {id: 'checkout_counter_south', minX: -2.65, maxX: 0.95, minZ: 4.15, maxZ: 5.55},
    {id: 'beverage_fridge_se', minX: 1.85, maxX: 4.55, minZ: 4.35, maxZ: 5.65},
  ];
}

/** Hanging supermarket aisle sign suspended by pastel ropes and beads matching the 2.5D plate. */
function buildHangingAisleSign(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  anisotropy: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  label: string,
  textHex: string,
  width = 1.95,
): THREE.Group {
  const P = FULL3D_SUPERMARKET_25D_PALETTE;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const signTex = ctx.trackTex(
    createPaintedCanvasTex(
      anisotropy,
      (c, w, h) => {
        c.fillStyle = '#fef2ec';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#c89b86';
        c.lineWidth = 10;
        c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = textHex;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = '900 64px "Nunito", sans-serif';
        c.fillText(label, w / 2, h / 2 + 2);
      },
      420,
      144,
    ),
  );
  ctx.addBox(g, width, 0.56, 0.1, ctx.createCelMat({colorHex: 0xffffff, map: signTex, flatness: 0.92}), 0, 0, 0, P.inkWarm);
  // Suspension ropes + pastel decorative beads
  const ropeMat = ctx.createCelMat({colorHex: 0xe6b884, flatness: 0.84});
  const beadA = ctx.createCelMat({colorHex: 0x9cd8b8, flatness: 0.88});
  const beadB = ctx.createCelMat({colorHex: 0xf6a8b8, flatness: 0.88});
  for (const rx of [-width * 0.36, width * 0.36]) {
    ctx.addCyl(g, 0.025, 0.025, 1.35, 8, ropeMat, rx, 0.95, 0, P.inkWarm);
    ctx.addSphere(g, 0.085, rx < 0 ? beadA : beadB, rx, 0.32, 0.04, P.inkWarm);
  }
  parent.add(g);
  return g;
}

/** Sculpted 3D Supermarket Shopping Cart (Troli Belanja) loaded with 3D groceries! */
function buildShoppingCart3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
): THREE.Group {
  const P = FULL3D_SUPERMARKET_25D_PALETTE;
  const cart = new THREE.Group();
  cart.name = 'supermarket_shopping_cart_3d';
  cart.position.set(x, 0, z);
  cart.rotation.y = rotY;

  const steelMat = ctx.createCelMat({colorHex: P.cartSteel, shadowTintHex: 0x92a8bc, flatness: 0.78});
  const coralMat = ctx.createCelMat({colorHex: P.cartCoral, shadowTintHex: 0xc86252, flatness: 0.78});
  const wheelMat = ctx.createCelMat({colorHex: 0x5c6672, shadowTintHex: 0x3e4650, flatness: 0.8});

  ctx.addSoftShadowDisc(cart, 0, 0, 0.72, 0.48);
  // Lower chassis frame + 4 swivel wheels
  ctx.addBox(cart, 1.05, 0.05, 0.56, steelMat, 0, 0.18, 0, 0x627488);
  for (const wx of [-0.42, 0.42]) {
    for (const wz of [-0.24, 0.24]) {
      const w = ctx.addCyl(cart, 0.08, 0.08, 0.05, 12, wheelMat, wx, 0.08, wz, 0x384048);
      w.rotation.x = Math.PI / 2;
      ctx.addCyl(cart, 0.022, 0.022, 0.14, 8, steelMat, wx, 0.14, wz, 0x627488);
    }
  }
  // Angled push frame + coral handle bar
  const pushL = ctx.addCyl(cart, 0.026, 0.026, 0.94, 8, steelMat, -0.52, 0.62, -0.27, 0x627488);
  pushL.rotation.z = 0.22;
  const pushR = ctx.addCyl(cart, 0.026, 0.026, 0.94, 8, steelMat, -0.52, 0.62, 0.27, 0x627488);
  pushR.rotation.z = 0.22;
  const handle = ctx.addCyl(cart, 0.036, 0.036, 0.6, 12, coralMat, -0.62, 1.04, 0, 0x8c3c32);
  handle.rotation.x = Math.PI / 2;

  // Wire basket tray (bottom + 4 slatted rails)
  ctx.addBox(cart, 1.02, 0.04, 0.58, steelMat, 0.04, 0.54, 0, 0x627488);
  for (const gy of [0.68, 0.84, 0.98]) {
    ctx.addBox(cart, 1.04, 0.03, 0.03, steelMat, 0.04, gy, -0.29, 0x627488);
    ctx.addBox(cart, 1.04, 0.03, 0.03, steelMat, 0.04, gy, 0.29, 0x627488);
    ctx.addBox(cart, 0.03, 0.03, 0.58, steelMat, 0.55, gy, 0, 0x627488);
    ctx.addBox(cart, 0.03, 0.03, 0.58, steelMat, -0.46, gy, 0, 0x627488);
  }
  for (const vx of [-0.25, 0.0, 0.25, 0.45]) {
    ctx.addBox(cart, 0.025, 0.46, 0.025, steelMat, vx, 0.76, -0.29, null);
    ctx.addBox(cart, 0.025, 0.46, 0.025, steelMat, vx, 0.76, 0.29, null);
  }
  // Groceries inside the cart: watermelon, cereal box, milk carton & baguette!
  ctx.addSphere(cart, 0.16, ctx.createCelMat({colorHex: 0x74b870, shadowTintHex: 0x529252, flatness: 0.82}), 0.26, 0.72, -0.06, 0x3f6e40, [1.2, 0.92, 0.95]);
  ctx.addBox(cart, 0.22, 0.34, 0.12, ctx.createCelMat({colorHex: 0xf8db7a, flatness: 0.86}), -0.18, 0.74, -0.1, P.inkWarm);
  ctx.addBox(cart, 0.14, 0.28, 0.14, ctx.createCelMat({colorHex: 0xaadcf6, flatness: 0.88}), -0.15, 0.72, 0.12, 0x527c98);
  const bag = ctx.addCyl(cart, 0.048, 0.048, 0.48, 10, ctx.createCelMat({colorHex: 0xe4a258, flatness: 0.8}), 0.1, 0.84, 0.16, P.inkWarm);
  bag.rotation.z = -0.48;

  parent.add(cart);
  return cart;
}

export function buildFull3DSupermarket(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DSupermarketBounds(floorY);
  const {width: W, depth: D, height: H, halfW, halfD} = bounds;
  const P = FULL3D_SUPERMARKET_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_supermarket_mart', floorY, [-3.5, 3.5, -3.5, 3.5], [0, H - 0.4, 0]);

  ctx.buildSkyAndBackyard({
    seed: 7202,
    fenceNorthZ: -10.5,
    fenceWestX: -10.5,
  });

  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  // ---- CREAM TERRAZZO SPECKLED TILE FLOOR ----
  const terrazzoTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#f6e9ca';
        c.fillRect(0, 0, w, h);
        const rand = mulberry32(8821);
        const specks = ['#e4c594', '#d8b27c', '#fff7e4', '#cfa874', '#e8d0a4'];
        for (let i = 0; i < 240; i++) {
          c.fillStyle = specks[Math.floor(rand() * specks.length)];
          c.beginPath();
          c.ellipse(rand() * w, rand() * h, 2 + rand() * 5, 1.5 + rand() * 3.5, rand() * Math.PI, 0, Math.PI * 2);
          c.fill();
        }
        c.strokeStyle = 'rgba(176, 134, 92, 0.32)';
        c.lineWidth = 3;
        c.strokeRect(2, 2, w / 2 - 2, h / 2 - 2);
        c.strokeRect(w / 2, 2, w / 2 - 2, h / 2 - 2);
        c.strokeRect(2, h / 2, w / 2 - 2, h / 2 - 2);
        c.strokeRect(w / 2, h / 2, w / 2 - 2, h / 2 - 2);
      },
      512,
      512,
      3.5,
      3.5,
    ),
  );
  const floorMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: terrazzoTex,
    shadowTintHex: 0xdcc49c,
    flatness: 0.88,
    sunPool: true,
    sunDir: [0.1, 0.95, 0.15],
  });
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'supermarket_terrazzo_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  // Pastel sunlit floor mat (y >= 0.025)
  const entryMat = new THREE.Group();
  entryMat.name = 'supermarket_entry_mat';
  entryMat.position.set(0, 0.026, -2.95);
  ctx.addBox(entryMat, 2.5, 0.018, 0.95, ctx.createCelMat({colorHex: 0xd8f0e2, flatness: 0.9}), 0, 0, 0, 0x6ea88e);
  ctx.root.add(entryMat);

  // ---- MINT WALLS & CREAM CEILING WITH TWIN SKYLIGHTS ----
  const wallMat = ctx.createCelMat({colorHex: P.wallMint, shadowTintHex: P.wallMintShadow, flatness: 0.86});
  const ceilingMat = ctx.createCelMat({colorHex: P.ceilingCream, shadowTintHex: 0xe6d8b4, flatness: 0.9});
  const skylightMat = ctx.createCelMat({
    colorHex: 0xd6f2ff,
    shadowTintHex: 0xb6e2f8,
    flatness: 0.96,
    emissiveBoost: 0.22,
  });
  ctx.registerEmissiveLampMat(skylightMat, 0.22, 0.12);
  const shelfFrameMat = ctx.createCelMat({colorHex: P.shelfCream, shadowTintHex: 0xe6d4b6, flatness: 0.84});
  const shelfWoodMat = ctx.createCelMat({colorHex: P.shelfOak, shadowTintHex: 0xba8a5c, flatness: 0.8});

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);
  // Twin recessed skylights + glowing ceiling spots
  for (const sx of [-1.8, 2.2]) {
    ctx.addBox(arch, 2.7, 0.22, 3.2, shelfFrameMat, sx, H - 0.1, -1.2, P.inkWarm);
    ctx.addBox(arch, 2.4, 0.08, 2.9, skylightMat, sx, H - 0.04, -1.2, 0x7cb2cc);
  }
  const spotMat = ctx.createCelMat({colorHex: 0xfff8dc, flatness: 0.95, emissiveBoost: 0.18});
  ctx.registerEmissiveLampMat(spotMat, 0.16, 0.78);
  for (const lx of [-3.8, 0.2, 4.1]) {
    ctx.addCyl(arch, 0.18, 0.18, 0.04, 14, spotMat, lx, H - 0.02, -3.2, P.inkWarm);
  }

  // 4 Walls + backroom doorway arch on North-East
  ctx.addBox(arch, W, H, 0.2, wallMat, 0, H / 2, -halfD, 0x7ab49e);
  ctx.addBox(arch, 0.2, H, D, wallMat, -halfW, H / 2, 0, 0x7ab49e);
  ctx.addBox(arch, 0.2, H, D, wallMat, halfW, H / 2, 0, 0x7ab49e);
  ctx.addBox(arch, W, H, 0.2, wallMat, 0, H / 2, halfD, 0x7ab49e);
  // Backroom peach doorway arch (North-East)
  ctx.addBox(arch, 1.48, 2.38, 0.12, ctx.createCelMat({colorHex: 0xfbe2c4, flatness: 0.88}), 4.15, 1.19, -halfD + 0.14, P.inkWarm);
  ctx.addBox(arch, 1.66, 0.14, 0.16, shelfWoodMat, 4.15, 2.42, -halfD + 0.16, P.inkWarm);

  // ---- HANGING AISLE SIGNS (GROCERIES, SNACKS, PRODUCE, BAKERY) ----
  const signsGroup = new THREE.Group();
  signsGroup.name = 'supermarket_aisle_signs';
  buildHangingAisleSign(ctx, signsGroup, maxAnisotropy, -3.72, 3.12, -2.95, Math.PI / 2, 'GROCERIES', '#6aaad0', 2.15);
  buildHangingAisleSign(ctx, signsGroup, maxAnisotropy, -1.75, 3.08, -4.42, 0, 'SNACKS', '#cf78a4', 1.85);
  buildHangingAisleSign(ctx, signsGroup, maxAnisotropy, 1.85, 3.08, -4.42, 0, 'PRODUCE', '#6ea86a', 2.05);
  buildHangingAisleSign(ctx, signsGroup, maxAnisotropy, 3.72, 3.12, -2.75, -Math.PI / 2, 'BAKERY', '#d88e4e', 1.9);
  ctx.root.add(signsGroup);

  // ---- NORTH WALL FULL 3-SECTION STOCKED GROCERY SHELVES (SNACKS, PANTRY & PRODUCE) ----
  const northShelves = new THREE.Group();
  northShelves.name = 'supermarket_north_shelves';
  const shelfW = 8.4;
  ctx.addSoftShadowDisc(northShelves, -1.05, -halfD + 0.58, 4.2, 0.42);
  // Thin backing board flush against North wall so stocked 3D items sit openly on the shelves
  ctx.addBox(northShelves, shelfW, 2.28, 0.08, shelfFrameMat, -1.05, 1.14, -halfD + 0.14, P.inkWarm);
  for (let div = 0; div <= 3; div++) {
    ctx.addBox(northShelves, 0.1, 2.26, 0.72, shelfWoodMat, -5.2 + div * 2.76, 1.14, -halfD + 0.46, P.inkWarm);
  }
  const shelfYs = [0.24, 0.92, 1.56, 2.24];
  for (const sy of shelfYs) {
    ctx.addBox(northShelves, shelfW, 0.08, 0.72, shelfWoodMat, -1.05, sy, -halfD + 0.46, P.inkWarm);
  }

  // Stock Section 1 (Left — SNACKS): 3D cereal/snack boxes, biscuit packs & glass jars
  const boxColors = [0xf8d87a, 0xd8b4ea, 0xf6a694, 0x9ed8b8, 0xa8d4f2];
  const boxMats = boxColors.map((hex) => ctx.createCelMat({colorHex: hex, flatness: 0.84}));
  for (let row = 0; row < 3; row++) {
    const ry = shelfYs[row] + 0.04;
    for (let i = 0; i < 7; i++) {
      const ix = -4.92 + i * 0.36;
      if (row === 2 && i >= 4) {
        ctx.addCyl(northShelves, 0.11, 0.11, 0.32, 10, boxMats[(i + row) % boxMats.length], ix, ry + 0.16, -halfD + 0.52, P.inkWarm);
        ctx.addCyl(northShelves, 0.09, 0.09, 0.05, 10, shelfFrameMat, ix, ry + 0.34, -halfD + 0.52, P.inkWarm);
      } else {
        ctx.addBox(northShelves, 0.26, 0.4 + (i % 2) * 0.09, 0.24, boxMats[(i + row * 2) % boxMats.length], ix, ry + 0.21, -halfD + 0.52, P.inkWarm);
      }
    }
  }

  // Stock Section 2 (Center — PANTRY): 3D jars, juice bottles, pasta boxes & stacked tins
  const jarMats = [0xe87c74, 0x9cd89e, 0xf6c878, 0x92c8ea].map((hex) => ctx.createCelMat({colorHex: hex, flatness: 0.84}));
  for (let row = 0; row < 3; row++) {
    const ry = shelfYs[row] + 0.04;
    for (let i = 0; i < 7; i++) {
      const ix = -2.14 + i * 0.36;
      if (row === 1) {
        ctx.addBox(northShelves, 0.25, 0.38, 0.22, boxMats[(i + 1) % boxMats.length], ix, ry + 0.19, -halfD + 0.52, P.inkWarm);
      } else {
        ctx.addCyl(northShelves, 0.1, 0.11, 0.34, 10, jarMats[(i + row) % jarMats.length], ix, ry + 0.17, -halfD + 0.52, P.inkWarm);
        ctx.addCyl(northShelves, 0.085, 0.085, 0.05, 10, shelfFrameMat, ix, ry + 0.36, -halfD + 0.52, P.inkWarm);
      }
    }
  }

  // Stock Section 3 (Right — PRODUCE): 9 woven produce baskets filled with colorful 3D fruit!
  const fruitPalette = [
    [0xec6a5c, 0x96d468, 0xf8c84e],
    [0xf49862, 0xa882d4, 0xec5c6a],
    [0xec6658, 0x86cc6c, 0xffe066],
  ];
  for (let row = 0; row < 3; row++) {
    const ry = shelfYs[row] + 0.04;
    for (let col = 0; col < 3; col++) {
      const bx = 0.78 + col * 0.82;
      buildWovenBasket3D(ctx, northShelves, bx, ry, -halfD + 0.52, 0.68, 0.18, 0.42, 'fruit', fruitPalette[row][col]);
    }
  }
  // Wooden cabbage barrel next to Produce shelf
  const barrelMat = ctx.createCelMat({colorHex: 0xdca068, shadowTintHex: 0xb67c46, flatness: 0.78});
  ctx.addCyl(northShelves, 0.32, 0.26, 0.64, 14, barrelMat, 3.45, 0.32, -halfD + 0.62, P.inkWarm);
  ctx.addSphere(northShelves, 0.16, ctx.createCelMat({colorHex: 0x92d478, flatness: 0.84}), 3.36, 0.7, -halfD + 0.58, 0x4f8446);
  ctx.addSphere(northShelves, 0.15, ctx.createCelMat({colorHex: 0xa8de8c, flatness: 0.84}), 3.56, 0.68, -halfD + 0.66, 0x4f8446);
  ctx.root.add(northShelves);

  // ---- WEST WALL GROCERIES SHELVES + CEREAL BOXES + TOP POTTED PLANTS ----
  const westShelves = new THREE.Group();
  westShelves.name = 'supermarket_west_groceries';
  // Thin backing board flush against West wall + vertical dividers so cereal boxes show cleanly
  ctx.addBox(westShelves, 0.08, 2.24, 7.6, shelfFrameMat, -halfW + 0.14, 1.12, -0.45, P.inkWarm);
  for (const dz of [-4.22, -1.7, 0.82, 3.32]) {
    ctx.addBox(westShelves, 0.72, 2.24, 0.1, shelfWoodMat, -halfW + 0.46, 1.12, dz, P.inkWarm);
  }
  for (const sy of [0.24, 0.9, 1.54, 2.2]) {
    ctx.addBox(westShelves, 0.74, 0.08, 7.62, shelfWoodMat, -halfW + 0.46, sy, -0.45, P.inkWarm);
  }
  for (let row = 0; row < 3; row++) {
    const ry = [0.28, 0.94, 1.58][row];
    for (let i = 0; i < 14; i++) {
      const iz = -3.85 + i * 0.52;
      if (row === 1 && i % 3 === 1) {
        ctx.addCyl(westShelves, 0.12, 0.12, 0.36, 10, jarMats[(i + row) % jarMats.length], -halfW + 0.52, ry + 0.18, iz, P.inkWarm);
        ctx.addCyl(westShelves, 0.1, 0.1, 0.05, 10, shelfFrameMat, -halfW + 0.52, ry + 0.38, iz, P.inkWarm);
      } else {
        ctx.addBox(westShelves, 0.28, 0.42 + (i % 2) * 0.06, 0.34, boxMats[(i + row) % boxMats.length], -halfW + 0.52, ry + 0.22, iz, P.inkWarm);
      }
    }
  }
  // Potted greenery perched along top of West shelves matching the 2.5D plate
  buildPottedPlant(ctx, westShelves, -halfW + 0.45, 2.24, -3.2, 0.95, 0xe8a47c, P.inkWarm);
  buildPottedPlant(ctx, westShelves, -halfW + 0.45, 2.24, -2.0, 1.05, 0xf2c886, P.inkWarm);
  buildPottedPlant(ctx, westShelves, -halfW + 0.45, 2.24, -0.8, 0.9, 0x9cd8b8, P.inkWarm);
  ctx.root.add(westShelves);

  // ---- EAST WALL BAKERY SHELVES LOADED WITH 3D BREADS & PIES ----
  const eastBakery = new THREE.Group();
  eastBakery.name = 'supermarket_east_bakery';
  // Thin backing board flush against East wall + vertical dividers so bread baskets show cleanly
  ctx.addBox(eastBakery, 0.08, 2.24, 6.2, shelfFrameMat, halfW - 0.14, 1.12, 0.1, P.inkWarm);
  for (const dz of [-2.96, -0.92, 1.12, 3.16]) {
    ctx.addBox(eastBakery, 0.72, 2.24, 0.1, shelfWoodMat, halfW - 0.46, 1.12, dz, P.inkWarm);
  }
  for (const sy of [0.24, 0.9, 1.54, 2.2]) {
    ctx.addBox(eastBakery, 0.74, 0.08, 6.22, shelfWoodMat, halfW - 0.46, sy, 0.1, P.inkWarm);
  }
  for (let row = 0; row < 3; row++) {
    const ry = [0.28, 0.94, 1.58][row];
    for (let i = 0; i < 6; i++) {
      const iz = -2.35 + i * 0.96;
      buildWovenBasket3D(ctx, eastBakery, halfW - 0.5, ry, iz, 0.46, 0.16, 0.74, 'bread');
    }
  }
  ctx.root.add(eastBakery);

  // ---- MID-GROUND HERO 3D ACCESSORIES: PRODUCE CRATE STAND (WEST) & SHOPPING CART (EAST) ----
  const midIslands = new THREE.Group();
  midIslands.name = 'supermarket_mid_accessories';
  // Left angled wooden market produce crate stand with watermelons, apples & stacked mint shopping baskets
  ctx.addSoftShadowDisc(midIslands, -3.1, -1.2, 0.92, 0.78);
  ctx.addBox(midIslands, 1.42, 0.76, 1.05, shelfWoodMat, -3.1, 0.38, -1.2, P.inkWarm);
  buildWovenBasket3D(ctx, midIslands, -3.42, 0.76, -1.2, 0.56, 0.18, 0.76, 'fruit', 0xec6a5c);
  buildWovenBasket3D(ctx, midIslands, -2.78, 0.76, -1.2, 0.56, 0.18, 0.76, 'fruit', 0xf8c64c);
  // Stack of 3 handheld mint shopping baskets beside stand
  const handBasketMat = ctx.createCelMat({colorHex: 0x8ad0b4, shadowTintHex: 0x62a88e, flatness: 0.8});
  for (let b = 0; b < 3; b++) {
    ctx.addBox(midIslands, 0.44, 0.18, 0.34, handBasketMat, -2.18, 0.09 + b * 0.14, -1.35, 0x487c68);
  }
  // Sculpted 3D Shopping Cart (East side, clearly visible right of Popo!)
  buildShoppingCart3D(ctx, midIslands, 2.95, -1.28, -0.35);
  ctx.root.add(midIslands);

  // ---- SOUTH WALL: CHECKOUT COUNTER + GLOWING GLASS-DOOR BEVERAGE FRIDGE (BEHIND FRONT CAMERA) ----
  const southMarket = new THREE.Group();
  southMarket.name = 'supermarket_south_checkout';
  const beltMat = ctx.createCelMat({colorHex: 0x56606b, shadowTintHex: 0x3c444e, flatness: 0.82});
  const fridgeMat = ctx.createCelMat({colorHex: P.fridgeMint, shadowTintHex: 0x7cb8a2, flatness: 0.8});
  const fridgeGlow = ctx.createCelMat({colorHex: 0xe6f8ff, flatness: 0.94, emissiveBoost: 0.22});
  ctx.registerEmissiveLampMat(fridgeGlow, 0.18, 0.72);
  const fridgeGlassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(218, 248, 255, 0.18)'));
  const fridgeGlassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: fridgeGlassTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // Checkout conveyor counter + POS monitor + scanner + groceries on belt
  ctx.addSoftShadowDisc(southMarket, -0.85, 4.85, 1.85, 0.65);
  ctx.addBox(southMarket, 3.25, 0.92, 1.05, shelfFrameMat, -0.85, 0.46, 4.85, P.inkWarm);
  ctx.addBox(southMarket, 1.85, 0.06, 0.56, beltMat, -0.25, 0.95, 4.85, 0x3a424c);
  ctx.addBox(southMarket, 0.56, 0.38, 0.1, ctx.createCelMat({colorHex: 0x687a8c, flatness: 0.78}), -1.75, 1.24, 4.85, 0x42505e);
  ctx.addBox(southMarket, 0.48, 0.28, 0.11, fridgeGlow, -1.75, 1.24, 4.83, null);
  // Groceries waiting on the checkout conveyor belt: cereal box, juice jar, milk carton & apple trio
  ctx.addBox(southMarket, 0.24, 0.34, 0.16, boxMats[0], 0.22, 1.15, 4.85, P.inkWarm);
  ctx.addCyl(southMarket, 0.08, 0.08, 0.26, 10, jarMats[0], -0.42, 1.11, 4.85, P.inkWarm);
  ctx.addBox(southMarket, 0.15, 0.28, 0.15, ctx.createCelMat({colorHex: 0xaadcf6, flatness: 0.88}), -0.1, 1.12, 4.84, 0x527c98);
  ctx.addSphere(southMarket, 0.075, ctx.createCelMat({colorHex: 0xec6a5c, flatness: 0.84}), -0.74, 1.05, 4.82, 0x8c3a32);
  ctx.addSphere(southMarket, 0.07, ctx.createCelMat({colorHex: 0x96d468, flatness: 0.84}), -0.86, 1.045, 4.92, 0x4e7c3a);

  // Tall 3-door Beverage Refrigerator with hollow glowing interior, 28 chilled 3D drink bottles & transparent glass doors!
  ctx.addSoftShadowDisc(southMarket, 3.2, 5.02, 1.35, 0.52);
  // Hollow fridge shell (back, top, base, left/right side walls)
  ctx.addBox(southMarket, 2.58, 2.56, 0.1, fridgeMat, 3.2, 1.28, 5.45, 0x528270);
  ctx.addBox(southMarket, 2.34, 2.08, 0.06, fridgeGlow, 3.2, 1.36, 5.36, 0x7cb2cc);
  ctx.addBox(southMarket, 2.58, 0.34, 0.82, fridgeMat, 3.2, 0.17, 5.08, 0x528270);
  ctx.addBox(southMarket, 2.58, 0.24, 0.82, fridgeMat, 3.2, 2.44, 5.08, 0x528270);
  ctx.addBox(southMarket, 0.14, 2.56, 0.82, fridgeMat, 1.98, 1.28, 5.08, 0x528270);
  ctx.addBox(southMarket, 0.14, 2.56, 0.82, fridgeMat, 4.42, 1.28, 5.08, 0x528270);
  // 4 chilled interior shelves + 28 colorful bottles with caps
  const capMat = ctx.createCelMat({colorHex: 0xfff8ea, flatness: 0.9});
  for (let row = 0; row < 4; row++) {
    const fy = 0.58 + row * 0.45;
    ctx.addBox(southMarket, 2.32, 0.05, 0.54, shelfFrameMat, 3.2, fy, 5.06, P.inkWarm);
    for (let d = 0; d < 7; d++) {
      const dx = 2.28 + d * 0.305;
      ctx.addCyl(southMarket, 0.065, 0.072, 0.25, 10, jarMats[(d + row) % jarMats.length], dx, fy + 0.15, 4.96, P.inkWarm);
      ctx.addCyl(southMarket, 0.036, 0.05, 0.06, 8, capMat, dx, fy + 0.3, 4.96, P.inkWarm);
    }
  }
  // 2 slim door mullions + chrome handles + transparent glass sheen pane at front of fridge
  const handleMat = ctx.createCelMat({colorHex: 0xdbe8f2, flatness: 0.82});
  for (const mx of [2.78, 3.62]) {
    ctx.addBox(southMarket, 0.06, 2.08, 0.06, fridgeMat, mx, 1.36, 4.68, 0x528270);
    ctx.addBox(southMarket, 0.03, 0.42, 0.05, handleMat, mx - 0.1, 1.34, 4.63, 0x627488);
  }
  const fridgeDoorGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.3, 2.02)), fridgeGlassMat);
  fridgeDoorGlass.position.set(3.2, 1.36, 4.68);
  southMarket.add(fridgeDoorGlass);
  ctx.root.add(southMarket);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 3. PERPUSTAKAAN & POJOK BACA (`library_bookshop`)
// ============================================================================

export const FULL3D_LIBRARY_BOOKSHOP_25D_PALETTE = {
  wallCream: 0xfbf0cf,
  wallCreamShadow: 0xe8d8ae,
  floorHoney: 0xedb468,
  bookcaseOak: 0xe6a866,
  bookcaseShadow: 0xc28042,
  bookcaseBack: 0xd08f50,
  beanbagBlue: 0x82bae0,
  cushionGold: 0xf6cf68,
  lampGreen: 0x62aa84,
  globeBlue: 0x8cccee,
  globeLand: 0x9cd486,
  deskOak: 0xdc9a58,
  inkWarm: 0x8a5430,
} as const;

export function computeFull3DLibraryBounds(floorY: number): Full3DRoomBounds {
  const width = 11.0;
  const depth = 11.4;
  const height = 4.55;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 44,
    defaultRadius: 3.76,
    minDistance: 2.1,
    maxDistance: 4.15,
    targetY: floorY + 1.14,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DLibraryFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'north_bookcase_left', minX: -5.3, maxX: -1.45, minZ: -5.65, maxZ: -4.65},
    {id: 'north_bookcase_right', minX: 1.45, maxX: 5.3, minZ: -5.65, maxZ: -4.65},
    {id: 'west_bookcases', minX: -5.45, maxX: -4.45, minZ: -4.65, maxZ: 3.8},
    {id: 'east_bookcases', minX: 4.45, maxX: 5.45, minZ: -4.65, maxZ: 3.8},
    {id: 'reading_nook_west', minX: -4.15, maxX: -1.95, minZ: -2.85, maxZ: -0.75},
    {id: 'study_desk_east', minX: 2.05, maxX: 4.15, minZ: -2.65, maxZ: -0.65},
    {id: 'librarian_desk_south', minX: -2.05, maxX: 1.65, minZ: 4.15, maxZ: 5.45},
  ];
}

/** Builds a tall 4-tier honey-oak bookcase densely packed with colorful upright, tilted & stacked 3D books! */
function buildStockedBookcase3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  width: number,
  seed: number,
): THREE.Group {
  const P = FULL3D_LIBRARY_BOOKSHOP_25D_PALETTE;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const rand = mulberry32(seed);

  const frameMat = ctx.createCelMat({colorHex: P.bookcaseOak, shadowTintHex: P.bookcaseShadow, flatness: 0.78});
  const backMat = ctx.createCelMat({colorHex: P.bookcaseBack, shadowTintHex: 0xa86c36, flatness: 0.82});
  const bookPalette = [0x8cc0dc, 0xe89488, 0xa2d49e, 0xc8b2e2, 0xf4d87c, 0xf2b488, 0x9cd2c8, 0xe6a8be];
  const bookMats = bookPalette.map((hex) => ctx.createCelMat({colorHex: hex, flatness: 0.84}));

  const H = 2.62;
  const D = 0.52;
  ctx.addSoftShadowDisc(g, 0, 0.06, width * 0.52, 0.34);
  // Outer cabinet box + center divider
  ctx.addBox(g, width, H, 0.08, backMat, 0, H / 2, -D / 2 + 0.04, P.inkWarm);
  ctx.addBox(g, 0.12, H, D, frameMat, -width / 2 + 0.06, H / 2, 0, P.inkWarm);
  ctx.addBox(g, 0.12, H, D, frameMat, width / 2 - 0.06, H / 2, 0, P.inkWarm);
  ctx.addBox(g, 0.1, H - 0.16, D - 0.04, frameMat, 0, H / 2, 0, P.inkWarm);

  const shelfYs = [0.1, 0.72, 1.34, 1.96, H - 0.06];
  for (const sy of shelfYs) {
    ctx.addBox(g, width, 0.1, D, frameMat, 0, sy, 0, P.inkWarm);
  }

  // Populate all 4 rows x 2 bays with sculpted upright, leaning, and flat-stacked 3D books!
  const bayHalfW = (width - 0.42) / 4;
  for (let row = 0; row < 4; row++) {
    const baseY = shelfYs[row] + 0.05;
    for (const bayDir of [-1, 1]) {
      const bayCenterX = bayDir * (bayHalfW + 0.06);
      let cursorX = bayCenterX - bayHalfW + 0.08;
      const maxX = bayCenterX + bayHalfW - 0.08;
      let idx = 0;
      while (cursorX < maxX - 0.12) {
        const mat = bookMats[Math.floor(rand() * bookMats.length)];
        if (idx === 5 && rand() > 0.45 && cursorX < maxX - 0.32) {
          // Flat-stacked horizontal duo for cozy natural variety!
          ctx.addBox(g, 0.3, 0.07, 0.28, mat, cursorX + 0.15, baseY + 0.035, 0.04, P.inkWarm);
          ctx.addBox(g, 0.26, 0.065, 0.26, bookMats[(idx + 3) % bookMats.length], cursorX + 0.14, baseY + 0.105, 0.04, P.inkWarm);
          cursorX += 0.34;
        } else {
          const bw = 0.09 + rand() * 0.055;
          const bh = 0.34 + rand() * 0.14;
          const bd = 0.28 + rand() * 0.06;
          const book = ctx.addBox(g, bw, bh, bd, mat, cursorX + bw / 2, baseY + bh / 2, 0.04, P.inkWarm);
          if (rand() > 0.78 && cursorX < maxX - 0.22) {
            book.rotation.z = (rand() > 0.5 ? 1 : -1) * 0.2;
            cursorX += bw + 0.055;
          } else {
            cursorX += bw + 0.015;
          }
        }
        idx++;
      }
    }
  }
  parent.add(g);
  return g;
}

/** Sculpted open 3D storybook with V-shaped cream pages & colored hardcover binding! */
function buildOpenStorybook3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  rotY: number,
  coverHex = 0xe89488,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const coverMat = ctx.createCelMat({colorHex: coverHex, flatness: 0.8});
  const pageMat = ctx.createCelMat({colorHex: 0xfffcf2, shadowTintHex: 0xe6dcc4, flatness: 0.9});
  const leftCover = ctx.addBox(g, 0.24, 0.025, 0.3, coverMat, -0.11, 0.02, 0, 0x8a5430);
  leftCover.rotation.z = -0.14;
  const rightCover = ctx.addBox(g, 0.24, 0.025, 0.3, coverMat, 0.11, 0.02, 0, 0x8a5430);
  rightCover.rotation.z = 0.14;
  const leftPages = ctx.addBox(g, 0.21, 0.032, 0.26, pageMat, -0.105, 0.042, 0, 0x9c7b5a);
  leftPages.rotation.z = -0.16;
  const rightPages = ctx.addBox(g, 0.21, 0.032, 0.26, pageMat, 0.105, 0.042, 0, 0x9c7b5a);
  rightPages.rotation.z = 0.16;
  parent.add(g);
  return g;
}

export function buildFull3DLibraryBookshop(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DLibraryBounds(floorY);
  const {width: W, depth: D, height: H, halfW, halfD} = bounds;
  const P = FULL3D_LIBRARY_BOOKSHOP_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_library_bookshop', floorY, [-3.0, 3.0, -4.5, 2.2], [0, H - 0.6, 0]);

  ctx.buildSkyAndBackyard({
    seed: 7303,
    fenceNorthZ: -9.8,
    fenceWestX: -9.8,
    treePositions: [
      {x: 1.0, z: -8.2, scale: 1.35},
      {x: -2.4, z: -8.6, scale: 1.25},
      {x: 4.2, z: -8.6, scale: 1.2},
    ],
  });

  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  // ---- HONEY-OAK PLANK FLOOR + BRAIDED READING RUG ----
  const floorTex = ctx.trackTex(
    createPlankFloorTexture(maxAnisotropy, {
      baseHex: '#edb468',
      plankHexes: ['#f0ba70', '#e9ac60', '#f3c178', '#e5a658'],
      seamHex: 'rgba(148, 88, 44, 0.44)',
      grainHex: 'rgba(176, 112, 58, 0.18)',
      seed: 7309,
    }),
  );
  const floorMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: floorTex,
    shadowTintHex: 0xce8e48,
    flatness: 0.84,
    sunPool: true,
    sunDir: [0.2, 0.72, -0.58],
  });
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'hardwood_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  // Braided oval storybook reading rug (y >= 0.025)
  const rugGroup = new THREE.Group();
  rugGroup.name = 'library_reading_rug';
  rugGroup.position.set(0, 0.026, -1.65);
  const rugTex = ctx.trackTex(
    createPaintedCanvasTex(maxAnisotropy, (c, w, h) => {
      c.fillStyle = '#faeacc';
      c.fillRect(0, 0, w, h);
      const rings = ['#9cd4b8', '#f6c888', '#a8d0ea', '#f4a89e', '#faeacc'];
      rings.forEach((col, i) => {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(w / 2, h / 2, (w * (0.48 - i * 0.08)), (h * (0.48 - i * 0.08)), 0, 0, Math.PI * 2);
        c.fill();
      });
    }, 384, 256),
  );
  const rugMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.CircleGeometry(1.75, 28)),
    ctx.createCelMat({colorHex: 0xffffff, map: rugTex, flatness: 0.88}),
  );
  rugMesh.rotation.x = -Math.PI / 2;
  rugMesh.scale.set(1.28, 0.84, 1);
  rugGroup.add(rugMesh);
  ctx.root.add(rugGroup);

  // ---- CREAM WALLS & ARCHED CENTRAL WINDOW ----
  const wallMat = ctx.createCelMat({colorHex: P.wallCream, shadowTintHex: P.wallCreamShadow, flatness: 0.86});
  const baseboardMat = ctx.createCelMat({colorHex: 0xfef8e8, shadowTintHex: 0xe6d8bc, flatness: 0.88});
  const oakMat = ctx.createCelMat({colorHex: P.bookcaseOak, shadowTintHex: P.bookcaseShadow, flatness: 0.78});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfdf5df, shadowTintHex: 0xe8d9b8, flatness: 0.88});

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  // North wall with central arched window opening (x = 0)
  const winW = 2.15;
  const winBotY = 0.85;
  const winTopY = 3.58;
  const sideSecW = (W - winW) / 2;
  ctx.addBox(arch, sideSecW, H, 0.18, wallMat, -halfW + sideSecW / 2, H / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, sideSecW, H, 0.18, wallMat, halfW - sideSecW / 2, H / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, winW, winBotY, 0.18, wallMat, 0, winBotY / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, winW, H - winTopY, 0.18, wallMat, 0, winTopY + (H - winTopY) / 2, -halfD, P.inkWarm);
  ctx.addBox(arch, W, 0.22, 0.24, baseboardMat, 0, 0.11, -halfD + 0.02, P.inkWarm);

  // West, East, South walls
  ctx.addBox(arch, 0.18, H, D, wallMat, -halfW, H / 2, 0, P.inkWarm);
  ctx.addBox(arch, 0.18, H, D, wallMat, halfW, H / 2, 0, P.inkWarm);
  ctx.addBox(arch, W, H, 0.18, wallMat, 0, H / 2, halfD, P.inkWarm);

  // ---- ARCHED LIBRARY WINDOW + SILL ACCESSORIES ----
  const winGroup = new THREE.Group();
  winGroup.name = 'library_arched_window';
  winGroup.position.set(0, winBotY, -halfD + 0.04);
  ctx.addBox(winGroup, winW + 0.36, 0.15, 0.36, oakMat, 0, 0.04, 0.08, P.inkWarm);
  ctx.addBox(winGroup, 0.14, 1.72, 0.24, oakMat, -winW / 2 + 0.07, 0.92, 0.04, P.inkWarm);
  ctx.addBox(winGroup, 0.14, 1.72, 0.24, oakMat, winW / 2 - 0.07, 0.92, 0.04, P.inkWarm);
  ctx.addBox(winGroup, winW, 0.12, 0.24, oakMat, 0, 1.74, 0.04, P.inkWarm);
  ctx.addBox(winGroup, 0.12, 2.7, 0.18, oakMat, 0, 1.44, 0.06, P.inkWarm);
  ctx.addBox(winGroup, winW - 0.2, 0.08, 0.12, oakMat, 0, 0.62, 0.05, P.inkWarm);
  const archTop = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(winW / 2 - 0.04, 0.085, 10, 24, Math.PI)), oakMat);
  archTop.position.set(0, 1.74, 0.05);
  ctx.addInkEdges(archTop, P.inkWarm, 34, 0.65);
  winGroup.add(archTop);

  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(218, 245, 255, 0.24)'));
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({map: glassTex, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false}),
  );
  const wPane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(winW - 0.22, 1.66)), glassMat);
  wPane.position.set(0, 0.92, 0.02);
  winGroup.add(wPane);
  const aPane = new THREE.Mesh(ctx.trackGeo(new THREE.CircleGeometry(winW / 2 - 0.08, 22, 0, Math.PI)), glassMat);
  aPane.position.set(0, 1.74, 0.02);
  winGroup.add(aPane);

  // Cute window sill 3D accessories: potted succulent + stacked pastel books + brass hourglass!
  buildPottedPlant(ctx, winGroup, -0.72, 0.11, 0.12, 0.62, 0xe8a484, P.inkWarm);
  ctx.addBox(winGroup, 0.32, 0.06, 0.22, ctx.createCelMat({colorHex: 0x9cd4b4, flatness: 0.86}), 0.64, 0.145, 0.12, P.inkWarm);
  ctx.addBox(winGroup, 0.28, 0.055, 0.2, ctx.createCelMat({colorHex: 0xf4b6c4, flatness: 0.86}), 0.64, 0.205, 0.12, P.inkWarm);
  ctx.root.add(winGroup);

  // ---- SWOOPING RAINBOW PASTEL BUNTING GARLANDS (MATCHING 2.5D PLATE!) ----
  const buntingGroup = new THREE.Group();
  buntingGroup.name = 'library_pastel_bunting';
  const buntingColors = [0xf8dc72, 0x86b8e4, 0x9ad8c6, 0xa2d68c, 0xf6ac68, 0xec8674];
  buildPastelBunting(
    ctx,
    buntingGroup,
    new THREE.Vector3(-halfW + 0.15, 3.92, -halfD + 0.2),
    new THREE.Vector3(-0.32, 4.18, -halfD + 0.2),
    0.52,
    8,
    buntingColors,
    P.inkWarm,
  );
  buildPastelBunting(
    ctx,
    buntingGroup,
    new THREE.Vector3(0.32, 4.18, -halfD + 0.2),
    new THREE.Vector3(halfW - 0.15, 3.92, -halfD + 0.2),
    0.52,
    8,
    [...buntingColors].reverse(),
    P.inkWarm,
  );
  ctx.root.add(buntingGroup);

  // ---- FLOOR-TO-CEILING STOCKED 3D BOOKCASES (NORTH, WEST & EAST WALLS) ----
  const bookcases = new THREE.Group();
  bookcases.name = 'library_stocked_bookcases';
  buildStockedBookcase3D(ctx, bookcases, -3.25, -halfD + 0.34, 0, 3.65, 5101);
  buildStockedBookcase3D(ctx, bookcases, 3.25, -halfD + 0.34, 0, 3.65, 5102);
  buildStockedBookcase3D(ctx, bookcases, -halfW + 0.34, -2.55, Math.PI / 2, 3.6, 5103);
  buildStockedBookcase3D(ctx, bookcases, -halfW + 0.34, 1.35, Math.PI / 2, 3.6, 5104);
  buildStockedBookcase3D(ctx, bookcases, halfW - 0.34, -2.55, -Math.PI / 2, 3.6, 5105);
  buildStockedBookcase3D(ctx, bookcases, halfW - 0.34, 1.35, -Math.PI / 2, 3.6, 5106);
  // Top-of-bookcase 3D accessories: potted plants, stacked books & wooden owl figurines!
  buildPottedPlant(ctx, bookcases, -4.45, 2.66, -halfD + 0.36, 0.88, 0xf2c68e, P.inkWarm);
  buildPottedPlant(ctx, bookcases, 4.45, 2.66, -halfD + 0.36, 0.88, 0x9cd4b8, P.inkWarm);
  ctx.root.add(bookcases);

  // ---- LEFT READING NOOK: PLUSH BEANBAG, FLOOR CUSHION, STORY TABLE & OPEN BOOK ----
  const nook = new THREE.Group();
  nook.name = 'library_reading_nook_west';
  const beanMat = ctx.createCelMat({colorHex: P.beanbagBlue, shadowTintHex: 0x5c96be, flatness: 0.78});
  const cushionMat = ctx.createCelMat({colorHex: P.cushionGold, shadowTintHex: 0xd4aa46, flatness: 0.82});

  // Sculpted plush pear-shaped 3D beanbag chair
  ctx.addSoftShadowDisc(nook, -3.35, -1.95, 0.68, 0.66);
  ctx.addSphere(nook, 0.58, beanMat, -3.35, 0.38, -1.95, 0x4b7496, [1.08, 0.72, 1.05]);
  ctx.addSphere(nook, 0.42, beanMat, -3.52, 0.72, -2.14, 0x4b7496, [0.95, 0.92, 0.85]);
  // Tufted mustard floor cushion beside beanbag
  ctx.addSoftShadowDisc(nook, -2.42, -1.18, 0.42, 0.42);
  ctx.addSphere(nook, 0.38, cushionMat, -2.42, 0.16, -1.18, P.inkWarm, [1.08, 0.46, 1.08]);
  ctx.addSphere(nook, 0.055, oakMat, -2.42, 0.32, -1.18, P.inkWarm);

  // Low wooden story table with open 3D storybook, stacked books & warm cocoa mug!
  ctx.addSoftShadowDisc(nook, -2.35, -2.28, 0.56, 0.48);
  ctx.addCyl(nook, 0.48, 0.48, 0.06, 18, oakMat, -2.35, 0.44, -2.28, P.inkWarm);
  for (const ang of [0.5, 2.6, 4.7]) {
    ctx.addCyl(nook, 0.032, 0.025, 0.42, 8, oakMat, -2.35 + Math.cos(ang) * 0.32, 0.21, -2.28 + Math.sin(ang) * 0.32, P.inkWarm);
  }
  buildOpenStorybook3D(ctx, nook, -2.42, 0.47, -2.26, 0.35, 0xe89488);
  ctx.addCyl(nook, 0.055, 0.048, 0.095, 10, ctx.createCelMat({colorHex: 0xfff6e4, flatness: 0.88}), -2.06, 0.52, -2.32, P.inkWarm);
  ctx.root.add(nook);

  // ---- RIGHT STUDY DESK: 3D WORLD GLOBE, GLOWING BANKER'S LAMP, PENCIL CUP & ROLLING BOOK CART ----
  const studyZone = new THREE.Group();
  studyZone.name = 'library_study_desk_east';
  const deskMat = ctx.createCelMat({colorHex: P.deskOak, shadowTintHex: 0xb6763c, flatness: 0.78});
  const brassMat = ctx.createCelMat({colorHex: 0xf2c864, shadowTintHex: 0xc89a38, flatness: 0.78});
  const lampShadeMat = ctx.createCelMat({
    colorHex: P.lampGreen,
    shadowTintHex: 0x448464,
    flatness: 0.84,
    emissiveBoost: 0.22,
  });
  ctx.registerEmissiveLampMat(lampShadeMat, 0.18, 0.84);

  // Wooden library reading table & chair
  ctx.addSoftShadowDisc(studyZone, 3.05, -1.65, 0.92, 0.62);
  ctx.addBox(studyZone, 1.56, 0.08, 0.88, deskMat, 3.05, 0.76, -1.65, P.inkWarm);
  for (const lx of [2.38, 3.72]) {
    for (const lz of [-2.0, -1.3]) {
      ctx.addBox(studyZone, 0.08, 0.74, 0.08, deskMat, lx, 0.37, lz, P.inkWarm);
    }
  }
  // Chair tucked neatly on South side of study desk
  ctx.addBox(studyZone, 0.52, 0.07, 0.48, deskMat, 3.05, 0.46, -1.06, P.inkWarm);
  ctx.addBox(studyZone, 0.52, 0.44, 0.07, deskMat, 3.05, 0.72, -0.84, P.inkWarm);
  for (const cx of [2.84, 3.26]) {
    for (const cz of [-1.24, -0.88]) {
      ctx.addBox(studyZone, 0.055, 0.45, 0.055, deskMat, cx, 0.225, cz, P.inkWarm);
    }
  }

  // Sculpted 3D Rotating World Globe on Brass Meridian Stand!
  const globeGroup = new THREE.Group();
  globeGroup.name = 'library_world_globe_3d';
  globeGroup.position.set(2.55, 0.8, -1.78);
  ctx.addCyl(globeGroup, 0.1, 0.13, 0.05, 14, brassMat, 0, 0.025, 0, P.inkWarm);
  ctx.addCyl(globeGroup, 0.022, 0.028, 0.12, 8, brassMat, 0, 0.1, 0, P.inkWarm);
  const meridian = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.18, 0.016, 8, 20, Math.PI * 1.15)), brassMat);
  meridian.position.set(0, 0.3, 0);
  meridian.rotation.z = -0.35;
  globeGroup.add(meridian);
  const globeTex = ctx.trackTex(
    createPaintedCanvasTex(maxAnisotropy, (c, w, h) => {
      c.fillStyle = '#8cccee';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#9cd486';
      c.beginPath();
      c.ellipse(w * 0.28, h * 0.4, 58, 36, 0.3, 0, Math.PI * 2);
      c.ellipse(w * 0.68, h * 0.36, 64, 42, -0.2, 0, Math.PI * 2);
      c.ellipse(w * 0.55, h * 0.72, 46, 28, 0.1, 0, Math.PI * 2);
      c.fill();
    }, 256, 128),
  );
  const globeSphere = new THREE.Mesh(
    ctx.trackGeo(new THREE.SphereGeometry(0.15, 16, 12)),
    ctx.createCelMat({colorHex: 0xffffff, map: globeTex, flatness: 0.86}),
  );
  globeSphere.position.set(0, 0.3, 0);
  ctx.addBackSideOutline(globeSphere, 0x4c7a98, 1.045);
  globeGroup.add(globeSphere);
  studyZone.add(globeGroup);

  // Glowing Emerald Banker's Desk Lamp
  ctx.addCyl(studyZone, 0.1, 0.12, 0.05, 12, brassMat, 3.55, 0.825, -1.82, P.inkWarm);
  ctx.addCyl(studyZone, 0.022, 0.022, 0.36, 8, brassMat, 3.55, 1.02, -1.82, P.inkWarm);
  ctx.addBox(studyZone, 0.28, 0.14, 0.18, lampShadeMat, 3.48, 1.22, -1.78, 0x38664e);
  // Open storybook + wooden pencil cup with colorful 3D pencils!
  buildOpenStorybook3D(ctx, studyZone, 3.08, 0.8, -1.56, -0.15, 0x8cc0dc);
  ctx.addCyl(studyZone, 0.055, 0.048, 0.13, 10, oakMat, 3.52, 0.865, -1.42, P.inkWarm);
  for (const [px, pz, col] of [
    [3.5, -1.4, 0xf6c858],
    [3.54, -1.43, 0xec7e74],
    [3.51, -1.45, 0x82bae0],
  ] as const) {
    const pen = ctx.addCyl(studyZone, 0.012, 0.012, 0.2, 6, ctx.createCelMat({colorHex: col, flatness: 0.88}), px, 0.94, pz, P.inkWarm);
    pen.rotation.z = (px - 3.52) * 3.5;
  }

  // Rolling Library Book Cart (Troli Buku) parked cleanly beside East bookcase!
  const cart = new THREE.Group();
  cart.name = 'library_rolling_book_cart';
  cart.position.set(3.88, 0, 0.55);
  ctx.addSoftShadowDisc(cart, 0, 0, 0.52, 0.36);
  const cartMat = ctx.createCelMat({colorHex: 0x8ec8b4, shadowTintHex: 0x66a28e, flatness: 0.8});
  ctx.addBox(cart, 0.82, 0.06, 0.46, cartMat, 0, 0.22, 0, 0x487868);
  ctx.addBox(cart, 0.82, 0.06, 0.46, cartMat, 0, 0.68, 0, 0x487868);
  ctx.addBox(cart, 0.06, 0.92, 0.46, cartMat, -0.4, 0.58, 0, 0x487868);
  ctx.addBox(cart, 0.06, 0.92, 0.46, cartMat, 0.4, 0.58, 0, 0x487868);
  for (const wx of [-0.32, 0.32]) {
    for (const wz of [-0.18, 0.18]) {
      const wh = ctx.addCyl(cart, 0.06, 0.06, 0.04, 10, ctx.createCelMat({colorHex: 0x58626e, flatness: 0.8}), wx, 0.06, wz, 0x363e48);
      wh.rotation.x = Math.PI / 2;
    }
  }
  const cartBooks = [0xf6b888, 0x9cd2e8, 0xe898a8, 0xa8d89e, 0xf8dc7c];
  for (let b = 0; b < 5; b++) {
    ctx.addBox(cart, 0.1, 0.32, 0.28, ctx.createCelMat({colorHex: cartBooks[b], flatness: 0.84}), -0.24 + b * 0.12, 0.87, 0, P.inkWarm);
  }
  studyZone.add(cart);
  ctx.root.add(studyZone);

  // ---- SOUTH WALL: LIBRARIAN CHECK-OUT DESK & ARCHED READING ROOM DOOR (BEHIND FRONT CAMERA) ----
  const southLib = new THREE.Group();
  southLib.name = 'library_south_librarian_zone';
  ctx.addSoftShadowDisc(southLib, -0.2, 4.78, 1.75, 0.62);
  ctx.addBox(southLib, 3.15, 0.94, 0.96, deskMat, -0.2, 0.47, 4.78, P.inkWarm);
  ctx.addBox(southLib, 3.3, 0.1, 1.1, ctx.createCelMat({colorHex: 0xf7e3be, flatness: 0.84}), -0.2, 0.98, 4.78, P.inkWarm);
  // Desktop monitor + stacked returned books + glowing warm desk lamp
  ctx.addBox(southLib, 0.6, 0.42, 0.08, ctx.createCelMat({colorHex: 0x6c8094, flatness: 0.78}), 0.52, 1.32, 4.82, 0x425260);
  const monGlow = ctx.createCelMat({colorHex: 0xc8eefc, flatness: 0.92, emissiveBoost: 0.16});
  ctx.registerEmissiveLampMat(monGlow, 0.12, 0.66);
  ctx.addBox(southLib, 0.5, 0.32, 0.09, monGlow, 0.52, 1.32, 4.8, null);
  buildOpenStorybook3D(ctx, southLib, -0.65, 1.03, 4.72, 0.12, 0x9cd49e);
  // Warm potted plant beside librarian desk
  buildPottedPlant(ctx, southLib, -2.55, 0, 4.72, 1.45, 0xe89e7c, P.inkWarm);
  ctx.root.add(southLib);

  // Warm overhead library dome lights
  const lamps = new THREE.Group();
  lamps.name = 'library_ceiling_lamps';
  const domeMat = ctx.createCelMat({colorHex: 0xfff6cf, shadowTintHex: 0xf2da98, flatness: 0.94, emissiveBoost: 0.18});
  ctx.registerEmissiveLampMat(domeMat, 0.15, 0.84);
  for (const lx of [-2.2, 2.2]) {
    ctx.addCyl(lamps, 0.36, 0.4, 0.08, 16, oakMat, lx, H - 0.05, -0.6, P.inkWarm);
    ctx.addSphere(lamps, 0.3, domeMat, lx, H - 0.12, -0.6, P.inkWarm, [1, 0.55, 1]);
  }
  ctx.root.add(lamps);

  return ctx.createHandle(bounds);
}
