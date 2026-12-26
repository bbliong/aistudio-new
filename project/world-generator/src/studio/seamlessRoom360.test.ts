import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOM_PLATES, RoomPlateId} from './catalog';
import {
  computeAspectLockedWallPlacement,
  computeExposureHarmonizeGain,
  computePanoramaCameraPosition,
  computeSeamless360RoomGeometry,
  detectFlatBackWallRect,
  detectPaintedGroundHorizonV,
  findCleanWallColumnX,
  getOutdoorCylinderRotationYForFront,
  getPanoramaAzimuthForPov,
  getSeamless360WallSources,
  harmonizeOutdoorHorizonV,
  hasDedicatedSeamless360Walls,
  inferPovFromPanoramaAzimuth,
  isFullSeamlessElevationRoom,
  isSlicedWallpaperSheetRoom,
  normalizeAngleRad,
  normalizeFlatElevationWhiteFloorCutout,
  sampleUpperWallRgb,
  sanitizeEdgeColumnProfile,
  SEAMLESS_WALL_ORDER,
  shortestAngleDeltaRad,
} from './seamlessRoom360';
import {RoomPovId} from './roomPovs';

test('flagship and newly illustrated 360° rooms have dedicated raster wall art with valid crops on disk', () => {
  const dedicatedIds: RoomPlateId[] = [
    'living_stairs',
    'living_sofa',
    'school_classroom',
    'hospital_room',
    'kitchen_sunny',
    'fire_station',
    'police_station',
    'bedroom_cozy',
    'naoki_bedroom',
    'bathroom_pastel',
    'supermarket_mart',
    'gym_pastel',
    'house_treehouse',
    'candy_bakery',
    'playroom_toys',
    'pet_shop',
    'amusement_park',
    'space_planetarium',
    'art_atelier',
  ];

  for (const roomId of dedicatedIds) {
    assert.equal(hasDedicatedSeamless360Walls(roomId), true, `${roomId} should be dedicated`);
    const walls = getSeamless360WallSources(roomId);
    for (const wallId of SEAMLESS_WALL_ORDER) {
      const src = walls[wallId];
      assert.equal(src.isDedicatedElevation, true);
      assert.ok(src.url.endsWith('.jpg'), `${roomId}.${wallId} should be raster jpg`);
      assert.ok(src.crop.u0 >= 0 && src.crop.u1 <= 1 && src.crop.u1 > src.crop.u0 + 0.15);
      assert.ok(src.crop.v0 >= 0 && src.crop.v1 <= 1 && src.crop.v1 > src.crop.v0 + 0.45);
      const diskPath = path.join(process.cwd(), src.url.replace(/^\//, ''));
      assert.equal(fs.existsSync(diskPath), true, `Missing wall asset on disk: ${src.url}`);
    }
  }
});

test('all 48 rooms resolve 4 non-SVG raster walls in Ruang 360° mode (zero plain SVG walls)', () => {
  assert.equal(ROOM_PLATES.length, 48);
  for (const plate of ROOM_PLATES) {
    const walls = getSeamless360WallSources(plate.id);
    for (const wallId of SEAMLESS_WALL_ORDER) {
      const src = walls[wallId];
      assert.ok(src.url.length > 0, `${plate.id}.${wallId} url should be non-empty`);
      assert.equal(
        src.url.endsWith('.svg'),
        false,
        `${plate.id}.${wallId} should never use a plain SVG placeholder in Ruang 360°`,
      );
      assert.ok(src.crop.u1 > src.crop.u0 && src.crop.v1 > src.crop.v0);
    }
  }
});

test('closed interior 360° room geometry keeps camera strictly inside the 4 walls and outdoor cylinder flush on floor', () => {
  const geom = computeSeamless360RoomGeometry(-0.85);
  assert.ok(geom.maxDistance < geom.halfW, 'max orbit distance must stay inside ±halfW');
  assert.ok(geom.maxDistance < geom.halfD, 'max orbit distance must stay inside ±halfD');
  assert.ok(geom.defaultRadius >= geom.minDistance && geom.defaultRadius <= geom.maxDistance);
  assert.ok(geom.cameraY > geom.floorY + 1.0 && geom.cameraY < geom.ceilingY - 1.0);
  // Bottom of outdoor cylinder sits flush at floorY (within 0.1m)
  const outdoorBottomY = geom.outdoorCenterY - geom.outdoorHeight * 0.5;
  assert.ok(Math.abs(outdoorBottomY - geom.floorY) <= 0.1);
});

test('outdoor inward-flipped cylinder aligns all 4 quadrants to exact cardinal directions without horizontal mirroring', () => {
  const rotY = getOutdoorCylinderRotationYForFront();
  // With CylinderGeometry.scale(-1, 1, 1), point at UV u has theta = 2*PI*u,
  // local (-sin(theta), cos(theta)), rotated by rotY -> (-sin(theta - rotY), cos(theta - rotY))
  const worldDirAtU = (u: number): [number, number] => {
    const theta = u * Math.PI * 2;
    return [-Math.sin(theta - rotY), Math.cos(theta - rotY)];
  };

  // Quadrant 0 center (u=0.125, front) -> North (0, -1)
  const [nx, nz] = worldDirAtU(0.125);
  assert.ok(Math.abs(nx) < 1e-6 && Math.abs(nz - -1) < 1e-6);

  // Quadrant 1 center (u=0.375, side) -> East (+1, 0)
  const [ex, ez] = worldDirAtU(0.375);
  assert.ok(Math.abs(ex - 1) < 1e-6 && Math.abs(ez) < 1e-6);

  // Quadrant 2 center (u=0.625, reverse) -> South (0, +1)
  const [sx, sz] = worldDirAtU(0.625);
  assert.ok(Math.abs(sx) < 1e-6 && Math.abs(sz - 1) < 1e-6);

  // Quadrant 3 center (u=0.875, corner) -> West (-1, 0)
  const [wx, wz] = worldDirAtU(0.875);
  assert.ok(Math.abs(wx - -1) < 1e-6 && Math.abs(wz) < 1e-6);

  // Increasing u slightly from 0.125 moves right (+X) when facing North (-Z) -> text reads left-to-right!
  const [rightX] = worldDirAtU(0.14);
  assert.ok(rightX > 0, 'increasing u must move rightward so signs never render mirrored');
});

test('detectPaintedGroundHorizonV accurately locates floor/sidewalk boundary on synthetic room plates', () => {
  const w = 160;
  const h = 90;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const boundaryRow = Math.round(h * 0.72); // 65

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (y < boundaryRow) {
        // Textured pastel wall above boundary
        const stripe = x % 12 < 6 ? 250 : 220;
        rgba[idx] = stripe;
        rgba[idx + 1] = 236;
        rgba[idx + 2] = 210;
      } else {
        // Smooth warm wood/asphalt ground below boundary
        rgba[idx] = 180;
        rgba[idx + 1] = 148;
        rgba[idx + 2] = 112;
      }
      rgba[idx + 3] = 255;
    }
  }

  const detectedIndoor = detectPaintedGroundHorizonV(rgba, w, h, false, 0.76);
  assert.ok(
    Math.abs(detectedIndoor - 0.72) <= 0.04,
    `expected horizon near 0.72, got ${detectedIndoor}`,
  );

  const detectedOutdoor = detectPaintedGroundHorizonV(rgba, w, h, true, 0.74);
  assert.ok(
    Math.abs(detectedOutdoor - 0.72) <= 0.04,
    `expected outdoor horizon near 0.72, got ${detectedOutdoor}`,
  );
});

