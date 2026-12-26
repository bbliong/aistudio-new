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
 * SHARED PROCEDURAL TEXTURES FOR BATCH 14 (SCULPTED STORYBOOK LANDMARK ROOMS)
 * ========================================================================== */

function createInflatableBounceFloorTexture(anisotropy: number): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Vibrant quilted sunny-yellow & sky/cobalt-blue inflatable air-mattress floor tiles
    const cols = 4;
    const step = 512 / cols;
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        const isYellow = (r + c) % 2 === 0;
        const x = c * step;
        const y = r * step;
        const grad = ctx.createRadialGradient(
          x + step * 0.45,
          y + step * 0.42,
          step * 0.08,
          x + step * 0.5,
          y + step * 0.5,
          step * 0.68,
        );
        if (isYellow) {
          grad.addColorStop(0, '#fff178');
          grad.addColorStop(0.75, '#ffdc38');
          grad.addColorStop(1, '#e8b61a');
        } else {
          grad.addColorStop(0, '#8ad8ff');
          grad.addColorStop(0.75, '#47a8f5');
          grad.addColorStop(1, '#267cd6');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, step, step);
        ctx.strokeStyle = 'rgba(26, 74, 148, 0.42)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, step - 8, step - 8, 16);
        ctx.stroke();
        // Glossy inflatable highlight crescent
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.ellipse(x + step * 0.34, y + step * 0.28, step * 0.22, step * 0.1, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.0, 3.0);
  return tex;
}

function createZigZagBumperWallTexture(anisotropy: number): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Iconic cobalt-blue inflatable bumper wall with sunny-yellow zig-zag chevron & hot-pink top stripe!
    ctx.fillStyle = '#2d82e2';
    ctx.fillRect(0, 0, 512, 256);
    // Hot-pink top piping band
    ctx.fillStyle = '#f23c94';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillStyle = '#4ad85c';
    ctx.fillRect(0, 34, 512, 14);
    // Bold sunny-yellow zig-zag wave stripe across center
    ctx.strokeStyle = '#ffdf38';
    ctx.lineWidth = 34;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const x = i * 128;
      const y = i % 2 === 0 ? 182 : 106;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Crisp sky-blue accent border on chevron
    ctx.strokeStyle = '#7ad4ff';
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createPolkaDotBounceTexture(anisotropy: number): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Iconic hot-pink polka-dot bounce dome texture from the Taman Dino GLB!
    ctx.fillStyle = '#ec388c';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 6;
    const cols = 8;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + (r % 2) * 0.5) * cw;
        const cy = (r + 0.5) * rh;
        ctx.fillStyle = (r + c) % 3 === 0 ? '#ffe866' : '#fff5fa';
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(155, 22, 86, 0.35)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createCastleFlagstoneTexture(anisotropy: number): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c4a984';
    ctx.fillRect(0, 0, 512, 512);
    const palette = ['#e8d4b0', '#dfca9f', '#ebd9b8', '#d7c097', '#e2cea7'];
    const rows = 6;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = r % 2 === 0 ? 4 : 5;
      const cw = 512 / cols;
      const off = r % 2 === 0 ? 0 : -cw * 0.35;
      for (let c = -1; c <= cols + 1; c++) {
        ctx.fillStyle = palette[(r * 5 + c + 12) % palette.length];
        ctx.beginPath();
        ctx.roundRect(c * cw + off + 4, r * rh + 4, cw - 8, rh - 8, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(92, 62, 43, 0.34)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 3.2);
  return tex;
}

function createCastleWallStoneTexture(anisotropy: number): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dfc8a2';
    ctx.fillRect(0, 0, 512, 512);
    const palette = ['#f0dfc0', '#e7d2ae', '#f3e5ca', '#dec7a0'];
    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const cw = 512 / cols;
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = palette[(r * 3 + c + 8) % palette.length];
        ctx.beginPath();
        ctx.roundRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(110, 78, 52, 0.24)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.8, 1.8);
  return tex;
}

function createHarborBoardwalkTexture(anisotropy: number): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const planks = ['#d89e6c', '#cf9360', '#dea676', '#c98c58'];
    const rows = 10;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = planks[r % planks.length];
      ctx.fillRect(0, r * rh, 512, rh + 1);
      // Warm wood grain lines
      ctx.strokeStyle = 'rgba(138, 86, 48, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, r * rh + rh * 0.35);
      ctx.bezierCurveTo(170, r * rh + rh * 0.25, 340, r * rh + rh * 0.48, 512, r * rh + rh * 0.36);
      ctx.stroke();
      // Plank seams
      ctx.strokeStyle = 'rgba(115, 73, 46, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, r * rh);
      ctx.lineTo(512, r * rh);
      ctx.stroke();
      const jointX = ((r * 157 + 90) % 420) + 46;
      ctx.beginPath();
      ctx.moveTo(jointX, r * rh);
      ctx.lineTo(jointX, (r + 1) * rh);
      ctx.stroke();
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 3.2);
  return tex;
}

function createAwningStripeTexture(
  anisotropy: number,
  colorA: string,
  colorB: string,
  stripes = 12,
): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const w = 512 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * w, 0, w + 1, 256);
    }
  }
  const tex = makeCanvasTexture(canvas, {srgb: true, anisotropy});
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createRainbowStripeTexture(anisotropy: number): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bands = ['#f8a4be', '#fac092', '#fce088', '#82dbb4', '#9cd4f4', '#c9a8f0'];
    const h = 512 / bands.length;
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * h, 512, h + 1);
    });
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createSignBoardTexture(
  anisotropy: number,
  title: string,
  bgHex: string,
  borderHex: string,
  textHex: string,
): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 160);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.roundRect(12, 12, 488, 136, 22);
    ctx.stroke();
    ctx.fillStyle = textHex;
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 82);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createKingdomMapTexture(anisotropy: number): THREE.CanvasTexture | null {
  const canvas = createProceduralCanvas(512, 320);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8ecd0';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#9c6e44';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, 484, 292);
    // Painted pastel coastline & mountain hills
    ctx.fillStyle = '#c8e4ec';
    ctx.beginPath();
    ctx.ellipse(395, 225, 115, 78, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4e6b2';
    ctx.beginPath();
    ctx.ellipse(185, 150, 140, 95, 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Dotted treasure route
    ctx.strokeStyle = '#b84640';
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(110, 210);
    ctx.quadraticCurveTo(230, 90, 360, 175);
    ctx.stroke();
    ctx.setLineDash([]);
    // Compass rose
    ctx.strokeStyle = '#6a452b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(82, 76, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5c3e2b';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PETA KOTA HALO', 256, 274);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

/* ============================================================================
 * 1. TAMAN DINO PELANGI OUTDOOR (rainbow_dino_interior) — 100% OPEN-AIR PARK!
 * ========================================================================== */

export function computeFull3DRainbowDinoInteriorBounds(floorY: number): Full3DRoomBounds {
  const width = 17.0;
  const depth = 16.4;
  const height = 7.6;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 50,
    defaultRadius: 4.25,
    minDistance: 2.0,
    maxDistance: 4.95,
    targetY: floorY + 1.42,
    cameraY: floorY + 2.05,
  };
}

export function getFull3DRainbowDinoInteriorFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'rainbow_dino_castle_north', minX: -3.6, maxX: 0.4, minZ: -8.0, maxZ: -4.4},
    {id: 'rainbow_dino_megaslide_ne', minX: 1.9, maxX: 5.4, minZ: -7.9, maxZ: -3.9},
    {id: 'rainbow_dino_polka_dome_east', minX: 5.0, maxX: 8.3, minZ: -1.8, maxZ: 2.6},
    {id: 'rainbow_dino_arches_west', minX: -8.3, maxX: -5.2, minZ: -3.0, maxZ: 2.6},
    {id: 'rainbow_dino_trex_mouth_south', minX: -2.4, maxX: 2.4, minZ: 5.8, maxZ: 8.1},
  ];
}

