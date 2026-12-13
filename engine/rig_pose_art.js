import { matMul, matTransform, smoothstep } from "./math.js";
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
  const { width, height } = charConfig.sprites[art.sprite];
  const heightWorld = art.widthWorld * height / width;
  const reference = evaluateRig(0, {
    choreography: { preset: "manual", rigPose: art.pose },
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
    return [x / sum, z / sum + lift];
  }

  return { sprite: art.sprite, pins: art.pins, project };
}

export function drawSleepArtwork(ctx, artwork, img, { wx, wz }, draft) {
  const columns = draft ? 16 : 24;
  const rows = draft ? 9 : 14;
  drawMeshGrid(ctx, img, columns, rows, (u, v) => {
    const [x, z] = artwork.project(u, v);
    return [wx(x), wz(z)];
  });
}
