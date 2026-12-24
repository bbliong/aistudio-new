import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const resolve = path => new URL("../../../" + path, import.meta.url);
import { evaluateEpisodeV2Frame } from "../engine/naoki_episode_v2_eval.js";

const scene = JSON.parse(readFileSync(resolve("project/movie-generator/scenes/three/naoki-imajinasi-v2.json"), "utf8"));
const registry = JSON.parse(readFileSync(resolve("production/registry/candidate.json"), "utf8"));
const personalities = JSON.parse(readFileSync(resolve("production/registry/personalities.json"), "utf8")).characters;
const naokiReview = JSON.parse(readFileSync(resolve("production/reviews/naoki/r004/curated-clips-review.json"), "utf8"));
const approvedNaoki = new Set(naokiReview.clips.filter((c) => c.status === "approved").map((c) => c.sourceName));

const profileControlSets = {};
for (const [id, spec] of Object.entries(scene.cast)) {
  const prof = JSON.parse(readFileSync(resolve(spec.profile), "utf8"));
  profileControlSets[id] = new Set(Object.keys(prof.controls ?? {}));
}

const LOCOMOTION_CLIPS = new Set([
  "AN_Mixamo_Walk",
  "MESHY_Walking",
  "MESHY_Sneaky_Walk_inplace",
  "AN_Mixamo_Jogging",
  "AN_Mixamo_FastRun",
  "MESHY_Running",
  "AN_Popo_walk",
  "AN_Popo_run",
  "AN_Popo_run_chase",
  "AN_Popo_start_sprint",
]);

test("Stage 8 episode uses all 12 accepted_asset cast (Naoki r005 with 0 exceptions) and only approved Naoki clips", () => {
  assert.equal(scene.id, "naoki-imajinasi-v2");
  assert.equal(Object.keys(scene.cast).length, 12);
  assert.equal(scene.cast.naoki.revision, "r005");

  for (const [id, spec] of Object.entries(scene.cast)) {
    const regEntry = registry.candidates[id];
    assert.equal(regEntry?.decision, "accepted_asset", `${id} must be accepted_asset`);
    assert.equal(spec.profile, regEntry.profile, `${id} must use active registry profile`);
    const prof = JSON.parse(readFileSync(resolve(spec.profile), "utf8"));
    if (id === "naoki") {
      assert.deepEqual(prof.exceptions, [], "Naoki r005 must have zero exceptions");
    }
  }

  const durations = new Set(scene.cuts.map((c) => c.durationSec));
  assert.ok(durations.size >= 6, `Expected variable cut durations, got ${[...durations]}`);
  assert.equal(scene.cuts.length, 30);

  const usedNaoki = new Set();
  for (const cut of scene.cuts) {
    const spec = cut.actors.naoki;
    if (!spec) continue;
    const clips = spec.clipSegments ? spec.clipSegments.map((s) => s.clip) : [spec.clip];
    for (const clip of clips) {
      if (!clip) continue;
      usedNaoki.add(clip);
      assert.ok(approvedNaoki.has(clip), `Unapproved Naoki clip in ${cut.id}: ${clip}`);
    }
  }
  assert.ok(usedNaoki.size >= 10, `Expected rich variety of approved Naoki clips, got ${usedNaoki.size}`);
});