export function buildFull3DRainbowDinoInterior(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DRainbowDinoInteriorBounds(floorY);
  const ctx = createFull3DRoomContext('rainbow_dino_interior_3d', floorY, [-4.8, 4.8, -4.4, 4.4], [0, 5.4, 0]);
  const ink = 0x2a4678;

  // Open-air sunny outdoor sky dome & encircling green park trees matching Town 3D Taman Dino Pelangi!
  ctx.buildSkyAndBackyard({
    seed: 1401,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -13.6, z: -11.4, scale: 1.52, crownHex: 0x76c468},
      {x: -6.4, z: -15.2, scale: 1.42, crownHex: 0x8ad074},
      {x: 7.2, z: -14.8, scale: 1.46, crownHex: 0x72be64},
      {x: 13.8, z: -10.4, scale: 1.52, crownHex: 0x84cc70},
      {x: 14.8, z: 0.4, scale: 1.42, crownHex: 0x78c46a},
      {x: 13.4, z: 11.4, scale: 1.48, crownHex: 0x86ce72},
      {x: -13.6, z: 11.6, scale: 1.48, crownHex: 0x72bc66},
      {x: -14.8, z: 0.2, scale: 1.42, crownHex: 0x82ca6e},
    ],
  });

  const trackOptTex = <T extends THREE.Texture>(t: T | null): T | null => (t ? ctx.trackTex(t) : null);
  const bounceFloorTex = trackOptTex(createInflatableBounceFloorTexture(maxAnisotropy));
  const bumperWallTex = trackOptTex(createZigZagBumperWallTexture(maxAnisotropy));
  const polkaDomeTex = trackOptTex(createPolkaDotBounceTexture(maxAnisotropy));
  const pinkWhiteStripeTex = trackOptTex(createAwningStripeTexture(maxAnisotropy, '#f23c94', '#ffffff', 12));
  const greenYellowStripeTex = trackOptTex(createAwningStripeTexture(maxAnisotropy, '#4ad85c', '#ffdf38', 10));
  const parkSignTex = trackOptTex(createSignBoardTexture(maxAnisotropy, 'TAMAN DINO PELANGI', '#fffaf0', '#eb8846', '#2e7d62'));

  // Vibrant Bounce-Park Vinyl Palette matching the Exterior Taman Dino GLB!
  const grassMat = ctx.createCelMat({colorHex: 0x9ed87a, shadowTintHex: 0x7eb85e, flatness: 0.9, isOutdoor: true});
  const hillLightMat = ctx.createCelMat({colorHex: 0xade088, shadowTintHex: 0x8ec06c, flatness: 0.92, isOutdoor: true});
  const hillMidMat = ctx.createCelMat({colorHex: 0x8ec86c, shadowTintHex: 0x72aa52, flatness: 0.92, isOutdoor: true});
  const pineMat = ctx.createCelMat({colorHex: 0x569c58, shadowTintHex: 0x3e7a42, flatness: 0.88, isOutdoor: true});
  const bounceFloorMat = ctx.createCelMat({
    colorHex: bounceFloorTex ? 0xffffff : 0xffdf38,
    map: bounceFloorTex,
    flatness: 0.88,
    sunPool: true,
    isOutdoor: true,
  });
  const bumperWallMat = ctx.createCelMat({
    colorHex: bumperWallTex ? 0xffffff : 0x2d82e2,
    map: bumperWallTex,
    flatness: 0.86,
    isOutdoor: true,
  });
  const polkaDomeMat = ctx.createCelMat({
    colorHex: polkaDomeTex ? 0xffffff : 0xec388c,
    map: polkaDomeTex,
    flatness: 0.86,
    isOutdoor: true,
  });
  const pinkWhiteStripeMat = ctx.createCelMat({
    colorHex: pinkWhiteStripeTex ? 0xffffff : 0xf23c94,
    map: pinkWhiteStripeTex,
    flatness: 0.86,
    isOutdoor: true,
  });
  const greenYellowStripeMat = ctx.createCelMat({
    colorHex: greenYellowStripeTex ? 0xffffff : 0x4ad85c,
    map: greenYellowStripeTex,
    flatness: 0.86,
    isOutdoor: true,
  });
  const cobaltMat = ctx.createCelMat({colorHex: 0x2f86e6, shadowTintHex: 0x1e60b4, flatness: 0.84, isOutdoor: true});
  const skyMat = ctx.createCelMat({colorHex: 0x58b8f6, shadowTintHex: 0x3690d4, flatness: 0.86, isOutdoor: true});
  const yellowMat = ctx.createCelMat({colorHex: 0xffde3b, shadowTintHex: 0xdeb418, flatness: 0.86, isOutdoor: true});
  const hotPinkMat = ctx.createCelMat({colorHex: 0xf23e96, shadowTintHex: 0xc22270, flatness: 0.84, isOutdoor: true});
  const neonLimeMat = ctx.createCelMat({colorHex: 0x4ed858, shadowTintHex: 0x30b03a, flatness: 0.84, isOutdoor: true});
  const tangerineMat = ctx.createCelMat({colorHex: 0xff9436, shadowTintHex: 0xd96e18, flatness: 0.84, isOutdoor: true});
  const purpleMat = ctx.createCelMat({colorHex: 0x9c4ee8, shadowTintHex: 0x7632ba, flatness: 0.84, isOutdoor: true});
  const coralRedMat = ctx.createCelMat({colorHex: 0xf45458, shadowTintHex: 0xc8343a, flatness: 0.84, isOutdoor: true});
  const whiteMat = ctx.createCelMat({colorHex: 0xffffff, shadowTintHex: 0xdce8f4, flatness: 0.9, isOutdoor: true});
  const woodMat = ctx.createCelMat({colorHex: 0xd89d68, shadowTintHex: 0xb07846, flatness: 0.84, isOutdoor: true});
  const parkSignMat = ctx.createCelMat({colorHex: parkSignTex ? 0xffffff : 0xfffaf0, map: parkSignTex, flatness: 0.88, isOutdoor: true});
  const darkInkMat = ctx.createCelMat({colorHex: 0x262238, flatness: 0.92, isOutdoor: true});
  const brightPalette = [hotPinkMat, yellowMat, neonLimeMat, skyMat, tangerineMat, purpleMat];

  // Helper: Capped Inflatable Tube (rounded spheres on both ends so no hollow tube caps ever appear!)
  const addCappedInflateTube = (
    parent: THREE.Object3D,
    pts: Array<[number, number, number]>,
    radius: number,
    mat: THREE.Material,
    segs = 20,
  ) => {
    ctx.addTubeCurve(parent, pts, radius, mat, segs, 10, ink);
    const first = pts[0];
    const last = pts[pts.length - 1];
    ctx.addSphere(parent, radius * 1.02, mat, first[0], first[1], first[2], ink);
    ctx.addSphere(parent, radius * 1.02, mat, last[0], last[1], last[2], ink);
  };

  // 1. OUTDOOR SURROUNDING PARK HILLS, PINE TREES, QUILTED INFLATABLE FLOOR & ZIG-ZAG BUMPER WALLS!
  const outdoor = new THREE.Group();
  outdoor.name = 'rainbow_dino_outdoor_grounds';
  ctx.root.add(outdoor);

  const lawn = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(96, 96)), grassMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.03;
  outdoor.add(lawn);

  // Surrounding pale cream plaza apron outside the bounce arena (just like Town 3D!)
  const outerApron = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(bounds.width + 5.6, bounds.depth + 5.6)),
    ctx.createCelMat({colorHex: 0xfff2d2, flatness: 0.9, isOutdoor: true}),
  );
  outerApron.rotation.x = -Math.PI / 2;
  outerApron.position.y = -0.014;
  outdoor.add(outerApron);

  // Rolling 360-degree green Town hills & tall storybook pine silhouettes visible above low inflatable walls
  const hillConfigs: Array<[number, number, number, number, number, THREE.Material]> = [
    [-18, -24, 12.5, 5.0, 7.8, hillLightMat],
    [2, -27, 14.5, 5.6, 8.5, hillMidMat],
    [20, -22, 11.8, 4.8, 7.5, hillLightMat],
    [25, -1, 10.2, 4.3, 12.0, hillMidMat],
    [19, 21, 12.0, 4.8, 8.2, hillLightMat],
    [-2, 25, 13.8, 5.1, 8.6, hillMidMat],
    [-20, 20, 11.5, 4.6, 8.0, hillLightMat],
    [-25, -1, 10.2, 4.3, 12.0, hillMidMat],
  ];
  for (const [hx, hz, sx, sy, sz, hm] of hillConfigs) {
    ctx.addSphere(outdoor, 1.0, hm, hx, -0.45, hz, null, [sx, sy, sz]);
  }
  for (const [px, pz, sc] of [
    [-12.2, -12.6, 1.35],
    [0.8, -16.4, 1.45],
    [12.8, -12.2, 1.3],
    [-13.4, 9.2, 1.25],
    [13.4, 9.8, 1.3],
  ] as const) {
    ctx.addCyl(outdoor, 0.16 * sc, 0.22 * sc, 1.4 * sc, 8, woodMat, px, 0.7 * sc, pz, null);
    ctx.addCone(outdoor, 1.2 * sc, 2.8 * sc, 10, pineMat, px, 2.4 * sc, pz, null);
    ctx.addCone(outdoor, 0.92 * sc, 2.3 * sc, 10, pineMat, px, 3.6 * sc, pz, null);
  }

  // Quilted Yellow-and-Blue Inflatable Bounce Floor (center strictly flat and open for Popo!)
  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(bounds.width, bounds.depth)),
    bounceFloorMat,
  );
  floorMesh.name = 'rainbow_dino_bounce_floor';
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.002;
  outdoor.add(floorMesh);

  // Iconic Low Cobalt-Blue Inflatable Perimeter Bumper Walls with Yellow Zig-Zag Stripes & Hot-Pink Top Bolsters!
  const wallH = 1.16;
  const wallT = 0.58;
  // North, East, West continuous inflatable bumper walls
  ctx.addRoundedBox(outdoor, bounds.width + 0.3, wallH, wallT, 0.22, bumperWallMat, 0, wallH / 2, -bounds.halfD, ink);
  ctx.addRoundedBox(outdoor, wallT, wallH, bounds.depth + 0.3, 0.22, bumperWallMat, bounds.halfW, wallH / 2, 0, ink);
  ctx.addRoundedBox(outdoor, wallT, wallH, bounds.depth + 0.3, 0.22, bumperWallMat, -bounds.halfW, wallH / 2, 0, ink);
  // South bumper wall split cleanly around the giant Blue T-Rex Mouth Tunnel entrance!
  const southSegW = bounds.halfW - 2.25;
  ctx.addRoundedBox(outdoor, southSegW, wallH, wallT, 0.22, bumperWallMat, -(2.25 + southSegW / 2), wallH / 2, bounds.halfD, ink);
  ctx.addRoundedBox(outdoor, southSegW, wallH, wallT, 0.22, bumperWallMat, 2.25 + southSegW / 2, wallH / 2, bounds.halfD, ink);

  // Plump Hot-Pink Inflatable Top Rail Tubes running along all perimeter bumper walls!
  addCappedInflateTube(
    outdoor,
    [
      [-bounds.halfW, wallH + 0.14, -bounds.halfD],
      [0, wallH + 0.16, -bounds.halfD],
      [bounds.halfW, wallH + 0.14, -bounds.halfD],
    ],
    0.2,
    hotPinkMat,
    24,
  );
  addCappedInflateTube(
    outdoor,
    [
      [bounds.halfW, wallH + 0.14, -bounds.halfD],
      [bounds.halfW, wallH + 0.16, 0],
      [bounds.halfW, wallH + 0.14, bounds.halfD],
    ],
    0.2,
    hotPinkMat,
    24,
  );
  addCappedInflateTube(
    outdoor,
    [
      [-bounds.halfW, wallH + 0.14, -bounds.halfD],
      [-bounds.halfW, wallH + 0.16, 0],
      [-bounds.halfW, wallH + 0.14, bounds.halfD],
    ],
    0.2,
    hotPinkMat,
    24,
  );
  addCappedInflateTube(
    outdoor,
    [
      [-bounds.halfW, wallH + 0.14, bounds.halfD],
      [-2.25, wallH + 0.14, bounds.halfD],
    ],
    0.2,
    hotPinkMat,
    12,
  );
  addCappedInflateTube(
    outdoor,
    [
      [2.25, wallH + 0.14, bounds.halfD],
      [bounds.halfW, wallH + 0.14, bounds.halfD],
    ],
    0.2,
    hotPinkMat,
    12,
  );

  // Plump Yellow-Capped Inflatable Corner Bumper Pillars
  for (const [cx, cz] of [
    [-bounds.halfW, -bounds.halfD],
    [bounds.halfW, -bounds.halfD],
    [-bounds.halfW, bounds.halfD],
    [bounds.halfW, bounds.halfD],
  ] as const) {
    ctx.addCyl(outdoor, 0.38, 0.42, 1.58, 14, cobaltMat, cx, 0.79, cz, ink);
    ctx.addSphere(outdoor, 0.4, yellowMat, cx, 1.66, cz, ink);
  }

  // 2. NORTH ZONE (Hero Front POV): STRIPED RAINBOW CASTLE TOWER (CENTER-LEFT) + GIANT COBALT MEGA-SLIDE (NORTH-RIGHT)!
  const castleNorth = new THREE.Group();
  castleNorth.name = 'rainbow_dino_castle_tower';
  castleNorth.position.set(-1.55, 0, -6.45);
  ctx.root.add(castleNorth);
  ctx.addSoftShadowDisc(castleNorth, 0, 0.25, 2.5, 1.8);

  // Striped Lime-Green, Yellow & Blue Inflatable Castle Base + 4 Plump Corner Columns
  ctx.addRoundedBox(castleNorth, 3.2, 1.15, 2.2, 0.24, cobaltMat, 0, 0.58, -0.35, ink);
  ctx.addRoundedBox(castleNorth, 2.6, 0.26, 2.28, 0.1, yellowMat, 0, 0.62, -0.35, ink);
  for (const [tx, tz] of [
    [-1.42, -1.25],
    [1.42, -1.25],
    [-1.42, 0.52],
    [1.42, 0.52],
  ] as const) {
    ctx.addCyl(castleNorth, 0.26, 0.3, 3.18, 14, greenYellowStripeMat, tx, 1.59, tz, ink);
    ctx.addSphere(castleNorth, 0.28, yellowMat, tx, 3.22, tz, ink);
  }
  // Horizontal Blue & Yellow Inflatable Lattice Bars across upper tower (matching GLB center!)
  for (const [by, bm] of [
    [1.82, yellowMat],
    [2.34, cobaltMat],
    [2.86, yellowMat],
  ] as const) {
    addCappedInflateTube(
      castleNorth,
      [
        [-1.38, by, -1.22],
        [0, by + 0.06, -1.22],
        [1.38, by, -1.22],
      ],
      0.14,
      bm,
      14,
    );
  }
  // Iconic Hot-Pink Peaked Inflatable Roof + Flag!
  ctx.addLathe(
    castleNorth,
    [
      [0.0, 4.54],
      [0.34, 4.06],
      [1.08, 3.58],
      [2.08, 3.24],
      [2.18, 3.08],
      [1.94, 3.0],
    ],
    4,
    hotPinkMat,
    0,
    0,
    -0.36,
    ink,
  ).rotation.y = Math.PI / 4;
  ctx.addCyl(castleNorth, 0.04, 0.05, 0.65, 8, yellowMat, 0, 4.78, -0.36, ink);
  ctx.addBox(castleNorth, 0.56, 0.28, 0.05, hotPinkMat, 0.27, 4.96, -0.36, ink);

  // Wide Striped Yellow-Lime-Blue Bouncy Center Ramp & Twin Puffy Sky-Blue Slide Bolsters!
  const rampPts: Array<[number, number, number]> = [
    [0, 1.85, -0.32],
    [0, 1.46, 0.34],
    [0, 0.78, 1.02],
    [0, 0.26, 1.62],
    [0, 0.18, 1.94],
  ];
  for (let i = 0; i < rampPts.length - 1; i++) {
    const a = new THREE.Vector3(...rampPts[i]);
    const b = new THREE.Vector3(...rampPts[i + 1]);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const len = a.distanceTo(b) + 0.16;
    const pitch = Math.atan2(a.y - b.y, b.z - a.z);
    const laneMats = [neonLimeMat, yellowMat, skyMat];
    for (let l = 0; l < 3; l++) {
      const seg = ctx.addRoundedBox(
        castleNorth,
        0.58,
        0.2,
        len,
        0.08,
        laneMats[l],
        -0.58 + l * 0.58,
        mid.y,
        mid.z,
        ink,
      );
      seg.rotation.x = pitch;
    }
  }
  for (const bx of [-1.02, 1.02]) {
    const bolsterPts = rampPts.map(([px, py, pz]): [number, number, number] => [px + bx, py + 0.24, pz]);
    addCappedInflateTube(castleNorth, bolsterPts, 0.22, skyMat, 20);
  }
  ctx.addRoundedBox(castleNorth, 2.36, 0.24, 0.54, 0.12, cobaltMat, 0, 0.12, 2.0, ink);

  // North-East: GIANT STEEP COBALT-BLUE MEGA-SLIDE WITH NEON-LIME & YELLOW STRIPED RAILS (right of center in GLB!)
  const megaSlide = new THREE.Group();
  megaSlide.name = 'rainbow_dino_mega_slide';
  megaSlide.position.set(3.45, 0, -6.05);
  megaSlide.rotation.y = -0.24;
  ctx.root.add(megaSlide);
  ctx.addSoftShadowDisc(megaSlide, 0, 0.35, 2.1, 2.2);

  // Tall Cobalt-Blue Inflatable Tower Back + Arched Blue Tunnel Top
  ctx.addRoundedBox(megaSlide, 2.4, 3.72, 1.65, 0.34, cobaltMat, 0, 1.86, -1.05, ink);
  ctx.addArchFrame(megaSlide, 1.5, 0.46, 0.32, 0.94, cobaltMat, 0, 3.52, -0.75, ink);
  ctx.addSphere(megaSlide, 0.86, darkInkMat, 0, 3.78, -1.12, null, [0.85, 0.9, 0.2]);
  // Steep Glossy Cobalt-Blue Mega Slide Chute + Bright Neon-Lime & Yellow Curved Side Bolsters!
  const megaPts: Array<[number, number, number]> = [
    [0, 3.54, -0.58],
    [0, 2.58, 0.12],
    [0, 1.46, 0.86],
    [0, 0.54, 1.58],
    [0, 0.22, 2.14],
  ];
  for (let i = 0; i < megaPts.length - 1; i++) {
    const a = new THREE.Vector3(...megaPts[i]);
    const b = new THREE.Vector3(...megaPts[i + 1]);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const len = a.distanceTo(b) + 0.18;
    const pitch = Math.atan2(a.y - b.y, b.z - a.z);
    const seg = ctx.addRoundedBox(megaSlide, 1.56, 0.22, len, 0.08, cobaltMat, mid.x, mid.y, mid.z, ink);
    seg.rotation.x = pitch;
  }
  for (const bx of [-0.94, 0.94]) {
    const railPts = megaPts.map(([px, py, pz]): [number, number, number] => [px + bx, py + 0.32, pz]);
    addCappedInflateTube(megaSlide, railPts, 0.24, neonLimeMat, 22);
    const innerPts = megaPts.map(([px, py, pz]): [number, number, number] => [px + bx * 0.78, py + 0.48, pz]);
    addCappedInflateTube(megaSlide, innerPts, 0.11, yellowMat, 18);
  }
  // Puffy blue & pink landing cushion
  ctx.addRoundedBox(megaSlide, 2.25, 0.3, 0.78, 0.14, cobaltMat, 0, 0.15, 2.18, ink);
  ctx.addRoundedBox(megaSlide, 1.82, 0.14, 0.54, 0.06, hotPinkMat, 0, 0.32, 2.18, null);

  // Overhead festive rainbow bunting garland linking Castle Tower & Mega-Slide high in the air (clear of all cameras!)
  addCappedInflateTube(
    outdoor,
    [
      [-0.15, 3.25, -6.0],
      [1.15, 2.95, -6.15],
      [2.35, 3.55, -6.4],
    ],
    0.045,
    yellowMat,
    14,
  );
  for (let f = 0; f < 5; f++) {
    const u = (f + 0.5) / 5;
    const fx = -0.15 + u * 2.5;
    const fy = 3.25 + u * 0.3 - Math.sin(u * Math.PI) * 0.42;
    const fz = -6.0 - u * 0.4;
    const flag = ctx.addCone(outdoor, 0.18, 0.34, 3, brightPalette[f % brightPalette.length], fx, fy - 0.18, fz, ink);
    flag.rotation.x = Math.PI;
  }

  // 3. EAST ZONE (Side POV): ICONIC HOT-PINK POLKA-DOT BOUNCE DOME WITH THICK SUNNY-YELLOW TOP RIM + BRIDGE!
  const polkaZone = new THREE.Group();
  polkaZone.name = 'rainbow_dino_polka_dome';
  polkaZone.position.set(6.85, 0, 0.35);
  polkaZone.rotation.y = -Math.PI / 2;
  ctx.root.add(polkaZone);
  ctx.addSoftShadowDisc(polkaZone, 0, 0, 2.25, 2.0);

  // Flared Hot-Pink Polka-Dot Inflatable Bounce Arena Tower (Signature Right Landmark from GLB!)
  ctx.addLathe(
    polkaZone,
    [
      [0.0, 0.0],
      [1.46, 0.04],
      [1.38, 0.65],
      [1.56, 1.55],
      [1.74, 2.24],
      [1.6, 2.36],
      [1.38, 2.15],
      [1.28, 0.45],
      [0.0, 0.38],
    ],
    24,
    polkaDomeMat,
    0,
    0,
    0,
    ink,
  );
  // Thick Plump Sunny-Yellow Inflatable Rim Torus crowning the Polka-Dot Dome!
  const yellowCrown = ctx.addTorus(polkaZone, 1.66, 0.28, 12, 32, yellowMat, 0, 2.38, 0, ink);
  yellowCrown.rotation.x = Math.PI / 2;
  // 3D Raised White & Yellow Polka-Dot Bumps circling the pink dome wall!
  for (let row = 0; row < 2; row++) {
    for (let d = 0; d < 12; d++) {
      const a = (d / 12) * Math.PI * 2 + row * 0.26;
      const rr = row === 0 ? 1.46 : 1.62;
      const dy = row === 0 ? 0.92 : 1.68;
      if (Math.sin(a) > 0.72 && row === 0) continue;
      ctx.addSphere(polkaZone, 0.11, d % 2 === 0 ? whiteMat : yellowMat, Math.cos(a) * rr, dy, Math.sin(a) * rr, null);
    }
  }
  // Arched crawl-in doorway + Blue & Yellow Elevated Obstacle Bridge Bar in front (strictly >1.2m clear of Pojok camera!)
  ctx.addArchFrame(polkaZone, 0.92, 0.56, 0.22, 0.36, cobaltMat, 0, 0.14, 1.38, ink);
  ctx.addSphere(polkaZone, 0.48, purpleMat, 0, 0.58, 1.24, null, [0.9, 1.15, 0.35]);
  for (const bx of [-1.58, 1.58]) {
    ctx.addCyl(polkaZone, 0.24, 0.28, 1.36, 12, neonLimeMat, bx, 0.68, 1.52, ink);
    ctx.addSphere(polkaZone, 0.25, yellowMat, bx, 1.4, 1.52, ink);
  }
  addCappedInflateTube(
    polkaZone,
    [
      [-1.58, 1.24, 1.52],
      [0, 1.28, 1.52],
      [1.58, 1.24, 1.52],
    ],
    0.18,
    cobaltMat,
    18,
  );
  // Curved Yellow-and-Orange Rainbow Arch right beside the Polka-Dot Dome
  const eastArch = new THREE.Mesh(
    ctx.trackGeo(new THREE.TorusGeometry(1.42, 0.2, 12, 28, Math.PI)),
    tangerineMat,
  );
  eastArch.position.set(2.2, 0.16, -0.25);
  eastArch.rotation.y = 0.48;
  polkaZone.add(eastArch);
  const eastArchInner = new THREE.Mesh(
    ctx.trackGeo(new THREE.TorusGeometry(1.18, 0.13, 10, 24, Math.PI)),
    yellowMat,
  );
  eastArchInner.position.set(2.2, 0.16, -0.25);
  eastArchInner.rotation.y = 0.48;
  polkaZone.add(eastArchInner);

  // 4. WEST ZONE (Corner/Pojok POV): MULTI-ARCH INFLATABLE OBSTACLE TUNNEL, CROSSBAR & BIFF-BASH PILLARS!
  const westCourse = new THREE.Group();
  westCourse.name = 'rainbow_dino_obstacle_course';
  westCourse.position.set(-6.85, 0, -0.25);
  westCourse.rotation.y = Math.PI / 2;
  ctx.root.add(westCourse);
  ctx.addSoftShadowDisc(westCourse, 0, 0, 2.75, 1.45);

  // Raised Yellow-and-Blue Inflatable Obstacle Track Base
  ctx.addRoundedBox(westCourse, 5.2, 0.24, 2.05, 0.12, cobaltMat, 0, 0.12, 0, ink);
  ctx.addRoundedBox(westCourse, 4.7, 0.1, 1.56, 0.05, yellowMat, 0, 0.25, 0, null);

  // 4 Iconic Multi-Color Curved Inflatable Hoop Arches lined up along the obstacle course (matching left side of GLB!)
  const archConfigs: Array<[number, number, THREE.Material, THREE.Material]> = [
    [-1.95, 1.34, cobaltMat, hotPinkMat],
    [-0.68, 1.24, tangerineMat, yellowMat],
    [0.58, 1.24, hotPinkMat, tangerineMat],
    [1.85, 1.34, yellowMat, cobaltMat],
  ];
  for (const [ax, r, outerM, innerM] of archConfigs) {
    const outer = new THREE.Mesh(
      ctx.trackGeo(new THREE.TorusGeometry(r, 0.2, 12, 26, Math.PI)),
      outerM,
    );
    outer.position.set(ax, 0.22, -0.15);
    outer.rotation.y = Math.PI / 2;
    westCourse.add(outer);
    const inner = new THREE.Mesh(
      ctx.trackGeo(new THREE.TorusGeometry(r - 0.24, 0.12, 10, 24, Math.PI)),
      innerM,
    );
    inner.position.set(ax, 0.22, -0.15);
    inner.rotation.y = Math.PI / 2;
    westCourse.add(inner);
  }

  // Iconic Pink-and-White Striped Inflatable Overhead Crossbar Gate (left-mid of GLB, >1.6m clear of Samping camera!)
  for (const gx of [-1.08, 1.08]) {
    ctx.addCyl(westCourse, 0.16, 0.18, 2.15, 12, neonLimeMat, gx, 1.16, 0.88, ink);
    ctx.addSphere(westCourse, 0.18, yellowMat, gx, 2.25, 0.88, ink);
  }
  ctx.addCyl(westCourse, 0.17, 0.17, 2.42, 14, pinkWhiteStripeMat, 0, 2.1, 0.88, ink).rotation.z = Math.PI / 2;

  // Bouncy Pop-Up Biff-Bash Obstacle Pillars (rounded dome-topped inflatable punching pillars!)
  for (const [px, pz, h, mat] of [
    [-2.05, 1.02, 1.14, neonLimeMat],
    [-0.36, 1.08, 1.06, hotPinkMat],
    [0.46, 1.12, 1.18, yellowMat],
    [1.98, 1.0, 1.08, skyMat],
  ] as const) {
    ctx.addLathe(
      westCourse,
      [
        [0.0, 0.0],
        [0.24, 0.02],
        [0.26, h * 0.45],
        [0.24, h * 0.82],
        [0.14, h * 0.96],
        [0.0, h],
      ],
      14,
      mat,
      px,
      0.22,
      pz,
      ink,
    );
  }

  // 5. SOUTH ZONE (Reverse POV): THE ICONIC GIANT BLUE T-REX HEAD MOUTH TUNNEL + MINI BALL PIT!
  const trexMouth = new THREE.Group();
  trexMouth.name = 'rainbow_dino_trex_mouth_tunnel';
  trexMouth.position.set(0, 0, bounds.halfD - 0.15);
  trexMouth.rotation.y = Math.PI;
  ctx.root.add(trexMouth);
  ctx.addSoftShadowDisc(trexMouth, 0, 0.25, 2.5, 1.9);

  // Giant Royal-Blue Inflatable T-Rex Upper Snout, Cranium & Wide-Open Jaws (exact front centerpiece of GLB!)
  ctx.addArchFrame(trexMouth, 2.32, 0.74, 0.56, 1.78, cobaltMat, 0, 0.14, 0, ink);
  // Plump rounded blue dino brow & snout dome curving over the mouth tunnel
  ctx.addSphere(trexMouth, 1.4, cobaltMat, 0, 2.22, 0.12, ink, [1.14, 0.78, 1.18]);
  ctx.addSphere(trexMouth, 1.08, cobaltMat, 0, 2.0, 0.84, ink, [1.12, 0.56, 0.82]);
  // Lower blue dino jaw bolster base
  ctx.addRoundedBox(trexMouth, 2.95, 0.34, 1.68, 0.16, cobaltMat, 0, 0.17, 0.25, ink);
  // Expressive Big Friendly Cartoon Eyes & Nostrils clearly perched atop the Blue T-Rex Brow!
  for (const side of [-1, 1]) {
    ctx.addSphere(trexMouth, 0.38, cobaltMat, side * 0.76, 2.74, 0.62, ink, [0.95, 1.08, 0.95]);
    ctx.addSphere(trexMouth, 0.27, whiteMat, side * 0.76, 2.74, 0.9, ink, [0.92, 1.06, 0.55]);
    ctx.addSphere(trexMouth, 0.15, darkInkMat, side * 0.74, 2.74, 1.05, null);
    ctx.addSphere(trexMouth, 0.055, whiteMat, side * 0.7, 2.81, 1.18, null);
    // Cute cartoon snout nostrils
    ctx.addSphere(trexMouth, 0.095, darkInkMat, side * 0.42, 2.16, 1.58, null);
  }
  // Vibrant Magenta/Purple Throat Arch & Plump Magenta Inflatable Tongue Carpet!
  ctx.addArchFrame(trexMouth, 1.76, 0.64, 0.28, 1.56, hotPinkMat, 0, 0.22, 0.04, null);
  ctx.addSphere(trexMouth, 0.9, purpleMat, 0, 1.08, -0.58, null, [0.95, 1.05, 0.4]);
  // Plump bright magenta tongue rolling into the bounce arena!
  ctx.addSphere(trexMouth, 0.86, hotPinkMat, 0, 0.28, 0.92, ink, [1.14, 0.26, 1.4]);
  ctx.addSphere(trexMouth, 0.64, coralRedMat, 0, 0.24, 0.2, null, [1.05, 0.2, 0.88]);
  // Crisp White Triangular Inflatable Teeth ringing Upper & Lower Jaws!
  for (let t = 0; t < 7; t++) {
    const u = (t / 6) * 2 - 1; // -1..1
    const tx = u * 0.98;
    const ty = 1.68 - u * u * 0.28;
    const toothTop = ctx.addCone(trexMouth, 0.13, 0.35, 4, whiteMat, tx, ty, 0.95, ink);
    toothTop.rotation.x = Math.PI + 0.15;
    toothTop.rotation.z = -u * 0.25;
  }
  for (const side of [-1, 1]) {
    for (let t = 0; t < 3; t++) {
      const toothBot = ctx.addCone(
        trexMouth,
        0.12,
        0.31,
        4,
        whiteMat,
        side * (1.0 - t * 0.14),
        0.48 + t * 0.12,
        0.94 - t * 0.18,
        ink,
      );
      toothBot.rotation.z = side * 0.28;
    }
  }

  // Outside the T-Rex Mouth Tunnel (glimpsed through & above the archway): Wooden TAMAN DINO PELANGI Park Sign!
  const outerGate = new THREE.Group();
  outerGate.position.set(0, 0, bounds.halfD + 3.4);
  outerGate.rotation.y = Math.PI;
  ctx.root.add(outerGate);
  for (const gx of [-2.45, 2.45]) {
    ctx.addCyl(outerGate, 0.18, 0.2, 3.85, 10, woodMat, gx, 1.92, 0, ink);
    ctx.addCone(outerGate, 0.36, 0.55, 4, coralRedMat, gx, 4.1, 0, ink);
  }
  ctx.addRoundedBox(outerGate, 5.3, 0.22, 0.22, 0.05, woodMat, 0, 3.45, 0, ink);
  ctx.addBox(outerGate, 4.2, 0.98, 0.14, parkSignMat, 0, 4.1, 0, ink);

  // South-West Mini Rainbow Ball Pit & South-East Pop-Up Obstacle Pillars!
  const ballBay = new THREE.Group();
  ballBay.name = 'rainbow_dino_mini_ball_bay';
  ballBay.position.set(-5.25, 0, 5.65);
  ctx.root.add(ballBay);
  const pitRing = ctx.addTorus(ballBay, 1.32, 0.22, 12, 28, hotPinkMat, 0, 0.24, 0, ink);
  pitRing.rotation.x = Math.PI / 2;
  const pitRingTop = ctx.addTorus(ballBay, 1.32, 0.18, 10, 28, yellowMat, 0, 0.48, 0, ink);
  pitRingTop.rotation.x = Math.PI / 2;
  const rand = mulberry32(4141);
  for (let b = 0; b < 36; b++) {
    const r = Math.sqrt(rand()) * 1.06;
    const ang = rand() * Math.PI * 2;
    ctx.addSphere(ballBay, 0.15, brightPalette[b % brightPalette.length], Math.cos(ang) * r, 0.36 + rand() * 0.14, Math.sin(ang) * r, null);
  }

  for (const [px, pz, h, mat] of [
    [4.85, 5.25, 1.28, neonLimeMat],
    [5.85, 5.85, 1.18, yellowMat],
    [6.45, 4.85, 1.22, coralRedMat],
  ] as const) {
    ctx.addLathe(
      ctx.root,
      [
        [0.0, 0.0],
        [0.24, 0.02],
        [0.26, h * 0.5],
        [0.24, h * 0.84],
        [0.14, h * 0.96],
        [0.0, h],
      ],
      14,
      mat,
      px,
      0,
      pz,
      ink,
    );
  }

  return ctx.createHandle(bounds);
}

