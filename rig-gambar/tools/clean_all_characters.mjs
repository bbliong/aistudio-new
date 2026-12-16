import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CHARS_DIR = path.join(REPO_ROOT, "shared", "characters");

const BIPEDAL_CHARS = new Set([
  "bambang",
  "belang",
  "bobol",
  "cupi",
  "ido",
  "ireng",
  "pobi",
  "pobo",
  "poncat",
  "pontu",
  "popo",
]);

const FLIP_TAIL_CHARS = new Set([
  "bambang",
  "belang",
  "bobol",
  "cimpuis",
  "cupi",
  "ido",
  "ireng",
  "pobi",
  "pobo",
  "poncat",
  "pontu",
  "popo",
]);

function loadRGBA(filePath) {
  const dim = execFileSync("identify", ["-format", "%w %h", filePath], { encoding: "utf8" })
    .trim()
    .split(" ")
    .map(Number);
  const raw = execFileSync("convert", [filePath, "rgba:-"], { maxBuffer: 48 * 1024 * 1024 });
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

/** Rotate 90 deg counter-clockwise (vertical arm top=shoulder/bottom=paw -> horizontal left=shoulder/right=paw) */
function rotateCCW90(img) {
  const { w, h, data } = img;
  const outW = h;
  const outH = w;
  const out = new Uint8Array(outW * outH * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // (x, y) in vertical (top=shoulder y=0, bottom=paw y=h-1)
      // -> (nx = y, ny = w - 1 - x) so shoulder is LEFT (nx=0) and paw is RIGHT (nx=h-1)
      const nx = y;
      const ny = w - 1 - x;
      const si = (y * w + x) * 4;
      const di = (ny * outW + nx) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }
  return { w: outW, h: outH, data: out };
}

/** Pad or crop canvas top-left anchored to match exact target width x height */
function fitCanvas(img, targetW, targetH) {
  if (img.w === targetW && img.h === targetH) return img;
  const out = new Uint8Array(targetW * targetH * 4);
  const copyW = Math.min(img.w, targetW);
  const copyH = Math.min(img.h, targetH);
  for (let y = 0; y < copyH; y++) {
    for (let x = 0; x < copyW; x++) {
      const si = (y * img.w + x) * 4;
      const di = (y * targetW + x) * 4;
      out[di] = img.data[si];
      out[di + 1] = img.data[si + 1];
      out[di + 2] = img.data[si + 2];
      out[di + 3] = img.data[si + 3];
    }
  }
  return { w: targetW, h: targetH, data: out };
}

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
    if (labels[p] !== bestLabel) data[p * 4 + 3] = 0;
  }
}

/**
 * Fills small enclosed transparent holes (e.g. accidental magic-wand holes inside cream paws on belang/popo)
 * using adjacent opaque interior pixel colors without touching exterior transparency.
 */
function fillSmallInteriorHoles(img, maxHolePx = 180) {
  const { w, h, data } = img;
  const vis = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  // Mark exterior transparent region reachable from image border
  let hd = 0, tl = 0;
  for (let x = 0; x < w; x++) {
    for (const y of [0, h - 1]) {
      const p = y * w + x;
      if (!vis[p] && data[p * 4 + 3] < 120) { vis[p] = 1; q[tl++] = p; }
    }
  }
  for (let y = 0; y < h; y++) {
    for (const x of [0, w - 1]) {
      const p = y * w + x;
      if (!vis[p] && data[p * 4 + 3] < 120) { vis[p] = 1; q[tl++] = p; }
    }
  }
  while (hd < tl) {
    const cur = q[hd++];
    const cx = cur % w, cy = (cur / w) | 0;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const np = ny * w + nx;
      if (!vis[np] && data[np * 4 + 3] < 120) { vis[np] = 1; q[tl++] = np; }
    }
  }

  // Any remaining unvisited transparent cluster is an interior enclosed hole
  for (let p = 0; p < w * h; p++) {
    if (vis[p] || data[p * 4 + 3] >= 120) continue;
    let hHead = 0, hTail = 0;
    const hole = [];
    vis[p] = 1;
    q[hTail++] = p;
    while (hHead < hTail) {
      const cur = q[hHead++];
      hole.push(cur);
      const cx = cur % w, cy = (cur / w) | 0;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const np = ny * w + nx;
        if (!vis[np] && data[np * 4 + 3] < 120) { vis[np] = 1; q[hTail++] = np; }
      }
    }
    if (hole.length > maxHolePx) continue;
    // Collect surrounding bright/interior fill colors around hole perimeter
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (const hp of hole) {
      const hx = hp % w, hy = (hp / w) | 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = hx + dx, ny = hy + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const ni = (ny * w + nx) * 4;
          if (data[ni + 3] >= 240) {
            const lum = 0.299 * data[ni] + 0.587 * data[ni + 1] + 0.114 * data[ni + 2];
            if (lum > 140) { sr += data[ni]; sg += data[ni + 1]; sb += data[ni + 2]; cnt++; }
          }
        }
      }
    }
    if (cnt > 0) {
      const r = Math.round(sr / cnt), g = Math.round(sg / cnt), b = Math.round(sb / cnt);
      for (const hp of hole) {
        const hi = hp * 4;
        data[hi] = r; data[hi + 1] = g; data[hi + 2] = b; data[hi + 3] = 255;
      }
    }
  }
}

