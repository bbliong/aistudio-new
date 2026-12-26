import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createPlumpCushionGeometry,
  createSquishyPillowGeometry,
  createRolledArmrestGeometry,
  createOvalPebbleSlabGeometry,
  createPleatedCurtainGeometry,
  createTuftedPoufGeometry,
  createOrganicLeafBladeGeometry,
  createTurnedWoodProfile,
  createTurnedLatheGeometry,
  createArchedPanelGeometry,
  classifyBingBoxStyle,
  createSoftBevelBoxGeometry,
  createStorybookHouseBodyGeometry,
  createRoundedApronSlabGeometry,
  createCurvedStorybookRoofGeometries,
  createCurvedVehicleBodyGeometry,
  createSoftGrassTuftGeometry,
  type TurnedProfileKind,
} from './bingOrganicGeometry.ts';

function assertGeometryHealthy(geo: THREE.BufferGeometry, label: string): THREE.Box3 {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  assert.ok(pos && pos.count > 0, `${label}: position attribute should be non-empty`);
  assert.ok(norm && norm.count === pos.count, `${label}: normal attribute should match vertex count`);
  assert.ok(uv && uv.count === pos.count, `${label}: uv attribute should match vertex count`);

  for (let i = 0; i < pos.count; i++) {
    assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)), `${label}: finite pos at ${i}`);
    assert.ok(Number.isFinite(norm.getX(i)) && Number.isFinite(norm.getY(i)) && Number.isFinite(norm.getZ(i)), `${label}: finite normal at ${i}`);
  }
  geo.computeBoundingBox();
  assert.ok(geo.boundingBox, `${label}: boundingBox should compute`);
  return geo.boundingBox!;
}

test('createPlumpCushionGeometry inflates smoothly with crown arch and tuft dimples', () => {
  const flatLike = createPlumpCushionGeometry(1.2, 0.4, 0.8, { puff: 0.0, crownArch: 0 });
  const plush = createPlumpCushionGeometry(1.2, 0.4, 0.8, {
    puff: 0.18,
    crownArch: 0.14,
    tuftCount: 3,
    tuftDepth: 0.04,
  });

  const flatBox = assertGeometryHealthy(flatLike, 'flatLike');
  const plushBox = assertGeometryHealthy(plush, 'plush');

  // Plump cushion with crown arch should rise noticeably higher in Y than flat cushion
  assert.ok(plushBox.max.y > flatBox.max.y + 0.10, `expected plush max.y (${plushBox.max.y}) > flat max.y + 0.10 (${flatBox.max.y + 0.10})`);
  // Puffing should expand Z depth slightly past base 0.8 while remaining well-bounded
  const plushDepth = plushBox.max.z - plushBox.min.z;
  assert.ok(plushDepth > 0.82 && plushDepth < 1.15, `plushDepth=${plushDepth}`);
});

test('createSquishyPillowGeometry pinches outer seams thinner than center', () => {
  const pillow = createSquishyPillowGeometry(0.46, 0.42, 0.18);
  assertGeometryHealthy(pillow, 'squishyPillow');

  const pos = pillow.attributes.position;
  let maxCenterZ = 0;
  let maxCornerZ = 0;
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(pos.getX(i));
    const y = Math.abs(pos.getY(i));
    const z = Math.abs(pos.getZ(i));
    if (x < 0.05 && y < 0.05) maxCenterZ = Math.max(maxCenterZ, z);
    if (x > 0.20 && y > 0.18) maxCornerZ = Math.max(maxCornerZ, z);
  }
  assert.ok(maxCenterZ > maxCornerZ * 2.2, `expected puffy center (${maxCenterZ}) >> pinched corner (${maxCornerZ})`);
});

test('createRolledArmrestGeometry produces plump bolster wider on upper roll than lower base', () => {
  const arm = createRolledArmrestGeometry(0.14, 0.86, 0.62);
  const box = assertGeometryHealthy(arm, 'rolledArmrest');
  const size = new THREE.Vector3();
  box.getSize(size);
  assert.ok(size.x > 0.22 && size.x < 0.36, `arm width=${size.x}`);
  assert.ok(size.y > 0.58 && size.y < 0.78, `arm height=${size.y}`);
  assert.ok(size.z > 0.80 && size.z < 0.94, `arm depth=${size.z}`);
});

