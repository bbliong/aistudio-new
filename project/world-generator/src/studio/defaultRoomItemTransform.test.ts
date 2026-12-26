import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DefaultRoomItemInfo,
  formatDefaultRoomItemLabel,
  getRoomOverrideKey,
  patchDefaultRoomItemOverride,
  resetDefaultRoomItemOverride,
  resolveDefaultRoomItemState,
  rotateDefaultRoomItemByDeg,
} from './defaultRoomItemTransform';
import {radToDisplayDeg} from './propTransform';

test('formatDefaultRoomItemLabel maps known and generic default room furniture names to clean Indonesian labels', () => {
  assert.equal(formatDefaultRoomItemLabel('sage_l_sofa', 0), 'Sofa L Pastel');
  assert.equal(formatDefaultRoomItemLabel('wooden_coffee_table', 1), 'Meja Kopi Kayu');
  assert.equal(formatDefaultRoomItemLabel('cozy_3d_bed', 0), 'Kasur Nyaman');
  assert.equal(formatDefaultRoomItemLabel('pov_acc_bonsai_stand', 2), 'Tanaman');
  assert.equal(formatDefaultRoomItemLabel('', 3), 'Item Ruangan 4');
});

test('default room item overrides support moving, rotating, resizing, hiding, and resetting back to default coordinates', () => {
  const sofa: DefaultRoomItemInfo = {
    id: 'sage_l_sofa',
    label: 'Sofa L Pastel',
    baseX: 0.32,
    baseY: 0,
    baseZ: 0.95,
    baseRotY: 0,
  };

  assert.equal(getRoomOverrideKey('living_stairs', 'front'), 'living_stairs__front');

  const baseState = resolveDefaultRoomItemState(sofa);
  assert.equal(baseState.x, 0.32);
  assert.equal(baseState.z, 0.95);
  assert.equal(baseState.scale, 1);
  assert.equal(baseState.hidden, false);

  let overrides = patchDefaultRoomItemOverride({}, sofa, {
    x: -1.25,
    y: 0.3,
    z: 1.4,
    scale: 1.35,
  });
  overrides = rotateDefaultRoomItemByDeg(overrides, sofa, 45);
  overrides = rotateDefaultRoomItemByDeg(overrides, sofa, 45);

  const edited = resolveDefaultRoomItemState(sofa, overrides[sofa.id]);
  assert.equal(edited.x, -1.25);
  assert.equal(edited.y, 0.3);
  assert.equal(edited.z, 1.4);
  assert.equal(edited.scale, 1.35);
  assert.equal(radToDisplayDeg(edited.rotY), 90);

  // Hide and then reset back to exact base room layout
  overrides = patchDefaultRoomItemOverride(overrides, sofa, {hidden: true});
  assert.equal(resolveDefaultRoomItemState(sofa, overrides[sofa.id]).hidden, true);

  overrides = resetDefaultRoomItemOverride(overrides, sofa.id);
  const restored = resolveDefaultRoomItemState(sofa, overrides[sofa.id]);
  assert.equal(restored.x, 0.32);
  assert.equal(restored.y, 0);
  assert.equal(restored.z, 0.95);
  assert.equal(restored.rotY, 0);
  assert.equal(restored.scale, 1);
  assert.equal(restored.hidden, false);
});