test('computeExposureHarmonizeGain gently normalizes brightness within safe bounds', () => {
  assert.equal(computeExposureHarmonizeGain(200, 200), 1);
  const brighten = computeExposureHarmonizeGain(220, 180);
  assert.ok(brighten > 1.05 && brighten <= 1.14);
  const darken = computeExposureHarmonizeGain(160, 240);
  assert.ok(darken >= 0.88 && darken < 0.95);
});

test('POV azimuth mapping round-trips cleanly across all 4 walls and wraps shortest arcs', () => {
  const povs: RoomPovId[] = ['front', 'side', 'reverse', 'corner'];
  for (const pov of povs) {
    const az = getPanoramaAzimuthForPov(pov);
    assert.equal(inferPovFromPanoramaAzimuth(az), pov);
  }
  const delta = shortestAngleDeltaRad(Math.PI * 0.9, -Math.PI * 0.9);
  assert.ok(Math.abs(delta - Math.PI * 0.2) < 1e-6);
  assert.ok(Math.abs(normalizeAngleRad(Math.PI * 3) - Math.PI) < 1e-6);
});

test('computePanoramaCameraPosition places camera on exact circular orbit facing each wall', () => {
  const [fx, fy, fz] = computePanoramaCameraPosition(getPanoramaAzimuthForPov('front'), 3.85, 1.0);
  assert.ok(Math.abs(fx) < 1e-6 && Math.abs(fz - 3.85) < 1e-6 && fy === 1.0);

  const [sx, , sz] = computePanoramaCameraPosition(getPanoramaAzimuthForPov('side'), 3.85, 1.0);
  assert.ok(Math.abs(sx - -3.85) < 1e-6 && Math.abs(sz) < 1e-6);
});

