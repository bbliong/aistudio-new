import {NIGHT_STARS, TimeOfDayId} from './timeOfDay';

export interface SkyTransformOptions {
  timeOfDayId: TimeOfDayId;
  isOutdoor: boolean;
  fxEnabled: boolean;
  strength: number;
  /** True for glass-roof/skylight indoor rooms (greenhouse, attic skylight, treehouse, lighthouse) */
  allowTopEdgeGlass?: boolean;
}

export interface WindowPaneBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  area: number;
}

export interface SkySegmentationResult {
  /** 0..1 soft matte for pure sky pixels (includes erased daytime sun & indoor window sky panes) */
  skyMask: Float32Array;
  /** 0..1 soft matte for painted clouds in the sky / window */
  cloudMask: Float32Array;
  /** 0..1 soft matte for outdoor greenery/fences visible through indoor glass windows/doors */
  windowOutdoorMask: Float32Array;
  /** Detected indoor window sky pane bounding boxes (sorted largest-first) */
  windowBoxes: WindowPaneBox[];
  /** Fraction of total pixels detected as sky + cloud + window outdoor scenery */
  skyCoverage: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Strict sky-blue seed detector (matches pastel cyan/blue sky in both outdoor plates & indoor windows) */
export function isCoreSkyBlue(r: number, g: number, b: number): boolean {
  return (
    b >= 202 &&
    g >= 186 &&
    r >= 152 &&
    b - r >= 12 &&
    b >= g - 8 &&
    g - r >= 6
  );
}

/** Broader sky flood-fill candidate (covers soft cyan horizon & pale sunlit morning sky wash, excludes trees/blossoms/wood/ocean) */
export function isOutdoorSkyCandidate(
  r: number,
  g: number,
  b: number,
  yNorm: number,
): boolean {
  if (yNorm > 0.64) return false;
  const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  if (maxC < 180 || minC < 142) return false;

  // Exclude pink cherry blossoms / warm salmon roofs / terracotta walls (r significantly above g)
  if (r - g > 16) return false;
  // Exclude green trees & grassy hills (g significantly above b)
  if (g - b > 24) return false;
  // Exclude deep teal ocean water (r too low compared to g/b)
  if (r < 164 && g - r > 30) return false;

  // Cyan/blue sky or pale cool horizon sky (leaves warm cream clouds & yellow suns for Step 2)
  if (b >= r + 2 && b >= g - 12) return true;
  // Smooth pale neutral/cool horizon mist right above ocean/hills (never warm cream clouds where r - b >= 18)
  if (yNorm < 0.56 && minC >= 196 && b >= 200 && r - b <= 16 && g - b <= 14) {
    return true;
  }
  return false;
}

/** Identifies painted bright yellow daytime sun pixels inside the sky so they are erased at Sunset/Night */
export function isPaintedYellowSunPixel(r: number, g: number, b: number): boolean {
  return r >= 228 && g >= 190 && r >= g - 8 && r - b >= 42 && g - b >= 24;
}

/** Bright cream / white / yellow pixels inside upper sky (clouds or painted cartoon sun) */
export function isBrightSkyIslandPixel(r: number, g: number, b: number): boolean {
  if (isPaintedYellowSunPixel(r, g, b)) return true;
  const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  // Must be very luminous and not green foliage or dark outline
  if (maxC < 224 || minC < 126) return false;
  if (g - r > 14) return false;
  // Exclude strong pink blossoms (r > g + 22 while b > g)
  if (r - g > 22 && b >= g) return false;
  return true;
}

/** Muted or bright cyan-blue glass sky seen through indoor windows & arched door transoms */
export function isIndoorBlueGlassPixel(r: number, g: number, b: number): boolean {
  return (
    b >= 184 &&
    g >= 180 &&
    r >= 146 &&
    b - r >= 10 &&
    b >= g - 6 &&
    g - r >= 4
  );
}

/**
 * Overexposed backlit white / pale ice-cyan window sky (e.g. kitchen_sunny, school_classroom, living_stairs).
 * Strictly rejects warm cream indoor walls where r - b > 10 and mint walls where b < 232.
 */
export function isBacklitWindowGlassPixel(r: number, g: number, b: number): boolean {
  return r >= 232 && g >= 240 && b >= 232 && r - b <= 10 && g >= r - 2 && b >= r - 10;
}

/** Sunlit pastel outdoor foliage / trees / bushes seen through indoor glass (never cream/white walls!) */
export function isWindowOutdoorFoliagePixel(r: number, g: number, b: number): boolean {
  const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  if (maxC < 176 || minC < 96) return false;
  // Unmistakable pastel sunlit outdoor green (rejects warm cream walls where r > g + 4 & yellow tiles)
  return g >= 162 && g >= r - 4 && g >= b + 8 && r - g <= 6;
}

/** Cool white/pale-mint picket fence or glass highlight strictly touching outdoor bushes inside a window */
function isWindowCoolFencePixel(r: number, g: number, b: number): boolean {
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  return minC >= 202 && b >= 210 && b >= r - 2 && g >= r - 2;
}

/** Sunlit hazy lower glass pane pixels (cool mint-white glass veil behind lower kitchen window panes; rejects warm wood frames where r > g) */
function isWindowBacklitHazePixel(r: number, g: number, b: number): boolean {
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  return g >= 210 && minC >= 186 && g >= r + 3 && b >= r - 10;
}

/**
 * Segments sky, clouds, and (for indoor scenes) outdoor scenery behind glass windows cleanly
 * without bleeding into trees, roofs, cherry blossoms, ocean water, or indoor walls/rugs/ceilings.
 */
export function segmentSkyAndClouds(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  isOutdoor: boolean,
  allowTopEdgeGlass = false,
): SkySegmentationResult {
  const total = width * height;
  const skyBinary = new Uint8Array(total);
  const cloudBinary = new Uint8Array(total);
  const windowOutdoorBinary = new Uint8Array(total);
  const windowBoxes: WindowPaneBox[] = [];
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);

  const maxSkyY = Math.floor(height * (isOutdoor ? 0.62 : 0.56));
  const maxCloudY = Math.floor(height * (isOutdoor ? 0.57 : 0.55));

