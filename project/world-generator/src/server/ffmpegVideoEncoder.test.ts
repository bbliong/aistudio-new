import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import zlib from 'node:zlib';
import {
  VideoRenderSessionManager,
  buildFfmpegArgs,
  normalizeDimensions,
  resolveFfmpegBinary,
  sanitizeRenderFilename,
} from './ffmpegVideoEncoder.ts';

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function makeSolidPng(width: number, height: number, r: number, g: number, b: number): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0; // no filter
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 3;
      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
    }
  }
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

test('sanitizeRenderFilename produces safe .mp4 filenames', () => {
  assert.equal(sanitizeRenderFilename('halo stage: shot #1.webm'), 'halo-stage-shot-1.mp4');
  assert.equal(sanitizeRenderFilename('../../evil/path/clip.mp4'), 'clip.mp4');
  assert.equal(sanitizeRenderFilename('   '), 'halo-stage-render.mp4');
});

test('normalizeDimensions clamps bounds and rounds to even integers', () => {
  assert.deepEqual(normalizeDimensions(100, 90), {width: 320, height: 180});
  assert.deepEqual(normalizeDimensions(1281, 719), {width: 1282, height: 720});
  assert.deepEqual(normalizeDimensions(5000, 3000), {width: 3840, height: 2160});
});

test('buildFfmpegArgs builds expected libx264 and fallback commands', () => {
  const x264Jpeg = buildFfmpegArgs({
    width: 1920,
    height: 1080,
    fps: 24,
    frameFormat: 'jpeg',
    crf: 18,
    preset: 'veryfast',
    hasLibx264: true,
    outPath: 'out.mp4',
  });
  assert.ok(x264Jpeg.includes('mjpeg'));
  assert.ok(x264Jpeg.includes('libx264'));
  assert.ok(x264Jpeg.includes('yuv420p'));
  assert.ok(x264Jpeg.includes('-an'));
  assert.ok(x264Jpeg.includes('+faststart'));

  const fallbackPng = buildFfmpegArgs({
    width: 1280,
    height: 720,
    fps: 30,
    frameFormat: 'png',
    crf: 16,
    preset: 'medium',
    hasLibx264: false,
    outPath: 'out.mp4',
    audioPath: 'voice.wav',
  });
  assert.ok(fallbackPng.includes('png'));
  assert.ok(fallbackPng.includes('mpeg4'));
  assert.ok(fallbackPng.includes('voice.wav'));
  assert.ok(fallbackPng.includes('aac'));
});

test('resolveFfmpegBinary finds libx264-capable ffmpeg on this host', async () => {
  const caps = await resolveFfmpegBinary();
  assert.equal(caps.available, true, 'expected ffmpeg to be discoverable');
  assert.ok(caps.ffmpegPath, 'expected non-null ffmpegPath');
  assert.equal(caps.hasLibx264, true, `expected libx264 support on ${caps.ffmpegPath}`);
});

test('VideoRenderSessionManager encodes 12 PNG frames into a valid H.264 MP4', async () => {
  const manager = new VideoRenderSessionManager();
  let sessionId = '';
  try {
    const started = await manager.startSession({
      width: 320,
      height: 180,
      fps: 24,
      frameFormat: 'png',
      crf: 18,
      preset: 'ultrafast',
      filename: 'unit-test-clip',
    });
    sessionId = started.sessionId;
    assert.equal(started.codec, 'libx264');
    assert.equal(started.filename, 'unit-test-clip.mp4');

    for (let i = 0; i < 12; i++) {
      const frame = makeSolidPng(320, 180, 40 + i * 16, 120, 220 - i * 10);
      const res = await manager.writeFrame(sessionId, frame);
      assert.equal(res.frameCount, i + 1);
    }

    const finished = await manager.finishSession(sessionId);
    assert.equal(finished.frameCount, 12);
    assert.ok(finished.bytes > 500, `expected mp4 > 500 bytes, got ${finished.bytes}`);
    assert.ok(Math.abs(finished.durationSec - 0.5) < 1e-6);

    const mp4Buf = await fs.readFile(finished.outputPath);
    assert.equal(mp4Buf.subarray(4, 8).toString('ascii'), 'ftyp');
  } finally {
    await manager.disposeAll();
  }
});
