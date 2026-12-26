import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AUTO_SHOT_SEQUENCE,
  CHARACTERS,
  FALLBACK_CATALOG_ACTIONS,
  PROP_CATEGORIES,
  PROP_QUICK_PACKS,
  ROOM_PLATES,
  SHOT_PRESETS,
  STAGE_PROPS,
  WORLD_DISTRICTS,
  WORLD_MAP_PINS,
  computeSmartPropPlacement,
  filterStageProps,
  getStagePropCategoryCounts,
} from './catalog';
import {buildStageProp, createDefaultStagePropUniforms} from './propsBuilder';
import {
  BALL_CHASE_DURATION_SEC,
  BED_TOSS_DURATION_SEC,
  evaluateBallChaseShot,
  evaluateBedTossShot,
  evaluateStairsToSofaShot,
  getOneShotDurationSec,
  STAIRS_TO_SOFA_DURATION_SEC,
} from './oneShotChoreography';
import {
  evaluateDiscreteStairDescent,
  LIVING_STAIRS_HANDRAILS,
  LIVING_STAIRS_STEPS,
} from './staircaseGeometry';
import {getRoomFloorKind} from './floorTexture';
import {
  getOrbitCeilingColor,
  getOrbitEnclosureTheme,
  isOutdoorRoom,
  isSkylightGlassRoom,
  ROOM_ENCLOSURE_THEMES,
} from './roomEnclosureTextures';
import {isThemedRoomId, THEMED_ROOM_PROP_MANIFEST} from './themedRoomProps';
import {
  filterRoomsForAudit,
  getAdjacentRoomPlate,
  getNextRoomPovId,
  getRoomPlateOrderPosition,
  getRoomPov,
  getRoomPovs,
  hasAllRasterPovs,
  isRasterAssetUrl,
  ROOM_POV_ORDER,
} from './roomPovs';
import {
  getActivePovPropMeta,
  getPovAccessoryPlan,
  NonFrontPovId,
} from './povAccessoryCatalog';
import {buildHybridRoomSet} from './hybridStageBuilder';
import {
  COLOR_GRADE_PRESETS,
  computeColorGradeEffect,
  DEFAULT_COLOR_GRADE_SETTINGS,
  getColorGradePreset,
  getNextColorGradePresetId,
} from './colorGrading';
import {
  combineCssFilters,
  computeTimeOfDayEffect,
  DEFAULT_TIME_OF_DAY_SETTINGS,
  getNextTimeOfDayId,
  NIGHT_FIREFLIES,
  NIGHT_STARS,
  TIME_OF_DAY_SCENARIOS,
} from './timeOfDay';
import {
  buildSkyCacheKey,
  segmentSkyAndClouds,
  transformBackgroundPixels,
} from './skyReplacer';
import {
  applyStageLightPreset,
  clampStageLightPosition,
  computeSpotlightConeGeometry,
  createNextStageLight,
  DEFAULT_STAGE_LIGHTS_SETTINGS,
  mapStageLightToThreeWorld,
  MAX_STAGE_LIGHTS,
  moveStageLightInList,
  patchStageLightInList,
} from './stageLights';
import {
  buildStorybookPropPalette,
  computeOutlineSizeFactor,
  computeProp2DDepthScale,
  computeStorybookFlat2DProfile,
  deriveStorybookOutlineColor,
  getRoomPerspectiveMode,
  harmonizeStorybookPropColor,
  hexToRgbNorm,
  rgbNormToHsl,
} from './storybookPropStyle';
import {
  extractPlateColorHarmonyFromPixels,
  NEUTRAL_PLATE_COLOR_HARMONY,
} from './plateColorHarmony';
import {
  CLASSIC_DARK_INK_HEX,
  clampActorScaleMultiplier,
  clampActorTransform,
  computeAutoSofaSquish,
  computeCreaseFxOpacity,
  computeDollyCompensatedDistance,
  computeEffectiveActorScale,
  computeLocked25DCropRect,
  computeOpticalShotFocusHeightFactor,
  computeOpticalShotGoal,
  computeOrbitEnclosureLayout,
  computeOrbitShotPose,
  computeStageSlotPosition,
  filterCatalogActions,
  focalLengthToFovDeg,
  formatFrameReadout,
  getCameraModeForShot,
  getCharacterById,
  getPresetMorphWeights,
  inferSuggestedPropsForAction,
  panLocked25DByScreenDelta,
  parseStudioManifest,
  computeDeterministicFrameTimes,
  quantizeTimeForSteppedFps,
  resolveCharacterOutlineHex,
  setMorphWeight,
  stepSpringScalar,
  zoomLocked25DAtPoint,
} from './stageLogic';

test('catalog contains all 12 production characters with canonical scales', () => {
  assert.equal(CHARACTERS.length, 12);
  assert.equal(getCharacterById('popo').canonicalScale, 0.7);
  assert.equal(getCharacterById('bambang').canonicalScale, 1.18);
  assert.equal(getCharacterById('naoki').canonicalScale, 0.68);
  assert.equal(getCharacterById('naoki').rigType, 'naoki');
  assert.equal(getCharacterById('cupi').canonicalScale, 0.96);
});

test('room plate catalog includes all 48 Hybrid 2.5D locations across 6 districts, restyled non-Bluey living rooms, and 18 valid world map pins', () => {
  assert.equal(ROOM_PLATES.length, 48);
  const naokiRoom = ROOM_PLATES.find((r) => r.id === 'naoki_bedroom')!;
  assert.ok(
    naokiRoom &&
      naokiRoom.label === 'Kamar Naoki' &&
      naokiRoom.url === '/src/assets/images/naoki_bedroom_front_1797844321089.jpg',
  );

  // Restyled living rooms no longer use the legacy Bluey striped living room plates
  const livingStairs = ROOM_PLATES.find((r) => r.id === 'living_stairs')!;
  const livingSofa = ROOM_PLATES.find((r) => r.id === 'living_sofa')!;
  assert.ok(livingStairs && livingStairs.hasDoors && livingStairs.hasHybridSet);
  assert.ok(livingSofa && livingSofa.hasHybridSet);
  assert.ok(
    livingStairs.url.includes('living_stairs_pastel_halo'),
    'living_stairs should use the restyled pastel Halo living room plate',
  );
  assert.ok(
    livingSofa.url.includes('living_sofa_pastel_halo'),
    'living_sofa should use the restyled pastel Halo lounge plate',
  );

  for (const id of ['camp_meadow', 'farm_barn', 'lighthouse_cliff', 'botanical_park'] as const) {
    const room = ROOM_PLATES.find((r) => r.id === id);
    assert.ok(
      room && room.url.includes('_front_halo') && room.url.endsWith('.jpg'),
      `${id} should use its clean flat-pastel Halo cartoon front plate`,
    );
  }
  for (const id of ['museum_dino', 'cinema_retro'] as const) {
    const room = ROOM_PLATES.find((r) => r.id === id);
    assert.ok(room && room.url.includes('_halo_detailed_') && room.url.endsWith('.jpg'), `${id} should use its Halo cartoon backdrop`);
  }
  assert.ok(!livingStairs.description.toLowerCase().includes('bluey'));
  assert.ok(!livingSofa.description.toLowerCase().includes('bluey'));

  // All 20 new places & other houses exist with hybrid 3D sets & interactive doors/chests
  const twentyNewIds = [
    'house_treehouse',
    'house_tatami',
    'house_grandma',
    'house_villa_bali',
    'house_cabin_pine',
    'house_attic_loft',
    'house_beach_bungalow',
    'house_greenhouse',
    'station_train',
    'night_market',
    'clinic_vet',
    'cinema_retro',
    'music_studio',
    'toy_workshop',
    'ice_cream_parlor',
    'camp_meadow',
    'farm_barn',
    'lighthouse_cliff',
    'museum_dino',
    'botanical_park',
  ] as const;
  for (const newId of twentyNewIds) {
    const plate = ROOM_PLATES.find((r) => r.id === newId);
    assert.ok(plate, `Missing new room plate ${newId}`);
    assert.equal(plate.hasHybridSet, true, `${newId} must have a 3D hybrid set`);
    assert.equal(plate.hasDoors, true, `${newId} must have interactive doors/chests`);
    assert.ok(plate.url.length > 0, `${newId} must have a valid background plate URL`);
  }

  // World districts & interactive 2.5D full-town map pins
  assert.equal(WORLD_DISTRICTS.length, 6);
  assert.ok(WORLD_DISTRICTS.some((d) => d.id === 'rumah_lain'));
  assert.ok(WORLD_DISTRICTS.some((d) => d.id === 'wisata'));
  assert.equal(WORLD_MAP_PINS.length, 18);
  const validRoomIds = new Set(ROOM_PLATES.map((r) => r.id));
  const coveredRoomIds = new Set<string>();
  for (const pin of WORLD_MAP_PINS) {
    assert.ok(pin.mapX >= 5 && pin.mapX <= 95, `Pin ${pin.id} mapX out of bounds`);
    assert.ok(pin.mapY >= 5 && pin.mapY <= 95, `Pin ${pin.id} mapY out of bounds`);
    assert.ok(pin.roomIds.length >= 1, `Pin ${pin.id} must link to at least 1 room`);
    for (const rid of pin.roomIds) {
      assert.ok(validRoomIds.has(rid), `Pin ${pin.id} references unknown room ${rid}`);
      coveredRoomIds.add(rid);
    }
  }
  // Every playable town room except the neutral studio backdrop is pinned on the world map (48 - 1 = 47)
  assert.equal(coveredRoomIds.size, 47);
  const homePin = WORLD_MAP_PINS.find((p) => p.id === 'pin_home')!;
  assert.equal(homePin.roomIds.length, 7);
  const otherHousesPin = WORLD_MAP_PINS.find((p) => p.id === 'pin_other_houses')!;
  assert.equal(otherHousesPin.roomIds.length, 8);
});

test('focalLengthToFovDeg and dolly compensation flatten perspective at 85mm and 150mm', () => {
  const fov50 = focalLengthToFovDeg(50);
  const fov85 = focalLengthToFovDeg(85);
  const fov150 = focalLengthToFovDeg(150);
  assert.ok(fov50 > 26 && fov50 < 28);
  assert.ok(fov85 > 15 && fov85 < 17);
  assert.ok(fov150 > 8.5 && fov150 < 10);

  const dist50 = computeDollyCompensatedDistance(8.8, 50);
  const dist85 = computeDollyCompensatedDistance(8.8, 85);
  assert.equal(dist50, 8.8);
  assert.ok(dist85 > dist50);
});

test('stepSpringScalar converges smoothly toward squish target and auto sofa squish scales with character weight', () => {
  let state = {value: 0, velocity: 0};
  for (let i = 0; i < 60; i++) {
    state = stepSpringScalar(state.value, state.velocity, 0.85, 1 / 60);
  }
  assert.ok(Math.abs(state.value - 0.85) < 0.05);

  const bounds = {minX: -1, maxX: 1, minZ: -1.2, maxZ: -0.2};
  const popoSquish = computeAutoSofaSquish(
    [{x: 0, z: -0.6, seatY: 0.4, canonicalScale: 0.7}],
    bounds,
  );
  const bambangSquish = computeAutoSofaSquish(
    [{x: 0, z: -0.6, seatY: 0.4, canonicalScale: 1.18}],
    bounds,
  );
  const outsideSquish = computeAutoSofaSquish(
    [{x: 2.5, z: 0.8, seatY: 0, canonicalScale: 0.7}],
    bounds,
  );
  assert.ok(bambangSquish > popoSquish);
  assert.equal(outsideSquish, 0);
});

test('quantizeTimeForSteppedFps holds poses at 12fps when enabled', () => {
  assert.equal(quantizeTimeForSteppedFps(0.15, false), 0.15);
  assert.equal(quantizeTimeForSteppedFps(0.05, true), 0);
  assert.ok(Math.abs(quantizeTimeForSteppedFps(0.1, true) - 1 / 12) < 1e-6);
  assert.equal(quantizeTimeForSteppedFps(-1, true), 0);
});

test('computeDeterministicFrameTimes handles off, characters (on-twos), and full modes', () => {
  // 'off': camera and actor advance every frame at 24fps
  const off1 = computeDeterministicFrameTimes({frameIndex: 1, fps: 24, steppedMode: 'off'});
  assert.ok(Math.abs(off1.smoothTimeSec - 1 / 24) < 1e-6);
  assert.equal(off1.actorTimeSec, off1.smoothTimeSec);
  assert.equal(off1.cameraTimeSec, off1.smoothTimeSec);
  assert.equal(off1.isHoldFrame, false);

  // 'characters': smooth camera @ 24fps, stepped actor @ 12fps (on twos)
  const char0 = computeDeterministicFrameTimes({frameIndex: 0, fps: 24, steppedMode: 'characters', steppedRate: 12});
  const char1 = computeDeterministicFrameTimes({frameIndex: 1, fps: 24, steppedMode: 'characters', steppedRate: 12});
  const char2 = computeDeterministicFrameTimes({frameIndex: 2, fps: 24, steppedMode: 'characters', steppedRate: 12});
  assert.equal(char0.actorTimeSec, 0);
  assert.equal(char0.isHoldFrame, false);
  assert.equal(char1.actorTimeSec, 0);
  assert.ok(Math.abs(char1.cameraTimeSec - 1 / 24) < 1e-6);
  assert.equal(char1.isHoldFrame, true);
  assert.ok(Math.abs(char2.actorTimeSec - 1 / 12) < 1e-6);
  assert.equal(char2.isHoldFrame, false);

  // 'full': both camera and actor stepped @ 12fps even on 30fps timeline
  const full1 = computeDeterministicFrameTimes({frameIndex: 1, fps: 30, steppedMode: 'full', steppedRate: 12});
  assert.equal(full1.actorTimeSec, 0);
  assert.equal(full1.cameraTimeSec, 0);
  assert.equal(full1.isHoldFrame, true);
  const full3 = computeDeterministicFrameTimes({frameIndex: 3, fps: 30, steppedMode: 'full', steppedRate: 12});
  assert.ok(Math.abs(full3.actorTimeSec - 1 / 12) < 1e-6);
  assert.equal(full3.cameraTimeSec, full3.actorTimeSec);
  assert.equal(full3.isHoldFrame, false);
});

