import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inspectGlbEmbeddedImages,
  rewriteGlbWithOptimizedImages,
  stripGlbAnimations,
} from './glbOptimizer';

function buildTestGlb(doc: Record<string, unknown>, binData: Buffer): Buffer {
  const jsonRaw = Buffer.from(JSON.stringify(doc), 'utf8');
  const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
  const jsonChunk = Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]);

  const binPad = (4 - (binData.length % 4)) % 4;
  const binChunk = Buffer.concat([binData, Buffer.alloc(binPad, 0)]);

  const totalLen = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const out = Buffer.alloc(totalLen);
  out.writeUInt32LE(0x46546c67, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(totalLen, 8);

  out.writeUInt32LE(jsonChunk.length, 12);
  out.writeUInt32LE(0x4e4f534a, 16);
  jsonChunk.copy(out, 20);

  const binOff = 20 + jsonChunk.length;
  out.writeUInt32LE(binChunk.length, binOff);
  out.writeUInt32LE(0x004e4942, binOff + 4);
  binChunk.copy(out, binOff + 8);
  return out;
}

function parseGlb(buf: Buffer): {doc: Record<string, any>; bin: Buffer} {
  assert.equal(buf.readUInt32LE(0), 0x46546c67);
  assert.equal(buf.readUInt32LE(4), 2);
  assert.equal(buf.readUInt32LE(8), buf.length);

  const jsonLen = buf.readUInt32LE(12);
  assert.equal(buf.readUInt32LE(16), 0x4e4f534a);
  assert.equal(jsonLen % 4, 0);
  const doc = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));

  const binOff = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binOff);
  assert.equal(buf.readUInt32LE(binOff + 4), 0x004e4942);
  assert.equal(binLen % 4, 0);
  const bin = buf.subarray(binOff + 8, binOff + 8 + binLen);
  return {doc, bin};
}

