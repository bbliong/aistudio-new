import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {ROOM_PLATES} from './catalog';
import {
  computeStorybookHouseCameraPreset,
  findClearStorybookRoomSpawn,
  findNearbyStorybookHouse,
  findNearbyTownLandmark,
  findStorybookRoomAt,
  formatStorybookRoomLabel,
  getDefaultStorybookHouseInteriorBounds,
  getTownColliders,
  getTownDistrictLabelAt,
  getTownGroundHeightAt,
  getTownSpawnForRoomId,
  resolveStorybookHouseInteriorStep,
  resolveTownWalkStep,
  scaleStorybookHouseInteriorBounds,
  STORYBOOK_INTERIOR_SCALE,
  TOWN3D_ALL_ENTERABLE_LANDMARKS,
  TOWN3D_DINO_PARK_COLLIDER,
  TOWN3D_DINO_PARK_SPOT,
  TOWN3D_FORTRESS_COLLIDER,
  TOWN3D_FORTRESS_HILL,
  TOWN3D_FORTRESS_SPOT,
  TOWN3D_GLB_LANDMARKS,
  TOWN3D_HARBOR_MARKET_COLLIDER,
  TOWN3D_HARBOR_MARKET_SPOT,
  TOWN3D_LANDMARKS,
  TOWN3D_MARKET_STALL_COLLIDERS,
  TOWN3D_SPAWN,
  TOWN3D_STORYBOOK_HOUSE_COLLIDERS,
  TOWN3D_STORYBOOK_HOUSE_SPOTS,
  TOWN3D_WORLD_RADIUS,
} from './town3dLayout';
import {
  buildFull3DTownWorld,
  TOWN3D_FORTRESS_RANGE_HILLS,
  TOWN3D_HEDGE_SPOTS,
  TOWN3D_HYDRANT_SPOTS,
  TOWN3D_LAMP_SPOTS,
  TOWN3D_MAILBOX_SPOTS,
  TOWN3D_OUTSKIRTS_HILL_SPECS,
  TOWN3D_TREE_PLACEMENTS,
} from './full3dTownWorld';
import {
  BUS_CYCLE_DURATION_SEC,
  BUS_STOP_X,
  computeTreeSwayAngles,
  evaluateBusCycleState,
  evaluatePedestrianLoopPose,
  evaluateTrafficVehiclePose,
  TOWN3D_TRAFFIC_ROUTES,
} from './town3dLivingLife';
import {
  computeTownSunShadowProjection,
  evaluateBlueyHillContour,
  getTownAerialPreset,
} from './town3dVisualStyle';
import {
  doesBoxOverlapTownRoad,
  doesCircleOverlapRoadSegment,
  doesHillOverlapRoadSegment,
  getRotatedFootprintBounds,
  isPointOnTownRoad,
  isVehicleFootprintOnRoad,
  TOWN3D_INTERSECTION_APRONS,
  TOWN3D_PLAZA_CENTER,
  TOWN3D_PLAZA_RADIUS,
  TOWN3D_ROAD_SEGMENTS,
} from './town3dRoadNetwork';

test('3D Town landmarks cover all 48 interior rooms with non-overlapping footprints and clear entrance pads', () => {
  assert.equal(TOWN3D_LANDMARKS.length, 15, 'Should define all 15 procedural district landmarks');
  assert.equal(TOWN3D_GLB_LANDMARKS.length, 3, 'Should define all 3 enterable GLB landmarks');
  assert.equal(TOWN3D_ALL_ENTERABLE_LANDMARKS.length, 18, 'Should expose all 18 enterable town landmarks');

  const coveredRooms = new Set<string>();
  const colliders = getTownColliders(TOWN3D_LANDMARKS);

  for (const lm of TOWN3D_ALL_ENTERABLE_LANDMARKS) {
    for (const rid of lm.roomIds) {
      coveredRooms.add(rid);
    }

    // Entrance pad must sit clearly outside its own building collider
    const ownBox = colliders.find((c) => c.id === lm.id);
    assert.ok(ownBox, `Collider exists for ${lm.id}`);
    const insideOwn =
      lm.entranceX > ownBox.minX + 0.1 &&
      lm.entranceX < ownBox.maxX - 0.1 &&
      lm.entranceZ > ownBox.minZ + 0.1 &&
      lm.entranceZ < ownBox.maxZ - 0.1;
    assert.equal(insideOwn, false, `Entrance pad of ${lm.id} must be outside building wall`);

    // Entrance pad must sit inside playable island radius
    assert.ok(
      Math.hypot(lm.entranceX, lm.entranceZ) < TOWN3D_WORLD_RADIUS,
      `Entrance of ${lm.id} must be inside walkable island radius`,
    );
  }

  for (const plate of ROOM_PLATES) {
    assert.ok(
      coveredRooms.has(plate.id),
      `Interior room "${plate.id}" must be reachable from a 3D Town landmark`,
    );
  }

  // Verify no two landmark building footprints overlap
  for (let i = 0; i < TOWN3D_LANDMARKS.length; i++) {
    for (let j = i + 1; j < TOWN3D_LANDMARKS.length; j++) {
      const a = TOWN3D_LANDMARKS[i];
      const b = TOWN3D_LANDMARKS[j];
      const overlapX = Math.abs(a.x - b.x) < (a.width + b.width) * 0.5;
      const overlapZ = Math.abs(a.z - b.z) < (a.depth + b.depth) * 0.5;
      assert.equal(
        overlapX && overlapZ,
        false,
        `Buildings ${a.id} and ${b.id} must not overlap`,
      );
    }
  }
});

test('3D Town walk physics moves character, turns smoothly, blocks building wall clipping, and clamps to island', () => {
  const colliders = getTownColliders(TOWN3D_LANDMARKS);
  let state = {
    x: TOWN3D_SPAWN.x,
    z: TOWN3D_SPAWN.z,
    yaw: TOWN3D_SPAWN.yaw,
    vx: 0,
    vz: 0,
    speed: 0,
    walkCycle: 0,
    isMoving: false,
  };

  // Walk North-East along open plaza
  for (let step = 0; step < 20; step++) {
    state = resolveTownWalkStep(state, {moveX: 1, moveZ: 0, sprint: false}, 0.05, colliders);
  }
  assert.ok(state.x > TOWN3D_SPAWN.x + 4, 'Character should walk cleanly across open road');
  assert.equal(state.isMoving, true);
  assert.ok(state.walkCycle > 0, 'Walk cycle should advance while moving');

  // Attempt to walk straight into the central fountain collider at (0, -7.2)
  let wallState = {
    x: 0,
    z: -3.4,
    yaw: Math.PI,
    vx: 0,
    vz: -7,
    speed: 7,
    walkCycle: 0,
    isMoving: true,
  };
  for (let step = 0; step < 30; step++) {
    wallState = resolveTownWalkStep(wallState, {moveX: 0, moveZ: -1, sprint: true}, 0.05, colliders);
  }
  assert.ok(wallState.z >= -4.8 + 0.75, 'Fountain collider should prevent clipping inside fountain');

  // Attempt to run far beyond coastal island boundary
  let edgeState = {
    x: TOWN3D_WORLD_RADIUS - 1,
    z: 0,
    yaw: Math.PI / 2,
    vx: 10,
    vz: 0,
    speed: 10,
    walkCycle: 0,
    isMoving: true,
  };
  for (let step = 0; step < 20; step++) {
    edgeState = resolveTownWalkStep(edgeState, {moveX: 1, moveZ: 0, sprint: true}, 0.05, colliders);
  }
  assert.ok(
    Math.hypot(edgeState.x, edgeState.z) <= TOWN3D_WORLD_RADIUS + 1e-4,
    'Walk step must keep character inside island perimeter',
  );
});

