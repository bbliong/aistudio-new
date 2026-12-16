import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC_DIR = "/tmp/oren_backup";
const OUT_DIR = path.join(REPO_ROOT, "shared", "characters", "bobol", "sprites");

function loadRGBA(filePath) {
  const dim = execFileSync("identify", ["-format", "%w %h", filePath], { encoding: "utf8" })
    .trim()
    .split(" ")
    .map(Number);
  const raw = execFileSync("convert", [filePath, "rgba:-"], { maxBuffer: 32 * 1024 * 1024 });
  return { w: dim[0], h: dim[1], data: new Uint8Array(raw) };
}

function saveRGBA(img, filePath) {
  execFileSync(
    "convert",
    ["-size", `${img.w}x${img.h}`, "-depth", "8", "rgba:-", `png32:${filePath}`],
    { input: Buffer.from(img.data) },
  );
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Keeps only the single largest 8-connected foreground component (alpha >= thresh).
 * Eliminates all detached stray dots and floating background blotches.
 */
function keepLargestComponent(img, alphaThresh = 24) {
  const { w, h, data } = img;
  const labels = new Int32Array(w * h);
  let bestLabel = 0;
  let bestSize = 0;
  let currentLabel = 0;
  const qx = new Int32Array(w * h);
  const qy = new Int32Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (labels[p] !== 0 || data[p * 4 + 3] < alphaThresh) continue;
      currentLabel++;
      let head = 0;
      let tail = 0;
      qx[tail] = x;
      qy[tail] = y;
      tail++;
      labels[p] = currentLabel;
      while (head < tail) {
        const cx = qx[head];
        const cy = qy[head];
        head++;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = cx + dx;
            if (nx < 0 || nx >= w) continue;
            const np = ny * w + nx;
            if (labels[np] === 0 && data[np * 4 + 3] >= alphaThresh) {
              labels[np] = currentLabel;
              qx[tail] = nx;
              qy[tail] = ny;
              tail++;
            }
          }
        }
      }
      if (tail > bestSize) {
        bestSize = tail;
        bestLabel = currentLabel;
      }
    }
  }

  for (let p = 0; p < w * h; p++) {
    if (labels[p] !== bestLabel) {
      data[p * 4 + 3] = 0;
    }
  }
}

/**
 * Exterior-only BFS matte peeling.
 * Starts strictly from transparent exterior / canvas borders and peels pixels matching `predicate`.
 * Because cel outlines & warm-white interior fur do NOT match the yellow-cream sheet background,
 * this never eats into Oren's paws, snout, eyebrows, eyes, or white tail tip.
 */
function peelExterior(img, predicate, maxDepth = 40) {
  const { w, h, data } = img;
  const visited = new Uint8Array(w * h);
  const depth = new Int16Array(w * h);
  const qx = new Int32Array(w * h);
  const qy = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (x, y, d) => {
    const p = y * w + x;
    if (visited[p]) return;
    visited[p] = 1;
    depth[p] = d;
    qx[tail] = x;
    qy[tail] = y;
    tail++;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const a = data[p * 4 + 3];
      if (a <= 14) {
        data[p * 4 + 3] = 0;
        enqueue(x, y, 0);
      } else if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        const i = p * 4;
        if (predicate(x, y, data[i], data[i + 1], data[i + 2], a)) {
          data[i + 3] = 0;
          enqueue(x, y, 1);
        }
      }
    }
  }

  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (head < tail) {
    const cx = qx[head];
    const cy = qy[head];
    const cd = depth[cy * w + cx];
    head++;
    if (cd >= maxDepth) continue;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const np = ny * w + nx;
      if (visited[np]) continue;
      const i = np * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (predicate(nx, ny, r, g, b, a)) {
        data[i + 3] = 0;
        enqueue(nx, ny, cd + 1);
      }
    }
  }
}

