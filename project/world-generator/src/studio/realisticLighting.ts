import {TimeOfDayId} from './timeOfDay';
import {StageLightsSettings, mapStageLightToThreeWorld} from './stageLights';

export const MAX_SHADER_POINT_LAMPS = 6;

export interface PracticalLampSpec {
  id: string;
  /** World-space position relative to room/house floorY = 0 (x, yAboveFloor, z). */
  position: [number, number, number];
  /** RGB color hex (e.g., 0xffbd68). */
  colorHex: number;
  /** Effective falloff radius in world meters. */
  radius: number;
  /** Base intensity during daytime (morning/noon). */
  dayIntensity: number;
  /** Base intensity during golden hour (afternoon). */
  afternoonIntensity: number;
  /** Base intensity at night. */
  nightIntensity: number;
  /** Optional flicker amplitude (e.g. fireplace hearth). */
  flicker?: number;
}

export interface PackedShaderLamp {
  x: number;
  y: number;
  z: number;
  radius: number;
  r: number;
  g: number;
  b: number;
  intensity: number;
}

export interface SunLightingProfile {
  todId: TimeOfDayId;
  /** Normalized directional vector pointing TOWARD the sun/moon light source. */
  sunDir: [number, number, number];
  /** Warmth/color of direct sunlight (linear-friendly 0..1 RGB). */
  sunTintRgb: [number, number, number];
  /** Cool ambient/sky shadow tint (0..1 RGB). */
  shadowTintRgb: [number, number, number];
  /** Strength of directional sunlight sculpting (0..1.4). */
  sunIntensity: number;
  /** Strength of sunlit window floor/wall light patches (0..1.25). */
  sunPoolStrength: number;
  /** Opacity multiplier for volumetric window sunbeam shafts (0..1). */
  sunbeamOpacity: number;
  /** Hex color for volumetric sunbeam shafts. */
  sunbeamColorHex: number;
  /** Multiplier for built-in practical lamps (still gently visible in daytime for cozy realism!). */
  practicalLampScale: number;
  /** Directional shadow projection vector on XZ floor (pointing AWAY from sun). */
  shadowDirX: number;
  shadowDirZ: number;
  /** Shadow stretch multiplier based on solar elevation. */
  shadowLengthScale: number;
  /** Directional cast shadow opacity (0..1). */
  shadowOpacity: number;
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

export function hexToRgbNormalized(hex: number): [number, number, number] {
  const safe = Number.isFinite(hex) ? Math.max(0, Math.min(0xffffff, Math.round(hex))) : 0xffffff;
  return [
    ((safe >> 16) & 0xff) / 255,
    ((safe >> 8) & 0xff) / 255,
    (safe & 0xff) / 255,
  ];
}

export function computeSunLightingProfile(
  todId: TimeOfDayId,
  isOutdoor = false,
): SunLightingProfile {
  if (todId === 'noon') {
    const sunDir = normalize3(-0.36, 0.84, 0.41);
    const hLen = Math.hypot(sunDir[0], sunDir[2]) || 1;
    return {
      todId,
      sunDir,
      sunTintRgb: [1.0, 0.97, 0.89],
      shadowTintRgb: isOutdoor ? [0.24, 0.36, 0.56] : [0.34, 0.31, 0.36],
      sunIntensity: isOutdoor ? 1.24 : 1.18,
      sunPoolStrength: 1.12,
      sunbeamOpacity: isOutdoor ? 0.0 : 0.72,
      sunbeamColorHex: 0xfff6dc,
      practicalLampScale: 0.35,
      shadowDirX: -sunDir[0] / hLen,
      shadowDirZ: -sunDir[2] / hLen,
      shadowLengthScale: 0.72,
      shadowOpacity: isOutdoor ? 0.82 : 0.68,
    };
  }
  if (todId === 'afternoon') {
    const sunDir = normalize3(0.66, 0.44, 0.61);
    const hLen = Math.hypot(sunDir[0], sunDir[2]) || 1;
    return {
      todId,
      sunDir,
      sunTintRgb: [1.0, 0.78, 0.52],
      shadowTintRgb: isOutdoor ? [0.28, 0.25, 0.46] : [0.34, 0.26, 0.34],
      sunIntensity: isOutdoor ? 1.22 : 1.14,
      sunPoolStrength: 1.18,
      sunbeamOpacity: isOutdoor ? 0.0 : 0.96,
      sunbeamColorHex: 0xffcf88,
      practicalLampScale: 0.82,
      shadowDirX: -sunDir[0] / hLen,
      shadowDirZ: -sunDir[2] / hLen,
      shadowLengthScale: 1.48,
      shadowOpacity: isOutdoor ? 0.86 : 0.74,
    };
  }
  if (todId === 'night') {
    const sunDir = normalize3(0.38, 0.64, -0.66);
    const hLen = Math.hypot(sunDir[0], sunDir[2]) || 1;
    return {
      todId,
      sunDir,
      sunTintRgb: [0.56, 0.70, 0.96],
      shadowTintRgb: [0.12, 0.16, 0.30],
      sunIntensity: isOutdoor ? 0.46 : 0.28,
      sunPoolStrength: 0.26,
      sunbeamOpacity: 0.0,
      sunbeamColorHex: 0x9ec0f4,
      practicalLampScale: 1.32,
      shadowDirX: -sunDir[0] / hLen,
      shadowDirZ: -sunDir[2] / hLen,
      shadowLengthScale: 0.88,
      shadowOpacity: isOutdoor ? 0.42 : 0.44,
    };
  }
  // Default: 'morning' — crisp golden-ivory angled sunlight streaming through windows
  const sunDir = normalize3(-0.62, 0.56, 0.55);
  const hLen = Math.hypot(sunDir[0], sunDir[2]) || 1;
  return {
    todId: 'morning',
    sunDir,
    sunTintRgb: [1.0, 0.92, 0.76],
    shadowTintRgb: isOutdoor ? [0.24, 0.34, 0.52] : [0.34, 0.29, 0.32],
    sunIntensity: isOutdoor ? 1.22 : 1.16,
    sunPoolStrength: 1.16,
    sunbeamOpacity: isOutdoor ? 0.0 : 0.88,
    sunbeamColorHex: 0xffe8b6,
    practicalLampScale: 0.54,
    shadowDirX: -sunDir[0] / hLen,
    shadowDirZ: -sunDir[2] / hLen,
    shadowLengthScale: 1.12,
    shadowOpacity: isOutdoor ? 0.80 : 0.72,
  };
}

export interface DirectionalShadowTransform {
  offsetX: number;
  offsetZ: number;
  scaleX: number;
  scaleZ: number;
  rotY: number;
  opacity: number;
}

/**
 * Computes a grounded directional cast-shadow offset & stretch opposite the sun vector
 * so furniture, characters, and props visibly cast angled sun shadows across floors and rugs.
 */
export function computeDirectionalShadowTransform(
  profile: SunLightingProfile,
  objectHeight: number,
  baseRadiusX: number,
  baseRadiusZ: number,
): DirectionalShadowTransform {
  const safeH = Math.max(0.25, Math.min(4.5, objectHeight));
  const castDist = Math.min(0.95, safeH * 0.24 * profile.shadowLengthScale);
  const offsetX = profile.shadowDirX * castDist;
  const offsetZ = profile.shadowDirZ * castDist;
  const stretch = 1 + Math.min(0.55, safeH * 0.14 * profile.shadowLengthScale);
  const angle = Math.atan2(profile.shadowDirX, profile.shadowDirZ);
  return {
    offsetX,
    offsetZ,
    scaleX: baseRadiusX * (1 + Math.abs(profile.shadowDirX) * (stretch - 1) * 0.65),
    scaleZ: baseRadiusZ * (1 + Math.abs(profile.shadowDirZ) * (stretch - 1) * 0.65),
    rotY: angle,
    opacity: profile.shadowOpacity,
  };
}

/**
 * Resolves the effective intensity of a practical room lamp for a given TimeOfDayId.
 */
export function resolvePracticalLampIntensity(
  lamp: PracticalLampSpec,
  todId: TimeOfDayId,
): number {
  if (todId === 'night') return lamp.nightIntensity;
  if (todId === 'afternoon') return lamp.afternoonIntensity;
  return lamp.dayIntensity;
}

/**
 * Packs active user-draggable StageLights + nearest room practical lamps into a fixed-size
 * array of MAX_SHADER_POINT_LAMPS entries for real-time Three.js shader uniforms.
 *
 * Custom user StageLights always get priority so dragging "Lampu 1..4" immediately lights up
 * walls, floors, rugs, and furniture in every Full 3D room, Rumah Halo, and Town 3D.
 */
export function packShaderPointLamps(opts: {
  stageLights?: StageLightsSettings | null;
  practicalLamps?: readonly PracticalLampSpec[];
  todId: TimeOfDayId;
  floorWorldY: number;
  focusPos?: [number, number, number];
  /** Optional world-space offset added to StageLights (e.g. player room center in Halo House). */
  stageLightAnchor?: [number, number, number];
}): PackedShaderLamp[] {
  const result: PackedShaderLamp[] = [];
  const {
    stageLights,
    practicalLamps = [],
    todId,
    floorWorldY,
    focusPos,
    stageLightAnchor = [0, 0, 0],
  } = opts;

  // 1. User-controlled StageLights (Lampu 1..4) — highest priority!
  if (stageLights && stageLights.enabled) {
    for (const light of stageLights.lights) {
      if (result.length >= MAX_SHADER_POINT_LAMPS) break;
      if (!light.enabled || light.intensity <= 0.01) continue;
      const mapped = mapStageLightToThreeWorld(light, true);
      const [r, g, b] = hexToRgbNormalized(mapped.colorHexInt);
      // Map stage-light local position around the active room anchor so Lampu 1 illuminates
      // wherever Popo currently is in the multi-room Halo House or Town 3D!
      const lx = stageLightAnchor[0] + mapped.position[0] * 0.85;
      const ly = stageLightAnchor[1] + floorWorldY + Math.max(0.55, mapped.position[1]);
      const lz = stageLightAnchor[2] + mapped.position[2] * 0.85;
      result.push({
        x: lx,
        y: ly,
        z: lz,
        radius: Math.max(4.5, mapped.distance * 0.58),
        r,
        g,
        b,
        intensity: Math.min(1.85, Math.max(0.12, light.intensity * 0.56)),
      });
    }
  }

  // 2. Built-in room practical lamps (floor lamps, fireplace hearth, ceiling pendants, streetlamps),
  // sorted nearest to focusPos so multi-room houses always keep the active room's lamps lit!
  const remaining = MAX_SHADER_POINT_LAMPS - result.length;
  if (remaining > 0 && practicalLamps.length > 0) {
    const scored = practicalLamps
      .map((lamp) => {
        const intensity = resolvePracticalLampIntensity(lamp, todId);
        const wx = lamp.position[0];
        const wy = floorWorldY + lamp.position[1];
        const wz = lamp.position[2];
        const distSq = focusPos
          ? (wx - focusPos[0]) ** 2 + (wy - focusPos[1]) ** 2 * 2.5 + (wz - focusPos[2]) ** 2
          : 0;
        return {lamp, intensity, wx, wy, wz, distSq};
      })
      .filter((entry) => entry.intensity > 0.01)
      .sort((a, b) => a.distSq - b.distSq);

    for (let i = 0; i < Math.min(remaining, scored.length); i++) {
      const s = scored[i];
      const [r, g, b] = hexToRgbNormalized(s.lamp.colorHex);
      result.push({
        x: s.wx,
        y: s.wy,
        z: s.wz,
        radius: s.lamp.radius,
        r,
        g,
        b,
        intensity: s.intensity,
      });
    }
  }

  // Pad remaining slots with inactive zero-intensity lamps for uniform stability
  while (result.length < MAX_SHADER_POINT_LAMPS) {
    result.push({
      x: 0,
      y: floorWorldY + 3,
      z: 0,
      radius: 1,
      r: 1,
      g: 0.85,
      b: 0.6,
      intensity: 0,
    });
  }

  return result;
}