test('3D Town proximity entrance detection and room-to-town spawn mapping work accurately', () => {
  const homeSpawn = getTownSpawnForRoomId('living_stairs', TOWN3D_LANDMARKS);
  assert.equal(homeSpawn.landmark?.id, 'pin_home');

  const nearby = findNearbyTownLandmark(homeSpawn.x, homeSpawn.z, TOWN3D_LANDMARKS);
  assert.equal(nearby?.landmark.id, 'pin_home');
  assert.ok((nearby?.distance ?? 99) < 0.1);

  const far = findNearbyTownLandmark(TOWN3D_SPAWN.x, TOWN3D_SPAWN.z, TOWN3D_LANDMARKS);
  assert.equal(far, null, 'Initial Town Square spawn should not trigger an immediate building prompt');
  assert.equal(getTownDistrictLabelAt(TOWN3D_SPAWN.x, TOWN3D_SPAWN.z), 'Alun-Alun Kota Halo');

  // Out-of-town scenic highway district labels beyond town gateways
  assert.equal(getTownDistrictLabelAt(10.2, -46), 'Jalur Keluar Kota · Utara');
  assert.equal(getTownDistrictLabelAt(-1.8, 48), 'Jembatan Pesisir · Selatan');
  assert.equal(getTownDistrictLabelAt(-52, 7.5), 'Jalur Bukit Cemara · Barat');
  assert.equal(getTownDistrictLabelAt(54, 7.5), 'Jalur Lembah Timur · Keluar Kota');

  // All 3 GLB landmark buildings (Dino, Kastil, Pantai) are enterable & spawn cleanly on their entrance pads
  const dinoSpawn = getTownSpawnForRoomId('rainbow_dino_interior');
  assert.equal(dinoSpawn.landmark?.id, TOWN3D_DINO_PARK_SPOT.id);
  assert.equal(findNearbyTownLandmark(dinoSpawn.x, dinoSpawn.z)?.landmark.id, TOWN3D_DINO_PARK_SPOT.id);

  const fortressSpawn = getTownSpawnForRoomId('mountain_fortress_interior');
  assert.equal(fortressSpawn.landmark?.id, TOWN3D_FORTRESS_SPOT.id);
  assert.equal(findNearbyTownLandmark(fortressSpawn.x, fortressSpawn.z)?.landmark.id, TOWN3D_FORTRESS_SPOT.id);
  assert.ok(
    Math.abs(getTownGroundHeightAt(fortressSpawn.x, fortressSpawn.z) - TOWN3D_FORTRESS_SPOT.elevationY) < 0.05,
    'Mountain fortress exit spawn must stand atop the 7.0m hilltop summit forecourt',
  );

  const harborSpawn = getTownSpawnForRoomId('sunset_harbor_interior');
  assert.equal(harborSpawn.landmark?.id, TOWN3D_HARBOR_MARKET_SPOT.id);
  assert.equal(findNearbyTownLandmark(harborSpawn.x, harborSpawn.z)?.landmark.id, TOWN3D_HARBOR_MARKET_SPOT.id);
});

test('mountGroundedTownGlb optimizes heavy MeshStandardMaterial GLBs into lightweight MeshLambertMaterial with frozen static matrices', () => {
  const world = buildFull3DTownWorld(0, 4);
  const mockGroup = new THREE.Group();
  const baseTex = new THREE.DataTexture(new Uint8Array([255, 180, 90, 255]), 1, 1);
  const normalTex = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  const roughTex = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1);
  const pbrMat = new THREE.MeshStandardMaterial({
    map: baseTex,
    normalMap: normalTex,
    roughnessMap: roughTex,
    roughness: 0.4,
    metalness: 0.6,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4), pbrMat);
  mockGroup.add(mesh);

  world.mountDinoParkModel(mockGroup);

  const convertedMat = mesh.material as THREE.Material;
  assert.equal(convertedMat instanceof THREE.MeshLambertMaterial, true, 'GLB PBR material must be converted to lightweight MeshLambertMaterial');
  assert.equal((convertedMat as THREE.MeshLambertMaterial).map, baseTex, 'Base color texture must be preserved');
  assert.equal(mesh.castShadow, false);
  assert.equal(mesh.receiveShadow, false);
  assert.equal(mesh.frustumCulled, true);
  assert.equal(mesh.matrixAutoUpdate, false, 'Static GLB mesh matrixAutoUpdate must be frozen');
  world.dispose();
});

test('buildFull3DTownWorld builds sky dome, 32 drifting 3D clouds, 15 landmarks, 4 out-of-town routes, diverse non-ball forest, and disposes cleanly', () => {
  const world = buildFull3DTownWorld(0, 1);

  assert.ok(world.skyDome, 'Sky dome mesh must exist');
  assert.ok(world.walkableGroundMesh, 'Walkable ground mesh must exist');
  assert.equal(world.cloudGroup.children.length, 32, 'Should create 32 sculpted 3D puffy clouds');
  assert.equal(world.landmarks.length, 15, 'Should expose all 15 district landmarks');

  let meshCount = 0;
  let instancedCount = 0;
  const landmarkNames = new Set<string>();
  const gatewayNames = new Set<string>();
  let outskirtsGroup: THREE.Object3D | null = null;
  let diverseTreesGroup: THREE.Object3D | null = null;
  world.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshCount += 1;
    if ((obj as THREE.InstancedMesh).isInstancedMesh) instancedCount += 1;
    if (obj.name.startsWith('town_landmark_')) landmarkNames.add(obj.name);
    if (obj.name.startsWith('town3d_outskirts_gate_')) gatewayNames.add(obj.name);
    if (obj.name === 'town3d_outskirts_highways') outskirtsGroup = obj;
    if (obj.name === 'town3d_diverse_trees') diverseTreesGroup = obj;
  });

  assert.ok(meshCount >= 220, `Expected rich multi-part 3D town scene, got ${meshCount} meshes`);
  assert.ok(instancedCount >= 5, `Expected instanced streetlamps and garden stones, got ${instancedCount}`);
  assert.equal(landmarkNames.size, 15, 'All 15 landmark building groups must be mounted in scene');
  assert.ok(outskirtsGroup, 'Out-of-town scenic highways group must exist');
  assert.equal(gatewayNames.size, 4, 'All 4 out-of-town wooden gateway arches (west/east/north/south) must exist');
  assert.ok(diverseTreesGroup, 'Diverse non-ball Bluey trees group must exist');
  assert.ok(
    (diverseTreesGroup as THREE.Object3D).children.length >= 60,
    `Expected >= 60 diverse multi-species trees, got ${(diverseTreesGroup as THREE.Object3D).children.length}`,
  );

  // Verify every material on diverse trees and out-of-town routes keeps toneMapped: false for Bluey cel harmony
  for (const grp of [diverseTreesGroup as THREE.Object3D, outskirtsGroup as THREE.Object3D]) {
    grp.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mat = (obj as THREE.Mesh).material;
        if (mat && !Array.isArray(mat)) {
          assert.equal(
            (mat as THREE.Material).toneMapped,
            false,
            `Material on ${obj.name || 'town mesh'} must disable toneMapped`,
          );
        }
      }
    });
  }

  // Verify drifting cloud animation & time-of-day updates execute cleanly
  const firstCloudXBefore = world.cloudGroup.children[0].position.x;
  world.updateAnimation(0.5, 1.5);
  assert.ok(
    world.cloudGroup.children[0].position.x > firstCloudXBefore,
    '3D clouds must drift horizontally during updateAnimation',
  );

  for (const tod of ['morning', 'noon', 'afternoon', 'night'] as const) {
    world.updateTimeOfDay(tod);
    assert.ok(world.getHorizonFogColorHex(tod) > 0);
  }

  world.setFloorY(-0.5);
  assert.equal(world.group.position.y, -0.5);
  world.dispose();
});