/**
 * Predicate targeting the warm cream/yellow sprite-sheet background (#faf1cd + AA transitions)
 * while safely sparing:
 *  - brown paw cel outline (g <= 178)
 *  - dark orange fur cel outline (r - g >= 58)
 *  - orange fur (r - g >= 60)
 *  - warm-white snout / eyebrows / paws (g - b <= 19)
 */
function isYellowSheetHalo(_x, _y, r, g, b, a) {
  if (a <= 36) return true;
  const gb = g - b;
  const rg = r - g;
  // Core yellow-cream sheet background & strong yellow halo
  if (r >= 216 && g >= 194 && b >= 122 && gb >= 22 && rg <= 44) return true;
  // Semi-transparent yellowish fringe along outer outline
  if (a <= 175 && r >= 188 && g >= 166 && gb >= 18 && rg <= 52) return true;
  // Pale translucent outer rim specks
  if (a <= 95 && r >= 175 && g >= 155 && b >= 110 && rg <= 62) return true;
  return false;
}

/**
 * Smooths stair-stepped alpha edges (preserving crisp cel outlines) and
 * decontaminates semi-transparent perimeter pixel RGB by pulling color from
 * nearby solidly opaque interior pixels so zero yellow/white halo glows on dark BGs.
 */
function smoothAndDecontaminateEdges(img, { shrinkPx = 0.35 } = {}) {
  const { w, h, data } = img;
  const origA = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) origA[p] = data[p * 4 + 3];

  // Identify boundary pixels (within 2px of transparency)
  const isNearEdge = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let hasZero = false;
      let hasOpaque = false;
      for (let dy = -2; dy <= 2; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) { hasZero = true; continue; }
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) { hasZero = true; continue; }
          const a = origA[ny * w + nx];
          if (a === 0) hasZero = true;
          if (a >= 210) hasOpaque = true;
        }
      }
      if (hasZero && hasOpaque) isNearEdge[y * w + x] = 1;
    }
  }

  // Pass 1: 3x3 Gaussian alpha smoothing + subtle crisp cel-edge tightening on perimeter only
  const smoothA = new Uint8Array(origA);
  const k = [1, 2, 1, 2, 4, 2, 1, 2, 1];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (!isNearEdge[p]) continue;
      let acc = 0;
      let wt = 0;
      let ki = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const kv = k[ki++];
          wt += kv;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            acc += origA[ny * w + nx] * kv;
          }
        }
      }
      const avg = acc / wt / 255;
      // Tight S-curve: removes single-pixel jaggies & micro-fringe while keeping crisp 1.5px AA
      const lo = 0.24 + shrinkPx * 0.22;
      const hi = 0.78 + shrinkPx * 0.12;
      const mapped = smoothstep(lo, hi, avg);
      smoothA[p] = Math.round(mapped * 255);
    }
  }

  // Write smoothed alpha
  for (let p = 0; p < w * h; p++) data[p * 4 + 3] = smoothA[p];

  // Pass 2: RGB decontamination for perimeter pixels (0 < a < 252 OR touching alpha < 120)
  // Pull RGB from solidly opaque interior pixels that are NOT yellow halo!
  const srcCopy = new Uint8Array(data);
  const isCleanInterior = (p) => {
    const i = p * 4;
    if (origA[p] < 245 || smoothA[p] < 240) return false;
    const r = srcCopy[i], g = srcCopy[i + 1], b = srcCopy[i + 2];
    // Reject any residual pale-yellow rim pixels as donor colors
    if (r >= 225 && g >= 205 && b >= 145 && g - b >= 22 && r - g <= 40) return false;
    return true;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const a = smoothA[p];
      if (a === 0) continue;

      const i = p * 4;
      const r0 = srcCopy[i], g0 = srcCopy[i + 1], b0 = srcCopy[i + 2];
      const looksPaleRim = r0 >= 210 && g0 >= 188 && g0 - b0 >= 18 && r0 - g0 <= 46;
      const isSemi = a < 248;
      if (!isSemi && !(isNearEdge[p] && looksPaleRim)) continue;

      let sr = 0, sg = 0, sb = 0, sw = 0;
      for (let rad = 1; rad <= 3 && sw === 0; rad++) {
        for (let dy = -rad; dy <= rad; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -rad; dx <= rad; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            const np = ny * w + nx;
            if (!isCleanInterior(np)) continue;
            const dist2 = dx * dx + dy * dy;
            const wgt = 1 / (dist2 + 0.5);
            const ni = np * 4;
            sr += srcCopy[ni] * wgt;
            sg += srcCopy[ni + 1] * wgt;
            sb += srcCopy[ni + 2] * wgt;
            sw += wgt;
          }
        }
      }

      if (sw > 0) {
        const dr = sr / sw;
        const dg = sg / sw;
        const db = sb / sw;
        // Full replacement for semi-transparent or pale-yellow rim pixels
        const blend = looksPaleRim ? 1.0 : clamp((248 - a) / 140, 0.35, 1.0);
        data[i] = Math.round(r0 * (1 - blend) + dr * blend);
        data[i + 1] = Math.round(g0 * (1 - blend) + dg * blend);
        data[i + 2] = Math.round(b0 * (1 - blend) + db * blend);
      }
    }
  }
}

