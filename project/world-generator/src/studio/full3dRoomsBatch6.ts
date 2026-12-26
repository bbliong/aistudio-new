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
 * Full 3D Batch 6 — 3 Distinctive Coastal, Studio & Canopy Locations:
 *   1. `beach_pier`      — Pantai Cerah & Dermaga (golden sand beach, shimmering turquoise sea &
 *                          white foam shore, wooden pier on left, red-and-white lighthouse, grassy
 *                          sand dunes on right, coral striped umbrella & beach chair, grand 3D
 *                          sandcastle with flag/bucket/shovel/starfish, surfboard, beach ball,
 *                          cooler box, picnic mat, beach signpost & wooden rowboat)
 *   2. `studio_sunlit`   — Latar Studio (sage-mint paneled North wall, butter-yellow striped East
 *                          wall, coral glass French patio door on West wall, warm honey-oak floor,
 *                          peach-and-mint dome pendant lamp, twin studio softbox lights, vintage
 *                          cinema camera on tripod, backdrop paper stand, coral director's chair,
 *                          clapperboard props table, equipment shelf & rolling flight case)
 *   3. `house_treehouse` — Rumah Pohon Rimba (curved barrel-vault honey-timber cabin with arched
 *                          oak ceiling ribs, twin large rounded canopy windows with leafy branches
 *                          outside, rainbow pastel bunting garland, left & right wall shelves with
 *                          binoculars/jars/alphabet blocks/wooden bird, cushioned bench, adventure
 *                          treasure chest with spyglass & map, tripod telescope, glowing camping
 *                          lantern, trapdoor hatch, rope ladder & "CLUB HOUSE" chalkboard)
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

function createVerticalPanelTex(
  anisotropy: number,
  colorA: string,
  colorB: string,
  grooveRgba: string,
  repeatX = 5,
): THREE.CanvasTexture {
  return createPaintedCanvasTex(
    anisotropy,
    (c, w, h) => {
      const cols = 8;
      const cw = w / cols;
      for (let i = 0; i < cols; i++) {
        c.fillStyle = i % 2 === 0 ? colorA : colorB;
        c.fillRect(i * cw, 0, cw + 1, h);
        c.strokeStyle = grooveRgba;
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(i * cw, 0);
        c.lineTo(i * cw, h);
        c.stroke();
      }
    },
    256,
    256,
    repeatX,
    1,
  );
}

function createHoneyPlankTex(
  anisotropy: number,
  tones: string[],
  seamRgba: string,
  repeatX = 3.2,
  repeatY = 3.2,
  horizontal = true,
): THREE.CanvasTexture {
  return createPaintedCanvasTex(
    anisotropy,
    (c, w, h) => {
      c.fillStyle = tones[0];
      c.fillRect(0, 0, w, h);
      const count = 8;
      if (horizontal) {
        const ph = h / count;
        for (let i = 0; i < count; i++) {
          c.fillStyle = tones[i % tones.length];
          c.fillRect(0, i * ph, w, ph);
          c.strokeStyle = seamRgba;
          c.lineWidth = 2.4;
          c.beginPath();
          c.moveTo(0, i * ph);
          c.lineTo(w, i * ph);
          c.stroke();
          const jx = ((i * 173 + 64) % (w - 84)) + 42;
          c.beginPath();
          c.moveTo(jx, i * ph);
          c.lineTo(jx, (i + 1) * ph);
          c.stroke();
        }
      } else {
        const pw = w / count;
        for (let i = 0; i < count; i++) {
          c.fillStyle = tones[i % tones.length];
          c.fillRect(i * pw, 0, pw, h);
          c.strokeStyle = seamRgba;
          c.lineWidth = 2.6;
          c.beginPath();
          c.moveTo(i * pw, 0);
          c.lineTo(i * pw, h);
          c.stroke();
        }
      }
    },
    512,
    512,
    repeatX,
    repeatY,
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
  const cordMat = ctx.createCelMat({colorHex: 0xa47a58, flatness: 0.88, isOutdoor});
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
    const flag = ctx.addCone(parent, 0.17, 0.3, 4, flagMats[(i - 1) % flagMats.length], p.x, p.y - 0.14, p.z, inkHex);
    flag.rotation.x = Math.PI;
  }
}

/** Colorful pastel striped 3D beach ball. */
function buildBeachBall3D(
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
  ball.rotation.set(0.32, 0.48, 0.2);
}

/** Cozy potted leafy plant. */
function buildLeafyPot(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale: number,
  potHex: number,
  inkHex: number,
  isOutdoor = false,
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const potMat = ctx.createCelMat({colorHex: potHex, shadowTintHex: 0xb88260, flatness: 0.82, isOutdoor});
  const leafA = ctx.createCelMat({colorHex: 0x86cc80, shadowTintHex: 0x60a25c, flatness: 0.84, isOutdoor});
  const leafB = ctx.createCelMat({colorHex: 0xa6de92, shadowTintHex: 0x7cb468, flatness: 0.86, isOutdoor});
  ctx.addSoftShadowDisc(g, 0, 0, 0.36, 0.36);
  ctx.addCyl(g, 0.26, 0.2, 0.38, 12, potMat, 0, 0.19, 0, inkHex);
  ctx.addCyl(g, 0.28, 0.27, 0.06, 12, potMat, 0, 0.38, 0, inkHex);
  ctx.addSphere(g, 0.26, leafA, 0, 0.64, 0, 0x4c7c48, [1.1, 1.1, 1.0]);
  ctx.addSphere(g, 0.2, leafB, -0.18, 0.56, 0.1, 0x4c7c48);
  ctx.addSphere(g, 0.2, leafB, 0.18, 0.58, -0.08, 0x4c7c48);
  parent.add(g);
}

// ============================================================================
// 1. PANTAI CERAH & DERMAGA (`beach_pier`)
// ============================================================================

export const FULL3D_BEACH_PIER_25D_PALETTE = {
  sandLight: 0xf8e4b6,
  sandWarm: 0xf1d292,
  seaAqua: 0x84d8dc,
  seaFoam: 0xf6fdfe,
  pierWood: 0xc89a6e,
  pierShadow: 0x9e724a,
  lighthouseCoral: 0xec8678,
  lighthouseCream: 0xfff6e2,
  duneGrass: 0x9ac07e,
  umbrellaCoral: 0xf48a72,
  chairSky: 0x82c4ea,
  coolerTeal: 0x7ec8be,
  inkWarm: 0x8a6044,
} as const;

export function computeFull3DBeachPierBounds(floorY: number): Full3DRoomBounds {
  const width = 12.6;
  const depth = 12.6;
  const height = 5.6;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 46,
    defaultRadius: 3.95,
    minDistance: 2.2,
    maxDistance: 4.45,
    targetY: floorY + 1.18,
    cameraY: floorY + 1.54,
  };
}

export function getFull3DBeachPierFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'beach_umbrella_chair_west', minX: -4.95, maxX: -2.15, minZ: -3.05, maxZ: -0.35},
    {id: 'beach_sandcastle_north', minX: 0.75, maxX: 2.95, minZ: -3.65, maxZ: -1.65},
    {id: 'beach_surfboard_dunes_east', minX: 2.85, maxX: 5.85, minZ: -2.65, maxZ: 1.65},
    {id: 'beach_picnic_cooler_sw', minX: -4.65, maxX: -1.35, minZ: 4.15, maxZ: 5.75},
    {id: 'beach_rowboat_sign_se', minX: 1.55, maxX: 5.15, minZ: 4.15, maxZ: 5.75},
  ];
}

