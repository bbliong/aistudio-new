export type TimeOfDayId = 'morning' | 'noon' | 'afternoon' | 'night';

export interface TimeOfDaySettings {
  id: TimeOfDayId;
  /** Enables atmospheric extras: sunbeams, indoor cozy lamp glow, outdoor moon/stars/fireflies */
  fxEnabled: boolean;
  /** Mood intensity (0.4 .. 1.0) */
  strength: number;
}

export interface TimeOfDayThreeLights {
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  keyHex: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  rimHex: number;
  rimIntensity: number;
  rimPos: [number, number, number];
  lampHex: number;
  lampIntensity: number;
  lampPos: [number, number, number];
  /** Subtle tint applied to unlit flat2d character materials so characters sit naturally in sunset/night */
  flatCharacterTintHex: number;
  /** Multiplier applied to contact shadow opacity */
  shadowOpacityMult: number;
  /** Tint applied to Orbit 3D sky background */
  orbitBgTintHex: number;
}

export interface TimeOfDayScenarioDef {
  id: TimeOfDayId;
  label: string;
  shortLabel: string;
  clockLabel: string;
  description: string;
  swatchHex: string;
  accentHex: string;
  skyGradientCss: string;
}

export interface NightStarSpec {
  xNorm: number;
  yNorm: number;
  radiusPx: number;
  opacity: number;
  color: string;
  sparkle: boolean;
}

export interface NightFireflySpec {
  xNorm: number;
  yNorm: number;
  radiusPx: number;
  opacity: number;
  color: string;
}

export interface ComputedTimeOfDayEffect {
  id: TimeOfDayId;
  def: TimeOfDayScenarioDef;
  isOutdoor: boolean;
  fxEnabled: boolean;
  strength: number;
  /** CSS filter applied to the 2D background + 3D WebGL composite before luminous FX */
  relightCssFilter: string;
  /** Multiply gradient that turns daytime sky/walls into authentic midday, golden hour, or night */
  multiplyGradientCss: string;
  multiplyStops: Array<{offset: number; rgba: string}>;
  multiplyOpacity: number;
  /** Soft-light / screen ambient tint for sky or horizon warmth */
  horizonGradientCss: string;
  horizonStops: Array<{offset: number; rgba: string}>;
  horizonBlendMode: 'soft-light' | 'screen' | 'overlay';
  horizonOpacity: number;
  /** Diagonal sunbeam / moonlight shafts */
  sunbeamAngleDeg: number;
  sunbeamColorRgb: [number, number, number];
  sunbeamOriginNorm: [number, number];
  sunbeamOpacity: number;
  /** Cozy warm practical lamp glow (strong indoors at night/sunset) */
  lampGlowOpacity: number;
  lampPrimaryNorm: [number, number];
  lampSecondaryNorm: [number, number];
  lampColorRgb: [number, number, number];
  /** Outdoor celestial night elements */
  moonOpacity: number;
  moonCenterNorm: [number, number];
  starsOpacity: number;
  firefliesOpacity: number;
  /** Three.js lighting rig parameters synced into HaloStageEngine */
  threeLights: TimeOfDayThreeLights;
}

export const TIME_OF_DAY_SCENARIOS: readonly TimeOfDayScenarioDef[] = [
  {
    id: 'morning',
    label: 'Pagi Cerah',
    shortLabel: 'Pagi',
    clockLabel: '07:30',
    description: 'Sinar matahari pagi lembut dari kiri atas dengan udara pastel segar',
    swatchHex: '#FFE09E',
    accentHex: '#F5B553',
    skyGradientCss: 'linear-gradient(135deg, #9BD4FA 0%, #FFE4A8 58%, #FFC99E 100%)',
  },
  {
    id: 'noon',
    label: 'Siang Terang',
    shortLabel: 'Siang',
    clockLabel: '12:30',
    description: 'Cahaya tengah hari yang bersih, cerah, dan segar dari atas panggung',
    swatchHex: '#A6DEFF',
    accentHex: '#59B8F5',
    skyGradientCss: 'linear-gradient(135deg, #62B8FA 0%, #A9E2FF 56%, #F5FBFF 100%)',
  },
  {
    id: 'afternoon',
    label: 'Sore Senja',
    shortLabel: 'Sore',
    clockLabel: '17:15',
    description: 'Cahaya emas jingga senja dari sisi kanan dengan bayangan lembayung hangat',
    swatchHex: '#F79D6E',
    accentHex: '#E87A3E',
    skyGradientCss: 'linear-gradient(135deg, #7E6DB8 0%, #E8826B 48%, #FFC278 100%)',
  },
  {
    id: 'night',
    label: 'Malam Tenang',
    shortLabel: 'Malam',
    clockLabel: '21:00',
    description: 'Langit malam berbintang dengan sinar bulan lembut dan pendar lampu hangat',
    swatchHex: '#4E62A8',
    accentHex: '#F5C978',
    skyGradientCss: 'linear-gradient(135deg, #161F47 0%, #2C3E7A 62%, #5969A8 100%)',
  },
] as const;

