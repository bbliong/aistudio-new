import { mix } from "./math.js";

const STEPS = 16;
const SIDE = STEPS + 1;
const GREEN_STRIDE = SIDE * 3;
const RED_STRIDE = SIDE * GREEN_STRIDE;
const UNCHANGED_WEIGHT = 1 / (72 ** 4);

function readColor(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Warna palet tidak valid: ${hex}`);
  const color = Number.parseInt(hex.slice(1), 16);
  return [color >> 16, (color >> 8) & 255, color & 255];
}

export function createBackgroundColorTable(swatches) {
  const anchors = swatches.map(({ from, to }) => {
    const input = readColor(from);
    const output = readColor(to);
    return { input, delta: output.map((channel, i) => channel - input[i]) };
  });
  const table = new Uint8ClampedArray(SIDE ** 3 * 3);
  for (let r = 0; r <= STEPS; r++) {
    for (let g = 0; g <= STEPS; g++) {
      for (let b = 0; b <= STEPS; b++) {
        const rgb = [r, g, b].map((value) => value * 255 / STEPS);
        const offset = [0, 0, 0];
        let sum = UNCHANGED_WEIGHT;
        for (const { input, delta } of anchors) {
          const distanceSquared = (rgb[0] - input[0]) ** 2 + (rgb[1] - input[1]) ** 2 + (rgb[2] - input[2]) ** 2;
          const weight = 1 / Math.max(1, distanceSquared ** 2);
          sum += weight;
          for (let channel = 0; channel < 3; channel++) offset[channel] += delta[channel] * weight;
        }
        const index = r * RED_STRIDE + g * GREEN_STRIDE + b * 3;
        for (let channel = 0; channel < 3; channel++) table[index + channel] = rgb[channel] + offset[channel] / sum;
      }
    }
  }
  return table;
}

export function applyBackgroundColorTable(pixels, table) {
  const stepOf = (channel) => channel * STEPS / 255;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] === 0) continue;
    const r = stepOf(pixels[i]), g = stepOf(pixels[i + 1]), b = stepOf(pixels[i + 2]);
    const r0 = Math.min(STEPS - 1, Math.floor(r));
    const g0 = Math.min(STEPS - 1, Math.floor(g));
    const b0 = Math.min(STEPS - 1, Math.floor(b));
    const base = r0 * RED_STRIDE + g0 * GREEN_STRIDE + b0 * 3;
    for (let channel = 0; channel < 3; channel++) {
      const near = base + channel;
      const nearNextGreen = near + GREEN_STRIDE;
      const far = near + RED_STRIDE;
      const farNextGreen = nearNextGreen + RED_STRIDE;
      const lower = mix(
        mix(table[near], table[near + 3], b - b0),
        mix(table[nearNextGreen], table[nearNextGreen + 3], b - b0),
        g - g0,
      );
      const upper = mix(
        mix(table[far], table[far + 3], b - b0),
        mix(table[farNextGreen], table[farNextGreen + 3], b - b0),
        g - g0,
      );
      pixels[i + channel] = mix(lower, upper, r - r0);
    }
  }
}

export function colorizeBackground(image, swatches) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  applyBackgroundColorTable(frame.data, createBackgroundColorTable(swatches));
  ctx.putImageData(frame, 0, 0);
  return canvas;
}
