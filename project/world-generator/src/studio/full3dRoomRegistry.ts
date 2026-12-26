import {RoomPlateId} from './catalog';
import {
  buildFull3DLivingRoom,
  computeFull3DLivingRoomBounds,
  getFull3DFurnitureFootprints,
} from './full3dLivingRoom';
import {
  buildFull3DBathroom,
  buildFull3DBedroom,
  buildFull3DKitchen,
  computeFull3DBathroomBounds,
  computeFull3DBedroomBounds,
  computeFull3DKitchenBounds,
  getFull3DBathroomFootprints,
  getFull3DBedroomFootprints,
  getFull3DKitchenFootprints,
} from './full3dRoomsBatch1';
import {
  buildFull3DHospitalRoom,
  buildFull3DLivingSofa,
  buildFull3DSchoolClassroom,
  computeFull3DHospitalBounds,
  computeFull3DLivingSofaBounds,
  computeFull3DSchoolBounds,
  getFull3DHospitalFootprints,
  getFull3DLivingSofaFootprints,
  getFull3DSchoolFootprints,
} from './full3dRoomsBatch2';
import {
  buildFull3DNaokiBedroom,
  computeFull3DNaokiBedroomBounds,
  getFull3DNaokiBedroomFootprints,
} from './full3dNaokiBedroom';
import {
  buildFull3DCityStreet,
  buildFull3DFireStation,
  buildFull3DPoliceStation,
  computeFull3DCityStreetBounds,
  computeFull3DFireStationBounds,
  computeFull3DPoliceStationBounds,
  getFull3DCityStreetFootprints,
  getFull3DFireStationFootprints,
  getFull3DPoliceStationFootprints,
} from './full3dRoomsBatch3';
import {
  buildFull3DBakeryCafe,
  buildFull3DLibraryBookshop,
  buildFull3DSupermarket,
  computeFull3DBakeryCafeBounds,
  computeFull3DLibraryBounds,
  computeFull3DSupermarketBounds,
  getFull3DBakeryCafeFootprints,
  getFull3DLibraryFootprints,
  getFull3DSupermarketFootprints,
} from './full3dRoomsBatch4';
import {
  buildFull3DGymPastel,
  buildFull3DPlayground,
  buildFull3DSwimmingPool,
  computeFull3DGymPastelBounds,
  computeFull3DPlaygroundBounds,
  computeFull3DPoolSunnyBounds,
  getFull3DGymPastelFootprints,
  getFull3DPlaygroundFootprints,
  getFull3DPoolSunnyFootprints,
} from './full3dRoomsBatch5';
import {
  buildFull3DBeachPier,
  buildFull3DStudioSunlit,
  buildFull3DTreehouse,
  computeFull3DBeachPierBounds,
  computeFull3DStudioSunlitBounds,
  computeFull3DTreehouseBounds,
  getFull3DBeachPierFootprints,
  getFull3DStudioSunlitFootprints,
  getFull3DTreehouseFootprints,
} from './full3dRoomsBatch6';
import {
  buildFull3DJogloHouse,
  buildFull3DTatamiRoom,
  buildFull3DVillaBali,
  computeFull3DJogloBounds,
  computeFull3DTatamiBounds,
  computeFull3DVillaBaliBounds,
  getFull3DJogloFootprints,
  getFull3DTatamiFootprints,
  getFull3DVillaBaliFootprints,
} from './full3dRoomsBatch7';
import {
  buildFull3DAtticLoft,
  buildFull3DBeachBungalow,
  buildFull3DCabinPine,
  computeFull3DAtticLoftBounds,
  computeFull3DBeachBungalowBounds,
  computeFull3DCabinPineBounds,
  getFull3DAtticLoftFootprints,
  getFull3DBeachBungalowFootprints,
  getFull3DCabinPineFootprints,
} from './full3dRoomsBatch8';
import {
  buildFull3DGreenhouse,
  buildFull3DTrainStation,
  buildFull3DVetClinic,
  computeFull3DGreenhouseBounds,
  computeFull3DTrainStationBounds,
  computeFull3DVetClinicBounds,
  getFull3DGreenhouseFootprints,
  getFull3DTrainStationFootprints,
  getFull3DVetClinicFootprints,
} from './full3dRoomsBatch9';
import {
  buildFull3DCinemaRetro,
  buildFull3DMusicStudio,
  buildFull3DNightMarket,
  buildFull3DToyWorkshop,
  computeFull3DCinemaRetroBounds,
  computeFull3DMusicStudioBounds,
  computeFull3DNightMarketBounds,
  computeFull3DToyWorkshopBounds,
  getFull3DCinemaRetroFootprints,
  getFull3DMusicStudioFootprints,
  getFull3DNightMarketFootprints,
  getFull3DToyWorkshopFootprints,
} from './full3dRoomsBatch10';
import {
  buildFull3DCampMeadow,
  buildFull3DFarmBarn,
  buildFull3DIceCreamParlor,
  buildFull3DLighthouseCliff,
  computeFull3DCampMeadowBounds,
  computeFull3DFarmBarnBounds,
  computeFull3DIceCreamParlorBounds,
  computeFull3DLighthouseCliffBounds,
  getFull3DCampMeadowFootprints,
  getFull3DFarmBarnFootprints,
  getFull3DIceCreamParlorFootprints,
  getFull3DLighthouseCliffFootprints,
} from './full3dRoomsBatch11';
import {
  buildFull3DBotanicalPark,
  buildFull3DMuseumDino,
  buildFull3DPetShop,
  buildFull3DPlayroomToys,
  computeFull3DBotanicalParkBounds,
  computeFull3DMuseumDinoBounds,
  computeFull3DPetShopBounds,
  computeFull3DPlayroomToysBounds,
  getFull3DBotanicalParkFootprints,
  getFull3DMuseumDinoFootprints,
  getFull3DPetShopFootprints,
  getFull3DPlayroomToysFootprints,
} from './full3dRoomsBatch12';
import {
  buildFull3DAmusementPark,
  buildFull3DArtAtelier,
  buildFull3DCandyBakery,
  buildFull3DSpacePlanetarium,
  computeFull3DAmusementParkBounds,
  computeFull3DArtAtelierBounds,
  computeFull3DCandyBakeryBounds,
  computeFull3DSpacePlanetariumBounds,
  getFull3DAmusementParkFootprints,
  getFull3DArtAtelierFootprints,
  getFull3DCandyBakeryFootprints,
  getFull3DSpacePlanetariumFootprints,
} from './full3dRoomsBatch13';
import {
  buildFull3DRainbowDinoInterior,
  computeFull3DRainbowDinoInteriorBounds,
  getFull3DRainbowDinoInteriorFootprints,
  buildFull3DMountainFortressInterior,
  computeFull3DMountainFortressInteriorBounds,
  getFull3DMountainFortressInteriorFootprints,
  buildFull3DSunsetHarborInterior,
  computeFull3DSunsetHarborInteriorBounds,
  getFull3DSunsetHarborInteriorFootprints,
} from './full3dRoomsBatch14';
import {Full3DFootprintRect, Full3DRoomBounds, Full3DRoomHandle} from './full3dStorybookCore';
import {attachRoomPortalsToFull3DRoom} from './full3dRoomPortals';