  if (isOutdoor) {
    // 1. Seed BFS from core sky-blue pixels along top strip & open upper sky
    let qHead = 0;
    let qTail = 0;
    const topSeedLimitY = Math.max(2, Math.floor(height * 0.44));
    for (let y = 0; y < topSeedLimitY; y++) {
      const yNorm = y / height;
      const rowOff = y * width;
      for (let x = 0; x < width; x++) {
        const idx = rowOff + x;
        const p = idx * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const isSeed =
          y < Math.max(3, Math.floor(height * 0.08))
            ? isOutdoorSkyCandidate(r, g, b, yNorm)
            : isCoreSkyBlue(r, g, b) && b >= 210;
        if (isSeed && !visited[idx]) {
          visited[idx] = 1;
          skyBinary[idx] = 1;
          queue[qTail++] = idx;
        }
      }
    }

    // Expand across connected sky pixels (stops at cartoon outlines, trees, hills, roofs, shoreline)
    while (qHead < qTail) {
      const curr = queue[qHead++];
      const cx = curr % width;
      const cy = (curr - cx) / width;

      // 4-neighbor expansion
      const neighbors = [
        cx > 0 ? curr - 1 : -1,
        cx + 1 < width ? curr + 1 : -1,
        cy > 0 ? curr - width : -1,
        cy + 1 < maxSkyY ? curr + width : -1,
      ];
      for (let n = 0; n < 4; n++) {
        const ni = neighbors[n];
        if (ni < 0 || visited[ni]) continue;
        const ny = (ni / width) | 0;
        const p = ni * 4;
        if (isOutdoorSkyCandidate(rgba[p], rgba[p + 1], rgba[p + 2], ny / height)) {
          visited[ni] = 1;
          skyBinary[ni] = 1;
          queue[qTail++] = ni;
        }
      }
    }
  } else {
    // Indoor mode: Detect BOTH cyan-blue glass panes AND overexposed backlit white/ice-cyan window panes
    // (e.g. living_stairs patio doors & transoms, kitchen_sunny, school_classroom, house_greenhouse)
    const indoorVisited = new Uint8Array(total);
    const minWindowPaneArea = Math.max(36, Math.floor(total * 0.00045));
    const maxWindowPaneArea = Math.floor(total * (allowTopEdgeGlass ? 0.34 : 0.22));
    const indoorMaxSkyY = Math.floor(height * (allowTopEdgeGlass ? 0.60 : 0.56));

    // Pass 1A: Cyan/blue window sky panes & arched transom glass (plus adjacent backlit white glass glare)
    for (let y = 0; y < indoorMaxSkyY; y++) {
      const rowOff = y * width;
      for (let x = 0; x < width; x++) {
        const start = rowOff + x;
        if (indoorVisited[start]) continue;
        const sp = start * 4;
        const sr = rgba[sp];
        const sg = rgba[sp + 1];
        const sb = rgba[sp + 2];
        const isBlueSeed = isCoreSkyBlue(sr, sg, sb) || isIndoorBlueGlassPixel(sr, sg, sb);
        if (!isBlueSeed || sb < sg - 2) continue;

        let qHead = 0;
        let qTail = 0;
        indoorVisited[start] = 1;
        queue[qTail++] = start;
        let minReachedX = x;
        let maxReachedX = x;
        let minReachedY = y;
        let maxReachedY = y;

        while (qHead < qTail) {
          const curr = queue[qHead++];
          const cx = curr % width;
          const cy = (curr - cx) / width;
          if (cx < minReachedX) minReachedX = cx;
          if (cx > maxReachedX) maxReachedX = cx;
          if (cy < minReachedY) minReachedY = cy;
          if (cy > maxReachedY) maxReachedY = cy;

          const neighbors = [
            cx > 0 ? curr - 1 : -1,
            cx + 1 < width ? curr + 1 : -1,
            cy > 0 ? curr - width : -1,
            cy + 1 < indoorMaxSkyY ? curr + width : -1,
          ];
          for (let n = 0; n < 4; n++) {
            const ni = neighbors[n];
            if (ni < 0 || indoorVisited[ni]) continue;
            const p = ni * 4;
            const r = rgba[p];
            const g = rgba[p + 1];
            const b = rgba[p + 2];
            if (
              isIndoorBlueGlassPixel(r, g, b) ||
              isBacklitWindowGlassPixel(r, g, b)
            ) {
              indoorVisited[ni] = 1;
              queue[qTail++] = ni;
            }
          }
        }

        // Accept framed window panes (allow top-edge panes only in glass-roof/skylight rooms!)
        const topOk = allowTopEdgeGlass || minReachedY > 3;
        if (
          topOk &&
          qTail >= minWindowPaneArea &&
          qTail <= maxWindowPaneArea &&
          maxReachedY < indoorMaxSkyY
        ) {
          for (let i = 0; i < qTail; i++) {
            skyBinary[queue[i]] = 1;
          }
          windowBoxes.push({
            minX: minReachedX,
            minY: minReachedY,
            maxX: maxReachedX,
            maxY: maxReachedY,
            area: qTail,
          });
        }
      }
    }

    // Pass 1B: Overexposed backlit white/ice-cyan window panes (kitchen_sunny, school_classroom!)
    // Strictly requires ultra-luminous cool/neutral glow + dark frame/outdoor greenery boundary so walls never match
    const backlitVisited = new Uint8Array(total);
    const maxBacklitY = Math.floor(height * 0.54);
    const maxBacklitArea = Math.floor(total * 0.14);

    for (let y = allowTopEdgeGlass ? 0 : 4; y < maxBacklitY; y++) {
      const rowOff = y * width;
      for (let x = 0; x < width; x++) {
        const start = rowOff + x;
        if (skyBinary[start] || backlitVisited[start]) continue;
        const sp = start * 4;
        if (!isBacklitWindowGlassPixel(rgba[sp], rgba[sp + 1], rgba[sp + 2])) continue;

        let qHead = 0;
        let qTail = 0;
        backlitVisited[start] = 1;
        queue[qTail++] = start;
        let minReachedX = x;
        let maxReachedX = x;
        let minReachedY = y;
        let maxReachedY = y;
        let borderCount = 0;
        let frameOrGardenBorder = 0;
        let touchesGarden = 0;
        let touchesEdge = 0;

        while (qHead < qTail) {
          const curr = queue[qHead++];
          const cx = curr % width;
          const cy = (curr - cx) / width;
          if (cx < minReachedX) minReachedX = cx;
          if (cx > maxReachedX) maxReachedX = cx;
          if (cy < minReachedY) minReachedY = cy;
          if (cy > maxReachedY) maxReachedY = cy;
          if (cx === 0 || cx === width - 1) touchesEdge++;

          const neighbors = [
            cx > 0 ? curr - 1 : -1,
            cx + 1 < width ? curr + 1 : -1,
            cy > 0 ? curr - width : -1,
            cy + 1 < maxBacklitY ? curr + width : -1,
          ];
          for (let n = 0; n < 4; n++) {
            const ni = neighbors[n];
            if (ni < 0) continue;
            if (backlitVisited[ni]) continue;
            const p = ni * 4;
            const r = rgba[p];
            const g = rgba[p + 1];
            const b = rgba[p + 2];
            if (isBacklitWindowGlassPixel(r, g, b) || isIndoorBlueGlassPixel(r, g, b)) {
              backlitVisited[ni] = 1;
              queue[qTail++] = ni;
            } else {
              borderCount++;
              const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
              // Dark/medium cartoon window frame outline OR warm wood window sash OR sunlit green bush outside
              const isOutlineOrSash = maxC < 216 || (r > b + 24 && r < 236);
              const isOutdoorGreen = g >= 166 && g >= r - 12 && g >= b + 8 && maxC >= 182;
              if (isOutdoorGreen) {
                touchesGarden++;
                frameOrGardenBorder++;
              } else if (isOutlineOrSash) {
                frameOrGardenBorder++;
              }
            }
          }
        }

        const topOk = allowTopEdgeGlass || minReachedY > 3;
        const paneW = maxReachedX - minReachedX + 1;
        const paneH = maxReachedY - minReachedY + 1;
        const fillRatio = qTail / Math.max(1, paneW * paneH);
        const frameRatio = borderCount > 0 ? frameOrGardenBorder / borderCount : 0;
        const looksLikeWindowPane =
          topOk &&
          qTail >= minWindowPaneArea &&
          qTail <= maxBacklitArea &&
          maxReachedY < maxBacklitY - 1 &&
          paneW >= 8 &&
          paneH >= 8 &&
          fillRatio >= 0.34 &&
          frameRatio >= 0.42 &&
          (touchesGarden >= 6 || touchesEdge >= 10 || paneH >= height * 0.09);

        if (looksLikeWindowPane) {
          for (let i = 0; i < qTail; i++) {
            skyBinary[queue[i]] = 1;
          }
          windowBoxes.push({
            minX: minReachedX,
            minY: minReachedY,
            maxX: maxReachedX,
            maxY: maxReachedY,
            area: qTail,
          });
        }
      }
    }
  }

  // 2. Detect enclosed clouds, painted daytime suns & bright morning sunbeam wedges touching sky
  const cloudVisited = new Uint8Array(total);
  const compIndices = new Int32Array(total);
  const maxIslandArea = Math.floor(total * (isOutdoor ? 0.22 : 0.04));

