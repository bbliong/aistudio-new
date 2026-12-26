import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialHaloHouseWalkState,
  getHaloHouseCameraPreset,
  getHaloHouseElevationAt,
  getHaloHouseZoneAt,
  getHaloHouseZoneForRoom,
  HALO_HOUSE_DOORWAYS,
  HALO_HOUSE_FLOOR1_Y,
  HALO_HOUSE_FLOOR2_Y,
  HALO_HOUSE_ROOM_IDS,
  HALO_HOUSE_STAIRCASE,
  HALO_HOUSE_ZONES,
  isHaloHouseRoom,
  isHaloHouseRoomSpawnClear,
  resolveHaloHouseWalkStep,
} from './full3dHaloHouseLayout';
import {buildFull3DHaloHouse} from './full3dHaloHouse';

test('Connected Rumah Halo registers all 7 house rooms across 2 floors plus hallway & landing', () => {
  assert.equal(HALO_HOUSE_ROOM_IDS.length, 7);
  for (const roomId of HALO_HOUSE_ROOM_IDS) {
    assert.equal(isHaloHouseRoom(roomId), true, `${roomId} should be recognized as Rumah Halo`);
    const zone = getHaloHouseZoneForRoom(roomId);
    assert.equal(zone.roomPlateId, roomId);
    assert.ok(zone.floor === 1 || zone.floor === 2);
  }
  assert.equal(isHaloHouseRoom('school_classroom'), false);
  assert.equal(isHaloHouseRoom('bakery_cafe'), false);

  const zoneIds = new Set(HALO_HOUSE_ZONES.map((z) => z.id));
  assert.ok(zoneIds.has('back_hallway'), 'ground-floor back hallway must connect rear wings');
  assert.ok(zoneIds.has('upstairs_landing'), 'floor-2 upstairs landing must connect both bedrooms');
});

test('Every Rumah Halo room spawn clears all wall and furniture colliders', () => {
  for (const roomId of HALO_HOUSE_ROOM_IDS) {
    assert.equal(
      isHaloHouseRoomSpawnClear(roomId),
      true,
      `Spawn point for ${roomId} must not overlap any wall or furniture collider`,
    );
  }
});

test('All 8 interior archways/doorways are physically walkable end-to-end without collision blocking', () => {
  assert.equal(HALO_HOUSE_DOORWAYS.length, 8);

  for (const door of HALO_HOUSE_DOORWAYS) {
    const midSpan = (door.spanMin + door.spanMax) * 0.5;
    const floorY = door.floor === 2 ? HALO_HOUSE_FLOOR2_Y : HALO_HOUSE_FLOOR1_Y;
    const startOffset = 1.25;

    // Determine start point on one side of wallCoord and walk straight through to the other side
    const startX = door.wallAxis === 'x' ? door.wallCoord - startOffset : midSpan;
    const startZ = door.wallAxis === 'z' ? door.wallCoord - startOffset : midSpan;
    const dirX = door.wallAxis === 'x' ? 1 : 0;
    const dirZ = door.wallAxis === 'z' ? 1 : 0;

    const startZone = getHaloHouseZoneAt(startX, startZ, floorY);
    let state = {
      x: startX,
      y: floorY,
      z: startZ,
      yaw: 0,
      vx: 0,
      vz: 0,
      speed: 0,
      walkCycle: 0,
      isMoving: false,
      floor: door.floor,
      onStairs: false,
      zoneId: startZone.id,
      roomPlateId: startZone.roomPlateId,
    };

    // Walk smoothly across doorway for ~1.1 seconds
    for (let i = 0; i < 66; i++) {
      state = resolveHaloHouseWalkStep(state, {moveX: dirX, moveZ: dirZ}, 1 / 60);
    }

    const crossedCoord = door.wallAxis === 'x' ? state.x : state.z;
    assert.ok(
      crossedCoord > door.wallCoord + 0.55,
      `Doorway ${door.id} (${door.fromZone} <-> ${door.toZone}) blocked walking at ${crossedCoord.toFixed(2)} vs wall ${door.wallCoord}`,
    );

    const endZone = getHaloHouseZoneAt(state.x, state.z, state.y);
    assert.notEqual(
      endZone.id,
      startZone.id,
      `Walking through ${door.id} must transition from ${startZone.id} to adjacent zone`,
    );
  }
});