export function buildFull3DBeachPier(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DBeachPierBounds(floorY);
  const P = FULL3D_BEACH_PIER_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_beach_pier', floorY, [-5.2, 5.2, -4.5, 4.5], [0, 4.8, 0]);

  ctx.buildSkyAndBackyard({
    seed: 9101,
    hideFenceAndBushes: true,
    treePositions: [
      {x: 9.8, z: -6.2, scale: 1.55, crownHex: 0xa2cc7c},
      {x: 10.6, z: -2.2, scale: 1.48, crownHex: 0x92bc70},
      {x: 10.2, z: 3.4, scale: 1.42, crownHex: 0x9ec678},
      {x: -10.5, z: 7.8, scale: 1.35, crownHex: 0x9ac67a},
    ],
  });

  const arch = new THREE.Group();
  arch.name = 'beach_coastal_landscape';
  ctx.root.add(arch);

  // ---- GOLDEN SAND BEACH + SHIMMERING TURQUOISE OCEAN + FOAMY SHORELINE (matching 2.5D plate!) ----
  const sandTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#f3d494');
        g.addColorStop(0.55, '#f8e4b6');
        g.addColorStop(1, '#f6dfb0');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        const rand = mulberry32(6109);
        for (let i = 0; i < 240; i++) {
          c.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 224, 0.5)' : 'rgba(216, 174, 108, 0.28)';
          c.beginPath();
          c.ellipse(rand() * w, rand() * h, 4 + rand() * 14, 2 + rand() * 6, 0, 0, Math.PI * 2);
          c.fill();
        }
      },
      512,
      512,
      3.5,
      3.5,
    ),
  );
  const sandMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: sandTex,
    shadowTintHex: 0xdcb878,
    flatness: 0.9,
    sunPool: true,
    isOutdoor: true,
  });
  const beachPlane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(38, 28)), sandMat);
  beachPlane.name = 'beach_golden_sand';
  beachPlane.rotation.x = -Math.PI / 2;
  beachPlane.position.set(0, 0, 4.8);
  arch.add(beachPlane);

  // Vast Turquoise Ocean stretching from z = -5.2 to horizon
  const seaTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#72ccd4');
        g.addColorStop(0.55, '#8ce0e2');
        g.addColorStop(0.88, '#a6ecec');
        g.addColorStop(1, '#f4fdfe');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        // Painted wave foam ribbons
        c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        c.lineWidth = 7;
        for (const wy of [90, 185, 280, 385, 455]) {
          c.beginPath();
          for (let x = 0; x <= w; x += 32) {
            const y = wy + Math.sin(x * 0.03 + wy) * 9;
            if (x === 0) c.moveTo(x, y);
            else c.lineTo(x, y);
          }
          c.stroke();
        }
      },
      512,
      512,
      3.0,
      1.0,
    ),
  );
  const seaMat = ctx.createCelMat({colorHex: 0xffffff, map: seaTex, flatness: 0.94, isOutdoor: true});
  const ocean = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(46, 22)), seaMat);
  ocean.name = 'beach_turquoise_ocean';
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(-2.5, 0.028, -15.6);
  ocean.rotation.z = 0.08;
  arch.add(ocean);

  // Foamy white shoreline edge strip where waves kiss the golden sand!
  const foamMat = ctx.createCelMat({colorHex: P.seaFoam, flatness: 0.94, isOutdoor: true});
  for (let i = 0; i < 10; i++) {
    const fx = -11.5 + i * 2.15;
    const fz = -4.65 - i * 0.16 + Math.sin(i * 1.1) * 0.18;
    ctx.addSphere(arch, 0.95, foamMat, fx, 0.03, fz, null, [1.55, 0.05, 0.45]);
  }

  // ---- ICONIC WOODEN PIER & RED-WHITE STRIPED LIGHTHOUSE (NORTH-WEST, matching 2.5D plate!) ----
  const pierGroup = new THREE.Group();
  pierGroup.name = 'beach_wooden_pier_and_lighthouse';
  const pierWoodMat = ctx.createCelMat({colorHex: P.pierWood, shadowTintHex: P.pierShadow, flatness: 0.8, isOutdoor: true});
  // Pier deck planks & pilings extending from West out over the turquoise sea
  ctx.addBox(pierGroup, 6.2, 0.16, 1.35, pierWoodMat, -6.2, 1.02, -7.8, P.inkWarm);
  ctx.addBox(pierGroup, 6.2, 0.09, 0.09, pierWoodMat, -6.2, 1.62, -7.18, P.inkWarm);
  ctx.addBox(pierGroup, 6.2, 0.09, 0.09, pierWoodMat, -6.2, 1.62, -8.42, P.inkWarm);
  for (let p = 0; p < 5; p++) {
    const px = -8.8 + p * 1.32;
    ctx.addCyl(pierGroup, 0.12, 0.14, 2.05, 10, pierWoodMat, px, 0.92, -7.18, P.inkWarm);
    ctx.addCyl(pierGroup, 0.12, 0.14, 2.05, 10, pierWoodMat, px, 0.92, -8.42, P.inkWarm);
  }
  // Striped Pastel Lighthouse on rocky islet beyond the pier!
  const lhRockMat = ctx.createCelMat({colorHex: 0xe6c89a, flatness: 0.86, isOutdoor: true});
  const lhCoralMat = ctx.createCelMat({colorHex: P.lighthouseCoral, flatness: 0.86, isOutdoor: true});
  const lhCreamMat = ctx.createCelMat({colorHex: P.lighthouseCream, flatness: 0.9, isOutdoor: true});
  const lhCapMat = ctx.createCelMat({colorHex: 0x7b6a92, flatness: 0.84, isOutdoor: true});
  const lhGlowMat = ctx.createCelMat({colorHex: 0xfff4b0, flatness: 0.96, emissiveBoost: 0.35, isOutdoor: true});
  ctx.registerEmissiveLampMat(lhGlowMat, 0.25, 0.95);
  ctx.addSphere(pierGroup, 1.55, lhRockMat, -2.15, 0.02, -10.8, P.inkWarm, [1.5, 0.36, 1.1]);
  for (let band = 0; band < 5; band++) {
    const rBot = 0.56 - band * 0.055;
    const rTop = 0.505 - band * 0.055;
    ctx.addCyl(pierGroup, rTop, rBot, 0.56, 14, band % 2 === 0 ? lhCoralMat : lhCreamMat, -2.15, 0.65 + band * 0.56, -10.8, P.inkWarm);
  }
  ctx.addCyl(pierGroup, 0.38, 0.38, 0.12, 14, lhCapMat, -2.15, 3.24, -10.8, P.inkWarm);
  ctx.addCyl(pierGroup, 0.24, 0.24, 0.42, 12, lhGlowMat, -2.15, 3.5, -10.8, P.inkWarm);
  ctx.addCone(pierGroup, 0.34, 0.42, 12, lhCapMat, -2.15, 3.9, -10.8, P.inkWarm);
  ctx.root.add(pierGroup);

  // ---- COASTAL SAND DUNES & SEA GRASS TUFTS ON THE EAST SIDE (matching 2.5D plate!) ----
  const dunes = new THREE.Group();
  dunes.name = 'beach_east_dunes';
  const duneMat = ctx.createCelMat({colorHex: P.sandWarm, shadowTintHex: 0xdab474, flatness: 0.88, isOutdoor: true});
  const grassBladeMat = ctx.createCelMat({colorHex: P.duneGrass, shadowTintHex: 0x769e5c, flatness: 0.84, isOutdoor: true});
  ctx.addSphere(dunes, 2.8, duneMat, 6.4, 0.1, -3.2, P.inkWarm, [1.3, 0.46, 1.65]);
  ctx.addSphere(dunes, 3.1, duneMat, 7.2, 0.2, 0.8, P.inkWarm, [1.25, 0.52, 1.75]);
  ctx.addSphere(dunes, 2.4, duneMat, 5.8, 0.0, 4.4, P.inkWarm, [1.2, 0.4, 1.3]);
  // Sculpted grass tufts & coastal bushes perched along the dunes
  for (const [gx, gz] of [[5.1, -3.6], [4.9, -1.8], [5.2, 0.2], [5.4, 2.2], [6.4, -2.4], [6.2, 1.4]]) {
    ctx.addSphere(dunes, 0.34, grassBladeMat, gx, 0.48, gz, 0x4c7440, [1.2, 0.78, 0.95]);
    for (let b = -1; b <= 1; b++) {
      const blade = ctx.addCone(dunes, 0.08, 0.62, 5, grassBladeMat, gx + b * 0.14, 0.62, gz + 0.14, 0x4c7440);
      blade.rotation.z = b * 0.28;
    }
  }
  ctx.root.add(dunes);

  // ---- HERO 3D BEACH ACCESSORIES (WEST & NORTH-RIGHT): UMBRELLA, CHAIR, GRAND SANDCASTLE & SURFBOARD ----
  const beachProps = new THREE.Group();
  beachProps.name = 'beach_hero_accessories_3d';
  const coralMat = ctx.createCelMat({colorHex: P.umbrellaCoral, shadowTintHex: 0xc86452, flatness: 0.84, isOutdoor: true});
  const creamMat = ctx.createCelMat({colorHex: P.lighthouseCream, flatness: 0.9, isOutdoor: true});
  const chairMat = ctx.createCelMat({colorHex: P.chairSky, shadowTintHex: 0x5c9ec4, flatness: 0.84, isOutdoor: true});
  const woodMat = ctx.createCelMat({colorHex: 0xdca064, shadowTintHex: 0xb67a42, flatness: 0.8, isOutdoor: true});

  // Coral & Cream Striped Beach Umbrella + Reclined Beach Chair + Straw Hat (West mid-ground)
  const lounge = new THREE.Group();
  lounge.position.set(-3.05, 0, -2.05);
  lounge.rotation.y = 0.56;
  ctx.addSoftShadowDisc(lounge, 0, 0, 1.15, 0.78);
  ctx.addBox(lounge, 0.86, 0.09, 1.45, woodMat, 0, 0.32, 0.12, P.inkWarm);
  ctx.addBox(lounge, 0.76, 0.09, 1.35, chairMat, 0, 0.4, 0.12, 0x4c7c9c);
  const back = ctx.addBox(lounge, 0.76, 0.09, 0.72, chairMat, 0, 0.64, -0.78, 0x4c7c9c);
  back.rotation.x = 0.66;
  for (const lx of [-0.36, 0.36]) {
    for (const lz of [-0.42, 0.72]) {
      ctx.addBox(lounge, 0.07, 0.3, 0.07, woodMat, lx, 0.15, lz, P.inkWarm);
    }
  }
  // Cute woven straw sun hat with coral ribbon resting on the beach chair!
  const hatMat = ctx.createCelMat({colorHex: 0xf4d68c, flatness: 0.88, isOutdoor: true});
  ctx.addCyl(lounge, 0.28, 0.3, 0.04, 14, hatMat, 0.06, 0.48, 0.22, P.inkWarm);
  ctx.addCyl(lounge, 0.14, 0.16, 0.14, 12, hatMat, 0.06, 0.56, 0.22, P.inkWarm);
  ctx.addCyl(lounge, 0.165, 0.165, 0.04, 12, coralMat, 0.06, 0.52, 0.22, null);
  // Tilted 8-panel Coral/Cream Beach Umbrella
  const umb = new THREE.Group();
  umb.position.set(-0.78, 0, -0.52);
  umb.rotation.z = -0.14;
  ctx.addCyl(umb, 0.04, 0.04, 2.38, 10, woodMat, 0, 1.18, 0, P.inkWarm);
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    const panel = ctx.addCone(umb, 0.58, 0.62, 4, s % 2 === 0 ? coralMat : creamMat, Math.cos(a) * 0.46, 2.24, Math.sin(a) * 0.46, P.inkWarm);
    panel.scale.set(1.2, 0.62, 1.2);
    panel.rotation.y = -a;
    panel.rotation.z = -0.24;
  }
  ctx.addSphere(umb, 0.09, woodMat, 0, 2.52, 0, P.inkWarm);
  lounge.add(umb);
  beachProps.add(lounge);

  // Grand Sculpted 3D Sandcastle + Coral Bucket + Mint Shovel + Pink Starfish (North-Center-Right)
  const castle = new THREE.Group();
  castle.position.set(1.75, 0, -2.55);
  const castleMat = ctx.createCelMat({colorHex: 0xf4c876, shadowTintHex: 0xd4a04e, flatness: 0.84, isOutdoor: true});
  ctx.addSoftShadowDisc(castle, 0, 0, 0.92, 0.72);
  ctx.addBox(castle, 0.98, 0.46, 0.78, castleMat, 0, 0.23, 0, P.inkWarm);
  ctx.addBox(castle, 0.26, 0.3, 0.08, ctx.createCelMat({colorHex: 0xc28a4c, flatness: 0.82, isOutdoor: true}), 0, 0.15, 0.38, P.inkWarm);
  for (const [tx, tz] of [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]]) {
    ctx.addCyl(castle, 0.15, 0.18, 0.64, 10, castleMat, tx, 0.32, tz, P.inkWarm);
    ctx.addCone(castle, 0.17, 0.22, 10, coralMat, tx, 0.74, tz, P.inkWarm);
  }
  ctx.addCyl(castle, 0.018, 0.018, 0.44, 6, woodMat, 0, 0.68, 0, P.inkWarm);
  ctx.addBox(castle, 0.26, 0.14, 0.02, chairMat, 0.13, 0.82, 0, 0x4c7c9c);
  // Bucket, shovel & cute pink starfish beside sandcastle
  ctx.addCyl(castle, 0.18, 0.13, 0.28, 12, coralMat, -0.82, 0.14, 0.25, P.inkWarm);
  const shovel = ctx.addCyl(castle, 0.025, 0.025, 0.42, 8, ctx.createCelMat({colorHex: P.coolerTeal, flatness: 0.84, isOutdoor: true}), -0.56, 0.18, 0.44, P.inkWarm);
  shovel.rotation.z = -0.58;
  const starMat = ctx.createCelMat({colorHex: 0xf698aa, flatness: 0.88, isOutdoor: true});
  for (let arm = 0; arm < 5; arm++) {
    const aa = (arm / 5) * Math.PI * 2;
    const leg = ctx.addCone(castle, 0.055, 0.18, 5, starMat, 0.82 + Math.cos(aa) * 0.08, 0.03, 0.42 + Math.sin(aa) * 0.08, P.inkWarm);
    leg.rotation.z = -Math.PI / 2;
    leg.rotation.y = -aa;
  }
  beachProps.add(castle);

  // Upright Pastel Surfboard + Striped Beach Ball (East mid-ground)
  const surfMat = ctx.createCelMat({colorHex: 0x9ce2d2, flatness: 0.86, isOutdoor: true});
  const surf = ctx.addSphere(beachProps, 0.34, surfMat, 3.25, 1.05, -1.75, 0x4b8a7c, [0.9, 3.3, 0.18]);
  surf.rotation.set(0.08, -0.38, -0.14);
  ctx.addBox(beachProps, 0.11, 1.85, 0.09, coralMat, 3.25, 1.05, -1.73, null).rotation.set(0.08, -0.38, -0.14);
  buildBeachBall3D(ctx, beachProps, maxAnisotropy, 2.75, 0.28, -1.05, 0.28, true);
  ctx.root.add(beachProps);

  // ---- SOUTH BEACH ZONE (BEHIND FRONT CAMERA, RICH IN BALIK POV!): PICNIC MAT, COOLER, SIGNPOST & ROWBOAT ----
  const southBeach = new THREE.Group();
  southBeach.name = 'beach_south_picnic_and_boat';
  // Checkered Picnic Blanket + Teal Ice Cooler + Fruit Basket (South-West)
  const picnicMat = ctx.addBox(southBeach, 2.45, 0.03, 1.65, ctx.createCelMat({colorHex: 0xf8b2a4, flatness: 0.9, isOutdoor: true}), -2.95, 0.025, 4.85, P.inkWarm);
  picnicMat.name = 'beach_picnic_blanket';
  const coolerMat = ctx.createCelMat({colorHex: P.coolerTeal, shadowTintHex: 0x58a096, flatness: 0.82, isOutdoor: true});
  ctx.addBox(southBeach, 0.96, 0.54, 0.62, coolerMat, -3.55, 0.28, 4.85, 0x427a72);
  ctx.addBox(southBeach, 1.02, 0.12, 0.68, creamMat, -3.55, 0.6, 4.85, P.inkWarm);
  // Coconut drinks with straws on picnic mat
  ctx.addSphere(southBeach, 0.11, ctx.createCelMat({colorHex: 0xa6744c, flatness: 0.82, isOutdoor: true}), -2.35, 0.13, 4.65, P.inkWarm);
  ctx.addCyl(southBeach, 0.012, 0.012, 0.24, 6, coralMat, -2.32, 0.26, 4.65, null).rotation.z = -0.25;
  ctx.addSphere(southBeach, 0.11, ctx.createCelMat({colorHex: 0xa6744c, flatness: 0.82, isOutdoor: true}), -2.05, 0.13, 4.92, P.inkWarm);
  ctx.addCyl(southBeach, 0.012, 0.012, 0.24, 6, chairMat, -2.02, 0.26, 4.92, null).rotation.z = -0.25;

  // Beach Signpost ("PIER / BEACH") with Lifebuoy + Pastel Wooden Rowboat resting on sand (South-East)
  ctx.addCyl(southBeach, 0.06, 0.07, 1.95, 10, pierWoodMat, 1.85, 0.98, 4.85, P.inkWarm);
  ctx.addBox(southBeach, 0.95, 0.26, 0.07, creamMat, 1.85, 1.62, 4.8, P.inkWarm).rotation.z = 0.08;
  ctx.addBox(southBeach, 0.88, 0.24, 0.07, chairMat, 1.85, 1.28, 4.8, 0x4c7c9c).rotation.z = -0.06;
  ctx.addTorus(southBeach, 0.28, 0.08, 10, 18, creamMat, 1.85, 0.65, 4.74, P.inkWarm);

  // Cute pastel wooden rowboat with oars!
  const boat = new THREE.Group();
  boat.position.set(3.55, 0, 4.95);
  boat.rotation.y = -0.22;
  ctx.addSoftShadowDisc(boat, 0, 0, 1.25, 0.62);
  ctx.addBox(boat, 2.15, 0.36, 0.92, chairMat, 0, 0.22, 0, 0x4c7c9c);
  ctx.addBox(boat, 1.95, 0.08, 0.82, woodMat, 0, 0.42, 0, P.inkWarm);
  ctx.addBox(boat, 0.26, 0.08, 0.88, woodMat, -0.35, 0.44, 0, P.inkWarm);
  ctx.addBox(boat, 0.26, 0.08, 0.88, woodMat, 0.35, 0.44, 0, P.inkWarm);
  const oar = ctx.addCyl(boat, 0.025, 0.025, 1.65, 8, woodMat, 0.1, 0.5, 0.16, P.inkWarm);
  oar.rotation.z = Math.PI / 2 - 0.12;
  southBeach.add(boat);
  ctx.root.add(southBeach);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 2. LATAR STUDIO (`studio_sunlit`)