test('stripGlbAnimations drops unused animation buffers while preserving meshes, morph targets, skins, images, and Draco extensions', () => {
  // Layout of BIN slices:
  // bv 0: 1024 bytes of animation keyframes (should be stripped)
  // bv 1: 12 bytes mesh position (pattern 0x11)
  // bv 2: 12 bytes morph target delta (pattern 0x22)
  // bv 3: 64 bytes inverseBindMatrices (pattern 0x33)
  // bv 4: 16 bytes Draco compressed primitive payload (pattern 0x44)
  // bv 5: 20 bytes embedded PNG image (pattern 0x55)
  // bv 6: 2048 bytes of second animation output (should be stripped)
  const slices = [
    Buffer.alloc(1024, 0xaa),
    Buffer.alloc(12, 0x11),
    Buffer.alloc(12, 0x22),
    Buffer.alloc(64, 0x33),
    Buffer.alloc(16, 0x44),
    Buffer.alloc(20, 0x55),
    Buffer.alloc(2048, 0xbb),
  ];
  const offsets: number[] = [];
  let cursor = 0;
  for (const s of slices) {
    offsets.push(cursor);
    cursor += s.length;
  }
  const bin = Buffer.concat(slices);

  const doc = {
    asset: {version: '2.0'},
    extensionsUsed: ['KHR_draco_mesh_compression'],
    buffers: [{byteLength: bin.length}],
    bufferViews: slices.map((s, idx) => ({
      buffer: 0,
      byteOffset: offsets[idx],
      byteLength: s.length,
    })),
    accessors: [
      {bufferView: 0, componentType: 5126, count: 256, type: 'SCALAR'}, // 0: anim input
      {bufferView: 1, componentType: 5126, count: 1, type: 'VEC3'}, // 1: mesh POSITION
      {bufferView: 2, componentType: 5126, count: 1, type: 'VEC3'}, // 2: morph target POSITION
      {bufferView: 3, componentType: 5126, count: 1, type: 'MAT4'}, // 3: skin IBM
      {bufferView: 6, componentType: 5126, count: 128, type: 'VEC4'}, // 4: anim output
    ],
    meshes: [
      {
        name: 'PopoBody',
        primitives: [
          {
            attributes: {POSITION: 1},
            targets: [{POSITION: 2}],
            extensions: {
              KHR_draco_mesh_compression: {
                bufferView: 4,
                attributes: {POSITION: 0},
              },
            },
          },
        ],
      },
    ],
    skins: [{inverseBindMatrices: 3, joints: [0]}],
    images: [{mimeType: 'image/png', bufferView: 5}],
    animations: [
      {
        name: 'HugeUnusedClip',
        samplers: [{input: 0, output: 4}],
        channels: [{sampler: 0, target: {node: 0, path: 'rotation'}}],
      },
    ],
  };

  const original = buildTestGlb(doc, bin);
  const stripped = stripGlbAnimations(original);

  assert.ok(stripped.length < original.length - 3000, 'Stripped GLB should drop animation bytes');
  const parsed = parseGlb(stripped);

  assert.equal(parsed.doc.animations, undefined);
  assert.equal(parsed.doc.accessors.length, 3);
  assert.equal(parsed.doc.bufferViews.length, 5);

  // Verify remapped mesh POSITION accessor -> 0x11
  const posAccIdx = parsed.doc.meshes[0].primitives[0].attributes.POSITION;
  const posBv = parsed.doc.bufferViews[parsed.doc.accessors[posAccIdx].bufferView];
  assert.deepEqual(
    parsed.bin.subarray(posBv.byteOffset, posBv.byteOffset + posBv.byteLength),
    Buffer.alloc(12, 0x11),
  );

  // Verify remapped morph target accessor -> 0x22
  const morphAccIdx = parsed.doc.meshes[0].primitives[0].targets[0].POSITION;
  const morphBv = parsed.doc.bufferViews[parsed.doc.accessors[morphAccIdx].bufferView];
  assert.deepEqual(
    parsed.bin.subarray(morphBv.byteOffset, morphBv.byteOffset + morphBv.byteLength),
    Buffer.alloc(12, 0x22),
  );

  // Verify remapped skin inverseBindMatrices -> 0x33
  const ibmAccIdx = parsed.doc.skins[0].inverseBindMatrices;
  const ibmBv = parsed.doc.bufferViews[parsed.doc.accessors[ibmAccIdx].bufferView];
  assert.deepEqual(
    parsed.bin.subarray(ibmBv.byteOffset, ibmBv.byteOffset + ibmBv.byteLength),
    Buffer.alloc(64, 0x33),
  );

  // Verify remapped Draco extension bufferView -> 0x44 and untouched Draco attribute ID
  const dracoExt = parsed.doc.meshes[0].primitives[0].extensions.KHR_draco_mesh_compression;
  assert.equal(dracoExt.attributes.POSITION, 0);
  const dracoBv = parsed.doc.bufferViews[dracoExt.bufferView];
  assert.deepEqual(
    parsed.bin.subarray(dracoBv.byteOffset, dracoBv.byteOffset + dracoBv.byteLength),
    Buffer.alloc(16, 0x44),
  );

  // Verify remapped image bufferView -> 0x55
  const imgBv = parsed.doc.bufferViews[parsed.doc.images[0].bufferView];
  assert.deepEqual(
    parsed.bin.subarray(imgBv.byteOffset, imgBv.byteOffset + imgBv.byteLength),
    Buffer.alloc(20, 0x55),
  );
});

test('stripGlbAnimations leaves non-GLB or animation-free GLBs untouched', () => {
  const randomBuf = Buffer.from('not a glb payload');
  assert.equal(stripGlbAnimations(randomBuf), randomBuf);

  const noAnimGlb = buildTestGlb(
    {
      asset: {version: '2.0'},
      buffers: [{byteLength: 4}],
      bufferViews: [{buffer: 0, byteOffset: 0, byteLength: 4}],
      accessors: [{bufferView: 0, componentType: 5126, count: 1, type: 'SCALAR'}],
    },
    Buffer.alloc(4, 0x77),
  );
  assert.equal(stripGlbAnimations(noAnimGlb), noAnimGlb);
});