test('formatFrameReadout returns 1-indexed 24fps frame numbers', () => {
  const start = formatFrameReadout(0, 2.0, 24);
  assert.equal(start.frame, 1);
  assert.equal(start.totalFrames, 48);
  assert.equal(start.label, 'f01 / 48');

  const mid = formatFrameReadout(1.0, 2.0, 24);
  assert.equal(mid.frame, 25);
});

test('filterCatalogActions respects pack, soloOnly, query, and rigType', () => {
  const catAll = filterCatalogActions(FALLBACK_CATALOG_ACTIONS, {
    pack: 'all',
    soloOnly: false,
    query: '',
    rigType: 'halo_cat',
  });
  const naokiAll = filterCatalogActions(FALLBACK_CATALOG_ACTIONS, {
    pack: 'all',
    soloOnly: false,
    query: '',
    rigType: 'naoki',
  });
  // Naoki gets AN_Naoki_Expressive_192f in addition to the 76 shared clips
  assert.equal(catAll.length, 76);
  assert.equal(naokiAll.length, 77);

  const soloLeap = filterCatalogActions(FALLBACK_CATALOG_ACTIONS, {
    pack: 'gerak-fisik',
    soloOnly: true,
    query: 'lompat',
    rigType: 'halo_cat',
  });
  assert.equal(soloLeap.length, 1);
  assert.equal(soloLeap[0].action, 'AN_Popo_leap');
});

test('computeStageSlotPosition avoids overlapping existing actors and clamps bounds', () => {
  const first = computeStageSlotPosition([]);
  assert.equal(first.x, 0);
  const second = computeStageSlotPosition([{x: 0, z: 0}]);
  assert.notEqual(second.x, 0);

  const clamped = clampActorTransform({x: 12, z: -9, rotY: 10});
  assert.equal(clamped.x, 3.0);
  assert.equal(clamped.z, -2.2);
  assert.ok(clamped.rotY <= Math.PI);
});

test('morph weight helpers clamp and clean up zeroed keys', () => {
  const smile = getPresetMorphWeights('smile');
  assert.ok((smile.Smile ?? 0) > 0.5);

  const updated = setMorphWeight(smile, 'Mouth A', 1.4);
  assert.equal(updated['Mouth A'], 1);

  const cleared = setMorphWeight(updated, 'Mouth A', 0);
  assert.equal('Mouth A' in cleared, false);
});

test('inferSuggestedPropsForAction maps Indonesian prop notes to stage props', () => {
  const ballAction = FALLBACK_CATALOG_ACTIONS.find((a) => a.action === 'AN_Popo_ball_balance')!;
  assert.deepEqual(inferSuggestedPropsForAction(ballAction), ['ball']);

  const starAction = FALLBACK_CATALOG_ACTIONS.find((a) => a.action === 'AN_Popo_pickup')!;
  assert.deepEqual(inferSuggestedPropsForAction(starAction), ['star']);
});

test('parseStudioManifest merges live JSON while retaining Naoki dance clip', () => {
  const merged = parseStudioManifest(
    {
      catalog: [
        {
          action: 'AN_Popo_49_present',
          title: 'Menawarkan atau mempersembahkan',
          pack: 'studi-gerak',
          length: 108,
          durationSec: 4.5,
          soloClean: true,
          requiresProp: null,
          requiresPartner: null,
        },
      ],
      extreme: [
        {
          action: 'EX_laugh',
          title: 'Tertawa Lepas',
          length: 54,
          durationSec: 2.25,
        },
      ],
    },
    FALLBACK_CATALOG_ACTIONS,
  );
  assert.equal(merged.length, 3);
  assert.ok(merged.some((c) => c.action === 'AN_Naoki_Expressive_192f'));
});

test('locked 2.5D optical zoom and pan keep Three.js viewOffset and CSS transform in exact subpixel lockstep', () => {
  const base = {zoom: 1, offsetNormX: 0, offsetNormY: 0};
  const zoomed = zoomLocked25DAtPoint(base, 2.0, 0.5, 0.5);
  assert.equal(zoomed.zoom, 2.0);
  assert.ok(Math.abs(zoomed.offsetNormX - 0.25) < 1e-6);
  assert.ok(Math.abs(zoomed.offsetNormY - 0.25) < 1e-6);

  const crop = computeLocked25DCropRect(zoomed, 1440, 900);
  assert.equal(crop.offX, 360);
  assert.equal(crop.subW, 720);
  assert.equal(crop.cssTranslateX, -720);
  assert.equal(crop.cssTranslateY, -450);

  // Panning at zoom = 1 stays locked at (0, 0) so props never drift
  const pannedAt1x = panLocked25DByScreenDelta(base, 120, -80, 1440, 900);
  assert.equal(pannedAt1x.offsetNormX, 0);
  assert.equal(pannedAt1x.offsetNormY, 0);

  // Panning while zoomed shifts within bounds and zooming back to 1x resets cleanly
  const pannedAt2x = panLocked25DByScreenDelta(zoomed, 144, 0, 1440, 900);
  assert.ok(pannedAt2x.offsetNormX < zoomed.offsetNormX);
  const reset = zoomLocked25DAtPoint(pannedAt2x, 1.0, 0.5, 0.5);
  assert.equal(reset.offsetNormX, 0);
  assert.equal(reset.offsetNormY, 0);

  // Zooming OUT (< 1x) centers the full room plate in exact lockstep with Three.js viewOffset
  const zoomedOut = zoomLocked25DAtPoint(base, 0.5, 0.5, 0.5);
  assert.equal(zoomedOut.zoom, 0.5);
  assert.ok(Math.abs(zoomedOut.offsetNormX - -0.5) < 1e-6);
  assert.ok(Math.abs(zoomedOut.offsetNormY - -0.5) < 1e-6);

  const outCrop = computeLocked25DCropRect(zoomedOut, 1440, 900);
  assert.equal(outCrop.offX, -720);
  assert.equal(outCrop.subW, 2880);
  assert.equal(outCrop.cssTranslateX, 360);
  assert.equal(outCrop.cssTranslateY, 225);

  const clampedMin = zoomLocked25DAtPoint(base, 0.1, 0.5, 0.5);
  assert.equal(clampedMin.zoom, 0.35);
});

test('actor scale multiplier clamps cleanly and scales canonical character height', () => {
  assert.equal(clampActorScaleMultiplier(undefined), 1);
  assert.equal(clampActorScaleMultiplier(Number.NaN), 1);
  assert.equal(clampActorScaleMultiplier(0.1), 0.4);
  assert.equal(clampActorScaleMultiplier(3.5), 2.0);
  assert.equal(clampActorScaleMultiplier(1.356), 1.36);

  assert.ok(Math.abs(computeEffectiveActorScale(0.7, 1.5) - 1.05) < 1e-6);
  assert.ok(Math.abs(computeEffectiveActorScale(1.18, 0.5) - 0.59) < 1e-6);
});

test('Bluey shot catalog covers straight, zoom, high-angle, top-down, and low-angle presets with auto-cut sequence', () => {
  assert.equal(SHOT_PRESETS.length, 9);
  assert.equal(getCameraModeForShot('far'), 'locked25d');
  assert.equal(getCameraModeForShot('full'), 'locked25d');
  assert.equal(getCameraModeForShot('medium'), 'locked25d');
  assert.equal(getCameraModeForShot('closeup'), 'locked25d');
  assert.equal(getCameraModeForShot('ecu'), 'locked25d');
  assert.equal(getCameraModeForShot('high'), 'orbit3d');
  assert.equal(getCameraModeForShot('topdown'), 'orbit3d');
  assert.equal(getCameraModeForShot('low'), 'orbit3d');
  assert.equal(getCameraModeForShot('angle34'), 'orbit3d');

  assert.ok(AUTO_SHOT_SEQUENCE.includes('full'));
  assert.ok(AUTO_SHOT_SEQUENCE.includes('closeup'));
  assert.ok(AUTO_SHOT_SEQUENCE.includes('high'));
  assert.ok(AUTO_SHOT_SEQUENCE.includes('topdown'));
});

test('optical 2.5D shot framing scales progressively from wide -> straight -> medium -> closeup -> ecu', () => {
  const far = computeOpticalShotGoal('far', 0.5, 0.5, false);
  const full = computeOpticalShotGoal('full', 0.5, 0.5, false);
  const med = computeOpticalShotGoal('medium', 0.5, 0.5, false);
  const cu = computeOpticalShotGoal('closeup', 0.5, 0.45, false);
  const ecu = computeOpticalShotGoal('ecu', 0.5, 0.42, false);

  assert.ok(far.zoom < full.zoom);
  assert.equal(full.zoom, 1);
  assert.ok(med.zoom > full.zoom);
  assert.ok(cu.zoom > med.zoom);
  assert.ok(ecu.zoom > cu.zoom);
  assert.ok(computeOpticalShotFocusHeightFactor('ecu') > computeOpticalShotFocusHeightFactor('closeup'));
  assert.ok(computeOpticalShotFocusHeightFactor('closeup') > computeOpticalShotFocusHeightFactor('medium'));
});

test('3D multi-angle poses position high/topdown steeply overhead and keep low-angle safely above floor', () => {
  const params = {
    focusX: -0.15,
    focusZ: -0.25,
    seatY: 0,
    baseY: -0.82,
    charH: 2.0,
    lensScale: 1.7,
  };
  const high = computeOrbitShotPose('high', params);
  const topdown = computeOrbitShotPose('topdown', params);
  const low = computeOrbitShotPose('low', params);

  const highAngleDeg =
    (Math.atan2(high.position[1] - high.target[1], high.position[2] - high.target[2]) * 180) /
    Math.PI;
  const topdownAngleDeg =
    (Math.atan2(topdown.position[1] - topdown.target[1], topdown.position[2] - topdown.target[2]) *
      180) /
    Math.PI;

  assert.ok(highAngleDeg > 35 && highAngleDeg < 52, `Expected ~41 deg high angle, got ${highAngleDeg}`);
  assert.ok(topdownAngleDeg > 70 && topdownAngleDeg < 85, `Expected ~76 deg topdown angle, got ${topdownAngleDeg}`);
  // Low-angle camera stays strictly above the floor plane (baseY) while looking slightly upward
  assert.ok(low.position[1] > params.baseY + 0.15);
  assert.ok(low.position[1] < low.target[1]);
});

test('computeOrbitEnclosureLayout aligns room walls flush to floor and backdrop without Z-fighting', () => {
  const planeW = 8.55;
  const planeH = 4.81;
  const planeCenterY = 0.525;
  const planeZ = -2.06;
  const floorY = -0.845;
  const planeTop = planeCenterY + planeH * 0.5;

  const layout = computeOrbitEnclosureLayout(planeW, planeH, planeCenterY, planeZ, floorY);

  // Side walls tuck slightly inside the backdrop left/right edges so no seam gap opens
  assert.ok(layout.sideWallX > planeW * 0.5 - 0.05 && layout.sideWallX < planeW * 0.5);
  // Wide back overflow wall sits cleanly behind the backdrop plane (no Z-fighting)
  assert.ok(layout.backExtensionWidth >= 48);
  assert.ok(layout.backExtensionZ < planeZ - 0.01);
  // Wall bottom rests flush at floorY and extends well above the top of the backdrop plate
  const wallBottom = layout.wallCenterY - layout.wallHeight * 0.5;
  const wallTop = layout.wallCenterY + layout.wallHeight * 0.5;
  assert.ok(Math.abs(wallBottom - floorY) < 1e-6);
  assert.ok(wallTop > planeTop + 3.0);
  // Outdoor panorama wings use a gentle open-air splay angle
  assert.ok(layout.outdoorWingAngleRad > 0.3 && layout.outdoorWingAngleRad < 0.6);
});