  for (let y = 0; y < maxCloudY; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const start = rowOff + x;
      if (skyBinary[start] || cloudVisited[start]) continue;
      const sp = start * 4;
      if (!isBrightSkyIslandPixel(rgba[sp], rgba[sp + 1], rgba[sp + 2])) continue;

      let qHead = 0;
      let qTail = 0;
      cloudVisited[start] = 1;
      compIndices[qTail++] = start;

      let touchesSkyCount = 0;
      let boundaryCount = 0;
      let yellowSunCount = 0;
      let touchesBottomLimit = false;

      while (qHead < qTail) {
        const curr = compIndices[qHead++];
        const cx = curr % width;
        const cy = (curr - cx) / width;
        if (cy >= maxCloudY - 1) touchesBottomLimit = true;

        const cp = curr * 4;
        if (isPaintedYellowSunPixel(rgba[cp], rgba[cp + 1], rgba[cp + 2])) {
          yellowSunCount++;
        }

        const neighbors = [
          cx > 0 ? curr - 1 : -1,
          cx + 1 < width ? curr + 1 : -1,
          cy > 0 ? curr - width : -1,
          cy + 1 < maxCloudY ? curr + width : -1,
        ];
        for (let n = 0; n < 4; n++) {
          const ni = neighbors[n];
          if (ni < 0) {
            if (cy === 0) {
              touchesSkyCount++;
              boundaryCount++;
            }
            continue;
          }
          if (skyBinary[ni]) {
            touchesSkyCount++;
            boundaryCount++;
            continue;
          }
          if (cloudVisited[ni]) continue;
          const p = ni * 4;
          if (isBrightSkyIslandPixel(rgba[p], rgba[p + 1], rgba[p + 2])) {
            cloudVisited[ni] = 1;
            compIndices[qTail++] = ni;
          } else {
            boundaryCount++;
          }
        }
      }

      if (qTail < 12 || qTail > maxIslandArea || touchesBottomLimit) continue;

      const skyContactRatio = boundaryCount > 0 ? touchesSkyCount / boundaryCount : 0;
      const minContact = isOutdoor ? 0.24 : 0.24;
      if (skyContactRatio >= minContact && touchesSkyCount >= 6) {
        const isSunOrGlareIsland =
          yellowSunCount / qTail >= 0.16 ||
          (isOutdoor && qTail >= Math.floor(total * 0.065) && touchesSkyCount >= 40);
        if (isSunOrGlareIsland) {
          // Erase painted daytime sun or broad morning sunbeam glare by merging into pure sky!
          for (let i = 0; i < qTail; i++) {
            skyBinary[compIndices[i]] = 1;
          }
        } else {
          for (let i = 0; i < qTail; i++) {
            cloudBinary[compIndices[i]] = 1;
          }
        }
      }
    }
  }

  // 2.5 Morphological 3x3 speckle cleanup on bright sky transitions (eliminates JPEG gradient stippling)
  const skyClean = new Uint8Array(skyBinary);
  for (let y = 1; y < maxSkyY - 1; y++) {
    const rowOff = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = rowOff + x;
      if (cloudBinary[idx]) continue;
      const p = idx * 4;
      const maxC = Math.max(rgba[p], rgba[p + 1], rgba[p + 2]);
      if (maxC < 175) continue; // Keep dark cartoon outlines razor sharp
      let nSky = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const nr = (y + dy) * width;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (skyBinary[nr + x + dx]) nSky++;
        }
      }
      if (!skyBinary[idx] && nSky >= 5) {
        skyClean[idx] = 1;
      } else if (skyBinary[idx] && nSky <= 2) {
        skyClean[idx] = 0;
      }
    }
  }
  skyBinary.set(skyClean);

  // 2.6 For indoor rooms: detect sunlit outdoor greenery, bushes, trees & cool white fences visible THROUGH the same windows/glass doors!
  // Strictly framed to each window column and seeded ONLY on genuine sunlit outdoor green foliage so indoor walls/frames NEVER bleed!
  if (!isOutdoor && windowBoxes.length > 0) {
    const mullionJumpY = Math.max(8, Math.round(height * 0.032));
    const mullionJumpX = Math.max(12, Math.round(width * 0.048));
    const maxOutdoorGlassY = Math.floor(height * 0.76);

    const outVisited = new Uint8Array(total);
    const outQueue = new Int32Array(total);
    const maxOutdoorPatchArea = Math.floor(total * (allowTopEdgeGlass ? 0.22 : 0.11));

    const trySeedOutdoorGlass = (
      sx: number,
      sy: number,
      colMinX: number,
      colMaxX: number,
      colMinY: number,
      colMaxY: number,
      strictPastelGreenOnly = false,
      allowBacklitHaze = false,
    ) => {
      const effMaxY = Math.min(maxOutdoorGlassY, colMaxY);
      if (sx < 0 || sx >= width || sy < colMinY || sy >= effMaxY) return;
      const start = sy * width + sx;
      if (skyBinary[start] || cloudBinary[start] || outVisited[start]) return;
      const sp = start * 4;
      const sr = rgba[sp];
      const sg = rgba[sp + 1];
      const sb = rgba[sp + 2];
      const matchesFoliage = isWindowOutdoorFoliagePixel(sr, sg, sb);
      const matchesHaze = allowBacklitHaze && isWindowBacklitHazePixel(sr, sg, sb);
      if (!matchesFoliage && !matchesHaze) return;
      if (strictPastelGreenOnly) {
        // Horizontal door-mullion jump requires unmistakable pale sunlit outdoor foliage behind glass (never dark indoor plants!)
        const minC = Math.min(sr, sg, sb);
        const maxC = Math.max(sr, sg, sb);
        if (!(sg >= 178 && sg >= sb + 12 && minC >= 122 && maxC >= 190)) return;
      }

      let qHead = 0;
      let qTail = 0;
      outVisited[start] = 1;
      outQueue[qTail++] = start;
      let reachedBottom = false;
      let reachedTop = false;
      let usedHaze = matchesHaze;
      const boundMinX = Math.max(0, colMinX);
      const boundMaxX = Math.min(width - 1, colMaxX);
      const boundMinY = Math.max(0, colMinY);

      while (qHead < qTail) {
        const curr = outQueue[qHead++];
        const cx = curr % width;
        const cy = (curr - cx) / width;
        if (cy >= maxOutdoorGlassY - 1) reachedBottom = true;
        if (cy <= 2 && !allowTopEdgeGlass) reachedTop = true;

        const neighbors = [
          cx > boundMinX ? curr - 1 : -1,
          cx < boundMaxX ? curr + 1 : -1,
          cy > boundMinY ? curr - width : -1,
          cy + 1 < effMaxY ? curr + width : -1,
        ];
        for (let n = 0; n < 4; n++) {
          const ni = neighbors[n];
          if (ni < 0 || outVisited[ni] || skyBinary[ni] || cloudBinary[ni]) continue;
          const p = ni * 4;
          const r = rgba[p];
          const g = rgba[p + 1];
          const b = rgba[p + 2];
          // Expand into genuine outdoor green foliage, cool picket fences, or strictly jamb-contained backlit lower glass haze
          const isFolOrFence = isWindowOutdoorFoliagePixel(r, g, b) || isWindowCoolFencePixel(r, g, b);
          const isHaze = allowBacklitHaze && isWindowBacklitHazePixel(r, g, b);
          if (isFolOrFence || isHaze) {
            if (isHaze && !isFolOrFence) usedHaze = true;
            outVisited[ni] = 1;
            outQueue[qTail++] = ni;
          }
        }
      }

      if (qTail >= 20 && qTail <= maxOutdoorPatchArea && !reachedBottom && !reachedTop) {
        // Guard against jumping over the bottom window sill onto a continuous green/sage/cream indoor wall:
        // a real bush or misty lower pane inside a framed window stops at the wooden window jambs, whereas
        // an indoor wall continues seamlessly outside boundMinX / boundMaxX.
        let leftBorderHits = 0;
        let leftContinuesOutside = 0;
        let rightBorderHits = 0;
        let rightContinuesOutside = 0;
        const matchesOutdoorLike = (r: number, g: number, b: number) =>
          isWindowOutdoorFoliagePixel(r, g, b) ||
          (usedHaze && isWindowBacklitHazePixel(r, g, b));
        for (let i = 0; i < qTail; i++) {
          const ci = outQueue[i];
          const cx = ci % width;
          const cy = (ci - cx) / width;
          if (cx === boundMinX && boundMinX >= 3) {
            leftBorderHits++;
            const op = (cy * width + (boundMinX - 3)) * 4;
            if (matchesOutdoorLike(rgba[op], rgba[op + 1], rgba[op + 2])) {
              leftContinuesOutside++;
            }
          }
          if (cx === boundMaxX && boundMaxX + 3 < width) {
            rightBorderHits++;
            const op = (cy * width + (boundMaxX + 3)) * 4;
            if (matchesOutdoorLike(rgba[op], rgba[op + 1], rgba[op + 2])) {
              rightContinuesOutside++;
            }
          }
        }
        const escapedLeft = leftBorderHits >= 4 && leftContinuesOutside / leftBorderHits > 0.45;
        const escapedRight = rightBorderHits >= 4 && rightContinuesOutside / rightBorderHits > 0.45;
        const blocked = usedHaze ? escapedLeft || escapedRight : escapedLeft && escapedRight;
        if (!blocked) {
          for (let i = 0; i < qTail; i++) {
            windowOutdoorBinary[outQueue[i]] = 1;
          }
        }
      }
    };

    for (let bIdx = 0; bIdx < windowBoxes.length; bIdx++) {
      const wb = windowBoxes[bIdx];
      const paneW = wb.maxX - wb.minX + 1;
      const paneH = wb.maxY - wb.minY + 1;
      // Tight horizontal bounds strictly inside this window's column (prevents jumping outside frames onto kitchen/living walls!)
      const cMinX = Math.max(0, wb.minX - 3);
      const cMaxX = Math.min(width - 1, wb.maxX + 3);
      const cMinY = Math.max(0, wb.minY);
      const innerPaneMaxY = Math.min(
        maxOutdoorGlassY,
        wb.maxY + Math.max(mullionJumpY * 2, Math.round(paneH * 0.95)),
      );

      // 1. Seed strictly below/inside this window pane's sky pixels (catches lower sunlit bushes + hazy backlit lower glass panes!)
      for (let x = wb.minX + 1; x <= wb.maxX - 1; x += 2) {
        for (let y = wb.minY + 1; y <= Math.min(maxOutdoorGlassY - 1, wb.maxY + mullionJumpY); y++) {
          const idx = y * width + x;
          if (!skyBinary[idx] && !cloudBinary[idx]) {
            trySeedOutdoorGlass(x, y, cMinX, cMaxX, cMinY, maxOutdoorGlassY, false, false);
          }
        }
      }
      // 1B. Second pass strictly inside the window jambs [wb.minX, wb.maxX] to catch sunlit backlit haze
      // painted across lower multi-pane window glass (e.g. kitchen_sunny lower glass behind sill plant)
      if (paneW >= 24 && paneH >= 16) {
        for (let x = wb.minX + 2; x <= wb.maxX - 2; x += 3) {
          for (let y = wb.minY + 2; y <= Math.min(innerPaneMaxY - 1, wb.maxY + Math.round(paneH * 0.55)); y += 2) {
            const idx = y * width + x;
            if (!skyBinary[idx] && !cloudBinary[idx] && !windowOutdoorBinary[idx]) {
              trySeedOutdoorGlass(
                x,
                y,
                wb.minX,
                wb.maxX,
                cMinY,
                innerPaneMaxY,
                false,
                true,
              );
            }
          }
        }
      }

      // 2. Twin sliding glass-door mullion jump (e.g. living_stairs patio doors on left edge, or greenhouse glass bays)
      // Strictly disabled for small mid-wall windows & arched door transoms so walls around them NEVER get touched!
      const isTallSideGlassDoor =
        paneH >= height * 0.14 &&
        (wb.minX <= width * 0.08 || wb.maxX >= width * 0.92 || allowTopEdgeGlass);
      if (isTallSideGlassDoor) {
        const doorSpanW = Math.min(Math.round(width * 0.12), Math.max(paneW + mullionJumpX, Math.round(width * 0.09)));
        const scanStepY = Math.max(3, Math.round(paneH / 14));
        for (let y = wb.minY; y <= Math.min(maxOutdoorGlassY - 1, wb.maxY + mullionJumpY * 2); y += scanStepY) {
          for (let dx = 4; dx <= mullionJumpX; dx += 3) {
            const rx = wb.maxX + dx;
            if (rx < width) {
              trySeedOutdoorGlass(rx, y, wb.maxX + 2, Math.min(width - 1, wb.maxX + doorSpanW), cMinY, maxOutdoorGlassY, true, false);
            }
            const lx = wb.minX - dx;
            if (lx >= 0) {
              trySeedOutdoorGlass(lx, y, Math.max(0, wb.minX - doorSpanW), wb.minX - 2, cMinY, maxOutdoorGlassY, true, false);
            }
          }
        }
      }
    }
  }

  windowBoxes.sort((a, b) => b.area - a.area);

  // 3. Soft 1-pixel anti-aliased edge feathering (prevents stair-stepping around leaves/roofs/frames)
  const skyMask = new Float32Array(total);
  const cloudMask = new Float32Array(total);
  const windowOutdoorMask = new Float32Array(total);
  let skyCount = 0;

  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowOff + x;
      if (skyBinary[idx] || cloudBinary[idx] || windowOutdoorBinary[idx]) skyCount++;

      // Light 3x3 average for soft anti-aliased boundary
      let sSum = 0;
      let cSum = 0;
      let oSum = 0;
      let wSum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        const nRow = ny * width;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          const weight = dx === 0 && dy === 0 ? 4 : 1;
          const ni = nRow + nx;
          sSum += skyBinary[ni] * weight;
          cSum += cloudBinary[ni] * weight;
          oSum += windowOutdoorBinary[ni] * weight;
          wSum += weight;
        }
      }
      skyMask[idx] = sSum / wSum;
      cloudMask[idx] = cSum / wSum;
      windowOutdoorMask[idx] = oSum / wSum;
    }
  }

  return {
    skyMask,
    cloudMask,
    windowOutdoorMask,
    windowBoxes,
    skyCoverage: total > 0 ? skyCount / total : 0,
  };
}

