const GLB_MAGIC = 0x46546c67; // 'glTF'
const GLB_VERSION = 2;
const CHUNK_TYPE_JSON = 0x4e4f534a; // 'JSON'
const CHUNK_TYPE_BIN = 0x004e4942; // 'BIN\0'

function pad4(n: number): number {
  return (n + 3) & ~3;
}

interface GltfSparse {
  indices?: {bufferView?: number; [key: string]: unknown};
  values?: {bufferView?: number; [key: string]: unknown};
  [key: string]: unknown;
}

interface GltfAccessor {
  bufferView?: number;
  sparse?: GltfSparse;
  [key: string]: unknown;
}

interface GltfBufferView {
  buffer?: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
  target?: number;
  name?: string;
  [key: string]: unknown;
}

interface GltfDocument {
  asset?: Record<string, unknown>;
  animations?: unknown[];
  accessors?: GltfAccessor[];
  bufferViews?: GltfBufferView[];
  buffers?: Array<{byteLength: number; uri?: string; [key: string]: unknown}>;
  [key: string]: unknown;
}

/**
 * Strips top-level `animations` and compacts all unreferenced `accessors`,
 * `bufferViews`, and binary slices from a GLB v2 buffer while preserving 100%
 * of scenes, nodes, skins, meshes, morph targets, materials, textures, images,
 * and extensions (including KHR_draco_mesh_compression).
 *
 * Returns the original buffer untouched if the file is not a standard single-BIN
 * GLB v2 or has no animations to strip.
 */