/* ============================================================================
 * 2. AULA KASTIL BENTENG GUNUNG (mountain_fortress_interior) — SCULPTED HALL
 * ========================================================================== */

export function computeFull3DMountainFortressInteriorBounds(floorY: number): Full3DRoomBounds {
  const width = 13.8;
  const depth = 12.6;
  const height = 6.4;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 4.8,
    minDistance: 2.0,
    maxDistance: 5.6,
    targetY: floorY + 1.5,
    cameraY: floorY + 2.05,
  };
}

export function getFull3DMountainFortressInteriorFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'fortress_throne_dais_north', minX: -2.6, maxX: 2.6, minZ: -6.1, maxZ: -3.2},
    {id: 'fortress_hearth_sw', minX: -6.2, maxX: -2.5, minZ: 3.4, maxZ: 5.9},
    {id: 'fortress_map_table_east', minX: 2.8, maxX: 6.0, minZ: -1.6, maxZ: 2.1},
    {id: 'fortress_bookshelf_nw', minX: -6.3, maxX: -4.2, minZ: -2.4, maxZ: 1.6},
  ];
}

export function buildFull3DMountainFortressInterior(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DMountainFortressInteriorBounds(floorY);
  const ctx = createFull3DRoomContext('mountain_fortress_interior_3d', floorY, [-4.5, 4.5, -4.0, 4.0], [0, 5.0, 0]);
  const ink = 0x5a3d2a;

  // Scenic Alpine Mountain Backdrop outside the Gothic West Windows
  ctx.buildSkyAndBackyard({
    seed: 1402,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -11.4, z: -5.2, scale: 1.55, crownHex: 0x7cb678},
      {x: -12.0, z: 0.4, scale: 1.65, crownHex: 0x6ea66c},
      {x: -11.2, z: 5.4, scale: 1.48, crownHex: 0x78b274},
    ],
  });

  const trackOptTex = <T extends THREE.Texture>(t: T | null): T | null => (t ? ctx.trackTex(t) : null);
  const floorTex = trackOptTex(createCastleFlagstoneTexture(maxAnisotropy));
  const wallTex = trackOptTex(createCastleWallStoneTexture(maxAnisotropy));
  const glassTex = trackOptTex(createWindowGlassSheenTexture(maxAnisotropy, 'rgba(218, 240, 255, 0.30)'));
  const mapTex = trackOptTex(createKingdomMapTexture(maxAnisotropy));

  const floorMat = ctx.createCelMat({colorHex: floorTex ? 0xffffff : 0xe4cfa8, map: floorTex, flatness: 0.86, sunPool: true});
  const wallMat = ctx.createCelMat({colorHex: wallTex ? 0xffffff : 0xecdbb8, map: wallTex, flatness: 0.84});
  const stoneTrimMat = ctx.createCelMat({colorHex: 0xdcc59e, shadowTintHex: 0xb79d74, flatness: 0.82});
  const stoneLightMat = ctx.createCelMat({colorHex: 0xefe0c2, shadowTintHex: 0xcfb994, flatness: 0.84});
  const oakMat = ctx.createCelMat({colorHex: 0x946440, shadowTintHex: 0x6c462a, flatness: 0.8});
  const darkWoodMat = ctx.createCelMat({colorHex: 0x6c472c, shadowTintHex: 0x4b2f1b, flatness: 0.8});
  const ironMat = ctx.createCelMat({colorHex: 0x4e5462, shadowTintHex: 0x323642, flatness: 0.8});
  const steelMat = ctx.createCelMat({colorHex: 0xc2cbd8, shadowTintHex: 0x929cae, flatness: 0.84});
  const crimsonMat = ctx.createCelMat({colorHex: 0xb84640, shadowTintHex: 0x8a2e2a, flatness: 0.82});
  const royalBlueMat = ctx.createCelMat({colorHex: 0x5680be, shadowTintHex: 0x3c5f94, flatness: 0.82});
  const emeraldMat = ctx.createCelMat({colorHex: 0x66a882, shadowTintHex: 0x488262, flatness: 0.84});
  const goldMat = ctx.createCelMat({colorHex: 0xebd068, shadowTintHex: 0xc29e3c, flatness: 0.86});
  const creamMat = ctx.createCelMat({colorHex: 0xfff6e4, shadowTintHex: 0xe6d6bc, flatness: 0.88});
  const alpineRockMat = ctx.createCelMat({colorHex: 0x9fb8c8, shadowTintHex: 0x7e99ac, flatness: 0.9, isOutdoor: true});
  const snowMat = ctx.createCelMat({colorHex: 0xf6fbff, shadowTintHex: 0xdcebf6, flatness: 0.92, isOutdoor: true});
  const parchmentMat = ctx.createCelMat({colorHex: mapTex ? 0xffffff : 0xf8ecd0, map: mapTex, flatness: 0.88});
  const fireGlowMat = ctx.createCelMat({colorHex: 0xffb244, flatness: 0.94, emissiveBoost: 0.84});
  ctx.registerEmissiveLampMat(fireGlowMat, 0.68, 1.0);
  const candleGlowMat = ctx.createCelMat({colorHex: 0xfff0b4, flatness: 0.94, emissiveBoost: 0.72});
  ctx.registerEmissiveLampMat(candleGlowMat, 0.56, 1.0);
  const glassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  // Sculpted Alpine Mountain Peaks visible outside West Gothic Windows
  const outsidePeaks = new THREE.Group();
  outsidePeaks.name = 'fortress_outside_alpine_peaks';
  ctx.root.add(outsidePeaks);
  for (const [mx, mz, rad, h] of [
    [-22, -9.5, 6.2, 11.5],
    [-24, 0.2, 7.2, 13.8],
    [-21, 9.8, 5.8, 10.6],
  ] as const) {
    ctx.addCone(outsidePeaks, rad, h, 8, alpineRockMat, mx, h * 0.45 - 1.2, mz, null);
    ctx.addCone(outsidePeaks, rad * 0.36, h * 0.34, 8, snowMat, mx, h * 0.78 - 1.2, mz, null);
  }

  // Reusable sculpted medieval helpers
  const addTeardropFlame = (parent: THREE.Object3D, x: number, y: number, z: number, scale: number, mat: THREE.Material) => {
    const f = ctx.addLathe(
      parent,
      [
        [0.0, 0.0],
        [0.14, 0.08],
        [0.18, 0.24],
        [0.11, 0.46],
        [0.0, 0.68],
      ],
      12,
      mat,
      x,
      y,
      z,
      null,
    );
    f.scale.setScalar(scale);
    return f;
  };

  const addSwallowtailBanner = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    rotY: number,
    clothMat: THREE.Material,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    parent.add(g);
    // Turned brass crossbar with finial orbs
    ctx.addCyl(g, 0.032, 0.032, 1.18, 10, goldMat, 0, 0.88, 0, ink).rotation.z = Math.PI / 2;
    ctx.addSphere(g, 0.075, goldMat, -0.62, 0.88, 0, ink);
    ctx.addSphere(g, 0.075, goldMat, 0.62, 0.88, 0, ink);
    // Sculpted V-notch swallowtail banner shape!
    const sh = new THREE.Shape();
    sh.moveTo(-0.48, 0.85);
    sh.lineTo(0.48, 0.85);
    sh.lineTo(0.48, -0.78);
    sh.lineTo(0.0, -0.44);
    sh.lineTo(-0.48, -0.78);
    sh.closePath();
    const bGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(sh, {depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2}));
    bGeo.translate(0, 0, -0.02);
    const mesh = new THREE.Mesh(bGeo, clothMat);
    g.add(mesh);
    // Gold border trim & sun-crown emblem
    ctx.addTorus(g, 0.2, 0.03, 8, 18, goldMat, 0, 0.16, 0.035, null);
    ctx.addSphere(g, 0.11, goldMat, 0, 0.16, 0.035, null, [1.0, 1.0, 0.35]);
    ctx.addSphere(g, 0.06, goldMat, -0.46, -0.82, 0, null);
    ctx.addSphere(g, 0.06, goldMat, 0.46, -0.82, 0, null);
  };

  const addHeaterShield = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    rotY: number,
    mat: THREE.Material,
    scale = 1,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);
    parent.add(g);
    const sh = new THREE.Shape();
    sh.moveTo(-0.32, 0.42);
    sh.quadraticCurveTo(0, 0.48, 0.32, 0.42);
    sh.lineTo(0.32, 0.02);
    sh.quadraticCurveTo(0.28, -0.28, 0, -0.46);
    sh.quadraticCurveTo(-0.28, -0.28, -0.32, 0.02);
    sh.closePath();
    const geo = ctx.trackGeo(new THREE.ExtrudeGeometry(sh, {depth: 0.06, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 2}));
    geo.translate(0, 0, -0.03);
    const mesh = new THREE.Mesh(geo, mat);
    g.add(mesh);
    // Golden boss emblem
    ctx.addSphere(g, 0.11, goldMat, 0, 0.06, 0.05, ink, [1.0, 1.0, 0.45]);
  };

  const addStonePilaster = (parent: THREE.Object3D, x: number, z: number) => {
    ctx.addRoundedBox(parent, 0.56, 0.42, 0.56, 0.06, stoneLightMat, x, 0.21, z, ink);
    ctx.addCyl(parent, 0.21, 0.23, bounds.height - 1.15, 10, stoneTrimMat, x, bounds.height * 0.5 - 0.14, z, ink);
    ctx.addLathe(
      parent,
      [
        [0.21, 0.0],
        [0.26, 0.18],
        [0.34, 0.42],
        [0.36, 0.56],
        [0.0, 0.56],
      ],
      12,
      stoneLightMat,
      x,
      bounds.height - 0.85,
      z,
      ink,
    );
  };

  // 1. GREAT HALL VAULTED ARCHITECTURE, CARVED PILASTERS, GOTHIC WINDOWS & WHEEL CHANDELIERS
  const arch = new THREE.Group();
  arch.name = 'mountain_fortress_architecture';
  ctx.root.add(arch);

  const floorMesh = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(bounds.width, bounds.depth)), floorMat);
  floorMesh.name = 'fortress_flagstone_floor';
  floorMesh.rotation.x = -Math.PI / 2;
  arch.add(floorMesh);

  // Plush Crimson & Gold Carpet Runner with golden tassel fringe
  ctx.addRoundedBox(arch, 2.42, 0.024, 7.8, 0.06, goldMat, 0, 0.012, -0.35, ink);
  ctx.addRoundedBox(arch, 2.08, 0.032, 7.42, 0.06, crimsonMat, 0, 0.016, -0.35, null);

  // North, South, East stone walls with warm stone dado molding
  ctx.addBox(arch, bounds.width, bounds.height, 0.32, wallMat, 0, bounds.height / 2, -bounds.halfD, ink);
  ctx.addBox(arch, bounds.width, bounds.height, 0.32, wallMat, 0, bounds.height / 2, bounds.halfD, ink);
  ctx.addBox(arch, 0.32, bounds.height, bounds.depth, wallMat, bounds.halfW, bounds.height / 2, 0, ink);
  // Sculpted stone dado ledge
  ctx.addRoundedBox(arch, bounds.width - 0.4, 0.14, 0.18, 0.04, stoneLightMat, 0, 1.32, -bounds.halfD + 0.2, ink);
  ctx.addRoundedBox(arch, bounds.width - 0.4, 0.14, 0.18, 0.04, stoneLightMat, 0, 1.32, bounds.halfD - 0.2, ink);
  ctx.addRoundedBox(arch, 0.18, 0.14, bounds.depth - 0.4, 0.04, stoneLightMat, bounds.halfW - 0.2, 1.32, 0, ink);

  // West Wall with 3 Arched Gothic Window Bays + Curved Extruded Spandrels (no boxy sky corners!)
  const wx = -bounds.halfW;
  ctx.addBox(arch, 0.34, 1.38, bounds.depth, wallMat, wx, 0.69, 0, ink);
  ctx.addBox(arch, 0.34, 1.25, bounds.depth, wallMat, wx, bounds.height - 0.625, 0, ink);
  for (const pz of [-5.28, -1.76, 1.76, 5.28]) {
    ctx.addBox(arch, 0.36, bounds.height, 1.42, wallMat, wx, bounds.height / 2, pz, ink);
    addStonePilaster(arch, wx + 0.26, pz);
    addStonePilaster(arch, bounds.halfW - 0.26, pz);
  }
  for (const wz of [-3.52, 0, 3.52]) {
    const winGlass = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(2.15, 3.75)), glassMat);
    winGlass.position.set(wx + 0.06, 3.22, wz);
    winGlass.rotation.y = Math.PI / 2;
    arch.add(winGlass);
    const frame = ctx.addArchFrame(arch, 2.04, 2.55, 0.22, 0.38, stoneLightMat, wx + 0.16, 1.38, wz, ink);
    frame.rotation.y = Math.PI / 2;
    // Gothic stone mullion + rose ring inside window
    ctx.addCyl(arch, 0.055, 0.055, 3.5, 8, stoneLightMat, wx + 0.15, 3.12, wz, ink);
    const rose = ctx.addTorus(arch, 0.34, 0.05, 8, 18, stoneLightMat, wx + 0.15, 4.18, wz, ink);
    rose.rotation.y = Math.PI / 2;
  }

  // Vaulted Curved Timber Ceiling Ribs springing between pilasters!
  ctx.addBox(arch, bounds.width, 0.2, bounds.depth, oakMat, 0, bounds.height, 0, null);
  ctx.addRoundedBox(arch, 0.36, 0.36, bounds.depth - 0.3, 0.06, darkWoodMat, 0, bounds.height - 0.18, 0, ink);
  for (const bz of [-5.28, -1.76, 1.76, 5.28]) {
    ctx.addTubeCurve(
      arch,
      [
        [-bounds.halfW + 0.28, 4.2, bz],
        [-bounds.halfW * 0.58, 5.58, bz],
        [0, bounds.height - 0.22, bz],
        [bounds.halfW * 0.58, 5.58, bz],
        [bounds.halfW - 0.28, 4.2, bz],
      ],
      0.17,
      darkWoodMat,
      24,
      8,
      ink,
    );
  }

  // Twin Ornate Wrought-Iron Wheel Chandeliers with Curved Chains, Lathe Cups & Teardrop Flames!
  for (const cz of [-1.75, 1.85]) {
    const ch = new THREE.Group();
    ch.position.set(0, bounds.height - 1.55, cz);
    arch.add(ch);
    ctx.addCyl(ch, 0.045, 0.045, 1.48, 8, ironMat, 0, 0.78, 0, ink);
    ctx.addLathe(
      ch,
      [
        [0.0, 0.0],
        [0.14, 0.08],
        [0.18, 0.24],
        [0.08, 0.36],
        [0.0, 0.4],
      ],
      12,
      goldMat,
      0,
      -0.12,
      0,
      ink,
    );
    const wheel = ctx.addTorus(ch, 1.02, 0.065, 10, 28, ironMat, 0, 0, 0, ink);
    wheel.rotation.x = Math.PI / 2;
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2 + Math.PI / 4;
      ctx.addTubeCurve(
        ch,
        [
          [0, 1.05, 0],
          [Math.cos(a) * 0.55, 0.58, Math.sin(a) * 0.55],
          [Math.cos(a) * 1.0, 0.04, Math.sin(a) * 1.0],
        ],
        0.022,
        ironMat,
        12,
        6,
        null,
      );
    }
    for (let c = 0; c < 8; c++) {
      const a = (c / 8) * Math.PI * 2;
      const cx = Math.cos(a) * 1.02;
      const cz2 = Math.sin(a) * 1.02;
      ctx.addLathe(
        ch,
        [
          [0.0, 0.0],
          [0.11, 0.04],
          [0.08, 0.08],
        ],
        10,
        goldMat,
        cx,
        0.04,
        cz2,
        null,
      );
      ctx.addCyl(ch, 0.04, 0.042, 0.22, 8, creamMat, cx, 0.19, cz2, null);
      addTeardropFlame(ch, cx, 0.3, cz2, 0.38, candleGlowMat);
    }
  }

  // Swallowtail Royal Heraldic Banners hanging around the hall
  addSwallowtailBanner(arch, -3.1, 4.15, -bounds.halfD + 0.26, 0, royalBlueMat);
  addSwallowtailBanner(arch, 3.1, 4.15, -bounds.halfD + 0.26, 0, royalBlueMat);
  addSwallowtailBanner(arch, bounds.halfW - 0.26, 4.15, -3.52, -Math.PI / 2, crimsonMat);
  addSwallowtailBanner(arch, bounds.halfW - 0.26, 4.15, 0, -Math.PI / 2, royalBlueMat);
  addSwallowtailBanner(arch, bounds.halfW - 0.26, 4.15, 3.52, -Math.PI / 2, crimsonMat);

  // 2. NORTH ZONE (Front POV): OCTAGONAL DAIS, SCULPTED ROYAL THRONE & TWIN BRASS FIRE BRAZIERS!
  const throneGroup = new THREE.Group();
  throneGroup.name = 'fortress_throne_dais';
  throneGroup.position.set(0, 0, -4.85);
  ctx.root.add(throneGroup);
  ctx.addSoftShadowDisc(throneGroup, 0, 0.2, 2.7, 1.7);

  // Two-tier Octagonal Carved Stone Dais + draped crimson runner
  const step1 = ctx.addCyl(throneGroup, 2.38, 2.48, 0.22, 8, stoneLightMat, 0, 0.11, 0.05, ink);
  step1.scale.set(1.15, 1, 0.72);
  step1.rotation.y = Math.PI / 8;
  const step2 = ctx.addCyl(throneGroup, 1.88, 1.98, 0.22, 8, stoneTrimMat, 0, 0.33, -0.1, ink);
  step2.scale.set(1.12, 1, 0.68);
  step2.rotation.y = Math.PI / 8;
  ctx.addRoundedBox(throneGroup, 1.56, 0.04, 1.48, 0.04, crimsonMat, 0, 0.45, 0.15, null);

  // Carved Stone Arch Alcove & Golden Rose Medallion lifted cleanly above Throne Crown
  ctx.addArchFrame(throneGroup, 3.1, 2.85, 0.34, 0.34, stoneLightMat, 0, 0.42, -1.02, ink);
  ctx.addTorus(throneGroup, 0.56, 0.055, 8, 24, goldMat, 0, 3.88, -0.96, ink);
  ctx.addSphere(throneGroup, 0.44, royalBlueMat, 0, 3.88, -1.04, null, [1.0, 1.0, 0.18]);
  ctx.addSphere(throneGroup, 0.19, goldMat, 0, 3.88, -0.95, null, [1.0, 1.0, 0.25]);

  // Sculpted Ornate Royal Throne (NO boxy blocks!)
  const throne = new THREE.Group();
  throne.position.set(0, 0.44, -0.22);
  throneGroup.add(throne);
  // Turned oak corner legs
  for (const lx of [-0.52, 0.52]) {
    for (const lz of [-0.36, 0.36]) {
      ctx.addLathe(
        throne,
        [
          [0.0, 0.0],
          [0.09, 0.05],
          [0.055, 0.24],
          [0.085, 0.44],
          [0.075, 0.54],
        ],
        12,
        darkWoodMat,
        lx,
        0,
        lz,
        ink,
      );
    }
  }
  // Carved apron + plump tufted crimson velvet cushion
  ctx.addRoundedBox(throne, 1.18, 0.16, 0.84, 0.05, darkWoodMat, 0, 0.52, 0, ink);
  ctx.addSphere(throne, 0.52, crimsonMat, 0, 0.66, 0.02, ink, [1.08, 0.32, 0.8]);
  // Graceful Scrolled Curved Armrests!
  for (const side of [-1, 1]) {
    ctx.addTubeCurve(
      throne,
      [
        [side * 0.54, 0.6, 0.38],
        [side * 0.58, 0.94, 0.44],
        [side * 0.56, 0.98, 0.0],
        [side * 0.54, 1.04, -0.38],
      ],
      0.085,
      oakMat,
      18,
      10,
      ink,
    );
    ctx.addSphere(throne, 0.1, goldMat, side * 0.58, 0.96, 0.46, ink);
  }
  // Gothic Arched Carved Backrest + Tufted Velvet Panel + Spire Finials & Golden Crown!
  ctx.addArchFrame(throne, 0.96, 1.05, 0.14, 0.14, darkWoodMat, 0, 0.6, -0.4, ink);
  ctx.addSphere(throne, 0.48, crimsonMat, 0, 1.24, -0.36, null, [0.98, 1.48, 0.24]);
  for (const fx of [-0.56, 0.56]) {
    ctx.addLathe(
      throne,
      [
        [0.0, 0.0],
        [0.085, 0.14],
        [0.06, 0.95],
        [0.11, 1.48],
        [0.05, 1.72],
        [0.0, 1.92],
      ],
      12,
      oakMat,
      fx,
      0.58,
      -0.4,
      ink,
    );
    ctx.addSphere(throne, 0.09, goldMat, fx, 2.52, -0.4, ink);
  }
  // Sculpted Golden Crown Crest atop Throne
  const crownRing = ctx.addTorus(throne, 0.22, 0.045, 8, 18, goldMat, 0, 2.28, -0.4, ink);
  crownRing.rotation.x = Math.PI / 2;
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    ctx.addCone(throne, 0.055, 0.2, 6, goldMat, Math.cos(a) * 0.2, 2.4, -0.4 + Math.sin(a) * 0.2, ink);
  }

  // Twin Standing Brass Fire Braziers flanking the Dais!
  for (const bx of [-2.18, 2.18]) {
    const br = new THREE.Group();
    br.position.set(bx, 0, 0.45);
    throneGroup.add(br);
    for (let leg = 0; leg < 3; leg++) {
      const a = (leg / 3) * Math.PI * 2;
      ctx.addTubeCurve(
        br,
        [
          [Math.cos(a) * 0.34, 0.04, Math.sin(a) * 0.34],
          [Math.cos(a) * 0.14, 0.62, Math.sin(a) * 0.14],
          [Math.cos(a) * 0.24, 1.24, Math.sin(a) * 0.24],
        ],
        0.036,
        ironMat,
        12,
        8,
        ink,
      );
    }
    ctx.addLathe(
      br,
      [
        [0.0, 1.08],
        [0.24, 1.16],
        [0.42, 1.38],
        [0.36, 1.44],
        [0.28, 1.28],
        [0.0, 1.24],
      ],
      16,
      goldMat,
      0,
      0,
      0,
      ink,
    );
    addTeardropFlame(br, 0, 1.3, 0, 0.95, fireGlowMat);
    addTeardropFlame(br, 0.09, 1.32, 0.06, 0.62, candleGlowMat);
  }

  // 3. SOUTH ZONE (Reverse POV): ARCHED CASTLE GATE, HEATER SHIELDS, KNIGHT ARMOR & GRAND ARCHED HEARTH!
  const southGate = new THREE.Group();
  southGate.name = 'fortress_south_gate';
  southGate.position.set(1.35, 0, bounds.halfD - 0.22);
  southGate.rotation.y = Math.PI;
  ctx.root.add(southGate);
  ctx.addArchFrame(southGate, 2.55, 2.5, 0.36, 0.36, stoneLightMat, 0, 0, 0, ink);
  // Curved arched oak door leaf matching arch frame
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-1.26, 0);
  doorShape.lineTo(-1.26, 2.5);
  doorShape.absarc(0, 2.5, 1.26, Math.PI, 0, true);
  doorShape.lineTo(1.26, 0);
  doorShape.closePath();
  const doorGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(doorShape, {depth: 0.16, bevelEnabled: false, curveSegments: 20}));
  doorGeo.translate(0, 0, -0.14);
  southGate.add(new THREE.Mesh(doorGeo, oakMat));
  // Wrought iron hinge bands & twin brass ring knockers
  for (const by of [0.75, 1.75, 2.65]) {
    ctx.addRoundedBox(southGate, 2.46, 0.11, 0.08, 0.03, ironMat, 0, by, 0.02, ink);
  }
  ctx.addTorus(southGate, 0.14, 0.032, 8, 16, goldMat, -0.32, 1.48, 0.08, ink);
  ctx.addTorus(southGate, 0.14, 0.032, 8, 16, goldMat, 0.32, 1.48, 0.08, ink);
  // Sculpted Heater Shields flanking gate
  addHeaterShield(southGate, -2.1, 2.38, 0.06, 0, crimsonMat, 1.08);
  addHeaterShield(southGate, -2.1, 1.32, 0.06, 0, royalBlueMat, 0.96);
  addHeaterShield(southGate, 2.1, 2.38, 0.06, 0, royalBlueMat, 1.08);
  addHeaterShield(southGate, 2.1, 1.32, 0.06, 0, emeraldMat, 0.96);

  // Storybook Knight Armor Display Stand on South-East!
  const knight = new THREE.Group();
  knight.name = 'fortress_knight_armor';
  knight.position.set(4.5, 0, bounds.halfD - 1.05);
  knight.rotation.y = Math.PI - 0.35;
  ctx.root.add(knight);
  ctx.addSoftShadowDisc(knight, 0, 0, 0.65, 0.65);
  ctx.addLathe(
    knight,
    [
      [0.0, 0.0],
      [0.36, 0.04],
      [0.24, 0.18],
      [0.12, 0.72],
      [0.28, 0.96],
      [0.34, 1.38],
      [0.2, 1.62],
      [0.0, 1.66],
    ],
    16,
    steelMat,
    0,
    0,
    0,
    ink,
  );
  // Rounded pauldrons & visored knight helmet with flowing crimson plume!
  ctx.addSphere(knight, 0.18, steelMat, -0.36, 1.44, 0, ink, [1.0, 0.85, 1.05]);
  ctx.addSphere(knight, 0.18, steelMat, 0.36, 1.44, 0, ink, [1.0, 0.85, 1.05]);
  ctx.addSphere(knight, 0.22, steelMat, 0, 1.88, 0.02, ink, [0.92, 1.08, 1.02]);
  ctx.addBox(knight, 0.24, 0.05, 0.06, darkWoodMat, 0, 1.88, 0.22, null);
  ctx.addTubeCurve(
    knight,
    [
      [0, 2.1, 0.04],
      [0, 2.34, -0.14],
      [0, 2.18, -0.36],
      [0, 1.88, -0.44],
    ],
    0.08,
    crimsonMat,
    14,
    8,
    ink,
  );
  addHeaterShield(knight, -0.34, 0.95, 0.26, 0.25, royalBlueMat, 0.9);

  // Grand Arched Stone Hearth Fireplace on South-West (sculpted arch + tapered chimney + iron cauldron + flames!)
  const hearth = new THREE.Group();
  hearth.name = 'fortress_hearth_fireplace';
  hearth.position.set(-4.35, 0, bounds.halfD - 0.92);
  hearth.rotation.y = Math.PI;
  ctx.root.add(hearth);
  ctx.addSoftShadowDisc(hearth, 0, 0.2, 1.85, 1.15);
  // Stepped stone hearth apron
  ctx.addRoundedBox(hearth, 3.2, 0.18, 1.42, 0.06, stoneLightMat, 0, 0.09, 0.15, ink);
  // Wide sculpted arched stone fireplace surround
  ctx.addArchFrame(hearth, 1.72, 1.18, 0.62, 1.05, stoneTrimMat, 0, 0.16, 0, ink);
  ctx.addBox(hearth, 1.7, 1.85, 0.36, ironMat, 0, 1.08, -0.34, null);
  // Tapered stone chimney breast rising smoothly to vaulted ceiling
  ctx.addLathe(
    hearth,
    [
      [0.0, 2.28],
      [1.38, 2.28],
      [1.06, 3.85],
      [0.84, 6.25],
      [0.0, 6.25],
    ],
    4,
    stoneTrimMat,
    0,
    0,
    -0.06,
    ink,
  ).rotation.y = Math.PI / 4;
  // Carved oak mantel shelf + brass candlesticks + ceramic pitcher
  ctx.addRoundedBox(hearth, 3.24, 0.2, 1.24, 0.06, darkWoodMat, 0, 2.34, 0.1, ink);
  for (const cx of [-1.1, 1.1]) {
    ctx.addLathe(
      hearth,
      [
        [0.0, 0.0],
        [0.12, 0.02],
        [0.05, 0.18],
        [0.1, 0.3],
        [0.0, 0.32],
      ],
      12,
      goldMat,
      cx,
      2.44,
      0.34,
      ink,
    );
    ctx.addCyl(hearth, 0.036, 0.036, 0.18, 8, creamMat, cx, 2.84, 0.34, null);
    addTeardropFlame(hearth, cx, 2.93, 0.34, 0.34, candleGlowMat);
  }
  ctx.addLathe(
    hearth,
    [
      [0.0, 0.0],
      [0.15, 0.02],
      [0.24, 0.2],
      [0.12, 0.44],
      [0.16, 0.54],
      [0.0, 0.54],
    ],
    14,
    royalBlueMat,
    0,
    2.44,
    0.32,
    ink,
  );
  // Firewood logs, glowing layered teardrop flames & round hanging cauldron
  for (const [lx, rz] of [
    [-0.24, 0.35],
    [0.24, -0.35],
    [0, 0.08],
  ] as const) {
    const log = ctx.addCyl(hearth, 0.1, 0.11, 0.85, 8, darkWoodMat, lx, 0.3, 0.18, ink);
    log.rotation.z = Math.PI / 2 + rz;
  }
  addTeardropFlame(hearth, 0, 0.32, 0.18, 1.38, fireGlowMat);
  addTeardropFlame(hearth, -0.26, 0.32, 0.22, 0.92, candleGlowMat);
  addTeardropFlame(hearth, 0.26, 0.32, 0.22, 0.92, candleGlowMat);
  ctx.addSphere(hearth, 0.28, ironMat, 0, 1.18, 0.08, ink, [1.05, 0.85, 1.05]);

  // 4. EAST ZONE (Corner POV): SCULPTED ROUND STRATEGY TABLE, ROLLED SCROLLS & ARCHED-BACK CHAIRS!
  const mapZone = new THREE.Group();
  mapZone.name = 'fortress_map_table';
  mapZone.position.set(4.45, 0, 0.25);
  ctx.root.add(mapZone);
  ctx.addSoftShadowDisc(mapZone, 0, 0, 1.65, 1.65);

  // Turned baluster oak pedestal + sculpted molded tabletop via LatheGeometry
  ctx.addLathe(
    mapZone,
    [
      [0.0, 0.0],
      [0.64, 0.04],
      [0.52, 0.18],
      [0.24, 0.32],
      [0.34, 0.54],
      [0.22, 0.72],
      [0.44, 0.82],
      [1.32, 0.84],
      [1.36, 0.9],
      [1.32, 0.96],
      [0.0, 0.96],
    ],
    26,
    oakMat,
    0,
    0,
    0,
    ink,
  );
  // Kingdom Parchment Map with rolled scroll ends + brass goblet + wax candle
  ctx.addBox(mapZone, 1.32, 0.025, 0.88, parchmentMat, -0.05, 0.975, 0, ink);
  for (const rx of [-0.72, 0.62]) {
    ctx.addCyl(mapZone, 0.055, 0.055, 0.96, 10, creamMat, rx, 1.01, 0, ink).rotation.x = Math.PI / 2;
    ctx.addSphere(mapZone, 0.06, goldMat, rx, 1.01, -0.5, null);
    ctx.addSphere(mapZone, 0.06, goldMat, rx, 1.01, 0.5, null);
  }
  ctx.addLathe(
    mapZone,
    [
      [0.0, 0.0],
      [0.12, 0.02],
      [0.05, 0.14],
      [0.12, 0.28],
      [0.1, 0.32],
      [0.0, 0.22],
    ],
    12,
    goldMat,
    0.84,
    0.96,
    -0.4,
    ink,
  );
  ctx.addCyl(mapZone, 0.05, 0.052, 0.24, 10, creamMat, 0.82, 1.08, 0.36, null);
  addTeardropFlame(mapZone, 0.82, 1.2, 0.36, 0.34, candleGlowMat);

  // 3 Sculpted Arched-Back Medieval Chairs (ZERO blocky cubes!)
  for (const [cx, cz, ry] of [
    [-1.56, 0, Math.PI / 2],
    [0, -1.56, 0],
    [0, 1.56, Math.PI],
  ] as const) {
    const chair = new THREE.Group();
    chair.position.set(cx, 0, cz);
    chair.rotation.y = ry;
    mapZone.add(chair);
    for (const lx of [-0.22, 0.22]) {
      for (const lz of [-0.2, 0.2]) {
        ctx.addCyl(chair, 0.036, 0.042, 0.46, 8, darkWoodMat, lx, 0.23, lz, ink);
      }
    }
    ctx.addRoundedBox(chair, 0.56, 0.08, 0.52, 0.04, oakMat, 0, 0.48, 0, ink);
    ctx.addSphere(chair, 0.26, crimsonMat, 0, 0.55, 0, null, [0.95, 0.26, 0.88]);
    ctx.addArchFrame(chair, 0.42, 0.54, 0.065, 0.07, darkWoodMat, 0, 0.5, -0.22, ink);
    ctx.addCyl(chair, 0.025, 0.025, 0.64, 8, oakMat, 0, 0.84, -0.22, null);
  }

  // 5. WEST ALCOVE (Side POV): ARCHED-TOP ROYAL BOOKCASE, BRASS GLOBE & HILLTOP TELESCOPE!
  const bookZone = new THREE.Group();
  bookZone.name = 'fortress_royal_library';
  bookZone.position.set(-5.3, 0, -0.35);
  bookZone.rotation.y = Math.PI / 2;
  ctx.root.add(bookZone);
  ctx.addSoftShadowDisc(bookZone, 0, 0, 1.2, 0.6);

  // Sculpted Arched-Top Open Royal Bookcase
  ctx.addArchFrame(bookZone, 1.72, 1.98, 0.14, 0.56, darkWoodMat, 0, 0.16, 0, ink);
  ctx.addRoundedBox(bookZone, 1.82, 2.55, 0.08, 0.03, oakMat, 0, 1.38, -0.24, ink);
  ctx.addRoundedBox(bookZone, 2.08, 0.18, 0.64, 0.05, darkWoodMat, 0, 0.09, 0.02, ink);
  const bookMats = [crimsonMat, royalBlueMat, emeraldMat, goldMat, stoneLightMat];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 0.66 + shelf * 0.58;
    ctx.addRoundedBox(bookZone, 1.72, 0.07, 0.48, 0.02, oakMat, 0, sy, 0.02, ink);
    for (let b = 0; b < 6; b++) {
      const bh = 0.35 + (b % 2) * 0.09;
      const book = ctx.addRoundedBox(
        bookZone,
        0.18,
        bh,
        0.34,
        0.02,
        bookMats[(shelf * 2 + b) % bookMats.length],
        -0.6 + b * 0.24,
        sy + 0.035 + bh * 0.5,
        0.06,
        ink,
      );
      if (b === 5) book.rotation.z = 0.18;
    }
  }
  // Brass Globe resting on upper arched niche
  ctx.addLathe(
    bookZone,
    [
      [0.0, 0.0],
      [0.14, 0.02],
      [0.05, 0.12],
      [0.07, 0.18],
    ],
    12,
    goldMat,
    0,
    2.22,
    0.02,
    ink,
  );
  ctx.addSphere(bookZone, 0.22, royalBlueMat, 0, 2.56, 0.02, ink);
  ctx.addTorus(bookZone, 0.26, 0.024, 8, 20, goldMat, 0, 2.56, 0.02, null).rotation.z = 0.35;

  // Sculpted Brass Hilltop Telescope beside the West Window!
  const scope = new THREE.Group();
  scope.name = 'fortress_hilltop_telescope';
  scope.position.set(-5.35, 0, 2.15);
  scope.rotation.y = -Math.PI * 0.58;
  ctx.root.add(scope);
  for (let leg = 0; leg < 3; leg++) {
    const a = (leg / 3) * Math.PI * 2;
    ctx.addTubeCurve(
      scope,
      [
        [Math.cos(a) * 0.38, 0.03, Math.sin(a) * 0.38],
        [0, 1.18, 0],
      ],
      0.032,
      darkWoodMat,
      8,
      6,
      ink,
    );
  }
  const tube = ctx.addLathe(
    scope,
    [
      [0.0, 0.0],
      [0.055, 0.02],
      [0.072, 0.45],
      [0.11, 1.02],
      [0.13, 1.15],
      [0.105, 1.15],
    ],
    16,
    goldMat,
    0,
    1.24,
    -0.42,
    ink,
  );
  tube.rotation.x = Math.PI * 0.42;

  ctx.addPottedFoliage(ctx.root, 5.4, 0, -4.6, 1.25, stoneLightMat, emeraldMat, goldMat, ink);
  ctx.addPottedFoliage(ctx.root, -5.4, 0, -4.6, 1.25, stoneLightMat, emeraldMat, crimsonMat, ink);

  return ctx.createHandle(bounds);
}