// ============================================================================

export const FULL3D_STUDIO_SUNLIT_25D_PALETTE = {
  wallMintA: 0xc4e4cb,
  wallMintB: 0xd4eed9,
  wallButterA: 0xf7f0b8,
  wallButterB: 0xfcf7ce,
  ceilingCream: 0xfdf5df,
  floorHoney: 0xf4be70,
  doorCoral: 0xf29378,
  lampPeach: 0xf4bfa4,
  lampMint: 0xbae4d6,
  softboxSlate: 0x62707e,
  cameraCream: 0xfef4dc,
  backdropSky: 0x9cd6f0,
  inkWarm: 0x8a5d3b,
} as const;

export function computeFull3DStudioSunlitBounds(floorY: number): Full3DRoomBounds {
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

export function getFull3DStudioSunlitFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'studio_backdrop_stand_north', minX: -2.45, maxX: 2.45, minZ: -5.45, maxZ: -4.25},
    {id: 'studio_softbox_nw', minX: -4.85, maxX: -3.05, minZ: -4.65, maxZ: -2.85},
    {id: 'studio_softbox_ne', minX: 3.05, maxX: 4.85, minZ: -4.65, maxZ: -2.85},
    {id: 'studio_camera_tripod_west', minX: -4.65, maxX: -2.75, minZ: -1.35, maxZ: 0.75},
    {id: 'studio_director_table_east', minX: 2.75, maxX: 4.95, minZ: -1.75, maxZ: 1.25},
    {id: 'studio_gear_shelf_sw', minX: -4.75, maxX: -0.95, minZ: 4.35, maxZ: 5.55},
    {id: 'studio_flight_case_se', minX: 1.55, maxX: 4.75, minZ: 4.35, maxZ: 5.55},
  ];
}