test('Living town pure evaluators animate wind sway, bus stop boarding/alighting cycle, traffic lanes, and pedestrian loops', () => {
  // 1) Tree wind sway varies smoothly over time and spatial coordinates
  const s0 = computeTreeSwayAngles(0, 10, -5, 0.3);
  const s1 = computeTreeSwayAngles(1.2, 10, -5, 0.3);
  assert.notEqual(s0.rotZ, s1.rotZ, 'Tree wind sway should oscillate over time');
  assert.ok(Math.abs(s1.rotZ) < 0.15 && Math.abs(s1.rotX) < 0.15, 'Tree sway angles should remain gentle');

  // 2) City Bus cycles cleanly through cruising -> arriving -> boarding (doors open, passengers alight & board) -> departing
  const seenPhases = new Set<string>();
  let maxDoorOpen = 0;
  let maxBoardProgress = 0;
  let maxAlightProgress = 0;
  for (let t = 0; t < 28; t += 0.5) {
    const bus = evaluateBusCycleState(t);
    seenPhases.add(bus.phase);
    maxDoorOpen = Math.max(maxDoorOpen, bus.doorOpen);
    if (bus.phase === 'boarding') {
      assert.equal(bus.x, BUS_STOP_X, 'Bus must stop cleanly at Halte BUS_STOP_X during boarding');
      assert.equal(bus.speed, 0, 'Bus speed must be 0 during boarding');
      maxBoardProgress = Math.max(maxBoardProgress, bus.boardProgress);
      maxAlightProgress = Math.max(maxAlightProgress, bus.alightProgress);
    } else {
      assert.equal(bus.doorOpen, 0, 'Bus doors must stay closed while moving');
    }
  }
  assert.deepEqual(
    [...seenPhases].sort(),
    ['arriving', 'boarding', 'cruising', 'departing'],
    'Bus cycle must pass through all 4 stop-and-go phases',
  );
  assert.equal(maxDoorOpen, 1, 'Bus sliding door must fully open during boarding');
  assert.ok(maxAlightProgress > 0.9 && maxBoardProgress > 0.9, 'Passengers must complete alighting and boarding');

  // 3) Moving traffic vehicles advance continuously along their lane without NaN
  const route = {
    id: 'police_test',
    axis: 'x' as const,
    fixedCoord: 9.15,
    minCoord: -90,
    maxCoord: 90,
    direction: 1 as const,
    speed: 9,
    phaseOffsetSec: 2,
  };
  const v0 = evaluateTrafficVehiclePose(route, 0);
  const v1 = evaluateTrafficVehiclePose(route, 2);
  assert.ok(v1.x > v0.x, 'Eastbound police cruiser must travel along +X');
  assert.equal(v1.z, 9.15);

  // 4) Pedestrian strolling loop moves smoothly around waypoints with leg swing
  const loop: Array<[number, number]> = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const p0 = evaluatePedestrianLoopPose(loop, 2, 0, 0);
  const p1 = evaluatePedestrianLoopPose(loop, 2, 0, 1.5);
  assert.ok(p1.x > p0.x, 'Pedestrian should advance along first segment');
  assert.ok(Math.abs(p1.legSwing) <= 0.6);
});

test('buildFull3DTownWorld mounts swaying forest, moving cars & police cruisers, stopping city bus, 4 Kedai Ruko stalls, and lively animal visitors', () => {
  const world = buildFull3DTownWorld(0, 1);

  const livingGroup = world.group.getObjectByName('town3d_living_life');
  const marketGroup = world.group.getObjectByName('town3d_market_rukos');
  const trafficGroup = world.group.getObjectByName('town3d_moving_traffic');
  const citizensGroup = world.group.getObjectByName('town3d_animal_citizens');
  const diverseTreesGroup = world.group.getObjectByName('town3d_diverse_trees');
  const busObj = world.group.getObjectByName('town3d_city_bus');
  let policeCount = 0;

  world.group.traverse((obj) => {
    if (obj.name === 'town3d_police_cruiser') policeCount += 1;
  });

  assert.ok(livingGroup, 'Living life master group must exist');
  assert.ok(marketGroup, 'Market shophouses group must exist');
  assert.ok(trafficGroup, 'Moving traffic group must exist');
  assert.ok(citizensGroup, 'Animal citizens group must exist');
  assert.ok(busObj, 'Animated City Bus must exist');
  assert.equal(policeCount, 2, 'Two patrolling Police Cruisers must exist');
  assert.ok(
    trafficGroup.children.length >= 7,
    `Expected >= 7 moving vehicles (1 bus + 2 police + 4 cars), got ${trafficGroup.children.length}`,
  );
  assert.ok(
    citizensGroup.children.length >= 24,
    `Expected >= 24 animated animal visitors & riders, got ${citizensGroup.children.length}`,
  );
  assert.ok(
    diverseTreesGroup && diverseTreesGroup.children.length >= 80,
    `Expected >= 80 lush swaying trees, got ${diverseTreesGroup?.children.length ?? 0}`,
  );

  // Verify updateAnimation actually sways trees and drives traffic & bus cleanly!
  const firstTree = diverseTreesGroup.children[0];
  const firstTraffic = trafficGroup.children[1];
  const treeRotBefore = firstTree.rotation.z;
  const carPosBefore = firstTraffic.position.x + firstTraffic.position.z;

  world.updateAnimation(0.05, 1.8);
  assert.notEqual(firstTree.rotation.z, treeRotBefore, 'Trees must visibly sway in updateAnimation');
  assert.notEqual(
    firstTraffic.position.x + firstTraffic.position.z,
    carPosBefore,
    'Traffic vehicles must move during updateAnimation',
  );

  // Every material in town3d_living_life keeps toneMapped: false for storybook cel harmony
  livingGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mat = (obj as THREE.Mesh).material;
      if (mat && !Array.isArray(mat)) {
        assert.equal((mat as THREE.Material).toneMapped, false, 'Living life materials must disable toneMapped');
      }
    }
  });

  world.dispose();
});

