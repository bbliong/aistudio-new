import * as THREE from 'three';
import {type Full3DRoomContext, mulberry32} from './full3dStorybookCore';
import {type TownArchBuilder} from './town3dArchitecture';

export type TownTreeSpecies =
  | 'poinciana_green'
  | 'jacaranda'
  | 'flame_coral'
  | 'pine_cedar'
  | 'coastal_palm'
  | 'weeping_willow'
  | 'sakura_pink'
  | 'tabebuya_gold'
  | 'italian_cypress'
  | 'birch_grove';

export interface TownTreePlacement {
  x: number;
  z: number;
  scale: number;
  species: TownTreeSpecies;
  yaw?: number;
}

export interface TownFoliageMaterials {
  barkMat: THREE.Material;
  darkWoodMat: THREE.Material;
  birchBarkMat: THREE.Material;
  leafLightMat: THREE.Material;
  leafMidMat: THREE.Material;
  leafDeepMat: THREE.Material;
  pineLightMat: THREE.Material;
  pineDeepMat: THREE.Material;
  jacarandaMat: THREE.Material;
  jacarandaLightMat: THREE.Material;
  flameCoralMat: THREE.Material;
  sakuraMat: THREE.Material;
  tabebuyaMat: THREE.Material;
  willowMat: THREE.Material;
  palmFrondMat: THREE.Material;
  cypressMat: THREE.Material;
  birchLeafMat: THREE.Material;
  flowerPinkMat: THREE.Material;
  flowerYellowMat: THREE.Material;
  flowerWhiteMat: THREE.Material;
}

/**
 * Creates an organic, ruffled-edge scalloped umbrella canopy mesh (classic Bluey Brisbane
 * Poinciana / Jacaranda silhouette — flat-bottomed, broad, fluted leaf clusters, NOT a round ball!).
 */
function createScallopedUmbrellaCanopyGeo(
  radius: number,
  height: number,
  lobes: number,
  radialSegs = 40,
  heightSegs = 12,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, radialSegs, heightSegs, 0, Math.PI * 2, 0, Math.PI * 0.68);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const horiz = Math.hypot(x, z);
    // Multi-harmonic organic leaf cluster scallops along rim & top crown
    const waveA = Math.sin(ang * lobes) * 0.13;
    const waveB = Math.cos(ang * (lobes * 2 - 1) + 0.8) * 0.055;
    const lobeFactor = 1.0 + (waveA + waveB) * Math.pow(horiz, 0.75);
    // Flatten underside softly like an airy tropical umbrella canopy
    const ny = y < 0 ? y * 0.34 : Math.pow(y, 0.82) * 0.92 + Math.sin(ang * lobes + 0.4) * 0.06 * horiz;
    pos.setXYZ(i, x * radius * lobeFactor, ny * height, z * radius * lobeFactor);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a scalloped, gently drooped conifer bough skirt tier (non-boxy, non-ball pine branches!).
 */
