import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {CHARACTERS, ROOM_PLATES} from './catalog';
import {
  addBeatToEpisode,
  deleteBeatFromEpisode,
  evaluateStoryDirectorAtTime,
  sampleIndonesianLipSync,
  STORY_EPISODES,
  textToIndonesianVisemes,
  updateBeatInEpisode,
} from './storyDirector';

test('all 3 built-in Indonesian example episodes reference real synced clips, characters, and rooms', () => {
  const root = process.cwd();
  const manifest = JSON.parse(
    fs.readFileSync(
      path.resolve(root, 'studio-assets/project/showcase/animations/showcase_all_manifest.json'),
      'utf8',
    ),
  );
  const blueyManifest = JSON.parse(
    fs.readFileSync(
      path.resolve(root, 'studio-assets/project/showcase/animations/halo_bluey_manifest.json'),
      'utf8',
    ),
  );

  const haloClipSet = new Set<string>([
    ...manifest.haloClips.map((c: {action: string}) => c.action),
    ...blueyManifest.clips.map((c: {action: string}) => c.action),
  ]);
  const naokiClipSet = new Set<string>(
    manifest.naokiClips.map((c: {action: string}) => c.action),
  );
  const charMap = new Map(CHARACTERS.map((c) => [c.id, c]));
  const roomIds = new Set(ROOM_PLATES.map((r) => r.id));

  assert.equal(STORY_EPISODES.length, 3);

  for (const ep of STORY_EPISODES) {
    assert.ok(roomIds.has(ep.roomPlateId), `Unknown roomPlateId ${ep.roomPlateId} in ${ep.id}`);
    assert.ok(ep.cast.length >= 2, `Episode ${ep.id} should have >=2 actors`);
    assert.ok(ep.beats.length >= 5, `Episode ${ep.id} should have >=5 beats`);
    assert.ok(ep.durationSec >= 15, `Episode ${ep.id} should be >=15s`);

    let expectedStart = 0;
    for (const beat of ep.beats) {
      assert.ok(
        Math.abs(beat.startSec - expectedStart) < 0.02,
        `Beat ${beat.id} startSec mismatch: ${beat.startSec} vs ${expectedStart}`,
      );
      expectedStart = beat.endSec;
      assert.ok(beat.dialogue.trim().length > 5, `Beat ${beat.id} should have Indonesian dialogue`);

      for (const member of ep.cast) {
        const charDef = charMap.get(member.characterId);
        assert.ok(charDef, `Unknown characterId ${member.characterId} in ${ep.id}`);
        const cue = beat.actors[member.uid];
        assert.ok(cue, `Missing actor cue for ${member.uid} in beat ${beat.id}`);
        const validClips = charDef.rigType === 'naoki' ? naokiClipSet : haloClipSet;
        assert.ok(
          validClips.has(cue.actionName),
          `Beat ${beat.id} actor ${member.uid} (${charDef.rigType}) uses unknown clip ${cue.actionName}`,
        );
      }
    }
    assert.ok(Math.abs(ep.durationSec - expectedStart) < 0.05);
  }
});

test('Indonesian lip-sync maps syllables to valid 20-morph viseme weights and stays bounded', () => {
  const visemes = textToIndonesianVisemes('Halo semuanya! Ayo main bola!');
  assert.ok(visemes.includes('Mouth A'));
  assert.ok(visemes.includes('Mouth O'));
  assert.ok(visemes.includes('Mouth MBP'));
  assert.ok(visemes.includes('REST'));

  const mid = sampleIndonesianLipSync('Halo semuanya! Ayo main bola!', 1.0, 3.6, 'excited');
  assert.equal(mid.active, true);
  assert.ok(mid.energy > 0.1, 'Mid-sentence lip-sync should have positive mouth opening energy');
  for (const val of Object.values(mid.weights)) {
    assert.ok(val >= 0 && val <= 1, `Lip-sync weight out of range: ${val}`);
  }

  const after = sampleIndonesianLipSync('Halo!', 3.5, 3.6, 'joy');
  assert.equal(after.active, false);
  assert.equal(after.energy, 0);
});