/**
 * Tight, exterior-only BFS yellow-cream halo peel (maxDepth = 5).
 * Targets strictly the #faf1cd sheet background & translucent yellow rim so it NEVER
 * eats into yellow fur (maung), cream paws (popo/belang/pobi/pobo), white fur (cupi), or eyes.
 */
function peelExteriorYellowHalo(img, maxDepth = 5) {
  const { w, h, data } = img;
  const visited = new Uint8Array(w * h);
  const depth = new Int16Array(w * h);
  const qx = new Int32Array(w * h);
  const qy = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isSheetHalo = (r, g, b, a) => {
    if (a <= 38) return true;
    const dr = r - 253;
    const dg = g - 243;
    const db = b - 204;
    const dist = Math.hypot(dr, dg, db);
    const gb = g - b;
    const rg = r - g;
    // Direct sheet yellow-cream color (#faf1cd) — tight gb>=26 protects cream paws (belang/popo)
    if (dist <= 28 && gb >= 26 && rg <= 30) return true;
    // Semi-transparent yellowish fringe right outside the cel outline
    if (a <= 155 && r >= 204 && g >= 184 && b >= 122 && gb >= 24 && rg <= 42) return true;
    if (a <= 90 && r >= 175 && g >= 158 && b >= 112 && rg <= 56) return true;
    return false;
  };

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
        if (isSheetHalo(data[i], data[i + 1], data[i + 2], a)) {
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
      if (isSheetHalo(data[i], data[i + 1], data[i + 2], data[i + 3])) {
        data[i + 3] = 0;
        enqueue(nx, ny, cd + 1);
      }
    }
  }
}

function smoothAndDecontaminateEdges(img, { shrinkPx = 0.28 } = {}) {
  const { w, h, data } = img;
  const origA = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) origA[p] = data[p * 4 + 3];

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
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) acc += origA[ny * w + nx] * kv;
        }
      }
      const avg = acc / wt / 255;
      const lo = 0.24 + shrinkPx * 0.22;
      const hi = 0.78 + shrinkPx * 0.12;
      smoothA[p] = Math.round(smoothstep(lo, hi, avg) * 255);
    }
  }
  for (let p = 0; p < w * h; p++) data[p * 4 + 3] = smoothA[p];

  const srcCopy = new Uint8Array(data);
  const isCleanInterior = (p) => {
    const i = p * 4;
    if (origA[p] < 245 || smoothA[p] < 240) return false;
    const r = srcCopy[i], g = srcCopy[i + 1], b = srcCopy[i + 2];
    const dist = Math.hypot(r - 253, g - 243, b - 204);
    if (dist <= 32 && g - b >= 22) return false;
    return true;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const a = smoothA[p];
      if (a === 0) continue;
      const i = p * 4;
      const r0 = srcCopy[i], g0 = srcCopy[i + 1], b0 = srcCopy[i + 2];
      const looksYellowRim = Math.hypot(r0 - 253, g0 - 243, b0 - 204) <= 44 && g0 - b0 >= 20;
      const isSemi = a < 248;
      if (!isSemi && !(isNearEdge[p] && looksYellowRim)) continue;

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
            const wgt = 1 / (dx * dx + dy * dy + 0.5);
            const ni = np * 4;
            sr += srcCopy[ni] * wgt;
            sg += srcCopy[ni + 1] * wgt;
            sb += srcCopy[ni + 2] * wgt;
            sw += wgt;
          }
        }
      }
      if (sw > 0) {
        const blend = looksYellowRim ? 1.0 : clamp((248 - a) / 140, 0.35, 1.0);
        data[i] = Math.round(r0 * (1 - blend) + (sr / sw) * blend);
        data[i + 1] = Math.round(g0 * (1 - blend) + (sg / sw) * blend);
        data[i + 2] = Math.round(b0 * (1 - blend) + (sb / sw) * blend);
      }
    }
  }
}

/**
 * Reconstructs the hollow U-shaped arm cutout cavity at the lower belly of bipedal
 * potongan-asli/torso_smile.png sprites cleanly by interpolating belly fur across the
 * cavity and completing a smooth rounded bottom torso contour + crisp cel outline!
 */