export const DEFAULT_TIME_OF_DAY_SETTINGS: TimeOfDaySettings = {
  id: 'morning',
  fxEnabled: true,
  strength: 0.92,
};

/** Deterministic pastel starfield for outdoor night sky (upper 36% of frame) */
export const NIGHT_STARS: readonly NightStarSpec[] = [
  {xNorm: 0.06, yNorm: 0.07, radiusPx: 2.0, opacity: 0.9, color: '#FFF7D6', sparkle: true},
  {xNorm: 0.11, yNorm: 0.16, radiusPx: 1.3, opacity: 0.72, color: '#DCE9FF', sparkle: false},
  {xNorm: 0.16, yNorm: 0.09, radiusPx: 1.7, opacity: 0.84, color: '#FFF4C8', sparkle: false},
  {xNorm: 0.21, yNorm: 0.22, radiusPx: 1.2, opacity: 0.62, color: '#E3EEFF', sparkle: false},
  {xNorm: 0.25, yNorm: 0.06, radiusPx: 2.2, opacity: 0.92, color: '#FFF8DB', sparkle: true},
  {xNorm: 0.31, yNorm: 0.14, radiusPx: 1.4, opacity: 0.76, color: '#DCEBFF', sparkle: false},
  {xNorm: 0.36, yNorm: 0.08, radiusPx: 1.6, opacity: 0.82, color: '#FFF5CC', sparkle: false},
  {xNorm: 0.41, yNorm: 0.19, radiusPx: 1.2, opacity: 0.65, color: '#E8F2FF', sparkle: false},
  {xNorm: 0.46, yNorm: 0.07, radiusPx: 2.1, opacity: 0.88, color: '#FFF9DE', sparkle: true},
  {xNorm: 0.52, yNorm: 0.15, radiusPx: 1.3, opacity: 0.74, color: '#DDEEFF', sparkle: false},
  {xNorm: 0.57, yNorm: 0.09, radiusPx: 1.7, opacity: 0.86, color: '#FFF5CE', sparkle: false},
  {xNorm: 0.62, yNorm: 0.23, radiusPx: 1.1, opacity: 0.58, color: '#E4F0FF', sparkle: false},
  {xNorm: 0.67, yNorm: 0.06, radiusPx: 1.9, opacity: 0.9, color: '#FFF7D4', sparkle: true},
  {xNorm: 0.72, yNorm: 0.17, radiusPx: 1.4, opacity: 0.75, color: '#DCEAFF', sparkle: false},
  {xNorm: 0.78, yNorm: 0.11, radiusPx: 1.5, opacity: 0.8, color: '#FFF5CC', sparkle: false},
  {xNorm: 0.89, yNorm: 0.08, radiusPx: 1.8, opacity: 0.85, color: '#FFF6D0', sparkle: false},
  {xNorm: 0.93, yNorm: 0.18, radiusPx: 2.1, opacity: 0.9, color: '#FFF9DF', sparkle: true},
  {xNorm: 0.09, yNorm: 0.27, radiusPx: 1.1, opacity: 0.54, color: '#D8E7FF', sparkle: false},
  {xNorm: 0.29, yNorm: 0.26, radiusPx: 1.2, opacity: 0.52, color: '#FFF5CE', sparkle: false},
  {xNorm: 0.49, yNorm: 0.28, radiusPx: 1.1, opacity: 0.48, color: '#DCEAFF', sparkle: false},
  {xNorm: 0.69, yNorm: 0.27, radiusPx: 1.2, opacity: 0.55, color: '#FFF4C6', sparkle: false},
  {xNorm: 0.88, yNorm: 0.26, radiusPx: 1.3, opacity: 0.6, color: '#E2EEFF', sparkle: false},
  {xNorm: 0.14, yNorm: 0.04, radiusPx: 1.4, opacity: 0.78, color: '#FFF8DA', sparkle: false},
  {xNorm: 0.38, yNorm: 0.04, radiusPx: 1.3, opacity: 0.74, color: '#DCEBFF', sparkle: false},
  {xNorm: 0.61, yNorm: 0.04, radiusPx: 1.5, opacity: 0.82, color: '#FFF7D4', sparkle: false},
  {xNorm: 0.95, yNorm: 0.09, radiusPx: 1.3, opacity: 0.72, color: '#E0ECFF', sparkle: false},
] as const;

