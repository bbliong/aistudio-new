export type StageLightType = 'ambient' | 'spotlight' | 'rim';

export interface StageLightItem {
  id: string;
  label: string;
  enabled: boolean;
  type: StageLightType;
  /** Normalized horizontal position on stage (0.04 .. 0.96) */
  xNorm: number;
  /** Normalized vertical position on stage (0.06 .. 0.92) */
  yNorm: number;
  /** 3D depth Z in Three.js world units (-2.5 back rim .. +3.5 front key) */
  depthZ: number;
  /** Hex color string e.g. '#FFD084' */
  colorHex: string;
  /** Light brightness multiplier (0 .. 1.5) */
  intensity: number;
  /** Normalized spread radius relative to stage max dimension (0.18 .. 0.85) */
  radius: number;
  /** Spotlight beam tilt angle in degrees (-65 .. +65, 0 = straight down) */
  beamAngleDeg: number;
}

export interface StageLightsSettings {
  enabled: boolean;
  showHandles: boolean;
  selectedLightId: string | null;
  lights: StageLightItem[];
}

export interface StageLightColorSwatch {
  id: string;
  label: string;
  hex: string;
}

export interface StageLightPresetDef {
  id: 'warm_single' | 'studio_dual' | 'stage_spotlight' | 'night_lantern';
  label: string;
  description: string;
  lights: StageLightItem[];
}

export const MAX_STAGE_LIGHTS = 4;

export const STAGE_LIGHT_COLOR_SWATCHES: readonly StageLightColorSwatch[] = [
  {id: 'tungsten', label: 'Hangat', hex: '#FFD084'},
  {id: 'daylight', label: 'Putih', hex: '#FFF6E5'},
  {id: 'amber', label: 'Lentera', hex: '#FF9E58'},
  {id: 'moon', label: 'Bulan', hex: '#9CC8FF'},
  {id: 'rose', label: 'Pastel Pink', hex: '#FFAACB'},
  {id: 'mint', label: 'Mint', hex: '#9BF0C4'},
] as const;

export const STAGE_LIGHT_PRESETS: readonly StageLightPresetDef[] = [
  {
    id: 'warm_single',
    label: 'Lampu Hangat',
    description: 'Satu lampu pendar hangat yang bebas digeser untuk menerangi ruangan',
    lights: [
      {
        id: 'lamp_1',
        label: 'Lampu 1',
        enabled: true,
        type: 'ambient',
        xNorm: 0.28,
        yNorm: 0.25,
        depthZ: 1.8,
        colorHex: '#FFD084',
        intensity: 0.82,
        radius: 0.44,
        beamAngleDeg: 0,
      },
    ],
  },
  {
    id: 'studio_dual',
    label: '2 Lampu Studio',
    description: 'Lampu kunci hangat di kiri dan lampu rim biru lembut di kanan',
    lights: [
      {
        id: 'lamp_1',
        label: 'Lampu Kunci',
        enabled: true,
        type: 'ambient',
        xNorm: 0.24,
        yNorm: 0.26,
        depthZ: 2.0,
        colorHex: '#FFD28A',
        intensity: 0.85,
        radius: 0.46,
        beamAngleDeg: 0,
      },
      {
        id: 'lamp_2',
        label: 'Lampu Rim',
        enabled: true,
        type: 'rim',
        xNorm: 0.78,
        yNorm: 0.30,
        depthZ: -1.4,
        colorHex: '#9CC8FF',
        intensity: 0.72,
        radius: 0.38,
        beamAngleDeg: 0,
      },
    ],
  },
  {
    id: 'stage_spotlight',
    label: 'Sorot Panggung',
    description: 'Lampu sorot kerucut dari atas yang bisa diarahkan ke karakter',
    lights: [
      {
        id: 'lamp_1',
        label: 'Sorot Utama',
        enabled: true,
        type: 'spotlight',
        xNorm: 0.50,
        yNorm: 0.14,
        depthZ: 1.6,
        colorHex: '#FFE4A8',
        intensity: 0.95,
        radius: 0.48,
        beamAngleDeg: 0,
      },
    ],
  },
  {
    id: 'night_lantern',
    label: 'Lentera Malam',
    description: 'Pendar lentera oranye hangat yang lembut dan intim',
    lights: [
      {
        id: 'lamp_1',
        label: 'Lentera',
        enabled: true,
        type: 'rim',
        xNorm: 0.66,
        yNorm: 0.44,
        depthZ: 1.4,
        colorHex: '#FF9E58',
        intensity: 0.92,
        radius: 0.40,
        beamAngleDeg: 0,
      },
    ],
  },
] as const;