export function stripGlbAnimations(input: Buffer): Buffer {
  if (input.length < 28) return input;
  if (input.readUInt32LE(0) !== GLB_MAGIC || input.readUInt32LE(4) !== GLB_VERSION) {
    return input;
  }

  const jsonChunkLength = input.readUInt32LE(12);
  const jsonChunkType = input.readUInt32LE(16);
  if (jsonChunkType !== CHUNK_TYPE_JSON || 20 + jsonChunkLength > input.length) {
    return input;
  }

  let doc: GltfDocument;
  try {
    doc = JSON.parse(input.subarray(20, 20 + jsonChunkLength).toString('utf8')) as GltfDocument;
  } catch {
    return input;
  }

  if (!Array.isArray(doc.animations) || doc.animations.length === 0) {
    return input;
  }

  const binHeaderOffset = 20 + jsonChunkLength;
  let binData: Buffer | null = null;
  if (binHeaderOffset + 8 <= input.length) {
    const binChunkLength = input.readUInt32LE(binHeaderOffset);
    const binChunkType = input.readUInt32LE(binHeaderOffset + 4);
    if (
      binChunkType === CHUNK_TYPE_BIN &&
      binHeaderOffset + 8 + binChunkLength <= input.length
    ) {
      binData = input.subarray(binHeaderOffset + 8, binHeaderOffset + 8 + binChunkLength);
    }
  }

  // Only compact single-buffer embedded BIN GLBs; external URI buffers stay untouched.
  if (!binData || !Array.isArray(doc.buffers) || doc.buffers.length !== 1 || doc.buffers[0].uri) {
    return input;
  }

  const origAccessors = Array.isArray(doc.accessors) ? doc.accessors : [];
  const origBufferViews = Array.isArray(doc.bufferViews) ? doc.bufferViews : [];

  const usedAccessors = new Set<number>();
  const usedBufferViews = new Set<number>();

  // Walk any extension or non-accessor object purely for numeric `bufferView` references
  // (e.g. images[].bufferView, KHR_draco_mesh_compression.bufferView) without touching Draco attribute IDs.
  const collectBufferViewRefs = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) collectBufferViewRefs(item);
      return;
    }
    const rec = node as Record<string, unknown>;
    if (typeof rec.bufferView === 'number') {
      usedBufferViews.add(rec.bufferView);
    }
    for (const [key, val] of Object.entries(rec)) {
      if (key === 'animations' || key === 'accessors' || key === 'bufferViews') continue;
      collectBufferViewRefs(val);
    }
  };

  // Collect accessor indices strictly from glTF 2.0 schema locations (meshes[].primitives[] and skins[])
  if (Array.isArray(doc.meshes)) {
    for (const mesh of doc.meshes as Array<Record<string, unknown>>) {
      if (!mesh || !Array.isArray(mesh.primitives)) continue;
      for (const prim of mesh.primitives as Array<Record<string, unknown>>) {
        if (!prim || typeof prim !== 'object') continue;
        if (typeof prim.indices === 'number') {
          usedAccessors.add(prim.indices);
        }
        if (prim.attributes && typeof prim.attributes === 'object' && !Array.isArray(prim.attributes)) {
          for (const val of Object.values(prim.attributes as Record<string, unknown>)) {
            if (typeof val === 'number') usedAccessors.add(val);
          }
        }
        if (Array.isArray(prim.targets)) {
          for (const target of prim.targets) {
            if (target && typeof target === 'object' && !Array.isArray(target)) {
              for (const val of Object.values(target as Record<string, unknown>)) {
                if (typeof val === 'number') usedAccessors.add(val);
              }
            }
          }
        }
      }
    }
  }

  if (Array.isArray(doc.skins)) {
    for (const skin of doc.skins as Array<Record<string, unknown>>) {
      if (skin && typeof skin.inverseBindMatrices === 'number') {
        usedAccessors.add(skin.inverseBindMatrices);
      }
    }
  }

  collectBufferViewRefs(doc);

  // Also collect every bufferView referenced by any kept accessor (including sparse accessors)
  for (const accIdx of usedAccessors) {
    const acc = origAccessors[accIdx];
    if (!acc) continue;
    if (typeof acc.bufferView === 'number') {
      usedBufferViews.add(acc.bufferView);
    }
    if (acc.sparse?.indices && typeof acc.sparse.indices.bufferView === 'number') {
      usedBufferViews.add(acc.sparse.indices.bufferView);
    }
    if (acc.sparse?.values && typeof acc.sparse.values.bufferView === 'number') {
      usedBufferViews.add(acc.sparse.values.bufferView);
    }
  }

  // Build compacted bufferViews + binary chunks (each slice 4-byte aligned for WebGL safety)
  const sortedBufferViews = Array.from(usedBufferViews)
    .filter((i) => i >= 0 && i < origBufferViews.length)
    .sort((a, b) => a - b);

  const bvMap = new Map<number, number>();
  const newBufferViews: GltfBufferView[] = [];
  const binSlices: Buffer[] = [];
  let currentBinOffset = 0;

  for (const oldBvIdx of sortedBufferViews) {
    const bv = origBufferViews[oldBvIdx];
    const start = bv.byteOffset ?? 0;
    const end = start + bv.byteLength;
    if (start < 0 || end > binData.length) {
      return input;
    }

    const slice = binData.subarray(start, end);
    const paddedLen = pad4(slice.length);
    const padBytes = paddedLen - slice.length;

    bvMap.set(oldBvIdx, newBufferViews.length);
    newBufferViews.push({
      ...bv,
      buffer: 0,
      byteOffset: currentBinOffset,
      byteLength: slice.length,
    });

    binSlices.push(slice);
    if (padBytes > 0) {
      binSlices.push(Buffer.alloc(padBytes, 0));
    }
    currentBinOffset += paddedLen;
  }

  // Build compacted accessors with remapped bufferView indices
  const sortedAccessors = Array.from(usedAccessors)
    .filter((i) => i >= 0 && i < origAccessors.length)
    .sort((a, b) => a - b);

  const accMap = new Map<number, number>();
  const newAccessors: GltfAccessor[] = [];

  for (const oldAccIdx of sortedAccessors) {
    const orig = origAccessors[oldAccIdx];
    const cloned: GltfAccessor = {...orig};
    if (typeof orig.bufferView === 'number') {
      const mapped = bvMap.get(orig.bufferView);
      if (mapped === undefined) return input;
      cloned.bufferView = mapped;
    }
    if (orig.sparse) {
      cloned.sparse = {...orig.sparse};
      if (orig.sparse.indices) {
        cloned.sparse.indices = {...orig.sparse.indices};
        if (typeof orig.sparse.indices.bufferView === 'number') {
          const mapped = bvMap.get(orig.sparse.indices.bufferView);
          if (mapped === undefined) return input;
          cloned.sparse.indices.bufferView = mapped;
        }
      }
      if (orig.sparse.values) {
        cloned.sparse.values = {...orig.sparse.values};
        if (typeof orig.sparse.values.bufferView === 'number') {
          const mapped = bvMap.get(orig.sparse.values.bufferView);
          if (mapped === undefined) return input;
          cloned.sparse.values.bufferView = mapped;
        }
      }
    }
    accMap.set(oldAccIdx, newAccessors.length);
    newAccessors.push(cloned);
  }

  // Remap bufferView references across non-animation objects (images, Draco extensions, etc.)
  const remapBufferViewRefs = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) remapBufferViewRefs(item);
      return;
    }
    const rec = node as Record<string, unknown>;
    if (typeof rec.bufferView === 'number') {
      const mapped = bvMap.get(rec.bufferView);
      if (mapped !== undefined) rec.bufferView = mapped;
    }
    for (const [key, val] of Object.entries(rec)) {
      if (key === 'animations' || key === 'accessors' || key === 'bufferViews') continue;
      remapBufferViewRefs(val);
    }
  };

  delete doc.animations;

  // Remap accessor references strictly on meshes[].primitives[] and skins[]
  if (Array.isArray(doc.meshes)) {
    for (const mesh of doc.meshes as Array<Record<string, unknown>>) {
      if (!mesh || !Array.isArray(mesh.primitives)) continue;
      for (const prim of mesh.primitives as Array<Record<string, unknown>>) {
        if (!prim || typeof prim !== 'object') continue;
        if (typeof prim.indices === 'number') {
          const mapped = accMap.get(prim.indices);
          if (mapped !== undefined) prim.indices = mapped;
        }
        if (prim.attributes && typeof prim.attributes === 'object' && !Array.isArray(prim.attributes)) {
          const attrs = prim.attributes as Record<string, unknown>;
          for (const [k, val] of Object.entries(attrs)) {
            if (typeof val === 'number') {
              const mapped = accMap.get(val);
              if (mapped !== undefined) attrs[k] = mapped;
            }
          }
        }
        if (Array.isArray(prim.targets)) {
          for (const target of prim.targets) {
            if (target && typeof target === 'object' && !Array.isArray(target)) {
              const targetRec = target as Record<string, unknown>;
              for (const [k, val] of Object.entries(targetRec)) {
                if (typeof val === 'number') {
                  const mapped = accMap.get(val);
                  if (mapped !== undefined) targetRec[k] = mapped;
                }
              }
            }
          }
        }
      }
    }
  }

  if (Array.isArray(doc.skins)) {
    for (const skin of doc.skins as Array<Record<string, unknown>>) {
      if (skin && typeof skin.inverseBindMatrices === 'number') {
        const mapped = accMap.get(skin.inverseBindMatrices);
        if (mapped !== undefined) skin.inverseBindMatrices = mapped;
      }
    }
  }

  remapBufferViewRefs(doc);
  doc.accessors = newAccessors;
  doc.bufferViews = newBufferViews;
  doc.buffers = [{...doc.buffers[0], byteLength: currentBinOffset}];

  const newJsonRaw = Buffer.from(JSON.stringify(doc), 'utf8');
  const newJsonPaddedLen = pad4(newJsonRaw.length);
  const newJsonPad = newJsonPaddedLen - newJsonRaw.length;
  const newJsonChunk =
    newJsonPad > 0
      ? Buffer.concat([newJsonRaw, Buffer.alloc(newJsonPad, 0x20)]) // spaces per glTF spec
      : newJsonRaw;

  const newBinChunk = Buffer.concat(binSlices, currentBinOffset);
  const hasBin = newBinChunk.length > 0;
  const totalLength = 12 + 8 + newJsonChunk.length + (hasBin ? 8 + newBinChunk.length : 0);

  const out = Buffer.allocUnsafe(totalLength);
  out.writeUInt32LE(GLB_MAGIC, 0);
  out.writeUInt32LE(GLB_VERSION, 4);
  out.writeUInt32LE(totalLength, 8);

  let offset = 12;
  out.writeUInt32LE(newJsonChunk.length, offset);
  out.writeUInt32LE(CHUNK_TYPE_JSON, offset + 4);
  newJsonChunk.copy(out, offset + 8);
  offset += 8 + newJsonChunk.length;

  if (hasBin) {
    out.writeUInt32LE(newBinChunk.length, offset);
    out.writeUInt32LE(CHUNK_TYPE_BIN, offset + 4);
    newBinChunk.copy(out, offset + 8);
  }

  return out;
}

