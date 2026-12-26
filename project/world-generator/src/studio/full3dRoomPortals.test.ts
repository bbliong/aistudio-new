import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFull3DRoom,
  computeFull3DRoomBounds,
  FULL3D_SUPPORTED_ROOM_IDS,
  getFull3DRoomFootprints,
} from './full3dRoomRegistry';
import {
  computeRoomPortalPlacements,
  getRoomBuildingConnections,
  type RoomPortalAction,
} from './full3dRoomPortals';

describe('Full 3D Room Exit Doors & Multi-Room Interior Portals', () => {
  it('guarantees every single one of the 48 Full 3D rooms has at least 1 in-bounds Exit Door to Peta 3D', () => {
    assert.equal(FULL3D_SUPPORTED_ROOM_IDS.length, 48);
    for (const roomId of FULL3D_SUPPORTED_ROOM_IDS) {
      const conn = getRoomBuildingConnections(roomId);
      assert.ok(conn.landmark.roomIds.includes(roomId), `${roomId} must belong to a real landmark`);

      const bounds = computeFull3DRoomBounds(roomId, -0.025);
      const footprints = getFull3DRoomFootprints(roomId);
      const placements = computeRoomPortalPlacements(roomId, bounds, footprints);

      const exitDoors = placements.filter((p) => p.kind === 'exit_town3d');
      assert.equal(exitDoors.length, 1, `${roomId} must have exactly 1 primary Exit Door`);

      for (const p of placements) {
        assert.ok(
          Math.abs(p.x) <= bounds.halfW + 0.01,
          `${roomId} portal ${p.id} x=${p.x} out of halfW=${bounds.halfW}`,
        );
        assert.ok(
          Math.abs(p.z) <= bounds.halfD + 0.01,
          `${roomId} portal ${p.id} z=${p.z} out of halfD=${bounds.halfD}`,
        );
      }
    }
  });

  it('connects multi-room buildings like Rumah Halo with sibling interior doors', () => {
    const conn = getRoomBuildingConnections('living_stairs');
    assert.equal(conn.landmark.id, 'pin_home');
    assert.ok(
      conn.siblingRooms.length >= 5,
      `Rumah Halo should expose at least 5 sibling rooms (got ${conn.siblingRooms.length})`,
    );
    const siblingIds = conn.siblingRooms.map((s) => s.roomId);
    assert.ok(siblingIds.includes('bedroom_cozy'));
    assert.ok(siblingIds.includes('kitchen_sunny'));
    assert.ok(siblingIds.includes('bathroom_pastel'));

    const placements = computeRoomPortalPlacements(
      'living_stairs',
      computeFull3DRoomBounds('living_stairs', -0.025),
      getFull3DRoomFootprints('living_stairs'),
    );
    assert.equal(placements.length, 2, 'living_stairs should have Exit Door + Sibling Room Door');
    assert.equal(placements[0].kind, 'exit_town3d');
    assert.equal(placements[1].kind, 'switch_room');
    assert.equal(placements[1].targetRoomId, 'bedroom_cozy');
  });

  it('builds clickable 3D portal hit-boxes and disposes cleanly for living_stairs, bedroom_cozy, and bakery_cafe', () => {
    for (const roomId of ['living_stairs', 'bedroom_cozy', 'bakery_cafe'] as const) {
      const handle = buildFull3DRoom(roomId, -0.025, 1);
      assert.ok(handle.portalHitMeshes && handle.portalHitMeshes.length >= 1, `${roomId} hit meshes`);
      const actions = handle.portalHitMeshes.map(
        (m) => m.userData.roomPortal as RoomPortalAction | undefined,
      );
      assert.ok(
        actions.some((a) => a?.kind === 'exit_town3d'),
        `${roomId} must include a clickable exit_town3d hit-box`,
      );
      assert.ok(
        actions.some((a) => a?.kind === 'switch_room' && Boolean(a.targetRoomId)),
        `${roomId} (multi-room building) must include a clickable switch_room hit-box`,
      );
      handle.dispose();
    }
  });

  it('builds clickable exit doors and rich Full 3D interiors for all 3 GLB landmarks (Dino, Kastil, Pantai)', () => {
    for (const roomId of [
      'rainbow_dino_interior',
      'mountain_fortress_interior',
      'sunset_harbor_interior',
    ] as const) {
      const handle = buildFull3DRoom(roomId, -0.025, 1);
      assert.ok(handle.portalHitMeshes && handle.portalHitMeshes.length >= 1, `${roomId} hit meshes`);
      const actions = handle.portalHitMeshes.map(
        (m) => m.userData.roomPortal as RoomPortalAction | undefined,
      );
      assert.ok(
        actions.some((a) => a?.kind === 'exit_town3d'),
        `${roomId} must include a clickable exit_town3d hit-box`,
      );
      handle.dispose();
    }
  });
});