/** Deterministic warm golden firefly / lantern sparkles for outdoor night scenes */
export const NIGHT_FIREFLIES: readonly NightFireflySpec[] = [
  {xNorm: 0.12, yNorm: 0.64, radiusPx: 3.4, opacity: 0.72, color: '#FFE58A'},
  {xNorm: 0.19, yNorm: 0.76, radiusPx: 2.6, opacity: 0.62, color: '#FFD978'},
  {xNorm: 0.27, yNorm: 0.58, radiusPx: 3.0, opacity: 0.66, color: '#FFF0A8'},
  {xNorm: 0.34, yNorm: 0.72, radiusPx: 2.4, opacity: 0.56, color: '#FFE084'},
  {xNorm: 0.44, yNorm: 0.62, radiusPx: 2.8, opacity: 0.6, color: '#FFEA9A'},
  {xNorm: 0.58, yNorm: 0.67, radiusPx: 3.2, opacity: 0.68, color: '#FFE288'},
  {xNorm: 0.67, yNorm: 0.56, radiusPx: 2.6, opacity: 0.58, color: '#FFF2B2'},
  {xNorm: 0.75, yNorm: 0.74, radiusPx: 3.6, opacity: 0.75, color: '#FFE080'},
  {xNorm: 0.84, yNorm: 0.61, radiusPx: 3.0, opacity: 0.68, color: '#FFEA98'},
  {xNorm: 0.91, yNorm: 0.71, radiusPx: 2.5, opacity: 0.6, color: '#FFD97A'},
] as const;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHexColor(hexA: number, hexB: number, t: number): number {
  const k = clamp(t, 0, 1);
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(lerp(rA, rB, k));
  const g = Math.round(lerp(gA, gB, k));
  const b = Math.round(lerp(bA, bB, k));
  return (r << 16) | (g << 8) | b;
}

function buildLinearGradientCss(stops: Array<{offset: number; rgba: string}>): string {
  if (stops.length === 0) return 'none';
  return `linear-gradient(180deg, ${stops.map((s) => `${s.rgba} ${Math.round(s.offset * 100)}%`).join(', ')})`;
}

export function getTimeOfDayDef(id: TimeOfDayId): TimeOfDayScenarioDef {
  return TIME_OF_DAY_SCENARIOS.find((s) => s.id === id) ?? TIME_OF_DAY_SCENARIOS[0];
}

export function getNextTimeOfDayId(current: TimeOfDayId): TimeOfDayId {
  const idx = TIME_OF_DAY_SCENARIOS.findIndex((s) => s.id === current);
  return TIME_OF_DAY_SCENARIOS[(idx + 1) % TIME_OF_DAY_SCENARIOS.length].id;
}

export function combineCssFilters(filterA: string, filterB: string): string {
  const parts: string[] = [];
  if (filterA && filterA !== 'none') parts.push(filterA.trim());
  if (filterB && filterB !== 'none') parts.push(filterB.trim());
  return parts.length > 0 ? parts.join(' ') : 'none';
}

/**
 * Computes deterministic 2D relighting + atmospheric overlay + 3D Three.js lighting rig
 * for Pagi / Siang / Sore / Malam, adapting cleanly between indoor rooms and outdoor locations.
 */