/** Sculpted 3D Studio Softbox Light on a 3-leg Tripod! */
function buildStudioSoftbox3D(
  ctx: Full3DRoomContext,
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
): void {
  const P = FULL3D_STUDIO_SUNLIT_25D_PALETTE;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const slateMat = ctx.createCelMat({colorHex: P.softboxSlate, shadowTintHex: 0x45505c, flatness: 0.8});
  const glowMat = ctx.createCelMat({colorHex: 0xfffce8, flatness: 0.96, emissiveBoost: 0.28});
  ctx.registerEmissiveLampMat(glowMat, 0.24, 0.9);

  ctx.addSoftShadowDisc(g, 0, 0, 0.56, 0.56);
  // 3 tripod legs + central telescoping pole
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = ctx.addCyl(g, 0.024, 0.028, 0.92, 8, slateMat, Math.cos(a) * 0.24, 0.42, Math.sin(a) * 0.24, 0x353e48);
    leg.rotation.z = Math.cos(a) * 0.48;
    leg.rotation.x = -Math.sin(a) * 0.48;
  }
  ctx.addCyl(g, 0.032, 0.038, 1.65, 10, slateMat, 0, 1.38, 0, 0x353e48);
  // Tilted softbox hood + bright diffuser screen
  const head = new THREE.Group();
  head.position.set(0, 2.28, 0.05);
  head.rotation.x = 0.22;
  ctx.addBox(head, 0.96, 0.72, 0.36, slateMat, 0, 0, -0.06, 0x353e48);
  ctx.addBox(head, 0.86, 0.62, 0.06, glowMat, 0, 0, 0.14, P.inkWarm);
  g.add(head);
  parent.add(g);
}

