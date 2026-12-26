import * as THREE from 'three';
import {
  createProceduralCanvas,
  makeCanvasTexture,
  mulberry32,
  type Full3DRoomContext,
} from './full3dStorybookCore';
import {
  createCurvedStorybookRoofGeometries,
  createCurvedVehicleBodyGeometry,
  createRoundedApronSlabGeometry,
  createStorybookHouseBodyGeometry,
  type StorybookHouseBodyOptions,
} from './bingOrganicGeometry';

export function createClapboardWallTex(
  baseHex: string,
  lineHex: string,
  anisotropy: number,
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(4117);
    const boards = 10;
    const bh = S / boards;
    for (let i = 0; i < boards; i++) {
      const y = i * bh;
      // Subtle board-to-board tonal variation + 3D overlap shading
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,252,244,0.06)' : 'rgba(92,62,42,0.05)';
      ctx.fillRect(0, y, S, bh);
      const grad = ctx.createLinearGradient(0, y, 0, y + bh);
      grad.addColorStop(0, 'rgba(255,255,255,0.18)');
      grad.addColorStop(0.14, 'rgba(255,255,255,0.04)');
      grad.addColorStop(0.72, 'rgba(0,0,0,0.0)');
      grad.addColorStop(1, 'rgba(56,36,24,0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, S, bh);
      // Fine painted timber grain streaks
      for (let g = 0; g < 5; g++) {
        ctx.fillStyle = g % 2 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(68,46,32,0.055)';
        ctx.fillRect(0, y + 3 + rand() * (bh - 7), S, 1.1);
      }
      // Crisp drop shadow beneath beveled board lip
      ctx.fillStyle = lineHex;
      ctx.fillRect(0, y + bh - 2.4, S, 2.4);
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      ctx.fillRect(0, y, S, 1.2);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY, anisotropy});
}

export function createRoofTileTex(
  tileHex: string,
  shadowHex: string,
  highlightHex: string,
  anisotropy: number,
  repeatX = 4,
  repeatY = 3,
): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = tileHex;
    ctx.fillRect(0, 0, S, S);
    const rows = 8;
    const cols = 6;
    const rh = S / rows;
    const cw = S / cols;
    const rand = mulberry32(3091);
    for (let r = 0; r < rows; r++) {
      const xOff = (r % 2) * (cw * 0.5);
      // Soft row-underlap shadow band for genuine shingle depth
      const rowShade = ctx.createLinearGradient(0, r * rh, 0, (r + 1) * rh);
      rowShade.addColorStop(0, 'rgba(38,20,14,0.16)');
      rowShade.addColorStop(0.28, 'rgba(0,0,0,0)');
      rowShade.addColorStop(0.85, 'rgba(255,250,240,0.08)');
      rowShade.addColorStop(1, 'rgba(38,20,14,0.20)');
      ctx.fillStyle = rowShade;
      ctx.fillRect(0, r * rh, S, rh);

      for (let c = -1; c <= cols; c++) {
        const cx = c * cw + xOff;
        const cy = r * rh;
        // Subtle per-shingle warm/cool terracotta tonal variation
        const v = rand();
        ctx.fillStyle =
          v > 0.62 ? 'rgba(255,248,236,0.11)' : v < 0.35 ? 'rgba(58,28,18,0.12)' : 'rgba(0,0,0,0)';
        ctx.beginPath();
        ctx.arc(cx + cw * 0.5, cy + rh * 0.55, cw * 0.52, 0, Math.PI);
        ctx.fill();
        // Crisp sunlit upper lip + shaded overlapping scallop seam
        ctx.strokeStyle = highlightHex;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx + cw * 0.5, cy + rh * 0.44, cw * 0.46, 0.14 * Math.PI, 0.86 * Math.PI);
        ctx.stroke();

        ctx.strokeStyle = shadowHex;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(cx + cw * 0.5, cy + rh * 0.53, cw * 0.5, 0.08 * Math.PI, 0.92 * Math.PI);
        ctx.stroke();
      }
    }
    // Fine clay-tile mineral speckles
    for (let s = 0; s < 160; s++) {
      ctx.fillStyle = s % 2 === 0 ? 'rgba(255,248,236,0.06)' : 'rgba(50,24,14,0.07)';
      ctx.fillRect(rand() * S, rand() * S, 2, 2);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY, anisotropy});
}

export function createStuccoBrickTex(
  baseHex: string,
  brickHex: string,
  anisotropy: number,
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(6142);
    // Layered trowel plaster texture
    for (let i = 0; i < 85; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,252,240,0.15)' : 'rgba(104,74,52,0.08)';
      ctx.beginPath();
      ctx.arc(rand() * S, rand() * S, 8 + rand() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,252,244,0.08)' : 'rgba(92,66,46,0.06)';
      ctx.fillRect(rand() * S, rand() * S, 1.5, 1.5);
    }
    // Delicate inset decorative bricks with sunlit top lip & lower shadow
    for (let i = 0; i < 16; i++) {
      const bx = Math.floor(rand() * 8) * 32 + (i % 2) * 14;
      const by = Math.floor(rand() * 14) * 18;
      ctx.fillStyle = brickHex;
      ctx.fillRect(bx, by, 24, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(bx, by, 24, 1.5);
      ctx.fillStyle = 'rgba(62,40,26,0.18)';
      ctx.fillRect(bx, by + 8.5, 24, 1.5);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX, repeatY, anisotropy});
}

