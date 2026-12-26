import * as THREE from 'three';
import {type TimeOfDayId} from './timeOfDay';
import {type StageLightsSettings} from './stageLights';
import {computeSunLightingProfile} from './realisticLighting';
import {
  createFull3DRoomContext,
  createProceduralCanvas,
  makeCanvasTexture,
  mulberry32,
  type CanvasLike,
  type Full3DVisualStyle,
} from './full3dStorybookCore';
import {createSoftGrassTuftGeometry} from './bingOrganicGeometry';
import {
  findClearStorybookRoomSpawn,
  formatStorybookRoomLabel,
  getDefaultStorybookHouseInteriorBounds,
  getTownGroundHeightAt,
  scaleStorybookHouseInteriorBounds,
  sortStorybookRooms,
  STORYBOOK_INTERIOR_SCALE,
  type StorybookFurnitureObstacle,
  TOWN3D_DINO_PARK_SPOT,
  TOWN3D_FORTRESS_HILL,
  TOWN3D_FORTRESS_SPOT,
  TOWN3D_GLB_LANDMARKS,
  TOWN3D_HARBOR_MARKET_SPOT,
  TOWN3D_LANDMARKS,
  TOWN3D_STORYBOOK_HOUSE_SPOTS,
  type StorybookHouseRoomZone,
  type StorybookHouseViewMode,
  type TownLandmarkDef,
  type TownStorybookHouseInteriorBounds,
} from './town3dLayout';
import {
  createBlueyCloudTex,
  createBlueyFoliageTex,
  createClapboardWallTex,
  createRoofTileTex,
  createStoneMasonryTex,
  createStuccoBrickTex,
  createTownArchBuilder,
  createTreeBarkTex,
  createWindowGlassTex,
} from './town3dArchitecture';
import {
  createTownFoliageBuilder,
  type TownTreePlacement,
} from './town3dFoliage';
import {
  type BusCycleState,
  computeTreeSwayAngles,
  createTownLivingLifeSystem,
  type LivingLifeMaterials,
} from './town3dLivingLife';
import {
  createTownExhibitionProps,
} from './town3dExhibitionProps';
import type {DinoAttractionId, FireTruckState, PoliceCarState} from './town3dActivities';
import {
  computeTownSunShadowProjection,
  evaluateBlueyHillContour,
  getTownAerialPreset,
} from './town3dVisualStyle';
import {
  isPointOnTownRoad,
  TOWN3D_INTERSECTION_APRONS,
  TOWN3D_PLAZA_CENTER,
  TOWN3D_PLAZA_RADIUS,
  TOWN3D_ROAD_SEGMENTS,
} from './town3dRoadNetwork';

/** Canonical non-road-overlapping hill specs exported for deterministic road clearance unit tests */
export const TOWN3D_OUTSKIRTS_HILL_SPECS: readonly [number, number, number, number, number, 'near' | 'mid' | 'far'][] = [
  // Flanking North Valley Highway (x = 10.2) cleanly on West & East sides
  [-92, -62, 34, 8.6, 26, 'near'],
  [-44, -84, 36, 9.6, 26, 'near'],
  [-26, -100, 22, 8.2, 20, 'mid'],
  [50, -88, 26, 9.2, 22, 'near'],
  [88, -56, 34, 8.4, 24, 'mid'],
  // Flanking East & West Highways (z = 7.5) & Northern Ave (z = -14.5) cleanly with wide valley clearance
  [98, -32, 26, 7.0, 20, 'near'],
  [102, 42, 26, 6.2, 22, 'mid'],
  [-96, -48, 26, 7.8, 20, 'near'],
  [-92, 44, 30, 7.4, 22, 'mid'],
  // Southern coastal headlands flanking the South Causeway (x = -1.8)
  [-58, 84, 32, 6.8, 24, 'near'],
  // Far panoramic Bluey periwinkle-teal mountain horizon ring (cleanly clear of all 4 highway corridors!)
  [-116, -104, 54, 16.5, 40, 'far'],
  [-66, -158, 52, 18.2, 38, 'far'],
  [14, -182, 46, 15.6, 34, 'far'],
  [86, -148, 52, 16.4, 38, 'far'],
  [126, -78, 50, 13.4, 38, 'far'],
  [-136, -64, 44, 13.8, 30, 'far'],
  [-118, 66, 46, 12.2, 34, 'far'],
];

/** Canonical fortress foothill embankments exported for road clearance tests */
export const TOWN3D_FORTRESS_RANGE_HILLS: readonly [number, number, number, number, number, 'near' | 'mid'][] = [
  [-46.0, -63.0, 17.5, 7.6, 15.5, 'near'],
  [-41.5, -79.0, 22.0, 11.8, 18.0, 'mid'],
  [-21.5, -84.0, 21.0, 10.6, 17.0, 'mid'],
  [-12.0, -80.5, 13.5, 7.8, 13.0, 'near'],
  [-39.5, -47.5, 14.5, 4.9, 11.5, 'near'],
  [-19.5, -52.5, 8.2, 5.2, 8.2, 'near'],
  [-2.5, -51.5, 6.2, 3.4, 6.0, 'near'],
  [-17.2, -43.5, 6.0, 2.8, 5.4, 'near'],
];

/** Canonical tree, lamp, hedge, mailbox, and hydrant placements exported for deterministic clearance checks */
export const TOWN3D_LAMP_SPOTS: readonly [number, number][] = [
  [-4.3, -18.1], [4.3, -18.1], [-4.3, -10.9], [4.3, -10.9], [-5.4, 13], [1.9, 13], [-5.4, 23.4], [1.9, 23.4],
  [-24, 3.2], [-12.2, 11.4], [12, 3.2], [21.2, 11.4], [30, 3.2],
  [-24, -10.8], [-10, -18.1], [13.8, -18.1], [21.1, -10.8],
];

export const TOWN3D_HEDGE_SPOTS: readonly [number, number, number, number][] = [
  [-11.5, -10.4, 2.6, 0.92], [-6.8, -10.4, 2.2, 0.88], [6.2, -10.4, 2.1, 0.88], [20.2, -10.4, 2.2, 0.88],
  [-11.8, 13.8, 2.0, 0.86], [-6.8, 12.6, 2.0, 0.86], [5.8, 12.6, 2.1, 0.86], [10.5, 13.8, 1.9, 0.86],
  [-21.2, -18.4, 2.2, 0.84], [-17.4, -22.5, 2.0, 0.82], [-5.2, -23.5, 2.1, 0.84], [14.2, -22.2, 2.2, 0.84],
  [-15.2, 22.0, 2.1, 0.86], [-6.2, 22.0, 1.9, 0.86],
];

export const TOWN3D_MAILBOX_SPOTS: readonly [number, number, number][] = [
  [-21.5, -18.2, 0.12],
  [-8.2, -18.2, -0.08],
  [14.2, -18.2, 0.06],
];

export const TOWN3D_HYDRANT_SPOTS: readonly [number, number][] = [
  [28.0, 3.2],
  [-16.0, 3.2],
];

export const TOWN3D_TREE_PLACEMENTS: readonly TownTreePlacement[] = [
  // Iconic Bluey Brisbane Jacaranda, Poinciana, Sakura, Tabebuya & Weeping Willows around Town Square & Residential Row!
  {x: -14.6, z: -9.4, scale: 0.96, species: 'jacaranda'},
  {x: -20.5, z: 13.6, scale: 0.94, species: 'sakura_pink'},
  {x: 9.2, z: -9.5, scale: 0.98, species: 'tabebuya_gold'},
  {x: 29.0, z: -9.6, scale: 0.96, species: 'poinciana_green'},
  {x: -33.6, z: -21.8, scale: 1.06, species: 'jacaranda'},
  {x: -19.2, z: -22.2, scale: 0.94, species: 'birch_grove'},
  {x: -6.4, z: -24.5, scale: 0.96, species: 'weeping_willow'},
  {x: 25.6, z: -24.0, scale: 0.98, species: 'italian_cypress'},
  {x: 27.6, z: -22.2, scale: 0.88, species: 'italian_cypress'},
  {x: -21.8, z: 16.4, scale: 0.96, species: 'weeping_willow'},
  {x: -5.8, z: 13.8, scale: 0.92, species: 'sakura_pink'},
  {x: 19.8, z: 20.4, scale: 0.96, species: 'flame_coral'},
  {x: 38.2, z: 13.0, scale: 1.02, species: 'coastal_palm'},
  // Extra lush swaying town-edge & park grove trees for a rich breezy Bluey atmosphere
  {x: -12.6, z: -9.6, scale: 0.86, species: 'birch_grove'},
  {x: -72.0, z: -18.5, scale: 0.96, species: 'tabebuya_gold'},
  {x: -34.2, z: 1.2, scale: 1.04, species: 'jacaranda'},
  {x: 28.8, z: -3.2, scale: 0.94, species: 'sakura_pink'},
  {x: 13.4, z: 20.8, scale: 0.96, species: 'poinciana_green'},
  {x: -39.0, z: 39.5, scale: 1.06, species: 'weeping_willow'},
  {x: -29.8, z: 13.2, scale: 1.02, species: 'poinciana_green'},
  {x: 36.2, z: -11.5, scale: 1.04, species: 'italian_cypress'},
  {x: -32.8, z: -27.2, scale: 0.96, species: 'pine_cedar'},
  {x: 41.8, z: -2.2, scale: 1.06, species: 'tabebuya_gold'},
  {x: -38.5, z: 48.0, scale: 0.98, species: 'birch_grove'},
  {x: 4.2, z: 31.2, scale: 1.0, species: 'jacaranda'},
  {x: 31.2, z: 26.8, scale: 1.02, species: 'coastal_palm'},
  {x: -38.8, z: 33.2, scale: 1.06, species: 'flame_coral'},

  // Northern Hills & Residential Backdrop (Pines, Birch, Poinciana & Cypress)
  {x: -36.5, z: -32.0, scale: 1.18, species: 'pine_cedar'},
  {x: -20.5, z: -35.5, scale: 1.08, species: 'poinciana_green'},
  {x: -5.5, z: -37.2, scale: 1.16, species: 'pine_cedar'},
  {x: 1.5, z: -38.0, scale: 1.04, species: 'birch_grove'},
  {x: 41.2, z: -31.2, scale: 1.06, species: 'jacaranda'},
  {x: 41.2, z: -51.4, scale: 1.18, species: 'pine_cedar'},
  {x: 40.5, z: -28.0, scale: 1.12, species: 'poinciana_green'},
  {x: -46.5, z: -50.5, scale: 1.24, species: 'pine_cedar'},
  {x: -18.5, z: -37.2, scale: 1.12, species: 'birch_grove'},
  {x: 24.5, z: -58.5, scale: 1.22, species: 'pine_cedar'},
  {x: 36.5, z: -57.5, scale: 1.16, species: 'italian_cypress'},
  {x: 58.0, z: -35.2, scale: 1.16, species: 'poinciana_green'},
  {x: -44.5, z: -38.5, scale: 1.22, species: 'pine_cedar'},
  {x: -44.0, z: -72.0, scale: 1.26, species: 'pine_cedar'},
  {x: -24.0, z: -83.5, scale: 1.28, species: 'pine_cedar'},

  // Town Perimeter Parks & Southern Coast (Palms, Willows, Flame Coral & Tabebuya)
  {x: -38.2, z: -8.6, scale: 1.08, species: 'tabebuya_gold'},
  {x: -37.4, z: 14.8, scale: 1.08, species: 'poinciana_green'},
  {x: -38.5, z: 28.2, scale: 1.16, species: 'weeping_willow'},
  {x: -35.5, z: 32.0, scale: 1.12, species: 'sakura_pink'},
  {x: -10.5, z: 30.8, scale: 1.08, species: 'poinciana_green'},
  {x: 5.5, z: 33.5, scale: 1.04, species: 'coastal_palm'},
  {x: 18.8, z: 39.2, scale: 1.06, species: 'coastal_palm'},
  {x: 43.5, z: -9.8, scale: 1.12, species: 'flame_coral'},
  {x: 43.8, z: 14.2, scale: 1.08, species: 'coastal_palm'},
  {x: -34.2, z: 38.2, scale: 1.12, species: 'jacaranda'},
  {x: -9.8, z: 43.5, scale: 1.14, species: 'coastal_palm'},
  {x: 7.5, z: 43.8, scale: 1.1, species: 'coastal_palm'},
  {x: -33.2, z: 46.5, scale: 1.16, species: 'coastal_palm'},

  // Out-of-Town Scenic Route 1: West Foothills Highway (z = 7.5, x = -48..-102)
  {x: -48.5, z: 1.2, scale: 1.18, species: 'pine_cedar'},
  {x: -54.0, z: 14.2, scale: 1.14, species: 'jacaranda'},
  {x: -62.5, z: 1.0, scale: 1.22, species: 'birch_grove'},
  {x: -69.0, z: 14.5, scale: 1.2, species: 'pine_cedar'},
  {x: -78.0, z: 1.2, scale: 1.26, species: 'poinciana_green'},
  {x: -84.0, z: 14.2, scale: 1.18, species: 'tabebuya_gold'},
  {x: -94.0, z: 1.5, scale: 1.28, species: 'pine_cedar'},
  {x: -102.0, z: 14.0, scale: 1.24, species: 'pine_cedar'},
  {x: -46.5, z: -24.0, scale: 1.22, species: 'pine_cedar'},
  {x: -56.0, z: -21.0, scale: 1.16, species: 'birch_grove'},
  {x: -68.0, z: -21.5, scale: 1.24, species: 'pine_cedar'},

  // Out-of-Town Scenic Route 2: North Valley Highway (x = 10.2, z = -49..-102)
  {x: 3.8, z: -50.2, scale: 1.14, species: 'italian_cypress'},
  {x: 16.8, z: -55.0, scale: 1.14, species: 'italian_cypress'},
  {x: 4.2, z: -72.5, scale: 1.22, species: 'pine_cedar'},
  {x: 17.5, z: -60.0, scale: 1.18, species: 'sakura_pink'},
  {x: 3.5, z: -80.0, scale: 1.24, species: 'birch_grove'},
  {x: 17.2, z: -74.0, scale: 1.26, species: 'pine_cedar'},
  {x: 3.8, z: -86.0, scale: 1.28, species: 'poinciana_green'},
  {x: 17.5, z: -88.0, scale: 1.24, species: 'jacaranda'},
  {x: 3.5, z: -100.0, scale: 1.3, species: 'pine_cedar'},
  {x: 17.5, z: -102.0, scale: 1.28, species: 'pine_cedar'},

  // Out-of-Town Scenic Route 3: East Valley Bridge & Highway (z = 7.5, x = 48..104)
  {x: 49.0, z: -1.2, scale: 1.16, species: 'weeping_willow'},
  {x: 52.0, z: 14.8, scale: 1.12, species: 'coastal_palm'},
  {x: 62.0, z: -1.5, scale: 1.18, species: 'flame_coral'},
  {x: 72.0, z: 14.6, scale: 1.16, species: 'poinciana_green'},
  {x: 84.0, z: 1.0, scale: 1.22, species: 'italian_cypress'},
  {x: 89.0, z: 14.2, scale: 1.2, species: 'jacaranda'},
  {x: 98.0, z: 1.2, scale: 1.24, species: 'pine_cedar'},
  {x: 104.0, z: 14.0, scale: 1.22, species: 'tabebuya_gold'},

  // Out-of-Town Scenic Route 4: South Coastal Causeway Shorelines (x = -1.8, z = 40..56)
  {x: -9.2, z: 46.0, scale: 1.14, species: 'coastal_palm'},
  {x: 5.8, z: 47.0, scale: 1.16, species: 'coastal_palm'},
  {x: -10.0, z: 54.5, scale: 1.18, species: 'weeping_willow'},
  {x: 14.5, z: 51.0, scale: 1.12, species: 'coastal_palm'},

  // Storybook Neighborhood Garden Trees framing Tetangga Rumah Halo & outer meadows cleanly outside lots & roads
  {x: -72.0, z: -24.2, scale: 1.14, species: 'jacaranda'},
  {x: -72.0, z: -3.8, scale: 1.12, species: 'tabebuya_gold'},
  {x: -72.0, z: 19.2, scale: 1.14, species: 'poinciana_green'},
  {x: -72.0, z: 32.0, scale: 1.10, species: 'weeping_willow'},
  {x: -52.0, z: -45.0, scale: 1.12, species: 'sakura_pink'},
  {x: -40.0, z: 42.0, scale: 1.10, species: 'sakura_pink'},
  {x: -53.0, z: 42.5, scale: 1.14, species: 'jacaranda'},
  {x: 55.8, z: -28.0, scale: 1.10, species: 'sakura_pink'},
  {x: 71.5, z: -18.5, scale: 1.16, species: 'jacaranda'},
  {x: 71.5, z: -3.5, scale: 1.14, species: 'birch_grove'},
  {x: 55.8, z: 28.5, scale: 1.10, species: 'tabebuya_gold'},
  {x: 32.5, z: 57.0, scale: 1.14, species: 'coastal_palm'},
];

export interface Full3DTownWorldHandle {
  group: THREE.Group;
  walkableGroundMesh: THREE.Mesh;
  walkableSurfaces: THREE.Object3D[];
  cloudGroup: THREE.Group;
  skyDome: THREE.Mesh;
  harborMarketplaceAnchor: THREE.Group;
  dinoParkAnchor: THREE.Group;
  mountainFortressAnchor: THREE.Group;
  storybookHouseAnchors: ReadonlyMap<string, THREE.Group>;
  landmarks: readonly TownLandmarkDef[];
  mountHarborMarketplaceModel: (modelRoot: THREE.Object3D) => void;
  mountDinoParkModel: (modelRoot: THREE.Object3D) => void;
  mountMountainFortressModel: (modelRoot: THREE.Object3D) => void;
  mountStorybookHouseModel: (houseId: string, modelRoot: THREE.Object3D) => void;
  setStorybookHouseOpen: (
    houseId: string | null,
    viewModeOrRoofOpen: StorybookHouseViewMode | boolean,
  ) => void;
  getStorybookHouseInteriorBounds: (houseId: string) => TownStorybookHouseInteriorBounds;
  updateTimeOfDay: (todId: TimeOfDayId) => void;
  updateStageLights?: (
    stageLights: StageLightsSettings | null,
    focusPos?: [number, number, number],
    stageLightAnchor?: [number, number, number],
  ) => void;
  setVisualStyle?: (style: Full3DVisualStyle) => void;
  updateAnimation: (dt: number, elapsedSec: number) => void;
  getBusWorldPose: () => BusCycleState;
  playerPoliceCar: THREE.Group;
  playerFireTruck: THREE.Group;
  dinoPlaygroundGroup: THREE.Group;
  updatePlayerPoliceCar: (state: PoliceCarState, sirenOn: boolean, elapsedSec: number) => void;
  updatePlayerFireTruck: (state: FireTruckState, sirenOn: boolean, elapsedSec: number) => void;
  updateDinoPlayground: (
    activeAttractionId: DinoAttractionId | null,
    activeRigPhase: number,
    elapsedSec: number,
  ) => void;
  setPlayerShadowPos: (x: number, z: number, hopY?: number, groundY?: number) => void;
  setFloorY: (floorY: number) => void;
  getHorizonFogColorHex: (todId: TimeOfDayId) => number;
  dispose: () => void;
}

const TOWN_HORIZON_COLORS: Record<TimeOfDayId, number> = {
  morning: 0xd9f2ff,
  noon: 0xbce6ff,
  afternoon: 0xfac798,
  night: 0x253664,
};

const TOWN_SUN_DIRECTIONS: Record<TimeOfDayId, [number, number, number]> = {
  morning: [-0.56, 0.64, -0.52],
  noon: [-0.26, 0.91, -0.32],
  afternoon: [-0.82, 0.36, -0.44],
  night: [0.42, 0.66, -0.62],
};

function paintTownSkyCanvas(canvas: CanvasLike | null, todId: TimeOfDayId, isVibrant3D = false) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, 0, H);

  if (todId === 'night') {
    grad.addColorStop(0.0, '#0e1734');
    grad.addColorStop(0.24, '#1b2c59');
    grad.addColorStop(0.42, '#2d457c');
    grad.addColorStop(0.51, '#36528c');
    grad.addColorStop(1.0, '#182447');
  } else if (todId === 'afternoon') {
    grad.addColorStop(0.0, isVibrant3D ? '#3da6ff' : '#5a8ad0');
    grad.addColorStop(0.22, isVibrant3D ? '#ff94b8' : '#b996c8');
    grad.addColorStop(0.36, isVibrant3D ? '#ff9a52' : '#f4a47e');
    grad.addColorStop(0.47, isVibrant3D ? '#ffd166' : '#ffce92');
    grad.addColorStop(0.54, '#ffe59c');
    grad.addColorStop(1.0, '#f4b56a');
  } else if (todId === 'noon') {
    grad.addColorStop(0.0, isVibrant3D ? '#32a8f2' : '#44a2f8');
    grad.addColorStop(0.28, isVibrant3D ? '#58c4fa' : '#5eb4ff');
    grad.addColorStop(0.38, isVibrant3D ? '#84daff' : '#7cc6ff');
    grad.addColorStop(0.45, isVibrant3D ? '#b0ebff' : '#a8dcff');
    grad.addColorStop(0.51, '#d8f4ff');
    grad.addColorStop(1.0, '#bfe6ff');
  } else {
    // Clean sunny Hop Hop morning sky: clear rich sky blue without blinding white horizon glare
    grad.addColorStop(0.0, isVibrant3D ? '#38aef5' : '#58aef8');
    grad.addColorStop(0.28, isVibrant3D ? '#5cc8fc' : '#6cbcff');
    grad.addColorStop(0.37, isVibrant3D ? '#86dcff' : '#84caff');
    grad.addColorStop(0.44, isVibrant3D ? '#b2ecff' : '#aadcfd');
    grad.addColorStop(0.50, isVibrant3D ? '#d8f4ff' : '#d8f1ff');
    grad.addColorStop(0.56, '#eefaff');
    grad.addColorStop(1.0, isVibrant3D ? '#c8eeff' : '#cdeaff');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (todId !== 'night') {
    // Iconic Bluey flat-bottomed billowing snowy-white cumulus cloud wall tucked cleanly behind the distant hills!
    const cloudBankFill =
      todId === 'afternoon'
        ? 'rgba(255, 236, 214, 0.78)'
        : 'rgba(255, 255, 255, 0.92)';
    const cloudMistFill =
      todId === 'afternoon'
        ? 'rgba(255, 224, 196, 0.36)'
        : 'rgba(220, 242, 255, 0.46)';
    const rand = mulberry32(4207);
    // Delicate airy mist band just above the horizon
    ctx.fillStyle = cloudMistFill;
    for (let i = 0; i < 14; i++) {
      const cx = (i / 14) * W + (rand() - 0.5) * 44;
      const cy = H * (0.455 + rand() * 0.035);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 48 + rand() * 54, 9 + rand() * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp billowing white horizon cloud domes rising neatly behind distant blue hills (leaves upper sky clear cerulean blue!)
    ctx.fillStyle = cloudBankFill;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.56);
    for (let i = 0; i < 18; i++) {
      const cx = (i / 18) * W + (rand() - 0.5) * 26;
      const r = 17 + rand() * 20;
      const cy = H * (0.495 - rand() * 0.025);
      ctx.moveTo(cx + r, cy);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.moveTo(cx + r * 0.75 + r * 0.62, cy + 7);
      ctx.arc(cx + r * 0.75, cy + 7, r * 0.62, 0, Math.PI * 2);
    }
    ctx.fill();
  } else {
    const rand = mulberry32(8821);
    for (let i = 0; i < 280; i++) {
      const sx = rand() * W;
      const sy = H * (0.03 + rand() * 0.45);
      const sr = 1.0 + rand() * 2.2;
      ctx.fillStyle = i % 5 === 0 ? '#ffe79e' : '#fff8e2';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function createTownMeadowTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Warm Bluey Brisbane olive-chartreuse gouache meadow base with soft sage brushstrokes
    ctx.fillStyle = '#a8cb70';
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(2026);
    for (let i = 0; i < 190; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const rx = 18 + rand() * 44;
      const ry = 10 + rand() * 24;
      const ang = (rand() - 0.5) * 1.1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(206, 228, 134, 0.36)'
          : i % 3 === 1
            ? 'rgba(104, 158, 118, 0.26)'
            : 'rgba(148, 192, 108, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Hand-drawn curved grass-blade tufts & scattered jacaranda lilac/cream petals
    for (let i = 0; i < 240; i++) {
      const x = rand() * S;
      const y = rand() * S;
      if (i % 5 === 0) {
        ctx.fillStyle =
          i % 15 === 0
            ? 'rgba(186, 164, 244, 0.75)'
            : i % 10 === 0
              ? 'rgba(255, 248, 206, 0.72)'
              : 'rgba(242, 166, 148, 0.62)';
        ctx.beginPath();
        ctx.arc(x, y, 2.2 + rand() * 2.0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(84, 134, 96, 0.40)' : 'rgba(182, 212, 116, 0.38)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + (rand() - 0.5) * 6, y - 5, x + (rand() - 0.5) * 9, y - 8 - rand() * 5);
        ctx.stroke();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 14, repeatY: 14, anisotropy});
}

function createVibrantBingMeadowTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Warm sunlit storybook meadow lawn (rich & cheerful like Bing/Hop Hop without neon clipping!)
    ctx.fillStyle = '#76bc44';
    ctx.fillRect(0, 0, S, S);
    const rand = mulberry32(7731);
    for (let i = 0; i < 160; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const rx = 20 + rand() * 44;
      const ry = 12 + rand() * 26;
      const ang = (rand() - 0.5) * 1.1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(154, 208, 86, 0.34)'
          : i % 3 === 1
            ? 'rgba(84, 152, 54, 0.28)'
            : 'rgba(126, 188, 72, 0.30)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Dense plush micro-grass tuft dots & soft sunlit meadow blade tips
    for (let i = 0; i < 920; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 1.6 + rand() * 2.1;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(166, 218, 96, 0.62)'
          : i % 4 === 1
            ? 'rgba(78, 144, 48, 0.52)'
            : i % 4 === 2
              ? 'rgba(132, 194, 76, 0.58)'
              : 'rgba(98, 168, 58, 0.50)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.72, r * 1.25, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cheerful little daisies & colorful wildflower pops
    for (let i = 0; i < 42; i++) {
      const x = rand() * S;
      const y = rand() * S;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(255, 252, 236, 0.88)'
          : i % 4 === 1
            ? 'rgba(248, 212, 42, 0.88)'
            : i % 4 === 2
              ? 'rgba(232, 48, 126, 0.84)'
              : 'rgba(242, 136, 28, 0.84)';
      ctx.beginPath();
      ctx.arc(x, y, 2.2 + rand() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 16, repeatY: 16, anisotropy});
}

function createTownRoadTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Signature Bluey periwinkle-slate blue road matching the Heeler neighborhood!
    ctx.fillStyle = '#788bc0';
    ctx.fillRect(0, 0, W, H);
    // Painterly gouache streaks across road surface
    const rand = mulberry32(9912);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(218,228,255,0.09)' : 'rgba(68,82,134,0.11)';
      ctx.beginPath();
      ctx.ellipse(28 + rand() * (W - 56), rand() * H, 10 + rand() * 18, 4 + rand() * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Warm sandstone-peach stone curb edges with crisp indigo gutter shadow
    ctx.fillStyle = '#ebd0b4';
    ctx.fillRect(0, 0, 22, H);
    ctx.fillRect(W - 22, 0, 22, H);
    ctx.fillStyle = '#5d6fa6';
    ctx.fillRect(22, 0, 7, H);
    ctx.fillRect(W - 29, 0, 7, H);
    // Subtle curb block joints
    ctx.strokeStyle = 'rgba(138, 102, 78, 0.34)';
    ctx.lineWidth = 2;
    for (let cy = 0; cy < H; cy += 32) {
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(22, cy);
      ctx.moveTo(W - 22, cy);
      ctx.lineTo(W, cy);
      ctx.stroke();
    }
    // Crisp warm-cream painted lane dashes
    ctx.fillStyle = '#fff5dc';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 5, 22, 10, 82, 3);
    ctx.roundRect(W / 2 - 5, 150, 10, 82, 3);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 1, repeatY: 1, anisotropy});
}

function createTownPlazaCobbleTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    // Softer pastel warm sandstone pavers so Popo's cream fur pops cleanly with zero glare!
    ctx.fillStyle = '#d8c3a3';
    ctx.fillRect(0, 0, S, S);
    const colors = ['#ecdcbe', '#e0caa7', '#e7d4b2', '#d7be98'];
    const rand = mulberry32(4510);
    const rows = 12;
    const cols = 12;
    const cw = S / cols;
    const ch = S / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        ctx.strokeStyle = 'rgba(122, 90, 66, 0.34)';
        ctx.lineWidth = 2.4;
        const x = c * cw + off + 2;
        const y = r * ch + 2;
        ctx.beginPath();
        ctx.roundRect(x, y, cw - 4, ch - 4, 6);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 3, repeatY: 3, anisotropy});
}