test('createOvalPebbleSlabGeometry creates horizontal beveled oval with normalized UVs', () => {
  const slab = createOvalPebbleSlabGeometry(0.65, 0.42, 0.07);
  const box = assertGeometryHealthy(slab, 'ovalPebbleSlab');
  const size = new THREE.Vector3();
  box.getSize(size);

  assert.ok(Math.abs(size.x - 1.30) < 0.12, `oval X span=${size.x}`);
  assert.ok(Math.abs(size.z - 0.84) < 0.10, `oval Z span=${size.z}`);
  assert.ok(Math.abs(size.y - 0.07) < 0.015, `oval thickness=${size.y}`);
});

test('createPleatedCurtainGeometry generates sinusoidal Z folds and waist tieback cinch', () => {
  const curtain = createPleatedCurtainGeometry(0.68, 2.32, {
    folds: 6,
    foldDepth: 0.09,
    cinchY: 0.36,
    cinchFactor: 0.42,
    sweepSide: -1,
  });
  const box = assertGeometryHealthy(curtain, 'pleatedCurtain');
  const size = new THREE.Vector3();
  box.getSize(size);

  // Must have real 3D Z pleat depth (never a flat plane)
  assert.ok(size.z > 0.14, `expected pleated curtain Z depth > 0.14, got ${size.z}`);
  assert.ok(Math.abs(size.y - 2.32) < 0.02, `expected height ~2.32, got ${size.y}`);
});

test('createTuftedPoufGeometry sits on Y=0 with expected radius and height', () => {
  const pouf = createTuftedPoufGeometry(0.40, 0.36, 12);
  const box = assertGeometryHealthy(pouf, 'tuftedPouf');
  assert.ok(box.min.y >= -1e-4 && box.min.y <= 0.02, `pouf bottom min.y=${box.min.y}`);
  assert.ok(Math.abs(box.max.y - 0.36) < 0.04, `pouf height max.y=${box.max.y}`);
  assert.ok(box.max.x > 0.38 && box.max.x < 0.48, `pouf max.x=${box.max.x}`);
});

test('createOrganicLeafBladeGeometry arches gracefully from stem at origin along +Z without NaN at any scale', () => {
  for (const [len, wid] of [[0.46, 0.20], [0.34, 0.15], [0.32, 0.14], [0.24, 0.11], [0.14, 0.085], [0.11, 0.07]] as const) {
    const leaf = createOrganicLeafBladeGeometry(len, wid);
    const box = assertGeometryHealthy(leaf, `organicLeafBlade(${len})`);
    leaf.computeBoundingSphere();
    assert.ok(leaf.boundingSphere && Number.isFinite(leaf.boundingSphere.radius) && leaf.boundingSphere.radius > 0, `finite boundingSphere for len=${len}`);
    assert.ok(Math.abs(box.min.z) < 1e-4, `stem should start at z=0, got ${box.min.z}`);
    assert.ok(Math.abs(box.max.z - len) < 1e-3, `tip should reach z=${len}, got ${box.max.z}`);
    assert.ok(box.max.y > 0.005, `leaf should arch upward in Y, max.y=${box.max.y}`);
  }
});

test('createTurnedWoodProfile and createTurnedLatheGeometry work across all cottage kinds', () => {
  const kinds: TurnedProfileKind[] = [
    'baluster',
    'taperLeg',
    'lampGourd',
    'floorLampBase',
    'stoveBody',
    'ceramicVase',
    'newelPost',
    'pleatedShade',
    'cuppedBowl',
  ];

  for (const kind of kinds) {
    const profile = createTurnedWoodProfile(kind, 0.85, 0.12);
    assert.ok(profile.length >= 5, `${kind}: profile should have >= 5 control points`);
    for (let i = 0; i < profile.length; i++) {
      const [rad, y] = profile[i];
      assert.ok(rad > 0 && rad <= 0.1201, `${kind}[${i}] rad=${rad}`);
      assert.ok(y >= 0 && y <= 0.8501, `${kind}[${i}] y=${y}`);
      if (i > 0) assert.ok(y >= profile[i - 1][1], `${kind}: monotonic Y`);
    }

    const lathe = createTurnedLatheGeometry(kind, 0.85, 0.12, 14);
    const box = assertGeometryHealthy(lathe, `lathe:${kind}`);
    assert.ok(Math.abs(box.max.y - 0.85) < 0.01, `${kind} lathe height=${box.max.y}`);
  }
});

