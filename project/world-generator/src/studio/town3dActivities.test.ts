import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialPoliceCarState,
  DINO_PLAYGROUND_ATTRACTIONS,
  evaluateDinoPlayPose,
  findNearbyDinoAttraction,
  findSafeVehicleAlightPos,
  isInsideDinoPlayground,
  resolvePoliceCarDriveStep,
  rotateCameraHorizontalAroundTarget,
  TOWN3D_DINO_PLAYGROUND_ZONE,
  TOWN3D_POLICE_CAR_PARK_SPOT,
} from './town3dActivities';
import {Town3DAudioEngine} from './town3dAudio';
import {
  getTownColliders,
  TOWN3D_LANDMARKS,
  TOWN3D_WORLD_RADIUS,
} from './town3dLayout';
import {
  doesBoxOverlapTownRoad,
  TOWN3D_ROAD_SEGMENTS,
} from './town3dRoadNetwork';
import {buildFull3DTownWorld, TOWN3D_TREE_PLACEMENTS} from './full3dTownWorld';

test('Police car driving accelerates, steers smoothly, spins wheels, blocks walls, and dismounts safely', () => {
  const colliders = getTownColliders(TOWN3D_LANDMARKS);
  let state = createInitialPoliceCarState();
  assert.equal(state.x, TOWN3D_POLICE_CAR_PARK_SPOT.x);
  assert.equal(state.z, TOWN3D_POLICE_CAR_PARK_SPOT.z);
  assert.equal(state.isDriving, false);

  // Accelerate straight forward (yaw = -PI/2 -> heading -X down Northern Ave!)
  const startX = state.x;
  for (let i = 0; i < 30; i++) {
    state = resolvePoliceCarDriveStep(state, {throttle: 1, steer: 0}, 1 / 30, colliders);
  }
  assert.ok(state.x < startX - 5, 'Driving forward from park spot should move west down Northern Ave');
  assert.equal(state.isDriving, true);
  assert.ok(state.speed > 5, 'Car should reach cruising speed');
  assert.ok(state.wheelSpin > 10, 'Car wheels should rotate proportionally to distance');

  // Steer left while driving
  const yawBeforeTurn = state.yaw;
  for (let i = 0; i < 20; i++) {
    state = resolvePoliceCarDriveStep(state, {throttle: 1, steer: 1}, 1 / 30, colliders);
  }
  assert.ok(state.yaw > yawBeforeTurn + 0.3, 'Steering left should increase yaw');
  assert.ok(state.steerAngle > 0.25, 'Front wheels should visibly angle left');

  // Safe dismount beside the cruiser must stay outside all building colliders and inside island
  const alight = findSafeVehicleAlightPos(state.x, state.z, state.yaw, 2.3, colliders);
  assert.ok(Math.hypot(alight.x, alight.z) < TOWN3D_WORLD_RADIUS);
  for (const box of colliders) {
    const inside =
      alight.x > box.minX + 0.2 &&
      alight.x < box.maxX - 0.2 &&
      alight.z > box.minZ + 0.2 &&
      alight.z < box.maxZ - 0.2;
    assert.equal(inside, false, `Alight pos must not clip inside collider ${box.id}`);
  }
});

