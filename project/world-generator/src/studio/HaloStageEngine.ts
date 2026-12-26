import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader, GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {BokehPass} from 'three/examples/jsm/postprocessing/BokehPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  CameraLensMm,
  CameraPresetId,
  CharacterDef,
  ColorManagementMode,
  EYE_MORPH_NAMES,
  HAND_SHAPES,
  HALO_BLUEY_CLIPS_GLB_URL,
  HALO_CLIPS_GLB_URL,
  HALO_FACE_CLIPS_GLB_URL,
  HandShapeName,
  HybridPropMode,
  MOUTH_MORPH_NAMES,
  NAOKI_CLIPS_GLB_URL,
  NAOKI_EXTRA_MORPHS,
  ROOM_PLATES,
  RoomPlateId,
  StageCameraMode,
  StagePropId,
} from './catalog';
import type {StoryDirectorFrame} from './storyDirector';
import {
  createPanoramaIndoorFloorTexture,
  createPanoramaOutdoorGroundTexture,
  createRoomFloorTexture,
} from './floorTexture';
import {buildHybridRoomSet, HybridPropHandle} from './hybridStageBuilder';
import {
  buildFull3DRoom,
  computeFull3DRoomBounds,
  Full3DRoomHandle,
  isFull3DRoomSupported,
} from './full3dRoomRegistry';
import type {RoomPortalAction} from './full3dRoomPortals';
import {buildFull3DHaloHouse, type Full3DHaloHouseHandle} from './full3dHaloHouse';
import {computeSunLightingProfile} from './realisticLighting';
import {
  createInitialHaloHouseWalkState,
  getHaloHouseCameraPreset,
  isHaloHouseRoom,
  resolveHaloHouseWalkStep,
  type HaloHouseCutawayView,
  type HaloHouseWalkState,
} from './full3dHaloHouseLayout';
import {buildFull3DTownWorld, Full3DTownWorldHandle} from './full3dTownWorld';
import {
  computeStorybookHouseCameraPreset,
  findNearbyStorybookHouse,
  findNearbyTownLandmark,
  findStorybookRoomAt,
  getTownColliders,
  getTownDistrictLabelAt,
  getTownGroundHeightAt,
  getTownSpawnForRoomId,
  resolveStorybookHouseInteriorStep,
  resolveTownWalkStep,
  TOWN3D_DINO_PARK_SPOT,
  TOWN3D_FORTRESS_SPOT,
  TOWN3D_HARBOR_MARKET_SPOT,
  TOWN3D_LANDMARKS,
  TOWN3D_SPAWN,
  TOWN3D_STORYBOOK_HOUSE_SPOTS,
  TOWN3D_STORYBOOK_NEIGHBORHOOD_WARPS,
  type StorybookHouseRoomZone,
  type StorybookHouseViewMode,
  type TownColliderBox,
  type TownLandmarkDef,
  type TownStorybookHouseSpot,
  type TownWalkState,
} from './town3dLayout';
import {
  createInitialPoliceCarState,
  createInitialFireTruckState,
  resolveFireTruckDriveStep,
  type FireTruckState,
  DINO_PLAYGROUND_ATTRACTIONS,
  evaluateDinoPlayPose,
  findNearbyDinoAttraction,
  findSafeVehicleAlightPos,
  isInsideDinoPlayground,
  resolvePoliceCarDriveStep,
  rotateCameraHorizontalAroundTarget,
  TOWN3D_DINO_PLAYGROUND_ZONE,
  type BusCameraViewMode,
  type DinoAttractionId,
  type NearbyTownActivity,
  type PoliceCarState,
  type TownActivityMode,
} from './town3dActivities';
import {Town3DAudioEngine} from './town3dAudio';
import {BUS_STOP_X} from './town3dLivingLife';
import {
  evaluateBallChaseShot,
  evaluateBedTossShot,
  evaluateStairsToSofaShot,
  getOneShotDurationSec,
  OneShotFaceRigState,
  OneShotFrameState,
  OneShotId,
  OneShotSupportingActorState,
} from './oneShotChoreography';
import {
  applyStagePropTint,
  buildStageProp,
  createDefaultStagePropUniforms,
  StagePropRenderUniforms,
} from './propsBuilder';
import {
  clampPropTransform,
  computePropYawTowardPoint,
  createPropInstancesFromIds,
  StagePropInstance,
  StagePropTransformPatch,
} from './propTransform';
import {
  DefaultRoomItemInfo,
  DefaultRoomItemOverride,
  DefaultRoomItemPatch,
} from './defaultRoomItemTransform';
import {
  createRoomWallTexture,
  getOrbitCeilingColor,
  getOrbitEnclosureTheme,
  isOutdoorRoom,
} from './roomEnclosureTextures';
import {
  analyzeIndoorWallImage,
  buildCroppedWallCanvasTexture,
  buildOutdoorPanoramaCanvasTexture,
  computePanoramaCameraPosition,
  computeSeamless360RoomGeometry,
  DetectedBackWallRect,
  getOutdoorCylinderRotationYForFront,
  getPanoramaAzimuthForPov,
  getSeamless360WallSources,
  inferPovFromPanoramaAzimuth,
  isFullSeamlessElevationRoom,
  isSlicedWallpaperSheetRoom,
  measureWallSourceReference,
  SEAMLESS_WALL_ORDER,
  SeamlessWallId,
  shortestAngleDeltaRad,
} from './seamlessRoom360';
import {buildSwivelChairProp, SwivelChairPropHandle} from './swivelChairProp';
import {buildGiantYogaBallProp, YogaBallPropHandle} from './yogaBallProp';
import {RoomPovId} from './roomPovs';
import {getActivePovPropMeta} from './povAccessoryCatalog';
import {
  ColorGradeSettings,
  computeColorGradeEffect,
  paintColorGradeOverlaysOnCanvas,
} from './colorGrading';
import {
  combineCssFilters,
  computeTimeOfDayEffect,
  DEFAULT_TIME_OF_DAY_SETTINGS,
  paintTimeOfDayOverlaysOnCanvas,
  TimeOfDaySettings,
} from './timeOfDay';
import {
  DEFAULT_STAGE_LIGHTS_SETTINGS,
  mapStageLightToThreeWorld,
  MAX_STAGE_LIGHTS,
  paintStageLightsOnCanvas,
  StageLightsSettings,
} from './stageLights';
import {
  PlateColorHarmony,
  samplePlateColorHarmonyFromImage,
} from './plateColorHarmony';
import {applyPlateHarmonyToUniforms} from './storybookPropStyle';
import {
  clampActorScaleMultiplier,
  clampActorTransform,
  computeAutoSofaSquish,
  computeDeterministicFrameTimes,
  computeDollyCompensatedDistance,
  computeEffectiveActorScale,
  computeLocked25DCropRect,
  computeOpticalShotFocusHeightFactor,
  computeOpticalShotGoal,
  computeOrbitEnclosureLayout,
  computeOrbitShotPose,
  focalLengthToFovDeg,
  getCameraModeForShot,
  Locked25DCropRect,
  Locked25DViewState,
  panLocked25DByScreenDelta,
  quantizeTimeForSteppedFps,
  resolveCharacterOutlineHex,
  resolveFull3DVisualStyle,
  shouldShowActorOutlines,
  stepSpringScalar,
  SteppedMotionMode,
  zoomLocked25DAtPoint,
} from './stageLogic';

export type RenderStyleMode = 'flat2d' | 'soft3d' | 'bing3d';
export type {CameraPresetId};

export interface StageActorSpec {
  uid: string;
  character: CharacterDef;
  actionName: string;
  x: number;
  z: number;
  seatY?: number;
  rotY: number;
  scaleMultiplier?: number;
  morphWeights: Record<string, number>;
  handLeft: HandShapeName;
  handRight: HandShapeName;
}

export interface StageEngineOptions {
  renderStyle: RenderStyleMode;
  outlineThickness: number;
  coloredLineArt: boolean;
  stepped12fps: boolean;
  isPlaying: boolean;
  playbackSpeed: number;
  autoBlink: boolean;
  groundOffsetY: number;
  shadowOpacity: number;
  activeProps: StagePropId[];
  propInstances?: StagePropInstance[];
  selectedPropUid?: string | null;
  defaultItemOverrides?: Record<string, DefaultRoomItemOverride>;
  selectedDefaultItemId?: string | null;
  roomPlateId: RoomPlateId;
  roomPovId: RoomPovId;
  bgImageUrl: string;
  bgFit: 'cover' | 'contain';
  hybridPropMode: HybridPropMode;
  manualSquish: number;
  doorsOpen: boolean;
  colorManagement: ColorManagementMode;
  cameraLensMm: CameraLensMm;
  cameraMode: StageCameraMode;
  timeOfDay?: TimeOfDaySettings;
  stageLights?: StageLightsSettings;
}

export interface PlaybackTelemetry {
  timeSec: number;
  durationSec: number;
  clipName: string;
  loadedActorCount: number;
  oneShotPhaseId?: string;
  oneShotPhaseLabel?: string;
  oneShotExpressionLabel?: string;
}

const ALL_FACE_MORPH_NAMES: readonly string[] = [
  ...MOUTH_MORPH_NAMES,
  ...EYE_MORPH_NAMES,
  ...NAOKI_EXTRA_MORPHS,
];

interface OutlinePair {
  source: THREE.Mesh;
  outline: THREE.Mesh;
}

interface LiveActor {
  uid: string;
  character: CharacterDef;
  wrapper: THREE.Group;
  modelRoot: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  clips: THREE.AnimationClip[];
  currentAction: THREE.AnimationAction | null;
  currentClipName: string;
  faceAction: THREE.AnimationAction | null;
  currentFaceClipName: string | null;
  smoothedHeadYaw: number;
  smoothedHeadPitch: number;
  steppedAccumSec: number;
  durationSec: number;
  localTime: number;
  morphMeshes: THREE.Mesh[];
  outlinePairs: OutlinePair[];
  outlineUniforms: Array<{value: number}>;
  contactShadow: THREE.Mesh;
  selectionRing: THREE.Mesh;
  footL: THREE.Object3D | null;
  footR: THREE.Object3D | null;
  hipsBone: THREE.Object3D | null;
  headBone: THREE.Object3D | null;
  browL: THREE.Object3D | null;
  browR: THREE.Object3D | null;
  earL: THREE.Object3D | null;
  earR: THREE.Object3D | null;
  blushL: THREE.Object3D | null;
  blushR: THREE.Object3D | null;
  faceRest: {
    browLPos: THREE.Vector3;
    browRPos: THREE.Vector3;
    browLRot: THREE.Euler;
    browRRot: THREE.Euler;
    earLRot: THREE.Euler;
    earRRot: THREE.Euler;
    blushLScale: THREE.Vector3;
    blushRScale: THREE.Vector3;
  };
  spec: StageActorSpec;
  blinkTimer: number;
  blinkNextAt: number;
}

interface LiveStageProp {
  uid: string;
  propId: StagePropId;
  wrapper: THREE.Group;
  contentGroup: THREE.Group;
  propMesh: THREE.Group;
  gizmoGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  stemMesh: THREE.Mesh;
  rotateHandleMesh: THREE.Mesh;
  baseRadius: number;
  tintHex: string | null;
  spec: StagePropInstance;
}

export interface Town3DExplorerState {
  x: number;
  z: number;
  isMoving: boolean;
  districtLabel: string;
  nearbyLandmark: TownLandmarkDef | null;
  nearbyStorybookHouse: TownStorybookHouseSpot | null;
  activeStorybookHouse: TownStorybookHouseSpot | null;
  activeStorybookRoofOpen: boolean;
  activeStorybookViewMode: StorybookHouseViewMode;
  activeStorybookRooms: StorybookHouseRoomZone[];
  activeStorybookRoomId: string | null;
  activeStorybookPovId: RoomPovId;
  cameraView: 'follow' | 'overview';
  activityMode: TownActivityMode;
  policeSirenOn: boolean;
  fireSirenOn: boolean;
  fireLadderSpin: boolean;
  vehicleSpeedKmh: number;
  busCameraMode: BusCameraViewMode;
  nearbyActivity: NearbyTownActivity | null;
  activeDinoAttractionId: DinoAttractionId | null;
  activeDinoAttractionLabel: string | null;
  inDinoPlayground: boolean;
}

export interface HaloStageCallbacks {
  onSelectActor: (uid: string) => void;
  onMoveActor: (uid: string, x: number, z: number) => void;
  onSelectProp?: (uid: string | null) => void;
  onTransformProp?: (uid: string, patch: StagePropTransformPatch) => void;
  onDefaultItemsChanged?: (items: DefaultRoomItemInfo[]) => void;
  onSelectDefaultItem?: (id: string | null) => void;
  onTransformDefaultItem?: (id: string, patch: DefaultRoomItemPatch) => void;
  onTelemetry: (telemetry: PlaybackTelemetry) => void;
  onLoadingState: (loading: boolean, label: string) => void;
  onError: (message: string | null) => void;
  onViewportTransform?: (crop: Locked25DCropRect) => void;
  onCameraModeChange?: (mode: StageCameraMode) => void;
  onPanoramaPovChange?: (povId: RoomPovId) => void;
  onOneShotComplete?: (id: OneShotId) => void;
  onTown3DStateChange?: (state: Town3DExplorerState) => void;
  onTown3DEnterLandmark?: (landmark: TownLandmarkDef) => void;
  onRoomPortalActivate?: (portal: RoomPortalAction) => void;
  onHaloHouseStateChange?: (roomId: RoomPlateId, cutawayView: HaloHouseCutawayView) => void;
}

// Reusable scratch math objects (zero GC in render loop)
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _bufSize = new THREE.Vector2();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _camOffsetDir = new THREE.Vector3();
const _footLPos = new THREE.Vector3();
const _footRPos = new THREE.Vector3();
const _hipsPos = new THREE.Vector3();
const _townForward = new THREE.Vector3();
const _townRight = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich warm umber-taupe contact shadow so both 2D/cel-shaded & 3D characters sit firmly grounded on floors & rugs
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    grad.addColorStop(0, 'rgba(62, 42, 28, 0.68)');
    grad.addColorStop(0.52, 'rgba(62, 42, 28, 0.36)');
    grad.addColorStop(0.82, 'rgba(62, 42, 28, 0.12)');
    grad.addColorStop(1, 'rgba(62, 42, 28, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function isColorNearBlack(c: THREE.Color | undefined): boolean {
  if (!c) return true;
  return c.r < 0.01 && c.g < 0.01 && c.b < 0.01;
}

function makeFlatCartoonMaterial(orig: THREE.Material): THREE.Material {
  if (orig instanceof THREE.MeshBasicMaterial) {
    const clone = orig.clone();
    clone.toneMapped = false;
    clone.userData.baseColorHex = clone.color.getHex();
    return clone;
  }
  const std = orig as THREE.MeshStandardMaterial;
  // Halo cat GLBs encode flat NPR color in emissiveMap + emissiveFactor with baseColorFactor = [0,0,0]
  const usesEmissiveAlbedo =
    Boolean(std.emissiveMap) || (isColorNearBlack(std.color) && !isColorNearBlack(std.emissive));

  const resolvedMap = usesEmissiveAlbedo ? (std.emissiveMap ?? std.map ?? null) : (std.map ?? null);
  const resolvedColor = usesEmissiveAlbedo
    ? std.emissive
      ? std.emissive.clone()
      : new THREE.Color(0xffffff)
    : std.color
      ? std.color.clone()
      : new THREE.Color(0xffffff);

  const flat = new THREE.MeshBasicMaterial({
    color: resolvedColor,
    map: resolvedMap,
    transparent: Boolean(std.transparent),
    opacity: typeof std.opacity === 'number' ? std.opacity : 1,
    alphaTest: typeof std.alphaTest === 'number' ? std.alphaTest : 0,
    side: std.side ?? THREE.DoubleSide,
    vertexColors: Boolean(std.vertexColors),
    depthWrite: std.depthWrite,
    toneMapped: false,
  });
  flat.userData.baseColorHex = resolvedColor.getHex();
  return flat;
}

function makeSoft3DMaterial(orig: THREE.Material): THREE.Material {
  const std = orig as THREE.MeshStandardMaterial;
  const usesEmissiveAlbedo =
    Boolean(std.emissiveMap) || (isColorNearBlack(std.color) && !isColorNearBlack(std.emissive));

  const resolvedMap = usesEmissiveAlbedo ? (std.emissiveMap ?? std.map ?? null) : (std.map ?? null);
  const resolvedColor = usesEmissiveAlbedo
    ? std.emissive
      ? std.emissive.clone()
      : new THREE.Color(0xffffff)
    : std.color
      ? std.color.clone()
      : new THREE.Color(0xffffff);

  return new THREE.MeshStandardMaterial({
    color: resolvedColor,
    map: resolvedMap,
    roughness: 0.86,
    metalness: 0.02,
    transparent: Boolean(std.transparent),
    opacity: typeof std.opacity === 'number' ? std.opacity : 1,
    alphaTest: typeof std.alphaTest === 'number' ? std.alphaTest : 0,
    side: std.side ?? THREE.DoubleSide,
    vertexColors: Boolean(std.vertexColors),
    depthWrite: std.depthWrite,
  });
}

/**
 * Generates a tileable grayscale procedural felt/knitted-plush bump map (linear NoColorSpace)
 * so Bing 3D mode characters catch soft micro-tactile stop-motion fabric texture.
 */
function createBingPlushBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(S, S);
  const data = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // Fine cross-woven knitted plush pattern + deterministic gentle wool fuzz
      const wx = Math.sin((x / S) * Math.PI * 32);
      const wy = Math.sin((y / S) * Math.PI * 32);
      const diag = Math.sin(((x + y) / S) * Math.PI * 24);
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const noise = hash - Math.floor(hash) - 0.5;
      const v = Math.max(
        0,
        Math.min(255, Math.round(128 + wx * wy * 16 + diag * 8 + noise * 12)),
      );
      const i = (y * S + x) * 4;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a Bing-style silky-smooth handcrafted 3D plush/felt MeshPhysicalMaterial
 * with bold thickened colors, ultra-fine velvety feel, soft Fresnel sheen, and glossy
 * clearcoat studio catchlights on eyes & noses.
 */
function makeBingPlushMaterial(
  orig: THREE.Material,
  plushBumpTex: THREE.CanvasTexture | null,
  isFacialDecal: boolean,
): THREE.Material {
  const std = orig as THREE.MeshStandardMaterial;
  const usesEmissiveAlbedo =
    Boolean(std.emissiveMap) || (isColorNearBlack(std.color) && !isColorNearBlack(std.emissive));

  const resolvedMap = usesEmissiveAlbedo ? (std.emissiveMap ?? std.map ?? null) : (std.map ?? null);
  const resolvedColor = usesEmissiveAlbedo
    ? std.emissive
      ? std.emissive.clone()
      : new THREE.Color(0xffffff)
    : std.color
      ? std.color.clone()
      : new THREE.Color(0xffffff);

  // Harmonize into Bing's warm soft matte storybook palette
  const hsl = {h: 0, s: 0, l: 0};
  resolvedColor.getHSL(hsl);

  if (isFacialDecal) {
    const decalColor = resolvedColor.clone();
    decalColor.setHSL(hsl.h, Math.min(1, hsl.s * 0.98), Math.max(0.03, hsl.l * 0.92));
    return new THREE.MeshPhysicalMaterial({
      color: decalColor,
      map: resolvedMap,
      roughness: 0.18,
      metalness: 0.0,
      clearcoat: 0.78,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.42,
      transparent: Boolean(std.transparent),
      opacity: typeof std.opacity === 'number' ? std.opacity : 1,
      alphaTest: typeof std.alphaTest === 'number' ? std.alphaTest : 0,
      side: std.side ?? THREE.DoubleSide,
      vertexColors: Boolean(std.vertexColors),
      depthWrite: std.depthWrite,
    });
  }

  const luma =
    resolvedColor.r * 0.299 + resolvedColor.g * 0.587 + resolvedColor.b * 0.114;
  const plushColor = resolvedColor.clone();
  if (luma > 0.78 && hsl.s < 0.14) {
    // Grounded warm-ivory plush white so cheeks, chest ruff & tail sculpt with soft 3D shadow depth (zero whiteout!)
    plushColor.setHSL(hsl.h, Math.min(1, hsl.s * 1.05), Math.min(0.68, hsl.l * 0.68));
  } else {
    // Rich, deep Hop Hop-style saturated plush colors (vivid chroma at comfortable mid-value!)
    const nextSat = hsl.s < 0.06 ? hsl.s : Math.min(1, hsl.s * 1.38 + 0.12);
    const nextLit = Math.min(0.62, Math.max(0.14, hsl.l * 0.80));
    plushColor.setHSL(hsl.h, nextSat, nextLit);
  }

  const sheenColor = plushColor.clone().lerp(new THREE.Color(0xfff6ea), 0.30);
  return new THREE.MeshPhysicalMaterial({
    color: plushColor,
    map: resolvedMap,
    roughness: 0.58,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
    sheen: 0.28,
    sheenRoughness: 0.60,
    sheenColor,
    bumpMap: plushBumpTex,
    bumpScale: plushBumpTex ? 0.0085 : 0,
    envMapIntensity: 0.16,
    transparent: Boolean(std.transparent),
    opacity: typeof std.opacity === 'number' ? std.opacity : 1,
    alphaTest: typeof std.alphaTest === 'number' ? std.alphaTest : 0,
    side: std.side ?? THREE.DoubleSide,
    vertexColors: Boolean(std.vertexColors),
    depthWrite: std.depthWrite,
  });
}

function attachSmoothActorOutlineNormals(geo: THREE.BufferGeometry): void {
  if (geo.attributes.aOutlineNormal) return;
  const pos = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos || pos.count === 0 || pos.count > 28000) return;
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  const nAttr = geo.attributes.normal as THREE.BufferAttribute;
  const accum = new Map<string, [number, number, number]>();

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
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
    const key = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
    const sum = accum.get(key)!;
    const len = Math.hypot(sum[0], sum[1], sum[2]) || 1;
    outNormals[i * 3] = sum[0] / len;
    outNormals[i * 3 + 1] = sum[1] / len;
    outNormals[i * 3 + 2] = sum[2] / len;
  }
  geo.setAttribute('aOutlineNormal', new THREE.BufferAttribute(outNormals, 3));
}

function createOutlineMaterial(
  thicknessUniform: {value: number},
  inkColorHex = 0x3a2419,
): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({
    color: 0x000000,
    emissive: inkColorHex,
    emissiveIntensity: 1.0,
    side: THREE.BackSide,
    toneMapped: false,
    fog: false,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOutlineWidth = thicknessUniform;
    shader.vertexShader =
      'attribute vec3 aOutlineNormal;\nuniform float uOutlineWidth;\n' +
      shader.vertexShader.replace(
        '#include <morphtarget_vertex>',
        `#include <morphtarget_vertex>
         vec3 smoothOutDir = length( aOutlineNormal ) > 0.001 ? normalize( aOutlineNormal ) : normalize( objectNormal );
         transformed += smoothOutDir * uOutlineWidth;`,
      );
  };
  mat.customProgramCacheKey = () => 'halo-ink-outline-v2-smooth';
  return mat;
}

export class HaloStageEngine {
  private container: HTMLElement;
  private callbacks: HaloStageCallbacks;
  private isSoftwareGl: boolean;
  private softwareGlDirtyFrames = 3;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private bokehPass: BokehPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private stageRoot: THREE.Group;
  private hybridRoot: THREE.Group;
  private propsRoot: THREE.Group;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private lampLight: THREE.PointLight;
  private customStageLights: THREE.PointLight[] = [];

  private gltfLoader: GLTFLoader;
  private dracoLoader: DRACOLoader;
  private textureLoader: THREE.TextureLoader;
  private shadowTexture: THREE.CanvasTexture;
  private envTexture: THREE.Texture | null = null;

  private modelCache = new Map<string, Promise<GLTF>>();
  private bgTextureCache = new Map<
    string,
    {tex: THREE.Texture; aspect: number; harmony: PlateColorHarmony | null}
  >();
  private floorTextureCache = new Map<RoomPlateId, THREE.CanvasTexture>();
  private wallTextureCache = new Map<RoomPlateId, THREE.CanvasTexture>();
  private activeBgTexture: THREE.Texture | null = null;
  private activeBgAspect = 16 / 9;
  private activePlateHarmony: PlateColorHarmony | null = null;
  private sharedCatClipsPromise: Promise<THREE.AnimationClip[]> | null = null;
  private sharedNaokiClipsPromise: Promise<THREE.AnimationClip[]> | null = null;
  private sharedFaceClipsPromise: Promise<THREE.AnimationClip[]> | null = null;
  private activeDirectorFrame: StoryDirectorFrame | null = null;
  private directorIsPlaying = false;
  private liveActors = new Map<string, LiveActor>();
  private liveProps = new Map<string, LiveStageProp>();
  private selectedPropUid: string | null = null;
  private stagePropUniforms: StagePropRenderUniforms = createDefaultStagePropUniforms();
  private hybridSets = new Map<string, HybridPropHandle>();
  private activeHybridSet: HybridPropHandle | null = null;
  private orbitBackdropPlane: THREE.Mesh;
  private orbitFloorPlane: THREE.Mesh;
  private orbitEnclosureGroup: THREE.Group;
  private orbitBackExtension: THREE.Mesh;
  private orbitLeftWall: THREE.Mesh;
  private orbitRightWall: THREE.Mesh;
  private orbitLeftCornerLine: THREE.Mesh;
  private orbitRightCornerLine: THREE.Mesh;
  private orbitCeilingMesh: THREE.Mesh;
  private orbitCeilingLamp: THREE.Group;
  private panorama360Group: THREE.Group;
  private panoramaWalls: Record<SeamlessWallId, THREE.Mesh>;
  private panoramaCornerLines: THREE.Mesh[] = [];
  private panoramaCornerPillars: THREE.Mesh[] = [];
  private panoramaBaseboardTrims: THREE.Mesh[] = [];
  private panoramaFloorMesh: THREE.Mesh;
  private panoramaCeilingMesh: THREE.Mesh;
  private panoramaOutdoorCylinder: THREE.Mesh;
  private panoramaOutdoorGround: THREE.Mesh;
  private panoramaRoomWallsCache = new Map<
    RoomPlateId,
    Promise<Record<SeamlessWallId, THREE.CanvasTexture>>
  >();
  private panoramaOutdoorTexCache = new Map<RoomPlateId, Promise<THREE.CanvasTexture>>();
  private panoramaIndoorFloorTexCache = new Map<RoomPlateId, THREE.CanvasTexture>();
  private panoramaOutdoorGroundTexCache = new Map<RoomPlateId, THREE.CanvasTexture>();
  private panoramaLoadToken = 0;
  private panoramaGlideActive = false;
  private panoramaGlideAzimuth = 0;
  private panoramaGlideTargetAzimuth = 0;
  private panoramaGlideRadius = 3.85;
  private panoramaGlideTargetY = 0.65;
  private panoramaGlideCameraY = 0.88;
  private panoramaLastReportedPov: RoomPovId = 'front';
  private full3dRooms = new Map<RoomPlateId, Full3DRoomHandle>();
  private activeFull3DRoomId: RoomPlateId | null = null;
  private haloHouse: Full3DHaloHouseHandle | null = null;
  private isHaloHouseActive = false;
  private haloHouseCutawayView: HaloHouseCutawayView = 'interior';
  private haloHouseWalkState: HaloHouseWalkState = createInitialHaloHouseWalkState('living_stairs');
  private haloHouseClickTarget: {x: number; z: number} | null = null;
  private haloHouseSavedActorPos = new Map<string, {x: number; z: number; rotY: number}>();
  private haloHouseCamGlide: {
    target: THREE.Vector3;
    position: THREE.Vector3;
    fov: number;
  } | null = null;
  private town3dWorld: Full3DTownWorldHandle | null = null;
  private bingPlushBumpTex: THREE.CanvasTexture | null = null;
  private townColliders: TownColliderBox[] = getTownColliders();
  private townWalkState: TownWalkState = {
    x: TOWN3D_SPAWN.x,
    z: TOWN3D_SPAWN.z,
    yaw: TOWN3D_SPAWN.yaw,
    vx: 0,
    vz: 0,
    speed: 0,
    walkCycle: 0,
    isMoving: false,
  };
  private townKeysDown = new Set<string>();
  private townVirtualInput = {x: 0, z: 0, sprint: false};
  private townClickTarget: {x: number; z: number} | null = null;
  private townSavedActorPos = new Map<string, {x: number; z: number; rotY: number}>();
  private townHasSpawnedOnce = false;
  private townCameraView: 'follow' | 'overview' = 'follow';
  private townElapsedSec = 0;
  private lastTownHudEmitMs = 0;
  private lastTownNearbyId: string | null = null;
  private townGlbLoaded = new Set<string>();
  private townGlbQueue: string[] = [];
  private townGlbLoading: string | null = null;
  private activeStorybookHouseId: string | null = null;
  private activeStorybookViewMode: StorybookHouseViewMode = 'interior';
  private activeStorybookRoomId: string | null = null;
  private activeStorybookPovId: RoomPovId = 'front';
  private lastTownStoryNearbyId: string | null = null;
  private lastTownStoryRoomId: string | null = null;
  private townAudio = new Town3DAudioEngine();
  private townActivityMode: TownActivityMode = 'walk';
  private townPoliceCarState: PoliceCarState = createInitialPoliceCarState();
  private townPoliceSirenOn = false;
  private townFireTruckState: FireTruckState = createInitialFireTruckState();
  private townFireSirenOn = false;
  private townFireLadderSpin = true;
  private townBusCameraMode: BusCameraViewMode = 'chase';
  private activeDinoAttractionId: DinoAttractionId | null = null;
  private dinoPlayElapsedSec = 0;
  private lastTownActivityKey = '';
  private yogaBallProp: YogaBallPropHandle;
  private swivelChairProp: SwivelChairPropHandle;

  // Hybrid 2.5D spring states (cushion squish & hinged doors)
  private sofaSquish = 0;
  private sofaSquishVel = 0;
  private doorOpenVal = 0;
  private doorOpenVel = 0;

  // Locked 2.5D optical zoom & pan state (keeps 2D plate, 3D props, and characters welded together)
  private view25d: Locked25DViewState = {zoom: 1, offsetNormX: 0, offsetNormY: 0};
  private view25dGoal: Locked25DViewState | null = null;
  private activePointers = new Map<number, {x: number; y: number}>();
  private lastPinchDist = 0;
  private lastPinchMid = {x: 0, y: 0};
  private isPanning25d = false;
  private lastPanClient = {x: 0, y: 0};

  private selectedActorUid = '';
  private options: StageEngineOptions;
  private destroyed = false;
  private frameId = 0;
  private lastTickMs = 0;
  private lastTelemetryMs = 0;

  // Camera transition state
  private camTransitionActive = false;

  // Deterministic 1-shot choreography state (e.g., stairs -> sofa with expressions)
  private activeOneShot: OneShotId | null = null;
  private oneShotTime = 0;
  private oneShotLastFrame: OneShotFrameState | null = null;
  private oneShotImpactFired = false;
  private oneShotFiredImpacts = new Set<string>();
  private oneShotControlledUids = new Set<string>();
  private oneShotCameraTracking = true;

  // Deterministic offline frame-by-frame capture state (for FFmpeg MP4 export)
  private offlineCaptureActive = false;
  private offlineRenderSize: {width: number; height: number} | null = null;
  private offlineSteppedRate = 12;
  private offlineSavedState: {
    pixelRatio: number;
    stepped12fps: boolean;
    isPlaying: boolean;
    activeOneShot: OneShotId | null;
    oneShotTime: number;
    hiddenPropGizmos: THREE.Group[];
    hiddenActorRings: THREE.Object3D[];
    directorFrame: StoryDirectorFrame | null;
    directorIsPlaying: boolean;
  } | null = null;

  // Pointer drag state for moving actors, catalog props, and default room furniture directly on floor
  private selectedDefaultItemId: string | null = null;
  private draggingUid: string | null = null;
  private draggingPropUid: string | null = null;
  private rotatingPropUid: string | null = null;
  private draggingDefaultItemId: string | null = null;
  private rotatingDefaultItemId: string | null = null;
  private propDragMoved = false;
  private defaultItemDragMoved = false;
  private dragOffsetX = 0;
  private dragOffsetZ = 0;
  private pointerDownClient = {x: 0, y: 0};

  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    initialOptions: StageEngineOptions,
    callbacks: HaloStageCallbacks,
  ) {
    this.container = container;
    this.options = {...initialOptions};
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    // Flattering telephoto lens (50mm / 85mm / 150mm) with dolly-compensated distance
    const initialFov = focalLengthToFovDeg(this.options.cameraLensMm);
    const lensScale = this.options.cameraLensMm / 50;
    this.camera = new THREE.PerspectiveCamera(initialFov, width / height, 0.15, 140);
    this.camera.position.set(0, 0.72 + 0.83 * lensScale, 8.8 * lensScale);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyColorManagement(this.options.colorManagement);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.setAttribute('data-testid', 'halo-stage-canvas');
    container.appendChild(this.renderer.domElement);

    // Procedural Studio Environment (for Soft 3D mode & props)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // Direct single-pass rendering keeps colors razor-sharp, vibrant, and identical across hardware GPUs & software WebGL
    // (avoids double-gamma OutputPass / UnrealBloomPass whiteout on bright white rooms like Kamar Mandi).
    this.composer = null;
    this.bloomPass = null;
    this.bokehPass = null;

    // Dynamic Time-of-Day 3-point + practical lamp lighting (adapts for Pagi / Siang / Sore / Malam)
    this.hemiLight = new THREE.HemisphereLight(0xfff5e8, 0xc9b8a8, 1.15);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 1.4);
    this.keyLight.position.set(3.2, 5.4, 4.2);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 36;
    this.keyLight.shadow.camera.left = -10;
    this.keyLight.shadow.camera.right = 10;
    this.keyLight.shadow.camera.top = 10;
    this.keyLight.shadow.camera.bottom = -10;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xd9e8ff, 0.55);
    this.rimLight.position.set(-3.5, 3.0, -3.5);
    this.scene.add(this.rimLight);

    this.lampLight = new THREE.PointLight(0xffba64, 0, 14, 1.35);
    this.lampLight.position.set(0.15, 2.75, 1.55);
    this.scene.add(this.lampLight);

    for (let i = 0; i < MAX_STAGE_LIGHTS; i++) {
      const customLight = new THREE.PointLight(0xffd084, 0, 14, 1.35);
      this.scene.add(customLight);
      this.customStageLights.push(customLight);
    }

    this.applyTimeOfDayLighting();
    this.applyCustomStageLights();

    this.stageRoot = new THREE.Group();
    this.stageRoot.position.y = this.options.groundOffsetY;
    this.scene.add(this.stageRoot);

    this.hybridRoot = new THREE.Group();
    this.stageRoot.add(this.hybridRoot);

    this.propsRoot = new THREE.Group();
    this.stageRoot.add(this.propsRoot);

    // 3D "Image as Planes" backdrop wall — FrontSide so orbiting behind characters never blocks camera view
    const backdropGeo = new THREE.PlaneGeometry(1, 1);
    const backdropMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    this.orbitBackdropPlane = new THREE.Mesh(backdropGeo, backdropMat);
    this.orbitBackdropPlane.visible = false;
    this.scene.add(this.orbitBackdropPlane);

    // Seamless 3D room wall / outdoor panorama enclosure around the backdrop plate
    // Prevents background cutoff ("bablas") in 3/4 shots and when zooming out in Orbit 3D
    this.orbitEnclosureGroup = new THREE.Group();
    this.orbitEnclosureGroup.visible = false;
    this.scene.add(this.orbitEnclosureGroup);

    const scalePlaneUv = (geo: THREE.PlaneGeometry, scaleU: number, scaleV = 1) => {
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * scaleU, uv.getY(i) * scaleV);
      }
      uv.needsUpdate = true;
    };

    const backExtGeo = new THREE.PlaneGeometry(1, 1);
    scalePlaneUv(backExtGeo, 3.2, 1);
    const backExtMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    this.orbitBackExtension = new THREE.Mesh(backExtGeo, backExtMat);
    this.orbitEnclosureGroup.add(this.orbitBackExtension);

    const sideWallGeo = new THREE.PlaneGeometry(1, 1);
    scalePlaneUv(sideWallGeo, 1.8, 1);
    const leftWallMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    const rightWallMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    this.orbitLeftWall = new THREE.Mesh(sideWallGeo, leftWallMat);
    this.orbitRightWall = new THREE.Mesh(sideWallGeo, rightWallMat);
    this.orbitEnclosureGroup.add(this.orbitLeftWall, this.orbitRightWall);

    // Subtle Bluey-style corner crease accents where indoor side walls meet the painted back wall
    const cornerLineGeo = new THREE.PlaneGeometry(1, 1);
    const cornerLineMat = new THREE.MeshBasicMaterial({
      color: 0x7c4b34,
      transparent: true,
      opacity: 0.24,
      side: THREE.FrontSide,
      toneMapped: false,
      depthWrite: false,
    });
    this.orbitLeftCornerLine = new THREE.Mesh(cornerLineGeo, cornerLineMat);
    this.orbitRightCornerLine = new THREE.Mesh(cornerLineGeo, cornerLineMat);
    this.orbitEnclosureGroup.add(this.orbitLeftCornerLine, this.orbitRightCornerLine);

    // Warm Bluey-style cream ceiling + circular flush-mount lamp (FrontSide pointing DOWN so Top-Down auto-culls it!)
    const ceilingGeo = new THREE.PlaneGeometry(1, 1);
    ceilingGeo.rotateX(Math.PI / 2);
    const ceilingMat = new THREE.MeshBasicMaterial({
      color: 0xfef5df,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    this.orbitCeilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
    this.orbitCeilingMesh.visible = false;
    this.orbitEnclosureGroup.add(this.orbitCeilingMesh);

    this.orbitCeilingLamp = new THREE.Group();
    this.orbitCeilingLamp.visible = false;
    const lampRing = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.22, 24),
      new THREE.MeshBasicMaterial({color: 0xc97b52, side: THREE.FrontSide, toneMapped: false}),
    );
    lampRing.rotation.x = Math.PI / 2;
    const lampBulb = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 24),
      new THREE.MeshBasicMaterial({color: 0xfff8e2, side: THREE.FrontSide, toneMapped: false}),
    );
    lampBulb.rotation.x = Math.PI / 2;
    lampBulb.position.y = -0.004;
    this.orbitCeilingLamp.add(lampRing, lampBulb);
    this.orbitEnclosureGroup.add(this.orbitCeilingLamp);

    // Warm room-matched patterned floor plane shown in Orbit 3D / High-Angle / Top-Down shots
    const floorGeo = new THREE.PlaneGeometry(56, 56);
    scalePlaneUv(floorGeo, 56 / 36, 56 / 36);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });
    this.orbitFloorPlane = new THREE.Mesh(floorGeo, floorMat);
    this.orbitFloorPlane.position.y = -0.025;
    this.orbitFloorPlane.visible = false;
    this.stageRoot.add(this.orbitFloorPlane);

    // Seamless 360° Continuous Room Mode ("Ruang 360°") — 4 connected inward-facing FrontSide walls
    // plus outdoor 360° wraparound cylinder for exterior locations. Kept separate from old orbit3d!
    this.panorama360Group = new THREE.Group();
    this.panorama360Group.name = 'panorama360_room_group';
    this.panorama360Group.visible = false;
    this.scene.add(this.panorama360Group);

    const panoWallGeo = new THREE.PlaneGeometry(1, 1);
    const makePanoWall = (name: string) => {
      const m = new THREE.Mesh(
        panoWallGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          side: THREE.FrontSide,
          toneMapped: false,
        }),
      );
      m.name = name;
      this.panorama360Group.add(m);
      return m;
    };
    this.panoramaWalls = {
      north: makePanoWall('pano360_wall_north'),
      east: makePanoWall('pano360_wall_east'),
      south: makePanoWall('pano360_wall_south'),
      west: makePanoWall('pano360_wall_west'),
    };

    // Subtle hand-inked architectural corner crease lines at all four 90° room corners
    const panoCornerGeo = new THREE.PlaneGeometry(1, 1);
    const panoCornerMat = new THREE.MeshBasicMaterial({
      color: 0x86573b,
      transparent: true,
      opacity: 0.2,
      side: THREE.FrontSide,
      toneMapped: false,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const line = new THREE.Mesh(panoCornerGeo, panoCornerMat);
      line.name = `pano360_corner_${i}`;
      this.panoramaCornerLines.push(line);
      this.panorama360Group.add(line);
    }

    // Real 3D pastel architectural corner pilasters & wraparound baseboard skirting
    // for non-dedicated indoor rooms so all 4 walls feel framed like one cohesive built room
    const panoPillarGeo = new THREE.BoxGeometry(1, 1, 1);
    const panoPillarMat = new THREE.MeshBasicMaterial({
      color: 0xf7efe2,
      toneMapped: false,
    });
    for (let i = 0; i < 4; i++) {
      const pillar = new THREE.Mesh(panoPillarGeo, panoPillarMat);
      pillar.name = `pano360_pillar_${i}`;
      pillar.visible = false;
      this.panoramaCornerPillars.push(pillar);
      this.panorama360Group.add(pillar);
    }

    const panoSkirtGeo = new THREE.BoxGeometry(1, 1, 1);
    const panoSkirtMat = new THREE.MeshBasicMaterial({
      color: 0xe6b57c,
      toneMapped: false,
    });
    for (let i = 0; i < 4; i++) {
      const skirt = new THREE.Mesh(panoSkirtGeo, panoSkirtMat);
      skirt.name = `pano360_baseboard_${i}`;
      skirt.visible = false;
      this.panoramaBaseboardTrims.push(skirt);
      this.panorama360Group.add(skirt);
    }

    const panoFloorGeo = new THREE.PlaneGeometry(1, 1);
    panoFloorGeo.rotateX(-Math.PI / 2);
    this.panoramaFloorMesh = new THREE.Mesh(
      panoFloorGeo,
      new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false}),
    );
    this.panoramaFloorMesh.name = 'pano360_floor';
    this.panorama360Group.add(this.panoramaFloorMesh);

    const panoCeilGeo = new THREE.PlaneGeometry(1, 1);
    panoCeilGeo.rotateX(Math.PI / 2);
    this.panoramaCeilingMesh = new THREE.Mesh(
      panoCeilGeo,
      new THREE.MeshBasicMaterial({color: 0xfef5df, side: THREE.FrontSide, toneMapped: false}),
    );
    this.panoramaCeilingMesh.name = 'pano360_ceiling';
    this.panorama360Group.add(this.panoramaCeilingMesh);

    // Outdoor 360° open-sky wraparound panoramic cylinder + radial ground disc.
    // Scale X by -1 so face normals point inward AND horizontal UVs run left-to-right (never mirrored signs!).
    const outdoorCylGeo = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true);
    outdoorCylGeo.scale(-1, 1, 1);
    this.panoramaOutdoorCylinder = new THREE.Mesh(
      outdoorCylGeo,
      new THREE.MeshBasicMaterial({color: 0xffffff, side: THREE.FrontSide, toneMapped: false}),
    );
    this.panoramaOutdoorCylinder.name = 'pano360_outdoor_cylinder';
    this.panoramaOutdoorCylinder.visible = false;
    this.panorama360Group.add(this.panoramaOutdoorCylinder);

    const outdoorGroundGeo = new THREE.CircleGeometry(1, 64);
    outdoorGroundGeo.rotateX(-Math.PI / 2);
    this.panoramaOutdoorGround = new THREE.Mesh(
      outdoorGroundGeo,
      new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false}),
    );
    this.panoramaOutdoorGround.name = 'pano360_outdoor_ground';
    this.panoramaOutdoorGround.visible = false;
    this.panorama360Group.add(this.panoramaOutdoorGround);

    // Reusable giant 3D mint-green Yoga Ball + comic impact burst for multi-cut chase sequences
    this.yogaBallProp = buildGiantYogaBallProp();
    this.stageRoot.add(this.yogaBallProp.root);

    // Reusable pastel sage-green Bluey swivel desk chair for the 'bed_toss' bedroom scene
    this.swivelChairProp = buildSwivelChairProp();
    this.stageRoot.add(this.swivelChairProp.root);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.72, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.1 * lensScale;
    this.controls.maxDistance = 18.5 * lensScale;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2 + 0.18;
    this.controls.minAzimuthAngle = -Math.PI * 0.44;
    this.controls.maxAzimuthAngle = Math.PI * 0.44;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.controls.enabled = this.isFreeOrbitMode();
    this.controls.addEventListener('start', () => {
      this.camTransitionActive = false;
      this.panoramaGlideActive = false;
      this.haloHouseCamGlide = null;
      this.markSoftwareGlDirty(2);
    });
    this.controls.addEventListener('change', () => {
      this.markSoftwareGlDirty(2);
    });
    this.controls.update();

    this.shadowTexture = createSoftShadowTexture();
    this.textureLoader = new THREE.TextureLoader();
    this.textureLoader.setCrossOrigin('anonymous');

    // GLTF + local Draco decoder served from /draco/
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('/draco/');
    this.dracoLoader.preload();

    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    // Context lost & unified pointer / wheel / touch-pinch listeners
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, {passive: false});
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('keydown', this.handleTownKeyDown);
    window.addEventListener('keyup', this.handleTownKeyUp);
    window.addEventListener('blur', this.handleTownWindowBlur);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.selectedDefaultItemId = this.options.selectedDefaultItemId ?? null;
    this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
    this.loadBgTextureForProjection(this.options.bgImageUrl);
    this.selectedPropUid = this.options.selectedPropUid ?? null;
    this.syncPropInstances(
      this.options.propInstances ?? createPropInstancesFromIds(this.options.activeProps),
    );
    this.applyLocked25DView();
    this.lastTickMs = performance.now();
    this.scheduleNextTick();
  }

  private applyColorManagement(mode: ColorManagementMode) {
    if (this.options.renderStyle === 'bing3d') {
      // Balanced Linear tone mapping preserves rich Hop Hop color saturation at comfortable, non-glaring exposure
      this.renderer.toneMapping = THREE.LinearToneMapping;
      this.renderer.toneMappingExposure = 0.94;
      return;
    }
    if (mode === 'standard') {
      // Blender "Standard" View Transform — preserves pastel 2D illustration saturation
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.toneMappingExposure = 1.0;
    } else {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;
    }
  }

  private markSoftwareGlDirty(frames = 2) {
    if (this.isSoftwareGl) {
      this.softwareGlDirtyFrames = Math.max(this.softwareGlDirtyFrames, frames);
    }
  }

  private renderFrame() {
    this.renderer.render(this.scene, this.camera);
  }

  private syncHybridRootVisibility(hideForOneShot = false) {
    this.hybridRoot.visible =
      this.options.hybridPropMode !== 'off' &&
      !hideForOneShot &&
      this.options.cameraMode !== 'full3d' &&
      this.options.cameraMode !== 'town3d';
  }

  private isContinuous360Mode(mode: StageCameraMode = this.options.cameraMode): boolean {
    return mode === 'panorama360' || mode === 'full3d';
  }

  private isFreeOrbitMode(): boolean {
    return (
      this.options.cameraMode === 'orbit3d' ||
      this.options.cameraMode === 'town3d' ||
      this.isContinuous360Mode()
    );
  }

  private applyOrbitControlsBoundsForMode(mode: StageCameraMode) {
    if (mode === 'town3d') {
      const activeSpot = this.getActiveStorybookHouseSpot();
      if (activeSpot && this.town3dWorld) {
        const bounds = this.town3dWorld.getStorybookHouseInteriorBounds(activeSpot.id);
        const activeRoom =
          bounds.rooms.find((r) => r.id === this.activeStorybookRoomId) ??
          findStorybookRoomAt(bounds.rooms, this.townWalkState.x, this.townWalkState.z);
        const preset = computeStorybookHouseCameraPreset({
          spot: activeSpot,
          bounds,
          activeRoom,
          playerX: this.townWalkState.x,
          playerZ: this.townWalkState.z,
          viewMode: this.activeStorybookViewMode,
          azimuthRad: getPanoramaAzimuthForPov(this.activeStorybookPovId),
          floorWorldY: this.options.groundOffsetY,
        });
        this.controls.enabled = true;
        this.controls.enablePan = this.activeStorybookViewMode !== 'interior';
        this.controls.minAzimuthAngle = -Infinity;
        this.controls.maxAzimuthAngle = Infinity;
        this.controls.minPolarAngle = preset.minPolarAngle;
        this.controls.maxPolarAngle = preset.maxPolarAngle;
        this.controls.minDistance = preset.minDistance;
        this.controls.maxDistance = preset.maxDistance;
        return;
      }
      this.controls.enabled = true;
      this.controls.enablePan = false;
      this.controls.minAzimuthAngle = -Infinity;
      this.controls.maxAzimuthAngle = Infinity;
      this.controls.minPolarAngle = 0.24;
      this.controls.maxPolarAngle = Math.PI * 0.555;
      this.controls.minDistance = 4.8;
      this.controls.maxDistance = 74;
      return;
    }

    if (mode === 'full3d') {
      if (this.isHaloHouseActive) {
        const floorWorldY = this.options.groundOffsetY - 0.025;
        const preset = getHaloHouseCameraPreset(
          this.options.roomPlateId,
          this.haloHouseCutawayView,
          floorWorldY,
        );
        this.controls.enabled = true;
        this.controls.enablePan = this.haloHouseCutawayView !== 'interior';
        this.controls.minAzimuthAngle = -Infinity;
        this.controls.maxAzimuthAngle = Infinity;
        this.controls.minPolarAngle = preset.minPolarAngle;
        this.controls.maxPolarAngle = preset.maxPolarAngle;
        this.controls.minDistance = preset.minDistance;
        this.controls.maxDistance = preset.maxDistance;
        return;
      }
      const bounds = computeFull3DRoomBounds(
        this.options.roomPlateId,
        this.options.groundOffsetY - 0.025,
      );
      this.controls.enabled = true;
      this.controls.enablePan = false;
      this.controls.minAzimuthAngle = -Infinity;
      this.controls.maxAzimuthAngle = Infinity;
      this.controls.minPolarAngle = 0.36;
      this.controls.maxPolarAngle = Math.PI * 0.56;
      this.controls.minDistance = bounds.minDistance;
      this.controls.maxDistance = bounds.maxDistance;
      return;
    }

    if (mode === 'panorama360') {
      const geom = computeSeamless360RoomGeometry(this.options.groundOffsetY - 0.025);
      this.controls.enabled = true;
      this.controls.enablePan = false;
      this.controls.minAzimuthAngle = -Infinity;
      this.controls.maxAzimuthAngle = Infinity;
      this.controls.minPolarAngle = 0.42;
      this.controls.maxPolarAngle = Math.PI * 0.56;
      this.controls.minDistance = geom.minDistance;
      this.controls.maxDistance = geom.maxDistance;
      return;
    }

    const lensScale = this.options.cameraLensMm / 50;
    this.controls.enabled = mode === 'orbit3d';
    this.controls.enablePan = true;
    this.controls.minAzimuthAngle = -Math.PI * 0.44;
    this.controls.maxAzimuthAngle = Math.PI * 0.44;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2 + 0.18;
    this.controls.minDistance = 2.1 * lensScale;
    this.controls.maxDistance = 18.5 * lensScale;
  }

  private syncHybridRoom(roomId: RoomPlateId, povId: RoomPovId) {
    // In Ruang 360° / Full 3D, keep persistent world anchor
    const effectivePov: RoomPovId = this.isContinuous360Mode() ? 'front' : povId;
    const key = `${roomId}:${effectivePov}`;
    for (const [id, handle] of this.hybridSets.entries()) {
      handle.root.visible = false;
      if (id === key) {
        this.activeHybridSet = handle;
      }
    }

    let handle = this.hybridSets.get(key);
    if (!handle) {
      handle = buildHybridRoomSet(roomId, effectivePov);
      this.hybridSets.set(key, handle);
      this.hybridRoot.add(handle.root);
    }
    this.activeHybridSet = handle;
    this.syncHybridRootVisibility(Boolean(this.activeOneShot && this.oneShotLastFrame?.hideRoomProps));
    handle.setRenderMode(
      this.options.hybridPropMode,
      this.activeBgTexture,
      this.options.outlineThickness,
      this.options.renderStyle === 'flat2d',
    );
    handle.setPlateHarmony(this.activePlateHarmony);
    // Keep orbit3d-only floating wall stairs hidden in Ruang 360° (walls are at ±4.8m, not -2.06m)
    handle.setCameraMode(this.options.cameraMode === 'orbit3d');
    handle.applyItemOverrides(this.options.defaultItemOverrides);
    handle.setSelectedItemId(this.activeOneShot ? null : this.selectedDefaultItemId);
    this.callbacks.onDefaultItemsChanged?.(handle.editableItems);
    this.updateHybridProjectionUniforms();
  }

  private loadBgTextureForProjection(url: string) {
    if (!url) return;
    const cached = this.bgTextureCache.get(url);
    if (cached) {
      this.activeBgTexture = cached.tex;
      this.activeBgAspect = cached.aspect;
      this.activePlateHarmony = cached.harmony;
      this.syncOrbitBackdropPlane();
      this.activeHybridSet?.setRenderMode(
        this.options.hybridPropMode,
        this.activeBgTexture,
        this.options.outlineThickness,
        this.options.renderStyle === 'flat2d',
      );
      this.activeHybridSet?.setPlateHarmony(this.activePlateHarmony);
      this.syncStagePropUniforms();
      this.updateHybridProjectionUniforms();
      return;
    }

    this.textureLoader.load(
      url,
      (tex) => {
        if (this.destroyed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        const img = tex.image as {width?: number; height?: number} | undefined;
        const aspect = img && img.width && img.height ? img.width / img.height : 16 / 9;
        const harmony = samplePlateColorHarmonyFromImage(tex.image as CanvasImageSource | undefined);
        this.bgTextureCache.set(url, {tex, aspect, harmony});
        if (this.options.bgImageUrl === url) {
          this.activeBgTexture = tex;
          this.activeBgAspect = aspect;
          this.activePlateHarmony = harmony;
          this.syncOrbitBackdropPlane();
          this.activeHybridSet?.setRenderMode(
            this.options.hybridPropMode,
            this.activeBgTexture,
            this.options.outlineThickness,
            this.options.renderStyle === 'flat2d',
          );
          this.activeHybridSet?.setPlateHarmony(this.activePlateHarmony);
          this.syncStagePropUniforms();
          this.updateHybridProjectionUniforms();
          this.renderer.render(this.scene, this.camera);
        }
      },
      undefined,
      () => {
        // Ignore cross-origin load errors gracefully; Hero 3D mode still works offline
      },
    );
  }

  private applyTimeOfDayTintToFlatMaterial(
    matOrArray: THREE.Material | THREE.Material[] | undefined,
    tintHex?: number,
  ) {
    if (!matOrArray) return;
    const resolvedTintHex =
      typeof tintHex === 'number'
        ? tintHex
        : computeTimeOfDayEffect(
            this.options.timeOfDay ?? DEFAULT_TIME_OF_DAY_SETTINGS,
            isOutdoorRoom(this.options.roomPlateId),
          ).threeLights.flatCharacterTintHex;
    const tintColor = new THREE.Color(resolvedTintHex);
    const list = Array.isArray(matOrArray) ? matOrArray : [matOrArray];
    for (const m of list) {
      if (m instanceof THREE.MeshBasicMaterial) {
        const baseHex =
          typeof m.userData.baseColorHex === 'number' ? m.userData.baseColorHex : 0xffffff;
        m.color.setHex(baseHex).multiply(tintColor);
      }
    }
  }

  private applyTimeOfDayLighting() {
    const isTown3D = this.options.cameraMode === 'town3d';
    const tod = computeTimeOfDayEffect(
      this.options.timeOfDay ?? DEFAULT_TIME_OF_DAY_SETTINGS,
      isTown3D || isOutdoorRoom(this.options.roomPlateId),
    );
    const L = tod.threeLights;
    const isBing3D = this.options.renderStyle === 'bing3d';
    // In bright daytime Town 3D, soften character light slightly so white fur shows crisp shading instead of blowing out
    const townDayScale = isTown3D && (tod.id === 'morning' || tod.id === 'noon') ? 0.86 : 1.0;

    const isOutdoor = isTown3D || isOutdoorRoom(this.options.roomPlateId);
    const sunProfile = computeSunLightingProfile(tod.id, isOutdoor);

    this.hemiLight.color.setHex(
      isBing3D ? (tod.id === 'night' ? 0x7698d4 : tod.id === 'afternoon' ? 0xffe8c6 : 0xeaf8ff) : L.hemiSkyHex,
    );
    this.hemiLight.groundColor.setHex(
      isBing3D ? (tod.id === 'night' ? 0x423a58 : isOutdoor ? 0x8cd858 : 0xd2c4aa) : L.hemiGroundHex,
    );
    this.hemiLight.intensity = L.hemiIntensity * townDayScale * (isBing3D ? 0.36 : 1.0);

    if (isBing3D) {
      if (tod.id === 'morning' || tod.id === 'noon') {
        this.keyLight.color.setHex(0xfffdf6);
      } else {
        this.keyLight.color.setRGB(
          sunProfile.sunTintRgb[0],
          sunProfile.sunTintRgb[1],
          sunProfile.sunTintRgb[2],
        );
      }
    } else {
      this.keyLight.color.setHex(L.keyHex);
    }
    this.keyLight.intensity = L.keyIntensity * townDayScale * (isBing3D ? 0.82 : 1.0);
    if (isBing3D) {
      const anchorX = isTown3D
        ? this.townWalkState.x
        : this.isHaloHouseActive
          ? this.haloHouseWalkState.x
          : 0;
      const anchorY = isTown3D
        ? getTownGroundHeightAt(this.townWalkState.x, this.townWalkState.z)
        : this.isHaloHouseActive
          ? this.options.groundOffsetY + this.haloHouseWalkState.y
          : this.options.groundOffsetY;
      const anchorZ = isTown3D
        ? this.townWalkState.z
        : this.isHaloHouseActive
          ? this.haloHouseWalkState.z
          : 0;
      this.keyLight.target.position.set(anchorX, anchorY + 0.8, anchorZ);
      this.keyLight.position.set(
        anchorX + sunProfile.sunDir[0] * 11.0,
        anchorY + Math.max(3.6, sunProfile.sunDir[1] * 11.5),
        anchorZ + sunProfile.sunDir[2] * 11.0,
      );
      this.keyLight.target.updateMatrixWorld();
    } else {
      this.keyLight.target.position.set(0, this.options.groundOffsetY, 0);
      this.keyLight.position.set(L.keyPos[0], L.keyPos[1], L.keyPos[2]);
      this.keyLight.target.updateMatrixWorld();
    }

    this.rimLight.color.setHex(isBing3D ? (tod.id === 'night' ? 0x9ec0ff : 0xffffff) : L.rimHex);
    this.rimLight.intensity = L.rimIntensity * townDayScale * (isBing3D ? 0.30 : 1.0);
    this.rimLight.position.set(L.rimPos[0], L.rimPos[1], L.rimPos[2]);

    this.lampLight.color.setHex(isBing3D && tod.id === 'night' ? 0xffbe68 : L.lampHex);
    this.lampLight.intensity =
      isBing3D && !isOutdoor && tod.id === 'night'
        ? Math.max(1.35, L.lampIntensity * 1.55)
        : L.lampIntensity * (isBing3D ? 1.15 : 1.0);
    if (isBing3D && this.isHaloHouseActive) {
      this.lampLight.position.set(
        this.haloHouseWalkState.x + 1.5,
        this.options.groundOffsetY + this.haloHouseWalkState.y + 2.2,
        this.haloHouseWalkState.z - 0.8,
      );
    } else {
      this.lampLight.position.set(L.lampPos[0], L.lampPos[1], L.lampPos[2]);
    }

    if (this.isHaloHouseActive && this.haloHouse) {
      this.haloHouse.updateTimeOfDay(tod.id);
    } else if (this.activeFull3DRoomId) {
      this.full3dRooms.get(this.activeFull3DRoomId)?.updateTimeOfDay(tod.id);
    }

    if (this.town3dWorld && isTown3D) {
      this.town3dWorld.updateTimeOfDay(tod.id);
      const fogHex = this.town3dWorld.getHorizonFogColorHex(tod.id);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(fogHex);
        this.scene.fog.near = 42;
        this.scene.fog.far = 162;
      } else {
        this.scene.fog = new THREE.Fog(fogHex, 42, 162);
      }
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.setHex(fogHex);
      } else {
        this.scene.background = new THREE.Color(fogHex);
      }
    }

    const townCharTint =
      isTown3D && (tod.id === 'morning' || tod.id === 'noon') ? 0xf6eedf : L.flatCharacterTintHex;
    for (const actor of this.liveActors.values()) {
      actor.modelRoot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || mesh.userData.isInkOutline) return;
        this.applyTimeOfDayTintToFlatMaterial(mesh.userData.flatMaterial, townCharTint);
      });
    }

    this.syncRoomStageLights(true);
  }

  private lastRoomLampSyncPos: [number, number, number] = [1e9, 1e9, 1e9];

  private syncRoomStageLights(force = false) {
    const settings = this.options.stageLights ?? DEFAULT_STAGE_LIGHTS_SETTINGS;
    const isTown3D = this.options.cameraMode === 'town3d';
    const floorWorldY = this.options.groundOffsetY - 0.025;

    let focusPos: [number, number, number] = [0, floorWorldY + 1.0, 0];
    let anchor: [number, number, number] = [0, 0, 0];
    if (isTown3D) {
      const gy = getTownGroundHeightAt(this.townWalkState.x, this.townWalkState.z);
      focusPos = [this.townWalkState.x, gy + 1.1, this.townWalkState.z];
      anchor = [this.townWalkState.x, gy, this.townWalkState.z];
    } else if (this.isHaloHouseActive) {
      focusPos = [
        this.haloHouseWalkState.x,
        floorWorldY + this.haloHouseWalkState.y + 1.1,
        this.haloHouseWalkState.z,
      ];
      anchor = [this.haloHouseWalkState.x, this.haloHouseWalkState.y, this.haloHouseWalkState.z];
    }

    if (!force) {
      const dx = focusPos[0] - this.lastRoomLampSyncPos[0];
      const dy = focusPos[1] - this.lastRoomLampSyncPos[1];
      const dz = focusPos[2] - this.lastRoomLampSyncPos[2];
      if (dx * dx + dy * dy + dz * dz < 0.45 * 0.45) {
        return;
      }
    }
    this.lastRoomLampSyncPos = [focusPos[0], focusPos[1], focusPos[2]];

    if (isTown3D && this.town3dWorld) {
      this.town3dWorld.updateStageLights?.(settings, focusPos, anchor);
    } else if (this.isHaloHouseActive && this.haloHouse) {
      this.haloHouse.updateStageLights?.(settings, focusPos, anchor);
    } else if (this.activeFull3DRoomId) {
      this.full3dRooms.get(this.activeFull3DRoomId)?.updateStageLights?.(settings, focusPos, anchor);
    }
  }

  private applyCustomStageLights() {
    const settings = this.options.stageLights ?? DEFAULT_STAGE_LIGHTS_SETTINGS;
    const bingLampScale = this.options.renderStyle === 'bing3d' ? 0.45 : 1.0;
    const isTown3D = this.options.cameraMode === 'town3d';
    const anchorX = isTown3D
      ? this.townWalkState.x
      : this.isHaloHouseActive
        ? this.haloHouseWalkState.x
        : 0;
    const anchorY = isTown3D
      ? getTownGroundHeightAt(this.townWalkState.x, this.townWalkState.z)
      : this.isHaloHouseActive
        ? this.haloHouseWalkState.y
        : 0;
    const anchorZ = isTown3D
      ? this.townWalkState.z
      : this.isHaloHouseActive
        ? this.haloHouseWalkState.z
        : 0;

    for (let i = 0; i < this.customStageLights.length; i++) {
      const pt = this.customStageLights[i];
      const light = settings.lights[i];
      if (!light || !settings.enabled || !light.enabled) {
        pt.intensity = 0;
        continue;
      }
      const mapped = mapStageLightToThreeWorld(light, settings.enabled);
      pt.color.setHex(mapped.colorHexInt);
      pt.intensity = mapped.intensity * bingLampScale;
      pt.distance = mapped.distance;
      pt.position.set(
        mapped.position[0] + anchorX,
        mapped.position[1] + anchorY,
        mapped.position[2] + anchorZ,
      );
    }
    this.syncRoomStageLights(true);
  }

  private getOrCreateFloorTexture(roomId: RoomPlateId): THREE.CanvasTexture {
    let tex = this.floorTextureCache.get(roomId);
    if (!tex) {
      const maxAniso = this.isSoftwareGl ? 1 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      tex = createRoomFloorTexture(roomId, maxAniso);
      this.floorTextureCache.set(roomId, tex);
    }
    return tex;
  }

  private getOrCreateWallTexture(roomId: RoomPlateId): THREE.CanvasTexture {
    let tex = this.wallTextureCache.get(roomId);
    if (!tex) {
      const maxAniso = this.isSoftwareGl ? 1 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      tex = createRoomWallTexture(roomId, maxAniso);
      this.wallTextureCache.set(roomId, tex);
    }
    return tex;
  }

  private loadHtmlImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (!url.startsWith('data:') && !url.startsWith('blob:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = url;
    });
  }

  private getOrCreatePanoramaIndoorFloorTexture(roomId: RoomPlateId): THREE.CanvasTexture {
    let tex = this.panoramaIndoorFloorTexCache.get(roomId);
    if (!tex) {
      const maxAniso = this.isSoftwareGl
        ? 1
        : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      tex = createPanoramaIndoorFloorTexture(roomId, maxAniso);
      this.panoramaIndoorFloorTexCache.set(roomId, tex);
    }
    return tex;
  }

  private getOrCreatePanoramaOutdoorGroundTexture(roomId: RoomPlateId): THREE.CanvasTexture {
    let tex = this.panoramaOutdoorGroundTexCache.get(roomId);
    if (!tex) {
      const maxAniso = this.isSoftwareGl
        ? 1
        : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      tex = createPanoramaOutdoorGroundTexture(roomId, maxAniso);
      this.panoramaOutdoorGroundTexCache.set(roomId, tex);
    }
    return tex;
  }

  private getOrCreatePanoramaRoomWallTextures(
    roomId: RoomPlateId,
  ): Promise<Record<SeamlessWallId, THREE.CanvasTexture>> {
    const existing = this.panoramaRoomWallsCache.get(roomId);
    if (existing) return existing;

    const sources = getSeamless360WallSources(roomId);
    const maxAniso = this.isSoftwareGl
      ? 1
      : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    // Deduplicate identical sheet URLs (e.g. bedroom_cozy & 3-wall generated panoramas)
    const uniqueUrls = Array.from(new Set(SEAMLESS_WALL_ORDER.map((id) => sources[id].url)));
    const promise = Promise.all(
      uniqueUrls.map((u) => this.loadHtmlImage(u).then((img) => [u, img] as const)),
    )
      .then((entries) => {
        const imgByUrl = new Map<string, HTMLImageElement>(entries);
        const northImg = imgByUrl.get(sources.north.url);
        const isFullDedicated = isFullSeamlessElevationRoom(roomId);
        const isSlicedSheet = isSlicedWallpaperSheetRoom(roomId);
        const ref =
          !isFullDedicated && northImg
            ? measureWallSourceReference(northImg, sources.north)
            : undefined;

        // For standard 1-point indoor rooms, detect each wall's flat central back-wall rectangle
        // and cleanly substitute any sharply diagonal 3/4 corridor/corner shot with a flat elevation
        const detectedByWall = new Map<SeamlessWallId, DetectedBackWallRect>();
        if (!isFullDedicated && !isSlicedSheet) {
          for (const wallId of SEAMLESS_WALL_ORDER) {
            const src = sources[wallId];
            const img = imgByUrl.get(src.url)!;
            detectedByWall.set(wallId, analyzeIndoorWallImage(img, src.crop));
          }
        }

        const northDet = detectedByWall.get('north');
        const southDet = detectedByWall.get('south');
        const bestFlatFallbackWall: SeamlessWallId =
          southDet && !southDet.isDiagonal ? 'south' : 'north';

        const out = {} as Record<SeamlessWallId, THREE.CanvasTexture>;
        for (const wallId of SEAMLESS_WALL_ORDER) {
          let src = sources[wallId];
          let img = imgByUrl.get(src.url)!;
          let overrideCrop: DetectedBackWallRect | undefined = detectedByWall.get(wallId);

          if (!isFullDedicated && !isSlicedSheet && wallId !== 'north' && overrideCrop?.isDiagonal) {
            // Avoid plastering crooked 3/4 diagonal rooms onto flat 3D walls: reuse a crisp flat elevation
            // Never flipX horizontally so signs, clocks, and chalkboard menus always read left-to-right!
            const fallbackId =
              wallId === 'west' && bestFlatFallbackWall === 'south' ? 'north' : bestFlatFallbackWall;
            const fbSrc = sources[fallbackId];
            src = {...fbSrc, wallId, flipX: false};
            img = imgByUrl.get(fbSrc.url)!;
            overrideCrop = detectedByWall.get(fallbackId);
          }

          // Harmonize vertical framing gently with north wall when floor/ceiling heights are close
          if (
            !isFullDedicated &&
            !isSlicedSheet &&
            overrideCrop &&
            northDet &&
            wallId !== 'north' &&
            Math.abs(overrideCrop.v1 - northDet.v1) <= 0.055 &&
            Math.abs(overrideCrop.v0 - northDet.v0) <= 0.055
          ) {
            overrideCrop = {
              ...overrideCrop,
              v0: northDet.v0,
              v1: northDet.v1,
            };
          }

          out[wallId] = buildCroppedWallCanvasTexture(
            img,
            src,
            roomId,
            maxAniso,
            wallId === 'north' ? undefined : ref?.avgLuma,
            ref?.upperWallRgb,
            overrideCrop,
          );
        }
        return out;
      })
      .catch((err) => {
        this.panoramaRoomWallsCache.delete(roomId);
        throw err;
      });

    this.panoramaRoomWallsCache.set(roomId, promise);
    return promise;
  }

  private getOrCreateOutdoorPanoramaTexture(roomId: RoomPlateId): Promise<THREE.CanvasTexture> {
    const existing = this.panoramaOutdoorTexCache.get(roomId);
    if (existing) return existing;

    const sourcesMap = getSeamless360WallSources(roomId);
    const orderedSources = SEAMLESS_WALL_ORDER.map((id) => sourcesMap[id]);
    const uniqueUrls = Array.from(new Set(orderedSources.map((s) => s.url)));
    const maxAniso = this.isSoftwareGl
      ? 1
      : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const promise = Promise.all(
      uniqueUrls.map((u) => this.loadHtmlImage(u).then((img) => [u, img] as const)),
    )
      .then((entries) => {
        const imgByUrl = new Map<string, HTMLImageElement>(entries);
        const imgs = orderedSources.map((s) => imgByUrl.get(s.url)!);
        return buildOutdoorPanoramaCanvasTexture(imgs, orderedSources, roomId, maxAniso);
      })
      .catch((err) => {
        this.panoramaOutdoorTexCache.delete(roomId);
        throw err;
      });
    this.panoramaOutdoorTexCache.set(roomId, promise);
    return promise;
  }

  private syncPanorama360Stage(snapCamera = false) {
    const isPano = this.options.cameraMode === 'panorama360';
    this.panorama360Group.visible = isPano;
    if (!isPano) {
      this.panoramaGlideActive = false;
      return;
    }

    const roomId = this.options.roomPlateId;
    const outdoor = isOutdoorRoom(roomId);
    const floorWorldY = this.options.groundOffsetY - 0.025;
    const geom = computeSeamless360RoomGeometry(floorWorldY);

    // Apply room sky/backdrop tint for scene background
    const activePlate = ROOM_PLATES.find((p) => p.id === roomId);
    const palette = activePlate?.orbitPalette ?? {bg: 0xfbf3de, floor: 0xf5c07a};
    const tod = computeTimeOfDayEffect(
      this.options.timeOfDay ?? DEFAULT_TIME_OF_DAY_SETTINGS,
      outdoor,
    );
    if (!(this.scene.background instanceof THREE.Color)) {
      this.scene.background = new THREE.Color(palette.bg);
    } else {
      this.scene.background.setHex(palette.bg);
    }
    this.scene.background.multiply(new THREE.Color(tod.threeLights.orbitBgTintHex));

    const token = ++this.panoramaLoadToken;

    if (outdoor) {
      for (const wallId of SEAMLESS_WALL_ORDER) {
        this.panoramaWalls[wallId].visible = false;
      }
      for (const line of this.panoramaCornerLines) {
        line.visible = false;
      }
      for (const pillar of this.panoramaCornerPillars) {
        pillar.visible = false;
      }
      for (const skirt of this.panoramaBaseboardTrims) {
        skirt.visible = false;
      }
      this.panoramaFloorMesh.visible = false;
      this.panoramaCeilingMesh.visible = false;

      this.panoramaOutdoorCylinder.visible = true;
      this.panoramaOutdoorCylinder.position.set(0, geom.outdoorCenterY, 0);
      this.panoramaOutdoorCylinder.scale.set(
        geom.outdoorRadius,
        geom.outdoorHeight,
        geom.outdoorRadius,
      );
      // Align front quadrant directly toward -Z with natural left-to-right text orientation
      this.panoramaOutdoorCylinder.rotation.set(0, getOutdoorCylinderRotationYForFront(), 0);

      const outdoorGroundTex = this.getOrCreatePanoramaOutdoorGroundTexture(roomId);
      this.panoramaOutdoorGround.visible = true;
      this.panoramaOutdoorGround.position.set(0, geom.floorY, 0);
      this.panoramaOutdoorGround.scale.set(geom.outdoorRadius + 0.3, 1, geom.outdoorRadius + 0.3);
      const ogMat = this.panoramaOutdoorGround.material as THREE.MeshBasicMaterial;
      if (ogMat.map !== outdoorGroundTex) {
        ogMat.map = outdoorGroundTex;
        ogMat.needsUpdate = true;
      }

      this.getOrCreateOutdoorPanoramaTexture(roomId)
        .then((tex) => {
          if (this.destroyed || token !== this.panoramaLoadToken) return;
          const cylMat = this.panoramaOutdoorCylinder.material as THREE.MeshBasicMaterial;
          if (cylMat.map !== tex) {
            cylMat.map = tex;
            cylMat.needsUpdate = true;
          }
          if (this.options.cameraMode === 'panorama360') {
            this.renderer.render(this.scene, this.camera);
          }
        })
        .catch(() => {
          // Graceful fallback: keep room sky & radial ground visible
        });
    } else {
      this.panoramaOutdoorCylinder.visible = false;
      this.panoramaOutdoorGround.visible = false;

      // 4 inward-facing FrontSide walls joined seamlessly at ±halfW / ±halfD
      const {width, depth, height, halfW, halfD, wallCenterY, floorY, ceilingY} = geom;
      this.panoramaWalls.north.visible = true;
      this.panoramaWalls.north.position.set(0, wallCenterY, -halfD);
      this.panoramaWalls.north.rotation.set(0, 0, 0);
      this.panoramaWalls.north.scale.set(width, height, 1);

      this.panoramaWalls.east.visible = true;
      this.panoramaWalls.east.position.set(halfW, wallCenterY, 0);
      this.panoramaWalls.east.rotation.set(0, -Math.PI * 0.5, 0);
      this.panoramaWalls.east.scale.set(depth, height, 1);

      this.panoramaWalls.south.visible = true;
      this.panoramaWalls.south.position.set(0, wallCenterY, halfD);
      this.panoramaWalls.south.rotation.set(0, Math.PI, 0);
      this.panoramaWalls.south.scale.set(width, height, 1);

      this.panoramaWalls.west.visible = true;
      this.panoramaWalls.west.position.set(-halfW, wallCenterY, 0);
      this.panoramaWalls.west.rotation.set(0, Math.PI * 0.5, 0);
      this.panoramaWalls.west.scale.set(depth, height, 1);

      // Soft storybook corner creases across ALL indoor rooms — continuous unified walls
      // align pixel-for-pixel at all four 90° corners, eliminating thick 3D corner pillar sticks!
      const cornerCoords: Array<[number, number, number]> = [
        [-halfW + 0.012, -halfD + 0.012, Math.PI * 0.25],
        [halfW - 0.012, -halfD + 0.012, -Math.PI * 0.25],
        [halfW - 0.012, halfD - 0.012, -Math.PI * 0.75],
        [-halfW + 0.012, halfD - 0.012, Math.PI * 0.75],
      ];
      cornerCoords.forEach(([cx, cz, ry], idx) => {
        const line = this.panoramaCornerLines[idx];
        if (line) {
          line.visible = true;
          line.position.set(cx, wallCenterY, cz);
          line.rotation.set(0, ry, 0);
          line.scale.set(0.026, height, 1);
        }
      });

      for (const pillar of this.panoramaCornerPillars) {
        pillar.visible = false;
      }
      for (const skirt of this.panoramaBaseboardTrims) {
        skirt.visible = false;
      }

      const indoorFloorTex = this.getOrCreatePanoramaIndoorFloorTexture(roomId);
      this.panoramaFloorMesh.visible = true;
      this.panoramaFloorMesh.position.set(0, floorY, 0);
      this.panoramaFloorMesh.scale.set(width + 0.06, 1, depth + 0.06);
      const pfMat = this.panoramaFloorMesh.material as THREE.MeshBasicMaterial;
      if (pfMat.map !== indoorFloorTex) {
        pfMat.map = indoorFloorTex;
        pfMat.needsUpdate = true;
      }

      this.panoramaCeilingMesh.visible = true;
      this.panoramaCeilingMesh.position.set(0, ceilingY, 0);
      this.panoramaCeilingMesh.scale.set(width + 0.06, 1, depth + 0.06);
      const pcMat = this.panoramaCeilingMesh.material as THREE.MeshBasicMaterial;
      pcMat.color.setHex(getOrbitCeilingColor(roomId));

      this.getOrCreatePanoramaRoomWallTextures(roomId)
        .then((wallTexMap) => {
          if (this.destroyed || token !== this.panoramaLoadToken) return;
          for (const wallId of SEAMLESS_WALL_ORDER) {
            const mat = this.panoramaWalls[wallId].material as THREE.MeshBasicMaterial;
            const tex = wallTexMap[wallId];
            if (mat.map !== tex) {
              mat.map = tex;
              mat.needsUpdate = true;
            }
          }
          if (this.options.cameraMode === 'panorama360') {
            this.renderer.render(this.scene, this.camera);
          }
        })
        .catch(() => {
          // Keep wall colors visible if an individual image fails
        });
    }

    if (snapCamera) {
      this.camera.fov = geom.fovDeg;
      this.camera.up.set(0, 1, 0);
      this.camera.updateProjectionMatrix();
      this.applyOrbitControlsBoundsForMode('panorama360');
      this.glidePanoramaToPov(this.options.roomPovId, true);
    }
  }

  private restoreHaloHouseActorPositions() {
    if (!this.isHaloHouseActive) return;
    this.isHaloHouseActive = false;
    this.haloHouseClickTarget = null;
    this.haloHouseCamGlide = null;
    for (const [uid, actor] of this.liveActors.entries()) {
      const saved = this.haloHouseSavedActorPos.get(uid);
      if (saved) {
        actor.wrapper.position.set(saved.x, actor.spec.seatY ?? 0, saved.z);
        actor.wrapper.rotation.set(0, saved.rotY, 0);
      } else {
        actor.wrapper.position.set(actor.spec.x, actor.spec.seatY ?? 0, actor.spec.z);
        actor.wrapper.rotation.set(0, actor.spec.rotY, 0);
      }
    }
    this.haloHouseSavedActorPos.clear();
  }

  private hideAllFull3DRooms() {
    for (const handle of this.full3dRooms.values()) {
      handle.group.visible = false;
    }
    if (this.haloHouse) {
      this.haloHouse.group.visible = false;
    }
    this.restoreHaloHouseActorPositions();
    this.activeFull3DRoomId = null;
  }

  private ensureHaloHouse(): Full3DHaloHouseHandle {
    if (!this.haloHouse) {
      const floorWorldY = this.options.groundOffsetY - 0.025;
      const maxAniso = this.isSoftwareGl
        ? 1
        : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      this.haloHouse = buildFull3DHaloHouse(floorWorldY, maxAniso);
      this.haloHouse.setVisualStyle?.(resolveFull3DVisualStyle(this.options.renderStyle));
      this.haloHouse.setCutawayView(this.haloHouseCutawayView);
      this.haloHouse.group.visible = false;
      this.scene.add(this.haloHouse.group);
    }
    return this.haloHouse;
  }

  private ensureFull3DRoom(roomId: RoomPlateId): Full3DRoomHandle {
    const resolvedId: RoomPlateId = isFull3DRoomSupported(roomId) ? roomId : 'living_stairs';
    let handle = this.full3dRooms.get(resolvedId);
    if (!handle) {
      const floorWorldY = this.options.groundOffsetY - 0.025;
      const maxAniso = this.isSoftwareGl
        ? 1
        : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      handle = buildFull3DRoom(resolvedId, floorWorldY, maxAniso);
      handle.setVisualStyle?.(resolveFull3DVisualStyle(this.options.renderStyle));
      handle.group.visible = false;
      this.scene.add(handle.group);
      this.full3dRooms.set(resolvedId, handle);
    }
    return handle;
  }

  public setHaloHouseCutawayView(view: HaloHouseCutawayView) {
    this.haloHouseCutawayView = view;
    this.markSoftwareGlDirty(2);
    if (!this.isHaloHouseActive || !this.haloHouse) return;
    this.haloHouse.setCutawayView(view);
    const floorWorldY = this.options.groundOffsetY - 0.025;
    const preset = getHaloHouseCameraPreset(
      this.options.roomPlateId,
      view,
      floorWorldY,
      view === 'interior' ? getPanoramaAzimuthForPov(this.options.roomPovId) : 0,
    );
    this.applyOrbitControlsBoundsForMode('full3d');
    this.panoramaGlideActive = false;
    this.camTransitionActive = false;
    if (this.isSoftwareGl) {
      this.controls.target.set(...preset.target);
      this.camera.position.set(...preset.position);
      this.camera.fov = preset.fovDeg;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(this.controls.target);
      this.controls.update();
      this.haloHouseCamGlide = null;
    } else {
      this.haloHouseCamGlide = {
        target: new THREE.Vector3(...preset.target),
        position: new THREE.Vector3(...preset.position),
        fov: preset.fovDeg,
      };
    }
    this.callbacks.onHaloHouseStateChange?.(this.options.roomPlateId, this.haloHouseCutawayView);
    this.renderer.render(this.scene, this.camera);
  }

  private positionPrimaryActorInHaloHouse(state: HaloHouseWalkState) {
    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(state.x, state.y, state.z);
      primary.wrapper.rotation.set(0, state.yaw, 0);
    }
    this.haloHouse?.setPlayerShadowPos(state.x, state.y, state.z, 0);
  }

  private syncFull3DStage(snapCamera: boolean) {
    const isFull3D = this.options.cameraMode === 'full3d';
    if (!isFull3D) {
      this.hideAllFull3DRooms();
      return;
    }

    const resolvedId: RoomPlateId = isFull3DRoomSupported(this.options.roomPlateId)
      ? this.options.roomPlateId
      : 'living_stairs';

    const floorWorldY = this.options.groundOffsetY - 0.025;
    const tod = computeTimeOfDayEffect(
      this.options.timeOfDay ?? DEFAULT_TIME_OF_DAY_SETTINGS,
      false,
    );
    const bgHex =
      tod.id === 'night'
        ? 0x1b294a
        : tod.id === 'afternoon'
          ? 0xefb47d
          : tod.id === 'noon'
            ? 0x9cd8fb
            : 0xc8ebfc;
    if (!(this.scene.background instanceof THREE.Color)) {
      this.scene.background = new THREE.Color(bgHex);
    } else {
      this.scene.background.setHex(bgHex);
    }

    // Connected 2-Story Full 3D Rumah Halo for all 7 Rumah Halo rooms!
    if (isHaloHouseRoom(resolvedId)) {
      for (const entry of this.full3dRooms.values()) {
        entry.group.visible = false;
      }
      const house = this.ensureHaloHouse();
      const wasActive = this.isHaloHouseActive;
      if (!wasActive) {
        this.haloHouseSavedActorPos.clear();
        for (const [uid, actor] of this.liveActors.entries()) {
          this.haloHouseSavedActorPos.set(uid, {
            x: actor.wrapper.position.x,
            z: actor.wrapper.position.z,
            rotY: actor.wrapper.rotation.y,
          });
        }
        this.isHaloHouseActive = true;
        this.haloHouseCutawayView = 'interior';
      }
      house.group.visible = true;
      house.setFloorY(floorWorldY);
      house.updateTimeOfDay(tod.id);
      house.setVisualStyle?.(resolveFull3DVisualStyle(this.options.renderStyle));
      this.activeFull3DRoomId = resolvedId;

      if (snapCamera || !wasActive) {
        this.haloHouseClickTarget = null;
        // Switching to a specific room returns to cozy interior view at that room's spawn
        this.haloHouseCutawayView = 'interior';
        house.setCutawayView('interior');
        this.haloHouseWalkState = createInitialHaloHouseWalkState(resolvedId);
        this.positionPrimaryActorInHaloHouse(this.haloHouseWalkState);

        const az = getPanoramaAzimuthForPov(this.options.roomPovId);
        const preset = getHaloHouseCameraPreset(resolvedId, 'interior', floorWorldY, az);
        this.camera.near = 0.2;
        this.camera.far = 180;
        this.camera.up.set(0, 1, 0);
        this.applyOrbitControlsBoundsForMode('full3d');
        this.panoramaGlideActive = false;
        this.camTransitionActive = false;

        if (!wasActive || this.isSoftwareGl) {
          this.camera.fov = preset.fovDeg;
          this.camera.updateProjectionMatrix();
          this.controls.target.set(...preset.target);
          this.camera.position.set(...preset.position);
          this.camera.lookAt(this.controls.target);
          this.controls.update();
          this.haloHouseCamGlide = null;
        } else {
          // Smooth glide through the connected house when switching rooms!
          this.haloHouseCamGlide = {
            target: new THREE.Vector3(...preset.target),
            position: new THREE.Vector3(...preset.position),
            fov: preset.fovDeg,
          };
        }
        this.callbacks.onHaloHouseStateChange?.(resolvedId, this.haloHouseCutawayView);
      }
      this.applyTimeOfDayLighting();
      return;
    }

    // Non-Rumah-Halo rooms keep their standalone Full 3D builders cleanly
    if (this.haloHouse) {
      this.haloHouse.group.visible = false;
    }
    this.restoreHaloHouseActorPositions();

    const handle = this.ensureFull3DRoom(resolvedId);
    for (const [id, entry] of this.full3dRooms.entries()) {
      entry.group.visible = id === resolvedId;
    }
    this.activeFull3DRoomId = resolvedId;

    handle.setFloorY(floorWorldY);
    handle.updateTimeOfDay(tod.id);
    handle.setVisualStyle?.(resolveFull3DVisualStyle(this.options.renderStyle));
    this.syncRoomStageLights(true);

    if (snapCamera) {
      this.camera.fov = handle.bounds.fovDeg;
      this.camera.near = 0.2;
      this.camera.far = 140;
      this.camera.up.set(0, 1, 0);
      this.camera.updateProjectionMatrix();
      this.applyOrbitControlsBoundsForMode('full3d');
      this.glidePanoramaToPov(this.options.roomPovId, true);
    }
  }

  /**
   * Smoothly orbits the camera along a circular arc inside the 360° continuous room or Full 3D room
   * to face the requested POV wall (Depan / Samping / Balik / Pojok).
   */
  public glidePanoramaToPov(povId: RoomPovId, immediate = false) {
    if (!this.isContinuous360Mode()) return;
    const floorWorldY = this.options.groundOffsetY - 0.025;
    const targetAz = getPanoramaAzimuthForPov(povId);
    this.panoramaLastReportedPov = povId;

    if (this.options.cameraMode === 'full3d' && this.isHaloHouseActive) {
      const anchorX = this.haloHouseWalkState.x;
      const anchorZ = this.haloHouseWalkState.z;
      const targetY = floorWorldY + this.haloHouseWalkState.y + 1.08;
      const camY = floorWorldY + this.haloHouseWalkState.y + 1.52;
      const radius = 3.85;
      if (this.haloHouseCutawayView !== 'interior') {
        this.haloHouseCutawayView = 'interior';
        this.haloHouse?.setCutawayView('interior');
        this.applyOrbitControlsBoundsForMode('full3d');
        this.callbacks.onHaloHouseStateChange?.(this.options.roomPlateId, 'interior');
      }
      const px = anchorX + Math.sin(targetAz) * radius;
      const pz = anchorZ + Math.cos(targetAz) * radius;
      if (immediate || this.isSoftwareGl) {
        this.controls.target.set(anchorX, targetY, anchorZ);
        this.camera.position.set(px, camY, pz);
        this.camera.lookAt(this.controls.target);
        this.controls.update();
        this.haloHouseCamGlide = null;
        this.panoramaGlideActive = false;
        this.camTransitionActive = false;
        this.renderer.render(this.scene, this.camera);
        return;
      }
      this.haloHouseCamGlide = {
        target: new THREE.Vector3(anchorX, targetY, anchorZ),
        position: new THREE.Vector3(px, camY, pz),
        fov: 47,
      };
      this.panoramaGlideActive = false;
      this.camTransitionActive = false;
      return;
    }

    const geom =
      this.options.cameraMode === 'full3d'
        ? computeFull3DRoomBounds(this.options.roomPlateId, floorWorldY)
        : computeSeamless360RoomGeometry(floorWorldY);

    if (immediate) {
      const [px, py, pz] = computePanoramaCameraPosition(
        targetAz,
        geom.defaultRadius,
        geom.cameraY,
      );
      this.controls.target.set(0, geom.targetY, 0);
      this.camera.position.set(px, py, pz);
      this.camera.lookAt(this.controls.target);
      this.controls.update();
      this.panoramaGlideActive = false;
      this.camTransitionActive = false;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const dx = this.camera.position.x - this.controls.target.x;
    const dz = this.camera.position.z - this.controls.target.z;
    const curAz = Math.atan2(dx, dz);
    const curRadius = Math.hypot(dx, dz);
    this.panoramaGlideAzimuth = curAz;
    this.panoramaGlideTargetAzimuth = curAz + shortestAngleDeltaRad(curAz, targetAz);
    this.panoramaGlideRadius = THREE.MathUtils.clamp(
      curRadius > 0.5 ? curRadius : geom.defaultRadius,
      geom.minDistance,
      geom.maxDistance,
    );
    this.panoramaGlideTargetY = geom.targetY;
    this.panoramaGlideCameraY = geom.cameraY;
    this.panoramaGlideActive = true;
    this.camTransitionActive = false;
  }

  private resolveTownGlbKey(landmarkIdOrRoomId: string): string | null {
    if (
      landmarkIdOrRoomId === TOWN3D_HARBOR_MARKET_SPOT.id ||
      landmarkIdOrRoomId === 'sunset_harbor_interior'
    ) {
      return 'harbor';
    }
    if (
      landmarkIdOrRoomId === TOWN3D_DINO_PARK_SPOT.id ||
      landmarkIdOrRoomId === 'rainbow_dino_interior'
    ) {
      return 'dino';
    }
    if (
      landmarkIdOrRoomId === TOWN3D_FORTRESS_SPOT.id ||
      landmarkIdOrRoomId === 'mountain_fortress_interior'
    ) {
      return 'fortress';
    }
    if (TOWN3D_STORYBOOK_HOUSE_SPOTS.some((h) => h.id === landmarkIdOrRoomId)) {
      return landmarkIdOrRoomId;
    }
    return null;
  }

  private prioritizeTownGlbLoad(key: string | null) {
    if (!key || this.townGlbLoaded.has(key) || this.townGlbLoading === key) return;
    this.townGlbQueue = [key, ...this.townGlbQueue.filter((item) => item !== key)];
    this.drainTownGlbQueue();
  }

  private prioritizeTownGlbBatch(keys: string[]) {
    const uniquePending = keys.filter(
      (k, idx) =>
        keys.indexOf(k) === idx && !this.townGlbLoaded.has(k) && this.townGlbLoading !== k,
    );
    if (uniquePending.length === 0) return;
    const pendingSet = new Set(uniquePending);
    this.townGlbQueue = [
      ...uniquePending,
      ...this.townGlbQueue.filter((item) => !pendingSet.has(item)),
    ];
    this.drainTownGlbQueue();
  }

  private drainTownGlbQueue() {
    if (this.destroyed || !this.town3dWorld || this.townGlbLoading) return;
    if (this.activeStorybookHouseId) {
      const targetId = this.activeStorybookHouseId;
      if (this.townGlbLoaded.has(targetId)) return;
      const idx = this.townGlbQueue.indexOf(targetId);
      if (idx > 0) {
        this.townGlbQueue.splice(idx, 1);
        this.townGlbQueue.unshift(targetId);
      } else if (idx === -1) {
        this.townGlbQueue.unshift(targetId);
      }
    }
    const nextKey = this.townGlbQueue.shift();
    if (!nextKey) return;
    if (this.townGlbLoaded.has(nextKey)) {
      this.drainTownGlbQueue();
      return;
    }

    const world = this.town3dWorld;
    this.townGlbLoading = nextKey;

    const storySpot = TOWN3D_STORYBOOK_HOUSE_SPOTS.find((item) => item.id === nextKey);
    const spec =
      nextKey === 'harbor'
        ? {
            label: 'Sunset Harbor Marketplace',
            url: TOWN3D_HARBOR_MARKET_SPOT.assetUrl,
            mount: (scene: THREE.Object3D) => world.mountHarborMarketplaceModel(scene),
            delayMs: 120,
          }
        : nextKey === 'dino'
          ? {
              label: 'Rainbow Dino Park',
              url: TOWN3D_DINO_PARK_SPOT.assetUrl,
              mount: (scene: THREE.Object3D) => world.mountDinoParkModel(scene),
              delayMs: 120,
            }
          : nextKey === 'fortress'
            ? {
                label: 'Mountain Fortress',
                url: TOWN3D_FORTRESS_SPOT.assetUrl,
                mount: (scene: THREE.Object3D) => world.mountMountainFortressModel(scene),
                delayMs: 120,
              }
            : storySpot
              ? {
                  label: storySpot.label,
                  url: storySpot.assetUrl,
                  mount: (scene: THREE.Object3D) => world.mountStorybookHouseModel(storySpot.id, scene),
                  delayMs: this.isSoftwareGl ? 110 : 55,
                }
              : null;

    if (!spec) {
      this.townGlbLoading = null;
      this.drainTownGlbQueue();
      return;
    }

    void this.gltfLoader
      .loadAsync(spec.url)
      .then((gltf) => {
        if (this.destroyed || this.town3dWorld !== world) return;
        spec.mount(gltf.scene);
        this.townGlbLoaded.add(nextKey);
        if (this.options.cameraMode === 'town3d') {
          if (this.activeStorybookHouseId === nextKey) {
            world.setStorybookHouseOpen(nextKey, this.activeStorybookViewMode);
            const bounds = world.getStorybookHouseInteriorBounds(nextKey);
            const spawnRoom = bounds.rooms[0] ?? null;
            this.activeStorybookRoomId = spawnRoom?.id ?? null;
            this.townWalkState = {
              ...this.townWalkState,
              x: spawnRoom ? spawnRoom.centerX : bounds.spawnX,
              z: spawnRoom ? spawnRoom.centerZ : bounds.spawnZ,
            };
            const primary = this.getPrimaryTownActor();
            if (primary) {
              primary.wrapper.position.set(this.townWalkState.x, bounds.floorY, this.townWalkState.z);
            }
            world.setPlayerShadowPos(this.townWalkState.x, this.townWalkState.z, 0, bounds.floorY);
            this.applyOrbitControlsBoundsForMode('town3d');
            this.snapCameraToActiveStorybookHouse();
            this.emitTown3DState(true);
            this.renderer.render(this.scene, this.camera);
          } else if (this.activeStorybookHouseId) {
            // Other town buildings are hidden while inside an isolated storybook house
          } else if (this.isSoftwareGl) {
            this.markSoftwareGlDirty(1);
          } else {
            this.renderer.render(this.scene, this.camera);
          }
        }
      })
      .catch((err) => {
        console.warn(`[town3d] Failed to load ${spec.label} GLB:`, err);
      })
      .finally(() => {
        if (this.townGlbLoading === nextKey) {
          this.townGlbLoading = null;
        }
        if (
          !this.destroyed &&
          this.town3dWorld === world &&
          this.townGlbQueue.length > 0 &&
          (!this.activeStorybookHouseId || !this.townGlbLoaded.has(this.activeStorybookHouseId))
        ) {
          window.setTimeout(() => this.drainTownGlbQueue(), spec.delayMs);
        }
      });
  }

  private ensureTown3DWorld(): Full3DTownWorldHandle {
    if (!this.town3dWorld) {
      const floorWorldY = this.options.groundOffsetY - 0.025;
      const maxAniso = this.isSoftwareGl
        ? 1
        : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      const world = buildFull3DTownWorld(floorWorldY, maxAniso);
      world.setVisualStyle?.(resolveFull3DVisualStyle(this.options.renderStyle));
      world.group.visible = false;
      this.scene.add(world.group);
      this.town3dWorld = world;
      this.townGlbLoaded.clear();
      this.townGlbLoading = null;

      // Queue the 3 major landmark GLBs + all 15 storybook house GLBs sequentially ordered by proximity
      const px = this.townWalkState.x;
      const pz = this.townWalkState.z;
      const ordered: Array<{key: string; dist: number}> = [
        {
          key: 'harbor',
          dist: Math.hypot(TOWN3D_HARBOR_MARKET_SPOT.x - px, TOWN3D_HARBOR_MARKET_SPOT.z - pz),
        },
        {
          key: 'dino',
          dist: Math.hypot(TOWN3D_DINO_PARK_SPOT.x - px, TOWN3D_DINO_PARK_SPOT.z - pz),
        },
        {
          key: 'fortress',
          dist: Math.hypot(TOWN3D_FORTRESS_SPOT.x - px, TOWN3D_FORTRESS_SPOT.z - pz),
        },
        ...TOWN3D_STORYBOOK_HOUSE_SPOTS.map((spot) => ({
          key: spot.id,
          dist: Math.hypot(spot.x - px, spot.z - pz),
        })),
      ];
      ordered.sort((a, b) => a.dist - b.dist);
      this.townGlbQueue = ordered.map((item) => item.key);
      this.drainTownGlbQueue();
    }
    return this.town3dWorld;
  }

  private getPrimaryTownActor(): LiveActor | null {
    return (
      this.liveActors.get(this.selectedActorUid) ??
      this.liveActors.values().next().value ??
      null
    );
  }

  private snapTownCameraToPlayer(
    view: 'follow' | 'overview' = this.townCameraView,
    camBackDir?: {x: number; z: number},
    followDistance = 10.6,
    followHeight = 2.85,
  ) {
    this.townCameraView = view;
    const floorWorldY = this.options.groundOffsetY;
    const px = this.townWalkState.x;
    const pz = this.townWalkState.z;
    const groundY = getTownGroundHeightAt(px, pz);
    if (view === 'overview') {
      // Sweeping scenic 3/4 bird's-eye vista showing the full colorful town, roads, hilltop fortress, trees & sky horizon
      this.controls.target.set(px * 0.25, floorWorldY + 3.8, pz * 0.25 - 14.0);
      this.camera.position.set(px * 0.25, floorWorldY + 21.0, pz * 0.25 + 44.0);
    } else {
      // Heroic storybook third-person vista: Popo in lower-middle third + buildings + open pastel sky & 3D clouds above
      const bx = camBackDir ? camBackDir.x : 0.06;
      const bz = camBackDir ? camBackDir.z : 1.0;
      const bLen = Math.hypot(bx, bz) || 1;
      const nx = bx / bLen;
      const nz = bz / bLen;
      this.controls.target.set(px, floorWorldY + groundY + 2.35, pz);
      this.camera.position.set(
        px + nx * followDistance,
        floorWorldY + groundY + followHeight,
        pz + nz * followDistance,
      );
    }
    this.camera.lookAt(this.controls.target);
    this.controls.update();
  }

  private enterTown3DStage(spawnAtCurrentRoom = false) {
    const world = this.ensureTown3DWorld();
    this.hideAllFull3DRooms();
    this.panorama360Group.visible = false;
    world.group.visible = true;

    const floorWorldY = this.options.groundOffsetY - 0.025;
    world.setFloorY(floorWorldY);

    // Save indoor positions of actors before roaming outside so indoor rooms stay pristine
    if (this.townSavedActorPos.size === 0) {
      for (const actor of this.liveActors.values()) {
        this.townSavedActorPos.set(actor.uid, {
          x: actor.wrapper.position.x,
          z: actor.wrapper.position.z,
          rotY: actor.wrapper.rotation.y,
        });
      }
    }

    if (spawnAtCurrentRoom) {
      this.townHasSpawnedOnce = true;
      const sp = getTownSpawnForRoomId(this.options.roomPlateId);
      this.prioritizeTownGlbLoad(this.resolveTownGlbKey(this.options.roomPlateId));
      this.townWalkState = {
        x: sp.x,
        z: sp.z,
        yaw: sp.yaw,
        vx: 0,
        vz: 0,
        speed: 0,
        walkCycle: 0,
        isMoving: false,
      };
    } else if (!this.townHasSpawnedOnce) {
      this.townHasSpawnedOnce = true;
      this.townWalkState = {
        x: TOWN3D_SPAWN.x,
        z: TOWN3D_SPAWN.z,
        yaw: TOWN3D_SPAWN.yaw,
        vx: 0,
        vz: 0,
        speed: 0,
        walkCycle: 0,
        isMoving: false,
      };
    }
    this.townClickTarget = null;

    const primary = this.getPrimaryTownActor();
    const spawnGroundY = getTownGroundHeightAt(this.townWalkState.x, this.townWalkState.z);
    if (primary) {
      primary.wrapper.position.set(this.townWalkState.x, spawnGroundY, this.townWalkState.z);
      primary.wrapper.rotation.set(0, this.townWalkState.yaw, 0);
    }
    world.setPlayerShadowPos(this.townWalkState.x, this.townWalkState.z, 0, spawnGroundY);

    const tod = computeTimeOfDayEffect(
      this.options.timeOfDay ?? DEFAULT_TIME_OF_DAY_SETTINGS,
      true,
    );
    world.updateTimeOfDay(tod.id);
    const fogHex = world.getHorizonFogColorHex(tod.id);
    this.scene.fog = new THREE.Fog(fogHex, 72, 185);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(fogHex);
    } else {
      this.scene.background = new THREE.Color(fogHex);
    }

    this.camera.fov = 46;
    this.camera.near = 0.45;
    this.camera.far = 380;
    this.camera.up.set(0, 1, 0);
    this.camera.updateProjectionMatrix();
    this.applyOrbitControlsBoundsForMode('town3d');
    this.snapTownCameraToPlayer('follow');
    this.emitTown3DState(true);
  }

  private leaveTown3DStage() {
    this.townAudio.stopAll();
    this.town3dWorld?.updatePlayerFireTruck(this.townFireTruckState, false, this.townElapsedSec);
    this.townPoliceSirenOn = false;
    this.townFireSirenOn = false;
    this.townActivityMode = 'walk';
    this.activeDinoAttractionId = null;
    if (this.activeStorybookHouseId) {
      this.activeStorybookHouseId = null;
      this.activeStorybookViewMode = 'interior';
      this.activeStorybookRoomId = null;
      this.activeStorybookPovId = 'front';
      this.town3dWorld?.setStorybookHouseOpen(null, 'exterior');
    }
    if (this.town3dWorld) {
      this.town3dWorld.group.visible = false;
    }
    this.scene.fog = null;
    this.camera.near = 0.15;
    this.camera.far = 140;
    this.camera.updateProjectionMatrix();
    this.townKeysDown.clear();
    this.townVirtualInput = {x: 0, z: 0, sprint: false};
    this.townClickTarget = null;

    // Restore indoor actor positions cleanly
    for (const actor of this.liveActors.values()) {
      actor.wrapper.scale.set(1, 1, 1);
      const saved = this.townSavedActorPos.get(actor.uid);
      if (saved) {
        actor.wrapper.position.set(saved.x, actor.spec.seatY ?? 0, saved.z);
        actor.wrapper.rotation.set(0, saved.rotY, 0);
      } else {
        actor.wrapper.position.set(actor.spec.x, actor.spec.seatY ?? 0, actor.spec.z);
        actor.wrapper.rotation.set(0, actor.spec.rotY, 0);
      }
    }
    this.townSavedActorPos.clear();
  }

  private getActiveStorybookHouseSpot(): TownStorybookHouseSpot | null {
    if (!this.activeStorybookHouseId) return null;
    return TOWN3D_STORYBOOK_HOUSE_SPOTS.find((item) => item.id === this.activeStorybookHouseId) ?? null;
  }

  private snapCameraToActiveStorybookHouse() {
    const spot = this.getActiveStorybookHouseSpot();
    const world = this.town3dWorld;
    if (!spot || !world) return;
    const bounds = world.getStorybookHouseInteriorBounds(spot.id);
    const activeRoom =
      bounds.rooms.find((r) => r.id === this.activeStorybookRoomId) ??
      findStorybookRoomAt(bounds.rooms, this.townWalkState.x, this.townWalkState.z);
    const preset = computeStorybookHouseCameraPreset({
      spot,
      bounds,
      activeRoom,
      playerX: this.townWalkState.x,
      playerZ: this.townWalkState.z,
      viewMode: this.activeStorybookViewMode,
      azimuthRad: getPanoramaAzimuthForPov(this.activeStorybookPovId),
      floorWorldY: this.options.groundOffsetY,
    });
    this.camera.fov = preset.fovDeg;
    this.camera.near = this.activeStorybookViewMode === 'interior' ? 0.18 : 0.45;
    this.camera.updateProjectionMatrix();
    this.controls.target.set(...preset.target);
    this.camera.position.set(...preset.position);
    this.camera.lookAt(this.controls.target);
    this.controls.update();
  }

  public enterStorybookHouse(houseId: string) {
    const spot = TOWN3D_STORYBOOK_HOUSE_SPOTS.find((item) => item.id === houseId);
    if (!spot) return;
    const world = this.ensureTown3DWorld();
    this.prioritizeTownGlbLoad(spot.id);
    this.activeStorybookHouseId = spot.id;
    this.activeStorybookViewMode = 'interior';
    this.activeStorybookPovId = 'front';
    world.setStorybookHouseOpen(spot.id, 'interior');

    const bounds = world.getStorybookHouseInteriorBounds(spot.id);
    const initialRoom = bounds.rooms[0] ?? null;
    this.activeStorybookRoomId = initialRoom?.id ?? null;
    this.townHasSpawnedOnce = true;
    this.townClickTarget = null;
    this.townWalkState = {
      x: initialRoom ? initialRoom.centerX : bounds.spawnX,
      z: initialRoom ? initialRoom.centerZ : bounds.spawnZ,
      yaw: spot.facingYaw,
      vx: 0,
      vz: 0,
      speed: 0,
      walkCycle: 0,
      isMoving: false,
    };

    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(this.townWalkState.x, bounds.floorY, this.townWalkState.z);
      primary.wrapper.rotation.set(0, this.townWalkState.yaw, 0);
    }
    world.setPlayerShadowPos(this.townWalkState.x, this.townWalkState.z, 0, bounds.floorY);

    if (this.options.cameraMode === 'town3d') {
      this.townCameraView = 'follow';
      this.applyOrbitControlsBoundsForMode('town3d');
      this.snapCameraToActiveStorybookHouse();
      this.emitTown3DState(true);
      this.renderer.render(this.scene, this.camera);
    }
  }

  public setStorybookHouseViewMode(viewMode: StorybookHouseViewMode) {
    if (!this.activeStorybookHouseId || !this.town3dWorld) return;
    this.activeStorybookViewMode = viewMode;
    this.town3dWorld.setStorybookHouseOpen(this.activeStorybookHouseId, viewMode);
    if (this.options.cameraMode === 'town3d') {
      this.applyOrbitControlsBoundsForMode('town3d');
      this.snapCameraToActiveStorybookHouse();
      this.emitTown3DState(true);
      this.renderer.render(this.scene, this.camera);
    }
  }

  public selectStorybookHouseRoom(roomId: string) {
    const spot = this.getActiveStorybookHouseSpot();
    const world = this.town3dWorld;
    if (!spot || !world) return;
    const bounds = world.getStorybookHouseInteriorBounds(spot.id);
    const room = bounds.rooms.find((r) => r.id === roomId);
    if (!room) return;
    this.activeStorybookRoomId = room.id;
    this.activeStorybookViewMode = 'interior';
    world.setStorybookHouseOpen(spot.id, 'interior');
    this.townClickTarget = null;
    this.townWalkState = {
      ...this.townWalkState,
      x: room.centerX,
      z: room.centerZ,
      vx: 0,
      vz: 0,
      speed: 0,
      isMoving: false,
    };
    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(room.centerX, bounds.floorY, room.centerZ);
    }
    world.setPlayerShadowPos(room.centerX, room.centerZ, 0, bounds.floorY);
    if (this.options.cameraMode === 'town3d') {
      this.applyOrbitControlsBoundsForMode('town3d');
      this.snapCameraToActiveStorybookHouse();
      this.emitTown3DState(true);
      this.renderer.render(this.scene, this.camera);
    }
  }

  public setStorybookHousePov(povId: RoomPovId) {
    if (!this.activeStorybookHouseId || !this.town3dWorld) return;
    this.activeStorybookPovId = povId;
    if (this.activeStorybookViewMode !== 'interior') {
      this.activeStorybookViewMode = 'interior';
      this.town3dWorld.setStorybookHouseOpen(this.activeStorybookHouseId, 'interior');
    }
    if (this.options.cameraMode === 'town3d') {
      this.applyOrbitControlsBoundsForMode('town3d');
      this.snapCameraToActiveStorybookHouse();
      this.emitTown3DState(true);
      this.renderer.render(this.scene, this.camera);
    }
  }

  public toggleStorybookHouseRoof() {
    if (!this.activeStorybookHouseId || !this.town3dWorld) return;
    const nextView: StorybookHouseViewMode =
      this.activeStorybookViewMode === 'floorplan' ? 'interior' : 'floorplan';
    this.setStorybookHouseViewMode(nextView);
  }

  public exitStorybookHouse() {
    const spot = this.getActiveStorybookHouseSpot();
    this.activeStorybookHouseId = null;
    this.activeStorybookViewMode = 'interior';
    this.activeStorybookRoomId = null;
    this.activeStorybookPovId = 'front';
    this.town3dWorld?.setStorybookHouseOpen(null, 'exterior');
    this.townClickTarget = null;
    this.camera.fov = 46;
    this.camera.near = 0.45;
    this.camera.updateProjectionMatrix();

    if (spot) {
      const outX = spot.entranceX - spot.x;
      const outZ = spot.entranceZ - spot.z;
      const dist = Math.hypot(outX, outZ) || 1;
      const yaw = Math.atan2(outX, outZ);
      this.townWalkState = {
        x: spot.entranceX,
        z: spot.entranceZ,
        yaw,
        vx: 0,
        vz: 0,
        speed: 0,
        walkCycle: 0,
        isMoving: false,
      };
      const groundY = getTownGroundHeightAt(spot.entranceX, spot.entranceZ);
      const primary = this.getPrimaryTownActor();
      if (primary) {
        primary.wrapper.position.set(spot.entranceX, groundY, spot.entranceZ);
        primary.wrapper.rotation.set(0, yaw, 0);
      }
      this.town3dWorld?.setPlayerShadowPos(spot.entranceX, spot.entranceZ, 0, groundY);
      if (this.options.cameraMode === 'town3d') {
        this.applyOrbitControlsBoundsForMode('town3d');
        const isBackRow = spot.z < -30 || spot.z > 28;
        this.snapTownCameraToPlayer(
          'follow',
          {x: outX / dist, z: outZ / dist},
          isBackRow ? 5.2 : 10.6,
          isBackRow ? 3.2 : 2.85,
        );
        this.emitTown3DState(true);
        this.renderer.render(this.scene, this.camera);
      }
      this.drainTownGlbQueue();
      return;
    }

    if (this.options.cameraMode === 'town3d') {
      this.applyOrbitControlsBoundsForMode('town3d');
      this.emitTown3DState(true);
    }
  }

  private findClosestNearbyTownActivity(): NearbyTownActivity | null {
    if (this.townActivityMode !== 'walk' || this.activeStorybookHouseId || !this.town3dWorld) {
      return null;
    }
    const px = this.townWalkState.x;
    const pz = this.townWalkState.z;
    const candidates: NearbyTownActivity[] = [];

    // 1. Drivable Police Car proximity
    const policeDist = Math.hypot(px - this.townPoliceCarState.x, pz - this.townPoliceCarState.z);
    if (policeDist <= 4.3) {
      candidates.push({
        kind: 'police_car',
        id: 'police_car',
        label: 'Mobil Polisi Halo',
        actionLabel: 'Naik Mobil Polisi (E)',
        accentHex: '#4FA3F7',
        distance: policeDist,
      });
    }

    const fireDist = Math.hypot(px - this.townFireTruckState.x, pz - this.townFireTruckState.z);
    if (fireDist <= 5) candidates.push({
      kind: 'fire_truck', id: 'fire_truck', label: 'Mobil Pemadam',
      actionLabel: 'Naik Mobil Pemadam (E)', accentHex: '#E45C43', distance: fireDist,
    });

    // 2. City Bus OR Halte Bis proximity
    const busPose = this.town3dWorld.getBusWorldPose();
    const busDist = Math.hypot(px - busPose.x, pz - busPose.z);
    const halteDist = Math.hypot(px - BUS_STOP_X, pz - 3.2);
    const minBusDist = Math.min(busDist, halteDist);
    if (busDist <= 5.4 || halteDist <= 3.8) {
      candidates.push({
        kind: 'city_bus',
        id: 'city_bus',
        label: 'Bis Kota Halo',
        actionLabel: 'Naik Bis Kota (E)',
        accentHex: '#F7C948',
        distance: minBusDist,
      });
    }

    // 3. Dino Playground 4 Attractions proximity
    const nearbyDino = findNearbyDinoAttraction(px, pz);
    if (nearbyDino) {
      candidates.push({
        kind: 'dino_attraction',
        id: nearbyDino.attraction.id,
        label: nearbyDino.attraction.label,
        actionLabel: `Main ${nearbyDino.attraction.label} (E)`,
        accentHex: nearbyDino.attraction.accentHex,
        distance: nearbyDino.distance,
      });
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.distance - b.distance);
    return candidates[0];
  }

  private positionPlayerInPoliceCar() {
    const st = this.townPoliceCarState;
    const fwdX = Math.sin(st.yaw);
    const fwdZ = Math.cos(st.yaw);
    // Seat Popo cleanly in the open cockpit slightly behind dashboard (local z = -0.22, y = 0.68)
    const seatX = st.x - fwdX * 0.22;
    const seatZ = st.z - fwdZ * 0.22;
    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(seatX, 0.68, seatZ);
      primary.wrapper.rotation.set(0, st.yaw, -st.steerAngle * 0.14);
      primary.wrapper.scale.set(0.92, 0.92, 0.92);
    }
    this.townWalkState.x = st.x;
    this.townWalkState.z = st.z;
    this.townWalkState.yaw = st.yaw;
    this.townWalkState.isMoving = st.isDriving;
    this.town3dWorld?.setPlayerShadowPos(st.x, st.z, 0, -5);
  }

  private positionPlayerInFireTruck() {
    const st = this.townFireTruckState;
    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(st.x - Math.sin(st.yaw) * 0.2, 1.04, st.z - Math.cos(st.yaw) * 0.2);
      primary.wrapper.rotation.set(0, st.yaw, -st.steerAngle * 0.08);
      primary.wrapper.scale.setScalar(0.92);
    }
    this.townWalkState.x = st.x;
    this.townWalkState.z = st.z;
    this.townWalkState.yaw = st.yaw;
    this.townWalkState.isMoving = st.isDriving;
    this.town3dWorld?.setPlayerShadowPos(st.x, st.z, 0, -5);
  }

  public enterFireTruck() {
    if (this.options.cameraMode !== 'town3d') return;
    if (this.townActivityMode !== 'walk') this.stopTownActivity();
    const world = this.ensureTown3DWorld();
    if (this.activeStorybookHouseId) this.exitStorybookHouse();
    this.townAudio.stopAll();
    this.townPoliceSirenOn = false;
    this.townActivityMode = 'fire_truck';
    this.activeDinoAttractionId = null;
    this.townClickTarget = null;
    this.townCameraView = 'follow';
    this.townFireSirenOn = true;
    this.townAudio.startFireSiren();
    world.updatePlayerFireTruck(this.townFireTruckState, true, this.townElapsedSec);
    this.positionPlayerInFireTruck();
    const st = this.townFireTruckState;
    const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw);
    this.controls.target.set(st.x + fx * 1.4, 1.5, st.z + fz * 1.4);
    this.camera.position.set(st.x - fx * 8 - fz * 2.5, 4.3, st.z - fz * 8 + fx * 2.5);
    this.controls.update();
    this.markSoftwareGlDirty(2);
    this.emitTown3DState(true);
  }

  public toggleFireSiren() {
    this.townFireSirenOn = !this.townFireSirenOn;
    if (this.townFireSirenOn) this.townAudio.startFireSiren();
    else this.townAudio.stopFireSiren();
    this.town3dWorld?.updatePlayerFireTruck(this.townFireTruckState, this.townFireSirenOn, this.townElapsedSec);
    this.emitTown3DState(true);
  }

  public toggleFireLadder() {
    this.townFireLadderSpin = !this.townFireLadderSpin;
    this.emitTown3DState(true);
  }

  private positionPlayerOnCityBus() {
    if (!this.town3dWorld) return;
    const bus = this.town3dWorld.getBusWorldPose();
    const fwdX = Math.sin(bus.yaw);
    const fwdZ = Math.cos(bus.yaw);
    // Seat Popo visibly on the sunny Open-Top Sightseeing Deck ("Dek Wisata") at local (0, 2.74, 0.92)!
    const riderX = bus.x + fwdX * 0.92;
    const riderZ = bus.z + fwdZ * 0.92;
    const bounceY = bus.speed > 0.2 ? Math.abs(Math.sin(this.townElapsedSec * 11)) * 0.024 : 0;
    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(riderX, 2.76 + bounceY, riderZ);
      primary.wrapper.rotation.set(0, bus.yaw, Math.sin(this.townElapsedSec * 3.5) * 0.04);
      primary.wrapper.scale.set(0.92, 0.92, 0.92);
    }
    this.townWalkState.x = riderX;
    this.townWalkState.z = riderZ;
    this.townWalkState.yaw = bus.yaw;
    this.townWalkState.isMoving = bus.speed > 0.2;
    this.town3dWorld.setPlayerShadowPos(riderX, riderZ, 0, -5);
  }

  private applyDinoPlayPoseToScene() {
    if (!this.activeDinoAttractionId || !this.town3dWorld) return;
    const pose = evaluateDinoPlayPose(this.activeDinoAttractionId, this.dinoPlayElapsedSec);
    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(pose.x, pose.y, pose.z);
      primary.wrapper.rotation.set(pose.pitch, pose.yaw, pose.roll);
      const sxz = 1 / Math.sqrt(Math.max(0.65, pose.scaleY));
      primary.wrapper.scale.set(sxz, pose.scaleY, sxz);
    }
    this.townWalkState.x = pose.x;
    this.townWalkState.z = pose.z;
    this.townWalkState.yaw = pose.yaw;
    this.townWalkState.isMoving = true;
    this.town3dWorld.updateDinoPlayground(
      this.activeDinoAttractionId,
      pose.rigPhase,
      this.townElapsedSec,
    );
    this.town3dWorld.setPlayerShadowPos(pose.x, pose.z, Math.max(0, pose.y - 0.12), 0.12);
  }

  public enterPoliceCar() {
    if (this.options.cameraMode !== 'town3d') return;
    if (this.townActivityMode === 'fire_truck') this.stopTownActivity();
    const world = this.ensureTown3DWorld();
    if (this.activeStorybookHouseId) {
      this.exitStorybookHouse();
    }
    this.townAudio.stopBusAmbience();
    this.townActivityMode = 'police_car';
    this.activeDinoAttractionId = null;
    this.townClickTarget = null;
    this.townCameraView = 'follow';
    this.townPoliceSirenOn = true;
    this.townAudio.startPoliceSiren();
    this.townAudio.playPoliceHorn();

    world.updatePlayerPoliceCar(this.townPoliceCarState, true, this.townElapsedSec);
    this.positionPlayerInPoliceCar();

    const st = this.townPoliceCarState;
    const fwdX = Math.sin(st.yaw);
    const fwdZ = Math.cos(st.yaw);
    const rightX = Math.cos(st.yaw);
    const rightZ = -Math.sin(st.yaw);
    // Warm unobstructed 3/4 rear-left chase view showing convertible Police Car, Popo driving, flashing roof beacons & road ahead!
    this.controls.target.set(st.x + fwdX * 1.4, 1.25, st.z + fwdZ * 1.4);
    this.camera.position.set(
      st.x - fwdX * 6.8 - rightX * 2.5,
      3.55,
      st.z - fwdZ * 6.8 - rightZ * 2.5,
    );
    this.controls.update();
    this.markSoftwareGlDirty(2);
    this.emitTown3DState(true);
    this.renderer.render(this.scene, this.camera);
  }

  public togglePoliceSiren() {
    this.townPoliceSirenOn = !this.townPoliceSirenOn;
    if (this.townPoliceSirenOn) {
      this.townAudio.startPoliceSiren();
    } else {
      this.townAudio.stopPoliceSiren();
    }
    this.town3dWorld?.updatePlayerPoliceCar(
      this.townPoliceCarState,
      this.townPoliceSirenOn,
      this.townElapsedSec,
    );
    this.markSoftwareGlDirty(2);
    this.emitTown3DState(true);
    if (this.options.cameraMode === 'town3d') {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public honkVehicleHorn() {
    if (this.townActivityMode === 'fire_truck') {
      this.townAudio.playFireHorn();
    } else if (this.townActivityMode === 'city_bus') {
      this.townAudio.playBusHorn();
    } else {
      this.townAudio.playPoliceHorn();
    }
  }

  public enterCityBus() {
    if (this.options.cameraMode !== 'town3d') return;
    if (this.townActivityMode === 'fire_truck') this.stopTownActivity();
    const world = this.ensureTown3DWorld();
    if (this.activeStorybookHouseId) {
      this.exitStorybookHouse();
    }
    this.townAudio.stopPoliceSiren();
    this.townPoliceSirenOn = false;
    this.townActivityMode = 'city_bus';
    this.activeDinoAttractionId = null;
    this.townClickTarget = null;
    this.townCameraView = 'follow';
    this.townAudio.startBusAmbience();
    this.townAudio.playBusDoorChime();

    this.positionPlayerOnCityBus();
    this.snapCameraToCityBus();
    this.markSoftwareGlDirty(2);
    this.emitTown3DState(true);
    this.renderer.render(this.scene, this.camera);
  }

  private snapCameraToCityBus() {
    if (!this.town3dWorld) return;
    const bus = this.town3dWorld.getBusWorldPose();
    const fwdX = Math.sin(bus.yaw);
    const fwdZ = Math.cos(bus.yaw);
    const rightX = Math.cos(bus.yaw);
    const rightZ = -Math.sin(bus.yaw);

    if (this.townBusCameraMode === 'window') {
      // Cozy sightseeing passenger over-the-shoulder view looking down the avenue from the open deck!
      const riderX = bus.x + fwdX * 0.92;
      const riderZ = bus.z + fwdZ * 0.92;
      this.controls.target.set(riderX + fwdX * 8.5, 2.55, riderZ + fwdZ * 8.5);
      this.camera.position.set(
        riderX - fwdX * 2.1 + rightX * 0.65,
        4.1,
        riderZ - fwdZ * 2.1 + rightZ * 0.65,
      );
    } else {
      // Hero front-3/4 sightseeing view showing Popo's cheerful face on the upper deck + iconic BIS KOTA windshield & headlights!
      this.controls.target.set(bus.x + fwdX * 0.9, 2.25, bus.z + fwdZ * 0.9);
      this.camera.position.set(
        bus.x + fwdX * 6.4 - rightX * 5.6,
        4.65,
        bus.z + fwdZ * 6.4 - rightZ * 5.6,
      );
    }
    this.controls.update();
  }

  public toggleBusCameraMode() {
    this.townBusCameraMode = this.townBusCameraMode === 'chase' ? 'window' : 'chase';
    if (this.townActivityMode === 'city_bus') {
      this.snapCameraToCityBus();
      this.markSoftwareGlDirty(2);
      this.renderer.render(this.scene, this.camera);
    }
    this.emitTown3DState(true);
  }

  public teleportToDinoPlayground() {
    if (this.options.cameraMode !== 'town3d') return;
    this.ensureTown3DWorld();
    if (this.activeStorybookHouseId) {
      this.exitStorybookHouse();
    }
    this.townAudio.stopAll();
    this.townPoliceSirenOn = false;
    this.townActivityMode = 'walk';
    this.activeDinoAttractionId = null;
    this.townClickTarget = null;
    this.prioritizeTownGlbLoad('dino_park');

    const pg = TOWN3D_DINO_PLAYGROUND_ZONE;
    this.townHasSpawnedOnce = true;
    this.townWalkState = {
      x: pg.spawnX,
      z: pg.spawnZ,
      yaw: pg.facingYaw,
      vx: 0,
      vz: 0,
      speed: 0,
      walkCycle: 0,
      isMoving: false,
    };
    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(pg.spawnX, 0.1, pg.spawnZ);
      primary.wrapper.rotation.set(0, pg.facingYaw, 0);
      primary.wrapper.scale.set(1, 1, 1);
    }
    this.town3dWorld?.setPlayerShadowPos(pg.spawnX, pg.spawnZ, 0, 0.1);
    // Frame the sunny Rainbow Playground Dino courtyard & all 4 colorful attractions ahead cleanly inside the yard!
    this.townCameraView = 'follow';
    this.controls.target.set(pg.x + 0.6, 1.35, pg.z - 0.3);
    this.camera.position.set(pg.spawnX - 5.2, 4.9, pg.spawnZ + 6.4);
    this.controls.update();
    this.markSoftwareGlDirty(2);
    this.emitTown3DState(true);
    this.renderer.render(this.scene, this.camera);
  }

  public startDinoAttraction(attractionId: DinoAttractionId) {
    if (this.options.cameraMode !== 'town3d') return;
    this.ensureTown3DWorld();
    if (this.activeStorybookHouseId) {
      this.exitStorybookHouse();
    }
    this.townAudio.stopAll();
    this.townPoliceSirenOn = false;
    this.townActivityMode = 'dino_play';
    this.activeDinoAttractionId = attractionId;
    this.townClickTarget = null;
    // Start slightly mid-motion so Popo is immediately visible sliding/swinging/bouncing!
    this.dinoPlayElapsedSec =
      attractionId === 'dino_slide'
        ? 1.95
        : attractionId === 'dino_swing'
          ? 0.65
          : attractionId === 'dino_trampoline'
            ? 0.72
            : 0.4;
    this.townAudio.playDinoPlaygroundSfx(attractionId);
    this.applyDinoPlayPoseToScene();

    const attr =
      DINO_PLAYGROUND_ATTRACTIONS.find((a) => a.id === attractionId) ??
      DINO_PLAYGROUND_ATTRACTIONS[0];
    this.townCameraView = 'follow';
    // Tailored unobstructed courtyard camera for each attraction (never blocked by the West entrance arch!)
    if (attractionId === 'dino_slide') {
      this.controls.target.set(attr.x + 0.1, 1.45, attr.z + 0.35);
      this.camera.position.set(attr.x + 3.4, 3.25, attr.z + 5.6);
    } else if (attractionId === 'dino_swing') {
      this.controls.target.set(attr.x, 1.5, attr.z);
      this.camera.position.set(attr.x - 3.6, 3.05, attr.z + 5.2);
    } else if (attractionId === 'dino_rider') {
      this.controls.target.set(attr.x, 1.15, attr.z);
      this.camera.position.set(attr.x + 3.8, 2.75, attr.z + 3.6);
    } else {
      this.controls.target.set(attr.x, 1.45, attr.z);
      this.camera.position.set(attr.x - 4.0, 3.15, attr.z + 4.1);
    }
    this.controls.update();
    this.markSoftwareGlDirty(2);
    this.emitTown3DState(true);
    this.renderer.render(this.scene, this.camera);
  }

  public stopTownActivity() {
    if (this.townActivityMode === 'walk') return;
    const prevMode = this.townActivityMode;
    this.townAudio.stopAll();
    this.townPoliceSirenOn = false;
    this.townFireSirenOn = false;
    this.townActivityMode = 'walk';
    this.townPoliceCarState = {
      ...this.townPoliceCarState,
      speed: 0,
      isDriving: false,
    };

    let alightPos = {
      x: this.townWalkState.x,
      z: this.townWalkState.z,
      yaw: this.townWalkState.yaw,
    };
    if (prevMode === 'police_car') {
      alightPos = findSafeVehicleAlightPos(
        this.townPoliceCarState.x,
        this.townPoliceCarState.z,
        this.townPoliceCarState.yaw,
        2.3,
        this.townColliders,
      );
    } else if (prevMode === 'fire_truck') {
      alightPos = findSafeVehicleAlightPos(this.townFireTruckState.x, this.townFireTruckState.z,
        this.townFireTruckState.yaw, 2.8, this.townColliders);
      this.townFireTruckState = {...this.townFireTruckState, speed: 0, isDriving: false};
      this.town3dWorld?.updatePlayerFireTruck(this.townFireTruckState, false, this.townElapsedSec);
    } else if (prevMode === 'city_bus' && this.town3dWorld) {
      const bus = this.town3dWorld.getBusWorldPose();
      alightPos = findSafeVehicleAlightPos(
        bus.x,
        bus.z,
        bus.yaw,
        2.75,
        this.townColliders,
      );
    } else if (prevMode === 'dino_play' && this.activeDinoAttractionId) {
      const attr = DINO_PLAYGROUND_ATTRACTIONS.find((a) => a.id === this.activeDinoAttractionId);
      if (attr) {
        // Step cleanly toward the open center of the Playground Dino courtyard
        const toCenterX = TOWN3D_DINO_PLAYGROUND_ZONE.x - attr.x;
        const toCenterZ = TOWN3D_DINO_PLAYGROUND_ZONE.z - attr.z;
        const dist = Math.hypot(toCenterX, toCenterZ) || 1;
        alightPos = {
          x: attr.x + (toCenterX / dist) * 2.1,
          z: attr.z + (toCenterZ / dist) * 2.1,
          yaw: Math.atan2(toCenterX, toCenterZ),
        };
      }
    }

    this.activeDinoAttractionId = null;
    this.townWalkState = {
      x: alightPos.x,
      z: alightPos.z,
      yaw: alightPos.yaw,
      vx: 0,
      vz: 0,
      speed: 0,
      walkCycle: 0,
      isMoving: false,
    };

    const groundY = isInsideDinoPlayground(alightPos.x, alightPos.z, 0.2)
      ? 0.1
      : getTownGroundHeightAt(alightPos.x, alightPos.z);
    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(alightPos.x, groundY, alightPos.z);
      primary.wrapper.rotation.set(0, alightPos.yaw, 0);
      primary.wrapper.scale.set(1, 1, 1);
    }
    this.town3dWorld?.updatePlayerPoliceCar(this.townPoliceCarState, false, this.townElapsedSec);
    this.town3dWorld?.setPlayerShadowPos(alightPos.x, alightPos.z, 0, groundY);

    if (this.options.cameraMode === 'town3d') {
      this.snapTownCameraToPlayer('follow');
      this.markSoftwareGlDirty(2);
      this.emitTown3DState(true);
      this.renderer.render(this.scene, this.camera);
    }
  }

  private emitTown3DState(force = false) {
    if (this.options.cameraMode !== 'town3d') return;
    const now = performance.now();
    const activeStoryHouse = this.getActiveStorybookHouseSpot();
    const activeBounds =
      activeStoryHouse && this.town3dWorld
        ? this.town3dWorld.getStorybookHouseInteriorBounds(activeStoryHouse.id)
        : null;
    const activeRooms = activeBounds?.rooms ?? [];
    const liveRoom = activeBounds
      ? findStorybookRoomAt(activeBounds.rooms, this.townWalkState.x, this.townWalkState.z)
      : null;
    if (liveRoom) {
      this.activeStorybookRoomId = liveRoom.id;
    }
    const nearby =
      activeStoryHouse || this.townActivityMode !== 'walk'
        ? null
        : findNearbyTownLandmark(this.townWalkState.x, this.townWalkState.z);
    const nearbyStory =
      activeStoryHouse || nearby || this.townActivityMode !== 'walk'
        ? null
        : findNearbyStorybookHouse(this.townWalkState.x, this.townWalkState.z);
    const nearbyActivity = this.findClosestNearbyTownActivity();
    const inDinoPlayground =
      this.townActivityMode === 'dino_play' ||
      (!activeStoryHouse &&
        this.townActivityMode === 'walk' &&
        isInsideDinoPlayground(this.townWalkState.x, this.townWalkState.z));
    const activeDinoAttr = this.activeDinoAttractionId
      ? DINO_PLAYGROUND_ATTRACTIONS.find((a) => a.id === this.activeDinoAttractionId) ?? null
      : null;

    const nearbyId = nearby?.landmark.id ?? null;
    const nearbyStoryId = nearbyStory?.house.id ?? null;
    const liveRoomId = liveRoom?.id ?? null;
    const activityKey = `${this.townActivityMode}|${this.townPoliceSirenOn}|${this.townFireSirenOn}|${this.townFireLadderSpin}|${this.townBusCameraMode}|${this.activeDinoAttractionId ?? ''}|${nearbyActivity?.id ?? ''}|${inDinoPlayground}`;
    if (
      !force &&
      now - this.lastTownHudEmitMs < 130 &&
      nearbyId === this.lastTownNearbyId &&
      nearbyStoryId === this.lastTownStoryNearbyId &&
      liveRoomId === this.lastTownStoryRoomId &&
      activityKey === this.lastTownActivityKey
    ) {
      return;
    }
    this.lastTownHudEmitMs = now;
    this.lastTownNearbyId = nearbyId;
    this.lastTownStoryNearbyId = nearbyStoryId;
    this.lastTownStoryRoomId = liveRoomId;
    this.lastTownActivityKey = activityKey;

    const districtLabel = activeStoryHouse
      ? liveRoom
        ? `${activeStoryHouse.label} · ${liveRoom.label}`
        : `Di Dalam ${activeStoryHouse.label}`
      : this.townActivityMode === 'fire_truck'
        ? `Mobil Pemadam - ${getTownDistrictLabelAt(this.townWalkState.x, this.townWalkState.z)}`
      : this.townActivityMode === 'police_car'
        ? `Patroli Mobil Polisi · ${getTownDistrictLabelAt(this.townWalkState.x, this.townWalkState.z)}`
        : this.townActivityMode === 'city_bus'
          ? 'Naik Bis Kota Halo · Tur Keliling Jalan Utama'
          : activeDinoAttr
            ? `Playground Dino · ${activeDinoAttr.label}`
            : inDinoPlayground
              ? 'Playground Dino Pelangi'
              : getTownDistrictLabelAt(this.townWalkState.x, this.townWalkState.z);

    const speedKmh =
      this.townActivityMode === 'fire_truck' ? Math.round(Math.abs(this.townFireTruckState.speed) * 3.6) :
      this.townActivityMode === 'police_car'
        ? Math.round(Math.abs(this.townPoliceCarState.speed) * 3.6)
        : this.townActivityMode === 'city_bus' && this.town3dWorld
          ? Math.round(Math.abs(this.town3dWorld.getBusWorldPose().speed) * 3.6)
          : 0;

    this.callbacks.onTown3DStateChange?.({
      x: Math.round(this.townWalkState.x * 10) / 10,
      z: Math.round(this.townWalkState.z * 10) / 10,
      isMoving: this.townWalkState.isMoving,
      districtLabel,
      nearbyLandmark: nearby?.landmark ?? null,
      nearbyStorybookHouse: nearbyStory?.house ?? null,
      activeStorybookHouse: activeStoryHouse,
      activeStorybookRoofOpen: this.activeStorybookViewMode === 'floorplan',
      activeStorybookViewMode: this.activeStorybookViewMode,
      activeStorybookRooms: activeRooms,
      activeStorybookRoomId: this.activeStorybookRoomId,
      activeStorybookPovId: this.activeStorybookPovId,
      cameraView: this.townCameraView,
      activityMode: this.townActivityMode,
      policeSirenOn: this.townPoliceSirenOn,
      fireSirenOn: this.townFireSirenOn,
      fireLadderSpin: this.townFireLadderSpin,
      vehicleSpeedKmh: speedKmh,
      busCameraMode: this.townBusCameraMode,
      nearbyActivity,
      activeDinoAttractionId: this.activeDinoAttractionId,
      activeDinoAttractionLabel: activeDinoAttr?.label ?? null,
      inDinoPlayground,
    });
  }

  public setTownWalkInput(moveX: number, moveZ: number, sprint = false) {
    this.townVirtualInput = {x: moveX, z: moveZ, sprint};
    this.markSoftwareGlDirty(2);
    if (Math.hypot(moveX, moveZ) > 0.05) {
      this.townClickTarget = null;
    }
  }

  public setTownCameraView(view: 'follow' | 'overview') {
    if (this.options.cameraMode !== 'town3d') return;
    if (this.activeStorybookHouseId && view === 'overview') {
      this.exitStorybookHouse();
    }
    this.snapTownCameraToPlayer(view);
    this.emitTown3DState(true);
    this.renderer.render(this.scene, this.camera);
    this.softwareGlDirtyFrames = 0;
  }

  public teleportTownToLandmark(landmarkId: string) {
    this.markSoftwareGlDirty(2);
    if (this.townActivityMode !== 'walk') {
      this.stopTownActivity();
    }
    if (this.activeStorybookHouseId) {
      this.activeStorybookHouseId = null;
      this.activeStorybookViewMode = 'interior';
      this.activeStorybookRoomId = null;
      this.activeStorybookPovId = 'front';
      this.town3dWorld?.setStorybookHouseOpen(null, 'exterior');
      this.camera.fov = 46;
      this.camera.near = 0.45;
      this.camera.updateProjectionMatrix();
      if (this.options.cameraMode === 'town3d') {
        this.applyOrbitControlsBoundsForMode('town3d');
      }
    }
    const neighborhoodWarp = TOWN3D_STORYBOOK_NEIGHBORHOOD_WARPS.find(
      (item) => item.id === landmarkId,
    );
    const storyHouseSpot = TOWN3D_STORYBOOK_HOUSE_SPOTS.find((item) => item.id === landmarkId);
    const customSpot =
      landmarkId === TOWN3D_HARBOR_MARKET_SPOT.id
        ? TOWN3D_HARBOR_MARKET_SPOT
        : landmarkId === TOWN3D_DINO_PARK_SPOT.id
          ? TOWN3D_DINO_PARK_SPOT
          : landmarkId === TOWN3D_FORTRESS_SPOT.id
            ? TOWN3D_FORTRESS_SPOT
            : neighborhoodWarp ?? storyHouseSpot ?? null;
    const targetSpot = customSpot
      ? {
          x: customSpot.x,
          z: customSpot.z,
          entranceX: customSpot.entranceX,
          entranceZ: customSpot.entranceZ,
          facingYaw: customSpot.facingYaw,
        }
      : TOWN3D_LANDMARKS.find((item) => item.id === landmarkId);
    if (!targetSpot) return;
    if (neighborhoodWarp) {
      const districtHouses = TOWN3D_STORYBOOK_HOUSE_SPOTS.filter(
        (h) => h.neighborhood === neighborhoodWarp.neighborhood,
      ).map((h) => h.id);
      this.prioritizeTownGlbBatch(districtHouses);
    } else if (storyHouseSpot) {
      const peerHouses = TOWN3D_STORYBOOK_HOUSE_SPOTS.filter(
        (h) => h.neighborhood === storyHouseSpot.neighborhood && h.id !== storyHouseSpot.id,
      ).map((h) => h.id);
      this.prioritizeTownGlbBatch([storyHouseSpot.id, ...peerHouses]);
    } else if (landmarkId === 'pin_home') {
      // Pre-stream immediate neighbors right beside Rumah Halo when warping home!
      const nearestNeighbors = TOWN3D_STORYBOOK_HOUSE_SPOTS.filter(
        (h) => h.neighborhood === 'tetangga_utara',
      ).map((h) => h.id);
      this.prioritizeTownGlbBatch(nearestNeighbors);
    } else {
      this.prioritizeTownGlbLoad(this.resolveTownGlbKey(landmarkId));
    }
    const outX = targetSpot.entranceX - targetSpot.x;
    const outZ = targetSpot.entranceZ - targetSpot.z;
    const yaw = Math.hypot(outX, outZ) > 0.1 ? Math.atan2(outX, outZ) : targetSpot.facingYaw;
    this.townHasSpawnedOnce = true;
    this.townWalkState = {
      x: targetSpot.entranceX,
      z: targetSpot.entranceZ,
      yaw,
      vx: 0,
      vz: 0,
      speed: 0,
      walkCycle: 0,
      isMoving: false,
    };
    this.townClickTarget = null;
    const groundY = getTownGroundHeightAt(this.townWalkState.x, this.townWalkState.z);
    const primary = this.getPrimaryTownActor();
    if (primary) {
      primary.wrapper.position.set(this.townWalkState.x, groundY, this.townWalkState.z);
      primary.wrapper.rotation.set(0, this.townWalkState.yaw, 0);
    }
    this.town3dWorld?.setPlayerShadowPos(this.townWalkState.x, this.townWalkState.z, 0, groundY);
    if (this.options.cameraMode === 'town3d') {
      // Position camera on the welcoming outer side looking across Popo right at the landmark facade & open sky
      const dist = Math.hypot(outX, outZ);
      const camBack = dist > 0.1 ? {x: outX / dist, z: outZ / dist} : {x: 0, z: 1};
      const isBackRowHouse = Boolean(storyHouseSpot && (storyHouseSpot.z < -30 || storyHouseSpot.z > 28));
      this.snapTownCameraToPlayer(
        'follow',
        camBack,
        isBackRowHouse ? 5.2 : 10.6,
        isBackRowHouse ? 3.2 : 2.85,
      );
      this.emitTown3DState(true);
      this.renderer.render(this.scene, this.camera);
    }
  }

  private handleTownKeyDown = (event: KeyboardEvent) => {
    const canWalkTown = this.options.cameraMode === 'town3d';
    const canWalkHaloHouse =
      this.options.cameraMode === 'full3d' &&
      this.isHaloHouseActive &&
      !this.activeOneShot &&
      !this.directorIsPlaying;
    if (!canWalkTown && !canWalkHaloHouse) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    const code = event.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight'
    ) {
      if (code.startsWith('Arrow')) event.preventDefault();
      this.townKeysDown.add(code);
      this.townClickTarget = null;
      this.haloHouseClickTarget = null;
      this.markSoftwareGlDirty(2);
      return;
    }
    if (canWalkTown && code === 'Escape' && !event.repeat) {
      if (this.townActivityMode !== 'walk') {
        event.preventDefault();
        this.stopTownActivity();
        return;
      }
      if (this.activeStorybookHouseId) {
        event.preventDefault();
        this.exitStorybookHouse();
        return;
      }
    }
    if (canWalkTown && code === 'KeyL' && !event.repeat && this.townActivityMode === 'fire_truck') {
      event.preventDefault();
      this.toggleFireLadder();
      return;
    }
    if (canWalkTown && code === 'KeyH' && !event.repeat) {
      if (this.townActivityMode === 'police_car' || this.townActivityMode === 'fire_truck' || this.townActivityMode === 'city_bus') {
        event.preventDefault();
        this.honkVehicleHorn();
        return;
      }
    }
    if (canWalkTown && (code === 'KeyE' || code === 'Enter') && !event.repeat) {
      if (this.townActivityMode !== 'walk') {
        event.preventDefault();
        this.stopTownActivity();
        return;
      }
      if (this.activeStorybookHouseId) {
        event.preventDefault();
        this.exitStorybookHouse();
        return;
      }
      const nearbyAct = this.findClosestNearbyTownActivity();
      if (nearbyAct) {
        event.preventDefault();
        if (nearbyAct.kind === 'fire_truck') {
          this.enterFireTruck();
        } else if (nearbyAct.kind === 'police_car') {
          this.enterPoliceCar();
        } else if (nearbyAct.kind === 'city_bus') {
          this.enterCityBus();
        } else {
          this.startDinoAttraction(nearbyAct.id as DinoAttractionId);
        }
        return;
      }
      const nearby = findNearbyTownLandmark(this.townWalkState.x, this.townWalkState.z);
      if (nearby) {
        event.preventDefault();
        this.callbacks.onTown3DEnterLandmark?.(nearby.landmark);
        return;
      }
      const nearbyStory = findNearbyStorybookHouse(this.townWalkState.x, this.townWalkState.z);
      if (nearbyStory) {
        event.preventDefault();
        this.enterStorybookHouse(nearbyStory.house.id);
      }
    }
  };

  private handleTownKeyUp = (event: KeyboardEvent) => {
    this.townKeysDown.delete(event.code);
  };

  private handleTownWindowBlur = () => {
    this.townKeysDown.clear();
    this.townVirtualInput = {x: 0, z: 0, sprint: false};
  };

  private syncOrbitBackdropPlane() {
    const mat = this.orbitBackdropPlane.material as THREE.MeshBasicMaterial;
    mat.map = this.activeBgTexture;
    mat.needsUpdate = true;

    const isOrbit = this.options.cameraMode === 'orbit3d';
    const isPano = this.options.cameraMode === 'panorama360';
    const isFull3D = this.options.cameraMode === 'full3d';
    const isTown3D = this.options.cameraMode === 'town3d';
    const isBedTossOrbit = isOrbit && this.activeOneShot === 'bed_toss';
    const showPlane = isOrbit && Boolean(this.activeBgTexture);
    // In bed_toss Shot 4 (Dutch-angle ceiling flight), hide the flat 2D poster plane so only the seamless 3D striped walls + cream ceiling + lamp appear
    this.orbitBackdropPlane.visible = showPlane && !isBedTossOrbit;
    this.orbitEnclosureGroup.visible = showPlane;
    this.orbitFloorPlane.visible = isOrbit;
    this.activeHybridSet?.setCameraMode(isOrbit);

    if (isTown3D) {
      this.hideAllFull3DRooms();
      this.panorama360Group.visible = false;
      if (this.town3dWorld) {
        this.town3dWorld.group.visible = true;
      }
      return;
    }
    if (this.town3dWorld) {
      this.town3dWorld.group.visible = false;
    }

    if (isFull3D) {
      this.panorama360Group.visible = false;
      this.syncFull3DStage(false);
      return;
    }
    this.hideAllFull3DRooms();

    if (isPano) {
      this.syncPanorama360Stage(false);
      return;
    }
    this.panorama360Group.visible = false;

    if (isOrbit) {
      const activePlate = ROOM_PLATES.find((p) => p.id === this.options.roomPlateId);
      const palette = activePlate?.orbitPalette ?? {bg: 0xe4f0c4, floor: 0xf4c77e};
      const tod = computeTimeOfDayEffect(
        this.options.timeOfDay ?? DEFAULT_TIME_OF_DAY_SETTINGS,
        isOutdoorRoom(this.options.roomPlateId),
      );
      if (!(this.scene.background instanceof THREE.Color)) {
        this.scene.background = new THREE.Color(palette.bg);
      } else {
        this.scene.background.setHex(palette.bg);
      }
      this.scene.background.multiply(new THREE.Color(tod.threeLights.orbitBgTintHex));
      const floorMat = this.orbitFloorPlane.material as THREE.MeshBasicMaterial;
      const floorTex = this.getOrCreateFloorTexture(this.options.roomPlateId);
      if (floorMat.map !== floorTex) {
        floorMat.map = floorTex;
        floorMat.color.setHex(0xffffff);
        floorMat.needsUpdate = true;
      }
    } else {
      this.scene.background = null;
    }

    if (!showPlane) return;

    // Position the 3D Image-as-Planes wall right behind the doors/sofa at z = -2.06
    const planeZ = -2.06;
    const lensScale = this.options.cameraLensMm / 50;
    const fovRad = THREE.MathUtils.degToRad(focalLengthToFovDeg(this.options.cameraLensMm));
    const camDistAtZ = 8.8 * lensScale - planeZ;
    const frustumH = 2 * camDistAtZ * Math.tan(fovRad * 0.5);
    const viewAspect = Math.max(this.container.clientWidth, 1) / Math.max(this.container.clientHeight, 1);
    const frustumW = frustumH * viewAspect;

    let planeW: number;
    let planeH: number;
    if (this.options.bgFit === 'contain') {
      if (viewAspect > this.activeBgAspect) {
        planeH = frustumH;
        planeW = planeH * this.activeBgAspect;
      } else {
        planeW = frustumW;
        planeH = planeW / this.activeBgAspect;
      }
    } else {
      if (viewAspect > this.activeBgAspect) {
        planeW = frustumW;
        planeH = planeW / this.activeBgAspect;
      } else {
        planeH = frustumH;
        planeW = planeH * this.activeBgAspect;
      }
    }

    const centerY = 0.72 + planeZ * (0.83 / 8.8);
    this.orbitBackdropPlane.position.set(0, centerY, planeZ);
    this.orbitBackdropPlane.scale.set(planeW, planeH, 1);

    // Sync seamless 3D room wall / outdoor panorama enclosure around the backdrop plate
    const floorWorldY = this.options.groundOffsetY - 0.025;
    const layout = computeOrbitEnclosureLayout(planeW, planeH, centerY, planeZ, floorWorldY);
    const wallTex = this.getOrCreateWallTexture(this.options.roomPlateId);

    for (const mesh of [this.orbitBackExtension, this.orbitLeftWall, this.orbitRightWall]) {
      const wallMat = mesh.material as THREE.MeshBasicMaterial;
      if (wallMat.map !== wallTex) {
        wallMat.map = wallTex;
        wallMat.needsUpdate = true;
      }
    }

    this.orbitBackExtension.position.set(0, layout.wallCenterY, layout.backExtensionZ);
    this.orbitBackExtension.scale.set(layout.backExtensionWidth, layout.wallHeight, 1);

    const outdoor = isOutdoorRoom(this.options.roomPlateId);
    if (outdoor) {
      // Gently splayed open-air horizon wings so outdoor scenes wrap smoothly without an indoor box
      const a = layout.outdoorWingAngleRad;
      const halfSpan = layout.sideWallDepth * 0.5;
      this.orbitLeftWall.position.set(
        -layout.sideWallX - halfSpan * Math.cos(a),
        layout.wallCenterY,
        planeZ + halfSpan * Math.sin(a),
      );
      this.orbitLeftWall.rotation.set(0, a, 0);
      this.orbitLeftWall.scale.set(layout.sideWallDepth, layout.wallHeight, 1);

      this.orbitRightWall.position.set(
        layout.sideWallX + halfSpan * Math.cos(a),
        layout.wallCenterY,
        planeZ + halfSpan * Math.sin(a),
      );
      this.orbitRightWall.rotation.set(0, -a, 0);
      this.orbitRightWall.scale.set(layout.sideWallDepth, layout.wallHeight, 1);

      this.orbitLeftCornerLine.visible = false;
      this.orbitRightCornerLine.visible = false;
      this.orbitCeilingMesh.visible = false;
      this.orbitCeilingLamp.visible = false;
    } else {
      // Indoor 90° inward-facing FrontSide side walls (back-face culled automatically from camera side)
      // During 'ball_chase' and 'bed_toss' upward ceiling cuts, frame walls & ceiling cleanly like Bluey
      const isChaseCorridor = this.activeOneShot === 'ball_chase';
      const isCeilingDrama = isChaseCorridor || this.activeOneShot === 'bed_toss';
      const wallHalfW =
        this.activeOneShot === 'bed_toss'
          ? Math.min(layout.sideWallX, 2.55)
          : isChaseCorridor
            ? Math.min(layout.sideWallX, 2.25)
            : layout.sideWallX;

      this.orbitLeftWall.position.set(-wallHalfW, layout.wallCenterY, layout.sideWallCenterZ);
      this.orbitLeftWall.rotation.set(0, Math.PI / 2, 0);
      this.orbitLeftWall.scale.set(layout.sideWallDepth, layout.wallHeight, 1);

      this.orbitRightWall.position.set(wallHalfW, layout.wallCenterY, layout.sideWallCenterZ);
      this.orbitRightWall.rotation.set(0, -Math.PI / 2, 0);
      this.orbitRightWall.scale.set(layout.sideWallDepth, layout.wallHeight, 1);

      const planeTop = centerY + planeH * 0.5;
      const cornerH = Math.max(2.4, planeTop - floorWorldY);
      const cornerCenterY = floorWorldY + cornerH * 0.5;

      this.orbitLeftCornerLine.visible = !isCeilingDrama;
      this.orbitLeftCornerLine.position.set(-wallHalfW + 0.012, cornerCenterY, planeZ + 0.006);
      this.orbitLeftCornerLine.scale.set(0.028, cornerH, 1);

      this.orbitRightCornerLine.visible = !isCeilingDrama;
      this.orbitRightCornerLine.position.set(wallHalfW - 0.012, cornerCenterY, planeZ + 0.006);
      this.orbitRightCornerLine.scale.set(0.028, cornerH, 1);

      // Warm cream ceiling + circular Bluey ceiling lamp (visible from low upward cuts; auto-culled from top-down)
      const ceilingY =
        this.activeOneShot === 'bed_toss'
          ? floorWorldY + 2.85
          : isChaseCorridor
            ? floorWorldY + 3.05
            : Math.max(floorWorldY + 3.6, planeTop + 0.15);
      this.orbitCeilingMesh.visible = true;
      const ceilingMat = this.orbitCeilingMesh.material as THREE.MeshBasicMaterial;
      ceilingMat.color.setHex(getOrbitCeilingColor(this.options.roomPlateId));
      this.orbitCeilingMesh.position.set(0, ceilingY, layout.sideWallCenterZ);
      this.orbitCeilingMesh.scale.set(wallHalfW * 2.15, layout.sideWallDepth * 1.15, 1);

      this.orbitCeilingLamp.visible = isCeilingDrama;
      if (this.activeOneShot === 'bed_toss') {
        this.orbitCeilingLamp.scale.setScalar(0.5);
        this.orbitCeilingLamp.position.set(0.52, ceilingY - 0.012, -0.35);
      } else {
        this.orbitCeilingLamp.scale.setScalar(1);
        this.orbitCeilingLamp.position.set(0, ceilingY - 0.015, 0.35);
      }
    }
  }

  private snapCameraToCalibrated25D() {
    const lensScale = this.options.cameraLensMm / 50;
    this.camera.fov = focalLengthToFovDeg(this.options.cameraLensMm);
    this.controls.target.set(0, 0.72, 0);
    this.camera.position.set(0, 0.72 + 0.83 * lensScale, 8.8 * lensScale);
    this.camera.lookAt(this.controls.target);
    this.controls.update();
    this.camTransitionActive = false;
  }

  private applyLocked25DView() {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);

    if (this.isFreeOrbitMode()) {
      this.camera.clearViewOffset();
      const identityCrop = computeLocked25DCropRect(
        {zoom: 1, offsetNormX: 0, offsetNormY: 0},
        width,
        height,
      );
      this.callbacks.onViewportTransform?.(identityCrop);
      this.updateHybridProjectionUniforms();
      return;
    }

    const crop = computeLocked25DCropRect(this.view25d, width, height);
    this.view25d = {
      zoom: crop.zoom,
      offsetNormX: crop.offsetNormX,
      offsetNormY: crop.offsetNormY,
    };

    if (Math.abs(crop.zoom - 1) <= 0.0005) {
      this.camera.clearViewOffset();
    } else {
      this.camera.setViewOffset(width, height, crop.offX, crop.offY, crop.subW, crop.subH);
    }

    this.callbacks.onViewportTransform?.(crop);
    this.updateHybridProjectionUniforms(crop);
  }

  public reset25DZoom() {
    this.view25dGoal = {zoom: 1, offsetNormX: 0, offsetNormY: 0};
  }

  private updateHybridProjectionUniforms(cropOverride?: Locked25DCropRect) {
    if (!this.activeHybridSet) return;
    this.renderer.getDrawingBufferSize(_bufSize);
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const crop =
      cropOverride ??
      (this.options.cameraMode === 'locked25d'
        ? computeLocked25DCropRect(this.view25d, width, height)
        : computeLocked25DCropRect({zoom: 1, offsetNormX: 0, offsetNormY: 0}, width, height));

    this.activeHybridSet.updateProjectionUniforms(
      _bufSize.x,
      _bufSize.y,
      this.activeBgAspect,
      this.options.bgFit === 'contain',
      crop,
    );
  }

  public pulseSofaBounce() {
    this.sofaSquishVel += 4.6;
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.callbacks.onError('Konteks WebGL terhenti sementara. Muat ulang halaman bila panggung tidak kembali.');
  };

  private handleResize() {
    if (this.destroyed || this.offlineCaptureActive) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
    this.syncOrbitBackdropPlane();
    this.applyLocked25DView();
    this.markSoftwareGlDirty(2);
  }

  private handleWheel = (event: WheelEvent) => {
    this.markSoftwareGlDirty(2);
    if (this.options.cameraMode !== 'locked25d') return;
    event.preventDefault();
    this.view25dGoal = null;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const anchorX = (event.clientX - rect.left) / Math.max(rect.width, 1);
    const anchorY = (event.clientY - rect.top) / Math.max(rect.height, 1);

    // Smooth exponential zoom works identically for mouse wheel and trackpad pinch (ctrlKey)
    const sensitivity = event.ctrlKey ? 0.0085 : 0.0016;
    const factor = Math.exp(-event.deltaY * sensitivity);
    this.view25d = zoomLocked25DAtPoint(
      this.view25d,
      this.view25d.zoom * factor,
      anchorX,
      anchorY,
    );
    this.applyLocked25DView();
  };

  private getPointerNdc(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _ndc.x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
  }

  private pickActorHit(clientX: number, clientY: number): {uid: string; distance: number} | null {
    this.getPointerNdc(clientX, clientY);
    _raycaster.setFromCamera(_ndc, this.camera);
    const roots: THREE.Object3D[] = [];
    for (const actor of this.liveActors.values()) {
      roots.push(actor.modelRoot);
    }
    if (roots.length === 0) return null;
    const hits = _raycaster.intersectObjects(roots, true);
    for (const hit of hits) {
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (typeof cur.userData?.actorUid === 'string') {
          return {uid: cur.userData.actorUid, distance: hit.distance};
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  private pickPropRotateHandleUid(clientX: number, clientY: number): string | null {
    if (!this.selectedPropUid) return null;
    const selected = this.liveProps.get(this.selectedPropUid);
    if (!selected || !selected.gizmoGroup.visible) return null;
    this.getPointerNdc(clientX, clientY);
    _raycaster.setFromCamera(_ndc, this.camera);
    const hits = _raycaster.intersectObject(selected.rotateHandleMesh, true);
    if (hits.length > 0) {
      return selected.uid;
    }
    return null;
  }

  private pickDefaultItemRotateHandleId(clientX: number, clientY: number): string | null {
    if (!this.selectedDefaultItemId || !this.activeHybridSet || !this.hybridRoot.visible) return null;
    const ref = this.activeHybridSet.getEditableItemRef(this.selectedDefaultItemId);
    if (!ref || !ref.gizmoGroup.visible || !ref.group.visible) return null;
    this.getPointerNdc(clientX, clientY);
    _raycaster.setFromCamera(_ndc, this.camera);
    const hits = _raycaster.intersectObject(ref.rotateHandle, true);
    if (hits.length > 0) {
      return this.selectedDefaultItemId;
    }
    return null;
  }

  private pickPropUid(clientX: number, clientY: number): string | null {
    if (this.liveProps.size === 0) return null;
    this.getPointerNdc(clientX, clientY);
    _raycaster.setFromCamera(_ndc, this.camera);
    const roots: THREE.Object3D[] = [];
    for (const live of this.liveProps.values()) {
      if (live.wrapper.visible) {
        roots.push(live.contentGroup);
      }
    }
    if (roots.length === 0) return null;
    const hits = _raycaster.intersectObjects(roots, true);
    for (const hit of hits) {
      if (hit.object.userData?.isPropOutline) continue;
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (typeof cur.userData?.propUid === 'string') {
          return cur.userData.propUid;
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  private pickDefaultItemHit(
    clientX: number,
    clientY: number,
  ): {id: string; distance: number} | null {
    if (
      !this.activeHybridSet ||
      !this.hybridRoot.visible ||
      !this.activeHybridSet.root.visible ||
      this.activeOneShot
    ) {
      return null;
    }
    const roots: THREE.Object3D[] = [];
    for (const info of this.activeHybridSet.editableItems) {
      const ref = this.activeHybridSet.getEditableItemRef(info.id);
      if (ref && ref.group.visible) {
        roots.push(ref.group);
      }
    }
    if (roots.length === 0) return null;
    this.getPointerNdc(clientX, clientY);
    _raycaster.setFromCamera(_ndc, this.camera);
    const hits = _raycaster.intersectObjects(roots, true);
    for (const hit of hits) {
      if (
        hit.object.userData?.isDefaultItemGizmo ||
        hit.object.userData?.isPropOutline ||
        hit.object.userData?.isInkOutline ||
        hit.object.name.includes('contact_shadow') ||
        hit.object.name.includes('crease')
      ) {
        continue;
      }
      let cur: THREE.Object3D | null = hit.object;
      let skip = false;
      while (cur) {
        if (cur.userData?.isDefaultItemGizmo) {
          skip = true;
          break;
        }
        if (typeof cur.userData?.defaultRoomItemId === 'string') {
          return {id: cur.userData.defaultRoomItemId, distance: hit.distance};
        }
        cur = cur.parent;
      }
      if (skip) continue;
    }
    return null;
  }

  private handlePointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.activePointers.set(event.pointerId, {x: event.clientX, y: event.clientY});

    // 2-finger touch pinch-to-zoom & two-finger pan in locked 2.5D mode
    if (this.options.cameraMode === 'locked25d' && this.activePointers.size >= 2) {
      this.draggingUid = null;
      this.draggingPropUid = null;
      this.rotatingPropUid = null;
      this.draggingDefaultItemId = null;
      this.rotatingDefaultItemId = null;
      this.isPanning25d = false;
      this.view25dGoal = null;
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.lastPinchMid.x = (pts[0].x + pts[1].x) * 0.5;
      this.lastPinchMid.y = (pts[0].y + pts[1].y) * 0.5;
      return;
    }

    this.pointerDownClient.x = event.clientX;
    this.pointerDownClient.y = event.clientY;
    this.propDragMoved = false;
    this.defaultItemDragMoved = false;

    if (this.options.cameraMode === 'town3d') {
      return;
    }

    // Priority 1: Selected catalog prop's 3D rotation knob (drag to spin 360° around Y)
    const hitRotateUid = this.pickPropRotateHandleUid(event.clientX, event.clientY);
    if (hitRotateUid) {
      this.rotatingPropUid = hitRotateUid;
      this.controls.enabled = false;
      this.renderer.domElement.style.cursor = 'grabbing';
      return;
    }

    // Priority 2: Selected default room item's 3D rotation knob (drag to spin 360° around Y)
    const hitDefaultRotateId = this.pickDefaultItemRotateHandleId(event.clientX, event.clientY);
    if (hitDefaultRotateId) {
      this.rotatingDefaultItemId = hitDefaultRotateId;
      this.controls.enabled = false;
      this.renderer.domElement.style.cursor = 'grabbing';
      return;
    }

    // Priority 3: Any placed catalog 3D prop on stage (click to select, drag to move XZ)
    const hitPropUid = this.pickPropUid(event.clientX, event.clientY);
    if (hitPropUid) {
      if (this.selectedDefaultItemId) {
        this.selectedDefaultItemId = null;
        this.callbacks.onSelectDefaultItem?.(null);
      }
      this.selectedPropUid = hitPropUid;
      this.updateSelectionVisuals();
      this.callbacks.onSelectProp?.(hitPropUid);
      const liveProp = this.liveProps.get(hitPropUid);
      if (!liveProp) return;

      this.getPointerNdc(event.clientX, event.clientY);
      _raycaster.setFromCamera(_ndc, this.camera);
      _dragPlane.constant = -(this.stageRoot.position.y + liveProp.wrapper.position.y);
      if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
        this.draggingPropUid = hitPropUid;
        this.dragOffsetX = liveProp.wrapper.position.x - _hitPoint.x;
        this.dragOffsetZ = liveProp.wrapper.position.z - _hitPoint.z;
        this.controls.enabled = false;
        this.renderer.domElement.style.cursor = 'grabbing';
      }
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Priority 4: Compare closest hit between character actors & default room 3D furniture/props
    const actorHit = this.pickActorHit(event.clientX, event.clientY);
    const defaultItemHit = this.pickDefaultItemHit(event.clientX, event.clientY);

    if (defaultItemHit && (!actorHit || defaultItemHit.distance < actorHit.distance)) {
      if (this.selectedPropUid) {
        this.selectedPropUid = null;
        this.callbacks.onSelectProp?.(null);
      }
      this.selectedDefaultItemId = defaultItemHit.id;
      this.updateSelectionVisuals();
      this.callbacks.onSelectDefaultItem?.(defaultItemHit.id);
      const ref = this.activeHybridSet?.getEditableItemRef(defaultItemHit.id);
      if (ref) {
        this.getPointerNdc(event.clientX, event.clientY);
        _raycaster.setFromCamera(_ndc, this.camera);
        _dragPlane.constant = -(this.stageRoot.position.y + ref.group.position.y);
        if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
          this.draggingDefaultItemId = defaultItemHit.id;
          this.dragOffsetX = ref.group.position.x - _hitPoint.x;
          this.dragOffsetZ = ref.group.position.z - _hitPoint.z;
          this.controls.enabled = false;
          this.renderer.domElement.style.cursor = 'grabbing';
        }
      }
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (actorHit) {
      let cleared = false;
      if (this.selectedPropUid) {
        this.selectedPropUid = null;
        this.callbacks.onSelectProp?.(null);
        cleared = true;
      }
      if (this.selectedDefaultItemId) {
        this.selectedDefaultItemId = null;
        this.callbacks.onSelectDefaultItem?.(null);
        cleared = true;
      }
      if (cleared) {
        this.updateSelectionVisuals();
      }
      this.callbacks.onSelectActor(actorHit.uid);
      const actor = this.liveActors.get(actorHit.uid);
      if (!actor) return;

      this.getPointerNdc(event.clientX, event.clientY);
      _raycaster.setFromCamera(_ndc, this.camera);
      _dragPlane.constant = -this.stageRoot.position.y;
      if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
        this.draggingUid = actorHit.uid;
        this.dragOffsetX = actor.wrapper.position.x - _hitPoint.x;
        this.dragOffsetZ = actor.wrapper.position.z - _hitPoint.z;
        this.controls.enabled = false;
        this.renderer.domElement.style.cursor = 'grabbing';
      }
      return;
    }

    // Clicking empty stage clears selected prop & default room item highlights
    if (this.selectedPropUid || this.selectedDefaultItemId) {
      if (this.selectedPropUid) {
        this.selectedPropUid = null;
        this.callbacks.onSelectProp?.(null);
      }
      if (this.selectedDefaultItemId) {
        this.selectedDefaultItemId = null;
        this.callbacks.onSelectDefaultItem?.(null);
      }
      this.updateSelectionVisuals();
      this.renderer.render(this.scene, this.camera);
    }

    // Empty-stage drag in Locked 2.5D mode: pan smoothly when zoomed in or out; locked solid at 1.0x
    if (this.options.cameraMode === 'locked25d' && Math.abs(this.view25d.zoom - 1) > 0.005) {
      this.isPanning25d = true;
      this.view25dGoal = null;
      this.lastPanClient.x = event.clientX;
      this.lastPanClient.y = event.clientY;
      this.renderer.domElement.style.cursor = 'grabbing';
    }
  };

  private handlePointerMove = (event: PointerEvent) => {
    if (this.activePointers.has(event.pointerId)) {
      this.activePointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
    }

    // 2-finger touch pinch & pan in Locked 2.5D mode
    if (this.options.cameraMode === 'locked25d' && this.activePointers.size >= 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;

      const rect = this.renderer.domElement.getBoundingClientRect();
      if (this.lastPinchDist > 8 && dist > 8) {
        const scale = dist / this.lastPinchDist;
        const anchorX = (midX - rect.left) / Math.max(rect.width, 1);
        const anchorY = (midY - rect.top) / Math.max(rect.height, 1);
        this.view25d = zoomLocked25DAtPoint(
          this.view25d,
          this.view25d.zoom * scale,
          anchorX,
          anchorY,
        );
      }

      const dx = midX - this.lastPinchMid.x;
      const dy = midY - this.lastPinchMid.y;
      if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
        this.view25d = panLocked25DByScreenDelta(
          this.view25d,
          dx,
          dy,
          Math.max(rect.width, 1),
          Math.max(rect.height, 1),
        );
      }

      this.lastPinchDist = dist;
      this.lastPinchMid.x = midX;
      this.lastPinchMid.y = midY;
      this.applyLocked25DView();
      return;
    }

    if (this.isPanning25d && this.options.cameraMode === 'locked25d') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const dx = event.clientX - this.lastPanClient.x;
      const dy = event.clientY - this.lastPanClient.y;
      this.lastPanClient.x = event.clientX;
      this.lastPanClient.y = event.clientY;
      this.view25d = panLocked25DByScreenDelta(
        this.view25d,
        dx,
        dy,
        Math.max(rect.width, 1),
        Math.max(rect.height, 1),
      );
      this.applyLocked25DView();
      return;
    }

    // Active 3D rotation handle drag for selected prop
    if (this.rotatingPropUid) {
      const liveProp = this.liveProps.get(this.rotatingPropUid);
      if (!liveProp) return;
      this.getPointerNdc(event.clientX, event.clientY);
      _raycaster.setFromCamera(_ndc, this.camera);
      _dragPlane.constant = -(this.stageRoot.position.y + liveProp.wrapper.position.y);
      if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
        const nextRotY = computePropYawTowardPoint(
          liveProp.wrapper.position.x,
          liveProp.wrapper.position.z,
          _hitPoint.x,
          _hitPoint.z,
        );
        liveProp.wrapper.rotation.y = nextRotY;
        liveProp.spec = {...liveProp.spec, rotY: nextRotY};
        this.propDragMoved = true;
        this.renderer.render(this.scene, this.camera);
      }
      return;
    }

    // Active XZ floor drag for placed 3D prop
    if (this.draggingPropUid) {
      const liveProp = this.liveProps.get(this.draggingPropUid);
      if (!liveProp) return;
      const moveDist = Math.hypot(
        event.clientX - this.pointerDownClient.x,
        event.clientY - this.pointerDownClient.y,
      );
      if (moveDist < 4) return;
      this.getPointerNdc(event.clientX, event.clientY);
      _raycaster.setFromCamera(_ndc, this.camera);
      _dragPlane.constant = -(this.stageRoot.position.y + liveProp.wrapper.position.y);
      if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
        const clamped = clampPropTransform({
          x: _hitPoint.x + this.dragOffsetX,
          y: liveProp.wrapper.position.y,
          z: _hitPoint.z + this.dragOffsetZ,
          rotY: liveProp.wrapper.rotation.y,
          scale: liveProp.spec.scale,
        });
        liveProp.wrapper.position.x = clamped.x;
        liveProp.wrapper.position.z = clamped.z;
        liveProp.spec = {...liveProp.spec, x: clamped.x, z: clamped.z};
        this.propDragMoved = true;
        this.renderer.render(this.scene, this.camera);
      }
      return;
    }

    // Active 3D rotation handle drag for selected default room item
    if (this.rotatingDefaultItemId && this.activeHybridSet) {
      const ref = this.activeHybridSet.getEditableItemRef(this.rotatingDefaultItemId);
      if (!ref) return;
      this.getPointerNdc(event.clientX, event.clientY);
      _raycaster.setFromCamera(_ndc, this.camera);
      _dragPlane.constant = -(this.stageRoot.position.y + ref.group.position.y);
      if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
        const pivotWorld = _hipsPos;
        ref.gizmoGroup.getWorldPosition(pivotWorld);
        const nextRotY = computePropYawTowardPoint(
          pivotWorld.x,
          pivotWorld.z,
          _hitPoint.x,
          _hitPoint.z,
        );
        ref.group.rotation.y = nextRotY;
        ref.syncLayout();
        this.defaultItemDragMoved = true;
        this.renderer.render(this.scene, this.camera);
      }
      return;
    }

    // Active XZ floor drag for default room item
    if (this.draggingDefaultItemId && this.activeHybridSet) {
      const ref = this.activeHybridSet.getEditableItemRef(this.draggingDefaultItemId);
      if (!ref) return;
      const moveDist = Math.hypot(
        event.clientX - this.pointerDownClient.x,
        event.clientY - this.pointerDownClient.y,
      );
      if (moveDist < 4) return;
      this.getPointerNdc(event.clientX, event.clientY);
      _raycaster.setFromCamera(_ndc, this.camera);
      _dragPlane.constant = -(this.stageRoot.position.y + ref.group.position.y);
      if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
        const clamped = clampPropTransform({
          x: _hitPoint.x + this.dragOffsetX,
          y: ref.group.position.y,
          z: _hitPoint.z + this.dragOffsetZ,
          rotY: ref.group.rotation.y,
          scale: 1,
        });
        ref.group.position.x = clamped.x;
        ref.group.position.z = clamped.z;
        this.defaultItemDragMoved = true;
        this.renderer.render(this.scene, this.camera);
      }
      return;
    }

    if (!this.draggingUid) {
      // Hover feedback over clickable 3D Exit & Connecting Room Doors in Full 3D mode
      if (this.options.cameraMode === 'full3d' && this.activeFull3DRoomId && event.buttons === 0) {
        const roomHandle = this.isHaloHouseActive
          ? this.haloHouse
          : this.full3dRooms.get(this.activeFull3DRoomId);
        const hitMeshes = roomHandle?.portalHitMeshes;
        if (hitMeshes && hitMeshes.length > 0) {
          this.getPointerNdc(event.clientX, event.clientY);
          _raycaster.setFromCamera(_ndc, this.camera);
          const hits = _raycaster.intersectObjects(hitMeshes, false);
          this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
        }
      }
      return;
    }
    const actor = this.liveActors.get(this.draggingUid);
    if (!actor) return;

    const moveDist = Math.hypot(
      event.clientX - this.pointerDownClient.x,
      event.clientY - this.pointerDownClient.y,
    );
    if (moveDist < 4) return;

    this.getPointerNdc(event.clientX, event.clientY);
    _raycaster.setFromCamera(_ndc, this.camera);
    _dragPlane.constant = -this.stageRoot.position.y;
    if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
      const clamped = clampActorTransform({
        x: _hitPoint.x + this.dragOffsetX,
        z: _hitPoint.z + this.dragOffsetZ,
        rotY: actor.wrapper.rotation.y,
      });
      actor.wrapper.position.x = clamped.x;
      actor.wrapper.position.z = clamped.z;
      actor.spec = {...actor.spec, x: clamped.x, z: clamped.z};
    }
  };

  private handlePointerUp = (event: PointerEvent) => {
    this.activePointers.delete(event.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = 0;
    }

    if (this.isPanning25d) {
      this.isPanning25d = false;
      this.renderer.domElement.style.cursor =
        this.isFreeOrbitMode() || Math.abs(this.view25d.zoom - 1) > 0.005
          ? 'grab'
          : 'default';
    }

    if (this.rotatingPropUid) {
      const uid = this.rotatingPropUid;
      const liveProp = this.liveProps.get(uid);
      this.rotatingPropUid = null;
      this.controls.enabled = this.isFreeOrbitMode();
      this.renderer.domElement.style.cursor =
        this.isFreeOrbitMode() || Math.abs(this.view25d.zoom - 1) > 0.005
          ? 'grab'
          : 'default';
      if (liveProp && this.propDragMoved) {
        this.callbacks.onTransformProp?.(uid, {rotY: liveProp.wrapper.rotation.y});
      }
      return;
    }

    if (this.draggingPropUid) {
      const uid = this.draggingPropUid;
      const liveProp = this.liveProps.get(uid);
      this.draggingPropUid = null;
      this.controls.enabled = this.isFreeOrbitMode();
      this.renderer.domElement.style.cursor =
        this.isFreeOrbitMode() || Math.abs(this.view25d.zoom - 1) > 0.005
          ? 'grab'
          : 'default';
      if (liveProp && this.propDragMoved) {
        this.callbacks.onTransformProp?.(uid, {
          x: Math.round(liveProp.wrapper.position.x * 100) / 100,
          z: Math.round(liveProp.wrapper.position.z * 100) / 100,
        });
      }
      return;
    }

    if (this.rotatingDefaultItemId) {
      const id = this.rotatingDefaultItemId;
      const ref = this.activeHybridSet?.getEditableItemRef(id);
      this.rotatingDefaultItemId = null;
      this.controls.enabled = this.isFreeOrbitMode();
      this.renderer.domElement.style.cursor =
        this.isFreeOrbitMode() || Math.abs(this.view25d.zoom - 1) > 0.005
          ? 'grab'
          : 'default';
      if (ref && this.defaultItemDragMoved) {
        this.callbacks.onTransformDefaultItem?.(id, {rotY: ref.group.rotation.y});
      }
      return;
    }

    if (this.draggingDefaultItemId) {
      const id = this.draggingDefaultItemId;
      const ref = this.activeHybridSet?.getEditableItemRef(id);
      this.draggingDefaultItemId = null;
      this.controls.enabled = this.isFreeOrbitMode();
      this.renderer.domElement.style.cursor =
        this.isFreeOrbitMode() || Math.abs(this.view25d.zoom - 1) > 0.005
          ? 'grab'
          : 'default';
      if (ref && this.defaultItemDragMoved) {
        this.callbacks.onTransformDefaultItem?.(id, {
          x: Math.round(ref.group.position.x * 100) / 100,
          z: Math.round(ref.group.position.z * 100) / 100,
        });
      }
      return;
    }

    // In 3D Town mode (outdoors OR inside an entered storybook house), a short tap/click walks the character!
    if (
      this.options.cameraMode === 'town3d' &&
      this.town3dWorld &&
      !this.draggingUid &&
      Math.hypot(event.clientX - this.pointerDownClient.x, event.clientY - this.pointerDownClient.y) < 7
    ) {
      this.getPointerNdc(event.clientX, event.clientY);
      _raycaster.setFromCamera(_ndc, this.camera);
      if (this.activeStorybookHouseId) {
        const bounds = this.town3dWorld.getStorybookHouseInteriorBounds(this.activeStorybookHouseId);
        const floorWorldY = this.options.groundOffsetY - 0.025 + bounds.floorY;
        const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -floorWorldY);
        const hitPt = new THREE.Vector3();
        if (_raycaster.ray.intersectPlane(floorPlane, hitPt)) {
          this.townClickTarget = {
            x: Math.max(bounds.minX + 0.45, Math.min(bounds.maxX - 0.45, hitPt.x)),
            z: Math.max(bounds.minZ + 0.45, Math.min(bounds.maxZ - 0.45, hitPt.z)),
          };
          this.markSoftwareGlDirty(2);
        }
        return;
      }
      const hits = _raycaster.intersectObjects(this.town3dWorld.walkableSurfaces, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        this.townClickTarget = {x: pt.x, z: pt.z};
      }
      return;
    }

    // In Full 3D Room mode, a short tap/click on a 3D Exit Door or Connecting Room Door activates it!
    if (
      this.options.cameraMode === 'full3d' &&
      this.activeFull3DRoomId &&
      !this.draggingUid &&
      Math.hypot(event.clientX - this.pointerDownClient.x, event.clientY - this.pointerDownClient.y) < 7
    ) {
      const roomHandle = this.isHaloHouseActive
        ? this.haloHouse
        : this.full3dRooms.get(this.activeFull3DRoomId);
      const hitMeshes = roomHandle?.portalHitMeshes;
      if (hitMeshes && hitMeshes.length > 0) {
        this.getPointerNdc(event.clientX, event.clientY);
        _raycaster.setFromCamera(_ndc, this.camera);
        const hits = _raycaster.intersectObjects(hitMeshes, false);
        const portal = hits[0]?.object?.userData?.roomPortal as RoomPortalAction | undefined;
        if (portal) {
          this.callbacks.onRoomPortalActivate?.(portal);
          return;
        }
      }
      // Click-to-walk on the floor inside Connected Rumah Halo!
      if (this.isHaloHouseActive && this.haloHouse && !this.activeOneShot && !this.directorIsPlaying) {
        this.getPointerNdc(event.clientX, event.clientY);
        _raycaster.setFromCamera(_ndc, this.camera);
        const floorHits = _raycaster.intersectObjects(this.haloHouse.walkFloorMeshes, false);
        if (floorHits.length > 0) {
          const pt = floorHits[0].point;
          this.haloHouseClickTarget = {x: pt.x, z: pt.z};
          return;
        }
      }
    }

    if (!this.draggingUid) return;
    const uid = this.draggingUid;
    const actor = this.liveActors.get(uid);
    this.draggingUid = null;
    this.controls.enabled = this.isFreeOrbitMode();
    this.renderer.domElement.style.cursor =
      this.isFreeOrbitMode() || Math.abs(this.view25d.zoom - 1) > 0.005
        ? 'grab'
        : 'default';
    if (actor) {
      this.callbacks.onMoveActor(
        uid,
        Math.round(actor.wrapper.position.x * 100) / 100,
        Math.round(actor.wrapper.position.z * 100) / 100,
      );
    }
  };

  private loadGLTF(url: string): Promise<GLTF> {
    const existing = this.modelCache.get(url);
    if (existing) return existing;
    const attemptLoad = async (): Promise<GLTF> => {
      try {
        return await this.gltfLoader.loadAsync(url);
      } catch (firstErr) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        return await this.gltfLoader.loadAsync(url);
      }
    };
    const promise = attemptLoad().catch((err) => {
      this.modelCache.delete(url);
      throw err;
    });
    this.modelCache.set(url, promise);
    return promise;
  }

  private loadSharedCatClips(): Promise<THREE.AnimationClip[]> {
    if (!this.sharedCatClipsPromise) {
      this.sharedCatClipsPromise = Promise.all([
        this.loadGLTF(HALO_CLIPS_GLB_URL).then((gltf) => gltf.animations || []),
        this.loadGLTF(HALO_BLUEY_CLIPS_GLB_URL)
          .then((gltf) => gltf.animations || [])
          .catch(() => [] as THREE.AnimationClip[]),
      ]).then(([haloClips, blueyClips]) => {
        const seen = new Set(haloClips.map((c) => c.name));
        const merged = [...haloClips];
        for (const clip of blueyClips) {
          if (!seen.has(clip.name)) {
            seen.add(clip.name);
            merged.push(clip);
          }
        }
        return merged;
      });
    }
    return this.sharedCatClipsPromise;
  }

  private loadSharedNaokiClips(): Promise<THREE.AnimationClip[]> {
    if (!this.sharedNaokiClipsPromise) {
      this.sharedNaokiClipsPromise = this.loadGLTF(NAOKI_CLIPS_GLB_URL).then(
        (gltf) => gltf.animations || [],
      );
    }
    return this.sharedNaokiClipsPromise;
  }

  private loadSharedFaceClips(): Promise<THREE.AnimationClip[]> {
    if (!this.sharedFaceClipsPromise) {
      this.sharedFaceClipsPromise = this.loadGLTF(HALO_FACE_CLIPS_GLB_URL)
        .then((gltf) => gltf.animations || [])
        .catch(() => [] as THREE.AnimationClip[]);
    }
    return this.sharedFaceClipsPromise;
  }

  private syncFaceLayerOnActor(live: LiveActor, faceClipName: string | null) {
    if (live.character.rigType !== 'halo_cat') return;
    const targetName = faceClipName && faceClipName.trim().length > 0 ? faceClipName.trim() : null;
    if (live.currentFaceClipName === targetName) return;
    live.currentFaceClipName = targetName;

    if (!targetName) {
      if (live.faceAction) {
        live.faceAction.fadeOut(0.18);
        live.faceAction = null;
      }
      return;
    }

    void this.loadSharedFaceClips().then((faceClips) => {
      if (this.destroyed || live.currentFaceClipName !== targetName) return;
      const clip = faceClips.find((c) => c.name === targetName);
      if (!clip) return;
      const bound = this.bindClipTracksToRoot(live.modelRoot, clip);
      const nextFaceAction = live.mixer.clipAction(bound);
      nextFaceAction.reset();
      nextFaceAction.setLoop(THREE.LoopRepeat, Infinity);
      nextFaceAction.enabled = true;
      nextFaceAction.setEffectiveWeight(0.62);
      nextFaceAction.play();
      if (live.faceAction && live.faceAction !== nextFaceAction) {
        live.faceAction.crossFadeTo(nextFaceAction, 0.2, false);
      }
      live.faceAction = nextFaceAction;
    });
  }

  public setDirectorFrame(
    frame: StoryDirectorFrame | null,
    isPlaying = false,
    snapPositions = false,
  ) {
    const wasActive = this.activeDirectorFrame !== null;
    this.activeDirectorFrame = frame;
    this.directorIsPlaying = isPlaying;

    if (!frame) {
      if (wasActive) {
        for (const live of this.liveActors.values()) {
          this.syncFaceLayerOnActor(live, null);
          this.applyFaceRigToActor(live, undefined);
          live.wrapper.scale.set(1, 1, 1);
          live.wrapper.rotation.x = 0;
          live.wrapper.rotation.z = 0;
          live.contactShadow.position.y = 0.040;
          live.smoothedHeadYaw = 0;
          live.smoothedHeadPitch = 0;
          live.steppedAccumSec = 0;
          if (live.spec.actionName && live.currentClipName !== live.spec.actionName) {
            this.playClipOnActor(live, live.spec.actionName, 0);
          }
        }
        for (const prop of this.liveProps.values()) {
          prop.contentGroup.rotation.set(0, 0, 0);
          prop.contentGroup.scale.set(1, 1, 1);
          this.applyLiveStagePropTransform(prop, prop.spec);
        }
        this.updateSelectionVisuals();
      }
      return;
    }

    for (const live of this.liveActors.values()) {
      live.selectionRing.visible = false;
      const cue = frame.actors[live.uid];
      if (!cue) continue;

      if (snapPositions) {
        live.wrapper.position.x = cue.x;
        live.wrapper.position.z = cue.z;
        live.wrapper.rotation.y = cue.rotY;
      }

      if (cue.actionName && live.currentClipName !== cue.actionName) {
        this.playClipOnActor(live, cue.actionName, snapPositions ? 0 : 0.28);
      }
      this.syncFaceLayerOnActor(live, cue.faceLayerClip);
    }

    // Snap camera immediately on beat jump / episode start so paused inspection frames cleanly
    if (
      snapPositions &&
      frame.camera &&
      (this.options.cameraMode === 'full3d' || this.options.cameraMode === 'orbit3d')
    ) {
      this.camTransitionActive = false;
      const stageY = this.stageRoot.position.y;
      this.camera.position.set(
        frame.camera.position[0],
        stageY + frame.camera.position[1] - 0.08,
        frame.camera.position[2] + 1.18,
      );
      this.controls.target.set(
        frame.camera.target[0],
        stageY + frame.camera.target[1] - 0.26,
        frame.camera.target[2],
      );
      if (Math.abs(frame.camera.fovDeg - this.camera.fov) > 0.05) {
        this.camera.fov = frame.camera.fovDeg;
        this.camera.updateProjectionMatrix();
      }
      this.controls.update();
    }
  }

  public async syncActors(specs: StageActorSpec[], selectedUid: string): Promise<void> {
    this.selectedActorUid = selectedUid;

    // Remove actors that are no longer in specs
    const nextIds = new Set(specs.map((s) => s.uid));
    for (const [uid, live] of Array.from(this.liveActors.entries())) {
      if (!nextIds.has(uid)) {
        this.disposeActor(live);
        this.liveActors.delete(uid);
      }
    }

    // Check if any actor needs loading or character swap
    const pendingLoads = specs.filter((spec) => {
      const live = this.liveActors.get(spec.uid);
      return !live || live.character.id !== spec.character.id;
    });

    if (pendingLoads.length > 0) {
      const names = pendingLoads.map((s) => s.character.name).join(', ');
      this.callbacks.onLoadingState(true, `Memuat model ${names}...`);
    }

    try {
      for (const spec of specs) {
        const existing = this.liveActors.get(spec.uid);
        if (!existing || existing.character.id !== spec.character.id) {
          if (existing) {
            this.disposeActor(existing);
            this.liveActors.delete(spec.uid);
          }
          const created = await this.createLiveActor(spec);
          if (this.destroyed) {
            this.disposeActor(created);
            return;
          }
          this.liveActors.set(spec.uid, created);
          this.stageRoot.add(created.wrapper);
          const dirCue = this.activeDirectorFrame?.actors[created.uid];
          if (dirCue) {
            created.selectionRing.visible = false;
            created.wrapper.position.x = dirCue.x;
            created.wrapper.position.z = dirCue.z;
            created.wrapper.rotation.y = dirCue.rotY;
            if (dirCue.actionName && created.currentClipName !== dirCue.actionName) {
              this.playClipOnActor(created, dirCue.actionName, 0);
            }
            this.syncFaceLayerOnActor(created, dirCue.faceLayerClip);
          }
        } else {
          this.updateLiveActorSpec(existing, spec);
        }
      }

      this.updateSelectionVisuals();
      // When bed_toss spawns Parent + Sibling asynchronously, restart cleanly from frame 0 so the full 5-shot acting plays with all 3 characters present
      if (pendingLoads.length > 0 && this.activeOneShot === 'bed_toss') {
        this.oneShotTime = 0;
        this.oneShotImpactFired = false;
        this.oneShotFiredImpacts.clear();
        this.applyOneShotState(0, 0, true);
        this.renderer.render(this.scene, this.camera);
      }
      this.callbacks.onError(null);
    } catch (err) {
      console.error('[HaloStageEngine] Failed to load character model:', err);
      this.callbacks.onError(
        'Gagal memuat model GLB karakter dari server studio. Periksa koneksi lalu coba lagi.',
      );
    } finally {
      if (pendingLoads.length > 0 && !this.destroyed) {
        this.callbacks.onLoadingState(false, '');
      }
      this.markSoftwareGlDirty(2);
    }
  }

  private async createLiveActor(spec: StageActorSpec): Promise<LiveActor> {
    const characterGlbUrl =
      spec.character.rigType === 'halo_cat'
        ? `${spec.character.glbUrl}?meshOnly=1`
        : spec.character.glbUrl;
    const [charGltf, sharedClips] = await Promise.all([
      this.loadGLTF(characterGlbUrl),
      spec.character.rigType === 'halo_cat'
        ? this.loadSharedCatClips()
        : this.loadSharedNaokiClips(),
    ]);

    const scaleMult = clampActorScaleMultiplier(spec.scaleMultiplier);
    const effectiveScale = computeEffectiveActorScale(spec.character.canonicalScale, scaleMult);
    const clonedScene = SkeletonUtils.clone(charGltf.scene);
    clonedScene.scale.setScalar(effectiveScale);
    clonedScene.userData.actorUid = spec.uid;

    // naoki_remesh.glb bundles a partner Ido cat (NaokiPartnerIdo), donor hand meshes (DonorTangan*),
    // legacy animation-source meshes, and the actual remeshed Naoki skinned body (NaokiMeshyBody).
    const bundledPartnerIdo = clonedScene.getObjectByName('NaokiPartnerIdo');
    if (bundledPartnerIdo) {
      bundledPartnerIdo.removeFromParent();
    }

    const naokiMeshyBodyObj = clonedScene.getObjectByName('NaokiMeshyBody');
    const naokiMeshyBody =
      naokiMeshyBodyObj && (naokiMeshyBodyObj as THREE.SkinnedMesh).isSkinnedMesh
        ? (naokiMeshyBodyObj as THREE.SkinnedMesh)
        : null;

    if (naokiMeshyBody) {
      let capturedSkeleton: THREE.Skeleton | null = null;
      clonedScene.traverse((obj) => {
        if (
          obj === naokiMeshyBody ||
          /^DonorTangan/.test(obj.name) ||
          !(obj as THREE.SkinnedMesh).isSkinnedMesh
        ) {
          return;
        }
        const sk = (obj as THREE.SkinnedMesh).skeleton;
        if (sk && !capturedSkeleton) {
          capturedSkeleton = sk;
        }
      });
      if (capturedSkeleton) {
        const sk = capturedSkeleton as THREE.Skeleton;
        const indices = naokiMeshyBody.skeleton.bones.map((b) =>
          sk.bones.findIndex((j) => j.name === b.name),
        );
        if (!indices.includes(-1)) {
          naokiMeshyBody.bind(
            new THREE.Skeleton(
              indices.map((i) => sk.bones[i]),
              indices.map((i) => sk.boneInverses[i]),
            ),
            new THREE.Matrix4(),
          );
        }
      }
    }

    const morphMeshes: THREE.Mesh[] = [];
    const outlinePairs: OutlinePair[] = [];
    const outlineUniforms: Array<{value: number}> = [];

    // Collect source meshes and key grounding bones first so adding outline children does not mutate traversal
    const sourceMeshes: THREE.Mesh[] = [];
    let footL: THREE.Object3D | null = null;
    let footR: THREE.Object3D | null = null;
    let hipsBone: THREE.Object3D | null = null;
    let headBone: THREE.Object3D | null = null;
    let browL: THREE.Object3D | null = null;
    let browR: THREE.Object3D | null = null;
    let earL: THREE.Object3D | null = null;
    let earR: THREE.Object3D | null = null;
    let blushL: THREE.Object3D | null = null;
    let blushR: THREE.Object3D | null = null;
    clonedScene.traverse((obj) => {
      if (/TanganKontur/i.test(obj.name)) {
        obj.visible = false;
        return;
      }
      if ((obj as THREE.Mesh).isMesh) {
        if (naokiMeshyBody) {
          if (obj === naokiMeshyBody) {
            obj.visible = true;
            sourceMeshes.push(obj as THREE.Mesh);
          } else {
            obj.visible = false;
          }
        } else {
          sourceMeshes.push(obj as THREE.Mesh);
        }
      }
      const isBone = Boolean((obj as THREE.Bone).isBone);
      if (obj.name === 'Foot.L' || obj.name === 'Foot_L') footL = obj;
      else if (obj.name === 'Foot.R' || obj.name === 'Foot_R') footR = obj;
      else if (obj.name === 'Hips') hipsBone = obj;
      else if (obj.name === 'Head' && (!headBone || isBone)) headBone = obj;
      else if ((obj.name === 'Brow.L' || obj.name === 'Brow_L') && (!browL || isBone)) browL = obj;
      else if ((obj.name === 'Brow.R' || obj.name === 'Brow_R') && (!browR || isBone)) browR = obj;
      else if ((obj.name === 'Ear.L' || obj.name === 'Ear_L') && (!earL || isBone)) earL = obj;
      else if ((obj.name === 'Ear.R' || obj.name === 'Ear_R') && (!earR || isBone)) earR = obj;
      else if ((obj.name === 'Blush.L' || obj.name === 'Blush_L') && (!blushL || isBone)) blushL = obj;
      else if ((obj.name === 'Blush.R' || obj.name === 'Blush_R') && (!blushR || isBone)) blushR = obj;
    });

    const faceRest = {
      browLPos: browL ? (browL as THREE.Object3D).position.clone() : new THREE.Vector3(),
      browRPos: browR ? (browR as THREE.Object3D).position.clone() : new THREE.Vector3(),
      browLRot: browL ? (browL as THREE.Object3D).rotation.clone() : new THREE.Euler(),
      browRRot: browR ? (browR as THREE.Object3D).rotation.clone() : new THREE.Euler(),
      earLRot: earL ? (earL as THREE.Object3D).rotation.clone() : new THREE.Euler(),
      earRRot: earR ? (earR as THREE.Object3D).rotation.clone() : new THREE.Euler(),
      blushLScale: blushL ? (blushL as THREE.Object3D).scale.clone() : new THREE.Vector3(1, 1, 1),
      blushRScale: blushR ? (blushR as THREE.Object3D).scale.clone() : new THREE.Vector3(1, 1, 1),
    };

    const outlineWorldWidth = this.computeOutlineWorldWidth(effectiveScale);

    for (const mesh of sourceMeshes) {
      mesh.frustumCulled = false;
      mesh.userData.actorUid = spec.uid;

      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        morphMeshes.push(mesh);
      }

      // Identify facial decals early so Bing 3D plush bump maps stay off crisp eyes/mouths
      const origMat = mesh.material;
      const primaryMat = Array.isArray(origMat) ? origMat[0] : origMat;
      const isTransparentOverlay =
        Boolean((primaryMat as THREE.MeshStandardMaterial)?.transparent) &&
        ((primaryMat as THREE.MeshStandardMaterial)?.opacity ?? 1) < 0.98;
      const nameLower = (mesh.name || '').toLowerCase();
      const skipOutline =
        isTransparentOverlay ||
        nameLower.includes('eye') ||
        nameLower.includes('mata') ||
        nameLower.includes('blush') ||
        nameLower.includes('pipi') ||
        nameLower.includes('bintik') ||
        nameLower.includes('hidung') ||
        nameLower.includes('kilau') ||
        nameLower.includes('kontur') ||
        nameLower.includes('tear') ||
        nameLower.includes('brow') ||
        nameLower.includes('alis') ||
        nameLower.includes('mouth') ||
        nameLower.includes('mulut') ||
        nameLower.includes('lid') ||
        nameLower.includes('kelopak') ||
        nameLower.includes('perekat') ||
        nameLower.includes('shadow');

      if (!this.bingPlushBumpTex) {
        this.bingPlushBumpTex = createBingPlushBumpTexture();
      }

      // Build 2D flat cartoon, Soft 3D lit, and Bing 3D tactile plush materials
      if (Array.isArray(origMat)) {
        mesh.userData.flatMaterial = origMat.map((m) => makeFlatCartoonMaterial(m));
        mesh.userData.softMaterial = origMat.map((m) => makeSoft3DMaterial(m));
        mesh.userData.bingMaterial = origMat.map((m) =>
          makeBingPlushMaterial(m, this.bingPlushBumpTex, skipOutline),
        );
      } else {
        mesh.userData.flatMaterial = makeFlatCartoonMaterial(origMat);
        mesh.userData.softMaterial = makeSoft3DMaterial(origMat);
        mesh.userData.bingMaterial = makeBingPlushMaterial(
          origMat,
          this.bingPlushBumpTex,
          skipOutline,
        );
      }

      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.material =
        this.options.renderStyle === 'flat2d'
          ? mesh.userData.flatMaterial
          : this.options.renderStyle === 'bing3d'
            ? mesh.userData.bingMaterial
            : mesh.userData.softMaterial;
      this.applyTimeOfDayTintToFlatMaterial(mesh.userData.flatMaterial);

      if (!skipOutline && mesh.geometry) {
        attachSmoothActorOutlineNormals(mesh.geometry);
        const thicknessUniform = {value: outlineWorldWidth};
        outlineUniforms.push(thicknessUniform);
        const inkHex = resolveCharacterOutlineHex(spec.character, this.options.coloredLineArt);
        const outlineMat = createOutlineMaterial(thicknessUniform, inkHex);

        let outlineMesh: THREE.Mesh;
        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
          const skinned = mesh as THREE.SkinnedMesh;
          const outSkinned = new THREE.SkinnedMesh(skinned.geometry, outlineMat);
          outSkinned.bind(skinned.skeleton, skinned.bindMatrix);
          if (skinned.morphTargetInfluences) {
            outSkinned.morphTargetDictionary = skinned.morphTargetDictionary;
            outSkinned.morphTargetInfluences = skinned.morphTargetInfluences.slice();
          }
          outlineMesh = outSkinned;
        } else {
          outlineMesh = new THREE.Mesh(mesh.geometry, outlineMat);
          if (mesh.morphTargetInfluences) {
            outlineMesh.morphTargetDictionary = mesh.morphTargetDictionary;
            outlineMesh.morphTargetInfluences = mesh.morphTargetInfluences.slice();
          }
        }

        outlineMesh.name = `${mesh.name}_outline`;
        outlineMesh.frustumCulled = false;
        outlineMesh.visible = shouldShowActorOutlines(
          this.options.renderStyle,
          this.options.outlineThickness,
        );
        outlineMesh.userData.isInkOutline = true;

        if (mesh.parent) {
          outlineMesh.position.copy(mesh.position);
          outlineMesh.quaternion.copy(mesh.quaternion);
          outlineMesh.scale.copy(mesh.scale);
          mesh.parent.add(outlineMesh);
        }
        outlinePairs.push({source: mesh, outline: outlineMesh});
      }
    }

    const wrapper = new THREE.Group();
    wrapper.name = `actor_${spec.uid}`;
    wrapper.userData.actorUid = spec.uid;
    wrapper.position.set(spec.x, spec.seatY ?? 0, spec.z);
    wrapper.rotation.y = spec.rotY;
    wrapper.add(clonedScene);

    // Grounded Bluey-style soft oval purplish-brown blob shadow (renders crisply atop 3D floor & stair treads)
    const shadowRadius = 0.72 * Math.max(0.75, spec.character.canonicalScale);
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(shadowRadius, 32),
      new THREE.MeshBasicMaterial({
        map: this.shadowTexture,
        transparent: true,
        depthWrite: false,
        opacity: this.options.shadowOpacity,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.scale.set(1.18 * scaleMult, 0.76 * scaleMult, 1);
    contactShadow.position.y = 0.040;
    contactShadow.renderOrder = 4;
    wrapper.add(contactShadow);

    // Subtle selection floor indicator (only visible when >1 actor on stage and this one is selected)
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(shadowRadius * 0.92, shadowRadius * 1.02, 40),
      new THREE.MeshBasicMaterial({
        color: 0xe87a3e,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.scale.set(scaleMult, scaleMult, 1);
    selectionRing.position.y = 0.012;
    selectionRing.visible = false;
    wrapper.add(selectionRing);

    const mixer = new THREE.AnimationMixer(clonedScene);
    const embeddedClips = charGltf.animations || [];
    const seenClipNames = new Set(embeddedClips.map((c) => c.name));
    const clips = [...embeddedClips];
    for (const c of sharedClips) {
      if (!seenClipNames.has(c.name)) {
        seenClipNames.add(c.name);
        clips.push(c);
      }
    }

    const live: LiveActor = {
      uid: spec.uid,
      character: spec.character,
      wrapper,
      modelRoot: clonedScene,
      mixer,
      clips,
      currentAction: null,
      currentClipName: '',
      faceAction: null,
      currentFaceClipName: null,
      smoothedHeadYaw: 0,
      smoothedHeadPitch: 0,
      steppedAccumSec: 0,
      durationSec: 2.0,
      localTime: 0,
      morphMeshes,
      outlinePairs,
      outlineUniforms,
      contactShadow,
      selectionRing,
      footL,
      footR,
      hipsBone,
      headBone,
      browL,
      browR,
      earL,
      earR,
      blushL,
      blushR,
      faceRest,
      spec,
      blinkTimer: 0,
      blinkNextAt: 2.8 + Math.random() * 2.2,
    };

    this.playClipOnActor(live, spec.actionName);
    this.applyMorphsToActor(live, 0);
    return live;
  }

  private getActorEffectiveScale(spec: StageActorSpec): number {
    return computeEffectiveActorScale(spec.character.canonicalScale, spec.scaleMultiplier);
  }

  private computeOutlineWorldWidth(effectiveScale: number): number {
    // Scaled cleanly relative to model local units so 1.5px looks crisp and natural at any character size
    const normScale = Math.max(0.28, effectiveScale);
    return (this.options.outlineThickness * 0.0046) / normScale;
  }

  private updateLiveActorSpec(live: LiveActor, spec: StageActorSpec) {
    const prevSeated = Boolean(live.spec.seatY && live.spec.seatY > 0.05);
    const nextSeated = Boolean(spec.seatY && spec.seatY > 0.05);
    const prevScaleMult = clampActorScaleMultiplier(live.spec.scaleMultiplier);
    const nextScaleMult = clampActorScaleMultiplier(spec.scaleMultiplier);
    live.spec = spec;
    if (this.draggingUid !== live.uid) {
      live.wrapper.position.x = spec.x;
      live.wrapper.position.z = spec.z;
    }
    live.wrapper.position.y = spec.seatY ?? 0;
    live.wrapper.rotation.y = spec.rotY;

    if (Math.abs(nextScaleMult - prevScaleMult) > 1e-4) {
      const effectiveScale = computeEffectiveActorScale(live.character.canonicalScale, nextScaleMult);
      live.modelRoot.scale.setScalar(effectiveScale);
      live.contactShadow.scale.set(1.18 * nextScaleMult, 0.76 * nextScaleMult, 1);
      live.selectionRing.scale.set(nextScaleMult, nextScaleMult, 1);
      const outlineW = this.computeOutlineWorldWidth(effectiveScale);
      for (const u of live.outlineUniforms) {
        u.value = outlineW;
      }
    }

    // Trigger a lively cushion bounce impulse whenever a character lands on the sofa
    if (!prevSeated && nextSeated) {
      this.sofaSquishVel += 4.2;
    }

    if (live.currentClipName !== spec.actionName) {
      this.playClipOnActor(live, spec.actionName);
    }
  }

  private bindClipTracksToRoot(
    root: THREE.Object3D,
    clip: THREE.AnimationClip,
  ): THREE.AnimationClip {
    if (!clip.tracks.length) return clip;
    let hasMissing = false;
    for (const track of clip.tracks) {
      const nodeName = THREE.PropertyBinding.parseTrackName(track.name).nodeName;
      if (nodeName && !THREE.PropertyBinding.findNode(root, nodeName)) {
        hasMissing = true;
        break;
      }
    }
    if (!hasMissing) return clip;
    const boundTracks = clip.tracks.filter((track) => {
      const nodeName = THREE.PropertyBinding.parseTrackName(track.name).nodeName;
      return !nodeName || Boolean(THREE.PropertyBinding.findNode(root, nodeName));
    });
    if (boundTracks.length === 0) return clip;
    const cloned = clip.clone();
    cloned.tracks = boundTracks;
    return cloned;
  }

  private playClipOnActor(live: LiveActor, requestedName: string, fadeDurationSec = 0) {
    let clip = live.clips.find((c) => c.name === requestedName);
    if (!clip && live.clips.length > 0) {
      // Fallback to a clean solo clip if requested name isn't present in this rig
      clip =
        live.clips.find((c) => c.name === 'AN_Popo_49_present') ??
        live.clips.find((c) => c.name === 'AN_Naoki_Expressive_192f') ??
        live.clips.find((c) => c.name === 'AN_Popo_06_sway') ??
        live.clips[0];
    }

    if (!clip) {
      live.currentClipName = requestedName;
      live.durationSec = 1.0;
      return;
    }

    const boundClip = this.bindClipTracksToRoot(live.modelRoot, clip);
    const prevAction = live.currentAction;
    const canCrossfade =
      fadeDurationSec > 0.01 && prevAction !== null && live.currentClipName !== clip.name;

    if (canCrossfade && prevAction) {
      const nextAction = live.mixer.clipAction(boundClip);
      nextAction.reset();
      nextAction.setLoop(THREE.LoopRepeat, Infinity);
      nextAction.enabled = true;
      nextAction.setEffectiveTimeScale(1);
      nextAction.setEffectiveWeight(1);
      nextAction.play();
      prevAction.crossFadeTo(nextAction, fadeDurationSec, false);

      live.currentAction = nextAction;
      live.currentClipName = clip.name;
      live.durationSec = Math.max(0.1, clip.duration);
      live.localTime = 0;
      return;
    }

    live.mixer.stopAllAction();
    live.faceAction = null;
    live.currentFaceClipName = null;
    // Reset skeleton back to bind pose so bone rotations from Mixamo/Meshy/Bluey clips don't bleed into the next clip
    const resetSkeletons = new Set<THREE.Skeleton>();
    live.modelRoot.traverse((obj) => {
      const skinned = obj as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh && skinned.skeleton && !resetSkeletons.has(skinned.skeleton)) {
        resetSkeletons.add(skinned.skeleton);
        skinned.skeleton.pose();
      }
    });

    const action = live.mixer.clipAction(boundClip);
    action.reset();
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.play();

    live.currentAction = action;
    live.currentClipName = clip.name;
    live.durationSec = Math.max(0.1, clip.duration);
    live.localTime = 0;
    live.mixer.setTime(0);
  }

  public updateOptions(next: Partial<StageEngineOptions>) {
    const prevStyle = this.options.renderStyle;
    const prevOutline = this.options.outlineThickness;
    const prevColoredLineArt = this.options.coloredLineArt;
    const prevProps = this.options.activeProps;
    const prevPropInstances = this.options.propInstances;
    const prevSelectedPropUid = this.options.selectedPropUid;
    const prevDefaultItemOverrides = this.options.defaultItemOverrides;
    const prevSelectedDefaultItemId = this.options.selectedDefaultItemId;
    const prevRoom = this.options.roomPlateId;
    const prevPov = this.options.roomPovId;
    const prevBgUrl = this.options.bgImageUrl;
    const prevBgFit = this.options.bgFit;
    const prevHybridMode = this.options.hybridPropMode;
    const prevColorMgmt = this.options.colorManagement;
    const prevLensMm = this.options.cameraLensMm;
    const prevCameraMode = this.options.cameraMode;

    const prevGroundY = this.options.groundOffsetY;

    const prevTimeOfDay = this.options.timeOfDay;
    const prevStageLights = this.options.stageLights;

    this.options = {...this.options, ...next};

    const timeOfDayChanged =
      Boolean(next.timeOfDay) &&
      (next.timeOfDay?.id !== prevTimeOfDay?.id ||
        next.timeOfDay?.fxEnabled !== prevTimeOfDay?.fxEnabled ||
        next.timeOfDay?.strength !== prevTimeOfDay?.strength);

    this.stageRoot.position.y = this.options.groundOffsetY;
    if (
      typeof next.groundOffsetY === 'number' &&
      next.groundOffsetY !== prevGroundY &&
      this.isFreeOrbitMode()
    ) {
      this.syncOrbitBackdropPlane();
    }

    if (next.colorManagement && next.colorManagement !== prevColorMgmt) {
      this.applyColorManagement(next.colorManagement);
    }

    if (next.cameraMode && next.cameraMode !== prevCameraMode) {
      if (prevCameraMode === 'town3d' && next.cameraMode !== 'town3d') {
        this.leaveTown3DStage();
      }
      this.applyOrbitControlsBoundsForMode(next.cameraMode);
      if (next.cameraMode === 'town3d') {
        this.panoramaGlideActive = false;
        this.view25dGoal = null;
        this.camTransitionActive = false;
        this.camera.clearViewOffset();
        this.applyLocked25DView();
        this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
        this.syncOrbitBackdropPlane();
        this.enterTown3DStage(prevCameraMode === 'full3d');
      } else if (next.cameraMode === 'locked25d') {
        this.panoramaGlideActive = false;
        this.snapCameraToCalibrated25D();
        this.view25d = {zoom: 1, offsetNormX: 0, offsetNormY: 0};
        this.view25dGoal = null;
        this.applyLocked25DView();
        this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
        this.syncOrbitBackdropPlane();
      } else if (next.cameraMode === 'panorama360') {
        this.view25dGoal = null;
        this.camTransitionActive = false;
        this.camera.clearViewOffset();
        this.applyLocked25DView();
        this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
        this.syncOrbitBackdropPlane();
        this.syncPanorama360Stage(true);
      } else if (next.cameraMode === 'full3d') {
        this.view25dGoal = null;
        this.camTransitionActive = false;
        this.camera.clearViewOffset();
        this.applyLocked25DView();
        this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
        this.syncOrbitBackdropPlane();
        this.syncFull3DStage(true);
      } else {
        // Switching to classic Orbit 3D (restore telephoto FOV & classic framing)
        this.panoramaGlideActive = false;
        this.view25dGoal = null;
        this.camera.clearViewOffset();
        if (this.isContinuous360Mode(prevCameraMode) || prevCameraMode === 'town3d') {
          this.snapCameraToCalibrated25D();
        }
        this.applyLocked25DView();
        this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
        this.syncOrbitBackdropPlane();
      }
      this.applyTimeOfDayLighting();
      this.applyCustomStageLights();
      this.renderer.render(this.scene, this.camera);
    }

    if (
      next.cameraLensMm &&
      next.cameraLensMm !== prevLensMm &&
      !this.isContinuous360Mode()
    ) {
      const currentDist = this.camera.position.distanceTo(this.controls.target);
      const baseAt50 = currentDist / (prevLensMm / 50);
      const nextDist = computeDollyCompensatedDistance(baseAt50, next.cameraLensMm, 50);
      _camOffsetDir.copy(this.camera.position).sub(this.controls.target).normalize();
      this.camera.fov = focalLengthToFovDeg(next.cameraLensMm);
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(this.controls.target).addScaledVector(_camOffsetDir, nextDist);

      const lensScale = next.cameraLensMm / 50;
      this.controls.minDistance = 2.1 * lensScale;
      this.controls.maxDistance = 18.5 * lensScale;
      this.controls.update();
      this.syncOrbitBackdropPlane();
      if (this.options.cameraMode === 'locked25d') {
        this.applyLocked25DView();
      }
    }

    const roomChanged = Boolean(next.roomPlateId && next.roomPlateId !== prevRoom);
    const povChanged = Boolean(next.roomPovId && next.roomPovId !== prevPov);
    if (roomChanged || (povChanged && !this.isContinuous360Mode())) {
      this.sofaSquish = this.options.manualSquish;
      this.sofaSquishVel = 0;
      this.doorOpenVal = this.options.doorsOpen ? 1 : 0;
      this.doorOpenVel = 0;
      this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
      this.applyTimeOfDayLighting();
      this.syncOrbitBackdropPlane();
      if (roomChanged && this.options.cameraMode === 'panorama360') {
        this.syncPanorama360Stage(true);
      } else if (roomChanged && this.options.cameraMode === 'full3d') {
        this.syncFull3DStage(true);
      }
      if (this.activeHybridSet) {
        this.activeHybridSet.updateSquish(this.sofaSquish, null);
        if (this.activeHybridSet.hasDoors) {
          this.activeHybridSet.updateDoors(this.doorOpenVal);
        }
      }
      this.renderer.render(this.scene, this.camera);
    } else if (timeOfDayChanged) {
      this.applyTimeOfDayLighting();
      if (this.isFreeOrbitMode()) {
        this.syncOrbitBackdropPlane();
      }
      this.renderer.render(this.scene, this.camera);
    }

    if (next.stageLights !== undefined && next.stageLights !== prevStageLights) {
      this.applyCustomStageLights();
      this.renderer.render(this.scene, this.camera);
    }

    if (next.bgImageUrl && next.bgImageUrl !== prevBgUrl) {
      this.loadBgTextureForProjection(next.bgImageUrl);
    }

    if (next.renderStyle && next.renderStyle !== prevStyle) {
      const visualStyle = resolveFull3DVisualStyle(this.options.renderStyle);
      for (const roomHandle of this.full3dRooms.values()) {
        roomHandle.setVisualStyle?.(visualStyle);
      }
      this.haloHouse?.setVisualStyle?.(visualStyle);
      this.town3dWorld?.setVisualStyle?.(visualStyle);
      this.applyColorManagement(this.options.colorManagement);
      this.applyTimeOfDayLighting();
      this.applyCustomStageLights();
    }

    if (
      (next.hybridPropMode && next.hybridPropMode !== prevHybridMode) ||
      (typeof next.outlineThickness === 'number' && next.outlineThickness !== prevOutline) ||
      (next.renderStyle && next.renderStyle !== prevStyle)
    ) {
      this.syncHybridRootVisibility(Boolean(this.activeOneShot && this.oneShotLastFrame?.hideRoomProps));
      this.activeHybridSet?.setRenderMode(
        this.options.hybridPropMode,
        this.activeBgTexture,
        this.options.renderStyle === 'bing3d' ? 0 : this.options.outlineThickness,
        this.options.renderStyle === 'flat2d',
      );
      this.syncStagePropUniforms();
      this.renderer.render(this.scene, this.camera);
    }

    if (next.bgFit && next.bgFit !== prevBgFit) {
      this.syncOrbitBackdropPlane();
      this.updateHybridProjectionUniforms();
    }

    const activeTod = computeTimeOfDayEffect(
      this.options.timeOfDay ?? DEFAULT_TIME_OF_DAY_SETTINGS,
      isOutdoorRoom(this.options.roomPlateId),
    );
    const bingShadowMult = this.options.renderStyle === 'bing3d' ? 1.08 : 1.0;
    for (const actor of this.liveActors.values()) {
      (actor.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.min(
        0.85,
        this.options.shadowOpacity * activeTod.threeLights.shadowOpacityMult * bingShadowMult,
      );

      if (next.renderStyle && next.renderStyle !== prevStyle) {
        actor.modelRoot.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh || mesh.userData.isInkOutline) return;
          if (this.options.renderStyle === 'flat2d' && mesh.userData.flatMaterial) {
            mesh.material = mesh.userData.flatMaterial;
          } else if (this.options.renderStyle === 'bing3d' && mesh.userData.bingMaterial) {
            mesh.material = mesh.userData.bingMaterial;
          } else if (mesh.userData.softMaterial) {
            mesh.material = mesh.userData.softMaterial;
          }
        });
      }

      if (
        (typeof next.outlineThickness === 'number' && next.outlineThickness !== prevOutline) ||
        (next.renderStyle && next.renderStyle !== prevStyle)
      ) {
        const w = this.computeOutlineWorldWidth(this.getActorEffectiveScale(actor.spec));
        for (const u of actor.outlineUniforms) {
          u.value = w;
        }
        const visible = shouldShowActorOutlines(
          this.options.renderStyle,
          this.options.outlineThickness,
        );
        for (const pair of actor.outlinePairs) {
          pair.outline.visible = visible;
        }
      }

      if (typeof next.coloredLineArt === 'boolean' && next.coloredLineArt !== prevColoredLineArt) {
        const inkHex = resolveCharacterOutlineHex(actor.character, this.options.coloredLineArt);
        for (const pair of actor.outlinePairs) {
          const mat = pair.outline.material as THREE.MeshLambertMaterial;
          if (mat && mat.emissive) {
            mat.emissive.setHex(inkHex);
          }
        }
      }
    }

    if (
      (next.renderStyle && next.renderStyle !== prevStyle) ||
      (typeof next.outlineThickness === 'number' && next.outlineThickness !== prevOutline)
    ) {
      this.renderer.render(this.scene, this.camera);
    }

    if (next.selectedPropUid !== undefined && next.selectedPropUid !== prevSelectedPropUid) {
      this.selectedPropUid = next.selectedPropUid;
      this.updateSelectionVisuals();
      this.renderer.render(this.scene, this.camera);
    }

    if (
      next.selectedDefaultItemId !== undefined &&
      next.selectedDefaultItemId !== prevSelectedDefaultItemId
    ) {
      this.selectedDefaultItemId = next.selectedDefaultItemId;
      this.updateSelectionVisuals();
      this.renderer.render(this.scene, this.camera);
    }

    if (
      next.defaultItemOverrides !== undefined &&
      next.defaultItemOverrides !== prevDefaultItemOverrides
    ) {
      this.activeHybridSet?.applyItemOverrides(next.defaultItemOverrides);
      this.renderer.render(this.scene, this.camera);
    }

    if (next.propInstances && next.propInstances !== prevPropInstances) {
      this.syncPropInstances(next.propInstances);
    } else if (next.activeProps && next.activeProps !== prevProps && !this.options.propInstances) {
      this.syncPropInstances(createPropInstancesFromIds(next.activeProps));
    }
  }

  private syncStagePropUniforms() {
    const isFlat = this.options.renderStyle === 'flat2d';
    const showOutline = shouldShowActorOutlines(
      this.options.renderStyle,
      this.options.outlineThickness,
    );
    this.stagePropUniforms.minimal2DUniform.value = isFlat ? 1 : 0;
    this.stagePropUniforms.outlineWidthUniform.value = showOutline
      ? Math.max(0.002, this.options.outlineThickness * 0.0082)
      : 0;
    applyPlateHarmonyToUniforms(this.stagePropUniforms.plateHarmony, this.activePlateHarmony);

    for (const live of this.liveProps.values()) {
      live.propMesh.traverse((obj) => {
        if (obj.userData.isPropOutline) {
          obj.visible = showOutline;
        }
      });
    }
  }

  private disposePropGroup(root: THREE.Object3D) {
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
  }

  private createLiveStageProp(spec: StagePropInstance): LiveStageProp {
    const wrapper = new THREE.Group();
    wrapper.name = `prop_inst_${spec.uid}`;
    wrapper.userData.propUid = spec.uid;

    const contentGroup = new THREE.Group();
    contentGroup.userData.propUid = spec.uid;
    const propMesh = buildStageProp(spec.propId, this.stagePropUniforms);
    propMesh.userData.propUid = spec.uid;
    contentGroup.add(propMesh);
    wrapper.add(contentGroup);

    // Measure natural footprint radius for crisp floor selection ring + rotation handle
    const box = new THREE.Box3().setFromObject(propMesh);
    const size = new THREE.Vector3();
    box.getSize(size);
    const baseRadius = Math.max(0.28, Math.min(0.95, Math.max(size.x, size.z) * 0.56));

    // Selection gizmo: warm orange floor ring + directional stem + mint-teal draggable rotation knob
    const gizmoGroup = new THREE.Group();
    gizmoGroup.visible = false;

    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.0, 44),
      new THREE.MeshBasicMaterial({
        color: 0xe87a3e,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.022;
    ringMesh.renderOrder = 10;
    gizmoGroup.add(ringMesh);

    const stemMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.012, 0.28),
      new THREE.MeshBasicMaterial({
        color: 0x56c596,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    stemMesh.position.set(0, 0.026, 0.14);
    stemMesh.renderOrder = 11;
    gizmoGroup.add(stemMesh);

    const rotateHandleMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 18, 14),
      new THREE.MeshBasicMaterial({
        color: 0x45c493,
        toneMapped: false,
      }),
    );
    rotateHandleMesh.userData.propRotateHandleUid = spec.uid;
    rotateHandleMesh.position.set(0, 0.075, 0.28);
    rotateHandleMesh.renderOrder = 12;

    // Crisp cream ring collar on the rotation handle so it reads clearly on any floor color
    const handleCollar = new THREE.Mesh(
      new THREE.RingGeometry(0.095, 0.125, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfaf6f0,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    handleCollar.rotation.x = -Math.PI / 2;
    handleCollar.position.y = -0.05;
    rotateHandleMesh.add(handleCollar);
    gizmoGroup.add(rotateHandleMesh);

    wrapper.add(gizmoGroup);

    const live: LiveStageProp = {
      uid: spec.uid,
      propId: spec.propId,
      wrapper,
      contentGroup,
      propMesh,
      gizmoGroup,
      ringMesh,
      stemMesh,
      rotateHandleMesh,
      baseRadius,
      tintHex: null,
      spec,
    };

    this.applyLiveStagePropTransform(live, spec);
    return live;
  }

  private applyLiveStagePropTransform(live: LiveStageProp, spec: StagePropInstance) {
    live.spec = spec;
    if (this.draggingPropUid !== live.uid) {
      live.wrapper.position.x = spec.x;
      live.wrapper.position.z = spec.z;
    }
    live.wrapper.position.y = spec.y;
    if (this.rotatingPropUid !== live.uid) {
      live.wrapper.rotation.y = spec.rotY;
    }
    live.contentGroup.scale.setScalar(spec.scale);

    // Keep gizmo ring fitted to scaled prop while keeping the rotation handle ergonomically sized
    const ringRadius = Math.max(0.34, Math.min(1.85, live.baseRadius * spec.scale + 0.08));
    live.ringMesh.scale.set(ringRadius, ringRadius, 1);
    const stemLen = 0.24;
    live.stemMesh.position.set(0, 0.026, ringRadius + stemLen * 0.5);
    live.rotateHandleMesh.position.set(0, 0.075, ringRadius + stemLen);

    if (live.tintHex !== spec.tintHex) {
      live.tintHex = spec.tintHex;
      applyStagePropTint(live.propMesh, spec.tintHex);
    }
  }

  private syncPropInstances(instances: StagePropInstance[]) {
    const activeUids = new Set(instances.map((i) => i.uid));

    // Remove & dispose deleted prop instances
    for (const [uid, live] of Array.from(this.liveProps.entries())) {
      if (!activeUids.has(uid)) {
        this.propsRoot.remove(live.wrapper);
        this.disposePropGroup(live.wrapper);
        this.liveProps.delete(uid);
      }
    }

    for (const spec of instances) {
      let live = this.liveProps.get(spec.uid);
      if (!live) {
        live = this.createLiveStageProp(spec);
        this.propsRoot.add(live.wrapper);
        this.liveProps.set(spec.uid, live);
      } else if (live.propId !== spec.propId) {
        // Prop type swapped in place: rebuild mesh while keeping wrapper, gizmo, position, rotation, scale, tint
        live.contentGroup.remove(live.propMesh);
        this.disposePropGroup(live.propMesh);
        const nextMesh = buildStageProp(spec.propId, this.stagePropUniforms);
        nextMesh.userData.propUid = spec.uid;
        live.contentGroup.add(nextMesh);
        live.propMesh = nextMesh;
        live.propId = spec.propId;
        live.tintHex = null; // force re-apply tint to new mesh
        const box = new THREE.Box3().setFromObject(nextMesh);
        const size = new THREE.Vector3();
        box.getSize(size);
        live.baseRadius = Math.max(0.28, Math.min(0.95, Math.max(size.x, size.z) * 0.56));
        this.applyLiveStagePropTransform(live, spec);
      } else {
        this.applyLiveStagePropTransform(live, spec);
      }
    }

    if (this.selectedPropUid && !activeUids.has(this.selectedPropUid)) {
      this.selectedPropUid = null;
    }

    this.syncStagePropUniforms();
    this.updateSelectionVisuals();
    this.renderer.render(this.scene, this.camera);
    this.softwareGlDirtyFrames = 0;
  }

  public setSelectedActor(uid: string) {
    this.selectedActorUid = uid;
    this.updateSelectionVisuals();
    this.markSoftwareGlDirty(2);
  }

  private updateSelectionVisuals() {
    const showRing = !this.activeOneShot && this.liveActors.size > 1;
    for (const actor of this.liveActors.values()) {
      actor.selectionRing.visible = showRing && actor.uid === this.selectedActorUid;
    }
    const showPropGizmo = !this.activeOneShot;
    for (const prop of this.liveProps.values()) {
      prop.gizmoGroup.visible = showPropGizmo && prop.uid === this.selectedPropUid;
    }
    this.activeHybridSet?.setSelectedItemId(showPropGizmo ? this.selectedDefaultItemId : null);
  }

  public seekSelectedActor(timeSec: number) {
    this.markSoftwareGlDirty(2);
    if (this.activeOneShot) {
      this.seekOneShot(timeSec);
      return;
    }
    const actor = this.liveActors.get(this.selectedActorUid);
    if (!actor) return;
    actor.localTime = Math.max(0, Math.min(actor.durationSec, timeSec));
    const sampled = quantizeTimeForSteppedFps(actor.localTime, this.options.stepped12fps);
    actor.mixer.setTime(sampled);
    this.applyMorphsToActor(actor, 0);
  }

  public startOneShot(id: OneShotId, startTimeSec = 0) {
    this.activeOneShot = id;
    const dur = getOneShotDurationSec(id);
    this.oneShotTime = Math.max(0, Math.min(dur, startTimeSec));
    this.oneShotImpactFired = id === 'stairs_to_sofa' && this.oneShotTime >= 6.45;
    this.oneShotFiredImpacts.clear();
    this.oneShotControlledUids.clear();
    this.oneShotCameraTracking = true;
    this.view25dGoal = null;
    this.camTransitionActive = false;
    this.controls.enabled = false;
    this.updateSelectionVisuals();
    this.syncOrbitBackdropPlane();
    this.applyOneShotState(this.oneShotTime, 0, true);
    this.renderer.render(this.scene, this.camera);
  }

  public stopOneShot(restoreSpec = true) {
    if (!this.activeOneShot) return;
    const prevId = this.activeOneShot;
    this.activeOneShot = null;
    this.oneShotLastFrame = null;
    this.oneShotImpactFired = false;
    this.oneShotFiredImpacts.clear();
    this.oneShotControlledUids.clear();
    this.oneShotCameraTracking = true;
    this.updateSelectionVisuals();

    // Hide cinematic props & restore room 3D props (respecting current POV hybridPropMode)
    this.yogaBallProp.root.visible = false;
    this.swivelChairProp.root.visible = false;
    this.syncHybridRootVisibility(false);

    // Restore camera lens FOV, roll, and locked 2.5D mode cleanly after multi-cut shots
    this.camera.up.set(0, 1, 0);
    this.camera.fov = focalLengthToFovDeg(this.options.cameraLensMm);
    this.camera.updateProjectionMatrix();
    const isMultiCutShot = prevId === 'ball_chase' || prevId === 'bed_toss';
    if (isMultiCutShot && this.options.cameraMode !== 'locked25d') {
      this.options.cameraMode = 'locked25d';
      this.controls.enabled = false;
      this.snapCameraToCalibrated25D();
      this.view25d = {zoom: 1, offsetNormX: 0, offsetNormY: 0};
      this.view25dGoal = null;
      this.applyLocked25DView();
      this.callbacks.onCameraModeChange?.('locked25d');
    } else if (isMultiCutShot) {
      this.snapCameraToCalibrated25D();
      this.view25d = {zoom: 1, offsetNormX: 0, offsetNormY: 0};
      this.applyLocked25DView();
    }
    this.syncOrbitBackdropPlane();

    if (restoreSpec) {
      for (const actor of this.liveActors.values()) {
        actor.wrapper.visible = true;
        actor.wrapper.position.set(actor.spec.x, actor.spec.seatY ?? 0, actor.spec.z);
        actor.wrapper.rotation.set(0, actor.spec.rotY, 0);
        actor.modelRoot.position.set(0, 0, 0);
        const scaleMult = clampActorScaleMultiplier(actor.spec.scaleMultiplier);
        const effScale = computeEffectiveActorScale(actor.character.canonicalScale, scaleMult);
        actor.modelRoot.scale.setScalar(effScale);
        const outlineW = this.computeOutlineWorldWidth(effScale);
        for (const u of actor.outlineUniforms) {
          u.value = outlineW;
        }
        actor.contactShadow.scale.set(1.18 * scaleMult, 0.76 * scaleMult, 1);
        (actor.contactShadow.material as THREE.MeshBasicMaterial).opacity = this.options.shadowOpacity;
        if (actor.currentClipName !== actor.spec.actionName) {
          this.playClipOnActor(actor, actor.spec.actionName);
        }
        this.applyFaceRigToActor(actor, undefined);
        this.applyMorphsToActor(actor, 0, {
          morphWeights: actor.spec.morphWeights,
          handLeft: actor.spec.handLeft,
          handRight: actor.spec.handRight,
          clearOtherFaceMorphs: true,
        });
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  public seekOneShot(timeSec: number) {
    if (!this.activeOneShot) return;
    const dur = getOneShotDurationSec(this.activeOneShot);
    const clamped = Math.max(0, Math.min(dur, timeSec));
    this.oneShotTime = clamped;
    this.oneShotImpactFired = this.activeOneShot === 'stairs_to_sofa' && clamped >= 6.45;
    this.oneShotFiredImpacts.clear();
    this.applyOneShotState(clamped, 0, true);
    this.renderer.render(this.scene, this.camera);
  }

  private evaluateActiveOneShotFrame(tSec: number, rigType: CharacterDef['rigType']): OneShotFrameState | null {
    if (!this.activeOneShot) return null;
    const isPortrait = this.offlineRenderSize
      ? this.offlineRenderSize.width < this.offlineRenderSize.height
      : this.container.clientWidth < this.container.clientHeight;
    if (this.activeOneShot === 'ball_chase') {
      return evaluateBallChaseShot(
        tSec,
        rigType,
        this.options.roomPlateId,
        this.options.groundOffsetY,
        isPortrait,
      );
    }
    if (this.activeOneShot === 'bed_toss') {
      return evaluateBedTossShot(
        tSec,
        rigType,
        this.options.groundOffsetY,
        isPortrait,
      );
    }
    return evaluateStairsToSofaShot(tSec, rigType, isPortrait);
  }

  private applyFaceRigToActor(actor: LiveActor, faceRig?: OneShotFaceRigState) {
    const rest = actor.faceRest;
    // Always restore rest transforms first so facial bones never drift across frames or clips
    if (actor.browL) {
      actor.browL.position.copy(rest.browLPos);
      actor.browL.rotation.copy(rest.browLRot);
    }
    if (actor.browR) {
      actor.browR.position.copy(rest.browRPos);
      actor.browR.rotation.copy(rest.browRRot);
    }
    if (actor.earL) {
      actor.earL.rotation.copy(rest.earLRot);
    }
    if (actor.earR) {
      actor.earR.rotation.copy(rest.earRRot);
    }
    if (actor.blushL) {
      actor.blushL.scale.copy(rest.blushLScale);
    }
    if (actor.blushR) {
      actor.blushR.scale.copy(rest.blushRScale);
    }

    if (!faceRig) return;

    const browRaise = Math.max(-1, Math.min(1, faceRig.browRaise ?? 0));
    const browTilt = Math.max(-1, Math.min(1, faceRig.browTilt ?? 0));
    const earPerk = Math.max(-1, Math.min(1, faceRig.earPerk ?? 0));
    const blushBoost = Math.max(0, Math.min(1, faceRig.blushBoost ?? 0));

    // Expressive cartoon brow lift + tilt (pushed slightly forward in +Z so brows never clip inside forehead fur)
    const browLiftY = browRaise >= 0 ? browRaise * 0.22 : browRaise * 0.18;
    const browLiftZ = Math.abs(browRaise) > 0.25 ? 0.042 : 0.015;
    const tiltRad = browTilt * 0.56;
    if (actor.browL) {
      actor.browL.position.y += browLiftY;
      actor.browL.position.z += browLiftZ;
      actor.browL.rotation.z += tiltRad;
    }
    if (actor.browR) {
      actor.browR.position.y += browLiftY;
      actor.browR.position.z += browLiftZ;
      actor.browR.rotation.z -= tiltRad;
    }

    // Ear perk upright/forward (> 0) or splay flat/back (< 0) for effort heave, wind rush & splat comedy
    const earRollRad = earPerk >= 0 ? earPerk * 0.18 : earPerk * 0.38;
    const earPitchRad = earPerk >= 0 ? earPerk * 0.15 : earPerk * 0.42;
    if (actor.earL) {
      actor.earL.rotation.z += earRollRad;
      actor.earL.rotation.x += earPitchRad;
    }
    if (actor.earR) {
      actor.earR.rotation.z -= earRollRad;
      actor.earR.rotation.x += earPitchRad;
    }

    // Additive expressive Head bone acting (applied right after clip sampling so animations stay lively)
    if (actor.headBone) {
      if (faceRig.headPitch) actor.headBone.rotation.x += faceRig.headPitch;
      if (faceRig.headYaw) actor.headBone.rotation.y += faceRig.headYaw;
      if (faceRig.headRoll) actor.headBone.rotation.z += faceRig.headRoll;
    }

    // Rosy cheek pop during giggles, awe, and embarrassed face-plant
    if (blushBoost > 0.001) {
      const blushScale = 1 + blushBoost * 0.46;
      if (actor.blushL) actor.blushL.scale.multiplyScalar(blushScale);
      if (actor.blushR) actor.blushR.scale.multiplyScalar(blushScale);
    }
  }

  private applyPoseToLiveActor(
    actor: LiveActor,
    pose: {
      visible: boolean;
      x: number;
      y: number;
      z: number;
      rotY: number;
      bodyPitchRad?: number;
      bodyRollRad?: number;
      scaleMultiplier: number;
      groundFeet: boolean;
      centerHorizontal: boolean;
      airFactor: number;
      isSeatedOnSofa: boolean;
      actionName: string;
      clipTimeSec: number;
      morphWeights: Record<string, number>;
      faceRig?: OneShotFaceRigState;
      handLeft: HandShapeName;
      handRight: HandShapeName;
    },
    dt: number,
  ) {
    const resolvedAction =
      actor.character.rigType === 'naoki' ? 'AN_Naoki_Expressive_192f' : pose.actionName;
    if (actor.currentClipName !== resolvedAction) {
      this.playClipOnActor(actor, resolvedAction);
    }

    actor.wrapper.visible = pose.visible;
    const scaleMult = clampActorScaleMultiplier(pose.scaleMultiplier);
    const effScale = computeEffectiveActorScale(actor.character.canonicalScale, scaleMult);
    actor.modelRoot.scale.setScalar(effScale);
    const outlineW = this.computeOutlineWorldWidth(effScale);
    for (const u of actor.outlineUniforms) {
      u.value = outlineW;
    }

    const squishDip = pose.isSeatedOnSofa ? Math.max(0, this.sofaSquish) * 0.14 : 0;
    actor.wrapper.position.set(pose.x, pose.y - squishDip, pose.z);
    actor.wrapper.rotation.set(pose.bodyPitchRad ?? 0, pose.rotY, pose.bodyRollRad ?? 0);

    const onStairs =
      this.activeOneShot === 'stairs_to_sofa' &&
      !pose.isSeatedOnSofa &&
      pose.groundFeet &&
      pose.y > 0.02;
    const shadowScale = 1 - pose.airFactor * 0.28;
    const baseShadowW = onStairs ? 1.04 : 1.18;
    const baseShadowD = onStairs ? 0.62 : 0.76;
    actor.contactShadow.scale.set(
      baseShadowW * scaleMult * shadowScale,
      baseShadowD * scaleMult * shadowScale,
      1,
    );
    const stairBoost = onStairs ? 1.45 : 1.0;
    (actor.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.min(
      0.86,
      this.options.shadowOpacity * stairBoost * (1 - pose.airFactor * 0.85),
    );

    const clipDur = Math.max(0.1, actor.durationSec);
    actor.localTime = pose.clipTimeSec % clipDur;
    const sampled = quantizeTimeForSteppedFps(
      actor.localTime,
      this.options.stepped12fps,
      this.offlineSteppedRate,
    );
    actor.modelRoot.position.set(0, 0, 0);
    actor.mixer.setTime(sampled);
    this.applyFaceRigToActor(actor, pose.faceRig);
    actor.wrapper.updateMatrixWorld(true);

    if (pose.isSeatedOnSofa || !pose.groundFeet) {
      if (pose.centerHorizontal && actor.hipsBone) {
        actor.hipsBone.getWorldPosition(_hipsPos);
        actor.wrapper.worldToLocal(_hipsPos);
        actor.modelRoot.position.set(-_hipsPos.x, 0, -_hipsPos.z);
        actor.modelRoot.updateMatrixWorld(true);
      }
    } else if (actor.footL && actor.footR) {
      actor.footL.getWorldPosition(_footLPos);
      actor.wrapper.worldToLocal(_footLPos);
      actor.footR.getWorldPosition(_footRPos);
      actor.wrapper.worldToLocal(_footRPos);
      const avgX = (_footLPos.x + _footRPos.x) * 0.5;
      const avgZ = (_footLPos.z + _footRPos.z) * 0.5;
      const solePad = 0.016 * effScale;
      const minFootY = Math.min(_footLPos.y, _footRPos.y) - solePad;
      const offX = pose.centerHorizontal ? -avgX : 0;
      const offZ = pose.centerHorizontal ? -avgZ : 0;
      const offY = pose.groundFeet ? -minFootY : 0;
      actor.modelRoot.position.set(offX, offY, offZ);
      actor.modelRoot.updateMatrixWorld(true);
    }

    this.applyMorphsToActor(actor, dt, {
      morphWeights: pose.morphWeights,
      handLeft: pose.handLeft,
      handRight: pose.handRight,
      clearOtherFaceMorphs: true,
    });
  }

  private applyOneShotState(
    tSec: number,
    dt: number,
    immediate: boolean,
    actorTimeOverrideSec?: number,
  ): OneShotFrameState | null {
    if (!this.activeOneShot) return null;
    const sel = this.liveActors.get(this.selectedActorUid) ?? this.liveActors.values().next().value;
    if (!sel) return null;

    const cameraFrame = this.evaluateActiveOneShotFrame(tSec, sel.character.rigType);
    if (!cameraFrame) return null;
    const rawActorFrame =
      actorTimeOverrideSec !== undefined && Math.abs(actorTimeOverrideSec - tSec) > 1e-6
        ? this.evaluateActiveOneShotFrame(actorTimeOverrideSec, sel.character.rigType)
        : null;
    // Prevent 1-frame pose pops across hard camera cuts when characters run on twos
    const actorFrame =
      rawActorFrame && rawActorFrame.phaseId === cameraFrame.phaseId ? rawActorFrame : cameraFrame;
    const frame = cameraFrame;
    this.oneShotLastFrame = frame;

    // Toggle room 3D props cleanly when a shot needs an unobstructed chase lane or upward ceiling beat
    this.syncHybridRootVisibility(Boolean(frame.hideRoomProps));

    // Update giant 3D mint-green yoga ball when present
    if (actorFrame.yogaBall) {
      this.yogaBallProp.update({
        ...actorFrame.yogaBall,
        shadowOpacity: Math.min(0.82, this.options.shadowOpacity * 0.95),
      });
    } else {
      this.yogaBallProp.root.visible = false;
    }

    // Update pastel sage-green swivel desk chair when present ('bed_toss')
    if (actorFrame.swivelChair) {
      this.swivelChairProp.update({
        ...actorFrame.swivelChair,
        shadowOpacity: Math.min(0.75, this.options.shadowOpacity * 0.9),
      });
    } else {
      this.swivelChairProp.root.visible = false;
    }

    // Fire mattress / sofa spring bounce impacts (supports both single-impact and multi-impact scenes)
    if (frame.triggerSofaImpact) {
      if (frame.impactId) {
        if (!this.oneShotFiredImpacts.has(frame.impactId)) {
          this.oneShotFiredImpacts.add(frame.impactId);
          this.sofaSquishVel += 5.2;
        }
      } else if (!this.oneShotImpactFired) {
        this.oneShotImpactFired = true;
        this.sofaSquishVel += 4.6;
      }
    } else if (this.activeOneShot === 'stairs_to_sofa' && tSec < 5.0) {
      this.oneShotImpactFired = false;
    } else if (this.activeOneShot === 'bed_toss' && tSec < 0.8) {
      this.oneShotFiredImpacts.clear();
    }

    // Apply choreography pose to Star actor (user's selected character)
    this.oneShotControlledUids.clear();
    this.oneShotControlledUids.add(sel.uid);
    this.applyPoseToLiveActor(
      sel,
      {
        visible: actorFrame.actorVisible !== false,
        x: actorFrame.x,
        y: actorFrame.y,
        z: actorFrame.z,
        rotY: actorFrame.rotY,
        bodyPitchRad: actorFrame.bodyPitchRad,
        bodyRollRad: actorFrame.bodyRollRad,
        scaleMultiplier: actorFrame.scaleMultiplier,
        groundFeet: actorFrame.groundFeet,
        centerHorizontal: actorFrame.centerHorizontal,
        airFactor: actorFrame.airFactor,
        isSeatedOnSofa: actorFrame.isSeatedOnSofa,
        actionName: actorFrame.actionName,
        clipTimeSec: actorFrame.clipTimeSec,
        morphWeights: actorFrame.morphWeights,
        faceRig: actorFrame.faceRig,
        handLeft: actorFrame.handLeft,
        handRight: actorFrame.handRight,
      },
      dt,
    );

    // Apply synchronized poses to supporting family actors when present (Parent + Sibling in 'bed_toss')
    if (actorFrame.extraActors && actorFrame.extraActors.length > 0) {
      const others = Array.from(this.liveActors.values()).filter((a) => a.uid !== sel.uid);
      actorFrame.extraActors.forEach((extra: OneShotSupportingActorState, idx: number) => {
        const supportActor = others[idx];
        if (!supportActor) return;
        this.oneShotControlledUids.add(supportActor.uid);
        this.applyPoseToLiveActor(supportActor, extra, dt);
      });
    }

    // Immediate scrub sync for minimalist 2D Bluey mattress crease lines when seeking paused timeline
    if (immediate && this.activeHybridSet && this.options.hybridPropMode !== 'off') {
      if (frame.phaseId === 'bed_splat_landing' && frame.isSeatedOnSofa) {
        this.sofaSquish = 0.46;
        this.activeHybridSet.updateSquish(0.46, frame.x);
      } else if (frame.phaseId === 'bed_toss1_bounce' && frame.extraActors?.[1]?.isSeatedOnSofa) {
        this.sofaSquish = 0.42;
        this.activeHybridSet.updateSquish(0.42, frame.extraActors[1].x);
      } else if (frame.isSeatedOnSofa) {
        this.sofaSquish = 0.4;
        this.activeHybridSet.updateSquish(0.4, frame.x);
      } else {
        this.sofaSquish = this.options.manualSquish;
        this.activeHybridSet.updateSquish(this.sofaSquish, null);
      }
    }

    // Camera choreography: supports both continuous Locked 2.5D push-in AND multi-cut Orbit3D <-> Locked25D editing
    if (this.oneShotCameraTracking) {
      const targetMode: StageCameraMode = frame.cameraMode ?? 'locked25d';
      const modeChanged = this.options.cameraMode !== targetMode;

      if (targetMode === 'orbit3d' && frame.orbitCamera) {
        if (modeChanged) {
          this.options.cameraMode = 'orbit3d';
          this.controls.enabled = false;
          this.view25dGoal = null;
          this.camera.clearViewOffset();
          this.applyLocked25DView();
          this.syncOrbitBackdropPlane();
          this.callbacks.onCameraModeChange?.('orbit3d');
        }
        const oc = frame.orbitCamera;
        if (Math.abs(this.camera.fov - oc.fovDeg) > 0.05) {
          this.camera.fov = oc.fovDeg;
          this.camera.updateProjectionMatrix();
        }
        const roll = oc.rollRad ?? 0;
        this.camera.up.set(Math.sin(roll), Math.cos(roll), 0);
        this.camera.position.set(oc.position[0], oc.position[1], oc.position[2]);
        this.controls.target.set(oc.target[0], oc.target[1], oc.target[2]);
        this.camera.lookAt(this.controls.target);
        this.camTransitionActive = false;
      } else {
        if (modeChanged) {
          this.options.cameraMode = 'locked25d';
          this.controls.enabled = false;
          this.camera.up.set(0, 1, 0);
          this.snapCameraToCalibrated25D();
          this.syncOrbitBackdropPlane();
          this.callbacks.onCameraModeChange?.('locked25d');
        }
        if (immediate || dt <= 0 || frame.hardCut || modeChanged) {
          this.view25d = {...frame.view25d};
        } else {
          const k = 6.5;
          this.view25d = {
            zoom: THREE.MathUtils.damp(this.view25d.zoom, frame.view25d.zoom, k, dt),
            offsetNormX: THREE.MathUtils.damp(
              this.view25d.offsetNormX,
              frame.view25d.offsetNormX,
              k,
              dt,
            ),
            offsetNormY: THREE.MathUtils.damp(
              this.view25d.offsetNormY,
              frame.view25d.offsetNormY,
              k,
              dt,
            ),
          };
        }
        this.applyLocked25DView();
      }
    }

    if (immediate) {
      this.callbacks.onTelemetry({
        timeSec: frame.timeSec,
        durationSec: frame.durationSec,
        clipName: frame.actionName,
        loadedActorCount: this.liveActors.size,
        oneShotPhaseId: frame.phaseId,
        oneShotPhaseLabel: frame.phaseLabel,
        oneShotExpressionLabel: frame.expressionLabel,
      });
    }

    return frame;
  }

  private getSelectedFocusParams() {
    const selected = this.liveActors.get(this.selectedActorUid);
    const focusX = selected ? selected.wrapper.position.x : 0;
    const focusZ = selected ? selected.wrapper.position.z : 0;
    const seatY = selected ? (selected.spec.seatY ?? 0) : 0;
    const scale = selected ? this.getActorEffectiveScale(selected.spec) : 0.7;
    const baseY = this.options.groundOffsetY;
    const charH = 2.85 * scale;
    const lensScale = this.options.cameraLensMm / 50;
    return {focusX, focusZ, seatY, baseY, charH, lensScale};
  }

  private computeOpticalGoalForPreset(preset: CameraPresetId): Locked25DViewState {
    const {focusX, focusZ, seatY, baseY, charH} = this.getSelectedFocusParams();
    const isPortrait = this.container.clientWidth < this.container.clientHeight;
    if (preset === 'full' || preset === 'far') {
      return computeOpticalShotGoal(preset, 0.5, 0.5, isPortrait);
    }

    // Project selected actor focus point into unzoomed screen coordinates [0..1]
    this.camera.clearViewOffset();
    this.camera.updateMatrixWorld();
    const targetY = baseY + seatY + charH * computeOpticalShotFocusHeightFactor(preset);
    _hitPoint.set(focusX, targetY, focusZ).project(this.camera);
    this.applyLocked25DView();

    const normX = (_hitPoint.x + 1) * 0.5;
    const normY = (1 - _hitPoint.y) * 0.5;
    return computeOpticalShotGoal(preset, normX, normY, isPortrait);
  }

  public setCameraPreset(preset: CameraPresetId, immediate = false) {
    this.markSoftwareGlDirty(2);
    if (this.activeOneShot) {
      this.oneShotCameraTracking = false;
    }

    // In Full 3D mode, keep the user inside the Full 3D room and smoothly frame any shot preset within room bounds!
    if (this.options.cameraMode === 'full3d') {
      const bounds = computeFull3DRoomBounds(
        this.options.roomPlateId,
        this.options.groundOffsetY - 0.025,
      );
      const focus = this.getSelectedFocusParams();
      const baseTargetX = focus.focusX * 0.45;
      const baseTargetZ = focus.focusZ * 0.35;
      const floorY = bounds.floorY;
      const maxR = bounds.maxDistance;
      let goalPos: [number, number, number] = [0, bounds.cameraY, bounds.defaultRadius];
      let goalTarget: [number, number, number] = [0, bounds.targetY, 0];

      switch (preset) {
        case 'far':
          goalPos = [0, bounds.cameraY + 0.14, maxR];
          goalTarget = [0, bounds.targetY + 0.18, -0.3];
          break;
        case 'full':
          goalPos = [0, bounds.cameraY, bounds.defaultRadius];
          goalTarget = [0, bounds.targetY, 0];
          break;
        case 'medium':
          goalPos = [baseTargetX, floorY + 1.28, Math.min(maxR, 2.85)];
          goalTarget = [baseTargetX, floorY + 0.92, baseTargetZ];
          break;
        case 'closeup':
          goalPos = [baseTargetX, floorY + 1.15, Math.min(maxR, 2.05)];
          goalTarget = [baseTargetX, floorY + 0.98, baseTargetZ];
          break;
        case 'ecu':
          goalPos = [baseTargetX, floorY + 1.08, Math.max(bounds.minDistance, 1.65)];
          goalTarget = [baseTargetX, floorY + 1.02, baseTargetZ];
          break;
        case 'high':
          goalPos = [0.65, Math.min(bounds.ceilingY - 0.65, floorY + 3.45), Math.min(maxR, 3.35)];
          goalTarget = [0, floorY + 0.95, -0.85];
          break;
        case 'topdown':
          goalPos = [0, Math.min(bounds.ceilingY - 0.5, floorY + 3.95), 1.45];
          goalTarget = [0, floorY + 0.5, -0.6];
          break;
        case 'low':
          goalPos = [0, floorY + 0.68, Math.min(maxR, 3.65)];
          goalTarget = [0, Math.min(bounds.ceilingY - 1.2, floorY + 2.25), -2.2];
          break;
        case 'angle34':
          goalPos = [-2.55, bounds.cameraY + 0.35, 2.85];
          goalTarget = [0.4, bounds.targetY + 0.25, -1.2];
          break;
      }

      this.panoramaGlideActive = false;
      _camGoalPos.set(goalPos[0], goalPos[1], goalPos[2]);
      _camGoalTarget.set(goalTarget[0], goalTarget[1], goalTarget[2]);
      if (immediate) {
        this.camera.position.copy(_camGoalPos);
        this.controls.target.copy(_camGoalTarget);
        this.camera.lookAt(this.controls.target);
        this.controls.update();
        this.camTransitionActive = false;
      } else {
        this.camTransitionActive = true;
      }
      return;
    }

    const desiredMode = getCameraModeForShot(preset);

    // 2.5D Straight & Zoom shots automatically lock to pixel-aligned 2.5D mode
    if (desiredMode === 'locked25d') {
      if (this.options.cameraMode !== 'locked25d') {
        this.options.cameraMode = 'locked25d';
        this.panoramaGlideActive = false;
        this.applyOrbitControlsBoundsForMode('locked25d');
        this.snapCameraToCalibrated25D();
        this.view25d = {zoom: 1, offsetNormX: 0, offsetNormY: 0};
        this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
        this.syncOrbitBackdropPlane();
        this.callbacks.onCameraModeChange?.('locked25d');
      }

      const goal = this.computeOpticalGoalForPreset(preset);
      if (immediate) {
        this.view25d = {...goal};
        this.view25dGoal = null;
        this.applyLocked25DView();
      } else {
        this.view25dGoal = goal;
      }
      return;
    }

    // 3D Multi-Angle shots (High / Top-Down / Low / 3/4) automatically unlock Orbit 3D
    if (this.options.cameraMode !== 'orbit3d') {
      const wasContinuous = this.isContinuous360Mode(this.options.cameraMode);
      this.options.cameraMode = 'orbit3d';
      this.panoramaGlideActive = false;
      this.applyOrbitControlsBoundsForMode('orbit3d');
      if (wasContinuous) {
        this.snapCameraToCalibrated25D();
      }
      this.view25dGoal = null;
      this.camera.clearViewOffset();
      this.applyLocked25DView();
      this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
      this.syncOrbitBackdropPlane();
      this.renderer.render(this.scene, this.camera);
      this.callbacks.onCameraModeChange?.('orbit3d');
    }

    const pose = computeOrbitShotPose(preset, this.getSelectedFocusParams());
    _camGoalTarget.set(pose.target[0], pose.target[1], pose.target[2]);
    _camGoalPos.set(pose.position[0], pose.position[1], pose.position[2]);

    if (immediate) {
      this.camera.position.copy(_camGoalPos);
      this.controls.target.copy(_camGoalTarget);
      this.camera.lookAt(this.controls.target);
      this.controls.update();
      this.camTransitionActive = false;
    } else {
      this.camTransitionActive = true;
    }
  }

  /**
   * Exports a Bluey-style 2x2 multi-shot contact sheet PNG (Straight, Face Zoom, High Angle, Top-Down)
   * without disturbing the user's current camera angle.
   */
  public captureMultiShotSheetPng(
    bgImg: HTMLImageElement | null,
    bgFit: 'cover' | 'contain',
    colorGrade?: ColorGradeSettings,
    timeOfDay?: TimeOfDaySettings,
    skyReplaced = false,
    stageLights?: StageLightsSettings,
  ): string {
    const gradeEffect = colorGrade ? computeColorGradeEffect(colorGrade) : null;
    const todEffect = computeTimeOfDayEffect(
      timeOfDay ?? this.options.timeOfDay ?? DEFAULT_TIME_OF_DAY_SETTINGS,
      isOutdoorRoom(this.options.roomPlateId),
    );
    const gradeOnlyFilter = gradeEffect?.isActive ? gradeEffect.cssFilter : 'none';
    const mergedFilter = combineCssFilters(todEffect.relightCssFilter, gradeOnlyFilter);
    const shots: Array<{id: CameraPresetId; caption: string}> = [
      {id: 'full', caption: '1 · Lurus (Master)'},
      {id: 'closeup', caption: '2 · Zoom Wajah'},
      {id: 'high', caption: '3 · Dari Atas (45°)'},
      {id: 'topdown', caption: '4 · Top-Down'},
    ];

    // Snapshot exact camera/mode state so we can restore seamlessly
    const savedMode = this.options.cameraMode;
    const savedView25d = {...this.view25d};
    const savedView25dGoal = this.view25dGoal ? {...this.view25dGoal} : null;
    const savedCamPos = this.camera.position.clone();
    const savedTarget = this.controls.target.clone();
    const savedTransition = this.camTransitionActive;
    const prevCallback = this.callbacks.onCameraModeChange;
    const prevViewportCb = this.callbacks.onViewportTransform;
    // Silence React UI callbacks during synchronous offscreen sheet capture
    this.callbacks.onCameraModeChange = undefined;
    this.callbacks.onViewportTransform = undefined;

    const webglCanvas = this.renderer.domElement;
    const tileW = Math.max(480, Math.min(960, Math.round(webglCanvas.width * 0.65)));
    const tileH = Math.max(270, Math.round((tileW * webglCanvas.height) / Math.max(1, webglCanvas.width)));
    const pad = 16;
    const labelH = 34;

    const sheet = document.createElement('canvas');
    sheet.width = tileW * 2 + pad * 3;
    sheet.height = (tileH + labelH) * 2 + pad * 3;
    const ctx = sheet.getContext('2d');

    try {
      if (ctx) {
        ctx.fillStyle = '#181411';
        ctx.fillRect(0, 0, sheet.width, sheet.height);

        shots.forEach((shot, idx) => {
          this.setCameraPreset(shot.id, true);
          this.renderer.render(this.scene, this.camera);

          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = pad + col * (tileW + pad);
          const y = pad + row * (tileH + labelH + pad);

          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, tileW, tileH);
          ctx.clip();

          if (this.orbitBackdropPlane.visible) {
            ctx.fillStyle = '#181411';
            ctx.fillRect(x, y, tileW, tileH);
            const orbitFilter = skyReplaced ? gradeOnlyFilter : mergedFilter;
            ctx.filter = orbitFilter !== 'none' ? orbitFilter : 'none';
            ctx.drawImage(webglCanvas, x, y, tileW, tileH);
          } else {
            ctx.fillStyle = '#181411';
            ctx.fillRect(x, y, tileW, tileH);
            const bgFilter = skyReplaced ? gradeOnlyFilter : mergedFilter;
            ctx.filter = bgFilter !== 'none' ? bgFilter : 'none';
            if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
              try {
                const iw = bgImg.naturalWidth;
                const ih = bgImg.naturalHeight;
                const scale =
                  bgFit === 'cover'
                    ? Math.max(tileW / iw, tileH / ih)
                    : Math.min(tileW / iw, tileH / ih);
                const dw = iw * scale;
                const dh = ih * scale;
                const dx = (tileW - dw) / 2;
                const dy = (tileH - dh) / 2;
                ctx.save();
                ctx.translate(x, y);
                if (Math.abs(this.view25d.zoom - 1) > 0.0005) {
                  const crop = computeLocked25DCropRect(this.view25d, tileW, tileH);
                  ctx.translate(crop.cssTranslateX, crop.cssTranslateY);
                  ctx.scale(crop.zoom, crop.zoom);
                }
                ctx.drawImage(bgImg, dx, dy, dw, dh);
                ctx.restore();
              } catch {
                // Skip tainted background
              }
            }
            ctx.filter = mergedFilter !== 'none' ? mergedFilter : 'none';
            ctx.drawImage(webglCanvas, x, y, tileW, tileH);
          }
          ctx.filter = 'none';
          paintTimeOfDayOverlaysOnCanvas(ctx, x, y, tileW, tileH, todEffect, skyReplaced);
          paintStageLightsOnCanvas(
            ctx,
            x,
            y,
            tileW,
            tileH,
            stageLights ?? this.options.stageLights ?? DEFAULT_STAGE_LIGHTS_SETTINGS,
          );
          if (gradeEffect?.isActive) {
            const suppressSunGlow =
              todEffect.id === 'night' && gradeEffect.presetDef.id !== 'twilight_cinema';
            paintColorGradeOverlaysOnCanvas(ctx, x, y, tileW, tileH, gradeEffect, suppressSunGlow);
          }
          ctx.restore();

          // Clean caption strip under each frame
          ctx.fillStyle = '#241E1A';
          ctx.fillRect(x, y + tileH, tileW, labelH);
          ctx.fillStyle = '#FAF6F0';
          ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.textBaseline = 'middle';
          ctx.fillText(shot.caption, x + 12, y + tileH + labelH * 0.5);
        });
      }
      return sheet.toDataURL('image/png');
    } finally {
      // Restore exact camera & mode state
      this.options.cameraMode = savedMode;
      this.applyOrbitControlsBoundsForMode(savedMode);
      this.view25d = savedView25d;
      this.view25dGoal = savedView25dGoal;
      if (savedMode === 'panorama360') {
        const geom = computeSeamless360RoomGeometry(this.options.groundOffsetY - 0.025);
        this.camera.fov = geom.fovDeg;
        this.camera.updateProjectionMatrix();
      } else if (savedMode === 'full3d') {
        const bounds = computeFull3DRoomBounds(
          this.options.roomPlateId,
          this.options.groundOffsetY - 0.025,
        );
        this.camera.fov = bounds.fovDeg;
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.copy(savedCamPos);
      this.controls.target.copy(savedTarget);
      this.camTransitionActive = savedTransition;
      this.callbacks.onCameraModeChange = prevCallback;
      this.callbacks.onViewportTransform = prevViewportCb;
      this.syncHybridRoom(this.options.roomPlateId, this.options.roomPovId);
      this.syncOrbitBackdropPlane();
      this.applyLocked25DView();
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    }
  }

  /**
   * Composites the current stage frame (2D room plate + transparent WebGL in Locked 2.5D,
   * or full 3D WebGL in Orbit 3D) onto a target 2D canvas for crisp PNG & WebM video export.
   */
  public compositeCurrentFrameToCanvas(
    ctx: CanvasRenderingContext2D,
    cw: number,
    ch: number,
    bgImg: HTMLImageElement | null,
    bgFit: 'cover' | 'contain',
    colorGrade?: ColorGradeSettings,
    timeOfDay?: TimeOfDaySettings,
    skyReplaced = false,
    stageLights?: StageLightsSettings,
  ) {
    const gradeEffect = colorGrade ? computeColorGradeEffect(colorGrade) : null;
    const todEffect = computeTimeOfDayEffect(
      timeOfDay ?? this.options.timeOfDay ?? DEFAULT_TIME_OF_DAY_SETTINGS,
      isOutdoorRoom(this.options.roomPlateId),
    );
    const activeLights = stageLights ?? this.options.stageLights ?? DEFAULT_STAGE_LIGHTS_SETTINGS;
    const gradeOnlyFilter = gradeEffect?.isActive ? gradeEffect.cssFilter : 'none';
    const mergedFilter = combineCssFilters(todEffect.relightCssFilter, gradeOnlyFilter);
    const webglCanvas = this.renderer.domElement;
    ctx.save();
    ctx.fillStyle = '#181411';
    ctx.fillRect(0, 0, cw, ch);

    if (
      this.orbitBackdropPlane.visible ||
      this.panorama360Group.visible ||
      Boolean(this.isHaloHouseActive && this.haloHouse?.group.visible) ||
      Boolean(
        this.activeFull3DRoomId &&
          this.full3dRooms.get(this.activeFull3DRoomId)?.group.visible,
      )
    ) {
      const orbitFilter = skyReplaced ? gradeOnlyFilter : mergedFilter;
      ctx.filter = orbitFilter !== 'none' ? orbitFilter : 'none';
      ctx.drawImage(webglCanvas, 0, 0, cw, ch);
      ctx.filter = 'none';
      paintTimeOfDayOverlaysOnCanvas(ctx, 0, 0, cw, ch, todEffect, skyReplaced);
      paintStageLightsOnCanvas(ctx, 0, 0, cw, ch, activeLights);
      if (gradeEffect?.isActive) {
        const suppressSunGlow =
          todEffect.id === 'night' && gradeEffect.presetDef.id !== 'twilight_cinema';
        paintColorGradeOverlaysOnCanvas(ctx, 0, 0, cw, ch, gradeEffect, suppressSunGlow);
      }
      ctx.restore();
      return;
    }

    const bgFilter = skyReplaced ? gradeOnlyFilter : mergedFilter;
    ctx.filter = bgFilter !== 'none' ? bgFilter : 'none';

    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      try {
        const iw = bgImg.naturalWidth;
        const ih = bgImg.naturalHeight;
        const scale =
          bgFit === 'cover' ? Math.max(cw / iw, ch / ih) : Math.min(cw / iw, ch / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (cw - dw) / 2;
        const dy = (ch - dh) / 2;

        ctx.save();
        if (this.options.cameraMode === 'locked25d' && Math.abs(this.view25d.zoom - 1) > 0.0005) {
          const crop = computeLocked25DCropRect(this.view25d, cw, ch);
          ctx.translate(crop.cssTranslateX, crop.cssTranslateY);
          ctx.scale(crop.zoom, crop.zoom);
        }
        ctx.drawImage(bgImg, dx, dy, dw, dh);
        ctx.restore();
      } catch {
        // Ignore cross-origin taint gracefully
      }
    }

    ctx.filter = mergedFilter !== 'none' ? mergedFilter : 'none';
    ctx.drawImage(webglCanvas, 0, 0, cw, ch);
    ctx.filter = 'none';
    paintTimeOfDayOverlaysOnCanvas(ctx, 0, 0, cw, ch, todEffect, skyReplaced);
    paintStageLightsOnCanvas(ctx, 0, 0, cw, ch, activeLights);
    if (gradeEffect?.isActive) {
      const suppressSunGlow =
        todEffect.id === 'night' && gradeEffect.presetDef.id !== 'twilight_cinema';
      paintColorGradeOverlaysOnCanvas(ctx, 0, 0, cw, ch, gradeEffect, suppressSunGlow);
    }
    ctx.restore();
  }

  public getViewportSize(): {width: number; height: number} {
    const webglCanvas = this.renderer.domElement;
    return {
      width: Math.max(2, webglCanvas.width),
      height: Math.max(2, webglCanvas.height),
    };
  }

  public captureStagePng(
    bgImg: HTMLImageElement | null,
    bgFit: 'cover' | 'contain',
    colorGrade?: ColorGradeSettings,
    timeOfDay?: TimeOfDaySettings,
    skyReplaced = false,
    stageLights?: StageLightsSettings,
  ): string {
    // Temporarily hide prop & default room item selection gizmos so exported PNG stays clean
    const hiddenGizmos: THREE.Group[] = [];
    for (const prop of this.liveProps.values()) {
      if (prop.gizmoGroup.visible) {
        prop.gizmoGroup.visible = false;
        hiddenGizmos.push(prop.gizmoGroup);
      }
    }
    this.activeHybridSet?.setGizmosHidden(true);
    this.renderer.render(this.scene, this.camera);
    const webglCanvas = this.renderer.domElement;
    const out = document.createElement('canvas');
    out.width = webglCanvas.width;
    out.height = webglCanvas.height;
    const ctx = out.getContext('2d');
    let result: string;
    if (!ctx) {
      result = webglCanvas.toDataURL('image/png');
    } else {
      try {
        this.compositeCurrentFrameToCanvas(
          ctx,
          out.width,
          out.height,
          bgImg,
          bgFit,
          colorGrade,
          timeOfDay,
          skyReplaced,
          stageLights,
        );
        result = out.toDataURL('image/png');
      } catch {
        result = webglCanvas.toDataURL('image/png');
      }
    }
    for (const g of hiddenGizmos) {
      g.visible = true;
    }
    this.activeHybridSet?.setGizmosHidden(false);
    if (hiddenGizmos.length > 0 || this.selectedDefaultItemId) {
      this.renderer.render(this.scene, this.camera);
    }
    return result;
  }

  private applyMorphsToActor(
    actor: LiveActor,
    dt: number,
    override?: {
      morphWeights: Record<string, number>;
      handLeft: HandShapeName;
      handRight: HandShapeName;
      clearOtherFaceMorphs?: boolean;
    },
  ) {
    const isExtremeClip = actor.currentClipName.startsWith('EX_');

    // Gentle procedural eye blink when enabled (suppressed during choreographed one-shot face beats)
    let autoBlinkVal = 0;
    if (this.options.autoBlink && !isExtremeClip && !override?.clearOtherFaceMorphs) {
      actor.blinkTimer += dt;
      if (actor.blinkTimer >= actor.blinkNextAt) {
        const phase = actor.blinkTimer - actor.blinkNextAt;
        if (phase < 0.14) {
          autoBlinkVal = Math.sin((phase / 0.14) * Math.PI);
        } else {
          actor.blinkTimer = 0;
          actor.blinkNextAt = 2.8 + Math.random() * 2.6;
        }
      }
    }

    const userWeights = override ? override.morphWeights : actor.spec.morphWeights;
    const hasManualMorphs = Object.keys(userWeights).length > 0;
    const clearOthers = Boolean(override?.clearOtherFaceMorphs);
    const handLeft = override ? override.handLeft : actor.spec.handLeft;
    const handRight = override ? override.handRight : actor.spec.handRight;

    for (const mesh of actor.morphMeshes) {
      const dict = mesh.morphTargetDictionary;
      const infl = mesh.morphTargetInfluences;
      if (!dict || !infl) continue;

      const meshName = mesh.name || '';
      const isLeftHandMesh = meshName.endsWith('.L') && (meshName.includes('Lengan') || meshName.includes('Tangan'));
      const isRightHandMesh = meshName.endsWith('.R') && (meshName.includes('Lengan') || meshName.includes('Tangan'));

      // Hand morphs (Kepal / Buka / Tunjuk / Genggam)
      if (isLeftHandMesh || isRightHandMesh) {
        const pose = isLeftHandMesh ? handLeft : handRight;
        if (pose !== 'Netral' || clearOthers) {
          for (const hName of HAND_SHAPES) {
            if (hName === 'Netral') continue;
            const idx = dict[hName];
            if (idx !== undefined) {
              infl[idx] = hName === pose ? 1.0 : 0.0;
            }
          }
        }
      }

      // Face / Mouth / Eye morphs
      if (clearOthers) {
        for (const fName of ALL_FACE_MORPH_NAMES) {
          const idx = dict[fName];
          if (idx !== undefined) {
            infl[idx] = 0;
          }
        }
      }

      if (hasManualMorphs) {
        const blinkL = userWeights['Blink.L'] ?? 0;
        const blinkR = userWeights['Blink.R'] ?? 0;
        for (const [mName, val] of Object.entries(userWeights)) {
          // Never stack Lid/Squint on top of an active full Blink on the same eye (prevents eyelid mesh overlap)
          if (blinkL > 0.2 && (mName === 'Lid.L' || mName === 'Squint.L')) continue;
          if (blinkR > 0.2 && (mName === 'Lid.R' || mName === 'Squint.R')) continue;
          const idx = dict[mName];
          if (idx !== undefined) {
            infl[idx] = val;
          }
        }
      }

      // Auto blink (only when user hasn't set manual blink override)
      if (autoBlinkVal > 0.001) {
        if (!('Blink.L' in userWeights) && dict['Blink.L'] !== undefined) {
          infl[dict['Blink.L']] = Math.max(infl[dict['Blink.L']], autoBlinkVal);
        }
        if (!('Blink.R' in userWeights) && dict['Blink.R'] !== undefined) {
          infl[dict['Blink.R']] = Math.max(infl[dict['Blink.R']], autoBlinkVal);
        }
        if (!('Blink' in userWeights) && dict['Blink'] !== undefined) {
          infl[dict['Blink']] = Math.max(infl[dict['Blink']], autoBlinkVal);
        }
      }
    }

    // Sync morph influences onto outline shells so ink edges track expressions & hand shapes
    if (this.options.outlineThickness > 0.05) {
      for (const pair of actor.outlinePairs) {
        const srcInf = pair.source.morphTargetInfluences;
        const dstInf = pair.outline.morphTargetInfluences;
        if (srcInf && dstInf && srcInf.length === dstInf.length) {
          for (let i = 0; i < srcInf.length; i++) {
            dstInf[i] = srcInf[i];
          }
        }
      }
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 110);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 8);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 110);
      }
    };
    this.frameId = window.setTimeout(poll, 8);
  }

  private scheduleNextTick() {
    if (this.destroyed || this.offlineCaptureActive) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  public isOfflineCapturing(): boolean {
    return this.offlineCaptureActive;
  }

  public beginOfflineCapture(
    width: number,
    height: number,
    opts?: {steppedMode?: SteppedMotionMode; steppedRate?: number},
  ): void {
    if (this.destroyed) return;
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    }

    const hiddenPropGizmos: THREE.Group[] = [];
    for (const prop of this.liveProps.values()) {
      if (prop.gizmoGroup.visible) {
        prop.gizmoGroup.visible = false;
        hiddenPropGizmos.push(prop.gizmoGroup);
      }
    }
    const hiddenActorRings: THREE.Object3D[] = [];
    for (const actor of this.liveActors.values()) {
      if (actor.selectionRing.visible) {
        actor.selectionRing.visible = false;
        hiddenActorRings.push(actor.selectionRing);
      }
    }
    this.activeHybridSet?.setGizmosHidden(true);

    if (!this.offlineCaptureActive) {
      this.offlineSavedState = {
        pixelRatio: this.renderer.getPixelRatio(),
        stepped12fps: this.options.stepped12fps,
        isPlaying: this.options.isPlaying,
        activeOneShot: this.activeOneShot,
        oneShotTime: this.oneShotTime,
        hiddenPropGizmos,
        hiddenActorRings,
        directorFrame: this.activeDirectorFrame,
        directorIsPlaying: this.directorIsPlaying,
      };
    }

    this.offlineCaptureActive = true;
    const safeW = Math.max(320, Math.round(width / 2) * 2);
    const safeH = Math.max(180, Math.round(height / 2) * 2);
    this.offlineRenderSize = {width: safeW, height: safeH};
    this.offlineSteppedRate =
      opts?.steppedRate && opts.steppedRate > 0 ? opts.steppedRate : 12;
    this.options.stepped12fps = (opts?.steppedMode ?? 'off') !== 'off';

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(safeW, safeH, false);
    if (this.composer) {
      this.composer.setSize(safeW, safeH);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(safeW, safeH);
    }
    this.camera.aspect = safeW / safeH;
    this.camera.updateProjectionMatrix();
    this.syncOrbitBackdropPlane();
    this.applyLocked25DView();
  }

  public renderOfflineOneShotFrame(params: {
    shotId: OneShotId;
    frameIndex: number;
    fps: number;
    steppedMode: SteppedMotionMode;
    steppedRate?: number;
  }): void {
    const steppedRate = params.steppedRate ?? 12;
    this.offlineSteppedRate = steppedRate;
    this.options.stepped12fps = params.steppedMode !== 'off';

    const {actorTimeSec, cameraTimeSec} = computeDeterministicFrameTimes({
      frameIndex: params.frameIndex,
      fps: params.fps,
      steppedMode: params.steppedMode,
      steppedRate,
    });

    if (params.frameIndex === 0 || this.activeOneShot !== params.shotId) {
      this.activeOneShot = params.shotId;
      this.oneShotTime = 0;
      this.oneShotImpactFired = params.shotId === 'stairs_to_sofa' && cameraTimeSec >= 6.45;
      this.oneShotFiredImpacts.clear();
      this.oneShotControlledUids.clear();
      this.oneShotCameraTracking = true;
      this.view25dGoal = null;
      this.camTransitionActive = false;
      this.controls.enabled = false;
      this.sofaSquish = this.options.manualSquish;
      this.sofaSquishVel = 0;
      this.syncOrbitBackdropPlane();
    }

    this.oneShotTime = cameraTimeSec;
    const stepDt = params.frameIndex === 0 ? 0 : 1 / Math.max(1, params.fps);
    this.advanceSimulation(stepDt, performance.now(), {
      skipTelemetry: true,
      oneShotOverride: {
        cameraTimeSec,
        actorTimeSec: params.steppedMode === 'characters' ? actorTimeSec : undefined,
        immediate: params.frameIndex === 0,
      },
      steppedRate,
    });
  }

  public renderOfflineDirectorFrame(params: {
    smoothFrame: StoryDirectorFrame;
    actorFrame: StoryDirectorFrame;
    frameIndex: number;
    fps: number;
    steppedMode: SteppedMotionMode;
    steppedRate?: number;
  }): void {
    const steppedRate = params.steppedRate ?? 12;
    this.offlineSteppedRate = steppedRate;
    this.options.stepped12fps = params.steppedMode !== 'off';

    // Snap actor frame cleanly on beat cuts so stepped poses never lag across a cut
    const effectiveActorFrame =
      params.actorFrame.beatIndex !== params.smoothFrame.beatIndex
        ? params.smoothFrame
        : params.actorFrame;

    const mergedFrame: StoryDirectorFrame = {
      ...params.smoothFrame,
      actors: effectiveActorFrame.actors,
      props: params.steppedMode === 'full' ? effectiveActorFrame.props : params.smoothFrame.props,
    };

    if (params.frameIndex === 0) {
      for (const actor of this.liveActors.values()) {
        actor.localTime = 0;
        actor.steppedAccumSec = 0;
      }
      this.setDirectorFrame(mergedFrame, true, true);
    } else {
      this.setDirectorFrame(mergedFrame, true, false);
    }

    const stepDt = params.frameIndex === 0 ? 0 : 1 / Math.max(1, params.fps);
    this.advanceSimulation(stepDt, performance.now(), {
      skipTelemetry: true,
      steppedRate,
    });
  }

  public renderOfflineStageFrame(params: {
    frameIndex: number;
    fps: number;
    steppedMode: SteppedMotionMode;
    steppedRate?: number;
  }): void {
    const steppedRate = params.steppedRate ?? 12;
    this.offlineSteppedRate = steppedRate;
    this.options.stepped12fps = params.steppedMode !== 'off';

    if (params.frameIndex === 0) {
      for (const actor of this.liveActors.values()) {
        actor.localTime = 0;
        actor.steppedAccumSec = 0;
      }
    }

    const prevPlaying = this.options.isPlaying;
    this.options.isPlaying = true;
    const stepDt = params.frameIndex === 0 ? 0 : 1 / Math.max(1, params.fps);
    this.advanceSimulation(stepDt, performance.now(), {
      skipTelemetry: true,
      steppedRate,
    });
    this.options.isPlaying = prevPlaying;
  }

  public endOfflineCapture(): void {
    if (!this.offlineCaptureActive) return;
    const saved = this.offlineSavedState;
    this.offlineCaptureActive = false;
    this.offlineRenderSize = null;
    this.offlineSteppedRate = 12;
    this.offlineSavedState = null;

    if (saved) {
      this.renderer.setPixelRatio(saved.pixelRatio);
      this.options.stepped12fps = saved.stepped12fps;
      this.options.isPlaying = saved.isPlaying;
      this.activeOneShot = saved.activeOneShot;
      this.oneShotTime = saved.oneShotTime;
      this.activeDirectorFrame = saved.directorFrame;
      this.directorIsPlaying = saved.directorIsPlaying;
      for (const g of saved.hiddenPropGizmos) {
        g.visible = true;
      }
      for (const r of saved.hiddenActorRings) {
        r.visible = true;
      }
    }
    this.activeHybridSet?.setGizmosHidden(false);
    this.updateSelectionVisuals();
    if (!this.destroyed) {
      this.handleResize();
      this.renderFrame();
      this.lastTickMs = performance.now();
      this.scheduleNextTick();
    }
  }

  private tick = () => {
    if (this.destroyed || this.offlineCaptureActive) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTickMs) / 1000, 0.12);
    this.lastTickMs = now;

    if (this.isSoftwareGl) {
      const hasActiveMotion =
        this.options.isPlaying ||
        this.camTransitionActive ||
        this.panoramaGlideActive ||
        Boolean(this.haloHouseCamGlide) ||
        Boolean(this.view25dGoal) ||
        this.townWalkState.isMoving ||
        this.townPoliceCarState.isDriving ||
        this.townKeysDown.size > 0 ||
        Math.hypot(this.townVirtualInput.x, this.townVirtualInput.z) > 0.05 ||
        this.haloHouseWalkState.isMoving ||
        Boolean(this.draggingUid) ||
        Boolean(this.draggingPropUid) ||
        Boolean(this.rotatingPropUid) ||
        Boolean(this.draggingDefaultItemId) ||
        Boolean(this.rotatingDefaultItemId) ||
        this.isPanning25d ||
        Math.abs(this.sofaSquishVel) > 0.002 ||
        Math.abs(this.doorOpenVel) > 0.002;
      if (!hasActiveMotion && this.softwareGlDirtyFrames <= 0) {
        this.frameId = window.setTimeout(this.tick, 180);
        return;
      }
    }

    this.advanceSimulation(dt, now);
    this.scheduleNextTick();
  };

  private advanceSimulation(
    dt: number,
    now: number,
    opts?: {
      skipTelemetry?: boolean;
      oneShotOverride?: {cameraTimeSec: number; actorTimeSec?: number; immediate: boolean};
      steppedRate?: number;
    },
  ) {
    const steppedRate = opts?.steppedRate ?? this.offlineSteppedRate ?? 12;

    // Smooth optical 2.5D zoom/pan preset transition (zero prop drift)
    if (this.view25dGoal && this.options.cameraMode === 'locked25d') {
      const k = 9.0;
      this.view25d = {
        zoom: THREE.MathUtils.damp(this.view25d.zoom, this.view25dGoal.zoom, k, dt),
        offsetNormX: THREE.MathUtils.damp(
          this.view25d.offsetNormX,
          this.view25dGoal.offsetNormX,
          k,
          dt,
        ),
        offsetNormY: THREE.MathUtils.damp(
          this.view25d.offsetNormY,
          this.view25dGoal.offsetNormY,
          k,
          dt,
        ),
      };
      if (
        Math.abs(this.view25d.zoom - this.view25dGoal.zoom) < 0.004 &&
        Math.abs(this.view25d.offsetNormX - this.view25dGoal.offsetNormX) < 0.002 &&
        Math.abs(this.view25d.offsetNormY - this.view25dGoal.offsetNormY) < 0.002
      ) {
        this.view25d = {...this.view25dGoal};
        this.view25dGoal = null;
      }
      this.applyLocked25DView();
    }

    // Smooth camera preset transition (Orbit 3D & Full 3D modes)
    if (
      this.camTransitionActive &&
      (this.options.cameraMode === 'orbit3d' || this.options.cameraMode === 'full3d')
    ) {
      const k = 7.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camGoalPos.x, k, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camGoalPos.y, k, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camGoalPos.z, k, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camGoalTarget.x, k, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camGoalTarget.y, k, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camGoalTarget.z, k, dt);

      if (
        this.camera.position.distanceTo(_camGoalPos) < 0.015 &&
        this.controls.target.distanceTo(_camGoalTarget) < 0.015
      ) {
        this.camera.position.copy(_camGoalPos);
        this.controls.target.copy(_camGoalTarget);
        this.camTransitionActive = false;
      }
    }

    // Smooth circular 360° POV glide (Ruang 360° & Full 3D modes)
    if (this.panoramaGlideActive && this.isContinuous360Mode()) {
      const k = 8.0;
      this.panoramaGlideAzimuth = THREE.MathUtils.damp(
        this.panoramaGlideAzimuth,
        this.panoramaGlideTargetAzimuth,
        k,
        dt,
      );
      const [gx, gy, gz] = computePanoramaCameraPosition(
        this.panoramaGlideAzimuth,
        this.panoramaGlideRadius,
        this.panoramaGlideCameraY,
      );
      this.camera.position.x = gx;
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, gy, k, dt);
      this.camera.position.z = gz;
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, 0, k, dt);
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.panoramaGlideTargetY,
        k,
        dt,
      );
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, 0, k, dt);

      if (Math.abs(this.panoramaGlideAzimuth - this.panoramaGlideTargetAzimuth) < 0.004) {
        const [fx, fy, fz] = computePanoramaCameraPosition(
          this.panoramaGlideTargetAzimuth,
          this.panoramaGlideRadius,
          this.panoramaGlideCameraY,
        );
        this.camera.position.set(fx, fy, fz);
        this.controls.target.set(0, this.panoramaGlideTargetY, 0);
        this.panoramaGlideActive = false;
      }
    }

    if (this.isFreeOrbitMode()) {
      this.controls.update();
      if (this.isContinuous360Mode() && !this.panoramaGlideActive) {
        const dx = this.camera.position.x - this.controls.target.x;
        const dz = this.camera.position.z - this.controls.target.z;
        const inferred = inferPovFromPanoramaAzimuth(Math.atan2(dx, dz));
        if (inferred !== this.panoramaLastReportedPov) {
          this.panoramaLastReportedPov = inferred;
          this.callbacks.onPanoramaPovChange?.(inferred);
        }
      }
    }

    // Advance deterministic 1-shot choreography timeline if active
    let activeOneShotFrame: OneShotFrameState | null = null;
    const oneShotActorUid = this.activeOneShot
      ? (this.liveActors.get(this.selectedActorUid)?.uid ?? this.liveActors.values().next().value?.uid ?? null)
      : null;

    if (this.activeOneShot && oneShotActorUid) {
      if (opts?.oneShotOverride) {
        this.oneShotTime = opts.oneShotOverride.cameraTimeSec;
      } else if (this.options.isPlaying) {
        const shotId = this.activeOneShot;
        const shotDur = getOneShotDurationSec(shotId);
        const nextTime = this.oneShotTime + dt * this.options.playbackSpeed;
        if (nextTime >= shotDur) {
          this.oneShotTime = nextTime % shotDur;
          this.oneShotImpactFired = false;
          this.callbacks.onOneShotComplete?.(shotId);
        } else {
          this.oneShotTime = nextTime;
        }
      }
      const selActor = this.liveActors.get(oneShotActorUid);
      if (selActor) {
        activeOneShotFrame = this.evaluateActiveOneShotFrame(
          this.oneShotTime,
          selActor.character.rigType,
        );
      }
    }

    // Update Hybrid 2.5D spring physics (cushion squish + hinged doors)
    const activePlate = ROOM_PLATES.find((p) => p.id === this.options.roomPlateId);
    const activePropMeta = activePlate
      ? getActivePovPropMeta(activePlate, this.options.roomPovId)
      : null;
    let contactWorldX: number | null = null;
    let targetSquish = this.options.manualSquish;

    if (activePlate && activePropMeta?.hasProps) {
      const seatBounds = activePropMeta.seatBounds;
      const actorEntries: Array<{x: number; z: number; seatY?: number; canonicalScale: number}> = [];
      let weightedX = 0;
      let weightCount = 0;
      const supportActors = activeOneShotFrame?.extraActors
        ? Array.from(this.liveActors.values()).filter((a) => a.uid !== oneShotActorUid)
        : [];
      for (const actor of this.liveActors.values()) {
        const isOneShotActor = Boolean(activeOneShotFrame && actor.uid === oneShotActorUid);
        const supportIdx = supportActors.indexOf(actor);
        const extraPose =
          supportIdx >= 0 && activeOneShotFrame?.extraActors
            ? activeOneShotFrame.extraActors[supportIdx]
            : undefined;
        const ax = isOneShotActor
          ? activeOneShotFrame!.x
          : extraPose
            ? extraPose.x
            : actor.wrapper.position.x;
        const az = isOneShotActor
          ? activeOneShotFrame!.z
          : extraPose
            ? extraPose.z
            : actor.wrapper.position.z;
        const seatY = isOneShotActor
          ? activeOneShotFrame!.isSeatedOnSofa
            ? activeOneShotFrame!.y
            : 0
          : extraPose
            ? extraPose.isSeatedOnSofa
              ? extraPose.y
              : 0
            : (actor.spec.seatY ?? 0);
        actorEntries.push({
          x: ax,
          z: az,
          seatY,
          canonicalScale: isOneShotActor
            ? computeEffectiveActorScale(actor.character.canonicalScale, activeOneShotFrame!.scaleMultiplier)
            : extraPose
              ? computeEffectiveActorScale(actor.character.canonicalScale, extraPose.scaleMultiplier)
              : this.getActorEffectiveScale(actor.spec),
        });
        if (
          ax >= seatBounds.minX &&
          ax <= seatBounds.maxX &&
          az >= seatBounds.minZ &&
          az <= seatBounds.maxZ
        ) {
          weightedX += ax;
          weightCount += 1;
        }
      }
      if (weightCount > 0) {
        contactWorldX = weightedX / weightCount;
      }
      const autoSquish = computeAutoSofaSquish(actorEntries, seatBounds);
      targetSquish = Math.max(this.options.manualSquish, autoSquish);

      // Anchor Bluey 2D mattress crease FX right under the splatted Star in Shot 5
      if (activeOneShotFrame?.phaseId === 'bed_splat_landing' && activeOneShotFrame.isSeatedOnSofa) {
        contactWorldX = activeOneShotFrame.x;
        targetSquish = Math.max(targetSquish, 0.46);
      } else if (
        activeOneShotFrame?.phaseId === 'bed_toss1_bounce' &&
        activeOneShotFrame.extraActors?.[1]?.isSeatedOnSofa
      ) {
        contactWorldX = activeOneShotFrame.extraActors[1].x;
        targetSquish = Math.max(targetSquish, 0.38);
      }
    }

    const nextSquish = stepSpringScalar(this.sofaSquish, this.sofaSquishVel, targetSquish, dt, 155, 13);
    this.sofaSquish = nextSquish.value;
    this.sofaSquishVel = nextSquish.velocity;

    const targetDoor = this.options.doorsOpen ? 1 : 0;
    const nextDoor = stepSpringScalar(this.doorOpenVal, this.doorOpenVel, targetDoor, dt, 95, 15);
    this.doorOpenVal = nextDoor.value;
    this.doorOpenVel = nextDoor.velocity;

    if (!this.activeOneShot) {
      this.syncHybridRootVisibility(false);
    }

    if (this.activeHybridSet && this.options.hybridPropMode !== 'off') {
      this.activeHybridSet.updateSquish(this.sofaSquish, contactWorldX);
      if (this.activeHybridSet.hasDoors) {
        this.activeHybridSet.updateDoors(this.doorOpenVal);
      }
      this.updateHybridProjectionUniforms();
    }

    // Update all actors on stage
    if (this.activeOneShot && oneShotActorUid) {
      this.applyOneShotState(
        opts?.oneShotOverride?.cameraTimeSec ?? this.oneShotTime,
        dt,
        opts?.oneShotOverride?.immediate ?? false,
        opts?.oneShotOverride?.actorTimeSec,
      );
    }

    // Update Explorable 3D Town open world (drifting clouds, Ferris wheel, Police Car driving, Bus ride, Dino Playground & walking)
    if (this.options.cameraMode === 'town3d' && this.town3dWorld) {
      this.townElapsedSec += dt;
      this.town3dWorld.updateAnimation(dt, this.townElapsedSec);

      // Compute directional inputs from keyboard & on-screen pad
      let inputFwd = 0;
      let inputStrafe = 0;
      if (this.townKeysDown.has('KeyW') || this.townKeysDown.has('ArrowUp')) inputFwd += 1;
      if (this.townKeysDown.has('KeyS') || this.townKeysDown.has('ArrowDown')) inputFwd -= 1;
      if (this.townKeysDown.has('KeyD') || this.townKeysDown.has('ArrowRight')) inputStrafe += 1;
      if (this.townKeysDown.has('KeyA') || this.townKeysDown.has('ArrowLeft')) inputStrafe -= 1;
      inputStrafe += this.townVirtualInput.x;
      inputFwd += this.townVirtualInput.z;

      const sprint =
        this.townKeysDown.has('ShiftLeft') ||
        this.townKeysDown.has('ShiftRight') ||
        this.townVirtualInput.sprint;

      if (this.townActivityMode === 'fire_truck') {
        const prevX = this.townFireTruckState.x, prevZ = this.townFireTruckState.z;
        this.townFireTruckState = resolveFireTruckDriveStep(this.townFireTruckState,
          {throttle: inputFwd, steer: -inputStrafe, boost: sprint}, dt, this.townColliders,
          undefined, this.townFireLadderSpin);
        this.town3dWorld.updatePlayerFireTruck(this.townFireTruckState, this.townFireSirenOn, this.townElapsedSec);
        this.positionPlayerInFireTruck();
        const st = this.townFireTruckState;
        if (this.townCameraView === 'follow') {
          if (st.isDriving) {
            const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw), a = 1 - Math.exp(-5.2 * dt);
            this.controls.target.lerp(new THREE.Vector3(st.x + fx * 1.8, 1.5, st.z + fz * 1.8), a);
            this.camera.position.lerp(new THREE.Vector3(st.x - fx * 9.5, 4.3, st.z - fz * 9.5), a);
          } else {
            this.controls.target.x += st.x - prevX; this.controls.target.z += st.z - prevZ;
            this.camera.position.x += st.x - prevX; this.camera.position.z += st.z - prevZ;
          }
        }
        this.emitTown3DState(false);
      } else if (this.townActivityMode === 'police_car') {
        const prevCarX = this.townPoliceCarState.x;
        const prevCarZ = this.townPoliceCarState.z;
        this.townPoliceCarState = resolvePoliceCarDriveStep(
          this.townPoliceCarState,
          {throttle: inputFwd, steer: -inputStrafe, boost: sprint},
          dt,
          this.townColliders,
        );
        this.town3dWorld.updatePlayerPoliceCar(
          this.townPoliceCarState,
          this.townPoliceSirenOn,
          this.townElapsedSec,
        );
        this.town3dWorld.updateDinoPlayground(null, 0, this.townElapsedSec);
        this.positionPlayerInPoliceCar();

        const st = this.townPoliceCarState;
        const dCarX = st.x - prevCarX;
        const dCarZ = st.z - prevCarZ;
        if (this.townCameraView === 'follow') {
          if (st.isDriving) {
            // Smooth dynamic chase camera behind the steering cruiser
            const fwdX = Math.sin(st.yaw);
            const fwdZ = Math.cos(st.yaw);
            const desiredTargetX = st.x + fwdX * 1.8;
            const desiredTargetZ = st.z + fwdZ * 1.8;
            const desiredCamX = st.x - fwdX * 8.4;
            const desiredCamZ = st.z - fwdZ * 8.4;
            const camDamp = 1 - Math.exp(-5.2 * dt);
            this.controls.target.x += (desiredTargetX - this.controls.target.x) * camDamp;
            this.controls.target.y += (1.35 - this.controls.target.y) * camDamp;
            this.controls.target.z += (desiredTargetZ - this.controls.target.z) * camDamp;
            this.camera.position.x += (desiredCamX - this.camera.position.x) * camDamp;
            this.camera.position.y += (3.85 - this.camera.position.y) * camDamp;
            this.camera.position.z += (desiredCamZ - this.camera.position.z) * camDamp;
          } else if (Math.abs(dCarX) > 1e-5 || Math.abs(dCarZ) > 1e-5) {
            this.controls.target.x += dCarX;
            this.controls.target.z += dCarZ;
            this.camera.position.x += dCarX;
            this.camera.position.z += dCarZ;
          }
        }
        if (Math.abs(dCarX) > 1e-4 || Math.abs(dCarZ) > 1e-4) {
          this.syncRoomStageLights(false);
        }
        this.emitTown3DState(false);
      } else if (this.townActivityMode === 'city_bus') {
        this.town3dWorld.updatePlayerPoliceCar(
          this.townPoliceCarState,
          this.townPoliceSirenOn,
          this.townElapsedSec,
        );
        this.town3dWorld.updateDinoPlayground(null, 0, this.townElapsedSec);
        const prevBusX = this.townWalkState.x;
        const prevBusZ = this.townWalkState.z;
        this.positionPlayerOnCityBus();
        const dBusX = this.townWalkState.x - prevBusX;
        const dBusZ = this.townWalkState.z - prevBusZ;
        if (this.townCameraView === 'follow') {
          if (Math.abs(dBusX) > 12 || Math.abs(dBusZ) > 12) {
            // Bus wrapped smoothly around highway loop -> re-snap camera immediately
            this.snapCameraToCityBus();
          } else if (Math.abs(dBusX) > 1e-5 || Math.abs(dBusZ) > 1e-5) {
            this.controls.target.x += dBusX;
            this.controls.target.z += dBusZ;
            this.camera.position.x += dBusX;
            this.camera.position.z += dBusZ;
          }
        }
        if (Math.abs(dBusX) > 1e-4 || Math.abs(dBusZ) > 1e-4) {
          this.syncRoomStageLights(false);
        }
        this.emitTown3DState(false);
      } else if (this.townActivityMode === 'dino_play' && this.activeDinoAttractionId) {
        this.dinoPlayElapsedSec += dt;
        this.town3dWorld.updatePlayerPoliceCar(
          this.townPoliceCarState,
          this.townPoliceSirenOn,
          this.townElapsedSec,
        );
        this.applyDinoPlayPoseToScene();
        this.emitTown3DState(false);
      } else {
        this.town3dWorld.updatePlayerPoliceCar(
          this.townPoliceCarState,
          this.townPoliceSirenOn,
          this.townElapsedSec,
        );
        this.town3dWorld.updateDinoPlayground(null, 0, this.townElapsedSec);

        const useKeyboardPovTurn =
          this.townCameraView === 'follow' &&
          (!this.activeStorybookHouseId || this.activeStorybookViewMode === 'interior');

        let moveWorldX = 0;
        let moveWorldZ = 0;
        let turnedCameraInPlace = false;
        if (useKeyboardPovTurn && Math.abs(inputStrafe) > 0.04) {
          // Rotate camera POV smoothly left/right with A/D or ArrowLeft/ArrowRight (zero cursor needed!)
          const turned = rotateCameraHorizontalAroundTarget(
            this.camera.position.x,
            this.camera.position.z,
            this.controls.target.x,
            this.controls.target.z,
            inputStrafe,
            dt,
          );
          this.camera.position.x = turned.camX;
          this.camera.position.z = turned.camZ;
          this.controls.update();
          this.townClickTarget = null;
          turnedCameraInPlace = true;
          // Smoothly align character heading toward the turned camera direction even while standing still
          if (Math.abs(inputFwd) <= 0.04) {
            let yawDiff = turned.headingYaw - this.townWalkState.yaw;
            while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
            while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
            this.townWalkState = {
              ...this.townWalkState,
              yaw: this.townWalkState.yaw + yawDiff * (1 - Math.exp(-14 * dt)),
            };
          }
        }

        if (useKeyboardPovTurn && Math.abs(inputFwd) > 0.04) {
          this.camera.getWorldDirection(_townForward);
          _townForward.y = 0;
          if (_townForward.lengthSq() > 1e-5) {
            _townForward.normalize();
          } else {
            _townForward.set(0, 0, -1);
          }
          moveWorldX = _townForward.x * inputFwd;
          moveWorldZ = _townForward.z * inputFwd;
        } else if (!useKeyboardPovTurn && Math.hypot(inputFwd, inputStrafe) > 0.04) {
          this.camera.getWorldDirection(_townForward);
          _townForward.y = 0;
          if (_townForward.lengthSq() > 1e-5) {
            _townForward.normalize();
          } else {
            _townForward.set(0, 0, -1);
          }
          _townRight.set(-_townForward.z, 0, _townForward.x);
          moveWorldX = _townForward.x * inputFwd + _townRight.x * inputStrafe;
          moveWorldZ = _townForward.z * inputFwd + _townRight.z * inputStrafe;
        } else if (this.townClickTarget) {
          const dx = this.townClickTarget.x - this.townWalkState.x;
          const dz = this.townClickTarget.z - this.townWalkState.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.75) {
            this.townClickTarget = null;
          } else {
            moveWorldX = dx / dist;
            moveWorldZ = dz / dist;
          }
        }

        const prevX = this.townWalkState.x;
        const prevZ = this.townWalkState.z;
        const activeInteriorBounds = this.activeStorybookHouseId
          ? this.town3dWorld.getStorybookHouseInteriorBounds(this.activeStorybookHouseId)
          : null;
        const prevY = activeInteriorBounds
          ? activeInteriorBounds.floorY
          : isInsideDinoPlayground(prevX, prevZ, 0.2)
            ? 0.1
            : getTownGroundHeightAt(prevX, prevZ);
        this.townWalkState = activeInteriorBounds
          ? resolveStorybookHouseInteriorStep(
              this.townWalkState,
              {moveX: moveWorldX, moveZ: moveWorldZ, sprint},
              dt,
              activeInteriorBounds,
            )
          : resolveTownWalkStep(
              this.townWalkState,
              {moveX: moveWorldX, moveZ: moveWorldZ, sprint},
              dt,
              this.townColliders,
            );

        const nextY = activeInteriorBounds
          ? activeInteriorBounds.floorY
          : isInsideDinoPlayground(this.townWalkState.x, this.townWalkState.z, 0.2)
            ? 0.1
            : getTownGroundHeightAt(this.townWalkState.x, this.townWalkState.z);
        const deltaX = this.townWalkState.x - prevX;
        const deltaY = nextY - prevY;
        const deltaZ = this.townWalkState.z - prevZ;
        const primary = this.getPrimaryTownActor();
        if (primary) {
          primary.wrapper.position.x = this.townWalkState.x;
          primary.wrapper.position.z = this.townWalkState.z;
          primary.wrapper.rotation.x = 0;
          primary.wrapper.rotation.y = this.townWalkState.yaw;
          primary.wrapper.scale.set(1, 1, 1);
          let hopY = 0;
          if (this.townWalkState.isMoving) {
            hopY = Math.abs(Math.sin(this.townWalkState.walkCycle)) * 0.14;
            primary.wrapper.position.y = nextY + hopY;
            primary.wrapper.rotation.z = Math.sin(this.townWalkState.walkCycle) * 0.05;
          } else {
            primary.wrapper.position.y = THREE.MathUtils.damp(primary.wrapper.position.y, nextY, 14, dt);
            hopY = Math.max(0, primary.wrapper.position.y - nextY);
            primary.wrapper.rotation.z = THREE.MathUtils.damp(primary.wrapper.rotation.z, 0, 14, dt);
          }
          this.town3dWorld.setPlayerShadowPos(
            this.townWalkState.x,
            this.townWalkState.z,
            hopY,
            nextY,
          );
        } else {
          this.town3dWorld.setPlayerShadowPos(this.townWalkState.x, this.townWalkState.z, 0, nextY);
        }

        // Smoothly carry third-person orbit camera along (and up/down hills) with the walking character
        if (
          this.townCameraView === 'follow' &&
          (Math.abs(deltaX) > 1e-5 || Math.abs(deltaY) > 1e-5 || Math.abs(deltaZ) > 1e-5)
        ) {
          this.controls.target.x += deltaX;
          this.controls.target.y += deltaY;
          this.controls.target.z += deltaZ;
          this.camera.position.x += deltaX;
          this.camera.position.y += deltaY;
          this.camera.position.z += deltaZ;
          if (turnedCameraInPlace) {
            this.controls.update();
          }
        }
        if (Math.abs(deltaX) > 1e-4 || Math.abs(deltaZ) > 1e-4) {
          this.syncRoomStageLights(false);
        }
        this.emitTown3DState(false);
      }
    }

    // Drive smooth live room-to-room walking & staircase climbing inside Connected 2-Story Rumah Halo!
    if (
      this.options.cameraMode === 'full3d' &&
      this.isHaloHouseActive &&
      this.haloHouse &&
      !this.activeOneShot &&
      !this.directorIsPlaying
    ) {
      let inputFwd = 0;
      let inputStrafe = 0;
      if (this.townKeysDown.has('KeyW') || this.townKeysDown.has('ArrowUp')) inputFwd += 1;
      if (this.townKeysDown.has('KeyS') || this.townKeysDown.has('ArrowDown')) inputFwd -= 1;
      if (this.townKeysDown.has('KeyD') || this.townKeysDown.has('ArrowRight')) inputStrafe += 1;
      if (this.townKeysDown.has('KeyA') || this.townKeysDown.has('ArrowLeft')) inputStrafe -= 1;
      const sprint =
        this.townKeysDown.has('ShiftLeft') || this.townKeysDown.has('ShiftRight');

      const useInteriorPovTurn = this.haloHouseCutawayView === 'interior';
      let moveWorldX = 0;
      let moveWorldZ = 0;
      if (useInteriorPovTurn && Math.abs(inputStrafe) > 0.04) {
        this.haloHouseCamGlide = null;
        this.haloHouseClickTarget = null;
        const turned = rotateCameraHorizontalAroundTarget(
          this.camera.position.x,
          this.camera.position.z,
          this.controls.target.x,
          this.controls.target.z,
          inputStrafe,
          dt,
        );
        this.camera.position.x = turned.camX;
        this.camera.position.z = turned.camZ;
        this.controls.update();
        if (Math.abs(inputFwd) <= 0.04) {
          let yawDiff = turned.headingYaw - this.haloHouseWalkState.yaw;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          this.haloHouseWalkState = {
            ...this.haloHouseWalkState,
            yaw: this.haloHouseWalkState.yaw + yawDiff * (1 - Math.exp(-14 * dt)),
          };
        }
      }

      if (useInteriorPovTurn && Math.abs(inputFwd) > 0.04) {
        this.haloHouseCamGlide = null;
        this.camera.getWorldDirection(_townForward);
        _townForward.y = 0;
        if (_townForward.lengthSq() > 1e-5) {
          _townForward.normalize();
        } else {
          _townForward.set(0, 0, -1);
        }
        moveWorldX = _townForward.x * inputFwd;
        moveWorldZ = _townForward.z * inputFwd;
      } else if (!useInteriorPovTurn && Math.hypot(inputFwd, inputStrafe) > 0.04) {
        this.haloHouseCamGlide = null;
        this.camera.getWorldDirection(_townForward);
        _townForward.y = 0;
        if (_townForward.lengthSq() > 1e-5) {
          _townForward.normalize();
        } else {
          _townForward.set(0, 0, -1);
        }
        _townRight.set(-_townForward.z, 0, _townForward.x);
        moveWorldX = _townForward.x * inputFwd + _townRight.x * inputStrafe;
        moveWorldZ = _townForward.z * inputFwd + _townRight.z * inputStrafe;
      } else if (this.haloHouseClickTarget) {
        const dx = this.haloHouseClickTarget.x - this.haloHouseWalkState.x;
        const dz = this.haloHouseClickTarget.z - this.haloHouseWalkState.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.45) {
          this.haloHouseClickTarget = null;
        } else {
          moveWorldX = dx / dist;
          moveWorldZ = dz / dist;
        }
      }

      const prevState = this.haloHouseWalkState;
      const nextState = resolveHaloHouseWalkStep(
        prevState,
        {moveX: moveWorldX, moveZ: moveWorldZ, sprint},
        dt,
      );
      this.haloHouseWalkState = nextState;

      const deltaX = nextState.x - prevState.x;
      const deltaY = nextState.y - prevState.y;
      const deltaZ = nextState.z - prevState.z;
      const primary = this.getPrimaryTownActor();
      if (primary) {
        primary.wrapper.position.x = nextState.x;
        primary.wrapper.position.z = nextState.z;
        primary.wrapper.rotation.y = nextState.yaw;
        let hopY = 0;
        if (nextState.isMoving) {
          hopY = Math.abs(Math.sin(nextState.walkCycle)) * 0.1;
          primary.wrapper.position.y = nextState.y + hopY;
          primary.wrapper.rotation.z = Math.sin(nextState.walkCycle) * 0.04;
        } else {
          primary.wrapper.position.y = THREE.MathUtils.damp(
            primary.wrapper.position.y,
            nextState.y,
            14,
            dt,
          );
          hopY = Math.max(0, primary.wrapper.position.y - nextState.y);
          primary.wrapper.rotation.z = THREE.MathUtils.damp(primary.wrapper.rotation.z, 0, 14, dt);
        }
        this.haloHouse.setPlayerShadowPos(nextState.x, nextState.y, nextState.z, hopY);
      }
      if (Math.abs(deltaX) > 1e-4 || Math.abs(deltaY) > 1e-4 || Math.abs(deltaZ) > 1e-4) {
        this.syncRoomStageLights(false);
      }

      // Carry interior camera smoothly with Popo through open archways & up the stairs
      if (
        this.haloHouseCutawayView === 'interior' &&
        !this.haloHouseCamGlide &&
        (Math.abs(deltaX) > 1e-5 || Math.abs(deltaY) > 1e-5 || Math.abs(deltaZ) > 1e-5)
      ) {
        this.controls.target.x += deltaX;
        this.controls.target.y += deltaY;
        this.controls.target.z += deltaZ;
        this.camera.position.x += deltaX;
        this.camera.position.y += deltaY;
        this.camera.position.z += deltaZ;
      }

      // Smooth exponential camera glide when switching rooms or Dollhouse Cutaway views
      if (this.haloHouseCamGlide) {
        const k = 7.5;
        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.haloHouseCamGlide.target.x, k, dt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.haloHouseCamGlide.target.y, k, dt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.haloHouseCamGlide.target.z, k, dt);
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.haloHouseCamGlide.position.x, k, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.haloHouseCamGlide.position.y, k, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.haloHouseCamGlide.position.z, k, dt);
        const nextFov = THREE.MathUtils.damp(this.camera.fov, this.haloHouseCamGlide.fov, k, dt);
        if (Math.abs(nextFov - this.camera.fov) > 0.02) {
          this.camera.fov = nextFov;
          this.camera.updateProjectionMatrix();
        }
        if (
          this.camera.position.distanceTo(this.haloHouseCamGlide.position) < 0.04 &&
          this.controls.target.distanceTo(this.haloHouseCamGlide.target) < 0.04
        ) {
          this.controls.target.copy(this.haloHouseCamGlide.target);
          this.camera.position.copy(this.haloHouseCamGlide.position);
          this.haloHouseCamGlide = null;
        }
        this.controls.update();
      }

      if (nextState.roomPlateId !== prevState.roomPlateId) {
        this.options.roomPlateId = nextState.roomPlateId;
        this.activeFull3DRoomId = nextState.roomPlateId;
        this.callbacks.onHaloHouseStateChange?.(nextState.roomPlateId, this.haloHouseCutawayView);
      }
    }

    // Drive smooth moving cinema camera rig during Story Director playback in Full 3D rooms
    // Compensate for stageRoot.position.y (groundOffsetY) and bottom subtitle/timeline bar so
    // characters stand full-body cleanly above the subtitle with generous overhead space for jumps & props.
    const directorCam = this.activeDirectorFrame?.camera ?? null;
    if (
      directorCam &&
      this.directorIsPlaying &&
      (this.options.cameraMode === 'full3d' || this.options.cameraMode === 'orbit3d')
    ) {
      this.camTransitionActive = false;
      const camK = 5.5;
      const stageY = this.stageRoot.position.y;
      const desiredPosX = directorCam.position[0];
      const desiredPosY = stageY + directorCam.position[1] - 0.08;
      const desiredPosZ = directorCam.position[2] + 1.18;
      const desiredTgtX = directorCam.target[0];
      const desiredTgtY = stageY + directorCam.target[1] - 0.26;
      const desiredTgtZ = directorCam.target[2];

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredPosX, camK, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredPosY, camK, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredPosZ, camK, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, desiredTgtX, camK, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, desiredTgtY, camK, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, desiredTgtZ, camK, dt);
      const nextFov = THREE.MathUtils.damp(this.camera.fov, directorCam.fovDeg, camK, dt);
      if (Math.abs(nextFov - this.camera.fov) > 0.02) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      this.controls.update();
    }

    // Drive animated 3D story props (flying/bouncing beach ball, popping golden star) in sync with beats
    const directorProps = this.activeDirectorFrame?.props;
    if (directorProps && directorProps.length > 0) {
      for (const liveProp of this.liveProps.values()) {
        liveProp.gizmoGroup.visible = false;
        const propCue = directorProps.find((p) => p.propId === liveProp.propId);
        if (!propCue) continue;
        liveProp.wrapper.visible = propCue.visible;
        liveProp.wrapper.position.set(propCue.x, propCue.y, propCue.z);
        liveProp.contentGroup.rotation.set(propCue.rotX, propCue.rotY, propCue.rotZ);
        liveProp.contentGroup.scale.set(propCue.scaleX, propCue.scaleY, propCue.scaleZ);
      }
    }

    for (const actor of this.liveActors.values()) {
      if (this.activeOneShot && (actor.uid === oneShotActorUid || this.oneShotControlledUids.has(actor.uid))) {
        continue;
      }

      const directorCue = this.activeDirectorFrame?.actors[actor.uid] ?? null;
      if (directorCue) {
        // Smooth stage marks, parabolic jump hops, dynamic body lean, and squash-and-stretch!
        actor.wrapper.position.x = THREE.MathUtils.damp(actor.wrapper.position.x, directorCue.x, 10.5, dt);
        actor.wrapper.position.z = THREE.MathUtils.damp(actor.wrapper.position.z, directorCue.z, 10.5, dt);
        actor.wrapper.position.y = THREE.MathUtils.damp(actor.wrapper.position.y, directorCue.y, 16.0, dt);
        actor.wrapper.rotation.x = THREE.MathUtils.damp(
          actor.wrapper.rotation.x,
          directorCue.bodyPitchRad,
          12.0,
          dt,
        );
        actor.wrapper.rotation.z = THREE.MathUtils.damp(
          actor.wrapper.rotation.z,
          directorCue.bodyRollRad,
          12.0,
          dt,
        );
        const deltaRot = shortestAngleDeltaRad(actor.wrapper.rotation.y, directorCue.rotY);
        actor.wrapper.rotation.y += deltaRot * Math.min(1, dt * 10.5);

        actor.wrapper.scale.set(
          THREE.MathUtils.damp(actor.wrapper.scale.x, directorCue.squashX, 16.0, dt),
          THREE.MathUtils.damp(actor.wrapper.scale.y, directorCue.squashY, 16.0, dt),
          THREE.MathUtils.damp(actor.wrapper.scale.z, directorCue.squashZ, 16.0, dt),
        );

        // Keep contact shadow grounded cleanly above floor & rugs while character leaps/hops!
        const hopHeight = Math.max(0, actor.wrapper.position.y);
        actor.contactShadow.position.y = -hopHeight / Math.max(0.5, actor.wrapper.scale.y) + 0.040;
        const scaleMult = clampActorScaleMultiplier(actor.spec.scaleMultiplier);
        const airShrink = Math.max(0.55, 1 - hopHeight * 0.45);
        actor.contactShadow.scale.set(
          1.18 * scaleMult * airShrink,
          0.76 * scaleMult * airShrink,
          1,
        );

        if (directorCue.actionName && actor.currentClipName !== directorCue.actionName) {
          this.playClipOnActor(actor, directorCue.actionName, 0.24);
        }
        this.syncFaceLayerOnActor(actor, directorCue.faceLayerClip);

        // Advance mixer incrementally so crossFadeTo + layered faceAction blend smoothly
        const clipSpeed = directorCue.clipSpeed || 1.0;
        const stepDt = this.directorIsPlaying ? dt * this.options.playbackSpeed * clipSpeed : 0;
        if (this.options.stepped12fps) {
          actor.steppedAccumSec += stepDt;
          const stepQuantum = 1 / Math.max(1, steppedRate);
          if (actor.steppedAccumSec >= stepQuantum) {
            const ticks = Math.floor(actor.steppedAccumSec / stepQuantum);
            const advance = ticks * stepQuantum;
            actor.steppedAccumSec -= advance;
            actor.mixer.update(advance);
            actor.localTime = (actor.localTime + advance) % actor.durationSec;
          } else {
            actor.mixer.update(0);
          }
        } else {
          actor.mixer.update(stepDt);
          actor.localTime = (actor.localTime + stepDt) % actor.durationSec;
        }

        // Smooth partner/prop eyeline + full Bluey secondary face rig (brows, ears, blush, playful head tilt!)
        actor.smoothedHeadYaw = THREE.MathUtils.damp(
          actor.smoothedHeadYaw,
          directorCue.headYaw,
          10.5,
          dt,
        );
        actor.smoothedHeadPitch = THREE.MathUtils.damp(
          actor.smoothedHeadPitch,
          directorCue.headPitch,
          10.5,
          dt,
        );
        this.applyFaceRigToActor(actor, {
          ...directorCue.faceRig,
          headYaw: actor.smoothedHeadYaw,
          headPitch: actor.smoothedHeadPitch,
        });

        this.applyMorphsToActor(actor, dt, {
          morphWeights: directorCue.morphWeights,
          handLeft: directorCue.handLeft,
          handRight: directorCue.handRight,
          clearOtherFaceMorphs: true,
        });
        continue;
      }

      if (this.options.cameraMode !== 'town3d' && !this.isHaloHouseActive) {
        const baseSeatY = actor.spec.seatY ?? 0;
        if (baseSeatY > 0.05) {
          actor.wrapper.position.y = baseSeatY - Math.max(0, this.sofaSquish) * 0.16;
        } else {
          actor.wrapper.position.y = 0;
        }
        actor.wrapper.rotation.z = 0;
      }

      if (this.options.isPlaying) {
        const isWalkingActive =
          (this.options.cameraMode === 'town3d' && this.townWalkState.isMoving) ||
          (this.isHaloHouseActive && this.haloHouseWalkState.isMoving);
        const walkSpeedBoost = isWalkingActive ? 1.55 : 1.0;
        actor.localTime =
          (actor.localTime + dt * this.options.playbackSpeed * walkSpeedBoost) % actor.durationSec;
      }
      const sampledTime = quantizeTimeForSteppedFps(
        actor.localTime,
        this.options.stepped12fps,
        steppedRate,
      );
      actor.mixer.setTime(sampledTime);
      this.applyMorphsToActor(actor, dt);
    }

    this.renderFrame();
    if (this.isSoftwareGl && this.softwareGlDirtyFrames > 0) {
      this.softwareGlDirtyFrames -= 1;
    }

    if (opts?.skipTelemetry) {
      return;
    }

    // Throttled telemetry (~8Hz) for timeline scrubber
    if (now - this.lastTelemetryMs >= 120) {
      this.lastTelemetryMs = now;
      const sel = this.liveActors.get(this.selectedActorUid) ?? this.liveActors.values().next().value;
      if (sel) {
        if (this.activeOneShot && this.oneShotLastFrame) {
          this.callbacks.onTelemetry({
            timeSec: this.oneShotLastFrame.timeSec,
            durationSec: this.oneShotLastFrame.durationSec,
            clipName: this.oneShotLastFrame.actionName,
            loadedActorCount: this.liveActors.size,
            oneShotPhaseId: this.oneShotLastFrame.phaseId,
            oneShotPhaseLabel: this.oneShotLastFrame.phaseLabel,
            oneShotExpressionLabel: this.oneShotLastFrame.expressionLabel,
          });
        } else {
          this.callbacks.onTelemetry({
            timeSec: sel.localTime,
            durationSec: sel.durationSec,
            clipName: sel.currentClipName,
            loadedActorCount: this.liveActors.size,
          });
        }
      }
    }
  }

  private disposeActor(actor: LiveActor) {
    actor.mixer.stopAllAction();
    actor.mixer.uncacheRoot(actor.modelRoot);
    this.stageRoot.remove(actor.wrapper);
    actor.contactShadow.geometry.dispose();
    (actor.contactShadow.material as THREE.Material).dispose();
    actor.selectionRing.geometry.dispose();
    (actor.selectionRing.material as THREE.Material).dispose();
    for (const pair of actor.outlinePairs) {
      (pair.outline.material as THREE.Material).dispose();
    }
  }

  public dispose() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.resizeObserver?.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleTownKeyDown);
    window.removeEventListener('keyup', this.handleTownKeyUp);
    window.removeEventListener('blur', this.handleTownWindowBlur);

    if (this.town3dWorld) {
      this.scene.remove(this.town3dWorld.group);
      this.town3dWorld.dispose();
      this.town3dWorld = null;
    }

    if (this.bingPlushBumpTex) {
      this.bingPlushBumpTex.dispose();
      this.bingPlushBumpTex = null;
    }

    for (const actor of this.liveActors.values()) {
      this.disposeActor(actor);
    }
    this.liveActors.clear();

    for (const prop of this.liveProps.values()) {
      this.propsRoot.remove(prop.wrapper);
      this.disposePropGroup(prop.wrapper);
    }
    this.liveProps.clear();

    for (const handle of this.hybridSets.values()) {
      handle.dispose();
    }
    this.hybridSets.clear();

    for (const entry of this.bgTextureCache.values()) {
      entry.tex.dispose();
    }
    this.bgTextureCache.clear();

    for (const tex of this.floorTextureCache.values()) {
      tex.dispose();
    }
    this.floorTextureCache.clear();

    for (const tex of this.wallTextureCache.values()) {
      tex.dispose();
    }
    this.wallTextureCache.clear();

    this.orbitBackdropPlane.geometry.dispose();
    (this.orbitBackdropPlane.material as THREE.Material).dispose();
    this.orbitBackExtension.geometry.dispose();
    (this.orbitBackExtension.material as THREE.Material).dispose();
    this.orbitLeftWall.geometry.dispose();
    (this.orbitLeftWall.material as THREE.Material).dispose();
    (this.orbitRightWall.material as THREE.Material).dispose();
    this.orbitLeftCornerLine.geometry.dispose();
    (this.orbitLeftCornerLine.material as THREE.Material).dispose();
    this.orbitCeilingMesh.geometry.dispose();
    (this.orbitCeilingMesh.material as THREE.Material).dispose();
    this.orbitCeilingLamp.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    this.yogaBallProp.dispose();
    this.swivelChairProp.dispose();
    this.orbitFloorPlane.geometry.dispose();
    (this.orbitFloorPlane.material as THREE.Material).dispose();

    for (const roomWallsPromise of this.panoramaRoomWallsCache.values()) {
      roomWallsPromise
        .then((wallMap) => {
          for (const wallId of SEAMLESS_WALL_ORDER) {
            wallMap[wallId]?.dispose();
          }
        })
        .catch(() => {});
    }
    this.panoramaRoomWallsCache.clear();
    for (const texPromise of this.panoramaOutdoorTexCache.values()) {
      texPromise.then((t) => t.dispose()).catch(() => {});
    }
    this.panoramaOutdoorTexCache.clear();
    for (const tex of this.panoramaIndoorFloorTexCache.values()) {
      tex.dispose();
    }
    this.panoramaIndoorFloorTexCache.clear();
    for (const tex of this.panoramaOutdoorGroundTexCache.values()) {
      tex.dispose();
    }
    this.panoramaOutdoorGroundTexCache.clear();

    this.panoramaWalls.north.geometry.dispose();
    for (const wallId of SEAMLESS_WALL_ORDER) {
      (this.panoramaWalls[wallId].material as THREE.Material).dispose();
    }
    if (this.panoramaCornerLines[0]) {
      this.panoramaCornerLines[0].geometry.dispose();
      (this.panoramaCornerLines[0].material as THREE.Material).dispose();
    }
    if (this.panoramaCornerPillars[0]) {
      this.panoramaCornerPillars[0].geometry.dispose();
      (this.panoramaCornerPillars[0].material as THREE.Material).dispose();
    }
    if (this.panoramaBaseboardTrims[0]) {
      this.panoramaBaseboardTrims[0].geometry.dispose();
      (this.panoramaBaseboardTrims[0].material as THREE.Material).dispose();
    }
    this.panoramaFloorMesh.geometry.dispose();
    (this.panoramaFloorMesh.material as THREE.Material).dispose();
    this.panoramaCeilingMesh.geometry.dispose();
    (this.panoramaCeilingMesh.material as THREE.Material).dispose();
    this.panoramaOutdoorCylinder.geometry.dispose();
    (this.panoramaOutdoorCylinder.material as THREE.Material).dispose();
    this.panoramaOutdoorGround.geometry.dispose();
    (this.panoramaOutdoorGround.material as THREE.Material).dispose();

    for (const handle of this.full3dRooms.values()) {
      this.scene.remove(handle.group);
      handle.dispose();
    }
    this.full3dRooms.clear();
    if (this.haloHouse) {
      this.scene.remove(this.haloHouse.group);
      this.haloHouse.dispose();
      this.haloHouse = null;
    }
    this.isHaloHouseActive = false;
    this.activeFull3DRoomId = null;

    this.townAudio.dispose();
    this.bloomPass?.dispose();
    this.bokehPass?.dispose();
    this.composer?.dispose();
    this.composer = null;
    this.bloomPass = null;
    this.bokehPass = null;
    this.shadowTexture.dispose();
    this.envTexture?.dispose();
    this.dracoLoader.dispose();
    this.controls.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