export function buildFull3DStudioSunlit(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DStudioSunlitBounds(floorY);
  const {width: W, depth: D, height: H, halfW, halfD} = bounds;
  const P = FULL3D_STUDIO_SUNLIT_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_studio_sunlit', floorY, [-3.6, 3.6, -3.5, 3.5], [0, H - 0.5, -1.2]);

  ctx.buildSkyAndBackyard({
    seed: 9202,
    fenceNorthZ: -10.5,
    fenceWestX: -10.5,
  });

  const arch = new THREE.Group();
  arch.name = 'studio_sunlit_architecture';
  ctx.root.add(arch);

  // ---- WARM HONEY-OAK PLANK FLOOR + SUBTLE CENTER POSING MARKER MAT ----
  const floorTex = ctx.trackTex(
    createHoneyPlankTex(maxAnisotropy, ['#f7c67e', '#efb86a', '#f4c174', '#ecb362'], 'rgba(156, 98, 44, 0.35)'),
  );
  const floorMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: floorTex,
    shadowTintHex: 0xd4964e,
    flatness: 0.86,
    sunPool: true,
    sunDir: [-0.72, 0.7, 0.18],
  });
  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'studio_oak_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  // Warm cream studio staging rug/mat (y >= 0.025, flush & subtle)
  const stageMatGroup = new THREE.Group();
  stageMatGroup.name = 'studio_stage_floor_mat';
  stageMatGroup.position.set(0, 0.025, -0.35);
  ctx.addBox(stageMatGroup, 4.35, 0.018, 2.85, ctx.createCelMat({colorHex: 0xfdf5df, flatness: 0.92}), 0, 0, 0, 0xcab68c);
  ctx.root.add(stageMatGroup);

  // ---- SAGE-MINT PANELED NORTH WALL, BUTTER-YELLOW STRIPED SIDE WALLS, RAILS & CEILING ----
  const mintPanelTex = ctx.trackTex(createVerticalPanelTex(maxAnisotropy, '#c4e4cb', '#d2edd7', 'rgba(116, 154, 126, 0.22)', 6));
  const butterPanelTex = ctx.trackTex(createVerticalPanelTex(maxAnisotropy, '#f7f0b8', '#fcf7ce', 'rgba(164, 154, 102, 0.2)', 6));
  const mintWallMat = ctx.createCelMat({colorHex: 0xffffff, map: mintPanelTex, shadowTintHex: 0x9ec4a8, flatness: 0.88});
  const butterWallMat = ctx.createCelMat({colorHex: 0xffffff, map: butterPanelTex, shadowTintHex: 0xd8d098, flatness: 0.88});
  const whiteTrimMat = ctx.createCelMat({colorHex: 0xfefdf8, shadowTintHex: 0xdce2e6, flatness: 0.92});
  const ceilingMat = ctx.createCelMat({colorHex: P.ceilingCream, shadowTintHex: 0xe6d8b8, flatness: 0.9});
  const oakMat = ctx.createCelMat({colorHex: 0xdfa25e, shadowTintHex: 0xba7e3c, flatness: 0.78});

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  ctx.addBox(arch, W, H, 0.2, mintWallMat, 0, H / 2, -halfD, 0x7cb088);
  ctx.addBox(arch, W, H, 0.2, mintWallMat, 0, H / 2, halfD, 0x7cb088);
  ctx.addBox(arch, 0.2, H, D, mintWallMat, -halfW, H / 2, 0, 0x7cb088);
  ctx.addBox(arch, 0.2, H, D, butterWallMat, halfW, H / 2, 0, 0xc2b87c);

  // Crisp white baseboards + picture rails matching the 2.5D studio plate!
  for (const ry of [0.14, 3.22, H - 0.12]) {
    const hTrim = ry < 0.5 ? 0.26 : 0.14;
    ctx.addBox(arch, W, hTrim, 0.08, whiteTrimMat, 0, ry, -halfD + 0.12, 0xb2bcc4);
    ctx.addBox(arch, W, hTrim, 0.08, whiteTrimMat, 0, ry, halfD - 0.12, 0xb2bcc4);
    ctx.addBox(arch, 0.08, hTrim, D, whiteTrimMat, -halfW + 0.12, ry, 0, 0xb2bcc4);
    ctx.addBox(arch, 0.08, hTrim, D, whiteTrimMat, halfW - 0.12, ry, 0, 0xb2bcc4);
  }

  // ---- ICONIC CORAL FRENCH GLASS PATIO DOOR ON WEST WALL + PEACH-MINT PENDANT LAMP ----
  const coralMat = ctx.createCelMat({colorHex: P.doorCoral, shadowTintHex: 0xcc6e56, flatness: 0.82});
  const doorGlassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(218, 248, 255, 0.35)'));
  const doorGlassMat = ctx.createCelMat({colorHex: 0xeafaff, map: doorGlassTex, flatness: 0.94, emissiveBoost: 0.16});
  const westDoor = new THREE.Group();
  westDoor.name = 'studio_coral_patio_door';
  ctx.addBox(westDoor, 0.16, 3.45, 2.95, coralMat, -halfW + 0.14, 1.72, -1.65, 0x9c4e3a);
  ctx.addBox(westDoor, 0.18, 2.85, 1.15, doorGlassMat, -halfW + 0.15, 1.78, -0.82, 0x7aa4bc);
  ctx.addBox(westDoor, 0.18, 1.32, 0.96, doorGlassMat, -halfW + 0.15, 1.84, -2.35, 0x7aa4bc);
  ctx.addBox(westDoor, 0.18, 0.54, 0.42, doorGlassMat, -halfW + 0.15, 2.88, -2.6, 0x7aa4bc);
  ctx.addBox(westDoor, 0.18, 0.54, 0.42, doorGlassMat, -halfW + 0.15, 2.88, -2.1, 0x7aa4bc);
  ctx.addBox(westDoor, 0.18, 0.54, 0.42, doorGlassMat, -halfW + 0.15, 0.72, -2.6, 0x7aa4bc);
  ctx.addBox(westDoor, 0.18, 0.54, 0.42, doorGlassMat, -halfW + 0.15, 0.72, -2.1, 0x7aa4bc);
  ctx.root.add(westDoor);

  // Iconic Center Peach-and-Mint Dome Pendant Lamp!
  const lampGroup = new THREE.Group();
  lampGroup.name = 'studio_center_pendant_lamp';
  const bulbMat = ctx.createCelMat({colorHex: 0xfff8d2, flatness: 0.96, emissiveBoost: 0.25});
  ctx.registerEmissiveLampMat(bulbMat, 0.2, 0.92);
  ctx.addCyl(lampGroup, 0.032, 0.032, 0.72, 10, ctx.createCelMat({colorHex: 0xbcc4ca, flatness: 0.84}), 0, H - 0.36, -1.35, P.inkWarm);
  ctx.addSphere(lampGroup, 0.48, ctx.createCelMat({colorHex: P.lampPeach, shadowTintHex: 0xd49c82, flatness: 0.86}), 0, H - 0.92, -1.35, P.inkWarm, [1.22, 0.65, 1.22]);
  ctx.addSphere(lampGroup, 0.16, bulbMat, 0, H - 1.06, -1.35, null);
  ctx.root.add(lampGroup);

  // ---- HERO 3D STUDIO GEAR: BACKDROP STAND, TWIN SOFTBOXES, VINTAGE CINEMA CAMERA & DIRECTOR'S CHAIR ----
  const studioGear = new THREE.Group();
  studioGear.name = 'studio_hero_equipment_3d';
  const slateMat = ctx.createCelMat({colorHex: P.softboxSlate, shadowTintHex: 0x45505c, flatness: 0.8});

  // Seamless Pastel Backdrop Roll Stand (North wall center)
  ctx.addSoftShadowDisc(studioGear, 0, -4.85, 2.25, 0.42);
  for (const sx of [-2.15, 2.15]) {
    ctx.addCyl(studioGear, 0.04, 0.05, 3.05, 10, slateMat, sx, 1.52, -4.85, 0x353e48);
    ctx.addCyl(studioGear, 0.32, 0.36, 0.08, 12, slateMat, sx, 0.04, -4.85, 0x353e48);
  }
  const topRoll = ctx.addCyl(studioGear, 0.14, 0.14, 4.18, 14, ctx.createCelMat({colorHex: P.backdropSky, flatness: 0.88}), 0, 2.98, -4.85, 0x4c7c9c);
  topRoll.rotation.z = Math.PI / 2;
  const peachRoll = ctx.addCyl(studioGear, 0.11, 0.11, 4.12, 12, ctx.createCelMat({colorHex: 0xf8c6aa, flatness: 0.88}), 0, 2.68, -4.92, P.inkWarm);
  peachRoll.rotation.z = Math.PI / 2;

  // Twin Studio Softboxes flanking North-West & North-East
  buildStudioSoftbox3D(ctx, studioGear, -3.95, -3.75, 0.45);
  buildStudioSoftbox3D(ctx, studioGear, 3.95, -3.75, -0.45);

  // Vintage 3D Cinema Camera on Tripod (West mid-ground, clearly visible in Depan POV!)
  const camGroup = new THREE.Group();
  camGroup.name = 'studio_vintage_camera_3d';
  camGroup.position.set(-2.95, 0, -2.45);
  camGroup.rotation.y = 0.78;
  ctx.addSoftShadowDisc(camGroup, 0, 0, 0.56, 0.56);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = ctx.addCyl(camGroup, 0.025, 0.03, 1.12, 8, slateMat, Math.cos(a) * 0.24, 0.52, Math.sin(a) * 0.24, 0x353e48);
    leg.rotation.z = Math.cos(a) * 0.42;
    leg.rotation.x = -Math.sin(a) * 0.42;
  }
  const camBodyMat = ctx.createCelMat({colorHex: P.cameraCream, shadowTintHex: 0xdfd0b2, flatness: 0.84});
  ctx.addBox(camGroup, 0.42, 0.34, 0.58, camBodyMat, 0, 1.24, 0, P.inkWarm);
  ctx.addBox(camGroup, 0.44, 0.1, 0.52, coralMat, 0, 1.18, 0, 0x9c4e3a);
  // Matte lens barrel + twin top film reels!
  const lens = ctx.addCyl(camGroup, 0.13, 0.09, 0.28, 12, slateMat, 0, 1.24, 0.42, 0x353e48);
  lens.rotation.x = Math.PI / 2;
  for (const rz of [-0.14, 0.14]) {
    const reel = ctx.addCyl(camGroup, 0.16, 0.16, 0.07, 14, slateMat, 0, 1.56, rz, 0x353e48);
    reel.rotation.z = Math.PI / 2;
  }
  studioGear.add(camGroup);

  // Glowing Pastel "ON AIR" Studio Plaque + Potted Monstera on North Wall under Backdrop!
  const onAirTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#f28c78';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#fff5dc';
        c.lineWidth = 10;
        c.strokeRect(10, 10, w - 20, h - 20);
        c.fillStyle = '#fff9eb';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = '900 58px "Nunito", sans-serif';
        c.fillText('ON AIR', w / 2, h / 2 + 2);
      },
      320,
      128,
    ),
  );
  const onAirMat = ctx.createCelMat({colorHex: 0xffffff, map: onAirTex, flatness: 0.94, emissiveBoost: 0.16});
  ctx.registerEmissiveLampMat(onAirMat, 0.14, 0.72);
  ctx.addBox(studioGear, 1.28, 0.5, 0.12, onAirMat, 0, 2.02, -halfD + 0.14, 0x9c4e3a);
  buildLeafyPot(ctx, studioGear, -1.65, 0, -4.65, 1.05, 0xf2b594, P.inkWarm, false);
  buildLeafyPot(ctx, studioGear, 1.65, 0, -4.65, 0.95, 0x9cd8c4, P.inkWarm, false);

  // Coral Folding Director's Chair + Clapperboard & Megaphone Props Table (East mid-ground, clearly visible in Depan!)
  const dirZone = new THREE.Group();
  dirZone.position.set(2.95, 0, -2.35);
  dirZone.rotation.y = -0.68;
  ctx.addSoftShadowDisc(dirZone, 0, 0, 0.72, 0.72);
  // Director's chair X-legs + seat + coral backrest
  ctx.addBox(dirZone, 0.62, 0.08, 0.56, coralMat, 0, 0.52, 0, 0x9c4e3a);
  ctx.addBox(dirZone, 0.62, 0.32, 0.07, coralMat, 0, 0.96, -0.26, 0x9c4e3a);
  for (const cx of [-0.3, 0.3]) {
    ctx.addBox(dirZone, 0.06, 1.12, 0.06, oakMat, cx, 0.56, -0.26, P.inkWarm);
    ctx.addBox(dirZone, 0.06, 0.76, 0.06, oakMat, cx, 0.38, 0.24, P.inkWarm);
    ctx.addBox(dirZone, 0.07, 0.06, 0.56, oakMat, cx, 0.74, -0.01, P.inkWarm);
  }
  // Props side table with striped clapperboard, coral megaphone & potted plant
  ctx.addBox(dirZone, 0.88, 0.08, 0.58, oakMat, 0.95, 0.68, 0.1, P.inkWarm);
  for (const lx of [0.58, 1.32]) {
    for (const lz of [-0.12, 0.32]) {
      ctx.addCyl(dirZone, 0.03, 0.03, 0.66, 8, oakMat, lx, 0.33, lz, P.inkWarm);
    }
  }
  // Classic clapperboard!
  const clapTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#3f4750';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#fff9ec';
        for (let s = 0; s < 5; s++) {
          c.fillRect(s * 54 + 12, 8, 26, 36);
        }
        c.fillStyle = '#fff9ec';
        c.fillRect(18, 66, w - 36, 5);
        c.fillRect(18, 112, w - 36, 5);
      },
      256,
      192,
    ),
  );
  const clapper = ctx.addBox(dirZone, 0.34, 0.26, 0.04, ctx.createCelMat({colorHex: 0xffffff, map: clapTex, flatness: 0.9}), 0.78, 0.86, 0.12, 0x30363e);
  clapper.rotation.y = 0.25;
  // Megaphone cone + handle
  const mega = ctx.addCone(dirZone, 0.13, 0.28, 12, coralMat, 1.18, 0.82, 0.12, 0x9c4e3a);
  mega.rotation.z = -Math.PI / 2;
  studioGear.add(dirZone);
  buildLeafyPot(ctx, studioGear, 4.55, 0, 1.1, 1.05, 0xf2b594, P.inkWarm, false);
  ctx.root.add(studioGear);

  // ---- SOUTH WALL (CLEAR OF FRONT CAMERA, RICH IN BALIK POV!): PROPS SHELF, REFLECTORS & FLIGHT CASE ----
  const southStudio = new THREE.Group();
  southStudio.name = 'studio_south_props_zone';
  ctx.addSoftShadowDisc(southStudio, -2.85, 4.95, 1.72, 0.52);
  // Open 4-tier wooden props shelf (thin backing flush against South wall!)
  ctx.addBox(southStudio, 3.2, 2.24, 0.08, ctx.createCelMat({colorHex: 0xfaf0d6, flatness: 0.88}), -2.85, 1.12, 5.42, P.inkWarm);
  for (const sx of [-4.4, -2.85, -1.3]) {
    ctx.addBox(southStudio, 0.1, 2.24, 0.64, oakMat, sx, 1.12, 5.1, P.inkWarm);
  }
  for (const sy of [0.22, 0.88, 1.54, 2.2]) {
    ctx.addBox(southStudio, 3.24, 0.08, 0.66, oakMat, -2.85, sy, 5.1, P.inkWarm);
  }
  // Stocked studio gear on shelves: spare lenses, reflector disc, boom mic, pastel prop boxes!
  const propColors = [0xf49684, 0x8cccee, 0xffe07a, 0x9ad8b6, 0xd4b4ee];
  for (let row = 0; row < 3; row++) {
    const ry = [0.26, 0.92, 1.58][row];
    for (let i = 0; i < 6; i++) {
      const ix = -4.1 + i * 0.5;
      if (i % 2 === 0) {
        ctx.addCyl(southStudio, 0.11, 0.11, 0.28, 12, slateMat, ix, ry + 0.14, 5.04, 0x353e48);
      } else {
        ctx.addBox(southStudio, 0.28, 0.28, 0.26, ctx.createCelMat({colorHex: propColors[(i + row) % 5], flatness: 0.86}), ix, ry + 0.14, 5.04, P.inkWarm);
      }
    }
  }
  // Rolling pastel teal equipment flight case + velvet posing stool (South-East)
  ctx.addSoftShadowDisc(southStudio, 2.85, 4.95, 1.25, 0.55);
  ctx.addBox(southStudio, 1.25, 0.68, 0.72, ctx.createCelMat({colorHex: 0x86c8be, flatness: 0.82}), 2.55, 0.38, 4.98, 0x457870);
  ctx.addBox(southStudio, 1.28, 0.08, 0.76, slateMat, 2.55, 0.56, 4.98, 0x353e48);
  ctx.addCyl(southStudio, 0.32, 0.32, 0.52, 16, ctx.createCelMat({colorHex: 0xf8c2a8, flatness: 0.86}), 3.85, 0.26, 4.95, P.inkWarm);
  ctx.root.add(southStudio);

  return ctx.createHandle(bounds);
}