test('inspectGlbEmbeddedImages classifies baseColor vs secondary PBR textures and rewriteGlbWithOptimizedImages compacts them safely', () => {
  // bv 0: 12 bytes mesh position (0x11)
  // bv 1: 400 bytes baseColor PNG (0x22)
  // bv 2: 800 bytes normalMap PNG (0x33)
  // bv 3: 600 bytes metallicRoughness PNG (0x44)
  const slices = [
    Buffer.alloc(12, 0x11),
    Buffer.alloc(400, 0x22),
    Buffer.alloc(800, 0x33),
    Buffer.alloc(600, 0x44),
  ];
  let cursor = 0;
  const bufferViews = slices.map((s) => {
    const bv = {buffer: 0, byteOffset: cursor, byteLength: s.length};
    cursor += s.length;
    return bv;
  });
  const bin = Buffer.concat(slices);

  const doc = {
    asset: {version: '2.0'},
    buffers: [{byteLength: bin.length}],
    bufferViews,
    accessors: [{bufferView: 0, componentType: 5126, count: 1, type: 'VEC3'}],
    meshes: [{primitives: [{attributes: {POSITION: 0}, material: 0}]}],
    materials: [
      {
        name: 'BuildingMat',
        pbrMetallicRoughness: {
          baseColorTexture: {index: 0},
          metallicRoughnessTexture: {index: 2},
        },
        normalTexture: {index: 1},
      },
    ],
    textures: [{source: 0}, {source: 1}, {source: 2}],
    images: [
      {mimeType: 'image/png', bufferView: 1},
      {mimeType: 'image/png', bufferView: 2},
      {mimeType: 'image/png', bufferView: 3},
    ],
  };

  const original = buildTestGlb(doc, bin);
  const inspected = inspectGlbEmbeddedImages(original);
  assert.equal(inspected.length, 3);
  assert.equal(inspected[0].role, 'baseColor');
  assert.equal(inspected[1].role, 'secondary');
  assert.equal(inspected[2].role, 'secondary');

  const compactJpeg = Buffer.alloc(95, 0x99); // deliberately non-4-byte multiple to test alignment padding
  const rewritten = rewriteGlbWithOptimizedImages(original, {
    replacedImages: new Map([[0, {data: compactJpeg, mimeType: 'image/jpeg'}]]),
    stripSecondaryMaterialMaps: true,
  });

  assert.ok(rewritten.length < original.length - 1500, 'Rewritten GLB must drop secondary maps and shrink baseColor');
  const parsed = parseGlb(rewritten);
  assert.equal(parsed.doc.images.length, 1);
  assert.equal(parsed.doc.textures.length, 1);
  assert.equal(parsed.doc.bufferViews.length, 2, 'Only mesh geometry + baseColor image bufferViews remain');
  assert.equal(parsed.doc.images[0].mimeType, 'image/jpeg');
  assert.equal(parsed.doc.materials[0].normalTexture, undefined);
  assert.equal(parsed.doc.materials[0].pbrMetallicRoughness.metallicRoughnessTexture, undefined);
  assert.equal(parsed.doc.materials[0].pbrMetallicRoughness.baseColorTexture.index, 0);

  // Mesh geometry bytes untouched
  const posBv = parsed.doc.bufferViews[parsed.doc.accessors[0].bufferView];
  assert.deepEqual(
    parsed.bin.subarray(posBv.byteOffset, posBv.byteOffset + posBv.byteLength),
    Buffer.alloc(12, 0x11),
  );

  // Replaced JPEG image bytes intact and 4-byte offset aligned
  const imgBv = parsed.doc.bufferViews[parsed.doc.images[0].bufferView];
  assert.equal(imgBv.byteOffset % 4, 0);
  assert.deepEqual(
    parsed.bin.subarray(imgBv.byteOffset, imgBv.byteOffset + imgBv.byteLength),
    compactJpeg,
  );
});

