import * as THREE from 'three';
import {RoomPlateId} from './catalog';
import {
  getPovAccessoryPlan,
  NonFrontPovId,
  PovAccessoryPalette,
  PovAccessoryPlacement,
  PovAccessoryPropId,
} from './povAccessoryCatalog';
import {ThemedPaintedStyle, ThemedRoomBuilderCtx} from './themedRoomProps';

function addSoftContactOval(
  ctx: ThemedRoomBuilderCtx,
  parent: THREE.Object3D,
  rx: number,
  rz: number,
  colorHex = 0x6e4b34,
  opacity = 0.24,
): void {
  const geo = new THREE.PlaneGeometry(rx * 2.24, rz * 2.24);
  geo.rotateX(-Math.PI / 2);
  ctx.disposablesGeo.push(geo);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: {value: new THREE.Color(colorHex)},
      uOpacity: {value: opacity},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float dist = length(p);
        float alpha = (1.0 - smoothstep(0.18, 0.98, dist));
        alpha = alpha * alpha * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  ctx.disposablesMat.push(mat);
  const disc = new THREE.Mesh(geo, mat);
  disc.position.y = 0.006;
  disc.renderOrder = 1;
  parent.add(disc);
}

function buildHingedBox(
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
    bandColor?: number;
    ink: number;
    woodStyle?: ThemedPaintedStyle;
    inside?: (inner: THREE.Group) => void;
  },
): void {
  const {addHeroMesh, createRoundedBoxGeometry, doors} = ctx;
  const {w, bodyH, lidH, d, bodyColor, lidColor, claspColor, ink} = opts;

  addHeroMesh(createRoundedBoxGeometry(w, bodyH, d, 5, 3, 4, 0.028), bodyColor, parent, {
    pos: [0, bodyH * 0.5, 0],
    outlineColorHex: ink,
    supportsProjection: false,
    paintedStyle: opts.woodStyle,
  });

  if (opts.bandColor !== undefined) {
    for (const bx of [-w * 0.34, w * 0.34]) {
      addHeroMesh(
        createRoundedBoxGeometry(0.048, bodyH + 0.01, d + 0.022, 2, 2, 2, 0.008),
        opts.bandColor,
        parent,
        {
          pos: [bx, bodyH * 0.5, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        },
      );
    }
  }

  if (opts.inside) {
    const inner = new THREE.Group();
    inner.position.set(0, bodyH - 0.08, 0);
    parent.add(inner);
    opts.inside(inner);
  }

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, bodyH, -d * 0.46);
  parent.add(lidPivot);

  addHeroMesh(createRoundedBoxGeometry(w + 0.036, lidH, d + 0.036, 5, 2, 4, 0.024), lidColor, lidPivot, {
    pos: [0, lidH * 0.5, d * 0.46],
    outlineColorHex: ink,
    supportsProjection: false,
    paintedStyle: opts.woodStyle,
  });

  addHeroMesh(createRoundedBoxGeometry(0.12, 0.055, 0.036, 2, 2, 2, 0.01), claspColor, lidPivot, {
    pos: [0, lidH * 0.25, d * 0.94],
    outlineColorHex: ink,
    supportsProjection: false,
  });

  doors.push({
    pivot: lidPivot,
    closedAngle: 0,
    openAngle: -1.12,
    axis: 'x',
  });
}

function addRollingWheels(
  ctx: ThemedRoomBuilderCtx,
  parent: THREE.Object3D,
  halfW: number,
  halfD: number,
  colorHex: number,
  ink: number,
): void {
  for (const [wx, wz] of [
    [-halfW, -halfD],
    [halfW, -halfD],
    [-halfW, halfD],
    [halfW, halfD],
  ] as const) {
    ctx.addHeroMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10), colorHex, parent, {
      pos: [wx, 0.045, wz],
      rot: [0, 0, Math.PI / 2],
      outlineColorHex: ink,
      supportsProjection: false,
    });
  }
}

