/**
 * Single source of truth for Kota Halo's 3D Town road network, intersection aprons,
 * Town Square plaza bounds, and pure spatial clearance helpers.
 *
 * Consumed by both full3dTownWorld.ts (to render every road strip & filter roadside flora)
 * and unit tests (to guarantee zero buildings, hills, trees, props, or plaza rims cover
 * any road, and every moving bus/car stays strictly inside unobstructed paved lanes).
 */

export type TownRoadAxis = 'x' | 'z';

export interface TownRoadSegment {
  id: string;
  /** World-space center X of the road strip */
  x: number;
  /** World-space center Z of the road strip */
  z: number;
  /** Cross-sectional paved width of the road (perpendicular to travel axis) */
  width: number;
  /** Paved length along the travel axis */
  length: number;
  /** 'x' = East-West road, 'z' = North-South road */
  axis: TownRoadAxis;
  /** Render elevation Y (subtle layering avoids Z-fighting at crossings) */
  y: number;
}

export interface TownIntersectionApron {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
}

export interface TownRectBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Central cobblestone Town Square plaza — sits flush between Main Highway (z = 4.1) & Northern Ave (z = -11.7) */
export const TOWN3D_PLAZA_CENTER: Readonly<{x: number; z: number}> = {x: 0, z: -3.5};
export const TOWN3D_PLAZA_RADIUS = 7.5;

/**
 * Canonical list of all 12 continuous paved road strips in Kota Halo.
 * Every arterial and connector terminates cleanly at a junction with zero dead-end stubs.
 */
export const TOWN3D_ROAD_SEGMENTS: readonly TownRoadSegment[] = [
  // A) East-West Main Highway (z = 7.5, paved z ∈ [4.1, 10.9]): West Foothills (-136) <-> East Valley (+136)
  {id: 'main_highway_ew', x: 0, z: 7.5, width: 6.8, length: 272, axis: 'x', y: 0.026},
  // B) Northern Hillside Avenue (z = -14.5, paved z ∈ [-17.3, -11.7]): West Hills (-124.5) <-> East Connector (+27.1)
  {id: 'northern_hillside_ave', x: -48.7, z: -14.5, width: 5.6, length: 151.6, axis: 'x', y: 0.026},
  // C) Central Boulevard (x = 0, paved x ∈ [-3.4, +3.4]): connects Northern Ave (-14.5) through Plaza to Main Highway curb (+4.1)
  {id: 'central_boulevard_ns', x: 0, z: -5.2, width: 6.8, length: 18.6, axis: 'z', y: 0.038},
  // D) North Valley Exit Highway (x = 10.2, paved x ∈ [7.5, 12.9]): Northern Ave (-14.5) -> Far North Hills (-136)
  {id: 'north_valley_highway', x: 10.2, z: -75.25, width: 5.4, length: 121.5, axis: 'z', y: 0.038},
  // E) South Coastal Causeway (x = -1.8, paved x ∈ [-4.7, +1.1]): Main Highway (+7.5) -> Ocean Bridge (+136)
  {id: 'south_coastal_causeway', x: -1.8, z: 71.75, width: 5.8, length: 128.5, axis: 'z', y: 0.038},
  // F1) West Connector Avenue (x = -19.5, paved x ∈ [-22.1, -16.9]): Northern Ave (-14.5) <-> Main Highway (+7.5)
  {id: 'west_connector_ave', x: -19.5, z: -3.5, width: 5.2, length: 22.0, axis: 'z', y: 0.038},
  // F2) East Connector Avenue (x = 24.5, paved x ∈ [21.9, 27.1]): Northern Ave (-14.5) <-> Main Highway (+7.5)
  {id: 'east_connector_ave', x: 24.5, z: -3.5, width: 5.2, length: 22.0, axis: 'z', y: 0.038},
  // F3) South-East Coastal Connector N-S (x = 24.5, paved x ∈ [22.1, 26.9]): Main Highway (+7.5) -> SE Coastal Road (+29.2)
  {id: 'se_coastal_connector_ns', x: 24.5, z: 18.35, width: 4.8, length: 21.7, axis: 'z', y: 0.038},
  // F4) South-East Coastal Road E-W (z = 26.8, paved z ∈ [24.4, 29.2]): South Causeway (-1.8) -> SE Connector (+26.9)
  {id: 'se_coastal_road_ew', x: 12.55, z: 26.8, width: 4.8, length: 28.7, axis: 'x', y: 0.026},
  // F5) South-West Harbor Promenade (z = 35.2, paved z ∈ [32.9, 37.5]): Sunset Harbor (-22.5) -> South Causeway (-1.8)
  {id: 'sw_harbor_promenade', x: -12.15, z: 35.2, width: 4.6, length: 20.7, axis: 'x', y: 0.028},
  // F6) North-East Taman Dino Access Road (z = -43.5, paved z ∈ [-45.9, -41.1]): North Valley Hwy (10.2) -> Dino Gate (18.2)
  {id: 'ne_dino_access', x: 14.2, z: -43.5, width: 4.8, length: 8.0, axis: 'x', y: 0.034},
  // F7) North-West Fortress Hill Trailhead Apron (z = -43.5, paved z ∈ [-45.9, -41.1]): Leg 1 ramp (6.8) -> North Valley Hwy (10.2)
  {id: 'nw_fortress_apron', x: 8.5, z: -43.5, width: 4.8, length: 3.4, axis: 'x', y: 0.034},
];