test("P0.1 & P0.2: Zero silent-drop control keys & multi-beat active expressions across all 30 cuts", () => {
  for (const cut of scene.cuts) {
    for (const [id, spec] of Object.entries(cut.actors)) {
      const validSet = profileControlSets[id];
      assert.ok(Array.isArray(spec.controls) && spec.controls.length >= 3,
        `${cut.id}:${id} must have >= 3 multi-beat expression keyframes, got ${spec.controls?.length}`);
      for (const kf of spec.controls) {
        for (const key of Object.keys(kf.v ?? {})) {
          assert.ok(validSet.has(key), `Silent-drop control key "${key}" on ${cut.id}:${id} (not in profile.json)`);
        }
      }
    }
    // Also verify evaluated mid-cut frame outputs non-empty valid controls (guards applyPersonalityOverlay!)
    const fMid = Math.round((cut.start + cut.durationSec * 0.5) * scene.fps) + 1;
    const st = evaluateEpisodeV2Frame(scene, fMid, { mode: "acting", personalities });
    for (const [id, pose] of Object.entries(st.actors)) {
      const validSet = profileControlSets[id];
      const keys = Object.keys(pose.controls);
      assert.ok(keys.length >= 2, `${cut.id}:${id} evaluated frame f${fMid} has empty/weak controls: ${JSON.stringify(pose.controls)}`);
      for (const k of keys) {
        assert.ok(validSet.has(k), `Evaluated control key "${k}" on ${cut.id}:${id} is not in profile.json`);
        assert.ok(Number.isFinite(pose.controls[k]), `Non-finite control "${k}" on ${cut.id}:${id}`);
      }
    }
  }
});

test("P0.3 & P0.4: Zero non-locomotion sliding > 0.10m, continuous looping walk/run clips, S27 walk-then-crouch", () => {
  for (const cut of scene.cuts) {
    for (const [id, spec] of Object.entries(cut.actors)) {
      const track = spec.pos;
      for (let i = 0; i < track.length - 1; i++) {
        const a = track[i], b = track[i + 1];
        const t0 = Array.isArray(a) ? a[0] : a.t;
        const v0 = Array.isArray(a) ? a[1] : a.v;
        const t1 = Array.isArray(b) ? b[0] : b.t;
        const v1 = Array.isArray(b) ? b[1] : b.v;
        const dist = Math.hypot(v1[0] - v0[0], v1[2] - v0[2]);
        if (dist > 0.10) {
          const midT = (t0 + t1) * 0.5;
          const activeClip = spec.clipSegments
            ? (spec.clipSegments.find((s) => midT >= s.start && midT < s.end) ?? spec.clipSegments.at(-1)).clip
            : spec.clip;
          assert.ok(
            LOCOMOTION_CLIPS.has(activeClip),
            `${cut.id}:${id} translates ${dist.toFixed(2)}m during [${t0}..${t1}s] with non-locomotion clip "${activeClip}"`
          );
        }
      }
    }
  }

  // Verify S18 Popo & Naoki loop cleanly past 0.542s (never clamped/frozen!)
  const s18 = scene.cuts.find((c) => c.id === "S18");
  const s18Early = evaluateEpisodeV2Frame(scene, Math.round((s18.start + 1.0) * scene.fps) + 1, { mode: "acting", personalities });
  const s18Late = evaluateEpisodeV2Frame(scene, Math.round((s18.start + 1.2) * scene.fps) + 1, { mode: "acting", personalities });
  assert.notEqual(s18Early.actors.popo.clipTime, s18Late.actors.popo.clipTime, "S18 Popo run clip must keep cycling");
  assert.notEqual(s18Early.actors.naoki.clipTime, s18Late.actors.naoki.clipTime, "S18 Naoki run clip must keep cycling");

  // Verify S27 Naoki walks with MESHY_Walking first, then stops and crouches with MESHY_Stand_Wave_and_Sit_Down
  const s27 = scene.cuts.find((c) => c.id === "S27");
  const s27Walk = evaluateEpisodeV2Frame(scene, Math.round((s27.start + 0.6) * scene.fps) + 1, { mode: "acting", personalities });
  const s27Crouch = evaluateEpisodeV2Frame(scene, Math.round((s27.start + 2.2) * scene.fps) + 1, { mode: "acting", personalities });
  assert.equal(s27Walk.actors.naoki.clip, "MESHY_Walking");
  assert.equal(s27Crouch.actors.naoki.clip, "MESHY_Stand_Wave_and_Sit_Down");
  assert.equal(s27Walk.actors.naoki.planted, true);
  assert.equal(s27Crouch.actors.naoki.planted, true);
});

