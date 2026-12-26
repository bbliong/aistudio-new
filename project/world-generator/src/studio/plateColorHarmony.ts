import {hexToRgbNorm, hslToRgbNorm, rgbNormToHex, rgbNormToHsl} from './storybookPropStyle';

export interface PlateColorHarmony {
  /** Dominant midtone wall/wood ambient color sampled from the 2D background plate */
  ambientHex: number;
  /** Luminance-preserving chromatic gain [r, g, b] (~0.84..1.18) aligning prop color temperature to the plate */
  ambientGain: [number, number, number];
  /** Warm/cool painted linework tint sampled from the plate's darker strokes & wood trim */
  inkTintHex: number;
  /** Brightest sunlit floor/wall bounce tint sampled from the plate */
  sunHighlightHex: number;
  /** Horizontal center of the brightest sunlight on the plate (-1 left, 0 center, +1 right) */
  sunBiasX: number;
  /** Strength of painted sunlight contrast in the plate (0..1) */
  sunStrength: number;
  /** Saturation multiplier matched to the plate's paint vibrancy (0.96..1.24) */
  saturationBoost: number;
  /** Positive for warm golden/peach/amber plates, negative for cool sky/aqua plates (-1..1) */
  warmthShift: number;
  /** Blend factor: 0 for neutral un-sampled fallback, 1 when sampled from an active plate */
  gradeStrength: number;
}