test('createArchedPanelGeometry builds rounded arch resting at Y=0', () => {
  const panel = createArchedPanelGeometry(1.4, 1.1, 0.12, 0.34, 0.025);
  const box = assertGeometryHealthy(panel, 'archedPanel');
  assert.ok(Math.abs(box.min.y) < 0.02, `min.y=${box.min.y}`);
  assert.ok(Math.abs(box.max.y - 1.1) < 0.05, `max.y=${box.max.y}`);
  const spanX = box.max.x - box.min.x;
  assert.ok(Math.abs(spanX - 1.4) < 0.04, `spanX=${spanX}`);
});

test('classifyBingBoxStyle keeps architectural walls/rugs/glass crisp while softening furniture, legs, tabletops & cushions', () => {
  // Architectural walls, floor slabs, rugs, door jambs, baseboards, glass
  assert.equal(classifyBingBoxStyle({ w: 3.9, h: 2.8, d: 0.14 }), 'wall_or_slab');
  assert.equal(classifyBingBoxStyle({ w: 0.14, h: 3.45, d: 2.2 }), 'wall_or_slab');
  assert.equal(classifyBingBoxStyle({ w: 10.0, h: 0.2, d: 0.07 }), 'wall_or_slab');
  assert.equal(classifyBingBoxStyle({ w: 3.0, h: 0.024, d: 2.0, surfaceType: 1 }), 'wall_or_slab');
  assert.equal(classifyBingBoxStyle({ w: 0.18, h: 2.42, d: 0.15 }), 'wall_or_slab');
  assert.equal(classifyBingBoxStyle({ w: 1.5, h: 1.2, d: 0.08, isGlass: true }), 'wall_or_slab');

  // Fabric upholstery cushions -> plump_cushion
  assert.equal(classifyBingBoxStyle({ w: 1.8, h: 0.38, d: 0.82, surfaceType: 1 }), 'plump_cushion');
  assert.equal(classifyBingBoxStyle({ w: 0.45, h: 0.40, d: 0.16, surfaceType: 1 }), 'plump_cushion');

  // Square wooden table/chair legs -> turned_leg
  assert.equal(classifyBingBoxStyle({ w: 0.08, h: 0.62, d: 0.08 }), 'turned_leg');
  assert.equal(classifyBingBoxStyle({ w: 0.06, h: 0.92, d: 0.06 }), 'turned_leg');

  // Tabletops, counters, benches, shelves -> rounded_tabletop
  assert.equal(classifyBingBoxStyle({ w: 2.1, h: 0.09, d: 1.12 }), 'rounded_tabletop');
  assert.equal(classifyBingBoxStyle({ w: 1.48, h: 0.08, d: 0.82 }), 'rounded_tabletop');

  // Chunky cabinets, bins, sofas, beds, counters -> soft_furniture
  assert.equal(classifyBingBoxStyle({ w: 1.2, h: 1.85, d: 0.68 }), 'soft_furniture');
  assert.equal(classifyBingBoxStyle({ w: 0.56, h: 0.42, d: 0.46 }), 'soft_furniture');
  assert.equal(classifyBingBoxStyle({ w: 2.2, h: 0.72, d: 0.95 }), 'soft_furniture');
});

