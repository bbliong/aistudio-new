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
 * Full 3D Batch 5 — 3 Sunlit Recreation & Leisure Locations (`rekreasi` district):
 *   1. `playground_sunny` — Taman Bermain (outdoor pastel park with picket fence, rolling hills,
 *                           golden sandpit with 3D sandcastle/bucket/shovel, play tower & coral slide,
 *                           2-seat wooden swing set, seesaw, duck spring rider, bunting poles,
 *                           flowerbeds, park bench with picnic basket & overflowing toy chest)
 *   2. `gym_pastel`       — Ruang Gym (mint & buttercream striped walls, warm oak plank floor,
 *                           sage-cream gym mat, huge rounded oak studio mirror, coral glass door,
 *                           lavender clock & pennant poster, twin treadmills, weight bench & barbell,
 *                           10 color-coded dumbbells on rack, kettlebells, plyo box, yoga balls,
 *                           rolled yoga mat basket, locker bank & chilled water dispenser)
 *   3. `pool_sunny`       — Kolam Renang (sunlit sandstone courtyard, cream & coral garden walls,
 *                           overhead timber pergola beams, striped cabana changing booth, lush
 *                           potted palms, sparkling turquoise pool with caustic ripples, chrome ladder,
 *                           donut floaties, rubber duck & beach ball, sun loungers & striped umbrellas,
 *                           tropical drink table, pastel ice cooler, surfboard & poolside shower)
 *
 * Every scene matches its 2.5D Bluey-style clean plate palette, cel-shading (`toneMapped: false`),
 * warm sepia ink outlines, and Time-of-Day atmosphere, while keeping the center spawn clear.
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

function createVerticalStripeTex(
  anisotropy: number,
  colorA: string,
  colorB: string,
  repeatX = 5,
): THREE.CanvasTexture {
  return createPaintedCanvasTex(
    anisotropy,
    (c, w, h) => {
      const stripes = 6;
      const sw = w / stripes;
      for (let i = 0; i < stripes; i++) {
        c.fillStyle = i % 2 === 0 ? colorA : colorB;
        c.fillRect(i * sw, 0, sw + 1, h);
      }
      c.strokeStyle = 'rgba(132, 114, 92, 0.14)';
      c.lineWidth = 2;
      for (let i = 1; i < stripes; i++) {
        c.beginPath();
        c.moveTo(i * sw, 0);
        c.lineTo(i * sw, h);
        c.stroke();
      }
    },
    256,
    256,
    repeatX,
    1,
  );
}

/** Festive draped pastel bunting banner between two 3D anchor points. */
function buildPastelBunting(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3,
  sag: number,
  flagCount: number,
  colors: number[],
  inkHex: number,
  isOutdoor = false,
): void {
  const cordMat = ctx.createCelMat({colorHex: 0xb69578, flatness: 0.88, isOutdoor});
  const flagMats = colors.map((hex) => ctx.createCelMat({colorHex: hex, flatness: 0.88, isOutdoor}));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= flagCount + 1; i++) {
    const t = i / (flagCount + 1);
    const p = new THREE.Vector3().lerpVectors(start, end, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    pts.push(p);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const len = a.distanceTo(b);
    const seg = ctx.addCyl(parent, 0.015, 0.015, len, 6, cordMat, mid.x, mid.y, mid.z, null);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().subVectors(b, a).normalize());
  }
  for (let i = 1; i <= flagCount; i++) {
    const p = pts[i];
    const flag = ctx.addCone(parent, 0.14, 0.25, 4, flagMats[(i - 1) % flagMats.length], p.x, p.y - 0.12, p.z, inkHex);
    flag.rotation.x = Math.PI;
  }
}

/** Sculpted pastel potted tropical/leafy plant with terracotta or ceramic pot. */
function buildTropicalPlanter(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale: number,
  potHex: number,
  inkHex: number,
  tallPalm = false,
  isOutdoor = true,
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const potMat = ctx.createCelMat({colorHex: potHex, shadowTintHex: 0xb67b58, flatness: 0.8, isOutdoor});
  const soilMat = ctx.createCelMat({colorHex: 0x9c7254, flatness: 0.86, isOutdoor});
  const leafA = ctx.createCelMat({colorHex: 0x8ad07e, shadowTintHex: 0x62a45a, flatness: 0.84, isOutdoor});
  const leafB = ctx.createCelMat({colorHex: 0xa6de8c, shadowTintHex: 0x7cb668, flatness: 0.86, isOutdoor});

  ctx.addSoftShadowDisc(g, 0, 0, 0.44, 0.44);
  ctx.addCyl(g, 0.34, 0.26, 0.48, 14, potMat, 0, 0.24, 0, inkHex);
  ctx.addCyl(g, 0.37, 0.35, 0.08, 14, potMat, 0, 0.48, 0, inkHex);
  ctx.addCyl(g, 0.31, 0.31, 0.03, 12, soilMat, 0, 0.5, 0, null);

  if (tallPalm) {
    const stemMat = ctx.createCelMat({colorHex: 0xb48a5c, flatness: 0.82, isOutdoor});
    ctx.addCyl(g, 0.06, 0.09, 0.92, 10, stemMat, 0, 0.92, 0, inkHex);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = ctx.addSphere(
        g,
        0.24,
        i % 2 === 0 ? leafA : leafB,
        Math.cos(a) * 0.42,
        1.42 + (i % 2) * 0.1,
        Math.sin(a) * 0.42,
        0x4c7e46,
        [1.9, 0.24, 0.72],
      );
      frond.rotation.y = -a;
      frond.rotation.z = -0.32;
    }
  } else {
    const offsets: Array<[number, number, number, number, number]> = [
      [0, 0.82, 0, 0.34, 0],
      [-0.24, 0.72, 0.14, 0.28, 1],
      [0.24, 0.75, -0.1, 0.28, 1],
      [0.06, 0.74, 0.24, 0.25, 0],
      [-0.12, 0.96, -0.14, 0.24, 1],
    ];
    for (const [ox, oy, oz, r, m] of offsets) {
      ctx.addSphere(g, r, m === 0 ? leafA : leafB, ox, oy, oz, 0x4c7e46, [1.05, 1.15, 0.92]);
    }
  }
  parent.add(g);
}

/** Colorful pastel striped 3D beach ball or playground ball. */
function buildStripedBall3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  anisotropy: number,
  x: number,
  y: number,
  z: number,
  radius: number,
  isOutdoor = true,
): void {
  const tex = ctx.trackTex(
    createPaintedCanvasTex(
      anisotropy,
      (c, w, h) => {
        const cols = ['#f4847c', '#fff6dc', '#7cc8ee', '#fff6dc', '#f8d868', '#fff6dc'];
        const sw = w / cols.length;
        cols.forEach((col, i) => {
          c.fillStyle = col;
          c.fillRect(i * sw, 0, sw + 1, h);
        });
      },
      256,
      128,
    ),
  );
  const mat = ctx.createCelMat({colorHex: 0xffffff, map: tex, flatness: 0.86, isOutdoor});
  const ball = ctx.addSphere(parent, radius, mat, x, y, z, 0x7c5a44);
  ball.rotation.set(0.35, 0.5, 0.25);
}

// ============================================================================
// 1. TAMAN BERMAIN (`playground_sunny`)
// ============================================================================

export const FULL3D_PLAYGROUND_25D_PALETTE = {
  grassLight: 0xcbe88c,
  grassMid: 0xb6dc74,
  sandGold: 0xf6cb78,
  sandRim: 0xdca556,
  fenceCream: 0xfff4d4,
  fenceShadow: 0xe6d6ad,
  hillMint: 0xa2cca0,
  hillSage: 0x8eba92,
  slideCoral: 0xf48a72,
  towerMint: 0x8fd6ba,
  towerSky: 0x88c8ee,
  woodWarm: 0xdba066,
  woodDark: 0xb67a44,
  inkWarm: 0x865d42,
} as const;

export function computeFull3DPlaygroundBounds(floorY: number): Full3DRoomBounds {
  const width = 12.0;
  const depth = 12.2;
  const height = 5.4;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 46,
    defaultRadius: 3.9,
    minDistance: 2.2,
    maxDistance: 4.4,
    targetY: floorY + 1.18,
    cameraY: floorY + 1.54,
  };
}

export function getFull3DPlaygroundFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'play_tower_slide_nw', minX: -5.25, maxX: -2.15, minZ: -5.1, maxZ: -2.15},
    {id: 'swing_set_ne', minX: 1.75, maxX: 5.05, minZ: -5.05, maxZ: -2.55},
    {id: 'sandbox_toys_north', minX: -1.65, maxX: 1.65, minZ: -3.25, maxZ: -1.95},
    {id: 'seesaw_west', minX: -4.95, maxX: -2.45, minZ: -1.65, maxZ: 0.45},
    {id: 'spring_rider_east', minX: 2.75, maxX: 4.55, minZ: -1.75, maxZ: -0.15},
    {id: 'park_bench_sw', minX: -4.45, maxX: -1.45, minZ: 4.15, maxZ: 5.45},
    {id: 'toy_chest_se', minX: 1.55, maxX: 4.45, minZ: 4.15, maxZ: 5.45},
  ];
}

