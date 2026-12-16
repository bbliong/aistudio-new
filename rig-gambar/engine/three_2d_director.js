import { smootherstep } from "./math.js";

/**
 * Pure, DOM-free procedural storyboard & pose director for
 * "Shot 05 — Bingo di Pintu Teras" (matching the 9 Bluey Rain doorway reference frames
 * and scenes/shot05_rainy_porch.json Cut 1 + Cut 2 on foyer_entryway_bg_1796987106783.jpg).
 *
 * Bone rotations are Euler XYZ deltas in degrees relative to Blender's exact bind rest pose
 * (reconstructed from skeleton.boneInverses):
 * - Hips / Spine* / Head: +X pitch forward, +Y yaw toward viewer's right, +Z roll toward viewer's left
 * - UpperArm.L / forearm.L: -Z arm down, +X swing/bend forward
 * - UpperArm.R / forearm.R: +Z arm down, +X swing/bend forward
 * - thigh.L / shin.L / Foot.L: +Z thigh forward, -Z knee bend back, +Z toes up
 * - thigh.R / shin.R / Foot.R: -Z thigh forward, +Z knee bend back, -Z toes up
 * - Tail..Tail.003: +X lift/drop, +Z wag left/right
 */

export const SHOT05_BINGO_SCENE = {
  id: "shot05_bingo_doorway_3d2d",
  title: "Shot 05 — Bingo di Pintu Teras (Three.js 3D-to-2D)",
  background: "/src/assets/images/foyer_entryway_bg_1796987106783.jpg",
  width: 1920,
  height: 1080,
  fps: 30,
  duration: 7.8,
  frameCount: 234,
  // Foreground door-leaf occlusion polygon in 1920x1080 background pixels (matches shot05_rainy_porch.json)
  occlusionMask: [
    [1602, 0],
    [1920, 0],
    [1920, 860],
    [1648, 860],
    [1598, 760],
  ],
  cuts: [
    {
      id: "cut1_door_closeup",
      label: "Cut 1 · Intip Pintu (Close-Up)",
      start: 0.0,
      end: 2.8,
      startZoom: 1.82,
      endZoom: 1.90,
      startFocusX: 1418,
      endFocusX: 1396,
      startFocusY: 598,
      endFocusY: 586,
    },
    {
      id: "cut2_foyer_wide",
      label: "Cut 2 · Teras Dalam (Wide)",
      start: 2.8,
      end: 7.8,
      startZoom: 1.0,
      endZoom: 1.04,
      startFocusX: 960,
      endFocusX: 982,
      startFocusY: 540,
      endFocusY: 546,
    },
  ],
  beats: [
    { t: 0.35, label: "1. Intip Pintu (Belakang)" },
    { t: 1.35, label: "2. Menoleh Curiga" },
    { t: 2.35, label: "3. Kaget & Tunjuk Dada" },
    { t: 3.30, label: "4. Wide Jongkok Pintu" },
    { t: 4.45, label: "5. Lompat Ceria Masuk" },
    { t: 5.55, label: "6. Duduk Manis (Curiga)" },
    { t: 6.45, label: "7. Duduk Senyum" },
    { t: 7.40, label: "8. Duduk Antusias" },
  ],
};

