import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SHADER_POINT_LAMPS,
  computeDirectionalShadowTransform,
  computeSunLightingProfile,
  hexToRgbNormalized,
  packShaderPointLamps,
  resolvePracticalLampIntensity,
  type PracticalLampSpec,
} from './realisticLighting';
import {DEFAULT_STAGE_LIGHTS_SETTINGS} from './stageLights';

describe('realisticLighting helpers', () => {
  it('computes normalized sun directions and distinct profiles for each TimeOfDayId', () => {
    const morning = computeSunLightingProfile('morning', false);
    const noon = computeSunLightingProfile('noon', false);
    const afternoon = computeSunLightingProfile('afternoon', false);
    const night = computeSunLightingProfile('night', false);

    for (const p of [morning, noon, afternoon, night]) {
      const len = Math.hypot(p.sunDir[0], p.sunDir[1], p.sunDir[2]);
      assert.ok(Math.abs(len - 1) < 1e-4, `sunDir should be normalized for ${p.todId}`);
      assert.ok(p.sunDir[1] > 0, `sun should stay above horizon for ${p.todId}`);
    }

    // Noon has highest elevation & shortest shadow stretch; afternoon has lowest elevation & longest stretch
    assert.ok(noon.sunDir[1] > morning.sunDir[1]);
    assert.ok(morning.sunDir[1] > afternoon.sunDir[1]);
    assert.ok(afternoon.shadowLengthScale > morning.shadowLengthScale);
    assert.ok(morning.shadowLengthScale > noon.shadowLengthScale);

    // Night disables sunbeams and boosts practical lamp warmth
    assert.equal(night.sunbeamOpacity, 0);
    assert.ok(morning.sunbeamOpacity > 0.5);
    assert.ok(afternoon.sunbeamOpacity > 0.7);
    assert.ok(night.practicalLampScale > afternoon.practicalLampScale);
    assert.ok(afternoon.practicalLampScale > noon.practicalLampScale);
  });

  it('projects directional cast shadow opposite sun direction and scales by height', () => {
    const morning = computeSunLightingProfile('morning', false);
    const shortObj = computeDirectionalShadowTransform(morning, 0.5, 0.5, 0.5);
    const tallObj = computeDirectionalShadowTransform(morning, 2.0, 0.5, 0.5);

    // Shadow casts opposite sun horizontal vector
    assert.ok(shortObj.offsetX * morning.sunDir[0] < 0);
    assert.ok(shortObj.offsetZ * morning.sunDir[2] < 0);

    // Taller object casts longer shadow
    const distShort = Math.hypot(shortObj.offsetX, shortObj.offsetZ);
    const distTall = Math.hypot(tallObj.offsetX, tallObj.offsetZ);
    assert.ok(distTall > distShort);
    assert.ok(distTall <= 0.96, 'shadow offset remains safely clamped indoors');
  });

  it('packs user StageLights first and nearest room practical lamps into MAX_SHADER_POINT_LAMPS slots', () => {
    const practicals: PracticalLampSpec[] = [
      {
        id: 'far_lamp',
        position: [20, 2.0, 0],
        colorHex: 0xffbb66,
        radius: 6,
        dayIntensity: 0.4,
        afternoonIntensity: 0.8,
        nightIntensity: 1.2,
      },
      {
        id: 'near_hearth',
        position: [6.9, 0.8, -4.1],
        colorHex: 0xff8838,
        radius: 6.5,
        dayIntensity: 0.65,
        afternoonIntensity: 1.0,
        nightIntensity: 1.4,
      },
      {
        id: 'near_floor_lamp',
        position: [12.1, 1.9, -4.15],
        colorHex: 0xffd286,
        radius: 7.0,
        dayIntensity: 0.55,
        afternoonIntensity: 0.95,
        nightIntensity: 1.35,
      },
    ];

    const packed = packShaderPointLamps({
      stageLights: {
        ...DEFAULT_STAGE_LIGHTS_SETTINGS,
        enabled: true,
      },
      practicalLamps: practicals,
      todId: 'night',
      floorWorldY: -1.18,
      focusPos: [9.8, 0.0, -2.5],
      stageLightAnchor: [9.8, 0, 0],
    });

    assert.equal(packed.length, MAX_SHADER_POINT_LAMPS);
    // Slot 0 is the enabled custom StageLight ("Lampu 1")
    assert.ok(packed[0].intensity > 0.3);
    // Slots 1 & 2 are the nearest practical lamps in Ruang Santai (hearth & floor lamp) before far_lamp
    assert.ok(Math.abs(packed[1].x - 12.1) < 0.1 || Math.abs(packed[1].x - 6.9) < 0.1);
    assert.ok(packed[1].intensity > 1.0);
    // Inactive trailing slots are zeroed out cleanly
    assert.equal(packed[MAX_SHADER_POINT_LAMPS - 1].intensity, 0);
  });

  it('converts hex colors and resolves practical lamp intensity by time of day', () => {
    const [r, g, b] = hexToRgbNormalized(0xff8000);
    assert.equal(r, 1);
    assert.ok(Math.abs(g - 128 / 255) < 1e-4);
    assert.equal(b, 0);

    const lamp: PracticalLampSpec = {
      id: 'test',
      position: [0, 2, 0],
      colorHex: 0xffcc88,
      radius: 6,
      dayIntensity: 0.3,
      afternoonIntensity: 0.85,
      nightIntensity: 1.4,
    };
    assert.equal(resolvePracticalLampIntensity(lamp, 'morning'), 0.3);
    assert.equal(resolvePracticalLampIntensity(lamp, 'noon'), 0.3);
    assert.equal(resolvePracticalLampIntensity(lamp, 'afternoon'), 0.85);
    assert.equal(resolvePracticalLampIntensity(lamp, 'night'), 1.4);
  });
});