export function buildFull3DPlayground(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DPlaygroundBounds(floorY);
  const {halfW, halfD} = bounds;
  const P = FULL3D_PLAYGROUND_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_playground_sunny', floorY, [-4.8, 4.8, -4.5, 4.5], [0, 4.5, 0]);

  // Open sunlit sky dome, clouds & lush trees surrounding the park
  ctx.buildSkyAndBackyard({
    seed: 8101,
    fenceNorthZ: -14.5,
    fenceWestX: -14.5,
    treePositions: [
      {x: -7.1, z: -6.8, scale: 1.55},
      {x: 7.2, z: -6.6, scale: 1.58},
      {x: -7.8, z: 0.5, scale: 1.38},
      {x: 7.8, z: 0.8, scale: 1.42},
      {x: -6.5, z: 7.5, scale: 1.44},
      {x: 6.8, z: 7.4, scale: 1.4},
    ],
  });

  const arch = new THREE.Group();
  arch.name = 'playground_landscape_arch';
  ctx.root.add(arch);

  // ---- SUN-DAPPLED STORYBOOK GRASS LAWN ----
  const grassTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#c6e588';
        c.fillRect(0, 0, w, h);
        const rand = mulberry32(4411);
        // Organic sunlit grass patches
        for (let i = 0; i < 18; i++) {
          c.fillStyle = i % 2 === 0 ? 'rgba(218, 244, 152, 0.45)' : 'rgba(164, 208, 102, 0.35)';
          c.beginPath();
          c.ellipse(rand() * w, rand() * h, 42 + rand() * 75, 24 + rand() * 52, rand() * Math.PI, 0, Math.PI * 2);
          c.fill();
        }
        // Cute Bluey-style curved grass tufts
        c.strokeStyle = 'rgba(116, 156, 72, 0.55)';
        c.lineWidth = 2.6;
        for (let i = 0; i < 64; i++) {
          const gx = rand() * w;
          const gy = rand() * h;
          c.beginPath();
          c.moveTo(gx - 6, gy);
          c.quadraticCurveTo(gx - 3, gy - 9, gx, gy);
          c.quadraticCurveTo(gx + 3, gy - 8, gx + 6, gy);
          c.stroke();
        }
      },
      512,
      512,
      3.5,
      3.5,
    ),
  );
  const grassMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: grassTex,
    shadowTintHex: 0x9ec466,
    flatness: 0.88,
    sunPool: true,
    isOutdoor: true,
  });
  const lawn = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(32, 32)), grassMat);
  lawn.name = 'playground_grass_lawn';
  lawn.rotation.x = -Math.PI / 2;
  arch.add(lawn);

  // ---- ROLLING PASTEL GREEN HILLS BEYOND THE PICKET FENCE (matching 2.5D plate) ----
  const hillMatA = ctx.createCelMat({colorHex: P.hillMint, shadowTintHex: 0x82b282, flatness: 0.86, isOutdoor: true});
  const hillMatB = ctx.createCelMat({colorHex: P.hillSage, shadowTintHex: 0x709e74, flatness: 0.86, isOutdoor: true});
  ctx.addSphere(arch, 5.2, hillMatA, -6.2, -0.2, -10.8, 0x5c845c, [1.55, 0.72, 0.75]);
  ctx.addSphere(arch, 6.2, hillMatB, 4.8, 0.1, -11.4, 0x567e56, [1.42, 0.84, 0.72]);
  ctx.addSphere(arch, 4.6, hillMatA, 0.4, -0.5, -12.6, 0x5c845c, [1.65, 0.64, 0.68]);

  // ---- PERIMETER CREAM PICKET FENCE + FLOWERBEDS (ALL 4 SIDES) ----
  const fenceGroup = new THREE.Group();
  fenceGroup.name = 'playground_picket_fence';
  const picketMat = ctx.createCelMat({colorHex: P.fenceCream, shadowTintHex: P.fenceShadow, flatness: 0.88, isOutdoor: true});
  const soilBorderMat = ctx.createCelMat({colorHex: 0xac7f5d, flatness: 0.84, isOutdoor: true});

  const buildFenceRun = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    picketCount: number,
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const run = new THREE.Group();
    run.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    run.rotation.y = angle;
    // Two horizontal rails
    ctx.addBox(run, 0.08, 0.1, len, picketMat, 0, 0.42, 0, P.inkWarm);
    ctx.addBox(run, 0.08, 0.1, len, picketMat, 0, 1.05, 0, P.inkWarm);
    // Vertical pickets with rounded finials matching the 2.5D plate
    for (let i = 0; i <= picketCount; i++) {
      const pz = -len / 2 + (i / picketCount) * len;
      const isPost = i % 6 === 0;
      const pw = isPost ? 0.18 : 0.14;
      const ph = isPost ? 1.48 : 1.36;
      ctx.addBox(run, isPost ? 0.16 : 0.07, ph, pw, picketMat, 0, ph / 2, pz, P.inkWarm);
      ctx.addSphere(run, pw * 0.56, picketMat, 0, ph + 0.02, pz, P.inkWarm, [0.75, 1.05, 1.0]);
    }
    fenceGroup.add(run);
  };

  const fx = halfW - 0.12;
  const fz = halfD - 0.18;
  buildFenceRun(-fx, -fz, fx, -fz, 32);
  buildFenceRun(-fx, fz, fx, fz, 32);
  buildFenceRun(-fx, -fz, -fx, fz, 32);
  buildFenceRun(fx, -fz, fx, fz, 32);

  // Flowerbeds with pastel purple, pink & yellow blooms tucked against the North fence
  const flowerColors = [0xc9a8e8, 0xf6a8c4, 0xffe07c, 0x9cd8e8];
  const flowerMats = flowerColors.map((hex) => ctx.createCelMat({colorHex: hex, flatness: 0.9, isOutdoor: true}));
  const bushMat = ctx.createCelMat({colorHex: 0x92c886, shadowTintHex: 0x6ea666, flatness: 0.84, isOutdoor: true});
  for (const bx of [-4.6, -3.1, -1.6, 1.6, 3.1, 4.6]) {
    ctx.addBox(fenceGroup, 1.25, 0.1, 0.52, soilBorderMat, bx, 0.05, -fz + 0.34, P.inkWarm);
    ctx.addSphere(fenceGroup, 0.28, bushMat, bx - 0.26, 0.24, -fz + 0.36, 0x4c7c48, [1.2, 0.82, 0.9]);
    ctx.addSphere(fenceGroup, 0.26, bushMat, bx + 0.24, 0.22, -fz + 0.38, 0x4c7c48, [1.15, 0.78, 0.85]);
    for (let f = 0; f < 4; f++) {
      const fxPos = bx - 0.42 + f * 0.28;
      ctx.addCyl(fenceGroup, 0.02, 0.02, 0.36, 6, bushMat, fxPos, 0.22, -fz + 0.44, null);
      ctx.addSphere(fenceGroup, 0.095, flowerMats[(f + Math.abs(Math.round(bx))) % flowerMats.length], fxPos, 0.44, -fz + 0.44, P.inkWarm);
      ctx.addSphere(fenceGroup, 0.04, flowerMats[2], fxPos, 0.45, -fz + 0.52, null);
    }
  }

  // Festive bunting poles behind North-West fence matching the 2.5D plate!
  const poleMat = ctx.createCelMat({colorHex: 0xd0b094, flatness: 0.84, isOutdoor: true});
  ctx.addCyl(fenceGroup, 0.06, 0.07, 3.35, 10, poleMat, -5.2, 1.68, -fz - 0.3, P.inkWarm);
  ctx.addCyl(fenceGroup, 0.06, 0.07, 3.35, 10, poleMat, -2.15, 1.68, -fz - 0.3, P.inkWarm);
  ctx.addCyl(fenceGroup, 0.06, 0.07, 3.05, 10, poleMat, 0.65, 1.52, -fz - 0.3, P.inkWarm);
  buildPastelBunting(
    ctx,
    fenceGroup,
    new THREE.Vector3(-5.2, 3.15, -fz - 0.26),
    new THREE.Vector3(-2.15, 3.1, -fz - 0.26),
    0.42,
    7,
    [0xf49ca4, 0x9cd6f0, 0xffe082, 0xa8deb2],
    P.inkWarm,
    true,
  );
  buildPastelBunting(
    ctx,
    fenceGroup,
    new THREE.Vector3(-2.15, 3.1, -fz - 0.26),
    new THREE.Vector3(0.65, 2.85, -fz - 0.26),
    0.38,
    6,
    [0xa8deb2, 0xf49ca4, 0xffe082, 0xcab4ee],
    P.inkWarm,
    true,
  );
  ctx.root.add(fenceGroup);

  // ---- CENTRAL GOLDEN SANDPIT + 3D SANDCASTLE, BUCKET, SHOVEL & BEACH BALL ----
  const sandpit = new THREE.Group();
  sandpit.name = 'playground_sandpit_3d';
  const sandTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#f6cb78';
        c.fillRect(0, 0, w, h);
        const rand = mulberry32(7331);
        for (let i = 0; i < 160; i++) {
          c.fillStyle = i % 2 === 0 ? 'rgba(255, 232, 168, 0.5)' : 'rgba(214, 158, 76, 0.32)';
          c.beginPath();
          c.ellipse(rand() * w, rand() * h, 6 + rand() * 14, 3 + rand() * 7, 0, 0, Math.PI * 2);
          c.fill();
        }
      },
      256,
      256,
      2,
      1.5,
    ),
  );
  const sandMat = ctx.createCelMat({colorHex: 0xffffff, map: sandTex, shadowTintHex: P.sandRim, flatness: 0.9, isOutdoor: true});
  const sandBorderMat = ctx.createCelMat({colorHex: P.woodWarm, shadowTintHex: P.woodDark, flatness: 0.8, isOutdoor: true});
  // Low sandpit pad placed slightly north of Popo's spawn so Popo stands cleanly in front / on the grassy apron
  const sandPad = ctx.addBox(sandpit, 4.1, 0.06, 2.35, sandMat, 0, 0.03, -2.05, P.inkWarm);
  sandPad.name = 'playground_sandpit_surface';
  ctx.addBox(sandpit, 4.28, 0.11, 0.14, sandBorderMat, 0, 0.055, -3.22, P.inkWarm);
  ctx.addBox(sandpit, 4.28, 0.11, 0.14, sandBorderMat, 0, 0.055, -0.88, P.inkWarm);
  ctx.addBox(sandpit, 0.14, 0.11, 2.48, sandBorderMat, -2.08, 0.055, -2.05, P.inkWarm);
  ctx.addBox(sandpit, 0.14, 0.11, 2.48, sandBorderMat, 2.08, 0.055, -2.05, P.inkWarm);

  // Sculpted 3D Sandcastle (back-left of sandpit)
  const castleMat = ctx.createCelMat({colorHex: 0xf4c26c, shadowTintHex: 0xd49c48, flatness: 0.84, isOutdoor: true});
  ctx.addBox(sandpit, 0.68, 0.36, 0.56, castleMat, -0.85, 0.24, -2.55, P.inkWarm);
  for (const [tx, tz] of [[-1.16, -2.8], [-0.54, -2.8], [-1.16, -2.3], [-0.54, -2.3]]) {
    ctx.addCyl(sandpit, 0.12, 0.14, 0.48, 10, castleMat, tx, 0.3, tz, P.inkWarm);
    ctx.addCone(sandpit, 0.14, 0.18, 10, ctx.createCelMat({colorHex: P.slideCoral, flatness: 0.84, isOutdoor: true}), tx, 0.62, tz, P.inkWarm);
  }
  // Tiny waving red pennant flag on top of sandcastle
  ctx.addCyl(sandpit, 0.015, 0.015, 0.36, 6, sandBorderMat, -0.85, 0.58, -2.55, P.inkWarm);
  ctx.addBox(sandpit, 0.22, 0.12, 0.02, ctx.createCelMat({colorHex: 0xf2766a, flatness: 0.88, isOutdoor: true}), -0.74, 0.7, -2.55, P.inkWarm);

  // Pastel Coral Bucket, Sky Shovel & Striped Beach Ball on the back-right of sandpit!
  const bucketMat = ctx.createCelMat({colorHex: P.slideCoral, shadowTintHex: 0xc86452, flatness: 0.82, isOutdoor: true});
  const shovelMat = ctx.createCelMat({colorHex: P.towerSky, shadowTintHex: 0x5e9ec6, flatness: 0.82, isOutdoor: true});
  ctx.addCyl(sandpit, 0.18, 0.13, 0.28, 12, bucketMat, 0.72, 0.2, -2.55, P.inkWarm);
  ctx.addTorus(sandpit, 0.17, 0.018, 8, 14, ctx.createCelMat({colorHex: 0xffe484, flatness: 0.88, isOutdoor: true}), 0.72, 0.32, -2.55, P.inkWarm);
  const shovelHandle = ctx.addCyl(sandpit, 0.025, 0.025, 0.42, 8, shovelMat, 1.05, 0.24, -2.42, P.inkWarm);
  shovelHandle.rotation.z = -0.58;
  ctx.addBox(sandpit, 0.16, 0.04, 0.14, shovelMat, 1.18, 0.09, -2.42, P.inkWarm);
  buildStripedBall3D(ctx, sandpit, maxAnisotropy, 1.48, 0.27, -2.18, 0.22, true);
  ctx.root.add(sandpit);

  // ---- HERO 3D PLAY TOWER & CURVED CORAL SLIDE (NORTH-WEST) ----
  const slideTower = new THREE.Group();
  slideTower.name = 'playground_tower_slide_3d';
  slideTower.position.set(-3.75, 0, -3.65);
  slideTower.rotation.y = 0.34;
  const woodMat = ctx.createCelMat({colorHex: P.woodWarm, shadowTintHex: P.woodDark, flatness: 0.78, isOutdoor: true});
  const roofMat = ctx.createCelMat({colorHex: P.towerSky, shadowTintHex: 0x5ea2cc, flatness: 0.8, isOutdoor: true});
  const slideMat = ctx.createCelMat({colorHex: P.slideCoral, shadowTintHex: 0xcf6a54, flatness: 0.78, isOutdoor: true});
  const mintRailMat = ctx.createCelMat({colorHex: P.towerMint, shadowTintHex: 0x62ad92, flatness: 0.82, isOutdoor: true});

  ctx.addSoftShadowDisc(slideTower, 0, 0, 1.45, 1.25);
  // 4 timber posts + raised wooden platform + safety guardrails
  for (const px of [-0.72, 0.72]) {
    for (const pz of [-0.72, 0.72]) {
      ctx.addBox(slideTower, 0.15, 2.95, 0.15, woodMat, px, 1.48, pz, P.inkWarm);
    }
  }
  ctx.addBox(slideTower, 1.62, 0.14, 1.62, woodMat, 0, 1.48, 0, P.inkWarm);
  // Colorful guard rails
  ctx.addBox(slideTower, 1.56, 0.56, 0.1, mintRailMat, 0, 1.84, -0.72, P.inkWarm);
  ctx.addBox(slideTower, 0.1, 0.56, 1.56, mintRailMat, -0.72, 1.84, 0, P.inkWarm);
  // Pitched pastel sky-blue gabled roof + golden finial star
  const roofL = ctx.addBox(slideTower, 1.18, 0.12, 1.92, roofMat, -0.48, 3.16, 0, 0x4b7ea0);
  roofL.rotation.z = 0.54;
  const roofR = ctx.addBox(slideTower, 1.18, 0.12, 1.92, roofMat, 0.48, 3.16, 0, 0x4b7ea0);
  roofR.rotation.z = -0.54;
  ctx.addSphere(slideTower, 0.14, ctx.createCelMat({colorHex: 0xffe06e, flatness: 0.9, isOutdoor: true}), 0, 3.55, 0.85, P.inkWarm);
  // Rear wooden climbing ladder steps
  for (let s = 0; s < 5; s++) {
    ctx.addBox(slideTower, 0.68, 0.08, 0.16, woodMat, 0, 0.28 + s * 0.28, -0.82 - (4 - s) * 0.14, P.inkWarm);
  }
  // Long sloped coral 3D slide chute extending forward-right!
  const chute = ctx.addBox(slideTower, 0.76, 0.09, 2.25, slideMat, 0, 0.84, 1.65, 0x9c4838);
  chute.rotation.x = 0.62;
  const railL = ctx.addBox(slideTower, 0.09, 0.24, 2.25, slideMat, -0.38, 0.95, 1.65, 0x9c4838);
  railL.rotation.x = 0.62;
  const railR = ctx.addBox(slideTower, 0.09, 0.24, 2.25, slideMat, 0.38, 0.95, 1.65, 0x9c4838);
  railR.rotation.x = 0.62;
  // Smooth landing lip at bottom of slide
  ctx.addBox(slideTower, 0.82, 0.09, 0.48, slideMat, 0, 0.18, 2.66, 0x9c4838);
  ctx.root.add(slideTower);

  // ---- HERO 3D WOODEN 2-SEAT SWING SET (NORTH-EAST) ----
  const swingSet = new THREE.Group();
  swingSet.name = 'playground_swing_set_3d';
  swingSet.position.set(3.45, 0, -3.75);
  swingSet.rotation.y = -0.28;
  ctx.addSoftShadowDisc(swingSet, 0, 0, 1.85, 0.95);
  // A-frame side legs & top crossbar
  for (const sx of [-1.45, 1.45]) {
    const legF = ctx.addCyl(swingSet, 0.075, 0.085, 2.85, 10, woodMat, sx, 1.38, 0.45, P.inkWarm);
    legF.rotation.x = -0.32;
    const legB = ctx.addCyl(swingSet, 0.075, 0.085, 2.85, 10, woodMat, sx, 1.38, -0.45, P.inkWarm);
    legB.rotation.x = 0.32;
  }
  const topBar = ctx.addCyl(swingSet, 0.09, 0.09, 3.28, 12, woodMat, 0, 2.72, 0, P.inkWarm);
  topBar.rotation.z = Math.PI / 2;
  // Twin hanging swings (mint seat & butter-yellow seat)
  const ropeMat = ctx.createCelMat({colorHex: 0xe6d2ac, flatness: 0.88, isOutdoor: true});
  const seatColors = [P.towerMint, 0xffe07a];
  [-0.58, 0.58].forEach((seatX, idx) => {
    const sMat = ctx.createCelMat({colorHex: seatColors[idx], flatness: 0.84, isOutdoor: true});
    const swingZ = idx === 0 ? 0.06 : -0.05;
    ctx.addCyl(swingSet, 0.018, 0.018, 1.98, 6, ropeMat, seatX - 0.24, 1.72, swingZ, P.inkWarm);
    ctx.addCyl(swingSet, 0.018, 0.018, 1.98, 6, ropeMat, seatX + 0.24, 1.72, swingZ, P.inkWarm);
    ctx.addBox(swingSet, 0.56, 0.07, 0.3, sMat, seatX, 0.72, swingZ, P.inkWarm);
  });
  ctx.root.add(swingSet);

  // ---- MID-GROUND 3D ACCESSORIES: COLORFUL SEESAW (WEST) & DUCK SPRING RIDER (EAST) ----
  const midPlay = new THREE.Group();
  midPlay.name = 'playground_mid_toys_3d';
  // Seesaw (Jungkat-Jungkit) on West lawn
  const seesaw = new THREE.Group();
  seesaw.position.set(-3.75, 0, -0.58);
  seesaw.rotation.y = 0.35;
  ctx.addSoftShadowDisc(seesaw, 0, 0, 1.35, 0.45);
  ctx.addCone(seesaw, 0.32, 0.54, 4, mintRailMat, 0, 0.27, 0, P.inkWarm);
  const plank = new THREE.Group();
  plank.position.set(0, 0.56, 0);
  plank.rotation.z = 0.16;
  ctx.addBox(plank, 2.35, 0.09, 0.32, ctx.createCelMat({colorHex: 0xffe07c, flatness: 0.86, isOutdoor: true}), 0, 0, 0, P.inkWarm);
  ctx.addBox(plank, 0.38, 0.07, 0.36, slideMat, -0.96, 0.07, 0, P.inkWarm);
  ctx.addBox(plank, 0.38, 0.07, 0.36, roofMat, 0.96, 0.07, 0, P.inkWarm);
  // Curved grab handles
  for (const hx of [-0.66, 0.66]) {
    ctx.addCyl(plank, 0.024, 0.024, 0.32, 8, mintRailMat, hx, 0.18, 0, P.inkWarm);
    const bar = ctx.addCyl(plank, 0.024, 0.024, 0.34, 8, slideMat, hx, 0.34, 0, P.inkWarm);
    bar.rotation.x = Math.PI / 2;
  }
  seesaw.add(plank);
  midPlay.add(seesaw);

  // Cute Yellow Duck Spring Rider on East lawn
  const rider = new THREE.Group();
  rider.position.set(3.65, 0, -0.92);
  rider.rotation.y = -0.55;
  ctx.addSoftShadowDisc(rider, 0, 0, 0.52, 0.44);
  const coilMat = ctx.createCelMat({colorHex: 0x76b8e0, flatness: 0.8, isOutdoor: true});
  for (let c = 0; c < 4; c++) {
    ctx.addTorus(rider, 0.13, 0.03, 8, 14, coilMat, 0, 0.1 + c * 0.09, 0, 0x456e8a);
  }
  const duckMat = ctx.createCelMat({colorHex: 0xffe274, shadowTintHex: 0xe6be4c, flatness: 0.86, isOutdoor: true});
  const beakMat = ctx.createCelMat({colorHex: 0xf49058, flatness: 0.84, isOutdoor: true});
  ctx.addSphere(rider, 0.28, duckMat, 0, 0.62, 0, P.inkWarm, [1.45, 0.92, 0.88]);
  ctx.addSphere(rider, 0.19, duckMat, 0.32, 0.92, 0, P.inkWarm);
  ctx.addCone(rider, 0.08, 0.18, 10, beakMat, 0.52, 0.9, 0, P.inkWarm).rotation.z = -Math.PI / 2;
  const riderHandle = ctx.addCyl(rider, 0.022, 0.022, 0.44, 8, slideMat, 0.25, 0.94, 0, P.inkWarm);
  riderHandle.rotation.x = Math.PI / 2;
  midPlay.add(rider);
  ctx.root.add(midPlay);

  // ---- SOUTH PARK ZONE (CLEAR BEHIND FRONT CAMERA, AWESOME IN BALIK POV!): BENCH, PICNIC BASKET & TOY CHEST ----
  const southPark = new THREE.Group();
  southPark.name = 'playground_south_bench_and_toys';
  // Slatted Wooden Park Bench (South-West) + Woven Picnic Basket
  const bench = new THREE.Group();
  bench.position.set(-2.95, 0, 4.78);
  bench.rotation.y = Math.PI;
  ctx.addSoftShadowDisc(bench, 0, 0, 1.25, 0.52);
  for (const bx of [-0.92, 0.92]) {
    ctx.addBox(bench, 0.1, 0.48, 0.56, mintRailMat, bx, 0.24, 0, 0x4b7e68);
    ctx.addBox(bench, 0.09, 0.54, 0.09, mintRailMat, bx, 0.72, -0.26, 0x4b7e68);
  }
  ctx.addBox(bench, 2.15, 0.08, 0.54, woodMat, 0, 0.48, 0, P.inkWarm);
  ctx.addBox(bench, 2.15, 0.14, 0.07, woodMat, 0, 0.78, -0.24, P.inkWarm);
  ctx.addBox(bench, 2.15, 0.14, 0.07, woodMat, 0, 0.98, -0.24, P.inkWarm);
  // Picnic basket with checkered cloth on the park bench!
  const basketMat = ctx.createCelMat({colorHex: 0xe6b87c, shadowTintHex: 0xc29258, flatness: 0.82, isOutdoor: true});
  ctx.addBox(bench, 0.54, 0.28, 0.38, basketMat, 0.45, 0.66, 0.02, P.inkWarm);
  ctx.addBox(bench, 0.56, 0.05, 0.4, slideMat, 0.45, 0.82, 0.02, P.inkWarm);
  ctx.addTorus(bench, 0.22, 0.024, 8, 14, basketMat, 0.45, 0.88, 0.02, P.inkWarm);
  southPark.add(bench);

  // Pastel Toy Chest overflowing with balls, stacking rings & blocks (South-East)
  const chest = new THREE.Group();
  chest.position.set(2.95, 0, 4.78);
  ctx.addSoftShadowDisc(chest, 0, 0, 0.95, 0.55);
  ctx.addBox(chest, 1.38, 0.68, 0.78, roofMat, 0, 0.34, 0, 0x4b7ea0);
  const lid = ctx.addBox(chest, 1.42, 0.1, 0.82, ctx.createCelMat({colorHex: 0xffe488, flatness: 0.86, isOutdoor: true}), 0, 0.95, 0.48, P.inkWarm);
  lid.rotation.x = 1.08;
  // Toys peeking out of chest
  buildStripedBall3D(ctx, chest, maxAnisotropy, -0.35, 0.78, -0.05, 0.18, true);
  ctx.addBox(chest, 0.22, 0.22, 0.22, slideMat, 0.12, 0.76, 0.04, P.inkWarm);
  ctx.addBox(chest, 0.2, 0.2, 0.2, mintRailMat, 0.38, 0.75, -0.06, P.inkWarm);
  // Rainbow ring stacker beside toy chest
  ctx.addCyl(chest, 0.04, 0.04, 0.42, 8, woodMat, -1.02, 0.21, -0.08, P.inkWarm);
  [0xf48a72, 0xffe07a, 0x8fd6ba, 0x88c8ee].forEach((rc, ri) => {
    ctx.addTorus(chest, 0.16 - ri * 0.022, 0.045, 10, 16, ctx.createCelMat({colorHex: rc, flatness: 0.86, isOutdoor: true}), -1.02, 0.07 + ri * 0.085, -0.08, P.inkWarm);
  });
  southPark.add(chest);
  ctx.root.add(southPark);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. RUANG GYM (`gym_pastel`)