// Reusable named body poses (all bone rotations in degrees, Hips loc in meters relative to bind)
const POSES = {
  // Ref b510f7a1: True deep doorway crouch facing 3/4 back-left toward door jamb, left paw up on frame
  crouch_back_peek: {
    hipsLoc: [0, 0, -0.22],
    bones: {
      Hips: [14, 0, 0],
      Spine: [8, 0, 0],
      "Spine.001": [6, 0, 0],
      "Spine.002": [6, 0, 0],
      Head: [-14, -14, 0],
      "Ear.L": [-4, 0, 0],
      "Ear.R": [-4, 0, 0],
      // Left arm reaches forward-up onto the white wooden door frame
      "shoulder.L": [0, 0, 6],
      "UpperArm.L": [48, 0, -16],
      "forearm.L": [46, 0, 16],
      "Hand.L": [-22, 0, 10],
      // Right arm tucked softly near chest
      "shoulder.R": [0, 0, 8],
      "UpperArm.R": [30, 0, 50],
      "forearm.R": [48, 0, -16],
      "Hand.R": [8, 0, -8],
      // Deep planted lunge-squat: front leg sharply bent under torso, back leg braced behind
      "thigh.L": [-6, 0, 74],
      "shin.L": [0, 0, -122],
      "Foot.L": [0, 0, 48],
      "thigh.R": [-6, 0, -26],
      "shin.R": [0, 0, 76],
      "Foot.R": [0, 0, -50],
      Tail: [24, 0, 6],
      "Tail.001": [18, 0, 8],
      "Tail.002": [14, 0, 6],
      "Tail.003": [10, 0, 4],
    },
  },

  // Ref a6ca592e / 708b2979: True low doorway squat (jongkok!) facing left toward desk, paws tucked forward
  crouch_look_in: {
    hipsLoc: [0, 0, -0.22],
    bones: {
      Hips: [14, 0, 0],
      Spine: [8, 0, 0],
      "Spine.001": [5, 0, 0],
      "Spine.002": [3, 0, 0],
      Head: [-14, 8, -3],
      "Ear.L": [-2, 0, 0],
      "Ear.R": [-2, 0, 0],
      "shoulder.L": [0, 0, -6],
      "UpperArm.L": [42, 0, -44],
      "forearm.L": [58, 0, 14],
      "Hand.L": [8, 0, 8],
      "shoulder.R": [0, 0, 6],
      "UpperArm.R": [38, 0, 48],
      "forearm.R": [56, 0, -14],
      "Hand.R": [8, 0, -8],
      // True squat (feet planted flat under body, NOT sticking out forward!)
      "thigh.L": [-6, 0, 76],
      "shin.L": [0, 0, -126],
      "Foot.L": [0, 0, 50],
      "thigh.R": [-6, 0, -30],
      "shin.R": [0, 0, 82],
      "Foot.R": [0, 0, -52],
      Tail: [22, 0, 0],
      "Tail.001": [16, 0, 0],
      "Tail.002": [12, 0, 0],
      "Tail.003": [8, 0, 0],
    },
  },

  // Ref 33a6774f: Still squatting low at doorway, eyes wide, near paw tucked sharply up to chest
  crouch_chest_point: {
    hipsLoc: [0, 0, -0.21],
    bones: {
      Hips: [12, 0, 0],
      Spine: [6, 0, 0],
      "Spine.001": [4, 0, 0],
      "Spine.002": [2, 0, 0],
      Head: [-14, 10, 4],
      "Ear.L": [-10, 0, 0],
      "Ear.R": [-10, 0, 0],
      // Near arm bent sharply up pointing to chest
      "shoulder.L": [0, 0, -8],
      "UpperArm.L": [46, 0, -50],
      "forearm.L": [88, 0, 28],
      "Hand.L": [14, 0, 18],
      "shoulder.R": [0, 0, 8],
      "UpperArm.R": [32, 0, 50],
      "forearm.R": [48, 0, -14],
      "Hand.R": [8, 0, -8],
      "thigh.L": [-6, 0, 74],
      "shin.L": [0, 0, -122],
      "Foot.L": [0, 0, 48],
      "thigh.R": [-6, 0, -28],
      "shin.R": [0, 0, 78],
      "Foot.R": [0, 0, -50],
      Tail: [24, 0, 4],
      "Tail.001": [18, 0, 6],
      "Tail.002": [12, 0, 4],
      "Tail.003": [8, 0, 4],
    },
  },

  // Anticipation dip right before hopping into the room
  hop_anticipation: {
    hipsLoc: [0, 0, -0.16],
    bones: {
      Hips: [14, 0, 0],
      Spine: [8, 0, 0],
      "Spine.001": [5, 0, 0],
      "Spine.002": [4, 0, 0],
      Head: [-16, 8, 2],
      "Ear.L": [12, 0, 0],
      "Ear.R": [12, 0, 0],
      "shoulder.L": [0, 0, -10],
      "UpperArm.L": [-18, 0, -48],
      "forearm.L": [38, 0, 12],
      "Hand.L": [10, 0, 10],
      "shoulder.R": [0, 0, 10],
      "UpperArm.R": [-18, 0, 48],
      "forearm.R": [38, 0, -12],
      "Hand.R": [10, 0, -10],
      "thigh.L": [-8, 0, 66],
      "shin.L": [0, 0, -112],
      "Foot.L": [0, 0, 46],
      "thigh.R": [-8, 0, -66],
      "shin.R": [0, 0, 112],
      "Foot.R": [0, 0, -46],
      Tail: [12, 0, 0],
      "Tail.001": [10, 0, 0],
      "Tail.002": [8, 0, 0],
      "Tail.003": [6, 0, 0],
    },
  },

  // Ref f320472b: Excited upright hop inside doorway, hands on hips/waist, feet dangling off floor!
  hop_air_hips: {
    hipsLoc: [0, 0, 0.34],
    bones: {
      Hips: [-4, 0, 2],
      Spine: [-2, 0, 0],
      "Spine.001": [-2, 0, 0],
      "Spine.002": [-2, 0, 0],
      Head: [-6, 12, 4],
      "Ear.L": [-16, 0, -4],
      "Ear.R": [-16, 0, 4],
      // Hands proudly tucked on hips/belly sides (iconic f320472b silhouette!)
      "shoulder.L": [0, 0, -4],
      "UpperArm.L": [12, 0, -28],
      "forearm.L": [64, 0, 56],
      "Hand.L": [8, 0, 18],
      "shoulder.R": [0, 0, 4],
      "UpperArm.R": [12, 0, 28],
      "forearm.R": [64, 0, -56],
      "Hand.R": [8, 0, -18],
      // Straight joyful dangle toes pointed down
      "thigh.L": [-4, 0, 10],
      "shin.L": [0, 0, -16],
      "Foot.L": [0, 0, -22],
      "thigh.R": [-4, 0, -10],
      "shin.R": [0, 0, 16],
      "Foot.R": [0, 0, 22],
      Tail: [-8, 0, 0],
      "Tail.001": [-4, 0, 0],
      "Tail.002": [0, 0, 0],
      "Tail.003": [4, 0, 0],
    },
  },

  // Cushioned landing squash transitioning into puppy sit
  land_squash: {
    hipsLoc: [0, 0, -0.14],
    bones: {
      Hips: [8, 0, 0],
      Spine: [4, 0, 0],
      "Spine.001": [2, 0, 0],
      "Spine.002": [0, 0, 0],
      Head: [4, 10, -2],
      "Ear.L": [18, 0, 0],
      "Ear.R": [18, 0, 0],
      "shoulder.L": [0, 0, -10],
      "UpperArm.L": [24, 0, -42],
      "forearm.L": [30, 0, 10],
      "Hand.L": [0, 0, 8],
      "shoulder.R": [0, 0, 10],
      "UpperArm.R": [24, 0, 42],
      "forearm.R": [30, 0, -10],
      "Hand.R": [0, 0, -8],
      "thigh.L": [-10, 0, 56],
      "shin.L": [0, 0, -96],
      "Foot.L": [0, 0, 40],
      "thigh.R": [-10, 0, -56],
      "shin.R": [0, 0, 96],
      "Foot.R": [0, 0, -40],
      Tail: [18, 0, 0],
      "Tail.001": [14, 0, 0],
      "Tail.002": [10, 0, 0],
      "Tail.003": [8, 0, 0],
    },
  },

  // Ref 1cccb1b6 / e3d8e730 / ce2d417a / 15d6a25e: Authentic Bluey Puppy Sit!
  // Bottom seated flat on floor, hind legs splayed OUTWARD on left/right sides,
  // and BOTH front paws hanging straight DOWN-INWARD in front of the white belly!
  puppy_sit: {
    hipsLoc: [0, 0, -0.43],
    bones: {
      Hips: [-6, 0, 0],
      Spine: [5, 0, 0],
      "Spine.001": [4, 0, 0],
      "Spine.002": [3, 0, 0],
      Head: [-10, 12, 3],
      "Ear.L": [-6, 0, 0],
      "Ear.R": [-6, 0, 0],
      // Front arms angle INWARD & DOWN in front of the cream belly so both paws rest together at center!
      "shoulder.L": [0, 0, -18],
      "UpperArm.L": [38, 0, -78],
      "forearm.L": [14, 0, 10],
      "Hand.L": [-28, 0, 16],
      "shoulder.R": [0, 0, 18],
      "UpperArm.R": [38, 0, 78],
      "forearm.R": [14, 0, -10],
      "Hand.R": [-28, 0, -16],
      // Hind legs splayed cleanly OUTWARD on the left & right sides (framing the front paws!)
      "thigh.L": [-56, 0, 62],
      "shin.L": [0, 0, -48],
      "Foot.L": [0, 0, -14],
      "thigh.R": [-56, 0, -62],
      "shin.R": [0, 0, 48],
      "Foot.R": [0, 0, 14],
      // Tail curled up happily behind seated bottom
      Tail: [44, 0, 6],
      "Tail.001": [34, 0, 8],
      "Tail.002": [24, 0, 6],
      "Tail.003": [16, 0, 4],
    },
  },
};