test('computeAspectLockedWallPlacement preserves exact 1:1 physical aspect ratio across portrait, square, wide, and outdoor surfaces', () => {
  const geom = computeSeamless360RoomGeometry(0);
  const indoorAspect = geom.width / geom.height; // 1.846
  const outdoorQuadAspect = ((2 * Math.PI * geom.outdoorRadius) / 4) / geom.outdoorHeight; // 2.223

  const testCases: Array<{
    label: string;
    srcW: number;
    srcH: number;
    canvasW: number;
    canvasH: number;
    physicalAspect: number;
  }> = [
    {label: 'candy_bakery portrait slice on indoor wall', srcW: 366, srcH: 512, canvasW: 1024, canvasH: 554, physicalAspect: indoorAspect},
    {label: 'bedroom_cozy half-sheet on indoor wall', srcW: 556, srcH: 644, canvasW: 1024, canvasH: 554, physicalAspect: indoorAspect},
    {label: 'kitchen_sunny wide crop on indoor wall', srcW: 1156, srcH: 507, canvasW: 1024, canvasH: 554, physicalAspect: indoorAspect},
    {label: 'amusement_park full carnival on outdoor cylinder', srcW: 1376, srcH: 618, canvasW: 640, canvasH: 576, physicalAspect: outdoorQuadAspect},
    {label: 'amusement_park half panel on outdoor cylinder', srcW: 592, srcH: 618, canvasW: 640, canvasH: 576, physicalAspect: outdoorQuadAspect},
  ];

  for (const tc of testCases) {
    const p = computeAspectLockedWallPlacement(
      tc.srcW,
      tc.srcH,
      tc.canvasW,
      tc.canvasH,
      tc.physicalAspect,
      {marginLeftPx: 44, marginRightPx: 44, marginTopPx: 20, marginBottomPx: 20, maxHeightRatio: 0.9},
    );
    assert.ok(
      Math.abs(p.aspectDistortion - 1) < 1e-6,
      `${tc.label} must have 1.000 aspectDistortion, got ${p.aspectDistortion}`,
    );
    assert.ok(p.dx >= 43.99 && p.dx + p.dw <= tc.canvasW - 43.99, `${tc.label} stayed inside margins`);
    assert.ok(p.dy >= 19.99 && p.dy + p.dh <= tc.canvasH - 19.99, `${tc.label} stayed inside vertical bounds`);
  }
});

test('sampleUpperWallRgb extracts dominant median wall color without outlier corruption', () => {
  const w = 80;
  const h = 45;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      // Sage green kitchen wall (210, 226, 194) with a few dark outlier pixels
      const isOutlier = x % 17 === 0 && y % 9 === 0;
      rgba[idx] = isOutlier ? 20 : 210;
      rgba[idx + 1] = isOutlier ? 15 : 226;
      rgba[idx + 2] = isOutlier ? 10 : 194;
      rgba[idx + 3] = 255;
    }
  }
  const rgb = sampleUpperWallRgb(rgba, w, h);
  assert.deepEqual(rgb, {r: 210, g: 226, b: 194});
});