function healBipedalTorsoArmCutout(img, ch) {
  const { w, h, data } = img;

  // 1. Measure lower-torso outer left & right walls just above the arm cutout (y = 54%..64% of h)
  let rawMaxY = 0;
  for (let y = h - 1; y >= 0; y--) {
    let solid = 0;
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] >= 180) solid++;
    if (solid >= Math.max(20, w * 0.14)) {
      rawMaxY = y;
      break;
    }
  }
  const sampleY0 = Math.floor(rawMaxY * (ch === "bambang" ? 0.72 : 0.56));
  const sampleY1 = Math.floor(rawMaxY * (ch === "bambang" ? 0.82 : 0.66));
  const leftWalls = [];
  const rightWalls = [];
  for (let y = sampleY0; y <= sampleY1; y++) {
    let lx = -1, rx = -1;
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] >= 200) {
        if (lx < 0) lx = x;
        rx = x;
      }
    }
    if (lx >= 0 && rx - lx > w * 0.45) {
      leftWalls.push(lx);
      rightWalls.push(rx);
    }
  }
  if (!leftWalls.length) return;
  leftWalls.sort((a, b) => a - b);
  rightWalls.sort((a, b) => a - b);
  const torsoL = leftWalls[Math.floor(leftWalls.length * 0.5)];
  const torsoR = rightWalls[Math.floor(rightWalls.length * 0.5)];
  const torsoW = torsoR - torsoL;

  // Find true bottom of torso body (require >= 30% of torsoW contiguous/solid so narrow leg stumps at bottom are excluded!)
  let maxSolidY = rawMaxY;
  for (let y = rawMaxY; y >= Math.floor(rawMaxY * 0.75); y--) {
    let solid = 0;
    for (let x = torsoL; x <= torsoR; x++) {
      if (data[(y * w + x) * 4 + 3] >= 180) solid++;
    }
    if (solid >= torsoW * 0.30) {
      maxSolidY = y;
      break;
    }
  }
  if (ch === "bambang") {
    // Bambang's potongan-asli has two stray leg stumps hanging down below y=348; trim cleanly at the true rounded butt curve
    maxSolidY = Math.min(maxSolidY, 349);
  }
  for (let y = maxSolidY + 2; y < h; y++) {
    for (let x = 0; x < w; x++) data[(y * w + x) * 4 + 3] = 0;
  }

  // Sample outer cel outline color from the clean lower-right torso wall (y = 72%..84% of maxSolidY)
  const outSamples = [];
  for (let y = Math.floor(maxSolidY * 0.72); y <= Math.floor(maxSolidY * 0.86); y++) {
    for (let x = w - 1; x >= Math.floor(w * 0.5); x--) {
      const i = (y * w + x) * 4;
      if (data[i + 3] >= 220) {
        const oi = (y * w + Math.max(0, x - 1)) * 4;
        outSamples.push([data[oi], data[oi + 1], data[oi + 2]]);
        break;
      }
    }
  }
  let outlineRGB = [165, 115, 72];
  if (outSamples.length >= 3) {
    outSamples.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    outlineRGB = outSamples[Math.floor(outSamples.length * 0.35)];
  }
  if (ch === "bobol") outlineRGB = [180, 104, 43];
  if (ch === "bambang") outlineRGB = [184, 138, 100];

  // 2. Build smooth lower-torso silhouette with clean rounded bottom-left & bottom-right corners
  const hipStartY = Math.floor(maxSolidY * (ch === "bambang" ? 0.67 : 0.58));
  const cornerRx = torsoW * (ch === "bambang" ? 0.32 : 0.24);
  const cornerRy = Math.max(18, maxSolidY * (ch === "bambang" ? 0.14 : 0.085));
  const bottomY = maxSolidY;
  const cxL = torsoL + cornerRx;
  const cxR = torsoR - cornerRx;
  const cyC = bottomY - cornerRy;

  const lowerLeftWall = (y) => {
    if (y <= cyC) return torsoL;
    const ny = clamp((y - cyC) / cornerRy, 0, 1);
    const nx = Math.pow(Math.max(0, 1 - Math.pow(ny, 2.2)), 1 / 2.2);
    return cxL - nx * cornerRx;
  };
  const lowerRightWall = (y) => {
    if (y <= cyC) return torsoR;
    const ny = clamp((y - cyC) / cornerRy, 0, 1);
    const nx = Math.pow(Math.max(0, 1 - Math.pow(ny, 2.2)), 1 / 2.2);
    return cxR + nx * cornerRx;
  };

  // Pre-collect row cavity bounds & smooth interior donor colors vertically to eliminate horizontal scanline streaks!
  const rowInfo = new Map();
  const sampleCleanPatch = (cx, cy, dir) => {
    let sr = 0, sg = 0, sb = 0, sw = 0;
    for (let dy = -3; dy <= 3; dy++) {
      const sy = clamp(cy + dy, hipStartY, bottomY - 3);
      for (let step = 4; step <= 14; step++) {
        const sx = clamp(cx + dir * step, 0, w - 1);
        const si = (sy * w + sx) * 4;
        if (data[si + 3] < 245) continue;
        const lum = 0.299 * data[si] + 0.587 * data[si + 1] + 0.114 * data[si + 2];
        if (ch === "bambang" && lum < 170) continue;
        const wt = 1 / (1 + dy * dy * 0.4 + (step - 4) * 0.15);
        sr += data[si] * wt;
        sg += data[si + 1] * wt;
        sb += data[si + 2] * wt;
        sw += wt;
      }
    }
    return sw > 0 ? [sr / sw, sg / sw, sb / sw] : null;
  };

  for (let y = hipStartY; y <= bottomY; y++) {
    let rx = -1;
    for (let x = w - 1; x >= Math.floor(torsoL + torsoW * 0.45); x--) {
      if (data[(y * w + x) * 4 + 3] >= 200) { rx = x; break; }
    }
    if (rx < 0) continue;
    if (ch === "bambang") {
      rx = Math.min(rx, Math.round(lowerRightWall(y)));
    }
    let existL = -1;
    for (let x = Math.max(0, Math.floor(torsoL - 8)); x < rx; x++) {
      if (data[(y * w + x) * 4 + 3] >= 200) { existL = x; break; }
    }
    const targetL = Math.round(lowerLeftWall(y));
    const fillL = existL >= 0 && existL <= targetL + 16 ? existL : targetL;

    const spans = [];
    let x = fillL;
    while (x <= rx) {
      if (data[(y * w + x) * 4 + 3] >= 235) { x++; continue; }
      const g0 = x;
      while (x <= rx && data[(y * w + x) * 4 + 3] < 235) x++;
      const g1 = x - 1;
      const ld = sampleCleanPatch(g0, y, -1);
      const rd = sampleCleanPatch(g1, y, +1);
      spans.push({ g0, g1, ld: ld || rd, rd: rd || ld });
    }
    rowInfo.set(y, { rx, targetL, fillL, spans });
  }

  // Vertically smooth donor colors across +/-5 rows so there are ZERO horizontal stripe/scanline artifacts!
  const getSmoothDonor = (y, side) => {
    let sr = 0, sg = 0, sb = 0, sw = 0;
    for (let dy = -5; dy <= 5; dy++) {
      const info = rowInfo.get(y + dy);
      if (!info || !info.spans.length) continue;
      const d = info.spans[0][side];
      if (!d) continue;
      const wt = Math.exp(-(dy * dy) / 10);
      sr += d[0] * wt; sg += d[1] * wt; sb += d[2] * wt; sw += wt;
    }
    return sw > 0 ? [sr / sw, sg / sw, sb / sw] : null;
  };

  for (let y = hipStartY; y <= bottomY; y++) {
    const info = rowInfo.get(y);
    if (!info) continue;
    const { rx, targetL, fillL, spans } = info;
    const smoothL = getSmoothDonor(y, "ld");
    const smoothR = getSmoothDonor(y, "rd");

    for (const sp of spans) {
      const leftDonor = smoothL || sp.ld;
      const rightDonor = smoothR || sp.rd;
      if (!leftDonor || !rightDonor) continue;

      const leftLum = 0.299 * leftDonor[0] + 0.587 * leftDonor[1] + 0.114 * leftDonor[2];
      const rightLum = 0.299 * rightDonor[0] + 0.587 * rightDonor[1] + 0.114 * rightDonor[2];
      const darkStripeOnLeft = ch !== "bambang" && rightLum - leftLum > 16;

      const padL = sp.g0 > fillL + 5 ? 2 : 0;
      const padR = sp.g1 < rx - 5 ? 2 : 0;
      const s0 = Math.max(fillL, sp.g0 - padL);
      const s1 = Math.min(rx, sp.g1 + padR);
      const span = Math.max(1, s1 - s0);

      for (let fx = s0; fx <= s1; fx++) {
        const rawT = (fx - s0) / span;
        const t = darkStripeOnLeft ? smoothstep(0.0, 0.22, rawT) : smoothstep(0.0, 1.0, rawT);
        let pr = leftDonor[0] * (1 - t) + rightDonor[0] * t;
        let pg = leftDonor[1] * (1 - t) + rightDonor[1] * t;
        let pb = leftDonor[2] * (1 - t) + rightDonor[2] * t;

        const distFromLeft = fx - targetL;
        const distFromBot = bottomY - y;
        const edgeDist = Math.min(distFromLeft, distFromBot);
        const outlineMix = smoothstep(3.0, 1.4, edgeDist);
        pr = pr * (1 - outlineMix) + outlineRGB[0] * outlineMix;
        pg = pg * (1 - outlineMix) + outlineRGB[1] * outlineMix;
        pb = pb * (1 - outlineMix) + outlineRGB[2] * outlineMix;

        const fi = (y * w + fx) * 4;
        const aTarget = Math.round(smoothstep(-0.5, 0.8, edgeDist) * 255);
        data[fi] = Math.round(pr);
        data[fi + 1] = Math.round(pg);
        data[fi + 2] = Math.round(pb);
        data[fi + 3] = Math.max(data[fi + 3], aTarget);
      }
    }

    // Trim any stray ragged notch/stump outside the smooth rounded lower hip silhouette on bobol & bambang
    if ((ch === "bobol" || ch === "bambang") && y >= Math.floor(maxSolidY * 0.82)) {
      const clipL = Math.round(lowerLeftWall(y));
      for (let x = 0; x < clipL - 1; x++) {
        data[(y * w + x) * 4 + 3] = 0;
      }
      if (ch === "bambang") {
        const clipR = Math.round(lowerRightWall(y));
        for (let x = clipR + 1; x < w; x++) {
          data[(y * w + x) * 4 + 3] = 0;
        }
      }
    }
  }

  // Enforce crisp continuous 2.5px cel outline around the rounded bottom curve on bobol & bambang
  if (ch === "bobol" || ch === "bambang") {
    for (let y = Math.floor(maxSolidY * 0.68); y <= bottomY; y++) {
      const wallL = lowerLeftWall(y);
      const wallR = ch === "bambang" ? lowerRightWall(y) : w - 1;
      let rx = -1;
      for (let x = Math.min(w - 1, Math.round(wallR)); x >= Math.floor(w * 0.5); x--) {
        if (data[(y * w + x) * 4 + 3] >= 200) { rx = x; break; }
      }
      if (rx < 0) continue;
      for (let x = Math.max(0, Math.floor(wallL) - 1); x <= rx; x++) {
        const fi = (y * w + x) * 4;
        if (data[fi + 3] < 120) continue;
        const distBot = bottomY - y;
        const distL = x - wallL;
        const distR = wallR - x;
        const edgeDist = ch === "bambang" && y >= cyC ? Math.min(distBot, distL, distR) : distBot;
        if (edgeDist >= 0 && edgeDist <= 3.2 && (ch === "bambang" || (x >= wallL + 6 && x <= rx - 6))) {
          const om = smoothstep(3.2, 1.4, edgeDist);
          data[fi] = Math.round(data[fi] * (1 - om) + outlineRGB[0] * om);
          data[fi + 1] = Math.round(data[fi + 1] * (1 - om) + outlineRGB[1] * om);
          data[fi + 2] = Math.round(data[fi + 2] * (1 - om) + outlineRGB[2] * om);
        }
      }
    }
  }
}

