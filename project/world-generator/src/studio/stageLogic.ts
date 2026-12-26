import {
  ActionClipDef,
  ActionPackId,
  CameraPresetId,
  CHARACTERS,
  CharacterDef,
  EXPRESSION_PRESETS,
  RigType,
  SHOT_PRESETS,
  StageCameraMode,
  StagePropId,
  VISEME_QUICK_LIST,
} from './catalog';

export interface ActionFilterOptions {
  pack: ActionPackId;
  soloOnly: boolean;
  query: string;
  rigType: RigType;
}

export interface ActorTransform {
  x: number;
  z: number;
  rotY: number;
}

export type SteppedMotionMode = 'off' | 'characters' | 'full';

/**
 * Quantizes continuous playback time (seconds) to 12fps stepped cartoon timing
 * (holding each pose for 2 frames @ 24fps) when stepped12fps is enabled.
 */
export function quantizeTimeForSteppedFps(
  timeSec: number,
  stepped12fps: boolean,
  steppedRate = 12,
): number {
  const safeTime = Math.max(0, timeSec);
  if (!stepped12fps || steppedRate <= 0) {
    return safeTime;
  }
  return Math.floor(safeTime * steppedRate) / steppedRate;
}

/**
 * Computes deterministic per-frame timestamps for offline rendering.
 * - 'off': smooth camera + smooth characters on every frame.
 * - 'characters': smooth camera motion on ones, stepped 2D character poses on twos (e.g. 12fps).
 * - 'full': both camera and character motion stepped together for classic limited animation.
 */
export function computeDeterministicFrameTimes(params: {
  frameIndex: number;
  fps: number;
  steppedMode: SteppedMotionMode;
  steppedRate?: number;
}): {
  smoothTimeSec: number;
  actorTimeSec: number;
  cameraTimeSec: number;
  isHoldFrame: boolean;
} {
  const safeFps = Math.max(1, params.fps);
  const safeIdx = Math.max(0, params.frameIndex);
  const smoothTimeSec = safeIdx / safeFps;
  const steppedRate = params.steppedRate && params.steppedRate > 0 ? params.steppedRate : 12;

  if (params.steppedMode === 'off') {
    return {
      smoothTimeSec,
      actorTimeSec: smoothTimeSec,
      cameraTimeSec: smoothTimeSec,
      isHoldFrame: false,
    };
  }

  const steppedTimeSec = quantizeTimeForSteppedFps(smoothTimeSec, true, steppedRate);
  const prevSteppedTimeSec =
    safeIdx > 0 ? quantizeTimeForSteppedFps((safeIdx - 1) / safeFps, true, steppedRate) : -1;
  const isHoldFrame = safeIdx > 0 && Math.abs(steppedTimeSec - prevSteppedTimeSec) < 1e-6;

  if (params.steppedMode === 'characters') {
    return {
      smoothTimeSec,
      actorTimeSec: steppedTimeSec,
      cameraTimeSec: smoothTimeSec,
      isHoldFrame,
    };
  }

  return {
    smoothTimeSec,
    actorTimeSec: steppedTimeSec,
    cameraTimeSec: steppedTimeSec,
    isHoldFrame,
  };
}

/**
 * Formats frame readout at 24fps (1-indexed local frame per handoff doc).
 */
export function formatFrameReadout(
  timeSec: number,
  durationSec: number,
  fps = 24,
): {frame: number; totalFrames: number; label: string} {
  const safeDur = Math.max(1 / fps, durationSec);
  const totalFrames = Math.max(1, Math.round(safeDur * fps));
  const clampedTime = ((timeSec % safeDur) + safeDur) % safeDur;
  const frame = Math.min(totalFrames, Math.floor(clampedTime * fps) + 1);
  return {
    frame,
    totalFrames,
    label: `f${String(frame).padStart(2, '0')} / ${totalFrames}`,
  };
}

/**
 * Filters the 76+ animation catalog by pack, solo-clean flag, search query, and rig compatibility.
 */
