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

/* ========================================================================== *
 * Kamar Naoki (`naoki_bedroom`) — Exact Palette Matched to Reference Plate
 * ========================================================================== */

export const FULL3D_NAOKI_BEDROOM_PALETTE = {
  wallCream: 0xf4e3c2,
  ceilingIvory: 0xfdf7ea,
  floorOak: 0xe6b680,
  giantDoorOak: 0xdca064,
  giantDoorRecess: 0xc98c50,
  doorKnobOak: 0xce8e4e,
  bedBlanketBlue: 0x6ea2d6,
  slidePink: 0xeb9e9a,
  slideBlue: 0x9cc6dc,
  kitchenMint: 0x9ed2a8,
  rugCream: 0xf4ecdc,
  woodInk: 0x8a5836,
} as const;

export function computeFull3DNaokiBedroomBounds(floorY: number): Full3DRoomBounds {
  const width = 10.6;
  const depth = 10.2;
  const height = 4.55;
  return {
    width,
    depth,
    height,
    halfW: width * 0.5,
    halfD: depth * 0.5,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 48,
    defaultRadius: 3.85,
    minDistance: 1.65,
    maxDistance: 4.35,
    targetY: floorY + 1.12,
    cameraY: floorY + 1.5,
  };
}

export function getFull3DNaokiBedroomFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'naoki_toddler_slide', minX: -2.25, maxX: -1.05, minZ: -4.25, maxZ: -2.75},
    {id: 'naoki_play_kitchen', minX: -1.58, maxX: -0.18, minZ: -5.0, maxZ: -4.05},
    {id: 'naoki_toy_shelf', minX: -0.08, maxX: 2.48, minZ: -5.0, maxZ: -4.05},
    {id: 'naoki_toddler_bed', minX: 2.55, maxX: 5.05, minZ: -3.75, maxZ: -1.55},
    {id: 'naoki_ball_pit', minX: -4.15, maxX: -2.42, minZ: -2.12, maxZ: -0.42},
    {id: 'naoki_beanbag', minX: -3.05, maxX: -1.78, minZ: -2.95, maxZ: -1.78},
    {id: 'naoki_blocks_castle', minX: -2.95, maxX: -1.65, minZ: 0.22, maxZ: 1.12},
    {id: 'naoki_wooden_train', minX: 1.22, maxX: 2.85, minZ: 0.56, maxZ: 1.56},
    {id: 'naoki_teepee_south', minX: -3.75, maxX: -1.55, minZ: 2.55, maxZ: 4.65},
    {id: 'naoki_art_table_south', minX: 0.55, maxX: 2.65, minZ: 2.75, maxZ: 4.35},
  ];
}

/* ========================================================================== *
 * Rich Procedural Textures (Oak Grain, Plaster, Knit, Polka-Dot, Woven, Rug)
 * ========================================================================== */

function createNaokiOakFloorTex(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(9801);
  const planks = ['#e6b882', '#ecc28f', '#dfac74', '#eec898', '#e3b47d'];
  if (ctx) {
    ctx.fillStyle = '#e6b882';
    ctx.fillRect(0, 0, W, H);
    const rows = 8;
    const rowH = H / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 118 + (r % 3) * 34;
      for (let c = -1; c < 4; c++) {
        const x = c * 170 + offset;
        ctx.fillStyle = planks[Math.floor(rand() * planks.length)];
        ctx.fillRect(x, y, 169, rowH - 1.6);
        // Subtle longitudinal oak grain waves
        for (let g = 0; g < 4; g++) {
          const gy = y + 8 + g * (rowH / 4.4) + rand() * 4;
          ctx.strokeStyle = `rgba(156, 102, 54, ${(0.09 + rand() * 0.1).toFixed(2)})`;
          ctx.lineWidth = 1.0 + rand() * 0.8;
          ctx.beginPath();
          ctx.moveTo(x + 4, gy);
          ctx.bezierCurveTo(
            x + 56,
            gy + (rand() - 0.5) * 4,
            x + 112,
            gy + (rand() - 0.5) * 4,
            x + 165,
            gy,
          );
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(148, 98, 52, 0.34)';
        ctx.fillRect(x + 168.2, y, 1.8, rowH);
      }
      ctx.fillStyle = 'rgba(148, 98, 52, 0.36)';
      ctx.fillRect(0, y + rowH - 1.6, W, 1.6);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.6, repeatY: 3.6, anisotropy});
}

function createOakWoodGrainTex(
  anisotropy: number,
  opts: {
    baseHex: string;
    grainHex: string;
    lightHex: string;
    seed: number;
    repeatX?: number;
    repeatY?: number;
    vertical?: boolean;
  },
): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(opts.seed);
  if (ctx) {
    ctx.fillStyle = opts.baseHex;
    ctx.fillRect(0, 0, S, S);
    // Warm subtle wood sheen bands
    for (let i = 0; i < 36; i++) {
      const pos = rand() * S;
      const w = 3 + rand() * 14;
      ctx.fillStyle = rand() > 0.5 ? opts.lightHex : opts.grainHex;
      ctx.globalAlpha = 0.08 + rand() * 0.1;
      if (opts.vertical) {
        ctx.fillRect(pos, 0, w, S);
      } else {
        ctx.fillRect(0, pos, S, w);
      }
    }
    // Delicate oak grain lines
    ctx.globalAlpha = 1;
    for (let i = 0; i < 42; i++) {
      const base = (i / 42) * S + (rand() - 0.5) * 4;
      ctx.strokeStyle = opts.grainHex;
      ctx.globalAlpha = 0.14 + rand() * 0.14;
      ctx.lineWidth = 0.8 + rand() * 1.1;
      ctx.beginPath();
      if (opts.vertical) {
        ctx.moveTo(base, 0);
        ctx.bezierCurveTo(
          base + (rand() - 0.5) * 5,
          S * 0.33,
          base + (rand() - 0.5) * 5,
          S * 0.66,
          base,
          S,
        );
      } else {
        ctx.moveTo(0, base);
        ctx.bezierCurveTo(
          S * 0.33,
          base + (rand() - 0.5) * 5,
          S * 0.66,
          base + (rand() - 0.5) * 5,
          S,
          base,
        );
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  return makeCanvasTexture(canvas, {
    srgb: true,
    repeatX: opts.repeatX ?? 1,
    repeatY: opts.repeatY ?? 1,
    anisotropy,
  });
}

function createWarmPlasterWallTex(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(9812);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#f7ebd1');
    grad.addColorStop(0.5, '#f4e3c2');
    grad.addColorStop(1, '#ecd6ae');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Soft warm plaster clouding
    for (let i = 0; i < 140; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const r = 18 + rand() * 44;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 250, 236, 0.045)' : 'rgba(186, 146, 94, 0.032)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createBlueKnitBlanketTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#6da1d4';
    ctx.fillRect(0, 0, S, S);
    const cols = 8;
    const colW = S / cols;
    for (let c = 0; c < cols; c++) {
      const cx = c * colW + colW * 0.5;
      // Vertical cable groove
      ctx.fillStyle = 'rgba(54, 92, 136, 0.24)';
      ctx.fillRect(c * colW, 0, 3, S);
      // Soft diagonal knit V-braids
      for (let y = -16; y < S + 16; y += 16) {
        ctx.strokeStyle = 'rgba(182, 214, 246, 0.44)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - colW * 0.34, y);
        ctx.lineTo(cx, y + 8);
        ctx.lineTo(cx + colW * 0.34, y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(66, 108, 156, 0.28)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cx - colW * 0.34, y + 5);
        ctx.lineTo(cx, y + 13);
        ctx.lineTo(cx + colW * 0.34, y + 5);
        ctx.stroke();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.4, repeatY: 2.2, anisotropy});
}

function createPolkaDotFabricTex(
  anisotropy: number,
  bgHex: string,
  dotHex: string,
  repeat = 2.2,
): THREE.CanvasTexture {
  const S = 128;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, S, S);
    // Subtle woven cotton crosshatch
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < S; i += 4) {
      ctx.fillRect(i, 0, 1, S);
      ctx.fillRect(0, i, S, 1);
    }
    ctx.fillStyle = dotHex;
    const pts = [
      [16, 16],
      [64, 16],
      [112, 16],
      [40, 48],
      [88, 48],
      [16, 80],
      [64, 80],
      [112, 80],
      [40, 112],
      [88, 112],
    ];
    for (const [x, y] of pts) {
      ctx.beginPath();
      ctx.arc(x, y, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: repeat, repeatY: repeat, anisotropy});
}

function createWovenBasketTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d4b486';
    ctx.fillRect(0, 0, S, S);
    const bandH = 16;
    for (let row = 0; row < S / bandH; row++) {
      const y = row * bandH;
      const g = ctx.createLinearGradient(0, y, 0, y + bandH);
      g.addColorStop(0, '#e2c79d');
      g.addColorStop(0.52, '#d2b082');
      g.addColorStop(1, '#b69062');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, S, bandH - 1.5);
      // Alternating diagonal braided rope hatches
      ctx.strokeStyle = 'rgba(136, 98, 56, 0.32)';
      ctx.lineWidth = 1.6;
      const dir = row % 2 === 0 ? 1 : -1;
      for (let x = -16; x < S + 16; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, y + 2);
        ctx.lineTo(x + dir * 7, y + bandH - 3);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(116, 82, 46, 0.36)';
      ctx.fillRect(0, y + bandH - 1.5, S, 1.5);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.5, repeatY: 1.5, anisotropy});
}

function createBeanbagLinenTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(9865);
  if (ctx) {
    ctx.fillStyle = '#e2d0b4';
    ctx.fillRect(0, 0, S, S);
    // Warm woven cotton-linen cross-weave
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,236,0.22)' : 'rgba(156,124,86,0.14)';
      ctx.fillRect(rand() * S, rand() * S, 3, 1.5);
    }
    // 6 vertical stitched fabric panel seams + soft ambient crease shading along seams
    const panels = 6;
    const pw = S / panels;
    for (let p = 0; p < panels; p++) {
      const x = p * pw;
      const g = ctx.createLinearGradient(x, 0, x + pw, 0);
      g.addColorStop(0, 'rgba(148, 114, 78, 0.24)');
      g.addColorStop(0.14, 'rgba(255, 250, 240, 0.08)');
      g.addColorStop(0.5, 'rgba(255, 250, 240, 0.14)');
      g.addColorStop(0.86, 'rgba(255, 250, 240, 0.06)');
      g.addColorStop(1, 'rgba(148, 114, 78, 0.24)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, pw, S);
      // Fine dashed top-stitching beside seam
      ctx.strokeStyle = 'rgba(136, 102, 68, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x + 2, 0);
      ctx.lineTo(x + 2, S);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Soft darkened top seated hollow crease gradient
    const seatGrad = ctx.createLinearGradient(0, S * 0.22, 0, S * 0.65);
    seatGrad.addColorStop(0, 'rgba(142, 108, 72, 0)');
    seatGrad.addColorStop(0.5, 'rgba(142, 108, 72, 0.20)');
    seatGrad.addColorStop(1, 'rgba(142, 108, 72, 0)');
    ctx.fillStyle = seatGrad;
    ctx.fillRect(0, S * 0.22, S, S * 0.43);
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createQuiltedBallPitTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#efe2cc';
    ctx.fillRect(0, 0, S, S);
    const ribs = 12;
    const ribW = S / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * ribW;
      const g = ctx.createLinearGradient(x, 0, x + ribW, 0);
      g.addColorStop(0, '#d8c6aa');
      g.addColorStop(0.24, '#f3e9d8');
      g.addColorStop(0.75, '#efe2cc');
      g.addColorStop(1, '#d3bfa2');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, ribW, S);
    }
    // Subtle cotton fabric grain
    ctx.fillStyle = 'rgba(162, 136, 102, 0.08)';
    for (let y = 0; y < S; y += 6) {
      ctx.fillRect(0, y, S, 1);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.0, repeatY: 1.0, anisotropy});
}