// Timeline keyframes of { t, pose, x, y, scale, yawDeg, headDelta, face, gaze }
const TIMELINE = [
  {
    t: 0.0,
    pose: "crouch_back_peek",
    x: 1470,
    y: 806,
    scale: 0.56,
    yawDeg: -134,
    headDelta: [0, -8, 0],
    face: { smile: 0.25, sad: 0.10, mouthA: 0, mouthO: 0, browHappy: 0.15, browSad: 0.15, blinkTop: 1.0, blinkBot: 0.85 },
    gaze: [-0.02, 0.01],
  },
  {
    t: 0.80,
    pose: "crouch_back_peek",
    x: 1466,
    y: 806,
    scale: 0.56,
    yawDeg: -130,
    headDelta: [-2, -4, 0],
    face: { smile: 0.20, sad: 0.15, mouthA: 0, mouthO: 0, browHappy: 0.10, browSad: 0.25, blinkTop: 1.0, blinkBot: 0.85 },
    gaze: [-0.025, 0.01],
  },
  {
    t: 1.18,
    pose: "crouch_look_in",
    x: 1448,
    y: 810,
    scale: 0.56,
    yawDeg: -66,
    headDelta: [0, 6, -3],
    face: {
      smile: 0.08, sad: 0.32, mouthA: 0, mouthA2: 0, mouthWide: 0, mouthO: 0, mouthClose: 0.40,
      browHappy: 0.0, browSad: 0.46, browMad: 0.0,
      blinkTopL: 0.26, blinkTopR: 0.30, blinkBotL: 0.74, blinkBotR: 0.74,
    },
    gaze: [-0.032, 0.008],
  },
  {
    t: 1.88,
    pose: "crouch_look_in",
    x: 1446,
    y: 810,
    scale: 0.56,
    yawDeg: -64,
    headDelta: [2, 8, -4],
    face: {
      smile: 0.08, sad: 0.35, mouthA: 0, mouthA2: 0, mouthWide: 0, mouthO: 0, mouthClose: 0.40,
      browHappy: 0.0, browSad: 0.48, browMad: 0.0,
      blinkTopL: 0.24, blinkTopR: 0.28, blinkBotL: 0.72, blinkBotR: 0.72,
    },
    gaze: [-0.032, 0.008],
  },
  {
    t: 2.15,
    pose: "crouch_chest_point",
    x: 1446,
    y: 810,
    scale: 0.56,
    yawDeg: -60,
    headDelta: [-4, 10, 4],
    face: { smile: 0.25, sad: 0.12, mouthA: 0, mouthO: 0, browHappy: 0.35, browSad: 0.12, blinkTop: 1.0, blinkBot: 0.90 },
    gaze: [-0.028, 0.018],
  },
  {
    t: 2.80,
    pose: "crouch_look_in",
    x: 1446,
    y: 812,
    scale: 0.56,
    yawDeg: -62,
    headDelta: [-2, 6, 0],
    face: { smile: 0.35, sad: 0.0, mouthA: 0, mouthO: 0, browHappy: 0.30, browSad: 0.0, blinkTop: 1.0, blinkBot: 0.88 },
    gaze: [-0.032, 0.015],
  },
  {
    t: 3.85,
    pose: "crouch_look_in",
    x: 1446,
    y: 814,
    scale: 0.56,
    yawDeg: -58,
    headDelta: [-4, 8, 2],
    face: { smile: 0.48, sad: 0.0, mouthA: 0, mouthO: 0, browHappy: 0.42, browSad: 0.0, blinkTop: 1.0, blinkBot: 0.88 },
    gaze: [-0.032, 0.02],
  },
  {
    t: 4.10,
    pose: "hop_anticipation",
    x: 1456,
    y: 824,
    scale: 0.57,
    yawDeg: -50,
    headDelta: [-2, 8, 0],
    face: { smile: 0.65, sad: 0.0, mouthA: 0.15, mouthO: 0, browHappy: 0.65, browSad: 0.0, blinkTop: 1.0, blinkBot: 0.86 },
    gaze: [-0.028, 0.022],
  },
  {
    t: 4.46,
    pose: "hop_air_hips",
    x: 1488,
    y: 848,
    scale: 0.60,
    yawDeg: -42,
    headDelta: [-4, 10, 4],
    face: {
      smile: 0.48, sad: 0.0, mouthA: 0.85, mouthA2: 0.70, mouthWide: 0.55, mouthO: 0, mouthClose: 0.0,
      browHappy: 0.90, browSad: 0.0, browMad: 0.0,
      blinkTopL: 0.72, blinkTopR: 0.76, blinkBotL: 0.68, blinkBotR: 0.68,
    },
    gaze: [-0.026, 0.026],
  },
  {
    t: 4.86,
    pose: "land_squash",
    x: 1510,
    y: 878,
    scale: 0.62,
    yawDeg: -48,
    headDelta: [4, 8, -2],
    face: { smile: 0.72, sad: 0.0, mouthA: 0.05, mouthO: 0, browHappy: 0.55, browSad: 0.0, blinkTop: 0.92, blinkBot: 0.82 },
    gaze: [-0.032, 0.022],
  },
  {
    t: 5.28,
    pose: "puppy_sit",
    x: 1512,
    y: 892,
    scale: 0.56,
    yawDeg: -50,
    headDelta: [-6, 12, 2],
    face: { smile: 0.42, sad: 0.0, mouthA: 0, mouthO: 0, mouthClose: 0.45, browHappy: 0.35, browSad: 0.0, blinkTop: 1.0, blinkBot: 0.88 },
    gaze: [-0.036, 0.026],
  },
  {
    t: 6.10,
    pose: "puppy_sit",
    x: 1512,
    y: 892,
    scale: 0.56,
    yawDeg: -48,
    headDelta: [-10, 14, 5],
    face: { smile: 0.62, sad: 0.0, mouthA: 0, mouthO: 0, mouthClose: 0.50, browHappy: 0.68, browSad: 0.0, blinkTop: 1.0, blinkBot: 0.82 },
    gaze: [-0.032, 0.028],
  },
  {
    t: 7.05,
    pose: "puppy_sit",
    x: 1512,
    y: 892,
    scale: 0.56,
    yawDeg: -46,
    headDelta: [-12, 16, 6],
    face: {
      smile: 0.52, sad: 0.0, mouthA: 0.82, mouthA2: 0.66, mouthWide: 0.54, mouthO: 0, mouthClose: 0.0,
      browHappy: 0.88, browSad: 0.0, browMad: 0.0,
      blinkTopL: 0.30, blinkTopR: 0.40, blinkBotL: 0.58, blinkBotR: 0.58,
    },
    gaze: [-0.028, 0.026],
  },
  {
    t: 7.80,
    pose: "puppy_sit",
    x: 1512,
    y: 892,
    scale: 0.56,
    yawDeg: -46,
    headDelta: [-10, 15, 5],
    face: {
      smile: 0.54, sad: 0.0, mouthA: 0.55, mouthA2: 0.42, mouthWide: 0.35, mouthO: 0, mouthClose: 0.0,
      browHappy: 0.82, browSad: 0.0, browMad: 0.0,
      blinkTopL: 0.42, blinkTopR: 0.50, blinkBotL: 0.64, blinkBotR: 0.64,
    },
    gaze: [-0.028, 0.026],
  },
];

