import { fitNaokiDance, clearNaokiArms } from "./naoki_dance.js?v=5";
import { attachNaokiActing, poseMeshyArms, softenRaisedWrists, alignNaokiFeet, fitSleeveCaps } from "./naoki_meshy.js?v=original7";
import { installNaokiHands, contactPose } from "./naoki_hands.js?v=7";
import { FINGER_NAMES, fingerCurlDegrees, fingerPreset, pawPointAmount, resolveFingerState, samplePawTrack } from "./finger_rig.js?v=3";
import { FINGER_INK } from "./finger_ink.js";
import { fitHaloPaw, markPawCreases, pawCreases } from "./halo_paw.js?v=5";
import { flatNaokiExpression, naokiPerformance } from "./naoki_face.js";
import { evaluateNaokiJahilPerformance } from "./naoki_jahil.js";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { emotionalMouth, popoExpression } from "./popo_expression.js";
import { createPopoFaceRig } from "./popo_face_rig.js";
import { drawBlueyMouth2D } from "./bluey_mouth_canvas.js";
import {
  SHOT05_BINGO_SCENE,
  evaluateShot05Bingo,
  mapBgPixelToThreeWorld,
} from "./three_2d_director.js";

const OPEN_MOUTH_MORPH_KEYS = new Set([
  "Jaw Mid",
  "Jaw Open",
  "Mouth A",
  "Mouth I",
  "Mouth U",
  "Mouth E",
  "Mouth O",
  "Mouth FV",
  "Mouth SZ",
  "Mouth L",
  "Mouth TD",
  "Grin",
  "Laugh",
  "Quiver",
  "Snarl",
]);

/**
 * Pure math helper: clamps additive open-mouth morph weights so blended presets
 * never over-stack vertical jaw/dip displacements beyond ~1.12x on glTF meshes.
 */
export function normalizeMouthMorphWeights(weights, maxOpenSum = 1.02) {
  const out = {};
  let openSum = 0;
  for (const [k, raw] of Object.entries(weights || {})) {
    const v = Math.max(0, Number(raw) || 0);
    out[k] = v;
    if (OPEN_MOUTH_MORPH_KEYS.has(k)) openSum += v;
  }
  if (openSum > maxOpenSum && maxOpenSum > 0) {
    const scale = maxOpenSum / openSum;
    for (const k of OPEN_MOUTH_MORPH_KEYS) {
      if (out[k] !== undefined) out[k] *= scale;
    }
  }
  return out;
}

/**
 * Pure math helper: linearly sample [frame, x, y] gaze keyframes.
 */
export function sampleEyeLookAtFrame(keys, frame) {
  if (!Array.isArray(keys) || keys.length === 0) return { x: 0, y: 0 };
  if (frame <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
  const last = keys[keys.length - 1];
  if (frame >= last[0]) return { x: last[1], y: last[2] };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame >= a[0] && frame <= b[0]) {
      const span = Math.max(1e-5, b[0] - a[0]);
      const t = (frame - a[0]) / span;
      return {
        x: a[1] + (b[1] - a[1]) * t,
        y: a[2] + (b[2] - a[2]) * t,
      };
    }
  }
  return { x: 0, y: 0 };
}

/**
 * Pure math helper: linearly sample [frame, value] scalar keyframes.
 */