/**
 * Plain-asphalt intersection junction boxes (no stray dashed centerlines crossing sideways!)
 * rendered neatly at every major T-junction and 4-way crossing.
 */
export const TOWN3D_INTERSECTION_APRONS: readonly TownIntersectionApron[] = [
  {id: 'jct_main_south_causeway', x: -1.8, z: 7.5, width: 6.2, depth: 6.6},
  {id: 'jct_main_west_conn', x: -19.5, z: 7.5, width: 5.6, depth: 6.6},
  {id: 'jct_main_east_conn', x: 24.5, z: 7.5, width: 5.6, depth: 6.6},
  {id: 'jct_north_central', x: 0, z: -14.5, width: 7.0, depth: 5.4},
  {id: 'jct_north_valley', x: 10.2, z: -14.5, width: 5.8, depth: 5.4},
  {id: 'jct_north_west_conn', x: -19.5, z: -14.5, width: 5.6, depth: 5.4},
  {id: 'jct_north_east_conn', x: 24.5, z: -14.5, width: 5.4, depth: 5.4},
  {id: 'jct_se_corner', x: 24.5, z: 26.8, width: 5.0, depth: 5.0},
  {id: 'jct_south_se_road', x: -1.8, z: 26.8, width: 6.0, depth: 5.0},
  {id: 'jct_south_harbor_prom', x: -1.8, z: 35.2, width: 6.0, depth: 4.8},
  {id: 'jct_north_dino_fortress', x: 10.2, z: -43.5, width: 5.6, depth: 5.0},
];

export function getRoadSegmentBounds(seg: TownRoadSegment): TownRectBox {
  const halfX = seg.axis === 'x' ? seg.length * 0.5 : seg.width * 0.5;
  const halfZ = seg.axis === 'z' ? seg.length * 0.5 : seg.width * 0.5;
  return {
    minX: seg.x - halfX,
    maxX: seg.x + halfX,
    minZ: seg.z - halfZ,
    maxZ: seg.z + halfZ,
  };
}

/**
 * Returns true if world coordinate (x, z) lies on (or within `margin` meters of) any paved road strip.
 */