/**
 * Cleans torso_smile.png:
 * 1. Removes stray pixels below bottom contour (y >= 359)
 * 2. Smoothly heals the 1px vertical dark seam in lower belly (x=109..113, y=252..352)
 * 3. Restores the missing diagonal bottom-left hip notch (y=314..356) with Oren's exact fur,
 *    stripe continuation, and rounded brown bottom cel outline
 * 4. Strips exterior yellow halo, removes stray blobs, smooths & decontaminates edges
 */
function processTorso() {
  const img = loadRGBA(path.join(SRC_DIR, "torso_smile.png"));
  const { w, h, data } = img;

  // 1. Clear stray yellow specks below bottom contour
  for (let y = 358; y < h; y++) {
    for (let x = 0; x < w; x++) {
      data[(y * w + x) * 4 + 3] = 0;
    }
  }

  // 2. Peel exterior yellow halo first (maxDepth=7 so it NEVER leaks into interior snout/eye!)
  peelExterior(
    img,
    (x, y, r, g, b, a) => {
      // Strictly protect Oren's eye sclera & snout bridge interior
      if (x >= 135 && x <= 185 && y >= 115 && y <= 155 && a >= 220) return false;
      return isYellowSheetHalo(x, y, r, g, b, a);
    },
    14,
  );
  keepLargestComponent(img, 24);

  // 3. Heal thin vertical dark artifact seam in lower belly (x=109..113, y=254..350)
  for (let y = 254; y <= 350; y++) {
    const leftI = (y * w + 106) * 4;
    const rightI = (y * w + 116) * 4;
    if (data[leftI + 3] < 240 || data[rightI + 3] < 240) continue;
    const avgR = 0.5 * (data[leftI] + data[rightI]);
    const avgG = 0.5 * (data[leftI + 1] + data[rightI + 1]);
    const avgB = 0.5 * (data[leftI + 2] + data[rightI + 2]);
    for (let x = 109; x <= 113; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 200) continue;
      // Only heal pixels noticeably darker than their horizontal fur neighbors
      const diff = (avgR - data[i]) + (avgG - data[i + 1]);
      if (diff > 22) {
        const t = (x - 106) / 10;
        data[i] = Math.round(data[leftI] * (1 - t) + data[rightI] * t);
        data[i + 1] = Math.round(data[leftI + 1] * (1 - t) + data[rightI + 1] * t);
        data[i + 2] = Math.round(data[leftI + 2] * (1 - t) + data[rightI + 2] * t);
      }
    }
  }

  // 4. Restore missing bottom-left hip curve (y=312..357, x=20..108)
  // Right hip smoothly descends vertically along x=180..176 to y=338, then curves via
  // a rounded superellipse corner into bottom y=354.5. Mirror that clean organic curve on the left!
  const leftWallX = 24.5;
  const bottomY = 355.0;
  const cornerRx = 40.0;
  const cornerRy = 26.0;
  const cx = leftWallX + cornerRx; // 64.5
  const cy = bottomY - cornerRy;   // 329.0

  // Helper: signed distance to the restored bottom-left hip silhouette (negative = inside)
  const hipSDF = (x, y) => {
    // Only applies in the bottom-left hip quadrant (x <= 110, y >= 312)
    // Gentle vertical-to-rounded-bottom curve matching Oren's right hip contour
    const rx = Math.max(0, cx - x);
    const ry = Math.max(0, y - cy);
    if (x < cx && y > cy) {
      // Superellipse corner (p=2.3 for smooth Bluey/Oren rounded rectangle feel)
      const nx = rx / cornerRx;
      const ny = ry / cornerRy;
      const d = Math.pow(Math.pow(nx, 2.3) + Math.pow(ny, 2.3), 1 / 2.3);
      return (d - 1.0) * Math.min(cornerRx, cornerRy);
    }
    if (x < cx) return leftWallX - x;
    return y - bottomY;
  };

  // Paint restored bottom-left hip ONLY where original pixel was cut away (or jagged notch edge)
  const fur = [232, 152, 75];
  const stripe = [194, 110, 46];
  const outline = [180, 104, 43];

  for (let y = 311; y <= 357; y++) {
    for (let x = 18; x <= 105; x++) {
      const i = (y * w + x) * 4;
      const d = hipSDF(x, y);
      if (d > 1.0) {
        // Trim any tiny 1-2px cutout nub sticking left of the restored hip wall
        if (x < 25 && y >= 312 && y <= 338) data[i + 3] = 0;
        continue;
      }

      // Determine if this pixel is in the missing notch (alpha < 240 or within 3px of notch border)
      const isNotchEdge = data[i + 3] < 245 || (y > 316 && x < 55 && y > 314 + (x - 22) * 0.95);
      // Also reinforce a crisp clean bottom cel outline along y=351..356 for x=45..105
      const isBottomOutlineZone = d >= -3.4 && d <= 1.2 && y >= 325;

      if (!isNotchEdge && !isBottomOutlineZone) continue;

      // Determine fur vs bottom-left tiger stripe continuation (Oren's lower stripe sits around y=316..331, tapering right)
      const stripeCenterY = 323.5 + (x - 24) * 0.14;
      const stripeHalfH = 7.5 * smoothstep(68, 28, x);
      const stripeMix = stripeHalfH > 0.5
        ? smoothstep(stripeHalfH + 1.5, Math.max(0, stripeHalfH - 1.5), Math.abs(y - stripeCenterY))
        : 0;

      // Blend fur + stripe
      let pr = fur[0] * (1 - stripeMix) + stripe[0] * stripeMix;
      let pg = fur[1] * (1 - stripeMix) + stripe[1] * stripeMix;
      let pb = fur[2] * (1 - stripeMix) + stripe[2] * stripeMix;

      // Apply warm brown-orange outer cel outline (~3px thick along outer hip & bottom contour)
      const outlineMix = smoothstep(-3.6, -1.9, d);
      pr = pr * (1 - outlineMix) + outline[0] * outlineMix;
      pg = pg * (1 - outlineMix) + outline[1] * outlineMix;
      pb = pb * (1 - outlineMix) + outline[2] * outlineMix;

      // Smooth anti-aliased alpha at outer silhouette
      const targetA = Math.round(smoothstep(0.9, -0.8, d) * 255);

      if (data[i + 3] < 245) {
        // Fill missing transparent/semi-transparent notch cleanly
        const origMix = data[i + 3] / 255;
        // If orig pixel is already valid opaque-ish fur/stripe inside notch seam, blend smoothly
        const useOrig = origMix * smoothstep(-1.0, -3.5, d);
        data[i] = Math.round(pr * (1 - useOrig) + data[i] * useOrig);
        data[i + 1] = Math.round(pg * (1 - useOrig) + data[i + 1] * useOrig);
        data[i + 2] = Math.round(pb * (1 - useOrig) + data[i + 2] * useOrig);
        data[i + 3] = Math.max(data[i + 3], targetA);
      } else if (isBottomOutlineZone && outlineMix > 0.15) {
        // Blend clean cel outline seamlessly into the bottom edge
        data[i] = Math.round(data[i] * (1 - outlineMix * 0.85) + outline[0] * outlineMix * 0.85);
        data[i + 1] = Math.round(data[i + 1] * (1 - outlineMix * 0.85) + outline[1] * outlineMix * 0.85);
        data[i + 2] = Math.round(data[i + 2] * (1 - outlineMix * 0.85) + outline[2] * outlineMix * 0.85);
        data[i + 3] = Math.min(data[i + 3], targetA);
      }
    }
  }

  // 5. Final smooth anti-aliased cel edge + color decontamination
  keepLargestComponent(img, 24);
  smoothAndDecontaminateEdges(img, { shrinkPx: 0.35 });
  saveRGBA(img, path.join(OUT_DIR, "torso_smile.png"));
  console.log("Cleaned torso_smile.png:", `${w}x${h}`);
}