export type GlbImageRole = 'baseColor' | 'secondary';

export interface GlbEmbeddedImageInfo {
  imageIndex: number;
  bufferViewIndex: number;
  mimeType: string;
  role: GlbImageRole;
  byteLength: number;
  data: Buffer;
}

interface ParsedGlbInternal {
  doc: GltfDocument;
  binData: Buffer;
}

function parseSingleBinGlb(input: Buffer): ParsedGlbInternal | null {
  if (input.length < 28) return null;
  if (input.readUInt32LE(0) !== GLB_MAGIC || input.readUInt32LE(4) !== GLB_VERSION) {
    return null;
  }
  const jsonChunkLength = input.readUInt32LE(12);
  const jsonChunkType = input.readUInt32LE(16);
  if (jsonChunkType !== CHUNK_TYPE_JSON || 20 + jsonChunkLength + 8 > input.length) {
    return null;
  }
  let doc: GltfDocument;
  try {
    doc = JSON.parse(input.subarray(20, 20 + jsonChunkLength).toString('utf8')) as GltfDocument;
  } catch {
    return null;
  }
  const binHeaderOffset = 20 + jsonChunkLength;
  const binChunkLength = input.readUInt32LE(binHeaderOffset);
  const binChunkType = input.readUInt32LE(binHeaderOffset + 4);
  if (binChunkType !== CHUNK_TYPE_BIN || binHeaderOffset + 8 + binChunkLength > input.length) {
    return null;
  }
  if (!Array.isArray(doc.buffers) || doc.buffers.length !== 1 || doc.buffers[0].uri) {
    return null;
  }
  const binData = input.subarray(binHeaderOffset + 8, binHeaderOffset + 8 + binChunkLength);
  return {doc, binData};
}

