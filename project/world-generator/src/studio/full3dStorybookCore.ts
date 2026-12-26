import * as THREE from 'three';
import {TimeOfDayId} from './timeOfDay';
import {StageLightsSettings} from './stageLights';
import {
  MAX_SHADER_POINT_LAMPS,
  PracticalLampSpec,
  computeDirectionalShadowTransform,
  computeSunLightingProfile,
  packShaderPointLamps,
} from './realisticLighting';
import {
  classifyBingBoxStyle,
  createArchedPanelGeometry,
  createOrganicLeafBladeGeometry,
  createPlumpCushionGeometry,
  createSoftBevelBoxGeometry,
  createTurnedLatheGeometry,
} from './bingOrganicGeometry';

export interface Full3DRoomBounds {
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

export type Full3DVisualStyle = 'bluey' | 'bing';

export interface Full3DRoomHandle {
  group: THREE.Group;
  bounds: Full3DRoomBounds;
  updateTimeOfDay: (todId: TimeOfDayId) => void;
  setVisualStyle?: (style: Full3DVisualStyle) => void;
  updateStageLights?: (
    stageLights: StageLightsSettings | null,
    focusPos?: [number, number, number],
    stageLightAnchor?: [number, number, number],
  ) => void;
  setFloorY: (floorY: number) => void;
  dispose: () => void;
  portalHitMeshes?: THREE.Object3D[];
}

export interface CanvasLike {
  width: number;
  height: number;
  getContext: (type: '2d') => CanvasRenderingContext2D | null;
}

export function createProceduralCanvas(width: number, height: number): CanvasLike | null {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  return null;
}

export function makeCanvasTexture(
  canvas: CanvasLike | null,
  opts: {
    srgb: boolean;
    repeatX?: number;
    repeatY?: number;
    anisotropy?: number;
  },
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(
    (canvas ?? {width: 4, height: 4}) as unknown as HTMLCanvasElement,
  );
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
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const S = 128;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Rich warm umber-taupe soft contact shadow with defined core so furniture & characters sit firmly grounded!
    const grad = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
    grad.addColorStop(0, 'rgba(56, 36, 20, 0.76)');
    grad.addColorStop(0.45, 'rgba(56, 36, 20, 0.48)');
    grad.addColorStop(0.78, 'rgba(56, 36, 20, 0.16)');
    grad.addColorStop(1, 'rgba(56, 36, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
  }
  return makeCanvasTexture(canvas, {srgb: true});
}

export function createWindowGlassSheenTexture(
  anisotropy: number,
  tintCss = 'rgba(210, 240, 252, 0.24)',
): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = tintCss;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.moveTo(W * 0.14, 0);
    ctx.lineTo(W * 0.32, 0);
    ctx.lineTo(0, H * 0.56);
    ctx.lineTo(0, H * 0.34);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(W * 0.42, 0);
    ctx.lineTo(W * 0.52, 0);
    ctx.lineTo(0, H * 0.84);
    ctx.lineTo(0, H * 0.68);
    ctx.closePath();
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

export function paintSkyDomeCanvas(canvas: CanvasLike | null, todId: TimeOfDayId): void {
  const ctx = canvas?.getContext('2d');
  if (!ctx || !canvas) return;
  const W = canvas.width;
  const H = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, 0, H);

