import * as THREE from 'three';
import {RoomPlateId} from './catalog';
import {type Full3DVisualStyle} from './full3dStorybookCore';
import {TimeOfDayId} from './timeOfDay';

/** Rooms that currently have a full procedural 3D architectural + backyard environment. */
export const FULL3D_SUPPORTED_ROOM_IDS: readonly RoomPlateId[] = ['living_stairs'] as const;

export function isFull3DRoomSupported(roomId: RoomPlateId): boolean {
  return FULL3D_SUPPORTED_ROOM_IDS.includes(roomId);
}

export interface Full3DLivingRoomBounds {
  width: number;
  depth: number;
  height: number;
  halfW: number;
  halfD: number;
  floorY: number;
  ceilingY: number;
  fovDeg: number;
  defaultRadius: number;
  minDistance: number;
  maxDistance: number;
  targetY: number;
  cameraY: number;
}

export interface Full3DFootprintRect {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Pure layout geometry for the Full 3D Living Room (`living_stairs`).
 * Orbit camera bounds stay safely inside the 10m × 10m walls with generous margin.
 */
export function computeFull3DLivingRoomBounds(floorY: number): Full3DLivingRoomBounds {
  const width = 10.0;
  const depth = 10.0;
  const height = 4.6;
  return {
    width,
    depth,
    height,
    halfW: width * 0.5,
    halfD: depth * 0.5,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 3.75,
    minDistance: 1.65,
    maxDistance: 4.25,
    targetY: floorY + 1.05,
    cameraY: floorY + 1.48,
  };
}

/**
 * Floor-level footprints of major furniture pieces in the Full 3D Living Room.
 * Used for both deterministic placement and unit-test verification that center stage stays clear.
 */
export function getFull3DFurnitureFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'sofa', minX: -1.45, maxX: 1.45, minZ: -2.45, maxZ: -1.35},
    {id: 'coffee_table', minX: -2.65, maxX: -1.25, minZ: -0.95, maxZ: 0.05},
    {id: 'staircase', minX: 2.55, maxX: 4.95, minZ: -4.85, maxZ: -0.35},
    {id: 'tv_credenza', minX: 0.45, maxX: 3.65, minZ: 4.15, maxZ: 4.92},
    {id: 'window_bench', minX: -4.15, maxX: -0.65, minZ: 4.15, maxZ: 4.92},
    {id: 'reading_armchair', minX: -4.55, maxX: -3.25, minZ: 0.75, maxZ: 2.05},
    {id: 'pouf', minX: 1.85, maxX: 2.75, minZ: 0.15, maxZ: 1.05},
  ];
}

/**
 * Checks whether a point `(x, z)` with character radius `radius` clears all major 3D furniture footprints.
 */
export function isFull3DSpawnPointClear(x: number, z: number, radius = 0.45): boolean {
  const footprints = getFull3DFurnitureFootprints();
  for (const rect of footprints) {
    const closestX = Math.max(rect.minX, Math.min(x, rect.maxX));
    const closestZ = Math.max(rect.minZ, Math.min(z, rect.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < radius * radius) {
      return false;
    }
  }
  return true;
}

/**
 * Exact 2.5D Bluey-style palette sampled directly from `living_stairs_pastel_halo`
 * and `hybridStageBuilder.ts` so Full 3D matches the 2.5D stage seamlessly.
 */
export const FULL3D_LIVING_25D_PALETTE = {
  upperWall: 0xfdf6e2,
  ceiling: 0xf9edd4,
  wainscotPeach: 0xfbc59c,
  wainscotRail: 0xf6b888,
  wainscotInk: 0xd48b63,
  floorHoney: 0xf8bf74,
  floorPlankInk: 0xbd7b42,
  doorOak: 0xf2b567,
  doorPanel: 0xeba755,
  doorFrame: 0xe6a150,
  doorTransom: 0xc7e3ec,
  stairCreamWall: 0xf6ecd6,
  stairStep: 0xf5b868,
  stairHandrail: 0xf2b360,
  sofaSage: 0x8dceb9,
  sofaShadow: 0x67a692,
  sofaInk: 0x528876,
  pillowYellow: 0xfbe08a,
  pillowCream: 0xf4ead8,
  pillowPeach: 0xf6b698,
  coffeeTable: 0xf5be7e,
  potTerracotta: 0xf0a98c,
  leafLight: 0x92c96c,
  leafMid: 0x7fb85c,
  leafInk: 0x547f46,
  woodInk: 0x9c6036,
  trimCream: 0xfffaf0,
  trimInk: 0xb28a68,
  gardenGrass: 0xbfe98e,
  gardenTreeLight: 0xc4ed9e,
  gardenTreeMid: 0xa9df88,
  gardenFence: 0xf7f4e4,
  gardenFenceInk: 0x8da878,
} as const;

export interface Full3DLivingRoomHandle {
  group: THREE.Group;
  bounds: Full3DLivingRoomBounds;
  updateTimeOfDay: (todId: TimeOfDayId) => void;
  setVisualStyle?: (style: Full3DVisualStyle) => void;
  setFloorY: (floorY: number) => void;
  dispose: () => void;
  portalHitMeshes?: THREE.Object3D[];
}

interface CanvasLike {
  width: number;
  height: number;
  getContext: (type: '2d') => CanvasRenderingContext2D | null;
}

function createProceduralCanvas(width: number, height: number): CanvasLike | null {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  return null;
}

function makeCanvasTexture(
  canvas: CanvasLike | null,
  opts: {
    srgb: boolean;
    repeatX?: number;
    repeatY?: number;
    anisotropy?: number;
  },
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture((canvas ?? {width: 4, height: 4}) as unknown as HTMLCanvasElement);
  tex.colorSpace = opts.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  if (opts.anisotropy && opts.anisotropy > 1) {
    tex.anisotropy = opts.anisotropy;
  }
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic PRNG for procedural textures and organic garden variation. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createHoneyOakFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(4102);

  if (ctx) {
    // Exact warm golden honey floorboards matching `living_stairs_pastel_halo`
    ctx.fillStyle = '#f8bf74';
    ctx.fillRect(0, 0, W, H);

    const rows = 8;
    const rowH = H / rows;
    const tones = ['#fac278', '#f5b86b', '#fcca85', '#f3b363', '#f8be72'];

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * (W * 0.37) + (r % 3) * 44;
      const planks = 3;
      const plankW = W / planks;

      for (let p = -1; p <= planks; p++) {
        const x = p * plankW + (offset % plankW) - plankW;
        ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
        ctx.fillRect(x, y, plankW, rowH);

        // Delicate warm watercolor wood grain strokes
        for (let g = 0; g < 8; g++) {
          const gy = y + rand() * rowH;
          ctx.strokeStyle =
            rand() > 0.45 ? 'rgba(189, 123, 66, 0.14)' : 'rgba(255, 242, 212, 0.22)';
          ctx.lineWidth = 1.2 + rand() * 1.6;
          ctx.beginPath();
          ctx.moveTo(x, gy);
          ctx.bezierCurveTo(
            x + plankW * 0.35,
            gy + (rand() - 0.5) * 3,
            x + plankW * 0.7,
            gy + (rand() - 0.5) * 3,
            x + plankW,
            gy,
          );
          ctx.stroke();
        }

        // Crisp 2.5D hand-drawn plank joint line
        ctx.fillStyle = 'rgba(176, 110, 56, 0.62)';
        ctx.fillRect(x, y, 2, rowH);
      }

      // Crisp warm-sienna horizontal plank seam (matching 2.5D illustration lines!)
      ctx.fillStyle = 'rgba(176, 110, 56, 0.68)';
      ctx.fillRect(0, y, W, 2.2);
      ctx.fillStyle = 'rgba(255, 242, 214, 0.28)';
      ctx.fillRect(0, y + 2.2, W, 1.4);
    }
  }

  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4.2, repeatY: 4.2, anisotropy});
}

function createWovenRugTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 384;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');

  if (ctx) {
    // Soft warm cream rug with pastel sage-mint & peach trim matching the 2.5D sofa & wainscot
    ctx.fillStyle = '#fbf3de';
    ctx.fillRect(0, 0, W, H);

    // Outer sage-mint border matching sofa (#8dceb9)
    ctx.strokeStyle = '#8dceb9';
    ctx.lineWidth = 22;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // Delicate storybook ink outline around border
    ctx.strokeStyle = 'rgba(82, 136, 118, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(9, 9, W - 18, H - 18);
    ctx.strokeRect(31, 31, W - 62, H - 62);

    // Inner warm peach stripe matching wainscot (#f6b888)
    ctx.strokeStyle = '#f4b584';
    ctx.lineWidth = 7;
    ctx.strokeRect(44, 44, W - 88, H - 88);

    // Soft geometric pastel diamond pattern in center
    ctx.strokeStyle = 'rgba(141, 206, 185, 0.42)';
    ctx.lineWidth = 2.5;
    const step = 48;
    for (let y = 78; y < H - 78; y += step) {
      for (let x = 78; x < W - 78; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, y - 11);
        ctx.lineTo(x + 11, y);
        ctx.lineTo(x, y + 11);
        ctx.lineTo(x - 11, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createUpperWallTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(2231);

  if (ctx) {
    // Clean, luminous buttercream plaster matching 2.5D `living_stairs_pastel_halo` (#fdf6e2)
    ctx.fillStyle = '#fdf6e2';
    ctx.fillRect(0, 0, W, H);

    // Barely perceptible soft warm cream paper tooth (no heavy stripes)
    for (let i = 0; i < 420; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const r = 2 + rand() * 5;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 252, 240, 0.25)' : 'rgba(235, 214, 174, 0.08)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.0, repeatY: 1, anisotropy});
}

function createWainscotPlankTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');

  if (ctx) {
    // Exact vertical salmon-peach wainscot paneling from `living_stairs_pastel_halo`!
    ctx.fillStyle = '#fbc59c';
    ctx.fillRect(0, 0, W, H);

    const planks = 8;
    const pw = W / planks;
    for (let i = 0; i < planks; i++) {
      const x = i * pw;
      ctx.fillStyle = i % 2 === 0 ? '#fcc8a0' : '#f9c095';
      ctx.fillRect(x, 0, pw, H);

      // Subtle vertical painted-wood highlight
      ctx.fillStyle = 'rgba(255, 242, 224, 0.28)';
      ctx.fillRect(x + 3, 0, 4, H);

      // Crisp 2.5D vertical beadboard groove line (#d48b63)
      ctx.fillStyle = '#d48b63';
      ctx.fillRect(x, 0, 2.5, H);
    }

    // Top dado shadow line & bottom trim accent
    ctx.fillStyle = 'rgba(182, 114, 74, 0.35)';
    ctx.fillRect(0, 0, W, 6);
    ctx.fillStyle = '#f6b484';
    ctx.fillRect(0, H - 16, W, 16);
    ctx.fillStyle = '#d48b63';
    ctx.fillRect(0, H - 16, W, 2.5);
  }

  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.4, repeatY: 1, anisotropy});
}

function createOakWoodTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(7731);

  if (ctx) {
    ctx.fillStyle = '#f3b769';
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 26; i++) {
      const y = (i / 26) * H;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(182, 112, 52, 0.16)' : 'rgba(255, 240, 206, 0.18)';
      ctx.lineWidth = 1.4 + rand() * 2.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.35, y + (rand() - 0.5) * 6, W * 0.7, y + (rand() - 0.5) * 6, W, y);
      ctx.stroke();
    }
  }

  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createSofaFabricTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(5519);

  if (ctx) {
    // Exact 2.5D sage-mint linen (#8dceb9)
    ctx.fillStyle = '#8dceb9';
    ctx.fillRect(0, 0, W, H);

    for (let y = 0; y < H; y += 6) {
      for (let x = 0; x < W; x += 6) {
        const delta = rand() - 0.5;
        ctx.fillStyle = delta > 0 ? 'rgba(255,255,255,0.06)' : 'rgba(64,118,100,0.05)';
        ctx.fillRect(x, y, 3, 3);
      }
    }
  }

  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.5, repeatY: 2.5, anisotropy});
}

function createGardenGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(8193);

  if (ctx) {
    // Bright dreamy Bluey pastel sunlit grass matching `living_stairs_pastel_halo` left patio
    ctx.fillStyle = '#c2ec92';
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 320; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const r = 12 + rand() * 34;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(218, 247, 170, 0.36)' : 'rgba(154, 214, 120, 0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little pastel garden daisies
    for (let i = 0; i < 95; i++) {
      const x = rand() * W;
      const y = rand() * H;
      ctx.fillStyle = rand() > 0.45 ? '#fff9d6' : '#ffd8d4';
      ctx.beginPath();
      ctx.arc(x, y, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return makeCanvasTexture(canvas, {srgb: true, repeatX: 6, repeatY: 6, anisotropy});
}

function createArchedDoorFaceTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');

  if (ctx) {
    // Exact 2.5D honey-oak door face with arched upper molded panel & square lower panel!
    ctx.fillStyle = '#f2b567';
    ctx.fillRect(0, 0, W, H);

    // Subtle vertical wood sheen
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, 'rgba(255, 236, 198, 0.16)');
    grad.addColorStop(0.5, 'rgba(255, 236, 198, 0.0)');
    grad.addColorStop(1, 'rgba(182, 114, 52, 0.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Outer recessed bevel stroke
    ctx.strokeStyle = '#a56738';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    // Iconic Arched Upper Panel (matching `living_stairs_pastel_halo`!)
    ctx.fillStyle = '#eba755';
    ctx.strokeStyle = '#a56738';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(42, 266);
    ctx.lineTo(42, 126);
    ctx.arc(W * 0.5, 126, W * 0.5 - 42, Math.PI, 0, false);
    ctx.lineTo(W - 42, 266);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner highlight on arched panel
    ctx.strokeStyle = 'rgba(255, 236, 198, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(50, 258);
    ctx.lineTo(50, 128);
    ctx.arc(W * 0.5, 128, W * 0.5 - 50, Math.PI, 0, false);
    ctx.lineTo(W - 50, 258);
    ctx.stroke();

    // Lower rectangular panel
    ctx.fillStyle = '#eba755';
    ctx.strokeStyle = '#a56738';
    ctx.lineWidth = 4;
    ctx.fillRect(42, 302, W - 84, 168);
    ctx.strokeRect(42, 302, W - 84, 168);

    ctx.strokeStyle = 'rgba(255, 236, 198, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(50, 310, W - 100, 152);
  }

  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createTransomGlassTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c5e2eb';
    ctx.fillRect(0, 0, W, H);
    // Soft diagonal Bluey window sheen stripes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    for (const sx of [42, 112, 178]) {
      ctx.beginPath();
      ctx.moveTo(sx, H);
      ctx.lineTo(sx + 26, H);
      ctx.lineTo(sx + 64, 0);
      ctx.lineTo(sx + 38, 0);
      ctx.closePath();
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createFramedArtTexture(
  variant: 'rainbow' | 'tree' | 'clouds',
  anisotropy: number,
): THREE.CanvasTexture {
  const W = 256;
  const H = 192;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, W, H);

    if (variant === 'rainbow') {
      const colors = ['#f49b8e', '#f8c371', '#fae596', '#9adbc7', '#9ccbf5'];
      colors.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.78, 76 - i * 11, Math.PI, 0);
        ctx.stroke();
      });
      ctx.fillStyle = '#fbe078';
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.72, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (const cx of [52, 204]) {
        ctx.beginPath();
        ctx.arc(cx, H * 0.78, 16, 0, Math.PI * 2);
        ctx.arc(cx - 14, H * 0.81, 12, 0, Math.PI * 2);
        ctx.arc(cx + 14, H * 0.81, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (variant === 'tree') {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#c6ecff');
      sky.addColorStop(1, '#fff8dc');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#b4e48a';
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.96, W * 0.65, H * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#c48f62';
      ctx.fillRect(W * 0.46, H * 0.46, 20, 62);

      ctx.fillStyle = '#92cf7a';
      for (const [cx, cy, r] of [
        [W * 0.5, H * 0.36, 36],
        [W * 0.37, H * 0.44, 26],
        [W * 0.63, H * 0.44, 26],
        [W * 0.44, H * 0.28, 24],
        [W * 0.58, H * 0.29, 24],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe27d';
      ctx.beginPath();
      ctx.arc(W * 0.82, H * 0.22, 16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#b5e3ff');
      sky.addColorStop(1, '#eef9ff');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#c0e89c';
      ctx.beginPath();
      ctx.ellipse(W * 0.25, H * 0.96, 130, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a0db84';
      ctx.beginPath();
      ctx.ellipse(W * 0.78, H * 0.98, 130, 64, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      for (const [cx, cy, s] of [
        [78, 56, 1.0],
        [176, 74, 0.85],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 20 * s, 0, Math.PI * 2);
        ctx.arc(cx - 18 * s, cy + 5 * s, 15 * s, 0, Math.PI * 2);
        ctx.arc(cx + 18 * s, cy + 5 * s, 15 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function paintSkyDomeCanvas(canvas: CanvasLike | null, todId: TimeOfDayId): void {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !canvas) return;
  const W = canvas.width;
  const H = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, 0, H);

  if (todId === 'morning') {
    // Crisp Bluey Brisbane morning sky matching Town 3D exterior!
    grad.addColorStop(0.0, '#58aef8');
    grad.addColorStop(0.32, '#78c4ff');
    grad.addColorStop(0.45, '#a8dcff');
    grad.addColorStop(0.53, '#dff4ff');
    grad.addColorStop(0.62, '#bcd47c');
    grad.addColorStop(1.0, '#96ba6e');
  } else if (todId === 'noon') {
    grad.addColorStop(0.0, '#46a4f8');
    grad.addColorStop(0.32, '#6abaff');
    grad.addColorStop(0.45, '#9ad4ff');
    grad.addColorStop(0.54, '#d4efff');
    grad.addColorStop(0.62, '#b2ce76');
    grad.addColorStop(1.0, '#8fb26c');
  } else if (todId === 'afternoon') {
    grad.addColorStop(0.0, '#727db8');
    grad.addColorStop(0.28, '#d490a4');
    grad.addColorStop(0.47, '#f8b97c');
    grad.addColorStop(0.56, '#ffdfa8');
    grad.addColorStop(0.66, '#a5ba7a');
    grad.addColorStop(1.0, '#748a5b');
  } else {
    // night
    grad.addColorStop(0.0, '#182447');
    grad.addColorStop(0.36, '#273b6a');
    grad.addColorStop(0.52, '#3a5488');
    grad.addColorStop(0.65, '#2b4348');
    grad.addColorStop(1.0, '#1d3034');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (todId !== 'night') {
    ctx.fillStyle = todId === 'afternoon' ? 'rgba(255, 238, 218, 0.88)' : 'rgba(255, 255, 255, 0.94)';
    const clouds = [
      {x: W * 0.14, y: H * 0.43, s: 1.25},
      {x: W * 0.34, y: H * 0.45, s: 1.1},
      {x: W * 0.56, y: H * 0.41, s: 1.3},
      {x: W * 0.8, y: H * 0.44, s: 1.15},
    ];
    for (const c of clouds) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 28 * c.s, 0, Math.PI * 2);
      ctx.arc(c.x + 26 * c.s, c.y + 6 * c.s, 22 * c.s, 0, Math.PI * 2);
      ctx.arc(c.x - 24 * c.s, c.y + 7 * c.s, 21 * c.s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const hillColor =
    todId === 'night'
      ? '#263e52'
      : todId === 'afternoon'
        ? '#92a87e'
        : '#9ec4d8';
  ctx.fillStyle = hillColor;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.56);
  for (let x = 0; x <= W; x += 32) {
    const t = (x / W) * Math.PI * 6;
    const hy = H * 0.515 + Math.sin(t) * 14 + Math.cos(t * 2.1) * 7;
    ctx.lineTo(x, hy);
  }
  ctx.lineTo(W, H * 0.68);
  ctx.lineTo(0, H * 0.68);
  ctx.closePath();
  ctx.fill();

  if (todId === 'night') {
    const rand = mulberry32(3141);
    ctx.fillStyle = '#fff5cc';
    for (let i = 0; i < 140; i++) {
      const sx = rand() * W;
      const sy = rand() * H * 0.42;
      const sr = 1 + rand() * 2.2;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff2b6';
    ctx.beginPath();
    ctx.arc(W * 0.22, H * 0.24, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#273b6a';
    ctx.beginPath();
    ctx.arc(W * 0.22 + 9, H * 0.24 - 5, 19, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const sunX = todId === 'afternoon' ? W * 0.28 : W * 0.24;
    const sunY = todId === 'afternoon' ? H * 0.42 : H * 0.26;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 72);
    sunGrad.addColorStop(
      0,
      todId === 'afternoon' ? 'rgba(255, 234, 174, 0.95)' : 'rgba(255, 252, 228, 0.95)',
    );
    sunGrad.addColorStop(
      0.45,
      todId === 'afternoon' ? 'rgba(255, 186, 118, 0.45)' : 'rgba(255, 244, 198, 0.35)',
    );
    sunGrad.addColorStop(1, 'rgba(255, 244, 198, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
    ctx.fill();
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const S = 128;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Crisp Bluey cool-indigo/plum floor contact shadow matching Town 3D & all interior rooms
    const grad = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
    grad.addColorStop(0, 'rgba(64, 70, 122, 0.52)');
    grad.addColorStop(0.60, 'rgba(64, 70, 122, 0.30)');
    grad.addColorStop(0.84, 'rgba(64, 70, 122, 0.10)');
    grad.addColorStop(1, 'rgba(64, 70, 122, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
  }
  return makeCanvasTexture(canvas, {srgb: true});
}

function createTvScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 160;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#a6ddff');
    grad.addColorStop(0.68, '#e4f6ff');
    grad.addColorStop(1, '#b6e696');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#92d67a';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 1.02, W * 0.65, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe278';
    ctx.beginPath();
    ctx.arc(W * 0.78, H * 0.25, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(W * 0.28, H * 0.32, 16, 0, Math.PI * 2);
    ctx.arc(W * 0.35, H * 0.34, 13, 0, Math.PI * 2);
    ctx.arc(W * 0.21, H * 0.35, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

interface SharedStorybookTodUniforms {
  uTodTint: {value: THREE.Color};
  uTodWarmLamp: {value: number};
  uSunPoolStrength: {value: number};
  uLampWorldPos: {value: THREE.Vector3};
  uBingMode: {value: number};
}

/**
 * Creates a warm 2.5D-matched Bluey storybook cel-shaded ShaderMaterial (`toneMapped: false`).
 * Preserves the exact sunlit pastel colors of the 2.5D `living_stairs` illustration while adding
 * soft warm gouache directional shading, sunlit patio window light pools, and Time-of-Day response.
 */
function createStorybook3DMaterial(
  sharedTod: SharedStorybookTodUniforms,
  opts: {
    colorHex: number;
    map?: THREE.Texture | null;
    shadowTintHex?: number;
    flatness?: number;
    sunPool?: boolean;
    emissiveBoost?: number;
    side?: THREE.Side;
    opacity?: number;
    isOutdoor?: boolean;
  },
): THREE.ShaderMaterial {
  const map = opts.map ?? null;
  const repeat = map ? map.repeat.clone() : new THREE.Vector2(1, 1);
  const opacity = opts.opacity ?? 1.0;

  const flatVal = opts.flatness ?? 0.78;
  const emissiveVal = opts.emissiveBoost ?? 0.0;
  const defaultInkRim = emissiveVal < 0.1 && flatVal < 0.86 ? 0.24 : 0.0;

  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: {value: new THREE.Color(opts.colorHex)},
      uShadowTint: {value: new THREE.Color(opts.shadowTintHex ?? 0xe8c4a4)},
      uMap: {value: map},
      uHasMap: {value: map ? 1.0 : 0.0},
      uRepeat: {value: repeat},
      uSunDir: {value: new THREE.Vector3(-0.62, 0.72, -0.30).normalize()},
      uFlatness: {value: flatVal},
      uSunPool: {value: opts.sunPool ? 1.0 : 0.0},
      uEmissiveBoost: {value: emissiveVal},
      uIsOutdoor: {value: opts.isOutdoor ? 1.0 : 0.0},
      uInkRim: {value: defaultInkRim},
      uOpacity: {value: opacity},
      uTodTint: sharedTod.uTodTint,
      uTodWarmLamp: sharedTod.uTodWarmLamp,
      uSunPoolStrength: sharedTod.uSunPoolStrength,
      uLampWorldPos: sharedTod.uLampWorldPos,
      uBingMode: sharedTod.uBingMode,
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec3 viewN = normalize(normalMatrix * normal);
        vWorldNormal = normalize(viewN * mat3(viewMatrix));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uShadowTint;
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec2 uRepeat;
      uniform vec3 uSunDir;
      uniform float uFlatness;
      uniform float uSunPool;
      uniform float uEmissiveBoost;
      uniform float uIsOutdoor;
      uniform float uInkRim;
      uniform float uOpacity;
      uniform vec3 uTodTint;
      uniform float uTodWarmLamp;
      uniform float uSunPoolStrength;
      uniform vec3 uLampWorldPos;
      uniform float uBingMode;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float vnoise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, f.x);
        float nx10 = mix(n010, n110, f.x);
        float nx01 = mix(n001, n101, f.x);
        float nx11 = mix(n011, n111, f.x);
        float nxy0 = mix(nx00, nx10, f.y);
        float nxy1 = mix(nx01, nx11, f.y);
        return mix(nxy0, nxy1, f.z);
      }

      void main() {
        vec3 col = uBaseColor;
        if (uHasMap > 0.5) {
          col *= texture2D(uMap, vUv * uRepeat).rgb;
        }

        vec3 n = normalize(vWorldNormal);
        float camDist = length(cameraPosition - vWorldPos);
        vec3 shaded;

        if (uBingMode > 0.5) {
          // AUTHENTIC BING (BROWN BAG FILMS / CBEEBIES) 3D CGI SHADING & PALETTE
          // 1. Harmonize raw colors into Bing's cohesive warm earthy-pastel storybook palette
          vec3 bingCol = col;
          float colLuma = dot(bingCol, vec3(0.299, 0.587, 0.114));
          vec3 chromaVec = bingCol - vec3(colLuma);
          float chromaLen = length(chromaVec);
          float satScale = mix(0.95, 0.72, smoothstep(0.14, 0.42, chromaLen));
          bingCol = clamp(vec3(colLuma) + chromaVec * satScale, 0.0, 1.0);

          float yellowMask = smoothstep(0.06, 0.32, min(col.r, col.g) - col.b);
          bingCol = mix(bingCol, bingCol * vec3(0.97, 0.92, 0.85) + vec3(0.04, 0.035, 0.08), yellowMask * 0.48);
          float greenMask = smoothstep(0.04, 0.26, col.g - max(col.r, col.b) * 0.90);
          bingCol = mix(bingCol, bingCol * vec3(0.96, 0.95, 0.91) + vec3(0.045, 0.025, 0.02), greenMask * 0.44);
          float warmMask = smoothstep(0.08, 0.34, col.r - col.g);
          bingCol = mix(bingCol, bingCol * vec3(0.96, 0.95, 0.93) + vec3(0.015, 0.028, 0.032), warmMask * 0.28);
          bingCol = clamp(mix(bingCol, bingCol * vec3(1.01, 0.992, 0.962) + vec3(0.032, 0.028, 0.022), 0.58), 0.0, 1.0);

          vec3 bn = n;
          float softTone = (vnoise3(vWorldPos * 0.95) - 0.5) * 0.018 * (1.0 - clamp(uEmissiveBoost, 0.0, 0.9));
          bingCol = clamp(bingCol * (1.0 + softTone), 0.0, 1.0);

          // 2. Soft, diffused high-key window daylight (low-contrast, silky smooth gradient!)
          vec3 bingKeyDir = normalize(uSunDir + vec3(0.12, 0.16, 0.24));
          float bNdl = dot(bn, bingKeyDir);
          float halfLambert = bNdl * 0.5 + 0.5;
          float keyWrap = mix(halfLambert, smoothstep(-0.62, 0.92, bNdl), 0.52);
          vec3 fillDir = normalize(vec3(-bingKeyDir.x * 0.85, 0.45, -bingKeyDir.z * 0.85 + 0.25));
          float fillWrap = clamp(dot(bn, fillDir) * 0.5 + 0.5, 0.0, 1.0);
          float topSky = smoothstep(-0.15, 0.95, bn.y);
          float underMask = smoothstep(0.20, -0.78, bn.y);

          float depthStrength = uFlatness > 0.94 ? 0.34 : mix(0.56, 0.78, clamp((1.0 - uFlatness) * 2.2, 0.0, 1.0));
          vec3 bingShadowCol = bingCol * mix(uShadowTint * 0.82, vec3(0.68, 0.67, 0.75), 0.44);
          vec3 bingLitCol = bingCol * vec3(1.045, 1.028, 0.988) + vec3(0.014, 0.011, 0.006) * keyWrap;
          shaded = mix(bingShadowCol, bingLitCol, mix(1.0, keyWrap, depthStrength));

          shaded += bingCol * vec3(0.075, 0.095, 0.13) * fillWrap * (1.0 - keyWrap) * depthStrength * 0.55;
          shaded = mix(shaded, shaded * vec3(1.03, 1.02, 0.995) + vec3(0.014, 0.012, 0.008), topSky * depthStrength * 0.32);
          shaded = mix(shaded, shaded * vec3(0.76, 0.75, 0.82), underMask * depthStrength * 0.64);

          float verticalSurf = 1.0 - abs(bn.y);
          float baseAo = 1.0 - smoothstep(-0.92, 0.52, vWorldPos.y);
          shaded *= 1.0 - baseAo * verticalSurf * depthStrength * 0.22;
          if (uIsOutdoor < 0.5) {
            float ceilingAo = smoothstep(2.55, 3.65, vWorldPos.y);
            shaded *= 1.0 - ceilingAo * verticalSurf * 0.11;
          }

          // 3. Matte, soft-touch velvet Fresnel sheen & silky eggshell wood bloom
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float ndv = clamp(dot(bn, viewDir), 0.0, 1.0);
          float fresnel = pow(max(1.0 - ndv, 0.0001), 2.55);
          float sheenLight = smoothstep(-0.35, 0.75, bNdl) * 0.65 + 0.35;
          vec3 sheenColor = mix(bingCol * 0.65 + vec3(0.35), vec3(1.0, 0.96, 0.89), 0.48);
          shaded += sheenColor * fresnel * sheenLight * 0.18 * (1.0 - clamp(uEmissiveBoost, 0.0, 0.85));

          vec3 halfVec = normalize(bingKeyDir + viewDir);
          float specDot = clamp(dot(bn, halfVec), 0.0, 1.0);
          float gloss = clamp(1.0 - uFlatness * 0.78, 0.10, 0.50) * (1.0 - clamp(uEmissiveBoost, 0.0, 0.9));
          float safeSpec = max(specDot, 0.0001);
          float matteSatin = specDot > 0.001 ? pow(safeSpec, mix(8.0, 16.0, gloss)) * gloss * 0.13 : 0.0;
          shaded += vec3(1.0, 0.97, 0.91) * matteSatin;

          // 4. Creamy soft storybook highlight shoulder
          vec3 softShoulder = clamp((shaded / (shaded + vec3(0.22))) * 1.20, 0.0, 1.0);
          shaded = mix(shaded, softShoulder, 0.30);
        } else {
          // Authentic Bluey storybook gouache brushstrokes + cold-press watercolor paper grain (matches Town 3D!)
          vec3 strokeCoord = vWorldPos * vec3(1.26, 2.35, 1.26);
          float gouacheWash = vnoise3(strokeCoord) * 0.62 + vnoise3(strokeCoord * 2.45 + vec3(4.1, 1.7, 2.9)) * 0.38;
          float paperGrain = vnoise3(vWorldPos * 11.5) - 0.5;
          float texStrength = (uHasMap > 0.5 ? 0.56 : 1.0) * (1.0 - clamp(uEmissiveBoost, 0.0, 0.85));
          vec3 paintShift = mix(vec3(0.942, 0.960, 1.026), vec3(1.052, 1.032, 0.978), smoothstep(0.24, 0.76, gouacheWash));
          col *= mix(vec3(1.0), paintShift, 0.88 * texStrength);
          col += col * (paperGrain * 0.056 * texStrength);

          float ndl = dot(n, uSunDir);
          // Harmonized Bluey 3-band graphic cel-shading with hand-painted brushstroke terminator wobble!
          float rawStrength = clamp((1.0 - uFlatness) * 3.1, 0.0, 1.0);
          float shadeStrength = uFlatness > 0.94 ? 0.22 : mix(0.46, 0.86, rawStrength);
          float brushWobble = (gouacheWash - 0.5) * 0.095;
          float keyBand = smoothstep(-0.08, 0.08, ndl + brushWobble);
          float warmSpecBand = smoothstep(0.32, 0.49, ndl + brushWobble * 0.7);

          // Cohesive Bluey cool-periwinkle shadow richness blended cleanly with warm interior uShadowTint
          vec3 coolInteriorShadow = mix(uShadowTint * 0.78, vec3(0.54, 0.60, 0.84), 0.24);
          vec3 shadowCol = col * coolInteriorShadow;
          shaded = mix(shadowCol, col, mix(1.0, keyBand, shadeStrength));
          shaded += col * vec3(0.105, 0.088, 0.044) * warmSpecBand * shadeStrength;

          // Underside darkening (under sofa, stairs, shelves, tabletops) & upward sky-bounce lift
          float underMask = smoothstep(0.14, -0.66, n.y);
          shaded = mix(shaded, shaded * vec3(0.74, 0.78, 0.89), underMask * shadeStrength * 0.74);
          float topLift = smoothstep(0.40, 0.95, n.y);
          shaded = mix(shaded, shaded * vec3(1.055, 1.042, 1.005) + vec3(0.022, 0.018, 0.01), topLift * shadeStrength * 0.42);

          // Grounded floor-junction ambient occlusion + warm window-bounce rim & subtle colored ink contour rim
          float verticalSurf = 1.0 - abs(n.y);
          float baseAo = 1.0 - smoothstep(-0.85, 0.48, vWorldPos.y);
          shaded *= 1.0 - baseAo * verticalSurf * shadeStrength * 0.24;

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float ndv = clamp(dot(n, viewDir), 0.0, 1.0);
          float fresnel = pow(max(1.0 - ndv, 0.0001), 2.7);
          float rimMask = fresnel * smoothstep(-0.05, 0.52, ndl) * shadeStrength;
          shaded += vec3(0.22, 0.19, 0.12) * rimMask * 0.50;

          if (uInkRim > 0.01) {
            float contourBand = smoothstep(0.70, 0.88, 1.0 - ndv);
            float nearFade = 1.0 - smoothstep(10.0, 24.0, camDist);
            vec3 inkTint = col * vec3(0.48, 0.40, 0.42);
            shaded = mix(shaded, inkTint, contourBand * nearFade * uInkRim);
          }
        }

        // Warm sunlit window light patch on floor streaming from the North-Left French patio doors
        if (uSunPool > 0.5 && uSunPoolStrength > 0.01) {
          float inPatioBandX = smoothstep(-4.8, -3.5, vWorldPos.x) * (1.0 - smoothstep(-0.6, 0.8, vWorldPos.x));
          float inPatioBandZ = smoothstep(-4.8, -3.9, vWorldPos.z) * (1.0 - smoothstep(0.4, 2.2, vWorldPos.z));
          float pool = inPatioBandX * inPatioBandZ * uSunPoolStrength;
          vec3 poolLit = uBingMode > 0.5
            ? shaded * vec3(1.14, 1.08, 0.94)
            : shaded * vec3(1.08, 1.06, 0.96) + vec3(0.07, 0.055, 0.015);
          shaded = mix(shaded, poolLit, pool * (uBingMode > 0.5 ? 0.58 : 0.65));
        }

        // Apply Time-of-Day atmosphere tint
        vec3 lit = shaded * uTodTint;

        // Cozy warm indoor lamp glow during Sore / Malam
        if (uIsOutdoor < 0.5 && uTodWarmLamp > 0.001) {
          float dist = length(vWorldPos - uLampWorldPos);
          float falloff = exp(-dist * 0.20) * uTodWarmLamp;
          lit += shaded * vec3(1.05, 0.80, 0.48) * falloff;
        }

        // Self-illuminated lamps / TV screen glow
        if (uEmissiveBoost > 0.001) {
          lit = mix(lit, col * (1.0 + uEmissiveBoost * 0.35), clamp(uEmissiveBoost, 0.0, 1.0));
        }

        gl_FragColor = vec4(lit, uOpacity);
        #include <colorspace_fragment>
      }
    `,
    side: opts.side ?? THREE.FrontSide,
    transparent: opacity < 0.99,
    depthWrite: opacity >= 0.99,
    polygonOffset: opacity >= 0.99,
    polygonOffsetFactor: 1.25,
    polygonOffsetUnits: 1.25,
    toneMapped: false,
  });
}

/**
 * Builds the complete Full 3D Living Room & Backyard Garden (`living_stairs`),
 * color-matched and cel-shaded identically to Halo Stage's 2.5D Bluey aesthetic!
 */
export function buildFull3DLivingRoom(
  floorY: number,
  maxAnisotropy = 4,
): Full3DLivingRoomHandle {
  const bounds = computeFull3DLivingRoomBounds(floorY);
  const root = new THREE.Group();
  root.name = 'full3d_living_room';
  root.position.set(0, floorY, 0);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Shared live Time-of-Day uniforms referenced by all storybook 3D materials
  const sharedTod: SharedStorybookTodUniforms = {
    uTodTint: {value: new THREE.Color(0xffffff)},
    uTodWarmLamp: {value: 0.0},
    uSunPoolStrength: {value: 1.0},
    uLampWorldPos: {value: new THREE.Vector3(0, floorY + 2.8, 0)},
    uBingMode: {value: 0.0},
  };
  const outlineObjects: THREE.Object3D[] = [];

  // Tracked outline line materials so they harmonize cleanly with Time-of-Day
  const outlineLineMats: Array<{mat: THREE.LineBasicMaterial; baseColor: THREE.Color}> = [];
  const createInkLineMat = (hex: number, opacity = 0.72): THREE.LineBasicMaterial => {
    const baseColor = new THREE.Color(hex);
    const mat = trackMat(
      new THREE.LineBasicMaterial({
        color: baseColor.clone(),
        transparent: opacity < 0.99,
        opacity,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    outlineLineMats.push({mat, baseColor});
    return mat;
  };

  const woodInkLineMat = createInkLineMat(FULL3D_LIVING_25D_PALETTE.woodInk, 0.78);
  const trimInkLineMat = createInkLineMat(FULL3D_LIVING_25D_PALETTE.trimInk, 0.62);
  const sofaInkLineMat = createInkLineMat(FULL3D_LIVING_25D_PALETTE.sofaInk, 0.68);
  const leafInkLineMat = createInkLineMat(FULL3D_LIVING_25D_PALETTE.leafInk, 0.62);
  const fenceInkLineMat = createInkLineMat(FULL3D_LIVING_25D_PALETTE.gardenFenceInk, 0.45);

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    name?: string,
    inkMat?: THREE.LineBasicMaterial | null,
  ): THREE.Mesh => {
    const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (rotY !== 0) mesh.rotation.y = rotY;
    if (name) mesh.name = name;
    if (inkMat) {
      const edges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(geo, 26)), inkMat);
      edges.scale.setScalar(1.002);
      edges.renderOrder = 1;
      edges.userData.isStorybookOutline = true;
      outlineObjects.push(edges);
      mesh.add(edges);
    }
    parent.add(mesh);
    return mesh;
  };

  const addMeshWithOutline = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    inkHex: number,
    outlineScale = 1.032,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, mat);
    const outMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: inkHex,
        side: THREE.BackSide,
        polygonOffset: true,
        polygonOffsetFactor: 2.0,
        polygonOffsetUnits: 2.0,
        toneMapped: false,
      }),
    );
    const outBase = new THREE.Color(inkHex);
    // Keep organic BackSide outlines synced with Time-of-Day tint too
    outlineLineMats.push({
      mat: outMat as unknown as THREE.LineBasicMaterial,
      baseColor: outBase,
    });
    const hull = new THREE.Mesh(geo, outMat);
    hull.scale.setScalar(outlineScale);
    hull.userData.isStorybookOutline = true;
    outlineObjects.push(hull);
    mesh.add(hull);
    parent.add(mesh);
    return mesh;
  };

  // --- Procedural 2.5D-Matched Storybook Textures ---
  const floorTex = createHoneyOakFloorTexture(maxAnisotropy);
  const rugTex = createWovenRugTexture(maxAnisotropy);
  const wallTex = createUpperWallTexture(maxAnisotropy);
  const wainscotTex = createWainscotPlankTexture(maxAnisotropy);
  const oakTex = createOakWoodTexture(maxAnisotropy);
  const doorFaceTex = createArchedDoorFaceTexture(maxAnisotropy);
  const transomTex = createTransomGlassTexture(maxAnisotropy);
  const sofaTex = createSofaFabricTexture(maxAnisotropy);
  const grassTex = createGardenGrassTexture(maxAnisotropy);
  const artRainbowTex = createFramedArtTexture('rainbow', maxAnisotropy);
  const artTreeTex = createFramedArtTexture('tree', maxAnisotropy);
  const artCloudsTex = createFramedArtTexture('clouds', maxAnisotropy);
  const shadowTex = createContactShadowTexture();
  const tvScreenTex = createTvScreenTexture(maxAnisotropy);
  const skyCanvas = createProceduralCanvas(1024, 512);
  paintSkyDomeCanvas(skyCanvas, 'morning');
  const skyTex = makeCanvasTexture(skyCanvas, {srgb: true, repeatX: 1, repeatY: 1});
  skyTex.wrapS = THREE.ClampToEdgeWrapping;
  skyTex.wrapT = THREE.ClampToEdgeWrapping;

  [
    floorTex,
    rugTex,
    wallTex,
    wainscotTex,
    oakTex,
    doorFaceTex,
    transomTex,
    sofaTex,
    grassTex,
    artRainbowTex,
    artTreeTex,
    artCloudsTex,
    shadowTex,
    tvScreenTex,
    skyTex,
  ].forEach(trackTex);

  // --- 2.5D-Matched Storybook Cel Materials ---
  const floorMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: floorTex,
      shadowTintHex: 0xebc294,
      flatness: 0.90,
      sunPool: true,
    }),
  );
  const rugMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: rugTex,
      shadowTintHex: 0xeadac0,
      flatness: 0.92,
      sunPool: true,
    }),
  );
  const upperWallMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: wallTex,
      shadowTintHex: 0xf1e1c4,
      flatness: 0.90,
    }),
  );
  const wainscotMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: wainscotTex,
      shadowTintHex: 0xebb790,
      flatness: 0.88,
    }),
  );
  const stairWallMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.stairCreamWall,
      shadowTintHex: 0xe6d4b5,
      flatness: 0.84,
    }),
  );
  const oakMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: oakTex,
      shadowTintHex: 0xdca062,
      flatness: 0.74,
    }),
  );
  const oakLightMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffe9c8,
      map: oakTex,
      shadowTintHex: 0xe2ab70,
      flatness: 0.78,
    }),
  );
  const doorFaceMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: doorFaceTex,
      shadowTintHex: 0xdda264,
      flatness: 0.82,
    }),
  );
  const transomMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: transomTex,
      shadowTintHex: 0xb2d2df,
      flatness: 0.92,
    }),
  );
  const creamTrimMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.trimCream,
      shadowTintHex: 0xe9ddc8,
      flatness: 0.86,
    }),
  );
  const ceilingMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.ceiling,
      shadowTintHex: 0xead9bb,
      flatness: 0.92,
    }),
  );
  const brassMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xf4c76b,
      shadowTintHex: 0xc9933c,
      flatness: 0.65,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdcf4ff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const sofaMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: sofaTex,
      shadowTintHex: 0x7cb8a3,
      flatness: 0.74,
    }),
  );
  const pillowYellowMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.pillowYellow,
      shadowTintHex: 0xdfc068,
      flatness: 0.74,
    }),
  );
  const pillowCreamMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.pillowCream,
      shadowTintHex: 0xdfd0b8,
      flatness: 0.78,
    }),
  );
  const pillowPeachMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.pillowPeach,
      shadowTintHex: 0xd99272,
      flatness: 0.74,
    }),
  );
  const pillowSkyMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xa6d6f0,
      shadowTintHex: 0x82b4d1,
      flatness: 0.74,
    }),
  );
  const curtainMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xf9d3b0,
      shadowTintHex: 0xdfb18c,
      flatness: 0.76,
    }),
  );
  const terracottaMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.potTerracotta,
      shadowTintHex: 0xd3886c,
      flatness: 0.76,
    }),
  );
  const ceramicCreamMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xf7eee0,
      shadowTintHex: 0xdfd2be,
      flatness: 0.78,
    }),
  );
  const soilMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0x875f44,
      shadowTintHex: 0x6b4933,
      flatness: 0.85,
    }),
  );
  const leafMatA = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.leafLight,
      shadowTintHex: 0x76aa55,
      flatness: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  const leafMatB = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.leafMid,
      shadowTintHex: 0x669b49,
      flatness: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  const ceilingLampDiffuserMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xfff7df,
      shadowTintHex: 0xf0e0bc,
      flatness: 0.90,
      emissiveBoost: 0.25,
    }),
  );
  const floorLampShadeMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xfbe7be,
      shadowTintHex: 0xe3c794,
      flatness: 0.82,
      emissiveBoost: 0.18,
      side: THREE.DoubleSide,
    }),
  );
  const tvScreenMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: tvScreenTex,
      shadowTintHex: 0xdae8f2,
      flatness: 0.95,
      emissiveBoost: 0.22,
    }),
  );
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  const addContactShadow = (parent: THREE.Object3D, x: number, z: number, sx: number, sz: number) => {
    const disc = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(sx, sz)), contactShadowMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.006, z);
    parent.add(disc);
  };

  // =========================================================================
  // 1. FLOOR, RUG & CEILING ARCHITECTURE
  // =========================================================================
  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const halfW = bounds.halfW;
  const halfD = bounds.halfD;
  const wallT = 0.24;
  const wainscotH = 1.24;

  const shellGroup = new THREE.Group();
  shellGroup.name = 'room_architecture';
  root.add(shellGroup);

  // Hardwood Floor Slab (top surface flush at y = 0)
  addBox(shellGroup, W + 0.5, 0.16, D + 0.5, floorMat, 0, -0.08, 0, 0, 'hardwood_floor');

  // Woven Pastel Area Rug (+0.022m above floor to prevent Z-fighting)
  addBox(shellGroup, 4.9, 0.024, 3.55, rugMat, -0.1, 0.022, -0.35, 0, 'woven_area_rug');

  // Ceiling slab + clean cream crown molding + 3 warm honey-oak ceiling beams
  addBox(shellGroup, W + 0.5, 0.18, D + 0.5, ceilingMat, 0, H + 0.09, 0, 0, 'ceiling_slab');
  addBox(shellGroup, W, 0.12, 0.10, creamTrimMat, 0, H - 0.06, -halfD + 0.05, 0, undefined, trimInkLineMat);
  addBox(shellGroup, W, 0.12, 0.10, creamTrimMat, 0, H - 0.06, halfD - 0.05, 0, undefined, trimInkLineMat);
  addBox(shellGroup, 0.10, 0.12, D, creamTrimMat, -halfW + 0.05, H - 0.06, 0, 0, undefined, trimInkLineMat);
  addBox(shellGroup, 0.10, 0.12, D, creamTrimMat, halfW - 0.05, H - 0.06, 0, 0, undefined, trimInkLineMat);
  for (const bz of [-2.4, 0.0, 2.4]) {
    addBox(shellGroup, W - 0.2, 0.15, 0.18, oakMat, 0, H - 0.075, bz, 0, undefined, woodInkLineMat);
  }

  // Storybook Flush Ceiling Lamp
  const ceilingLampGroup = new THREE.Group();
  ceilingLampGroup.name = 'ceiling_lamp';
  ceilingLampGroup.position.set(0, H - 0.02, 0);
  const lampRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.56, 0.58, 0.07, 28)),
    brassMat,
  );
  lampRing.position.y = -0.04;
  ceilingLampGroup.add(lampRing);
  const lampDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.5, 24, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)),
    ceilingLampDiffuserMat,
  );
  lampDome.scale.set(1, 0.42, 1);
  lampDome.position.y = -0.06;
  ceilingLampGroup.add(lampDome);
  shellGroup.add(ceilingLampGroup);

  // Corner vertical storybook ink lines where walls meet (iconic Bluey architectural linework!)
  for (const [cx, cz] of [
    [-halfW + 0.015, -halfD + 0.015],
    [halfW - 0.015, -halfD + 0.015],
    [-halfW + 0.015, halfD - 0.015],
    [halfW - 0.015, halfD - 0.015],
  ]) {
    const cornerPts = [new THREE.Vector3(cx, 0, cz), new THREE.Vector3(cx, H, cz)];
    const cornerLine = new THREE.Line(
      trackGeo(new THREE.BufferGeometry().setFromPoints(cornerPts)),
      trimInkLineMat,
    );
    shellGroup.add(cornerLine);
  }

  // Helper to build a continuous solid wall section with upper buttercream + peach wainscot + dado rail + baseboard
  const addWallSegment = (
    parent: THREE.Object3D,
    axis: 'z' | 'x',
    fixedCoord: number,
    start: number,
    end: number,
    inwardSign: 1 | -1,
    yBottom = 0,
    yTop = H,
  ) => {
    const len = Math.abs(end - start);
    if (len < 0.02) return;
    const mid = (start + end) * 0.5;

    const place = (
      h: number,
      yCenter: number,
      mat: THREE.Material,
      extraInward = 0,
      thickness = wallT,
      ink?: THREE.LineBasicMaterial | null,
    ) => {
      if (axis === 'z') {
        addBox(parent, len, h, thickness, mat, mid, yCenter, fixedCoord + inwardSign * extraInward, 0, undefined, ink);
      } else {
        addBox(parent, thickness, h, len, mat, fixedCoord + inwardSign * extraInward, yCenter, mid, 0, undefined, ink);
      }
    };

    const lowerTop = Math.min(yTop, wainscotH);
    if (yBottom < lowerTop) {
      const lh = lowerTop - yBottom;
      place(lh, yBottom + lh * 0.5, wainscotMat);
      if (yBottom < 0.14) {
        place(0.13, 0.065, oakLightMat, wallT * 0.5 + 0.014, 0.032, woodInkLineMat);
      }
      if (lowerTop >= wainscotH - 0.01) {
        const dadoMat = trackMat(
          createStorybook3DMaterial(sharedTod, {
            colorHex: FULL3D_LIVING_25D_PALETTE.wainscotRail,
            shadowTintHex: 0xde9e70,
            flatness: 0.82,
          }),
        );
        place(0.085, wainscotH, dadoMat, wallT * 0.5 + 0.02, 0.052, woodInkLineMat);
      }
    }

    const upperBottom = Math.max(yBottom, wainscotH);
    if (yTop > upperBottom) {
      const uh = yTop - upperBottom;
      place(uh, upperBottom + uh * 0.5, upperWallMat);
    }
  };

  // =========================================================================
  // 2. NORTH WALL (z = -5.0): FRENCH PATIO DOUBLE DOORS + TWIN ARCHED DOORS
  // =========================================================================
  const northZ = -halfD - wallT * 0.5;
  const patioX0 = -4.55;
  const patioX1 = -2.05;
  const patioTop = 3.22;

  addWallSegment(shellGroup, 'z', northZ, -halfW - 0.15, patioX0, 1, 0, H);
  addWallSegment(shellGroup, 'z', northZ, patioX0, patioX1, 1, patioTop, H);
  addWallSegment(shellGroup, 'z', northZ, patioX1, halfW + 0.15, 1, 0, H);

  // 3D French Patio Double Glass Door Assembly
  const patioGroup = new THREE.Group();
  patioGroup.name = 'french_patio_doors';
  const patioCx = (patioX0 + patioX1) * 0.5;
  const patioW = patioX1 - patioX0;
  addBox(patioGroup, patioW + 0.18, 0.12, 0.30, creamTrimMat, patioCx, patioTop + 0.04, -halfD, 0, undefined, trimInkLineMat);
  addBox(patioGroup, 0.12, patioTop, 0.30, creamTrimMat, patioX0 + 0.04, patioTop * 0.5, -halfD, 0, undefined, trimInkLineMat);
  addBox(patioGroup, 0.12, patioTop, 0.30, creamTrimMat, patioX1 - 0.04, patioTop * 0.5, -halfD, 0, undefined, trimInkLineMat);
  addBox(patioGroup, patioW, 0.06, 0.32, oakMat, patioCx, 0.03, -halfD, 0, undefined, woodInkLineMat);

  const leafW = (patioW - 0.24) * 0.5;
  for (const side of [-1, 1]) {
    const lx = patioCx + side * (leafW * 0.5 + 0.02);
    addBox(patioGroup, 0.09, patioTop - 0.12, 0.09, creamTrimMat, lx - leafW * 0.5 + 0.045, patioTop * 0.5, -halfD - 0.02, 0, undefined, trimInkLineMat);
    addBox(patioGroup, 0.09, patioTop - 0.12, 0.09, creamTrimMat, lx + leafW * 0.5 - 0.045, patioTop * 0.5, -halfD - 0.02, 0, undefined, trimInkLineMat);
    addBox(patioGroup, leafW, 0.10, 0.09, creamTrimMat, lx, patioTop - 0.09, -halfD - 0.02, 0, undefined, trimInkLineMat);
    addBox(patioGroup, leafW, 0.22, 0.09, creamTrimMat, lx, 0.16, -halfD - 0.02, 0, undefined, trimInkLineMat);
    for (const my of [1.05, 1.92]) {
      addBox(patioGroup, leafW - 0.12, 0.042, 0.06, creamTrimMat, lx, my, -halfD - 0.02, 0, undefined, trimInkLineMat);
    }
    const pane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(leafW - 0.14, patioTop - 0.36)),
      glassMat,
    );
    pane.position.set(lx, patioTop * 0.5 + 0.06, -halfD - 0.02);
    patioGroup.add(pane);
    const handleX = patioCx + side * 0.10;
    addBox(patioGroup, 0.035, 0.20, 0.06, creamTrimMat, handleX, 1.24, -halfD + 0.06, 0, undefined, trimInkLineMat);
  }
  shellGroup.add(patioGroup);

  // Twin Iconic 3D Arched Honey-Oak Doors (matching `living_stairs_pastel_halo` exact design!)
  const buildArchedDoor = (centerX: number, name: string) => {
    const doorGroup = new THREE.Group();
    doorGroup.name = name;
    doorGroup.position.set(centerX, 0, -halfD + 0.01);

    const dw = 1.26;
    const rectH = 2.38;
    const archR = dw * 0.5;

    // Outer honey-oak door casing jambs
    addBox(doorGroup, 0.12, rectH, 0.14, oakMat, -archR - 0.04, rectH * 0.5, 0.04, 0, undefined, woodInkLineMat);
    addBox(doorGroup, 0.12, rectH, 0.14, oakMat, archR + 0.04, rectH * 0.5, 0.04, 0, undefined, woodInkLineMat);

    // Curved 3D arched top frame with warm cocoa outline
    const archGeo = trackGeo(new THREE.TorusGeometry(archR + 0.04, 0.066, 10, 26, Math.PI));
    const archTrim = addMeshWithOutline(doorGroup, archGeo, oakMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.028);
    archTrim.position.set(0, rectH, 0.05);

    // Glazed semicircular fanlight transom with subtle Bluey diagonal glass sheen
    const fanlight = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(archR - 0.015, 24, 0, Math.PI)),
      transomMat,
    );
    fanlight.position.set(0, rectH, 0.036);
    doorGroup.add(fanlight);
    addBox(doorGroup, dw + 0.06, 0.075, 0.10, oakMat, 0, rectH, 0.05, 0, undefined, woodInkLineMat);

    // Main honey-oak door slab with exact arched recessed panel illustration texture!
    const doorSlab = addBox(doorGroup, dw - 0.06, rectH - 0.04, 0.07, oakMat, 0, rectH * 0.5, 0.02, 0, undefined, woodInkLineMat);
    const frontFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(dw - 0.06, rectH - 0.04)),
      doorFaceMat,
    );
    frontFace.position.set(0, 0, 0.037);
    doorSlab.add(frontFace);

    // Brass doorknob + backplate with warm cocoa outline
    addBox(doorGroup, 0.08, 0.18, 0.024, brassMat, dw * 0.36, 1.12, 0.068, 0, undefined, woodInkLineMat);
    const knobGeo = trackGeo(new THREE.SphereGeometry(0.052, 16, 12));
    const knob = addMeshWithOutline(doorGroup, knobGeo, brassMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.12);
    knob.position.set(dw * 0.36, 1.12, 0.11);

    shellGroup.add(doorGroup);
  };

  buildArchedDoor(-0.95, 'arched_door_left');
  buildArchedDoor(0.95, 'arched_door_right');

  // =========================================================================
  // 3. EAST WALL (x = +5.0) + ICONIC 2.5D-MATCHED 3D STAIRCASE
  // =========================================================================
  const eastX = halfW + wallT * 0.5;
  addWallSegment(shellGroup, 'x', eastX, -halfD - 0.15, halfD + 0.15, -1, 0, H);

  const stairsGroup = new THREE.Group();
  stairsGroup.name = 'honey_oak_staircase';
  root.add(stairsGroup);

  const numSteps = 11;
  const stairW = 1.62;
  const stepRise = 0.24;
  const stepRun = 0.33;
  const stairCenterX = halfW - stairW * 0.5 - 0.04;
  const bottomStepZ = -0.62;

  for (let i = 0; i < numSteps; i++) {
    const topY = (i + 1) * stepRise;
    const stepZ = bottomStepZ - i * stepRun;
    // Iconic cream plaster side wall under stairs (matching `living_stairs_pastel_halo`!)
    addBox(stairsGroup, stairW - 0.04, topY - 0.04, stepRun, stairWallMat, stairCenterX, (topY - 0.04) * 0.5, stepZ, 0, undefined, trimInkLineMat);
    // Golden honey-oak step tread with crisp cocoa outline
    addBox(stairsGroup, stairW + 0.08, 0.065, stepRun + 0.06, oakMat, stairCenterX - 0.02, topY - 0.02, stepZ + 0.02, 0, undefined, woodInkLineMat);
  }

  // Upper landing balcony platform at top of stairs (North-East corner)
  const landingY = numSteps * stepRise;
  const landingZ0 = -halfD + 0.04;
  const landingZ1 = bottomStepZ - (numSteps - 1) * stepRun - stepRun * 0.5;
  const landingDepth = Math.max(0.95, landingZ1 - landingZ0);
  addBox(stairsGroup, stairW + 0.12, 0.16, landingDepth, oakMat, stairCenterX, landingY - 0.06, landingZ0 + landingDepth * 0.5, 0, undefined, woodInkLineMat);
  addBox(stairsGroup, stairW, landingY - 0.14, landingDepth, stairWallMat, stairCenterX, (landingY - 0.14) * 0.5, landingZ0 + landingDepth * 0.5, 0, undefined, trimInkLineMat);

  // Sloped honey-oak handrail, stringer, balusters & newel posts with crisp cocoa outlines
  const railX = stairCenterX - stairW * 0.5 + 0.04;
  const startRailPos = new THREE.Vector3(railX, stepRise + 0.88, bottomStepZ + 0.12);
  const endRailPos = new THREE.Vector3(railX, landingY + 0.90, landingZ1 + 0.02);
  const railVec = new THREE.Vector3().subVectors(endRailPos, startRailPos);
  const railLen = railVec.length();
  const railMid = new THREE.Vector3().addVectors(startRailPos, endRailPos).multiplyScalar(0.5);

  const railGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.09, railLen + 0.16));
  const railMesh = new THREE.Mesh(railGeo, oakMat);
  railMesh.position.copy(railMid);
  railMesh.lookAt(endRailPos);
  const railEdges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(railGeo, 26)), woodInkLineMat);
  railEdges.userData.isStorybookOutline = true;
  outlineObjects.push(railEdges);
  railMesh.add(railEdges);
  stairsGroup.add(railMesh);

  const strStart = new THREE.Vector3(railX, stepRise - 0.04, bottomStepZ + 0.12);
  const strEnd = new THREE.Vector3(railX, landingY - 0.04, landingZ1 + 0.02);
  const strGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.22, railLen + 0.12));
  const strMesh = new THREE.Mesh(strGeo, oakMat);
  strMesh.position.copy(strStart).add(strEnd).multiplyScalar(0.5);
  strMesh.lookAt(strEnd);
  const strEdges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(strGeo, 26)), woodInkLineMat);
  strEdges.userData.isStorybookOutline = true;
  outlineObjects.push(strEdges);
  strMesh.add(strEdges);
  stairsGroup.add(strMesh);

  const addNewelPost = (x: number, baseY: number, z: number, height: number) => {
    addBox(stairsGroup, 0.16, height, 0.16, stairWallMat, x, baseY + height * 0.5, z, 0, undefined, woodInkLineMat);
    addBox(stairsGroup, 0.21, 0.055, 0.21, oakMat, x, baseY + height + 0.028, z, 0, undefined, woodInkLineMat);
    const finGeo = trackGeo(new THREE.SphereGeometry(0.085, 16, 12));
    const finial = addMeshWithOutline(stairsGroup, finGeo, oakMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.09);
    finial.position.set(x, baseY + height + 0.108, z);
  };
  addNewelPost(railX, 0, bottomStepZ + 0.14, 1.12);
  addNewelPost(railX, landingY - 0.02, landingZ1, 0.94);

  for (let i = 1; i < numSteps; i++) {
    const t = i / numSteps;
    const bz = THREE.MathUtils.lerp(bottomStepZ + 0.05, landingZ1, t);
    const treadY = (i + 1) * stepRise;
    const railY = THREE.MathUtils.lerp(startRailPos.y, endRailPos.y, t);
    const bh = Math.max(0.45, railY - treadY);
    addBox(stairsGroup, 0.046, bh, 0.046, oakLightMat, railX, treadY + bh * 0.5, bz, 0, undefined, woodInkLineMat);
  }

  addBox(stairsGroup, 0.10, 0.09, landingDepth, oakMat, railX, landingY + 0.90, landingZ0 + landingDepth * 0.5, 0, undefined, woodInkLineMat);
  for (let b = 0; b < 4; b++) {
    const bz = landingZ0 + 0.18 + (b / 3) * Math.max(0.4, landingDepth - 0.36);
    addBox(stairsGroup, 0.046, 0.88, 0.046, oakLightMat, railX, landingY + 0.44, bz, 0, undefined, woodInkLineMat);
  }

  // Cozy Wall Sconce Lamp on East Wall
  const sconceGroup = new THREE.Group();
  sconceGroup.position.set(halfW - 0.08, 2.35, 1.85);
  addBox(sconceGroup, 0.06, 0.24, 0.14, brassMat, 0.03, 0, 0, 0, undefined, woodInkLineMat);
  const sconceShade = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 0.22, 16, 1, true)),
    floorLampShadeMat,
  );
  sconceShade.position.set(-0.14, 0.08, 0);
  sconceGroup.add(sconceShade);
  shellGroup.add(sconceGroup);

  // =========================================================================
  // 4. SOUTH WALL (z = +5.0): SUNLIT BAY WINDOW + CUSHIONED BENCH + TV CREDENZA
  // =========================================================================
  const southZ = halfD + wallT * 0.5;
  const bayX0 = -4.05;
  const bayX1 = -0.85;
  const bayY0 = 0.86;
  const bayY1 = 3.28;

  addWallSegment(shellGroup, 'z', southZ, -halfW - 0.15, bayX0, -1, 0, H);
  addWallSegment(shellGroup, 'z', southZ, bayX0, bayX1, -1, 0, bayY0);
  addWallSegment(shellGroup, 'z', southZ, bayX0, bayX1, -1, bayY1, H);
  addWallSegment(shellGroup, 'z', southZ, bayX1, halfW + 0.15, -1, 0, H);

  const southWinCx = (bayX0 + bayX1) * 0.5;
  const southWinW = bayX1 - bayX0;
  const southWinH = bayY1 - bayY0;
  const southWinCy = (bayY0 + bayY1) * 0.5;
  addBox(shellGroup, southWinW + 0.2, 0.12, 0.30, creamTrimMat, southWinCx, bayY1 + 0.04, halfD, 0, undefined, trimInkLineMat);
  addBox(shellGroup, southWinW + 0.28, 0.10, 0.36, oakMat, southWinCx, bayY0 - 0.02, halfD - 0.04, 0, undefined, woodInkLineMat);
  addBox(shellGroup, 0.12, southWinH, 0.30, creamTrimMat, bayX0 + 0.04, southWinCy, halfD, 0, undefined, trimInkLineMat);
  addBox(shellGroup, 0.12, southWinH, 0.30, creamTrimMat, bayX1 - 0.04, southWinCy, halfD, 0, undefined, trimInkLineMat);
  addBox(shellGroup, 0.06, southWinH - 0.1, 0.08, creamTrimMat, southWinCx - southWinW * 0.17, southWinCy, halfD, 0, undefined, trimInkLineMat);
  addBox(shellGroup, 0.06, southWinH - 0.1, 0.08, creamTrimMat, southWinCx + southWinW * 0.17, southWinCy, halfD, 0, undefined, trimInkLineMat);
  addBox(shellGroup, southWinW - 0.1, 0.055, 0.08, creamTrimMat, southWinCx, southWinCy + 0.15, halfD, 0, undefined, trimInkLineMat);
  const southPane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(southWinW - 0.16, southWinH - 0.14)),
    glassMat,
  );
  southPane.rotation.y = Math.PI;
  southPane.position.set(southWinCx, southWinCy, halfD);
  shellGroup.add(southPane);

  // Curtain rod + draped pastel peach curtains
  const rodGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, southWinW + 0.85, 12));
  const rod = addMeshWithOutline(shellGroup, rodGeo, oakMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.08);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(southWinCx, bayY1 + 0.24, halfD - 0.22);
  for (const side of [-1, 1]) {
    const cx = southWinCx + side * (southWinW * 0.5 + 0.12);
    for (let fold = -1; fold <= 1; fold++) {
      const drapeGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 2.75, 10));
      const drape = addMeshWithOutline(shellGroup, drapeGeo, curtainMat, FULL3D_LIVING_25D_PALETTE.wainscotInk, 1.04);
      drape.position.set(cx + fold * 0.11, bayY1 - 1.15, halfD - 0.20 + (fold === 0 ? -0.03 : 0));
    }
  }

  // Built-in Cushioned Reading Window Bench below South Window
  const benchGroup = new THREE.Group();
  benchGroup.name = 'south_window_bench';
  addBox(benchGroup, 3.25, 0.54, 0.72, oakLightMat, southWinCx, 0.27, halfD - 0.40, 0, undefined, woodInkLineMat);
  addBox(benchGroup, 3.30, 0.14, 0.76, pillowYellowMat, southWinCx, 0.60, halfD - 0.40, 0, undefined, woodInkLineMat);
  const benchPillow1 = addBox(benchGroup, 0.48, 0.42, 0.18, pillowPeachMat, southWinCx - 1.12, 0.86, halfD - 0.22, 0.28, undefined, woodInkLineMat);
  benchPillow1.rotation.x = -0.18;
  const benchPillow2 = addBox(benchGroup, 0.44, 0.38, 0.16, pillowSkyMat, southWinCx + 1.05, 0.84, halfD - 0.22, -0.32, undefined, sofaInkLineMat);
  benchPillow2.rotation.x = -0.16;
  root.add(benchGroup);

  // South-East 3D Honey-Oak TV Credenza, Retro Pastel TV & Floating Bookshelves
  const mediaGroup = new THREE.Group();
  mediaGroup.name = 'tv_credenza_zone';
  const tvCx = 2.05;
  const tvZ = halfD - 0.46;
  addBox(mediaGroup, 2.85, 0.56, 0.66, oakMat, tvCx, 0.54, tvZ, 0, undefined, woodInkLineMat);
  addBox(mediaGroup, 2.94, 0.06, 0.72, oakLightMat, tvCx, 0.84, tvZ, 0, undefined, woodInkLineMat);
  for (const lx of [-1.2, 1.2]) {
    for (const lz of [-0.22, 0.22]) {
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.026, 0.28, 10));
      const leg = addMeshWithOutline(mediaGroup, legGeo, oakMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.12);
      leg.position.set(tvCx + lx, 0.14, tvZ + lz);
    }
  }
  for (const dx of [-0.88, 0, 0.88]) {
    addBox(mediaGroup, 0.78, 0.44, 0.03, oakLightMat, tvCx + dx, 0.54, tvZ - 0.34, 0, undefined, woodInkLineMat);
    const pullGeo = trackGeo(new THREE.SphereGeometry(0.03, 10, 8));
    const pull = addMeshWithOutline(mediaGroup, pullGeo, brassMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.15);
    pull.position.set(tvCx + dx, 0.54, tvZ - 0.37);
  }
  const tvBodyMat = trackMat(
    createStorybook3DMaterial(sharedTod, {colorHex: 0x6f7c8a, shadowTintHex: 0x525d69, flatness: 0.74}),
  );
  const tvInkMat = createInkLineMat(0x454f5a, 0.78);
  addBox(mediaGroup, 1.48, 0.92, 0.18, tvBodyMat, tvCx, 1.42, tvZ + 0.02, 0, undefined, tvInkMat);
  addBox(mediaGroup, 0.48, 0.14, 0.16, tvBodyMat, tvCx, 0.94, tvZ + 0.02, 0, undefined, tvInkMat);
  addBox(mediaGroup, 0.82, 0.04, 0.34, tvBodyMat, tvCx, 0.88, tvZ + 0.02, 0, undefined, tvInkMat);
  const tvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.32, 0.78)), tvScreenMat);
  tvScreen.rotation.y = Math.PI;
  tvScreen.position.set(tvCx, 1.42, tvZ - 0.08);
  mediaGroup.add(tvScreen);

  const bookColors = [0xf4a08e, 0x8dceb9, 0xfbe08a, 0x9ccbf2, 0xdfaee8, 0xf6b97d];
  const bookMats = bookColors.map((hex) =>
    trackMat(createStorybook3DMaterial(sharedTod, {colorHex: hex, shadowTintHex: 0xd9b89e, flatness: 0.78})),
  );
  for (const [sy, sx] of [
    [2.52, tvCx - 0.55],
    [2.98, tvCx + 0.45],
  ]) {
    addBox(mediaGroup, 1.55, 0.07, 0.28, oakMat, sx, sy, halfD - 0.16, 0, undefined, woodInkLineMat);
    for (let b = 0; b < 6; b++) {
      const bh = 0.24 + (b % 3) * 0.05;
      addBox(
        mediaGroup,
        0.09,
        bh,
        0.21,
        bookMats[(b + Math.round(sy * 3)) % bookMats.length],
        sx - 0.56 + b * 0.14,
        sy + 0.035 + bh * 0.5,
        halfD - 0.16,
        0,
        undefined,
        woodInkLineMat,
      );
    }
  }
  root.add(mediaGroup);

  // =========================================================================
  // 5. WEST WALL (x = -5.0): SIDE GARDEN WINDOW + FRAMED GALLERY ART
  // =========================================================================
  const westX = -halfW - wallT * 0.5;
  const wWinZ0 = -2.65;
  const wWinZ1 = -0.65;
  const wWinY0 = 1.25;
  const wWinY1 = 3.15;

  addWallSegment(shellGroup, 'x', westX, -halfD - 0.15, wWinZ0, 1, 0, H);
  addWallSegment(shellGroup, 'x', westX, wWinZ0, wWinZ1, 1, 0, wWinY0);
  addWallSegment(shellGroup, 'x', westX, wWinZ0, wWinZ1, 1, wWinY1, H);
  addWallSegment(shellGroup, 'x', westX, wWinZ1, halfD + 0.15, 1, 0, H);

  const wWinCz = (wWinZ0 + wWinZ1) * 0.5;
  const wWinW = wWinZ1 - wWinZ0;
  const wWinH = wWinY1 - wWinY0;
  const wWinCy = (wWinY0 + wWinY1) * 0.5;
  addBox(shellGroup, 0.30, 0.12, wWinW + 0.18, creamTrimMat, -halfW, wWinY1 + 0.04, wWinCz, 0, undefined, trimInkLineMat);
  addBox(shellGroup, 0.36, 0.09, wWinW + 0.24, oakMat, -halfW + 0.04, wWinY0 - 0.02, wWinCz, 0, undefined, woodInkLineMat);
  addBox(shellGroup, 0.30, wWinH, 0.12, creamTrimMat, -halfW, wWinCy, wWinZ0 + 0.04, 0, undefined, trimInkLineMat);
  addBox(shellGroup, 0.30, wWinH, 0.12, creamTrimMat, -halfW, wWinCy, wWinZ1 - 0.04, 0, undefined, trimInkLineMat);
  addBox(shellGroup, 0.07, wWinH - 0.1, 0.055, creamTrimMat, -halfW, wWinCy, wWinCz, 0, undefined, trimInkLineMat);
  addBox(shellGroup, 0.07, 0.055, wWinW - 0.1, creamTrimMat, -halfW, wWinCy + 0.12, wWinCz, 0, undefined, trimInkLineMat);
  const westPane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(wWinW - 0.14, wWinH - 0.14)),
    glassMat,
  );
  westPane.rotation.y = Math.PI / 2;
  westPane.position.set(-halfW, wWinCy, wWinCz);
  shellGroup.add(westPane);

  const addFramedPainting = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    w: number,
    h: number,
    tex: THREE.CanvasTexture,
  ) => {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    fg.rotation.y = rotY;
    addBox(fg, w + 0.14, 0.07, 0.06, oakMat, 0, h * 0.5 + 0.035, 0.03, 0, undefined, woodInkLineMat);
    addBox(fg, w + 0.14, 0.07, 0.06, oakMat, 0, -h * 0.5 - 0.035, 0.03, 0, undefined, woodInkLineMat);
    addBox(fg, 0.07, h, 0.06, oakMat, -w * 0.5 - 0.035, 0, 0.03, 0, undefined, woodInkLineMat);
    addBox(fg, 0.07, h, 0.06, oakMat, w * 0.5 + 0.035, 0, 0.03, 0, undefined, woodInkLineMat);
    const artMat = trackMat(
      createStorybook3DMaterial(sharedTod, {colorHex: 0xffffff, map: tex, flatness: 0.94}),
    );
    const canvasMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), artMat);
    canvasMesh.position.z = 0.025;
    fg.add(canvasMesh);
    shellGroup.add(fg);
  };

  addFramedPainting(-halfW + 0.02, 2.32, 1.35, Math.PI / 2, 1.18, 0.88, artRainbowTex);
  addFramedPainting(-halfW + 0.02, 2.32, 3.05, Math.PI / 2, 0.95, 0.72, artTreeTex);
  addFramedPainting(halfW - 0.02, 2.35, 0.45, -Math.PI / 2, 1.05, 0.78, artCloudsTex);

  // =========================================================================
  // 6. MULTI-PART 3D LIVING ROOM FURNITURE (EXACT 2.5D BLUEY COLORS & INK!)
  // =========================================================================
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'living_room_furniture';
  root.add(furnitureGroup);

  // --- A. Plush Sage-Mint 3D Family Sofa (matching 2.5D #8dceb9 + #528876 ink!) ---
  const sofaGroup = new THREE.Group();
  sofaGroup.name = 'family_sofa_3d';
  sofaGroup.position.set(0.0, 0, -1.90);
  addBox(sofaGroup, 2.66, 0.24, 0.96, sofaMat, 0, 0.28, 0, 0, undefined, sofaInkLineMat);
  for (const lx of [-1.18, 1.18]) {
    for (const lz of [-0.36, 0.36]) {
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.028, 0.18, 10));
      const leg = addMeshWithOutline(sofaGroup, legGeo, oakMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.12);
      leg.position.set(lx, 0.09, lz);
    }
  }
  for (const cx of [-0.58, 0.58]) {
    addBox(sofaGroup, 1.14, 0.22, 0.84, sofaMat, cx, 0.50, 0.06, 0, undefined, sofaInkLineMat);
    const edgeGeo = trackGeo(new THREE.CylinderGeometry(0.106, 0.106, 1.12, 12));
    const edge = new THREE.Mesh(edgeGeo, sofaMat);
    edge.rotation.z = Math.PI / 2;
    edge.position.set(cx, 0.50, 0.47);
    sofaGroup.add(edge);
  }
  addBox(sofaGroup, 2.66, 0.74, 0.22, sofaMat, 0, 0.72, -0.40, 0, undefined, sofaInkLineMat);
  for (const cx of [-0.58, 0.58]) {
    const backCush = addBox(sofaGroup, 1.12, 0.56, 0.24, sofaMat, cx, 0.84, -0.24, 0, undefined, sofaInkLineMat);
    backCush.rotation.x = -0.14;
  }
  for (const side of [-1, 1]) {
    addBox(sofaGroup, 0.28, 0.52, 0.96, sofaMat, side * 1.24, 0.54, 0, 0, undefined, sofaInkLineMat);
    const armRollGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.96, 14));
    const armRoll = addMeshWithOutline(sofaGroup, armRollGeo, sofaMat, FULL3D_LIVING_25D_PALETTE.sofaInk, 1.03);
    armRoll.rotation.x = Math.PI / 2;
    armRoll.position.set(side * 1.24, 0.80, 0);
  }
  // Exact 2.5D butter-yellow (#fbe08a), cream (#f4ead8), & peach throw pillows
  const p1 = addBox(sofaGroup, 0.42, 0.38, 0.16, pillowYellowMat, -0.84, 0.78, -0.06, 0.34, undefined, woodInkLineMat);
  p1.rotation.z = 0.12;
  const p2 = addBox(sofaGroup, 0.40, 0.36, 0.15, pillowCreamMat, 0.86, 0.76, -0.05, -0.36, undefined, trimInkLineMat);
  p2.rotation.z = -0.10;
  const p3 = addBox(sofaGroup, 0.34, 0.32, 0.14, pillowPeachMat, 0.50, 0.73, -0.08, -0.14, undefined, woodInkLineMat);
  p3.rotation.x = -0.15;

  furnitureGroup.add(sofaGroup);
  addContactShadow(furnitureGroup, 0.0, -1.90, 3.0, 1.35);

  // --- B. Honey-Oak Coffee Table + Mini-Cactus + Stacked Storybooks ---
  const tableGroup = new THREE.Group();
  tableGroup.name = 'oak_coffee_table';
  tableGroup.position.set(-1.95, 0, -0.45);
  const tableTopMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.coffeeTable,
      shadowTintHex: 0xdca064,
      flatness: 0.76,
    }),
  );
  addBox(tableGroup, 1.28, 0.075, 0.82, tableTopMat, 0, 0.45, 0, 0, undefined, woodInkLineMat);
  addBox(tableGroup, 1.10, 0.04, 0.64, oakLightMat, 0, 0.18, 0, 0, undefined, woodInkLineMat);
  for (const lx of [-0.52, 0.52]) {
    for (const lz of [-0.30, 0.30]) {
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.024, 0.44, 10));
      const leg = addMeshWithOutline(tableGroup, legGeo, oakMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.12);
      leg.position.set(lx, 0.22, lz);
    }
  }
  const miniPotGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.072, 0.14, 14));
  const miniPot = addMeshWithOutline(tableGroup, miniPotGeo, terracottaMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.07);
  miniPot.position.set(-0.32, 0.555, -0.08);
  const cactusGeo = trackGeo(new THREE.SphereGeometry(0.085, 14, 12));
  const cactus = addMeshWithOutline(tableGroup, cactusGeo, leafMatA, FULL3D_LIVING_25D_PALETTE.leafInk, 1.08);
  cactus.scale.set(0.92, 1.25, 0.92);
  cactus.position.set(-0.32, 0.69, -0.08);
  const flowerGeo = trackGeo(new THREE.SphereGeometry(0.032, 10, 8));
  const cactusFlower = addMeshWithOutline(tableGroup, flowerGeo, pillowPeachMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.14);
  cactusFlower.position.set(-0.32, 0.80, -0.08);
  addBox(tableGroup, 0.34, 0.055, 0.24, bookMats[0], 0.24, 0.515, 0.06, 0.14, undefined, woodInkLineMat);
  addBox(tableGroup, 0.28, 0.048, 0.20, bookMats[2], 0.22, 0.566, 0.05, -0.12, undefined, woodInkLineMat);
  furnitureGroup.add(tableGroup);
  addContactShadow(furnitureGroup, -1.95, -0.45, 1.55, 1.05);

  // --- C. Cozy West-Wall Reading Armchair + Tripod Floor Lamp ---
  const chairGroup = new THREE.Group();
  chairGroup.name = 'reading_armchair';
  chairGroup.position.set(-3.90, 0, 1.40);
  chairGroup.rotation.y = Math.PI * 0.42;
  const chairMat = trackMat(
    createStorybook3DMaterial(sharedTod, {colorHex: 0xf7dfc2, shadowTintHex: 0xdec09e, flatness: 0.76}),
  );
  addBox(chairGroup, 0.96, 0.22, 0.88, chairMat, 0, 0.34, 0, 0, undefined, trimInkLineMat);
  addBox(chairGroup, 0.96, 0.62, 0.22, chairMat, 0, 0.72, -0.34, 0, undefined, trimInkLineMat);
  addBox(chairGroup, 0.18, 0.38, 0.84, chairMat, -0.44, 0.52, 0, 0, undefined, trimInkLineMat);
  addBox(chairGroup, 0.18, 0.38, 0.84, chairMat, 0.44, 0.52, 0, 0, undefined, trimInkLineMat);
  for (const lx of [-0.36, 0.36]) {
    for (const lz of [-0.32, 0.32]) {
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.022, 0.24, 10));
      const leg = addMeshWithOutline(chairGroup, legGeo, oakMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.12);
      leg.position.set(lx, 0.12, lz);
    }
  }
  const chairPillow = addBox(chairGroup, 0.38, 0.34, 0.14, pillowSkyMat, 0.05, 0.62, -0.14, -0.12, undefined, sofaInkLineMat);
  chairPillow.rotation.x = -0.16;
  furnitureGroup.add(chairGroup);
  addContactShadow(furnitureGroup, -3.90, 1.40, 1.25, 1.25);

  const floorLamp = new THREE.Group();
  floorLamp.name = 'tripod_floor_lamp';
  floorLamp.position.set(-4.22, 0, 2.75);
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3 + 0.3;
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 1.56, 8));
    const leg = addMeshWithOutline(floorLamp, legGeo, oakMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.12);
    leg.position.set(Math.cos(angle) * 0.16, 0.74, Math.sin(angle) * 0.16);
    leg.rotation.z = Math.cos(angle) * 0.16;
    leg.rotation.x = -Math.sin(angle) * 0.16;
  }
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.42, 20, 1, true)),
    floorLampShadeMat,
  );
  lampShade.position.y = 1.66;
  floorLamp.add(lampShade);
  const shadeTopTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.016, 8, 22)), oakMat);
  shadeTopTrim.rotation.x = Math.PI / 2;
  shadeTopTrim.position.y = 1.87;
  floorLamp.add(shadeTopTrim);
  const shadeBottomTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.34, 0.018, 8, 22)), oakMat);
  shadeBottomTrim.rotation.x = Math.PI / 2;
  shadeBottomTrim.position.y = 1.45;
  floorLamp.add(shadeBottomTrim);
  const lampBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 12, 10)), ceilingLampDiffuserMat);
  lampBulb.position.y = 1.62;
  floorLamp.add(lampBulb);
  furnitureGroup.add(floorLamp);
  addContactShadow(furnitureGroup, -4.22, 2.75, 0.72, 0.72);

  // --- D. Plush Round Floor Pouf / Ottoman ---
  const poufGroup = new THREE.Group();
  poufGroup.name = 'floor_pouf';
  poufGroup.position.set(2.30, 0, 0.60);
  const poufBodyGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.40, 0.34, 22));
  const poufBody = addMeshWithOutline(poufGroup, poufBodyGeo, pillowPeachMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.03);
  poufBody.position.y = 0.19;
  const poufTop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), pillowPeachMat);
  poufTop.scale.set(1, 0.25, 1);
  poufTop.position.y = 0.36;
  poufGroup.add(poufTop);
  furnitureGroup.add(poufGroup);
  addContactShadow(furnitureGroup, 2.30, 0.60, 0.92, 0.92);

  // --- E. Woven Toy Basket under the Stairs ---
  const basketGroup = new THREE.Group();
  basketGroup.name = 'toy_basket';
  basketGroup.position.set(2.75, 0, -2.55);
  const basketBodyGeo = trackGeo(new THREE.CylinderGeometry(0.30, 0.24, 0.38, 18));
  const basketBody = addMeshWithOutline(basketGroup, basketBodyGeo, oakLightMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.04);
  basketBody.position.y = 0.19;
  const toyBall1Geo = trackGeo(new THREE.SphereGeometry(0.11, 14, 12));
  const toyBall1 = addMeshWithOutline(basketGroup, toyBall1Geo, pillowYellowMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.08);
  toyBall1.position.set(-0.08, 0.40, 0.04);
  const toyBall2Geo = trackGeo(new THREE.SphereGeometry(0.10, 14, 12));
  const toyBall2 = addMeshWithOutline(basketGroup, toyBall2Geo, pillowSkyMat, FULL3D_LIVING_25D_PALETTE.sofaInk, 1.08);
  toyBall2.position.set(0.10, 0.39, -0.04);
  addBox(basketGroup, 0.12, 0.12, 0.12, pillowPeachMat, 0.0, 0.42, 0.09, 0.45, undefined, woodInkLineMat);
  furnitureGroup.add(basketGroup);

  // --- F. Iconic 2.5D-Matched Potted Monstera Plants ---
  const addPottedPlant = (
    x: number,
    z: number,
    scale: number,
    potMat: THREE.Material,
    seed: number,
    name: string,
  ) => {
    const pg = new THREE.Group();
    pg.name = name;
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);
    const rand = mulberry32(seed);

    const potGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.19, 0.42, 16));
    const pot = addMeshWithOutline(pg, potGeo, potMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.045);
    pot.position.y = 0.21;
    const rimGeo = trackGeo(new THREE.TorusGeometry(0.26, 0.032, 8, 18));
    const rim = addMeshWithOutline(pg, rimGeo, potMat, FULL3D_LIVING_25D_PALETTE.woodInk, 1.04);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.42;
    const soil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14)), soilMat);
    soil.position.y = 0.40;
    pg.add(soil);

    const leafCount = 13;
    for (let i = 0; i < leafCount; i++) {
      const ang = (i / leafCount) * Math.PI * 2 + rand() * 0.35;
      const stemH = 0.42 + rand() * 0.56;
      const tilt = 0.24 + rand() * 0.44;

      const stemGroup = new THREE.Group();
      stemGroup.position.set(0, 0.40, 0);
      stemGroup.rotation.y = ang;
      stemGroup.rotation.z = tilt;

      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.022, stemH, 6)), leafMatB);
      stem.position.y = stemH * 0.5;
      stemGroup.add(stem);

      const leafGeo = trackGeo(new THREE.SphereGeometry(0.20 + rand() * 0.06, 10, 8));
      const leaf = addMeshWithOutline(
        stemGroup,
        leafGeo,
        i % 2 === 0 ? leafMatA : leafMatB,
        FULL3D_LIVING_25D_PALETTE.leafInk,
        1.06,
      );
      leaf.scale.set(1.18, 0.32, 0.92);
      leaf.position.set(0.06, stemH + 0.02, 0);
      leaf.rotation.z = -0.48;
      // Add subtle center leaf vein line matching Bluey plant drawing
      const veinPts = [new THREE.Vector3(-0.14, 0.06, 0), new THREE.Vector3(0.16, 0.06, 0)];
      leaf.add(new THREE.Line(trackGeo(new THREE.BufferGeometry().setFromPoints(veinPts)), leafInkLineMat));
      pg.add(stemGroup);
    }

    furnitureGroup.add(pg);
    addContactShadow(furnitureGroup, x, z, 0.72 * scale, 0.72 * scale);
  };

  addPottedPlant(-1.82, -4.22, 1.18, terracottaMat, 1001, 'plant_patio_monstera');
  addPottedPlant(3.98, 0.28, 1.05, terracottaMat, 2002, 'plant_stairs_monstera');
  addPottedPlant(4.15, 3.85, 0.96, ceramicCreamMat, 3003, 'plant_south_corner');

  // =========================================================================
  // 7. TRUE 3D OUTDOOR BACKYARD GARDEN (EXACT DREAMY BLUEY PASTEL GARDEN!)
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'backyard_garden_3d';
  root.add(gardenGroup);

  const skyDomeMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(42, 32, 20)), skyDomeMat);
  skyDome.name = 'backyard_sky_dome';
  skyDome.position.set(0, 1.8, 0);
  gardenGroup.add(skyDome);

  const grassMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: 0xffffff,
      map: grassTex,
      shadowTintHex: 0xa6d884,
      flatness: 0.92,
      isOutdoor: true,
    }),
  );
  const lawn = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(38, 40)), grassMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.14, 0);
  gardenGroup.add(lawn);

  addBox(gardenGroup, 4.6, 0.14, 2.4, oakLightMat, -3.2, -0.09, -6.35, 0, 'outdoor_patio_deck', woodInkLineMat);

  const stoneMat = trackMat(
    createStorybook3DMaterial(sharedTod, {colorHex: 0xf4ead6, shadowTintHex: 0xdccdb4, flatness: 0.88, isOutdoor: true}),
  );
  for (let s = 0; s < 4; s++) {
    const stone = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.45, 0.06, 12)), stoneMat);
    stone.position.set(-3.2 + (s % 2 === 0 ? -0.18 : 0.18), -0.11, -8.1 - s * 1.15);
    gardenGroup.add(stone);
  }

  const fenceMat = trackMat(
    createStorybook3DMaterial(sharedTod, {
      colorHex: FULL3D_LIVING_25D_PALETTE.gardenFence,
      shadowTintHex: 0xe3e4cf,
      flatness: 0.90,
      isOutdoor: true,
    }),
  );
  const addFenceRun = (x0: number, z0: number, x1: number, z1: number, picketCount: number) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const midX = (x0 + x1) * 0.5;
    const midZ = (z0 + z1) * 0.5;
    for (const ry of [0.38, 1.02]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.09, len)), fenceMat);
      rail.position.set(midX, ry, midZ);
      rail.rotation.y = yaw;
      gardenGroup.add(rail);
    }
    const picketGeo = trackGeo(new THREE.BoxGeometry(0.06, 1.38, 0.14));
    const picketEdgeGeo = trackGeo(new THREE.EdgesGeometry(picketGeo, 28));
    for (let i = 0; i <= picketCount; i++) {
      const t = i / picketCount;
      const px = x0 + dx * t;
      const pz = z0 + dz * t;
      const picket = new THREE.Mesh(picketGeo, fenceMat);
      picket.position.set(px, 0.56, pz);
      picket.rotation.y = yaw;
      const picketEdges = new THREE.LineSegments(picketEdgeGeo, fenceInkLineMat);
      picketEdges.userData.isStorybookOutline = true;
      outlineObjects.push(picketEdges);
      picket.add(picketEdges);
      gardenGroup.add(picket);
    }
  };
  addFenceRun(-13.5, -13.2, 6.5, -13.2, 42);
  addFenceRun(-13.5, -13.2, -13.5, 13.2, 46);
  addFenceRun(-13.5, 13.2, 6.5, 13.2, 42);

  // Dreamy Pastel Bluey Brisbane Backyard Trees (olive-chartreuse, eucalyptus-teal & Jacaranda lilac!)
  const trunkMat = trackMat(
    createStorybook3DMaterial(sharedTod, {colorHex: 0x9c8896, shadowTintHex: 0x685a74, flatness: 0.62, isOutdoor: true}),
  );
  const canopyMats = [
    trackMat(createStorybook3DMaterial(sharedTod, {colorHex: 0xb8cf6e, shadowTintHex: 0x5a8c7a, flatness: 0.54, isOutdoor: true})),
    trackMat(createStorybook3DMaterial(sharedTod, {colorHex: 0x8cb36c, shadowTintHex: 0x46746c, flatness: 0.54, isOutdoor: true})),
    trackMat(createStorybook3DMaterial(sharedTod, {colorHex: 0x6c9c80, shadowTintHex: 0x3b6466, flatness: 0.54, isOutdoor: true})),
  ];
  const jacarandaCanopyMats = [
    trackMat(createStorybook3DMaterial(sharedTod, {colorHex: 0xc4b4f8, shadowTintHex: 0x7e6cc6, flatness: 0.54, isOutdoor: true})),
    trackMat(createStorybook3DMaterial(sharedTod, {colorHex: 0xa792ec, shadowTintHex: 0x6854b0, flatness: 0.54, isOutdoor: true})),
  ];

  const addBackyardTree = (x: number, z: number, scale: number, seed: number) => {
    const tg = new THREE.Group();
    tg.position.set(x, -0.14, z);
    tg.scale.setScalar(scale);
    const rand = mulberry32(seed);
    const isJacaranda = seed % 3 === 0;
    const matsPool = isJacaranda ? jacarandaCanopyMats : canopyMats;
    const outlineHex = isJacaranda ? 0x655298 : 0x496d64;

    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 2.8, 10));
    const trunk = addMeshWithOutline(tg, trunkGeo, trunkMat, 0x65576e, 1.03);
    trunk.position.y = 1.4;

    const puffs: [number, number, number, number][] = [
      [0, 3.25, 0, 1.38],
      [-0.95, 2.75, 0.28, 0.96],
      [0.98, 2.82, -0.22, 1.02],
      [0.18, 2.75, 0.92, 0.92],
      [-0.25, 2.85, -0.88, 0.94],
      [0.35, 3.95, 0.15, 0.88],
      [-0.55, 3.72, -0.25, 0.84],
    ];
    puffs.forEach(([px, py, pz, r], idx) => {
      const puffGeo = trackGeo(new THREE.SphereGeometry(r * (0.92 + rand() * 0.16), 14, 12));
      const puff = addMeshWithOutline(tg, puffGeo, matsPool[idx % matsPool.length], outlineHex, 1.025);
      puff.position.set(px, py, pz);
    });
    gardenGroup.add(tg);
  };

  addBackyardTree(-4.8, -10.4, 1.15, 701);
  addBackyardTree(-1.1, -11.6, 1.02, 702);
  addBackyardTree(-8.6, -8.2, 1.25, 703);
  addBackyardTree(-10.4, -2.4, 1.12, 704);
  addBackyardTree(-9.8, 2.8, 1.05, 705);
  addBackyardTree(-4.2, 10.6, 1.18, 706);
  addBackyardTree(-0.2, 11.4, 0.98, 707);
  addBackyardTree(3.6, -11.2, 1.08, 708);

  const flowerMats = [
    trackMat(createStorybook3DMaterial(sharedTod, {colorHex: 0xfff09c, flatness: 0.92, isOutdoor: true})),
    trackMat(createStorybook3DMaterial(sharedTod, {colorHex: 0xffc4be, flatness: 0.92, isOutdoor: true})),
    trackMat(createStorybook3DMaterial(sharedTod, {colorHex: 0xffffff, flatness: 0.94, isOutdoor: true})),
  ];
  const addFlowerBush = (x: number, z: number, scale: number, seed: number) => {
    const bg = new THREE.Group();
    bg.position.set(x, -0.14, z);
    bg.scale.setScalar(scale);
    const rand = mulberry32(seed);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const blobGeo = trackGeo(new THREE.SphereGeometry(0.46 + rand() * 0.18, 12, 10));
      const blob = addMeshWithOutline(bg, blobGeo, canopyMats[i % canopyMats.length], 0x79a86b, 1.03);
      blob.position.set(Math.cos(a) * 0.34, 0.36 + (i % 2) * 0.1, Math.sin(a) * 0.34);
    }
    for (let f = 0; f < 6; f++) {
      const fa = rand() * Math.PI * 2;
      const fr = 0.25 + rand() * 0.45;
      const bloom = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.09, 8, 6)),
        flowerMats[f % flowerMats.length],
      );
      bloom.position.set(Math.cos(fa) * fr, 0.62 + rand() * 0.24, Math.sin(fa) * fr);
      bg.add(bloom);
    }
    gardenGroup.add(bg);
  };

  addFlowerBush(-5.8, -7.8, 1.15, 811);
  addFlowerBush(-1.2, -8.5, 1.05, 812);
  addFlowerBush(-3.6, -11.5, 1.25, 813);
  addFlowerBush(-8.8, -1.6, 1.15, 814);
  addFlowerBush(-8.4, -4.4, 1.0, 815);
  addFlowerBush(-3.5, 8.8, 1.15, 816);
  addFlowerBush(-0.9, 8.6, 1.05, 817);

  const cloudMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.92, toneMapped: false}),
  );
  const addSkyCloud = (x: number, y: number, z: number, scale: number) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.scale.setScalar(scale);
    for (const [cx, cy, cz, r] of [
      [0, 0, 0, 1.2],
      [-1.1, -0.25, 0.1, 0.88],
      [1.15, -0.2, -0.1, 0.92],
      [0.45, 0.38, 0.15, 0.78],
    ]) {
      const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 12, 10)), cloudMat);
      puff.position.set(cx, cy, cz);
      cg.add(puff);
    }
    gardenGroup.add(cg);
  };
  addSkyCloud(-4.5, 7.2, -22, 1.5);
  addSkyCloud(5.8, 8.4, -24, 1.35);
  addSkyCloud(-22, 6.8, -4.0, 1.4);
  addSkyCloud(-3.2, 7.6, 22, 1.45);
  addSkyCloud(8.5, 8.0, 21, 1.2);

  // =========================================================================
  // 8. TIME-OF-DAY REACTIVITY & CLEAN DISPOSAL
  // =========================================================================
  let currentTod: TimeOfDayId = 'morning';

  const updateTimeOfDay = (todId: TimeOfDayId) => {
    if (todId !== currentTod) {
      currentTod = todId;
      paintSkyDomeCanvas(skyCanvas, todId);
      skyTex.needsUpdate = true;
    }

    if (todId === 'night') {
      sharedTod.uTodTint.value.setHex(0x6e7da8);
      sharedTod.uTodWarmLamp.value = 0.56;
      sharedTod.uSunPoolStrength.value = 0.0;
      (ceilingLampDiffuserMat.uniforms.uEmissiveBoost as {value: number}).value = 1.0;
      (floorLampShadeMat.uniforms.uEmissiveBoost as {value: number}).value = 0.92;
      (tvScreenMat.uniforms.uEmissiveBoost as {value: number}).value = 0.75;
      cloudMat.color.setHex(0x526a9c);
      cloudMat.opacity = 0.52;
      glassMat.color.setHex(0x6e8ec4);
      glassMat.opacity = 0.28;
    } else if (todId === 'afternoon') {
      sharedTod.uTodTint.value.setHex(0xffdfbf);
      sharedTod.uTodWarmLamp.value = 0.22;
      sharedTod.uSunPoolStrength.value = 0.85;
      (ceilingLampDiffuserMat.uniforms.uEmissiveBoost as {value: number}).value = 0.55;
      (floorLampShadeMat.uniforms.uEmissiveBoost as {value: number}).value = 0.45;
      (tvScreenMat.uniforms.uEmissiveBoost as {value: number}).value = 0.35;
      cloudMat.color.setHex(0xffd6b8);
      cloudMat.opacity = 0.88;
      glassMat.color.setHex(0xffe0c4);
      glassMat.opacity = 0.22;
    } else if (todId === 'noon') {
      sharedTod.uTodTint.value.setHex(0xffffff);
      sharedTod.uTodWarmLamp.value = 0.0;
      sharedTod.uSunPoolStrength.value = 0.95;
      (ceilingLampDiffuserMat.uniforms.uEmissiveBoost as {value: number}).value = 0.18;
      (floorLampShadeMat.uniforms.uEmissiveBoost as {value: number}).value = 0.12;
      (tvScreenMat.uniforms.uEmissiveBoost as {value: number}).value = 0.22;
      cloudMat.color.setHex(0xffffff);
      cloudMat.opacity = 0.94;
      glassMat.color.setHex(0xdff5ff);
      glassMat.opacity = 0.20;
    } else {
      // morning — 1:1 neutral tint matching 2.5D `living_stairs_pastel_halo`!
      sharedTod.uTodTint.value.setHex(0xffffff);
      sharedTod.uTodWarmLamp.value = 0.0;
      sharedTod.uSunPoolStrength.value = 1.0;
      (ceilingLampDiffuserMat.uniforms.uEmissiveBoost as {value: number}).value = 0.25;
      (floorLampShadeMat.uniforms.uEmissiveBoost as {value: number}).value = 0.18;
      (tvScreenMat.uniforms.uEmissiveBoost as {value: number}).value = 0.22;
      cloudMat.color.setHex(0xfffcf5);
      cloudMat.opacity = 0.92;
      glassMat.color.setHex(0xe2f6ff);
      glassMat.opacity = 0.20;
    }

    // Harmonize all warm ink outlines with the current Time-of-Day tint
    const tint = sharedTod.uTodTint.value;
    for (const item of outlineLineMats) {
      item.mat.color.copy(item.baseColor).multiply(tint);
    }
  };

  const setFloorY = (nextFloorY: number) => {
    root.position.y = nextFloorY;
    bounds.floorY = nextFloorY;
    bounds.ceilingY = nextFloorY + bounds.height;
    bounds.targetY = nextFloorY + 1.05;
    bounds.cameraY = nextFloorY + 1.48;
    sharedTod.uLampWorldPos.value.set(0, nextFloorY + 2.8, 0);
  };

  const setVisualStyle = (style: Full3DVisualStyle) => {
    const isBing = style === 'bing';
    sharedTod.uBingMode.value = isBing ? 1.0 : 0.0;
    for (const obj of outlineObjects) {
      obj.visible = !isBing;
    }
  };

  const dispose = () => {
    for (const geo of geometries) geo.dispose();
    for (const mat of materials) mat.dispose();
    for (const tex of textures) tex.dispose();
    geometries.length = 0;
    materials.length = 0;
    textures.length = 0;
    outlineLineMats.length = 0;
    outlineObjects.length = 0;
  };

  return {
    group: root,
    bounds,
    updateTimeOfDay,
    setVisualStyle,
    setFloorY,
    dispose,
  };
}