/**
 * Builds a Bluey-style full-height, 100% SOLID OPAQUE rounded hip capsule on bipedal upright legs:
 * trims jagged diagonal top cutout spikes, then extrudes the clean thigh shaft + side cel outlines
 * upward to y = 2 so zero empty air or translucent seam ever appears between legs and torso!
 */
function cleanBipedalLegTop(img, ch) {
  const { w, h, data } = img;
  const lefts = [];
  const rights = [];
  const yStart = Math.floor(h * 0.36);
  const yEnd = Math.floor(h * 0.60);
  for (let y = yStart; y <= yEnd; y++) {
    let x0 = -1, x1 = -1;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] >= 180) {
        if (ch === "pobi") {
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          if (lum >= 188) continue; // ignore stray vertical white/cream background strip on pobi's grey thigh
        }
        if (x0 < 0) x0 = x;
        x1 = x;
      }
    }
    if (x0 >= 0 && x1 - x0 >= w * 0.25) {
      lefts.push(x0);
      rights.push(x1);
    }
  }
  if (!lefts.length) return;
  lefts.sort((a, b) => a - b);
  rights.sort((a, b) => a - b);
  const shaftL = lefts[Math.floor(lefts.length * 0.5)];
  const shaftR = rights[Math.floor(rights.length * 0.5)];
  const shaftCx = 0.5 * (shaftL + shaftR);
  const shaftHalfW = Math.max(8, 0.5 * (shaftR - shaftL));

  // Find first clean full-width row below jagged top spikes
  let fullTopY = Math.floor(h * 0.24);
  for (let y = 0; y < Math.floor(h * 0.48); y++) {
    let solid = 0;
    for (let x = shaftL; x <= shaftR; x++) {
      if (data[(y * w + x) * 4 + 3] >= 200) solid++;
    }
    if (solid >= (shaftR - shaftL + 1) * 0.80) {
      fullTopY = y;
      break;
    }
  }

  // Strip glued vertical background strip outside pobi's leg outline BEFORE sampling donor rows
  if (ch === "pobi") {
    let greyR = Math.floor(w * 0.68);
    const greyRights = [];
    for (let y = Math.floor(h * 0.25); y <= Math.floor(h * 0.55); y++) {
      let x = shaftL + 4;
      while (x < w) {
        const i = (y * w + x) * 4;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (data[i + 3] < 160 || lum > 195) break;
        x++;
      }
      if (x > shaftL + 12) greyRights.push(x - 1);
    }
    if (greyRights.length) {
      greyRights.sort((a, b) => a - b);
      greyR = greyRights[Math.floor(greyRights.length * 0.5)];
    }
    for (let y = 0; y < Math.floor(h * 0.72); y++) {
      for (let x = greyR + 2; x < w; x++) {
        data[(y * w + x) * 4 + 3] = 0;
      }
    }
  }

  // Sample a clean horizontal thigh donor strip (just below fullTopY so zero jagged pixels pollute it)
  const donorY = Math.min(Math.floor(h * 0.44), fullTopY + 5);
  const donorRow = new Uint8Array(w * 4);
  for (let x = shaftL; x <= shaftR; x++) {
    // Average 3 clean vertical rows starting at donorY for noise-free extrusion
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (let dy = 0; dy <= 2; dy++) {
      const sy = Math.min(h - 1, donorY + dy);
      const si = (sy * w + x) * 4;
      if (data[si + 3] >= 220) {
        sr += data[si]; sg += data[si + 1]; sb += data[si + 2]; cnt++;
      }
    }
    const di = x * 4;
    if (cnt > 0) {
      donorRow[di] = Math.round(sr / cnt);
      donorRow[di + 1] = Math.round(sg / cnt);
      donorRow[di + 2] = Math.round(sb / cnt);
      donorRow[di + 3] = 255;
    }
  }

  // On bobol (Oren), the top extruded hip cap uses his exact warm orange torso fur (#e39a51)
  // with matching side brown cel outlines so the upper thigh flows seamlessly out of his torso!
  const bobolFur = [227, 154, 81];
  const bobolOut = [180, 104, 43];
  if (ch === "bobol") {
    for (let x = shaftL; x <= shaftR; x++) {
      const distEdge = Math.min(x - shaftL, shaftR - x);
      const om = smoothstep(3.2, 1.2, distEdge);
      const di = x * 4;
      donorRow[di] = Math.round(bobolFur[0] * (1 - om) + bobolOut[0] * om);
      donorRow[di + 1] = Math.round(bobolFur[1] * (1 - om) + bobolOut[1] * om);
      donorRow[di + 2] = Math.round(bobolFur[2] * (1 - om) + bobolOut[2] * om);
      donorRow[di + 3] = 255;
    }
  }

  // Extrude 100% SOLID opaque upper thigh capsule from donorY upward all the way to y = 2
  const topCapY = 2;
  const domeDrop = Math.max(4, Math.min(12, Math.round(shaftHalfW * 0.34)));
  const extEndY = ch === "bobol" ? Math.min(Math.floor(h * 0.28), donorY + 1) : donorY;

  for (let y = 0; y <= extEndY; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (x < shaftL || x > shaftR) {
        data[i + 3] = 0;
        continue;
      }
      const nx = (x - shaftCx) / (shaftHalfW + 0.5);
      const domeY = topCapY + nx * nx * domeDrop;
      if (y < domeY - 0.8) {
        data[i + 3] = 0;
        continue;
      }
      const di = x * 4;
      if (donorRow[di + 3] === 0) continue;
      const capA = smoothstep(domeY - 0.8, domeY + 0.8, y);
      // Softly blend extruded hip cap into existing thigh art over 4px around extEndY
      const keepBlend = y >= extEndY - 4 && data[i + 3] >= 220 ? smoothstep(extEndY - 4, extEndY, y) : 0;
      data[i] = Math.round(donorRow[di] * (1 - keepBlend) + data[i] * keepBlend);
      data[i + 1] = Math.round(donorRow[di + 1] * (1 - keepBlend) + data[i + 1] * keepBlend);
      data[i + 2] = Math.round(donorRow[di + 2] * (1 - keepBlend) + data[i + 2] * keepBlend);
      data[i + 3] = Math.round(capA * 255);
    }
  }

  // Clean stray dark smudge dot at popo leg_near bottom-right toe
  if (ch === "popo") {
    for (let y = Math.floor(h * 0.80); y < h; y++) {
      for (let x = Math.floor(w * 0.75); x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] > 0 && data[i] < 90 && data[i + 1] < 85 && data[i + 2] < 85) {
          const leftI = (y * w + Math.max(0, x - 3)) * 4;
          if (data[leftI + 3] > 200) {
            data[i] = data[leftI];
            data[i + 1] = data[leftI + 1];
            data[i + 2] = data[leftI + 2];
          }
        }
      }
    }
  }
}

