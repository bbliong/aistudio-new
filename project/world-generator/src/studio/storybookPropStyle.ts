import * as THREE from 'three';
import {NEUTRAL_PLATE_COLOR_HARMONY, PlateColorHarmony} from './plateColorHarmony';

export interface RgbNormalized {
  r: number;
  g: number;
  b: number;
}

export interface HslTuple {
  h: number;
  s: number;
  l: number;
}

export interface StorybookPropPalette {
  /** Softened, sunlit pastel fill color harmonized with hand-painted 2D backgrounds */
  fillHex: number;
  /** Gentle warm-lit top face color */
  topHex: number;
  /** Soft warm gouache shadow color (never harsh grey/black) */
  shadowHex: number;
  /** Subtle warm sunlit highlight sheen color */
  sheenHex: number;
  /** Soft colored-pencil self-colored outline (sel-out) matched to this piece's fill */
  outlineHex: number;
  /** Slightly lighter upper-edge pencil tone for natural hand-drawn line variation */
  outlineLightHex: number;
}

export function hexToRgbNorm(hex: number): RgbNormalized {
  const clean = Math.max(0, Math.min(0xffffff, Math.round(hex)));
  return {
    r: ((clean >> 16) & 0xff) / 255,
    g: ((clean >> 8) & 0xff) / 255,
    b: (clean & 0xff) / 255,
  };
}

export function rgbNormToHex(r: number, g: number, b: number): number {
  const rr = Math.max(0, Math.min(255, Math.round(r * 255)));
  const gg = Math.max(0, Math.min(255, Math.round(g * 255)));
  const bb = Math.max(0, Math.min(255, Math.round(b * 255)));
  return (rr << 16) | (gg << 8) | bb;
}

export function rgbNormToHsl(r: number, g: number, b: number): HslTuple {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) * 0.5;
  if (max === min) return {h: 0, s: 0, l};
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  return {h: h / 6, s, l};
}