test('detectFlatBackWallRect isolates flat central back wall inside vertical corner lines and flags diagonal 3/4 perspective shots', () => {
  const w = 160;
  const h = 90;
  const flatRgba = new Uint8ClampedArray(w * h * 4);
  const leftCornerX = Math.round(0.18 * w); // 29
  const rightCornerX = Math.round(0.82 * w); // 131
  const ceilY = Math.round(0.08 * h); // 7
  const floorY = Math.round(0.70 * h); // 63

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let r = 236;
      let g = 232;
      let b = 200;
      if (y < ceilY) {
        r = 252;
        g = 248;
        b = 235;
      } else if (y >= floorY) {
        r = 188;
        g = 142;
        b = 98;
      }
      // Crisp dark storybook ceiling line & vertical room corner creases
      if (y === ceilY && x >= leftCornerX && x <= rightCornerX) {
        r = 120;
        g = 90;
        b = 70;
      }
      if ((x === leftCornerX || x === rightCornerX) && y >= ceilY && y <= floorY) {
        r = 115;
        g = 86;
        b = 64;
      }
      flatRgba[idx] = r;
      flatRgba[idx + 1] = g;
      flatRgba[idx + 2] = b;
      flatRgba[idx + 3] = 255;
    }
  }

  const rect = detectFlatBackWallRect(flatRgba, w, h, 1.92);
  assert.equal(rect.isDiagonal, false, 'flat 1-point room must not be flagged diagonal');
  assert.ok(rect.u0 >= 0.16 && rect.u0 <= 0.21, `expected u0 near 0.185, got ${rect.u0}`);
  assert.ok(rect.u1 >= 0.79 && rect.u1 <= 0.84, `expected u1 near 0.815, got ${rect.u1}`);
  assert.ok(rect.v0 >= 0.05 && rect.v0 <= 0.12, `expected v0 near 0.08 without top-clipping, got ${rect.v0}`);
  assert.ok(rect.v1 >= 0.66 && rect.v1 <= 0.74, `expected v1 near 0.70, got ${rect.v1}`);
  const aspect = ((rect.u1 - rect.u0) * (w / h)) / (rect.v1 - rect.v0);
  assert.ok(aspect >= 1.55 && aspect <= 1.92 * 1.15, `aspect must stay well-proportioned without clipping, got ${aspect}`);

  // Synthetic 3/4 diagonal corridor shot: floor slopes sharply from v=0.83 on left to v=0.64 on right
  const diagRgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const slopeFloorY = Math.round((0.83 - (x / w) * 0.22) * h);
      const isFloor = y >= slopeFloorY;
      diagRgba[idx] = isFloor ? 185 : 220;
      diagRgba[idx + 1] = isFloor ? 140 : 235;
      diagRgba[idx + 2] = isFloor ? 95 : 210;
      diagRgba[idx + 3] = 255;
    }
  }
  const diagRect = detectFlatBackWallRect(diagRgba, w, h, 1.92);
  assert.equal(diagRect.isDiagonal, true, 'sharply sloped corridor floor must be flagged diagonal');

  // Synthetic 2-point V-corner shot (like living_sofa_pov_corner / police_station_pov_corner):
  // Floor peaks near center (v=0.63) and drops equally on left & right (v=0.77) -> MUST flag isDiagonal!
  const vCornerRgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const distFromMid = Math.abs(x / w - 0.5) * 2; // 0 at center, 1 at outer edges
      const vFloor = 0.62 + distFromMid * 0.16; // 0.62 in center, 0.78 at edges
      const isFloor = y >= Math.round(vFloor * h);
      vCornerRgba[idx] = isFloor ? 190 : 244;
      vCornerRgba[idx + 1] = isFloor ? 148 : 226;
      vCornerRgba[idx + 2] = isFloor ? 102 : 196;
      vCornerRgba[idx + 3] = 255;
    }
  }
  const vCornerRect = detectFlatBackWallRect(vCornerRgba, w, h, 1.92);
  assert.equal(vCornerRect.isDiagonal, true, '2-point V-corner shot must be flagged diagonal');

  // Synthetic center vertical corner crease separating two distinct wall colors (blue left vs cream right)
  const splitCornerRgba = new Uint8ClampedArray(w * h * 4);
  const splitX = Math.round(w * 0.52);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isFloor = y >= floorY;
      if (isFloor) {
        splitCornerRgba[idx] = 192;
        splitCornerRgba[idx + 1] = 148;
        splitCornerRgba[idx + 2] = 100;
      } else if (x === splitX) {
        splitCornerRgba[idx] = 110;
        splitCornerRgba[idx + 1] = 88;
        splitCornerRgba[idx + 2] = 72;
      } else if (x < splitX) {
        splitCornerRgba[idx] = 180;
        splitCornerRgba[idx + 1] = 222;
        splitCornerRgba[idx + 2] = 240;
      } else {
        splitCornerRgba[idx] = 248;
        splitCornerRgba[idx + 1] = 236;
        splitCornerRgba[idx + 2] = 212;
      }
      splitCornerRgba[idx + 3] = 255;
    }
  }
  const splitRect = detectFlatBackWallRect(splitCornerRgba, w, h, 1.92);
  assert.equal(splitRect.isDiagonal, true, 'interior center corner separating two wall colors must be flagged diagonal');
});