test('Sunset Harbor Marketplace waterfront plaza mounts, grounds, scales GLB cleanly without overlapping existing landmarks', () => {
  const colliders = getTownColliders(TOWN3D_LANDMARKS);
  assert.ok(
    colliders.some((c) => c.id === TOWN3D_HARBOR_MARKET_COLLIDER.id),
    'Sunset Harbor Marketplace collider must be active in getTownColliders()',
  );
  assert.ok(
    Math.hypot(TOWN3D_HARBOR_MARKET_SPOT.entranceX, TOWN3D_HARBOR_MARKET_SPOT.entranceZ) <
      TOWN3D_WORLD_RADIUS,
    'Harbor entrance pad must sit inside walkable island radius',
  );
  assert.equal(
    getTownDistrictLabelAt(
      TOWN3D_HARBOR_MARKET_SPOT.entranceX,
      TOWN3D_HARBOR_MARKET_SPOT.entranceZ,
    ),
    'Pasar Pelabuhan Senja · Dermaga',
  );

  // Verify zero footprint overlap with all 15 district landmarks
  for (const lm of TOWN3D_LANDMARKS) {
    const overlapX =
      Math.abs(lm.x - TOWN3D_HARBOR_MARKET_SPOT.x) <
      (lm.width + TOWN3D_HARBOR_MARKET_SPOT.width) * 0.5;
    const overlapZ =
      Math.abs(lm.z - TOWN3D_HARBOR_MARKET_SPOT.z) <
      (lm.depth + TOWN3D_HARBOR_MARKET_SPOT.depth) * 0.5;
    assert.equal(
      overlapX && overlapZ,
      false,
      `Sunset Harbor Marketplace must not overlap landmark ${lm.id}`,
    );
  }

  const world = buildFull3DTownWorld(0, 1);
  const mockGroup = new THREE.Group();
  const mockMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.58, 1.98),
    new THREE.MeshStandardMaterial({color: 0xe6a16c, roughness: 0.2, metalness: 0.8}),
  );
  mockMesh.position.set(0.1, -0.1, 0.2);
  mockGroup.add(mockMesh);

  world.mountHarborMarketplaceModel(mockGroup);
  assert.equal(world.harborMarketplaceAnchor.children.length, 1);
  world.group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(mockGroup);
  const size = box.getSize(new THREE.Vector3());
  assert.ok(size.z > 22 && size.z < 26, `Expected ~24.5m scaled harbor depth, got ${size.z}`);
  assert.ok(Math.abs(box.min.y - 0.11) < 0.05, `Harbor GLB must rest flush on quay y=0.11, got ${box.min.y}`);
  world.dispose();
});

test('Elevated Benteng Gunung Hill with 2-leg uphill route and Taman Dino Pelangi northern plaza mount cleanly without overlap', () => {
  const colliders = getTownColliders(TOWN3D_LANDMARKS);
  const fortressBox = colliders.find((c) => c.id === TOWN3D_FORTRESS_COLLIDER.id);
  const dinoBox = colliders.find((c) => c.id === TOWN3D_DINO_PARK_COLLIDER.id);
  assert.ok(fortressBox, 'Mountain Fortress collider must be active in getTownColliders()');
  assert.ok(dinoBox, 'Taman Dino Pelangi collider must be active in getTownColliders()');

  for (const [label, spot, box] of [
    ['Mountain Fortress', TOWN3D_FORTRESS_SPOT, fortressBox],
    ['Taman Dino Pelangi', TOWN3D_DINO_PARK_SPOT, dinoBox],
  ] as const) {
    const insideOwn =
      spot.entranceX > box.minX + 0.1 &&
      spot.entranceX < box.maxX - 0.1 &&
      spot.entranceZ > box.minZ + 0.1 &&
      spot.entranceZ < box.maxZ - 0.1;
    assert.equal(insideOwn, false, `${label} entrance pad must sit outside its collider`);
    assert.ok(
      Math.hypot(spot.entranceX, spot.entranceZ) < TOWN3D_WORLD_RADIUS,
      `${label} entrance pad must sit inside walkable island radius`,
    );
  }

  // Verify continuous uphill ground elevation along the 2-leg scenic route from Highway (0m) -> Mid Overlook (3.5m) -> Summit (7.0m)
  assert.equal(getTownGroundHeightAt(TOWN3D_DINO_PARK_SPOT.entranceX, TOWN3D_DINO_PARK_SPOT.entranceZ), 0);
  assert.equal(getTownGroundHeightAt(7.0, -43.5), 0);
  assert.ok(Math.abs(getTownGroundHeightAt(-0.5, -43.5) - 1.75) < 0.05, 'Midpoint of Leg 1 must be at y=1.75m');
  assert.ok(Math.abs(getTownGroundHeightAt(-11.0, -43.5) - 3.5) < 0.05, 'Mid-Hill Overlook must be flat at y=3.5m');
  assert.ok(Math.abs(getTownGroundHeightAt(-11.0, -52.0) - 5.25) < 0.05, 'Midpoint of Leg 2 must be at y=5.25m');
  assert.ok(
    Math.abs(getTownGroundHeightAt(TOWN3D_FORTRESS_SPOT.entranceX, TOWN3D_FORTRESS_SPOT.entranceZ) - TOWN3D_FORTRESS_HILL.summitY) < 0.05,
    'Fortress Summit Forecourt must sit at y=7.0m',
  );

  // Verify district labels along Taman Dino, Uphill Route, and Hilltop Fortress
  assert.equal(
    getTownDistrictLabelAt(TOWN3D_DINO_PARK_SPOT.entranceX, TOWN3D_DINO_PARK_SPOT.entranceZ),
    'Taman Dino Pelangi · Utara',
  );
  assert.equal(getTownDistrictLabelAt(-0.5, -43.5), 'Jalur Bukit · Menuju Benteng');
  assert.equal(
    getTownDistrictLabelAt(TOWN3D_FORTRESS_SPOT.entranceX, TOWN3D_FORTRESS_SPOT.entranceZ),
    'Benteng Gunung Utara · Puncak Bukit',
  );

  // Verify zero footprint overlap with all 15 district landmarks and between custom GLB spots
  const customSpots = [TOWN3D_HARBOR_MARKET_SPOT, TOWN3D_DINO_PARK_SPOT, TOWN3D_FORTRESS_SPOT];
  for (const spot of customSpots) {
    for (const lm of TOWN3D_LANDMARKS) {
      const overlapX = Math.abs(lm.x - spot.x) < (lm.width + spot.width) * 0.5;
      const overlapZ = Math.abs(lm.z - spot.z) < (lm.depth + spot.depth) * 0.5;
      assert.equal(overlapX && overlapZ, false, `${spot.id} must not overlap landmark ${lm.id}`);
    }
  }
  for (let i = 0; i < customSpots.length; i++) {
    for (let j = i + 1; j < customSpots.length; j++) {
      const a = customSpots[i];
      const b = customSpots[j];
      const overlapX = Math.abs(a.x - b.x) < (a.width + b.width) * 0.5;
      const overlapZ = Math.abs(a.z - b.z) < (a.depth + b.depth) * 0.5;
      assert.equal(overlapX && overlapZ, false, `${a.id} and ${b.id} must not overlap`);
    }
  }

  const world = buildFull3DTownWorld(0, 1);
  assert.ok(world.walkableSurfaces.length >= 5, 'Walkable surfaces must include ground, hill, ramps, and terraces');

  // Verify the sculpted Fortress Hill LatheGeometry has outward/upward normals (never inverted/back-face culled!)
  const hillMound = world.group.getObjectByName('town3d_fortress_hill_mound') as THREE.Mesh | undefined;
  assert.ok(hillMound && hillMound.geometry, 'Fortress hill mound mesh must exist');
  const posAttr = hillMound.geometry.getAttribute('position');
  const normAttr = hillMound.geometry.getAttribute('normal');
  assert.ok(posAttr && normAttr, 'Hill mound must have position and normal attributes');
  let upwardNormals = 0;
  let totalSlopeVerts = 0;
  for (let i = 0; i < posAttr.count; i++) {
    const py = posAttr.getY(i);
    if (py > 0.2 && py < TOWN3D_FORTRESS_HILL.summitY - 0.1) {
      totalSlopeVerts += 1;
      if (normAttr.getY(i) > 0.05) upwardNormals += 1;
    }
  }
  assert.ok(
    totalSlopeVerts > 0 && upwardNormals / totalSlopeVerts > 0.95,
    `Fortress hill slope normals must face outward/upward, got ${upwardNormals}/${totalSlopeVerts}`,
  );

  const harborMock = new THREE.Group();
  harborMock.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.58, 1.98),
      new THREE.MeshStandardMaterial({color: 0xe6a16c}),
    ),
  );
  world.mountHarborMarketplaceModel(harborMock);

  const dinoMock = new THREE.Group();
  dinoMock.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.46, 1.85),
      new THREE.MeshStandardMaterial({color: 0x5fd3a2}),
    ),
  );
  world.mountDinoParkModel(dinoMock);

  const fortressMock = new THREE.Group();
  const fortressMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.846, 1.518, 2.002),
    new THREE.MeshStandardMaterial({color: 0x7d8492, roughness: 0.4, metalness: 0.6}),
  );
  fortressMesh.position.set(-0.05, 0.25, 0.08);
  fortressMock.add(fortressMesh);
  world.mountMountainFortressModel(fortressMock);

  assert.equal(world.harborMarketplaceAnchor.children.length, 1);
  assert.equal(world.dinoParkAnchor.children.length, 1);
  assert.equal(world.mountainFortressAnchor.children.length, 1);

  world.group.updateMatrixWorld(true);
  const dinoBox3 = new THREE.Box3().setFromObject(dinoMock);
  assert.ok(Math.abs(dinoBox3.min.y - 0.1) < 0.05, `Dino Park GLB must rest flush at y=0.1, got ${dinoBox3.min.y}`);

  const fortressBox3 = new THREE.Box3().setFromObject(fortressMock);
  const fortressSize = fortressBox3.getSize(new THREE.Vector3());
  const maxHorizSpan = Math.max(fortressSize.x, fortressSize.z);
  assert.ok(maxHorizSpan > 20 && maxHorizSpan < 24, `Expected ~21.2m scaled fortress span, got ${maxHorizSpan}`);
  const expectedSummitBaseY = TOWN3D_FORTRESS_HILL.summitY + 0.14;
  assert.ok(
    Math.abs(fortressBox3.min.y - expectedSummitBaseY) < 0.06,
    `Fortress GLB must rest atop Bukit Utara at y=${expectedSummitBaseY}, got ${fortressBox3.min.y}`,
  );
  world.dispose();
});

