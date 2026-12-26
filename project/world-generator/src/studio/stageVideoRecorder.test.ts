import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_DETERMINISTIC_RENDER_CONFIG,
  computeTotalRenderFrames,
  resolveRenderQualitySpec,
  resolveVideoResolution,
} from './stageVideoRecorder.ts';

test('DEFAULT_DETERMINISTIC_RENDER_CONFIG uses 1080p 24fps 2D on-twos production defaults', () => {
  assert.equal(DEFAULT_DETERMINISTIC_RENDER_CONFIG.resolution, '1080p');
  assert.equal(DEFAULT_DETERMINISTIC_RENDER_CONFIG.fps, 24);
  assert.equal(DEFAULT_DETERMINISTIC_RENDER_CONFIG.steppedMode, 'characters');
  assert.equal(DEFAULT_DETERMINISTIC_RENDER_CONFIG.steppedRate, 12);
  assert.equal(DEFAULT_DETERMINISTIC_RENDER_CONFIG.quality, 'production');
  assert.equal(DEFAULT_DETERMINISTIC_RENDER_CONFIG.burnSubtitles, true);
});

test('resolveVideoResolution maps presets to even dimensions', () => {
  const hd = resolveVideoResolution('720p');
  const fhd = resolveVideoResolution('1080p');
  const sq = resolveVideoResolution('square1080');
  const vert = resolveVideoResolution('portrait1080');
  assert.deepEqual({w: hd.width, h: hd.height}, {w: 1280, h: 720});
  assert.deepEqual({w: fhd.width, h: fhd.height}, {w: 1920, h: 1080});
  assert.deepEqual({w: sq.width, h: sq.height}, {w: 1080, h: 1080});
  assert.deepEqual({w: vert.width, h: vert.height}, {w: 1080, h: 1920});
});

test('resolveRenderQualitySpec returns expected JPEG and PNG 2D crisp settings', () => {
  const draft = resolveRenderQualitySpec('draft');
  const prod = resolveRenderQualitySpec('production');
  const crisp = resolveRenderQualitySpec('lossless_2d');
  assert.equal(draft.frameFormat, 'jpeg');
  assert.ok(draft.crf > prod.crf);
  assert.equal(prod.frameFormat, 'jpeg');
  assert.equal(prod.mimeType, 'image/jpeg');
  assert.equal(crisp.frameFormat, 'png');
  assert.equal(crisp.mimeType, 'image/png');
  assert.ok(crisp.crf < prod.crf);
});

test('computeTotalRenderFrames computes deterministic frame counts', () => {
  assert.equal(computeTotalRenderFrames(2, 24), 48);
  assert.equal(computeTotalRenderFrames(6.5, 24), 156);
  assert.equal(computeTotalRenderFrames(4, 30), 120);
  assert.equal(computeTotalRenderFrames(0, 24), 2);
});