/** Sample a multi-stop vertical RGB gradient cleanly */
function sampleGradient3(
  t: number,
  top: [number, number, number],
  mid: [number, number, number],
  bot: [number, number, number],
  midStop = 0.5,
): [number, number, number] {
  const k = clamp(t, 0, 1);
  if (k <= midStop) {
    const u = midStop > 0 ? k / midStop : 0;
    return [lerp(top[0], mid[0], u), lerp(top[1], mid[1], u), lerp(top[2], mid[2], u)];
  }
  const u = midStop < 1 ? (k - midStop) / (1 - midStop) : 1;
  return [lerp(mid[0], bot[0], u), lerp(mid[1], bot[1], u), lerp(mid[2], bot[2], u)];
}

interface WindowConeRowBounds {
  leftX: number;
  rightX: number;
  vFade: number;
  nearWindowFade: number;
}

/**
 * Computes band-free per-row unlit room surface baselines from pixels outside
 * the detected window sunlight cones, using high-percentile wall sampling (immune
 * to dark cabinets, chalkboards, and houseplants!) + smooth vertical filtering,
 * paired with smooth 2D near-window glare attenuation.
 */
function buildIndoorSunbeamNeutralizerData(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  skyMask: Float32Array,
  cloudMask: Float32Array,
  windowOutdoorMask: Float32Array,
  windowBoxes: WindowPaneBox[],
): {
  activeWindows: Array<{
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    isLeft: boolean;
    isRight: boolean;
  }>;
  rowRefLum: Float32Array;
  rowRefR: Float32Array;
  rowRefG: Float32Array;
  rowRefB: Float32Array;
  rowHasRef: Uint8Array;
  featherX: number;
  padX: number;
  padYTop: number;
} {
  const activeWindows = windowBoxes
    .filter((wb) => wb.area >= 48)
    .map((wb) => {
      const cx = (wb.minX + wb.maxX) * 0.5;
      return {
        minX: wb.minX,
        maxX: wb.maxX,
        minY: wb.minY,
        maxY: wb.maxY,
        isLeft: cx < width * 0.36,
        isRight: cx > width * 0.64,
      };
    });

  const rowRefLum = new Float32Array(height);
  const rowRefR = new Float32Array(height);
  const rowRefG = new Float32Array(height);
  const rowRefB = new Float32Array(height);
  const rowHasRef = new Uint8Array(height);
  const featherX = Math.max(12, width * 0.05);
  const padX = width * 0.048;
  const padYTop = height * 0.03;

  if (activeWindows.length === 0) {
    return {activeWindows, rowRefLum, rowRefR, rowRefG, rowRefB, rowHasRef, featherX, padX, padYTop};
  }

  // Reusable packed sample buffers per row: pack (lumByte << 24) | (r << 16) | (g << 8) | b
  const maxSamples = Math.ceil(width / 2) + 2;
  const outsideSamples = new Uint32Array(maxSamples);
  const allSamples = new Uint32Array(maxSamples);
  const minOutsideCount = Math.max(6, Math.floor(width * 0.045));
  const floorSplitY = Math.floor(height * 0.62);
  const rowIntervals: WindowConeRowBounds[] = [];

  for (let y = 0; y < height; y++) {
    rowIntervals.length = 0;
    for (let wi = 0; wi < activeWindows.length; wi++) {
      const wWin = activeWindows[wi];
      if (y < wWin.minY - padYTop) continue;
      const vFade = clamp((y - (wWin.minY - padYTop)) / Math.max(4, height * 0.035), 0, 1);
      const dy = Math.max(0, y - wWin.minY);
      const leftX = wWin.isLeft
        ? wWin.minX - padX - dy * 0.15
        : wWin.isRight
          ? wWin.minX - padX - dy * 1.32
          : wWin.minX - padX - dy * 0.70;
      const rightX = wWin.isLeft
        ? wWin.maxX + padX + dy * 1.32
        : wWin.isRight
          ? wWin.maxX + padX + dy * 0.15
          : wWin.maxX + padX + dy * 0.70;
      rowIntervals.push({leftX, rightX, vFade, nearWindowFade: 0});
    }
    if (rowIntervals.length === 0) continue;

    let outCount = 0;
    let allCount = 0;
    const rowOff = y * width;

    for (let x = 0; x < width; x += 2) {
      const idx = rowOff + x;
      if (skyMask[idx] > 0.15 || cloudMask[idx] > 0.15 || windowOutdoorMask[idx] > 0.15) continue;
      const p = idx * 4;
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      // Exclude dark furniture, chalkboards, cabinets, and potted plants from wall/floor baseline
      if (lum < (y < floorSplitY ? 142 : 120)) continue;

      let insideAny = false;
      for (let ii = 0; ii < rowIntervals.length; ii++) {
        const iv = rowIntervals[ii];
        if (x >= iv.leftX - featherX * 0.35 && x <= iv.rightX + featherX * 0.35) {
          insideAny = true;
          break;
        }
      }

      const packed = ((lum & 0xff) << 24) | ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
      allSamples[allCount++] = packed >>> 0;
      if (!insideAny) {
        outsideSamples[outCount++] = packed >>> 0;
      }
    }

    // Use 72nd percentile on upper walls (never pulled down by dark chalkboards/plants/cabinets!)
    // and 60th percentile on lower wooden floors (exact unlit floor plank color!)
    const pct = y < floorSplitY ? 0.72 : 0.60;
    if (outCount >= minOutsideCount) {
      const slice = outsideSamples.subarray(0, outCount);
      slice.sort();
      const pick = slice[Math.min(outCount - 1, Math.floor(outCount * pct))];
      rowRefLum[y] = (pick >>> 24) & 0xff;
      rowRefR[y] = (pick >>> 16) & 0xff;
      rowRefG[y] = (pick >>> 8) & 0xff;
      rowRefB[y] = pick & 0xff;
      rowHasRef[y] = 1;
    } else if (allCount >= 6) {
      const slice = allSamples.subarray(0, allCount);
      slice.sort();
      const pick = slice[Math.min(allCount - 1, Math.floor(allCount * 0.35))];
      rowRefLum[y] = (pick >>> 24) & 0xff;
      rowRefR[y] = (pick >>> 16) & 0xff;
      rowRefG[y] = (pick >>> 8) & 0xff;
      rowRefB[y] = pick & 0xff;
      rowHasRef[y] = 1;
    }
  }

  // Smooth wide vertical triangle filter (band-free across wall features while keeping wall-to-floor seam crisp)
  const smoothLum = new Float32Array(rowRefLum);
  const smoothR = new Float32Array(rowRefR);
  const smoothG = new Float32Array(rowRefG);
  const smoothB = new Float32Array(rowRefB);
  const smoothRadius = Math.max(4, Math.min(18, Math.round(height * 0.022)));
  for (let y = 0; y < height; y++) {
    if (!rowHasRef[y]) continue;
    const cLum = rowRefLum[y];
    let wSum = 0;
    let lAcc = 0;
    let rAcc = 0;
    let gAcc = 0;
    let bAcc = 0;
    const y0 = Math.max(0, y - smoothRadius);
    const y1 = Math.min(height - 1, y + smoothRadius);
    for (let ny = y0; ny <= y1; ny++) {
      if (!rowHasRef[ny]) continue;
      if (Math.abs(rowRefLum[ny] - cLum) > 22) continue;
      const wt = smoothRadius + 1 - Math.abs(ny - y);
      wSum += wt;
      lAcc += rowRefLum[ny] * wt;
      rAcc += rowRefR[ny] * wt;
      gAcc += rowRefG[ny] * wt;
      bAcc += rowRefB[ny] * wt;
    }
    if (wSum > 0) {
      smoothLum[y] = lAcc / wSum;
      smoothR[y] = rAcc / wSum;
      smoothG[y] = gAcc / wSum;
      smoothB[y] = bAcc / wSum;
    }
  }

  return {
    activeWindows,
    rowRefLum: smoothLum,
    rowRefR: smoothR,
    rowRefG: smoothG,
    rowRefB: smoothB,
    rowHasRef,
    featherX,
    padX,
    padYTop,
  };
}