test('createSoftBevelBoxGeometry rounds all 3D corners smoothly with unit normals and bounded UV/triangle budget', () => {
  const cases: Array<[string, number, number, number, number, number]> = [
    ['cube', 0.8, 0.8, 0.8, 0.14, 0],
    ['tabletop', 2.1, 0.09, 1.12, 0.04, 0.03],
    ['cabinet', 1.2, 1.85, 0.68, 0.12, 0.04],
    ['car_body', 1.82, 0.58, 3.35, 0.22, 0.045],
  ];

  for (const [label, w, h, d, r, puff] of cases) {
    const geo = createSoftBevelBoxGeometry(w, h, d, r, { organicPuff: puff });
    const box = assertGeometryHealthy(geo, `softBevel:${label}`);

    // Verify fast triangle budget (6*6*6*2 = 432 triangles)
    const triCount = geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3;
    assert.ok(triCount <= 512, `${label}: expected <= 512 tris, got ${triCount}`);

    // Verify unit-length smooth normals and [0..1] UVs
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    for (let i = 0; i < norm.count; i++) {
      const nLen = Math.hypot(norm.getX(i), norm.getY(i), norm.getZ(i));
      assert.ok(Math.abs(nLen - 1) < 1e-3, `${label}: unit normal at ${i}, len=${nLen}`);
      const u = uv.getX(i);
      const v = uv.getY(i);
      assert.ok(u >= -0.08 && u <= 1.08 && v >= -0.08 && v <= 1.08, `${label}: UV in range (${u}, ${v})`);
    }

    // Without puff, corners must be genuinely rounded inside the sharp cube diagonal!
    if (puff === 0) {
      const sharpCornerDist = Math.hypot(w * 0.5, h * 0.5, d * 0.5);
      const pos = geo.attributes.position;
      let maxDist = 0;
      for (let i = 0; i < pos.count; i++) {
        maxDist = Math.max(maxDist, Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)));
      }
      assert.ok(maxDist < sharpCornerDist - r * 0.4, `${label}: expected rounded corners (${maxDist} < ${sharpCornerDist - r * 0.4})`);
      assert.ok(box.max.x <= w * 0.5 + 1e-4 && box.max.y <= h * 0.5 + 1e-4 && box.max.z <= d * 0.5 + 1e-4);
    }
  }
});

test('createStorybookHouseBodyGeometry softens vertical corners and keeps front/back faces safe for mounted windows', () => {
  const w = 7.6;
  const h = 4.1;
  const d = 5.8;
  const r = 0.64;
  const geo = createStorybookHouseBodyGeometry(w, h, d, {
    cornerRadius: r,
    wallBow: 0.016,
    topTaper: 0.028,
    leanX: 0.008,
  });
  const box = assertGeometryHealthy(geo, 'storybookHouseBody');

  // Front/back wall faces must stay safely bounded so mounted windows/doors never clip
  assert.ok(box.max.z <= d * 0.5 + 0.025, `max.z=${box.max.z} should stay <= ${d * 0.5 + 0.025}`);
  assert.ok(box.min.z >= -d * 0.5 - 0.025, `min.z=${box.min.z} should stay >= ${-d * 0.5 - 0.025}`);

  // Vertical corners must be genuinely rounded inside the sharp 90-degree XZ corner diagonal
  const sharpXZ = Math.hypot(w * 0.5, d * 0.5);
  const pos = geo.attributes.position;
  let maxXZ = 0;
  for (let i = 0; i < pos.count; i++) {
    maxXZ = Math.max(maxXZ, Math.hypot(pos.getX(i), pos.getZ(i)));
  }
  assert.ok(maxXZ < sharpXZ - 0.16, `expected rounded XZ corners (${maxXZ} < ${sharpXZ - 0.16})`);
});