/**
 * Shapes a true Bluey-style seamless rounded shoulder cap on horizontal bipedal arm_near_open.png:
 * - Rounds the left shoulder end into a smooth semicircle
 * - Dissolves the dark top & bottom cel outline across the shoulder joint into pure fur color
 * - Applies a generous smooth fade so the shoulder melts invisibly into the torso at any angle!
 */
function featherArmShoulder(img, ch) {
  const { w, h, data } = img;
  // On bobol arm_near_open, peel bright orange torso-bleed outside the bottom-right white paw outline
  if (ch === "bobol") {
    for (let y = Math.floor(h * 0.54); y < h; y++) {
      for (let x = Math.floor(w * 0.60); x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] === 0) continue;
        if (data[i] >= 198 && data[i + 1] <= 174 && data[i] - data[i + 2] >= 82) {
          data[i + 3] = 0;
        }
      }
    }
    keepLargestComponent(img, 24);
  }

  // Measure horizontal arm shaft vertical bounds in the bicep zone (x = 22%..50%)
  const tops = [];
  const bots = [];
  for (let x = Math.floor(w * 0.22); x <= Math.floor(w * 0.50); x++) {
    let tY = -1, bY = -1;
    for (let y = 0; y < h; y++) {
      if (data[(y * w + x) * 4 + 3] >= 180) {
        if (tY < 0) tY = y;
        bY = y;
      }
    }
    if (tY >= 0 && bY - tY >= h * 0.30) {
      tops.push(tY);
      bots.push(bY);
    }
  }
  if (!tops.length) return;
  tops.sort((a, b) => a - b);
  bots.sort((a, b) => a - b);
  const armTop = tops[Math.floor(tops.length * 0.5)];
  const armBot = bots[Math.floor(bots.length * 0.5)];
  const midY = 0.5 * (armTop + armBot);
  const halfH = Math.max(10, 0.5 * (armBot - armTop));

  let minX = w;
  for (let y = armTop; y <= armBot; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] >= 180) {
        if (x < minX) minX = x;
        break;
      }
    }
  }

  // Sample clean interior shoulder fur color (for bobol use exact torso warm orange #e39a51!)
  let furRGB = [227, 154, 81];
  if (ch !== "bobol") {
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    const sx0 = Math.min(w - 1, minX + Math.round(w * 0.08));
    const sx1 = Math.min(w - 1, minX + Math.round(w * 0.20));
    const sy0 = Math.round(midY - halfH * 0.35);
    const sy1 = Math.round(midY + halfH * 0.35);
    for (let y = sy0; y <= sy1; y++) {
      for (let x = sx0; x <= sx1; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] >= 230) {
          sr += data[i]; sg += data[i + 1]; sb += data[i + 2]; cnt++;
        }
      }
    }
    if (cnt > 0) furRGB = [Math.round(sr / cnt), Math.round(sg / cnt), Math.round(sb / cnt)];
  }

  const capCx = Math.max(minX + halfH * 0.72, w * 0.19);
  const outlineDissolveEnd = Math.min(w * 0.36, capCx + w * 0.11);
  const fadeStart = Math.max(0, capCx - halfH);
  const fadeEnd = Math.min(w * 0.34, fadeStart + Math.max(14, w * 0.20));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < Math.ceil(outlineDissolveEnd + 4); x++) {
      const i = (y * w + x) * 4;
      const curA = data[i + 3];
      if (curA === 0 && x >= capCx) continue;

      // Semicircular shoulder capsule SDF on the left side (x <= capCx)
      const dx = Math.min(0, x - capCx);
      const dy = y - midY;
      const dist = Math.hypot(dx, dy) - halfH;
      if (x < capCx && dist > 1.0) {
        data[i + 3] = 0;
        continue;
      }

      // Dissolve dark top & bottom cel outline into pure interior fur color across the shoulder dome
      // (so the arm merges into the torso with ZERO hard rectangular outline cut, exactly like Bluey!)
      const distFromEdge = halfH - Math.abs(dy);
      const isOutlineBand = distFromEdge < 5.5;
      const shoulderZone = smoothstep(outlineDissolveEnd, capCx * 0.65, x);
      if (curA > 0 && shoulderZone > 0) {
        // On bobol, also softly tint the very left shoulder edge toward torso warm orange so stripes don't butt into the joint
        const fillMix = isOutlineBand
          ? shoulderZone
          : ch === "bobol"
            ? smoothstep(capCx + 4, fadeStart + 4, x) * 0.92
            : 0;
        if (fillMix > 0) {
          data[i] = Math.round(data[i] * (1 - fillMix) + furRGB[0] * fillMix);
          data[i + 1] = Math.round(data[i + 1] * (1 - fillMix) + furRGB[1] * fillMix);
          data[i + 2] = Math.round(data[i + 2] * (1 - fillMix) + furRGB[2] * fillMix);
        }
      }

      // Smooth Bluey-style shoulder alpha fade into torso
      const capMask = x < capCx ? smoothstep(0.8, -0.8, dist) : 1.0;
      const hFade = smoothstep(fadeStart, fadeEnd, x);
      if (curA > 0) {
        data[i + 3] = Math.round(curA * capMask * hFade);
      } else if (x < capCx && dist < 0 && hFade > 0.05) {
        // Fill any corner concavity inside the semicircular shoulder dome with smooth fur color
        data[i] = furRGB[0];
        data[i + 1] = furRGB[1];
        data[i + 2] = furRGB[2];
        data[i + 3] = Math.round(255 * capMask * hFade);
      }
    }
  }
}

