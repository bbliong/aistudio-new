import {computeSmartPropPlacement, StagePropId} from './propsCatalog';

export interface StagePropInstance {
  uid: string;
  propId: StagePropId;
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  tintHex: string | null;
}

export interface StagePropTransformPatch {
  x?: number;
  y?: number;
  z?: number;
  rotY?: number;
  scale?: number;
  tintHex?: string | null;
}

export interface PropTintPreset {
  id: string;
  label: string;
  hex: string | null;
}

export const PROP_TINT_PRESETS: readonly PropTintPreset[] = [
  {id: 'original', label: 'Asli', hex: null},
  {id: 'peach', label: 'Persik', hex: '#F39D7E'},
  {id: 'butter', label: 'Kuning Mentega', hex: '#F4D47A'},
  {id: 'mint', label: 'Mint Pastel', hex: '#88CBAF'},
  {id: 'sky', label: 'Biru Langit', hex: '#8BBCE6'},
  {id: 'lavender', label: 'Lavender', hex: '#B9A3DE'},
  {id: 'pink', label: 'Merah Muda', hex: '#EE9BB5'},
  {id: 'cocoa', label: 'Cokelat Kayu', hex: '#B98762'},
  {id: 'cream', label: 'Krem Susu', hex: '#F4EAE0'},
];

export const PROP_BOUNDS = {
  minX: -3.6,
  maxX: 3.6,
  minY: 0,
  maxY: 2.2,
  minZ: -2.2,
  maxZ: 2.4,
  minScale: 0.35,
  maxScale: 2.6,
} as const;

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function normalizeAngleRad(rad: number): number {
  if (!Number.isFinite(rad)) return 0;
  const twoPi = Math.PI * 2;
  let a = rad % twoPi;
  if (a > Math.PI) a -= twoPi;
  if (a < -Math.PI) a += twoPi;
  return Math.round(a * 1000) / 1000;
}

export function radToDisplayDeg(rad: number): number {
  if (!Number.isFinite(rad)) return 0;
  const deg = Math.round(((rad * 180) / Math.PI) % 360);
  return deg < 0 ? deg + 360 : deg === 360 ? 0 : deg;
}

export function degToRad(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  return normalizeAngleRad((deg * Math.PI) / 180);
}

export function clampPropTransform(
  input: Pick<StagePropInstance, 'x' | 'y' | 'z' | 'rotY' | 'scale'>,
): Pick<StagePropInstance, 'x' | 'y' | 'z' | 'rotY' | 'scale'> {
  return {
    x: round2(Math.max(PROP_BOUNDS.minX, Math.min(PROP_BOUNDS.maxX, Number.isFinite(input.x) ? input.x : 0))),
    y: round2(Math.max(PROP_BOUNDS.minY, Math.min(PROP_BOUNDS.maxY, Number.isFinite(input.y) ? input.y : 0))),
    z: round2(Math.max(PROP_BOUNDS.minZ, Math.min(PROP_BOUNDS.maxZ, Number.isFinite(input.z) ? input.z : 0))),
    rotY: normalizeAngleRad(input.rotY),
    scale: round2(
      Math.max(
        PROP_BOUNDS.minScale,
        Math.min(PROP_BOUNDS.maxScale, Number.isFinite(input.scale) ? input.scale : 1),
      ),
    ),
  };
}

let _propUidSeq = 1;

export function createPropUid(): string {
  _propUidSeq += 1;
  return `prop_${Date.now().toString(36)}_${_propUidSeq}`;
}

export function createStagePropInstance(
  propId: StagePropId,
  orderIndex: number,
  totalActive: number,
  uid?: string,
): StagePropInstance {
  const [x, y, z] = computeSmartPropPlacement(propId, orderIndex, totalActive);
  return {
    uid: uid ?? createPropUid(),
    propId,
    ...clampPropTransform({x, y, z, rotY: 0, scale: 1}),
    tintHex: null,
  };
}

export function createPropInstancesFromIds(
  propIds: readonly StagePropId[],
): StagePropInstance[] {
  const unique = Array.from(new Set(propIds));
  return unique.map((propId, idx) => createStagePropInstance(propId, idx, unique.length));
}

export function updatePropInstance(
  instances: readonly StagePropInstance[],
  uid: string,
  patch: StagePropTransformPatch,
): StagePropInstance[] {
  return instances.map((item) => {
    if (item.uid !== uid) return item;
    const clamped = clampPropTransform({
      x: patch.x ?? item.x,
      y: patch.y ?? item.y,
      z: patch.z ?? item.z,
      rotY: patch.rotY ?? item.rotY,
      scale: patch.scale ?? item.scale,
    });
    return {
      ...item,
      ...clamped,
      tintHex: patch.tintHex !== undefined ? patch.tintHex : item.tintHex,
    };
  });
}

export function rotatePropInstanceByDeg(
  instances: readonly StagePropInstance[],
  uid: string,
  deltaDeg: number,
): StagePropInstance[] {
  const deltaRad = (deltaDeg * Math.PI) / 180;
  return instances.map((item) =>
    item.uid === uid
      ? {
          ...item,
          rotY: normalizeAngleRad(item.rotY + deltaRad),
        }
      : item,
  );
}

export function swapPropInstanceType(
  instances: readonly StagePropInstance[],
  uid: string,
  nextPropId: StagePropId,
): StagePropInstance[] {
  return instances.map((item) =>
    item.uid === uid
      ? {
          ...item,
          propId: nextPropId,
        }
      : item,
  );
}

export function duplicatePropInstance(
  instances: readonly StagePropInstance[],
  uid: string,
  newUid?: string,
): {instances: StagePropInstance[]; created: StagePropInstance | null} {
  const source = instances.find((item) => item.uid === uid);
  if (!source) return {instances: [...instances], created: null};
  const offsetX = source.x > 2.6 ? -0.45 : 0.45;
  const offsetZ = source.z > 1.8 ? -0.25 : 0.22;
  const clamped = clampPropTransform({
    x: source.x + offsetX,
    y: source.y,
    z: source.z + offsetZ,
    rotY: source.rotY,
    scale: source.scale,
  });
  const created: StagePropInstance = {
    uid: newUid ?? createPropUid(),
    propId: source.propId,
    ...clamped,
    tintHex: source.tintHex,
  };
  return {
    instances: [...instances, created],
    created,
  };
}

export function resetPropInstanceTransform(
  instances: readonly StagePropInstance[],
  uid: string,
): StagePropInstance[] {
  const idx = instances.findIndex((i) => i.uid === uid);
  if (idx < 0) return [...instances];
  const target = instances[idx];
  const [x, y, z] = computeSmartPropPlacement(target.propId, idx, instances.length);
  return instances.map((item) =>
    item.uid === uid
      ? {
          ...item,
          ...clampPropTransform({x, y, z, rotY: 0, scale: 1}),
          tintHex: null,
        }
      : item,
  );
}

/**
 * Computes yaw rotation (rotY in radians) so the prop's +Z rotation handle points toward a dragged floor point.
 */
export function computePropYawTowardPoint(
  propX: number,
  propZ: number,
  targetX: number,
  targetZ: number,
): number {
  const dx = targetX - propX;
  const dz = targetZ - propZ;
  if (Math.hypot(dx, dz) < 0.04) return 0;
  return normalizeAngleRad(Math.atan2(dx, dz));
}