export function computeTimeOfDayEffect(
  settings: TimeOfDaySettings,
  isOutdoor: boolean,
): ComputedTimeOfDayEffect {
  const def = getTimeOfDayDef(settings.id);
  const s = clamp(settings.strength, 0.4, 1.0);
  const fx = settings.fxEnabled;

  // Baseline neutral lighting rig (Morning baseline)
  if (settings.id === 'morning') {
    const brightness = round3(lerp(1, 1.03, s));
    const contrast = round3(lerp(1, 0.99, s));
    const saturate = round3(lerp(1, 1.05, s));
    const sepia = round3(0.05 * s);
    const filterParts = [
      `brightness(${brightness})`,
      `contrast(${contrast})`,
      `saturate(${saturate})`,
      `sepia(${sepia})`,
    ];

    const multiplyStops = [
      {offset: 0, rgba: 'rgba(255, 232, 192, 0.14)'},
      {offset: 0.55, rgba: 'rgba(255, 245, 226, 0.04)'},
      {offset: 1, rgba: 'rgba(220, 198, 178, 0.10)'},
    ];
    const horizonStops = [
      {offset: 0, rgba: 'rgba(255, 236, 178, 0.48)'},
      {offset: 0.45, rgba: 'rgba(255, 244, 214, 0.18)'},
      {offset: 1, rgba: 'rgba(255, 244, 214, 0)'},
    ];

    return {
      id: 'morning',
      def,
      isOutdoor,
      fxEnabled: fx,
      strength: s,
      relightCssFilter: filterParts.join(' '),
      multiplyGradientCss: buildLinearGradientCss(multiplyStops),
      multiplyStops,
      multiplyOpacity: round3(0.18 * s),
      horizonGradientCss: buildLinearGradientCss(horizonStops),
      horizonStops,
      horizonBlendMode: 'soft-light',
      horizonOpacity: round3((fx ? 0.34 : 0.12) * s),
      sunbeamAngleDeg: 132,
      sunbeamColorRgb: [255, 244, 196],
      sunbeamOriginNorm: [0.12, 0.06],
      sunbeamOpacity: round3((fx ? (isOutdoor ? 0.34 : 0.28) : 0) * s),
      lampGlowOpacity: 0,
      lampPrimaryNorm: [0.5, 0.24],
      lampSecondaryNorm: [0.8, 0.44],
      lampColorRgb: [255, 214, 146],
      moonOpacity: 0,
      moonCenterNorm: [0.82, 0.15],
      starsOpacity: 0,
      firefliesOpacity: 0,
      threeLights: {
        hemiSkyHex: 0xfff4df,
        hemiGroundHex: 0xd2bfa8,
        hemiIntensity: round3(lerp(1.12, 1.2, s)),
        keyHex: 0xffe9c2,
        keyIntensity: round3(lerp(1.32, 1.48, s)),
        keyPos: [-4.0, 4.6, 3.8],
        rimHex: 0xd4ebff,
        rimIntensity: round3(lerp(0.5, 0.62, s)),
        rimPos: [3.8, 3.2, -3.4],
        lampHex: 0xffd18c,
        lampIntensity: 0,
        lampPos: [0, 2.7, 1.5],
        flatCharacterTintHex: lerpHexColor(0xffffff, 0xfff8ec, s),
        shadowOpacityMult: 1.0,
        orbitBgTintHex: lerpHexColor(0xffffff, 0xfff7e8, s),
      },
    };
  }

  if (settings.id === 'noon') {
    const brightness = round3(lerp(1, isOutdoor ? 1.09 : 1.06, s));
    const contrast = round3(lerp(1, 1.06, s));
    const saturate = round3(lerp(1, 1.1, s));
    const hueDeg = round3(4.5 * s);
    const filterParts = [
      `brightness(${brightness})`,
      `contrast(${contrast})`,
      `saturate(${saturate})`,
      `hue-rotate(${hueDeg}deg)`,
    ];

    const multiplyStops = [
      {offset: 0, rgba: 'rgba(186, 228, 255, 0.16)'},
      {offset: 0.45, rgba: 'rgba(240, 250, 255, 0.04)'},
      {offset: 1, rgba: 'rgba(218, 232, 245, 0.08)'},
    ];
    const horizonStops = [
      {offset: 0, rgba: 'rgba(210, 242, 255, 0.56)'},
      {offset: 0.42, rgba: 'rgba(245, 252, 255, 0.22)'},
      {offset: 1, rgba: 'rgba(255, 255, 255, 0)'},
    ];

    return {
      id: 'noon',
      def,
      isOutdoor,
      fxEnabled: fx,
      strength: s,
      relightCssFilter: filterParts.join(' '),
      multiplyGradientCss: buildLinearGradientCss(multiplyStops),
      multiplyStops,
      multiplyOpacity: round3(0.24 * s),
      horizonGradientCss: buildLinearGradientCss(horizonStops),
      horizonStops,
      horizonBlendMode: 'screen',
      horizonOpacity: round3((fx ? (isOutdoor ? 0.24 : 0.16) : 0.08) * s),
      sunbeamAngleDeg: 174,
      sunbeamColorRgb: [236, 250, 255],
      sunbeamOriginNorm: [0.5, 0.02],
      sunbeamOpacity: round3((fx ? (isOutdoor ? 0.22 : 0.16) : 0) * s),
      lampGlowOpacity: 0,
      lampPrimaryNorm: [0.5, 0.24],
      lampSecondaryNorm: [0.8, 0.44],
      lampColorRgb: [255, 232, 188],
      moonOpacity: 0,
      moonCenterNorm: [0.82, 0.15],
      starsOpacity: 0,
      firefliesOpacity: 0,
      threeLights: {
        hemiSkyHex: 0xe6f4ff,
        hemiGroundHex: 0xd8ccb8,
        hemiIntensity: round3(lerp(1.15, 1.32, s)),
        keyHex: 0xfffef8,
        keyIntensity: round3(lerp(1.4, 1.62, s)),
        keyPos: [0.8, 8.2, 3.2],
        rimHex: 0xc2e2ff,
        rimIntensity: round3(lerp(0.5, 0.6, s)),
        rimPos: [-2.4, 4.5, -3.2],
        lampHex: 0xfff3db,
        lampIntensity: 0,
        lampPos: [0, 2.7, 1.5],
        flatCharacterTintHex: lerpHexColor(0xffffff, 0xf7fbff, s),
        shadowOpacityMult: 1.12,
        orbitBgTintHex: lerpHexColor(0xffffff, 0xe8f6ff, s),
      },
    };
  }

  if (settings.id === 'afternoon') {
    const brightness = round3(lerp(1, isOutdoor ? 0.9 : 0.93, s));
    const contrast = round3(lerp(1, 1.07, s));
    const saturate = round3(lerp(1, 1.2, s));
    const sepia = round3(0.24 * s);
    const hueDeg = round3(-11 * s);
    const filterParts = [
      `brightness(${brightness})`,
      `contrast(${contrast})`,
      `saturate(${saturate})`,
      `sepia(${sepia})`,
      `hue-rotate(${hueDeg}deg)`,
    ];

    const multiplyStops = isOutdoor
      ? [
          {offset: 0, rgba: 'rgba(138, 76, 128, 0.44)'},
          {offset: 0.36, rgba: 'rgba(235, 124, 78, 0.36)'},
          {offset: 0.72, rgba: 'rgba(214, 124, 74, 0.24)'},
          {offset: 1, rgba: 'rgba(104, 58, 74, 0.34)'},
        ]
      : [
          {offset: 0, rgba: 'rgba(164, 92, 102, 0.32)'},
          {offset: 0.45, rgba: 'rgba(238, 140, 82, 0.28)'},
          {offset: 1, rgba: 'rgba(116, 66, 68, 0.30)'},
        ];

    const horizonStops = [
      {offset: 0, rgba: 'rgba(255, 138, 108, 0.42)'},
      {offset: 0.44, rgba: 'rgba(255, 186, 108, 0.48)'},
      {offset: 0.8, rgba: 'rgba(255, 174, 98, 0.16)'},
      {offset: 1, rgba: 'rgba(140, 74, 88, 0)'},
    ];

    return {
      id: 'afternoon',
      def,
      isOutdoor,
      fxEnabled: fx,
      strength: s,
      relightCssFilter: filterParts.join(' '),
      multiplyGradientCss: buildLinearGradientCss(multiplyStops),
      multiplyStops,
      multiplyOpacity: round3((isOutdoor ? 0.76 : 0.62) * s),
      horizonGradientCss: buildLinearGradientCss(horizonStops),
      horizonStops,
      horizonBlendMode: 'soft-light',
      horizonOpacity: round3((fx ? (isOutdoor ? 0.62 : 0.48) : 0.22) * s),
      sunbeamAngleDeg: 226,
      sunbeamColorRgb: [255, 198, 122],
      sunbeamOriginNorm: [0.88, 0.16],
      sunbeamOpacity: round3((fx ? (isOutdoor ? 0.48 : 0.4) : 0) * s),
      lampGlowOpacity: round3((fx && !isOutdoor ? 0.24 : 0) * s),
      lampPrimaryNorm: [0.5, 0.24],
      lampSecondaryNorm: [0.22, 0.48],
      lampColorRgb: [255, 196, 118],
      moonOpacity: 0,
      moonCenterNorm: [0.82, 0.15],
      starsOpacity: 0,
      firefliesOpacity: 0,
      threeLights: {
        hemiSkyHex: 0xffb98a,
        hemiGroundHex: 0x9c6e62,
        hemiIntensity: round3(lerp(1.12, 0.96, s)),
        keyHex: 0xffa658,
        keyIntensity: round3(lerp(1.4, 1.66, s)),
        keyPos: [5.8, 2.6, 3.2],
        rimHex: 0x96a6e8,
        rimIntensity: round3(lerp(0.55, 0.82, s)),
        rimPos: [-4.2, 2.9, -3.0],
        lampHex: 0xffb866,
        lampIntensity: fx ? round3((isOutdoor ? 0.45 : 0.95) * s) : 0,
        lampPos: [0.1, 2.75, 1.4],
        flatCharacterTintHex: lerpHexColor(0xffffff, 0xffd7b0, s),
        shadowOpacityMult: 1.08,
        orbitBgTintHex: lerpHexColor(0xffffff, 0xf2b594, s),
      },
    };
  }

  // 'night' — Moonlit starry night (outdoor) & cozy warm-lamp night (indoor)
  const brightness = round3(lerp(1, isOutdoor ? 0.56 : 0.54, s));
  const contrast = round3(lerp(1, 1.16, s));
  const saturate = round3(lerp(1, isOutdoor ? 0.82 : 0.85, s));
  const hueDeg = round3(16 * s);
  const filterParts = [
    `brightness(${brightness})`,
    `contrast(${contrast})`,
    `saturate(${saturate})`,
    `hue-rotate(${hueDeg}deg)`,
  ];

  const multiplyStops = isOutdoor
    ? [
        {offset: 0, rgba: 'rgba(14, 24, 68, 0.84)'},
        {offset: 0.34, rgba: 'rgba(24, 38, 92, 0.72)'},
        {offset: 0.7, rgba: 'rgba(34, 46, 98, 0.58)'},
        {offset: 1, rgba: 'rgba(20, 26, 60, 0.68)'},
      ]
    : [
        {offset: 0, rgba: 'rgba(18, 28, 74, 0.82)'},
        {offset: 0.48, rgba: 'rgba(28, 38, 86, 0.68)'},
        {offset: 1, rgba: 'rgba(18, 24, 58, 0.74)'},
      ];

  const horizonStops = isOutdoor
    ? [
        {offset: 0, rgba: 'rgba(98, 142, 232, 0.28)'},
        {offset: 0.45, rgba: 'rgba(72, 108, 198, 0.14)'},
        {offset: 1, rgba: 'rgba(36, 48, 98, 0)'},
      ]
    : [
        {offset: 0, rgba: 'rgba(116, 152, 232, 0.22)'},
        {offset: 0.5, rgba: 'rgba(255, 206, 128, 0.12)'},
        {offset: 1, rgba: 'rgba(36, 44, 86, 0)'},
      ];

  return {
    id: 'night',
    def,
    isOutdoor,
    fxEnabled: fx,
    strength: s,
    relightCssFilter: filterParts.join(' '),
    multiplyGradientCss: buildLinearGradientCss(multiplyStops),
    multiplyStops,
    multiplyOpacity: round3((isOutdoor ? 0.94 : 0.86) * s),
    horizonGradientCss: buildLinearGradientCss(horizonStops),
    horizonStops,
    horizonBlendMode: 'screen',
    horizonOpacity: round3((fx ? 0.55 : 0.25) * s),
    sunbeamAngleDeg: 215,
    sunbeamColorRgb: [164, 204, 255],
    sunbeamOriginNorm: [0.82, 0.14],
    sunbeamOpacity: round3((fx ? (isOutdoor ? 0.28 : 0.18) : 0) * s),
    lampGlowOpacity: round3((fx ? (isOutdoor ? 0.18 : 0.86) : 0) * s),
    lampPrimaryNorm: [0.5, 0.24],
    lampSecondaryNorm: [0.8, 0.46],
    lampColorRgb: [255, 204, 122],
    moonOpacity: round3((fx && isOutdoor ? 0.96 : 0) * s),
    moonCenterNorm: [0.83, 0.15],
    starsOpacity: round3((fx && isOutdoor ? 0.92 : 0) * s),
    firefliesOpacity: round3((fx && isOutdoor ? 0.85 : 0) * s),
    threeLights: {
      hemiSkyHex: 0x5272b8,
      hemiGroundHex: 0x262e4d,
      hemiIntensity: round3(lerp(1.0, 0.72, s)),
      keyHex: 0x99bcff,
      keyIntensity: round3(lerp(1.15, 0.84, s)),
      keyPos: [-3.4, 6.2, 3.0],
      rimHex: 0x7ba8ff,
      rimIntensity: round3(lerp(0.6, 0.98, s)),
      rimPos: [3.8, 3.6, -3.6],
      lampHex: 0xffba64,
      lampIntensity: fx ? round3((isOutdoor ? 1.35 : 3.4) * s) : round3(0.45 * s),
      lampPos: [0.15, 2.75, 1.55],
      flatCharacterTintHex: lerpHexColor(0xffffff, isOutdoor ? 0xb4c6ec : 0xdccfc8, s),
      shadowOpacityMult: 0.78,
      orbitBgTintHex: lerpHexColor(0xffffff, isOutdoor ? 0x28386e : 0x3b487a, s),
    },
  };
}