/**
 * Straightens bobol/potongan-asli/arm_far.png (41.5 deg diagonal) into a crisp horizontal 109x60 sprite
 * matching arm_near_open.png & bluey/sprites/arm_far.png, with a 100% SOLID OPAQUE shoulder capsule
 * (since arm_far renders behind the torso, solid fur prevents any gap at the chest!).
 */
function buildHorizontalBobolArmFar(srcPath) {
  let src = loadRGBA(srcPath);
  if (src.h > src.w) {
    const outW = src.h;
    const outH = src.w;
    const rot = new Uint8Array(outW * outH * 4);
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const nx = src.h - 1 - y;
        const ny = x;
        const si = (y * src.w + x) * 4;
        const di = (ny * outW + nx) * 4;
        rot[di] = src.data[si];
        rot[di + 1] = src.data[si + 1];
        rot[di + 2] = src.data[si + 2];
        rot[di + 3] = src.data[si + 3];
      }
    }
    src = { w: outW, h: outH, data: rot };
  }
  peelExteriorYellowHalo(src, 8);
  keepLargestComponent(src, 24);
  smoothAndDecontaminateEdges(src, { shrinkPx: 0.32 });

  const outW = 109;
  const outH = 60;
  const out = { w: outW, h: outH, data: new Uint8Array(outW * outH * 4) };
  const rad = (-41.5 * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const srcCx = 53.0;
  const srcCy = 35.5;
  const dstCx = 57.5;
  const dstCy = 29.0;
  const scale = 1.02;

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

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      let sr = 0, sg = 0, sb = 0, sa = 0, sw = 0;
      for (const oy of [-0.25, 0.25]) {
        for (const ox of [-0.25, 0.25]) {
          const dx = (x + ox - dstCx) / scale;
          const dy = (y + oy - dstCy) / scale;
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
  const furLight = [227, 154, 81];
  const furStripe = [188, 105, 44];
  const outlineCol = [180, 104, 43];
  const capCx = 20.0;

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x <= 44; x++) {
      const dx = Math.min(0, x - capCx);
      const dy = y - midY;
      const dist = Math.hypot(dx, dy) - halfH;
      const i = (y * outW + x) * 4;
      if (dist > 1.2) {
        if (x <= 32) out.data[i + 3] = 0;
        continue;
      }
      const curA = out.data[i + 3];
      const capA = smoothstep(0.9, -0.8, dist);
      const stripeMix = smoothstep(16, 20, x) * smoothstep(32, 28, x);
      let pr = furLight[0] * (1 - stripeMix) + furStripe[0] * stripeMix;
      let pg = furLight[1] * (1 - stripeMix) + furStripe[1] * stripeMix;
      let pb = furLight[2] * (1 - stripeMix) + furStripe[2] * stripeMix;
      const outlineMix = smoothstep(-3.4, -1.5, dist);
      pr = pr * (1 - outlineMix) + outlineCol[0] * outlineMix;
      pg = pg * (1 - outlineMix) + outlineCol[1] * outlineMix;
      pb = pb * (1 - outlineMix) + outlineCol[2] * outlineMix;
      // 100% SOLID OPAQUE shoulder cap so arm_far tucked behind chest NEVER shows a translucent gap!
      const targetA = Math.round(capA * 255);
      if (curA < 245 && targetA > curA) {
        const origW = curA / 255;
        out.data[i] = Math.round(pr * (1 - origW) + out.data[i] * origW);
        out.data[i + 1] = Math.round(pg * (1 - origW) + out.data[i + 1] * origW);
        out.data[i + 2] = Math.round(pb * (1 - origW) + out.data[i + 2] * origW);
        out.data[i + 3] = targetA;
      }
    }
  }
  keepLargestComponent(out, 20);
  smoothAndDecontaminateEdges(out, { shrinkPx: 0.25 });
  return out;
}

