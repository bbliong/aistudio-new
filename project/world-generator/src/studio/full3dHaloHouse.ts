import * as THREE from 'three';
import {
  createFull3DRoomContext,
  createProceduralCanvas,
  createWindowGlassSheenTexture,
  makeCanvasTexture,
  mulberry32,
  type Full3DRoomBounds,
  type Full3DRoomHandle,
  type Full3DVisualStyle,
} from './full3dStorybookCore';
import type {RoomPortalAction} from './full3dRoomPortals';
import {
  HALO_HOUSE_FLOOR1_WALL_H,
  HALO_HOUSE_FLOOR1_Y,
  HALO_HOUSE_FLOOR2_WALL_H,
  HALO_HOUSE_FLOOR2_Y,
  HALO_HOUSE_ROOF_BASE_Y,
  HALO_HOUSE_SLAB_THICKNESS,
  HALO_HOUSE_STAIRCASE,
  HALO_HOUSE_STAIRWELL_CUTOUT,
  type HaloHouseCutawayView,
} from './full3dHaloHouseLayout';
import type {TimeOfDayId} from './timeOfDay';
import {computeDirectionalShadowTransform, computeSunLightingProfile} from './realisticLighting';
import {
  createArchedPanelGeometry,
  createOrganicLeafBladeGeometry,
  createOvalPebbleSlabGeometry,
  createPleatedCurtainGeometry,
  createPlumpCushionGeometry,
  createRolledArmrestGeometry,
  createSquishyPillowGeometry,
  createTuftedPoufGeometry,
  createTurnedLatheGeometry,
} from './bingOrganicGeometry';

export interface Full3DHaloHouseHandle extends Full3DRoomHandle {
  setCutawayView: (view: HaloHouseCutawayView) => void;
  getCutawayView: () => HaloHouseCutawayView;
  setPlayerShadowPos: (x: number, y: number, z: number, hopY?: number) => void;
  walkFloorMeshes: THREE.Object3D[];
}

interface WallOpeningSpec {
  min: number;
  max: number;
  bottomY: number;
  topY: number;
  arched?: boolean;
  frameMat?: THREE.Material;
  glassMat?: THREE.Material;
  sillCounterMat?: THREE.Material;
}

/* ========================================================================== *
 * Procedural Textures Shared Across Connected Rumah Halo
 * ========================================================================== */

function createPlankTex(
  anisotropy: number,
  baseHex: string,
  planks: string[],
  seamHex: string,
  seed: number,
  repeatX = 3.2,
  repeatY = 3.2,
): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(seed);
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, S, S);
    const rows = 8;
    const rowH = S / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 124 + ((r * 37) % 48);
      for (let c = -1; c < 4; c++) {
        const x = c * 170 + offset;
        const pw = 169;
        const ph = rowH - 2;
        ctx.fillStyle = planks[Math.floor(rand() * planks.length)];
        ctx.fillRect(x, y, pw, ph);

        // Subtle plank cross-bevel shading (sunlit upper lip + gentle lower recess)
        const bevel = ctx.createLinearGradient(0, y, 0, y + ph);
        bevel.addColorStop(0.0, 'rgba(255, 244, 218, 0.18)');
        bevel.addColorStop(0.14, 'rgba(255, 244, 218, 0.0)');
        bevel.addColorStop(0.86, 'rgba(84, 46, 18, 0.0)');
        bevel.addColorStop(1.0, 'rgba(84, 46, 18, 0.22)');
        ctx.fillStyle = bevel;
        ctx.fillRect(x, y, pw, ph);

        // Multi-fiber organic oak woodgrain streaks & soft cathedral waves
        for (let f = 0; f < 9; f++) {
          const fy = y + 5 + (f / 8) * (ph - 10) + (rand() - 0.5) * 3;
          ctx.strokeStyle =
            f % 2 === 0
              ? `rgba(128, 72, 28, ${0.12 + rand() * 0.14})`
              : `rgba(255, 234, 192, ${0.08 + rand() * 0.08})`;
          ctx.lineWidth = 0.8 + rand() * 1.1;
          ctx.beginPath();
          ctx.moveTo(x + 2, fy);
          ctx.bezierCurveTo(
            x + pw * 0.33,
            fy + (rand() - 0.5) * 5.5,
            x + pw * 0.68,
            fy + (rand() - 0.5) * 5.5,
            x + pw - 2,
            fy + (rand() - 0.5) * 2.5,
          );
          ctx.stroke();
        }

        // Occasional subtle natural wood knot
        if (rand() > 0.64) {
          const kx = x + 30 + rand() * (pw - 60);
          const ky = y + 14 + rand() * (ph - 28);
          ctx.fillStyle = 'rgba(112, 62, 24, 0.26)';
          ctx.beginPath();
          ctx.ellipse(kx, ky, 5 + rand() * 4, 2.2 + rand() * 1.5, (rand() - 0.5) * 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(132, 76, 32, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(kx, ky, 9 + rand() * 5, 4 + rand() * 2, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // End-butt bevel seam
        ctx.fillStyle = seamHex;
        ctx.fillRect(x + pw - 0.8, y, 2.0, rowH);
      }
      // Horizontal plank groove shadow + faint sunlit edge
      ctx.fillStyle = seamHex;
      ctx.fillRect(0, y + rowH - 2.0, S, 2.0);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY, anisotropy});
}

function createPlasterWallTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(2831);
  if (ctx) {
    // Neutral light warm-white base so material colorHex tints every room accurately
    ctx.fillStyle = '#f8f6f1';
    ctx.fillRect(0, 0, S, S);
    // Soft lime-plaster trowel clouds
    for (let i = 0; i < 120; i++) {
      const cx = rand() * S;
      const cy = rand() * S;
      const rx = 22 + rand() * 54;
      const ry = 14 + rand() * 34;
      const ang = (rand() - 0.5) * 1.2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(255, 253, 246, ${0.10 + rand() * 0.12})`
          : `rgba(176, 152, 122, ${0.045 + rand() * 0.055})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Fine plaster sand mineral micro-grain
    for (let i = 0; i < 1400; i++) {
      const x = rand() * S;
      const y = rand() * S;
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(138, 114, 88, 0.065)' : 'rgba(255, 255, 250, 0.08)';
      ctx.fillRect(x, y, 1.6, 1.6);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.5, repeatY: 1.8, anisotropy});
}

function createWovenFabricTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(6619);
  if (ctx) {
    ctx.fillStyle = '#f6f4ef';
    ctx.fillRect(0, 0, S, S);
    // Interlaced linen / chenille warp & weft threads
    for (let y = 0; y < S; y += 4) {
      const a = 0.055 + rand() * 0.045;
      ctx.fillStyle = y % 8 === 0 ? `rgba(128, 108, 86, ${a})` : `rgba(255, 254, 248, ${a * 1.1})`;
      ctx.fillRect(0, y, S, 1.8);
    }
    for (let x = 0; x < S; x += 4) {
      const a = 0.05 + rand() * 0.045;
      ctx.fillStyle = x % 8 === 0 ? `rgba(118, 98, 78, ${a})` : `rgba(255, 254, 248, ${a})`;
      ctx.fillRect(x, 0, 1.8, S);
    }
    // Organic fabric slubs
    for (let i = 0; i < 95; i++) {
      const x = rand() * S;
      const y = rand() * S;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 96, 74, 0.08)' : 'rgba(255, 255, 250, 0.11)';
      ctx.fillRect(x, y, 6 + rand() * 14, 1.5);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.2, repeatY: 3.2, anisotropy});
}

function createOakGrainTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(7412);
  if (ctx) {
    ctx.fillStyle = '#f5f1ea';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 64; i++) {
      const y = (i / 64) * S;
      ctx.strokeStyle =
        i % 3 === 0
          ? `rgba(120, 74, 34, ${0.10 + rand() * 0.10})`
          : `rgba(255, 244, 224, ${0.07 + rand() * 0.08})`;
      ctx.lineWidth = 1.0 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(S * 0.33, y + (rand() - 0.5) * 6, S * 0.66, y + (rand() - 0.5) * 6, S, y);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2.0, repeatY: 2.0, anisotropy});
}

function createStripeWallTex(
  anisotropy: number,
  colA: string,
  colB: string,
  seam: string,
  stripes = 8,
  repeatX = 2.6,
): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const sw = S / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colA : colB;
      ctx.fillRect(i * sw, 0, sw, S);
      ctx.fillStyle = seam;
      ctx.fillRect(i * sw, 0, 2, S);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY: 1, anisotropy});
}

function createClapboardSidingTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(3190);
  if (ctx) {
    ctx.fillStyle = '#fbf0d4';
    ctx.fillRect(0, 0, S, S);
    const boards = 12;
    const bh = S / boards;
    for (let i = 0; i < boards; i++) {
      const y = i * bh;
      ctx.fillStyle = i % 2 === 0 ? '#fcf3da' : '#f7e9c8';
      ctx.fillRect(0, y, S, bh - 2);
      const grad = ctx.createLinearGradient(0, y, 0, y + bh);
      grad.addColorStop(0.0, 'rgba(255, 255, 248, 0.22)');
      grad.addColorStop(0.68, 'rgba(255, 255, 248, 0.0)');
      grad.addColorStop(0.92, 'rgba(130, 92, 54, 0.24)');
      grad.addColorStop(1.0, 'rgba(98, 66, 36, 0.42)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, S, bh);
      // Fine painted timber grain streaks
      for (let g = 0; g < 3; g++) {
        ctx.fillStyle = `rgba(148, 112, 72, ${0.06 + rand() * 0.05})`;
        ctx.fillRect(0, y + 6 + g * 11, S, 1.2);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4, repeatY: 2, anisotropy});
}

function createRoofShingleTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(4191);
  if (ctx) {
    ctx.fillStyle = '#c86e5e';
    ctx.fillRect(0, 0, S, S);
    const rows = 8;
    const cols = 8;
    const rw = S / cols;
    const rh = S / rows;
    const shades = ['#d67d6d', '#dc8776', '#c86e5e', '#df8e7d', '#c26758'];
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (rw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const sx = c * rw + shift;
        const sy = r * rh;
        ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
        ctx.fillRect(sx + 1.5, sy + 1.5, rw - 3, rh - 3);
        const sg = ctx.createLinearGradient(0, sy, 0, sy + rh);
        sg.addColorStop(0.0, 'rgba(255, 232, 210, 0.20)');
        sg.addColorStop(0.75, 'rgba(0, 0, 0, 0.0)');
        sg.addColorStop(1.0, 'rgba(84, 34, 26, 0.34)');
        ctx.fillStyle = sg;
        ctx.fillRect(sx + 1.5, sy + 1.5, rw - 3, rh - 3);
      }
      ctx.fillStyle = 'rgba(92, 38, 30, 0.48)';
      ctx.fillRect(0, (r + 1) * rh - 3.5, S, 3.5);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 4.5, repeatY: 2.2, anisotropy});
}

function createKitchenTileTex(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(7102);
  if (ctx) {
    ctx.fillStyle = '#fbf4d4';
    ctx.fillRect(0, 0, W, H);
    const cols = 10;
    const rows = 4;
    const tw = W / cols;
    const th = H / rows;
    const shades = ['#f6e390', '#f9eb9f', '#f2dc82', '#faeda4'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
        ctx.fillRect(c * tw + 2.5, r * th + 2.5, tw - 5, th - 5);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.2, repeatY: 1, anisotropy});
}

function createBathTileTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dec09a';
    ctx.fillRect(0, 0, S, S);
    const n = 4;
    const step = S / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        ctx.fillStyle = '#fdf5e4';
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
      }
    }
    ctx.fillStyle = '#d4aa80';
    for (let r = 0; r <= n; r++) {
      for (let c = 0; c <= n; c++) {
        const cx = c * step;
        const cy = r * step;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 7);
        ctx.lineTo(cx + 7, cy);
        ctx.lineTo(cx, cy + 7);
        ctx.lineTo(cx - 7, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3.5, repeatY: 3.5, anisotropy});
}