  if (todId === 'night') {
    grad.addColorStop(0.0, '#182448');
    grad.addColorStop(0.32, '#273b6a');
    grad.addColorStop(0.55, '#3b5185');
    grad.addColorStop(0.74, '#293c58');
    grad.addColorStop(1.0, '#1e2c44');
  } else if (todId === 'afternoon') {
    grad.addColorStop(0.0, '#8cc0ea');
    grad.addColorStop(0.28, '#f6c89d');
    grad.addColorStop(0.52, '#fde0b6');
    grad.addColorStop(0.7, '#d0e2a8');
    grad.addColorStop(1.0, '#a8cc8a');
  } else if (todId === 'noon') {
    grad.addColorStop(0.0, '#46a4f8');
    grad.addColorStop(0.32, '#6abaff');
    grad.addColorStop(0.44, '#9ad4ff');
    grad.addColorStop(0.52, '#d4efff');
    grad.addColorStop(0.59, '#b4ce78');
    grad.addColorStop(1.0, '#90b46c');
  } else {
    // Crisp Bluey Brisbane morning sky matching Town 3D exterior!
    grad.addColorStop(0.0, '#58aef8');
    grad.addColorStop(0.32, '#78c4ff');
    grad.addColorStop(0.44, '#a6daff');
    grad.addColorStop(0.52, '#daf2ff');
    grad.addColorStop(0.59, '#bbd47c');
    grad.addColorStop(1.0, '#96ba6e');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (todId !== 'night') {
    const cloudColor =
      todId === 'afternoon' ? 'rgba(255, 240, 222, 0.90)' : 'rgba(255, 255, 255, 0.95)';
    ctx.fillStyle = cloudColor;
    const clouds = [
      {x: W * 0.12, y: H * 0.42, s: 1.25},
      {x: W * 0.27, y: H * 0.46, s: 1.05},
      {x: W * 0.44, y: H * 0.39, s: 1.32},
      {x: W * 0.62, y: H * 0.45, s: 1.1},
      {x: W * 0.78, y: H * 0.40, s: 1.28},
      {x: W * 0.92, y: H * 0.46, s: 1.0},
    ];
    for (const c of clouds) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 28 * c.s, 0, Math.PI * 2);
      ctx.arc(c.x + 26 * c.s, c.y + 5 * c.s, 23 * c.s, 0, Math.PI * 2);
      ctx.arc(c.x - 26 * c.s, c.y + 7 * c.s, 21 * c.s, 0, Math.PI * 2);
      ctx.arc(c.x + 6 * c.s, c.y - 11 * c.s, 21 * c.s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (todId === 'night') {
    const rand = mulberry32(3141);
    ctx.fillStyle = '#fff5cc';
    for (let i = 0; i < 130; i++) {
      const sx = rand() * W;
      const sy = rand() * H * 0.42;
      const sr = 1 + rand() * 2.1;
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

export interface SharedStorybookTodUniforms {
  uTodTint: {value: THREE.Color};
  uTodWarmLamp: {value: number};
  uSunPoolStrength: {value: number};
  uLampWorldPos: {value: THREE.Vector3};
  uSunPoolBounds: {value: THREE.Vector4};
  uAerialColor: {value: THREE.Color};
  uAerialParams: {value: THREE.Vector3};
  uBingMode?: {value: number};
  uFloorY?: {value: number};
  uDynSunDir?: {value: THREE.Vector3};
  uSunColor?: {value: THREE.Color};
  uPointLampPos?: {value: THREE.Vector4[]};
  uPointLampCol?: {value: THREE.Vector4[]};
}

function createEmptyLampUniformArray(fillPos: boolean): THREE.Vector4[] {
  const arr: THREE.Vector4[] = [];
  for (let i = 0; i < MAX_SHADER_POINT_LAMPS; i++) {
    arr.push(fillPos ? new THREE.Vector4(0, 3, 0, 1) : new THREE.Vector4(1, 0.85, 0.6, 0));
  }
  return arr;
}

/**
 * Shared Bluey-style 2.5D-matched cel shader (`toneMapped: false`).
 * Matches the exact flat pastel fills, gentle warm gouache shading, sunlit floor light pool,
 * atmospheric aerial depth, and Time-of-Day atmosphere of Halo Stage's illustrations.
 */
export function createStorybook3DMaterial(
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
    sunDir?: [number, number, number];
    inkRim?: number;
    skipAerialHaze?: boolean;
    surfaceType?: 'matte' | 'fabric' | 'satin' | 'metal';
  },
): THREE.ShaderMaterial {
  const surfaceTypeCode =
    opts.surfaceType === 'fabric'
      ? 1.0
      : opts.surfaceType === 'satin'
        ? 2.0
        : opts.surfaceType === 'metal'
          ? 3.0
          : 0.0;
  const map = opts.map ?? null;
  const repeat = map ? map.repeat.clone() : new THREE.Vector2(1, 1);
  const opacity = opts.opacity ?? 1.0;
  const sd = opts.sunDir ?? [-0.62, 0.72, -0.3];
  const flatVal = opts.flatness ?? 0.78;
  const emissiveVal = opts.emissiveBoost ?? 0;
  const defaultInkRim =
    emissiveVal >= 0.1
      ? 0.0
      : opts.isOutdoor
        ? flatVal < 0.62
          ? 0.42
          : 0.0
        : flatVal < 0.86
          ? 0.24
          : 0.0;

  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: {value: new THREE.Color(opts.colorHex)},
      uShadowTint: {value: new THREE.Color(opts.shadowTintHex ?? 0xe8c4a4)},
      uMap: {value: map},
      uHasMap: {value: map ? 1.0 : 0.0},
      uRepeat: {value: repeat},
      uSunDir: {value: new THREE.Vector3(sd[0], sd[1], sd[2]).normalize()},
      uFlatness: {value: opts.flatness ?? 0.78},
      uSunPool: {value: opts.sunPool ? 1.0 : 0.0},
      uEmissiveBoost: {value: opts.emissiveBoost ?? 0.0},
      uIsOutdoor: {value: opts.isOutdoor ? 1.0 : 0.0},
      uInkRim: {value: opts.inkRim ?? defaultInkRim},
      uSkipAerial: {value: opts.skipAerialHaze ? 1.0 : 0.0},
      uOpacity: {value: opacity},
      uTodTint: sharedTod.uTodTint,
      uTodWarmLamp: sharedTod.uTodWarmLamp,
      uSunPoolStrength: sharedTod.uSunPoolStrength,
      uLampWorldPos: sharedTod.uLampWorldPos,
      uSunPoolBounds: sharedTod.uSunPoolBounds,
      uAerialColor: sharedTod.uAerialColor,
      uAerialParams: sharedTod.uAerialParams,
      uBingMode: sharedTod.uBingMode ?? {value: 0.0},
      uFloorY: sharedTod.uFloorY ?? {value: 0.0},
      uSurfaceType: {value: surfaceTypeCode},
      uDynSunDir: sharedTod.uDynSunDir ?? {value: new THREE.Vector3(sd[0], sd[1], sd[2]).normalize()},
      uSunColor: sharedTod.uSunColor ?? {value: new THREE.Color(0xfff0d4)},
      uPointLampPos: sharedTod.uPointLampPos ?? {value: createEmptyLampUniformArray(true)},
      uPointLampCol: sharedTod.uPointLampCol ?? {value: createEmptyLampUniformArray(false)},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      #ifdef USE_INSTANCING_COLOR
        varying vec3 vInstanceColor;
      #endif

      void main() {
        vUv = uv;
        vec4 localPos = vec4(position, 1.0);
        vec3 localNormal = normal;
        #ifdef USE_INSTANCING
          localPos = instanceMatrix * localPos;
          localNormal = mat3(instanceMatrix) * localNormal;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vInstanceColor = instanceColor;
        #endif
        vec4 wp = modelMatrix * localPos;
        vWorldPos = wp.xyz;
        vec3 viewN = normalize(normalMatrix * localNormal);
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
      uniform float uSkipAerial;
      uniform float uOpacity;
      uniform vec3 uTodTint;
      uniform float uTodWarmLamp;
      uniform float uSunPoolStrength;
      uniform vec3 uLampWorldPos;
      uniform vec4 uSunPoolBounds;
      uniform vec3 uAerialColor;
      uniform vec3 uAerialParams;
      uniform float uBingMode;
      uniform float uFloorY;
      uniform float uSurfaceType;
      uniform vec3 uDynSunDir;
      uniform vec3 uSunColor;
      uniform vec4 uPointLampPos[${MAX_SHADER_POINT_LAMPS}];
      uniform vec4 uPointLampCol[${MAX_SHADER_POINT_LAMPS}];

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      #ifdef USE_INSTANCING_COLOR
        varying vec3 vInstanceColor;
      #endif

      // Procedural Bluey-style hand-painted gouache wash & tactile surface micro-relief (triplanar world-space, zero UV seams!)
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

      // Fast analytical micro-relief normal perturbation (zero hash loops — 15x faster on GPU & CPU WebGL!)
      vec3 plasterRelief(vec3 p) {
        vec3 q = p;
        float w1 = sin(q.x * 1.13 + sin(q.z * 0.77 + q.y * 0.51));
        float w2 = cos(q.y * 1.29 + sin(q.x * 0.83 - q.z * 0.61));
        float w3 = sin(q.z * 1.07 + cos(q.y * 0.73 + q.x * 0.59));
        return vec3(w1, w2, w3);
      }

      void main() {
        vec3 col = uBaseColor;
        #ifdef USE_INSTANCING_COLOR
          col *= vInstanceColor;
        #endif
        if (uHasMap > 0.5) {
          col *= texture2D(uMap, vUv * uRepeat).rgb;
        }

        vec3 n = normalize(vWorldNormal);
        vec3 bn = n;
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float camDist = length(cameraPosition - vWorldPos);
        vec3 activeSunDir = normalize(uDynSunDir);
        vec3 shaded;
        float specExponent = 18.0;
        float specAmp = 0.14;

        if (uBingMode > 0.5) {
          // =====================================================================
          // RICH VELVETY KIDS-3D CGI SHADING (Hop Hop Style: Deep Rich Colors, Zero Glare!)
          // - Deepens overly pale pastel albedo (gamma 1.22) + boosts clean chroma saturation
          //   so colors feel rich, juicy, and comfortable on the eyes (never glaring neon!)
          // - Rich clean self-saturated shadows + grounded AO for lush 3D sculptural depth
          // - Soft toy-satin specular sheen + subtle airy rim highlight
          // =====================================================================
          float bingGamma = uIsOutdoor > 0.5 ? 1.24 : 1.32;
          vec3 bingCol = pow(max(col, vec3(0.0001)), vec3(bingGamma));
          float colLuma = dot(bingCol, vec3(0.299, 0.587, 0.114));
          vec3 chromaVec = bingCol - vec3(colLuma);
          float chromaLen = length(chromaVec);
          // Protect clean whites/neutrals while enriching pastels & midtones into juicy deep storybook hues
          float colorMask = smoothstep(0.015, 0.09, chromaLen);
          float satScale = mix(1.0, mix(1.62, 1.28, smoothstep(0.10, 0.54, chromaLen)), colorMask);
          bingCol = clamp(vec3(colLuma) + chromaVec * satScale, 0.0, 1.0);
          // Ground very bright whites/tiles so porcelain & floors stay crisp, cozy, and readable (zero glare!)
          float whiteGuard = smoothstep(0.66, 0.94, colLuma) * (1.0 - colorMask * 0.68);
          bingCol = mix(bingCol, bingCol * (uIsOutdoor > 0.5 ? 0.88 : 0.82), whiteGuard);

          float reliefFade = 1.0 - smoothstep(16.0, 42.0, camDist);
          float nonEmissive = 1.0 - clamp(uEmissiveBoost, 0.0, 0.92);

          if (uSurfaceType > 0.5 && uSurfaceType < 1.5) {
            // 1. Plush velvety fabric / soft toy felt micro-weave
            vec3 weaveP = vWorldPos * 48.0;
            float warp = sin(weaveP.x + weaveP.z * 0.45) * cos(weaveP.y * 1.15);
            float weft = cos(weaveP.z * 1.15 - weaveP.x * 0.4) * sin(weaveP.y * 0.95);
            vec3 slubWave = plasterRelief(vWorldPos * 12.0);
            float threadTex = (warp * 0.5 + weft * 0.5);
            vec3 tangentPerturb = (vec3(warp * 0.068, weft * 0.058, (warp - weft) * 0.068) + slubWave * 0.032) * reliefFade;
            bn = normalize(n + tangentPerturb * nonEmissive);
            bingCol = clamp(bingCol * (1.0 + (threadTex * 0.042 + slubWave.x * 0.020) * nonEmissive), 0.0, 1.0);
            specExponent = 14.0;
            specAmp = 0.10;
          } else if (uSurfaceType > 1.5 && uSurfaceType < 2.5) {
            // 2. Smooth satin painted wood / rich caramel timber
            float warpFlow = sin(vWorldPos.x * 2.6 + vWorldPos.z * 1.9) * 2.2;
            float grainWave = sin(vWorldPos.z * 20.0 + warpFlow + vWorldPos.y * 9.0);
            float fineFiber = cos(vWorldPos.z * 48.0 - warpFlow * 0.5 + vWorldPos.x * 4.0);
            vec3 woodPerturb = vec3(fineFiber * 0.014, grainWave * 0.024, (grainWave * 0.040 + fineFiber * 0.016));
            bn = normalize(n + woodPerturb * reliefFade * nonEmissive);
            bingCol = clamp(bingCol * (1.0 + (grainWave * 0.024 + fineFiber * 0.012) * nonEmissive), 0.0, 1.0);
            specExponent = 24.0;
            specAmp = 0.30;
          } else if (uSurfaceType > 2.5) {
            // 3. Polished brass / shiny toy metal
            vec3 brush = plasterRelief(vWorldPos * vec3(22.0, 54.0, 22.0));
            bn = normalize(n + brush * 0.036 * reliefFade * nonEmissive);
            bingCol = clamp(bingCol * (1.0 + brush.y * 0.028 * nonEmissive), 0.0, 1.0);
            specExponent = 42.0;
            specAmp = 0.48;
          } else {
            // 0. Smooth toy-matte / soft satin clay / painted plaster & foliage
            float pScale = uIsOutdoor > 0.5 ? 4.2 : 7.8;
            vec3 fineTrowel = plasterRelief(vWorldPos * pScale);
            vec3 broadTrowel = plasterRelief(vWorldPos * (pScale * 0.30));
            bn = normalize(n + (fineTrowel * 0.036 + broadTrowel * 0.026) * reliefFade * nonEmissive);
            float toneVar = (broadTrowel.x * 0.020 + fineTrowel.y * 0.012);
            bingCol = clamp(bingCol * (1.0 + toneVar * nonEmissive), 0.0, 1.0);
            specExponent = 22.0;
            specAmp = 0.20;
          }

          // Grounded daylight sculpting with rich self-saturated shadows (plush 3D depth, zero washed-out glare!)
          float bNdl = dot(bn, activeSunDir);
          float halfLambert = bNdl * 0.5 + 0.5;
          float keyWrap = mix(pow(halfLambert, 1.38), smoothstep(-0.28, 0.80, bNdl), 0.60);
          vec3 fillDir = normalize(vec3(-activeSunDir.x * 0.82, 0.48, -activeSunDir.z * 0.50 + 0.36));
          float fillWrap = clamp(dot(bn, fillDir) * 0.5 + 0.5, 0.0, 1.0);
          float topSky = smoothstep(-0.05, 0.92, bn.y);
          float underMask = smoothstep(0.20, -0.72, bn.y);

          float depthStrength = uFlatness > 0.95
            ? 0.56
            : mix(0.76, 0.94, clamp((1.0 - uFlatness) * 2.6, 0.0, 1.0));

          // Self-saturated deeper shadow: lime->deep emerald, pink->rich berry, yellow->warm honey-gold!
          vec3 selfSatShadow = pow(max(bingCol, vec3(0.001)), vec3(1.42));
          vec3 cleanShadowTint = uIsOutdoor > 0.5
            ? vec3(0.56, 0.64, 0.78)
            : vec3(0.62, 0.60, 0.72);
          vec3 bingShadowCol = mix(bingCol * cleanShadowTint, selfSatShadow * mix(vec3(0.72, 0.76, 0.86), uShadowTint, 0.28), 0.72);
          vec3 bingLitCol = bingCol * mix(vec3(0.98, 0.98, 0.96), uSunColor * 1.01, 0.34);
          shaded = mix(bingShadowCol, bingLitCol, mix(1.0, keyWrap, depthStrength));

          // Controlled bounce light & gentle top-sky sculpting (never adds blinding glare!)
          float floorBounceMask = smoothstep(0.38, -0.72, bn.y) * (uIsOutdoor > 0.5 ? 0.22 : 0.36);
          shaded += bingCol * (uIsOutdoor > 0.5 ? vec3(0.07, 0.10, 0.04) : vec3(0.07, 0.06, 0.05)) * floorBounceMask * depthStrength;
          vec3 fillCol = uIsOutdoor > 0.5 ? vec3(0.07, 0.11, 0.16) : vec3(0.07, 0.08, 0.10);
          shaded += bingCol * fillCol * fillWrap * (1.0 - keyWrap) * depthStrength * 0.38;
          shaded = mix(shaded, shaded * vec3(1.025, 1.03, 1.015), topSky * depthStrength * 0.24);

          // Rich grounded underside contact shadow (never grey, keeps deep saturated color!)
          vec3 underSat = pow(max(shaded, vec3(0.001)), vec3(1.28)) * vec3(0.64, 0.64, 0.72);
          shaded = mix(shaded, underSat, underMask * depthStrength * 0.64);

          // Grounded Architectural & Contact AO so furniture & corners feel cozy and dimensional
          float verticalSurf = 1.0 - abs(bn.y);
          float relY = max(0.0, vWorldPos.y - uFloorY);
          if (uIsOutdoor > 0.5) {
            float extBaseAo = 1.0 - smoothstep(0.0, 1.35, relY);
            shaded *= 1.0 - extBaseAo * verticalSurf * 0.24;
          } else {
            float storyH = 4.6;
            float localStoryY = mod(relY, storyH);
            float floorContactAo = 1.0 - smoothstep(0.0, 0.58, localStoryY);
            float ceilingCoveAo = smoothstep(3.04, 4.18, localStoryY);
            shaded *= 1.0 - floorContactAo * verticalSurf * 0.28;
            shaded *= 1.0 - ceilingCoveAo * verticalSurf * 0.20;
            float cornerProxX = exp(-abs(mod(vWorldPos.x + 5.0, 10.0) - 5.0) * 1.15);
            float cornerProxZ = exp(-abs(mod(vWorldPos.z + 5.0, 10.0) - 5.0) * 1.15);
            float wallCornerAo = clamp(cornerProxX * cornerProxZ, 0.0, 1.0);
            shaded *= 1.0 - wallCornerAo * verticalSurf * 0.20;
          }

          // Subtle Toy-Satin Specular & Soft Rim Highlight (gives Hop Hop glossy-soft pop without white wash!)
          float ndv = clamp(dot(bn, viewDir), 0.0, 1.0);
          vec3 halfVec = normalize(activeSunDir + viewDir);
          float specDot = clamp(dot(bn, halfVec), 0.0, 1.0);
          float safeSpec = max(specDot, 0.0001);
          vec3 freshHighlightCol = mix(vec3(0.98, 0.98, 0.95), uSunColor, 0.30);

          if (uSurfaceType > 0.5 && uSurfaceType < 1.5) {
            float fabricFresnel = pow(max(1.0 - ndv, 0.0001), 2.1);
            float sheenLight = smoothstep(-0.34, 0.74, bNdl) * 0.65 + 0.35;
            vec3 velvetTint = mix(bingCol * 0.65 + vec3(0.32), freshHighlightCol, 0.42);
            shaded += velvetTint * fabricFresnel * sheenLight * 0.17 * nonEmissive;
            float plushSpec = specDot > 0.001 ? pow(safeSpec, 16.0) * 0.09 : 0.0;
            shaded += freshHighlightCol * plushSpec * nonEmissive;
          } else if (uSurfaceType > 1.5 && uSurfaceType < 2.5) {
            float satinSpec = specDot > 0.001 ? pow(safeSpec, 24.0) * 0.28 : 0.0;
            float woodFresnel = pow(max(1.0 - ndv, 0.0001), 2.7) * smoothstep(-0.16, 0.74, bNdl) * 0.14;
            shaded += freshHighlightCol * (satinSpec + woodFresnel) * nonEmissive;
          } else if (uSurfaceType > 2.5) {
            float metalSpec = specDot > 0.001 ? pow(safeSpec, 38.0) * 0.46 : 0.0;
            float metalFresnel = pow(max(1.0 - ndv, 0.0001), 2.4) * 0.16;
            shaded += freshHighlightCol * (metalSpec + metalFresnel);
          } else {
            float fresnel = pow(max(1.0 - ndv, 0.0001), 2.6);
            float sheenLight = smoothstep(-0.26, 0.76, bNdl) * 0.68 + 0.32;
            shaded += mix(bingCol * 0.62 + vec3(0.30), freshHighlightCol, 0.45) * fresnel * sheenLight * (uIsOutdoor > 0.5 ? 0.11 : 0.09) * nonEmissive;
            float gloss = clamp(1.0 - uFlatness * 0.68, 0.18, 0.64) * nonEmissive;
            float toySatin = specDot > 0.001 ? pow(safeSpec, mix(16.0, 26.0, gloss)) * gloss * 0.22 : 0.0;
            shaded += freshHighlightCol * toySatin;
          }
        } else {
          // Authentic Bluey storybook gouache brushstrokes + cold-press watercolor paper grain
          float brushScale = uIsOutdoor > 0.5 ? 0.82 : 1.85;
          vec3 strokeCoord = vWorldPos * vec3(brushScale * 0.68, brushScale * 1.28, brushScale * 0.68);
          float gouacheWash = vnoise3(strokeCoord) * 0.62 + vnoise3(strokeCoord * 2.45 + vec3(4.1, 1.7, 2.9)) * 0.38;
          float paperGrain = vnoise3(vWorldPos * (uIsOutdoor > 0.5 ? 4.8 : 11.5)) - 0.5;
          float texStrength = (uHasMap > 0.5 ? (uIsOutdoor > 0.5 ? 0.74 : 0.52) : 1.0) * (1.0 - clamp(uEmissiveBoost, 0.0, 0.85));
          vec3 warmDab = uIsOutdoor > 0.5 ? vec3(1.062, 1.036, 0.974) : vec3(1.052, 1.032, 0.978);
          vec3 coolDab = uIsOutdoor > 0.5 ? vec3(0.936, 0.958, 1.028) : vec3(0.942, 0.960, 1.026);
          vec3 paintShift = mix(coolDab, warmDab, smoothstep(0.24, 0.76, gouacheWash));
          col *= mix(vec3(1.0), paintShift, (uIsOutdoor > 0.5 ? 0.92 : 0.88) * texStrength);
          col += col * (paperGrain * (uIsOutdoor > 0.5 ? 0.068 : 0.056) * texStrength);

          vec3 blueySun = normalize(mix(uSunDir, activeSunDir, 0.5));
          float ndl = dot(n, blueySun);
          if (uIsOutdoor > 0.5) {
            float shadeStrength = clamp(1.0 - uFlatness, 0.0, 1.0);
            float brushWobble = (gouacheWash - 0.5) * 0.11;
            float keyBand = smoothstep(-0.07, 0.07, ndl + brushWobble);
            float warmSunBand = smoothstep(0.32, 0.48, ndl + brushWobble * 0.7);

            vec3 coolShadowBias = mix(uShadowTint * 0.80, vec3(0.54, 0.60, 0.82), 0.20);
            vec3 shadowCol = col * coolShadowBias;
            shaded = mix(shadowCol, col, mix(1.0, keyBand, shadeStrength));
            shaded += col * vec3(0.115, 0.098, 0.046) * warmSunBand * shadeStrength;

            float underMask = smoothstep(0.12, -0.58, n.y);
            shaded = mix(shaded, shaded * vec3(0.72, 0.76, 0.88), underMask * shadeStrength * 0.78);
            float skyLift = smoothstep(0.38, 0.95, n.y);
            shaded = mix(shaded, shaded * vec3(1.055, 1.042, 1.006) + vec3(0.02, 0.018, 0.01), skyLift * shadeStrength * 0.36);

            float verticalWall = 1.0 - abs(n.y);
            float baseAo = 1.0 - smoothstep(-0.04, 1.15, vWorldPos.y);
            shaded *= 1.0 - baseAo * verticalWall * shadeStrength * 0.30;

            float ndv = clamp(dot(n, viewDir), 0.0, 1.0);
            float fresnel = pow(max(1.0 - ndv, 0.0001), 2.6);
            float rimMask = fresnel * smoothstep(0.05, 0.55, ndl) * shadeStrength;
            shaded += vec3(0.24, 0.21, 0.13) * rimMask * 0.58;

            if (uInkRim > 0.01) {
              float contourBand = smoothstep(0.68, 0.86, 1.0 - ndv);
              float nearFade = 1.0 - smoothstep(26.0, 68.0, camDist);
              vec3 inkTint = col * vec3(0.46, 0.38, 0.36);
              shaded = mix(shaded, inkTint, contourBand * nearFade * uInkRim);
            }
          } else {
            float rawStrength = clamp((1.0 - uFlatness) * 3.1, 0.0, 1.0);
            float shadeStrength = uFlatness > 0.94 ? 0.22 : mix(0.46, 0.86, rawStrength);
            float brushWobble = (gouacheWash - 0.5) * 0.095;
            float keyBand = smoothstep(-0.08, 0.08, ndl + brushWobble);
            float warmSpecBand = smoothstep(0.32, 0.49, ndl + brushWobble * 0.7);

            vec3 coolInteriorShadow = mix(uShadowTint * 0.78, vec3(0.54, 0.60, 0.84), 0.24);
            vec3 shadowCol = col * coolInteriorShadow;
            shaded = mix(shadowCol, col, mix(1.0, keyBand, shadeStrength));
            shaded += col * vec3(0.105, 0.088, 0.044) * warmSpecBand * shadeStrength;

            float underMask = smoothstep(0.14, -0.66, n.y);
            shaded = mix(shaded, shaded * vec3(0.74, 0.78, 0.89), underMask * shadeStrength * 0.74);
            float topLift = smoothstep(0.40, 0.95, n.y);
            shaded = mix(shaded, shaded * vec3(1.055, 1.042, 1.005) + vec3(0.022, 0.018, 0.01), topLift * shadeStrength * 0.42);

            float verticalSurf = 1.0 - abs(n.y);
            float baseAo = 1.0 - smoothstep(-0.85, 0.48, vWorldPos.y);
            shaded *= 1.0 - baseAo * verticalSurf * shadeStrength * 0.24;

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
        }

        // Angled Sunlit Window Floor Light Pool WITH Realistic Window-Mullion Shadow Gobo!
        if (uSunPool > 0.5 && uSunPoolStrength > 0.01) {
          float skewX = vWorldPos.x - (vWorldPos.z - uSunPoolBounds.z) * clamp(-activeSunDir.x * 0.48, -0.52, 0.52);
          float inX = smoothstep(uSunPoolBounds.x - 0.24, uSunPoolBounds.x + 0.28, skewX)
                    * (1.0 - smoothstep(uSunPoolBounds.y - 0.28, uSunPoolBounds.y + 0.34, skewX));
          float inZ = smoothstep(uSunPoolBounds.z - 0.24, uSunPoolBounds.z + 0.28, vWorldPos.z)
                    * (1.0 - smoothstep(uSunPoolBounds.w - 0.32, uSunPoolBounds.w + 0.38, vWorldPos.z));
          float rawPool = inX * inZ;
          // Crisp yet soft-penumbra window mullion crossbars inside the projected sunlight patch
          float uWin = (skewX - uSunPoolBounds.x) / max(0.2, uSunPoolBounds.y - uSunPoolBounds.x);
          float vWin = (vWorldPos.z - uSunPoolBounds.z) / max(0.2, uSunPoolBounds.w - uSunPoolBounds.z);
          float barV1 = smoothstep(0.022, 0.056, abs(uWin - 0.33));
          float barV2 = smoothstep(0.022, 0.056, abs(uWin - 0.67));
          float barH = smoothstep(0.024, 0.062, abs(vWin - 0.50));
          float mullionMask = mix(1.0, barV1 * barV2 * barH, uBingMode > 0.5 ? 0.86 : 0.45);
          float pool = rawPool * mullionMask * uSunPoolStrength;
          if (uBingMode > 0.5) {
            // Subtle room-shade depth outside the sunlit window panes so the golden window patch pops naturally!
            float shadeOutside = (1.0 - pool) * uSunPoolStrength;
            shaded *= mix(vec3(1.0), vec3(0.84, 0.82, 0.84), shadeOutside * 0.55);
          }
          vec3 sunGlow = uBingMode > 0.5
            ? shaded * (vec3(1.12, 1.08, 0.98) * mix(vec3(1.0), uSunColor, 0.42)) + uSunColor * 0.055
            : shaded * vec3(1.09, 1.06, 0.95) + vec3(0.08, 0.064, 0.018);
          shaded = mix(shaded, sunGlow, clamp(pool * (uBingMode > 0.5 ? 0.72 : 0.66), 0.0, 0.86));
        }

        vec3 lit = shaded * uTodTint;

        // Legacy fallback single room lamp glow (blends smoothly with multi-lamp system)
        if (uIsOutdoor < 0.5 && uTodWarmLamp > 0.001) {
          float dist = length(vWorldPos - uLampWorldPos);
          float falloff = exp(-dist * 0.22) * uTodWarmLamp * 0.52;
          lit += shaded * vec3(1.05, 0.80, 0.48) * falloff;
        }

        // Real 3D Multi-Lamp Illumination (user StageLights Lampu 1..4 + practical floor lamps, fireplace, pendants & streetlamps!)
        vec3 lampAccum = vec3(0.0);
        float nonEmissiveLamp = 1.0 - clamp(uEmissiveBoost, 0.0, 0.95);
        for (int i = 0; i < ${MAX_SHADER_POINT_LAMPS}; i++) {
          vec4 lp = uPointLampPos[i];
          vec4 lc = uPointLampCol[i];
          if (lc.w > 0.005) {
            vec3 toLamp = lp.xyz - vWorldPos;
            float dist = length(toLamp);
            float range = max(lp.w, 0.5);
            if (dist < range) {
              vec3 lDir = toLamp / max(dist, 0.001);
              float normD = clamp(1.0 - dist / range, 0.0, 1.0);
              float atten = normD * normD * (0.45 + 0.55 * normD);
              float lNdl = max(dot(bn, lDir), 0.0);
              float wrapDiff = lNdl * 0.78 + 0.22;
              // Soft physical warm bounce + crisp lamp specular catch on satin wood/brass/ceramics
              vec3 lHalf = normalize(lDir + viewDir);
              float lSpec = pow(max(dot(bn, lHalf), 0.0001), specExponent) * specAmp * lNdl;
              float lampBoost = uBingMode > 0.5 ? 0.44 : 0.78;
              lampAccum += (col * lc.rgb * wrapDiff * 0.62 + lc.rgb * (0.08 * wrapDiff + lSpec * 0.52)) * atten * lc.w * lampBoost * nonEmissiveLamp;
            }
          }
        }
        // Prevent practical lamps from overexposing already-lit daytime surfaces
        float baseLitLuma = dot(lit, vec3(0.299, 0.587, 0.114));
        float lampHeadroom = uBingMode > 0.5 ? (1.0 - smoothstep(0.58, 0.92, baseLitLuma) * 0.78) : 1.0;
        lit += lampAccum * lampHeadroom;

        if (uBingMode > 0.5) {
          // Comfortable Hop Hop-style exposure & rich chroma polish (zero glare, velvety saturation!)
          float postLuma = dot(lit, vec3(0.299, 0.587, 0.114));
          vec3 postChroma = lit - vec3(postLuma);
          float postMask = smoothstep(0.02, 0.12, length(postChroma));
          float postLumaScale = uIsOutdoor > 0.5 ? 0.94 : 0.89;
          lit = max(vec3(0.0), vec3(postLuma * postLumaScale) + postChroma * mix(1.0, 1.14, postMask));

          // Smooth highlight shoulder so whites & bright walls stay rich, soft, and easy on the eyes
          vec3 over = max(lit - vec3(0.72), vec3(0.0));
          lit = clamp(min(lit, vec3(0.72)) + over / (vec3(1.0) + over * 4.2), 0.0, 0.92);

          if (uIsOutdoor > 0.5 && uSkipAerial < 0.5) {
            float windowDepthHaze = smoothstep(52.0, 130.0, camDist) * 0.10;
            lit = mix(lit, mix(uAerialColor, vec3(0.45, 0.84, 1.0), 0.5), windowDepthHaze);
          }
        }

        if (uEmissiveBoost > 0.001) {
          lit = mix(lit, col * (1.0 + uEmissiveBoost * 0.42), clamp(uEmissiveBoost, 0.0, 1.0));
        }

        // Authentic Bluey Brisbane Atmospheric Aerial Perspective (ultra-crisp & minimal in Bing 3D for sunny clarity!)
        if (uIsOutdoor > 0.5 && uSkipAerial < 0.5 && uAerialParams.z > 0.001) {
          float distFactor = smoothstep(uAerialParams.x, uAerialParams.y, camDist);
          float heightSoften = 1.0 - smoothstep(0.0, 22.0, max(vWorldPos.y, 0.0)) * 0.24;
          float aerialMult = uBingMode > 0.5 ? 0.20 : 1.0;
          float haze = clamp(distFactor * distFactor * 0.55 + distFactor * 0.45, 0.0, 1.0) * uAerialParams.z * heightSoften * aerialMult;
          vec3 crispAerialCol = uBingMode > 0.5 ? mix(uAerialColor, vec3(0.44, 0.85, 1.0), 0.45) : uAerialColor;
          lit = mix(lit, crispAerialCol, haze);
        }

        gl_FragColor = vec4(lit, uOpacity);
        #include <colorspace_fragment>
      }
    `,
    side: opts.side ?? THREE.FrontSide,
    transparent: opacity < 0.99,
    depthWrite: opacity >= 0.99,
    // Push filled polygons slightly back in depth so storybook ink EdgesGeometry lines never Z-fight/flicker!
    polygonOffset: opacity >= 0.99,
    polygonOffsetFactor: 1.25,
    polygonOffsetUnits: 1.25,
    toneMapped: false,
  });
}

export interface Full3DRoomContext {
  root: THREE.Group;
  sharedTod: SharedStorybookTodUniforms;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  createCelMat: (opts: {
    colorHex: number;
    map?: THREE.Texture | null;
    shadowTintHex?: number;
    flatness?: number;
    sunPool?: boolean;
    emissiveBoost?: number;
    side?: THREE.Side;
    opacity?: number;
    isOutdoor?: boolean;
    sunDir?: [number, number, number];
    inkRim?: number;
    skipAerialHaze?: boolean;
    surfaceType?: 'matte' | 'fabric' | 'satin' | 'metal';
  }) => THREE.ShaderMaterial;
  createInkLineMat: (hex: number, opacity?: number) => THREE.LineBasicMaterial;
  addInkEdges: (
    mesh: THREE.Mesh,
    inkHex: number,
    thresholdAngle?: number,
    opacity?: number,
  ) => void;
  addBackSideOutline: (mesh: THREE.Mesh, inkHex: number, scale?: number) => void;
  addBox: (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex?: number | null,
  ) => THREE.Mesh;
  addCyl: (
    parent: THREE.Object3D,
    rTop: number,
    rBot: number,
    h: number,
    segs: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex?: number | null,
  ) => THREE.Mesh;
  addSphere: (
    parent: THREE.Object3D,
    r: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex?: number | null,
    scale?: [number, number, number],
  ) => THREE.Mesh;
  addCone: (
    parent: THREE.Object3D,
    r: number,
    h: number,
    radialSegs: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex?: number | null,
  ) => THREE.Mesh;
  addTorus: (
    parent: THREE.Object3D,
    r: number,
    tube: number,
    radialSegs: number,
    tubularSegs: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex?: number | null,
  ) => THREE.Mesh;
  addRoundedBox: (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    radius: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex?: number | null,
  ) => THREE.Mesh;
  addArchFrame: (
    parent: THREE.Object3D,
    innerW: number,
    straightH: number,
    frameThick: number,
    depth: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex?: number | null,
  ) => THREE.Mesh;
  addTubeCurve: (
    parent: THREE.Object3D,
    points: Array<[number, number, number]>,
    radius: number,
    mat: THREE.Material,
    tubularSegs?: number,
    radialSegs?: number,
    inkHex?: number | null,
  ) => THREE.Mesh;
  addLathe: (
    parent: THREE.Object3D,
    profile: Array<[number, number]>,
    segments: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex?: number | null,
  ) => THREE.Mesh;
  addOrganicMesh: (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    inkHex?: number | null,
  ) => THREE.Mesh;
  addPottedFoliage: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    scale: number,
    potMat: THREE.Material,
    leafMat: THREE.Material,
    flowerMat?: THREE.Material | null,
    inkHex?: number,
  ) => THREE.Group;
  addStorybookCottage: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    wallMat: THREE.Material,
    roofMat: THREE.Material,
    trimMat: THREE.Material,
    glowMat: THREE.Material,
    inkHex?: number,
  ) => THREE.Group;
  addSoftShadowDisc: (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rx: number,
    rz: number,
    yOffset?: number,
  ) => void;
  addDirectionalCastShadow: (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rx: number,
    rz: number,
    objectHeight?: number,
    yOffset?: number,
  ) => THREE.Mesh;
  addWindowSunbeamShaft: (
    parent: THREE.Object3D,
    opts: {
      x: number;
      y: number;
      z: number;
      width: number;
      height: number;
      length: number;
      dirX: number;
      dirY: number;
      dirZ: number;
      opacity?: number;
      colorHex?: number;
    },
  ) => THREE.Mesh;
  addLampGlowHalo: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
    colorHex?: number,
    dayOpacity?: number,
    nightOpacity?: number,
  ) => THREE.Mesh;
  registerPracticalLamp: (lamp: PracticalLampSpec) => void;
  registerEmissiveLampMat: (mat: THREE.ShaderMaterial, dayBoost: number, nightBoost: number) => void;
  buildSkyAndBackyard: (opts?: {
    seed?: number;
    fenceNorthZ?: number;
    fenceWestX?: number;
    hideFenceAndBushes?: boolean;
    treePositions?: Array<{x: number; z: number; scale: number; crownHex?: number}>;
  }) => void;
  createHandle: (bounds: Full3DRoomBounds) => Full3DRoomHandle;
}

/**
 * Creates a self-contained Full 3D storybook room builder context with automatic
 * geometry/material/texture disposal, warm ink linework, sky dome, and Time-of-Day updates.
 */
export function createFull3DRoomContext(
  roomName: string,
  floorY: number,
  sunPoolBounds: [number, number, number, number] = [-4.2, 0.2, -4.2, 1.4],
  lampOffset: [number, number, number] = [0, 3.0, 0],
): Full3DRoomContext {
  const root = new THREE.Group();
  root.name = roomName;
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

  const initSunProfile = computeSunLightingProfile('morning', false);
  const sharedTod: SharedStorybookTodUniforms = {
    uTodTint: {value: new THREE.Color(0xffffff)},
    uTodWarmLamp: {value: 0.0},
    uSunPoolStrength: {value: 1.0},
    uLampWorldPos: {
      value: new THREE.Vector3(lampOffset[0], floorY + lampOffset[1], lampOffset[2]),
    },
    uSunPoolBounds: {
      value: new THREE.Vector4(
        sunPoolBounds[0],
        sunPoolBounds[1],
        sunPoolBounds[2],
        sunPoolBounds[3],
      ),
    },
    uAerialColor: {value: new THREE.Color(0xbfe4ff)},
    uAerialParams: {value: new THREE.Vector3(44, 160, 0.0)},
    uBingMode: {value: 0.0},
    uFloorY: {value: floorY},
    uDynSunDir: {
      value: new THREE.Vector3(
        initSunProfile.sunDir[0],
        initSunProfile.sunDir[1],
        initSunProfile.sunDir[2],
      ).normalize(),
    },
    uSunColor: {
      value: new THREE.Color(
        initSunProfile.sunTintRgb[0],
        initSunProfile.sunTintRgb[1],
        initSunProfile.sunTintRgb[2],
      ),
    },
    uPointLampPos: {value: createEmptyLampUniformArray(true)},
    uPointLampCol: {value: createEmptyLampUniformArray(false)},
  };

  const outlineLineMats: Array<{mat: THREE.LineBasicMaterial; baseColor: THREE.Color}> = [];
  const backOutlineMats: Array<{mat: THREE.MeshBasicMaterial; baseColor: THREE.Color}> = [];
  const outlineObjects: THREE.Object3D[] = [];
  const lampEmissiveMats: Array<{
    mat: THREE.ShaderMaterial;
    dayBoost: number;
    nightBoost: number;
  }> = [];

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

  const createCelMat: Full3DRoomContext['createCelMat'] = (opts) =>
    trackMat(createStorybook3DMaterial(sharedTod, opts));

  const addInkEdges = (
    mesh: THREE.Mesh,
    inkHex: number,
    thresholdAngle = 28,
    opacity = 0.72,
  ) => {
    const edges = trackGeo(new THREE.EdgesGeometry(mesh.geometry, thresholdAngle));
    const line = new THREE.LineSegments(edges, createInkLineMat(inkHex, opacity));
    line.scale.setScalar(1.002);
    line.renderOrder = 1;
    line.userData.isStorybookOutline = true;
    outlineObjects.push(line);
    mesh.add(line);
  };

  const addBackSideOutline = (mesh: THREE.Mesh, inkHex: number, scale = 1.045) => {
    const baseColor = new THREE.Color(inkHex);
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: baseColor.clone(),
        side: THREE.BackSide,
        polygonOffset: true,
        polygonOffsetFactor: 2.0,
        polygonOffsetUnits: 2.0,
        toneMapped: false,
      }),
    );
    backOutlineMats.push({mat, baseColor});
    const shell = new THREE.Mesh(mesh.geometry, mat);
    shell.scale.setScalar(scale);
    shell.userData.isStorybookOutline = true;
    outlineObjects.push(shell);
    mesh.add(shell);
  };

  const readMatHints = (mat: THREE.Material) => {
    const uniforms = (mat as THREE.ShaderMaterial).uniforms;
    const surfaceType = typeof uniforms?.uSurfaceType?.value === 'number' ? uniforms.uSurfaceType.value : 0;
    const hasMap = Boolean(
      (typeof uniforms?.uHasMap?.value === 'number' && uniforms.uHasMap.value > 0.5) ||
        ('map' in mat && Boolean((mat as THREE.MeshStandardMaterial).map)),
    );
    const isGlass = Boolean(mat.transparent && mat.opacity < 0.96);
    return {surfaceType, hasMap, isGlass};
  };

  const addBox: Full3DRoomContext['addBox'] = (
    parent,
    w,
    h,
    d,
    mat,
    x,
    y,
    z,
    inkHex = 0x9c6036,
  ) => {
    // Universally classify boxes so structural walls/floors/frames/rugs stay flush & crisp while
    // furniture, cushions, tabletops, and legs across all 48+ locations automatically get organic Bing curves!
    const {surfaceType, hasMap, isGlass} = readMatHints(mat);
    const style = classifyBingBoxStyle({w, h, d, surfaceType, hasMap, isGlass});
    const minDim = Math.min(Math.abs(w), Math.abs(h), Math.abs(d));

    if (style === 'plump_cushion') {
      const geo = trackGeo(
        createPlumpCushionGeometry(w, h, d, {puff: 0.13, roundness: 2.5, segs: [6, 4, 4]}),
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (inkHex !== null && inkHex !== undefined) {
        addInkEdges(mesh, inkHex, 42, 0.48);
      }
      parent.add(mesh);
      return mesh;
    }

    if (style === 'turned_leg') {
      const geo = trackGeo(createTurnedLatheGeometry('taperLeg', Math.abs(h), Math.max(Math.abs(w), Math.abs(d)) * 0.54, 8));
      geo.translate(0, -Math.abs(h) * 0.5, 0);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (inkHex !== null && inkHex !== undefined) {
        addInkEdges(mesh, inkHex, 42, 0.52);
      }
      parent.add(mesh);
      return mesh;
    }

    if (style === 'rounded_tabletop') {
      const bevelR = Math.min(Math.abs(h) * 0.44, Math.min(Math.abs(w), Math.abs(d)) * 0.24, 0.065);
      const geo = trackGeo(
        createSoftBevelBoxGeometry(w, h, d, bevelR, {organicPuff: hasMap ? 0 : 0.028}),
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (inkHex !== null && inkHex !== undefined) {
        addInkEdges(mesh, inkHex, 36, 0.54);
      }
      parent.add(mesh);
      return mesh;
    }

    if (style === 'soft_furniture') {
      const bevelR = Math.min(minDim * 0.28, 0.135);
      const geo = trackGeo(
        createSoftBevelBoxGeometry(w, h, d, bevelR, {organicPuff: hasMap ? 0 : 0.042}),
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (inkHex !== null && inkHex !== undefined) {
        addInkEdges(mesh, inkHex, 36, 0.54);
      }
      parent.add(mesh);
      return mesh;
    }

    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    if (inkHex !== null && inkHex !== undefined) {
      addInkEdges(mesh, inkHex, 28, 0.7);
    }
    parent.add(mesh);
    return mesh;
  };

  const addCyl: Full3DRoomContext['addCyl'] = (
    parent,
    rTop,
    rBot,
    h,
    segs,
    mat,
    x,
    y,
    z,
    inkHex = 0x9c6036,
  ) => {
    // Keep intentional polygonal prisms (3..6 sides) crisp while smoothing round cylinders adaptively by radius
    const maxR = Math.max(Math.abs(rTop), Math.abs(rBot));
    const minSmooth = maxR < 0.08 ? 10 : maxR < 0.25 ? 12 : 16;
    const smoothSegs = segs <= 6 ? segs : Math.max(segs, minSmooth);
    const mesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rTop, rBot, h, smoothSegs)), mat);
    mesh.position.set(x, y, z);
    if (inkHex !== null && inkHex !== undefined) {
      addInkEdges(mesh, inkHex, 34, 0.62);
    }
    parent.add(mesh);
    return mesh;
  };

  const addSphere: Full3DRoomContext['addSphere'] = (
    parent,
    r,
    mat,
    x,
    y,
    z,
    inkHex = null,
    scale,
  ) => {
    const effR = scale ? r * Math.max(Math.abs(scale[0]), Math.abs(scale[1]), Math.abs(scale[2])) : r;
    const wSegs = effR < 0.14 ? 10 : effR < 0.38 ? 14 : 18;
    const hSegs = effR < 0.14 ? 7 : effR < 0.38 ? 10 : 12;
    const mesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, wSegs, hSegs)), mat);
    mesh.position.set(x, y, z);
    if (scale) {
      mesh.scale.set(scale[0], scale[1], scale[2]);
    }
    if (inkHex !== null && inkHex !== undefined) {
      addBackSideOutline(mesh, inkHex, 1.045);
    }
    parent.add(mesh);
    return mesh;
  };

  const addCone: Full3DRoomContext['addCone'] = (
    parent,
    r,
    h,
    radialSegs,
    mat,
    x,
    y,
    z,
    inkHex = null,
  ) => {
    // Keep intentional 4-sided pyramid roofs sharp while smoothing round cones adaptively
    const minSmooth = r < 0.16 ? 12 : 16;
    const smoothSegs = radialSegs <= 6 ? radialSegs : Math.max(radialSegs, minSmooth);
    const mesh = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r, h, smoothSegs)), mat);
    mesh.position.set(x, y, z);
    if (inkHex !== null && inkHex !== undefined) {
      addInkEdges(mesh, inkHex, 28, 0.56);
    }
    parent.add(mesh);
    return mesh;
  };

  const addTorus: Full3DRoomContext['addTorus'] = (
    parent,
    r,
    tube,
    radialSegs,
    tubularSegs,
    mat,
    x,
    y,
    z,
    inkHex = null,
  ) => {
    const rSeg = r < 0.25 ? Math.min(Math.max(radialSegs, 8), 10) : Math.max(radialSegs, 10);
    const tSeg = r < 0.25 ? Math.min(Math.max(tubularSegs, 16), 20) : Math.max(tubularSegs, 24);
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(r, tube, rSeg, tSeg)),
      mat,
    );
    mesh.position.set(x, y, z);
    if (inkHex !== null && inkHex !== undefined) {
      addBackSideOutline(mesh, inkHex, 1.045);
    }
    parent.add(mesh);
    return mesh;
  };

  const addRoundedBox: Full3DRoomContext['addRoundedBox'] = (
    parent,
    w,
    h,
    d,
    radius,
    mat,
    x,
    y,
    z,
    inkHex = 0x9c6036,
  ) => {
    const {surfaceType, hasMap, isGlass} = readMatHints(mat);
    const minDim = Math.min(Math.abs(w), Math.abs(h), Math.abs(d));
    const maxDim = Math.max(Math.abs(w), Math.abs(h), Math.abs(d));

    // Plush fabric volumes get genuinely domed cushion geometry on all 3 axes
    if (surfaceType === 1 && minDim >= 0.10 && maxDim <= 4.4 && Math.abs(h) >= 0.06 && !isGlass) {
      const geo = trackGeo(
        createPlumpCushionGeometry(w, h, d, {puff: 0.12, roundness: 2.55, segs: [6, 4, 4]}),
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (inkHex !== null && inkHex !== undefined) {
        addInkEdges(mesh, inkHex, 42, 0.48);
      }
      parent.add(mesh);
      return mesh;
    }

    // True 3D rounded-edge geometry across all 12 edges & 8 corners with crisp proportional UVs
    const effectiveRadius = Math.min(Math.max(radius * 1.45, minDim * 0.22), minDim * 0.44, 0.22);
    const organicPuff = !hasMap && !isGlass && maxDim <= 4.4 && minDim >= 0.06 ? 0.038 : 0;
    const geo = trackGeo(createSoftBevelBoxGeometry(w, h, d, effectiveRadius, {organicPuff}));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (inkHex !== null && inkHex !== undefined) {
      addInkEdges(mesh, inkHex, 36, 0.54);
    }
    parent.add(mesh);
    return mesh;
  };

  const addArchFrame: Full3DRoomContext['addArchFrame'] = (
    parent,
    innerW,
    straightH,
    frameThick,
    depth,
    mat,
    x,
    y,
    z,
    inkHex = 0x8a5838,
  ) => {
    const innerR = innerW / 2;
    const outerR = innerR + frameThick;
    const shape = new THREE.Shape();
    shape.moveTo(-outerR, 0);
    shape.lineTo(-outerR, straightH);
    shape.absarc(0, straightH, outerR, Math.PI, 0, true);
    shape.lineTo(outerR, 0);
    shape.lineTo(innerR, 0);
    shape.lineTo(innerR, straightH);
    shape.absarc(0, straightH, innerR, 0, Math.PI, false);
    shape.lineTo(-innerR, 0);
    shape.closePath();

    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.014,
        bevelSegments: 3,
        curveSegments: 22,
      }),
    );
    geo.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (inkHex !== null && inkHex !== undefined) {
      addInkEdges(mesh, inkHex, 32, 0.62);
    }
    parent.add(mesh);
    return mesh;
  };

  const addTubeCurve: Full3DRoomContext['addTubeCurve'] = (
    parent,
    points,
    radius,
    mat,
    tubularSegs = 20,
    radialSegs = 8,
    inkHex = null,
  ) => {
    const curve = new THREE.CatmullRomCurve3(points.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    const geo = trackGeo(new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false));
    const mesh = new THREE.Mesh(geo, mat);
    if (inkHex !== null && inkHex !== undefined) {
      // Use a concentric BackSide tube rather than origin-scaling so curved tubes far from (0,0,0) outline evenly
      const baseColor = new THREE.Color(inkHex);
      const outlineMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: baseColor.clone(),
          side: THREE.BackSide,
          toneMapped: false,
        }),
      );
      backOutlineMats.push({mat: outlineMat, baseColor});
      const pad = Math.min(0.022, Math.max(0.009, radius * 0.14));
      const shellGeo = trackGeo(
        new THREE.TubeGeometry(curve, tubularSegs, radius + pad, radialSegs, false),
      );
      const shellMesh = new THREE.Mesh(shellGeo, outlineMat);
      shellMesh.userData.isStorybookOutline = true;
      outlineObjects.push(shellMesh);
      mesh.add(shellMesh);
    }
    parent.add(mesh);
    return mesh;
  };

  const addLathe: Full3DRoomContext['addLathe'] = (
    parent,
    profile,
    segments,
    mat,
    x,
    y,
    z,
    inkHex = null,
  ) => {
    const pts = profile.map(([rx, py]) => new THREE.Vector2(rx, py));
    const geo = trackGeo(new THREE.LatheGeometry(pts, segments));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (inkHex !== null && inkHex !== undefined) {
      addInkEdges(mesh, inkHex, 36, 0.52);
    }
    parent.add(mesh);
    return mesh;
  };

  const addOrganicMesh: Full3DRoomContext['addOrganicMesh'] = (
    parent,
    geo,
    mat,
    x,
    y,
    z,
    inkHex = null,
  ) => {
    trackGeo(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (inkHex !== null && inkHex !== undefined) {
      addInkEdges(mesh, inkHex, 42, 0.44);
    }
    parent.add(mesh);
    return mesh;
  };

  const addPottedFoliage: Full3DRoomContext['addPottedFoliage'] = (
    parent,
    x,
    y,
    z,
    scale,
    potMat,
    leafMat,
    flowerMat = null,
    inkHex = 0x7e5438,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    parent.add(g);

    // Handcrafted turned terracotta pot with plump curved belly & rolled lip
    addLathe(
      g,
      [
        [0.0, 0.0],
        [0.19, 0.0],
        [0.24, 0.14],
        [0.28, 0.30],
        [0.31, 0.35],
        [0.32, 0.42],
        [0.27, 0.44],
        [0.23, 0.37],
      ],
      16,
      potMat,
      0,
      0,
      0,
      inkHex,
    );

    // Rich dark potting soil mound inside the rim
    const soilMat = createCelMat({colorHex: 0x4a3524, flatness: 0.72, surfaceType: 'matte'});
    addSphere(g, 0.22, soilMat, 0, 0.37, 0, null, [1.0, 0.22, 1.0]);

    // Ensure leaf blades render cleanly from both top and underside angles
    if ('side' in leafMat && (leafMat as THREE.Material).side !== THREE.DoubleSide) {
      (leafMat as THREE.Material).side = THREE.DoubleSide;
    }

    // Outer ring of 7 lush arching sculpted botanical leaves radiating from soil
    const outerLeafGeo = trackGeo(createOrganicLeafBladeGeometry(0.46, 0.20, {arch: 0.17, cup: 0.032}));
    const innerLeafGeo = trackGeo(createOrganicLeafBladeGeometry(0.34, 0.15, {arch: 0.11, cup: 0.025}));

    const outerCount = 7;
    for (let i = 0; i < outerCount; i++) {
      const yaw = (i / outerCount) * Math.PI * 2 + 0.18;
      const leaf = new THREE.Mesh(outerLeafGeo, leafMat);
      leaf.position.set(Math.sin(yaw) * 0.04, 0.40 + (i % 2) * 0.03, Math.cos(yaw) * 0.04);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = yaw;
      leaf.rotation.x = -0.46 - (i % 3) * 0.08; // Arching gracefully upward and outward
      leaf.rotation.z = ((i % 2) - 0.5) * 0.14;
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      g.add(leaf);
    }

    // Inner crown of 5 upright young leaves filling out the center organically
    const innerCount = 5;
    for (let i = 0; i < innerCount; i++) {
      const yaw = (i / innerCount) * Math.PI * 2 + 0.55;
      const leaf = new THREE.Mesh(innerLeafGeo, leafMat);
      leaf.position.set(Math.sin(yaw) * 0.02, 0.43 + (i % 2) * 0.025, Math.cos(yaw) * 0.02);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = yaw;
      leaf.rotation.x = -0.92 - (i % 2) * 0.14; // Taller, perkier center shoots
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      g.add(leaf);
    }

    if (flowerMat) {
      const petalGeo = trackGeo(createOrganicLeafBladeGeometry(0.11, 0.07, {arch: 0.035, cup: 0.02}));
      for (let f = 0; f < 3; f++) {
        const a = (f / 3) * Math.PI * 2 + 0.45;
        const blossom = new THREE.Group();
        blossom.position.set(Math.cos(a) * 0.14, 0.66 + (f % 2) * 0.07, Math.sin(a) * 0.14);
        blossom.rotation.set(0.22, a, 0);
        for (let p = 0; p < 5; p++) {
          const pm = new THREE.Mesh(petalGeo, flowerMat);
          pm.rotation.order = 'YXZ';
          pm.rotation.y = (p / 5) * Math.PI * 2;
          pm.rotation.x = -0.35;
          blossom.add(pm);
        }
        g.add(blossom);
      }
    }
    return g;
  };

  const addStorybookCottage: Full3DRoomContext['addStorybookCottage'] = (
    parent,
    x,
    y,
    z,
    w,
    h,
    d,
    wallMat,
    roofMat,
    trimMat,
    glowMat,
    inkHex = 0x765246,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);

    // Stone plinth base + softly rounded cottage walls
    addRoundedBox(g, w + 0.16, 0.28, d + 0.16, 0.09, trimMat, 0, 0.14, 0, inkHex);
    addRoundedBox(g, w, h, d, 0.16, wallMat, 0, 0.24 + h / 2, 0, inkHex);

    // Gable wall triangle + overhanging pitched roof slabs with rounded ridge beam
    const gableH = w * 0.44;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-w / 2, 0);
    gableShape.lineTo(w / 2, 0);
    gableShape.lineTo(0, gableH);
    gableShape.closePath();
    const gableGeo = trackGeo(new THREE.ExtrudeGeometry(gableShape, {depth: d * 0.96, bevelEnabled: false}));
    gableGeo.translate(0, 0, -(d * 0.96) / 2);
    const gableMesh = new THREE.Mesh(gableGeo, wallMat);
    gableMesh.position.set(0, 0.22 + h, 0);
    addInkEdges(gableMesh, inkHex, 30, 0.55);
    g.add(gableMesh);

    const slopeLen = Math.hypot(w / 2 + 0.26, gableH + 0.14);
    const slopeAng = Math.atan2(gableH, w / 2);
    const roofL = addRoundedBox(g, slopeLen, 0.16, d + 0.48, 0.06, roofMat, -(w / 4 + 0.04), 0.24 + h + gableH / 2, 0, inkHex);
    roofL.rotation.z = slopeAng;
    const roofR = addRoundedBox(g, slopeLen, 0.16, d + 0.48, 0.06, roofMat, w / 4 + 0.04, 0.24 + h + gableH / 2, 0, inkHex);
    roofR.rotation.z = -slopeAng;
    const ridgeBeam = addCyl(g, 0.09, 0.09, d + 0.52, 12, trimMat, 0, 0.24 + h + gableH + 0.06, 0, inkHex);
    ridgeBeam.rotation.x = Math.PI / 2;
    // Cute rounded cottage chimney + clay pot
    addRoundedBox(g, 0.36, 0.65, 0.36, 0.08, trimMat, w * 0.26, 0.24 + h + gableH * 0.65, -d * 0.15, inkHex);
    addCyl(g, 0.09, 0.11, 0.20, 12, roofMat, w * 0.26, 0.24 + h + gableH * 0.65 + 0.40, -d * 0.15, inkHex);

    // Arched glowing upper window + shuttered ground windows + arched wooden door
    const fz = d / 2 + 0.03;
    addArchFrame(g, 0.56, 0.72, 0.08, 0.08, trimMat, 0, 0.24, fz, inkHex);
    addOrganicMesh(g, createArchedPanelGeometry(0.54, 0.96, 0.07, 0.24, 0.02), roofMat, 0, 0.24, fz - 0.02, inkHex);

    for (const wx of [-w * 0.28, w * 0.28]) {
      addRoundedBox(g, 0.54, 0.58, 0.06, 0.08, glowMat, wx, 0.24 + h * 0.62, fz, inkHex);
      addBox(g, 0.58, 0.05, 0.08, trimMat, wx, 0.24 + h * 0.62, fz + 0.02, null);
      addBox(g, 0.05, 0.6, 0.08, trimMat, wx, 0.24 + h * 0.62, fz + 0.02, null);
      addRoundedBox(g, 0.62, 0.12, 0.16, 0.04, trimMat, wx, 0.24 + h * 0.62 - 0.33, fz + 0.05, inkHex);
    }
    // Round attic dormer window in gable
    const atticWin = addCyl(g, 0.22, 0.22, 0.08, 14, glowMat, 0, 0.24 + h + gableH * 0.42, fz, inkHex);
    atticWin.rotation.x = Math.PI / 2;
    addTorus(g, 0.23, 0.045, 8, 16, trimMat, 0, 0.24 + h + gableH * 0.42, fz + 0.02, null);

    return g;
  };

  const contactShadowTex = trackTex(createContactShadowTexture());
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.94,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );

  const dirCastShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      color: new THREE.Color(0x3a2c2e),
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );

  const dynamicCastShadows: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseZ: number;
    rx: number;
    rz: number;
    height: number;
  }> = [];

  const addSoftShadowDisc = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rx: number,
    rz: number,
    yOffset = 0.014,
  ) => {
    const disc = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rx * 2, rz * 2)), contactShadowMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, yOffset, z);
    disc.renderOrder = 3;
    parent.add(disc);
  };

  const addDirectionalCastShadow: Full3DRoomContext['addDirectionalCastShadow'] = (
    parent,
    x,
    z,
    rx,
    rz,
    objectHeight = 1.0,
    yOffset = 0.013,
  ) => {
    // 1. Tight dark contact shadow directly underneath the object
    addSoftShadowDisc(parent, x, z, rx, rz, yOffset + 0.002);
    // 2. Elongated directional cast shadow offset opposite the sun vector!
    const castMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2, 2)), dirCastShadowMat);
    castMesh.rotation.x = -Math.PI / 2;
    castMesh.position.set(x + 0.25, yOffset, z - 0.25);
    castMesh.scale.set(rx * 1.15, rz * 1.15, 1);
    castMesh.renderOrder = 2;
    parent.add(castMesh);
    dynamicCastShadows.push({mesh: castMesh, baseX: x, baseZ: z, rx, rz, height: objectHeight});
    return castMesh;
  };

  const sunbeamMaterials: Array<{mat: THREE.ShaderMaterial; baseOpacity: number}> = [];
  const addWindowSunbeamShaft: Full3DRoomContext['addWindowSunbeamShaft'] = (parent, opts) => {
    const shaftGeo = trackGeo(new THREE.PlaneGeometry(opts.width, opts.length, 1, 1));
    // Shift pivot to top window edge so plane extends smoothly from window pane down to floor
    shaftGeo.translate(0, -opts.length * 0.5, 0);
    const shaftMat = trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: {value: new THREE.Color(opts.colorHex ?? 0xffe9b8)},
          uOpacity: {value: opts.opacity ?? 0.22},
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          varying vec3 vWorldPos;
          void main() {
            // Soft feathered edges + subtle window-mullion light ray streaks + smooth decay from window to floor
            float edgeX = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
            float along = smoothstep(0.0, 0.65, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
            float rays = 0.78 + 0.22 * sin(vUv.x * 18.8495);
            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            float facing = 0.35 + 0.65 * abs(dot(normalize(vWorldNormal), viewDir));
            float alpha = edgeX * along * rays * facing * uOpacity;
            if (alpha < 0.004) discard;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.set(opts.x, opts.y, opts.z);
    const dir = new THREE.Vector3(opts.dirX, opts.dirY, opts.dirZ).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    shaft.quaternion.copy(q);
    shaft.renderOrder = 6;
    parent.add(shaft);
    sunbeamMaterials.push({mat: shaftMat, baseOpacity: opts.opacity ?? 0.22});
    return shaft;
  };

  let lampHaloTex: THREE.CanvasTexture | null = null;
  const getLampHaloTex = (): THREE.CanvasTexture => {
    if (!lampHaloTex) {
      const S = 128;
      const canvas = createProceduralCanvas(S, S);
      const c = canvas?.getContext('2d');
      if (c) {
        const g = c.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
        g.addColorStop(0.0, 'rgba(255, 248, 224, 0.95)');
        g.addColorStop(0.26, 'rgba(255, 212, 134, 0.55)');
        g.addColorStop(0.62, 'rgba(255, 174, 82, 0.16)');
        g.addColorStop(1.0, 'rgba(255, 160, 68, 0.0)');
        c.fillStyle = g;
        c.fillRect(0, 0, S, S);
      }
      lampHaloTex = trackTex(makeCanvasTexture(canvas, {srgb: true}));
    }
    return lampHaloTex;
  };

  const lampHaloEntries: Array<{
    mat: THREE.MeshBasicMaterial;
    dayOpacity: number;
    nightOpacity: number;
  }> = [];

  const addLampGlowHalo: Full3DRoomContext['addLampGlowHalo'] = (
    parent,
    x,
    y,
    z,
    radius,
    colorHex = 0xffcf7a,
    dayOpacity = 0.24,
    nightOpacity = 0.72,
  ) => {
    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: getLampHaloTex(),
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: dayOpacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    // Crossed soft glow cards so warm halo is visible from any orbit angle without sprite distortion
    const group = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(radius * 2, radius * 2)), haloMat);
    group.position.set(x, y, z);
    group.renderOrder = 7;
    const cross = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(radius * 2, radius * 2)), haloMat);
    cross.rotation.y = Math.PI / 2;
    cross.renderOrder = 7;
    group.add(cross);
    parent.add(group);
    lampHaloEntries.push({mat: haloMat, dayOpacity, nightOpacity});
    return group;
  };

  const practicalLamps: PracticalLampSpec[] = [];
  const registerPracticalLamp = (lamp: PracticalLampSpec) => {
    practicalLamps.push(lamp);
  };

  const registerEmissiveLampMat = (
    mat: THREE.ShaderMaterial,
    dayBoost: number,
    nightBoost: number,
  ) => {
    lampEmissiveMats.push({mat, dayBoost, nightBoost});
  };

  let skyCanvas: CanvasLike | null = null;
  let skyTex: THREE.CanvasTexture | null = null;

  const buildSkyAndBackyard: Full3DRoomContext['buildSkyAndBackyard'] = (opts) => {
    skyCanvas = createProceduralCanvas(512, 256);
    paintSkyDomeCanvas(skyCanvas, 'morning');
    skyTex = trackTex(makeCanvasTexture(skyCanvas, {srgb: true}));
    skyTex.wrapS = THREE.ClampToEdgeWrapping;
    skyTex.wrapT = THREE.ClampToEdgeWrapping;

    const skyDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(42, 28, 18)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    skyDome.name = 'backyard_sky_dome';
    skyDome.position.set(0, 2.0, 0);
    root.add(skyDome);

    const gardenGroup = new THREE.Group();
    gardenGroup.name = 'backyard_garden_3d';
    root.add(gardenGroup);

    const grassMat = createCelMat({
      colorHex: 0xb2ce74,
      shadowTintHex: 0x6c9c78,
      flatness: 0.78,
      isOutdoor: true,
    });
    const lawn = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(36, 36)), grassMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(0, -0.06, 0);
    gardenGroup.add(lawn);

    // Dreamy pastel white picket fence outside North & West windows (optional for open ocean / canopy scenes)
    if (!opts?.hideFenceAndBushes) {
      const fenceMat = createCelMat({
        colorHex: 0xf7f4e4,
        shadowTintHex: 0xd0d8e0,
        flatness: 0.74,
        isOutdoor: true,
      });
      const fenceInk = 0x6f847c;
      const northZ = opts?.fenceNorthZ ?? -9.6;
      const westX = opts?.fenceWestX ?? -9.2;

      addBox(gardenGroup, 20, 0.1, 0.08, fenceMat, 0, 0.48, northZ, fenceInk);
      addBox(gardenGroup, 20, 0.1, 0.08, fenceMat, 0, 1.15, northZ, fenceInk);
      for (let px = -9.6; px <= 9.6; px += 0.44) {
        addBox(gardenGroup, 0.24, 1.55, 0.06, fenceMat, px, 0.78, northZ + 0.04, fenceInk);
      }

      addBox(gardenGroup, 0.08, 0.1, 20, fenceMat, westX, 0.48, 0, fenceInk);
      addBox(gardenGroup, 0.08, 0.1, 20, fenceMat, westX, 1.15, 0, fenceInk);
      for (let pz = -9.2; pz <= 9.2; pz += 0.44) {
        addBox(gardenGroup, 0.06, 1.55, 0.24, fenceMat, westX + 0.04, 0.78, pz, fenceInk);
      }
    }

    // Bluey Brisbane backyard trees (olive-chartreuse, eucalyptus-teal & jacaranda lilac) visible through windows!
    const trunkMat = createCelMat({
      colorHex: 0x9c8896,
      shadowTintHex: 0x685a74,
      flatness: 0.56,
      isOutdoor: true,
    });
    const crownLightMat = createCelMat({
      colorHex: 0xb8cf6e,
      shadowTintHex: 0x5a8c7a,
      flatness: 0.48,
      isOutdoor: true,
    });
    const crownMidMat = createCelMat({
      colorHex: 0x6e9c80,
      shadowTintHex: 0x3f6a6c,
      flatness: 0.48,
      isOutdoor: true,
    });
    const crownJacarandaMat = createCelMat({
      colorHex: 0xb09cf0,
      shadowTintHex: 0x705cb4,
      flatness: 0.48,
      isOutdoor: true,
    });
    const treeList = opts?.treePositions ?? [
      {x: -6.8, z: -7.8, scale: 1.15},
      {x: -7.6, z: -2.2, scale: 1.05},
      {x: -7.5, z: 3.4, scale: 1.1},
      {x: -0.8, z: -8.6, scale: 1.05},
      {x: 3.8, z: -8.4, scale: 1.15},
      {x: 0.6, z: 8.6, scale: 1.05},
    ];
    for (let i = 0; i < treeList.length; i++) {
      const t = treeList[i];
      const tg = new THREE.Group();
      tg.position.set(t.x, -0.06, t.z);
      addCyl(tg, 0.2, 0.3, 2.3 * t.scale, 10, trunkMat, 0, 1.15 * t.scale, 0, 0x64586c);
      const isJac = i % 3 === 1;
      const cm = isJac ? crownJacarandaMat : i % 2 === 0 ? crownLightMat : crownMidMat;
      const sideMat = isJac ? crownJacarandaMat : crownLightMat;
      const crownInk = isJac ? 0x645096 : 0x466d64;
      addSphere(tg, 1.35 * t.scale, cm, 0, 2.85 * t.scale, 0, crownInk);
      addSphere(tg, 1.05 * t.scale, sideMat, -0.85 * t.scale, 2.45 * t.scale, 0.25 * t.scale, crownInk);
      addSphere(tg, 1.0 * t.scale, cm, 0.85 * t.scale, 2.5 * t.scale, -0.2 * t.scale, crownInk);
      gardenGroup.add(tg);
    }

    // Pastel bushes & daisy clusters
    if (!opts?.hideFenceAndBushes) {
      const rand = mulberry32(opts?.seed ?? 7731);
      const flowerColors = [0xffe484, 0xffb8c2, 0xffffff, 0xc7e0ff];
      const flowerMats = flowerColors.map((hex) =>
        createCelMat({colorHex: hex, flatness: 0.9, isOutdoor: true}),
      );
      const bushSpots = [
        [-6.8, -5.2],
        [-6.8, -0.4],
        [-6.8, 1.6],
        [-2.2, -7.2],
        [0.4, -7.4],
        [2.6, -7.2],
        [-2.4, 7.6],
        [2.4, 7.6],
      ];
      for (const [bx, bz] of bushSpots) {
        addSphere(gardenGroup, 0.72, crownMidMat, bx, 0.45, bz, 0x6f9e5a, [1.2, 0.82, 1.0]);
        for (let f = 0; f < 4; f++) {
          const fx = bx + (rand() - 0.5) * 0.95;
          const fz = bz + (rand() - 0.5) * 0.75;
          addSphere(gardenGroup, 0.085, flowerMats[f % flowerMats.length], fx, 0.62 + rand() * 0.2, fz, null);
        }
      }
    }
  };

  let currentTod: TimeOfDayId = 'morning';
  let currentFloorWorldY = floorY;
  let lastStageLights: StageLightsSettings | null = null;
  let lastFocusPos: [number, number, number] | undefined;
  let lastStageAnchor: [number, number, number] | undefined;

  const syncPointLampUniforms = () => {
    if (!sharedTod.uPointLampPos || !sharedTod.uPointLampCol) return;
    const packed = packShaderPointLamps({
      stageLights: lastStageLights,
      practicalLamps,
      todId: currentTod,
      floorWorldY: currentFloorWorldY,
      focusPos: lastFocusPos,
      stageLightAnchor: lastStageAnchor,
    });
    for (let i = 0; i < MAX_SHADER_POINT_LAMPS; i++) {
      const p = packed[i];
      sharedTod.uPointLampPos.value[i].set(p.x, p.y, p.z, p.radius);
      sharedTod.uPointLampCol.value[i].set(p.r, p.g, p.b, p.intensity);
    }
  };

  const updateStageLights = (
    stageLights: StageLightsSettings | null,
    focusPos?: [number, number, number],
    stageLightAnchor?: [number, number, number],
  ) => {
    lastStageLights = stageLights;
    if (focusPos) lastFocusPos = focusPos;
    if (stageLightAnchor) lastStageAnchor = stageLightAnchor;
    syncPointLampUniforms();
  };

  const updateTimeOfDay = (todId: TimeOfDayId) => {
    currentTod = todId;
    if (skyCanvas && skyTex) {
      paintSkyDomeCanvas(skyCanvas, todId);
      skyTex.needsUpdate = true;
    }

    const sunProfile = computeSunLightingProfile(todId, false);
    if (sharedTod.uDynSunDir) {
      sharedTod.uDynSunDir.value
        .set(sunProfile.sunDir[0], sunProfile.sunDir[1], sunProfile.sunDir[2])
        .normalize();
    }
    if (sharedTod.uSunColor) {
      sharedTod.uSunColor.value.setRGB(
        sunProfile.sunTintRgb[0],
        sunProfile.sunTintRgb[1],
        sunProfile.sunTintRgb[2],
      );
    }

    let tintHex = 0xffffff;
    let warmLamp = 0.0;
    let sunPool = sunProfile.sunPoolStrength;

    if (todId === 'noon') {
      tintHex = 0xfefdf9;
      warmLamp = 0.05;
    } else if (todId === 'afternoon') {
      tintHex = 0xffdec2;
      warmLamp = 0.28;
    } else if (todId === 'night') {
      tintHex = 0x526492;
      warmLamp = 0.46;
      sunPool = 0.0;
    } else {
      tintHex = 0xffffff;
      warmLamp = 0.08;
    }

    sharedTod.uTodTint.value.setHex(tintHex);
    sharedTod.uTodWarmLamp.value = warmLamp;
    sharedTod.uSunPoolStrength.value = sunPool;

    // Update dynamic directional cast shadows beneath furniture & props!
    dirCastShadowMat.opacity = Math.max(0.32, Math.min(0.92, sunProfile.shadowOpacity * 1.48));
    dirCastShadowMat.color.setHex(todId === 'night' ? 0x161c34 : todId === 'afternoon' ? 0x3a2632 : 0x362826);
    for (const entry of dynamicCastShadows) {
      const tr = computeDirectionalShadowTransform(sunProfile, entry.height, entry.rx, entry.rz);
      entry.mesh.position.x = entry.baseX + tr.offsetX;
      entry.mesh.position.z = entry.baseZ + tr.offsetZ;
      entry.mesh.scale.set(tr.scaleX, tr.scaleZ, 1);
    }

    // Update volumetric window sunbeams!
    for (const sb of sunbeamMaterials) {
      sb.mat.uniforms.uColor.value.setHex(sunProfile.sunbeamColorHex);
      sb.mat.uniforms.uOpacity.value = Math.min(0.42, sb.baseOpacity * sunProfile.sunbeamOpacity * 2.45);
    }

    // Update warm lamp glow halos!
    for (const halo of lampHaloEntries) {
      halo.mat.opacity =
        todId === 'night'
          ? halo.nightOpacity
          : todId === 'afternoon'
            ? (halo.dayOpacity + halo.nightOpacity) * 0.62
            : halo.dayOpacity;
    }

    const tintCol = new THREE.Color(tintHex);
    for (const entry of outlineLineMats) {
      entry.mat.color.copy(entry.baseColor).multiply(tintCol);
    }
    for (const entry of backOutlineMats) {
      entry.mat.color.copy(entry.baseColor).multiply(tintCol);
    }
    for (const entry of lampEmissiveMats) {
      entry.mat.uniforms.uEmissiveBoost.value =
        todId === 'night'
          ? entry.nightBoost
          : todId === 'afternoon'
            ? (entry.dayBoost + entry.nightBoost) * 0.58
            : entry.dayBoost;
    }

    syncPointLampUniforms();
  };

  const setFloorY = (nextFloorY: number) => {
    currentFloorWorldY = nextFloorY;
    root.position.y = nextFloorY;
    sharedTod.uLampWorldPos.value.set(lampOffset[0], nextFloorY + lampOffset[1], lampOffset[2]);
    if (sharedTod.uFloorY) {
      sharedTod.uFloorY.value = nextFloorY;
    }
    syncPointLampUniforms();
  };

  let currentVisualStyle: Full3DVisualStyle = 'bluey';

  const setVisualStyle = (style: Full3DVisualStyle) => {
    currentVisualStyle = style;
    const isBing = style === 'bing';
    if (sharedTod.uBingMode) {
      sharedTod.uBingMode.value = isBing ? 1.0 : 0.0;
    }
    for (const obj of outlineObjects) {
      obj.visible = !isBing;
    }
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  const createHandle = (bounds: Full3DRoomBounds): Full3DRoomHandle => {
    updateTimeOfDay(currentTod);
    setVisualStyle(currentVisualStyle);
    return {
      group: root,
      bounds,
      updateTimeOfDay,
      setVisualStyle,
      updateStageLights,
      setFloorY,
      dispose,
    };
  };

  return {
    root,
    sharedTod,
    trackGeo,
    trackMat,
    trackTex,
    createCelMat,
    createInkLineMat,
    addInkEdges,
    addBackSideOutline,
    addBox,
    addCyl,
    addSphere,
    addCone,
    addTorus,
    addRoundedBox,
    addArchFrame,
    addTubeCurve,
    addLathe,
    addOrganicMesh,
    addPottedFoliage,
    addStorybookCottage,
    addSoftShadowDisc,
    addDirectionalCastShadow,
    addWindowSunbeamShaft,
    addLampGlowHalo,
    registerPracticalLamp,
    registerEmissiveLampMat,
    buildSkyAndBackyard,
    createHandle,
  };
}
