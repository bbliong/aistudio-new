import * as THREE from 'three';
import {RoomPlateId} from './catalog';

export interface ThemedPaintedStyle {
  topColorHex?: number;
  shadowColorHex?: number;
  sheenColorHex?: number;
  sheenStrength?: number;
  sunBeamStrength?: number;
  grainMode?: 'none' | 'wood' | 'fabric';
  opacity?: number;
}

export interface ThemedDoorRig {
  pivot: THREE.Group;
  closedAngle: number;
  openAngle: number;
  axis?: 'x' | 'y';
  recessMesh?: THREE.Mesh;
  hideWhenClosedIn25D?: boolean;
}

export interface ThemedRoomBuilderCtx {
  root: THREE.Group;
  doors: ThemedDoorRig[];
  disposablesGeo: THREE.BufferGeometry[];
  disposablesMat: THREE.Material[];
  createRoundedBoxGeometry: (
    w: number,
    h: number,
    d: number,
    segX?: number,
    segY?: number,
    segZ?: number,
    bevelRadius?: number,
  ) => THREE.BufferGeometry;
  makeFlatHeroMat: (colorHex: number, opacity?: number) => THREE.MeshBasicMaterial;
  addHeroMesh: (
    geo: THREE.BufferGeometry,
    colorHex: number,
    parent: THREE.Object3D,
    opts?: {
      pos?: [number, number, number];
      rot?: [number, number, number];
      addOutline?: boolean;
      outlineColorHex?: number;
      supportsProjection?: boolean;
      opacity?: number;
      paintedStyle?: ThemedPaintedStyle;
    },
  ) => THREE.Mesh;
  addDeformableCushion: (
    w: number,
    h: number,
    d: number,
    colorHex: number,
    parent: THREE.Object3D,
    pos: [number, number, number],
    maxDip: number,
    worldCenterX: number,
    opts?: {
      outlineColorHex?: number;
      paintedStyle?: ThemedPaintedStyle;
      supportsProjection?: boolean;
    },
  ) => THREE.Mesh;
}

export type ThemedRoomId =
  | 'house_treehouse'
  | 'house_tatami'
  | 'house_grandma'
  | 'house_villa_bali'
  | 'house_cabin_pine'
  | 'house_attic_loft'
  | 'house_beach_bungalow'
  | 'house_greenhouse'
  | 'station_train'
  | 'clinic_vet'
  | 'night_market'
  | 'cinema_retro'
  | 'music_studio'
  | 'toy_workshop'
  | 'ice_cream_parlor'
  | 'camp_meadow'
  | 'farm_barn'
  | 'lighthouse_cliff'
  | 'museum_dino'
  | 'botanical_park'
  | 'playroom_toys'
  | 'pet_shop'
  | 'amusement_park'
  | 'space_planetarium'
  | 'art_atelier'
  | 'candy_bakery'
  | 'rainbow_dino_interior'
  | 'mountain_fortress_interior'
  | 'sunset_harbor_interior';

export interface ThemedRoomPropSummary {
  seatProp: string;
  interactiveProp: string;
  storyProps: readonly string[];
}

export const THEMED_ROOM_PROP_MANIFEST: Record<ThemedRoomId, ThemedRoomPropSummary> = {
  camp_meadow: {
    seatProp: 'Split-log campfire bench with plaid pad',
    interactiveProp: 'Hinged mint camping cooler with handle',
    storyProps: ['Stone-ring campfire with glowing logs', 'Camp tripod & red enamel kettle', 'Trail lantern'],
  },
  farm_barn: {
    seatProp: 'Tied golden hay bales with red twine',
    interactiveProp: 'Hinged red harvest crate with carrots & apples',
    storyProps: ['Steel milk churn', 'Overflowing pumpkin & apple harvest barrel'],
  },
  lighthouse_cliff: {
    seatProp: 'Nautical striped captain sea-bench',
    interactiveProp: 'Slanted wooden maritime chart cabinet with compass',
    storyProps: ['Brass telescope on wooden tripod', 'Red-and-white lifebuoy ring'],
  },
  museum_dino: {
    seatProp: 'Sandstone & brass gallery bench',
    interactiveProp: 'Hinged archaeological fossil crate',
    storyProps: ['Glass-domed dinosaur egg & ammonite fossil pedestal', 'Museum brass stanchions'],
  },
  botanical_park: {
    seatProp: 'Ornate wrought-iron & wood sakura park bench',
    interactiveProp: 'Woven hinged gingham picnic basket',
    storyProps: ['Potted blooming sakura bonsai on stone stand', 'Vintage mint park watering can'],
  },
  cinema_retro: {
    seatProp: 'Twin velvet flip-down cinema seats with cupholders',
    interactiveProp: 'Hinged concession counter box with soda & candy',
    storyProps: ['Retro red-and-cream glass popcorn cart on spoked wheels', 'Striped popcorn bucket'],
  },
  house_treehouse: {
    seatProp: 'Rope-suspended timber treehouse bench',
    interactiveProp: 'Iron-banded explorer treasure chest',
    storyProps: ['Tree-stump lookout table with brass binoculars & compass', 'Hanging wooden rope-ladder steps'],
  },
  house_tatami: {
    seatProp: 'Plush woven zabuton floor cushion',
    interactiveProp: 'Lattice shoji tea cabinet',
    storyProps: ['Low lacquered chabudai tea table with matcha teapot & cups', 'Bonsai pine on tokonoma stand'],
  },
  house_grandma: {
    seatProp: 'Carved teak Javanese dipan daybed with guling bolsters',
    interactiveProp: 'Carved antique glass-front teak bufet',
    storyProps: ['Round brass-tray tea table with ceramic kettle & kue jar'],
  },
  house_villa_bali: {
    seatProp: 'Rattan resort daybed with bolster & tropical pillows',
    interactiveProp: 'Slatted teak poolside credenza with coconut drink',
    storyProps: ['Carved limestone urn with monstera leaves', 'Woven basket with rolled turquoise towels'],
  },
  house_cabin_pine: {
    seatProp: 'Chunky log-frame cabin loveseat with tartan quilt',
    interactiveProp: 'Iron-banded pine kindling trunk',
    storyProps: ['Stacked birch firewood rack', 'Tree-stump table with enamel cocoa mug & pine cone'],
  },
  house_attic_loft: {
    seatProp: 'Oversized starry plush reading beanbag',
    interactiveProp: 'Vintage leather-strapped travel trunk',
    storyProps: ['Brass stargazing telescope on tripod', 'Illuminated pastel world globe on stand'],
  },
  house_beach_bungalow: {
    seatProp: 'Driftwood coastal lounge bench with rope armrests',
    interactiveProp: 'Aqua painted coastal sea-chest',
    storyProps: ['Upright pastel striped surfboard', 'Woven beach tote with coral starfish'],
  },
  house_greenhouse: {
    seatProp: 'Slatted sage-green conservatory garden bench',
    interactiveProp: 'Hinged potting tool & seed cabinet',
    storyProps: ['3-tier wooden plant stand with terracotta pots & glass cloche', 'Copper watering can'],
  },
  station_train: {
    seatProp: 'Cast-iron & oak station platform bench with suitcase',
    interactiveProp: 'Coin-operated mint luggage locker bank',
    storyProps: ['Vintage platform clock & departure signpost', 'Red-amber railway signal lantern'],
  },
  clinic_vet: {
    seatProp: 'Stainless & mint veterinary exam table with pet pad',
    interactiveProp: 'White-and-mint hinged medicine cabinet with red cross',
    storyProps: ['Pet weighing scale with paw pad', 'Rolling treat-jar & clipboard trolley'],
  },
  night_market: {
    seatProp: 'Wooden street-stall bench & steaming ramen table',
    interactiveProp: 'Hinged glass street-snack display showcase',
    storyProps: ['Glowing red-and-gold lantern stand with stall banner', 'Steaming takoyaki & noodle bowls'],
  },
  music_studio: {
    seatProp: 'Studio acoustic lounge bench with sound-pad back',
    interactiveProp: 'Hinged studio flight-case topped with synth keyboard',
    storyProps: ['Vintage condenser mic on boom stand', 'Pastel electric guitar on A-frame stand & amp stack'],
  },
  toy_workshop: {
    seatProp: 'Toymaker craft bench seat with tool apron',
    interactiveProp: 'Hinged blue-and-wood toy parts chest with mallet',
    storyProps: ['3D articulated pastel toy robot', 'Stacked colorful wooden ABC blocks on craft table'],
  },
  ice_cream_parlor: {
    seatProp: 'Scalloped strawberry-mint diner booth & bistro sundae table',
    interactiveProp: 'Glass-topped hinged gelato freezer cart with scoop tubs',
    storyProps: ['Giant decorative triple-scoop waffle cone stand', 'Bistro table with tall sundae glass'],
  },
  playroom_toys: {
    seatProp: 'Pastel cushioned playroom bench with colorful cubby drawers',
    interactiveProp: 'Hinged pastel wooden toy chest overflowing with blocks & ball',
    storyProps: ['Stacked rainbow ABC wooden blocks tower', 'Miniature pastel toy train & ring stacker'],
  },
  pet_shop: {
    seatProp: 'Mint & cream pet boutique lounge bench with paw cushion',
    interactiveProp: 'Hinged pet treat & toy trunk with yarn ball inside',
    storyProps: ['Multi-tier pastel cat scratching tree with plush perch', 'Double pet food bowls'],
  },
  amusement_park: {
    seatProp: 'Festive coral-and-cream carnival plaza bench with striped cushion',
    interactiveProp: 'Hinged carnival prize box with plush star & tickets',
    storyProps: ['Pastel balloon bouquet stand', 'Striped carnival popcorn & cotton candy cart'],
  },
  space_planetarium: {
    seatProp: 'Curved starry-blue planetarium observatory bench with moon cushion',
    interactiveProp: 'Hinged brass-trimmed astronomy lens & star-map chest',
    storyProps: ['Miniature launch-pad pastel rocket model', 'Standing brass telescope'],
  },
  art_atelier: {
    seatProp: 'Sunlit oak artist bench with cream linen cushion',
    interactiveProp: 'Hinged wooden paint-and-brush supply box with jars',
    storyProps: ['Wooden studio easel with pastel landscape canvas', 'Cluster of colorful ceramic paint pots'],
  },
  candy_bakery: {
    seatProp: 'Strawberry-pink scalloped candy parlor booth with macaron pillow',
    interactiveProp: 'Glass-topped hinged pastel donut & cupcake showcase',
    storyProps: ['Giant swirl lollipop display stand', 'Tiered pastel macaron & donut tower'],
  },
  rainbow_dino_interior: {
    seatProp: 'Pastel foam rainbow dino playground bench with squishy cushion',
    interactiveProp: 'Hinged pastel dino toy chest with colorful balls',
    storyProps: ['Giant pastel speckled dino egg', 'Colorful inflatable play blocks'],
  },
  mountain_fortress_interior: {
    seatProp: 'Oak & crimson royal castle hall bench',
    interactiveProp: 'Iron-banded royal castle treasure chest',
    storyProps: ['Heraldic castle shield & banner stand', 'Golden medieval table candelabrum'],
  },
  sunset_harbor_interior: {
    seatProp: 'Weathered timber harbor pier bench with sunset cushion',
    interactiveProp: 'Hinged wooden fisherman catch & seashell crate',
    storyProps: ['Harbor nautical buoy & mooring rope coil', 'Warm brass pier lantern'],
  },
};

export function isThemedRoomId(roomId: RoomPlateId): roomId is ThemedRoomId {
  return roomId in THEMED_ROOM_PROP_MANIFEST;
}

/**
 * Helper to create a clean dark interior recess plane behind hinged doors/cabinets.
 */
function addDoorRecess(
  ctx: ThemedRoomBuilderCtx,
  parent: THREE.Object3D,
  w: number,
  h: number,
  pos: [number, number, number],
  colorHex = 0x4a392c,
): THREE.Mesh {
  const recessGeo = new THREE.PlaneGeometry(w, h);
  ctx.disposablesGeo.push(recessGeo);
  const recessMat = ctx.makeFlatHeroMat(colorHex);
  ctx.disposablesMat.push(recessMat);
  const recessMesh = new THREE.Mesh(recessGeo, recessMat);
  recessMesh.position.set(...pos);
  recessMesh.visible = false;
  parent.add(recessMesh);
  return recessMesh;
}

/**
 * Helper to build a hinged lid chest/cooler/crate/trunk with custom proportions & bands.
 */
