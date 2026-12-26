import * as THREE from 'three';

export interface PlumpCushionOptions {
  /** Extra outward pillow puff along each axis (0..0.35, default 0.14). */
  puff?: number;
  /** Gentle upward arch across the top center (world units, default 0). */
  crownArch?: number;
  /** Number of soft upholstered button-tuft dimples along X (0..5, default 0). */
  tuftCount?: number;
  /** Depth of each button tuft dimple (world units, default 0.032). */
  tuftDepth?: number;
  /** Narrowing ratio toward the top edge (0..0.25, default 0.04). */
  taperTop?: number;
  /** Subtle inward tuck near the bottom edge (0..0.18, default 0.05). */
  bottomTuck?: number;
  /** Corner softness exponent (2.2 = pillowy, 3.2 = structured; default 2.6). */
  roundness?: number;
  /** Subdivisions [sx, sy, sz] (default [12, 8, 8]). */
  segs?: [number, number, number];
}

export interface OvalPebbleOptions {
  /** Bullnose bevel radius (default min(thickness * 0.34, 0.035)). */
  bevel?: number;
  /** Slight organic pebble asymmetry (0 = pure oval, 0.06 = handcrafted pebble; default 0.04). */
  pebbleSquircle?: number;
  /** Curve segments around perimeter (default 28). */
  curveSegments?: number;
}

export interface PleatedCurtainOptions {
  /** Number of sinusoidal vertical drape folds (default 6). */
  folds?: number;
  /** Peak-to-trough fold depth in world units (default 0.095). */
  foldDepth?: number;
  /** Normalized height [0..1] from bottom where the tieback cinches (default 0.38). */
  cinchY?: number;
  /** How tightly the tieback gathers the waist (0 = straight, 0.5 = half width; default 0.38). */
  cinchFactor?: number;
  /** Direction curtain sweeps toward the wall side (-1 left, +1 right, 0 center; default 0). */
  sweepSide?: -1 | 0 | 1;
  /** Mesh grid subdivisions [segX, segY] (default [20, 14]). */
  segs?: [number, number];
}

export interface OrganicLeafOptions {
  /** Forward downward arch droop in world units (default length * 0.32). */
  arch?: number;
  /** Crosswise upward cupping in world units (default width * 0.16). */
  cup?: number;
  /** Lengthwise and widthwise segments (default [5, 4]). */
  segs?: [number, number];
}

export type TurnedProfileKind =
  | 'baluster'
  | 'taperLeg'
  | 'lampGourd'
  | 'floorLampBase'
  | 'stoveBody'
  | 'ceramicVase'
  | 'newelPost'
  | 'pleatedShade'
  | 'cuppedBowl';

/**
 * Smoothly blends a subdivided box into a plush, pillowed, hand-sewn upholstery
 * cushion with rounded edges, domed faces, optional crown arch, and button tufts.
 * Geometry stays centered at origin with bounded segment counts for smooth 60fps.
 */