export function createStoneMasonryTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c2b39c';
    ctx.fillRect(0, 0, S, S);
    const palette = ['#ebe0cd', '#ddd0b9', '#cfc0a7', '#e5d8c2', '#d6c5ac'];
    const rand = mulberry32(8420);
    const rows = 8;
    const cols = 5;
    const rh = S / rows;
    const cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.45);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off + 2;
        const by = r * rh + 2;
        const bw = cw - 4;
        const bh = rh - 4;
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 5);
        ctx.fill();
        // Chiseled upper highlight + lower stone shadow bevel
        ctx.fillStyle = 'rgba(255,252,244,0.22)';
        ctx.fillRect(bx + 3, by + 1, bw - 6, 3);
        ctx.fillStyle = 'rgba(78,60,44,0.18)';
        ctx.fillRect(bx + 3, by + bh - 4, bw - 6, 3);
        // Subtle porous stone grain
        for (let p = 0; p < 8; p++) {
          ctx.fillStyle = p % 2 === 0 ? 'rgba(84,66,48,0.12)' : 'rgba(255,252,244,0.12)';
          ctx.fillRect(bx + 3 + rand() * (bw - 6), by + 3 + rand() * (bh - 6), 2, 1.5);
        }
        ctx.strokeStyle = 'rgba(90, 72, 56, 0.44)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 5);
        ctx.stroke();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 1, anisotropy});
}

export function createWindowGlassTex(anisotropy: number): THREE.CanvasTexture {
  const S = 128;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, '#c8ecff');
    grad.addColorStop(0.55, '#eef8ff');
    grad.addColorStop(1, '#fff1c8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
    // Cozy pastel curtains inside left & right edges
    ctx.fillStyle = 'rgba(255, 224, 186, 0.58)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(30, 0);
    ctx.quadraticCurveTo(18, S * 0.55, 6, S);
    ctx.lineTo(0, S);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(S, 0);
    ctx.lineTo(S - 30, 0);
    ctx.quadraticCurveTo(S - 18, S * 0.55, S - 6, S);
    ctx.lineTo(S, S);
    ctx.closePath();
    ctx.fill();
    // Diagonal sunlit window specular glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(44, 0);
    ctx.lineTo(0, 62);
    ctx.lineTo(0, 38);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(58, 0);
    ctx.lineTo(68, 0);
    ctx.lineTo(0, 96);
    ctx.lineTo(0, 82);
    ctx.closePath();
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function createTreeBarkTex(anisotropy: number): THREE.CanvasTexture {
  const S = 128;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c48a56';
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(4901);
    for (let i = 0; i < 28; i++) {
      const x = rand() * S;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,56,34,0.22)' : 'rgba(235,190,138,0.18)';
      ctx.fillRect(x, 0, 3 + rand() * 5, S);
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 1, anisotropy});
}

export function createBlueyFoliageTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Base neutral-white painterly canvas so material color tints it cleanly (light/mid/deep green!)
    ctx.fillStyle = '#ecefe6';
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(9274);
    // Layered Bluey-style hand-painted gouache leaf tufts & sunlit dabs
    for (let i = 0; i < 160; i++) {
      const lx = rand() * S;
      const ly = rand() * S;
      const rx = 10 + rand() * 20;
      const ry = 7 + rand() * 14;
      const ang = rand() * Math.PI;
      const tone = i % 3;
      ctx.fillStyle =
        tone === 0
          ? 'rgba(255, 255, 240, 0.34)'
          : tone === 1
            ? 'rgba(130, 152, 118, 0.22)'
            : 'rgba(218, 232, 206, 0.28)';
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Delicate storybook leaf cluster crescents
    ctx.strokeStyle = 'rgba(92, 118, 86, 0.20)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 55; i++) {
      const cx = rand() * S;
      const cy = rand() * S;
      const r = 8 + rand() * 14;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0.2 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 2, anisotropy});
}

export function createBlueyCloudTex(anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fdfcf9';
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(4812);
    for (let i = 0; i < 90; i++) {
      const cx = rand() * S;
      const cy = rand() * S;
      const r = 14 + rand() * 28;
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(255, 255, 252, 0.42)' : 'rgba(202, 218, 238, 0.16)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 1, anisotropy});
}

export function createCastShadowTex(): THREE.CanvasTexture {
  const S = 128;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Crisp Bluey painted animation ground shadow: solid graphic core with soft painterly gouache rim!
    const grad = ctx.createRadialGradient(S / 2, S / 2, S * 0.24, S / 2, S / 2, S * 0.49);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.68, 'rgba(255, 255, 255, 0.64)');
    grad.addColorStop(0.86, 'rgba(255, 255, 255, 0.28)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
  }
  return makeCanvasTexture(canvas, {srgb: true});
}