/**
 * Cleans arm_near_open.png (109x60):
 * 1. Peels bright-orange torso-bleed smudge outside the bottom-right white paw cel outline
 * 2. Peels any residual yellow exterior halo & stray pixels
 * 3. Rounds & gently feathers left shoulder edge (Bluey-style seamless torso blend)
 */
function processArmNear() {
  const img = loadRGBA(path.join(SRC_DIR, "arm_near_open.png"));
  const { w, h, data } = img;

  // Peel bright-orange bleed strictly outside the white paw zone (x >= 65, y >= 32)
  peelExterior(
    img,
    (x, y, r, g, b, a) => {
      if (isYellowSheetHalo(x, y, r, g, b, a)) return true;
      if (x >= 66 && y >= 32) {
        // Bright orange torso bleed outside the taupe-brown paw outline
        // Paw outline has (r - b) ~ 38..58; orange bleed has (r - b) ~ 92..150 and r > 198
        if (r >= 198 && g <= 174 && r - b >= 82) return true;
      }
      return false;
    },
    20,
  );

  keepLargestComponent(img, 24);
  smoothAndDecontaminateEdges(img, { shrinkPx: 0.3 });

  // Softly round & feather the leftmost shoulder cap (x=0..12) like bluey/sprites/arm_near_open.png
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < 14; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] === 0) continue;
      const ny = (y - 26) / 22;
      const roundOffset = Math.max(0, ny * ny) * 5.0;
      const fade = smoothstep(2.5 + roundOffset, 10.5 + roundOffset * 0.5, x);
      data[i + 3] = Math.round(data[i + 3] * fade);
    }
  }

  saveRGBA(img, path.join(OUT_DIR, "arm_near_open.png"));
  console.log("Cleaned arm_near_open.png:", `${w}x${h}`);
}