// ============================================================================

export const FULL3D_GYM_PASTEL_25D_PALETTE = {
  wallMintA: 0xbcead8,
  wallMintB: 0xcff3e5,
  wallButterA: 0xf7f2c8,
  wallButterB: 0xebf0be,
  ceilingCream: 0xfdf5df,
  floorHoney: 0xefb66c,
  matCream: 0xebe9cc,
  matSageBorder: 0xc2d8aa,
  mirrorOak: 0xe2a660,
  doorCoral: 0xf29378,
  clockLavender: 0xdab2de,
  treadmillTeal: 0x7bc2be,
  treadmillDeck: 0x5c6674,
  inkWarm: 0x8a5d3b,
} as const;

export function computeFull3DGymPastelBounds(floorY: number): Full3DRoomBounds {
  const width = 11.2;
  const depth = 11.6;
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
    defaultRadius: 3.78,
    minDistance: 2.1,
    maxDistance: 4.2,
    targetY: floorY + 1.18,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DGymPastelFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'treadmills_nw', minX: -4.75, maxX: -1.35, minZ: -5.35, maxZ: -3.05},
    {id: 'dumbbell_rack_north', minX: -0.95, maxX: 1.45, minZ: -5.45, maxZ: -4.25},
    {id: 'weight_bench_ne', minX: 2.05, maxX: 4.85, minZ: -5.35, maxZ: -3.05},
    {id: 'kettlebell_plyo_west', minX: -5.25, maxX: -3.25, minZ: -1.15, maxZ: 1.45},
    {id: 'yoga_zone_east', minX: 3.05, maxX: 5.25, minZ: -1.85, maxZ: 1.55},
    {id: 'locker_bank_sw', minX: -4.85, maxX: -1.15, minZ: 4.35, maxZ: 5.55},
    {id: 'water_cooler_se', minX: 1.55, maxX: 4.65, minZ: 4.35, maxZ: 5.55},
  ];
}