export type {Full3DFootprintRect, Full3DRoomBounds, Full3DRoomHandle};

/**
 * All rooms that currently provide a complete procedural Full 3D architectural scene
 * matched to their 2.5D Bluey storybook colors, cel-shading, and warm ink outlines.
 */
export const FULL3D_SUPPORTED_ROOM_IDS: readonly RoomPlateId[] = [
  'living_stairs',
  'bedroom_cozy',
  'naoki_bedroom',
  'kitchen_sunny',
  'bathroom_pastel',
  'living_sofa',
  'school_classroom',
  'hospital_room',
  'city_street',
  'fire_station',
  'police_station',
  'bakery_cafe',
  'supermarket_mart',
  'library_bookshop',
  'playground_sunny',
  'gym_pastel',
  'pool_sunny',
  'beach_pier',
  'studio_sunlit',
  'house_treehouse',
  'house_tatami',
  'house_grandma',
  'house_villa_bali',
  'house_cabin_pine',
  'house_attic_loft',
  'house_beach_bungalow',
  'house_greenhouse',
  'station_train',
  'clinic_vet',
  'night_market',
  'cinema_retro',
  'music_studio',
  'toy_workshop',
  'ice_cream_parlor',
  'camp_meadow',
  'farm_barn',
  'lighthouse_cliff',
  'museum_dino',
  'botanical_park',
  'playroom_toys',
  'pet_shop',
  'amusement_park',
  'space_planetarium',
  'art_atelier',
  'candy_bakery',
  'rainbow_dino_interior',
  'mountain_fortress_interior',
  'sunset_harbor_interior',
] as const;

