import {type TimeOfDayId} from './timeOfDay';

export interface TownAerialPreset {
  colorHex: number;
  near: number;
  far: number;
  strength: number;
}

export interface TownSunShadowProjection {
  /** Unit-ish horizontal direction pointing away from the sun (+X, +Z). */
  dirX: number;
  dirZ: number;
  /** Elongation multiplier along the sun-away axis (longer in morning/afternoon, compact at noon). */
  lengthScale: number;
  /** Base opacity for crisp Bluey painted ground shadows. */
  opacity: number;
  /** Cool blue/violet/indigo shadow tint matching Brisbane daylight or dusk. */
  tintHex: number;
}

const TOWN_AERIAL_PRESETS: Record<TimeOfDayId, TownAerialPreset> = {
  morning: {
    colorHex: 0xccebff,
    near: 38,
    far: 152,
    strength: 0.78,
  },
  noon: {
    colorHex: 0xbbe4ff,
    near: 44,
    far: 162,
    strength: 0.72,
  },
  afternoon: {
    colorHex: 0xf6b892,
    near: 32,
    far: 144,
    strength: 0.85,
  },
  night: {
    colorHex: 0x223462,
    near: 30,
    far: 138,
    strength: 0.86,
  },
};

export function getTownAerialPreset(todId: TimeOfDayId): TownAerialPreset {
  return TOWN_AERIAL_PRESETS[todId] ?? TOWN_AERIAL_PRESETS.morning;
}

/**
 * Computes crisp Bluey-style sun-cast shadow projection parameters on the ground plane
 * from the active directional sun vector and Time of Day.
 */
export function computeTownSunShadowProjection(
  sunDir: readonly [number, number, number],
  todId: TimeOfDayId,
): TownSunShadowProjection {
  const [sx, sy, sz] = sunDir;
  const horizLen = Math.hypot(sx, sz);
  const dirX = horizLen > 1e-4 ? -sx / horizLen : 0.7;
  const dirZ = horizLen > 1e-4 ? -sz / horizLen : 0.7;
  const clampedY = Math.max(0.28, Math.min(0.95, Math.abs(sy)));
  const rawLength = 0.72 / clampedY;
  const lengthScale = Math.max(0.85, Math.min(1.95, rawLength));

  if (todId === 'night') {
    return {
      dirX,
      dirZ,
      lengthScale: Math.min(1.35, lengthScale),
      opacity: 0.42,
      tintHex: 0x162244,
    };
  }
  if (todId === 'afternoon') {
    return {
      dirX,
      dirZ,
      lengthScale: Math.max(1.45, lengthScale),
      opacity: 0.76,
      tintHex: 0x483c6e,
    };
  }
  if (todId === 'noon') {
    return {
      dirX,
      dirZ,
      lengthScale: Math.min(1.05, lengthScale),
      opacity: 0.72,
      tintHex: 0x2f4b78,
    };
  }
  // Morning: crisp sunny Brisbane blue-indigo shadows
  return {
    dirX,
    dirZ,
    lengthScale,
    opacity: 0.74,
    tintHex: 0x344e80,
  };
}

/**
 * Evaluates a hand-sculpted multi-ridge Bluey rolling hill contour factor (0..~1.18)
 * for normalized polar angles so horizon hills have soft organic Queensland silhouettes
 * instead of uniform CGI hemispheres.
 */
export function evaluateBlueyHillContour(
  angleRad: number,
  elevFrac: number,
  seedPhase = 0,
): number {
  const crownWeight = Math.sin(Math.max(0, Math.min(1, elevFrac)) * Math.PI);
  const ridgeA = Math.sin(angleRad * 2.0 + seedPhase) * 0.12;
  const ridgeB = Math.cos(angleRad * 3.0 - seedPhase * 0.7) * 0.075;
  const ridgeC = Math.sin(angleRad * 5.0 + seedPhase * 1.3) * 0.035;
  return 1.0 + (ridgeA + ridgeB + ridgeC) * (0.35 + 0.65 * crownWeight);
}