/** Sculpted 3D pastel treadmill with running belt, console screen, handrails & water bottle. */
function buildTreadmill3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  accentHex: number,
): void {
  const P = FULL3D_GYM_PASTEL_25D_PALETTE;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const bodyMat = ctx.createCelMat({colorHex: accentHex, shadowTintHex: 0x5c9c98, flatness: 0.78});
  const beltMat = ctx.createCelMat({colorHex: P.treadmillDeck, shadowTintHex: 0x3f4754, flatness: 0.82});
  const creamMat = ctx.createCelMat({colorHex: 0xfbf4df, shadowTintHex: 0xe0d2b4, flatness: 0.86});
  const screenMat = ctx.createCelMat({colorHex: 0xbaf2ff, flatness: 0.94, emissiveBoost: 0.2});
  ctx.registerEmissiveLampMat(screenMat, 0.16, 0.65);

  ctx.addSoftShadowDisc(g, 0, 0, 0.62, 0.92);
  // Running deck & belt
  ctx.addBox(g, 0.92, 0.16, 1.72, bodyMat, 0, 0.1, 0, 0x4b7472);
  ctx.addBox(g, 0.72, 0.04, 1.52, beltMat, 0, 0.19, 0.05, 0x353d48);
  // Front motor hood
  ctx.addBox(g, 0.92, 0.24, 0.42, creamMat, 0, 0.24, -0.68, P.inkWarm);
  // Twin upright pillars + side handrails
  for (const ux of [-0.4, 0.4]) {
    const col = ctx.addCyl(g, 0.045, 0.05, 1.18, 10, creamMat, ux, 0.78, -0.58, P.inkWarm);
    col.rotation.x = 0.14;
    const rail = ctx.addCyl(g, 0.032, 0.032, 0.56, 8, bodyMat, ux, 1.06, -0.26, 0x4b7472);
    rail.rotation.x = Math.PI / 2 - 0.18;
  }
  // Angled LED console & water bottle
  const consoleBox = ctx.addBox(g, 0.9, 0.36, 0.22, bodyMat, 0, 1.32, -0.46, 0x4b7472);
  consoleBox.rotation.x = -0.45;
  const screen = ctx.addBox(g, 0.48, 0.2, 0.05, screenMat, 0, 1.35, -0.36, 0x4c7c98);
  screen.rotation.x = -0.45;
  ctx.addCyl(g, 0.045, 0.045, 0.2, 10, ctx.createCelMat({colorHex: 0xf4a094, flatness: 0.86}), 0.32, 1.34, -0.32, P.inkWarm);

  parent.add(g);
}

/** Sculpted 3D pastel hex dumbbell. */
function buildDumbbell3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  colorHex: number,
  scale = 1,
): void {
  const mat = ctx.createCelMat({colorHex, flatness: 0.82});
  const barMat = ctx.createCelMat({colorHex: 0xd4dfe8, flatness: 0.82});
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const bar = ctx.addCyl(g, 0.022, 0.022, 0.24, 8, barMat, 0, 0, 0, 0x627488);
  bar.rotation.z = Math.PI / 2;
  const wL = ctx.addCyl(g, 0.072, 0.072, 0.075, 6, mat, -0.11, 0, 0, 0x5c483c);
  wL.rotation.z = Math.PI / 2;
  const wR = ctx.addCyl(g, 0.072, 0.072, 0.075, 6, mat, 0.11, 0, 0, 0x5c483c);
  wR.rotation.z = Math.PI / 2;
  parent.add(g);
}