function buildHingedLidBox(
  ctx: ThemedRoomBuilderCtx,
  parent: THREE.Object3D,
  opts: {
    w: number;
    bodyH: number;
    lidH: number;
    d: number;
    bodyColor: number;
    lidColor: number;
    claspColor: number;
    ink: number;
    bandColor?: number;
    lidGlass?: boolean;
    insideContent?: (container: THREE.Group) => void;
    woodStyle?: ThemedPaintedStyle;
  },
): THREE.Group {
  const {addHeroMesh, createRoundedBoxGeometry, doors} = ctx;
  const {w, bodyH, lidH, d, bodyColor, lidColor, claspColor, ink} = opts;

  addHeroMesh(createRoundedBoxGeometry(w, bodyH, d, 5, 3, 4, 0.03), bodyColor, parent, {
    pos: [0, bodyH * 0.5, 0],
    outlineColorHex: ink,
    supportsProjection: false,
    paintedStyle: opts.woodStyle,
  });

  if (opts.bandColor !== undefined) {
    for (const bx of [-w * 0.34, w * 0.34]) {
      addHeroMesh(createRoundedBoxGeometry(0.055, bodyH + 0.01, d + 0.025, 2, 2, 2, 0.008), opts.bandColor, parent, {
        pos: [bx, bodyH * 0.5, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
    }
  }

  if (opts.insideContent) {
    const inner = new THREE.Group();
    inner.position.set(0, bodyH - 0.11, 0);
    parent.add(inner);
    opts.insideContent(inner);
  }

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, bodyH, -d * 0.46);
  parent.add(lidPivot);

  addHeroMesh(createRoundedBoxGeometry(w + 0.04, lidH, d + 0.04, 5, 2, 4, 0.028), lidColor, lidPivot, {
    pos: [0, lidH * 0.5, d * 0.46],
    outlineColorHex: ink,
    supportsProjection: false,
    opacity: opts.lidGlass ? 0.52 : 1,
    paintedStyle: opts.lidGlass ? undefined : opts.woodStyle,
  });

  // Front clasp / handle
  addHeroMesh(createRoundedBoxGeometry(0.14, 0.065, 0.04, 3, 2, 2, 0.01), claspColor, lidPivot, {
    pos: [0, lidH * 0.2, d * 0.94],
    outlineColorHex: ink,
    supportsProjection: false,
  });

  doors.push({
    pivot: lidPivot,
    closedAngle: 0,
    openAngle: -1.16,
    axis: 'x',
  });
  return lidPivot;
}

/**
 * Helper to build a brass telescope on a 3-legged wooden tripod (used in Lighthouse & Attic Loft with bespoke colors).
 */
function buildTelescopeTripod(
  ctx: ThemedRoomBuilderCtx,
  parent: THREE.Object3D,
  opts: {tubeColor: number; brassColor: number; legColor: number; ink: number; scale?: number},
) {
  const {addHeroMesh} = ctx;
  const s = opts.scale ?? 1;
  const g = new THREE.Group();
  g.scale.setScalar(s);
  parent.add(g);

  // Three splayed tripod legs resting flush at y = 0
  const legAngles = [0.4, 2.5, 4.6];
  for (const ang of legAngles) {
    const legPivot = new THREE.Group();
    legPivot.position.set(0, 0.78, 0);
    legPivot.rotation.y = ang;
    g.add(legPivot);
    addHeroMesh(new THREE.CylinderGeometry(0.022, 0.018, 0.84, 8), opts.legColor, legPivot, {
      pos: [0.13, -0.39, 0],
      rot: [0, 0, 0.31],
      outlineColorHex: opts.ink,
      supportsProjection: false,
    });
  }

  // Tripod brass yoke hub
  addHeroMesh(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 10), opts.brassColor, g, {
    pos: [0, 0.8, 0],
    outlineColorHex: opts.ink,
    supportsProjection: false,
  });

  // Angled telescope barrel
  const barrel = new THREE.Group();
  barrel.position.set(0, 0.92, 0);
  barrel.rotation.set(0, 0.35, 0.42);
  g.add(barrel);

  addHeroMesh(new THREE.CylinderGeometry(0.068, 0.044, 0.62, 12), opts.tubeColor, barrel, {
    pos: [0.06, 0, 0],
    rot: [0, 0, -Math.PI / 2],
    outlineColorHex: opts.ink,
    supportsProjection: false,
  });
  // Brass front objective ring & eyepiece
  addHeroMesh(new THREE.CylinderGeometry(0.076, 0.074, 0.08, 12), opts.brassColor, barrel, {
    pos: [0.36, 0, 0],
    rot: [0, 0, -Math.PI / 2],
    outlineColorHex: opts.ink,
    supportsProjection: false,
  });
  addHeroMesh(new THREE.CylinderGeometry(0.032, 0.026, 0.14, 10), opts.brassColor, barrel, {
    pos: [-0.28, 0, 0],
    rot: [0, 0, -Math.PI / 2],
    outlineColorHex: opts.ink,
    supportsProjection: false,
  });
}

/**
 * Builds distinct, multi-part, location-authentic 3D Hero Props for all 20 newer locations.
 * Replaces the old repetitive generic sofa+cabinet+lamp template.
 */
export function buildThemedRoomProps(roomId: ThemedRoomId, ctx: ThemedRoomBuilderCtx): void {
  const {root, doors, addHeroMesh, addDeformableCushion, createRoundedBoxGeometry} = ctx;

  switch (roomId) {
    // =========================================================================
    // 1. PERKEMAHAN BUKIT HIJAU (camp_meadow)
    // =========================================================================
    case 'camp_meadow': {
      const ink = 0x7d5538;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xe6ae76, shadowColorHex: 0xa66d40, grainMode: 'wood'};
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xffc6a8, shadowColorHex: 0xcc7b5a, grainMode: 'fabric'};

      // CENTER-BACK: Split-log rustic campfire bench with coral-plaid camping pad
      const bench = new THREE.Group();
      bench.name = 'camp_log_bench';
      bench.position.set(-0.15, 0, -0.68);
      root.add(bench);
      // Two round tree-stump supports
      for (const sx of [-0.66, 0.66]) {
        addHeroMesh(new THREE.CylinderGeometry(0.15, 0.17, 0.30, 12), 0xc78952, bench, {
          pos: [sx, 0.15, 0],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      // Horizontal split-log beam
      addHeroMesh(new THREE.CylinderGeometry(0.16, 0.16, 1.88, 12), 0xde9e64, bench, {
        pos: [0, 0.32, 0],
        rot: [0, 0, Math.PI / 2],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      // Deformable camping quilt pad resting atop the log
      addDeformableCushion(1.42, 0.12, 0.56, 0xf59d7a, bench, [0, 0.44, 0.02], 0.12, -0.15, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });
      // Rolled yellow sleeping-bag pillow at left end of log
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 12), 0xfce082, bench, {
        pos: [-0.68, 0.52, -0.02],
        rot: [Math.PI / 2, 0, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      // LEFT: Stone-Ring Campfire with Crossed Logs, Tripod & Red Enamel Kettle!
      const fire = new THREE.Group();
      fire.name = 'camp_fire_tripod';
      fire.position.set(-1.62, 0, -0.44);
      root.add(fire);
      // Circle of 8 pastel river stones
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        addHeroMesh(new THREE.DodecahedronGeometry(0.11 + (i % 2) * 0.02, 0), i % 2 === 0 ? 0xd9cbb8 : 0xc7b8a4, fire, {
          pos: [Math.cos(a) * 0.34, 0.08, Math.sin(a) * 0.3],
          outlineColorHex: 0x7c7062,
          supportsProjection: false,
        });
      }
      // Crossed firewood logs
      for (const ang of [0.35, -0.45, 1.25]) {
        addHeroMesh(new THREE.CylinderGeometry(0.048, 0.052, 0.48, 8), 0xa86b42, fire, {
          pos: [0, 0.1, 0],
          rot: [Math.PI / 2, 0, ang],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Stylized layered cartoon flames (amber outer + sunny gold core)
      addHeroMesh(new THREE.ConeGeometry(0.16, 0.34, 8), 0xff9b5e, fire, {
        pos: [0, 0.26, 0],
        outlineColorHex: 0xc25d32,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.ConeGeometry(0.10, 0.24, 8), 0xffe478, fire, {
        pos: [0.02, 0.23, 0.03],
        addOutline: false,
        supportsProjection: false,
      });
      // Wooden tripod poles & hanging red enamel camp kettle
      for (const ang of [0.3, 2.4, 4.5]) {
        const pole = new THREE.Group();
        pole.position.set(0, 0.96, 0);
        pole.rotation.y = ang;
        fire.add(pole);
        addHeroMesh(new THREE.CylinderGeometry(0.02, 0.022, 1.04, 6), 0x9e6840, pole, {
          pos: [0.22, -0.48, 0],
          rot: [0, 0, 0.43],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), 0x6b6058, fire, {
        pos: [0, 0.8, 0],
        addOutline: false,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.15, 12, 10), 0xeb6e5c, fire, {
        pos: [0, 0.62, 0],
        outlineColorHex: 0x993e32,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.07, 0.09, 0.06, 10), 0xfff5e4, fire, {
        pos: [0, 0.76, 0],
        outlineColorHex: 0x993e32,
        supportsProjection: false,
      });

      // RIGHT: Hinged Mint-and-Cream Camping Cooler + Trail Lantern sitting atop
      const cooler = new THREE.Group();
      cooler.name = 'camp_cooler';
      cooler.position.set(1.52, 0, -0.56);
      cooler.rotation.y = -0.25;
      root.add(cooler);
      buildHingedLidBox(ctx, cooler, {
        w: 0.78,
        bodyH: 0.44,
        lidH: 0.11,
        d: 0.48,
        bodyColor: 0x86cca8,
        lidColor: 0xfff9ec,
        claspColor: 0xf59d7a,
        ink: 0x4d8268,
        insideContent: (inner) => {
          // Soda cans & fruit inside when opened
          addHeroMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10), 0xf5927c, inner, {
            pos: [-0.14, 0.04, 0.04],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10), 0xffe082, inner, {
            pos: [0.02, 0.04, -0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.SphereGeometry(0.075, 10, 8), 0x9ed488, inner, {
            pos: [0.18, 0.05, 0.04],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      // Classic brass camping lantern next to cooler
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 10), 0xeb7862, cooler, {
        pos: [-0.54, 0.045, 0.18],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 10), 0xfff4bc, cooler, {
        pos: [-0.54, 0.18, 0.18],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.ConeGeometry(0.13, 0.08, 10), 0xeb7862, cooler, {
        pos: [-0.54, 0.30, 0.18],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    // =========================================================================
    // 2. PETERNAKAN & LUMBUNG DESA (farm_barn)
    // =========================================================================
    case 'farm_barn': {
      const ink = 0x8f623c;
      const hayStyle: ThemedPaintedStyle = {topColorHex: 0xffeea4, shadowColorHex: 0xcfa44e, grainMode: 'fabric'};
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xe8b278, shadowColorHex: 0xb07542, grainMode: 'wood'};

      // CENTER-BACK: Stacked Golden Hay Bales tied with red barn twine
      const hayGroup = new THREE.Group();
      hayGroup.name = 'farm_hay_bales';
      hayGroup.position.set(-0.14, 0, -0.68);
      root.add(hayGroup);
      addHeroMesh(createRoundedBoxGeometry(1.78, 0.34, 0.78, 8, 3, 4, 0.05), 0xebc070, hayGroup, {
        pos: [0, 0.17, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: hayStyle,
      });
      addDeformableCushion(1.70, 0.20, 0.72, 0xfcdd82, hayGroup, [0, 0.42, 0], 0.14, -0.14, {
        outlineColorHex: ink,
        paintedStyle: hayStyle,
        supportsProjection: false,
      });
      // Red twine straps wrapping the bales
      for (const tx of [-0.50, 0.50]) {
        addHeroMesh(createRoundedBoxGeometry(0.05, 0.54, 0.80, 2, 2, 2, 0.01), 0xe67262, hayGroup, {
          pos: [tx, 0.27, 0],
          outlineColorHex: 0x993e32,
          supportsProjection: false,
        });
      }
      // Extra angled side hay block resting behind right corner
      addHeroMesh(createRoundedBoxGeometry(0.62, 0.36, 0.46, 5, 3, 3, 0.045), 0xf3cb78, hayGroup, {
        pos: [0.64, 0.68, -0.18],
        rot: [0, -0.18, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: hayStyle,
      });

      // LEFT: Steel Milk Churn + Wooden Barrel brimming with Pumpkins & Apples
      const harvest = new THREE.Group();
      harvest.name = 'farm_milk_and_harvest';
      harvest.position.set(-1.62, 0, -0.50);
      root.add(harvest);
      // Cream-silver farm milk churn
      addHeroMesh(new THREE.CylinderGeometry(0.17, 0.21, 0.52, 14), 0xdfeaee, harvest, {
        pos: [-0.18, 0.26, 0.08],
        outlineColorHex: 0x627c88,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.12, 0.17, 0.16, 14), 0xcce0e8, harvest, {
        pos: [-0.18, 0.60, 0.08],
        outlineColorHex: 0x627c88,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), 0xf08674, harvest, {
        pos: [-0.18, 0.71, 0.08],
        outlineColorHex: 0x96453a,
        supportsProjection: false,
      });
      // Ribbed wooden harvest barrel + plump orange pumpkin on top
      addHeroMesh(new THREE.CylinderGeometry(0.24, 0.22, 0.46, 12), 0xde9e62, harvest, {
        pos: [0.24, 0.23, -0.06],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(new THREE.SphereGeometry(0.19, 12, 10), 0xf59854, harvest, {
        pos: [0.24, 0.56, -0.06],
        outlineColorHex: 0xa85624,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.025, 0.035, 0.10, 6), 0x7cb56c, harvest, {
        pos: [0.24, 0.76, -0.06],
        rot: [0, 0, 0.2],
        outlineColorHex: 0x4b7840,
        supportsProjection: false,
      });

      // RIGHT: Hinged Barn-Red Harvest Crate filled with carrots & apples
      const crate = new THREE.Group();
      crate.name = 'farm_harvest_crate';
      crate.position.set(1.54, 0, -0.58);
      crate.rotation.y = -0.24;
      root.add(crate);
      buildHingedLidBox(ctx, crate, {
        w: 0.78,
        bodyH: 0.44,
        lidH: 0.09,
        d: 0.48,
        bodyColor: 0xe67c6e,
        lidColor: 0xf7a494,
        claspColor: 0xfce084,
        bandColor: 0xdba068,
        ink: 0x944338,
        woodStyle,
        insideContent: (inner) => {
          for (const [ax, az, col] of [
            [-0.18, 0.05, 0xf26f60],
            [0.0, -0.04, 0x9fd47c],
            [0.18, 0.06, 0xf79b56],
          ] as const) {
            addHeroMesh(new THREE.SphereGeometry(0.08, 10, 8), col, inner, {
              pos: [ax, 0.04, az],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      break;
    }

    // =========================================================================
    // 3. MERCUSUAR TEBING LAUT (lighthouse_cliff)
    // =========================================================================
    case 'lighthouse_cliff': {
      const ink = 0x56748e;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xebb882, shadowColorHex: 0xb07c4a, grainMode: 'wood'};
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xffffff, shadowColorHex: 0xd4dde4, grainMode: 'fabric'};

      // CENTER-BACK: Nautical Captain's Sea-Chest Bench with striped navy/cream pad & brass corners
      const bench = new THREE.Group();
      bench.name = 'lighthouse_captain_bench';
      bench.position.set(-0.14, 0, -0.68);
      root.add(bench);
      addHeroMesh(createRoundedBoxGeometry(1.76, 0.36, 0.66, 6, 3, 4, 0.035), 0x78a6c7, bench, {
        pos: [0, 0.18, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Brass nautical trim bands
      for (const bx of [-0.74, 0, 0.74]) {
        addHeroMesh(createRoundedBoxGeometry(0.06, 0.37, 0.68, 2, 2, 2, 0.008), 0xf6cf76, bench, {
          pos: [bx, 0.185, 0],
          outlineColorHex: 0x997434,
          supportsProjection: false,
        });
      }
      addDeformableCushion(1.68, 0.17, 0.62, 0xfaf7ef, bench, [0, 0.44, 0.02], 0.13, -0.14, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });
      // Coral-red nautical bolster pillow + brass porthole back emblem
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 12), 0xf28c7c, bench, {
        pos: [-0.62, 0.56, -0.12],
        rot: [0, 0, Math.PI / 2],
        outlineColorHex: 0x9c483d,
        supportsProjection: false,
      });

      // LEFT: Brass Astronomical Telescope on Wooden Tripod + Lifebuoy Ring
      const scopeGroup = new THREE.Group();
      scopeGroup.name = 'lighthouse_telescope';
      scopeGroup.position.set(-1.62, 0, -0.48);
      root.add(scopeGroup);
      buildTelescopeTripod(ctx, scopeGroup, {
        tubeColor: 0xf6ce76,
        brassColor: 0xdfa64c,
        legColor: 0xd99e66,
        ink: 0x8a5d34,
        scale: 1.05,
      });
      // Lifebuoy leaning neatly beside tripod
      addHeroMesh(new THREE.TorusGeometry(0.24, 0.075, 10, 20), 0xfaf6ee, scopeGroup, {
        pos: [0.32, 0.30, -0.22],
        rot: [-0.2, 0.3, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
        addHeroMesh(createRoundedBoxGeometry(0.11, 0.15, 0.16, 2, 2, 2, 0.02), 0xeb7868, scopeGroup, {
          pos: [0.32 + Math.cos(a) * 0.22, 0.30 + Math.sin(a) * 0.22, -0.22],
          rot: [-0.2, 0.3, a],
          outlineColorHex: 0x9c4338,
          supportsProjection: false,
        });
      }

      // RIGHT: Slanted Wooden Sea-Chart Desk with Hinged Map Locker & Rolled Charts
      const chartDesk = new THREE.Group();
      chartDesk.name = 'lighthouse_chart_cabinet';
      chartDesk.position.set(1.56, 0, -0.58);
      chartDesk.rotation.y = -0.26;
      root.add(chartDesk);
      addHeroMesh(createRoundedBoxGeometry(0.76, 0.78, 0.48, 5, 3, 4, 0.03), 0x78a6c7, chartDesk, {
        pos: [0, 0.39, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Slanted oak map desk lid with rolled sea-map & brass compass
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.78, -0.22);
      chartDesk.add(lidPivot);
      addHeroMesh(createRoundedBoxGeometry(0.84, 0.08, 0.56, 5, 2, 4, 0.025), 0xe6b27c, lidPivot, {
        pos: [0, 0.05, 0.24],
        rot: [0.14, 0, 0],
        outlineColorHex: 0x8a5d34,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 10), 0xfff4d6, lidPivot, {
        pos: [-0.12, 0.12, 0.18],
        rot: [0, 0.2, Math.PI / 2],
        outlineColorHex: 0x997c52,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 12), 0xf6cf76, lidPivot, {
        pos: [0.22, 0.11, 0.30],
        outlineColorHex: 0x8a642c,
        supportsProjection: false,
      });
      doors.push({pivot: lidPivot, closedAngle: 0, openAngle: -0.95, axis: 'x'});
      break;
    }

    // =========================================================================
    // 4. MUSEUM DINOSAURUS (museum_dino)
    // =========================================================================
    case 'museum_dino': {
      const ink = 0x7d654d;
      const stoneStyle: ThemedPaintedStyle = {topColorHex: 0xf7e3c4, shadowColorHex: 0xc29e74, grainMode: 'none'};
      const velvetStyle: ThemedPaintedStyle = {topColorHex: 0xa0ccd6, shadowColorHex: 0x5c8594, grainMode: 'fabric'};

      // CENTER-BACK: Sandstone & Brass Museum Gallery Bench (clean museum bench, NO backrest/sofa!)
      const bench = new THREE.Group();
      bench.name = 'museum_gallery_bench';
      bench.position.set(-0.14, 0, -0.68);
      root.add(bench);
      // Two sculpted sandstone plinth legs
      for (const px of [-0.68, 0.68]) {
        addHeroMesh(createRoundedBoxGeometry(0.24, 0.32, 0.56, 4, 3, 4, 0.03), 0xebd3b0, bench, {
          pos: [px, 0.16, 0],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: stoneStyle,
        });
      }
      // Horizontal sandstone slab + brass trim
      addHeroMesh(createRoundedBoxGeometry(1.88, 0.10, 0.64, 6, 2, 4, 0.025), 0xf3dfc0, bench, {
        pos: [0, 0.35, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: stoneStyle,
      });
      // Plush teal museum velvet cushion pad
      addDeformableCushion(1.74, 0.15, 0.58, 0x7eaab8, bench, [0, 0.47, 0], 0.13, -0.14, {
        outlineColorHex: 0x4b707c,
        paintedStyle: velvetStyle,
        supportsProjection: false,
      });

      // LEFT: Glass-Domed Dinosaur Egg & Ammonite Fossil Pedestal + Brass Stanchion
      const exhibit = new THREE.Group();
      exhibit.name = 'museum_fossil_pedestal';
      exhibit.position.set(-1.62, 0, -0.52);
      root.add(exhibit);
      // Tall sandstone display plinth
      addHeroMesh(createRoundedBoxGeometry(0.56, 0.68, 0.56, 4, 3, 4, 0.028), 0xefd8b6, exhibit, {
        pos: [0, 0.34, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: stoneStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(0.62, 0.07, 0.62, 4, 2, 4, 0.02), 0xf6cf7e, exhibit, {
        pos: [0, 0.71, 0],
        outlineColorHex: 0x99743c,
        supportsProjection: false,
      });
      // Spotted pastel dinosaur egg resting on velvet nest inside glass case
      addHeroMesh(new THREE.SphereGeometry(0.14, 14, 12), 0x9ed6b8, exhibit, {
        pos: [-0.06, 0.89, 0],
        outlineColorHex: 0x4d8268,
        supportsProjection: false,
      });
      // Golden spiral ammonite fossil beside egg
      addHeroMesh(new THREE.TorusGeometry(0.085, 0.036, 8, 16), 0xebc284, exhibit, {
        pos: [0.14, 0.84, 0.06],
        rot: [0.3, -0.4, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Clear acrylic museum vitrine cover
      addHeroMesh(createRoundedBoxGeometry(0.52, 0.44, 0.52, 3, 3, 3, 0.015), 0xdcf4fc, exhibit, {
        pos: [0, 0.96, 0],
        opacity: 0.34,
        outlineColorHex: 0x7cb0c4,
        supportsProjection: false,
      });
      // Brass museum rope stanchion beside pedestal
      addHeroMesh(new THREE.CylinderGeometry(0.10, 0.11, 0.04, 12), 0xf2c872, exhibit, {
        pos: [0.46, 0.02, 0.24],
        outlineColorHex: 0x8f6b32,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), 0xf5d07e, exhibit, {
        pos: [0.46, 0.34, 0.24],
        outlineColorHex: 0x8f6b32,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.052, 10, 8), 0xf5d07e, exhibit, {
        pos: [0.46, 0.67, 0.24],
        outlineColorHex: 0x8f6b32,
        supportsProjection: false,
      });

      // RIGHT: Hinged Archaeological Excavation Artifact Crate with Fossil Bones inside
      const crate = new THREE.Group();
      crate.name = 'museum_artifact_crate';
      crate.position.set(1.56, 0, -0.58);
      crate.rotation.y = -0.24;
      root.add(crate);
      buildHingedLidBox(ctx, crate, {
        w: 0.78,
        bodyH: 0.44,
        lidH: 0.09,
        d: 0.50,
        bodyColor: 0xebd4b2,
        lidColor: 0xf7e6ca,
        claspColor: 0xf2c872,
        bandColor: 0xcfa472,
        ink,
        insideContent: (inner) => {
          // Dino bone & magnifying glass peeking out
          addHeroMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.42, 8), 0xfff8ec, inner, {
            pos: [-0.04, 0.05, 0.02],
            rot: [0, 0.2, Math.PI / 2],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.TorusGeometry(0.08, 0.02, 8, 14), 0xf2c872, inner, {
            pos: [0.18, 0.08, 0.06],
            rot: [Math.PI / 2, 0, 0],
            outlineColorHex: 0x8f6b32,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    // =========================================================================
    // 5. TAMAN SAKURA & JEMBATAN (botanical_park)
    // =========================================================================
    case 'botanical_park': {
      const ink = 0x8c5a54;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xf2c08c, shadowColorHex: 0xb87c4e, grainMode: 'wood'};
      const cushionStyle: ThemedPaintedStyle = {topColorHex: 0xfff5f9, shadowColorHex: 0xdfaebe, grainMode: 'fabric'};

      // CENTER-BACK: Ornate Wrought-Iron & Slatted Wood Sakura Park Bench
      const bench = new THREE.Group();
      bench.name = 'sakura_park_bench';
      bench.position.set(-0.14, 0, -0.68);
      root.add(bench);
      // Curved mint wrought-iron side armrests & legs
      for (const sx of [-0.88, 0.88]) {
        addHeroMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 8), 0x7eb8a2, bench, {
          pos: [sx, 0.31, -0.24],
          outlineColorHex: 0x4c7c6a,
          supportsProjection: false,
        });
        addHeroMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8), 0x7eb8a2, bench, {
          pos: [sx, 0.28, 0.24],
          outlineColorHex: 0x4c7c6a,
          supportsProjection: false,
        });
        addHeroMesh(createRoundedBoxGeometry(0.06, 0.06, 0.56, 3, 2, 4, 0.02), 0x7eb8a2, bench, {
          pos: [sx, 0.56, 0],
          outlineColorHex: 0x4c7c6a,
          supportsProjection: false,
        });
      }
      // Three coral-wood backrest slats (open park-bench silhouette!)
      for (const by of [0.64, 0.79, 0.94]) {
        addHeroMesh(createRoundedBoxGeometry(1.78, 0.10, 0.055, 6, 2, 2, 0.018), 0xf0927e, bench, {
          pos: [0, by, -0.27],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      // Seat slat base + deformable sakura-blossom cushion
      addHeroMesh(createRoundedBoxGeometry(1.80, 0.08, 0.56, 6, 2, 4, 0.02), 0xf0927e, bench, {
        pos: [0, 0.34, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addDeformableCushion(1.66, 0.14, 0.52, 0xffe2ec, bench, [0, 0.45, 0.02], 0.12, -0.14, {
        outlineColorHex: ink,
        paintedStyle: cushionStyle,
        supportsProjection: false,
      });

      // LEFT: Blooming Potted Sakura Bonsai on Stone Stand + Mint Watering Can
      const bonsai = new THREE.Group();
      bonsai.name = 'sakura_bonsai_stand';
      bonsai.position.set(-1.62, 0, -0.52);
      root.add(bonsai);
      addHeroMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.36, 10), 0xefe3d2, bonsai, {
        pos: [0, 0.18, 0],
        outlineColorHex: 0x998b78,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.20, 0.16, 0.14, 10), 0xe6987e, bonsai, {
        pos: [0, 0.43, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Curved trunk + 3 fluffy pink sakura puffs
      addHeroMesh(new THREE.CylinderGeometry(0.036, 0.055, 0.38, 8), 0xa87254, bonsai, {
        pos: [0, 0.66, 0],
        rot: [0, 0, 0.14],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const [bx, by, bz, r, col] of [
        [-0.08, 0.94, 0.02, 0.20, 0xffc6d8],
        [0.14, 0.88, -0.04, 0.17, 0xffd8e6],
        [0.02, 1.06, -0.02, 0.15, 0xffb6cc],
      ] as const) {
        addHeroMesh(new THREE.SphereGeometry(r, 12, 10), col, bonsai, {
          pos: [bx, by, bz],
          outlineColorHex: 0xb8768c,
          supportsProjection: false,
        });
      }
      // Cute pastel mint watering can on floor next to stand
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.12, 0.19, 10), 0x92d8c0, bonsai, {
        pos: [0.36, 0.095, 0.18],
        outlineColorHex: 0x4d8774,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.022, 0.032, 0.20, 8), 0x92d8c0, bonsai, {
        pos: [0.49, 0.16, 0.18],
        rot: [0, 0, -0.85],
        outlineColorHex: 0x4d8774,
        supportsProjection: false,
      });

      // RIGHT: Woven Hinged Picnic Basket on Gingham Cloth + Teacups
      const picnic = new THREE.Group();
      picnic.name = 'sakura_picnic_basket';
      picnic.position.set(1.52, 0, -0.56);
      picnic.rotation.y = -0.22;
      root.add(picnic);
      // Folded gingham picnic cloth underneath basket
      addHeroMesh(createRoundedBoxGeometry(1.06, 0.03, 0.78, 4, 2, 4, 0.01), 0xffc8d6, picnic, {
        pos: [0, 0.015, 0.02],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      buildHingedLidBox(ctx, picnic, {
        w: 0.68,
        bodyH: 0.34,
        lidH: 0.08,
        d: 0.44,
        bodyColor: 0xeab67e,
        lidColor: 0xfad29e,
        claspColor: 0xf58e7c,
        ink: 0x8f623c,
        insideContent: (inner) => {
          addHeroMesh(new THREE.CylinderGeometry(0.06, 0.045, 0.09, 10), 0xfff7ec, inner, {
            pos: [-0.14, 0.04, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.SphereGeometry(0.07, 10, 8), 0xff9eae, inner, {
            pos: [0.10, 0.05, -0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      // Arched basket carrying handle
      addHeroMesh(new THREE.TorusGeometry(0.24, 0.024, 8, 18, Math.PI), 0xd4985e, picnic, {
        pos: [0, 0.36, 0],
        rot: [0, Math.PI / 2, 0],
        outlineColorHex: 0x8f623c,
        supportsProjection: false,
      });
      break;
    }

    // =========================================================================
    // 6. BIOSKOP MINI RETRO (cinema_retro)
    // =========================================================================
    case 'cinema_retro': {
      const ink = 0x7c3e50;
      const velvetStyle: ThemedPaintedStyle = {topColorHex: 0xffa6b6, shadowColorHex: 0xb85266, grainMode: 'fabric'};

      // CENTER-BACK: Twin Plush Velvet Flip-Down Cinema Seats with Cupholder Armrests & Popcorn Bucket
      const seats = new THREE.Group();
      seats.name = 'cinema_velvet_seats';
      seats.position.set(-0.14, 0, -0.68);
      root.add(seats);
      // Three theater stanchion armrests (left, center shared, right)
      for (const ax of [-0.90, 0.0, 0.90]) {
        addHeroMesh(createRoundedBoxGeometry(0.14, 0.56, 0.58, 4, 3, 4, 0.03), 0x994c62, seats, {
          pos: [ax, 0.28, 0.02],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        // Gold-trimmed armrest cap + cupholder ring
        addHeroMesh(createRoundedBoxGeometry(0.16, 0.07, 0.62, 4, 2, 4, 0.025), 0xf6d47e, seats, {
          pos: [ax, 0.58, 0.03],
          outlineColorHex: 0x8c6630,
          supportsProjection: false,
        });
      }
      // Twin scalloped high theater backrests
      for (const sx of [-0.45, 0.45]) {
        addHeroMesh(createRoundedBoxGeometry(0.76, 0.78, 0.16, 6, 4, 3, 0.06), 0xe67c8e, seats, {
          pos: [sx, 0.72, -0.26],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: velvetStyle,
        });
      }
      // Twin deformable plush seat cushions
      addDeformableCushion(0.74, 0.18, 0.58, 0xf08898, seats, [-0.45, 0.42, 0.04], 0.14, -0.59, {
        outlineColorHex: ink,
        paintedStyle: velvetStyle,
        supportsProjection: false,
      });
      addDeformableCushion(0.74, 0.18, 0.58, 0xf08898, seats, [0.45, 0.42, 0.04], 0.14, 0.31, {
        outlineColorHex: ink,
        paintedStyle: velvetStyle,
        supportsProjection: false,
      });
      // Striped popcorn tub perched on center armrest!
      addHeroMesh(new THREE.CylinderGeometry(0.10, 0.075, 0.18, 10), 0xfff5e2, seats, {
        pos: [0, 0.70, 0.14],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.09, 10, 8), 0xffe484, seats, {
        pos: [0, 0.81, 0.14],
        outlineColorHex: 0x997434,
        supportsProjection: false,
      });

      // LEFT: Classic Red-and-Cream Glass Popcorn Machine Cart on Spoked Wheels!
      const cart = new THREE.Group();
      cart.name = 'cinema_popcorn_cart';
      cart.position.set(-1.62, 0, -0.52);
      cart.rotation.y = 0.22;
      root.add(cart);
      // Lower red-rose cart cabinet
      addHeroMesh(createRoundedBoxGeometry(0.56, 0.46, 0.42, 4, 3, 4, 0.028), 0xe47484, cart, {
        pos: [0, 0.34, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Two classic vintage wheels + support feet
      for (const wx of [-0.31, 0.31]) {
        addHeroMesh(new THREE.TorusGeometry(0.14, 0.028, 8, 16), 0xf6d47e, cart, {
          pos: [wx, 0.15, 0],
          rot: [0, Math.PI / 2, 0],
          outlineColorHex: 0x8f6632,
          supportsProjection: false,
        });
      }
      // Glass popping chamber + overflowing fluffy popcorn mound
      addHeroMesh(createRoundedBoxGeometry(0.50, 0.44, 0.38, 3, 3, 3, 0.02), 0xfff4d8, cart, {
        pos: [0, 0.80, 0],
        opacity: 0.45,
        outlineColorHex: 0xc29268,
        supportsProjection: false,
      });
      for (const [px, py, pz, r] of [
        [-0.08, 0.67, 0.04, 0.11],
        [0.08, 0.68, -0.02, 0.12],
        [0, 0.74, 0.02, 0.10],
      ] as const) {
        addHeroMesh(new THREE.SphereGeometry(r, 10, 8), 0xffe896, cart, {
          pos: [px, py, pz],
          outlineColorHex: 0xb08a42,
          supportsProjection: false,
        });
      }
      // Scalloped red-and-gold theater canopy roof on popcorn cart
      addHeroMesh(createRoundedBoxGeometry(0.62, 0.11, 0.46, 5, 2, 4, 0.03), 0xe47484, cart, {
        pos: [0, 1.07, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.06, 10, 8), 0xfce084, cart, {
        pos: [0, 1.16, 0],
        outlineColorHex: 0x8f6632,
        supportsProjection: false,
      });

      // RIGHT: Hinged Vintage Film-Reel & Concession Counter Box with Soda Cup
      const concession = new THREE.Group();
      concession.name = 'cinema_concession_box';
      concession.position.set(1.56, 0, -0.58);
      concession.rotation.y = -0.24;
      root.add(concession);
      buildHingedLidBox(ctx, concession, {
        w: 0.76,
        bodyH: 0.56,
        lidH: 0.08,
        d: 0.46,
        bodyColor: 0xd96e7e,
        lidColor: 0xfad984,
        claspColor: 0xfff5e2,
        ink,
        insideContent: (inner) => {
          // Twin soda cups with straws inside
          addHeroMesh(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 10), 0x88d4de, inner, {
            pos: [-0.14, 0.05, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 10), 0xffa6b6, inner, {
            pos: [0.12, 0.05, -0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      // Vintage film reel leaning on side of concession counter
      addHeroMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16), 0x7c5464, concession, {
        pos: [0.44, 0.18, 0.08],
        rot: [0, 0.2, Math.PI / 2],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    // =========================================================================
    // 7. RUMAH POHON RIMBA (house_treehouse)
    // =========================================================================
    case 'house_treehouse': {
      const ink = 0x875836;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xf0be82, shadowColorHex: 0xb37846, grainMode: 'wood'};
      const leafStyle: ThemedPaintedStyle = {topColorHex: 0xb2e6ae, shadowColorHex: 0x6ca66e, grainMode: 'fabric'};

      // CENTER-BACK: Rope-Suspended Timber Swing Bench with Leaf-Green Cushion
      const swing = new THREE.Group();
      swing.name = 'treehouse_swing_bench';
      swing.position.set(-0.10, 0, -0.68);
      root.add(swing);
      // Timber A-frame side posts & top crossbar
      for (const sx of [-0.94, 0.94]) {
        addHeroMesh(new THREE.CylinderGeometry(0.052, 0.062, 1.32, 8), 0xd4945a, swing, {
          pos: [sx, 0.66, 0],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      addHeroMesh(new THREE.CylinderGeometry(0.048, 0.048, 2.04, 8), 0xd4945a, swing, {
        pos: [0, 1.28, 0],
        rot: [0, 0, Math.PI / 2],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      // Hanging braided hemp ropes
      for (const rx of [-0.72, 0.72]) {
        addHeroMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.94, 6), 0xf2d69e, swing, {
          pos: [rx, 0.80, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Plank seat + deformable leaf cushion
      addHeroMesh(createRoundedBoxGeometry(1.64, 0.10, 0.62, 6, 2, 4, 0.025), 0xe6ad72, swing, {
        pos: [0, 0.32, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addDeformableCushion(1.52, 0.16, 0.56, 0x8cc98c, swing, [0, 0.44, 0.02], 0.13, -0.10, {
        outlineColorHex: 0x4f8254,
        paintedStyle: leafStyle,
        supportsProjection: false,
      });

      // LEFT: Tree-Stump Lookout Table with Brass Binoculars & Explorer Compass
      const stump = new THREE.Group();
      stump.name = 'treehouse_stump_table';
      stump.position.set(-1.64, 0, -0.52);
      root.add(stump);
      addHeroMesh(new THREE.CylinderGeometry(0.28, 0.34, 0.48, 12), 0xdc9e62, stump, {
        pos: [0, 0.24, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.30, 0.30, 0.05, 12), 0xf8deb4, stump, {
        pos: [0, 0.50, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Twin-barrel brass binoculars resting on stump
      for (const bx of [-0.05, 0.05]) {
        addHeroMesh(new THREE.CylinderGeometry(0.04, 0.03, 0.22, 10), 0xf5cc72, stump, {
          pos: [bx, 0.56, 0.02],
          rot: [Math.PI / 2, 0, 0.25],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }

      // RIGHT: Iron-Banded Explorer Treasure Chest (hinged lid opens!)
      const chest = new THREE.Group();
      chest.name = 'treehouse_treasure_chest';
      chest.position.set(1.54, 0, -0.58);
      chest.rotation.y = -0.26;
      root.add(chest);
      buildHingedLidBox(ctx, chest, {
        w: 0.80,
        bodyH: 0.42,
        lidH: 0.14,
        d: 0.48,
        bodyColor: 0xde9d60,
        lidColor: 0xf0ba7c,
        claspColor: 0xffe082,
        bandColor: 0x7c6858,
        ink,
        woodStyle,
        insideContent: (inner) => {
          // Gold star & rolled treasure map inside
          addHeroMesh(new THREE.OctahedronGeometry(0.11, 0), 0xffe478, inner, {
            pos: [-0.10, 0.06, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), 0xfff4d6, inner, {
            pos: [0.12, 0.04, 0],
            rot: [0, 0.3, Math.PI / 2],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    // =========================================================================
    // 8. RUMAH TATAMI JEPANG (house_tatami) — 2-Point Corner Perspective (+0.34 left / -0.36 right)
    // =========================================================================
    case 'house_tatami': {
      const ink = 0x8f6240;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xe8b67e, shadowColorHex: 0xb07c4a, grainMode: 'wood'};
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xffbab0, shadowColorHex: 0xc96e62, grainMode: 'fabric'};

      // CENTER-LEFT: Plush Quilted Zabuton Floor Cushion aligned along the diagonal tatami grid
      const zabutonGroup = new THREE.Group();
      zabutonGroup.name = 'tatami_zabuton';
      zabutonGroup.position.set(-0.18, 0, -0.58);
      zabutonGroup.rotation.y = 0.28;
      root.add(zabutonGroup);
      addDeformableCushion(0.84, 0.13, 0.74, 0xf29688, zabutonGroup, [0, 0.085, 0], 0.09, -0.18, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });
      // Delicate golden corner tassels + center silk tuft
      for (const [tx, tz] of [
        [-0.41, -0.36],
        [0.41, -0.36],
        [-0.41, 0.36],
        [0.41, 0.36],
      ] as const) {
        addHeroMesh(new THREE.SphereGeometry(0.032, 8, 6), 0xf6cf6e, zabutonGroup, {
          pos: [tx, 0.075, tz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }

      // CENTER-RIGHT: Low Lacquered Chabudai Tea Table aligned along the tatami mat seams (generous 0.55m clearance from right tea chest!)
      const chabudai = new THREE.Group();
      chabudai.name = 'tatami_chabudai';
      chabudai.position.set(0.66, 0, -0.44);
      chabudai.rotation.y = 0.28;
      root.add(chabudai);
      // Sleek beveled tabletop
      addHeroMesh(createRoundedBoxGeometry(0.86, 0.068, 0.58, 6, 2, 4, 0.024), 0xde9e66, chabudai, {
        pos: [0, 0.315, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      // Recessed apron frame under tabletop
      addHeroMesh(createRoundedBoxGeometry(0.72, 0.045, 0.44, 4, 2, 4, 0.012), 0xc98a52, chabudai, {
        pos: [0, 0.265, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      // Tapered Japanese chabudai legs
      for (const [lx, lz] of [
        [-0.33, 0.20],
        [0.33, 0.20],
        [-0.33, -0.20],
        [0.33, -0.20],
      ] as const) {
        addHeroMesh(createRoundedBoxGeometry(0.056, 0.28, 0.056, 2, 2, 2, 0.012), 0xc5864f, chabudai, {
          pos: [lx, 0.14, lz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Wooden tea serving tray on tabletop
      addHeroMesh(createRoundedBoxGeometry(0.48, 0.022, 0.30, 4, 2, 4, 0.008), 0xebba84, chabudai, {
        pos: [0.02, 0.36, 0.01],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      // Ceramic matcha kyusu teapot (body + lid knob + side handle + spout) & twin yunomi cups
      addHeroMesh(new THREE.SphereGeometry(0.088, 12, 10), 0x8ec49c, chabudai, {
        pos: [-0.08, 0.435, -0.01],
        outlineColorHex: 0x4d7c5a,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.024, 8, 6), 0x6ea87e, chabudai, {
        pos: [-0.08, 0.525, -0.01],
        outlineColorHex: 0x4d7c5a,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.016, 0.022, 0.10, 8), 0x7cb88c, chabudai, {
        pos: [0.01, 0.455, -0.01],
        rot: [0, 0, -1.05],
        outlineColorHex: 0x4d7c5a,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.015, 0.018, 0.11, 8), 0x9c6e46, chabudai, {
        pos: [-0.18, 0.445, -0.01],
        rot: [0, 0, 1.35],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.036, 0.030, 0.068, 10), 0xfff5e0, chabudai, {
        pos: [0.13, 0.405, 0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.036, 0.030, 0.068, 10), 0xfff5e0, chabudai, {
        pos: [0.15, 0.405, -0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      // LEFT: Miniature Pine Bonsai on Low Slatted Cedar Kadan Stand aligned to the left tokonoma wall (+0.34 rad)
      const bonsai = new THREE.Group();
      bonsai.name = 'tatami_bonsai';
      bonsai.position.set(-1.78, 0, -0.34);
      bonsai.rotation.y = 0.34;
      root.add(bonsai);
      // Graceful low Japanese wooden display table (top slab + 4 slim legs instead of a clunky cube)
      addHeroMesh(createRoundedBoxGeometry(0.52, 0.055, 0.36, 4, 2, 4, 0.016), 0xd89c66, bonsai, {
        pos: [0, 0.21, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      for (const [lx, lz] of [
        [-0.20, 0.12],
        [0.20, 0.12],
        [-0.20, -0.12],
        [0.20, -0.12],
      ] as const) {
        addHeroMesh(createRoundedBoxGeometry(0.048, 0.19, 0.048, 2, 2, 2, 0.01), 0xc4864f, bonsai, {
          pos: [lx, 0.095, lz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Glazed slate-blue ceramic bonsai basin + rim
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.10, 0.24, 4, 2, 4, 0.022), 0x7aa4b2, bonsai, {
        pos: [0, 0.285, 0],
        outlineColorHex: 0x4b6c78,
        supportsProjection: false,
      });
      // Sweeping bonsai trunk + side branch
      addHeroMesh(new THREE.CylinderGeometry(0.030, 0.052, 0.30, 8), 0x9e6a46, bonsai, {
        pos: [-0.02, 0.46, 0],
        rot: [0, 0, -0.22],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.018, 0.028, 0.18, 8), 0x9e6a46, bonsai, {
        pos: [0.06, 0.54, 0.01],
        rot: [0, 0, -0.78],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Soft layered pine foliage pads
      for (const [cx, cy, cz, rx, ry] of [
        [-0.12, 0.64, 0.01, 0.15, 0.10],
        [0.13, 0.58, 0.02, 0.14, 0.09],
        [0.01, 0.72, -0.01, 0.14, 0.095],
      ] as const) {
        const padGeo = new THREE.SphereGeometry(rx, 12, 10);
        padGeo.scale(1, ry / rx, 0.85);
        addHeroMesh(padGeo, 0x7eb88a, bonsai, {
          pos: [cx, cy, cz],
          outlineColorHex: 0x467252,
          supportsProjection: false,
        });
      }

      // RIGHT: Low Cedar Tansu Shoji Tea Chest + Warm Paper Andon Lantern aligned to the right shoji wall (-0.36 rad)
      // Compact low profile keeps the bamboo garden view completely open and leaves >0.55m clearance from the chabudai!
      const shoji = new THREE.Group();
      shoji.name = 'tatami_shoji_cabinet';
      shoji.position.set(1.76, 0, -0.30);
      shoji.rotation.y = -0.36;
      root.add(shoji);
      // Low cedar plinth feet
      for (const [fx, fz] of [
        [-0.28, 0.15],
        [0.28, 0.15],
        [-0.28, -0.15],
        [0.28, -0.15],
      ] as const) {
        addHeroMesh(createRoundedBoxGeometry(0.07, 0.06, 0.07, 2, 2, 2, 0.01), 0xbd804a, shoji, {
          pos: [fx, 0.03, fz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Low Tansu tea chest body (0.54m tall instead of tall 0.92m wall-blocker)
      addHeroMesh(createRoundedBoxGeometry(0.70, 0.50, 0.42, 4, 3, 4, 0.022), 0xdba26a, shoji, {
        pos: [0, 0.31, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      // Slight overhanging top cap
      addHeroMesh(createRoundedBoxGeometry(0.75, 0.045, 0.46, 4, 2, 4, 0.016), 0xe6b17a, shoji, {
        pos: [0, 0.58, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      const recessMesh = addDoorRecess(ctx, shoji, 0.58, 0.38, [0, 0.31, 0.205]);
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.30, 0.31, 0.22);
      shoji.add(doorPivot);
      addHeroMesh(createRoundedBoxGeometry(0.60, 0.40, 0.032, 4, 3, 2, 0.01), 0xfff8ea, doorPivot, {
        pos: [0.30, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Crisp cedar shoji lattice bars
      for (const ly of [-0.09, 0.09]) {
        addHeroMesh(createRoundedBoxGeometry(0.56, 0.022, 0.042, 2, 2, 2, 0.004), 0xc78d56, doorPivot, {
          pos: [0.30, ly, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      for (const lx of [0.16, 0.44]) {
        addHeroMesh(createRoundedBoxGeometry(0.022, 0.36, 0.042, 2, 2, 2, 0.004), 0xc78d56, doorPivot, {
          pos: [lx, 0, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      doors.push({pivot: doorPivot, closedAngle: 0, openAngle: -1.15, recessMesh});

      // Small warm glowing washi-paper Andon lamp resting neatly atop the low tea chest
      addHeroMesh(createRoundedBoxGeometry(0.20, 0.26, 0.20, 4, 2, 4, 0.014), 0xfff4cf, shoji, {
        pos: [0.12, 0.73, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: {topColorHex: 0xfffbe6, shadowColorHex: 0xead49c},
      });
      addHeroMesh(createRoundedBoxGeometry(0.23, 0.03, 0.23, 3, 2, 3, 0.008), 0xc78d56, shoji, {
        pos: [0.12, 0.87, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    // =========================================================================
    // 9. RUMAH NENEK JOGLO (house_grandma)
    // =========================================================================
    case 'house_grandma': {
      const ink = 0x8a5838;
      const teakStyle: ThemedPaintedStyle = {topColorHex: 0xdca068, shadowColorHex: 0x9e6638, grainMode: 'wood'};
      const batikStyle: ThemedPaintedStyle = {topColorHex: 0xffc09e, shadowColorHex: 0xc27454, grainMode: 'fabric'};

      // CENTER-BACK: Carved Teak Javanese Dipan Daybed with Traditional Cylindrical Bolsters (Guling)
      const dipan = new THREE.Group();
      dipan.name = 'grandma_dipan_daybed';
      dipan.position.set(-0.12, 0, -0.68);
      root.add(dipan);
      // Four sturdy carved teak legs + corner finials
      for (const [lx, lz] of [
        [-0.92, 0.30],
        [0.92, 0.30],
        [-0.92, -0.30],
        [0.92, -0.30],
      ]) {
        addHeroMesh(new THREE.CylinderGeometry(0.048, 0.042, 0.78, 10), 0xc98952, dipan, {
          pos: [lx, 0.39, lz],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: teakStyle,
        });
        addHeroMesh(new THREE.SphereGeometry(0.06, 10, 8), 0xf6cf7e, dipan, {
          pos: [lx, 0.81, lz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Teak slatted daybed frame & carved back crest
      addHeroMesh(createRoundedBoxGeometry(1.92, 0.14, 0.68, 6, 2, 4, 0.025), 0xd4945c, dipan, {
        pos: [0, 0.32, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: teakStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(1.86, 0.42, 0.09, 6, 3, 2, 0.025), 0xc98952, dipan, {
        pos: [0, 0.72, -0.30],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: teakStyle,
      });
      addDeformableCushion(1.78, 0.16, 0.62, 0xe89a78, dipan, [0, 0.46, 0.01], 0.13, -0.12, {
        outlineColorHex: ink,
        paintedStyle: batikStyle,
        supportsProjection: false,
      });
      // Twin Javanese cylindrical guling bolsters
      for (const [gx, col] of [
        [-0.72, 0xfae08e],
        [0.72, 0x8cc2aa],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.48, 12), col, dipan, {
          pos: [gx, 0.60, 0.02],
          rot: [Math.PI / 2, 0, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }

      // LEFT: Classic Round Brass-Tray Tea Table with Ceramic Kettle & Kue Jar
      const teaTable = new THREE.Group();
      teaTable.name = 'grandma_tea_table';
      teaTable.position.set(-1.62, 0, -0.50);
      root.add(teaTable);
      addHeroMesh(new THREE.CylinderGeometry(0.055, 0.085, 0.46, 10), 0xc98952, teaTable, {
        pos: [0, 0.23, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.32, 0.30, 0.055, 16), 0xf6cf7e, teaTable, {
        pos: [0, 0.48, 0],
        outlineColorHex: 0x997034,
        supportsProjection: false,
      });
      // Vintage floral tea kettle & snack jar
      addHeroMesh(new THREE.SphereGeometry(0.11, 12, 10), 0x8cc4ad, teaTable, {
        pos: [-0.08, 0.60, 0],
        outlineColorHex: 0x4b7a68,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.16, 10), 0xfff5dc, teaTable, {
        pos: [0.14, 0.59, 0.05],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      // RIGHT: Carved Antique Glass-Front Teak Bufet (door swings open!)
      const bufet = new THREE.Group();
      bufet.name = 'grandma_antique_bufet';
      bufet.position.set(1.58, 0, -0.58);
      bufet.rotation.y = -0.24;
      root.add(bufet);
      addHeroMesh(createRoundedBoxGeometry(0.76, 1.06, 0.46, 5, 4, 4, 0.03), 0xc98952, bufet, {
        pos: [0, 0.53, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: teakStyle,
      });
      // Decorative Joglo crown molding
      addHeroMesh(createRoundedBoxGeometry(0.84, 0.09, 0.52, 4, 2, 4, 0.02), 0xdca068, bufet, {
        pos: [0, 1.09, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      const recessMesh = addDoorRecess(ctx, bufet, 0.62, 0.86, [0, 0.53, 0.22]);
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.33, 0.53, 0.235);
      bufet.add(doorPivot);
      addHeroMesh(createRoundedBoxGeometry(0.66, 0.88, 0.04, 4, 3, 2, 0.015), 0xebb780, doorPivot, {
        pos: [0.33, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: teakStyle,
      });
      // Tinted glass display pane + brass knob
      addHeroMesh(createRoundedBoxGeometry(0.48, 0.42, 0.048, 2, 2, 2, 0.008), 0xdff4f8, doorPivot, {
        pos: [0.33, 0.16, 0.004],
        opacity: 0.62,
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.036, 10, 8), 0xf6cf7e, doorPivot, {
        pos: [0.56, 0, 0.042],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      doors.push({pivot: doorPivot, closedAngle: 0, openAngle: -1.15, recessMesh});
      break;
    }

    // =========================================================================
    // 10. VILA TROPIS TAMAN (house_villa_bali)
    // =========================================================================
    case 'house_villa_bali': {
      const ink = 0x87684c;
      const rattanStyle: ThemedPaintedStyle = {topColorHex: 0xf4cc94, shadowColorHex: 0xbd8d5a, grainMode: 'wood'};
      const linenStyle: ThemedPaintedStyle = {topColorHex: 0xffffff, shadowColorHex: 0xddd0bc, grainMode: 'fabric'};

      // CENTER-BACK: Rattan Resort Canopy Daybed with Turquoise & Mango Pillows
      const daybed = new THREE.Group();
      daybed.name = 'villa_rattan_daybed';
      daybed.position.set(-0.10, 0, -0.68);
      root.add(daybed);
      addHeroMesh(createRoundedBoxGeometry(1.98, 0.28, 0.78, 8, 3, 4, 0.04), 0xe6b57e, daybed, {
        pos: [0, 0.18, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: rattanStyle,
      });
      // Open curved rattan side rails
      for (const sx of [-0.94, 0.94]) {
        addHeroMesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16, Math.PI), 0xdca66e, daybed, {
          pos: [sx, 0.32, 0],
          rot: [0, Math.PI / 2, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addDeformableCushion(1.86, 0.18, 0.72, 0xfff8ec, daybed, [0, 0.42, 0.01], 0.14, -0.10, {
        outlineColorHex: ink,
        paintedStyle: linenStyle,
        supportsProjection: false,
      });
      // Tropical aqua & mango accent pillows
      addHeroMesh(createRoundedBoxGeometry(0.42, 0.34, 0.14, 6, 4, 3, 0.06), 0x76ced9, daybed, {
        pos: [-0.62, 0.60, -0.18],
        rot: [-0.18, 0.22, 0.12],
        outlineColorHex: 0x468894,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.38, 0.32, 0.14, 6, 4, 3, 0.06), 0xfac878, daybed, {
        pos: [0.60, 0.59, -0.18],
        rot: [-0.18, -0.22, -0.12],
        outlineColorHex: 0xa6783c,
        supportsProjection: false,
      });

      // LEFT: Carved Limestone Tropical Urn with Lush Monstera Leaves + Rolled Towel Basket
      const resortLeft = new THREE.Group();
      resortLeft.name = 'villa_tropical_urn';
      resortLeft.position.set(-1.64, 0, -0.50);
      root.add(resortLeft);
      addHeroMesh(new THREE.CylinderGeometry(0.22, 0.16, 0.44, 12), 0xf6ebd8, resortLeft, {
        pos: [0, 0.22, 0],
        outlineColorHex: 0xa6947c,
        supportsProjection: false,
      });
      // Fan of 4 broad tropical palm/monstera fronds
      for (const [ang, tilt] of [
        [-0.45, 0.35],
        [0.45, -0.35],
        [0.0, 0.08],
        [0.85, -0.45],
      ]) {
        addHeroMesh(new THREE.SphereGeometry(0.18, 10, 8), 0x7ac48c, resortLeft, {
          pos: [Math.sin(ang) * 0.24, 0.66, Math.cos(ang) * 0.10 - 0.04],
          rot: [0.2, ang, tilt],
          outlineColorHex: 0x487c54,
          supportsProjection: false,
        });
      }
      // Woven basket with rolled turquoise resort towels
      addHeroMesh(new THREE.CylinderGeometry(0.18, 0.15, 0.22, 10), 0xe2b27c, resortLeft, {
        pos: [0.36, 0.11, 0.20],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.26, 10), 0x7ad6e2, resortLeft, {
        pos: [0.32, 0.24, 0.20],
        rot: [0, 0, 0.18],
        outlineColorHex: 0x468894,
        supportsProjection: false,
      });

      // RIGHT: Slatted Teak Villa Credenza with Fresh Coconut Drink & Umbrella on Top
      const credenza = new THREE.Group();
      credenza.name = 'villa_credenza';
      credenza.position.set(1.56, 0, -0.58);
      credenza.rotation.y = -0.24;
      root.add(credenza);
      addHeroMesh(createRoundedBoxGeometry(0.76, 0.74, 0.46, 5, 3, 4, 0.03), 0xe0ae76, credenza, {
        pos: [0, 0.42, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: rattanStyle,
      });
      for (const lx of [-0.30, 0.30]) {
        addHeroMesh(new THREE.CylinderGeometry(0.032, 0.026, 0.12, 8), 0xc7925c, credenza, {
          pos: [lx, 0.06, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Fresh green coconut drink with pink straw on top
      addHeroMesh(new THREE.SphereGeometry(0.10, 12, 10), 0x9cd488, credenza, {
        pos: [-0.12, 0.87, 0.04],
        outlineColorHex: 0x528246,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), 0xff9eae, credenza, {
        pos: [-0.08, 0.99, 0.04],
        rot: [0, 0, -0.35],
        addOutline: false,
        supportsProjection: false,
      });
      const recessMesh = addDoorRecess(ctx, credenza, 0.62, 0.60, [0, 0.42, 0.22]);
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.33, 0.42, 0.235);
      credenza.add(doorPivot);
      addHeroMesh(createRoundedBoxGeometry(0.66, 0.62, 0.04, 4, 3, 2, 0.015), 0xf0c692, doorPivot, {
        pos: [0.33, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: rattanStyle,
      });
      doors.push({pivot: doorPivot, closedAngle: 0, openAngle: -1.15, recessMesh});
      break;
    }

    // =========================================================================
    // 11. KABIN KAYU PINUS (house_cabin_pine)
    // =========================================================================
    case 'house_cabin_pine': {
      const ink = 0x875434;
      const logStyle: ThemedPaintedStyle = {topColorHex: 0xe8b27a, shadowColorHex: 0xa66b3c, grainMode: 'wood'};
      const plaidStyle: ThemedPaintedStyle = {topColorHex: 0xffa89c, shadowColorHex: 0xba5e52, grainMode: 'fabric'};

      // CENTER-BACK: Chunky Pine Log-Frame Cabin Loveseat with Tartan Blanket
      const loveseat = new THREE.Group();
      loveseat.name = 'cabin_log_loveseat';
      loveseat.position.set(-0.15, 0, -0.68);
      root.add(loveseat);
      // Chunky round log armrests & base beams
      for (const sx of [-0.96, 0.96]) {
        addHeroMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.78, 12), 0xd4945a, loveseat, {
          pos: [sx, 0.44, 0],
          rot: [Math.PI / 2, 0, 0],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: logStyle,
        });
        addHeroMesh(new THREE.CylinderGeometry(0.08, 0.09, 0.44, 10), 0xc7844a, loveseat, {
          pos: [sx, 0.22, 0.24],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        addHeroMesh(new THREE.CylinderGeometry(0.08, 0.09, 0.44, 10), 0xc7844a, loveseat, {
          pos: [sx, 0.22, -0.24],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(1.84, 0.22, 0.72, 6, 2, 4, 0.03), 0xd99e68, loveseat, {
        pos: [0, 0.24, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: logStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(1.82, 0.54, 0.16, 6, 3, 2, 0.05), 0xe68478, loveseat, {
        pos: [0, 0.72, -0.28],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: plaidStyle,
      });
      addDeformableCushion(1.74, 0.18, 0.66, 0xe68478, loveseat, [0, 0.44, 0.02], 0.14, -0.15, {
        outlineColorHex: ink,
        paintedStyle: plaidStyle,
        supportsProjection: false,
      });
      // Cozy sage wool throw pillow
      addHeroMesh(createRoundedBoxGeometry(0.38, 0.34, 0.14, 5, 4, 3, 0.06), 0x82b896, loveseat, {
        pos: [-0.56, 0.66, -0.12],
        rot: [-0.14, 0.2, 0.12],
        outlineColorHex: 0x4c7c5e,
        supportsProjection: false,
      });

      // LEFT: Stacked Firewood Log Rack + Steaming Cocoa Mug on Pine Stump
      const logs = new THREE.Group();
      logs.name = 'cabin_firewood_rack';
      logs.position.set(-1.62, 0, -0.52);
      root.add(logs);
      // Dark iron U-rack frame
      addHeroMesh(createRoundedBoxGeometry(0.62, 0.05, 0.36, 3, 2, 3, 0.01), 0x6b5a52, logs, {
        pos: [0, 0.04, 0],
        outlineColorHex: 0x3e322c,
        supportsProjection: false,
      });
      for (const rx of [-0.29, 0.29]) {
        addHeroMesh(createRoundedBoxGeometry(0.05, 0.56, 0.34, 2, 3, 2, 0.01), 0x6b5a52, logs, {
          pos: [rx, 0.30, 0],
          outlineColorHex: 0x3e322c,
          supportsProjection: false,
        });
      }
      // Pyramid of 6 stacked birch/pine logs
      const logCoords: Array<[number, number]> = [
        [-0.16, 0.14],
        [0, 0.14],
        [0.16, 0.14],
        [-0.08, 0.27],
        [0.08, 0.27],
        [0, 0.40],
      ];
      for (const [lx, ly] of logCoords) {
        addHeroMesh(new THREE.CylinderGeometry(0.072, 0.072, 0.38, 10), 0xdca06a, logs, {
          pos: [lx, ly, 0],
          rot: [Math.PI / 2, 0, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Enamel cocoa mug resting beside rack
      addHeroMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 10), 0xeb7868, logs, {
        pos: [0.42, 0.06, 0.20],
        outlineColorHex: 0x964236,
        supportsProjection: false,
      });

      // RIGHT: Iron-Banded Pine Kindling Trunk (hinged lid opens!)
      const trunk = new THREE.Group();
      trunk.name = 'cabin_kindling_trunk';
      trunk.position.set(1.56, 0, -0.58);
      trunk.rotation.y = -0.24;
      root.add(trunk);
      buildHingedLidBox(ctx, trunk, {
        w: 0.78,
        bodyH: 0.42,
        lidH: 0.11,
        d: 0.48,
        bodyColor: 0xd4965e,
        lidColor: 0xe8b27c,
        claspColor: 0xfcb868,
        bandColor: 0x6e5a4c,
        ink,
        woodStyle: logStyle,
      });
      break;
    }

    // =========================================================================
    // 12. LOTENG BINTANG (house_attic_loft)
    // =========================================================================
    case 'house_attic_loft': {
      const ink = 0x5c6b99;
      const beanStyle: ThemedPaintedStyle = {topColorHex: 0xbad0ff, shadowColorHex: 0x6b82ba, grainMode: 'fabric'};

      // CENTER-BACK: Oversized Star-Patched Plush Reading Beanbag + Moon Pillow
      const bean = new THREE.Group();
      bean.name = 'attic_star_beanbag';
      bean.position.set(-0.22, 0, -0.62);
      root.add(bean);
      addHeroMesh(createRoundedBoxGeometry(1.26, 0.28, 1.08, 10, 4, 8, 0.12), 0x869cd4, bean, {
        pos: [0, 0.15, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: beanStyle,
      });
      addDeformableCushion(1.12, 0.26, 0.94, 0x97aee6, bean, [0, 0.34, 0.02], 0.16, -0.22, {
        outlineColorHex: ink,
        paintedStyle: beanStyle,
        supportsProjection: false,
      });
      // Golden star pillow tucked into beanbag
      addHeroMesh(new THREE.OctahedronGeometry(0.18, 0), 0xffe288, bean, {
        pos: [-0.42, 0.56, -0.22],
        rot: [0.2, 0.4, 0.2],
        outlineColorHex: 0x997c38,
        supportsProjection: false,
      });

      // LEFT: Stargazing Telescope on Tripod + Illuminated Pastel Globe on Stool
      const astro = new THREE.Group();
      astro.name = 'attic_telescope_globe';
      astro.position.set(-1.60, 0, -0.50);
      root.add(astro);
      buildTelescopeTripod(ctx, astro, {
        tubeColor: 0x97aee6,
        brassColor: 0xffe088,
        legColor: 0xe0aa78,
        ink,
        scale: 0.96,
      });
      // Illuminated world globe on tiny stand beside telescope
      addHeroMesh(new THREE.CylinderGeometry(0.10, 0.12, 0.06, 10), 0xe0aa78, astro, {
        pos: [0.42, 0.03, 0.18],
        outlineColorHex: 0x8a5e3c,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.15, 14, 12), 0x92d8e4, astro, {
        pos: [0.42, 0.24, 0.18],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.18, 0.016, 8, 18, Math.PI), 0xf6cf76, astro, {
        pos: [0.42, 0.24, 0.18],
        rot: [0, 0, -Math.PI / 2],
        outlineColorHex: 0x8f6b32,
        supportsProjection: false,
      });

      // RIGHT: Vintage Leather-Strapped Travel Trunk with Stickers (hinged lid!)
      const trunk = new THREE.Group();
      trunk.name = 'attic_vintage_trunk';
      trunk.position.set(1.54, 0, -0.58);
      trunk.rotation.y = -0.24;
      root.add(trunk);
      buildHingedLidBox(ctx, trunk, {
        w: 0.80,
        bodyH: 0.40,
        lidH: 0.11,
        d: 0.48,
        bodyColor: 0xdca676,
        lidColor: 0xf0be8e,
        claspColor: 0xffe288,
        bandColor: 0x9e6c48,
        ink: 0x7d5336,
        insideContent: (inner) => {
          // Stacked storybook & plush star inside attic trunk
          addHeroMesh(createRoundedBoxGeometry(0.28, 0.08, 0.20, 3, 2, 3, 0.01), 0xf7a294, inner, {
            pos: [-0.12, 0.04, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.OctahedronGeometry(0.10, 0), 0xffe484, inner, {
            pos: [0.16, 0.06, 0],
            outlineColorHex: 0x997c38,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    // =========================================================================
    // 13. RUMAH PANGGUNG PANTAI (house_beach_bungalow)
    // =========================================================================
    case 'house_beach_bungalow': {
      const ink = 0x5c8b96;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xf2dfc2, shadowColorHex: 0xbfa686, grainMode: 'wood'};
      const linenStyle: ThemedPaintedStyle = {topColorHex: 0xffffff, shadowColorHex: 0xd4e2e0, grainMode: 'fabric'};

      // CENTER-BACK: Driftwood Coastal Lounge Bench with Aqua Striped Cushions
      const lounge = new THREE.Group();
      lounge.name = 'bungalow_driftwood_lounge';
      lounge.position.set(-0.10, 0, -0.68);
      root.add(lounge);
      for (const [lx, lz] of [
        [-0.88, 0.28],
        [0.88, 0.28],
        [-0.88, -0.28],
        [0.88, -0.28],
      ]) {
        addHeroMesh(new THREE.CylinderGeometry(0.05, 0.044, 0.30, 10), 0xe6cda8, lounge, {
          pos: [lx, 0.15, lz],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(1.92, 0.14, 0.70, 6, 2, 4, 0.03), 0xe6cda8, lounge, {
        pos: [0, 0.31, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      // Open slatted driftwood back
      for (const bx of [-0.68, -0.34, 0, 0.34, 0.68]) {
        addHeroMesh(createRoundedBoxGeometry(0.10, 0.50, 0.06, 2, 2, 2, 0.015), 0xe6cda8, lounge, {
          pos: [bx, 0.62, -0.30],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(1.90, 0.09, 0.08, 6, 2, 2, 0.02), 0xe6cda8, lounge, {
        pos: [0, 0.88, -0.30],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(1.78, 0.17, 0.64, 0xf8fcf8, lounge, [0, 0.45, 0.02], 0.14, -0.10, {
        outlineColorHex: ink,
        paintedStyle: linenStyle,
        supportsProjection: false,
      });
      // Aqua & coral coastal pillows
      addHeroMesh(createRoundedBoxGeometry(0.38, 0.32, 0.13, 5, 4, 3, 0.055), 0x7fd4de, lounge, {
        pos: [-0.60, 0.66, -0.14],
        rot: [-0.14, 0.2, 0.14],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.30, 0.13, 5, 4, 3, 0.055), 0xf7a48c, lounge, {
        pos: [0.60, 0.65, -0.14],
        rot: [-0.14, -0.2, -0.14],
        outlineColorHex: 0xa66250,
        supportsProjection: false,
      });

      // LEFT: Upright Pastel Striped Surfboard + Woven Beach Bag with Starfish
      const surf = new THREE.Group();
      surf.name = 'bungalow_surfboard';
      surf.position.set(-1.62, 0, -0.52);
      root.add(surf);
      const boardGeo = createRoundedBoxGeometry(0.38, 1.34, 0.07, 6, 8, 2, 0.12);
      addHeroMesh(boardGeo, 0x86dce6, surf, {
        pos: [-0.06, 0.67, -0.08],
        rot: [-0.08, 0.28, -0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Center coral racing stripe on surfboard
      addHeroMesh(createRoundedBoxGeometry(0.10, 1.18, 0.082, 3, 6, 2, 0.02), 0xf8a48c, surf, {
        pos: [-0.06, 0.67, -0.08],
        rot: [-0.08, 0.28, -0.06],
        addOutline: false,
        supportsProjection: false,
      });
      // Woven beach tote + coral starfish on floor
      addHeroMesh(createRoundedBoxGeometry(0.34, 0.28, 0.20, 4, 3, 3, 0.04), 0xf0cfa2, surf, {
        pos: [0.28, 0.14, 0.16],
        rot: [0, 0.24, 0],
        outlineColorHex: 0x997852,
        supportsProjection: false,
      });

      // RIGHT: Aqua Painted Sea-Chest with Hinged Lid
      const chest = new THREE.Group();
      chest.name = 'bungalow_sea_chest';
      chest.position.set(1.56, 0, -0.58);
      chest.rotation.y = -0.24;
      root.add(chest);
      buildHingedLidBox(ctx, chest, {
        w: 0.78,
        bodyH: 0.42,
        lidH: 0.10,
        d: 0.48,
        bodyColor: 0x86d2dc,
        lidColor: 0xb2ecf2,
        claspColor: 0xf8a68c,
        bandColor: 0xe6cda8,
        ink,
      });
      break;
    }

    // =========================================================================
    // 14. RUMAH KACA BUNGA (house_greenhouse)
    // =========================================================================
    case 'house_greenhouse': {
      const ink = 0x58856c;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xecb982, shadowColorHex: 0xb37c4a, grainMode: 'wood'};
      const cushionStyle: ThemedPaintedStyle = {topColorHex: 0xffffff, shadowColorHex: 0xded0b6, grainMode: 'fabric'};

      // CENTER-BACK: Slatted Sage-Green Conservatory Garden Bench
      const bench = new THREE.Group();
      bench.name = 'greenhouse_garden_bench';
      bench.position.set(-0.12, 0, -0.68);
      root.add(bench);
      for (const [lx, lz] of [
        [-0.86, 0.26],
        [0.86, 0.26],
        [-0.86, -0.26],
        [0.86, -0.26],
      ]) {
        addHeroMesh(createRoundedBoxGeometry(0.08, 0.56, 0.08, 2, 3, 2, 0.015), 0x84bd9e, bench, {
          pos: [lx, 0.28, lz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      for (const by of [0.64, 0.80]) {
        addHeroMesh(createRoundedBoxGeometry(1.78, 0.11, 0.055, 6, 2, 2, 0.016), 0x84bd9e, bench, {
          pos: [0, by, -0.26],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(1.82, 0.09, 0.58, 6, 2, 4, 0.02), 0x84bd9e, bench, {
        pos: [0, 0.34, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(1.68, 0.15, 0.54, 0xfff4e0, bench, [0, 0.45, 0.02], 0.13, -0.12, {
        outlineColorHex: ink,
        paintedStyle: cushionStyle,
        supportsProjection: false,
      });

      // LEFT: 3-Tier Wooden Plant Stand with Terracotta Pots, Blooms & Copper Watering Can
      const stand = new THREE.Group();
      stand.name = 'greenhouse_plant_stand';
      stand.position.set(-1.62, 0, -0.52);
      stand.rotation.y = 0.20;
      root.add(stand);
      // 3 stepped wooden shelves
      for (const [sy, sz] of [
        [0.24, 0.16],
        [0.52, 0.0],
        [0.80, -0.16],
      ]) {
        addHeroMesh(createRoundedBoxGeometry(0.68, 0.055, 0.24, 4, 2, 2, 0.014), 0xe2ae78, stand, {
          pos: [0, sy, sz],
          outlineColorHex: 0x8a5e38,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      for (const sx of [-0.30, 0.30]) {
        addHeroMesh(createRoundedBoxGeometry(0.055, 0.84, 0.055, 2, 3, 2, 0.01), 0xd49d68, stand, {
          pos: [sx, 0.42, -0.16],
          outlineColorHex: 0x8a5e38,
          supportsProjection: false,
        });
      }
      // Terracotta pots & leafy blooms across the tiers
      for (const [px, py, pz, leafCol] of [
        [-0.16, 0.34, 0.16, 0x8fd48c],
        [0.16, 0.34, 0.16, 0xffa6b4],
        [0.0, 0.62, 0.0, 0x9cd98a],
        [-0.14, 0.90, -0.16, 0xffe084],
        [0.16, 0.90, -0.16, 0x80c994],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.085, 0.065, 0.14, 10), 0xe89474, stand, {
          pos: [px, py, pz],
          outlineColorHex: 0x96543c,
          supportsProjection: false,
        });
        addHeroMesh(new THREE.SphereGeometry(0.10, 10, 8), leafCol, stand, {
          pos: [px, py + 0.13, pz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }

      // RIGHT: Hinged Sage Potting Tool Cabinet with Glass Bell Cloche on Top
      const potCab = new THREE.Group();
      potCab.name = 'greenhouse_potting_cabinet';
      potCab.position.set(1.56, 0, -0.58);
      potCab.rotation.y = -0.24;
      root.add(potCab);
      addHeroMesh(createRoundedBoxGeometry(0.74, 0.88, 0.46, 5, 3, 4, 0.03), 0x8ac2a4, potCab, {
        pos: [0, 0.44, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Glass dome cloche protecting a golden sprout on top
      addHeroMesh(new THREE.SphereGeometry(0.10, 10, 8), 0x92d888, potCab, {
        pos: [0, 0.96, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.19, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), 0xe2f7ff, potCab, {
        pos: [0, 0.88, 0],
        opacity: 0.42,
        outlineColorHex: 0x7cb8cc,
        supportsProjection: false,
      });
      const recessMesh = addDoorRecess(ctx, potCab, 0.60, 0.74, [0, 0.44, 0.22]);
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.32, 0.44, 0.235);
      potCab.add(doorPivot);
      addHeroMesh(createRoundedBoxGeometry(0.64, 0.76, 0.04, 4, 3, 2, 0.015), 0xabdfc4, doorPivot, {
        pos: [0.32, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.035, 10, 8), 0xf09c7c, doorPivot, {
        pos: [0.54, 0, 0.042],
        outlineColorHex: 0x96543c,
        supportsProjection: false,
      });
      doors.push({pivot: doorPivot, closedAngle: 0, openAngle: -1.15, recessMesh});
      break;
    }

    // =========================================================================
    // 15. STASIUN KERETA KLASIK (station_train)
    // =========================================================================
    case 'station_train': {
      const ink = 0x528078;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xf2c288, shadowColorHex: 0xb87e4c, grainMode: 'wood'};

      // CENTER-BACK: Classic Mint Cast-Iron & Oak Platform Bench + Vintage Leather Suitcase
      const bench = new THREE.Group();
      bench.name = 'station_platform_bench';
      bench.position.set(-0.15, 0, -0.68);
      root.add(bench);
      for (const sx of [-0.88, 0.88]) {
        addHeroMesh(createRoundedBoxGeometry(0.08, 0.60, 0.54, 3, 3, 4, 0.02), 0x78bdb2, bench, {
          pos: [sx, 0.30, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(1.86, 0.10, 0.56, 6, 2, 4, 0.022), 0xe6ac72, bench, {
        pos: [0, 0.34, 0],
        outlineColorHex: 0x8a5e38,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      for (const by of [0.64, 0.80]) {
        addHeroMesh(createRoundedBoxGeometry(1.86, 0.12, 0.06, 6, 2, 2, 0.018), 0xe6ac72, bench, {
          pos: [0, by, -0.26],
          outlineColorHex: 0x8a5e38,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      addDeformableCushion(1.42, 0.14, 0.52, 0xedb47c, bench, [-0.14, 0.45, 0.02], 0.12, -0.29, {
        outlineColorHex: 0x8a5e38,
        paintedStyle: woodStyle,
        supportsProjection: false,
      });
      // Vintage travel suitcase resting on floor right beside bench
      addHeroMesh(createRoundedBoxGeometry(0.42, 0.32, 0.18, 4, 3, 3, 0.03), 0xeb8c78, bench, {
        pos: [0.80, 0.16, 0.36],
        rot: [0, -0.32, 0],
        outlineColorHex: 0x994a3c,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.14, 0.05, 0.04, 2, 2, 2, 0.01), 0xf6cf7e, bench, {
        pos: [0.80, 0.34, 0.36],
        rot: [0, -0.32, 0],
        outlineColorHex: 0x8f6b32,
        supportsProjection: false,
      });

      // LEFT: Vintage Station Platform Signpost & Railway Signal Lantern
      const sign = new THREE.Group();
      sign.name = 'station_signpost';
      sign.position.set(-1.62, 0, -0.52);
      root.add(sign);
      addHeroMesh(new THREE.CylinderGeometry(0.14, 0.18, 0.12, 12), 0x78bdb2, sign, {
        pos: [0, 0.06, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.045, 0.052, 1.32, 10), 0x78bdb2, sign, {
        pos: [0, 0.72, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Classic round platform clock / station badge at top
      addHeroMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 18), 0xfff8e8, sign, {
        pos: [0, 1.38, 0],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Platform directional sign arrow board
      addHeroMesh(createRoundedBoxGeometry(0.58, 0.18, 0.05, 4, 2, 2, 0.02), 0xfad278, sign, {
        pos: [0.16, 1.02, 0.04],
        outlineColorHex: 0x997434,
        supportsProjection: false,
      });

      // RIGHT: Coin-Operated Hinged Mint Luggage Locker Bank
      const locker = new THREE.Group();
      locker.name = 'station_luggage_locker';
      locker.position.set(1.56, 0, -0.58);
      locker.rotation.y = -0.24;
      root.add(locker);
      addHeroMesh(createRoundedBoxGeometry(0.76, 1.08, 0.46, 5, 4, 4, 0.03), 0x7cc2b6, locker, {
        pos: [0, 0.54, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      const recessMesh = addDoorRecess(ctx, locker, 0.62, 0.90, [0, 0.54, 0.22]);
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.33, 0.54, 0.235);
      locker.add(doorPivot);
      addHeroMesh(createRoundedBoxGeometry(0.66, 0.92, 0.04, 4, 3, 2, 0.015), 0xa4ded4, doorPivot, {
        pos: [0.33, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Brass coin slot & locker number plate
      addHeroMesh(createRoundedBoxGeometry(0.16, 0.10, 0.025, 2, 2, 2, 0.008), 0xfad278, doorPivot, {
        pos: [0.33, 0.28, 0.03],
        outlineColorHex: 0x8f6b32,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.06, 0.14, 0.03, 2, 2, 2, 0.01), 0xfff8e8, doorPivot, {
        pos: [0.56, 0, 0.03],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      doors.push({pivot: doorPivot, closedAngle: 0, openAngle: -1.15, recessMesh});
      break;
    }

    // =========================================================================
    // 16. KLINIK HEWAN CERIA (clinic_vet)
    // =========================================================================
    case 'clinic_vet': {
      const ink = 0x56877a;
      const padStyle: ThemedPaintedStyle = {topColorHex: 0xb6f0de, shadowColorHex: 0x6ab09c, grainMode: 'fabric'};

      // CENTER-BACK: Stainless & Mint Veterinary Exam Table with Padded Pet Mat
      const exam = new THREE.Group();
      exam.name = 'vet_exam_table';
      exam.position.set(-0.12, 0, -0.68);
      root.add(exam);
      // Central hydraulic clinic pedestal base
      addHeroMesh(createRoundedBoxGeometry(0.76, 0.09, 0.54, 4, 2, 4, 0.025), 0xdceae6, exam, {
        pos: [0, 0.045, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.16, 0.18, 0.34, 12), 0xeef5f2, exam, {
        pos: [0, 0.22, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Clean rounded exam tabletop + soft mint pet cushion
      addHeroMesh(createRoundedBoxGeometry(1.78, 0.10, 0.72, 6, 2, 4, 0.03), 0xfaf6ee, exam, {
        pos: [0, 0.39, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(1.58, 0.14, 0.62, 0x8ed6c2, exam, [0, 0.50, 0], 0.13, -0.12, {
        outlineColorHex: ink,
        paintedStyle: padStyle,
        supportsProjection: false,
      });
      // Cute paw-print pillow on left corner of exam table
      addHeroMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), 0xffab96, exam, {
        pos: [-0.62, 0.60, -0.14],
        outlineColorHex: 0xa65c4a,
        supportsProjection: false,
      });

      // LEFT: Pet Weighing Scale + Rolling Treat-Jar Cart
      const vetLeft = new THREE.Group();
      vetLeft.name = 'vet_scale_and_cart';
      vetLeft.position.set(-1.62, 0, -0.50);
      root.add(vetLeft);
      // Low pet weighing scale platform + dial post
      addHeroMesh(createRoundedBoxGeometry(0.56, 0.08, 0.44, 4, 2, 4, 0.02), 0xeef6f2, vetLeft, {
        pos: [0.06, 0.04, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.44, 0.03, 0.32, 3, 2, 3, 0.01), 0x98decb, vetLeft, {
        pos: [0.06, 0.095, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.028, 0.032, 0.78, 8), 0xdceae6, vetLeft, {
        pos: [-0.14, 0.44, -0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 14), 0xfffdf8, vetLeft, {
        pos: [-0.14, 0.86, -0.06],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Treat jar filled with biscuits
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12), 0xffe492, vetLeft, {
        pos: [0.36, 0.11, -0.14],
        outlineColorHex: 0x9e7c38,
        supportsProjection: false,
      });

      // RIGHT: White-and-Mint Hinged Veterinary Medicine Cabinet with Red Cross Emblem
      const medCab = new THREE.Group();
      medCab.name = 'vet_medicine_cabinet';
      medCab.position.set(1.56, 0, -0.58);
      medCab.rotation.y = -0.24;
      root.add(medCab);
      addHeroMesh(createRoundedBoxGeometry(0.74, 1.02, 0.44, 5, 4, 4, 0.03), 0xf6f0e6, medCab, {
        pos: [0, 0.51, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      const recessMesh = addDoorRecess(ctx, medCab, 0.60, 0.86, [0, 0.51, 0.215]);
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.32, 0.51, 0.23);
      medCab.add(doorPivot);
      addHeroMesh(createRoundedBoxGeometry(0.64, 0.88, 0.04, 4, 3, 2, 0.015), 0x98decb, doorPivot, {
        pos: [0.32, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Cheerful coral medical cross badge on cabinet front
      addHeroMesh(createRoundedBoxGeometry(0.24, 0.08, 0.03, 2, 2, 2, 0.01), 0xfa8e78, doorPivot, {
        pos: [0.32, 0.14, 0.028],
        outlineColorHex: 0xa64838,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.08, 0.24, 0.03, 2, 2, 2, 0.01), 0xfa8e78, doorPivot, {
        pos: [0.32, 0.14, 0.028],
        outlineColorHex: 0xa64838,
        supportsProjection: false,
      });
      doors.push({pivot: doorPivot, closedAngle: 0, openAngle: -1.15, recessMesh});
      break;
    }

    // =========================================================================
    // 17. PASAR MALAM LENTERA (night_market)
    // =========================================================================
    case 'night_market': {
      const ink = 0x875436;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xebb47c, shadowColorHex: 0xb07244, grainMode: 'wood'};
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xffb8a0, shadowColorHex: 0xc96e54, grainMode: 'fabric'};

      // CENTER-BACK: Wooden Night-Market Stall Bench + Low Ramen Noodle Table with Bowls
      const stallSeat = new THREE.Group();
      stallSeat.name = 'night_market_stall_bench';
      stallSeat.position.set(-0.14, 0, -0.68);
      root.add(stallSeat);
      // Warm slatted street-food bench
      for (const sx of [-0.66, 0.66]) {
        addHeroMesh(createRoundedBoxGeometry(0.10, 0.34, 0.48, 3, 2, 3, 0.02), 0xd4925c, stallSeat, {
          pos: [sx, 0.17, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(1.66, 0.09, 0.52, 6, 2, 4, 0.02), 0xe0a26a, stallSeat, {
        pos: [0, 0.34, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addDeformableCushion(1.52, 0.13, 0.48, 0xf59276, stallSeat, [0, 0.44, 0], 0.12, -0.14, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });
      // Cute side stool with steaming ramen bowl beside bench
      addHeroMesh(new THREE.CylinderGeometry(0.18, 0.16, 0.38, 10), 0xdc9a62, stallSeat, {
        pos: [1.02, 0.19, 0.10],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), 0xf07864, stallSeat, {
        pos: [1.02, 0.48, 0.10],
        outlineColorHex: 0x993e30,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12), 0xffe696, stallSeat, {
        pos: [1.02, 0.47, 0.10],
        addOutline: false,
        supportsProjection: false,
      });

      // LEFT: Glowing Red-and-Gold Hanging Lantern Stand with Night-Market Banner
      const lanternStand = new THREE.Group();
      lanternStand.name = 'night_market_lantern_stand';
      lanternStand.position.set(-1.62, 0, -0.52);
      root.add(lanternStand);
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.10, 0.36, 3, 2, 3, 0.02), 0xc9844e, lanternStand, {
        pos: [0, 0.05, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.04, 0.048, 1.36, 8), 0xd4925c, lanternStand, {
        pos: [-0.08, 0.72, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.54, 8), 0xd4925c, lanternStand, {
        pos: [0.16, 1.32, 0],
        rot: [0, 0, Math.PI / 2],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Glowing paper lantern hanging from arm
      addHeroMesh(new THREE.SphereGeometry(0.19, 14, 12), 0xffc078, lanternStand, {
        pos: [0.30, 1.06, 0],
        outlineColorHex: 0xb35c36,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 10), 0x944c38, lanternStand, {
        pos: [0.30, 1.24, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 10), 0x944c38, lanternStand, {
        pos: [0.30, 0.88, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Vertical pastel festival pennant
      addHeroMesh(createRoundedBoxGeometry(0.20, 0.56, 0.03, 3, 4, 2, 0.01), 0xf79a86, lanternStand, {
        pos: [-0.08, 0.64, 0.07],
        outlineColorHex: 0xa64e3e,
        supportsProjection: false,
      });

      // RIGHT: Hinged Glass Street-Snack Display Showcase with Skewers & Buns
      const showcase = new THREE.Group();
      showcase.name = 'night_market_snack_showcase';
      showcase.position.set(1.56, 0, -0.58);
      showcase.rotation.y = -0.24;
      root.add(showcase);
      buildHingedLidBox(ctx, showcase, {
        w: 0.78,
        bodyH: 0.52,
        lidH: 0.24,
        d: 0.48,
        bodyColor: 0xe2a46c,
        lidColor: 0xfff5dc,
        claspColor: 0xffd472,
        ink,
        lidGlass: true,
        woodStyle,
        insideContent: (inner) => {
          for (const [sx, col] of [
            [-0.18, 0xffd278],
            [0.0, 0xff9a82],
            [0.18, 0xfff2d2],
          ] as const) {
            addHeroMesh(new THREE.SphereGeometry(0.075, 10, 8), col, inner, {
              pos: [sx, 0.06, 0.02],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      break;
    }

    // =========================================================================
    // 18. STUDIO MUSIK & REKAMAN (music_studio)
    // =========================================================================
    case 'music_studio': {
      const ink = 0x6b5240;
      const leatherStyle: ThemedPaintedStyle = {topColorHex: 0xffca96, shadowColorHex: 0xc27e4c, grainMode: 'fabric'};

      // CENTER-BACK: Acoustic Studio Lounge Bench + Warm Guitar Amplifier Stack beside it
      const studioSeat = new THREE.Group();
      studioSeat.name = 'music_studio_bench';
      studioSeat.position.set(-0.14, 0, -0.68);
      root.add(studioSeat);
      // Sleek matte-slate metal studio frame legs
      for (const sx of [-0.78, 0.78]) {
        addHeroMesh(createRoundedBoxGeometry(0.08, 0.36, 0.58, 3, 2, 4, 0.02), 0x6f879c, studioSeat, {
          pos: [sx, 0.18, 0],
          outlineColorHex: 0x435668,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(1.74, 0.10, 0.62, 6, 2, 4, 0.025), 0x7c96ad, studioSeat, {
        pos: [0, 0.35, 0],
        outlineColorHex: 0x435668,
        supportsProjection: false,
      });
      addDeformableCushion(1.62, 0.16, 0.58, 0xf0aa72, studioSeat, [0, 0.47, 0.01], 0.14, -0.14, {
        outlineColorHex: ink,
        paintedStyle: leatherStyle,
        supportsProjection: false,
      });
      // Tufted acoustic bolster pillow
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 12), 0x84b4c6, studioSeat, {
        pos: [-0.62, 0.60, -0.12],
        rot: [0, 0, Math.PI / 2],
        outlineColorHex: 0x4a7282,
        supportsProjection: false,
      });
      // Vintage Pastel Guitar Amplifier resting next to seat!
      const amp = new THREE.Group();
      amp.position.set(1.06, 0, -0.18);
      amp.rotation.y = -0.3;
      studioSeat.add(amp);
      addHeroMesh(createRoundedBoxGeometry(0.52, 0.50, 0.32, 4, 3, 3, 0.03), 0x7c96ad, amp, {
        pos: [0, 0.25, 0],
        outlineColorHex: 0x435668,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), 0xfce49e, amp, {
        pos: [0, 0.22, 0.155],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      // LEFT: Tall Vintage Condenser Microphone on Boom Stand + Pastel Electric Guitar on Stand!
      const micGroup = new THREE.Group();
      micGroup.name = 'music_mic_and_guitar';
      micGroup.position.set(-1.62, 0, -0.48);
      root.add(micGroup);
      // Mic round weighted base + upright pole + angled boom arm + chrome condenser capsule
      addHeroMesh(new THREE.CylinderGeometry(0.17, 0.19, 0.05, 14), 0x6f879c, micGroup, {
        pos: [-0.14, 0.025, 0.10],
        outlineColorHex: 0x435668,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.022, 0.024, 1.12, 8), 0x8ea6ba, micGroup, {
        pos: [-0.14, 0.58, 0.10],
        outlineColorHex: 0x435668,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.50, 8), 0x8ea6ba, micGroup, {
        pos: [0.06, 1.16, 0.10],
        rot: [0, 0, -1.18],
        outlineColorHex: 0x435668,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CapsuleGeometry(0.062, 0.10, 6, 10), 0xfce49e, micGroup, {
        pos: [0.28, 1.24, 0.10],
        rot: [0, 0, 0.25],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Pastel coral electric guitar standing upright beside mic
      addHeroMesh(createRoundedBoxGeometry(0.32, 0.44, 0.07, 6, 5, 2, 0.09), 0xf78c72, micGroup, {
        pos: [0.30, 0.26, -0.14],
        rot: [-0.14, 0.22, 0.06],
        outlineColorHex: 0xa64a38,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.07, 0.56, 0.04, 2, 4, 2, 0.01), 0xf0be8c, micGroup, {
        pos: [0.27, 0.72, -0.20],
        rot: [-0.14, 0.22, 0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      // RIGHT: Hinged Roadie Instrument Flight-Case topped with Pastel Synth Keyboard!
      const flightCase = new THREE.Group();
      flightCase.name = 'music_synth_flightcase';
      flightCase.position.set(1.56, 0, -0.58);
      flightCase.rotation.y = -0.24;
      root.add(flightCase);
      const lidPivot = buildHingedLidBox(ctx, flightCase, {
        w: 0.84,
        bodyH: 0.46,
        lidH: 0.10,
        d: 0.48,
        bodyColor: 0x7c96ad,
        lidColor: 0x9bb2c7,
        claspColor: 0xfce49e,
        bandColor: 0xdba26e,
        ink: 0x435668,
        insideContent: (inner) => {
          // Synthesizer keyboard keys revealed inside / on deck!
          addHeroMesh(createRoundedBoxGeometry(0.68, 0.07, 0.28, 4, 2, 3, 0.015), 0xfffaf0, inner, {
            pos: [0, 0.04, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          for (const kx of [-0.22, -0.12, 0.02, 0.12, 0.22]) {
            addHeroMesh(createRoundedBoxGeometry(0.045, 0.08, 0.14, 2, 2, 2, 0.006), 0x525d6b, inner, {
              pos: [kx, 0.055, -0.04],
              addOutline: false,
              supportsProjection: false,
            });
          }
        },
      });
      // Mini coral drum / headphones resting on closed lid
      addHeroMesh(new THREE.TorusGeometry(0.11, 0.026, 8, 16, Math.PI), 0xf78c72, lidPivot, {
        pos: [0, 0.14, 0.22],
        outlineColorHex: 0xa64a38,
        supportsProjection: false,
      });
      break;
    }

    // =========================================================================
    // 19. BENGKEL MAINAN & ROBOT (toy_workshop)
    // =========================================================================
    case 'toy_workshop': {
      const ink = 0x7d5a40;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xf2c288, shadowColorHex: 0xb87e4c, grainMode: 'wood'};
      const cushionStyle: ThemedPaintedStyle = {topColorHex: 0xffe8a6, shadowColorHex: 0xc99c4a, grainMode: 'fabric'};

      // CENTER-BACK: Toymaker's Craft Workbench Seat with Cushioned Pad & Tool Drawer
      const bench = new THREE.Group();
      bench.name = 'toy_craft_bench';
      bench.position.set(-0.14, 0, -0.68);
      root.add(bench);
      for (const [lx, lz] of [
        [-0.82, 0.26],
        [0.82, 0.26],
        [-0.82, -0.26],
        [0.82, -0.26],
      ]) {
        addHeroMesh(createRoundedBoxGeometry(0.10, 0.36, 0.10, 2, 2, 2, 0.02), 0x7eb8cf, bench, {
          pos: [lx, 0.18, lz],
          outlineColorHex: 0x48788c,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(1.80, 0.11, 0.62, 6, 2, 4, 0.025), 0xe4ad74, bench, {
        pos: [0, 0.35, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addDeformableCushion(1.66, 0.14, 0.56, 0xfacc78, bench, [0, 0.46, 0], 0.13, -0.14, {
        outlineColorHex: 0x997434,
        paintedStyle: cushionStyle,
        supportsProjection: false,
      });

      // LEFT: Cute 3D Articulated Pastel Toy Robot + Stacked Wooden ABC Blocks!
      const robotGroup = new THREE.Group();
      robotGroup.name = 'toy_workshop_robot';
      robotGroup.position.set(-1.62, 0, -0.50);
      robotGroup.rotation.y = 0.22;
      root.add(robotGroup);
      // Toy robot legs, boxy sky-blue torso, coral arms, cheerful head & antenna
      for (const rx of [-0.11, 0.11]) {
        addHeroMesh(createRoundedBoxGeometry(0.13, 0.24, 0.16, 3, 2, 3, 0.025), 0x8cd6a8, robotGroup, {
          pos: [rx, 0.12, 0],
          outlineColorHex: 0x4d8764,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(0.42, 0.38, 0.28, 4, 3, 3, 0.045), 0x88c8de, robotGroup, {
        pos: [0, 0.43, 0],
        outlineColorHex: 0x48788c,
        supportsProjection: false,
      });
      // Heart/gear dial on robot chest
      addHeroMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 12), 0xfce084, robotGroup, {
        pos: [0, 0.44, 0.145],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: 0x997434,
        supportsProjection: false,
      });
      for (const ax of [-0.28, 0.28]) {
        addHeroMesh(createRoundedBoxGeometry(0.11, 0.30, 0.12, 3, 2, 3, 0.03), 0xf59480, robotGroup, {
          pos: [ax, 0.46, 0],
          rot: [0, 0, ax < 0 ? 0.22 : -0.22],
          outlineColorHex: 0xa64e3e,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(0.32, 0.26, 0.24, 4, 3, 3, 0.045), 0xfff5dc, robotGroup, {
        pos: [0, 0.76, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Glowing robot eyes & golden antenna ball
      for (const ex of [-0.075, 0.075]) {
        addHeroMesh(new THREE.SphereGeometry(0.038, 10, 8), 0x62b4d4, robotGroup, {
          pos: [ex, 0.77, 0.12],
          outlineColorHex: 0x3b6c80,
          supportsProjection: false,
        });
      }
      addHeroMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), 0xf59480, robotGroup, {
        pos: [0, 0.94, 0],
        addOutline: false,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.05, 10, 8), 0xfce084, robotGroup, {
        pos: [0, 1.02, 0],
        outlineColorHex: 0x997434,
        supportsProjection: false,
      });
      // Stacked colorful wooden toy blocks beside robot
      addHeroMesh(createRoundedBoxGeometry(0.20, 0.20, 0.20, 3, 3, 3, 0.02), 0xf59480, robotGroup, {
        pos: [0.40, 0.10, 0.18],
        rot: [0, 0.25, 0],
        outlineColorHex: 0xa64e3e,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.18, 0.18, 0.18, 3, 3, 3, 0.02), 0xfce084, robotGroup, {
        pos: [0.39, 0.29, 0.18],
        rot: [0, -0.22, 0],
        outlineColorHex: 0x997434,
        supportsProjection: false,
      });

      // RIGHT: Hinged Toy-Parts Tool Chest with Wooden Mallet & Gears
      const toolChest = new THREE.Group();
      toolChest.name = 'toy_parts_chest';
      toolChest.position.set(1.56, 0, -0.58);
      toolChest.rotation.y = -0.24;
      root.add(toolChest);
      const lidPivot = buildHingedLidBox(ctx, toolChest, {
        w: 0.78,
        bodyH: 0.44,
        lidH: 0.10,
        d: 0.48,
        bodyColor: 0xe8b278,
        lidColor: 0x88c8de,
        claspColor: 0xf79680,
        ink,
        woodStyle,
        insideContent: (inner) => {
          addHeroMesh(new THREE.TorusGeometry(0.10, 0.032, 8, 12), 0xfce084, inner, {
            pos: [-0.12, 0.05, 0.02],
            rot: [Math.PI / 2, 0, 0],
            outlineColorHex: 0x997434,
            supportsProjection: false,
          });
          addHeroMesh(createRoundedBoxGeometry(0.16, 0.16, 0.16, 3, 3, 3, 0.02), 0x8cd6a8, inner, {
            pos: [0.16, 0.06, 0],
            outlineColorHex: 0x4d8764,
            supportsProjection: false,
          });
        },
      });
      // Toymaker's wooden mallet resting on lid
      addHeroMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.30, 8), 0xdfa66e, lidPivot, {
        pos: [-0.04, 0.13, 0.22],
        rot: [0, 0.25, Math.PI / 2],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), 0xf59480, lidPivot, {
        pos: [0.12, 0.14, 0.26],
        rot: [Math.PI / 2, 0.25, 0],
        outlineColorHex: 0xa64e3e,
        supportsProjection: false,
      });
      break;
    }

    // =========================================================================
    // 20. KEDAI ES KRIM & WAFEL (ice_cream_parlor)
    // =========================================================================
    case 'ice_cream_parlor': {
      const ink = 0x70998d;
      const boothStyle: ThemedPaintedStyle = {topColorHex: 0xffd2da, shadowColorHex: 0xd98494, grainMode: 'fabric'};

      // CENTER-BACK: Scalloped Pink-and-Mint Diner Booth Seat + Pedestal Sundae Table
      const booth = new THREE.Group();
      booth.name = 'ice_cream_diner_booth';
      booth.position.set(-0.14, 0, -0.68);
      root.add(booth);
      // Mint rounded diner booth base
      addHeroMesh(createRoundedBoxGeometry(1.66, 0.30, 0.66, 8, 3, 4, 0.04), 0x94dbc8, booth, {
        pos: [-0.14, 0.15, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Scalloped strawberry-pink vertical diner backrest channels
      for (const sx of [-0.66, -0.32, 0.02, 0.36]) {
        addHeroMesh(createRoundedBoxGeometry(0.32, 0.68, 0.16, 5, 4, 3, 0.07), 0xffaeb8, booth, {
          pos: [sx, 0.68, -0.26],
          outlineColorHex: 0xa65c6b,
          supportsProjection: false,
          paintedStyle: boothStyle,
        });
      }
      addDeformableCushion(1.54, 0.18, 0.60, 0xffaeb8, booth, [-0.14, 0.40, 0.02], 0.14, -0.28, {
        outlineColorHex: 0xa65c6b,
        paintedStyle: boothStyle,
        supportsProjection: false,
      });
      // Round white bistro sundae table right beside booth with triple-scoop sundae!
      const bistro = new THREE.Group();
      bistro.position.set(0.88, 0, 0.16);
      booth.add(bistro);
      addHeroMesh(new THREE.CylinderGeometry(0.14, 0.18, 0.05, 14), 0x94dbc8, bistro, {
        pos: [0, 0.025, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.48, 10), 0xfff8f0, bistro, {
        pos: [0, 0.26, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.055, 18), 0xfffaf2, bistro, {
        pos: [0, 0.52, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Tall pastel sundae cup with 3 scoops + cherry on top
      addHeroMesh(new THREE.CylinderGeometry(0.09, 0.05, 0.14, 12), 0xdcf4fc, bistro, {
        pos: [0, 0.62, 0],
        outlineColorHex: 0x70a8ba,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.08, 10, 8), 0xffb4c4, bistro, {
        pos: [-0.04, 0.72, 0],
        outlineColorHex: 0xa65c6b,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.08, 10, 8), 0x9ce2cf, bistro, {
        pos: [0.05, 0.72, 0.02],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.075, 10, 8), 0xffe896, bistro, {
        pos: [0, 0.81, 0],
        outlineColorHex: 0xa68a3c,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.032, 8, 8), 0xf05e6e, bistro, {
        pos: [0, 0.89, 0],
        addOutline: false,
        supportsProjection: false,
      });

      // LEFT: Giant Decorative Triple-Scoop Soft-Serve Cone Display Stand!
      const giantCone = new THREE.Group();
      giantCone.name = 'ice_cream_giant_cone';
      giantCone.position.set(-1.62, 0, -0.50);
      root.add(giantCone);
      addHeroMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.10, 14), 0xfff7ec, giantCone, {
        pos: [0, 0.05, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Giant waffle cone pointing down into base
      addHeroMesh(new THREE.ConeGeometry(0.24, 0.56, 14), 0xebb87e, giantCone, {
        pos: [0, 0.38, 0],
        rot: [Math.PI, 0, 0],
        outlineColorHex: 0x996b3c,
        supportsProjection: false,
      });
      // Oversized strawberry, mint, and vanilla swirl scoops stacked high!
      addHeroMesh(new THREE.SphereGeometry(0.23, 14, 12), 0xffb4c4, giantCone, {
        pos: [0, 0.72, 0],
        outlineColorHex: 0xa65c6b,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.19, 14, 12), 0x9ce2cf, giantCone, {
        pos: [0.02, 0.96, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.14, 12, 10), 0xffe896, giantCone, {
        pos: [0, 1.15, 0],
        outlineColorHex: 0xa68a3c,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.055, 10, 8), 0xf05e6e, giantCone, {
        pos: [0, 1.29, 0],
        outlineColorHex: 0x96323e,
        supportsProjection: false,
      });

      // RIGHT: Glass-Topped Hinged Gelato Freezer Cart with Colorful Scoop Tubs inside!
      const freezer = new THREE.Group();
      freezer.name = 'ice_cream_gelato_freezer';
      freezer.position.set(1.56, 0, -0.58);
      freezer.rotation.y = -0.24;
      root.add(freezer);
      buildHingedLidBox(ctx, freezer, {
        w: 0.84,
        bodyH: 0.54,
        lidH: 0.08,
        d: 0.50,
        bodyColor: 0xfff7ec,
        lidColor: 0xdff6fc,
        claspColor: 0xffaeb8,
        bandColor: 0x9ce2cf,
        ink,
        lidGlass: true,
        insideContent: (inner) => {
          // 3 colorful gelato flavor tubs visible through glass lid!
          for (const [gx, col] of [
            [-0.22, 0xffaeb8],
            [0.0, 0x9ce2cf],
            [0.22, 0xffe896],
          ] as const) {
            addHeroMesh(createRoundedBoxGeometry(0.18, 0.12, 0.28, 3, 2, 3, 0.02), col, inner, {
              pos: [gx, 0.08, 0],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      // Cute pastel cart wheels
      for (const wx of [-0.30, 0.30]) {
        addHeroMesh(new THREE.TorusGeometry(0.10, 0.024, 8, 14), 0xffaeb8, freezer, {
          pos: [wx, 0.10, 0.24],
          outlineColorHex: 0xa65c6b,
          supportsProjection: false,
        });
      }
      break;
    }

    // =========================================================================
    // 21. RUANG MAINAN & LEGO (playroom_toys)
    // =========================================================================
    case 'playroom_toys': {
      const ink = 0x8c5e42;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xf4c890, shadowColorHex: 0xb8824e, grainMode: 'wood'};
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xc8f0de, shadowColorHex: 0x7eb89e, grainMode: 'fabric'};

      const bench = new THREE.Group();
      bench.name = 'playroom_cubby_bench';
      bench.position.set(-0.14, 0, -0.68);
      root.add(bench);
      addHeroMesh(createRoundedBoxGeometry(1.76, 0.38, 0.56, 6, 3, 4, 0.03), 0xe6b47e, bench, {
        pos: [0, 0.19, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      for (const [cx, col] of [[-0.52, 0xf6a690], [0, 0xfce084], [0.52, 0x8ccce0]] as const) {
        addHeroMesh(createRoundedBoxGeometry(0.42, 0.24, 0.06, 3, 2, 2, 0.015), col, bench, {
          pos: [cx, 0.19, 0.27],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addDeformableCushion(1.70, 0.16, 0.54, 0xb8e6d2, bench, [0, 0.44, 0.01], 0.13, -0.14, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });

      // LEFT: Colorful Wooden Block Tower & Ring Stacker
      const blocks = new THREE.Group();
      blocks.name = 'playroom_block_tower';
      blocks.position.set(-1.58, 0, -0.50);
      root.add(blocks);
      for (const [bx, by, bz, col] of [
        [-0.14, 0.13, 0, 0xf2947e],
        [0.14, 0.13, 0.03, 0x88c8de],
        [0, 0.39, 0.01, 0xfce084],
        [0, 0.63, 0, 0x9cd4b4],
      ] as const) {
        addHeroMesh(createRoundedBoxGeometry(0.25, 0.25, 0.25, 3, 3, 3, 0.025), col, blocks, {
          pos: [bx, by, bz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }

      // RIGHT: Hinged Pastel Toy Chest
      const chest = new THREE.Group();
      chest.name = 'playroom_toy_chest';
      chest.position.set(1.52, 0, -0.56);
      chest.rotation.y = -0.22;
      root.add(chest);
      buildHingedLidBox(ctx, chest, {
        w: 0.78,
        bodyH: 0.44,
        lidH: 0.08,
        d: 0.48,
        bodyColor: 0xfff3d8,
        lidColor: 0xf6a690,
        claspColor: 0xfce084,
        bandColor: 0x8ccce0,
        ink,
        insideContent: (inner) => {
          addHeroMesh(new THREE.SphereGeometry(0.11, 10, 8), 0xfce084, inner, {
            pos: [-0.12, 0.06, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(createRoundedBoxGeometry(0.18, 0.18, 0.18, 3, 3, 3, 0.02), 0x9cd4b4, inner, {
            pos: [0.14, 0.06, -0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    // =========================================================================
    // 22. TOKO HEWAN & PELIHARAAN (pet_shop)
    // =========================================================================
    case 'pet_shop': {
      const ink = 0x5c7c6e;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xf0c28e, shadowColorHex: 0xb68250, grainMode: 'wood'};
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xfff5e8, shadowColorHex: 0xdcc2a4, grainMode: 'fabric'};

      const bench = new THREE.Group();
      bench.name = 'pet_shop_bench';
      bench.position.set(-0.14, 0, -0.68);
      root.add(bench);
      addHeroMesh(createRoundedBoxGeometry(1.74, 0.36, 0.56, 6, 3, 4, 0.03), 0x88d4be, bench, {
        pos: [0, 0.18, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(1.66, 0.16, 0.54, 0xffebd6, bench, [0, 0.43, 0.01], 0.13, -0.14, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });

      // LEFT: Pastel Cat Scratching Tree
      const catTree = new THREE.Group();
      catTree.name = 'pet_shop_cat_tree';
      catTree.position.set(-1.58, 0, -0.54);
      root.add(catTree);
      addHeroMesh(createRoundedBoxGeometry(0.62, 0.08, 0.52, 4, 2, 4, 0.02), 0xf6b898, catTree, {
        pos: [0, 0.04, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.84, 10), 0xe6be8a, catTree, {
        pos: [0, 0.48, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14), 0xffebd6, catTree, {
        pos: [0, 0.92, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      // RIGHT: Hinged Pet Treat Trunk
      const trunk = new THREE.Group();
      trunk.name = 'pet_shop_treat_trunk';
      trunk.position.set(1.52, 0, -0.56);
      trunk.rotation.y = -0.22;
      root.add(trunk);
      buildHingedLidBox(ctx, trunk, {
        w: 0.74,
        bodyH: 0.42,
        lidH: 0.08,
        d: 0.46,
        bodyColor: 0xfff3de,
        lidColor: 0x88d4be,
        claspColor: 0xf6b898,
        ink,
        insideContent: (inner) => {
          addHeroMesh(new THREE.SphereGeometry(0.10, 10, 8), 0xf6a690, inner, {
            pos: [-0.10, 0.06, 0],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.SphereGeometry(0.09, 10, 8), 0xfce08c, inner, {
            pos: [0.12, 0.06, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    // =========================================================================
    // 23. TAMAN HIBURAN KARNAVAL (amusement_park)
    // =========================================================================
    case 'amusement_park': {
      const ink = 0x8c5c48;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xf6b29a, shadowColorHex: 0xc2705a, grainMode: 'wood'};
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xfff2f6, shadowColorHex: 0xe6b8c6, grainMode: 'fabric'};

      const bench = new THREE.Group();
      bench.name = 'carnival_plaza_bench';
      bench.position.set(-0.14, 0, -0.68);
      root.add(bench);
      for (const sx of [-0.84, 0.84]) {
        addHeroMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.54, 8), 0x8ccce4, bench, {
          pos: [sx, 0.27, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(1.78, 0.12, 0.56, 6, 2, 4, 0.02), 0xf69a86, bench, {
        pos: [0, 0.34, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(1.74, 0.28, 0.07, 6, 2, 2, 0.02), 0xf69a86, bench, {
        pos: [0, 0.72, -0.26],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addDeformableCushion(1.66, 0.15, 0.52, 0xffe4ec, bench, [0, 0.45, 0.02], 0.13, -0.14, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });

      // LEFT: Carnival Balloon Bouquet Stand
      const balloons = new THREE.Group();
      balloons.name = 'carnival_balloon_stand';
      balloons.position.set(-1.60, 0, -0.52);
      root.add(balloons);
      addHeroMesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 12), 0xfce084, balloons, {
        pos: [0, 0.06, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const [bx, by, bz, col] of [
        [-0.12, 0.96, 0, 0xf69a86],
        [0.12, 1.04, -0.04, 0x8ccce4],
        [0, 1.18, 0.04, 0xfce084],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.01, 0.01, by - 0.12, 6), 0xfff8ec, balloons, {
          pos: [bx * 0.5, by * 0.5, bz * 0.5],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        addHeroMesh(new THREE.SphereGeometry(0.16, 12, 10), col, balloons, {
          pos: [bx, by, bz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }

      // RIGHT: Hinged Carnival Prize Chest
      const prize = new THREE.Group();
      prize.name = 'carnival_prize_box';
      prize.position.set(1.54, 0, -0.56);
      prize.rotation.y = -0.24;
      root.add(prize);
      buildHingedLidBox(ctx, prize, {
        w: 0.76,
        bodyH: 0.46,
        lidH: 0.08,
        d: 0.48,
        bodyColor: 0xf69a86,
        lidColor: 0xfce084,
        claspColor: 0x8ccce4,
        bandColor: 0xfff8ec,
        ink,
        insideContent: (inner) => {
          addHeroMesh(new THREE.OctahedronGeometry(0.12, 0), 0xfce084, inner, {
            pos: [0, 0.08, 0],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    // =========================================================================
    // 24. PLANETARIUM & ROKET (space_planetarium)
    // =========================================================================
    case 'space_planetarium': {
      const ink = 0x2e365c;
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xd6e2ff, shadowColorHex: 0x8fa4d8, grainMode: 'fabric'};

      const bench = new THREE.Group();
      bench.name = 'planetarium_galaxy_bench';
      bench.position.set(-0.14, 0, -0.68);
      root.add(bench);
      addHeroMesh(createRoundedBoxGeometry(1.76, 0.36, 0.56, 6, 3, 4, 0.03), 0x5c689e, bench, {
        pos: [0, 0.18, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(1.68, 0.16, 0.54, 0xc2d4f8, bench, [0, 0.43, 0.01], 0.13, -0.14, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });

      // LEFT: Miniature Display Space Rocket
      const rocket = new THREE.Group();
      rocket.name = 'planetarium_rocket_display';
      rocket.position.set(-1.58, 0, -0.54);
      root.add(rocket);
      addHeroMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 12), 0x7a88b8, rocket, {
        pos: [0, 0.06, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.16, 0.20, 0.68, 12), 0xfff8ec, rocket, {
        pos: [0, 0.52, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.ConeGeometry(0.16, 0.32, 12), 0xf2947e, rocket, {
        pos: [0, 1.02, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.08, 10, 8), 0x88c8de, rocket, {
        pos: [0, 0.62, 0.15],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      // RIGHT: Hinged Telescope & Star-Map Chest
      const lensBox = new THREE.Group();
      lensBox.name = 'planetarium_lens_chest';
      lensBox.position.set(1.54, 0, -0.56);
      lensBox.rotation.y = -0.22;
      root.add(lensBox);
      buildHingedLidBox(ctx, lensBox, {
        w: 0.74,
        bodyH: 0.44,
        lidH: 0.08,
        d: 0.46,
        bodyColor: 0x5c689e,
        lidColor: 0xf6d884,
        claspColor: 0xfff8ec,
        bandColor: 0x88b4f0,
        ink,
        insideContent: (inner) => {
          addHeroMesh(new THREE.SphereGeometry(0.11, 10, 8), 0x88b4f0, inner, {
            pos: [0, 0.07, 0],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    // =========================================================================
    // 25. STUDIO LUKIS & KERAJINAN (art_atelier)
    // =========================================================================
    case 'art_atelier': {
      const ink = 0x8c5e44;
      const woodStyle: ThemedPaintedStyle = {topColorHex: 0xf0be86, shadowColorHex: 0xb67e4a, grainMode: 'wood'};
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xfff8ee, shadowColorHex: 0xdcc4a6, grainMode: 'fabric'};

      const bench = new THREE.Group();
      bench.name = 'atelier_artist_bench';
      bench.position.set(-0.14, 0, -0.68);
      root.add(bench);
      addHeroMesh(createRoundedBoxGeometry(1.74, 0.36, 0.56, 6, 3, 4, 0.03), 0xe2ae78, bench, {
        pos: [0, 0.18, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addDeformableCushion(1.66, 0.15, 0.52, 0xfbe8cf, bench, [0, 0.43, 0.01], 0.13, -0.14, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });

      // LEFT: Studio Painting Easel with Canvas
      const easel = new THREE.Group();
      easel.name = 'atelier_painting_easel';
      easel.position.set(-1.58, 0, -0.54);
      easel.rotation.y = 0.24;
      root.add(easel);
      for (const ex of [-0.22, 0.22]) {
        addHeroMesh(new THREE.CylinderGeometry(0.025, 0.025, 1.24, 6), 0xd49a64, easel, {
          pos: [ex, 0.62, 0],
          rot: [0.1, 0, ex < 0 ? -0.12 : 0.12],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(0.62, 0.52, 0.04, 4, 3, 2, 0.012), 0xfffdf6, easel, {
        pos: [0, 0.78, 0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.11, 10, 8), 0xfce086, easel, {
        pos: [0.06, 0.84, 0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      // RIGHT: Hinged Paint Supply Box
      const paintBox = new THREE.Group();
      paintBox.name = 'atelier_paint_box';
      paintBox.position.set(1.52, 0, -0.56);
      paintBox.rotation.y = -0.22;
      root.add(paintBox);
      buildHingedLidBox(ctx, paintBox, {
        w: 0.76,
        bodyH: 0.42,
        lidH: 0.08,
        d: 0.46,
        bodyColor: 0xe6b47e,
        lidColor: 0xf2a288,
        claspColor: 0xfce086,
        ink,
        insideContent: (inner) => {
          for (const [px, col] of [[-0.16, 0xf2947e], [0, 0xfce086], [0.16, 0x8ecce0]] as const) {
            addHeroMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 8), col, inner, {
              pos: [px, 0.06, 0],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      break;
    }

    // =========================================================================
    // 26. TOKO PERMEN & DONAT (candy_bakery)
    // =========================================================================
    case 'candy_bakery': {
      const ink = 0x9c5c6e;
      const fabricStyle: ThemedPaintedStyle = {topColorHex: 0xffe6f0, shadowColorHex: 0xdca0b8, grainMode: 'fabric'};

      const booth = new THREE.Group();
      booth.name = 'candy_parlor_booth';
      booth.position.set(-0.14, 0, -0.68);
      root.add(booth);
      addHeroMesh(createRoundedBoxGeometry(1.78, 0.36, 0.56, 6, 3, 4, 0.03), 0xf8a4be, booth, {
        pos: [0, 0.18, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(1.78, 0.52, 0.12, 6, 3, 2, 0.04), 0xf8a4be, booth, {
        pos: [0, 0.68, -0.26],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(1.68, 0.16, 0.54, 0xffd8e6, booth, [0, 0.43, 0.02], 0.13, -0.14, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });

      // LEFT: Giant Pastel Lollipop Display Stand
      const lolli = new THREE.Group();
      lolli.name = 'candy_giant_lollipop';
      lolli.position.set(-1.58, 0, -0.52);
      root.add(lolli);
      addHeroMesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 12), 0x9ce2cf, lolli, {
        pos: [0, 0.07, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.86, 8), 0xfffdf8, lolli, {
        pos: [0, 0.54, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16), 0xf89eb4, lolli, {
        pos: [0, 1.04, 0],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.14, 0.025, 8, 16), 0xfffdf8, lolli, {
        pos: [0, 1.04, 0.05],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      // RIGHT: Glass-Topped Hinged Donut Showcase
      const showcase = new THREE.Group();
      showcase.name = 'candy_donut_showcase';
      showcase.position.set(1.54, 0, -0.56);
      showcase.rotation.y = -0.24;
      root.add(showcase);
      buildHingedLidBox(ctx, showcase, {
        w: 0.80,
        bodyH: 0.48,
        lidH: 0.08,
        d: 0.48,
        bodyColor: 0xfff8f2,
        lidColor: 0xdff6fc,
        claspColor: 0xf89eb4,
        bandColor: 0x9ce2cf,
        ink,
        lidGlass: true,
        insideContent: (inner) => {
          for (const [dx, col] of [[-0.20, 0xf8a4be], [0, 0xfce28e], [0.20, 0x9ce2cf]] as const) {
            addHeroMesh(new THREE.TorusGeometry(0.075, 0.032, 8, 14), col, inner, {
              pos: [dx, 0.06, 0],
              rot: [Math.PI / 2, 0, 0],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      break;
    }

    // =========================================================================
    // 27. TAMAN DINO PELANGI INTERIOR (rainbow_dino_interior)
    // =========================================================================
    case 'rainbow_dino_interior': {
      const ink = 0x8a5d42;
      const cushionStyle: ThemedPaintedStyle = {topColorHex: 0xffe4b8, shadowColorHex: 0xdcb886, grainMode: 'fabric'};

      const pad = new THREE.Group();
      pad.name = 'dino_rainbow_cushion_bench';
      pad.position.set(-0.14, 0, -0.68);
      root.add(pad);
      addHeroMesh(createRoundedBoxGeometry(1.72, 0.32, 0.58, 6, 3, 4, 0.04), 0x7fd8b4, pad, {
        pos: [0, 0.16, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(1.62, 0.16, 0.54, 0xffe094, pad, [0, 0.40, 0], 0.14, -0.14, {
        outlineColorHex: ink,
        paintedStyle: cushionStyle,
        supportsProjection: false,
      });

      const dinoEgg = new THREE.Group();
      dinoEgg.name = 'dino_pastel_egg_prop';
      dinoEgg.position.set(-1.55, 0, -0.54);
      root.add(dinoEgg);
      const eggMesh = addHeroMesh(new THREE.SphereGeometry(0.32, 16, 14), 0xfff3d4, dinoEgg, {
        pos: [0, 0.36, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      eggMesh.scale.set(0.85, 1.15, 0.85);
      addHeroMesh(new THREE.SphereGeometry(0.08, 10, 10), 0xf8a4be, dinoEgg, {
        pos: [0.12, 0.42, 0.22],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      const chest = new THREE.Group();
      chest.name = 'dino_toy_chest';
      chest.position.set(1.52, 0, -0.56);
      chest.rotation.y = -0.24;
      root.add(chest);
      buildHingedLidBox(ctx, chest, {
        w: 0.78,
        bodyH: 0.44,
        lidH: 0.09,
        d: 0.46,
        bodyColor: 0xf8b0c0,
        lidColor: 0xfce088,
        claspColor: 0x7fd8b4,
        bandColor: 0x9cd4f4,
        ink,
        insideContent: (inner) => {
          for (const [dx, col] of [[-0.18, 0x7fd8b4], [0, 0xf8a4be], [0.18, 0x9cd4f4]] as const) {
            addHeroMesh(new THREE.SphereGeometry(0.09, 10, 10), col, inner, {
              pos: [dx, 0.08, 0],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      break;
    }

    // =========================================================================
    // 28. AULA KASTIL BENTENG GUNUNG (mountain_fortress_interior)
    // =========================================================================
    case 'mountain_fortress_interior': {
      const ink = 0x5c3e2b;
      const velvetStyle: ThemedPaintedStyle = {topColorHex: 0xd0564e, shadowColorHex: 0x8f342e, grainMode: 'fabric'};

      const throneBench = new THREE.Group();
      throneBench.name = 'fortress_royal_bench';
      throneBench.position.set(-0.14, 0, -0.68);
      root.add(throneBench);
      addHeroMesh(createRoundedBoxGeometry(1.76, 0.34, 0.56, 6, 3, 4, 0.03), 0x8c5e3c, throneBench, {
        pos: [0, 0.17, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(1.76, 0.56, 0.12, 6, 3, 2, 0.03), 0x764c30, throneBench, {
        pos: [0, 0.68, -0.25],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(1.64, 0.16, 0.52, 0xc84e46, throneBench, [0, 0.42, 0.01], 0.13, -0.14, {
        outlineColorHex: ink,
        paintedStyle: velvetStyle,
        supportsProjection: false,
      });

      const shieldStand = new THREE.Group();
      shieldStand.name = 'fortress_shield_stand';
      shieldStand.position.set(-1.58, 0, -0.56);
      root.add(shieldStand);
      addHeroMesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 12), 0x7a6a58, shieldStand, {
        pos: [0, 0.06, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.88, 8), 0x8c5e3c, shieldStand, {
        pos: [0, 0.52, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.42, 0.52, 0.08, 4, 4, 2, 0.03), 0x5882be, shieldStand, {
        pos: [0, 0.72, 0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      const treasureChest = new THREE.Group();
      treasureChest.name = 'fortress_treasure_chest';
      treasureChest.position.set(1.54, 0, -0.56);
      treasureChest.rotation.y = -0.24;
      root.add(treasureChest);
      buildHingedLidBox(ctx, treasureChest, {
        w: 0.80,
        bodyH: 0.46,
        lidH: 0.10,
        d: 0.48,
        bodyColor: 0x8c5e3c,
        lidColor: 0x9c6a44,
        claspColor: 0xe6be5c,
        bandColor: 0x5c534c,
        ink,
        insideContent: (inner) => {
          for (const dx of [-0.18, 0, 0.18]) {
            addHeroMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 12), 0xf4cf64, inner, {
              pos: [dx, 0.05, 0],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      break;
    }

    // =========================================================================
    // 29. PASAR PELABUHAN SENJA INTERIOR (sunset_harbor_interior)
    // =========================================================================
    case 'sunset_harbor_interior': {
      const ink = 0x73492e;
      const sailStyle: ThemedPaintedStyle = {topColorHex: 0xfbe2b8, shadowColorHex: 0xd8a878, grainMode: 'fabric'};

      const dockBench = new THREE.Group();
      dockBench.name = 'harbor_dock_bench';
      dockBench.position.set(-0.14, 0, -0.68);
      root.add(dockBench);
      addHeroMesh(createRoundedBoxGeometry(1.76, 0.34, 0.54, 6, 3, 4, 0.03), 0xb67b4b, dockBench, {
        pos: [0, 0.17, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(1.64, 0.15, 0.50, 0x5aa8a6, dockBench, [0, 0.41, 0], 0.13, -0.14, {
        outlineColorHex: ink,
        paintedStyle: sailStyle,
        supportsProjection: false,
      });

      const barrel = new THREE.Group();
      barrel.name = 'harbor_wood_barrel';
      barrel.position.set(-1.58, 0, -0.54);
      root.add(barrel);
      addHeroMesh(new THREE.CylinderGeometry(0.26, 0.24, 0.64, 14), 0xa86c3e, barrel, {
        pos: [0, 0.32, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.255, 0.02, 8, 16), 0x5c4a3e, barrel, {
        pos: [0, 0.48, 0],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });

      const harborCrate = new THREE.Group();
      harborCrate.name = 'harbor_fruit_crate';
      harborCrate.position.set(1.54, 0, -0.56);
      harborCrate.rotation.y = -0.24;
      root.add(harborCrate);
      buildHingedLidBox(ctx, harborCrate, {
        w: 0.78,
        bodyH: 0.44,
        lidH: 0.08,
        d: 0.46,
        bodyColor: 0xc68a56,
        lidColor: 0xdca06a,
        claspColor: 0xe87a3e,
        bandColor: 0x5aa8a6,
        ink,
        insideContent: (inner) => {
          for (const [dx, col] of [[-0.18, 0xf28b42], [0, 0xf6cf58], [0.18, 0x7cc864]] as const) {
            addHeroMesh(new THREE.SphereGeometry(0.085, 10, 10), col, inner, {
              pos: [dx, 0.08, 0],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      break;
    }
  }
}