export function isFull3DRoomSupported(roomId: RoomPlateId): boolean {
  return FULL3D_SUPPORTED_ROOM_IDS.includes(roomId);
}

export function computeFull3DRoomBounds(roomId: RoomPlateId, floorY: number): Full3DRoomBounds {
  switch (roomId) {
    case 'bedroom_cozy':
      return computeFull3DBedroomBounds(floorY);
    case 'naoki_bedroom':
      return computeFull3DNaokiBedroomBounds(floorY);
    case 'kitchen_sunny':
      return computeFull3DKitchenBounds(floorY);
    case 'bathroom_pastel':
      return computeFull3DBathroomBounds(floorY);
    case 'living_sofa':
      return computeFull3DLivingSofaBounds(floorY);
    case 'school_classroom':
      return computeFull3DSchoolBounds(floorY);
    case 'hospital_room':
      return computeFull3DHospitalBounds(floorY);
    case 'city_street':
      return computeFull3DCityStreetBounds(floorY);
    case 'fire_station':
      return computeFull3DFireStationBounds(floorY);
    case 'police_station':
      return computeFull3DPoliceStationBounds(floorY);
    case 'bakery_cafe':
      return computeFull3DBakeryCafeBounds(floorY);
    case 'supermarket_mart':
      return computeFull3DSupermarketBounds(floorY);
    case 'library_bookshop':
      return computeFull3DLibraryBounds(floorY);
    case 'playground_sunny':
      return computeFull3DPlaygroundBounds(floorY);
    case 'gym_pastel':
      return computeFull3DGymPastelBounds(floorY);
    case 'pool_sunny':
      return computeFull3DPoolSunnyBounds(floorY);
    case 'beach_pier':
      return computeFull3DBeachPierBounds(floorY);
    case 'studio_sunlit':
      return computeFull3DStudioSunlitBounds(floorY);
    case 'house_treehouse':
      return computeFull3DTreehouseBounds(floorY);
    case 'house_tatami':
      return computeFull3DTatamiBounds(floorY);
    case 'house_grandma':
      return computeFull3DJogloBounds(floorY);
    case 'house_villa_bali':
      return computeFull3DVillaBaliBounds(floorY);
    case 'house_cabin_pine':
      return computeFull3DCabinPineBounds(floorY);
    case 'house_attic_loft':
      return computeFull3DAtticLoftBounds(floorY);
    case 'house_beach_bungalow':
      return computeFull3DBeachBungalowBounds(floorY);
    case 'house_greenhouse':
      return computeFull3DGreenhouseBounds(floorY);
    case 'station_train':
      return computeFull3DTrainStationBounds(floorY);
    case 'clinic_vet':
      return computeFull3DVetClinicBounds(floorY);
    case 'night_market':
      return computeFull3DNightMarketBounds(floorY);
    case 'cinema_retro':
      return computeFull3DCinemaRetroBounds(floorY);
    case 'music_studio':
      return computeFull3DMusicStudioBounds(floorY);
    case 'toy_workshop':
      return computeFull3DToyWorkshopBounds(floorY);
    case 'ice_cream_parlor':
      return computeFull3DIceCreamParlorBounds(floorY);
    case 'camp_meadow':
      return computeFull3DCampMeadowBounds(floorY);
    case 'farm_barn':
      return computeFull3DFarmBarnBounds(floorY);
    case 'lighthouse_cliff':
      return computeFull3DLighthouseCliffBounds(floorY);
    case 'museum_dino':
      return computeFull3DMuseumDinoBounds(floorY);
    case 'botanical_park':
      return computeFull3DBotanicalParkBounds(floorY);
    case 'playroom_toys':
      return computeFull3DPlayroomToysBounds(floorY);
    case 'pet_shop':
      return computeFull3DPetShopBounds(floorY);
    case 'amusement_park':
      return computeFull3DAmusementParkBounds(floorY);
    case 'space_planetarium':
      return computeFull3DSpacePlanetariumBounds(floorY);
    case 'art_atelier':
      return computeFull3DArtAtelierBounds(floorY);
    case 'candy_bakery':
      return computeFull3DCandyBakeryBounds(floorY);
    case 'rainbow_dino_interior':
      return computeFull3DRainbowDinoInteriorBounds(floorY);
    case 'mountain_fortress_interior':
      return computeFull3DMountainFortressInteriorBounds(floorY);
    case 'sunset_harbor_interior':
      return computeFull3DSunsetHarborInteriorBounds(floorY);
    case 'living_stairs':
    default:
      return computeFull3DLivingRoomBounds(floorY);
  }
}