function buildAccessoryMesh(
  propId: PovAccessoryPropId,
  item: PovAccessoryPlacement,
  pal: PovAccessoryPalette,
  ctx: ThemedRoomBuilderCtx,
  parent: THREE.Group,
): void {
  const {addHeroMesh, addDeformableCushion, createRoundedBoxGeometry, doors} = ctx;
  const ink = pal.ink;
  const woodStyle: ThemedPaintedStyle = {
    topColorHex: new THREE.Color(pal.wood).lerp(new THREE.Color(0xfff1d8), 0.18).getHex(),
    shadowColorHex: new THREE.Color(pal.wood).multiplyScalar(0.78).getHex(),
    grainMode: 'wood',
  };
  const fabricStyle: ThemedPaintedStyle = {
    topColorHex: new THREE.Color(pal.fabric).lerp(new THREE.Color(0xffffff), 0.16).getHex(),
    shadowColorHex: new THREE.Color(pal.fabric).multiplyScalar(0.82).getHex(),
    grainMode: 'fabric',
  };

  switch (propId) {
    case 'pouf_floor_cushion': {
      addSoftContactOval(ctx, parent, 0.42, 0.34);
      // Woven ribbed pouf drum base + deformable plush top cushion + decorative side piping & tassels
      addHeroMesh(new THREE.CylinderGeometry(0.35, 0.37, 0.24, 16), pal.primary, parent, {
        pos: [0, 0.12, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: fabricStyle,
      });
      addHeroMesh(new THREE.TorusGeometry(0.355, 0.025, 8, 20), pal.accent, parent, {
        pos: [0, 0.13, 0],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addDeformableCushion(0.68, 0.15, 0.62, pal.fabric, parent, [0, 0.29, 0], 0.11, item.x, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });
      // Center tufted button & small throw pillow tucked beside
      addHeroMesh(new THREE.SphereGeometry(0.042, 10, 8), pal.accent, parent, {
        pos: [0, 0.37, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.24, 0.22, 0.09, 4, 3, 2, 0.03), pal.secondary, parent, {
        pos: [0.24, 0.16, 0.22],
        rot: [-0.25, -0.4, 0.18],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'ottoman_window_bench': {
      addSoftContactOval(ctx, parent, 0.66, 0.36);
      // Tapered splayed wooden legs + lower shelf + slatted apron + deformable top cushion + bolster pillow
      for (const [lx, lz] of [
        [-0.46, -0.2],
        [0.46, -0.2],
        [-0.46, 0.2],
        [0.46, 0.2],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.032, 0.024, 0.34, 8), pal.wood, parent, {
          pos: [lx, 0.17, lz],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(0.96, 0.04, 0.42, 4, 2, 3, 0.012), pal.wood, parent, {
        pos: [0, 0.11, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(1.12, 0.08, 0.54, 5, 2, 4, 0.022), pal.wood, parent, {
        pos: [0, 0.34, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addDeformableCushion(1.06, 0.14, 0.5, pal.fabric, parent, [0, 0.45, 0], 0.12, item.x, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });
      // Rolled pastel bolster pillow at one side
      addHeroMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.42, 12), pal.secondary, parent, {
        pos: [-0.42, 0.55, -0.02],
        rot: [Math.PI / 2, 0, 0.08],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Small folded throw blanket at opposite end
      addHeroMesh(createRoundedBoxGeometry(0.24, 0.07, 0.46, 3, 2, 3, 0.022), pal.accent, parent, {
        pos: [0.38, 0.53, 0.01],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'side_coffee_table': {
      addSoftContactOval(ctx, parent, 0.42, 0.34);
      // Round tabletop + 3 splayed legs + stacked picture books + steaming cocoa mug
      for (const ang of [0.3, 2.4, 4.5]) {
        addHeroMesh(new THREE.CylinderGeometry(0.028, 0.02, 0.44, 8), pal.wood, parent, {
          pos: [Math.cos(ang) * 0.24, 0.22, Math.sin(ang) * 0.24],
          rot: [Math.sin(ang) * 0.14, 0, -Math.cos(ang) * 0.14],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      addHeroMesh(new THREE.CylinderGeometry(0.36, 0.35, 0.055, 18), pal.wood, parent, {
        pos: [0, 0.44, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      // Stacked books
      addHeroMesh(createRoundedBoxGeometry(0.24, 0.042, 0.18, 3, 2, 2, 0.008), pal.primary, parent, {
        pos: [-0.08, 0.49, 0.04],
        rot: [0, 0.22, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.21, 0.036, 0.15, 3, 2, 2, 0.008), pal.accent, parent, {
        pos: [-0.07, 0.53, 0.04],
        rot: [0, -0.14, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Ceramic mug + handle + coaster
      addHeroMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.012, 12), pal.secondary, parent, {
        pos: [0.16, 0.474, -0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.052, 0.046, 0.095, 12), 0xfff7ea, parent, {
        pos: [0.16, 0.525, -0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.028, 0.009, 6, 12), 0xfff7ea, parent, {
        pos: [0.215, 0.525, -0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'potted_monstera': {
      addSoftContactOval(ctx, parent, 0.32, 0.26);
      // Wooden plant stand legs + pastel ceramic pot + soil + 6 broad stylized leaves
      for (const ang of [0, 1.57, 3.14, 4.71]) {
        addHeroMesh(new THREE.CylinderGeometry(0.02, 0.018, 0.28, 6), pal.wood, parent, {
          pos: [Math.cos(ang) * 0.17, 0.14, Math.sin(ang) * 0.17],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(new THREE.CylinderGeometry(0.21, 0.16, 0.3, 14), pal.secondary, parent, {
        pos: [0, 0.27, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.205, 0.026, 8, 16), 0xfff4e4, parent, {
        pos: [0, 0.41, 0],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 12), 0x8d6346, parent, {
        pos: [0, 0.41, 0],
        addOutline: false,
        supportsProjection: false,
      });
      const leafSpecs: Array<[number, number, number, number, number, number]> = [
        [0, 0.72, 0, 0.22, -0.22, 0x7bc288],
        [-0.2, 0.68, 0.1, 0.18, 0.55, 0x8ed49a],
        [0.2, 0.66, 0.08, 0.18, -0.62, 0x6cb47a],
        [-0.14, 0.84, -0.08, 0.16, 0.28, 0x9ae0a4],
        [0.14, 0.86, -0.06, 0.17, -0.34, 0x7bc288],
      ];
      for (const [lx, ly, lz, lr, rz, col] of leafSpecs) {
        addHeroMesh(new THREE.CylinderGeometry(0.014, 0.018, ly - 0.4, 6), 0x5c9c68, parent, {
          pos: [lx * 0.45, 0.41 + (ly - 0.41) * 0.48, lz * 0.45],
          rot: [0, 0, rz * 0.55],
          addOutline: false,
          supportsProjection: false,
        });
        const leafGeo = new THREE.SphereGeometry(lr, 10, 8);
        leafGeo.scale(1.15, 0.34, 0.92);
        addHeroMesh(leafGeo, col, parent, {
          pos: [lx, ly, lz],
          rot: [0.35, 0, rz],
          outlineColorHex: 0x3e754a,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'woven_toy_basket': {
      addSoftContactOval(ctx, parent, 0.36, 0.3);
      // Woven basket drum + rope handles + peeking teddy bear + striped ball + star block
      addHeroMesh(new THREE.CylinderGeometry(0.28, 0.23, 0.34, 14), 0xe6b57e, parent, {
        pos: [0, 0.17, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(new THREE.TorusGeometry(0.28, 0.028, 8, 18), 0xd49c62, parent, {
        pos: [0, 0.34, 0],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const sx of [-0.28, 0.28]) {
        addHeroMesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12, Math.PI), 0xc48b54, parent, {
          pos: [sx, 0.35, 0],
          rot: [0, Math.PI / 2, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Cute plush bear head & ears peeking out
      addHeroMesh(new THREE.SphereGeometry(0.115, 12, 10), 0xdca06e, parent, {
        pos: [-0.08, 0.42, 0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const ex of [-0.15, -0.01]) {
        addHeroMesh(new THREE.SphereGeometry(0.042, 8, 8), 0xdca06e, parent, {
          pos: [ex, 0.52, 0.03],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Pastel play ball & wooden block peeking from right side
      addHeroMesh(new THREE.SphereGeometry(0.11, 12, 10), pal.primary, parent, {
        pos: [0.11, 0.4, -0.03],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.13, 0.13, 0.13, 3, 2, 2, 0.018), pal.accent, parent, {
        pos: [0.22, 0.065, 0.22],
        rot: [0, 0.4, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'floor_lamp_arch': {
      addSoftContactOval(ctx, parent, 0.32, 0.28);
      // Weighted circular wood base + tall slender stem + gentle curved arm + drum linen shade + warm bulb glow
      addHeroMesh(new THREE.CylinderGeometry(0.21, 0.24, 0.06, 14), pal.wood, parent, {
        pos: [0, 0.03, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.022, 0.028, 1.38, 10), pal.accent, parent, {
        pos: [0, 0.72, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), pal.accent, parent, {
        pos: [0.14, 1.42, 0],
        rot: [0, 0, -1.25],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.16, 0.23, 0.26, 16), 0xfff6df, parent, {
        pos: [0.24, 1.32, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.228, 0.016, 8, 16), pal.primary, parent, {
        pos: [0.24, 1.19, 0],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.068, 10, 8), 0xfff2a8, parent, {
        pos: [0.24, 1.24, 0],
        addOutline: false,
        supportsProjection: false,
      });
      break;
    }

    case 'low_bookshelf_crate': {
      addSoftContactOval(ctx, parent, 0.44, 0.26);
      // Low wooden bookcase box + 6 colorful leaning picture books + miniature potted cactus on top
      addHeroMesh(createRoundedBoxGeometry(0.76, 0.44, 0.34, 4, 3, 3, 0.022), pal.wood, parent, {
        pos: [0, 0.22, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(0.68, 0.34, 0.28, 2, 2, 2, 0.01), 0x825a3c, parent, {
        pos: [0, 0.22, 0.04],
        addOutline: false,
        supportsProjection: false,
      });
      const bookCols = [pal.primary, pal.secondary, pal.accent, 0x9cd4b8, 0xf4a8b8, 0x8cc2e0];
      for (let i = 0; i < 6; i++) {
        const bx = -0.25 + i * 0.095;
        const bh = 0.24 + (i % 3) * 0.03;
        addHeroMesh(createRoundedBoxGeometry(0.072, bh, 0.22, 2, 2, 2, 0.01), bookCols[i], parent, {
          pos: [bx, 0.06 + bh * 0.5, 0.05],
          rot: [0, 0, i === 5 ? -0.18 : 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Mini cactus pot on top right
      addHeroMesh(new THREE.CylinderGeometry(0.068, 0.055, 0.09, 10), 0xe69478, parent, {
        pos: [0.22, 0.485, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CapsuleGeometry(0.042, 0.09, 6, 10), 0x84c48a, parent, {
        pos: [0.22, 0.58, 0],
        outlineColorHex: 0x45784c,
        supportsProjection: false,
      });
      break;
    }

    case 'vintage_tv_cart': {
      addSoftContactOval(ctx, parent, 0.48, 0.3);
      addRollingWheels(ctx, parent, 0.32, 0.16, 0x6f5e54, ink);
      // Mid-century rolling media cart + rounded pastel retro TV + rabbit-ear antennas + succulent
      addHeroMesh(createRoundedBoxGeometry(0.84, 0.34, 0.42, 5, 3, 3, 0.025), pal.wood, parent, {
        pos: [0, 0.26, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(0.56, 0.42, 0.34, 5, 4, 3, 0.045), pal.primary, parent, {
        pos: [-0.08, 0.64, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Screen glass
      addHeroMesh(createRoundedBoxGeometry(0.38, 0.28, 0.04, 4, 3, 2, 0.025), 0xdcf4f8, parent, {
        pos: [-0.14, 0.65, 0.165],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Two retro tuning dials
      for (const dy of [0.71, 0.59]) {
        addHeroMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 10), pal.accent, parent, {
          pos: [0.12, dy, 0.17],
          rot: [Math.PI / 2, 0, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Twin bunny-ear antennas
      for (const [ax, rz] of [
        [-0.14, 0.42],
        [-0.02, -0.42],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 6), 0x8c827a, parent, {
          pos: [ax, 0.96, 0],
          rot: [0, 0, rz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Mini potted plant beside TV
      addHeroMesh(new THREE.CylinderGeometry(0.065, 0.052, 0.09, 10), pal.secondary, parent, {
        pos: [0.3, 0.475, 0.02],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.075, 10, 8), 0x86c88e, parent, {
        pos: [0.3, 0.56, 0.02],
        outlineColorHex: 0x477a4e,
        supportsProjection: false,
      });
      break;
    }

    case 'kitchen_tea_trolley': {
      addSoftContactOval(ctx, parent, 0.46, 0.3);
      addRollingWheels(ctx, parent, 0.3, 0.17, 0x6f5e54, ink);
      // 2-tier wheeled kitchen trolley + ceramic teapot + teacup + croissant plate
      for (const [px, pz] of [
        [-0.32, -0.18],
        [0.32, -0.18],
        [-0.32, 0.18],
        [0.32, 0.18],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), pal.wood, parent, {
          pos: [px, 0.39, pz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      for (const sy of [0.22, 0.66]) {
        addHeroMesh(createRoundedBoxGeometry(0.74, 0.055, 0.44, 4, 2, 3, 0.018), pal.primary, parent, {
          pos: [0, sy, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Teapot
      addHeroMesh(new THREE.SphereGeometry(0.11, 12, 10), pal.secondary, parent, {
        pos: [-0.14, 0.78, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.036, 8, 8), 0xfff5e4, parent, {
        pos: [-0.14, 0.89, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Plate + golden pastries
      addHeroMesh(new THREE.CylinderGeometry(0.13, 0.11, 0.024, 14), 0xfff8ee, parent, {
        pos: [0.16, 0.7, 0.02],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const [cx, cz] of [
        [0.12, 0.01],
        [0.2, 0.05],
      ] as const) {
        addHeroMesh(new THREE.SphereGeometry(0.048, 10, 8), 0xf2b86e, parent, {
          pos: [cx, 0.74, cz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'pantry_hinged_crate': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      buildHingedBox(ctx, parent, {
        w: 0.72,
        bodyH: 0.42,
        lidH: 0.08,
        d: 0.46,
        bodyColor: pal.wood,
        lidColor: pal.secondary,
        claspColor: pal.accent,
        bandColor: pal.primary,
        ink,
        woodStyle,
        inside: (inner) => {
          // Baguette, berry jam jar & green apple inside
          addHeroMesh(new THREE.CapsuleGeometry(0.048, 0.32, 6, 10), 0xebb068, inner, {
            pos: [-0.1, 0.05, 0.04],
            rot: [0, 0.22, Math.PI / 2],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 10), 0xf07c86, inner, {
            pos: [0.16, 0.05, -0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.SphereGeometry(0.068, 10, 8), 0x92cc7c, inner, {
            pos: [0.02, 0.04, -0.08],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    case 'bath_hamper_duck': {
      addSoftContactOval(ctx, parent, 0.4, 0.3);
      buildHingedBox(ctx, parent, {
        w: 0.56,
        bodyH: 0.58,
        lidH: 0.08,
        d: 0.42,
        bodyColor: pal.primary,
        lidColor: 0xfff8ec,
        claspColor: pal.accent,
        ink,
        inside: (inner) => {
          // Rolled fluffy towels inside hamper
          for (const [tx, col] of [
            [-0.1, 0xfff4e2],
            [0.08, pal.accent],
          ] as const) {
            addHeroMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 10), col, inner, {
              pos: [tx, 0.04, 0],
              rot: [Math.PI / 2, 0, 0.12],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      // Cheerful yellow rubber ducky sitting right next to hamper
      addHeroMesh(new THREE.SphereGeometry(0.095, 12, 10), 0xffe26a, parent, {
        pos: [-0.42, 0.095, 0.16],
        outlineColorHex: 0xb08428,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.065, 10, 8), 0xffe26a, parent, {
        pos: [-0.39, 0.2, 0.2],
        outlineColorHex: 0xb08428,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.ConeGeometry(0.028, 0.065, 8), 0xf48c52, parent, {
        pos: [-0.36, 0.195, 0.26],
        rot: [Math.PI / 2, 0, -0.25],
        outlineColorHex: 0x9c4d24,
        supportsProjection: false,
      });
      break;
    }

    case 'bath_towel_stool': {
      addSoftContactOval(ctx, parent, 0.34, 0.28);
      for (const [lx, lz] of [
        [-0.18, -0.14],
        [0.18, -0.14],
        [-0.18, 0.14],
        [0.18, 0.14],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.026, 0.02, 0.34, 8), pal.wood, parent, {
          pos: [lx, 0.17, lz],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(0.52, 0.065, 0.4, 4, 2, 3, 0.02), pal.wood, parent, {
        pos: [0, 0.35, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      if (item.isSeat) {
        addDeformableCushion(0.46, 0.1, 0.35, pal.fabric, parent, [0, 0.43, 0], 0.08, item.x, {
          outlineColorHex: ink,
          paintedStyle: fabricStyle,
          supportsProjection: false,
        });
      } else {
        // Folded towel stack + soap dispenser bottle
        addHeroMesh(createRoundedBoxGeometry(0.32, 0.07, 0.26, 4, 2, 3, 0.024), 0xfff8ee, parent, {
          pos: [-0.06, 0.42, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        addHeroMesh(createRoundedBoxGeometry(0.28, 0.065, 0.24, 4, 2, 3, 0.024), pal.primary, parent, {
          pos: [-0.06, 0.485, 0],
          rot: [0, 0.12, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        addHeroMesh(new THREE.CylinderGeometry(0.042, 0.048, 0.13, 10), pal.accent, parent, {
          pos: [0.16, 0.45, 0.04],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'school_art_easel': {
      addSoftContactOval(ctx, parent, 0.42, 0.34);
      // Wooden A-frame painting easel + painted pastel canvas + brush cup & paint pots
      for (const [lx, rz] of [
        [-0.22, -0.14],
        [0.22, 0.14],
      ] as const) {
        addHeroMesh(createRoundedBoxGeometry(0.045, 1.18, 0.045, 2, 2, 2, 0.008), pal.wood, parent, {
          pos: [lx, 0.58, 0.04],
          rot: [-0.14, 0, rz],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      addHeroMesh(createRoundedBoxGeometry(0.042, 1.14, 0.042, 2, 2, 2, 0.008), pal.wood, parent, {
        pos: [0, 0.54, -0.22],
        rot: [0.34, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Ledge tray
      addHeroMesh(createRoundedBoxGeometry(0.62, 0.048, 0.12, 3, 2, 2, 0.012), pal.wood, parent, {
        pos: [0, 0.54, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Drawing canvas with sunny pastel hills
      addHeroMesh(createRoundedBoxGeometry(0.56, 0.48, 0.036, 3, 3, 2, 0.012), 0xfffaf0, parent, {
        pos: [0, 0.82, 0.07],
        rot: [-0.14, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CircleGeometry(0.08, 12), 0xffe27a, parent, {
        pos: [-0.14, 0.92, 0.095],
        rot: [-0.14, 0, 0],
        addOutline: false,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.46, 0.15, 0.012, 2, 2, 2, 0.004), 0x94d49e, parent, {
        pos: [0, 0.69, 0.092],
        rot: [-0.14, 0, 0],
        addOutline: false,
        supportsProjection: false,
      });
      // 3 little paint jars on tray
      for (const [px, col] of [
        [-0.18, 0xf27e70],
        [0, 0xffe07a],
        [0.18, 0x7ec0e4],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.068, 8), col, parent, {
          pos: [px, 0.595, 0.14],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'school_cubby_pack': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      buildHingedBox(ctx, parent, {
        w: 0.66,
        bodyH: 0.44,
        lidH: 0.08,
        d: 0.44,
        bodyColor: pal.wood,
        lidColor: pal.primary,
        claspColor: pal.accent,
        ink,
        woodStyle,
        inside: (inner) => {
          // Crayons & notebooks
          for (const [cx, col] of [
            [-0.14, 0xf28274],
            [-0.04, 0xfbe07e],
            [0.06, 0x82c8e2],
            [0.16, 0x92d49c],
          ] as const) {
            addHeroMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8), col, inner, {
              pos: [cx, 0.05, 0],
              rot: [0.15, 0, 0.1],
              outlineColorHex: ink,
              supportsProjection: false,
            });
          }
        },
      });
      // Cute rounded kid's school backpack resting beside cubby
      addHeroMesh(createRoundedBoxGeometry(0.28, 0.34, 0.18, 4, 4, 3, 0.06), pal.secondary, parent, {
        pos: [0.46, 0.17, 0.08],
        rot: [0, -0.35, 0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.2, 0.14, 0.06, 3, 2, 2, 0.025), pal.accent, parent, {
        pos: [0.49, 0.11, 0.17],
        rot: [0, -0.35, 0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'hospital_care_cart': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      addRollingWheels(ctx, parent, 0.28, 0.16, 0x6f7e7c, ink);
      // Mint pastel care cart + hinged white first-aid box + flower vase
      addHeroMesh(createRoundedBoxGeometry(0.68, 0.42, 0.42, 4, 3, 3, 0.025), 0xf6fbfa, parent, {
        pos: [0, 0.3, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.51, -0.19);
      parent.add(lidPivot);
      addHeroMesh(createRoundedBoxGeometry(0.72, 0.07, 0.45, 4, 2, 3, 0.02), pal.primary, lidPivot, {
        pos: [0, 0.035, 0.19],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Red/coral cross emblem on front
      addHeroMesh(createRoundedBoxGeometry(0.14, 0.045, 0.02, 2, 2, 2, 0.005), 0xf0786c, parent, {
        pos: [0, 0.31, 0.215],
        addOutline: false,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.045, 0.14, 0.02, 2, 2, 2, 0.005), 0xf0786c, parent, {
        pos: [0, 0.31, 0.215],
        addOutline: false,
        supportsProjection: false,
      });
      if (item.isInteractive) {
        doors.push({pivot: lidPivot, closedAngle: 0, openAngle: -1.05, axis: 'x'});
      }
      // Vase with pastel flowers beside cart
      addHeroMesh(new THREE.CylinderGeometry(0.075, 0.06, 0.16, 10), 0xfff5e4, parent, {
        pos: [0.46, 0.08, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const [fx, fy, col] of [
        [0.43, 0.23, 0xffa8be],
        [0.5, 0.25, 0xffe284],
        [0.46, 0.28, 0x9cd8c4],
      ] as const) {
        addHeroMesh(new THREE.SphereGeometry(0.052, 8, 8), col, parent, {
          pos: [fx, fy, 0.12],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'street_planter_sign': {
      addSoftContactOval(ctx, parent, 0.5, 0.28);
      // Sidewalk wooden planter box with tulips + wooden A-frame chalkboard menu sign
      addHeroMesh(createRoundedBoxGeometry(0.56, 0.28, 0.32, 4, 3, 3, 0.022), pal.wood, parent, {
        pos: [-0.18, 0.14, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      for (const [bx, col] of [
        [-0.32, 0xff9eae],
        [-0.18, 0xffe27e],
        [-0.04, 0xf6a278],
      ] as const) {
        addHeroMesh(new THREE.SphereGeometry(0.095, 10, 8), 0x82c48c, parent, {
          pos: [bx, 0.32, 0],
          outlineColorHex: 0x45784e,
          supportsProjection: false,
        });
        addHeroMesh(new THREE.SphereGeometry(0.052, 8, 8), col, parent, {
          pos: [bx, 0.41, 0.02],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Cute A-frame cafe/street signboard
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.56, 0.04, 3, 3, 2, 0.012), pal.primary, parent, {
        pos: [0.32, 0.28, 0.08],
        rot: [-0.22, -0.18, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.28, 0.38, 0.02, 2, 2, 2, 0.008), 0xfff8ea, parent, {
        pos: [0.32, 0.31, 0.105],
        rot: [-0.22, -0.18, 0],
        addOutline: false,
        supportsProjection: false,
      });
      break;
    }

    case 'fire_gear_stand': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      // Hinged red fire-gear box + yellow firefighter helmet on top + 2 striped cones
      buildHingedBox(ctx, parent, {
        w: 0.62,
        bodyH: 0.42,
        lidH: 0.08,
        d: 0.42,
        bodyColor: 0xe67262,
        lidColor: 0xfad872,
        claspColor: 0xfff5e4,
        bandColor: 0xc24c3e,
        ink,
        inside: (inner) => {
          addHeroMesh(new THREE.TorusGeometry(0.14, 0.036, 8, 16), 0xf6d87e, inner, {
            pos: [0, 0.04, 0],
            rot: [Math.PI / 2, 0, 0],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      // Safety cone right beside gear box
      addHeroMesh(createRoundedBoxGeometry(0.22, 0.035, 0.22, 2, 2, 2, 0.008), 0xf28056, parent, {
        pos: [0.46, 0.018, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.ConeGeometry(0.095, 0.32, 10), 0xf48c5c, parent, {
        pos: [0.46, 0.19, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.052, 0.068, 0.06, 10), 0xfff8ec, parent, {
        pos: [0.46, 0.2, 0.12],
        addOutline: false,
        supportsProjection: false,
      });
      break;
    }

    case 'police_desk_caddy': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      buildHingedBox(ctx, parent, {
        w: 0.64,
        bodyH: 0.42,
        lidH: 0.08,
        d: 0.42,
        bodyColor: pal.primary,
        lidColor: pal.secondary,
        claspColor: 0xfff6e4,
        ink,
        inside: (inner) => {
          addHeroMesh(createRoundedBoxGeometry(0.32, 0.06, 0.22, 2, 2, 2, 0.01), 0xfff5dc, inner, {
            pos: [-0.04, 0.04, 0],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      // Friendly blue-and-yellow checkered safety cone beside box
      addHeroMesh(createRoundedBoxGeometry(0.2, 0.032, 0.2, 2, 2, 2, 0.008), 0x6ca2d4, parent, {
        pos: [-0.46, 0.016, 0.14],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.ConeGeometry(0.088, 0.3, 10), 0x7cb2e2, parent, {
        pos: [-0.46, 0.18, 0.14],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.048, 0.064, 0.06, 10), 0xfce082, parent, {
        pos: [-0.46, 0.19, 0.14],
        addOutline: false,
        supportsProjection: false,
      });
      break;
    }

    case 'bakery_cake_trolley': {
      addSoftContactOval(ctx, parent, 0.46, 0.3);
      addRollingWheels(ctx, parent, 0.3, 0.17, 0x7c584a, ink);
      addHeroMesh(createRoundedBoxGeometry(0.72, 0.46, 0.44, 4, 3, 3, 0.025), pal.primary, parent, {
        pos: [0, 0.32, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Scalloped cream tabletop + 2-tier strawberry cake under clear dome
      addHeroMesh(createRoundedBoxGeometry(0.78, 0.06, 0.48, 4, 2, 3, 0.022), 0xfff8ec, parent, {
        pos: [0, 0.58, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.11, 14), 0xffdbe4, parent, {
        pos: [-0.08, 0.665, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), 0xfff6e6, parent, {
        pos: [-0.08, 0.76, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.036, 8, 8), 0xf26e74, parent, {
        pos: [-0.08, 0.82, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Glass dome
      addHeroMesh(new THREE.SphereGeometry(0.21, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), 0xe6f8ff, parent, {
        pos: [-0.08, 0.61, 0],
        opacity: 0.36,
        outlineColorHex: 0x8cc0d4,
        supportsProjection: false,
      });
      // Latte cup beside dome
      addHeroMesh(new THREE.CylinderGeometry(0.055, 0.045, 0.1, 10), pal.accent, parent, {
        pos: [0.22, 0.66, 0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'market_produce_cart': {
      addSoftContactOval(ctx, parent, 0.46, 0.32);
      // Tiered wooden grocer crate brimming with apples, oranges & leafy greens + price sign
      addHeroMesh(createRoundedBoxGeometry(0.74, 0.32, 0.46, 4, 3, 3, 0.022), pal.wood, parent, {
        pos: [0, 0.16, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(0.68, 0.18, 0.38, 4, 2, 3, 0.02), 0xe8b87c, parent, {
        pos: [0, 0.38, -0.02],
        rot: [0.16, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      const fruits: Array<[number, number, number, number]> = [
        [-0.2, 0.48, 0.04, 0xf59254],
        [-0.08, 0.5, -0.04, 0xf26e64],
        [0.06, 0.49, 0.05, 0x94cc78],
        [0.2, 0.48, -0.02, 0xfce072],
        [-0.12, 0.54, 0.04, 0xf59254],
        [0.12, 0.54, -0.02, 0xf26e64],
      ];
      for (const [fx, fy, fz, col] of fruits) {
        addHeroMesh(new THREE.SphereGeometry(0.072, 10, 8), col, parent, {
          pos: [fx, fy, fz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Mini price tag post
      addHeroMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 6), pal.wood, parent, {
        pos: [0.28, 0.58, -0.14],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.2, 0.13, 0.024, 2, 2, 2, 0.008), 0xfff8e6, parent, {
        pos: [0.28, 0.74, -0.14],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'library_book_trolley': {
      addSoftContactOval(ctx, parent, 0.46, 0.3);
      addRollingWheels(ctx, parent, 0.3, 0.16, 0x6f5848, ink);
      for (const sx of [-0.34, 0.34]) {
        addHeroMesh(createRoundedBoxGeometry(0.045, 0.76, 0.38, 2, 3, 2, 0.012), pal.wood, parent, {
          pos: [sx, 0.46, 0],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
      }
      for (const sy of [0.24, 0.56]) {
        addHeroMesh(createRoundedBoxGeometry(0.68, 0.042, 0.36, 3, 2, 2, 0.01), pal.wood, parent, {
          pos: [0, sy, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      const cols = [pal.primary, pal.secondary, pal.accent, 0x8cc2e0, 0xf29688];
      for (let row = 0; row < 2; row++) {
        const baseY = row === 0 ? 0.26 : 0.58;
        for (let i = 0; i < 5; i++) {
          addHeroMesh(createRoundedBoxGeometry(0.09, 0.22, 0.24, 2, 2, 2, 0.01), cols[(i + row * 2) % cols.length], parent, {
            pos: [-0.22 + i * 0.11, baseY + 0.11, 0],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        }
      }
      break;
    }

    case 'playground_toy_chest': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      buildHingedBox(ctx, parent, {
        w: 0.76,
        bodyH: 0.42,
        lidH: 0.09,
        d: 0.46,
        bodyColor: pal.primary,
        lidColor: pal.accent,
        claspColor: 0xfff8ec,
        bandColor: pal.secondary,
        ink,
        inside: (inner) => {
          addHeroMesh(new THREE.SphereGeometry(0.1, 10, 8), 0x82cce6, inner, {
            pos: [-0.14, 0.06, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(createRoundedBoxGeometry(0.14, 0.14, 0.14, 2, 2, 2, 0.02), 0xf69888, inner, {
            pos: [0.12, 0.06, -0.02],
            rot: [0, 0.35, 0],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    case 'playground_sand_set': {
      addSoftContactOval(ctx, parent, 0.42, 0.32);
      // Striped beach/play ball + sand bucket + tiny sandcastle turret + shovel
      addHeroMesh(new THREE.SphereGeometry(0.18, 14, 12), pal.primary, parent, {
        pos: [-0.16, 0.18, 0.06],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.178, 0.022, 8, 18), 0xfff8e6, parent, {
        pos: [-0.16, 0.18, 0.06],
        rot: [Math.PI / 2, 0.3, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Bucket
      addHeroMesh(new THREE.CylinderGeometry(0.13, 0.1, 0.22, 12), pal.accent, parent, {
        pos: [0.18, 0.11, -0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Shovel leaning in bucket
      addHeroMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), pal.secondary, parent, {
        pos: [0.22, 0.24, -0.02],
        rot: [0, 0, -0.35],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Mini pastel sandcastle mound
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 10), 0xf2d49a, parent, {
        pos: [0.02, 0.09, -0.18],
        outlineColorHex: 0x9c7b48,
        supportsProjection: false,
      });
      break;
    }

    case 'gym_gear_rack': {
      addSoftContactOval(ctx, parent, 0.46, 0.3);
      // 2-tier pastel dumbbell rack + rolled yoga mat standing beside + kettlebell
      for (const sx of [-0.28, 0.28]) {
        addHeroMesh(createRoundedBoxGeometry(0.055, 0.56, 0.32, 3, 3, 2, 0.015), pal.wood, parent, {
          pos: [sx, 0.28, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      for (const sy of [0.22, 0.44]) {
        addHeroMesh(createRoundedBoxGeometry(0.62, 0.042, 0.26, 3, 2, 2, 0.012), pal.wood, parent, {
          pos: [0, sy, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Twin dumbbells on top & lower shelf
      for (const [dx, dy, col] of [
        [-0.12, 0.5, pal.primary],
        [0.14, 0.5, pal.secondary],
        [0, 0.28, pal.accent],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8), 0x8a9294, parent, {
          pos: [dx, dy, 0.02],
          rot: [0, 0, Math.PI / 2],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        for (const endX of [-0.085, 0.085]) {
          addHeroMesh(new THREE.SphereGeometry(0.048, 10, 8), col, parent, {
            pos: [dx + endX, dy, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        }
      }
      // Rolled pastel yoga mat standing upright
      addHeroMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.62, 12), pal.primary, parent, {
        pos: [0.46, 0.31, 0.06],
        rot: [0, 0, 0.08],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'pool_float_caddy': {
      addSoftContactOval(ctx, parent, 0.44, 0.32);
      // Wooden poolside towel rack + leaning pastel donut swim ring + beach ball
      addHeroMesh(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 12), pal.wood, parent, {
        pos: [-0.14, 0.025, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.03, 0.034, 0.96, 10), pal.wood, parent, {
        pos: [-0.14, 0.5, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.46, 8), pal.wood, parent, {
        pos: [-0.14, 0.84, 0],
        rot: [0, 0, Math.PI / 2],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Draped pastel pool towel
      addHeroMesh(createRoundedBoxGeometry(0.28, 0.4, 0.09, 3, 3, 2, 0.024), pal.accent, parent, {
        pos: [-0.14, 0.68, 0.02],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Big leaning pink/coral donut swim float
      addHeroMesh(new THREE.TorusGeometry(0.26, 0.095, 12, 22), 0xffa6be, parent, {
        pos: [0.22, 0.34, 0.06],
        rot: [-0.22, -0.35, 0],
        outlineColorHex: 0x9c4e64,
        supportsProjection: false,
      });
      break;
    }

    case 'beach_surf_set': {
      addSoftContactOval(ctx, parent, 0.38, 0.28);
      // Upright pastel striped surfboard + beach tote + starfish
      const boardGeo = new THREE.CapsuleGeometry(0.2, 0.92, 8, 14);
      boardGeo.scale(1, 1, 0.24);
      addHeroMesh(boardGeo, pal.primary, parent, {
        pos: [-0.08, 0.66, 0],
        rot: [0, 0.12, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.12, 0.12, 3, 2, 2, 0.018), pal.accent, parent, {
        pos: [-0.1, 0.78, 0],
        rot: [0, 0.12, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Beach lantern + starfish at base
      addHeroMesh(new THREE.CylinderGeometry(0.09, 0.1, 0.22, 10), pal.secondary, parent, {
        pos: [0.24, 0.11, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.OctahedronGeometry(0.08, 0), 0xf68472, parent, {
        pos: [0.16, 0.05, 0.26],
        outlineColorHex: 0x9c4438,
        supportsProjection: false,
      });
      break;
    }

    case 'studio_light_tripod': {
      addSoftContactOval(ctx, parent, 0.36, 0.3);
      for (const ang of [0.3, 2.4, 4.5]) {
        const leg = new THREE.Group();
        leg.position.set(0, 0.68, 0);
        leg.rotation.y = ang;
        parent.add(leg);
        addHeroMesh(new THREE.CylinderGeometry(0.018, 0.016, 0.74, 8), 0x5c5856, leg, {
          pos: [0.14, -0.35, 0],
          rot: [0, 0, 0.36],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addHeroMesh(new THREE.CylinderGeometry(0.022, 0.024, 0.56, 8), 0x6c6662, parent, {
        pos: [0, 0.94, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Softbox housing + warm glowing diffuser face
      addHeroMesh(createRoundedBoxGeometry(0.42, 0.34, 0.22, 3, 3, 3, 0.024), 0x484442, parent, {
        pos: [0, 1.24, 0],
        rot: [0.18, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.28, 0.03, 2, 2, 2, 0.012), 0xfff8de, parent, {
        pos: [0, 1.23, 0.11],
        rot: [0.18, 0, 0],
        addOutline: false,
        supportsProjection: false,
      });
      break;
    }

    case 'studio_director_chair': {
      addSoftContactOval(ctx, parent, 0.4, 0.34);
      // X-frame wooden director chair + deformable canvas seat + canvas backrest + clapperboard leaning
      for (const sx of [-0.28, 0.28]) {
        addHeroMesh(createRoundedBoxGeometry(0.042, 0.56, 0.042, 2, 2, 2, 0.008), pal.wood, parent, {
          pos: [sx, 0.26, 0],
          rot: [0.58, 0, 0],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
        addHeroMesh(createRoundedBoxGeometry(0.042, 0.56, 0.042, 2, 2, 2, 0.008), pal.wood, parent, {
          pos: [sx, 0.26, 0],
          rot: [-0.58, 0, 0],
          outlineColorHex: ink,
          supportsProjection: false,
          paintedStyle: woodStyle,
        });
        // Armrests & vertical backrest posts
        addHeroMesh(createRoundedBoxGeometry(0.055, 0.04, 0.48, 2, 2, 2, 0.01), pal.wood, parent, {
          pos: [sx, 0.62, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        addHeroMesh(createRoundedBoxGeometry(0.04, 0.5, 0.04, 2, 2, 2, 0.008), pal.wood, parent, {
          pos: [sx, 0.68, -0.22],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      addDeformableCushion(0.54, 0.1, 0.46, pal.primary, parent, [0, 0.44, 0], 0.1, item.x, {
        outlineColorHex: ink,
        paintedStyle: fabricStyle,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.56, 0.22, 0.05, 3, 2, 2, 0.015), pal.primary, parent, {
        pos: [0, 0.82, -0.22],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'camp_pack_lantern': {
      addSoftContactOval(ctx, parent, 0.42, 0.3);
      // Explorer hiking pack with rolled sleeping pad + warm brass camping lantern
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.46, 0.24, 4, 4, 3, 0.055), pal.primary, parent, {
        pos: [-0.1, 0.23, 0],
        rot: [0, 0.18, 0.05],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.072, 0.072, 0.42, 10), pal.accent, parent, {
        pos: [-0.1, 0.5, -0.02],
        rot: [0, 0.18, Math.PI / 2],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Brass camp lantern
      addHeroMesh(new THREE.CylinderGeometry(0.1, 0.11, 0.08, 10), pal.secondary, parent, {
        pos: [0.28, 0.04, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.078, 0.078, 0.18, 10), 0xfff4be, parent, {
        pos: [0.28, 0.17, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.ConeGeometry(0.12, 0.08, 10), pal.secondary, parent, {
        pos: [0.28, 0.29, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'farm_wheelbarrow': {
      addSoftContactOval(ctx, parent, 0.52, 0.3);
      // Classic wooden farm wheelbarrow filled with orange pumpkins & hay + spoked wheel
      addHeroMesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16), 0x7c5c44, parent, {
        pos: [-0.36, 0.16, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.56, 0.24, 0.38, 4, 3, 3, 0.025), pal.primary, parent, {
        pos: [0, 0.3, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const hz of [-0.14, 0.14]) {
        addHeroMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 8), pal.wood, parent, {
          pos: [0.1, 0.22, hz],
          rot: [0, 0, Math.PI / 2],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        addHeroMesh(new THREE.CylinderGeometry(0.02, 0.018, 0.22, 6), pal.wood, parent, {
          pos: [0.24, 0.11, hz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Plump pumpkins inside wheelbarrow
      addHeroMesh(new THREE.SphereGeometry(0.14, 12, 10), 0xf5964e, parent, {
        pos: [-0.08, 0.48, 0.02],
        outlineColorHex: 0xa65424,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.11, 10, 8), 0xf8c662, parent, {
        pos: [0.14, 0.45, -0.04],
        outlineColorHex: 0xa67428,
        supportsProjection: false,
      });
      break;
    }

    case 'nautical_barrel_buoy': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      // Wooden sea barrel with brass bands + coiled rope + leaning red-white lifebuoy + lantern
      addHeroMesh(new THREE.CylinderGeometry(0.22, 0.2, 0.54, 14), pal.wood, parent, {
        pos: [-0.12, 0.27, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      for (const by of [0.14, 0.4]) {
        addHeroMesh(new THREE.TorusGeometry(0.215, 0.018, 8, 18), pal.accent, parent, {
          pos: [-0.12, by, 0],
          rot: [Math.PI / 2, 0, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Lifebuoy leaning on right side of barrel
      addHeroMesh(new THREE.TorusGeometry(0.21, 0.065, 10, 20), 0xfaf6ee, parent, {
        pos: [0.24, 0.26, 0.06],
        rot: [-0.18, -0.35, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
        addHeroMesh(createRoundedBoxGeometry(0.09, 0.12, 0.14, 2, 2, 2, 0.015), 0xeb7868, parent, {
          pos: [0.24 + Math.cos(a) * 0.19, 0.26 + Math.sin(a) * 0.19, 0.06],
          rot: [-0.18, -0.35, a],
          outlineColorHex: 0x9c4338,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'museum_fossil_cart': {
      addSoftContactOval(ctx, parent, 0.46, 0.3);
      addRollingWheels(ctx, parent, 0.3, 0.16, 0x7c6854, ink);
      addHeroMesh(createRoundedBoxGeometry(0.74, 0.44, 0.42, 4, 3, 3, 0.022), pal.secondary, parent, {
        pos: [0, 0.31, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Ammonite fossil + dinosaur egg + brass magnifying glass on top
      addHeroMesh(new THREE.TorusGeometry(0.11, 0.042, 8, 16), 0xe6be82, parent, {
        pos: [-0.16, 0.62, 0],
        rot: [0.35, 0.25, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.1, 12, 10), 0x9ed6b8, parent, {
        pos: [0.14, 0.62, -0.02],
        outlineColorHex: 0x4b7e64,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.065, 0.016, 8, 14), pal.accent, parent, {
        pos: [0.02, 0.56, 0.14],
        rot: [Math.PI / 2, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'sakura_stone_lantern': {
      addSoftContactOval(ctx, parent, 0.36, 0.3);
      // Traditional Japanese stone garden lantern (Toro) with warm glowing window + sakura blossom cluster
      addHeroMesh(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 8), 0xe8ded0, parent, {
        pos: [0, 0.06, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.1, 0.12, 0.42, 8), 0xdfd3c2, parent, {
        pos: [0, 0.33, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.26, 0.24, 0.26, 3, 3, 3, 0.02), 0xfff2ba, parent, {
        pos: [0, 0.66, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.ConeGeometry(0.32, 0.18, 6), 0xd8cbb8, parent, {
        pos: [0, 0.87, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.055, 8, 8), 0xe8ded0, parent, {
        pos: [0, 0.99, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Pink sakura petal puff beside lantern
      addHeroMesh(new THREE.SphereGeometry(0.12, 10, 8), 0xffc6d8, parent, {
        pos: [0.24, 0.14, 0.14],
        outlineColorHex: 0xb06e84,
        supportsProjection: false,
      });
      break;
    }

    case 'tatami_andon_tea': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      // Paper andon floor lantern + low lacquered tea tray with matcha teapot & cup
      addHeroMesh(createRoundedBoxGeometry(0.26, 0.5, 0.26, 3, 3, 3, 0.016), 0xfff5dc, parent, {
        pos: [-0.22, 0.27, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const fy of [0.03, 0.52]) {
        addHeroMesh(createRoundedBoxGeometry(0.3, 0.045, 0.3, 3, 2, 3, 0.01), pal.wood, parent, {
          pos: [-0.22, fy, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Low tea tray + matcha pot
      addHeroMesh(createRoundedBoxGeometry(0.46, 0.12, 0.36, 4, 2, 3, 0.018), pal.wood, parent, {
        pos: [0.2, 0.08, 0.04],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(new THREE.SphereGeometry(0.085, 12, 10), 0x88bc92, parent, {
        pos: [0.14, 0.21, 0.04],
        outlineColorHex: 0x456e4d,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.045, 0.038, 0.075, 10), 0xfff6e8, parent, {
        pos: [0.3, 0.18, 0.08],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'joglo_brass_tray': {
      addSoftContactOval(ctx, parent, 0.42, 0.32);
      // Carved teak round tea stool + brass tray + terracotta kendi pitcher + kue jar
      addHeroMesh(new THREE.CylinderGeometry(0.28, 0.32, 0.38, 12), pal.wood, parent, {
        pos: [0, 0.19, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.32, 0.3, 0.04, 16), pal.accent, parent, {
        pos: [0, 0.4, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Terracotta kendi pitcher
      addHeroMesh(new THREE.SphereGeometry(0.105, 12, 10), 0xdc885c, parent, {
        pos: [-0.1, 0.52, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.036, 0.052, 0.14, 10), 0xdc885c, parent, {
        pos: [-0.1, 0.65, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Glass cookie jar (toples kue)
      addHeroMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.16, 12), 0xfff3d4, parent, {
        pos: [0.14, 0.5, 0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.035, 12), pal.secondary, parent, {
        pos: [0.14, 0.59, 0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'bali_lotus_lantern': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      // Carved limestone lotus bowl with floating frangipani + woven rattan floor lantern
      addHeroMesh(new THREE.CylinderGeometry(0.24, 0.16, 0.24, 14), 0xf0e4d2, parent, {
        pos: [-0.16, 0.12, 0.04],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CircleGeometry(0.21, 14), 0x8edce4, parent, {
        pos: [-0.16, 0.245, 0.04],
        rot: [-Math.PI / 2, 0, 0],
        addOutline: false,
        supportsProjection: false,
      });
      for (const [fx, fz] of [
        [-0.22, 0.06],
        [-0.1, 0.0],
      ] as const) {
        addHeroMesh(new THREE.SphereGeometry(0.048, 8, 8), 0xfff7e2, parent, {
          pos: [fx, 0.27, fz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Woven rattan resort floor lantern
      addHeroMesh(new THREE.CylinderGeometry(0.14, 0.16, 0.54, 12), 0xe6b47e, parent, {
        pos: [0.24, 0.27, -0.04],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(new THREE.SphereGeometry(0.11, 10, 8), 0xfff3ba, parent, {
        pos: [0.24, 0.34, -0.04],
        addOutline: false,
        supportsProjection: false,
      });
      break;
    }

    case 'music_amp_vinyl': {
      addSoftContactOval(ctx, parent, 0.46, 0.3);
      // Retro pastel guitar tube amp + vinyl record crate + acoustic ukulele leaning
      addHeroMesh(createRoundedBoxGeometry(0.46, 0.44, 0.32, 4, 3, 3, 0.03), pal.primary, parent, {
        pos: [-0.16, 0.22, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.28, 0.03, 3, 2, 2, 0.015), 0xf8ebd4, parent, {
        pos: [-0.16, 0.2, 0.16],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Control knobs strip
      addHeroMesh(createRoundedBoxGeometry(0.38, 0.06, 0.04, 2, 2, 2, 0.01), pal.accent, parent, {
        pos: [-0.16, 0.39, 0.155],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Wooden vinyl crate with peeking colorful record sleeves
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.26, 0.3, 3, 2, 3, 0.018), pal.wood, parent, {
        pos: [0.28, 0.13, 0.04],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      for (const [rz, col] of [
        [-0.04, pal.secondary],
        [0.02, pal.accent],
        [0.08, 0x90d4be],
      ] as const) {
        addHeroMesh(createRoundedBoxGeometry(0.3, 0.26, 0.024, 2, 2, 2, 0.006), col, parent, {
          pos: [0.28, 0.26, 0.04 + rz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'toy_blocks_wagon': {
      addSoftContactOval(ctx, parent, 0.48, 0.3);
      addRollingWheels(ctx, parent, 0.26, 0.18, 0x62544a, ink);
      // Red/pastel pull-along wooden toy wagon + stacked ABC blocks + miniature tin robot
      addHeroMesh(createRoundedBoxGeometry(0.64, 0.22, 0.4, 4, 3, 3, 0.024), pal.secondary, parent, {
        pos: [0, 0.2, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Pull handle
      addHeroMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 6), pal.wood, parent, {
        pos: [-0.46, 0.24, 0],
        rot: [0, 0, 1.05],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Stacked colorful ABC wooden blocks
      const blocks: Array<[number, number, number, number]> = [
        [-0.14, 0.36, 0.04, pal.primary],
        [0.04, 0.36, -0.02, pal.accent],
        [-0.06, 0.5, 0.01, 0x98d4a4],
      ];
      for (const [bx, by, bz, col] of blocks) {
        addHeroMesh(createRoundedBoxGeometry(0.14, 0.14, 0.14, 3, 2, 2, 0.018), col, parent, {
          pos: [bx, by, bz],
          rot: [0, 0.25, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Cute toy robot head peeking at right
      addHeroMesh(createRoundedBoxGeometry(0.14, 0.14, 0.14, 3, 2, 2, 0.022), 0x86c8e8, parent, {
        pos: [0.2, 0.42, 0.02],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.026, 8, 8), 0xf67c6e, parent, {
        pos: [0.2, 0.53, 0.02],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'ice_cream_bistro': {
      addSoftContactOval(ctx, parent, 0.38, 0.32);
      // Pastel wrought-iron bistro table + tall strawberry-mint sundae glass + waffle cone
      addHeroMesh(new THREE.CylinderGeometry(0.22, 0.25, 0.045, 14), pal.secondary, parent, {
        pos: [0, 0.022, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.036, 0.042, 0.52, 10), pal.secondary, parent, {
        pos: [0, 0.29, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.32, 0.31, 0.05, 18), 0xfff8f2, parent, {
        pos: [0, 0.56, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Tall sundae glass + dual scoops + cherry
      addHeroMesh(new THREE.CylinderGeometry(0.075, 0.045, 0.16, 12), 0xe6f8fc, parent, {
        pos: [-0.08, 0.665, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.068, 10, 8), 0xffa8be, parent, {
        pos: [-0.08, 0.77, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.056, 10, 8), 0x98e0c8, parent, {
        pos: [-0.08, 0.85, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.024, 8, 8), 0xeb5e68, parent, {
        pos: [-0.08, 0.91, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Waffle cone in stand
      addHeroMesh(new THREE.ConeGeometry(0.055, 0.16, 10), 0xebb472, parent, {
        pos: [0.14, 0.66, 0.05],
        rot: [Math.PI, 0, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.058, 10, 8), 0xffe48c, parent, {
        pos: [0.14, 0.76, 0.05],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'night_market_lantern': {
      addSoftContactOval(ctx, parent, 0.42, 0.3);
      // Wooden lantern post with glowing red-gold paper lantern + low stool with steaming ramen bowl
      addHeroMesh(createRoundedBoxGeometry(0.24, 0.06, 0.24, 2, 2, 2, 0.01), pal.wood, parent, {
        pos: [-0.2, 0.03, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.028, 0.032, 1.18, 8), pal.wood, parent, {
        pos: [-0.2, 0.62, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.32, 8), pal.wood, parent, {
        pos: [-0.08, 1.16, 0],
        rot: [0, 0, Math.PI / 2],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Hanging red-and-gold festival lantern
      addHeroMesh(new THREE.SphereGeometry(0.14, 12, 10), 0xf27462, parent, {
        pos: [0.06, 0.98, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const cy of [0.85, 1.11]) {
        addHeroMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 10), 0xf8d474, parent, {
          pos: [0.06, cy, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Low stool + steaming noodle bowl
      addHeroMesh(createRoundedBoxGeometry(0.36, 0.28, 0.32, 3, 2, 3, 0.018), pal.wood, parent, {
        pos: [0.22, 0.14, 0.1],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.12, 0.08, 0.09, 12), 0xfff4e0, parent, {
        pos: [0.22, 0.325, 0.1],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'train_luggage_stack': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      // Stacked vintage pastel suitcases with leather straps & brass clasps + hand lantern
      addHeroMesh(createRoundedBoxGeometry(0.68, 0.24, 0.42, 4, 3, 3, 0.032), pal.primary, parent, {
        pos: [0, 0.12, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      for (const bx of [-0.2, 0.2]) {
        addHeroMesh(createRoundedBoxGeometry(0.05, 0.25, 0.44, 2, 2, 2, 0.008), pal.wood, parent, {
          pos: [bx, 0.125, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // Second smaller angled suitcase on top
      addHeroMesh(createRoundedBoxGeometry(0.52, 0.2, 0.34, 4, 3, 3, 0.028), pal.secondary, parent, {
        pos: [0.02, 0.34, 0],
        rot: [0, 0.24, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12, Math.PI), pal.wood, parent, {
        pos: [0.02, 0.44, 0.16],
        rot: [0, 0.24, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Brass station lamp beside suitcases
      addHeroMesh(new THREE.CylinderGeometry(0.08, 0.095, 0.2, 10), pal.accent, parent, {
        pos: [0.42, 0.1, 0.12],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'vet_pet_carrier': {
      addSoftContactOval(ctx, parent, 0.48, 0.3);
      // Pastel pet carrier crate with hinged front door + twin ceramic food/water bowls
      addHeroMesh(createRoundedBoxGeometry(0.62, 0.42, 0.44, 4, 3, 3, 0.045), pal.primary, parent, {
        pos: [-0.08, 0.21, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.64, 0.08, 0.46, 4, 2, 3, 0.025), 0xfff8ee, parent, {
        pos: [-0.08, 0.22, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Hinged carrier grille door
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.28, 0.21, 0.225);
      parent.add(doorPivot);
      addHeroMesh(createRoundedBoxGeometry(0.38, 0.28, 0.028, 3, 3, 2, 0.012), 0xd8eef2, doorPivot, {
        pos: [0.19, 0, 0],
        opacity: 0.65,
        outlineColorHex: ink,
        supportsProjection: false,
      });
      if (item.isInteractive) {
        doors.push({pivot: doorPivot, closedAngle: 0, openAngle: -1.35, axis: 'y'});
      }
      // Twin ceramic pet bowls beside carrier
      for (const [bx, col] of [
        [0.34, pal.secondary],
        [0.5, pal.accent],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.082, 0.095, 0.065, 12), col, parent, {
          pos: [bx, 0.034, 0.12],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'greenhouse_potting_cart': {
      addSoftContactOval(ctx, parent, 0.46, 0.3);
      addRollingWheels(ctx, parent, 0.3, 0.16, 0x6f5c4e, ink);
      addHeroMesh(createRoundedBoxGeometry(0.74, 0.055, 0.42, 4, 2, 3, 0.016), pal.wood, parent, {
        pos: [0, 0.24, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      addHeroMesh(createRoundedBoxGeometry(0.74, 0.055, 0.42, 4, 2, 3, 0.016), pal.wood, parent, {
        pos: [0, 0.56, 0],
        outlineColorHex: ink,
        supportsProjection: false,
        paintedStyle: woodStyle,
      });
      for (const [px, pz] of [
        [-0.33, -0.17],
        [0.33, -0.17],
        [-0.33, 0.17],
        [0.33, 0.17],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.54, 8), pal.wood, parent, {
          pos: [px, 0.34, pz],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      // 3 terracotta pots + glass terrarium cloche on top
      for (const [tx, col] of [
        [-0.2, 0x8ad096],
        [0, 0xffb8cc],
        [0.2, 0x98d8a2],
      ] as const) {
        addHeroMesh(new THREE.CylinderGeometry(0.075, 0.058, 0.11, 10), 0xe69474, parent, {
          pos: [tx, 0.64, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        addHeroMesh(new THREE.SphereGeometry(0.088, 10, 8), col, parent, {
          pos: [tx, 0.74, 0],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'attic_star_globe': {
      addSoftContactOval(ctx, parent, 0.38, 0.3);
      // Illuminated pastel world/celestial globe on turned wooden stand + stack of star atlases
      addHeroMesh(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 12), pal.wood, parent, {
        pos: [-0.08, 0.03, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.032, 0.04, 0.36, 10), pal.wood, parent, {
        pos: [-0.08, 0.22, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.TorusGeometry(0.22, 0.018, 8, 20, Math.PI * 1.15), pal.accent, parent, {
        pos: [-0.08, 0.58, 0],
        rot: [0, 0, -0.35],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.18, 16, 14), pal.primary, parent, {
        pos: [-0.08, 0.58, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      // Starry atlas stack beside globe
      addHeroMesh(createRoundedBoxGeometry(0.24, 0.06, 0.2, 3, 2, 2, 0.01), pal.secondary, parent, {
        pos: [0.24, 0.03, 0.1],
        rot: [0, -0.22, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(createRoundedBoxGeometry(0.21, 0.05, 0.18, 3, 2, 2, 0.01), 0x86c0dc, parent, {
        pos: [0.24, 0.085, 0.1],
        rot: [0, 0.14, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }

    case 'cinema_reel_stanchion': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      // Brass velvet-rope stanchion + hinged vintage film reel canister box
      addHeroMesh(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 12), 0xf4ce74, parent, {
        pos: [-0.26, 0.02, 0.08],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 8), 0xf6d47e, parent, {
        pos: [-0.26, 0.39, 0.08],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      addHeroMesh(new THREE.SphereGeometry(0.056, 10, 8), 0xf6d47e, parent, {
        pos: [-0.26, 0.77, 0.08],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      if (item.isInteractive) {
        const boxGroup = new THREE.Group();
        boxGroup.position.set(0.18, 0, -0.04);
        parent.add(boxGroup);
        buildHingedBox(ctx, boxGroup, {
          w: 0.52,
          bodyH: 0.36,
          lidH: 0.07,
          d: 0.4,
          bodyColor: pal.primary,
          lidColor: pal.secondary,
          claspColor: 0xfff6e4,
          ink,
        });
      } else {
        // Film reel stack
        addHeroMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 16), 0x7c5464, parent, {
          pos: [0.16, 0.035, -0.02],
          outlineColorHex: ink,
          supportsProjection: false,
        });
        addHeroMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 16), pal.secondary, parent, {
          pos: [0.16, 0.11, -0.02],
          outlineColorHex: ink,
          supportsProjection: false,
        });
      }
      break;
    }

    case 'hinged_storage_trunk': {
      addSoftContactOval(ctx, parent, 0.46, 0.3);
      buildHingedBox(ctx, parent, {
        w: 0.76,
        bodyH: 0.42,
        lidH: 0.095,
        d: 0.46,
        bodyColor: pal.wood,
        lidColor: pal.primary,
        claspColor: pal.accent,
        bandColor: pal.secondary,
        ink,
        woodStyle,
        inside: (inner) => {
          // Rolled blanket & storybook inside trunk
          addHeroMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 10), pal.fabric, inner, {
            pos: [-0.14, 0.04, 0.02],
            rot: [0, 0.12, Math.PI / 2],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(createRoundedBoxGeometry(0.24, 0.06, 0.18, 2, 2, 2, 0.01), pal.accent, inner, {
            pos: [0.16, 0.04, -0.02],
            rot: [0, -0.2, 0],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      break;
    }

    case 'hinged_picnic_cooler': {
      addSoftContactOval(ctx, parent, 0.44, 0.3);
      buildHingedBox(ctx, parent, {
        w: 0.72,
        bodyH: 0.42,
        lidH: 0.095,
        d: 0.44,
        bodyColor: pal.primary,
        lidColor: 0xfff8ec,
        claspColor: pal.secondary,
        ink,
        inside: (inner) => {
          addHeroMesh(new THREE.CylinderGeometry(0.052, 0.052, 0.14, 10), pal.secondary, inner, {
            pos: [-0.14, 0.04, 0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.CylinderGeometry(0.052, 0.052, 0.14, 10), pal.accent, inner, {
            pos: [0.02, 0.04, -0.02],
            outlineColorHex: ink,
            supportsProjection: false,
          });
          addHeroMesh(new THREE.SphereGeometry(0.072, 10, 8), 0x94d288, inner, {
            pos: [0.18, 0.05, 0.03],
            outlineColorHex: ink,
            supportsProjection: false,
          });
        },
      });
      // Arched carry handle
      addHeroMesh(new THREE.TorusGeometry(0.22, 0.022, 8, 16, Math.PI), pal.accent, parent, {
        pos: [0, 0.43, 0],
        rot: [0, Math.PI / 2, 0],
        outlineColorHex: ink,
        supportsProjection: false,
      });
      break;
    }
  }
}

/**
 * Builds rich, location-authentic, multi-part 3D accessories for any non-front POV
 * ('reverse' | 'side' | 'corner') across all 38 Halo Town locations.
 */
export function buildPovAccessorySet(
  roomId: RoomPlateId,
  povId: NonFrontPovId,
  ctx: ThemedRoomBuilderCtx,
): void {
  const plan = getPovAccessoryPlan(roomId, povId);

  for (let i = 0; i < plan.items.length; i++) {
    const item = plan.items[i];
    const group = new THREE.Group();
    group.name = `pov_${povId}_prop_${i}_${item.propId}`;
    group.position.set(item.x, 0, item.z);
    group.rotation.y = item.rotY;
    if (item.scale && Math.abs(item.scale - 1) > 0.001) {
      group.scale.setScalar(item.scale);
    }
    ctx.root.add(group);
    buildAccessoryMesh(item.propId, item, plan.palette, ctx, group);
  }
}