/** Flips tail horizontally (root -> left, tip -> right) and feathers left root edge */
function flipAndFeatherTail(img, ch) {
  const { w, h, data } = img;
  const out = { w, h, data: new Uint8Array(w * h * 4) };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + (w - 1 - x)) * 4;
      const di = (y * w + x) * 4;
      out.data[di] = data[si];
      out.data[di + 1] = data[si + 1];
      out.data[di + 2] = data[si + 2];
      out.data[di + 3] = data[si + 3];
    }
  }
  const featherW = Math.max(5, Math.min(12, Math.round(w * 0.06)));
  for (let y = 0; y < h; y++) {
    if (ch === "bobol") {
      for (let x = 0; x < 22; x++) {
        const i = (y * w + x) * 4;
        if (out.data[i + 3] === 0) continue;
        if (x < 14) out.data[i + 3] = 0;
        else out.data[i + 3] = Math.round(out.data[i + 3] * smoothstep(14, 22, x));
      }
    }
    let leftX = -1;
    for (let x = ch === "bobol" ? 14 : 0; x < Math.floor(w * 0.35); x++) {
      if (out.data[(y * w + x) * 4 + 3] > 20) { leftX = x; break; }
    }
    if (leftX >= 0 && leftX < Math.floor(w * 0.28)) {
      for (let x = leftX; x < Math.min(w, leftX + featherW); x++) {
        const i = (y * w + x) * 4;
        out.data[i + 3] = Math.round(out.data[i + 3] * smoothstep(leftX, leftX + featherW, x));
      }
    }
  }
  return out;
}

