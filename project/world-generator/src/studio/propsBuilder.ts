import * as THREE from 'three';
import {getStagePropDef, StagePropDef, StagePropId} from './propsCatalog';
import {
  buildStorybookPropPalette,
  computeOutlineSizeFactor,
  createDefaultPlateHarmonyUniforms,
  createStorybookOutlineMaterial,
  PlateHarmonyUniforms,
} from './storybookPropStyle';

export interface StagePropRenderUniforms {
  minimal2DUniform: {value: number};
  outlineWidthUniform: {value: number};
  plateHarmony: PlateHarmonyUniforms;
}

export function createDefaultStagePropUniforms(): StagePropRenderUniforms {
  return {
    minimal2DUniform: {value: 1},
    outlineWidthUniform: {value: 0.011},
    plateHarmony: createDefaultPlateHarmonyUniforms(),
  };
}

const DEFAULT_PROP_INK = 0x8d5b3a;

function attachSmoothOutlineNormals(geo: THREE.BufferGeometry): void {
  if (geo.attributes.aOutlineNormal) return;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const nAttr = geo.attributes.normal as THREE.BufferAttribute;
  const accum = new Map<string, [number, number, number]>();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    const e = accum.get(key);
    const nx = nAttr.getX(i);
    const ny = nAttr.getY(i);
    const nz = nAttr.getZ(i);
    if (e) {
      e[0] += nx;
      e[1] += ny;
      e[2] += nz;
    } else {
      accum.set(key, [nx, ny, nz]);
    }
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    const s = accum.get(key)!;
    const len = Math.hypot(s[0], s[1], s[2]) || 1;
    out[i * 3] = s[0] / len;
    out[i * 3 + 1] = s[1] / len;
    out[i * 3 + 2] = s[2] / len;
  }
  geo.setAttribute('aOutlineNormal', new THREE.BufferAttribute(out, 3));
}