export function sampleScalarAtFrame(keys, frame, fallback = 0) {
  if (!Array.isArray(keys) || keys.length === 0) return fallback;
  if (frame <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (frame >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame >= a[0] && frame <= b[0]) {
      const span = Math.max(1e-5, b[0] - a[0]);
      const t = (frame - a[0]) / span;
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return fallback;
}

/**
 * Pure math helper: compute 2D cel oval contact shadow placement from Hips bone offset.
 */
export function computeCelShadowTransform(hipsX, hipsLiftY) {
  const s = Math.max(0.65, 1.0 - Math.max(0.0, hipsLiftY) * 0.65);
  return {
    x: hipsX,
    scaleX: 0.58 * s,
    scaleZ: 0.78 * s,
  };
}

/**
 * Pure math helper: compute Three.js camera FOV and Z distance for a given focal length (baseline 85mm -> 13.6 deg @ 16.66m).
 */
export function computeTelephotoCamera(lensMm = 85) {
  const safeLens = Math.max(24, Math.min(300, Number(lensMm) || 85));
  const ratio = safeLens / 85.0;
  const baseHalfRad = ((13.6 * Math.PI) / 180) * 0.5;
  const fovDeg = ((2 * Math.atan(Math.tan(baseHalfRad) / ratio)) * 180) / Math.PI;
  const dist = 16.66 * ratio;
  const camY = 1.44 + 0.12 * ratio;
  const far = Math.max(60.0, dist * 3.0);
  return { lensMm: safeLens, fovDeg, dist, camY, far };
}

/**
 * Pure math helper: quantize continuous playback time (seconds) to stepped cartoon cadence (e.g. 12 fps on twos).
 */
export function quantizeSteppedTime(seconds, steppedFps = 0) {
  const t = Math.max(0, Number(seconds) || 0);
  const fps = Number(steppedFps) || 0;
  if (fps <= 0) return t;
  return Math.floor(t * fps + 1e-6) / fps;
}

/**
 * Pure math helper: compute cover-fit UV crop (uMin, vMin, uSpan, vSpan) so an illustrated
 * background fills any canvas aspect ratio cleanly without stretching.
 */
export function computeCoverBgCrop(canvasAspect, texAspect) {
  const ca = Number(canvasAspect);
  const ta = Number(texAspect);
  if (!Number.isFinite(ca) || !Number.isFinite(ta) || ca <= 0 || ta <= 0) {
    return { uMin: 0, vMin: 0, uSpan: 1, vSpan: 1 };
  }
  if (ta > ca) {
    const uSpan = Math.max(0.05, Math.min(1, ca / ta));
    return { uMin: (1 - uSpan) * 0.5, vMin: 0, uSpan, vSpan: 1 };
  }
  const vSpan = Math.max(0.05, Math.min(1, ta / ca));
  return { uMin: 0, vMin: (1 - vSpan) * 0.5, uSpan: 1, vSpan };
}

// Per-mesh Object IDs for Screen-Space 2D Outline Pass (0.0 = background/lineless)
const MESH_OUTLINE_IDS = {
  Eye: 0.1,
  "Eye.001": 0.1,
  Eyes: 0.1,
  Body: 0.2,
  EyeLids: 0.2, // shares ID with Body (0.2) -> zero forehead box, draws border against Eye/Eyes (0.1)!
  EyeBrow: 0.3, // optional warm outline in NPR v2
  Arm: 0.4,
  Leg: 0.6,
  Ear: 0.8,
  Cube: 1.0, // Tail
};

function resolveBaseMeshName(obj) {
  const raw = obj.name || "";
  if (raw === "Eye001" || raw === "Eye.001" || raw === "Eye_001") return "Eye.001";
  // Handle GLTF multi-primitive splits like Body_1 / Arm_1
  const stripped = raw.replace(/_\d+$/, "");
  if (stripped === "Eye001" || stripped === "Eye.001") return "Eye.001";
  return stripped;
}

const HALO_BONE_ALIASES = {
  "Spine.002": "Chest",
  "shoulder.L": "Shoulder.L",
  "forearm.L": "Forearm.L",
  "shoulder.R": "Shoulder.R",
  "forearm.R": "Forearm.R",
  "thigh.L": "Thigh.L",
  "shin.L": "Shin.L",
  "thigh.R": "Thigh.R",
  "shin.R": "Shin.R",
  Tail: "Tail.01",
  "Tail.001": "Tail.02",
  "Tail.002": "Tail.03",
  "Tail.003": "Tail.04",
};

/**
 * Pure helper: map a Bingo procedural bone name + rotation to Halo Cat bone name + rotation.
 */
export function mapBingoBoneToHalo(boneName, rotDeg) {
  const target = HALO_BONE_ALIASES[boneName] || boneName;
  if (boneName === "UpperArm.L") {
    return { name: target, rotDeg: [rotDeg[0], rotDeg[1], rotDeg[2] + 78] };
  }
  if (boneName === "UpperArm.R") {
    return { name: target, rotDeg: [rotDeg[0], rotDeg[1], rotDeg[2] - 78] };
  }
  return { name: target, rotDeg };
}

/**
 * Pure helper: compute Halo Cat staged eyelid shape key weights (Squint, Lid, Blink)
 * matching Popo_Bluey_Expressive.blend's Blender drivers.
 */
export function computeHaloEyelidWeights(blinkValue, smileValue = 0) {
  const v = Math.max(0, Math.min(1, Number(blinkValue) || 0));
  const keep = 1.0 - Math.max(0, Math.min(1, Number(smileValue) || 0));
  const squint = Math.max(0, Math.min(1, Math.min(v / 0.52, (0.86 - v) / 0.34))) * keep;
  const lid = Math.max(0, Math.min(1, Math.min((v - 0.52) / 0.34, (1.0 - v) / 0.14))) * keep;
  const blink = Math.max(0, Math.min(1, (v - 0.86) / 0.14)) * keep;
  return { squint, lid, blink };
}

/**
 * Pure helper: compute sRGB eyelid palette (fur cover, crease ink, happy closed smile lid & arc)
 * from a character's sampled head-fur sRGB color so light, colored, calico, and dark cats all read cleanly.
 */
export function computeHaloEyelidPalette(furRgb = [0.996, 0.953, 0.894]) {
  const r = Math.max(0, Math.min(1, Number(furRgb?.[0] ?? 0.996)));
  const g = Math.max(0, Math.min(1, Number(furRgb?.[1] ?? 0.953)));
  const b = Math.max(0, Math.min(1, Number(furRgb?.[2] ?? 0.894)));
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luma < 0.30) {
    return {
      fur: [r, g, b],
      ink: [0.045, 0.040, 0.042],
      smileLid: [Math.min(1, r * 1.18 + 0.02), Math.min(1, g * 1.16 + 0.02), Math.min(1, b * 1.15 + 0.02)],
      smileLine: [0.045, 0.040, 0.042],
    };
  }
  return {
    fur: [r, g, b],
    ink: [0.123, 0.090, 0.071],
    smileLid: [
      Math.min(1, r * 0.92 + 0.064),
      Math.min(1, g * 0.84 + 0.045),
      Math.min(1, b * 0.78 + 0.032),
    ],
    smileLine: [0.184, 0.106, 0.086],
  };
}

/**
 * Pure helper: classify Halo Cat mesh names (including GLTF multi-primitive splits like MataL_1)
 * for 2D unlit rendering & screen-space outline IDs.
 */
export function resolveHaloMeshRole(name = "", parentName = "") {
  for (const raw of [name, parentName]) {
    const n = String(raw || "");
    if (!n) continue;
    if (/perekat|karet|kelopak|alis|hidung|mulut|senyum|bintik|lash|blush|jari/i.test(n)) {
      return { role: "overlay", outlineId: 0.0 };
    }
    // Tudung hoodie Naoki: bagian berkontur sendiri agar tepinya bergaris tegas di punggung
    if (/tudung/i.test(n)) return { role: "part", outlineId: 0.65 };
    if (/^(SM_)?Lengan/i.test(n) || /^Lipatan bahu/i.test(n)) return { role: "part", outlineId: 0.45 };
    if (/tangan/i.test(n)) return { role: "part", outlineId: 0.54 };
    if (/^(SM_)?Kaki/i.test(n) || /kaki/i.test(n)) return { role: "part", outlineId: 0.65 };
    if (/^(SM_)?Telinga/i.test(n)) return { role: "part", outlineId: 0.82 };
    if (/^(SM_)?Ekor/i.test(n)) return { role: "tail", outlineId: 1.0 };
    if (/rambut|jambul/i.test(n)) return { role: "part", outlineId: 0.90 };
    if (/popok|pinggang/i.test(n)) return { role: "part", outlineId: 0.76 };
    if (/^(SM_)?(Kepala|Pipi)/i.test(n) || /kepala/i.test(n)) return { role: "part", outlineId: 0.3 };
    if (/^(SM_)?Torso/i.test(n) || /jaket|leher/i.test(n)) return { role: "part", outlineId: 0.2 };
    if (/^(SM_)?Mata/i.test(n)) return { role: "eye", outlineId: 0.1 };
  }
  return { role: "overlay", outlineId: 0.0 };
}

const COMPOSITE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const COMPOSITE_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D tBeauty;
  uniform sampler2D tMask;
  uniform sampler2D tDepth;
  uniform sampler2D tBgTex;
  uniform int uBgMode;          // 0 = Bluey Sky Gradient, 1 = Image Texture
  uniform vec4 uBgCrop;         // (uMin, vMin, uSpan, vSpan) for multi-cut camera zoom/pan
  uniform int uDoorOcclusion;   // 1 = replay foreground door-leaf pixels over character (Shot 05)
  uniform int uHaloInnerLines;  // 1 = Halo seams + chin shadow, 2 = flat human ink, 3 = Halo seams + Naoki finger ink
  uniform vec2 uResolution;
  uniform float uOutlinePx;
  uniform float uNear;
  uniform float uFar;

  varying vec2 vUv;

  bool isCenterHand(float id) { return id >= 0.40 && id <= 0.56; }

  float linearizeDepth(float d) {
    float z = d * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
  }

  vec3 blueySkyGradient(float y) {
    // 5-stop sRGB palette matching media_1797228310974_27df4e65.jpg
    vec3 c0 = vec3(0.737, 0.925, 0.914); // #BCECE9 bottom
    vec3 c1 = vec3(0.804, 0.969, 0.949); // #CDF7F2 floor glow @ 0.24
    vec3 c2 = vec3(0.604, 0.859, 0.976); // #9ADBF9 mid @ 0.45
    vec3 c3 = vec3(0.482, 0.761, 0.980); // #7BC2FA sky @ 0.75
    vec3 c4 = vec3(0.439, 0.729, 0.980); // #70BAFA top @ 1.00

    if (y < 0.24) return mix(c0, c1, smoothstep(0.0, 0.24, y));
    if (y < 0.45) return mix(c1, c2, smoothstep(0.24, 0.45, y));
    if (y < 0.75) return mix(c2, c3, smoothstep(0.45, 0.75, y));
    return mix(c3, c4, smoothstep(0.75, 1.0, y));
  }

  void main() {
    vec4 beauty = texture2D(tBeauty, vUv);
    vec4 centerMask = texture2D(tMask, vUv);
    float cDepth = linearizeDepth(texture2D(tDepth, vUv).r);

    // Background layer (supports multi-cut UV crop & zoom)
    vec2 bgUv = uBgCrop.xy + vUv * uBgCrop.zw;
    vec3 bgCol = (uBgMode == 1)
      ? texture2D(tBgTex, bgUv).rgb
      : blueySkyGradient(vUv.y);

    // Composite premultiplied beauty (character + 2D cel shadow) over background
    vec3 col = bgCol * (1.0 - beauty.a) + beauty.rgb;

    // Subtle warm environmental bounce on illustrated room/garden sets (bottom-up harmony)
    if (uBgMode == 1 && centerMask.a > 0.05 && uHaloInnerLines != 2) {
      float floorBounce = smoothstep(0.55, 0.12, vUv.y) * 0.045;
      col = mix(col, col * vec3(1.04, 1.01, 0.94) + vec3(0.03, 0.02, 0.005), floorBounce);
    }

    // Subtle 2D flat chin cel-shadow cast by Head (0.30) onto upper Torso (0.20) for Halo white-fur readability
    bool haloSeams = (uHaloInnerLines == 1 || uHaloInnerLines == 3);
    if (haloSeams && abs(centerMask.a - 0.20) < 0.04) {
      vec2 texel = 1.0 / uResolution;
      vec4 above1 = texture2D(tMask, vUv + vec2(0.0, 7.0 * texel.y));
      vec4 above2 = texture2D(tMask, vUv + vec2(0.0, 13.0 * texel.y));
      if (abs(above1.a - 0.30) < 0.04 || abs(above2.a - 0.30) < 0.04) {
        col *= vec3(0.955, 0.935, 0.915);
      }
    }

    if (uOutlinePx > 0.05) {
      vec2 texel = 1.0 / uResolution;
      float minOuterDist = 999.0;
      float outerLimit = uOutlinePx;
      vec3 outerCol = vec3(0.54, 0.25, 0.09);
      int outerHits = 0;
      // r10 Naoki: garis muka + kuping (id kepala 0.30) lebih tebal/tegas
      // ala gambar 2D referensi, tanpa menebalkan outline badan.
      float headPx = (uHaloInnerLines == 2) ? uOutlinePx * 1.9 : uOutlinePx;

      float bestInnerEdge = 0.0;
      vec3 innerCol = vec3(0.54, 0.25, 0.09);
      int innerHits = 0;

      // 16 angles x 3 radial rings for silky-smooth anti-aliased 2D vector ink
      const int TAPS = 16;
      for (int i = 0; i < TAPS; i++) {
        float ang = float(i) * (6.2831853 / float(TAPS));
        vec2 dir = vec2(cos(ang), sin(ang));

        for (int rStep = 1; rStep <= 3; rStep++) {
          float frac = float(rStep) / 3.0;
          float rad = headPx * frac;
          vec2 suv = vUv + dir * rad * texel;
          vec4 nMask = texture2D(tMask, suv);

          if (nMask.a > 0.05) {
            // Case 1: Outer character silhouette (ignore Eye/Eyes 0.10 so outer silhouette stays Body/Face)
            if (centerMask.a < 0.05 && beauty.a < 0.96 && nMask.a > 0.15) {
              float lim = (abs(nMask.a - 0.30) < 0.04) ? headPx : uOutlinePx;
              if (rad <= lim + 0.55) {
                outerHits++;
                if (rad < minOuterDist) {
                  minOuterDist = rad;
                  outerLimit = lim;
                  outerCol = nMask.rgb;
                }
              }
            } else if (centerMask.a > 0.05) {
              // Case 2: Inner part overlap (e.g. Arm over Body, Chin over Torso, Poni over Head, Jacket over Diaper, or EyeLids over Eye!)
              float idDiff = abs(nMask.a - centerMask.a);
              float nDepth = linearizeDepth(texture2D(tDepth, suv).r);
              float depthGap = cDepth - nDepth;
              // Halo paw self-overlap (curled fingers / thumb over knuckles): ink only on real depth steps
              if (haloSeams && idDiff <= 0.08 && centerMask.a > 0.52 && centerMask.a < 0.57
                  && nMask.a > 0.52 && nMask.a < 0.57 && depthGap > 0.012) {
                float limP = uOutlinePx * ${FINGER_INK.haloLim.toFixed(4)};
                if (rad <= limP + 0.35) {
                  innerHits++;
                  float wP = smoothstep(0.012, 0.04, depthGap) * smoothstep(limP + 0.45, limP * 0.18, rad) * ${FINGER_INK.haloStrength.toFixed(4)};
                  if (wP > bestInnerEdge) { bestInnerEdge = wP; innerCol = mix(col, nMask.rgb, ${FINGER_INK.inkMix.toFixed(4)}); }
                }
                continue;
              }
              // Naoki: thin ink between separate finger meshes (distinct hand sub-ids)
              if ((uHaloInnerLines == 2 || uHaloInnerLines == 3) && centerMask.a > 0.49 && centerMask.a < 0.57
                  && nMask.a > 0.49 && nMask.a < 0.57 && idDiff > 0.006 && depthGap >= 0.0) {
                float limF = uOutlinePx * ${FINGER_INK.naokiLim.toFixed(4)};
                if (rad < limF + 0.01) {
                  innerHits++;
                  bestInnerEdge = max(bestInnerEdge, smoothstep(0.0, 0.65, limF + 0.3 - rad) * ${FINGER_INK.naokiStrength.toFixed(4)});
                  innerCol = mix(col, nMask.rgb, ${FINGER_INK.inkMix.toFixed(4)});
                }
                continue;
              }
              bool isSelfJacketEdge = (haloSeams && idDiff <= 0.08 && abs(centerMask.a - 0.20) < 0.04 && abs(nMask.a - 0.20) < 0.04 && depthGap > 0.13);
              if (idDiff > 0.08 || isSelfJacketEdge) {
                if (uHaloInnerLines == 2) {
                  // Naoki uses one solid ink at garment boundaries, no tint or cel shadow.
                  float lim = (abs(centerMask.a - 0.30) < 0.04 || abs(nMask.a - 0.30) < 0.04)
                    ? headPx : uOutlinePx;
                  if (depthGap >= 0.0 && rad < lim + 0.01 && !(isCenterHand(centerMask.a) && isCenterHand(nMask.a))) {
                    innerHits++;
                    bestInnerEdge = max(bestInnerEdge, smoothstep(0.0, 0.65, lim + 0.3 - rad));
                    innerCol = nMask.rgb;
                  }
                  continue;
                }
                bool isEyeLidEdge = (centerMask.a < 0.14 && abs(nMask.a - 0.2) < 0.04);
                bool isHaloPartSeam = (haloSeams && centerMask.a > 0.15 && nMask.a > 0.15);
                bool isCenterArm = (centerMask.a >= 0.40 && centerMask.a <= 0.56);
                bool isNeighborArm = (nMask.a >= 0.40 && nMask.a <= 0.56);
                if (!isSelfJacketEdge && isHaloPartSeam && isCenterArm && isNeighborArm) {
                  // Never draw a seam inside the arm across the shoulder-to-forearm mask gradient
                  continue;
                }
                bool isHaloChinSeam = (isHaloPartSeam && abs(centerMask.a - 0.20) < 0.04 && abs(nMask.a - 0.30) < 0.04);
                bool isHaloArmOnTorso = (isHaloPartSeam && abs(centerMask.a - 0.20) < 0.04 && isNeighborArm);
                bool isHaloTorsoOnArm = (isHaloPartSeam && isCenterArm && abs(nMask.a - 0.20) < 0.04);
                bool isHaloLegOnTorso = (isHaloPartSeam && abs(centerMask.a - 0.20) < 0.04 && abs(nMask.a - 0.65) < 0.05);
                bool isHaloEarOnHead = (isHaloPartSeam && abs(centerMask.a - 0.30) < 0.04 && abs(nMask.a - 0.82) < 0.05);
                bool isHaloHairOnHead = (isHaloPartSeam && abs(centerMask.a - 0.30) < 0.04 && abs(nMask.a - 0.90) < 0.04);
                bool isHaloJacketOnDiaper = (isHaloPartSeam && abs(centerMask.a - 0.76) < 0.04 && abs(nMask.a - 0.20) < 0.04);
                bool isHaloDiaperOnLeg = (isHaloPartSeam && abs(centerMask.a - 0.65) < 0.05 && abs(nMask.a - 0.76) < 0.04);
                if (isHaloEarOnHead) {
                  // Keep ears seamlessly joined to top of head (like Bluey/Popo illustration)
                  continue;
                }
                // Bind-pose shoulder-to-elbow gradient encoded in arm mask alpha [0.42..0.54]:
                // 0.42 = upper shoulder dome/socket -> seamlessly fused into torso (no detached joint cut!),
                // tapering smoothly below the armpit to full crisp separation at elbow/forearm/hand (0.54).
                float armSeamFade = 1.0;
                if (isHaloArmOnTorso || isHaloTorsoOnArm) {
                  float armId = isHaloArmOnTorso ? nMask.a : centerMask.a;
                  armSeamFade = clamp((armId - 0.425) / 0.115, 0.0, 1.0);
                  if (armSeamFade <= 0.01) {
                    continue;
                  }
                }
                float minGap = isSelfJacketEdge ? 0.13 : (isEyeLidEdge ? 0.010 : (isHaloPartSeam ? 0.008 : 0.075));
                float maxGap = isSelfJacketEdge ? 0.22 : (isEyeLidEdge ? 0.040 : (isHaloPartSeam ? 0.045 : 0.15));
                // Allow flush front-view arms/legs/chin/poni/jacket-diaper seams to get a crisp 2D separation line
                bool forceFlush = (isHaloArmOnTorso || isHaloLegOnTorso || isHaloChinSeam || isHaloHairOnHead || isHaloJacketOnDiaper || isHaloDiaperOnLeg);
                float effGap = forceFlush ? max(depthGap, 0.032) : depthGap;
                float hairThin = isHaloHairOnHead ? 0.76 : 1.0;
                float effRadLimit = isHaloPartSeam ? (uOutlinePx * 0.72 * hairThin * mix(0.40, 1.0, armSeamFade)) : uOutlinePx;
                if (effGap > minGap && rad <= effRadLimit + 0.35) {
                  innerHits++;
                  float distFade = smoothstep(effRadLimit + 0.45, effRadLimit * 0.30, rad);
                  float w = smoothstep(minGap, maxGap, effGap) * distFade * (isHaloPartSeam ? (isHaloHairOnHead ? 0.78 : 0.88) : 1.0) * armSeamFade;
                  if (w > bestInnerEdge) {
                    bestInnerEdge = w;
                    innerCol = isEyeLidEdge ? vec3(0.243, 0.114, 0.055) : nMask.rgb;
                  }
                }
              }
            }
          }
        }
      }

      if (outerHits >= 2 && minOuterDist < 900.0) {
        float aa = smoothstep(outerLimit + 0.55, max(0.0, outerLimit - 0.55), minOuterDist);
        col = mix(col, outerCol, clamp(aa, 0.0, 1.0));
      } else if (innerHits >= 3 && bestInnerEdge > 0.02) {
        col = mix(col, innerCol, clamp(bestInnerEdge, 0.0, 1.0));
      }
    }

    // Foreground wooden door-leaf occlusion mask for Shot 05 doorway (1920x1080 space)
    if (uDoorOcclusion == 1 && uBgMode == 1) {
      float bgPx = bgUv.x * 1920.0;
      float bgPy = (1.0 - bgUv.y) * 1080.0;
      float doorLeftEdge = (bgPy > 760.0) ? (1598.0 + (bgPy - 760.0) * 0.50) : 1602.0;
      if (bgPx > doorLeftEdge && bgPy < 860.0) {
        col = bgCol;
      }
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

function createPastelFurMaterial(baseMap) {
  const mat = new THREE.MeshBasicMaterial({
    map: baseMap,
    side: THREE.FrontSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      /* glsl */ `
      #include <map_fragment>
      // Official 2D Bluey palette calibration:
      // Warm caramel-orange head (#E0752D), fresh golden-peach torso (#F9A860),
      // clean ivory cream belly/snout (#FFF7DC), and rich dark chocolate nose (no grey wash!)
      vec3 srgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
      float luma = dot(srgb, vec3(0.2126, 0.7152, 0.0722));
      float isDark = 1.0 - smoothstep(0.18, 0.34, luma);
      float isOrange = smoothstep(0.08, 0.28, srgb.r - srgb.b) * (1.0 - isDark);

      // Boost warm golden vibrancy on orange/peach fur while keeping cream clean
      vec3 boosted = mix(vec3(luma), srgb, 1.13);
      boosted *= mix(vec3(1.0), vec3(1.02, 1.03, 0.91), isOrange);
      boosted = pow(clamp(boosted, 0.0, 1.0), vec3(0.98));

      // Keep dark nose & mouth slit rich dark chocolate-black (never washed out grey)
      vec3 richDark = srgb * vec3(0.74, 0.68, 0.64);
      diffuseColor.rgb = clamp(mix(boosted, richDark, isDark), 0.0, 1.0);
      `,
    );
  };
  return mat;
}

function createEyebrowMaterial(baseMap) {
  const mat = new THREE.MeshBasicMaterial({
    map: baseMap,
    side: THREE.FrontSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        varying vec3 vBrowViewNormal;
        varying vec3 vBrowViewDir;
        `,
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `
        #include <project_vertex>
        #if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
          vBrowViewNormal = normalize( transformedNormal );
        #else
          vBrowViewNormal = normalize( normalMatrix * normal );
        #endif
        vBrowViewDir = normalize( -mvPosition.xyz );
        `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        varying vec3 vBrowViewNormal;
        varying vec3 vBrowViewDir;
        `,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        #include <map_fragment>
        vec3 srgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
        // Soft warm cream-tan outer edge so eyebrows stay visible even against white clouds!
        float facing = 1.0 - abs(dot(normalize(vBrowViewNormal), normalize(vBrowViewDir)));
        float softRim = smoothstep(0.56, 0.78, facing) * 0.58;
        vec3 warmCreamEdge = vec3(0.80, 0.71, 0.50);
        diffuseColor.rgb = mix(srgb * vec3(1.01, 1.00, 0.96), warmCreamEdge, softRim);
        `,
      );
  };
  return mat;
}

function createEyeMaterial(eyeMap, eyeLookUniform, drawRim = true) {
  if (eyeMap) {
    // Strip any baked Frame-1 KHR_texture_transform offset from GLB so uEyeLook is centered at (0,0)!
    eyeMap.offset.set(0, 0);
    eyeMap.repeat.set(1, 1);
    eyeMap.rotation = 0;
    eyeMap.wrapS = THREE.ClampToEdgeWrapping;
    eyeMap.wrapT = THREE.ClampToEdgeWrapping;
    eyeMap.needsUpdate = true;
  }
  const mat = new THREE.MeshBasicMaterial({
    map: eyeMap,
    side: THREE.FrontSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uEyeLook = eyeLookUniform;
    shader.uniforms.uDrawRim = { value: drawRim ? 1.0 : 0.0 };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        varying vec3 vEyeViewNormal;
        varying vec3 vEyeViewDir;
        `,
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `
        #include <project_vertex>
        #if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
          vEyeViewNormal = normalize( transformedNormal );
        #else
          vEyeViewNormal = normalize( normalMatrix * normal );
        #endif
        vEyeViewDir = normalize( -mvPosition.xyz );
        `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        uniform vec2 uEyeLook;
        uniform float uDrawRim;
        varying vec3 vEyeViewNormal;
        varying vec3 vEyeViewDir;
        `,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        #ifdef USE_MAP
          vec2 safeLook = clamp(uEyeLook, vec2(-0.055, -0.042), vec2(0.055, 0.042));
          vec2 gazeUv = clamp(vMapUv + vec2(-safeLook.x, safeLook.y), vec2(0.002), vec2(0.998));
          vec4 sampledDiffuseColor = texture2D( map, gazeUv );
          vec3 eyeSrgb = pow(max(sampledDiffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
          // Crisp dark Bluey 2D eye outline ring (#281208) when drawRim is enabled
          float facing = 1.0 - abs(dot(normalize(vEyeViewNormal), normalize(vEyeViewDir)));
          float rim = smoothstep(0.55, 0.63, facing) * uDrawRim;
          vec3 inkCol = vec3(0.157, 0.071, 0.031); // #281208
          diffuseColor.rgb *= mix(eyeSrgb, inkCol, rim);
        #endif
        `,
      );
  };
  return mat;
}

export function createHaloExpressiveEyeMaterial(
  eyeMap,
  eyeLookUniform,
  smileLidUniform,
  blinkCoverUniform,
  topCloseUniform,
  botCloseUniform,
  squintUniform,
  furRgb = [0.996, 0.953, 0.894],
  extraUniforms = {},
) {
  if (eyeMap) {
    eyeMap.offset.set(0, 0);
    eyeMap.repeat.set(1, 1);
    eyeMap.rotation = 0;
    eyeMap.wrapS = THREE.ClampToEdgeWrapping;
    eyeMap.wrapT = THREE.ClampToEdgeWrapping;
    eyeMap.needsUpdate = true;
  }
  const pal = computeHaloEyelidPalette(furRgb);
  const mat = new THREE.MeshBasicMaterial({
    map: eyeMap,
    side: THREE.FrontSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uEyeLook = eyeLookUniform;
    shader.uniforms.uSmileLid = smileLidUniform;
    shader.uniforms.uBlinkCover = blinkCoverUniform;
    shader.uniforms.uTopClose = topCloseUniform;
    shader.uniforms.uBotClose = botCloseUniform;
    shader.uniforms.uSquint = squintUniform;
    shader.uniforms.uPupilScale = extraUniforms.pupilScaleUniform || { value: 1.0 };
    shader.uniforms.uSparkle = extraUniforms.eyeSparkleUniform || { value: 0.0 };
    shader.uniforms.uWatery = extraUniforms.wateryUniform || { value: 0.0 };
    shader.uniforms.uLidTilt = extraUniforms.lidTiltUniform || { value: 0.0 };
    shader.uniforms.uHeadFurCol = { value: new THREE.Vector3(...pal.fur) };
    shader.uniforms.uLidInkCol = { value: new THREE.Vector3(...pal.ink) };
    shader.uniforms.uSmileLidCol = { value: new THREE.Vector3(...pal.smileLid) };
    shader.uniforms.uSmileLineCol = { value: new THREE.Vector3(...pal.smileLine) };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        #ifndef USE_UV1
          attribute vec2 uv1;
        #endif
        varying vec2 vSenyumUv;
        `,
      )
      .replace(
        "#include <uv_vertex>",
        /* glsl */ `
        #include <uv_vertex>
        vSenyumUv = uv1;
        `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        uniform vec2 uEyeLook;
        uniform float uSmileLid;
        uniform float uBlinkCover;
        uniform float uTopClose;
        uniform float uBotClose;
        uniform float uSquint;
        uniform float uPupilScale;
        uniform float uSparkle;
        uniform float uWatery;
        uniform float uLidTilt;
        uniform vec3 uHeadFurCol;
        uniform vec3 uLidInkCol;
        uniform vec3 uSmileLidCol;
        uniform vec3 uSmileLineCol;
        varying vec2 vSenyumUv;
        `,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        #ifdef USE_MAP
          vec2 safeLook = clamp(uEyeLook, vec2(-0.08, -0.06), vec2(0.08, 0.06));
          float pScale = clamp(uPupilScale, 0.50, 1.85);
          vec2 pCenter = vec2(0.546, 0.477);
          vec2 gazeUv = clamp(pCenter + (vMapUv - pCenter) / pScale + vec2(safeLook.x, -safeLook.y), vec2(0.002), vec2(0.998));
          vec3 eyeSrgb = pow(max(texture2D(map, gazeUv).rgb, vec3(0.0)), vec3(1.0 / 2.2));
          vec2 eyeNorm = vec2((vSenyumUv.x + 0.043) / 0.235, 1.0 - vSenyumUv.y);
          if (uSparkle > 0.02) {
            float isDarkPupil = clamp((0.45 - dot(eyeSrgb, vec3(0.333))) * 4.0, 0.0, 1.0);
            vec2 pupilRel = gazeUv - pCenter;
            float dSp1 = length((pupilRel - vec2(0.015, -0.022)) / vec2(0.015, 0.017));
            float dSp2 = length((pupilRel - vec2(-0.014, 0.018)) / vec2(0.009, 0.010));
            float dSp3 = length((pupilRel - vec2(0.021, 0.004)) / vec2(0.005, 0.0055));
            float spMask = max(1.0 - smoothstep(0.84, 1.02, dSp1), max(1.0 - smoothstep(0.82, 1.02, dSp2), 1.0 - smoothstep(0.82, 1.02, dSp3)));
            eyeSrgb = mix(eyeSrgb, vec3(1.0), spMask * isDarkPupil * clamp(uSparkle, 0.0, 1.0));
          }
          float blinkCov = clamp((uBlinkCover - 0.90) * 10.0, 0.0, 1.0);
          eyeSrgb = mix(eyeSrgb, vec3(0.0), blinkCov);

          // Existing Kelopak Senyum (happy closed smile lid adapted to character fur)
          float smileGap = 0.31 * (1.0 - clamp(uSmileLid, 0.0, 1.0));
          float dSmile = abs(vSenyumUv.x) - smileGap;
          float lineMask = clamp(dSmile * 180.0 - 0.65, 0.0, 1.0);
          float lidMask = clamp(dSmile * 180.0 + 1.65, 0.0, 1.0);
          vec3 closedLid = mix(uSmileLineCol, uSmileLidCol, lineMask);
          vec3 col = mix(eyeSrgb, closedLid, lidMask);
          float notSmile = clamp(1.0 - uSmileLid * 2.0, 0.0, 1.0);
          if (uWatery > 0.02 && notSmile > 0.25) {
            float wt = clamp(uWatery, 0.0, 1.0);
            float rimBand = (1.0 - smoothstep(-0.62, -0.30, eyeNorm.y - 0.14 * wt)) * smoothstep(-0.95, -0.55, eyeNorm.y);
            float tearBead = 1.0 - smoothstep(0.14, 0.20, length((eyeNorm - vec2(0.45, -0.45)) / vec2(1.0, 1.15)));
            float tearMask = max(rimBand * 0.72, tearBead * 0.92) * wt * notSmile;
            col = mix(col, vec3(0.48, 0.84, 0.98), tearMask);
            float glint = 1.0 - smoothstep(0.05, 0.08, length(eyeNorm - vec2(0.42, -0.38)));
            col = mix(col, vec3(1.0), glint * wt * notSmile * 0.9);
          }

          // Bingo/Bluey-style sliding Upper & Lower fur-colored eyelids with crisp dark crease
          float zNorm = 1.0 - vSenyumUv.y; // glTF flips V: v_gltf = 1 - zNorm => zNorm = 1 - uv1.y
          float tiltShift = uLidTilt * vSenyumUv.x * 0.55;
          float topOn = smoothstep(0.0, 0.05, uTopClose) * notSmile;
          float botOn = smoothstep(0.0, 0.05, max(uBotClose, uSquint)) * notSmile;
          float zTop = 1.06 - uTopClose * 1.10;
          float zBot = -1.06 + max(uBotClose * 1.10, uSquint * 0.65);
          float dTop = (zNorm + tiltShift) - zTop;
          float dBot = zBot - zNorm;
          float topLine = clamp((dTop + 0.042) * 95.0, 0.0, 1.0) * topOn;
          float botLine = clamp((dBot + 0.042) * 95.0, 0.0, 1.0) * botOn;
          float topFur = clamp(dTop * 90.0, 0.0, 1.0) * topOn;
          float botFur = clamp(dBot * 90.0, 0.0, 1.0) * botOn;
          float lidLineM = max(topLine, botLine);
          float lidFurM = max(topFur, botFur);
          col = mix(col, uLidInkCol, lidLineM);
          col = mix(col, uHeadFurCol, lidFurM);
          diffuseColor.rgb = col;
        #endif
        `,
      );
  };
  return mat;
}

export function createHaloExpressiveRimMaterial(
  origMat,
  smileLidUniform,
  topCloseUniform,
  botCloseUniform,
  squintUniform,
  furRgb = [0.996, 0.953, 0.894],
  extraUniforms = {},
) {
  const pal = computeHaloEyelidPalette(furRgb);
  const baseCol = new THREE.Color(0.01, 0.005, 0.003);
  const mat = new THREE.MeshBasicMaterial({
    color: baseCol,
    side: THREE.FrontSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSmileLid = smileLidUniform;
    shader.uniforms.uTopClose = topCloseUniform;
    shader.uniforms.uBotClose = botCloseUniform;
    shader.uniforms.uSquint = squintUniform;
    shader.uniforms.uLidTilt = extraUniforms.lidTiltUniform || { value: 0.0 };
    shader.uniforms.uHeadFurCol = { value: new THREE.Vector3(...pal.fur) };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        #ifndef USE_UV1
          attribute vec2 uv1;
        #endif
        varying vec2 vSenyumUv;
        `,
      )
      .replace(
        "#include <uv_vertex>",
        /* glsl */ `
        #include <uv_vertex>
        vSenyumUv = uv1;
        `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        uniform float uSmileLid;
        uniform float uTopClose;
        uniform float uBotClose;
        uniform float uSquint;
        uniform float uLidTilt;
        uniform vec3 uHeadFurCol;
        varying vec2 vSenyumUv;
        `,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        #include <map_fragment>
        vec3 col = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
        float notSmile = clamp(1.0 - uSmileLid * 2.0, 0.0, 1.0);
        float zNorm = 1.0 - vSenyumUv.y;
        float tiltShift = uLidTilt * vSenyumUv.x * 0.55;
        float topOn = smoothstep(0.0, 0.05, uTopClose) * notSmile;
        float botOn = smoothstep(0.0, 0.05, max(uBotClose, uSquint)) * notSmile;
        float zTop = 1.08 - uTopClose * 1.12;
        float zBot = -1.08 + max(uBotClose * 1.12, uSquint * 0.65);
        float topFur = clamp(((zNorm + tiltShift) - zTop) * 90.0, 0.0, 1.0) * topOn;
        float botFur = clamp((zBot - zNorm) * 90.0, 0.0, 1.0) * botOn;
        diffuseColor.rgb = mix(col, uHeadFurCol, max(topFur, botFur));
        `,
      );
  };
  return mat;
}

function createHaloUnlitMaterial(origMat, opts = {}) {
  const { doubleSide = false, polygonOffset = false, shadeTint = [1.0, 1.0, 1.0] } = opts;
  const origMap = origMat?.map || origMat?.emissiveMap || null;
  if (origMap) {
    origMap.colorSpace = THREE.SRGBColorSpace;
    origMap.needsUpdate = true;
  }
  const baseCol = origMap
    ? new THREE.Color(0xffffff)
    : origMat?.emissive && origMat.emissive.r + origMat.emissive.g + origMat.emissive.b > 0.001
      ? origMat.emissive.clone()
      : origMat?.color
        ? origMat.color.clone()
        : new THREE.Color(0xffffff);
  const mat = new THREE.MeshBasicMaterial({
    map: origMap,
    color: baseCol,
    side: doubleSide || origMat?.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide,
    transparent: Boolean(origMat?.transparent),
    opacity: origMat?.opacity ?? 1.0,
    polygonOffset,
    polygonOffsetFactor: polygonOffset ? -4 : 0,
    polygonOffsetUnits: polygonOffset ? -4 : 0,
  });
  // Renderer uses LinearSRGBColorSpace (shaders output sRGB directly), so encode linear -> sRGB!
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShadeTint = { value: new THREE.Vector3(...shadeTint) };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        uniform vec3 uShadeTint;
        `,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        #include <map_fragment>
        diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2)) * uShadeTint;
        `,
      );
  };
  return mat;
}

function createOutlineMaskMaterial(outlineMap, meshId, overrideColor = null, options = null) {
  const armYRange = Array.isArray(options?.armYRange) && options.armYRange.length === 2 ? options.armYRange : null;
  const useArmGrad = armYRange && armYRange[1] > armYRange[0] ? 1.0 : 0.0;
  const mat = new THREE.MeshBasicMaterial({
    map: overrideColor ? null : outlineMap,
    side: THREE.FrontSide,
    transparent: false,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMeshId = { value: meshId };
    shader.uniforms.uOverrideCol = { value: overrideColor ? new THREE.Vector3(...overrideColor) : new THREE.Vector3(-1, -1, -1) };
    shader.uniforms.uArmYRange = { value: new THREE.Vector2(armYRange ? armYRange[0] : 0.0, armYRange ? armYRange[1] : 1.0) };
    shader.uniforms.uUseArmGrad = { value: useArmGrad };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        uniform float uMeshId;
        uniform vec2 uArmYRange;
        uniform float uUseArmGrad;
        varying float vMaskId;
        `,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `
        #include <begin_vertex>
        float armAlong = clamp((uArmYRange.y - position.y) / max(0.001, uArmYRange.y - uArmYRange.x), 0.0, 1.0);
        // 0.00..0.32 = shoulder cap & socket -> 0.42 (seamless with torso), 0.32..0.48 = tapered armpit -> 0.54 (full crisp lower arm)
        float armGradId = mix(0.42, 0.54, smoothstep(0.32, 0.48, armAlong));
        vMaskId = mix(uMeshId, armGradId, uUseArmGrad);
        `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `
        #include <common>
        uniform vec3 uOverrideCol;
        varying float vMaskId;
        `,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        #include <map_fragment>
        if (uOverrideCol.x >= 0.0) {
          diffuseColor = vec4(uOverrideCol, vMaskId);
        } else {
          // Rich warm Bluey 2D ink: chestnut-brown (#893E18) on orange, warm olive-khaki (#ACA074) on cream paws/hands
          vec3 srgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
          float luma = dot(srgb, vec3(0.2126, 0.7152, 0.0722));
          srgb = mix(vec3(luma), srgb, 1.18) * vec3(0.79, 0.73, 0.65);
          diffuseColor = vec4(clamp(srgb, 0.0, 1.0), vMaskId);
        }
        `,
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `
        gl_FragColor = vec4( diffuseColor.rgb, vMaskId );
        `,
      );
  };
  return mat;
}

export function createThree2DStage(canvas, { batchFrames = false } = {}) {
  const width = canvas.clientWidth || 1280;
  const height = canvas.clientHeight || 720;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // shader outputs sRGB directly!
  renderer.toneMapping = THREE.NoToneMapping;

  const rtWidth = Math.max(2, Math.floor(width * renderer.getPixelRatio()));
  const rtHeight = Math.max(2, Math.floor(height * renderer.getPixelRatio()));

  const beautyTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    samples: 4,
  });

  const maskDepthTex = new THREE.DepthTexture(rtWidth, rtHeight);
  maskDepthTex.type = THREE.UnsignedIntType;
  const maskTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat,
    depthTexture: maskDepthTex,
  });

  // Main 3D scene (Y-up glTF)
  const scene = new THREE.Scene();

  // 85mm telephoto camera matching Blender's exact framing (vfov ~ 13.6 deg at 16:9)
  const camera = new THREE.PerspectiveCamera(13.6, width / height, 0.5, 60.0);
  camera.position.set(0, 1.56, 16.66);
  camera.lookAt(0, 1.44, 0);

  // Turntable pivot so user can spin Bingo 360 deg live!
  const pivot = new THREE.Group();
  scene.add(pivot);

  // 2D Flat Cel Oval Contact Shadow
  const shadowGeo = new THREE.CircleGeometry(1.0, 64);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.47, 0.70, 0.81), // #78B3CE
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.set(0, -0.024, 0.05);
  shadowMesh.scale.set(0.58, 1.0, 0.78);
  pivot.add(shadowMesh);

  // Fullscreen composite quad
  const compScene = new THREE.Scene();
  const compCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const compUniforms = {
    tBeauty: { value: beautyTarget.texture },
    tMask: { value: maskTarget.texture },
    tDepth: { value: maskDepthTex },
    tBgTex: { value: null },
    uBgMode: { value: 0 },
    uBgCrop: { value: new THREE.Vector4(0, 0, 1, 1) },
    uDoorOcclusion: { value: 0 },
    uHaloInnerLines: { value: 0 },
    uResolution: { value: new THREE.Vector2(rtWidth, rtHeight) },
    uOutlinePx: { value: 3.0 * renderer.getPixelRatio() },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
  };
  const compMat = new THREE.ShaderMaterial({
    vertexShader: COMPOSITE_VERT,
    fragmentShader: COMPOSITE_FRAG,
    uniforms: compUniforms,
    depthTest: false,
    depthWrite: false,
  });
  compScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat));

  // State
  const eyeLookUniform = { value: new THREE.Vector2(0, 0) };
  const pupilScaleUniform = { value: 1.0 };
  const eyeSparkleUniform = { value: 0.0 };
  const wateryUniform = { value: 0.0 };
  const lidTiltLUniform = { value: 0.0 };
  const lidTiltRUniform = { value: 0.0 };
  const smileLidUniform = { value: 0 };
  const blinkCoverUniform = { value: 0 };
  const topCloseLUniform = { value: 0 };
  const topCloseRUniform = { value: 0 };
  const botCloseLUniform = { value: 0 };
  const botCloseRUniform = { value: 0 };
  const squintLUniform = { value: 0 };
  const squintRUniform = { value: 0 };
  let manualBonesOverride = null;
  let prevManualBoneKeys = [];
  const beautyMats = new Map();
  const maskMats = new Map();
  const boneMap = new Map(); // normalized bone name -> { bone, restPos, restQuat }
  const nonMaskObjects = [];
  let meta = null;
  let characterRoot = null;
  const characterRoots = new Set(); // semua root yang pernah ditambah ke pivot
  let loadChain = Promise.resolve(); // serialisasi loadCharacter: cegah dua model bertumpuk
  let outlineTexCached = null;
  let mixer = null;
  let actions = [];
  let defaultClips = [];
  let rigLibraryClips = new Map();
  const animLibraryCache = new Map();
  const externalClips = new Map();
  let mouthSpriteRoot = null;
  let mouthSpriteMixer = null;
  let mouthSpriteActions = [];
  let faceLayerClips = null;
  let faceLayerLoadPromise = null;
  let activeFaceLayerClip = null;
  let faceLayerAction = null;
  let pawTracks = null;
  let activeClipName = null;
  let meshyBody = null;
  let haloPaw = null;
  let reachTarget = null;
  let activeCameraPreset = null;
  let handPoseOverride = null;
  let directMouthOverride = null;
  let haloArmMeshes = [];
  const humanShapes = [];
  let rootBone = null;
  let hipsBone = null;
  let hipsRestPos = new THREE.Vector3(0, 0.72, 0);
  const standaloneBones = new Map();
  const standalonePrimaryBoneNames = new Map();
  const standaloneRigInitialScales = new Map();
  const standaloneMorphMeshes = [];
  let embeddedStandaloneClipNames = new Set();
  const standaloneFaceUpdaters = [];
  let bodyMesh = null;
  let browMesh = null;
  let lidsMesh = null;
  let eyeRingsMesh = null;
  let closedSmileMesh = null;
  let haloMataL = [];
  let haloMataR = [];
  let haloLashL = [];
  let haloLashR = [];
  let haloKelopakL = [];
  let haloKelopakR = [];
  let haloMouthCavity = [];
  let haloStaticMouthMeshes = [];
  let blueyMouthEnabled = false;
  let blueyMouthMesh = null;
  let blueyMouthCanvas = null;
  let blueyMouthCtx = null;
  let blueyMouthTex = null;
  let blueyMouthLastKey = "";
  let blueyMouthInk = "#461f10";
  let playing = true;
  let speed = 1.0;
  let currentTime = 0;
  let duration = 6.5;
  let sceneMode = "intro_clip"; // "intro_clip" | "shot05_doorway"
  let userYawOffsetDeg = 0;
  // Spin/zoom preview (drag mouse/sentuh): pitch kamera terbatas + zoom jarak.
  let viewPitchDeg = 0;
  let viewZoom = 1.0;
  let camBase = { y: 1.56, dist: 16.66, lookY: 1.44 };
  const clampView = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function applyViewCamera() {
    const dy = camBase.y - camBase.lookY;
    const r = Math.hypot(dy, camBase.dist) / viewZoom;
    const theta = Math.atan2(dy, camBase.dist) + THREE.MathUtils.degToRad(viewPitchDeg);
    camera.position.set(0, camBase.lookY + r * Math.sin(theta), r * Math.cos(theta));
    camera.lookAt(0, camBase.lookY, 0);
    camera.updateProjectionMatrix();
  }
  let userScaleMul = 1.0;
  let userPosX = 0;
  let userPosY = 0;
  let manualFace = null; // null = follow animation, object = override
  let mouthControl = null;
  let popoRig = null;
  let baseOutlinePx = 3.0;
  let outlineGain = 1; // meta.npr.outlineGain: ketegasan kontur per karakter (slider tetap)
  const flatFaceLayers = new Map(); // Original material name → conditional facial meshes
  let nprConfig = {
    cameraLensMm: 85,
    steppedFps: 0,
    eyebrowOutline: false,
  };
  let bgTexCache = new Map();
  let onFrameCallback = null;
  let rafId = 0;
  let lastTs = 0;
  const tmpEuler = new THREE.Euler(0, 0, 0, "ZYX");
  const tmpQuat = new THREE.Quaternion();

  const texLoader = new THREE.TextureLoader();

  function applyCameraLens(lensMm) {
    const camCfg = computeTelephotoCamera(lensMm);
    nprConfig.cameraLensMm = camCfg.lensMm;
    camera.fov = camCfg.fovDeg;
    camera.far = camCfg.far;
    camBase = { y: camCfg.camY, dist: camCfg.dist, lookY: 1.44 };
    applyViewCamera();
    compUniforms.uFar.value = camera.far;
  }

  function syncEyebrowOutlineMode() {
    if (!browMesh || !outlineTexCached) return;
    const idx = nonMaskObjects.indexOf(browMesh);
    if (nprConfig.eyebrowOutline) {
      if (idx !== -1) nonMaskObjects.splice(idx, 1);
      maskMats.set(
        browMesh,
        createOutlineMaskMaterial(outlineTexCached, MESH_OUTLINE_IDS.EyeBrow, [0.54, 0.39, 0.21]),
      );
    } else {
      if (idx === -1) nonMaskObjects.push(browMesh);
      maskMats.delete(browMesh);
    }
  }

  function loadCharacter(metaUrl = "/references/characters/bingo/bingo_2d_meta.json", options = {}) {
    // Klik karakter saat muatan sebelumnya belum selesai tidak boleh
    // menjalankan dua load bersamaan: pivot akan memuat dua model.
    const run = () => loadCharacterInner(metaUrl, options);
    const pending = loadChain.then(run, run);
    loadChain = pending.catch(() => {});
    return pending;
  }

  async function loadCharacterInner(metaUrl, options = {}) {
    meta = typeof metaUrl === "string" ? await (await fetch(metaUrl)).json() : metaUrl;
    mouthControl = null;
    popoRig = null;
    duration = meta.duration || (meta.frameCount - 1) / (meta.fps || 24);

    for (const oldRoot of characterRoots) pivot.remove(oldRoot);
    characterRoots.clear();
    characterRoot = null;
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
      actions = [];
    }
    beautyMats.clear();
    maskMats.clear();
    boneMap.clear();
    reachTarget = null;
    nonMaskObjects.length = 0;
    rootBone = null;
    hipsBone = null;
    bodyMesh = null;
    browMesh = null;
    lidsMesh = null;
    eyeRingsMesh = null;
    closedSmileMesh = null;
    haloMataL = [];
    haloMataR = [];
    haloLashL = [];
    haloLashR = [];
    haloKelopakL = [];
    haloKelopakR = [];
    flatFaceLayers.clear();
    haloMouthCavity = [];
    haloStaticMouthMeshes = [];
    haloArmMeshes = [];
    if (blueyMouthMesh && blueyMouthMesh.parent) blueyMouthMesh.parent.remove(blueyMouthMesh);
    blueyMouthMesh = null;
    blueyMouthCanvas = null;
    blueyMouthCtx = null;
    if (blueyMouthTex) { blueyMouthTex.dispose(); blueyMouthTex = null; }
    blueyMouthLastKey = "";
    humanShapes.length = 0;
    directMouthOverride = handPoseOverride = manualFace = null;
    if (catalogProp) catalogProp.visible = false;
    defaultClips = [];
    rigLibraryClips = new Map();
    activeClipName = null;
    meshyBody = null;
    standaloneBones.clear();
    standalonePrimaryBoneNames.clear();
    standaloneRigInitialScales.clear();
    standaloneMorphMeshes.length = 0;
    embeddedStandaloneClipNames = new Set();
    standaloneFaceUpdaters.length = 0;

    const human = meta?.rigType === "naoki_human";
    const isHaloCat = meta?.rigType === "halo_cat";
    const isStandalonePbr = meta?.rigType === "naoki_standalone_pbr";
    if (isHaloCat && !meta?.pawBaked && !meta.id?.startsWith("naoki") && !haloPaw) {
      haloPaw = await (await fetch("/project/showcase/characters/halo-paw.json")).json();
    }
    const [outlineTex, fallbackBodyTex, fallbackEyeTex] = await Promise.all([
      meta.outlineTexture ? texLoader.loadAsync(meta.outlineTexture) : Promise.resolve(null),
      ...(isHaloCat || human || isStandalonePbr ? [] : [
        texLoader.loadAsync("/references/characters/bingo/Body.png"),
        texLoader.loadAsync("/references/characters/bingo/Bingo_Eye.png"),
      ]),
    ]);
    for (const tex of [outlineTex, fallbackBodyTex, fallbackEyeTex].filter(Boolean)) {
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
    }
    outlineTexCached = outlineTex;

    nprConfig.cameraLensMm = meta?.npr?.cameraLensMm ?? 85;
    nprConfig.steppedFps = meta?.npr?.steppedFps ?? 0;
    nprConfig.eyebrowOutline = Boolean(meta?.npr?.eyebrowOutline);
    outlineGain = Number(meta?.npr?.outlineGain) > 0 ? Number(meta.npr.outlineGain) : 1;
    applyCameraLens(nprConfig.cameraLensMm);

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/studio/draco/");
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);
    // Naoki satu GLB (naoki_final.glb): rig/animasi + badan Meshy + tangan
    // rig jari + partner Ido semua di dalam meta.glb, tanpa file terpisah.
    const gltf = await loader.loadAsync(meta.glb);
    const naokiFinal = meta.id === "naoki_2d_flat";
    const meshyAsset = naokiFinal ? gltf : null;
    const handAsset = naokiFinal ? gltf : null;
    const partnerAsset = naokiFinal ? gltf : null;
    dracoLoader.dispose();
    const root = gltf.scene;
    characterRoot = root;
    characterRoots.add(root);
    pivot.add(root);

    // Naoki flat (meshyAsset) keeps Halo seam behaviour but also needs the
    // finger sub-id ink (mode 3); with plain mode 1 that branch never fired
    // and her fingers merged into one lobe.
    compUniforms.uHaloInnerLines.value = human ? 2 : meshyAsset ? 3 : isHaloCat ? 1 : 0;
    const addMeshyStudioLights = (targetRoot) => {
      const key = new THREE.DirectionalLight(0xffffff, 0.72);
      key.position.set(2.0, 4.2, 5.2);
      const fill = new THREE.DirectionalLight(0xf6f8ff, 0.58);
      fill.position.set(-3.5, 2.2, 3.2);
      const rim = new THREE.DirectionalLight(0xfff4ea, 0.25);
      rim.position.set(-1.5, 3.0, -4.0);
      targetRoot.add(key, fill, rim, new THREE.HemisphereLight(0xffffff, 0xf7f1ec, 2.1));
    };
    const applyMeshyStudioPbr = (mat) => {
      if (!mat) return mat;
      if (mat.normalScale) mat.normalScale.set(0.45, 0.45);
      mat.customProgramCacheKey = () => "naoki-meshy-studio-v1";
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <colorspace_fragment>",
          `
            vec3 baseCol = max(diffuseColor.rgb, vec3(0.0));
            vec3 litCol = max(gl_FragColor.rgb, vec3(0.0));
            vec3 c = mix(baseCol, litCol, 0.38);
            vec3 hi = max(c - vec3(0.85), vec3(0.0));
            c = min(c, vec3(0.85)) + hi / (vec3(1.0) + 1.4 * hi);
            gl_FragColor.rgb = sRGBTransferOETF(vec4(clamp(c, 0.0, 1.0), 1.0)).rgb;
          `,
        );
      };
      mat.needsUpdate = true;
      return mat;
    };
    if (isStandalonePbr) addMeshyStudioLights(root);
    const patchedStandaloneMats = new Set();
    const seenStandaloneSkeletons = new Set();
    const seenStandaloneBones = new Set();
    let capturedSkeleton = null;
    root.traverse((obj) => {
      // Badan Meshy, donor tangan, dan partner Ido ada di GLB yang sama;
      // mereka disiapkan terpisah di bawah, jangan diproses sebagai mesh basis.
      // GLB Meshy bersih (naoki_remesh_meshy.glb) hanya punya satu skinned mesh,
      // jadi skeleton badannya dipakai sebagai rig acuan.
      if (obj.name === "NaokiMeshyBody" || /^DonorTangan/.test(obj.name)) {
        if (obj.isSkinnedMesh && obj.skeleton && !capturedSkeleton) capturedSkeleton = obj.skeleton;
        return;
      }
      for (let p = obj; p; p = p.parent) if (p.name === "NaokiPartnerIdo") return;
      if (obj.isBone && obj.name === "Root") {
        rootBone = obj;
      }
      if (obj.isBone && obj.name === "Hips") {
        hipsBone = obj;
      }
      if (isStandalonePbr && (obj.scale.x < 0.01 || /Armature|Rig/i.test(obj.name))) {
        standaloneRigInitialScales.set(obj, obj.scale.clone());
      }
      if (!obj.isMesh) return;
      if (obj.isSkinnedMesh && obj.skeleton && !capturedSkeleton) {
        capturedSkeleton = obj.skeleton;
      }

      const name = resolveBaseMeshName(obj);
      obj.frustumCulled = false;
      // Shell kontur inverted-hull tangan (untuk render Blender) opaque di
      // Three dan menutupi tangan; outline showcase dari mask shader.
      if (/TanganKontur/i.test(obj.name)) { obj.visible = false; return; }

      if (isStandalonePbr) {
        obj.layers.enableAll();
        const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m || patchedStandaloneMats.has(m)) continue;
          patchedStandaloneMats.add(m);
          applyMeshyStudioPbr(m);
        }
        if (obj.morphTargetDictionary) {
          standaloneMorphMeshes.push(obj);
        }
        let isPrimarySenyum = false;
        for (let p = obj; p; p = p.parent) {
          if (p.name === "Naoki_Senyum") { isPrimarySenyum = true; break; }
        }
        if (obj.isSkinnedMesh && obj.skeleton && !seenStandaloneSkeletons.has(obj.skeleton)) {
          seenStandaloneSkeletons.add(obj.skeleton);
          for (const b of obj.skeleton.bones) {
            if (!b) continue;
            const normKey = b.name.replace(/:/g, "").replace(/_\d+$/, "");
            if (isPrimarySenyum) {
              standalonePrimaryBoneNames.set(normKey, b.name);
              if (normKey === "mixamorigHips") hipsBone = b;
            }
            if (seenStandaloneBones.has(b)) continue;
            seenStandaloneBones.add(b);
            let list = standaloneBones.get(normKey);
            if (!list) {
              list = [];
              standaloneBones.set(normKey, list);
            }
            list.push({ bone: b, restPos: b.position.clone(), restQuat: b.quaternion.clone() });
          }
        }
        if (/Naoki_Face3D/i.test(obj.name) || /Naoki_Face3D/i.test(origMat?.name || "")) {
          nonMaskObjects.push(obj);
        } else {
          beautyMats.set(obj, origMat);
          const mask = createOutlineMaskMaterial(outlineTex, 0.25, meta.outlineColor);
          mask.side = origMat?.side ?? THREE.FrontSide;
          maskMats.set(obj, mask);
        }
        return;
      }

      if (isHaloCat || human) {
        const meshName = obj.name || name;
        const parentName = obj.parent?.name || "";
        const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const matName = origMat?.name || "";
        const origMap = origMat?.map || origMat?.emissiveMap || null;
        const info = human && meshName === "Hidung" ? { role: "part", outlineId: .30 }
          : human && meshName.startsWith("Tangan")
          ? { role: "part", outlineId: .54 }
          : resolveHaloMeshRole(meshName, parentName);
        if (human && obj.morphTargetDictionary) humanShapes.push(obj);

        const isRightSide = /\.R$/i.test(matName) || /R(?:_\d+)?$/i.test(meshName) || /R$/i.test(parentName);
        if (info.role === "eye") {
          if (isRightSide) haloMataR.push(obj);
          else haloMataL.push(obj);
        } else if (/^(Air mata|Garis (tawa|tangis|kelopak atas))/i.test(matName)) {
          obj.visible = false;
          flatFaceLayers.set(obj, matName);
        } else if (/^Lash/i.test(meshName) || /^Lash/i.test(parentName)) {
          obj.userData.restY = obj.position.y;
          if (isRightSide) haloLashR.push(obj);
          else haloLashL.push(obj);
        } else if (/^Kelopak/i.test(meshName) || /^Kelopak/i.test(parentName)) {
          if (isRightSide) haloKelopakR.push(obj);
          else haloKelopakL.push(obj);
        } else if (
          /^(SM_)?Rongga/i.test(meshName) ||
          /^(SM_)?Rongga/i.test(parentName) ||
          /^Mulut/i.test(meshName) ||
          /^Mulut/i.test(parentName)
        ) {
          if (obj.morphTargetDictionary && "Jaw Open" in obj.morphTargetDictionary) {
            haloMouthCavity.push(obj);
          } else {
            haloStaticMouthMeshes.push(obj);
          }
        }
        if (obj.morphTargetDictionary && "Kepal" in obj.morphTargetDictionary) {
          haloArmMeshes.push(obj);
        }

        const tU = isRightSide ? topCloseRUniform : topCloseLUniform;
        const bU = isRightSide ? botCloseRUniform : botCloseLUniform;
        const sU = isRightSide ? squintRUniform : squintLUniform;
        const hasUv1 = Boolean(obj.geometry?.attributes?.uv1);
        const isExprEyeShader = meta?.eyeShader === "popo_expressive" || meta?.eyeShader === "halo_expressive";
        const useExprEye = isExprEyeShader && info.role === "eye" && hasUv1;
        const lidFurRgb = meta?.eyelidColors?.[isRightSide ? "R" : "L"] || [0.996, 0.953, 0.894];
        const isRimMat = /Tepi mata/i.test(matName);
        const isFacialOverlay =
          info.role === "overlay" && !/^(SM_)?Rumbai/i.test(meshName) && !/^(SM_)?Rumbai/i.test(parentName);
        const shadeTint = info.role === "tail" ? [0.955, 0.935, 0.91] : [1.0, 1.0, 1.0];
        const bMat =
          useExprEye && isRimMat
            ? createHaloExpressiveRimMaterial(origMat, smileLidUniform, tU, bU, sU, lidFurRgb, {
                lidTiltUniform: isRightSide ? lidTiltRUniform : lidTiltLUniform,
              })
            : useExprEye && origMap
              ? createHaloExpressiveEyeMaterial(origMap, eyeLookUniform, smileLidUniform, blinkCoverUniform, tU, bU, sU, lidFurRgb, {
                  pupilScaleUniform,
                  eyeSparkleUniform,
                  wateryUniform,
                  lidTiltUniform: isRightSide ? lidTiltRUniform : lidTiltLUniform,
                })
              : info.role === "eye" && origMap && !isRimMat
                ? createEyeMaterial(origMap, eyeLookUniform, false)
                : createHaloUnlitMaterial(origMat, {
                    doubleSide: isFacialOverlay,
                    polygonOffset: isFacialOverlay && !human,
                    shadeTint,
                  });
        if (info.role === "overlay") {
          nonMaskObjects.push(obj);
        } else {
          let maskOpts = null;
          const isCatArm = /^(SM_)?Lengan/i.test(meshName) || /^(SM_)?Lengan/i.test(parentName);
          if (isCatArm && isHaloCat && !meta.id?.startsWith("naoki")) {
            if (meta?.pawBaked && markPawCreases(THREE, obj.geometry)) pawCreases(bMat);
            else if (haloPaw && fitHaloPaw(THREE, obj, haloPaw) && markPawCreases(THREE, obj.geometry)) pawCreases(bMat);
          }
          if (!human && isCatArm && Math.abs(info.outlineId - 0.45) < 0.02 && obj.geometry) {
            obj.geometry.computeBoundingBox();
            const bb = obj.geometry.boundingBox;
            if (bb && bb.max.y > bb.min.y) {
              maskOpts = { armYRange: [bb.min.y, bb.max.y] };
            }
          }
          const overrideInk = Array.isArray(meta?.outlineColor) ? meta.outlineColor : null;
          const mask = createOutlineMaskMaterial(outlineTex, info.outlineId, overrideInk, maskOpts);
          if (human) mask.side = THREE.DoubleSide;
          maskMats.set(obj, mask);
        }
        beautyMats.set(obj, bMat);
        obj.material = bMat;
        return;
      }

      if (name === "Body") bodyMesh = obj;
      if (name === "EyeBrow") browMesh = obj;
      if (name === "EyeLids") lidsMesh = obj;
      if (name === "Bingo_EyeRings_2D") eyeRingsMesh = obj;
      if (name === "Bingo_ClosedEyeSmile_2D") closedSmileMesh = obj;

      const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      // Blender Emission-only shaders export their texture into emissiveMap (not map)!
      const origMap = origMat?.map || origMat?.emissiveMap || null;

      let bMat;
      if (name === "Eye" || name === "Eye.001") {
        bMat = createEyeMaterial(origMap || fallbackEyeTex, eyeLookUniform);
        // Include Eye in mask pass at id=0.10 so EyeLids (0.20) draws a crisp 2D eyelid edge border on half-blinks!
        maskMats.set(obj, createOutlineMaskMaterial(outlineTex, MESH_OUTLINE_IDS[name] ?? 0.1));
      } else if (name === "Eyes") {
        bMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        maskMats.set(obj, createOutlineMaskMaterial(outlineTex, MESH_OUTLINE_IDS.Eyes));
      } else if (name === "Bingo_EyeRings_2D" || name === "Bingo_ClosedEyeSmile_2D") {
        bMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(0.173, 0.078, 0.039), // #2C140A
        });
        nonMaskObjects.push(obj);
      } else if (name === "EyeBrow") {
        // Soft cream eyebrows with gentle warm cream-tan rim so they stay readable over white clouds
        bMat = createEyebrowMaterial(origMap || fallbackBodyTex);
        nonMaskObjects.push(obj);
      } else {
        bMat = createPastelFurMaterial(origMap || fallbackBodyTex);
        const id = MESH_OUTLINE_IDS[name] ?? 0.2;
        maskMats.set(obj, createOutlineMaskMaterial(outlineTex, id));
      }

      beautyMats.set(obj, bMat);
      obj.material = bMat;
    });
    syncEyebrowOutlineMode();

    meshyBody = null;
    if (meshyAsset) {
      // Reuse the animated bones in Meshy's joint order, keeping the original bind space.
      const body = meshyAsset.scene.getObjectByName("NaokiMeshyBody");
      const indices = body.skeleton.bones.map(b => capturedSkeleton.bones.findIndex(j => j.name === b.name));
      if (indices.includes(-1)) throw new Error("Rig Meshy Naoki tidak cocok");
      body.bind(new THREE.Skeleton(indices.map(i => capturedSkeleton.bones[i]),
        indices.map(i => capturedSkeleton.boneInverses[i])), new THREE.Matrix4());
      if (meta.originalMeshy || meta.glb.includes("naoki_remesh")) {
        body.userData.originalMeshy = true;
        // Soft "Meshy preview" studio: cahaya studio lembut (key/fill/rim + hemisphere),
        // normal map diredam, dan kurva warna mempertahankan kecerahan asli baseColor
        // sambil menjaga shading 3D lembut di pipeline 2D.
        addMeshyStudioLights(root);
        applyMeshyStudioPbr(body.material);
        body.updateExpression = attachNaokiActing(body.material, {
          pbrLinear: true,
          keepOriginalScan: true,
          restScale: meta.originalMeshy && !meta.glb.includes("naoki_remesh") ? 1 / 0.95 : 1.0,
        });
      } else {
        // Meshy islands have very narrow gutters. Coarser mip levels bleed
        // unrelated fabric and hair colours into the cheek and forehead.
        const atlas = body.material.map;
        atlas.generateMipmaps = false;
        atlas.minFilter = THREE.LinearFilter;
        atlas.magFilter = THREE.LinearFilter;
        body.material = createHaloUnlitMaterial(body.material);
        fitSleeveCaps(body.geometry);
        alignNaokiFeet(body.geometry);
        body.updateExpression = attachNaokiActing(body.material);
      }
      body.frustumCulled = false;
      // The former meshes are animation sources only, including during speech.
      root.traverse(part => { if (part.isMesh) part.layers.disableAll(); });
      body.layers.enableAll();
      body.visible = true;
      meshyBody = body;
      root.add(body);
      const mask = createOutlineMaskMaterial(outlineTex, .30, meta.outlineColor);
      const compileMask = mask.onBeforeCompile;
      mask.customProgramCacheKey = () => "naoki-leg-depth-v1";
      mask.onBeforeCompile = (shader, renderer) => {
        compileMask.call(mask, shader, renderer);
        // Separate left and right at depth crossings. Fade into one pelvis ID.
        shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `
          float legWeight = 1.0 - smoothstep(.235,.37,position.y);
          vMaskId += .072 * legWeight * sign(position.x);
          #include <project_vertex>
        `);
      };
      maskMats.set(body, mask);
      beautyMats.set(body, body.material);
    }

    // Reconstruct exact Blender bind-pose rest transforms (restPos, restQuat) from skeleton.boneInverses!
    if (capturedSkeleton) {
      const bindWorld = new Map();
      for (let i = 0; i < capturedSkeleton.bones.length; i++) {
        const b = capturedSkeleton.bones[i];
        const inv = capturedSkeleton.boneInverses[i];
        if (b && inv) {
          bindWorld.set(b, inv.clone().invert());
        }
      }
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scl = new THREE.Vector3();
      for (const b of capturedSkeleton.bones) {
        const bw = bindWorld.get(b);
        if (!bw) continue;
        const parentBw = b.parent && bindWorld.get(b.parent);
        const localMat = parentBw ? parentBw.clone().invert().multiply(bw) : bw.clone();
        localMat.decompose(pos, quat, scl);
        const entry = {
          bone: b,
          restPos: pos.clone(),
          restQuat: quat.clone(),
        };
        boneMap.set(b.name, entry);
        boneMap.set(b.name.replace(/\./g, ""), entry);
        if (b.name === "Hips" || b.name === "mixamorig:Hips") {
          hipsRestPos.copy(pos);
        }
      }
    }

    // Rig RAW Mixamo (naoki_meshy_raw.glb) tidak punya tulang "Hips"/"Root";
    // pakai mixamorig:Hips sebagai acuan bayangan kontak di lantai.
    hipsBone = hipsBone || (boneMap.get("mixamorig:Hips")?.bone || null);

    if (meshyBody) {
      const register = (mesh,id) => {
        if (mesh.morphTargetDictionary) haloArmMeshes.push(mesh);
        maskMats.set(mesh,createOutlineMaskMaterial(outlineTex,id,meta.outlineColor));
        beautyMats.set(mesh,mesh.material);
      };
      if (!meshyBody.userData.originalMeshy) meshyBody.updateHands = installNaokiHands(THREE,meshyBody,handAsset.scene,boneMap,register);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1,48,32),
        new THREE.MeshBasicMaterial({vertexColors:true}));
      const vertices=ball.geometry.attributes.position;
      const colors=[];
      for (let i=0;i<vertices.count;i++) {
        const y=vertices.getY(i);
        const stripe=Math.abs(y)<.16;
        const shade=y<-.45 ? .88 : 1;
        colors.push(...(stripe ? [.99,.91,.65] : [.36,.79,.74]).map(x=>x*shade));
      }
      ball.geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
      register(ball,.67);
      const shape = new THREE.Shape();
      for (let i=0;i<10;i++) {
        const angle=i*Math.PI/5, r=i%2 ? .53 : .96;
        shape[i ? "lineTo" : "moveTo"](Math.sin(angle)*r,Math.cos(angle)*r);
      }
      shape.closePath();
      const star=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.13,bevelSize:.058,bevelThickness:.055}),
        new THREE.MeshBasicMaterial({color:new THREE.Color(1,.77,.25)}));
      register(star,.67);
      // Partner Ido tidak ada di GLB Meshy bersih (naoki_remesh_meshy.glb).
      const partner=partnerAsset.scene.getObjectByName("NaokiPartnerIdo");
      if (partner) {
        partner.traverse(part=>{
          if (!part.isMesh) return;
          part.layers.enableAll();
          const orig=part.material;
          const role=resolveHaloMeshRole(part.name,part.parent.name).role;
          const overlay=role==="overlay";
          part.material=role==="eye" && orig.map && !/Tepi mata/.test(orig.name)
            ? createEyeMaterial(orig.map,{value:new THREE.Vector2()},false)
            : createHaloUnlitMaterial(orig,{doubleSide:overlay,polygonOffset:overlay});
          if (overlay) nonMaskObjects.push(part);
          else {
            maskMats.set(part,createOutlineMaskMaterial(outlineTex,.68,meta.outlineColor));
            beautyMats.set(part,part.material);
          }
        });
        partner.removeFromParent();
      }
      meshyBody.props={ball,star,partner:partner||null};
    }
    // Popo's expressive rig requires the complete ear set. Other Halo packs
    // may share Head/Brow bones while intentionally omitting Popo's ear bones.
    if (meta.id === "popo_bicara" || meta.characterId === "popo" || meta.id === "popo_showcase") {
      popoRig = createPopoFaceRig(boneMap);
    }
    if (isHaloCat && !human && boneMap.has("Head")) {
      const headBone = boneMap.get("Head").bone;
      const geo = new THREE.PlaneGeometry(0.64, 0.44, 16, 8);
      const posAttr = geo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vy = posAttr.getY(i);
        const vz = 0.734 - 1.32 * vx * vx;
        posAttr.setXYZ(i, vx, vy + 0.165, vz);
      }
      geo.computeVertexNormals();
      blueyMouthCanvas = document.createElement("canvas");
      blueyMouthCanvas.width = 512;
      blueyMouthCanvas.height = 352;
      blueyMouthCtx = blueyMouthCanvas.getContext("2d");
      blueyMouthTex = new THREE.CanvasTexture(blueyMouthCanvas);
      blueyMouthTex.colorSpace = THREE.SRGBColorSpace;
      blueyMouthTex.minFilter = THREE.LinearFilter;
      blueyMouthTex.magFilter = THREE.LinearFilter;
      const furL = meta?.eyelidColors?.L || [0.996, 0.953, 0.894];
      const pal = computeHaloEyelidPalette(furL);
      blueyMouthInk = `#${[pal.ink[0], pal.ink[1], pal.ink[2]]
        .map((c) => Math.max(0, Math.min(255, Math.round(Math.pow(c, 1 / 2.2) * 255))).toString(16).padStart(2, "0"))
        .join("")}`;
      const bMouthMat = new THREE.MeshBasicMaterial({
        map: blueyMouthTex,
        transparent: true,
        alphaTest: 0.02,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      blueyMouthMesh = new THREE.Mesh(geo, bMouthMat);
      blueyMouthMesh.name = "Popo_BlueyMouth2D";
      blueyMouthMesh.renderOrder = 12;
      blueyMouthMesh.visible = blueyMouthEnabled;
      headBone.add(blueyMouthMesh);
      nonMaskObjects.push(blueyMouthMesh);
      blueyMouthLastKey = "";
    }
    mixer = new THREE.AnimationMixer(root);
    defaultClips = gltf.animations || [];
    if (isStandalonePbr) {
      embeddedStandaloneClipNames = new Set(defaultClips.map((c) => c.name));
    }
    const autoLibUrl = !options.skipAnimationLibrary
      ? (meta?.animationLibrary || (defaultClips.length === 0
          ? (meta?.id === "naoki_2d_flat" || meta?.glb?.includes("naoki_remesh")
              ? "/project/showcase/animations/naoki_showcase_anims.glb"
              : (isHaloCat && !meta?.id?.startsWith("naoki")
                  ? "/project/showcase/animations/halo_showcase_anims.glb"
                  : null))
          : null))
      : null;
    if (autoLibUrl) {
      rigLibraryClips = await fetchClipLibraryCached(autoLibUrl);
      if (defaultClips.length === 0 && meta?.animationMode === "all_default") {
        defaultClips = Array.from(rigLibraryClips.values());
      }
      if (isHaloCat && !meta?.id?.startsWith("naoki")) {
        fetchClipLibraryCached("/project/showcase/animations/halo_bluey_anims.glb")
          .then((blueyMap) => {
            for (const [k, v] of blueyMap.entries()) externalClips.set(k, v);
          })
          .catch(() => {});
      }
    }
    // Human tracks have the catalog names but a different bind pose and neck.
    if (human) {
      if (!playClip(meta.defaultClip)) throw new Error("Missing human default clip");
      return meta;
    }
    if (defaultClips.length > 0) {
      const isExprClips = meta?.eyeShader === "popo_expressive" || meta?.eyeShader === "halo_expressive";
      let clips = isHaloCat && !isExprClips
        ? [defaultClips.find((c) => /BingoDance/i.test(c.name)) || defaultClips[0]]
        : defaultClips;
      // Assets that bundle the catalog library next to their solo dance must
      // not slam all 78 clips at once — honor the named default performance.
      if (meta?.defaultClip) {
        const named = defaultClips.filter((c) => c.name === meta.defaultClip);
        if (named.length) clips = named;
      }
      duration = meta?.duration || clips[0].duration || duration;
      actions = clips.map((clip) => {
        const act = mixer.clipAction(clip);
        act.play();
        return act;
      });
      activeClipName = clips[0]?.name || "default";
    } else if (meta?.defaultClip && playClip(meta.defaultClip)) {
      return meta;
    } else {
      duration = meta?.duration || 2.25;
      actions = [];
      activeClipName = "rest";
    }

    setFrame(1);
    return meta;
  }

  function resetAllBonesToBindPose() {
    const visited = new Set();
    for (const entry of boneMap.values()) {
      if (visited.has(entry.bone)) continue;
      visited.add(entry.bone);
      entry.bone.position.copy(entry.restPos);
      entry.bone.quaternion.copy(entry.restQuat);
    }
    for (const [rigObj, s] of standaloneRigInitialScales.entries()) {
      rigObj.scale.copy(s);
    }
    for (const entries of standaloneBones.values()) {
      for (const entry of entries) {
        entry.bone.position.copy(entry.restPos);
        entry.bone.quaternion.copy(entry.restQuat);
      }
    }
  }

  function resetAllMorphs() {
    for (const m of [bodyMesh, browMesh, lidsMesh, ...standaloneMorphMeshes]) {
      if (m && m.morphTargetInfluences) {
        m.morphTargetInfluences.fill(0);
      }
    }
  }

  function applyStandaloneMorphTargets(face, mouth) {
    if (!standaloneMorphMeshes.length) return;
    const clamp01 = (v) => Math.max(0, Math.min(1, v || 0));
    const f = face || {};
    const m = mouth || {};
    const amt = (...keys) => Math.min(1, keys.reduce((s, k) => s + (m[k] || 0), 0));

    const gx = (f.eyeLookX ?? 0) / 0.048;
    const gy = (f.eyeLookY ?? 0) / 0.040;
    const btl = f.eyesClosed ? 0 : (f.blinkTopL ?? 1);
    const btr = f.eyesClosed ? 0 : (f.blinkTopR ?? 1);
    const bbl = f.blinkBotL ?? 0.9;
    const bbr = f.blinkBotR ?? 0.9;
    const closedL = clamp01(1 - btl);
    const closedR = clamp01(1 - btr);
    const lowerL = clamp01(1 - bbl / 0.9);
    const lowerR = clamp01(1 - bbr / 0.9);
    const mood = f.mood || "neutral";
    const inten = f.intensity ?? 1.0;

    const mOpen = Math.min(1, amt("Jaw Open", "Mouth A", "Quiver") + 0.5 * amt("Mouth E", "Jaw Mid", "Mouth L") + 0.25 * amt("Mouth TD", "Mouth I"));
    const mLaugh = amt("Laugh", "Tertawa");
    const mO = Math.min(1, amt("Mouth O") + 0.75 * amt("Mouth U"));
    const mSnarl = Math.min(1, amt("Snarl", "Grin") + (mood === "angry" ? 0.45 * inten : 0));
    const mFrown = Math.min(1, amt("Frown") + (mood === "sad" || mood === "cry" ? 0.4 * inten : 0));
    const mSmile = amt("Smile", "Smirk.L", "Smirk.R");

    const anyEye = Math.abs(gx) > 0.02 || Math.abs(gy) > 0.02 || closedL > 0.04 || closedR > 0.04 ||
      lowerL > 0.04 || lowerR > 0.04 || mood === "fear" || (f.sparkle ?? 0) > 0.02 ||
      (f.squntL ?? 0) > 0.04 || (f.squntR ?? 0) > 0.04;
    const anyMouth = Math.max(mOpen, mLaugh, mO, mSnarl, mFrown, mSmile) > 0.03;

    const bLift = clamp01((f.browLift ?? 0) / 0.018);
    const bDrop = clamp01(-(f.browLift ?? 0) / 0.014);
    const bAngry = clamp01(-(f.browTilt ?? 0) / 0.028);
    const bSad = clamp01((f.browTilt ?? 0) / 0.024);
    const bAsym = (f.browAsym ?? 0) / 0.016;

    const weights = {
      EyeActive: anyEye ? 1 : 0,
      LookLeft: clamp01(-gx),
      LookRight: clamp01(gx),
      LookUp: clamp01(gy),
      LookDown: clamp01(-gy),
      PupilShrink: mood === "fear" ? clamp01(inten) : 0,
      EyeSparkle: clamp01(f.sparkle ?? 0),
      BlinkTop_L: closedL > 0.45 ? clamp01((closedL - 0.45) / 0.55) : 0,
      BlinkTop_R: closedR > 0.45 ? clamp01((closedR - 0.45) / 0.55) : 0,
      HalfLidTop_L: closedL <= 0.45 ? clamp01(closedL / 0.45) : clamp01(1 - (closedL - 0.45) / 0.55),
      HalfLidTop_R: closedR <= 0.45 ? clamp01(closedR / 0.45) : clamp01(1 - (closedR - 0.45) / 0.55),
      BlinkBot_L: lowerL,
      BlinkBot_R: lowerR,
      LidAngry: mood === "angry" ? clamp01(inten) : 0,
      LidSad: (mood === "sad" || mood === "cry") ? clamp01(inten) : 0,
      LidHappy: (mood === "laugh" || mood === "shy") ? clamp01(inten * 0.85) : 0,
      Tears: mood === "cry" ? clamp01(inten) : 0,
      Blush: mood === "shy" ? clamp01(inten) : mood === "laugh" ? clamp01(inten * 0.5) : 0,
      MouthActive: anyMouth ? 1 : 0,
      MouthOpen: (mLaugh > 0.2 || mO > 0.2 || mSnarl > 0.2) ? 0 : mOpen,
      MouthLaugh: mLaugh,
      MouthO: mO,
      MouthSnarl: mSnarl,
      MouthFrown: mFrown * (1 - 0.5 * mOpen),
      SmileSmall: (mOpen > 0.1 || mLaugh > 0.1 || mO > 0.1 || mSnarl > 0.1 || mFrown > 0.1) ? 0 : mSmile,
      BrowLift_L: clamp01(bLift + Math.max(0, bAsym)),
      BrowLift_R: clamp01(bLift + Math.max(0, -bAsym)),
      BrowDrop_L: clamp01(bDrop + Math.max(0, -bAsym)),
      BrowDrop_R: clamp01(bDrop + Math.max(0, bAsym)),
      BrowAngry_L: bAngry,
      BrowAngry_R: bAngry,
      BrowSad_L: bSad,
      BrowSad_R: bSad,
    };

    for (const mesh of standaloneMorphMeshes) {
      const dict = mesh.morphTargetDictionary;
      const inf = mesh.morphTargetInfluences;
      if (!dict || !inf) continue;
      for (const [k, v] of Object.entries(weights)) {
        if (k in dict) inf[dict[k]] = v;
      }
    }
  }

  function setMorph(mesh, keyName, val) {
    if (!mesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
    const idx = mesh.morphTargetDictionary[keyName];
    if (idx !== undefined) mesh.morphTargetInfluences[idx] = val;
  }

  function getMorph(mesh, keyName) {
    if (!mesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return 0;
    const idx = mesh.morphTargetDictionary[keyName];
    return idx !== undefined ? mesh.morphTargetInfluences[idx] : 0;
  }

  function applyFaceControls(face) {
    eyeLookUniform.value.set(face.eyeLookX ?? 0, face.eyeLookY ?? 0);
    pupilScaleUniform.value = face.pupilScale ?? 1.0;
    eyeSparkleUniform.value = face.sparkle ?? 0.0;
    wateryUniform.value = face.watery ?? 0.0;
    lidTiltLUniform.value = face.lidTiltL ?? face.lidTilt ?? 0.0;
    lidTiltRUniform.value = -(face.lidTiltR ?? face.lidTilt ?? 0.0);
    setMorph(bodyMesh, "Smile", face.smile ?? 0);
    setMorph(bodyMesh, "Sad", face.sad ?? 0);
    setMorph(bodyMesh, "Mouth A", face.mouthA ?? 0);
    setMorph(bodyMesh, "Mouth A2", face.mouthA2 ?? 0);
    setMorph(bodyMesh, "Mouth I", face.mouthI ?? 0);
    setMorph(bodyMesh, "Mouth U", face.mouthU ?? 0);
    setMorph(bodyMesh, "Mouth E", face.mouthE ?? 0);
    setMorph(bodyMesh, "Mouth O", face.mouthO ?? 0);
    setMorph(bodyMesh, "MouthWide", face.mouthWide ?? 0);
    setMorph(bodyMesh, "MouthClose", face.mouthClose ?? 0);
    setMorph(bodyMesh, "TeethDown", face.teethDown ?? 0);
    setMorph(bodyMesh, "TeethHide", face.teethHide ?? 0);
    setMorph(bodyMesh, "TeethBottomUp", face.teethBottomUp ?? 0);

    setMorph(browMesh, "BrowHappy", face.browHappy ?? 0);
    setMorph(browMesh, "BrowSad", face.browSad ?? 0);
    setMorph(browMesh, "BrowMad", face.browMad ?? 0);

    if (face.eyesClosed) {
      setMorph(lidsMesh, "BlinkTopL", 0.0);
      setMorph(lidsMesh, "BlinkTopR", 0.0);
      setMorph(lidsMesh, "BlinkBottomL", 0.0);
      setMorph(lidsMesh, "BlinkBottomR", 0.0);
    } else {
      setMorph(lidsMesh, "BlinkTopL", face.blinkTopL ?? face.blinkTop ?? 1.0);
      setMorph(lidsMesh, "BlinkTopR", face.blinkTopR ?? face.blinkTop ?? 1.0);
      setMorph(lidsMesh, "BlinkBottomL", face.blinkBotL ?? face.blinkBot ?? 0.9);
      setMorph(lidsMesh, "BlinkBottomR", face.blinkBotR ?? face.blinkBot ?? 0.9);
    }
    setMorph(lidsMesh, "SquntL", face.squntL ?? 0);
    setMorph(lidsMesh, "SquntR", face.squntR ?? 0);

    if (meta?.rigType === "halo_cat") {
      const cryAmount = face.cry ?? 0;
      const smile = face.eyesClosed || face.lid ? 1.0 : 0.0;
      const topL = face.blinkTopL ?? face.blinkTop ?? 1.0;
      const topR = face.blinkTopR ?? face.blinkTop ?? 1.0;
      const botL = face.blinkBotL ?? face.blinkBot ?? 0.9;
      const botR = face.blinkBotR ?? face.blinkBot ?? 0.9;

      if (meta?.eyeShader === "popo_expressive" || meta?.eyeShader === "halo_expressive") {
        // Drive Bingo/Bluey-style sliding Upper & Lower eyelids directly in eye & rim shaders!
        const closeTopL = Math.max(0, Math.min(1, 1.0 - topL));
        const closeTopR = Math.max(0, Math.min(1, 1.0 - topR));
        const closeBotL = Math.max(0, Math.min(1, (0.9 - botL) / 0.9));
        const closeBotR = Math.max(0, Math.min(1, (0.9 - botR) / 0.9));
        topCloseLUniform.value = smile > 0.5 ? 0 : closeTopL;
        topCloseRUniform.value = smile > 0.5 ? 0 : closeTopR;
        botCloseLUniform.value = smile > 0.5 ? 0 : closeBotL;
        botCloseRUniform.value = smile > 0.5 ? 0 : closeBotR;
        squintLUniform.value = smile > 0.5 ? 0 : (face.squntL ?? closeBotL * 0.45);
        squintRUniform.value = smile > 0.5 ? 0 : (face.squntR ?? closeBotR * 0.45);
        smileLidUniform.value = smile;
        blinkCoverUniform.value = 0.0;
        // Keep eyeball un-squished so Bingo-style flat lids slice cleanly across the oval eye
        for (const m of [...haloMataL, ...haloLashL]) {
          setMorph(m, "Squint.L", 0);
          setMorph(m, "Lid.L", 0);
          setMorph(m, "Blink.L", 0);
        }
        for (const m of [...haloMataR, ...haloLashR]) {
          setMorph(m, "Squint.R", 0);
          setMorph(m, "Lid.R", 0);
          setMorph(m, "Blink.R", 0);
        }
        for (const m of haloLashL) {
          if (m.userData.restY !== undefined) m.position.y = m.userData.restY - (smile > 0.5 ? 0 : closeTopL) * 0.24;
        }
        for (const m of haloLashR) {
          if (m.userData.restY !== undefined) m.position.y = m.userData.restY - (smile > 0.5 ? 0 : closeTopR) * 0.24;
        }
        // Hide Naoki's separate upper-lash Kelopak curve whenever shader upper lid or smile-lid is active (no double line!)
        for (const m of haloKelopakL) m.visible = smile < 0.25 && closeTopL <= 0.02;
        for (const m of haloKelopakR) m.visible = smile < 0.25 && closeTopR <= 0.02;
      } else {
        const vL = Math.max(1.0 - topL, Math.max(0, 0.9 - botL) * 0.55);
        const vR = Math.max(1.0 - topR, Math.max(0, 0.9 - botR) * 0.55);
        const wL = computeHaloEyelidWeights(vL, smile);
        const wR = computeHaloEyelidWeights(vR, smile);

        for (const m of [...haloMataL, ...haloLashL]) {
          setMorph(m, "Squint.L", wL.squint);
          setMorph(m, "Lid.L", wL.lid);
          setMorph(m, "Blink.L", wL.blink);
        }
        for (const m of [...haloMataR, ...haloLashR]) {
          setMorph(m, "Squint.R", wR.squint);
          setMorph(m, "Lid.R", wR.lid);
          setMorph(m, "Blink.R", wR.blink);
        }
        smileLidUniform.value = smile;
        blinkCoverUniform.value = face.eyesClosed ? 0.0 : Math.max(wL.blink, wR.blink);
      }

      const jaw = Math.max(0, Math.min(1, Math.max(face.mouthA ?? 0, face.mouthO ?? 0, face.mouthA2 ?? 0)));
      const jawMid = Math.max(0, Math.min(1, Math.min(jaw / 0.5, (1.0 - jaw) / 0.5)));
      const jawOpen = Math.max(0, Math.min(1, (jaw - 0.5) / 0.5));
      for (const m of haloMouthCavity) {
        setMorph(m, "Jaw Mid", jawMid);
        setMorph(m, "Jaw Open", jawOpen);
        setMorph(m, "Tertawa", jaw);
      }

      const browHappy = face.browHappy ?? 0;
      const browSad = Math.max(face.browSad ?? 0, cryAmount);
      const browMad = face.browMad ?? 0;
      const browSadGain = Number(meta?.npr?.browSadGain) > 0 ? Number(meta.npr.browSadGain) : 1;
      for (const [bName, sign, suf] of [
        ["Brow.L", 1, "L"],
        ["Brow.R", -1, "R"],
      ]) {
        const bEntry = boneMap.get(bName) ?? boneMap.get(bName.replace(/\./g, "")) ?? null;
        if (!bEntry) continue;
        const bh = face[`browHappy${suf}`] ?? browHappy;
        const bs = face[`browSad${suf}`] ?? browSad;
        const bm = face[`browMad${suf}`] ?? browMad;
        const browLift = bh * 0.15 + bs * 0.08 - bm * 0.055 + cryAmount * 0.064;
        const browTilt = bh * 0.22 - bs * 0.38 * browSadGain + bm * 0.34;
        bEntry.bone.position.set(bEntry.restPos.x, bEntry.restPos.y + browLift, bEntry.restPos.z);
        tmpEuler.set(0, 0, sign * browTilt, "ZYX");
        tmpQuat.setFromEuler(tmpEuler);
        bEntry.bone.quaternion.copy(bEntry.restQuat).multiply(tmpQuat);
      }
    }
  }

  function applyMouth(frame, face, pose = null) {
    if (!meta?.mouthShapes) return;
    const jaw = face ? Math.max(face.mouthA ?? 0, face.mouthA2 ?? 0, face.mouthO ?? 0)
      : sampleScalarAtFrame(meta.jawKeys, frame, 0);
    const rawWeights = emotionalMouth(mouthControl ?? {face}, jaw, mouthControl?.seconds ?? currentTime, pose);
    const weights = normalizeMouthMorphWeights(rawWeights);
    for (const mesh of haloMouthCavity) {
      for (const key of meta.mouthShapes) setMorph(mesh, key, weights[key] ?? 0);
    }
  }

  function applyPopoEyes(pose) {
    const { gaze, lids, blink, smile, gain } = pose;
    eyeLookUniform.value.x = THREE.MathUtils.clamp(eyeLookUniform.value.x + gaze[0]/1000, -.05,.05);
    eyeLookUniform.value.y = THREE.MathUtils.clamp(eyeLookUniform.value.y - gaze[1]/1000, -.043,.043);
    const keepSmile = ["laugh","joy","shy"].includes(pose.name);
    const baked = smileLidUniform.value * (keepSmile ? 1 : 1-gain);
    smileLidUniform.value = Math.max(smile,baked);
    const lower = Math.max(lids[2], blink*.87);
    topCloseLUniform.value = Math.max(lids[0], blink);
    topCloseRUniform.value = Math.max(lids[1], blink);
    botCloseLUniform.value = botCloseRUniform.value = lower;
    squintLUniform.value = squintRUniform.value = lower*.48;
    for (const lash of haloLashL) lash.position.y -= topCloseLUniform.value*.23;
    for (const lash of haloLashR) lash.position.y -= topCloseRUniform.value*.23;
  }

  function updateIntroBgCrop() {
    if (sceneMode === "shot05_doorway") return;
    const img = compUniforms.tBgTex.value?.image;
    if (compUniforms.uBgMode.value === 1 && img && img.width > 0 && img.height > 0) {
      const c = computeCoverBgCrop(camera.aspect, img.width / img.height);
      compUniforms.uBgCrop.value.set(c.uMin, c.vMin, c.uSpan, c.vSpan);
    } else {
      compUniforms.uBgCrop.value.set(0, 0, 1, 1);
    }
  }

  // Apply the original Hand.L/R channels after the GLB mixer unless a
  // manual pose or the extreme-expression player has taken control.
  const fingerEuler = new THREE.Euler();
  const fingerQuat = new THREE.Quaternion();
  function applyFingerRig(seconds) {
    if (!boneMap.has("FingerThumb1L")) return;
    const rig = meta?.fingerRig;
    const paw = rig === "v3-paw";
    for (const side of ["L", "R"]) {
      const pose = handPoseOverride ?? (paw ? samplePawTrack(pawTracks, activeClipName, side, seconds) : null);
      const state = resolveFingerState(pose, rig) || fingerPreset("Terbuka", rig);
      const point = paw ? pawPointAmount(state) : 0;
      const sign = side === "L" ? 1 : -1;
      for (const name of FINGER_NAMES) {
        const { curl, spread } = state[name];
        const degs = fingerCurlDegrees(name, curl);
        for (const seg of [1, 2]) {
          const entry = boneMap.get(`Finger${name}${seg}${side}`);
          if (!entry) continue;
          // The shared clips bake constant translations from the old rig.
          // Keep each knuckle anchored to the character's own bind pose.
          if (paw) {
            entry.bone.position.copy(entry.restPos);
            if (name === "Index" && seg === 1) entry.bone.scale.y = 1 + 0.30 * point;
          }
          fingerEuler.set(
            // Blender XYZ = Three ZYX. Both paw rolls share local X,
            // only the lateral (Z) rotation is mirrored across hands.
            (paw ? -1 : sign) * THREE.MathUtils.degToRad(degs[seg - 1]),
            0,
            seg === 1 ? (paw ? -sign : sign) * THREE.MathUtils.degToRad(spread) : 0,
            paw ? "ZYX" : "XYZ",
          );
          fingerQuat.setFromEuler(fingerEuler);
          entry.bone.quaternion.copy(entry.restQuat).multiply(fingerQuat);
        }
      }
    }
  }

  function applyStateAtTime(t) {
    popoRig?.restore();
    const activeDur = sceneMode === "shot05_doorway" ? SHOT05_BINGO_SCENE.duration : duration;
    currentTime = ((t % activeDur) + activeDur) % activeDur;
    const evalTime = playing ? quantizeSteppedTime(currentTime, nprConfig.steppedFps) : currentTime;
    const fps = sceneMode === "shot05_doorway" ? SHOT05_BINGO_SCENE.fps : meta?.fps || 24;
    const frame = 1 + evalTime * fps;
    const pr = renderer.getPixelRatio();
    const isHaloCat = meta?.rigType === "halo_cat";
    const flatFace = flatFaceLayers.size ? flatNaokiExpression(manualFace, directMouthOverride) : null;
    if (flatFace) {
      // GLTFLoader normalizes node names. Material labels keep spaces intact.
      for (const [mesh, label] of flatFaceLayers) {
        // r9: garis kelopak atas hanya saat mata terbuka; saat terpejam
        // garis tawa/tangis tunggal yang tampil (bukan alis ganda).
        mesh.visible = label.startsWith("Air mata") ? flatFace.tears
          : label.startsWith("Garis kelopak") ? !flatFace.lid
          : label === flatFace.lid;
      }
      for (const eye of [...haloMataL, ...haloMataR]) eye.visible = !flatFace.lid;
    }

    if (sceneMode === "shot05_doorway") {
      // 100% Procedural JS Storyboard Director on foyer_entryway_bg_1796987106783.jpg!
      const st = evaluateShot05Bingo(evalTime);
      resetAllBonesToBindPose();
      resetAllMorphs();

      // Apply procedural bone rotations relative to exact bind-pose rest transforms
      for (const [rawName, rawRotDeg] of Object.entries(st.bones)) {
        const mappedBone = isHaloCat ? mapBingoBoneToHalo(rawName, rawRotDeg) : { name: rawName, rotDeg: rawRotDeg };
        const entry = boneMap.get(mappedBone.name) || boneMap.get(mappedBone.name.replace(/\./g, ""));
        if (!entry) continue;
        tmpEuler.set(
          THREE.MathUtils.degToRad(mappedBone.rotDeg[0]),
          THREE.MathUtils.degToRad(mappedBone.rotDeg[1]),
          THREE.MathUtils.degToRad(mappedBone.rotDeg[2]),
          "ZYX",
        );
        tmpQuat.setFromEuler(tmpEuler);
        entry.bone.quaternion.copy(entry.restQuat).multiply(tmpQuat);
      }
      if (isHaloCat) {
        const gazeEntry = boneMap.get("Gaze");
        if (gazeEntry) {
          gazeEntry.bone.position.set(
            gazeEntry.restPos.x + (st.gaze?.x || 0) * 1.4,
            gazeEntry.restPos.y + (st.gaze?.y || 0) * 1.4,
            gazeEntry.restPos.z,
          );
        }
      }

      // Apply procedural Hips vertical lift/drop (hipsLoc[2] = world +Y up in glTF!)
      const hipsEntry = boneMap.get("Hips");
      if (hipsEntry) {
        hipsEntry.bone.position.set(
          hipsEntry.restPos.x + st.hipsLoc[0],
          hipsEntry.restPos.y + st.hipsLoc[2],
          hipsEntry.restPos.z + st.hipsLoc[1],
        );
      }

      // Update background UV crop for Cut 1 (Close-Up) vs Cut 2 (Wide Foyer)
      const { zoom, focusX, focusY } = st.camera;
      const halfW = SHOT05_BINGO_SCENE.width / (2 * zoom);
      const halfH = SHOT05_BINGO_SCENE.height / (2 * zoom);
      const uMin = (focusX - halfW) / SHOT05_BINGO_SCENE.width;
      const uSpan = (2 * halfW) / SHOT05_BINGO_SCENE.width;
      const vTop = 1 - (focusY - halfH) / SHOT05_BINGO_SCENE.height;
      const vSpan = (2 * halfH) / SHOT05_BINGO_SCENE.height;
      const vMin = vTop - vSpan;
      compUniforms.uBgCrop.value.set(uMin, vMin, uSpan, vSpan);
      compUniforms.uDoorOcclusion.value = 1;
      compUniforms.uOutlinePx.value = baseOutlinePx * outlineGain * (0.68 + 0.32 * zoom) * pr;

      // Project pixel coordinates (st.x, st.y, st.scale) cleanly into Three.js camera frustum
      const mapped = mapBgPixelToThreeWorld(st.x, st.y, st.scale, st.camera, {
        dist: camera.position.z,
        fovDeg: camera.fov,
        aspect: camera.aspect,
        centerY: 1.44,
      });
      pivot.position.set(mapped.worldX + userPosX, mapped.worldY + userPosY, 0);
      pivot.scale.setScalar(mapped.worldScale * userScaleMul);
      pivot.rotation.y = THREE.MathUtils.degToRad(st.yawDeg + userYawOffsetDeg);

      // Apply procedural face & gaze (or manual override)
      if (manualFace) {
        applyFaceControls(flatFace ? { ...manualFace, ...flatFace } : manualFace);
      } else {
        applyFaceControls({
          ...st.face,
          eyeLookX: st.gaze.x,
          eyeLookY: st.gaze.y,
        });
        smileLidUniform.value = (st.face.blinkTopL ?? 1.0) < 0.25 ? 1.0 : 0.0;
        blinkCoverUniform.value = 0.0;
      }

      applyMouth(frame, manualFace ?? st.face);
      const topL = getMorph(lidsMesh, "BlinkTopL");
      const topR = getMorph(lidsMesh, "BlinkTopR");
      const isClosed = manualFace ? Boolean(manualFace.eyesClosed) : topL < 0.18 && topR < 0.18;
      if (eyeRingsMesh) eyeRingsMesh.visible = isClosed;
      if (closedSmileMesh) closedSmileMesh.visible = isClosed;

      // Grounded flat mahogany contact shadow tracks hop height cleanly
      const sh = computeCelShadowTransform(0, Math.max(0, st.hipsLoc[2]));
      shadowMesh.position.set(0, -0.024, 0.02);
      shadowMesh.scale.set(sh.scaleX * 1.15, 1.0, sh.scaleZ * 1.15);

      if (onFrameCallback) onFrameCallback(frame, currentTime, st.camera.cutLabel);
      return;
    }

    // --- Default "intro_clip" mode (GLB AN_Bingo_IntroDance) ---
    updateIntroBgCrop();
    compUniforms.uDoorOcclusion.value = 0;
    compUniforms.uOutlinePx.value = baseOutlinePx * outlineGain * pr;
    pivot.position.set(userPosX, userPosY, 0);
    pivot.scale.setScalar(userScaleMul);
    pivot.rotation.y = THREE.MathUtils.degToRad(userYawOffsetDeg);

    if (prevManualBoneKeys.length > 0) {
      for (const bName of prevManualBoneKeys) {
        const entry = boneMap.get(bName) || boneMap.get(bName.replace(/\./g, ""));
        if (entry) entry.bone.quaternion.copy(entry.restQuat);
      }
      prevManualBoneKeys = [];
    }
    const hasBakedJahil = actions.some((a) => a.getClip()?.tracks?.some((t) => /mixamorig.*quaternion$/i.test(t.name)));
    const isStandalone = meta?.rigType === "naoki_standalone_pbr" && standaloneBones.size > 0;
    const isJahilPerf = isStandalone && activeClipName === "Senyum ke Jahil Asli" && !hasBakedJahil;
    if (isStandalone) {
      for (const entries of standaloneBones.values()) {
        for (const entry of entries) {
          entry.bone.position.copy(entry.restPos);
          entry.bone.quaternion.copy(entry.restQuat);
        }
      }
    }
    if (mixer && (actions.length > 0 || faceLayerAction)) {
      const jahilPerf = isJahilPerf ? evaluateNaokiJahilPerformance(evalTime, duration) : null;
      for (const act of actions) {
        act.time = jahilPerf ? jahilPerf.clipTime : evalTime;
      }
      if (faceLayerAction) {
        const fDur = Math.max(0.1, faceLayerAction.getClip()?.duration || 2.0);
        faceLayerAction.time = evalTime % fDur;
      }
      mixer.update(0);
      if (jahilPerf) {
        const hipEntries = standaloneBones.get("mixamorigHips");
        if (hipEntries) {
          const [hx, hy, hz] = jahilPerf.hipsOffset;
          for (const entry of hipEntries) {
            entry.bone.position.set(entry.restPos.x + hx, entry.restPos.y + hy, entry.restPos.z + hz);
          }
        }
        for (const [bName, deg] of Object.entries(jahilPerf.bones)) {
          const entries = standaloneBones.get(bName.replace(/:/g, "").replace(/_\d+$/, ""));
          if (!entries) continue;
          tmpEuler.set(
            THREE.MathUtils.degToRad(deg[0] || 0),
            THREE.MathUtils.degToRad(deg[1] || 0),
            THREE.MathUtils.degToRad(deg[2] || 0),
            "ZYX",
          );
          tmpQuat.setFromEuler(tmpEuler);
          for (const entry of entries) {
            entry.bone.quaternion.copy(entry.restQuat).multiply(tmpQuat);
          }
        }
      }
    }
    applyFingerRig(evalTime);
    if (manualBonesOverride) {
      const nextKeys = [];
      for (const [bName, deg] of Object.entries(manualBonesOverride)) {
        if (!Array.isArray(deg) || deg.length < 3) continue;
        tmpEuler.set(
          THREE.MathUtils.degToRad(deg[0] || 0),
          THREE.MathUtils.degToRad(deg[1] || 0),
          THREE.MathUtils.degToRad(deg[2] || 0),
          "ZYX",
        );
        tmpQuat.setFromEuler(tmpEuler);
        const entry = boneMap.get(bName) || boneMap.get(bName.replace(/\./g, "")) || boneMap.get(bName.replace(/:/g, ""));
        if (entry) {
          nextKeys.push(bName);
          entry.bone.quaternion.copy(entry.restQuat).multiply(tmpQuat);
        } else if (isStandalone) {
          const entries = standaloneBones.get(bName.replace(/:/g, "").replace(/_\d+$/, ""));
          if (entries) {
            for (const sEntry of entries) {
              sEntry.bone.quaternion.copy(sEntry.restQuat).multiply(tmpQuat);
            }
          }
        }
      }
      prevManualBoneKeys = nextKeys;
    }

    if (manualFace) {
      applyFaceControls(flatFace ? { ...manualFace, ...flatFace } : manualFace);
    } else {
      pupilScaleUniform.value = 1.0;
      eyeSparkleUniform.value = 0.0;
      wateryUniform.value = 0.0;
      lidTiltLUniform.value = 0.0;
      lidTiltRUniform.value = 0.0;
      const usingBlueyFace = Boolean(activeClipName?.startsWith("BLUEY_") || activeFaceLayerClip?.startsWith("FACE_"));
      if (meta?.eyeLookKeys) {
        const g = sampleEyeLookAtFrame(meta.eyeLookKeys, frame);
        eyeLookUniform.value.set(g.x, g.y);
      } else if (usingBlueyFace) {
        const gazeEntry = boneMap.get("Gaze");
        if (gazeEntry) {
          eyeLookUniform.value.set(
            (gazeEntry.bone.position.x - gazeEntry.restPos.x) / 0.035,
            (gazeEntry.bone.position.y - gazeEntry.restPos.y) / 0.035,
          );
        }
      }
      smileLidUniform.value = meta?.smileLidKeys ? sampleScalarAtFrame(meta.smileLidKeys, frame, 0) : 0;
      blinkCoverUniform.value = meta?.blinkCoverKeys ? sampleScalarAtFrame(meta.blinkCoverKeys, frame, 0) : 0;
      const readEyeMorph = (meshes, key) => {
        for (const m of meshes) {
          const idx = m.morphTargetDictionary?.[key];
          if (idx !== undefined && m.morphTargetInfluences) return m.morphTargetInfluences[idx] || 0;
        }
        return 0;
      };
      if (usingBlueyFace) {
        topCloseLUniform.value = readEyeMorph(haloMataL, "Blink.L");
        topCloseRUniform.value = readEyeMorph(haloMataR, "Blink.R");
        botCloseLUniform.value = readEyeMorph(haloMataL, "Lid.L");
        botCloseRUniform.value = readEyeMorph(haloMataR, "Lid.R");
        squintLUniform.value = readEyeMorph(haloMataL, "Squint.L");
        squintRUniform.value = readEyeMorph(haloMataR, "Squint.R");
      } else {
        topCloseLUniform.value = 0;
        topCloseRUniform.value = 0;
        botCloseLUniform.value = 0;
        botCloseRUniform.value = 0;
        squintLUniform.value = 0;
        squintRUniform.value = 0;
      }
      for (const m of [...haloLashL, ...haloLashR]) {
        if (m.userData.restY !== undefined) m.position.y = m.userData.restY;
      }
      for (const m of [...haloKelopakL, ...haloKelopakR]) {
        m.visible = smileLidUniform.value < 0.25;
      }
      if (!humanShapes.length && !isHaloCat && meta?.rigType !== "naoki_standalone_pbr" && frame >= 80 && frame <= 105) {
        setMorph(bodyMesh, "Mouth A", 0.72);
        setMorph(bodyMesh, "Mouth A2", 0.58);
        setMorph(bodyMesh, "MouthWide", 0.45);
        setMorph(bodyMesh, "Smile", 0.45);
      }
    }

    const pose = popoRig && !manualFace && mouthControl?.acting
      ? popoExpression({...mouthControl.acting, seconds:mouthControl.seconds ?? currentTime}) : null;
    if (pose) {
      popoRig.apply(pose);
      applyPopoEyes(pose);
    }
    if (!humanShapes.length && meta?.rigType !== "naoki_standalone_pbr") applyMouth(frame, manualFace, pose);
    let activeMouthWeights = null;
    if (!humanShapes.length && directMouthOverride) {
      activeMouthWeights = flatFace?.mouth ?? directMouthOverride;
      const gltfWeights = normalizeMouthMorphWeights(activeMouthWeights);
      for (const mesh of haloMouthCavity) {
        if (!mesh.morphTargetDictionary || !mesh.morphTargetInfluences) continue;
        for (const [k, idx] of Object.entries(mesh.morphTargetDictionary)) {
          mesh.morphTargetInfluences[idx] = gltfWeights[k] ?? 0;
        }
      }
    }
    if (blueyMouthMesh && blueyMouthCtx && blueyMouthTex) {
      const use2DMouth = Boolean(blueyMouthEnabled);
      blueyMouthMesh.visible = use2DMouth;
      for (const m of [...haloMouthCavity, ...haloStaticMouthMeshes]) m.visible = !use2DMouth;
      if (use2DMouth) {
        const w = activeMouthWeights || (() => {
          const out = {};
          const m = haloMouthCavity[0];
          if (m?.morphTargetDictionary && m?.morphTargetInfluences) {
            for (const [k, idx] of Object.entries(m.morphTargetDictionary)) out[k] = m.morphTargetInfluences[idx] || 0;
          }
          return out;
        })();
        const key = Object.entries(w).map(([k, v]) => `${k}:${Number(v || 0).toFixed(3)}`).join("|") + "|" + blueyMouthInk;
        if (key !== blueyMouthLastKey) {
          blueyMouthLastKey = key;
          drawBlueyMouth2D(
            blueyMouthCtx,
            blueyMouthCanvas.width,
            blueyMouthCanvas.height,
            w,
            blueyMouthInk,
          );
          blueyMouthTex.needsUpdate = true;
        }
      }
    }
    if (!humanShapes.length && !meshyBody && handPoseOverride) {
      for (const mesh of haloArmMeshes) {
        for (const k of ["Kepal", "Buka", "Tunjuk", "Genggam"]) {
          setMorph(mesh, k, handPoseOverride?.[k] ?? 0);
        }
      }
    }
    const hasBlinkKey = Boolean(lidsMesh?.morphTargetDictionary && "BlinkTopL" in lidsMesh.morphTargetDictionary);
    const topOpen = getMorph(lidsMesh, "BlinkTopL");
    const closedByTimeline = frame >= 56.5 && frame <= 112.5;
    const isClosed = manualFace
      ? Boolean(manualFace.eyesClosed)
      : hasBlinkKey
        ? topOpen < 0.25
        : closedByTimeline;
    if (eyeRingsMesh) eyeRingsMesh.visible = isClosed;
    if (closedSmileMesh) closedSmileMesh.visible = isClosed;

    meshyBody?.updateExpression?.(activeClipName, evalTime / duration, evalTime, manualFace, directMouthOverride);
    if (standaloneMorphMeshes.length > 0 && (manualFace || directMouthOverride) && !embeddedStandaloneClipNames.has(activeClipName)) {
      applyStandaloneMorphTargets(manualFace, directMouthOverride);
    } else if (standaloneFaceUpdaters.length) {
      const isSculptedTongue = activeClipName === "Senyum ke Jahil Asli";
      for (const fn of standaloneFaceUpdaters) {
        if (isSculptedTongue) fn("rest", 0, 0, null, null);
        else fn(activeClipName || "rest", evalTime / duration, evalTime, manualFace, directMouthOverride);
      }
    }
    if (humanShapes.length) {
      const pose = naokiPerformance(activeClipName, evalTime / duration, evalTime,
        manualFace, directMouthOverride, handPoseOverride);
      const head = boneMap.get("Head").bone;
      const view = head.worldToLocal(camera.position.clone()).normalize();
      for (const mesh of humanShapes) {
        const dict = mesh.morphTargetDictionary;
        const values = "Laugh" in dict ? pose.lips : "Kepal" in dict ? pose.hands :
          pose.eyes[mesh.name.endsWith("R") ? "R" : "L"];
        for (const [key, index] of Object.entries(dict)) mesh.morphTargetInfluences[index] = values[key] ?? 0;
        if ("Profile" in dict) {
          const near = view.x * (mesh.name.endsWith("R") ? -1 : 1);
          mesh.visible = near > -.86 || view.z > .5;
          mesh.morphTargetInfluences[dict.Profile] = THREE.MathUtils.smoothstep(near, .45, 1)
            * (1 - values.Blink - values.SmileLid - values.Squint);
        }
      }
    }
    if (hipsBone || rootBone) {
      const rx = rootBone ? rootBone.position.x : 0;
      const ry = rootBone ? rootBone.position.y : 0;
      const hx = hipsBone ? hipsBone.position.x : 0;
      const hy = hipsBone ? hipsBone.position.y - hipsRestPos.y : 0;
      const sh = computeCelShadowTransform(rx + hx, Math.max(0, ry + hy));
      const shadowScaleMul = isHaloCat ? 1.35 : 1.0;
      if (humanShapes.length) {
        const hip = hipsBone.position.clone().applyQuaternion(rootBone.quaternion).add(rootBone.position);
        shadowMesh.position.set(hip.x, -.008, hip.z);
      } else shadowMesh.position.set(sh.x, -0.024, 0.05);
      shadowMesh.scale.set(sh.scaleX * shadowScaleMul, 1.0, sh.scaleZ * shadowScaleMul);
    }

    if (onFrameCallback) onFrameCallback(frame, currentTime, "Intro Dance (GLB)");
  }

  // Showcase controls may update clip, eyes, mouth and hands together. Composite
  // only the final pose each RAF, keeping synchronous rendering for exporters.
  let dirty = false;
  function renderFrame() {
    if (batchFrames && rafId) {
      dirty = true;
      return;
    }
    drawFrame();
  }

  function drawFrame() {
    if (humanShapes.length && activeCameraPreset === "closeup") {
      const focus = boneMap.get("Head").bone.localToWorld(new THREE.Vector3(0, .535, .09));
      camera.position.x = focus.x;
      camera.position.y = focus.y + .03
        + Math.tan(THREE.MathUtils.degToRad(viewPitchDeg)) * Math.abs(camera.position.z);
      camera.lookAt(focus);
    }
    // 1. Render Mask + Depth target (ONLY outlined body/limb meshes, zero eyebrows/eyes/shadow!)
    const halo = meta?.rigType === "halo_cat";
    const time = playing ? quantizeSteppedTime(currentTime,nprConfig.steppedFps) : currentTime;
    const contact = meshyBody && contactPose(boneMap,characterRoot,activeClipName ?? "",time/duration,reachTarget);
    // Keep demonstration objects outside the animation mixer and camera bounds.
    const prop=contact?.kind && meshyBody.props[contact.kind];
    if (prop) {
      prop.position.copy(contact.prop);
      prop.scale.setScalar(contact.radius);
      if (contact.kind==="partner") {
        prop.scale.setScalar(.206);
        prop.position.y-=.24;
        prop.rotation.z=.12*Math.sin(2*Math.PI*time/duration);
      }
      characterRoot.add(prop);
    }
    const fitDance = meshyBody?.userData.originalMeshy && boneMap.has("UpperArmL") && /^AN_Mixamo_(GangnamStyle|MacarenaDance)$/.test(activeClipName);
    const selfRiggedMeshy = /^MESHY_(Rifle_Aim_Turn_Right|Sit_Thumbs_Up_Right|kettlebell_swing)$/.test(activeClipName ?? "");
    const restoreArms = fitDance ? fitNaokiDance(boneMap) : halo ? poseMeshyArms(
      boneMap, activeClipName ?? "", time / duration, manualFace?.intensity, !meshyBody,contact) : null;
    const restoreClearance = meshyBody?.userData.originalMeshy && !contact && !selfRiggedMeshy && !manualBonesOverride ? clearNaokiArms(boneMap) : null;
    const restoreWrists = halo && !selfRiggedMeshy ? softenRaisedWrists(boneMap) : null;
    meshyBody?.updateHands?.(activeClipName ?? "",time/duration,time,
      handPoseOverride ?? (reachTarget ? {Genggam:.78} : null));
    const savedVis = nonMaskObjects.map((o) => o.visible);
    shadowMesh.visible = false;
    for (const o of nonMaskObjects) o.visible = false;
    for (const [mesh, mMat] of maskMats.entries()) {
      mesh.material = mMat;
    }

    renderer.setRenderTarget(maskTarget);
    renderer.setClearColor(0x000000, 0.0);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);

    // 2. Render Beauty target (all visible Bingo meshes + flat cel oval shadow, transparent bg)
    const baseShadow = shadowMat.opacity;
    if (meshyBody?.visible) shadowMat.opacity *= .52;
    shadowMesh.visible = true;
    for (let i = 0; i < nonMaskObjects.length; i++) {
      nonMaskObjects[i].visible = savedVis[i];
    }
    for (const [mesh, bMat] of beautyMats.entries()) {
      mesh.material = bMat;
    }

    renderer.setRenderTarget(beautyTarget);
    renderer.setClearColor(0x000000, 0.0);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);

    shadowMat.opacity = baseShadow;
    if (prop) characterRoot.remove(prop);
    restoreWrists?.();
    restoreClearance?.();
    restoreArms?.();
    // 3. Final Screen-Space 2D Composite + Uniform Outline Pass
    renderer.setRenderTarget(null);
    renderer.render(compScene, compCam);
  }

  function tick(ts) {
    rafId = requestAnimationFrame(tick);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;
    if (playing && mixer) {
      applyStateAtTime(currentTime + dt * speed);
    }
    if (!batchFrames || playing || dirty) drawFrame();
    dirty = false;
  }

  function setFrame(frameNum) {
    const fps = sceneMode === "shot05_doorway" ? SHOT05_BINGO_SCENE.fps : meta?.fps || 24;
    const t = Math.max(0, (frameNum - 1) / fps);
    applyStateAtTime(t);
    renderFrame();
  }

  function setTime(seconds, mouth = mouthControl) {
    mouthControl = mouth;
    applyStateAtTime(Math.max(0, Number(seconds) || 0));
    renderFrame();
  }

  async function setSceneMode(mode) {
    sceneMode = mode === "shot05_doorway" ? "shot05_doorway" : "intro_clip";
    currentTime = 0;
    if (sceneMode === "shot05_doorway") {
      await setBackground("foyer");
      userScaleMul = 1.0;
      userPosX = 0;
      userPosY = 0;
      userYawOffsetDeg = 0;
    } else {
      await setBackground("bluey_sky");
    }
    applyStateAtTime(0);
    renderFrame();
  }

  function setPlaying(p) {
    playing = Boolean(p);
    lastTs = 0;
  }

  function setSpeed(s) {
    speed = Number(s) || 1.0;
  }

  function setOrbitYaw(deg) {
    userYawOffsetDeg = Number(deg) || 0;
    applyStateAtTime(currentTime);
    renderFrame();
  }

  function setOrbitPitch(deg) {
    viewPitchDeg = clampView(Number(deg) || 0, -25, 35);
    applyViewCamera();
    renderFrame();
  }

  function setViewZoom(z) {
    viewZoom = clampView(Number(z) || 1.0, 0.55, 3.0);
    applyViewCamera();
    renderFrame();
  }

  function resetView() {
    userYawOffsetDeg = 0;
    viewPitchDeg = 0;
    viewZoom = 1.0;
    applyViewCamera();
    applyStateAtTime(currentTime);
    renderFrame();
  }

  function getViewState() {
    return { yawDeg: userYawOffsetDeg, pitchDeg: viewPitchDeg, zoom: viewZoom };
  }

  function setTransform({ scale, posX, posY } = {}) {
    if (scale !== undefined) {
      userScaleMul = Math.max(0.2, Math.min(2.0, Number(scale) || 1.0));
    }
    if (posX !== undefined) {
      userPosX = Number(posX) || 0;
    }
    if (posY !== undefined) {
      userPosY = Number(posY) || 0;
    }
    applyStateAtTime(currentTime);
    renderFrame();
  }

  function setOutlineWidth(px) {
    baseOutlinePx = Math.max(0, Number(px) || 0);
    applyStateAtTime(currentTime);
    renderFrame();
  }

  function setManualFace(overrideObj) {
    if (!overrideObj && manualFace && flatFaceLayers.size) {
      // Clear the brow offsets before the clip takes control again.
      applyFaceControls({});
    }
    manualFace = overrideObj;
    applyStateAtTime(currentTime);
    renderFrame();
  }

  function setNprConfig({ cameraLensMm, steppedFps, eyebrowOutline } = {}) {
    if (cameraLensMm !== undefined) applyCameraLens(cameraLensMm);
    if (steppedFps !== undefined) nprConfig.steppedFps = Math.max(0, Number(steppedFps) || 0);
    if (eyebrowOutline !== undefined) {
      nprConfig.eyebrowOutline = Boolean(eyebrowOutline);
      syncEyebrowOutlineMode();
    }
    applyStateAtTime(currentTime);
    renderFrame();
  }

  async function setBackground(preset) {
    if (preset === "bluey_sky") {
      compUniforms.uBgMode.value = 0;
      shadowMat.color.setRGB(0.47, 0.70, 0.81);
      shadowMat.opacity = 0.78;
      renderFrame();
      return;
    }
    const urlMap = {
      foyer: SHOT05_BINGO_SCENE.background,
      living_room: "/project/showcase/backgrounds/living_room.jpg",
      garden: "/project/showcase/backgrounds/shot07_garden_lunch.png",
    };
    const url = urlMap[preset];
    if (!url) return;
    let tex = bgTexCache.get(url);
    if (!tex) {
      try {
        tex = await texLoader.loadAsync(url);
      } catch {
        tex = await texLoader.loadAsync(url).catch((e) => {
          throw new Error(e?.message || `Gagal memuat latar: ${url}`);
        });
      }
      tex.colorSpace = THREE.NoColorSpace; // keep sRGB bytes directly for composite shader
      bgTexCache.set(url, tex);
    }
    compUniforms.tBgTex.value = tex;
    compUniforms.uBgMode.value = 1;
    updateIntroBgCrop();
    // Warm mahogany floor contact shadow on illustrated room/garden sets
    shadowMat.color.setRGB(0.36, 0.21, 0.16);
    shadowMat.opacity = 0.36;
    renderFrame();
  }

  function resize() {
    const w = canvas.clientWidth || 1280;
    const h = canvas.clientHeight || 720;
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const rtw = Math.max(2, Math.floor(w * pr));
    const rth = Math.max(2, Math.floor(h * pr));
    beautyTarget.setSize(rtw, rth);
    maskTarget.setSize(rtw, rth);
    compUniforms.uResolution.value.set(rtw, rth);
    compUniforms.uOutlinePx.value = baseOutlinePx * outlineGain * pr;
    updateIntroBgCrop();
    if (activeCameraPreset && sceneMode !== "shot05_doorway") {
      setCameraPreset(activeCameraPreset);
      return;
    }
    renderFrame();
  }

  function start() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function dispose() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    beautyTarget.dispose();
    maskTarget.dispose();
    renderer.dispose();
  }

  function fetchClipLibraryCached(glbUrl) {
    if (!animLibraryCache.has(glbUrl)) {
      const loader = new GLTFLoader();
      const promise = loader.loadAsync(glbUrl).then((gltf) => {
        const map = new Map();
        for (const clip of gltf.animations || []) {
          map.set(clip.name, clip);
        }
        return map;
      }).catch((err) => {
        animLibraryCache.delete(glbUrl);
        throw err;
      });
      animLibraryCache.set(glbUrl, promise);
    }
    return animLibraryCache.get(glbUrl);
  }

  async function loadAnimationLibrary(glbUrl = "/project/showcase/animations/halo_clips_all.glb") {
    const [clipMap, hands] = await Promise.all([
      fetchClipLibraryCached(glbUrl),
      glbUrl === "/project/showcase/animations/halo_clips_all.glb"
        ? fetch("/project/showcase/animations/halo_hands.json").then(r => r.ok ? r.json() : null)
        : null,
    ]);
    pawTracks = hands;
    for (const [name, clip] of clipMap.entries()) {
      externalClips.set(name, clip);
    }
    return Array.from(externalClips.keys());
  }

  // Shared-library clips can carry tracks for nodes a simplified model lacks
  // (e.g. the mouth morph in naoki_remesh_meshy.glb). Drop unbound tracks so
  // the clip plays cleanly without THREE.PropertyBinding warnings.
  function clipWithBoundTracks(clip) {
    if (!characterRoot || !clip?.tracks?.length) return clip;
    if (meta?.rigType === "naoki_standalone_pbr" && embeddedStandaloneClipNames.has(clip.name)) {
      return clip;
    }
    if (meta?.rigType === "naoki_standalone_pbr" && standalonePrimaryBoneNames.size > 0 && clip.name !== "Senyum ke Jahil Asli") {
      const remapped = [];
      for (const t of clip.tracks) {
        const parsed = THREE.PropertyBinding.parseTrackName(t.name);
        const norm = (parsed.nodeName || "").replace(/:/g, "").replace(/_\d+$/, "");
        const targetName = standalonePrimaryBoneNames.get(norm);
        if (!targetName) continue;
        const cloned = t.clone();
        cloned.name = `${targetName}.${parsed.propertyName}`;
        remapped.push(cloned);
      }
      if (remapped.length) {
        const bound = clip.clone();
        bound.tracks = remapped;
        return bound;
      }
    }
    const missing = clip.tracks.some((t) => {
      const name = THREE.PropertyBinding.parseTrackName(t.name).nodeName;
      return name && !THREE.PropertyBinding.findNode(characterRoot, name);
    });
    if (!missing) return clip;
    const tracks = clip.tracks.filter((t) => {
      const name = THREE.PropertyBinding.parseTrackName(t.name).nodeName;
      return !name || Boolean(THREE.PropertyBinding.findNode(characterRoot, name));
    });
    if (!tracks.length) return clip;
    const bound = clip.clone();
    bound.tracks = tracks;
    return bound;
  }

  async function ensureFaceLayerLoaded() {
    if (faceLayerClips) return faceLayerClips;
    if (!faceLayerLoadPromise) {
      faceLayerLoadPromise = fetchClipLibraryCached("/project/showcase/animations/halo_face_anims.glb").then((m) => {
        faceLayerClips = m;
        return m;
      });
    }
    return faceLayerLoadPromise;
  }

  function applyFaceLayerNow() {
    if (faceLayerAction) {
      faceLayerAction.stop();
      faceLayerAction = null;
    }
    if (!activeFaceLayerClip || !mixer || !characterRoot || activeClipName?.startsWith("BLUEY_")) {
      return;
    }
    if (faceLayerClips) {
      const fClip = faceLayerClips.get(activeFaceLayerClip);
      if (fClip) {
        faceLayerAction = mixer.clipAction(clipWithBoundTracks(fClip));
        faceLayerAction.reset().play();
      }
    } else {
      ensureFaceLayerLoaded().then(() => {
        applyFaceLayerNow();
        applyStateAtTime(currentTime);
        renderFrame();
      }).catch(() => {});
    }
  }

  function setFaceLayerClip(faceClipName) {
    activeFaceLayerClip = faceClipName || null;
    applyFaceLayerNow();
    applyStateAtTime(currentTime);
    renderFrame();
  }

  function playClip(clipName, { resetTime = true } = {}) {
    if (!mixer || !characterRoot) return false;
    mixer.stopAllAction();
    actions = [];
    faceLayerAction = null;
    resetAllBonesToBindPose();

    if (!clipName || clipName === "rest") {
      activeClipName = "rest";
      duration = 2.25;
      if (resetTime) currentTime = 0;
      applyStateAtTime(currentTime);
      renderFrame();
      return true;
    }

    if (clipName === "default" && meta.defaultClip) clipName = meta.defaultClip;
    if (clipName === "default" && defaultClips.length > 0) {
      const clips = defaultClips;
      duration = meta?.duration || clips[0].duration || 8.0;
      actions = clips.map((c) => {
        const a = mixer.clipAction(c);
        a.reset().play();
        return a;
      });
      activeClipName = clips[0]?.name || "default";
      if (resetTime) currentTime = 0;
      applyStateAtTime(currentTime);
      renderFrame();
      return true;
    }

    // Prefer a same-named clip bundled in this character's own GLB over
    // explicitly loaded libraries (`externalClips`) or the character's
    // separated animation library (`rigLibraryClips`).
    const clip = defaultClips.find((c) => c.name === clipName)
      || externalClips.get(clipName)
      || rigLibraryClips.get(clipName);
    if (!clip) return false;
    const act = mixer.clipAction(clipWithBoundTracks(clip));
    act.reset().play();
    actions = [act];
    activeClipName = clip.name;
    duration = Math.max(0.1, clip.duration || 2.0);
    if (!clip.name.startsWith("BLUEY_") && activeFaceLayerClip) {
      applyFaceLayerNow();
    }
    if (resetTime) currentTime = 0;
    applyStateAtTime(currentTime);
    renderFrame();
    return true;
  }

  function setHandPose(poseObj) {
    handPoseOverride = poseObj ? { ...poseObj } : null;
    applyStateAtTime(currentTime);
    renderFrame();
  }

  function setDirectMouth(morphMap) {
    directMouthOverride = morphMap ? { ...morphMap } : null;
    applyStateAtTime(currentTime);
    renderFrame();
  }

  // Katalog200: simpan wajah/mulut/tangan tanpa apply; halaman memanggil
  // ini SEBELUM setTime supaya frame yang sama sudah memakai ekspresi baru
  // (onFrame terpanggil sesudah morph diterapkan, jadi selalu telat 1 frame).
  function setCatalogFace(face, mouth, hand) {
    manualFace = face ? { ...face } : null;
    directMouthOverride = mouth ? { ...mouth } : null;
    handPoseOverride = hand ? { ...hand } : null;
  }

  // Properti sederhana Katalog200 di preview: bentuk primitif mengikuti
  // anchor pose (tangan/mulut/depan/tanah/badan/partner), bukan kubus tetap.
  let catalogProp = null;
  function setCatalogProp(prop) {
    if (!prop) { if (catalogProp) catalogProp.visible = false; return; }
    const kind = prop.kind || "toy";
    if (!catalogProp || catalogProp.userData.kind !== kind) {
      if (catalogProp) { pivot.remove(catalogProp); }
      const geo = kind === "ball" || kind === "bowl"
        ? new THREE.SphereGeometry(.16, 24, 16)
        : kind === "stick" ? new THREE.CylinderGeometry(.028, .028, .62, 10)
        : new THREE.BoxGeometry(.34, .34, .34);
      catalogProp = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      catalogProp.userData.kind = kind;
      catalogProp.frustumCulled = false;
      pivot.add(catalogProp);
      if (!nonMaskObjects.includes(catalogProp)) nonMaskObjects.push(catalogProp);
    }
    const c = (prop.color || [0.9,0.65,0.3]);
    catalogProp.material.color.setRGB(c[0], c[1], c[2]);
    const anchors = {
      handR: [.44,.74,.20], handL: [-.44,.74,.20], mouth: [0,1.00,.24],
      head_top: [0,1.30,.02], front: [0,.48,.44], ground: [0,.15,.50],
      around: [0,.44,.02], feet: [0,.12,.38], partner: [.58,.44,.26],
      side: [.54,.38,.22],
    };
    const pos = anchors[prop.anchor] || anchors.front;
    catalogProp.position.set(pos[0], pos[1], pos[2]);
    const base = { ball:[1,1,1], bowl:[1.15,.6,1.15], stick:[1,1,1],
      board:[1.7,.14,2.1], pillow:[1.9,1.45,.55], box:[1.85,1.7,1.6],
      toy:[1,1,1] }[kind] || [1,1,1];
    const mul = prop.anchor === "around" ? 1.25 : 1.0;
    catalogProp.scale.set(base[0]*mul, base[1]*mul, base[2]*mul);
    catalogProp.rotation.set(kind === "stick" ? .9 : 0, 0, kind === "stick" ? .35 : 0);
    catalogProp.visible = true;
  }

  function setCameraPreset(preset) {
    activeCameraPreset = preset || "full";
    const lens = nprConfig.cameraLensMm || 150;
    const baseDist = 16.66 * (lens / 85);
    let h = 2.6;
    let minY = 0;
    if (meta?.rigType === "naoki_human") {
      h = 2.64;
    } else if (characterRoot) {
      characterRoot.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(characterRoot);
      const bh = box.max.y - box.min.y;
      if (Number.isFinite(bh) && bh > 0.5 && bh < 8.0) {
        h = bh;
        minY = Number.isFinite(box.min.y) ? box.min.y : 0;
      }
    }
    const s = h / 2.6;
    const aspectComp = camera.aspect < 1.15 ? 1.15 / Math.max(0.55, camera.aspect) : 1.0;
    const presets = {
      wide: { distMul: 1.32 * s * aspectComp, y: minY + 0.52 * h, lookY: minY + 0.48 * h },
      full: { distMul: 1.04 * s * aspectComp, y: minY + 0.55 * h, lookY: minY + 0.51 * h },
      medium: { distMul: 0.68 * s * aspectComp, y: minY + 0.68 * h, lookY: minY + 0.66 * h },
      closeup: { distMul: (humanShapes.length ? .465 : .42) * s * aspectComp, y: minY + 0.78 * h, lookY: minY + 0.77 * h },
    };
    const p = presets[activeCameraPreset] || presets.full;
    camBase = { y: p.y, dist: baseDist * p.distMul, lookY: p.lookY };
    applyViewCamera();
    renderFrame();
  }

  function getCapabilities() {
    const mouthMorphs = [];
    for (const m of haloMouthCavity) {
      if (m.morphTargetDictionary) {
        for (const k of Object.keys(m.morphTargetDictionary)) {
          if (!mouthMorphs.includes(k)) mouthMorphs.push(k);
        }
      }
    }
    const handMorphs = [];
    for (const m of haloArmMeshes) {
      if (m.morphTargetDictionary) {
        for (const k of Object.keys(m.morphTargetDictionary)) {
          if (!handMorphs.includes(k)) handMorphs.push(k);
        }
      }
    }
    const uniqueBones = new Set(Array.from(boneMap.values()).map((e) => e.bone));
    return {
      characterId: meta?.characterId || meta?.id || "unknown",
      rigType: meta?.rigType || "bingo",
      boneCount: uniqueBones.size || standaloneBones.size,
      mouthMorphs,
      handMorphs,
      fingerRig: meta?.fingerRig,
      fingerBones: FINGER_NAMES.flatMap((n) => [1, 2].flatMap((seg) =>
        ["L", "R"].map((side) => `Finger${n}${seg}.${side}`)))
        .filter((n) => boneMap.has(n.replace(".", ""))),
      activeClipName,
      externalClipCount: externalClips.size || rigLibraryClips.size,
      hasPopoRig: Boolean(popoRig),
    };
  }

  return {
    loadCharacter,
    loadAnimationLibrary,
    playClip,
    setNaokiTarget(target) {
      if (target && (!Array.isArray(target.center) || target.center.length!==3 ||
          !target.center.every(Number.isFinite) || !Number.isFinite(target.radius) || target.radius<=0))
        throw new TypeError("Target Naoki memerlukan center [x,y,z] dan radius positif");
      reachTarget = target ? {...target,center:[...target.center]} : null;
      renderFrame();
    },
    setHandPose,
    setDirectMouth,
    setCatalogFace,
    setCatalogProp,
    setCameraPreset,
    getCapabilities,
    getClipNames: () => defaultClips.map((c) => c.name),
    setSceneMode,
    setFrame,
    setTime,
    setPlaying,
    setSpeed,
    setOrbitYaw,
    setOrbitPitch,
    setViewZoom,
    resetView,
    getViewState,
    setTransform,
    setOutlineWidth,
    setManualFace,
    setFaceLayerClip,
    setBlueyMouth(enabled) {
      blueyMouthEnabled = Boolean(enabled);
      blueyMouthLastKey = "";
      applyStateAtTime(currentTime);
      renderFrame();
    },
    setManualBones(bonesMap) {
      manualBonesOverride = bonesMap ? { ...bonesMap } : null;
      applyStateAtTime(currentTime);
      renderFrame();
    },
    setMouth(control) {
      setTime(currentTime, control);
    },
    setNprConfig,
    setBackground,
    onFrame(cb) {
      onFrameCallback = cb;
    },
    resize,
    start,
    dispose,
    getState: () => ({
      sceneMode,
      playing,
      currentTime,
      duration: sceneMode === "shot05_doorway" ? SHOT05_BINGO_SCENE.duration : duration,
      fps: sceneMode === "shot05_doorway" ? SHOT05_BINGO_SCENE.fps : meta?.fps || 24,
      npr: { ...nprConfig },
      characterId: meta?.id || "bingo_2d",
    }),
  };
}