/**
 * Pure pixel-level background transformer:
 * - Replaces blue daytime sky & erases yellow daytime suns with Noon / Sunset / Midnight Starry Sky
 * - Recolors clouds naturally (white midday / apricot-coral sunset / moonlit indigo night)
 * - Paints setting sun (Sore) or crescent moon + twinkling stars (Malam) strictly inside the sky matte
 *   so they appear naturally BEHIND trees, hills, roofs, and window mullions!
 * - Neutralizes painted daytime sunlight shafts & yellow floor sunlight patches coming through indoor glass at night
 * - Relights non-sky terrain, buildings, and walls harmoniously for each time of day.
 */
export function transformBackgroundPixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: SkyTransformOptions,
): SkySegmentationResult {
  const {timeOfDayId, isOutdoor, fxEnabled, allowTopEdgeGlass = false} = options;
  const s = clamp(options.strength, 0.4, 1.0);

  if (timeOfDayId === 'morning') {
    const empty = new Float32Array(width * height);
    return {
      skyMask: empty,
      cloudMask: empty,
      windowOutdoorMask: empty,
      windowBoxes: [],
      skyCoverage: 0,
    };
  }

  const seg = segmentSkyAndClouds(rgba, width, height, isOutdoor, allowTopEdgeGlass);
  const {skyMask, cloudMask, windowOutdoorMask, windowBoxes} = seg;

  // For indoor night scenes, build per-row unlit surface baselines & window light cones
  // so painted daytime sunbeams streaming through glass onto walls & wooden floors disappear cleanly!
  const sunbeamData =
    !isOutdoor && timeOfDayId === 'night' && windowBoxes.length > 0
      ? buildIndoorSunbeamNeutralizerData(
          rgba,
          width,
          height,
          skyMask,
          cloudMask,
          windowOutdoorMask,
          windowBoxes,
        )
      : null;

  // Determine vertical span of detected sky so sunset/night horizon gradient sits cleanly at the real horizon
  let minSkyRow = 0;
  let maxSkyRow = Math.floor(height * 0.5);
  if (!isOutdoor && windowBoxes.length > 0) {
    minSkyRow = height;
    maxSkyRow = 0;
    for (const wb of windowBoxes) {
      if (wb.minY < minSkyRow) minSkyRow = wb.minY;
      if (wb.maxY > maxSkyRow) maxSkyRow = wb.maxY;
    }
    if (maxSkyRow <= minSkyRow + 8) {
      minSkyRow = Math.max(0, minSkyRow - 8);
      maxSkyRow = Math.min(height - 1, maxSkyRow + 16);
    }
  } else {
    for (let y = height - 1; y >= 0; y--) {
      const rowOff = y * width;
      let found = false;
      for (let x = 0; x < width; x += 4) {
        if (skyMask[rowOff + x] > 0.35 || cloudMask[rowOff + x] > 0.35) {
          maxSkyRow = Math.max(Math.floor(height * 0.25), y);
          found = true;
          break;
        }
      }
      if (found) break;
    }
  }
  const skySpanY = Math.max(1, maxSkyRow - minSkyRow);

  // Smart celestial placement:
  // - Outdoors: pick clearest open-sky spot so crescent moon isn't buried behind clouds
  // - Indoors: place a delicate proportional crescent moon right inside the largest open glass window pane!
  let moonR = Math.max(14, Math.min(width, height) * 0.048);
  let moonCx = width * 0.81;
  let moonCy = height * 0.16;
  let hasIndoorWindowMoon = false;

  if (timeOfDayId === 'night' && fxEnabled) {
    if (isOutdoor) {
      const moonCandidates: Array<[number, number]> = [
        [0.81, 0.16],
        [0.57, 0.14],
        [0.48, 0.15],
        [0.85, 0.21],
        [0.37, 0.14],
      ];
      let bestScore = -1;
      for (const [xf, yf] of moonCandidates) {
        const cx = width * xf;
        const cy = height * yf;
        let score = 0;
        for (let oy = -2; oy <= 2; oy++) {
          for (let ox = -2; ox <= 2; ox++) {
            const sx = clamp(Math.round(cx + ox * moonR * 0.45), 0, width - 1);
            const sy = clamp(Math.round(cy + oy * moonR * 0.45), 0, height - 1);
            score += skyMask[sy * width + sx];
          }
        }
        if (score > bestScore + 1.5) {
          bestScore = score;
          moonCx = cx;
          moonCy = cy;
        }
      }
    } else if (windowBoxes.length > 0) {
      // Pick the largest indoor glass sky pane that can comfortably frame a cute crescent moon
      for (const wb of windowBoxes) {
        const pw = wb.maxX - wb.minX + 1;
        const ph = wb.maxY - wb.minY + 1;
        if (pw >= 22 && ph >= 22 && wb.area >= 320) {
          const candR = clamp(Math.min(pw, ph) * 0.22, 6.5, Math.min(width, height) * 0.036);
          // Test 3 positions inside this window pane to find the purest open sky spot
          const innerSpots: Array<[number, number]> = [
            [wb.minX + pw * 0.64, wb.minY + ph * 0.34],
            [wb.minX + pw * 0.38, wb.minY + ph * 0.34],
            [wb.minX + pw * 0.5, wb.minY + ph * 0.42],
          ];
          let bestLocal = -1;
          let bx = innerSpots[0][0];
          let by = innerSpots[0][1];
          for (const [cx, cy] of innerSpots) {
            const sx = clamp(Math.round(cx), 0, width - 1);
            const sy = clamp(Math.round(cy), 0, height - 1);
            let sc = skyMask[sy * width + sx] * 4;
            for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
              const nx = clamp(Math.round(cx + ox * candR * 0.7), 0, width - 1);
              const ny = clamp(Math.round(cy + oy * candR * 0.7), 0, height - 1);
              sc += skyMask[ny * width + nx];
            }
            if (sc > bestLocal) {
              bestLocal = sc;
              bx = cx;
              by = cy;
            }
          }
          if (bestLocal >= 5.2) {
            moonCx = bx;
            moonCy = by;
            moonR = candR;
            hasIndoorWindowMoon = true;
            break;
          }
        }
      }
    }
  }
  const moonCutX = moonCx + moonR * 0.42;
  const moonCutY = moonCy - moonR * 0.16;
  const moonCutR = moonR * 0.82;

  const sunsetSunCx = width * 0.77;
  const sunsetSunCy = Math.min(maxSkyRow * 0.78, height * 0.34);
  const sunsetSunR = Math.max(18, Math.min(width, height) * 0.055);
  const rowConeIntervals: WindowConeRowBounds[] = [];

  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    const skyT = clamp((y - minSkyRow) / skySpanY, 0, 1);

    // Precompute active indoor window sunbeam cone intervals for this scanline (O(windows) per row)
    rowConeIntervals.length = 0;
    const hasRowSunbeam = Boolean(sunbeamData && sunbeamData.rowHasRef[y]);
    if (hasRowSunbeam && sunbeamData) {
      const {activeWindows, padX, padYTop} = sunbeamData;
      for (let wi = 0; wi < activeWindows.length; wi++) {
        const wWin = activeWindows[wi];
        if (y < wWin.minY - padYTop) continue;
        const vFade = clamp((y - (wWin.minY - padYTop)) / Math.max(4, height * 0.035), 0, 1);
        const dy = Math.max(0, y - wWin.minY);
        const leftX = wWin.isLeft
          ? wWin.minX - padX - dy * 0.15
          : wWin.isRight
            ? wWin.minX - padX - dy * 1.32
            : wWin.minX - padX - dy * 0.70;
        const rightX = wWin.isLeft
          ? wWin.maxX + padX + dy * 1.32
          : wWin.isRight
            ? wWin.maxX + padX + dy * 0.15
            : wWin.maxX + padX + dy * 0.70;
        // Smooth 2D near-window glare falloff (cancels pale sunbeam veil directly around window frames with zero horizontal banding)
        const glareSpanY = Math.max(height * 0.28, (wWin.maxY - wWin.minY) * 1.95);
        const nearWindowFade =
          vFade * clamp(1 - Math.max(0, y - wWin.minY) / glareSpanY, 0, 1);
        rowConeIntervals.push({leftX, rightX, vFade, nearWindowFade});
      }
    }

    // Precompute vertical sky colors per scanline
    let skyR = 0;
    let skyG = 0;
    let skyB = 0;
    if (timeOfDayId === 'noon') {
      [skyR, skyG, skyB] = sampleGradient3(skyT, [88, 186, 250], [156, 224, 255], [220, 246, 255], 0.55);
    } else if (timeOfDayId === 'afternoon') {
      [skyR, skyG, skyB] = sampleGradient3(skyT, [104, 98, 168], [234, 126, 114], [255, 212, 134], 0.48);
    } else {
      // 'night' — deeper starry midnight indigo inside windows for crisp glass contrast
      [skyR, skyG, skyB] = isOutdoor
        ? sampleGradient3(skyT, [15, 23, 62], [28, 44, 98], [52, 74, 134], 0.52)
        : sampleGradient3(skyT, [10, 16, 52], [22, 36, 88], [44, 64, 126], 0.52);
    }

    for (let x = 0; x < width; x++) {
      const idx = rowOff + x;
      const p = idx * 4;
      const origR = rgba[p];
      const origG = rgba[p + 1];
      const origB = rgba[p + 2];

      const sAlpha = skyMask[idx];
      const cAlpha = cloudMask[idx];
      const oAlpha = windowOutdoorMask[idx];
      const totalSkyAlpha = clamp(sAlpha + cAlpha, 0, 1);

      // 1. Compute relit non-sky scene pixel (buildings, trees, grass, furniture, walls)
      let sceneR = origR;
      let sceneG = origG;
      let sceneB = origB;

      if (timeOfDayId === 'noon') {
        // Crisp bright midday daylight
        sceneR = origR * lerp(1, 1.03, s) + 3 * s;
        sceneG = origG * lerp(1, 1.05, s) + 4 * s;
        sceneB = origB * lerp(1, 1.09, s) + 6 * s;
      } else if (timeOfDayId === 'afternoon') {
        // Warm golden-hour sunset bounce across trees, buildings, and walls
        const lum = 0.299 * origR + 0.587 * origG + 0.114 * origB;
        const rT = origR * 1.04 + 10;
        const gT = origG * 0.89 + 4;
        const bT = origB * 0.72 + (lum < 110 ? 14 : 0); // Soft lavender-warm shadows
        sceneR = lerp(origR, rT, s * 0.88);
        sceneG = lerp(origG, gT, s * 0.88);
        sceneB = lerp(origB, bT, s * 0.88);
      } else {
        // 'night' — Moonlit blue-indigo outdoors / cozy warm dimmed evening indoors (contrasts with cool starry window sky!)
        if (isOutdoor) {
          sceneR = lerp(origR, origR * 0.43 + 6, s);
          sceneG = lerp(origG, origG * 0.49 + 10, s);
          sceneB = lerp(origB, origB * 0.73 + 22, s);
        } else {
          // Neutralize painted daytime sunlight shafts & yellow floor sunlight rectangles streaming through glass
          let baseR = origR;
          let baseG = origG;
          let baseB = origB;
          const lum = 0.299 * origR + 0.587 * origG + 0.114 * origB;

          if (sunbeamData && rowConeIntervals.length > 0 && totalSkyAlpha < 0.96 && oAlpha < 0.96 && lum > 142) {
            let coneW = 0;
            let nearGlareW = 0;
            const featherX = sunbeamData.featherX;
            for (let ii = 0; ii < rowConeIntervals.length; ii++) {
              const iv = rowConeIntervals[ii];
              if (x < iv.leftX - featherX || x > iv.rightX + featherX) continue;
              let hx = 1;
              if (x < iv.leftX) {
                hx = (x - (iv.leftX - featherX)) / featherX;
                hx = hx * hx * (3 - 2 * hx);
              } else if (x > iv.rightX) {
                hx = (iv.rightX + featherX - x) / featherX;
                hx = hx * hx * (3 - 2 * hx);
              }
              const wVal = hx * iv.vFade;
              if (wVal > coneW) coneW = wVal;
              const ngVal = hx * iv.nearWindowFade;
              if (ngVal > nearGlareW) nearGlareW = ngVal;
            }

            if (coneW > 0.01) {
              const refLum = sunbeamData.rowRefLum[y];
              const excess = lum - refLum;
              const warmOrBright = (origR >= origB - 6 && origG >= origB - 6) || lum > 224;
              if (excess > 4 && warmOrBright) {
                const beamMask = clamp((excess - 4) / 16, 0, 1) * coneW * s;
                const targetLum = lerp(lum, refLum + Math.min(excess * 0.08, 2.5), beamMask * 0.94);
                const lumScale = targetLum / Math.max(1, lum);
                baseR = origR * lumScale;
                baseG = origG * lumScale;
                baseB = origB * lumScale;

                // Strip the additive yellow sunlight glaze from walls/floors while preserving distinct colored props
                const isNeutralOrWarmSurface =
                  origR >= origB - 6 && origG >= origB - 6 && Math.abs(origR - origG) < 58;
                if (isNeutralOrWarmSurface) {
                  const refScale = targetLum / Math.max(1, refLum);
                  const refTintR = sunbeamData.rowRefR[y] * refScale;
                  const refTintG = sunbeamData.rowRefG[y] * refScale;
                  const refTintB = sunbeamData.rowRefB[y] * refScale;
                  const hueBlend = beamMask * 0.52;
                  baseR = lerp(baseR, refTintR, hueBlend);
                  baseG = lerp(baseG, refTintG, hueBlend);
                  baseB = lerp(baseB, refTintB, hueBlend);
                }
              }

              // Purely 2D band-free near-window glare cancellation for bright sunlit window halo cones
              // (e.g. kitchen_sunny pale white-yellow veil right next to window frame & upper sage wall)
              if (nearGlareW > 0.01 && warmOrBright) {
                const curLum = 0.299 * baseR + 0.587 * baseG + 0.114 * baseB;
                if (curLum > 184) {
                  const highFactor = clamp((curLum - 184) / 50, 0, 1);
                  const atten = 1 - 0.21 * nearGlareW * highFactor * s;
                  baseR *= atten;
                  baseG *= atten;
                  baseB *= atten * 1.02;
                }
              }
            }
          }

          const finalLum = 0.299 * baseR + 0.587 * baseG + 0.114 * baseB;
          const beamDamp = finalLum > 218 ? 1 - ((finalLum - 218) / 37) * 0.12 : 1;
          sceneR = lerp(baseR, baseR * 0.57 * beamDamp + 11, s);
          sceneG = lerp(baseG, baseG * 0.50 * beamDamp + 8, s);
          sceneB = lerp(baseB, baseB * 0.52 * beamDamp + 11, s);
        }
      }

      // 1.5 If this pixel is outdoor scenery seen THROUGH an indoor glass window/door (trees, bushes, fences!),
      // relight it with true outdoor night/sunset lighting so the backyard outside the glass matches the new sky!
      if (!isOutdoor && oAlpha > 0.004) {
        let outR = origR;
        let outG = origG;
        let outB = origB;
        if (timeOfDayId === 'noon') {
          outR = origR * 1.02 + 4;
          outG = origG * 1.05 + 5;
          outB = origB * 1.08 + 7;
        } else if (timeOfDayId === 'afternoon') {
          // Glowing golden-amber sunset garden behind glass
          outR = origR * 0.98 + 24;
          outG = origG * 0.69 + 6;
          outB = origB * 0.48 + 14;
        } else {
          // Deep moonlit twilight backyard behind glass (no more bright sunny morning bushes at midnight!)
          outR = origR * 0.26 + 5;
          outG = origG * 0.34 + 11;
          outB = origB * 0.62 + 27;
        }
        // Subtle translucent glass reflection streak across lower garden pane
        if (fxEnabled && (timeOfDayId === 'night' || timeOfDayId === 'afternoon')) {
          const glassWave = Math.sin((x * 0.036 + y * 0.052) * 1.1);
          if (glassWave > 0.90) {
            const sheen = ((glassWave - 0.90) / 0.10) * 0.085;
            outR = lerp(outR, timeOfDayId === 'night' ? 165 : 255, sheen);
            outG = lerp(outG, timeOfDayId === 'night' ? 195 : 228, sheen);
            outB = lerp(outB, timeOfDayId === 'night' ? 245 : 185, sheen);
          }
        }
        const outMix = clamp(oAlpha * s * 0.96, 0, 1);
        sceneR = lerp(sceneR, outR, outMix);
        sceneG = lerp(sceneG, outG, outMix);
        sceneB = lerp(sceneB, outB, outMix);
      }

      if (totalSkyAlpha <= 0.004) {
        rgba[p] = clampByte(sceneR);
        rgba[p + 1] = clampByte(sceneG);
        rgba[p + 2] = clampByte(sceneB);
        continue;
      }

      // 2. Compute new sky pixel (with low setting sun in Sore or crescent moon in Malam)
      let newSkyR = skyR;
      let newSkyG = skyG;
      let newSkyB = skyB;

      // For indoor windows, compute per-pane vertical gradient when pixel sits inside a specific window pane
      if (!isOutdoor && windowBoxes.length > 1) {
        for (let bi = 0; bi < windowBoxes.length; bi++) {
          const wb = windowBoxes[bi];
          if (x >= wb.minX - 1 && x <= wb.maxX + 1 && y >= wb.minY - 1 && y <= wb.maxY + 1) {
            const localT = clamp((y - wb.minY) / Math.max(1, wb.maxY - wb.minY), 0, 1);
            if (timeOfDayId === 'noon') {
              [newSkyR, newSkyG, newSkyB] = sampleGradient3(localT, [96, 192, 252], [164, 228, 255], [224, 248, 255], 0.55);
            } else if (timeOfDayId === 'afternoon') {
              [newSkyR, newSkyG, newSkyB] = sampleGradient3(localT, [110, 92, 164], [238, 128, 110], [255, 214, 128], 0.46);
            } else {
              [newSkyR, newSkyG, newSkyB] = sampleGradient3(localT, [10, 16, 52], [22, 36, 88], [46, 68, 130], 0.52);
            }
            break;
          }
        }
      }

      // Subtle diagonal architectural glass reflection streaks inside indoor windows so it truly reads as glass!
      if (!isOutdoor && fxEnabled && (timeOfDayId === 'night' || timeOfDayId === 'afternoon')) {
        const glassBand = Math.sin(x * 0.042 + y * 0.058);
        if (glassBand > 0.90) {
          const sheen = ((glassBand - 0.90) / 0.10) * (timeOfDayId === 'night' ? 0.095 : 0.085);
          newSkyR = lerp(newSkyR, timeOfDayId === 'night' ? 168 : 255, sheen);
          newSkyG = lerp(newSkyG, timeOfDayId === 'night' ? 202 : 238, sheen);
          newSkyB = lerp(newSkyB, timeOfDayId === 'night' ? 255 : 204, sheen);
        }
      }

      if (timeOfDayId === 'afternoon' && fxEnabled && isOutdoor) {
        const dx = x - sunsetSunCx;
        const dy = y - sunsetSunCy;
        const dist = Math.hypot(dx, dy);
        // Soft radial sunset glow around setting sun
        const glow = clamp(1 - dist / (sunsetSunR * 5.2), 0, 1);
        const glowSq = glow * glow;
        newSkyR += glowSq * 68;
        newSkyG += glowSq * 46;
        newSkyB += glowSq * 18;
        // Crisp warm painted sun disc
        if (dist < sunsetSunR * 1.12) {
          const disc = clamp((sunsetSunR * 1.12 - dist) / (sunsetSunR * 0.22), 0, 1);
          newSkyR = lerp(newSkyR, 255, disc * 0.92);
          newSkyG = lerp(newSkyG, 242, disc * 0.92);
          newSkyB = lerp(newSkyB, 192, disc * 0.92);
        }
      } else if (timeOfDayId === 'night' && fxEnabled && (isOutdoor || hasIndoorWindowMoon)) {
        const dx = x - moonCx;
        const dy = y - moonCy;
        const dist = Math.hypot(dx, dy);
        // Soft silvery-golden lunar halo strictly inside sky / window-glass pixels
        const halo = clamp(1 - dist / (moonR * (isOutdoor ? 4.4 : 3.4)), 0, 1);
        const haloSq = halo * halo;
        newSkyR += haloSq * (isOutdoor ? 88 : 74);
        newSkyG += haloSq * (isOutdoor ? 94 : 82);
        newSkyB += haloSq * (isOutdoor ? 102 : 98);
        // Crisp pastel crescent moon disc
        if (dist <= moonR + 1.5) {
          const outerCov = clamp(moonR + 1.0 - dist, 0, 1);
          const cutDist = Math.hypot(x - moonCutX, y - moonCutY);
          const innerKeep = clamp(cutDist - (moonCutR - 0.8), 0, 1);
          const crescent = outerCov * innerKeep;
          if (crescent > 0.01) {
            newSkyR = lerp(newSkyR, 255, crescent * 0.96);
            newSkyG = lerp(newSkyG, 245, crescent * 0.96);
            newSkyB = lerp(newSkyB, 200, crescent * 0.96);
          }
        }
      }

      // 3. Compute recolored cloud pixel (preserving painted cloud shading!)
      const cloudShade = clamp((origR * 0.35 + origG * 0.4 + origB * 0.25 - 205) / 50, 0, 1);
      let newCloudR = origR;
      let newCloudG = origG;
      let newCloudB = origB;

      if (timeOfDayId === 'noon') {
        newCloudR = lerp(236, 255, cloudShade);
        newCloudG = lerp(244, 255, cloudShade);
        newCloudB = lerp(252, 255, cloudShade);
      } else if (timeOfDayId === 'afternoon') {
        // Coral-rose cloud body with warm glowing golden-peach rim
        newCloudR = lerp(224, 255, cloudShade);
        newCloudG = lerp(146, 218, cloudShade);
        newCloudB = lerp(144, 152, cloudShade);
      } else {
        // Moonlit twilight-indigo clouds with subtle cool moonlight edge
        newCloudR = lerp(42, 74, cloudShade);
        newCloudG = lerp(56, 94, cloudShade);
        newCloudB = lerp(104, 148, cloudShade);
      }

      // Blend sky & cloud according to their soft masks
      const skyWeight = totalSkyAlpha > 0 ? sAlpha / totalSkyAlpha : 0;
      const cloudWeight = totalSkyAlpha > 0 ? cAlpha / totalSkyAlpha : 0;
      const targetR = newSkyR * skyWeight + newCloudR * cloudWeight;
      const targetG = newSkyG * skyWeight + newCloudG * cloudWeight;
      const targetB = newSkyB * skyWeight + newCloudB * cloudWeight;

      const replaceStrength =
        timeOfDayId === 'noon' ? 0.72 * s : timeOfDayId === 'afternoon' ? 0.95 * s : 0.98 * s;
      const mix = clamp(totalSkyAlpha * replaceStrength, 0, 1);

      rgba[p] = clampByte(lerp(sceneR, targetR, mix));
      rgba[p + 1] = clampByte(lerp(sceneG, targetG, mix));
      rgba[p + 2] = clampByte(lerp(sceneB, targetB, mix));
    }
  }

  // 4. Stamp crisp pastel twinkling stars strictly inside pure night-sky pixels (never over trees, roofs, or walls!)
  if (timeOfDayId === 'night' && fxEnabled) {
    const starScale = Math.max(0.75, Math.min(width, height) / 720);
    const stampStar = (
      sx: number,
      sy: number,
      rad: number,
      sparkle: boolean,
      starOp: number,
      isWarm: boolean,
    ) => {
      if (sx < 1 || sx >= width - 1 || sy < 1 || sy >= height - 1) return;
      if (skyMask[sy * width + sx] < 0.55) return;
      // Avoid stamping stars right on top of the crescent moon
      if ((isOutdoor || hasIndoorWindowMoon) && Math.hypot(sx - moonCx, sy - moonCy) < moonR * 1.45) {
        return;
      }

      const rInt = Math.ceil(rad + (sparkle ? rad * 2.6 : 1));
      const sr = isWarm ? 255 : 222;
      const sg = isWarm ? 248 : 236;
      const sb = isWarm ? 214 : 255;

      for (let dy = -rInt; dy <= rInt; dy++) {
        const py = sy + dy;
        if (py < 0 || py >= height) continue;
        for (let dx = -rInt; dx <= rInt; dx++) {
          const px = sx + dx;
          if (px < 0 || px >= width) continue;
          const pIdx = py * width + px;
          const maskVal = skyMask[pIdx];
          if (maskVal < 0.25) continue;

          const dist = Math.hypot(dx, dy);
          let alpha = clamp(1 - dist / (rad + 0.8), 0, 1);
          if (sparkle) {
            const armLen = rad * 2.8;
            if (Math.abs(dy) <= 0.9 && Math.abs(dx) <= armLen) {
              alpha = Math.max(alpha, (1 - Math.abs(dx) / armLen) * 0.85);
            }
            if (Math.abs(dx) <= 0.9 && Math.abs(dy) <= armLen) {
              alpha = Math.max(alpha, (1 - Math.abs(dy) / armLen) * 0.85);
            }
          }
          const k = clamp(alpha * starOp * maskVal, 0, 1);
          if (k <= 0.01) continue;
          const pp = pIdx * 4;
          rgba[pp] = clampByte(lerp(rgba[pp], sr, k));
          rgba[pp + 1] = clampByte(lerp(rgba[pp + 1], sg, k));
          rgba[pp + 2] = clampByte(lerp(rgba[pp + 2], sb, k));
        }
      }
    };

    for (const star of NIGHT_STARS) {
      stampStar(
        Math.round(star.xNorm * width),
        Math.round(star.yNorm * height),
        Math.max(1.2, star.radiusPx * 1.15 * starScale),
        star.sparkle,
        star.opacity * s,
        star.color.startsWith('#FFF'),
      );
    }

    // For indoor scenes: guarantee delicate twinkling stars right inside EVERY detected glass window pane!
    if (!isOutdoor && windowBoxes.length > 0) {
      const localStarPattern: Array<[number, number, number, boolean, boolean]> = [
        [0.24, 0.24, 1.5, true, true],
        [0.72, 0.22, 1.15, false, false],
        [0.44, 0.42, 1.35, true, true],
        [0.80, 0.54, 1.05, false, true],
        [0.22, 0.68, 1.2, false, false],
        [0.58, 0.72, 1.1, false, true],
      ];
      for (const wb of windowBoxes) {
        const pw = wb.maxX - wb.minX + 1;
        const ph = wb.maxY - wb.minY + 1;
        if (pw < 10 || ph < 10) continue;
        const localScale = clamp(Math.min(pw, ph) / 90, 0.65, 1.15) * starScale;
        for (const [fx, fy, baseRad, sparkle, warm] of localStarPattern) {
          stampStar(
            Math.round(wb.minX + pw * fx),
            Math.round(wb.minY + ph * fy),
            Math.max(1.0, baseRad * localScale),
            sparkle,
            0.9 * s,
            warm,
          );
        }
      }
    }
  }

  return seg;
}