function getBaseColorImageIndices(doc: GltfDocument): Set<number> {
  const textures = Array.isArray(doc.textures)
    ? (doc.textures as Array<{source?: number}>)
    : [];
  const materials = Array.isArray(doc.materials)
    ? (doc.materials as Array<Record<string, unknown>>)
    : [];
  const baseImageSet = new Set<number>();

  const markTexture = (texInfo: unknown) => {
    if (!texInfo || typeof texInfo !== 'object') return;
    const texIdx = (texInfo as {index?: unknown}).index;
    if (typeof texIdx !== 'number') return;
    const src = textures[texIdx]?.source;
    if (typeof src === 'number') baseImageSet.add(src);
  };

  for (const mat of materials) {
    if (!mat || typeof mat !== 'object') continue;
    const pbr = mat.pbrMetallicRoughness as Record<string, unknown> | undefined;
    if (pbr && typeof pbr === 'object') {
      markTexture(pbr.baseColorTexture);
    }
    markTexture(mat.emissiveTexture);
  }
  return baseImageSet;
}

/**
 * Inspects embedded images inside a single-BIN GLB v2 buffer and classifies each image
 * as `baseColor` (albedo / emissive) or `secondary` (normal / metallicRoughness / occlusion).
 */
export function inspectGlbEmbeddedImages(input: Buffer): GlbEmbeddedImageInfo[] {
  const parsed = parseSingleBinGlb(input);
  if (!parsed) return [];
  const {doc, binData} = parsed;
  const bufferViews = Array.isArray(doc.bufferViews) ? doc.bufferViews : [];
  const images = Array.isArray(doc.images)
    ? (doc.images as Array<{bufferView?: number; mimeType?: string}>)
    : [];
  if (images.length === 0 || bufferViews.length === 0) return [];

  const baseColorSet = getBaseColorImageIndices(doc);
  const out: GlbEmbeddedImageInfo[] = [];

  images.forEach((img, imageIndex) => {
    if (typeof img.bufferView !== 'number') return;
    const bv = bufferViews[img.bufferView];
    if (!bv) return;
    const start = bv.byteOffset ?? 0;
    const end = start + bv.byteLength;
    if (start < 0 || end > binData.length) return;
    out.push({
      imageIndex,
      bufferViewIndex: img.bufferView,
      mimeType: img.mimeType || 'image/png',
      role: baseColorSet.has(imageIndex) ? 'baseColor' : 'secondary',
      byteLength: bv.byteLength,
      data: binData.subarray(start, end),
    });
  });

  return out;
}