export function createPlumpCushionGeometry(
  w: number,
  h: number,
  d: number,
  opts: PlumpCushionOptions = {}
): THREE.BufferGeometry {
  const puff = opts.puff ?? 0.14;
  const crownArch = opts.crownArch ?? 0;
  const tuftCount = Math.max(0, Math.min(5, Math.round(opts.tuftCount ?? 0)));
  const tuftDepth = opts.tuftDepth ?? 0.032;
  const taperTop = opts.taperTop ?? 0.04;
  const bottomTuck = opts.bottomTuck ?? 0.05;
  const roundness = opts.roundness ?? 2.6;
  const [sx, sy, sz] = opts.segs ?? [12, 8, 8];

  const geo = new THREE.BoxGeometry(w, h, d, sx, sy, sz);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = Math.max(w * 0.5, 1e-4);
  const halfH = Math.max(h * 0.5, 1e-4);
  const halfD = Math.max(d * 0.5, 1e-4);

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / halfW; // -1..1
    const uy = pos.getY(i) / halfH; // -1..1
    const uz = pos.getZ(i) / halfD; // -1..1

    // Superellipsoid soft-rounding: turns sharp 90-degree box edges into sewn rounded seams
    const ax = Math.abs(ux);
    const ay = Math.abs(uy);
    const az = Math.abs(uz);
    const lp = Math.pow(
      Math.pow(ax, roundness) + Math.pow(ay, roundness) + Math.pow(az, roundness),
      1 / roundness
    );
    // Map cube boundary (max(|u|)=1) smoothly onto soft rounded superellipsoid while preserving full volume
    const maxAxis = Math.max(ax, ay, az, 1e-4);
    const edgeRoundScale = maxAxis / Math.max(lp, 1e-4);
    const blend = 0.72; // 72% superellipsoid softness keeps cozy fullness without turning into a sphere
    const s = 1 - blend + blend * edgeRoundScale;

    let nx = ux * s;
    let ny = uy * s;
    let nz = uz * s;

    // Plush pillow dome puff on the center of each face
    const domeY = Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5);
    const domeZ = Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.5);
    const domeX = Math.cos(ny * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5);

    ny += Math.sign(uy) * Math.max(0, domeY) * puff * 0.78;
    nz += Math.sign(uz) * Math.max(0, domeZ) * puff * 0.85;
    nx += Math.sign(ux) * Math.max(0, domeX) * puff * 0.42;

    // Gentle top taper & cozy bottom tuck
    const topFactor = Math.max(0, ny);
    const botFactor = Math.max(0, -ny);
    nx *= 1 - topFactor * taperTop - botFactor * bottomTuck;
    nz *= 1 - botFactor * (bottomTuck * 0.75);

    let x = nx * halfW;
    let y = ny * halfH;
    let z = nz * halfD;

    // Optional arched storybook crown along the top edge (ideal for sofa & armchair backs)
    if (crownArch !== 0) {
      const topMask = Math.max(0, (uy + 0.35) / 1.35);
      const archCurve = Math.cos(ux * Math.PI * 0.5);
      y += crownArch * Math.max(0, archCurve) * topMask * topMask;
    }

    // Optional soft upholstered button tufts on the front (+Z) face
    if (tuftCount > 0 && uz > 0.25) {
      const frontMask = Math.min(1, (uz - 0.25) / 0.55);
      for (let t = 0; t < tuftCount; t++) {
        const tx = tuftCount === 1 ? 0 : -0.58 + (1.16 * t) / (tuftCount - 1);
        const dx = (ux - tx) * (halfW / Math.max(halfH, 0.15));
        const dy = (uy - 0.08) * 1.15;
        const r2 = dx * dx + dy * dy;
        const dimple = Math.exp(-r2 * 5.2);
        z -= dimple * tuftDepth * frontMask;
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Plump sewn throw pillow with softly pinched perimeter seams, puffed center,
 * and cute rounded corner "ears" like animated stop-motion cushions in Bing.
 */
export function createSquishyPillowGeometry(
  w: number,
  h: number,
  d: number,
  segs: [number, number, number] = [10, 10, 6]
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, segs[0], segs[1], segs[2]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = Math.max(w * 0.5, 1e-4);
  const halfH = Math.max(h * 0.5, 1e-4);
  const halfD = Math.max(d * 0.5, 1e-4);

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / halfW;
    const uy = pos.getY(i) / halfH;
    const uz = pos.getZ(i) / halfD;

    // Slight waist pinch along edges so corners softly flare like a real sewn cushion
    const cornerFlare = 1 + 0.085 * ux * ux * uy * uy - 0.04 * (1 - ux * ux) * (1 - uy * uy);
    // Seam pinch: thickness smoothly narrows toward the sewn outer border
    const edgeFactor = Math.max(0, Math.cos(ux * Math.PI * 0.48)) * Math.max(0, Math.cos(uy * Math.PI * 0.48));
    const seamThickness = 0.24 + 0.98 * Math.pow(edgeFactor, 0.65);

    const x = ux * halfW * cornerFlare;
    const y = uy * halfH * cornerFlare;
    const z = uz * halfD * seamThickness;

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Classic Bing / British cottage scrolled club armrest: a plush rounded bolster
 * roll on top seamlessly flowing into a gently tucked curved lower arm flank.
 * Centered at origin with length along Z (`depth`), total height `height`, width ~`radius * 2`.
 */
export function createRolledArmrestGeometry(
  radius: number,
  depth: number,
  height: number,
  segs: [number, number, number] = [10, 10, 10]
): THREE.BufferGeometry {
  const w = Math.max(radius * 2, 0.06);
  const geo = new THREE.BoxGeometry(w, height, depth, segs[0], segs[1], segs[2]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = w * 0.5;
  const halfH = Math.max(height * 0.5, 1e-4);
  const halfD = Math.max(depth * 0.5, 1e-4);

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / halfW; // -1..1
    const uy = pos.getY(i) / halfH; // -1..1
    const uz = pos.getZ(i) / halfD; // -1..1

    // Cross-section profile: wide circular bolster roll on upper half, softly tucked waist below
    const tY = Math.max(0, Math.min(1, (uy + 1) * 0.5)); // 0 bottom .. 1 top
    let widthScale = 0.78 + 0.30 * Math.sin(Math.pow(tY, 0.85) * Math.PI * 0.78);
    // Smoothly round top bolster dome
    const topCap = Math.max(0, (uy - 0.35) / 0.65);
    widthScale *= 1 - 0.26 * topCap * topCap;

    // Soft superellipsoid front/back & vertical rounding
    const rXZ = Math.pow(Math.pow(Math.abs(ux), 2.4) + Math.pow(Math.abs(uz), 2.8), 1 / 2.6);
    const maxXZ = Math.max(Math.abs(ux), Math.abs(uz), 1e-4);
    const capRound = 0.48 + 0.52 * (maxXZ / Math.max(rXZ, 1e-4));

    const frontScrollLift = Math.max(0, uz - 0.55) * 0.08 * Math.sin(tY * Math.PI);
    const bolsterDomeY = Math.cos(ux * Math.PI * 0.5) * 0.11 * Math.max(0, uy);

    const x = ux * halfW * widthScale * capRound;
    const y = (uy + bolsterDomeY) * halfH + frontScrollLift * halfH;
    const z = uz * halfD * (0.94 + 0.06 * Math.cos(ux * Math.PI * 0.5)) * (0.95 + 0.05 * Math.cos(uy * Math.PI * 0.45));

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Organic oval / soft-pebble tabletop or hearth slab with smooth multi-segment
 * bullnose beveled edges, lying horizontally on XZ (centered at Y = 0).
 */
export function createOvalPebbleSlabGeometry(
  rx: number,
  rz: number,
  thickness: number,
  opts: OvalPebbleOptions = {}
): THREE.BufferGeometry {
  const bevel = Math.min(opts.bevel ?? Math.min(thickness * 0.34, 0.032), thickness * 0.42, rx * 0.25, rz * 0.25);
  const squircle = opts.pebbleSquircle ?? 0.04;
  const curveSegments = opts.curveSegments ?? 28;

  const innerRx = Math.max(0.02, rx - bevel);
  const innerRz = Math.max(0.02, rz - bevel);
  const coreDepth = Math.max(0.005, thickness - bevel * 2);

  const shape = new THREE.Shape();
  for (let i = 0; i <= curveSegments; i++) {
    const theta = (i / curveSegments) * Math.PI * 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    // Slight squircle/pebble warmth makes ovals feel handcrafted rather than CAD ellipses
    const pebbleBoost = 1 + squircle * Math.cos(theta * 4) * 0.45 + squircle * 0.22 * Math.sin(theta * 3);
    const px = c * innerRx * pebbleBoost;
    const py = s * innerRz * pebbleBoost;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments,
  });

  // Rotate from XY extrusion to horizontal XZ slab centered at Y=0
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -coreDepth * 0.5, 0);

  // Normalize UVs cleanly into [0..1] based on XZ bounds so procedural wood/stone maps seamlessly
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const spanX = Math.max(rx * 2, 1e-4);
  const spanZ = Math.max(rz * 2, 1e-4);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / spanX + 0.5, pos.getZ(i) / spanZ + 0.5);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Draped fabric curtain panel with sinusoidal vertical pleats, graceful tieback
 * waist cinch, and softly flared lower hem. Centered at origin facing +Z.
 */
export function createPleatedCurtainGeometry(
  width: number,
  height: number,
  opts: PleatedCurtainOptions = {}
): THREE.BufferGeometry {
  const folds = opts.folds ?? 6;
  const foldDepth = opts.foldDepth ?? 0.095;
  const cinchY = opts.cinchY ?? 0.38;
  const cinchFactor = opts.cinchFactor ?? 0.38;
  const sweepSide = opts.sweepSide ?? 0;
  const [segX, segY] = opts.segs ?? [20, 14];

  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = Math.max(width * 0.5, 1e-4);
  const halfH = Math.max(height * 0.5, 1e-4);

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / halfW; // -1..1
    const uy = pos.getY(i) / halfH; // -1..1
    const tY = (uy + 1) * 0.5; // 0 bottom .. 1 top

    // Gaussian tieback gather around cinchY
    const dCinch = (tY - cinchY) / 0.24;
    const gather = Math.exp(-dCinch * dCinch);
    const widthScale = 1 - cinchFactor * gather + 0.10 * (1 - tY) * (1 - gather);

    // Side sweep pulls the pinched waist gently toward the outer window jamb
    const sweepOffset = sweepSide * width * 0.26 * gather;

    // Sinusoidal pleats deepen subtly below the header rod and billow near the hem
    const pleatPhase = (ux * 0.5 + 0.5) * folds * Math.PI * 2;
    const pleatAmp = foldDepth * (0.58 + 0.42 * (1 - tY * 0.65)) * (1 - 0.28 * gather);
    const forwardBillow = Math.sin(tY * Math.PI) * 0.035 + 0.03 * gather;

    const x = ux * halfW * widthScale + sweepOffset;
    const y = uy * halfH;
    const z = Math.sin(pleatPhase) * pleatAmp + forwardBillow;

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Cozy knitted/ribbed round floor pouf (like Bing's living room ottoman):
 * flattened resting underside, gentle pumpkin-like knit lobes, and soft top center dimple.
 * Sits on Y = 0 and rises to Y = height.
 */
export function createTuftedPoufGeometry(
  radius: number,
  height: number,
  ribs = 12
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, Math.max(16, ribs * 2), 14);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const sx = pos.getX(i);
    const sy = pos.getY(i);
    const sz = pos.getZ(i);

    const angle = Math.atan2(sz, sx);
    const horizR = Math.hypot(sx, sz);

    // Soft radial knit ribs fade out smoothly at the very poles
    const ribWave = 1 + 0.048 * Math.cos(angle * ribs) * Math.pow(horizR, 1.3);
    // Slight plush belly bulge around mid-height
    const belly = 1 + 0.07 * (1 - sy * sy);

    let yNorm = sy;
    // Flatten underside softly so it rests snugly on the rug
    if (yNorm < -0.58) {
      yNorm = -0.58 + (yNorm + 0.58) * 0.28;
    }
    // Gentle button tuft dimple at the top center
    if (yNorm > 0.62) {
      const centerMask = Math.max(0, 1 - horizR * 1.9);
      yNorm -= 0.14 * centerMask * centerMask;
    }

    const x = sx * radius * ribWave * belly;
    const z = sz * radius * ribWave * belly;
    const y = ((yNorm + 0.70) / 1.70) * height;

    pos.setXYZ(i, x, Math.max(0, y), z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Gracefully arched, tapered, gently cupped botanical leaf blade.
 * Stem attaches at origin (0, 0, 0) and blade extends outward along +Z.
 */
export function createOrganicLeafBladeGeometry(
  length: number,
  width: number,
  opts: OrganicLeafOptions = {}
): THREE.BufferGeometry {
  const arch = opts.arch ?? length * 0.30;
  const cup = opts.cup ?? width * 0.15;
  const [segL, segW] = opts.segs ?? [5, 4];

  const geo = new THREE.PlaneGeometry(width, length, segW, segL);
  // PlaneGeometry lies in XY; remap so Y becomes lengthwise t in [0..1] along +Z
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = Math.max(width * 0.5, 1e-4);
  const halfL = Math.max(length * 0.5, 1e-4);

  for (let i = 0; i < pos.count; i++) {
    const ux = Math.max(-1, Math.min(1, pos.getX(i) / halfW)); // -1..1 across blade width
    const t = Math.max(0, Math.min(1, (pos.getY(i) / halfL + 1) * 0.5)); // 0 stem .. 1 tip

    // Botanical almond/monstera-leaf width silhouette: slender petiole -> plump mid-blade -> soft pointed tip
    const bladeProfile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const localX = ux * halfW * (0.10 + 0.90 * bladeProfile);

    // Parabolic arch: rises gently from stem then droops gracefully toward tip
    const archY = Math.sin(t * Math.PI * 0.82) * arch * 0.65 - Math.pow(t, 2.2) * arch * 0.55;
    // Crosswise V-cupping creates realistic light catch along the midrib
    const cupY = Math.abs(ux) * cup * bladeProfile;

    const localZ = t * length;
    pos.setXYZ(i, localX, archY + cupY, localZ);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Pure lathe profile generator returning [radius, y] control points for
 * handcrafted turned wood, ceramic lamps, cottage stove bodies, and balustrades.
 */
export function createTurnedWoodProfile(
  kind: TurnedProfileKind,
  height: number,
  maxRadius: number
): Array<[number, number]> {
  const h = Math.max(height, 0.02);
  const r = Math.max(maxRadius, 0.008);

  switch (kind) {
    case 'baluster':
      // Classic British cottage stair spindle: square-collar foot -> soft vase belly -> slender neck -> beaded collar
      return [
        [r * 0.72, 0],
        [r * 0.76, h * 0.08],
        [r * 0.55, h * 0.14],
        [r * 0.95, h * 0.28],
        [r * 1.0, h * 0.36],
        [r * 0.72, h * 0.50],
        [r * 0.48, h * 0.68],
        [r * 0.68, h * 0.78],
        [r * 0.46, h * 0.85],
        [r * 0.74, h * 0.93],
        [r * 0.72, h],
      ];

    case 'taperLeg':
      // Mid-century / storybook splayed turned oak furniture leg with softly rounded foot tip
      return [
        [r * 0.16, 0],
        [r * 0.46, h * 0.03],
        [r * 0.54, h * 0.12],
        [r * 0.72, h * 0.45],
        [r * 0.92, h * 0.84],
        [r * 1.0, h * 0.96],
        [r * 0.96, h],
      ];

    case 'lampGourd':
      // Plump handcrafted turned ceramic gourd table-lamp base
      return [
        [r * 0.56, 0],
        [r * 0.62, h * 0.06],
        [r * 0.92, h * 0.24],
        [r * 1.0, h * 0.42],
        [r * 0.82, h * 0.62],
        [r * 0.44, h * 0.78],
        [r * 0.34, h * 0.88],
        [r * 0.42, h * 0.95],
        [r * 0.24, h],
      ];

    case 'floorLampBase':
      // Weighted stepped wooden floor-lamp foot with gentle ogee molding
      return [
        [r * 0.98, 0],
        [r * 1.0, h * 0.16],
        [r * 0.86, h * 0.34],
        [r * 0.64, h * 0.56],
        [r * 0.46, h * 0.76],
        [r * 0.28, h * 0.92],
        [r * 0.22, h],
      ];

    case 'stoveBody':
      // Cozy British cottage pot-belly cast-iron wood stove
      return [
        [r * 0.76, 0],
        [r * 0.88, h * 0.08],
        [r * 0.96, h * 0.24],
        [r * 1.0, h * 0.48],
        [r * 0.95, h * 0.70],
        [r * 0.82, h * 0.84],
        [r * 0.90, h * 0.89],
        [r * 0.68, h * 0.96],
        [r * 0.34, h],
      ];

    case 'ceramicVase':
      // Soft rounded pastel studio pottery bud vase
      return [
        [r * 0.48, 0],
        [r * 0.62, h * 0.08],
        [r * 0.96, h * 0.30],
        [r * 1.0, h * 0.46],
        [r * 0.74, h * 0.68],
        [r * 0.42, h * 0.82],
        [r * 0.48, h * 0.94],
        [r * 0.54, h],
      ];

    case 'newelPost':
      // Sturdy turned oak staircase newel post topped with a rounded cottage acorn finial
      return [
        [r * 0.84, 0],
        [r * 0.86, h * 0.12],
        [r * 0.72, h * 0.22],
        [r * 0.82, h * 0.52],
        [r * 0.76, h * 0.74],
        [r * 0.94, h * 0.80],
        [r * 0.64, h * 0.85],
        [r * 1.0, h * 0.92],
        [r * 0.76, h * 0.97],
        [r * 0.18, h],
      ];

    case 'pleatedShade':
      // Gently flared curved cottage fabric lampshade (open top & bottom)
      return [
        [r * 1.0, 0],
        [r * 0.96, h * 0.18],
        [r * 0.86, h * 0.52],
        [r * 0.72, h * 0.84],
        [r * 0.62, h],
      ];

    case 'cuppedBowl':
      // Hand-thrown ceramic bowl / teacup profile
      return [
        [r * 0.46, 0],
        [r * 0.56, h * 0.10],
        [r * 0.86, h * 0.42],
        [r * 0.98, h * 0.78],
        [r * 1.0, h],
      ];
  }
}

/**
 * Convenience wrapper building a smooth LatheGeometry from a TurnedProfileKind.
 */
export function createTurnedLatheGeometry(
  kind: TurnedProfileKind,
  height: number,
  maxRadius: number,
  radialSegments = 16
): THREE.BufferGeometry {
  const pts = createTurnedWoodProfile(kind, height, maxRadius).map(
    ([rad, y]) => new THREE.Vector2(rad, y)
  );
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth rounded-top arched panel (for arched oak headboards, plaster alcoves,
 * and cottage fireplace surrounds) with bullnose bevels and clean UVs.
 * Centered horizontally on X, bottom resting at Y = 0, centered on Z.
 */
export function createArchedPanelGeometry(
  width: number,
  height: number,
  depth: number,
  archHeight = width * 0.28,
  bevel = 0.025
): THREE.BufferGeometry {
  const b = Math.min(bevel, depth * 0.42, width * 0.15, height * 0.15);
  const halfW = Math.max(0.04, width * 0.5 - b);
  const straightH = Math.max(0.04, height - archHeight - b * 2);
  const effectiveArchH = Math.max(0.02, Math.min(archHeight, height * 0.55));
  const coreD = Math.max(0.01, depth - b * 2);

  const shape = new THREE.Shape();
  shape.moveTo(-halfW, b);
  shape.lineTo(halfW, b);
  shape.lineTo(halfW, b + straightH);
  // Smooth elliptical arch across the top
  const segs = 18;
  for (let i = 1; i <= segs; i++) {
    const theta = (i / segs) * Math.PI;
    const x = Math.cos(theta) * halfW;
    const y = b + straightH + Math.sin(theta) * effectiveArchH;
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreD,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: b,
    bevelThickness: b,
  });
  geo.translate(0, 0, -coreD * 0.5);

  // Normalize UVs smoothly into [0..1]
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const spanX = Math.max(width, 1e-4);
  const spanY = Math.max(height, 1e-4);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / spanX + 0.5, pos.getY(i) / spanY);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export type BingBoxSculptStyle =
  | 'wall_or_slab'
  | 'plump_cushion'
  | 'turned_leg'
  | 'rounded_tabletop'
  | 'soft_furniture';

export interface BingBoxClassifyInput {
  w: number;
  h: number;
  d: number;
  /** Shader uSurfaceType value: 0 = matte, 1 = fabric, 2 = satin wood, 3 = metal. */
  surfaceType?: number;
  /** Whether the material has a 2D diffuse texture map (e.g., poster, tiled wall, rug). */
  hasMap?: boolean;
  /** Whether the material is translucent glass/water. */
  isGlass?: boolean;
}

/**
 * Pure heuristic classifier that distinguishes structural architectural walls/floors/frames
 * (which must remain crisp and flush) from furniture, cushions, tabletops, and legs across
 * all 48+ Full 3D rooms so they automatically receive soft, curved Bing-style geometry.
 */
export function classifyBingBoxStyle(input: BingBoxClassifyInput): BingBoxSculptStyle {
  const w = Math.abs(input.w);
  const h = Math.abs(input.h);
  const d = Math.abs(input.d);
  const surfaceType = input.surfaceType ?? 0;
  const hasMap = Boolean(input.hasMap);
  const isGlass = Boolean(input.isGlass);

  const minDim = Math.min(w, h, d);
  const maxDim = Math.max(w, h, d);
  const midDim = w + h + d - minDim - maxDim;

  // Keep glass panes, giant walls/floors, ultra-thin rugs/mats/papers/trim flat & crisp
  if (isGlass) return 'wall_or_slab';
  if (maxDim > 4.65) return 'wall_or_slab';
  if (minDim <= 0.048) return 'wall_or_slab';

  // Structural partition wall / floor / ceiling slab (thin in 1 axis, huge in both other axes)
  if (minDim <= 0.22 && midDim >= 1.55 && maxDim >= 1.55) {
    return 'wall_or_slab';
  }

  // Tall narrow architectural door jambs, window mullions, and wall posts stay flush against walls
  if (h > 1.70 && Math.max(w, d) <= 0.24) {
    return 'wall_or_slab';
  }

  // Long thin horizontal baseboards, dado rails, crown moldings, and curtain rods
  if (maxDim >= 2.2 && midDim <= 0.24 && minDim <= 0.12) {
    return 'wall_or_slab';
  }

  // Explicit fabric upholstery volumes (sofas, cushions, beds, pillows, plush chairs)
  if (surfaceType === 1 && minDim >= 0.085 && maxDim <= 4.4 && h >= 0.06) {
    return 'plump_cushion';
  }

  // Slender square vertical furniture legs -> turned tapered wooden legs
  if (
    !hasMap &&
    w >= 0.045 &&
    w <= 0.13 &&
    d >= 0.045 &&
    d <= 0.13 &&
    Math.abs(w - d) <= 0.025 &&
    h >= 0.22 &&
    h <= 1.55
  ) {
    return 'turned_leg';
  }

  // Horizontal tabletops, counters, benches, shelves, chair seats, and stair treads
  if (h >= 0.05 && h <= 0.18 && Math.min(w, d) >= 0.20 && Math.max(w, d) <= 4.4) {
    return 'rounded_tabletop';
  }

  // All remaining furniture, bins, cabinets, beds, desks, counters, appliances, and props
  return 'soft_furniture';
}

export interface SoftBevelBoxOptions {
  /** Subtle organic handcrafted clay/wood dome puff (0..0.12, default 0). */
  organicPuff?: number;
  /** Subdivisions along [X, Y, Z] (default [3, 3, 3], 108 tris — exact 3D bevel shoulders + analytic SDF normals). */
  segs?: [number, number, number];
}

function remapBevelAxis(u: number, halfExtent: number, radius: number, segs: number): number {
  const a = Math.abs(u);
  if (a < 1e-4) return 0;
  const sgn = u < 0 ? -1 : 1;
  const inner = Math.max(0, halfExtent - radius);

  if (segs === 3) {
    if (a < 0.67) return sgn * inner;
    return sgn * halfExtent;
  }

  if (segs === 4) {
    if (a < 0.75) return sgn * inner;
    return sgn * halfExtent;
  }

  if (segs === 6) {
    if (a < 0.50) return sgn * inner;
    if (a < 0.85) return sgn * (halfExtent - 0.34 * radius);
    return sgn * halfExtent;
  }

  const firstStop = 1 / Math.max(2, segs);
  if (a <= firstStop + 1e-4) {
    return sgn * inner * (a / firstStop);
  }
  const t = Math.max(0, Math.min(1, (a - firstStop) / (1 - firstStop)));
  return sgn * (inner + radius * Math.pow(t, 0.82));
}

/**
 * True 3D soft-beveled storybook box: smoothly rounds ALL 12 edges and ALL 8 corners
 * using bevel-clustered grid coordinates + exact 3D rounded-box SDF projection, with
 * zero-allocation analytic smooth normals and proportional per-face UVs (zero texture stretching).
 */
export function createSoftBevelBoxGeometry(
  w: number,
  h: number,
  d: number,
  bevelRadius: number,
  opts: SoftBevelBoxOptions = {}
): THREE.BufferGeometry {
  const [sx, sy, sz] = opts.segs ?? [3, 3, 3];
  const organicPuff = Math.max(0, Math.min(0.14, opts.organicPuff ?? 0));

  const safeW = Math.max(w, 0.01);
  const safeH = Math.max(h, 0.01);
  const safeD = Math.max(d, 0.01);
  const hw = safeW * 0.5;
  const hh = safeH * 0.5;
  const hd = safeD * 0.5;
  const r = Math.max(0.003, Math.min(bevelRadius, Math.min(hw, hh, hd) * 0.46));

  const geo = new THREE.BoxGeometry(safeW, safeH, safeD, sx, sy, sz);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  const innerW = Math.max(0, hw - r);
  const innerH = Math.max(0, hh - r);
  const innerD = Math.max(0, hd - r);
  const puffScale = organicPuff * Math.min(hw, hh, hd);

  for (let i = 0; i < pos.count; i++) {
    const fnx = norm.getX(i);
    const fny = norm.getY(i);
    const fnz = norm.getZ(i);

    const ux = pos.getX(i) / hw;
    const uy = pos.getY(i) / hh;
    const uz = pos.getZ(i) / hd;

    let px = remapBevelAxis(ux, hw, r, sx);
    let py = remapBevelAxis(uy, hh, r, sy);
    let pz = remapBevelAxis(uz, hd, r, sz);

    // Exact 3D SDF projection onto rounded box of radius r
    const cx = Math.max(-innerW, Math.min(innerW, px));
    const cy = Math.max(-innerH, Math.min(innerH, py));
    const cz = Math.max(-innerD, Math.min(innerD, pz));

    const dx = px - cx;
    const dy = py - cy;
    const dz = pz - cz;
    const len = Math.hypot(dx, dy, dz);

    // Analytic smooth SDF outward normal (100% seamless across all 12 seams & 8 corners!)
    let snx = fnx;
    let sny = fny;
    let snz = fnz;
    if (len > 1e-6) {
      const invLen = 1 / len;
      snx = dx * invLen;
      sny = dy * invLen;
      snz = dz * invLen;
      px = cx + snx * r;
      py = cy + sny * r;
      pz = cz + snz * r;
    }

    // Optional subtle handcrafted Bing clay/wood pillow warmth on non-textured furniture
    if (puffScale > 1e-5) {
      const nx = Math.max(-1, Math.min(1, px / hw));
      const ny = Math.max(-1, Math.min(1, py / hh));
      const nz = Math.max(-1, Math.min(1, pz / hd));
      const domeX = Math.max(0, Math.cos(ny * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5));
      const domeY = Math.max(0, Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5));
      const domeZ = Math.max(0, Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.5));
      px += Math.sign(px) * domeX * puffScale * 0.65;
      py += Math.sign(py) * domeY * puffScale * 0.85;
      pz += Math.sign(pz) * domeZ * puffScale * 0.85;
      // Blend gentle pillow dome curvature into the analytic normal for lush soft shading
      const tilt = organicPuff * 1.4;
      snx += nx * tilt * 0.45;
      sny += ny * tilt * 0.45;
      snz += nz * tilt * 0.45;
      const nLen = Math.hypot(snx, sny, snz) || 1;
      snx /= nLen;
      sny /= nLen;
      snz /= nLen;
    }

    pos.setXYZ(i, px, py, pz);
    norm.setXYZ(i, snx, sny, snz);

    // Proportional per-face UV mapping matching BoxGeometry orientation with zero bevel distortion
    if (fnz > 0.5) {
      uv.setXY(i, (px + hw) / safeW, (py + hh) / safeH);
    } else if (fnz < -0.5) {
      uv.setXY(i, (-px + hw) / safeW, (py + hh) / safeH);
    } else if (fnx > 0.5) {
      uv.setXY(i, (-pz + hd) / safeD, (py + hh) / safeH);
    } else if (fnx < -0.5) {
      uv.setXY(i, (pz + hd) / safeD, (py + hh) / safeH);
    } else if (fny > 0.5) {
      uv.setXY(i, (px + hw) / safeW, (-pz + hd) / safeD);
    } else {
      uv.setXY(i, (px + hw) / safeW, (pz + hd) / safeD);
    }
  }

  pos.needsUpdate = true;
  norm.needsUpdate = true;
  uv.needsUpdate = true;
  return geo;
}

export interface StorybookHouseBodyOptions {
  /** Generous horizontal corner rounding radius in world units (default ~0.48..0.68m). */
  cornerRadius?: number;
  /** Gentle outward barrel bow of the stucco walls (0..0.08, default 0.036). */
  wallBow?: number;
  /** Whimsical subtle inward taper toward the eaves like Bing cottages (0..0.09, default 0.038). */
  topTaper?: number;
  /** Subtle playful lean along X (-0.04..0.04, default 0). */
  leanX?: number;
  /** Grid subdivisions [sx, sy, sz] (default [8, 6, 6]). */
  segs?: [number, number, number];
}

/**
 * Handcrafted Bing-style storybook building shell: replaces sharp 90-degree rectangular
 * exterior walls with generously rounded vertical corners, softly beveled eaves/plinth
 * shoulders, subtle clay barrel bow, and gentle cottage taper — while preserving clean
 * proportional per-face UVs for stucco/clapboard textures.
 */
export function createStorybookHouseBodyGeometry(
  w: number,
  h: number,
  d: number,
  opts: StorybookHouseBodyOptions = {},
): THREE.BufferGeometry {
  const safeW = Math.max(w, 0.4);
  const safeH = Math.max(h, 0.4);
  const safeD = Math.max(d, 0.4);
  const hw = safeW * 0.5;
  const hh = safeH * 0.5;
  const hd = safeD * 0.5;

  const rHoriz = Math.max(
    0.20,
    Math.min(opts.cornerRadius ?? Math.min(safeW, safeD) * 0.135, hw * 0.34, hd * 0.34, 0.72),
  );
  const rVert = Math.max(0.12, Math.min(rHoriz * 0.46, hh * 0.24, 0.28));
  const wallBow = Math.max(0, Math.min(0.04, opts.wallBow ?? 0.016));
  const topTaper = Math.max(-0.04, Math.min(0.06, opts.topTaper ?? 0.024));
  const leanX = Math.max(-0.03, Math.min(0.03, opts.leanX ?? 0));
  const [sx, sy, sz] = opts.segs ?? [8, 6, 6];

  const geo = new THREE.BoxGeometry(safeW, safeH, safeD, sx, sy, sz);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  const innerW = Math.max(0.01, hw - rHoriz);
  const innerH = Math.max(0.01, hh - rVert);
  const innerD = Math.max(0.01, hd - rHoriz);

  for (let i = 0; i < pos.count; i++) {
    const fnx = norm.getX(i);
    const fny = norm.getY(i);
    const fnz = norm.getZ(i);

    let px = pos.getX(i);
    let py = pos.getY(i);
    let pz = pos.getZ(i);

    // Anisotropic 3D rounded-box projection: huge soft vertical corner radius + smooth roof/base shoulder
    const cx = Math.max(-innerW, Math.min(innerW, px));
    const cy = Math.max(-innerH, Math.min(innerH, py));
    const cz = Math.max(-innerD, Math.min(innerD, pz));

    const dx = (px - cx) / rHoriz;
    const dy = (py - cy) / rVert;
    const dz = (pz - cz) / rHoriz;
    const len = Math.hypot(dx, dy, dz);
    if (len > 1e-6) {
      const invLen = 1 / len;
      px = cx + dx * invLen * rHoriz;
      py = cy + dy * invLen * rVert;
      pz = cz + dz * invLen * rHoriz;
    }

    // Subtle handcrafted Bing cottage curvature: cozy tapered upper silhouette without pushing past wall-mounted windows/doors
    const tY = Math.max(0, Math.min(1, (py + hh) / safeH)); // 0 base .. 1 eaves
    const midArch = Math.sin(tY * Math.PI);
    const taperScale = 1.0 - tY * topTaper + midArch * wallBow * 0.45;
    // Keep front/back face center flush within +0.018m so doors, shutters, and flower boxes sit 100% proud
    px = Math.max(-hw - 0.02, Math.min(hw + 0.02, px * taperScale + tY * leanX * safeH));
    pz = Math.max(-hd - 0.018, Math.min(hd + 0.018, pz * taperScale));

    pos.setXYZ(i, px, py, pz);

    // Clean proportional per-face UVs so clapboard & stucco stay straight and crisp
    if (fnz > 0.5) {
      uv.setXY(i, (px + hw) / safeW, (py + hh) / safeH);
    } else if (fnz < -0.5) {
      uv.setXY(i, (-px + hw) / safeW, (py + hh) / safeH);
    } else if (fnx > 0.5) {
      uv.setXY(i, (-pz + hd) / safeD, (py + hh) / safeH);
    } else if (fnx < -0.5) {
      uv.setXY(i, (pz + hd) / safeD, (py + hh) / safeH);
    } else if (fny > 0.5) {
      uv.setXY(i, (px + hw) / safeW, (-pz + hd) / safeD);
    } else {
      uv.setXY(i, (px + hw) / safeW, (pz + hd) / safeD);
    }
  }

  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Softly rounded-corner horizontal sandstone sidewalk apron / veranda deck / entry step slab
 * with multi-segment bullnose bevels (eliminates razor-sharp 90-degree curb corners!).
 * Centered at origin in X, Y, Z.
 */
export function createRoundedApronSlabGeometry(
  w: number,
  d: number,
  h: number,
  cornerRadius = Math.min(w, d) * 0.14,
): THREE.BufferGeometry {
  const safeW = Math.max(w, 0.2);
  const safeD = Math.max(d, 0.2);
  const safeH = Math.max(h, 0.04);
  const bevel = Math.min(safeH * 0.36, 0.055, safeW * 0.12, safeD * 0.12);
  const innerW = Math.max(0.08, safeW - bevel * 2);
  const innerD = Math.max(0.08, safeD - bevel * 2);
  const hw = innerW * 0.5;
  const hd = innerD * 0.5;
  const cr = Math.max(0.04, Math.min(cornerRadius, hw * 0.85, hd * 0.85));
  const coreH = Math.max(0.01, safeH - bevel * 2);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + cr, -hd);
  shape.lineTo(hw - cr, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + cr);
  shape.lineTo(hw, hd - cr);
  shape.quadraticCurveTo(hw, hd, hw - cr, hd);
  shape.lineTo(-hw + cr, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - cr);
  shape.lineTo(-hw, -hd + cr);
  shape.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreH,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -coreH * 0.5, 0);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / safeW + 0.5, pos.getZ(i) / safeD + 0.5);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export interface CurvedRoofGeometries {
  gableGeo: THREE.BufferGeometry;
  roofShellGeo: THREE.BufferGeometry;
  frontTrimGeo: THREE.BufferGeometry;
  backTrimGeo: THREE.BufferGeometry;
}

/**
 * Builds a soft, curved Bing-style storybook roof assembly:
 * - Convex-arched gable infill with gently rounded ridge crest (zero sharp triangle point!)
 * - Continuous curved barrel/bell-arch tiled roof shell with thick rolled eaves overhang
 * - Matching curved front & back rolled fascia trim bands
 */
export function createCurvedStorybookRoofGeometries(
  w: number,
  d: number,
  ridgeH: number,
  overhang = 0.55,
  archBulge = 0.24,
): CurvedRoofGeometries {
  const halfW = Math.max(0.3, w * 0.5);
  const safeD = Math.max(0.3, d);
  const safeH = Math.max(0.35, ridgeH);
  const ov = Math.max(0.12, overhang);
  const roofDepth = safeD + ov * 1.45;
  const shellThick = 0.26;
  const bulge = Math.max(0.08, Math.min(0.38, archBulge));

  // Sample smooth arched storybook roof profile from left eave (-spanX) -> rounded peak -> right eave (+spanX)
  const sampleArchY = (uNorm: number, h: number): number => {
    // uNorm in [-1..1]; blends gentle convex dome with classic cottage slope so eaves sweep smoothly and peak is rounded!
    const a = Math.min(1, Math.abs(uNorm));
    const smoothDome = Math.cos(a * Math.PI * 0.5);
    const classicPitch = 1 - Math.pow(a, 1.38);
    return h * (classicPitch * (1 - bulge) + smoothDome * bulge);
  };

  // 1. Solid arched gable infill with soft rounded bevel (replaces sharp flat triangle!)
  const gableSegs = 20;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfW, 0);
  gableShape.lineTo(halfW, 0);
  for (let i = 0; i <= gableSegs; i++) {
    const u = 1 - (2 * i) / gableSegs; // +1 -> -1
    const gx = u * halfW;
    const gy = sampleArchY(u, safeH);
    gableShape.lineTo(gx, gy);
  }
  gableShape.closePath();

  const gableDepth = Math.max(0.12, safeD - 0.14);
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: gableDepth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  gableGeo.translate(0, 0, -gableDepth * 0.5);
  // Normalize UVs cleanly into [0..1]
  {
    const gPos = gableGeo.attributes.position as THREE.BufferAttribute;
    const gUv = gableGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < gPos.count; i++) {
      gUv.setXY(i, gPos.getX(i) / (halfW * 2) + 0.5, gPos.getY(i) / safeH);
    }
    gUv.needsUpdate = true;
  }
  gableGeo.computeVertexNormals();

  // 2. Continuous curved tiled roof shell sweeping smoothly across the ridge with rolled overhanging eaves
  const outerSpan = halfW + ov;
  const archPts = 24;
  const roofShape = new THREE.Shape();
  // Outer upper curved surface (left eave -> soft rounded crown -> right eave)
  for (let i = 0; i <= archPts; i++) {
    const u = -1 + (2 * i) / archPts;
    const rx = u * outerSpan;
    const ry = sampleArchY(u, safeH + shellThick * 0.92) + shellThick * 0.25;
    if (i === 0) roofShape.moveTo(rx, ry);
    else roofShape.lineTo(rx, ry);
  }
  // Rounded right eave lip
  roofShape.quadraticCurveTo(outerSpan + 0.08, shellThick * 0.06, outerSpan - 0.06, -0.08);
  // Inner soffit surface returning right -> left
  for (let i = archPts; i >= 0; i--) {
    const u = -1 + (2 * i) / archPts;
    const rx = u * (outerSpan - 0.08);
    const ry = sampleArchY(u, safeH - 0.04) - 0.04;
    roofShape.lineTo(rx, ry);
  }
  // Rounded left eave lip
  roofShape.quadraticCurveTo(-outerSpan - 0.08, shellThick * 0.06, -outerSpan, shellThick * 0.25);
  roofShape.closePath();

  const roofShellGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: roofDepth - 0.14,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  roofShellGeo.translate(0, 0, -(roofDepth - 0.14) * 0.5);
  {
    const rPos = roofShellGeo.attributes.position as THREE.BufferAttribute;
    const rUv = roofShellGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < rPos.count; i++) {
      rUv.setXY(i, (rPos.getZ(i) + roofDepth * 0.5) / roofDepth, Math.abs(rPos.getX(i)) / outerSpan);
    }
    rUv.needsUpdate = true;
  }
  roofShellGeo.computeVertexNormals();

  // 3. Soft curved fascia trim bands hugging front & back eaves
  const trimShape = new THREE.Shape();
  for (let i = 0; i <= archPts; i++) {
    const u = -1 + (2 * i) / archPts;
    const tx = u * (outerSpan + 0.04);
    const ty = sampleArchY(u, safeH + shellThick * 0.72) + 0.14;
    if (i === 0) trimShape.moveTo(tx, ty);
    else trimShape.lineTo(tx, ty);
  }
  for (let i = archPts; i >= 0; i--) {
    const u = -1 + (2 * i) / archPts;
    const tx = u * (outerSpan + 0.04);
    const ty = sampleArchY(u, safeH + shellThick * 0.72) - 0.05;
    trimShape.lineTo(tx, ty);
  }
  trimShape.closePath();

  const makeTrimBand = (zOffset: number) => {
    const tGeo = new THREE.ExtrudeGeometry(trimShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
    });
    tGeo.translate(0, 0, zOffset - 0.06);
    tGeo.computeVertexNormals();
    return tGeo;
  };

  return {
    gableGeo,
    roofShellGeo,
    frontTrimGeo: makeTrimBand(roofDepth * 0.48),
    backTrimGeo: makeTrimBand(-roofDepth * 0.48),
  };
}

export interface CurvedVehicleBodyOptions {
  /** Extra chubby pod-like curvature (2.1 = super bubbly Bing car, 2.7 = friendly rounded bus; default 2.3). */
  roundness?: number;
  /** Gentle upward taper toward roof/hood (0..0.28, default 0.14). */
  topTaper?: number;
  /** Subtle tucked rocker-panel underside (0..0.22, default 0.12). */
  bottomTuck?: number;
  /** Subdivisions [sx, sy, sz] (default [8, 6, 10]). */
  segs?: [number, number, number];
}

/**
 * Plump, bubbly Bing-style vehicle pod/hull geometry (inspired by Bing's rounded
 * silver mini-car & ice-cream tuk-tuk): eliminates boxy corners with smooth superellipsoid
 * body panels, gently domed hood/roof, and tucked aerodynamic lower sills.
 */
export function createCurvedVehicleBodyGeometry(
  w: number,
  h: number,
  l: number,
  opts: CurvedVehicleBodyOptions = {},
): THREE.BufferGeometry {
  const roundness = opts.roundness ?? 2.15;
  const topTaper = opts.topTaper ?? 0.14;
  const bottomTuck = opts.bottomTuck ?? 0.12;
  const [sx, sy, sz] = opts.segs ?? [16, 12, 20];

  const geo = new THREE.BoxGeometry(w, h, l, sx, sy, sz);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = Math.max(w * 0.5, 1e-4);
  const halfH = Math.max(h * 0.5, 1e-4);
  const halfL = Math.max(l * 0.5, 1e-4);

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / halfW;
    const uy = pos.getY(i) / halfH;
    const uz = pos.getZ(i) / halfL;

    const ax = Math.abs(ux);
    const ay = Math.abs(uy);
    const az = Math.abs(uz);
    const lp = Math.pow(
      Math.pow(ax, roundness) + Math.pow(ay, roundness) + Math.pow(az, roundness),
      1 / roundness,
    );
    const maxA = Math.max(ax, ay, az, 1e-4);
    const blend = 0.90;
    const s = 1 - blend + blend * (maxA / Math.max(lp, 1e-4));

    let nx = ux * s;
    let ny = uy * s;
    let nz = uz * s;

    // Friendly cartoon car taper: plump beltline waist, tapered upper cabin, tucked lower sill
    const topM = Math.max(0, ny);
    const botM = Math.max(0, -ny);
    nx *= 1 - topM * topTaper - botM * bottomTuck;
    nz *= 1 - topM * (topTaper * 0.55) - botM * (bottomTuck * 0.42);

    // Gentle upward crown dome across roof/hood
    const domeY = Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5);
    ny += Math.max(0, domeY) * 0.15 * Math.max(0, uy);

    pos.setXYZ(i, nx * halfW, ny * halfH, nz * halfL);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Soft rounded organic botanical grass/clover clump (replaces sharp 5-sided ConeGeometry spikes!).
 * Rests flush on Y = 0 and rises softly to Y = height.
 */
export function createSoftGrassTuftGeometry(
  radius = 0.24,
  height = 0.22,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const horiz = Math.hypot(x, z);
    // Gentle 5-lobe clover/grass cushion wave — 100% soft & rounded, zero pointy cone peaks!
    const petal = 1.0 + Math.sin(ang * 5) * 0.18 * horiz + Math.cos(ang * 3 + 0.6) * 0.08 * horiz;
    const ny = Math.max(0, y) * (0.88 + 0.18 * Math.cos(ang * 5) * horiz);
    pos.setXYZ(i, x * radius * petal, ny * height, z * radius * petal);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}