export function buildFull3DGymPastel(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DGymPastelBounds(floorY);
  const {width: W, depth: D, height: H, halfW, halfD} = bounds;
  const P = FULL3D_GYM_PASTEL_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_gym_pastel', floorY, [-3.4, 3.4, -3.4, 3.4], [0, H - 0.35, 0]);

  ctx.buildSkyAndBackyard({
    seed: 8202,
    fenceNorthZ: -10.5,
    fenceWestX: -10.5,
  });

  const arch = new THREE.Group();
  arch.name = 'gym_pastel_architecture';
  ctx.root.add(arch);

  // ---- WARM HONEY-OAK WOOD FLOOR + LARGE ROUNDED SAGE-CREAM EXERCISE MAT ----
  const floorTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#efb86e';
        c.fillRect(0, 0, w, h);
        const planks = 8;
        const ph = h / planks;
        const tones = ['#f4c27c', '#eab162', '#f1bc72', '#e7ab5c'];
        for (let i = 0; i < planks; i++) {
          c.fillStyle = tones[i % tones.length];
          c.fillRect(0, i * ph, w, ph);
          c.strokeStyle = 'rgba(156, 98, 44, 0.35)';
          c.lineWidth = 2.4;
          c.beginPath();
          c.moveTo(0, i * ph);
          c.lineTo(w, i * ph);
          c.stroke();
          const joint = ((i * 179 + 72) % (w - 84)) + 42;
          c.beginPath();
          c.moveTo(joint, i * ph);
          c.lineTo(joint, (i + 1) * ph);
          c.stroke();
        }
      },
      512,
      512,
      3.2,
      3.2,
    ),
  );
  const floorMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: floorTex,
    shadowTintHex: 0xd0924c,
    flatness: 0.86,
    sunPool: true,
    sunDir: [-0.7, 0.72, 0.15],
  });
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'gym_oak_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  // Iconic rounded sage-bordered cream exercise mat (y >= 0.025 so zero Z-fighting)
  const gymMatGroup = new THREE.Group();
  gymMatGroup.name = 'gym_center_exercise_mat';
  gymMatGroup.position.set(0, 0.026, -0.35);
  ctx.addBox(gymMatGroup, 5.4, 0.024, 4.15, ctx.createCelMat({colorHex: P.matSageBorder, flatness: 0.9}), 0, 0, 0, 0x7a9668);
  ctx.addBox(gymMatGroup, 4.95, 0.028, 3.7, ctx.createCelMat({colorHex: P.matCream, flatness: 0.92}), 0, 0.004, 0, 0x9ab288);
  ctx.root.add(gymMatGroup);

  // ---- MINT STRIPED NORTH WALL, BUTTERCREAM STRIPED SIDE WALLS, CEILING & BASEBOARDS ----
  const mintStripeTex = ctx.trackTex(createVerticalStripeTex(maxAnisotropy, '#bcead8', '#d2f5e7', 6));
  const butterStripeTex = ctx.trackTex(createVerticalStripeTex(maxAnisotropy, '#f8f4cc', '#eef2be', 6));
  const mintWallMat = ctx.createCelMat({colorHex: 0xffffff, map: mintStripeTex, shadowTintHex: 0x98ceba, flatness: 0.88});
  const butterWallMat = ctx.createCelMat({colorHex: 0xffffff, map: butterStripeTex, shadowTintHex: 0xd8d6a6, flatness: 0.88});
  const trimWhiteMat = ctx.createCelMat({colorHex: 0xfefcf6, shadowTintHex: 0xdce0e4, flatness: 0.92});
  const ceilingMat = ctx.createCelMat({colorHex: P.ceilingCream, shadowTintHex: 0xe6d8ba, flatness: 0.9});
  const oakMat = ctx.createCelMat({colorHex: P.mirrorOak, shadowTintHex: 0xbe8240, flatness: 0.78});

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);
  // Recessed warm ceiling studio lights
  const lightGlow = ctx.createCelMat({colorHex: 0xfff8dc, flatness: 0.95, emissiveBoost: 0.2});
  ctx.registerEmissiveLampMat(lightGlow, 0.16, 0.82);
  for (const lx of [-2.8, 0, 2.8]) {
    ctx.addBox(arch, 1.35, 0.08, 0.42, trimWhiteMat, lx, H - 0.04, -1.5, P.inkWarm);
    ctx.addBox(arch, 1.22, 0.09, 0.32, lightGlow, lx, H - 0.05, -1.5, null);
  }

  // 4 Walls + crisp white baseboards
  ctx.addBox(arch, W, H, 0.2, mintWallMat, 0, H / 2, -halfD, 0x7cb6a2);
  ctx.addBox(arch, W, H, 0.2, mintWallMat, 0, H / 2, halfD, 0x7cb6a2);
  ctx.addBox(arch, 0.2, H, D, butterWallMat, -halfW, H / 2, 0, 0xb8b688);
  ctx.addBox(arch, 0.2, H, D, butterWallMat, halfW, H / 2, 0, 0xb8b688);

  ctx.addBox(arch, W, 0.24, 0.08, trimWhiteMat, 0, 0.12, -halfD + 0.12, 0xb0b8be);
  ctx.addBox(arch, W, 0.24, 0.08, trimWhiteMat, 0, 0.12, halfD - 0.12, 0xb0b8be);
  ctx.addBox(arch, 0.08, 0.24, D, trimWhiteMat, -halfW + 0.12, 0.12, 0, 0xb0b8be);
  ctx.addBox(arch, 0.08, 0.24, D, trimWhiteMat, halfW - 0.12, 0.12, 0, 0xb0b8be);

  // ---- ICONIC LARGE OAK-FRAMED STUDIO MIRROR ON NORTH WALL (matching 2.5D plate!) ----
  const mirrorGroup = new THREE.Group();
  mirrorGroup.name = 'gym_north_studio_mirror';
  const mirrorTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#eef9f4');
        g.addColorStop(0.55, '#dff4fa');
        g.addColorStop(1, '#cdecf9');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        // Crisp diagonal specular bands just like the 2.5D gym plate
        c.fillStyle = 'rgba(255, 255, 255, 0.62)';
        c.beginPath();
        c.moveTo(w * 0.24, 0);
        c.lineTo(w * 0.42, 0);
        c.lineTo(0, h * 0.62);
        c.lineTo(0, h * 0.36);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(w * 0.88, 0);
        c.lineTo(w * 0.98, 0);
        c.lineTo(w * 0.48, h);
        c.lineTo(w * 0.38, h);
        c.closePath();
        c.fill();
      },
      512,
      360,
    ),
  );
  ctx.addBox(mirrorGroup, 4.35, 2.48, 0.16, oakMat, 0, 2.38, -halfD + 0.16, P.inkWarm);
  ctx.addBox(mirrorGroup, 3.96, 2.1, 0.18, ctx.createCelMat({colorHex: 0xffffff, map: mirrorTex, flatness: 0.94}), 0, 2.38, -halfD + 0.17, P.inkWarm);
  ctx.root.add(mirrorGroup);

  // ---- ICONIC CORAL GLASS DOOR ON WEST WALL + CLOCK & PENNANT POSTER ON EAST WALL ----
  const wallFixtures = new THREE.Group();
  wallFixtures.name = 'gym_wall_fixtures';
  const coralMat = ctx.createCelMat({colorHex: P.doorCoral, shadowTintHex: 0xcc6e56, flatness: 0.82});
  const doorGlassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(214, 246, 255, 0.35)'));
  const doorGlassMat = ctx.createCelMat({colorHex: 0xe6f8ff, map: doorGlassTex, flatness: 0.94, emissiveBoost: 0.15});
  ctx.addBox(wallFixtures, 0.16, 3.18, 1.56, coralMat, -halfW + 0.14, 1.59, -2.35, 0x9c4d3a);
  ctx.addBox(wallFixtures, 0.18, 1.24, 0.96, doorGlassMat, -halfW + 0.15, 1.82, -2.35, 0x7aa4bc);
  ctx.addBox(wallFixtures, 0.18, 0.56, 0.42, doorGlassMat, -halfW + 0.15, 2.78, -2.6, 0x7aa4bc);
  ctx.addBox(wallFixtures, 0.18, 0.56, 0.42, doorGlassMat, -halfW + 0.15, 2.78, -2.1, 0x7aa4bc);
  ctx.addBox(wallFixtures, 0.18, 0.54, 0.42, doorGlassMat, -halfW + 0.15, 0.78, -2.6, 0x7aa4bc);
  ctx.addBox(wallFixtures, 0.18, 0.54, 0.42, doorGlassMat, -halfW + 0.15, 0.78, -2.1, 0x7aa4bc);

  // Lavender Wall Clock on East wall
  const clockMat = ctx.createCelMat({colorHex: P.clockLavender, shadowTintHex: 0xb68cbe, flatness: 0.84});
  const clockRim = ctx.addCyl(wallFixtures, 0.36, 0.36, 0.12, 18, clockMat, halfW - 0.14, 3.32, -2.25, 0x7a5682);
  clockRim.rotation.z = Math.PI / 2;
  const clockFace = ctx.addCyl(wallFixtures, 0.28, 0.28, 0.13, 18, trimWhiteMat, halfW - 0.15, 3.32, -2.25, P.inkWarm);
  clockFace.rotation.z = Math.PI / 2;
  ctx.addBox(wallFixtures, 0.04, 0.18, 0.03, ctx.createCelMat({colorHex: 0x62a89e, flatness: 0.88}), halfW - 0.22, 3.38, -2.25, null);
  ctx.addBox(wallFixtures, 0.04, 0.03, 0.14, ctx.createCelMat({colorHex: 0x62a89e, flatness: 0.88}), halfW - 0.22, 3.32, -2.31, null);

  // Framed Sun Pennant Poster below East wall clock
  const posterTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#fff9e6';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#a4dcf2';
        c.beginPath();
        c.moveTo(64, 108);
        c.lineTo(w - 48, 162);
        c.lineTo(64, 216);
        c.closePath();
        c.fill();
        c.strokeStyle = '#7e5a42';
        c.lineWidth = 6;
        c.stroke();
        c.fillStyle = '#ffe078';
        c.beginPath();
        c.arc(138, 162, 30, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#92d29a';
        c.fillRect(80, 266, w - 160, 14);
        c.fillRect(108, 294, w - 216, 12);
      },
      300,
      360,
    ),
  );
  ctx.addBox(wallFixtures, 0.1, 1.18, 0.92, oakMat, halfW - 0.14, 2.24, -2.25, P.inkWarm);
  ctx.addBox(wallFixtures, 0.11, 1.0, 0.76, ctx.createCelMat({colorHex: 0xffffff, map: posterTex, flatness: 0.92}), halfW - 0.15, 2.24, -2.25, P.inkWarm);
  ctx.root.add(wallFixtures);

  // ---- HERO 3D GYM EQUIPMENT: TWIN TREADMILLS, DUMBBELL RACK & WEIGHT BENCH ----
  const equipment = new THREE.Group();
  equipment.name = 'gym_hero_equipment_3d';
  buildTreadmill3D(ctx, equipment, -3.75, -4.1, 0.12, P.treadmillTeal);
  buildTreadmill3D(ctx, equipment, -2.25, -4.1, 0.04, 0xf2a288);

  // 2-Tier Dumbbell Rack with 10 Color-Coded 3D Dumbbells beneath the studio mirror!
  const rackGroup = new THREE.Group();
  rackGroup.position.set(0.25, 0, -4.75);
  ctx.addSoftShadowDisc(rackGroup, 0, 0, 1.15, 0.42);
  const steelMat = ctx.createCelMat({colorHex: 0x728496, shadowTintHex: 0x526272, flatness: 0.78});
  for (const rx of [-0.95, 0.95]) {
    ctx.addBox(rackGroup, 0.08, 0.86, 0.48, steelMat, rx, 0.43, 0, 0x3f4c5a);
  }
  ctx.addBox(rackGroup, 2.02, 0.06, 0.38, steelMat, 0, 0.34, 0.04, 0x3f4c5a);
  ctx.addBox(rackGroup, 2.02, 0.06, 0.36, steelMat, 0, 0.74, -0.02, 0x3f4c5a);
  const dbColors = [0xf48a78, 0xffe07a, 0x8ad6b4, 0x8cc8ee, 0xd4b2ec];
  for (let i = 0; i < 5; i++) {
    const dx = -0.76 + i * 0.38;
    buildDumbbell3D(ctx, rackGroup, dx, 0.44, 0.06, dbColors[i], 1.12);
    buildDumbbell3D(ctx, rackGroup, dx, 0.83, 0.0, dbColors[(i + 2) % dbColors.length], 0.92);
  }
  equipment.add(rackGroup);

  // Weight Bench + Barbell Squat Rack with Pastel Plates (North-East)
  const benchPress = new THREE.Group();
  benchPress.position.set(3.35, 0, -4.15);
  benchPress.rotation.y = -0.22;
  ctx.addSoftShadowDisc(benchPress, 0, 0, 1.18, 0.88);
  const padMat = ctx.createCelMat({colorHex: P.doorCoral, shadowTintHex: 0xc86a52, flatness: 0.8});
  // Bench legs & padded top
  ctx.addBox(benchPress, 0.52, 0.14, 1.38, padMat, 0, 0.54, 0.18, 0x9c4836);
  ctx.addBox(benchPress, 0.12, 0.46, 0.12, steelMat, 0, 0.23, 0.74, 0x3f4c5a);
  ctx.addBox(benchPress, 0.12, 0.46, 0.12, steelMat, 0, 0.23, -0.38, 0x3f4c5a);
  // Twin vertical barbell uprights + crossbar
  for (const ux of [-0.62, 0.62]) {
    ctx.addBox(benchPress, 0.09, 1.35, 0.09, steelMat, ux, 0.68, -0.42, 0x3f4c5a);
  }
  // Chrome barbell + 3 pairs of pastel weight plates!
  const chromeMat = ctx.createCelMat({colorHex: 0xdce8f2, flatness: 0.8});
  const bar = ctx.addCyl(benchPress, 0.028, 0.028, 2.08, 10, chromeMat, 0, 1.18, -0.42, 0x566878);
  bar.rotation.z = Math.PI / 2;
  const plateDefs: Array<[number, number, number]> = [
    [0.72, 0.26, 0x8cc8ee],
    [0.82, 0.22, 0xf48a78],
    [0.9, 0.17, 0xffe07a],
  ];
  for (const [offset, rad, hex] of plateDefs) {
    const pMat = ctx.createCelMat({colorHex: hex, flatness: 0.82});
    for (const sign of [-1, 1]) {
      const p = ctx.addCyl(benchPress, rad, rad, 0.06, 16, pMat, sign * offset, 1.18, -0.42, P.inkWarm);
      p.rotation.z = Math.PI / 2;
    }
  }
  equipment.add(benchPress);
  ctx.root.add(equipment);

  // ---- MID-GROUND 3D ACCESSORIES: KETTLEBELLS & PLYO BOX (WEST) + YOGA BALLS & MAT BASKET (EAST) ----
  const sideGear = new THREE.Group();
  sideGear.name = 'gym_side_accessories_3d';
  // West: Wooden Plyo Jump Box + 3 Pastel Kettlebells
  ctx.addSoftShadowDisc(sideGear, -4.35, 0.35, 0.72, 0.72);
  ctx.addBox(sideGear, 0.82, 0.62, 0.76, oakMat, -4.35, 0.31, 0.35, P.inkWarm);
  const kbColors = [0xf48a78, 0x7bc2be, 0xffe07a];
  kbColors.forEach((hex, idx) => {
    const kz = -0.68 + idx * 0.38;
    const kx = -3.72;
    const kbMat = ctx.createCelMat({colorHex: hex, flatness: 0.82});
    ctx.addSphere(sideGear, 0.13 + idx * 0.015, kbMat, kx, 0.14 + idx * 0.015, kz, P.inkWarm);
    ctx.addTorus(sideGear, 0.085, 0.022, 8, 14, kbMat, kx, 0.29 + idx * 0.02, kz, P.inkWarm);
  });

  // East: Twin Giant Pastel Yoga Balls + Woven Basket of 4 Rolled Yoga Mats + Foam Roller!
  ctx.addSoftShadowDisc(sideGear, 3.95, -0.95, 0.55, 0.55);
  ctx.addSphere(sideGear, 0.44, ctx.createCelMat({colorHex: 0xf8b2c6, shadowTintHex: 0xd88ca4, flatness: 0.84}), 3.95, 0.44, -0.95, 0x9c5a6e);
  ctx.addSoftShadowDisc(sideGear, 4.35, 0.05, 0.48, 0.48);
  ctx.addSphere(sideGear, 0.38, ctx.createCelMat({colorHex: 0x94d2ee, shadowTintHex: 0x6eaad0, flatness: 0.84}), 4.35, 0.38, 0.05, 0x4b7896);
  // Woven mat basket holding 4 vertical rolled colorful yoga mats
  const matBasketMat = ctx.createCelMat({colorHex: 0xe6b67c, shadowTintHex: 0xc29058, flatness: 0.8});
  ctx.addCyl(sideGear, 0.34, 0.28, 0.58, 14, matBasketMat, 4.15, 0.29, 0.98, P.inkWarm);
  const rollColors = [0x92d8b8, 0xd8b4ee, 0xf6b092, 0xffe484];
  [[-0.1, -0.1], [0.1, -0.08], [-0.08, 0.1], [0.1, 0.1]].forEach(([ox, oz], ri) => {
    const roll = ctx.addCyl(
      sideGear,
      0.08,
      0.08,
      0.86,
      12,
      ctx.createCelMat({colorHex: rollColors[ri], flatness: 0.86}),
      4.15 + ox,
      0.56,
      0.98 + oz,
      P.inkWarm,
    );
    roll.rotation.z = (ri - 1.5) * 0.08;
  });
  ctx.root.add(sideGear);

  // ---- SOUTH WALL (CLEAR OF FRONT CAMERA, AWESOME IN BALIK POV!): PASTEL LOCKERS, BENCH & WATER COOLER ----
  const southGym = new THREE.Group();
  southGym.name = 'gym_south_lockers_zone';
  const lockerMint = ctx.createCelMat({colorHex: 0x9adcc8, shadowTintHex: 0x72b6a2, flatness: 0.8});
  const lockerPeach = ctx.createCelMat({colorHex: 0xf8c6a8, shadowTintHex: 0xd69e80, flatness: 0.8});
  ctx.addSoftShadowDisc(southGym, -3.0, 5.02, 1.75, 0.55);
  for (let l = 0; l < 4; l++) {
    const lx = -4.2 + l * 0.8;
    ctx.addBox(southGym, 0.76, 2.24, 0.68, l % 2 === 0 ? lockerMint : lockerPeach, lx, 1.12, 5.05, P.inkWarm);
    // Locker louvers & handle facing north into the room
    for (let v = 0; v < 3; v++) {
      ctx.addBox(southGym, 0.44, 0.04, 0.04, steelMat, lx, 1.88 - v * 0.1, 4.7, null);
    }
    ctx.addBox(southGym, 0.05, 0.24, 0.06, chromeMat, lx + 0.26, 1.16, 4.69, 0x566878);
  }
  // Oak towel bench + folded gym towels & pastel duffel bag in front of lockers
  ctx.addBox(southGym, 1.75, 0.09, 0.48, oakMat, 0.15, 0.46, 4.92, P.inkWarm);
  ctx.addBox(southGym, 0.12, 0.44, 0.42, steelMat, -0.58, 0.22, 4.92, 0x3f4c5a);
  ctx.addBox(southGym, 0.12, 0.44, 0.42, steelMat, 0.88, 0.22, 4.92, 0x3f4c5a);
  ctx.addBox(southGym, 0.42, 0.1, 0.32, trimWhiteMat, -0.35, 0.55, 4.92, P.inkWarm);
  ctx.addBox(southGym, 0.4, 0.09, 0.3, ctx.createCelMat({colorHex: 0x9cd8ee, flatness: 0.88}), -0.35, 0.64, 4.92, P.inkWarm);
  ctx.addCyl(southGym, 0.17, 0.17, 0.54, 12, padMat, 0.45, 0.66, 4.92, 0x9c4836).rotation.z = Math.PI / 2;

  // Chilled Water Cooler Dispenser with glowing blue water jug + cup stack (South-East)
  ctx.addSoftShadowDisc(southGym, 3.1, 4.98, 0.55, 0.48);
  ctx.addBox(southGym, 0.56, 1.18, 0.56, trimWhiteMat, 3.1, 0.59, 5.02, P.inkWarm);
  ctx.addBox(southGym, 0.42, 0.34, 0.08, ctx.createCelMat({colorHex: 0xdceaf2, flatness: 0.88}), 3.1, 0.88, 4.72, 0x6c8296);
  ctx.addCyl(southGym, 0.24, 0.24, 0.62, 16, ctx.createCelMat({colorHex: 0x9ce2fc, flatness: 0.9}), 3.1, 1.5, 5.02, 0x5a96b6);
  ctx.addCyl(southGym, 0.07, 0.06, 0.28, 10, trimWhiteMat, 3.55, 1.02, 4.98, P.inkWarm);
  buildTropicalPlanter(ctx, southGym, 4.25, 0, 4.88, 0.92, 0xf2b594, P.inkWarm, false, false);
  ctx.root.add(southGym);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 3. KOLAM RENANG (`pool_sunny`)