/* ============================================================================
 * 3. PASAR PELABUHAN SENJA (sunset_harbor_interior) — SCULPTED HARBOR MARINA
 * ========================================================================== */

export function computeFull3DSunsetHarborInteriorBounds(floorY: number): Full3DRoomBounds {
  const width = 14.4;
  const depth = 13.4;
  const height = 6.2;
  return {
    width,
    depth,
    height,
    halfW: width / 2,
    halfD: depth / 2,
    floorY,
    ceilingY: floorY + height,
    fovDeg: 47,
    defaultRadius: 5.1,
    minDistance: 2.0,
    maxDistance: 6.0,
    targetY: floorY + 1.4,
    cameraY: floorY + 1.95,
  };
}

export function getFull3DSunsetHarborInteriorFootprints(): Full3DFootprintRect[] {
  return [
    {id: 'harbor_north_stalls', minX: -4.6, maxX: 5.0, minZ: -6.4, maxZ: -3.2},
    {id: 'harbor_south_cafe', minX: -5.6, maxX: -1.4, minZ: 3.3, maxZ: 6.2},
    {id: 'harbor_west_souvenir', minX: -6.9, maxX: -4.1, minZ: -2.3, maxZ: 2.3},
    {id: 'harbor_east_railing_boats', minX: 4.8, maxX: 7.0, minZ: -3.4, maxZ: 3.6},
  ];
}