export interface RewriteGlbTextureOptions {
  /** Map from original imageIndex -> optimized compressed buffer & mimeType */
  replacedImages?: ReadonlyMap<number, {data: Buffer; mimeType: string}>;
  /**
   * When true, strips secondary PBR maps (normalTexture, metallicRoughnessTexture, occlusionTexture)
   * from materials, sets matte storybook PBR defaults, and compacts unreferenced textures/images/bufferViews.
   */
  stripSecondaryMaterialMaps?: boolean;
}

/**
 * Pure binary GLB v2 rewriter that swaps embedded image payloads and optionally removes
 * secondary PBR texture maps while compacting and 4-byte-aligning all remaining bufferViews.
 */
export function rewriteGlbWithOptimizedImages(
  input: Buffer,
  options: RewriteGlbTextureOptions,
): Buffer {
  const parsed = parseSingleBinGlb(input);
  if (!parsed) return input;
  const {doc, binData} = parsed;
  const origBufferViews = Array.isArray(doc.bufferViews) ? doc.bufferViews : [];
  const origImages = Array.isArray(doc.images)
    ? (doc.images as Array<Record<string, unknown>>)
    : [];
  const origTextures = Array.isArray(doc.textures)
    ? (doc.textures as Array<Record<string, unknown>>)
    : [];

  if (origBufferViews.length === 0) return input;

  // 1) Optionally strip secondary PBR texture maps from opaque materials
  if (options.stripSecondaryMaterialMaps && Array.isArray(doc.materials)) {
    for (const mat of doc.materials as Array<Record<string, unknown>>) {
      if (!mat || typeof mat !== 'object') continue;
      delete mat.normalTexture;
      delete mat.occlusionTexture;
      const pbr = mat.pbrMetallicRoughness as Record<string, unknown> | undefined;
      if (pbr && typeof pbr === 'object') {
        delete pbr.metallicRoughnessTexture;
        pbr.roughnessFactor = 0.88;
        pbr.metallicFactor = 0.0;
      }
    }
  }

  // 2) Determine which textures and images are still referenced by materials
  const usedTextureIndices = new Set<number>();
  const collectTextureRefs = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) collectTextureRefs(item);
      return;
    }
    const rec = node as Record<string, unknown>;
    for (const [key, val] of Object.entries(rec)) {
      if (key.endsWith('Texture') && val && typeof val === 'object') {
        const idx = (val as {index?: unknown}).index;
        if (typeof idx === 'number') usedTextureIndices.add(idx);
      } else {
        collectTextureRefs(val);
      }
    }
  };
  if (Array.isArray(doc.materials)) {
    collectTextureRefs(doc.materials);
  }

  const shouldCompactTextures =
    Boolean(options.stripSecondaryMaterialMaps) && origTextures.length > 0;

  const texMap = new Map<number, number>();
  const imgMap = new Map<number, number>();
  const keptOrigImageIndices = new Set<number>();

  if (shouldCompactTextures) {
    const sortedTex = Array.from(usedTextureIndices)
      .filter((i) => i >= 0 && i < origTextures.length)
      .sort((a, b) => a - b);

    for (const oldTexIdx of sortedTex) {
      const src = origTextures[oldTexIdx]?.source;
      if (typeof src === 'number' && src >= 0 && src < origImages.length) {
        keptOrigImageIndices.add(src);
      }
    }

    const sortedImgs = Array.from(keptOrigImageIndices).sort((a, b) => a - b);
    const newImages: Array<Record<string, unknown>> = [];
    for (const oldImgIdx of sortedImgs) {
      imgMap.set(oldImgIdx, newImages.length);
      newImages.push({...origImages[oldImgIdx]});
    }

    const newTextures: Array<Record<string, unknown>> = [];
    for (const oldTexIdx of sortedTex) {
      const cloned = {...origTextures[oldTexIdx]};
      if (typeof cloned.source === 'number') {
        const mapped = imgMap.get(cloned.source);
        if (mapped !== undefined) cloned.source = mapped;
      }
      texMap.set(oldTexIdx, newTextures.length);
      newTextures.push(cloned);
    }

    const remapMaterialTexRefs = (node: unknown): void => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        for (const item of node) remapMaterialTexRefs(item);
        return;
      }
      const rec = node as Record<string, unknown>;
      for (const [key, val] of Object.entries(rec)) {
        if (key.endsWith('Texture') && val && typeof val === 'object') {
          const texObj = val as {index?: unknown};
          if (typeof texObj.index === 'number') {
            const mapped = texMap.get(texObj.index);
            if (mapped !== undefined) texObj.index = mapped;
          }
        } else {
          remapMaterialTexRefs(val);
        }
      }
    };
    if (Array.isArray(doc.materials)) {
      remapMaterialTexRefs(doc.materials);
    }

    doc.images = newImages;
    doc.textures = newTextures;
  } else {
    for (let i = 0; i < origImages.length; i++) {
      imgMap.set(i, i);
      keptOrigImageIndices.add(i);
    }
  }

  // Build map from old bufferView -> replacement image payload
  const bvReplacement = new Map<number, {data: Buffer; mimeType: string; newImgIdx: number}>();
  const droppedImageBvs = new Set<number>();
  for (let oldImgIdx = 0; oldImgIdx < origImages.length; oldImgIdx++) {
    const bvIdx = origImages[oldImgIdx]?.bufferView;
    if (typeof bvIdx !== 'number') continue;
    const newImgIdx = imgMap.get(oldImgIdx);
    if (newImgIdx === undefined) {
      droppedImageBvs.add(bvIdx);
      continue;
    }
    const repl = options.replacedImages?.get(oldImgIdx);
    if (repl) {
      bvReplacement.set(bvIdx, {data: repl.data, mimeType: repl.mimeType, newImgIdx});
    }
  }

  // Verify no non-image object references any dropped image bufferView
  const referencedByNonImage = new Set<number>();
  const collectNonImageBvRefs = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) collectNonImageBvRefs(item);
      return;
    }
    const rec = node as Record<string, unknown>;
    if (typeof rec.bufferView === 'number') {
      referencedByNonImage.add(rec.bufferView);
    }
    for (const [key, val] of Object.entries(rec)) {
      if (key === 'images' || key === 'bufferViews') continue;
      collectNonImageBvRefs(val);
    }
  };
  collectNonImageBvRefs(doc);

  // 3) Compact bufferViews + rebuild BIN chunk with 4-byte alignment
  const bvMap = new Map<number, number>();
  const newBufferViews: GltfBufferView[] = [];
  const binSlices: Buffer[] = [];
  let cursor = 0;

  for (let oldBvIdx = 0; oldBvIdx < origBufferViews.length; oldBvIdx++) {
    if (droppedImageBvs.has(oldBvIdx) && !referencedByNonImage.has(oldBvIdx)) {
      continue;
    }
    const bv = origBufferViews[oldBvIdx];
    const start = bv.byteOffset ?? 0;
    const end = start + bv.byteLength;
    if (start < 0 || end > binData.length) return input;

    const repl = bvReplacement.get(oldBvIdx);
    const slice = repl ? repl.data : binData.subarray(start, end);
    if (repl && Array.isArray(doc.images)) {
      const targetImg = (doc.images as Array<Record<string, unknown>>)[repl.newImgIdx];
      if (targetImg) targetImg.mimeType = repl.mimeType;
    }

    const paddedLen = pad4(slice.length);
    const padBytes = paddedLen - slice.length;
    bvMap.set(oldBvIdx, newBufferViews.length);
    newBufferViews.push({
      ...bv,
      buffer: 0,
      byteOffset: cursor,
      byteLength: slice.length,
    });
    binSlices.push(slice);
    if (padBytes > 0) {
      binSlices.push(Buffer.alloc(padBytes, 0));
    }
    cursor += paddedLen;
  }

  // Remap all bufferView indices across the entire document (accessors, images, extensions)
  const remapAllBufferViewRefs = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) remapAllBufferViewRefs(item);
      return;
    }
    const rec = node as Record<string, unknown>;
    if (typeof rec.bufferView === 'number') {
      const mapped = bvMap.get(rec.bufferView);
      if (mapped !== undefined) rec.bufferView = mapped;
    }
    for (const [key, val] of Object.entries(rec)) {
      if (key === 'bufferViews') continue;
      remapAllBufferViewRefs(val);
    }
  };
  remapAllBufferViewRefs(doc);

  doc.bufferViews = newBufferViews;
  doc.buffers = [{...(doc.buffers?.[0] ?? {}), byteLength: cursor}];

  const newJsonRaw = Buffer.from(JSON.stringify(doc), 'utf8');
  const newJsonPaddedLen = pad4(newJsonRaw.length);
  const newJsonPad = newJsonPaddedLen - newJsonRaw.length;
  const newJsonChunk =
    newJsonPad > 0 ? Buffer.concat([newJsonRaw, Buffer.alloc(newJsonPad, 0x20)]) : newJsonRaw;

  const newBinChunk = Buffer.concat(binSlices, cursor);
  const totalLength = 12 + 8 + newJsonChunk.length + 8 + newBinChunk.length;
  const out = Buffer.allocUnsafe(totalLength);
  out.writeUInt32LE(GLB_MAGIC, 0);
  out.writeUInt32LE(GLB_VERSION, 4);
  out.writeUInt32LE(totalLength, 8);

  let offset = 12;
  out.writeUInt32LE(newJsonChunk.length, offset);
  out.writeUInt32LE(CHUNK_TYPE_JSON, offset + 4);
  newJsonChunk.copy(out, offset + 8);
  offset += 8 + newJsonChunk.length;

  out.writeUInt32LE(newBinChunk.length, offset);
  out.writeUInt32LE(CHUNK_TYPE_BIN, offset + 4);
  newBinChunk.copy(out, offset + 8);

  return out;
}