function createTownOceanTexture(anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = createProceduralCanvas(S, S);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5ec4dd';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(235, 252, 255, 0.48)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let row = 0; row < 10; row++) {
      const y = row * 52 + 24;
      for (let col = 0; col < 5; col++) {
        const x = col * 108 + (row % 2) * 52;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 26, y - 10, x + 52, y);
        ctx.stroke();
      }
    }
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 14, repeatY: 14, anisotropy});
}

function createBuildingSignTexture(
  label: string,
  bgHex: string,
  textHex: string,
  borderHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(17, 17, W - 34, H - 34);
    ctx.fillStyle = textHex;
    ctx.font = 'bold 42px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase(), W / 2, H / 2 + 2, W - 48);
  }
  return makeCanvasTexture(canvas, {srgb: true, anisotropy});
}

function createStripeAwningTex(
  colA: string,
  colB: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = createProceduralCanvas(W, H);
  const ctx = canvas?.getContext('2d');
  if (ctx) {
    const n = 8;
    const sw = W / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 === 0 ? colA : colB;
      ctx.fillRect(i * sw, 0, sw + 1, H);
    }
    // Soft bottom scalloped shadow lip
    const grad = ctx.createLinearGradient(0, H * 0.72, 0, H);
    grad.addColorStop(0, 'rgba(60,30,20,0)');
    grad.addColorStop(1, 'rgba(60,30,20,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.72, W, H * 0.28);
  }
  return makeCanvasTexture(canvas, {srgb: true, repeatX: 2, repeatY: 1, anisotropy});
}

interface DriftingCloudEntry {
  group: THREE.Group;
  speed: number;
  baseY: number;
  bobPhase: number;
}

/**
 * Builds the explorable 3D Halo Town open world with rich 3-tone storybook cel-shading,
 * dynamic directional sunlight & rim highlights, cast ground shadows, procedural clapboard/roof-shingle/stone
 * textures, detailed shuttered windows, arched doors, 4-puff sculpted trees, curved streetlamps,
 * 10-part retro cars, palm trees, bunting, and 32 volumetric drifting 3D clouds.
 */