export const DEFAULT_STAGE_LIGHTS_SETTINGS: StageLightsSettings = {
  enabled: true,
  showHandles: true,
  selectedLightId: 'lamp_1',
  lights: STAGE_LIGHT_PRESETS[0].lights.map((l) => ({...l})),
};

export function clampLightValue(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function clampStageLightPosition(
  xNorm: number,
  yNorm: number,
): {xNorm: number; yNorm: number} {
  return {
    xNorm: Math.round(clampLightValue(xNorm, 0.04, 0.96) * 1000) / 1000,
    yNorm: Math.round(clampLightValue(yNorm, 0.06, 0.92) * 1000) / 1000,
  };
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return [255, 208, 132];
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

export function hexToInt(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex);
  return (r << 16) | (g << 8) | b;
}

export interface ThreeStageLightParams {
  enabled: boolean;
  colorHexInt: number;
  intensity: number;
  distance: number;
  position: [number, number, number];
}

/**
 * Maps a normalized 2D stage lamp into Three.js world-space PointLight parameters
 * so dragging a lamp across the viewport dynamically relights 3D characters and 3D room props.
 */
export function mapStageLightToThreeWorld(
  light: StageLightItem,
  masterEnabled = true,
): ThreeStageLightParams {
  const active = masterEnabled && light.enabled && light.intensity > 0.01;
  const clampedPos = clampStageLightPosition(light.xNorm, light.yNorm);
  const worldX = Math.round(((clampedPos.xNorm - 0.5) * 9.4) * 100) / 100;
  const worldY = Math.round(Math.max(0.28, (1 - clampedPos.yNorm) * 5.0 - 0.15) * 100) / 100;
  const worldZ = Math.round(clampLightValue(light.depthZ, -2.5, 3.5) * 100) / 100;
  const intensityScale =
    light.type === 'spotlight' ? 5.6 : light.type === 'rim' ? 4.8 : 4.2;
  return {
    enabled: active,
    colorHexInt: hexToInt(light.colorHex),
    intensity: active ? Math.round(clampLightValue(light.intensity, 0, 1.5) * intensityScale * 100) / 100 : 0,
    distance: Math.round((6.5 + clampLightValue(light.radius, 0.18, 0.85) * 18) * 100) / 100,
    position: [worldX, worldY, worldZ],
  };
}

export function createNextStageLight(existing: readonly StageLightItem[]): StageLightItem | null {
  if (existing.length >= MAX_STAGE_LIGHTS) return null;
  const nextIndex = existing.length + 1;
  const defaultSlots: Array<{x: number; y: number; hex: string; type: StageLightType; depthZ: number}> = [
    {x: 0.28, y: 0.25, hex: '#FFD084', type: 'ambient', depthZ: 1.8},
    {x: 0.74, y: 0.28, hex: '#9CC8FF', type: 'rim', depthZ: -1.2},
    {x: 0.50, y: 0.16, hex: '#FFE4A8', type: 'spotlight', depthZ: 1.6},
    {x: 0.34, y: 0.56, hex: '#FF9E58', type: 'rim', depthZ: 1.4},
  ];
  const slot = defaultSlots[(nextIndex - 1) % defaultSlots.length];
  return {
    id: `lamp_${Date.now().toString(36)}_${nextIndex}`,
    label: `Lampu ${nextIndex}`,
    enabled: true,
    type: slot.type,
    xNorm: slot.x,
    yNorm: slot.y,
    depthZ: slot.depthZ,
    colorHex: slot.hex,
    intensity: 0.82,
    radius: 0.42,
    beamAngleDeg: 0,
  };
}

export function applyStageLightPreset(
  presetId: StageLightPresetDef['id'],
  currentShowHandles = true,
): StageLightsSettings {
  const preset = STAGE_LIGHT_PRESETS.find((p) => p.id === presetId) ?? STAGE_LIGHT_PRESETS[0];
  const lights = preset.lights.map((l) => ({...l}));
  return {
    enabled: true,
    showHandles: currentShowHandles,
    selectedLightId: lights[0]?.id ?? null,
    lights,
  };
}

export function moveStageLightInList(
  lights: readonly StageLightItem[],
  lightId: string,
  xNorm: number,
  yNorm: number,
): StageLightItem[] {
  const clamped = clampStageLightPosition(xNorm, yNorm);
  return lights.map((l) =>
    l.id === lightId ? {...l, xNorm: clamped.xNorm, yNorm: clamped.yNorm} : l,
  );
}

export function patchStageLightInList(
  lights: readonly StageLightItem[],
  lightId: string,
  patch: Partial<Omit<StageLightItem, 'id'>>,
): StageLightItem[] {
  return lights.map((l) => {
    if (l.id !== lightId) return l;
    const nextX = patch.xNorm !== undefined ? patch.xNorm : l.xNorm;
    const nextY = patch.yNorm !== undefined ? patch.yNorm : l.yNorm;
    const pos = clampStageLightPosition(nextX, nextY);
    return {
      ...l,
      ...patch,
      xNorm: pos.xNorm,
      yNorm: pos.yNorm,
      depthZ:
        patch.depthZ !== undefined ? clampLightValue(patch.depthZ, -2.5, 3.5) : l.depthZ,
      intensity:
        patch.intensity !== undefined ? clampLightValue(patch.intensity, 0, 1.5) : l.intensity,
      radius: patch.radius !== undefined ? clampLightValue(patch.radius, 0.18, 0.85) : l.radius,
      beamAngleDeg:
        patch.beamAngleDeg !== undefined
          ? clampLightValue(patch.beamAngleDeg, -65, 65)
          : l.beamAngleDeg,
    };
  });
}

/**
 * Computes normalized spotlight cone polygon points (origin + far left/right corners)
 * used identically in both the live SVG overlay and 2D export canvas.
 */
export function computeSpotlightConeGeometry(
  light: StageLightItem,
  width: number,
  height: number,
): {
  ox: number;
  oy: number;
  tx: number;
  ty: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  lengthPx: number;
  halfSpreadPx: number;
} {
  const ox = light.xNorm * width;
  const oy = light.yNorm * height;
  const rad = (clampLightValue(light.beamAngleDeg, -65, 65) * Math.PI) / 180;
  // Direction vector: 0 deg = straight down (0, +1), positive = tilted right, negative = tilted left
  const dx = Math.sin(rad);
  const dy = Math.cos(rad);
  const perpX = dy;
  const perpY = -dx;
  const baseDim = Math.max(width, height);
  const lengthPx = baseDim * (0.42 + clampLightValue(light.radius, 0.18, 0.85) * 0.72);
  const halfSpreadPx = lengthPx * (0.28 + clampLightValue(light.radius, 0.18, 0.85) * 0.34);
  const tx = ox + dx * lengthPx;
  const ty = oy + dy * lengthPx;
  return {
    ox,
    oy,
    tx,
    ty,
    p1x: tx - perpX * halfSpreadPx,
    p1y: ty - perpY * halfSpreadPx,
    p2x: tx + perpX * halfSpreadPx,
    p2y: ty + perpY * halfSpreadPx,
    lengthPx,
    halfSpreadPx,
  };
}

/**
 * Paints all enabled draggable stage lamps (ambient bulb pools, cozy lantern halos, and
 * directional spotlight cones) onto a 2D export canvas (PNG snapshot, 4-Shot sheet, or WebM video).
 * UI drag handles are never painted onto exports.
 */
export function paintStageLightsOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  settings?: StageLightsSettings | null,
): void {
  if (!settings || !settings.enabled) return;
  const activeLights = settings.lights.filter((l) => l.enabled && l.intensity > 0.01);
  if (activeLights.length === 0) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  const maxDim = Math.max(width, height);

  for (const light of activeLights) {
    const [r, g, b] = hexToRgbTuple(light.colorHex);
    const inten = clampLightValue(light.intensity, 0, 1.5);
    const cx = x + light.xNorm * width;
    const cy = y + light.yNorm * height;
    const radPx = maxDim * clampLightValue(light.radius, 0.18, 0.85);

    if (light.type === 'spotlight') {
      const cone = computeSpotlightConeGeometry(light, width, height);
      const grad = ctx.createLinearGradient(
        x + cone.ox,
        y + cone.oy,
        x + cone.tx,
        y + cone.ty,
      );
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${Math.min(0.88, 0.62 * inten)})`);
      grad.addColorStop(0.38, `rgba(${r}, ${g}, ${b}, ${Math.min(0.45, 0.28 * inten)})`);
      grad.addColorStop(0.78, `rgba(${r}, ${g}, ${b}, ${Math.min(0.18, 0.10 * inten)})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

      // Soft conical beam (screen)
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 1;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + cone.ox, y + cone.oy);
      ctx.lineTo(x + cone.p1x, y + cone.p1y);
      ctx.lineTo(x + cone.p2x, y + cone.p2y);
      ctx.closePath();
      ctx.fill();

      // Richer color-blended core glow right at the lamp source + target pool
      const srcGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radPx * 0.42);
      srcGrad.addColorStop(0, `rgba(255, 250, 236, ${Math.min(0.85, 0.55 * inten)})`);
      srcGrad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, ${Math.min(0.55, 0.34 * inten)})`);
      srcGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = srcGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radPx * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Target illumination bounce pool midway along cone
      const bx = x + cone.ox + (cone.tx - cone.ox) * 0.58;
      const by = y + cone.oy + (cone.ty - cone.oy) * 0.58;
      const bounceR = cone.halfSpreadPx * 0.85;
      const bGrad = ctx.createRadialGradient(bx, by, 0, bx, by, bounceR);
      bGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${Math.min(0.52, 0.34 * inten)})`);
      bGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${Math.min(0.22, 0.14 * inten)})`);
      bGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(bx, by, bounceR, 0, Math.PI * 2);
      ctx.fill();
    } else if (light.type === 'rim') {
      // Cozy lantern / rim halo: rich warm soft-light bounce + concentrated bright glowing heart
      const outerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radPx * 1.15);
      outerGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${Math.min(0.82, 0.56 * inten)})`);
      outerGrad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, ${Math.min(0.42, 0.28 * inten)})`);
      outerGrad.addColorStop(0.78, `rgba(${r}, ${g}, ${b}, ${Math.min(0.14, 0.09 * inten)})`);
      outerGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = 1;
      ctx.fillStyle = outerGrad;
      ctx.fillRect(x, y, width, height);

      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radPx * 0.55);
      coreGrad.addColorStop(0, `rgba(255, 248, 228, ${Math.min(0.72, 0.46 * inten)})`);
      coreGrad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, ${Math.min(0.52, 0.34 * inten)})`);
      coreGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = coreGrad;
      ctx.fillRect(x, y, width, height);
    } else {
      // 'ambient' omnidirectional bulb light: smooth wide soft-light wash + gentle screen bloom
      const washGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radPx * 1.25);
      washGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${Math.min(0.76, 0.52 * inten)})`);
      washGrad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${Math.min(0.36, 0.24 * inten)})`);
      washGrad.addColorStop(0.82, `rgba(${r}, ${g}, ${b}, ${Math.min(0.10, 0.07 * inten)})`);
      washGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = 1;
      ctx.fillStyle = washGrad;
      ctx.fillRect(x, y, width, height);

      const bloomGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radPx * 0.72);
      bloomGrad.addColorStop(0, `rgba(255, 250, 234, ${Math.min(0.58, 0.36 * inten)})`);
      bloomGrad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, ${Math.min(0.38, 0.24 * inten)})`);
      bloomGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = bloomGrad;
      ctx.fillRect(x, y, width, height);
    }
  }

  ctx.restore();
}