test('Bluey Town 3D visual style helpers and organic ground layers (petals, grass tufts, aerial haze, sun shadows) operate cleanly', () => {
  // 1) Aerial perspective presets span all 4 times of day with sane distance ranges and strengths
  for (const tod of ['morning', 'noon', 'afternoon', 'night'] as const) {
    const preset = getTownAerialPreset(tod);
    assert.ok(preset.near >= 24 && preset.far > preset.near + 80, `Valid aerial range for ${tod}`);
    assert.ok(preset.strength > 0.65 && preset.strength <= 0.92, `Balanced aerial strength for ${tod}`);
  }
  assert.notEqual(
    getTownAerialPreset('morning').colorHex,
    getTownAerialPreset('afternoon').colorHex,
    'Morning and afternoon aerial haze tints must differ',
  );

  // 2) Sun shadow projection shifts away from sun and elongates in afternoon vs noon
  const noonProj = computeTownSunShadowProjection([0.2, 0.92, 0.3], 'noon');
  const afternoonProj = computeTownSunShadowProjection([0.82, 0.36, 0.45], 'afternoon');
  assert.ok(afternoonProj.lengthScale > noonProj.lengthScale, 'Afternoon shadows must be longer than noon shadows');
  assert.ok(afternoonProj.dirX < 0, 'Shadow direction must project opposite +X sun');
  assert.ok(afternoonProj.opacity >= 0.7 && noonProj.opacity >= 0.7, 'Daytime shadows must stay crisp');

  // 3) Sculpted Bluey hill contour varies organically around the circumference without wild spikes
  const samples = [0, 0.8, 1.7, 2.9, 4.1, 5.4].map((a) => evaluateBlueyHillContour(a, 0.5, 0.4));
  const minVal = Math.min(...samples);
  const maxVal = Math.max(...samples);
  assert.ok(maxVal - minVal > 0.14, 'Hill contour should have multi-ridge silhouette variation');
  assert.ok(minVal > 0.72 && maxVal < 1.32, 'Hill contour factor must remain smoothly bounded');

  // 4) Town 3D world mounts instanced fallen petals & roadside grass tufts and updates aerial haze across all TODs
  const world = buildFull3DTownWorld(0, 1);
  const petals = world.group.getObjectByName('town3d_fallen_blossom_petals') as THREE.InstancedMesh | undefined;
  const grassTufts = world.group.getObjectByName('town3d_roadside_grass_tufts') as THREE.InstancedMesh | undefined;
  assert.ok(petals && petals.isInstancedMesh && petals.count > 100, 'Fallen blossom petals InstancedMesh must exist');
  assert.ok(grassTufts && grassTufts.isInstancedMesh && grassTufts.count > 40, 'Roadside grass tufts InstancedMesh must exist');

  for (const tod of ['morning', 'noon', 'afternoon', 'night'] as const) {
    world.updateTimeOfDay(tod);
  }
  world.dispose();
});

