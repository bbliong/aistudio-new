import * as THREE from 'three';
import {HybridPropMode, RoomPlateId} from './catalog';
import {LIVING_STAIRS_HANDRAILS, LIVING_STAIRS_STEPS} from './staircaseGeometry';
import {computeCreaseFxOpacity} from './stageLogic';
import {buildThemedRoomProps, isThemedRoomId} from './themedRoomProps';
import {buildPovAccessorySet} from './povAccessoryBuilder';
import {RoomPovId} from './roomPovs';
import {
  buildStorybookPropPalette,
  computeOutlineSizeFactor,
  computeProp2DDepthScale,
  createDefaultPlateHarmonyUniforms,
  createStorybookOutlineMaterial,
  getRoomPerspectiveMode,
  harmonizeStorybookPropColor,
  PlateHarmonyUniforms,
} from './storybookPropStyle';
import {NEUTRAL_PLATE_COLOR_HARMONY, PlateColorHarmony} from './plateColorHarmony';
import {
  DefaultRoomItemInfo,
  DefaultRoomItemOverride,
  formatDefaultRoomItemLabel,
  resolveDefaultRoomItemState,
} from './defaultRoomItemTransform';

export interface HybridEditableItemRef {
  group: THREE.Group;
  rotateHandle: THREE.Mesh;
  gizmoGroup: THREE.Group;
  info: DefaultRoomItemInfo;
  syncLayout: () => void;
}

export interface HybridPropHandle {
  roomId: RoomPlateId;
  povId: RoomPovId;
  root: THREE.Group;
  hasDoors: boolean;
  editableItems: DefaultRoomItemInfo[];
  updateSquish: (squishAmount: number, contactWorldX: number | null) => void;
  updateDoors: (openAmount: number) => void;
  applyItemOverrides: (overrides: Record<string, DefaultRoomItemOverride> | undefined) => void;
  setSelectedItemId: (id: string | null) => void;
  getEditableItemRef: (id: string) => HybridEditableItemRef | null;
  setGizmosHidden: (hidden: boolean) => void;
  setRenderMode: (
    mode: HybridPropMode,
    bgTexture: THREE.Texture | null,
    outlineThickness: number,
    minimal2D?: boolean,
  ) => void;
  setPlateHarmony: (harmony: PlateColorHarmony | null) => void;
  updateProjectionUniforms: (
    bufferWidth: number,
    bufferHeight: number,
    texAspect: number,
    fitContain: boolean,
    viewRect?: {offsetNormX: number; offsetNormY: number; subNormW: number; subNormH: number},
  ) => void;
  setCameraMode: (isOrbit3D: boolean) => void;
  dispose: () => void;
}

interface DeformableCushion {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  squishWeights: Float32Array;
  bulgeWeights: Float32Array;
  width: number;
  maxDip: number;
  centerX: number;
}

interface DoorRig {
  pivot: THREE.Group;
  closedAngle: number;
  openAngle: number;
  axis?: 'x' | 'y';
  recessMesh?: THREE.Mesh;
  hideWhenClosedIn25D?: boolean;
}

interface ManagedPropMesh {
  mesh: THREE.Mesh;
  heroMaterial: THREE.Material;
  supportsProjection: boolean;
}

function createRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  segX = 12,
  segY = 4,
  segZ = 8,
  bevelRadius = 0.04,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, segX, segY, segZ);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;
  const r = Math.min(bevelRadius, hw * 0.35, hh * 0.4, hd * 0.35);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const cx = THREE.MathUtils.clamp(x, -(hw - r), hw - r);
    const cy = THREE.MathUtils.clamp(y, -(hh - r), hh - r);
    const cz = THREE.MathUtils.clamp(z, -(hd - r), hd - r);

    const dx = x - cx;
    const dy = y - cy;
    const dz = z - cz;
    const len = Math.hypot(dx, dy, dz);
    if (len > 1e-5) {
      const s = r / len;
      pos.setXYZ(i, cx + dx * s, cy + dy * s, cz + dz * s);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.userData.isBoxy2DProp = true;
  return geo;
}

function attachSquishColorAttribute(geo: THREE.BufferGeometry, h: number): {
  basePositions: Float32Array;
  squishWeights: Float32Array;
  bulgeWeights: Float32Array;
} {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const basePositions = new Float32Array(pos.array.length);
  basePositions.set(pos.array as Float32Array);

  const count = pos.count;
  const squishWeights = new Float32Array(count);
  const bulgeWeights = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const halfH = Math.max(h * 0.5, 0.01);

  for (let i = 0; i < count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // 0 at bottom of cushion (glued to frame), 1 at top face
    const yNorm = THREE.MathUtils.clamp((y + halfH) / (2 * halfH), 0, 1);
    const wSquish = Math.pow(yNorm, 1.25);
    // Mid-height front bulge for squash-and-stretch volume preservation
    const wBulge = Math.sin(yNorm * Math.PI) * (z >= 0 ? 1 : -0.35);

    squishWeights[i] = wSquish;
    bulgeWeights[i] = wBulge;
    colors[i * 3] = wSquish;
    colors[i * 3 + 1] = 0;
    colors[i * 3 + 2] = 0;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return {basePositions, squishWeights, bulgeWeights};
}

function attachZeroColorAttribute(geo: THREE.BufferGeometry): void {
  if (geo.attributes.color) return;
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/**
 * Computes averaged smooth normals across coincident vertices so BackSide outline extrusion
 * never splits apart at hard box/bevel seams (producing watertight Bluey vector-style outlines).
 */
function attachSmoothOutlineNormals(geo: THREE.BufferGeometry): void {
  if (geo.attributes.aOutlineNormal) return;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute | undefined;
  if (!norm) {
    geo.computeVertexNormals();
  }
  const nAttr = geo.attributes.normal as THREE.BufferAttribute;
  const accum = new Map<string, [number, number, number]>();

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    const entry = accum.get(key);
    const nx = nAttr.getX(i);
    const ny = nAttr.getY(i);
    const nz = nAttr.getZ(i);
    if (entry) {
      entry[0] += nx;
      entry[1] += ny;
      entry[2] += nz;
    } else {
      accum.set(key, [nx, ny, nz]);
    }
  }

  const outNormals = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    const sum = accum.get(key)!;
    const len = Math.hypot(sum[0], sum[1], sum[2]) || 1;
    outNormals[i * 3] = sum[0] / len;
    outNormals[i * 3 + 1] = sum[1] / len;
    outNormals[i * 3 + 2] = sum[2] / len;
  }
  geo.setAttribute('aOutlineNormal', new THREE.BufferAttribute(outNormals, 3));
}

function createProjectionShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBgTex: {value: null},
      uResolution: {value: new THREE.Vector2(1440, 900)},
      uTexAspect: {value: 16 / 9},
      uFitContain: {value: 0},
      uSquish: {value: 0},
      // (offsetNormX, offsetNormY from top-left, subNormW, subNormH)
      uViewRect: {value: new THREE.Vector4(0, 0, 1, 1)},
    },
    vertexShader: /* glsl */ `
      attribute vec3 color;
      varying float vSquishFactor;
      void main() {
        vSquishFactor = color.r;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uBgTex;
      uniform vec2 uResolution;
      uniform float uTexAspect;
      uniform float uFitContain;
      uniform float uSquish;
      uniform vec4 uViewRect;
      varying float vSquishFactor;

      void main() {
        vec2 rawUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
        // Convert zoomed/panned viewport UV back to unzoomed full-frame UV (bottom-left origin)
        vec2 screenUv = vec2(
          uViewRect.x + rawUv.x * uViewRect.z,
          1.0 - (uViewRect.y + (1.0 - rawUv.y) * uViewRect.w)
        );
        float viewAspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 bgUv = screenUv;

        if (uFitContain < 0.5) {
          if (viewAspect > uTexAspect) {
            float scale = uTexAspect / viewAspect;
            bgUv.y = (screenUv.y - 0.5) * scale + 0.5;
          } else {
            float scale = viewAspect / uTexAspect;
            bgUv.x = (screenUv.x - 0.5) * scale + 0.5;
          }
        } else {
          if (viewAspect > uTexAspect) {
            float scale = viewAspect / uTexAspect;
            bgUv.x = (screenUv.x - 0.5) * scale + 0.5;
          } else {
            float scale = uTexAspect / viewAspect;
            bgUv.y = (screenUv.y - 0.5) * scale + 0.5;
          }
        }

        float dip = clamp(uSquish, 0.0, 1.2) * vSquishFactor;
        // Pull projected UV up slightly as vertices dip downward to simulate baked Project-from-View UVs
        bgUv.y = clamp(bgUv.y + dip * 0.022, 0.001, 0.999);
        bgUv.x = clamp(bgUv.x, 0.001, 0.999);

        vec4 texel = texture2D(uBgTex, bgUv);
        // Subtle warm crease shading in the cushion indentation
        float crease = mix(1.0, 0.84, clamp(dip * 1.1, 0.0, 1.0));
        gl_FragColor = vec4(texel.rgb * crease, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.FrontSide,
    toneMapped: false,
  });
}

interface PaintedHeroStyle {
  topColorHex?: number;
  rightColorHex?: number;
  topRightColorHex?: number;
  shadowColorHex?: number;
  sheenColorHex?: number;
  sheenStrength?: number;
  sunBeamStrength?: number;
  grainMode?: 'none' | 'fabric' | 'wood';
  sunDir?: [number, number, number];
  gradMinX?: number;
  gradMaxX?: number;
  opacity?: number;
  outlineColorHex?: number;
  creaseStrength?: number;
  squishUniform?: {value: number};
  minimal2DUniform?: {value: number};
  plateHarmony?: PlateHarmonyUniforms;
}

/**
 * Generates a minimalist 2D Bluey-style hand-drawn mattress/cushion crease FX texture:
 * 2-3 clean curved warm-taupe indent arcs + soft flat contact shadow pocket (zero 3D cloth sim!).
 */
function createBlueyCreaseTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 128);

    // Ultra-soft flat oval contact pocket (Bluey minimal contact shadow)
    const grad = ctx.createRadialGradient(128, 66, 14, 128, 66, 94);
    grad.addColorStop(0, 'rgba(130, 102, 86, 0.24)');
    grad.addColorStop(0.65, 'rgba(130, 102, 86, 0.11)');
    grad.addColorStop(1, 'rgba(130, 102, 86, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(128, 66, 96, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hand-drawn minimalist curved 2D bedsheet crease arcs (warm taupe-umber ink)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Main front-center dip crease
    ctx.strokeStyle = 'rgba(124, 92, 74, 0.88)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(46, 70);
    ctx.quadraticCurveTo(128, 102, 210, 68);
    ctx.stroke();

    // Lower secondary soft fold line
    ctx.strokeStyle = 'rgba(132, 100, 82, 0.62)';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(78, 92);
    ctx.quadraticCurveTo(128, 108, 180, 91);
    ctx.stroke();

    // Left & right little tuck ticks framing the character's splat pocket
    ctx.strokeStyle = 'rgba(124, 92, 74, 0.72)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(30, 56);
    ctx.quadraticCurveTo(52, 68, 74, 72);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(226, 55);
    ctx.quadraticCurveTo(204, 67, 182, 71);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a soft warm watercolor radial contact-shadow material (pure GLSL, zero DOM
 * dependency) that anchors 2.5D furniture firmly onto angled & straight painted floors.
 */
function createSoftFloorContactShadowMaterial(opacity = 0.22): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: {value: new THREE.Color(0x6e4b34)},
      uOpacity: {value: opacity},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float dist = length(p);
        float alpha = (1.0 - smoothstep(0.18, 0.98, dist));
        alpha = alpha * alpha * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

function makeFlatHeroMat(hex: number, opacity = 1): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: harmonizeStorybookPropColor(hex, 0.14),
    transparent: opacity < 0.99,
    opacity,
    toneMapped: false,
  });
}

function makePaintedHeroMat(
  geo: THREE.BufferGeometry,
  colorHex: number,
  style?: PaintedHeroStyle,
): THREE.Material {
  const opacity = style?.opacity ?? 1;
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const minVec = bb ? bb.min.clone() : new THREE.Vector3(-0.5, -0.5, -0.5);
  const maxVec = bb ? bb.max.clone() : new THREE.Vector3(0.5, 0.5, 0.5);

  const leftPal = buildStorybookPropPalette(colorHex, {
    rawTopHex: style?.topColorHex,
    rawShadowHex: style?.shadowColorHex,
    rawSheenHex: style?.sheenColorHex,
    hintOutlineHex: style?.outlineColorHex,
  });
  const rightHex = style?.rightColorHex
    ? harmonizeStorybookPropColor(style.rightColorHex, 0.09)
    : leftPal.fillHex;
  const topRightHex = style?.topRightColorHex
    ? harmonizeStorybookPropColor(style.topRightColorHex, 0.12)
    : style?.topColorHex
      ? leftPal.topHex
      : style?.rightColorHex
        ? buildStorybookPropPalette(style.rightColorHex).topHex
        : leftPal.topHex;

  const leftCol = new THREE.Color(leftPal.fillHex);
  const rightCol = new THREE.Color(rightHex);
  const topLeftCol = new THREE.Color(leftPal.topHex);
  const topRightCol = new THREE.Color(topRightHex);
  const shadowCol = new THREE.Color(leftPal.shadowHex);
  const sheenCol = new THREE.Color(leftPal.sheenHex);
  const creaseInkCol = new THREE.Color(leftPal.outlineHex);

  const isBoxy = Boolean(geo.userData?.isBoxy2DProp || geo instanceof THREE.BoxGeometry);
  const resolvedCreaseStrength =
    typeof style?.creaseStrength === 'number' ? style.creaseStrength : isBoxy ? 0.34 : 0.0;

  const sun = style?.sunDir ?? [-0.55, 0.78, 0.45];
  const grainCode = style?.grainMode === 'wood' ? 1.0 : style?.grainMode === 'fabric' ? 2.0 : 0.0;
  const plateHarmony = style?.plateHarmony ?? createDefaultPlateHarmonyUniforms();

  return new THREE.ShaderMaterial({
    uniforms: {
      uColorLeft: {value: leftCol},
      uColorRight: {value: rightCol},
      uTopColorLeft: {value: topLeftCol},
      uTopColorRight: {value: topRightCol},
      uShadowColor: {value: shadowCol},
      uSheenColor: {value: sheenCol},
      uCreaseInkColor: {value: creaseInkCol},
      uCreaseStrength: {value: resolvedCreaseStrength},
      uSunDir: {value: new THREE.Vector3(sun[0], sun[1], sun[2]).normalize()},
      uSheenStrength: {value: style?.sheenStrength ?? 0.26},
      uSunBeamStrength: {value: style?.sunBeamStrength ?? 0.12},
      uGrainMode: {value: grainCode},
      uGradMinX: {value: style?.gradMinX ?? -2.0},
      uGradMaxX: {value: style?.gradMaxX ?? 2.0},
      uLocalMin: {value: minVec},
      uLocalMax: {value: maxVec},
      uSquish: style?.squishUniform ?? {value: 0},
      uMinimal2D: style?.minimal2DUniform ?? {value: 1},
      uOpacity: {value: opacity},
      uPlateAmbientGain: plateHarmony.uPlateAmbientGain,
      uPlateAmbientColor: plateHarmony.uPlateAmbientColor,
      uPlateInkTint: plateHarmony.uPlateInkTint,
      uPlateSunColor: plateHarmony.uPlateSunColor,
      uPlateParams: plateHarmony.uPlateParams,
    },
    vertexShader: /* glsl */ `
      attribute vec3 color;
      uniform vec3 uLocalMin;
      uniform vec3 uLocalMax;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLocalY01;
      varying float vSquishFactor;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        // Exact inverse-transpose world normal via Three.js normalMatrix (handles non-uniform 2.5D Z-flattening cleanly)
        vec3 viewN = normalize(normalMatrix * normal);
        vWorldNormal = normalize(viewN * mat3(viewMatrix));
        float spanY = max(uLocalMax.y - uLocalMin.y, 0.001);
        vLocalY01 = clamp((position.y - uLocalMin.y) / spanY, 0.0, 1.0);
        vSquishFactor = color.r;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorLeft;
      uniform vec3 uColorRight;
      uniform vec3 uTopColorLeft;
      uniform vec3 uTopColorRight;
      uniform vec3 uShadowColor;
      uniform vec3 uSheenColor;
      uniform vec3 uCreaseInkColor;
      uniform float uCreaseStrength;
      uniform vec3 uSunDir;
      uniform float uSheenStrength;
      uniform float uSunBeamStrength;
      uniform float uGrainMode;
      uniform float uGradMinX;
      uniform float uGradMaxX;
      uniform float uSquish;
      uniform float uMinimal2D;
      uniform float uOpacity;
      uniform vec3 uPlateAmbientGain;
      uniform vec3 uPlateAmbientColor;
      uniform vec3 uPlateInkTint;
      uniform vec3 uPlateSunColor;
      uniform vec4 uPlateParams;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLocalY01;
      varying float vSquishFactor;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);

        float flat2DWeight = clamp(uMinimal2D, 0.0, 1.0);
        float gx = clamp((vWorldPos.x - uGradMinX) / max(uGradMaxX - uGradMinX, 0.001), 0.0, 1.0);
        vec3 sideCol = mix(uColorLeft, uColorRight, gx);
        vec3 topCol = mix(uTopColorLeft, uTopColorRight, gx);

        // Shared subtle watercolor paper tooth coordinates
        vec2 paintCoord = vWorldPos.xy * 11.5 + vWorldPos.zy * 7.2;
        float broadDab = valueNoise(paintCoord * 0.46);
        float mediumBrush = valueNoise(paintCoord * 1.85 + vec2(broadDab * 1.5, -broadDab * 1.0));
        float finePaperTooth = valueNoise(paintCoord * 6.4);
        float squishDip = clamp(uSquish, 0.0, 1.2) * vSquishFactor;

        // =====================================================================
        // BRANCH A: TRUE FLAT 2D STORYBOOK ILLUSTRATION CEL LAYER
        // Zero 3D Lambertian gradients, zero Fresnel, zero Blinn-Phong specular,
        // crisp clean 2D color blocking + subtle 2D corner crease ink!
        // =====================================================================
        vec3 flat2DCol = sideCol;

        // 1. Crisp, gentle 2D top plane break (subtle pastel lift matching 2D painted armchairs & cabinets)
        float flatTop = smoothstep(0.76, 0.90, N.y);
        flat2DCol = mix(flat2DCol, topCol, flatTop * 0.24);

        // 2. Crisp, subtle 2D side plane tone (matches flat 2D painted cabinets & armchairs)
        float flatSide = smoothstep(0.76, 0.90, abs(N.x)) * (1.0 - flatTop);
        flat2DCol = mix(flat2DCol, uShadowColor, flatSide * 0.08);

        // 3. Clean flat underside shadow
        float flatUnder = smoothstep(-0.68, -0.84, N.y);
        flat2DCol = mix(flat2DCol, uShadowColor, flatUnder * 0.14);

        // 4. Ultra-clean subtle storybook paper grain (no muddy clay blotches!)
        float cleanTooth = (broadDab - 0.5) * 0.032 + (finePaperTooth - 0.5) * 0.022;
        flat2DCol = mix(flat2DCol, uShadowColor, clamp(-cleanTooth * 1.5, 0.0, 0.045));
        flat2DCol = mix(flat2DCol, uSheenColor, clamp(cleanTooth * 1.2, 0.0, 0.035));

        // 5. Delicate hand-drawn wood fibers or soft woven hint
        if (uGrainMode > 0.5 && uGrainMode < 1.5) {
          float woodWarp = (broadDab - 0.5) * 1.5 + sin(vWorldPos.x * 3.8 + vWorldPos.z * 2.6) * 0.35;
          float fiber = sin((vWorldPos.y * 11.0 + vWorldPos.z * 4.5 + woodWarp) * 1.15);
          float crispWood = smoothstep(0.80, 0.98, abs(fiber));
          flat2DCol = mix(flat2DCol, uShadowColor, crispWood * 0.085);
        } else if (uGrainMode >= 1.5) {
          float weaveA = valueNoise(vWorldPos.xy * 26.0 + vWorldPos.zy * 16.0);
          flat2DCol = mix(flat2DCol, uShadowColor, (1.0 - weaveA) * 0.028);
        }

        // 6. Crisp 2D internal crease ink along sharp boxy corners (top-front & side-front plane breaks)
        if (uCreaseStrength > 0.01) {
          float fwY = fwidth(N.y);
          float dTop = abs(N.y - 0.68) / max(fwY, 0.001);
          float topCorner = (1.0 - smoothstep(0.65, 1.55, dTop))
            * smoothstep(0.028, 0.10, fwY)
            * smoothstep(0.22, 0.52, N.z);

          float fwX = fwidth(abs(N.x));
          float dSide = abs(abs(N.x) - 0.68) / max(fwX, 0.001);
          float sideCorner = (1.0 - smoothstep(0.65, 1.55, dSide))
            * smoothstep(0.028, 0.10, fwX)
            * smoothstep(0.22, 0.52, N.z)
            * (1.0 - smoothstep(0.45, 0.72, abs(N.y)));

          float creaseLine = clamp(max(topCorner, sideCorner * 0.82), 0.0, 1.0) * uCreaseStrength;
          vec3 resolvedCreaseInk = mix(uCreaseInkColor, uPlateInkTint, clamp(uPlateParams.x, 0.0, 1.0) * 0.46);
          flat2DCol = mix(flat2DCol, resolvedCreaseInk, creaseLine);
        }

        // 7. Gentle warm indent wash when character squishes a cushion
        flat2DCol = mix(flat2DCol, uShadowColor, clamp(squishDip * 0.18, 0.0, 0.28));

        // =====================================================================
        // BRANCH B: VOLUMETRIC SOFT 3D PAINTERLY SHADING (Soft 3D mode)
        // =====================================================================
        vec3 soft3DCol = flat2DCol;
        if (flat2DWeight < 0.99) {
          float topFace = smoothstep(0.32, 0.72, N.y);
          float topLip = smoothstep(0.82, 0.98, vLocalY01) * 0.44;
          soft3DCol = mix(sideCol, topCol, clamp(topFace + topLip, 0.0, 1.0));

          float ndl = dot(N, L);
          float wrapLight = smoothstep(-0.55, 0.88, ndl);
          soft3DCol = mix(soft3DCol, uShadowColor, (1.0 - wrapLight) * 0.40);

          float bottomShade = smoothstep(0.36, 0.0, vLocalY01) * (1.0 - topFace * 0.72);
          float seamAO = smoothstep(0.13, 0.0, vLocalY01) * (1.0 - topFace * 0.82);
          float underFace = smoothstep(-0.06, -0.60, N.y) * 0.28;
          soft3DCol = mix(soft3DCol, uShadowColor, clamp((bottomShade * 0.28 + seamAO * 0.20 + underFace) * 1.18, 0.0, 0.48));

          float paintVar = (broadDab - 0.5) * 0.115 + (mediumBrush - 0.5) * 0.082 + (finePaperTooth - 0.5) * 0.056;
          soft3DCol = mix(soft3DCol, uShadowColor, clamp(-paintVar * 2.3, 0.0, 0.20));
          soft3DCol = mix(soft3DCol, uSheenColor, clamp(paintVar * 1.8, 0.0, 0.15));

          if (uGrainMode > 0.5 && uGrainMode < 1.5) {
            float woodWarp = (broadDab - 0.5) * 1.9 + sin(vWorldPos.x * 3.8 + vWorldPos.z * 2.6) * 0.45;
            float fiber = sin((vWorldPos.y * 11.0 + vWorldPos.z * 4.5 + woodWarp) * 1.15);
            float softGrain = smoothstep(0.72, 0.98, abs(fiber)) * mix(0.55, 1.0, mediumBrush);
            soft3DCol = mix(soft3DCol, uShadowColor, softGrain * 0.19);
          } else if (uGrainMode >= 1.5) {
            float weaveA = valueNoise(vWorldPos.xy * 26.0 + vWorldPos.zy * 16.0);
            float weaveB = sin(vWorldPos.y * 24.0 + broadDab * 2.0) * 0.5 + 0.5;
            soft3DCol = mix(soft3DCol, uShadowColor, (1.0 - mix(weaveA, weaveB, 0.4)) * 0.085);
          }

          float fresnel = pow(max(1.0 - clamp(dot(N, V), 0.0, 1.0), 0.0001), 2.3);
          soft3DCol = mix(soft3DCol, uShadowColor, fresnel * (1.0 - topFace * 0.62) * 0.15);

          float softHighlight = smoothstep(0.62, 0.96, max(dot(N, H), 0.0)) * 0.42;
          float topRimSheen = fresnel * smoothstep(0.18, 0.75, N.y) * smoothstep(-0.20, 0.75, ndl) * 0.55;
          float bevelGleam = smoothstep(0.84, 0.97, vLocalY01) * smoothstep(0.05, 0.65, N.z * 0.55 + N.y * 0.85) * 0.34;
          soft3DCol = mix(soft3DCol, uSheenColor, clamp((softHighlight + topRimSheen + bevelGleam) * uSheenStrength * 0.82, 0.0, 0.26));

          if (uSunBeamStrength > 0.001) {
            float sunSign = L.x < 0.0 ? -1.0 : 1.0;
            float diagWorld = vWorldPos.x * sunSign * 0.68 + vWorldPos.y * 0.73;
            float glossShaft = smoothstep(0.08, 0.28, diagWorld) * (1.0 - smoothstep(0.70, 0.94, diagWorld));
            float facingCam = smoothstep(-0.1, 0.50, N.z * 0.7 + N.y * 0.8);
            soft3DCol = mix(soft3DCol, uSheenColor, glossShaft * facingCam * uSunBeamStrength * 0.75);
          }

          soft3DCol = mix(soft3DCol, uShadowColor, clamp(squishDip * 0.44, 0.0, 0.48));
        }

        vec3 finalCol = mix(soft3DCol, flat2DCol, flat2DWeight);

        // Automatic 2D background plate color-temperature, vibrancy, and sunlit bounce harmonization
        float gradeStr = clamp(uPlateParams.x, 0.0, 1.0);
        if (gradeStr > 0.001) {
          // 1. Align prop color temperature to the active plate's sampled wall/wood ambience
          vec3 tempShifted = finalCol * uPlateAmbientGain;
          vec3 veiled = mix(tempShifted, uPlateAmbientColor, 0.11);
          finalCol = mix(finalCol, veiled, gradeStr * 0.66);

          // 2. Match paint vibrancy to the active plate so warm wood & foliage never look dusty/grey
          float luma = dot(finalCol, vec3(0.2126, 0.7152, 0.0722));
          float satBoost = mix(1.0, uPlateParams.y, gradeStr);
          finalCol = max(vec3(0.0), mix(vec3(luma), finalCol, satBoost));

          // 3. Soft painted sunlit floor bounce & directional warmth matching the plate's sunlit patches
          float sunStr = clamp(uPlateParams.z, 0.0, 1.0) * gradeStr;
          if (sunStr > 0.005) {
            float normX = clamp(vWorldPos.x / 2.8, -1.0, 1.0);
            float nearSunX = 1.0 - smoothstep(0.15, 1.35, abs(normX - uPlateParams.w));
            float topSun = smoothstep(0.35, 0.88, N.y) * 0.72;
            float floorBounce = (1.0 - smoothstep(0.0, 0.72, vLocalY01)) * 0.42 * nearSunX;
            float frontCatch = smoothstep(0.10, 0.75, N.z) * (0.26 + 0.44 * nearSunX);
            float sunKiss = clamp((topSun + floorBounce + frontCatch * 0.55) * sunStr * 0.24, 0.0, 0.25);
            finalCol = mix(finalCol, uPlateSunColor, sunKiss);
          }
        }

        gl_FragColor = vec4(finalCol, uOpacity);
        #include <colorspace_fragment>
      }
    `,
    transparent: opacity < 0.99,
    toneMapped: false,
  });
}

/**
 * Builds calibrated 2.5D Hybrid Hero Props for each room plate:
 * - living_stairs: Orange L-shaped sofa with deformable chaise/seat cushions, foreground wooden
 *   coffee table occluder (with glass terrarium & stacked books), and 2 hinged yellow paneled doors.
 * - living_sofa: Coral 3-seat sofa with 3 deformable cushions + accent pillows, and foreground
 *   wooden coffee table occluder with picture books & mug.
 */
export function buildHybridRoomSet(
  roomId: RoomPlateId,
  povId: RoomPovId = 'front',
): HybridPropHandle {
  const root = new THREE.Group();
  root.name = `hybrid_set_${roomId}_${povId}`;

  const cushions: DeformableCushion[] = [];
  const doors: DoorRig[] = [];
  const managedMeshes: ManagedPropMesh[] = [];
  const outlineMeshes: THREE.Mesh[] = [];
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];

  const outlineWidthUniform = {value: 0.0094};
  const heroSquishUniform = {value: 0};
  const minimal2DUniform = {value: 1};
  const plateHarmonyUniforms = createDefaultPlateHarmonyUniforms();
  const roomSunDir: [number, number, number] =
    roomId === 'living_sofa'
      ? [-0.62, 0.74, 0.45]
      : roomId === 'kitchen_sunny'
        ? [0.08, 0.85, 0.48]
        : roomId === 'bathroom_pastel'
          ? [-0.68, 0.72, 0.42]
          : roomId === 'bedroom_cozy'
            ? [-0.65, 0.72, 0.42]
            : roomId === 'playground_sunny'
              ? [-0.65, 0.78, 0.44]
              : roomId === 'gym_pastel'
                ? [-0.64, 0.74, 0.44]
                : roomId === 'pool_sunny'
                  ? [-0.64, 0.78, 0.44]
                  : [-0.55, 0.78, 0.45];

  const outlineMatCache = new Map<string, THREE.ShaderMaterial>();
  const getOutlineMat = (
    fillColorHex: number,
    hintInkHex: number,
    boundingRadius: number,
  ): THREE.ShaderMaterial => {
    const pal = buildStorybookPropPalette(fillColorHex, {hintOutlineHex: hintInkHex});
    const sizeFactor = computeOutlineSizeFactor(boundingRadius);
    const sizeBucket = Math.round(sizeFactor * 10);
    const key = `${pal.outlineHex.toString(16)}_${sizeBucket}`;
    let mat = outlineMatCache.get(key);
    if (!mat) {
      mat = createStorybookOutlineMaterial(
        outlineWidthUniform,
        pal.outlineHex,
        pal.outlineLightHex,
        sizeFactor,
        minimal2DUniform,
        plateHarmonyUniforms,
      );
      outlineMatCache.set(key, mat);
      disposablesMat.push(mat);
    }
    return mat;
  };
  const defaultOutlineInk =
    roomId === 'living_sofa'
      ? 0x2f4d61
      : roomId === 'living_stairs'
        ? 0x3a544a
        : roomId === 'bathroom_pastel'
          ? 0x5d7a74
          : roomId === 'kitchen_sunny'
            ? 0x734b35
            : roomId === 'bedroom_cozy'
              ? 0x7d4e34
              : roomId === 'playground_sunny'
                ? 0x7c4e32
                : roomId === 'gym_pastel'
                  ? 0x4b6a68
                  : roomId === 'pool_sunny'
                    ? 0x3b7c94
                    : roomId === 'school_classroom'
                      ? 0x7a5132
                      : roomId === 'hospital_room'
                        ? 0x4a7b70
                        : roomId === 'city_street'
                          ? 0x4a6680
                          : roomId === 'fire_station'
                            ? 0x8f3326
                            : roomId === 'police_station'
                              ? 0x3f628a
                              : roomId === 'bakery_cafe'
                                ? 0x8f523a
                                : roomId === 'supermarket_mart'
                                  ? 0x487a62
                                  : roomId === 'library_bookshop'
                                    ? 0x7c4c2c
                                    : roomId === 'beach_pier'
                                      ? 0x3b7d8c
                                      : 0x6b4730;

  const projectionMat = createProjectionShaderMaterial();
  disposablesMat.push(projectionMat);
  const orbitOnlyGroups: THREE.Group[] = [];

  const addHeroMesh = (
    geo: THREE.BufferGeometry,
    colorHex: number,
    parent: THREE.Object3D,
    opts?: {
      pos?: [number, number, number];
      rot?: [number, number, number];
      addOutline?: boolean;
      outlineColorHex?: number;
      supportsProjection?: boolean;
      opacity?: number;
      paintedStyle?: PaintedHeroStyle;
    },
  ): THREE.Mesh => {
    attachZeroColorAttribute(geo);
    attachSmoothOutlineNormals(geo);
    disposablesGeo.push(geo);
    const mat = makePaintedHeroMat(geo, colorHex, {
      sunDir: roomSunDir,
      squishUniform: heroSquishUniform,
      minimal2DUniform,
      plateHarmony: plateHarmonyUniforms,
      outlineColorHex: opts?.outlineColorHex ?? defaultOutlineInk,
      ...opts?.paintedStyle,
      opacity: opts?.opacity ?? opts?.paintedStyle?.opacity ?? 1,
    });
    disposablesMat.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    if (opts?.pos) mesh.position.set(...opts.pos);
    if (opts?.rot) mesh.rotation.set(...opts.rot);
    parent.add(mesh);

    managedMeshes.push({
      mesh,
      heroMaterial: mat,
      supportsProjection: opts?.supportsProjection ?? true,
    });

    if (opts?.addOutline !== false) {
      geo.computeBoundingSphere();
      const radius = geo.boundingSphere?.radius ?? 0.5;
      const out = new THREE.Mesh(
        geo,
        getOutlineMat(colorHex, opts?.outlineColorHex ?? defaultOutlineInk, radius),
      );
      mesh.add(out);
      outlineMeshes.push(out);
    }

    return mesh;
  };

  const addDeformableCushion = (
    w: number,
    h: number,
    d: number,
    colorHex: number,
    parent: THREE.Object3D,
    pos: [number, number, number],
    maxDip: number,
    worldCenterX: number,
    opts?: {
      outlineColorHex?: number;
      paintedStyle?: PaintedHeroStyle;
      supportsProjection?: boolean;
    },
  ): THREE.Mesh => {
    const geo = createRoundedBoxGeometry(w, h, d, 14, 4, 8, 0.045);
    const {basePositions, squishWeights, bulgeWeights} = attachSquishColorAttribute(geo, h);
    attachSmoothOutlineNormals(geo);
    disposablesGeo.push(geo);

    const mat = makePaintedHeroMat(geo, colorHex, {
      sunDir: roomSunDir,
      squishUniform: heroSquishUniform,
      minimal2DUniform,
      plateHarmony: plateHarmonyUniforms,
      outlineColorHex: opts?.outlineColorHex ?? defaultOutlineInk,
      creaseStrength: 0.14,
      ...opts?.paintedStyle,
    });
    disposablesMat.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    parent.add(mesh);

    geo.computeBoundingSphere();
    const out = new THREE.Mesh(
      geo,
      getOutlineMat(
        colorHex,
        opts?.outlineColorHex ?? defaultOutlineInk,
        geo.boundingSphere?.radius ?? 0.65,
      ),
    );
    mesh.add(out);
    outlineMeshes.push(out);

    managedMeshes.push({
      mesh,
      heroMaterial: mat,
      supportsProjection: opts?.supportsProjection ?? true,
    });

    cushions.push({
      mesh,
      basePositions,
      squishWeights,
      bulgeWeights,
      width: w,
      maxDip,
      centerX: worldCenterX,
    });

    return mesh;
  };

  if (povId !== 'front') {
    buildPovAccessorySet(roomId, povId, {
      root,
      doors,
      disposablesGeo,
      disposablesMat,
      createRoundedBoxGeometry,
      makeFlatHeroMat,
      addHeroMesh,
      addDeformableCushion,
    });
  } else if (roomId === 'living_stairs') {
    const DOOR_INK = 0x754728;
    const SOFA_INK = 0x365249;
    const TABLE_INK = 0x5c3924;
    const MUSTARD_INK = 0x996d2b;

    const doorPaintedStyle: PaintedHeroStyle = {
      topColorHex: 0xdfa66c,
      shadowColorHex: 0xa6693a,
      grainMode: 'wood',
      sheenStrength: 0.24,
      sunBeamStrength: 0.09,
    };

    // 1. TWO HINGED HONEY-OAK DOORS IN THE BACKGROUND (aligned to the arched doors of living_stairs_pastel_halo)
    const buildTeakDoor = (
      name: string,
      hingeX: number,
      width: number,
      height: number,
      hingeSide: 'left' | 'right',
      defaultOpenSign: number,
    ) => {
      const doorGroup = new THREE.Group();
      doorGroup.name = name;
      doorGroup.position.set(hingeX, 0.46, -1.96);
      root.add(doorGroup);

      const recessGeo = new THREE.PlaneGeometry(width * 0.96, height * 0.98);
      disposablesGeo.push(recessGeo);
      const recessMat = makeFlatHeroMat(0x8c7054);
      disposablesMat.push(recessMat);
      const recessMesh = new THREE.Mesh(recessGeo, recessMat);
      recessMesh.position.set(hingeSide === 'left' ? width * 0.5 : -width * 0.5, height * 0.5, -0.025);
      recessMesh.visible = false;
      doorGroup.add(recessMesh);

      const stripGeo = new THREE.PlaneGeometry(width * 0.34, height * 0.96);
      disposablesGeo.push(stripGeo);
      const stripMat = makeFlatHeroMat(0x634b35);
      disposablesMat.push(stripMat);
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(hingeSide === 'left' ? -width * 0.28 : width * 0.28, 0, 0.004);
      recessMesh.add(strip);

      const pivot = new THREE.Group();
      doorGroup.add(pivot);

      const leafOffsetX = hingeSide === 'left' ? width * 0.5 : -width * 0.5;
      const slabGeo = createRoundedBoxGeometry(width, height, 0.055, 4, 4, 2, 0.014);
      addHeroMesh(slabGeo, 0xf2b56b, pivot, {
        pos: [leafOffsetX, height * 0.5, 0],
        outlineColorHex: 0xa66e46,
        supportsProjection: false,
        paintedStyle: {
          topColorHex: 0xfad091,
          shadowColorHex: 0xd99652,
          grainMode: 'wood',
          sheenStrength: 0.22,
          sunBeamStrength: 0.1,
        },
      });

      const panelW = width * 0.68;
      const panelHTop = height * 0.38;
      const panelHBot = height * 0.28;
      const panelGeoTop = new THREE.BoxGeometry(panelW, panelHTop, 0.012);
      const panelGeoBot = new THREE.BoxGeometry(panelW, panelHBot, 0.012);
      addHeroMesh(panelGeoTop, 0xf7c582, pivot, {
        pos: [leafOffsetX, height * 0.68, 0.03],
        outlineColorHex: 0xb87f52,
        supportsProjection: false,
        paintedStyle: {sheenStrength: 0.18, sunBeamStrength: 0.08},
      });
      addHeroMesh(panelGeoBot, 0xf7c582, pivot, {
        pos: [leafOffsetX, height * 0.24, 0.03],
        outlineColorHex: 0xb87f52,
        supportsProjection: false,
        paintedStyle: {sheenStrength: 0.18, sunBeamStrength: 0.08},
      });

      // Warm pastel brass knob
      const handleX = hingeSide === 'left' ? width * 0.84 : -width * 0.84;
      addHeroMesh(createRoundedBoxGeometry(0.08, 0.08, 0.04, 4, 2, 2, 0.025), 0xf8d97c, pivot, {
        pos: [handleX, height * 0.45, 0.036],
        outlineColorHex: 0xa66e46,
        supportsProjection: false,
        paintedStyle: {sheenStrength: 0.4},
      });

      pivot.visible = false;

      doors.push({
        pivot,
        closedAngle: 0,
        openAngle: defaultOpenSign * 1.05,
        recessMesh,
        hideWhenClosedIn25D: true,
      });
    };

    buildTeakDoor('door_left', -1.24, 0.8, 2.0, 'left', -1);
    buildTeakDoor('door_right', 1.24, 0.8, 2.0, 'right', 1);

    // 2. PLUSH PASTEL SAGE-MINT L-SHAPED SOFA (Halo Pastel Living Room Style!)
    const sofaGroup = new THREE.Group();
    sofaGroup.name = 'sage_l_sofa';
    sofaGroup.position.set(0.32, 0, 0.95);
    root.add(sofaGroup);

    const sofaPaintedStyle: PaintedHeroStyle = {
      topColorHex: 0xa4dcc8,
      shadowColorHex: 0x67a692,
      grainMode: 'fabric',
      sheenStrength: 0.3,
      sunBeamStrength: 0.12,
    };

    // Honey-oak tapered legs
    const legGeo = new THREE.CylinderGeometry(0.038, 0.028, 0.09, 10);
    const legCoords: Array<[number, number]> = [
      [-0.95, 0.28],
      [-0.95, -0.28],
      [0.95, 0.28],
      [0.95, -0.28],
      [-0.08, 0.28],
    ];
    for (const [lx, lz] of legCoords) {
      addHeroMesh(legGeo.clone(), 0xd89c62, sofaGroup, {
        pos: [lx, 0.045, lz],
        outlineColorHex: 0xa66e46,
        paintedStyle: {grainMode: 'wood', shadowColorHex: 0xb07542, sheenStrength: 0.24},
      });
    }
    legGeo.dispose();

    // Base plinth frame (pastel sage-mint linen)
    addHeroMesh(createRoundedBoxGeometry(2.04, 0.2, 0.68, 8, 2, 4, 0.035), 0x82c4b0, sofaGroup, {
      pos: [0, 0.18, 0],
      outlineColorHex: 0x528876,
      paintedStyle: sofaPaintedStyle,
    });

    // Deformable left chaise cushion
    addDeformableCushion(0.88, 0.17, 0.68, 0x8dceb9, sofaGroup, [-0.56, 0.34, 0.02], 0.14, -0.24, {
      outlineColorHex: 0x528876,
      paintedStyle: sofaPaintedStyle,
    });

    // Deformable right main seat cushion
    addDeformableCushion(1.06, 0.19, 0.64, 0x8dceb9, sofaGroup, [0.44, 0.36, -0.02], 0.16, 0.76, {
      outlineColorHex: 0x528876,
      paintedStyle: sofaPaintedStyle,
    });

    // Right-side front armrest
    addHeroMesh(createRoundedBoxGeometry(1.16, 0.36, 0.14, 8, 3, 2, 0.04), 0x84c6b2, sofaGroup, {
      pos: [0.42, 0.44, 0.29],
      outlineColorHex: 0x528876,
      paintedStyle: {
        ...sofaPaintedStyle,
        topColorHex: 0xaae0ce,
        sheenStrength: 0.34,
      },
    });

    // Backrest rail behind right cushion
    addHeroMesh(createRoundedBoxGeometry(1.24, 0.26, 0.13, 8, 3, 2, 0.04), 0x80c2ae, sofaGroup, {
      pos: [0.36, 0.56, -0.28],
      outlineColorHex: 0x528876,
      paintedStyle: {
        ...sofaPaintedStyle,
        topColorHex: 0xaae0ce,
        sheenStrength: 0.32,
      },
    });

    // Pastel buttercream-yellow & peach-cream linen throw pillows
    addHeroMesh(createRoundedBoxGeometry(0.38, 0.24, 0.12, 6, 4, 3, 0.05), 0xfbe08a, sofaGroup, {
      pos: [0.22, 0.57, -0.15],
      rot: [0.2, -0.18, -0.15],
      outlineColorHex: 0xb8964e,
      paintedStyle: {
        topColorHex: 0xf7cf7e,
        shadowColorHex: 0xb88635,
        grainMode: 'fabric',
        sheenStrength: 0.28,
      },
    });
    addHeroMesh(createRoundedBoxGeometry(0.32, 0.22, 0.11, 6, 4, 3, 0.05), 0xf4ead8, sofaGroup, {
      pos: [0.68, 0.56, -0.14],
      rot: [0.16, 0.14, 0.12],
      outlineColorHex: 0xa6947c,
      paintedStyle: {
        topColorHex: 0xfff8ec,
        shadowColorHex: 0xd1c1a8,
        grainMode: 'fabric',
        sheenStrength: 0.25,
      },
    });

    // 3. HONEY-OAK & CERAMIC COFFEE TABLE OCCLUDER (Halo Pastel Style)
    const tableGroup = new THREE.Group();
    tableGroup.name = 'wooden_coffee_table';
    tableGroup.position.set(-1.16, 0, 0.84);
    root.add(tableGroup);

    const woodTableStyle: PaintedHeroStyle = {
      topColorHex: 0xf7c992,
      shadowColorHex: 0xc28650,
      grainMode: 'wood',
      sheenStrength: 0.34,
      sunBeamStrength: 0.14,
    };

    // Cream woven shadow plinth
    addHeroMesh(createRoundedBoxGeometry(1.06, 0.07, 0.54, 6, 2, 4, 0.02), 0xf9eed8, tableGroup, {
      pos: [0, 0.035, 0],
      outlineColorHex: 0xa66e46,
      paintedStyle: {shadowColorHex: 0xdccaa8, sheenStrength: 0.2},
    });
    // Honey-oak table body
    addHeroMesh(createRoundedBoxGeometry(1.12, 0.29, 0.6, 8, 4, 4, 0.06), 0xe6ad72, tableGroup, {
      pos: [0, 0.215, 0],
      outlineColorHex: 0xa66e46,
      paintedStyle: woodTableStyle,
    });
    // Sunlit honey-oak tabletop cap
    addHeroMesh(createRoundedBoxGeometry(1.08, 0.05, 0.56, 8, 2, 4, 0.02), 0xf3bf85, tableGroup, {
      pos: [0, 0.365, 0],
      outlineColorHex: 0xa66e46,
      paintedStyle: {
        topColorHex: 0xfad4a0,
        shadowColorHex: 0xc98d56,
        grainMode: 'wood',
        sheenStrength: 0.36,
        sunBeamStrength: 0.14,
      },
    });
    // Cream & peach-coral art books on table
    addHeroMesh(createRoundedBoxGeometry(0.36, 0.085, 0.25, 4, 2, 4, 0.015), 0xfff5e2, tableGroup, {
      pos: [0.22, 0.43, 0.02],
      rot: [0, 0.08, 0],
      outlineColorHex: 0xb0967a,
      paintedStyle: {shadowColorHex: 0xe2d0b4, sheenStrength: 0.3},
    });
    addHeroMesh(createRoundedBoxGeometry(0.3, 0.055, 0.22, 4, 2, 4, 0.012), 0xf4a488, tableGroup, {
      pos: [0.2, 0.495, -0.02],
      rot: [0, -0.1, 0],
      outlineColorHex: 0xb87058,
      paintedStyle: {shadowColorHex: 0xd68468, sheenStrength: 0.32},
    });
    // Pastel peach ceramic planter with mini succulent
    addHeroMesh(new THREE.CylinderGeometry(0.115, 0.09, 0.15, 14), 0xf2a484, tableGroup, {
      pos: [-0.18, 0.46, 0.05],
      outlineColorHex: 0xb87058,
      paintedStyle: {topColorHex: 0xfac0a4, shadowColorHex: 0xd48366, sheenStrength: 0.28},
    });
    addHeroMesh(new THREE.SphereGeometry(0.11, 12, 10), 0x629660, tableGroup, {
      pos: [-0.18, 0.56, 0.05],
      outlineColorHex: 0x3b613a,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0x84bd7c, shadowColorHex: 0x457044, sheenStrength: 0.25},
    });

    // 4. COMPOSITE 3D HONEY-OAK & CREAM PLASTER STAIRCASE (Orbit 3D / 3/4 / High-Angle ONLY!)
    const stairsGroup = new THREE.Group();
    stairsGroup.name = 'living_stairs_3d_staircase';
    stairsGroup.visible = false;
    orbitOnlyGroups.push(stairsGroup);
    root.add(stairsGroup);

    const STAIR_INK = 0x734728;
    const RAIL_INK = 0x6b4125;
    const PLASTER_INK = 0xa3927b;

    const stairTreadStyle: PaintedHeroStyle = {
      topColorHex: 0xe3ac74,
      shadowColorHex: 0xa66b3a,
      grainMode: 'wood',
      sheenStrength: 0.32,
      sunBeamStrength: 0.12,
    };

    const stairRiserStyle: PaintedHeroStyle = {
      topColorHex: 0xd4965b,
      shadowColorHex: 0x965d30,
      grainMode: 'wood',
      sheenStrength: 0.22,
      sunBeamStrength: 0.08,
    };

    const oakRailStyle: PaintedHeroStyle = {
      topColorHex: 0xdba068,
      shadowColorHex: 0x945c32,
      grainMode: 'wood',
      sheenStrength: 0.34,
      sunBeamStrength: 0.12,
    };

    const plasterBalustradeStyle: PaintedHeroStyle = {
      topColorHex: 0xfbf4e8,
      shadowColorHex: 0xd9cbb6,
      grainMode: 'none',
      sheenStrength: 0.18,
      sunBeamStrength: 0.08,
    };

    // 4a. Non-overlapping walkable 3D oak stair treads + solid risers
    const treadThickness = 0.046;
    for (const step of LIVING_STAIRS_STEPS) {
      const riserH = step.riserHeight + 0.04;
      const bodyCenterY = step.topY - treadThickness - riserH * 0.5 + 0.01;
      const riserGeo = createRoundedBoxGeometry(
        Math.max(0.14, step.width - 0.015),
        riserH,
        Math.max(0.14, step.depth - 0.015),
        4,
        2,
        2,
        0.012,
      );
      addHeroMesh(riserGeo, 0xc7894f, stairsGroup, {
        pos: [step.x, Math.max(riserH * 0.5, bodyCenterY), step.z],
        outlineColorHex: STAIR_INK,
        supportsProjection: false,
        paintedStyle: stairRiserStyle,
      });

      const nosingGeo = createRoundedBoxGeometry(
        step.width + 0.012,
        treadThickness,
        step.depth + 0.016,
        4,
        2,
        3,
        0.014,
      );
      addHeroMesh(nosingGeo, 0xd89b60, stairsGroup, {
        pos: [step.x, step.topY - treadThickness * 0.5, step.z],
        outlineColorHex: STAIR_INK,
        supportsProjection: false,
        paintedStyle: stairTreadStyle,
      });
    }

    addHeroMesh(createRoundedBoxGeometry(0.54, 0.64, 0.42, 4, 2, 3, 0.02), 0xf2e8d8, stairsGroup, {
      pos: [3.68, 0.32, -1.52],
      outlineColorHex: PLASTER_INK,
      supportsProjection: false,
      paintedStyle: plasterBalustradeStyle,
    });

    const buildSlopedRail = (
      startArr: [number, number, number],
      endArr: [number, number, number],
      thickness: number,
      height: number,
      addStringerSkirt: boolean,
    ) => {
      const p0 = new THREE.Vector3(...startArr);
      const p1 = new THREE.Vector3(...endArr);
      const dir = new THREE.Vector3().subVectors(p1, p0);
      const length = dir.length();
      const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);

      const railSeg = new THREE.Group();
      railSeg.position.copy(mid);
      const xAxis = dir.clone().normalize();
      const upRef = new THREE.Vector3(0, 1, 0);
      const zAxis = new THREE.Vector3().crossVectors(xAxis, upRef).normalize();
      const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
      const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
      railSeg.quaternion.setFromRotationMatrix(basis);
      stairsGroup.add(railSeg);

      addHeroMesh(
        createRoundedBoxGeometry(length + 0.08, height * 0.72, thickness + 0.03, 8, 2, 3, 0.028),
        0xcf9157,
        railSeg,
        {
          pos: [0, height * 0.14, 0],
          outlineColorHex: RAIL_INK,
          supportsProjection: false,
          paintedStyle: oakRailStyle,
        },
      );

      if (addStringerSkirt) {
        addHeroMesh(
          createRoundedBoxGeometry(length + 0.02, height * 1.15, thickness * 0.82, 6, 2, 2, 0.02),
          0xbd7f48,
          railSeg,
          {
            pos: [0, -height * 0.72, 0],
            outlineColorHex: RAIL_INK,
            supportsProjection: false,
            paintedStyle: oakRailStyle,
          },
        );
      }
    };

    const upperRailDef = LIVING_STAIRS_HANDRAILS[0];
    const lowerRailDef = LIVING_STAIRS_HANDRAILS[1];
    buildSlopedRail(upperRailDef.start, upperRailDef.end, upperRailDef.thickness, upperRailDef.height, false);
    buildSlopedRail(lowerRailDef.start, lowerRailDef.end, lowerRailDef.thickness, lowerRailDef.height, false);

    const buildNewelColumn = (cx: number, topY: number, cz: number, postW: number) => {
      addHeroMesh(createRoundedBoxGeometry(postW + 0.04, 0.14, postW + 0.04, 4, 2, 2, 0.015), 0xe8dcc8, stairsGroup, {
        pos: [cx, 0.07, cz],
        outlineColorHex: PLASTER_INK,
        supportsProjection: false,
        paintedStyle: plasterBalustradeStyle,
      });
      const colH = Math.max(0.24, topY - 0.14);
      addHeroMesh(createRoundedBoxGeometry(postW, colH, postW, 4, 2, 2, 0.018), 0xf5ecdc, stairsGroup, {
        pos: [cx, 0.14 + colH * 0.5, cz],
        outlineColorHex: PLASTER_INK,
        supportsProjection: false,
        paintedStyle: plasterBalustradeStyle,
      });
      addHeroMesh(
        createRoundedBoxGeometry(postW + 0.05, 0.09, postW + 0.05, 4, 2, 2, 0.02),
        0xcf9157,
        stairsGroup,
        {
          pos: [cx, topY + 0.02, cz],
          outlineColorHex: RAIL_INK,
          supportsProjection: false,
          paintedStyle: oakRailStyle,
        },
      );
    };

    buildNewelColumn(upperRailDef.end[0], upperRailDef.end[1] - 0.04, upperRailDef.end[2], 0.17);
    buildNewelColumn(lowerRailDef.end[0], lowerRailDef.end[1] - 0.04, lowerRailDef.end[2], 0.18);

    addHeroMesh(createRoundedBoxGeometry(0.14, 0.56, 0.34, 4, 2, 2, 0.016), 0xf5ecdc, stairsGroup, {
      pos: [3.18, 0.34, -1.09],
      rot: [0, 0.72, 0],
      outlineColorHex: PLASTER_INK,
      supportsProjection: false,
      paintedStyle: plasterBalustradeStyle,
    });
  } else if (roomId === 'living_sofa') {
    const SOFA_INK = 0x2f4d61;
    const TABLE_INK = 0x5c3924;
    const TERRA_INK = 0x8f462c;
    const CREAM_INK = 0x99876e;

    // Warm tropical-editorial coastal slate-teal velvet sofa matching living_sofa_halo_modern
    const sofaGradient: PaintedHeroStyle = {
      rightColorHex: 0x4b7894,
      topColorHex: 0x72a1bc,
      topRightColorHex: 0x6796b3,
      shadowColorHex: 0x34586e,
      sheenColorHex: 0xc2deed,
      grainMode: 'fabric',
      sheenStrength: 0.28,
      sunBeamStrength: 0.14,
      gradMinX: -1.6,
      gradMaxX: 1.6,
    };

    const walnutTableStyle: PaintedHeroStyle = {
      topColorHex: 0xc28a5e,
      shadowColorHex: 0x754a2e,
      grainMode: 'wood',
      sheenStrength: 0.36,
      sunBeamStrength: 0.12,
    };

    // 1. COASTAL SLATE-TEAL 3-SEATER SOFA (Cleanly centered in front of the arched frangipani garden window)
    const sofaGroup = new THREE.Group();
    sofaGroup.name = 'teal_3seat_sofa';
    sofaGroup.position.set(0, 0, -0.78);
    root.add(sofaGroup);

    const legGeo = new THREE.CylinderGeometry(0.055, 0.044, 0.15, 12);
    for (const [lx, lz] of [
      [-1.36, 0.30],
      [1.36, 0.30],
      [-1.36, -0.30],
      [1.36, -0.30],
    ]) {
      addHeroMesh(legGeo.clone(), 0x8f5d3c, sofaGroup, {
        pos: [lx, 0.075, lz],
        outlineColorHex: TABLE_INK,
        supportsProjection: false,
        paintedStyle: walnutTableStyle,
      });
    }
    legGeo.dispose();

    // Base apron (bright pastel sky-blue)
    addHeroMesh(createRoundedBoxGeometry(3.02, 0.32, 0.80, 10, 2, 4, 0.04), 0x86bee0, sofaGroup, {
      pos: [0, 0.31, 0],
      outlineColorHex: 0x5c8db0,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xaad6f0,
        shadowColorHex: 0x679dc2,
        sheenColorHex: 0xe4f4fc,
        grainMode: 'fabric',
        sheenStrength: 0.3,
        sunBeamStrength: 0.14,
      },
    });

    // Left & right rounded armrests
    addHeroMesh(createRoundedBoxGeometry(0.32, 0.90, 0.84, 6, 4, 4, 0.085), 0x8bc3e5, sofaGroup, {
      pos: [-1.46, 0.60, 0.02],
      outlineColorHex: 0x5c8db0,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xb0daf2,
        shadowColorHex: 0x6ba1c4,
        sheenColorHex: 0xe8f6fd,
        grainMode: 'fabric',
        sheenStrength: 0.3,
        sunBeamStrength: 0.14,
      },
    });
    addHeroMesh(createRoundedBoxGeometry(0.32, 0.90, 0.84, 6, 4, 4, 0.085), 0x84bce0, sofaGroup, {
      pos: [1.46, 0.60, 0.02],
      outlineColorHex: 0x5c8db0,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xa8d4ee,
        shadowColorHex: 0x659ac0,
        sheenColorHex: 0xe4f3fc,
        grainMode: 'fabric',
        sheenStrength: 0.28,
        sunBeamStrength: 0.1,
      },
    });

    // Tall plush pastel sky-blue backrest
    addHeroMesh(createRoundedBoxGeometry(2.82, 0.96, 0.22, 10, 4, 3, 0.08), 0x88c0e2, sofaGroup, {
      pos: [0, 1.12, -0.31],
      outlineColorHex: 0x5c8db0,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xadd8f2,
        shadowColorHex: 0x699fc2,
        sheenColorHex: 0xe8f6fd,
        grainMode: 'fabric',
        sheenStrength: 0.3,
        sunBeamStrength: 0.14,
      },
    });

    // 3 Individual Deformable Pastel Sky-Blue Seat Cushions
    for (const [cx, dip] of [
      [-0.89, 0.17],
      [0, 0.19],
      [0.89, 0.17],
    ] as Array<[number, number]>) {
      const cMesh = addDeformableCushion(0.87, 0.22, 0.74, 0x91c8e8, sofaGroup, [cx, 0.58, 0.07], dip, cx, {
        outlineColorHex: 0x5c8db0,
        paintedStyle: {
          topColorHex: 0xb6dff5,
          shadowColorHex: 0x70a5c8,
          sheenColorHex: 0xecf8fe,
          grainMode: 'fabric',
          sheenStrength: 0.3,
          sunBeamStrength: 0.14,
        },
      });
      managedMeshes.find((m) => m.mesh === cMesh)!.supportsProjection = false;
    }

    // Pastel peach-coral & buttercream linen throw pillows
    addHeroMesh(createRoundedBoxGeometry(0.50, 0.50, 0.16, 6, 6, 3, 0.085), 0xf8ad92, sofaGroup, {
      pos: [-1.02, 0.89, -0.11],
      rot: [-0.14, 0.18, 0.18],
      outlineColorHex: 0xc27b64,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xfcc8b4,
        shadowColorHex: 0xd98a70,
        grainMode: 'fabric',
        sheenStrength: 0.28,
      },
    });
    addHeroMesh(createRoundedBoxGeometry(0.52, 0.52, 0.16, 6, 6, 3, 0.09), 0xfff5de, sofaGroup, {
      pos: [1.02, 0.89, -0.11],
      rot: [-0.14, -0.18, -0.16],
      outlineColorHex: 0xbca686,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xfffcf2,
        shadowColorHex: 0xe6d6b8,
        grainMode: 'fabric',
        sheenStrength: 0.26,
      },
    });

    // 2. FOREGROUND WALNUT WOODEN COFFEE TABLE OCCLUDER
    const tableGroup = new THREE.Group();
    tableGroup.name = 'sofa_coffee_table';
    tableGroup.position.set(0, 0, 0.78);
    root.add(tableGroup);

    const oakTableStyle = walnutTableStyle;
    const MINT_INK = 0x4f786c;

    // 4 slightly splayed walnut legs
    const tLegGeo = new THREE.CylinderGeometry(0.05, 0.036, 0.40, 10);
    const tLegs: Array<[number, number, number]> = [
      [-0.78, 0.19, 0.10],
      [0.78, 0.19, -0.10],
      [-0.78, -0.19, 0.10],
      [0.78, -0.19, -0.10],
    ];
    for (const [lx, lz, tiltZ] of tLegs) {
      addHeroMesh(tLegGeo.clone(), 0xcf9162, tableGroup, {
        pos: [lx, 0.19, lz],
        rot: [0, 0, tiltZ],
        outlineColorHex: TABLE_INK,
        supportsProjection: false,
        paintedStyle: oakTableStyle,
      });
    }
    tLegGeo.dispose();

    // Tabletop plank (honey-oak with wavy wood grain & sunlit bevel)
    addHeroMesh(createRoundedBoxGeometry(1.90, 0.11, 0.58, 8, 2, 4, 0.03), 0xd49566, tableGroup, {
      pos: [0, 0.40, 0],
      outlineColorHex: TABLE_INK,
      supportsProjection: false,
      paintedStyle: oakTableStyle,
    });
    // Two pastel picture books & sunny cream mug on top
    addHeroMesh(createRoundedBoxGeometry(0.44, 0.058, 0.32, 4, 2, 4, 0.014), 0x89a9df, tableGroup, {
      pos: [-0.42, 0.482, 0.02],
      rot: [0, 0.14, 0],
      outlineColorHex: 0x556e9c,
      supportsProjection: false,
      paintedStyle: {shadowColorHex: 0x6280b5, sheenStrength: 0.34},
    });
    addHeroMesh(createRoundedBoxGeometry(0.44, 0.062, 0.32, 4, 2, 4, 0.014), 0x93d4bc, tableGroup, {
      pos: [0.06, 0.485, 0.01],
      rot: [0, -0.18, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {shadowColorHex: 0x66aa91, sheenStrength: 0.34},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.088, 0.08, 0.16, 14), 0xfff3d8, tableGroup, {
      pos: [0.58, 0.535, 0.02],
      outlineColorHex: 0x9c7b38,
      supportsProjection: false,
      paintedStyle: {shadowColorHex: 0xdbc59b, sheenColorHex: 0xffffff, sheenStrength: 0.48},
    });
  } else if (roomId === 'bedroom_cozy') {
    const WOOD_INK = 0x7a4c32;
    const CORAL_INK = 0xb5543c;
    const LAVENDER_INK = 0x625a8f;
    const MINT_INK = 0x4d826c;
    const GOLD_INK = 0x9c7b38;

    const oakStyle: PaintedHeroStyle = {
      topColorHex: 0xebbe94,
      shadowColorHex: 0xa66945,
      grainMode: 'wood',
      sheenStrength: 0.36,
      sunBeamStrength: 0.12,
    };

    // 1. 3D COZY SQUISHY BED (Kasur + selimut + 2 bantal empuk)
    const bedGroup = new THREE.Group();
    bedGroup.name = 'cozy_3d_bed';
    bedGroup.position.set(0.25, 0, -0.78);
    root.add(bedGroup);

    // 4 tapered warm oak bed legs
    const bedLegGeo = new THREE.CylinderGeometry(0.05, 0.038, 0.18, 10);
    for (const [lx, lz] of [
      [-1.08, 0.52],
      [1.08, 0.52],
      [-1.08, -0.52],
      [1.08, -0.52],
    ]) {
      addHeroMesh(bedLegGeo.clone(), 0xcf9162, bedGroup, {
        pos: [lx, 0.09, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    bedLegGeo.dispose();

    // Wooden bed frame base
    addHeroMesh(createRoundedBoxGeometry(2.34, 0.22, 1.24, 8, 2, 4, 0.04), 0xd49668, bedGroup, {
      pos: [0, 0.26, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });

    // Rounded slatted oak headboard + subtle pastel inner panel
    addHeroMesh(createRoundedBoxGeometry(2.38, 0.96, 0.14, 10, 4, 2, 0.065), 0xd6996a, bedGroup, {
      pos: [0, 0.72, -0.58],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(2.04, 0.58, 0.04, 6, 3, 2, 0.03), 0xf6dfab, bedGroup, {
      pos: [0, 0.78, -0.505],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {shadowColorHex: 0xd9bb77, grainMode: 'wood', sheenStrength: 0.24},
    });

    // Low rounded footboard trim
    addHeroMesh(createRoundedBoxGeometry(2.36, 0.34, 0.11, 8, 2, 2, 0.04), 0xd6996a, bedGroup, {
      pos: [0, 0.38, 0.59],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });

    // Deformable squishy cream mattress + sky-lavender quilt blanket
    const mattressMesh = addDeformableCushion(
      2.18,
      0.28,
      1.08,
      0xfdf3de,
      bedGroup,
      [0, 0.50, 0.02],
      0.17,
      0.25,
      {
        outlineColorHex: GOLD_INK,
        paintedStyle: {
          topColorHex: 0xfffaf0,
          shadowColorHex: 0xdccaa5,
          grainMode: 'fabric',
          sheenStrength: 0.26,
          sunBeamStrength: 0.12,
        },
      },
    );
    managedMeshes.find((m) => m.mesh === mattressMesh)!.supportsProjection = false;

    // Deformable pastel lavender-blue & coral-peach folded quilt over front half of mattress
    const quiltMesh = addDeformableCushion(
      2.22,
      0.16,
      0.74,
      0x9bb2e6,
      bedGroup,
      [0, 0.61, 0.19],
      0.16,
      0.25,
      {
        outlineColorHex: LAVENDER_INK,
        paintedStyle: {
          topColorHex: 0xb4c7f2,
          shadowColorHex: 0x7087be,
          grainMode: 'fabric',
          sheenStrength: 0.3,
          sunBeamStrength: 0.14,
        },
      },
    );
    managedMeshes.find((m) => m.mesh === quiltMesh)!.supportsProjection = false;

    // Warm peach-coral turned-down duvet stripe across middle
    addHeroMesh(createRoundedBoxGeometry(2.24, 0.11, 0.22, 10, 3, 4, 0.045), 0xf6906c, bedGroup, {
      pos: [0, 0.66, -0.14],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffab89,
        shadowColorHex: 0xcf6344,
        grainMode: 'fabric',
        sheenStrength: 0.32,
      },
    });

    // Two plump pastel pillows leaning cleanly against the headboard (storybook upright silhouette, not chunky 3D bricks)
    addHeroMesh(createRoundedBoxGeometry(0.76, 0.34, 0.15, 8, 4, 4, 0.07), 0xfce078, bedGroup, {
      pos: [-0.46, 0.77, -0.36],
      rot: [0.10, 0.03, 0.03],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffec9c,
        shadowColorHex: 0xd9b348,
        grainMode: 'fabric',
        sheenStrength: 0.3,
        creaseStrength: 0.22,
      },
    });
    addHeroMesh(createRoundedBoxGeometry(0.76, 0.34, 0.15, 8, 4, 4, 0.07), 0x9cd8bd, bedGroup, {
      pos: [0.46, 0.77, -0.36],
      rot: [0.10, -0.03, -0.03],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xb7ebd4,
        shadowColorHex: 0x6eaf92,
        grainMode: 'fabric',
        sheenStrength: 0.3,
        creaseStrength: 0.22,
      },
    });

    // 2. 3D BEDSIDE NIGHTSTAND + GLOWING LAMP + ALARM CLOCK + BOOKS (Left of bed)
    const standGroup = new THREE.Group();
    standGroup.name = 'bedroom_nightstand';
    standGroup.position.set(-1.52, 0, -0.82);
    root.add(standGroup);

    const nsLegGeo = new THREE.CylinderGeometry(0.036, 0.026, 0.14, 10);
    for (const [lx, lz] of [
      [-0.28, 0.22],
      [0.28, 0.22],
      [-0.28, -0.22],
      [0.28, -0.22],
    ]) {
      addHeroMesh(nsLegGeo.clone(), 0xc98b5d, standGroup, {
        pos: [lx, 0.07, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    nsLegGeo.dispose();

    // Nightstand cabinet box + mint drawer + yellow knob
    addHeroMesh(createRoundedBoxGeometry(0.74, 0.56, 0.56, 6, 4, 4, 0.045), 0xd49668, standGroup, {
      pos: [0, 0.40, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.58, 0.20, 0.04, 4, 2, 2, 0.018), 0xa8dec2, standGroup, {
      pos: [0, 0.50, 0.275],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xc2eed7, shadowColorHex: 0x7cb699, sheenStrength: 0.28},
    });
    addHeroMesh(new THREE.SphereGeometry(0.042, 12, 10), 0xfbe06c, standGroup, {
      pos: [0, 0.50, 0.31],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.42},
    });
    // Stacked pastel books tucked on lower shelf front
    addHeroMesh(createRoundedBoxGeometry(0.42, 0.075, 0.28, 4, 2, 4, 0.015), 0x82a7de, standGroup, {
      pos: [-0.04, 0.24, 0.16],
      rot: [0, 0.08, 0],
      outlineColorHex: LAVENDER_INK,
      supportsProjection: false,
      paintedStyle: {shadowColorHex: 0x5c7eb4, sheenStrength: 0.3},
    });

    // Cute glowing bedside lamp on nightstand
    addHeroMesh(new THREE.CylinderGeometry(0.09, 0.125, 0.18, 14), 0x8cc9b3, standGroup, {
      pos: [-0.14, 0.77, -0.02],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.45},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 10), 0xdfbe72, standGroup, {
      pos: [-0.14, 0.90, -0.02],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.14, 0.24, 0.26, 16), 0xfff0b2, standGroup, {
      pos: [-0.14, 1.04, -0.02],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xfff9d6,
        shadowColorHex: 0xe6c770,
        sheenColorHex: 0xffffff,
        sheenStrength: 0.48,
      },
    });

    // Pastel coral alarm clock with twin brass bells
    addHeroMesh(new THREE.CylinderGeometry(0.095, 0.095, 0.075, 16), 0xf48469, standGroup, {
      pos: [0.19, 0.775, 0.08],
      rot: [Math.PI * 0.5, 0, -0.18],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.42},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.072, 0.072, 0.082, 16), 0xfff8e6, standGroup, {
      pos: [0.19, 0.775, 0.085],
      rot: [Math.PI * 0.5, 0, -0.18],
      addOutline: false,
      supportsProjection: false,
    });
    for (const bellX of [-0.055, 0.055]) {
      addHeroMesh(new THREE.SphereGeometry(0.032, 10, 8), 0xf7cf63, standGroup, {
        pos: [0.19 + bellX, 0.87, 0.08],
        outlineColorHex: GOLD_INK,
        supportsProjection: false,
        paintedStyle: {sheenStrength: 0.45},
      });
    }

    // 3. 3D INTERACTIVE TOY CHEST (Peti Mainan dengan tutup engsel buka-tutup) + WOODEN BLOCKS
    const chestGroup = new THREE.Group();
    chestGroup.name = 'bedroom_toy_chest';
    chestGroup.position.set(1.52, 0, 0.74);
    chestGroup.rotation.y = -0.05;
    root.add(chestGroup);

    // Chest box body
    addHeroMesh(createRoundedBoxGeometry(0.84, 0.42, 0.48, 6, 3, 4, 0.035), 0xf7d87c, chestGroup, {
      pos: [0, 0.21, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffe89e,
        shadowColorHex: 0xd1aa4e,
        grainMode: 'wood',
        sheenStrength: 0.34,
      },
    });
    // Colorful toys peeking inside chest when lid opens
    addHeroMesh(new THREE.SphereGeometry(0.11, 14, 12), 0xf48269, chestGroup, {
      pos: [-0.18, 0.34, 0.02],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.4},
    });
    addHeroMesh(createRoundedBoxGeometry(0.16, 0.16, 0.16, 4, 4, 4, 0.02), 0x8cc9b3, chestGroup, {
      pos: [0.14, 0.34, 0.0],
      rot: [0.1, 0.4, 0.15],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });
    // Hinged coral wooden chest lid (opens smoothly upward on X axis via Buka Peti)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.42, -0.24);
    chestGroup.add(lidPivot);
    addHeroMesh(createRoundedBoxGeometry(0.88, 0.09, 0.52, 6, 2, 4, 0.03), 0xf38b6a, lidPivot, {
      pos: [0, 0.045, 0.24],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffaa8c,
        shadowColorHex: 0xc95e42,
        grainMode: 'wood',
        sheenStrength: 0.38,
      },
    });
    doors.push({
      pivot: lidPivot,
      closedAngle: 0,
      openAngle: -1.15,
      axis: 'x',
    });

    // Foreground wooden stacking blocks & plush star cushion on left side of oval rug
    const toysGroup = new THREE.Group();
    toysGroup.name = 'bedroom_rug_toys';
    toysGroup.position.set(-1.42, 0, 0.78);
    root.add(toysGroup);
    addHeroMesh(createRoundedBoxGeometry(0.22, 0.22, 0.22, 4, 4, 4, 0.025), 0x9cd8bd, toysGroup, {
      pos: [-0.14, 0.11, 0.04],
      rot: [0, 0.28, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {grainMode: 'wood', sheenStrength: 0.34},
    });
    addHeroMesh(createRoundedBoxGeometry(0.22, 0.22, 0.22, 4, 4, 4, 0.025), 0xf69273, toysGroup, {
      pos: [0.12, 0.11, -0.02],
      rot: [0, -0.22, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {grainMode: 'wood', sheenStrength: 0.34},
    });
    addHeroMesh(createRoundedBoxGeometry(0.20, 0.20, 0.20, 4, 4, 4, 0.025), 0xb8a4e3, toysGroup, {
      pos: [-0.02, 0.31, 0.01],
      rot: [0, 0.14, 0],
      outlineColorHex: LAVENDER_INK,
      supportsProjection: false,
      paintedStyle: {grainMode: 'wood', sheenStrength: 0.36},
    });
    addHeroMesh(new THREE.OctahedronGeometry(0.21, 1), 0xfee06d, toysGroup, {
      pos: [0.44, 0.14, 0.14],
      rot: [0.2, 0.4, 0.15],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {grainMode: 'fabric', sheenStrength: 0.32},
    });
  } else if (roomId === 'kitchen_sunny') {
    const WOOD_INK = 0x734a33;
    const SAGE_INK = 0x637352;
    const CORAL_INK = 0xb54b35;
    const METAL_INK = 0x5d7280;
    const GOLD_INK = 0x9c7b38;

    const butcherBlockStyle: PaintedHeroStyle = {
      topColorHex: 0xf0c194,
      shadowColorHex: 0xa46642,
      grainMode: 'wood',
      sheenStrength: 0.4,
      sunBeamStrength: 0.12,
    };
    const sageCabinetStyle: PaintedHeroStyle = {
      topColorHex: 0xe6edd6,
      shadowColorHex: 0xb1be9c,
      grainMode: 'wood',
      sheenStrength: 0.26,
      sunBeamStrength: 0.1,
    };

    // 1. 3D KITCHEN SINK COUNTER (Wastafel Dapur di bawah jendela + 2 pintu kabinet engsel)
    const sinkGroup = new THREE.Group();
    sinkGroup.name = 'kitchen_3d_sink_counter';
    sinkGroup.position.set(0.1, 0, -1.25);
    root.add(sinkGroup);

    // Lower sage-cream cabinet body
    addHeroMesh(createRoundedBoxGeometry(2.64, 0.88, 0.72, 8, 4, 4, 0.03), 0xdbe4c8, sinkGroup, {
      pos: [0, 0.44, 0],
      outlineColorHex: SAGE_INK,
      supportsProjection: false,
      paintedStyle: sageCabinetStyle,
    });
    // Toe-kick base plinth
    addHeroMesh(createRoundedBoxGeometry(2.58, 0.11, 0.66, 6, 2, 4, 0.015), 0xc7956a, sinkGroup, {
      pos: [0, 0.055, -0.02],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: butcherBlockStyle,
    });

    // Dark cabinet interior recess behind the 2 hinged under-sink doors
    const cabRecessGeo = new THREE.PlaneGeometry(1.12, 0.56);
    disposablesGeo.push(cabRecessGeo);
    const cabRecessMat = makeFlatHeroMat(0x7c8669);
    disposablesMat.push(cabRecessMat);
    const cabRecess = new THREE.Mesh(cabRecessGeo, cabRecessMat);
    cabRecess.position.set(0, 0.44, 0.362);
    cabRecess.visible = false;
    sinkGroup.add(cabRecess);

    // Two hinged interactive cabinet doors (open via Buka Kabinet)
    const buildCabDoor = (hingeX: number, side: 'left' | 'right') => {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0.44, 0.365);
      sinkGroup.add(pivot);
      const offsetX = side === 'left' ? 0.27 : -0.27;
      addHeroMesh(createRoundedBoxGeometry(0.52, 0.58, 0.04, 4, 3, 2, 0.018), 0xedf2df, pivot, {
        pos: [offsetX, 0, 0.02],
        outlineColorHex: SAGE_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0xf7faed, shadowColorHex: 0xc2ccb0, sheenStrength: 0.28},
      });
      // Little wooden knob
      addHeroMesh(new THREE.SphereGeometry(0.032, 10, 8), 0xd49668, pivot, {
        pos: [side === 'left' ? 0.44 : -0.44, 0.04, 0.055],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: {sheenStrength: 0.4},
      });
      doors.push({
        pivot,
        closedAngle: 0,
        openAngle: side === 'left' ? -1.25 : 1.25,
        axis: 'y',
        recessMesh: cabRecess,
      });
    };
    buildCabDoor(-0.56, 'left');
    buildCabDoor(0.56, 'right');

    // Side cabinet drawers (left & right of sink doors)
    for (const sideX of [-0.94, 0.94]) {
      for (const dy of [0.28, 0.60]) {
        addHeroMesh(createRoundedBoxGeometry(0.56, 0.24, 0.04, 4, 2, 2, 0.018), 0xedf2df, sinkGroup, {
          pos: [sideX, dy, 0.368],
          outlineColorHex: SAGE_INK,
          supportsProjection: false,
          paintedStyle: {shadowColorHex: 0xc2ccb0, sheenStrength: 0.26},
        });
        addHeroMesh(createRoundedBoxGeometry(0.16, 0.035, 0.03, 4, 2, 2, 0.01), 0xd49668, sinkGroup, {
          pos: [sideX, dy, 0.40],
          outlineColorHex: WOOD_INK,
          supportsProjection: false,
        });
      }
    }

    // Warm butcher-block wooden countertop
    addHeroMesh(createRoundedBoxGeometry(2.76, 0.11, 0.80, 10, 2, 4, 0.03), 0xd49666, sinkGroup, {
      pos: [0, 0.935, 0.02],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: butcherBlockStyle,
    });

    // Recessed glossy ceramic sink rim & sky-blue water basin
    addHeroMesh(createRoundedBoxGeometry(0.92, 0.06, 0.56, 8, 2, 4, 0.025), 0xfffaf0, sinkGroup, {
      pos: [0, 1.0, 0.02],
      outlineColorHex: METAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.48},
    });
    addHeroMesh(createRoundedBoxGeometry(0.76, 0.03, 0.42, 6, 2, 4, 0.015), 0xa9e0eb, sinkGroup, {
      pos: [0, 1.022, 0.02],
      outlineColorHex: METAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xd1f4fa, sheenColorHex: 0xffffff, sheenStrength: 0.55},
    });

    // Gooseneck shiny silver faucet
    addHeroMesh(new THREE.CylinderGeometry(0.034, 0.042, 0.26, 12), 0xd3e0e8, sinkGroup, {
      pos: [0, 1.14, -0.20],
      outlineColorHex: METAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.55},
    });
    addHeroMesh(new THREE.TorusGeometry(0.10, 0.026, 10, 16, Math.PI), 0xd3e0e8, sinkGroup, {
      pos: [0, 1.26, -0.10],
      rot: [0, Math.PI * 0.5, 0],
      outlineColorHex: METAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.55},
    });

    // Kitchen counter knick-knacks: coral soap dispenser, utensil crock & stacked pastel plates
    addHeroMesh(new THREE.CylinderGeometry(0.055, 0.065, 0.19, 12), 0xf48469, sinkGroup, {
      pos: [0.62, 1.09, -0.06],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.44},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.09, 0.08, 0.21, 14), 0xfbe078, sinkGroup, {
      pos: [-0.88, 1.10, -0.08],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.38},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.18, 0.16, 0.045, 16), 0x9cd8bd, sinkGroup, {
      pos: [0.98, 1.015, 0.05],
      outlineColorHex: SAGE_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.4},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.16, 0.14, 0.04, 16), 0xf9b79c, sinkGroup, {
      pos: [0.98, 1.055, 0.05],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.4},
    });

    // 2. 3D WOODEN DINING TABLE (Meja Makan) + 2 CHAIRS (with squishy seat cushion) + DISHES
    const diningGroup = new THREE.Group();
    diningGroup.name = 'kitchen_3d_dining_set';
    diningGroup.position.set(-0.22, 0, 0.72);
    root.add(diningGroup);

    // 4 splayed caramel-oak dining table legs
    const dtLegGeo = new THREE.CylinderGeometry(0.052, 0.038, 0.66, 10);
    for (const [lx, lz, tz] of [
      [-0.78, 0.30, 0.08],
      [0.78, 0.30, -0.08],
      [-0.78, -0.30, 0.08],
      [0.78, -0.30, -0.08],
    ]) {
      addHeroMesh(dtLegGeo.clone(), 0xc48558, diningGroup, {
        pos: [lx, 0.33, lz],
        rot: [0, 0, tz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: butcherBlockStyle,
      });
    }
    dtLegGeo.dispose();

    // Chunky Bluey wooden dining tabletop with wavy wood grain & glossy sunlit bevel
    addHeroMesh(createRoundedBoxGeometry(1.88, 0.12, 0.84, 10, 3, 4, 0.04), 0xcf9162, diningGroup, {
      pos: [0, 0.69, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: butcherBlockStyle,
    });

    // Dining props on table: coral fruit bowl, apples, ceramic teapot, pastel mugs & pancakes
    addHeroMesh(new THREE.CylinderGeometry(0.20, 0.11, 0.11, 16), 0xf38669, diningGroup, {
      pos: [-0.46, 0.805, -0.04],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.42},
    });
    addHeroMesh(new THREE.SphereGeometry(0.072, 12, 10), 0xe85a4f, diningGroup, {
      pos: [-0.51, 0.88, -0.02],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.48},
    });
    addHeroMesh(new THREE.SphereGeometry(0.07, 12, 10), 0xf8b24c, diningGroup, {
      pos: [-0.40, 0.88, -0.06],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.48},
    });
    // Cream ceramic teapot
    addHeroMesh(new THREE.SphereGeometry(0.13, 14, 12), 0xfff6e3, diningGroup, {
      pos: [0.06, 0.87, -0.08],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.5},
    });
    addHeroMesh(new THREE.SphereGeometry(0.045, 10, 8), 0x9cd8bd, diningGroup, {
      pos: [0.06, 1.0, -0.08],
      outlineColorHex: SAGE_INK,
      supportsProjection: false,
    });
    // Plate of golden pancakes & two pastel mugs
    addHeroMesh(new THREE.CylinderGeometry(0.18, 0.16, 0.03, 16), 0xfffaf0, diningGroup, {
      pos: [0.48, 0.765, 0.08],
      outlineColorHex: METAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.125, 0.13, 0.065, 16), 0xebb15d, diningGroup, {
      pos: [0.48, 0.81, 0.08],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xf7cb79, sheenStrength: 0.34},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.062, 0.056, 0.12, 12), 0x9cd8bd, diningGroup, {
      pos: [0.22, 0.81, 0.16],
      outlineColorHex: SAGE_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.42},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.062, 0.056, 0.12, 12), 0xfbe078, diningGroup, {
      pos: [-0.14, 0.81, 0.18],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.42},
    });

    // Right Dining Chair (with deformable squishy coral cushion for Duduk di Meja!)
    const rightChair = new THREE.Group();
    rightChair.position.set(1.14, 0, 0);
    diningGroup.add(rightChair);
    const chLegGeo = new THREE.CylinderGeometry(0.032, 0.026, 0.40, 10);
    for (const [lx, lz] of [
      [-0.22, 0.22],
      [0.22, 0.22],
      [-0.22, -0.22],
      [0.22, -0.22],
    ]) {
      addHeroMesh(chLegGeo.clone(), 0xc48558, rightChair, {
        pos: [lx, 0.20, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: butcherBlockStyle,
      });
    }
    addHeroMesh(createRoundedBoxGeometry(0.54, 0.07, 0.52, 6, 2, 4, 0.02), 0xd49668, rightChair, {
      pos: [0, 0.41, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: butcherBlockStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.09, 0.56, 0.50, 4, 4, 4, 0.03), 0xd49668, rightChair, {
      pos: [0.24, 0.70, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: butcherBlockStyle,
    });
    const chairCushionMesh = addDeformableCushion(
      0.48,
      0.11,
      0.46,
      0xf68a65,
      rightChair,
      [-0.02, 0.49, 0],
      0.09,
      0.92,
      {
        outlineColorHex: CORAL_INK,
        paintedStyle: {
          topColorHex: 0xffa885,
          shadowColorHex: 0xc95e40,
          grainMode: 'fabric',
          sheenStrength: 0.34,
        },
      },
    );
    managedMeshes.find((m) => m.mesh === chairCushionMesh)!.supportsProjection = false;

    // Matching Left Dining Chair
    const leftChair = new THREE.Group();
    leftChair.position.set(-1.14, 0, 0);
    diningGroup.add(leftChair);
    for (const [lx, lz] of [
      [-0.22, 0.22],
      [0.22, 0.22],
      [-0.22, -0.22],
      [0.22, -0.22],
    ]) {
      addHeroMesh(chLegGeo.clone(), 0xc48558, leftChair, {
        pos: [lx, 0.20, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: butcherBlockStyle,
      });
    }
    chLegGeo.dispose();
    addHeroMesh(createRoundedBoxGeometry(0.54, 0.07, 0.52, 6, 2, 4, 0.02), 0xd49668, leftChair, {
      pos: [0, 0.41, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: butcherBlockStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.09, 0.56, 0.50, 4, 4, 4, 0.03), 0xd49668, leftChair, {
      pos: [-0.24, 0.70, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: butcherBlockStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.48, 0.10, 0.46, 6, 3, 4, 0.035), 0x9cd8bd, leftChair, {
      pos: [0.02, 0.49, 0],
      outlineColorHex: SAGE_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xb7ebd4, shadowColorHex: 0x6eaf92, grainMode: 'fabric'},
    });
  } else if (roomId === 'bathroom_pastel') {
    const TUB_INK = 0x876f5c;
    const TEAL_INK = 0x4b7d73;
    const CORAL_INK = 0xb55540;
    const WOOD_INK = 0x7c5138;
    const GOLD_INK = 0xa87d2e;
    const METAL_INK = 0x5c7280;

    // 1. 3D PASTEL BATHTUB (Bak Mandi berbusa + Bebek Karet + Gelembung Sabun)
    const tubGroup = new THREE.Group();
    tubGroup.name = 'bathroom_3d_bathtub';
    tubGroup.position.set(-0.78, 0, -0.62);
    root.add(tubGroup);

    // 4 cute rounded wooden clawfoot legs
    const tubLegGeo = new THREE.SphereGeometry(0.08, 12, 10);
    for (const [lx, lz] of [
      [-0.78, 0.32],
      [0.78, 0.32],
      [-0.78, -0.32],
      [0.78, -0.32],
    ]) {
      addHeroMesh(tubLegGeo.clone(), 0xcf9366, tubGroup, {
        pos: [lx, 0.075, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: {grainMode: 'wood', sheenStrength: 0.32},
      });
    }
    tubLegGeo.dispose();

    // Glossy cream-white rounded bathtub hull + coral-peach pastel middle stripe
    addHeroMesh(createRoundedBoxGeometry(1.92, 0.56, 0.92, 12, 4, 6, 0.14), 0xfff8ec, tubGroup, {
      pos: [0, 0.38, 0],
      outlineColorHex: TUB_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffffff,
        shadowColorHex: 0xe0d1bd,
        sheenColorHex: 0xffffff,
        sheenStrength: 0.45,
        sunBeamStrength: 0.14,
      },
    });
    addHeroMesh(createRoundedBoxGeometry(1.94, 0.12, 0.94, 10, 2, 4, 0.04), 0xf5997e, tubGroup, {
      pos: [0, 0.36, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffb29a, shadowColorHex: 0xcc6b52, sheenStrength: 0.34},
    });
    // Gleaming rounded top porcelain rim
    addHeroMesh(createRoundedBoxGeometry(2.02, 0.09, 0.98, 12, 2, 6, 0.04), 0xffffff, tubGroup, {
      pos: [0, 0.66, 0],
      outlineColorHex: TUB_INK,
      supportsProjection: false,
      paintedStyle: {shadowColorHex: 0xe3d6c4, sheenColorHex: 0xffffff, sheenStrength: 0.52},
    });

    // Deformable bubbly aqua-foam bath surface (dipples when Masuk Bak Mandi / Riak Busa)
    const waterFoamMesh = addDeformableCushion(
      1.76,
      0.11,
      0.78,
      0xa2e3ec,
      tubGroup,
      [0, 0.66, 0],
      0.11,
      -0.78,
      {
        outlineColorHex: TEAL_INK,
        paintedStyle: {
          topColorHex: 0xd6f6fa,
          shadowColorHex: 0x6ec1cf,
          sheenColorHex: 0xffffff,
          sheenStrength: 0.52,
          sunBeamStrength: 0.14,
        },
      },
    );
    managedMeshes.find((m) => m.mesh === waterFoamMesh)!.supportsProjection = false;

    // Chrome bath faucet at left edge
    addHeroMesh(new THREE.CylinderGeometry(0.036, 0.044, 0.24, 12), 0xd5e2ea, tubGroup, {
      pos: [-0.88, 0.78, 0],
      outlineColorHex: METAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.55},
    });
    addHeroMesh(createRoundedBoxGeometry(0.22, 0.055, 0.06, 4, 2, 2, 0.02), 0xd5e2ea, tubGroup, {
      pos: [-0.79, 0.87, 0],
      outlineColorHex: METAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.55},
    });

    // Cute 3D Yellow Rubber Duck floating on bathwater!
    const duckGroup = new THREE.Group();
    duckGroup.position.set(0.46, 0.75, 0.08);
    duckGroup.rotation.y = -0.55;
    tubGroup.add(duckGroup);
    addHeroMesh(new THREE.SphereGeometry(0.115, 14, 12), 0xfee04d, duckGroup, {
      pos: [0, 0, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff08a, shadowColorHex: 0xdfb228, sheenStrength: 0.45},
    });
    addHeroMesh(new THREE.SphereGeometry(0.082, 14, 12), 0xfee04d, duckGroup, {
      pos: [-0.075, 0.11, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff08a, shadowColorHex: 0xdfb228, sheenStrength: 0.45},
    });
    addHeroMesh(new THREE.ConeGeometry(0.036, 0.08, 10), 0xf57e42, duckGroup, {
      pos: [-0.155, 0.105, 0],
      rot: [0, 0, Math.PI * 0.5],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });

    // Translucent glossy 3D soap bubbles cluster
    const bubbleSpecs: Array<[number, number, number, number]> = [
      [-0.42, 0.78, 0.18, 0.095],
      [-0.28, 0.84, 0.12, 0.068],
      [-0.50, 0.94, 0.05, 0.052],
      [0.14, 0.77, -0.14, 0.085],
      [0.24, 0.90, -0.08, 0.055],
    ];
    for (const [bx, by, bz, br] of bubbleSpecs) {
      addHeroMesh(new THREE.SphereGeometry(br, 14, 12), 0xe6f9ff, tubGroup, {
        pos: [bx, by, bz],
        opacity: 0.62,
        outlineColorHex: 0x7cb9c9,
        supportsProjection: false,
        paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.65},
      });
    }

    // 2. 3D BATHROOM SINK VANITY (Wastafel bawah cermin + 2 pintu lemari engsel)
    const vanityGroup = new THREE.Group();
    vanityGroup.name = 'bathroom_3d_vanity';
    vanityGroup.position.set(1.28, 0, -0.82);
    root.add(vanityGroup);

    const vLegGeo = new THREE.CylinderGeometry(0.038, 0.03, 0.12, 10);
    for (const [lx, lz] of [
      [-0.52, 0.24],
      [0.52, 0.24],
      [-0.52, -0.24],
      [0.52, -0.24],
    ]) {
      addHeroMesh(vLegGeo.clone(), 0xcf9366, vanityGroup, {
        pos: [lx, 0.06, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: {grainMode: 'wood', sheenStrength: 0.3},
      });
    }
    vLegGeo.dispose();

    // Seafoam-teal vanity cabinet
    addHeroMesh(createRoundedBoxGeometry(1.24, 0.76, 0.64, 8, 4, 4, 0.04), 0x99d4c7, vanityGroup, {
      pos: [0, 0.49, 0],
      outlineColorHex: TEAL_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xb6e8dc,
        shadowColorHex: 0x6ba89b,
        grainMode: 'wood',
        sheenStrength: 0.32,
      },
    });

    // Interior recess behind vanity doors
    const vanRecessGeo = new THREE.PlaneGeometry(0.96, 0.56);
    disposablesGeo.push(vanRecessGeo);
    const vanRecessMat = makeFlatHeroMat(0x5f8f85);
    disposablesMat.push(vanRecessMat);
    const vanRecess = new THREE.Mesh(vanRecessGeo, vanRecessMat);
    vanRecess.position.set(0, 0.49, 0.322);
    vanRecess.visible = false;
    vanityGroup.add(vanRecess);

    const buildVanityDoor = (hingeX: number, side: 'left' | 'right') => {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0.49, 0.325);
      vanityGroup.add(pivot);
      const offsetX = side === 'left' ? 0.235 : -0.235;
      addHeroMesh(createRoundedBoxGeometry(0.45, 0.58, 0.038, 4, 3, 2, 0.018), 0xb4e6da, pivot, {
        pos: [offsetX, 0, 0.02],
        outlineColorHex: TEAL_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0xcdf2e9, shadowColorHex: 0x82bcae, sheenStrength: 0.32},
      });
      addHeroMesh(new THREE.SphereGeometry(0.032, 10, 8), 0xf8d86b, pivot, {
        pos: [side === 'left' ? 0.38 : -0.38, 0.05, 0.055],
        outlineColorHex: GOLD_INK,
        supportsProjection: false,
        paintedStyle: {sheenStrength: 0.45},
      });
      doors.push({
        pivot,
        closedAngle: 0,
        openAngle: side === 'left' ? -1.25 : 1.25,
        axis: 'y',
        recessMesh: vanRecess,
      });
    };
    buildVanityDoor(-0.48, 'left');
    buildVanityDoor(0.48, 'right');

    // Cream countertop + oval porcelain basin + faucet + soap & toothbrush cup
    addHeroMesh(createRoundedBoxGeometry(1.32, 0.09, 0.70, 8, 2, 4, 0.03), 0xfff8ec, vanityGroup, {
      pos: [0, 0.90, 0.02],
      outlineColorHex: TUB_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.48},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.28, 0.21, 0.14, 18), 0xffffff, vanityGroup, {
      pos: [0, 0.99, 0.04],
      outlineColorHex: TUB_INK,
      supportsProjection: false,
      paintedStyle: {shadowColorHex: 0xded2c1, sheenColorHex: 0xffffff, sheenStrength: 0.52},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.028, 0.034, 0.20, 12), 0xd5e2ea, vanityGroup, {
      pos: [0, 1.04, -0.22],
      outlineColorHex: METAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.55},
    });
    // Peach soap dispenser & sky-blue toothbrush cup
    addHeroMesh(new THREE.CylinderGeometry(0.052, 0.06, 0.16, 12), 0xf6987d, vanityGroup, {
      pos: [-0.44, 1.02, 0.04],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.44},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.055, 0.048, 0.13, 12), 0x8ec9e8, vanityGroup, {
      pos: [0.44, 1.01, 0.05],
      outlineColorHex: METAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.42},
    });

    // 3. 3D WOODEN BATH STOOL WITH ROLLED FLUFFY YELLOW TOWEL (Foreground left)
    const stoolGroup = new THREE.Group();
    stoolGroup.name = 'bathroom_bath_stool';
    stoolGroup.position.set(-1.38, 0, 0.76);
    root.add(stoolGroup);
    const sLegGeo = new THREE.CylinderGeometry(0.032, 0.025, 0.34, 10);
    for (const [lx, lz] of [
      [-0.16, 0.14],
      [0.16, 0.14],
      [-0.16, -0.14],
      [0.16, -0.14],
    ]) {
      addHeroMesh(sLegGeo.clone(), 0xcf9366, stoolGroup, {
        pos: [lx, 0.17, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: {grainMode: 'wood', sheenStrength: 0.3},
      });
    }
    sLegGeo.dispose();
    addHeroMesh(new THREE.CylinderGeometry(0.26, 0.25, 0.065, 18), 0xe2ab7d, stoolGroup, {
      pos: [0, 0.35, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xf2c499, grainMode: 'wood', sheenStrength: 0.38},
    });
    // Rolled fluffy yellow & coral bath towels on stool
    addHeroMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 14), 0xfee072, stoolGroup, {
      pos: [0, 0.46, 0.02],
      rot: [0, 0.24, Math.PI * 0.5],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {grainMode: 'fabric', sheenStrength: 0.3},
    });
  } else if (roomId === 'playground_sunny') {
    const WOOD_INK = 0x7c4e32;
    const CORAL_INK = 0xb84c35;
    const SKY_INK = 0x4b7899;
    const GOLD_INK = 0xa87c2a;
    const MINT_INK = 0x4b7f68;

    const oakStyle: PaintedHeroStyle = {
      topColorHex: 0xefbe8e,
      shadowColorHex: 0xb5794d,
      grainMode: 'wood',
      sheenStrength: 0.34,
      sunBeamStrength: 0.14,
    };

    // 1. 3D PLAYGROUND SLIDE (Perosotan Kayu & Koral di kiri tengah)
    const slideGroup = new THREE.Group();
    slideGroup.name = 'playground_3d_slide';
    slideGroup.position.set(-1.92, 0, -0.78);
    slideGroup.rotation.y = 0.36;
    root.add(slideGroup);

    // 4 honey-oak wooden tower posts
    const postGeo = createRoundedBoxGeometry(0.11, 1.38, 0.11, 4, 4, 4, 0.025);
    for (const [px, pz] of [
      [-0.36, 0.32],
      [0.36, 0.32],
      [-0.36, -0.32],
      [0.36, -0.32],
    ]) {
      addHeroMesh(postGeo.clone(), 0xd49666, slideGroup, {
        pos: [px, 0.69, pz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    postGeo.dispose();

    // Raised wooden platform deck + pastel safety rails + colorful top caps
    addHeroMesh(createRoundedBoxGeometry(0.86, 0.10, 0.78, 6, 2, 4, 0.03), 0xde9f6e, slideGroup, {
      pos: [0, 0.88, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    // Back & front safety rails
    addHeroMesh(createRoundedBoxGeometry(0.82, 0.11, 0.08, 6, 2, 2, 0.025), 0x9cd8bd, slideGroup, {
      pos: [0, 1.24, -0.32],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xb8ecd5, shadowColorHex: 0x6ea98e, sheenStrength: 0.36},
    });
    addHeroMesh(createRoundedBoxGeometry(0.82, 0.11, 0.08, 6, 2, 2, 0.025), 0xfee072, slideGroup, {
      pos: [0, 1.24, 0.32],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff09e, shadowColorHex: 0xd8b146, sheenStrength: 0.36},
    });
    // Cute pitched pastel canopy gable over slide platform
    addHeroMesh(createRoundedBoxGeometry(0.56, 0.08, 0.84, 6, 2, 4, 0.025), 0x8cc9e8, slideGroup, {
      pos: [-0.22, 1.50, 0],
      rot: [0, 0, 0.42],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xb4e0f7, shadowColorHex: 0x609ec0, sheenStrength: 0.42},
    });
    addHeroMesh(createRoundedBoxGeometry(0.56, 0.08, 0.84, 6, 2, 4, 0.025), 0x8cc9e8, slideGroup, {
      pos: [0.22, 1.50, 0],
      rot: [0, 0, -0.42],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xb4e0f7, shadowColorHex: 0x609ec0, sheenStrength: 0.42},
    });

    // Left climbing ladder rails + 3 pastel steps
    const ladderRailGeo = createRoundedBoxGeometry(0.08, 1.02, 0.08, 3, 4, 3, 0.02);
    for (const lz of [-0.20, 0.20]) {
      addHeroMesh(ladderRailGeo.clone(), 0xd49666, slideGroup, {
        pos: [-0.56, 0.46, lz],
        rot: [0, 0, -0.34],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    ladderRailGeo.dispose();
    for (const [rx, ry] of [
      [-0.64, 0.24],
      [-0.56, 0.48],
      [-0.48, 0.72],
    ]) {
      addHeroMesh(createRoundedBoxGeometry(0.09, 0.06, 0.44, 3, 2, 4, 0.02), 0xfee072, slideGroup, {
        pos: [rx, ry, 0],
        outlineColorHex: GOLD_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0xfff09e, shadowColorHex: 0xd8b146, sheenStrength: 0.36},
      });
    }

    // Smooth glossy coral-orange angled slide chute with raised side guard walls
    addHeroMesh(createRoundedBoxGeometry(1.18, 0.08, 0.56, 8, 2, 4, 0.03), 0xf67c5c, slideGroup, {
      pos: [0.82, 0.48, 0],
      rot: [0, 0, -0.66],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffa488,
        shadowColorHex: 0xc9523b,
        sheenColorHex: 0xffe4d4,
        sheenStrength: 0.52,
        sunBeamStrength: 0.16,
      },
    });
    for (const gz of [-0.26, 0.26]) {
      addHeroMesh(createRoundedBoxGeometry(1.18, 0.14, 0.06, 8, 2, 2, 0.025), 0xf89172, slideGroup, {
        pos: [0.82, 0.55, gz],
        rot: [0, 0, -0.66],
        outlineColorHex: CORAL_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0xffb299, shadowColorHex: 0xcc5940, sheenStrength: 0.44},
      });
    }
    // Rounded landing foot at bottom of slide chute
    addHeroMesh(createRoundedBoxGeometry(0.28, 0.08, 0.56, 4, 2, 4, 0.03), 0xf67c5c, slideGroup, {
      pos: [1.34, 0.09, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffa488, shadowColorHex: 0xc9523b, sheenStrength: 0.46},
    });

    // 2. 3D SQUISHY PARK BENCH (Bangku Taman di kanan tengah untuk Duduk di Bangku)
    const benchGroup = new THREE.Group();
    benchGroup.name = 'playground_3d_bench';
    benchGroup.position.set(1.18, 0, -0.64);
    root.add(benchGroup);

    const bLegGeo = createRoundedBoxGeometry(0.09, 0.42, 0.09, 3, 3, 3, 0.02);
    for (const [lx, lz] of [
      [-0.58, 0.24],
      [0.58, 0.24],
      [-0.58, -0.24],
      [0.58, -0.24],
    ]) {
      addHeroMesh(bLegGeo.clone(), 0xcf9162, benchGroup, {
        pos: [lx, 0.21, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    bLegGeo.dispose();

    // Wooden seat base & curved sky-blue slatted backrest + side armrests
    addHeroMesh(createRoundedBoxGeometry(1.36, 0.08, 0.62, 8, 2, 4, 0.03), 0xd99b6c, benchGroup, {
      pos: [0, 0.41, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    for (const bx of [-0.62, 0.62]) {
      addHeroMesh(createRoundedBoxGeometry(0.09, 0.58, 0.09, 3, 3, 3, 0.025), 0xcf9162, benchGroup, {
        pos: [bx, 0.68, -0.26],
        rot: [-0.12, 0, 0],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(0.10, 0.08, 0.56, 3, 2, 4, 0.025), 0xd99b6c, benchGroup, {
        pos: [bx, 0.64, 0.02],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    for (const by of [0.68, 0.88]) {
      addHeroMesh(createRoundedBoxGeometry(1.30, 0.14, 0.07, 8, 2, 2, 0.025), 0x8cc9e8, benchGroup, {
        pos: [0, by, -0.27],
        rot: [-0.12, 0, 0],
        outlineColorHex: SKY_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0xb2dff7, shadowColorHex: 0x629ec0, sheenStrength: 0.36},
      });
    }
    // Deformable squishy butter-yellow park bench cushion
    const benchCushion = addDeformableCushion(
      1.18,
      0.13,
      0.52,
      0xfee072,
      benchGroup,
      [0, 0.50, 0.02],
      0.11,
      1.18,
      {
        outlineColorHex: GOLD_INK,
        paintedStyle: {
          topColorHex: 0xfff09e,
          shadowColorHex: 0xd8b146,
          grainMode: 'fabric',
          sheenStrength: 0.34,
        },
      },
    );
    managedMeshes.find((m) => m.mesh === benchCushion)!.supportsProjection = false;

    // 3. 3D MINI SEESAW (Jungkat-Jungkit di kiri depan)
    const seesawGroup = new THREE.Group();
    seesawGroup.name = 'playground_3d_seesaw';
    seesawGroup.position.set(-1.82, 0, 0.64);
    seesawGroup.rotation.y = 0.16;
    root.add(seesawGroup);

    // Rounded coral fulcrum base
    addHeroMesh(new THREE.CylinderGeometry(0.11, 0.22, 0.34, 14), 0xf67c5c, seesawGroup, {
      pos: [0, 0.17, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffa488, shadowColorHex: 0xc9523b, sheenStrength: 0.42},
    });
    // Tilted wooden seesaw plank + colorful seats & handles
    const beamPivot = new THREE.Group();
    beamPivot.position.set(0, 0.36, 0);
    beamPivot.rotation.z = 0.14;
    seesawGroup.add(beamPivot);
    addHeroMesh(createRoundedBoxGeometry(1.32, 0.08, 0.22, 8, 2, 3, 0.025), 0xde9f6e, beamPivot, {
      pos: [0, 0, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.24, 0.06, 0.24, 4, 2, 4, 0.025), 0x9cd8bd, beamPivot, {
      pos: [-0.52, 0.06, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xb8ecd5, shadowColorHex: 0x6ea98e},
    });
    addHeroMesh(createRoundedBoxGeometry(0.24, 0.06, 0.24, 4, 2, 4, 0.025), 0xfee072, beamPivot, {
      pos: [0.52, 0.06, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff09e, shadowColorHex: 0xd8b146},
    });
    for (const hx of [-0.34, 0.34]) {
      addHeroMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10), 0x8cc9e8, beamPivot, {
        pos: [hx, 0.14, 0],
        outlineColorHex: SKY_INK,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.05, 0.05, 0.24, 2, 2, 4, 0.02), 0xf67c5c, beamPivot, {
        pos: [hx, 0.24, 0],
        outlineColorHex: CORAL_INK,
        supportsProjection: false,
      });
    }

    // 4. INTERACTIVE 3D SANDBOX TOY CHEST (Kotak Mainan Taman berengsel + Ember & Bola)
    const boxGroup = new THREE.Group();
    boxGroup.name = 'playground_3d_toybox';
    boxGroup.position.set(1.94, 0, 0.56);
    boxGroup.rotation.y = -0.34;
    root.add(boxGroup);

    addHeroMesh(createRoundedBoxGeometry(0.76, 0.38, 0.48, 6, 3, 4, 0.035), 0x8cc9e8, boxGroup, {
      pos: [0, 0.19, 0],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xb2dff7, shadowColorHex: 0x5d9ac0, grainMode: 'wood', sheenStrength: 0.34},
    });
    const boxRecessGeo = new THREE.PlaneGeometry(0.64, 0.36);
    disposablesGeo.push(boxRecessGeo);
    const boxRecessMat = makeFlatHeroMat(0x527d96);
    disposablesMat.push(boxRecessMat);
    const boxRecess = new THREE.Mesh(boxRecessGeo, boxRecessMat);
    boxRecess.rotation.x = -Math.PI * 0.5;
    boxRecess.position.set(0, 0.382, 0);
    boxRecess.visible = false;
    boxGroup.add(boxRecess);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.38, -0.23);
    boxGroup.add(lidPivot);
    addHeroMesh(createRoundedBoxGeometry(0.82, 0.08, 0.52, 6, 2, 4, 0.03), 0xfee072, lidPivot, {
      pos: [0, 0.04, 0.23],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff09e, shadowColorHex: 0xd8b146, sheenStrength: 0.38},
    });
    addHeroMesh(createRoundedBoxGeometry(0.18, 0.05, 0.05, 3, 2, 2, 0.015), 0xf67c5c, lidPivot, {
      pos: [0, 0.04, 0.50],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    doors.push({
      pivot: lidPivot,
      closedAngle: 0,
      openAngle: -1.16,
      axis: 'x',
      recessMesh: boxRecess,
    });

    // Cute coral sand bucket & pastel playground ball beside toy box
    addHeroMesh(new THREE.CylinderGeometry(0.11, 0.085, 0.18, 14), 0xf67c5c, boxGroup, {
      pos: [-0.56, 0.09, 0.14],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffa488, shadowColorHex: 0xc9523b, sheenStrength: 0.44},
    });
    addHeroMesh(new THREE.SphereGeometry(0.15, 16, 14), 0x9cd8bd, boxGroup, {
      pos: [-0.36, 0.15, 0.34],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xc2f2dc, shadowColorHex: 0x6ba88d, sheenColorHex: 0xffffff, sheenStrength: 0.52},
    });
  } else if (roomId === 'gym_pastel') {
    const WOOD_INK = 0x7a5036;
    const CORAL_INK = 0xb54b38;
    const TEAL_INK = 0x45746e;
    const SLATE_INK = 0x4b5c69;
    const GOLD_INK = 0xa87c2a;
    const SKY_INK = 0x4b7899;

    const oakStyle: PaintedHeroStyle = {
      topColorHex: 0xefbe8e,
      shadowColorHex: 0xb5794d,
      grainMode: 'wood',
      sheenStrength: 0.34,
    };

    // 1. 3D PASTEL TREADMILL (Treadmill 3D di kiri tengah)
    const treadGroup = new THREE.Group();
    treadGroup.name = 'gym_3d_treadmill';
    treadGroup.position.set(-1.68, 0, -0.66);
    treadGroup.rotation.y = 0.42;
    root.add(treadGroup);

    // Cream & coral running deck base + dark slate-teal belt
    addHeroMesh(createRoundedBoxGeometry(0.76, 0.13, 1.44, 6, 2, 8, 0.04), 0xfff5e4, treadGroup, {
      pos: [0, 0.08, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffffff, shadowColorHex: 0xdccbb0, sheenStrength: 0.42},
    });
    addHeroMesh(createRoundedBoxGeometry(0.58, 0.04, 1.24, 4, 2, 6, 0.015), 0x627a85, treadGroup, {
      pos: [0, 0.15, 0.04],
      outlineColorHex: SLATE_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0x809ba8, shadowColorHex: 0x495f69, sheenStrength: 0.34},
    });
    // Front coral motor hood
    addHeroMesh(createRoundedBoxGeometry(0.78, 0.18, 0.30, 6, 3, 4, 0.05), 0xf67f60, treadGroup, {
      pos: [0, 0.14, -0.60],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffa68a, shadowColorHex: 0xc9543c, sheenStrength: 0.46},
    });
    // Twin upright support bars & side handrails
    for (const ux of [-0.34, 0.34]) {
      addHeroMesh(createRoundedBoxGeometry(0.075, 1.06, 0.08, 3, 4, 3, 0.025), 0xfff5e4, treadGroup, {
        pos: [ux, 0.64, -0.52],
        rot: [0.16, 0, 0],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: {sheenStrength: 0.42},
      });
      addHeroMesh(createRoundedBoxGeometry(0.07, 0.07, 0.56, 3, 2, 4, 0.025), 0xf67f60, treadGroup, {
        pos: [ux, 0.94, -0.22],
        outlineColorHex: CORAL_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0xffa68a, shadowColorHex: 0xc9543c, sheenStrength: 0.44},
      });
    }
    // Angled pastel display console + bright screen & buttons
    addHeroMesh(createRoundedBoxGeometry(0.76, 0.28, 0.18, 6, 3, 3, 0.045), 0xf67f60, treadGroup, {
      pos: [0, 1.15, -0.44],
      rot: [-0.48, 0, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffa68a, shadowColorHex: 0xc9543c, sheenStrength: 0.44},
    });
    addHeroMesh(createRoundedBoxGeometry(0.56, 0.18, 0.04, 4, 2, 2, 0.015), 0xa4def5, treadGroup, {
      pos: [0, 1.17, -0.35],
      rot: [-0.48, 0, 0],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xd6f4ff, shadowColorHex: 0x73b6d4, sheenColorHex: 0xffffff, sheenStrength: 0.58},
    });

    // 2. 3D SQUISHY WEIGHT BENCH + BARBELL RACK (Bangku Angkat Beban di tengah-kanan)
    const gymBench = new THREE.Group();
    gymBench.name = 'gym_3d_bench';
    gymBench.position.set(0.62, 0, -0.68);
    root.add(gymBench);

    // Sturdy pastel slate-teal frame legs
    const gLegGeo = createRoundedBoxGeometry(0.085, 0.36, 0.085, 3, 3, 3, 0.02);
    for (const [lx, lz] of [
      [-0.50, 0.20],
      [0.50, 0.20],
      [-0.50, -0.20],
      [0.50, -0.20],
    ]) {
      addHeroMesh(gLegGeo.clone(), 0x7d99a6, gymBench, {
        pos: [lx, 0.18, lz],
        outlineColorHex: SLATE_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0x9eb8c4, shadowColorHex: 0x5b7682, sheenStrength: 0.38},
      });
    }
    gLegGeo.dispose();

    // Base rail under cushion
    addHeroMesh(createRoundedBoxGeometry(1.24, 0.08, 0.44, 6, 2, 4, 0.025), 0xd49666, gymBench, {
      pos: [0, 0.36, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    // Deformable squishy pastel-teal weight bench pad (for Duduk di Bangku Gym!)
    const gymPad = addDeformableCushion(
      1.22,
      0.13,
      0.46,
      0x8bd1c3,
      gymBench,
      [0, 0.45, 0],
      0.10,
      0.62,
      {
        outlineColorHex: TEAL_INK,
        paintedStyle: {
          topColorHex: 0xb1e8dc,
          shadowColorHex: 0x5ea698,
          grainMode: 'fabric',
          sheenStrength: 0.42,
        },
      },
    );
    managedMeshes.find((m) => m.mesh === gymPad)!.supportsProjection = false;

    // Rear Barbell Uprights + 3D Pastel Barbell with Coral & Yellow Weight Plates
    for (const rx of [-0.46, 0.46]) {
      addHeroMesh(createRoundedBoxGeometry(0.08, 0.98, 0.08, 3, 4, 3, 0.02), 0x7d99a6, gymBench, {
        pos: [rx, 0.50, -0.28],
        outlineColorHex: SLATE_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0x9eb8c4, shadowColorHex: 0x5b7682, sheenStrength: 0.4},
      });
    }
    // Chrome-pastel barbell shaft
    addHeroMesh(new THREE.CylinderGeometry(0.026, 0.026, 1.54, 12), 0xd8e4eb, gymBench, {
      pos: [0, 0.96, -0.28],
      rot: [0, 0, Math.PI * 0.5],
      outlineColorHex: SLATE_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.58},
    });
    // Inner coral weight plates & outer butter-yellow plates
    for (const side of [-1, 1]) {
      addHeroMesh(new THREE.CylinderGeometry(0.21, 0.21, 0.075, 18), 0xf67f60, gymBench, {
        pos: [side * 0.62, 0.96, -0.28],
        rot: [0, 0, Math.PI * 0.5],
        outlineColorHex: CORAL_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0xffa68a, shadowColorHex: 0xc9543c, sheenStrength: 0.44},
      });
      addHeroMesh(new THREE.CylinderGeometry(0.155, 0.155, 0.065, 18), 0xfee072, gymBench, {
        pos: [side * 0.71, 0.96, -0.28],
        rot: [0, 0, Math.PI * 0.5],
        outlineColorHex: GOLD_INK,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0xfff09e, shadowColorHex: 0xd8b146, sheenStrength: 0.44},
      });
    }

    // 3. INTERACTIVE 3D GYM LOCKER (Loker Gym berengsel di kanan)
    const lockerGroup = new THREE.Group();
    lockerGroup.name = 'gym_3d_locker';
    lockerGroup.position.set(1.94, 0, -0.74);
    lockerGroup.rotation.y = -0.22;
    root.add(lockerGroup);

    // Honey-oak plinth base & top cap
    addHeroMesh(createRoundedBoxGeometry(0.76, 0.10, 0.56, 6, 2, 4, 0.025), 0xd49666, lockerGroup, {
      pos: [0, 0.05, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.76, 1.38, 0.54, 6, 4, 4, 0.04), 0x9cd8bd, lockerGroup, {
      pos: [0, 0.78, 0],
      outlineColorHex: TEAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xb9eed6, shadowColorHex: 0x6ea98e, sheenStrength: 0.36},
    });
    addHeroMesh(createRoundedBoxGeometry(0.80, 0.08, 0.58, 6, 2, 4, 0.025), 0xd49666, lockerGroup, {
      pos: [0, 1.50, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });

    // Dark locker interior recess revealed when Buka Loker is clicked
    const lockerRecessGeo = new THREE.PlaneGeometry(0.60, 1.20);
    disposablesGeo.push(lockerRecessGeo);
    const lockerRecessMat = makeFlatHeroMat(0x527d72);
    disposablesMat.push(lockerRecessMat);
    const lockerRecess = new THREE.Mesh(lockerRecessGeo, lockerRecessMat);
    lockerRecess.position.set(0, 0.78, 0.272);
    lockerRecess.visible = false;
    lockerGroup.add(lockerRecess);

    const lockerDoorPivot = new THREE.Group();
    lockerDoorPivot.position.set(0.32, 0.78, 0.275);
    lockerGroup.add(lockerDoorPivot);
    addHeroMesh(createRoundedBoxGeometry(0.64, 1.24, 0.045, 4, 4, 2, 0.02), 0xb4e8d2, lockerDoorPivot, {
      pos: [-0.32, 0, 0.02],
      outlineColorHex: TEAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xcff5e5, shadowColorHex: 0x80bda3, sheenStrength: 0.38},
    });
    // Cute vent slots + golden locker handle
    for (const vy of [0.36, 0.28, 0.20]) {
      addHeroMesh(createRoundedBoxGeometry(0.34, 0.032, 0.025, 3, 2, 2, 0.01), 0x6ea98e, lockerDoorPivot, {
        pos: [-0.32, vy, 0.048],
        outlineColorHex: TEAL_INK,
        supportsProjection: false,
      });
    }
    addHeroMesh(createRoundedBoxGeometry(0.05, 0.18, 0.05, 2, 3, 2, 0.02), 0xfee072, lockerDoorPivot, {
      pos: [-0.54, 0.02, 0.065],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {sheenStrength: 0.48},
    });
    doors.push({
      pivot: lockerDoorPivot,
      closedAngle: 0,
      openAngle: 1.22,
      axis: 'y',
      recessMesh: lockerRecess,
    });

    // 4. FOREGROUND 3D DUMBBELLS, KETTLEBELL & YOGA BALL
    const weightsGroup = new THREE.Group();
    weightsGroup.name = 'gym_3d_weights';
    weightsGroup.position.set(-1.62, 0, 0.74);
    root.add(weightsGroup);

    const buildDumbbell = (dx: number, dz: number, rotY: number, endHex: number, inkHex: number) => {
      const db = new THREE.Group();
      db.position.set(dx, 0.095, dz);
      db.rotation.y = rotY;
      weightsGroup.add(db);
      addHeroMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.26, 10), 0xfff5e4, db, {
        rot: [0, 0, Math.PI * 0.5],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
      });
      for (const sx of [-0.13, 0.13]) {
        addHeroMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), endHex, db, {
          pos: [sx, 0, 0],
          rot: [0, 0, Math.PI * 0.5],
          outlineColorHex: inkHex,
          supportsProjection: false,
          paintedStyle: {sheenStrength: 0.44},
        });
      }
    };
    buildDumbbell(-0.14, 0.06, 0.35, 0xf67f60, CORAL_INK);
    buildDumbbell(0.20, 0.16, -0.45, 0x8cc9e8, SKY_INK);

    // Sunny butter-yellow kettlebell
    addHeroMesh(new THREE.SphereGeometry(0.125, 14, 12), 0xfee072, weightsGroup, {
      pos: [0.06, 0.12, -0.18],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff09e, shadowColorHex: 0xd8b146, sheenStrength: 0.48},
    });
    addHeroMesh(new THREE.TorusGeometry(0.075, 0.024, 10, 18, Math.PI), 0xfee072, weightsGroup, {
      pos: [0.06, 0.22, -0.18],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });

    // Foreground-right pastel stability yoga ball & coral water bottle
    const ballGroup = new THREE.Group();
    ballGroup.name = 'gym_3d_yoga_ball';
    ballGroup.position.set(1.66, 0, 0.74);
    root.add(ballGroup);
    addHeroMesh(new THREE.SphereGeometry(0.24, 18, 16), 0x8cc9e8, ballGroup, {
      pos: [0, 0.24, 0],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xc2e9fc,
        shadowColorHex: 0x5c9ac0,
        sheenColorHex: 0xffffff,
        sheenStrength: 0.56,
      },
    });
    addHeroMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 12), 0xf67f60, ballGroup, {
      pos: [-0.36, 0.11, 0.12],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.5},
    });
  } else if (roomId === 'pool_sunny') {
    const POOL_INK = 0x3b7c94;
    const STONE_INK = 0x8f6b51;
    const CORAL_INK = 0xb84e3d;
    const WOOD_INK = 0x7c4e32;
    const GOLD_INK = 0xa87c2a;
    const MINT_INK = 0x487d6b;
    const METAL_INK = 0x5a7382;

    const oakStyle: PaintedHeroStyle = {
      topColorHex: 0xefbe8e,
      shadowColorHex: 0xb5794d,
      grainMode: 'wood',
      sheenStrength: 0.36,
      sunBeamStrength: 0.14,
    };

    // 1. 3D PASTEL SWIMMING POOL (Kolam Renang 3D beriak + Tangga + Pelampung + Bola Pantai)
    // Placed cleanly behind Popo (z = -1.08, front rim at z = -0.50) so characters stand dry on the patio deck!
    const poolGroup = new THREE.Group();
    poolGroup.name = 'pool_3d_basin';
    poolGroup.position.set(-0.62, 0, -1.08);
    root.add(poolGroup);

    // Outer sunlit cream-apricot stone pool wall + wide turquoise mosaic tile band
    addHeroMesh(createRoundedBoxGeometry(2.38, 0.28, 1.12, 12, 3, 8, 0.07), 0xfff3dd, poolGroup, {
      pos: [0, 0.14, 0],
      outlineColorHex: STONE_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfffaf0, shadowColorHex: 0xdec7a6, sheenStrength: 0.38},
    });
    addHeroMesh(createRoundedBoxGeometry(2.41, 0.12, 1.15, 10, 2, 6, 0.03), 0x64cde0, poolGroup, {
      pos: [0, 0.14, 0],
      outlineColorHex: POOL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0x98e7f5, shadowColorHex: 0x3ea0b8, sheenStrength: 0.48},
    });
    // Chunky cream-apricot stone coping rim (rear & side edges slightly framed around bright water)
    addHeroMesh(createRoundedBoxGeometry(2.46, 0.075, 1.20, 12, 2, 8, 0.035), 0xffe4c4, poolGroup, {
      pos: [0, 0.29, 0],
      outlineColorHex: STONE_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff2df, shadowColorHex: 0xd9b893, sheenStrength: 0.44},
    });

    // Deformable shimmering aqua-turquoise pool water surface (raised cleanly at rim height so blue water gleams!)
    const poolWaterMesh = addDeformableCushion(
      2.18,
      0.11,
      0.96,
      0x58d4ea,
      poolGroup,
      [0, 0.325, 0],
      0.11,
      -0.62,
      {
        outlineColorHex: POOL_INK,
        paintedStyle: {
          topColorHex: 0xbaf4fc,
          shadowColorHex: 0x36a2bd,
          sheenColorHex: 0xffffff,
          sheenStrength: 0.66,
          sunBeamStrength: 0.2,
        },
      },
    );
    managedMeshes.find((m) => m.mesh === poolWaterMesh)!.supportsProjection = false;

    // 3D Curved Chrome Pool Ladder on the left rim
    for (const lz of [-0.16, 0.16]) {
      addHeroMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 10), 0xdce8f0, poolGroup, {
        pos: [-1.08, 0.46, lz],
        outlineColorHex: METAL_INK,
        supportsProjection: false,
        paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.6},
      });
      addHeroMesh(new THREE.TorusGeometry(0.11, 0.024, 10, 16, Math.PI), 0xdce8f0, poolGroup, {
        pos: [-1.19, 0.73, lz],
        outlineColorHex: METAL_INK,
        supportsProjection: false,
        paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.6},
      });
      addHeroMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 10), 0xdce8f0, poolGroup, {
        pos: [-1.30, 0.48, lz],
        outlineColorHex: METAL_INK,
        supportsProjection: false,
        paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.6},
      });
    }
    addHeroMesh(createRoundedBoxGeometry(0.08, 0.04, 0.36, 3, 2, 4, 0.015), 0xfee072, poolGroup, {
      pos: [-1.08, 0.40, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });

    // 3D Coral-Pink Inflatable Swim Ring (Pelampung Donat) tilted slightly toward camera so its silhouette pops!
    addHeroMesh(new THREE.TorusGeometry(0.24, 0.092, 14, 24), 0xff857a, poolGroup, {
      pos: [0.68, 0.43, 0.04],
      rot: [1.18, -0.14, 0.22],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffb8b0,
        shadowColorHex: 0xd4554c,
        sheenColorHex: 0xffffff,
        sheenStrength: 0.6,
      },
    });

    // 3D Sunny Beach Ball floating prominently on the left-center water
    addHeroMesh(new THREE.SphereGeometry(0.18, 16, 14), 0xfee072, poolGroup, {
      pos: [-0.66, 0.48, 0.08],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xfff5b3,
        shadowColorHex: 0xdcb032,
        sheenColorHex: 0xffffff,
        sheenStrength: 0.64,
      },
    });
    addHeroMesh(new THREE.TorusGeometry(0.175, 0.024, 8, 20), 0xf67c5c, poolGroup, {
      pos: [-0.66, 0.48, 0.08],
      rot: [0.35, 0.55, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });

    // 2. 3D POOLSIDE SUN LOUNGER & STRIPED PARASOL (Kursi Santai + Payung Pantai di kanan)
    const loungerGroup = new THREE.Group();
    loungerGroup.name = 'pool_3d_lounger';
    loungerGroup.position.set(1.56, 0, -0.62);
    loungerGroup.rotation.y = -0.36;
    root.add(loungerGroup);

    const lLegGeo = createRoundedBoxGeometry(0.075, 0.26, 0.075, 3, 2, 3, 0.02);
    for (const [lx, lz] of [
      [-0.28, 0.46],
      [0.28, 0.46],
      [-0.28, -0.46],
      [0.28, -0.46],
    ]) {
      addHeroMesh(lLegGeo.clone(), 0xcf9162, loungerGroup, {
        pos: [lx, 0.13, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    lLegGeo.dispose();

    // Wooden lounger frame + plush coral-peach pad + reclined backrest + yellow headrest roll
    addHeroMesh(createRoundedBoxGeometry(0.68, 0.08, 1.18, 6, 2, 6, 0.03), 0xde9f6e, loungerGroup, {
      pos: [0, 0.27, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.62, 0.09, 0.82, 6, 2, 6, 0.035), 0xf9997c, loungerGroup, {
      pos: [0, 0.34, 0.16],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffbba6, shadowColorHex: 0xcc6b52, grainMode: 'fabric', sheenStrength: 0.36},
    });
    addHeroMesh(createRoundedBoxGeometry(0.62, 0.09, 0.56, 6, 2, 4, 0.035), 0xf9997c, loungerGroup, {
      pos: [0, 0.53, -0.42],
      rot: [0.68, 0, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffbba6, shadowColorHex: 0xcc6b52, grainMode: 'fabric', sheenStrength: 0.36},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.44, 12), 0xfee072, loungerGroup, {
      pos: [0, 0.68, -0.52],
      rot: [0, 0, Math.PI * 0.5],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {grainMode: 'fabric', sheenStrength: 0.34},
    });

    // Cheerful pastel sun parasol cleanly grounded on its own stone stand beside & behind the lounger
    const parasolGroup = new THREE.Group();
    parasolGroup.position.set(0.58, 0, -0.46);
    parasolGroup.rotation.z = 0.10;
    loungerGroup.add(parasolGroup);
    addHeroMesh(new THREE.CylinderGeometry(0.20, 0.23, 0.09, 14), 0xffe4c4, parasolGroup, {
      pos: [0, 0.045, 0],
      outlineColorHex: STONE_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff2df, shadowColorHex: 0xd9b893},
    });
    addHeroMesh(new THREE.CylinderGeometry(0.036, 0.044, 1.92, 10), 0xd49666, parasolGroup, {
      pos: [0, 0.98, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(new THREE.ConeGeometry(0.86, 0.34, 12), 0xf67f60, parasolGroup, {
      pos: [0, 1.92, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffaa90,
        shadowColorHex: 0xc9553c,
        grainMode: 'fabric',
        sheenStrength: 0.36,
      },
    });
    addHeroMesh(new THREE.SphereGeometry(0.06, 10, 8), 0xfee072, parasolGroup, {
      pos: [0, 2.10, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });

    // 3. INTERACTIVE 3D POOLSIDE COOLER BOX (Kotak Pendingin berengsel + Gelas Jus di kiri depan)
    const coolerGroup = new THREE.Group();
    coolerGroup.name = 'pool_3d_cooler';
    coolerGroup.position.set(-1.98, 0, 0.56);
    coolerGroup.rotation.y = 0.38;
    root.add(coolerGroup);

    addHeroMesh(createRoundedBoxGeometry(0.68, 0.36, 0.44, 6, 3, 4, 0.04), 0x8cd8c4, coolerGroup, {
      pos: [0, 0.18, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xb2eedd, shadowColorHex: 0x5ca894, sheenStrength: 0.42},
    });
    // Cooler icy interior recess revealed on Buka Cooler
    const coolerRecessGeo = new THREE.PlaneGeometry(0.56, 0.34);
    disposablesGeo.push(coolerRecessGeo);
    const coolerRecessMat = makeFlatHeroMat(0x529cb0);
    disposablesMat.push(coolerRecessMat);
    const coolerRecess = new THREE.Mesh(coolerRecessGeo, coolerRecessMat);
    coolerRecess.rotation.x = -Math.PI * 0.5;
    coolerRecess.position.set(0, 0.362, 0);
    coolerRecess.visible = false;
    coolerGroup.add(coolerRecess);

    const coolerLidPivot = new THREE.Group();
    coolerLidPivot.position.set(0, 0.36, -0.21);
    coolerGroup.add(coolerLidPivot);
    addHeroMesh(createRoundedBoxGeometry(0.72, 0.08, 0.48, 6, 2, 4, 0.03), 0xfff8ec, coolerLidPivot, {
      pos: [0, 0.04, 0.21],
      outlineColorHex: STONE_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffffff, shadowColorHex: 0xdecbb0, sheenStrength: 0.46},
    });
    addHeroMesh(createRoundedBoxGeometry(0.14, 0.055, 0.04, 3, 2, 2, 0.015), 0xf67c5c, coolerLidPivot, {
      pos: [0, 0.03, 0.45],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    doors.push({
      pivot: coolerLidPivot,
      closedAngle: 0,
      openAngle: -1.14,
      axis: 'x',
      recessMesh: coolerRecess,
    });

    // Two cheerful poolside lemonade cups with straws beside the cooler
    for (const [cx, cz, cupHex, inkHex] of [
      [0.52, 0.14, 0xfee072, GOLD_INK],
      [0.68, 0.04, 0xf68a6a, CORAL_INK],
    ] as Array<[number, number, number, number]>) {
      addHeroMesh(new THREE.CylinderGeometry(0.068, 0.052, 0.16, 12), cupHex, coolerGroup, {
        pos: [cx, 0.08, cz],
        outlineColorHex: inkHex,
        supportsProjection: false,
        paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.5},
      });
      addHeroMesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 8), 0xffffff, coolerGroup, {
        pos: [cx + 0.02, 0.18, cz],
        rot: [0, 0, -0.22],
        outlineColorHex: POOL_INK,
        supportsProjection: false,
      });
    }
  } else if (roomId === 'school_classroom') {
    const WOOD_INK = 0x7a5132;
    const SAGE_INK = 0x4b745d;
    const SKY_INK = 0x456e8a;
    const CORAL_INK = 0xa84b3b;
    const GOLD_INK = 0x9c7224;

    const honeyWoodStyle: PaintedHeroStyle = {
      topColorHex: 0xf7cf92,
      shadowColorHex: 0xc28a4e,
      grainMode: 'wood',
      sheenStrength: 0.28,
      sunBeamStrength: 0.14,
    };

    // 1. TWO STUDENT DESKS + SQUISHABLE PADDED CLASSROOM CHAIRS (Primary seat at x = -0.58, y = 0.43, z = 0.34)
    const buildStudentStation = (
      name: string,
      cx: number,
      cushionHex: number,
      cushionInk: number,
      bookHex: number,
    ) => {
      const station = new THREE.Group();
      station.name = name;
      station.position.set(cx, 0, 0);
      root.add(station);

      // Student wooden desk behind the front-facing seat so sitting actor never clips into tabletop
      const deskZ = -0.34;
      const legGeo = createRoundedBoxGeometry(0.068, 0.64, 0.068, 3, 2, 3, 0.018);
      for (const [lx, lz] of [
        [-0.38, -0.20],
        [0.38, -0.20],
        [-0.38, 0.20],
        [0.38, 0.20],
      ]) {
        addHeroMesh(legGeo.clone(), 0xd49c62, station, {
          pos: [lx, 0.32, deskZ + lz],
          outlineColorHex: WOOD_INK,
          supportsProjection: false,
          paintedStyle: honeyWoodStyle,
        });
      }
      legGeo.dispose();

      // Under-desk wooden cubby box
      addHeroMesh(createRoundedBoxGeometry(0.76, 0.13, 0.42, 6, 2, 4, 0.02), 0xdca468, station, {
        pos: [0, 0.56, deskZ],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: honeyWoodStyle,
      });
      // Smooth rounded tabletop
      addHeroMesh(createRoundedBoxGeometry(0.92, 0.065, 0.54, 8, 2, 6, 0.025), 0xeec082, station, {
        pos: [0, 0.66, deskZ],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: honeyWoodStyle,
      });

      // Open storybook + pastel pencil cup on desk
      addHeroMesh(createRoundedBoxGeometry(0.26, 0.032, 0.19, 4, 2, 3, 0.008), bookHex, station, {
        pos: [-0.14, 0.708, deskZ + 0.02],
        rot: [0, 0.14, 0],
        outlineColorHex: SKY_INK,
        supportsProjection: false,
        paintedStyle: {sheenStrength: 0.32},
      });
      addHeroMesh(createRoundedBoxGeometry(0.22, 0.028, 0.16, 4, 2, 3, 0.006), 0xfffaf0, station, {
        pos: [-0.14, 0.722, deskZ + 0.02],
        rot: [0, 0.14, 0],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.045, 0.038, 0.11, 10), 0xfee072, station, {
        pos: [0.26, 0.745, deskZ - 0.10],
        outlineColorHex: GOLD_INK,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.01, 0.01, 0.15, 6), 0xf2765e, station, {
        pos: [0.27, 0.80, deskZ - 0.10],
        rot: [0, 0, -0.22],
        outlineColorHex: CORAL_INK,
        supportsProjection: false,
      });

      // Squishable wooden & padded student chair centered at z = 0.34
      const chairZ = 0.34;
      const cLegGeo = createRoundedBoxGeometry(0.056, 0.37, 0.056, 3, 2, 3, 0.015);
      for (const [lx, lz] of [
        [-0.21, -0.18],
        [0.21, -0.18],
        [-0.21, 0.18],
        [0.21, 0.18],
      ]) {
        addHeroMesh(cLegGeo.clone(), 0xcf965c, station, {
          pos: [lx, 0.185, chairZ + lz],
          outlineColorHex: WOOD_INK,
          supportsProjection: false,
          paintedStyle: honeyWoodStyle,
        });
      }
      cLegGeo.dispose();

      // Wooden seat base
      addHeroMesh(createRoundedBoxGeometry(0.52, 0.05, 0.46, 6, 2, 4, 0.02), 0xe8b97c, station, {
        pos: [0, 0.37, chairZ],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: honeyWoodStyle,
      });

      // Deformable padded chair cushion (top surface ~0.44m matching sofaSeatPosition.y = 0.43)
      addDeformableCushion(0.48, 0.08, 0.42, cushionHex, station, [0, 0.415, chairZ], 0.065, cx, {
        outlineColorHex: cushionInk,
        supportsProjection: false,
        paintedStyle: {
          grainMode: 'fabric',
          sheenStrength: 0.34,
          sunBeamStrength: 0.12,
        },
      });

      // Curved backrest posts + top slat behind seat
      for (const bx of [-0.20, 0.20]) {
        addHeroMesh(createRoundedBoxGeometry(0.05, 0.42, 0.05, 3, 2, 3, 0.015), 0xd49c62, station, {
          pos: [bx, 0.58, chairZ - 0.19],
          outlineColorHex: WOOD_INK,
          supportsProjection: false,
          paintedStyle: honeyWoodStyle,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(0.50, 0.16, 0.055, 6, 2, 3, 0.02), cushionHex, station, {
        pos: [0, 0.72, chairZ - 0.19],
        outlineColorHex: cushionInk,
        supportsProjection: false,
        paintedStyle: {grainMode: 'fabric', sheenStrength: 0.3},
      });
    };

    buildStudentStation('school_station_left', -0.58, 0x8cd0b2, SAGE_INK, 0x7cbde6);
    buildStudentStation('school_station_right', 0.62, 0xf6a283, CORAL_INK, 0xfee072);

    // 2. INTERACTIVE HINGED CLASSROOM CUBBY LOCKER (Left background)
    const lockerGroup = new THREE.Group();
    lockerGroup.name = 'school_3d_locker';
    lockerGroup.position.set(-1.84, 0, -0.82);
    lockerGroup.rotation.y = 0.24;
    root.add(lockerGroup);

    // Honey wood cabinet frame
    addHeroMesh(createRoundedBoxGeometry(0.96, 1.38, 0.44, 6, 4, 4, 0.03), 0xe4b678, lockerGroup, {
      pos: [0, 0.69, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: honeyWoodStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(1.04, 0.07, 0.50, 6, 2, 4, 0.025), 0xf0c88c, lockerGroup, {
      pos: [0, 1.40, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: honeyWoodStyle,
    });

    // Dark recessed cubby interior + colorful notebooks revealed when locker doors open
    const lockerRecess = new THREE.Group();
    lockerRecess.visible = false;
    lockerGroup.add(lockerRecess);
    const lRecessGeo = new THREE.PlaneGeometry(0.84, 1.22);
    disposablesGeo.push(lRecessGeo);
    const lRecessMat = makeFlatHeroMat(0x7c5938);
    disposablesMat.push(lRecessMat);
    const lRecessMesh = new THREE.Mesh(lRecessGeo, lRecessMat);
    lRecessMesh.position.set(0, 0.69, 0.222);
    lockerRecess.add(lRecessMesh);
    // Interior shelf & pastel schoolbooks (positioned cleanly in front of lRecessMesh, tucked behind closed doors)
    addHeroMesh(createRoundedBoxGeometry(0.78, 0.036, 0.045, 3, 2, 2, 0.008), 0xeec082, lockerRecess, {
      pos: [0, 0.66, 0.244],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.18, 0.24, 0.042, 3, 2, 2, 0.01), 0xfee072, lockerRecess, {
      pos: [-0.20, 0.80, 0.244],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.14, 0.28, 0.042, 3, 2, 2, 0.01), 0xf48268, lockerRecess, {
      pos: [0.16, 0.82, 0.244],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });

    const buildLockerDoor = (hingeX: number, dir: 1 | -1, hex: number, ink: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0.69, 0.272);
      lockerGroup.add(pivot);
      addHeroMesh(createRoundedBoxGeometry(0.41, 1.22, 0.04, 4, 4, 2, 0.014), hex, pivot, {
        pos: [dir * 0.205, 0, 0.016],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: {sheenStrength: 0.34, sunBeamStrength: 0.1},
      });
      // Cute cream round handle knob
      addHeroMesh(new THREE.SphereGeometry(0.036, 10, 8), 0xfff6dc, pivot, {
        pos: [dir * 0.33, 0.02, 0.055],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
      });
      doors.push({
        pivot,
        closedAngle: 0,
        openAngle: dir === 1 ? -1.32 : 1.32,
        axis: 'y',
        recessMesh: dir === 1 ? (lockerRecess as unknown as THREE.Mesh) : undefined,
      });
    };
    buildLockerDoor(-0.42, 1, 0x9cd8bc, SAGE_INK);
    buildLockerDoor(0.42, -1, 0x95cbe8, SKY_INK);

    // 3. TEACHER'S LECTERN + STORYBOOK GLOBE (Right background)
    const lecternGroup = new THREE.Group();
    lecternGroup.name = 'school_3d_lectern';
    lecternGroup.position.set(1.86, 0, -0.84);
    lecternGroup.rotation.y = -0.26;
    root.add(lecternGroup);

    addHeroMesh(createRoundedBoxGeometry(0.76, 0.92, 0.48, 6, 4, 4, 0.03), 0xe6b97c, lecternGroup, {
      pos: [0, 0.46, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: honeyWoodStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.84, 0.07, 0.54, 6, 2, 4, 0.025), 0xf2cb91, lecternGroup, {
      pos: [0, 0.94, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: honeyWoodStyle,
    });
    // Cheerful globe on top of lectern
    addHeroMesh(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 12), 0xd49658, lecternGroup, {
      pos: [0.16, 0.995, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), 0xd49658, lecternGroup, {
      pos: [0.16, 1.06, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.SphereGeometry(0.16, 16, 12), 0x7bc9e3, lecternGroup, {
      pos: [0.16, 1.24, 0],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xaee4f5, shadowColorHex: 0x4c9bb8, sheenStrength: 0.48},
    });
    // Green continent patch on globe
    addHeroMesh(new THREE.SphereGeometry(0.065, 10, 8), 0x8fd182, lecternGroup, {
      pos: [0.22, 1.27, 0.12],
      outlineColorHex: SAGE_INK,
      supportsProjection: false,
    });
    // Stack of colorful class books
    addHeroMesh(createRoundedBoxGeometry(0.28, 0.07, 0.22, 4, 2, 3, 0.012), 0xf4866b, lecternGroup, {
      pos: [-0.18, 1.01, 0.04],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.25, 0.06, 0.20, 4, 2, 3, 0.012), 0xfee072, lecternGroup, {
      pos: [-0.17, 1.075, 0.04],
      rot: [0, 0.12, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
  } else if (roomId === 'hospital_room') {
    const MINT_INK = 0x4a7b70;
    const CREAM_INK = 0x826d58;
    const CORAL_INK = 0xa8483c;
    const GOLD_INK = 0xa1792c;
    const SKY_INK = 0x48768f;

    const creamFrameStyle: PaintedHeroStyle = {
      topColorHex: 0xffffff,
      shadowColorHex: 0xdccbb4,
      sheenStrength: 0.4,
      sunBeamStrength: 0.14,
    };
    const mintMetalStyle: PaintedHeroStyle = {
      topColorHex: 0xc2f0e0,
      shadowColorHex: 0x6ba695,
      sheenStrength: 0.42,
      sunBeamStrength: 0.12,
    };

    // 1. PLUSH CHILDREN'S HOSPITAL BED (Centered at x = 0.14, z = -0.56, mattress top y ~ 0.57)
    const bedGroup = new THREE.Group();
    bedGroup.name = 'hospital_3d_bed';
    bedGroup.position.set(0.14, 0, -0.56);
    root.add(bedGroup);

    // 4 cute rolling caster wheels & sturdy legs
    const wheelGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12);
    const legGeo = createRoundedBoxGeometry(0.075, 0.30, 0.075, 3, 2, 3, 0.02);
    for (const [lx, lz] of [
      [-0.86, -0.44],
      [0.86, -0.44],
      [-0.86, 0.44],
      [0.86, 0.44],
    ]) {
      addHeroMesh(wheelGeo.clone(), 0x5c6b70, bedGroup, {
        pos: [lx, 0.055, lz],
        rot: [Math.PI * 0.5, 0, 0],
        outlineColorHex: MINT_INK,
        supportsProjection: false,
      });
      addHeroMesh(legGeo.clone(), 0xfaf2e4, bedGroup, {
        pos: [lx, 0.24, lz],
        outlineColorHex: CREAM_INK,
        supportsProjection: false,
        paintedStyle: creamFrameStyle,
      });
    }
    wheelGeo.dispose();
    legGeo.dispose();

    // Cream bed platform base
    addHeroMesh(createRoundedBoxGeometry(1.94, 0.11, 1.06, 8, 2, 6, 0.035), 0xf8efe0, bedGroup, {
      pos: [0, 0.38, 0],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
      paintedStyle: creamFrameStyle,
    });

    // Rounded Mint Headboard (left) & Lower Footboard (right)
    addHeroMesh(createRoundedBoxGeometry(0.11, 0.86, 1.06, 4, 4, 6, 0.04), 0x8fd6c2, bedGroup, {
      pos: [-0.95, 0.72, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: mintMetalStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.10, 0.56, 1.06, 4, 4, 6, 0.038), 0x8fd6c2, bedGroup, {
      pos: [0.95, 0.58, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: mintMetalStyle,
    });

    // Back safety rail + low subtle front corner rail (leaves center front open for seated characters!)
    addHeroMesh(createRoundedBoxGeometry(1.62, 0.05, 0.05, 6, 2, 2, 0.018), 0xfff8ec, bedGroup, {
      pos: [0, 0.78, -0.50],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
      paintedStyle: creamFrameStyle,
    });
    for (const rx of [-0.55, 0, 0.55]) {
      addHeroMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8), 0xfff8ec, bedGroup, {
        pos: [rx, 0.59, -0.50],
        outlineColorHex: CREAM_INK,
        supportsProjection: false,
      });
    }

    // Deformable plush hospital mattress (top at y = 0.58m matching sofaSeatPosition.y = 0.56)
    addDeformableCushion(1.82, 0.22, 0.98, 0xfffdf8, bedGroup, [0, 0.49, 0], 0.11, 0.14, {
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffffff,
        shadowColorHex: 0xe6dfd3,
        grainMode: 'fabric',
        sheenStrength: 0.32,
        sunBeamStrength: 0.14,
      },
    });

    // Cozy folded pastel coral-peach blanket across foot end of bed
    addHeroMesh(createRoundedBoxGeometry(0.74, 0.08, 1.02, 8, 2, 6, 0.038), 0xf69882, bedGroup, {
      pos: [0.50, 0.60, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xffb8a6,
        shadowColorHex: 0xcf6a54,
        grainMode: 'fabric',
        sheenStrength: 0.34,
      },
    });

    // Fluffy butter-yellow pillow at head end
    addHeroMesh(createRoundedBoxGeometry(0.40, 0.15, 0.64, 8, 4, 6, 0.06), 0xfee488, bedGroup, {
      pos: [-0.66, 0.65, -0.02],
      rot: [0, 0, -0.14],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xfff3ba,
        shadowColorHex: 0xd9b348,
        grainMode: 'fabric',
        sheenStrength: 0.36,
      },
    });

    // 2. INTERACTIVE HINGED MEDICINE CABINET (Right side)
    const medCabGroup = new THREE.Group();
    medCabGroup.name = 'hospital_3d_medicine_cabinet';
    medCabGroup.position.set(1.82, 0, -0.92);
    medCabGroup.rotation.y = -0.26;
    root.add(medCabGroup);

    addHeroMesh(createRoundedBoxGeometry(0.92, 1.36, 0.44, 6, 4, 4, 0.03), 0xf8f3e8, medCabGroup, {
      pos: [0, 0.68, 0],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
      paintedStyle: creamFrameStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.98, 0.08, 0.48, 6, 2, 4, 0.025), 0x8fd6c2, medCabGroup, {
      pos: [0, 1.38, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: mintMetalStyle,
    });

    // Friendly coral medical cross header sign on top
    addHeroMesh(createRoundedBoxGeometry(0.24, 0.24, 0.06, 4, 4, 2, 0.02), 0xfffdf8, medCabGroup, {
      pos: [0, 1.54, 0.08],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.14, 0.048, 0.075, 2, 2, 2, 0.008), 0xeb6b58, medCabGroup, {
      pos: [0, 1.54, 0.085],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.048, 0.14, 0.075, 2, 2, 2, 0.008), 0xeb6b58, medCabGroup, {
      pos: [0, 1.54, 0.085],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });

    // Recessed medical shelves revealed when doors open
    const medRecess = new THREE.Group();
    medRecess.visible = false;
    medCabGroup.add(medRecess);
    const mRecGeo = new THREE.PlaneGeometry(0.80, 1.18);
    disposablesGeo.push(mRecGeo);
    const mRecMat = makeFlatHeroMat(0x528278);
    disposablesMat.push(mRecMat);
    const mRecMesh = new THREE.Mesh(mRecGeo, mRecMat);
    mRecMesh.position.set(0, 0.68, 0.222);
    medRecess.add(mRecMesh);
    addHeroMesh(createRoundedBoxGeometry(0.76, 0.036, 0.045, 3, 2, 2, 0.008), 0xf8f3e8, medRecess, {
      pos: [0, 0.66, 0.244],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    // Bandage kit & pastel syrup bottle visible cleanly inside open cabinet
    addHeroMesh(createRoundedBoxGeometry(0.22, 0.16, 0.045, 3, 2, 2, 0.012), 0xf69882, medRecess, {
      pos: [-0.18, 0.77, 0.244],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.20, 10), 0x8fd6e8, medRecess, {
      pos: [0.18, 0.79, 0.246],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
    });

    const buildMedDoor = (hingeX: number, dir: 1 | -1) => {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0.68, 0.274);
      medCabGroup.add(pivot);
      addHeroMesh(createRoundedBoxGeometry(0.39, 1.18, 0.04, 4, 4, 2, 0.014), 0x9fe0ce, pivot, {
        pos: [dir * 0.195, 0, 0.015],
        outlineColorHex: MINT_INK,
        supportsProjection: false,
        paintedStyle: mintMetalStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(0.04, 0.18, 0.04, 2, 2, 2, 0.012), 0xfff8ec, pivot, {
        pos: [dir * 0.32, 0.02, 0.045],
        outlineColorHex: CREAM_INK,
        supportsProjection: false,
      });
      doors.push({
        pivot,
        closedAngle: 0,
        openAngle: dir === 1 ? -1.3 : 1.3,
        axis: 'y',
        recessMesh: dir === 1 ? (medRecess as unknown as THREE.Mesh) : undefined,
      });
    };
    buildMedDoor(-0.40, 1);
    buildMedDoor(0.40, -1);

    // 3. BEDSIDE ROLLING CART + HEART MONITOR & IV STAND (Left side)
    const cartGroup = new THREE.Group();
    cartGroup.name = 'hospital_3d_cart';
    cartGroup.position.set(-1.58, 0, -0.78);
    cartGroup.rotation.y = 0.26;
    root.add(cartGroup);

    addHeroMesh(createRoundedBoxGeometry(0.62, 0.68, 0.44, 6, 3, 4, 0.03), 0xf8f2e4, cartGroup, {
      pos: [0, 0.38, 0],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
      paintedStyle: creamFrameStyle,
    });
    // Friendly heart monitor on top
    addHeroMesh(createRoundedBoxGeometry(0.42, 0.32, 0.22, 6, 4, 3, 0.03), 0x8fd6c2, cartGroup, {
      pos: [0, 0.89, -0.02],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: mintMetalStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.32, 0.22, 0.02, 3, 3, 2, 0.01), 0x3b6e68, cartGroup, {
      pos: [0, 0.90, 0.095],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });
    // Pastel IV drip stand behind bed head
    const ivGroup = new THREE.Group();
    ivGroup.position.set(-1.12, 0, -1.16);
    root.add(ivGroup);
    addHeroMesh(new THREE.CylinderGeometry(0.20, 0.22, 0.05, 12), 0x8fd6c2, ivGroup, {
      pos: [0, 0.03, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.026, 0.03, 1.66, 8), 0xfff8ec, ivGroup, {
      pos: [0, 0.86, 0],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.14, 0.22, 0.07, 4, 4, 3, 0.03), 0xaee8f5, ivGroup, {
      pos: [0.12, 1.54, 0],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
      paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.6},
    });
  } else if (roomId === 'city_street') {
    const CAR_INK = 0x426685;
    const CREAM_INK = 0x7d654e;
    const TIRE_INK = 0x2f3842;
    const WOOD_INK = 0x784f32;
    const CORAL_INK = 0xa33f32;
    const GOLD_INK = 0xa17624;

    const carBlueStyle: PaintedHeroStyle = {
      topColorHex: 0xb2e1fa,
      shadowColorHex: 0x5696c4,
      sheenColorHex: 0xffffff,
      sheenStrength: 0.56,
      sunBeamStrength: 0.16,
    };
    const creamStyle: PaintedHeroStyle = {
      topColorHex: 0xffffff,
      shadowColorHex: 0xdecbb0,
      sheenStrength: 0.44,
    };

    // 1. CHUNKY BLUEY PASTEL FAMILY CAR (Parked cleanly on the street at x = 0.78, z = 0.28)
    const carGroup = new THREE.Group();
    carGroup.name = 'street_3d_car';
    carGroup.position.set(0.78, 0, 0.28);
    carGroup.rotation.y = -0.08;
    root.add(carGroup);

    // 4 chunky charcoal wheels with cream hubcaps resting flush at y = 0
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 16);
    const hubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.175, 12);
    for (const [wx, wz] of [
      [-0.64, 0.46],
      [0.64, 0.46],
      [-0.64, -0.46],
      [0.64, -0.46],
    ]) {
      addHeroMesh(wheelGeo.clone(), 0x454e59, carGroup, {
        pos: [wx, 0.24, wz],
        rot: [Math.PI * 0.5, 0, 0],
        outlineColorHex: TIRE_INK,
        supportsProjection: false,
      });
      addHeroMesh(hubGeo.clone(), 0xfff5e0, carGroup, {
        pos: [wx, 0.24, wz],
        rot: [Math.PI * 0.5, 0, 0],
        outlineColorHex: CREAM_INK,
        supportsProjection: false,
      });
    }
    wheelGeo.dispose();
    hubGeo.dispose();

    // Rounded sky-blue lower car body
    addHeroMesh(createRoundedBoxGeometry(2.04, 0.46, 0.98, 10, 4, 6, 0.10), 0x7ec4e8, carGroup, {
      pos: [0, 0.46, 0],
      outlineColorHex: CAR_INK,
      supportsProjection: false,
      paintedStyle: carBlueStyle,
    });

    // Deformable cream-white rounded cabin roof (responds cleanly to Suspensi Mobil squish!)
    addDeformableCushion(1.18, 0.44, 0.88, 0xfff7e6, carGroup, [-0.10, 0.88, 0], 0.08, 0.78, {
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
      paintedStyle: creamStyle,
    });

    // Tinted sky-aqua front/rear/side glass
    addHeroMesh(createRoundedBoxGeometry(1.06, 0.30, 0.90, 6, 3, 4, 0.04), 0xc7eefc, carGroup, {
      pos: [-0.10, 0.88, 0],
      outlineColorHex: CAR_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xe6f8ff, sheenColorHex: 0xffffff, sheenStrength: 0.7},
    });

    // Front & rear cream bumpers + warm headlights + coral tail-lights
    addHeroMesh(createRoundedBoxGeometry(0.10, 0.14, 0.94, 4, 2, 4, 0.04), 0xfff5e2, carGroup, {
      pos: [1.03, 0.32, 0],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.10, 0.14, 0.94, 4, 2, 4, 0.04), 0xfff5e2, carGroup, {
      pos: [-1.03, 0.32, 0],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    for (const lz of [-0.30, 0.30]) {
      addHeroMesh(new THREE.SphereGeometry(0.08, 10, 8), 0xfee47a, carGroup, {
        pos: [1.01, 0.50, lz],
        outlineColorHex: GOLD_INK,
        supportsProjection: false,
        paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.7},
      });
      addHeroMesh(createRoundedBoxGeometry(0.05, 0.11, 0.15, 3, 2, 2, 0.02), 0xf27059, carGroup, {
        pos: [-1.01, 0.50, lz],
        outlineColorHex: CORAL_INK,
        supportsProjection: false,
      });
    }

    // INTERACTIVE HINGED FRONT CAR DOOR (Camera-facing +Z side)
    const carInteriorRecess = new THREE.Group();
    carInteriorRecess.visible = false;
    carGroup.add(carInteriorRecess);
    const ciGeo = new THREE.PlaneGeometry(0.64, 0.58);
    disposablesGeo.push(ciGeo);
    const ciMat = makeFlatHeroMat(0x524844);
    disposablesMat.push(ciMat);
    const ciMesh = new THREE.Mesh(ciGeo, ciMat);
    ciMesh.position.set(0.12, 0.58, 0.494);
    carInteriorRecess.add(ciMesh);
    // Warm tan car seat visible cleanly in front of recess plane when door swings open
    addHeroMesh(createRoundedBoxGeometry(0.32, 0.36, 0.04, 4, 3, 2, 0.014), 0xe6b47a, carInteriorRecess, {
      pos: [0.06, 0.56, 0.514],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });

    const carDoorPivot = new THREE.Group();
    carDoorPivot.position.set(0.44, 0.46, 0.534);
    carGroup.add(carDoorPivot);
    // Sky-blue lower car door panel with subtle cream trim & handle (keeps cabin window silhouette clean)
    addHeroMesh(createRoundedBoxGeometry(0.66, 0.40, 0.042, 6, 3, 2, 0.016), 0x8bd0f2, carDoorPivot, {
      pos: [-0.33, 0, 0.012],
      outlineColorHex: CAR_INK,
      supportsProjection: false,
      paintedStyle: carBlueStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.62, 0.045, 0.046, 4, 2, 2, 0.01), 0xfff7e6, carDoorPivot, {
      pos: [-0.33, 0.18, 0.014],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.13, 0.04, 0.04, 3, 2, 2, 0.012), 0xfff8ec, carDoorPivot, {
      pos: [-0.52, 0.08, 0.042],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    doors.push({
      pivot: carDoorPivot,
      closedAngle: 0,
      openAngle: 1.08,
      axis: 'y',
      recessMesh: carInteriorRecess as unknown as THREE.Mesh,
    });

    // 2. BUS-STOP BENCH + SIGN (Left sidewalk, seat at x = -1.32, y = 0.44, z = -0.56)
    const benchGroup = new THREE.Group();
    benchGroup.name = 'street_3d_bus_bench';
    benchGroup.position.set(-1.32, 0, -0.56);
    root.add(benchGroup);

    const bLegGeo = createRoundedBoxGeometry(0.08, 0.40, 0.42, 3, 2, 3, 0.02);
    for (const bx of [-0.54, 0.54]) {
      addHeroMesh(bLegGeo.clone(), 0x5a736e, benchGroup, {
        pos: [bx, 0.20, 0],
        outlineColorHex: TIRE_INK,
        supportsProjection: false,
      });
    }
    bLegGeo.dispose();

    // Squishable honey-wood bench seat cushion (top ~0.46m matching sofaSeatPosition.y = 0.44)
    addDeformableCushion(1.36, 0.09, 0.48, 0xe8b574, benchGroup, [0, 0.425, 0.02], 0.06, -1.32, {
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: {
        topColorHex: 0xf7cf96,
        shadowColorHex: 0xbf8448,
        grainMode: 'wood',
        sheenStrength: 0.3,
      },
    });
    // Backrest wooden slats
    for (const by of [0.64, 0.82]) {
      addHeroMesh(createRoundedBoxGeometry(1.36, 0.12, 0.055, 6, 2, 2, 0.02), 0xe6b16e, benchGroup, {
        pos: [0, by, -0.21],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: {grainMode: 'wood', sheenStrength: 0.26},
      });
    }

    // Cheerful Bus-Stop Sign Pole beside the bench (framed cleanly left of Bakery sign)
    const signGroup = new THREE.Group();
    signGroup.position.set(-2.34, 0, -0.78);
    root.add(signGroup);
    addHeroMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 12), 0x8ea0ab, signGroup, {
      pos: [0, 0.03, 0],
      outlineColorHex: TIRE_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.036, 0.04, 1.56, 10), 0xfff5e0, signGroup, {
      pos: [0, 0.80, 0],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), 0x62a8db, signGroup, {
      pos: [0, 1.58, 0],
      rot: [Math.PI * 0.5, 0, 0],
      outlineColorHex: CAR_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.145, 0.145, 0.075, 16), 0xfee072, signGroup, {
      pos: [0, 1.58, 0],
      rot: [Math.PI * 0.5, 0, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });

    // 3. CUTE CORAL FIRE HYDRANT (Right sidewalk edge, cleanly separated from car front bumper)
    const hydrant = new THREE.Group();
    hydrant.position.set(2.32, 0, -0.72);
    root.add(hydrant);
    addHeroMesh(new THREE.CylinderGeometry(0.12, 0.14, 0.44, 12), 0xeb654d, hydrant, {
      pos: [0, 0.22, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.SphereGeometry(0.125, 12, 10), 0xeb654d, hydrant, {
      pos: [0, 0.44, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 8), 0xfee072, hydrant, {
      pos: [0, 0.34, 0],
      rot: [0, 0, Math.PI * 0.5],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
  } else if (roomId === 'fire_station') {
    const RED_INK = 0x8f3326;
    const GOLD_INK = 0x9e7422;
    const STEEL_INK = 0x596975;
    const TIRE_INK = 0x2b3138;
    const SKY_INK = 0x426e8c;

    const fireRedStyle: PaintedHeroStyle = {
      topColorHex: 0xff8c75,
      shadowColorHex: 0xb83a28,
      sheenColorHex: 0xffffff,
      sheenStrength: 0.54,
      sunBeamStrength: 0.16,
    };
    const chromeStyle: PaintedHeroStyle = {
      topColorHex: 0xffffff,
      shadowColorHex: 0xc5ced6,
      sheenColorHex: 0xffffff,
      sheenStrength: 0.62,
    };
    const brassStyle: PaintedHeroStyle = {
      topColorHex: 0xfff3b8,
      shadowColorHex: 0xc9962c,
      sheenColorHex: 0xffffff,
      sheenStrength: 0.64,
    };

    // 1. CHUNKY 3D RED FIRE TRUCK (Parked in the open garage bay)
    const truckGroup = new THREE.Group();
    truckGroup.name = 'fire_3d_truck';
    truckGroup.position.set(0.16, 0, -0.34);
    truckGroup.rotation.y = -0.05;
    root.add(truckGroup);

    // 4 chunky rubber wheels with cream-silver hubs resting flush at y = 0
    const tWheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 16);
    const tHubGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.195, 12);
    for (const [wx, wz] of [
      [-0.86, 0.52],
      [0.86, 0.52],
      [-0.86, -0.52],
      [0.86, -0.52],
    ]) {
      addHeroMesh(tWheelGeo.clone(), 0x3b424a, truckGroup, {
        pos: [wx, 0.28, wz],
        rot: [Math.PI * 0.5, 0, 0],
        outlineColorHex: TIRE_INK,
        supportsProjection: false,
      });
      addHeroMesh(tHubGeo.clone(), 0xfff2d6, truckGroup, {
        pos: [wx, 0.28, wz],
        rot: [Math.PI * 0.5, 0, 0],
        outlineColorHex: STEEL_INK,
        supportsProjection: false,
      });
    }
    tWheelGeo.dispose();
    tHubGeo.dispose();

    // Main sunlit coral-red rear equipment body
    addHeroMesh(createRoundedBoxGeometry(1.76, 1.02, 1.06, 8, 4, 6, 0.08), 0xe55942, truckGroup, {
      pos: [-0.42, 0.84, 0],
      outlineColorHex: RED_INK,
      supportsProjection: false,
      paintedStyle: fireRedStyle,
    });
    // Forward rounded fire truck cab (right end)
    addHeroMesh(createRoundedBoxGeometry(0.96, 1.12, 1.04, 8, 4, 6, 0.09), 0xeb6148, truckGroup, {
      pos: [0.88, 0.89, 0],
      outlineColorHex: RED_INK,
      supportsProjection: false,
      paintedStyle: fireRedStyle,
    });
    // Butter-yellow safety stripe along body & cab
    addHeroMesh(createRoundedBoxGeometry(2.68, 0.12, 1.09, 6, 2, 4, 0.02), 0xfde073, truckGroup, {
      pos: [0.04, 0.62, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    // Glossy sky-blue cab windshield + side cab window
    addHeroMesh(createRoundedBoxGeometry(0.44, 0.42, 0.90, 4, 3, 4, 0.04), 0xbceaf9, truckGroup, {
      pos: [1.18, 1.08, 0],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xe6f8ff, sheenColorHex: 0xffffff, sheenStrength: 0.72},
    });
    addHeroMesh(createRoundedBoxGeometry(0.46, 0.40, 1.06, 4, 3, 2, 0.03), 0xbceaf9, truckGroup, {
      pos: [0.86, 1.08, 0],
      outlineColorHex: SKY_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xe6f8ff, sheenColorHex: 0xffffff, sheenStrength: 0.72},
    });

    // Chrome-cream front bumper, grille & warm golden headlights
    addHeroMesh(createRoundedBoxGeometry(0.14, 0.18, 1.10, 4, 2, 4, 0.04), 0xf4f6f8, truckGroup, {
      pos: [1.41, 0.36, 0],
      outlineColorHex: STEEL_INK,
      supportsProjection: false,
      paintedStyle: chromeStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.06, 0.28, 0.56, 3, 2, 4, 0.02), 0xf4f6f8, truckGroup, {
      pos: [1.37, 0.64, 0],
      outlineColorHex: STEEL_INK,
      supportsProjection: false,
      paintedStyle: chromeStyle,
    });
    for (const hz of [-0.36, 0.36]) {
      addHeroMesh(new THREE.SphereGeometry(0.085, 10, 8), 0xfee47a, truckGroup, {
        pos: [1.36, 0.58, hz],
        outlineColorHex: GOLD_INK,
        supportsProjection: false,
      });
    }

    // Flashing red & amber roof lightbar on cab roof
    addHeroMesh(createRoundedBoxGeometry(0.22, 0.14, 0.68, 4, 2, 4, 0.04), 0xfee072, truckGroup, {
      pos: [0.92, 1.50, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: brassStyle,
    });
    for (const lz of [-0.24, 0.24]) {
      addHeroMesh(createRoundedBoxGeometry(0.20, 0.15, 0.18, 4, 2, 3, 0.04), 0xf45642, truckGroup, {
        pos: [0.92, 1.51, lz],
        outlineColorHex: RED_INK,
        supportsProjection: false,
        paintedStyle: {sheenColorHex: 0xffffff, sheenStrength: 0.72},
      });
    }

    // Extendable Cream-Silver Roof Ladder mounted atop rear body
    for (const rz of [-0.22, 0.22]) {
      addHeroMesh(createRoundedBoxGeometry(1.92, 0.065, 0.065, 6, 2, 2, 0.02), 0xf5f7fa, truckGroup, {
        pos: [-0.42, 1.44, rz],
        outlineColorHex: STEEL_INK,
        supportsProjection: false,
        paintedStyle: chromeStyle,
      });
    }
    for (let i = 0; i < 6; i++) {
      addHeroMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 8), 0xe6ebf0, truckGroup, {
        pos: [-1.18 + i * 0.30, 1.44, 0],
        rot: [Math.PI * 0.5, 0, 0],
        outlineColorHex: STEEL_INK,
        supportsProjection: false,
      });
    }

    // Deformable climbable running board / step deck (aligned with sofaSeatPosition: x=0.42, y=0.50, z=0.34!)
    addDeformableCushion(0.96, 0.11, 0.38, 0xf2f5f8, truckGroup, [0.24, 0.44, 0.66], 0.08, 0.42, {
      outlineColorHex: STEEL_INK,
      supportsProjection: false,
      paintedStyle: chromeStyle,
    });

    // 2 INTERACTIVE HINGED EQUIPMENT COMPARTMENT DOORS on camera-facing side (+Z)
    const gearRecess = new THREE.Group();
    gearRecess.visible = false;
    truckGroup.add(gearRecess);
    const gRecGeo = new THREE.PlaneGeometry(1.16, 0.56);
    disposablesGeo.push(gRecGeo);
    const gRecMat = makeFlatHeroMat(0x47413e);
    disposablesMat.push(gRecMat);
    const gRecMesh = new THREE.Mesh(gRecGeo, gRecMat);
    gRecMesh.position.set(-0.42, 0.88, 0.532);
    gearRecess.add(gRecMesh);
    // Coiled golden hose & red extinguisher visible cleanly in front of recess plane inside open bay
    addHeroMesh(new THREE.TorusGeometry(0.15, 0.032, 10, 18), 0xfee072, gearRecess, {
      pos: [-0.68, 0.88, 0.556],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.048, 0.048, 0.30, 10), 0xf05642, gearRecess, {
      pos: [-0.14, 0.85, 0.558],
      outlineColorHex: RED_INK,
      supportsProjection: false,
    });

    const buildFireDoor = (hingeX: number, dir: 1 | -1) => {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0.88, 0.588);
      truckGroup.add(pivot);
      addHeroMesh(createRoundedBoxGeometry(0.56, 0.58, 0.04, 4, 4, 2, 0.014), 0xedf2f5, pivot, {
        pos: [dir * 0.28, 0, 0.014],
        outlineColorHex: STEEL_INK,
        supportsProjection: false,
        paintedStyle: chromeStyle,
      });
      // Shutter ribs + red latch handle
      addHeroMesh(createRoundedBoxGeometry(0.14, 0.045, 0.036, 2, 2, 2, 0.01), 0xe55942, pivot, {
        pos: [dir * 0.42, -0.02, 0.04],
        outlineColorHex: RED_INK,
        supportsProjection: false,
      });
      doors.push({
        pivot,
        closedAngle: 0,
        openAngle: dir === 1 ? -1.28 : 1.28,
        axis: 'y',
        recessMesh: dir === 1 ? (gearRecess as unknown as THREE.Mesh) : undefined,
      });
    };
    buildFireDoor(-1.00, 1);
    buildFireDoor(0.16, -1);

    // 2. GLEAMING BRASS FIRE POLE + PADDED LANDING MAT (Far right)
    const poleGroup = new THREE.Group();
    poleGroup.name = 'fire_3d_brass_pole';
    poleGroup.position.set(2.14, 0, -0.68);
    root.add(poleGroup);

    addHeroMesh(new THREE.CylinderGeometry(0.42, 0.44, 0.06, 18), 0xfee072, poleGroup, {
      pos: [0, 0.03, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.068, 16), 0xe55942, poleGroup, {
      pos: [0, 0.034, 0],
      outlineColorHex: RED_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.052, 0.052, 3.20, 12), 0xf5cc58, poleGroup, {
      pos: [0, 1.63, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: brassStyle,
    });

    // 3. SAFETY CONE & COILED HOSE REEL (Far left foreground)
    const coneGroup = new THREE.Group();
    coneGroup.position.set(-2.02, 0, 0.26);
    root.add(coneGroup);
    addHeroMesh(createRoundedBoxGeometry(0.32, 0.05, 0.32, 3, 2, 3, 0.015), 0xf27649, coneGroup, {
      pos: [0, 0.025, 0],
      outlineColorHex: RED_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.ConeGeometry(0.13, 0.42, 12), 0xf78652, coneGroup, {
      pos: [0, 0.24, 0],
      outlineColorHex: RED_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.075, 0.095, 0.09, 12), 0xfffbf0, coneGroup, {
      pos: [0, 0.25, 0],
      outlineColorHex: STEEL_INK,
      supportsProjection: false,
    });
  } else if (roomId === 'bakery_cafe') {
    const WOOD_INK = 0x7a4b30;
    const CORAL_INK = 0xa84b3b;
    const MINT_INK = 0x487e68;
    const CREAM_INK = 0x9c7b52;
    const oakStyle: PaintedHeroStyle = {
      topColorHex: 0xefc493,
      shadowColorHex: 0xa86f46,
      grainMode: 'wood',
      sheenStrength: 0.32,
    };
    const mintStyle: PaintedHeroStyle = {
      topColorHex: 0xbef0d8,
      shadowColorHex: 0x6ea88c,
      sheenStrength: 0.28,
    };
    const coralFabric: PaintedHeroStyle = {
      topColorHex: 0xffa68c,
      shadowColorHex: 0xc95a46,
      grainMode: 'fabric',
      sheenStrength: 0.3,
    };

    // 1. PASTRY DISPLAY COUNTER (Etalase Kue 3D dengan pintu berengsel & kue di dalam)
    const counterGroup = new THREE.Group();
    counterGroup.name = 'bakery_3d_pastry_counter';
    counterGroup.position.set(-1.26, 0, -0.52);
    root.add(counterGroup);

    // Base cabinet body
    addHeroMesh(createRoundedBoxGeometry(1.52, 0.78, 0.68, 6, 4, 4, 0.04), 0x9fd8be, counterGroup, {
      pos: [0, 0.39, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: mintStyle,
    });
    // Warm honey-oak countertop slab
    addHeroMesh(createRoundedBoxGeometry(1.62, 0.09, 0.76, 6, 2, 4, 0.025), 0xdca06c, counterGroup, {
      pos: [0, 0.81, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    // Pastel coral decorative front molding
    addHeroMesh(createRoundedBoxGeometry(1.42, 0.10, 0.04, 4, 2, 2, 0.015), 0xf48b70, counterGroup, {
      pos: [0, 0.66, 0.335],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });

    // Display showcase upper frame + tray of cupcakes & croissants
    addHeroMesh(createRoundedBoxGeometry(0.92, 0.44, 0.56, 4, 4, 4, 0.025), 0xdef4f8, counterGroup, {
      pos: [-0.24, 1.07, -0.02],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xf4fcff, shadowColorHex: 0xb6dbe6, sheenStrength: 0.5},
    });
    // Pastry shelf tray + 3 cute frosted cupcakes sitting visibly on front display tier
    addHeroMesh(createRoundedBoxGeometry(0.84, 0.035, 0.48, 3, 2, 3, 0.01), 0xfff5de, counterGroup, {
      pos: [-0.24, 0.90, 0.04],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    const cupcakeColors: Array<[number, number, number]> = [
      [-0.48, 0xf78c96, CORAL_INK],
      [-0.24, 0x9be0c0, MINT_INK],
      [0.0, 0xfde078, CREAM_INK],
    ];
    for (const [cx, frostHex, inkHex] of cupcakeColors) {
      addHeroMesh(new THREE.CylinderGeometry(0.065, 0.05, 0.075, 10), 0xd99b66, counterGroup, {
        pos: [cx, 0.955, 0.24],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.072, 12, 10), frostHex, counterGroup, {
        pos: [cx, 1.015, 0.24],
        outlineColorHex: inkHex,
        supportsProjection: false,
      });
    }
    // Espresso machine & teacup on right side of counter
    addHeroMesh(createRoundedBoxGeometry(0.36, 0.36, 0.34, 4, 4, 4, 0.03), 0xf3876e, counterGroup, {
      pos: [0.46, 1.03, -0.06],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: coralFabric,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.065, 0.055, 0.11, 12), 0xfff8e6, counterGroup, {
      pos: [0.46, 0.91, 0.20],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });

    // Hinged lower bakery cabinet door revealing stacked pastry boxes & fresh baguette
    const pastryRecess = new THREE.Group();
    pastryRecess.visible = false;
    counterGroup.add(pastryRecess);
    addHeroMesh(new THREE.PlaneGeometry(0.92, 0.44), 0x4f3628, pastryRecess, {
      pos: [0, 0.33, 0.344],
      addOutline: false,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.30, 0.14, 0.12, 3, 2, 2, 0.015), 0xfde28a, pastryRecess, {
      pos: [-0.22, 0.22, 0.38],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.32, 0.14, 0.12, 3, 2, 2, 0.015), 0xf8b195, pastryRecess, {
      pos: [0.20, 0.22, 0.38],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10), 0xe6a65c, pastryRecess, {
      pos: [0.02, 0.40, 0.38],
      rot: [0, 0, Math.PI * 0.46],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });

    const bakeryDoorPivot = new THREE.Group();
    bakeryDoorPivot.position.set(-0.48, 0.33, 0.36);
    counterGroup.add(bakeryDoorPivot);
    addHeroMesh(createRoundedBoxGeometry(0.96, 0.48, 0.04, 4, 4, 2, 0.015), 0xfff4dd, bakeryDoorPivot, {
      pos: [0.48, 0, 0.018],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.SphereGeometry(0.036, 10, 8), 0xf3876e, bakeryDoorPivot, {
      pos: [0.84, 0, 0.052],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    doors.push({
      pivot: bakeryDoorPivot,
      closedAngle: 0,
      openAngle: -1.32,
      axis: 'y',
      recessMesh: pastryRecess as unknown as THREE.Mesh,
    });

    // 2. CAFE TABLE + SQUISHABLE PASTEL CHAIR SIDE-BY-SIDE (Right side)
    const cafeTable = new THREE.Group();
    cafeTable.name = 'bakery_3d_cafe_table';
    cafeTable.position.set(0.96, 0, -0.52);
    root.add(cafeTable);

    addHeroMesh(new THREE.CylinderGeometry(0.075, 0.11, 0.66, 12), 0xcf915e, cafeTable, {
      pos: [0, 0.33, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 16), 0xcf915e, cafeTable, {
      pos: [0, 0.03, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.56, 0.56, 0.075, 22), 0xfff5e0, cafeTable, {
      pos: [0, 0.68, 0],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    // Pastel cake plate & steaming mug on table
    addHeroMesh(new THREE.CylinderGeometry(0.16, 0.14, 0.025, 16), 0xf7b09a, cafeTable, {
      pos: [-0.14, 0.73, 0.04],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.10, 14), 0xfff1ba, cafeTable, {
      pos: [-0.14, 0.79, 0.04],
      outlineColorHex: CREAM_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.065, 0.055, 0.11, 12), 0x9fd8be, cafeTable, {
      pos: [0.22, 0.775, 0.08],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });

    // Primary clickable squishable cafe chair beside table at exact sofaSeatPosition (1.64, 0.46, -0.22)
    const chairGroup = new THREE.Group();
    chairGroup.name = 'bakery_3d_cafe_chair';
    chairGroup.position.set(1.64, 0, -0.22);
    chairGroup.rotation.y = -0.42;
    root.add(chairGroup);
    const cLegGeo = new THREE.CylinderGeometry(0.03, 0.022, 0.40, 8);
    for (const [lx, lz] of [
      [-0.22, 0.20],
      [0.22, 0.20],
      [-0.22, -0.20],
      [0.22, -0.20],
    ]) {
      addHeroMesh(cLegGeo.clone(), 0xcf915e, chairGroup, {
        pos: [lx, 0.20, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    cLegGeo.dispose();
    addHeroMesh(createRoundedBoxGeometry(0.52, 0.46, 0.08, 6, 4, 2, 0.03), 0xdca06c, chairGroup, {
      pos: [0, 0.66, -0.22],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addDeformableCushion(0.54, 0.13, 0.50, 0xf48b70, chairGroup, [0, 0.44, 0.0], 0.13, 1.64, {
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: coralFabric,
    });

    // 3. CUTE SIDEWALK CHALKBOARD A-FRAME SIGN (Far left foreground)
    const signGroup = new THREE.Group();
    signGroup.position.set(-2.14, 0, 0.28);
    signGroup.rotation.y = 0.34;
    root.add(signGroup);
    addHeroMesh(createRoundedBoxGeometry(0.46, 0.68, 0.06, 4, 4, 2, 0.02), 0xdca06c, signGroup, {
      pos: [0, 0.35, 0.08],
      rot: [-0.18, 0, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.36, 0.52, 0.03, 3, 3, 2, 0.01), 0x3b4046, signGroup, {
      pos: [0, 0.37, 0.10],
      rot: [-0.18, 0, 0],
      addOutline: false,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.46, 0.68, 0.06, 4, 4, 2, 0.02), 0xc78b5a, signGroup, {
      pos: [0, 0.35, -0.08],
      rot: [0.18, 0, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
  } else if (roomId === 'supermarket_mart') {
    const WOOD_INK = 0x7a4e32;
    const MINT_INK = 0x447d64;
    const CORAL_INK = 0xb04e3c;
    const BLUE_INK = 0x456e94;
    const GOLD_INK = 0x997932;

    const mintStyle: PaintedHeroStyle = {
      topColorHex: 0xbaf0d6,
      shadowColorHex: 0x6ea88c,
      sheenStrength: 0.3,
    };
    const oakStyle: PaintedHeroStyle = {
      topColorHex: 0xf0c594,
      shadowColorHex: 0xa66e46,
      grainMode: 'wood',
      sheenStrength: 0.32,
    };

    // 1. CHECKOUT COUNTER + CONVEYOR BELT + CASH REGISTER (Left-center)
    const checkoutGroup = new THREE.Group();
    checkoutGroup.name = 'market_3d_checkout';
    checkoutGroup.position.set(-1.12, 0, -0.42);
    root.add(checkoutGroup);

    addHeroMesh(createRoundedBoxGeometry(1.56, 0.78, 0.68, 6, 4, 4, 0.04), 0x95d4b6, checkoutGroup, {
      pos: [0, 0.39, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: mintStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(1.62, 0.08, 0.74, 6, 2, 4, 0.025), 0xfdf2dc, checkoutGroup, {
      pos: [0, 0.81, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    // Conveyor belt strip on left half
    addHeroMesh(createRoundedBoxGeometry(0.86, 0.03, 0.42, 4, 2, 3, 0.01), 0x5c6670, checkoutGroup, {
      pos: [-0.26, 0.86, 0.02],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    // Grocery bag with baguette & greens on belt
    addHeroMesh(createRoundedBoxGeometry(0.24, 0.32, 0.18, 4, 3, 3, 0.02), 0xdca068, checkoutGroup, {
      pos: [-0.42, 1.03, 0.02],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(new THREE.SphereGeometry(0.085, 10, 8), 0x82c774, checkoutGroup, {
      pos: [-0.42, 1.21, 0.02],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });
    // Cute pastel cash register on right half
    addHeroMesh(createRoundedBoxGeometry(0.42, 0.24, 0.36, 4, 3, 4, 0.03), 0xfff5de, checkoutGroup, {
      pos: [0.44, 0.97, 0.0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.32, 0.20, 0.06, 4, 3, 2, 0.02), 0x80c2e8, checkoutGroup, {
      pos: [0.44, 1.15, -0.06],
      rot: [-0.22, 0, 0],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });

    // 2. TALL BEVERAGE MINI-FRIDGE WITH HINGED OPENING DOOR (Far left)
    const fridgeGroup = new THREE.Group();
    fridgeGroup.name = 'market_3d_fridge';
    fridgeGroup.position.set(-2.38, 0, -0.64);
    fridgeGroup.rotation.y = 0.22;
    root.add(fridgeGroup);

    addHeroMesh(createRoundedBoxGeometry(0.82, 1.54, 0.58, 6, 6, 4, 0.045), 0xfff8e8, fridgeGroup, {
      pos: [0, 0.77, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.84, 0.16, 0.60, 4, 2, 4, 0.03), 0x87ceb0, fridgeGroup, {
      pos: [0, 1.52, 0],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
      paintedStyle: mintStyle,
    });
    // Interior recess with shelves, milk cartons & juice bottles
    const fridgeRecess = new THREE.Group();
    fridgeRecess.visible = false;
    fridgeGroup.add(fridgeRecess);
    addHeroMesh(new THREE.PlaneGeometry(0.68, 1.24), 0xccebf2, fridgeRecess, {
      pos: [0, 0.76, 0.296],
      addOutline: false,
      supportsProjection: false,
    });
    for (const sy of [0.46, 0.88]) {
      addHeroMesh(createRoundedBoxGeometry(0.64, 0.03, 0.16, 2, 2, 2, 0.008), 0xfffbf0, fridgeRecess, {
        pos: [0, sy, 0.34],
        outlineColorHex: BLUE_INK,
        supportsProjection: false,
      });
    }
    // Milk carton, orange juice, strawberry drink inside
    addHeroMesh(createRoundedBoxGeometry(0.14, 0.24, 0.12, 2, 2, 2, 0.012), 0x7cb8e8, fridgeRecess, {
      pos: [-0.18, 0.60, 0.34],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.06, 0.065, 0.24, 10), 0xf9ae52, fridgeRecess, {
      pos: [0.02, 0.60, 0.34],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.06, 0.065, 0.22, 10), 0xf58478, fridgeRecess, {
      pos: [0.20, 0.59, 0.34],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.15, 0.22, 0.12, 2, 2, 2, 0.012), 0x9cd8bd, fridgeRecess, {
      pos: [-0.12, 1.01, 0.34],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.15, 0.22, 0.12, 2, 2, 2, 0.012), 0xfce078, fridgeRecess, {
      pos: [0.14, 1.01, 0.34],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });

    const fridgeDoorPivot = new THREE.Group();
    fridgeDoorPivot.position.set(-0.37, 0.76, 0.312);
    fridgeGroup.add(fridgeDoorPivot);
    addHeroMesh(createRoundedBoxGeometry(0.74, 1.28, 0.045, 4, 6, 2, 0.018), 0xd8f1f7, fridgeDoorPivot, {
      pos: [0.37, 0, 0.018],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xf4fcff, shadowColorHex: 0xaad4e6, sheenStrength: 0.48},
    });
    addHeroMesh(createRoundedBoxGeometry(0.045, 0.28, 0.045, 2, 3, 2, 0.012), 0xf48b70, fridgeDoorPivot, {
      pos: [0.66, 0.06, 0.052],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    doors.push({
      pivot: fridgeDoorPivot,
      closedAngle: 0,
      openAngle: -1.36,
      axis: 'y',
      recessMesh: fridgeRecess as unknown as THREE.Mesh,
    });

    // 3. CHUNKY 3D SHOPPING CART WITH SQUISHABLE SEAT (Right-center at 1.15, -0.05)
    const cartGroup = new THREE.Group();
    cartGroup.name = 'market_3d_shopping_cart';
    cartGroup.position.set(1.15, 0, -0.05);
    cartGroup.rotation.y = -0.22;
    root.add(cartGroup);

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.06, 14);
    for (const [wx, wz] of [
      [-0.38, 0.24],
      [0.38, 0.24],
      [-0.38, -0.24],
      [0.38, -0.24],
    ]) {
      addHeroMesh(wheelGeo.clone(), 0x56606b, cartGroup, {
        pos: [wx, 0.085, wz],
        rot: [Math.PI * 0.5, 0, 0],
        outlineColorHex: BLUE_INK,
        supportsProjection: false,
      });
    }
    wheelGeo.dispose();
    // Lower chassis & push handle frame
    addHeroMesh(createRoundedBoxGeometry(0.92, 0.06, 0.54, 4, 2, 4, 0.02), 0xd8e2ea, cartGroup, {
      pos: [0, 0.20, 0],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    // Sky-blue chunky basket shell
    addHeroMesh(createRoundedBoxGeometry(0.96, 0.44, 0.60, 6, 4, 4, 0.045), 0x80bce6, cartGroup, {
      pos: [0, 0.52, 0],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xa6d6f5, shadowColorHex: 0x578fb8, sheenStrength: 0.36},
    });
    // Coral push handle bar
    addHeroMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.62, 12), 0xf3866c, cartGroup, {
      pos: [0.54, 0.86, 0],
      rot: [Math.PI * 0.5, 0, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    for (const hz of [-0.26, 0.26]) {
      addHeroMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.26, 8), 0xd8e2ea, cartGroup, {
        pos: [0.48, 0.75, hz],
        rot: [0, 0, -0.35],
        outlineColorHex: BLUE_INK,
        supportsProjection: false,
      });
    }
    // Squishable cushion pad at top of cart seat (y ≈ 0.56)
    addDeformableCushion(0.76, 0.14, 0.46, 0xfce078, cartGroup, [-0.04, 0.72, 0], 0.13, 1.15, {
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff0a4, shadowColorHex: 0xd4ae44, grainMode: 'fabric', sheenStrength: 0.3},
    });

    // 4. PRODUCE FRUIT CRATE (Far right)
    const crateGroup = new THREE.Group();
    crateGroup.position.set(2.06, 0, -0.76);
    crateGroup.rotation.y = -0.32;
    root.add(crateGroup);
    addHeroMesh(createRoundedBoxGeometry(0.64, 0.38, 0.46, 4, 3, 4, 0.025), 0xd99b66, crateGroup, {
      pos: [0, 0.19, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    for (const [fx, fz, fHex] of [
      [-0.16, 0.06, 0xf26452],
      [0.02, -0.04, 0xf9a446],
      [0.18, 0.05, 0x8cc96c],
      [-0.06, 0.08, 0xf9c846],
    ] as Array<[number, number, number]>) {
      addHeroMesh(new THREE.SphereGeometry(0.10, 12, 10), fHex, crateGroup, {
        pos: [fx, 0.41, fz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
      });
    }
  } else if (roomId === 'police_station') {
    const WOOD_INK = 0x7a4e30;
    const BLUE_INK = 0x3b5d85;
    const GOLD_INK = 0x9c7b2e;
    const CORAL_INK = 0xa8483c;

    const oakStyle: PaintedHeroStyle = {
      topColorHex: 0xefc290,
      shadowColorHex: 0xa66d44,
      grainMode: 'wood',
      sheenStrength: 0.32,
    };
    const policeBlue: PaintedHeroStyle = {
      topColorHex: 0x8fc5eb,
      shadowColorHex: 0x4c7fa8,
      sheenStrength: 0.34,
    };

    // 1. SQUISHABLE WAITING BENCH (Left at exact sofaSeatPosition -1.28, 0.46, -0.58)
    const benchGroup = new THREE.Group();
    benchGroup.name = 'police_3d_waiting_bench';
    benchGroup.position.set(-1.28, 0, -0.58);
    root.add(benchGroup);
    for (const lx of [-0.52, 0.52]) {
      addHeroMesh(createRoundedBoxGeometry(0.10, 0.38, 0.48, 3, 3, 3, 0.02), 0xd49664, benchGroup, {
        pos: [lx, 0.19, 0],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    addHeroMesh(createRoundedBoxGeometry(1.24, 0.38, 0.09, 6, 3, 2, 0.03), 0xd49664, benchGroup, {
      pos: [0, 0.72, -0.22],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addDeformableCushion(1.22, 0.16, 0.52, 0x76b3e0, benchGroup, [0, 0.44, 0.02], 0.14, -1.28, {
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0x9ed0f2, shadowColorHex: 0x4f84b0, grainMode: 'fabric', sheenStrength: 0.3},
    });

    // 2. POLICE DUTY DESK + RADIO + GOLD STAR PLAQUE (Center-back)
    const deskGroup = new THREE.Group();
    deskGroup.name = 'police_3d_duty_desk';
    deskGroup.position.set(0.24, 0, -0.88);
    root.add(deskGroup);

    addHeroMesh(createRoundedBoxGeometry(1.42, 0.76, 0.64, 6, 4, 4, 0.04), 0xd69a66, deskGroup, {
      pos: [0, 0.38, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(1.50, 0.08, 0.70, 6, 2, 4, 0.025), 0xe6b07c, deskGroup, {
      pos: [0, 0.78, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    // Friendly gold star emblem on desk front
    addHeroMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 6), 0xfcd95e, deskGroup, {
      pos: [0, 0.44, 0.325],
      rot: [Math.PI * 0.5, 0, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    // Pastel monitor + walkie-talkie radio on desktop
    addHeroMesh(createRoundedBoxGeometry(0.42, 0.30, 0.07, 4, 3, 2, 0.02), 0x8cc6ec, deskGroup, {
      pos: [-0.26, 1.02, -0.06],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.14, 0.12, 0.14, 2, 2, 2, 0.015), 0x5c7288, deskGroup, {
      pos: [-0.26, 0.87, -0.06],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.14, 0.22, 0.09, 3, 3, 2, 0.02), 0x4c6882, deskGroup, {
      pos: [0.36, 0.93, 0.06],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), 0x4c6882, deskGroup, {
      pos: [0.40, 1.11, 0.06],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });

    // 3. TALL POWDER-BLUE POLICE GEAR LOCKER WITH HINGED DOOR (Far left)
    const lockerGroup = new THREE.Group();
    lockerGroup.name = 'police_3d_gear_locker';
    lockerGroup.position.set(-2.40, 0, -0.78);
    lockerGroup.rotation.y = 0.22;
    root.add(lockerGroup);

    addHeroMesh(createRoundedBoxGeometry(0.76, 1.54, 0.52, 6, 6, 4, 0.04), 0x76b0dc, lockerGroup, {
      pos: [0, 0.77, 0],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
      paintedStyle: policeBlue,
    });
    const policeRecess = new THREE.Group();
    policeRecess.visible = false;
    lockerGroup.add(policeRecess);
    addHeroMesh(new THREE.PlaneGeometry(0.62, 1.32), 0x3b4d63, policeRecess, {
      pos: [0, 0.78, 0.266],
      addOutline: false,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.58, 0.03, 0.14, 2, 2, 2, 0.008), 0xedf4fa, policeRecess, {
      pos: [0, 0.76, 0.30],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    // Police cap + yellow megaphone + flashlight inside
    addHeroMesh(new THREE.CylinderGeometry(0.13, 0.11, 0.11, 12), 0x4674a8, policeRecess, {
      pos: [-0.04, 0.86, 0.31],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.ConeGeometry(0.11, 0.22, 12), 0xfcd95e, policeRecess, {
      pos: [0.06, 0.44, 0.31],
      rot: [0, 0, -Math.PI * 0.45],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.20, 10), 0xf3866c, policeRecess, {
      pos: [-0.16, 0.42, 0.31],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });

    const policeDoorPivot = new THREE.Group();
    policeDoorPivot.position.set(-0.34, 0.78, 0.282);
    lockerGroup.add(policeDoorPivot);
    addHeroMesh(createRoundedBoxGeometry(0.68, 1.36, 0.045, 4, 6, 2, 0.016), 0x8cc3eb, policeDoorPivot, {
      pos: [0.34, 0, 0.018],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
      paintedStyle: policeBlue,
    });
    addHeroMesh(new THREE.SphereGeometry(0.036, 10, 8), 0xfcd95e, policeDoorPivot, {
      pos: [0.58, 0, 0.052],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    doors.push({
      pivot: policeDoorPivot,
      closedAngle: 0,
      openAngle: -1.36,
      axis: 'y',
      recessMesh: policeRecess as unknown as THREE.Mesh,
    });

    // 4. FRIENDLY MINI PATROL SCOOTER 3D (Right side near doorway)
    const scooterGroup = new THREE.Group();
    scooterGroup.name = 'police_3d_patrol_scooter';
    scooterGroup.position.set(1.56, 0, -0.24);
    scooterGroup.rotation.y = -0.45;
    root.add(scooterGroup);

    const scWheelGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.11, 16);
    for (const wx of [-0.42, 0.44]) {
      addHeroMesh(scWheelGeo.clone(), 0x47505a, scooterGroup, {
        pos: [wx, 0.20, 0],
        rot: [Math.PI * 0.5, 0, 0],
        outlineColorHex: BLUE_INK,
        supportsProjection: false,
      });
    }
    scWheelGeo.dispose();
    // Scooter body shell + tan seat + front shield + light beacon
    addHeroMesh(createRoundedBoxGeometry(0.96, 0.30, 0.34, 6, 4, 4, 0.06), 0x7bb7e6, scooterGroup, {
      pos: [-0.02, 0.40, 0],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
      paintedStyle: policeBlue,
    });
    addHeroMesh(createRoundedBoxGeometry(0.42, 0.12, 0.28, 4, 2, 4, 0.04), 0xdba16c, scooterGroup, {
      pos: [-0.18, 0.59, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.22, 0.56, 0.32, 4, 4, 4, 0.05), 0xf8fbfe, scooterGroup, {
      pos: [0.38, 0.56, 0],
      rot: [0, 0, 0.16],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.46, 10), 0x4a5f75, scooterGroup, {
      pos: [0.34, 0.86, 0],
      rot: [Math.PI * 0.5, 0, 0],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    // Cute flashing blue beacon pole at rear
    addHeroMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), 0xd8e2ea, scooterGroup, {
      pos: [-0.46, 0.66, 0],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.SphereGeometry(0.068, 12, 10), 0x5aa6f0, scooterGroup, {
      pos: [-0.46, 0.80, 0],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
  } else if (roomId === 'library_bookshop') {
    const WOOD_INK = 0x7c4c2c;
    const CORAL_INK = 0xa84b3a;
    const GOLD_INK = 0x99762e;
    const MINT_INK = 0x497d66;
    const BLUE_INK = 0x4a6c96;

    const oakStyle: PaintedHeroStyle = {
      topColorHex: 0xefc088,
      shadowColorHex: 0xa6683c,
      grainMode: 'wood',
      sheenStrength: 0.32,
    };

    // 1. GIANT SQUISHABLE READING BEANBAG (Left at exact sofaSeatPosition -0.96, 0.44, -0.34)
    const beanGroup = new THREE.Group();
    beanGroup.name = 'library_3d_beanbag';
    beanGroup.position.set(-0.96, 0, -0.34);
    root.add(beanGroup);

    // Soft pastel braided circular mat underneath
    addHeroMesh(new THREE.CylinderGeometry(0.86, 0.88, 0.03, 24), 0xf6dfab, beanGroup, {
      pos: [0, 0.015, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    // Plump deformable coral beanbag cushion
    addDeformableCushion(1.06, 0.46, 1.02, 0xf28568, beanGroup, [0, 0.28, 0.02], 0.20, -0.96, {
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffa68a, shadowColorHex: 0xc2553f, grainMode: 'fabric', sheenStrength: 0.3},
    });
    // Cozy mustard bolster pillow propped behind beanbag
    addHeroMesh(createRoundedBoxGeometry(0.68, 0.46, 0.24, 8, 5, 4, 0.11), 0xfcd96e, beanGroup, {
      pos: [0, 0.56, -0.34],
      rot: [0.22, 0, 0],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffec9c, shadowColorHex: 0xd4aa3e, grainMode: 'fabric', sheenStrength: 0.3},
    });

    // 2. LOW HONEY-OAK STORYBOOK READING TABLE + OPEN PICTURE BOOK + LAMP (Center-right)
    const readTable = new THREE.Group();
    readTable.name = 'library_3d_reading_table';
    readTable.position.set(0.62, 0, -0.48);
    root.add(readTable);

    const rtLegGeo = new THREE.CylinderGeometry(0.036, 0.028, 0.42, 10);
    for (const [lx, lz] of [
      [-0.50, 0.24],
      [0.50, 0.24],
      [-0.50, -0.24],
      [0.50, -0.24],
    ]) {
      addHeroMesh(rtLegGeo.clone(), 0xd1935c, readTable, {
        pos: [lx, 0.21, lz],
        outlineColorHex: WOOD_INK,
        supportsProjection: false,
        paintedStyle: oakStyle,
      });
    }
    rtLegGeo.dispose();
    addHeroMesh(createRoundedBoxGeometry(1.24, 0.09, 0.66, 8, 2, 4, 0.03), 0xdda16b, readTable, {
      pos: [0, 0.44, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    // Open storybook pages
    addHeroMesh(createRoundedBoxGeometry(0.24, 0.035, 0.30, 3, 2, 3, 0.008), 0xfffaf0, readTable, {
      pos: [-0.22, 0.51, 0.04],
      rot: [0, 0.08, -0.14],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.24, 0.035, 0.30, 3, 2, 3, 0.008), 0xfffaf0, readTable, {
      pos: [0.0, 0.51, 0.04],
      rot: [0, 0.08, 0.14],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    // Warm reading lamp on right edge of table
    addHeroMesh(new THREE.CylinderGeometry(0.07, 0.095, 0.14, 12), 0x90cfb4, readTable, {
      pos: [0.40, 0.55, -0.08],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.11, 0.19, 0.20, 14), 0xfff0b2, readTable, {
      pos: [0.40, 0.72, -0.08],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });

    // 3. STORYBOOK CUBBY CABINET WITH HINGED DOORS (Far right)
    const cabGroup = new THREE.Group();
    cabGroup.name = 'library_3d_story_cabinet';
    cabGroup.position.set(1.94, 0, -0.76);
    cabGroup.rotation.y = -0.26;
    root.add(cabGroup);

    addHeroMesh(createRoundedBoxGeometry(0.92, 1.18, 0.52, 6, 5, 4, 0.04), 0xd89c66, cabGroup, {
      pos: [0, 0.59, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    const libRecess = new THREE.Group();
    libRecess.visible = false;
    cabGroup.add(libRecess);
    addHeroMesh(new THREE.PlaneGeometry(0.76, 0.96), 0x523724, libRecess, {
      pos: [0, 0.60, 0.266],
      addOutline: false,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.72, 0.03, 0.14, 2, 2, 2, 0.008), 0xebc08c, libRecess, {
      pos: [0, 0.60, 0.30],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    // Colorful pop-up books & globe revealed inside
    for (const [bx, bHex, bInk] of [
      [-0.22, 0x86b5e6, BLUE_INK],
      [-0.08, 0xf38b70, CORAL_INK],
      [0.06, 0x96d6b8, MINT_INK],
      [0.20, 0xfce078, GOLD_INK],
    ] as Array<[number, number, number]>) {
      addHeroMesh(createRoundedBoxGeometry(0.11, 0.28, 0.12, 2, 2, 2, 0.01), bHex, libRecess, {
        pos: [bx, 0.76, 0.31],
        outlineColorHex: bInk,
        supportsProjection: false,
      });
    }
    addHeroMesh(new THREE.SphereGeometry(0.12, 12, 10), 0x7ec5d8, libRecess, {
      pos: [0.0, 0.34, 0.31],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });

    const libDoorPivot = new THREE.Group();
    libDoorPivot.position.set(-0.40, 0.60, 0.282);
    cabGroup.add(libDoorPivot);
    addHeroMesh(createRoundedBoxGeometry(0.80, 1.00, 0.045, 4, 5, 2, 0.016), 0xf6e6c4, libDoorPivot, {
      pos: [0.40, 0, 0.018],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.SphereGeometry(0.038, 10, 8), 0xf28568, libDoorPivot, {
      pos: [0.68, 0, 0.052],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    doors.push({
      pivot: libDoorPivot,
      closedAngle: 0,
      openAngle: -1.34,
      axis: 'y',
      recessMesh: libRecess as unknown as THREE.Mesh,
    });

    // 4. FOREGROUND WOODEN BOOK CRATE (Far left)
    const bookCrate = new THREE.Group();
    bookCrate.position.set(-2.04, 0, 0.28);
    bookCrate.rotation.y = 0.28;
    root.add(bookCrate);
    addHeroMesh(createRoundedBoxGeometry(0.56, 0.34, 0.40, 4, 3, 4, 0.025), 0xd49562, bookCrate, {
      pos: [0, 0.17, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
      paintedStyle: oakStyle,
    });
    addHeroMesh(createRoundedBoxGeometry(0.12, 0.34, 0.28, 2, 2, 2, 0.012), 0x86b5e6, bookCrate, {
      pos: [-0.14, 0.36, 0],
      rot: [0, 0, 0.12],
      outlineColorHex: BLUE_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.12, 0.36, 0.28, 2, 2, 2, 0.012), 0xf38b70, bookCrate, {
      pos: [0.02, 0.38, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.12, 0.32, 0.28, 2, 2, 2, 0.012), 0x96d6b8, bookCrate, {
      pos: [0.16, 0.35, 0],
      rot: [0, 0, -0.14],
      outlineColorHex: MINT_INK,
      supportsProjection: false,
    });
  } else if (roomId === 'beach_pier') {
    const SAND_INK = 0x9e7742;
    const CORAL_INK = 0xb04838;
    const AQUA_INK = 0x357c8c;
    const GOLD_INK = 0xa37c2c;
    const WOOD_INK = 0x7d4f2e;

    // 1. STRIPED BEACH UMBRELLA + SQUISHABLE BEACH LOUNGER (Left at exact sofaSeatPosition -1.04, 0.38, -0.44)
    const beachRest = new THREE.Group();
    beachRest.name = 'beach_3d_umbrella_lounger';
    beachRest.position.set(-1.04, 0, -0.44);
    root.add(beachRest);

    // Tall wooden beach umbrella pole + scalloped pastel coral & cream canopy
    addHeroMesh(new THREE.CylinderGeometry(0.036, 0.04, 1.96, 10), 0xdca068, beachRest, {
      pos: [-0.46, 0.98, -0.26],
      rot: [0.08, 0, -0.12],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.ConeGeometry(1.02, 0.42, 8), 0xf47f68, beachRest, {
      pos: [-0.34, 1.94, -0.18],
      rot: [0.08, 0.2, -0.12],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xffa690, shadowColorHex: 0xc95440, sheenStrength: 0.32},
    });
    addHeroMesh(new THREE.SphereGeometry(0.06, 10, 8), 0xfce27e, beachRest, {
      pos: [-0.32, 2.16, -0.16],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });

    // Wooden beach lounger frame + deformable turquoise striped cushion + yellow beach pillow
    addHeroMesh(createRoundedBoxGeometry(1.36, 0.16, 0.72, 6, 2, 4, 0.03), 0xdca068, beachRest, {
      pos: [0.08, 0.14, 0.02],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    addDeformableCushion(1.26, 0.18, 0.66, 0x6ecad4, beachRest, [0.08, 0.29, 0.02], 0.15, -1.04, {
      outlineColorHex: AQUA_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0x9ce3ea, shadowColorHex: 0x459ca6, grainMode: 'fabric', sheenStrength: 0.3},
    });
    addHeroMesh(createRoundedBoxGeometry(0.36, 0.24, 0.56, 6, 4, 4, 0.08), 0xfee178, beachRest, {
      pos: [-0.40, 0.44, 0.02],
      rot: [0, 0, -0.35],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });

    // 2. HINGED BEACH COOLER BOX WITH POPSICLES & DRINKS (Far left foreground)
    const coolerGroup = new THREE.Group();
    coolerGroup.name = 'beach_3d_cooler';
    coolerGroup.position.set(-1.92, 0, 0.24);
    coolerGroup.rotation.y = 0.36;
    root.add(coolerGroup);

    addHeroMesh(createRoundedBoxGeometry(0.68, 0.38, 0.44, 5, 3, 4, 0.035), 0x64b5e0, coolerGroup, {
      pos: [0, 0.19, 0],
      outlineColorHex: AQUA_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0x8cd0f2, shadowColorHex: 0x4188b0, sheenStrength: 0.38},
    });
    // Colorful popsicles & cold cans peeking out when lid opens
    addHeroMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), 0xf47f68, coolerGroup, {
      pos: [-0.14, 0.34, 0.02],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), 0xfce078, coolerGroup, {
      pos: [0.02, 0.35, -0.02],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), 0x90d6b4, coolerGroup, {
      pos: [0.16, 0.34, 0.03],
      outlineColorHex: AQUA_INK,
      supportsProjection: false,
    });
    const coolerLidPivot = new THREE.Group();
    coolerLidPivot.position.set(0, 0.38, -0.22);
    coolerGroup.add(coolerLidPivot);
    addHeroMesh(createRoundedBoxGeometry(0.72, 0.09, 0.48, 5, 2, 4, 0.03), 0xfffaf0, coolerLidPivot, {
      pos: [0, 0.045, 0.22],
      outlineColorHex: AQUA_INK,
      supportsProjection: false,
    });
    doors.push({
      pivot: coolerLidPivot,
      closedAngle: 0,
      openAngle: -1.18,
      axis: 'x',
    });

    // 3. MULTI-TOWER 3D SANDCASTLE + FLAG + BUCKET (Center-right)
    const castleGroup = new THREE.Group();
    castleGroup.name = 'beach_3d_sandcastle';
    castleGroup.position.set(0.88, 0, -0.28);
    root.add(castleGroup);

    const sandStyle: PaintedHeroStyle = {
      topColorHex: 0xffe9b5,
      shadowColorHex: 0xd4ad6a,
      sheenStrength: 0.22,
    };
    // Central castle keep
    addHeroMesh(createRoundedBoxGeometry(0.68, 0.42, 0.56, 5, 4, 4, 0.04), 0xf2cf8a, castleGroup, {
      pos: [0, 0.21, 0],
      outlineColorHex: SAND_INK,
      supportsProjection: false,
      paintedStyle: sandStyle,
    });
    // Arched dark-sand doorway
    addHeroMesh(createRoundedBoxGeometry(0.18, 0.22, 0.04, 4, 3, 2, 0.05), 0xb88b4c, castleGroup, {
      pos: [0, 0.11, 0.28],
      addOutline: false,
      supportsProjection: false,
    });
    // 4 Corner castle turrets with little pointed roofs
    for (const [tx, tz] of [
      [-0.32, 0.24],
      [0.32, 0.24],
      [-0.32, -0.24],
      [0.32, -0.24],
    ]) {
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.54, 12), 0xf4d494, castleGroup, {
        pos: [tx, 0.27, tz],
        outlineColorHex: SAND_INK,
        supportsProjection: false,
        paintedStyle: sandStyle,
      });
      addHeroMesh(new THREE.ConeGeometry(0.125, 0.18, 12), 0xeec47c, castleGroup, {
        pos: [tx, 0.62, tz],
        outlineColorHex: SAND_INK,
        supportsProjection: false,
      });
    }
    // Central tall spire & coral flag
    addHeroMesh(new THREE.CylinderGeometry(0.13, 0.15, 0.34, 12), 0xf6d89c, castleGroup, {
      pos: [0, 0.56, 0],
      outlineColorHex: SAND_INK,
      supportsProjection: false,
      paintedStyle: sandStyle,
    });
    addHeroMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6), 0x8f5b38, castleGroup, {
      pos: [0, 0.86, 0],
      outlineColorHex: WOOD_INK,
      supportsProjection: false,
    });
    addHeroMesh(createRoundedBoxGeometry(0.22, 0.12, 0.02, 2, 2, 2, 0.008), 0xf26e58, castleGroup, {
      pos: [0.11, 0.96, 0],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });
    // Coral beach bucket beside sandcastle
    addHeroMesh(new THREE.CylinderGeometry(0.11, 0.085, 0.20, 12), 0xf4846c, castleGroup, {
      pos: [-0.56, 0.10, 0.18],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
    });

    // 4. STANDING PASTEL SURFBOARD & BEACH BALL (Far right)
    const surfGroup = new THREE.Group();
    surfGroup.name = 'beach_3d_surfboard';
    surfGroup.position.set(1.98, 0, -0.66);
    surfGroup.rotation.y = -0.32;
    root.add(surfGroup);

    const boardGeo = new THREE.CapsuleGeometry(0.24, 1.32, 8, 16);
    boardGeo.scale(1.0, 1.0, 0.24);
    addHeroMesh(boardGeo, 0x76d1da, surfGroup, {
      pos: [0, 0.86, 0],
      rot: [0, 0, 0.10],
      outlineColorHex: AQUA_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xa4ebf0, shadowColorHex: 0x4ba5b0, sheenStrength: 0.44},
    });
    addHeroMesh(createRoundedBoxGeometry(0.42, 0.16, 0.13, 3, 2, 2, 0.02), 0xfce078, surfGroup, {
      pos: [-0.02, 1.04, 0],
      rot: [0, 0, 0.10],
      outlineColorHex: GOLD_INK,
      supportsProjection: false,
    });
    // Cheerful pastel beach ball in right foreground
    addHeroMesh(new THREE.SphereGeometry(0.22, 16, 14), 0xf5846c, root, {
      pos: [1.56, 0.22, 0.28],
      outlineColorHex: CORAL_INK,
      supportsProjection: false,
      paintedStyle: {topColorHex: 0xfff0a4, shadowColorHex: 0xd95f4a, sheenStrength: 0.45},
    });
  } else if (isThemedRoomId(roomId)) {
    buildThemedRoomProps(roomId, {
      root,
      doors,
      disposablesGeo,
      disposablesMat,
      createRoundedBoxGeometry,
      makeFlatHeroMat,
      addHeroMesh,
      addDeformableCushion,
    });
  }

  // Minimalist 2D Bluey-style curved crease FX decal (appears dynamically on mattress/sofa during impact & resting)
  let creaseDecalMesh: THREE.Mesh | null = null;
  let creaseBaseY = 0.64;
  let creaseBaseZ = -0.52;
  let creaseMinX = -0.7;
  let creaseMaxX = 0.9;
  let creaseDefaultX = 0;

  if (cushions.length > 0 && typeof document !== 'undefined') {
    const creaseTex = createBlueyCreaseTexture();
    disposablesTex.push(creaseTex);
    const creaseGeo = new THREE.PlaneGeometry(1.06, 0.54);
    const creaseMat = new THREE.MeshBasicMaterial({
      map: creaseTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    disposablesGeo.push(creaseGeo);
    disposablesMat.push(creaseMat);

    creaseDecalMesh = new THREE.Mesh(creaseGeo, creaseMat);
    creaseDecalMesh.name = 'bluey_2d_crease_fx';
    creaseDecalMesh.renderOrder = 6;
    creaseDecalMesh.visible = false;

    if (roomId === 'bedroom_cozy' && povId === 'front') {
      // Positioned cleanly across top-front slope of cozy_3d_bed mattress/quilt so 2D crease lines read clearly in Master 2.5D!
      creaseBaseY = 0.665;
      creaseBaseZ = -0.44;
      creaseMinX = -0.68;
      creaseMaxX = 1.05;
      creaseDefaultX = 0.08;
      creaseDecalMesh.rotation.x = -Math.PI * 0.34;
    } else {
      // Sofa seat cushion plane spanning ALL cushions (so 3-seater sofas center cleanly instead of biasing to cushion[0])
      const primary = cushions[Math.floor(cushions.length / 2)];
      primary.mesh.updateMatrixWorld(true);
      const bb = primary.mesh.geometry.boundingBox;
      const topLocalY = bb ? bb.max.y : 0.14;
      const worldPos = new THREE.Vector3(0, topLocalY + 0.02, 0.08);
      primary.mesh.localToWorld(worldPos);
      creaseBaseY = worldPos.y;
      creaseBaseZ = worldPos.z;
      let minCx = Infinity;
      let maxCx = -Infinity;
      for (const c of cushions) {
        minCx = Math.min(minCx, c.centerX - c.width * 0.36);
        maxCx = Math.max(maxCx, c.centerX + c.width * 0.36);
      }
      creaseDefaultX = (minCx + maxCx) * 0.5;
      creaseMinX = minCx;
      creaseMaxX = maxCx;
      creaseDecalMesh.rotation.x = -Math.PI * 0.38;
    }
    creaseDecalMesh.position.set(creaseDefaultX, creaseBaseY, creaseBaseZ);
    root.add(creaseDecalMesh);
  }

  let currentSquish = 0;

  const updateSquish = (squishAmount: number, contactWorldX: number | null) => {
    currentSquish = squishAmount;
    projectionMat.uniforms.uSquish.value = squishAmount;
    heroSquishUniform.value = squishAmount;

    for (const cushion of cushions) {
      const posAttr = cushion.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = cushion.basePositions;
      const sw = cushion.squishWeights;
      const bw = cushion.bulgeWeights;

      // Convert contact X into cushion local space if provided; otherwise uniform center depression
      const localContactX = contactWorldX !== null ? contactWorldX - cushion.centerX : 0;
      const sigma = cushion.width * 0.48;
      const invTwoSigmaSq = 1 / Math.max(2 * sigma * sigma, 0.05);

      for (let i = 0; i < posAttr.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const bz = base[i * 3 + 2];

        let falloff = 1;
        if (contactWorldX !== null) {
          const dx = bx - localContactX;
          falloff = 0.22 + 0.78 * Math.exp(-(dx * dx) * invTwoSigmaSq);
        } else {
          const dx = bx;
          falloff = 0.45 + 0.55 * Math.exp(-(dx * dx) * invTwoSigmaSq);
        }

        arr[i * 3] = bx;
        arr[i * 3 + 1] = by - squishAmount * cushion.maxDip * sw[i] * falloff;
        arr[i * 3 + 2] = bz + squishAmount * 0.045 * bw[i] * falloff;
      }
      posAttr.needsUpdate = true;
    }

    if (creaseDecalMesh) {
      const opacity = computeCreaseFxOpacity(squishAmount);
      creaseDecalMesh.visible = opacity > 0.01;
      if (creaseDecalMesh.visible) {
        const mat = creaseDecalMesh.material as THREE.MeshBasicMaterial;
        mat.opacity = opacity;
        const targetX =
          contactWorldX !== null
            ? THREE.MathUtils.clamp(contactWorldX, creaseMinX, creaseMaxX)
            : creaseDefaultX;
        const dipOffset = Math.min(0.14, Math.max(0, squishAmount) * 0.11);
        const stretchX = 0.88 + Math.min(0.28, squishAmount * 0.28);
        creaseDecalMesh.position.set(targetX, creaseBaseY - dipOffset, creaseBaseZ);
        creaseDecalMesh.scale.set(stretchX, 0.92 + Math.min(0.22, squishAmount * 0.2), 1);
      }
    }
  };

  let isOrbit3DMode = false;
  let currentDoorOpen = 0;

  // Track which top-level furniture groups contain swinging Y-axis doors or hideWhenClosed doors
  const yDoorTopGroups = new Set<THREE.Object3D>();
  const hidden25DDoorTopGroups = new Set<THREE.Object3D>();
  for (const door of doors) {
    let cur: THREE.Object3D | null = door.pivot;
    while (cur && cur.parent && cur.parent !== root) {
      cur = cur.parent;
    }
    if (cur && cur.parent === root) {
      if (door.axis !== 'x') {
        yDoorTopGroups.add(cur);
      }
      if (door.hideWhenClosedIn25D) {
        hidden25DDoorTopGroups.add(cur);
      }
    }
  }
  const orbitOnlySet = new Set<THREE.Object3D>(orbitOnlyGroups);
  const perspectiveMode = getRoomPerspectiveMode(roomId, povId);
  const isAngledPerspective = perspectiveMode !== 'straight_elevation';

  // Ground every front-room furniture prop group with a soft watercolor floor contact shadow
  // so tables, cushions, beds, and bonsai sit naturally on both straight and diagonal floors.
  if (povId === 'front') {
    const sharedContactMat = createSoftFloorContactShadowMaterial(
      isAngledPerspective ? 0.24 : 0.18,
    );
    disposablesMat.push(sharedContactMat);
    const sharedContactGeo = new THREE.PlaneGeometry(1, 1);
    sharedContactGeo.rotateX(-Math.PI / 2);
    disposablesGeo.push(sharedContactGeo);

    const localBox = new THREE.Box3();
    const childBox = new THREE.Box3();
    for (const child of root.children) {
      if (!(child instanceof THREE.Group)) continue;
      if (orbitOnlySet.has(child) || hidden25DDoorTopGroups.has(child)) continue;

      // Measure the group's local-space bounding box while keeping rotation/position isolated
      localBox.makeEmpty();
      child.updateMatrixWorld(true);
      const invParent = new THREE.Matrix4().copy(child.matrixWorld).invert();
      child.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        if (outlineMeshes.includes(node)) return;
        if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
        if (!node.geometry.boundingBox) return;
        childBox.copy(node.geometry.boundingBox);
        childBox.applyMatrix4(node.matrixWorld);
        childBox.applyMatrix4(invParent);
        localBox.union(childBox);
      });

      if (localBox.isEmpty() || localBox.min.y > 0.14) continue;
      const sizeX = localBox.max.x - localBox.min.x;
      const sizeZ = localBox.max.z - localBox.min.z;
      if (sizeX < 0.14 || sizeZ < 0.10) continue;

      const cx = (localBox.min.x + localBox.max.x) * 0.5;
      const cz = (localBox.min.z + localBox.max.z) * 0.5;
      const shadowMesh = new THREE.Mesh(sharedContactGeo, sharedContactMat);
      shadowMesh.name = `${child.name || 'prop'}_contact_shadow`;
      shadowMesh.position.set(cx, 0.005, cz);
      shadowMesh.scale.set(sizeX * 1.18, 1, sizeZ * 1.18);
      shadowMesh.renderOrder = 1;
      child.add(shadowMesh);
    }
  }

  interface InternalEditableItem {
    info: DefaultRoomItemInfo;
    group: THREE.Group;
    baseScaleX: number;
    baseScaleY: number;
    baseScaleZ: number;
    userScale: number;
    hidden: boolean;
    localCenterX: number;
    localCenterZ: number;
    baseRadius: number;
    gizmoGroup: THREE.Group;
    ringMesh: THREE.Mesh;
    stemMesh: THREE.Mesh;
    rotateHandleMesh: THREE.Mesh;
  }

  const editableItemMap = new Map<string, InternalEditableItem>();
  const editableItems: DefaultRoomItemInfo[] = [];
  let selectedItemId: string | null = null;
  let gizmosHidden = false;

  const sharedRingGeo = new THREE.RingGeometry(0.9, 1.0, 44);
  const sharedRingMat = new THREE.MeshBasicMaterial({
    color: 0xe87a3e,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const sharedStemGeo = new THREE.BoxGeometry(0.036, 0.012, 0.24);
  const sharedStemMat = new THREE.MeshBasicMaterial({
    color: 0x56c596,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    toneMapped: false,
  });
  const sharedHandleGeo = new THREE.SphereGeometry(0.095, 18, 14);
  const sharedHandleMat = new THREE.MeshBasicMaterial({
    color: 0x45c493,
    toneMapped: false,
  });
  const sharedCollarGeo = new THREE.RingGeometry(0.095, 0.125, 24);
  const sharedCollarMat = new THREE.MeshBasicMaterial({
    color: 0xfaf6f0,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  disposablesGeo.push(sharedRingGeo, sharedStemGeo, sharedHandleGeo, sharedCollarGeo);
  disposablesMat.push(sharedRingMat, sharedStemMat, sharedHandleMat, sharedCollarMat);

  {
    const usedIds = new Set<string>();
    const labelCounts = new Map<string, number>();
    const localBox = new THREE.Box3();
    const childBox = new THREE.Box3();
    let idx = 0;

    for (const child of root.children) {
      if (!(child instanceof THREE.Group)) continue;
      if (orbitOnlySet.has(child) || hidden25DDoorTopGroups.has(child)) continue;

      // Measure local footprint for crisp floor selection ring + rotation handle
      localBox.makeEmpty();
      child.updateMatrixWorld(true);
      const invParent = new THREE.Matrix4().copy(child.matrixWorld).invert();
      let meshCount = 0;
      child.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        if (outlineMeshes.includes(node)) return;
        if (node.name.endsWith('_contact_shadow')) return;
        if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
        if (!node.geometry.boundingBox) return;
        childBox.copy(node.geometry.boundingBox);
        childBox.applyMatrix4(node.matrixWorld);
        childBox.applyMatrix4(invParent);
        localBox.union(childBox);
        meshCount += 1;
      });
      if (meshCount === 0 || localBox.isEmpty()) continue;

      const rawId = (child.name || `item_${idx}`).replace(/[^a-zA-Z0-9_-]/g, '_');
      let id = rawId;
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${rawId}_${suffix}`;
        suffix += 1;
      }
      usedIds.add(id);

      const baseLabel = formatDefaultRoomItemLabel(child.name || '', idx);
      const seenCount = (labelCounts.get(baseLabel) ?? 0) + 1;
      labelCounts.set(baseLabel, seenCount);
      const label = seenCount > 1 ? `${baseLabel} ${seenCount}` : baseLabel;

      const sizeX = Math.max(0.24, localBox.max.x - localBox.min.x);
      const sizeZ = Math.max(0.24, localBox.max.z - localBox.min.z);
      const cx = (localBox.min.x + localBox.max.x) * 0.5;
      const cz = (localBox.min.z + localBox.max.z) * 0.5;
      const baseRadius = Math.max(0.32, Math.min(1.25, Math.max(sizeX, sizeZ) * 0.54));

      child.userData.defaultRoomItemId = id;

      const gizmoGroup = new THREE.Group();
      gizmoGroup.name = `${id}_gizmo`;
      gizmoGroup.userData.isDefaultItemGizmo = true;
      gizmoGroup.visible = false;
      gizmoGroup.position.set(cx, 0, cz);

      const ringMesh = new THREE.Mesh(sharedRingGeo, sharedRingMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.024;
      ringMesh.renderOrder = 10;
      ringMesh.userData.isDefaultItemGizmo = true;
      gizmoGroup.add(ringMesh);

      const stemMesh = new THREE.Mesh(sharedStemGeo, sharedStemMat);
      stemMesh.position.set(0, 0.028, baseRadius + 0.12);
      stemMesh.renderOrder = 11;
      stemMesh.userData.isDefaultItemGizmo = true;
      gizmoGroup.add(stemMesh);

      const rotateHandleMesh = new THREE.Mesh(sharedHandleGeo, sharedHandleMat);
      rotateHandleMesh.position.set(0, 0.08, baseRadius + 0.24);
      rotateHandleMesh.renderOrder = 12;
      rotateHandleMesh.userData.defaultRoomItemRotateHandleId = id;
      rotateHandleMesh.userData.isDefaultItemGizmo = true;

      const collar = new THREE.Mesh(sharedCollarGeo, sharedCollarMat);
      collar.rotation.x = -Math.PI / 2;
      collar.position.y = -0.05;
      collar.userData.defaultRoomItemRotateHandleId = id;
      collar.userData.isDefaultItemGizmo = true;
      rotateHandleMesh.add(collar);
      gizmoGroup.add(rotateHandleMesh);

      child.add(gizmoGroup);

      const info: DefaultRoomItemInfo = {
        id,
        label,
        baseX: Math.round(child.position.x * 100) / 100,
        baseY: Math.round(child.position.y * 100) / 100,
        baseZ: Math.round(child.position.z * 100) / 100,
        baseRotY: Math.round(child.rotation.y * 1000) / 1000,
      };
      editableItems.push(info);
      editableItemMap.set(id, {
        info,
        group: child,
        baseScaleX: child.scale.x || 1,
        baseScaleY: child.scale.y || 1,
        baseScaleZ: child.scale.z || 1,
        userScale: 1,
        hidden: false,
        localCenterX: cx,
        localCenterZ: cz,
        baseRadius,
        gizmoGroup,
        ringMesh,
        stemMesh,
        rotateHandleMesh,
      });
      idx += 1;
    }
  }

  const syncItemLayout = (item: InternalEditableItem) => {
    const isMinimal2D = minimal2DUniform.value > 0.5;
    const zScale = computeProp2DDepthScale(
      isOrbit3DMode,
      isMinimal2D,
      yDoorTopGroups.has(item.group),
      Math.abs(item.group.rotation.y),
      isAngledPerspective,
    );
    const sx = item.baseScaleX * item.userScale;
    const sy = item.baseScaleY * item.userScale;
    const sz = item.baseScaleZ * item.userScale * zScale;
    item.group.scale.set(sx, sy, sz);
    item.group.visible = !item.hidden;

    // Counter-scale gizmo so floor ring stays perfectly circular and handle stays crisp at any scale or 2D depth compression
    item.gizmoGroup.scale.set(
      1 / Math.max(0.12, Math.abs(sx)),
      1 / Math.max(0.12, Math.abs(sy)),
      1 / Math.max(0.12, Math.abs(sz)),
    );
    const ringRadius = Math.max(0.38, Math.min(2.1, item.baseRadius * item.userScale + 0.08));
    item.ringMesh.scale.set(ringRadius, ringRadius, 1);
    const stemLen = 0.24;
    item.stemMesh.position.set(0, 0.028, ringRadius + stemLen * 0.5);
    item.rotateHandleMesh.position.set(0, 0.08, ringRadius + stemLen);
    item.gizmoGroup.visible = !gizmosHidden && !item.hidden && selectedItemId === item.info.id;
  };

  const sync2DFlatCutoutLayout = () => {
    const isMinimal2D = minimal2DUniform.value > 0.5;
    for (const child of root.children) {
      if (!(child instanceof THREE.Group)) continue;
      if (orbitOnlySet.has(child) || hidden25DDoorTopGroups.has(child)) continue;
      const editableId = child.userData.defaultRoomItemId as string | undefined;
      const item = editableId ? editableItemMap.get(editableId) : undefined;
      if (item) {
        syncItemLayout(item);
        continue;
      }
      const zScale = computeProp2DDepthScale(
        isOrbit3DMode,
        isMinimal2D,
        yDoorTopGroups.has(child),
        Math.abs(child.rotation.y),
        isAngledPerspective,
      );
      child.scale.z = zScale;
    }
    if (creaseDecalMesh && roomId === 'bedroom_cozy' && povId === 'front') {
      creaseBaseZ = !isOrbit3DMode && isMinimal2D ? -0.54 : -0.44;
      creaseDecalMesh.position.z = creaseBaseZ;
    }
  };

  const applyItemOverrides = (
    overrides: Record<string, DefaultRoomItemOverride> | undefined,
  ) => {
    for (const item of editableItemMap.values()) {
      const state = resolveDefaultRoomItemState(item.info, overrides?.[item.info.id]);
      item.group.position.set(state.x, state.y, state.z);
      item.group.rotation.y = state.rotY;
      item.userScale = state.scale;
      item.hidden = state.hidden;
      syncItemLayout(item);
    }
  };

  const setSelectedItemId = (id: string | null) => {
    selectedItemId = id;
    for (const item of editableItemMap.values()) {
      item.gizmoGroup.visible = !gizmosHidden && !item.hidden && selectedItemId === item.info.id;
    }
  };

  const setGizmosHidden = (hidden: boolean) => {
    gizmosHidden = hidden;
    for (const item of editableItemMap.values()) {
      item.gizmoGroup.visible = !gizmosHidden && !item.hidden && selectedItemId === item.info.id;
    }
  };

  const getEditableItemRef = (id: string): HybridEditableItemRef | null => {
    const item = editableItemMap.get(id);
    if (!item) return null;
    return {
      group: item.group,
      rotateHandle: item.rotateHandleMesh,
      gizmoGroup: item.gizmoGroup,
      info: item.info,
      syncLayout: () => syncItemLayout(item),
    };
  };

  const syncDoorVisibility = () => {
    for (const door of doors) {
      if (door.hideWhenClosedIn25D) {
        door.pivot.visible = isOrbit3DMode || currentDoorOpen > 0.015;
      }
    }
  };

  const updateDoors = (openAmount: number) => {
    const t = THREE.MathUtils.clamp(openAmount, 0, 1);
    currentDoorOpen = t;
    for (const door of doors) {
      const angle = THREE.MathUtils.lerp(door.closedAngle, door.openAngle, t);
      if (door.axis === 'x') {
        door.pivot.rotation.x = angle;
      } else {
        door.pivot.rotation.y = angle;
      }
      if (door.recessMesh) {
        door.recessMesh.visible = t > 0.02;
      }
    }
    syncDoorVisibility();
  };

  const setRenderMode = (
    mode: HybridPropMode,
    bgTexture: THREE.Texture | null,
    outlineThickness: number,
    minimal2D = true,
  ) => {
    minimal2DUniform.value = minimal2D ? 1 : 0;

    if (mode === 'off' || (roomId === 'studio_sunlit' && povId === 'front')) {
      root.visible = false;
      return;
    }

    root.visible = true;
    const useProjection = mode === 'projected' && Boolean(bgTexture);
    projectionMat.uniforms.uBgTex.value = bgTexture;

    for (const item of managedMeshes) {
      if (useProjection && item.supportsProjection) {
        item.mesh.material = projectionMat;
      } else {
        item.mesh.material = item.heroMaterial;
      }
    }

    outlineWidthUniform.value = Math.max(0, outlineThickness) * (minimal2D ? 0.011 : 0.0094);
    // In projected mode, hide thick outlines on projected geometry so painted 2D lines shine through cleanly
    const showOutlines = outlineThickness > 0.05 && !useProjection;
    for (const out of outlineMeshes) {
      out.visible = showOutlines;
    }
    sync2DFlatCutoutLayout();
  };

  const updateProjectionUniforms = (
    bufferWidth: number,
    bufferHeight: number,
    texAspect: number,
    fitContain: boolean,
    viewRect?: {offsetNormX: number; offsetNormY: number; subNormW: number; subNormH: number},
  ) => {
    projectionMat.uniforms.uResolution.value.set(
      Math.max(bufferWidth, 1),
      Math.max(bufferHeight, 1),
    );
    projectionMat.uniforms.uTexAspect.value = texAspect > 0 ? texAspect : 16 / 9;
    projectionMat.uniforms.uFitContain.value = fitContain ? 1 : 0;
    projectionMat.uniforms.uSquish.value = currentSquish;
    if (viewRect) {
      projectionMat.uniforms.uViewRect.value.set(
        viewRect.offsetNormX,
        viewRect.offsetNormY,
        viewRect.subNormW,
        viewRect.subNormH,
      );
    } else {
      projectionMat.uniforms.uViewRect.value.set(0, 0, 1, 1);
    }
  };

  const setPlateHarmony = (harmony: PlateColorHarmony | null) => {
    const resolved = harmony ?? NEUTRAL_PLATE_COLOR_HARMONY;
    // Convert sRGB chromatic gain smoothly into Three.js linear shader space
    plateHarmonyUniforms.uPlateAmbientGain.value.set(
      Math.pow(Math.max(0.5, resolved.ambientGain[0]), 1.75),
      Math.pow(Math.max(0.5, resolved.ambientGain[1]), 1.75),
      Math.pow(Math.max(0.5, resolved.ambientGain[2]), 1.75),
    );
    plateHarmonyUniforms.uPlateAmbientColor.value.setHex(resolved.ambientHex);
    plateHarmonyUniforms.uPlateInkTint.value.setHex(resolved.inkTintHex);
    plateHarmonyUniforms.uPlateSunColor.value.setHex(resolved.sunHighlightHex);
    plateHarmonyUniforms.uPlateParams.value.set(
      resolved.gradeStrength,
      resolved.saturationBoost,
      resolved.sunStrength,
      resolved.sunBiasX,
    );
  };

  const setCameraMode = (isOrbit3D: boolean) => {
    isOrbit3DMode = isOrbit3D;
    for (const grp of orbitOnlyGroups) {
      grp.visible = isOrbit3D;
    }
    syncDoorVisibility();
    sync2DFlatCutoutLayout();
  };

  const dispose = () => {
    for (const geo of disposablesGeo) {
      geo.dispose();
    }
    for (const mat of disposablesMat) {
      mat.dispose();
    }
    for (const tex of disposablesTex) {
      tex.dispose();
    }
  };

  return {
    roomId,
    povId,
    root,
    hasDoors: doors.length > 0,
    editableItems,
    updateSquish,
    updateDoors,
    applyItemOverrides,
    setSelectedItemId,
    getEditableItemRef,
    setGizmosHidden,
    setRenderMode,
    setPlateHarmony,
    updateProjectionUniforms,
    setCameraMode,
    dispose,
  };
}