function createLivingRugTex(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 384;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(4419);
  if (ctx) {
    ctx.fillStyle = '#f8ecd0';
    ctx.fillRect(0, 0, W, H);
    // Rich tufted woven wool yarn loops & cross-weave texture
    for (let y = 0; y < H; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(162, 126, 78, 0.14)' : 'rgba(255, 250, 236, 0.14)';
      ctx.fillRect(0, y, W, 1.5);
    }
    for (let x = 0; x < W; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? 'rgba(154, 118, 74, 0.13)' : 'rgba(255, 250, 236, 0.10)';
      ctx.fillRect(x, 0, 1.5, H);
    }
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(148, 110, 68, 0.10)' : 'rgba(255, 252, 240, 0.14)';
      ctx.fillRect(rand() * W, rand() * H, 3.5, 2.0);
    }
    // Warm honey-gold outer border with stitched inner bevel
    ctx.strokeStyle = '#dfae60';
    ctx.lineWidth = 24;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = 'rgba(128, 86, 40, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, W - 60, H - 60);
    // Warm apricot inner accent band
    ctx.strokeStyle = '#e59a68';
    ctx.lineWidth = 7;
    ctx.strokeRect(40, 40, W - 80, H - 80);
    // Soft woven olive-gold diamond motif with center tufts
    ctx.strokeStyle = 'rgba(164, 130, 78, 0.56)';
    ctx.lineWidth = 4;
    for (let y = 76; y < H - 70; y += 56) {
      for (let x = 76; x < W - 70; x += 56) {
        ctx.beginPath();
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + 16, y);
        ctx.lineTo(x, y + 16);
        ctx.lineTo(x - 16, y);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = 'rgba(196, 152, 92, 0.36)';
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createExitPlaqueTex(anisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 192;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff7df';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#d97a2b';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.fillStyle = '#e58632';
    ctx.fillRect(42, 34, W - 84, 54);
    ctx.fillStyle = '#fffdf7';
    ctx.font = 'bold 34px "Quicksand", "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← KELUAR', W * 0.5, 62);
    ctx.fillStyle = '#5b3922';
    ctx.font = 'bold 34px "Quicksand", "Nunito", system-ui, sans-serif';
    ctx.fillText('PETA KOTA 3D', W * 0.5, 134);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createRainbowPaintingTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e6f5fb';
    ctx.fillRect(0, 0, S, S);
    const arcs = [
      {r: 80, c: '#f49c94'},
      {r: 66, c: '#fad18c'},
      {r: 52, c: '#f6ea98'},
      {r: 38, c: '#a9dd9e'},
      {r: 24, c: '#a4d3f2'},
    ];
    for (const a of arcs) {
      ctx.strokeStyle = a.c;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(S / 2, S * 0.66, a.r, Math.PI, 0);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(S * 0.25, S * 0.7, 22, 0, Math.PI * 2);
    ctx.arc(S * 0.75, S * 0.7, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createPlayMatTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const colors = ['#f9d6c4', '#c7e8d8', '#fae8a6', '#cfe2f8'];
    const n = 4;
    const cell = S / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        ctx.fillStyle = colors[(r + c) % colors.length];
        ctx.fillRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6);
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createPaintedWoodTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(4141);
  if (ctx) {
    ctx.fillStyle = '#f2f1ec';
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 3) {
      const a = 0.03 + rand() * 0.045;
      ctx.fillStyle = rand() > 0.5 ? `rgba(182, 178, 170, ${a})` : `rgba(255, 255, 252, ${a})`;
      ctx.fillRect(0, y, S, 1.8);
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createStoneBrickTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(5252);
  if (ctx) {
    // Deep recessed mortar bed
    ctx.fillStyle = '#9c907c';
    ctx.fillRect(0, 0, S, S);
    const stones = ['#e6dcc8', '#ddd1ba', '#ece2ce', '#d5c7ae', '#e2d6bf'];
    const rows = 8;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      const ox = (r % 2) * 64;
      for (let c = -1; c < 5; c++) {
        const bx = c * 128 + ox + 5;
        const by = r * rh + 5;
        const bw = 118;
        const bh = rh - 10;
        ctx.fillStyle = stones[Math.floor(rand() * stones.length)];
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 5);
        ctx.fill();

        // Sunlit top bevel + shaded bottom masonry edge
        const bg = ctx.createLinearGradient(0, by, 0, by + bh);
        bg.addColorStop(0.0, 'rgba(255, 252, 244, 0.34)');
        bg.addColorStop(0.24, 'rgba(255, 252, 244, 0.0)');
        bg.addColorStop(0.78, 'rgba(88, 72, 54, 0.0)');
        bg.addColorStop(1.0, 'rgba(78, 62, 46, 0.32)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 5);
        ctx.fill();

        // Porous limestone stone speckle
        for (let sp = 0; sp < 14; sp++) {
          ctx.fillStyle =
            sp % 2 === 0 ? 'rgba(116, 98, 76, 0.16)' : 'rgba(255, 252, 242, 0.20)';
          ctx.fillRect(bx + 6 + rand() * (bw - 12), by + 4 + rand() * (bh - 8), 2.5, 2.2);
        }

        ctx.strokeStyle = 'rgba(92, 76, 58, 0.38)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 2.2);
  return tex;
}

function createMustardFloralTex(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  const rand = mulberry32(6363);
  if (ctx) {
    ctx.fillStyle = '#e8ca4a';
    ctx.fillRect(0, 0, S, S);
    // Crisp tactile woven linen crosshatch
    ctx.fillStyle = 'rgba(168, 134, 30, 0.20)';
    for (let i = 0; i < S; i += 6) {
      ctx.fillRect(i, 0, 1.8, S);
      ctx.fillRect(0, i, S, 1.8);
    }
    ctx.fillStyle = 'rgba(255, 240, 152, 0.14)';
    for (let i = 3; i < S; i += 6) {
      ctx.fillRect(i, 0, 1.2, S);
    }
    // Crisp hand-drawn botanical floral rings & leaves matching Bing's iconic mustard armchair
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const cx = (c + 0.5 + (r % 2) * 0.35) * (S / 6);
        const cy = (r + 0.5) * (S / 6);
        const rad = 14.5 + rand() * 4.5;
        ctx.strokeStyle = 'rgba(114, 92, 28, 0.72)';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(134, 108, 34, 0.62)';
        for (let p = 0; p < 6; p++) {
          const ang = (p / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * rad * 0.56, cy + Math.sin(ang) * rad * 0.56, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(92, 74, 22, 0.74)';
        ctx.beginPath();
        ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 2.4);
  return tex;
}

function createAbstractArtTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f5eb9e';
    ctx.fillRect(0, 0, S, S);
    // Bold organic Bing-style abstract shapes (coral pink, meadow green, warm ochre)
    ctx.fillStyle = '#e57b7e';
    ctx.beginPath();
    ctx.ellipse(92, 86, 42, 28, -0.4, 0, Math.PI * 2);
    ctx.ellipse(174, 152, 46, 26, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6db664';
    ctx.beginPath();
    ctx.ellipse(158, 72, 36, 24, 0.35, 0, Math.PI * 2);
    ctx.ellipse(84, 174, 40, 26, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b48a46';
    ctx.beginPath();
    ctx.arc(132, 128, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createPolkaCurtainTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e49642';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(248, 222, 166, 0.58)';
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.beginPath();
        ctx.arc((c + (r % 2) * 0.5) * 64 + 18, r * 52 + 24, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.2, 2.6);
  return tex;
}

/* ========================================================================== *
 * Unified Connected 2-Story Full 3D Rumah Halo Builder
 * ========================================================================== */

export function buildFull3DHaloHouse(
  floorY: number,
  maxAnisotropy = 4,
): Full3DHaloHouseHandle {
  const ctx = createFull3DRoomContext(
    'full3d_halo_house_connected',
    floorY,
    [-3.4, 2.6, -4.1, 2.5],
    [0, 3.25, 0.2],
  );

  // Shared sunny Bluey/Bing sky dome & surrounding backyard lawn + organic olive/sage/ochre garden trees (clear window sightline!)
  ctx.buildSkyAndBackyard({
    seed: 9104,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -19.5, z: -15.5, scale: 1.35, crownHex: 0x6ea252},
      {x: -20.5, z: -4.5, scale: 1.25, crownHex: 0x5c8c48},
      {x: -19.2, z: 7.5, scale: 1.28, crownHex: 0x7cb058},
      {x: -12.8, z: -21.2, scale: 1.25, crownHex: 0xdca44c},
      {x: 13.4, z: -20.8, scale: 1.28, crownHex: 0x66984e},
      {x: 19.6, z: -14.8, scale: 1.32, crownHex: 0x5a8c46},
      {x: 20.4, z: -2.2, scale: 1.24, crownHex: 0x76aa56},
      {x: 19.4, z: 8.6, scale: 1.22, crownHex: 0xd69e4a},
      {x: -13.5, z: 14.5, scale: 1.18, crownHex: 0x6ea252},
      {x: 14.2, z: 14.2, scale: 1.20, crownHex: 0x5c8c48},
    ],
  });

  // Expand sky dome for full 2-story house & elevated dollhouse cutaway angles + crisp Bluey/Bing sky palette
  const houseSkyCanvas = createProceduralCanvas(1024, 512);
  const paintHouseSky = (todId: TimeOfDayId) => {
    const sctx = houseSkyCanvas?.getContext('2d');
    if (!sctx) return;
    const W = 1024;
    const H = 512;
    const grad = sctx.createLinearGradient(0, 0, 0, H);
    if (todId === 'night') {
      grad.addColorStop(0.0, '#131d44');
      grad.addColorStop(0.35, '#203364');
      grad.addColorStop(0.58, '#2d457c');
      grad.addColorStop(0.75, '#3b5888');
      grad.addColorStop(1.0, '#2a3d56');
    } else if (todId === 'afternoon') {
      grad.addColorStop(0.0, '#5a8ad8');
      grad.addColorStop(0.32, '#9eb5e2');
      grad.addColorStop(0.54, '#f5c798');
      grad.addColorStop(0.72, '#fde0b6');
      grad.addColorStop(1.0, '#b8ce8e');
    } else if (todId === 'noon') {
      grad.addColorStop(0.0, '#44a0f6');
      grad.addColorStop(0.35, '#6cbdf9');
      grad.addColorStop(0.56, '#9cd7fe');
      grad.addColorStop(0.72, '#c8ecff');
      grad.addColorStop(1.0, '#9fc474');
    } else {
      // Crisp Brisbane Bluey/Bing sky blue extending well toward the horizon (never stark white!)
      grad.addColorStop(0.0, '#50a6f4');
      grad.addColorStop(0.34, '#72c0fb');
      grad.addColorStop(0.55, '#9ed7fd');
      grad.addColorStop(0.70, '#c6e9ff');
      grad.addColorStop(1.0, '#a6cb78');
    }
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, W, H);

    if (todId === 'night') {
      const rand = mulberry32(8181);
      sctx.fillStyle = '#fff5cc';
      for (let i = 0; i < 160; i++) {
        sctx.beginPath();
        sctx.arc(rand() * W, rand() * H * 0.56, 1.1 + rand() * 2.1, 0, Math.PI * 2);
        sctx.fill();
      }
    } else {
      // Softly spaced storybook cumulus clouds high enough to leave crisp blue sky visible
      sctx.fillStyle =
        todId === 'afternoon' ? 'rgba(255, 240, 224, 0.88)' : 'rgba(255, 255, 255, 0.88)';
      const clouds = [
        {x: W * 0.14, y: H * 0.36, s: 1.35},
        {x: W * 0.36, y: H * 0.32, s: 1.45},
        {x: W * 0.58, y: H * 0.38, s: 1.25},
        {x: W * 0.82, y: H * 0.34, s: 1.4},
      ];
      for (const c of clouds) {
        sctx.beginPath();
        sctx.arc(c.x, c.y, 26 * c.s, 0, Math.PI * 2);
        sctx.arc(c.x + 28 * c.s, c.y + 6 * c.s, 21 * c.s, 0, Math.PI * 2);
        sctx.arc(c.x - 28 * c.s, c.y + 8 * c.s, 20 * c.s, 0, Math.PI * 2);
        sctx.arc(c.x + 6 * c.s, c.y - 10 * c.s, 20 * c.s, 0, Math.PI * 2);
        sctx.fill();
      }
    }
  };
  paintHouseSky('morning');
  const houseSkyTex = ctx.trackTex(makeCanvasTexture(houseSkyCanvas, {srgb: true}));
  houseSkyTex.wrapS = THREE.ClampToEdgeWrapping;
  houseSkyTex.wrapT = THREE.ClampToEdgeWrapping;

  const existingSky = ctx.root.getObjectByName('backyard_sky_dome') as THREE.Mesh | undefined;
  if (existingSky) {
    existingSky.scale.setScalar(2.45);
    existingSky.position.set(0, 8.0, 0);
    const mat = existingSky.material as THREE.MeshBasicMaterial;
    if (mat) {
      mat.map = houseSkyTex;
      mat.needsUpdate = true;
    }
  }

  // Procedural Textures (warm golden honey-oak planks + crisp tactile fabrics)
  const livingFloorTex = ctx.trackTex(
    createPlankTex(maxAnisotropy, '#ebb064', ['#ebb064', '#f1bc74', '#e2a254', '#f4c47e'], 'rgba(156,94,42,0.48)', 101),
  );
  const kitchenFloorTex = ctx.trackTex(
    createPlankTex(maxAnisotropy, '#e8a85c', ['#e8a85c', '#efb66e', '#df9d50', '#f2be78'], 'rgba(150,88,38,0.50)', 102),
  );
  const bedFloorTex = ctx.trackTex(
    createPlankTex(maxAnisotropy, '#e8b272', ['#e8b272', '#efbc82', '#e0a664', '#f2c48c'], 'rgba(148,90,44,0.46)', 103),
  );
  const bathFloorTex = ctx.trackTex(createBathTileTex(maxAnisotropy));
  const kitchenTileTex = ctx.trackTex(createKitchenTileTex(maxAnisotropy));
  const bedStripeTex = ctx.trackTex(
    createStripeWallTex(maxAnisotropy, '#f8eeae', '#dce5b8', 'rgba(196,178,128,0.32)', 8, 2.6),
  );
  const bathStripeTex = ctx.trackTex(
    createStripeWallTex(maxAnisotropy, '#bce4dc', '#cdeee7', 'rgba(140,188,180,0.28)', 8, 2.4),
  );
  const sidingTex = ctx.trackTex(createClapboardSidingTex(maxAnisotropy));
  const roofTex = ctx.trackTex(createRoofShingleTex(maxAnisotropy));
  const livingRugTex = ctx.trackTex(createLivingRugTex(maxAnisotropy));
  const playMatTex = ctx.trackTex(createPlayMatTex(maxAnisotropy));
  const rainbowTex = ctx.trackTex(createRainbowPaintingTex(maxAnisotropy));
  const exitPlaqueTex = ctx.trackTex(createExitPlaqueTex(maxAnisotropy));
  const glassTex = ctx.trackTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(212, 238, 255, 0.12)'));
  const paintedWoodTex = ctx.trackTex(createPaintedWoodTex(maxAnisotropy));
  const stoneBrickTex = ctx.trackTex(createStoneBrickTex(maxAnisotropy));
  const mustardFloralTex = ctx.trackTex(createMustardFloralTex(maxAnisotropy));
  const abstractArtTex = ctx.trackTex(createAbstractArtTex(maxAnisotropy));
  const polkaCurtainTex = ctx.trackTex(createPolkaCurtainTex(maxAnisotropy));
  const plasterWallTex = ctx.trackTex(createPlasterWallTex(maxAnisotropy));
  const wovenFabricTex = ctx.trackTex(createWovenFabricTex(maxAnisotropy));
  const oakGrainTex = ctx.trackTex(createOakGrainTex(maxAnisotropy));

  const woodInk = 0x8f5b35;
  const trimInk = 0xb89674;

  // Shared Storybook/Bing Materials (textured lime-plaster walls, tactile woven fabrics, satin oak woodgrain)
  const creamWallMat = ctx.createCelMat({colorHex: 0xfcf0c0, map: plasterWallTex, shadowTintHex: 0xd4ae72, flatness: 0.72});
  const warmPeachWallMat = ctx.createCelMat({colorHex: 0xfce6bd, map: plasterWallTex, shadowTintHex: 0xd6aa74, flatness: 0.72});
  const kitchenSageWallMat = ctx.createCelMat({colorHex: 0xc8d8b6, map: plasterWallTex, shadowTintHex: 0x9ab086, flatness: 0.72});
  const playroomWallMat = ctx.createCelMat({colorHex: 0xfcefbf, map: plasterWallTex, shadowTintHex: 0xd8b67c, flatness: 0.74});
  const bedWallMat = ctx.createCelMat({colorHex: 0xffffff, map: bedStripeTex, shadowTintHex: 0xdcc492, flatness: 0.74});
  const bathWallMat = ctx.createCelMat({colorHex: 0xffffff, map: bathStripeTex, shadowTintHex: 0x98c2b8, flatness: 0.74});
  const naokiWallMat = ctx.createCelMat({colorHex: 0xf8e8c0, map: plasterWallTex, shadowTintHex: 0xd0b484, flatness: 0.72});
  const sidingMat = ctx.createCelMat({colorHex: 0xffffff, map: sidingTex, shadowTintHex: 0xdac49c, flatness: 0.70, isOutdoor: true});
  const roofMat = ctx.createCelMat({colorHex: 0xffffff, map: roofTex, shadowTintHex: 0xac5448, flatness: 0.60, isOutdoor: true});
  const chimneyMat = ctx.createCelMat({colorHex: 0xc87464, map: stoneBrickTex, shadowTintHex: 0x9a4c40, flatness: 0.64, isOutdoor: true});

  const wainscotPeachMat = ctx.createCelMat({colorHex: 0xf8c8a0, map: paintedWoodTex, shadowTintHex: 0xdca67e, flatness: 0.72, surfaceType: 'satin'});
  const creamTrimMat = ctx.createCelMat({colorHex: 0xfffdf6, map: paintedWoodTex, shadowTintHex: 0xc8beac, flatness: 0.56, surfaceType: 'satin'});
  const baseboardMat = ctx.createCelMat({colorHex: 0xfaf7ee, map: paintedWoodTex, shadowTintHex: 0xc2b8a4, flatness: 0.54, surfaceType: 'satin'});
  const brassMat = ctx.createCelMat({colorHex: 0xb6862a, shadowTintHex: 0x725014, flatness: 0.28, surfaceType: 'metal'});
  const walnutMat = ctx.createCelMat({colorHex: 0x724828, map: oakGrainTex, shadowTintHex: 0x422612, flatness: 0.48, surfaceType: 'satin'});
  const alcoveBackMat = ctx.createCelMat({colorHex: 0xc2b08c, map: plasterWallTex, shadowTintHex: 0x7e6e52, flatness: 0.64});
  const creviceShadowMat = ctx.createCelMat({colorHex: 0x74624c, map: plasterWallTex, shadowTintHex: 0x4c3d2c, flatness: 0.74});
  const castIronMat = ctx.createCelMat({colorHex: 0x42454a, shadowTintHex: 0x24262a, flatness: 0.36, surfaceType: 'metal'});
  const deepPineMat = ctx.createCelMat({colorHex: 0x3b7630, shadowTintHex: 0x224c1b, flatness: 0.52});
  const crimsonMat = ctx.createCelMat({colorHex: 0xd44038, map: wovenFabricTex, shadowTintHex: 0x942420, flatness: 0.56, surfaceType: 'fabric'});
  const stoneBrickMat = ctx.createCelMat({colorHex: 0xffffff, map: stoneBrickTex, shadowTintHex: 0xaea084, flatness: 0.62});
  const mustardFloralMat = ctx.createCelMat({colorHex: 0xffffff, map: mustardFloralTex, shadowTintHex: 0xb08c28, flatness: 0.52, surfaceType: 'fabric'});
  const abstractArtMat = ctx.createCelMat({colorHex: 0xffffff, map: abstractArtTex, shadowTintHex: 0xd6caa2, flatness: 0.82});
  const polkaCurtainMat = ctx.createCelMat({colorHex: 0xffffff, map: polkaCurtainTex, shadowTintHex: 0xb46c24, flatness: 0.58, surfaceType: 'fabric'});
  const ceilingMat = ctx.createCelMat({colorHex: 0xfff7e2, map: plasterWallTex, shadowTintHex: 0xe6d6b4, flatness: 0.84});
  const oakMat = ctx.createCelMat({colorHex: 0xe8a458, map: oakGrainTex, shadowTintHex: 0xc07c38, flatness: 0.56, surfaceType: 'satin'});
  const oakLightMat = ctx.createCelMat({colorHex: 0xf2bc78, map: oakGrainTex, shadowTintHex: 0xce9452, flatness: 0.60, surfaceType: 'satin'});
  const oakDarkMat = ctx.createCelMat({colorHex: 0xc27a3e, map: oakGrainTex, shadowTintHex: 0x945626, flatness: 0.54, surfaceType: 'satin'});
  // Warm cozy olive-sage upholstery harmonizing effortlessly with buttery cream walls & warm oak
  const sofaSageMat = ctx.createCelMat({colorHex: 0xa8c69f, map: wovenFabricTex, shadowTintHex: 0x76966e, flatness: 0.58, surfaceType: 'fabric'});
  const loungeMintMat = ctx.createCelMat({colorHex: 0xb4cfb0, map: wovenFabricTex, shadowTintHex: 0x809e7c, flatness: 0.58, surfaceType: 'fabric'});
  const coralMat = ctx.createCelMat({colorHex: 0xf28e70, map: wovenFabricTex, shadowTintHex: 0xc9684e, flatness: 0.60, surfaceType: 'fabric'});
  const butterYellowMat = ctx.createCelMat({colorHex: 0xfde276, map: wovenFabricTex, shadowTintHex: 0xd8b44c, flatness: 0.60, surfaceType: 'fabric'});
  const skyBlueMat = ctx.createCelMat({colorHex: 0x88bce2, shadowTintHex: 0x6092ba, flatness: 0.64});
  const lilacMat = ctx.createCelMat({colorHex: 0xd8c2de, map: wovenFabricTex, shadowTintHex: 0xb298bc, flatness: 0.62, surfaceType: 'fabric'});
  const blushMat = ctx.createCelMat({colorHex: 0xf4ac96, map: wovenFabricTex, shadowTintHex: 0xcc826e, flatness: 0.60, surfaceType: 'fabric'});
  const leafGreenMat = ctx.createCelMat({colorHex: 0x7ab85a, shadowTintHex: 0x548a3e, flatness: 0.62});
  const porcelainMat = ctx.createCelMat({colorHex: 0xfffbf0, map: wovenFabricTex, shadowTintHex: 0xded2ba, flatness: 0.62, surfaceType: 'fabric'});
  const waterMat = ctx.createCelMat({colorHex: 0xb4e4f2, shadowTintHex: 0x8ec4d8, flatness: 0.85});
  const lampGlowMat = ctx.createCelMat({colorHex: 0xfff2b8, shadowTintHex: 0xebd492, flatness: 0.88, emissiveBoost: 0.42});
  ctx.registerEmissiveLampMat(lampGlowMat, 0.40, 1.0);
  const fireEmberMat = ctx.createCelMat({colorHex: 0xffa644, shadowTintHex: 0xe66a22, flatness: 0.90, emissiveBoost: 0.68});
  ctx.registerEmissiveLampMat(fireEmberMat, 0.68, 1.0);

  const livingFloorMat = ctx.createCelMat({colorHex: 0xffffff, map: livingFloorTex, shadowTintHex: 0xdda86c, flatness: 0.84, sunPool: true, surfaceType: 'satin'});
  const kitchenFloorMat = ctx.createCelMat({colorHex: 0xffffff, map: kitchenFloorTex, shadowTintHex: 0xd6a064, flatness: 0.84, sunPool: true, surfaceType: 'satin'});
  const bedFloorMat = ctx.createCelMat({colorHex: 0xffffff, map: bedFloorTex, shadowTintHex: 0xd8a670, flatness: 0.84, surfaceType: 'satin'});
  const bathFloorMat = ctx.createCelMat({colorHex: 0xffffff, map: bathFloorTex, shadowTintHex: 0xdec6a4, flatness: 0.84, surfaceType: 'satin'});
  const kitchenTileMat = ctx.createCelMat({colorHex: 0xffffff, map: kitchenTileTex, shadowTintHex: 0xe4ce78, flatness: 0.82, surfaceType: 'satin'});
  const patioDeckMat = ctx.createCelMat({colorHex: 0xdfa66e, map: oakGrainTex, shadowTintHex: 0xbe8450, flatness: 0.74, isOutdoor: true, surfaceType: 'satin'});
  const stoneWalkMat = ctx.createCelMat({colorHex: 0xe8dfd0, map: plasterWallTex, shadowTintHex: 0xc8beb0, flatness: 0.78, isOutdoor: true});
  const fenceMat = ctx.createCelMat({colorHex: 0xf8f4e8, map: paintedWoodTex, shadowTintHex: 0xd6d2c6, flatness: 0.74, isOutdoor: true, surfaceType: 'satin'});

  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.28,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // Architectural Cutaway Layer Groups
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'halo_house_garden_exterior';
  ctx.root.add(gardenGroup);

  const floor1Group = new THREE.Group();
  floor1Group.name = 'halo_house_floor1';
  ctx.root.add(floor1Group);

  const floor1CeilingGroup = new THREE.Group();
  floor1CeilingGroup.name = 'halo_house_floor1_ceiling';
  ctx.root.add(floor1CeilingGroup);

  const floor2Group = new THREE.Group();
  floor2Group.name = 'halo_house_floor2';
  ctx.root.add(floor2Group);

  const roofGroup = new THREE.Group();
  roofGroup.name = 'halo_house_roof_and_f2_ceiling';
  ctx.root.add(roofGroup);

  const walkFloorMeshes: THREE.Object3D[] = [];
  const portalHitMeshes: THREE.Object3D[] = [];

  // Reusable architectural wall builder with real carved doorways, archways & windows!
  const buildWallAlongX = (
    parent: THREE.Object3D,
    zCoord: number,
    xMin: number,
    xMax: number,
    baseY: number,
    wallH: number,
    thickness: number,
    mat: THREE.Material,
    openings: WallOpeningSpec[] = [],
  ) => {
    const sorted = [...openings].sort((a, b) => a.min - b.min);
    let curX = xMin;
    for (const op of sorted) {
      if (op.min > curX + 0.02) {
        const segW = op.min - curX;
        ctx.addBox(parent, segW, wallH, thickness, mat, curX + segW * 0.5, baseY + wallH * 0.5, zCoord, null);
        if (mat !== sidingMat) {
          ctx.addBox(parent, segW, 0.22, thickness + 0.05, baseboardMat, curX + segW * 0.5, baseY + 0.11, zCoord, null);
        }
      }
      const opW = op.max - op.min;
      const opMid = (op.min + op.max) * 0.5;
      if (op.bottomY > 0.02) {
        ctx.addBox(parent, opW, op.bottomY, thickness, mat, opMid, baseY + op.bottomY * 0.5, zCoord, null);
        if (mat !== sidingMat) {
          ctx.addBox(parent, opW, 0.22, thickness + 0.05, baseboardMat, opMid, baseY + 0.11, zCoord, null);
        }
      }
      if (op.topY < wallH - 0.02) {
        const hdrH = wallH - op.topY;
        ctx.addBox(parent, opW, hdrH, thickness, mat, opMid, baseY + op.topY + hdrH * 0.5, zCoord, null);
      }
      const fMat = op.frameMat ?? oakMat;
      const opH = op.topY - op.bottomY;
      // Left & right solid jambs framing the real opening
      ctx.addBox(parent, 0.14, opH, thickness + 0.09, fMat, op.min + 0.06, baseY + op.bottomY + opH * 0.5, zCoord, woodInk);
      ctx.addBox(parent, 0.14, opH, thickness + 0.09, fMat, op.max - 0.06, baseY + op.bottomY + opH * 0.5, zCoord, woodInk);
      ctx.addBox(parent, opW + 0.14, 0.14, thickness + 0.11, fMat, opMid, baseY + op.topY + 0.03, zCoord, woodInk);
      if (op.bottomY > 0.05) {
        ctx.addBox(
          parent,
          opW + 0.2,
          0.11,
          thickness + 0.18,
          op.sillCounterMat ?? fMat,
          opMid,
          baseY + op.bottomY,
          zCoord,
          woodInk,
        );
      }
      if (op.glassMat) {
        const pane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(opW - 0.18, opH - 0.14)), op.glassMat);
        pane.position.set(opMid, baseY + op.bottomY + opH * 0.5, zCoord);
        parent.add(pane);
        ctx.addBox(parent, 0.08, opH - 0.1, 0.08, fMat, opMid, baseY + op.bottomY + opH * 0.5, zCoord, null);
        ctx.addBox(parent, opW - 0.16, 0.09, 0.09, fMat, opMid, baseY + op.bottomY + opH * 0.48, zCoord, null);
        // Sculpted Bing-style antique brass casement handles on BOTH middle transom & lower window rails!
        const hYLow = baseY + op.bottomY + 0.11;
        const hYMid = baseY + op.bottomY + opH * 0.48 + 0.08;
        const hOff = Math.min(opW * 0.24, 0.48);
        const hZ = zCoord + thickness * 0.5 + 0.06;
        ctx.addRoundedBox(parent, 0.22, 0.065, 0.08, 0.025, brassMat, opMid - hOff, hYLow, hZ, null);
        ctx.addRoundedBox(parent, 0.22, 0.065, 0.08, 0.025, brassMat, opMid + hOff, hYLow, hZ, null);
        ctx.addRoundedBox(parent, 0.22, 0.065, 0.08, 0.025, brassMat, opMid - hOff, hYMid, hZ, null);
        ctx.addRoundedBox(parent, 0.22, 0.065, 0.08, 0.025, brassMat, opMid + hOff, hYMid, hZ, null);
      }
      curX = Math.max(curX, op.max);
    }
    if (xMax > curX + 0.02) {
      const segW = xMax - curX;
      ctx.addBox(parent, segW, wallH, thickness, mat, curX + segW * 0.5, baseY + wallH * 0.5, zCoord, null);
      if (mat !== sidingMat) {
        ctx.addBox(parent, segW, 0.22, thickness + 0.05, baseboardMat, curX + segW * 0.5, baseY + 0.11, zCoord, null);
      }
    }
  };

  const buildWallAlongZ = (
    parent: THREE.Object3D,
    xCoord: number,
    zMin: number,
    zMax: number,
    baseY: number,
    wallH: number,
    thickness: number,
    mat: THREE.Material,
    openings: WallOpeningSpec[] = [],
  ) => {
    const sorted = [...openings].sort((a, b) => a.min - b.min);
    let curZ = zMin;
    for (const op of sorted) {
      if (op.min > curZ + 0.02) {
        const segD = op.min - curZ;
        ctx.addBox(parent, thickness, wallH, segD, mat, xCoord, baseY + wallH * 0.5, curZ + segD * 0.5, null);
        if (mat !== sidingMat) {
          ctx.addBox(parent, thickness + 0.05, 0.22, segD, baseboardMat, xCoord, baseY + 0.11, curZ + segD * 0.5, null);
        }
      }
      const opD = op.max - op.min;
      const opMid = (op.min + op.max) * 0.5;
      if (op.bottomY > 0.02) {
        ctx.addBox(parent, thickness, op.bottomY, opD, mat, xCoord, baseY + op.bottomY * 0.5, opMid, null);
        if (mat !== sidingMat) {
          ctx.addBox(parent, thickness + 0.05, 0.22, opD, baseboardMat, xCoord, baseY + 0.11, opMid, null);
        }
      }
      if (op.topY < wallH - 0.02) {
        const hdrH = wallH - op.topY;
        ctx.addBox(parent, thickness, hdrH, opD, mat, xCoord, baseY + op.topY + hdrH * 0.5, opMid, null);
      }
      const fMat = op.frameMat ?? oakMat;
      const opH = op.topY - op.bottomY;
      ctx.addBox(parent, thickness + 0.09, opH, 0.14, fMat, xCoord, baseY + op.bottomY + opH * 0.5, op.min + 0.06, woodInk);
      ctx.addBox(parent, thickness + 0.09, opH, 0.14, fMat, xCoord, baseY + op.bottomY + opH * 0.5, op.max - 0.06, woodInk);
      ctx.addBox(parent, thickness + 0.11, 0.14, opD + 0.14, fMat, xCoord, baseY + op.topY + 0.03, opMid, woodInk);
      if (op.bottomY > 0.05) {
        ctx.addBox(
          parent,
          thickness + 0.2,
          0.11,
          opD + 0.18,
          op.sillCounterMat ?? fMat,
          xCoord,
          baseY + op.bottomY,
          opMid,
          woodInk,
        );
      }
      if (op.glassMat) {
        const pane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(opD - 0.18, opH - 0.14)), op.glassMat);
        pane.rotation.y = Math.PI / 2;
        pane.position.set(xCoord, baseY + op.bottomY + opH * 0.5, opMid);
        parent.add(pane);
        ctx.addBox(parent, 0.08, opH - 0.1, 0.08, fMat, xCoord, baseY + op.bottomY + opH * 0.5, opMid, null);
        ctx.addBox(parent, 0.08, 0.08, opD - 0.16, fMat, xCoord, baseY + op.bottomY + opH * 0.56, opMid, null);
        const hY = baseY + op.bottomY + 0.11;
        const hSide = xCoord < 0 ? xCoord + thickness * 0.5 + 0.05 : xCoord - thickness * 0.5 - 0.05;
        ctx.addRoundedBox(parent, 0.06, 0.05, 0.18, 0.02, brassMat, hSide, hY, opMid - 0.38, null);
        ctx.addRoundedBox(parent, 0.06, 0.05, 0.18, 0.02, brassMat, hSide, hY, opMid + 0.38, null);
      }
      curZ = Math.max(curZ, op.max);
    }
    if (zMax > curZ + 0.02) {
      const segD = zMax - curZ;
      ctx.addBox(parent, thickness, wallH, segD, mat, xCoord, baseY + wallH * 0.5, curZ + segD * 0.5, null);
      if (mat !== sidingMat) {
        ctx.addBox(parent, thickness + 0.05, 0.22, segD, baseboardMat, xCoord, baseY + 0.11, curZ + segD * 0.5, null);
      }
    }
  };

  /* ======================================================================== *
   * 1. EXTERIOR FRONT PORCH, U-COURTYARD PATIO DECK & PICKET FENCE GARDEN
   * ======================================================================== */

  // Extended lush meadow & distant rolling Bluey pastel hills (eliminates hard grass circle edge in wide views!)
  const wideLawnMat = ctx.createCelMat({
    colorHex: 0xaecf74,
    shadowTintHex: 0x729f78,
    flatness: 0.82,
    isOutdoor: true,
  });
  const wideLawn = new THREE.Mesh(ctx.trackGeo(new THREE.CircleGeometry(86, 48)), wideLawnMat);
  wideLawn.rotation.x = -Math.PI / 2;
  wideLawn.position.set(0, -0.09, 0);
  gardenGroup.add(wideLawn);

  const farHillGreenMat = ctx.createCelMat({colorHex: 0x9ac684, shadowTintHex: 0x78a878, flatness: 0.86, isOutdoor: true});
  const farHillBlueMat = ctx.createCelMat({colorHex: 0xaacae4, shadowTintHex: 0x8eb2d2, flatness: 0.88, isOutdoor: true});
  const hillSpecs: Array<[number, number, number, number, THREE.Material]> = [
    [-46, -42, 22, 6.2, farHillGreenMat],
    [-14, -52, 26, 7.0, farHillBlueMat],
    [22, -48, 24, 6.5, farHillGreenMat],
    [52, -32, 22, 5.8, farHillBlueMat],
    [-54, -8, 22, 5.6, farHillBlueMat],
    [54, 10, 22, 5.4, farHillGreenMat],
    [-44, 34, 24, 5.5, farHillGreenMat],
    [42, 38, 24, 5.8, farHillBlueMat],
  ];
  for (const [hx, hz, hr, hh, hmat] of hillSpecs) {
    const hill = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(hr, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), hmat);
    hill.scale.set(1.2, hh / hr, 0.9);
    hill.position.set(hx, -0.4, hz);
    gardenGroup.add(hill);
  }

  // Foundation plinth lifting house cleanly above lawn
  ctx.addBox(gardenGroup, 29.8, 0.24, 10.4, stoneWalkMat, 0, -0.14, 0, trimInk);
  ctx.addBox(gardenGroup, 9.6, 0.24, 9.2, stoneWalkMat, -9.6, -0.14, -9.4, trimInk);
  ctx.addBox(gardenGroup, 10.0, 0.24, 9.2, stoneWalkMat, 9.8, -0.14, -9.4, trimInk);
  ctx.addBox(gardenGroup, 10.2, 0.24, 4.6, stoneWalkMat, 0, -0.14, -7.1, trimInk);

  // Sunny Wrap-Around Front Porch Veranda (South side, z: 5.0..7.2)
  ctx.addBox(gardenGroup, 29.6, 0.22, 2.25, patioDeckMat, 0, -0.09, 6.1, woodInk);
  for (const sx of [-2.2, 0, 2.2]) {
    ctx.addBox(gardenGroup, 2.1, 0.08, 0.55, stoneWalkMat, sx, -0.04, 7.6, trimInk);
  }
  ctx.addBox(gardenGroup, 3.6, 0.04, 5.2, stoneWalkMat, 0, -0.04, 10.4, trimInk);
  // Charming Queenslander Front Entry Door centered over the porch steps (z = +5.11)
  const frontDoor = new THREE.Group();
  frontDoor.position.set(0, 0, 5.11);
  gardenGroup.add(frontDoor);
  ctx.addBox(frontDoor, 1.48, 2.38, 0.14, creamTrimMat, 0, 1.19, 0, trimInk);
  ctx.addBox(frontDoor, 1.2, 2.16, 0.08, sofaSageMat, 0, 1.1, 0.05, 0x528876);
  ctx.addBox(frontDoor, 0.82, 0.72, 0.06, waterMat, 0, 1.62, 0.08, trimInk);
  ctx.addBox(frontDoor, 0.82, 0.78, 0.05, loungeMintMat, 0, 0.62, 0.08, 0x528876);
  ctx.addSphere(frontDoor, 0.06, butterYellowMat, 0.44, 1.08, 0.13, woodInk);
  // Porch cream posts & front railings (leaving central entry stairs open!)
  for (const px of [-14.4, -9.6, -5.0, -2.2, 2.2, 5.0, 9.6, 14.4]) {
    ctx.addBox(gardenGroup, 0.2, 3.85, 0.2, creamTrimMat, px, 1.92, 7.05, trimInk);
  }
  ctx.addBox(gardenGroup, 12.2, 0.12, 0.14, creamTrimMat, -8.3, 0.92, 7.05, trimInk);
  ctx.addBox(gardenGroup, 12.2, 0.12, 0.14, creamTrimMat, 8.3, 0.92, 7.05, trimInk);
  for (let bx = -14.0; bx <= -2.6; bx += 0.65) {
    ctx.addBox(gardenGroup, 0.07, 0.85, 0.07, creamTrimMat, bx, 0.45, 7.05, null);
  }
  for (let bx = 2.6; bx <= 14.0; bx += 0.65) {
    ctx.addBox(gardenGroup, 0.07, 0.85, 0.07, creamTrimMat, bx, 0.45, 7.05, null);
  }

  // U-Shaped Rear Backyard Courtyard Wooden Patio Deck (x: -5..+5, z: -13.8..-9.2)
  ctx.addBox(gardenGroup, 9.9, 0.16, 4.55, patioDeckMat, 0, -0.06, -11.5, woodInk);
  // Cozy backyard patio table & 2 chairs tucked to East side of deck so Living Room window looks straight onto Bing's neighbor cottages!
  const patioX = 2.65;
  ctx.addCyl(gardenGroup, 0.78, 0.78, 0.08, 20, oakLightMat, patioX, 0.78, -11.6, woodInk);
  ctx.addCyl(gardenGroup, 0.08, 0.11, 0.76, 12, oakDarkMat, patioX, 0.38, -11.6, woodInk);
  for (const cx of [patioX - 1.08, patioX + 1.08]) {
    ctx.addBox(gardenGroup, 0.52, 0.08, 0.5, sofaSageMat, cx, 0.48, -11.6, woodInk);
    ctx.addBox(gardenGroup, 0.07, 0.48, 0.07, oakMat, cx - 0.18, 0.24, -11.8, woodInk);
    ctx.addBox(gardenGroup, 0.07, 0.48, 0.07, oakMat, cx + 0.18, 0.24, -11.8, woodInk);
    ctx.addBox(gardenGroup, 0.07, 0.48, 0.07, oakMat, cx - 0.18, 0.24, -11.4, woodInk);
    ctx.addBox(gardenGroup, 0.07, 0.48, 0.07, oakMat, cx + 0.18, 0.24, -11.4, woodInk);
  }

  // Surrounding Backyard Garden Fence (warm low timber fence at back so neighbor houses & emerald door shine clearly through windows!)
  const fenceBackZ = -17.0;
  const woodFenceMat = ctx.createCelMat({colorHex: 0xc99c6e, shadowTintHex: 0x946c44, flatness: 0.66, isOutdoor: true});
  ctx.addBox(gardenGroup, 36.0, 0.09, 0.08, woodFenceMat, 0, 0.42, fenceBackZ, trimInk);
  ctx.addBox(gardenGroup, 36.0, 0.09, 0.08, woodFenceMat, 0, 0.92, fenceBackZ, trimInk);
  for (let fx = -17.6; fx <= 17.6; fx += 0.56) {
    ctx.addBox(gardenGroup, 0.28, 1.15, 0.06, woodFenceMat, fx, 0.58, fenceBackZ + 0.04, null);
  }
  for (const sideX of [-18.0, 18.0]) {
    ctx.addBox(gardenGroup, 0.08, 0.1, 24.4, fenceMat, sideX, 0.55, -4.8, trimInk);
    ctx.addBox(gardenGroup, 0.08, 0.1, 24.4, fenceMat, sideX, 1.2, -4.8, trimInk);
    for (let fz = -16.8; fz <= 7.2; fz += 0.68) {
      ctx.addBox(gardenGroup, 0.06, 1.48, 0.26, fenceMat, sideX, 0.74, fz, null);
    }
  }

  // ========================================================================
  // COZY BING-INSPIRED STORYBOOK NEIGHBORHOOD STREET RIGHT OUTSIDE WINDOWS!
  // Authentic sweeping curved-gable pastel stucco cottages (warm buttercream
  // with emerald-green front door, terracotta-apricot, blush-putty with slate
  // blue door & steps, sage-cream) + organic leafy trees visible right through
  // Living Room, Back Hallway, Kitchen & L2 Bedroom windows!
  // ========================================================================
  const streetMat = ctx.createCelMat({colorHex: 0xd8cec0, shadowTintHex: 0xb6ac9e, flatness: 0.84, isOutdoor: true});
  const sidewalkMat = ctx.createCelMat({colorHex: 0xe6dfd2, shadowTintHex: 0xc4bcb0, flatness: 0.82, isOutdoor: true});
  const neighborRoofSlate = ctx.createCelMat({colorHex: 0x626770, shadowTintHex: 0x42464e, flatness: 0.56, isOutdoor: true});
  const neighborRoofTerra = ctx.createCelMat({colorHex: 0xb66248, shadowTintHex: 0x82422e, flatness: 0.56, isOutdoor: true});
  const neighborWinGlass = ctx.createCelMat({colorHex: 0x8fb4bc, shadowTintHex: 0x64858d, flatness: 0.72, isOutdoor: true});
  const doorEmeraldMat = ctx.createCelMat({colorHex: 0x267e50, shadowTintHex: 0x165434, flatness: 0.56, isOutdoor: true});
  const doorCobaltMat = ctx.createCelMat({colorHex: 0x2f5f92, shadowTintHex: 0x1e4066, flatness: 0.56, isOutdoor: true});
  const doorBerryMat = ctx.createCelMat({colorHex: 0xb84644, shadowTintHex: 0x822c2a, flatness: 0.56, isOutdoor: true});
  const neighborCreamStucco = ctx.createCelMat({colorHex: 0xebd99e, shadowTintHex: 0xc2b076, flatness: 0.66, isOutdoor: true});
  const neighborTerraStucco = ctx.createCelMat({colorHex: 0xdc825a, shadowTintHex: 0xb05e3c, flatness: 0.66, isOutdoor: true});
  const neighborBlushStucco = ctx.createCelMat({colorHex: 0xe2d0d4, shadowTintHex: 0xbaa8ae, flatness: 0.66, isOutdoor: true});
  const neighborSageStucco = ctx.createCelMat({colorHex: 0xc8d8aa, shadowTintHex: 0x9eb084, flatness: 0.66, isOutdoor: true});
  const winGreenTrimMat = ctx.createCelMat({colorHex: 0x6ba680, shadowTintHex: 0x4a785a, flatness: 0.60, isOutdoor: true});
  const winTerrTrimMat = ctx.createCelMat({colorHex: 0xd46a52, shadowTintHex: 0x9e4836, flatness: 0.60, isOutdoor: true});
  const autumnTreeMat = ctx.createCelMat({colorHex: 0xe2a246, shadowTintHex: 0xb27424, flatness: 0.60, isOutdoor: true});
  const lushTreeMat = ctx.createCelMat({colorHex: 0x5c9648, shadowTintHex: 0x3b682e, flatness: 0.60, isOutdoor: true});
  const ironRailMat = ctx.createCelMat({colorHex: 0x62686e, shadowTintHex: 0x3e4246, flatness: 0.54, isOutdoor: true});

  // Cozy residential street lane directly behind & alongside Rumah Halo
  ctx.addBox(gardenGroup, 68, 0.05, 4.2, streetMat, 0, -0.04, -19.8, null);
  ctx.addBox(gardenGroup, 68, 0.1, 1.25, sidewalkMat, 0, -0.01, -22.2, null);
  ctx.addBox(gardenGroup, 68, 0.1, 1.0, sidewalkMat, 0, -0.01, -17.5, null);

  const addBingNeighborCottage = (opts: {
    x: number;
    z: number;
    rotY: number;
    w: number;
    h: number;
    d: number;
    archRise: number;
    skew?: number;
    wallMat: THREE.Material;
    roofMat: THREE.Material;
    doorMat: THREE.Material;
    winTrimMat?: THREE.Material;
    hasSteps?: boolean;
  }) => {
    const g = new THREE.Group();
    g.position.set(opts.x, 0, opts.z);
    g.rotation.y = opts.rotY;
    gardenGroup.add(g);

    const wTrim = opts.winTrimMat ?? creamTrimMat;
    const hw = opts.w * 0.5;
    const sk = opts.skew ?? 0.35;

    // Iconic Bing curved-gable stucco facade (the warm stucco itself sweeps up into an asymmetrical storybook curve!)
    const wallShape = new THREE.Shape();
    wallShape.moveTo(-hw, 0);
    wallShape.lineTo(hw, 0);
    wallShape.lineTo(hw, opts.h * 0.72);
    wallShape.quadraticCurveTo(hw * (0.55 - sk * 0.4), opts.h + opts.archRise, -hw * 0.15, opts.h + opts.archRise * 0.85);
    wallShape.quadraticCurveTo(-hw * 0.85, opts.h + opts.archRise * 0.45, -hw, opts.h * 0.78);
    wallShape.closePath();

    const bodyGeo = ctx.trackGeo(
      new THREE.ExtrudeGeometry(wallShape, {
        depth: opts.d,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.1,
        bevelSegments: 3,
        curveSegments: 18,
      }),
    );
    bodyGeo.translate(0, 0, -opts.d * 0.5);
    const bodyMesh = new THREE.Mesh(bodyGeo, opts.wallMat);
    g.add(bodyMesh);

    // Sleek sculpted curved roof cap shell hugging the curved gable silhouette (just like Bing's charming roofs!)
    const roofShape = new THREE.Shape();
    const pad = 0.28;
    const rt = 0.36;
    roofShape.moveTo(-hw - pad, opts.h * 0.76);
    roofShape.quadraticCurveTo(-hw * 0.85, opts.h + opts.archRise * 0.52, -hw * 0.15, opts.h + opts.archRise * 0.92);
    roofShape.quadraticCurveTo(hw * (0.55 - sk * 0.4), opts.h + opts.archRise + 0.08, hw + pad, opts.h * 0.70);
    roofShape.lineTo(hw + pad + 0.1, opts.h * 0.70 + rt);
    roofShape.quadraticCurveTo(hw * (0.55 - sk * 0.4), opts.h + opts.archRise + rt + 0.12, -hw * 0.15, opts.h + opts.archRise * 0.92 + rt);
    roofShape.quadraticCurveTo(-hw * 0.85, opts.h + opts.archRise * 0.52 + rt, -hw - pad - 0.1, opts.h * 0.76 + rt);
    roofShape.closePath();

    const roofGeo = ctx.trackGeo(
      new THREE.ExtrudeGeometry(roofShape, {
        depth: opts.d + 0.55,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 2,
        curveSegments: 18,
      }),
    );
    roofGeo.translate(0, 0, -(opts.d + 0.55) * 0.5);
    g.add(new THREE.Mesh(roofGeo, opts.roofMat));

    // Cozy brick chimney peeking over curved roof
    ctx.addBox(g, 0.78, 1.85, 0.78, chimneyMat, hw * 0.45, opts.h + opts.archRise * 0.75, -opts.d * 0.12, null);

    // Front Door on +Z face with sculpted recessed surround, warm transom hood & brass knob
    const fz = opts.d * 0.5 + 0.08;
    const doorX = opts.w * 0.14;
    ctx.addBox(g, 1.56, 2.48, 0.22, wTrim, doorX, 1.24, fz + 0.04, null);
    ctx.addBox(g, 1.24, 2.26, 0.16, opts.doorMat, doorX, 1.16, fz + 0.1, null);
    ctx.addBox(g, 1.9, 0.18, 0.45, opts.roofMat, doorX, 2.58, fz + 0.22, null);
    ctx.addSphere(g, 0.07, brassMat, doorX - 0.4, 1.12, fz + 0.22, null);

    if (opts.hasSteps) {
      for (let s = 0; s < 3; s++) {
        ctx.addBox(g, 1.95, 0.16, 0.4, sidewalkMat, doorX, 0.08 + s * 0.15, fz + 1.05 - s * 0.32, null);
      }
      ctx.addBox(g, 0.07, 0.92, 0.07, ironRailMat, doorX - 0.88, 0.62, fz + 1.0, null);
      ctx.addBox(g, 0.07, 0.92, 0.07, ironRailMat, doorX + 0.88, 0.62, fz + 1.0, null);
      ctx.addBox(g, 1.84, 0.06, 0.06, ironRailMat, doorX, 1.06, fz + 1.0, null);
    }

    // Ground-floor & Upper-story charming Bing framed windows
    const addWin = (wx: number, wy: number, ww: number, wh: number) => {
      ctx.addBox(g, ww + 0.28, wh + 0.28, 0.2, wTrim, wx, wy, fz + 0.03, null);
      ctx.addBox(g, ww, wh, 0.12, neighborWinGlass, wx, wy, fz + 0.1, null);
      ctx.addBox(g, 0.08, wh, 0.16, wTrim, wx, wy, fz + 0.13, null);
      ctx.addBox(g, ww, 0.08, 0.16, wTrim, wx, wy, fz + 0.13, null);
      ctx.addBox(g, ww + 0.36, 0.12, 0.26, wTrim, wx, wy - wh * 0.5 - 0.1, fz + 0.08, null);
    };
    addWin(-opts.w * 0.22, 1.62, 1.4, 1.32);
    addWin(-opts.w * 0.12, opts.h * 0.68, 1.45, 1.48);

    // Warm wooden garden fence beside the cottage (just like Bing's window view!)
    ctx.addBox(g, 2.6, 1.55, 0.14, woodFenceMat, hw + 1.3, 0.78, fz - 0.35, null);
  };

  // Row of charming Bing neighbor houses directly across the back lane (framed RIGHT through Living Room & Back Hallway windows!)
  addBingNeighborCottage({
    x: -2.4,
    z: -24.4,
    rotY: 0.06,
    w: 6.4,
    h: 5.8,
    d: 5.2,
    archRise: 1.55,
    skew: 0.55,
    wallMat: neighborCreamStucco,
    roofMat: neighborRoofSlate,
    doorMat: doorEmeraldMat,
    winTrimMat: winGreenTrimMat,
  });
  addBingNeighborCottage({
    x: 4.8,
    z: -25.0,
    rotY: -0.05,
    w: 6.2,
    h: 6.2,
    d: 5.2,
    archRise: 1.45,
    skew: -0.45,
    wallMat: neighborTerraStucco,
    roofMat: neighborRoofTerra,
    doorMat: doorCobaltMat,
    winTrimMat: winTerrTrimMat,
  });
  addBingNeighborCottage({
    x: 12.6,
    z: -24.5,
    rotY: -0.12,
    w: 6.4,
    h: 5.6,
    d: 5.0,
    archRise: 1.3,
    skew: 0.25,
    wallMat: neighborBlushStucco,
    roofMat: neighborRoofSlate,
    doorMat: doorCobaltMat,
    hasSteps: true,
  });
  addBingNeighborCottage({
    x: -10.8,
    z: -24.6,
    rotY: 0.14,
    w: 6.2,
    h: 5.5,
    d: 5.0,
    archRise: 1.35,
    skew: -0.3,
    wallMat: neighborSageStucco,
    roofMat: neighborRoofTerra,
    doorMat: doorBerryMat,
  });
  // Side-street cottages visible out Kitchen (West) & Ruang Santai / Kamar Naoki (East) windows!
  addBingNeighborCottage({
    x: -26.8,
    z: -3.2,
    rotY: Math.PI * 0.5,
    w: 6.6,
    h: 5.8,
    d: 5.2,
    archRise: 1.4,
    wallMat: neighborBlushStucco,
    roofMat: neighborRoofSlate,
    doorMat: doorEmeraldMat,
    hasSteps: true,
  });
  addBingNeighborCottage({
    x: 27.0,
    z: -3.2,
    rotY: -Math.PI * 0.5,
    w: 6.6,
    h: 6.0,
    d: 5.2,
    archRise: 1.45,
    wallMat: neighborCreamStucco,
    roofMat: neighborRoofTerra,
    doorMat: doorCobaltMat,
    winTrimMat: winGreenTrimMat,
  });

  // Rich organic Bing-style leafy trees (pine green & warm autumn ochre) flanking the neighbor roofs
  const addOrganicStoryTree = (tx: number, tz: number, sc: number, mat: THREE.Material) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.scale.setScalar(sc);
    gardenGroup.add(tg);
    ctx.addCyl(tg, 0.22, 0.32, 2.6, 10, walnutMat, 0, 1.3, 0, null);
    ctx.addSphere(tg, 1.45, mat, 0, 3.45, 0, null);
    ctx.addSphere(tg, 1.08, mat, -0.88, 3.0, 0.42, null);
    ctx.addSphere(tg, 1.05, mat, 0.86, 3.15, -0.32, null);
    ctx.addSphere(tg, 0.9, mat, 0.14, 4.25, 0.14, null);
  };
  addOrganicStoryTree(-6.8, -22.8, 1.15, autumnTreeMat);
  addOrganicStoryTree(8.8, -22.6, 1.18, lushTreeMat);
  addOrganicStoryTree(-22.5, -14.5, 1.25, autumnTreeMat);
  addOrganicStoryTree(22.8, -14.2, 1.22, lushTreeMat);

  /* ======================================================================== *
   * 2. LANTAI 1 — FLOORS & CONNECTED ARCHITECTURE (5 Rooms + Back Hallway)
   * ======================================================================== */

  const addFloorPlane = (
    parent: THREE.Object3D,
    name: string,
    w: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
  ) => {
    const mesh = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(w, d)), mat);
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    walkFloorMeshes.push(mesh);
    return mesh;
  };

  // Distinct textured floor per ground-floor room
  addFloorPlane(floor1Group, 'floor_living_stairs', 10.0, 10.0, 0, 0, 0, livingFloorMat);
  addFloorPlane(floor1Group, 'floor_kitchen_sunny', 9.6, 10.0, -9.8, 0, 0, kitchenFloorMat);
  addFloorPlane(floor1Group, 'floor_living_sofa', 9.6, 10.0, 9.8, 0, 0, livingFloorMat);
  addFloorPlane(floor1Group, 'floor_back_hallway', 10.0, 4.2, 0, 0, -7.1, livingFloorMat);
  addFloorPlane(floor1Group, 'floor_bathroom_pastel', 9.2, 8.8, -9.6, 0, -9.4, bathFloorMat);
  addFloorPlane(floor1Group, 'floor_playroom_toys', 9.6, 8.8, 9.8, 0, -9.4, kitchenFloorMat);

  const H1 = HALO_HOUSE_FLOOR1_WALL_H;

  // --- Lantai 1 Exterior Walls (with real sunny windows looking onto garden!) ---
  // South exterior facade (-14.6..+14.6 at z = +5.0)
  buildWallAlongX(floor1Group, 5.0, -14.6, -5.0, 0, H1, 0.2, sidingMat, [
    {min: -11.4, max: -8.2, bottomY: 1.05, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongX(floor1Group, 5.0, -5.0, 5.0, 0, H1, 0.2, sidingMat, [
    {min: -3.7, max: -1.1, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongX(floor1Group, 5.0, 5.0, 14.6, 0, H1, 0.2, sidingMat, [
    {min: 8.2, max: 11.4, bottomY: 1.05, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  // Interior painted lining on south wall so rooms stay warm cream inside!
  buildWallAlongX(floor1Group, 4.88, -14.5, -5.08, 0, H1, 0.04, kitchenSageWallMat, [
    {min: -11.4, max: -8.2, bottomY: 1.05, topY: 2.95, frameMat: creamTrimMat},
  ]);
  buildWallAlongX(floor1Group, 4.88, -4.92, 4.92, 0, H1, 0.04, creamWallMat, [
    {min: -3.7, max: -1.1, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat},
  ]);
  buildWallAlongX(floor1Group, 4.88, 5.08, 14.5, 0, H1, 0.04, warmPeachWallMat, [
    {min: 8.2, max: 11.4, bottomY: 1.05, topY: 2.95, frameMat: creamTrimMat},
  ]);

  // West exterior walls (Kitchen & Bathroom)
  buildWallAlongZ(floor1Group, -14.6, -5.0, 5.0, 0, H1, 0.2, sidingMat, [
    {min: -2.0, max: 1.2, bottomY: 1.15, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongZ(floor1Group, -14.48, -4.92, 4.92, 0, H1, 0.04, kitchenSageWallMat, [
    {min: -2.0, max: 1.2, bottomY: 1.15, topY: 2.95, frameMat: creamTrimMat},
  ]);
  buildWallAlongZ(floor1Group, -14.2, -13.8, -5.0, 0, H1, 0.2, sidingMat, [
    {min: -10.5, max: -8.2, bottomY: 1.35, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongZ(floor1Group, -14.08, -13.7, -5.08, 0, H1, 0.04, bathWallMat, [
    {min: -10.5, max: -8.2, bottomY: 1.35, topY: 2.95, frameMat: creamTrimMat},
  ]);

  // East exterior walls (Family Lounge & Playroom)
  buildWallAlongZ(floor1Group, 14.6, -5.0, 5.0, 0, H1, 0.2, sidingMat, [
    {min: -1.6, max: 1.6, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongZ(floor1Group, 14.48, -4.92, 4.92, 0, H1, 0.04, warmPeachWallMat, [
    {min: -1.6, max: 1.6, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat},
  ]);
  buildWallAlongZ(floor1Group, 14.6, -13.8, -5.0, 0, H1, 0.2, sidingMat, [
    {min: -10.6, max: -7.4, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongZ(floor1Group, 14.48, -13.7, -5.08, 0, H1, 0.04, playroomWallMat, [
    {min: -10.6, max: -7.4, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat},
  ]);

  // North exterior walls (Bathroom, Back Sunroom Hallway looking onto U-Patio, Playroom)
  buildWallAlongX(floor1Group, -13.8, -14.2, -5.0, 0, H1, 0.2, sidingMat, [
    {min: -11.4, max: -9.0, bottomY: 1.4, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongX(floor1Group, -13.68, -14.08, -5.1, 0, H1, 0.04, bathWallMat, [
    {min: -11.4, max: -9.0, bottomY: 1.4, topY: 2.95, frameMat: creamTrimMat},
  ]);
  // Back Hallway wide French garden window wall looking right onto the courtyard patio umbrella!
  buildWallAlongX(floor1Group, -9.2, -5.0, 5.0, 0, H1, 0.2, sidingMat, [
    {min: -3.2, max: 3.2, bottomY: 0.45, topY: 3.05, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongX(floor1Group, -9.08, -4.92, 4.92, 0, H1, 0.04, creamWallMat, [
    {min: -3.2, max: 3.2, bottomY: 0.45, topY: 3.05, frameMat: creamTrimMat},
  ]);
  buildWallAlongX(floor1Group, -13.8, 5.0, 14.6, 0, H1, 0.2, sidingMat, [
    {min: 8.2, max: 11.8, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongX(floor1Group, -13.68, 5.1, 14.48, 0, H1, 0.04, playroomWallMat, [
    {min: 8.2, max: 11.8, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat},
  ]);
  // Courtyard wing return exterior walls (facing inward toward patio deck)
  buildWallAlongZ(floor1Group, -5.0, -13.8, -9.2, 0, H1, 0.2, sidingMat, []);
  buildWallAlongZ(floor1Group, 5.0, -13.8, -9.2, 0, H1, 0.2, sidingMat, [
    {min: -12.4, max: -10.4, bottomY: 1.0, topY: 2.85, frameMat: creamTrimMat, glassMat},
  ]);

  // --- Lantai 1 Interior Partition Walls WITH REAL OPEN ARCHWAYS! ---
  // 1) Kitchen ↔ Living Room (x = -5.0): Wide Open Archway (z: 0.1..2.5) + Serving Pass-Through Window (z: -3.2..-1.2)!
  buildWallAlongZ(floor1Group, -5.0, -5.0, 5.0, 0, H1, 0.18, creamWallMat, [
    {min: -3.2, max: -1.2, bottomY: 1.08, topY: 2.4, frameMat: oakMat, sillCounterMat: oakLightMat},
    {min: 0.1, max: 2.5, bottomY: 0, topY: 2.85, arched: true, frameMat: oakMat},
  ]);
  // 2) Living Room ↔ Family Lounge (x = +5.0): Wide Open Archway (z: 0.4..2.8)!
  buildWallAlongZ(floor1Group, 5.0, -5.0, 5.0, 0, H1, 0.18, warmPeachWallMat, [
    {min: 0.4, max: 2.8, bottomY: 0, topY: 2.85, arched: true, frameMat: oakMat},
  ]);
  // 3) Kitchen ↔ Bathroom solid divider wall (z = -5.0, x: -14.6..-5.0)
  buildWallAlongX(floor1Group, -5.0, -14.6, -5.0, 0, H1, 0.18, kitchenSageWallMat, []);
  // 4) Living Room ↔ Back Hallway (z = -5.0, x: -5.0..+5.0): Open Archway (x: 0.15..2.15) + Sunlit Garden Window right behind sofa (x: -2.35..-0.35)!
  buildWallAlongX(floor1Group, -5.0, -5.0, 5.0, 0, H1, 0.18, creamWallMat, [
    {min: -2.35, max: -0.35, bottomY: 0.85, topY: 3.0, frameMat: creamTrimMat, glassMat},
    {min: 0.15, max: 2.15, bottomY: 0, topY: 2.8, arched: true, frameMat: oakMat},
  ]);
  // 5) Family Lounge ↔ Playroom (z = -5.0, x: 5.0..14.6): Wide Open Archway (x: 8.5..11.1)!
  buildWallAlongX(floor1Group, -5.0, 5.0, 14.6, 0, H1, 0.18, warmPeachWallMat, [
    {min: 8.5, max: 11.1, bottomY: 0, topY: 2.85, arched: true, frameMat: oakMat},
  ]);
  // 6) Back Hallway ↔ Bathroom (x = -5.0, z: -9.2..-5.0): Framed Doorway (z: -8.1..-6.1)!
  buildWallAlongZ(floor1Group, -5.0, -9.2, -5.0, 0, H1, 0.18, creamWallMat, [
    {min: -8.1, max: -6.1, bottomY: 0, topY: 2.7, frameMat: oakMat},
  ]);
  // 7) Back Hallway ↔ Playroom (x = +5.0, z: -9.2..-5.0): Open Archway (z: -8.3..-5.9)!
  buildWallAlongZ(floor1Group, 5.0, -9.2, -5.0, 0, H1, 0.18, creamWallMat, [
    {min: -8.3, max: -5.9, bottomY: 0, topY: 2.85, arched: true, frameMat: oakMat},
  ]);

  // Clean buttercream plaster & crisp white baseboards run continuously along North wall (matching Bing's living room!)

  /* ======================================================================== *
   * 3. ROOM 1: RUANG TAMU & TANGGA (`living_stairs`, center 0, 0, 0)
   * ======================================================================== */

  const livingGroup = new THREE.Group();
  livingGroup.name = 'room_living_stairs';
  floor1Group.add(livingGroup);

  // Iconic Unobstructed Arched Exit Door on North-Left Wall (x = -3.55, z = -4.86) -> Clickable to Peta Kota 3D!
  const exitDoorGroup = new THREE.Group();
  exitDoorGroup.name = 'portal_exit_town3d';
  exitDoorGroup.position.set(-3.55, 0, -4.86);
  livingGroup.add(exitDoorGroup);
  ctx.addBox(exitDoorGroup, 1.32, 2.28, 0.14, oakMat, 0, 1.14, 0, woodInk);
  ctx.addBox(exitDoorGroup, 1.1, 2.08, 0.08, oakLightMat, 0, 1.08, 0.05, woodInk);
  const archRim = new THREE.Mesh(
    ctx.trackGeo(new THREE.TorusGeometry(0.62, 0.065, 10, 22, Math.PI)),
    oakMat,
  );
  archRim.position.set(0, 2.26, 0.05);
  exitDoorGroup.add(archRim);
  const fanGeo = ctx.trackGeo(new THREE.CircleGeometry(0.56, 20, 0, Math.PI));
  const fanMesh = new THREE.Mesh(fanGeo, waterMat);
  fanMesh.position.set(0, 2.26, 0.04);
  exitDoorGroup.add(fanMesh);
  ctx.addSphere(exitDoorGroup, 0.055, butterYellowMat, 0.42, 1.08, 0.12, woodInk);
  // Hanging Exit Sign Plaque
  const plaqueFaceMat = ctx.trackMat(new THREE.MeshBasicMaterial({map: exitPlaqueTex, toneMapped: false}));
  const plaqueFrame = ctx.addBox(exitDoorGroup, 0.98, 0.36, 0.04, coralMat, 0, 1.78, 0.11, woodInk);
  const plaquePlane = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.92, 0.32)), plaqueFaceMat);
  plaquePlane.position.set(0, 0, 0.025);
  plaqueFrame.add(plaquePlane);
  // Clickable invisible hitbox for Peta 3D exit
  const hitBoxMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({transparent: true, opacity: 0.001, depthWrite: false, colorWrite: false}),
  );
  const exitHit = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.45, 2.85, 0.45)), hitBoxMat);
  exitHit.position.set(0, 1.42, 0.16);
  const exitAction: RoomPortalAction = {
    kind: 'exit_town3d',
    label: 'Keluar ke Peta 3D',
    landmarkId: 'pin_home',
    landmarkLabel: 'Rumah Halo',
  };
  exitHit.userData.roomPortal = exitAction;
  exitDoorGroup.add(exitHit);
  portalHitMeshes.push(exitHit);

  // Warm Cream & Honey-Gold Woven Diamond Rug (receives sunlit window light pool + mullion shadow gobo!)
  const livRugMat = ctx.createCelMat({colorHex: 0xffffff, map: livingRugTex, shadowTintHex: 0xd4be94, flatness: 0.82, sunPool: true, surfaceType: 'fabric'});
  ctx.addSoftShadowDisc(livingGroup, 0, 0.25, 2.74, 1.92, 0.006);
  ctx.addBox(livingGroup, 5.2, 0.024, 3.6, livRugMat, 0, 0.018, 0.25, trimInk);

  // Volumetric Golden Sunlight Shafts streaming inward through North & South Living Room windows!
  ctx.addWindowSunbeamShaft(livingGroup, {
    x: -1.35,
    y: 2.95,
    z: -4.76,
    width: 2.25,
    height: 2.0,
    length: 5.2,
    dirX: 0.42,
    dirY: -0.68,
    dirZ: 0.60,
    opacity: 0.16,
  });
  ctx.addWindowSunbeamShaft(livingGroup, {
    x: -2.35,
    y: 2.88,
    z: 4.74,
    width: 2.1,
    height: 1.9,
    length: 4.4,
    dirX: 0.36,
    dirY: -0.72,
    dirZ: -0.58,
    opacity: 0.11,
  });

  // Shared turned-leg & leaf blade geometries for Ruang Tamu (smooth, low-cost, zero boxy slabs!)
  const sofaLegGeo = ctx.trackGeo(createTurnedLatheGeometry('taperLeg', 0.22, 0.048, 12));
  const chairLegGeo = ctx.trackGeo(createTurnedLatheGeometry('taperLeg', 0.25, 0.044, 12));
  const tableLegGeo = ctx.trackGeo(createTurnedLatheGeometry('taperLeg', 0.45, 0.038, 12));
  const balusterGeo = ctx.trackGeo(createTurnedLatheGeometry('baluster', 0.92, 0.036, 12));
  const garlandLeafGeo = ctx.trackGeo(createOrganicLeafBladeGeometry(0.24, 0.11, {arch: 0.055, cup: 0.018}));
  const ivyLeafGeo = ctx.trackGeo(createOrganicLeafBladeGeometry(0.14, 0.085, {arch: 0.038, cup: 0.014}));
  // Ensure double-sided rendering on thin sculpted fabric drapes, shades & leaves
  polkaCurtainMat.side = THREE.DoubleSide;
  lampGlowMat.side = THREE.DoubleSide;
  leafGreenMat.side = THREE.DoubleSide;
  deepPineMat.side = THREE.DoubleSide;

  // Plump Organic Cozy Sage-Olive Sofa (2 Domed Cushions + Arched Tufted Back + Rolled Club Arms + Squishy Pillows!)
  const sofa = new THREE.Group();
  sofa.name = 'living_sofa_hero';
  sofa.position.set(-0.35, 0, -1.95);
  livingGroup.add(sofa);
  // Wide soft contact + directional cast shadow cleanly ABOVE the living rug (rug top = 0.030)
  ctx.addDirectionalCastShadow(sofa, 0, 0.04, 1.72, 0.78, 1.25, 0.036);
  // Soft rounded oak plinth base + upholstered under-deck
  ctx.addOrganicMesh(sofa, createOvalPebbleSlabGeometry(1.38, 0.50, 0.075, {pebbleSquircle: 0.06}), oakMat, 0, 0.22, 0, woodInk);
  ctx.addOrganicMesh(
    sofa,
    createPlumpCushionGeometry(2.44, 0.17, 0.94, {puff: 0.08, bottomTuck: 0.08, roundness: 2.8, segs: [10, 6, 6]}),
    sofaSageMat,
    0,
    0.31,
    0.0,
    0x62805a,
  );
  // Two plush domed side-by-side seat cushions with natural stitched center division
  const seatCushionGeo = ctx.trackGeo(
    createPlumpCushionGeometry(1.16, 0.28, 0.92, {puff: 0.17, bottomTuck: 0.05, roundness: 2.35, segs: [12, 8, 8]}),
  );
  for (const sx of [-0.59, 0.59]) {
    const sc = new THREE.Mesh(seatCushionGeo, sofaSageMat);
    sc.position.set(sx, 0.49, 0.04);
    sc.castShadow = true;
    sc.receiveShadow = true;
    sofa.add(sc);
  }
  // Curved crown-arched tufted backrest leaning gently back for storybook comfort
  const sofaBack = ctx.addOrganicMesh(
    sofa,
    createPlumpCushionGeometry(2.38, 0.74, 0.31, {
      puff: 0.14,
      crownArch: 0.14,
      tuftCount: 3,
      tuftDepth: 0.036,
      taperTop: 0.05,
      roundness: 2.4,
      segs: [16, 10, 8],
    }),
    sofaSageMat,
    0,
    0.88,
    -0.34,
    0x62805a,
  );
  sofaBack.rotation.x = -0.10;
  // 3 soft fabric tuft buttons tucked into the backrest dimples
  for (const bx of [-0.68, 0, 0.68]) {
    ctx.addSphere(sofa, 0.034, walnutMat, bx, 0.91, -0.19, null, [1.0, 1.0, 0.52]);
  }
  // Classic Bing plush rolled club armrests splayed softly outward
  const sofaArmGeo = ctx.trackGeo(createRolledArmrestGeometry(0.185, 0.98, 0.66, [10, 10, 10]));
  for (const side of [-1, 1] as const) {
    const arm = new THREE.Mesh(sofaArmGeo, sofaSageMat);
    arm.position.set(side * 1.29, 0.56, 0.01);
    arm.rotation.z = -side * 0.06;
    arm.castShadow = true;
    arm.receiveShadow = true;
    sofa.add(arm);
  }
  // Soft warm cushion-crease AO shadow tucked between seat & backrest
  ctx.addRoundedBox(sofa, 2.24, 0.06, 0.14, 0.03, creviceShadowMat, 0, 0.60, -0.22, null);
  // 4 splayed turned tapered oak legs resting directly on rug
  for (const [lx, lz] of [[-1.16, -0.32], [1.16, -0.32], [-1.16, 0.32], [1.16, 0.32]] as const) {
    const leg = new THREE.Mesh(sofaLegGeo, oakMat);
    leg.position.set(lx, 0.02, lz);
    leg.rotation.z = lx > 0 ? 0.10 : -0.10;
    leg.rotation.x = lz > 0 ? -0.08 : 0.08;
    leg.castShadow = true;
    sofa.add(leg);
    ctx.addSoftShadowDisc(sofa, lx, lz, 0.14, 0.14, 0.038);
  }
  // 3 organically slumped hand-sewn squishy throw pillows
  const p1 = ctx.addOrganicMesh(sofa, createSquishyPillowGeometry(0.48, 0.44, 0.19), butterYellowMat, -0.82, 0.78, -0.10, 0xc2a256);
  p1.rotation.set(-0.22, 0.24, 0.12);
  const p2 = ctx.addOrganicMesh(sofa, createSquishyPillowGeometry(0.46, 0.42, 0.18), blushMat, 0.44, 0.77, -0.11, 0xba7868);
  p2.rotation.set(-0.20, -0.14, -0.09);
  const p3 = ctx.addOrganicMesh(sofa, createSquishyPillowGeometry(0.42, 0.40, 0.18), porcelainMat, 0.90, 0.76, -0.06, trimInk);
  p3.rotation.set(-0.24, -0.32, -0.16);

  // Cozy Living Room Turned Pedestal Side Table + Hand-Thrown Gourd Ceramic Lamp + Flared Linen Shade!
  const livLamp = new THREE.Group();
  livLamp.name = 'living_side_table_lamp';
  livLamp.position.set(1.52, 0, -2.02);
  livingGroup.add(livLamp);
  ctx.addDirectionalCastShadow(livLamp, 0, 0, 0.38, 0.38, 1.35, 0.035);
  ctx.addOrganicMesh(livLamp, createOvalPebbleSlabGeometry(0.32, 0.32, 0.055, {pebbleSquircle: 0.0}), oakLightMat, 0, 0.58, 0, woodInk);
  ctx.addOrganicMesh(livLamp, createTurnedLatheGeometry('newelPost', 0.52, 0.062, 14), oakDarkMat, 0, 0.06, 0, woodInk);
  ctx.addOrganicMesh(livLamp, createTurnedLatheGeometry('floorLampBase', 0.09, 0.21, 16), oakDarkMat, 0, 0.0, 0, woodInk);
  // Hand-thrown turned gourd brass/ceramic lamp base + flared linen shade + brass finial
  ctx.addOrganicMesh(livLamp, createTurnedLatheGeometry('lampGourd', 0.28, 0.135, 16), brassMat, 0, 0.605, 0, null);
  ctx.addOrganicMesh(livLamp, createTurnedLatheGeometry('pleatedShade', 0.32, 0.255, 22), lampGlowMat, 0, 0.87, 0, 0xc4a056);
  ctx.addSphere(livLamp, 0.028, brassMat, 0, 1.21, 0, null);
  ctx.addLampGlowHalo(livLamp, 0, 1.02, 0, 0.70, 0xffd284, 0.08, 0.82);
  ctx.registerPracticalLamp({
    id: 'living_table_lamp',
    position: [1.52, 1.15, -2.02],
    colorHex: 0xffc66e,
    radius: 6.4,
    dayIntensity: 0.14,
    afternoonIntensity: 0.92,
    nightIntensity: 1.68,
  });

  // Warm Hanging Cottage Ceiling Pendant Lamp in Center of Ruang Tamu
  ctx.addOrganicMesh(livingGroup, createTurnedLatheGeometry('floorLampBase', 0.08, 0.12, 14), brassMat, 0, 4.10, 0.15, null).rotation.x = Math.PI;
  ctx.addCyl(livingGroup, 0.016, 0.016, 0.68, 8, brassMat, 0, 3.76, 0.15, null);
  ctx.addOrganicMesh(livingGroup, createTurnedLatheGeometry('pleatedShade', 0.29, 0.39, 22), lampGlowMat, 0, 3.22, 0.15, 0xc4a056);
  ctx.addSphere(livingGroup, 0.075, lampGlowMat, 0, 3.29, 0.15, null);
  ctx.addLampGlowHalo(livingGroup, 0, 3.24, 0.15, 0.88, 0xffd68c, 0.06, 0.76);
  ctx.registerPracticalLamp({
    id: 'living_ceiling_pendant',
    position: [0, 3.18, 0.15],
    colorHex: 0xffd488,
    radius: 7.8,
    dayIntensity: 0.08,
    afternoonIntensity: 0.64,
    nightIntensity: 1.38,
  });

  // Organic Pebble-Oval Honey-Oak Coffee Table + Turned Legs + Potted Succulent Rosette + Ceramic Mug + Books!
  const cTable = new THREE.Group();
  cTable.position.set(-2.3, 0, -0.52);
  livingGroup.add(cTable);
  ctx.addDirectionalCastShadow(cTable, 0, 0, 0.78, 0.54, 0.65, 0.036);
  ctx.addOrganicMesh(cTable, createOvalPebbleSlabGeometry(0.68, 0.44, 0.075, {pebbleSquircle: 0.05}), oakLightMat, 0, 0.46, 0, woodInk);
  ctx.addOrganicMesh(cTable, createOvalPebbleSlabGeometry(0.50, 0.30, 0.045, {pebbleSquircle: 0.04}), oakMat, 0, 0.20, 0, woodInk);
  for (const [lx, lz] of [[-0.44, -0.24], [0.44, -0.24], [-0.44, 0.24], [0.44, 0.24]] as const) {
    const tLeg = new THREE.Mesh(tableLegGeo, oakMat);
    tLeg.position.set(lx, 0.015, lz);
    tLeg.rotation.z = lx > 0 ? 0.11 : -0.11;
    tLeg.rotation.x = lz > 0 ? -0.09 : 0.09;
    tLeg.castShadow = true;
    cTable.add(tLeg);
  }
  // Turned terracotta succulent pot with sculpted arching rosette blades
  ctx.addOrganicMesh(cTable, createTurnedLatheGeometry('ceramicVase', 0.16, 0.095, 14), coralMat, -0.32, 0.495, 0.0, woodInk);
  for (let sl = 0; sl < 7; sl++) {
    const yaw = (sl / 7) * Math.PI * 2;
    const blade = new THREE.Mesh(ivyLeafGeo, sl % 2 === 0 ? leafGreenMat : deepPineMat);
    blade.position.set(-0.32, 0.64, 0.0);
    blade.rotation.order = 'YXZ';
    blade.rotation.y = yaw;
    blade.rotation.x = -0.38 - (sl % 2) * 0.24;
    cTable.add(blade);
  }
  // Cute thrown ceramic mug + softly rounded stacked storybooks
  ctx.addOrganicMesh(cTable, createTurnedLatheGeometry('cuppedBowl', 0.095, 0.055, 14), porcelainMat, 0.02, 0.498, -0.14, trimInk);
  const bk1 = ctx.addRoundedBox(cTable, 0.34, 0.055, 0.24, 0.02, blushMat, 0.22, 0.528, 0.06, woodInk);
  bk1.rotation.y = 0.16;
  const bk2 = ctx.addRoundedBox(cTable, 0.29, 0.048, 0.20, 0.018, butterYellowMat, 0.20, 0.578, 0.05, woodInk);
  bk2.rotation.y = -0.10;

  // Cozy Knitted Ribbed Round Blush Pouf (ZERO square cube!) + Vintage Rounded Credenza + Window Bench
  ctx.addDirectionalCastShadow(livingGroup, 2.1, 0.6, 0.48, 0.48, 0.48, 0.036);
  ctx.addOrganicMesh(livingGroup, createTuftedPoufGeometry(0.42, 0.36, 12), blushMat, 2.1, 0.026, 0.6, 0xb87a70);
  ctx.addSphere(livingGroup, 0.042, porcelainMat, 2.1, 0.36, 0.6, null, [1.0, 0.48, 1.0]);

  ctx.addDirectionalCastShadow(livingGroup, 2.05, 4.46, 1.55, 0.46, 1.1, 0.014);
  ctx.addRoundedBox(livingGroup, 2.8, 0.52, 0.64, 0.07, oakLightMat, 2.05, 0.42, 4.46, woodInk);
  for (const lx of [0.82, 3.28]) {
    for (const lz of [4.22, 4.70]) {
      const cLeg = new THREE.Mesh(sofaLegGeo, oakMat);
      cLeg.position.set(lx, 0, lz);
      livingGroup.add(cLeg);
    }
  }
  for (const kx of [1.28, 2.05, 2.82]) {
    ctx.addSphere(livingGroup, 0.032, brassMat, kx, 0.44, 4.13, null);
  }
  ctx.addRoundedBox(livingGroup, 1.48, 0.92, 0.11, 0.05, oakDarkMat, 2.05, 1.22, 4.56, woodInk);
  ctx.addRoundedBox(livingGroup, 1.32, 0.76, 0.04, 0.02, skyBlueMat, 2.05, 1.22, 4.50, 0x547c9c);

  // Cozy window bench under South-West window with plump tufted cushion & squishy pillows
  ctx.addDirectionalCastShadow(livingGroup, -2.4, 4.46, 1.44, 0.46, 0.75, 0.014);
  ctx.addRoundedBox(livingGroup, 2.6, 0.40, 0.68, 0.05, oakLightMat, -2.4, 0.22, 4.46, woodInk);
  ctx.addOrganicMesh(
    livingGroup,
    createPlumpCushionGeometry(2.48, 0.19, 0.64, {puff: 0.14, tuftCount: 3, roundness: 2.4, segs: [12, 6, 6]}),
    sofaSageMat,
    -2.4,
    0.50,
    4.46,
    0x62805a,
  );
  const bp1 = ctx.addOrganicMesh(livingGroup, createSquishyPillowGeometry(0.42, 0.38, 0.16), blushMat, -3.28, 0.74, 4.50, 0xba7868);
  bp1.rotation.set(0.18, 0.32, 0.12);
  const bp2 = ctx.addOrganicMesh(livingGroup, createSquishyPillowGeometry(0.40, 0.36, 0.16), butterYellowMat, -1.52, 0.73, 4.50, 0xc2a256);
  bp2.rotation.set(0.18, -0.34, -0.10);

  ctx.addDirectionalCastShadow(livingGroup, -4.45, -4.2, 0.46, 0.46, 1.2, 0.014);
  ctx.addPottedFoliage(livingGroup, -4.45, 0, -4.2, 0.92, coralMat, leafGreenMat, butterYellowMat, woodInk);

  // --- BING-INSPIRED HANDCRAFTED LIVING ROOM HEROES ---
  // 1) Plump Mustard-Yellow Floral Club Armchair (Curved Arched Back + Rolled Scrolled Arms + Domed Seat + Turned Espresso Legs!)
  const bingChair = new THREE.Group();
  bingChair.name = 'living_mustard_armchair';
  bingChair.position.set(-2.22, 0, 1.62);
  bingChair.rotation.y = 0.72;
  livingGroup.add(bingChair);
  ctx.addDirectionalCastShadow(bingChair, 0, 0.02, 0.94, 0.88, 1.2, 0.036);
  // Soft rounded upholstered base skirt + plump domed seat cushion
  ctx.addOrganicMesh(bingChair, createOvalPebbleSlabGeometry(0.60, 0.52, 0.15, {pebbleSquircle: 0.07}), mustardFloralMat, 0, 0.29, 0.03, 0x9c802c);
  ctx.addOrganicMesh(
    bingChair,
    createPlumpCushionGeometry(0.94, 0.32, 0.90, {puff: 0.19, bottomTuck: 0.05, roundness: 2.3, segs: [12, 8, 8]}),
    mustardFloralMat,
    0,
    0.49,
    0.07,
    0x9c802c,
  );
  // Curved crown-arched wing-club backrest with soft center button tuft
  const chairBack = ctx.addOrganicMesh(
    bingChair,
    createPlumpCushionGeometry(1.06, 0.88, 0.35, {
      puff: 0.16,
      crownArch: 0.16,
      tuftCount: 1,
      tuftDepth: 0.036,
      taperTop: 0.08,
      roundness: 2.35,
      segs: [12, 10, 8],
    }),
    mustardFloralMat,
    0,
    0.90,
    -0.31,
    0x9c802c,
  );
  chairBack.rotation.x = -0.14;
  ctx.addSphere(bingChair, 0.036, walnutMat, 0, 0.94, -0.13, null, [1.0, 1.0, 0.5]);
  // Plush scrolled rolled armrests + signature curved walnut suede front-scroll medallions
  const clubArmGeo = ctx.trackGeo(createRolledArmrestGeometry(0.185, 0.94, 0.63, [10, 10, 10]));
  for (const side of [-1, 1] as const) {
    const cArm = new THREE.Mesh(clubArmGeo, mustardFloralMat);
    cArm.position.set(side * 0.54, 0.57, 0.02);
    cArm.rotation.z = -side * 0.09;
    cArm.castShadow = true;
    cArm.receiveShadow = true;
    bingChair.add(cArm);
    // Soft rounded brown suede scroll-face trim pad
    const pad = ctx.addSphere(bingChair, 0.125, walnutMat, side * 0.57, 0.69, 0.45, null, [0.92, 0.96, 0.36]);
    pad.rotation.y = side * 0.12;
  }
  ctx.addRoundedBox(bingChair, 0.80, 0.055, 0.12, 0.025, creviceShadowMat, 0, 0.63, -0.16, null);
  for (const [lx, lz] of [[-0.42, -0.32], [0.42, -0.32], [-0.42, 0.32], [0.42, 0.32]] as const) {
    const leg = new THREE.Mesh(chairLegGeo, walnutMat);
    leg.position.set(lx, 0.015, lz);
    leg.rotation.z = lx > 0 ? 0.13 : -0.13;
    leg.rotation.x = lz > 0 ? -0.10 : 0.10;
    leg.castShadow = true;
    bingChair.add(leg);
    ctx.addSoftShadowDisc(bingChair, lx, lz, 0.12, 0.12, 0.038);
  }

  // 2) Twin Draped Pleated Amber Polka-Dot Curtains + Turned Walnut Rod, Acorn Finials, Rings & Golden Tiebacks!
  ctx.addCyl(livingGroup, 0.030, 0.030, 2.74, 12, walnutMat, -1.35, 3.16, -4.72, null).rotation.z = Math.PI / 2;
  for (const fx of [-2.74, 0.04]) {
    ctx.addSphere(livingGroup, 0.064, walnutMat, fx, 3.16, -4.72, null, [1.18, 0.92, 0.92]);
    ctx.addSphere(livingGroup, 0.026, brassMat, fx + (fx < -1 ? -0.07 : 0.07), 3.16, -4.72, null);
  }
  // Left & Right pleated draped fabric panels cinched organically to each side of the window
  const leftCurtain = ctx.addOrganicMesh(
    livingGroup,
    createPleatedCurtainGeometry(0.68, 2.38, {folds: 6, foldDepth: 0.088, cinchY: 0.36, cinchFactor: 0.42, sweepSide: -1}),
    polkaCurtainMat,
    -2.36,
    1.95,
    -4.70,
    null,
  );
  leftCurtain.receiveShadow = true;
  const rightCurtain = ctx.addOrganicMesh(
    livingGroup,
    createPleatedCurtainGeometry(0.68, 2.38, {folds: 6, foldDepth: 0.088, cinchY: 0.36, cinchFactor: 0.42, sweepSide: 1}),
    polkaCurtainMat,
    -0.34,
    1.95,
    -4.70,
    null,
  );
  rightCurtain.receiveShadow = true;
  // Wooden curtain rings along rod + golden tieback bands hugging the cinched waists
  for (const rx of [-2.58, -2.44, -2.30, -2.16, -2.02, -0.68, -0.54, -0.40, -0.26, -0.12]) {
    const ring = ctx.addTorus(livingGroup, 0.045, 0.011, 8, 14, walnutMat, rx, 3.16, -4.72, null);
    ring.rotation.y = Math.PI / 2;
  }
  for (const [tx, sx] of [[-2.50, -1], [-0.20, 1]] as const) {
    const tie = ctx.addTorus(livingGroup, 0.16, 0.022, 8, 16, brassMat, tx, 1.62, -4.64, null);
    tie.rotation.x = Math.PI / 2 + 0.14;
    tie.rotation.y = sx * 0.25;
  }

  // 3) Sculpted Arched Plaster Alcove Bookcase + Bullnose Walnut Shelves + Pottery + Cascading Sculpted Leafy Ivy!
  const alcove = new THREE.Group();
  alcove.position.set(2.58, 0, -4.86);
  livingGroup.add(alcove);
  // Warm arched recessed interior cavity + graceful rounded plaster arch frame
  ctx.addOrganicMesh(alcove, createArchedPanelGeometry(0.96, 2.02, 0.08, 0.42, 0.015), alcoveBackMat, 0, 0.56, 0.02, null);
  ctx.addArchFrame(alcove, 0.94, 1.54, 0.13, 0.26, creamWallMat, 0, 0.56, 0.11, null);
  ctx.addRoundedBox(alcove, 1.16, 0.12, 0.28, 0.035, creamWallMat, 0, 0.56, 0.12, null);
  // Bullnose dark walnut shelves tucked inside the arched plaster niche
  ctx.addRoundedBox(alcove, 0.92, 0.068, 0.24, 0.022, walnutMat, 0, 0.66, 0.11, woodInk);
  ctx.addRoundedBox(alcove, 0.92, 0.068, 0.24, 0.022, walnutMat, 0, 1.38, 0.11, woodInk);
  ctx.addRoundedBox(alcove, 0.88, 0.062, 0.22, 0.020, walnutMat, 0, 2.04, 0.11, woodInk);
  // Colorful rounded-spine upright & leaning storybook volumes + hand-thrown pastel ceramic bud vase
  const bColors = [skyBlueMat, crimsonMat, butterYellowMat, walnutMat, lilacMat];
  for (let i = 0; i < 4; i++) {
    const bk = ctx.addRoundedBox(alcove, 0.12, 0.36 + (i % 2) * 0.08, 0.18, 0.022, bColors[i], -0.30 + i * 0.14, 0.88, 0.11, null);
    if (i === 3) bk.rotation.z = -0.22;
  }
  ctx.addOrganicMesh(alcove, createTurnedLatheGeometry('ceramicVase', 0.25, 0.095, 14), porcelainMat, 0.28, 0.695, 0.12, trimInk);
  for (let i = 0; i < 3; i++) {
    const bk = ctx.addRoundedBox(alcove, 0.13, 0.39 - (i % 2) * 0.06, 0.18, 0.022, bColors[(i + 2) % bColors.length], -0.28 + i * 0.15, 1.60, 0.11, null);
    if (i === 2) bk.rotation.z = -0.18;
  }
  // Turned terracotta ivy pot with sculpted arched botanical blades cascading organically down the alcove!
  ctx.addOrganicMesh(alcove, createTurnedLatheGeometry('ceramicVase', 0.17, 0.095, 14), coralMat, 0.25, 1.415, 0.13, null);
  for (let cl = 0; cl < 7; cl++) {
    const yaw = (cl / 7) * Math.PI * 2;
    const lf = new THREE.Mesh(ivyLeafGeo, cl % 2 === 0 ? deepPineMat : leafGreenMat);
    lf.position.set(0.25, 1.57, 0.13);
    lf.rotation.order = 'YXZ';
    lf.rotation.y = yaw;
    lf.rotation.x = -0.35 - (cl % 3) * 0.22;
    alcove.add(lf);
  }
  for (let strand = 0; strand < 2; strand++) {
    const sx = 0.19 + strand * 0.12;
    for (let v = 0; v < 7; v++) {
      const ly = 1.50 - v * 0.115 - strand * 0.04;
      const lx = sx + Math.sin(v * 1.15 + strand) * 0.045;
      const lf = new THREE.Mesh(ivyLeafGeo, v % 2 === 0 ? deepPineMat : leafGreenMat);
      lf.position.set(lx, ly, 0.22 + (v % 2) * 0.02);
      lf.rotation.order = 'YXZ';
      lf.rotation.y = (v % 2 === 0 ? 0.65 : -0.65);
      lf.rotation.x = 0.68;
      lf.scale.setScalar(0.82 - v * 0.04);
      alcove.add(lf);
    }
  }
  // Framed Colorful Modern Abstract Art hung above the arched alcove (with softly rounded picture frame)
  ctx.addRoundedBox(livingGroup, 1.08, 0.88, 0.075, 0.025, creamTrimMat, 2.58, 3.22, -4.84, trimInk);
  const livArt = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.90, 0.70)), abstractArtMat);
  livArt.position.set(2.58, 3.22, -4.80);
  livingGroup.add(livArt);

  // 4) Lush Organic Leafy Green Wall Garland sweeping along upper North wall (curved vine + sculpted leaf blades + ribbon bows!)
  const garlandPts: Array<[number, number, number]> = [];
  for (let gi = 0; gi <= 16; gi++) {
    const t = gi / 16;
    const gx = -3.7 + t * 5.95;
    const sag = Math.sin(t * Math.PI) * 0.26;
    garlandPts.push([gx, 3.56 - sag, -4.78]);
  }
  ctx.addTubeCurve(livingGroup, garlandPts, 0.024, deepPineMat, 24, 6, null);
  for (let gi = 0; gi <= 22; gi++) {
    const t = gi / 22;
    const gx = -3.7 + t * 5.95;
    const sag = Math.sin(t * Math.PI) * 0.26;
    const gy = 3.56 - sag;
    const slope = -Math.cos(t * Math.PI) * 0.14;
    for (const dir of [-1, 1] as const) {
      const leaf = new THREE.Mesh(garlandLeafGeo, (gi + (dir > 0 ? 1 : 0)) % 3 === 0 ? leafGreenMat : deepPineMat);
      leaf.position.set(gx, gy, -4.77);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = dir > 0 ? 0.55 : -0.55;
      leaf.rotation.x = 0.25 + dir * 0.35 + slope;
      leaf.rotation.z = dir * 0.65 + (gi % 2) * 0.18;
      livingGroup.add(leaf);
    }
  }
  // Two festive crimson ribbon bows accenting the leafy garland
  for (const [bx, by] of [[-1.35, 3.31], [1.15, 3.35]] as const) {
    const loopL = ctx.addTorus(livingGroup, 0.065, 0.024, 8, 14, crimsonMat, bx - 0.075, by, -4.71, null);
    loopL.rotation.z = 0.35;
    loopL.scale.set(1.25, 0.72, 0.65);
    const loopR = ctx.addTorus(livingGroup, 0.065, 0.024, 8, 14, crimsonMat, bx + 0.075, by, -4.71, null);
    loopR.rotation.z = -0.35;
    loopR.scale.set(1.25, 0.72, 0.65);
    ctx.addSphere(livingGroup, 0.044, crimsonMat, bx, by, -4.69, null);
  }

  // REAL WALKABLE 16-STEP HANDCRAFTED COTTAGE HONEY-OAK STAIRCASE (Bullnose Treads + Turned Balusters + Curved Rail + Acorn Newel!)
  const stairs = new THREE.Group();
  stairs.name = 'halo_house_staircase';
  floor1Group.add(stairs);
  const st = HALO_HOUSE_STAIRCASE;
  const stairW = st.maxX - st.minX;
  const stairCenterX = (st.minX + st.maxX) * 0.5;
  const stairSpanZ = st.startZ - st.endZ;
  const stepD = stairSpanZ / st.stepCount;
  const stepRise = (st.topY - st.bottomY) / st.stepCount;

  for (let i = 0; i < st.stepCount; i++) {
    const topY = st.bottomY + (i + 1) * stepRise;
    const zPos = st.startZ - (i + 0.5) * stepD;
    const riserH = i > 3 ? stepRise * 1.4 : topY;
    ctx.addBox(stairs, stairW, riserH, stepD + 0.03, creamTrimMat, stairCenterX, topY - riserH * 0.5, zPos, trimInk);
    // Warm bullnose-rounded honey-oak stair tread
    ctx.addRoundedBox(stairs, stairW + 0.08, 0.072, stepD + 0.08, 0.026, oakMat, stairCenterX, topY - 0.032, zPos + 0.015, woodInk);
    // Hand-turned white cottage wooden balusters along the open West side
    if (i % 2 === 0 || i === st.stepCount - 1) {
      const bal = new THREE.Mesh(balusterGeo, creamTrimMat);
      bal.position.set(st.minX + 0.05, topY, zPos);
      bal.castShadow = true;
      stairs.add(bal);
    }
  }
  // Smooth continuous cylindrical oak handrail sweeping gently from bottom newel post up to upper landing
  const railPts: Array<[number, number, number]> = [
    [st.minX + 0.05, st.bottomY + 1.02, st.startZ + 0.08],
    [st.minX + 0.05, st.bottomY + 1.16, st.startZ - stairSpanZ * 0.08],
    [st.minX + 0.05, (st.bottomY + st.topY) * 0.5 + 0.96, (st.startZ + st.endZ) * 0.5],
    [st.minX + 0.05, st.topY + 0.88, st.endZ + stairSpanZ * 0.06],
    [st.minX + 0.05, st.topY + 0.95, st.endZ - 0.08],
  ];
  ctx.addTubeCurve(stairs, railPts, 0.052, oakDarkMat, 22, 12, woodInk);
  // Hand-turned cottage oak newel post with carved acorn finial at the foot of the stairs
  ctx.addOrganicMesh(
    stairs,
    createTurnedLatheGeometry('newelPost', 1.22, 0.098, 16),
    oakDarkMat,
    st.minX + 0.05,
    0,
    st.startZ + 0.08,
    woodInk,
  );

  /* ======================================================================== *
   * 4. ROOM 2: DAPUR CERAH (`kitchen_sunny`, West Wing Lantai 1, x: -14.6..-5)
   * ======================================================================== */

  const kitchen = new THREE.Group();
  kitchen.name = 'room_kitchen_sunny';
  floor1Group.add(kitchen);

  // Yellow Ceramic Tile Backsplash along North & West counter walls
  ctx.addBox(kitchen, 6.6, 1.05, 0.05, kitchenTileMat, -9.6, 1.52, -4.84, null);
  ctx.addBox(kitchen, 0.05, 1.05, 5.2, kitchenTileMat, -14.42, 1.52, -0.7, null);
  // Coral Retro Curved Fridge (NW corner, rounded 1950s SMEG-style silhouette + curved handles!)
  ctx.addRoundedBox(kitchen, 1.08, 2.24, 0.98, 0.16, coralMat, -13.75, 1.14, -4.18, woodInk);
  ctx.addTubeCurve(kitchen, [[-13.34, 1.72, -3.69], [-13.30, 1.52, -3.60], [-13.34, 1.32, -3.69]], 0.022, brassMat, 12, 8, null);
  ctx.addTubeCurve(kitchen, [[-13.34, 1.02, -3.69], [-13.30, 0.86, -3.61], [-13.34, 0.70, -3.69]], 0.020, brassMat, 12, 8, null);
  // North Oak Sink Counter & Softly Rounded Upper Cabinets + Brass Knobs + Cottage Counter Props + Kitchen Pendant!
  ctx.addRoundedBox(kitchen, 6.2, 0.92, 0.96, 0.04, oakLightMat, -9.6, 0.46, -4.26, woodInk);
  ctx.addRoundedBox(kitchen, 6.32, 0.095, 1.04, 0.032, oakMat, -9.6, 0.95, -4.24, woodInk);
  for (const kx of [-11.8, -10.8, -8.4, -7.4]) {
    ctx.addSphere(kitchen, 0.030, brassMat, kx, 0.68, -3.77, null);
  }
  ctx.addRoundedBox(kitchen, 1.12, 0.13, 0.66, 0.045, porcelainMat, -9.6, 0.98, -4.24, trimInk);
  ctx.addTubeCurve(kitchen, [[-9.6, 1.02, -4.54], [-9.6, 1.34, -4.52], [-9.6, 1.38, -4.34], [-9.6, 1.24, -4.28]], 0.024, brassMat, 14, 8, null);
  // Hand-thrown kitchen cookie jar, ceramic pitcher, potted kitchen herbs & wooden bread board on counter
  ctx.addOrganicMesh(kitchen, createTurnedLatheGeometry('lampGourd', 0.28, 0.13, 14), butterYellowMat, -11.45, 0.995, -4.18, woodInk);
  ctx.addOrganicMesh(kitchen, createTurnedLatheGeometry('ceramicVase', 0.24, 0.10, 14), skyBlueMat, -11.02, 0.995, -4.28, null);
  ctx.addPottedFoliage(kitchen, -7.65, 0.995, -4.22, 0.48, coralMat, leafGreenMat, null, woodInk);
  ctx.addOrganicMesh(kitchen, createOvalPebbleSlabGeometry(0.28, 0.18, 0.032, {bevel: 0.01}), walnutMat, -8.35, 1.01, -4.12, woodInk);
  ctx.addOrganicMesh(kitchen, createPlumpCushionGeometry(0.26, 0.14, 0.16, {puff: 0.22, roundness: 2.2, segs: [8, 6, 6]}), oakMat, -8.35, 1.09, -4.12, null);
  ctx.addRoundedBox(kitchen, 1.8, 0.9, 0.5, 0.045, oakLightMat, -11.6, 2.58, -4.56, woodInk);
  ctx.addRoundedBox(kitchen, 1.8, 0.9, 0.5, 0.045, oakLightMat, -7.4, 2.58, -4.56, woodInk);
  for (const kx of [-11.9, -11.3, -7.7, -7.1]) {
    ctx.addSphere(kitchen, 0.028, brassMat, kx, 2.28, -4.30, null);
  }
  // Warm cottage hanging pendant lamp centered over Dapur counter & runner rug
  ctx.addCyl(kitchen, 0.015, 0.015, 0.72, 8, brassMat, -9.6, 3.74, -2.2, null);
  ctx.addOrganicMesh(kitchen, createTurnedLatheGeometry('pleatedShade', 0.28, 0.36, 20), lampGlowMat, -9.6, 3.16, -2.2, 0xc4a056);
  ctx.addLampGlowHalo(kitchen, -9.6, 3.18, -2.2, 0.86, 0xffd68c, 0.10, 0.84);
  ctx.registerPracticalLamp({
    id: 'kitchen_center_pendant',
    position: [-9.6, 3.12, -2.2],
    colorHex: 0xffd284,
    radius: 7.8,
    dayIntensity: 0.18,
    afternoonIntensity: 0.84,
    nightIntensity: 1.56,
  });
  // West Counter + Vintage Stove & Turned Teapot/Kettle
  ctx.addRoundedBox(kitchen, 0.96, 0.92, 4.9, 0.04, oakLightMat, -13.9, 0.46, -0.7, woodInk);
  ctx.addRoundedBox(kitchen, 1.04, 0.095, 5.02, 0.032, oakMat, -13.88, 0.95, -0.7, woodInk);
  ctx.addRoundedBox(kitchen, 0.94, 0.92, 1.12, 0.05, porcelainMat, -13.9, 0.48, -1.8, trimInk);
  ctx.addOrganicMesh(kitchen, createTurnedLatheGeometry('lampGourd', 0.24, 0.16, 14), coralMat, -13.85, 0.995, -1.8, woodInk);
  ctx.addOrganicMesh(kitchen, createTurnedLatheGeometry('cuppedBowl', 0.17, 0.14, 14), butterYellowMat, -13.85, 0.995, -1.35, woodInk);
  // Soft Oval Woven Peach Kitchen Runner Rug
  ctx.addOrganicMesh(kitchen, createOvalPebbleSlabGeometry(2.25, 0.68, 0.024, {bevel: 0.008}), blushMat, -9.6, 0.016, -2.0, 0xc48a78);
  // Organic Oval Family Dining Table + Turned Tapered Legs + Ceramic Fruit Bowl + 4 Curved Storybook Dining Chairs!
  const diningLegGeo = ctx.trackGeo(createTurnedLatheGeometry('taperLeg', 0.75, 0.046, 12));
  ctx.addOrganicMesh(kitchen, createOvalPebbleSlabGeometry(1.16, 0.72, 0.09, {pebbleSquircle: 0.05}), oakLightMat, -11.1, 0.78, 2.95, woodInk);
  for (const [lx, lz] of [[-11.88, 2.52], [-10.32, 2.52], [-11.88, 3.38], [-10.32, 3.38]] as const) {
    const dLeg = new THREE.Mesh(diningLegGeo, oakMat);
    dLeg.position.set(lx, 0, lz);
    dLeg.rotation.z = lx > -11.1 ? 0.08 : -0.08;
    dLeg.rotation.x = lz > 2.95 ? -0.07 : 0.07;
    dLeg.castShadow = true;
    kitchen.add(dLeg);
  }
  ctx.addOrganicMesh(kitchen, createTurnedLatheGeometry('cuppedBowl', 0.15, 0.22, 16), porcelainMat, -11.1, 0.825, 2.95, trimInk);
  ctx.addSphere(kitchen, 0.09, coralMat, -11.17, 0.99, 2.91, woodInk);
  ctx.addSphere(kitchen, 0.085, leafGreenMat, -11.03, 0.99, 2.99, 0x547f46);
  ctx.addSphere(kitchen, 0.085, butterYellowMat, -11.11, 1.03, 2.95, woodInk);
  const dinChairSeatGeo = ctx.trackGeo(createPlumpCushionGeometry(0.46, 0.09, 0.44, {puff: 0.14, roundness: 2.4, segs: [8, 5, 8]}));
  const dinChairBackGeo = ctx.trackGeo(createArchedPanelGeometry(0.44, 0.48, 0.065, 0.16, 0.018));
  const dinChairLegGeo = ctx.trackGeo(createTurnedLatheGeometry('taperLeg', 0.45, 0.030, 10));
  for (const [cx, cz, ry] of [
    [-11.6, 2.16, 0],
    [-10.6, 2.16, 0],
    [-11.6, 3.74, Math.PI],
    [-10.6, 3.74, Math.PI],
  ] as const) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = ry;
    const seat = new THREE.Mesh(dinChairSeatGeo, sofaSageMat);
    seat.position.set(0, 0.47, 0);
    seat.castShadow = true;
    ch.add(seat);
    const back = new THREE.Mesh(dinChairBackGeo, oakLightMat);
    back.position.set(0, 0.48, -0.19);
    back.rotation.x = -0.08;
    back.castShadow = true;
    ch.add(back);
    for (const [dx, dz] of [[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]] as const) {
      const leg = new THREE.Mesh(dinChairLegGeo, oakMat);
      leg.position.set(dx, 0, dz);
      leg.rotation.z = dx > 0 ? 0.08 : -0.08;
      leg.rotation.x = dz > 0 ? -0.08 : 0.08;
      ch.add(leg);
    }
    kitchen.add(ch);
  }
  // Cottage Pantry Shelf with Rounded Ceramic Jars (South-West corner)
  ctx.addRoundedBox(kitchen, 1.85, 2.1, 0.64, 0.045, oakLightMat, -13.2, 1.06, 4.45, woodInk);
  ctx.addOrganicMesh(kitchen, createTurnedLatheGeometry('ceramicVase', 0.28, 0.14, 14), butterYellowMat, -13.65, 1.42, 4.4, woodInk);
  ctx.addOrganicMesh(kitchen, createTurnedLatheGeometry('ceramicVase', 0.30, 0.15, 14), sofaSageMat, -13.2, 1.42, 4.4, 0x528876);
  ctx.addOrganicMesh(kitchen, createTurnedLatheGeometry('ceramicVase', 0.26, 0.13, 14), coralMat, -12.75, 1.42, 4.4, woodInk);

  /* ======================================================================== *
   * 5. ROOM 3: RUANG SANTAI KELUARGA (`living_sofa`, East Wing L1, x: 5..14.6)
   * ======================================================================== */

  const lounge = new THREE.Group();
  lounge.name = 'room_living_sofa';
  floor1Group.add(lounge);

  // Round Pastel Layered Rug + subtle outer perimeter shadow
  ctx.addSoftShadowDisc(lounge, 9.8, 0.3, 2.58, 2.58, 0.006);
  ctx.addCyl(lounge, 2.45, 2.45, 0.024, 32, loungeMintMat, 9.8, 0.016, 0.3, 0x6ea498);
  ctx.addCyl(lounge, 1.82, 1.82, 0.028, 28, blushMat, 9.8, 0.018, 0.3, 0xc28a86);
  ctx.addCyl(lounge, 1.15, 1.15, 0.032, 24, butterYellowMat, 9.8, 0.02, 0.3, 0xc4a456);

  // Big Plump 3-Cushion Family Couch facing North (South side of Ruang Santai) + Rolled Club Arms + Squishy Pillows!
  const fCouch = new THREE.Group();
  fCouch.position.set(9.8, 0, 3.8);
  lounge.add(fCouch);
  ctx.addDirectionalCastShadow(fCouch, 0, 0, 2.08, 0.80, 1.25, 0.016);
  ctx.addOrganicMesh(fCouch, createOvalPebbleSlabGeometry(1.80, 0.56, 0.08, {pebbleSquircle: 0.06}), oakMat, 0, 0.22, 0, woodInk);
  ctx.addOrganicMesh(
    fCouch,
    createPlumpCushionGeometry(3.26, 0.18, 1.06, {puff: 0.08, bottomTuck: 0.07, roundness: 2.7, segs: [10, 6, 6]}),
    loungeMintMat,
    0,
    0.31,
    0,
    0x60988c,
  );
  const fSeatGeo = ctx.trackGeo(
    createPlumpCushionGeometry(1.06, 0.28, 1.02, {puff: 0.17, bottomTuck: 0.05, roundness: 2.35, segs: [10, 8, 8]}),
  );
  for (const sx of [-1.07, 0, 1.07]) {
    const c = new THREE.Mesh(fSeatGeo, loungeMintMat);
    c.position.set(sx, 0.49, -0.04);
    c.castShadow = true;
    c.receiveShadow = true;
    fCouch.add(c);
  }
  const fBack = ctx.addOrganicMesh(
    fCouch,
    createPlumpCushionGeometry(3.22, 0.78, 0.32, {
      puff: 0.14,
      crownArch: 0.15,
      tuftCount: 3,
      tuftDepth: 0.036,
      taperTop: 0.05,
      roundness: 2.4,
      segs: [16, 10, 8],
    }),
    loungeMintMat,
    0,
    0.90,
    0.40,
    0x60988c,
  );
  fBack.rotation.y = Math.PI;
  fBack.rotation.x = 0.10;
  const fArmGeo = ctx.trackGeo(createRolledArmrestGeometry(0.195, 1.08, 0.68, [10, 10, 10]));
  for (const side of [-1, 1] as const) {
    const arm = new THREE.Mesh(fArmGeo, loungeMintMat);
    arm.position.set(side * 1.72, 0.58, 0);
    arm.rotation.z = -side * 0.06;
    arm.castShadow = true;
    arm.receiveShadow = true;
    fCouch.add(arm);
  }
  for (const [lx, lz] of [[-1.56, -0.38], [1.56, -0.38], [-1.56, 0.38], [1.56, 0.38]] as const) {
    const leg = new THREE.Mesh(sofaLegGeo, oakMat);
    leg.position.set(lx, 0.01, lz);
    fCouch.add(leg);
  }
  ctx.addRoundedBox(fCouch, 3.06, 0.06, 0.14, 0.025, creviceShadowMat, 0, 0.60, 0.24, null);
  const fp1 = ctx.addOrganicMesh(fCouch, createSquishyPillowGeometry(0.50, 0.45, 0.19), butterYellowMat, -1.04, 0.79, 0.14, 0xc2a256);
  fp1.rotation.set(0.22, -0.22, 0.10);
  const fp2 = ctx.addOrganicMesh(fCouch, createSquishyPillowGeometry(0.50, 0.45, 0.19), blushMat, 0.98, 0.79, 0.14, 0xb87670);
  fp2.rotation.set(0.20, 0.24, -0.12);

  // Organic Pebble-Oval Lounge Coffee Table + Hand-Thrown Teapot & Teacup + Grounded Shadow ABOVE Layered Rug
  ctx.addDirectionalCastShadow(lounge, 9.8, 2.0, 0.96, 0.56, 0.55, 0.040);
  ctx.addOrganicMesh(lounge, createOvalPebbleSlabGeometry(0.84, 0.44, 0.078, {pebbleSquircle: 0.05}), oakLightMat, 9.8, 0.44, 2.0, woodInk);
  for (const [lx, lz] of [[9.22, 1.74], [10.38, 1.74], [9.22, 2.26], [10.38, 2.26]] as const) {
    const leg = new THREE.Mesh(tableLegGeo, oakMat);
    leg.position.set(lx, 0.02, lz);
    leg.rotation.z = lx > 9.8 ? 0.10 : -0.10;
    leg.rotation.x = lz > 2.0 ? -0.09 : 0.09;
    leg.castShadow = true;
    lounge.add(leg);
  }
  // Cute thrown ceramic teapot with curved spout & handle + matching teacup
  ctx.addOrganicMesh(lounge, createTurnedLatheGeometry('lampGourd', 0.22, 0.135, 16), coralMat, 9.64, 0.478, 2.0, woodInk);
  ctx.addTubeCurve(lounge, [[9.52, 0.58, 2.0], [9.44, 0.65, 2.0], [9.52, 0.68, 2.0]], 0.016, coralMat, 10, 6, null);
  ctx.addOrganicMesh(lounge, createTurnedLatheGeometry('cuppedBowl', 0.095, 0.062, 14), porcelainMat, 10.02, 0.478, 1.95, trimInk);

  // Volumetric Sunlight Shaft streaming through Ruang Santai's East window across the layered rug!
  ctx.addWindowSunbeamShaft(lounge, {
    x: 14.32,
    y: 2.9,
    z: -1.1,
    width: 2.2,
    height: 1.9,
    length: 5.0,
    dirX: -0.68,
    dirY: -0.64,
    dirZ: 0.35,
    opacity: 0.15,
  });

  // Plush Cream Cottage Reading Club Armchair (Plump Domed Seat + Curved Tufted Wing Back + Rolled Arms + Blush Pillow!)
  const readChair = new THREE.Group();
  readChair.position.set(13.06, 0, -2.98);
  readChair.rotation.y = -0.34;
  lounge.add(readChair);
  ctx.addDirectionalCastShadow(readChair, 0, 0, 0.96, 0.88, 1.15, 0.015);
  ctx.addOrganicMesh(readChair, createOvalPebbleSlabGeometry(0.68, 0.58, 0.15, {pebbleSquircle: 0.06}), porcelainMat, 0, 0.27, 0.02, trimInk);
  ctx.addOrganicMesh(
    readChair,
    createPlumpCushionGeometry(1.02, 0.32, 0.98, {puff: 0.18, bottomTuck: 0.05, roundness: 2.3, segs: [12, 8, 8]}),
    porcelainMat,
    0,
    0.47,
    0.06,
    trimInk,
  );
  const rcBack = ctx.addOrganicMesh(
    readChair,
    createPlumpCushionGeometry(1.16, 0.86, 0.34, {
      puff: 0.15,
      crownArch: 0.16,
      tuftCount: 1,
      tuftDepth: 0.036,
      taperTop: 0.07,
      roundness: 2.35,
      segs: [12, 10, 8],
    }),
    porcelainMat,
    0,
    0.88,
    -0.38,
    trimInk,
  );
  rcBack.rotation.x = -0.14;
  ctx.addSphere(readChair, 0.034, oakDarkMat, 0, 0.92, -0.20, null, [1.0, 1.0, 0.5]);
  const rcArmGeo = ctx.trackGeo(createRolledArmrestGeometry(0.19, 1.02, 0.62, [10, 10, 10]));
  for (const side of [-1, 1] as const) {
    const rArm = new THREE.Mesh(rcArmGeo, porcelainMat);
    rArm.position.set(side * 0.60, 0.55, 0.0);
    rArm.rotation.z = -side * 0.09;
    rArm.castShadow = true;
    rArm.receiveShadow = true;
    readChair.add(rArm);
  }
  const rcPillow = ctx.addOrganicMesh(readChair, createSquishyPillowGeometry(0.46, 0.42, 0.18), blushMat, -0.12, 0.76, -0.10, 0xb87670);
  rcPillow.rotation.set(-0.22, 0.24, 0.14);
  ctx.addRoundedBox(readChair, 0.92, 0.055, 0.12, 0.025, creviceShadowMat, 0, 0.61, -0.22, null);
  for (const [lx, lz] of [[-0.48, -0.38], [0.48, -0.38], [-0.48, 0.38], [0.48, 0.38]] as const) {
    const leg = new THREE.Mesh(sofaLegGeo, oakDarkMat);
    leg.position.set(lx, 0.01, lz);
    leg.rotation.z = lx > 0 ? 0.11 : -0.11;
    leg.rotation.x = lz > 0 ? -0.10 : 0.10;
    leg.castShadow = true;
    readChair.add(leg);
    ctx.addSoftShadowDisc(readChair, lx, lz, 0.14, 0.14, 0.017);
  }

  // Hand-Turned Cottage Wooden Floor Lamp (Stepped Ogee Foot + Turned Column + Flared Pleated Linen Shade!)
  ctx.addDirectionalCastShadow(lounge, 11.95, -4.10, 0.36, 0.36, 1.9, 0.015);
  ctx.addOrganicMesh(lounge, createTurnedLatheGeometry('floorLampBase', 0.14, 0.24, 18), oakDarkMat, 11.95, 0, -4.10, woodInk);
  ctx.addOrganicMesh(lounge, createTurnedLatheGeometry('baluster', 1.62, 0.054, 14), oakDarkMat, 11.95, 0.11, -4.10, woodInk);
  ctx.addOrganicMesh(lounge, createTurnedLatheGeometry('pleatedShade', 0.42, 0.35, 22), lampGlowMat, 11.95, 1.68, -4.10, 0xc4a056);
  ctx.addSphere(lounge, 0.032, brassMat, 11.95, 2.13, -4.10, null);
  ctx.addLampGlowHalo(lounge, 11.95, 1.88, -4.10, 0.92, 0xffd27e, 0.08, 0.88);
  ctx.registerPracticalLamp({
    id: 'lounge_floor_lamp',
    position: [11.95, 1.92, -3.98],
    colorHex: 0xffc86c,
    radius: 7.4,
    dayIntensity: 0.14,
    afternoonIntensity: 0.98,
    nightIntensity: 1.78,
  });

  // Tall Soft-Bullnose Cottage Oak Bookcase along East wall with rounded-spine books & studio pottery
  ctx.addRoundedBox(lounge, 0.60, 2.4, 3.1, 0.055, oakLightMat, 14.02, 1.2, 0.4, woodInk);
  const bookMats = [coralMat, skyBlueMat, butterYellowMat, sofaSageMat, lilacMat];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 0.68 + shelf * 0.62;
    for (let b = 0; b < 7; b++) {
      if (shelf === 2 && b === 3) {
        ctx.addOrganicMesh(lounge, createTurnedLatheGeometry('ceramicVase', 0.28, 0.11, 14), porcelainMat, 13.84, sy - 0.16, -0.75 + b * 0.38, trimInk);
      } else {
        const bk = ctx.addRoundedBox(lounge, 0.26, 0.34 + (b % 2) * 0.05, 0.16, 0.022, bookMats[(shelf * 3 + b) % bookMats.length], 13.84, sy, -0.75 + b * 0.38, woodInk);
        if (b === 6) bk.rotation.x = 0.18;
      }
    }
  }
  ctx.addDirectionalCastShadow(lounge, 5.45, -3.95, 0.48, 0.48, 1.15, 0.015);
  ctx.addPottedFoliage(lounge, 5.45, 0, -3.95, 0.96, coralMat, leafGreenMat, blushMat, woodInk);

  // BING-STYLE ARCHED LIMESTONE FIREPLACE + CURVED POT-BELLY CAST-IRON STOVE + WOVEN LOG BASKET + SCULPTED GARLAND!
  const hearth = new THREE.Group();
  hearth.name = 'lounge_bing_fireplace';
  hearth.position.set(7.25, 0, -4.62);
  lounge.add(hearth);
  ctx.addDirectionalCastShadow(hearth, 0, 0.32, 1.50, 0.80, 1.75, 0.014);
  // Organic rounded pebble-front dark slate hearth apron
  ctx.addOrganicMesh(hearth, createOvalPebbleSlabGeometry(1.26, 0.56, 0.13, {pebbleSquircle: 0.08}), castIronMat, 0, 0.065, 0.24, null);
  // Sculpted arched limestone brick surround (curved plaster/brick arch framing recessed firebox!)
  ctx.addOrganicMesh(hearth, createArchedPanelGeometry(1.10, 1.18, 0.18, 0.46, 0.02), castIronMat, 0, 0.12, -0.02, null);
  ctx.addArchFrame(hearth, 1.06, 0.72, 0.46, 0.54, stoneBrickMat, 0, 0.12, 0.04, trimInk);
  // Softly chamfered limestone breast cheeks blending smoothly under the walnut mantel
  ctx.addRoundedBox(hearth, 2.02, 0.24, 0.56, 0.05, stoneBrickMat, 0, 1.54, 0.04, trimInk);

  // Handcrafted British Cottage Pot-Belly Cast-Iron Wood Stove (Turned Belly + Curved Dome Lid + Stovepipe Flue + Curved Legs!)
  ctx.addOrganicMesh(hearth, createTurnedLatheGeometry('stoveBody', 0.86, 0.39, 18), castIronMat, 0, 0.19, 0.22, null);
  // 4 cute splayed stove feet resting cleanly on the slate hearth apron
  for (const [fx, fz] of [[-0.22, 0.04], [0.22, 0.04], [-0.22, 0.40], [0.22, 0.40]] as const) {
    ctx.addCyl(hearth, 0.042, 0.028, 0.16, 10, castIronMat, fx, 0.16, fz, null);
  }
  // Cylindrical cast-iron chimney stovepipe rising from stove dome up into the stone arch
  ctx.addCyl(hearth, 0.11, 0.115, 0.62, 14, castIronMat, 0, 1.18, 0.18, null);
  // Arched glowing cast-iron firebox window + iron mullion cross + brass door latch
  ctx.addOrganicMesh(hearth, createArchedPanelGeometry(0.42, 0.38, 0.08, 0.15, 0.015), fireEmberMat, 0, 0.39, 0.56, null);
  ctx.addTorus(hearth, 0.21, 0.026, 8, 18, castIronMat, 0, 0.57, 0.59, null);
  ctx.addCyl(hearth, 0.018, 0.018, 0.38, 8, castIronMat, 0, 0.57, 0.60, null);
  ctx.addCyl(hearth, 0.018, 0.018, 0.38, 8, castIronMat, 0, 0.57, 0.60, null).rotation.z = Math.PI / 2;
  ctx.addSphere(hearth, 0.030, brassMat, 0.24, 0.57, 0.60, null);

  // Cozy Woven Round Wicker Firewood Basket beside hearth filled with split birch logs!
  ctx.addOrganicMesh(hearth, createTurnedLatheGeometry('cuppedBowl', 0.36, 0.26, 16), oakMat, 1.18, 0.08, 0.38, woodInk);
  ctx.addTorus(hearth, 0.25, 0.025, 8, 18, oakDarkMat, 1.18, 0.43, 0.38, null).rotation.x = Math.PI / 2;
  for (const [lx, lz, rz] of [[-0.08, 0.02, 0.18], [0.06, -0.04, -0.15], [0.0, 0.06, 0.06], [0.10, 0.05, -0.24]] as const) {
    const log = ctx.addCyl(hearth, 0.045, 0.05, 0.34, 8, walnutMat, 1.18 + lx, 0.36, 0.38 + lz, null);
    log.rotation.z = rz;
    log.rotation.x = 0.12;
  }

  // Warm flickering ember glow halo + real physical fireplace point light illuminating hearth & rug!
  ctx.addLampGlowHalo(hearth, 0, 0.58, 0.68, 0.88, 0xff9438, 0.24, 0.96);
  ctx.registerPracticalLamp({
    id: 'lounge_fireplace_hearth',
    position: [7.25, 0.72, -3.92],
    colorHex: 0xff8b36,
    radius: 6.8,
    dayIntensity: 0.32,
    afternoonIntensity: 1.08,
    nightIntensity: 1.85,
  });

  // Bullnose Curved Walnut Mantel supported by Carved Rounded Corbels + Sculpted Pine Swag + Ceramic Vase + Framed Art!
  ctx.addOrganicMesh(hearth, createOvalPebbleSlabGeometry(1.18, 0.39, 0.13, {pebbleSquircle: 0.10}), walnutMat, 0, 1.70, 0.12, woodInk);
  for (const cx of [-0.76, 0.76]) {
    ctx.addSphere(hearth, 0.11, walnutMat, cx, 1.56, 0.24, null, [0.82, 1.15, 0.92]);
  }
  // Cozy rounded crimson cottage stocking hung from mantel
  ctx.addRoundedBox(hearth, 0.17, 0.38, 0.08, 0.04, crimsonMat, -0.76, 1.38, 0.44, null);
  const foot = ctx.addSphere(hearth, 0.095, crimsonMat, -0.71, 1.19, 0.44, null, [1.28, 0.76, 0.58]);
  foot.rotation.z = -0.18;
  ctx.addRoundedBox(hearth, 0.21, 0.10, 0.10, 0.04, porcelainMat, -0.76, 1.56, 0.44, null);
  // Hand-thrown pastel ceramic vase perched on the right end of the mantel
  ctx.addOrganicMesh(hearth, createTurnedLatheGeometry('ceramicVase', 0.26, 0.095, 14), skyBlueMat, 0.86, 1.76, 0.16, null);
  // Sculpted arched pine leaf swag draping gracefully along the walnut mantel (ZERO floating spheres!)
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const lx = -0.92 + t * 1.84;
    const ly = 1.78 + Math.sin(t * Math.PI) * 0.04;
    for (const side of [-1, 1] as const) {
      const lf = new THREE.Mesh(ivyLeafGeo, (i + (side > 0 ? 1 : 0)) % 3 === 0 ? leafGreenMat : deepPineMat);
      lf.position.set(lx, ly, 0.28 + (i % 2) * 0.04);
      lf.rotation.order = 'YXZ';
      lf.rotation.y = side * 0.72;
      lf.rotation.x = 0.25 + side * 0.22;
      lf.scale.setScalar(1.25);
      hearth.add(lf);
    }
    if (i % 3 === 1) {
      ctx.addSphere(hearth, 0.032, crimsonMat, lx + 0.03, ly + 0.03, 0.36, null);
    }
  }
  ctx.addRoundedBox(hearth, 1.48, 1.18, 0.085, 0.03, creamTrimMat, 0, 2.70, -0.18, trimInk);
  const hearthArt = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(1.26, 0.96)), abstractArtMat);
  hearthArt.position.set(0, 2.70, -0.13);
  hearth.add(hearthArt);

  /* ======================================================================== *
   * 6. BACK SUNROOM HALLWAY (x: -5..+5, z: -9.2..-5.0)
   * ======================================================================== */

  const backHall = new THREE.Group();
  backHall.name = 'room_back_hallway';
  floor1Group.add(backHall);
  ctx.addBox(backHall, 6.8, 0.022, 1.55, lilacMat, 0, 0.016, -7.1, 0x9e88ae);
  ctx.addBox(backHall, 5.8, 0.026, 1.12, porcelainMat, 0, 0.018, -7.1, trimInk);
  ctx.addPottedFoliage(backHall, -3.85, 0, -8.35, 0.9, coralMat, leafGreenMat, butterYellowMat, woodInk);
  ctx.addPottedFoliage(backHall, 3.85, 0, -8.35, 0.9, coralMat, leafGreenMat, blushMat, woodInk);
  // Framed family art along back hallway south wall
  const rainbowMat = ctx.createCelMat({colorHex: 0xffffff, map: rainbowTex, flatness: 0.9});
  ctx.addBox(backHall, 0.92, 0.92, 0.06, oakMat, -1.6, 1.95, -5.14, woodInk);
  const hallArt = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.76, 0.76)), rainbowMat);
  hallArt.rotation.y = Math.PI;
  hallArt.position.set(-1.6, 1.95, -5.18);
  backHall.add(hallArt);

  /* ======================================================================== *
   * 7. ROOM 4: KAMAR MANDI PASTEL (`bathroom_pastel`, NW Wing L1)
   * ======================================================================== */

  const bath = new THREE.Group();
  bath.name = 'room_bathroom_pastel';
  floor1Group.add(bath);

  const bathBrassMat = ctx.createCelMat({colorHex: 0xdfb25c, shadowTintHex: 0xb08234, flatness: 0.58, surfaceType: 'metal'});
  const bathMatFabric = ctx.createCelMat({colorHex: 0xf4a89a, shadowTintHex: 0xd07e70, flatness: 0.72, surfaceType: 'fabric'});
  const bathFoamMat = ctx.createCelMat({colorHex: 0xfffdf8, shadowTintHex: 0xdcebf0, flatness: 0.88, surfaceType: 'matte'});

  // Sculpted Oval Freestanding Clawfoot Porcelain Bathtub + Gooseneck Faucet + Bubbles + Rubber Ducky!
  const tub = new THREE.Group();
  tub.position.set(-10.8, 0, -12.65);
  bath.add(tub);
  ctx.addSoftShadowDisc(tub, 0, 0, 1.52, 0.84);
  for (const [fx, fz] of [[-0.95, -0.44], [0.95, -0.44], [-0.95, 0.44], [0.95, 0.44]]) {
    ctx.addSphere(tub, 0.11, bathBrassMat, fx, 0.09, fz, woodInk, [1.1, 0.85, 1.1]);
  }
  ctx.addOrganicMesh(
    tub,
    createOvalPebbleSlabGeometry(1.38, 0.72, 0.74, {bevel: 0.16, pebbleSquircle: 0.04}),
    porcelainMat,
    0,
    0.48,
    0,
    trimInk,
  );
  ctx.addOrganicMesh(
    tub,
    createOvalPebbleSlabGeometry(1.44, 0.77, 0.10, {bevel: 0.045, pebbleSquircle: 0.04}),
    porcelainMat,
    0,
    0.84,
    0,
    trimInk,
  );
  ctx.addOrganicMesh(
    tub,
    createOvalPebbleSlabGeometry(1.18, 0.56, 0.04, {bevel: 0.015, pebbleSquircle: 0.03}),
    waterMat,
    0,
    0.87,
    0,
    null,
  );
  // Curved gooseneck brass tub spout & twin hot/cold knobs
  ctx.addTubeCurve(
    tub,
    [
      [-1.30, 0.85, 0],
      [-1.30, 1.12, 0],
      [-1.12, 1.22, 0],
      [-0.96, 1.07, 0],
    ],
    0.036,
    bathBrassMat,
    14,
    8,
    null,
  );
  ctx.addSphere(tub, 0.05, bathBrassMat, -1.30, 0.92, -0.18, null);
  ctx.addSphere(tub, 0.05, bathBrassMat, -1.30, 0.92, 0.18, null);
  // Fluffy pearlescent bath bubbles + cheerful rubber ducky
  for (const [bx, by, bz, br] of [
    [-0.55, 0.91, 0.14, 0.14],
    [-0.36, 0.93, 0.22, 0.11],
    [-0.68, 0.90, -0.06, 0.12],
    [-0.22, 0.90, -0.18, 0.13],
    [0.08, 0.91, -0.20, 0.10],
    [0.72, 0.91, 0.14, 0.13],
  ]) {
    ctx.addSphere(tub, br, bathFoamMat, bx, by, bz, null, [1.05, 0.78, 1.05]);
  }
  ctx.addSphere(tub, 0.14, butterYellowMat, 0.34, 0.92, 0.06, 0xb89640, [1.15, 0.9, 0.95]);
  ctx.addSphere(tub, 0.10, butterYellowMat, 0.45, 1.05, 0.06, 0xb89640);
  ctx.addCone(tub, 0.04, 0.08, 10, coralMat, 0.55, 1.05, 0.06, woodInk).rotation.z = -Math.PI / 2;
  // Plush oval peach bath mat in front of tub
  ctx.addOrganicMesh(
    bath,
    createOvalPebbleSlabGeometry(0.96, 0.50, 0.036, {bevel: 0.015, pebbleSquircle: 0.05}),
    bathMatFabric,
    -10.8,
    0.022,
    -11.15,
    0xc28478,
  );

  // Sculpted Oak Vanity + Oval Porcelain Top + Cupped Vessel Sink + Arched Mirror (West wall)
  ctx.addRoundedBox(bath, 0.94, 0.82, 2.42, 0.12, oakLightMat, -13.45, 0.50, -9.0, woodInk);
  for (const [vx, vz] of [[-13.06, -10.05], [-13.06, -7.95], [-13.82, -10.05], [-13.82, -7.95]]) {
    ctx.addSphere(bath, 0.075, oakMat, vx, 0.075, vz, woodInk);
  }
  ctx.addOrganicMesh(
    bath,
    createOvalPebbleSlabGeometry(0.55, 1.28, 0.09, {bevel: 0.035, pebbleSquircle: 0.14}),
    porcelainMat,
    -13.42,
    0.94,
    -9.0,
    trimInk,
  );
  ctx.addOrganicMesh(
    bath,
    createTurnedLatheGeometry('cuppedBowl', 0.18, 0.34, 18),
    porcelainMat,
    -13.36,
    0.96,
    -9.0,
    trimInk,
  );
  ctx.addTubeCurve(
    bath,
    [
      [-13.78, 0.98, -9.0],
      [-13.78, 1.26, -9.0],
      [-13.60, 1.34, -9.0],
      [-13.48, 1.20, -9.0],
    ],
    0.026,
    bathBrassMat,
    12,
    8,
    null,
  );
  ctx.addOrganicMesh(
    bath,
    createTurnedLatheGeometry('ceramicVase', 0.22, 0.075, 14),
    sofaSageMat,
    -13.34,
    0.98,
    -8.28,
    null,
  );
  // Arched Oak-Framed Mirror above Vanity
  const mirrorFrame = ctx.addOrganicMesh(
    bath,
    createArchedPanelGeometry(1.24, 1.14, 0.08, 0.44, 0.025),
    oakMat,
    -13.94,
    1.46,
    -9.0,
    woodInk,
  );
  mirrorFrame.rotation.y = Math.PI / 2;
  const mirrorGlass = ctx.addOrganicMesh(
    bath,
    createArchedPanelGeometry(1.06, 0.96, 0.04, 0.38, 0.012),
    skyBlueMat,
    -13.89,
    1.54,
    -9.0,
    null,
  );
  mirrorGlass.rotation.y = Math.PI / 2;

  // Softly Contoured Porcelain Toilet (NE corner of bathroom)
  ctx.addOrganicMesh(
    bath,
    createTurnedLatheGeometry('cuppedBowl', 0.45, 0.33, 18),
    porcelainMat,
    -6.9,
    0.0,
    -12.75,
    trimInk,
  );
  ctx.addOrganicMesh(
    bath,
    createOvalPebbleSlabGeometry(0.28, 0.33, 0.075, {bevel: 0.032, pebbleSquircle: 0.05}),
    porcelainMat,
    -6.9,
    0.47,
    -12.72,
    trimInk,
  );
  ctx.addRoundedBox(bath, 0.62, 0.68, 0.34, 0.11, porcelainMat, -6.9, 0.78, -13.18, trimInk);
  ctx.addSphere(bath, 0.045, bathBrassMat, -6.9, 1.14, -13.18, null, [1.2, 0.55, 1.2]);

  // Arched-Top Linen Cabinet with Rolled Plush Towels + Round Laundry Basket (SW of bathroom)
  ctx.addOrganicMesh(
    bath,
    createArchedPanelGeometry(1.24, 1.94, 0.10, 0.42, 0.03),
    oakMat,
    -12.2,
    0,
    -5.32,
    woodInk,
  );
  ctx.addRoundedBox(bath, 1.18, 0.94, 0.64, 0.09, oakLightMat, -12.2, 0.48, -5.62, woodInk);
  ctx.addRoundedBox(bath, 1.16, 0.07, 0.58, 0.03, oakLightMat, -12.2, 1.22, -5.62, woodInk);
  ctx.addCyl(bath, 0.13, 0.13, 0.44, 14, butterYellowMat, -12.48, 1.38, -5.60, woodInk).rotation.z = Math.PI / 2;
  ctx.addCyl(bath, 0.13, 0.13, 0.44, 14, sofaSageMat, -11.92, 1.38, -5.60, 0x528876).rotation.z = Math.PI / 2;
  ctx.addCyl(bath, 0.11, 0.11, 0.42, 14, bathMatFabric, -12.20, 1.54, -5.60, 0xc28478).rotation.z = Math.PI / 2;
  // Round woven laundry hamper beside linen cabinet
  ctx.addOrganicMesh(
    bath,
    createTurnedLatheGeometry('cuppedBowl', 0.56, 0.34, 16),
    oakLightMat,
    -10.85,
    0,
    -5.65,
    woodInk,
  );

  /* ======================================================================== *
   * 8. ROOM 5: RUANG MAINAN & LEGO (`playroom_toys`, NE Wing L1)
   * ======================================================================== */

  const playroom = new THREE.Group();
  playroom.name = 'room_playroom_toys';
  floor1Group.add(playroom);

  // Colorful Checker Play Mat
  const playMatMaterial = ctx.createCelMat({colorHex: 0xffffff, map: playMatTex, shadowTintHex: 0xddd4c4, flatness: 0.86, surfaceType: 'fabric'});
  ctx.addBox(playroom, 4.8, 0.024, 4.2, playMatMaterial, 9.8, 0.018, -9.2, trimInk);

  // Softly Rounded Oak Toy Cubbies along North wall with plump pastel storage baskets
  ctx.addRoundedBox(playroom, 5.8, 1.12, 0.78, 0.12, oakLightMat, 9.55, 0.58, -13.15, woodInk);
  const binMats = [coralMat, skyBlueMat, butterYellowMat, sofaSageMat, lilacMat];
  for (let i = 0; i < 5; i++) {
    ctx.addRoundedBox(playroom, 0.86, 0.56, 0.68, 0.14, binMats[i], 7.35 + i * 1.1, 0.44, -13.06, woodInk);
    ctx.addTorus(playroom, 0.09, 0.022, 8, 16, creamTrimMat, 7.35 + i * 1.1, 0.52, -12.71, null);
  }
  // Cute plush teddy bear & rainbow stacking rings on top of toy cubby
  ctx.addSphere(playroom, 0.16, oakMat, 7.7, 1.30, -13.1, woodInk, [1.0, 1.15, 0.9]);
  ctx.addSphere(playroom, 0.12, oakMat, 7.7, 1.50, -13.1, woodInk);
  ctx.addSphere(playroom, 0.045, oakMat, 7.59, 1.60, -13.1, woodInk);
  ctx.addSphere(playroom, 0.045, oakMat, 7.81, 1.60, -13.1, woodInk);
  for (let r = 0; r < 4; r++) {
    ctx.addTorus(playroom, 0.15 - r * 0.026, 0.036, 10, 18, binMats[r], 11.2, 1.19 + r * 0.068, -13.1, null).rotation.x = Math.PI / 2;
  }

  // Organic Pebble Oak Lego Table on 4 Turned Tapered Legs + Colorful Rounded Bricks + Knitted Pouf Stools!
  ctx.addSoftShadowDisc(playroom, 9.9, -10.35, 1.24, 0.76);
  ctx.addOrganicMesh(
    playroom,
    createOvalPebbleSlabGeometry(1.12, 0.62, 0.09, {bevel: 0.035, pebbleSquircle: 0.10}),
    oakLightMat,
    9.9,
    0.62,
    -10.35,
    woodInk,
  );
  for (const [lx, lz] of [[9.05, -10.72], [10.75, -10.72], [9.05, -9.98], [10.75, -9.98]]) {
    const leg = ctx.addOrganicMesh(
      playroom,
      createTurnedLatheGeometry('taperLeg', 0.60, 0.052, 12),
      oakMat,
      lx,
      0,
      lz,
      woodInk,
    );
    leg.rotation.z = lx < 9.9 ? -0.08 : 0.08;
    leg.rotation.x = lz < -10.35 ? 0.07 : -0.07;
  }
  ctx.addRoundedBox(playroom, 0.36, 0.30, 0.36, 0.07, coralMat, 9.45, 0.81, -10.35, woodInk);
  ctx.addRoundedBox(playroom, 0.28, 0.42, 0.28, 0.06, skyBlueMat, 9.88, 0.87, -10.32, 0x507898);
  ctx.addRoundedBox(playroom, 0.34, 0.24, 0.34, 0.06, butterYellowMat, 10.34, 0.78, -10.38, woodInk);

  // Knitted Tufted Round Floor Pouf Stools + Big Plush Lilac Beanbag Lounger!
  const coralPoufMat = ctx.createCelMat({colorHex: 0xf48c78, shadowTintHex: 0xc86452, flatness: 0.72, surfaceType: 'fabric'});
  const skyPoufMat = ctx.createCelMat({colorHex: 0x8cc2e6, shadowTintHex: 0x6094ba, flatness: 0.72, surfaceType: 'fabric'});
  const lilacPoufMat = ctx.createCelMat({colorHex: 0xc8b2ea, shadowTintHex: 0x9882bc, flatness: 0.72, surfaceType: 'fabric'});
  ctx.addOrganicMesh(playroom, createTuftedPoufGeometry(0.27, 0.38, 12), coralPoufMat, 9.28, 0, -9.45, woodInk);
  ctx.addOrganicMesh(playroom, createTuftedPoufGeometry(0.27, 0.38, 12), skyPoufMat, 10.52, 0, -9.45, 0x507898);
  ctx.addOrganicMesh(playroom, createTuftedPoufGeometry(0.56, 0.44, 12), lilacPoufMat, 7.35, 0, -8.85, 0x7e68a6);

  // Cozy Soft Draped Fabric Cottage Teepee Tent (East side of Playroom)
  const teepeeMat = ctx.createCelMat({colorHex: 0xfbf4e4, shadowTintHex: 0xd8ccb4, flatness: 0.76, surfaceType: 'fabric'});
  ctx.addCone(playroom, 1.06, 2.24, 16, teepeeMat, 13.2, 1.12, -10.4, trimInk);
  ctx.addCone(playroom, 0.52, 0.72, 16, blushMat, 13.2, 1.92, -10.4, 0xc28278);
  // Crossed wooden teepee poles peeking cleanly above the crown
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2 + 0.4;
    const pole = ctx.addCyl(playroom, 0.028, 0.032, 0.56, 8, oakMat, 13.2 + Math.cos(a) * 0.06, 2.38, -10.4 + Math.sin(a) * 0.06, woodInk);
    pole.rotation.z = Math.cos(a) * 0.28;
    pole.rotation.x = Math.sin(a) * 0.28;
  }
  const teepeePillow = ctx.addOrganicMesh(
    playroom,
    createSquishyPillowGeometry(0.46, 0.36, 0.18),
    coralPoufMat,
    12.42,
    0.18,
    -9.95,
    woodInk,
  );
  teepeePillow.rotation.set(-0.35, -0.55, 0.12);

  // Arched-Top Storybook Book Rack (SE of Playroom)
  const playBookRack = ctx.addOrganicMesh(
    playroom,
    createArchedPanelGeometry(2.15, 1.62, 0.64, 0.38, 0.04),
    oakLightMat,
    13.98,
    0,
    -7.1,
    woodInk,
  );
  playBookRack.rotation.y = -Math.PI / 2;
  // Cheerful Pastel Bunting Pennants on a Draped Catenary Cord across Playroom ceiling
  const buntingPts: Array<[number, number, number]> = [];
  for (let i = 0; i < 7; i++) {
    const px = 6.6 + i * 1.1;
    const py = 3.55 - Math.sin((i / 6) * Math.PI) * 0.35;
    buntingPts.push([px, py + 0.16, -9.2]);
    ctx.addCone(playroom, 0.22, 0.36, 3, binMats[i % binMats.length], px, py, -9.2, woodInk).rotation.x = Math.PI;
  }
  ctx.addTubeCurve(playroom, buntingPts, 0.018, oakMat, 14, 6, null);

  /* ======================================================================== *
   * 9. LANTAI 1 CEILINGS (WITH REAL STAIRWELL CUTOUT!)
   * ======================================================================== */

  const addCeilingRect = (
    parent: THREE.Object3D,
    w: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(w, d)), ceilingMat);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    parent.add(m);
  };

  // Kitchen, Lounge, Back Hallway, Bathroom, Playroom ceilings
  addCeilingRect(floor1CeilingGroup, 9.6, 10.0, -9.8, H1, 0);
  addCeilingRect(floor1CeilingGroup, 9.6, 10.0, 9.8, H1, 0);
  addCeilingRect(floor1CeilingGroup, 10.0, 4.2, 0, H1, -7.1);
  addCeilingRect(floor1CeilingGroup, 9.2, 8.8, -9.6, H1, -9.4);
  addCeilingRect(floor1CeilingGroup, 9.6, 8.8, 9.8, H1, -9.4);
  // Ruang Tamu ceiling split around the REAL open stairwell cutout (x: 2.75..4.92, z: -4.82..-0.25)!
  const sw = HALO_HOUSE_STAIRWELL_CUTOUT;
  addCeilingRect(floor1CeilingGroup, sw.minX - -5.0, 10.0, (-5.0 + sw.minX) * 0.5, H1, 0);
  addCeilingRect(floor1CeilingGroup, 5.0 - sw.minX, 5.0 - sw.maxZ, (sw.minX + 5.0) * 0.5, H1, (sw.maxZ + 5.0) * 0.5);

  /* ======================================================================== *
   * 10. LANTAI 2 — FLOOR SLAB, OPEN STAIRWELL BALUSTRADE, & 2 CONNECTED BEDROOMS
   * ======================================================================== */

  const F2Y = HALO_HOUSE_FLOOR2_Y;
  const H2 = HALO_HOUSE_FLOOR2_WALL_H;
  const SLAB = HALO_HOUSE_SLAB_THICKNESS;

  // Solid Lantai 2 structural floor slabs (split cleanly around the open stairwell!)
  ctx.addBox(floor2Group, 9.6, SLAB, 9.6, oakLightMat, -9.8, F2Y - SLAB * 0.5, -0.2, null);
  ctx.addBox(floor2Group, 9.6, SLAB, 9.6, oakLightMat, 9.8, F2Y - SLAB * 0.5, -0.2, null);
  ctx.addBox(floor2Group, sw.minX - -5.0, SLAB, 9.6, oakLightMat, (-5.0 + sw.minX) * 0.5, F2Y - SLAB * 0.5, -0.2, null);
  ctx.addBox(
    floor2Group,
    5.0 - sw.minX,
    SLAB,
    4.6 - sw.maxZ,
    oakLightMat,
    (sw.minX + 5.0) * 0.5,
    F2Y - SLAB * 0.5,
    (sw.maxZ + 4.6) * 0.5,
    null,
  );

  // Walkable finished floors on Lantai 2
  addFloorPlane(floor2Group, 'floor_bedroom_cozy', 9.6, 9.6, -9.8, F2Y + 0.005, -0.2, bedFloorMat);
  addFloorPlane(floor2Group, 'floor_naoki_bedroom', 9.6, 9.6, 9.8, F2Y + 0.005, -0.2, bedFloorMat);
  addFloorPlane(
    floor2Group,
    'floor_upstairs_landing_main',
    sw.minX - -5.0,
    9.6,
    (-5.0 + sw.minX) * 0.5,
    F2Y + 0.005,
    -0.2,
    livingFloorMat,
  );
  addFloorPlane(
    floor2Group,
    'floor_upstairs_landing_south',
    5.0 - sw.minX,
    4.6 - sw.maxZ,
    (sw.minX + 5.0) * 0.5,
    F2Y + 0.005,
    (sw.maxZ + 4.6) * 0.5,
    livingFloorMat,
  );

  // Open Oak Stairwell Balustrade on Lantai 2 (looking right down into Ruang Tamu!)
  ctx.addBox(floor2Group, 2.25, 0.1, 0.12, oakDarkMat, 3.85, F2Y + 0.96, sw.maxZ, woodInk);
  for (let bx = 2.85; bx <= 4.85; bx += 0.36) {
    ctx.addBox(floor2Group, 0.06, 0.92, 0.06, creamTrimMat, bx, F2Y + 0.48, sw.maxZ, trimInk);
  }
  const westRailLen = sw.maxZ - HALO_HOUSE_STAIRCASE.topLandingExitMaxZ;
  const westRailMidZ = (sw.maxZ + HALO_HOUSE_STAIRCASE.topLandingExitMaxZ) * 0.5;
  ctx.addBox(floor2Group, 0.12, 0.1, westRailLen, oakDarkMat, sw.minX, F2Y + 0.96, westRailMidZ, woodInk);
  for (let bz = HALO_HOUSE_STAIRCASE.topLandingExitMaxZ + 0.2; bz <= sw.maxZ; bz += 0.38) {
    ctx.addBox(floor2Group, 0.06, 0.92, 0.06, creamTrimMat, sw.minX, F2Y + 0.48, bz, trimInk);
  }

  // --- Lantai 2 Exterior & Interior Partition Walls ---
  // North exterior Lantai 2 wall (z = -5.0)
  buildWallAlongX(floor2Group, -5.0, -14.6, -5.0, F2Y, H2, 0.2, sidingMat, [
    {min: -13.6, max: -11.6, bottomY: 1.0, topY: 2.85, frameMat: coralMat, glassMat},
  ]);
  buildWallAlongX(floor2Group, -4.88, -14.5, -5.08, F2Y, H2, 0.04, bedWallMat, [
    {min: -13.6, max: -11.6, bottomY: 1.0, topY: 2.85, frameMat: coralMat},
  ]);
  buildWallAlongX(floor2Group, -5.0, -5.0, 5.0, F2Y, H2, 0.2, sidingMat, [
    {min: -1.6, max: 1.2, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongX(floor2Group, -4.88, -4.92, 4.92, F2Y, H2, 0.04, creamWallMat, [
    {min: -1.6, max: 1.2, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat},
  ]);
  buildWallAlongX(floor2Group, -5.0, 5.0, 14.6, F2Y, H2, 0.2, sidingMat, [
    {min: 8.6, max: 11.2, bottomY: 1.0, topY: 2.85, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongX(floor2Group, -4.88, 5.08, 14.5, F2Y, H2, 0.04, naokiWallMat, [
    {min: 8.6, max: 11.2, bottomY: 1.0, topY: 2.85, frameMat: creamTrimMat},
  ]);

  // South exterior Lantai 2 wall (z = +4.6)
  buildWallAlongX(floor2Group, 4.6, -14.6, -5.0, F2Y, H2, 0.2, sidingMat, [
    {min: -11.4, max: -8.8, bottomY: 1.0, topY: 2.85, frameMat: coralMat, glassMat},
  ]);
  buildWallAlongX(floor2Group, 4.48, -14.5, -5.08, F2Y, H2, 0.04, bedWallMat, [
    {min: -11.4, max: -8.8, bottomY: 1.0, topY: 2.85, frameMat: coralMat},
  ]);
  buildWallAlongX(floor2Group, 4.6, -5.0, 5.0, F2Y, H2, 0.2, sidingMat, [
    {min: -2.0, max: 1.2, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongX(floor2Group, 4.48, -4.92, 4.92, F2Y, H2, 0.04, creamWallMat, [
    {min: -2.0, max: 1.2, bottomY: 1.0, topY: 2.95, frameMat: creamTrimMat},
  ]);
  buildWallAlongX(floor2Group, 4.6, 5.0, 14.6, F2Y, H2, 0.2, sidingMat, [
    {min: 8.4, max: 11.2, bottomY: 1.0, topY: 2.85, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongX(floor2Group, 4.48, 5.08, 14.5, F2Y, H2, 0.04, naokiWallMat, [
    {min: 8.4, max: 11.2, bottomY: 1.0, topY: 2.85, frameMat: creamTrimMat},
  ]);

  // West & East exterior Lantai 2 walls
  buildWallAlongZ(floor2Group, -14.6, -5.0, 4.6, F2Y, H2, 0.2, sidingMat, [
    {min: -1.8, max: 1.2, bottomY: 1.0, topY: 2.9, frameMat: coralMat, glassMat},
  ]);
  buildWallAlongZ(floor2Group, -14.48, -4.92, 4.52, F2Y, H2, 0.04, bedWallMat, [
    {min: -1.8, max: 1.2, bottomY: 1.0, topY: 2.9, frameMat: coralMat},
  ]);
  buildWallAlongZ(floor2Group, 14.6, -5.0, 4.6, F2Y, H2, 0.2, sidingMat, [
    {min: -1.8, max: 1.2, bottomY: 1.0, topY: 2.9, frameMat: creamTrimMat, glassMat},
  ]);
  buildWallAlongZ(floor2Group, 14.48, -4.92, 4.52, F2Y, H2, 0.04, naokiWallMat, [
    {min: -1.8, max: 1.2, bottomY: 1.0, topY: 2.9, frameMat: creamTrimMat},
  ]);

  // Lantai 2 Interior Partition Walls WITH REAL OPEN ARCHWAYS!
  // Upstairs Landing ↔ Kamar Tidur (x = -5.0, z: -1.1..+1.3)
  buildWallAlongZ(floor2Group, -5.0, -5.0, 4.6, F2Y, H2, 0.18, creamWallMat, [
    {min: -1.1, max: 1.3, bottomY: 0, topY: 2.8, arched: true, frameMat: oakMat},
  ]);
  // Upstairs Landing ↔ Kamar Naoki (x = +5.0, z: -1.1..+1.3)
  buildWallAlongZ(floor2Group, 5.0, -5.0, 4.6, F2Y, H2, 0.18, creamWallMat, [
    {min: -1.1, max: 1.3, bottomY: 0, topY: 2.8, arched: true, frameMat: oakMat},
  ]);

  // Lorong Lantai 2 Cozy Furnishings (runner rug, window reading bench, console)
  ctx.addBox(floor2Group, 6.2, 0.022, 1.55, lilacMat, -1.2, F2Y + 0.018, 0.2, 0x9e88ae);
  ctx.addBox(floor2Group, 3.2, 0.46, 0.72, oakLightMat, -0.6, F2Y + 0.24, 4.0, woodInk);
  ctx.addRoundedBox(floor2Group, 3.05, 0.14, 0.64, 0.04, blushMat, -0.6, F2Y + 0.52, 4.0, 0xc28278);
  ctx.addBox(floor2Group, 1.85, 0.76, 0.56, oakLightMat, -2.5, F2Y + 0.39, -4.45, woodInk);
  ctx.addPottedFoliage(floor2Group, -3.9, F2Y, -4.2, 0.85, coralMat, leafGreenMat, butterYellowMat, woodInk);

  /* ======================================================================== *
   * 11. ROOM 6: KAMAR TIDUR (`bedroom_cozy`, Lantai 2 West Wing)
   * ======================================================================== */

  const bedroom = new THREE.Group();
  bedroom.name = 'room_bedroom_cozy';
  bedroom.position.set(0, F2Y, 0);
  floor2Group.add(bedroom);

  // Lavender Oval Rug
  const bedRug = ctx.addCyl(bedroom, 2.0, 2.0, 0.024, 32, lilacMat, -9.8, 0.018, 0.4, 0xa28cb6);
  bedRug.scale.set(1.18, 1, 0.82);
  const bedRugInner = ctx.addCyl(bedroom, 1.62, 1.62, 0.028, 28, porcelainMat, -9.8, 0.02, 0.4, trimInk);
  bedRugInner.scale.set(1.18, 1, 0.82);

  // Hero Cozy Cottage Bed (Arched Oak Headboard + Rounded Footboard + Plump Domed Quilted Duvet + Rolled Blanket + Squishy Pillows!)
  const bed = new THREE.Group();
  bed.position.set(-9.85, 0, -3.3);
  bedroom.add(bed);
  ctx.addOrganicMesh(bed, createArchedPanelGeometry(2.28, 1.32, 0.14, 0.40, 0.03), oakMat, 0, 0.08, -0.98, woodInk);
  ctx.addOrganicMesh(bed, createArchedPanelGeometry(2.26, 0.64, 0.12, 0.18, 0.025), oakMat, 0, 0.08, 0.98, woodInk);
  for (const [lx, lz] of [[-1.08, -0.98], [1.08, -0.98], [-1.08, 0.98], [1.08, 0.98]] as const) {
    ctx.addOrganicMesh(bed, createTurnedLatheGeometry('taperLeg', 0.22, 0.055, 12), oakDarkMat, lx, 0, lz, woodInk);
  }
  ctx.addRoundedBox(bed, 2.18, 0.24, 1.92, 0.045, oakMat, 0, 0.28, 0, woodInk);
  ctx.addOrganicMesh(
    bed,
    createPlumpCushionGeometry(2.08, 0.28, 1.84, {puff: 0.10, roundness: 2.8, segs: [10, 6, 10]}),
    porcelainMat,
    0,
    0.49,
    0,
    trimInk,
  );
  // Plump puffy domed quilted duvet + cozy rolled fold-over butter-yellow bolster trim
  ctx.addOrganicMesh(
    bed,
    createPlumpCushionGeometry(2.14, 0.26, 1.34, {puff: 0.18, tuftCount: 3, roundness: 2.35, segs: [12, 6, 10]}),
    sofaSageMat,
    0,
    0.58,
    0.26,
    0x5c9282,
  );
  ctx.addOrganicMesh(
    bed,
    createPlumpCushionGeometry(2.14, 0.16, 0.34, {puff: 0.18, roundness: 2.2, segs: [10, 6, 6]}),
    butterYellowMat,
    0,
    0.66,
    -0.28,
    0xc2a256,
  );
  // Two plump hand-sewn pinched sleeping pillows propped against the arched headboard
  const bedP1 = ctx.addOrganicMesh(bed, createSquishyPillowGeometry(0.78, 0.44, 0.22), blushMat, -0.48, 0.78, -0.66, 0xb87668);
  bedP1.rotation.set(-0.62, 0.10, 0.06);
  const bedP2 = ctx.addOrganicMesh(bed, createSquishyPillowGeometry(0.78, 0.44, 0.22), porcelainMat, 0.48, 0.78, -0.66, trimInk);
  bedP2.rotation.set(-0.62, -0.10, -0.06);

  // Softly Rounded Cottage Nightstand + Turned Ceramic Gourd Lamp + Flared Linen Shade
  ctx.addDirectionalCastShadow(bedroom, -11.8, -4.18, 0.44, 0.36, 0.9, 0.015);
  ctx.addRoundedBox(bedroom, 0.74, 0.56, 0.58, 0.055, oakLightMat, -11.8, 0.40, -4.18, woodInk);
  ctx.addSphere(bedroom, 0.028, brassMat, -11.8, 0.48, -3.88, null);
  for (const [lx, lz] of [[-12.08, -4.38], [-11.52, -4.38], [-12.08, -3.98], [-11.52, -3.98]] as const) {
    const leg = new THREE.Mesh(sofaLegGeo, oakMat);
    leg.position.set(lx, 0, lz);
    bedroom.add(leg);
  }
  ctx.addOrganicMesh(bedroom, createTurnedLatheGeometry('lampGourd', 0.24, 0.135, 16), sofaSageMat, -11.8, 0.68, -4.18, 0x5c9282);
  ctx.addOrganicMesh(bedroom, createTurnedLatheGeometry('pleatedShade', 0.32, 0.26, 20), lampGlowMat, -11.8, 0.91, -4.18, 0xc4a456);
  ctx.addLampGlowHalo(bedroom, -11.8, 1.02, -4.18, 0.76, 0xffd488, 0.22, 0.82);
  ctx.registerPracticalLamp({
    id: 'bedroom_nightstand_lamp',
    position: [-11.8, F2Y + 1.06, -4.05],
    colorHex: 0xffcc76,
    radius: 6.8,
    dayIntensity: 0.42,
    afternoonIntensity: 0.92,
    nightIntensity: 1.48,
  });
  ctx.registerPracticalLamp({
    id: 'kitchen_dining_pendant',
    position: [-11.1, 3.05, 2.95],
    colorHex: 0xffd488,
    radius: 7.4,
    dayIntensity: 0.32,
    afternoonIntensity: 0.82,
    nightIntensity: 1.38,
  });
  ctx.registerPracticalLamp({
    id: 'naoki_bedroom_lamp',
    position: [9.8, F2Y + 2.45, -1.2],
    colorHex: 0xffd280,
    radius: 7.0,
    dayIntensity: 0.36,
    afternoonIntensity: 0.86,
    nightIntensity: 1.42,
  });
  // Twin Rainbow Paintings on North wall (soft rounded frames) + Draped Pleated Curtains over North Bedroom Window!
  blushMat.side = THREE.DoubleSide;
  skyBlueMat.side = THREE.DoubleSide;
  ctx.addCyl(bedroom, 0.026, 0.026, 2.48, 10, oakMat, -12.6, 3.04, -4.74, null).rotation.z = Math.PI / 2;
  for (const fx of [-13.86, -11.34]) {
    ctx.addSphere(bedroom, 0.052, oakMat, fx, 3.04, -4.74, null);
  }
  ctx.addOrganicMesh(
    bedroom,
    createPleatedCurtainGeometry(0.58, 2.15, {folds: 5, foldDepth: 0.075, cinchY: 0.38, cinchFactor: 0.40, sweepSide: -1}),
    blushMat,
    -13.52,
    1.96,
    -4.70,
    null,
  );
  ctx.addOrganicMesh(
    bedroom,
    createPleatedCurtainGeometry(0.58, 2.15, {folds: 5, foldDepth: 0.075, cinchY: 0.38, cinchFactor: 0.40, sweepSide: 1}),
    blushMat,
    -11.68,
    1.96,
    -4.70,
    null,
  );
  // Cozy knitted floor pouf & potted botanical foliage in NE corner of Kamar Tidur
  ctx.addOrganicMesh(bedroom, createTuftedPoufGeometry(0.38, 0.34, 12), butterYellowMat, -6.55, 0.02, -2.55, 0xc2a256);
  ctx.addPottedFoliage(bedroom, -6.05, 0, -4.05, 0.85, coralMat, leafGreenMat, blushMat, woodInk);
  for (const ax of [-8.1, -6.9]) {
    ctx.addRoundedBox(bedroom, 0.78, 0.88, 0.065, 0.022, oakMat, ax, 1.88, -4.8, woodInk);
    const cp = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.64, 0.74)), rainbowMat);
    cp.position.set(ax, 1.88, -4.76);
    bedroom.add(cp);
  }
  // Pastel Mint Cottage Wardrobe + Curved Study Desk (South side of Bedroom)
  ctx.addRoundedBox(bedroom, 1.7, 2.25, 0.78, 0.055, loungeMintMat, -13.35, 1.14, 3.96, 0x5c9282);
  ctx.addRoundedBox(bedroom, 1.82, 0.12, 0.86, 0.035, oakMat, -13.35, 2.32, 3.96, woodInk);
  ctx.addOrganicMesh(bedroom, createOvalPebbleSlabGeometry(0.96, 0.42, 0.085, {pebbleSquircle: 0.08}), oakLightMat, -7.4, 0.78, 3.92, woodInk);
  for (const [dx, dz] of [[-8.12, 3.66], [-6.68, 3.66], [-8.12, 4.18], [-6.68, 4.18]] as const) {
    const leg = new THREE.Mesh(diningLegGeo, oakMat);
    leg.position.set(dx, 0, dz);
    bedroom.add(leg);
  }
  ctx.addOrganicMesh(bedroom, createPlumpCushionGeometry(0.50, 0.10, 0.48, {puff: 0.14}), coralMat, -7.4, 0.46, 3.3, woodInk);
  ctx.addOrganicMesh(bedroom, createArchedPanelGeometry(0.50, 0.48, 0.08, 0.16, 0.02), coralMat, -7.4, 0.48, 3.06, woodInk);
  // Draped pleated Peach Curtains framing West window
  const wCurt1 = ctx.addOrganicMesh(
    bedroom,
    createPleatedCurtainGeometry(0.60, 2.45, {folds: 5, foldDepth: 0.08, cinchY: 0.36, cinchFactor: 0.38, sweepSide: -1}),
    blushMat,
    -14.24,
    1.90,
    -1.85,
    null,
  );
  wCurt1.rotation.y = Math.PI / 2;
  const wCurt2 = ctx.addOrganicMesh(
    bedroom,
    createPleatedCurtainGeometry(0.60, 2.45, {folds: 5, foldDepth: 0.08, cinchY: 0.36, cinchFactor: 0.38, sweepSide: 1}),
    blushMat,
    -14.24,
    1.90,
    1.25,
    null,
  );
  wCurt2.rotation.y = Math.PI / 2;

  /* ======================================================================== *
   * 12. ROOM 7: KAMAR NAOKI (`naoki_bedroom`, Lantai 2 East Wing)
   * ======================================================================== */

  const naoki = new THREE.Group();
  naoki.name = 'room_naoki_bedroom';
  naoki.position.set(0, F2Y, 0);
  floor2Group.add(naoki);

  // Soft Rounded-Pebble Cream Woven Play Rug + Draped Sky-Blue Window Curtains!
  ctx.addOrganicMesh(naoki, createOvalPebbleSlabGeometry(2.38, 1.84, 0.026, {bevel: 0.008, pebbleSquircle: 0.08}), porcelainMat, 9.8, 0.018, 0.1, trimInk);
  ctx.addCyl(naoki, 0.026, 0.026, 2.95, 10, oakMat, 9.9, 3.04, -4.74, null).rotation.z = Math.PI / 2;
  for (const fx of [8.40, 11.40]) {
    ctx.addSphere(naoki, 0.052, oakMat, fx, 3.04, -4.74, null);
  }
  ctx.addOrganicMesh(
    naoki,
    createPleatedCurtainGeometry(0.62, 2.15, {folds: 5, foldDepth: 0.075, cinchY: 0.38, cinchFactor: 0.38, sweepSide: -1}),
    skyBlueMat,
    8.76,
    1.96,
    -4.70,
    null,
  );
  ctx.addOrganicMesh(
    naoki,
    createPleatedCurtainGeometry(0.62, 2.15, {folds: 5, foldDepth: 0.075, cinchY: 0.38, cinchFactor: 0.38, sweepSide: 1}),
    skyBlueMat,
    11.04,
    1.96,
    -4.70,
    null,
  );

  // Naoki's Iconic Sky-Blue Storybook Toddler Bed (Arched Oak Headboard & Footboard + Puffy Duvet + Squishy Pillow!)
  const nBed = new THREE.Group();
  nBed.position.set(13.05, 0, -3.1);
  naoki.add(nBed);
  ctx.addOrganicMesh(nBed, createArchedPanelGeometry(2.18, 1.04, 0.14, 0.34, 0.028), oakMat, 0, 0.06, -0.92, woodInk);
  ctx.addOrganicMesh(nBed, createArchedPanelGeometry(2.16, 0.56, 0.12, 0.16, 0.024), oakMat, 0, 0.06, 0.92, woodInk);
  for (const [lx, lz] of [[-1.02, -0.92], [1.02, -0.92], [-1.02, 0.92], [1.02, 0.92]] as const) {
    ctx.addOrganicMesh(nBed, createTurnedLatheGeometry('taperLeg', 0.18, 0.05, 12), oakDarkMat, lx, 0, lz, woodInk);
  }
  ctx.addRoundedBox(nBed, 2.10, 0.22, 1.84, 0.04, oakMat, 0, 0.22, 0, woodInk);
  ctx.addOrganicMesh(nBed, createPlumpCushionGeometry(2.04, 0.26, 1.78, {puff: 0.10, roundness: 2.7, segs: [10, 6, 10]}), porcelainMat, 0, 0.42, 0, trimInk);
  ctx.addOrganicMesh(nBed, createPlumpCushionGeometry(2.10, 0.24, 1.24, {puff: 0.18, tuftCount: 2, roundness: 2.3, segs: [12, 6, 8]}), skyBlueMat, 0, 0.50, 0.24, 0x4e7aa4);
  const nPillow = ctx.addOrganicMesh(nBed, createSquishyPillowGeometry(0.76, 0.42, 0.22), butterYellowMat, 0, 0.68, -0.60, 0xc2a256);
  nPillow.rotation.set(-0.56, 0, 0.05);

  // Mint Cottage Toddler Play Kitchen (Softly Rounded Body + Arched Oven Window + Stove Knobs + Mini Turned Pots!)
  ctx.addRoundedBox(naoki, 2.1, 1.12, 0.74, 0.08, loungeMintMat, 9.4, 0.57, -4.35, 0x5c9282);
  ctx.addOrganicMesh(naoki, createOvalPebbleSlabGeometry(1.12, 0.42, 0.085, {pebbleSquircle: 0.10}), oakLightMat, 9.4, 1.16, -4.35, woodInk);
  ctx.addOrganicMesh(naoki, createArchedPanelGeometry(0.62, 0.48, 0.06, 0.18, 0.015), porcelainMat, 9.4, 0.24, -3.98, trimInk);
  for (const kx of [8.85, 9.18, 9.62, 9.95]) {
    ctx.addSphere(naoki, 0.042, coralMat, kx, 0.96, -3.97, null);
  }
  ctx.addOrganicMesh(naoki, createTurnedLatheGeometry('lampGourd', 0.20, 0.12, 14), coralMat, 8.92, 1.20, -4.35, woodInk);
  ctx.addOrganicMesh(naoki, createTurnedLatheGeometry('cuppedBowl', 0.14, 0.12, 14), butterYellowMat, 9.88, 1.20, -4.35, woodInk);

  // Iconic Soft-Curved Pink-and-Blue Toddler Play Slide (Rounded Tower + Curved Safety Rails + Smooth Chute!)
  ctx.addRoundedBox(naoki, 0.88, 1.24, 0.64, 0.14, skyBlueMat, 7.0, 0.62, -3.76, 0x527a9e);
  const chute = ctx.addRoundedBox(naoki, 0.76, 0.14, 1.50, 0.055, blushMat, 7.0, 0.66, -2.92, 0xb87872);
  chute.rotation.x = 0.64;
  for (const side of [-1, 1] as const) {
    ctx.addTubeCurve(
      naoki,
      [
        [7.0 + side * 0.36, 1.26, -3.96],
        [7.0 + side * 0.36, 1.38, -3.60],
        [7.0 + side * 0.36, 0.90, -2.96],
        [7.0 + side * 0.36, 0.30, -2.28],
      ],
      0.038,
      butterYellowMat,
      18,
      8,
      null,
    );
  }

  // Colorful Pastel Ball Pit (SE corner) + Plush Rim
  ctx.addCyl(naoki, 0.92, 0.92, 0.56, 24, skyBlueMat, 13.15, 0.28, 2.85, 0x547c9e);
  ctx.addTorus(naoki, 0.90, 0.065, 10, 24, butterYellowMat, 13.15, 0.56, 2.85, null).rotation.x = Math.PI / 2;
  const ballMats = [coralMat, butterYellowMat, loungeMintMat, lilacMat, blushMat];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = i === 0 ? 0 : 0.42;
    ctx.addSphere(naoki, 0.15, ballMats[i % ballMats.length], 13.15 + Math.cos(a) * r, 0.52, 2.85 + Math.sin(a) * r, null);
  }
  // Organic Pebble Toddler Art Table + 2 Knitted Mini Pouf Stools (South-Center)
  ctx.addOrganicMesh(naoki, createOvalPebbleSlabGeometry(0.92, 0.58, 0.075, {pebbleSquircle: 0.05}), oakLightMat, 8.55, 0.56, 3.35, woodInk);
  const miniLegGeo = ctx.trackGeo(createTurnedLatheGeometry('taperLeg', 0.54, 0.038, 10));
  for (const [lx, lz] of [[7.92, 2.98], [9.18, 2.98], [7.92, 3.72], [9.18, 3.72]] as const) {
    const leg = new THREE.Mesh(miniLegGeo, oakMat);
    leg.position.set(lx, 0, lz);
    naoki.add(leg);
  }
  ctx.addOrganicMesh(naoki, createTuftedPoufGeometry(0.24, 0.34, 10), butterYellowMat, 8.0, 0.015, 2.55, woodInk);
  ctx.addOrganicMesh(naoki, createTuftedPoufGeometry(0.24, 0.34, 10), coralMat, 9.1, 0.015, 2.55, woodInk);

  /* ======================================================================== *
   * 13. PITCHED STORYBOOK TERRACOTTA ROOFS, GABLES, CHIMNEY & LANTAI 2 CEILINGS
   * ======================================================================== */

  const ROOF_Y = HALO_HOUSE_ROOF_BASE_Y;
  // Lantai 2 Interior Ceilings
  addCeilingRect(roofGroup, 29.2, 9.6, 0, ROOF_Y, -0.2);

  // Main 2-Story Pitched Gable Roof spanning entire upper house (-15.3..+15.3, z: -5.6..+5.2)
  const ridgeH = 3.55;
  const halfSpanZ = 5.45;
  const slopeLen = Math.hypot(ridgeH, halfSpanZ);
  const slopeAngle = Math.atan2(ridgeH, halfSpanZ);
  const roofCenterZ = -0.2;

  const frontSlope = ctx.addBox(
    roofGroup,
    30.8,
    0.26,
    slopeLen + 0.55,
    roofMat,
    0,
    ROOF_Y + ridgeH * 0.5,
    roofCenterZ + halfSpanZ * 0.5,
    0x8a4840,
  );
  frontSlope.rotation.x = slopeAngle;

  const backSlope = ctx.addBox(
    roofGroup,
    30.8,
    0.26,
    slopeLen + 0.55,
    roofMat,
    0,
    ROOF_Y + ridgeH * 0.5,
    roofCenterZ - halfSpanZ * 0.5,
    0x8a4840,
  );
  backSlope.rotation.x = -slopeAngle;

  // Cream Roof Ridge Beam + Decorative Gable End Triangles (West & East)
  ctx.addBox(roofGroup, 31.1, 0.24, 0.32, creamTrimMat, 0, ROOF_Y + ridgeH + 0.08, roofCenterZ, trimInk);
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfSpanZ + 0.35, 0);
  gableShape.lineTo(halfSpanZ - 0.35, 0);
  gableShape.lineTo(0, ridgeH);
  gableShape.closePath();
  const gableGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(gableShape, {depth: 0.22, bevelEnabled: false}));
  for (const gx of [-14.72, 14.5]) {
    const gMesh = new THREE.Mesh(gableGeo, sidingMat);
    gMesh.rotation.y = Math.PI / 2;
    gMesh.position.set(gx, ROOF_Y, roofCenterZ);
    roofGroup.add(gMesh);
  }

  // Cute Central Front Gable Dormer Accent over Main Entrance + Cozy Brick Chimney!
  ctx.addBox(roofGroup, 4.2, 1.9, 2.2, sidingMat, 0, ROOF_Y + 0.95, 3.85, trimInk);
  ctx.addBox(roofGroup, 1.8, 1.25, 0.14, creamTrimMat, 0, ROOF_Y + 0.95, 4.98, trimInk);
  ctx.addBox(roofGroup, 1.5, 0.95, 0.16, waterMat, 0, ROOF_Y + 0.95, 5.02, null);
  const dormL = ctx.addBox(roofGroup, 2.65, 0.2, 2.6, roofMat, -1.1, ROOF_Y + 2.25, 3.9, 0x8a4840);
  dormL.rotation.z = 0.52;
  const dormR = ctx.addBox(roofGroup, 2.65, 0.2, 2.6, roofMat, 1.1, ROOF_Y + 2.25, 3.9, 0x8a4840);
  dormR.rotation.z = -0.52;
  // Brick Chimney on West-North Roof Slope
  ctx.addBox(roofGroup, 1.35, 2.65, 1.35, chimneyMat, -8.5, ROOF_Y + 2.85, -2.4, 0x7a3e38);
  ctx.addBox(roofGroup, 1.58, 0.24, 1.58, creamTrimMat, -8.5, ROOF_Y + 4.22, -2.4, trimInk);

  // Sloped Terracotta Roofs over Lantai 1 Rear Wings (strictly North of z = -5.15) & Front Porch Veranda (strictly South of z = +5.14)
  const rearBathRoof = ctx.addBox(roofGroup, 10.0, 0.22, 8.85, roofMat, -9.6, H1 + 0.85, -9.58, 0x8a4840);
  rearBathRoof.rotation.x = -0.14;
  const rearPlayRoof = ctx.addBox(roofGroup, 10.4, 0.22, 8.85, roofMat, 9.8, H1 + 0.85, -9.58, 0x8a4840);
  rearPlayRoof.rotation.x = -0.14;
  const rearHallRoof = ctx.addBox(roofGroup, 10.2, 0.22, 4.2, roofMat, 0, H1 + 0.65, -7.26, 0x8a4840);
  rearHallRoof.rotation.x = -0.16;
  const porchRoof = ctx.addBox(roofGroup, 30.2, 0.2, 2.35, roofMat, 0, 4.18, 6.32, 0x8a4840);
  porchRoof.rotation.x = 0.22;

  /* ======================================================================== *
   * 14. GROUNDED CONTACT + DIRECTIONAL PLAYER SHADOW (Moves with Popo!)
   * ======================================================================== */

  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.name = 'halo_house_player_shadow';
  // Raised to y = 0.039 so contact & directional sun shadow render crisply ABOVE rugs (0.030-0.036) & floors!
  ctx.addSoftShadowDisc(playerShadowGroup, 0, 0, 0.54, 0.48, 0.041);
  const playerDirShadow = ctx.addDirectionalCastShadow(playerShadowGroup, 0, 0, 0.52, 0.48, 1.35, 0.038);
  ctx.root.add(playerShadowGroup);

  /* ======================================================================== *
   * 15. CUTAWAY VIEW CONTROLLER & HANDLE ASSEMBLY
   * ======================================================================== */

  let cutawayView: HaloHouseCutawayView = 'interior';
  const setCutawayView = (view: HaloHouseCutawayView) => {
    cutawayView = view;
    if (view === 'floor1') {
      floor1Group.visible = true;
      floor1CeilingGroup.visible = false;
      floor2Group.visible = false;
      roofGroup.visible = false;
    } else if (view === 'floor2') {
      floor1Group.visible = true;
      floor1CeilingGroup.visible = true;
      floor2Group.visible = true;
      roofGroup.visible = false;
    } else if (view === 'exterior') {
      floor1Group.visible = true;
      floor1CeilingGroup.visible = true;
      floor2Group.visible = true;
      roofGroup.visible = true;
    } else {
      // 'interior'
      floor1Group.visible = true;
      floor1CeilingGroup.visible = true;
      floor2Group.visible = true;
      roofGroup.visible = true;
    }
  };

  let currentHouseTod: TimeOfDayId = 'morning';
  const setPlayerShadowPos = (x: number, y: number, z: number, hopY = 0) => {
    playerShadowGroup.position.set(x, y, z);
    const shrink = Math.max(0.55, 1 - hopY * 0.45);
    playerShadowGroup.scale.set(shrink, 1, shrink);
    const sunProfile = computeSunLightingProfile(currentHouseTod, false);
    const tr = computeDirectionalShadowTransform(sunProfile, 1.35, 0.54, 0.48);
    playerDirShadow.position.x = tr.offsetX;
    playerDirShadow.position.z = tr.offsetZ;
    playerDirShadow.scale.set(tr.scaleX, tr.scaleZ, 1);
  };

  const bounds: Full3DRoomBounds = {
    width: 29.2,
    depth: 18.8,
    height: HALO_HOUSE_ROOF_BASE_Y,
    halfW: 14.6,
    halfD: 9.4,
    floorY,
    ceilingY: floorY + HALO_HOUSE_ROOF_BASE_Y,
    fovDeg: 47,
    defaultRadius: 3.85,
    minDistance: 1.65,
    maxDistance: 4.55,
    targetY: floorY + 1.08,
    cameraY: floorY + 1.52,
  };

  const baseHandle = ctx.createHandle(bounds);
  const origSetVisualStyle = baseHandle.setVisualStyle;
  const origUpdateTod = baseHandle.updateTimeOfDay;

  return {
    ...baseHandle,
    portalHitMeshes,
    walkFloorMeshes,
    setCutawayView,
    getCutawayView: () => cutawayView,
    setPlayerShadowPos,
    updateTimeOfDay: (todId: TimeOfDayId) => {
      currentHouseTod = todId;
      origUpdateTod(todId);
      paintHouseSky(todId);
      houseSkyTex.needsUpdate = true;
    },
    setVisualStyle: (style: Full3DVisualStyle) => {
      origSetVisualStyle?.(style);
    },
  };
}