test('1-shot stairs-to-sofa choreography descends stairs, hops onto sofa, shifts expressions, and pushes camera in', () => {
  const start = evaluateStairsToSofaShot(0.0, 'halo_cat');
  const hesitate = evaluateStairsToSofaShot(1.3, 'halo_cat');
  const walk = evaluateStairsToSofaShot(4.0, 'halo_cat');
  const hopPeak = evaluateStairsToSofaShot(5.8, 'halo_cat');
  const laughOnSofa = evaluateStairsToSofaShot(6.9, 'halo_cat');
  const relaxEnd = evaluateStairsToSofaShot(STAIRS_TO_SOFA_DURATION_SEC, 'halo_cat');

  // Starts high on the right orange stair treads with petite proportions & foot grounding enabled
  assert.ok(start.x > 2.6 && start.y > 1.8);
  assert.ok(start.scaleMultiplier >= 0.45 && start.scaleMultiplier <= 0.6);
  assert.equal(start.groundFeet, true);
  assert.equal(start.centerHorizontal, true);
  assert.equal(start.actionName, 'AN_Popo_stairs_hesitate');
  assert.ok((start.morphWeights['Mouth O'] ?? 0) > 0.2);

  // Mid-stairs hesitation descends down-right along the steps with frown/quiver
  assert.ok(hesitate.x > start.x && hesitate.y < start.y && hesitate.y > 1.1);
  assert.ok((hesitate.morphWeights.Quiver ?? 0) > 0.3);

  // Walking across floor stays near ground level with cheerful grin
  assert.ok(walk.y < 0.15 && walk.x < hesitate.x);
  assert.equal(walk.actionName, 'AN_Popo_run_front_read');
  assert.ok((walk.morphWeights.Grin ?? 0) > 0.7);

  // Hop arc rises clearly above the sofa seat with joyful laugh expression
  assert.ok(hopPeak.y > 0.4 && hopPeak.airFactor > 0.7);
  assert.equal(hopPeak.groundFeet, false);
  assert.equal(hopPeak.actionName, 'AN_Popo_leap');
  assert.ok((hopPeak.morphWeights.Laugh ?? 0) > 0.7);

  // Lands snugly on living_stairs orange sofa cushion with seated clip, laugh -> warm smile, and close-up push-in
  const livingStairs = ROOM_PLATES.find((r) => r.id === 'living_stairs')!;
  assert.equal(laughOnSofa.isSeatedOnSofa, true);
  assert.equal(laughOnSofa.actionName, 'AN_Popo_seated_answer');
  assert.ok(Math.abs(laughOnSofa.x - livingStairs.sofaSeatPosition.x) < 1e-4);
  assert.ok(laughOnSofa.y >= 0.28 && laughOnSofa.y <= livingStairs.sofaSeatPosition.y);
  assert.ok(Math.abs(laughOnSofa.z - livingStairs.sofaSeatPosition.z) < 1e-4);
  assert.ok((laughOnSofa.morphWeights.Laugh ?? 0) > 0.8);
  assert.ok((relaxEnd.morphWeights.Smile ?? 0) > 0.8);
  assert.ok(relaxEnd.view25d.zoom > walk.view25d.zoom + 0.35);

  // Naoki rig uses Naoki's own clip cleanly without breaking choreography
  const naokiFrame = evaluateStairsToSofaShot(6.9, 'naoki');
  assert.equal(naokiFrame.actionName, 'AN_Naoki_Expressive_192f');
  assert.ok((naokiFrame.morphWeights.Happy ?? 0) > 0.8);
});

test('3D staircase geometry steps descend monotonically without overlapping adjacent standing spaces and lock footfalls flush to step topY', () => {
  assert.equal(LIVING_STAIRS_STEPS.length, 10);
  for (let i = 1; i < LIVING_STAIRS_STEPS.length; i++) {
    assert.ok(
      LIVING_STAIRS_STEPS[i].topY < LIVING_STAIRS_STEPS[i - 1].topY,
      `Step ${i} must descend strictly below step ${i - 1}`,
    );
  }

  // Upper flight steps descend along +X and must not jut across the next step's center X (zero body clipping)
  const upperSteps = LIVING_STAIRS_STEPS.filter((s) => s.flight === 'upper');
  for (let i = 1; i < upperSteps.length; i++) {
    const prevRightEdge = upperSteps[i - 1].x + upperSteps[i - 1].width * 0.5;
    assert.ok(
      prevRightEdge < upperSteps[i].x - 0.03,
      `Upper step ${i - 1} right edge (${prevRightEdge}) must stay clear of step ${i} center (${upperSteps[i].x})`,
    );
  }

  // Lower flight steps descend along +Z and must not jut across the next step's center Z
  const lowerSteps = LIVING_STAIRS_STEPS.filter((s) => s.flight === 'lower');
  for (let i = 1; i < lowerSteps.length; i++) {
    const prevFrontEdge = lowerSteps[i - 1].z + lowerSteps[i - 1].depth * 0.5;
    assert.ok(
      prevFrontEdge < lowerSteps[i].z - 0.05,
      `Lower step ${i - 1} front edge (${prevFrontEdge}) must stay clear of step ${i} center (${lowerSteps[i].z})`,
    );
  }

  // Foreground handrail sits strictly closer to camera (+Z) than the upper treads in Orbit 3D
  const upperRail = LIVING_STAIRS_HANDRAILS[0];
  assert.ok(upperRail.start[2] > LIVING_STAIRS_STEPS[0].z + 0.25);
  assert.ok(upperRail.end[2] > LIVING_STAIRS_STEPS[5].z + 0.25);

  // Planted stances lock flush (0.000m error) onto the exact 3D step topY
  const topPlanted = evaluateDiscreteStairDescent(0.1);
  assert.equal(topPlanted.isPlanted, true);
  assert.equal(topPlanted.stepIndex, 0);
  assert.ok(Math.abs(topPlanted.y - LIVING_STAIRS_STEPS[0].topY) < 1e-6);

  const midHesitate = evaluateDiscreteStairDescent(1.25);
  assert.equal(midHesitate.isPlanted, true);
  assert.equal(midHesitate.stepIndex, 3);
  assert.ok(Math.abs(midHesitate.y - LIVING_STAIRS_STEPS[3].topY) < 1e-6);

  const oneShotMid = evaluateStairsToSofaShot(1.25, 'halo_cat');
  assert.ok(Math.abs(oneShotMid.y - LIVING_STAIRS_STEPS[3].topY) < 1e-6);
});

test('universal 6-cut Yoga Ball chase sequence matches Bluey cuts, switches Orbit3D/2.5D modes, and works in all 18 town locations', () => {
  assert.equal(getOneShotDurationSec('ball_chase'), BALL_CHASE_DURATION_SEC);
  assert.equal(getOneShotDurationSec('stairs_to_sofa'), STAIRS_TO_SOFA_DURATION_SEC);

  const cut1 = evaluateBallChaseShot(0.4, 'halo_cat', 'living_stairs');
  const cut2 = evaluateBallChaseShot(1.6, 'halo_cat', 'bakery_cafe');
  const cut3 = evaluateBallChaseShot(2.7, 'halo_cat', 'school_classroom');
  const cut4Shock = evaluateBallChaseShot(3.25, 'halo_cat', 'supermarket_mart');
  const cut4Impact = evaluateBallChaseShot(3.6, 'halo_cat', 'supermarket_mart');
  const cut5 = evaluateBallChaseShot(3.95, 'halo_cat', 'police_station');
  const cut6 = evaluateBallChaseShot(4.8, 'halo_cat', 'beach_pier');

  // Cut 1: Wide front Orbit 3D with giant mint yoga ball looming behind running hero
  assert.equal(cut1.phaseId, 'cut1_front_wide');
  assert.equal(cut1.cameraMode, 'orbit3d');
  assert.ok((cut1.orbitCamera?.fovDeg ?? 0) >= 54);
  assert.equal(cut1.actionName, 'AN_Popo_run_front_read');
  assert.equal(cut1.yogaBall?.visible, true);
  assert.ok((cut1.yogaBall?.radius ?? 0) >= 1.0);
  assert.ok((cut1.yogaBall?.z ?? 0) < cut1.z);

  // Cut 2: Flat 2.5D side-scroll chase right-to-left across painted location plate
  assert.equal(cut2.phaseId, 'cut2_side_chase');
  assert.equal(cut2.cameraMode, 'locked25d');
  assert.equal(cut2.actionName, 'AN_Popo_run_chase');
  assert.ok(cut2.rotY < -1.0);
  assert.ok((cut2.yogaBall?.x ?? 0) > cut2.x + 1.0);

  // Cut 3: Dramatic worm's-eye upward angle with ball closing gap strictly behind hero (zero penetration)
  assert.equal(cut3.phaseId, 'cut3_low_loom');
  assert.equal(cut3.cameraMode, 'orbit3d');
  assert.ok((cut3.orbitCamera?.fovDeg ?? 0) >= 60);
  assert.ok((cut3.orbitCamera?.target[1] ?? 0) > (cut3.orbitCamera?.position[1] ?? 0) + 0.8);
  assert.equal(cut3.actionName, 'AN_Popo_run_to_cam');
  assert.ok((cut3.yogaBall!.z + cut3.yogaBall!.radius) < cut3.z - 0.2);

  // Cut 4: Shock close-up arms-up "O" mouth (ball strictly behind hero) -> impact engulf with comic burst
  assert.equal(cut4Shock.phaseId, 'cut4_shock_impact');
  assert.equal(cut4Shock.actionName, 'AN_Popo_high_arm_sway');
  assert.ok((cut4Shock.morphWeights['Mouth O'] ?? 0) > 0.9);
  assert.ok((cut4Shock.yogaBall!.z + cut4Shock.yogaBall!.radius) < cut4Shock.z - 0.15);
  assert.equal(cut4Shock.yogaBall?.impactBurst, 0);
  assert.ok((cut4Impact.yogaBall?.impactBurst ?? 0) > 0.2);
  assert.ok((cut4Impact.yogaBall?.z ?? 0) > (cut4Shock.yogaBall?.z ?? 0) + 0.5);

  // Cut 5: Empty corridor/sky whoosh beat
  assert.equal(cut5.phaseId, 'cut5_whoosh_clear');
  assert.equal(cut5.actorVisible, false);
  assert.equal(cut5.cameraMode, 'orbit3d');

  // Cut 6: Flat 2.5D punchline splat on floor
  assert.equal(cut6.phaseId, 'cut6_floor_splat');
  assert.equal(cut6.cameraMode, 'locked25d');
  assert.equal(cut6.actorVisible, true);
  assert.equal(cut6.actionName, 'AN_Popo_prone_land');
  assert.ok((cut6.morphWeights.Quiver ?? 0) > 0.5);

  // Deterministic compatibility across ALL 18 Kota Halo locations & Naoki rig
  for (const room of ROOM_PLATES) {
    const f = evaluateBallChaseShot(2.6, 'halo_cat', room.id);
    assert.equal(f.hideRoomProps, true);
    assert.ok(Number.isFinite(f.orbitCamera?.position[1] ?? NaN));
  }
  const naokiCut = evaluateBallChaseShot(1.6, 'naoki', 'library_bookshop');
  assert.equal(naokiCut.actionName, 'AN_Naoki_Expressive_192f');
});