function processCharacter(ch) {
  if (ch === "bluey") return;
  const charDir = path.join(CHARS_DIR, ch);
  const cfgPath = path.join(charDir, "character.json");
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  const origDir = path.join(charDir, "potongan-asli");
  const outDir = path.join(charDir, "sprites");

  for (const [key, sp] of Object.entries(cfg.sprites || {})) {
    const f = path.basename(sp.file);
    const srcPath = fs.existsSync(path.join(origDir, f))
      ? path.join(origDir, f)
      : path.join(outDir, f);

    if (ch === "bobol" && f === "arm_far.png") {
      const armFar = buildHorizontalBobolArmFar(srcPath);
      saveRGBA(armFar, path.join(outDir, f));
      continue;
    }

    let img = loadRGBA(srcPath);

    // 1. Rotate vertical arm cutouts -90deg CCW to match horizontal character.json dimensions
    if ((f === "arm_near_open.png" || f === "arm_far.png") && img.w === sp.height && img.h === sp.width) {
      img = rotateCCW90(img);
    }

    // 2. Match exact character.json canvas size (e.g. bambang 363->364, belang 337->342)
    img = fitCanvas(img, sp.width, sp.height);

    // 3. Tight exterior-only yellow-cream halo peel (maxDepth = 5: safe for yellow/cream/white fur!)
    peelExteriorYellowHalo(img, ch === "maung" ? 4 : 6);
    keepLargestComponent(img, 24);

    // 4. Structural sprite cleanups
    if (f === "torso_smile.png" && BIPEDAL_CHARS.has(ch)) {
      healBipedalTorsoArmCutout(img, ch);
      keepLargestComponent(img, 24);
    }
    if ((f === "leg_near.png" || f === "leg_far.png") && BIPEDAL_CHARS.has(ch)) {
      fillSmallInteriorHoles(img, 180);
      cleanBipedalLegTop(img, ch);
      keepLargestComponent(img, 24);
    }
    // 5. Smooth anti-aliased cel edge + RGB decontamination
    smoothAndDecontaminateEdges(img, { shrinkPx: 0.28 });

    // 6. Apply Bluey-style seamless rounded shoulder fade AFTER edge smoothing so gradient stays silky smooth
    if (f === "arm_near_open.png" && BIPEDAL_CHARS.has(ch)) {
      featherArmShoulder(img, ch);
    }

    // 7. Fix backwards tail orientation (root left, tip right)
    if (f === "tail.png" && FLIP_TAIL_CHARS.has(ch)) {
      img = flipAndFeatherTail(img, ch);
    }

    saveRGBA(img, path.join(outDir, f));
  }
  console.log(`Cleaned [${ch}] (${Object.keys(cfg.sprites || {}).length} sprites)`);
}

const chars = fs
  .readdirSync(CHARS_DIR)
  .filter((d) => fs.existsSync(path.join(CHARS_DIR, d, "character.json")))
  .sort();

for (const ch of chars) {
  processCharacter(ch);
}
console.log("All 16 non-Bluey character packs cleanly restored!");