export function isPointOnTownRoad(
  x: number,
  z: number,
  margin = 0,
  segments: readonly TownRoadSegment[] = TOWN3D_ROAD_SEGMENTS,
): boolean {
  for (const seg of segments) {
    const b = getRoadSegmentBounds(seg);
    if (
      x >= b.minX - margin &&
      x <= b.maxX + margin &&
      z >= b.minZ - margin &&
      z <= b.maxZ + margin
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Returns true if an axis-aligned rectangle overlaps any paved road strip (with optional safety margin).
 */
export function doesBoxOverlapTownRoad(
  box: TownRectBox,
  margin = 0,
  segments: readonly TownRoadSegment[] = TOWN3D_ROAD_SEGMENTS,
): boolean {
  for (const seg of segments) {
    const b = getRoadSegmentBounds(seg);
    const overlapX = box.minX < b.maxX + margin && box.maxX > b.minX - margin;
    const overlapZ = box.minZ < b.maxZ + margin && box.maxZ > b.minZ - margin;
    if (overlapX && overlapZ) {
      return true;
    }
  }
  return false;
}

/**
 * Computes the conservative world-space AABB for a rotated rectangular building footprint
 * (optionally expanded by `expandEachSide` for sidewalk aprons).
 */
export function getRotatedFootprintBounds(
  x: number,
  z: number,
  width: number,
  depth: number,
  yaw: number,
  expandEachSide = 0,
): TownRectBox {
  const hw = width * 0.5 + expandEachSide;
  const hd = depth * 0.5 + expandEachSide;
  const cos = Math.abs(Math.cos(yaw));
  const sin = Math.abs(Math.sin(yaw));
  const rx = hw * cos + hd * sin;
  const rz = hw * sin + hd * cos;
  return {
    minX: x - rx,
    maxX: x + rx,
    minZ: z - rz,
    maxZ: z + rz,
  };
}

/**
 * Returns true if a circle (e.g. Town Square plaza disc or tree trunk) overlaps any specified road segment.
 */
export function doesCircleOverlapRoadSegment(
  cx: number,
  cz: number,
  radius: number,
  seg: TownRoadSegment,
): boolean {
  const b = getRoadSegmentBounds(seg);
  const closestX = Math.max(b.minX, Math.min(cx, b.maxX));
  const closestZ = Math.max(b.minZ, Math.min(cz, b.maxZ));
  const dx = cx - closestX;
  const dz = cz - closestZ;
  return dx * dx + dz * dz < radius * radius - 1e-4;
}

/**
 * Verifies that all 4 corners of a moving vehicle's footprint rest completely inside
 * paved road surface (never driving over grass, plaza, or outside road bounds).
 */
export function isVehicleFootprintOnRoad(
  x: number,
  z: number,
  halfWidth: number,
  halfLength: number,
  axis: TownRoadAxis,
  segments: readonly TownRoadSegment[] = TOWN3D_ROAD_SEGMENTS,
): boolean {
  const hx = axis === 'x' ? halfLength : halfWidth;
  const hz = axis === 'z' ? halfLength : halfWidth;
  const corners: Array<[number, number]> = [
    [x - hx, z - hz],
    [x + hx, z - hz],
    [x - hx, z + hz],
    [x + hx, z + hz],
  ];
  return corners.every(([cx, cz]) => isPointOnTownRoad(cx, cz, 0, segments));
}

/**
 * Checks whether an elliptical sculpted Bluey hill (including max 1.22x organic contour ridge)
 * intrudes onto a paved driving road corridor.
 */
export function doesHillOverlapRoadSegment(
  hx: number,
  hz: number,
  sx: number,
  sz: number,
  seg: TownRoadSegment,
  contourFactor = 1.22,
): boolean {
  const b = getRoadSegmentBounds(seg);
  const rx = sx * contourFactor;
  const rz = sz * contourFactor;
  const closestX = Math.max(b.minX, Math.min(hx, b.maxX));
  const closestZ = Math.max(b.minZ, Math.min(hz, b.maxZ));
  const nx = (closestX - hx) / rx;
  const nz = (closestZ - hz) / rz;
  return nx * nx + nz * nz < 1.0 - 1e-4;
}
