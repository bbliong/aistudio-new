export {
  FULL3D_SUPPORTED_ROOM_IDS,
  buildFull3DRoom,
  computeFull3DRoomBounds,
  getFull3DRoomFootprints,
  isFull3DRoomSpawnPointClear,
  isFull3DRoomSupported,
} from '../../../world-generator/src/studio/full3dRoomRegistry';

export { buildFull3DTownWorld } from '../../../world-generator/src/studio/full3dTownWorld';

export {
  TOWN3D_LANDMARKS,
  TOWN3D_SPAWN,
  TOWN3D_DINO_PARK_SPOT,
  TOWN3D_FORTRESS_SPOT,
  TOWN3D_HARBOR_MARKET_SPOT,
  TOWN3D_STORYBOOK_HOUSE_SPOTS,
  TOWN3D_STORYBOOK_NEIGHBORHOOD_WARPS,
  TOWN3D_WORLD_RADIUS,
  STORYBOOK_INTERIOR_SCALE,
  getTownGroundHeightAt,
  getTownColliders,
  resolveTownWalkStep,
  findNearbyStorybookHouse,
  findNearbyTownLandmark,
  getTownDistrictLabelAt,
} from '../../../world-generator/src/studio/town3dLayout';

export {
  ROOM_PLATES,
  WORLD_DISTRICTS,
} from '../../../world-generator/src/studio/catalog';

export {
  TOWN3D_POLICE_CAR_PARK_SPOT,
  TOWN3D_FIRE_TRUCK_PARK_SPOT,
  TOWN3D_DINO_PLAYGROUND_ZONE,
  DINO_PLAYGROUND_ATTRACTIONS,
  createInitialPoliceCarState,
  createInitialFireTruckState,
  resolvePoliceCarDriveStep,
  resolveFireTruckDriveStep,
  findSafeVehicleAlightPos,
  findNearbyDinoAttraction,
  evaluateDinoPlayPose,
} from '../../../world-generator/src/studio/town3dActivities';

export { Town3DAudioEngine } from '../../../world-generator/src/studio/town3dAudio';

export { TIME_OF_DAY_SCENARIOS } from '../../../world-generator/src/studio/timeOfDay';

// Shared connected Rumah Halo, used by World Generator and World Studio.
export { buildFull3DHaloHouse } from '../../../world-generator/src/studio/full3dHaloHouse';
export {
  HALO_HOUSE_ROOM_IDS, isHaloHouseRoom, createInitialHaloHouseWalkState,
  resolveHaloHouseWalkStep, getHaloHouseCameraPreset,
} from '../../../world-generator/src/studio/full3dHaloHouseLayout';