export function hslToRgbNorm(h: number, s: number, l: number): RgbNormalized {
  const hh = ((h % 1) + 1) % 1;
  const ss = Math.max(0, Math.min(1, s));
  const ll = Math.max(0, Math.min(1, l));
  if (ss <= 0.0001) return {r: ll, g: ll, b: ll};

  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const hue2rgb = (tIn: number) => {
    let t = tIn;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return {
    r: hue2rgb(hh + 1 / 3),
    g: hue2rgb(hh),
    b: hue2rgb(hh - 1 / 3),
  };
}

function lerpRgb(a: RgbNormalized, b: RgbNormalized, t: number): RgbNormalized {
  const k = Math.max(0, Math.min(1, t));
  return {
    r: a.r + (b.r - a.r) * k,
    g: a.g + (b.g - a.g) * k,
    b: a.b + (b.b - a.b) * k,
  };
}

const WARM_PAPER_HONEY: RgbNormalized = hexToRgbNorm(0xffe8ba);
const WARM_PENCIL_COCOA: RgbNormalized = hexToRgbNorm(0x9e6038);
const WARM_SHADOW_CINNAMON: RgbNormalized = hexToRgbNorm(0xb46d40);

/**
 * Harmonizes raw 3D prop fill colors into the warm, golden-pastel gouache palette
 * of hand-painted 2D storybook backgrounds while preserving rich sunlit wood/foliage chroma.
 */
export function harmonizeStorybookPropColor(
  rawColorHex: number,
  warmGlazeStrength = 0.07,
): number {
  const rgb = hexToRgbNorm(rawColorHex);
  const hsl = rgbNormToHsl(rgb.r, rgb.g, rgb.b);

  // Gently tame only hyper-neon digital saturation while keeping warm golden wood & foliage vivid
  const softSat = hsl.s > 0.78 ? Math.min(0.78, hsl.s * 0.90) : hsl.s * 0.96;

  // Lift overly heavy dark values subtly without turning medium wood/terracotta into chalky beige
  const liftedLight = Math.max(0.36, Math.min(0.94, hsl.l * 0.86 + 0.11));

  const pastel = hslToRgbNorm(hsl.h, softSat, liftedLight);
  const glazed = lerpRgb(pastel, WARM_PAPER_HONEY, warmGlazeStrength);
  return rgbNormToHex(glazed.r, glazed.g, glazed.b);
}

/**
 * Derives a cozy warm colored-pencil outline ("sel-out") from the prop's own
 * harmonized fill color, matching the warm caramel-sienna / olive / terracotta strokes
 * of the 2D painted cabinets and furniture (never harsh black, never muddy cold grey).
 */
export function deriveStorybookOutlineColor(
  harmonizedFillHex: number,
  hintInkHex?: number,
): number {
  const fillRgb = hexToRgbNorm(harmonizedFillHex);
  const fillHsl = rgbNormToHsl(fillRgb.r, fillRgb.g, fillRgb.b);

  // Self-colored warm ink stroke: clearly readable (~35-54% lightness), rich warm chroma
  const targetL = Math.max(0.35, Math.min(0.54, fillHsl.l * 0.58 - 0.02));
  const targetS = Math.min(0.56, Math.max(0.24, fillHsl.s * 0.88 + 0.08));
  const selfPencil = hslToRgbNorm(fillHsl.h, targetS, targetL);

  let blended = lerpRgb(selfPencil, WARM_PENCIL_COCOA, 0.34);

  if (typeof hintInkHex === 'number') {
    const hintRgb = hexToRgbNorm(hintInkHex);
    const hintHsl = rgbNormToHsl(hintRgb.r, hintRgb.g, hintRgb.b);
    const liftedHint = hslToRgbNorm(
      hintHsl.h,
      Math.min(0.54, hintHsl.s * 0.84),
      Math.max(0.36, Math.min(0.54, hintHsl.l * 0.66 + 0.17)),
    );
    blended = lerpRgb(blended, liftedHint, 0.28);
  }

  return rgbNormToHex(blended.r, blended.g, blended.b);
}

/**
 * Builds the full harmonized storybook palette for a 3D prop mesh (fill, warm top,
 * cozy warm watercolor shadow, sunlit sheen, and colored-pencil outline pair).
 */
export function buildStorybookPropPalette(
  rawFillHex: number,
  opts?: {
    rawTopHex?: number;
    rawShadowHex?: number;
    rawSheenHex?: number;
    hintOutlineHex?: number;
  },
): StorybookPropPalette {
  const fillHex = harmonizeStorybookPropColor(rawFillHex, 0.09);
  const fillRgb = hexToRgbNorm(fillHex);

  const topHex =
    typeof opts?.rawTopHex === 'number'
      ? harmonizeStorybookPropColor(opts.rawTopHex, 0.12)
      : (() => {
          const lit = lerpRgb(fillRgb, WARM_PAPER_HONEY, 0.22);
          return rgbNormToHex(lit.r, lit.g, lit.b);
        })();

  const shadowHex =
    typeof opts?.rawShadowHex === 'number'
      ? harmonizeStorybookPropColor(opts.rawShadowHex, 0.06)
      : (() => {
          const fHsl = rgbNormToHsl(fillRgb.r, fillRgb.g, fillRgb.b);
          const shaded = hslToRgbNorm(
            fHsl.h,
            Math.min(0.56, fHsl.s * 0.96 + 0.05),
            Math.max(0.30, fHsl.l * 0.76),
          );
          const warmShaded = lerpRgb(shaded, WARM_SHADOW_CINNAMON, 0.22);
          return rgbNormToHex(warmShaded.r, warmShaded.g, warmShaded.b);
        })();

  const sheenHex =
    typeof opts?.rawSheenHex === 'number'
      ? harmonizeStorybookPropColor(opts.rawSheenHex, 0.22)
      : (() => {
          const sh = lerpRgb(fillRgb, WARM_PAPER_HONEY, 0.56);
          return rgbNormToHex(sh.r, sh.g, sh.b);
        })();

  const outlineHex = deriveStorybookOutlineColor(fillHex, opts?.hintOutlineHex);
  const outRgb = hexToRgbNorm(outlineHex);
  const outLight = lerpRgb(outRgb, WARM_PAPER_HONEY, 0.22);

  return {
    fillHex,
    topHex,
    shadowHex,
    sheenHex,
    outlineHex,
    outlineLightHex: rgbNormToHex(outLight.r, outLight.g, outLight.b),
  };
}

/**
 * Computes a gentle per-mesh outline width multiplier so small delicate props
 * (cups, plates, knobs, apples) get finer colored-pencil strokes instead of thick borders.
 */
export function computeOutlineSizeFactor(boundingRadius: number): number {
  if (!Number.isFinite(boundingRadius) || boundingRadius <= 0) return 0.88;
  const normalized = (boundingRadius - 0.08) / 0.85;
  return Math.round(Math.max(0.58, Math.min(1.06, 0.58 + normalized * 0.48)) * 100) / 100;
}

export type RoomPerspectiveMode = 'straight_elevation' | 'angled_corner' | 'angled_pov';

/**
 * Rooms whose front background plate uses an angled 2-point diagonal corner perspective
 * rather than a straight 1-point front wall elevation.
 */
export const ANGLED_CORNER_FRONT_ROOMS: ReadonlySet<string> = new Set(['house_tatami']);

/**
 * Classifies a room + POV plate's architectural perspective so 2.5D props never suffer
 * non-uniform Z-shearing or crushed tabletops on diagonal/angled floor grids.
 */
export function getRoomPerspectiveMode(
  roomId: string,
  povId: string = 'front',
): RoomPerspectiveMode {
  if (povId !== 'front') return 'angled_pov';
  if (ANGLED_CORNER_FRONT_ROOMS.has(roomId)) return 'angled_corner';
  return 'straight_elevation';
}

/**
 * Computes the local Z-depth flattening factor for layered furniture (sofas, beds,
 * nightstands, tables):
 * - Straight 1-point front rooms (bedroom, living room): flattens front-facing furniture
 *   to 0.44x so beds & sofas read as crisp flat 2D storybook cutouts.
 * - Angled 2-point corner rooms (house_tatami), non-front POVs (reverse/side/corner),
 *   rotated props (|rotY| > 0.12), Orbit 3D, or Soft 3D: preserves 1.0x true perspective
 *   depth so angled tabletops, tea chests, and side/corner furniture align cleanly with
 *   diagonal floor lines without cardboard shearing.
 */
export function computeProp2DDepthScale(
  isOrbit3D: boolean,
  minimal2D: boolean,
  hasYAxisDoor: boolean,
  absRotationY: number,
  isAngledPerspective = false,
): number {
  if (isOrbit3D || !minimal2D) return 1.0;
  if (isAngledPerspective) return 1.0;
  if (Math.abs(absRotationY) > 0.12) return 1.0;
  if (hasYAxisDoor) return 0.78;
  return 0.44;
}

export interface StorybookShadingProfile {
  /** Zero in Flat 2D so curved pillows, lamps, and cushions never show 3D CG specular/fresnel */
  specularStrength: number;
  fresnelStrength: number;
  wrapDiffuseStrength: number;
  /** Crisp 2D internal corner crease line intensity for boxy furniture */
  creaseInkStrength: number;
  /** Clean crisp outline opacity floor */
  outlineMinAlpha: number;
}

/**
 * Returns the calibrated NPR shading profile differentiating true Flat 2D storybook
 * illustration layers from volumetric Soft 3D mode.
 */
export function computeStorybookFlat2DProfile(minimal2D: boolean): StorybookShadingProfile {
  if (minimal2D) {
    return {
      specularStrength: 0,
      fresnelStrength: 0,
      wrapDiffuseStrength: 0,
      creaseInkStrength: 0.62,
      outlineMinAlpha: 0.92,
    };
  }
  return {
    specularStrength: 0.82,
    fresnelStrength: 0.15,
    wrapDiffuseStrength: 0.40,
    creaseInkStrength: 0.18,
    outlineMinAlpha: 0.74,
  };
}

export interface PlateHarmonyUniforms {
  uPlateAmbientGain: {value: THREE.Vector3};
  uPlateAmbientColor: {value: THREE.Color};
  uPlateInkTint: {value: THREE.Color};
  uPlateSunColor: {value: THREE.Color};
  /** x = gradeStrength (0..1), y = saturationBoost, z = sunStrength (0..1), w = sunBiasX (-1..1) */
  uPlateParams: {value: THREE.Vector4};
}

export function createDefaultPlateHarmonyUniforms(): PlateHarmonyUniforms {
  return {
    uPlateAmbientGain: {value: new THREE.Vector3(1, 1, 1)},
    uPlateAmbientColor: {value: new THREE.Color(0xfff4e0)},
    uPlateInkTint: {value: new THREE.Color(0x9e6038)},
    uPlateSunColor: {value: new THREE.Color(0xfff5c4)},
    uPlateParams: {value: new THREE.Vector4(0, 1, 0, 0)},
  };
}

export function applyPlateHarmonyToUniforms(
  uniforms: PlateHarmonyUniforms,
  harmony: PlateColorHarmony | null | undefined,
): void {
  const resolved = harmony ?? NEUTRAL_PLATE_COLOR_HARMONY;
  uniforms.uPlateAmbientGain.value.set(
    Math.pow(Math.max(0.5, resolved.ambientGain[0]), 1.75),
    Math.pow(Math.max(0.5, resolved.ambientGain[1]), 1.75),
    Math.pow(Math.max(0.5, resolved.ambientGain[2]), 1.75),
  );
  uniforms.uPlateAmbientColor.value.setHex(resolved.ambientHex);
  uniforms.uPlateInkTint.value.setHex(resolved.inkTintHex);
  uniforms.uPlateSunColor.value.setHex(resolved.sunHighlightHex);
  uniforms.uPlateParams.value.set(
    resolved.gradeStrength,
    resolved.saturationBoost,
    resolved.sunStrength,
    resolved.sunBiasX,
  );
}

/**
 * Creates a crisp warm 2D storybook outline ShaderMaterial for props:
 * - In Flat 2D mode: clean, steady, opaque self-colored ink lines harmonized with the active 2D room plate
 * - In Soft 3D mode: gentle hand-drawn colored-pencil tooth grain & subtle stroke weight variation
 */
export function createStorybookOutlineMaterial(
  thicknessUniform: {value: number},
  inkColorHex: number,
  inkLightHex: number,
  sizeFactor = 0.90,
  minimal2DUniform: {value: number} = {value: 1},
  plateHarmony?: PlateHarmonyUniforms,
): THREE.ShaderMaterial {
  const harmony = plateHarmony ?? createDefaultPlateHarmonyUniforms();
  return new THREE.ShaderMaterial({
    uniforms: {
      uOutlineWidth: thicknessUniform,
      uSizeFactor: {value: sizeFactor},
      uMinimal2D: minimal2DUniform,
      uInkColor: {value: new THREE.Color(inkColorHex)},
      uInkLight: {value: new THREE.Color(inkLightHex)},
      uPlateInkTint: harmony.uPlateInkTint,
      uPlateParams: harmony.uPlateParams,
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOutlineNormal;
      uniform float uOutlineWidth;
      uniform float uSizeFactor;
      uniform float uMinimal2D;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 smoothDir = length(aOutlineNormal) > 0.001
          ? normalize(aOutlineNormal)
          : normalize(normal);
        vec4 baseWorld = modelMatrix * vec4(position, 1.0);

        float isFlat2D = clamp(uMinimal2D, 0.0, 1.0);

        // Compute exact inverse-transpose world normal so non-uniform 2.5D Z-flattening never squishes outline width
        vec3 viewN = normalize(normalMatrix * smoothDir);
        vec3 worldN = normalize(viewN * mat3(viewMatrix));

        // Steady, razor-smooth 2D storybook ink stroke in Flat 2D; gently hand-sketched wobble in Soft 3D
        float strokeWave =
          sin(baseWorld.x * 14.0 + baseWorld.y * 11.5 + baseWorld.z * 9.8) * 0.55 +
          cos(baseWorld.y * 24.0 - baseWorld.x * 18.0) * 0.45;
        float weightMod = mix(0.84 + 0.24 * strokeWave, 1.0, isFlat2D);

        vec3 tangentA = normalize(cross(worldN, vec3(0.0, 1.0, 0.05) + worldN.yzx * 0.15));
        float wobbleAmt =
          sin(baseWorld.x * 9.5 + baseWorld.y * 8.8 + baseWorld.z * 7.6) *
          mix(0.0015, 0.0, isFlat2D) *
          uSizeFactor;

        float width = max(0.0, uOutlineWidth) * uSizeFactor * weightMod;
        // Extrude in world space along worldN for even ~2px silhouette thickness even on 0.44x Z-flattened 2D cutouts
        vec4 wp = vec4(baseWorld.xyz + worldN * width + tangentA * wobbleAmt, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = worldN;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uInkColor;
      uniform vec3 uInkLight;
      uniform vec3 uPlateInkTint;
      uniform vec4 uPlateParams;
      uniform float uMinimal2D;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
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
        float isFlat2D = clamp(uMinimal2D, 0.0, 1.0);
        vec2 paperCoord = vWorldPos.xy * 34.0 + vWorldPos.zy * 18.0;
        float fineTooth = valueNoise(paperCoord * 2.5);
        float broadGrain = valueNoise(paperCoord * 0.45);
        float pencilGrain = mix(broadGrain, fineTooth, 0.58);

        float topLift = smoothstep(0.20, 0.85, vWorldNormal.y);
        // Flat 2D keeps uniform crisp warm ink (matching character & 2D room linework); Soft 3D adds pencil tooth lift
        vec3 strokeCol = mix(
          uInkColor,
          uInkLight,
          mix(topLift * 0.24 + pencilGrain * 0.12, topLift * 0.08 + pencilGrain * 0.04, isFlat2D)
        );

        // Harmonize outline ink warmth/hue directly toward the active 2D plate's painted linework
        float gradeStr = clamp(uPlateParams.x, 0.0, 1.0);
        if (gradeStr > 0.001) {
          strokeCol = mix(strokeCol, uPlateInkTint, gradeStr * 0.48);
        }

        float alpha = mix(
          mix(0.74, 0.94, pencilGrain) * mix(0.98, 0.88, topLift),
          mix(0.95, 1.0, pencilGrain),
          isFlat2D
        );

        gl_FragColor = vec4(strokeCol, alpha);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
}