export function getFull3DRoomFootprints(roomId: RoomPlateId): Full3DFootprintRect[] {
  switch (roomId) {
    case 'bedroom_cozy':
      return getFull3DBedroomFootprints();
    case 'naoki_bedroom':
      return getFull3DNaokiBedroomFootprints();
    case 'kitchen_sunny':
      return getFull3DKitchenFootprints();
    case 'bathroom_pastel':
      return getFull3DBathroomFootprints();
    case 'living_sofa':
      return getFull3DLivingSofaFootprints();
    case 'school_classroom':
      return getFull3DSchoolFootprints();
    case 'hospital_room':
      return getFull3DHospitalFootprints();
    case 'city_street':
      return getFull3DCityStreetFootprints();
    case 'fire_station':
      return getFull3DFireStationFootprints();
    case 'police_station':
      return getFull3DPoliceStationFootprints();
    case 'bakery_cafe':
      return getFull3DBakeryCafeFootprints();
    case 'supermarket_mart':
      return getFull3DSupermarketFootprints();
    case 'library_bookshop':
      return getFull3DLibraryFootprints();
    case 'playground_sunny':
      return getFull3DPlaygroundFootprints();
    case 'gym_pastel':
      return getFull3DGymPastelFootprints();
    case 'pool_sunny':
      return getFull3DPoolSunnyFootprints();
    case 'beach_pier':
      return getFull3DBeachPierFootprints();
    case 'studio_sunlit':
      return getFull3DStudioSunlitFootprints();
    case 'house_treehouse':
      return getFull3DTreehouseFootprints();
    case 'house_tatami':
      return getFull3DTatamiFootprints();
    case 'house_grandma':
      return getFull3DJogloFootprints();
    case 'house_villa_bali':
      return getFull3DVillaBaliFootprints();
    case 'house_cabin_pine':
      return getFull3DCabinPineFootprints();
    case 'house_attic_loft':
      return getFull3DAtticLoftFootprints();
    case 'house_beach_bungalow':
      return getFull3DBeachBungalowFootprints();
    case 'house_greenhouse':
      return getFull3DGreenhouseFootprints();
    case 'station_train':
      return getFull3DTrainStationFootprints();
    case 'clinic_vet':
      return getFull3DVetClinicFootprints();
    case 'night_market':
      return getFull3DNightMarketFootprints();
    case 'cinema_retro':
      return getFull3DCinemaRetroFootprints();
    case 'music_studio':
      return getFull3DMusicStudioFootprints();
    case 'toy_workshop':
      return getFull3DToyWorkshopFootprints();
    case 'ice_cream_parlor':
      return getFull3DIceCreamParlorFootprints();
    case 'camp_meadow':
      return getFull3DCampMeadowFootprints();
    case 'farm_barn':
      return getFull3DFarmBarnFootprints();
    case 'lighthouse_cliff':
      return getFull3DLighthouseCliffFootprints();
    case 'museum_dino':
      return getFull3DMuseumDinoFootprints();
    case 'botanical_park':
      return getFull3DBotanicalParkFootprints();
    case 'playroom_toys':
      return getFull3DPlayroomToysFootprints();
    case 'pet_shop':
      return getFull3DPetShopFootprints();
    case 'amusement_park':
      return getFull3DAmusementParkFootprints();
    case 'space_planetarium':
      return getFull3DSpacePlanetariumFootprints();
    case 'art_atelier':
      return getFull3DArtAtelierFootprints();
    case 'candy_bakery':
      return getFull3DCandyBakeryFootprints();
    case 'rainbow_dino_interior':
      return getFull3DRainbowDinoInteriorFootprints();
    case 'mountain_fortress_interior':
      return getFull3DMountainFortressInteriorFootprints();
    case 'sunset_harbor_interior':
      return getFull3DSunsetHarborInteriorFootprints();
    case 'living_stairs':
    default:
      return getFull3DFurnitureFootprints();
  }
}