test('5-camera-point Bed Toss (Terbang ke Kasur) choreographs 3 family actors, expressive multi-beat faces, swivel chair, Dutch-angle ceiling flight, and reaction close-up', () => {
  assert.equal(getOneShotDurationSec('bed_toss'), BED_TOSS_DURATION_SEC);

  const shot1Early = evaluateBedTossShot(0.22, 'halo_cat');
  const shot1Heave = evaluateBedTossShot(0.84, 'halo_cat');
  const shot2Air = evaluateBedTossShot(1.12, 'halo_cat');
  const shot2Impact = evaluateBedTossShot(1.52, 'halo_cat');
  const shot2Turn = evaluateBedTossShot(1.98, 'halo_cat');
  const shot3Scoop = evaluateBedTossShot(2.38, 'halo_cat');
  const shot3Dip = evaluateBedTossShot(2.86, 'halo_cat');
  const shot3Throw = evaluateBedTossShot(3.22, 'halo_cat');
  const shot3Follow = evaluateBedTossShot(3.52, 'halo_cat');
  const shot4Awe = evaluateBedTossShot(3.85, 'halo_cat');
  const shot4Giggle = evaluateBedTossShot(4.35, 'halo_cat');
  const shot4Brace = evaluateBedTossShot(4.82, 'halo_cat');
  const shot5Impact = evaluateBedTossShot(5.32, 'halo_cat');
  const shot5SplatClose = evaluateBedTossShot(5.95, 'halo_cat');
  const shot5Peek = evaluateBedTossShot(6.42, 'halo_cat');

  // Shot 1: Wide bedroom 2.5D — Star seated on sage swivel chair, Parent + Sibling clearly separated with animated expression beats
  assert.equal(shot1Early.phaseId, 'bed_prep_toss1');
  assert.equal(shot1Early.cameraMode, 'locked25d');
  assert.equal(shot1Early.swivelChair?.visible, true);
  assert.equal(shot1Early.extraActors?.length, 2);
  assert.equal(shot1Early.actionName, 'AN_Popo_chair_ride');
  assert.ok((shot1Early.faceRig?.browRaise ?? 0) > 0.3);
  const p1Early = shot1Early.extraActors?.find((a) => a.role === 'parent');
  const s1Early = shot1Early.extraActors?.find((a) => a.role === 'sibling');
  const p1Heave = shot1Heave.extraActors?.find((a) => a.role === 'parent');
  assert.ok(Math.abs((p1Early?.x ?? 0) - (s1Early?.x ?? 0)) >= 0.5, 'Shot 1 Sibling should not occlude Parent face');
  assert.ok((p1Heave?.morphWeights.Snarl ?? 0) > 0.5, 'Shot 1 Parent should transition into effort heave expression');

  // Shot 2: Kid #1 arcs through the air and triggers mattress bounce impact #1; Parent transitions shout -> laugh -> cheeky smirk turn
  assert.equal(shot2Air.phaseId, 'bed_toss1_bounce');
  const sibAir = shot2Air.extraActors?.find((a) => a.role === 'sibling');
  assert.ok((sibAir?.y ?? 0) > 0.9);
  assert.equal(shot2Impact.triggerSofaImpact, true);
  assert.equal(shot2Impact.impactId, 'bed_toss_impact_1');
  const p2Air = shot2Air.extraActors?.find((a) => a.role === 'parent');
  const p2Turn = shot2Turn.extraActors?.find((a) => a.role === 'parent');
  assert.ok((p2Air?.morphWeights['Jaw Open'] ?? 0) >= 0.95);
  assert.ok((p2Turn?.morphWeights['Smirk.L'] ?? 0) > 0.6);

  // Shot 3: Medium Close-Up 2.5D — 4 living expression beats right before Cut 4 with zero face overlap
  assert.equal(shot3Scoop.phaseId, 'bed_scoop_launch2');
  assert.ok(shot3Scoop.view25d.zoom >= 1.4);
  assert.equal(shot3Scoop.actionName, 'AN_Popo_chair_to_hug');
  assert.ok((shot3Scoop.morphWeights['Squint.L'] ?? 0) > 0.8);
  assert.ok((shot3Scoop.faceRig?.headYaw ?? 0) < -0.25, 'Popo headYaw should compensate sideways clip turn toward camera');
  const parent3A = shot3Scoop.extraActors?.find((a) => a.role === 'parent');
  assert.ok(Math.abs((parent3A?.x ?? 0) - shot3Scoop.x) >= 0.65, 'Shot 3A Parent & Popo faces must remain clearly separated');
  assert.ok((parent3A?.morphWeights['Smirk.L'] ?? 0) > 0.5);
  assert.ok((parent3A?.morphWeights['Lid.L'] ?? 0) > 0.3);

  // Beat 3B: Dramatic Dip & Effort Wind-Up
  assert.ok((shot3Dip.morphWeights['Mouth O'] ?? 0) > 0.85);
  assert.ok((shot3Dip.faceRig?.browRaise ?? 0) >= 0.9);
  const parent3B = shot3Dip.extraActors?.find((a) => a.role === 'parent');
  assert.ok(Math.abs((parent3B?.x ?? 0) - shot3Dip.x) >= 0.65, 'Shot 3B Parent & Popo faces must remain clearly separated');
  assert.ok((parent3B?.faceRig?.browRaise ?? 0) < -0.5);
  assert.ok((parent3B?.morphWeights.Snarl ?? 0) > 0.7);
  assert.ok((parent3B?.morphWeights['Blink.L'] ?? 0) > 0.7);

  // Beat 3C: Explosive Throw Release
  const parent3C = shot3Throw.extraActors?.find((a) => a.role === 'parent');
  assert.ok((parent3C?.morphWeights['Jaw Open'] ?? 0) >= 0.95);
  assert.ok((parent3C?.faceRig?.browRaise ?? 0) >= 0.9);
  assert.ok((parent3C?.faceRig?.headPitch ?? 0) < 0);

  // Beat 3D: Joyful Laughing Follow-Through looking UP after Popo
  const parent3D = shot3Follow.extraActors?.find((a) => a.role === 'parent');
  assert.ok((parent3D?.morphWeights.Laugh ?? 0) >= 0.9);
  assert.ok((parent3D?.faceRig?.headPitch ?? 0) < -0.2);

  // Shot 4: Iconic Dutch-angle (-31 deg roll) upward ceiling flight with 3 distinct expression beats (awe -> giggle -> uh-oh brace)
  assert.equal(shot4Giggle.phaseId, 'bed_air_ceiling_dutch');
  assert.equal(shot4Giggle.cameraMode, 'orbit3d');
  assert.equal(shot4Giggle.actionName, 'AN_Popo_air_float');
  assert.ok((shot4Giggle.orbitCamera?.rollRad ?? 0) < -0.45);
  assert.ok((shot4Giggle.orbitCamera?.target[1] ?? 0) > (shot4Giggle.orbitCamera?.position[1] ?? 0) + 1.2);
  assert.equal(shot4Giggle.swivelChair?.visible, false);
  assert.equal(shot4Giggle.hideRoomProps, true);
  assert.ok((shot4Awe.morphWeights['Mouth O'] ?? 0) > 0.85);
  assert.ok((shot4Giggle.morphWeights.Laugh ?? 0) > 0.85);
  assert.ok((shot4Brace.morphWeights['Lid.L'] ?? 0) >= 0.6);
  assert.equal(shot4Brace.morphWeights['Blink.L'] ?? 0, 0);
  assert.ok((shot4Brace.morphWeights.Quiver ?? 0) > 0.8);
  assert.ok((shot4Brace.faceRig?.browTilt ?? 0) < -0.4);

  // Shot 5: Hard cut back to Master 2.5D bedroom -> snappy Reaction Close-Up on bed (dizzy splat -> cheeky one-eye peek + Sibling toothy grin)
  assert.equal(shot5Impact.phaseId, 'bed_splat_landing');
  assert.equal(shot5Impact.cameraMode, 'locked25d');
  assert.equal(shot5Impact.triggerSofaImpact, true);
  assert.equal(shot5Impact.impactId, 'bed_toss_impact_2');
  assert.equal(shot5SplatClose.actionName, 'AN_Popo_prone_land');
  assert.equal(shot5SplatClose.isSeatedOnSofa, true);
  assert.equal(shot5SplatClose.swivelChair?.visible, true);
  assert.ok(shot5SplatClose.view25d.zoom >= 1.45, 'Shot 5B should push in for reaction close-up on the bed');
  assert.ok((shot5SplatClose.morphWeights['Lid.L'] ?? 0) >= 0.7);
  assert.equal(shot5SplatClose.morphWeights['Blink.L'] ?? 0, 0);
  assert.ok((shot5SplatClose.morphWeights.Quiver ?? 0) > 0.9);
  assert.ok((shot5SplatClose.faceRig?.earPerk ?? 0) < -0.5);
  const sibClose = shot5SplatClose.extraActors?.find((a) => a.role === 'sibling');
  assert.ok((sibClose?.morphWeights.Grin ?? 0) > 0.9);
  assert.ok((sibClose?.morphWeights['Mouth E'] ?? 0) > 0.8);
  assert.ok((shot5Peek.morphWeights['Lid.R'] ?? 0) >= 0.7 && (shot5Peek.morphWeights['Lid.L'] ?? 0) < 0.2);
  assert.ok((shot5Peek.morphWeights['Smirk.L'] ?? 0) > 0.8);

  // Naoki rig compatibility
  const naokiFlight = evaluateBedTossShot(4.35, 'naoki');
  assert.equal(naokiFlight.actionName, 'AN_Naoki_Expressive_192f');
});