test('Walkable 3D Dino Playground courtyard is completely free of roads, buildings, and overlapping trees', () => {
  const colliders = getTownColliders(TOWN3D_LANDMARKS);
  const pg = TOWN3D_DINO_PLAYGROUND_ZONE;
  const minX = pg.x - pg.width * 0.5;
  const maxX = pg.x + pg.width * 0.5;
  const minZ = pg.z - pg.depth * 0.5;
  const maxZ = pg.z + pg.depth * 0.5;

  // Must not overlap any paved road segment
  assert.equal(
    doesBoxOverlapTownRoad({minX, maxX, minZ, maxZ}, 0.25, TOWN3D_ROAD_SEGMENTS),
    false,
    'Dino Playground courtyard must sit clear of paved roads',
  );

  // Must stay inside playable island radius
  const corners = [
    [minX, minZ],
    [maxX, minZ],
    [minX, maxZ],
    [maxX, maxZ],
  ];
  for (const [cx, cz] of corners) {
    assert.ok(
      Math.hypot(cx, cz) < TOWN3D_WORLD_RADIUS,
      `Playground corner (${cx}, ${cz}) must remain inside island radius`,
    );
  }

  // Must not overlap any solid town building collider (so players can walk freely inside!)
  for (const box of colliders) {
    const overlap = maxX > box.minX && minX < box.maxX && maxZ > box.minZ && minZ < box.maxZ;
    assert.equal(
      overlap,
      false,
      `Dino Playground courtyard must not be blocked by collider ${box.id}`,
    );
  }

  // Must have zero trees inside the courtyard footprint
  for (const t of TOWN3D_TREE_PLACEMENTS) {
    const inside = t.x > minX + 0.2 && t.x < maxX - 0.2 && t.z > minZ + 0.2 && t.z < maxZ - 0.2;
    assert.equal(
      inside,
      false,
      `Tree at (${t.x}, ${t.z}) must not clip inside Dino Playground courtyard`,
    );
  }

  assert.equal(isInsideDinoPlayground(pg.spawnX, pg.spawnZ), true);
  assert.equal(DINO_PLAYGROUND_ATTRACTIONS.length, 4);
});

test('All 4 Dino Playground attractions detect proximity and evaluate bounded smooth animation poses', () => {
  for (const attr of DINO_PLAYGROUND_ATTRACTIONS) {
    const hit = findNearbyDinoAttraction(attr.x + 0.5, attr.z + 0.5);
    assert.ok(hit, `Proximity detection should find ${attr.id}`);
    assert.equal(hit.attraction.id, attr.id);

    let minY = Infinity;
    let maxY = -Infinity;
    for (let t = 0; t <= 4.5; t += 0.25) {
      const pose = evaluateDinoPlayPose(attr.id, t);
      assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y) && Number.isFinite(pose.z));
      assert.ok(pose.y >= 0.05 && pose.y <= 3.2, `${attr.id} y=${pose.y} stays in valid range`);
      assert.ok(pose.scaleY >= 0.7 && pose.scaleY <= 1.35, `${attr.id} scaleY stays natural`);
      minY = Math.min(minY, pose.y);
      maxY = Math.max(maxY, pose.y);
    }
    assert.ok(maxY > minY + 0.05, `${attr.id} should animate visibly over time`);
  }
});

test('Town3DAudioEngine safely handles siren, bus ambience, horns, and dino SFX in headless Node', () => {
  const audio = new Town3DAudioEngine();
  assert.equal(audio.isPoliceSirenPlaying(), false);
  audio.startPoliceSiren();
  assert.equal(audio.isPoliceSirenPlaying(), true);
  audio.playPoliceHorn();
  audio.stopPoliceSiren();
  assert.equal(audio.isPoliceSirenPlaying(), false);
  audio.startBusAmbience();
  audio.playBusDoorChime();
  audio.playBusHorn();
  audio.stopBusAmbience();
  for (const attr of DINO_PLAYGROUND_ATTRACTIONS) {
    audio.playDinoPlaygroundSfx(attr.id);
  }
  audio.dispose();
  assert.equal(audio.isPoliceSirenPlaying(), false);
});

test('Full3DTownWorld mounts playerPoliceCar, dinoPlaygroundGroup, and live getBusWorldPose cleanly', () => {
  const world = buildFull3DTownWorld(0, 1);
  assert.ok(world.playerPoliceCar, 'playerPoliceCar must be mounted');
  assert.ok(world.dinoPlaygroundGroup, 'dinoPlaygroundGroup must be mounted');
  assert.ok(world.playerPoliceCar.children.length >= 4, 'Police car must be a composite multi-part group');
  assert.ok(
    world.dinoPlaygroundGroup.children.length >= 8,
    'Dino Playground must contain courtyard pad, arch, and all 4 composite attractions',
  );

  const bus0 = world.getBusWorldPose();
  assert.ok(Number.isFinite(bus0.x) && Number.isFinite(bus0.z));
  world.updateAnimation(0.5, 10);
  const bus10 = world.getBusWorldPose();
  assert.notEqual(bus0.x, bus10.x, 'Live bus pose should advance as world animates');

  // Verify updaters execute cleanly with zero throws
  const carState = createInitialPoliceCarState();
  world.updatePlayerPoliceCar(carState, true, 1.2);
  world.updateDinoPlayground('dino_swing', 0.4, 1.2);
  world.dispose();
});