export function filterCatalogActions(
  actions: ActionClipDef[],
  options: ActionFilterOptions,
): ActionClipDef[] {
  const q = options.query.trim().toLowerCase();
  return actions.filter((item) => {
    if (item.naokiOnly && options.rigType !== 'naoki') {
      return false;
    }
    if (item.rigFilter === 'naoki' && options.rigType !== 'naoki') {
      return false;
    }
    if (item.rigFilter === 'halo_cat' && options.rigType !== 'halo_cat') {
      return false;
    }
    if (options.pack !== 'all' && item.pack !== options.pack) {
      return false;
    }
    if (options.soloOnly && !item.soloClean) {
      return false;
    }
    if (q.length > 0) {
      const hay = `${item.title} ${item.action} ${item.category ?? ''} ${item.pack} ${item.requiresProp ?? ''} ${item.requiresPartner ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Looks up a character definition by id with deterministic fallback to Popo.
 */
export function getCharacterById(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

/**
 * Computes clean non-overlapping floor slot coordinates when adding a new actor to the stage.
 */
export function computeStageSlotPosition(existingPositions: Array<{x: number; z: number}>): ActorTransform {
  const candidateSlots: ActorTransform[] = [
    {x: 0, z: 0, rotY: 0},
    {x: 1.35, z: 0.05, rotY: -0.2},
    {x: -1.35, z: 0.05, rotY: 0.2},
    {x: 2.35, z: -0.2, rotY: -0.3},
    {x: -2.35, z: -0.2, rotY: 0.3},
    {x: 0.65, z: -0.8, rotY: -0.1},
    {x: -0.65, z: -0.8, rotY: 0.1},
  ];

  for (const slot of candidateSlots) {
    const occupied = existingPositions.some(
      (p) => Math.hypot(p.x - slot.x, p.z - slot.z) < 0.72,
    );
    if (!occupied) return slot;
  }

  const idx = existingPositions.length;
  const x = clampNumber(((idx % 5) - 2) * 1.1, -3.0, 3.0);
  const z = clampNumber(-0.45 * Math.floor(idx / 5), -2.2, 1.4);
  return {x, z, rotY: 0};
}

/**
 * Clamps actor position & rotation to stay visible inside the stage floor bounds.
 */
export function clampActorTransform(transform: ActorTransform): ActorTransform {
  return {
    x: clampNumber(transform.x, -3.0, 3.0),
    z: clampNumber(transform.z, -2.2, 1.8),
    rotY: clampNumber(transform.rotY, -Math.PI, Math.PI),
  };
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export const ACTOR_SCALE_MIN = 0.4;
export const ACTOR_SCALE_MAX = 2.0;
export const ACTOR_SCALE_DEFAULT = 1.0;

/**
 * Clamps a user-adjusted actor scale multiplier to [0.4, 2.0] with 2-decimal precision.
 */
export function clampActorScaleMultiplier(scaleMultiplier: number | undefined): number {
  if (typeof scaleMultiplier !== 'number' || !Number.isFinite(scaleMultiplier)) {
    return ACTOR_SCALE_DEFAULT;
  }
  return Math.round(clampNumber(scaleMultiplier, ACTOR_SCALE_MIN, ACTOR_SCALE_MAX) * 100) / 100;
}

/**
 * Computes the effective Three.js uniform scale for a character from canonical height and user multiplier.
 */
export function computeEffectiveActorScale(
  canonicalScale: number,
  scaleMultiplier = ACTOR_SCALE_DEFAULT,
): number {
  const safeCanonical = Number.isFinite(canonicalScale) && canonicalScale > 0 ? canonicalScale : 0.7;
  return safeCanonical * clampActorScaleMultiplier(scaleMultiplier);
}

/**
 * Computes morph weights for a named expression or viseme preset.
 */
export function getPresetMorphWeights(presetId: string): Record<string, number> {
  const exp = EXPRESSION_PRESETS.find((p) => p.id === presetId);
  if (exp) return {...exp.weights};
  const vis = VISEME_QUICK_LIST.find((v) => v.id === presetId);
  if (vis) return {...vis.weights};
  return {};
}

/**
 * Returns updated morph weights with a single target clamped to [0, 1].
 */
export function setMorphWeight(
  current: Record<string, number>,
  morphName: string,
  value: number,
): Record<string, number> {
  const clamped = Math.round(clampNumber(value, 0, 1) * 100) / 100;
  const next = {...current};
  if (clamped <= 0.001) {
    delete next[morphName];
  } else {
    next[morphName] = clamped;
  }
  return next;
}

/**
 * Infers which stylized stage props complement an action's requiresProp field.
 */
export function inferSuggestedPropsForAction(action: ActionClipDef): StagePropId[] {
  const text = (action.requiresProp ?? '').toLowerCase();
  if (!text) return [];
  const props: StagePropId[] = [];
  if (text.includes('bola')) props.push('ball');
  if (text.includes('bintang')) props.push('star');
  if (text.includes('kursi')) props.push('chair');
  if (text.includes('meja')) props.push('table');
  if (text.includes('kasur')) props.push('mattress');
  return props;
}

/**
 * Merges live showcase_all_manifest.json (v2: haloClips + naokiClips) and optional
 * halo_bluey_manifest.json (80 Bluey showcase clips) with our fallback catalog.
 */
export function parseStudioManifest(
  rawJson: unknown,
  fallback: ActionClipDef[],
  blueyJson?: unknown,
): ActionClipDef[] {
  if (!rawJson || typeof rawJson !== 'object') return fallback;
  const obj = rawJson as {
    catalog?: Array<Record<string, unknown>>;
    haloClips?: Array<Record<string, unknown>>;
    naokiClips?: Array<Record<string, unknown>>;
    extreme?: Array<Record<string, unknown>>;
  };
  const primaryRows = Array.isArray(obj.catalog)
    ? obj.catalog
    : Array.isArray(obj.haloClips)
      ? obj.haloClips
      : null;
  if (!primaryRows) return fallback;

  const hasNaokiClips = Array.isArray(obj.naokiClips) && obj.naokiClips.length > 0;
  const naokiActionSet = new Set<string>(
    hasNaokiClips
      ? obj.naokiClips!
          .map((row) => (typeof row.action === 'string' ? row.action : ''))
          .filter(Boolean)
      : [],
  );

  const parsed: ActionClipDef[] = [];
  const seen = new Set<string>();

  const toClip = (
    row: Record<string, unknown>,
    rigFilter: 'halo_cat' | 'naoki' | 'both',
    defaultPack: Exclude<ActionPackId, 'all'> = 'studi-gerak',
  ): ActionClipDef | null => {
    if (typeof row.action !== 'string' || typeof row.title !== 'string') return null;
    const pack = (typeof row.pack === 'string' ? row.pack : defaultPack) as Exclude<
      ActionPackId,
      'all'
    >;
    const length = typeof row.length === 'number' ? row.length : 48;
    const durationSec = typeof row.durationSec === 'number' ? row.durationSec : length / 24;
    return {
      action: row.action,
      title: row.title,
      pack,
      length,
      durationSec,
      soloClean: row.soloClean !== undefined ? Boolean(row.soloClean) : true,
      requiresProp: typeof row.requiresProp === 'string' ? row.requiresProp : null,
      requiresPartner: typeof row.requiresPartner === 'string' ? row.requiresPartner : null,
      naokiOnly: rigFilter === 'naoki' ? true : undefined,
      rigFilter,
      category: typeof row.category === 'string' ? row.category : undefined,
    };
  };

  for (const row of primaryRows) {
    if (typeof row.action !== 'string' || seen.has(row.action)) continue;
    const rigFilter: 'halo_cat' | 'both' = hasNaokiClips
      ? naokiActionSet.has(row.action)
        ? 'both'
        : 'halo_cat'
      : 'both';
    const clip = toClip(row, rigFilter);
    if (!clip) continue;
    seen.add(clip.action);
    parsed.push(clip);
  }

  if (Array.isArray(obj.extreme)) {
    for (const row of obj.extreme) {
      if (typeof row.action !== 'string' || seen.has(row.action)) continue;
      seen.add(row.action);
      parsed.push({
        action: row.action,
        title: typeof row.title === 'string' ? row.title : row.action,
        pack: 'ekspresi-ekstrem',
        length: typeof row.length === 'number' ? row.length : 54,
        durationSec: typeof row.durationSec === 'number' ? row.durationSec : 2.25,
        soloClean: true,
        requiresProp: null,
        requiresPartner: null,
        rigFilter: 'both',
      });
    }
  }

  // Merge 80 Bluey showcase clips for Halo cats when provided
  if (blueyJson && typeof blueyJson === 'object') {
    const blueyRows = (blueyJson as {clips?: Array<Record<string, unknown>>}).clips;
    if (Array.isArray(blueyRows)) {
      for (const row of blueyRows) {
        if (typeof row.action !== 'string' || seen.has(row.action)) continue;
        const clip = toClip(row, 'halo_cat', 'bluey');
        if (!clip) continue;
        seen.add(clip.action);
        parsed.push(clip);
      }
    }
  }

  // Merge Naoki-specific clips from showcase_all_manifest.json (Dance, Mixamo, Katalog 200, ActorCore, 648 Meshy AI)
  if (hasNaokiClips) {
    for (const row of obj.naokiClips!) {
      if (typeof row.action !== 'string' || seen.has(row.action)) continue;
      const clip = toClip(row, 'naoki');
      if (!clip) continue;
      seen.add(clip.action);
      parsed.push(clip);
    }
  }

  // Keep Naoki's special clip available if manifest didn't include naokiClips
  const naokiClip = fallback.find((c) => c.naokiOnly);
  if (naokiClip && !parsed.some((p) => p.action === naokiClip.action)) {
    parsed.push(naokiClip);
  }

  return parsed.length > 0 ? parsed : fallback;
}

/**
 * Converts a 35mm full-frame camera lens focal length (mm) to vertical FOV (degrees).
 * 50mm ≈ 27°, 85mm ≈ 16.1°, 150mm ≈ 9.15°.
 */
export function focalLengthToFovDeg(focalMm: number, sensorHeightMm = 24): number {
  const safeFocal = Math.max(18, Math.min(300, focalMm));
  return (2 * Math.atan(sensorHeightMm / (2 * safeFocal)) * 180) / Math.PI;
}

/**
 * Computes dolly-compensated camera distance so switching 50mm -> 85mm -> 150mm
 * flattens perspective distortion while keeping characters the same screen height.
 */
export function computeDollyCompensatedDistance(
  baseDistanceAt50mm: number,
  focalMm: number,
  baseFocalMm = 50,
): number {
  const safeFocal = Math.max(18, Math.min(300, focalMm));
  return baseDistanceAt50mm * (safeFocal / baseFocalMm);
}

/**
 * Advances a second-order damped spring for bouncy cartoon sofa cushion squish.
 */
export function stepSpringScalar(
  current: number,
  velocity: number,
  target: number,
  dt: number,
  stiffness = 145,
  damping = 14,
): {value: number; velocity: number} {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const force = -stiffness * (current - target);
  const dampForce = -damping * velocity;
  const nextVel = velocity + (force + dampForce) * clampedDt;
  const nextVal = current + nextVel * clampedDt;
  return {
    value: clampNumber(nextVal, -0.15, 1.35),
    velocity: nextVel,
  };
}

/**
 * Computes automatic sofa cushion squish [0..1] based on actors positioned on the sofa seat.
 */
export function computeAutoSofaSquish(
  actors: Array<{x: number; z: number; seatY?: number; canonicalScale: number}>,
  bounds: {minX: number; maxX: number; minZ: number; maxZ: number},
): number {
  if (bounds.maxX <= bounds.minX || bounds.maxZ <= bounds.minZ) return 0;
  let totalWeight = 0;
  for (const actor of actors) {
    const insideX = actor.x >= bounds.minX && actor.x <= bounds.maxX;
    const insideZ = actor.z >= bounds.minZ && actor.z <= bounds.maxZ;
    if (insideX && insideZ) {
      // Larger characters (e.g. Bambang 1.18x) squish the cushion deeper than Popo (0.70x)
      totalWeight += 0.52 * actor.canonicalScale + (actor.seatY && actor.seatY > 0.1 ? 0.25 : 0);
    }
  }
  return clampNumber(totalWeight, 0, 1);
}

export interface Locked25DViewState {
  zoom: number;
  offsetNormX: number;
  offsetNormY: number;
}

export interface Locked25DCropRect {
  zoom: number;
  offsetNormX: number;
  offsetNormY: number;
  subNormW: number;
  subNormH: number;
  offX: number;
  offY: number;
  subW: number;
  subH: number;
  cssTranslateX: number;
  cssTranslateY: number;
}

export const LOCKED_25D_MIN_ZOOM = 0.35;
export const LOCKED_25D_MAX_ZOOM = 3.5;

function getLocked25DOffsetBounds(zoom: number): {minOff: number; maxOff: number} {
  const span = 1 / zoom;
  return {
    minOff: Math.min(0, 1 - span),
    maxOff: Math.max(0, 1 - span),
  };
}

/**
 * Computes clamped optical sub-frustum crop coordinates so Three.js camera.setViewOffset
 * and the underlying 2D room plate transform in exact subpixel lockstep for both zoom-in (>1x) and zoom-out (<1x).
 */
export function computeLocked25DCropRect(
  state: Locked25DViewState,
  viewW: number,
  viewH: number,
): Locked25DCropRect {
  const safeW = Math.max(1, viewW);
  const safeH = Math.max(1, viewH);
  const zoom = clampNumber(state.zoom, LOCKED_25D_MIN_ZOOM, LOCKED_25D_MAX_ZOOM);
  const subNormW = 1 / zoom;
  const subNormH = 1 / zoom;
  const {minOff, maxOff} = getLocked25DOffsetBounds(zoom);
  const offsetNormX = clampNumber(state.offsetNormX, minOff, maxOff);
  const offsetNormY = clampNumber(state.offsetNormY, minOff, maxOff);

  const offX = offsetNormX * safeW;
  const offY = offsetNormY * safeH;
  const subW = subNormW * safeW;
  const subH = subNormH * safeH;

  return {
    zoom,
    offsetNormX,
    offsetNormY,
    subNormW,
    subNormH,
    offX,
    offY,
    subW,
    subH,
    cssTranslateX: -offX * zoom,
    cssTranslateY: -offY * zoom,
  };
}

/**
 * Zooms the locked 2.5D viewport (in or out) around a normalized screen anchor [0..1] (top-left origin),
 * keeping the painted background, 3D hero props, and characters pinned under the pointer/pinch.
 */
export function zoomLocked25DAtPoint(
  current: Locked25DViewState,
  nextZoom: number,
  anchorNormX = 0.5,
  anchorNormY = 0.5,
): Locked25DViewState {
  const prevZoom = clampNumber(current.zoom, LOCKED_25D_MIN_ZOOM, LOCKED_25D_MAX_ZOOM);
  const zoom = clampNumber(nextZoom, LOCKED_25D_MIN_ZOOM, LOCKED_25D_MAX_ZOOM);
  const ax = clampNumber(anchorNormX, 0, 1);
  const ay = clampNumber(anchorNormY, 0, 1);

  const imgX = current.offsetNormX + ax / prevZoom;
  const imgY = current.offsetNormY + ay / prevZoom;

  const {minOff, maxOff} = getLocked25DOffsetBounds(zoom);
  return {
    zoom,
    offsetNormX: clampNumber(imgX - ax / zoom, minOff, maxOff),
    offsetNormY: clampNumber(imgY - ay / zoom, minOff, maxOff),
  };
}

/**
 * Pans the locked 2.5D viewport by screen pixel deltas (clamped within optical zoom bounds).
 */
export function panLocked25DByScreenDelta(
  current: Locked25DViewState,
  deltaPxX: number,
  deltaPxY: number,
  viewW: number,
  viewH: number,
): Locked25DViewState {
  const zoom = clampNumber(current.zoom, LOCKED_25D_MIN_ZOOM, LOCKED_25D_MAX_ZOOM);
  const {minOff, maxOff} = getLocked25DOffsetBounds(zoom);
  const safeW = Math.max(1, viewW);
  const safeH = Math.max(1, viewH);

  return {
    zoom,
    offsetNormX: clampNumber(current.offsetNormX - deltaPxX / (safeW * zoom), minOff, maxOff),
    offsetNormY: clampNumber(current.offsetNormY - deltaPxY / (safeH * zoom), minOff, maxOff),
  };
}

/**
 * Resolves whether a Bluey shot preset uses pixel-locked 2.5D optical framing
 * or free 3D multi-angle Orbit framing.
 */
export function getCameraModeForShot(preset: CameraPresetId): StageCameraMode {
  const def = SHOT_PRESETS.find((s) => s.id === preset);
  return def?.category === 'angle3d' ? 'orbit3d' : 'locked25d';
}

/**
 * Returns the vertical character-height ratio [0..1] targeted by optical 2.5D zoom shots.
 */
export function computeOpticalShotFocusHeightFactor(preset: CameraPresetId): number {
  switch (preset) {
    case 'ecu':
      return 0.77;
    case 'closeup':
      return 0.70;
    case 'medium':
    default:
      return 0.48;
  }
}

/**
 * Computes the optical 2.5D zoom & crop goal for straight/zoomed Bluey shots
 * so 2D painted room plates, 3D hero props, and characters remain pixel-locked.
 */
export function computeOpticalShotGoal(
  preset: CameraPresetId,
  projectedNormX: number,
  projectedNormY: number,
  isPortrait: boolean,
): Locked25DViewState {
  if (preset === 'full') {
    return {zoom: 1, offsetNormX: 0, offsetNormY: 0};
  }
  if (preset === 'far') {
    const goalZoom = isPortrait ? 0.46 : 0.64;
    const centerOff = (1 - 1 / goalZoom) * 0.5;
    return {zoom: goalZoom, offsetNormX: centerOff, offsetNormY: centerOff};
  }

  const normX = clampNumber(projectedNormX, 0.08, 0.92);
  const normY = clampNumber(projectedNormY, 0.08, 0.92);
  const goalZoom = preset === 'ecu' ? 2.45 : preset === 'closeup' ? 1.88 : 1.36;
  const halfSpan = 0.5 / goalZoom;
  const maxOff = 1 - 1 / goalZoom;

  return {
    zoom: goalZoom,
    offsetNormX: clampNumber(normX - halfSpan, 0, maxOff),
    offsetNormY: clampNumber(normY - halfSpan, 0, maxOff),
  };
}

export interface OrbitShotPose {
  position: [number, number, number];
  target: [number, number, number];
}

export interface OrbitShotPoseParams {
  focusX: number;
  focusZ: number;
  seatY: number;
  baseY: number;
  charH: number;
  lensScale: number;
}

/**
 * Computes calibrated 3D camera position & look target for Bluey multi-angle shots
 * (High Angle 45°, Top-Down Bird's-Eye, Low Floor Angle, 3/4 Depth, plus 3D straight fallbacks).
 */
export function computeOrbitShotPose(
  preset: CameraPresetId,
  params: OrbitShotPoseParams,
): OrbitShotPose {
  const {focusX, focusZ, seatY, baseY, charH, lensScale} = params;
  const safeLens = Math.max(0.5, lensScale);

  switch (preset) {
    case 'far':
      return {
        target: [0, 0.72, 0],
        position: [0, 0.72 + 1.45 * safeLens, 15.6 * safeLens],
      };
    case 'full':
      return {
        target: [0, 0.72, 0],
        position: [0, 0.72 + 0.83 * safeLens, 8.8 * safeLens],
      };
    case 'medium': {
      const ty = baseY + seatY + charH * 0.46;
      return {
        target: [focusX, ty, focusZ],
        position: [focusX, ty + charH * 0.12 * safeLens, focusZ + 5.4 * safeLens],
      };
    }
    case 'closeup': {
      const ty = baseY + seatY + charH * 0.7;
      return {
        target: [focusX, ty, focusZ],
        position: [focusX, ty + charH * 0.04 * safeLens, focusZ + 3.2 * safeLens],
      };
    }
    case 'ecu': {
      const ty = baseY + seatY + charH * 0.76;
      return {
        target: [focusX, ty, focusZ],
        position: [focusX, ty + charH * 0.02 * safeLens, focusZ + 2.35 * safeLens],
      };
    }
    case 'high': {
      // Bluey ~41° elevated high-angle showing character, 3D furniture & patterned floor
      const tx = focusX * 0.45;
      const ty = baseY + seatY + charH * 0.32;
      const tz = focusZ * 0.55;
      return {
        target: [tx, ty, tz],
        position: [tx + 1.05 * safeLens, ty + 5.75 * safeLens, tz + 6.45 * safeLens],
      };
    }
    case 'topdown': {
      // Steep ~76° overhead bird's-eye view from ceiling looking down at character & room layout
      const tx = focusX * 0.5;
      const ty = baseY + seatY + charH * 0.18;
      const tz = focusZ * 0.5;
      return {
        target: [tx, ty, tz],
        position: [tx, ty + 8.55 * safeLens, tz + 2.15 * safeLens],
      };
    }
    case 'low': {
      // Playful floor-level low-angle looking slightly upward (always safely above floor plane)
      const ty = baseY + seatY + charH * 0.62;
      const camY = Math.max(baseY + 0.24, baseY + seatY + 0.24);
      return {
        target: [focusX, ty, focusZ],
        position: [focusX - 0.55 * safeLens, camY, focusZ + 5.3 * safeLens],
      };
    }
    case 'angle34':
    default: {
      const ty = baseY + 0.78;
      return {
        target: [focusX, ty, focusZ],
        position: [focusX + 3.1 * safeLens, ty + 0.95 * safeLens, focusZ + 6.9 * safeLens],
      };
    }
  }
}

export interface OrbitEnclosureLayout {
  sideWallX: number;
  sideWallDepth: number;
  sideWallCenterZ: number;
  wallHeight: number;
  wallCenterY: number;
  backExtensionWidth: number;
  backExtensionZ: number;
  outdoorWingAngleRad: number;
}

/**
 * Computes seamless 3D room wall & back-wall overflow dimensions aligned flush with
 * the calibrated 2D backdrop plate and floor so 3/4 and zoomed-out Orbit 3D shots
 * never run out of background ("tidak bablas").
 */
export function computeOrbitEnclosureLayout(
  planeW: number,
  planeH: number,
  planeCenterY: number,
  planeZ: number,
  floorY: number,
): OrbitEnclosureLayout {
  const safeW = Math.max(2, planeW);
  const safeH = Math.max(2, planeH);
  const planeTop = planeCenterY + safeH * 0.5;
  const visiblePlateH = Math.max(2.4, planeTop - floorY);
  // Bottom ~46% of wall texture matches visible room height; upper ~54% continues seamlessly upward
  const wallHeight = visiblePlateH / 0.46;
  const wallCenterY = floorY + wallHeight * 0.5;
  const sideWallDepth = Math.max(26, safeW * 3.0);

  return {
    sideWallX: safeW * 0.5 - 0.015,
    sideWallDepth,
    sideWallCenterZ: planeZ + sideWallDepth * 0.5,
    wallHeight,
    wallCenterY,
    backExtensionWidth: Math.max(48, safeW * 5.2),
    backExtensionZ: planeZ - 0.02,
    outdoorWingAngleRad: (24 * Math.PI) / 180,
  };
}

export const CLASSIC_DARK_INK_HEX = 0x3a2419;

/**
 * Resolves the 24-bit integer ink color for a character's cartoon outline.
 * When Bluey-style Sel-Out (coloredLineArt) is enabled, returns the character's warm
 * palette-matched inkColor instead of harsh espresso-black.
 */
export function resolveCharacterOutlineHex(
  character: Pick<CharacterDef, 'inkColor'>,
  coloredLineArt: boolean,
): number {
  if (!coloredLineArt) {
    return CLASSIC_DARK_INK_HEX;
  }
  const clean = (character.inkColor || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return parseInt(clean, 16);
  }
  return CLASSIC_DARK_INK_HEX;
}

/**
 * Computes opacity (0..0.92) for minimalist 2D Bluey-style mattress/sofa crease indent lines
 * driven by cushion squish amount without heavy 3D cloth simulation.
 */
export function computeCreaseFxOpacity(squishAmount: number): number {
  if (!Number.isFinite(squishAmount) || squishAmount <= 0.03) {
    return 0;
  }
  const norm = Math.max(0, Math.min(1, (squishAmount - 0.03) / 0.42));
  return Math.round(norm * 0.92 * 1000) / 1000;
}

/**
 * Maps a studio RenderStyleMode ('flat2d' | 'soft3d' | 'bing3d') to the Full 3D room/town
 * visual style ('bluey' cel-shaded storybook vs 'bing' tactile 3D stop-motion CGI).
 */
export function resolveFull3DVisualStyle(renderStyle: string): 'bluey' | 'bing' {
  return renderStyle === 'bing3d' ? 'bing' : 'bluey';
}

/**
 * Determines whether comic ink outline meshes should be rendered on characters & props.
 * In Bing 3D tactile CGI mode, comic ink outlines are always suppressed so forms read via
 * soft wrap-around lighting, plush sheen, and ambient occlusion instead.
 */
export function shouldShowActorOutlines(renderStyle: string, outlineThickness: number): boolean {
  if (renderStyle === 'bing3d') {
    return false;
  }
  return Number.isFinite(outlineThickness) && outlineThickness > 0.05;
}

/**
 * In Bing 3D mode, bypass the default milky low-contrast 'pastel_harmony' CSS wash
 * (designed for flat 2D Bluey pastel harmonization) so deep stop-motion colors &
 * ACES filmic contrast stay bold and punchy. Explicit user presets still apply.
 */
export function shouldSuppressPastelWash(renderStyle: string, colorGradePreset: string): boolean {
  return renderStyle === 'bing3d' && colorGradePreset === 'pastel_harmony';
}