test('Bluey Sel-Out colored line art and minimalist 2D cushion crease FX resolve cleanly for all 12 characters', () => {
  for (const ch of CHARACTERS) {
    assert.match(ch.inkColor, /^#[0-9a-fA-F]{6}$/, `${ch.id} should define valid 6-digit inkColor`);
    const selOutHex = resolveCharacterOutlineHex(ch, true);
    const classicHex = resolveCharacterOutlineHex(ch, false);
    assert.equal(classicHex, CLASSIC_DARK_INK_HEX);
    assert.notEqual(selOutHex, CLASSIC_DARK_INK_HEX, `${ch.id} Sel-Out should use custom warm ink`);
  }

  assert.equal(resolveCharacterOutlineHex(getCharacterById('popo'), true), 0x8e6e5d);
  assert.equal(resolveCharacterOutlineHex(getCharacterById('bambang'), true), 0x8f4720);
  assert.equal(resolveCharacterOutlineHex(getCharacterById('naoki'), true), 0x2f4f7a);
  assert.equal(resolveCharacterOutlineHex({inkColor: 'invalid'}, true), CLASSIC_DARK_INK_HEX);

  assert.equal(computeCreaseFxOpacity(0), 0);
  assert.equal(computeCreaseFxOpacity(0.02), 0);
  assert.ok(computeCreaseFxOpacity(0.24) > 0.35 && computeCreaseFxOpacity(0.24) < 0.65);
  assert.equal(computeCreaseFxOpacity(0.6), 0.92);
});

test('Orbit 3D enclosure themes, outdoor panoramas, ceilings, and floors match every single one of the 38 locations (no legacy green fallback)', () => {
  assert.equal(Object.keys(ROOM_ENCLOSURE_THEMES).length, ROOM_PLATES.length);

  // All 8 outdoor/open-air places use open panoramas instead of indoor boxed walls
  const expectedOutdoor = [
    'playground_sunny',
    'pool_sunny',
    'city_street',
    'beach_pier',
    'camp_meadow',
    'botanical_park',
    'station_train',
    'night_market',
  ] as const;
  for (const id of expectedOutdoor) {
    assert.equal(isOutdoorRoom(id), true, `${id} must be outdoor in Orbit 3D`);
    assert.equal(getOrbitEnclosureTheme(id).kind, 'outdoor');
  }

  // No room uses the legacy Bluey green stripe wall color (#DEF0BA)
  for (const room of ROOM_PLATES) {
    const theme = getOrbitEnclosureTheme(room.id);
    assert.ok(theme, `Missing Orbit 3D theme for ${room.id}`);
    assert.ok(Number.isFinite(getOrbitCeilingColor(room.id)));
    if (theme.kind === 'indoor') {
      assert.notEqual(
        theme.stripeA.toUpperCase(),
        '#DEF0BA',
        `${room.id} must not fall back to legacy green stripes`,
      );
    }
  }

  // Spot-check room-matched walls & floors
  const livingTheme = getOrbitEnclosureTheme('living_stairs');
  assert.equal(livingTheme.kind, 'indoor');
  assert.equal(livingTheme.stripeA, '#FBF4E2');

  const cinemaTheme = getOrbitEnclosureTheme('cinema_retro');
  assert.equal(cinemaTheme.kind, 'indoor');
  assert.equal(cinemaTheme.stripeA, '#FAD9CC');

  assert.equal(getRoomFloorKind('camp_meadow'), 'meadow_grass');
  assert.equal(getRoomFloorKind('botanical_park'), 'cobblestone_sakura');
  assert.equal(getRoomFloorKind('night_market'), 'cobblestone_night');
  assert.equal(getRoomFloorKind('station_train'), 'station_platform');
  assert.equal(getRoomFloorKind('house_tatami'), 'tatami_mats');
  assert.equal(getRoomFloorKind('museum_dino'), 'pastel_tiles');
  assert.equal(getRoomFloorKind('ice_cream_parlor'), 'pastel_tiles');
  assert.equal(getRoomFloorKind('living_sofa'), 'wood_planks');
});

test('all 29 newer locations have distinct custom 3D prop sets instead of repetitive generic sofa+cabinet templates', () => {
  const manifestEntries = Object.entries(THEMED_ROOM_PROP_MANIFEST);
  assert.equal(manifestEntries.length, 29);

  const uniqueSeats = new Set<string>();
  const uniqueInteractive = new Set<string>();
  for (const [roomId, summary] of manifestEntries) {
    assert.equal(isThemedRoomId(roomId as (typeof ROOM_PLATES)[number]['id']), true);
    assert.ok(summary.seatProp.length > 8);
    assert.ok(summary.interactiveProp.length > 8);
    assert.ok(summary.storyProps.length >= 1, `${roomId} must have at least one bespoke story prop`);
    uniqueSeats.add(summary.seatProp);
    uniqueInteractive.add(summary.interactiveProp);
  }
  assert.equal(uniqueSeats.size, 29, 'Each of the 29 newer locations should have a unique seat prop');
  assert.equal(uniqueInteractive.size, 29, 'Each of the 29 newer locations should have a unique interactive prop');
});

test('every single one of the 38 locations provides 4 distinct Bluey-style POV plates (152 total) with existing files on disk', () => {
  const uniqueUrls = new Set<string>();

  for (const room of ROOM_PLATES) {
    const povs = getRoomPovs(room.id);
    assert.equal(povs.length, 4, `${room.id} must have 4 POV angles`);
    assert.deepEqual(
      povs.map((p) => p.id),
      [...ROOM_POV_ORDER],
      `${room.id} POVs should follow front -> reverse -> side -> corner order`,
    );

    for (const pov of povs) {
      assert.ok(pov.shortLabel.length > 0);
      assert.ok(pov.label.length > 2, `${room.id}:${pov.id} needs a descriptive title`);
      assert.ok(pov.url.length > 5, `${room.id}:${pov.id} needs a valid asset URL`);
      uniqueUrls.add(pov.url);

      // Verify hybrid 3D props & POV 3D accessories engage on all non-front POVs plus front rooms with hybrid sets
      assert.equal(
        pov.supportsHybridProps,
        pov.id !== 'front' || room.hasHybridSet,
        `${room.id}:${pov.id} supportsHybridProps mismatch`,
      );

      // Verify every single POV asset actually exists on disk!
      const diskPath = pov.url.startsWith('/src/')
        ? path.resolve(process.cwd(), pov.url.slice(1))
        : path.resolve(process.cwd(), 'public', pov.url.slice(1));
      assert.equal(
        fs.existsSync(diskPath),
        true,
        `Missing POV plate file on disk for ${room.id}:${pov.id} at ${diskPath}`,
      );
    }
  }

  // All 48 × 4 = 192 POV plates must be distinct URLs
  assert.equal(uniqueUrls.size, 48 * 4);

  // Flagship raster POV spot checks
  assert.ok(getRoomPov('living_stairs', 'reverse').url.endsWith('.jpg'));
  assert.ok(getRoomPov('living_stairs', 'side').url.endsWith('.jpg'));
  assert.ok(getRoomPov('living_stairs', 'corner').url.endsWith('.jpg'));
  assert.ok(getRoomPov('kitchen_sunny', 'reverse').url.endsWith('.jpg'));
  assert.ok(getRoomPov('kitchen_sunny', 'side').url.endsWith('.jpg'));
  assert.ok(getRoomPov('kitchen_sunny', 'corner').url.endsWith('.jpg'));

  // Clean cycling helper
  assert.equal(getNextRoomPovId('front'), 'reverse');
  assert.equal(getNextRoomPovId('reverse'), 'side');
  assert.equal(getNextRoomPovId('side'), 'corner');
  assert.equal(getNextRoomPovId('corner'), 'front');
});

test('World Map Grid 4 POV audit helpers classify full-raster vs SVG locations and filter cleanly by district, quality, and search query', () => {
  // Raster asset URL detection
  assert.equal(isRasterAssetUrl('/assets/rooms/pov/living_stairs_reverse.jpg'), true);
  assert.equal(isRasterAssetUrl('/assets/rooms/pov/sample.png?v=2'), true);
  assert.equal(isRasterAssetUrl('/assets/rooms/pov/station_train_reverse.svg'), false);

  // 39 flagship rooms (including Kamar Naoki!) have 4/4 JPG POVs and 9 worlds (incl. the 3 GLB landmark interiors) have raster + SVG POVs
  const allAuditRooms = filterRoomsForAudit(ROOM_PLATES, 'all', '', 'all', true);
  assert.equal(allAuditRooms.length, 48);
  const fullRasterRooms = filterRoomsForAudit(ROOM_PLATES, 'all', '', 'full_raster', true);
  assert.equal(fullRasterRooms.length, 39);
  const hasSvgRooms = filterRoomsForAudit(ROOM_PLATES, 'all', '', 'has_svg', true);
  assert.equal(hasSvgRooms.length, 9);
  assert.equal(fullRasterRooms.length + hasSvgRooms.length, allAuditRooms.length);

  // Map directory mode (includeStudio = false) excludes studio_sunlit (47 rooms)
  assert.equal(filterRoomsForAudit(ROOM_PLATES, 'all', '', 'all', false).length, 47);

  // District filter: 7 'rumah' rooms (6 full raster incl. naoki_bedroom + playroom_toys with SVG POVs) & 5 full-raster 'rekreasi'
  assert.equal(filterRoomsForAudit(ROOM_PLATES, 'rumah', '', 'all', true).length, 7);
  assert.equal(filterRoomsForAudit(ROOM_PLATES, 'rumah', '', 'full_raster', true).length, 6);
  assert.equal(filterRoomsForAudit(ROOM_PLATES, 'rumah', '', 'has_svg', true).length, 1);
  assert.equal(filterRoomsForAudit(ROOM_PLATES, 'rekreasi', '', 'full_raster', true).length, 5);

  // Search query matches both room names and individual POV labels
  const ruangTamuMatches = filterRoomsForAudit(ROOM_PLATES, 'all', 'Ruang Tamu', 'all', true);
  assert.ok(ruangTamuMatches.some((r) => r.id === 'living_stairs'));
  const sekolahMatches = filterRoomsForAudit(ROOM_PLATES, 'kota', 'Sekolah', 'full_raster', true);
  assert.equal(sekolahMatches.length, 1);
  assert.equal(sekolahMatches[0].id, 'school_classroom');
});

test('all 38 locations x 3 non-front POVs (114 sets) provide 5 themed 3D accessories with clear center stage, deformable seat, and hinged prop', () => {
  const nonFrontPovs: NonFrontPovId[] = ['reverse', 'side', 'corner'];
  let totalPlans = 0;

  for (const room of ROOM_PLATES) {
    // Front POV preserves original room metadata
    const frontMeta = getActivePovPropMeta(room, 'front');
    assert.equal(frontMeta.hasProps, room.hasHybridSet);
    assert.equal(frontMeta.hasDoors, room.hasDoors);
    assert.equal(frontMeta.accessoryLabels.length, 0);

    const povSignatures = new Set<string>();

    for (const povId of nonFrontPovs) {
      totalPlans += 1;
      const plan = getPovAccessoryPlan(room.id, povId);
      assert.equal(plan.items.length, 5, `${room.id}:${povId} must place 5 3D accessories`);

      const seatCount = plan.items.filter((i) => i.isSeat).length;
      const interactiveCount = plan.items.filter((i) => i.isInteractive).length;
      assert.equal(seatCount, 1, `${room.id}:${povId} must have exactly 1 deformable seat`);
      assert.equal(interactiveCount, 1, `${room.id}:${povId} must have exactly 1 hinged interactive prop`);

      const uniqueLabels = new Set(plan.items.map((i) => i.label));
      assert.equal(uniqueLabels.size, 5, `${room.id}:${povId} accessory labels must be unique`);

      // Keep central acting corridor clear so characters never spawn inside props
      for (const item of plan.items) {
        assert.ok(Number.isFinite(item.x) && Number.isFinite(item.z));
        assert.ok(
          Math.abs(item.x) >= 0.7 || item.z <= -0.8,
          `${room.id}:${povId} prop ${item.propId} at (${item.x}, ${item.z}) intrudes on center actor spawn`,
        );
      }

      // Seat bounds bracket seat position
      assert.ok(plan.seatBounds.minX < plan.seatPosition.x && plan.seatPosition.x < plan.seatBounds.maxX);
      assert.ok(plan.seatBounds.minZ < plan.seatPosition.z && plan.seatPosition.z < plan.seatBounds.maxZ);
      assert.ok(plan.seatPosition.y > 0.25 && plan.seatPosition.y < 0.7);

      povSignatures.add(plan.items.map((i) => `${i.propId}:${i.x.toFixed(1)}:${i.z.toFixed(1)}`).join('|'));

      const meta = getActivePovPropMeta(room, povId);
      assert.equal(meta.hasProps, true);
      assert.equal(meta.hasDoors, true);
      assert.equal(meta.accessoryLabels.length, 5);
    }

    assert.equal(
      povSignatures.size,
      3,
      `${room.id} reverse/side/corner POVs should have distinct 3D accessory layouts`,
    );
  }

  assert.equal(totalPlans, 48 * 3);
});

test('buildHybridRoomSet constructs rich multi-mesh Three.js 3D accessory scenes for non-front POVs and disposes cleanly', () => {
  const sampleRooms: Array<(typeof ROOM_PLATES)[number]['id']> = [
    'living_stairs',
    'school_classroom',
    'bakery_cafe',
    'studio_sunlit',
    'museum_dino',
    'botanical_park',
    'hospital_room',
    'night_market',
  ];
  const nonFrontPovs: NonFrontPovId[] = ['reverse', 'side', 'corner'];

  for (const roomId of sampleRooms) {
    for (const povId of nonFrontPovs) {
      const handle = buildHybridRoomSet(roomId, povId);
      assert.equal(handle.roomId, roomId);
      assert.equal(handle.povId, povId);
      assert.equal(handle.hasDoors, true, `${roomId}:${povId} must register an interactive hinged door/lid`);

      let meshCount = 0;
      handle.root.traverse((obj) => {
        if ((obj as {isMesh?: boolean}).isMesh) {
          meshCount += 1;
        }
      });
      assert.ok(
        meshCount >= 20,
        `${roomId}:${povId} should build rich multi-part 3D accessories (got ${meshCount} meshes)`,
      );

      // Exercise runtime interactions & mode switches
      handle.setRenderMode('hero3d', null, 1.0, true);
      assert.equal(handle.root.visible, true, `${roomId}:${povId} should be visible in hero3d mode`);
      handle.updateSquish(0.65, 0);
      handle.updateDoors(1);
      handle.setRenderMode('off', null, 1.0, true);
      assert.equal(handle.root.visible, false);
      handle.dispose();
    }
  }

  // studio_sunlit front remains clean backdrop, while studio_sunlit non-front POVs render 3D studio props
  const studioFront = buildHybridRoomSet('studio_sunlit', 'front');
  studioFront.setRenderMode('hero3d', null, 1.0, true);
  assert.equal(studioFront.root.visible, false);
  studioFront.dispose();
});

test('sequential scene navigation steps through all 48 scenes in order and wraps cleanly at boundaries', () => {
  const first = ROOM_PLATES[0];
  const second = ROOM_PLATES[1];
  const last = ROOM_PLATES[ROOM_PLATES.length - 1];

  assert.deepEqual(getRoomPlateOrderPosition(first.id), {index: 1, total: 48});
  assert.deepEqual(getRoomPlateOrderPosition(last.id), {index: 48, total: 48});

  // Forward stepping
  const nextFromFirst = getAdjacentRoomPlate(first.id, 'next');
  assert.equal(nextFromFirst.plate.id, second.id);
  assert.equal(nextFromFirst.index, 2);

  // Backward wrap-around from first -> last
  const prevFromFirst = getAdjacentRoomPlate(first.id, 'prev');
  assert.equal(prevFromFirst.plate.id, last.id);
  assert.equal(prevFromFirst.index, 48);

  // Forward wrap-around from last -> first
  const nextFromLast = getAdjacentRoomPlate(last.id, 'next');
  assert.equal(nextFromLast.plate.id, first.id);
  assert.equal(nextFromLast.index, 1);

  // Full sequential loop visits every single one of the 48 scenes exactly once
  const visited: string[] = [];
  let cursor = first.id;
  for (let i = 0; i < ROOM_PLATES.length; i++) {
    visited.push(cursor);
    cursor = getAdjacentRoomPlate(cursor, 'next').plate.id;
  }
  assert.equal(new Set(visited).size, 48);
  assert.equal(cursor, first.id);
});

test('color grading presets compute valid unified 2D+3D filters, atmospheric washes, and clean neutral bypass', () => {
  assert.equal(COLOR_GRADE_PRESETS.length, 7);

  // Neutral preset with default sliders is completely bypassed
  const neutral = computeColorGradeEffect({
    preset: 'natural',
    intensity: 0,
    warmth: 0,
    saturation: 1,
    contrast: 1,
    vignette: 0.15,
  });
  assert.equal(neutral.isActive, false);
  assert.equal(neutral.cssFilter, 'none');
  assert.equal(neutral.washOpacity, 0);
  assert.equal(neutral.sunGlowOpacity, 0);
  assert.equal(neutral.vignetteOpacity, 0);

  // Default Pastel Menyatu preset produces subtle cohesive wash + filter
  const defaultHarmony = computeColorGradeEffect(DEFAULT_COLOR_GRADE_SETTINGS);
  assert.equal(defaultHarmony.isActive, true);
  assert.ok(defaultHarmony.cssFilter.includes('sepia('));
  assert.ok(defaultHarmony.washOpacity > 0.15 && defaultHarmony.washOpacity < 0.5);
  assert.ok(defaultHarmony.sunGlowOpacity > 0.1);

  // All non-neutral presets produce valid bounded effects
  for (const preset of COLOR_GRADE_PRESETS) {
    assert.equal(getColorGradePreset(preset.id).id, preset.id);
    if (preset.id === 'natural') continue;
    const eff = computeColorGradeEffect({
      preset: preset.id,
      intensity: 0.85,
      warmth: 0.2,
      saturation: 1.05,
      contrast: 1.0,
      vignette: 0.25,
    });
    assert.equal(eff.isActive, true, `${preset.id} should be active`);
    assert.ok(eff.washOpacity >= 0 && eff.washOpacity <= 0.62);
    assert.ok(eff.sunGlowOpacity >= 0 && eff.sunGlowOpacity <= 0.5);
    assert.ok(eff.vignetteOpacity >= 0 && eff.vignetteOpacity <= 0.65);
  }

  // Preset cycling wraps cleanly across all 7 presets
  let cur = COLOR_GRADE_PRESETS[0].id;
  for (let i = 0; i < COLOR_GRADE_PRESETS.length; i++) {
    cur = getNextColorGradePresetId(cur);
  }
  assert.equal(cur, COLOR_GRADE_PRESETS[0].id);
});

test('time-of-day scenarios (Pagi, Siang, Sore, Malam) adapt 3D lights & overlays distinctly for indoor vs outdoor rooms', () => {
  assert.equal(TIME_OF_DAY_SCENARIOS.length, 4);
  assert.ok(NIGHT_STARS.length >= 20);
  assert.ok(NIGHT_FIREFLIES.length >= 8);

  const morningIn = computeTimeOfDayEffect(DEFAULT_TIME_OF_DAY_SETTINGS, false);
  const noonOut = computeTimeOfDayEffect({id: 'noon', fxEnabled: true, strength: 0.92}, true);
  const sunsetOut = computeTimeOfDayEffect({id: 'afternoon', fxEnabled: true, strength: 0.92}, true);
  const nightIn = computeTimeOfDayEffect({id: 'night', fxEnabled: true, strength: 0.92}, false);
  const nightOut = computeTimeOfDayEffect({id: 'night', fxEnabled: true, strength: 0.92}, true);
  const nightNoFx = computeTimeOfDayEffect({id: 'night', fxEnabled: false, strength: 0.92}, true);

  // Morning vs Noon vs Sunset vs Night have distinct relight filters & 3D key light positions
  assert.ok(morningIn.relightCssFilter.includes('brightness('));
  assert.ok(noonOut.threeLights.keyPos[1] > morningIn.threeLights.keyPos[1]);
  assert.ok(sunsetOut.relightCssFilter.includes('sepia(') && sunsetOut.relightCssFilter.includes('hue-rotate(-'));
  assert.ok(sunsetOut.threeLights.keyPos[0] > 4);

  // Indoor night uses strong warm practical lamp glow, no outdoor moon/stars/fireflies
  assert.ok(nightIn.lampGlowOpacity > 0.7);
  assert.ok(nightIn.threeLights.lampIntensity > 2.5);
  assert.equal(nightIn.moonOpacity, 0);
  assert.equal(nightIn.starsOpacity, 0);
  assert.equal(nightIn.firefliesOpacity, 0);

  // Outdoor night renders moon, stars, and fireflies + deeper night tint
  assert.ok(nightOut.moonOpacity > 0.8);
  assert.ok(nightOut.starsOpacity > 0.8);
  assert.ok(nightOut.firefliesOpacity > 0.7);
  assert.ok(nightOut.multiplyOpacity > nightIn.multiplyOpacity);

  // Disabling FX suppresses moon/stars/fireflies/sunbeams/lamp pools cleanly
  assert.equal(nightNoFx.moonOpacity, 0);
  assert.equal(nightNoFx.starsOpacity, 0);
  assert.equal(nightNoFx.firefliesOpacity, 0);
  assert.equal(nightNoFx.sunbeamOpacity, 0);
  assert.equal(nightNoFx.lampGlowOpacity, 0);

  // Filter combiner handles 'none' cleanly
  assert.equal(combineCssFilters('none', 'none'), 'none');
  assert.equal(combineCssFilters('brightness(0.6)', 'none'), 'brightness(0.6)');
  assert.equal(combineCssFilters('brightness(0.6)', 'sepia(0.1)'), 'brightness(0.6) sepia(0.1)');

  // Scenario cycling order: morning -> noon -> afternoon -> night -> morning
  assert.equal(getNextTimeOfDayId('morning'), 'noon');
  assert.equal(getNextTimeOfDayId('noon'), 'afternoon');
  assert.equal(getNextTimeOfDayId('afternoon'), 'night');
  assert.equal(getNextTimeOfDayId('night'), 'morning');
});

test('pixel sky replacer erases daytime blue sky and yellow sun, replaces with sunset or starry night, and isolates indoor windows without bleeding into walls or mint rugs', () => {
  const w = 100;
  const h = 80;
  const fillRect = (
    buf: Uint8ClampedArray,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r: number,
    g: number,
    b: number,
  ) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * w + x) * 4;
        buf[i] = r;
        buf[i + 1] = g;
        buf[i + 2] = b;
        buf[i + 3] = 255;
      }
    }
  };
  const pxAt = (buf: Uint8ClampedArray, x: number, y: number) => {
    const i = (y * w + x) * 4;
    return [buf[i], buf[i + 1], buf[i + 2]] as const;
  };

  // 1) Synthetic outdoor plate: cyan sky, yellow sun, cream cloud, green tree, pink sakura, warm ground
  const outdoor = new Uint8ClampedArray(w * h * 4);
  fillRect(outdoor, 0, 0, w, 40, 180, 230, 250); // cyan-blue daytime sky
  fillRect(outdoor, 12, 8, 22, 18, 255, 235, 110); // painted yellow daytime sun
  fillRect(outdoor, 52, 10, 68, 18, 250, 244, 230); // cream cloud
  fillRect(outdoor, 0, 32, 32, 60, 140, 205, 115); // green tree canopy
  fillRect(outdoor, 72, 24, 96, 48, 252, 205, 218); // pink cherry blossom tree
  fillRect(outdoor, 0, 40, w, h, 230, 210, 150); // sunlit meadow ground

  const segOut = segmentSkyAndClouds(outdoor, w, h, true);
  assert.ok(segOut.skyMask[5 * w + 40] > 0.85, 'Sky blue pixel must be strongly masked as sky');
  assert.ok(segOut.skyMask[13 * w + 17] > 0.85, 'Yellow daytime sun must be absorbed into skyMask so it is erased');
  assert.ok(segOut.cloudMask[14 * w + 60] > 0.85, 'Cream cloud inside sky must be masked as cloud');
  assert.equal(segOut.skyMask[45 * w + 15], 0, 'Green tree must stay untouched by skyMask');
  assert.equal(segOut.skyMask[36 * w + 84], 0, 'Pink cherry blossom must stay untouched by skyMask');
  assert.equal(segOut.skyMask[65 * w + 50], 0, 'Ground must stay untouched by skyMask');

  // Night transformation turns blue sky & erased yellow sun into deep dark midnight indigo
  const outdoorNight = new Uint8ClampedArray(outdoor);
  transformBackgroundPixels(outdoorNight, w, h, {
    timeOfDayId: 'night',
    isOutdoor: true,
    fxEnabled: false,
    strength: 0.95,
  });
  const [skyNR, skyNG, skyNB] = pxAt(outdoorNight, 40, 5);
  const [sunNR, sunNG, sunNB] = pxAt(outdoorNight, 17, 13);
  const [cloudNR, , cloudNB] = pxAt(outdoorNight, 60, 14);
  const [treeNR, treeNG, treeNB] = pxAt(outdoorNight, 15, 45);
  assert.ok(skyNR < 70 && skyNB > skyNR + 25, `Night sky should be deep indigo (got ${skyNR},${skyNG},${skyNB})`);
  assert.ok(sunNR < 85 && sunNB > sunNR + 20, `Painted yellow sun must be erased into night sky (got ${sunNR},${sunNG},${sunNB})`);
  assert.ok(cloudNB > cloudNR, 'Night clouds should shift to cool moonlit twilight indigo');
  assert.ok(treeNG > treeNR && treeNG > treeNB * 0.75, 'Green tree should retain leafy character under moonlight');

  // Sunset (Sore) transformation turns daytime blue sky into warm golden-coral sunset sky
  const outdoorSunset = new Uint8ClampedArray(outdoor);
  transformBackgroundPixels(outdoorSunset, w, h, {
    timeOfDayId: 'afternoon',
    isOutdoor: true,
    fxEnabled: true,
    strength: 0.95,
  });
  const [sunSkyR, , sunSkyB] = pxAt(outdoorSunset, 40, 28);
  assert.ok(sunSkyR > sunSkyB + 20, `Sunset sky should be warm coral/amber (got R=${sunSkyR}, B=${sunSkyB})`);

  // 2) Synthetic indoor plate: pastel blue ceiling at top edge, cream walls, bottom mint rug, and a blue-sky window pane
  const indoor = new Uint8ClampedArray(w * h * 4);
  fillRect(indoor, 0, 0, w, 58, 248, 238, 210); // warm cream wall
  fillRect(indoor, 24, 0, 76, 8, 178, 224, 248); // pastel blue indoor ceiling touching top edge y=0
  fillRect(indoor, 0, 58, w, h, 165, 228, 210); // mint floor rug at bottom
  fillRect(indoor, 32, 12, 62, 34, 185, 232, 250); // blue daytime sky seen through framed window
  fillRect(indoor, 40, 18, 52, 24, 250, 246, 236); // small cloud inside window

  const segIn = segmentSkyAndClouds(indoor, w, h, false);
  assert.ok(segIn.skyMask[15 * w + 36] > 0.85, 'Indoor window sky pane must be detected');
  assert.ok(segIn.cloudMask[21 * w + 46] > 0.85, 'Cloud inside window pane must be detected');
  assert.equal(segIn.skyMask[3 * w + 50], 0, 'Pastel blue indoor ceiling touching top edge must never be masked as window sky');
  assert.equal(segIn.skyMask[10 * w + 10], 0, 'Indoor cream wall must never be treated as sky');
  assert.equal(segIn.skyMask[70 * w + 50], 0, 'Indoor bottom mint rug must never be treated as sky');

  // Indoor night turns the window pane into deep starry night indigo while keeping cream walls warm
  const indoorNight = new Uint8ClampedArray(indoor);
  transformBackgroundPixels(indoorNight, w, h, {
    timeOfDayId: 'night',
    isOutdoor: false,
    fxEnabled: false,
    strength: 0.95,
  });
  const [winR, , winB] = pxAt(indoorNight, 36, 15);
  const [wallR, , wallB] = pxAt(indoorNight, 10, 10);
  assert.ok(winR < 90 && winB > winR + 20, `Indoor window at night should become dark night sky (got R=${winR}, B=${winB})`);
  assert.ok(wallR > wallB, `Indoor wall at night should stay warm cozy amber (got R=${wallR}, B=${wallB})`);

  // Deterministic cache key buckets
  const k1 = buildSkyCacheKey('/a.jpg', {timeOfDayId: 'night', isOutdoor: true, fxEnabled: true, strength: 0.92});
  const k2 = buildSkyCacheKey('/a.jpg', {timeOfDayId: 'afternoon', isOutdoor: true, fxEnabled: true, strength: 0.92});
  assert.notEqual(k1, k2);
});