export function buildFull3DTownWorld(
  floorY: number,
  maxAnisotropy = 4,
): Full3DTownWorldHandle {
  const ctx = createFull3DRoomContext('full3d_halo_town_world', floorY, [-48, 48, -48, 48], [0, 12, 0]);
  const {
    root,
    addBox,
    addRoundedBox,
    addArchFrame,
    addTubeCurve,
    addLathe,
    addPottedFoliage,
    addCyl,
    addSphere,
    addCone,
    addTorus,
    createCelMat,
    registerEmissiveLampMat,
    trackGeo,
    trackMat,
    trackTex,
  } = ctx;

  const ink = 0x6f4d3b;
  const outdoorSunMats: THREE.ShaderMaterial[] = [];
  const makeTownMat = (opts: Parameters<typeof createCelMat>[0]): THREE.ShaderMaterial => {
    const m = createCelMat({
      ...opts,
      isOutdoor: true,
      sunDir: opts.sunDir ?? TOWN_SUN_DIRECTIONS.morning,
    });
    outdoorSunMats.push(m);
    return m;
  };

  // ---- 1. SKY DOME + CELESTIAL SUN & CRESCENT MOON RIG ----
  const skyCanvas = createProceduralCanvas(1024, 512);
  paintTownSkyCanvas(skyCanvas, 'morning');
  const skyTex = trackTex(makeCanvasTexture(skyCanvas, {srgb: true}));
  skyTex.wrapS = THREE.ClampToEdgeWrapping;
  skyTex.wrapT = THREE.ClampToEdgeWrapping;

  const skyDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(210, 32, 20)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    ),
  );
  skyDome.name = 'town3d_sky_dome';
  skyDome.position.set(0, 6, 0);
  root.add(skyDome);

  const sunRig = new THREE.Group();
  sunRig.name = 'town3d_sun_rig';
  root.add(sunRig);
  const sunCoreMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xfff5c0, fog: false, toneMapped: false}),
  );
  const sunHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  const sunOuterHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff1c4,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  sunRig.add(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(8.5, 20, 14)), sunCoreMat));
  sunRig.add(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(13.2, 18, 12)), sunHaloMat));
  sunRig.add(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(18.8, 16, 10)), sunOuterHaloMat));
  sunRig.position.set(-38, 36, -125);

  const moonRig = new THREE.Group();
  moonRig.name = 'town3d_moon_rig';
  moonRig.visible = false;
  root.add(moonRig);
  const moonShape = new THREE.Shape();
  moonShape.absarc(0, 0, 8.2, 0.55, Math.PI * 2 - 0.55, false);
  moonShape.absarc(3.6, 0, 6.6, -0.68, 0.68, true);
  const moonGeo = trackGeo(new THREE.ExtrudeGeometry(moonShape, {depth: 1.6, bevelEnabled: false}));
  moonGeo.translate(0, 0, -0.8);
  const moonMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xfff4c6, fog: false, toneMapped: false}),
  );
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.rotation.z = -0.24;
  moonRig.add(moonMesh);
  moonRig.add(
    new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(13.0, 16, 12)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xcce0ff,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
          fog: false,
          toneMapped: false,
        }),
      ),
    ),
  );
  moonRig.position.set(42, 34, -122);

  // ---- 2. VOLUMETRIC DRIFTING 3D PUFFY CLOUDS (RICH TOP-LIT & SHADED BELLIES!) ----
  const cloudGroup = new THREE.Group();
  cloudGroup.name = 'town3d_drifting_clouds';
  root.add(cloudGroup);

  const cloudTex = trackTex(createBlueyCloudTex(maxAnisotropy));
  const cloudMat = makeTownMat({
    colorHex: 0xffffff,
    map: cloudTex,
    shadowTintHex: 0xd4ebff,
    flatness: 0.66,
    emissiveBoost: 0.16,
    inkRim: 0.0,
    skipAerialHaze: true,
  });
  cloudMat.fog = false;

  const cloudSphereGeo = trackGeo(new THREE.SphereGeometry(1, 22, 16));
  const driftingClouds: DriftingCloudEntry[] = [];
  const cloudRand = mulberry32(7331);
  for (let i = 0; i < 32; i++) {
    const cg = new THREE.Group();
    const scale = 2.0 + cloudRand() * 2.7;
    const puffCount = 6 + Math.floor(cloudRand() * 3);
    for (let p = 0; p < puffCount; p++) {
      const puff = new THREE.Mesh(cloudSphereGeo, cloudMat);
      const t = (p / (puffCount - 1)) * 2 - 1;
      const arch = 1 - t * t * 0.54;
      const px = t * 2.4 * scale + (cloudRand() - 0.5) * 0.5 * scale;
      const py = arch * 0.85 * scale + (cloudRand() - 0.5) * 0.22 * scale;
      const pz = (cloudRand() - 0.5) * 1.15 * scale;
      const rx = (0.95 + arch * 0.58) * scale;
      const ry = (0.68 + arch * 0.52) * scale;
      const rz = (0.85 + arch * 0.44) * scale;
      puff.position.set(px, py, pz);
      puff.scale.set(rx, ry, rz);
      cg.add(puff);
    }
    const isHorizonRing = i < 18;
    const angle = (i / 18) * Math.PI * 2 + (cloudRand() - 0.5) * 0.25;
    const radius = isHorizonRing ? 62 + cloudRand() * 52 : 24 + cloudRand() * 48;
    const cx = isHorizonRing ? Math.cos(angle) * radius : -115 + ((i - 18) / 14) * 230;
    const cz = isHorizonRing ? Math.sin(angle) * radius : -95 + cloudRand() * 190;
    const cy = isHorizonRing ? 14.5 + (i % 3) * 4.5 + cloudRand() * 3.5 : 22 + (i % 3) * 4.2 + cloudRand() * 3.0;
    cg.position.set(cx, cy, cz);
    cg.rotation.y = (cloudRand() - 0.5) * 0.6;
    cloudGroup.add(cg);
    driftingClouds.push({
      group: cg,
      speed: 0.6 + cloudRand() * 0.95,
      baseY: cy,
      bobPhase: cloudRand() * Math.PI * 2,
    });
  }

  // ---- 3. SHARED PROCEDURAL SURFACE TEXTURES & RICH CEL-SHADED MATERIALS ----
  const meadowTex = trackTex(createTownMeadowTexture(maxAnisotropy));
  const vibrantMeadowTex = trackTex(createVibrantBingMeadowTexture(maxAnisotropy));
  const roadTex = trackTex(createTownRoadTexture(maxAnisotropy));
  const cobbleTex = trackTex(createTownPlazaCobbleTexture(maxAnisotropy));
  const oceanTex = trackTex(createTownOceanTexture(maxAnisotropy));
  const coralStripeTex = trackTex(createStripeAwningTex('#ee7a66', '#fff6e4', maxAnisotropy));
  const mintStripeTex = trackTex(createStripeAwningTex('#7ecbb0', '#fff8eb', maxAnisotropy));
  const redStripeTex = trackTex(createStripeAwningTex('#e86454', '#fff8ec', maxAnisotropy));

  const creamClapTex = trackTex(createClapboardWallTex('#fff4e0', 'rgba(138, 100, 74, 0.26)', maxAnisotropy, 3, 2));
  const yellowClapTex = trackTex(createClapboardWallTex('#f9d66b', 'rgba(156, 106, 36, 0.28)', maxAnisotropy, 3, 2));
  const blueClapTex = trackTex(createClapboardWallTex('#8ec4ec', 'rgba(62, 98, 140, 0.28)', maxAnisotropy, 3, 2));
  const sageClapTex = trackTex(createClapboardWallTex('#abd296', 'rgba(74, 114, 62, 0.26)', maxAnisotropy, 3, 2));
  const pinkStuccoTex = trackTex(createStuccoBrickTex('#f8bdd0', 'rgba(222, 128, 148, 0.28)', maxAnisotropy, 2, 2));
  const fireBrickTex = trackTex(createStuccoBrickTex('#df5c49', 'rgba(148, 42, 32, 0.34)', maxAnisotropy, 3, 2));
  const stoneMasonryTex = trackTex(createStoneMasonryTex(maxAnisotropy));
  const windowGlassTex = trackTex(createWindowGlassTex(maxAnisotropy));
  const barkTex = trackTex(createTreeBarkTex(maxAnisotropy));

  const terracottaRoofTex = trackTex(createRoofTileTex('#e27556', 'rgba(122, 46, 28, 0.38)', 'rgba(255, 224, 196, 0.24)', maxAnisotropy, 4, 3));
  const coralRoofTex = trackTex(createRoofTileTex('#ee826e', 'rgba(138, 52, 38, 0.36)', 'rgba(255, 232, 212, 0.24)', maxAnisotropy, 4, 3));
  const woodRoofTex = trackTex(createRoofTileTex('#c88d58', 'rgba(92, 54, 28, 0.38)', 'rgba(255, 230, 192, 0.22)', maxAnisotropy, 4, 3));
  const mintRoofTex = trackTex(createRoofTileTex('#6ec4ab', 'rgba(38, 102, 88, 0.38)', 'rgba(220, 255, 244, 0.24)', maxAnisotropy, 4, 3));
  const slateRoofTex = trackTex(createRoofTileTex('#5d8ec4', 'rgba(34, 62, 104, 0.4)', 'rgba(210, 234, 255, 0.24)', maxAnisotropy, 4, 3));

  // Ground materials keep slightly brighter flatness so cast shadows read crisply
  const meadowMat = makeTownMat({colorHex: 0xffffff, map: meadowTex, shadowTintHex: 0x76b064, flatness: 0.74});
  const roadMat = makeTownMat({colorHex: 0xffffff, map: roadTex, shadowTintHex: 0x6c7c92, flatness: 0.78});
  const intersectionMat = makeTownMat({colorHex: 0x788bc0, shadowTintHex: 0x6c7c92, flatness: 0.78});
  const cobbleMat = makeTownMat({colorHex: 0xffffff, map: cobbleTex, shadowTintHex: 0xc2ab8e, flatness: 0.74});
  const oceanMat = makeTownMat({colorHex: 0xffffff, map: oceanTex, shadowTintHex: 0x429cb8, flatness: 0.8});
  const sandMat = makeTownMat({colorHex: 0xf6deaa, shadowTintHex: 0xd0b072, flatness: 0.72});
  const sidewalkMat = makeTownMat({colorHex: 0xf4e7cf, shadowTintHex: 0xc8b496, flatness: 0.68});

  // Rich 3-tone architectural & prop materials (flatness 0.30..0.46 -> strong light/shadow modeling!)
  const creamMat = makeTownMat({colorHex: 0xfff6e5, shadowTintHex: 0xc2b6cc, flatness: 0.38});
  const creamWallMat = makeTownMat({colorHex: 0xffffff, map: creamClapTex, shadowTintHex: 0xc2b4ca, flatness: 0.36});
  const yellowWallMat = makeTownMat({colorHex: 0xffffff, map: yellowClapTex, shadowTintHex: 0xd09e68, flatness: 0.36});
  const blueWallMat = makeTownMat({colorHex: 0xffffff, map: blueClapTex, shadowTintHex: 0x6e90c4, flatness: 0.36});
  const sageWallMat = makeTownMat({colorHex: 0xffffff, map: sageClapTex, shadowTintHex: 0x6ea072, flatness: 0.36});
  const pinkWallMat = makeTownMat({colorHex: 0xffffff, map: pinkStuccoTex, shadowTintHex: 0xc88aa8, flatness: 0.36});
  const fireWallMat = makeTownMat({colorHex: 0xffffff, map: fireBrickTex, shadowTintHex: 0x9e3e44, flatness: 0.34});
  const stoneMasonryMat = makeTownMat({colorHex: 0xffffff, map: stoneMasonryTex, shadowTintHex: 0x9e92a8, flatness: 0.36});

  const terracottaRoofMat = makeTownMat({colorHex: 0xffffff, map: terracottaRoofTex, shadowTintHex: 0xa44e4a, flatness: 0.32});
  const coralRoofMat = makeTownMat({colorHex: 0xffffff, map: coralRoofTex, shadowTintHex: 0xb25452, flatness: 0.32});
  const woodRoofMat = makeTownMat({colorHex: 0xffffff, map: woodRoofTex, shadowTintHex: 0x8e5c42, flatness: 0.32});
  const mintRoofMat = makeTownMat({colorHex: 0xffffff, map: mintRoofTex, shadowTintHex: 0x3e8878, flatness: 0.32});
  const slateRoofMat = makeTownMat({colorHex: 0xffffff, map: slateRoofTex, shadowTintHex: 0x3b5e94, flatness: 0.32});

  const coralStripeMat = makeTownMat({colorHex: 0xffffff, map: coralStripeTex, shadowTintHex: 0xb87678, flatness: 0.36});
  const mintStripeMat = makeTownMat({colorHex: 0xffffff, map: mintStripeTex, shadowTintHex: 0x6aa89a, flatness: 0.36});
  const redStripeMat = makeTownMat({colorHex: 0xffffff, map: redStripeTex, shadowTintHex: 0xae5252, flatness: 0.36});

  const terracottaMat = makeTownMat({colorHex: 0xe47a5a, shadowTintHex: 0xa44c44, flatness: 0.34});
  const coralMat = makeTownMat({colorHex: 0xef806c, shadowTintHex: 0xb25252, flatness: 0.34});
  const fireRedMat = makeTownMat({colorHex: 0xdf5b48, shadowTintHex: 0x9c3a40, flatness: 0.32});
  const sunnyYellowMat = makeTownMat({colorHex: 0xf8d76c, shadowTintHex: 0xce9c52, flatness: 0.36});
  const mintMat = makeTownMat({colorHex: 0x94d8c0, shadowTintHex: 0x5aa494, flatness: 0.36});
  const sageMat = makeTownMat({colorHex: 0xa8d094, shadowTintHex: 0x689e68, flatness: 0.36});
  const skyBlueMat = makeTownMat({colorHex: 0x84c0ea, shadowTintHex: 0x5886ba, flatness: 0.36});
  const navyDomeMat = makeTownMat({colorHex: 0x506ca6, shadowTintHex: 0x2e4074, flatness: 0.32});
  const pinkMat = makeTownMat({colorHex: 0xf8b9cc, shadowTintHex: 0xc280a0, flatness: 0.36});
  const lilacMat = makeTownMat({colorHex: 0xc4ace6, shadowTintHex: 0x8670b6, flatness: 0.36});
  const woodMat = makeTownMat({colorHex: 0xd09860, shadowTintHex: 0x926242, flatness: 0.34});
  const barkMat = makeTownMat({colorHex: 0xdcccd8, map: barkTex, shadowTintHex: 0x6a5c78, flatness: 0.34});
  const darkWoodMat = makeTownMat({colorHex: 0x8a5c3c, shadowTintHex: 0x56382c, flatness: 0.32});
  const stoneMat = makeTownMat({colorHex: 0xe6d6ba, shadowTintHex: 0xa89ab0, flatness: 0.36});
  const chromeMat = makeTownMat({colorHex: 0xe8eff7, shadowTintHex: 0x8da0be, flatness: 0.28});
  const brassMat = makeTownMat({colorHex: 0xf2c85c, shadowTintHex: 0xb68638, flatness: 0.3});
  const waterMat = makeTownMat({colorHex: 0x70daf0, shadowTintHex: 0x3ea8c4, flatness: 0.44});
  const blueyFoliageTex = trackTex(createBlueyFoliageTex(maxAnisotropy));
  // Authentic Bluey Brisbane tree & hill palette: olive-chartreuse crowns, teal-sage eucalyptus shadows, dreamy periwinkle Jacarandas & dusty coral Poincianas!
  const leafLightMat = makeTownMat({colorHex: 0xb8cf6e, map: blueyFoliageTex, shadowTintHex: 0x5a8c7a, flatness: 0.3});
  const leafMidMat = makeTownMat({colorHex: 0x8cb36c, map: blueyFoliageTex, shadowTintHex: 0x46746c, flatness: 0.28});
  const leafDeepMat = makeTownMat({colorHex: 0x5f8f7e, map: blueyFoliageTex, shadowTintHex: 0x385e64, flatness: 0.28});
  const pineLightMat = makeTownMat({colorHex: 0x6c9c84, map: blueyFoliageTex, shadowTintHex: 0x3a6266, flatness: 0.28});
  const pineDeepMat = makeTownMat({colorHex: 0x4b7b72, map: blueyFoliageTex, shadowTintHex: 0x2d4d5a, flatness: 0.28});
  const jacarandaMat = makeTownMat({colorHex: 0xa792ec, map: blueyFoliageTex, shadowTintHex: 0x6854b0, flatness: 0.3});
  const jacarandaLightMat = makeTownMat({colorHex: 0xc4b4f8, map: blueyFoliageTex, shadowTintHex: 0x7e6cc6, flatness: 0.32});
  const flameCoralMat = makeTownMat({colorHex: 0xdc765c, map: blueyFoliageTex, shadowTintHex: 0x9a4a4c, flatness: 0.3});
  const sakuraMat = makeTownMat({colorHex: 0xdab8f4, map: blueyFoliageTex, shadowTintHex: 0x966ec0, flatness: 0.32});
  const tabebuyaMat = makeTownMat({colorHex: 0xf0be5c, map: blueyFoliageTex, shadowTintHex: 0xc28044, flatness: 0.32});
  const willowMat = makeTownMat({colorHex: 0x94ba76, map: blueyFoliageTex, shadowTintHex: 0x4e7c70, flatness: 0.32, side: THREE.DoubleSide});
  const palmFrondMat = makeTownMat({colorHex: 0x8fb59c, map: blueyFoliageTex, shadowTintHex: 0x4f7872, flatness: 0.3, side: THREE.DoubleSide});
  const cypressMat = makeTownMat({colorHex: 0x528276, map: blueyFoliageTex, shadowTintHex: 0x30545c, flatness: 0.28});
  const birchLeafMat = makeTownMat({colorHex: 0xc4d674, map: blueyFoliageTex, shadowTintHex: 0x6c9268, flatness: 0.32});
  const birchBarkMat = makeTownMat({colorHex: 0xf0eaf4, shadowTintHex: 0xaeb0c8, flatness: 0.36});
  const hillNearMat = makeTownMat({colorHex: 0xb2ce78, map: blueyFoliageTex, shadowTintHex: 0x6a967a, flatness: 0.42, inkRim: 0.0});
  const hillMidMat = makeTownMat({colorHex: 0x8ab4a6, map: blueyFoliageTex, shadowTintHex: 0x5a8494, flatness: 0.48, inkRim: 0.0});
  const hillFarMat = makeTownMat({colorHex: 0x9bc4df, map: blueyFoliageTex, shadowTintHex: 0x709cc0, flatness: 0.58, inkRim: 0.0});

  // Glowing paned windows & streetlamps (sky-reflected by day, warm golden glow at dusk/night!)
  const windowGlowMat = makeTownMat({
    colorHex: 0xffffff,
    map: windowGlassTex,
    shadowTintHex: 0xaec6de,
    flatness: 0.65,
    emissiveBoost: 0.14,
  });
  registerEmissiveLampMat(windowGlowMat, 0.14, 1.15);

  const carGlassMat = makeTownMat({colorHex: 0xc2e8ff, shadowTintHex: 0x6a94be, flatness: 0.42});

  const lampGlowMat = makeTownMat({
    colorHex: 0xfff4c2,
    shadowTintHex: 0xe2c484,
    flatness: 0.85,
    emissiveBoost: 0.28,
  });
  registerEmissiveLampMat(lampGlowMat, 0.28, 1.38);

  const entranceRingMat = makeTownMat({
    colorHex: 0xffe482,
    shadowTintHex: 0xdcb44c,
    flatness: 0.92,
    emissiveBoost: 0.35,
  });
  registerEmissiveLampMat(entranceRingMat, 0.32, 0.95);

  const arch = createTownArchBuilder(
    ctx,
    {
      creamMat,
      woodMat,
      darkWoodMat,
      brassMat,
      terracottaMat,
      leafLightMat,
      pinkMat,
      sunnyYellowMat,
      windowGlowMat,
      lampGlowMat,
      stoneMat: stoneMasonryMat,
    },
    ink,
  );

  const foliage = createTownFoliageBuilder(ctx, arch, {
    barkMat,
    darkWoodMat,
    birchBarkMat,
    leafLightMat,
    leafMidMat,
    leafDeepMat,
    pineLightMat,
    pineDeepMat,
    jacarandaMat,
    jacarandaLightMat,
    flameCoralMat,
    sakuraMat,
    tabebuyaMat,
    willowMat,
    palmFrondMat,
    cypressMat,
    birchLeafMat,
    flowerPinkMat: pinkMat,
    flowerYellowMat: sunnyYellowMat,
    flowerWhiteMat: creamMat,
  });

  // ---- 4. TERRAIN, OCEAN, BEACH COVE & ROLLING HORIZON HILLS ----
  const terrainGroup = new THREE.Group();
  terrainGroup.name = 'town3d_terrain_and_ocean';
  root.add(terrainGroup);

  const oceanDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(212, 64)), oceanMat);
  oceanDisc.rotation.x = -Math.PI / 2;
  oceanDisc.position.y = -0.34;
  terrainGroup.add(oceanDisc);

  const islandMeadow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(96, 72)), meadowMat);
  islandMeadow.name = 'town3d_walkable_ground';
  islandMeadow.rotation.x = -Math.PI / 2;
  islandMeadow.position.y = 0;
  terrainGroup.add(islandMeadow);

  const beachSand = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(25, 48)), sandMat);
  beachSand.rotation.x = -Math.PI / 2;
  beachSand.position.set(37, 0.012, 34);
  terrainGroup.add(beachSand);

  const bayWater = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(22, 48)), oceanMat);
  bayWater.rotation.x = -Math.PI / 2;
  bayWater.position.set(52, 0.018, 45);
  terrainGroup.add(bayWater);

  // Southwest Sunset Harbor sandy shoreline & shimmering turquoise lagoon tucked cleanly underneath the waterfront quay (never flooding South Causeway!)
  const harborSand = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(25, 48)), sandMat);
  harborSand.rotation.x = -Math.PI / 2;
  harborSand.position.set(TOWN3D_HARBOR_MARKET_SPOT.x - 1.5, 0.012, TOWN3D_HARBOR_MARKET_SPOT.z + 1.0);
  terrainGroup.add(harborSand);

  const harborBayWater = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(20, 48)), oceanMat);
  harborBayWater.rotation.x = -Math.PI / 2;
  harborBayWater.position.set(TOWN3D_HARBOR_MARKET_SPOT.x - 4.0, 0.02, TOWN3D_HARBOR_MARKET_SPOT.z + 8.5);
  terrainGroup.add(harborBayWater);

  // Sculpted Multi-Ridge Bluey Rolling Foothills (organic Queensland contours instead of smooth spheres!)
  const createBlueyRollingHillGeo = (seedPhase: number) => {
    const geo = trackGeo(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.52));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ang = Math.atan2(z, x);
      const elevFrac = Math.max(0, Math.min(1, y));
      const contour = evaluateBlueyHillContour(ang, elevFrac, seedPhase);
      const yContour = evaluateBlueyHillContour(ang + 0.65, elevFrac, seedPhase * 1.4);
      pos.setXYZ(i, x * contour, y * (0.86 + 0.22 * yContour), z * contour);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const hillGeo = createBlueyRollingHillGeo(0.4);
  const hillGeoB = createBlueyRollingHillGeo(2.1);
  const hillGeoC = createBlueyRollingHillGeo(4.0);
  const hillGeoPool = [hillGeo, hillGeoB, hillGeoC];

  const hillMatMap = {near: hillNearMat, mid: hillMidMat, far: hillFarMat};
  const crestTreeGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  const crestRand = mulberry32(5512);
  TOWN3D_OUTSKIRTS_HILL_SPECS.forEach(([hx, hz, sx, sy, sz, tier], idx) => {
    const hMat = hillMatMap[tier];
    const hMesh = new THREE.Mesh(hillGeoPool[idx % hillGeoPool.length], hMat);
    hMesh.position.set(hx, -0.45, hz);
    hMesh.scale.set(sx, sy, sz);
    hMesh.rotation.y = idx * 0.72;
    terrainGroup.add(hMesh);
    // Soft painted Bluey distant eucalyptus/bush silhouettes perched along near & mid hill crests!
    if (tier !== 'far') {
      const crestCount = 4 + (idx % 3);
      for (let c = 0; c < crestCount; c++) {
        const u = (c / Math.max(1, crestCount - 1)) * 2 - 1;
        const cx = hx + u * sx * 0.42 + (crestRand() - 0.5) * 4.5;
        const cz = hz + (crestRand() - 0.5) * sz * 0.25;
        const cy = Math.max(2.2, sy * (1 - u * u * 0.34) - 0.35);
        const puff = new THREE.Mesh(crestTreeGeo, tier === 'near' ? leafMidMat : hillMidMat);
        const pr = 2.1 + crestRand() * 1.6;
        puff.position.set(cx, cy, cz);
        puff.scale.set(pr * 1.35, pr * 0.85, pr * 1.15);
        terrainGroup.add(puff);
      }
    }
  });

  // ---- 5. CONTINUOUS UNBROKEN ROAD NETWORK + 4 OUT-OF-TOWN SCENIC HIGHWAYS & BRIDGES ----
  const roadGroup = new THREE.Group();
  roadGroup.name = 'town3d_roads_and_plaza';
  root.add(roadGroup);

  // Proportional UV scaling keeps road stripes crisp on every segment (never stretched, zero Z-fighting!)
  const addRoadStrip = (w: number, d: number, x: number, z: number, rotY = 0, y = 0.026) => {
    const geo = trackGeo(new THREE.PlaneGeometry(w, d));
    const uv = geo.attributes.uv;
    const vTiles = Math.max(1, d / 9.5);
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, uv.getY(i) * vTiles);
    }
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rotY;
    mesh.position.set(x, y, z);
    roadGroup.add(mesh);
    return mesh;
  };

  // Helper: Charming Bluey timber-and-stone Out-of-Town Welcome Archway Gate
  const addHighwayGatewayArch = (
    x: number,
    z: number,
    rotY: number,
    title: string,
    accentHex: string,
    borderHex: string,
  ) => {
    const gate = new THREE.Group();
    gate.name = `town3d_outskirts_gate_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    gate.position.set(x, 0, z);
    gate.rotation.y = rotY;
    roadGroup.add(gate);

    const span = 8.4;
    for (const sx of [-span * 0.5, span * 0.5]) {
      arch.addCastShadow(gate, sx + 0.35, 0.3, 0.85, 0.85, 0.048, 0.65);
      addRoundedBox(gate, 0.92, 1.35, 0.92, 0.08, stoneMasonryMat, sx, 0.68, 0, ink);
      addRoundedBox(gate, 1.06, 0.18, 1.06, 0.04, creamMat, sx, 1.42, 0, ink);
      addCyl(gate, 0.18, 0.22, 3.65, 12, woodMat, sx, 3.25, 0, ink);
      addCone(gate, 0.34, 0.36, 12, terracottaRoofMat, sx, 5.25, 0, ink);
      addSphere(gate, 0.24, lampGlowMat, sx, 4.68, 0.38, ink);
    }
    // Overhead timber beam + proud double-sided painted wooden route signboard crowned with terracotta roof cap!
    addRoundedBox(gate, span + 0.9, 0.34, 0.42, 0.06, woodMat, 0, 4.68, 0, ink);
    const signTex = trackTex(createBuildingSignTexture(title, '#fff8e8', accentHex, borderHex, maxAnisotropy));
    const signMat = makeTownMat({colorHex: 0xffffff, map: signTex, shadowTintHex: 0xc2b8cc, flatness: 0.78});
    addRoundedBox(gate, 5.9, 1.08, 0.26, 0.08, creamMat, 0, 5.38, 0, ink);
    addBox(gate, 5.62, 0.86, 0.04, signMat, 0, 5.38, 0.15, null);
    const backSign = addBox(gate, 5.62, 0.86, 0.04, signMat, 0, 5.38, -0.15, null);
    backSign.rotation.y = Math.PI;
    addRoundedBox(gate, 6.25, 0.18, 0.56, 0.05, terracottaRoofMat, 0, 6.02, 0, ink);
  };

  // Helper: Timber roadside ranch fencing & red-white kilometer bollards lining out-of-town highways
  const addHighwayRoadsideLine = (
    startX: number,
    startZ: number,
    dirX: number,
    dirZ: number,
    length: number,
    roadHalfW: number,
    useStoneParapet = false,
  ) => {
    const perpX = -dirZ;
    const perpZ = dirX;
    const step = 6.0;
    const count = Math.floor(length / step);
    const yaw = Math.atan2(dirX, dirZ);

    for (const side of [-1, 1]) {
      const offset = side * (roadHalfW + 0.55);
      for (let i = 0; i <= count; i++) {
        const dist = i * step;
        const px = startX + dirX * dist + perpX * offset;
        const pz = startZ + dirZ * dist + perpZ * offset;
        if (useStoneParapet) {
          addRoundedBox(roadGroup, 0.44, 0.96, 0.44, 0.05, stoneMasonryMat, px, 0.48, pz, ink);
          addRoundedBox(roadGroup, 0.52, 0.14, 0.52, 0.03, creamMat, px, 1.0, pz, null);
          if (i % 2 === 0) {
            addSphere(roadGroup, 0.22, lampGlowMat, px, 1.24, pz, ink);
          }
        } else {
          addCyl(roadGroup, 0.1, 0.12, 0.92, 10, darkWoodMat, px, 0.46, pz, ink);
          // Alternating red-white storybook km marker top cap
          addCyl(roadGroup, 0.11, 0.11, 0.16, 10, i % 2 === 0 ? coralMat : creamMat, px, 0.88, pz, null);
        }
        if (i < count) {
          const midDist = dist + step * 0.5;
          const mx = startX + dirX * midDist + perpX * offset;
          const mz = startZ + dirZ * midDist + perpZ * offset;
          if (useStoneParapet) {
            const wall = addRoundedBox(roadGroup, 0.28, 0.72, step - 0.36, 0.04, stoneMasonryMat, mx, 0.38, mz, ink);
            wall.rotation.y = yaw;
          } else {
            const railTop = addRoundedBox(roadGroup, 0.09, 0.1, step - 0.14, 0.02, woodMat, mx, 0.68, mz, null);
            railTop.rotation.y = yaw;
            const railLow = addRoundedBox(roadGroup, 0.09, 0.1, step - 0.14, 0.02, woodMat, mx, 0.36, mz, null);
            railLow.rotation.y = yaw;
          }
        }
      }
    }
  };

  // Render every canonical road segment from TOWN3D_ROAD_SEGMENTS (single source of truth!)
  for (const seg of TOWN3D_ROAD_SEGMENTS) {
    addRoadStrip(seg.width, seg.length, seg.x, seg.z, seg.axis === 'x' ? Math.PI / 2 : 0, seg.y);
  }
  // Crisp plain-asphalt intersection aprons at all major T-junctions & 4-way crossings (no stray dashes crossing sideways!)
  for (const apron of TOWN3D_INTERSECTION_APRONS) {
    const apronMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(apron.width, apron.depth)),
      intersectionMat,
    );
    apronMesh.name = `town3d_intersection_${apron.id}`;
    apronMesh.rotation.x = -Math.PI / 2;
    apronMesh.position.set(apron.x, 0.043, apron.z);
    roadGroup.add(apronMesh);
  }

  // Scenic Out-of-Town Gateways, Stone Bridges & Guardrails along all 4 outgoing routes!
  const outskirtsGroup = new THREE.Group();
  outskirtsGroup.name = 'town3d_outskirts_highways';
  roadGroup.add(outskirtsGroup);

  // 1. West Foothills Highway ("JALUR BARAT · BUKIT CEMARA")
  addHighwayGatewayArch(-46, 7.5, Math.PI / 2, 'JALUR BARAT · BUKIT', '#7c4a1d', '#d9843b');
  addHighwayRoadsideLine(-49, 7.5, -1, 0, 66, 3.6, false);

  // 2. East Scenic Stone Bridge & Valley Highway ("JALUR TIMUR · LEMBAH")
  addHighwayGatewayArch(46, 7.5, -Math.PI / 2, 'JALUR TIMUR · LEMBAH', '#285a7c', '#4a92c4');
  addHighwayRoadsideLine(50, 7.5, 1, 0, 30, 3.6, true);
  addHighwayRoadsideLine(82, 7.5, 1, 0, 36, 3.6, false);

  // 3. North Valley Highway ("JALUR UTARA · LEMBAH HIJAU") — roadside guardrail begins cleanly north of the Benteng Gunung turnoff (-43.5)
  addHighwayGatewayArch(10.2, -39, 0, 'JALUR UTARA · LEMBAH', '#2d6844', '#56a66c');
  addHighwayRoadsideLine(10.2, -49, 0, -1, 66, 2.9, false);

  // 4. South Coastal Causeway Bridge over the Ocean ("JEMBATAN PESISIR · SELATAN")
  addHighwayGatewayArch(-1.8, 41, Math.PI, 'JEMBATAN PESISIR', '#1c5f78', '#389eb8');
  addHighwayRoadsideLine(-1.8, 45, 0, 1, 72, 3.1, true);
  // Sculpted stone bridge pilings descending into the turquoise ocean beneath the South Causeway
  for (let bz = 54; bz <= 116; bz += 12) {
    for (const bx of [-5.2, 1.6]) {
      addCyl(outskirtsGroup, 0.56, 0.68, 2.2, 12, stoneMasonryMat, bx, -0.95, bz, ink);
    }
    addRoundedBox(outskirtsGroup, 7.4, 0.34, 12.2, 0.04, woodMat, -1.8, -0.16, bz, null);
  }

  const plazaDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(TOWN3D_PLAZA_RADIUS, 56)), cobbleMat);
  plazaDisc.rotation.x = -Math.PI / 2;
  plazaDisc.position.set(TOWN3D_PLAZA_CENTER.x, 0.056, TOWN3D_PLAZA_CENTER.z);
  roadGroup.add(plazaDisc);
  const plazaRim = addTorus(
    roadGroup,
    TOWN3D_PLAZA_RADIUS,
    0.16,
    12,
    56,
    stoneMasonryMat,
    TOWN3D_PLAZA_CENTER.x,
    0.086,
    TOWN3D_PLAZA_CENTER.z,
    ink,
  );
  plazaRim.rotation.x = Math.PI / 2;

  // Zebra crosswalk stripes placed cleanly at main avenue pedestrian crossings (outside intersections!)
  const crosswalkSpots: Array<[number, number, boolean]> = [
    [-4.8, -14.5, true],
    [4.8, -14.5, true],
    [-1.8, 11.8, false],
    [-10.5, 7.5, true],
    [10.5, 7.5, true],
    [10.2, -18.4, false],
  ];
  for (const [cx, cz, vertical] of crosswalkSpots) {
    for (let s = -2; s <= 2; s++) {
      const sw = vertical ? 2.0 : 0.58;
      const sd = vertical ? 0.58 : 2.0;
      const sx = vertical ? cx : cx + s * 1.04;
      const sz = vertical ? cz + s * 1.04 : cz;
      addBox(roadGroup, sw, 0.018, sd, creamMat, sx, 0.052, sz, null);
    }
  }

  // Centerpiece Town Square Sculpted Fountain at (0, -7.2) with cast shadow & lotus petals
  const fountainGroup = new THREE.Group();
  fountainGroup.name = 'town3d_central_fountain';
  fountainGroup.position.set(0, 0, -7.2);
  roadGroup.add(fountainGroup);
  arch.addCastShadow(fountainGroup, 0.9, 0.75, 2.8, 2.5, 0.068, 0.72);
  addLathe(
    fountainGroup,
    [
      [0, 0],
      [2.18, 0],
      [2.26, 0.48],
      [2.38, 0.58],
      [2.28, 0.72],
      [1.92, 0.72],
      [1.88, 0.25],
      [0, 0.25],
    ],
    22,
    stoneMasonryMat,
    0,
    0.04,
    0,
    ink,
  );
  const fountainWater = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.9, 22)), waterMat);
  fountainWater.rotation.x = -Math.PI / 2;
  fountainWater.position.y = 0.56;
  fountainGroup.add(fountainWater);
  addLathe(
    fountainGroup,
    [
      [0, 0],
      [0.56, 0],
      [0.36, 0.55],
      [0.24, 1.05],
      [1.12, 1.34],
      [1.18, 1.48],
      [0.22, 1.46],
      [0.16, 2.08],
      [0.56, 2.28],
      [0.14, 2.42],
      [0, 2.52],
    ],
    18,
    creamMat,
    0,
    0.26,
    0,
    ink,
  );
  const fountainPlume = addSphere(fountainGroup, 0.28, waterMat, 0, 2.86, 0, null, [0.9, 1.48, 0.9]);
  // Delicate fountain water ripple ring
  const rippleRing = addTorus(fountainGroup, 0.85, 0.04, 6, 20, creamMat, 0, 0.58, 0, null);
  rippleRing.rotation.x = Math.PI / 2;

  // 4 Detailed Slatted Park Benches with Cast Shadows & Flower Planters tucked neatly inside Town Square (r = 5.4 / 6.3, clear of fountain & roads!)
  const benchAngles = [0.42, Math.PI - 0.42, Math.PI + 0.56, -0.56];
  for (let b = 0; b < 4; b++) {
    const ang = benchAngles[b];
    const bx = TOWN3D_PLAZA_CENTER.x + Math.cos(ang) * 5.4;
    const bz = TOWN3D_PLAZA_CENTER.z + Math.sin(ang) * 5.4;
    const bg = new THREE.Group();
    bg.position.set(bx, 0.04, bz);
    bg.rotation.y = -ang - Math.PI / 2;
    arch.addCastShadow(bg, 0.25, 0.18, 1.2, 0.62, 0.02, 0.65);
    // Softly beveled wood slats + curved armrests + rounded iron legs
    addRoundedBox(bg, 1.88, 0.1, 0.28, 0.045, woodMat, 0, 0.48, 0.14, ink);
    addRoundedBox(bg, 1.88, 0.1, 0.28, 0.045, woodMat, 0, 0.48, -0.14, ink);
    addRoundedBox(bg, 1.88, 0.21, 0.09, 0.04, woodMat, 0, 0.72, -0.26, ink);
    addRoundedBox(bg, 1.88, 0.21, 0.09, 0.04, woodMat, 0, 0.96, -0.28, ink);
    for (const lx of [-0.78, 0.78]) {
      addCyl(bg, 0.055, 0.06, 0.48, 10, darkWoodMat, lx, 0.24, 0.14, ink);
      addCyl(bg, 0.055, 0.06, 0.48, 10, darkWoodMat, lx, 0.24, -0.2, ink);
      addRoundedBox(bg, 0.1, 0.09, 0.54, 0.045, darkWoodMat, lx, 0.64, -0.04, ink);
      addSphere(bg, 0.06, darkWoodMat, lx, 0.65, 0.23, null);
    }
    roadGroup.add(bg);
    const planterAng = ang + (b % 2 === 0 ? 0.34 : -0.34);
    const px = TOWN3D_PLAZA_CENTER.x + Math.cos(planterAng) * 6.35;
    const pz = TOWN3D_PLAZA_CENTER.z + Math.sin(planterAng) * 6.35;
    arch.addCastShadow(roadGroup, px + 0.28, pz + 0.22, 0.85, 0.75, 0.055, 0.55);
    addPottedFoliage(roadGroup, px, 0.04, pz, 0.88, terracottaMat, leafLightMat, b % 2 === 0 ? pinkMat : sunnyYellowMat, ink);
  }

  // Charming Wooden Directional Town Signpost tucked inside Town Square SE edge (4.4, 0.3)
  const signpost = new THREE.Group();
  signpost.position.set(4.4, 0.04, 0.3);
  arch.addCastShadow(signpost, 0.35, 0.25, 0.75, 0.5, 0.02, 0.55);
  addCyl(signpost, 0.1, 0.13, 2.75, 12, darkWoodMat, 0, 1.38, 0, ink);
  addSphere(signpost, 0.14, brassMat, 0, 2.82, 0, ink);
  const arrow1 = addRoundedBox(signpost, 1.25, 0.28, 0.09, 0.07, creamMat, 0.48, 2.38, 0, ink);
  arrow1.rotation.y = 0.22;
  const arrow2 = addRoundedBox(signpost, 1.2, 0.28, 0.09, 0.07, sunnyYellowMat, -0.45, 2.02, 0, ink);
  arrow2.rotation.y = -0.35;
  const arrow3 = addRoundedBox(signpost, 1.15, 0.26, 0.09, 0.07, mintMat, 0.42, 1.68, 0, ink);
  arrow3.rotation.y = -0.4;
  roadGroup.add(signpost);

  // Festive Bunting Garlands draped high across the northern Town Square entrance (aligned cleanly to curb lamp posts!)
  const buntingMats = [coralMat, sunnyYellowMat, skyBlueMat, mintMat, pinkMat];
  arch.addBuntingStrand(roadGroup, [-4.3, 3.65, -10.9], [4.3, 3.65, -10.9], 0.75, buntingMats);
  arch.addBuntingStrand(roadGroup, [-4.3, 3.65, -18.1], [4.3, 3.65, -18.1], 0.65, buntingMats);

  // ---- 6. ALL 15 HIGH-DETAIL COMPOSITE LANDMARK BUILDINGS & ANIMATED HEROES ----
  const buildingsGroup = new THREE.Group();
  buildingsGroup.name = 'town3d_landmark_buildings';
  root.add(buildingsGroup);

  let ferrisWheelRotor: THREE.Group | null = null;
  let lighthouseBeacon: THREE.Group | null = null;
  let poolDonutFloat: THREE.Object3D | null = null;
  let beachBoatGroup: THREE.Group | null = null;
  const entranceRings: THREE.Mesh[] = [];

  const addLandmarkSignboard = (
    parent: THREE.Object3D,
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bgHex: string,
    textHex: string,
    borderHex: string,
  ) => {
    const tex = trackTex(createBuildingSignTexture(text, bgHex, textHex, borderHex, maxAnisotropy));
    const mat = makeTownMat({colorHex: 0xffffff, map: tex, shadowTintHex: 0xc2b8cc, flatness: 0.76});
    addRoundedBox(parent, w + 0.24, h + 0.2, 0.18, 0.08, creamMat, x, y, z, ink);
    addBox(parent, w, h, 0.08, mat, x, y, z + 0.09, ink);
    // Tiny brass mounting brackets
    for (const bx of [-w * 0.38, w * 0.38]) {
      addSphere(parent, 0.06, brassMat, x + bx, y + h * 0.48, z + 0.08, null);
    }
  };

  const bushMatPool = [leafLightMat, leafMidMat, leafDeepMat];
  const blossomMatPool = [pinkMat, sunnyYellowMat, jacarandaLightMat, creamMat];
  const bushRand = mulberry32(8023);

  for (const lm of TOWN3D_LANDMARKS) {
    const g = new THREE.Group();
    g.name = `town_landmark_${lm.id}`;
    g.position.set(lm.x, 0, lm.z);
    g.rotation.y = lm.facingYaw;
    buildingsGroup.add(g);

    // Crisp sun-projected Bluey architectural cast shadow that moves & tints with Time of Day!
    arch.addBuildingCastShadow(g, lm.width, lm.depth, 5.2, 0.052);
    // Softly rounded-corner Bing sandstone sidewalk apron with bullnose curb rim
    arch.addRoundedSidewalkApron(g, lm.width + 1.5, lm.depth + 1.5, 0.16, sidewalkMat, 0, 0.08, 0, 0.98);
    // Organic Bluey foundation hedges & flowering corner bushes softening the building-to-ground seam (front entrance kept 100% clear!)
    const hw = lm.width * 0.5;
    const hd = lm.depth * 0.5;
    for (const side of [-1, 1]) {
      const bx = side * (hw + 0.18);
      const bzFront = hd - 0.45;
      const bzBack = -hd + 0.65;
      for (const bz of [bzFront, bzBack]) {
        const bMat = bushMatPool[Math.floor(bushRand() * bushMatPool.length)];
        const bScale = 0.72 + bushRand() * 0.34;
        addSphere(g, 0.52 * bScale, bMat, bx, 0.34 * bScale, bz, null, [1.22, 0.82, 1.1]);
        addSphere(g, 0.38 * bScale, leafLightMat, bx + side * 0.24, 0.28 * bScale, bz + 0.26, null, [1.1, 0.78, 1.05]);
        // Tiny flowering bougainvillea/blossom pops tucked into the greenery
        const flMat = blossomMatPool[Math.floor(bushRand() * blossomMatPool.length)];
        addSphere(g, 0.11, flMat, bx + side * 0.14, 0.56 * bScale, bz + 0.18, null);
        addSphere(g, 0.09, flMat, bx - side * 0.08, 0.48 * bScale, bz - 0.16, null);
      }
    }

    switch (lm.style) {
      case 'halo_home': {
        // Signature soft-curved Bing/story cottage home: rounded plinth, generously curved stucco/clapboard shell (zero boxy pilasters!), rounded veranda, curved arched roof + dormer & chimney!
        arch.addStonePlinth(g, 7.6, 0.52, 5.8, 0, -0.2, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 7.6, 4.1, 5.8, creamWallMat, 0, 2.72, -0.2, {
          cornerRadius: 0.64,
          wallBow: 0.016,
          topTaper: 0.028,
          leanX: 0.008,
        });
        // Softly rounded timber veranda deck + baluster railings + turned posts
        arch.addRoundedSidewalkApron(g, 8.3, 2.1, 0.36, woodMat, 0, 0.34, 2.9, 0.42);
        arch.addVerandaRailing(g, -3.7, -1.25, 0.52, 3.82, creamMat, 6);
        arch.addVerandaRailing(g, 1.25, 3.7, 0.52, 3.82, creamMat, 6);
        for (const px of [-3.7, -1.25, 1.25, 3.7]) {
          addCyl(g, 0.11, 0.14, 2.45, 12, creamMat, px, 1.72, 3.82, ink);
          addCyl(g, 0.18, 0.14, 0.14, 12, creamMat, px, 2.9, 3.82, ink);
        }
        // Softly rounded tiled veranda porch roof
        const porchRoof = arch.addRoundedSidewalkApron(g, 8.7, 2.48, 0.24, terracottaRoofMat, 0, 3.06, 2.95, 0.38);
        porchRoof.rotation.x = 0.24;
        // Curved Bing-style arched tiled roof with curved dormer window & rounded twin-pot chimney
        arch.addGableRoof(g, 0, 4.78, -0.2, 7.6, 5.8, 2.25, terracottaRoofMat, creamWallMat, creamMat, {
          overhang: 0.65,
          chimney: true,
          dormer: true,
          archBulge: 0.30,
        });
        // Detailed arched front door with steps & porch sconce lantern
        arch.addDetailedDoor(g, 0, 0.52, 2.74, 1.42, 1.92, terracottaMat, creamMat, {arched: true, steps: true, lantern: true});
        // 4 detailed shuttered windows with flower boxes on front + side windows!
        for (const wx of [-2.45, 2.45]) {
          arch.addDetailedWindow(g, wx, 1.78, 2.72, 1.22, 1.18, {shutterMat: mintMat, flowerBox: true});
          arch.addDetailedWindow(g, wx, 3.82, 2.72, 1.18, 1.05, {shutterMat: mintMat, flowerBox: false});
        }
        arch.addDetailedWindow(g, -3.82, 2.2, -0.2, 1.25, 1.15, {shutterMat: mintMat, flowerBox: true, rotY: -Math.PI / 2});
        arch.addDetailedWindow(g, 3.82, 2.2, -0.2, 1.25, 1.15, {shutterMat: mintMat, flowerBox: true, rotY: Math.PI / 2});
        // Flanking white picket fences & flower pots
        arch.addPicketFence(g, -5.2, 3.4, -3.9, 3.4, creamMat);
        arch.addPicketFence(g, 3.9, 3.4, 5.2, 3.4, creamMat);
        addPottedFoliage(g, -3.55, 0.14, 4.1, 0.9, terracottaMat, leafLightMat, pinkMat, ink);
        addPottedFoliage(g, 3.55, 0.14, 4.1, 0.9, terracottaMat, leafLightMat, sunnyYellowMat, ink);
        addLandmarkSignboard(g, 'RUMAH HALO', 0, 3.72, 3.72, 3.1, 0.72, '#fff4dc', '#8c4e28', '#e87a3e');
        break;
      }

      case 'unique_houses': {
        // Ancient Oak Storybook Treehouse (multi-puff shaded canopy, rope ladder, veranda railing) + Detailed Tatami Cottage + Ribbed Glass Greenhouse!
        addCyl(g, 0.68, 1.12, 3.7, 12, barkMat, -2.1, 1.88, -0.4, ink);
        // Sculpted root flares
        for (let r = 0; r < 4; r++) {
          const ra = (r / 4) * Math.PI * 2 + 0.4;
          addSphere(g, 0.52, barkMat, -2.1 + Math.cos(ra) * 0.72, 0.25, -0.4 + Math.sin(ra) * 0.72, ink, [1.2, 0.65, 1.2]);
        }
        // Lush scalloped multi-tier oak canopy (organic ruffled foliage umbrellas, NOT round spheres!)
        const oakBase = new THREE.Mesh(foliage.umbrellaWideGeo, leafDeepMat);
        oakBase.position.set(-2.1, 4.58, -0.4);
        oakBase.scale.set(1.52, 1.38, 1.45);
        g.add(oakBase);
        const oakMidL = new THREE.Mesh(foliage.umbrellaMidGeo, leafMidMat);
        oakMidL.position.set(-3.35, 4.92, 0.28);
        oakMidL.rotation.y = 0.85;
        oakMidL.scale.set(1.22, 1.18, 1.16);
        g.add(oakMidL);
        const oakMidR = new THREE.Mesh(foliage.umbrellaMidGeo, leafLightMat);
        oakMidR.position.set(-0.85, 5.08, -0.75);
        oakMidR.rotation.y = 2.1;
        oakMidR.scale.set(1.16, 1.14, 1.12);
        g.add(oakMidR);
        const oakCrown = new THREE.Mesh(foliage.umbrellaTopGeo, leafLightMat);
        oakCrown.position.set(-2.1, 5.88, -0.32);
        oakCrown.rotation.y = 1.4;
        oakCrown.scale.set(1.38, 1.24, 1.32);
        g.add(oakCrown);
        // Softly curved treehouse wooden cabin perched in branches + curved shingle roof
        arch.addStorybookBuildingBody(g, 2.75, 1.85, 2.35, woodMat, -2.1, 3.52, 0.42, {
          cornerRadius: 0.32,
          wallBow: 0.015,
          topTaper: 0.02,
        });
        arch.addGableRoof(g, -2.1, 4.42, 0.42, 2.8, 2.4, 1.05, woodRoofMat, woodMat, creamMat, {overhang: 0.3, archBulge: 0.32});
        arch.addDetailedWindow(g, -2.1, 3.56, 1.6, 0.82, 0.78, {frameMat: creamMat, shutterMat: coralMat});
        // Rope ladder rungs descending from treehouse
        for (const lx of [-2.45, -1.75]) {
          addCyl(g, 0.03, 0.03, 2.55, 6, darkWoodMat, lx, 1.38, 1.65, null);
        }
        for (let ry = 0.45; ry <= 2.35; ry += 0.42) {
          addRoundedBox(g, 0.78, 0.07, 0.09, 0.03, woodMat, -2.1, ry, 1.65, ink);
        }
        // Softly curved Tatami Cottage on the right
        arch.addStonePlinth(g, 3.4, 0.38, 3.2, 2.0, -0.7, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 3.4, 2.3, 3.2, creamWallMat, 2.0, 1.68, -0.7, {
          cornerRadius: 0.42,
          wallBow: 0.016,
          topTaper: 0.03,
        });
        arch.addGableRoof(g, 2.0, 2.82, -0.7, 3.4, 3.2, 1.45, sageMat, creamWallMat, woodMat, {overhang: 0.45, chimney: true, archBulge: 0.30});
        arch.addDetailedDoor(g, 2.0, 0.52, 0.92, 0.96, 1.5, woodMat, darkWoodMat, {arched: false, steps: true, lantern: true});
        arch.addDetailedWindow(g, 3.72, 1.75, -0.7, 1.05, 0.95, {shutterMat: sageMat, flowerBox: true, rotY: Math.PI / 2});
        // Ribbed domed glass greenhouse conservatory on front-right
        addSphere(g, 1.48, carGlassMat, 2.2, 0.2, 1.95, ink, [1.18, 0.88, 0.92]);
        for (let rib = 0; rib < 3; rib++) {
          const r = addTorus(g, 1.48, 0.055, 6, 20, creamMat, 2.2, 0.2, 1.95, null);
          r.rotation.y = (rib / 3) * Math.PI;
          r.scale.set(1.18, 0.88, 0.92);
        }
        addLandmarkSignboard(g, 'RUMAH UNIK', 0, 2.15, 3.25, 3.0, 0.68, '#fff7e4', '#7a5228', '#c98842');
        break;
      }

      case 'school': {
        // Sunny Yellow Bing-Style Curved Schoolhouse: rounded stone plinth, gently curved yellow walls (no sharp corner pilasters!), curved coral tiled roof, rounded clock tower cupola!
        arch.addStonePlinth(g, 9.0, 0.56, 5.8, 0, -0.2, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 9.0, 4.0, 5.8, yellowWallMat, 0, 2.7, -0.2, {
          cornerRadius: 0.68,
          wallBow: 0.016,
          topTaper: 0.026,
          leanX: -0.006,
        });
        arch.addGableRoof(g, 0, 4.72, -0.2, 9.0, 5.8, 2.15, coralRoofMat, yellowWallMat, creamMat, {overhang: 0.65, archBulge: 0.30});
        // Softly rounded Clock Bell-Tower Cupola with smooth conical dome spire
        arch.addStorybookBuildingBody(g, 2.35, 2.45, 2.35, creamWallMat, 0, 6.55, 0.25, {
          cornerRadius: 0.38,
          wallBow: 0.012,
          topTaper: 0.025,
        });
        arch.addRoundedSidewalkApron(g, 2.68, 2.68, 0.2, creamMat, 0, 7.82, 0.25, 0.42);
        addCone(g, 1.72, 2.1, 16, coralRoofMat, 0, 8.92, 0.25, ink);
        addCyl(g, 0.04, 0.04, 0.7, 8, brassMat, 0, 10.25, 0.25, null);
        addSphere(g, 0.16, brassMat, 0, 10.6, 0.25, ink);
        // Clock dial with brass bezel & hands
        const clockFace = addCyl(g, 0.72, 0.72, 0.14, 20, creamMat, 0, 6.72, 1.44, ink);
        clockFace.rotation.x = Math.PI / 2;
        addTorus(g, 0.74, 0.09, 8, 22, brassMat, 0, 6.72, 1.48, null);
        addRoundedBox(g, 0.07, 0.44, 0.06, 0.02, darkWoodMat, 0, 6.88, 1.54, null);
        addRoundedBox(g, 0.34, 0.07, 0.06, 0.02, darkWoodMat, 0.14, 6.72, 1.54, null);
        // Grand arched school entrance + classroom windows with sky-blue shutters & flower boxes
        arch.addDetailedDoor(g, 0, 0.56, 2.74, 1.85, 2.2, woodMat, creamMat, {arched: true, steps: true, lantern: true});
        for (const wx of [-3.05, 3.05]) {
          arch.addDetailedWindow(g, wx, 2.42, 2.72, 1.55, 1.45, {shutterMat: skyBlueMat, flowerBox: true});
        }
        arch.addDetailedWindow(g, -4.52, 2.42, -0.2, 1.45, 1.35, {shutterMat: skyBlueMat, rotY: -Math.PI / 2});
        arch.addDetailedWindow(g, 4.52, 2.42, -0.2, 1.45, 1.35, {shutterMat: skyBlueMat, rotY: Math.PI / 2});
        addPottedFoliage(g, -2.05, 0.14, 3.45, 0.85, terracottaMat, leafLightMat, sunnyYellowMat, ink);
        addPottedFoliage(g, 2.05, 0.14, 3.45, 0.85, terracottaMat, leafLightMat, sunnyYellowMat, ink);
        addLandmarkSignboard(g, 'SEKOLAH CERIA', 0, 4.12, 2.95, 3.6, 0.76, '#fff8e2', '#7a5018', '#d89b2b');
        break;
      }

      case 'hospital': {
        // Mint-Teal & Cream Clinic: rounded plinth, curved cream stucco shell, curved mint-tiled roof + cupola, rounded cross pediment, columned portico!
        arch.addStonePlinth(g, 8.4, 0.54, 5.8, 0, -0.2, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 8.4, 4.35, 5.8, creamWallMat, 0, 2.82, -0.2, {
          cornerRadius: 0.66,
          wallBow: 0.015,
          topTaper: 0.024,
        });
        arch.addRoundedSidewalkApron(g, 8.75, 6.15, 0.24, creamMat, 0, 5.02, -0.2, 0.72);
        arch.addGableRoof(g, 0, 5.12, -0.2, 8.4, 5.8, 2.05, mintRoofMat, creamWallMat, creamMat, {
          overhang: 0.56,
          archBulge: 0.28,
        });
        // Decorative ridge cupola lantern + brass finial
        addCyl(g, 0.48, 0.54, 0.72, 12, creamMat, 0, 7.36, -0.2, ink);
        addCone(g, 0.72, 0.72, 14, mintRoofMat, 0, 8.05, -0.2, ink);
        addSphere(g, 0.14, brassMat, 0, 8.48, -0.2, ink);
        // Ornate rounded cross pediment badge standing proud on front eaves (staggered depths prevent crossing Z-fight!)
        addRoundedBox(g, 1.95, 1.85, 0.34, 0.32, creamMat, 0, 6.28, 2.68, ink);
        addRoundedBox(g, 0.44, 1.18, 0.18, 0.08, coralMat, 0, 6.28, 2.87, ink);
        addRoundedBox(g, 1.18, 0.44, 0.14, 0.08, coralMat, 0, 6.28, 2.85, ink);
        // Columned portico with curved mint mini-canopy over arched glass hospital doors
        arch.addRoundedSidewalkApron(g, 3.6, 1.95, 0.24, creamMat, 0, 2.94, 3.35, 0.36);
        arch.addGableRoof(g, 0, 3.06, 3.35, 3.6, 1.95, 0.76, mintRoofMat, creamMat, creamMat, {overhang: 0.22, archBulge: 0.32});
        for (const px of [-1.52, 1.52]) {
          addCyl(g, 0.13, 0.15, 2.7, 12, creamMat, px, 1.54, 4.05, ink);
          addCyl(g, 0.2, 0.22, 0.22, 12, stoneMasonryMat, px, 0.26, 4.05, ink);
        }
        arch.addDetailedDoor(g, 0, 0.54, 2.74, 2.0, 2.15, skyBlueMat, creamMat, {arched: true, steps: true, lantern: true});
        for (const wx of [-2.85, 2.85]) {
          arch.addDetailedWindow(g, wx, 2.05, 2.72, 1.38, 1.2, {shutterMat: mintMat, flowerBox: true});
          arch.addDetailedWindow(g, wx, 3.85, 2.72, 1.38, 1.1, {shutterMat: mintMat});
        }
        arch.addDetailedWindow(g, -4.22, 2.4, -0.2, 1.45, 1.25, {shutterMat: mintMat, rotY: -Math.PI / 2});
        arch.addDetailedWindow(g, 4.22, 2.4, -0.2, 1.45, 1.25, {shutterMat: mintMat, rotY: Math.PI / 2});
        addLandmarkSignboard(g, 'RS & KLINIK', 0, 4.56, 3.08, 3.25, 0.72, '#eefcf8', '#2a6c5e', '#4b9e8a');
        break;
      }

      case 'police_station': {
        // Sky-Blue Police Hall & Classic Train Station: rounded plinth, curved blue walls, vaulted ribbed slate train-station barrel roof, station clock arch & glowing blue dome beacon!
        arch.addStonePlinth(g, 8.2, 0.54, 5.6, 0, -0.2, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 8.2, 4.0, 5.6, blueWallMat, 0, 2.68, -0.2, {
          cornerRadius: 0.64,
          wallBow: 0.015,
          topTaper: 0.024,
        });
        arch.addRoundedSidewalkApron(g, 8.65, 6.05, 0.3, creamMat, 0, 4.78, -0.2, 0.68);
        // Sculpted curved barrel-vault station roof with arched cream structural ribs
        const vaultRoof = addCyl(g, 2.95, 2.95, 8.55, 18, slateRoofMat, 0, 4.86, -0.2, ink);
        vaultRoof.rotation.z = Math.PI / 2;
        vaultRoof.scale.set(0.56, 1, 1);
        for (const rx of [-3.6, -1.2, 1.2, 3.6]) {
          const rib = addTorus(g, 2.98, 0.085, 6, 20, creamMat, rx, 4.86, -0.2, null);
          rib.rotation.y = Math.PI / 2;
          rib.scale.set(1, 0.56, 1);
        }
        // Curved clock & badge gable pediment with glowing beacon dome
        const clockCrown = addCyl(g, 1.55, 1.55, 0.44, 18, blueWallMat, 0, 5.45, 2.52, ink);
        clockCrown.rotation.x = Math.PI / 2;
        const clockRim = addTorus(g, 1.56, 0.09, 8, 22, creamMat, 0, 5.45, 2.7, null);
        clockRim.scale.set(1, 1, 0.6);
        const stClock = addCyl(g, 0.62, 0.62, 0.14, 18, creamMat, 0, 5.68, 2.75, ink);
        stClock.rotation.x = Math.PI / 2;
        addTorus(g, 0.64, 0.075, 8, 20, brassMat, 0, 5.68, 2.8, null);
        addRoundedBox(g, 0.08, 0.36, 0.05, 0.02, darkWoodMat, 0, 5.8, 2.84, null);
        addRoundedBox(g, 0.28, 0.07, 0.05, 0.02, darkWoodMat, 0.12, 5.68, 2.84, null);
        addSphere(g, 0.4, lampGlowMat, 0, 7.22, 2.52, ink);
        arch.addDetailedDoor(g, 0, 0.54, 2.64, 1.9, 2.15, navyDomeMat, creamMat, {arched: true, steps: true, lantern: true});
        for (const wx of [-2.75, 2.75]) {
          arch.addDetailedWindow(g, wx, 2.38, 2.62, 1.38, 1.32, {shutterMat: creamMat, flowerBox: true});
        }
        arch.addDetailedWindow(g, -4.12, 2.38, -0.2, 1.4, 1.3, {shutterMat: creamMat, rotY: -Math.PI / 2});
        arch.addDetailedWindow(g, 4.12, 2.38, -0.2, 1.4, 1.3, {shutterMat: creamMat, rotY: Math.PI / 2});
        addLandmarkSignboard(g, 'POLISI & STASIUN', 0, 3.92, 2.95, 3.7, 0.72, '#eef5ff', '#274d7a', '#4e84c4');
        break;
      }

      case 'bakery_market': {
        // Pink & Mint Sweet Bakery + Night Market: curved pastel stucco shell, rounded striped awning, hanging glowing lanterns, outdoor bistro cafe tables, curved tiled roof with dormer!
        arch.addStonePlinth(g, 8.4, 0.78, 5.6, 0, -0.2, mintMat);
        arch.addStorybookBuildingBody(g, 8.4, 3.35, 5.6, pinkWallMat, 0, 2.6, -0.2, {
          cornerRadius: 0.64,
          wallBow: 0.016,
          topTaper: 0.026,
          leanX: 0.008,
        });
        arch.addGableRoof(g, 0, 4.28, -0.2, 8.4, 5.6, 1.9, coralRoofMat, pinkWallMat, creamMat, {overhang: 0.58, dormer: true, archBulge: 0.32});
        // Softly rounded striped café awning with hanging golden market lanterns
        const awning = arch.addRoundedSidewalkApron(g, 8.5, 1.68, 0.2, coralStripeMat, 0, 2.95, 3.32, 0.32);
        awning.rotation.x = 0.28;
        for (let lx = -3.4; lx <= 3.41; lx += 1.7) {
          addCyl(g, 0.025, 0.025, 0.32, 6, darkWoodMat, lx, 2.62, 3.95, null);
          addSphere(g, 0.26, lampGlowMat, lx, 2.36, 3.95, ink, [1.0, 1.22, 1.0]);
        }
        arch.addDetailedDoor(g, 0, 0.52, 2.64, 1.62, 2.05, coralMat, creamMat, {arched: true, steps: true, lantern: true});
        for (const wx of [-2.75, 2.75]) {
          arch.addDetailedWindow(g, wx, 1.85, 2.64, 1.75, 1.28, {shutterMat: mintMat, flowerBox: true});
        }
        // Two adorable sidewalk café bistro tables beside entrance
        for (const tx of [-3.05, 3.05]) {
          addCyl(g, 0.52, 0.52, 0.08, 16, creamMat, tx, 0.85, 3.65, ink);
          addCyl(g, 0.08, 0.12, 0.72, 10, darkWoodMat, tx, 0.48, 3.65, ink);
          addSphere(g, 0.14, pinkMat, tx, 0.96, 3.65, ink, [1.1, 0.75, 1.1]); // cute cake dome
        }
        addLandmarkSignboard(g, 'KAFE & PASAR MALAM', 0, 3.68, 3.15, 4.1, 0.72, '#fff4e6', '#9a4430', '#e37b63');
        break;
      }

      case 'city_bus_stop': {
        // Sculpted Curved Glass-and-Timber Bus Shelter with slatted bench, route map frame & lollipop stop sign
        const canopy = addCyl(g, 1.05, 1.05, 4.0, 18, skyBlueMat, 0, 2.72, 0, ink);
        canopy.rotation.z = Math.PI / 2;
        canopy.scale.set(0.36, 1, 1);
        addRoundedBox(g, 3.7, 2.35, 0.16, 0.12, creamWallMat, 0, 1.38, -0.78, ink);
        arch.addDetailedWindow(g, 0, 1.58, -0.74, 2.85, 1.22, {frameMat: woodMat});
        for (const px of [-1.68, 1.68]) {
          addCyl(g, 0.09, 0.11, 2.55, 10, darkWoodMat, px, 1.34, 0.72, ink);
          addCyl(g, 0.16, 0.18, 0.18, 10, stoneMasonryMat, px, 0.22, 0.72, ink);
        }
        addRoundedBox(g, 2.65, 0.12, 0.58, 0.06, woodMat, 0, 0.58, -0.22, ink);
        addCyl(g, 0.075, 0.09, 3.05, 10, coralMat, 2.15, 1.56, 0.52, ink);
        addSphere(g, 0.36, sunnyYellowMat, 2.15, 3.08, 0.52, ink, [1.0, 1.0, 0.34]);
        addLandmarkSignboard(g, 'HALTE KOTA', 0, 3.22, 0.75, 2.6, 0.56, '#eef6ff', '#2c5480', '#5c85b8');
        break;
      }

      case 'cinema_mall': {
        // Retro Art Deco Cinema Marquee with curved stucco shell, curved tiled roof, rounded Art Deco crown arch, glowing marquee bulbs & poster lightboxes!
        arch.addStonePlinth(g, 9.6, 0.54, 6.0, 0, -0.2, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 9.6, 4.35, 6.0, creamWallMat, 0, 2.82, -0.2, {
          cornerRadius: 0.68,
          wallBow: 0.015,
          topTaper: 0.024,
        });
        arch.addRoundedSidewalkApron(g, 9.85, 6.25, 0.26, creamMat, 0, 5.02, -0.2, 0.72);
        arch.addGableRoof(g, 0, 5.14, -0.2, 9.6, 6.0, 2.0, coralRoofMat, creamWallMat, creamMat, {
          overhang: 0.56,
          archBulge: 0.28,
        });
        // Stepped Art Deco curved golden crown medallion above entrance
        const decoArch = addCyl(g, 2.1, 2.1, 0.42, 22, sunnyYellowMat, 0, 5.35, 2.78, ink);
        decoArch.rotation.x = Math.PI / 2;
        decoArch.scale.set(1.15, 0.68, 1);
        addSphere(g, 0.34, coralMat, 0, 6.82, 2.78, ink);
        // Retro softly rounded cinema marquee canopy + row of glowing marquee bulbs
        arch.addRoundedSidewalkApron(g, 4.5, 1.98, 0.68, sunnyYellowMat, -2.1, 3.02, 3.45, 0.42);
        for (let bx = -4.0; bx <= -0.2; bx += 0.62) {
          addSphere(g, 0.1, lampGlowMat, bx, 2.76, 4.44, null);
          addSphere(g, 0.1, lampGlowMat, bx, 3.26, 4.44, null);
        }
        arch.addDetailedDoor(g, -2.1, 0.54, 2.84, 2.0, 2.15, coralMat, creamMat, {arched: true, steps: true, lantern: false});
        // Illuminated movie poster lightboxes framing cinema entry
        for (const px of [-3.82, -0.38]) {
          addRoundedBox(g, 0.86, 1.28, 0.14, 0.06, brassMat, px, 1.72, 2.84, ink);
          addRoundedBox(g, 0.72, 1.12, 0.08, 0.04, px < -2 ? skyBlueMat : pinkMat, px, 1.72, 2.91, null);
        }
        // Softly rounded market awning on right half + wooden fruit display crates!
        const mktAwning = arch.addRoundedSidewalkApron(g, 4.35, 1.58, 0.18, mintStripeMat, 2.35, 2.86, 3.38, 0.28);
        mktAwning.rotation.x = 0.28;
        arch.addDetailedWindow(g, 2.35, 1.85, 2.84, 3.1, 1.48, {frameMat: woodMat});
        for (let ci = 0; ci < 3; ci++) {
          const cx = 1.15 + ci * 1.15;
          addRoundedBox(g, 0.88, 0.52, 0.68, 0.08, woodMat, cx, 0.42, 3.45, ink);
          const fruitMat = ci === 0 ? coralMat : ci === 1 ? sunnyYellowMat : leafLightMat;
          for (let fx = -0.22; fx <= 0.23; fx += 0.22) {
            addSphere(g, 0.12, fruitMat, cx + fx, 0.72, 3.45, null);
          }
        }
        arch.addDetailedWindow(g, -4.82, 2.4, -0.2, 1.4, 1.3, {shutterMat: coralMat, rotY: -Math.PI / 2});
        arch.addDetailedWindow(g, 4.82, 2.4, -0.2, 1.4, 1.3, {shutterMat: mintMat, rotY: Math.PI / 2});
        addLandmarkSignboard(g, 'PASAR & BIOSKOP', 0, 4.2, 3.08, 4.2, 0.78, '#fff5dc', '#7d3f2b', '#4ca67a');
        break;
      }

      case 'fire_station': {
        // Brick-textured Red Firehouse: curved shell, curved shingled gable roof + rounded lookout hose tower with smooth conical spire & brass bell!
        arch.addStonePlinth(g, 8.4, 0.52, 6.2, 0, -0.2, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 8.4, 4.3, 6.2, fireWallMat, 0, 2.76, -0.2, {
          cornerRadius: 0.64,
          wallBow: 0.015,
          topTaper: 0.025,
        });
        arch.addRoundedSidewalkApron(g, 8.75, 6.55, 0.28, creamMat, 0, 4.98, -0.2, 0.7);
        // Curved shingled gable roof over the main firehouse hall beside the lookout tower
        arch.addGableRoof(g, -0.75, 5.1, -0.2, 6.8, 6.2, 1.85, woodRoofMat, fireWallMat, creamMat, {
          overhang: 0.52,
          dormer: true,
          archBulge: 0.28,
        });
        // Softly rounded Lookout Hose & Bell Tower
        arch.addStorybookBuildingBody(g, 2.4, 3.55, 2.4, fireWallMat, 2.8, 6.72, -0.8, {
          cornerRadius: 0.38,
          wallBow: 0.012,
          topTaper: 0.026,
        });
        arch.addRoundedSidewalkApron(g, 2.72, 2.72, 0.22, creamMat, 2.8, 8.55, -0.8, 0.44);
        addCone(g, 1.72, 1.92, 16, woodRoofMat, 2.8, 9.56, -0.8, ink);
        addSphere(g, 0.18, brassMat, 2.8, 10.62, -0.8, ink);
        addLathe(g, [[0, 0], [0.38, 0.05], [0.24, 0.34], [0.16, 0.56], [0, 0.64]], 14, brassMat, 2.8, 6.9, 0.52, ink);
        arch.addDetailedWindow(g, 2.8, 6.85, 0.42, 0.95, 1.15, {frameMat: creamMat});
        arch.addDetailedWindow(g, -4.22, 2.45, -0.2, 1.4, 1.3, {shutterMat: creamMat, rotY: -Math.PI / 2});
        // Twin arched garage bays with glowing emergency beacon orbs
        for (const bx of [-2.05, 2.05]) {
          addArchFrame(g, 2.7, 1.78, 0.24, 0.36, creamMat, bx, 0.14, 2.95, ink);
          addRoundedBox(g, 2.55, 2.55, 0.12, 0.16, sunnyYellowMat, bx, 1.48, 2.84, ink);
          // Garage bay horizontal door panel ribs
          for (const py of [0.85, 1.45, 2.05]) {
            addRoundedBox(g, 2.3, 0.1, 0.06, 0.03, creamMat, bx, py, 2.92, null);
          }
          addSphere(g, 0.2, lampGlowMat, bx, 3.35, 3.02, ink);
        }
        addLandmarkSignboard(g, 'POS PEMADAM', 0, 4.18, 3.14, 3.45, 0.74, '#fff4e8', '#992c1e', '#d9543e');
        break;
      }

      case 'carnival_park': {
        // Giant Animated Pastel Ferris Wheel with 8 Canopied Gondolas + Striped Circus Ticket Tent & Bunting!
        const wheelCenterY = 7.45;
        const wheelR = 5.45;
        for (const side of [-1, 1]) {
          const legA = addCyl(g, 0.2, 0.28, 7.9, 10, mintMat, side * 1.45, 3.88, -1.6, ink);
          legA.rotation.z = side * 0.28;
          const legB = addCyl(g, 0.2, 0.28, 7.9, 10, mintMat, side * 1.45, 3.88, -0.2, ink);
          legB.rotation.z = side * 0.28;
        }
        const rotor = new THREE.Group();
        rotor.position.set(0, wheelCenterY, -0.9);
        g.add(rotor);
        ferrisWheelRotor = rotor;
        addTorus(rotor, wheelR, 0.22, 8, 28, coralMat, 0, 0, 0, ink);
        addTorus(rotor, wheelR * 0.62, 0.14, 8, 22, sunnyYellowMat, 0, 0, 0, ink);
        const hub = addCyl(rotor, 0.78, 0.78, 0.78, 16, sunnyYellowMat, 0, 0, 0, ink);
        hub.rotation.x = Math.PI / 2;
        addSphere(rotor, 0.44, lampGlowMat, 0, 0, 0.42, ink);
        const cabMats = [pinkMat, skyBlueMat, sunnyYellowMat, mintMat, coralMat, lilacMat];
        for (let c = 0; c < 8; c++) {
          const a = (c / 8) * Math.PI * 2;
          const spoke = addCyl(rotor, 0.065, 0.065, wheelR * 2, 6, creamMat, 0, 0, 0, null);
          spoke.rotation.z = a;
          const cx = Math.cos(a) * wheelR;
          const cy = Math.sin(a) * wheelR;
          addRoundedBox(rotor, 0.96, 0.85, 0.96, 0.22, cabMats[c % cabMats.length], cx, cy, 0, ink);
          addCone(rotor, 0.68, 0.38, 8, creamMat, cx, cy + 0.6, 0, ink);
        }
        // Striped Circus Ticket Tent + Flag Spire
        addCyl(g, 2.15, 2.28, 2.15, 14, creamWallMat, 3.15, 1.18, 2.0, ink);
        addCone(g, 2.65, 1.95, 14, redStripeMat, 3.15, 3.15, 2.0, ink);
        addCyl(g, 0.04, 0.04, 0.9, 6, brassMat, 3.15, 4.42, 2.0, null);
        addRoundedBox(g, 0.55, 0.26, 0.04, 0.02, sunnyYellowMat, 3.45, 4.7, 2.0, null);
        addLandmarkSignboard(g, 'TAMAN KARNAVAL', 0, 2.52, 3.55, 3.85, 0.72, '#fff7de', '#7c4e18', '#6ea84f');
        break;
      }

      case 'library': {
        // Warm Timber & Sage Storybook Library: rounded plinth, curved sage walls, curved wood-shingled roof with chimney & dormer!
        arch.addStonePlinth(g, 7.6, 0.52, 5.4, 0, -0.2, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 7.6, 3.85, 5.4, sageWallMat, 0, 2.56, -0.2, {
          cornerRadius: 0.62,
          wallBow: 0.016,
          topTaper: 0.028,
          leanX: -0.008,
        });
        arch.addGableRoof(g, 0, 4.48, -0.2, 7.6, 5.4, 2.15, woodRoofMat, sageWallMat, creamMat, {
          overhang: 0.6,
          chimney: true,
          dormer: true,
          archBulge: 0.32,
        });
        arch.addDetailedDoor(g, 0, 0.52, 2.54, 1.85, 2.15, woodMat, creamMat, {arched: true, steps: true, lantern: true});
        for (const wx of [-2.55, 2.55]) {
          arch.addDetailedWindow(g, wx, 2.25, 2.52, 1.25, 1.48, {shutterMat: woodMat, flowerBox: true});
        }
        arch.addDetailedWindow(g, -3.82, 2.25, -0.2, 1.35, 1.35, {shutterMat: woodMat, rotY: -Math.PI / 2});
        arch.addDetailedWindow(g, 3.82, 2.25, -0.2, 1.35, 1.35, {shutterMat: woodMat, rotY: Math.PI / 2});
        addPottedFoliage(g, -2.6, 0.14, 3.18, 0.85, terracottaMat, leafLightMat, pinkMat, ink);
        addPottedFoliage(g, 2.6, 0.14, 3.18, 0.85, terracottaMat, leafLightMat, sunnyYellowMat, ink);
        addLandmarkSignboard(g, 'PERPUSTAKAAN', 0, 3.92, 2.82, 3.55, 0.72, '#fff6e4', '#6d4422', '#c98842');
        break;
      }

      case 'gym_pavilion': {
        // Curved Vaulted Sports Pavilion: rounded plinth, curved mint walls, ribbed curved coral roof!
        arch.addStonePlinth(g, 7.4, 0.48, 5.2, 0, -0.2, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 7.4, 3.35, 5.2, mintMat, 0, 2.28, -0.2, {
          cornerRadius: 0.62,
          wallBow: 0.015,
          topTaper: 0.022,
        });
        const archRoof = addCyl(g, 2.85, 2.85, 7.8, 22, coralRoofMat, 0, 3.92, -0.2, ink);
        archRoof.rotation.z = Math.PI / 2;
        archRoof.scale.set(0.54, 1, 1);
        for (const rx of [-2.4, 0, 2.4]) {
          const rib = addTorus(g, 2.88, 0.09, 8, 22, creamMat, rx, 3.92, -0.2, null);
          rib.rotation.y = Math.PI / 2;
          rib.scale.set(1, 0.54, 1);
        }
        arch.addDetailedDoor(g, 0, 0.48, 2.44, 1.85, 2.05, skyBlueMat, creamMat, {arched: true, steps: true, lantern: true});
        for (const wx of [-2.4, 2.4]) {
          arch.addDetailedWindow(g, wx, 2.35, 2.44, 1.38, 1.18, {shutterMat: coralMat});
        }
        addLandmarkSignboard(g, 'RUANG GYM', 0, 3.58, 2.66, 3.05, 0.68, '#eefaf7', '#265c54', '#4f9086');
        break;
      }

      case 'pool_club': {
        // Sparkling Turquoise Pool Club: softly rounded stone tiled deck, bobbing donut float, curved cabana, lounge chair & palm tree!
        arch.addRoundedSidewalkApron(g, 8.8, 6.4, 0.48, stoneMasonryMat, 0, 0.24, 0, 0.95);
        const poolWater = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.4, 4.1)), waterMat);
        poolWater.rotation.x = -Math.PI / 2;
        poolWater.position.set(0, 0.5, 0.2);
        g.add(poolWater);
        const donut = addTorus(g, 0.62, 0.24, 10, 20, pinkMat, 0.8, 0.58, 0.4, ink);
        donut.rotation.x = Math.PI / 2;
        poolDonutFloat = donut;
        // Cute pastel beach ball beside donut
        addSphere(g, 0.28, sunnyYellowMat, -1.2, 0.66, 0.8, ink);
        // Curved striped poolside cabana hut + palm tree
        arch.addStorybookBuildingBody(g, 3.2, 2.25, 1.95, blueWallMat, -2.2, 1.48, -2.0, {
          cornerRadius: 0.36,
          wallBow: 0.014,
          topTaper: 0.025,
        });
        addCone(g, 2.18, 1.34, 14, coralStripeMat, -2.2, 3.2, -2.0, ink);
        // Poolside lounge chair + striped umbrella
        addRoundedBox(g, 0.85, 0.16, 1.75, 0.07, creamMat, 2.4, 0.62, -1.8, ink);
        addCyl(g, 0.06, 0.06, 2.2, 10, woodMat, 3.25, 1.55, -2.0, ink);
        addCone(g, 1.28, 0.56, 14, mintStripeMat, 3.25, 2.75, -2.0, ink);
        arch.addPalmTree(g, -4.4, -2.6, 4.6, -0.9, -0.5, barkMat, leafLightMat, darkWoodMat);
        addLandmarkSignboard(g, 'KOLAM RENANG', 0, 2.72, 2.85, 3.55, 0.7, '#edf9ff', '#1e5b82', '#4593c7');
        break;
      }

      case 'wisata_museum': {
        // Starry Domed Planetarium (with brass meridian arch) + Curved Sandstone Dino Museum with Soft Domed Terracotta Pavilion Roof!
        addCyl(g, 2.65, 2.82, 2.65, 24, creamWallMat, -2.2, 1.45, -0.3, ink);
        addSphere(g, 2.74, navyDomeMat, -2.2, 2.72, -0.3, ink, [1.0, 0.84, 1.0]);
        addTorus(g, 2.72, 0.14, 8, 24, brassMat, -2.2, 2.72, -0.3, null).rotation.x = Math.PI / 2;
        const domeArc = addTorus(g, 2.76, 0.08, 6, 20, brassMat, -2.2, 2.72, -0.3, null);
        domeArc.scale.set(1, 0.84, 1);
        // Curved Sandstone Dino Museum pavilion with rounded dome-tiled roof
        arch.addStonePlinth(g, 4.4, 0.45, 4.4, 2.2, -0.2, stoneMasonryMat);
        arch.addStorybookBuildingBody(g, 4.4, 3.4, 4.4, stoneMasonryMat, 2.2, 2.15, -0.2, {
          cornerRadius: 0.54,
          wallBow: 0.014,
          topTaper: 0.025,
        });
        addCone(g, 3.32, 1.72, 16, terracottaRoofMat, 2.2, 4.66, -0.2, ink);
        addSphere(g, 0.22, brassMat, 2.2, 5.62, -0.2, ink);
        arch.addDetailedDoor(g, 2.2, 0.48, 2.02, 1.8, 2.05, woodMat, brassMat, {arched: true, steps: true, lantern: true});
        for (const bx of [1.2, 3.2]) {
          arch.addDetailedWindow(g, bx, 2.25, -2.42, 1.05, 1.25, {shutterMat: terracottaMat, rotY: Math.PI});
        }
        arch.addDetailedWindow(g, 4.42, 2.25, -0.2, 1.25, 1.25, {shutterMat: terracottaMat, rotY: Math.PI / 2});
        addLandmarkSignboard(g, 'MUSEUM & WISATA', 0, 3.58, 2.66, 3.95, 0.72, '#f5fae8', '#3c6626', '#6ea84f');
        break;
      }

      case 'beach_lighthouse': {
        // Iconic Red-and-White Striped Lighthouse with Gallery Balcony Railing, Lantern Dome, Rotating Beacon + Wooden Pier + Bobbing Sailboat + Beach Umbrella + Surfboard + 3 Curved Tropical Palm Trees!
        const lhBase = addLathe(
          g,
          [
            [0, 0],
            [2.12, 0],
            [1.86, 2.5],
            [1.6, 5.2],
            [1.36, 7.6],
            [1.82, 7.9],
            [1.82, 8.22],
            [1.26, 8.22],
            [1.26, 9.55],
            [0, 9.55],
          ],
          20,
          creamMat,
          0,
          0.14,
          -0.6,
          ink,
        );
        lhBase.name = 'town3d_lighthouse_tower';
        // Red horizontal stripes + arched coastal lighthouse door & porthole windows
        addCyl(g, 1.75, 1.92, 1.65, 20, fireRedMat, 0, 2.28, -0.6, null);
        addCyl(g, 1.48, 1.66, 1.65, 20, fireRedMat, 0, 5.28, -0.6, null);
        arch.addDetailedDoor(g, 0, 0.14, 1.42, 1.15, 1.75, skyBlueMat, creamMat, {arched: true, steps: true, lantern: true});
        // Gallery railing posts encircling the top lighthouse deck
        const railRing = addTorus(g, 1.76, 0.06, 6, 22, darkWoodMat, 0, 8.85, -0.6, null);
        railRing.rotation.x = Math.PI / 2;
        for (let rp = 0; rp < 10; rp++) {
          const ra = (rp / 10) * Math.PI * 2;
          addCyl(g, 0.04, 0.04, 0.65, 6, darkWoodMat, Math.cos(ra) * 1.76, 8.52, -0.6 + Math.sin(ra) * 1.76, null);
        }
        // Lantern room glass + red cupola dome + brass spire
        addCyl(g, 1.18, 1.18, 1.38, 16, lampGlowMat, 0, 9.0, -0.6, ink);
        addCone(g, 1.48, 1.42, 16, fireRedMat, 0, 10.35, -0.6, ink);
        addSphere(g, 0.22, brassMat, 0, 11.15, -0.6, ink);
        // Rotating light beacon cones
        const beacon = new THREE.Group();
        beacon.position.set(0, 9.0, -0.6);
        g.add(beacon);
        lighthouseBeacon = beacon;
        const beamMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfff3b8,
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
            side: THREE.DoubleSide,
            toneMapped: false,
          }),
        );
        const beamL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.4, 13, 14, 1, true)), beamMat);
        beamL.rotation.z = Math.PI / 2;
        beamL.position.x = 6.5;
        beacon.add(beamL);
        const beamR = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.4, 13, 14, 1, true)), beamMat);
        beamR.rotation.z = -Math.PI / 2;
        beamR.position.x = -6.5;
        beacon.add(beamR);
        // Striped beach umbrella + lounge chair + standing surfboard + wooden pier with bollards
        addCyl(g, 0.08, 0.08, 2.45, 8, woodMat, -2.9, 1.28, 2.1, ink);
        addCone(g, 1.5, 0.68, 12, coralStripeMat, -2.9, 2.6, 2.1, ink);
        addRoundedBox(g, 0.85, 0.16, 1.65, 0.05, skyBlueMat, -2.4, 0.28, 2.65, ink);
        const surfboard = addSphere(g, 0.42, sunnyYellowMat, -3.95, 1.15, 0.8, ink, [0.55, 2.4, 0.16]);
        surfboard.rotation.z = 0.16;
        // Pier deck planks + mooring bollards
        addRoundedBox(g, 2.5, 0.26, 5.4, 0.06, woodMat, 2.9, 0.24, 2.4, ink);
        for (const bz of [0.6, 2.6, 4.6]) {
          addCyl(g, 0.13, 0.14, 0.72, 8, darkWoodMat, 1.82, 0.56, bz, ink);
          addCyl(g, 0.13, 0.14, 0.72, 8, darkWoodMat, 3.98, 0.56, bz, ink);
        }
        // Bobbing pastel sailboat offshore with sculpted billowing cloth mainsail, jib & pennant!
        const boat = new THREE.Group();
        boat.position.set(6.5, 0.08, 6.2);
        g.add(boat);
        beachBoatGroup = boat;
        addRoundedBox(boat, 2.45, 0.58, 1.18, 0.24, coralMat, 0, 0.3, 0, ink);
        addRoundedBox(boat, 1.95, 0.18, 0.96, 0.08, creamMat, 0, 0.6, 0, ink);
        addCyl(boat, 0.055, 0.065, 2.95, 8, woodMat, -0.08, 1.82, 0, ink);
        // Horizontal wooden boom
        const boom = addCyl(boat, 0.04, 0.04, 1.45, 8, woodMat, 0.62, 0.92, 0, null);
        boom.rotation.z = Math.PI / 2;
        // Sculpted curved billowing mainsail
        const mainSailShape = new THREE.Shape();
        mainSailShape.moveTo(0, 0);
        mainSailShape.quadraticCurveTo(0.85, 0.08, 1.42, 0.1);
        mainSailShape.quadraticCurveTo(0.88, 1.15, 0.04, 2.18);
        mainSailShape.closePath();
        const mainSailGeo = trackGeo(new THREE.ExtrudeGeometry(mainSailShape, {depth: 0.07, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2}));
        const mainSail = new THREE.Mesh(mainSailGeo, creamMat);
        mainSail.position.set(-0.02, 0.94, -0.04);
        mainSail.rotation.y = -0.18;
        boat.add(mainSail);
        // Triangular sunny yellow jib sail at the bow
        const jibShape = new THREE.Shape();
        jibShape.moveTo(0, 0);
        jibShape.lineTo(-0.96, 0.06);
        jibShape.quadraticCurveTo(-0.55, 0.92, -0.04, 1.72);
        jibShape.closePath();
        const jibGeo = trackGeo(new THREE.ExtrudeGeometry(jibShape, {depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2}));
        const jibSail = new THREE.Mesh(jibGeo, sunnyYellowMat);
        jibSail.position.set(-0.14, 0.94, -0.02);
        jibSail.rotation.y = 0.14;
        boat.add(jibSail);
        // Cute coral pennant flag at masthead
        addRoundedBox(boat, 0.42, 0.16, 0.04, 0.02, fireRedMat, 0.14, 3.22, 0, null);
        // 3 graceful curved tropical palm trees framing the beach cove!
        arch.addPalmTree(g, -4.8, -1.6, 5.4, -1.2, 0.4, barkMat, leafLightMat, darkWoodMat);
        arch.addPalmTree(g, 4.6, -2.2, 4.8, 1.0, -0.4, barkMat, leafMidMat, darkWoodMat);
        arch.addPalmTree(g, -3.4, -4.4, 4.4, -0.7, -0.8, barkMat, leafLightMat, darkWoodMat);
        addLandmarkSignboard(g, 'PANTAI & MERCUSUAR', 0, 3.12, 2.75, 4.15, 0.72, '#eafaff', '#196278', '#2f9fb8');
        break;
      }
    }

    // Welcoming glowing entrance ring on the sidewalk
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.15, 1.52, 24)), entranceRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(lm.entranceX, 0.085, lm.entranceZ);
    buildingsGroup.add(ring);
    entranceRings.push(ring);
  }

  // Welcoming glowing entrance rings for the 3 enterable GLB landmark buildings (including hilltop Benteng Gunung Utara at y = 7.0m)
  for (const lm of TOWN3D_GLB_LANDMARKS) {
    const ringY = getTownGroundHeightAt(lm.entranceX, lm.entranceZ) + 0.09;
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.25, 1.65, 24)), entranceRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(lm.entranceX, ringY, lm.entranceZ);
    buildingsGroup.add(ring);
    entranceRings.push(ring);
  }

  // ---- 7. DIVERSE NON-BALL BLUEY BOTANICAL FOREST (10 SPECIES: POINCIANA, JACARANDA, PINE, PALM, WILLOW, SAKURA, TABEBUYA, CYPRESS, BIRCH!) ----
  const propsGroup = new THREE.Group();
  propsGroup.name = 'town3d_trees_lamps_and_cars';
  root.add(propsGroup);

  const diverseTreesGroup = new THREE.Group();
  diverseTreesGroup.name = 'town3d_diverse_trees';
  propsGroup.add(diverseTreesGroup);

  const swayingTrees: Array<{
    group: THREE.Group;
    x: number;
    z: number;
    phase: number;
    amp: number;
  }> = [];

  const treeRand = mulberry32(5150);
  TOWN3D_TREE_PLACEMENTS.forEach((spec) => {
    const phase = treeRand() * Math.PI * 2;
    const scaleMul = 0.94 + treeRand() * 0.14;
    const randYaw = treeRand() * Math.PI * 2;
    // Keep all 15 custom storybook house lots & front entrance pads 100% clear of tree trunks/canopies
    const overlapsStorybookHouse = TOWN3D_STORYBOOK_HOUSE_SPOTS.some(
      (h) =>
        (Math.abs(spec.x - h.x) < h.width * 0.5 + 2.2 &&
          Math.abs(spec.z - h.z) < h.depth * 0.5 + 2.2) ||
        Math.hypot(spec.x - h.entranceX, spec.z - h.entranceZ) < 3.4,
    );
    if (overlapsStorybookHouse) return;
    const treeGroup = foliage.addTree(diverseTreesGroup, {
      ...spec,
      scale: spec.scale * scaleMul,
      yaw: spec.yaw ?? randYaw,
    });
    const amp =
      spec.species === 'coastal_palm' || spec.species === 'weeping_willow'
        ? 0.056
        : spec.species === 'italian_cypress' || spec.species === 'birch_grove'
          ? 0.048
          : 0.036;
    swayingTrees.push({group: treeGroup, x: spec.x, z: spec.z, phase, amp});
  });

  const dummy = new THREE.Object3D();

  // Softly curved Bing-style Vintage Streetlamps with turned stone plinths & wide domed saucer shades!
  const lampSpots = TOWN3D_LAMP_SPOTS;
  const lampBaseGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, -0.32),
        new THREE.Vector2(0.26, -0.32),
        new THREE.Vector2(0.25, -0.18),
        new THREE.Vector2(0.20, 0.08),
        new THREE.Vector2(0.14, 0.26),
        new THREE.Vector2(0.16, 0.32),
      ],
      14,
    ),
  );
  const lampPostGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.115, 3.35, 12));
  const lampCollarGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.10, -0.10),
        new THREE.Vector2(0.22, -0.02),
        new THREE.Vector2(0.25, 0.08),
        new THREE.Vector2(0.16, 0.12),
      ],
      14,
    ),
  );
  const lampGlobeGeo = trackGeo(new THREE.SphereGeometry(0.32, 14, 12));
  // Soft rounded Bing saucer dome lamp hood with closed thick rolled rim & finial knob (sits snugly onto globe!)
  const lampCapGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, -0.02),
        new THREE.Vector2(0.26, -0.04),
        new THREE.Vector2(0.50, -0.14),
        new THREE.Vector2(0.56, -0.12),
        new THREE.Vector2(0.54, -0.04),
        new THREE.Vector2(0.42, 0.08),
        new THREE.Vector2(0.22, 0.17),
        new THREE.Vector2(0.08, 0.22),
        new THREE.Vector2(0.07, 0.28),
        new THREE.Vector2(0.005, 0.31),
      ],
      18,
    ),
  );

  const lampShadowInst = new THREE.InstancedMesh(arch.shadowGeo, arch.shadowMat, lampSpots.length);
  const lampBaseInst = new THREE.InstancedMesh(lampBaseGeo, stoneMasonryMat, lampSpots.length);
  const postInst = new THREE.InstancedMesh(lampPostGeo, darkWoodMat, lampSpots.length);
  const collarInst = new THREE.InstancedMesh(lampCollarGeo, brassMat, lampSpots.length);
  const globeInst = new THREE.InstancedMesh(lampGlobeGeo, lampGlowMat, lampSpots.length);
  const capInst = new THREE.InstancedMesh(lampCapGeo, sageMat, lampSpots.length);

  for (const inst of [lampShadowInst, lampBaseInst, postInst, collarInst, globeInst, capInst]) {
    inst.frustumCulled = false;
  }

  lampSpots.forEach(([lx, lz], idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(lx + 0.45, 0.04, lz + 0.35);
    dummy.scale.set(0.65, 1, 0.55);
    dummy.updateMatrix();
    lampShadowInst.setMatrixAt(idx, dummy.matrix);

    dummy.scale.set(1, 1, 1);
    dummy.position.set(lx, 0.34, lz);
    dummy.updateMatrix();
    lampBaseInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 2.0, lz);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 3.65, lz);
    dummy.updateMatrix();
    collarInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 3.98, lz);
    dummy.updateMatrix();
    globeInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 4.24, lz);
    dummy.updateMatrix();
    capInst.setMatrixAt(idx, dummy.matrix);

    // Real 3D practical streetlamp pool + warm volumetric lantern glow halo (illuminates sidewalks & walls at Sore/Malam!)
    ctx.registerPracticalLamp({
      id: `town_lamp_${idx}`,
      position: [lx, 3.85, lz],
      colorHex: 0xffc86a,
      radius: 10.5,
      dayIntensity: 0.0,
      afternoonIntensity: 0.72,
      nightIntensity: 1.62,
    });
    ctx.addLampGlowHalo(propsGroup, lx, 3.98, lz, 1.35, 0xffd47c, 0.0, 0.85);
  });
  for (const inst of [lampShadowInst, lampBaseInst, postInst, collarInst, globeInst, capInst]) {
    inst.instanceMatrix.needsUpdate = true;
  }
  propsGroup.add(lampShadowInst, lampBaseInst, postInst, collarInst, globeInst, capInst);

  // ---- 7A. LIVING TOWN LIFE: MOVING CARS, POLICE PATROL CRUISERS, ANIMATED CITY BUS & HALTE BOARDING, 4 BUSTLING KEDAI RUKO & 28 ANIMAL VISITORS! ----
  const livingMats: LivingLifeMaterials = {
    creamMat,
    woodMat,
    darkWoodMat,
    stoneMasonryMat,
    chromeMat,
    carGlassMat,
    lampGlowMat,
    brassMat,
    skyBlueMat,
    navyDomeMat,
    fireRedMat,
    coralMat,
    sunnyYellowMat,
    mintMat,
    pinkMat,
    lilacMat,
    terracottaMat,
    leafLightMat,
    coralStripeMat,
    mintStripeMat,
    redStripeMat,
    blueWallMat,
    creamWallMat,
    yellowWallMat,
    pinkWallMat,
    sageWallMat,
    createSignMat: (text, bgHex, textHex, borderHex) => {
      const tex = trackTex(createBuildingSignTexture(text, bgHex, textHex, borderHex, maxAnisotropy));
      return makeTownMat({colorHex: 0xffffff, map: tex, shadowTintHex: 0xc2b8cc, flatness: 0.78});
    },
    makeCelMat: (colorHex, shadowTintHex = 0x9aa4c0) =>
      makeTownMat({colorHex, shadowTintHex, flatness: 0.36}),
  };
  const livingLife = createTownLivingLifeSystem(ctx, arch, livingMats, ink);
  root.add(livingLife.group);

  // ---- 7A-2. INTERACTIVE EXHIBITION PROPS: DRIVABLE POLICE CAR & WALKABLE 3D DINO PLAYGROUND! ----
  const exhibitionProps = createTownExhibitionProps(ctx, arch, livingMats, ink);
  root.add(exhibitionProps.group);

  // ---- 7B. STREETSCAPE VIGNETTES: SCULPTED ORGANIC FERN & FLOWER BEDS, STEPPING STONES, PARK GAZEBO, PICNIC TABLE, MAILBOXES & FIRE HYDRANTS ----
  // 1) Sculpted Scalloped Flowering Shrub & Fern Beds framing Town Square & district gardens (strictly off paved roads!)
  TOWN3D_HEDGE_SPOTS.forEach(([hx, hz, span, hh], idx) => {
    foliage.addOrganicFloweringHedge(propsGroup, hx, hz, span, hh, 6100 + idx * 31);
  });

  // 2) Stepping-Stone Garden Walkways leading to Rumah Halo, Rumah Unik & Perpustakaan (strictly off Northern Ave!)
  const steppingStones: Array<[number, number, number]> = [
    [-26.0, -19.2, 0.44], [-25.5, -18.7, 0.38], [-26.2, -18.2, 0.42], [-25.7, -17.8, 0.36],
    [-13.0, -21.2, 0.42], [-12.6, -20.1, 0.38], [-13.2, -19.0, 0.4], [-12.8, -17.9, 0.36],
    [-10.8, 16.0, 0.44], [-10.4, 15.0, 0.38], [-11.0, 14.0, 0.42], [-10.6, 13.1, 0.36],
    [-17.8, 24.4, 0.42], [-17.4, 23.4, 0.38], [-17.9, 22.5, 0.36],
  ];
  const stepStoneGeo = trackGeo(new THREE.CylinderGeometry(1, 1.06, 0.08, 10));
  const stepStoneInst = new THREE.InstancedMesh(stepStoneGeo, stoneMasonryMat, steppingStones.length);
  stepStoneInst.frustumCulled = false;
  steppingStones.forEach(([sx, sz, sr], idx) => {
    dummy.position.set(sx, 0.032, sz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(sr * 1.15, 1, sr * 0.88);
    dummy.updateMatrix();
    stepStoneInst.setMatrixAt(idx, dummy.matrix);
  });
  stepStoneInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(stepStoneInst);

  // 3) Charming Octagonal Park Gazebo overlooking the Harbor Causeway at (-8.5, 29.5)
  {
    const gz = new THREE.Group();
    gz.position.set(-8.5, 0, 29.5);
    propsGroup.add(gz);
    arch.addCastShadow(gz, 0.75, 0.65, 3.6, 3.2, 0.028, 0.78);
    addCyl(gz, 2.75, 2.95, 0.32, 8, stoneMasonryMat, 0, 0.16, 0, ink);
    addCyl(gz, 2.52, 2.6, 0.16, 8, creamMat, 0, 0.38, 0, ink);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(a) * 2.15;
      const pz = Math.sin(a) * 2.15;
      addCyl(gz, 0.1, 0.12, 2.55, 8, creamMat, px, 1.72, pz, ink);
      addRoundedBox(gz, 0.24, 0.18, 0.24, 0.04, woodMat, px, 2.94, pz, null);
    }
    // Curved octagonal top ring + tiered coral shingled roof + golden spire
    const gzRing = addTorus(gz, 2.22, 0.11, 8, 16, creamMat, 0, 2.98, 0, null);
    gzRing.rotation.x = Math.PI / 2;
    addCone(gz, 3.15, 1.55, 8, coralRoofMat, 0, 3.85, 0, ink);
    addCone(gz, 1.12, 0.72, 8, sunnyYellowMat, 0, 4.78, 0, ink);
    addSphere(gz, 0.18, brassMat, 0, 5.22, 0, ink);
    // Low interior gazebo bench facing the park
    addRoundedBox(gz, 1.75, 0.12, 0.52, 0.04, woodMat, 0, 0.94, 0.95, ink);
    addRoundedBox(gz, 1.75, 0.42, 0.1, 0.04, woodMat, 0, 1.24, 1.18, ink);
  }

  // 4) Cozy Park Picnic Table with Checkered Cloth & Basket beside Southern Park Gazebo at (-6.8, 27.6)
  {
    const pt = new THREE.Group();
    pt.position.set(-6.8, 0, 27.6);
    pt.rotation.y = 0.22;
    propsGroup.add(pt);
    arch.addCastShadow(pt, 0.35, 0.3, 1.85, 1.45, 0.028, 0.7);
    addRoundedBox(pt, 2.1, 0.12, 0.96, 0.04, woodMat, 0, 0.86, 0, ink);
    addRoundedBox(pt, 1.15, 0.04, 1.0, 0.02, coralStripeMat, 0, 0.93, 0, null);
    for (const bz of [-0.82, 0.82]) {
      addRoundedBox(pt, 2.05, 0.1, 0.36, 0.04, woodMat, 0, 0.48, bz, ink);
    }
    for (const lx of [-0.72, 0.72]) {
      addCyl(pt, 0.06, 0.07, 0.86, 6, darkWoodMat, lx, 0.43, -0.35, null);
      addCyl(pt, 0.06, 0.07, 0.86, 6, darkWoodMat, lx, 0.43, 0.35, null);
    }
    // Cute woven picnic basket on the tabletop
    addRoundedBox(pt, 0.48, 0.28, 0.34, 0.06, terracottaMat, 0.12, 1.08, 0, ink);
    addTorus(pt, 0.18, 0.03, 6, 12, darkWoodMat, 0.12, 1.22, 0, null);
  }

  // 5) Cute Pastel Mailboxes & Red Fire Hydrants along town sidewalks (strictly outside paved lanes!)
  const mailboxMatPool = [skyBlueMat, coralMat, mintMat];
  TOWN3D_MAILBOX_SPOTS.forEach(([mx, mz, myaw], idx) => {
    const boxMat = mailboxMatPool[idx % mailboxMatPool.length];
    const mb = new THREE.Group();
    mb.position.set(mx, 0, mz);
    mb.rotation.y = myaw;
    propsGroup.add(mb);
    arch.addCastShadow(mb, 0.18, 0.16, 0.45, 0.38, 0.038, 0.65);
    addCyl(mb, 0.07, 0.085, 1.05, 8, darkWoodMat, 0, 0.52, 0, ink);
    addRoundedBox(mb, 0.42, 0.34, 0.56, 0.1, boxMat, 0, 1.12, 0, ink);
    const mbTop = addCyl(mb, 0.21, 0.21, 0.56, 10, boxMat, 0, 1.28, 0, null);
    mbTop.rotation.x = Math.PI / 2;
    addRoundedBox(mb, 0.05, 0.22, 0.09, 0.02, fireRedMat, 0.24, 1.22, 0.05, null);
  });

  for (const [fx, fz] of TOWN3D_HYDRANT_SPOTS) {
    const fh = new THREE.Group();
    fh.position.set(fx, 0, fz);
    propsGroup.add(fh);
    arch.addCastShadow(fh, 0.16, 0.14, 0.42, 0.38, 0.038, 0.68);
    addCyl(fh, 0.22, 0.26, 0.14, 10, fireRedMat, 0, 0.08, 0, ink);
    addCyl(fh, 0.16, 0.18, 0.62, 10, fireRedMat, 0, 0.44, 0, ink);
    addSphere(fh, 0.18, fireRedMat, 0, 0.76, 0, ink, [1, 0.72, 1]);
    addCyl(fh, 0.06, 0.06, 0.42, 8, brassMat, 0, 0.52, 0, null).rotation.z = Math.PI / 2;
    addSphere(fh, 0.07, brassMat, 0, 0.92, 0, null);
  }

  // ---- 7B-EXTRA. ORGANIC BLUEY FALLEN JACARANDA/SAKURA PETALS & CURB GRASS TUFTS (INSTANCED — 0 FPS COST!) ----
  const groundDetailGroup = new THREE.Group();
  groundDetailGroup.name = 'town3d_bluey_organic_ground_details';
  root.add(groundDetailGroup);
  const detailRand = mulberry32(9471);
  const petalGeo = trackGeo(new THREE.CircleGeometry(0.14, 7));
  petalGeo.rotateX(-Math.PI / 2);
  const petalMat = makeTownMat({colorHex: 0xffffff, shadowTintHex: 0xa492be, flatness: 0.78, inkRim: 0.0});
  const petalSpots: Array<{x: number; z: number; color: number; s: number}> = [];
  for (const t of swayingTrees) {
    // Scatter delicate lilac/pink/gold fallen petals beneath flowering trees & park borders (keep roads crisp!)
    if (Math.abs(t.x) > 48 || Math.abs(t.z) > 48) continue;
    const count = 4;
    for (let p = 0; p < count; p++) {
      const ang = detailRand() * Math.PI * 2;
      const dist = 0.8 + detailRand() * 2.2;
      const px = t.x + Math.cos(ang) * dist;
      const pz = t.z + Math.sin(ang) * dist;
      if (isPointOnTownRoad(px, pz, 0.25)) continue;
      const palette = [0xb9a4f4, 0xd4c4fc, 0xee8a72, 0xf6cf72];
      petalSpots.push({
        x: px,
        z: pz,
        color: palette[Math.floor(detailRand() * palette.length)],
        s: 0.7 + detailRand() * 0.85,
      });
    }
  }
  if (petalSpots.length > 0) {
    const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalSpots.length);
    petalInst.name = 'town3d_fallen_blossom_petals';
    const dm = new THREE.Object3D();
    const dc = new THREE.Color();
    petalSpots.forEach((pt, i) => {
      const gy = getTownGroundHeightAt(pt.x, pt.z);
      dm.position.set(pt.x, gy + 0.068, pt.z);
      dm.rotation.set(0, detailRand() * Math.PI * 2, 0);
      dm.scale.set(pt.s * 1.25, 1, pt.s * 0.85);
      dm.updateMatrix();
      petalInst.setMatrixAt(i, dm.matrix);
      dc.setHex(pt.color);
      petalInst.setColorAt(i, dc);
    });
    petalInst.instanceMatrix.needsUpdate = true;
    if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
    petalInst.computeBoundingSphere();
    groundDetailGroup.add(petalInst);
  }

  // Soft rounded clover/grass cushions along plaza rim & park verges (replaces spiky 5-sided cones!)
  const tuftGeo = trackGeo(createSoftGrassTuftGeometry(0.24, 0.22));
  const tuftMat = makeTownMat({colorHex: 0x86c864, shadowTintHex: 0x4c8852, flatness: 0.42, inkRim: 0.0});
  const tuftSpots: Array<{x: number; z: number; s: number; col: number}> = [];
  for (let i = 0; i < 42; i++) {
    const ang = (i / 42) * Math.PI * 2 + detailRand() * 0.1;
    const r = TOWN3D_PLAZA_RADIUS + 0.55 + detailRand() * 0.9;
    const tx = TOWN3D_PLAZA_CENTER.x + Math.cos(ang) * r;
    const tz = TOWN3D_PLAZA_CENTER.z + Math.sin(ang) * r;
    if (isPointOnTownRoad(tx, tz, 0.55)) {
      continue;
    }
    tuftSpots.push({
      x: tx,
      z: tz,
      s: 0.75 + detailRand() * 0.65,
      col: i % 2 === 0 ? 0xa0dc72 : 0x7ac060,
    });
  }
  for (const t of swayingTrees) {
    if (Math.abs(t.x) > 42 || Math.abs(t.z) > 42) continue;
    for (let k = 0; k < 2; k++) {
      const ang = detailRand() * Math.PI * 2;
      const dist = 0.55 + detailRand() * 0.85;
      const tx = t.x + Math.cos(ang) * dist;
      const tz = t.z + Math.sin(ang) * dist;
      if (isPointOnTownRoad(tx, tz, 0.55)) continue;
      tuftSpots.push({
        x: tx,
        z: tz,
        s: 0.7 + detailRand() * 0.6,
        col: k === 0 ? 0x9ad870 : 0x72b85c,
      });
    }
  }
  if (tuftSpots.length > 0) {
    const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftSpots.length);
    tuftInst.name = 'town3d_roadside_grass_tufts';
    const dm = new THREE.Object3D();
    const dc = new THREE.Color();
    tuftSpots.forEach((tp, i) => {
      const gy = getTownGroundHeightAt(tp.x, tp.z);
      dm.position.set(tp.x, gy + 0.01, tp.z);
      dm.rotation.set((detailRand() - 0.5) * 0.2, detailRand() * Math.PI * 2, (detailRand() - 0.5) * 0.2);
      dm.scale.set(tp.s, tp.s * (0.85 + detailRand() * 0.45), tp.s);
      dm.updateMatrix();
      tuftInst.setMatrixAt(i, dm.matrix);
      dc.setHex(tp.col);
      tuftInst.setColorAt(i, dc);
    });
    tuftInst.instanceMatrix.needsUpdate = true;
    if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
    tuftInst.computeBoundingSphere();
    groundDetailGroup.add(tuftInst);
  }

  // ---- 7C. GROUNDED CAST CONTACT SHADOW DIRECTLY UNDER WALKING CHARACTER ----
  const playerShadowMesh = arch.addCastShadow(root, 0, 2.2, 0.86, 0.72, 0.105, 0.78);
  playerShadowMesh.name = 'town3d_player_shadow';
  playerShadowMesh.renderOrder = 3;
  let currentTownSunProj = computeTownSunShadowProjection(TOWN_SUN_DIRECTIONS.morning, 'morning');
  const lastPlayerPos = {x: 0, z: 2.2, hopY: 0, groundY: 0};
  const setPlayerShadowPos = (x: number, z: number, hopY = 0, groundY = 0) => {
    lastPlayerPos.x = x;
    lastPlayerPos.z = z;
    lastPlayerPos.hopY = hopY;
    lastPlayerPos.groundY = groundY;
    const clampedHop = Math.max(0, hopY);
    const scaleFactor = Math.max(0.64, 1 - clampedHop * 1.35);
    const reach = 0.42 * currentTownSunProj.lengthScale;
    const angle = Math.atan2(currentTownSunProj.dirX, currentTownSunProj.dirZ);
    playerShadowMesh.position.set(
      x + currentTownSunProj.dirX * reach,
      groundY + 0.105,
      z + currentTownSunProj.dirZ * reach,
    );
    playerShadowMesh.rotation.set(0, angle, 0);
    playerShadowMesh.scale.set(
      0.96 * scaleFactor,
      1,
      (0.88 + 0.34 * currentTownSunProj.lengthScale) * scaleFactor,
    );
    updateStorybookHouseLods(x, z);
  };

  // ---- 8. DYNAMIC TIME-OF-DAY SHADING & ANIMATION UPDATES ----
  let currentTodId: TimeOfDayId = 'morning';
  let currentVisualStyle: Full3DVisualStyle = 'bluey';
  const updateTimeOfDay = (todId: TimeOfDayId) => {
    currentTodId = todId;
    paintTownSkyCanvas(skyCanvas, todId, currentVisualStyle === 'bing');
    skyTex.needsUpdate = true;

    // Rotate 3D directional sunlight & shading across all outdoor cel materials per Time of Day!
    const [sx, sy, sz] = TOWN_SUN_DIRECTIONS[todId];
    for (const m of outdoorSunMats) {
      m.uniforms.uSunDir.value.set(sx, sy, sz).normalize();
    }

    // Apply Bluey Brisbane Atmospheric Aerial Perspective & Dynamic Sun-Cast Ground Shadows!
    const aerial = getTownAerialPreset(todId);
    ctx.sharedTod.uAerialColor.value.setHex(aerial.colorHex);
    ctx.sharedTod.uAerialParams.value.set(aerial.near, aerial.far, aerial.strength);
    currentTownSunProj = computeTownSunShadowProjection(TOWN_SUN_DIRECTIONS[todId], todId);
    arch.updateSunShadows(currentTownSunProj);
    setPlayerShadowPos(lastPlayerPos.x, lastPlayerPos.z, lastPlayerPos.hopY, lastPlayerPos.groundY);

    if (todId === 'night') {
      sunRig.visible = false;
      moonRig.visible = true;
      moonRig.position.set(42, 34, -122);
      moonRig.lookAt(0, 12, 0);
      cloudMat.uniforms.uBaseColor.value.setHex(0x9ab0dc);
      cloudMat.uniforms.uShadowTint.value.setHex(0x465a8c);
    } else if (todId === 'afternoon') {
      sunRig.visible = true;
      moonRig.visible = false;
      sunRig.position.set(-58, 26, -122);
      sunCoreMat.color.setHex(0xffda8c);
      sunHaloMat.color.setHex(0xffa664);
      cloudMat.uniforms.uBaseColor.value.setHex(0xffe8d2);
      cloudMat.uniforms.uShadowTint.value.setHex(0xd48e86);
    } else if (todId === 'noon') {
      sunRig.visible = true;
      moonRig.visible = false;
      sunRig.position.set(-22, 54, -118);
      sunCoreMat.color.setHex(0xfffce0);
      sunHaloMat.color.setHex(0xfff0b4);
      cloudMat.uniforms.uBaseColor.value.setHex(0xffffff);
      cloudMat.uniforms.uShadowTint.value.setHex(0x96bce8);
    } else {
      sunRig.visible = true;
      moonRig.visible = false;
      sunRig.position.set(-38, 36, -125);
      sunCoreMat.color.setHex(0xfff5c0);
      sunHaloMat.color.setHex(0xffe49c);
      cloudMat.uniforms.uBaseColor.value.setHex(0xfffef8);
      cloudMat.uniforms.uShadowTint.value.setHex(0x98bce8);
    }

    handle.updateTimeOfDay(todId);
    // Align Bing 3D outdoor directional sun vector & tint with Town 3D's sun & cast shadows
    const sunProfile = computeSunLightingProfile(todId, true);
    ctx.sharedTod.uDynSunDir?.value.set(sx, sy, sz).normalize();
    ctx.sharedTod.uSunColor?.value.setRGB(
      sunProfile.sunTintRgb[0],
      sunProfile.sunTintRgb[1],
      sunProfile.sunTintRgb[2],
    );
  };

  const updateAnimation = (dt: number, elapsedSec: number) => {
    const safeDt = Math.min(Math.max(dt, 0), 0.12);

    for (const c of driftingClouds) {
      c.group.position.x += c.speed * safeDt;
      if (c.group.position.x > 148) {
        c.group.position.x = -148;
      }
      c.group.position.y = c.baseY + Math.sin(elapsedSec * 0.45 + c.bobPhase) * 0.35;
    }

    oceanTex.offset.x = (oceanTex.offset.x + safeDt * 0.018) % 1;
    oceanTex.offset.y = (oceanTex.offset.y + safeDt * 0.008) % 1;

    if (ferrisWheelRotor) {
      ferrisWheelRotor.rotation.z += safeDt * 0.24;
    }
    if (lighthouseBeacon) {
      lighthouseBeacon.rotation.y += safeDt * 0.65;
    }

    const plumeScale = 1 + Math.sin(elapsedSec * 5.2) * 0.1;
    fountainPlume.scale.set(0.9 * plumeScale, 1.48 * (2 - plumeScale * 0.9), 0.9 * plumeScale);
    if (poolDonutFloat) {
      poolDonutFloat.position.y = 0.58 + Math.sin(elapsedSec * 2.2) * 0.045;
      poolDonutFloat.rotation.z = elapsedSec * 0.25;
    }
    if (beachBoatGroup) {
      beachBoatGroup.position.y = 0.08 + Math.sin(elapsedSec * 1.9) * 0.07;
      beachBoatGroup.rotation.z = Math.sin(elapsedSec * 1.4) * 0.05;
    }

    const ringPulse = 1 + Math.sin(elapsedSec * 2.8) * 0.06;
    for (const ring of entranceRings) {
      ring.scale.setScalar(ringPulse);
    }

    // Gentle organic wind sway across all 86+ sculpted Bluey trees!
    for (const st of swayingTrees) {
      const sway = computeTreeSwayAngles(elapsedSec, st.x, st.z, st.phase, st.amp);
      st.group.rotation.x = sway.rotX;
      st.group.rotation.z = sway.rotZ;
    }

    // Animate moving cars, flashing Police Patrol Cruisers, City Bus + Halte boarding/alighting, shopkeepers & animal crowds!
    livingLife.updateAnimation(safeDt, elapsedSec);
  };

  // ---- 9. SUNSET HARBOR MARKETPLACE WATERFRONT QUAY & GLB MOUNT ANCHOR ----
  const harborPlazaGroup = new THREE.Group();
  harborPlazaGroup.name = 'town3d_sunset_harbor_marketplace_plaza';
  harborPlazaGroup.position.set(TOWN3D_HARBOR_MARKET_SPOT.x, 0, TOWN3D_HARBOR_MARKET_SPOT.z);
  root.add(harborPlazaGroup);

  // North shoreline stone promenade quay & wooden harbor pier ramp leading out over the turquoise harbor lagoon
  addRoundedBox(
    harborPlazaGroup,
    TOWN3D_HARBOR_MARKET_SPOT.width + 2.4,
    0.22,
    3.6,
    0.05,
    stoneMasonryMat,
    0,
    0.08,
    -12.2,
    ink,
  );
  // Warm entrance walkway pad connecting the harbor seawall to the North promenade road
  addRoundedBox(harborPlazaGroup, 6.2, 0.1, 4.2, 0.03, sidewalkMat, 0, 0.06, -13.4, null);
  // Charming harbor entrance timber posts, warm glowing globes & painted signboard
  for (const sx of [-3.6, 3.6]) {
    addCyl(harborPlazaGroup, 0.15, 0.18, 3.6, 10, woodMat, sx, 1.8, -12.4, ink);
    addCone(harborPlazaGroup, 0.3, 0.3, 10, terracottaRoofMat, sx, 3.7, -12.4, ink);
    addSphere(harborPlazaGroup, 0.24, lampGlowMat, sx, 3.22, -12.06, ink);
  }
  addRoundedBox(harborPlazaGroup, 7.6, 0.26, 0.3, 0.05, woodMat, 0, 3.36, -12.4, ink);
  const harborSignTex = trackTex(
    createBuildingSignTexture('PASAR PELABUHAN SENJA', '#fff8e8', '#8c3b1c', '#e68448', maxAnisotropy),
  );
  const harborSignMat = makeTownMat({
    colorHex: 0xffffff,
    map: harborSignTex,
    shadowTintHex: 0xc2b8cc,
    flatness: 0.78,
  });
  addRoundedBox(harborPlazaGroup, 5.4, 0.94, 0.22, 0.06, creamMat, 0, 3.94, -12.4, ink);
  const harborFrontSign = addBox(harborPlazaGroup, 5.1, 0.72, 0.04, harborSignMat, 0, 3.94, -12.53, null);
  harborFrontSign.rotation.y = Math.PI;
  addBox(harborPlazaGroup, 5.1, 0.72, 0.04, harborSignMat, 0, 3.94, -12.27, null);
  addRoundedBox(harborPlazaGroup, 5.7, 0.16, 0.44, 0.04, terracottaRoofMat, 0, 4.48, -12.4, ink);

  // Brass mooring bollards lining the North harbor seawall
  for (const bx of [-10.8, -6.2, 6.2, 10.8] as const) {
    addCyl(harborPlazaGroup, 0.2, 0.24, 0.72, 10, darkWoodMat, bx, 0.42, -11.4, ink);
    addSphere(harborPlazaGroup, 0.22, brassMat, bx, 0.82, -11.4, null);
  }

  const harborMarketplaceAnchor = new THREE.Group();
  harborMarketplaceAnchor.name = 'town3d_sunset_harbor_marketplace_anchor';
  // Lightweight stylized silhouette preview shown cleanly until the optimized GLB finishes mounting
  const harborPreview = new THREE.Group();
  harborPreview.name = 'town3d_harbor_preview_silhouette';
  addRoundedBox(harborPreview, 15.5, 0.45, 11.0, 0.08, woodMat, 0, 0.25, 0, null);
  addRoundedBox(harborPreview, 4.2, 3.1, 3.2, 0.08, creamMat, -4.4, 1.9, -1.8, null);
  addCone(harborPreview, 2.9, 1.8, 4, terracottaRoofMat, -4.4, 4.2, -1.8, null).rotation.y = Math.PI / 4;
  addRoundedBox(harborPreview, 4.6, 3.4, 3.4, 0.08, creamMat, 3.8, 2.0, -1.5, null);
  addCone(harborPreview, 3.1, 1.9, 4, slateRoofMat, 3.8, 4.4, -1.5, null).rotation.y = Math.PI / 4;
  harborMarketplaceAnchor.add(harborPreview);
  harborPlazaGroup.add(harborMarketplaceAnchor);

  // ---- 10. TAMAN DINO PELANGI NORTHERN HIGHWAY PLAZA (REPLACING FLAT FORTRESS SPOT) ----
  const dinoParkPlazaGroup = new THREE.Group();
  dinoParkPlazaGroup.name = 'town3d_dino_park_plaza';
  dinoParkPlazaGroup.position.set(TOWN3D_DINO_PARK_SPOT.x, 0, TOWN3D_DINO_PARK_SPOT.z);
  root.add(dinoParkPlazaGroup);

  // Sunny pastel playground court apron anchoring Rainbow Dino Inflatable Adventure Park
  addRoundedBox(
    dinoParkPlazaGroup,
    TOWN3D_DINO_PARK_SPOT.width + 2.0,
    0.16,
    TOWN3D_DINO_PARK_SPOT.depth + 2.0,
    0.06,
    sidewalkMat,
    0,
    0.04,
    0,
    ink,
  );
  // West entrance forecourt & cheerful rainbow-accent wooden archway facing North Valley Highway
  addRoundedBox(dinoParkPlazaGroup, 4.4, 0.1, 6.2, 0.03, sidewalkMat, -12.4, 0.055, 0, null);
  const dinoGate = new THREE.Group();
  dinoGate.position.set(-11.4, 0, 0);
  dinoGate.rotation.y = -Math.PI / 2;
  dinoParkPlazaGroup.add(dinoGate);

  for (const sx of [-3.5, 3.5]) {
    addRoundedBox(dinoGate, 0.78, 1.05, 0.78, 0.08, creamMat, sx, 0.54, 0, ink);
    addCyl(dinoGate, 0.17, 0.2, 3.1, 10, woodMat, sx, 2.55, 0, ink);
    addCone(dinoGate, 0.34, 0.36, 10, terracottaRoofMat, sx, 4.2, 0, ink);
    addSphere(dinoGate, 0.24, lampGlowMat, sx, 3.6, 0.34, ink);
  }
  addRoundedBox(dinoGate, 7.6, 0.28, 0.32, 0.06, woodMat, 0, 3.74, 0, ink);
  const dinoSignTex = trackTex(
    createBuildingSignTexture('TAMAN DINO PELANGI', '#fffdf0', '#1f6f5b', '#f28c38', maxAnisotropy),
  );
  const dinoSignMat = makeTownMat({
    colorHex: 0xffffff,
    map: dinoSignTex,
    shadowTintHex: 0xc2c8c2,
    flatness: 0.78,
  });
  addRoundedBox(dinoGate, 5.4, 0.94, 0.22, 0.06, creamMat, 0, 4.32, 0, ink);
  addBox(dinoGate, 5.1, 0.72, 0.04, dinoSignMat, 0, 4.32, 0.13, null);
  const dinoBackSign = addBox(dinoGate, 5.1, 0.72, 0.04, dinoSignMat, 0, 4.32, -0.13, null);
  dinoBackSign.rotation.y = Math.PI;
  addRoundedBox(dinoGate, 5.8, 0.16, 0.44, 0.04, terracottaRoofMat, 0, 4.86, 0, ink);

  const dinoParkAnchor = new THREE.Group();
  dinoParkAnchor.name = 'town3d_dino_park_anchor';
  // Lightweight stylized rainbow silhouette preview shown cleanly until the optimized GLB finishes mounting
  const dinoPreview = new THREE.Group();
  dinoPreview.name = 'town3d_dino_preview_silhouette';
  addRoundedBox(dinoPreview, 14.0, 0.65, 12.0, 0.14, creamMat, 0, 0.42, 0, null);
  addSphere(dinoPreview, 3.2, leafLightMat, -2.5, 2.6, -1.2, null, [1.1, 1.25, 0.9]);
  addSphere(dinoPreview, 2.4, terracottaRoofMat, 3.2, 2.2, 0.8, null, [1.0, 1.15, 0.95]);
  dinoParkAnchor.add(dinoPreview);
  dinoParkPlazaGroup.add(dinoParkAnchor);

  // ---- 11. ELEVATED BENTENG GUNUNG UTARA HILL, SCENIC 2-LEG UPHILL ROUTE & SUMMIT COURTYARD ----
  const walkableSurfaces: THREE.Object3D[] = [islandMeadow, ...exhibitionProps.walkablePlaySurfaces];
  const fortressHillGroup = new THREE.Group();
  fortressHillGroup.name = 'town3d_fortress_hill_and_route';
  root.add(fortressHillGroup);

  const fh = TOWN3D_FORTRESS_HILL;

  // 11A) Sculpted smoothstep Green Mountain Hill matching getTownGroundHeightAt(x, z)
  // IMPORTANT: THREE.LatheGeometry profile points MUST run bottom-to-top (increasing Y) so outward normals face FrontSide!
  const hillLathePts: THREE.Vector2[] = [
    new THREE.Vector2(fh.baseRadius + 2.4, -0.45),
    new THREE.Vector2(fh.baseRadius + 0.6, 0.0),
  ];
  const slopeSteps = 16;
  for (let i = slopeSteps; i >= 1; i--) {
    const frac = i / slopeSteps;
    const r = fh.summitRadius + (fh.baseRadius - fh.summitRadius) * frac;
    const smooth = 1 - frac * frac * (3 - 2 * frac);
    hillLathePts.push(new THREE.Vector2(r, fh.summitY * smooth));
  }
  hillLathePts.push(
    new THREE.Vector2(fh.summitRadius + 0.2, fh.summitY),
    new THREE.Vector2(0.01, fh.summitY),
  );
  const fortressHillGeo = trackGeo(new THREE.LatheGeometry(hillLathePts, 48));
  fortressHillGeo.computeVertexNormals();
  const fortressHillMesh = new THREE.Mesh(fortressHillGeo, hillNearMat);
  fortressHillMesh.name = 'town3d_fortress_hill_mound';
  fortressHillMesh.position.set(fh.centerX, 0, fh.centerZ);
  fortressHillGroup.add(fortressHillMesh);
  walkableSurfaces.push(fortressHillMesh);

  // Natural mountain cliff rock materials (light slate + deeper shadowed granite for layered ridge depth)
  const cliffRockMat = makeTownMat({
    colorHex: 0x9aa4ae,
    shadowTintHex: 0x627082,
    flatness: 0.42,
  });
  const cliffRockDarkMat = makeTownMat({
    colorHex: 0x7e8a98,
    shadowTintHex: 0x4c5a6c,
    flatness: 0.38,
  });

  // Solid rocky cliff collar directly supporting the circular summit crown so the stone plateau blends seamlessly into the mountain
  const cliffCollar = addCyl(
    fortressHillGroup,
    fh.summitRadius + 0.15,
    fh.summitRadius + 2.4,
    2.6,
    28,
    cliffRockMat,
    fh.centerX,
    fh.summitY - 1.25,
    fh.centerZ,
    null,
  );
  cliffCollar.name = 'town3d_fortress_cliff_collar';

  // Layered storybook mountain range & rolling foothills ("bukit-bukit gunung") cradling Benteng Gunung cleanly west of North Valley Highway!
  for (const [hx, hz, sx, sy, sz, tier] of TOWN3D_FORTRESS_RANGE_HILLS) {
    const mound = new THREE.Mesh(hillGeo, tier === 'near' ? hillNearMat : hillMidMat);
    mound.position.set(hx, -0.45, hz);
    mound.scale.set(sx, sy, sz);
    fortressHillGroup.add(mound);
  }

  // Faceted rocky mountain crags & cliff buttresses embedded into the hillsides
  const cliffRockGeo = trackGeo(new THREE.DodecahedronGeometry(1, 0));
  const cliffRockSpecs: Array<[number, number, number, number, number, number, boolean]> = [
    [-40.8, 3.2, -56.0, 4.6, 3.4, 3.8, false],
    [-40.2, 4.2, -68.5, 5.0, 4.0, 4.2, true],
    [-28.5, 3.4, -77.5, 5.8, 3.8, 4.4, true],
    [-15.0, 3.2, -74.5, 4.8, 3.5, 3.8, false],
    [-34.5, 2.6, -47.2, 4.5, 2.8, 3.4, false],
    [-24.2, 3.4, -45.5, 4.6, 3.3, 3.5, true],
    [-16.5, 2.8, -51.8, 3.6, 2.6, 3.2, false],
    [-33.5, 4.8, -51.0, 3.8, 2.6, 3.2, true],
    [-27.0, 4.6, -47.0, 4.2, 2.6, 3.2, false],
    [-37.5, 5.6, -73.0, 5.2, 4.4, 4.2, true],
  ];
  for (const [rx, ry, rz, sx, sy, sz, isDark] of cliffRockSpecs) {
    const rock = new THREE.Mesh(cliffRockGeo, isDark ? cliffRockDarkMat : cliffRockMat);
    rock.position.set(rx, ry, rz);
    rock.scale.set(sx, sy, sz);
    rock.rotation.set(0.18, rx * 0.35, -0.12);
    fortressHillGroup.add(rock);
  }

  // Alpine pine groves perched naturally across the surrounding mountain hills & foothill slopes
  const hillPineSpecs: Array<{x: number; y: number; z: number; scale: number}> = [
    {x: -44.5, y: 4.8, z: -60.5, scale: 1.12},
    {x: -48.5, y: 3.6, z: -67.0, scale: 1.18},
    {x: -41.5, y: 6.4, z: -74.5, scale: 1.2},
    {x: -34.0, y: 7.4, z: -79.5, scale: 1.24},
    {x: -20.5, y: 7.0, z: -80.0, scale: 1.18},
    {x: -8.5, y: 4.8, z: -76.5, scale: 1.12},
    {x: -41.0, y: 2.9, z: -47.0, scale: 1.06},
    {x: -36.5, y: 3.2, z: -44.0, scale: 0.98},
    {x: -20.0, y: 3.8, z: -51.5, scale: 0.92},
    {x: -1.5, y: 2.4, z: -51.5, scale: 0.94},
  ];
  for (const hp of hillPineSpecs) {
    const pine = foliage.addTree(fortressHillGroup, {
      x: hp.x,
      z: hp.z,
      scale: hp.scale,
      species: 'pine_cedar',
      yaw: hp.x * 0.7,
    });
    pine.position.y = hp.y;
  }

  // Helper to construct a solid-masonry sloped mountain road with guardrails & lanterns
  const addSlopedMountainRoad = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    width: number,
  ) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const horizLen = Math.hypot(dx, dz);
    const dy = y1 - y0;
    const slopeLen = Math.hypot(horizLen, dy);
    const yaw = Math.atan2(dx, dz);
    const pitch = Math.atan2(dy, horizLen);

    const segGroup = new THREE.Group();
    segGroup.position.set(x0, 0, z0);
    segGroup.rotation.y = yaw;
    fortressHillGroup.add(segGroup);

    // Solid trapezoid stone masonry embankment underneath the ramp (extends cleanly to y = -0.3)
    const wallShape = new THREE.Shape();
    wallShape.moveTo(0, -0.3);
    wallShape.lineTo(horizLen, -0.3);
    wallShape.lineTo(horizLen, y1);
    wallShape.lineTo(0, y0);
    wallShape.closePath();
    const wallGeo = trackGeo(
      new THREE.ExtrudeGeometry(wallShape, {
        depth: width + 0.56,
        bevelEnabled: false,
      }),
    );
    // Align extrusion (+Z depth) centered across local X, with local +Z along the travel axis
    wallGeo.rotateY(-Math.PI / 2);
    wallGeo.translate((width + 0.56) * 0.5, 0, 0);
    const wallMesh = new THREE.Mesh(wallGeo, stoneMasonryMat);
    segGroup.add(wallMesh);

    // Sloped road deck plane flush on top of the embankment
    const deckGeo = trackGeo(new THREE.PlaneGeometry(width, slopeLen));
    const uv = deckGeo.attributes.uv;
    const vTiles = Math.max(1, slopeLen / 7.5);
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, uv.getY(i) * vTiles);
    }
    const deckMesh = new THREE.Mesh(deckGeo, roadMat);
    deckMesh.position.set(0, (y0 + y1) * 0.5 + 0.045, horizLen * 0.5);
    deckMesh.rotation.order = 'YXZ';
    deckMesh.rotation.x = -Math.PI / 2 - pitch;
    segGroup.add(deckMesh);
    walkableSurfaces.push(deckMesh);

    // Stone curb shoulders & wooden mountain guardrails climbing both sides of the road
    const railOffset = width * 0.5 + 0.16;
    const postCount = Math.max(3, Math.round(horizLen / 3.2));
    for (const side of [-1, 1] as const) {
      const rx = side * railOffset;
      for (let i = 0; i <= postCount; i++) {
        const frac = i / postCount;
        const pz = horizLen * frac;
        const py = y0 + dy * frac;
        addRoundedBox(segGroup, 0.22, 1.05, 0.22, 0.03, darkWoodMat, rx, py + 0.5, pz, ink);
        if (i % 2 === 1) {
          addSphere(segGroup, 0.16, lampGlowMat, rx, py + 1.12, pz, null);
        }
      }
      // Sloped upper & lower timber rails spanning the entire climb cleanly
      for (const railH of [0.82, 0.44] as const) {
        const railMesh = addRoundedBox(
          segGroup,
          0.1,
          0.11,
          slopeLen,
          0.02,
          woodMat,
          rx,
          (y0 + y1) * 0.5 + railH,
          horizLen * 0.5,
          null,
        );
        railMesh.rotation.x = -pitch;
      }
    }
  };

  // 11B) Trailhead Stone & Timber Gateway at North Valley Highway Turnoff (x = 7.2, z = -43.5)
  const trailheadGate = new THREE.Group();
  trailheadGate.position.set(7.2, 0, fh.leg1.z);
  trailheadGate.rotation.y = Math.PI / 2;
  fortressHillGroup.add(trailheadGate);
  for (const sx of [-2.85, 2.85]) {
    addRoundedBox(trailheadGate, 0.72, 1.1, 0.72, 0.08, stoneMasonryMat, sx, 0.55, 0, ink);
    addCyl(trailheadGate, 0.15, 0.18, 2.75, 10, darkWoodMat, sx, 2.4, 0, ink);
    addCone(trailheadGate, 0.3, 0.32, 10, slateRoofMat, sx, 3.88, 0, ink);
    addSphere(trailheadGate, 0.2, lampGlowMat, sx, 3.32, 0.3, ink);
  }
  addRoundedBox(trailheadGate, 6.2, 0.24, 0.28, 0.05, darkWoodMat, 0, 3.45, 0, ink);
  const trailSignTex = trackTex(
    createBuildingSignTexture('JALUR BUKIT BENTENG', '#fff8e8', '#2c4166', '#5678b0', maxAnisotropy),
  );
  const trailSignMat = makeTownMat({
    colorHex: 0xffffff,
    map: trailSignTex,
    shadowTintHex: 0xb8c0d4,
    flatness: 0.78,
  });
  addRoundedBox(trailheadGate, 4.8, 0.82, 0.2, 0.05, creamMat, 0, 3.96, 0, ink);
  addBox(trailheadGate, 4.5, 0.62, 0.04, trailSignMat, 0, 3.96, 0.12, null);
  const trailBackSign = addBox(trailheadGate, 4.5, 0.62, 0.04, trailSignMat, 0, 3.96, -0.12, null);
  trailBackSign.rotation.y = Math.PI;
  addRoundedBox(trailheadGate, 5.1, 0.14, 0.38, 0.04, slateRoofMat, 0, 4.44, 0, ink);

  // 11C) Leg 1 Uphill Road: Westbound from (7.0, 0, -43.5) up to (-8.0, 3.5, -43.5)
  addSlopedMountainRoad(fh.leg1.startX, 0, fh.leg1.z, fh.leg1.endX, fh.midY, fh.leg1.z, 4.8);

  // 11D) Mid-Hill Scenic Overlook Switchback Bastion (y = 3.5m)
  const ml = fh.midLanding;
  const mlW = ml.maxX - ml.minX;
  const mlD = ml.maxZ - ml.minZ;
  const mlCx = (ml.minX + ml.maxX) * 0.5;
  const mlCz = (ml.minZ + ml.maxZ) * 0.5;
  addRoundedBox(
    fortressHillGroup,
    mlW + 0.5,
    fh.midY + 0.3,
    mlD + 0.5,
    0.08,
    stoneMasonryMat,
    mlCx,
    (fh.midY - 0.3) * 0.5,
    mlCz,
    ink,
  );
  const midDeckMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(mlW, mlD)), sidewalkMat);
  midDeckMesh.rotation.x = -Math.PI / 2;
  midDeckMesh.position.set(mlCx, fh.midY + 0.04, mlCz);
  fortressHillGroup.add(midDeckMesh);
  walkableSurfaces.push(midDeckMesh);
  // Wooden safety balustrades & glowing corner lanterns along South & West panoramic overlook edges
  addRoundedBox(fortressHillGroup, mlW, 0.12, 0.12, 0.02, woodMat, mlCx, fh.midY + 0.84, ml.maxZ - 0.16, null);
  addRoundedBox(fortressHillGroup, mlW, 0.12, 0.12, 0.02, woodMat, mlCx, fh.midY + 0.44, ml.maxZ - 0.16, null);
  addRoundedBox(fortressHillGroup, 0.12, 0.12, mlD, 0.02, woodMat, ml.minX + 0.16, fh.midY + 0.84, mlCz, null);
  addRoundedBox(fortressHillGroup, 0.12, 0.12, mlD, 0.02, woodMat, ml.minX + 0.16, fh.midY + 0.44, mlCz, null);
  for (const [px, pz] of [
    [ml.minX + 0.18, ml.maxZ - 0.18],
    [mlCx, ml.maxZ - 0.18],
    [ml.maxX - 0.18, ml.maxZ - 0.18],
    [ml.minX + 0.18, mlCz],
    [ml.minX + 0.18, ml.minZ + 0.18],
  ] as const) {
    addRoundedBox(fortressHillGroup, 0.24, 1.08, 0.24, 0.03, darkWoodMat, px, fh.midY + 0.52, pz, ink);
  }
  addSphere(fortressHillGroup, 0.2, lampGlowMat, ml.minX + 0.18, fh.midY + 1.18, ml.maxZ - 0.18, null);

  // 11E) Leg 2 Uphill Road: Northbound from (-11.0, 3.5, -46.5) up to Summit Forecourt (-11.0, 7.0, -57.5)
  addSlopedMountainRoad(fh.leg2.x, fh.midY, fh.leg2.startZ, fh.leg2.x, fh.summitY, fh.leg2.endZ, 4.8);

  // 11F) Summit Forecourt Bastion & Hilltop Fortress Courtyard (y = 7.0m)
  const sf = fh.summitForecourt;
  const sfW = sf.maxX - sf.minX;
  const sfD = sf.maxZ - sf.minZ;
  const sfCx = (sf.minX + sf.maxX) * 0.5;
  const sfCz = (sf.minZ + sf.maxZ) * 0.5;
  addRoundedBox(
    fortressHillGroup,
    sfW + 0.6,
    fh.summitY + 0.3,
    sfD + 0.6,
    0.08,
    stoneMasonryMat,
    sfCx,
    (fh.summitY - 0.3) * 0.5,
    sfCz,
    ink,
  );
  const summitForecourtMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(sfW, sfD)), sidewalkMat);
  summitForecourtMesh.rotation.x = -Math.PI / 2;
  summitForecourtMesh.position.set(sfCx, fh.summitY + 0.045, sfCz);
  fortressHillGroup.add(summitForecourtMesh);
  walkableSurfaces.push(summitForecourtMesh);

  // Low stone panoramic curb on East overlook (unobstructed vista for camera & Popo) + timber railing along North edge
  addRoundedBox(fortressHillGroup, 0.34, 0.32, sfD - 0.5, 0.05, stoneMasonryMat, sf.maxX - 0.18, fh.summitY + 0.18, sfCz, ink);
  addRoundedBox(fortressHillGroup, sfW, 0.12, 0.12, 0.02, woodMat, sfCx, fh.summitY + 0.84, sf.minZ + 0.18, null);
  addRoundedBox(fortressHillGroup, sfW, 0.12, 0.12, 0.02, woodMat, sfCx, fh.summitY + 0.44, sf.minZ + 0.18, null);
  for (const [px, pz] of [
    [sf.maxX - 0.18, sf.minZ + 0.18],
    [sf.maxX - 0.18, sf.maxZ - 0.18],
    [sfCx, sf.minZ + 0.18],
  ] as const) {
    addRoundedBox(fortressHillGroup, 0.28, 1.08, 0.28, 0.04, darkWoodMat, px, fh.summitY + 0.52, pz, ink);
  }
  addSphere(fortressHillGroup, 0.22, lampGlowMat, sf.maxX - 0.18, fh.summitY + 1.18, sf.minZ + 0.18, null);
  addSphere(fortressHillGroup, 0.22, lampGlowMat, sf.maxX - 0.18, fh.summitY + 1.18, sf.maxZ - 0.18, null);

  // Elevated Mountain Fortress Plaza perched on top of the Hill Summit (y = 7.0m)!
  const fortressPlazaGroup = new THREE.Group();
  fortressPlazaGroup.name = 'town3d_mountain_fortress_plaza';
  fortressPlazaGroup.position.set(
    TOWN3D_FORTRESS_SPOT.x,
    TOWN3D_FORTRESS_SPOT.elevationY,
    TOWN3D_FORTRESS_SPOT.z,
  );
  root.add(fortressPlazaGroup);

  // Broad stone castle crown deck crowning the hilltop summit
  const summitCrown = addCyl(
    fortressPlazaGroup,
    fh.summitRadius - 0.15,
    fh.summitRadius + 0.45,
    0.26,
    36,
    stoneMasonryMat,
    0,
    0.04,
    0,
    ink,
  );
  walkableSurfaces.push(summitCrown);

  // Grand stone & timber hilltop gateway facing East (+X) toward the Summit Forecourt
  const fortressGate = new THREE.Group();
  fortressGate.position.set(12.2, 0, 0);
  fortressGate.rotation.y = Math.PI / 2;
  fortressPlazaGroup.add(fortressGate);

  for (const sx of [-3.5, 3.5]) {
    addRoundedBox(fortressGate, 0.86, 1.35, 0.86, 0.08, stoneMasonryMat, sx, 0.68, 0, ink);
    addCyl(fortressGate, 0.18, 0.22, 3.0, 10, darkWoodMat, sx, 2.75, 0, ink);
    addCone(fortressGate, 0.34, 0.36, 10, slateRoofMat, sx, 4.35, 0, ink);
    addSphere(fortressGate, 0.24, lampGlowMat, sx, 3.75, 0.36, ink);
  }
  addRoundedBox(fortressGate, 7.6, 0.28, 0.34, 0.06, darkWoodMat, 0, 3.88, 0, ink);
  const fortressSignTex = trackTex(
    createBuildingSignTexture('BENTENG GUNUNG UTARA', '#fff8e8', '#2c4166', '#5678b0', maxAnisotropy),
  );
  const fortressSignMat = makeTownMat({
    colorHex: 0xffffff,
    map: fortressSignTex,
    shadowTintHex: 0xb8c0d4,
    flatness: 0.78,
  });
  addRoundedBox(fortressGate, 5.4, 0.94, 0.22, 0.06, creamMat, 0, 4.46, 0, ink);
  addBox(fortressGate, 5.1, 0.72, 0.04, fortressSignMat, 0, 4.46, 0.13, null);
  const fortressBackSign = addBox(fortressGate, 5.1, 0.72, 0.04, fortressSignMat, 0, 4.46, -0.13, null);
  fortressBackSign.rotation.y = Math.PI;
  addRoundedBox(fortressGate, 5.8, 0.16, 0.44, 0.04, slateRoofMat, 0, 5.0, 0, ink);

  const mountainFortressAnchor = new THREE.Group();
  mountainFortressAnchor.name = 'town3d_mountain_fortress_anchor';
  // Lightweight stylized castle silhouette preview shown cleanly until the optimized GLB finishes mounting
  const fortressPreview = new THREE.Group();
  fortressPreview.name = 'town3d_fortress_preview_silhouette';
  addRoundedBox(fortressPreview, 11.5, 4.8, 10.2, 0.1, stoneMasonryMat, 0, 2.5, 0, null);
  for (const [tx, tz] of [
    [-4.8, -4.2],
    [4.8, -4.2],
    [-4.8, 4.2],
    [4.8, 4.2],
  ] as const) {
    addCyl(fortressPreview, 1.55, 1.7, 7.2, 10, stoneMasonryMat, tx, 3.7, tz, null);
    addCone(fortressPreview, 2.15, 3.1, 10, slateRoofMat, tx, 8.75, tz, null);
  }
  mountainFortressAnchor.add(fortressPreview);
  fortressPlazaGroup.add(mountainFortressAnchor);

  // ---- 10. 15 ENTERABLE STORYBOOK HOUSE GLB MODELS RIGHT BESIDE RUMAH HALO ----
  const storybookHousesGroup = new THREE.Group();
  storybookHousesGroup.name = 'town3d_storybook_glb_houses';
  root.add(storybookHousesGroup);

  const storybookHouseAnchors = new Map<string, THREE.Group>();
  interface StorybookHouseRuntimeEntry {
    spot: (typeof TOWN3D_STORYBOOK_HOUSE_SPOTS)[number];
    lotGroup: THREE.Group;
    preview: THREE.Group;
    glbObj: THREE.Object3D | null;
    roofGroup: THREE.Group | null;
    doorGroup: THREE.Group | null;
    interiorBounds: TownStorybookHouseInteriorBounds;
  }
  const storybookHouseLodEntries = new Map<string, StorybookHouseRuntimeEntry>();
  let activeOpenHouseId: string | null = null;
  let activeOpenViewMode: StorybookHouseViewMode = 'interior';
  let savedRootVisibility: Map<THREE.Object3D, boolean> | null = null;
  let savedStoryGroupVisibility: Map<THREE.Object3D, boolean> | null = null;
  const STORYBOOK_HOUSE_LOD_RADIUS = 66;
  const updateStorybookHouseLods = (px: number, pz: number) => {
    for (const entry of storybookHouseLodEntries.values()) {
      if (!entry.glbObj) continue;
      const isEntered = activeOpenHouseId === entry.spot.id;
      const dist = Math.hypot(entry.spot.x - px, entry.spot.z - pz);
      const showGlb = isEntered || dist <= STORYBOOK_HOUSE_LOD_RADIUS;
      entry.glbObj.visible = showGlb;
      entry.preview.visible = !showGlb;
    }
  };
  const applyStorybookHouseOpenVisuals = () => {
    const keepVisibleOnRoot = new Set<THREE.Object3D>([
      skyDome,
      sunRig,
      moonRig,
      cloudGroup,
      terrainGroup,
      storybookHousesGroup,
      playerShadowMesh,
    ]);

    if (activeOpenHouseId) {
      if (!savedRootVisibility) {
        savedRootVisibility = new Map();
        for (const child of root.children) {
          savedRootVisibility.set(child, child.visible);
        }
      }
      for (const child of root.children) {
        if (!keepVisibleOnRoot.has(child)) {
          child.visible = false;
        }
      }
      if (!savedStoryGroupVisibility) {
        savedStoryGroupVisibility = new Map();
        for (const child of storybookHousesGroup.children) {
          savedStoryGroupVisibility.set(child, child.visible);
        }
      }
      const activeEntry = storybookHouseLodEntries.get(activeOpenHouseId);
      for (const child of storybookHousesGroup.children) {
        child.visible = Boolean(activeEntry && child === activeEntry.lotGroup);
      }
    } else {
      if (savedRootVisibility) {
        for (const [child, wasVisible] of savedRootVisibility.entries()) {
          child.visible = wasVisible;
        }
        savedRootVisibility = null;
      }
      if (savedStoryGroupVisibility) {
        for (const [child, wasVisible] of savedStoryGroupVisibility.entries()) {
          child.visible = wasVisible;
        }
        savedStoryGroupVisibility = null;
      }
    }

    for (const entry of storybookHouseLodEntries.values()) {
      const isOpen = activeOpenHouseId === entry.spot.id;
      const targetScale = isOpen ? STORYBOOK_INTERIOR_SCALE : 1;
      if (Math.abs(entry.lotGroup.scale.x - targetScale) > 1e-4) {
        entry.lotGroup.scale.setScalar(targetScale);
        entry.lotGroup.updateMatrix();
        entry.lotGroup.updateMatrixWorld(true);
      }
      if (entry.roofGroup) {
        // Keep roof/ceiling on in `interior` (Dalam) & `exterior` (Bentuk Rumah), lift cleanly in `floorplan` (Denah)
        entry.roofGroup.visible = isOpen ? activeOpenViewMode !== 'floorplan' : true;
      }
      if (entry.doorGroup) {
        // Keep doorways wide open in `interior` (Dalam) and `floorplan` (Denah) so rooms connect seamlessly
        entry.doorGroup.visible = isOpen ? activeOpenViewMode === 'exterior' : true;
      }
      if (isOpen && entry.glbObj) {
        entry.glbObj.visible = true;
        entry.preview.visible = false;
      }
    }
  };
  const setStorybookHouseOpen = (
    houseId: string | null,
    viewModeOrRoofOpen: StorybookHouseViewMode | boolean,
  ) => {
    activeOpenHouseId = houseId;
    if (typeof viewModeOrRoofOpen === 'boolean') {
      activeOpenViewMode = viewModeOrRoofOpen ? 'floorplan' : 'exterior';
    } else {
      activeOpenViewMode = viewModeOrRoofOpen;
    }
    applyStorybookHouseOpenVisuals();
    updateStorybookHouseLods(lastPlayerPos.x, lastPlayerPos.z);
  };
  const getStorybookHouseInteriorBounds = (houseId: string): TownStorybookHouseInteriorBounds => {
    const entry = storybookHouseLodEntries.get(houseId);
    const spot =
      entry?.spot ?? TOWN3D_STORYBOOK_HOUSE_SPOTS.find((item) => item.id === houseId) ?? null;
    const base = entry
      ? entry.interiorBounds
      : spot
        ? getDefaultStorybookHouseInteriorBounds(spot)
        : {
            houseId,
            minX: -3,
            maxX: 3,
            minZ: -3,
            maxZ: 3,
            floorY: 0.25,
            ceilingY: 2.35,
            spawnX: 0,
            spawnZ: 0,
            rooms: [
              {
                id: 'ruang_utama',
                label: 'Ruang Utama',
                minX: -3,
                maxX: 3,
                minZ: -3,
                maxZ: 3,
                centerX: 0,
                centerZ: 0,
                floorY: 0.25,
              },
            ],
          };
    if (spot && activeOpenHouseId === houseId) {
      return scaleStorybookHouseInteriorBounds(base, spot, STORYBOOK_INTERIOR_SCALE);
    }
    return base;
  };

  // Cozy sandstone garden footpath connecting Rumah Halo directly to its neighbor house rows
  for (const lane of [
    {x: -32.2, z: -24.0, w: 3.4, d: 2.2},
    {x: -51.6, z: -30.3, w: 33.0, d: 2.2},
    {x: -52.4, z: 25.8, w: 34.0, d: 2.2},
  ]) {
    arch.addRoundedSidewalkApron(
      storybookHousesGroup,
      lane.w,
      lane.d,
      0.08,
      sidewalkMat,
      lane.x,
      0.025,
      lane.z,
      0.75,
    );
  }

  for (const spot of TOWN3D_STORYBOOK_HOUSE_SPOTS) {
    const lotGroup = new THREE.Group();
    lotGroup.name = `town3d_lot_${spot.id}`;
    lotGroup.position.set(spot.x, 0, spot.z);
    storybookHousesGroup.add(lotGroup);

    // Softly rounded warm sandstone garden patio slab grounding each GLB house flush onto the meadow
    arch.addRoundedSidewalkApron(
      lotGroup,
      spot.width + 1.35,
      spot.depth + 1.35,
      0.11,
      sidewalkMat,
      0,
      0.035,
      0,
      1.18,
    );
    arch.addCastShadow(
      lotGroup,
      0.85,
      0.75,
      spot.width * 0.56,
      spot.depth * 0.56,
      0.095,
      0.66,
    );

    // Welcoming pulsing golden entrance ring right in front of each neighbor house so players know it can be entered!
    const entranceRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.95, 1.32, 24)),
      entranceRingMat,
    );
    entranceRing.rotation.x = -Math.PI / 2;
    entranceRing.position.set(spot.entranceX, 0.088, spot.entranceZ);
    storybookHousesGroup.add(entranceRing);
    entranceRings.push(entranceRing);

    // Sleek low wooden garden plaque tucked neatly at the outer front corner (never blocking windows or road gates!)
    const signDx = spot.entranceX - spot.x;
    const signDz = spot.entranceZ - spot.z;
    const signDist = Math.max(0.001, Math.hypot(signDx, signDz));
    const dirX = signDx / signDist;
    const dirZ = signDz / signDist;
    const perpX = -dirZ;
    const perpZ = dirX;
    const frontHalf = Math.abs(dirZ) > Math.abs(dirX) ? spot.depth * 0.5 : spot.width * 0.5;
    const sideHalf = Math.abs(dirZ) > Math.abs(dirX) ? spot.width * 0.5 : spot.depth * 0.5;
    const signPosX = dirX * (frontHalf + 0.42) + perpX * (sideHalf - 0.35);
    const signPosZ = dirZ * (frontHalf + 0.42) + perpZ * (sideHalf - 0.35);
    const signHolder = new THREE.Group();
    signHolder.position.set(signPosX, 0, signPosZ);
    signHolder.rotation.y = Math.atan2(dirX, dirZ);
    addCyl(signHolder, 0.05, 0.065, 0.78, 8, darkWoodMat, -0.46, 0.39, 0, ink);
    addCyl(signHolder, 0.05, 0.065, 0.78, 8, darkWoodMat, 0.46, 0.39, 0, ink);
    addLandmarkSignboard(
      signHolder,
      spot.shortLabel.toUpperCase(),
      0,
      0.66,
      0.03,
      1.36,
      0.34,
      '#fffaf0',
      '#4a3428',
      spot.accentHex,
    );
    lotGroup.add(signHolder);

    const anchor = new THREE.Group();
    anchor.name = `town3d_anchor_${spot.id}`;
    // Lightweight soft pastel garden cottage silhouette shown cleanly until the GLB streams in (and at far LOD)
    const preview = new THREE.Group();
    preview.name = `town3d_preview_${spot.id}`;
    arch.addStorybookBuildingBody(preview, spot.width * 0.68, 2.8, spot.depth * 0.64, creamWallMat, 0, 1.48, 0, {
      cornerRadius: 0.52,
      wallBow: 0.015,
      topTaper: 0.04,
    });
    arch.addGableRoof(preview, 0, 2.9, 0, spot.width * 0.7, spot.depth * 0.66, 1.65, coralRoofMat, creamWallMat, creamMat, {
      overhang: 0.42,
      archBulge: 0.3,
    });
    lotGroup.add(preview);
    lotGroup.add(anchor);
    storybookHouseAnchors.set(spot.id, anchor);
    storybookHouseLodEntries.set(spot.id, {
      spot,
      lotGroup,
      preview,
      glbObj: null,
      roofGroup: null,
      doorGroup: null,
      interiorBounds: getDefaultStorybookHouseInteriorBounds(spot),
    });
  }

  const mountedResourceBuckets = new Map<
    string,
    {geos: Set<THREE.BufferGeometry>; mats: Set<THREE.Material>; texs: Set<THREE.Texture>}
  >();

  const disposeMountedBucket = (bucketKey: string) => {
    const bucket = mountedResourceBuckets.get(bucketKey);
    if (!bucket) return;
    for (const tex of bucket.texs) tex.dispose();
    for (const mat of bucket.mats) mat.dispose();
    for (const geo of bucket.geos) geo.dispose();
    mountedResourceBuckets.delete(bucketKey);
  };

  const disposeAllMountedExternalResources = () => {
    for (const key of Array.from(mountedResourceBuckets.keys())) {
      disposeMountedBucket(key);
    }
  };

  const mountGroundedTownGlb = (
    bucketKey: string,
    anchor: THREE.Group,
    modelRoot: THREE.Object3D,
    meshName: string,
    targetSpan: number,
    rotY: number,
    floorElevationY: number,
  ) => {
    while (anchor.children.length > 0) {
      anchor.remove(anchor.children[0]);
    }
    disposeMountedBucket(bucketKey);

    const bucket = {
      geos: new Set<THREE.BufferGeometry>(),
      mats: new Set<THREE.Material>(),
      texs: new Set<THREE.Texture>(),
    };
    mountedResourceBuckets.set(bucketKey, bucket);

    modelRoot.name = meshName;
    modelRoot.position.set(0, 0, 0);
    modelRoot.rotation.set(0, rotY, 0);
    modelRoot.scale.set(1, 1, 1);
    modelRoot.updateMatrixWorld(true);

    const rawBox = new THREE.Box3().setFromObject(modelRoot);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const maxHoriz = Math.max(rawSize.x, rawSize.z, 0.001);
    const uniformScale = targetSpan / maxHoriz;
    modelRoot.scale.setScalar(uniformScale);
    modelRoot.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(modelRoot);
    const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
    // Pivot bottom-center flush on the plaza/quay deck
    modelRoot.position.set(
      -scaledCenter.x,
      -scaledBox.min.y + floorElevationY,
      -scaledCenter.z,
    );

    const replacedSourceMats = new Set<THREE.Material>();
    const keptTextures = new Set<THREE.Texture>();
    const unusedSourceTextures = new Set<THREE.Texture>();
    const lambertCache = new Map<THREE.Material, THREE.Material>();
    const maxGlbAniso = Math.min(4, Math.max(1, maxAnisotropy));

    const convertToLightweightStorybookMat = (mat: THREE.Material): THREE.Material => {
      const cached = lambertCache.get(mat);
      if (cached) return cached;

      const std = mat as THREE.MeshStandardMaterial;
      if (std.isMeshStandardMaterial || (mat as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
        const baseMap = std.map ?? null;
        if (baseMap) {
          baseMap.colorSpace = THREE.SRGBColorSpace;
          baseMap.minFilter = THREE.LinearMipmapLinearFilter;
          baseMap.magFilter = THREE.LinearFilter;
          baseMap.anisotropy = maxGlbAniso;
          baseMap.needsUpdate = true;
          keptTextures.add(baseMap);
          bucket.texs.add(baseMap);
        }
        // Track unused heavy PBR secondary maps for immediate VRAM disposal
        for (const extraTex of [
          std.normalMap,
          std.roughnessMap,
          std.metalnessMap,
          std.aoMap,
          std.bumpMap,
          std.displacementMap,
        ]) {
          if (extraTex) unusedSourceTextures.add(extraTex);
        }
        const emissiveMap = std.emissiveMap ?? null;
        if (emissiveMap) {
          emissiveMap.colorSpace = THREE.SRGBColorSpace;
          keptTextures.add(emissiveMap);
          bucket.texs.add(emissiveMap);
        }

        const lambert = new THREE.MeshLambertMaterial({
          name: std.name,
          color: std.color ? std.color.clone() : new THREE.Color(0xffffff),
          map: baseMap,
          emissive: std.emissive && std.emissive.getHex() !== 0 ? std.emissive.clone() : new THREE.Color(0x1b1714),
          emissiveMap,
          emissiveIntensity: std.emissiveMap ? Math.max(0.5, std.emissiveIntensity ?? 1) : 0.42,
          transparent: Boolean(std.transparent),
          opacity: typeof std.opacity === 'number' ? std.opacity : 1,
          alphaTest: typeof std.alphaTest === 'number' ? std.alphaTest : 0,
          side: std.side,
          vertexColors: Boolean(std.vertexColors),
        });
        lambertCache.set(mat, lambert);
        replacedSourceMats.add(mat);
        bucket.mats.add(lambert);
        return lambert;
      }

      bucket.mats.add(mat);
      const basic = mat as THREE.MeshBasicMaterial;
      if (basic.map) {
        basic.map.colorSpace = THREE.SRGBColorSpace;
        basic.map.anisotropy = maxGlbAniso;
        keptTextures.add(basic.map);
        bucket.texs.add(basic.map);
      }
      lambertCache.set(mat, mat);
      return mat;
    };

    modelRoot.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = true;
        if (mesh.geometry) {
          bucket.geos.add(mesh.geometry);
        }
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => (m ? convertToLightweightStorybookMat(m) : m));
        } else if (mesh.material) {
          mesh.material = convertToLightweightStorybookMat(mesh.material);
        }
      }
    });

    // Free replaced PBR materials & unused secondary texture maps immediately from GPU memory
    for (const oldTex of unusedSourceTextures) {
      if (!keptTextures.has(oldTex)) {
        oldTex.dispose();
      }
    }
    for (const oldMat of replacedSourceMats) {
      oldMat.dispose();
    }

    anchor.add(modelRoot);
    // Freeze static world transform matrices across the GLB hierarchy to eliminate per-frame matrix updates
    modelRoot.updateMatrixWorld(true);
    modelRoot.traverse((obj) => {
      obj.matrixAutoUpdate = false;
      obj.updateMatrix();
    });
  };

  const mountHarborMarketplaceModel = (modelRoot: THREE.Object3D) => {
    mountGroundedTownGlb(
      'harbor',
      harborMarketplaceAnchor,
      modelRoot,
      'town3d_sunset_harbor_marketplace_glb',
      24.5,
      Math.PI,
      0.11,
    );
  };

  const mountDinoParkModel = (modelRoot: THREE.Object3D) => {
    mountGroundedTownGlb(
      'dino_park',
      dinoParkAnchor,
      modelRoot,
      'town3d_rainbow_dino_park_glb',
      21.5,
      -Math.PI / 2,
      0.1,
    );
  };

  const mountMountainFortressModel = (modelRoot: THREE.Object3D) => {
    mountGroundedTownGlb(
      'fortress',
      mountainFortressAnchor,
      modelRoot,
      'town3d_mountain_fortress_glb',
      21.2,
      Math.PI / 2,
      0.14,
    );
  };

  const mountStorybookHouseModel = (houseId: string, modelRoot: THREE.Object3D) => {
    const spot = TOWN3D_STORYBOOK_HOUSE_SPOTS.find((item) => item.id === houseId);
    const anchor = storybookHouseAnchors.get(houseId);
    const lodEntry = storybookHouseLodEntries.get(houseId);
    if (!spot || !anchor) return;

    const bucketKey = `storybook_house_${spot.id}`;
    while (anchor.children.length > 0) {
      anchor.remove(anchor.children[0]);
    }
    disposeMountedBucket(bucketKey);

    // Check if the GLB uses purely untextured solid materials (all 15 custom storybook houses have 0 images).
    // Merging 50-102 solid-material sub-meshes into 1 opaque (+ 1 optional transparent) vertex-colored Mesh
    // slashes draw calls by ~65x while preserving 100% of silhouette, lighting, and material colors!
    let hasTexturedMesh = false;
    modelRoot.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh) return;
      const matsArr = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of matsArr) {
        const std = mat as THREE.MeshStandardMaterial | undefined;
        if (std && (std.map || std.emissiveMap)) {
          hasTexturedMesh = true;
        }
      }
    });

    if (hasTexturedMesh) {
      mountGroundedTownGlb(
        bucketKey,
        anchor,
        modelRoot,
        `town3d_glb_${spot.id}`,
        spot.targetSpan,
        spot.facingYaw,
        0.08,
      );
      if (lodEntry) {
        lodEntry.glbObj = modelRoot;
        updateStorybookHouseLods(lastPlayerPos.x, lastPlayerPos.z);
      }
      return;
    }

    const bucket = {
      geos: new Set<THREE.BufferGeometry>(),
      mats: new Set<THREE.Material>(),
      texs: new Set<THREE.Texture>(),
    };
    mountedResourceBuckets.set(bucketKey, bucket);

    // Normalize scale, orientation, and bottom-center ground alignment
    modelRoot.position.set(0, 0, 0);
    modelRoot.rotation.set(0, spot.facingYaw, 0);
    modelRoot.scale.set(1, 1, 1);
    modelRoot.updateMatrixWorld(true);

    const rawBox = new THREE.Box3().setFromObject(modelRoot);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const maxHoriz = Math.max(rawSize.x, rawSize.z, 0.001);
    modelRoot.scale.setScalar(spot.targetSpan / maxHoriz);
    modelRoot.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(modelRoot);
    const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
    modelRoot.position.set(
      -scaledCenter.x,
      -scaledBox.min.y + 0.08,
      -scaledCenter.z,
    );
    modelRoot.updateMatrixWorld(true);

    interface MergedChunk {
      pos: Float32Array;
      norm: Float32Array;
      col: Float32Array;
      vertexCount: number;
    }
    const bodyOpaqueChunks: MergedChunk[] = [];
    const bodyTransChunks: MergedChunk[] = [];
    const roofOpaqueChunks: MergedChunk[] = [];
    const roofTransChunks: MergedChunk[] = [];
    const doorOpaqueChunks: MergedChunk[] = [];
    const doorTransChunks: MergedChunk[] = [];
    const sourceGeos = new Set<THREE.BufferGeometry>();
    const sourceMats = new Set<THREE.Material>();
    const tmpV = new THREE.Vector3();
    const tmpN = new THREE.Vector3();
    const normalMat = new THREE.Matrix3();
    const fallbackCol = new THREE.Color(0xf4ead8);

    // Measure ground-floor Lantai bounding box & per-room zones so Popo walks flush inside spacious rooms!
    let floorMinX = Infinity;
    let floorMaxX = -Infinity;
    let floorMinZ = Infinity;
    let floorMaxZ = -Infinity;
    let bodyWallMaxY = -Infinity;
    const groundFloorYs: number[] = [];
    const measuredRooms: StorybookHouseRoomZone[] = [];
    const rawFurnitureCandidates: Array<{
      minX: number;
      maxX: number;
      minY: number;
      maxY: number;
      minZ: number;
      maxZ: number;
    }> = [];

    const getObjectHierarchyPath = (obj: THREE.Object3D): string[] => {
      const names: string[] = [];
      let cur: THREE.Object3D | null = obj;
      while (cur && cur !== modelRoot) {
        if (cur.name) names.push(cur.name);
        cur = cur.parent;
      }
      return names;
    };

    const classifyStorybookPart = (names: string[], obj: THREE.Object3D): 'roof' | 'door' | 'body' => {
      const joined = names.join('/');
      if (
        /(\/|^)(Atap|Tingkat_Atas)(\/|$)|atap|cerobong|tutup_teko|mahkota_nanas|kubah|selimut_salju/i.test(
          joined,
        )
      ) {
        return 'roof';
      }
      const selfName = obj.name || '';
      const parentName = obj.parent?.name || '';
      if (
        (/^pintu_/i.test(selfName) || /^pintu_/i.test(parentName)) &&
        !/pintu_dan_jendela|kusen/i.test(selfName) &&
        !/pintu_dan_jendela|kusen/i.test(parentName)
      ) {
        return 'door';
      }
      return 'body';
    };

    // Find the canonical ground-floor room name from top-down `Lantai_<Room>` group (avoids split primitive names like Lantai_Melebar)
    const findGroundFloorRoomName = (names: string[]): string | null => {
      const joined = names.join('/');
      if (/atas|loteng|observasi|ambang|fondasi|teras|beranda|tangga|balkon/i.test(joined)) {
        return null;
      }
      for (let i = names.length - 1; i >= 0; i--) {
        const n = names[i];
        if (/^Lantai_[A-Za-z]/i.test(n) && !/^Lantai_Melebar/i.test(n)) {
          return n.replace(/_Mesh(_\d+)?$/i, '');
        }
      }
      return null;
    };

    modelRoot.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry) return;
      const geo = mesh.geometry;
      sourceGeos.add(geo);
      const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
      if (!posAttr || posAttr.count === 0) return;

      if (!geo.attributes.normal) {
        geo.computeVertexNormals();
      }
      const normAttr = geo.attributes.normal as THREE.BufferAttribute;
      const idxAttr = geo.index;
      const matsArr = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of matsArr) {
        if (m) sourceMats.add(m);
      }
      const primaryMat = matsArr[0] as THREE.MeshStandardMaterial | undefined;
      const baseColor = primaryMat?.color ?? fallbackCol;
      const isTransparent = Boolean(
        primaryMat && (primaryMat.transparent || (typeof primaryMat.opacity === 'number' && primaryMat.opacity < 0.98)),
      );
      const colAttr = geo.attributes.color as THREE.BufferAttribute | undefined;

      const vertexCount = idxAttr ? idxAttr.count : posAttr.count;
      if (vertexCount === 0) return;

      const hierarchyNames = getObjectHierarchyPath(mesh);
      const hierarchyPath = hierarchyNames.join('/');
      const part = classifyStorybookPart(hierarchyNames, mesh);
      const floorRoomRawName = part === 'body' ? findGroundFloorRoomName(hierarchyNames) : null;
      const trackFloor = Boolean(floorRoomRawName);
      const isWallMesh = part === 'body' && /tembok|dinding/i.test(hierarchyPath);
      const isNonObstacleSurface =
        trackFloor ||
        isWallMesh ||
        /karpet|rug|tikar|keset|alas|lantai|fondasi|jendela|kusen|bingkai|lampu|gantung|plafon|langit|pilar|kolom|tiang|list|plint|hiasan_dinding|lukisan|pigura|tirai|gorden|eksterior|taman|bunga|rumput|pagar/i.test(
          hierarchyPath,
        );
      let meshMinX = Infinity;
      let meshMaxX = -Infinity;
      let meshMinZ = Infinity;
      let meshMaxZ = -Infinity;
      let meshMinY = Infinity;
      let meshMaxY = -Infinity;

      const outPos = new Float32Array(vertexCount * 3);
      const outNorm = new Float32Array(vertexCount * 3);
      const outCol = new Float32Array(vertexCount * 3);

      normalMat.getNormalMatrix(mesh.matrixWorld);
      for (let i = 0; i < vertexCount; i++) {
        const vi = idxAttr ? idxAttr.getX(i) : i;
        tmpV.fromBufferAttribute(posAttr, vi).applyMatrix4(mesh.matrixWorld);
        outPos[i * 3] = tmpV.x;
        outPos[i * 3 + 1] = tmpV.y;
        outPos[i * 3 + 2] = tmpV.z;

        if (tmpV.x < meshMinX) meshMinX = tmpV.x;
        if (tmpV.x > meshMaxX) meshMaxX = tmpV.x;
        if (tmpV.z < meshMinZ) meshMinZ = tmpV.z;
        if (tmpV.z > meshMaxZ) meshMaxZ = tmpV.z;
        if (tmpV.y < meshMinY) meshMinY = tmpV.y;
        if (tmpV.y > meshMaxY) meshMaxY = tmpV.y;

        if (trackFloor) {
          if (tmpV.x < floorMinX) floorMinX = tmpV.x;
          if (tmpV.x > floorMaxX) floorMaxX = tmpV.x;
          if (tmpV.z < floorMinZ) floorMinZ = tmpV.z;
          if (tmpV.z > floorMaxZ) floorMaxZ = tmpV.z;
        }
        if (isWallMesh && tmpV.y > bodyWallMaxY) {
          bodyWallMaxY = tmpV.y;
        }

        tmpN.fromBufferAttribute(normAttr, vi).applyMatrix3(normalMat).normalize();
        outNorm[i * 3] = tmpN.x;
        outNorm[i * 3 + 1] = tmpN.y;
        outNorm[i * 3 + 2] = tmpN.z;

        if (colAttr) {
          outCol[i * 3] = baseColor.r * colAttr.getX(vi);
          outCol[i * 3 + 1] = baseColor.g * colAttr.getY(vi);
          outCol[i * 3 + 2] = baseColor.b * colAttr.getZ(vi);
        } else {
          outCol[i * 3] = baseColor.r;
          outCol[i * 3 + 1] = baseColor.g;
          outCol[i * 3 + 2] = baseColor.b;
        }
      }

      if (trackFloor && floorRoomRawName && Number.isFinite(meshMaxY)) {
        groundFloorYs.push(meshMaxY);
        const spanX = meshMaxX - meshMinX;
        const spanZ = meshMaxZ - meshMinZ;
        if (spanX > 0.65 && spanZ > 0.65) {
          const label = formatStorybookRoomLabel(floorRoomRawName);
          const roomId =
            label
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '_')
              .replace(/^_|_$/g, '') || `room_${measuredRooms.length + 1}`;
          measuredRooms.push({
            id: roomId,
            label,
            minX: spot.x + meshMinX,
            maxX: spot.x + meshMaxX,
            minZ: spot.z + meshMinZ,
            maxZ: spot.z + meshMaxZ,
            centerX: spot.x + (meshMinX + meshMaxX) * 0.5,
            centerZ: spot.z + (meshMinZ + meshMaxZ) * 0.5,
            floorY: Math.max(0.12, Math.min(2.6, meshMaxY)),
          });
        }
      } else if (
        part === 'body' &&
        !isNonObstacleSurface &&
        Number.isFinite(meshMinX) &&
        meshMaxX - meshMinX > 0.14 &&
        meshMaxX - meshMinX < 4.8 &&
        meshMaxZ - meshMinZ > 0.14 &&
        meshMaxZ - meshMinZ < 4.8
      ) {
        rawFurnitureCandidates.push({
          minX: spot.x + meshMinX,
          maxX: spot.x + meshMaxX,
          minY: meshMinY,
          maxY: meshMaxY,
          minZ: spot.z + meshMinZ,
          maxZ: spot.z + meshMaxZ,
        });
      }

      const chunk = {pos: outPos, norm: outNorm, col: outCol, vertexCount};
      if (part === 'roof') {
        if (isTransparent) roofTransChunks.push(chunk);
        else roofOpaqueChunks.push(chunk);
      } else if (part === 'door') {
        if (isTransparent) doorTransChunks.push(chunk);
        else doorOpaqueChunks.push(chunk);
      } else {
        if (isTransparent) bodyTransChunks.push(chunk);
        else bodyOpaqueChunks.push(chunk);
      }
    });

    const buildMergedMesh = (chunks: MergedChunk[], transparent: boolean): THREE.Mesh | null => {
      if (chunks.length === 0) return null;
      let totalVerts = 0;
      for (const c of chunks) totalVerts += c.vertexCount;
      const mergedPos = new Float32Array(totalVerts * 3);
      const mergedNorm = new Float32Array(totalVerts * 3);
      const mergedCol = new Float32Array(totalVerts * 3);
      let offset = 0;
      for (const c of chunks) {
        mergedPos.set(c.pos, offset);
        mergedNorm.set(c.norm, offset);
        mergedCol.set(c.col, offset);
        offset += c.vertexCount * 3;
      }
      const mergedGeo = new THREE.BufferGeometry();
      mergedGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
      mergedGeo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
      mergedGeo.setAttribute('color', new THREE.BufferAttribute(mergedCol, 3));
      mergedGeo.computeBoundingBox();
      mergedGeo.computeBoundingSphere();
      bucket.geos.add(mergedGeo);

      const mergedMat = new THREE.MeshLambertMaterial({
        color: 0xeae3da,
        vertexColors: true,
        emissive: new THREE.Color(0x1a1614),
        emissiveIntensity: 0.16,
        transparent,
        opacity: transparent ? 0.52 : 1,
        depthWrite: !transparent,
        side: THREE.DoubleSide,
      });
      bucket.mats.add(mergedMat);

      const mesh = new THREE.Mesh(mergedGeo, mergedMat);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      return mesh;
    };

    // Replace raw multi-mesh children inside modelRoot with baked body + toggleable roof & door groups
    while (modelRoot.children.length > 0) {
      modelRoot.remove(modelRoot.children[0]);
    }
    modelRoot.name = `town3d_glb_${spot.id}`;
    modelRoot.position.set(0, 0, 0);
    modelRoot.rotation.set(0, 0, 0);
    modelRoot.scale.set(1, 1, 1);

    const bodyOpaqueMesh = buildMergedMesh(bodyOpaqueChunks, false);
    if (bodyOpaqueMesh) modelRoot.add(bodyOpaqueMesh);
    const bodyTransMesh = buildMergedMesh(bodyTransChunks, true);
    if (bodyTransMesh) modelRoot.add(bodyTransMesh);

    const roofGroup = new THREE.Group();
    roofGroup.name = `town3d_roof_${spot.id}`;
    const roofOpaqueMesh = buildMergedMesh(roofOpaqueChunks, false);
    if (roofOpaqueMesh) roofGroup.add(roofOpaqueMesh);
    const roofTransMesh = buildMergedMesh(roofTransChunks, true);
    if (roofTransMesh) roofGroup.add(roofTransMesh);
    roofGroup.matrixAutoUpdate = false;
    roofGroup.updateMatrix();
    modelRoot.add(roofGroup);

    const doorGroup = new THREE.Group();
    doorGroup.name = `town3d_door_${spot.id}`;
    const doorOpaqueMesh = buildMergedMesh(doorOpaqueChunks, false);
    if (doorOpaqueMesh) doorGroup.add(doorOpaqueMesh);
    const doorTransMesh = buildMergedMesh(doorTransChunks, true);
    if (doorTransMesh) doorGroup.add(doorTransMesh);
    doorGroup.matrixAutoUpdate = false;
    doorGroup.updateMatrix();
    modelRoot.add(doorGroup);

    for (const oldGeo of sourceGeos) oldGeo.dispose();
    for (const oldMat of sourceMats) oldMat.dispose();

    anchor.add(modelRoot);
    modelRoot.matrixAutoUpdate = false;
    modelRoot.updateMatrix();
    modelRoot.updateMatrixWorld(true);

    let measuredBounds = getDefaultStorybookHouseInteriorBounds(spot);
    if (
      groundFloorYs.length > 0 &&
      Number.isFinite(floorMinX) &&
      Number.isFinite(floorMaxX) &&
      floorMaxX - floorMinX > 1.2 &&
      floorMaxZ - floorMinZ > 1.2
    ) {
      groundFloorYs.sort((a, b) => a - b);
      const medianY = groundFloorYs[Math.floor(groundFloorYs.length * 0.5)];
      const safeFloorY = Math.max(0.12, Math.min(2.6, medianY));
      const safeCeilingY = Number.isFinite(bodyWallMaxY)
        ? Math.max(safeFloorY + 1.5, Math.min(safeFloorY + 3.4, bodyWallMaxY))
        : safeFloorY + 2.05;
      const wMinX = spot.x + floorMinX;
      const wMaxX = spot.x + floorMaxX;
      const wMinZ = spot.z + floorMinZ;
      const wMaxZ = spot.z + floorMaxZ;

      // Deduplicate named rooms & drop generic 'Ruang Utama' wrapper if specific rooms exist
      const namedRooms = measuredRooms.filter((r) => r.id !== 'ruang_utama');
      const pool = namedRooms.length > 0 ? namedRooms : measuredRooms;
      const dedupMap = new Map<string, StorybookHouseRoomZone>();
      for (const r of pool) {
        const existing = dedupMap.get(r.id);
        if (!existing) {
          dedupMap.set(r.id, {...r, floorY: safeFloorY});
        } else {
          const minX = Math.min(existing.minX, r.minX);
          const maxX = Math.max(existing.maxX, r.maxX);
          const minZ = Math.min(existing.minZ, r.minZ);
          const maxZ = Math.max(existing.maxZ, r.maxZ);
          dedupMap.set(r.id, {
            ...existing,
            minX,
            maxX,
            minZ,
            maxZ,
            centerX: (minX + maxX) * 0.5,
            centerZ: (minZ + maxZ) * 0.5,
            floorY: safeFloorY,
          });
        }
      }
      const furnitureObstacles: StorybookFurnitureObstacle[] = rawFurnitureCandidates
        .filter((f) => f.minY < safeFloorY + 1.05 && f.maxY > safeFloorY + 0.12)
        .map((f) => ({minX: f.minX, maxX: f.maxX, minZ: f.minZ, maxZ: f.maxZ}));

      const rawSortedRooms =
        dedupMap.size > 0
          ? sortStorybookRooms(Array.from(dedupMap.values()))
          : [
              {
                id: 'ruang_utama',
                label: 'Ruang Utama',
                minX: wMinX,
                maxX: wMaxX,
                minZ: wMinZ,
                maxZ: wMaxZ,
                centerX: (wMinX + wMaxX) * 0.5,
                centerZ: (wMinZ + wMaxZ) * 0.5,
                floorY: safeFloorY,
              },
            ];
      const sortedRooms = rawSortedRooms.map((room) => {
        const clear = findClearStorybookRoomSpawn(room, furnitureObstacles, 0.34);
        return {
          ...room,
          centerX: clear.x,
          centerZ: clear.z,
        };
      });
      const mainRoom = sortedRooms[0];
      measuredBounds = {
        houseId: spot.id,
        minX: wMinX,
        maxX: wMaxX,
        minZ: wMinZ,
        maxZ: wMaxZ,
        floorY: safeFloorY,
        ceilingY: safeCeilingY,
        spawnX: mainRoom.centerX,
        spawnZ: mainRoom.centerZ,
        rooms: sortedRooms,
      };
    }

    if (lodEntry) {
      lodEntry.glbObj = modelRoot;
      lodEntry.roofGroup = roofGroup;
      lodEntry.doorGroup = doorGroup;
      lodEntry.interiorBounds = measuredBounds;
      applyStorybookHouseOpenVisuals();
      updateStorybookHouseLods(lastPlayerPos.x, lastPlayerPos.z);
    }
  };

  const handle = ctx.createHandle({
    width: 120,
    depth: 120,
    height: 55,
    halfW: 60,
    halfD: 60,
    floorY,
    ceilingY: floorY + 55,
    fovDeg: 46,
    defaultRadius: 11.5,
    minDistance: 4.5,
    maxDistance: 58,
    cameraY: floorY + 4.8,
    targetY: floorY + 1.35,
  });

  // Ensure any hillside trees stand flush on the hill slope
  for (const item of swayingTrees) {
    const ty = getTownGroundHeightAt(item.x, item.z);
    if (ty > 0.02) {
      item.group.position.y = ty;
    }
  }

  updateTimeOfDay('morning');

  return {
    group: root,
    walkableGroundMesh: islandMeadow,
    walkableSurfaces,
    cloudGroup,
    skyDome,
    harborMarketplaceAnchor,
    dinoParkAnchor,
    mountainFortressAnchor,
    storybookHouseAnchors,
    landmarks: TOWN3D_LANDMARKS,
    mountHarborMarketplaceModel,
    mountDinoParkModel,
    mountMountainFortressModel,
    mountStorybookHouseModel,
    setStorybookHouseOpen,
    getStorybookHouseInteriorBounds,
    updateTimeOfDay,
    updateStageLights: (stageLights, focusPos, stageLightAnchor) => {
      handle.updateStageLights?.(stageLights, focusPos, stageLightAnchor);
    },
    setVisualStyle: (style: Full3DVisualStyle) => {
      currentVisualStyle = style;
      handle.setVisualStyle?.(style);
      const isBing = style === 'bing';
      meadowMat.uniforms.uMap.value = isBing ? vibrantMeadowTex : meadowTex;
      paintTownSkyCanvas(skyCanvas, currentTodId, isBing);
      skyTex.needsUpdate = true;
      root.traverse((obj) => {
        if (obj.userData.isStorybookOutline) {
          obj.visible = !isBing;
        }
      });
    },
    updateAnimation,
    getBusWorldPose: livingLife.getBusWorldPose,
    playerPoliceCar: exhibitionProps.playerPoliceCar,
    playerFireTruck: exhibitionProps.playerFireTruck,
    dinoPlaygroundGroup: exhibitionProps.dinoPlaygroundGroup,
    updatePlayerPoliceCar: exhibitionProps.updatePlayerPoliceCar,
    updatePlayerFireTruck: exhibitionProps.updatePlayerFireTruck,
    updateDinoPlayground: exhibitionProps.updateDinoPlayground,
    setPlayerShadowPos,
    setFloorY: handle.setFloorY,
    getHorizonFogColorHex: (todId: TimeOfDayId) => TOWN_HORIZON_COLORS[todId],
    dispose: () => {
      disposeAllMountedExternalResources();
      handle.dispose();
    },
  };
}
