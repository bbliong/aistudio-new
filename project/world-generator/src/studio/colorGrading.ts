export type ColorGradePresetId =
  | 'natural'
  | 'pastel_harmony'
  | 'morning_sun'
  | 'golden_sunset'
  | 'mint_breeze'
  | 'cozy_storybook'
  | 'twilight_cinema';

export interface ColorGradeSettings {
  preset: ColorGradePresetId;
  /** Scales the preset's look strength (0..1) */
  intensity: number;
  /** Manual warmth tweak (-1 cool .. +1 warm) */
  warmth: number;
  /** Manual saturation multiplier (0.6..1.4) */
  saturation: number;
  /** Manual contrast multiplier (0.8..1.25) */
  contrast: number;
  /** Soft edge vignette strength (0..1) */
  vignette: number;
}

export interface ColorGradePresetDef {
  id: ColorGradePresetId;
  label: string;
  shortLabel: string;
  description: string;
  swatchHex: string;
  accentHex: string;
  /** Base filter deltas at intensity = 1 */
  brightnessDelta: number;
  contrastDelta: number;
  saturateDelta: number;
  sepiaAmount: number;
  hueRotateDeg: number;
  /** Unified atmospheric wash pulling 2D plate + 3D props + characters together */
  washRgb: [number, number, number];
  washBlendMode: 'soft-light' | 'multiply' | 'overlay';
  washOpacity: number;
  /** Diagonal soft directional sunlight/ambient glow */
  sunGlowRgb: [number, number, number];
  sunGlowOpacity: number;
  sunOriginCss: string;
  /** Gentle colored vignette (never harsh black) */
  vignetteRgb: [number, number, number];
  vignetteBaseOpacity: number;
}