// ============================================================================
// 3. RUMAH POHON RIMBA (`house_treehouse`)
// ============================================================================

export const FULL3D_TREEHOUSE_25D_PALETTE = {
  plankApricot: 0xf6c27e,
  plankHoney: 0xeba85e,
  ribOak: 0xdd944c,
  ribShadow: 0xb87030,
  floorGold: 0xf5be72,
  canopyLeafA: 0xa2dc84,
  canopyLeafB: 0x82c46c,
  buntingMint: 0x9ee2c2,
  buntingYellow: 0xffe486,
  buntingPink: 0xf8a6c2,
  buntingLavender: 0xd4b2ee,
  buntingSky: 0x92d4f4,
  chestWood: 0xcf8848,
  inkWarm: 0x824e2b,
} as const;

export function computeFull3DTreehouseBounds(floorY: number): Full3DRoomBounds {
  const width = 10.8;
  const depth = 11.2;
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
    defaultRadius: 3.72,
    minDistance: 2.05,
    maxDistance: 4.15,
    targetY: floorY + 1.18,
    cameraY: floorY + 1.48,
  };
}

export function getFull3DTreehouseFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'treehouse_window_bench_north', minX: -2.45, maxX: 2.45, minZ: -5.35, maxZ: -3.95},
    {id: 'treehouse_treasure_chest_west', minX: -4.95, maxX: -2.65, minZ: -2.45, maxZ: 0.45},
    {id: 'treehouse_telescope_lantern_east', minX: 2.65, maxX: 4.95, minZ: -2.45, maxZ: 0.65},
    {id: 'treehouse_beanbag_board_sw', minX: -4.45, maxX: -1.15, minZ: 4.05, maxZ: 5.35},
    {id: 'treehouse_trapdoor_crate_se', minX: 1.35, maxX: 4.55, minZ: 4.05, maxZ: 5.35},
  ];
}