test('Walkable staircase climbs smoothly from Lantai 1 (living_stairs) up to Lantai 2 bedrooms', () => {
  const s = HALO_HOUSE_STAIRCASE;
  const stairMidX = (s.minX + s.maxX) * 0.5;

  // Stand at foot of stairs on Floor 1
  let state = createInitialHaloHouseWalkState('living_stairs');
  state = {
    ...state,
    x: stairMidX,
    z: s.startZ + 0.05,
    y: HALO_HOUSE_FLOOR1_Y,
    floor: 1,
    onStairs: false,
  };

  // Walk North (-Z) straight up the 16-step staircase
  for (let i = 0; i < 110; i++) {
    state = resolveHaloHouseWalkStep(state, {moveX: 0, moveZ: -1}, 1 / 60);
  }

  assert.equal(state.floor, 2, 'Walking up staircase must arrive on Floor 2');
  assert.ok(
    state.y >= HALO_HOUSE_FLOOR2_Y - 0.35,
    `Expected near Floor 2 elevation (${HALO_HOUSE_FLOOR2_Y}m), got ${state.y.toFixed(2)}m`,
  );

  // Step West (-X) off the top landing into upstairs_landing
  for (let i = 0; i < 60; i++) {
    state = resolveHaloHouseWalkStep(state, {moveX: -1, moveZ: 0}, 1 / 60);
  }
  assert.equal(state.floor, 2);
  assert.equal(state.onStairs, false);
  assert.equal(state.zoneId, 'upstairs_landing');
  assert.equal(Math.abs(state.y - HALO_HOUSE_FLOOR2_Y) < 0.01, true);

  // Verify mid-flight elevation helper interpolates linearly
  const midZ = (s.startZ + s.endZ) * 0.5;
  const midElev = getHaloHouseElevationAt(stairMidX, midZ, 1, true);
  assert.equal(midElev.onStairs, true);
  assert.ok(
    Math.abs(midElev.y - HALO_HOUSE_FLOOR2_Y * 0.5) < 0.05,
    `Mid-stair elevation should be ~${(HALO_HOUSE_FLOOR2_Y * 0.5).toFixed(2)}m, got ${midElev.y.toFixed(2)}m`,
  );
});

test('Camera presets produce valid distinct framings for interior, floor1, floor2, and exterior views', () => {
  const interior = getHaloHouseCameraPreset('living_stairs', 'interior', -1.5, 0);
  const f1 = getHaloHouseCameraPreset('living_stairs', 'floor1', -1.5, 0);
  const f2 = getHaloHouseCameraPreset('bedroom_cozy', 'floor2', -1.5, 0);
  const ext = getHaloHouseCameraPreset('living_stairs', 'exterior', -1.5, 0);

  assert.ok(f1.position[1] > interior.position[1] + 10, 'floor1 cutaway must sit well above interior eye level');
  assert.ok(f2.target[1] > f1.target[1] + 3, 'floor2 cutaway must target Lantai 2 height');
  assert.ok(ext.position[2] > 20, 'exterior showcase must frame full 2-story house facade');
});

test('buildFull3DHaloHouse builds unified 2-story house mesh, cutaway layers, exit portal, styles, and disposes cleanly', () => {
  const house = buildFull3DHaloHouse(-1.5, 1);

  assert.ok(house.group.children.length >= 6, 'Unified house group must contain exterior, floor1, floor2, and roof layers');
  assert.ok(house.walkFloorMeshes.length >= 9, 'All connected room floors + hallways + stairs must be raycast-walkable');
  assert.ok(
    (house.portalHitMeshes ?? []).some((m) => m.userData?.roomPortal?.kind === 'exit_town3d'),
    'Connected house must include clickable Exit Door to Peta Kota 3D',
  );

  // Verify cutaway view toggles cleanly
  assert.equal(house.getCutawayView(), 'interior');
  house.setCutawayView('floor1');
  assert.equal(house.getCutawayView(), 'floor1');
  house.setCutawayView('floor2');
  assert.equal(house.getCutawayView(), 'floor2');
  house.setCutawayView('exterior');
  assert.equal(house.getCutawayView(), 'exterior');
  house.setCutawayView('interior');
  assert.equal(house.getCutawayView(), 'interior');

  // Verify Bing 3D visual style, Time-of-Day, and player shadow updates run without throwing
  house.setVisualStyle?.('bing');
  house.setVisualStyle?.('bluey');
  house.updateTimeOfDay('afternoon');
  house.updateTimeOfDay('night');
  house.updateTimeOfDay('morning');
  house.setPlayerShadowPos(-8.5, 0, 0.5, 0.08);

  // Dispose cleanly
  house.dispose();
});