test('All 3D Town roads are completely clear of plaza rims, buildings, hills, trees, and props, and every moving bus/car stays strictly on unobstructed paved lanes', () => {
  // 1) Town Square cobblestone plaza sits cleanly between Main Highway and Northern Hillside Ave without covering either road
  const mainHwy = TOWN3D_ROAD_SEGMENTS.find((s) => s.id === 'main_highway_ew');
  const northAve = TOWN3D_ROAD_SEGMENTS.find((s) => s.id === 'northern_hillside_ave');
  const northValley = TOWN3D_ROAD_SEGMENTS.find((s) => s.id === 'north_valley_highway');
  const southCauseway = TOWN3D_ROAD_SEGMENTS.find((s) => s.id === 'south_coastal_causeway');
  assert.ok(mainHwy && northAve && northValley && southCauseway);

  assert.equal(
    doesCircleOverlapRoadSegment(TOWN3D_PLAZA_CENTER.x, TOWN3D_PLAZA_CENTER.z, TOWN3D_PLAZA_RADIUS, mainHwy),
    false,
    'Town Square plaza disc must not cover Main Highway',
  );
  assert.equal(
    doesCircleOverlapRoadSegment(TOWN3D_PLAZA_CENTER.x, TOWN3D_PLAZA_CENTER.z, TOWN3D_PLAZA_RADIUS, northAve),
    false,
    'Town Square plaza disc must not cover Northern Hillside Avenue',
  );

  // 2) Zero procedural landmarks (even with rotated footprint + 0.75m sidewalk apron), zero GLB landmarks, and zero market stalls overlap any paved road
  for (const lm of TOWN3D_LANDMARKS) {
    const bounds = getRotatedFootprintBounds(lm.x, lm.z, lm.width, lm.depth, lm.facingYaw, 0.75);
    assert.equal(
      doesBoxOverlapTownRoad(bounds, 0),
      false,
      `Landmark ${lm.id} (with rotated footprint & sidewalk apron) must not cover any paved road`,
    );
  }
  for (const box of [
    TOWN3D_HARBOR_MARKET_COLLIDER,
    TOWN3D_DINO_PARK_COLLIDER,
    TOWN3D_FORTRESS_COLLIDER,
    ...TOWN3D_MARKET_STALL_COLLIDERS,
  ]) {
    assert.equal(
      doesBoxOverlapTownRoad(box, 0),
      false,
      `Structure ${box.id} must not overlap any paved road`,
    );
  }

  // 3) Zero trees, streetlamps, hedges, mailboxes, or fire hydrants protrude onto any paved road lane
  for (const tree of TOWN3D_TREE_PLACEMENTS) {
    assert.equal(
      isPointOnTownRoad(tree.x, tree.z, 0.9),
      false,
      `Tree (${tree.species}) at (${tree.x}, ${tree.z}) must stay cleanly clear of paved roads`,
    );
  }
  for (const [lx, lz] of TOWN3D_LAMP_SPOTS) {
    assert.equal(
      isPointOnTownRoad(lx, lz, 0.35),
      false,
      `Streetlamp at (${lx}, ${lz}) must stand on sidewalk outside paved road lanes`,
    );
  }
  for (const [hx, hz, span] of TOWN3D_HEDGE_SPOTS) {
    const hedgeBox = {minX: hx - span * 0.5, maxX: hx + span * 0.5, minZ: hz - 0.55, maxZ: hz + 0.55};
    assert.equal(
      doesBoxOverlapTownRoad(hedgeBox, 0.1),
      false,
      `Flowering hedge at (${hx}, ${hz}) must not block any paved road`,
    );
  }
  for (const [mx, mz] of TOWN3D_MAILBOX_SPOTS) {
    assert.equal(
      isPointOnTownRoad(mx, mz, 0.35),
      false,
      `Mailbox at (${mx}, ${mz}) must sit outside paved road lanes`,
    );
  }
  for (const [fx, fz] of TOWN3D_HYDRANT_SPOTS) {
    assert.equal(
      isPointOnTownRoad(fx, fz, 0.35),
      false,
      `Fire hydrant at (${fx}, ${fz}) must sit outside paved road lanes`,
    );
  }

  // 4) Zero sculpted rolling hills or fortress foothills intrude onto driving highways
  const drivingHighways = [mainHwy, northAve, northValley, southCauseway];
  for (const [hx, hz, sx, _sy, sz] of [...TOWN3D_OUTSKIRTS_HILL_SPECS, ...TOWN3D_FORTRESS_RANGE_HILLS]) {
    for (const hwy of drivingHighways) {
      assert.equal(
        doesHillOverlapRoadSegment(hx, hz, sx, sz, hwy),
        false,
        `Hill at (${hx}, ${hz}) [rx=${sx}, rz=${sz}] must not bury highway ${hwy.id}`,
      );
    }
  }

  // 5) City Bus stays strictly inside unobstructed Main Highway Westbound lane for its entire 28s stop-and-go cycle
  const busHalfW = 1.2;
  const busHalfL = 3.25;
  for (let t = 0; t <= BUS_CYCLE_DURATION_SEC; t += 0.25) {
    const bus = evaluateBusCycleState(t);
    assert.equal(
      isVehicleFootprintOnRoad(bus.x, bus.z, busHalfW, busHalfL, 'x'),
      true,
      `City Bus at t=${t} (${bus.x.toFixed(2)}, ${bus.z.toFixed(2)}) must remain completely on paved asphalt`,
    );
    const distToPlaza = Math.hypot(bus.x - TOWN3D_PLAZA_CENTER.x, bus.z - TOWN3D_PLAZA_CENTER.z);
    assert.ok(
      distToPlaza > TOWN3D_PLAZA_RADIUS + busHalfW - 0.05 || bus.z - busHalfW >= 4.1,
      `City Bus at t=${t} must never clip the Town Square plaza rim`,
    );
  }

  // 6) All 6 moving patrol cruisers & town cars stay strictly on paved roads across their entire loops
  for (const route of TOWN3D_TRAFFIC_ROUTES) {
    const loopDuration = (route.maxCoord - route.minCoord) / route.speed;
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * loopDuration;
      const pose = evaluateTrafficVehiclePose(route, t);
      assert.equal(
        isVehicleFootprintOnRoad(pose.x, pose.z, route.halfWidth, route.halfLength, route.axis),
        true,
        `Vehicle ${route.id} at (${pose.x.toFixed(2)}, ${pose.z.toFixed(2)}) must stay strictly on paved road asphalt`,
      );
      const distToPlaza = Math.hypot(pose.x - TOWN3D_PLAZA_CENTER.x, pose.z - TOWN3D_PLAZA_CENTER.z);
      assert.ok(
        distToPlaza >= TOWN3D_PLAZA_RADIUS + route.halfWidth - 0.05,
        `Vehicle ${route.id} at (${pose.x.toFixed(2)}, ${pose.z.toFixed(2)}) must never drive over Town Square plaza`,
      );
    }
  }

  // 7) Intersection aprons mount cleanly in buildFull3DTownWorld
  const world = buildFull3DTownWorld(0, 1);
  let apronCount = 0;
  world.group.traverse((obj) => {
    if (obj.name.startsWith('town3d_intersection_')) apronCount += 1;
  });
  assert.equal(
    apronCount,
    TOWN3D_INTERSECTION_APRONS.length,
    'All clean intersection asphalt aprons must be mounted in the 3D Town world',
  );
  world.dispose();
});

