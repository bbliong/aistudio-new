import * as THREE from 'three';
import type {Full3DRoomContext} from './full3dStorybookCore';
import type {TownArchBuilder} from './town3dArchitecture';
import type {LivingLifeMaterials} from './town3dLivingLife';
import {createCurvedVehicleBodyGeometry} from './bingOrganicGeometry';
import {
  DINO_PLAYGROUND_ATTRACTIONS,
  TOWN3D_DINO_PLAYGROUND_ZONE,
  TOWN3D_FIRE_TRUCK_PARK_SPOT,
  TOWN3D_POLICE_CAR_PARK_SPOT,
  type DinoAttractionId,
  type FireTruckState,
  type PoliceCarState,
} from './town3dActivities';

export interface TownExhibitionPropsHandle {
  group: THREE.Group;
  playerPoliceCar: THREE.Group;
  playerFireTruck: THREE.Group;
  dinoPlaygroundGroup: THREE.Group;
  walkablePlaySurfaces: THREE.Object3D[];
  updatePlayerPoliceCar: (
    state: PoliceCarState,
    sirenOn: boolean,
    elapsedSec: number,
  ) => void;
  updatePlayerFireTruck: (
    state: FireTruckState,
    sirenOn: boolean,
    elapsedSec: number,
  ) => void;
  updateDinoPlayground: (
    activeAttractionId: DinoAttractionId | null,
    activeRigPhase: number,
    elapsedSec: number,
  ) => void;
}

/**
 * Builds the 3D exhibition & play props for Kota Halo 3D:
 * 1) Drivable Bing-style Open-Top Police Cruiser ("POLISI HALO") with steering front wheels,
 *    cozy visible driver seat, steering wheel, and flashing red/blue roof dome beacons.
 * 2) Walkable 3D Playground Dino Courtyard beside Taman Dino Pelangi with 4 composite rounded
 *    interactive attractions: Perosotan Dino, Ayunan Pelangi, Dino Goyang, and Trampolin Awan.
 */