// ============================================================================

export const FULL3D_POOL_SUNNY_25D_PALETTE = {
  deckSand: 0xf8dfa6,
  deckTileWarm: 0xf0cc82,
  wallCream: 0xfef4d8,
  wallCoralTrim: 0xf29f84,
  pergolaWood: 0xdca064,
  pergolaShadow: 0xb67a42,
  waterAqua: 0x74dcf2,
  waterDeep: 0x4cc4e2,
  cabanaMint: 0xaee4d4,
  cabanaCream: 0xfff6e2,
  loungerCoral: 0xf48c74,
  coolerSky: 0x84c8ec,
  inkWarm: 0x8b5d3e,
} as const;

export function computeFull3DPoolSunnyBounds(floorY: number): Full3DRoomBounds {
  const width = 12.0;
  const depth = 12.2;
  const height = 5.2;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 46,
    defaultRadius: 3.92,
    minDistance: 2.2,
    maxDistance: 4.4,
    targetY: floorY + 1.18,
    cameraY: floorY + 1.52,
  };
}

export function getFull3DPoolSunnyFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'swimming_pool_north', minX: -4.15, maxX: 1.85, minZ: -4.95, maxZ: -1.75},
    {id: 'cabana_booth_east', minX: 3.15, maxX: 5.65, minZ: -4.15, maxZ: -0.75},
    {id: 'west_planters_lounger', minX: -5.65, maxX: -2.45, minZ: -1.65, maxZ: 2.35},
    {id: 'cooler_towels_east', minX: 2.75, maxX: 5.25, minZ: -0.35, maxZ: 1.95},
    {id: 'south_lounger_surfboard', minX: -4.65, maxX: -1.15, minZ: 4.15, maxZ: 5.55},
    {id: 'south_shower_lifering', minX: 1.85, maxX: 4.85, minZ: 4.15, maxZ: 5.55},
  ];
}

/** Sculpted pastel striped beach umbrella + sun lounger + rolled towel. */
function buildPoolLoungerAndUmbrella(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  stripeA: number,
  stripeB: number,
): void {
  const P = FULL3D_POOL_SUNNY_25D_PALETTE;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const woodMat = ctx.createCelMat({colorHex: P.pergolaWood, shadowTintHex: P.pergolaShadow, flatness: 0.8, isOutdoor: true});
  const matA = ctx.createCelMat({colorHex: stripeA, flatness: 0.86, isOutdoor: true});
  const matB = ctx.createCelMat({colorHex: stripeB, flatness: 0.9, isOutdoor: true});

  ctx.addSoftShadowDisc(g, 0, 0, 1.05, 0.65);
  // Reclined wooden lounger frame + legs + cushioned mattress
  ctx.addBox(g, 0.88, 0.1, 1.55, woodMat, 0, 0.34, 0.18, P.inkWarm);
  ctx.addBox(g, 0.78, 0.11, 1.44, matA, 0, 0.43, 0.18, P.inkWarm);
  const backRest = ctx.addBox(g, 0.78, 0.11, 0.76, matA, 0, 0.66, -0.78, P.inkWarm);
  backRest.rotation.x = 0.68;
  // Rolled mint towel pillow on headrest
  const towel = ctx.addCyl(g, 0.095, 0.095, 0.62, 12, ctx.createCelMat({colorHex: P.cabanaMint, flatness: 0.88, isOutdoor: true}), 0, 0.86, -0.92, P.inkWarm);
  towel.rotation.z = Math.PI / 2;
  for (const lx of [-0.36, 0.36]) {
    for (const lz of [-0.46, 0.76]) {
      ctx.addBox(g, 0.08, 0.32, 0.08, woodMat, lx, 0.16, lz, P.inkWarm);
    }
  }

  // Tall Striped Beach Umbrella standing beside lounger
  const umb = new THREE.Group();
  umb.position.set(-0.74, 0, -0.58);
  umb.rotation.z = -0.1;
  ctx.addCyl(umb, 0.24, 0.28, 0.12, 12, ctx.createCelMat({colorHex: 0xdcc29a, flatness: 0.84, isOutdoor: true}), 0, 0.06, 0, P.inkWarm);
  ctx.addCyl(umb, 0.042, 0.042, 2.38, 10, woodMat, 0, 1.2, 0, P.inkWarm);
  // 8-segment pastel striped umbrella canopy
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const panel = ctx.addCone(umb, 0.56, 0.62, 4, s % 2 === 0 ? matA : matB, Math.cos(a) * 0.46, 2.26, Math.sin(a) * 0.46, P.inkWarm);
    panel.scale.set(1.2, 0.62, 1.2);
    panel.rotation.y = -a;
    panel.rotation.z = -0.25;
  }
  ctx.addSphere(umb, 0.09, woodMat, 0, 2.54, 0, P.inkWarm);
  g.add(umb);

  parent.add(g);
}

