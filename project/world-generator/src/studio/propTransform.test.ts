import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPropTransform,
  computePropYawTowardPoint,
  createPropInstancesFromIds,
  createStagePropInstance,
  degToRad,
  duplicatePropInstance,
  PROP_BOUNDS,
  radToDisplayDeg,
  resetPropInstanceTransform,
  rotatePropInstanceByDeg,
  swapPropInstanceType,
  updatePropInstance,
} from './propTransform';

test('propTransform clamps move, elevation, scale, and angle bounds cleanly', () => {
  const clamped = clampPropTransform({
    x: 99,
    y: -5,
    z: -42,
    rotY: Math.PI * 3,
    scale: 10,
  });
  assert.equal(clamped.x, PROP_BOUNDS.maxX);
  assert.equal(clamped.y, PROP_BOUNDS.minY);
  assert.equal(clamped.z, PROP_BOUNDS.minZ);
  assert.equal(clamped.scale, PROP_BOUNDS.maxScale);
  assert.ok(Math.abs(clamped.rotY) <= Math.PI + 0.002);

  assert.equal(radToDisplayDeg(degToRad(45)), 45);
  assert.equal(radToDisplayDeg(degToRad(270)), 270);
  assert.equal(radToDisplayDeg(degToRad(-90)), 270);
});

test('propTransform supports moving, rotating, resizing, recoloring, swapping, duplicating, and resetting items', () => {
  const initial = createPropInstancesFromIds(['teddy_bear', 'birthday_cake']);
  assert.equal(initial.length, 2);
  const bearUid = initial[0].uid;

  // Move, lift, resize, recolor
  const moved = updatePropInstance(initial, bearUid, {
    x: 1.45,
    y: 0.6,
    z: 0.9,
    scale: 1.75,
    tintHex: '#8BBCE6',
  });
  assert.equal(moved[0].x, 1.45);
  assert.equal(moved[0].y, 0.6);
  assert.equal(moved[0].z, 0.9);
  assert.equal(moved[0].scale, 1.75);
  assert.equal(moved[0].tintHex, '#8BBCE6');

  // Rotate by +45° twice -> 90°
  const rotated1 = rotatePropInstanceByDeg(moved, bearUid, 45);
  const rotated2 = rotatePropInstanceByDeg(rotated1, bearUid, 45);
  assert.equal(radToDisplayDeg(rotated2[0].rotY), 90);

  // Swap type while preserving transform & tint
  const swapped = swapPropInstanceType(rotated2, bearUid, 'toy_rocket');
  assert.equal(swapped[0].propId, 'toy_rocket');
  assert.equal(swapped[0].x, 1.45);
  assert.equal(swapped[0].scale, 1.75);
  assert.equal(radToDisplayDeg(swapped[0].rotY), 90);
  assert.equal(swapped[0].tintHex, '#8BBCE6');

  // Duplicate creates an independent offset clone with same propId, rotY, scale, tint
  const dup = duplicatePropInstance(swapped, bearUid, 'prop_clone_1');
  assert.equal(dup.instances.length, 3);
  assert.ok(dup.created);
  assert.equal(dup.created.uid, 'prop_clone_1');
  assert.equal(dup.created.propId, 'toy_rocket');
  assert.notEqual(dup.created.x, swapped[0].x);
  assert.equal(dup.created.scale, 1.75);
  assert.equal(dup.created.tintHex, '#8BBCE6');

  // Reset restores scale 1, rotY 0, y 0, tint null
  const reset = resetPropInstanceTransform(dup.instances, bearUid);
  assert.equal(reset[0].y, 0);
  assert.equal(reset[0].rotY, 0);
  assert.equal(reset[0].scale, 1);
  assert.equal(reset[0].tintHex, null);
});

test('computePropYawTowardPoint aims +Z rotation handle cleanly toward dragged floor point', () => {
  const east = computePropYawTowardPoint(0, 0, 1, 0);
  assert.equal(radToDisplayDeg(east), 90);
  const south = computePropYawTowardPoint(0, 0, 0, 1);
  assert.equal(radToDisplayDeg(south), 0);
  const west = computePropYawTowardPoint(0, 0, -1, 0);
  assert.equal(radToDisplayDeg(west), 270);

  const single = createStagePropInstance('gift_box', 0, 1, 'gift_1');
  assert.equal(single.uid, 'gift_1');
  assert.equal(single.scale, 1);
});