/**
 * Cleans & straightens arm_far.png into a crisp horizontal 109x60 sprite
 * (matching arm_near_open.png & bluey/sprites/arm_far.png so drawArmFar's horizontal
 * mesh bends seamlessly with ZERO triangular shoulder gap!).
 */
function processArmFar() {
  const src = loadRGBA(path.join(SRC_DIR, "arm_far.png"));
  // Clean yellow halo blobs from the source diagonal sprite first
  peelExterior(src, isYellowSheetHalo);
  keepLargestComponent(src, 24);
  smoothAndDecontaminateEdges(src, { shrinkPx: 0.35 });

  // Measure clean source arm bounds & rotate by -41.5 deg into a crisp 109x60 horizontal sprite
  const outW = 109;
  const outH = 60;
  const out = { w: outW, h: outH, data: new Uint8Array(outW * outH * 4) };

  const deg = -41.5;
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Source pivot (approx center of forearm/paw axis) -> destination center
  const srcCx = 53.0;
  const srcCy = 35.5;
  const dstCx = 57.5;
  const dstCy = 29.0;
  const scale = 1.02; // slight match to arm_near_open thickness (~43px arm shaft)

  const sampleBilinear = (sx, sy) => {
    if (sx < -0.5 || sy < -0.5 || sx > src.w - 0.5 || sy > src.h - 0.5) return [0, 0, 0, 0];
    const x0 = clamp(Math.floor(sx), 0, src.w - 1);
    const y0 = clamp(Math.floor(sy), 0, src.h - 1);
    const x1 = clamp(x0 + 1, 0, src.w - 1);
    const y1 = clamp(y0 + 1, 0, src.h - 1);
    const fx = clamp(sx - x0, 0, 1);
    const fy = clamp(sy - y0, 0, 1);
    const idx = [
      (y0 * src.w + x0) * 4,
      (y0 * src.w + x1) * 4,
      (y1 * src.w + x0) * 4,
      (y1 * src.w + x1) * 4,
    ];
    const wts = [(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy];
    let r = 0, g = 0, b = 0, a = 0, aw = 0;
    for (let k = 0; k < 4; k++) {
      const sa = src.data[idx[k] + 3] / 255;
      const wA = wts[k] * sa;
      r += src.data[idx[k]] * wA;
      g += src.data[idx[k] + 1] * wA;
      b += src.data[idx[k] + 2] * wA;
      a += wA;
      aw += wA;
    }
    if (aw < 1e-4) return [0, 0, 0, 0];
    return [r / aw, g / aw, b / aw, clamp(a * 255, 0, 255)];
  };

  // 2x2 supersampled rotation
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      let sr = 0, sg = 0, sb = 0, sa = 0, sw = 0;
      for (const oy of [-0.25, 0.25]) {
        for (const ox of [-0.25, 0.25]) {
          const dx = (x + ox - dstCx) / scale;
          const dy = (y + oy - dstCy) / scale;
          // Inverse rotate by -rad (i.e. +41.5 deg) to map dst -> src
          const sx = srcCx + dx * cos + dy * sin;
          const sy = srcCy - dx * sin + dy * cos;
          const [r, g, b, a] = sampleBilinear(sx, sy);
          const wa = a / 255;
          sr += r * wa;
          sg += g * wa;
          sb += b * wa;
          sa += wa;
          sw += wa;
        }
      }
      const i = (y * outW + x) * 4;
      if (sw > 1e-4) {
        out.data[i] = Math.round(sr / sw);
        out.data[i + 1] = Math.round(sg / sw);
        out.data[i + 2] = Math.round(sb / sw);
        out.data[i + 3] = Math.round(clamp((sa / 4) * 255, 0, 255));
      }
    }
  }

  // Measure top & bottom y of the straightened orange forearm around x=36..48 so our shoulder cap matches EXACTLY!
  let armTop = 100, armBot = 0;
  for (let x = 36; x <= 48; x++) {
    for (let y = 0; y < outH; y++) {
      if (out.data[(y * outW + x) * 4 + 3] > 200) {
        if (y < armTop) armTop = y;
        if (y > armBot) armBot = y;
      }
    }
  }
  const midY = 0.5 * (armTop + armBot);
  const halfH = Math.max(16, 0.5 * (armBot - armTop));

  // Complete the clipped left shoulder capsule (x=4..42) seamlessly with Oren's darker far-arm fur + tiger stripe + cel outline!
  const furLight = [226, 146, 70];
  const furStripe = [188, 105, 44];
  const outlineCol = [166, 94, 42];
  const capCx = 20.0;

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x <= 44; x++) {
      // Capsule SDF from left rounded cap (capCx, midY) to x=44 with radius=halfH
      const dx = Math.min(0, x - capCx);
      const dy = y - midY;
      const dist = Math.hypot(dx, dy) - halfH;
      const i = (y * outW + x) * 4;

      // Trim any diagonal source corner poking outside the clean rounded shoulder capsule on left half
      if (dist > 1.2) {
        if (x <= 32) out.data[i + 3] = 0;
        continue;
      }

      const curA = out.data[i + 3];
      const capA = smoothstep(0.9, -0.8, dist);
      // Soft shoulder fade on the leftmost 10px so it tucks invisibly behind Oren's torso
      const shoulderFade = smoothstep(capCx - halfH + 0.5, capCx - halfH + 9.5, x);

      // Far-arm stripe band sits around x=16..31 (matching arm_near_open's stripe)
      const stripeMix = smoothstep(14, 18, x) * smoothstep(32, 28, x);
      let pr = furLight[0] * (1 - stripeMix) + furStripe[0] * stripeMix;
      let pg = furLight[1] * (1 - stripeMix) + furStripe[1] * stripeMix;
      let pb = furLight[2] * (1 - stripeMix) + furStripe[2] * stripeMix;

      // Crisp 3px cel outline along top, bottom, and rounded left shoulder cap
      const outlineMix = smoothstep(-3.4, -1.5, dist);
      pr = pr * (1 - outlineMix) + outlineCol[0] * outlineMix;
      pg = pg * (1 - outlineMix) + outlineCol[1] * outlineMix;
      pb = pb * (1 - outlineMix) + outlineCol[2] * outlineMix;

      const targetA = Math.round(capA * shoulderFade * 255);

      if (curA < 245 && targetA > curA) {
        const origW = curA / 255;
        out.data[i] = Math.round(pr * (1 - origW) + out.data[i] * origW);
        out.data[i + 1] = Math.round(pg * (1 - origW) + out.data[i + 1] * origW);
        out.data[i + 2] = Math.round(pb * (1 - origW) + out.data[i + 2] * origW);
        out.data[i + 3] = targetA;
      } else if (x < capCx - halfH + 10) {
        // Apply smooth shoulder fade even to existing rotated pixels on the left cap
        out.data[i + 3] = Math.min(curA, targetA);
      }
    }
  }

  keepLargestComponent(out, 20);
  smoothAndDecontaminateEdges(out, { shrinkPx: 0.25 });
  saveRGBA(out, path.join(OUT_DIR, "arm_far.png"));
  console.log("Cleaned & straightened arm_far.png:", `${outW}x${outH} (shaft y=${armTop}..${armBot})`);
}