function createNaokiPlayRugTex(anisotropy: number): THREE.CanvasTexture {
  const W = 768;
  const H = 512;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(9844);
  if (ctx) {
    ctx.fillStyle = '#f4ecdc';
    ctx.fillRect(0, 0, W, H);
    // Cozy plush bouclé carpet micro-tufting texture
    for (let i = 0; i < 4200; i++) {
      const x = rand() * W;
      const y = rand() * H;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 252, 245, 0.35)' : 'rgba(196, 178, 150, 0.22)';
      ctx.fillRect(x, y, 2.2, 2.2);
    }
    // Soft woven rug binding border
    ctx.strokeStyle = '#dfd1b8';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = 'rgba(168, 146, 114, 0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    const drawCloud = (cx: number, cy: number, s: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(cx, cy, 22 * s, 0, Math.PI * 2);
      ctx.arc(cx - 20 * s, cy + 5 * s, 16 * s, 0, Math.PI * 2);
      ctx.arc(cx + 20 * s, cy + 6 * s, 17 * s, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawStar = (cx: number, cy: number, r: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.48;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    };

    const drawMiniRainbow = (cx: number, cy: number, s: number) => {
      const bands: Array<[number, string]> = [
        [28 * s, '#96bedb'],
        [20 * s, '#f2d074'],
        [12 * s, '#b8d1a6'],
      ];
      for (const [r, col] of bands) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 6.5 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI, 0);
        ctx.stroke();
      }
    };

    drawCloud(110, 95, 1.05, '#aecbe0');
    drawCloud(410, 130, 0.95, '#bcd5e6');
    drawCloud(655, 110, 1.1, '#aecbe0');
    drawCloud(150, 395, 1.0, '#f0d484');
    drawCloud(565, 365, 1.05, '#aecbe0');
    drawCloud(310, 275, 0.85, '#c4d8b2');

    drawStar(245, 92, 24, '#bdd4aa');
    drawStar(545, 86, 22, '#f0d484');
    drawStar(92, 245, 22, '#f0d484');
    drawStar(675, 255, 24, '#bdd4aa');
    drawStar(360, 425, 26, '#bdd4aa');
    drawStar(650, 420, 22, '#f0d484');

    drawMiniRainbow(245, 215, 0.95);
    drawMiniRainbow(475, 435, 1.05);
    drawMiniRainbow(540, 215, 0.85);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createStarDuvetTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fbf7ee';
    ctx.fillRect(0, 0, S, S);
    // Soft pale clouds + scattered tiny pastel stars
    ctx.fillStyle = 'rgba(182, 206, 226, 0.34)';
    for (const [cx, cy] of [
      [88, 74],
      [196, 152],
      [64, 212],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.arc(cx - 12, cy + 4, 10, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy + 4, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    const pts = [
      [38, 42, '#9abbd6'],
      [126, 36, '#d4c8a6'],
      [212, 62, '#9abbd6'],
      [78, 128, '#e8cf86'],
      [168, 136, '#9abbd6'],
      [44, 198, '#b6ccaa'],
      [136, 214, '#9abbd6'],
      [216, 198, '#e8cf86'],
    ] as const;
    for (const [cx, cy, col] of pts) {
      ctx.fillStyle = col;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 10 : 4.6;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.2, repeatY: 2.2, anisotropy});
}

function createRainbowWallArtTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fcf8ee';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#ece2ce';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, S - 20, S - 20);
    const arcs: Array<[number, string]> = [
      [78, '#f0a67e'],
      [62, '#f6d884'],
      [46, '#a8d2bc'],
      [30, '#8fb8d8'],
    ];
    for (const [r, c] of arcs) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(S * 0.5, S * 0.72, r, Math.PI, 0);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createKidsDrawingTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, S, S);
    // Cute kid's crayon rainbow, house & sun drawing
    ctx.fillStyle = '#f8d262';
    ctx.beginPath();
    ctx.arc(204, 52, 22, 0, Math.PI * 2);
    ctx.fill();
    for (const [r, c] of [
      [68, '#ee7c6a'],
      [56, '#f6cc5c'],
      [44, '#8ec686'],
      [32, '#78aad8'],
    ] as Array<[number, string]>) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(106, 152, r, Math.PI, 0);
      ctx.stroke();
    }
    ctx.fillStyle = '#92c47e';
    ctx.fillRect(0, 198, S, 58);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createNaokiBuntingTex(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = '#a88c6c';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(16, 18);
    ctx.quadraticCurveTo(W * 0.5, 68, W - 16, 18);
    ctx.stroke();
    const colors = ['#7ea8c4', '#f2d988', '#a2c29c', '#88b4cc', '#efc464', '#7ea8c4'];
    const step = (W - 72) / colors.length;
    for (let i = 0; i < colors.length; i++) {
      const t = (i + 0.5) / colors.length;
      const cx = 36 + step * (i + 0.5);
      const topY = 18 + Math.sin(t * Math.PI) * 26;
      ctx.fillStyle = colors[i];
      ctx.strokeStyle = 'rgba(130, 96, 66, 0.5)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(cx - 26, topY);
      ctx.lineTo(cx + 26, topY);
      ctx.lineTo(cx, topY + 60);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

/* ========================================================================== *
 * Organic 3D Geometry Sculptors (Beveled Shapes, Lathe Poufs/Beanbag, Curtains)
 * ========================================================================== */

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rad = Math.min(r, hw * 0.9, hh * 0.9);
  const s = new THREE.Shape();
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

function createBeveledRoundedBoxGeo(
  w: number,
  h: number,
  d: number,
  cornerR: number,
  bevel = 0.015,
): THREE.ExtrudeGeometry {
  const bw = Math.max(0.02, w - bevel * 2);
  const bh = Math.max(0.02, h - bevel * 2);
  const bd = Math.max(0.01, d - bevel * 2);
  const shape = createRoundedRectShape(bw, bh, cornerR);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: bd,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

function createTeardropBeanbagGeo(): THREE.BufferGeometry {
  // Natural cozy slouched teardrop beanbag silhouette with radial sewn-panel puffs & seated dip
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.42, 0.01),
    new THREE.Vector2(0.53, 0.09),
    new THREE.Vector2(0.54, 0.22),
    new THREE.Vector2(0.47, 0.36),
    new THREE.Vector2(0.35, 0.48),
    new THREE.Vector2(0.21, 0.56),
    new THREE.Vector2(0.08, 0.6),
    new THREE.Vector2(0.001, 0.61),
  ];
  const geo = new THREE.LatheGeometry(pts, 30);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    // 6 pronounced cozy sewn-canvas panel puffs around circumference
    const gather = 1 + Math.sin(angle * 6) * 0.052 * Math.sin((y / 0.61) * Math.PI);
    x *= gather;
    z *= gather;
    // Slouch crown gently back (-Z) and scoop a plush seated hollow on the front (+Z)
    z -= (y / 0.61) * 0.16;
    if (z > 0.02 && y > 0.12 && y < 0.52) {
      const seatFactor = Math.max(0, Math.min(1, (z - 0.02) / 0.44));
      y -= seatFactor * 0.125 * Math.sin(((y - 0.12) / 0.4) * Math.PI);
    }
    if (r < 0.005) {
      x = 0;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createTuftedPoufGeo(radius: number, height: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(radius * 0.84, 0.01),
    new THREE.Vector2(radius * 0.99, height * 0.28),
    new THREE.Vector2(radius, height * 0.54),
    new THREE.Vector2(radius * 0.92, height * 0.82),
    new THREE.Vector2(radius * 0.56, height * 0.99),
    new THREE.Vector2(radius * 0.2, height * 0.96),
    new THREE.Vector2(0.001, height * 0.88), // Center tufted dimple!
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const ripple = 1 + Math.sin(angle * 10) * 0.025 * Math.sin((y / height) * Math.PI);
    pos.setXYZ(i, x * ripple, y, z * ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPleatedCurtainGeo(width: number, height: number, pleats = 5): THREE.BufferGeometry {
  // Undulating sinusoidal linen ribbon extruded along Y for genuine draped fabric folds!
  const thickness = 0.036;
  const amp = 0.075;
  const steps = pleats * 10;
  const shape = new THREE.Shape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (t - 0.5) * width;
    const z = Math.sin(t * pleats * Math.PI * 2) * amp;
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const x = (t - 0.5) * width;
    const z = Math.sin(t * pleats * Math.PI * 2) * amp - thickness;
    shape.lineTo(x, z);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 4,
  });
  // Rotate so extrusion depth runs vertically along Y (0..height), pleats run along Z (window width)
  geo.rotateX(-Math.PI / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createPuffyCloudGeo(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw * 0.85, 0);
  s.quadraticCurveTo(-hw * 1.05, 0, -hw * 0.98, height * 0.34);
  s.quadraticCurveTo(-hw * 0.86, height * 0.68, -hw * 0.45, height * 0.64);
  s.quadraticCurveTo(-hw * 0.22, height * 1.08, hw * 0.16, height * 0.96);
  s.quadraticCurveTo(hw * 0.48, height * 0.88, hw * 0.54, height * 0.62);
  s.quadraticCurveTo(hw * 0.96, height * 0.6, hw * 0.98, height * 0.28);
  s.quadraticCurveTo(hw * 1.0, 0, hw * 0.8, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

function create5PointStarGeo(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r;
    if (i === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/* ========================================================================== *
 * FULL 3D KAMAR NAOKI (`naoki_bedroom`) — Giant Door + Sculpted Toy Wonderland
 * ========================================================================== */

export function buildFull3DNaokiBedroom(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DNaokiBedroomBounds(floorY);
  const P = FULL3D_NAOKI_BEDROOM_PALETTE;
  const ctx = createFull3DRoomContext(
    'full3d_naoki_bedroom',
    floorY,
    [-2.4, 3.8, -3.4, 2.2],
    [0, 3.6, -0.4],
  );

  // Warm sun direction streaming in from the East sunny window (+X)!
  const eastSunDir: [number, number, number] = [0.68, 0.58, 0.24];

  ctx.buildSkyAndBackyard({
    seed: 9802,
    fenceNorthZ: -10.5,
    fenceWestX: -10.0,
    treePositions: [
      {x: 8.2, z: -2.2, scale: 1.18},
      {x: 8.6, z: 1.2, scale: 1.12},
      {x: 8.4, z: -5.2, scale: 1.06},
      {x: -1.2, z: -9.5, scale: 1.05},
    ],
  });

  // Procedural rich tactile sRGB textures
  const floorTex = ctx.trackTex(createNaokiOakFloorTex(maxAnisotropy));
  const plasterTex = ctx.trackTex(createWarmPlasterWallTex(maxAnisotropy));
  const doorOakTex = ctx.trackTex(
    createOakWoodGrainTex(maxAnisotropy, {
      baseHex: '#dca064',
      grainHex: '#a46936',
      lightHex: '#f0be86',
      seed: 9811,
      repeatX: 1.2,
      repeatY: 1.6,
      vertical: true,
    }),
  );
  const doorRecessTex = ctx.trackTex(
    createOakWoodGrainTex(maxAnisotropy, {
      baseHex: '#cf9154',
      grainHex: '#9a602e',
      lightHex: '#e2aa72',
      seed: 9814,
      repeatX: 1.4,
      repeatY: 0.7,
      vertical: false,
    }),
  );
  const lightOakTex = ctx.trackTex(
    createOakWoodGrainTex(maxAnisotropy, {
      baseHex: '#e7bc86',
      grainHex: '#b4804a',
      lightHex: '#f5d2a4',
      seed: 9819,
      repeatX: 1.5,
      repeatY: 1.5,
      vertical: false,
    }),
  );
  const knitBlueTex = ctx.trackTex(createBlueKnitBlanketTex(maxAnisotropy));
  const polkaBlueTex = ctx.trackTex(createPolkaDotFabricTex(maxAnisotropy, '#749ec2', '#edf4fa', 2.2));
  const wovenBasketTex = ctx.trackTex(createWovenBasketTex(maxAnisotropy));
  const beanbagLinenTex = ctx.trackTex(createBeanbagLinenTex(maxAnisotropy));
  const quiltedPitTex = ctx.trackTex(createQuiltedBallPitTex(maxAnisotropy));
  const rugTex = ctx.trackTex(createNaokiPlayRugTex(maxAnisotropy));
  const duvetTex = ctx.trackTex(createStarDuvetTex(maxAnisotropy));
  const artTex = ctx.trackTex(createRainbowWallArtTex(maxAnisotropy));
  const drawingTex = ctx.trackTex(createKidsDrawingTex(maxAnisotropy));
  const buntingTex = ctx.trackTex(createNaokiBuntingTex(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(210, 240, 255, 0.18)'));

  // Warm, sculpted storybook materials (soft 3D form via 0.62–0.78 flatness + East window lighting)
  const wallMat = ctx.createCelMat({colorHex: 0xffffff, map: plasterTex, shadowTintHex: 0xdecbb0, flatness: 0.84, sunDir: eastSunDir});
  const ceilingMat = ctx.createCelMat({colorHex: P.ceilingIvory, shadowTintHex: 0xebe0cc, flatness: 0.88, sunDir: eastSunDir});
  const trimMat = ctx.createCelMat({colorHex: 0xfbf5e8, shadowTintHex: 0xe4d8c2, flatness: 0.78, sunDir: eastSunDir});
  const floorMat = ctx.createCelMat({colorHex: 0xffffff, map: floorTex, shadowTintHex: 0xd4a472, flatness: 0.84, sunPool: true, sunDir: eastSunDir});

  const doorOakMat = ctx.createCelMat({colorHex: 0xffffff, map: doorOakTex, shadowTintHex: 0xbe824c, flatness: 0.68, sunDir: eastSunDir});
  const doorRecessMat = ctx.createCelMat({colorHex: 0xffffff, map: doorRecessTex, shadowTintHex: 0xae723e, flatness: 0.7, sunDir: eastSunDir});
  const doorKnobMat = ctx.createCelMat({colorHex: P.doorKnobOak, shadowTintHex: 0xa66932, flatness: 0.58, sunDir: eastSunDir});
  const brassMat = ctx.createCelMat({colorHex: 0xd8b068, shadowTintHex: 0xa88040, flatness: 0.58, sunDir: eastSunDir});
  const lightOakMat = ctx.createCelMat({colorHex: 0xffffff, map: lightOakTex, shadowTintHex: 0xc89862, flatness: 0.72, sunDir: eastSunDir});
  const shelfBackMat = ctx.createCelMat({colorHex: 0xd6a670, shadowTintHex: 0xb68652, flatness: 0.74, sunDir: eastSunDir});

  const bedBlueKnitMat = ctx.createCelMat({colorHex: 0xffffff, map: knitBlueTex, shadowTintHex: 0x5280b4, flatness: 0.64, sunDir: eastSunDir});
  const polkaBlueMat = ctx.createCelMat({colorHex: 0xffffff, map: polkaBlueTex, shadowTintHex: 0x5e82a6, flatness: 0.66, sunDir: eastSunDir});
  const duvetMat = ctx.createCelMat({colorHex: 0xffffff, map: duvetTex, shadowTintHex: 0xdfd6c4, flatness: 0.76, sunDir: eastSunDir});
  const slidePinkMat = ctx.createCelMat({colorHex: P.slidePink, shadowTintHex: 0xc67470, flatness: 0.58, sunDir: eastSunDir});
  const slideBlueMat = ctx.createCelMat({colorHex: P.slideBlue, shadowTintHex: 0x6e9ab6, flatness: 0.56, sunDir: eastSunDir});
  const kitchenMintMat = ctx.createCelMat({colorHex: P.kitchenMint, shadowTintHex: 0x7ab286, flatness: 0.68, sunDir: eastSunDir});
  const creamFabricMat = ctx.createCelMat({colorHex: 0xede0c8, shadowTintHex: 0xcfbda0, flatness: 0.64, sunDir: eastSunDir});
  const beanbagCanvasMat = ctx.createCelMat({colorHex: 0xffffff, map: beanbagLinenTex, shadowTintHex: 0xc2aa88, flatness: 0.58, sunDir: eastSunDir});
  const quiltedPitMat = ctx.createCelMat({colorHex: 0xffffff, map: quiltedPitTex, shadowTintHex: 0xcfbda0, flatness: 0.68, sunDir: eastSunDir});
  const curtainLinenMat = ctx.createCelMat({colorHex: 0xeee0c8, shadowTintHex: 0xd0be9f, flatness: 0.64, side: THREE.DoubleSide, sunDir: eastSunDir});
  const sheerCurtainMat = ctx.createCelMat({colorHex: 0xfffcf6, shadowTintHex: 0xf2eadc, flatness: 0.88, opacity: 0.42, side: THREE.DoubleSide, sunDir: eastSunDir});
  const basketWovenMat = ctx.createCelMat({colorHex: 0xffffff, map: wovenBasketTex, shadowTintHex: 0xb4946a, flatness: 0.68, sunDir: eastSunDir});
  const metalMat = ctx.createCelMat({colorHex: 0xcfd8dc, shadowTintHex: 0x9aa6ac, flatness: 0.56, sunDir: eastSunDir});
  const darkMetalMat = ctx.createCelMat({colorHex: 0x52565c, shadowTintHex: 0x383c42, flatness: 0.7, sunDir: eastSunDir});

  // Rich tactile toy & plushie materials (lower flatness = fuller, rounder 3D sculpted shading!)
  const redToyMat = ctx.createCelMat({colorHex: 0xe66a58, shadowTintHex: 0xc24e3e, flatness: 0.64, sunDir: eastSunDir});
  const yellowToyMat = ctx.createCelMat({colorHex: 0xf4ca58, shadowTintHex: 0xd4a83c, flatness: 0.66, sunDir: eastSunDir});
  const blueToyMat = ctx.createCelMat({colorHex: 0x6a9ed2, shadowTintHex: 0x4c7eb0, flatness: 0.66, sunDir: eastSunDir});
  const greenToyMat = ctx.createCelMat({colorHex: 0x84ba76, shadowTintHex: 0x649a58, flatness: 0.66, sunDir: eastSunDir});
  const orangeToyMat = ctx.createCelMat({colorHex: 0xf09252, shadowTintHex: 0xcf7236, flatness: 0.66, sunDir: eastSunDir});
  const teddyBrownMat = ctx.createCelMat({colorHex: 0xc99360, shadowTintHex: 0xa47042, flatness: 0.62, sunDir: eastSunDir});
  const teddyMuzzleMat = ctx.createCelMat({colorHex: 0xe6caa2, shadowTintHex: 0xc6a87e, flatness: 0.68, sunDir: eastSunDir});
  const elephantGreyMat = ctx.createCelMat({colorHex: 0xb0b4ba, shadowTintHex: 0x8a909a, flatness: 0.62, sunDir: eastSunDir});
  const elephantPinkMat = ctx.createCelMat({colorHex: 0xeabbc0, shadowTintHex: 0xcf9aa0, flatness: 0.72, sunDir: eastSunDir});
  const sageCushionMat = ctx.createCelMat({colorHex: 0x9eb88a, shadowTintHex: 0x7e986c, flatness: 0.66, sunDir: eastSunDir});
  const dustyBlueMat = ctx.createCelMat({colorHex: 0x7ea2be, shadowTintHex: 0x5e829e, flatness: 0.66, sunDir: eastSunDir});
  const plantLeafMat = ctx.createCelMat({colorHex: 0x7cb262, shadowTintHex: 0x5c8e46, flatness: 0.68, sunDir: eastSunDir});
  const terracottaMat = ctx.createCelMat({colorHex: 0xd8966e, shadowTintHex: 0xb6744e, flatness: 0.68, sunDir: eastSunDir});
  const plushEyeMat = ctx.createCelMat({colorHex: 0x3b2a20, shadowTintHex: 0x261a14, flatness: 0.88, sunDir: eastSunDir});
  const eyeHighlightMat = ctx.createCelMat({colorHex: 0xffffff, flatness: 0.98, emissiveBoost: 0.4, sunDir: eastSunDir});
  const cheekBlushMat = ctx.createCelMat({colorHex: 0xf0a6a6, shadowTintHex: 0xdc8c8c, flatness: 0.8, sunDir: eastSunDir});

  const starLampMat = ctx.createCelMat({colorHex: 0xffeaa2, shadowTintHex: 0xe6c86e, flatness: 0.82, emissiveBoost: 0.56, sunDir: eastSunDir});
  ctx.registerEmissiveLampMat(starLampMat, 0.46, 0.98);
  const cloudLampMat = ctx.createCelMat({colorHex: 0xfffaf0, shadowTintHex: 0xeee4d2, flatness: 0.88, emissiveBoost: 0.34, sunDir: eastSunDir});
  ctx.registerEmissiveLampMat(cloudLampMat, 0.3, 0.92);

  const rugMat = ctx.createCelMat({colorHex: 0xffffff, map: rugTex, shadowTintHex: 0xe0d6c2, flatness: 0.86, sunPool: true, sunDir: eastSunDir});
  const artMat = ctx.createCelMat({colorHex: 0xffffff, map: artTex, flatness: 0.9});
  const drawingMat = ctx.createCelMat({colorHex: 0xffffff, map: drawingTex, flatness: 0.9});
  const buntingMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: buntingTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.66,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  const sunbeamMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe8b2,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  // Helper: subtle rounded beveled box (catches soft light along edges, uses delicate warm sepia ink)
  const addRoundedBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    cornerR: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex: number | null = null,
    inkOpacity = 0.34,
  ): THREE.Mesh => {
    const geo = ctx.trackGeo(createBeveledRoundedBoxGeo(w, h, d, cornerR, Math.min(0.016, cornerR * 0.45)));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (inkHex !== null) {
      ctx.addInkEdges(mesh, inkHex, 42, inkOpacity);
    }
    parent.add(mesh);
    return mesh;
  };

  // Helper: subtle soft-edged box (gentler ink than default 0.72 so wood looks crafted, not CAD)
  const addSoftBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex: number | null = P.woodInk,
    inkOpacity = 0.36,
  ): THREE.Mesh => {
    const mesh = ctx.addBox(parent, w, h, d, mat, x, y, z, null);
    if (inkHex !== null) {
      ctx.addInkEdges(mesh, inkHex, 28, inkOpacity);
    }
    return mesh;
  };

  const addPlushEye = (parent: THREE.Object3D, x: number, y: number, z: number, r = 0.023) => {
    ctx.addSphere(parent, r, plushEyeMat, x, y, z, null);
    ctx.addSphere(parent, r * 0.36, eyeHighlightMat, x + r * 0.32, y + r * 0.36, z + r * 0.76, null);
  };

  /* ------------------------------------------------------------------------ *
   * 0. ARCHITECTURE, SUNLIT PLASTER WALLS, RECESSED CEILING COVE & CLOUD LAMP
   * ------------------------------------------------------------------------ */
  const arch = new THREE.Group();
  arch.name = 'room_architecture';
  ctx.root.add(arch);

  const W = bounds.width;
  const D = bounds.depth;
  const H = bounds.height;
  const hw = bounds.halfW;
  const hd = bounds.halfD;

  const floor = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), floorMat);
  floor.name = 'hardwood_floor';
  floor.rotation.x = -Math.PI / 2;
  arch.add(floor);

  const ceiling = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(W, D)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  arch.add(ceiling);

  // Soft curved recessed ceiling tray molding (matches reference ceiling!)
  addSoftBox(arch, W - 0.9, 0.07, 0.14, trimMat, 0, H - 0.035, -hd + 0.56, 0xd8cab2, 0.28);
  addSoftBox(arch, W - 0.9, 0.07, 0.14, trimMat, 0, H - 0.035, hd - 0.56, 0xd8cab2, 0.28);
  addSoftBox(arch, 0.14, 0.07, D - 0.9, trimMat, -hw + 0.56, H - 0.035, 0, 0xd8cab2, 0.28);
  addSoftBox(arch, 0.14, 0.07, D - 0.9, trimMat, hw - 0.56, H - 0.035, 0, 0xd8cab2, 0.28);
  // Perimeter crown molding along all 4 walls
  addSoftBox(arch, W, 0.11, 0.08, trimMat, 0, H - 0.055, -hd + 0.04, 0xd4c4a8, 0.28);
  addSoftBox(arch, W, 0.11, 0.08, trimMat, 0, H - 0.055, hd - 0.04, 0xd4c4a8, 0.28);
  addSoftBox(arch, 0.08, 0.11, D, trimMat, -hw + 0.04, H - 0.055, 0, 0xd4c4a8, 0.28);
  addSoftBox(arch, 0.08, 0.11, D, trimMat, hw - 0.04, H - 0.055, 0, 0xd4c4a8, 0.28);

  // Sculpted Fluffy Multi-Lobe Cloud Ceiling Lamp (`naoki_cloud_ceiling_lamp`)
  const cLamp = new THREE.Group();
  cLamp.name = 'naoki_cloud_ceiling_lamp';
  cLamp.position.set(0, H - 0.08, -0.4);
  const cMount = ctx.addCyl(cLamp, 0.22, 0.24, 0.06, 16, trimMat, 0, 0.05, 0, null);
  cMount.name = 'cloud_lamp_base';
  for (const [cx, cz, cr, sx, sy, sz] of [
    [0, 0, 0.34, 1.32, 0.42, 1.1],
    [-0.36, 0.05, 0.25, 1.05, 0.4, 0.96],
    [0.36, -0.04, 0.25, 1.05, 0.4, 0.96],
    [0.08, 0.28, 0.23, 1.02, 0.38, 0.9],
    [-0.14, -0.25, 0.22, 1.02, 0.38, 0.9],
  ]) {
    ctx.addSphere(cLamp, cr, cloudLampMat, cx, 0, cz, null, [sx, sy, sz]);
  }
  ctx.root.add(cLamp);

  // North, West & South Warm Plaster Walls
  ctx.addBox(arch, W, H, 0.14, wallMat, 0, H * 0.5, -hd - 0.05, null);
  ctx.addBox(arch, 0.14, H, D, wallMat, -hw - 0.05, H * 0.5, 0, null);
  ctx.addBox(arch, W, H, 0.14, wallMat, 0, H * 0.5, hd + 0.05, null);

  // East Wall with REAL Open Tall Sunny Window Cut-Out (z: -3.2 .. +0.4, y: 1.15 .. 3.55)
  ctx.addBox(arch, 0.14, H, 1.9, wallMat, hw + 0.05, H * 0.5, -4.15, null);
  ctx.addBox(arch, 0.14, H, 4.7, wallMat, hw + 0.05, H * 0.5, 2.75, null);
  ctx.addBox(arch, 0.14, 1.15, 3.6, wallMat, hw + 0.05, 0.575, -1.4, null);
  ctx.addBox(arch, 0.14, H - 3.55, 3.6, wallMat, hw + 0.05, 3.55 + (H - 3.55) * 0.5, -1.4, null);

  // Stepped cream baseboards around all 4 walls
  addSoftBox(arch, W, 0.18, 0.05, trimMat, 0, 0.09, -hd + 0.025, 0xcab698, 0.28);
  addSoftBox(arch, W, 0.18, 0.05, trimMat, 0, 0.09, hd - 0.025, 0xcab698, 0.28);
  addSoftBox(arch, 0.05, 0.18, D, trimMat, -hw + 0.025, 0.09, 0, 0xcab698, 0.28);
  addSoftBox(arch, 0.05, 0.18, D, trimMat, hw - 0.025, 0.09, 0, 0xcab698, 0.28);

  /* ------------------------------------------------------------------------ *
   * 1. SIGNATURE GIANT 5-PANEL CRAFTSMAN OAK DOOR (`naoki_giant_door`)
   * ------------------------------------------------------------------------ */
  const giantDoor = new THREE.Group();
  giantDoor.name = 'naoki_giant_door';
  giantDoor.position.set(-3.45, 0, -hd + 0.05);
  ctx.root.add(giantDoor);

  // Outer stepped beveled oak architrave casing
  addRoundedBox(giantDoor, 0.25, 3.74, 0.22, 0.02, doorOakMat, -1.27, 1.87, 0.06, P.woodInk, 0.36);
  addRoundedBox(giantDoor, 0.25, 3.74, 0.22, 0.02, doorOakMat, 1.27, 1.87, 0.06, P.woodInk, 0.36);
  addRoundedBox(giantDoor, 2.8, 0.25, 0.24, 0.02, doorOakMat, 0, 3.69, 0.06, P.woodInk, 0.36);
  // Inner stepped bead molding inside jamb
  addSoftBox(giantDoor, 0.07, 3.58, 0.17, doorRecessMat, -1.13, 1.79, 0.08, P.woodInk, 0.32);
  addSoftBox(giantDoor, 0.07, 3.58, 0.17, doorRecessMat, 1.13, 1.79, 0.08, P.woodInk, 0.32);
  addSoftBox(giantDoor, 2.34, 0.07, 0.17, doorRecessMat, 0, 3.55, 0.08, P.woodInk, 0.32);
  // Main textured oak door slab
  addSoftBox(giantDoor, 2.22, 3.52, 0.12, doorOakMat, 0, 1.76, 0.03, P.woodInk, 0.34);

  // 5 deeply beveled horizontal Craftsman panels (exact match to photo!)
  for (const [py, ph] of [
    [3.12, 0.48],
    [2.48, 0.48],
    [1.84, 0.48],
    [1.2, 0.48],
    [0.54, 0.52],
  ]) {
    addSoftBox(giantDoor, 1.74, ph, 0.045, doorRecessMat, 0, py, 0.085, P.woodInk, 0.32);
    addRoundedBox(giantDoor, 1.56, ph - 0.11, 0.045, 0.015, doorOakMat, 0, py, 0.105, P.woodInk, 0.28);
  }

  // 3 sculpted brass barrel hinges on left stile
  for (const hy of [0.64, 1.84, 3.04]) {
    ctx.addCyl(giantDoor, 0.032, 0.032, 0.19, 12, brassMat, -1.1, hy, 0.145, null);
    ctx.addSphere(giantDoor, 0.036, brassMat, -1.1, hy + 0.1, 0.145, null);
    ctx.addSphere(giantDoor, 0.036, brassMat, -1.1, hy - 0.1, 0.145, null);
  }

  // Iconic CHUNKY Lathe-Turned Oversized Wooden Doorknob!
  const knobProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.11, 0.032),
    new THREE.Vector2(0.068, 0.048),
    new THREE.Vector2(0.056, 0.115),
    new THREE.Vector2(0.125, 0.145),
    new THREE.Vector2(0.155, 0.215),
    new THREE.Vector2(0.142, 0.285),
    new THREE.Vector2(0.085, 0.325),
    new THREE.Vector2(0.001, 0.335),
  ];
  const knobGeo = ctx.trackGeo(new THREE.LatheGeometry(knobProfile, 24));
  const knobMesh = new THREE.Mesh(knobGeo, doorKnobMat);
  knobMesh.rotation.x = Math.PI / 2;
  knobMesh.position.set(0.95, 1.56, 0.09);
  giantDoor.add(knobMesh);

  // Subtle diagonal warm sunlight band falling from East window onto lower half of giant door
  const doorSunShape = new THREE.Shape();
  doorSunShape.moveTo(-1.05, 0.12);
  doorSunShape.lineTo(1.08, 0.12);
  doorSunShape.lineTo(1.08, 1.95);
  doorSunShape.lineTo(-1.05, 0.92);
  doorSunShape.closePath();
  const doorSun = new THREE.Mesh(ctx.trackGeo(new THREE.ShapeGeometry(doorSunShape)), sunbeamMat);
  doorSun.position.set(0, 0, 0.138);
  giantDoor.add(doorSun);

  // Small framed rainbow art on the far-left West wall beside the giant door
  const miniArt = new THREE.Group();
  miniArt.name = 'naoki_rainbow_art';
  miniArt.position.set(-hw + 0.06, 2.25, -3.55);
  miniArt.rotation.y = Math.PI / 2;
  addRoundedBox(miniArt, 0.92, 0.98, 0.07, 0.025, lightOakMat, 0, 0, 0, P.woodInk, 0.36);
  const miniArtFace = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.76, 0.82)), artMat);
  miniArtFace.position.z = 0.04;
  miniArt.add(miniArtFace);
  ctx.root.add(miniArt);

  /* ------------------------------------------------------------------------ *
   * 2. SCULPTED S-CURVE INDOOR TODDLER SLIDE (`naoki_toddler_slide`)
   * ------------------------------------------------------------------------ */
  const slide = new THREE.Group();
  slide.name = 'naoki_toddler_slide';
  slide.position.set(-1.62, 0, -3.52);
  slide.rotation.y = 0.64;
  ctx.root.add(slide);
  ctx.addSoftShadowDisc(slide, 0, 0.12, 0.65, 0.82);

  // Sculpted molded pastel-pink S-curved side rail panels (ExtrudeGeometry)
  const sidePanelShape = new THREE.Shape();
  sidePanelShape.moveTo(-0.56, 0);
  sidePanelShape.lineTo(-0.4, 0);
  sidePanelShape.lineTo(-0.24, 0.66);
  sidePanelShape.quadraticCurveTo(0.28, 0.42, 0.72, 0.14);
  sidePanelShape.quadraticCurveTo(0.84, 0.06, 0.82, 0);
  sidePanelShape.lineTo(0.92, 0);
  sidePanelShape.quadraticCurveTo(0.94, 0.16, 0.76, 0.28);
  sidePanelShape.quadraticCurveTo(0.32, 0.58, -0.08, 0.98);
  sidePanelShape.quadraticCurveTo(-0.24, 1.14, -0.38, 1.02);
  sidePanelShape.quadraticCurveTo(-0.48, 0.92, -0.56, 0);
  sidePanelShape.closePath();

  const sidePanelGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(sidePanelShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 14,
    }),
  );
  sidePanelGeo.rotateY(-Math.PI / 2);
  for (const sx of [-0.31, 0.31]) {
    const pMesh = new THREE.Mesh(sidePanelGeo, slidePinkMat);
    pMesh.position.set(sx + 0.032, 0.014, 0);
    ctx.addInkEdges(pMesh, 0xba6e6a, 44, 0.28);
    slide.add(pMesh);
  }
  // 3 rounded non-slip pink ladder steps
  for (const [sy, sz] of [
    [0.24, -0.44],
    [0.5, -0.38],
    [0.76, -0.31],
  ]) {
    addRoundedBox(slide, 0.56, 0.065, 0.16, 0.022, slidePinkMat, 0, sy, sz, 0xb86e6a, 0.3);
  }

  // Smooth S-curved pastel sky-blue slide chute (ExtrudeGeometry)
  const chuteShape = new THREE.Shape();
  chuteShape.moveTo(-0.26, 0.92);
  chuteShape.quadraticCurveTo(-0.08, 0.9, 0.12, 0.66);
  chuteShape.quadraticCurveTo(0.42, 0.3, 0.72, 0.15);
  chuteShape.quadraticCurveTo(0.88, 0.08, 0.98, 0.07);
  chuteShape.lineTo(0.98, 0.01);
  chuteShape.quadraticCurveTo(0.84, 0.01, 0.68, 0.08);
  chuteShape.quadraticCurveTo(0.36, 0.23, 0.06, 0.59);
  chuteShape.quadraticCurveTo(-0.14, 0.82, -0.28, 0.84);
  chuteShape.closePath();

  const chuteGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(chuteShape, {
      depth: 0.52,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 16,
    }),
  );
  chuteGeo.rotateY(-Math.PI / 2);
  const chuteMesh = new THREE.Mesh(chuteGeo, slideBlueMat);
  chuteMesh.position.set(0.26, 0.012, 0);
  slide.add(chuteMesh);

  // Soft curved sky-blue raised edge rails along chute
  const chuteRimGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(chuteShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 16,
    }),
  );
  chuteRimGeo.rotateY(-Math.PI / 2);
  for (const rx of [-0.25, 0.25]) {
    const rim = new THREE.Mesh(chuteRimGeo, slideBlueMat);
    rim.position.set(rx + 0.022, 0.085, 0);
    slide.add(rim);
  }

  /* ------------------------------------------------------------------------ *
   * 3. DETAILED SCANDINAVIAN WOODEN PLAY KITCHEN (`naoki_play_kitchen`)
   * ------------------------------------------------------------------------ */
  const kitchen = new THREE.Group();
  kitchen.name = 'naoki_play_kitchen';
  kitchen.position.set(-0.88, 0, -4.56);
  ctx.root.add(kitchen);
  ctx.addSoftShadowDisc(kitchen, 0, 0, 0.74, 0.46);

  // Oak base carcass with toe kick & rounded cream countertop
  addSoftBox(kitchen, 1.18, 0.08, 0.54, shelfBackMat, 0, 0.04, -0.02, P.woodInk, 0.34);
  addSoftBox(kitchen, 1.24, 0.74, 0.6, lightOakMat, 0, 0.45, 0, P.woodInk, 0.34);
  addRoundedBox(kitchen, 1.32, 0.075, 0.67, 0.024, trimMat, 0, 0.85, 0.01, 0xcab698, 0.32);

  // Sage-mint framed oven door with clear tinted window + interior oven rack + oak handle
  addRoundedBox(kitchen, 0.54, 0.5, 0.045, 0.02, kitchenMintMat, -0.28, 0.37, 0.31, 0x5c9468, 0.34);
  addSoftBox(kitchen, 0.36, 0.25, 0.03, darkMetalMat, -0.28, 0.37, 0.328, null);
  const ovenGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.32, 0.21)), glassMat);
  ovenGlass.position.set(-0.28, 0.37, 0.348);
  kitchen.add(ovenGlass);
  // Oven wire rack bars visible behind glass
  ctx.addBox(kitchen, 0.3, 0.012, 0.012, metalMat, -0.28, 0.34, 0.344, null);
  // Rounded wooden oven handle bar + brackets
  ctx.addCyl(kitchen, 0.016, 0.016, 0.32, 10, lightOakMat, -0.28, 0.55, 0.365, null).rotation.z = Math.PI / 2;
  ctx.addCyl(kitchen, 0.012, 0.012, 0.05, 8, lightOakMat, -0.4, 0.55, 0.34, null).rotation.x = Math.PI / 2;
  ctx.addCyl(kitchen, 0.012, 0.012, 0.05, 8, lightOakMat, -0.16, 0.55, 0.34, null).rotation.x = Math.PI / 2;

  // 3 wooden stove dials with indicator notches
  for (const kx of [-0.43, -0.28, -0.13]) {
    ctx.addCyl(kitchen, 0.034, 0.038, 0.045, 12, trimMat, kx, 0.72, 0.325, P.woodInk).rotation.x = Math.PI / 2;
    ctx.addBox(kitchen, 0.012, 0.045, 0.015, lightOakMat, kx, 0.72, 0.35, null);
  }

  // Open under-sink wooden cubby with fruit bowl, banana, red apple & green pear!
  addSoftBox(kitchen, 0.48, 0.48, 0.48, shelfBackMat, 0.3, 0.37, 0.08, P.woodInk, 0.34);
  ctx.addCyl(kitchen, 0.15, 0.1, 0.07, 14, lightOakMat, 0.3, 0.17, 0.2, null);
  ctx.addSphere(kitchen, 0.058, redToyMat, 0.24, 0.23, 0.22, null);
  ctx.addSphere(kitchen, 0.055, greenToyMat, 0.36, 0.23, 0.18, null, [0.95, 1.2, 0.95]);
  // Curved yellow toy banana!
  const bananaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, 0.23, 0.28),
    new THREE.Vector3(0.3, 0.21, 0.31),
    new THREE.Vector3(0.39, 0.24, 0.26),
  ]);
  kitchen.add(new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(bananaCurve, 10, 0.022, 8, false)), yellowToyMat));

  // Countertop details: 2 dark stove burners + shiny steel stockpot with lid & side handles + sink + curved gooseneck faucet
  ctx.addCyl(kitchen, 0.145, 0.145, 0.018, 16, darkMetalMat, -0.34, 0.895, 0.04, null);
  ctx.addCyl(kitchen, 0.115, 0.115, 0.018, 16, darkMetalMat, -0.05, 0.895, -0.02, null);
  // Stainless steel cooking pot
  ctx.addCyl(kitchen, 0.125, 0.118, 0.145, 16, metalMat, -0.34, 0.975, 0.04, null);
  ctx.addCyl(kitchen, 0.132, 0.125, 0.024, 16, metalMat, -0.34, 1.055, 0.04, null);
  ctx.addSphere(kitchen, 0.026, darkMetalMat, -0.34, 1.08, 0.04, null);
  for (const hx of [-0.47, -0.21]) {
    const potH = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.032, 0.009, 6, 12)), metalMat);
    potH.position.set(hx, 0.99, 0.04);
    kitchen.add(potH);
  }
  // Recessed sink basin & curved chrome gooseneck faucet (TubeGeometry!)
  ctx.addBox(kitchen, 0.38, 0.024, 0.34, darkMetalMat, 0.33, 0.888, 0.04, null);
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.33, 0.89, -0.17),
    new THREE.Vector3(0.33, 1.12, -0.17),
    new THREE.Vector3(0.33, 1.19, -0.08),
    new THREE.Vector3(0.33, 1.11, -0.01),
  ]);
  kitchen.add(new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(faucetCurve, 14, 0.018, 10, false)), metalMat));
  ctx.addCyl(kitchen, 0.026, 0.026, 0.03, 10, metalMat, 0.24, 0.91, -0.17, null);
  ctx.addCyl(kitchen, 0.026, 0.026, 0.03, 10, metalMat, 0.42, 0.91, -0.17, null);

  // Scalloped Upper Spice Hutch + Mini Plates, Teapot & Mugs
  addRoundedBox(kitchen, 1.24, 0.78, 0.06, 0.08, lightOakMat, 0, 1.27, -0.28, P.woodInk, 0.32);
  addRoundedBox(kitchen, 0.06, 0.76, 0.25, 0.03, lightOakMat, -0.59, 1.26, -0.17, P.woodInk, 0.32);
  addRoundedBox(kitchen, 0.06, 0.76, 0.25, 0.03, lightOakMat, 0.59, 1.26, -0.17, P.woodInk, 0.32);
  addSoftBox(kitchen, 1.16, 0.045, 0.24, lightOakMat, 0, 1.26, -0.17, P.woodInk, 0.32);
  addSoftBox(kitchen, 1.16, 0.045, 0.22, lightOakMat, 0, 1.56, -0.18, P.woodInk, 0.32);
  // Cute miniature kitchenware on upper shelves
  ctx.addCyl(kitchen, 0.052, 0.044, 0.1, 12, redToyMat, -0.4, 1.33, -0.14, null);
  ctx.addCyl(kitchen, 0.052, 0.044, 0.1, 12, yellowToyMat, -0.24, 1.33, -0.14, null);
  ctx.addCyl(kitchen, 0.065, 0.055, 0.08, 12, kitchenMintMat, 0.22, 1.32, -0.14, null);
  ctx.addSphere(kitchen, 0.065, orangeToyMat, 0.42, 1.34, -0.14, null);
  // Stacked plates & spice jars on top tier
  ctx.addCyl(kitchen, 0.08, 0.075, 0.02, 14, trimMat, -0.34, 1.6, -0.16, null);
  ctx.addCyl(kitchen, 0.078, 0.072, 0.02, 14, slidePinkMat, -0.34, 1.622, -0.16, null);
  ctx.addCyl(kitchen, 0.042, 0.042, 0.11, 10, greenToyMat, 0.06, 1.64, -0.16, null);
  ctx.addCyl(kitchen, 0.042, 0.042, 0.11, 10, blueToyMat, 0.22, 1.64, -0.16, null);

  /* ------------------------------------------------------------------------ *
   * 4. TALL OAK TOY & BOOK SHELF + SCULPTED PLUSHIE GALLERY (`naoki_toy_shelf`)
   * ------------------------------------------------------------------------ */
  const shelf = new THREE.Group();
  shelf.name = 'naoki_toy_shelf';
  shelf.position.set(1.22, 0, -4.56);
  ctx.root.add(shelf);
  ctx.addSoftShadowDisc(shelf, 0, 0, 1.36, 0.5);

  // Textured oak carcass with rounded corners + raised curved top plushie gallery rail!
  addSoftBox(shelf, 2.48, 2.38, 0.07, shelfBackMat, 0, 1.19, -0.28, P.woodInk, 0.34);
  addRoundedBox(shelf, 0.085, 2.4, 0.62, 0.024, lightOakMat, -1.2, 1.2, 0, P.woodInk, 0.34);
  addRoundedBox(shelf, 0.085, 2.4, 0.62, 0.024, lightOakMat, 1.2, 1.2, 0, P.woodInk, 0.34);
  addSoftBox(shelf, 0.075, 2.32, 0.57, lightOakMat, 0, 1.19, 0, P.woodInk, 0.32);
  for (const sy of [0.06, 0.66, 1.24, 1.82, 2.36]) {
    addRoundedBox(shelf, 2.48, 0.075, 0.62, 0.02, lightOakMat, 0, sy, 0, P.woodInk, 0.34);
  }
  // Curved oak gallery headboard lip on top-left & back (exact match to photo!)
  addRoundedBox(shelf, 1.56, 0.38, 0.06, 0.05, lightOakMat, -0.46, 2.56, -0.26, P.woodInk, 0.32);
  addRoundedBox(shelf, 0.06, 0.34, 0.56, 0.04, lightOakMat, -1.2, 2.54, 0, P.woodInk, 0.32);
  addSoftBox(shelf, 1.48, 0.045, 0.36, lightOakMat, -0.46, 2.66, -0.1, P.woodInk, 0.3);

  // Bottom row: 2 polka-dot dusty-blue fabric bins, 1 mustard bin overflowing with balls, 1 woven basket!
  for (const bx of [-0.88, -0.32]) {
    addRoundedBox(shelf, 0.49, 0.44, 0.48, 0.035, polkaBlueMat, bx, 0.32, 0.04, 0x4e6c88, 0.3);
    // Oval handle cutout accent
    addRoundedBox(shelf, 0.14, 0.045, 0.02, 0.02, shelfBackMat, bx, 0.45, 0.285, null);
  }
  // Mustard yellow fabric bin overflowing with mini pastel balls
  addRoundedBox(shelf, 0.51, 0.42, 0.48, 0.035, yellowToyMat, 0.34, 0.31, 0.04, 0xba9430, 0.3);
  const miniBinBallMats = [redToyMat, blueToyMat, greenToyMat, orangeToyMat, slidePinkMat];
  for (let mb = 0; mb < 7; mb++) {
    const mx = 0.16 + (mb % 4) * 0.12;
    const mz = -0.04 + Math.floor(mb / 4) * 0.14;
    ctx.addSphere(shelf, 0.065, miniBinBallMats[mb % 5], mx, 0.54, mz, null);
  }
  // Woven seagrass basket on bottom right
  addRoundedBox(shelf, 0.5, 0.44, 0.48, 0.04, basketWovenMat, 0.9, 0.32, 0.04, P.woodInk, 0.3);

  // Rich varied children's books (different widths, heights, & gentle tilts!)
  const bookPalette = [redToyMat, blueToyMat, yellowToyMat, greenToyMat, orangeToyMat, slidePinkMat];
  for (let i = 0; i < 7; i++) {
    const bh = 0.36 + ((i * 7) % 3) * 0.055;
    const bw = 0.075 + (i % 2) * 0.022;
    const b1 = addSoftBox(shelf, bw, bh, 0.32, bookPalette[i % 6], -1.04 + i * 0.095, 1.28 + bh * 0.5, 0.04, P.woodInk, 0.28);
    if (i === 6) b1.rotation.z = -0.18;
    const b2 = addSoftBox(shelf, bw, bh + 0.03, 0.32, bookPalette[(i + 2) % 6], 0.14 + i * 0.095, 1.28 + (bh + 0.03) * 0.5, 0.04, P.woodInk, 0.28);
    if (i === 6) b2.rotation.z = -0.22;
    const b3 = addSoftBox(shelf, bw, bh - 0.02, 0.3, bookPalette[(i + 3) % 6], 0.14 + i * 0.092, 0.7 + (bh - 0.02) * 0.5, 0.04, P.woodInk, 0.28);
    if (i === 5) b3.rotation.z = -0.16;
  }
  // Horizontal stacked books & miniature wooden vehicles on shelves
  addSoftBox(shelf, 0.3, 0.05, 0.26, blueToyMat, -0.25, 1.31, 0.06, P.woodInk, 0.28);
  addSoftBox(shelf, 0.26, 0.05, 0.24, yellowToyMat, -0.25, 1.36, 0.06, P.woodInk, 0.28);
  ctx.addSphere(shelf, 0.085, redToyMat, -0.25, 1.46, 0.08, null); // Mini toy apple
  // Miniature wooden truck on mid-right shelf
  addRoundedBox(shelf, 0.34, 0.16, 0.22, 0.03, yellowToyMat, 0.92, 0.82, 0.08, 0xb89432, 0.28);
  addRoundedBox(shelf, 0.16, 0.14, 0.2, 0.025, orangeToyMat, 0.84, 0.94, 0.08, 0xb86830, 0.28);
  for (const wx of [0.81, 1.02]) {
    ctx.addCyl(shelf, 0.052, 0.052, 0.25, 10, doorOakMat, wx, 0.75, 0.08, null).rotation.x = Math.PI / 2;
  }
  // Mini green toy bus on mid-left shelf
  addRoundedBox(shelf, 0.34, 0.19, 0.22, 0.035, greenToyMat, -0.62, 0.84, 0.08, 0x5c8c50, 0.28);
  for (const wx of [-0.73, -0.51]) {
    ctx.addCyl(shelf, 0.05, 0.05, 0.25, 10, doorOakMat, wx, 0.75, 0.08, null).rotation.x = Math.PI / 2;
  }

  // Sculpted 5-Band Pastel Wooden Rainbow Arch on Top-Right Cubby!
  const rainbowMats = [redToyMat, orangeToyMat, yellowToyMat, greenToyMat, blueToyMat];
  for (let i = 0; i < rainbowMats.length; i++) {
    const r = 0.29 - i * 0.044;
    const archMesh = new THREE.Mesh(
      ctx.trackGeo(new THREE.TorusGeometry(r, 0.026, 12, 24, Math.PI)),
      rainbowMats[i],
    );
    archMesh.position.set(0.62, 1.88, 0.08);
    shelf.add(archMesh);
  }
  // Colorful striped play ball tucked beside the rainbow arch
  ctx.addSphere(shelf, 0.145, blueToyMat, 1.04, 2.0, 0.08, null);

  /* --- SCULPTED PLUSHIE GALLERY ON TOP OF SHELF (ZERO snowman spheres!) --- */
  // 1) Sculpted Yellow Rubber Ducky (top-left gallery)
  const duck = new THREE.Group();
  duck.position.set(-0.92, 2.68, 0.04);
  duck.rotation.y = 0.18;
  // Plump teardrop duck torso + upturned tail + cupped wings
  ctx.addSphere(duck, 0.185, yellowToyMat, 0, 0.16, 0, null, [1.22, 0.88, 0.96]);
  ctx.addSphere(duck, 0.09, yellowToyMat, -0.17, 0.24, -0.02, null, [1.2, 0.72, 0.65]).rotation.z = -0.5;
  ctx.addSphere(duck, 0.12, yellowToyMat, -0.02, 0.19, 0.15, null, [1.15, 0.65, 0.42]).rotation.y = 0.25;
  ctx.addSphere(duck, 0.12, yellowToyMat, -0.02, 0.19, -0.15, null, [1.15, 0.65, 0.42]).rotation.y = -0.25;
  // Round duck head + dual-lobe orange duck bill + glossy highlight eyes + rosy cheeks
  ctx.addSphere(duck, 0.145, yellowToyMat, 0.06, 0.38, 0.02, null);
  ctx.addSphere(duck, 0.068, orangeToyMat, 0.08, 0.36, 0.16, null, [1.25, 0.45, 1.05]);
  ctx.addSphere(duck, 0.056, orangeToyMat, 0.08, 0.33, 0.145, null, [1.1, 0.36, 0.95]);
  addPlushEye(duck, 0.01, 0.42, 0.145, 0.023);
  addPlushEye(duck, 0.14, 0.42, 0.14, 0.023);
  ctx.addSphere(duck, 0.026, cheekBlushMat, -0.03, 0.37, 0.13, null, [1.2, 0.8, 0.5]);
  ctx.addSphere(duck, 0.026, cheekBlushMat, 0.17, 0.37, 0.12, null, [1.2, 0.8, 0.5]);
  shelf.add(duck);

  // 2) Sculpted Sitting Teddy Bear (center top gallery)
  const teddy = new THREE.Group();
  teddy.position.set(-0.08, 2.68, 0.04);
  // Pear-shaped torso + cream belly patch
  ctx.addSphere(teddy, 0.21, teddyBrownMat, 0, 0.22, 0, null, [0.96, 1.08, 0.86]);
  ctx.addSphere(teddy, 0.135, teddyMuzzleMat, 0, 0.21, 0.12, null, [0.92, 1.06, 0.52]);
  // Seated chunky legs with lighter cream paw pads
  for (const side of [-1, 1]) {
    const leg = ctx.addSphere(teddy, 0.09, teddyBrownMat, side * 0.135, 0.09, 0.15, null, [0.85, 0.9, 1.42]);
    leg.rotation.y = side * -0.22;
    ctx.addSphere(teddy, 0.062, teddyMuzzleMat, side * 0.155, 0.09, 0.26, null, [0.95, 1.05, 0.35]);
    // Curved stubby arms
    const arm = ctx.addSphere(teddy, 0.072, teddyBrownMat, side * 0.21, 0.29, 0.06, null, [0.85, 1.45, 0.85]);
    arm.rotation.z = side * 0.48;
  }
  // Head, rounded ears with tan inner pads, protruding muzzle, stitched nose & highlight eyes
  ctx.addSphere(teddy, 0.185, teddyBrownMat, 0, 0.52, 0.02, null, [1.02, 0.96, 0.94]);
  for (const side of [-1, 1]) {
    ctx.addSphere(teddy, 0.074, teddyBrownMat, side * 0.15, 0.67, 0.01, null, [1.0, 1.0, 0.58]);
    ctx.addSphere(teddy, 0.044, teddyMuzzleMat, side * 0.15, 0.67, 0.045, null, [1.0, 1.0, 0.4]);
  }
  ctx.addSphere(teddy, 0.08, teddyMuzzleMat, 0, 0.48, 0.165, null, [1.14, 0.88, 0.8]);
  ctx.addSphere(teddy, 0.032, plushEyeMat, 0, 0.505, 0.225, null, [1.25, 0.85, 0.7]);
  addPlushEye(teddy, -0.068, 0.555, 0.175, 0.023);
  addPlushEye(teddy, 0.068, 0.555, 0.175, 0.023);
  shelf.add(teddy);

  // 3) Sweet Cream Puppy/Bunny Plush nestled on lower gallery shelf right below Teddy
  const creamPlush = new THREE.Group();
  creamPlush.position.set(-0.22, 1.88, 0.1);
  ctx.addSphere(creamPlush, 0.155, creamFabricMat, 0, 0.15, 0, null, [0.98, 1.04, 0.88]);
  for (const side of [-1, 1]) {
    ctx.addSphere(creamPlush, 0.065, creamFabricMat, side * 0.1, 0.07, 0.11, null, [0.9, 0.85, 1.25]);
    ctx.addSphere(creamPlush, 0.052, creamFabricMat, side * 0.145, 0.2, 0.04, null, [0.8, 1.35, 0.8]);
    // Floppy bunny/puppy ears
    const ear = ctx.addSphere(creamPlush, 0.048, creamFabricMat, side * 0.13, 0.36, 0.02, null, [0.7, 1.75, 0.55]);
    ear.rotation.z = side * 0.32;
  }
  ctx.addSphere(creamPlush, 0.14, creamFabricMat, 0, 0.38, 0.02, null);
  addPlushEye(creamPlush, -0.052, 0.41, 0.145, 0.02);
  addPlushEye(creamPlush, 0.052, 0.41, 0.145, 0.02);
  ctx.addSphere(creamPlush, 0.022, elephantPinkMat, 0, 0.37, 0.155, null, [1.2, 0.85, 0.7]);
  shelf.add(creamPlush);

  // 3b) Cozy little caramel bear plush & pastel striped ball nestled in top-left cubby beside bunny!
  const miniBear = new THREE.Group();
  miniBear.position.set(-0.62, 1.88, 0.08);
  miniBear.rotation.y = 0.18;
  ctx.addSphere(miniBear, 0.14, teddyBrownMat, 0, 0.14, 0, null, [0.96, 1.04, 0.88]);
  ctx.addSphere(miniBear, 0.125, teddyBrownMat, 0, 0.34, 0.02, null);
  ctx.addSphere(miniBear, 0.05, teddyBrownMat, -0.1, 0.44, 0.01, null);
  ctx.addSphere(miniBear, 0.05, teddyBrownMat, 0.1, 0.44, 0.01, null);
  ctx.addSphere(miniBear, 0.055, teddyMuzzleMat, 0, 0.31, 0.12, null);
  ctx.addSphere(miniBear, 0.022, plushEyeMat, 0, 0.33, 0.165, null);
  addPlushEye(miniBear, -0.044, 0.365, 0.125, 0.018);
  addPlushEye(miniBear, 0.044, 0.365, 0.125, 0.018);
  shelf.add(miniBear);
  // Cute mini stacked rings / plush duckling in far-left upper cubby
  ctx.addSphere(shelf, 0.11, greenToyMat, -0.96, 1.97, 0.1, null, [1.05, 0.9, 0.95]);
  ctx.addSphere(shelf, 0.09, orangeToyMat, -0.96, 2.13, 0.1, null);

  // 4) Iconic BIG SEATED GREY PLUSH ELEPHANT with Curved S-Trunk & Scalloped Pink-Lined Ears!
  const elephant = new THREE.Group();
  elephant.position.set(0.68, 2.38, 0.04);
  elephant.rotation.y = -0.14;
  // Plump seated body + soft light tummy
  ctx.addSphere(elephant, 0.27, elephantGreyMat, 0, 0.27, 0, null, [1.0, 1.06, 0.92]);
  ctx.addSphere(elephant, 0.17, creamFabricMat, 0, 0.25, 0.16, null, [0.9, 1.0, 0.45]);
  // Chunky seated elephant legs with pink-cream footpads + tiny toenails
  for (const side of [-1, 1]) {
    ctx.addSphere(elephant, 0.115, elephantGreyMat, side * 0.17, 0.11, 0.19, null, [0.92, 0.95, 1.38]);
    ctx.addSphere(elephant, 0.075, creamFabricMat, side * 0.18, 0.11, 0.325, null, [0.95, 1.0, 0.32]);
    // Stubby plush arms
    const arm = ctx.addSphere(elephant, 0.082, elephantGreyMat, side * 0.26, 0.34, 0.07, null, [0.85, 1.35, 0.85]);
    arm.rotation.z = side * 0.42;
  }
  // Round elephant head + scalloped floppy ExtrudeGeometry ears with soft blush-pink inner lining!
  ctx.addSphere(elephant, 0.225, elephantGreyMat, 0, 0.62, 0.05, null, [1.02, 0.98, 0.95]);
  const earShape = new THREE.Shape();
  earShape.moveTo(0, 0.18);
  earShape.bezierCurveTo(0.24, 0.24, 0.3, -0.02, 0.22, -0.2);
  earShape.bezierCurveTo(0.14, -0.28, -0.02, -0.2, -0.02, -0.02);
  earShape.closePath();
  const earGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(earShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 12,
    }),
  );
  const innerEarGeo = ctx.trackGeo(new THREE.ShapeGeometry(earShape, 12));
  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.18, 0.63, 0.02);
    earGroup.rotation.y = side * -0.26;
    earGroup.scale.set(side, 1, 1);
    earGroup.add(new THREE.Mesh(earGeo, elephantGreyMat));
    const inner = new THREE.Mesh(innerEarGeo, elephantPinkMat);
    inner.scale.set(0.7, 0.7, 1);
    inner.position.set(0.03, -0.01, 0.053);
    earGroup.add(inner);
    elephant.add(earGroup);
  }
  // Smooth S-curved 3D elephant trunk (`TubeGeometry`!)
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.56, 0.22),
    new THREE.Vector3(0, 0.47, 0.34),
    new THREE.Vector3(0, 0.38, 0.39),
    new THREE.Vector3(0.02, 0.41, 0.44),
  ]);
  elephant.add(new THREE.Mesh(ctx.trackGeo(new THREE.TubeGeometry(trunkCurve, 14, 0.048, 10, false)), elephantGreyMat));
  ctx.addSphere(elephant, 0.044, elephantGreyMat, 0.02, 0.41, 0.44, null);
  addPlushEye(elephant, -0.088, 0.66, 0.25, 0.026);
  addPlushEye(elephant, 0.088, 0.66, 0.25, 0.026);
  shelf.add(elephant);

  // Pastel Triangle Bunting Garland above Toy Shelf
  const bunting = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.55, 0.62)), buntingMat);
  bunting.name = 'naoki_bunting_garland';
  bunting.position.set(1.22, 3.55, -hd + 0.12);
  ctx.root.add(bunting);

  /* ------------------------------------------------------------------------ *
   * 5. SCULPTED CLOUD WALL SHELF + SUN & CLOUD DECALS (`naoki_cloud_shelf`)
   * ------------------------------------------------------------------------ */
  const cloudShelf = new THREE.Group();
  cloudShelf.name = 'naoki_cloud_shelf';
  cloudShelf.position.set(3.25, 2.28, -hd + 0.14);
  ctx.root.add(cloudShelf);

  const cloudBack = new THREE.Mesh(ctx.trackGeo(createPuffyCloudGeo(0.96, 0.48, 0.045)), trimMat);
  cloudBack.position.set(0, 0.16, -0.02);
  cloudShelf.add(cloudBack);
  addRoundedBox(cloudShelf, 0.96, 0.065, 0.26, 0.022, trimMat, 0, 0, 0.08, 0xcab89e, 0.28);

  // Cute ceramic mini succulent pot & pitched-roof wooden playhouse on cloud shelf
  ctx.addCyl(cloudShelf, 0.072, 0.056, 0.11, 12, terracottaMat, -0.22, 0.088, 0.08, null);
  for (let l = 0; l < 5; l++) {
    const a = (l / 5) * Math.PI * 2;
    const leaf = ctx.addSphere(cloudShelf, 0.05, plantLeafMat, -0.22 + Math.cos(a) * 0.045, 0.17, 0.08 + Math.sin(a) * 0.045, null, [0.7, 1.45, 0.65]);
    leaf.rotation.z = -Math.cos(a) * 0.4;
    leaf.rotation.x = Math.sin(a) * 0.4;
  }
  // Tiny pitched-roof wooden house block
  const houseShape = new THREE.Shape();
  houseShape.moveTo(-0.085, 0);
  houseShape.lineTo(0.085, 0);
  houseShape.lineTo(0.085, 0.12);
  houseShape.lineTo(0, 0.21);
  houseShape.lineTo(-0.085, 0.12);
  houseShape.closePath();
  const houseMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.ExtrudeGeometry(houseShape, {depth: 0.12, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2})),
    lightOakMat,
  );
  houseMesh.position.set(0.18, 0.035, 0.02);
  ctx.addInkEdges(houseMesh, P.woodInk, 38, 0.32);
  cloudShelf.add(houseMesh);

  // Blue puffy cloud & golden sun wooden wall plaques above shelf
  const decalCloud = new THREE.Mesh(ctx.trackGeo(createPuffyCloudGeo(0.5, 0.28, 0.032)), slideBlueMat);
  decalCloud.position.set(-0.08, 0.64, -0.02);
  cloudShelf.add(decalCloud);
  const decalSun = ctx.addCyl(cloudShelf, 0.125, 0.125, 0.032, 16, yellowToyMat, 0.18, 0.72, -0.03, null);
  decalSun.rotation.x = Math.PI / 2;

  /* ------------------------------------------------------------------------ *
   * 6. EAST SUNNY WINDOW + PLEATED LINEN CURTAINS (`naoki_window_east`)
   * ------------------------------------------------------------------------ */
  const winEast = new THREE.Group();
  winEast.name = 'naoki_window_east';
  ctx.root.add(winEast);

  // Stepped white window casing + protruding sill
  addRoundedBox(winEast, 0.24, 0.12, 3.92, 0.025, trimMat, hw - 0.09, 1.15, -1.4, 0xcab698, 0.3);
  addSoftBox(winEast, 0.18, 0.14, 3.84, trimMat, hw - 0.06, 3.55, -1.4, 0xcab698, 0.28);
  addSoftBox(winEast, 0.18, 2.48, 0.14, trimMat, hw - 0.06, 2.35, -3.24, 0xcab698, 0.28);
  addSoftBox(winEast, 0.18, 2.48, 0.14, trimMat, hw - 0.06, 2.35, 0.44, 0xcab698, 0.28);
  const eGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(3.54, 2.3)), glassMat);
  eGlass.rotation.y = -Math.PI / 2;
  eGlass.position.set(hw - 0.02, 2.35, -1.4);
  winEast.add(eGlass);

  // Wooden curtain rod with turned finials, mounting brackets & rings
  ctx.addCyl(winEast, 0.034, 0.034, 4.44, 12, lightOakMat, hw - 0.26, 3.76, -1.4, null).rotation.x = Math.PI / 2;
  ctx.addSphere(winEast, 0.062, lightOakMat, hw - 0.26, 3.76, -3.65, null);
  ctx.addSphere(winEast, 0.062, lightOakMat, hw - 0.26, 3.76, 0.85, null);
  for (const bz of [-3.3, 0.5]) {
    ctx.addBox(winEast, 0.22, 0.045, 0.045, lightOakMat, hw - 0.15, 3.76, bz, null);
  }
  for (const rz of [-3.54, -3.38, -3.22, -3.06, 0.28, 0.44, 0.6, 0.76]) {
    const ring = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.052, 0.012, 8, 14)), lightOakMat);
    ring.position.set(hw - 0.26, 3.76, rz);
    winEast.add(ring);
  }

  // Real Undulating Pleated Linen Drapes (`ExtrudeGeometry` sinusoidal fabric folds!)
  const curtainGeo = ctx.trackGeo(createPleatedCurtainGeo(0.76, 3.42, 5));
  const curtainLeft = new THREE.Mesh(curtainGeo, curtainLinenMat);
  curtainLeft.position.set(hw - 0.24, 0.34, -3.32);
  winEast.add(curtainLeft);
  const curtainRight = new THREE.Mesh(curtainGeo, curtainLinenMat);
  curtainRight.position.set(hw - 0.24, 0.34, 0.54);
  winEast.add(curtainRight);
  // Translucent sheer inner curtain panels softly diffusing daylight
  const sheerGeo = ctx.trackGeo(createPleatedCurtainGeo(0.46, 3.38, 4));
  const sheerLeft = new THREE.Mesh(sheerGeo, sheerCurtainMat);
  sheerLeft.position.set(hw - 0.18, 0.36, -2.84);
  winEast.add(sheerLeft);
  const sheerRight = new THREE.Mesh(sheerGeo, sheerCurtainMat);
  sheerRight.position.set(hw - 0.18, 0.36, 0.06);
  winEast.add(sheerRight);

  /* ------------------------------------------------------------------------ *
   * 7. COZY OAK TODDLER BED (ZERO-CLIPPING KNIT BLANKET!) + STAR NIGHTSTAND + BUNNY BASKET
   * ------------------------------------------------------------------------ */
  const bed = new THREE.Group();
  bed.name = 'naoki_toddler_bed';
  bed.position.set(3.82, 0, -2.65);
  ctx.root.add(bed);
  ctx.addSoftShadowDisc(bed, 0, 0, 1.34, 1.05);

  // 4 Tapered Oak Bed Legs + Beveled Side Rails
  for (const [lx, lz] of [
    [-1.12, -0.78],
    [1.12, -0.78],
    [-1.12, 0.78],
    [1.12, 0.78],
  ]) {
    ctx.addCyl(bed, 0.055, 0.044, 0.34, 12, lightOakMat, lx, 0.17, lz, null);
  }
  addRoundedBox(bed, 2.34, 0.22, 0.08, 0.022, lightOakMat, 0, 0.34, -0.79, P.woodInk, 0.32);
  addRoundedBox(bed, 2.34, 0.22, 0.08, 0.022, lightOakMat, 0, 0.34, 0.79, P.woodInk, 0.32);

  // Curved Arched Oak Headboard (East, +X) & Slatted Footboard Guardrail (West, -X, facing room!)
  const headShape = createRoundedRectShape(1.68, 0.94, 0.24);
  const headGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(headShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 10,
    }),
  );
  headGeo.center();
  headGeo.rotateY(Math.PI / 2);
  const headboard = new THREE.Mesh(headGeo, lightOakMat);
  headboard.position.set(1.14, 0.72, 0);
  ctx.addInkEdges(headboard, P.woodInk, 42, 0.32);
  bed.add(headboard);

  // Slatted Oak Footboard at -X (exact match to photo's vertical wooden slats on the left of the bed!)
  addRoundedBox(bed, 0.09, 0.08, 1.66, 0.025, lightOakMat, -1.14, 0.92, 0, P.woodInk, 0.32);
  addRoundedBox(bed, 0.09, 0.08, 1.66, 0.025, lightOakMat, -1.14, 0.34, 0, P.woodInk, 0.32);
  for (let s = 0; s < 7; s++) {
    const sz = -0.72 + s * 0.24;
    ctx.addCyl(bed, 0.03, 0.03, 0.56, 10, lightOakMat, -1.14, 0.63, sz, null);
  }
  // Short curved side safety rail ONLY along back/North-left corner (z = -0.79, x: -1.14..-0.28)
  // keeping the South front (+Z) completely open so the knit blanket drapes naturally with ZERO clipping!
  addRoundedBox(bed, 0.92, 0.07, 0.07, 0.022, lightOakMat, -0.7, 0.92, -0.79, P.woodInk, 0.32);
  for (let s = 0; s < 4; s++) {
    ctx.addCyl(bed, 0.026, 0.026, 0.48, 10, lightOakMat, -1.0 + s * 0.22, 0.66, -0.79, null);
  }

  // Soft Rounded Star-Print Mattress & Puffy Duvet strictly INSIDE rails (x: -1.04..+1.04, z: -0.73..+0.73)
  addRoundedBox(bed, 2.1, 0.34, 1.46, 0.1, duvetMat, 0, 0.58, 0, null);
  // Subtle turned-down duvet cuff near the pillows
  addRoundedBox(bed, 0.48, 0.14, 1.5, 0.06, duvetMat, 0.22, 0.76, 0.02, null);

  // SCULPTED DRAPED CABLE-KNIT BLUE THROW BLANKET — ZERO CLIPPING!
  // Drawn in (Z, Y) profile so rotateY(-Math.PI / 2) maps +x_2d -> +Z (draping cleanly over open front!)
  // and extrusion depth -> -X (x = +0.16 down to -1.00, strictly inside -1.14 oak footboard slats!)
  const blanketProfile = new THREE.Shape();
  blanketProfile.moveTo(-0.74, 0.71);
  blanketProfile.quadraticCurveTo(-0.32, 0.81, 0.1, 0.81);
  blanketProfile.quadraticCurveTo(0.54, 0.81, 0.75, 0.76);
  blanketProfile.quadraticCurveTo(0.84, 0.72, 0.85, 0.56);
  blanketProfile.quadraticCurveTo(0.86, 0.38, 0.83, 0.25);
  blanketProfile.lineTo(0.75, 0.25);
  blanketProfile.quadraticCurveTo(0.77, 0.4, 0.76, 0.58);
  blanketProfile.quadraticCurveTo(0.73, 0.7, 0.62, 0.73);
  blanketProfile.quadraticCurveTo(0.14, 0.74, -0.74, 0.65);
  blanketProfile.closePath();

  const blanketGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(blanketProfile, {
      depth: 1.16,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 16,
    }),
  );
  // rotateY(-Math.PI/2): (x, y, z) -> (-z, y, x) so profile drapes down +Z & spans x: [pos.x - 1.16 .. pos.x]!
  blanketGeo.rotateY(-Math.PI / 2);
  const blanketMesh = new THREE.Mesh(blanketGeo, bedBlueKnitMat);
  blanketMesh.position.set(0.16, 0.0, 0);
  bed.add(blanketMesh);

  // Soft sculpted vertical drape folds on front hanging blanket skirt for organic cozy knit volume!
  for (const [fx, fz, fr] of [
    [-0.74, 0.82, 0.055],
    [-0.42, 0.835, 0.062],
    [-0.1, 0.82, 0.055],
  ]) {
    ctx.addCyl(bed, fr * 0.85, fr * 1.15, 0.46, 12, bedBlueKnitMat, fx, 0.48, fz, null);
  }
  // Soft cozy folded knit cuff ridge along the right edge of the blanket on top of bed
  const foldRoll = ctx.addCyl(bed, 0.055, 0.06, 1.48, 12, bedBlueKnitMat, 0.16, 0.77, 0.02, null);
  foldRoll.rotation.x = Math.PI / 2;
  foldRoll.scale.set(1.1, 1.0, 0.78);

  // Soft Puffy Star-Print Pillow + Plump Round Polka-Dot Dusty-Blue Cushion!
  const bedPillow = addRoundedBox(bed, 0.48, 0.22, 0.84, 0.09, duvetMat, 0.78, 0.85, -0.22, null);
  bedPillow.rotation.z = 0.24;
  const roundBedPillow = new THREE.Mesh(ctx.trackGeo(createTuftedPoufGeo(0.27, 0.24)), polkaBlueMat);
  roundBedPillow.rotation.z = Math.PI / 2 - 0.18;
  roundBedPillow.position.set(0.74, 0.9, 0.42);
  bed.add(roundBedPillow);

  // Oak Nightstand + Sculpted Beveled Glowing 5-Point Star Nightlight + Potted Leafy Plant (`naoki_star_nightstand`)
  const nightstand = new THREE.Group();
  nightstand.name = 'naoki_star_nightstand';
  nightstand.position.set(3.38, 0, -4.45);
  ctx.root.add(nightstand);
  ctx.addSoftShadowDisc(nightstand, 0, 0, 0.56, 0.36);

  for (const [lx, lz] of [
    [-0.38, -0.22],
    [0.38, -0.22],
    [-0.38, 0.22],
    [0.38, 0.22],
  ]) {
    ctx.addCyl(nightstand, 0.034, 0.028, 0.24, 10, lightOakMat, lx, 0.12, lz, null);
  }
  addRoundedBox(nightstand, 0.92, 0.46, 0.56, 0.028, lightOakMat, 0, 0.45, 0, P.woodInk, 0.34);
  addRoundedBox(nightstand, 0.78, 0.18, 0.03, 0.015, lightOakMat, 0, 0.54, 0.28, P.woodInk, 0.28);
  ctx.addSphere(nightstand, 0.028, doorKnobMat, 0, 0.54, 0.31, null);

  // Glowing 5-Point Beveled Star Nightlight
  const starMesh = new THREE.Mesh(ctx.trackGeo(create5PointStarGeo(0.23, 0.105, 0.075)), starLampMat);
  starMesh.position.set(-0.2, 0.94, 0.02);
  nightstand.add(starMesh);
  ctx.addCyl(nightstand, 0.085, 0.105, 0.06, 14, lightOakMat, -0.2, 0.71, 0.02, null);

  // Ceramic Potted Leafy Plant beside Star Lamp
  ctx.addCyl(nightstand, 0.1, 0.078, 0.16, 14, trimMat, 0.24, 0.76, 0.02, null);
  for (let l = 0; l < 7; l++) {
    const a = (l / 7) * Math.PI * 2;
    const leaf = ctx.addSphere(nightstand, 0.072, plantLeafMat, 0.24 + Math.cos(a) * 0.06, 0.94 + (l % 2) * 0.05, 0.02 + Math.sin(a) * 0.06, null, [0.55, 1.65, 0.45]);
    leaf.rotation.z = -Math.cos(a) * 0.42;
    leaf.rotation.x = Math.sin(a) * 0.42;
  }

  // Woven Rope Plush Bunny Basket at Foot-Front of Bed (`naoki_bunny_basket`)
  const bunnyBasket = new THREE.Group();
  bunnyBasket.name = 'naoki_bunny_basket';
  bunnyBasket.position.set(3.72, 0, -1.0);
  ctx.root.add(bunnyBasket);
  ctx.addSoftShadowDisc(bunnyBasket, 0, 0, 0.44, 0.44);

  // Sculpted thick-walled woven rope basket (`LatheGeometry`)
  const basketPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.35, 0.18),
    new THREE.Vector2(0.37, 0.36),
    new THREE.Vector2(0.34, 0.38),
    new THREE.Vector2(0.31, 0.35),
    new THREE.Vector2(0.27, 0.08),
  ];
  bunnyBasket.add(new THREE.Mesh(ctx.trackGeo(new THREE.LatheGeometry(basketPts, 24)), basketWovenMat));

  // Adorable Sculpted Cream Plush Bunny peeking over the woven basket!
  const bunny = new THREE.Group();
  bunny.position.set(-0.04, 0.28, 0.03);
  ctx.addSphere(bunny, 0.17, creamFabricMat, 0, 0.16, 0, null, [0.96, 1.02, 0.88]);
  ctx.addSphere(bunny, 0.145, creamFabricMat, 0, 0.38, 0.02, null, [1.02, 0.96, 0.94]);
  // Tiny bunny paws resting on basket rim!
  ctx.addSphere(bunny, 0.048, creamFabricMat, -0.11, 0.16, 0.16, null, [0.9, 0.72, 1.1]);
  ctx.addSphere(bunny, 0.048, creamFabricMat, 0.11, 0.16, 0.16, null, [0.9, 0.72, 1.1]);
  // Tall tapered sculpted bunny ears with blush-pink inner ear layer!
  for (const side of [-1, 1]) {
    const earG = new THREE.Group();
    earG.position.set(side * 0.075, 0.52, 0.02);
    earG.rotation.z = side * -0.14;
    ctx.addSphere(earG, 0.052, creamFabricMat, 0, 0.11, 0, null, [0.76, 2.35, 0.52]);
    ctx.addSphere(earG, 0.032, elephantPinkMat, 0, 0.1, 0.018, null, [0.68, 1.85, 0.34]);
    bunny.add(earG);
  }
  addPlushEye(bunny, -0.052, 0.41, 0.15, 0.02);
  addPlushEye(bunny, 0.052, 0.41, 0.15, 0.02);
  ctx.addSphere(bunny, 0.02, elephantPinkMat, 0, 0.365, 0.16, null, [1.2, 0.85, 0.7]);
  ctx.addSphere(bunny, 0.024, cheekBlushMat, -0.08, 0.36, 0.135, null, [1.1, 0.7, 0.45]);
  ctx.addSphere(bunny, 0.024, cheekBlushMat, 0.08, 0.36, 0.135, null, [1.1, 0.7, 0.45]);
  bunnyBasket.add(bunny);

  // Sculpted 5-Point Plush Yellow Star Pillow tucked beside bunny in basket!
  const starPillow = new THREE.Mesh(ctx.trackGeo(create5PointStarGeo(0.18, 0.095, 0.065)), yellowToyMat);
  starPillow.position.set(0.18, 0.48, -0.04);
  starPillow.rotation.z = -0.28;
  starPillow.rotation.y = -0.2;
  bunnyBasket.add(starPillow);

  /* ------------------------------------------------------------------------ *
   * 8. PLAYROOM RUG & HIGH-CRAFT SCULPTED TOYS (Center Spawn Strictly Clear!)
   * ------------------------------------------------------------------------ */
  const rugGroup = new THREE.Group();
  rugGroup.name = 'naoki_play_rug';
  rugGroup.position.set(0.1, 0.024, 0.18);
  addSoftBox(rugGroup, 6.2, 0.022, 4.4, rugMat, 0, 0, 0, 0xcab698, 0.26);
  ctx.root.add(rugGroup);

  // Soft Quilted Padded Fabric Ball Pit overflowing with colorful balls (`naoki_ball_pit`)
  const ballPit = new THREE.Group();
  ballPit.name = 'naoki_ball_pit';
  ballPit.position.set(-3.3, 0, -1.25);
  ctx.root.add(ballPit);
  ctx.addSoftShadowDisc(ballPit, 0, 0, 0.86, 0.86);

  // Thick-walled sculpted foam tub with quilted vertical rib texture (`LatheGeometry`)
  const pitProfile = [
    new THREE.Vector2(0.001, 0.02),
    new THREE.Vector2(0.7, 0.02),
    new THREE.Vector2(0.77, 0.03),
    new THREE.Vector2(0.78, 0.34),
    new THREE.Vector2(0.74, 0.39),
    new THREE.Vector2(0.68, 0.38),
    new THREE.Vector2(0.66, 0.34),
    new THREE.Vector2(0.66, 0.06),
  ];
  ballPit.add(new THREE.Mesh(ctx.trackGeo(new THREE.LatheGeometry(pitProfile, 28)), quiltedPitMat));
  // Subtle stitched oak piping around rim
  const pitPiping = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.74, 0.022, 8, 28)), lightOakMat);
  pitPiping.rotation.x = Math.PI / 2;
  pitPiping.position.y = 0.385;
  ballPit.add(pitPiping);

  const ballMats = [redToyMat, yellowToyMat, blueToyMat, greenToyMat, orangeToyMat];
  const randBall = mulberry32(4242);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 * 2.8;
    const rad = 0.08 + (i / 30) * 0.52;
    const bx = Math.cos(a) * rad;
    const bz = Math.sin(a) * rad;
    const by = 0.22 + randBall() * 0.14;
    ctx.addSphere(ballPit, 0.105, ballMats[i % ballMats.length], bx, by, bz, null);
  }
  for (const [sx, sz, ci] of [
    [0.92, 0.35, 0],
    [0.86, 0.64, 1],
    [0.45, 0.94, 2],
    [0.12, 0.98, 3],
    [-0.32, 0.96, 4],
    [-0.64, 0.78, 1],
  ]) {
    ctx.addSphere(ballPit, 0.105, ballMats[ci], sx, 0.105, sz, null);
  }

  // Sculpted Teardrop Stitched-Canvas Beanbag Chair (`naoki_beanbag`) — NO mushroom spheres!
  const beanbag = new THREE.Group();
  beanbag.name = 'naoki_beanbag';
  beanbag.position.set(-2.46, 0, -2.38);
  beanbag.rotation.y = 0.45;
  ctx.root.add(beanbag);
  ctx.addSoftShadowDisc(beanbag, 0, 0, 0.62, 0.58);
  beanbag.add(new THREE.Mesh(ctx.trackGeo(createTeardropBeanbagGeo()), beanbagCanvasMat));
  // Top stitched fabric carry handle loop
  const bbLoop = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.055, 0.014, 8, 14, Math.PI)), basketWovenMat);
  bbLoop.position.set(0, 0.59, -0.15);
  beanbag.add(bbLoop);

  // 3 Tufted Plump Pastel Floor Pouf Cushions + Leaning Picture Books (`naoki_floor_cushions`)
  const cushions = new THREE.Group();
  cushions.name = 'naoki_floor_cushions';
  ctx.root.add(cushions);

  const poufDefs: Array<[number, number, number, number, THREE.Material, THREE.Material]> = [
    [-0.34, -2.38, 0.44, 0.28, yellowToyMat, orangeToyMat],
    [0.44, -2.18, 0.46, 0.3, polkaBlueMat, dustyBlueMat],
    [1.1, -2.32, 0.42, 0.26, sageCushionMat, greenToyMat],
  ];
  for (const [px, pz, pr, ph, pMat, btnMat] of poufDefs) {
    ctx.addSoftShadowDisc(cushions, px, pz, pr * 1.05, pr * 1.05);
    const pouf = new THREE.Mesh(ctx.trackGeo(createTuftedPoufGeo(pr, ph)), pMat);
    pouf.position.set(px, 0.032, pz);
    cushions.add(pouf);
    // Center tufted fabric button inside dimple
    ctx.addSphere(cushions, 0.034, btnMat, px, 0.032 + ph * 0.89, pz, null, [1.0, 0.55, 1.0]);
  }
  // Stacked & leaning picture books in front of the toy shelf (matching photo!)
  for (let b = 0; b < 5; b++) {
    const book = addSoftBox(cushions, 0.34, 0.052, 0.26, bookPalette[b], 1.78, 0.055 + b * 0.052, -2.82, P.woodInk, 0.3);
    book.rotation.y = (b - 2) * 0.12;
  }
  for (let b = 0; b < 4; b++) {
    const lean = addSoftBox(cushions, 0.06, 0.34, 0.26, bookPalette[(b + 1) % 6], 0.12 + b * 0.07, 0.2, -3.72, P.woodInk, 0.28);
    lean.rotation.z = -0.14;
  }

  // Chamfered Wooden Rainbow Building Blocks Castle + Cute Rounded Wooden Toy Truck (`naoki_blocks_castle`)
  const blocks = new THREE.Group();
  blocks.name = 'naoki_blocks_castle';
  blocks.position.set(-2.32, 0, 0.64);
  blocks.rotation.y = 0.26;
  blocks.scale.setScalar(0.86);
  ctx.root.add(blocks);
  ctx.addSoftShadowDisc(blocks, 0, 0, 0.68, 0.5);

  addRoundedBox(blocks, 0.26, 0.26, 0.24, 0.025, redToyMat, -0.36, 0.15, 0.04, 0xa24438, 0.32);
  addRoundedBox(blocks, 0.26, 0.26, 0.24, 0.025, blueToyMat, 0.36, 0.15, 0.04, 0x48749c, 0.32);
  addRoundedBox(blocks, 0.26, 0.26, 0.24, 0.025, yellowToyMat, -0.02, 0.15, -0.16, 0xb89230, 0.32);
  addRoundedBox(blocks, 0.24, 0.24, 0.24, 0.025, greenToyMat, 0.38, 0.4, 0.02, 0x588c4e, 0.32);
  addRoundedBox(blocks, 0.24, 0.24, 0.24, 0.025, orangeToyMat, -0.52, 0.14, 0.24, 0xb86830, 0.32);
  addRoundedBox(blocks, 0.56, 0.16, 0.24, 0.022, yellowToyMat, -0.14, 0.36, 0.04, 0xb89230, 0.32);
  addRoundedBox(blocks, 0.34, 0.22, 0.24, 0.024, blueToyMat, -0.14, 0.55, 0.04, 0x48749c, 0.32);

  // Genuine Cut-Out Red Wooden Archway Block on Top of Castle!
  const archBlockShape = new THREE.Shape();
  archBlockShape.moveTo(-0.22, 0);
  archBlockShape.lineTo(-0.09, 0);
  archBlockShape.absarc(0, 0, 0.09, Math.PI, 0, true);
  archBlockShape.lineTo(0.22, 0);
  archBlockShape.lineTo(0.22, 0.22);
  archBlockShape.lineTo(-0.22, 0.22);
  archBlockShape.closePath();
  const archBlockMesh = new THREE.Mesh(
    ctx.trackGeo(
      new THREE.ExtrudeGeometry(archBlockShape, {
        depth: 0.2,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.01,
        bevelSegments: 2,
      }),
    ),
    redToyMat,
  );
  archBlockMesh.position.set(-0.14, 0.67, -0.06);
  ctx.addInkEdges(archBlockMesh, 0xa24438, 40, 0.3);
  blocks.add(archBlockMesh);

  // Detailed Rounded Wooden Toy Truck beside blocks
  const truck = new THREE.Group();
  truck.position.set(0.95, 0.03, -0.12);
  truck.rotation.y = -0.35;
  addRoundedBox(truck, 0.44, 0.15, 0.24, 0.035, blueToyMat, 0, 0.14, 0, 0x48749c, 0.3);
  addRoundedBox(truck, 0.22, 0.18, 0.22, 0.04, yellowToyMat, 0.08, 0.29, 0, 0xb89230, 0.3);
  ctx.addBox(truck, 0.12, 0.1, 0.23, trimMat, 0.09, 0.31, 0, null); // Cab window
  ctx.addSphere(truck, 0.025, yellowToyMat, 0.22, 0.15, 0.07, null); // Headlights
  ctx.addSphere(truck, 0.025, yellowToyMat, 0.22, 0.15, -0.07, null);
  for (const [wx, wz] of [
    [-0.13, 0.13],
    [0.13, 0.13],
    [-0.13, -0.13],
    [0.13, -0.13],
  ]) {
    ctx.addCyl(truck, 0.072, 0.072, 0.042, 14, doorOakMat, wx, 0.072, wz, null).rotation.x = Math.PI / 2;
    ctx.addCyl(truck, 0.03, 0.03, 0.05, 10, lightOakMat, wx, 0.072, wz, null).rotation.x = Math.PI / 2;
  }
  blocks.add(truck);

  // Solid 3D Extruded Oak BRIO Wooden Train Track + Sculpted Steam Locomotive & 3 Carriages (`naoki_wooden_train`)
  const trainGroup = new THREE.Group();
  trainGroup.name = 'naoki_wooden_train';
  trainGroup.position.set(1.92, 0.035, 1.04);
  trainGroup.scale.setScalar(0.82);
  ctx.root.add(trainGroup);

  // Solid 3D extruded curved oak track bed (thickness 0.042 with beveled rails & twin wheel grooves!)
  const makeTrackArc = (rIn: number, rOut: number, startA: number, endA: number, height: number, mat: THREE.Material, yPos: number, ink: number | null = P.woodInk) => {
    const s = new THREE.Shape();
    s.absarc(0, 0, rOut, startA, endA, false);
    s.absarc(0, 0, rIn, endA, startA, true);
    s.closePath();
    const g = ctx.trackGeo(
      new THREE.ExtrudeGeometry(s, {
        depth: height,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 2,
        curveSegments: 28,
      }),
    );
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.y = yPos;
    if (ink !== null) ctx.addInkEdges(m, ink, 42, 0.3);
    trainGroup.add(m);
  };
  makeTrackArc(0.66, 0.96, -0.45, Math.PI * 1.45, 0.034, lightOakMat, 0.004, P.woodInk);
  // Subtle recessed dark wheel groove strips on top of the wooden track
  makeTrackArc(0.72, 0.755, -0.44, Math.PI * 1.44, 0.006, doorRecessMat, 0.042, null);
  makeTrackArc(0.865, 0.9, -0.44, Math.PI * 1.44, 0.006, doorRecessMat, 0.042, null);

  // Sculpted Wooden Steam Locomotive (horizontal cylindrical boiler, flared red chimney, open-window cab, cowcatcher!)
  const loco = new THREE.Group();
  loco.position.set(-0.62, 0.048, -0.18);
  loco.rotation.y = 0.22;
  addRoundedBox(loco, 0.48, 0.075, 0.22, 0.02, redToyMat, 0, 0.09, 0, 0xa24438, 0.3); // Chassis
  // Cylindrical blue boiler + brass dome + flared red chimney stack
  ctx.addCyl(loco, 0.088, 0.088, 0.28, 16, blueToyMat, -0.07, 0.2, 0, null).rotation.z = Math.PI / 2;
  ctx.addSphere(loco, 0.042, yellowToyMat, -0.04, 0.295, 0, null);
  ctx.addCyl(loco, 0.048, 0.034, 0.14, 12, redToyMat, -0.14, 0.32, 0, null);
  // Sunny-yellow engineer cab with pitched red roof
  addRoundedBox(loco, 0.18, 0.21, 0.21, 0.024, yellowToyMat, 0.13, 0.23, 0, 0xb89230, 0.3);
  addRoundedBox(loco, 0.22, 0.038, 0.24, 0.015, redToyMat, 0.13, 0.35, 0, 0xa24438, 0.3);
  ctx.addBox(loco, 0.1, 0.09, 0.22, trimMat, 0.13, 0.25, 0, null); // Cab window
  // Red spoked wheels with oak hubs
  for (const [wx, wz] of [
    [-0.15, 0.115],
    [0.12, 0.115],
    [-0.15, -0.115],
    [0.12, -0.115],
  ]) {
    ctx.addCyl(loco, 0.068, 0.068, 0.038, 14, redToyMat, wx, 0.068, wz, null).rotation.x = Math.PI / 2;
    ctx.addCyl(loco, 0.028, 0.028, 0.044, 10, yellowToyMat, wx, 0.068, wz, null).rotation.x = Math.PI / 2;
  }
  trainGroup.add(loco);

  const carMats = [greenToyMat, yellowToyMat, orangeToyMat];
  for (let c = 0; c < 3; c++) {
    const car = new THREE.Group();
    car.position.set(-0.08 + c * 0.46, 0.048, -0.22 + c * 0.05);
    addRoundedBox(car, 0.36, 0.15, 0.2, 0.028, carMats[c], 0, 0.14, 0, P.woodInk, 0.28);
    // Colorful cargo blocks inside carriage
    addRoundedBox(car, 0.12, 0.12, 0.13, 0.02, bookPalette[(c + 2) % 6], -0.06, 0.26, 0, null);
    ctx.addCyl(car, 0.052, 0.052, 0.12, 12, bookPalette[(c + 4) % 6], 0.08, 0.26, 0, null);
    // Coupling magnet nub
    ctx.addSphere(car, 0.026, darkMetalMat, -0.2, 0.11, 0, null);
    for (const [wx, wz] of [
      [-0.11, 0.11],
      [0.11, 0.11],
      [-0.11, -0.11],
      [0.11, -0.11],
    ]) {
      ctx.addCyl(car, 0.058, 0.058, 0.038, 12, doorOakMat, wx, 0.058, wz, null).rotation.x = Math.PI / 2;
      ctx.addCyl(car, 0.022, 0.022, 0.044, 10, lightOakMat, wx, 0.058, wz, null).rotation.x = Math.PI / 2;
    }
    trainGroup.add(car);
  }

  // Smooth Wooden Pastel Rainbow Stacking Rings (`naoki_stacking_rings`)
  const ringsGroup = new THREE.Group();
  ringsGroup.name = 'naoki_stacking_rings';
  ringsGroup.position.set(2.38, 0.035, 0.68);
  ctx.root.add(ringsGroup);
  ctx.addSoftShadowDisc(ringsGroup, 0, 0, 0.3, 0.3);
  ctx.addCyl(ringsGroup, 0.25, 0.27, 0.045, 20, lightOakMat, 0, 0.022, 0, null);
  ctx.addCyl(ringsGroup, 0.036, 0.052, 0.56, 12, lightOakMat, 0, 0.3, 0, null);
  const ringDefs: Array<[number, number, THREE.Material]> = [
    [0.21, 0.095, redToyMat],
    [0.18, 0.195, blueToyMat],
    [0.15, 0.295, greenToyMat],
    [0.122, 0.39, yellowToyMat],
    [0.095, 0.48, orangeToyMat],
  ];
  for (const [rad, ry, rMat] of ringDefs) {
    const t = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(rad, 0.052, 14, 24)), rMat);
    t.rotation.x = Math.PI / 2;
    t.position.y = ry;
    ringsGroup.add(t);
  }
  ctx.addSphere(ringsGroup, 0.072, lightOakMat, 0, 0.57, 0, null);

  /* ------------------------------------------------------------------------ *
   * 9. 360° SOUTH & WEST ZONES (`Balik`, `Samping`, `Pojok`):
   *    Sculpted Reading Teepee, Kids' Art Table & Slatted Toy Crate
   * ------------------------------------------------------------------------ */
  const southZone = new THREE.Group();
  southZone.name = 'naoki_south_play_zone';
  ctx.root.add(southZone);

  // Cozy Sculpted Reading Teepee Tent (`Balik` left) with folded-back doorway flaps & interior cushion!
  const teepee = new THREE.Group();
  teepee.position.set(-2.65, 0, 3.65);
  teepee.rotation.y = 0.42;
  ctx.addSoftShadowDisc(teepee, 0, 0, 1.15, 1.15);

  const tentCone = new THREE.Mesh(ctx.trackGeo(new THREE.ConeGeometry(1.08, 2.38, 6, 1, true)), slideBlueMat);
  tentCone.position.y = 1.19;
  ctx.addInkEdges(tentCone, 0x56829a, 34, 0.34);
  teepee.add(tentCone);
  // Warm dark interior cozy alcove behind flaps
  const innerShade = new THREE.Mesh(
    ctx.trackGeo(new THREE.ConeGeometry(0.96, 2.2, 6, 1, true)),
    ctx.createCelMat({colorHex: 0x56748a, shadowTintHex: 0x3e5668, flatness: 0.85, side: THREE.BackSide, sunDir: eastSunDir}),
  );
  innerShade.position.y = 1.12;
  teepee.add(innerShade);
  // Twin parted cream canvas doorway curtains rolled neatly to each side
  for (const side of [-1, 1]) {
    const flapShape = new THREE.Shape();
    flapShape.moveTo(0, 1.32);
    flapShape.lineTo(side * 0.46, 0);
    flapShape.lineTo(side * 0.24, 0);
    flapShape.quadraticCurveTo(side * 0.16, 0.62, 0, 1.32);
    flapShape.closePath();
    const flap = new THREE.Mesh(ctx.trackGeo(new THREE.ShapeGeometry(flapShape)), creamFabricMat);
    flap.position.set(0, 0.02, -0.89);
    flap.rotation.y = Math.PI;
    flap.rotation.x = 0.36;
    teepee.add(flap);
  }
  // Cozy round cushion + star pillow nestled inside teepee
  const tentCushion = new THREE.Mesh(ctx.trackGeo(createTuftedPoufGeo(0.54, 0.22)), creamFabricMat);
  tentCushion.position.set(0, 0.02, 0.08);
  teepee.add(tentCushion);
  // 5 oak poles crossed at crown with braided rope tie
  for (let p = 0; p < 5; p++) {
    const a = (p * Math.PI * 2) / 5;
    const pole = ctx.addCyl(teepee, 0.032, 0.032, 2.76, 10, lightOakMat, Math.cos(a) * 0.46, 1.34, Math.sin(a) * 0.46, null);
    pole.rotation.z = Math.cos(a) * 0.36;
    pole.rotation.x = -Math.sin(a) * 0.36;
  }
  const ropeTie = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.11, 0.026, 8, 16)), basketWovenMat);
  ropeTie.rotation.x = Math.PI / 2;
  ropeTie.position.y = 2.26;
  teepee.add(ropeTie);
  southZone.add(teepee);

  // Kids' Scandinavian Rounded Oak Art Table + Drawing Paper + Crayon Cup + 2 Splayed Stools (`Balik` right)
  const artTable = new THREE.Group();
  artTable.position.set(1.55, 0, 3.55);
  ctx.addSoftShadowDisc(artTable, 0, 0, 1.08, 0.8);

  const flatTopShape = createRoundedRectShape(1.66, 1.06, 0.14);
  const flatTopGeo = ctx.trackGeo(
    new THREE.ExtrudeGeometry(flatTopShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 10,
    }),
  );
  flatTopGeo.rotateX(-Math.PI / 2);
  const tableTop = new THREE.Mesh(flatTopGeo, lightOakMat);
  tableTop.position.set(0, 0.61, 0);
  ctx.addInkEdges(tableTop, P.woodInk, 42, 0.32);
  artTable.add(tableTop);

  for (const [lx, lz] of [
    [-0.68, -0.38],
    [0.68, -0.38],
    [-0.68, 0.38],
    [0.68, 0.38],
  ]) {
    const leg = ctx.addCyl(artTable, 0.044, 0.032, 0.63, 10, lightOakMat, lx, 0.31, lz, null);
    leg.rotation.z = lx > 0 ? 0.08 : -0.08;
    leg.rotation.x = lz > 0 ? -0.08 : 0.08;
  }
  // Kid's colorful rainbow crayon drawing sheet + ceramic crayon cup filled with crayons!
  const paper = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.58, 0.44)), drawingMat);
  paper.rotation.x = -Math.PI / 2;
  paper.rotation.z = 0.08;
  paper.position.set(-0.2, 0.692, 0.04);
  artTable.add(paper);
  ctx.addCyl(artTable, 0.075, 0.065, 0.16, 12, yellowToyMat, 0.44, 0.76, -0.14, null);
  for (let c = 0; c < 6; c++) {
    const ca = (c / 6) * Math.PI * 2;
    const crayon = ctx.addCyl(artTable, 0.013, 0.013, 0.16, 8, bookPalette[c], 0.44 + Math.cos(ca) * 0.032, 0.86, -0.14 + Math.sin(ca) * 0.032, null);
    crayon.rotation.z = -Math.cos(ca) * 0.22;
    crayon.rotation.x = Math.sin(ca) * 0.22;
  }
  // Two rounded pastel Scandinavian stools with 3 splayed wooden legs each!
  for (const [sx, sMat] of [
    [-0.42, slidePinkMat],
    [0.42, kitchenMintMat],
  ] as Array<[number, THREE.Material]>) {
    ctx.addCyl(artTable, 0.24, 0.23, 0.065, 18, sMat, sx, 0.39, -0.74, null);
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2 + 0.4;
      const sl = ctx.addCyl(artTable, 0.026, 0.02, 0.39, 8, lightOakMat, sx + Math.cos(a) * 0.14, 0.19, -0.74 + Math.sin(a) * 0.14, null);
      sl.rotation.z = Math.cos(a) * 0.14;
      sl.rotation.x = -Math.sin(a) * 0.14;
    }
  }
  southZone.add(artTable);

  // Framed Rainbow Gallery Art on South Wall
  const sArt = new THREE.Group();
  sArt.position.set(1.55, 2.38, hd - 0.08);
  sArt.rotation.y = Math.PI;
  addRoundedBox(sArt, 1.38, 1.06, 0.07, 0.025, lightOakMat, 0, 0, 0, P.woodInk, 0.34);
  const sArtFace = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(1.18, 0.88)), artMat);
  sArtFace.position.z = 0.04;
  sArt.add(sArtFace);
  southZone.add(sArt);

  // Slatted Wooden Toy Crate along West Wall (`Samping` / `Pojok`, matching bottom-left of reference!)
  const toyCrate = new THREE.Group();
  toyCrate.position.set(-hw + 0.44, 0, -2.52);
  ctx.addSoftShadowDisc(toyCrate, 0, 0, 0.46, 0.62);
  addSoftBox(toyCrate, 0.62, 0.05, 0.98, shelfBackMat, 0, 0.04, 0, P.woodInk, 0.32);
  for (const py of [0.16, 0.36, 0.56]) {
    addRoundedBox(toyCrate, 0.045, 0.15, 1.02, 0.012, lightOakMat, 0.32, py, 0, P.woodInk, 0.3);
    addRoundedBox(toyCrate, 0.045, 0.15, 1.02, 0.012, lightOakMat, -0.32, py, 0, P.woodInk, 0.3);
    addRoundedBox(toyCrate, 0.66, 0.15, 0.045, 0.012, lightOakMat, 0, py, -0.5, P.woodInk, 0.3);
    addRoundedBox(toyCrate, 0.66, 0.15, 0.045, 0.012, lightOakMat, 0, py, 0.5, P.woodInk, 0.3);
  }
  for (const [bx, by, bz, bm] of [
    [-0.04, 0.66, -0.22, redToyMat],
    [0.06, 0.66, 0.18, blueToyMat],
    [-0.08, 0.68, -0.02, yellowToyMat],
    [0.12, 0.65, -0.14, greenToyMat],
    [-0.02, 0.65, 0.3, orangeToyMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    ctx.addSphere(toyCrate, 0.11, bm, bx, by, bz, null);
  }
  southZone.add(toyCrate);

  return ctx.createHandle(bounds);
}
