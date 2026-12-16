import { clamp01, matMul, matTransform, smoothstep } from "./math.js";
import { evaluateRig } from "./rig.js";
import { drawMeshGrid } from "./skinning.js";

function invert(matrix) {
  const { a, b, c, d, tx, ty } = matrix;
  const det = a * d - b * c;
  return { a: d / det, b: -b / det, c: -c / det, d: a / det, tx: (c * ty - d * tx) / det, ty: (b * tx - a * ty) / det };
}

export function getSleepArtwork(R, charConfig) {
  const art = charConfig?.sleepArtwork;
  if (!art || !R.manualPose || !(R.sleep_art >= 0.5)) return null;
  return projectArtwork(R, charConfig, art, art.pose);
}

export function getRigArtwork(R, charConfig) {
  const art = charConfig?.wakeArtwork;
  if (!art || !R.manualPose || !(R.wake_art >= 0.5)) return getSleepArtwork(R, charConfig);
  const crouch = 1 - clamp01(R.wake_rise);
  const gazeOffset = 1 - clamp01(R.wake_gaze);
  return projectArtwork(R, charConfig, art, charConfig.sleepArtwork.pose, (u, v) => {
    const overPaws = smoothstep(0.32, 0.58, u) * (1 - smoothstep(0.58, 0.96, v));
    const back = smoothstep(0.23, 0.38, u) * (1 - smoothstep(0.44, 0.60, u))
      * (1 - smoothstep(0.6, 0.91, v));
    // Register the painted paws against their contact points in the lying pose.
    const nearPaw = smoothstep(0.54, 0.66, u) * (1 - smoothstep(0.66, 0.75, u))
      * smoothstep(0.76, 0.96, v);
    const farPaw = smoothstep(0.67, 0.77, u) * (1 - smoothstep(0.78, 0.87, u))
      * smoothstep(0.78, 0.93, v);
    const hip = smoothstep(0.19, 0.34, u) * (1 - smoothstep(0.37, 0.53, u))
      * smoothstep(0.63, 0.81, v);
    const eyes = smoothstep(0.61, 0.68, u) * (1 - smoothstep(0.77, 0.82, u))
      * smoothstep(0.30, 0.36, v) * (1 - smoothstep(0.46, 0.53, v));
    return [
      0.28 * nearPaw + 0.14 * farPaw + 0.17 * hip - 0.08 * eyes * gazeOffset,
      (0.40 * back - 0.62 * overPaws) * crouch + 0.022 * nearPaw - 0.04 * eyes * gazeOffset,
    ];
  }, clamp01(R.wake_blink));
}

function projectArtwork(R, charConfig, art, pose, deform, blink = 0) {
  const sprite = charConfig.sprites[art.sprite];
  const width = sprite.region?.[2] ?? sprite.width;
  const height = sprite.region?.[3] ?? sprite.height;
  const heightWorld = art.widthWorld * height / width;
  const reference = evaluateRig(0, {
    choreography: { preset: "manual", rigPose: pose },
  }, { view: "right" }, charConfig);

  const transforms = new Map();
  for (const [bone] of art.weights) {
    transforms.set(bone, matMul(R[bone], invert(reference[bone])));
  }
  const layoutPoint = (u, v) => [
    art.leftWorld + u * art.widthWorld,
    reference.floor_z + art.bottomOffset + (1 - v) * heightWorld,
  ];
  const breathing = art.breathingRegion;
  const breath = R.sleep_breath ?? 0;

  // Vertices near the outlined limbs follow their own chains and blend into the torso.
  function project(u, v) {
    const xy = layoutPoint(u, v);
    let x = 0;
    let z = 0;
    let sum = 0;
    for (const [bone, px, py, spread] of art.weights) {
      const distance2 = (u - px) ** 2 + (v - py) ** 2 * 0.46;
      const weight = Math.exp(-4 * distance2 / (spread * spread));
      const [bx, bz] = matTransform(transforms.get(bone), ...xy);
      x += bx * weight;
      z += bz * weight;
      sum += weight;
    }
    let lift = 0;
    if (breathing && breath) {
      const across = smoothstep(breathing.left, breathing.center, u) *
        (1 - smoothstep(breathing.center, breathing.right, u));
      const insideTorso = smoothstep(breathing.top, breathing.topFadeTo, v) *
        (1 - smoothstep(breathing.fadeFrom, breathing.fadeTo, v));
      lift = across * insideTorso * breath;
    }
    const [dx, dz] = deform ? deform(u, v) : [0, 0];
    return [x / sum + dx, z / sum + dz + lift];
  }

  return { sprite: art.sprite, pins: art.pins, project, blink, blinkSprite: art.blinkSprite };
}

export function drawRigArtwork(ctx, artwork, img, { wx, wz }, draft, blinkImage) {
  const columns = draft ? 16 : 24;
  const rows = draft ? 9 : 14;
  const sample = (u, v) => {
    const [x, z] = artwork.project(u, v);
    return [wx(x), wz(z)];
  };
  drawMeshGrid(ctx, img, columns, rows, sample);
  if (blinkImage && artwork.blink > 0) {
    ctx.save();
    ctx.globalAlpha *= artwork.blink;
    drawMeshGrid(ctx, blinkImage, columns, rows, sample);
    ctx.restore();
  }
}