/**
 * Cleans leg_near.png (66x97):
 * Removes yellow halo, stray pixels, smooths edges, and softly rounds/feathers top hip rim.
 */
function processLegNear() {
  const img = loadRGBA(path.join(SRC_DIR, "leg_near.png"));
  const { w, h, data } = img;
  peelExterior(img, isYellowSheetHalo);
  keepLargestComponent(img, 24);
  smoothAndDecontaminateEdges(img, { shrinkPx: 0.35 });

  // Softly clean & feather the top hip rim (y=0..10) so it tucks seamlessly under torso
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] === 0) continue;
      const nx = (x - 30) / 26;
      const curveY = 4.0 + Math.max(0, nx * nx) * 4.5;
      const fade = smoothstep(curveY, curveY + 4.5, y);
      data[i + 3] = Math.round(data[i + 3] * fade);
    }
  }

  saveRGBA(img, path.join(OUT_DIR, "leg_near.png"));
  console.log("Cleaned leg_near.png:", `${w}x${h}`);
}

/**
 * Cleans leg_far.png (69x104):
 * 1. Trims the jagged diagonal top-right spike (y=0..18, x>51) and rounds the top hip cap cleanly
 * 2. Peels yellow halo, removes stray blobs, smooths & decontaminates edges
 */
function processLegFar() {
  const img = loadRGBA(path.join(SRC_DIR, "leg_far.png"));
  const { w, h, data } = img;

  // Trim diagonal spike extending outside the leg shaft (x=5..51) at top (y < 20)
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (x > 52) {
        data[i + 3] = 0;
        continue;
      }
      // Smooth rounded top hip arch over x=5..51, cresting at y=11
      const nx = (x - 28.0) / 23.0;
      const domeY = 10.5 + nx * nx * 7.5;
      if (y < domeY) {
        data[i + 3] = 0;
      }
    }
  }

  peelExterior(img, isYellowSheetHalo);
  keepLargestComponent(img, 24);
  smoothAndDecontaminateEdges(img, { shrinkPx: 0.35 });

  // Soft 4.5px top-hip feather along the dome so it tucks invisibly under Oren's torso
  for (let y = 0; y < 26; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] === 0) continue;
      const nx = (x - 28.0) / 23.0;
      const domeY = 10.5 + nx * nx * 7.5;
      const fade = smoothstep(domeY, domeY + 4.5, y);
      data[i + 3] = Math.round(data[i + 3] * fade);
    }
  }

  saveRGBA(img, path.join(OUT_DIR, "leg_far.png"));
  console.log("Cleaned leg_far.png:", `${w}x${h}`);
}