function lerp(a, b, u) {
  return a + (b - a) * u;
}

function lerpVec3(a, b, u) {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
}

/**
 * Evaluate active cut camera (zoom + focusX + focusY in 1920x1080 background space).
 */
export function evaluateShot05Camera(t, scene = SHOT05_BINGO_SCENE) {
  const ct = Math.max(0, Math.min(scene.duration, t));
  const cut =
    scene.cuts.find((c) => ct >= c.start && ct < c.end) ||
    scene.cuts[scene.cuts.length - 1];
  const u = smootherstep(cut.start, cut.end, ct);
  const zoom = lerp(cut.startZoom, cut.endZoom, u);
  let focusX = lerp(cut.startFocusX, cut.endFocusX, u);
  let focusY = lerp(cut.startFocusY, cut.endFocusY, u);
  // Clamp focus so background never reveals edges outside [0..width, 0..height]
  const halfW = scene.width / (2 * zoom);
  const halfH = scene.height / (2 * zoom);
  focusX = Math.max(halfW, Math.min(scene.width - halfW, focusX));
  focusY = Math.max(halfH, Math.min(scene.height - halfH, focusY));
  return { cutId: cut.id, cutLabel: cut.label, zoom, focusX, focusY };
}

/**
 * Map a 1920x1080 background pixel (px, py) and actor height scale into
 * Three.js world coordinates at z = 0 for a PerspectiveCamera looking at (0, camY, 0).
 */