test("Stage 8 enforces S22 silent acting arc, S18 Popo quadruped chase, S27 crown handoff IK, non-overlapping S01/S30, and deterministic seek", () => {
  const s22 = scene.cuts.find((c) => c.id === "S22");
  assert.ok(s22.durationSec >= 6.0, "S22 silent sadness beat must breathe >= 6.0s");
  const fEarly = Math.round((s22.start + 0.3) * scene.fps) + 1;
  const fLate = Math.round((s22.start + 5.2) * scene.fps) + 1;
  const stEarly = evaluateEpisodeV2Frame(scene, fEarly, { mode: "acting", personalities });
  const stLate = evaluateEpisodeV2Frame(scene, fLate, { mode: "acting", personalities });

  assert.ok(stLate.actors.ido.secondary.earL < stEarly.actors.ido.secondary.earL - 0.5, "Ido ears must droop in S22");
  assert.ok(stLate.actors.ido.gaze.target[1] < 0.2, "Ido gaze must fall toward floor in S22");
  assert.ok((stLate.actors.ido.controls["mouth.frown"] ?? 0) > 0.7, "Ido must visibly frown in S22 late beat");
  assert.ok((stLate.actors.ido.controls["face.BrowInnerUp.L"] ?? 0) > 0.85, "Ido inner brows must express sadness in S22");
  assert.ok(stLate.atmosphere.vignette > 0.6 && stLate.atmosphere.fogFar < 12, "S22 must soften background & push focus");
  assert.ok(stLate.camera.position[2] < stEarly.camera.position[2] - 0.8, "Camera must push in on Ido during S22");

  // S18 Popo quadruped chase
  const s18 = scene.cuts.find((c) => c.id === "S18");
  const stChase = evaluateEpisodeV2Frame(scene, Math.round((s18.start + 1.2) * scene.fps) + 1, { mode: "acting", personalities });
  assert.equal(stChase.actors.popo.quadrupedAlpha, 1, "Popo must run on all-fours in S18");
  assert.ok(stChase.actors.popo.rotations.Head[0] < -0.25, "Popo Head must counter-pitch forward in HALO_QUADRUPED");

  // S27 Crown handoff 2-link IK reach
  const s27 = scene.cuts.find((c) => c.id === "S27");
  const stGive = evaluateEpisodeV2Frame(scene, Math.round((s27.start + 2.15) * scene.fps) + 1, { mode: "acting", personalities });
  assert.ok(stGive.actors.naoki.handReachCrown?.weight > 0.8, "Naoki Arm-IK must engage during S27 crown handoff");

  // Non-overlapping cast staging in S01 and S30 (>= 0.60m XZ spacing)
  for (const cid of ["S01", "S30"]) {
    const cut = scene.cuts.find((c) => c.id === cid);
    const st = evaluateEpisodeV2Frame(scene, Math.round((cut.start + cut.durationSec * 0.5) * scene.fps) + 1, { mode: "acting", personalities });
    const entries = Object.entries(st.actors);
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i][1].pos, b = entries[j][1].pos;
        const d = Math.hypot(a[0] - b[0], a[2] - b[2]);
        assert.ok(d >= 0.60, `${cid} overlap between ${entries[i][0]} and ${entries[j][0]}: ${d.toFixed(2)}m`);
      }
    }
  }

  // Blocking mode suppresses facial controls & dialog for silent acting review
  const stBlock = evaluateEpisodeV2Frame(scene, fLate, { mode: "blocking", personalities });
  assert.deepEqual(stBlock.actors.ido.controls, {});
  assert.equal(stBlock.actors.ido.dialog, null);

  // 3x deterministic seek invariance
  const a = evaluateEpisodeV2Frame(scene, 1804, { mode: "acting", personalities });
  evaluateEpisodeV2Frame(scene, 42, { mode: "acting", personalities });
  evaluateEpisodeV2Frame(scene, 2500, { mode: "acting", personalities });
  const b = evaluateEpisodeV2Frame(scene, 1804, { mode: "acting", personalities });
  assert.deepEqual(a, b, "Evaluator must be 100% seek-deterministic");
});