export function createBuildingShadowTex(): THREE.CanvasTexture {
  const S = 128;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Crisp soft-edged rounded-rectangle cast shadow for Queenslander houses, shops & plazas
    ctx.clearRect(0, 0, S, S);
    const layers: Array<[number, number]> = [
      [6, 0.16],
      [10, 0.26],
      [14, 0.42],
      [18, 0.64],
    ];
    for (const [inset, alpha] of layers) {
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.roundRect(inset, inset, S - inset * 2, S - inset * 2, 18);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true});
}

export interface TownArchBuilder {
  addCastShadow: (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rx: number,
    rz: number,
    y?: number,
    opacity?: number,
  ) => THREE.Mesh;
  addBuildingCastShadow: (
    parent: THREE.Object3D,
    width: number,
    depth: number,
    height?: number,
    y?: number,
  ) => THREE.Mesh;
  updateSunShadows: (proj: {
    dirX: number;
    dirZ: number;
    lengthScale: number;
    opacity: number;
    tintHex: number;
  }) => void;
  addStorybookBuildingBody: (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    opts?: StorybookHouseBodyOptions,
  ) => THREE.Mesh;
  addRoundedSidewalkApron: (
    parent: THREE.Object3D,
    w: number,
    d: number,
    h: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cornerRadius?: number,
  ) => THREE.Mesh;
  addStonePlinth: (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    z: number,
    stoneMat: THREE.Material,
  ) => void;
  addDetailedWindow: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    opts?: {
      frameMat?: THREE.Material;
      glassMat?: THREE.Material;
      shutterMat?: THREE.Material | null;
      flowerBox?: boolean;
      rotY?: number;
    },
  ) => THREE.Group;
  addDetailedDoor: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    doorMat: THREE.Material,
    frameMat: THREE.Material,
    opts?: {
      arched?: boolean;
      steps?: boolean;
      lantern?: boolean;
      rotY?: number;
    },
  ) => THREE.Group;
  addGableRoof: (
    parent: THREE.Object3D,
    x: number,
    baseY: number,
    z: number,
    w: number,
    d: number,
    ridgeH: number,
    roofMat: THREE.Material,
    gableMat: THREE.Material,
    trimMat: THREE.Material,
    opts?: {overhang?: number; chimney?: boolean; dormer?: boolean; archBulge?: number},
  ) => THREE.Group;
  addVerandaRailing: (
    parent: THREE.Object3D,
    x1: number,
    x2: number,
    y: number,
    z: number,
    mat: THREE.Material,
    posts?: number,
  ) => void;
  addBuntingStrand: (
    parent: THREE.Object3D,
    p1: [number, number, number],
    p2: [number, number, number],
    sag: number,
    flagMats: readonly THREE.Material[],
  ) => void;
  addPalmTree: (
    parent: THREE.Object3D,
    x: number,
    z: number,
    height: number,
    leanX: number,
    leanZ: number,
    barkMat: THREE.Material,
    frondMat: THREE.Material,
    coconutMat: THREE.Material,
  ) => THREE.Group;
  addPicketFence: (
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    mat: THREE.Material,
  ) => void;
  addDetailedCar: (
    parent: THREE.Object3D,
    x: number,
    z: number,
    yaw: number,
    bodyMat: THREE.Material,
    roofMat: THREE.Material,
    wheelMat: THREE.Material,
    chromeMat: THREE.Material,
    glassMat: THREE.Material,
    headlightMat: THREE.Material,
    taillightMat: THREE.Material,
  ) => THREE.Group;
  shadowGeo: THREE.PlaneGeometry;
  shadowMat: THREE.MeshBasicMaterial;
}