test('All 15 custom storybook house GLB models exist on disk, stay clear of all roads & existing landmarks, and mount flush onto garden patios', () => {
  assert.equal(TOWN3D_STORYBOOK_HOUSE_SPOTS.length, 15, 'Expected all 15 unique storybook houses');
  assert.equal(
    TOWN3D_STORYBOOK_HOUSE_COLLIDERS.length,
    TOWN3D_STORYBOOK_HOUSE_SPOTS.length,
    'Every storybook house must have a collider',
  );

  const colliders = getTownColliders();
  const existingBoxes = [
    TOWN3D_HARBOR_MARKET_COLLIDER,
    TOWN3D_DINO_PARK_COLLIDER,
    TOWN3D_FORTRESS_COLLIDER,
    ...TOWN3D_MARKET_STALL_COLLIDERS,
    ...TOWN3D_LANDMARKS.map((lm) => ({
      id: lm.id,
      minX: lm.x - lm.width * 0.5,
      maxX: lm.x + lm.width * 0.5,
      minZ: lm.z - lm.depth * 0.5,
      maxZ: lm.z + lm.depth * 0.5,
    })),
  ];

  const boxesOverlap = (
    a: {minX: number; maxX: number; minZ: number; maxZ: number},
    b: {minX: number; maxX: number; minZ: number; maxZ: number},
    gap = 0,
  ) =>
    a.minX < b.maxX + gap &&
    a.maxX > b.minX - gap &&
    a.minZ < b.maxZ + gap &&
    a.maxZ > b.minZ - gap;

  const houseBoxes = TOWN3D_STORYBOOK_HOUSE_SPOTS.map((spot) => ({
    spot,
    box: {
      minX: spot.x - spot.width * 0.5 - 0.65,
      maxX: spot.x + spot.width * 0.5 + 0.65,
      minZ: spot.z - spot.depth * 0.5 - 0.65,
      maxZ: spot.z + spot.depth * 0.5 + 0.65,
    },
  }));

  for (let i = 0; i < houseBoxes.length; i++) {
    const {spot, box} = houseBoxes[i];
    // 1) GLB binary exists in public/ with valid 'glTF' header
    const diskPath = path.join(process.cwd(), 'public', spot.assetUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing GLB asset on disk: ${diskPath}`);
    const fd = fs.openSync(diskPath, 'r');
    const hdr = Buffer.alloc(4);
    fs.readSync(fd, hdr, 0, 4, 0);
    fs.closeSync(fd);
    assert.equal(hdr.toString('ascii'), 'glTF', `${spot.assetUrl} must be a valid binary glTF (.glb)`);

    // 2) Inside playable town island & registered collider
    assert.ok(
      Math.hypot(spot.x, spot.z) < TOWN3D_WORLD_RADIUS - 4,
      `${spot.id} must sit well inside TOWN3D_WORLD_RADIUS`,
    );
    assert.ok(
      colliders.some((c) => c.id === spot.id),
      `${spot.id} collider must be active in getTownColliders()`,
    );

    // 3) Zero road overlap (even including rounded patio slab!)
    assert.equal(
      doesBoxOverlapTownRoad(box, 0),
      false,
      `${spot.id} (with garden patio) must not overlap any paved road`,
    );

    // 4) Zero overlap with any existing landmark or market stall
    for (const existing of existingBoxes) {
      assert.equal(
        boxesOverlap(box, existing, 0.2),
        false,
        `${spot.id} must not overlap existing structure ${existing.id}`,
      );
    }

    // 5) Zero overlap with any other storybook house
    for (let j = i + 1; j < houseBoxes.length; j++) {
      assert.equal(
        boxesOverlap(box, houseBoxes[j].box, 0.4),
        false,
        `${spot.id} must not overlap ${houseBoxes[j].spot.id}`,
      );
    }

    // 6) District label accurately names the house at its entrance & proximity prompt triggers
    assert.ok(
      getTownDistrictLabelAt(spot.entranceX, spot.entranceZ).includes(spot.label),
      `District label at ${spot.id} entrance must include "${spot.label}"`,
    );
    const nearbyHouse = findNearbyStorybookHouse(spot.entranceX, spot.entranceZ);
    assert.equal(
      nearbyHouse?.house.id,
      spot.id,
      `findNearbyStorybookHouse must detect ${spot.id} at its entrance pad`,
    );
    // 7) All 15 houses sit in the residential neighborhood cluster beside Rumah Halo (west side)
    assert.ok(
      spot.x <= -34,
      `${spot.id} should sit beside Rumah Halo on the west residential block, got x=${spot.x}`,
    );
  }

  // Immediate next-door neighbor Rumah Daun Nara sits right beside Rumah Halo (pin_home)
  const rumahHalo = TOWN3D_LANDMARKS.find((lm) => lm.id === 'pin_home')!;
  const daunNara = TOWN3D_STORYBOOK_HOUSE_SPOTS.find((h) => h.id === 'house_daun_nara')!;
  assert.ok(
    Math.hypot(daunNara.x - rumahHalo.x, daunNara.z - rumahHalo.z) < 15,
    'house_daun_nara must sit immediately next door to Rumah Halo',
  );
  assert.equal(
    findNearbyStorybookHouse(TOWN3D_SPAWN.x, TOWN3D_SPAWN.z),
    null,
    'Town Square spawn should not trigger a storybook house entrance prompt',
  );

  // 8) Interior walk physics moves character and clamps cleanly inside house interior bounds
  const defaultBounds = getDefaultStorybookHouseInteriorBounds(daunNara);
  let insideState = {
    x: defaultBounds.spawnX,
    z: defaultBounds.spawnZ,
    yaw: 0,
    vx: 0,
    vz: 0,
    speed: 0,
    walkCycle: 0,
    isMoving: false,
  };
  for (let s = 0; s < 30; s++) {
    insideState = resolveStorybookHouseInteriorStep(
      insideState,
      {moveX: 1, moveZ: -1, sprint: false},
      0.05,
      defaultBounds,
    );
  }
  assert.ok(insideState.x <= defaultBounds.maxX + 1e-4 && insideState.x >= defaultBounds.minX - 1e-4);
  assert.ok(insideState.z <= defaultBounds.maxZ + 1e-4 && insideState.z >= defaultBounds.minZ - 1e-4);
  assert.ok(insideState.walkCycle > 0, 'Interior walking should advance walkCycle');

  // 9) Mount & ground a structured mock GLB (walls, Lantai, Atap, Pintu_dan_Jendela with Pintu_Utama + Daun_Jendela_1)
  const world = buildFull3DTownWorld(0, 1);
  assert.equal(world.storybookHouseAnchors.size, 15, 'All 15 anchors must be mounted');
  for (const spot of TOWN3D_STORYBOOK_HOUSE_SPOTS) {
    const mock = new THREE.Group();
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4, 8),
      new THREE.MeshStandardMaterial({color: 0xf4c27a}),
    );
    wall.name = 'Dinding_Utama';
    wall.position.set(0, 2, 0);
    mock.add(wall);

    const lantaiTamuGroup = new THREE.Group();
    lantaiTamuGroup.name = 'Lantai_Tamu';
    const lantaiTamu = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.3, 6.5),
      new THREE.MeshStandardMaterial({color: 0xd9b382}),
    );
    lantaiTamu.name = 'Lantai_Melebar_1';
    lantaiTamu.position.set(-1.6, 0.55, 0);
    lantaiTamuGroup.add(lantaiTamu);
    mock.add(lantaiTamuGroup);

    const lantaiDapur = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.3, 6.5),
      new THREE.MeshStandardMaterial({color: 0xe6d3b2}),
    );
    lantaiDapur.name = 'Lantai_Dapur';
    lantaiDapur.position.set(2.9, 0.55, 0);
    mock.add(lantaiDapur);

    const atapGroup = new THREE.Group();
    atapGroup.name = 'Atap';
    const roofMesh = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 2, 8.5),
      new THREE.MeshStandardMaterial({color: 0xc85a3a}),
    );
    roofMesh.name = 'Atap_Utama';
    roofMesh.position.set(0, 5, 0);
    atapGroup.add(roofMesh);
    mock.add(atapGroup);

    const pjGroup = new THREE.Group();
    pjGroup.name = 'Pintu_dan_Jendela';
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 2.2, 0.2),
      new THREE.MeshStandardMaterial({color: 0x8b4513}),
    );
    doorMesh.name = 'Pintu_Utama';
    doorMesh.position.set(0, 1.5, 4);
    const windowMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.2, 0.2),
      new THREE.MeshStandardMaterial({color: 0x88d4ff}),
    );
    windowMesh.name = 'Daun_Jendela_Depan';
    windowMesh.position.set(2.5, 2, 4);
    pjGroup.add(doorMesh, windowMesh);
    mock.add(pjGroup);

    world.mountStorybookHouseModel(spot.id, mock);
    const anchor = world.storybookHouseAnchors.get(spot.id)!;
    const lotGroup = anchor.parent!;
    const bodyObj = anchor.getObjectByName(`town3d_glb_${spot.id}`);
    const roofObj = anchor.getObjectByName(`town3d_roof_${spot.id}`);
    const doorObj = anchor.getObjectByName(`town3d_door_${spot.id}`);
    assert.ok(bodyObj, `Mounted GLB body mesh group must exist for ${spot.id}`);
    assert.ok(roofObj, `Split roof mesh group must exist for ${spot.id}`);
    assert.ok(doorObj, `Split door mesh group must exist for ${spot.id}`);

    const baseBounds = world.getStorybookHouseInteriorBounds(spot.id);
    assert.ok(baseBounds, `Measured interior bounds must exist for ${spot.id}`);
    assert.ok(
      baseBounds.floorY > 0.2 && baseBounds.floorY < 2.0,
      `Expected ground Lantai floorY for ${spot.id}, got ${baseBounds.floorY}`,
    );
    assert.ok(
      baseBounds.rooms.length >= 2,
      `Expected distinct rooms extracted from Lantai_* meshes for ${spot.id}, got ${baseBounds.rooms.length}`,
    );
    assert.equal(baseBounds.rooms[0].label, 'Ruang Tamu', `Main living room should sort first for ${spot.id}`);

    // 10) Enter in spacious full-scale 'interior' (Dalam) mode: scales house 2.45x, keeps roof ON, opens doors
    world.setStorybookHouseOpen(spot.id, 'interior');
    assert.ok(
      Math.abs(lotGroup.scale.x - STORYBOOK_INTERIOR_SCALE) < 1e-4,
      `House ${spot.id} must scale up to ${STORYBOOK_INTERIOR_SCALE}x while inside`,
    );
    assert.equal(roofObj.visible, true, `Roof stays visible in eye-level Dalam mode for ${spot.id}`);
    assert.equal(doorObj.visible, false, `Doors stay open in Dalam mode for ${spot.id}`);
    assert.equal(bodyObj.visible, true, `Body + windows must stay visible when inside ${spot.id}`);

    const scaledBounds = world.getStorybookHouseInteriorBounds(spot.id)!;
    assert.ok(
      scaledBounds.maxX - scaledBounds.minX > (baseBounds.maxX - baseBounds.minX) * 1.7,
      `Scaled interior width for ${spot.id} must feel spacious like Rumah Halo`,
    );
    const activeRoom = findStorybookRoomAt(scaledBounds.rooms, scaledBounds.spawnX, scaledBounds.spawnZ)!;
    assert.equal(activeRoom.label, 'Ruang Tamu');

    const interiorCam = computeStorybookHouseCameraPreset({
      spot,
      bounds: scaledBounds,
      activeRoom,
      playerX: scaledBounds.spawnX,
      playerZ: scaledBounds.spawnZ,
      viewMode: 'interior',
      azimuthRad: 0.24,
      floorWorldY: 0,
    });
    assert.ok(interiorCam.fovDeg >= 54, `Eye-level Dalam FOV should be spacious (>=54), got ${interiorCam.fovDeg}`);
    assert.ok(
      interiorCam.position[0] >= activeRoom.minX && interiorCam.position[0] <= activeRoom.maxX,
      `Eye-level camera X must stay strictly inside room bounds for ${spot.id}`,
    );
    assert.ok(
      interiorCam.position[2] >= activeRoom.minZ && interiorCam.position[2] <= activeRoom.maxZ,
      `Eye-level camera Z must stay strictly inside room bounds for ${spot.id}`,
    );
    assert.ok(
      interiorCam.position[1] > scaledBounds.floorY + 1.4 && interiorCam.position[1] < scaledBounds.floorY + 2.25,
      `Eye-level camera Y must sit comfortably above low tables at eye level for ${spot.id}`,
    );

    // 11) Switch to 'floorplan' (Denah): lifts roof, keeps doors open, remains full-scale
    world.setStorybookHouseOpen(spot.id, 'floorplan');
    assert.equal(roofObj.visible, false, `Roof hides in Denah floorplan mode for ${spot.id}`);
    assert.equal(doorObj.visible, false, `Doors stay open in Denah mode for ${spot.id}`);

    // 12) Switch to 'exterior' (Bentuk Rumah): shows roof + doors cleanly
    world.setStorybookHouseOpen(spot.id, 'exterior');
    assert.equal(roofObj.visible, true, `Roof reappears in Bentuk Rumah exterior mode for ${spot.id}`);
    assert.equal(doorObj.visible, true, `Doors reappear in Bentuk Rumah exterior mode for ${spot.id}`);

    // 13) Exit restores 1.0x town-lot scale, roof, and doors
    world.setStorybookHouseOpen(null, 'interior');
    assert.ok(Math.abs(lotGroup.scale.x - 1) < 1e-4, `House ${spot.id} must restore to 1.0x scale on exit`);
    assert.equal(roofObj.visible, true, `Roof must restore on exit from ${spot.id}`);
    assert.equal(doorObj.visible, true, `Doors must restore on exit from ${spot.id}`);
  }

  assert.equal(formatStorybookRoomLabel('Lantai_Salon_Teh'), 'Salon Teh');
  assert.equal(formatStorybookRoomLabel('Lantai_Kamar_Mandi'), 'Kamar Mandi');
  assert.equal(formatStorybookRoomLabel('Lantai_Tidur_Kerang'), 'Kamar Tidur');
  assert.equal(formatStorybookRoomLabel('Lantai_Mandi_Kerang'), 'Kamar Mandi');
  const clearSpot = findClearStorybookRoomSpawn(
    {minX: -3, maxX: 3, minZ: -3, maxZ: 3},
    [{minX: -1.1, maxX: 1.1, minZ: -0.9, maxZ: 0.9}],
  );
  assert.ok(
    clearSpot.x < -1.1 || clearSpot.x > 1.1 || clearSpot.z < -0.9 || clearSpot.z > 0.9,
    'Room spawn must avoid centered dining/coffee table footprint',
  );
  const scaledDefault = scaleStorybookHouseInteriorBounds(defaultBounds, daunNara, STORYBOOK_INTERIOR_SCALE);
  assert.ok(scaledDefault.ceilingY > 4.0, 'Scaled ceiling height should feel airy and spacious');
  world.dispose();
});