export const COLOR_GRADE_PRESETS: readonly ColorGradePresetDef[] = [
  {
    id: 'natural',
    label: 'Asli (Netral)',
    shortLabel: 'Asli',
    description: 'Warna asli tanpa color grading tambahan',
    swatchHex: '#E8E2DA',
    accentHex: '#B8ADA0',
    brightnessDelta: 0,
    contrastDelta: 0,
    saturateDelta: 0,
    sepiaAmount: 0,
    hueRotateDeg: 0,
    washRgb: [255, 248, 238],
    washBlendMode: 'soft-light',
    washOpacity: 0,
    sunGlowRgb: [255, 245, 224],
    sunGlowOpacity: 0,
    sunOriginCss: '18% 12%',
    vignetteRgb: [110, 86, 68],
    vignetteBaseOpacity: 0,
  },
  {
    id: 'pastel_harmony',
    label: 'Pastel Menyatu',
    shortLabel: 'Pastel Menyatu',
    description: 'Menyatukan karakter 3D, properti & latar 2D dengan cahaya krem-madu lembut ala animasi TV',
    swatchHex: '#F7D9B8',
    accentHex: '#E8A87C',
    brightnessDelta: 0.025,
    contrastDelta: -0.055,
    saturateDelta: 0.06,
    sepiaAmount: 0.09,
    hueRotateDeg: -2,
    washRgb: [255, 224, 186],
    washBlendMode: 'soft-light',
    washOpacity: 0.34,
    sunGlowRgb: [255, 243, 212],
    sunGlowOpacity: 0.24,
    sunOriginCss: '16% 10%',
    vignetteRgb: [152, 114, 88],
    vignetteBaseOpacity: 0.16,
  },
  {
    id: 'morning_sun',
    label: 'Pagi Hangat',
    shortLabel: 'Pagi Hangat',
    description: 'Sinar matahari pagi cerah dengan sorotan hangat dari sudut kiri atas',
    swatchHex: '#FFE29C',
    accentHex: '#F5B85B',
    brightnessDelta: 0.05,
    contrastDelta: -0.03,
    saturateDelta: 0.12,
    sepiaAmount: 0.12,
    hueRotateDeg: -4,
    washRgb: [255, 228, 162],
    washBlendMode: 'soft-light',
    washOpacity: 0.42,
    sunGlowRgb: [255, 247, 200],
    sunGlowOpacity: 0.36,
    sunOriginCss: '12% 8%',
    vignetteRgb: [164, 120, 74],
    vignetteBaseOpacity: 0.14,
  },
  {
    id: 'golden_sunset',
    label: 'Senja Emas',
    shortLabel: 'Senja Emas',
    description: 'Nuansa sore aprikot keemasan yang hangat untuk adegan keluarga & cerita',
    swatchHex: '#F5A67E',
    accentHex: '#E87A3E',
    brightnessDelta: 0.01,
    contrastDelta: -0.02,
    saturateDelta: 0.14,
    sepiaAmount: 0.2,
    hueRotateDeg: -8,
    washRgb: [248, 174, 122],
    washBlendMode: 'soft-light',
    washOpacity: 0.48,
    sunGlowRgb: [255, 214, 162],
    sunGlowOpacity: 0.32,
    sunOriginCss: '84% 16%',
    vignetteRgb: [142, 78, 62],
    vignetteBaseOpacity: 0.24,
  },
  {
    id: 'mint_breeze',
    label: 'Segar Pastel',
    shortLabel: 'Segar Pastel',
    description: 'Cahaya siang sejuk bernuansa mint-langit yang bersih dan segar',
    swatchHex: '#B6E6DF',
    accentHex: '#6CC4B8',
    brightnessDelta: 0.03,
    contrastDelta: -0.04,
    saturateDelta: 0.07,
    sepiaAmount: 0.02,
    hueRotateDeg: 5,
    washRgb: [192, 242, 238],
    washBlendMode: 'soft-light',
    washOpacity: 0.36,
    sunGlowRgb: [232, 252, 255],
    sunGlowOpacity: 0.26,
    sunOriginCss: '22% 10%',
    vignetteRgb: [86, 126, 134],
    vignetteBaseOpacity: 0.15,
  },
  {
    id: 'cozy_storybook',
    label: 'Buku Cerita',
    shortLabel: 'Buku Cerita',
    description: 'Kontras lembut seperti kertas ilustrasi buku anak bergaya pastel hangat',
    swatchHex: '#EAD8BE',
    accentHex: '#C6A37E',
    brightnessDelta: 0.02,
    contrastDelta: -0.1,
    saturateDelta: -0.08,
    sepiaAmount: 0.18,
    hueRotateDeg: -2,
    washRgb: [244, 222, 192],
    washBlendMode: 'multiply',
    washOpacity: 0.14,
    sunGlowRgb: [255, 246, 228],
    sunGlowOpacity: 0.22,
    sunOriginCss: '50% 18%',
    vignetteRgb: [138, 108, 82],
    vignetteBaseOpacity: 0.22,
  },
  {
    id: 'twilight_cinema',
    label: 'Malam Lentera',
    shortLabel: 'Malam Lentera',
    description: 'Bayangan nila lembut dengan pendar cahaya lentera hangat di tengah panggung',
    swatchHex: '#8E9FD6',
    accentHex: '#F0B86E',
    brightnessDelta: -0.08,
    contrastDelta: 0.05,
    saturateDelta: 0.08,
    sepiaAmount: 0.06,
    hueRotateDeg: 8,
    washRgb: [122, 144, 214],
    washBlendMode: 'multiply',
    washOpacity: 0.22,
    sunGlowRgb: [255, 212, 146],
    sunGlowOpacity: 0.36,
    sunOriginCss: '50% 34%',
    vignetteRgb: [46, 52, 92],
    vignetteBaseOpacity: 0.36,
  },
] as const;

export const DEFAULT_COLOR_GRADE_SETTINGS: ColorGradeSettings = {
  preset: 'pastel_harmony',
  intensity: 0.72,
  warmth: 0,
  saturation: 1.0,
  contrast: 1.0,
  vignette: 0.15,
};