test('indoor glass engine detects backlit white window panes, relights backyard foliage behind glass, and enables top-edge glass roofs only for skylight rooms', () => {
  assert.equal(isSkylightGlassRoom('house_greenhouse'), true);
  assert.equal(isSkylightGlassRoom('house_attic_loft'), true);
  assert.equal(isSkylightGlassRoom('bedroom_cozy'), false);
  assert.equal(isSkylightGlassRoom('living_stairs'), false);

  const w = 120;
  const h = 90;
  const fillRect = (
    buf: Uint8ClampedArray,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r: number,
    g: number,
    b: number,
  ) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * w + x) * 4;
        buf[i] = r;
        buf[i + 1] = g;
        buf[i + 2] = b;
        buf[i + 3] = 255;
      }
    }
  };
  const pxAt = (buf: Uint8ClampedArray, x: number, y: number) => {
    const i = (y * w + x) * 4;
    return [buf[i], buf[i + 1], buf[i + 2]] as const;
  };

  // Synthetic kitchen/classroom indoor scene: warm cream wall, dark wood window frame,
  // overexposed backlit white/ice-cyan upper glass sky, and sunlit green garden bush in lower glass pane
  const kitchen = new Uint8ClampedArray(w * h * 4);
  fillRect(kitchen, 0, 0, w, h, 248, 238, 210); // warm cream wall
  fillRect(kitchen, 40, 14, 80, 56, 145, 102, 72); // wooden window frame
  fillRect(kitchen, 43, 17, 77, 35, 246, 253, 255); // backlit pure white-cyan window sky
  fillRect(kitchen, 43, 35, 77, 53, 182, 224, 152); // sunny pastel green bush outside window

  const segKitchen = segmentSkyAndClouds(kitchen, w, h, false, false);
  assert.ok(segKitchen.windowBoxes.length >= 1, 'Backlit white window pane must be detected');
  assert.ok(segKitchen.skyMask[24 * w + 60] > 0.85, 'Backlit white window sky must be strongly masked');
  assert.ok(
    segKitchen.windowOutdoorMask[44 * w + 60] > 0.85,
    'Sunlit outdoor bush below window sky must be detected in windowOutdoorMask',
  );
  assert.equal(segKitchen.skyMask[10 * w + 10], 0, 'Indoor cream wall must never be masked as window sky');
  assert.equal(segKitchen.windowOutdoorMask[10 * w + 10], 0, 'Indoor cream wall must never be masked as outdoor foliage');

  // Night transformation turns BOTH backlit white sky AND sunny outdoor bush into cohesive night scene
  const kitchenNight = new Uint8ClampedArray(kitchen);
  transformBackgroundPixels(kitchenNight, w, h, {
    timeOfDayId: 'night',
    isOutdoor: false,
    fxEnabled: false,
    strength: 0.95,
  });
  const [skyR, , skyB] = pxAt(kitchenNight, 60, 24);
  const [bushR, bushG, bushB] = pxAt(kitchenNight, 60, 44);
  const [wallR, , wallB] = pxAt(kitchenNight, 10, 10);
  assert.ok(skyR < 75 && skyB > skyR + 25, `Backlit window sky at night must become dark indigo (got R=${skyR}, B=${skyB})`);
  assert.ok(bushB > bushG && bushR < 90, `Backyard bush behind glass at night must become dark moonlit blue-green (got ${bushR},${bushG},${bushB})`);
  assert.ok(wallR > wallB, `Indoor cream wall must stay warm cozy evening (got R=${wallR}, B=${wallB})`);

  // Skylight room (allowTopEdgeGlass=true) detects glass roof touching y=0
  const greenhouse = new Uint8ClampedArray(w * h * 4);
  fillRect(greenhouse, 0, 0, w, h, 244, 236, 212);
  fillRect(greenhouse, 20, 0, 100, 28, 178, 228, 250); // glass skylight touching top edge
  const segRoofBlocked = segmentSkyAndClouds(greenhouse, w, h, false, false);
  const segRoofAllowed = segmentSkyAndClouds(greenhouse, w, h, false, true);
  assert.equal(segRoofBlocked.skyMask[10 * w + 60], 0, 'Closed-ceiling rooms reject top-edge blue ceiling');
  assert.ok(segRoofAllowed.skyMask[10 * w + 60] > 0.85, 'Skylight glass-roof rooms replace top-edge glass sky');
});