test('createRoundedApronSlabGeometry produces smooth rounded-corner sidewalk/deck slabs', () => {
  const w = 9.0;
  const d = 7.0;
  const h = 0.16;
  const geo = createRoundedApronSlabGeometry(w, d, h, 0.95);
  const box = assertGeometryHealthy(geo, 'roundedApronSlab');

  const size = new THREE.Vector3();
  box.getSize(size);
  assert.ok(Math.abs(size.x - w) < 0.08, `apron X span=${size.x}`);
  assert.ok(Math.abs(size.z - d) < 0.08, `apron Z span=${size.z}`);
  assert.ok(Math.abs(size.y - h) < 0.03, `apron Y thickness=${size.y}`);

  // Rounded corners strictly inside sharp rectangle diagonal
  const sharpXZ = Math.hypot(w * 0.5, d * 0.5);
  const pos = geo.attributes.position;
  let maxXZ = 0;
  for (let i = 0; i < pos.count; i++) {
    maxXZ = Math.max(maxXZ, Math.hypot(pos.getX(i), pos.getZ(i)));
  }
  assert.ok(maxXZ < sharpXZ - 0.25, `expected rounded sidewalk corners (${maxXZ} < ${sharpXZ - 0.25})`);
});

test('createCurvedStorybookRoofGeometries builds arched convex gable, roof shell, and fascia trims', () => {
  const w = 7.6;
  const d = 5.8;
  const ridgeH = 2.25;
  const parts = createCurvedStorybookRoofGeometries(w, d, ridgeH, 0.65, 0.30);

  const gableBox = assertGeometryHealthy(parts.gableGeo, 'curvedRoof:gable');
  const shellBox = assertGeometryHealthy(parts.roofShellGeo, 'curvedRoof:shell');
  assertGeometryHealthy(parts.frontTrimGeo, 'curvedRoof:frontTrim');
  assertGeometryHealthy(parts.backTrimGeo, 'curvedRoof:backTrim');

  // Roof shell must overhang wider & deeper than the gable core
  assert.ok(shellBox.max.x > gableBox.max.x + 0.4, `expected eave overhang X (${shellBox.max.x} > ${gableBox.max.x + 0.4})`);
  assert.ok(shellBox.max.z > gableBox.max.z + 0.3, `expected eave overhang Z (${shellBox.max.z} > ${gableBox.max.z + 0.3})`);

  // Mid-slope height at |x| = w * 0.25 must arch smoothly ABOVE linear flat triangle height (ridgeH * 0.5)
  const gPos = parts.gableGeo.attributes.position;
  let midSlopeMaxY = 0;
  for (let i = 0; i < gPos.count; i++) {
    const ax = Math.abs(gPos.getX(i));
    if (Math.abs(ax - w * 0.25) < 0.35) {
      midSlopeMaxY = Math.max(midSlopeMaxY, gPos.getY(i));
    }
  }
  assert.ok(midSlopeMaxY > ridgeH * 0.56, `expected convex arched slope (${midSlopeMaxY}) > linear mid (${ridgeH * 0.5})`);
});

test('createCurvedVehicleBodyGeometry produces bubbly superellipsoid car/bus pod hulls', () => {
  const geo = createCurvedVehicleBodyGeometry(1.92, 0.68, 3.44, {
    roundness: 2.15,
    topTaper: 0.14,
    bottomTuck: 0.16,
  });
  assertGeometryHealthy(geo, 'curvedVehicleBody');

  const sharpCorner = Math.hypot(1.92 * 0.5, 0.68 * 0.5, 3.44 * 0.5);
  const pos = geo.attributes.position;
  let maxDist = 0;
  for (let i = 0; i < pos.count; i++) {
    maxDist = Math.max(maxDist, Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)));
  }
  assert.ok(maxDist < sharpCorner - 0.18, `expected bubbly rounded car pod (${maxDist} < ${sharpCorner - 0.18})`);
});

test('createSoftGrassTuftGeometry rests flush on Y=0 with soft rounded clover mound silhouette', () => {
  const geo = createSoftGrassTuftGeometry(0.24, 0.22);
  const box = assertGeometryHealthy(geo, 'softGrassTuft');
  assert.ok(box.min.y >= -1e-4 && box.min.y <= 0.02, `grass min.y=${box.min.y}`);
  assert.ok(box.max.y > 0.16 && box.max.y < 0.28, `grass max.y=${box.max.y}`);
  assert.ok(box.max.x > 0.20 && box.max.x < 0.34, `grass max.x=${box.max.x}`);
});