function createScallopedPineTierGeo(
  bottomR: number,
  topR: number,
  height: number,
  boughs: number,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topR, bottomR, height, 36, 5, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const tDown = 0.5 - y / height; // 0 at top, 1 at bottom rim
    const ang = Math.atan2(z, x);
    const boughWave = 1.0 + (Math.sin(ang * boughs) * 0.16 + Math.cos(ang * (boughs * 2)) * 0.05) * tDown;
    // Slight concave swoop & upturned outer tips like storybook cedar boughs
    const flare = 1.0 + tDown * tDown * 0.14;
    const droopY = y - Math.sin(ang * boughs) * 0.09 * tDown;
    pos.setXYZ(i, x * boughWave * flare, droopY, z * boughWave * flare);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a gracefully arched, notched feather palm frond blade (NOT a sphere or flat rectangle!).
 */
function createCurvedPalmFrondGeo(length = 2.35, width = 0.56): THREE.BufferGeometry {
  const segsL = 12;
  const segsW = 4;
  const geo = new THREE.PlaneGeometry(width, length, segsW, segsL);
  // Move base to (0,0,0), extending along +Z
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, length * 0.5);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const u = Math.max(0, Math.min(1, z / length));
    // Taper to stem at base and graceful point at tip, with serrated leaflet notches
    const leafProfile = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const notch = 1.0 - 0.18 * Math.abs(Math.sin(u * Math.PI * 7)) * (Math.abs(x) / (width * 0.5));
    const nx = x * (0.16 + leafProfile * 0.95) * notch;
    // Arch upward then droop gracefully outward, with center spine V-fold
    const archY = Math.sin(u * Math.PI * 0.85) * 0.52 - u * u * 0.62;
    const foldY = -Math.abs(nx) * 0.28;
    pos.setXYZ(i, nx, archY + foldY, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a sculpted flame-shaped Mediterranean Cypress spire with subtle organic wind ripples.
 */
function createCypressSpireGeo(radius = 0.72, height = 4.6): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * height;
    const env = Math.sin(Math.pow(t, 0.65) * Math.PI);
    const ripple = 1.0 + Math.sin(t * Math.PI * 5) * 0.06;
    const r = Math.max(0.02, radius * env * ripple * (1.0 - t * 0.24));
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const flute = 1.0 + Math.sin(ang * 7 + y * 1.4) * 0.09;
    pos.setXYZ(i, x * flute, y, z * flute);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a drooping tapered willow drapery frond ribbon for Weeping Willow trees.
 */
function createWillowRibbonGeo(width = 0.42, length = 2.15): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 2, 8);
  geo.translate(0, -length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = Math.max(0, Math.min(1, -y / length));
    const taper = 1.0 - u * 0.65;
    const swayZ = Math.sin(u * Math.PI * 1.5) * 0.12 + u * 0.14;
    pos.setXYZ(i, x * taper, y, swayZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a sculpted scalloped low shrub / fern-cluster geometry (replaces monotonous round hedge balls!).
 */
function createOrganicShrubGeo(rx = 0.72, ry = 0.56, rz = 0.62): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.64);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const horiz = Math.hypot(x, z);
    const tuft = 1.0 + (Math.sin(ang * 7) * 0.14 + Math.cos(ang * 11 + 0.5) * 0.07) * horiz;
    const ny = Math.max(-0.08, y) + Math.sin(ang * 5) * 0.08 * horiz;
    pos.setXYZ(i, x * rx * tuft, ny * ry, z * rz * tuft);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared builder for all 6+ distinct non-ball Bluey storybook tree species + organic fern/flower shrubs.
 * Every geometry is created once and shared across all trees for crisp visual richness and smooth FPS.
 */
export function createTownFoliageBuilder(
  ctx: Full3DRoomContext,
  arch: TownArchBuilder,
  mats: TownFoliageMaterials,
) {
  const {trackGeo} = ctx;

  // Pre-built shared sculpted botanical geometries (zero round balls!)
  const umbrellaWideGeo = trackGeo(createScallopedUmbrellaCanopyGeo(1.75, 0.92, 9));
  const umbrellaMidGeo = trackGeo(createScallopedUmbrellaCanopyGeo(1.32, 0.78, 8));
  const umbrellaTopGeo = trackGeo(createScallopedUmbrellaCanopyGeo(0.95, 0.62, 7));

  const pineTier1Geo = trackGeo(createScallopedPineTierGeo(1.62, 0.52, 1.38, 8));
  const pineTier2Geo = trackGeo(createScallopedPineTierGeo(1.32, 0.38, 1.24, 7));
  const pineTier3Geo = trackGeo(createScallopedPineTierGeo(1.0, 0.24, 1.12, 7));
  const pineTier4Geo = trackGeo(createScallopedPineTierGeo(0.68, 0.04, 1.05, 6));

  const palmFrondGeo = trackGeo(createCurvedPalmFrondGeo(2.35, 0.56));
  const palmCoconutGeo = trackGeo(new THREE.SphereGeometry(0.16, 12, 10));

  const cypressGeo = trackGeo(createCypressSpireGeo(0.76, 4.75));
  const willowRibbonGeo = trackGeo(createWillowRibbonGeo(0.46, 2.25));
  const birchCrownGeo = trackGeo(createScallopedUmbrellaCanopyGeo(0.86, 0.68, 7));

  // Gently curving organic Bing-style tree trunk (replaces stiff straight CylinderGeometry!)
  const curvedTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.78, 0.04),
    new THREE.Vector3(-0.04, 1.65, -0.03),
    new THREE.Vector3(0.03, 2.48, 0.02),
  ]);
  const trunkTaperGeo = trackGeo(new THREE.TubeGeometry(curvedTrunkCurve, 14, 0.28, 12, false));
  {
    const tPos = trunkTaperGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tPos.count; i++) {
      const vy = tPos.getY(i);
      const t = Math.max(0, Math.min(1, vy / 2.48));
      const cPt = curvedTrunkCurve.getPoint(t);
      const taper = 1.38 - t * 0.64;
      tPos.setXYZ(
        i,
        cPt.x + (tPos.getX(i) - cPt.x) * taper,
        vy,
        cPt.z + (tPos.getZ(i) - cPt.z) * taper,
      );
    }
    trunkTaperGeo.computeVertexNormals();
  }
  const limbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.14, 0.7, 0.04),
    new THREE.Vector3(0.42, 1.38, 0.06),
  ]);
  const limbGeo = trackGeo(new THREE.TubeGeometry(limbCurve, 10, 0.125, 8, false));
  {
    const lPos = limbGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < lPos.count; i++) {
      const vy = lPos.getY(i);
      const t = Math.max(0, Math.min(1, vy / 1.38));
      const cPt = limbCurve.getPoint(t);
      const taper = 1.2 - t * 0.52;
      lPos.setXYZ(
        i,
        cPt.x + (lPos.getX(i) - cPt.x) * taper,
        vy,
        cPt.z + (lPos.getZ(i) - cPt.z) * taper,
      );
    }
    limbGeo.computeVertexNormals();
  }
  const rootFlareGeo = trackGeo(new THREE.SphereGeometry(0.28, 10, 8));
  const treePlanterRingGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.095, 8, 22));
  treePlanterRingGeo.rotateX(Math.PI / 2);
  const treePlanterMat = ctx.trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xe6ddd0,
      toneMapped: false,
    }),
  );
  const pineTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.34, 2.2, 12));
  const birchTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.2, 3.1, 12));
  const willowTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.52, 2.5, 14));

  const shrubBaseGeo = trackGeo(createOrganicShrubGeo(0.76, 0.58, 0.64));
  const fernBladeGeo = trackGeo(createCurvedPalmFrondGeo(0.78, 0.24));
  const blossomStarGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.06, 0.06, 6));

  const buildBranchingUmbrellaTree = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    s: number,
    yaw: number,
    deepMat: THREE.Material,
    midMat: THREE.Material,
    lightMat: THREE.Material,
    wideSpread = 1.0,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    g.scale.setScalar(s);
    parent.add(g);

    arch.addCastShadow(g, 0.75, 0.65, 2.35 * wideSpread, 2.05 * wideSpread, 0.025, 0.72);

    // Subtle Bing-style rounded circular pale-stone tree-planter ring around town street trees (strictly within trunk base!)
    if (Math.abs(x) < 42 && Math.abs(z) < 42) {
      const planterRing = new THREE.Mesh(treePlanterRingGeo, treePlanterMat);
      planterRing.position.set(0, 0.085, 0);
      planterRing.receiveShadow = true;
      g.add(planterRing);
    }

    // Softly curving organic trunk + rounded bulbous buttress roots (zero pointy cones!)
    const trunk = new THREE.Mesh(trunkTaperGeo, mats.barkMat);
    trunk.castShadow = true;
    g.add(trunk);

    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + 0.35;
      const rootMesh = new THREE.Mesh(rootFlareGeo, mats.barkMat);
      rootMesh.position.set(Math.cos(ra) * 0.26, 0.14, Math.sin(ra) * 0.26);
      rootMesh.scale.set(1.15, 0.62, 0.95);
      rootMesh.rotation.y = -ra;
      g.add(rootMesh);
    }

    // 3 gracefully curved organic Y-limbs reaching outward into the broad umbrella canopy
    const limbAngles = [0.2, 2.35, 4.4];
    limbAngles.forEach((la) => {
      const limb = new THREE.Mesh(limbGeo, mats.barkMat);
      limb.position.set(0, 1.96, 0);
      limb.rotation.y = la;
      g.add(limb);
    });

    // Broad layered scalloped umbrella foliage pads (iconic Bluey Queensland Poinciana / Jacaranda!)
    const pad0 = new THREE.Mesh(umbrellaWideGeo, deepMat);
    pad0.position.set(0, 2.86, 0);
    pad0.scale.set(1.08 * wideSpread, 0.92, 1.02 * wideSpread);
    g.add(pad0);

    const pad1 = new THREE.Mesh(umbrellaMidGeo, midMat);
    pad1.position.set(-0.68 * wideSpread, 3.22, 0.36 * wideSpread);
    pad1.rotation.y = 0.7;
    pad1.scale.set(1.05 * wideSpread, 0.96, 1.0 * wideSpread);
    g.add(pad1);

    const pad2 = new THREE.Mesh(umbrellaMidGeo, midMat);
    pad2.position.set(0.76 * wideSpread, 3.12, -0.34 * wideSpread);
    pad2.rotation.y = 1.9;
    pad2.scale.set(0.96 * wideSpread, 0.9, 1.02 * wideSpread);
    g.add(pad2);

    const padTop = new THREE.Mesh(umbrellaTopGeo, lightMat);
    padTop.position.set(-0.12, 3.68, -0.1);
    padTop.rotation.y = 2.6;
    padTop.scale.set(1.12 * wideSpread, 0.92, 1.08 * wideSpread);
    g.add(padTop);
    return g;
  };

  const buildPineCedarTree = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    s: number,
    yaw: number,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    g.scale.setScalar(s);
    parent.add(g);

    arch.addCastShadow(g, 0.72, 0.62, 1.75, 1.55, 0.025, 0.72);

    const trunk = new THREE.Mesh(pineTrunkGeo, mats.barkMat);
    trunk.position.set(0, 1.08, 0);
    g.add(trunk);

    const tiers: Array<[THREE.BufferGeometry, THREE.Material, number, number]> = [
      [pineTier1Geo, mats.pineDeepMat, 1.75, 0.0],
      [pineTier2Geo, mats.pineDeepMat, 2.68, 0.48],
      [pineTier3Geo, mats.pineLightMat, 3.56, 0.95],
      [pineTier4Geo, mats.pineLightMat, 4.38, 1.45],
    ];
    for (const [geo, mat, ty, rot] of tiers) {
      const m = new THREE.Mesh(geo, mat);
      m.position.y = ty;
      m.rotation.y = rot;
      g.add(m);
    }
    return g;
  };

  const buildCoastalPalmTree = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    s: number,
    yaw: number,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    g.scale.setScalar(s);
    parent.add(g);

    arch.addCastShadow(g, 0.95, 0.8, 1.75, 1.45, 0.025, 0.66);

    // Gracefully curved segmented trunk leaning slightly toward the sea breeze
    const leanX = 0.85;
    const h = 4.65;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.25, h * 0.34, 0.14),
      new THREE.Vector3(leanX * 0.72, h * 0.68, 0.18),
      new THREE.Vector3(leanX, h, 0.08),
    ]);
    const trunkGeo = trackGeo(new THREE.TubeGeometry(curve, 16, 0.21, 10, false));
    // Taper trunk upward cleanly
    const pos = trunkGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vy = pos.getY(i);
      const t = Math.max(0, Math.min(1, vy / h));
      const cPt = curve.getPoint(t);
      const taper = 1.28 - t * 0.55;
      pos.setXYZ(
        i,
        cPt.x + (pos.getX(i) - cPt.x) * taper,
        vy,
        cPt.z + (pos.getZ(i) - cPt.z) * taper,
      );
    }
    trunkGeo.computeVertexNormals();
    g.add(new THREE.Mesh(trunkGeo, mats.barkMat));

    const crown = new THREE.Group();
    crown.position.set(leanX, h, 0.08);
    g.add(crown);

    // Coconuts nestled beneath the fronds
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2;
      const nut = new THREE.Mesh(palmCoconutGeo, mats.darkWoodMat);
      nut.position.set(Math.cos(ca) * 0.22, -0.14, Math.sin(ca) * 0.22);
      crown.add(nut);
    }

    // 8 curved radiating feather palm fronds in 2 natural whorls
    for (let f = 0; f < 8; f++) {
      const fa = (f / 8) * Math.PI * 2 + (f % 2) * 0.18;
      const frond = new THREE.Mesh(palmFrondGeo, f % 2 === 0 ? mats.palmFrondMat : mats.leafLightMat);
      frond.rotation.y = fa;
      frond.rotation.x = f % 2 === 0 ? -0.16 : 0.12;
      frond.scale.setScalar(f % 2 === 0 ? 1.04 : 0.88);
      crown.add(frond);
    }
    return g;
  };

  const buildWeepingWillowTree = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    s: number,
    yaw: number,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    g.scale.setScalar(s);
    parent.add(g);

    arch.addCastShadow(g, 0.82, 0.72, 2.35, 2.15, 0.025, 0.74);

    const trunk = new THREE.Mesh(willowTrunkGeo, mats.barkMat);
    trunk.position.set(0, 1.22, 0);
    g.add(trunk);

    const topCap = new THREE.Mesh(umbrellaWideGeo, mats.willowMat);
    topCap.position.set(0, 2.95, 0);
    topCap.scale.set(1.12, 1.25, 1.12);
    g.add(topCap);

    const topHighlight = new THREE.Mesh(umbrellaMidGeo, mats.leafLightMat);
    topHighlight.position.set(-0.15, 3.65, -0.1);
    topHighlight.scale.set(1.0, 1.05, 1.0);
    g.add(topHighlight);

    // 12 cascading curtain tendrils hanging gracefully around the outer rim!
    for (let d = 0; d < 12; d++) {
      const da = (d / 12) * Math.PI * 2;
      const rad = 1.38 + (d % 2) * 0.28;
      const ribbon = new THREE.Mesh(willowRibbonGeo, d % 2 === 0 ? mats.willowMat : mats.leafMidMat);
      ribbon.position.set(Math.cos(da) * rad, 3.05 + (d % 3) * 0.16, Math.sin(da) * rad);
      ribbon.rotation.y = -da + Math.PI * 0.5;
      ribbon.scale.set(1.0 + (d % 2) * 0.2, 0.85 + (d % 3) * 0.14, 1);
      g.add(ribbon);
    }
    return g;
  };

  const buildItalianCypress = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    s: number,
    yaw: number,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    g.scale.setScalar(s);
    parent.add(g);

    arch.addCastShadow(g, 0.55, 0.45, 0.95, 0.88, 0.025, 0.68);

    const stem = new THREE.Mesh(pineTrunkGeo, mats.darkWoodMat);
    stem.position.set(0, 0.55, 0);
    stem.scale.set(0.65, 0.55, 0.65);
    g.add(stem);

    const spire = new THREE.Mesh(cypressGeo, mats.cypressMat);
    spire.position.set(0, 0.65, 0);
    g.add(spire);
    return g;
  };

  const buildBirchTree = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    s: number,
    yaw: number,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    g.scale.setScalar(s);
    parent.add(g);

    arch.addCastShadow(g, 0.62, 0.55, 1.45, 1.35, 0.025, 0.66);

    // Twin graceful cream-white birch trunks
    const t1 = new THREE.Mesh(birchTrunkGeo, mats.birchBarkMat);
    t1.position.set(-0.12, 1.52, 0);
    t1.rotation.z = 0.06;
    g.add(t1);

    const t2 = new THREE.Mesh(birchTrunkGeo, mats.birchBarkMat);
    t2.position.set(0.18, 1.36, 0.1);
    t2.rotation.z = -0.1;
    t2.scale.set(0.82, 0.88, 0.82);
    g.add(t2);

    // Airy tiered golden-green birch foliage sprays
    const tiers: Array<[number, number, number, number]> = [
      [-0.45, 2.75, 0.18, 0.96],
      [0.52, 2.95, -0.15, 0.9],
      [-0.1, 3.65, 0.06, 1.06],
      [0.12, 4.32, -0.04, 0.78],
    ];
    tiers.forEach(([cx, cy, cz, cs], i) => {
      const m = new THREE.Mesh(birchCrownGeo, i % 2 === 0 ? mats.birchLeafMat : mats.leafLightMat);
      m.position.set(cx, cy, cz);
      m.rotation.y = i * 1.1;
      m.scale.setScalar(cs);
      g.add(m);
    });
    return g;
  };

  const addTree = (parent: THREE.Object3D, spec: TownTreePlacement): THREE.Group => {
    const yaw = spec.yaw ?? 0;
    switch (spec.species) {
      case 'jacaranda':
        return buildBranchingUmbrellaTree(
          parent,
          spec.x,
          spec.z,
          spec.scale,
          yaw,
          mats.jacarandaMat,
          mats.jacarandaMat,
          mats.jacarandaLightMat,
          1.12,
        );
      case 'flame_coral':
        return buildBranchingUmbrellaTree(
          parent,
          spec.x,
          spec.z,
          spec.scale,
          yaw,
          mats.flameCoralMat,
          mats.flameCoralMat,
          mats.tabebuyaMat,
          1.15,
        );
      case 'sakura_pink':
        return buildBranchingUmbrellaTree(
          parent,
          spec.x,
          spec.z,
          spec.scale,
          yaw,
          mats.sakuraMat,
          mats.sakuraMat,
          mats.flowerWhiteMat,
          1.0,
        );
      case 'tabebuya_gold':
        return buildBranchingUmbrellaTree(
          parent,
          spec.x,
          spec.z,
          spec.scale,
          yaw,
          mats.tabebuyaMat,
          mats.tabebuyaMat,
          mats.flowerYellowMat,
          1.05,
        );
      case 'pine_cedar':
        return buildPineCedarTree(parent, spec.x, spec.z, spec.scale, yaw);
      case 'coastal_palm':
        return buildCoastalPalmTree(parent, spec.x, spec.z, spec.scale, yaw);
      case 'weeping_willow':
        return buildWeepingWillowTree(parent, spec.x, spec.z, spec.scale, yaw);
      case 'italian_cypress':
        return buildItalianCypress(parent, spec.x, spec.z, spec.scale, yaw);
      case 'birch_grove':
        return buildBirchTree(parent, spec.x, spec.z, spec.scale, yaw);
      case 'poinciana_green':
      default:
        return buildBranchingUmbrellaTree(
          parent,
          spec.x,
          spec.z,
          spec.scale,
          yaw,
          mats.leafDeepMat,
          mats.leafMidMat,
          mats.leafLightMat,
          1.14,
        );
    }
  };

  /**
   * Builds sculpted, non-ball organic flowering garden shrubs + radiating fern fronds!
   */
  const addOrganicFloweringHedge = (
    parent: THREE.Object3D,
    hx: number,
    hz: number,
    span: number,
    height: number,
    seed: number,
  ) => {
    const rand = mulberry32(seed);
    const g = new THREE.Group();
    g.position.set(hx, 0, hz);
    parent.add(g);

    arch.addCastShadow(g, 0.24, 0.2, span * 0.62, 0.64, 0.026, 0.66);

    const flowers = [mats.flowerPinkMat, mats.flowerYellowMat, mats.flowerWhiteMat];
    const offsets = [-span * 0.34, 0, span * 0.34];
    offsets.forEach((ox, idx) => {
      const m = new THREE.Mesh(shrubBaseGeo, idx === 1 ? mats.leafMidMat : mats.leafDeepMat);
      m.position.set(ox, 0.04, (idx === 1 ? -0.06 : 0.05));
      m.rotation.y = rand() * Math.PI * 2;
      const sc = idx === 1 ? 1.06 : 0.88;
      m.scale.set(sc * 0.96, height * (idx === 1 ? 1.15 : 0.94), sc * 0.86);
      g.add(m);
    });

    // Radiating feathery fern fronds peeking out of the shrub base
    for (let f = 0; f < 4; f++) {
      const fa = (f / 4) * Math.PI * 2 + 0.45;
      const fern = new THREE.Mesh(fernBladeGeo, mats.leafLightMat);
      fern.position.set((f - 1.5) * span * 0.22, 0.14, 0);
      fern.rotation.y = fa;
      fern.rotation.x = -0.18;
      g.add(fern);
    }

    // Dainty star-shaped flower blooms dotted atop the scalloped foliage
    for (let b = 0; b < 5; b++) {
      const bx = (b - 2) * (span * 0.21);
      const bz = (b % 2 === 0 ? 0.28 : -0.22);
      const bloom = new THREE.Mesh(blossomStarGeo, flowers[(seed + b) % flowers.length]);
      bloom.position.set(bx, height * (0.52 + (b % 2) * 0.14), bz);
      bloom.rotation.set(0.25, b * 0.9, 0.15);
      g.add(bloom);
    }
  };

  return {
    addTree,
    addOrganicFloweringHedge,
    umbrellaWideGeo,
    umbrellaMidGeo,
    umbrellaTopGeo,
  };
}