export interface ComputedColorGradeEffect {
  isActive: boolean;
  presetDef: ColorGradePresetDef;
  cssFilter: string;
  washColor: string;
  washBlendMode: 'soft-light' | 'multiply' | 'overlay';
  washOpacity: number;
  sunGlowGradient: string;
  sunGlowRgb: [number, number, number];
  sunGlowOpacity: number;
  sunOriginNorm: [number, number];
  vignetteGradient: string;
  vignetteRgb: [number, number, number];
  vignetteOpacity: number;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

export function getColorGradePreset(id: ColorGradePresetId): ColorGradePresetDef {
  return COLOR_GRADE_PRESETS.find((p) => p.id === id) ?? COLOR_GRADE_PRESETS[0];
}

export function getNextColorGradePresetId(current: ColorGradePresetId): ColorGradePresetId {
  const idx = COLOR_GRADE_PRESETS.findIndex((p) => p.id === current);
  const nextIdx = (idx + 1) % COLOR_GRADE_PRESETS.length;
  return COLOR_GRADE_PRESETS[nextIdx].id;
}

function parseSunOriginNorm(originCss: string): [number, number] {
  const parts = originCss.trim().split(/\s+/);
  const x = parseFloat(parts[0] ?? '20') / 100;
  const y = parseFloat(parts[1] ?? '15') / 100;
  return [clamp(x, 0, 1), clamp(y, 0, 1)];
}

/**
 * Computes deterministic CSS & 2D-canvas color-grading parameters that pull the 2D painted
 * background, 3D furniture/accessories, and 3D characters into one cohesive pastel look.
 */
export function computeColorGradeEffect(settings: ColorGradeSettings): ComputedColorGradeEffect {
  const presetDef = getColorGradePreset(settings.preset);
  const intensity = settings.preset === 'natural' ? 0 : clamp(settings.intensity, 0, 1);
  const warmth = clamp(settings.warmth, -1, 1);
  const satMult = clamp(settings.saturation, 0.6, 1.4);
  const conMult = clamp(settings.contrast, 0.8, 1.25);
  const manualVignette = clamp(settings.vignette, 0, 1);

  const brightness = clamp(1 + presetDef.brightnessDelta * intensity + warmth * 0.02, 0.78, 1.22);
  const contrast = clamp((1 + presetDef.contrastDelta * intensity) * conMult, 0.75, 1.35);
  const saturate = clamp((1 + presetDef.saturateDelta * intensity) * satMult, 0.55, 1.55);
  const sepia = clamp(presetDef.sepiaAmount * intensity + Math.max(0, warmth) * 0.14, 0, 0.45);
  const hueDeg = clamp(presetDef.hueRotateDeg * intensity - warmth * 6, -24, 24);

  // Blend manual warmth tint into the atmospheric color wash
  const baseWash = presetDef.washRgb;
  const warmTarget: [number, number, number] = warmth >= 0 ? [255, 214, 164] : [178, 224, 255];
  const warmMix = Math.abs(warmth) * 0.55;
  const wr = Math.round(baseWash[0] * (1 - warmMix) + warmTarget[0] * warmMix);
  const wg = Math.round(baseWash[1] * (1 - warmMix) + warmTarget[1] * warmMix);
  const wb = Math.round(baseWash[2] * (1 - warmMix) + warmTarget[2] * warmMix);

  const washOpacity = round3(clamp(presetDef.washOpacity * intensity + Math.abs(warmth) * 0.16, 0, 0.62));
  const sunGlowOpacity = round3(clamp(presetDef.sunGlowOpacity * intensity, 0, 0.5));
  const vignetteOpacity = round3(
    clamp(
      presetDef.vignetteBaseOpacity * intensity + (manualVignette - 0.15) * 0.45,
      0,
      0.65,
    ),
  );

  const filterParts: string[] = [];
  if (Math.abs(brightness - 1) > 0.004) filterParts.push(`brightness(${round3(brightness)})`);
  if (Math.abs(contrast - 1) > 0.004) filterParts.push(`contrast(${round3(contrast)})`);
  if (Math.abs(saturate - 1) > 0.004) filterParts.push(`saturate(${round3(saturate)})`);
  if (sepia > 0.004) filterParts.push(`sepia(${round3(sepia)})`);
  if (Math.abs(hueDeg) > 0.2) filterParts.push(`hue-rotate(${round3(hueDeg)}deg)`);

  const cssFilter = filterParts.length > 0 ? filterParts.join(' ') : 'none';
  const isActive =
    cssFilter !== 'none' || washOpacity > 0.002 || sunGlowOpacity > 0.002 || vignetteOpacity > 0.002;

  const [sr, sg, sb] = presetDef.sunGlowRgb;
  const [vr, vg, vb] = presetDef.vignetteRgb;

  return {
    isActive,
    presetDef,
    cssFilter,
    washColor: `rgb(${wr}, ${wg}, ${wb})`,
    washBlendMode: presetDef.washBlendMode,
    washOpacity,
    sunGlowGradient: `radial-gradient(ellipse 85% 75% at ${presetDef.sunOriginCss}, rgba(${sr}, ${sg}, ${sb}, 0.85) 0%, rgba(${sr}, ${sg}, ${sb}, 0.22) 48%, rgba(${sr}, ${sg}, ${sb}, 0) 80%)`,
    sunGlowRgb: presetDef.sunGlowRgb,
    sunGlowOpacity,
    sunOriginNorm: parseSunOriginNorm(presetDef.sunOriginCss),
    vignetteGradient: `radial-gradient(ellipse 78% 74% at 50% 50%, rgba(${vr}, ${vg}, ${vb}, 0) 56%, rgba(${vr}, ${vg}, ${vb}, 0.72) 100%)`,
    vignetteRgb: presetDef.vignetteRgb,
    vignetteOpacity,
  };
}

/**
 * Paints the unified atmospheric wash, directional sunlight harmony, and soft colored vignette
 * directly onto a 2D export canvas (PNG snapshot, 4-Shot contact sheet, or WebM video frame).
 */
export function paintColorGradeOverlaysOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  effect: ComputedColorGradeEffect,
  suppressSunGlow = false,
): void {
  if (!effect.isActive) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  if (effect.washOpacity > 0.002) {
    ctx.globalCompositeOperation = effect.washBlendMode;
    ctx.globalAlpha = effect.washOpacity;
    ctx.fillStyle = effect.washColor;
    ctx.fillRect(x, y, width, height);
  }

  if (!suppressSunGlow && effect.sunGlowOpacity > 0.002) {
    const [ox, oy] = effect.sunOriginNorm;
    const cx = x + width * ox;
    const cy = y + height * oy;
    const radius = Math.max(width, height) * 0.78;
    const [sr, sg, sb] = effect.sunGlowRgb;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, 0.85)`);
    grad.addColorStop(0.55, `rgba(${sr}, ${sg}, ${sb}, 0.22)`);
    grad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = effect.sunGlowOpacity;
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, width, height);
  }

  if (effect.vignetteOpacity > 0.002) {
    const cx = x + width * 0.5;
    const cy = y + height * 0.5;
    const innerR = Math.min(width, height) * 0.38;
    const outerR = Math.hypot(width * 0.5, height * 0.5) * 1.05;
    const [vr, vg, vb] = effect.vignetteRgb;
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, `rgba(${vr}, ${vg}, ${vb}, 0)`);
    grad.addColorStop(1, `rgba(${vr}, ${vg}, ${vb}, 0.72)`);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = effect.vignetteOpacity;
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, width, height);
  }

  ctx.restore();
}