export function mapBgPixelToThreeWorld(px, py, actorScale, camState, threeCam) {
  const { width, height } = SHOT05_BINGO_SCENE;
  const { zoom, focusX, focusY } = camState;

  // Normalized screen coords [0..1] inside the zoomed camera viewport
  const halfW = width / (2 * zoom);
  const halfH = height / (2 * zoom);
  const sx = (px - (focusX - halfW)) / (2 * halfW); // 0=left, 1=right
  const sy = (py - (focusY - halfH)) / (2 * halfH); // 0=top, 1=bottom

  // NDC [-1..+1]
  const ndcX = sx * 2 - 1;
  const ndcY = 1 - sy * 2;

  // Visible world height & width at z = 0 plane
  const dist = threeCam.dist || 16.66;
  const fovRad = ((threeCam.fovDeg || 13.6) * Math.PI) / 180;
  const visH = 2 * dist * Math.tan(fovRad / 2);
  const visW = visH * (threeCam.aspect || 16 / 9);
  const camCenterY = threeCam.centerY ?? 1.44;

  const worldX = ndcX * (visW / 2);
  const worldY = camCenterY + ndcY * (visH / 2);
  // Scale character linearly with cut zoom so she stays glued to the doorway!
  const worldScale = actorScale * zoom;

  return { worldX, worldY, worldScale, sx, sy };
}