export function createTownExhibitionProps(
  ctx: Full3DRoomContext,
  arch: TownArchBuilder,
  mats: LivingLifeMaterials,
  ink: number,
): TownExhibitionPropsHandle {
  const {addBox, addRoundedBox, addCyl, addSphere, addCone, addTorus, trackGeo, trackMat} = ctx;

  const root = new THREE.Group();
  root.name = 'town3d_exhibition_props';

  const policeNavyMat = mats.makeCelMat(0x284e86, 0x1a335a);
  const policeStripeMat = mats.makeCelMat(0xffe162, 0xc7a330);
  const seatCushionMat = mats.makeCelMat(0xdc6848, 0xa2452b);
  const sirenRedOnMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xff3b3b}),
  );
  const sirenBlueOnMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0x3b9eff}),
  );
  const sirenIdleRedMat = mats.makeCelMat(0xb84848, 0x7b2d2d);
  const sirenIdleBlueMat = mats.makeCelMat(0x4475b5, 0x2b4d7c);
  const clearWindshieldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcff0ff,
      roughness: 0.14,
      metalness: 0.08,
      transparent: true,
      opacity: 0.45,
    }),
  );

  // ============================================================================
  // 1. PLAYER-DRIVABLE OPEN-TOP POLICE CRUISER ("POLISI HALO")
  // ============================================================================
  const playerPoliceCar = new THREE.Group();
  playerPoliceCar.name = 'town3d_player_police_car';
  playerPoliceCar.position.set(
    TOWN3D_POLICE_CAR_PARK_SPOT.x,
    0.05,
    TOWN3D_POLICE_CAR_PARK_SPOT.z,
  );
  playerPoliceCar.rotation.y = TOWN3D_POLICE_CAR_PARK_SPOT.yaw;
  root.add(playerPoliceCar);

  arch.addCastShadow(playerPoliceCar, 0.3, 0.2, 1.85, 2.55, 0.032, 0.72);

  const carBody = new THREE.Group();
  carBody.name = 'player_police_car_body';
  playerPoliceCar.add(carBody);

  // Rounded front hood & rear trunk sculpted separately so center cockpit is open & visible!
  const frontHoodGeo = trackGeo(
    createCurvedVehicleBodyGeometry(2.12, 0.74, 1.56, {
      roundness: 2.0,
      topTaper: 0.14,
      bottomTuck: 0.16,
    }),
  );
  const rearDeckGeo = trackGeo(
    createCurvedVehicleBodyGeometry(2.12, 0.78, 1.24, {
      roundness: 2.0,
      topTaper: 0.14,
      bottomTuck: 0.16,
    }),
  );
  const frontHood = new THREE.Mesh(frontHoodGeo, mats.creamMat);
  frontHood.position.set(0, 0.62, 1.24);
  frontHood.castShadow = true;
  carBody.add(frontHood);

  const rearDeck = new THREE.Mesh(rearDeckGeo, mats.creamMat);
  rearDeck.position.set(0, 0.64, -1.32);
  rearDeck.castShadow = true;
  carBody.add(rearDeck);

  // Lower chassis floor & sculpted navy-blue side doors cradling the open convertible cabin
  addRoundedBox(carBody, 2.06, 0.28, 3.66, 0.09, policeNavyMat, 0, 0.36, -0.02, ink);
  for (const sx of [-0.94, 0.94]) {
    addRoundedBox(carBody, 0.22, 0.56, 1.62, 0.08, policeNavyMat, sx, 0.68, -0.04, ink);
    addRoundedBox(carBody, 0.25, 0.14, 3.12, 0.06, policeStripeMat, sx * 1.02, 0.62, -0.02, null);
  }

  // Hood police star badge + "POLISI" front header plate
  addSphere(carBody, 0.18, mats.brassMat, 0, 0.98, 1.38, null, [1.1, 0.24, 1.1]);
  const policeSignMat = mats.createSignMat('POLISI', '#1f3e70', '#ffe478', '#74c0fc');
  addBox(carBody, 1.18, 0.26, 0.05, policeSignMat, 0, 0.78, 1.98, null);
  const rearPoliceSign = addBox(carBody, 1.18, 0.26, 0.05, policeSignMat, 0, 0.8, -1.94, null);
  rearPoliceSign.rotation.y = Math.PI;

  // Cozy driver interior: rounded dashboard, tilted steering wheel & cushioned seat
  addRoundedBox(carBody, 1.56, 0.32, 0.42, 0.08, mats.darkWoodMat, 0, 0.88, 0.58, ink);
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0, 1.06, 0.44);
  steeringWheel.rotation.x = 0.65;
  addTorus(steeringWheel, 0.22, 0.042, 10, 18, mats.darkWoodMat, 0, 0, 0, ink);
  addCyl(steeringWheel, 0.045, 0.045, 0.22, 10, mats.chromeMat, 0, 0, -0.1, null).rotation.x = Math.PI / 2;
  carBody.add(steeringWheel);

  addRoundedBox(carBody, 1.24, 0.22, 0.86, 0.08, seatCushionMat, 0, 0.56, -0.24, ink);
  addRoundedBox(carBody, 1.24, 0.68, 0.24, 0.09, seatCushionMat, 0, 0.92, -0.62, ink);

  // Sloped clear wrap-around windshield frame (open above so Popo's face & ears shine!)
  const windshieldGroup = new THREE.Group();
  windshieldGroup.position.set(0, 1.24, 0.66);
  windshieldGroup.rotation.x = -0.36;
  const glassMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.66, 0.52, 0.06)),
    clearWindshieldMat,
  );
  windshieldGroup.add(glassMesh);
  addRoundedBox(windshieldGroup, 1.76, 0.09, 0.1, 0.04, policeNavyMat, 0, 0.28, 0, ink);
  for (const sx of [-0.84, 0.84]) {
    addRoundedBox(windshieldGroup, 0.1, 0.6, 0.1, 0.04, policeNavyMat, sx, 0, 0, ink);
  }
  carBody.add(windshieldGroup);

  // Curved Patrol Roll-Bar Arch behind seat carrying the iconic flashing Red & Blue Police Lightbar!
  for (const sx of [-0.82, 0.82]) {
    addCyl(carBody, 0.075, 0.085, 0.88, 12, policeNavyMat, sx, 1.42, -0.78, ink);
  }
  addRoundedBox(carBody, 1.84, 0.16, 0.28, 0.07, mats.chromeMat, 0, 1.88, -0.78, ink);
  addRoundedBox(carBody, 0.52, 0.18, 0.3, 0.07, mats.creamMat, 0, 1.94, -0.78, ink);

  const beaconDomeGeo = trackGeo(new THREE.SphereGeometry(0.2, 16, 12));
  const playerRedBeacon = new THREE.Mesh(beaconDomeGeo, sirenIdleRedMat);
  playerRedBeacon.position.set(-0.54, 2.02, -0.78);
  playerRedBeacon.scale.set(1.28, 0.86, 0.95);
  carBody.add(playerRedBeacon);

  const playerBlueBeacon = new THREE.Mesh(beaconDomeGeo, sirenIdleBlueMat);
  playerBlueBeacon.position.set(0.54, 2.02, -0.78);
  playerBlueBeacon.scale.set(1.28, 0.86, 0.95);
  carBody.add(playerBlueBeacon);

  // Soft glowing siren halo rings visible when siren is ON
  const beaconHaloGeo = trackGeo(new THREE.SphereGeometry(0.34, 14, 10));
  const redHaloMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xff5a5a, transparent: true, opacity: 0.36, depthWrite: false}),
  );
  const blueHaloMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0x5ab2ff, transparent: true, opacity: 0.36, depthWrite: false}),
  );
  const redHalo = new THREE.Mesh(beaconHaloGeo, redHaloMat);
  redHalo.position.copy(playerRedBeacon.position);
  redHalo.visible = false;
  carBody.add(redHalo);

  const blueHalo = new THREE.Mesh(beaconHaloGeo, blueHaloMat);
  blueHalo.position.copy(playerBlueBeacon.position);
  blueHalo.visible = false;
  carBody.add(blueHalo);

  // Pill-rounded chrome bumpers + warm headlights + ruby taillights + side mirrors
  const frontBumper = addCyl(carBody, 0.1, 0.1, 1.82, 12, mats.chromeMat, 0, 0.36, 2.0, ink);
  frontBumper.rotation.z = Math.PI / 2;
  const rearBumper = addCyl(carBody, 0.1, 0.1, 1.82, 12, mats.chromeMat, 0, 0.36, -1.96, ink);
  rearBumper.rotation.z = Math.PI / 2;
  for (const hx of [-0.66, 0.66]) {
    addSphere(carBody, 0.16, mats.lampGlowMat, hx, 0.66, 1.96, ink);
    addSphere(carBody, 0.13, mats.fireRedMat, hx, 0.68, -1.92, null);
    addSphere(carBody, 0.12, policeNavyMat, hx * 1.56, 1.04, 0.56, ink, [0.85, 0.72, 1.1]);
  }

  // 4 Spinning Wheels with Front Steering Pivots!
  const frontSteerPivots: THREE.Group[] = [];
  const policeWheels: THREE.Group[] = [];
  const wheelCoords: Array<[number, number, boolean]> = [
    [-1.04, 1.24, true],
    [1.04, 1.24, true],
    [-1.04, -1.24, false],
    [1.04, -1.24, false],
  ];
  for (const [wx, wz, isFront] of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, 0.38, wz);
    playerPoliceCar.add(steerPivot);
    if (isFront) frontSteerPivots.push(steerPivot);

    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);
    const tire = addCyl(spinGroup, 0.38, 0.38, 0.28, 16, mats.darkWoodMat, 0, 0, 0, ink);
    tire.rotation.z = Math.PI / 2;
    const hub = addCyl(spinGroup, 0.21, 0.21, 0.3, 12, mats.chromeMat, 0, 0, 0, null);
    hub.rotation.z = Math.PI / 2;
    addBox(spinGroup, 0.32, 0.06, 0.34, mats.darkWoodMat, 0, 0, 0, null);
    policeWheels.push(spinGroup);
  }

  // ============================================================================
  // 1B. PLAYER-DRIVABLE OPEN-TOP FIRE TRUCK ("PEMADAM") + ROTATING LADDER
  // ============================================================================
  const fireTruckRedMat = mats.makeCelMat(0xe0483e, 0x9c2824);
  const fireAmberOnMat = trackMat(new THREE.MeshBasicMaterial({color: 0xffb830}));
  const fireAmberIdleMat = mats.makeCelMat(0xc48224, 0x805114);
  const fireAmberHaloMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xffca4a, transparent: true, opacity: 0.36, depthWrite: false}),
  );

  const playerFireTruck = new THREE.Group();
  playerFireTruck.name = 'town3d_player_fire_truck';
  playerFireTruck.position.set(
    TOWN3D_FIRE_TRUCK_PARK_SPOT.x,
    0.05,
    TOWN3D_FIRE_TRUCK_PARK_SPOT.z,
  );
  playerFireTruck.rotation.y = TOWN3D_FIRE_TRUCK_PARK_SPOT.yaw;
  root.add(playerFireTruck);

  arch.addCastShadow(playerFireTruck, 0.35, 0.25, 2.05, 3.05, 0.032, 0.72);

  const fireBody = new THREE.Group();
  fireBody.name = 'player_fire_truck_body';
  playerFireTruck.add(fireBody);

  // Rounded front cab hood + tall rear equipment deck cradling an open convertible cockpit!
  const fireHoodGeo = trackGeo(
    createCurvedVehicleBodyGeometry(2.26, 0.88, 1.38, {
      roundness: 2.0,
      topTaper: 0.12,
      bottomTuck: 0.14,
    }),
  );
  const fireRearGeo = trackGeo(
    createCurvedVehicleBodyGeometry(2.28, 1.18, 2.25, {
      roundness: 2.0,
      topTaper: 0.08,
      bottomTuck: 0.12,
    }),
  );
  const fireHood = new THREE.Mesh(fireHoodGeo, fireTruckRedMat);
  fireHood.position.set(0, 0.76, 1.48);
  fireHood.castShadow = true;
  fireBody.add(fireHood);

  const fireRear = new THREE.Mesh(fireRearGeo, fireTruckRedMat);
  fireRear.position.set(0, 0.96, -1.06);
  fireRear.castShadow = true;
  fireBody.add(fireRear);

  // Lower chassis floor & side cabin doors
  addRoundedBox(fireBody, 2.2, 0.32, 4.35, 0.09, mats.darkWoodMat, 0, 0.4, 0.06, ink);
  for (const sx of [-1.02, 1.02]) {
    addRoundedBox(fireBody, 0.22, 0.66, 1.48, 0.08, fireTruckRedMat, sx, 0.8, 0.48, ink);
    // Crisp white & sunny-yellow safety stripe along full body length
    addRoundedBox(fireBody, 0.25, 0.15, 3.85, 0.05, mats.creamMat, sx * 1.03, 0.74, -0.02, null);
    addRoundedBox(fireBody, 0.26, 0.08, 3.85, 0.03, policeStripeMat, sx * 1.04, 0.62, -0.02, null);
  }

  // Side chrome compartment roller shutters & coiled hose reels on rear equipment deck
  for (const sx of [-1.14, 1.14]) {
    addRoundedBox(fireBody, 0.08, 0.56, 1.42, 0.04, mats.chromeMat, sx, 1.1, -1.06, ink);
    for (const ry of [0.94, 1.08, 1.22]) {
      addBox(fireBody, 0.1, 0.028, 1.28, mats.darkWoodMat, sx, ry, -1.06, null);
    }
    const hoseReel = addTorus(fireBody, 0.24, 0.075, 10, 18, mats.creamMat, sx * 0.98, 0.68, -1.85, ink);
    hoseReel.rotation.y = Math.PI / 2;
  }

  // Front & rear "PEMADAM" plates
  const fireSignMat = mats.createSignMat('PEMADAM', '#99221c', '#fff6dc', '#ffd84d');
  addBox(fireBody, 1.32, 0.28, 0.05, fireSignMat, 0, 0.94, 2.18, null);
  const rearFireSign = addBox(fireBody, 1.32, 0.28, 0.05, fireSignMat, 0, 1.02, -2.2, null);
  rearFireSign.rotation.y = Math.PI;

  // Open-top driver cockpit: dashboard, tilted steering wheel & cushioned seat
  addRoundedBox(fireBody, 1.72, 0.34, 0.44, 0.08, mats.darkWoodMat, 0, 1.02, 0.96, ink);
  const fireSteeringWheel = new THREE.Group();
  fireSteeringWheel.position.set(0, 1.24, 0.8);
  fireSteeringWheel.rotation.x = 0.62;
  addTorus(fireSteeringWheel, 0.23, 0.045, 10, 18, mats.darkWoodMat, 0, 0, 0, ink);
  addCyl(fireSteeringWheel, 0.045, 0.045, 0.24, 10, mats.chromeMat, 0, 0, -0.1, null).rotation.x = Math.PI / 2;
  fireBody.add(fireSteeringWheel);

  addRoundedBox(fireBody, 1.38, 0.24, 0.82, 0.08, seatCushionMat, 0, 0.68, 0.4, ink);
  addRoundedBox(fireBody, 1.38, 0.64, 0.22, 0.08, seatCushionMat, 0, 1.04, 0.02, ink);

  // Sloped clear windshield frame leaving open top so Popo's face & ears shine
  const fireWindshield = new THREE.Group();
  fireWindshield.position.set(0, 1.42, 1.06);
  fireWindshield.rotation.x = -0.32;
  const fireGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.82, 0.56, 0.06)),
    clearWindshieldMat,
  );
  fireWindshield.add(fireGlass);
  addRoundedBox(fireWindshield, 1.92, 0.09, 0.1, 0.04, fireTruckRedMat, 0, 0.3, 0, ink);
  for (const sx of [-0.92, 0.92]) {
    addRoundedBox(fireWindshield, 0.1, 0.64, 0.1, 0.04, fireTruckRedMat, sx, 0, 0, ink);
  }
  fireBody.add(fireWindshield);

  // Roll-bar arch behind cab carrying flashing Red & Amber/Yellow emergency lightbar!
  for (const sx of [-0.88, 0.88]) {
    addCyl(fireBody, 0.08, 0.09, 0.92, 12, fireTruckRedMat, sx, 1.56, -0.02, ink);
  }
  addRoundedBox(fireBody, 1.96, 0.17, 0.28, 0.07, mats.chromeMat, 0, 2.04, -0.02, ink);
  addRoundedBox(fireBody, 0.54, 0.19, 0.3, 0.07, mats.creamMat, 0, 2.1, -0.02, ink);

  const fireRedBeacon = new THREE.Mesh(beaconDomeGeo, sirenIdleRedMat);
  fireRedBeacon.position.set(-0.58, 2.18, -0.02);
  fireRedBeacon.scale.set(1.28, 0.88, 0.95);
  fireBody.add(fireRedBeacon);

  const fireAmberBeacon = new THREE.Mesh(beaconDomeGeo, fireAmberIdleMat);
  fireAmberBeacon.position.set(0.58, 2.18, -0.02);
  fireAmberBeacon.scale.set(1.28, 0.88, 0.95);
  fireBody.add(fireAmberBeacon);

  const fireRedHalo = new THREE.Mesh(beaconHaloGeo, redHaloMat);
  fireRedHalo.position.copy(fireRedBeacon.position);
  fireRedHalo.visible = false;
  fireBody.add(fireRedHalo);

  const fireAmberHalo = new THREE.Mesh(beaconHaloGeo, fireAmberHaloMat);
  fireAmberHalo.position.copy(fireAmberBeacon.position);
  fireAmberHalo.visible = false;
  fireBody.add(fireAmberHalo);

  // Rotating roof turntable + angled multi-rung rescue ladder + brass water nozzle tip!
  const fireLadderTurntable = new THREE.Group();
  fireLadderTurntable.name = 'fire_truck_ladder_turntable';
  fireLadderTurntable.position.set(0, 1.56, -1.16);
  fireBody.add(fireLadderTurntable);

  addCyl(fireLadderTurntable, 0.56, 0.66, 0.24, 16, mats.darkWoodMat, 0, 0.1, 0, ink);
  addRoundedBox(fireLadderTurntable, 0.62, 0.36, 0.72, 0.06, fireTruckRedMat, 0, 0.36, -0.1, ink);

  const ladderBoom = new THREE.Group();
  ladderBoom.position.set(0, 0.46, -0.18);
  ladderBoom.rotation.x = -0.34;
  fireLadderTurntable.add(ladderBoom);

  for (const sx of [-0.28, 0.28]) {
    addRoundedBox(ladderBoom, 0.09, 0.14, 3.35, 0.03, mats.creamMat, sx, 0.08, 1.25, ink);
    addRoundedBox(ladderBoom, 0.06, 0.09, 2.45, 0.02, mats.chromeMat, sx * 0.84, 0.18, 1.48, null);
  }
  for (let i = 0; i < 10; i++) {
    const rz = -0.18 + i * 0.31;
    addCyl(ladderBoom, 0.034, 0.034, 0.58, 8, mats.chromeMat, 0, 0.08, rz, null).rotation.z = Math.PI / 2;
  }
  // Brass water cannon nozzle perched at the tip of the ladder
  addCyl(ladderBoom, 0.06, 0.08, 0.32, 10, mats.brassMat, 0, 0.26, 2.82, ink).rotation.x = Math.PI / 2;
  addSphere(ladderBoom, 0.085, mats.fireRedMat, 0, 0.24, 2.66, ink);

  // Chrome bumpers, warm headlights, taillights & side mirrors
  const fireFrontBumper = addCyl(fireBody, 0.11, 0.11, 1.98, 12, mats.chromeMat, 0, 0.42, 2.24, ink);
  fireFrontBumper.rotation.z = Math.PI / 2;
  const fireRearBumper = addCyl(fireBody, 0.11, 0.11, 1.98, 12, mats.chromeMat, 0, 0.42, -2.22, ink);
  fireRearBumper.rotation.z = Math.PI / 2;
  for (const hx of [-0.72, 0.72]) {
    addSphere(fireBody, 0.17, mats.lampGlowMat, hx, 0.78, 2.18, ink);
    addSphere(fireBody, 0.14, mats.fireRedMat, hx, 0.76, -2.18, null);
    addSphere(fireBody, 0.13, fireTruckRedMat, hx * 1.56, 1.24, 0.92, ink, [0.85, 0.72, 1.1]);
  }

  // 4 Large Spinning Fire Truck Wheels with Front Steering Pivots!
  const fireFrontSteerPivots: THREE.Group[] = [];
  const fireWheels: THREE.Group[] = [];
  const fireWheelCoords: Array<[number, number, boolean]> = [
    [-1.12, 1.46, true],
    [1.12, 1.46, true],
    [-1.12, -1.26, false],
    [1.12, -1.26, false],
  ];
  for (const [wx, wz, isFront] of fireWheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, 0.42, wz);
    playerFireTruck.add(steerPivot);
    if (isFront) fireFrontSteerPivots.push(steerPivot);

    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);
    const tire = addCyl(spinGroup, 0.42, 0.42, 0.32, 16, mats.darkWoodMat, 0, 0, 0, ink);
    tire.rotation.z = Math.PI / 2;
    const hub = addCyl(spinGroup, 0.23, 0.23, 0.34, 12, mats.chromeMat, 0, 0, 0, null);
    hub.rotation.z = Math.PI / 2;
    addBox(spinGroup, 0.36, 0.065, 0.38, mats.darkWoodMat, 0, 0, 0, null);
    fireWheels.push(spinGroup);
  }

  // ============================================================================
  // 2. WALKABLE 3D PLAYGROUND DINO COURTYARD (4 INTERACTIVE ATTRACTIONS!)
  // ============================================================================
  const dinoPlaygroundGroup = new THREE.Group();
  dinoPlaygroundGroup.name = 'town3d_dino_playground';
  dinoPlaygroundGroup.position.set(
    TOWN3D_DINO_PLAYGROUND_ZONE.x,
    0,
    TOWN3D_DINO_PLAYGROUND_ZONE.z,
  );
  root.add(dinoPlaygroundGroup);

  const walkablePlaySurfaces: THREE.Object3D[] = [];

  const playPadMat = mats.makeCelMat(0xdbf3b8, 0x9fc278);
  const playPathMat = mats.makeCelMat(0xffe9b5, 0xd4b678);
  const dinoMintMat = mats.makeCelMat(0x63d69d, 0x3b9b6c);
  const dinoTealMat = mats.makeCelMat(0x52bce6, 0x2e82a8);
  const dinoCoralMat = mats.makeCelMat(0xff8e6e, 0xc75e42);
  const dinoYellowMat = mats.makeCelMat(0xffe066, 0xcca433);
  const dinoLavenderMat = mats.makeCelMat(0xb896f2, 0x8062ba);
  const trampolineBounceMat = mats.makeCelMat(0x4c6b9a, 0x2f4668);

  // Soft sunny pastel rubber-mat courtyard ground (100% walkable, zero blocking collider!)
  const playPad = addRoundedBox(
    dinoPlaygroundGroup,
    TOWN3D_DINO_PLAYGROUND_ZONE.width,
    0.12,
    TOWN3D_DINO_PLAYGROUND_ZONE.depth,
    0.05,
    playPadMat,
    0,
    0.04,
    0,
    null,
  );
  playPad.name = 'dino_playground_ground_pad';
  walkablePlaySurfaces.push(playPad);

  // Pastel stepping-stone path connecting directly from Taman Dino Pelangi to Playground Dino!
  const linkPath = addRoundedBox(
    dinoPlaygroundGroup,
    4.8,
    0.1,
    3.4,
    0.04,
    playPathMat,
    -8.4,
    0.048,
    0,
    null,
  );
  walkablePlaySurfaces.push(linkPath);

  // Cheerful sunny center circle mosaic on the playground mat
  const centerDisc = addCyl(
    dinoPlaygroundGroup,
    2.2,
    2.2,
    0.04,
    24,
    playPathMat,
    0,
    0.095,
    0,
    null,
  );
  walkablePlaySurfaces.push(centerDisc);
  addCyl(dinoPlaygroundGroup, 1.4, 1.4, 0.045, 20, dinoYellowMat, 0, 0.1, 0, null);

  // Rainbow Dino Welcome Archway on West entrance (wide 5.2m opening so Popo walks right under!)
  const pgGate = new THREE.Group();
  pgGate.position.set(-6.7, 0, 0);
  pgGate.rotation.y = Math.PI * 0.5;
  dinoPlaygroundGroup.add(pgGate);

  for (const sx of [-2.65, 2.65]) {
    addSphere(pgGate, 0.56, dinoYellowMat, sx, 0.54, 0, ink, [0.95, 1.2, 0.95]);
    addCyl(pgGate, 0.16, 0.18, 2.7, 12, dinoMintMat, sx, 2.05, 0, ink);
    addSphere(pgGate, 0.28, dinoCoralMat, sx, 3.42, 0, ink);
  }
  // Curved rainbow arch beam
  const rainbowArchColors = [dinoCoralMat, dinoYellowMat, dinoMintMat, dinoTealMat];
  for (let i = 0; i < rainbowArchColors.length; i++) {
    const r = 2.68 - i * 0.12;
    const archGeo = trackGeo(new THREE.TorusGeometry(r, 0.085, 10, 28, Math.PI));
    const archMesh = new THREE.Mesh(archGeo, rainbowArchColors[i]);
    archMesh.position.set(0, 3.25, 0);
    pgGate.add(archMesh);
  }
  const pgSignMat = mats.createSignMat('PLAYGROUND DINO', '#fffdf2', '#1d6b57', '#ff8e6e');
  addRoundedBox(pgGate, 3.9, 0.68, 0.18, 0.06, mats.creamMat, 0, 5.55, 0, ink);
  addBox(pgGate, 3.66, 0.5, 0.04, pgSignMat, 0, 5.55, 0.11, null);
  const pgBackSign = addBox(pgGate, 3.66, 0.5, 0.04, pgSignMat, 0, 5.55, -0.11, null);
  pgBackSign.rotation.y = Math.PI;

  // Low rounded pastel border bollards around outer back corners (leaving wide open walkways)
  const bollardCoords: Array<[number, number, THREE.Material]> = [
    [-6.2, -5.8, dinoCoralMat],
    [0, -6.1, dinoYellowMat],
    [6.2, -5.8, dinoTealMat],
    [6.5, 0, dinoLavenderMat],
    [6.2, 5.8, dinoMintMat],
    [0, 6.1, dinoCoralMat],
    [-6.2, 5.8, dinoYellowMat],
  ];
  for (const [bx, bz, bmat] of bollardCoords) {
    addCyl(dinoPlaygroundGroup, 0.2, 0.24, 0.72, 12, bmat, bx, 0.4, bz, ink);
    addSphere(dinoPlaygroundGroup, 0.24, mats.creamMat, bx, 0.82, bz, ink);
  }

  // ---- ATTRACTION 1: PEROSOTAN DINO (Curved Friendly Dinosaur Slide) ----
  const slideDef = DINO_PLAYGROUND_ATTRACTIONS[0];
  const slideGroup = new THREE.Group();
  slideGroup.name = 'dino_attraction_slide';
  slideGroup.position.set(slideDef.localX, 0.08, slideDef.localZ);
  dinoPlaygroundGroup.add(slideGroup);

  arch.addCastShadow(slideGroup, 0.2, 0.3, 1.5, 2.3, 0.025, 0.55);
  // Plump rounded green dino side flanks framing the top platform
  for (const sx of [-0.72, 0.72]) {
    addRoundedBox(slideGroup, 0.32, 2.05, 1.75, 0.12, dinoMintMat, sx, 1.04, -0.95, ink);
    // Cute round back dino plates along the flank
    for (let s = 0; s < 3; s++) {
      addSphere(slideGroup, 0.22, dinoYellowMat, sx, 2.15, -1.55 + s * 0.52, ink, [0.5, 0.9, 1.0]);
    }
  }
  // Friendly tall smiling Dino head rising proudly beside the slide top!
  addCyl(slideGroup, 0.32, 0.44, 1.35, 14, dinoMintMat, 0.92, 2.25, -1.18, ink).rotation.z = -0.18;
  addSphere(slideGroup, 0.56, dinoMintMat, 1.12, 3.02, -0.95, ink, [0.95, 0.86, 1.25]);
  addSphere(slideGroup, 0.13, mats.creamMat, 0.84, 3.16, -0.42, null);
  addSphere(slideGroup, 0.13, mats.creamMat, 1.36, 3.16, -0.42, null);
  addSphere(slideGroup, 0.07, mats.darkWoodMat, 0.84, 3.16, -0.32, null);
  addSphere(slideGroup, 0.07, mats.darkWoodMat, 1.36, 3.16, -0.32, null);
  addSphere(slideGroup, 0.18, dinoCoralMat, 1.12, 2.86, -0.36, null, [1.2, 0.42, 0.6]);

  // Top wooden platform + climb ladder stairs at the back (-Z)
  addRoundedBox(slideGroup, 1.28, 0.18, 1.22, 0.06, dinoYellowMat, 0, 1.98, -1.08, ink);
  for (let step = 0; step < 4; step++) {
    addRoundedBox(
      slideGroup,
      1.08,
      0.14,
      0.34,
      0.05,
      step % 2 === 0 ? dinoCoralMat : dinoTealMat,
      0,
      0.42 + step * 0.42,
      -2.35 + step * 0.26,
      ink,
    );
  }
  // Smooth tilted pastel-yellow slide chute + raised curved safety rails
  const slideChute = new THREE.Group();
  slideChute.position.set(0, 1.12, 0.38);
  slideChute.rotation.x = 0.56;
  addRoundedBox(slideChute, 1.18, 0.14, 3.15, 0.06, dinoYellowMat, 0, 0, 0, ink);
  addRoundedBox(slideChute, 0.14, 0.34, 3.12, 0.06, dinoCoralMat, -0.58, 0.14, 0, ink);
  addRoundedBox(slideChute, 0.14, 0.34, 3.12, 0.06, dinoCoralMat, 0.58, 0.14, 0, ink);
  slideGroup.add(slideChute);
  // Soft landing cushion mat at the bottom
  addRoundedBox(slideGroup, 1.68, 0.12, 1.25, 0.06, dinoTealMat, 0, 0.08, 1.98, null);

  // ---- ATTRACTION 2: AYUNAN PELANGI (Animated Rainbow A-Frame Swing) ----
  const swingDef = DINO_PLAYGROUND_ATTRACTIONS[1];
  const swingGroup = new THREE.Group();
  swingGroup.name = 'dino_attraction_swing';
  swingGroup.position.set(swingDef.localX, 0.08, swingDef.localZ);
  dinoPlaygroundGroup.add(swingGroup);

  arch.addCastShadow(swingGroup, 0.1, 0.1, 1.8, 1.2, 0.025, 0.5);
  // Pastel rounded A-frame legs (left & right)
  for (const sx of [-1.55, 1.55]) {
    const legF = addCyl(swingGroup, 0.1, 0.12, 3.12, 12, dinoCoralMat, sx, 1.48, 0.62, ink);
    legF.rotation.x = -0.34;
    const legB = addCyl(swingGroup, 0.1, 0.12, 3.12, 12, dinoCoralMat, sx, 1.48, -0.62, ink);
    legB.rotation.x = 0.34;
    addSphere(swingGroup, 0.2, dinoYellowMat, sx, 2.86, 0, ink);
    addSphere(swingGroup, 0.22, mats.creamMat, sx, 0.12, 1.12, ink);
    addSphere(swingGroup, 0.22, mats.creamMat, sx, 0.12, -1.12, ink);
  }
  // Top crossbar beam + playful colored flags
  const topBar = addCyl(swingGroup, 0.12, 0.12, 3.36, 14, dinoTealMat, 0, 2.86, 0, ink);
  topBar.rotation.z = Math.PI / 2;
  for (let f = -2; f <= 2; f++) {
    const flagCone = addCone(
      swingGroup,
      0.16,
      0.3,
      8,
      f % 2 === 0 ? dinoYellowMat : dinoLavenderMat,
      f * 0.56,
      2.66,
      0,
      null,
    );
    flagCone.rotation.x = Math.PI;
  }

  // Animated Swing Pivot (pivots at y = 2.85, holding twin ropes + rounded yellow swing seat)
  const swingPivot = new THREE.Group();
  swingPivot.name = 'dino_swing_pivot';
  swingPivot.position.set(0, 2.85, 0);
  swingGroup.add(swingPivot);

  for (const rx of [-0.46, 0.46]) {
    addCyl(swingPivot, 0.035, 0.035, 1.92, 8, mats.creamMat, rx, -0.96, 0, null);
  }
  addRoundedBox(swingPivot, 1.12, 0.14, 0.54, 0.06, dinoYellowMat, 0, -1.92, 0, ink);
  addRoundedBox(swingPivot, 1.12, 0.34, 0.12, 0.05, dinoCoralMat, 0, -1.72, -0.24, ink);

  // ---- ATTRACTION 3: DINO GOYANG (Bouncy Spring Baby Triceratops Rocker) ----
  const riderDef = DINO_PLAYGROUND_ATTRACTIONS[2];
  const riderGroup = new THREE.Group();
  riderGroup.name = 'dino_attraction_rider';
  riderGroup.position.set(riderDef.localX, 0.08, riderDef.localZ);
  riderGroup.rotation.y = riderDef.facingYaw;
  dinoPlaygroundGroup.add(riderGroup);

  arch.addCastShadow(riderGroup, 0.08, 0.08, 1.0, 1.2, 0.025, 0.5);
  // Base disc + coiled spring rings
  addCyl(riderGroup, 0.58, 0.64, 0.14, 16, dinoYellowMat, 0, 0.07, 0, ink);
  for (let c = 0; c < 4; c++) {
    const coil = addTorus(riderGroup, 0.24, 0.055, 8, 16, mats.chromeMat, 0, 0.22 + c * 0.13, 0, null);
    coil.rotation.x = Math.PI / 2;
  }

  // Animated Baby Dino Rocker Pivot
  const riderPivot = new THREE.Group();
  riderPivot.name = 'dino_rider_pivot';
  riderPivot.position.set(0, 0.62, 0);
  riderGroup.add(riderPivot);

  // Plump sky-blue baby dino body + saddle + cute tail + crested head + handlebar
  addSphere(riderPivot, 0.52, dinoTealMat, 0, 0.24, 0, ink, [0.85, 0.78, 1.38]);
  addRoundedBox(riderPivot, 0.64, 0.16, 0.58, 0.06, dinoCoralMat, 0, 0.54, -0.04, ink);
  addCone(riderPivot, 0.24, 0.72, 10, dinoTealMat, 0, 0.26, -0.82, ink).rotation.x = -1.25;
  // Head + pastel Triceratops frill + cute horns + friendly eyes
  addSphere(riderPivot, 0.38, dinoTealMat, 0, 0.66, 0.68, ink, [0.95, 0.9, 1.15]);
  const frill = addCyl(riderPivot, 0.44, 0.44, 0.12, 14, dinoYellowMat, 0, 0.78, 0.44, ink);
  frill.rotation.x = 1.22;
  for (const hx of [-0.18, 0.18]) {
    const horn = addCone(riderPivot, 0.07, 0.24, 8, mats.creamMat, hx, 0.96, 0.68, ink);
    horn.rotation.x = 0.45;
    addSphere(riderPivot, 0.08, mats.creamMat, hx * 1.15, 0.72, 0.96, null);
    addSphere(riderPivot, 0.045, mats.darkWoodMat, hx * 1.15, 0.72, 1.02, null);
  }
  const handleBar = addCyl(riderPivot, 0.045, 0.045, 0.72, 10, dinoCoralMat, 0, 0.88, 0.42, ink);
  handleBar.rotation.z = Math.PI / 2;

  // ---- ATTRACTION 4: TRAMPOLIN AWAN (Bouncy Round Cloud Trampoline) ----
  const trampDef = DINO_PLAYGROUND_ATTRACTIONS[3];
  const trampGroup = new THREE.Group();
  trampGroup.name = 'dino_attraction_trampoline';
  trampGroup.position.set(trampDef.localX, 0.08, trampDef.localZ);
  dinoPlaygroundGroup.add(trampGroup);

  arch.addCastShadow(trampGroup, 0.12, 0.12, 1.9, 1.9, 0.025, 0.55);
  // 6 sturdy pastel rounded legs
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    addCyl(
      trampGroup,
      0.085,
      0.1,
      0.52,
      10,
      mats.creamMat,
      Math.cos(ang) * 1.48,
      0.26,
      Math.sin(ang) * 1.48,
      ink,
    );
  }
  // Soft puffy pastel rainbow safety bumper ring
  const safetyRim = addTorus(trampGroup, 1.56, 0.24, 14, 32, dinoLavenderMat, 0, 0.54, 0, ink);
  safetyRim.rotation.x = Math.PI / 2;
  // Fluffy white cloud accents perched along outer rim
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    addSphere(
      trampGroup,
      0.22,
      mats.creamMat,
      Math.cos(ang) * 1.72,
      0.56,
      Math.sin(ang) * 1.72,
      null,
      [1.2, 0.75, 1.0],
    );
  }
  // Animated bouncy center mat surface + star emblem
  const trampolineMatMesh = new THREE.Group();
  trampolineMatMesh.name = 'dino_trampoline_mat';
  trampolineMatMesh.position.set(0, 0.52, 0);
  addCyl(trampolineMatMesh, 1.42, 1.42, 0.08, 24, trampolineBounceMat, 0, 0, 0, null);
  addCyl(trampolineMatMesh, 0.56, 0.56, 0.09, 16, dinoYellowMat, 0, 0.008, 0, null);
  trampGroup.add(trampolineMatMesh);
  walkablePlaySurfaces.push(trampolineMatMesh);

  // Cute friendly baby-dino decorative statue watching beside the playground arch!
  const babyDinoDeco = new THREE.Group();
  babyDinoDeco.position.set(-5.2, 0.08, -4.6);
  babyDinoDeco.rotation.y = 0.65;
  addSphere(babyDinoDeco, 0.54, dinoCoralMat, 0, 0.58, 0, ink, [0.9, 1.15, 1.0]);
  addSphere(babyDinoDeco, 0.38, dinoCoralMat, 0, 1.24, 0.22, ink, [0.95, 0.92, 1.12]);
  addSphere(babyDinoDeco, 0.28, dinoYellowMat, 0, 0.58, 0.28, null, [0.82, 0.95, 0.5]);
  addSphere(babyDinoDeco, 0.09, mats.creamMat, -0.14, 1.32, 0.52, null);
  addSphere(babyDinoDeco, 0.09, mats.creamMat, 0.14, 1.32, 0.52, null);
  addSphere(babyDinoDeco, 0.048, mats.darkWoodMat, -0.14, 1.32, 0.59, null);
  addSphere(babyDinoDeco, 0.048, mats.darkWoodMat, 0.14, 1.32, 0.59, null);
  dinoPlaygroundGroup.add(babyDinoDeco);

  // ============================================================================
  // ZERO-ALLOCATION FRAME UPDATERS
  // ============================================================================
  const updatePlayerPoliceCar = (
    state: PoliceCarState,
    sirenOn: boolean,
    elapsedSec: number,
  ) => {
    playerPoliceCar.position.set(state.x, 0.05, state.z);
    playerPoliceCar.rotation.y = state.yaw;
    carBody.position.y = state.isDriving
      ? Math.abs(Math.sin(elapsedSec * 14)) * 0.025
      : Math.sin(elapsedSec * 2.4) * 0.006;

    for (const sp of frontSteerPivots) {
      sp.rotation.y = state.steerAngle;
    }
    steeringWheel.rotation.z = -state.steerAngle * 1.6;
    for (const w of policeWheels) {
      w.rotation.x = state.wheelSpin;
    }

    if (sirenOn) {
      const flash = Math.floor(elapsedSec * 7.5) % 2 === 0;
      playerRedBeacon.material = flash ? sirenRedOnMat : sirenIdleRedMat;
      playerBlueBeacon.material = flash ? sirenIdleBlueMat : sirenBlueOnMat;
      redHalo.visible = flash;
      blueHalo.visible = !flash;
    } else {
      playerRedBeacon.material = sirenIdleRedMat;
      playerBlueBeacon.material = sirenIdleBlueMat;
      redHalo.visible = false;
      blueHalo.visible = false;
    }
  };

  const updatePlayerFireTruck = (
    state: FireTruckState,
    sirenOn: boolean,
    elapsedSec: number,
  ) => {
    playerFireTruck.position.set(state.x, 0.05, state.z);
    playerFireTruck.rotation.y = state.yaw;
    fireBody.position.y = state.isDriving
      ? Math.abs(Math.sin(elapsedSec * 12)) * 0.028
      : Math.sin(elapsedSec * 2.1) * 0.006;

    for (const sp of fireFrontSteerPivots) {
      sp.rotation.y = state.steerAngle;
    }
    fireSteeringWheel.rotation.z = -state.steerAngle * 1.6;
    for (const w of fireWheels) {
      w.rotation.x = state.wheelSpin;
    }
    fireLadderTurntable.rotation.y = state.ladderYaw;

    if (sirenOn) {
      const flash = Math.floor(elapsedSec * 6.0) % 2 === 0;
      fireRedBeacon.material = flash ? sirenRedOnMat : sirenIdleRedMat;
      fireAmberBeacon.material = flash ? fireAmberIdleMat : fireAmberOnMat;
      fireRedHalo.visible = flash;
      fireAmberHalo.visible = !flash;
    } else {
      fireRedBeacon.material = sirenIdleRedMat;
      fireAmberBeacon.material = fireAmberIdleMat;
      fireRedHalo.visible = false;
      fireAmberHalo.visible = false;
    }
  };

  const updateDinoPlayground = (
    activeAttractionId: DinoAttractionId | null,
    activeRigPhase: number,
    elapsedSec: number,
  ) => {
    // Gentle breeze idle sway when not ridden, full lively motion when Popo is playing!
    if (activeAttractionId === 'dino_swing') {
      swingPivot.rotation.x = -activeRigPhase;
    } else {
      swingPivot.rotation.x = Math.sin(elapsedSec * 1.4) * 0.08;
    }

    if (activeAttractionId === 'dino_rider') {
      riderPivot.rotation.x = activeRigPhase;
      riderPivot.position.y = 0.62 + Math.abs(activeRigPhase) * 0.14;
    } else {
      riderPivot.rotation.x = Math.sin(elapsedSec * 1.8) * 0.04;
      riderPivot.position.y = 0.62;
    }

    if (activeAttractionId === 'dino_trampoline') {
      trampolineMatMesh.position.y = 0.52 - activeRigPhase;
    } else {
      trampolineMatMesh.position.y = 0.52;
    }

    // Friendly baby dino statue bobs cheerfully to welcome visitors!
    babyDinoDeco.position.y = 0.08 + Math.abs(Math.sin(elapsedSec * 2.2)) * 0.06;
  };

  return {
    group: root,
    playerPoliceCar,
    playerFireTruck,
    dinoPlaygroundGroup,
    walkablePlaySurfaces,
    updatePlayerPoliceCar,
    updatePlayerFireTruck,
    updateDinoPlayground,
  };
}