// Browser LRU cache for instant switching between Pagi / Siang / Sore / Malam
interface CachedSkyResult {
  url: string;
  isBlobUrl: boolean;
}

const MAX_CACHE_SIZE = 24;
const transformedBgCache = new Map<string, CachedSkyResult>();

function cachePut(key: string, entry: CachedSkyResult) {
  if (transformedBgCache.has(key)) {
    const old = transformedBgCache.get(key)!;
    if (old.isBlobUrl && old.url !== entry.url) {
      URL.revokeObjectURL(old.url);
    }
    transformedBgCache.delete(key);
  }
  transformedBgCache.set(key, entry);
  while (transformedBgCache.size > MAX_CACHE_SIZE) {
    const firstKey = transformedBgCache.keys().next().value;
    if (!firstKey) break;
    const evicted = transformedBgCache.get(firstKey);
    if (evicted?.isBlobUrl) {
      URL.revokeObjectURL(evicted.url);
    }
    transformedBgCache.delete(firstKey);
  }
}

export function buildSkyCacheKey(sourceUrl: string, options: SkyTransformOptions): string {
  const sBucket = Math.round(clamp(options.strength, 0.4, 1.0) * 20);
  return `${sourceUrl}|${options.timeOfDayId}|${options.isOutdoor ? 'out' : 'in'}|${options.allowTopEdgeGlass ? 'skytop1' : 'skytop0'}|${options.fxEnabled ? 'fx1' : 'fx0'}|${sBucket}`;
}