export function buildFull3DSunsetHarborInterior(
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const bounds = computeFull3DSunsetHarborInteriorBounds(floorY);
  const ctx = createFull3DRoomContext('sunset_harbor_interior_3d', floorY, [-4.8, 4.8, -4.2, 4.2], [0, 4.8, 0]);
  const ink = 0x72472d;

  ctx.buildSkyAndBackyard({
    seed: 1403,
    hideFenceAndBushes: true,
    treePositions: [
      {x: -13.5, z: -10.5, scale: 1.4, crownHex: 0x8cc87c},
      {x: -14.0, z: 8.5, scale: 1.3, crownHex: 0x7eb86e},
    ],
  });

  const trackOptTex = <T extends THREE.Texture>(t: T | null): T | null => (t ? ctx.trackTex(t) : null);
  const deckTex = trackOptTex(createHarborBoardwalkTexture(maxAnisotropy));
  const coralStripeTex = trackOptTex(createAwningStripeTexture(maxAnisotropy, '#e87a3e', '#fff4dc', 10));
  const tealStripeTex = trackOptTex(createAwningStripeTexture(maxAnisotropy, '#5aa8a6', '#fff4dc', 10));
  const goldStripeTex = trackOptTex(createAwningStripeTexture(maxAnisotropy, '#f5c458', '#fff4dc', 10));
  const archSignTex = trackOptTex(
    createSignBoardTexture(maxAnisotropy, 'PASAR PELABUHAN SENJA', '#fff5e0', '#8c5432', '#6a3d22'),
  );

  const deckMat = ctx.createCelMat({colorHex: deckTex ? 0xffffff : 0xd89e6c, map: deckTex, flatness: 0.86, sunPool: true, isOutdoor: true});
  const seaMat = ctx.createCelMat({colorHex: 0x54a8b4, shadowTintHex: 0x3b8494, flatness: 0.9, isOutdoor: true});
  const foamMat = ctx.createCelMat({colorHex: 0xdff5f6, shadowTintHex: 0xbce0e4, flatness: 0.92, isOutdoor: true});
  const hillWarmMat = ctx.createCelMat({colorHex: 0x9ec882, shadowTintHex: 0x80aa68, flatness: 0.92, isOutdoor: true});
  const rockMat = ctx.createCelMat({colorHex: 0xc2a88e, shadowTintHex: 0x9e846c, flatness: 0.88, isOutdoor: true});
  const woodMat = ctx.createCelMat({colorHex: 0xbe8250, shadowTintHex: 0x905c34, flatness: 0.82, isOutdoor: true});
  const darkWoodMat = ctx.createCelMat({colorHex: 0x885634, shadowTintHex: 0x623b20, flatness: 0.8, isOutdoor: true});
  const terracottaMat = ctx.createCelMat({colorHex: 0xd8764c, shadowTintHex: 0xb25834, flatness: 0.84, isOutdoor: true});
  const creamMat = ctx.createCelMat({colorHex: 0xfff5e0, shadowTintHex: 0xe6d4b5, flatness: 0.88, isOutdoor: true});
  const coralMat = ctx.createCelMat({colorHex: 0xe87a3e, shadowTintHex: 0xc25b24, flatness: 0.84, isOutdoor: true});
  const tealMat = ctx.createCelMat({colorHex: 0x5aa8a6, shadowTintHex: 0x3e8482, flatness: 0.84, isOutdoor: true});
  const goldMat = ctx.createCelMat({colorHex: 0xf6c960, shadowTintHex: 0xd4a43e, flatness: 0.86, isOutdoor: true});
  const ropeMat = ctx.createCelMat({colorHex: 0xe6c88e, shadowTintHex: 0xc4a46a, flatness: 0.86, isOutdoor: true});
  const palmLeafMat = ctx.createCelMat({colorHex: 0x7ec472, shadowTintHex: 0x5ea256, flatness: 0.86, isOutdoor: true});
  const coralAwningMat = ctx.createCelMat({colorHex: coralStripeTex ? 0xffffff : 0xe87a3e, map: coralStripeTex, flatness: 0.84, isOutdoor: true});
  const tealAwningMat = ctx.createCelMat({colorHex: tealStripeTex ? 0xffffff : 0x5aa8a6, map: tealStripeTex, flatness: 0.84, isOutdoor: true});
  const goldAwningMat = ctx.createCelMat({colorHex: goldStripeTex ? 0xffffff : 0xf5c458, map: goldStripeTex, flatness: 0.84, isOutdoor: true});
  const archSignMat = ctx.createCelMat({colorHex: archSignTex ? 0xffffff : 0xfff5e0, map: archSignTex, flatness: 0.88, isOutdoor: true});
  const lanternGlowMat = ctx.createCelMat({colorHex: 0xffdf80, flatness: 0.94, emissiveBoost: 0.76});
  ctx.registerEmissiveLampMat(lanternGlowMat, 0.58, 1.0);
  const cottageWallA = ctx.createCelMat({colorHex: 0xfff0d8, shadowTintHex: 0xe4d0b2, flatness: 0.88, isOutdoor: true});
  const cottageWallB = ctx.createCelMat({colorHex: 0xfbe2cc, shadowTintHex: 0xdfc0a6, flatness: 0.88, isOutdoor: true});

  // Reusable sculpted coastal helpers
  const addRibbedLantern = (parent: THREE.Object3D, x: number, y: number, z: number, scale = 1) => {
    const l = ctx.addLathe(
      parent,
      [
        [0.0, 0.0],
        [0.08, 0.04],
        [0.2, 0.14],
        [0.24, 0.3],
        [0.2, 0.46],
        [0.08, 0.56],
        [0.0, 0.6],
      ],
      14,
      lanternGlowMat,
      x,
      y - 0.3 * scale,
      z,
      ink,
    );
    l.scale.setScalar(scale);
    ctx.addCyl(parent, 0.08 * scale, 0.08 * scale, 0.05 * scale, 10, darkWoodMat, x, y + 0.3 * scale, z, null);
    ctx.addCyl(parent, 0.07 * scale, 0.07 * scale, 0.05 * scale, 10, darkWoodMat, x, y - 0.3 * scale, z, null);
  };

  const addBulgedBarrel = (parent: THREE.Object3D, x: number, z: number, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    parent.add(g);
    ctx.addLathe(
      g,
      [
        [0.0, 0.0],
        [0.26, 0.0],
        [0.34, 0.22],
        [0.36, 0.4],
        [0.34, 0.58],
        [0.26, 0.78],
        [0.0, 0.78],
      ],
      16,
      woodMat,
      0,
      0,
      0,
      ink,
    );
    for (const hy of [0.18, 0.6]) {
      const hoop = ctx.addTorus(g, 0.335, 0.025, 8, 20, darkWoodMat, 0, hy, 0, null);
      hoop.rotation.x = Math.PI / 2;
    }
  };

  const addCurvedPalmTree = (parent: THREE.Object3D, x: number, y: number, z: number, rotY: number, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);
    parent.add(g);
    ctx.addTubeCurve(
      g,
      [
        [0, 0, 0],
        [0.18, 1.35, 0.1],
        [0.52, 2.75, 0.18],
        [0.92, 4.0, 0.24],
      ],
      0.16,
      woodMat,
      16,
      10,
      ink,
    );
    // 7 Graceful Arched Palm Fronds radiating from crown + coconuts
    for (let f = 0; f < 7; f++) {
      const a = (f / 7) * Math.PI * 2;
      const fx = Math.cos(a);
      const fz = Math.sin(a);
      ctx.addTubeCurve(
        g,
        [
          [0.92, 4.02, 0.24],
          [0.92 + fx * 0.85, 4.38, 0.24 + fz * 0.85],
          [0.92 + fx * 1.68, 3.85, 0.24 + fz * 1.68],
        ],
        0.14,
        palmLeafMat,
        12,
        8,
        ink,
      );
    }
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2;
      ctx.addSphere(g, 0.13, darkWoodMat, 0.92 + Math.cos(a) * 0.18, 3.84, 0.24 + Math.sin(a) * 0.18, ink);
    }
  };

  // 1. HARBOR BAY, SCENIC DISTANT COTTAGES & HEADLANDS, BOARDWALK PIER & CATENARY LANTERNS
  const arch = new THREE.Group();
  arch.name = 'sunset_harbor_architecture';
  ctx.root.add(arch);

  const bayWater = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(92, 92)), seaMat);
  bayWater.rotation.x = -Math.PI / 2;
  bayWater.position.set(0, -0.02, 0);
  arch.add(bayWater);

  // Soft sea foam rings around boardwalk & lighthouse rocks
  const pierFoam = ctx.addRoundedBox(arch, bounds.width + 1.1, 0.02, bounds.depth + 1.1, 0.45, foamMat, 0, -0.01, 0, null);
  pierFoam.name = 'harbor_sea_foam';

  // Scenic Sunset Coastal Headlands & Cozy Storybook Harbor Cottages across the bay!
  ctx.addSphere(arch, 1.0, hillWarmMat, -18, -0.5, -18, null, [12, 4.6, 8]);
  ctx.addSphere(arch, 1.0, hillWarmMat, -20, -0.5, 2, null, [8.5, 3.8, 12]);
  ctx.addSphere(arch, 1.0, hillWarmMat, -16, -0.5, 19, null, [11, 4.2, 8]);
  ctx.addSphere(arch, 1.0, rockMat, bounds.halfW + 10.6, -0.45, -9.2, ink, [4.6, 1.8, 4.2]);
  ctx.addStorybookCottage(arch, -13.8, 0.2, -13.4, 3.2, 2.5, 2.4, cottageWallA, terracottaMat, creamMat, lanternGlowMat, ink).rotation.y = 0.55;
  ctx.addStorybookCottage(arch, -15.6, 0.4, -7.8, 2.9, 2.3, 2.3, cottageWallB, tealMat, creamMat, lanternGlowMat, ink).rotation.y = 1.05;
  ctx.addStorybookCottage(arch, -14.2, 0.2, 12.6, 3.1, 2.4, 2.4, cottageWallA, coralMat, creamMat, lanternGlowMat, ink).rotation.y = 2.4;

  // Warm Timber Boardwalk Pier Deck + Chamfered Edge Beams + Rope-Wrapped Pilings
  const deckMesh = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(bounds.width, bounds.depth)), deckMat);
  deckMesh.name = 'sunset_harbor_boardwalk_deck';
  deckMesh.rotation.x = -Math.PI / 2;
  arch.add(deckMesh);
  ctx.addRoundedBox(arch, bounds.width + 0.36, 0.56, bounds.depth + 0.36, 0.14, darkWoodMat, 0, -0.3, 0, ink);

  // Turned Harbor Pilings with Coiled Mooring Ropes around Perimeter
  for (const [px, pz] of [
    [-6.9, -6.3],
    [-2.4, -6.3],
    [2.4, -6.3],
    [6.9, -6.3],
    [-6.9, 6.3],
    [-2.4, 6.3],
    [2.4, 6.3],
    [6.9, 6.3],
  ] as const) {
    ctx.addLathe(
      arch,
      [
        [0.0, -0.6],
        [0.24, -0.6],
        [0.22, 0.92],
        [0.16, 1.04],
        [0.0, 1.06],
      ],
      14,
      darkWoodMat,
      px,
      0,
      pz,
      ink,
    );
    ctx.addTorus(arch, 0.24, 0.042, 8, 18, ropeMat, px, 0.62, pz, null).rotation.x = Math.PI / 2;
    ctx.addTorus(arch, 0.24, 0.042, 8, 18, ropeMat, px, 0.72, pz, null).rotation.x = Math.PI / 2;
  }

  // Tall Harbor Lantern Posts with Catenary Festoon Cords & Ribbed Glowing Paper Lanterns!
  const festoonPosts: Array<[number, number]> = [
    [-6.1, -2.5],
    [6.1, -2.5],
    [-6.1, 2.4],
    [6.1, 2.4],
  ];
  for (const [px, pz] of festoonPosts) {
    ctx.addCyl(arch, 0.12, 0.16, 4.3, 12, darkWoodMat, px, 2.15, pz, ink);
    ctx.addSphere(arch, 0.18, goldMat, px, 4.38, pz, ink);
  }
  for (const pz of [-2.5, 2.4]) {
    const cordPts: Array<[number, number, number]> = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      cordPts.push([-6.1 + t * 12.2, 4.12 - Math.sin(t * Math.PI) * 0.68, pz]);
    }
    ctx.addTubeCurve(arch, cordPts, 0.026, darkWoodMat, 22, 6, null);
    for (const t of [0.18, 0.39, 0.61, 0.82]) {
      const lx = -6.1 + t * 12.2;
      const ly = 4.12 - Math.sin(t * Math.PI) * 0.68 - 0.36;
      addRibbedLantern(arch, lx, ly, pz, 0.92);
    }
  }

  // Sculpted Coastal Market Pavilion Builder (pitched gable roof + scalloped striped awning + lathe baskets & jars!)
  const buildSculptedHarborPavilion = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rotY: number,
    awningM: THREE.Material,
    roofM: THREE.Material,
    scallopAltMat: THREE.Material,
    goodsColors: readonly number[],
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    parent.add(g);
    ctx.addSoftShadowDisc(g, 0, 0, 1.85, 1.15);

    // Sculpted Timber Counter + Decorative Curved Knee Brackets
    ctx.addRoundedBox(g, 2.86, 1.0, 1.18, 0.08, woodMat, 0, 0.5, 0, ink);
    ctx.addRoundedBox(g, 2.52, 0.72, 0.08, 0.05, creamMat, 0, 0.5, 0.58, ink);
    ctx.addRoundedBox(g, 3.04, 0.14, 1.34, 0.05, creamMat, 0, 1.06, 0.04, ink);

    // Turned Timber Corner Posts
    for (const sx of [-1.32, 1.32]) {
      ctx.addCyl(g, 0.075, 0.085, 2.05, 10, darkWoodMat, sx, 2.02, -0.46, ink);
      ctx.addCyl(g, 0.075, 0.085, 1.82, 10, darkWoodMat, sx, 1.9, 0.48, ink);
    }

    // Overhanging Pitched Gable Roof + Ridge Beam (like night_market!)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-1.45, 0);
    gableShape.lineTo(1.45, 0);
    gableShape.lineTo(0, 0.72);
    gableShape.closePath();
    const gGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(gableShape, {depth: 1.32, bevelEnabled: false}));
    gGeo.translate(0, 0, -0.66);
    const gMesh = new THREE.Mesh(gGeo, creamMat);
    gMesh.position.set(0, 2.86, 0);
    g.add(gMesh);

    const roofL = ctx.addRoundedBox(g, 1.85, 0.12, 1.72, 0.04, roofM, -0.82, 3.18, 0, ink);
    roofL.rotation.z = 0.46;
    const roofR = ctx.addRoundedBox(g, 1.85, 0.12, 1.72, 0.04, roofM, 0.82, 3.18, 0, ink);
    roofR.rotation.z = -0.46;
    ctx.addCyl(g, 0.06, 0.06, 1.84, 8, darkWoodMat, 0, 3.62, 0, ink).rotation.x = Math.PI / 2;

    // Slanted Striped Front Awning + 9 Scalloped Trim Balls!
    const awning = ctx.addRoundedBox(g, 3.16, 0.1, 1.05, 0.04, awningM, 0, 2.66, 0.74, ink);
    awning.rotation.x = 0.36;
    for (let s = 0; s < 9; s++) {
      const bx = -1.36 + s * 0.34;
      ctx.addSphere(g, 0.14, s % 2 === 0 ? creamMat : scallopAltMat, bx, 2.44, 1.2, ink);
    }

    // Woven Lathe Baskets filled with Fruits/Shells + Turned Spice Jars!
    goodsColors.forEach((hex, idx) => {
      const gx = -0.86 + idx * 0.86;
      ctx.addLathe(
        g,
        [
          [0.0, 0.0],
          [0.24, 0.02],
          [0.34, 0.22],
          [0.32, 0.26],
          [0.26, 0.22],
          [0.0, 0.12],
        ],
        14,
        ropeMat,
        gx,
        1.13,
        0.14,
        ink,
      );
      const itemMat = ctx.createCelMat({colorHex: hex, flatness: 0.86, isOutdoor: true});
      for (const [ox, oz] of [
        [-0.12, -0.06],
        [0.12, -0.04],
        [0, 0.1],
      ] as const) {
        ctx.addSphere(g, 0.13, itemMat, gx + ox, 1.38, 0.14 + oz, ink);
      }
    });
    // Hanging warm ribbed stall lantern & hanging nautical buoy
    addRibbedLantern(g, 0, 2.34, 0.68, 0.72);
    ctx.addTorus(g, 0.22, 0.07, 8, 18, coralMat, 1.44, 1.56, 0.42, ink).rotation.y = Math.PI / 2;
  };

  // 2. NORTH ZONE (Front POV): THREE SCULPTED HARBOR MARKET PAVILIONS + BARRELS & CURVED PALMS!
  const northStalls = new THREE.Group();
  northStalls.name = 'sunset_harbor_north_stalls';
  ctx.root.add(northStalls);
  buildSculptedHarborPavilion(northStalls, -2.55, -4.85, 0.08, goldAwningMat, terracottaMat, goldMat, [0xf28b42, 0xf6cf58, 0x7cc864]);
  buildSculptedHarborPavilion(northStalls, 1.15, -4.95, 0, coralAwningMat, tealMat, coralMat, [0xe6a868, 0xf5d492, 0xd88848]);
  buildSculptedHarborPavilion(northStalls, 4.65, -4.55, -0.28, tealAwningMat, terracottaMat, tealMat, [0xf8b0a0, 0x9cd4f4, 0xfff0d4]);
  addBulgedBarrel(northStalls, -4.45, -4.45, 1.0);
  addBulgedBarrel(northStalls, -4.95, -3.75, 0.82);

  // 3. SOUTH ZONE (Reverse POV): CURVED TIMBER WELCOME ARCHWAY & WATERFRONT PARASOL BISTRO!
  const southZone = new THREE.Group();
  southZone.name = 'sunset_harbor_south_zone';
  ctx.root.add(southZone);

  // Sculpted Curved Harbor Welcome Archway
  const archGate = new THREE.Group();
  archGate.position.set(2.55, 0, 5.25);
  archGate.rotation.y = Math.PI;
  southZone.add(archGate);
  for (const gx of [-2.05, 2.05]) {
    ctx.addLathe(
      archGate,
      [
        [0.0, 0.0],
        [0.24, 0.0],
        [0.2, 3.35],
        [0.26, 3.55],
        [0.0, 3.68],
      ],
      14,
      darkWoodMat,
      gx,
      0,
      0,
      ink,
    );
    ctx.addTorus(archGate, 0.23, 0.042, 8, 16, ropeMat, gx, 0.72, 0, null).rotation.x = Math.PI / 2;
    addRibbedLantern(archGate, gx * 0.84, 2.65, 0.25, 0.72);
  }
  ctx.addTubeCurve(
    archGate,
    [
      [-2.15, 3.2, 0],
      [-1.0, 3.68, 0],
      [0, 3.82, 0],
      [1.0, 3.68, 0],
      [2.15, 3.2, 0],
    ],
    0.16,
    woodMat,
    22,
    10,
    ink,
  );
  ctx.addRoundedBox(archGate, 3.65, 0.86, 0.14, 0.06, archSignMat, 0, 4.16, 0, ink);
  ctx.addTorus(archGate, 0.3, 0.09, 8, 18, coralMat, -2.08, 1.9, 0.24, ink);

  // Waterfront Bistro Cafe Pavilion + Striped Flared Parasol positioned well clear of Front POV camera!
  buildSculptedHarborPavilion(southZone, -3.55, 4.85, Math.PI, coralAwningMat, terracottaMat, coralMat, [0xf5d492, 0xc87a44, 0xffe4a8]);
  // Striped Flared Parasol & Pedestal Bistro Table tucked cleanly on South-West corner
  const bistro = new THREE.Group();
  bistro.position.set(-5.65, 0, 4.35);
  southZone.add(bistro);
  ctx.addSoftShadowDisc(bistro, 0, 0, 0.9, 0.9);
  ctx.addLathe(
    bistro,
    [
      [0.0, 0.0],
      [0.32, 0.03],
      [0.11, 0.18],
      [0.085, 0.76],
      [0.58, 0.82],
      [0.6, 0.88],
      [0.0, 0.88],
    ],
    20,
    woodMat,
    0,
    0,
    0,
    ink,
  );
  ctx.addCyl(bistro, 0.038, 0.042, 2.28, 10, darkWoodMat, 0, 1.56, 0, ink);
  ctx.addLathe(
    bistro,
    [
      [0.0, 2.86],
      [0.32, 2.76],
      [0.84, 2.54],
      [1.18, 2.28],
      [1.14, 2.22],
    ],
    18,
    tealAwningMat,
    0,
    0,
    0,
    ink,
  );
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.addSphere(bistro, 0.095, i % 2 === 0 ? creamMat : tealMat, Math.cos(a) * 1.12, 2.24, Math.sin(a) * 1.12, ink);
  }
  addBulgedBarrel(southZone, -1.15, 5.15, 0.95);

  // 4. EAST ZONE (Side POV): ROPE-DRAPED PIER BOLLARDS, SCULPTED CURVED-HULL SAILBOATS, PALMS & LIGHTHOUSE!
  const eastZone = new THREE.Group();
  eastZone.name = 'sunset_harbor_boats_east';
  ctx.root.add(eastZone);

  // Rounded Harbor Bollards with Graceful Catenary Mooring Ropes!
  const bollardZs = [-5.2, -2.6, 0, 2.6, 5.2];
  for (const bz of bollardZs) {
    ctx.addLathe(
      eastZone,
      [
        [0.0, 0.0],
        [0.2, 0.0],
        [0.18, 0.96],
        [0.24, 1.08],
        [0.18, 1.18],
        [0.0, 1.2],
      ],
      14,
      darkWoodMat,
      bounds.halfW - 0.36,
      0,
      bz,
      ink,
    );
  }
  for (let i = 0; i < bollardZs.length - 1; i++) {
    const z1 = bollardZs[i];
    const z2 = bollardZs[i + 1];
    ctx.addTubeCurve(
      eastZone,
      [
        [bounds.halfW - 0.36, 0.94, z1],
        [bounds.halfW - 0.36, 0.68, (z1 + z2) * 0.5],
        [bounds.halfW - 0.36, 0.94, z2],
      ],
      0.048,
      ropeMat,
      14,
      8,
      ink,
    );
  }

  // Two Sculpted Curved-Hull Wooden Sailboats moored beside the East Pier (ZERO cone-on-box boats!)
  const buildSculptedSailboat = (bx: number, bz: number, rotY: number, hullM: THREE.Material, trimM: THREE.Material) => {
    const boat = new THREE.Group();
    boat.position.set(bx, -0.34, bz);
    boat.rotation.y = rotY;
    eastZone.add(boat);

    // Tapered pointed-bow curved hull using ExtrudeGeometry rotated horizontally!
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, 2.35); // sharp graceful bow
    hullShape.quadraticCurveTo(1.12, 1.15, 0.98, -1.65);
    hullShape.quadraticCurveTo(0.45, -2.05, 0, -2.05);
    hullShape.quadraticCurveTo(-0.45, -2.05, -0.98, -1.65);
    hullShape.quadraticCurveTo(-1.12, 1.15, 0, 2.35);
    const hullGeo = ctx.trackGeo(
      new THREE.ExtrudeGeometry(hullShape, {
        depth: 0.62,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.12,
        bevelSegments: 3,
        curveSegments: 18,
      }),
    );
    hullGeo.rotateX(Math.PI / 2);
    const hullMesh = new THREE.Mesh(hullGeo, hullM);
    hullMesh.position.y = 0.62;
    boat.add(hullMesh);

    // Inner timber deck, cozy rounded cabin & gunwale rail
    const deckGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(hullShape, {depth: 0.08, bevelEnabled: false, curveSegments: 16}));
    deckGeo.rotateX(Math.PI / 2);
    const deckM = new THREE.Mesh(deckGeo, creamMat);
    deckM.scale.set(0.86, 1, 0.88);
    deckM.position.y = 0.72;
    boat.add(deckM);
    ctx.addSphere(boat, 0.62, trimM, 0, 0.84, -0.72, ink, [0.95, 0.65, 1.28]);
    ctx.addTorus(boat, 0.16, 0.045, 8, 16, goldMat, 0.56, 0.88, -0.72, null).rotation.y = Math.PI / 2;

    // Tall tapered wooden mast, horizontal boom & gracefully curved billowing sails!
    ctx.addLathe(
      boat,
      [
        [0.0, 0.6],
        [0.085, 0.6],
        [0.062, 2.8],
        [0.036, 4.45],
        [0.0, 4.55],
      ],
      10,
      darkWoodMat,
      0,
      0,
      0.15,
      ink,
    );
    ctx.addCyl(boat, 0.04, 0.045, 2.2, 8, darkWoodMat, 0, 1.55, -0.82, ink).rotation.x = Math.PI / 2;

    // Curved Billowing Mainsail via ExtrudeGeometry curved profile
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(0, 2.85);
    sailShape.quadraticCurveTo(0.85, 1.55, 1.95, 0.1);
    sailShape.quadraticCurveTo(0.95, 0.26, 0, 0);
    const sailGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(sailShape, {depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2}));
    sailGeo.rotateY(Math.PI / 2);
    const mainSail = new THREE.Mesh(sailGeo, creamMat);
    mainSail.position.set(0.06, 1.52, 0.06);
    mainSail.rotation.y = 0.14;
    boat.add(mainSail);

    // Front Jib Sail
    const jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0);
    jibShape.lineTo(0, 2.25);
    jibShape.quadraticCurveTo(-0.55, 1.15, -1.55, 0.05);
    jibShape.closePath();
    const jibGeo = ctx.trackGeo(new THREE.ExtrudeGeometry(jibShape, {depth: 0.05, bevelEnabled: false}));
    jibGeo.rotateY(Math.PI / 2);
    const jib = new THREE.Mesh(jibGeo, goldMat);
    jib.position.set(0.04, 1.58, 0.25);
    jib.rotation.y = -0.1;
    boat.add(jib);

    // Fluttering coral masthead pennant
    ctx.addTubeCurve(
      boat,
      [
        [0, 4.48, 0.15],
        [0.14, 4.42, -0.18],
        [0.02, 4.35, -0.58],
      ],
      0.065,
      coralMat,
      10,
      6,
      ink,
    );
  };
  buildSculptedSailboat(bounds.halfW + 2.45, -2.35, 0.16, woodMat, coralMat);
  buildSculptedSailboat(bounds.halfW + 3.25, 3.05, -0.22, tealMat, creamMat);

  // Sculpted Striped Coastal Lighthouse on Rocky Islet (NE)!
  const lh = new THREE.Group();
  lh.position.set(bounds.halfW + 10.6, -0.1, -9.2);
  eastZone.add(lh);
  ctx.addLathe(
    lh,
    [
      [0.0, 0.0],
      [1.55, 0.0],
      [1.38, 1.8],
      [1.18, 4.0],
      [1.02, 5.8],
      [1.34, 6.05],
      [1.34, 6.26],
      [0.92, 6.26],
    ],
    20,
    creamMat,
    0,
    0,
    0,
    ink,
  );
  // Coral lighthouse stripes
  ctx.addCyl(lh, 1.24, 1.35, 1.15, 20, coralMat, 0, 2.15, 0, ink);
  ctx.addCyl(lh, 1.07, 1.17, 1.1, 20, coralMat, 0, 4.35, 0, ink);
  // Gallery railing ring + glowing lantern room + curved copper dome cap
  ctx.addTorus(lh, 1.26, 0.055, 8, 24, darkWoodMat, 0, 6.62, 0, null).rotation.x = Math.PI / 2;
  ctx.addCyl(lh, 0.82, 0.82, 1.08, 16, lanternGlowMat, 0, 6.8, 0, ink);
  ctx.addLathe(
    lh,
    [
      [0.0, 8.28],
      [0.24, 8.02],
      [0.78, 7.64],
      [1.06, 7.34],
      [0.96, 7.28],
    ],
    18,
    coralMat,
    0,
    0,
    0,
    ink,
  );

  // Graceful Curved Tropical Palm Trees framing Pier Corners!
  addCurvedPalmTree(arch, -6.5, 0, -5.8, 0.65, 1.08);
  addCurvedPalmTree(arch, 6.45, 0, -5.8, -2.2, 1.02);
  addCurvedPalmTree(arch, -6.5, 0, 5.75, 0.4, 1.0);

  // 5. WEST ZONE (Corner POV): SCULPTED SOUVENIR PAVILION, DETAILED 8-SPOKE SHIP HELM & TROPICAL PLANTERS!
  const westZone = new THREE.Group();
  westZone.name = 'sunset_harbor_souvenir_west';
  ctx.root.add(westZone);
  buildSculptedHarborPavilion(westZone, -5.65, 0, Math.PI / 2, tealAwningMat, terracottaMat, tealMat, [0xf8b0a0, 0xf6c960, 0x9cd4f4]);

  // Sculpted 8-Spoke Wooden Ship's Helm Wheel mounted on Bollard!
  const helm = new THREE.Group();
  helm.position.set(-5.4, 1.55, -2.55);
  helm.rotation.y = Math.PI / 2;
  westZone.add(helm);
  ctx.addCyl(helm, 0.14, 0.18, 1.55, 12, darkWoodMat, 0, -0.78, -0.18, ink);
  ctx.addTorus(helm, 0.56, 0.068, 10, 24, woodMat, 0, 0, 0, ink);
  ctx.addCyl(helm, 0.14, 0.14, 0.14, 12, goldMat, 0, 0, 0, ink).rotation.x = Math.PI / 2;
  for (let sp = 0; sp < 8; sp++) {
    const spoke = ctx.addCyl(helm, 0.028, 0.032, 1.48, 8, darkWoodMat, 0, 0, 0, ink);
    spoke.rotation.z = (sp / 8) * Math.PI;
  }

  addBulgedBarrel(westZone, -5.3, 2.55, 0.95);
  ctx.addPottedFoliage(westZone, -5.1, 0, 3.45, 1.2, terracottaMat, palmLeafMat, coralMat, ink);
  ctx.addPottedFoliage(westZone, -5.1, 0, -3.55, 1.15, terracottaMat, palmLeafMat, goldMat, ink);

  return ctx.createHandle(bounds);
}