/**
 * Cleans & correctly orients tail.png (143x99):
 * 1. Peels ALL yellow halo & destroys all detached floating yellow blotches
 * 2. Smooths & decontaminates edges
 * 3. Flips horizontally so ROOT is on LEFT (x=0) and WHITE TIP is on RIGHT (x=w-1),
 *    matching bluey/sprites/tail.png so drawTail(flip=true) places root at hip and white tip outward!
 * 4. Softly feathers the chopped diagonal root edge (now on left) so it tucks cleanly behind the torso.
 */
function processTail() {
  const img = loadRGBA(path.join(SRC_DIR, "tail.png"));
  const { w, h, data } = img;

  peelExterior(img, isYellowSheetHalo);
  keepLargestComponent(img, 24);
  smoothAndDecontaminateEdges(img, { shrinkPx: 0.35 });

  // Flip horizontally (root -> left, white tip -> right)
  const flipped = { w, h, data: new Uint8Array(w * h * 4) };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + (w - 1 - x)) * 4;
      const di = (y * w + x) * 4;
      flipped.data[di] = data[si];
      flipped.data[di + 1] = data[si + 1];
      flipped.data[di + 2] = data[si + 2];
      flipped.data[di + 3] = data[si + 3];
    }
  }

  // Softly smooth/feather the root edge on the left (and trim the tiny pointed corner at x < 16)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < 24; x++) {
      const i = (y * w + x) * 4;
      if (flipped.data[i + 3] === 0) continue;
      if (x < 14) {
        flipped.data[i + 3] = 0;
      } else {
        const fade = smoothstep(14, 22, x);
        flipped.data[i + 3] = Math.round(flipped.data[i + 3] * fade);
      }
    }
    let leftX = -1;
    for (let x = 14; x < 48; x++) {
      if (flipped.data[(y * w + x) * 4 + 3] > 20) {
        leftX = x;
        break;
      }
    }
    if (leftX >= 14 && leftX < 40 && y < 48) {
      for (let x = leftX; x < Math.min(w, leftX + 6); x++) {
        const i = (y * w + x) * 4;
        const fade = smoothstep(leftX, leftX + 5.5, x);
        flipped.data[i + 3] = Math.round(flipped.data[i + 3] * fade);
      }
    }
  }

  saveRGBA(flipped, path.join(OUT_DIR, "tail.png"));
  console.log("Cleaned & flipped tail.png:", `${w}x${h}`);
}

processTorso();
processArmNear();
processArmFar();
processLegNear();
processLegFar();
processTail();
console.log("All 6 Oren sprites cleaned successfully!");