export function buildFull3DTreehouse(floorY: number, maxAnisotropy = 4): Full3DRoomHandle {
  const bounds = computeFull3DTreehouseBounds(floorY);
  const {width: W, depth: D, height: H, halfW, halfD} = bounds;
  const P = FULL3D_TREEHOUSE_25D_PALETTE;
  const ctx = createFull3DRoomContext('full3d_house_treehouse', floorY, [-3.4, 3.4, -3.4, 3.4], [0, H - 0.6, -1.0]);

  // Lush canopy trees surrounding the elevated treehouse windows (no ground backyard fence!)
  ctx.buildSkyAndBackyard({
    seed: 9303,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -4.8, z: -7.8, scale: 1.85, crownHex: P.canopyLeafA},
      {x: -1.2, z: -8.6, scale: 1.95, crownHex: P.canopyLeafB},
      {x: 2.4, z: -8.4, scale: 1.9, crownHex: P.canopyLeafA},
      {x: 5.4, z: -7.4, scale: 1.8, crownHex: P.canopyLeafB},
      {x: -7.6, z: -1.8, scale: 1.75, crownHex: P.canopyLeafA},
      {x: 7.6, z: -1.6, scale: 1.75, crownHex: P.canopyLeafB},
    ],
  });

  const arch = new THREE.Group();
  arch.name = 'treehouse_cabin_architecture';
  ctx.root.add(arch);

  // ---- WARM HONEY-APRICOT PLANK FLOOR + BRAIDED FOREST RUG ----
  const floorTex = ctx.trackTex(
    createHoneyPlankTex(maxAnisotropy, ['#f9ca84', '#f2ba70', '#f6c37a', '#eeb466'], 'rgba(142, 84, 38, 0.42)', 2.4, 2.4, false),
  );
  const wallPlankTex = ctx.trackTex(
    createHoneyPlankTex(maxAnisotropy, ['#f7c482', '#efb66e', '#f4be78', '#eab066'], 'rgba(142, 84, 38, 0.36)', 2.2, 2.6, true),
  );
  const floorMat = ctx.createCelMat({
    colorHex: 0xffffff,
    map: floorTex,
    shadowTintHex: 0xd4944c,
    flatness: 0.86,
    sunPool: true,
    sunDir: [0.0, 0.72, 0.68],
  });
  const wallWoodMat = ctx.createCelMat({colorHex: 0xffffff, map: wallPlankTex, shadowTintHex: 0xd09048, flatness: 0.86});
  const ribWoodMat = ctx.createCelMat({colorHex: P.ribOak, shadowTintHex: P.ribShadow, flatness: 0.78});

  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'treehouse_timber_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  // Cozy oval woven forest leaf rug (y >= 0.025)
  const rugGroup = new THREE.Group();
  rugGroup.name = 'treehouse_woven_rug';
  rugGroup.position.set(0, 0.025, -0.35);
  ctx.addCyl(rugGroup, 2.35, 2.35, 0.02, 28, ctx.createCelMat({colorHex: 0x9cd6a8, flatness: 0.9}), 0, 0, 0, 0x5c8c66);
  ctx.addCyl(rugGroup, 1.92, 1.92, 0.024, 28, ctx.createCelMat({colorHex: 0xfef4d4, flatness: 0.92}), 0, 0.004, 0, 0xcab686);
  ctx.root.add(rugGroup);

  // ---- ICONIC BARREL-VAULT ARCHED TIMBER CABIN SHELL & LAMINATED OAK RIBS (matching 2.5D plate!) ----
  const vaultRadius = halfW + 0.12;
  // Cylinder along Z (`rotation.x = PI/2`) spanning left floor -> ceiling peak -> right floor with zero gaps!
  const vaultGeo = ctx.trackGeo(
    new THREE.CylinderGeometry(vaultRadius, vaultRadius, D + 0.6, 28, 1, true, Math.PI * 0.44, Math.PI * 1.12),
  );
  const vaultMat = ctx.createCelMat({colorHex: 0xffffff, map: wallPlankTex, shadowTintHex: 0xd09048, flatness: 0.86});
  vaultMat.side = THREE.DoubleSide;
  const vaultMesh = new THREE.Mesh(vaultGeo, vaultMat);
  vaultMesh.rotation.x = Math.PI / 2;
  vaultMesh.position.set(0, 0.15, 0);
  arch.add(vaultMesh);

  // 4 chunky curved laminated oak ribs arching smoothly over the cabin!
  for (const rz of [-halfD + 0.3, -2.0, 2.0, halfD - 0.3]) {
    const rib = new THREE.Mesh(
      ctx.trackGeo(new THREE.TorusGeometry(halfW - 0.12, 0.22, 10, 28, Math.PI)),
      ribWoodMat,
    );
    rib.position.set(0, 0.18, rz);
    ctx.addBackSideOutline(rib, P.inkWarm, 1.03);
    arch.add(rib);
  }

  // Solid South end wall + North end wall framing the twin iconic rounded canopy windows (oversized to tuck cleanly into the barrel vault!)
  ctx.addBox(arch, W + 1.4, H + 1.4, 0.22, wallWoodMat, 0, H / 2 + 0.3, halfD, P.inkWarm);
  // North wall constructed cleanly AROUND the 2 big rounded window openings (x = -1.92 & x = +1.92, y = 1.05..3.05)
  ctx.addBox(arch, W + 1.4, 1.12, 0.22, wallWoodMat, 0, 0.56, -halfD, P.inkWarm);
  ctx.addBox(arch, W + 1.4, 2.55, 0.22, wallWoodMat, 0, 4.28, -halfD, P.inkWarm);
  ctx.addBox(arch, 1.12, 2.15, 0.22, wallWoodMat, 0, 2.08, -halfD, P.inkWarm);
  ctx.addBox(arch, 2.95, 2.15, 0.22, wallWoodMat, -4.65, 2.08, -halfD, P.inkWarm);
  ctx.addBox(arch, 2.95, 2.15, 0.22, wallWoodMat, 4.65, 2.08, -halfD, P.inkWarm);

  // ---- TWIN LARGE ROUNDED CANOPY WINDOWS WITH CROSS MULLIONS & LEAFY TREE BRANCHES OUTSIDE! ----
  const windowsGroup = new THREE.Group();
  windowsGroup.name = 'treehouse_twin_canopy_windows';
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(218, 248, 255, 0.22)'));
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({map: glassTex, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false}),
  );
  for (const wx of [-1.92, 1.92]) {
    // Sculpted rounded oak window frame + cross mullions
    const frameRing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(1.12, 0.14, 10, 24)), ribWoodMat);
    frameRing.scale.set(1.12, 0.94, 1.0);
    frameRing.position.set(wx, 2.05, -halfD + 0.12);
    ctx.addBackSideOutline(frameRing, P.inkWarm, 1.04);
    windowsGroup.add(frameRing);
    ctx.addBox(windowsGroup, 0.12, 2.05, 0.16, ribWoodMat, wx, 2.05, -halfD + 0.14, P.inkWarm);
    ctx.addBox(windowsGroup, 2.42, 0.12, 0.16, ribWoodMat, wx, 2.05, -halfD + 0.14, P.inkWarm);
    const pane = new THREE.Mesh(ctx.trackGeo(new THREE.CircleGeometry(1.06, 20)), glassMat);
    pane.scale.set(1.12, 0.94, 1.0);
    pane.position.set(wx, 2.05, -halfD + 0.08);
    windowsGroup.add(pane);
  }
  // Close-up sunlit tree branches & leafy canopy framing outside the twin windows!
  const branchMat = ctx.createCelMat({colorHex: 0xb68256, flatness: 0.82, isOutdoor: true});
  const leafA = ctx.createCelMat({colorHex: P.canopyLeafA, shadowTintHex: 0x7ab464, flatness: 0.86, isOutdoor: true});
  const leafB = ctx.createCelMat({colorHex: P.canopyLeafB, shadowTintHex: 0x609e50, flatness: 0.86, isOutdoor: true});
  const limb = ctx.addCyl(windowsGroup, 0.16, 0.24, 3.6, 10, branchMat, -2.75, 2.45, -halfD - 1.15, P.inkWarm);
  limb.rotation.z = -0.68;
  for (const [lx, ly, lz, r, alt] of [
    [-2.5, 2.9, -halfD - 1.35, 0.85, 0],
    [-1.4, 1.4, -halfD - 1.45, 0.78, 1],
    [1.4, 1.35, -halfD - 1.45, 0.82, 0],
    [2.8, 2.75, -halfD - 1.35, 0.92, 1],
  ]) {
    ctx.addSphere(windowsGroup, r, alt === 0 ? leafA : leafB, lx, ly, lz, 0x4c7c44, [1.22, 0.92, 0.85]);
  }
  ctx.root.add(windowsGroup);

  // ---- ICONIC RAINBOW PASTEL BUNTING GARLAND ACROSS THE VAULT ----
  const buntingGroup = new THREE.Group();
  buntingGroup.name = 'treehouse_pastel_bunting';
  const buntingCols = [P.buntingMint, P.buntingYellow, P.buntingPink, P.buntingLavender, P.buntingSky];
  buildPastelBunting(
    ctx,
    buntingGroup,
    new THREE.Vector3(-halfW + 0.65, 3.15, -3.95),
    new THREE.Vector3(0, 3.85, -4.35),
    0.42,
    7,
    buntingCols,
    P.inkWarm,
  );
  buildPastelBunting(
    ctx,
    buntingGroup,
    new THREE.Vector3(0, 3.85, -4.35),
    new THREE.Vector3(halfW - 0.65, 3.15, -3.95),
    0.42,
    7,
    buntingCols.slice(1).concat(buntingCols[0]),
    P.inkWarm,
  );
  ctx.root.add(buntingGroup);

  // ---- ICONIC LEFT & RIGHT TWIN WALL SHELVES WITH BINOCULARS, JARS, BLOCKS & WOODEN BIRD! ----
  const shelvesGroup = new THREE.Group();
  shelvesGroup.name = 'treehouse_side_shelves_3d';
  // Left shelves (West wall near North corner)
  for (const sy of [1.55, 2.38]) {
    ctx.addBox(shelvesGroup, 0.42, 0.08, 1.45, ribWoodMat, -halfW + 0.52, sy, -3.25, P.inkWarm);
  }
  // Upper Left Shelf: Lavender Binoculars + Specimen Jar
  const lavMat = ctx.createCelMat({colorHex: P.buntingLavender, flatness: 0.86});
  const mintMat = ctx.createCelMat({colorHex: P.buntingMint, flatness: 0.86});
  const glassJarMat = ctx.createCelMat({colorHex: 0xebf8fc, flatness: 0.9});
  ctx.addCyl(shelvesGroup, 0.075, 0.06, 0.3, 10, lavMat, -halfW + 0.52, 2.5, -3.58, P.inkWarm).rotation.z = Math.PI / 2;
  ctx.addCyl(shelvesGroup, 0.075, 0.06, 0.3, 10, lavMat, -halfW + 0.52, 2.5, -3.4, P.inkWarm).rotation.z = Math.PI / 2;
  ctx.addCyl(shelvesGroup, 0.11, 0.11, 0.28, 12, glassJarMat, -halfW + 0.52, 2.56, -2.92, P.inkWarm);
  ctx.addCyl(shelvesGroup, 0.095, 0.095, 0.06, 12, ribWoodMat, -halfW + 0.52, 2.72, -2.92, P.inkWarm);
  // Lower Left Shelf: Upright Mint Binoculars + 3 Pastel Alphabet Blocks
  ctx.addCyl(shelvesGroup, 0.065, 0.075, 0.34, 10, mintMat, -halfW + 0.52, 1.76, -3.62, P.inkWarm);
  ctx.addCyl(shelvesGroup, 0.065, 0.075, 0.34, 10, mintMat, -halfW + 0.52, 1.76, -3.44, P.inkWarm);
  ctx.addBox(shelvesGroup, 0.16, 0.16, 0.16, mintMat, -halfW + 0.52, 1.67, -3.02, P.inkWarm);
  ctx.addBox(shelvesGroup, 0.16, 0.16, 0.16, ctx.createCelMat({colorHex: P.buntingPink, flatness: 0.88}), -halfW + 0.52, 1.67, -2.82, P.inkWarm);
  ctx.addBox(shelvesGroup, 0.16, 0.16, 0.16, ctx.createCelMat({colorHex: P.buntingYellow, flatness: 0.88}), -halfW + 0.52, 1.83, -2.92, P.inkWarm);

  // Right shelves (East wall near North corner)
  for (const sy of [1.55, 2.38]) {
    ctx.addBox(shelvesGroup, 0.42, 0.08, 1.45, ribWoodMat, halfW - 0.52, sy, -3.25, P.inkWarm);
  }
  // Upper Right Shelf: 3 Pastel Firefly Jars (Pink, Yellow, Mint)
  [P.buntingPink, P.buntingYellow, P.buntingMint].forEach((hex, ji) => {
    const jz = -3.62 + ji * 0.36;
    ctx.addCyl(shelvesGroup, 0.11, 0.11, 0.32, 12, ctx.createCelMat({colorHex: hex, flatness: 0.88}), halfW - 0.52, 2.58, jz, P.inkWarm);
    ctx.addCyl(shelvesGroup, 0.095, 0.095, 0.06, 12, ribWoodMat, halfW - 0.52, 2.76, jz, P.inkWarm);
  });
  // Lower Right Shelf: Sculpted Wooden Bird Figurine!
  ctx.addSphere(shelvesGroup, 0.15, ribWoodMat, halfW - 0.52, 1.72, -3.25, P.inkWarm, [0.85, 0.92, 1.35]);
  ctx.addSphere(shelvesGroup, 0.1, ribWoodMat, halfW - 0.52, 1.86, -3.4, P.inkWarm);
  ctx.addCone(shelvesGroup, 0.04, 0.1, 8, ctx.createCelMat({colorHex: 0xf4a660, flatness: 0.86}), halfW - 0.52, 1.86, -3.52, P.inkWarm).rotation.x = -Math.PI / 2;
  ctx.root.add(shelvesGroup);

  // ---- HERO 3D ADVENTURE ACCESSORIES: WINDOW BENCH, TREASURE CHEST, TELESCOPE & GLOWING LANTERN ----
  const adventureProps = new THREE.Group();
  adventureProps.name = 'treehouse_adventure_props_3d';
  // Cushioned Timber Window Bench centered under the twin windows
  ctx.addSoftShadowDisc(adventureProps, 0, -4.58, 2.05, 0.52);
  ctx.addBox(adventureProps, 3.85, 0.44, 0.82, ribWoodMat, 0, 0.22, -4.58, P.inkWarm);
  ctx.addBox(adventureProps, 3.65, 0.14, 0.72, mintMat, 0, 0.5, -4.58, 0x4c8a6c);
  ctx.addSphere(adventureProps, 0.24, ctx.createCelMat({colorHex: P.buntingYellow, flatness: 0.88}), -1.15, 0.72, -4.68, P.inkWarm, [1.25, 0.9, 0.7]);
  ctx.addSphere(adventureProps, 0.24, ctx.createCelMat({colorHex: P.buntingPink, flatness: 0.88}), 1.15, 0.72, -4.68, P.inkWarm, [1.25, 0.9, 0.7]);

  // Explorer's Wooden Treasure Chest with Map, Spyglass & Compass (West side, clearly visible in Depan!)
  const chest = new THREE.Group();
  chest.position.set(-3.15, 0, -2.15);
  chest.rotation.y = 0.52;
  ctx.addSoftShadowDisc(chest, 0, 0, 0.85, 0.55);
  const chestMat = ctx.createCelMat({colorHex: P.chestWood, shadowTintHex: 0x9e622c, flatness: 0.8});
  const goldMat = ctx.createCelMat({colorHex: 0xf6cf68, shadowTintHex: 0xd0a23c, flatness: 0.82});
  ctx.addBox(chest, 1.24, 0.62, 0.74, chestMat, 0, 0.31, 0, P.inkWarm);
  for (const sx of [-0.42, 0.42]) {
    ctx.addBox(chest, 0.08, 0.64, 0.78, goldMat, sx, 0.31, 0, P.inkWarm);
  }
  const lid = ctx.addBox(chest, 1.26, 0.14, 0.76, chestMat, 0, 0.82, -0.42, P.inkWarm);
  lid.rotation.x = -0.95;
  // Rolled treasure map, brass spyglass & golden compass peeking out!
  ctx.addCyl(chest, 0.075, 0.075, 0.54, 10, ctx.createCelMat({colorHex: 0xfef2cf, flatness: 0.9}), -0.22, 0.68, 0.04, P.inkWarm).rotation.z = 1.25;
  ctx.addCyl(chest, 0.055, 0.04, 0.48, 10, goldMat, 0.24, 0.7, 0.08, P.inkWarm).rotation.z = -1.1;
  ctx.addCyl(chest, 0.11, 0.11, 0.05, 12, goldMat, 0.02, 0.65, 0.18, P.inkWarm);
  adventureProps.add(chest);

  // Brass & Sky Tripod Telescope + Glowing Camping Lantern + Story Basket (East side, clearly visible in Depan!)
  const scope = new THREE.Group();
  scope.position.set(3.05, 0, -2.25);
  scope.rotation.y = -0.62;
  ctx.addSoftShadowDisc(scope, 0, 0, 0.55, 0.55);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = ctx.addCyl(scope, 0.024, 0.028, 1.15, 8, ribWoodMat, Math.cos(a) * 0.24, 0.54, Math.sin(a) * 0.24, P.inkWarm);
    leg.rotation.z = Math.cos(a) * 0.42;
    leg.rotation.x = -Math.sin(a) * 0.42;
  }
  const tube = ctx.addCyl(scope, 0.11, 0.065, 0.92, 12, ctx.createCelMat({colorHex: P.buntingSky, flatness: 0.84}), 0, 1.24, -0.05, 0x457494);
  tube.rotation.x = Math.PI / 2 - 0.35;
  const lensRim = ctx.addCyl(scope, 0.125, 0.125, 0.12, 12, goldMat, 0, 1.4, -0.46, P.inkWarm);
  lensRim.rotation.x = Math.PI / 2 - 0.35;
  adventureProps.add(scope);

  // Glowing Warm Camping Lantern on wooden stump table next to telescope!
  const lanternGlow = ctx.createCelMat({colorHex: 0xffe896, flatness: 0.96, emissiveBoost: 0.32});
  ctx.registerEmissiveLampMat(lanternGlow, 0.26, 0.98);
  ctx.addCyl(adventureProps, 0.32, 0.36, 0.52, 12, ribWoodMat, 3.85, 0.26, 0.05, P.inkWarm);
  ctx.addCyl(adventureProps, 0.13, 0.13, 0.32, 10, lanternGlow, 3.85, 0.72, 0.05, P.inkWarm);
  ctx.addCone(adventureProps, 0.18, 0.12, 10, ctx.createCelMat({colorHex: 0xec7c6c, flatness: 0.84}), 3.85, 0.94, 0.05, P.inkWarm);
  ctx.addTorus(adventureProps, 0.12, 0.018, 8, 14, goldMat, 3.85, 1.02, 0.05, P.inkWarm);
  ctx.root.add(adventureProps);

  // ---- SOUTH TREEHOUSE ZONE (CLEAR OF FRONT CAMERA, AWESOME IN BALIK POV!): TRAPDOOR, BEANBAG, CHALKBOARD & CRATE ----
  const southTreehouse = new THREE.Group();
  southTreehouse.name = 'treehouse_south_clubhouse_zone';
  // Cozy Beanbag + "CLUB HOUSE" Chalkboard (South-West)
  ctx.addSoftShadowDisc(southTreehouse, -2.75, 4.55, 0.82, 0.72);
  ctx.addSphere(southTreehouse, 0.68, ctx.createCelMat({colorHex: P.buntingSky, shadowTintHex: 0x62a4cc, flatness: 0.84}), -2.75, 0.42, 4.55, 0x457494, [1.15, 0.74, 1.08]);
  const clubTex = ctx.trackTex(
    createPaintedCanvasTex(
      maxAnisotropy,
      (c, w, h) => {
        c.fillStyle = '#3f524a';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#fff6d8';
        c.textAlign = 'center';
        c.font = '900 54px "Nunito", sans-serif';
        c.fillText('CLUB HOUSE', w / 2, 92);
        c.fillStyle = '#ffe082';
        c.font = '800 30px "Nunito", sans-serif';
        c.fillText('★ HALO & NAOKI ★', w / 2, 152);
      },
      420,
      200,
    ),
  );
  ctx.addBox(southTreehouse, 1.85, 0.96, 0.1, ribWoodMat, -2.45, 2.38, halfD - 0.14, P.inkWarm);
  ctx.addBox(southTreehouse, 1.65, 0.78, 0.11, ctx.createCelMat({colorHex: 0xffffff, map: clubTex, flatness: 0.92}), -2.45, 2.38, halfD - 0.16, P.inkWarm);

  // Wooden Floor Trapdoor Entry Hatch + Knotted Climbing Rope + Adventure Snack Crate (South-East)
  ctx.addBox(southTreehouse, 1.35, 0.08, 1.15, chestMat, 1.95, 0.04, 4.55, P.inkWarm);
  ctx.addTorus(southTreehouse, 0.08, 0.02, 8, 12, goldMat, 1.95, 0.1, 4.18, P.inkWarm).rotation.x = Math.PI / 2;
  const ropeMat = ctx.createCelMat({colorHex: 0xe6c894, flatness: 0.86});
  ctx.addCyl(southTreehouse, 0.045, 0.045, 3.85, 8, ropeMat, 2.15, 2.02, 4.82, P.inkWarm);
  for (let k = 0; k < 5; k++) {
    ctx.addSphere(southTreehouse, 0.085, ropeMat, 2.15, 0.65 + k * 0.68, 4.82, P.inkWarm);
  }
  // Wooden snack crate with thermos & red apples
  ctx.addBox(southTreehouse, 0.88, 0.52, 0.62, ribWoodMat, 3.65, 0.26, 4.78, P.inkWarm);
  ctx.addCyl(southTreehouse, 0.09, 0.09, 0.34, 10, ctx.createCelMat({colorHex: 0xec7c6c, flatness: 0.84}), 3.45, 0.68, 4.76, P.inkWarm);
  ctx.addSphere(southTreehouse, 0.09, ctx.createCelMat({colorHex: 0xec6a5c, flatness: 0.84}), 3.78, 0.59, 4.74, 0x8c3a32);
  ctx.addSphere(southTreehouse, 0.09, ctx.createCelMat({colorHex: 0x92d468, flatness: 0.84}), 3.92, 0.59, 4.84, 0x4c7c3a);
  ctx.root.add(southTreehouse);

  return ctx.createHandle(bounds);
}