export function createTownArchBuilder(
  ctx: Full3DRoomContext,
  mats: {
    creamMat: THREE.Material;
    woodMat: THREE.Material;
    darkWoodMat: THREE.Material;
    brassMat: THREE.Material;
    terracottaMat: THREE.Material;
    leafLightMat: THREE.Material;
    pinkMat: THREE.Material;
    sunnyYellowMat: THREE.Material;
    windowGlowMat: THREE.Material;
    lampGlowMat: THREE.Material;
    stoneMat: THREE.Material;
  },
  ink: number,
): TownArchBuilder {
  const {
    addBox,
    addRoundedBox,
    addCyl,
    addSphere,
    addCone,
    addArchFrame,
    addTubeCurve,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  const shadowTex = trackTex(createCastShadowTex());
  const buildingShadowTex = trackTex(createBuildingShadowTex());
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(2, 2));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowTintColor = new THREE.Color(0x283e6a);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: shadowTintColor.clone(),
      map: shadowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const buildingShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: shadowTintColor.clone(),
      map: buildingShadowTex,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const customShadowMats: Array<{mat: THREE.MeshBasicMaterial; baseOpacity: number}> = [
    {mat: shadowMat, baseOpacity: 0.78},
    {mat: buildingShadowMat, baseOpacity: 0.84},
  ];
  const dynamicBuildingShadows: Array<{
    mesh: THREE.Mesh;
    baseW: number;
    baseD: number;
    height: number;
    parent: THREE.Object3D;
  }> = [];

  const addCastShadow = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rx: number,
    rz: number,
    y = 0.055,
    opacity = 0.74,
  ) => {
    const mat =
      Math.abs(opacity - 0.74) < 0.05
        ? shadowMat
        : trackMat(
            new THREE.MeshBasicMaterial({
              color: shadowTintColor.clone(),
              map: shadowTex,
              transparent: true,
              opacity,
              depthWrite: false,
              toneMapped: false,
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
            }),
          );
    if (mat !== shadowMat) {
      customShadowMats.push({mat, baseOpacity: opacity});
    }
    const mesh = new THREE.Mesh(shadowGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(rx, 1, rz);
    parent.add(mesh);
    return mesh;
  };

  const addBuildingCastShadow = (
    parent: THREE.Object3D,
    width: number,
    depth: number,
    height = 4.6,
    y = 0.036,
  ) => {
    const mesh = new THREE.Mesh(shadowGeo, buildingShadowMat);
    mesh.position.set(1.65, y, 1.45);
    mesh.scale.set(width * 0.64, 1, depth * 0.64);
    parent.add(mesh);
    dynamicBuildingShadows.push({mesh, baseW: width, baseD: depth, height, parent});
    return mesh;
  };

  const updateSunShadows = (proj: {
    dirX: number;
    dirZ: number;
    lengthScale: number;
    opacity: number;
    tintHex: number;
  }) => {
    const scaleRatio = proj.opacity / 0.74;
    for (const entry of customShadowMats) {
      entry.mat.color.setHex(proj.tintHex);
      entry.mat.opacity = Math.max(0.18, Math.min(0.95, entry.baseOpacity * scaleRatio));
    }
    for (const b of dynamicBuildingShadows) {
      // Transform world sun-away direction into each building group's local XZ frame
      const yaw = b.parent.rotation.y || 0;
      const cosY = Math.cos(-yaw);
      const sinY = Math.sin(-yaw);
      const localDirX = proj.dirX * cosY - proj.dirZ * sinY;
      const localDirZ = proj.dirX * sinY + proj.dirZ * cosY;
      const castDist = Math.min(4.6, b.height * 0.44 * proj.lengthScale);
      b.mesh.position.x = localDirX * castDist;
      b.mesh.position.z = localDirZ * castDist;
      b.mesh.scale.set(
        b.baseW * (0.62 + Math.abs(localDirX) * 0.16 * proj.lengthScale),
        1,
        b.baseD * (0.62 + Math.abs(localDirZ) * 0.16 * proj.lengthScale),
      );
    }
  };

  const addStorybookBuildingBody = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    opts?: StorybookHouseBodyOptions,
  ) => {
    const geo = trackGeo(createStorybookHouseBodyGeometry(w, h, d, opts));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addRoundedSidewalkApron = (
    parent: THREE.Object3D,
    w: number,
    d: number,
    h: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cornerRadius = Math.min(w, d) * 0.14,
  ) => {
    const geo = trackGeo(createRoundedApronSlabGeometry(w, d, h, cornerRadius));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addStonePlinth = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    z: number,
    stoneMat: THREE.Material,
  ) => {
    const cr = Math.min(Math.min(w, d) * 0.135, 0.7);
    addRoundedSidewalkApron(parent, w + 0.24, d + 0.24, h, stoneMat, x, 0.14 + h * 0.5, z, cr);
    addRoundedSidewalkApron(parent, w + 0.34, d + 0.34, 0.12, mats.creamMat, x, 0.14 + h + 0.05, z, cr + 0.04);
  };

  const addDetailedWindow = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    opts?: {
      frameMat?: THREE.Material;
      glassMat?: THREE.Material;
      shutterMat?: THREE.Material | null;
      flowerBox?: boolean;
      rotY?: number;
    },
  ) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    if (opts?.rotY) wg.rotation.y = opts.rotY;
    parent.add(wg);

    const frameMat = opts?.frameMat ?? mats.creamMat;
    const glassMat = opts?.glassMat ?? mats.windowGlowMat;

    // Softly beveled outer window casing standing cleanly proud of curved stucco walls
    addRoundedBox(wg, w + 0.2, h + 0.2, 0.14, 0.07, frameMat, 0, 0, 0.06, ink);
    // Glowing sky-glint glass pane clearly proud of casing face
    addRoundedBox(wg, w - 0.04, h - 0.04, 0.035, 0.015, glassMat, 0, 0, 0.145, null);
    // Staggered rounded 3D vertical & horizontal mullion crossbars (zero crossing Z-fight!)
    addRoundedBox(wg, 0.075, h, 0.05, 0.02, frameMat, 0, 0, 0.18, null);
    addRoundedBox(wg, w, 0.075, 0.036, 0.018, frameMat, 0, 0.04, 0.172, null);
    // Soft bullnose header & bottom windowsill (Bing cottage rounded sill!)
    addRoundedBox(wg, w + 0.34, 0.13, 0.24, 0.06, frameMat, 0, h * 0.5 + 0.1, 0.12, ink);
    addRoundedBox(wg, w + 0.36, 0.14, 0.26, 0.065, frameMat, 0, -h * 0.5 - 0.09, 0.14, ink);

    // Optional softly pillowed angled louvered shutters on left & right sides
    if (opts?.shutterMat) {
      const shW = Math.min(0.46, w * 0.38);
      for (const side of [-1, 1]) {
        const sh = addRoundedBox(
          wg,
          shW,
          h + 0.04,
          0.08,
          0.04,
          opts.shutterMat,
          side * (w * 0.5 + shW * 0.5 + 0.1),
          0,
          0.11,
          ink,
        );
        sh.rotation.y = -side * 0.18;
      }
    }

    // Optional charming rounded terracotta flower box under sill with soft pastel blooms
    if (opts?.flowerBox) {
      addRoundedBox(wg, w + 0.08, 0.26, 0.28, 0.09, mats.terracottaMat, 0, -h * 0.5 - 0.24, 0.17, ink);
      const blossoms = [mats.pinkMat, mats.sunnyYellowMat, mats.pinkMat];
      for (let i = -1; i <= 1; i++) {
        addSphere(wg, 0.15, mats.leafLightMat, i * (w * 0.28), -h * 0.5 - 0.08, 0.18, null, [1.1, 0.8, 0.9]);
        addSphere(wg, 0.085, blossoms[i + 1], i * (w * 0.26), -h * 0.5 - 0.02, 0.24, null);
      }
    }

    return wg;
  };

  const addDetailedDoor = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    doorMat: THREE.Material,
    frameMat: THREE.Material,
    opts?: {
      arched?: boolean;
      steps?: boolean;
      lantern?: boolean;
      rotY?: number;
    },
  ) => {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    if (opts?.rotY) dg.rotation.y = opts.rotY;
    parent.add(dg);

    if (opts?.arched !== false) {
      addArchFrame(dg, w, h * 0.62, 0.2, 0.28, frameMat, 0, 0, 0.1, ink);
    } else {
      addRoundedBox(dg, w + 0.34, h + 0.2, 0.24, 0.09, frameMat, 0, h * 0.5, 0.06, ink);
    }

    // Recessed wooden door leaf + cleanly separated softly rounded inset panels
    addRoundedBox(dg, w - 0.06, h - 0.04, 0.12, 0.09, doorMat, 0, h * 0.5, 0.05, ink);
    addRoundedBox(dg, w * 0.68, h * 0.3, 0.045, 0.03, frameMat, 0, h * 0.72, 0.12, null);
    addRoundedBox(dg, w * 0.62, h * 0.24, 0.03, 0.02, mats.windowGlowMat, 0, h * 0.72, 0.15, null);
    addRoundedBox(dg, w * 0.68, h * 0.32, 0.045, 0.03, mats.darkWoodMat, 0, h * 0.28, 0.12, null);
    // Brass doorknob
    addSphere(dg, 0.075, mats.brassMat, w * 0.32, h * 0.46, 0.18, null);

    // Welcoming rounded-corner stone entry steps (soft pebble corners like Bing!)
    if (opts?.steps !== false) {
      addRoundedSidewalkApron(dg, w + 0.58, 0.66, 0.15, mats.stoneMat, 0, 0.06, 0.38, 0.22);
      addRoundedSidewalkApron(dg, w + 0.92, 0.96, 0.12, mats.stoneMat, 0, -0.02, 0.54, 0.28);
    }

    // Cozy glowing porch lantern mounted on wall beside door with soft domed cap
    if (opts?.lantern !== false) {
      const lx = w * 0.5 + 0.36;
      const ly = h * 0.78;
      addRoundedBox(dg, 0.12, 0.24, 0.12, 0.04, mats.darkWoodMat, lx, ly, 0.12, null);
      addCyl(dg, 0.03, 0.03, 0.22, 8, mats.darkWoodMat, lx, ly + 0.06, 0.22, null).rotation.x = Math.PI / 2;
      addSphere(dg, 0.13, mats.lampGlowMat, lx, ly - 0.05, 0.3, null);
      addSphere(dg, 0.17, mats.darkWoodMat, lx, ly + 0.07, 0.3, null, [1.05, 0.55, 1.05]);
    }

    return dg;
  };

  const addGableRoof = (
    parent: THREE.Object3D,
    x: number,
    baseY: number,
    z: number,
    w: number,
    d: number,
    ridgeH: number,
    roofMat: THREE.Material,
    gableMat: THREE.Material,
    trimMat: THREE.Material,
    opts?: {overhang?: number; chimney?: boolean; dormer?: boolean; archBulge?: number},
  ) => {
    const rg = new THREE.Group();
    rg.position.set(x, baseY, z);
    parent.add(rg);

    const overhang = opts?.overhang ?? 0.55;
    const archBulge = opts?.archBulge ?? 0.28;
    const halfW = w * 0.5;
    const roofDepth = d + overhang * 1.45;

    // Soft curved Bing-style arched gable infill, rolled barrel-arch roof canopy & matching curved fascia trims!
    const {gableGeo, roofShellGeo, frontTrimGeo, backTrimGeo} = createCurvedStorybookRoofGeometries(
      w,
      d,
      ridgeH,
      overhang,
      archBulge,
    );
    trackGeo(gableGeo);
    trackGeo(roofShellGeo);
    trackGeo(frontTrimGeo);
    trackGeo(backTrimGeo);

    const gableMesh = new THREE.Mesh(gableGeo, gableMat);
    gableMesh.castShadow = true;
    gableMesh.receiveShadow = true;
    rg.add(gableMesh);

    const roofShell = new THREE.Mesh(roofShellGeo, roofMat);
    roofShell.castShadow = true;
    roofShell.receiveShadow = true;
    rg.add(roofShell);

    const frontTrim = new THREE.Mesh(frontTrimGeo, trimMat);
    const backTrim = new THREE.Mesh(backTrimGeo, trimMat);
    rg.add(frontTrim, backTrim);

    // Smooth cylindrical roof ridge beam + finial orbs at both ends
    const ridgeY = ridgeH + 0.28;
    const ridge = addCyl(rg, 0.14, 0.14, roofDepth + 0.16, 12, trimMat, 0, ridgeY, 0, ink);
    ridge.rotation.x = Math.PI / 2;
    addSphere(rg, 0.18, mats.brassMat, 0, ridgeY + 0.06, roofDepth * 0.5 + 0.06, ink);

    // Decorative attic round vent window nestled cleanly inside the arched front gable
    const ventFrame = addCyl(rg, 0.42, 0.42, 0.16, 18, trimMat, 0, ridgeH * 0.46, d * 0.5 + 0.04, ink);
    ventFrame.rotation.x = Math.PI / 2;
    const ventGlass = addCyl(rg, 0.31, 0.31, 0.18, 18, mats.windowGlowMat, 0, ridgeH * 0.46, d * 0.5 + 0.05, null);
    ventGlass.rotation.x = Math.PI / 2;

    // Softly rounded storybook brick chimney with rounded collar & clay pots
    if (opts?.chimney) {
      const chX = halfW * 0.54;
      const chZ = -d * 0.18;
      addStorybookBuildingBody(rg, 0.94, ridgeH + 0.95, 0.94, mats.terracottaMat, chX, ridgeH * 0.62, chZ, {
        cornerRadius: 0.2,
        wallBow: 0.01,
        topTaper: 0.03,
      });
      addRoundedSidewalkApron(rg, 1.12, 1.12, 0.2, mats.creamMat, chX, ridgeH + 0.62, chZ, 0.24);
      addCyl(rg, 0.18, 0.22, 0.34, 12, mats.terracottaMat, chX - 0.2, ridgeH + 0.84, chZ, ink);
      addCyl(rg, 0.16, 0.2, 0.28, 12, mats.terracottaMat, chX + 0.2, ridgeH + 0.81, chZ, ink);
    }

    // Charming curved-roof cottage dormer peeking out the front arch slope
    if (opts?.dormer) {
      const dm = new THREE.Group();
      dm.position.set(-halfW * 0.44, ridgeH * 0.44, d * 0.26);
      rg.add(dm);
      addStorybookBuildingBody(dm, 1.32, 1.05, 1.24, trimMat, 0, 0.44, 0, {
        cornerRadius: 0.22,
        wallBow: 0.01,
        topTaper: 0.02,
      });
      const dmRoof = createCurvedStorybookRoofGeometries(1.36, 1.32, 0.52, 0.18, 0.32);
      trackGeo(dmRoof.gableGeo);
      trackGeo(dmRoof.roofShellGeo);
      trackGeo(dmRoof.frontTrimGeo);
      trackGeo(dmRoof.backTrimGeo);
      const dmRoofG = new THREE.Group();
      dmRoofG.position.set(0, 0.92, 0.02);
      dmRoofG.add(new THREE.Mesh(dmRoof.gableGeo, trimMat));
      dmRoofG.add(new THREE.Mesh(dmRoof.roofShellGeo, roofMat));
      dmRoofG.add(new THREE.Mesh(dmRoof.frontTrimGeo, trimMat));
      dm.add(dmRoofG);
      addRoundedBox(dm, 0.74, 0.7, 0.08, 0.04, mats.windowGlowMat, 0, 0.46, 0.62, null);
    }

    return rg;
  };

  const addVerandaRailing = (
    parent: THREE.Object3D,
    x1: number,
    x2: number,
    y: number,
    z: number,
    mat: THREE.Material,
    posts = 6,
  ) => {
    const len = Math.abs(x2 - x1);
    const midX = (x1 + x2) * 0.5;
    addRoundedBox(parent, len, 0.10, 0.11, 0.045, mat, midX, y + 0.72, z, ink);
    addRoundedBox(parent, len, 0.08, 0.09, 0.035, mat, midX, y + 0.14, z, null);
    for (let i = 0; i <= posts; i++) {
      const bx = x1 + (x2 - x1) * (i / posts);
      addCyl(parent, 0.044, 0.038, 0.62, 10, mat, bx, y + 0.43, z, null);
      if (i === 0 || i === posts) {
        addSphere(parent, 0.072, mat, bx, y + 0.80, z, ink);
      }
    }
  };

  const addBuntingStrand = (
    parent: THREE.Object3D,
    p1: [number, number, number],
    p2: [number, number, number],
    sag: number,
    flagMats: readonly THREE.Material[],
  ) => {
    const pts: Array<[number, number, number]> = [];
    const segs = 10;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = p1[0] + (p2[0] - p1[0]) * t;
      const z = p1[2] + (p2[2] - p1[2]) * t;
      const y = p1[1] + (p2[1] - p1[1]) * t - Math.sin(t * Math.PI) * sag;
      pts.push([x, y, z]);
    }
    addTubeCurve(parent, pts, 0.025, mats.darkWoodMat, 14, 5, null);

    const dx = p2[0] - p1[0];
    const dz = p2[2] - p1[2];
    const yaw = Math.atan2(dx, dz);
    for (let i = 1; i < segs; i++) {
      const [fx, fy, fz] = pts[i];
      const flag = addCone(parent, 0.22, 0.42, 3, flagMats[i % flagMats.length], fx, fy - 0.22, fz, null);
      flag.rotation.x = Math.PI;
      flag.rotation.y = yaw + Math.PI / 2;
      flag.scale.set(1, 1, 0.22);
    }
  };

  const addPalmTree = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    height: number,
    leanX: number,
    leanZ: number,
    barkMat: THREE.Material,
    frondMat: THREE.Material,
    coconutMat: THREE.Material,
  ) => {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    parent.add(pg);
    addCastShadow(pg, 0.8 + leanX * 0.5, 0.7 + leanZ * 0.5, 2.2, 1.8, 0.06, 0.55);

    const trunkPts: Array<[number, number, number]> = [
      [0, 0.0, 0],
      [leanX * 0.25, height * 0.35, leanZ * 0.25],
      [leanX * 0.65, height * 0.72, leanZ * 0.65],
      [leanX, height, leanZ],
    ];
    addTubeCurve(pg, trunkPts, 0.22, barkMat, 12, 8, ink);
    // Decorative ring ridges up trunk
    for (let r = 1; r <= 4; r++) {
      const t = r / 5;
      addSphere(pg, 0.25 - t * 0.05, barkMat, leanX * t * t, height * t, leanZ * t * t, null, [1.05, 0.45, 1.05]);
    }
    // 3 coconuts tucked under crown
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2;
      addSphere(pg, 0.19, coconutMat, leanX + Math.cos(ca) * 0.26, height - 0.12, leanZ + Math.sin(ca) * 0.26, ink);
    }
    // 6 graceful arched palm fronds radiating from crown
    for (let f = 0; f < 6; f++) {
      const fa = (f / 6) * Math.PI * 2 + 0.25;
      const fx = Math.cos(fa);
      const fz = Math.sin(fa);
      const frondPts: Array<[number, number, number]> = [
        [leanX, height + 0.05, leanZ],
        [leanX + fx * 1.05, height + 0.65, leanZ + fz * 1.05],
        [leanX + fx * 2.15, height + 0.25, leanZ + fz * 2.15],
        [leanX + fx * 2.9, height - 0.55, leanZ + fz * 2.9],
      ];
      addTubeCurve(pg, frondPts, 0.13, frondMat, 10, 6, null);
      // Leaf blade puff along mid frond for lush tropical silhouette
      const leaf = addSphere(
        pg,
        0.58,
        frondMat,
        leanX + fx * 1.55,
        height + 0.38,
        leanZ + fz * 1.55,
        null,
        [1.45, 0.32, 0.72],
      );
      leaf.rotation.y = -fa;
      leaf.rotation.z = -0.25;
    }
    return pg;
  };

  const addPicketFence = (
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    mat: THREE.Material,
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const fg = new THREE.Group();
    fg.position.set((x1 + x2) * 0.5, 0.05, (z1 + z2) * 0.5);
    fg.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
    parent.add(fg);

    addRoundedBox(fg, len, 0.08, 0.08, 0.04, mat, 0, 0.3, 0, null);
    addRoundedBox(fg, len, 0.08, 0.08, 0.04, mat, 0, 0.66, 0, null);
    const count = Math.max(3, Math.floor(len / 0.34));
    for (let i = 0; i <= count; i++) {
      const px = -len * 0.5 + (i / count) * len;
      addCyl(fg, 0.065, 0.072, 0.82, 10, mat, px, 0.41, 0, ink);
      addSphere(fg, 0.07, mat, px, 0.84, 0, null);
    }
  };

  // Shared bubbly Bing-style mini-car pod geometries (created once, reused across all cars!)
  const carPodBodyGeo = trackGeo(
    createCurvedVehicleBodyGeometry(1.92, 0.68, 3.44, {
      roundness: 2.15,
      topTaper: 0.12,
      bottomTuck: 0.16,
    }),
  );
  const carPodCabinGeo = trackGeo(
    createCurvedVehicleBodyGeometry(1.58, 0.72, 1.98, {
      roundness: 2.05,
      topTaper: 0.24,
      bottomTuck: 0.04,
    }),
  );

  const addDetailedCar = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    yaw: number,
    bodyMat: THREE.Material,
    roofMat: THREE.Material,
    wheelMat: THREE.Material,
    chromeMat: THREE.Material,
    glassMat: THREE.Material,
    headlightMat: THREE.Material,
    taillightMat: THREE.Material,
  ) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0.05, z);
    cg.rotation.y = yaw;
    parent.add(cg);

    addCastShadow(cg, 0.35, 0.25, 1.6, 2.2, 0.015, 0.72);
    // Bubbly curved Bing-style mini-car pod hull & domed bubble cabin (zero boxy corners!)
    const hull = new THREE.Mesh(carPodBodyGeo, bodyMat);
    hull.position.set(0, 0.6, 0);
    hull.castShadow = true;
    cg.add(hull);

    const cabin = new THREE.Mesh(carPodCabinGeo, roofMat);
    cabin.position.set(0, 1.12, -0.1);
    cabin.castShadow = true;
    cg.add(cabin);

    // Softly curved wheel fender arches
    for (const [fx, fz] of [[-0.86, 1.02], [0.86, 1.02], [-0.86, -1.02], [0.86, -1.02]]) {
      addSphere(cg, 0.44, bodyMat, fx, 0.44, fz, null, [0.46, 0.88, 1.12]);
    }
    // Rounded sloped front & rear bubble windshields
    const frontGlass = addRoundedBox(cg, 1.24, 0.4, 0.12, 0.06, glassMat, 0, 1.12, 0.78, null);
    frontGlass.rotation.x = -0.38;
    const rearGlass = addRoundedBox(cg, 1.18, 0.36, 0.12, 0.06, glassMat, 0, 1.12, -1.0, null);
    rearGlass.rotation.x = 0.34;
    // Left & right rounded side windows + cute teardrop wing mirrors
    for (const sx of [-0.74, 0.74]) {
      addRoundedBox(cg, 0.08, 0.36, 1.24, 0.06, glassMat, sx, 1.12, -0.1, null);
      addSphere(cg, 0.11, bodyMat, sx * 1.2, 0.94, 0.48, ink, [1.15, 0.85, 0.82]);
    }
    // Soft pill-shaped chrome front & rear bumpers + cute smiling grille
    const frontBumper = addCyl(cg, 0.085, 0.085, 1.54, 12, chromeMat, 0, 0.36, 1.66, ink);
    frontBumper.rotation.z = Math.PI / 2;
    const rearBumper = addCyl(cg, 0.085, 0.085, 1.54, 12, chromeMat, 0, 0.36, -1.66, ink);
    rearBumper.rotation.z = Math.PI / 2;
    addRoundedBox(cg, 0.74, 0.2, 0.09, 0.06, chromeMat, 0, 0.6, 1.64, null);
    // Curved roof rack + rounded picnic suitcase
    for (const rx of [-0.46, 0.46]) {
      addCyl(cg, 0.03, 0.03, 0.96, 8, chromeMat, rx, 1.52, -0.16, null).rotation.x = Math.PI / 2;
    }
    addRoundedBox(cg, 0.72, 0.26, 0.56, 0.1, mats.woodMat, 0, 1.6, -0.16, ink);
    // 4 sculpted tires with chrome hubcap rims
    for (const [wx, wz] of [[-0.9, 1.02], [0.9, 1.02], [-0.9, -1.02], [0.9, -1.02]]) {
      const wheel = addCyl(cg, 0.36, 0.36, 0.24, 16, wheelMat, wx, 0.36, wz, ink);
      wheel.rotation.z = Math.PI / 2;
      const hub = addCyl(cg, 0.19, 0.19, 0.26, 12, chromeMat, wx, 0.36, wz, null);
      hub.rotation.z = Math.PI / 2;
    }
    // Warm glowing round headlights & ruby taillights
    for (const hx of [-0.56, 0.56]) {
      addSphere(cg, 0.15, headlightMat, hx, 0.65, 1.64, ink);
      addSphere(cg, 0.12, taillightMat, hx, 0.64, -1.64, null);
    }
    return cg;
  };

  return {
    addCastShadow,
    addBuildingCastShadow,
    updateSunShadows,
    addStorybookBuildingBody,
    addRoundedSidewalkApron,
    addStonePlinth,
    addDetailedWindow,
    addDetailedDoor,
    addGableRoof,
    addVerandaRailing,
    addBuntingStrand,
    addPalmTree,
    addPicketFence,
    addDetailedCar,
    shadowGeo,
    shadowMat,
  };
}