/**
 * Evaluate full procedural Bingo pose, face, gaze, placement, and cut camera at time t (seconds).
 */
export function evaluateShot05Bingo(t) {
  const dur = SHOT05_BINGO_SCENE.duration;
  const ct = ((t % dur) + dur) % dur;

  let a = TIMELINE[0];
  let b = TIMELINE[TIMELINE.length - 1];
  for (let i = 0; i < TIMELINE.length - 1; i++) {
    if (ct >= TIMELINE[i].t && ct <= TIMELINE[i + 1].t) {
      a = TIMELINE[i];
      b = TIMELINE[i + 1];
      break;
    }
  }
  const u = smootherstep(a.t, b.t, ct);

  const poseA = POSES[a.pose];
  const poseB = POSES[b.pose];

  const hipsLoc = lerpVec3(poseA.hipsLoc, poseB.hipsLoc, u);
  const bones = {};
  const allBoneNames = new Set([...Object.keys(poseA.bones), ...Object.keys(poseB.bones)]);
  for (const bn of allBoneNames) {
    const va = poseA.bones[bn] || [0, 0, 0];
    const vb = poseB.bones[bn] || [0, 0, 0];
    bones[bn] = lerpVec3(va, vb, u);
  }

  // Add subtle living head delta + gentle breathing + joyful tail wag
  const headDelta = lerpVec3(a.headDelta, b.headDelta, u);
  const breathe = Math.sin(ct * Math.PI * 1.4) * 1.6;
  bones.Head = [
    bones.Head[0] + headDelta[0] + breathe * 0.4,
    bones.Head[1] + headDelta[1],
    bones.Head[2] + headDelta[2] + Math.sin(ct * 1.9) * 1.4,
  ];
  bones.Spine = [bones.Spine[0] + breathe * 0.35, bones.Spine[1], bones.Spine[2]];

  // Wag tail faster while sitting & excited (t > 5.0s), gentle during doorway crouch
  const wagAmp = ct > 5.1 ? 22.0 : ct > 4.0 && ct < 4.9 ? 16.0 : 8.5;
  const wagFreq = ct > 5.1 ? 2.8 : 1.7;
  bones.Tail[2] += wagAmp * Math.sin(ct * wagFreq * Math.PI * 2);
  bones["Tail.001"][2] += wagAmp * 1.15 * Math.sin((ct - 0.07) * wagFreq * Math.PI * 2);
  bones["Tail.002"][2] += wagAmp * 1.25 * Math.sin((ct - 0.14) * wagFreq * Math.PI * 2);
  bones["Tail.003"][2] += wagAmp * 1.3 * Math.sin((ct - 0.21) * wagFreq * Math.PI * 2);

  // Subtle natural blinks at t = 1.60s, 3.35s, 6.25s
  let blinkPulse = 0;
  for (const bt of [1.60, 3.35, 6.25]) {
    const d = Math.abs(ct - bt);
    if (d < 0.085) {
      blinkPulse = Math.max(blinkPulse, smootherstep(0, 1, 1 - d / 0.085));
    }
  }

  const topLVal = a.face.blinkTopL ?? a.face.blinkTop ?? 1.0;
  const topLNext = b.face.blinkTopL ?? b.face.blinkTop ?? 1.0;
  const topRVal = a.face.blinkTopR ?? a.face.blinkTop ?? 1.0;
  const topRNext = b.face.blinkTopR ?? b.face.blinkTop ?? 1.0;
  const botLVal = a.face.blinkBotL ?? a.face.blinkBot ?? 0.9;
  const botLNext = b.face.blinkBotL ?? b.face.blinkBot ?? 0.9;
  const botRVal = a.face.blinkBotR ?? a.face.blinkBot ?? 0.9;
  const botRNext = b.face.blinkBotR ?? b.face.blinkBot ?? 0.9;

  const face = {
    smile: lerp(a.face.smile, b.face.smile, u),
    sad: lerp(a.face.sad, b.face.sad, u),
    mouthA: lerp(a.face.mouthA, b.face.mouthA, u),
    mouthA2: lerp(a.face.mouthA2 ?? 0, b.face.mouthA2 ?? 0, u),
    mouthWide: lerp(a.face.mouthWide ?? 0, b.face.mouthWide ?? 0, u),
    mouthO: lerp(a.face.mouthO, b.face.mouthO, u),
    mouthClose: lerp(a.face.mouthClose ?? 0.35, b.face.mouthClose ?? 0.35, u),
    browHappy: lerp(a.face.browHappy, b.face.browHappy, u),
    browSad: lerp(a.face.browSad, b.face.browSad, u),
    browMad: lerp(a.face.browMad ?? 0, b.face.browMad ?? 0, u),
    blinkTopL: Math.max(0, lerp(topLVal, topLNext, u) * (1 - blinkPulse)),
    blinkTopR: Math.max(0, lerp(topRVal, topRNext, u) * (1 - blinkPulse)),
    blinkBotL: Math.max(0, lerp(botLVal, botLNext, u) * (1 - blinkPulse * 0.85)),
    blinkBotR: Math.max(0, lerp(botRVal, botRNext, u) * (1 - blinkPulse * 0.85)),
  };

  const gaze = {
    x: lerp(a.gaze[0], b.gaze[0], u),
    y: lerp(a.gaze[1], b.gaze[1], u),
  };

  const camera = evaluateShot05Camera(ct);

  return {
    t: ct,
    x: lerp(a.x, b.x, u),
    y: lerp(a.y, b.y, u),
    scale: lerp(a.scale, b.scale, u),
    yawDeg: lerp(a.yawDeg, b.yawDeg, u),
    hipsLoc,
    bones,
    face,
    gaze,
    camera,
  };
}