test('indoor night mode neutralizes painted daytime sunbeam shafts and yellow floor sunlight patches streaming through glass windows', () => {
  const w = 140;
  const h = 100;
  const fillRect = (
    buf: Uint8ClampedArray,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r: number,
    g: number,
    b: number,
  ) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * w + x) * 4;
        buf[i] = r;
        buf[i + 1] = g;
        buf[i + 2] = b;
        buf[i + 3] = 255;
      }
    }
  };
  const lumAt = (buf: Uint8ClampedArray, x: number, y: number) => {
    const i = (y * w + x) * 4;
    return 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
  };
  const pxAt = (buf: Uint8ClampedArray, x: number, y: number) => {
    const i = (y * w + x) * 4;
    return [buf[i], buf[i + 1], buf[i + 2]] as const;
  };

  // Synthetic sunlit kitchen-like room:
  // - Sage wall (top 68px) + warm tan wooden floor (bottom 32px)
  // - Framed center glass window (x=54..86, y=14..40)
  // - Painted bright yellow-white daytime sunbeam on wall (x=48..92, y=42..68)
  // - Painted bright yellow daytime sunlight rectangle on floor (x=42..98, y=72..94)
  const room = new Uint8ClampedArray(w * h * 4);
  fillRect(room, 0, 0, w, 68, 178, 202, 172); // unlit sage wall (lum ~ 191)
  fillRect(room, 0, 68, w, h, 210, 172, 124); // unlit wooden floor (lum ~ 178)
  fillRect(room, 52, 12, 88, 42, 138, 98, 68); // wooden window frame
  fillRect(room, 55, 15, 85, 39, 185, 232, 250); // daytime blue sky through window
  fillRect(room, 48, 44, 92, 68, 224, 238, 200); // painted daytime sunbeam shaft on wall (lum ~ 230, +39)
  fillRect(room, 42, 72, 98, 94, 252, 236, 156); // painted bright yellow sunlight rectangle on floor (lum ~ 232, +54)

  const dayWallGap = Math.abs(lumAt(room, 70, 56) - lumAt(room, 14, 56));
  const dayFloorGap = Math.abs(lumAt(room, 70, 82) - lumAt(room, 14, 82));
  assert.ok(dayWallGap > 30, `Daytime wall sunbeam gap should be strong (got ${dayWallGap})`);
  assert.ok(dayFloorGap > 45, `Daytime floor sunlight patch gap should be strong (got ${dayFloorGap})`);

  const nightRoom = new Uint8ClampedArray(room);
  transformBackgroundPixels(nightRoom, w, h, {
    timeOfDayId: 'night',
    isOutdoor: false,
    fxEnabled: false,
    strength: 0.95,
  });

  const nightWallGap = Math.abs(lumAt(nightRoom, 70, 56) - lumAt(nightRoom, 14, 56));
  const nightFloorGap = Math.abs(lumAt(nightRoom, 70, 82) - lumAt(nightRoom, 14, 82));
  const [winR, , winB] = pxAt(nightRoom, 70, 25);
  const [beamFloorR, beamFloorG, beamFloorB] = pxAt(nightRoom, 70, 82);
  const [unlitFloorR, unlitFloorG, unlitFloorB] = pxAt(nightRoom, 14, 82);

  assert.ok(winR < 80 && winB > winR + 25, `Window sky must turn deep midnight indigo (got R=${winR}, B=${winB})`);
  assert.ok(
    nightWallGap < 10,
    `Painted daytime wall sunbeam must be neutralized at night (gap=${nightWallGap.toFixed(1)})`,
  );
  assert.ok(
    nightFloorGap < 10,
    `Painted daytime floor sunlight rectangle must be neutralized at night (gap=${nightFloorGap.toFixed(1)})`,
  );
  assert.ok(
    Math.abs((beamFloorG - beamFloorB) - (unlitFloorG - unlitFloorB)) < 16,
    `Floor sunlight patch yellow tint must match unlit evening wood floor (beam=${beamFloorR},${beamFloorG},${beamFloorB} vs unlit=${unlitFloorR},${unlitFloorG},${unlitFloorB})`,
  );
});

test('draggable stage lights clamp positions, enforce max lamp cap, switch presets, tilt spotlights, and map to Three.js world space', () => {
  // Position clamping keeps lamp handles reachable inside viewport bounds
  const clampedLow = clampStageLightPosition(-0.5, -0.2);
  const clampedHigh = clampStageLightPosition(1.8, 1.5);
  assert.ok(clampedLow.xNorm >= 0.03 && clampedLow.xNorm <= 0.1);
  assert.ok(clampedLow.yNorm >= 0.04 && clampedLow.yNorm <= 0.12);
  assert.ok(clampedHigh.xNorm >= 0.9 && clampedHigh.xNorm <= 0.98);
  assert.ok(clampedHigh.yNorm >= 0.85 && clampedHigh.yNorm <= 0.96);

  // Move & patch helpers immutably update only the target lamp
  const moved = moveStageLightInList(DEFAULT_STAGE_LIGHTS_SETTINGS.lights, 'lamp_1', 0.72, 0.34);
  assert.equal(moved[0].xNorm, 0.72);
  assert.equal(moved[0].yNorm, 0.34);
  assert.equal(DEFAULT_STAGE_LIGHTS_SETTINGS.lights[0].xNorm, 0.28);

  const patched = patchStageLightInList(moved, 'lamp_1', {type: 'spotlight', beamAngleDeg: 28, intensity: 1.25});
  assert.equal(patched[0].type, 'spotlight');
  assert.equal(patched[0].beamAngleDeg, 28);
  assert.equal(patched[0].intensity, 1.25);

  // Adding lamps respects MAX_STAGE_LIGHTS (4) cap
  let list = [...DEFAULT_STAGE_LIGHTS_SETTINGS.lights];
  while (list.length < MAX_STAGE_LIGHTS) {
    const next = createNextStageLight(list);
    assert.ok(next, 'Should create a new lamp while below MAX_STAGE_LIGHTS');
    list = [...list, next];
  }
  assert.equal(list.length, MAX_STAGE_LIGHTS);
  assert.equal(createNextStageLight(list), null);

  // Presets configure expected lamps & types
  const dual = applyStageLightPreset('studio_dual', true);
  assert.equal(dual.enabled, true);
  assert.equal(dual.lights.length, 2);
  const spot = applyStageLightPreset('stage_spotlight', true);
  assert.equal(spot.lights[0].type, 'spotlight');

  // Three.js 3D world mapping: left -> negative X, right -> positive X, top -> higher Y, disabled -> 0 intensity
  const leftLamp = {...DEFAULT_STAGE_LIGHTS_SETTINGS.lights[0], xNorm: 0.15, yNorm: 0.2, depthZ: 1.6, intensity: 1.0};
  const rightLamp = {...DEFAULT_STAGE_LIGHTS_SETTINGS.lights[0], xNorm: 0.85, yNorm: 0.75, depthZ: 1.6, intensity: 1.0};
  const leftWorld = mapStageLightToThreeWorld(leftLamp, true);
  const rightWorld = mapStageLightToThreeWorld(rightLamp, true);
  assert.ok(leftWorld.position[0] < 0, `Left lamp should map to negative 3D X (got ${leftWorld.position[0]})`);
  assert.ok(rightWorld.position[0] > 0, `Right lamp should map to positive 3D X (got ${rightWorld.position[0]})`);
  assert.ok(leftWorld.position[1] > rightWorld.position[1], 'Higher lamp on screen should map to higher 3D Y');
  assert.ok(leftWorld.intensity > 0);
  assert.equal(mapStageLightToThreeWorld(leftLamp, false).intensity, 0);
  assert.equal(mapStageLightToThreeWorld({...leftLamp, enabled: false}, true).intensity, 0);

  // Spotlight cone tilts cleanly right vs left based on beamAngleDeg
  const spotRight = computeSpotlightConeGeometry({...spot.lights[0], xNorm: 0.5, yNorm: 0.2, beamAngleDeg: 35}, 1000, 600);
  const spotLeft = computeSpotlightConeGeometry({...spot.lights[0], xNorm: 0.5, yNorm: 0.2, beamAngleDeg: -35}, 1000, 600);
  assert.ok(spotRight.tx > spotRight.ox, 'Positive beamAngleDeg must tilt cone to the right');
  assert.ok(spotLeft.tx < spotLeft.ox, 'Negative beamAngleDeg must tilt cone to the left');
});

test('storybook 3D prop style softens saturated fills, lifts dark tones, derives soft self-colored outlines, and thins small-prop strokes', () => {
  // 1. Harsh saturated red apple & dark brown table legs are eased into airy storybook gouache tones
  const rawApple = 0xe85a4f;
  const rawAppleHsl = rgbNormToHsl(...Object.values(hexToRgbNorm(rawApple)) as [number, number, number]);
  const softApple = harmonizeStorybookPropColor(rawApple);
  const softAppleHsl = rgbNormToHsl(...Object.values(hexToRgbNorm(softApple)) as [number, number, number]);
  assert.ok(
    softAppleHsl.s < rawAppleHsl.s,
    `Harmonized prop color should reduce harsh digital saturation (${softAppleHsl.s.toFixed(2)} vs ${rawAppleHsl.s.toFixed(2)})`,
  );
  assert.ok(
    softAppleHsl.l > rawAppleHsl.l,
    `Harmonized prop color should lift heavy tones into airy sunlit luminance (${softAppleHsl.l.toFixed(2)} vs ${rawAppleHsl.l.toFixed(2)})`,
  );

  // 2. Soft colored-pencil outlines stay gentle & self-colored (never harsh near-black charcoal)
  const palWood = buildStorybookPropPalette(0xcf9162, {hintOutlineHex: 0x6e3f2d});
  const palMint = buildStorybookPropPalette(0x9cd8bd, {hintOutlineHex: 0x3a544a});
  const woodOutRgb = hexToRgbNorm(palWood.outlineHex);
  const mintOutRgb = hexToRgbNorm(palMint.outlineHex);
  const woodOutHsl = rgbNormToHsl(woodOutRgb.r, woodOutRgb.g, woodOutRgb.b);
  const mintOutHsl = rgbNormToHsl(mintOutRgb.r, mintOutRgb.g, mintOutRgb.b);
  assert.ok(
    woodOutHsl.l >= 0.32 && woodOutHsl.l <= 0.58,
    `Wood outline must stay warm cocoa-pencil (neither black nor chalky, L=${woodOutHsl.l.toFixed(2)})`,
  );
  assert.ok(
    mintOutHsl.l >= 0.34 && mintOutHsl.l <= 0.60,
    `Mint outline must stay warm sage-pencil (L=${mintOutHsl.l.toFixed(2)})`,
  );
  assert.notEqual(palWood.outlineHex, palMint.outlineHex, 'Different prop colors must produce distinct sel-out tones');

  // 3. Top face is brighter than fill and shadow is softer/darker than fill
  const fillL = rgbNormToHsl(...Object.values(hexToRgbNorm(palWood.fillHex)) as [number, number, number]).l;
  const topL = rgbNormToHsl(...Object.values(hexToRgbNorm(palWood.topHex)) as [number, number, number]).l;
  const shadowL = rgbNormToHsl(...Object.values(hexToRgbNorm(palWood.shadowHex)) as [number, number, number]).l;
  assert.ok(topL > fillL, 'Storybook top face should be softly brighter than side fill');
  assert.ok(shadowL < fillL, 'Storybook shadow color should be softly darker than side fill');

  // 4. Tiny props (mugs, knobs, fruit) get thinner pencil outline scaling than big furniture
  const cupScale = computeOutlineSizeFactor(0.11);
  const tableScale = computeOutlineSizeFactor(1.1);
  assert.ok(cupScale < tableScale, `Small prop outline (${cupScale}) must be thinner than large furniture (${tableScale})`);
  assert.ok(deriveStorybookOutlineColor(palMint.fillHex) !== 0x000000);
});

test('Flat 2D + Locked 2.5D mode flattens straight-elevation beds/sofas while preserving true perspective depth & alignment in angled rooms (house_tatami) and non-front POVs', () => {
  // 1. Perspective mode classifier distinguishes straight front rooms from angled 2-point corner rooms & non-front POVs
  assert.equal(getRoomPerspectiveMode('bedroom_cozy', 'front'), 'straight_elevation');
  assert.equal(getRoomPerspectiveMode('living_sofa', 'front'), 'straight_elevation');
  assert.equal(getRoomPerspectiveMode('house_tatami', 'front'), 'angled_corner');
  assert.equal(getRoomPerspectiveMode('living_stairs', 'side'), 'angled_pov');
  assert.equal(getRoomPerspectiveMode('living_stairs', 'corner'), 'angled_pov');
  assert.equal(getRoomPerspectiveMode('bedroom_cozy', 'reverse'), 'angled_pov');

  // 2. Pure depth-scale helper flattens straight front-facing furniture (<0.6), preserves 1.0x for angled perspectives & rotated props, and restores 1.0x in Orbit 3D / Soft 3D
  assert.ok(computeProp2DDepthScale(false, true, false, 0, false) < 0.6);
  assert.ok(computeProp2DDepthScale(false, true, true, 0, false) >= 0.72 && computeProp2DDepthScale(false, true, true, 0, false) < 0.85);
  assert.equal(computeProp2DDepthScale(false, true, false, 0.25, false), 1.0);
  assert.equal(computeProp2DDepthScale(false, true, false, 0, true), 1.0);
  assert.equal(computeProp2DDepthScale(true, true, false, 0, false), 1.0);
  assert.equal(computeProp2DDepthScale(false, false, false, 0, false), 1.0);

  // 3. Flat 2D NPR shading profile eliminates 3D specular, fresnel, and wrap diffuse while enforcing crisp 2D outlines and crease ink
  const flatProfile = computeStorybookFlat2DProfile(true);
  const softProfile = computeStorybookFlat2DProfile(false);
  assert.equal(flatProfile.specularStrength, 0);
  assert.equal(flatProfile.fresnelStrength, 0);
  assert.equal(flatProfile.wrapDiffuseStrength, 0);
  assert.ok(flatProfile.creaseInkStrength >= 0.5);
  assert.ok(flatProfile.outlineMinAlpha >= 0.9);
  assert.ok(softProfile.wrapDiffuseStrength > 0);
  assert.ok(softProfile.specularStrength > 0);

  // 4. Straight front rooms (bedroom_cozy, living_sofa) flatten in Locked 2.5D + Flat 2D and restore cleanly in Orbit 3D & Soft 3D
  for (const roomId of ['bedroom_cozy', 'living_sofa'] as const) {
    const handle = buildHybridRoomSet(roomId, 'front');
    handle.setRenderMode('hero3d', null, 1.0, true);
    handle.setCameraMode(false);

    const flatScales = handle.root.children
      .filter((c) => c.type === 'Group' && c.visible)
      .map((c) => c.scale.z);
    assert.ok(
      flatScales.some((sz) => sz < 0.6),
      `${roomId} must flatten primary bed/sofa group scale.z below 0.6 in Locked 2.5D + Flat 2D (got ${flatScales.join(', ')})`,
    );

    handle.setCameraMode(true);
    for (const c of handle.root.children.filter((x) => x.type === 'Group')) {
      assert.equal(c.scale.z, 1.0, `${roomId} Orbit 3D must restore every group scale.z to 1.0`);
    }

    handle.setCameraMode(false);
    handle.setRenderMode('hero3d', null, 1.0, false);
    for (const c of handle.root.children.filter((x) => x.type === 'Group')) {
      assert.equal(c.scale.z, 1.0, `${roomId} Soft 3D must keep group scale.z at 1.0`);
    }

    handle.dispose();
  }

  // 5. Angled 2-point room (house_tatami) & non-front POVs (side/corner) keep true 1.0x perspective depth, align tatami props cleanly with zero table/cabinet overlap, and attach floor contact shadows
  const tatami = buildHybridRoomSet('house_tatami', 'front');
  tatami.setRenderMode('hero3d', null, 1.0, true);
  tatami.setCameraMode(false);
  const tatamiGroups = tatami.root.children.filter((c) => c.type === 'Group');
  for (const g of tatamiGroups) {
    assert.equal(g.scale.z, 1.0, `house_tatami group ${g.name} must preserve 1.0x perspective depth`);
    assert.ok(Math.abs(g.rotation.y) >= 0.25, `house_tatami group ${g.name} must align with the diagonal tatami perspective`);
    const hasContactShadow = g.children.some((ch) => ch.name.endsWith('_contact_shadow'));
    assert.equal(hasContactShadow, true, `house_tatami group ${g.name} must include a soft floor contact shadow`);
  }
  const chabudai = tatamiGroups.find((g) => g.name === 'tatami_chabudai')!;
  const shoji = tatamiGroups.find((g) => g.name === 'tatami_shoji_cabinet')!;
  assert.ok(shoji.position.x - chabudai.position.x >= 0.95, 'Chabudai tea table and Shoji tea chest must have generous separation with zero overlap');
  tatami.dispose();

  for (const povId of ['side', 'corner'] as const) {
    const povHandle = buildHybridRoomSet('living_stairs', povId);
    povHandle.setRenderMode('hero3d', null, 1.0, true);
    povHandle.setCameraMode(false);
    for (const g of povHandle.root.children.filter((c) => c.type === 'Group')) {
      assert.ok(
        Math.abs(g.scale.z - g.scale.x) < 1e-6,
        `living_stairs:${povId} group ${g.name} must not shear rotated POV props (x=${g.scale.x}, z=${g.scale.z})`,
      );
    }
    povHandle.dispose();
  }
});