test('evaluateStoryDirectorAtTime animates floor motion, partner eyeline, speaker lip-sync, and camera cuts', () => {
  const ep = STORY_EPISODES[0];
  const fStart = evaluateStoryDirectorAtTime(ep, 0.05);
  const fMid = evaluateStoryDirectorAtTime(ep, 1.5);
  const fBeat2 = evaluateStoryDirectorAtTime(ep, 4.8);

  assert.equal(fStart.beatIndex, 0);
  assert.equal(fBeat2.beatIndex, 1);
  assert.equal(fStart.cameraShot, 'far');
  assert.equal(fBeat2.cameraShot, 'medium');

  // Popo moves smoothly from x=-1.55 toward x=-0.95 during beat 1
  assert.ok(
    fMid.actors.story_popo.x > fStart.actors.story_popo.x,
    'Popo should walk smoothly rightward into frame during beat 1',
  );

  // Speaker lip-sync is active on Popo in beat 1, while listener Cupi is not speaking
  assert.equal(fMid.actors.story_popo.isSpeaking, true);
  assert.equal(fMid.actors.story_cupi.isSpeaking, false);
  assert.ok(fMid.actors.story_popo.speechEnergy > 0.1);
  assert.equal(fMid.actors.story_cupi.speechEnergy, 0);

  // In beat 2, Cupi speaks and Popo listens
  assert.equal(fBeat2.actors.story_cupi.isSpeaking, true);
  assert.equal(fBeat2.actors.story_popo.isSpeaking, false);
  assert.equal(fBeat2.subtitle?.speakerName, 'Cupi');
});

test('timeline editing helpers update dialogue/duration, add beats, and delete beats cleanly', () => {
  const base = STORY_EPISODES[0];
  const edited = updateBeatInEpisode(base, base.beats[0].id, {
    dialogue: 'Halo teman-teman, bintangku ada di mana ya?',
    durationSec: 5.0,
  });
  assert.equal(edited.beats[0].dialogue, 'Halo teman-teman, bintangku ada di mana ya?');
  assert.equal(edited.beats[0].durationSec, 5.0);
  assert.equal(edited.beats[1].startSec, 5.0);
  assert.ok(edited.durationSec > base.durationSec);

  const added = addBeatToEpisode(edited);
  assert.equal(added.beats.length, base.beats.length + 1);
  assert.ok(added.durationSec > edited.durationSec);

  const removed = deleteBeatFromEpisode(added, added.beats[added.beats.length - 1].id);
  assert.equal(removed.beats.length, base.beats.length);
});

test('Bluey living choreography drives squash-and-stretch, parabolic 3D ball physics, face rig, and moving camera', () => {
  const epBall = STORY_EPISODES.find((e) => e.id === 'bola_es_krim');
  assert.ok(epBall, 'Episode 2 (bola_es_krim) should exist');

  // Beat 2: Taytay winds up & kicks the 3D beach ball in a high arc across the yard!
  const beat2 = epBall.beats[1];
  const fPreKick = evaluateStoryDirectorAtTime(epBall, beat2.startSec + 0.4);
  const fMidAir = evaluateStoryDirectorAtTime(epBall, beat2.startSec + beat2.durationSec * 0.52);
  const fLand = evaluateStoryDirectorAtTime(epBall, beat2.startSec + beat2.durationSec * 0.92);

  // Camera physically moves smoothly across the beat
  assert.ok(fPreKick.camera && fMidAir.camera);
  assert.notEqual(fPreKick.camera.position[0], fMidAir.camera.position[0]);

  // 3D beach ball launches high into the air and moves across X!
  const ballPre = fPreKick.props.find((p) => p.propId === 'ball');
  const ballAir = fMidAir.props.find((p) => p.propId === 'ball');
  const ballLand = fLand.props.find((p) => p.propId === 'ball');
  assert.ok(ballPre && ballAir && ballLand);
  assert.ok(ballAir.y > ballPre.y + 1.0, `Expected flying ball arc, got y=${ballAir.y}`);
  assert.ok(ballLand.x < ballPre.x - 1.5, 'Ball should fly across the playground');

  // Taytay leans back in anticipation before kicking and drives expressive face rig
  assert.ok(fPreKick.actors.ep2_taytay.bodyPitchRad < 0, 'Anticipation wind-up leans back');
  assert.ok(fPreKick.actors.ep2_taytay.squashY < 1.0, 'Anticipation compresses vertically');
  assert.ok(typeof fMidAir.actors.ep2_taytay.faceRig.browRaise === 'number');
  assert.ok(typeof fMidAir.actors.ep2_taytay.faceRig.earPerk === 'number');
});