test('findCleanWallColumnX steps off high-contrast sliced window/shelf pixels onto clean blank wall', () => {
  const w = 160;
  const h = 90;
  const rgba = new Uint8ClampedArray(w * h * 4);
  // Fill uniform pastel peach wall (248, 232, 206)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = 248;
      rgba[idx + 1] = 232;
      rgba[idx + 2] = 206;
      rgba[idx + 3] = 255;
    }
  }
  // Paint a busy window/bookshelf crossing x = 24..28 (high vertical & horizontal contrast)
  for (let y = 12; y < 56; y++) {
    for (let x = 22; x <= 28; x++) {
      const idx = (y * w + x) * 4;
      const stripe = y % 4 < 2;
      rgba[idx] = stripe ? 120 : 210;
      rgba[idx + 1] = stripe ? 90 : 240;
      rgba[idx + 2] = stripe ? 64 : 255;
    }
  }
  // Starting at x=25 (inside the busy window/shelf), clean column detector must step to >= 30 (blank wall!)
  const chosenX = findCleanWallColumnX(rgba, w, h, 25, 34, 10, 60, 25);
  assert.ok(chosenX >= 30, `expected clean blank wall column >= 30, got ${chosenX}`);
});

test('sanitizeEdgeColumnProfile strips green foliage/window outliers from upper wall while preserving wainscoting', () => {
  const h = 100;
  const profile = new Uint8Array(h * 3);
  const cleanWood = {r: 232, g: 196, b: 148};

  for (let y = 0; y < h; y++) {
    const i = y * 3;
    if (y >= 20 && y <= 45) {
      // Bright green jungle foliage/window touching crop edge -> MUST be sanitized!
      profile[i] = 88;
      profile[i + 1] = 182;
      profile[i + 2] = 92;
    } else if (y < 66) {
      // Clean warm wood upper wall
      profile[i] = cleanWood.r;
      profile[i + 1] = cleanWood.g;
      profile[i + 2] = cleanWood.b;
    } else {
      // Lower cream wainscoting
      profile[i] = 246;
      profile[i + 1] = 238;
      profile[i + 2] = 216;
    }
  }

  const sanitized = sanitizeEdgeColumnProfile(profile, h, cleanWood);
  // Green window streak rows (y = 30) must be replaced with clean wall paint
  assert.equal(sanitized[30 * 3], cleanWood.r);
  assert.equal(sanitized[30 * 3 + 1], cleanWood.g);
  assert.equal(sanitized[30 * 3 + 2], cleanWood.b);
  // Clean wainscoting rows (y = 80) must remain intact
  assert.equal(sanitized[80 * 3], 246);
  assert.equal(sanitized[80 * 3 + 1], 238);
  assert.equal(sanitized[80 * 3 + 2], 216);
});

test('harmonizeOutdoorHorizonV clamps adjacent quadrant ground horizons tightly around panel 0', () => {
  assert.ok(Math.abs(harmonizeOutdoorHorizonV(0.74, 0.85, 0.03) - 0.77) < 1e-6);
  assert.ok(Math.abs(harmonizeOutdoorHorizonV(0.74, 0.61, 0.03) - 0.71) < 1e-6);
  assert.ok(Math.abs(harmonizeOutdoorHorizonV(0.74, 0.75, 0.03) - 0.75) < 1e-6);
});

test('naoki_bedroom uses 4 dedicated flat 2D orthographic elevations in Ruang 360° with zero painted floor', () => {
  assert.equal(hasDedicatedSeamless360Walls('naoki_bedroom'), true);
  assert.equal(isFullSeamlessElevationRoom('naoki_bedroom'), true);
  assert.equal(isSlicedWallpaperSheetRoom('naoki_bedroom'), false);
  const walls = getSeamless360WallSources('naoki_bedroom');
  assert.equal(walls.north.url, '/src/assets/images/pano_naoki_north_1797845588083.jpg');
  assert.equal(walls.east.url, '/src/assets/images/pano_naoki_east_1797845593064.jpg');
  assert.equal(walls.south.url, '/src/assets/images/pano_naoki_south_1797845591356.jpg');
  assert.equal(walls.west.url, '/src/assets/images/pano_naoki_west_1797845593042.jpg');
  assert.equal(walls.north.autoDetectFloorLine, false);
  assert.ok(walls.east.whiteCutoutCleanup?.elevatedBaseboardV);
  assert.ok(walls.south.whiteCutoutCleanup?.elevatedBaseboardV);
});