test('automatic 2D plate color harmony extracts warm wood vs cool poolside ambience, ink warmth, sunlit floor bounce, and syncs live prop shaders', () => {
  // 1. Synthesize a warm honey-apricot treehouse plate with dark caramel wood lines & bright center sunlit floor patch
  const w = 40;
  const h = 24;
  const warmPixels = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let r = 242;
      let g = 182;
      let b = 114;
      // Dark caramel painted wood lines near top/left shelves
      if (y < 12 && (x % 6 === 0 || y % 5 === 0)) {
        r = 166;
        g = 96;
        b = 50;
      }
      // Bright yellow-cream floor sunbeam centered in lower half
      if (y >= 13 && x >= 13 && x <= 26) {
        r = 255;
        g = 245;
        b = 186;
      }
      warmPixels[idx] = r;
      warmPixels[idx + 1] = g;
      warmPixels[idx + 2] = b;
      warmPixels[idx + 3] = 255;
    }
  }

  const warmHarmony = extractPlateColorHarmonyFromPixels(warmPixels, w, h);
  assert.equal(warmHarmony.gradeStrength, 1);
  assert.ok(warmHarmony.warmthShift > 0.35, `Warm wood plate must yield positive warmthShift (got ${warmHarmony.warmthShift})`);
  assert.ok(
    warmHarmony.ambientGain[0] > warmHarmony.ambientGain[2] + 0.14,
    `Warm wood plate must boost red/warmth over cool blue (${warmHarmony.ambientGain.join(', ')})`,
  );
  assert.ok(
    warmHarmony.saturationBoost > 1.04,
    `Rich warm wood plate must preserve/boost vibrancy (got ${warmHarmony.saturationBoost})`,
  );
  assert.ok(
    warmHarmony.sunStrength > 0.25 && Math.abs(warmHarmony.sunBiasX) < 0.25,
    `Center floor sunbeam must be detected with near-zero sunBiasX (strength=${warmHarmony.sunStrength}, biasX=${warmHarmony.sunBiasX})`,
  );
  const warmInkRgb = hexToRgbNorm(warmHarmony.inkTintHex);
  const warmInkHsl = rgbNormToHsl(warmInkRgb.r, warmInkRgb.g, warmInkRgb.b);
  assert.ok(
    warmInkRgb.r > warmInkRgb.b + 0.12 && warmInkHsl.l >= 0.35 && warmInkHsl.l <= 0.54,
    `Extracted wood ink must be warm caramel-sienna (L=${warmInkHsl.l.toFixed(2)})`,
  );

  // 2. Synthesize a cool aqua poolside plate -> must shift cooler (B > R) instead of forcing warm wood tint
  const coolPixels = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    coolPixels[i * 4] = 152;
    coolPixels[i * 4 + 1] = 212;
    coolPixels[i * 4 + 2] = 236;
    coolPixels[i * 4 + 3] = 255;
  }
  const coolHarmony = extractPlateColorHarmonyFromPixels(coolPixels, w, h);
  assert.ok(coolHarmony.warmthShift < -0.25, `Cool aqua plate must yield negative warmthShift (got ${coolHarmony.warmthShift})`);
  assert.ok(
    coolHarmony.ambientGain[2] > coolHarmony.ambientGain[0] + 0.12,
    `Cool aqua plate must boost blue/aqua over red (${coolHarmony.ambientGain.join(', ')})`,
  );

  // 3. HybridPropHandle.setPlateHarmony pushes live uniforms onto prop & outline shaders and resets cleanly on null
  const treehouseSide = buildHybridRoomSet('house_treehouse', 'side');
  treehouseSide.setPlateHarmony(warmHarmony);
  let checkedShaders = 0;
  treehouseSide.root.traverse((obj) => {
    const mat = (obj as {material?: {uniforms?: Record<string, {value: unknown}>}}).material;
    if (mat?.uniforms?.uPlateParams) {
      const params = mat.uniforms.uPlateParams.value as {x: number; y: number; z: number};
      assert.equal(params.x, 1);
      assert.ok(Math.abs(params.y - warmHarmony.saturationBoost) < 1e-4);
      checkedShaders++;
    }
  });
  assert.ok(checkedShaders >= 4, `Expected live plate harmony uniforms on treehouse props & outlines (found ${checkedShaders})`);

  treehouseSide.setPlateHarmony(null);
  treehouseSide.root.traverse((obj) => {
    const mat = (obj as {material?: {uniforms?: Record<string, {value: unknown}>}}).material;
    if (mat?.uniforms?.uPlateParams) {
      const params = mat.uniforms.uPlateParams.value as {x: number};
      assert.equal(params.x, NEUTRAL_PLATE_COLOR_HARMONY.gradeStrength);
    }
  });
  treehouseSide.dispose();
});

test('122-item 3D toys & stage props catalog covers 7 categories, filters cleanly, and builds valid multi-part Three.js storybook meshes', () => {
  assert.ok(STAGE_PROPS.length >= 120, `Expected >=120 stage props, got ${STAGE_PROPS.length}`);
  assert.equal(STAGE_PROPS.length, 122);
  assert.equal(PROP_CATEGORIES.length, 8);

  // Unique IDs and complete category sums
  const uniqueIds = new Set(STAGE_PROPS.map((p) => p.id));
  assert.equal(uniqueIds.size, STAGE_PROPS.length);

  const counts = getStagePropCategoryCounts();
  assert.equal(counts.all, STAGE_PROPS.length);
  const sum = PROP_CATEGORIES.filter((c) => c.id !== 'all').reduce((acc, c) => acc + counts[c.id], 0);
  assert.equal(sum, STAGE_PROPS.length);
  assert.ok(counts.toys >= 30, 'Toys category must have at least 30 items');

  // Legacy 5 prop IDs remain intact
  for (const legacyId of ['ball', 'star', 'chair', 'table', 'mattress'] as const) {
    assert.ok(uniqueIds.has(legacyId), `Legacy prop ${legacyId} must remain in STAGE_PROPS`);
  }

  // Search & category filter work across Indonesian labels and keywords
  const teddyMatches = filterStageProps('all', 'beruang');
  assert.ok(teddyMatches.some((p) => p.id === 'teddy_bear'));
  const rocketMatches = filterStageProps('toys', 'roket');
  assert.ok(rocketMatches.some((p) => p.id === 'toy_rocket'));
  const cakeMatches = filterStageProps('food', 'kue');
  assert.ok(cakeMatches.length >= 2);

  // Quick packs reference valid unique prop IDs
  assert.ok(PROP_QUICK_PACKS.length >= 6);
  for (const pack of PROP_QUICK_PACKS) {
    assert.ok(pack.propIds.length >= 6);
    for (const pid of pack.propIds) {
      assert.ok(uniqueIds.has(pid), `Quick pack ${pack.id} references unknown prop ${pid}`);
    }
  }

  // Smart placement spreads multiple spawned props across the floor without piling at origin
  const samplePack = PROP_QUICK_PACKS[0].propIds;
  const coords = samplePack.map((id, idx) => computeSmartPropPlacement(id, idx, samplePack.length));
  const uniqueCoords = new Set(coords.map(([x, , z]) => `${x.toFixed(2)},${z.toFixed(2)}`));
  assert.equal(uniqueCoords.size, samplePack.length);

  // Every single one of the 122 props constructs a valid multi-part Three.js Group with PlateColorHarmony uniforms
  const sharedUniforms = createDefaultStagePropUniforms();
  for (const prop of STAGE_PROPS) {
    const group = buildStageProp(prop.id, sharedUniforms);
    assert.equal(group.name, `prop_${prop.id}`);
    let meshCount = 0;
    let harmonyMeshCount = 0;
    group.traverse((obj) => {
      const m = obj as {isMesh?: boolean; material?: {uniforms?: Record<string, unknown>}};
      if (m.isMesh) {
        meshCount += 1;
        if (m.material?.uniforms?.uPlateParams) {
          harmonyMeshCount += 1;
        }
      }
    });
    assert.ok(meshCount >= 2, `Prop ${prop.id} should have at least 2 meshes (got ${meshCount})`);
    assert.ok(harmonyMeshCount >= 1, `Prop ${prop.id} should wire PlateColorHarmony shader uniforms`);
  }
});

test('parseStudioManifest v2 merges 154 Halo clips, 80 Bluey clips, and 785 Naoki clips with strict rig filtering', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const root = process.cwd();

  const manifestPath = path.resolve(
    root,
    'studio-assets/project/showcase/animations/showcase_all_manifest.json',
  );
  const blueyPath = path.resolve(
    root,
    'studio-assets/project/showcase/animations/halo_bluey_manifest.json',
  );
  assert.ok(fs.existsSync(manifestPath), 'Synced showcase_all_manifest.json must exist locally');
  assert.ok(fs.existsSync(blueyPath), 'Synced halo_bluey_manifest.json must exist locally');

  const manifestJson = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const blueyJson = JSON.parse(fs.readFileSync(blueyPath, 'utf8'));
  const merged = parseStudioManifest(manifestJson, FALLBACK_CATALOG_ACTIONS, blueyJson);

  const haloActions = filterCatalogActions(merged, {
    pack: 'all',
    soloOnly: false,
    query: '',
    rigType: 'halo_cat',
  });
  const naokiActions = filterCatalogActions(merged, {
    pack: 'all',
    soloOnly: false,
    query: '',
    rigType: 'naoki',
  });

  // 154 Halo clips + 80 Bluey clips = 234 actions for Halo cats
  assert.equal(haloActions.length, 234);
  // 785 Naoki clips (1 Dance + 71 Halo + 30 Mixamo + 25 Katalog200 + 10 ActorCore + 648 Meshy AI)
  assert.equal(naokiActions.length, 785);

  // Verify cat-only packs don't leak into Naoki, and Meshy/ActorCore don't leak into Halo cats
  assert.equal(
    filterCatalogActions(merged, {pack: 'bluey', soloOnly: false, query: '', rigType: 'halo_cat'})
      .length,
    80,
  );
  assert.equal(
    filterCatalogActions(merged, {pack: 'bluey', soloOnly: false, query: '', rigType: 'naoki'})
      .length,
    0,
  );
  assert.equal(
    filterCatalogActions(merged, {pack: 'meshy', soloOnly: false, query: '', rigType: 'naoki'})
      .length,
    648,
  );
  assert.equal(
    filterCatalogActions(merged, {pack: 'meshy', soloOnly: false, query: '', rigType: 'halo_cat'})
      .length,
    0,
  );

  // Verify all 12 synced character meta JSONs exist locally in studio-assets/ and match latest GLB URLs
  for (const ch of CHARACTERS) {
    const relMeta = ch.metaUrl.replace(/^\/api\/studio\//, '');
    const metaAbs = path.resolve(root, 'studio-assets', relMeta);
    assert.ok(
      fs.existsSync(metaAbs),
      `Local synced meta JSON missing for ${ch.id}: ${relMeta}`,
    );
    const metaJson = JSON.parse(fs.readFileSync(metaAbs, 'utf8'));
    const expectedGlbPath = ch.glbUrl.replace(/^\/api\/studio/, '');
    assert.equal(metaJson.glb, expectedGlbPath, `Meta GLB mismatch for ${ch.id}`);
  }
  for (const jsonFile of [
    'project/showcase/animations/showcase_all_manifest.json',
    'project/showcase/animations/halo_bluey_manifest.json',
    'project/showcase/animations/evaluasi_pilihan.json',
    'project/showcase/animations/naoki_evaluasi_pilihan.json',
  ]) {
    assert.ok(
      fs.existsSync(path.resolve(root, 'studio-assets', jsonFile)),
      `Local synced manifest JSON missing: ${jsonFile}`,
    );
  }
});