/**
 * Paints the exact Time-of-Day multiply sky/shadow tint, sunbeams, cozy warm indoor lamp pools,
 * and outdoor crescent moon + twinkling stars + fireflies onto a 2D export canvas (PNG / 4-Shot / WebM).
 */
export function paintTimeOfDayOverlaysOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  effect: ComputedTimeOfDayEffect,
  skyReplaced = false,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  const isIndoorNightReplaced = skyReplaced && effect.id === 'night' && !effect.isOutdoor;

  // 1. Vertical multiply atmosphere tint (light cohesion veil when background plate is already sky-replaced & relit)
  const effectiveMultiplyOpacity = skyReplaced
    ? effect.multiplyOpacity * 0.22
    : effect.multiplyOpacity;
  if (effectiveMultiplyOpacity > 0.002 && effect.multiplyStops.length > 0) {
    const grad = ctx.createLinearGradient(x, y, x, y + height);
    for (const stop of effect.multiplyStops) {
      grad.addColorStop(stop.offset, stop.rgba);
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = effectiveMultiplyOpacity;
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, width, height);
  }

  // 2. Horizon / sky light wash
  const effectiveHorizonOpacity = isIndoorNightReplaced
    ? effect.horizonOpacity * 0.12
    : skyReplaced
      ? effect.horizonOpacity * 0.35
      : effect.horizonOpacity;
  if (effectiveHorizonOpacity > 0.002 && effect.horizonStops.length > 0) {
    const grad = ctx.createLinearGradient(x, y, x, y + height);
    for (const stop of effect.horizonStops) {
      grad.addColorStop(stop.offset, stop.rgba);
    }
    ctx.globalCompositeOperation = effect.horizonBlendMode;
    ctx.globalAlpha = effectiveHorizonOpacity;
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, width, height);
  }

  // 3. Soft directional sunbeams / moonlight shafts (suppressed indoors at night once window sky is replaced)
  const effectiveSunbeamOpacity = isIndoorNightReplaced
    ? 0
    : skyReplaced
      ? effect.sunbeamOpacity * 0.65
      : effect.sunbeamOpacity;
  if (effectiveSunbeamOpacity > 0.002) {
    const [ox, oy] = effect.sunbeamOriginNorm;
    const cx = x + width * ox;
    const cy = y + height * oy;
    const [r, g, b] = effect.sunbeamColorRgb;
    const radius = Math.max(width, height) * 0.86;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.85)`);
    grad.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, 0.28)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = effectiveSunbeamOpacity;
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, width, height);
  }

  // 4. Cozy warm practical lamp pool (indoor night & sunset)
  if (effect.lampGlowOpacity > 0.002) {
    const [lr, lg, lb] = effect.lampColorRgb;
    const [px, py] = effect.lampPrimaryNorm;
    const pcx = x + width * px;
    const pcy = y + height * (isIndoorNightReplaced ? 0.64 : py);
    const pRad = Math.max(width, height) * 0.56;
    const pGrad = ctx.createRadialGradient(pcx, pcy, 0, pcx, pcy, pRad);
    pGrad.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, 0.78)`);
    pGrad.addColorStop(0.38, `rgba(${lr}, ${lg}, ${lb}, 0.30)`);
    pGrad.addColorStop(0.7, `rgba(${lr}, ${lg}, ${lb}, 0.07)`);
    pGrad.addColorStop(1, `rgba(${lr}, ${lg}, ${lb}, 0)`);
    ctx.globalCompositeOperation = isIndoorNightReplaced ? 'soft-light' : 'screen';
    ctx.globalAlpha = isIndoorNightReplaced
      ? effect.lampGlowOpacity * 0.24
      : effect.lampGlowOpacity * 0.78;
    ctx.fillStyle = pGrad;
    ctx.fillRect(x, y, width, height);

    const [sx, sy] = effect.lampSecondaryNorm;
    const scx = x + width * sx;
    const scy = y + height * sy;
    const sRad = Math.max(width, height) * 0.32;
    const sGrad = ctx.createRadialGradient(scx, scy, 0, scx, scy, sRad);
    sGrad.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, 0.60)`);
    sGrad.addColorStop(0.5, `rgba(${lr}, ${lg}, ${lb}, 0.14)`);
    sGrad.addColorStop(1, `rgba(${lr}, ${lg}, ${lb}, 0)`);
    ctx.globalAlpha = isIndoorNightReplaced
      ? effect.lampGlowOpacity * 0.16
      : effect.lampGlowOpacity * 0.48;
    ctx.fillStyle = sGrad;
    ctx.fillRect(x, y, width, height);
  }

  // 5 & 6. Outdoor fallback stars & crescent moon (ONLY when skyReplaced is false, since skyReplacer paints them directly behind trees & roofs!)
  const scaleFactor = Math.max(0.6, Math.min(width, height) / 720);
  if (!skyReplaced && effect.starsOpacity > 0.01) {
    ctx.globalCompositeOperation = 'screen';
    for (const star of NIGHT_STARS) {
      const sx = x + width * star.xNorm;
      const sy = y + height * star.yNorm;
      const rad = star.radiusPx * scaleFactor;
      ctx.globalAlpha = effect.starsOpacity * star.opacity;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();

      if (star.sparkle) {
        ctx.strokeStyle = star.color;
        ctx.lineWidth = Math.max(1, 1.1 * scaleFactor);
        const arm = rad * 2.8;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
    }
  }

  if (!skyReplaced && effect.moonOpacity > 0.01) {
    const [mxNorm, myNorm] = effect.moonCenterNorm;
    const mx = x + width * mxNorm;
    const my = y + height * myNorm;
    const moonR = Math.max(16, Math.min(width, height) * 0.044);

    const haloGrad = ctx.createRadialGradient(mx, my, moonR * 0.4, mx, my, moonR * 3.8);
    haloGrad.addColorStop(0, 'rgba(255, 245, 200, 0.55)');
    haloGrad.addColorStop(0.45, 'rgba(182, 212, 255, 0.22)');
    haloGrad.addColorStop(1, 'rgba(140, 178, 255, 0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = effect.moonOpacity * 0.9;
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(mx, my, moonR * 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = effect.moonOpacity;
    ctx.fillStyle = '#FFF4C8';
    ctx.beginPath();
    ctx.arc(mx, my, moonR, 0.35 * Math.PI, 1.85 * Math.PI, false);
    ctx.arc(mx + moonR * 0.36, my - moonR * 0.14, moonR * 0.82, 1.72 * Math.PI, 0.48 * Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 7. Outdoor gentle warm fireflies / night sparkles (always float nicely in foreground)
  if (effect.firefliesOpacity > 0.01) {
    ctx.globalCompositeOperation = 'screen';
    for (const ff of NIGHT_FIREFLIES) {
      const fx = x + width * ff.xNorm;
      const fy = y + height * ff.yNorm;
      const glowR = ff.radiusPx * 3.4 * scaleFactor;
      const fGrad = ctx.createRadialGradient(fx, fy, 0, fx, fy, glowR);
      fGrad.addColorStop(0, 'rgba(255, 244, 186, 0.95)');
      fGrad.addColorStop(0.45, 'rgba(255, 218, 122, 0.42)');
      fGrad.addColorStop(1, 'rgba(255, 208, 102, 0)');
      ctx.globalAlpha = effect.firefliesOpacity * ff.opacity;
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.arc(fx, fy, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