function makeStorybookPropMaterial(
  colorHex: number,
  uniforms: StagePropRenderUniforms,
  opts?: {hintInkHex?: number; opacity?: number},
): THREE.ShaderMaterial {
  const pal = buildStorybookPropPalette(colorHex, {
    hintOutlineHex: opts?.hintInkHex ?? DEFAULT_PROP_INK,
  });
  const opacity = opts?.opacity ?? 1;
  return new THREE.ShaderMaterial({
    uniforms: {
      uFillColor: {value: new THREE.Color(pal.fillHex)},
      uTopColor: {value: new THREE.Color(pal.topHex)},
      uShadowColor: {value: new THREE.Color(pal.shadowHex)},
      uSheenColor: {value: new THREE.Color(pal.sheenHex)},
      uMinimal2D: uniforms.minimal2DUniform,
      uPlateAmbientGain: uniforms.plateHarmony.uPlateAmbientGain,
      uPlateAmbientColor: uniforms.plateHarmony.uPlateAmbientColor,
      uPlateSunColor: uniforms.plateHarmony.uPlateSunColor,
      uPlateParams: uniforms.plateHarmony.uPlateParams,
      uTintColor: {value: new THREE.Color(0xffffff)},
      uTintStrength: {value: 0.0},
      uOpacity: {value: opacity},
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec3 viewN = normalize(normalMatrix * normal);
        vWorldNormal = normalize(viewN * mat3(viewMatrix));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFillColor;
      uniform vec3 uTopColor;
      uniform vec3 uShadowColor;
      uniform vec3 uSheenColor;
      uniform float uMinimal2D;
      uniform vec3 uPlateAmbientGain;
      uniform vec3 uPlateAmbientColor;
      uniform vec3 uPlateSunColor;
      uniform vec4 uPlateParams;
      uniform vec3 uTintColor;
      uniform float uTintStrength;
      uniform float uOpacity;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(vec3(-0.45, 0.80, 0.45));
        float isFlat = clamp(uMinimal2D, 0.0, 1.0);

        // Flat 2D storybook cel shading
        vec3 flatCol = uFillColor;
        float topBreak = smoothstep(0.66, 0.88, N.y);
        float sideShade = smoothstep(0.72, 0.90, abs(N.x)) * (1.0 - topBreak);
        float underShade = smoothstep(-0.55, -0.82, N.y);
        flatCol = mix(flatCol, uTopColor, topBreak * 0.24);
        flatCol = mix(flatCol, uShadowColor, sideShade * 0.08 + underShade * 0.14);

        // Soft 3D painterly shading
        vec3 softCol = mix(uFillColor, uTopColor, smoothstep(0.25, 0.78, N.y) * 0.42);
        float wrap = smoothstep(-0.45, 0.85, dot(N, L));
        softCol = mix(softCol, uShadowColor, (1.0 - wrap) * 0.34);
        softCol = mix(softCol, uSheenColor, smoothstep(0.65, 0.95, dot(N, L)) * 0.14);

        vec3 finalCol = mix(softCol, flatCol, isFlat);

        // Optional user pastel color tint (preserves multi-part tonal luminance contrast)
        float tintStr = clamp(uTintStrength, 0.0, 1.0);
        if (tintStr > 0.001) {
          float partLuma = dot(finalCol, vec3(0.299, 0.587, 0.114));
          vec3 tinted = mix(finalCol * mix(vec3(1.0), uTintColor * 1.15, 0.65), uTintColor * clamp(0.62 + partLuma * 0.52, 0.55, 1.15), 0.72);
          finalCol = mix(finalCol, tinted, tintStr);
        }

        // Automatic 2D background plate color, vibrancy & sunlit bounce harmonization
        float gradeStr = clamp(uPlateParams.x, 0.0, 1.0);
        if (gradeStr > 0.001) {
          vec3 tempShifted = finalCol * uPlateAmbientGain;
          vec3 veiled = mix(tempShifted, uPlateAmbientColor, 0.11);
          finalCol = mix(finalCol, veiled, gradeStr * 0.66);

          float luma = dot(finalCol, vec3(0.2126, 0.7152, 0.0722));
          float satBoost = mix(1.0, uPlateParams.y, gradeStr);
          finalCol = max(vec3(0.0), mix(vec3(luma), finalCol, satBoost));

          float sunStr = clamp(uPlateParams.z, 0.0, 1.0) * gradeStr;
          if (sunStr > 0.005) {
            float normX = clamp(vWorldPos.x / 2.8, -1.0, 1.0);
            float nearSunX = 1.0 - smoothstep(0.15, 1.35, abs(normX - uPlateParams.w));
            float topSun = smoothstep(0.35, 0.88, N.y) * 0.72;
            float frontCatch = smoothstep(0.10, 0.75, N.z) * (0.28 + 0.42 * nearSunX);
            float sunKiss = clamp((topSun + frontCatch * 0.55) * sunStr * 0.22, 0.0, 0.22);
            finalCol = mix(finalCol, uPlateSunColor, sunKiss);
          }
        }

        gl_FragColor = vec4(finalCol, uOpacity);
        #include <colorspace_fragment>
      }
    `,
    transparent: opacity < 0.99,
    toneMapped: false,
  });
}

function createSoftContactDisc(radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2.25, radius * 2.25);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: {value: new THREE.Color(0x6e4b34)},
      uOpacity: {value: 0.26},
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
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.006;
  mesh.renderOrder = 1;
  mesh.userData.isContactShadow = true;
  return mesh;
}

interface PartOpts {
  pos?: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number];
  outline?: boolean;
  opacity?: number;
  ink?: number;
}

interface BuilderApi {
  group: THREE.Group;
  add: (geo: THREE.BufferGeometry, color: number, opts?: PartOpts) => THREE.Mesh;
  box: (w: number, h: number, d: number, color: number, opts?: PartOpts) => THREE.Mesh;
  sphere: (r: number, color: number, opts?: PartOpts) => THREE.Mesh;
  cyl: (rt: number, rb: number, h: number, color: number, opts?: PartOpts & {seg?: number}) => THREE.Mesh;
  cone: (r: number, h: number, color: number, opts?: PartOpts & {seg?: number}) => THREE.Mesh;
  torus: (r: number, tube: number, color: number, opts?: PartOpts) => THREE.Mesh;
  shadow: (r: number) => void;
}

function createBuilderApi(
  group: THREE.Group,
  uniforms: StagePropRenderUniforms,
  defaultInk: number,
): BuilderApi {
  const add = (geo: THREE.BufferGeometry, color: number, opts?: PartOpts): THREE.Mesh => {
    attachSmoothOutlineNormals(geo);
    const ink = opts?.ink ?? defaultInk;
    const mat = makeStorybookPropMaterial(color, uniforms, {
      hintInkHex: ink,
      opacity: opts?.opacity,
    });
    const mesh = new THREE.Mesh(geo, mat);
    if (opts?.pos) mesh.position.set(...opts.pos);
    if (opts?.rot) mesh.rotation.set(...opts.rot);
    if (opts?.scale) mesh.scale.set(...opts.scale);
    group.add(mesh);

    if (opts?.outline !== false && (opts?.opacity ?? 1) >= 0.9) {
      geo.computeBoundingSphere();
      const radius = geo.boundingSphere?.radius ?? 0.25;
      const pal = buildStorybookPropPalette(color, {hintOutlineHex: ink});
      const outMat = createStorybookOutlineMaterial(
        uniforms.outlineWidthUniform,
        pal.outlineHex,
        pal.outlineLightHex,
        computeOutlineSizeFactor(radius) * 0.85,
        uniforms.minimal2DUniform,
        uniforms.plateHarmony,
      );
      const out = new THREE.Mesh(geo, outMat);
      out.userData.isPropOutline = true;
      mesh.add(out);
    }
    return mesh;
  };

  return {
    group,
    add,
    box: (w, h, d, color, opts) => add(new THREE.BoxGeometry(w, h, d), color, opts),
    sphere: (r, color, opts) => add(new THREE.SphereGeometry(r, 16, 14), color, opts),
    cyl: (rt, rb, h, color, opts) =>
      add(new THREE.CylinderGeometry(rt, rb, h, opts?.seg ?? 14), color, opts),
    cone: (r, h, color, opts) =>
      add(new THREE.ConeGeometry(r, h, opts?.seg ?? 14), color, opts),
    torus: (r, tube, color, opts) =>
      add(new THREE.TorusGeometry(r, tube, 10, 22), color, opts),
    shadow: (r) => {
      group.add(createSoftContactDisc(r));
    },
  };
}

function buildPlushAnimal(
  b: BuilderApi,
  c: StagePropDef['colors'],
  kind: 'bear' | 'bunny' | 'cat',
): void {
  const ink = 0x523b2c;
  // Chubby seated torso + cream belly patch
  b.sphere(0.17, c.primary, {pos: [0, 0.17, 0], scale: [1, 1.05, 0.92]});
  b.sphere(0.11, c.secondary, {pos: [0, 0.16, 0.11], scale: [1, 1.05, 0.55], outline: false});
  // Round head + cute snout + nose + eyes
  b.sphere(0.145, c.primary, {pos: [0, 0.39, 0.01]});
  b.sphere(0.055, c.secondary, {pos: [0, 0.36, 0.125], scale: [1.15, 0.85, 0.72], outline: false});
  b.sphere(0.022, ink, {pos: [0, 0.375, 0.165], outline: false});
  for (const ex of [-0.052, 0.052]) {
    b.sphere(0.018, ink, {pos: [ex, 0.42, 0.132], outline: false});
    b.sphere(0.025, 0xf6a6ae, {pos: [ex * 1.45, 0.365, 0.118], scale: [1.1, 0.7, 0.4], outline: false});
  }
  // Paws & seated legs
  for (const sx of [-1, 1]) {
    b.sphere(0.062, c.primary, {pos: [sx * 0.16, 0.23, 0.05], scale: [0.85, 1.15, 0.85]});
    b.sphere(0.072, c.primary, {pos: [sx * 0.105, 0.065, 0.13], scale: [0.9, 0.75, 1.25]});
    b.sphere(0.045, c.secondary, {pos: [sx * 0.105, 0.065, 0.195], scale: [0.85, 0.72, 0.45], outline: false});
  }
  // Bow tie
  b.box(0.095, 0.04, 0.032, c.accent, {pos: [0, 0.275, 0.13]});
  b.sphere(0.024, c.accent, {pos: [0, 0.275, 0.142], outline: false});
  // Species ears & tail
  if (kind === 'bear') {
    for (const sx of [-1, 1]) {
      b.sphere(0.056, c.primary, {pos: [sx * 0.115, 0.51, 0.0]});
      b.sphere(0.032, c.secondary, {pos: [sx * 0.115, 0.51, 0.035], outline: false});
    }
    b.sphere(0.048, c.primary, {pos: [0, 0.09, -0.15]});
  } else if (kind === 'bunny') {
    for (const sx of [-1, 1]) {
      b.cyl(0.032, 0.038, 0.22, c.primary, {
        pos: [sx * 0.07, 0.60, -0.01],
        rot: [0, 0, sx * -0.18],
      });
      b.cyl(0.018, 0.022, 0.16, c.secondary, {
        pos: [sx * 0.07, 0.59, 0.02],
        rot: [0, 0, sx * -0.18],
        outline: false,
      });
    }
    b.sphere(0.055, 0xfcf8f2, {pos: [0, 0.09, -0.16]});
  } else {
    for (const sx of [-1, 1]) {
      b.cone(0.055, 0.12, c.primary, {pos: [sx * 0.095, 0.54, 0.0], rot: [0, 0, sx * -0.22], seg: 4});
      b.cone(0.032, 0.08, 0xf6b0ba, {pos: [sx * 0.095, 0.53, 0.028], rot: [0, 0, sx * -0.22], seg: 4, outline: false});
    }
    b.cyl(0.024, 0.028, 0.22, c.primary, {pos: [0.06, 0.14, -0.18], rot: [-0.85, 0, -0.35]});
  }
  b.shadow(0.28);
}

function buildStarMesh(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.28,
    bevelSize: depth * 0.24,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function buildHeartMesh(scale = 0.18): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -scale * 0.72);
  s.bezierCurveTo(scale * 1.15, -scale * 0.1, scale * 1.15, scale * 0.95, 0, scale * 0.42);
  s.bezierCurveTo(-scale * 1.15, scale * 0.95, -scale * 1.15, -scale * 0.1, 0, -scale * 0.72);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: scale * 0.36,
    bevelEnabled: true,
    bevelThickness: scale * 0.12,
    bevelSize: scale * 0.1,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function buildPropGeometry(id: StagePropId, b: BuilderApi, def: StagePropDef): void {
  const c = def.colors;
  const trim = c.trim ?? 0xe2aa6c;
  const dark = 0x5c4a3e;

  switch (id) {
    // =========================================================================
    // 1. MAINAN & BONEKA (30)
    // =========================================================================
    case 'ball':
    case 'soccer_ball':
    case 'basketball':
    case 'volleyball': {
      const r = id === 'ball' ? 0.32 : 0.24;
      b.sphere(r, c.primary, {pos: [0, r, 0]});
      if (id === 'ball') {
        b.torus(r * 0.98, 0.032, c.secondary, {pos: [0, r, 0], rot: [Math.PI / 2, 0.25, 0], outline: false});
        b.sphere(0.06, c.accent, {pos: [0.15, r + 0.14, 0.22], outline: false});
        b.cyl(0.024, 0.024, 0.02, 0xd65a31, {pos: [0, r * 2 - 0.005, 0], outline: false});
      } else if (id === 'soccer_ball') {
        for (const [px, py, pz] of [
          [0, r + 0.14, 0.16],
          [-0.16, r + 0.02, 0.15],
          [0.16, r + 0.02, 0.15],
          [0, r - 0.12, 0.17],
        ] as const) {
          b.sphere(0.065, c.secondary, {pos: [px, py, pz], scale: [1, 1, 0.45], outline: false});
        }
      } else if (id === 'basketball') {
        b.torus(r * 0.99, 0.012, c.secondary, {pos: [0, r, 0], rot: [Math.PI / 2, 0, 0], outline: false});
        b.torus(r * 0.99, 0.012, c.secondary, {pos: [0, r, 0], rot: [0, Math.PI / 2, 0], outline: false});
      } else {
        b.torus(r * 0.98, 0.028, c.secondary, {pos: [0, r, 0], rot: [0.6, 0.4, 0], outline: false});
        b.torus(r * 0.98, 0.024, c.accent, {pos: [0, r, 0], rot: [-0.6, -0.4, 0], outline: false});
      }
      b.shadow(r * 1.25);
      break;
    }

    case 'star': {
      b.cyl(0.24, 0.27, 0.07, c.secondary, {pos: [0, 0.035, 0]});
      b.add(buildStarMesh(0.19, 0.088, 0.055), c.primary, {pos: [0, 0.24, 0], rot: [0, 0, 0.12]});
      b.add(new THREE.OctahedronGeometry(0.04, 0), c.accent, {pos: [0, 0.24, 0.045], outline: false});
      b.shadow(0.32);
      break;
    }

    case 'teddy_bear':
      buildPlushAnimal(b, c, 'bear');
      break;
    case 'bunny_plush':
      buildPlushAnimal(b, c, 'bunny');
      break;
    case 'cat_plush':
      buildPlushAnimal(b, c, 'cat');
      break;

    case 'rubber_duck': {
      b.sphere(0.16, c.primary, {pos: [0, 0.14, 0], scale: [1.18, 0.85, 0.92]});
      b.sphere(0.11, c.primary, {pos: [0.11, 0.28, 0]});
      b.cone(0.048, 0.10, c.secondary, {pos: [0.22, 0.27, 0], rot: [0, 0, -Math.PI / 2]});
      b.cone(0.05, 0.10, c.primary, {pos: [-0.18, 0.19, 0], rot: [0, 0, 0.9]});
      for (const sz of [-1, 1]) {
        b.sphere(0.08, c.accent, {pos: [-0.01, 0.15, sz * 0.13], scale: [1.2, 0.65, 0.35]});
        b.sphere(0.016, dark, {pos: [0.15, 0.31, sz * 0.085], outline: false});
      }
      b.shadow(0.26);
      break;
    }

    case 'toy_robot': {
      for (const sx of [-0.08, 0.08]) {
        b.box(0.09, 0.06, 0.14, c.secondary, {pos: [sx, 0.03, 0.02]});
        b.cyl(0.032, 0.032, 0.14, c.primary, {pos: [sx, 0.12, 0]});
      }
      b.box(0.28, 0.28, 0.20, c.primary, {pos: [0, 0.31, 0]});
      b.box(0.18, 0.12, 0.02, c.accent, {pos: [0, 0.32, 0.105], outline: false});
      for (const bx of [-0.05, 0, 0.05]) {
        b.sphere(0.02, c.secondary, {pos: [bx, 0.32, 0.12], outline: false});
      }
      for (const sx of [-1, 1]) {
        b.cyl(0.028, 0.028, 0.22, c.secondary, {pos: [sx * 0.19, 0.32, 0], rot: [0, 0, sx * 0.28]});
        b.torus(0.035, 0.012, c.accent, {pos: [sx * 0.22, 0.20, 0], outline: false});
      }
      b.box(0.22, 0.18, 0.18, c.primary, {pos: [0, 0.56, 0]});
      b.box(0.16, 0.055, 0.02, 0xfff5c0, {pos: [0, 0.57, 0.095], outline: false});
      b.cyl(0.012, 0.012, 0.10, dark, {pos: [0, 0.69, 0]});
      b.sphere(0.032, c.secondary, {pos: [0, 0.75, 0]});
      b.shadow(0.28);
      break;
    }

    case 'wooden_train': {
      // Engine chassis + boiler + cab + smokestack + wagon
      b.box(0.46, 0.06, 0.22, trim, {pos: [-0.14, 0.09, 0]});
      b.cyl(0.095, 0.095, 0.26, c.primary, {pos: [-0.22, 0.20, 0], rot: [0, 0, Math.PI / 2]});
      b.box(0.18, 0.24, 0.21, c.secondary, {pos: [-0.01, 0.24, 0]});
      b.box(0.22, 0.035, 0.25, c.accent, {pos: [-0.01, 0.37, 0]});
      b.cyl(0.036, 0.024, 0.13, c.accent, {pos: [-0.29, 0.32, 0]});
      // Trailing colorful wooden wagon
      b.box(0.28, 0.15, 0.20, c.secondary, {pos: [0.30, 0.14, 0]});
      b.box(0.11, 0.11, 0.11, c.accent, {pos: [0.26, 0.25, 0]});
      b.box(0.09, 0.09, 0.09, c.primary, {pos: [0.36, 0.24, 0]});
      for (const wx of [-0.29, -0.14, 0.01, 0.22, 0.38]) {
        for (const wz of [-0.12, 0.12]) {
          b.cyl(0.058, 0.058, 0.028, c.accent, {pos: [wx, 0.058, wz], rot: [Math.PI / 2, 0, 0]});
        }
      }
      b.shadow(0.48);
      break;
    }

    case 'toy_racecar':
    case 'toy_firetruck': {
      const isFire = id === 'toy_firetruck';
      b.box(isFire ? 0.62 : 0.56, isFire ? 0.20 : 0.13, 0.28, c.primary, {
        pos: [0, isFire ? 0.18 : 0.13, 0],
      });
      b.box(isFire ? 0.24 : 0.28, isFire ? 0.16 : 0.12, 0.25, isFire ? c.primary : c.secondary, {
        pos: [isFire ? 0.16 : -0.02, isFire ? 0.34 : 0.24, 0],
      });
      if (isFire) {
        // Extending ladder + blue siren light
        b.box(0.36, 0.04, 0.12, c.secondary, {pos: [-0.10, 0.33, 0], rot: [0, 0, 0.22]});
        b.cyl(0.032, 0.032, 0.055, c.accent, {pos: [0.16, 0.44, 0]});
        b.box(0.04, 0.11, 0.20, c.accent, {pos: [0.27, 0.34, 0], outline: false});
      } else {
        // Racing stripe + spoiler + headlights
        b.box(0.57, 0.02, 0.08, c.secondary, {pos: [0, 0.20, 0], outline: false});
        b.box(0.05, 0.09, 0.28, c.accent, {pos: [-0.25, 0.24, 0]});
        for (const hz of [-0.08, 0.08]) {
          b.sphere(0.028, c.accent, {pos: [0.28, 0.15, hz], outline: false});
        }
      }
      for (const wx of [-0.18, 0.18]) {
        for (const wz of [-0.15, 0.15]) {
          b.cyl(0.075, 0.075, 0.045, dark, {pos: [wx, 0.075, wz], rot: [Math.PI / 2, 0, 0]});
          b.cyl(0.036, 0.036, 0.05, c.accent, {pos: [wx, 0.075, wz], rot: [Math.PI / 2, 0, 0], outline: false});
        }
      }
      b.shadow(0.42);
      break;
    }

    case 'toy_airplane': {
      b.cyl(0.075, 0.048, 0.56, c.primary, {pos: [0, 0.19, 0], rot: [0, 0, Math.PI / 2]});
      b.box(0.16, 0.032, 0.62, c.secondary, {pos: [0.04, 0.20, 0]});
      b.box(0.09, 0.14, 0.03, c.accent, {pos: [-0.24, 0.28, 0]});
      b.box(0.08, 0.026, 0.24, c.secondary, {pos: [-0.24, 0.22, 0]});
      b.sphere(0.048, c.accent, {pos: [0.29, 0.19, 0]});
      b.box(0.02, 0.22, 0.038, 0xfcf4e4, {pos: [0.31, 0.19, 0], rot: [0.4, 0, 0]});
      for (const wz of [-0.10, 0.10]) {
        b.cyl(0.045, 0.045, 0.025, dark, {pos: [0.09, 0.05, wz], rot: [Math.PI / 2, 0, 0]});
      }
      b.shadow(0.38);
      break;
    }

    case 'toy_rocket': {
      b.cyl(0.11, 0.13, 0.42, c.primary, {pos: [0, 0.34, 0]});
      b.cone(0.115, 0.22, c.secondary, {pos: [0, 0.66, 0]});
      b.cyl(0.075, 0.095, 0.08, dark, {pos: [0, 0.10, 0]});
      b.cyl(0.06, 0.06, 0.04, c.accent, {pos: [0, 0.42, 0.105], rot: [Math.PI / 2, 0, 0]});
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        b.box(0.032, 0.20, 0.14, c.secondary, {
          pos: [Math.sin(a) * 0.14, 0.16, Math.cos(a) * 0.14],
          rot: [0, a, 0],
        });
      }
      b.shadow(0.28);
      break;
    }

    case 'toy_sailboat': {
      b.box(0.52, 0.12, 0.22, c.primary, {pos: [0, 0.07, 0]});
      b.cone(0.11, 0.18, c.primary, {pos: [0.32, 0.08, 0], rot: [0, 0, -Math.PI / 2], seg: 4});
      b.cyl(0.016, 0.018, 0.56, trim, {pos: [0.0, 0.38, 0]});
      b.cone(0.18, 0.40, c.secondary, {pos: [-0.07, 0.40, 0], scale: [1.1, 1, 0.14], seg: 3});
      b.cone(0.12, 0.32, c.accent, {pos: [0.11, 0.36, 0], scale: [1.0, 1, 0.14], seg: 3});
      b.box(0.09, 0.045, 0.015, c.accent, {pos: [-0.04, 0.64, 0]});
      b.shadow(0.36);
      break;
    }

    case 'abc_blocks': {
      const s = 0.15;
      const blocks: Array<[number, number, number, number, number]> = [
        [-0.17, s * 0.5, 0.04, c.primary, 0.12],
        [0.01, s * 0.5, -0.02, c.secondary, -0.08],
        [0.19, s * 0.5, 0.05, c.accent, 0.18],
        [-0.08, s * 1.5, 0.01, trim, -0.15],
        [0.10, s * 1.5, 0.02, c.primary, 0.09],
        [0.01, s * 2.5, 0.01, c.accent, 0.22],
      ];
      for (const [bx, by, bz, col, ry] of blocks) {
        b.box(s, s, s, col, {pos: [bx, by, bz], rot: [0, ry, 0]});
        b.box(s * 0.65, s * 0.65, s * 1.04, 0xfdf5e6, {
          pos: [bx, by, bz],
          rot: [0, ry, 0],
          outline: false,
        });
      }
      b.shadow(0.38);
      break;
    }

    case 'rainbow_stacker': {
      b.cyl(0.18, 0.20, 0.05, 0xe4ad70, {pos: [0, 0.025, 0]});
      b.cyl(0.028, 0.032, 0.40, 0xdca064, {pos: [0, 0.22, 0]});
      const rings = [c.primary, 0xf6a45c, c.secondary, c.accent, trim];
      rings.forEach((col, i) => {
        const rr = 0.145 - i * 0.02;
        b.torus(rr, 0.032, col, {pos: [0, 0.085 + i * 0.062, 0], rot: [Math.PI / 2, 0, 0]});
      });
      b.sphere(0.052, c.primary, {pos: [0, 0.42, 0]});
      b.shadow(0.26);
      break;
    }

    case 'rocking_horse': {
      for (const rz of [-0.14, 0.14]) {
        b.torus(0.42, 0.022, c.primary, {
          pos: [0, 0.44, rz],
          rot: [0, 0, Math.PI],
          scale: [1.1, 1, 1],
        });
        b.box(0.66, 0.04, 0.04, c.primary, {pos: [0, 0.04, rz]});
      }
      for (const lx of [-0.16, 0.16]) {
        for (const lz of [-0.11, 0.11]) {
          b.cyl(0.024, 0.022, 0.26, c.primary, {pos: [lx, 0.18, lz]});
        }
      }
      b.box(0.42, 0.18, 0.18, c.primary, {pos: [0, 0.34, 0]});
      b.box(0.20, 0.05, 0.21, c.secondary, {pos: [-0.02, 0.43, 0]});
      b.box(0.11, 0.24, 0.12, c.primary, {pos: [0.18, 0.49, 0], rot: [0, 0, -0.35]});
      b.box(0.18, 0.11, 0.11, c.primary, {pos: [0.27, 0.59, 0], rot: [0, 0, -0.25]});
      b.box(0.05, 0.18, 0.06, c.accent, {pos: [0.13, 0.52, 0], rot: [0, 0, -0.35]});
      b.cone(0.045, 0.16, c.accent, {pos: [-0.25, 0.34, 0], rot: [0, 0, 0.8]});
      b.shadow(0.42);
      break;
    }

    case 'spinning_top': {
      b.cone(0.17, 0.22, c.primary, {pos: [0, 0.12, 0], rot: [Math.PI, 0, 0]});
      b.cyl(0.17, 0.17, 0.045, c.secondary, {pos: [0, 0.24, 0]});
      b.cyl(0.12, 0.16, 0.06, c.accent, {pos: [0, 0.29, 0]});
      b.cyl(0.024, 0.024, 0.14, 0xe4ad70, {pos: [0, 0.38, 0]});
      b.sphere(0.036, c.primary, {pos: [0, 0.45, 0]});
      b.shadow(0.22);
      break;
    }

    case 'yoyo_toy': {
      for (const dz of [-0.045, 0.045]) {
        b.cyl(0.13, 0.13, 0.042, c.primary, {pos: [0, 0.14, dz], rot: [Math.PI / 2, 0, 0]});
        b.cyl(0.07, 0.07, 0.048, c.secondary, {pos: [0, 0.14, dz], rot: [Math.PI / 2, 0, 0], outline: false});
      }
      b.cyl(0.035, 0.035, 0.08, c.accent, {pos: [0, 0.14, 0], rot: [Math.PI / 2, 0, 0]});
      b.torus(0.11, 0.009, c.accent, {pos: [0.16, 0.03, 0.04], rot: [Math.PI / 2, 0, 0]});
      b.shadow(0.20);
      break;
    }

    case 'pinwheel': {
      b.cyl(0.022, 0.026, 0.56, 0xe2a86e, {pos: [0, 0.28, 0]});
      const blades = [c.primary, c.secondary, c.accent, trim];
      blades.forEach((col, i) => {
        const a = (i * Math.PI) / 2 + 0.35;
        b.cone(0.09, 0.18, col, {
          pos: [Math.cos(a) * 0.10, 0.54 + Math.sin(a) * 0.10, 0.035],
          rot: [0, 0, a - Math.PI / 2],
          scale: [1, 1, 0.22],
        });
      });
      b.sphere(0.032, 0xfcf4e4, {pos: [0, 0.54, 0.055]});
      b.shadow(0.18);
      break;
    }

    case 'kite_toy': {
      b.box(0.32, 0.32, 0.025, c.primary, {pos: [0, 0.44, 0], rot: [0, 0, Math.PI / 4]});
      b.box(0.18, 0.18, 0.03, c.secondary, {pos: [0, 0.44, 0], rot: [0, 0, Math.PI / 4], outline: false});
      b.box(0.02, 0.46, 0.035, 0xd89c60, {pos: [0, 0.44, 0], outline: false});
      b.box(0.46, 0.02, 0.035, 0xd89c60, {pos: [0, 0.44, 0], outline: false});
      for (let i = 0; i < 3; i++) {
        b.box(0.08, 0.035, 0.02, i % 2 === 0 ? c.accent : c.secondary, {
          pos: [Math.sin(i * 1.1) * 0.06, 0.18 - i * 0.075, 0],
          rot: [0, 0, i * 0.35],
        });
      }
      b.shadow(0.26);
      break;
    }

    case 'toy_dino': {
      b.sphere(0.16, c.primary, {pos: [0, 0.20, 0], scale: [1.15, 0.95, 0.85]});
      b.cyl(0.055, 0.085, 0.22, c.primary, {pos: [0.12, 0.34, 0], rot: [0, 0, -0.35]});
      b.sphere(0.095, c.primary, {pos: [0.18, 0.45, 0], scale: [1.25, 0.9, 0.85]});
      b.cone(0.075, 0.26, c.primary, {pos: [-0.22, 0.18, 0], rot: [0, 0, 1.35]});
      for (const lz of [-0.08, 0.08]) {
        b.cyl(0.042, 0.048, 0.12, c.primary, {pos: [-0.04, 0.06, lz]});
        b.sphere(0.015, dark, {pos: [0.22, 0.48, lz * 0.8], outline: false});
      }
      for (let i = 0; i < 4; i++) {
        b.cone(0.03, 0.055, c.accent, {
          pos: [-0.14 + i * 0.09, 0.30 + (i === 3 ? 0.12 : 0.02), 0],
          seg: 4,
        });
      }
      b.sphere(0.10, c.secondary, {pos: [0.06, 0.19, 0.06], scale: [0.85, 0.9, 0.5], outline: false});
      b.shadow(0.30);
      break;
    }

    case 'dollhouse_mini': {
      b.box(0.56, 0.44, 0.34, c.primary, {pos: [0, 0.22, 0]});
      b.cone(0.42, 0.26, c.secondary, {pos: [0, 0.57, 0], rot: [0, Math.PI / 4, 0], seg: 4});
      b.box(0.08, 0.16, 0.08, c.secondary, {pos: [0.18, 0.62, -0.04]});
      b.box(0.12, 0.19, 0.02, c.accent, {pos: [0, 0.10, 0.175]});
      for (const [wx, wy] of [
        [-0.17, 0.30],
        [0.17, 0.30],
        [-0.17, 0.13],
        [0.17, 0.13],
      ] as const) {
        b.box(0.10, 0.10, 0.02, 0xfff5c4, {pos: [wx, wy, 0.175]});
      }
      b.shadow(0.42);
      break;
    }

    case 'kids_scooter': {
      b.box(0.52, 0.04, 0.14, c.primary, {pos: [0, 0.09, 0]});
      b.cyl(0.018, 0.02, 0.56, c.secondary, {pos: [0.22, 0.36, 0], rot: [0, 0, 0.12]});
      b.cyl(0.018, 0.018, 0.28, c.accent, {pos: [0.19, 0.63, 0], rot: [Math.PI / 2, 0, 0]});
      for (const wx of [-0.22, 0.24]) {
        b.cyl(0.068, 0.068, 0.036, dark, {pos: [wx, 0.068, 0], rot: [Math.PI / 2, 0, 0]});
        b.cyl(0.032, 0.032, 0.042, c.accent, {pos: [wx, 0.068, 0], rot: [Math.PI / 2, 0, 0], outline: false});
      }
      b.shadow(0.36);
      break;
    }

    case 'skateboard': {
      b.box(0.62, 0.032, 0.19, c.primary, {pos: [0, 0.09, 0]});
      b.box(0.50, 0.036, 0.06, c.secondary, {pos: [0, 0.095, 0], outline: false});
      for (const wx of [-0.20, 0.20]) {
        for (const wz of [-0.085, 0.085]) {
          b.cyl(0.042, 0.042, 0.035, c.accent, {pos: [wx, 0.042, wz], rot: [Math.PI / 2, 0, 0]});
        }
      }
      b.shadow(0.38);
      break;
    }

    case 'tricycle': {
      b.cyl(0.13, 0.13, 0.04, dark, {pos: [0.22, 0.13, 0], rot: [Math.PI / 2, 0, 0]});
      b.cyl(0.07, 0.07, 0.045, c.secondary, {pos: [0.22, 0.13, 0], rot: [Math.PI / 2, 0, 0], outline: false});
      for (const wz of [-0.15, 0.15]) {
        b.cyl(0.095, 0.095, 0.038, dark, {pos: [-0.20, 0.095, wz], rot: [Math.PI / 2, 0, 0]});
      }
      b.cyl(0.02, 0.02, 0.44, c.primary, {pos: [0.02, 0.24, 0], rot: [0, 0, 1.25]});
      b.cyl(0.02, 0.02, 0.42, c.primary, {pos: [0.19, 0.34, 0], rot: [0, 0, 0.2]});
      b.cyl(0.018, 0.018, 0.30, c.accent, {pos: [0.15, 0.54, 0], rot: [Math.PI / 2, 0, 0]});
      b.box(0.14, 0.05, 0.12, c.secondary, {pos: [-0.08, 0.34, 0]});
      b.box(0.14, 0.11, 0.18, c.secondary, {pos: [0.23, 0.43, 0]});
      b.shadow(0.40);
      break;
    }

    case 'toy_drum': {
      b.cyl(0.19, 0.19, 0.24, c.primary, {pos: [0, 0.13, 0]});
      b.cyl(0.20, 0.20, 0.03, c.accent, {pos: [0, 0.25, 0]});
      b.cyl(0.20, 0.20, 0.03, c.accent, {pos: [0, 0.02, 0]});
      b.cyl(0.185, 0.185, 0.015, c.secondary, {pos: [0, 0.268, 0], outline: false});
      for (const sx of [-1, 1]) {
        b.cyl(0.01, 0.01, 0.28, 0xe4ad70, {pos: [sx * 0.04, 0.285, 0], rot: [0.2, sx * 0.4, Math.PI / 2]});
        b.sphere(0.022, c.primary, {pos: [sx * 0.14, 0.295, sx * 0.06], outline: false});
      }
      b.shadow(0.28);
      break;
    }

    case 'xylophone': {
      b.box(0.54, 0.05, 0.26, c.primary, {pos: [0, 0.035, 0]});
      const barColors = [0xee7868, 0xf6a25e, 0xf8d464, 0x8cc884, 0x7ac2bc, 0x7cb4de, 0xb896dc];
      barColors.forEach((col, i) => {
        const len = 0.24 - i * 0.015;
        b.box(0.058, 0.026, len, col, {pos: [-0.21 + i * 0.07, 0.078, 0]});
      });
      b.cyl(0.01, 0.01, 0.24, 0xf4dca8, {pos: [0.18, 0.11, 0.16], rot: [0, 0.4, Math.PI / 2]});
      b.sphere(0.024, c.secondary, {pos: [0.06, 0.11, 0.11]});
      b.shadow(0.36);
      break;
    }

    // =========================================================================
    // 2. MAKANAN & CAMILAN (20)
    // =========================================================================
    case 'birthday_cake': {
      b.cyl(0.28, 0.26, 0.03, 0xfcf6ea, {pos: [0, 0.015, 0]});
      b.cyl(0.22, 0.22, 0.15, c.primary, {pos: [0, 0.105, 0]});
      b.cyl(0.225, 0.225, 0.04, c.secondary, {pos: [0, 0.18, 0]});
      b.cyl(0.15, 0.15, 0.12, c.primary, {pos: [0, 0.26, 0]});
      b.cyl(0.155, 0.155, 0.035, c.secondary, {pos: [0, 0.325, 0]});
      for (const cx of [-0.06, 0, 0.06]) {
        b.cyl(0.014, 0.014, 0.11, 0x82c4dc, {pos: [cx, 0.39, 0]});
        b.cone(0.022, 0.055, c.accent, {pos: [cx, 0.47, 0], outline: false});
      }
      b.shadow(0.32);
      break;
    }

    case 'cupcake': {
      b.cyl(0.13, 0.095, 0.14, c.secondary, {pos: [0, 0.07, 0]});
      b.sphere(0.135, c.primary, {pos: [0, 0.18, 0], scale: [1, 0.78, 1]});
      b.sphere(0.095, c.primary, {pos: [0, 0.25, 0], scale: [1, 0.75, 1]});
      b.sphere(0.038, c.accent, {pos: [0, 0.32, 0]});
      b.shadow(0.20);
      break;
    }

    case 'donut_stack': {
      b.cyl(0.24, 0.21, 0.025, 0xfcf6ea, {pos: [0, 0.015, 0]});
      const cols = [c.secondary, c.accent, trim];
      cols.forEach((col, i) => {
        b.torus(0.115, 0.044, c.primary, {pos: [0, 0.065 + i * 0.078, 0], rot: [Math.PI / 2, 0, i * 0.4]});
        b.torus(0.115, 0.036, col, {pos: [0, 0.08 + i * 0.078, 0], rot: [Math.PI / 2, 0, i * 0.4], outline: false});
      });
      b.shadow(0.28);
      break;
    }

    case 'ice_cream_cone': {
      b.cone(0.11, 0.28, c.primary, {pos: [0, 0.14, 0], rot: [Math.PI, 0, 0]});
      b.sphere(0.115, c.secondary, {pos: [0, 0.31, 0]});
      b.sphere(0.095, c.accent, {pos: [0.02, 0.43, 0]});
      b.sphere(0.032, 0xe85e64, {pos: [0.02, 0.53, 0]});
      b.shadow(0.20);
      break;
    }

    case 'ice_cream_sundae': {
      b.cyl(0.12, 0.14, 0.035, c.primary, {pos: [0, 0.02, 0]});
      b.cyl(0.032, 0.04, 0.10, c.primary, {pos: [0, 0.08, 0]});
      b.cyl(0.18, 0.08, 0.15, c.primary, {pos: [0, 0.19, 0]});
      b.sphere(0.09, c.secondary, {pos: [-0.05, 0.29, 0.02]});
      b.sphere(0.085, c.accent, {pos: [0.055, 0.28, -0.02]});
      b.sphere(0.075, 0xfcf6ea, {pos: [0, 0.36, 0]});
      b.cyl(0.016, 0.016, 0.18, 0xd89c64, {pos: [0.08, 0.38, 0], rot: [0, 0, -0.35]});
      b.shadow(0.24);
      break;
    }

    case 'croissant_plate': {
      b.cyl(0.24, 0.20, 0.028, c.secondary, {pos: [0, 0.015, 0]});
      b.torus(0.10, 0.055, c.primary, {pos: [0, 0.075, 0.02], rot: [Math.PI / 2, 0, 0], scale: [1.25, 0.85, 0.9]});
      b.sphere(0.068, c.primary, {pos: [0, 0.085, -0.04], scale: [1.3, 0.88, 0.95]});
      b.box(0.06, 0.03, 0.06, c.accent, {pos: [0.11, 0.042, 0.07]});
      b.shadow(0.28);
      break;
    }

    case 'pizza_box': {
      b.box(0.48, 0.045, 0.48, c.accent, {pos: [0, 0.025, 0]});
      b.cyl(0.20, 0.20, 0.026, 0xe4a862, {pos: [0, 0.06, 0]});
      b.cyl(0.175, 0.175, 0.028, c.primary, {pos: [0, 0.065, 0], outline: false});
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        b.cyl(0.032, 0.032, 0.01, c.secondary, {
          pos: [Math.cos(a) * 0.10, 0.082, Math.sin(a) * 0.10],
          outline: false,
        });
      }
      b.box(0.48, 0.022, 0.48, c.accent, {pos: [0, 0.24, -0.28], rot: [-1.15, 0, 0]});
      b.shadow(0.38);
      break;
    }

    case 'burger_plate': {
      b.cyl(0.24, 0.21, 0.025, 0xfcf6ea, {pos: [0, 0.015, 0]});
      b.cyl(0.15, 0.14, 0.055, c.primary, {pos: [0, 0.055, 0]});
      b.cyl(0.155, 0.155, 0.042, c.secondary, {pos: [0, 0.105, 0]});
      b.box(0.24, 0.018, 0.24, trim, {pos: [0, 0.135, 0], rot: [0, 0.4, 0]});
      b.cyl(0.165, 0.16, 0.022, c.accent, {pos: [0, 0.155, 0]});
      b.sphere(0.152, c.primary, {pos: [0, 0.18, 0], scale: [1, 0.62, 1]});
      b.shadow(0.28);
      break;
    }

    case 'ramen_bowl': {
      b.cyl(0.20, 0.11, 0.18, c.primary, {pos: [0, 0.095, 0]});
      b.cyl(0.185, 0.185, 0.02, c.secondary, {pos: [0, 0.175, 0], outline: false});
      b.sphere(0.045, 0xfcf8ee, {pos: [-0.06, 0.195, 0.02], scale: [1, 0.5, 1]});
      b.sphere(0.026, 0xf4a846, {pos: [-0.06, 0.205, 0.02], outline: false});
      b.cyl(0.042, 0.042, 0.018, 0xfcf6ea, {pos: [0.07, 0.195, -0.02]});
      b.box(0.08, 0.07, 0.014, c.accent, {pos: [0.02, 0.21, -0.10], rot: [-0.35, 0, 0]});
      b.cyl(0.008, 0.01, 0.36, 0xdca064, {pos: [0.06, 0.21, 0.09], rot: [0, 0.2, Math.PI / 2]});
      b.shadow(0.26);
      break;
    }

    case 'bento_box': {
      b.box(0.38, 0.11, 0.28, c.primary, {pos: [0, 0.055, 0]});
      b.box(0.34, 0.09, 0.24, c.secondary, {pos: [0, 0.075, 0], outline: false});
      b.cone(0.065, 0.09, 0xfcf8f0, {pos: [-0.08, 0.13, 0], seg: 3});
      b.box(0.09, 0.055, 0.08, 0xf8d464, {pos: [0.07, 0.125, -0.04]});
      b.sphere(0.048, c.accent, {pos: [0.08, 0.13, 0.06]});
      b.shadow(0.30);
      break;
    }

    case 'milk_glass': {
      b.box(0.14, 0.26, 0.14, c.primary, {pos: [-0.09, 0.13, 0]});
      b.cone(0.10, 0.10, c.secondary, {pos: [-0.09, 0.30, 0], rot: [0, Math.PI / 4, 0], seg: 4});
      b.box(0.145, 0.08, 0.145, c.secondary, {pos: [-0.09, 0.14, 0], outline: false});
      b.cyl(0.068, 0.056, 0.18, 0xe2f2f8, {pos: [0.11, 0.09, 0.03]});
      b.cyl(0.058, 0.050, 0.13, c.primary, {pos: [0.11, 0.085, 0.03], outline: false});
      b.shadow(0.26);
      break;
    }

    case 'tea_set': {
      b.box(0.50, 0.03, 0.34, c.accent, {pos: [0, 0.018, 0]});
      b.sphere(0.11, c.primary, {pos: [-0.09, 0.13, 0]});
      b.sphere(0.032, c.primary, {pos: [-0.09, 0.24, 0]});
      b.cyl(0.02, 0.026, 0.11, c.primary, {pos: [0.02, 0.15, 0], rot: [0, 0, -1.0]});
      b.torus(0.055, 0.015, c.primary, {pos: [-0.20, 0.14, 0]});
      for (const [cx, cz] of [
        [0.12, -0.07],
        [0.14, 0.07],
      ] as const) {
        b.cyl(0.044, 0.034, 0.075, c.secondary, {pos: [cx, 0.07, cz]});
      }
      b.shadow(0.36);
      break;
    }

    case 'apple_basket': {
      b.cyl(0.22, 0.16, 0.18, c.primary, {pos: [0, 0.09, 0]});
      b.torus(0.20, 0.022, c.primary, {pos: [0, 0.18, 0], rot: [Math.PI / 2, 0, 0]});
      for (const [ax, ay, az] of [
        [-0.08, 0.21, 0.04],
        [0.08, 0.21, 0.05],
        [0, 0.21, -0.07],
        [0, 0.28, 0.01],
      ] as const) {
        b.sphere(0.068, c.secondary, {pos: [ax, ay, az]});
        b.box(0.038, 0.018, 0.018, c.accent, {pos: [ax + 0.02, ay + 0.065, az], rot: [0, 0, 0.4], outline: false});
      }
      b.shadow(0.28);
      break;
    }

    case 'watermelon_slice': {
      b.cyl(0.24, 0.24, 0.07, c.secondary, {pos: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.6]});
      b.cyl(0.205, 0.205, 0.076, c.accent, {pos: [0, 0.17, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.56], outline: false});
      b.cyl(0.18, 0.18, 0.08, c.primary, {pos: [0, 0.18, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.52], outline: false});
      for (const sx of [-0.07, 0, 0.07]) {
        b.sphere(0.015, dark, {pos: [sx, 0.20, 0.042], outline: false});
      }
      b.shadow(0.28);
      break;
    }

    case 'banana_bunch': {
      for (let i = -1; i <= 1; i++) {
        b.torus(0.14, 0.036, c.primary, {
          pos: [0, 0.14, i * 0.055],
          rot: [0.15, i * 0.2, 2.5],
          scale: [1.15, 0.85, 1],
        });
      }
      b.cyl(0.025, 0.035, 0.08, c.secondary, {pos: [-0.12, 0.22, 0], rot: [0, 0, 0.6]});
      b.shadow(0.26);
      break;
    }

    case 'giant_lollipop': {
      b.cyl(0.018, 0.02, 0.42, c.accent, {pos: [0, 0.21, 0]});
      b.cyl(0.16, 0.16, 0.055, c.primary, {pos: [0, 0.52, 0], rot: [Math.PI / 2, 0, 0]});
      b.torus(0.10, 0.022, c.secondary, {pos: [0, 0.52, 0.024], outline: false});
      b.torus(0.048, 0.018, c.accent, {pos: [0, 0.52, 0.028], outline: false});
      b.box(0.11, 0.04, 0.03, c.secondary, {pos: [0, 0.34, 0]});
      b.shadow(0.20);
      break;
    }

    case 'cookie_jar': {
      b.cyl(0.14, 0.15, 0.28, c.primary, {pos: [0, 0.14, 0]});
      b.cyl(0.115, 0.115, 0.05, c.accent, {pos: [0, 0.30, 0]});
      b.sphere(0.038, c.accent, {pos: [0, 0.345, 0]});
      for (let i = 0; i < 4; i++) {
        b.cyl(0.07, 0.07, 0.025, c.secondary, {
          pos: [Math.sin(i * 1.4) * 0.04, 0.06 + i * 0.045, Math.cos(i * 1.4) * 0.04],
          rot: [0.3, i, 0.2],
          outline: false,
        });
      }
      b.shadow(0.24);
      break;
    }

    case 'picnic_basket': {
      b.box(0.46, 0.24, 0.32, c.primary, {pos: [0, 0.12, 0]});
      b.box(0.49, 0.045, 0.35, c.secondary, {pos: [0, 0.25, 0]});
      b.box(0.26, 0.05, 0.36, c.accent, {pos: [0, 0.255, 0], outline: false});
      b.torus(0.18, 0.022, c.primary, {pos: [0, 0.28, 0], scale: [1.1, 0.9, 1]});
      b.shadow(0.36);
      break;
    }

    case 'orange_juice': {
      b.cyl(0.10, 0.075, 0.28, c.secondary, {pos: [0, 0.14, 0]});
      b.cyl(0.09, 0.07, 0.22, c.primary, {pos: [0, 0.13, 0], outline: false});
      b.cyl(0.055, 0.055, 0.018, c.primary, {pos: [0.09, 0.28, 0], rot: [Math.PI / 2, 0.3, 0]});
      b.cyl(0.012, 0.012, 0.26, c.accent, {pos: [-0.03, 0.28, 0], rot: [0, 0, 0.22]});
      b.shadow(0.18);
      break;
    }

    case 'popcorn_bucket': {
      b.cyl(0.15, 0.105, 0.28, c.secondary, {pos: [0, 0.14, 0]});
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        b.box(0.055, 0.26, 0.02, c.primary, {
          pos: [Math.sin(a) * 0.125, 0.14, Math.cos(a) * 0.125],
          rot: [0, a, 0],
          outline: false,
        });
      }
      for (const [px, py, pz] of [
        [-0.07, 0.30, 0.04],
        [0.07, 0.31, 0.03],
        [0, 0.34, -0.02],
        [-0.04, 0.32, -0.06],
        [0.05, 0.29, -0.05],
      ] as const) {
        b.sphere(0.055, c.accent, {pos: [px, py, pz]});
      }
      b.shadow(0.22);
      break;
    }

    // =========================================================================
    // 3. PERABOT & RUMAH (18)
    // =========================================================================
    case 'chair': {
      const seatY = 0.42;
      for (const [lx, lz] of [
        [-0.22, -0.2],
        [0.22, -0.2],
        [-0.22, 0.2],
        [0.22, 0.2],
      ] as const) {
        b.cyl(0.028, 0.022, seatY, c.secondary, {pos: [lx, seatY / 2, lz]});
      }
      b.box(0.54, 0.06, 0.50, c.primary, {pos: [0, seatY, 0]});
      b.box(0.46, 0.045, 0.42, c.accent, {pos: [0, seatY + 0.045, 0]});
      for (const lx of [-0.22, 0.22]) {
        b.cyl(0.025, 0.025, 0.52, c.secondary, {pos: [lx, seatY + 0.26, -0.21]});
      }
      b.box(0.52, 0.20, 0.045, c.primary, {pos: [0, seatY + 0.42, -0.21]});
      b.shadow(0.46);
      break;
    }

    case 'table': {
      const tableH = 0.46;
      b.box(1.06, 0.065, 0.64, c.primary, {pos: [0, tableH, 0]});
      b.box(0.94, 0.06, 0.52, c.secondary, {pos: [0, tableH - 0.055, 0]});
      for (const [lx, lz] of [
        [-0.44, -0.24],
        [0.44, -0.24],
        [-0.44, 0.24],
        [0.44, 0.24],
      ] as const) {
        b.cyl(0.032, 0.024, tableH - 0.03, c.secondary, {pos: [lx, (tableH - 0.03) / 2, lz]});
      }
      b.box(0.30, 0.024, 0.22, c.accent, {pos: [0.14, tableH + 0.042, 0.04], rot: [0, -0.18, 0]});
      b.shadow(0.75);
      break;
    }

    case 'mattress': {
      b.box(1.56, 0.16, 0.96, c.primary, {pos: [0, 0.08, 0]});
      b.box(1.02, 0.045, 0.98, c.secondary, {pos: [0.24, 0.165, 0]});
      b.box(0.36, 0.11, 0.62, c.accent, {pos: [-0.52, 0.21, 0], rot: [0, 0, -0.12]});
      b.shadow(1.02);
      break;
    }

    case 'beanbag': {
      b.sphere(0.38, c.primary, {pos: [0, 0.24, 0], scale: [1.12, 0.68, 1.05]});
      b.sphere(0.24, c.primary, {pos: [0, 0.39, -0.10], scale: [1.0, 0.85, 0.8]});
      b.sphere(0.055, c.secondary, {pos: [0, 0.54, -0.12]});
      b.shadow(0.46);
      break;
    }

    case 'mini_sofa': {
      b.box(1.08, 0.22, 0.56, c.primary, {pos: [0, 0.16, 0]});
      b.box(1.08, 0.42, 0.16, c.primary, {pos: [0, 0.38, -0.22]});
      for (const ax of [-0.52, 0.52]) {
        b.box(0.14, 0.34, 0.56, c.primary, {pos: [ax, 0.26, 0]});
        b.cyl(0.032, 0.026, 0.08, c.accent, {pos: [ax * 0.82, 0.04, 0.20]});
        b.cyl(0.032, 0.026, 0.08, c.accent, {pos: [ax * 0.82, 0.04, -0.20]});
      }
      b.box(0.24, 0.20, 0.10, c.secondary, {pos: [-0.30, 0.34, -0.06], rot: [0.1, 0.25, -0.12]});
      b.box(0.22, 0.18, 0.10, 0xf4a498, {pos: [0.28, 0.33, -0.06], rot: [0.1, -0.25, 0.12]});
      b.shadow(0.72);
      break;
    }

    case 'mini_bookshelf': {
      b.box(0.76, 0.72, 0.26, c.primary, {pos: [0, 0.36, 0]});
      b.box(0.68, 0.26, 0.22, 0xf9ebd4, {pos: [0, 0.20, 0.03], outline: false});
      b.box(0.68, 0.26, 0.22, 0xf9ebd4, {pos: [0, 0.52, 0.03], outline: false});
      const bCols = [c.secondary, c.accent, trim, 0xf8d468, c.secondary];
      bCols.forEach((col, i) => {
        b.box(0.08, 0.20, 0.16, col, {pos: [-0.22 + i * 0.11, 0.50, 0.04]});
        b.box(0.09, 0.18, 0.16, bCols[(i + 2) % bCols.length], {pos: [-0.20 + i * 0.11, 0.18, 0.04]});
      });
      b.shadow(0.50);
      break;
    }

    case 'table_lamp': {
      b.cyl(0.11, 0.14, 0.22, c.secondary, {pos: [0, 0.11, 0]});
      b.cyl(0.025, 0.025, 0.14, c.accent, {pos: [0, 0.28, 0]});
      b.cyl(0.14, 0.21, 0.22, c.primary, {pos: [0, 0.42, 0]});
      b.sphere(0.032, c.accent, {pos: [0, 0.54, 0]});
      b.shadow(0.24);
      break;
    }

    case 'floor_lamp': {
      b.cyl(0.18, 0.20, 0.045, c.secondary, {pos: [0, 0.022, 0]});
      b.cyl(0.022, 0.028, 1.05, c.secondary, {pos: [0, 0.54, 0]});
      b.cyl(0.15, 0.24, 0.28, c.primary, {pos: [0, 1.08, 0]});
      b.sphere(0.055, c.accent, {pos: [0, 0.98, 0], outline: false});
      b.shadow(0.28);
      break;
    }

    case 'alarm_clock': {
      b.cyl(0.14, 0.14, 0.08, c.primary, {pos: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0]});
      b.cyl(0.11, 0.11, 0.085, c.secondary, {pos: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], outline: false});
      b.box(0.016, 0.07, 0.01, dark, {pos: [0, 0.19, 0.048], outline: false});
      b.box(0.06, 0.014, 0.01, dark, {pos: [0.025, 0.16, 0.048], outline: false});
      for (const sx of [-1, 1]) {
        b.sphere(0.055, c.accent, {pos: [sx * 0.11, 0.29, 0]});
        b.cyl(0.02, 0.025, 0.05, c.accent, {pos: [sx * 0.09, 0.025, 0]});
      }
      b.shadow(0.20);
      break;
    }

    case 'wall_clock_stand': {
      b.box(0.32, 0.78, 0.22, c.primary, {pos: [0, 0.39, 0]});
      b.cyl(0.11, 0.11, 0.03, c.secondary, {pos: [0, 0.60, 0.115], rot: [Math.PI / 2, 0, 0]});
      b.box(0.14, 0.34, 0.02, 0x7c5438, {pos: [0, 0.26, 0.112], outline: false});
      b.sphere(0.042, c.accent, {pos: [0, 0.16, 0.125], outline: false});
      b.shadow(0.30);
      break;
    }

    case 'round_rug': {
      b.cyl(1.12, 1.12, 0.018, c.primary, {pos: [0, 0.01, 0], seg: 28});
      b.cyl(0.84, 0.84, 0.022, c.secondary, {pos: [0, 0.012, 0], seg: 28, outline: false});
      b.cyl(0.50, 0.50, 0.025, c.accent, {pos: [0, 0.014, 0], seg: 24, outline: false});
      break;
    }

    case 'cloud_pillow': {
      b.sphere(0.15, c.primary, {pos: [0, 0.16, 0], scale: [1.3, 0.85, 0.65]});
      b.sphere(0.11, c.primary, {pos: [-0.14, 0.13, 0], scale: [1.0, 0.85, 0.65]});
      b.sphere(0.11, c.primary, {pos: [0.14, 0.13, 0], scale: [1.0, 0.85, 0.65]});
      b.sphere(0.115, c.primary, {pos: [0.02, 0.24, 0], scale: [1.05, 0.85, 0.65]});
      for (const sx of [-0.055, 0.055]) {
        b.sphere(0.014, dark, {pos: [sx, 0.17, 0.095], outline: false});
        b.sphere(0.024, c.accent, {pos: [sx * 1.5, 0.13, 0.092], outline: false});
      }
      b.shadow(0.30);
      break;
    }

    case 'heart_pillow': {
      b.add(buildHeartMesh(0.24), c.primary, {pos: [0, 0.22, 0]});
      b.add(buildHeartMesh(0.13), c.secondary, {pos: [0, 0.22, 0.05], outline: false});
      b.shadow(0.28);
      break;
    }

    case 'toy_chest': {
      b.box(0.76, 0.36, 0.42, c.primary, {pos: [0, 0.18, 0]});
      b.box(0.80, 0.08, 0.46, c.secondary, {pos: [0, 0.40, 0]});
      b.box(0.10, 0.08, 0.04, c.accent, {pos: [0, 0.35, 0.22]});
      b.shadow(0.52);
      break;
    }

    case 'play_teepee': {
      b.cone(0.58, 1.15, c.primary, {pos: [0, 0.58, 0], seg: 6});
      b.cone(0.46, 0.32, c.secondary, {pos: [0, 0.18, 0], seg: 6, outline: false});
      b.cone(0.20, 0.56, 0x5c473b, {pos: [0, 0.28, 0.36], scale: [1, 1, 0.15], seg: 3, outline: false});
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.4;
        b.cyl(0.018, 0.022, 1.38, trim, {
          pos: [Math.cos(a) * 0.06, 0.68, Math.sin(a) * 0.06],
          rot: [Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18],
        });
      }
      b.box(0.18, 0.08, 0.03, c.accent, {pos: [0, 1.24, 0]});
      b.shadow(0.66);
      break;
    }

    case 'art_easel': {
      for (const sx of [-1, 1]) {
        b.cyl(0.02, 0.022, 1.05, c.primary, {pos: [sx * 0.20, 0.50, 0.06], rot: [-0.14, 0, sx * 0.16]});
      }
      b.cyl(0.02, 0.022, 1.02, c.primary, {pos: [0, 0.49, -0.22], rot: [0.34, 0, 0]});
      b.box(0.54, 0.045, 0.09, c.primary, {pos: [0, 0.44, 0.11]});
      b.box(0.48, 0.44, 0.035, c.secondary, {pos: [0, 0.68, 0.07], rot: [-0.14, 0, 0]});
      b.sphere(0.08, c.accent, {pos: [-0.06, 0.72, 0.092], scale: [1.4, 0.85, 0.2], outline: false});
      b.sphere(0.07, 0xf49888, {pos: [0.08, 0.63, 0.095], scale: [1.2, 0.85, 0.2], outline: false});
      b.shadow(0.42);
      break;
    }

    case 'standing_mirror': {
      b.box(0.46, 0.96, 0.06, c.primary, {pos: [0, 0.52, 0], rot: [-0.10, 0, 0]});
      b.box(0.36, 0.84, 0.068, c.secondary, {pos: [0, 0.52, 0], rot: [-0.10, 0, 0], outline: false});
      b.box(0.38, 0.04, 0.34, c.primary, {pos: [0, 0.02, -0.10]});
      b.shadow(0.34);
      break;
    }

    case 'desk_fan': {
      b.cyl(0.14, 0.16, 0.045, c.primary, {pos: [0, 0.022, 0]});
      b.cyl(0.026, 0.032, 0.20, c.primary, {pos: [0, 0.13, -0.02]});
      b.torus(0.18, 0.02, c.primary, {pos: [0, 0.34, 0.01]});
      b.cyl(0.045, 0.045, 0.08, c.accent, {pos: [0, 0.34, 0], rot: [Math.PI / 2, 0, 0]});
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.3;
        b.box(0.12, 0.055, 0.015, c.secondary, {
          pos: [Math.cos(a) * 0.09, 0.34 + Math.sin(a) * 0.09, 0.01],
          rot: [0, 0, a],
        });
      }
      b.shadow(0.24);
      break;
    }

    // =========================================================================
    // 4. SEKOLAH, SENI & MUSIK (16)
    // =========================================================================
    case 'book_stack': {
      const books: Array<[number, number, number]> = [
        [c.primary, 0.04, 0.08],
        [c.secondary, 0.11, -0.12],
        [c.accent, 0.18, 0.18],
      ];
      for (const [col, y, ry] of books) {
        b.box(0.34, 0.065, 0.24, col, {pos: [0, y, 0], rot: [0, ry, 0]});
        b.box(0.31, 0.05, 0.22, 0xfcf6ea, {pos: [0.012, y, 0], rot: [0, ry, 0], outline: false});
      }
      b.shadow(0.28);
      break;
    }

    case 'open_book': {
      b.box(0.22, 0.032, 0.28, c.secondary, {pos: [-0.11, 0.035, 0], rot: [0, 0, 0.14]});
      b.box(0.22, 0.032, 0.28, c.secondary, {pos: [0.11, 0.035, 0], rot: [0, 0, -0.14]});
      b.box(0.20, 0.028, 0.25, c.primary, {pos: [-0.10, 0.052, 0], rot: [0, 0, 0.14]});
      b.box(0.20, 0.028, 0.25, c.primary, {pos: [0.10, 0.052, 0], rot: [0, 0, -0.14]});
      b.box(0.03, 0.02, 0.28, c.accent, {pos: [0.04, 0.06, 0.06], outline: false});
      b.shadow(0.30);
      break;
    }

    case 'backpack': {
      b.box(0.34, 0.42, 0.20, c.primary, {pos: [0, 0.21, 0]});
      b.box(0.26, 0.18, 0.07, c.secondary, {pos: [0, 0.14, 0.125]});
      b.box(0.35, 0.07, 0.22, c.accent, {pos: [0, 0.40, 0]});
      b.torus(0.055, 0.016, c.secondary, {pos: [0, 0.46, 0]});
      b.shadow(0.30);
      break;
    }

    case 'world_globe': {
      b.cyl(0.14, 0.16, 0.04, c.accent, {pos: [0, 0.02, 0]});
      b.cyl(0.025, 0.032, 0.12, c.accent, {pos: [0, 0.10, 0]});
      b.torus(0.18, 0.018, c.accent, {pos: [0, 0.30, 0], rot: [0, 0, 0.35]});
      b.sphere(0.155, c.primary, {pos: [0, 0.30, 0]});
      b.sphere(0.075, c.secondary, {pos: [0.06, 0.34, 0.11], scale: [1.2, 0.85, 0.4], outline: false});
      b.sphere(0.065, c.secondary, {pos: [-0.08, 0.26, 0.10], scale: [1.1, 0.9, 0.4], outline: false});
      b.shadow(0.24);
      break;
    }

    case 'magnifying_glass': {
      b.torus(0.14, 0.025, c.accent, {pos: [0.06, 0.28, 0], rot: [0.15, 0, -0.35]});
      b.cyl(0.125, 0.125, 0.018, c.secondary, {pos: [0.06, 0.28, 0], rot: [Math.PI / 2 + 0.15, 0, -0.35], opacity: 0.72});
      b.cyl(0.024, 0.03, 0.24, c.primary, {pos: [-0.06, 0.10, 0], rot: [0, 0, -0.58]});
      b.shadow(0.22);
      break;
    }

    case 'mini_telescope': {
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        b.cyl(0.016, 0.016, 0.62, c.accent, {
          pos: [Math.cos(a) * 0.12, 0.28, Math.sin(a) * 0.12],
          rot: [Math.sin(a) * 0.36, 0, -Math.cos(a) * 0.36],
        });
      }
      b.cyl(0.075, 0.045, 0.54, c.primary, {pos: [0.04, 0.62, 0], rot: [0, 0, -1.18]});
      b.cyl(0.082, 0.082, 0.055, c.secondary, {pos: [0.28, 0.72, 0], rot: [0, 0, -1.18]});
      b.shadow(0.32);
      break;
    }

    case 'pencil_cup': {
      b.cyl(0.11, 0.095, 0.20, c.primary, {pos: [0, 0.10, 0]});
      const pCols = [c.secondary, c.accent, trim, 0xb896dc];
      pCols.forEach((col, i) => {
        const a = (i * Math.PI) / 2 + 0.3;
        const px = Math.cos(a) * 0.045;
        const pz = Math.sin(a) * 0.045;
        b.cyl(0.015, 0.015, 0.22, col, {pos: [px, 0.23, pz], rot: [pz * 2.5, 0, -px * 2.5]});
        b.cone(0.016, 0.045, 0xf6dec0, {pos: [px * 1.4, 0.35, pz * 1.4], outline: false});
      });
      b.shadow(0.18);
      break;
    }

    case 'paint_palette': {
      b.cyl(0.22, 0.22, 0.025, c.primary, {pos: [0, 0.02, 0], scale: [1.18, 1, 0.92]});
      const dabs = [c.secondary, c.accent, trim, 0x8cc884, 0xc29ae0];
      dabs.forEach((col, i) => {
        const a = -1.2 + i * 0.72;
        b.sphere(0.036, col, {pos: [Math.cos(a) * 0.14, 0.04, Math.sin(a) * 0.12], scale: [1, 0.45, 1], outline: false});
      });
      b.cyl(0.01, 0.012, 0.34, 0xd89a60, {pos: [0.06, 0.05, 0.05], rot: [0, 0.35, Math.PI / 2]});
      b.shadow(0.28);
      break;
    }

    case 'mini_chalkboard': {
      b.box(0.68, 0.48, 0.045, c.secondary, {pos: [0, 0.56, 0], rot: [-0.08, 0, 0]});
      b.box(0.58, 0.38, 0.052, c.primary, {pos: [0, 0.56, 0], rot: [-0.08, 0, 0], outline: false});
      for (const sx of [-0.26, 0.26]) {
        b.box(0.045, 0.44, 0.045, c.secondary, {pos: [sx, 0.20, 0.04]});
      }
      b.box(0.62, 0.04, 0.10, c.secondary, {pos: [0, 0.32, 0.06]});
      b.box(0.10, 0.022, 0.022, c.accent, {pos: [-0.12, 0.35, 0.08], outline: false});
      b.shadow(0.42);
      break;
    }

    case 'acoustic_guitar':
    case 'ukulele': {
      const s = id === 'ukulele' ? 0.76 : 1.0;
      b.cyl(0.19 * s, 0.19 * s, 0.09 * s, c.primary, {pos: [0, 0.21 * s, 0], rot: [Math.PI / 2, 0, 0]});
      b.cyl(0.14 * s, 0.14 * s, 0.09 * s, c.primary, {pos: [0, 0.40 * s, 0], rot: [Math.PI / 2, 0, 0]});
      b.cyl(0.055 * s, 0.055 * s, 0.095 * s, c.secondary, {pos: [0, 0.32 * s, 0], rot: [Math.PI / 2, 0, 0], outline: false});
      b.box(0.065 * s, 0.44 * s, 0.04 * s, c.secondary, {pos: [0, 0.72 * s, 0]});
      b.box(0.10 * s, 0.12 * s, 0.042 * s, c.primary, {pos: [0, 0.96 * s, 0]});
      b.box(0.12 * s, 0.03 * s, 0.025 * s, c.accent, {pos: [0, 0.19 * s, 0.05 * s], outline: false});
      b.shadow(0.28 * s);
      break;
    }

    case 'mini_keyboard': {
      b.box(0.74, 0.08, 0.28, c.primary, {pos: [0, 0.34, 0]});
      b.box(0.64, 0.025, 0.16, c.secondary, {pos: [0, 0.39, 0.04]});
      for (let i = 0; i < 6; i++) {
        b.box(0.04, 0.032, 0.09, c.accent, {pos: [-0.24 + i * 0.095, 0.40, -0.01], outline: false});
      }
      for (const sx of [-0.26, 0.26]) {
        b.cyl(0.022, 0.022, 0.34, dark, {pos: [sx, 0.17, 0]});
      }
      b.shadow(0.45);
      break;
    }

    case 'mic_stand': {
      b.cyl(0.16, 0.18, 0.04, c.accent, {pos: [0, 0.02, 0]});
      b.cyl(0.018, 0.022, 0.92, c.accent, {pos: [0, 0.48, 0]});
      b.sphere(0.068, c.primary, {pos: [0, 0.98, 0.04]});
      b.cyl(0.035, 0.025, 0.10, c.secondary, {pos: [0, 0.91, 0.01], rot: [0.4, 0, 0]});
      b.shadow(0.24);
      break;
    }

    case 'retro_speaker': {
      b.box(0.36, 0.52, 0.26, c.primary, {pos: [0, 0.26, 0]});
      b.cyl(0.12, 0.12, 0.03, c.secondary, {pos: [0, 0.18, 0.13], rot: [Math.PI / 2, 0, 0]});
      b.cyl(0.055, 0.055, 0.038, c.accent, {pos: [0, 0.18, 0.132], rot: [Math.PI / 2, 0, 0], outline: false});
      b.cyl(0.075, 0.075, 0.03, c.secondary, {pos: [0, 0.39, 0.13], rot: [Math.PI / 2, 0, 0]});
      b.shadow(0.30);
      break;
    }

    case 'gold_trophy': {
      b.box(0.22, 0.10, 0.22, c.secondary, {pos: [0, 0.05, 0]});
      b.cyl(0.035, 0.06, 0.14, c.primary, {pos: [0, 0.16, 0]});
      b.cyl(0.13, 0.07, 0.22, c.primary, {pos: [0, 0.33, 0]});
      for (const sx of [-1, 1]) {
        b.torus(0.07, 0.018, c.primary, {pos: [sx * 0.13, 0.34, 0]});
      }
      b.add(buildStarMesh(0.055, 0.025, 0.02), c.accent, {pos: [0, 0.34, 0.115], outline: false});
      b.shadow(0.24);
      break;
    }

    case 'clapperboard': {
      b.box(0.42, 0.32, 0.035, c.primary, {pos: [0, 0.16, 0]});
      b.box(0.42, 0.075, 0.04, c.secondary, {pos: [0, 0.38, 0], rot: [0, 0, 0.22]});
      for (let i = -1; i <= 1; i++) {
        b.box(0.07, 0.078, 0.046, c.accent, {pos: [i * 0.12, 0.38 + i * 0.026, 0], rot: [0, 0, 0.22], outline: false});
      }
      b.shadow(0.30);
      break;
    }

    // =========================================================================
    // 5. ALAM & TAMAN (14)
    // =========================================================================
    case 'potted_monstera_prop': {
      b.cyl(0.18, 0.13, 0.24, c.secondary, {pos: [0, 0.12, 0]});
      b.cyl(0.20, 0.19, 0.05, c.secondary, {pos: [0, 0.24, 0]});
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        b.cyl(0.014, 0.016, 0.26, c.primary, {
          pos: [Math.cos(a) * 0.07, 0.34, Math.sin(a) * 0.07],
          rot: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4],
        });
        b.sphere(0.11, i % 2 === 0 ? c.primary : c.accent, {
          pos: [Math.cos(a) * 0.16, 0.46 + (i % 2) * 0.07, Math.sin(a) * 0.16],
          scale: [1.15, 0.25, 0.95],
          rot: [Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35],
        });
      }
      b.shadow(0.30);
      break;
    }

    case 'potted_cactus': {
      b.cyl(0.14, 0.10, 0.18, c.secondary, {pos: [0, 0.09, 0]});
      b.cyl(0.075, 0.075, 0.34, c.primary, {pos: [0, 0.32, 0]});
      b.sphere(0.075, c.primary, {pos: [0, 0.49, 0]});
      b.cyl(0.045, 0.045, 0.15, c.primary, {pos: [-0.11, 0.36, 0], rot: [0, 0, 0.45]});
      b.cyl(0.042, 0.042, 0.12, c.primary, {pos: [0.10, 0.32, 0], rot: [0, 0, -0.45]});
      b.sphere(0.042, c.accent, {pos: [0, 0.56, 0]});
      b.shadow(0.22);
      break;
    }

    case 'sunflower_pot':
    case 'tulip_pot': {
      b.cyl(0.15, 0.11, 0.20, trim, {pos: [0, 0.10, 0]});
      b.cyl(0.018, 0.022, 0.42, id === 'sunflower_pot' ? c.accent : c.secondary, {pos: [0, 0.36, 0]});
      if (id === 'sunflower_pot') {
        b.cyl(0.085, 0.085, 0.04, c.secondary, {pos: [0, 0.58, 0.02], rot: [Math.PI / 2, 0, 0]});
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI * 2) / 10;
          b.sphere(0.048, c.primary, {
            pos: [Math.cos(a) * 0.12, 0.58 + Math.sin(a) * 0.12, 0.01],
            scale: [1.1, 0.6, 0.35],
            rot: [0, 0, a],
          });
        }
      } else {
        for (const [tx, ty] of [
          [-0.07, 0.50],
          [0.07, 0.52],
          [0, 0.58],
        ] as const) {
          b.sphere(0.068, tx === 0 ? c.primary : c.accent, {pos: [tx, ty, 0], scale: [0.85, 1.25, 0.85]});
        }
      }
      b.shadow(0.24);
      break;
    }

    case 'mini_bonsai': {
      b.box(0.36, 0.11, 0.24, c.accent, {pos: [0, 0.055, 0]});
      b.cyl(0.04, 0.055, 0.26, c.secondary, {pos: [-0.02, 0.21, 0], rot: [0, 0, -0.22]});
      b.sphere(0.14, c.primary, {pos: [-0.07, 0.36, 0], scale: [1.3, 0.72, 1.0]});
      b.sphere(0.11, c.primary, {pos: [0.10, 0.41, 0.02], scale: [1.2, 0.72, 0.95]});
      b.sphere(0.10, c.primary, {pos: [0.01, 0.46, -0.02], scale: [1.15, 0.7, 0.95]});
      b.shadow(0.30);
      break;
    }

    case 'watering_can': {
      b.cyl(0.13, 0.15, 0.24, c.primary, {pos: [0, 0.12, 0]});
      b.cyl(0.025, 0.038, 0.26, c.primary, {pos: [0.19, 0.18, 0], rot: [0, 0, -0.95]});
      b.cyl(0.055, 0.032, 0.055, c.secondary, {pos: [0.29, 0.26, 0], rot: [0, 0, -0.95]});
      b.torus(0.10, 0.02, c.primary, {pos: [-0.14, 0.16, 0]});
      b.shadow(0.28);
      break;
    }

    case 'garden_mushroom': {
      b.cyl(0.08, 0.105, 0.22, c.secondary, {pos: [0, 0.11, 0]});
      b.sphere(0.22, c.primary, {pos: [0, 0.24, 0], scale: [1.1, 0.68, 1.1]});
      for (const [sx, sy, sz] of [
        [-0.10, 0.30, 0.12],
        [0.11, 0.29, 0.10],
        [0, 0.36, 0.04],
        [-0.08, 0.30, -0.11],
      ] as const) {
        b.sphere(0.036, c.accent, {pos: [sx, sy, sz], outline: false});
      }
      b.shadow(0.28);
      break;
    }

    case 'tree_stump': {
      b.cyl(0.26, 0.31, 0.36, c.primary, {pos: [0, 0.18, 0]});
      b.cyl(0.24, 0.24, 0.02, c.secondary, {pos: [0, 0.365, 0], outline: false});
      b.torus(0.13, 0.012, c.primary, {pos: [0, 0.376, 0], rot: [Math.PI / 2, 0, 0], outline: false});
      b.sphere(0.06, c.accent, {pos: [0.26, 0.12, 0.08], scale: [1.2, 0.65, 1.0]});
      b.shadow(0.38);
      break;
    }

    case 'garden_rocks': {
      b.sphere(0.18, c.primary, {pos: [-0.08, 0.11, 0], scale: [1.25, 0.72, 1.0]});
      b.sphere(0.13, c.secondary, {pos: [0.14, 0.08, 0.06], scale: [1.15, 0.68, 0.95]});
      b.sphere(0.09, c.accent, {pos: [-0.02, 0.22, -0.02], scale: [1.1, 0.6, 0.9]});
      b.shadow(0.34);
      break;
    }

    case 'mini_campfire': {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4;
        b.cyl(0.042, 0.046, 0.46, c.accent, {pos: [0, 0.05, 0], rot: [Math.PI / 2, a, 0]});
      }
      b.cone(0.14, 0.32, c.primary, {pos: [0, 0.22, 0]});
      b.cone(0.09, 0.22, c.secondary, {pos: [0.03, 0.20, 0.03], outline: false});
      b.shadow(0.34);
      break;
    }

    case 'camp_lantern': {
      b.cyl(0.12, 0.14, 0.08, c.primary, {pos: [0, 0.04, 0]});
      b.cyl(0.095, 0.095, 0.20, c.secondary, {pos: [0, 0.18, 0]});
      b.cone(0.14, 0.10, c.primary, {pos: [0, 0.33, 0]});
      b.torus(0.08, 0.014, c.accent, {pos: [0, 0.42, 0]});
      b.shadow(0.20);
      break;
    }

    case 'beach_umbrella': {
      b.cyl(0.022, 0.024, 1.25, 0xe4ad70, {pos: [0, 0.62, 0]});
      b.cone(0.76, 0.28, c.primary, {pos: [0, 1.18, 0], seg: 8});
      b.cone(0.74, 0.29, c.secondary, {pos: [0, 1.185, 0], rot: [0, Math.PI / 8, 0], seg: 4, outline: false});
      b.sphere(0.045, c.accent, {pos: [0, 1.33, 0]});
      b.shadow(0.56);
      break;
    }

    case 'sand_bucket': {
      b.cyl(0.15, 0.11, 0.22, c.primary, {pos: [0, 0.11, 0]});
      b.torus(0.14, 0.015, c.secondary, {pos: [0, 0.22, 0], rot: [0.4, 0, 0]});
      b.cyl(0.014, 0.014, 0.24, c.accent, {pos: [0.16, 0.14, 0.04], rot: [0, 0, -0.4]});
      b.box(0.085, 0.09, 0.025, c.accent, {pos: [0.22, 0.05, 0.04], rot: [0, 0, -0.4]});
      b.shadow(0.26);
      break;
    }

    case 'sandcastle': {
      b.box(0.46, 0.20, 0.42, c.primary, {pos: [0, 0.10, 0]});
      for (const [tx, tz] of [
        [-0.20, -0.18],
        [0.20, -0.18],
        [-0.20, 0.18],
        [0.20, 0.18],
      ] as const) {
        b.cyl(0.075, 0.085, 0.30, c.secondary, {pos: [tx, 0.15, tz]});
        b.cone(0.085, 0.12, c.primary, {pos: [tx, 0.36, tz]});
      }
      b.cyl(0.095, 0.10, 0.38, c.primary, {pos: [0, 0.19, 0]});
      b.cone(0.11, 0.15, c.accent, {pos: [0, 0.45, 0]});
      b.box(0.10, 0.13, 0.02, 0x8d6344, {pos: [0, 0.07, 0.215], outline: false});
      b.shadow(0.40);
      break;
    }

    // =========================================================================
    // 6. GADGET & RETRO (10)
    // =========================================================================
    case 'retro_tv': {
      b.box(0.56, 0.40, 0.32, c.primary, {pos: [0, 0.26, 0]});
      b.box(0.38, 0.28, 0.03, c.secondary, {pos: [-0.05, 0.26, 0.16]});
      for (const dy of [0.32, 0.22]) {
        b.cyl(0.032, 0.032, 0.03, c.accent, {pos: [0.20, dy, 0.16], rot: [Math.PI / 2, 0, 0]});
      }
      for (const sx of [-0.18, 0.18]) {
        b.cyl(0.022, 0.016, 0.08, 0xd89a60, {pos: [sx, 0.04, 0]});
        b.cyl(0.008, 0.008, 0.24, dark, {pos: [sx * 0.4, 0.56, 0], rot: [0, 0, sx * -2.2]});
      }
      b.shadow(0.40);
      break;
    }

    case 'pastel_laptop': {
      b.box(0.42, 0.028, 0.28, c.primary, {pos: [0, 0.018, 0]});
      b.box(0.36, 0.014, 0.16, c.accent, {pos: [0, 0.035, 0.02], outline: false});
      b.box(0.42, 0.28, 0.022, c.primary, {pos: [0, 0.15, -0.15], rot: [-0.22, 0, 0]});
      b.box(0.36, 0.22, 0.026, c.secondary, {pos: [0, 0.15, -0.145], rot: [-0.22, 0, 0], outline: false});
      b.shadow(0.32);
      break;
    }

    case 'retro_camera': {
      b.box(0.32, 0.20, 0.14, c.secondary, {pos: [0, 0.10, 0]});
      b.box(0.325, 0.10, 0.145, c.primary, {pos: [0, 0.09, 0], outline: false});
      b.cyl(0.075, 0.08, 0.09, dark, {pos: [0, 0.10, 0.09], rot: [Math.PI / 2, 0, 0]});
      b.cyl(0.052, 0.052, 0.096, 0x9cd8ee, {pos: [0, 0.10, 0.092], rot: [Math.PI / 2, 0, 0], outline: false});
      b.box(0.07, 0.045, 0.05, c.accent, {pos: [0.09, 0.22, 0]});
      b.shadow(0.24);
      break;
    }

    case 'game_console': {
      b.box(0.42, 0.20, 0.055, c.primary, {pos: [0, 0.12, 0], rot: [-0.22, 0, 0]});
      b.box(0.22, 0.14, 0.06, 0xdcf2fa, {pos: [0, 0.12, 0.005], rot: [-0.22, 0, 0], outline: false});
      b.box(0.065, 0.022, 0.02, c.accent, {pos: [-0.15, 0.12, 0.032], rot: [-0.22, 0, 0], outline: false});
      b.box(0.022, 0.065, 0.02, c.accent, {pos: [-0.15, 0.12, 0.032], rot: [-0.22, 0, 0], outline: false});
      b.sphere(0.022, c.secondary, {pos: [0.15, 0.14, 0.032], outline: false});
      b.sphere(0.022, c.accent, {pos: [0.17, 0.10, 0.032], outline: false});
      b.shadow(0.28);
      break;
    }

    case 'boombox': {
      b.box(0.54, 0.26, 0.18, c.primary, {pos: [0, 0.13, 0]});
      for (const sx of [-0.16, 0.16]) {
        b.cyl(0.09, 0.09, 0.025, c.secondary, {pos: [sx, 0.13, 0.095], rot: [Math.PI / 2, 0, 0]});
        b.cyl(0.04, 0.04, 0.032, c.accent, {pos: [sx, 0.13, 0.096], rot: [Math.PI / 2, 0, 0], outline: false});
      }
      b.box(0.12, 0.09, 0.025, c.accent, {pos: [0, 0.13, 0.095]});
      b.torus(0.16, 0.02, c.secondary, {pos: [0, 0.27, 0], scale: [1.3, 0.5, 1]});
      b.shadow(0.36);
      break;
    }

    case 'walkie_talkie': {
      b.box(0.14, 0.28, 0.08, c.primary, {pos: [0, 0.14, 0]});
      b.box(0.10, 0.08, 0.086, c.secondary, {pos: [0, 0.20, 0], outline: false});
      b.cyl(0.038, 0.038, 0.086, c.accent, {pos: [0, 0.09, 0], rot: [Math.PI / 2, 0, 0], outline: false});
      b.cyl(0.012, 0.014, 0.22, dark, {pos: [-0.04, 0.38, 0]});
      b.shadow(0.18);
      break;
    }

    case 'star_projector': {
      b.cyl(0.15, 0.17, 0.14, c.primary, {pos: [0, 0.07, 0]});
      b.sphere(0.14, c.secondary, {pos: [0, 0.18, 0]});
      b.torus(0.155, 0.018, c.accent, {pos: [0, 0.15, 0], rot: [Math.PI / 2, 0, 0]});
      b.shadow(0.24);
      break;
    }

    case 'claw_machine': {
      b.box(0.52, 0.42, 0.44, c.primary, {pos: [0, 0.21, 0]});
      b.box(0.48, 0.46, 0.40, c.secondary, {pos: [0, 0.65, 0], opacity: 0.72});
      b.box(0.54, 0.14, 0.46, c.primary, {pos: [0, 0.94, 0]});
      b.box(0.34, 0.08, 0.04, c.accent, {pos: [0, 0.94, 0.235]});
      // Plushies inside glass cabinet
      b.sphere(0.08, 0xf6cf68, {pos: [-0.10, 0.50, 0.04]});
      b.sphere(0.08, 0x8cc9a8, {pos: [0.09, 0.50, -0.02]});
      b.sphere(0.075, 0xf2967a, {pos: [0.0, 0.56, 0.02]});
      b.cyl(0.012, 0.012, 0.20, dark, {pos: [0, 0.78, 0]});
      b.shadow(0.42);
      break;
    }

    case 'gumball_machine': {
      b.cyl(0.13, 0.19, 0.34, c.primary, {pos: [0, 0.17, 0]});
      b.sphere(0.18, c.secondary, {pos: [0, 0.48, 0], opacity: 0.76});
      const gums = [c.primary, c.accent, trim, 0x7cb8de, 0xf498b0];
      gums.forEach((col, i) => {
        const a = (i * Math.PI * 2) / 5;
        b.sphere(0.045, col, {pos: [Math.cos(a) * 0.08, 0.44 + (i % 2) * 0.05, Math.sin(a) * 0.08], outline: false});
      });
      b.cyl(0.11, 0.14, 0.06, c.primary, {pos: [0, 0.66, 0]});
      b.sphere(0.036, c.accent, {pos: [0, 0.71, 0]});
      b.shadow(0.26);
      break;
    }

    case 'hourglass': {
      b.cyl(0.13, 0.14, 0.035, c.primary, {pos: [0, 0.02, 0]});
      b.cyl(0.13, 0.14, 0.035, c.primary, {pos: [0, 0.42, 0]});
      b.cone(0.10, 0.19, c.secondary, {pos: [0, 0.12, 0]});
      b.cone(0.10, 0.19, c.secondary, {pos: [0, 0.32, 0], rot: [Math.PI, 0, 0]});
      b.cone(0.08, 0.12, c.accent, {pos: [0, 0.09, 0], outline: false});
      for (const sx of [-0.10, 0.10]) {
        b.cyl(0.012, 0.012, 0.40, c.primary, {pos: [sx, 0.22, 0]});
      }
      b.shadow(0.20);
      break;
    }

    // =========================================================================
    // 7. PESTA, KOSTUM & FANTASI (14)
    // =========================================================================
    case 'gift_box': {
      b.box(0.34, 0.30, 0.34, c.primary, {pos: [0, 0.15, 0]});
      b.box(0.37, 0.07, 0.37, c.primary, {pos: [0, 0.32, 0]});
      b.box(0.075, 0.36, 0.38, c.secondary, {pos: [0, 0.18, 0], outline: false});
      b.box(0.38, 0.36, 0.075, c.secondary, {pos: [0, 0.18, 0], outline: false});
      for (const sx of [-0.07, 0.07]) {
        b.torus(0.06, 0.022, c.secondary, {pos: [sx, 0.40, 0], rot: [0, 0, sx * -4]});
      }
      b.shadow(0.30);
      break;
    }

    case 'party_balloons': {
      const bSpecs: Array<[number, number, number, number]> = [
        [-0.14, 0.92, 0.02, c.primary],
        [0.14, 0.96, -0.02, c.secondary],
        [0, 1.08, 0.04, c.accent],
      ];
      b.cyl(0.09, 0.11, 0.06, c.accent, {pos: [0, 0.03, 0]});
      for (const [bx, by, bz, col] of bSpecs) {
        b.sphere(0.14, col, {pos: [bx, by, bz], scale: [0.92, 1.15, 0.92]});
        b.cyl(0.006, 0.006, by - 0.14, 0xfcf4e4, {
          pos: [bx * 0.5, (by - 0.14) * 0.5 + 0.04, bz * 0.5],
          rot: [bz * 0.3, 0, -bx * 0.25],
          outline: false,
        });
      }
      b.shadow(0.24);
      break;
    }

    case 'party_hat': {
      b.cone(0.15, 0.34, c.primary, {pos: [0, 0.17, 0]});
      b.torus(0.15, 0.024, c.secondary, {pos: [0, 0.02, 0], rot: [Math.PI / 2, 0, 0]});
      b.sphere(0.052, c.accent, {pos: [0, 0.36, 0]});
      b.shadow(0.22);
      break;
    }

    case 'magic_wand': {
      b.cyl(0.018, 0.022, 0.54, c.secondary, {pos: [0, 0.27, 0], rot: [0, 0, -0.15]});
      b.add(buildStarMesh(0.15, 0.068, 0.04), c.primary, {pos: [0.05, 0.58, 0], rot: [0, 0, -0.15]});
      b.sphere(0.038, c.accent, {pos: [0.05, 0.58, 0.035], outline: false});
      b.shadow(0.20);
      break;
    }

    case 'royal_crown': {
      b.cyl(0.18, 0.15, 0.14, c.primary, {pos: [0, 0.07, 0]});
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        b.cone(0.052, 0.12, c.primary, {pos: [Math.cos(a) * 0.15, 0.18, Math.sin(a) * 0.15], seg: 4});
        b.sphere(0.026, i % 2 === 0 ? c.secondary : c.accent, {
          pos: [Math.cos(a) * 0.15, 0.25, Math.sin(a) * 0.15],
        });
      }
      b.shadow(0.24);
      break;
    }

    case 'treasure_chest': {
      b.box(0.56, 0.26, 0.36, c.primary, {pos: [0, 0.13, 0]});
      b.cyl(0.18, 0.18, 0.56, c.primary, {pos: [0, 0.26, 0], rot: [0, 0, Math.PI / 2], scale: [0.72, 1, 1]});
      for (const bx of [-0.18, 0.18]) {
        b.box(0.055, 0.34, 0.38, c.secondary, {pos: [bx, 0.18, 0]});
      }
      b.box(0.09, 0.10, 0.05, c.secondary, {pos: [0, 0.24, 0.19]});
      b.sphere(0.032, c.accent, {pos: [0, 0.24, 0.22], outline: false});
      b.shadow(0.42);
      break;
    }

    case 'wooden_sword': {
      b.box(0.085, 0.54, 0.032, c.primary, {pos: [0, 0.46, 0]});
      b.cone(0.055, 0.14, c.primary, {pos: [0, 0.78, 0], seg: 4});
      b.box(0.28, 0.055, 0.055, c.accent, {pos: [0, 0.19, 0]});
      b.cyl(0.028, 0.028, 0.16, c.secondary, {pos: [0, 0.10, 0]});
      b.sphere(0.042, c.accent, {pos: [0, 0.03, 0]});
      b.shadow(0.22);
      break;
    }

    case 'knight_shield': {
      b.box(0.38, 0.42, 0.055, c.primary, {pos: [0, 0.32, 0]});
      b.cone(0.22, 0.18, c.primary, {pos: [0, 0.08, 0], rot: [Math.PI, Math.PI / 4, 0], scale: [1.1, 1, 0.28], seg: 4});
      b.box(0.075, 0.46, 0.064, c.secondary, {pos: [0, 0.28, 0], outline: false});
      b.box(0.36, 0.075, 0.064, c.secondary, {pos: [0, 0.32, 0], outline: false});
      b.sphere(0.055, c.accent, {pos: [0, 0.32, 0.04]});
      b.shadow(0.28);
      break;
    }

    case 'duck_floatie':
    case 'donut_floatie': {
      b.torus(0.28, 0.105, c.primary, {pos: [0, 0.11, 0], rot: [Math.PI / 2, 0, 0]});
      if (id === 'duck_floatie') {
        b.sphere(0.11, c.primary, {pos: [0.28, 0.24, 0]});
        b.cone(0.048, 0.10, c.secondary, {pos: [0.39, 0.23, 0], rot: [0, 0, -Math.PI / 2]});
        b.cone(0.06, 0.11, c.primary, {pos: [-0.34, 0.18, 0], rot: [0, 0, 0.85]});
      } else {
        b.torus(0.28, 0.085, c.secondary, {pos: [0, 0.09, 0], rot: [Math.PI / 2, 0, 0], outline: false});
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6;
          b.box(0.05, 0.022, 0.022, c.accent, {
            pos: [Math.cos(a) * 0.28, 0.21, Math.sin(a) * 0.28],
            rot: [0, a + 0.5, 0],
            outline: false,
          });
        }
      }
      b.shadow(0.46);
      break;
    }

    case 'vintage_suitcase': {
      b.box(0.54, 0.38, 0.20, c.primary, {pos: [0, 0.19, 0]});
      for (const sx of [-0.16, 0.16]) {
        b.box(0.05, 0.39, 0.22, c.secondary, {pos: [sx, 0.19, 0]});
      }
      b.torus(0.08, 0.02, c.secondary, {pos: [0, 0.40, 0], scale: [1.3, 0.75, 1]});
      b.box(0.10, 0.07, 0.02, c.accent, {pos: [0.06, 0.24, 0.105], rot: [0, 0, 0.2], outline: false});
      b.shadow(0.38);
      break;
    }

    case 'rain_umbrella': {
      b.cyl(0.016, 0.016, 0.72, c.accent, {pos: [0, 0.36, 0]});
      b.torus(0.055, 0.018, c.accent, {pos: [0.05, 0.04, 0], rot: [0, 0, Math.PI]});
      b.sphere(0.44, c.primary, {pos: [0, 0.62, 0], scale: [1, 0.52, 1]});
      b.torus(0.43, 0.02, c.secondary, {pos: [0, 0.56, 0], rot: [Math.PI / 2, 0, 0]});
      b.shadow(0.44);
      break;
    }

    case 'pet_bed': {
      b.torus(0.32, 0.10, c.primary, {pos: [0, 0.10, 0], rot: [Math.PI / 2, 0, 0], scale: [1.15, 0.92, 1]});
      b.cyl(0.28, 0.28, 0.08, c.secondary, {pos: [0, 0.05, 0], scale: [1.15, 1, 0.92]});
      b.sphere(0.06, c.accent, {pos: [0.18, 0.12, 0.10]});
      b.shadow(0.46);
      break;
    }

    case 'pet_bowl': {
      b.cyl(0.15, 0.18, 0.10, c.primary, {pos: [0, 0.05, 0]});
      b.cyl(0.135, 0.135, 0.03, c.secondary, {pos: [0, 0.095, 0], outline: false});
      b.sphere(0.032, c.accent, {pos: [0, 0.05, 0.175], outline: false});
      b.shadow(0.24);
      break;
    }
  }
}

/**
 * Builds any of the 122 composite multi-part stylized storybook 3D stage props & toys
 * (bottom-center grounded at y = 0), synced automatically to Flat 2D / Soft 3D mode,
 * warm colored-pencil outlines, and live 2D background plate color harmony.
 */
export function buildStageProp(
  propId: StagePropId,
  sharedUniforms?: StagePropRenderUniforms,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `prop_${propId}`;
  group.userData.stagePropId = propId;

  const def = getStagePropDef(propId);
  if (!def) return group;

  const uniforms = sharedUniforms ?? createDefaultStagePropUniforms();
  const builder = createBuilderApi(group, uniforms, def.colors.ink ?? DEFAULT_PROP_INK);
  buildPropGeometry(propId, builder, def);

  if (def.scale && def.scale !== 1) {
    group.scale.setScalar(def.scale);
  }
  if (def.rotY) {
    group.rotation.y = def.rotY;
  }

  return group;
}

/**
 * Applies or clears a soft pastel tint across all storybook shader meshes of a built stage prop.
 */
export function applyStagePropTint(group: THREE.Object3D, tintHex: string | null): void {
  const hasTint = Boolean(tintHex);
  const tintColor = hasTint ? new THREE.Color(tintHex!) : null;
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || obj.userData.isPropOutline) return;
    const mat = mesh.material as THREE.ShaderMaterial;
    if (mat?.uniforms?.uTintColor && mat?.uniforms?.uTintStrength) {
      if (tintColor) {
        mat.uniforms.uTintColor.value.copy(tintColor);
        mat.uniforms.uTintStrength.value = 0.72;
      } else {
        mat.uniforms.uTintColor.value.setHex(0xffffff);
        mat.uniforms.uTintStrength.value = 0.0;
      }
    }
  });
}