export function isFull3DRoomSpawnPointClear(
  roomId: RoomPlateId,
  x: number,
  z: number,
  radius = 0.45,
): boolean {
  const footprints = getFull3DRoomFootprints(roomId);
  for (const rect of footprints) {
    const closestX = Math.max(rect.minX, Math.min(x, rect.maxX));
    const closestZ = Math.max(rect.minZ, Math.min(z, rect.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < radius * radius) {
      return false;
    }
  }
  return true;
}

function buildFull3DRoomCore(
  roomId: RoomPlateId,
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  switch (roomId) {
    case 'bedroom_cozy':
      return buildFull3DBedroom(floorY, maxAnisotropy);
    case 'naoki_bedroom':
      return buildFull3DNaokiBedroom(floorY, maxAnisotropy);
    case 'kitchen_sunny':
      return buildFull3DKitchen(floorY, maxAnisotropy);
    case 'bathroom_pastel':
      return buildFull3DBathroom(floorY, maxAnisotropy);
    case 'living_sofa':
      return buildFull3DLivingSofa(floorY, maxAnisotropy);
    case 'school_classroom':
      return buildFull3DSchoolClassroom(floorY, maxAnisotropy);
    case 'hospital_room':
      return buildFull3DHospitalRoom(floorY, maxAnisotropy);
    case 'city_street':
      return buildFull3DCityStreet(floorY, maxAnisotropy);
    case 'fire_station':
      return buildFull3DFireStation(floorY, maxAnisotropy);
    case 'police_station':
      return buildFull3DPoliceStation(floorY, maxAnisotropy);
    case 'bakery_cafe':
      return buildFull3DBakeryCafe(floorY, maxAnisotropy);
    case 'supermarket_mart':
      return buildFull3DSupermarket(floorY, maxAnisotropy);
    case 'library_bookshop':
      return buildFull3DLibraryBookshop(floorY, maxAnisotropy);
    case 'playground_sunny':
      return buildFull3DPlayground(floorY, maxAnisotropy);
    case 'gym_pastel':
      return buildFull3DGymPastel(floorY, maxAnisotropy);
    case 'pool_sunny':
      return buildFull3DSwimmingPool(floorY, maxAnisotropy);
    case 'beach_pier':
      return buildFull3DBeachPier(floorY, maxAnisotropy);
    case 'studio_sunlit':
      return buildFull3DStudioSunlit(floorY, maxAnisotropy);
    case 'house_treehouse':
      return buildFull3DTreehouse(floorY, maxAnisotropy);
    case 'house_tatami':
      return buildFull3DTatamiRoom(floorY, maxAnisotropy);
    case 'house_grandma':
      return buildFull3DJogloHouse(floorY, maxAnisotropy);
    case 'house_villa_bali':
      return buildFull3DVillaBali(floorY, maxAnisotropy);
    case 'house_cabin_pine':
      return buildFull3DCabinPine(floorY, maxAnisotropy);
    case 'house_attic_loft':
      return buildFull3DAtticLoft(floorY, maxAnisotropy);
    case 'house_beach_bungalow':
      return buildFull3DBeachBungalow(floorY, maxAnisotropy);
    case 'house_greenhouse':
      return buildFull3DGreenhouse(floorY, maxAnisotropy);
    case 'station_train':
      return buildFull3DTrainStation(floorY, maxAnisotropy);
    case 'clinic_vet':
      return buildFull3DVetClinic(floorY, maxAnisotropy);
    case 'night_market':
      return buildFull3DNightMarket(floorY, maxAnisotropy);
    case 'cinema_retro':
      return buildFull3DCinemaRetro(floorY, maxAnisotropy);
    case 'music_studio':
      return buildFull3DMusicStudio(floorY, maxAnisotropy);
    case 'toy_workshop':
      return buildFull3DToyWorkshop(floorY, maxAnisotropy);
    case 'ice_cream_parlor':
      return buildFull3DIceCreamParlor(floorY, maxAnisotropy);
    case 'camp_meadow':
      return buildFull3DCampMeadow(floorY, maxAnisotropy);
    case 'farm_barn':
      return buildFull3DFarmBarn(floorY, maxAnisotropy);
    case 'lighthouse_cliff':
      return buildFull3DLighthouseCliff(floorY, maxAnisotropy);
    case 'museum_dino':
      return buildFull3DMuseumDino(floorY, maxAnisotropy);
    case 'botanical_park':
      return buildFull3DBotanicalPark(floorY, maxAnisotropy);
    case 'playroom_toys':
      return buildFull3DPlayroomToys(floorY, maxAnisotropy);
    case 'pet_shop':
      return buildFull3DPetShop(floorY, maxAnisotropy);
    case 'amusement_park':
      return buildFull3DAmusementPark(floorY, maxAnisotropy);
    case 'space_planetarium':
      return buildFull3DSpacePlanetarium(floorY, maxAnisotropy);
    case 'art_atelier':
      return buildFull3DArtAtelier(floorY, maxAnisotropy);
    case 'candy_bakery':
      return buildFull3DCandyBakery(floorY, maxAnisotropy);
    case 'rainbow_dino_interior':
      return buildFull3DRainbowDinoInterior(floorY, maxAnisotropy);
    case 'mountain_fortress_interior':
      return buildFull3DMountainFortressInterior(floorY, maxAnisotropy);
    case 'sunset_harbor_interior':
      return buildFull3DSunsetHarborInterior(floorY, maxAnisotropy);
    case 'living_stairs':
    default:
      return buildFull3DLivingRoom(floorY, maxAnisotropy);
  }
}

export function buildFull3DRoom(
  roomId: RoomPlateId,
  floorY: number,
  maxAnisotropy = 4,
): Full3DRoomHandle {
  const handle = buildFull3DRoomCore(roomId, floorY, maxAnisotropy);
  return attachRoomPortalsToFull3DRoom(
    roomId,
    handle,
    getFull3DRoomFootprints(roomId),
    maxAnisotropy,
  );
}