/**
 * Generates (or retrieves from LRU cache) a real sky-replaced & relit background URL
 * for the given painted room plate image. Returns null if morning (no replacement needed)
 * or if the image cannot be read due to cross-origin taint.
 */
export function generateTimeOfDayBackgroundUrl(
  sourceImg: HTMLImageElement,
  sourceUrl: string,
  options: SkyTransformOptions,
): string | null {
  if (options.timeOfDayId === 'morning') return null;
  if (!sourceImg.complete || sourceImg.naturalWidth <= 0 || sourceImg.naturalHeight <= 0) {
    return null;
  }

  const key = buildSkyCacheKey(sourceUrl, options);
  const cached = transformedBgCache.get(key);
  if (cached) {
    // Refresh LRU order
    transformedBgCache.delete(key);
    transformedBgCache.set(key, cached);
    return cached.url;
  }

  // Cap canvas width at 1120px for crisp HD fidelity with ~18ms real-time pixel processing
  const maxW = 1120;
  const scale = sourceImg.naturalWidth > maxW ? maxW / sourceImg.naturalWidth : 1;
  const w = Math.max(16, Math.round(sourceImg.naturalWidth * scale));
  const h = Math.max(16, Math.round(sourceImg.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  if (!ctx) return null;

  try {
    ctx.drawImage(sourceImg, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    transformBackgroundPixels(imgData.data, w, h, options);
    ctx.putImageData(imgData, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    cachePut(key, {url: dataUrl, isBlobUrl: false});
    return dataUrl;
  } catch {
    // Cross-origin image taint: gracefully return null so CSS fallback handles it
    return null;
  }
}