export function buildFull3DSwimmingPool(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DPoolSunnyBounds(floorY);
  const {halfW, halfD} = bounds;
  const P = FULL3D_POOL_SUNNY_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_pool_sunny', floorY, [-4.8, 4.8, -4.5, 4.5], [0, 4.5, 0]);

  ctx.buildSkyAndBackyard({
    seed: 8303,
    fenceNorthZ: -14.5,
    fenceWestX: -14.5,
    treePositions: [
      {x: -7.4, z: -6.2, scale: 1.55},
      {x: 7.4, z: -5.8, scale: 1.52},
      {x: -7.8, z: 2.2, scale: 1.4},
      {x: 7.8, z: 2.4, scale: 1.42},
      {x: -5.2, z: 8.2, scale: 1.38},
      {x: 5.8, z: 8.2, scale: 1.38},
    ],
  });

  const arch = new THREE.Group();
  arch.name = 'pool_courtyard_architecture';
  ctx.root.add(arch);

  // ---- GOLDEN SANDSTONE FLAGSTONE DECK (matching 2.5D plate!) ----
  const flagstoneTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#f8dfa6';
        c.fillRect(0, 0, w, h);
        const stones = [
          [0, 0, 260, 172, '#f9e3ae'],
          [260, 0, 252, 172, '#f1cf88'],
          [0, 172, 178, 168, '#f0cc82'],
          [178, 172, 224, 168, '#fbe6b6'],
          [402, 172, 110, 168, '#f3d492'],
          [0, 340, 294, 172, '#f7dd9e'],
          [294, 340, 218, 172, '#efd08a'],
        ] as const;
        for (const [x, y, sw, sh, hex] of stones) {
          c.fillStyle = hex;
          c.fillRect(x + 3, y + 3, sw - 6, sh - 6);
          c.strokeStyle = 'rgba(154, 108, 68, 0.42)';
          c.lineWidth = 4;
          c.strokeRect(x + 2, y + 2, sw - 4, sh - 4);
        }
      },
      512,
      512,
      3.4,
      3.4,
    ),
  );
  const deckMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: flagstoneTex,
    shadowTintHex: 0xd8b472,
    flatness: 0.88,
    sunPool: true,
    isOutdoor: true,
  });
  const deck = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(16, 16)), deckMat);
  deck.name = 'pool_sandstone_deck';
  deck.rotation.x = -Math.PI / 2;
  arch.add(deck);

  // ---- CREAM STUCCO COURTYARD WALLS + CORAL COPING + PILLAR COLUMNS + OVERHEAD TIMBER PERGOLA ----
  const wallCreamMat = ctx.createCelMat({colorHex: P.wallCream, shadowTintHex: 0xe6d6b0, flatness: 0.88, isOutdoor: true});
  const coralTrimMat = ctx.createCelMat({colorHex: P.wallCoralTrim, shadowTintHex: 0xd07d64, flatness: 0.84, isOutdoor: true});
  const pergolaMat = ctx.createCelMat({colorHex: P.pergolaWood, shadowTintHex: P.pergolaShadow, flatness: 0.8, isOutdoor: true});

  const wallH = 2.15;
  const wx = halfW - 0.14;
  const wz = halfD - 0.18;
  // North, West, East, South low stucco garden walls + coral coping caps + base trim
  const addGardenWall = (w: number, d: number, x: number, z: number) => {
    ctx.addBox(arch, w, wallH, d, wallCreamMat, x, wallH / 2, z, P.inkWarm);
    ctx.addBox(arch, w + 0.08, 0.18, d + 0.08, coralTrimMat, x, wallH + 0.08, z, P.inkWarm);
    ctx.addBox(arch, w + 0.06, 0.22, d + 0.06, coralTrimMat, x, 0.11, z, P.inkWarm);
  };
  addGardenWall(wx * 2, 0.36, 0, -wz);
  addGardenWall(wx * 2, 0.36, 0, wz);
  addGardenWall(0.36, wz * 2, -wx, 0);
  addGardenWall(0.36, wz * 2, wx, 0);

  // Iconic square stucco pillars on the North wall matching the 2.5D plate!
  for (const px of [-2.4, 2.2, -wx, wx]) {
    ctx.addBox(arch, 0.72, wallH + 0.18, 0.62, wallCreamMat, px, (wallH + 0.18) / 2, -wz + 0.06, P.inkWarm);
    ctx.addBox(arch, 0.82, 0.22, 0.72, coralTrimMat, px, wallH + 0.22, -wz + 0.06, P.inkWarm);
    ctx.addBox(arch, 0.8, 0.24, 0.7, coralTrimMat, px, 0.12, -wz + 0.06, P.inkWarm);
  }

  // Iconic Overhead Timber Pergola Beams along North wall!
  for (const postX of [-4.1, -1.2, 1.5, 4.2]) {
    ctx.addBox(arch, 0.26, 1.28, 0.26, pergolaMat, postX, wallH + 0.72, -wz - 0.05, P.inkWarm);
  }
  // Long horizontal pergola main lintel beam
  ctx.addBox(arch, 9.8, 0.28, 0.28, pergolaMat, 0.05, wallH + 1.32, -wz + 0.12, P.inkWarm);
  // 6 overhanging pergola rafters extending forward into the sunny sky!
  for (let r = 0; r < 6; r++) {
    const rx = -4.35 + r * 1.76;
    ctx.addBox(arch, 0.24, 0.26, 2.35, pergolaMat, rx, wallH + 1.54, -wz + 0.72, P.inkWarm);
  }

  // ---- ICONIC STRIPED CABANA CHANGING BOOTH (EAST SIDE, matching 2.5D plate!) ----
  const cabana = new THREE.Group();
  cabana.name = 'pool_east_cabana_booth';
  cabana.position.set(4.55, 0, -2.55);
  ctx.addSoftShadowDisc(cabana, 0, 0, 1.15, 1.45);
  // Timber cabana frame
  for (const cx of [-0.95, 0.95]) {
    for (const cz of [-1.25, 1.25]) {
      ctx.addBox(cabana, 0.18, 2.88, 0.18, pergolaMat, cx, 1.44, cz, P.inkWarm);
    }
  }
  ctx.addBox(cabana, 2.15, 0.2, 2.75, pergolaMat, 0, 2.94, 0, P.inkWarm);
  // Draped pastel mint & cream curtains tied back cleanly on the West opening
  const curtainTex = ctx.trackTex(createVerticalStripeTex(maxAnisotropy, '#fff6e2', '#c8eee2', 3));
  const curtainMat = ctx.createCelMat({colorHex: 0xffffff, map: curtainTex, flatness: 0.9, isOutdoor: true});
  const rod = ctx.addCyl(cabana, 0.035, 0.035, 2.4, 8, ctx.createCelMat({colorHex: 0xf4f8fc, flatness: 0.9, isOutdoor: true}), -0.92, 2.66, 0, P.inkWarm);
  rod.rotation.x = Math.PI / 2;
  ctx.addCyl(cabana, 0.22, 0.26, 2.45, 12, curtainMat, -0.9, 1.38, -0.96, P.inkWarm);
  ctx.addCyl(cabana, 0.22, 0.26, 2.45, 12, curtainMat, -0.9, 1.38, 0.96, P.inkWarm);
  ctx.addTorus(cabana, 0.23, 0.04, 8, 14, coralTrimMat, -0.9, 1.18, -0.96, P.inkWarm);
  ctx.addTorus(cabana, 0.23, 0.04, 8, 14, coralTrimMat, -0.9, 1.18, 0.96, P.inkWarm);
  // Interior wooden bench & rolled beach towels inside cabana
  ctx.addBox(cabana, 0.65, 0.45, 1.85, pergolaMat, 0.42, 0.23, 0, P.inkWarm);
  ctx.addBox(cabana, 0.52, 0.12, 1.72, ctx.createCelMat({colorHex: P.cabanaMint, flatness: 0.88, isOutdoor: true}), 0.42, 0.5, 0, P.inkWarm);
  ctx.root.add(cabana);

  // ---- HERO 3D SPARKLING TURQUOISE SWIMMING POOL WITH FLOATIES, LADDER, DUCK & BEACH BALL ----
  const poolGroup = new THREE.Group();
  poolGroup.name = 'pool_sparkling_water_3d';
  poolGroup.position.set(-1.15, 0, -3.35);

  const copingMat = ctx.createCelMat({colorHex: 0xfff4d8, shadowTintHex: 0xe6d4ae, flatness: 0.88, isOutdoor: true});
  const poolW = 5.5;
  const poolD = 2.95;
  // Crisp raised travertine pool coping rim framing all 4 sides
  ctx.addBox(poolGroup, poolW + 0.56, 0.16, 0.32, copingMat, 0, 0.08, -poolD / 2 - 0.14, P.inkWarm);
  ctx.addBox(poolGroup, poolW + 0.56, 0.16, 0.32, copingMat, 0, 0.08, poolD / 2 + 0.14, P.inkWarm);
  ctx.addBox(poolGroup, 0.32, 0.16, poolD, copingMat, -poolW / 2 - 0.14, 0.08, 0, P.inkWarm);
  ctx.addBox(poolGroup, 0.32, 0.16, poolD, copingMat, poolW / 2 + 0.14, 0.08, 0, P.inkWarm);

  // Shimmering turquoise pool water surface with painted Bluey-style sunlight caustic ripples!
  const waterTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#86e6f8');
        g.addColorStop(0.5, '#68d6f0');
        g.addColorStop(1, '#58c8e6');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        // Mosaic tile grid underneath
        c.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        c.lineWidth = 2;
        for (let i = 0; i <= 12; i++) {
          c.beginPath();
          c.moveTo((i / 12) * w, 0);
          c.lineTo((i / 12) * w, h);
          c.stroke();
          c.beginPath();
          c.moveTo(0, (i / 12) * h);
          c.lineTo(w, (i / 12) * h);
          c.stroke();
        }
        // Bright sunlit caustic shimmer loops
        c.strokeStyle = 'rgba(232, 254, 255, 0.65)';
        c.lineWidth = 4;
        const rand = mulberry32(9204);
        for (let i = 0; i < 22; i++) {
          c.beginPath();
          c.ellipse(rand() * w, rand() * h, 24 + rand() * 38, 10 + rand() * 18, rand() * 0.6, 0, Math.PI * 2);
          c.stroke();
        }
      },
      512,
      320,
    ),
  );
  const waterMat = ctx.createCelMat({colorHex: 0xffffff, map: waterTex, flatness: 0.94, isOutdoor: true});
  const waterPlane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(poolW, poolD)), waterMat);
  waterPlane.name = 'pool_water_surface';
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = 0.095;
  poolGroup.add(waterPlane);

  // Curved Chrome Pool Ladder on the East edge of the pool
  const chromeMat = ctx.createCelMat({colorHex: 0xe2eff8, shadowTintHex: 0xb2c8da, flatness: 0.82, isOutdoor: true});
  for (const lz of [-0.34, 0.34]) {
    ctx.addCyl(poolGroup, 0.032, 0.032, 0.78, 10, chromeMat, poolW / 2 - 0.14, 0.45, lz, 0x567288);
    ctx.addCyl(poolGroup, 0.032, 0.032, 0.72, 10, chromeMat, poolW / 2 + 0.16, 0.48, lz, 0x567288);
    const archMesh = new THREE.Mesh(
      ctx.trackGeo(new THREE.TorusGeometry(0.15, 0.032, 8, 14, Math.PI)),
      chromeMat,
    );
    archMesh.position.set(poolW / 2 + 0.01, 0.84, lz);
    ctx.addBackSideOutline(archMesh, 0x567288, 1.045);
    poolGroup.add(archMesh);
  }
  ctx.addBox(poolGroup, 0.08, 0.04, 0.64, chromeMat, poolW / 2 - 0.14, 0.24, 0, 0x567288);
  ctx.addBox(poolGroup, 0.08, 0.04, 0.64, chromeMat, poolW / 2 - 0.14, 0.52, 0, 0x567288);
  // Pastel coral foam pool noodle resting along the front-left pool coping
  const noodle = ctx.addCyl(poolGroup, 0.055, 0.055, 1.35, 10, ctx.createCelMat({colorHex: 0xf69884, flatness: 0.88, isOutdoor: true}), -1.55, 0.2, poolD / 2 + 0.12, P.inkWarm);
  noodle.rotation.z = Math.PI / 2;
  noodle.rotation.y = 0.08;

  // Floating 3D Pink Frosted Donut Floatie with sprinkles!
  const donutGroup = new THREE.Group();
  donutGroup.position.set(-1.35, 0.18, 0.15);
  ctx.addTorus(donutGroup, 0.46, 0.17, 14, 24, ctx.createCelMat({colorHex: 0xf4c88c, flatness: 0.86, isOutdoor: true}), 0, 0, 0, P.inkWarm).rotation.x = Math.PI / 2;
  ctx.addTorus(donutGroup, 0.46, 0.14, 12, 24, ctx.createCelMat({colorHex: 0xf8a6be, flatness: 0.88, isOutdoor: true}), 0, 0.06, 0, 0xb05c74).rotation.x = Math.PI / 2;
  const sprinkleCols = [0xffe47a, 0x92e0c4, 0x88ccff, 0xffffff];
  for (let s = 0; s < 10; s++) {
    const a = (s / 10) * Math.PI * 2;
    ctx.addBox(donutGroup, 0.08, 0.03, 0.035, ctx.createCelMat({colorHex: sprinkleCols[s % 4], flatness: 0.92, isOutdoor: true}), Math.cos(a) * 0.46, 0.19, Math.sin(a) * 0.46, null).rotation.y = a;
  }
  poolGroup.add(donutGroup);

  // Floating 3D Mint Ring Floatie + Yellow Rubber Ducky + Striped Beach Ball!
  ctx.addTorus(poolGroup, 0.36, 0.13, 12, 22, ctx.createCelMat({colorHex: 0x92e0c8, flatness: 0.88, isOutdoor: true}), 1.15, 0.17, -0.45, 0x4f8c7a).rotation.x = Math.PI / 2;
  const duckMat = ctx.createCelMat({colorHex: 0xffe46c, flatness: 0.88, isOutdoor: true});
  ctx.addSphere(poolGroup, 0.18, duckMat, 0.18, 0.2, 0.52, P.inkWarm, [1.28, 0.88, 0.92]);
  ctx.addSphere(poolGroup, 0.12, duckMat, 0.34, 0.36, 0.52, P.inkWarm);
  ctx.addCone(poolGroup, 0.045, 0.1, 8, coralTrimMat, 0.47, 0.35, 0.52, P.inkWarm).rotation.z = -Math.PI / 2;
  buildStripedBall3D(ctx, poolGroup, maxAnisotropy, -0.18, 0.3, -0.58, 0.24, true);
  ctx.root.add(poolGroup);

  // ---- WEST TROPICAL PLANTERS + SUN LOUNGER + UMBRELLA + TROPICAL DRINK TABLE ----
  const westDeck = new THREE.Group();
  westDeck.name = 'pool_west_lounge_zone';
  buildTropicalPlanter(ctx, westDeck, -5.15, 0, -4.65, 1.38, 0xd88e6c, P.inkWarm, true, true);
  buildTropicalPlanter(ctx, westDeck, -5.15, 0, -2.55, 1.15, 0xf6dfba, P.inkWarm, false, true);
  buildTropicalPlanter(ctx, westDeck, -5.15, 0, 1.85, 1.22, 0xd88e6c, P.inkWarm, true, true);
  buildPoolLoungerAndUmbrella(ctx, westDeck, -3.72, 0.15, 0.55, P.loungerCoral, P.cabanaCream);
  // Rattan drink side table with 2 chilled tropical cocktails & sunglasses!
  const tableMat = ctx.createCelMat({colorHex: 0xe4b478, shadowTintHex: 0xbe8c52, flatness: 0.82, isOutdoor: true});
  ctx.addCyl(westDeck, 0.34, 0.28, 0.48, 14, tableMat, -2.68, 0.24, 0.72, P.inkWarm);
  ctx.addCyl(westDeck, 0.065, 0.05, 0.18, 10, ctx.createCelMat({colorHex: 0xf8b2c4, flatness: 0.88, isOutdoor: true}), -2.78, 0.57, 0.68, P.inkWarm);
  ctx.addCyl(westDeck, 0.065, 0.05, 0.18, 10, ctx.createCelMat({colorHex: 0xffe47c, flatness: 0.88, isOutdoor: true}), -2.56, 0.57, 0.76, P.inkWarm);
  ctx.root.add(westDeck);

  // ---- EAST MID-GROUND: PASTEL ICE COOLER BOX + DRINKS + FLIP-FLOPS + TOWEL BASKET ----
  const eastDeck = new THREE.Group();
  eastDeck.name = 'pool_east_cooler_zone';
  const coolerMat = ctx.createCelMat({colorHex: P.coolerSky, shadowTintHex: 0x5c9ec6, flatness: 0.82, isOutdoor: true});
  const whiteMat = ctx.createCelMat({colorHex: 0xfffcf4, shadowTintHex: 0xdce4ea, flatness: 0.9, isOutdoor: true});
  ctx.addSoftShadowDisc(eastDeck, 3.65, 0.45, 0.68, 0.52);
  ctx.addBox(eastDeck, 0.96, 0.54, 0.62, coolerMat, 3.65, 0.27, 0.45, 0x457494);
  ctx.addBox(eastDeck, 1.02, 0.12, 0.68, whiteMat, 3.65, 0.59, 0.45, P.inkWarm);
  // 2 cold soda cans on cooler lid
  ctx.addCyl(eastDeck, 0.055, 0.055, 0.16, 10, coralTrimMat, 3.45, 0.73, 0.42, P.inkWarm);
  ctx.addCyl(eastDeck, 0.055, 0.055, 0.16, 10, ctx.createCelMat({colorHex: 0x92e0b4, flatness: 0.88, isOutdoor: true}), 3.62, 0.73, 0.48, P.inkWarm);
  // Pair of cute coral flip-flops on the sunlit deck beside cooler
  ctx.addBox(eastDeck, 0.14, 0.04, 0.3, coralTrimMat, 2.95, 0.025, 0.92, P.inkWarm).rotation.y = 0.28;
  ctx.addBox(eastDeck, 0.14, 0.04, 0.3, coralTrimMat, 3.16, 0.025, 0.98, P.inkWarm).rotation.y = -0.14;
  // Woven basket with rolled pool towels
  ctx.addCyl(eastDeck, 0.34, 0.28, 0.44, 14, tableMat, 4.45, 0.22, 1.25, P.inkWarm);
  ctx.addCyl(eastDeck, 0.1, 0.1, 0.54, 10, ctx.createCelMat({colorHex: P.cabanaMint, flatness: 0.88, isOutdoor: true}), 4.35, 0.42, 1.2, P.inkWarm);
  ctx.addCyl(eastDeck, 0.1, 0.1, 0.54, 10, ctx.createCelMat({colorHex: 0xffe482, flatness: 0.88, isOutdoor: true}), 4.55, 0.42, 1.3, P.inkWarm);
  ctx.root.add(eastDeck);

  // ---- SOUTH POOL DECK (BEHIND FRONT CAMERA, RICH IN BALIK POV!): 2ND LOUNGER, SURFBOARD, LIFEBUOY & SHOWER ----
  const southDeck = new THREE.Group();
  southDeck.name = 'pool_south_lounge_and_shower';
  buildPoolLoungerAndUmbrella(ctx, southDeck, -2.85, 4.82, Math.PI - 0.18, P.coolerSky, P.cabanaCream);
  // Pastel Striped Surfboard leaning against South courtyard wall
  const board = ctx.addSphere(southDeck, 0.34, ctx.createCelMat({colorHex: 0xffe482, flatness: 0.86, isOutdoor: true}), 0.45, 1.15, 5.42, P.inkWarm, [0.92, 3.4, 0.18]);
  board.rotation.x = 0.22;
  board.rotation.z = 0.12;
  ctx.addBox(southDeck, 0.12, 2.05, 0.08, coralTrimMat, 0.45, 1.15, 5.38, null).rotation.set(0.22, 0, 0.12);

  // Lifebuoy Safety Ring on timber post + Bamboo Poolside Shower (South-East)
  ctx.addCyl(southDeck, 0.06, 0.06, 1.65, 10, pergolaMat, 2.45, 0.82, 5.05, P.inkWarm);
  ctx.addTorus(southDeck, 0.36, 0.1, 10, 20, whiteMat, 2.45, 1.18, 4.94, P.inkWarm);
  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2;
    ctx.addBox(southDeck, 0.16, 0.16, 0.22, coralTrimMat, 2.45 + Math.cos(ba) * 0.36, 1.18 + Math.sin(ba) * 0.36, 4.94, null);
  }
  // Outdoor Bamboo Poolside Shower + slatted duckboard mat
  ctx.addBox(southDeck, 0.92, 0.06, 0.92, pergolaMat, 4.05, 0.03, 4.95, P.inkWarm);
  ctx.addCyl(southDeck, 0.055, 0.065, 2.45, 10, pergolaMat, 4.05, 1.24, 5.32, P.inkWarm);
  const arm = ctx.addCyl(southDeck, 0.03, 0.03, 0.56, 8, chromeMat, 4.05, 2.38, 5.04, 0x567288);
  arm.rotation.x = Math.PI / 2;
  ctx.addCone(southDeck, 0.14, 0.12, 12, chromeMat, 4.05, 2.28, 4.78, 0x567288);
  buildTropicalPlanter(ctx, southDeck, 4.95, 0, 4.82, 1.12, 0xf6dfba, P.inkWarm, false, true);
  ctx.root.add(southDeck);

  return ctx.createHandle(bounds);
}