test('normalizeFlatElevationWhiteFloorCutout fills outer white paper margin behind furniture without touching enclosed white highlights', () => {
  const w = 40;
  const h = 40;
  const rgba = new Uint8ClampedArray(w * h * 4);
  // Warm buttercream wall (251, 240, 209) above y=32, pure white floor margin y>=32
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const isMargin = y >= 32;
      rgba[o] = isMargin ? 255 : 251;
      rgba[o + 1] = isMargin ? 255 : 240;
      rgba[o + 2] = isMargin ? 255 : 209;
      rgba[o + 3] = 255;
    }
  }
  // Draw a brown-outlined foreground stool (x=15..25, y=30..39) with an enclosed pure-white shine inside (x=18..22, y=33..36)
  for (let y = 30; y < h; y++) {
    for (let x = 15; x <= 25; x++) {
      const o = (y * w + x) * 4;
      const isBorder = x === 15 || x === 25 || y === 30 || y === 39;
      const isInnerHighlight = x >= 18 && x <= 22 && y >= 33 && y <= 36;
      if (isBorder) {
        rgba[o] = 120;
        rgba[o + 1] = 82;
        rgba[o + 2] = 54;
      } else if (isInnerHighlight) {
        rgba[o] = 255;
        rgba[o + 1] = 255;
        rgba[o + 2] = 255;
      } else {
        rgba[o] = 230;
        rgba[o + 1] = 170;
        rgba[o + 2] = 140;
      }
    }
  }

  normalizeFlatElevationWhiteFloorCutout(rgba, w, h, {
    wallRgb: {r: 251, g: 240, b: 209},
    baseboardRgb: {r: 252, g: 245, b: 228},
    outlineRgb: {r: 138, g: 92, b: 56},
    baseboardHeightPx: 4,
  });

  // Outer white margin above baseboard (x=5, y=33) must become buttercream wall
  const wallPx = (33 * w + 5) * 4;
  assert.deepEqual([rgba[wallPx], rgba[wallPx + 1], rgba[wallPx + 2]], [251, 240, 209]);
  // Outer white margin inside baseboard (x=5, y=38) must become cream baseboard
  const basePx = (38 * w + 5) * 4;
  assert.deepEqual([rgba[basePx], rgba[basePx + 1], rgba[basePx + 2]], [252, 245, 228]);
  // Enclosed pure-white highlight inside furniture outline (x=20, y=35) must stay pure white!
  const innerPx = (35 * w + 20) * 4;
  assert.deepEqual([rgba[innerPx], rgba[innerPx + 1], rgba[innerPx + 2]], [255, 255, 255]);

  // Verify elevated baseboard band erases open cream baseboard while preserving pink stool crossing it
  const rgba2 = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (y < 29) {
        rgba2[o] = 251; rgba2[o + 1] = 240; rgba2[o + 2] = 209;
      } else if (y === 29 || y === 32) {
        rgba2[o] = 148; rgba2[o + 1] = 112; rgba2[o + 2] = 84;
      } else if (y < 32) {
        rgba2[o] = 252; rgba2[o + 1] = 245; rgba2[o + 2] = 228;
      } else {
        rgba2[o] = 255; rgba2[o + 1] = 255; rgba2[o + 2] = 255;
      }
      rgba2[o + 3] = 255;
    }
  }
  // Pink stool seat top crossing y=29..32 at x=20..26 (with white margin right below at y=33..39)
  for (let y = 29; y <= 32; y++) {
    for (let x = 20; x <= 26; x++) {
      const o = (y * w + x) * 4;
      rgba2[o] = 240; rgba2[o + 1] = 165; rgba2[o + 2] = 175;
    }
  }
  normalizeFlatElevationWhiteFloorCutout(rgba2, w, h, {
    wallRgb: {r: 251, g: 240, b: 209},
    baseboardRgb: {r: 252, g: 245, b: 228},
    outlineRgb: {r: 138, g: 92, b: 56},
    baseboardHeightPx: 4,
    elevatedBaseboardBandPx: {topY: 29, bottomY: 32},
  });
  // Open-wall elevated baseboard line at (x=5, y=29) must be erased to buttercream wall
  const openLine = (29 * w + 5) * 4;
  assert.deepEqual([rgba2[openLine], rgba2[openLine + 1], rgba2[openLine + 2]], [251, 240, 209]);
  // Pink stool seat pixel at (x=23, y=30) must remain completely untouched!
  const stoolPx = (30 * w + 23) * 4;
  assert.deepEqual([rgba2[stoolPx], rgba2[stoolPx + 1], rgba2[stoolPx + 2]], [240, 165, 175]);
});