export const NEUTRAL_PLATE_COLOR_HARMONY: PlateColorHarmony = {
  ambientHex: 0xfff4e0,
  ambientGain: [1, 1, 1],
  inkTintHex: 0x9c5f38,
  sunHighlightHex: 0xfff5c4,
  sunBiasX: 0,
  sunStrength: 0,
  saturationBoost: 1,
  warmthShift: 0,
  gradeStrength: 0,
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Pure pixel-level analyzer that extracts ambient color temperature, paint vibrancy,
 * painted linework tint, and sunlit floor bounce from any 2D background plate.
 */
export function extractPlateColorHarmonyFromPixels(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): PlateColorHarmony {
  if (width <= 0 || height <= 0 || rgba.length < width * height * 4) {
    return {...NEUTRAL_PLATE_COLOR_HARMONY};
  }

  const xMin = Math.floor(width * 0.04);
  const xMax = Math.max(xMin + 1, Math.ceil(width * 0.96));
  const yMin = Math.floor(height * 0.06);
  const yMax = Math.max(yMin + 1, Math.ceil(height * 0.95));

  let ambR = 0;
  let ambG = 0;
  let ambB = 0;
  let ambW = 0;
  let satSum = 0;
  let satW = 0;

  let inkR = 0;
  let inkG = 0;
  let inkB = 0;
  let inkW = 0;

  // Track lower/mid floor & wall zone luminance to detect painted sunbeams & bright bounce patches
  const floorSamples: Array<{r: number; g: number; b: number; luma: number; xNorm: number}> = [];
  const floorYStart = Math.floor(height * 0.42);
  const floorYEnd = Math.max(floorYStart + 1, Math.ceil(height * 0.94));

  for (let y = yMin; y < yMax; y++) {
    for (let x = xMin; x < xMax; x++) {
      const idx = (y * width + x) * 4;
      const a = rgba[idx + 3];
      if (a < 180) continue;

      const r = rgba[idx] / 255;
      const g = rgba[idx + 1] / 255;
      const b = rgba[idx + 2] / 255;
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;
      const hsl = rgbNormToHsl(r, g, b);

      // 1. Midtone wall/wood/floor painted ambience (skip blown-out pure white sky & black borders)
      if (luma >= 0.28 && luma <= 0.91) {
        const w = 0.30 + chroma * 1.65;
        ambR += r * w;
        ambG += g * w;
        ambB += b * w;
        ambW += w;

        const sw = 0.25 + (luma >= 0.38 && luma <= 0.85 ? 0.75 : 0.25);
        satSum += hsl.s * sw;
        satW += sw;
      }

      // 2. Painted linework & warm/cool wood trim strokes (darker colored pixels)
      if (luma >= 0.16 && luma <= 0.56 && hsl.s >= 0.14) {
        const iw = 0.25 + hsl.s * 1.4;
        inkR += r * iw;
        inkG += g * iw;
        inkB += b * iw;
        inkW += iw;
      }

      // 3. Floor & lower-wall sunlight sampling
      if (y >= floorYStart && y < floorYEnd) {
        const xNorm = (x - xMin) / Math.max(1, xMax - xMin - 1);
        floorSamples.push({r, g, b, luma, xNorm});
      }
    }
  }

  if (ambW < 1e-4) {
    return {...NEUTRAL_PLATE_COLOR_HARMONY};
  }

  const avgR = clamp(ambR / ambW, 0.05, 1);
  const avgG = clamp(ambG / ambW, 0.05, 1);
  const avgB = clamp(ambB / ambW, 0.05, 1);
  const ambientHex = rgbNormToHex(avgR, avgG, avgB);
  const avgLuma = Math.max(0.22, 0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB);

  // Luminance-preserving chromatic temperature gain (shifts cool taupe -> warm honey wood without darkening)
  const rawGainR = avgR / avgLuma;
  const rawGainG = avgG / avgLuma;
  const rawGainB = avgB / avgLuma;

  let gR = clamp(1 + (rawGainR - 1) * 0.82, 0.84, 1.18);
  let gG = clamp(1 + (rawGainG - 1) * 0.82, 0.88, 1.12);
  let gB = clamp(1 + (rawGainB - 1) * 0.82, 0.80, 1.18);

  const gainLuma = Math.max(0.25, 0.2126 * gR + 0.7152 * gG + 0.0722 * gB);
  gR = clamp(gR / gainLuma, 0.84, 1.20);
  gG = clamp(gG / gainLuma, 0.88, 1.14);
  gB = clamp(gB / gainLuma, 0.78, 1.20);

  const warmthShift = clamp((avgR - avgB) * 2.1, -1, 1);

  // Derive paint vibrancy multiplier from plate's actual midtone saturation
  const avgSat = satW > 0 ? satSum / satW : 0.42;
  const saturationBoost = clamp(0.96 + (avgSat - 0.30) * 0.56, 0.96, 1.24);

  // Derive cozy readable painted outline ink color from the plate's own dark strokes (or darkened ambient fallback)
  let rawInkR: number;
  let rawInkG: number;
  let rawInkB: number;
  if (inkW >= 1.5) {
    rawInkR = inkR / inkW;
    rawInkG = inkG / inkW;
    rawInkB = inkB / inkW;
  } else {
    rawInkR = avgR * 0.62;
    rawInkG = avgG * 0.58;
    rawInkB = avgB * 0.54;
  }
  const inkHsl = rgbNormToHsl(rawInkR, rawInkG, rawInkB);
  const calibratedInk = hslToRgbNorm(
    inkHsl.h,
    clamp(Math.max(inkHsl.s * 1.05, 0.28), 0.26, 0.58),
    clamp(inkHsl.l, 0.36, 0.52),
  );
  const inkTintHex = rgbNormToHex(calibratedInk.r, calibratedInk.g, calibratedInk.b);

  // Detect floor/wall sunlit bounce patch & horizontal sunlight center
  let sunHighlightHex = 0xfff5c4;
  let sunBiasX = 0;
  let sunStrength = 0;

  if (floorSamples.length >= 16) {
    const sortedLuma = floorSamples.map((s) => s.luma).sort((a, b) => a - b);
    const medianLuma = sortedLuma[Math.floor(sortedLuma.length * 0.5)];
    const brightCutoff = Math.max(
      sortedLuma[Math.floor(sortedLuma.length * 0.84)],
      medianLuma + 0.055,
    );

    let sunR = 0;
    let sunG = 0;
    let sunB = 0;
    let sunX = 0;
    let sunLumaSum = 0;
    let sunCount = 0;

    for (const s of floorSamples) {
      if (s.luma >= brightCutoff && s.luma >= 0.68) {
        const w = 0.5 + (s.luma - medianLuma) * 3.0;
        sunR += s.r * w;
        sunG += s.g * w;
        sunB += s.b * w;
        sunX += (s.xNorm * 2 - 1) * w;
        sunLumaSum += s.luma * w;
        sunCount += w;
      }
    }

    if (sunCount > 0) {
      const sr = clamp(sunR / sunCount, 0.65, 1);
      const sg = clamp(sunG / sunCount, 0.65, 1);
      const sb = clamp(sunB / sunCount, 0.55, 1);
      // Lift sunlit highlight slightly toward luminous cream-gold so it reads as soft painted light
      const sHsl = rgbNormToHsl(sr, sg, sb);
      const luminousSun = hslToRgbNorm(
        sHsl.h,
        clamp(sHsl.s, 0.25, 0.85),
        clamp(Math.max(sHsl.l, 0.84), 0.84, 0.96),
      );
      sunHighlightHex = rgbNormToHex(luminousSun.r, luminousSun.g, luminousSun.b);
      sunBiasX = clamp(sunX / sunCount, -0.85, 0.85);
      const avgSunLuma = sunLumaSum / sunCount;
      sunStrength = clamp((avgSunLuma - medianLuma) * 4.2, 0, 1);
    } else {
      // Gentle warm ambient bounce even in evenly lit rooms
      const ambRgb = hexToRgbNorm(ambientHex);
      const aHsl = rgbNormToHsl(ambRgb.r, ambRgb.g, ambRgb.b);
      const softSun = hslToRgbNorm(aHsl.h, clamp(aHsl.s * 0.75, 0.20, 0.65), 0.90);
      sunHighlightHex = rgbNormToHex(softSun.r, softSun.g, softSun.b);
      sunStrength = 0.22;
    }
  }

  return {
    ambientHex,
    ambientGain: [
      Math.round(gR * 1000) / 1000,
      Math.round(gG * 1000) / 1000,
      Math.round(gB * 1000) / 1000,
    ],
    inkTintHex,
    sunHighlightHex,
    sunBiasX: Math.round(sunBiasX * 1000) / 1000,
    sunStrength: Math.round(sunStrength * 1000) / 1000,
    saturationBoost: Math.round(saturationBoost * 1000) / 1000,
    warmthShift: Math.round(warmthShift * 1000) / 1000,
    gradeStrength: 1,
  };
}

/**
 * Samples an already-loaded browser image/canvas on a tiny 64x36 offscreen grid (<0.3ms)
 * to compute its automatic PlateColorHarmony. Returns null safely if cross-origin pixels
 * cannot be read.
 */
export function samplePlateColorHarmonyFromImage(
  image: CanvasImageSource | undefined | null,
): PlateColorHarmony | null {
  if (!image || typeof document === 'undefined') return null;
  try {
    const sampleW = 64;
    const sampleH = 36;
    const canvas = document.createElement('canvas');
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, sampleW, sampleH);
    const imgData = ctx.getImageData(0, 0, sampleW, sampleH);
    return extractPlateColorHarmonyFromPixels(imgData.data, sampleW, sampleH);
  } catch {
    return null;
  }
}