test('rotateCameraHorizontalAroundTarget smoothly turns camera POV right (D) and left (A) while preserving orbit distance', () => {
  const targetX = 12;
  const targetZ = -8;
  const startCamX = 12;
  const startCamZ = 2; // 10 units south of target -> looking north (-Z)
  const startDist = Math.hypot(startCamX - targetX, startCamZ - targetZ);

  // Zero input or dt=0 must keep camera identical
  const idle = rotateCameraHorizontalAroundTarget(startCamX, startCamZ, targetX, targetZ, 0, 0.25);
  assert.ok(Math.abs(idle.camX - startCamX) < 1e-6);
  assert.ok(Math.abs(idle.camZ - startCamZ) < 1e-6);
  assert.ok(Math.abs(idle.forwardX) < 1e-6);
  assert.ok(Math.abs(idle.forwardZ - -1) < 1e-6);

  // Pressing D (turnStrafe = +1) for 0.4s across 12 frames turns POV clockwise toward +X (right)
  let camX = startCamX;
  let camZ = startCamZ;
  let turnedRight = idle;
  for (let i = 0; i < 12; i++) {
    turnedRight = rotateCameraHorizontalAroundTarget(
      camX,
      camZ,
      targetX,
      targetZ,
      1,
      1 / 30,
      2.0,
    );
    camX = turnedRight.camX;
    camZ = turnedRight.camZ;
  }
  const rightDist = Math.hypot(turnedRight.camX - targetX, turnedRight.camZ - targetZ);
  assert.ok(Math.abs(rightDist - startDist) < 1e-6, 'Horizontal orbit distance must stay constant');
  assert.ok(turnedRight.forwardX > 0.65, 'Pressing D must turn forward POV toward +X (right)');
  assert.ok(turnedRight.camX < startCamX, 'Camera swings to -X behind character when looking right');
  assert.ok(
    Math.abs(turnedRight.headingYaw - Math.atan2(turnedRight.forwardX, turnedRight.forwardZ)) < 1e-6,
  );

  // Pressing A (turnStrafe = -1) from start for 0.4s turns POV counter-clockwise toward -X (left)
  let leftCamX = startCamX;
  let leftCamZ = startCamZ;
  let turnedLeft = idle;
  for (let i = 0; i < 12; i++) {
    turnedLeft = rotateCameraHorizontalAroundTarget(
      leftCamX,
      leftCamZ,
      targetX,
      targetZ,
      -1,
      1 / 30,
      2.0,
    );
    leftCamX = turnedLeft.camX;
    leftCamZ = turnedLeft.camZ;
  }
  const leftDist = Math.hypot(turnedLeft.camX - targetX, turnedLeft.camZ - targetZ);
  assert.ok(Math.abs(leftDist - startDist) < 1e-6, 'Horizontal orbit distance must stay constant');
  assert.ok(turnedLeft.forwardX < -0.65, 'Pressing A must turn forward POV toward -X (left)');
  assert.ok(turnedLeft.camX > startCamX, 'Camera swings to +X behind character when looking left');

  // Symmetric turn back left from turnedRight returns to initial orientation
  let backX = turnedRight.camX;
  let backZ = turnedRight.camZ;
  for (let i = 0; i < 12; i++) {
    const step = rotateCameraHorizontalAroundTarget(backX, backZ, targetX, targetZ, -1, 1 / 30, 2.0);
    backX = step.camX;
    backZ = step.camZ;
  }
  assert.ok(Math.abs(backX - startCamX) < 1e-5);
  assert.ok(Math.abs(backZ - startCamZ) < 1e-5);
});

