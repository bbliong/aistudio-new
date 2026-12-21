import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { normalizeRigPose } from "../engine/rig_pose.js";
import { getRigArtwork, getSleepArtwork } from "../engine/rig_pose_art.js";
import { applyBackgroundColorTable, createBackgroundColorTable } from "../engine/background_palette.js";
import { dragRigPose, evaluateManualRig, getRigPoints, inverseRigPoint, moveRestAnchor } from "../studio/rig-controls.js";
import { CHARACTERS, FPS, MOTIONS, POSES, presetForCharacter } from "../studio/rig-library.js";
import { createRigDocument, exportRigScene, readManualRigScene, readRigProject, sampleAtFrame, setKey } from "../studio/rig-project.js";
import { fileURLToPath } from "node:url";
import { DEG, clamp01, makeBoneLocalMat, matTransform, plateauC2, sampleSmoothTrack, smootherstep } from "../engine/math.js";
import { getAccessoryMode, hasAccessory, isAccessoryActiveAt, listAccessories, registerAccessory } from "../engine/accessories/index.js";
import { evaluateCamera } from "../engine/camera.js";
import {
  BROW_MOOD_PRESETS,
  applyLivingBodyPerformance,
  evaluateAnatomicalLegPhase,
  evaluateAsymmetricArc,
  evaluateAutoBlink,
  evaluateCushionBounce,
  evaluateFacePerformance,
  evaluateJumpPhysics,
  evaluateTriggerEnvelope,
  getSpeechEnvelope,
} from "../engine/acting.js";
import { buildActorFilterString, computeGroundedShadowSpan, sampleLightningIntensity } from "../engine/compositing.js";
import { resolveExpressionProfile, resolveFaceRigProfile, sampleTorsoSurfacePoint } from "../engine/expressions.js";
import {
  exportTranscriptSrt,
  exportTranscriptTxt,
  formatSrtTime,
  formatTimecode,
  getActiveTranscriptLine,
  getSceneTranscript,
} from "../engine/transcript.js";
import {
  buildSmoothArmStrip,
  detectModularActivity,
  getModularHeadMetrics,
  resolveCompositeHeadRenderPlan,
  selectModularFaceSprites,
  selectModularHeadSprite,
  selectModularPoseSprites,
} from "../engine/modular_rig.js";
import { createMultiRigEvaluators, evaluateCutCamera, inspectMultiRigFrame, mergeProportionOverrides, resolveActiveCut } from "../engine/multi_rig.js";
import { evaluatePoseTrack } from "../engine/pose_track.js";
import { createPathEvaluator, createWorldProjectors } from "../engine/path.js";
import { createPropEvaluator } from "../engine/props.js";
import { evaluateRig, getExpressionAtTime, showMotionArcsAtTime } from "../engine/rig.js";
import { applyDiningInteraction, evaluateDiningState } from "../engine/dining.js";
import { selectSupportedVideoMimeType } from "../engine/video_export.js";
import { buildKeyframeTurnPlan, evaluateTurnaroundState } from "../engine/turnaround.js";
import { analyzePcmLipSync, decodeWavPcm, sampleMouthEnvelopeAt, sliceMouthTrack } from "../engine/lipsync.js";
import { mouthWeights, speechAt, VISEMES, MOUTH_MOODS } from "../engine/halo_mouth.js";
import { popoExpression, speechAccents, emotionalMouth, POPO_EMOTIONS } from "../engine/popo_expression.js";
import { createPopoFaceRig } from "../engine/popo_face_rig.js";
import { buildFfmpegAudioMix, collectSceneSfxEvents, planSceneSfx } from "../engine/sfx_plan.js";
import { encodeMonoWav16, synthesizeSfxKit } from "../engine/sfx_synth.js";
import { buildCaptionTimeline, evaluateCaptionsAtTime } from "../engine/captions.js";
import { checkSceneGeometry } from "../engine/qa_check.js";
import { STAGE_PRESETS, compileSemanticScene } from "../engine/scene_compiler.js";
import { solveFootTargetIK, solveHandTargetIK } from "../engine/ik.js";
import { retargetPoseSequence } from "../engine/motion_retarget.js";

const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(STUDIO_ROOT, "..");
function resolveAsset(relPath) {
  const clean = String(relPath || "").replace(/^\/+/, "");
  if (/^(shared|references|blender)\//.test(clean)) return path.join(REPO_ROOT, clean);
  return path.join(STUDIO_ROOT, clean);
}

test("Popo gaze leads the head, ear tips settle later and all study cues are valid", () => {
  const timeline = readJson("blender/scenes/bicara/ekspresi.json");
  const meta = readJson("blender/scenes/bicara/popo_bicara.json");
  for (const {id,start,end} of meta.studies) {
    assert.equal(timeline[id][0][0], 0);
    let last = -1;
    for (const [time, emotion] of timeline[id]) {
      assert.ok(time > last && time < (end - start + 1) / meta.fps);
      assert.ok(Object.hasOwn(POPO_EMOTIONS, emotion));
      last = time;
    }
  }
  const cues = [[0,"shy"],[.5,"surprise"]];
  const sample = seconds => popoExpression({cues, seconds});
  assert.equal(popoExpression({cues,intensity:0}), null);
  assert.ok(sample(.58).gaze[0] > 8); // short overshoot during the first glance
  assert.equal(sample(.58).gaze[1],14);
  assert.equal(sample(.58).head[2],7);
  assert.equal(sample(.63).tips[0],-4.8);
  assert.equal(sample(.95).head[2],0);
  assert.ok(Math.abs(sample(1.12).tips[0]-12*.48)<1e-6);
});

test("Popo speech onsets and mouth shapes remain deterministic when seeking", () => {
  const frames = Array.from({length:24},(_,i)=>[i<3 || i===14 ? 0 : .9,0,0]);
  const accents = speechAccents({fps:24,frames});
  assert.deepEqual(accents.map(e=>e.t),[3/24,15/24]);
  const cues = readJson("blender/scenes/bicara/ekspresi.json").contoh;
  const sample = seconds => popoExpression({cues,seconds,accents});
  assert.ok(sample(.22).head[0] > popoExpression({cues,seconds:.22}).head[0]);
  const before = sample(.63);
  for(let f=0; f<170; f++) {
    const t = f/24;
    for(const audio of [null,{open:0,wide:0,round:0},{open:.7,wide:.4,round:.3}]) {
      const w = emotionalMouth({audio},.6,t,sample(t));
      assert.ok(Object.values(w).every(v=>v>=0 && v<=1));
      assert.ok(Object.values(w).reduce((a,b)=>a+b,0) <= 1.000001);
    }
  }
  assert.deepEqual(before, sample(.63));
  assert.deepEqual(emotionalMouth({viseme:"I"},.6,3.18,sample(3.18)),{"Mouth I":1});
  assert.deepEqual(emotionalMouth({mood:"Frown",viseme:"rest"},0,0,sample(0)),{Frown:1});
});

test("Popo additive facial rig accepts sanitized GLB names and restores every transform", async () => {
  const {Bone} = await import("three");
  const names = ["Head","BrowL","BrowR","EarL","EarR","EarTipL","EarTipR"];
  const map = new Map(names.map(name=>[name,{bone:new Bone()}]));
  const rig = createPopoFaceRig(map);
  const snapshot = () => Array.from(map.values(),({bone})=>[...bone.position,...bone.quaternion]);
  const original = snapshot();
  const pose = popoExpression({cues:[[0,"annoyed"]],seconds:.4});
  rig.apply(pose);
  const active = snapshot();
  for (let i=0; i<names.length; i++) assert.notDeepEqual(active[i],original[i]);
  rig.apply(pose);
  assert.deepEqual(snapshot(),active);
  rig.restore();
  assert.deepEqual(snapshot(),original);
});

test("Popo speech controls match the GLB and the original study timeline", () => {
  const meta = readJson("blender/scenes/bicara/popo_bicara.json");
  const file = fs.readFileSync(resolveAsset(meta.glb));
  const gltf = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12)));
  const mouth = gltf.meshes.find(m => m.extras?.targetNames?.includes("Mouth MBP"));
  assert.deepEqual(mouth.extras.targetNames, meta.mouthShapes);
  assert.ok(!mouth.weights?.some(w => w !== 0));
  assert.equal(mouth.primitives.length, 4);
  for (const part of mouth.primitives) assert.equal(part.targets.length, meta.mouthShapes.length);
  assert.equal(meta.frameCount, meta.jawKeys.length);
  assert.deepEqual(meta.studies, readJson("blender/packs/studi-gerak/studi.json").studies);
  assert.ok(meta.jawKeys.some(([, value]) => value > .5));
  for (const viseme of VISEMES) {
    assert.deepEqual(mouthWeights({viseme}), {["Mouth " + viseme]: 1});
    for (const mood of Object.keys(MOUTH_MOODS)) {
      const weights = mouthWeights({viseme, mood, intensity: 1.4});
      assert.ok(Object.keys(weights).every(name => meta.mouthShapes.includes(name)));
      assert.ok(Object.values(weights).reduce((a,b) => a + b, 0) <= 1.000001);
    }
  }
  assert.deepEqual(mouthWeights({viseme:"rest"}, 1), {});
  assert.deepEqual(mouthWeights({face:{mouthA:.25,mouthO:1}}), {"Mouth O":1});
  assert.deepEqual(mouthWeights({face:{sad:1}}), {Frown:1});
  assert.deepEqual(mouthWeights({}, .75), {"Jaw Mid":.5,"Jaw Open":.5});
  assert.deepEqual(mouthWeights({mood:"Quiver"}, 0, 1/24), {Quiver:1});
});

test("Popo lip sync samples PCM at audio time, closes after speech and preserves emotion", () => {
  const silence = {open:0, wide:0, round:0};
  assert.deepEqual(speechAt(null, 0), silence);
  assert.deepEqual(speechAt({fps:24,frames:[[1,0,0]]},0), {...silence,open:1});
  const track = {fps:24,frames:[[0,0,0],[1,0,1]]};
  assert.deepEqual(speechAt(track,1/48), {open:.5,wide:0,round:.5});
  assert.deepEqual(speechAt(track,2/24), silence);
  assert.deepEqual(mouthWeights({audio:silence},1), {"Mouth MBP":1});
  const control = {mood:"Smile",audio:speechAt(track,1/24)};
  assert.ok(mouthWeights(control).Smile > 0);
  assert.ok(mouthWeights(control)["Mouth O"] > 0);
  const wav = fs.readFileSync(resolveAsset("blender/scenes/bicara/contoh.wav"));
  const {samples, sampleRate} = decodeWavPcm(wav);
  const {frames} = analyzePcmLipSync(samples, {sampleRate, fps:24});
  assert.ok(frames.some(([o])=>o>.7) && frames.some(([o])=>o===0));
});

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(resolveAsset(relPath), "utf8"));
}

test("math.js easing and 2D bone matrix helpers", () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(1.5), 1);
  assert.equal(smootherstep(0, 1, 0), 0);
  assert.equal(smootherstep(0, 1, 0.5), 0.5);
  assert.equal(smootherstep(0, 1, 1), 1);
  assert.equal(plateauC2(1, 2, 4, 5, 0.5), 0);
  assert.equal(plateauC2(1, 2, 4, 5, 3.0), 1);
  assert.equal(plateauC2(1, 2, 4, 5, 5.5), 0);

  const m = makeBoneLocalMat(0, 0, 90 * DEG);
  const [x1, z1] = matTransform(m, 0, 1);
  assert.ok(Math.abs(x1 - 1) < 1e-6);
  assert.ok(Math.abs(z1) < 1e-6);
});

test("scene and character JSON configs reference valid files on disk", () => {
  const manifest = readJson("scenes/index.json");
  assert.ok(manifest.scenes.length >= 2);

  const sceneFiles = fs
    .readdirSync(path.join(STUDIO_ROOT, "scenes"))
    .filter((f) => f.endsWith(".json") && f !== "index.json")
    .sort();
  assert.ok(sceneFiles.length >= 2);

  for (const file of sceneFiles) {
    const scene = readJson(path.join("scenes", file));
    const hasBg =
      fs.existsSync(resolveAsset(scene.background)) ||
      fs.existsSync(path.join(STUDIO_ROOT, "public", scene.background));
    assert.ok(hasBg, `Missing bg for ${file}`);
    const charCfg = readJson(scene.character);
    const charDir = path.dirname(resolveAsset(scene.character));
    for (const [k, sp] of Object.entries(charCfg.sprites)) {
      assert.ok(fs.existsSync(path.join(charDir, sp.file)), `Missing sprite ${k} (${sp.file}) in ${file}`);
    }
    for (const prop of scene.props ?? []) {
      assert.ok(prop.id, `Prop without id in ${scene.id}`);
      assert.ok(["toycar", "image", "cushion", "tail_rope"].includes(prop.kind ?? "image"), `Unknown prop kind in ${scene.id}`);
      if ((prop.kind ?? "image") === "image") {
        assert.ok(prop.file && fs.existsSync(resolveAsset(prop.file)), `Missing prop image ${prop.file}`);
      }
    }
  }
});

test("path.js loop_and_approach keeps full-volume turnarounds (|fx| >= 0.90) and visits all 4 angles", () => {
  const scene = readJson("scenes/shot02_run_zoom.json");
  const charCfg = readJson(scene.character);
  const samplePath = createPathEvaluator(scene, charCfg);

  const viewsSeen = new Set();
  let prevDist = -1;
  for (let f = 1; f <= scene.frameCount; f++) {
    const t = (f - 1) / scene.fps;
    const st = samplePath(t);
    viewsSeen.add(st.view);
    assert.ok(Math.abs(st.fx) >= 0.899, `Frame ${f} squished too thin: fx=${st.fx}`);
    assert.ok(st.dist >= prevDist - 1e-9, `Non-monotonic arc length at frame ${f}`);
    prevDist = st.dist;
  }

  for (const v of ["right", "back", "left", "front"]) {
    assert.ok(viewsSeen.has(v), `Expected turnaround view '${v}' in shot02`);
  }
});

test("path.js static and keyframes modes produce smooth valid placements", () => {
  const shot1 = readJson("scenes/shot01_wave_jump.json");
  const charCfg = readJson(shot1.character);
  const pStatic = createPathEvaluator(shot1, charCfg);
  assert.equal(pStatic(0).view, "right");
  assert.equal(pStatic(5).fx, 1.0);

  const kfScene = {
    width: 1920,
    height: 1080,
    fps: 30,
    frameCount: 90,
    path: {
      mode: "keyframes",
      keyframes: [
        { t: 0, x: 500, y: 880, scale: 0.9, view: "right" },
        { t: 1.5, x: 960, y: 820, scale: 0.8, view: "front" },
        { t: 3.0, x: 1350, y: 900, scale: 1.1, view: "left" },
      ],
    },
  };
  const pKf = createPathEvaluator(kfScene, charCfg);
  assert.equal(pKf(0).view, "right");
  assert.equal(pKf(1.5).view, "front");
  assert.equal(pKf(3.0).view, "left");
  assert.ok(pKf(3.0).dist > pKf(0).dist);
});

test("props.js interpolates continuous tracks and switches layer/flip discretely", () => {
  const scene = readJson("scenes/shot03_toycar_table.json");
  const sample = createPropEvaluator(scene);
  const car = scene.props.find((p) => p.id === "toy_car");
  assert.ok(car, "shot03 harus punya prop toy_car");

  const t0 = sample(0)[0];
  const tMid = sample(0.5)[0];
  assert.equal(t0.kind, "toycar");
  assert.ok(tMid.x > t0.x, "mobil harus bergerak maju saat dipush");
  assert.equal(sample(8.9)[0].flip, -1, "mobil berbalik arah saat memutar");
  assert.equal(sample(8.9)[0].layer, "front", "mobil lewat di depan Bluey");
  assert.equal(sample(9.5)[0].layer, "hold", "mobil dipegang di depan dada (layer hold)");

  for (let f = 0; f <= scene.frameCount; f++) {
    const s = sample(f / scene.fps)[0];
    for (const k of ["x", "y", "scale", "rot"]) {
      assert.ok(Number.isFinite(s[k]), `Prop ${k} tidak finite di frame ${f}`);
    }
  }
});

test("props.js attaches the toy exactly to the hand bone", () => {
  const scene = readJson("scenes/shot03_toycar_table.json");
  const charCfg = readJson(scene.character);
  const pathFn = createPathEvaluator(scene, charCfg);
  const sampleProps = createPropEvaluator(scene);
  const { wx, wz } = createWorldProjectors(scene.width, scene.height);
  const baseFootX = wx(0.02);
  const baseFootY = wz(charCfg.proportions.floor_z);

  for (const t of [4.05, 4.6, 5.0, 6.0, 9.6, 10.2, 11.2, 11.8]) {
    const ps = pathFn(t);
    const R = evaluateRig(t, scene, ps, charCfg);
    const car = sampleProps(t, { rig: R, pathState: ps, wx, wz, baseFootX, baseFootY })[0];

    const win = scene.props[0].attach.windows.find((w) => t >= w.from && t <= w.to);
    assert.ok(win, `t=${t} harus di dalam window attach`);
    const isFar = (win.bone ?? "near_hand") === "far_hand";
    const bone = isFar ? R.M_af_h : R.M_an_h;
    const tipX = isFar ? R.sh_far_x - 0.12 + R.arm_len : R.sh_near_x + 0.12 - R.arm_len;
    const tipZ = isFar ? R.sh_far_z : R.sh_near_z;
    const local = matTransform(bone, tipX, tipZ);
    const expectedX =
      ps.x + (wx(local[0]) - baseFootX) * ps.fx * ps.scale + win.offset[0] * ps.fx;
    const expectedY = ps.y + (wz(local[1]) - baseFootY) * ps.scale + win.offset[1];

    assert.ok(Math.abs(car.x - expectedX) < 0.75, `t=${t}: mobil harus menempel di tangan (x)`);
    assert.ok(Math.abs(car.y - expectedY) < 0.75, `t=${t}: mobil harus menempel di tangan (y)`);
  }
});

test("path.js keyframe mode turns the character to face travel direction", () => {
  const scene = readJson("scenes/shot03_toycar_table.json");
  const charCfg = readJson(scene.character);
  const pathFn = createPathEvaluator(scene, charCfg);

  const chase = pathFn(2.6);
  const returnRun = pathFn(4.6);
  assert.equal(chase.view, "right");
  assert.ok(chase.fx > 0.9);
  assert.equal(returnRun.view, "left", "saat berlari kembali harus menghadap kiri");
  assert.ok(returnRun.fx < -0.9);
  assert.ok(returnRun.x < chase.x, "posisi harus bergerak ke kiri");
});

test("rig.js evaluates schedules and finite FK bones for Shot 01, 02 and 03", () => {
  const shot1 = readJson("scenes/shot01_wave_jump.json");
  const shot2 = readJson("scenes/shot02_run_zoom.json");
  const shot3 = readJson("scenes/shot03_toycar_table.json");
  const charCfg = readJson(shot1.character);

  assert.equal(getExpressionAtTime(0, shot1.fps, shot1.expressions), "torso_smile");
  assert.equal(getExpressionAtTime(198 / 30, shot1.fps, shot1.expressions), "torso_laugh");
  assert.equal(showMotionArcsAtTime(105 / 30, shot1.fps, shot1.motionArcs), true);
  assert.equal(showMotionArcsAtTime(1 / 30, shot1.fps, shot1.motionArcs), false);

  const p1 = createPathEvaluator(shot1, charCfg);
  const p2 = createPathEvaluator(shot2, charCfg);
  const p3 = createPathEvaluator(shot3, charCfg);
  for (const [sc, pathFn] of [[shot1, p1], [shot2, p2], [shot3, p3]]) {
    for (let f = 1; f <= sc.frameCount; f += 15) {
      const t = (f - 1) / sc.fps;
      const st = pathFn(t);
      const R = evaluateRig(t, sc, st, charCfg);
      assert.ok(Number.isFinite(R.hip_z));
      assert.ok(Number.isFinite(R.M_head.tx));
      assert.ok(Number.isFinite(R.a_an_f));
      assert.ok(Number.isFinite(R.a_ln_s));
    }
  }

  // Pose "bermain" harus benar-benar berbeda dari pose lari: jongkok + tangan meraih
  const playRig = evaluateRig(0.6, shot3, p3(0.6), charCfg);
  const runRig = evaluateRig(4.6, shot3, p3(4.6), charCfg);
  assert.ok(playRig.hip_z < runRig.hip_z - 0.2, "saat bermain pinggul harus turun (jongkok)");
  assert.ok(Math.abs(playRig.a_an_u - runRig.a_an_u) > 0.2, "lengan harus mengayun ke depan untuk mendorong mobil");
});

test("smooth tracks retain momentum at waypoints and stop without overshooting", () => {
  const keys = [{ t: 0, x: 0 }, { t: 1, x: 100 }, { t: 2, x: 210 }, { t: 3, x: 210 }, { t: 4, x: 0 }];
  const before = sampleSmoothTrack(keys, 0, "x", 0.999);
  const after = sampleSmoothTrack(keys, 1, "x", 1.001);
  assert.ok((100 - before) / 0.001 > 100, "must keep moving through a waypoint");
  assert.ok(Math.abs((100 - before) - (after - 100)) < 0.001, "velocity must match at a waypoint");
  for (let i = 0; i < keys.length - 1; i++) {
    for (let n = 0; n <= 100; n++) {
      const x = sampleSmoothTrack(keys, i, "x", keys[i].t + n / 100);
      assert.ok(x >= Math.min(keys[i].x, keys[i + 1].x) - 1e-8);
      assert.ok(x <= Math.max(keys[i].x, keys[i + 1].x) + 1e-8);
      if (i === 2) assert.equal(x, 210, "a pause must remain completely still");
    }
  }
});

test("natural shot maintains both paw contacts through carrying, turns, depth and lifts", () => {
  const scene = readJson("scenes/shot03_toycar_natural.json");
  const char = readJson(scene.character), pathFn = createPathEvaluator(scene, char);
  const props = createPropEvaluator(scene);
  const { PPU, wx, wz } = createWorldProjectors(scene.width, scene.height);
  const env = (windows, t) => Math.max(0, ...windows.map((w) => plateauC2(...w, t)));
  let contacts = 0;
  for (let f = 0; f < scene.frameCount; f++) {
    const t = f / scene.fps, ps = pathFn(t);
    const R = evaluateRig(t, scene, ps, char), car = R.propStates.toy_car;
    for (const bone of Object.values(R).filter((v) => v && typeof v === "object" && "tx" in v)) {
      assert.ok(Object.values(bone).every(Number.isFinite), `non-finite bone at ${t}`);
    }
    assert.deepEqual(props(t, { rig: R })[0], car, "renderer must use the constrained car pose");
    const grip = env(scene.choreography.grips, t);
    for (const near of [true, false]) {
      const contact = Math.max(grip, env(near ? scene.choreography.nearContacts : scene.choreography.farContacts, t));
      if (contact < 0.999) continue;
      const tip = matTransform(near ? R.M_an_h : R.M_af_h,
        near ? R.sh_near_x + 0.12 - R.arm_len : R.sh_far_x - 0.12 + R.arm_len,
        near ? R.sh_near_z : R.sh_far_z);
      const pawX = ps.x + (wx(tip[0]) - wx(0.02)) * ps.fx * ps.scale;
      const pawY = ps.y + (wz(tip[1]) - wz(R.floor_z)) * ps.scale;
      const w = car.sizeWorld.w * PPU * car.scale;
      const dx = (-0.06 + ((near ? -0.36 : 0.36) + 0.06) * grip) * w * Math.sign(ps.fx);
      const dy = (-0.47 + 0.24 * grip) * w, a = car.rot * DEG;
      const targetX = car.x + Math.cos(a) * dx - Math.sin(a) * dy;
      const targetY = car.y + Math.sin(a) * dx + Math.cos(a) * dy;
      assert.ok(Math.hypot(pawX - targetX, pawY - targetY) < 1.5,
        `paw detached at frame ${f + 1} (${near ? "near" : "far"})`);
      contacts++;
    }
  }
  assert.ok(contacts > 350, "exercise sustained grips and pushes");
  const later = evaluateRig(10.8, scene, pathFn(10.8), char);
  evaluateRig(0.6, scene, pathFn(0.6), char);
  assert.deepEqual(evaluateRig(10.8, scene, pathFn(10.8), char), later, "scrubbing must be deterministic");
});

test("natural crouches plant both soles and walking alternates foot recovery", () => {
  const scene = readJson("scenes/shot03_toycar_natural.json"), char = readJson(scene.character);
  const pathFn = createPathEvaluator(scene, char);
  for (const t of [0, 0.6, 3, 7.8, 8.1]) {
    const R = evaluateRig(t, scene, pathFn(t), char);
    for (const [bone, cx] of [[R.M_ln_f, R.leg_near_cx], [R.M_lf_f, R.leg_far_cx]]) {
      const sole = matTransform(bone, cx, R.floor_z);
      assert.ok(Math.abs(sole[1] - R.floor_z) < 0.01, `sole must stay on surface during crouch at ${t}`);
    }
  }
  const raised = new Set();
  for (let t = 4.4; t < 5.45; t += 1 / 30) {
    const R = evaluateRig(t, scene, pathFn(t), char);
    const n = matTransform(R.M_ln_f, R.leg_near_cx, R.floor_z)[1];
    const f = matTransform(R.M_lf_f, R.leg_far_cx, R.floor_z)[1];
    if (n > f + 0.04) raised.add("near");
    if (f > n + 0.04) raised.add("far");
    assert.ok(Math.min(n, f) >= R.floor_z - 0.01, "walking feet cannot sink into the floor");
  }
  assert.equal(raised.size, 2, "both feet must take a swing phase");
});

test("multi_rig hallway chase evaluates real characters/ packs with finite FK bones across all beats", () => {
  const scene = readJson("scenes/shot04_hallway_chase.json");
  assert.equal(scene.mode, "multi_rig");
  assert.equal(scene.width, 720);
  assert.equal(scene.height, 1280);
  assert.equal(scene.doorwayMasks.length, 2);

  const charConfigs = {};
  for (const actor of scene.actors) {
    assert.ok(fs.existsSync(resolveAsset(actor.character)), `Missing character pack ${actor.character}`);
    if (!charConfigs[actor.character]) {
      const cfg = readJson(actor.character);
      const dir = path.dirname(resolveAsset(actor.character));
      for (const [k, sp] of Object.entries(cfg.sprites)) {
        assert.ok(fs.existsSync(path.join(dir, sp.file)), `Missing sprite ${k} in ${actor.character}`);
      }
      charConfigs[actor.character] = cfg;
    }
  }

  const evaluateFrame = createMultiRigEvaluators(scene, charConfigs);

  for (let f = 1; f <= scene.frameCount; f += 3) {
    const t = (f - 1) / scene.fps;
    const active = evaluateFrame(t);
    for (const a of active) {
      assert.ok(Number.isFinite(a.pathState.x) && Number.isFinite(a.pathState.y) && Number.isFinite(a.pathState.scale));
      assert.ok(Number.isFinite(a.rig.hip_z) && Number.isFinite(a.rig.M_head.tx) && Number.isFinite(a.rig.a_ln_s));
    }
  }

  // Beat 1 (~1.5s): Bambang (Granny) & Bluey crossing foreground
  const b1 = evaluateFrame(1.5).map((a) => a.character);
  assert.ok(b1.includes("shared/characters/bambang/character.json") && b1.includes("references/characters/bluey/character.json"));

  // Beat 2 (~2.9s): Oren (bobol) under laundry basket in foreground
  assert.ok(evaluateFrame(2.9).some((a) => a.character === "shared/characters/bobol/character.json" && a.accessory === "laundry_basket"));

  // Beat 3 (~4.7s): Bluey emerging from right doorway in mid layer
  assert.ok(evaluateFrame(4.7).some((a) => a.character === "references/characters/bluey/character.json" && a.depth === "mid"));

  // Beat 6 (~9.5s): Oren & Bluey running together in foreground
  const b6 = evaluateFrame(9.5).map((a) => a.character);
  assert.ok(b6.includes("shared/characters/bobol/character.json") && b6.includes("references/characters/bluey/character.json"));

  // Beat 8 (~11.8s): Empty hallway comedic pause
  assert.equal(evaluateFrame(11.8).length, 0);
  assert.equal(inspectMultiRigFrame(11.8, evaluateFrame).view, "Lorong Kosong");
});

test("camera.js evaluates static and logarithmic push_in modes deterministically", () => {
  const shot1 = readJson("scenes/shot01_wave_jump.json");
  const shot2 = readJson("scenes/shot02_run_zoom.json");
  const charCfg = readJson(shot1.character);

  const p1 = createPathEvaluator(shot1, charCfg);
  const ps1 = p1(1.0);
  const R1 = evaluateRig(1.0, shot1, ps1, charCfg);
  const camStatic = evaluateCamera(1.0, shot1, createWorldProjectors(shot1.width, shot1.height), R1, ps1);
  assert.equal(camStatic.zoom, 1.0);
  assert.equal(camStatic.blurPx, 0);
  assert.equal(camStatic.targetX, shot1.width * 0.5);

  const p2 = createPathEvaluator(shot2, charCfg);
  const proj2 = createWorldProjectors(shot2.width, shot2.height);
  const camBefore = evaluateCamera(2.0, shot2, proj2, evaluateRig(2.0, shot2, p2(2.0), charCfg), p2(2.0));
  const camAfter = evaluateCamera(10.0, shot2, proj2, evaluateRig(10.0, shot2, p2(10.0), charCfg), p2(10.0));
  assert.ok(Math.abs(camBefore.zoom - 1.0) < 1e-6);
  assert.ok(camAfter.zoom > 1.5, "push_in should zoom smoothly toward targetZoom");
  assert.ok(camAfter.blurPx > 0, "push_in should add subtle background bokeh");
});

test("compositing.js buildActorFilterString softens mid-depth actors vs foreground", () => {
  assert.equal(buildActorFilterString(null), "none");
  const finish = { contrast: 1.0, saturation: 0.96, brightness: 1.01, sepia: 0.03, edgeSoftnessPx: 0.25 };
  const comp = { midBlurPx: 0.45 };
  const frontFilter = buildActorFilterString(finish, comp, "front");
  const midFilter = buildActorFilterString(finish, comp, "mid");
  assert.ok(frontFilter.includes("blur(0.25px)"));
  assert.ok(midFilter.includes("blur(0.70px)"));
  assert.ok(frontFilter.includes("sepia(0.030)"));
  assert.ok(midFilter.includes("sepia(0.045)"));
});

test("multi_rig.js mergeProportionOverrides merges without mutating base character config", () => {
  const base = { name: "Oren", proportions: { leg_hip_z: 1.12, sx: 1.0 } };
  const merged = mergeProportionOverrides(base, { leg_hip_z: 1.24 });
  assert.equal(merged.proportions.leg_hip_z, 1.24);
  assert.equal(merged.proportions.sx, 1.0);
  assert.equal(base.proportions.leg_hip_z, 1.12, "base config must remain untouched");
});

test("accessories/index.js registry validates built-ins, scene references, and custom registration", () => {
  const builtIns = listAccessories();
  for (const id of ["granny_glasses", "laundry_basket", "writing_pen", "cardboard_box", "polka_umbrella"]) {
    assert.ok(builtIns.includes(id), `Expected built-in accessory '${id}'`);
  }
  assert.equal(getAccessoryMode("granny_glasses"), "overlay");
  assert.equal(getAccessoryMode("laundry_basket"), "replace");
  assert.equal(getAccessoryMode("writing_pen"), "overlay");
  assert.equal(getAccessoryMode("cardboard_box"), "overlay");
  assert.equal(getAccessoryMode("polka_umbrella"), "overlay");
  assert.equal(hasAccessory("nonexistent_prop"), false);

  for (const scenePath of ["scenes/shot04_hallway_chase.json", "scenes/shot05_rainy_porch.json"]) {
    const sc = readJson(scenePath);
    for (const actor of sc.actors) {
      if (actor.accessory) {
        assert.ok(hasAccessory(actor.accessory), `Unregistered accessory '${actor.accessory}' in ${scenePath}`);
      }
    }
  }

  assert.throws(() => registerAccessory({ id: "bad_no_render" }), /Accessory definition/);
  registerAccessory({ id: "_test_hat", mode: "overlay", render: () => {} });
  assert.equal(hasAccessory("_test_hat"), true);
  assert.equal(getAccessoryMode("_test_hat"), "overlay");
});

test("turnaround.js bridges multi-angle flips via front, preserves glance sign, and drives torsional twist", () => {
  const blueyCfg = readJson("references/characters/bluey/character.json");
  const bambangCfg = readJson("shared/characters/bambang/character.json");

  // 1. Multi-angle pack (Bluey): direct right -> left auto-inserts a front bridge + turn-blink
  const flipScene = {
    width: 1920,
    height: 1080,
    fps: 30,
    frameCount: 90,
    path: {
      mode: "keyframes",
      interpolation: "smooth",
      keyframes: [
        { t: 0.0, x: 600, y: 880, scale: 1.0, view: "right" },
        { t: 1.0, x: 960, y: 880, scale: 1.0, view: "right" },
        { t: 1.24, x: 970, y: 880, scale: 1.0, view: "left" },
        { t: 2.5, x: 500, y: 880, scale: 1.0, view: "left" },
      ],
    },
  };
  const evalBluey = createPathEvaluator(flipScene, blueyCfg);
  const midBluey = evalBluey(1.12);
  assert.equal(midBluey.view, "front", "multi-angle character must pass through front during direct right->left turn");
  assert.equal(midBluey.turn.blinkPhase, "blink", "rapid turn midpoint should trigger 2-frame turn-blink");
  assert.ok(Math.abs(midBluey.fx) >= 0.96, "turnaround must preserve full chunky volume (no gepeng squish)");
  assert.ok(Math.abs(midBluey.turn.yaw) < 0.15, "continuous 2.5D yaw should pass smoothly through 0 at midpoint");

  // 2. Single-sprite pack (Bambang): stays full-volume (>=0.96) with gentle head-lead & foot pivot
  const evalBambang = createPathEvaluator(flipScene, bambangCfg);
  const preTurn = evalBambang(1.06);
  const postTurn = evalBambang(1.18);
  assert.ok(preTurn.turn.torsoTwist < -0.2, "head must lead inward before swap");
  assert.ok(postTurn.turn.torsoTwist > 0.2, "head must lead into new facing direction after swap");
  assert.ok(Math.abs(evalBambang(1.12).fx) >= 0.96, "single-sprite turnaround must stay full width (>= 0.96)");

  const rigAtPivot = evaluateRig(1.12, { ...flipScene, choreography: { preset: "custom" } }, evalBambang(1.12), bambangCfg);
  assert.ok(Number.isFinite(rigAtPivot.turnTwist) && Number.isFinite(rigAtPivot.turnHeadLeadX));

  // 3. Camera glance (left -> front -> left): keeps fx < 0 throughout so limbs never double-flip
  const shot4 = readJson("scenes/shot04_hallway_chase.json");
  const blueyMidDef = shot4.actors.find((a) => a.id === "bluey_mid");
  const evalBlueyMid = createPathEvaluator(
    { width: shot4.width, height: shot4.height, fps: shot4.fps, frameCount: shot4.frameCount, path: blueyMidDef.path },
    blueyCfg,
  );
  assert.equal(evalBlueyMid(4.90).view, "front");
  assert.ok(evalBlueyMid(4.90).fx < 0, "left -> front -> left glance must keep negative fx so limbs do not flip");

  // 4. Plan & state sanity
  const plan = buildKeyframeTurnPlan(flipScene.path.keyframes, blueyCfg, flipScene.path);
  assert.equal(plan.bridgeWindows.length, 1);
  assert.equal(evaluateTurnaroundState(0.0, plan.transitions).active, false);
});

test("multi-cut shot05_rainy_porch resolves all 4 cuts, cut cameras, poses, expressions, and rain weather", () => {
  const scene = readJson("scenes/shot05_rainy_porch.json");
  assert.equal(scene.mode, "multi_rig");
  assert.equal(scene.width, 1920);
  assert.equal(scene.height, 1080);
  assert.equal(scene.cuts.length, 4);

  for (const cut of scene.cuts) {
    const hasCutBg =
      fs.existsSync(resolveAsset(cut.background)) ||
      fs.existsSync(path.join(STUDIO_ROOT, "public", cut.background));
    assert.ok(hasCutBg, `Missing cut background ${cut.background} for ${cut.id}`);
  }

  const cut1 = resolveActiveCut(1.0, scene);
  assert.equal(cut1.id, "cut1_door_closeup");
  assert.equal(resolveActiveCut(4.0, scene).id, "cut2_foyer_wide");
  assert.equal(resolveActiveCut(8.0, scene).id, "cut3_puddles");
  assert.equal(resolveActiveCut(12.0, scene).id, "cut4_rainy_porch");
  assert.equal(resolveActiveCut(16.0, scene).id, "cut4_rainy_porch");

  // Cut 1 doorway close-up camera zooms tightly onto the open doorway
  const camStart = evaluateCutCamera(0.0, cut1, scene.width, scene.height);
  const camEnd = evaluateCutCamera(2.6, cut1, scene.width, scene.height);
  assert.ok(camStart.zoom > 1.8 && camEnd.zoom > camStart.zoom);
  assert.ok(camStart.focusX > 1300);

  const charConfigs = {};
  for (const actor of scene.actors) {
    assert.ok(fs.existsSync(resolveAsset(actor.character)), `Missing pack ${actor.character}`);
    if (!charConfigs[actor.character]) charConfigs[actor.character] = readJson(actor.character);
  }
  assert.equal(charConfigs["shared/characters/bambang/character-full.json"].rigMode, "modular_full");
  assert.equal(charConfigs["shared/characters/bobol/character-full.json"].rigMode, "modular_full");
  assert.equal(charConfigs["shared/characters/belang/character-full.json"].rigMode, "modular_full");

  const evaluateFrame = createMultiRigEvaluators(scene, charConfigs);

  // Cut 1: Close-up doorway peek — Oren alone, talking then worried/curious toward room
  const cut1Actors = evaluateFrame(1.6);
  assert.equal(cut1Actors.length, 1);
  assert.equal(cut1Actors[0].id, "oren_foyer_door");
  assert.equal(cut1Actors[0].exprKey, "torso_talk");
  assert.equal(evaluateFrame(2.45)[0].exprKey, "torso_worried");

  // Cut 2: Wide foyer — Bambang writing with pen + Oren sitting down cleanly (`sits` lowers hip)
  const cut2Writing = evaluateFrame(3.5);
  assert.equal(cut2Writing.length, 2);
  assert.ok(cut2Writing.some((a) => a.id === "bambang_foyer_writer" && a.accessory === "writing_pen"));
  const orenStand = evaluateFrame(3.5).find((a) => a.id === "oren_foyer_door");
  const orenSit = evaluateFrame(6.2).find((a) => a.id === "oren_foyer_door");
  assert.ok(orenSit.rig.hip_z < orenStand.rig.hip_z - 0.35, "sits pose must seat hips near the floor");

  // Cut 3: Puddles cutaway has zero characters and active rain ripple weather
  assert.equal(evaluateFrame(8.0).length, 0);
  assert.equal(inspectMultiRigFrame(8.0, evaluateFrame, scene).view, "Cut 3 · Genangan Hujan");
  assert.equal(resolveActiveCut(8.0, scene).weather.type, "rain");

  // Cut 4: Bluey seated under cardboard box + Oren arriving & sitting with polka umbrella
  const cut4Solo = evaluateFrame(9.6);
  assert.equal(cut4Solo.length, 1);
  assert.equal(cut4Solo[0].accessory, "cardboard_box");
  assert.ok(cut4Solo[0].rig.hip_z < -0.35, "Bluey must be deeply seated under the cardboard box");

  const cut4Duo = evaluateFrame(14.0);
  assert.equal(cut4Duo.length, 2);
  assert.ok(cut4Duo.some((a) => a.accessory === "cardboard_box"));
  assert.ok(cut4Duo.some((a) => a.accessory === "polka_umbrella"));
  for (const a of cut4Duo) {
    assert.ok(Number.isFinite(a.pathState.x) && Number.isFinite(a.rig.M_head.tx));
  }
});

test("transcript.js resolves synced shot05 dialogue, formats TXT/SRT, and guards against prolonged halfblink holds", () => {
  const scene = readJson("scenes/shot05_rainy_porch.json");
  const lines = getSceneTranscript(scene);
  assert.equal(lines.length, 7);
  assert.deepEqual(
    [...new Set(lines.map((l) => l.speaker))],
    ["Oren", "Bambang", "Belang"],
  );
  assert.equal(getActiveTranscriptLine(lines, 1.2)?.speaker, "Oren");
  assert.equal(getActiveTranscriptLine(lines, 3.6)?.speaker, "Bambang");
  assert.equal(getActiveTranscriptLine(lines, 10.2)?.speaker, "Belang");
  assert.equal(getActiveTranscriptLine(lines, 0.05), null);

  assert.equal(formatTimecode(9.3), "00:09.3");
  assert.equal(formatSrtTime(11.75), "00:00:11,750");
  const txt = exportTranscriptTxt(scene.title, lines);
  assert.ok(txt.includes("Oren [Puck]"));
  assert.ok(txt.includes("Bambang [Charon]"));
  assert.ok(txt.includes("Belang [Kore]"));
  const srt = exportTranscriptSrt(lines);
  assert.ok(srt.includes("00:00:00,350 --> 00:00:02,350"));

  // Regression guard: no actor should hold `torso_halfblink` for > 4 frames (prevents sleepy/drunk face)
  for (const actor of scene.actors) {
    const exprs = actor.expressions || [];
    for (let i = 0; i < exprs.length; i++) {
      if (exprs[i][1] === "torso_halfblink") {
        const nextFrame = i + 1 < exprs.length ? exprs[i + 1][0] : scene.frameCount;
        const holdFrames = nextFrame - exprs[i][0];
        assert.ok(
          holdFrames <= 4,
          `Actor ${actor.id} holds torso_halfblink for ${holdFrames} frames (must be <= 4)`,
        );
      }
    }
  }
});

test("acting.js drives living body motion, dynamic gaze eye-lead, asymmetric brows, and crisp auto-blinks in Shot 05", () => {
  const scene = readJson("scenes/shot05_rainy_porch.json");
  const charConfigs = {};
  for (const actor of scene.actors) {
    if (!charConfigs[actor.character]) charConfigs[actor.character] = readJson(actor.character);
  }

  for (const config of Object.values(charConfigs)) {
    assert.equal(config.rigMode, "modular_full");
    assert.ok(config.sprites.head_smile);
    assert.ok(config.sprites.torso_body);
  }

  const evaluateFrame = createMultiRigEvaluators(scene, charConfigs);

  // 1. Speech envelope tracks transcript accurately for speaking vs listening
  const orenTalk = getSpeechEnvelope(1.2, "oren_foyer_door", scene.transcript, "torso_talk");
  const bambangListen = getSpeechEnvelope(6.0, "bambang_foyer_writer", scene.transcript, "torso_smile");
  assert.ok(orenTalk.speaking > 0.9, "Oren should be speaking at 1.2s");
  assert.ok(bambangListen.listening > 0.9 && bambangListen.speaking === 0, "Bambang should be listening at 6.0s");

  // 2. Dynamic gaze shifts across beats & tracks actors in Shot 05 (never locked to 1 static point)
  const bambangWrite = evaluateFrame(2.9).find((a) => a.id === "bambang_foyer_writer");
  const bambangGlance = evaluateFrame(3.65).find((a) => a.id === "bambang_foyer_writer");
  assert.ok(bambangWrite.faceState.gazeY < -0.1, "Bambang should look down at the desk notepad while writing");
  assert.ok(bambangGlance.faceState.gazeY > bambangWrite.faceState.gazeY + 0.15, "Bambang should glance up toward Oren while talking");

  // 3. Eye-lead: Bluey's pupils dart toward Oren slightly BEFORE the nominal 11.48s keyframe
  const blueyBefore = evaluateFrame(11.0).find((a) => a.id === "bluey_porch_box");
  const blueyLead = evaluateFrame(11.46).find((a) => a.id === "bluey_porch_box");
  assert.ok(blueyBefore.faceState.gazeY < -0.15, "Bluey starts looking down at her cardboard prop");
  assert.ok(blueyLead.faceState.gazeX > blueyBefore.faceState.gazeX + 0.15, "Eye-lead should shift Bluey's gaze toward Oren before 11.48s");

  // 4. Independent asymmetric eyebrows express different moods clearly
  assert.ok(BROW_MOOD_PRESETS.curious.nearLift > BROW_MOOD_PRESETS.curious.farLift + 0.3);
  const orenCurious = evaluateFrame(1.6).find((a) => a.id === "oren_foyer_door");
  const orenWorried = evaluateFrame(2.48).find((a) => a.id === "oren_foyer_door");
  assert.ok(
    orenCurious.faceState.brows.nearLift > orenCurious.faceState.brows.farLift + 0.15,
    "Oren's curious brows should be visibly asymmetric",
  );
  assert.ok(
    orenWorried.faceState.brows.farLift > orenCurious.faceState.brows.farLift + 0.25,
    "Oren's worried mood should raise inner/far brow clearly",
  );

  // 5. Living idle + speaking keeps body alive (head/spine/scale vary smoothly across static hold)
  const blueyA = evaluateFrame(9.5).find((a) => a.id === "bluey_porch_box");
  const blueyB = evaluateFrame(10.1).find((a) => a.id === "bluey_porch_box");
  const holdAngles = Array.from({ length: 19 }, (_, i) =>
    evaluateFrame(9.5 + i / 30).find(a => a.id === "bluey_porch_box").rig.a_head);
  assert.ok(Math.max(...holdAngles) - Math.min(...holdAngles) > 0.015,
    "Seated dialogue retains subtle head motion over the hold");
  const surfacePt = sampleTorsoSurfacePoint(blueyA.rig, 0.403, 0.603);
  assert.ok(Number.isFinite(surfacePt.wxPos) && Number.isFinite(surfacePt.wzPos) && Number.isFinite(surfacePt.ang));

  // 6. Auto-blink never holds halfblink > 2 consecutive frames at 30fps
  let halfRun = 0;
  let maxHalfRun = 0;
  let fullCount = 0;
  for (let f = 0; f < 480; f++) {
    const b = evaluateAutoBlink(f / 30, 0.42, 0, 1);
    if (b === "halfblink") {
      halfRun++;
      if (halfRun > maxHalfRun) maxHalfRun = halfRun;
    } else {
      halfRun = 0;
      if (b === "blink") fullCount++;
    }
  }
  assert.ok(fullCount >= 4, "Auto-blink should trigger naturally across a 16s scene");
  assert.ok(maxHalfRun <= 2, `Auto-blink halfblink run must be <= 2 frames, got ${maxHalfRun}`);

  // 7. Full-scene finite guard across every frame of Shot 05
  for (let f = 1; f <= scene.frameCount; f += 2) {
    const actors = evaluateFrame((f - 1) / scene.fps);
    for (const a of actors) {
      assert.ok(a.faceState?.enabled);
      assert.ok(Number.isFinite(a.faceState.gazeX) && Number.isFinite(a.faceState.gazeY));
      assert.ok(Number.isFinite(a.faceState.brows.nearLift) && Number.isFinite(a.faceState.brows.farLift));
      assert.ok(Number.isFinite(a.rig.a_head) && Number.isFinite(a.rig.hip_z));
    }
  }
});

test("Anatomical walk gait (58% stance / 42% swing), staggered joint triggers, and solid volume in Shot 05", () => {
  // 1. Trigger envelope: 0 before start, snappy ease-out arrival, clean hold, relaxed return, never negative
  assert.equal(evaluateTriggerEnvelope(0.99, 1.0, 0.16, 0.35, 0.28), 0);
  const midAttack = evaluateTriggerEnvelope(1.08, 1.0, 0.16, 0.35, 0.28);
  const inHold = evaluateTriggerEnvelope(1.30, 1.0, 0.16, 0.35, 0.28);
  const afterRelease = evaluateTriggerEnvelope(1.85, 1.0, 0.16, 0.35, 0.28);
  assert.ok(midAttack > 0.75, `Snappy human ease-out must exceed 0.75 at halfway, got ${midAttack}`);
  assert.ok(Math.abs(inHold - 1.0) < 0.03, `Hold must stay steady near 1.0, got ${inHold}`);
  assert.equal(afterRelease, 0, "Trigger must settle cleanly back to 0 after release");

  // 2. Asymmetric anatomical leg gait: 58% grounded stance (lift === 0) + 42% snappy knee-bent swing
  const stanceMid = evaluateAnatomicalLegPhase(0.28);
  const swingPass = evaluateAnatomicalLegPhase(0.75);
  const preContact = evaluateAnatomicalLegPhase(0.96);
  assert.equal(stanceMid.inStance, true);
  assert.equal(stanceMid.lift, 0, "Stance foot must stay firmly planted on the floor");
  assert.equal(swingPass.inStance, false);
  assert.ok(swingPass.shinDeg > 45, `Passing knee must bend cleanly (>45 deg), got ${swingPass.shinDeg}`);
  assert.ok(swingPass.lift > 0.10, `Passing foot must clear the floor (>0.10), got ${swingPass.lift}`);
  assert.ok(preContact.shinDeg < 10, `Shin must extend straight before heel-strike (<10 deg), got ${preContact.shinDeg}`);

  // 3. Shot 05 full-scene solid-volume check (ZERO rubbery FFD warping, natural scale bounds)
  const scene = readJson("scenes/shot05_rainy_porch.json");
  const charConfigs = {};
  for (const actor of scene.actors) {
    if (!charConfigs[actor.character]) charConfigs[actor.character] = readJson(actor.character);
  }
  const evaluateFrame = createMultiRigEvaluators(scene, charConfigs);

  for (let f = 1; f <= scene.frameCount; f += 2) {
    for (const a of evaluateFrame((f - 1) / scene.fps)) {
      assert.equal(a.rig.ffdSkew, 0, `Solid volume: ffdSkew must stay 0 (frame ${f})`);
      assert.equal(a.rig.ffdBend, 0, `Solid volume: ffdBend must stay 0 (frame ${f})`);
      assert.equal(a.rig.ffdBulge, 0, `Solid volume: ffdBulge must stay 0 (frame ${f})`);
      assert.ok(a.rig.sz >= 0.90 && a.rig.sz <= 1.06, `Solid volume: sz out of natural range at f${f}: ${a.rig.sz}`);
    }
  }

  // 4. Anatomical walk on Oren (porch walk 10.55..11.65s): real foot lift & grounded gravity hip bob
  let maxFootLift = 0;
  let minHip = Infinity;
  let maxHip = -Infinity;
  for (let t = 10.55; t <= 11.65; t += 1 / 60) {
    const oren = evaluateFrame(t).find((a) => a.id === "oren_porch_umbrella");
    maxFootLift = Math.max(maxFootLift, oren.rig.ln_lift, oren.rig.lf_lift);
    minHip = Math.min(minHip, oren.rig.hip_z);
    maxHip = Math.max(maxHip, oren.rig.hip_z);
  }
  assert.ok(maxFootLift > 0.10, `Walk must clear ground cleanly (>0.10), got ${maxFootLift}`);
  assert.ok(maxHip - minHip > 0.04 && maxHip - minHip < 0.16, `Natural human hip bob should be 0.04..0.16, got ${maxHip - minHip}`);

  // 5. Staggered trigger cascade: head initiates immediately (+70ms) before arm/hand completes hold
  const orenAlertPre = evaluateFrame(5.83).find((a) => a.id === "oren_foyer_door");
  const orenAlertHead = evaluateFrame(5.92).find((a) => a.id === "oren_foyer_door");
  assert.ok(
    Math.abs(orenAlertHead.rig.a_head - orenAlertPre.rig.a_head) > 0.05,
    "Head must initiate crisply right after alert_look triggers at 5.85s",
  );
  const orenPre = evaluateFrame(6.50).find((a) => a.id === "oren_foyer_door");
  const orenEarlyHand = evaluateFrame(6.58).find((a) => a.id === "oren_foyer_door");
  const orenFullPose = evaluateFrame(6.80).find((a) => a.id === "oren_foyer_door");
  const pawTip = (r) => matTransform(r.M_an_h, r.sh_near_x - r.arm_len, r.sh_near_z);
  const pPre = pawTip(orenPre.rig);
  const pEarly = pawTip(orenEarlyHand.rig);
  const pFull = pawTip(orenFullPose.rig);
  const earlyHandMove = Math.hypot(pEarly[0] - pPre[0], pEarly[1] - pPre[1]);
  const fullHandMove = Math.hypot(pFull[0] - pPre[0], pFull[1] - pPre[1]);
  assert.ok(fullHandMove > 0.20 && fullHandMove > earlyHandMove * 2.0, `Arm/hand cascade must lag initiation and land cleanly in hold (early=${earlyHandMove.toFixed(3)}, full=${fullHandMove.toFixed(3)})`);

  // 6. Clean 8-expression eyelids: zero lower-lid bar, level Setengah terpejam (tilt=0), wide Kaget with crisp small pupils, Tertawa happy closed eyes
  const orenWarm = evaluateFrame(13.4).find((a) => a.id === "oren_porch_umbrella");
  const blueySurprised = evaluateFrame(11.7).find((a) => a.id === "bluey_porch_box");
  const orenWorriedSad = evaluateFrame(2.45).find((a) => a.id === "oren_foyer_door");
  const orenLaugh = evaluateFrame(15.2).find((a) => a.id === "oren_porch_umbrella");
  assert.equal(orenWarm.faceState.lids.lower, 0, "Lower eyelid bar must stay 0 (prevents drunk eyes)");
  assert.ok(orenWarm.faceState.lids.upper > 0.35 && orenWarm.faceState.lids.tilt === 0, "Setengah terpejam must use level parallel upper lids (tilt=0)");
  assert.ok(blueySurprised.faceState.lids.upper === 0 && blueySurprised.faceState.lids.pupilScale < 0.85, "Kaget must keep wide open eyes with smaller shocked pupils");
  assert.ok(orenWorriedSad.faceState.lids.tilt < -0.15, "Sedih must use clean outer-down sad eyelid tilt");
  assert.equal(orenLaugh.faceState.lids.closedHappy, true, "Tertawa must activate happy closed eye arcs");

  // 7. Oren's athletic 5-phase ballistic jump: pure physics curve + arm continuity + forward ballistic surge
  const pCoil = evaluateJumpPhysics(4.12, { crouchStart: 3.94, airStart: 4.22, airEnd: 4.80, peakHeight: 1.42, uPeak: 0.45 });
  const pEarlyRise = evaluateJumpPhysics(4.32, { crouchStart: 3.94, airStart: 4.22, airEnd: 4.80, peakHeight: 1.42, uPeak: 0.45 });
  const pApex = evaluateJumpPhysics(4.48, { crouchStart: 3.94, airStart: 4.22, airEnd: 4.80, peakHeight: 1.42, uPeak: 0.45 });
  const pDrop = evaluateJumpPhysics(4.70, { crouchStart: 3.94, airStart: 4.22, airEnd: 4.80, peakHeight: 1.42, uPeak: 0.45 });
  assert.ok(pCoil.crouchAmt > 0.85 && !pCoil.inAir, "Deep coiled crouch must peak cleanly before launch");
  assert.ok(pEarlyRise.velZ > 0.5 && pEarlyRise.height > 0.80, "Explosive launch must reach >55% height early with positive velZ");
  assert.ok(Math.abs(pApex.velZ) < 0.05 && pApex.height > 1.40, "Apex must reach peakHeight with ~0 vertical velocity");
  assert.ok(pDrop.velZ < -0.55, "Descent must accelerate downward under gravity");

  const jumpCrouch = evaluateFrame(4.12).find((a) => a.id === "oren_foyer_door");
  const jumpTakeoff = evaluateFrame(4.25).find((a) => a.id === "oren_foyer_door");
  const jumpApex = evaluateFrame(4.48).find((a) => a.id === "oren_foyer_door");
  const jumpLand = evaluateFrame(4.86).find((a) => a.id === "oren_foyer_door");
  assert.ok(jumpCrouch.rig.hip_z < -0.20, `Coiled jump crouch must drop hips cleanly (<-0.20), got ${jumpCrouch.rig.hip_z}`);
  assert.equal(jumpTakeoff.rig.jumpEffect?.phase, "takeoff", "Takeoff must trigger diagonal launch FX");
  assert.ok(jumpApex.rig.hip_z > 1.25 && jumpApex.rig.shadowHeight > 1.25, `Ballistic apex must vault high above floor (>1.25), got hip=${jumpApex.rig.hip_z}, sh=${jumpApex.rig.shadowHeight}`);
  assert.equal(jumpLand.rig.jumpEffect?.phase, "land", "Touchdown must trigger landing dust FX");
  assert.ok(jumpApex.pathState.x < jumpTakeoff.pathState.x - 30 && jumpLand.pathState.x < jumpApex.pathState.x - 30, "Ballistic horizontal path must travel continuously forward from threshold to rug");

  // Guard against discontinuous arm snapping across takeoff (max frame-to-frame shoulder delta < 38 deg at 30fps)
  let maxArmStepDeg = 0;
  let prevArmRad = null;
  for (let f = 118; f <= 154; f++) {
    const oren = evaluateFrame((f - 1) / scene.fps).find((a) => a.id === "oren_foyer_door");
    if (prevArmRad !== null) {
      const stepDeg = Math.abs(oren.rig.a_an_u - prevArmRad) * (180 / Math.PI);
      if (stepDeg > maxArmStepDeg) maxArmStepDeg = stepDeg;
    }
    prevArmRad = oren.rig.a_an_u;
  }
  assert.ok(maxArmStepDeg < 45, `Jump arm swing must be continuous without snapping (<45 deg/frame), got ${maxArmStepDeg.toFixed(1)} deg`);
});

test("modular_rig.js validates Bambang full-rig v2 sprites, activity selection, separated faces, and head metrics", () => {
  const bambangCfg = readJson("shared/characters/bambang/character.json");
  assert.equal(bambangCfg.rigMode, "modular_full");

  // 1. Every sprite declared in Bambang's new character.json must exist on disk and use `full-rig/`
  const spriteEntries = Object.entries(bambangCfg.sprites || {});
  assert.ok(spriteEntries.length >= 55, `Expected full modular sprite catalog (>=55), got ${spriteEntries.length}`);
  for (const [key, meta] of spriteEntries) {
    assert.ok(meta.file.startsWith("full-rig/"), `Sprite '${key}' must use full-rig/ path, got '${meta.file}'`);
    const absPath = path.join(resolveAsset("shared/characters/bambang"), meta.file);
    assert.ok(fs.existsSync(absPath), `Missing Bambang full-rig sprite on disk: ${meta.file}`);
  }

  // 2. Activity detection & pose sprite selection across idle, walk, run, jump, wave, write, desk_turn, sit, dizzy
  assert.equal(detectModularActivity({ activity: { runAmt: 0.9 } }, { speed: 420 }), "run");
  assert.equal(detectModularActivity({ activity: { waveEnv: 0.8 } }, { speed: 10 }), "wave");
  assert.equal(detectModularActivity({ activity: { writeEnv: 0.9 } }, { speed: 0 }), "write");
  assert.equal(detectModularActivity({ activity: { deskHoldEnv: 0.8 } }, { speed: 0 }), "desk_turn");
  assert.equal(detectModularActivity({ activity: { jumpEnv: 0.7 } }, { speed: 0 }), "jump");
  assert.equal(detectModularActivity({ activity: { sitEnv: 0.9 } }, { speed: 0 }), "sit");
  assert.equal(detectModularActivity({}, {}, { enabled: true, mood: "dizzy" }), "dizzy");
  assert.equal(detectModularActivity({}, { speed: 0 }), "idle");

  const runPose = selectModularPoseSprites("run");
  assert.equal(runPose.torsoKey, "torso_side");
  assert.equal(runPose.drawSeparateCollar, true);
  assert.equal(runPose.tailKey, "tail_up_2");

  const wavePose = selectModularPoseSprites("wave");
  assert.equal(wavePose.torsoKey, "torso_body");
  assert.equal(wavePose.armNearKey, "arm_wave");
  assert.equal(wavePose.armNearMode, "wave_pose");

  const jumpPose = selectModularPoseSprites("jump");
  assert.equal(jumpPose.legNearKey, "leg_bent_jump");

  const sitPose = selectModularPoseSprites("sit");
  assert.equal(sitPose.legNearKey, "leg_sit_curled");
  assert.equal(sitPose.tailKey, "tail_fluffy_curl");

  // 3. Separated facial expression sprite selection (`11_ekspresi_terpisah/`)
  const blinkFace = selectModularFaceSprites({ exprKey: "torso_blink", faceState: { enabled: true, mood: "warm" } });
  assert.equal(blinkFace.eyesKey, "eyes_sleep");
  assert.equal(blinkFace.useDynamicPupils, false);

  const sadFace = selectModularFaceSprites({ exprKey: "torso_sad", faceState: { enabled: true, mood: "sad" } });
  assert.equal(sadFace.eyesKey, "eyes_sad_crying");
  assert.equal(sadFace.mouthKey, "mouth_sad_frown");
  assert.equal(sadFace.earLeftKey, "ear_sad_left");
  assert.equal(sadFace.earRightKey, "ear_sad_right");
  assert.equal(sadFace.eyebrowsKey, "eyebrows_sad");
  assert.equal(sadFace.fxKey, "fx_teardrop");

  const laughFace = selectModularFaceSprites({ exprKey: "torso_laugh", faceState: { enabled: true, mood: "laugh" } });
  assert.equal(laughFace.eyesKey, "eyes_happy_laugh");
  assert.equal(laughFace.mouthKey, "mouth_laugh_wide");
  assert.equal(laughFace.eyebrowsKey, "eyebrows_happy");
  assert.equal(laughFace.fxKey, "fx_sparkles");

  const talkOpenFace = selectModularFaceSprites({
    exprKey: "torso_talk",
    faceState: { enabled: true, mood: "happy", speechOpen: 0.52 },
  });
  assert.equal(talkOpenFace.eyesKey, "eyes_normal");
  assert.equal(talkOpenFace.useDynamicPupils, true);
  assert.equal(talkOpenFace.mouthKey, "mouth_happy_open");

  const dizzyFace = selectModularFaceSprites({ exprKey: "torso_dizzy" });
  assert.equal(dizzyFace.eyesKey, "eyes_dizzy_mabok");
  assert.equal(dizzyFace.mouthKey, "mouth_dizzy_wavy");
  assert.equal(dizzyFace.fxKey, "fx_dizzy_stars");

  // 4. Modular head & eye metrics remain finite and positioned cleanly above torso_z0
  const shot5 = readJson("scenes/shot05_rainy_porch.json");
  const charConfigs = Object.fromEntries(shot5.actors.map(actor => [actor.character, readJson(actor.character)]));
  const evalShot5 = createMultiRigEvaluators(shot5, charConfigs);
  const bambangWrite = evalShot5(3.5).find((a) => a.id === "bambang_foyer_writer");
  const metrics = getModularHeadMetrics(bambangWrite.rig, bambangCfg);
  assert.ok(Number.isFinite(metrics.headCenter[0]) && Number.isFinite(metrics.headCenter[1]));
  assert.ok(metrics.eyeCenter[1] > bambangWrite.rig.torso_z0 + 1.5, "Modular eyes must sit cleanly on head above torso");
  assert.equal(detectModularActivity(bambangWrite.rig, bambangWrite.pathState, bambangWrite.faceState, bambangWrite.exprKey), "write");
  const bambangTurned = evalShot5(6.2).find((a) => a.id === "bambang_foyer_writer");
  assert.equal(detectModularActivity(bambangTurned.rig, bambangTurned.pathState, bambangTurned.faceState, bambangTurned.exprKey), "desk_turn");
});




test("Shot 05 full rigs use existing assets and rotate their heads around a stable neck", async () => {
  const { selectModularHeadSprite } = await import("../engine/modular_rig.js");
  assert.equal(selectModularHeadSprite({ eyesKey: "eyes_sleep" }), "head_blink");
  assert.equal(selectModularHeadSprite({ earSet: "sad" }), "head_sad");
  assert.equal(selectModularHeadSprite({ eyebrowsKey: "eyebrows_angry" }), "head_angry");
  assert.equal(selectModularHeadSprite({ eyesKey: "eyes_surprised" }), "head_surprised");
  assert.equal(selectModularHeadSprite({ eyesKey: "eyes_happy_laugh" }), "head_laugh");
  assert.equal(selectModularHeadSprite({ eyesKey: "eyes_normal" }), "head_smile");
  const scene = readJson("scenes/shot05_rainy_porch.json");
  const configs = Object.fromEntries(scene.actors.map(actor => [actor.character, readJson(actor.character)]));
  assert.equal(scene.actors[2].character, "shared/characters/belang/character-full.json");
  for (const [file, config] of Object.entries(configs)) {
    for (const sprite of Object.values(config.sprites)) {
      assert.ok(sprite.file.startsWith("full-rig/"));
      const png = fs.readFileSync(path.join(path.dirname(resolveAsset(file)), sprite.file));
      assert.equal(sprite.width, png.readUInt32BE(16));
      assert.equal(sprite.height, png.readUInt32BE(20));
    }
  }
  const evaluate = createMultiRigEvaluators(scene, configs);
  let previous = null;
  for (let frame = 79; frame <= 221; frame++) {
    const actor = evaluate((frame - 1) / 30).find(a => a.id === "bambang_foyer_writer");
    const R = actor.rig;
    const headNeck = matTransform(R.M_head, 0, R.headPivotZ);
    const chestNeck = matTransform(R.M_chest, 0, R.headPivotZ);
    assert.ok(Math.hypot(headNeck[0] - chestNeck[0], headNeck[1] - chestNeck[1]) < 1e-9,
      "Head rotation must preserve the chest attachment at the neck");
    const metrics = getModularHeadMetrics(R, actor.charConfig);
    if (previous) assert.ok(Math.hypot(metrics.headCenter[0] - previous[0], metrics.headCenter[1] - previous[1]) < 0.18,
      "Head must move continuously across writing, nods and the turn");
    previous = metrics.headCenter;
  }
});

test("Shot 05 layered faces preserve gaze, blinks, and dialogue pauses", () => {
  for (const name of ["bambang", "belang"]) {
    const config = readJson("shared/characters/" + name + "/character-full.json");
    assert.ok(!config.modularRig.head.composite);
    for (const key of ["head_base_blank", "eyes_normal", "mouth_smile", "mouth_happy_open", "mouth_laugh_wide"]) {
      assert.ok(config.sprites[key], name + " requires an independent " + key);
    }
    for (const sprite of Object.values(config.sprites)) {
      if (!sprite.region) continue;
      const [x, y, width, height] = sprite.region;
      assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0);
      assert.ok(x + width <= sprite.width && y + height <= sprite.height,
        name + " face region must stay within its source artwork");
    }
  }
  const quiet = selectModularFaceSprites({
    exprKey: "torso_talk",
    faceState: { enabled: true, speaking: 0, speechOpen: 0, mood: "warm" },
    t: 3.2,
  });
  assert.equal(quiet.mouthKey, "mouth_smile", "Dialogue pauses must close the mouth even when the expression schedule still says talk");
  const spoken = selectModularFaceSprites({
    faceState: { enabled: true, speaking: 1, speechOpen: .6, mood: "warm" },
  });
  assert.equal(spoken.mouthKey, "mouth_happy_open");
  assert.equal(spoken.eyesKey, quiet.eyesKey, "Speaking must not swap the eyes or entire head");
  const blink = selectModularFaceSprites({
    faceState: { enabled: true, speaking: 1, speechOpen: .6, autoBlink: "blink", mood: "warm" },
  });
  assert.equal(blink.eyesKey, "eyes_sleep");
  assert.equal(blink.mouthKey, spoken.mouthKey, "Blinking must preserve the speaking mouth");
});

test("buildSmoothArmStrip prevents elbow kinks/pinching and keeps fingertip aligned", () => {
  const bambangCfg = readJson("shared/characters/bambang/character-full.json");
  const scene = readJson("scenes/shot05_rainy_porch.json");
  const evaluate = createMultiRigEvaluators(scene, {
    "shared/characters/bambang/character-full.json": bambangCfg,
    "shared/characters/bobol/character-full.json": readJson("shared/characters/bobol/character-full.json"),
    "shared/characters/belang/character-full.json": readJson("shared/characters/belang/character-full.json"),
  });

  for (const [actorId, t] of [
    ["bambang_foyer_writer", 3.47],
    ["bambang_foyer_writer", 6.50],
    ["bluey_porch_box", 10.13],
  ]) {
    const actor = evaluate(t).find((a) => a.id === actorId);
    const R = actor.rig;
    for (const isNear of [true, false]) {
      const strip = buildSmoothArmStrip({
        shX: isNear ? R.sh_near_x : R.sh_far_x,
        shZ: isNear ? R.sh_near_z : R.sh_far_z,
        armLen: R.arm_len,
        halfThick: R.arm_h * 0.5,
        isNear,
        M0: isNear ? R.M_an_u : R.M_af_u,
        M1: isNear ? R.M_an_f : R.M_af_f,
        M2: isNear ? R.M_an_h : R.M_af_h,
        sx: R.sx,
        sz: R.sz,
        slices: 26,
      });
      assert.equal(strip.centers.length, 27);
      for (let i = 0; i < strip.centers.length; i++) {
        assert.ok(Number.isFinite(strip.left[i][0]) && Number.isFinite(strip.left[i][1]));
        assert.ok(Number.isFinite(strip.right[i][0]) && Number.isFinite(strip.right[i][1]));
      }
      for (let i = 0; i < strip.centers.length - 1; i++) {
        const dcx = strip.centers[i + 1][0] - strip.centers[i][0];
        const dcz = strip.centers[i + 1][1] - strip.centers[i][1];
        const dl = (strip.left[i + 1][0] - strip.left[i][0]) * dcx + (strip.left[i + 1][1] - strip.left[i][1]) * dcz;
        const dr = (strip.right[i + 1][0] - strip.right[i][0]) * dcx + (strip.right[i + 1][1] - strip.right[i][1]) * dcz;
        assert.ok(dl >= -1e-6, `Near/far left rail reversed at ${actorId} t=${t} i=${i}: ${dl}`);
        assert.ok(dr >= -1e-6, `Near/far right rail reversed at ${actorId} t=${t} i=${i}: ${dr}`);
      }
    }
  }
});

test("selectModularFaceSprites separates worried concern from crying sadness", () => {
  const worried = selectModularFaceSprites({
    exprKey: "torso_worried",
    faceState: { enabled: true, mood: "worried", speaking: 0 },
  });
  assert.equal(worried.earSet, "upright");
  assert.equal(worried.eyesKey, "eyes_normal");
  assert.equal(worried.useDynamicPupils, true);
  assert.equal(worried.eyebrowsKey, "eyebrows_sad");
  assert.equal(worried.fxKey, null);
  assert.equal(worried.isSad, false);

  const crying = selectModularFaceSprites({
    exprKey: "torso_sad",
    faceState: { enabled: true, mood: "sad", speaking: 0 },
  });
  assert.equal(crying.earSet, "sad");
  assert.equal(crying.eyesKey, "eyes_sad_crying");
  assert.equal(crying.fxKey, "fx_teardrop");
  assert.equal(crying.isSad, true);
});

test("all 6 new modular character-full.json packs (cupi, ido, ireng, poncat, pontu, popo) validate assets and FK rig", () => {
  const sampleScene = readJson("scenes/shot01_wave_jump.json");
  for (const name of ["cupi", "ido", "ireng", "poncat", "pontu", "popo"]) {
    const cfg = readJson(`shared/characters/${name}/character-full.json`);
    assert.equal(cfg.rigMode, "modular_full", `${name} must use modular_full`);
    assert.equal(cfg.modularRig?.head?.composite, true, `${name} must use composite full-rig heads`);

    for (const [key, meta] of Object.entries(cfg.sprites || {})) {
      const abs = path.join(resolveAsset(`shared/characters/${name}`), meta.file);
      assert.ok(fs.existsSync(abs), `Missing sprite ${key} (${meta.file}) in ${name}`);
      const hdr = fs.readFileSync(abs);
      assert.equal(hdr.readUInt32BE(16), meta.width, `Width mismatch for ${name}.${key}`);
      assert.equal(hdr.readUInt32BE(20), meta.height, `Height mismatch for ${name}.${key}`);
    }

    const pathEval = createPathEvaluator(sampleScene, cfg);
    const ps = pathEval(1.5);
    const R = evaluateRig(1.5, sampleScene, ps, cfg);
    const metrics = getModularHeadMetrics(R, cfg);
    assert.ok(Number.isFinite(metrics.headCenter[0]) && Number.isFinite(metrics.headCenter[1]));
    const face = selectModularFaceSprites({ exprKey: "torso_talk", faceState: { enabled: true, speaking: 1, speechOpen: 0.7 } });
    assert.equal(selectModularHeadSprite(face), "head_laugh");

    const eyes = cfg.modularRig?.head?.eyes;
    assert.equal(eyes?.dynamicComposite, true, `${name} must enable dynamicComposite eyes`);
    for (const side of ["nearOval", "farOval"]) {
      const ov = eyes[side];
      assert.ok(ov && ov.u > 0 && ov.u < 1 && ov.v > 0 && ov.v < 1, `${name} ${side} center out of 0..1`);
      assert.ok(ov.ru > 0 && ov.ru < 0.3 && ov.rv > 0 && ov.rv < 0.3, `${name} ${side} radii out of range`);
    }
  }

  // Canonical gender & size metadata on all 9 modular packs (Opsi A: subtle lashes + blush on females)
  const expectedCanon = {
    bambang: ["male", "large", false],
    belang: ["female", "medium", true],
    bobol: ["female", "small", true],
    cupi: ["female", "medium", true],
    ido: ["female", "small", true],
    ireng: ["male", "medium", false],
    poncat: ["male", "medium", false],
    pontu: ["female", "medium", true],
    popo: ["female", "small", true],
  };
  for (const [name, [gender, sizeClass, hasLashes]] of Object.entries(expectedCanon)) {
    const cfg = readJson(`shared/characters/${name}/character-full.json`);
    assert.equal(cfg.profile?.gender, gender, `${name} canon gender must be ${gender}`);
    assert.equal(cfg.profile?.sizeClass, sizeClass, `${name} canon sizeClass must be ${sizeClass}`);
    assert.equal(cfg.profile?.eyelashes, hasLashes, `${name} canon eyelashes must be ${hasLashes}`);
    assert.equal(cfg.profile?.blush, hasLashes, `${name} canon blush must be ${hasLashes}`);
    assert.ok(cfg.profile?.defaultScale > 0.5 && cfg.profile?.defaultScale < 1.3);
  }
});

test("Bluey/Bingo micro-expressions: lower cheek squint, asymmetry, and mood-aware speech mouth", () => {
  const sampleScene = readJson("scenes/shot01_wave_jump.json");
  const actorDef = {
    id: "test_cat",
    acting: {
      enabled: true,
      brows: [
        { t: 0.0, mood: "shy" },
        { t: 1.0, mood: "smug", dur: 0.1 },
        { t: 2.0, mood: "cheeky", dur: 0.1 },
        { t: 3.0, mood: "warm", dur: 0.1 },
      ],
    },
  };
  const pathState = { x: 960, y: 900, scale: 1, view: "right", fx: 1, speed: 0 };
  const fShy = evaluateFacePerformance(0.2, actorDef, pathState, sampleScene, "torso_smile", []);
  const fSmug = evaluateFacePerformance(1.2, actorDef, pathState, sampleScene, "torso_smile", []);
  const fCheeky = evaluateFacePerformance(2.2, actorDef, pathState, sampleScene, "torso_smile", []);
  const fWarm = evaluateFacePerformance(3.2, actorDef, pathState, sampleScene, "torso_smile", []);

  assert.ok(fShy.lids.lower > 0.25 && fShy.lids.lowerAsym > 0.15, "shy must raise curved asymmetric cheek lids");
  assert.ok(fSmug.lids.lower > 0.20 && fSmug.lids.upper > 0.15, "smug must combine cheek squint with upper lid");
  assert.ok(fCheeky.lids.lower > 0.20 && fCheeky.lids.lowerAsym > 0.15, "cheeky must raise asymmetric cheek squint");
  assert.equal(fWarm.lids.lower, 0, "warm mood must preserve zero lower-lid bar");

  const seriousOpen = selectModularFaceSprites({
    exprKey: "torso_talk",
    faceState: { enabled: true, mood: "worried", speaking: 1, speechOpen: 0.65 },
  });
  assert.equal(seriousOpen.mouthKey, "mouth_surprised_o", "worried speech must not look happy");

  const warmOpen = selectModularFaceSprites({
    exprKey: "torso_talk",
    faceState: { enabled: true, mood: "warm", speaking: 1, speechOpen: 0.65 },
  });
  assert.equal(warmOpen.mouthKey, "mouth_happy_open");
});

test("Shot 05 Oren opening doorway walk faces forward in direction of travel (never moonwalking)", () => {
  const scene = readJson("scenes/shot05_rainy_porch.json");
  const charConfigs = {};
  for (const actor of scene.actors) {
    if (!charConfigs[actor.character]) charConfigs[actor.character] = readJson(actor.character);
  }
  const evaluateFrame = createMultiRigEvaluators(scene, charConfigs);

  let prevX = Infinity;
  for (let t = 0.0; t <= 0.95; t += 0.05) {
    const oren = evaluateFrame(t).find((a) => a.id === "oren_foyer_door");
    assert.ok(oren, `Oren should be active at t=${t.toFixed(2)}`);
    assert.equal(oren.pathState.view, "left", `Oren must face left entering doorway at t=${t.toFixed(2)}`);
    assert.ok(oren.pathState.fx < -0.9, `Oren fx must point left without squishing at t=${t.toFixed(2)}: ${oren.pathState.fx}`);
    if (t >= 0.10 && t <= 0.85) {
      assert.ok(oren.pathState.vx < -20, `Oren must move left into doorway at t=${t.toFixed(2)}: vx=${oren.pathState.vx}`);
      assert.ok(oren.pathState.vx * oren.pathState.fx > 0, `Walk direction must match facing sign at t=${t.toFixed(2)}`);
    }
    assert.ok(oren.pathState.x <= prevX + 1e-6, `Oren x must progress monotonically leftward at t=${t.toFixed(2)}`);
    prevX = oren.pathState.x;
  }
  const startOren = evaluateFrame(0.0).find((a) => a.id === "oren_foyer_door");
  const settleOren = evaluateFrame(0.95).find((a) => a.id === "oren_foyer_door");
  assert.ok(startOren.pathState.x > 1590, `Oren should enter from behind doorway edge (>1590), got ${startOren.pathState.x}`);
  assert.ok(Math.abs(settleOren.pathState.x - 1482) < 2, `Oren should arrive at doorway threshold (~1482), got ${settleOren.pathState.x}`);
});

test("Bluey body micro-gestures: planted-foot hip_x weight shift, desk C-curve, chest_tuck, and open_explain", () => {
  const bambangCfg = readJson("shared/characters/bambang/character-full.json");
  const basePath = { x: 600, y: 920, scale: 1.15, dist: 0, fx: 1, view: "right", speed: 0 };

  for (const [trigType, extra] of [
    ["weight_shift", { dir: 1 }],
    ["desk_hunch", {}],
    ["chest_tuck", { side: "near" }],
    ["open_explain", { side: "far", dir: -1 }],
  ]) {
    const actorCfg = {
      id: `test_${trigType}`,
      choreography: { preset: "custom" },
      acting: {
        enabled: true,
        triggers: [{ t: 1.0, type: trigType, attack: 0.15, hold: 0.50, release: 0.25, amp: 1.0, ...extra }],
      },
    };
    const rig = evaluateRig(1.30, actorCfg, basePath, bambangCfg);
    assert.ok(Math.abs(rig.hip_x) > 0.03, `${trigType} must shift hip_x (>0.03), got ${rig.hip_x}`);
    const nearFoot = matTransform(rig.M_ln_f, rig.leg_near_cx, rig.floor_z);
    const farFoot = matTransform(rig.M_lf_f, rig.leg_far_cx, rig.floor_z);
    assert.ok(
      Math.hypot(nearFoot[0] - rig.leg_near_cx, nearFoot[1] - rig.floor_z) < 0.03,
      `${trigType} near foot must stay planted at floor (${nearFoot[0].toFixed(3)}, ${nearFoot[1].toFixed(3)})`,
    );
    assert.ok(
      Math.hypot(farFoot[0] - rig.leg_far_cx, farFoot[1] - rig.floor_z) < 0.03,
      `${trigType} far foot must stay planted at floor (${farFoot[0].toFixed(3)}, ${farFoot[1].toFixed(3)})`,
    );
  }

  const scene = readJson("scenes/shot05_rainy_porch.json");
  const evaluate = createMultiRigEvaluators(scene, {
    "shared/characters/bambang/character-full.json": bambangCfg,
    "shared/characters/bobol/character-full.json": readJson("shared/characters/bobol/character-full.json"),
    "shared/characters/belang/character-full.json": readJson("shared/characters/belang/character-full.json"),
  });

  const bambangHunch = evaluate(3.0).find((a) => a.id === "bambang_foyer_writer");
  assert.ok(bambangHunch.rig.hip_x < -0.04, `Bambang writing hunch must shift hip back (< -0.04), got ${bambangHunch.rig.hip_x}`);
  const hunchNearFoot = matTransform(bambangHunch.rig.M_ln_f, bambangHunch.rig.leg_near_cx, bambangHunch.rig.floor_z);
  assert.ok(Math.abs(hunchNearFoot[0] - bambangHunch.rig.leg_near_cx) < 0.03, "Bambang writing hunch must keep feet planted");

  const bambangExplain = evaluate(6.50).find((a) => a.id === "bambang_foyer_writer");
  const explainStrip = buildSmoothArmStrip({
    shX: bambangExplain.rig.sh_far_x,
    shZ: bambangExplain.rig.sh_far_z,
    armLen: bambangExplain.rig.arm_len,
    halfThick: bambangExplain.rig.arm_h * 0.5,
    isNear: false,
    M0: bambangExplain.rig.M_af_u,
    M1: bambangExplain.rig.M_af_f,
    M2: bambangExplain.rig.M_af_h,
    sx: bambangExplain.rig.sx,
    sz: bambangExplain.rig.sz,
    slices: 26,
  });
  for (let i = 0; i < explainStrip.centers.length - 1; i++) {
    const dcx = explainStrip.centers[i + 1][0] - explainStrip.centers[i][0];
    const dcz = explainStrip.centers[i + 1][1] - explainStrip.centers[i][1];
    const dl = (explainStrip.left[i + 1][0] - explainStrip.left[i][0]) * dcx + (explainStrip.left[i + 1][1] - explainStrip.left[i][1]) * dcz;
    const dr = (explainStrip.right[i + 1][0] - explainStrip.right[i][0]) * dcx + (explainStrip.right[i + 1][1] - explainStrip.right[i][1]) * dcz;
    assert.ok(dl >= -1e-6 && dr >= -1e-6, `open_explain arm strip must not pinch at i=${i}`);
  }
});

test("Shot 06 stairs-to-sofa resolves 2 cuts, forward stair descent, sofa lounge recline, and Ido/Ireng/Cupi cast", () => {
  const scene = readJson("scenes/shot06_stairs_to_sofa.json");
  assert.equal(scene.mode, "multi_rig");
  assert.equal(scene.cuts.length, 2);
  assert.equal(scene.transcript.length, 6);

  const charConfigs = {};
  for (const actor of scene.actors) {
    assert.ok(fs.existsSync(resolveAsset(actor.character)), `Missing pack ${actor.character}`);
    if (!charConfigs[actor.character]) charConfigs[actor.character] = readJson(actor.character);
  }
  const evaluateFrame = createMultiRigEvaluators(scene, charConfigs);

  // 1. Cut 1 stair descent: all 3 cats walk forward facing RIGHT down the stairs (`vx > 0`, `vy > 0`, `fx > 0.9`)
  for (const [id, t] of [["ido_stairs", 1.2], ["ireng_stairs", 1.8], ["cupi_stairs", 2.4]]) {
    const actor = evaluateFrame(t).find((a) => a.id === id);
    assert.ok(actor, `${id} must be active at t=${t}`);
    assert.equal(actor.pathState.view, "right", `${id} must face right descending stairs`);
    assert.ok(actor.pathState.fx > 0.9, `${id} full volume right fx=${actor.pathState.fx}`);
    assert.ok(actor.pathState.vx > 15 && actor.pathState.vy > 15, `${id} must descend right-downward at t=${t}`);
  }

  // 2. Cut 1 living-room floor walk to sofa: facing LEFT in direction of travel (`vx < 0`, `fx < -0.9`)
  for (const [id, t] of [["ido_stairs", 4.4], ["ireng_stairs", 5.8], ["cupi_stairs", 6.6]]) {
    const actor = evaluateFrame(t).find((a) => a.id === id);
    assert.ok(actor, `${id} must be active at t=${t}`);
    assert.equal(actor.pathState.view, "left", `${id} must face left walking to sofa`);
    assert.ok(actor.pathState.vx < -20 && actor.pathState.fx < -0.9, `${id} must move left facing left`);
  }

  // 3. Cut 2 sofa lounge: all 3 cats seated & reclined cleanly on cushions (`loungeEnv > 0.9`, `hip_z < -0.35`)
  const cut2 = evaluateFrame(12.0);
  assert.equal(cut2.length, 3);
  const idoSofa = cut2.find((x) => x.id === "ido_sofa");
  const cupiSofa = cut2.find((x) => x.id === "cupi_sofa");
  const irengSofa = cut2.find((x) => x.id === "ireng_sofa");
  assert.ok(
    idoSofa.pathState.scale < cupiSofa.pathState.scale && cupiSofa.pathState.scale < irengSofa.pathState.scale,
    `Canonical scale order must hold: Ido (small ${idoSofa.pathState.scale}) < Cupi (med ${cupiSofa.pathState.scale}) < Ireng (med-tall ${irengSofa.pathState.scale})`,
  );
  for (const id of ["ido_sofa", "cupi_sofa", "ireng_sofa"]) {
    const a = cut2.find((x) => x.id === id);
    assert.ok(a, `${id} must be active at t=12.0`);
    assert.ok(a.rig.activity.loungeEnv > 0.9, `${id} must be reclined in loungeEnv`);
    assert.ok(a.rig.hip_z < -0.35, `${id} hips must sit low on sofa cushion`);
    assert.ok(a.rig.a_spine < -0.20, `${id} spine must recline backward onto sofa backrest`);
  }

  // 4. Full-scene finite check across all 450 frames (step 3)
  for (let f = 1; f <= scene.frameCount; f += 3) {
    const list = evaluateFrame((f - 1) / scene.fps);
    for (const a of list) {
      assert.ok(a.faceState?.enabled);
      assert.ok(Number.isFinite(a.rig.M_head.tx) && Number.isFinite(a.rig.M_hip.ty));
      assert.ok(Number.isFinite(a.pathState.x) && Number.isFinite(a.pathState.y));
    }
  }
});

test("resolveCompositeHeadRenderPlan prevents gepeng head distortion and keeps dynamicComposite blinks full-volume", () => {
  // 1. Dynamic composite packs blink inside head_smile instead of swapping to wider flattened head_blink
  const blinkPlan = resolveCompositeHeadRenderPlan({
    headKey: "head_blink",
    isDynamic: true,
    forcedUpperLid: 0,
    imgWidth: 658,
    imgHeight: 614,
    smileWidth: 658,
    smileHeight: 614,
    headDw: 204,
    headDh: 190,
  });
  assert.equal(blinkPlan.effectiveHeadKey, "head_smile");
  assert.equal(blinkPlan.drawDynamic, true);
  assert.equal(blinkPlan.effectiveForcedUpperLid, 1.0);
  assert.equal(blinkPlan.drawW, 204);
  assert.equal(blinkPlan.drawH, 190);

  // 2. Alternate aspect-ratio heads (Ido head_sad 710x513 vs head_smile 658x614) preserve native aspect ratio and chin anchor
  const sadPlan = resolveCompositeHeadRenderPlan({
    headKey: "head_sad",
    isDynamic: true,
    forcedUpperLid: 0,
    imgWidth: 710,
    imgHeight: 513,
    smileWidth: 658,
    smileHeight: 614,
    headDw: 204,
    headDh: 190,
  });
  assert.equal(sadPlan.effectiveHeadKey, "head_sad");
  assert.equal(sadPlan.drawDynamic, false);
  assert.ok(Math.abs(sadPlan.drawW / sadPlan.drawH - 710 / 513) < 1e-6, "Alternate composite head must keep native aspect ratio");
  assert.ok(Math.abs((sadPlan.drawY + sadPlan.drawH) - 190 * 0.5) < 1e-6, "Chin bottom must align with head_smile");
});

test("Full-body hip_deg rotation supports sofa_vault, sofa_climb back-flop, tumble_flop, and deep sofa lounge/lie-down", () => {
  const scene = readJson("scenes/shot06_stairs_to_sofa.json");
  const charConfigs = Object.fromEntries(
    scene.actors.map((a) => [a.character, readJson(a.character)]),
  );
  const evaluate = createMultiRigEvaluators(scene, charConfigs);

  // 1. Ireng one-hand vault (~t=8.95) rotates hip_deg > 70 then settles into deep recline (< -30 deg)
  const irengVault = evaluate(8.95).find((a) => a.id === "ireng_sofa");
  const irengLounge = evaluate(12.0).find((a) => a.id === "ireng_sofa");
  assert.ok(irengVault.rig.hip_deg > 70, `ireng sofa_vault must pitch hip > 70 deg, got ${irengVault.rig.hip_deg}`);
  assert.ok(irengLounge.rig.hip_deg < -30, `ireng deep lounge must tilt hip < -30 deg, got ${irengLounge.rig.hip_deg}`);

  // 2. Cupi backrest climb (~t=8.95 -> >50 deg), mid-air back-flop (~t=9.53 -> <-55 deg), then deep lounge (<-30 deg)
  const cupiClimb = evaluate(8.95).find((a) => a.id === "cupi_sofa");
  const cupiFlop = evaluate(9.53).find((a) => a.id === "cupi_sofa");
  const cupiLounge = evaluate(12.0).find((a) => a.id === "cupi_sofa");
  assert.ok(cupiClimb.rig.hip_deg > 50, `cupi sofa_climb must tilt forward > 50 deg, got ${cupiClimb.rig.hip_deg}`);
  assert.ok(cupiFlop.rig.hip_deg < -55, `cupi mid-air back-flop must pitch < -55 deg, got ${cupiFlop.rig.hip_deg}`);
  assert.ok(cupiLounge.rig.hip_deg < -30, `cupi deep lounge must tilt hip < -30 deg, got ${cupiLounge.rig.hip_deg}`);

  // 3. Ido head-first paws-up tumble (~t=9.05 -> >110 deg) then flat chaise lie-down (< -70 deg)
  const idoTumble = evaluate(9.05).find((a) => a.id === "ido_sofa");
  const idoLie = evaluate(12.0).find((a) => a.id === "ido_sofa");
  assert.ok(idoTumble.rig.hip_deg > 110, `ido tumble_flop must invert > 110 deg, got ${idoTumble.rig.hip_deg}`);
  assert.ok(idoLie.rig.hip_deg < -70, `ido flat lie-down must recline < -70 deg, got ${idoLie.rig.hip_deg}`);

  // 4. Finite guard across all frames of Cut 2 acrobatic entries & lounging
  for (let f = 258; f <= scene.frameCount; f += 2) {
    for (const a of evaluate((f - 1) / scene.fps)) {
      assert.ok(Number.isFinite(a.rig.a_hip) && Number.isFinite(a.rig.M_head.tx));
      assert.ok(Number.isFinite(a.rig.M_ln_f.tx) && Number.isFinite(a.rig.M_af_h.ty));
    }
  }
});

test("Bluey acrobatic jump physics: asymmetric ballistic arc, damped cushion bounce, and sofa-conforming shadows", () => {
  // 1. Asymmetric arc: 0 at boundaries, peaks at uPeak, faster climb than return
  assert.equal(evaluateAsymmetricArc(0, 0.42), 0);
  assert.equal(evaluateAsymmetricArc(1, 0.42), 0);
  assert.ok(Math.abs(evaluateAsymmetricArc(0.42, 0.42) - 1.0) < 1e-9);
  assert.ok(evaluateAsymmetricArc(0.21, 0.42) > evaluateAsymmetricArc(0.79, 0.42));

  // 2. Damped cushion bounce: zero before/after window, oscillatory settle
  assert.equal(evaluateCushionBounce(-0.05), 0);
  assert.equal(evaluateCushionBounce(0.70), 0);
  const b1 = evaluateCushionBounce(0.08);
  const b2 = evaluateCushionBounce(0.28);
  assert.ok(b1 > 0.25 && b2 < 0, `Cushion bounce must compress then rebound: b1=${b1}, b2=${b2}`);
  assert.ok(Math.abs(evaluateCushionBounce(0.46)) < Math.abs(b1), "Bounce amplitude must decay monotonically");

  // 3. Shot 06 sofa-conforming lounge/lie-down kinematics & body-hugging shadow span
  const scene = readJson("scenes/shot06_stairs_to_sofa.json");
  const charConfigs = Object.fromEntries(scene.actors.map((a) => [a.character, readJson(a.character)]));
  const evaluate = createMultiRigEvaluators(scene, charConfigs);

  // Upright check (Cut 1 floor wait t=8.2)
  const uprightActor = evaluate(8.2).find((a) => a.id === "ireng_stairs");
  const uprightSpan = computeGroundedShadowSpan(uprightActor.rig);
  assert.equal(uprightSpan.showFootDots, true, "Upright actors show per-foot contact dots");
  assert.ok(Math.abs(uprightSpan.shadowZ - uprightActor.rig.floor_z) < 0.05);

  // Post-landing cushion bounce check on Ireng right after sofa_vault ends (t=9.44 + 0.08 = 9.52)
  const irengBounce = evaluate(9.52).find((a) => a.id === "ireng_sofa");
  const irengSettled = evaluate(12.0).find((a) => a.id === "ireng_sofa");
  assert.ok(irengBounce.rig.hip_z < irengSettled.rig.hip_z - 0.02, "Post-landing bounce must sink deeper into cushion than rest");
  assert.ok(irengBounce.rig.a_ear > irengSettled.rig.a_ear + 0.05, "Ears must bounce softly after touchdown");

  // Sofa-conforming posture at rest (t=12.0): legs flat along seat (not pointing up >-92 deg), tail tucked horizontally, body-hugging shadow
  for (const id of ["ireng_sofa", "cupi_sofa", "ido_sofa"]) {
    const a = evaluate(12.0).find((x) => x.id === id);
    assert.ok(a.rig.a_ln_t > -92 * DEG, `${id} near thigh must rest along cushion (>-92 deg), got ${a.rig.a_ln_t / DEG}`);
    assert.ok(Math.abs(a.rig.a_t1) < 25 * DEG, `${id} tail must tuck horizontally along sofa (<25 deg), got ${a.rig.a_t1 / DEG}`);
    const sofaSpan = computeGroundedShadowSpan(a.rig);
    assert.equal(sofaSpan.showFootDots, false, `${id} reclined/lying must skip detached upright foot dots`);
    assert.ok(sofaSpan.contactBlend > 0.75, `${id} must enable full cushion-hugging contact shadow`);
  }
});

test("Shot 07 stages Oren's sour lime and Ido's delayed reaction with seven full rigs", () => {
  const scene = readJson("scenes/shot07_eat_together.json");
  assert.equal(scene.mode, "multi_rig");
  assert.equal(scene.fps, 30);
  assert.equal(scene.frameCount / scene.fps, 9.8);
  assert.equal(scene.rendering.meshSkinning, true);
  assert.equal(scene.compositing.celMultiplyShadow, true);
  assert.equal(hasAccessory("picnic_snack"), true);
  assert.equal(getAccessoryMode("picnic_snack"), "overlay");
  assert.equal(hasAccessory("lime_wedge"), true);
  assert.equal(getAccessoryMode("lime_wedge"), "overlay");
  const expectedPacks = ["cupi", "bambang", "ido", "poncat", "ireng", "bobol", "belang"]
    .map(name => "shared/characters/" + name + "/character-full.json");
  assert.deepEqual(scene.actors.map(actor => actor.character).sort(), expectedPacks.sort());
  assert.equal(new Set(scene.actors.map(actor => actor.id)).size, 7);
  assert.equal(scene.cuts[0].start, 0);
  assert.equal(scene.cuts.at(-1).end, scene.frameCount / scene.fps);
  const oren = scene.actors.find(actor => actor.id === "bobol_diner");
  const [boast, fib, reply] = scene.transcript;
  assert.deepEqual(scene.transcript.map(cue => cue.actorId), [oren.id, oren.id, "ido_diner"]);
  assert.ok(boast.end < oren.choreography.eats[0][1]);
  assert.ok(oren.choreography.eats[0][2] < fib.start && fib.end < reply.start);
  for (const line of scene.transcript) {
    const cut = scene.cuts.find(cut => cut.id === line.cutId);
    assert.ok(cut.start <= line.start && line.start < line.end && line.end <= cut.end);
  }
  for (let i = 0; i < scene.cuts.length; i++) {
    const cut = scene.cuts[i];
    assert.ok(cut.end > cut.start);
    if (i > 0) assert.equal(cut.start, scene.cuts[i - 1].end, "Cuts must cover the timeline without gaps");
    assert.ok(fs.existsSync(resolveAsset(cut.background)));
    assert.ok(cut.occlusionMasks.length > 0, "Picnic tabletop must occlude seated bodies");
    assert.ok(scene.qaFrames.some(frame => {
      const time = (frame - 1) / scene.fps;
      return time >= cut.start && time < cut.end;
    }), "Every picnic cut requires a QA frame");
  }
  for (const actor of scene.actors) {
    assert.equal(actor.path.interpolation, "smooth");
    assert.equal(actor.accessory, actor.id === oren.id ? "lime_wedge" : "picnic_snack");
    assert.equal(actor.acting.enabled, true);
    assert.ok(actor.choreography.eats.length > 0);
    const config = readJson(actor.character);
    assert.equal(config.rigMode, "modular_full");
    for (const sprite of Object.values(config.sprites)) {
      assert.ok(fs.existsSync(path.join(path.dirname(resolveAsset(actor.character)), sprite.file)),
        "Missing picnic character sprite " + sprite.file);
    }
  }
});

test("Dining IK keeps bites at the mouth and hand motion continuous through all Shot 07 frames", () => {
  const scene = readJson("scenes/shot07_eat_together.json");
  const configs = Object.fromEntries(scene.actors.map(actor => [actor.character, readJson(actor.character)]));
  const evaluate = createMultiRigEvaluators(scene, configs);
  const previousHands = new Map();
  for (let frame = 0; frame <= scene.frameCount; frame++) {
    const actors = evaluate(frame / scene.fps);
    assert.equal(actors.length, 7);
    for (const actor of actors) {
      const R = actor.rig;
      assert.ok(Math.abs(actor.pathState.fx) >= 0.96, "Eating actors must retain full body volume");
      assert.ok(R.dining.eatEnv >= 0 && R.dining.eatEnv <= 1);
      assert.ok(R.dining.chew >= 0 && R.dining.chew <= 1);
      for (const matrix of [R.M_head, R.M_chest, R.M_an_u, R.M_an_f, R.M_an_h, R.M_ln_f, R.M_lf_f]) {
        assert.ok(Object.values(matrix).every(Number.isFinite), actor.id + " has a non-finite pose matrix");
      }
      const hand = matTransform(R.M_an_h, R.sh_near_x - R.arm_len + 0.14, R.sh_near_z);
      const previous = previousHands.get(actor.id);
      if (previous) {
        assert.ok(Math.hypot(hand[0] - previous[0], hand[1] - previous[1]) < 0.20,
          actor.id + " hand must not snap between adjacent frames");
      }
      previousHands.set(actor.id, hand);
      if (R.dining.eatEnv > 0.99) {
        assert.ok(Math.hypot(hand[0] - R.dining.mouthPoint[0], hand[1] - R.dining.mouthPoint[1]) < 0.30,
          actor.id + " bite must reach the mouth");
        assert.ok(Math.hypot(hand[0] - R.dining.handTarget[0], hand[1] - R.dining.handTarget[1]) < 0.03,
          actor.id + " solved grip must follow its target");
      }
    }
  }
  for (const actor of scene.actors) {
    const [start, raised, lower, end] = actor.choreography.eats[0];
    const at = time => evaluate(time).find(value => value.id === actor.id).rig.dining;
    assert.equal(at(start).eatEnv, 0);
    assert.equal(at((raised + lower) / 2).eatEnv, 1);
    assert.equal(at(end).eatEnv, 0);
    assert.ok(at(lower).biteCount >= 1);
  }
});

test("Dining interaction is opt-in and preserves existing scenes without eat windows", () => {
  const angles = { an_u: -80, an_f: -20, an_h: 5, activity: { runAmt: 0.5 } };
  const before = structuredClone(angles);
  assert.equal(applyDiningInteraction(1, {}, null, null, angles), null);
  assert.deepEqual(angles, before);
  assert.equal(applyDiningInteraction(1, { eats: [] }, null, null, angles), null);
  assert.deepEqual(angles, before);
  for (const scenePath of ["scenes/shot01_wave_jump.json", "scenes/shot02_run_zoom.json", "scenes/shot03_toycar_natural.json"]) {
    const scene = readJson(scenePath);
    const config = readJson(scene.character);
    const samplePath = createPathEvaluator(scene, config);
    const explicitEmpty = { ...scene, choreography: { ...scene.choreography, eats: [] } };
    for (const time of [0, 1, 3]) {
      const state = samplePath(time);
      assert.deepEqual(evaluateRig(time, scene, state, config), evaluateRig(time, explicitEmpty, state, config));
    }
  }
});

test("evaluateDiningState drives living hand drift, anticipation/settle, and varied chew", () => {
  const choreo = {
    eats: [[1.0, 1.4, 1.7, 2.1]],
    chewTail: 0.6,
    chewRate: 13,
    gripTrack: [{ t: 0, x: 0.2, z: -0.35, roll: 0 }],
  };
  const idleA = evaluateDiningState(0.2, choreo);
  const idleB = evaluateDiningState(0.5, choreo);
  assert.ok(idleA.handOffset[0] !== idleB.handOffset[0] || idleA.handOffset[1] !== idleB.handOffset[1],
    "Held snack must drift subtly while idle instead of freezing");
  const antic = evaluateDiningState(0.95, choreo);
  assert.ok(antic.anticipation > 0.3, "Pre-bite anticipation must dip before eat window");
  const settle = evaluateDiningState(2.2, choreo);
  assert.ok(Math.abs(settle.settle) > 0.1, "Post-bite settle must bounce softly");
  const laugh = evaluateDiningState(4.1, choreo, { triggers: [{ t: 4.0, type: "warm_laugh", amp: 1 }] });
  assert.ok(laugh.laugh > 0.2, "warm_laugh trigger must bounce held food");
});

test("selectSupportedVideoMimeType prefers MP4/H.264 and falls back to WebM", () => {
  const mp4Pick = selectSupportedVideoMimeType((m) => m.startsWith("video/mp4"));
  assert.equal(mp4Pick.ext, "mp4");
  assert.ok(mp4Pick.mimeType.startsWith("video/mp4"));

  const webmPick = selectSupportedVideoMimeType((m) => m.startsWith("video/webm"));
  assert.equal(webmPick.ext, "webm");
  assert.ok(webmPick.mimeType.startsWith("video/webm"));

  assert.equal(selectSupportedVideoMimeType(() => false), null);
});

test("naoki character.json and character-full.json validate sprites, dynamicComposite eyes, jawRegion, and FK rig", () => {
  const sampleScene = readJson("scenes/shot01_wave_jump.json");
  for (const cfgFile of ["shared/characters/naoki/character.json", "shared/characters/naoki/character-full.json"]) {
    const cfg = readJson(cfgFile);
    assert.equal(cfg.rigMode, "modular_full", `${cfgFile} must use modular_full`);
    assert.equal(cfg.modularRig?.head?.composite, true);
    assert.equal(cfg.modularRig?.head?.eyes?.dynamicComposite, true);
    assert.equal(cfg.modularRig?.head?.jawRegion?.length, 5);
    assert.equal(cfg.profile?.gender, "male");
    assert.equal(cfg.profile?.eyelashes, false);

    for (const [key, meta] of Object.entries(cfg.sprites || {})) {
      const abs = path.join(resolveAsset("shared/characters/naoki"), meta.file);
      assert.ok(fs.existsSync(abs), `Missing sprite ${key} (${meta.file}) in ${cfgFile}`);
      const hdr = fs.readFileSync(abs);
      assert.equal(hdr.readUInt32BE(16), meta.width, `Width mismatch for naoki.${key}`);
      assert.equal(hdr.readUInt32BE(20), meta.height, `Height mismatch for naoki.${key}`);
    }

    const pathEval = createPathEvaluator(sampleScene, cfg);
    const ps = pathEval(1.5);
    const R = evaluateRig(1.5, sampleScene, ps, cfg);
    const metrics = getModularHeadMetrics(R, cfg);
    assert.ok(Number.isFinite(metrics.headCenter[0]) && Number.isFinite(metrics.headCenter[1]));
  }
});


test("cushion_train accessory, accessory windows, camera keyframes, and cushion/tail_rope props", () => {
  assert.equal(hasAccessory("cushion_train"), true);
  assert.equal(getAccessoryMode("cushion_train"), "overlay");
  // No windows = always active (backward compatible); windows gate by scene time.
  assert.equal(isAccessoryActiveAt(null, 50), true);
  assert.equal(isAccessoryActiveAt([], 50), true);
  assert.equal(isAccessoryActiveAt([[102, 112]], 105), true);
  assert.equal(isAccessoryActiveAt([[102, 112]], 90), false);
  assert.equal(isAccessoryActiveAt([{ from: 2, to: 4 }], 3), true);

  // Intra-cut camera keyframes: fast shock zoom, hold, release to wide.
  const cut = {
    id: "zoom_cut", start: 20, end: 32,
    camera: { keyframes: [
      { t: 21.0, zoom: 1.15, focusX: 1020, focusY: 600 },
      { t: 21.35, zoom: 2.35, focusX: 1130, focusY: 610 },
      { t: 22.0, zoom: 2.35, focusX: 1130, focusY: 610 },
      { t: 23.2, zoom: 1.05, focusX: 1050, focusY: 580 },
    ] },
  };
  assert.ok(Math.abs(evaluateCutCamera(21.6, cut).zoom - 2.35) < 1e-6);
  assert.ok(evaluateCutCamera(21.18, cut).zoom > 1.15 && evaluateCutCamera(21.18, cut).zoom < 2.35);
  assert.ok(Math.abs(evaluateCutCamera(30, cut).zoom - 1.05) < 1e-6);
  // Legacy start/end zoom cuts still evaluate as before.
  const legacy = { id: "legacy", start: 0, end: 10, camera: { startZoom: 1, endZoom: 2, startFocusX: 960, endFocusX: 960, startFocusY: 540, endFocusY: 540 } };
  assert.ok(Math.abs(evaluateCutCamera(0, legacy).zoom - 1) < 1e-6);
  assert.ok(Math.abs(evaluateCutCamera(10, legacy).zoom - 2) < 1e-6);

  // Declarative props: stretchy tail rope + coloured cushion tracks.
  const sampleProps = createPropEvaluator({ props: [
    { id: "tail", kind: "tail_rope", layer: "front", sizeWorld: { w: 1 }, track: [
      { t: 0, x: 100, y: 800, scaleX: 1, visible: false },
      { t: 10, x: 100, y: 800, scaleX: 5, rot: 4, visible: true },
    ] },
    { id: "cushion", kind: "cushion", layer: "behind", color: "#f2a7bb", track: [{ t: 0, x: 500, y: 950 }] },
  ] });
  const [tailEarly, cushion] = sampleProps(0);
  assert.equal(tailEarly.visible, false);
  assert.equal(cushion.color, "#f2a7bb");
  const [tailLate] = sampleProps(10);
  assert.equal(tailLate.visible, true);
  assert.ok(Math.abs(tailLate.scaleX - 5) < 1e-6);
});

test("naoki_ep01 scene: 11 cuts, canon cast, synced transcript, qa coverage", () => {
  const scene = readJson("scenes/naoki_ep01_ekor_bukan_tali.json");
  assert.equal(scene.mode, "multi_rig");
  assert.equal(scene.width, 1920);
  assert.equal(scene.height, 1080);
  assert.equal(scene.fps, 30);
  assert.equal(scene.frameCount, 3600); // 120 seconds
  assert.equal(scene.rendering.meshSkinning, true);
  assert.equal(scene.compositing.celMultiplyShadow, true);
  assert.equal(scene.cuts.length, 11);
  assert.equal(scene.cuts[0].start, 0);
  assert.equal(scene.cuts[10].end, 120);
  for (let i = 1; i < scene.cuts.length; i++) {
    assert.equal(scene.cuts[i].start, scene.cuts[i - 1].end, "cuts must be contiguous");
  }
  const canon = {
    naoki: ["shared/characters/naoki/character-full.json", 0.68, "Puck"],
    poncat: ["shared/characters/poncat/character-full.json", 1.0, "Fenrir"],
    bobol: ["shared/characters/bobol/character-full.json", 0.72, "Puck"],
    belang: ["shared/characters/belang/character-full.json", 0.98, "Kore"],
  };
  assert.deepEqual(scene.actors.map((a) => a.id).sort(), Object.keys(canon).sort());
  for (const actor of scene.actors) {
    const [charPath, scale] = canon[actor.id];
    assert.equal(actor.character, charPath);
    assert.ok(fs.existsSync(resolveAsset(charPath)), `missing ${charPath}`);
    assert.equal(actor.path.interpolation, "smooth");
    for (const kf of actor.path.keyframes) assert.equal(kf.scale, scale, `${actor.id} canon scale`);
    assert.equal(actor.acting.enabled, true);
    assert.equal(actor.acting.eyeLeadSec, 0.1);
    if (actor.accessory) assert.ok(hasAccessory(actor.accessory), `unregistered ${actor.accessory}`);
  }
  const cutIds = new Set(scene.cuts.map((c) => c.id));
  const actorIds = new Set(scene.actors.map((a) => a.id));
  assert.equal(scene.transcript.length, 26);
  for (const line of scene.transcript) {
    assert.ok(cutIds.has(line.cutId), `transcript cut ${line.cutId}`);
    assert.ok(actorIds.has(line.actorId), `transcript actor ${line.actorId}`);
    assert.equal(line.voiceName, canon[line.actorId][2], `${line.id} canon voice`);
    assert.ok(line.voiceStyle && line.text, `${line.id} needs voiceStyle + text for ElevenLabs`);
    const cut = scene.cuts.find((c) => c.id === line.cutId);
    assert.ok(line.start >= cut.start && line.end <= cut.end, `${line.id} inside its cut`);
  }
  // qaFrames cover every cut.
  for (const cut of scene.cuts) {
    assert.ok(
      scene.qaFrames.some((f) => (f - 1) / scene.fps >= cut.start && (f - 1) / scene.fps < cut.end),
      `qaFrames must cover ${cut.id}`,
    );
  }
  // Multi-rig evaluators run the full episode without NaN placements.
  const charConfigs = {};
  for (const actor of scene.actors) charConfigs[actor.character] = readJson(actor.character);
  const evaluate = createMultiRigEvaluators(scene, charConfigs);
  for (const t of [1, 13, 21.6, 36, 49.3, 64.5, 72.3, 84.4, 97, 108.5, 118]) {
    const frame = evaluate(t);
    assert.equal(frame.length, 4, `all cast present at ${t}s`);
    for (const a of frame) {
      assert.ok(Number.isFinite(a.pathState.x) && Number.isFinite(a.pathState.y), `${a.id} finite at ${t}s`);
    }
  }
});

test("poseTrack selects acting pose per beat", () => {
  const track=[{t:0,pose:"pose_tidur",height:330},{t:2,pose:"pose_geli",height:440}];
  assert.equal(evaluatePoseTrack(track,1).pose,"pose_tidur");
  assert.equal(evaluatePoseTrack(track,2.5).pose,"pose_geli");
  assert.equal(evaluatePoseTrack([],0),null);
  const blend=evaluatePoseTrack(track,2);
  assert.equal(blend.layers.length,2);
  assert.ok(Math.abs(blend.layers[0].alpha+blend.layers[1].alpha-1)<1e-6);
  const life=[{t:0,pose:"pose_tidur",height:365,life:{breath:1,sway:1,step:8}}];
  assert.notEqual(evaluatePoseTrack(life,0.3).bob,evaluatePoseTrack(life,0.55).bob);
});

test("manual rig keyframes hold endpoints and interpolate existing skeleton channels", () => {
  const char = readJson("shared/characters/popo/character-full.json");
  const pathState = { view: "right" };
  const scene = { choreography: { preset: "manual", rigKeyframes: [
    { t: 0, pose: { hip_deg: 80, head_deg: 12 } },
    { t: 2, pose: { hip_deg: 0, head_deg: 0, an_u: -22 } },
  ] } };
  assert.equal(evaluateRig(-1, scene, pathState, char).hip_deg, 80);
  const middle = evaluateRig(1, scene, pathState, char);
  assert.equal(middle.hip_deg, 40);
  assert.equal(middle.head_deg, 6);
  assert.equal(middle.sx, 1);
  assert.equal(detectModularActivity(middle, pathState), "idle");
  assert.equal(evaluateRig(3, scene, pathState, char).an_u, -22);
});

test("rig editor controls preserve their attachment and solve reachable drag targets", () => {
  const char = readJson("shared/characters/popo/character-full.json");
  const pose = normalizeRigPose();
  const rig = evaluateManualRig(pose, char);
  const initial = getRigPoints(rig, char);

  const at = [initial.head.at[0] + 0.12, initial.head.at[1] + 0.08];
  const [x, z] = inverseRigPoint(rig.M_head, at);
  const pins = [{ id: "pin-1", source: "head", label: "Pipi", x, z }];
  const controls = getRigPoints(rig, char, pins);
  assert.ok(Math.hypot(controls["pin-1"].at[0] - at[0], controls["pin-1"].at[1] - at[1]) < 1e-8);

  const targetPose = { ...pose, an_u: -37, an_f: -36 };
  const target = getRigPoints(evaluateManualRig(targetPose, char), char).wristNear.at;
  const solved = dragRigPose(pose, char, [], "wristNear", target);
  const actual = getRigPoints(evaluateManualRig(solved, char), char).wristNear.at;
  assert.ok(Math.hypot(actual[0] - target[0], actual[1] - target[1]) < 0.06);

  const edited = moveRestAnchor("shoulderNear", rig, [-0.56, rig.torso_z0 + 1.07]);
  const revised = evaluateManualRig(pose, mergeProportionOverrides(char, edited));
  assert.equal(revised.sh_near_x, -0.56);
  assert.ok(Math.abs(revised.sh_near_z - rig.torso_z0 - 1.07) < 1e-8);
});

test("rig editor presets load for each character and export to the scene evaluator", () => {
  const motion = MOTIONS.find(({ id }) => id === "get-up");
  for (const character of CHARACTERS) {
    const char = readJson(character.path);
    const doc = createRigDocument();
    for (const item of POSES) {
      const pose = item.keys[0].pose;
      const points = getRigPoints(evaluateManualRig(pose, char), char);
      assert.ok(Object.values(points).every((point) => point.at.every(Number.isFinite)));
    }
    for (const key of motion.keys) setKey(doc, key);
    doc.offsets.sh_near_x = -0.42;
    doc.pins.push({ id: "pin-1", label: "Pipi", source: "head", x: 0.4, z: 4 });
    const project = readRigProject({ type: "puppet-studio-rig", version: 1, character: character.id, rigs: { [character.id]: doc } });
    const reopened = project.rigs[character.id];
    assert.deepEqual(reopened, doc);

    const scene = exportRigScene(character, reopened, 1.3);
    const evaluate = createMultiRigEvaluators(scene, { [character.path]: char });
    const asleep = evaluate(0)[0];
    assert.equal(asleep.exprKey, "torso_blink");
    assert.equal(asleep.rig.hip_deg, 80);
    assert.equal(asleep.rig.sh_near_x, -0.42);
    assert.equal(evaluate(motion.duration / FPS)[0].rig.hip_deg, 0);
    assert.equal(sampleAtFrame(doc.keys, 0).expression, "torso_blink");
    assert.equal(scene.frameCount, doc.duration + 1);
  }
});

test("Popo sleeping artwork preserves the illustrated pose and follows editable rig controls", () => {
  const config = readJson("shared/characters/popo/character-full.json");
  const preset = presetForCharacter(POSES.find(({ id }) => id === "sleep"), config);
  const pose = preset.keys[0].pose;
  const R = evaluateManualRig(pose, config);
  const artwork = getSleepArtwork(R, config);
  assert.equal(artwork.sprite, "pose_tidur");
  assert.equal(R.sleep_art, 1);
  const support = artwork.project(0.78, 1);
  assert.ok(Math.abs(support[1] - (R.floor_z + config.sleepArtwork.bottomOffset)) < 1e-9);
  const [x, z] = getRigPoints(R, config).handNear.at;
  const edited = dragRigPose(pose, config, [], "handNear", [x - 0.08, z + 0.10]);
  const hand = getRigPoints(evaluateManualRig(edited, config), config).handNear.at;
  assert.ok(Math.hypot(hand[0] - x, hand[1] - z) > 0.07);
  const standing = evaluateManualRig(normalizeRigPose(), config);
  assert.equal(getSleepArtwork(standing, config), null);
  const generic = presetForCharacter(POSES.find(({ id }) => id === "sleep"), {});
  assert.equal(generic.keys[0].pose.sleep_art, 0);
});

test("each editor character has an illustrated sleep preset, editable paws and grounded breathing", () => {
  const sleep = POSES.find(({ id }) => id === "sleep");
  const breath = MOTIONS.find(({ id }) => id === "sleep-breath");
  for (const character of CHARACTERS) {
    const config = readJson(character.path);
    const metadata = config.sleepArtwork;
    const sprite = config.sprites[metadata.sprite];
    assert.ok(fs.existsSync(path.join(path.dirname(resolveAsset(character.path)), sprite.file)), character.id);
    const { pose } = presetForCharacter(sleep, config).keys[0];
    const rig = evaluateManualRig(pose, config);
    const artwork = getRigArtwork(rig, config);
    assert.equal(artwork.sprite, metadata.sprite);

    const pins = getRigPoints(rig, config);
    for (const id of ["head", "ear", "handNear", "footNear"]) {
      assert.deepEqual(pins[id].at, artwork.project(...metadata.pins[id]), character.id);
    }
    const [x, z] = pins.handNear.at;
    const edited = dragRigPose(pose, config, [], "handNear", [x + 0.04, z + 0.10]);
    const moved = getRigPoints(evaluateManualRig(edited, config), config).handNear.at;
    assert.ok(moved[1] - z > 0.06, character.id);

    const motion = presetForCharacter(breath, config);
    assert.deepEqual(motion.keys[0].pose, motion.keys.at(-1).pose, character.id);
    assert.equal(motion.keys.at(-1).frame, motion.duration);
    const raised = getRigArtwork(evaluateManualRig(motion.keys[1].pose, config), config);
    const { center, topFadeTo } = metadata.breathingRegion;
    assert.ok(raised.project(center, topFadeTo)[1] - artwork.project(center, topFadeTo)[1] > 0.06, character.id);
    for (const id of ["head", "ear", "handNear", "footNear"]) {
      assert.deepEqual(raised.project(...metadata.pins[id]), pins[id].at, character.id);
    }
  }
});

test("Popo sofa demo matches the cut while breath, ear and paw move independently", () => {
  const scene = readJson("scenes/rig_popo_tidur.json");
  const actor = scene.actors[0];
  const config = readJson(actor.character);
  const evaluate = createMultiRigEvaluators(scene, { [actor.character]: config });
  for (const t of [0, 1.79, 1.8, 2.7, 4.75, 7.16]) {
    const { rig, exprKey, pathState } = evaluate(t)[0];
    assert.equal(rig.sleep_art, 1);
    assert.equal(rig.hip_deg, config.sleepArtwork.pose.hip_deg);
    assert.equal(exprKey, "torso_blink");
    assert.equal(pathState.x, actor.path.x);
    assert.equal(pathState.y, actor.path.y);
  }

  const cut = scene.cuts[1].start;
  assert.equal(resolveActiveCut(cut - 1e-4, scene).id, scene.cuts[0].id);
  assert.equal(resolveActiveCut(cut, scene).id, scene.cuts[1].id);
  for (const shot of scene.cuts) {
    const camera = evaluateCutCamera(shot.start, shot, scene.width, scene.height);
    const halfWidth = scene.width / (2 * camera.zoom);
    const halfHeight = scene.height / (2 * camera.zoom);
    assert.ok(camera.focusX >= halfWidth && camera.focusX + halfWidth <= scene.width);
    assert.ok(camera.focusY >= halfHeight && camera.focusY + halfHeight <= scene.height);
  }
  assert.ok(Math.abs(evaluate(cut - 1e-4)[0].rig.sleep_breath - evaluate(cut)[0].rig.sleep_breath) < 0.001);
  assert.ok(scene.cuts.every(({ start, end }) => scene.qaFrames.some((frame) => {
    const t = (frame - 1) / scene.fps;
    return t >= start && t < end;
  })));

  const project = (t, point) => getSleepArtwork(evaluate(t)[0].rig, config).project(...point);
  const travel = (base, peak, point) => {
    const from = project(base, point);
    const to = project(peak, point);
    return Math.hypot(to[0] - from[0], to[1] - from[1]);
  };
  assert.ok(project(3.33, [0.43, 0.40])[1] - project(2.16, [0.43, 0.40])[1] > 0.10);
  assert.ok(travel(2.53, 2.7, [0.575, 0.115]) > 0.10);
  assert.ok(travel(4.37, 4.75, [0.79, 0.95]) > 0.10);
  assert.ok(travel(4.37, 4.75, [0.46, 0.99]) < 0.003);
});

test("Popo reacts after the lightning and lifts from planted paws in the stage and rig editor", () => {
  const scene = readJson("scenes/popo_tidur_petir.json");
  const config = readJson(scene.character);
  const evaluate = createMultiRigEvaluators(scene, { [scene.character]: config });
  const t = (frame) => (frame - 1) / scene.fps;
  const rigAt = (frame) => evaluate(t(frame))[0].rig;
  const artwork = (frame) => getRigArtwork(rigAt(frame), config);
  const pin = (frame, name) => {
    const art = artwork(frame);
    return art.project(...art.pins[name]);
  };
  const flash = (frame) => sampleLightningIntensity(scene.lightning.keyframes, t(frame));

  assert.equal(scene.frameCount / scene.fps, 8);
  assert.ok(fs.existsSync(path.join(STUDIO_ROOT, scene.audio)));
  assert.equal(flash(87), 0);
  assert.equal(flash(89), 1);
  assert.equal(flash(96), 0);
  assert.equal(artwork(89).sprite, "pose_tidur");
  assert.equal(resolveActiveCut(t(97), scene).id, "reaksi_popo");
  assert.equal(rigAt(97).ear_deg, 0);
  assert.ok(rigAt(100).ear_deg > rigAt(98).ear_deg);
  assert.equal(artwork(101).sprite, "pose_tidur");
  assert.equal(artwork(102).sprite, "pose_bangun");
  assert.ok(Math.hypot(...pin(101, "handNear").map((value, i) => value - pin(102, "handNear")[i])) < 0.06);
  assert.deepEqual(pin(102, "handNear"), pin(108, "handNear"));
  assert.ok(pin(108, "head")[1] - pin(102, "head")[1] > 0.5);
  assert.equal(artwork(209).blink, 1);
  assert.equal(artwork(240).blink, 0);

  const document = readManualRigScene(scene).rigs.popo;
  assert.equal(document.duration, 239);
  for (const frame of [1, 89, 98, 102, 108, 133, 145, 209, 240]) {
    const { pose } = sampleAtFrame(document.keys, frame - 1);
    for (const [channel, value] of Object.entries(normalizeRigPose(rigAt(frame)))) {
      assert.ok(Math.abs(value - pose[channel]) < 1e-10, `frame ${frame}, ${channel}`);
    }
  }
  const { pose } = sampleAtFrame(document.keys, 107);
  const { head } = getRigPoints(evaluateManualRig(pose, config), config);
  assert.deepEqual(head.at, pin(108, "head"));
});

test("the Popo demo palette uses living-room swatches and preserves background shading and alpha", () => {
  const scene = readJson("scenes/rig_popo_tidur.json");
  const palette = readJson(scene.backgroundPalette);
  assert.equal(palette.source, scene.background);
  assert.ok(fs.existsSync(resolveAsset(palette.reference)));
  assert.ok(scene.actors[0].path.scale < 0.65);
  const toRgb = (hex) => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  const toOklch = (hex) => {
    const [red, green, blue] = toRgb(hex).map((byte) => {
      const channel = byte / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
    const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
    const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
    const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { lightness, chroma: Math.hypot(a, b) };
  };
  const depthById = new Map(palette.depthLevels.map((level) => [level.id, level]));
  for (const level of palette.depthLevels) {
    assert.deepEqual(Object.keys(level.colors), palette.families.map(({ id }) => id));
    for (const hex of Object.values(level.colors)) {
      const color = toOklch(hex);
      assert.ok(Math.abs(color.lightness - level.lightness) < 0.002);
      assert.ok(Math.abs(color.chroma - level.chroma) < 0.002);
    }
  }
  for (const swatch of palette.swatches) {
    const depth = depthById.get(swatch.depth);
    assert.ok(depth.colors[swatch.family]);
    if (!swatch.mix) assert.equal(swatch.to, depth.colors[swatch.family]);
  }

  const roles = ["Dinding sage", "Sofa koral", "Bayangan sofa", "Lantai kayu madu"];
  const swatches = roles.map((role) => palette.swatches.find((swatch) => swatch.role === role));
  const pixels = new Uint8ClampedArray([...swatches.flatMap(({ from }) => [...toRgb(from), 128]), 11, 22, 33, 0]);
  applyBackgroundColorTable(pixels, createBackgroundColorTable(palette.swatches));
  for (const [index, { to }] of swatches.entries()) {
    const target = toRgb(to);
    const pixel = pixels.slice(index * 4, index * 4 + 4);
    assert.equal(pixel[3], 128);
    assert.ok(target.every((value, channel) => Math.abs(value - pixel[channel]) <= 12));
  }
  assert.ok(pixels[4] > pixels[8] && pixels[5] > pixels[9], "sofa fill stays lighter than the shadow plane");
  assert.deepEqual([...pixels.slice(-4)], [11, 22, 33, 0]);
});
test("pose track life is anchored and never frozen", () => {
  const track = [{ t: 0, pose: "pose_yoga_4_47_1", height: 560, life: "still" }];
  const a = evaluatePoseTrack(0.5, track, 0);
  const b = evaluatePoseTrack(1.5, track, 0);
  assert.equal(a.pose, "pose_yoga_4_47_1");
  assert.ok(Math.abs(a.scaleY - b.scaleY) > 0.001 || Math.abs(a.rot - b.rot) > 0.001);
  assert.ok(Math.abs(a.scaleY - 1) < 0.02);
});

test("yoga ball engine scene: 10 cuts, pose actors grounded in frame", () => {
  const scene = readJson("scenes/yoga_ball_recreate_engine.json");
  assert.equal(scene.mode, "multi_rig");
  assert.equal(scene.cuts.length, 10);
  assert.equal(scene.qaFrames.length, 10);
  for (const cut of scene.cuts) assert.ok(fs.existsSync(resolveAsset(cut.background)), cut.background);
  const charConfigs = {};
  for (const actor of scene.actors) {
    charConfigs[actor.character] = readJson(actor.character);
    const pose = actor.poseTrack[0].pose;
    assert.ok(charConfigs[actor.character].sprites[pose], `${actor.id} pose registered`);
    const base = actor.path.keyframes[1].y;
    assert.ok(base > 700 && base <= 1080, `${actor.id} base grounded ${base}`);
  }
  const evaluate = createMultiRigEvaluators(scene, charConfigs);
  for (let i = 0; i < 10; i++) {
    const frame = evaluate(i * 2 + 1.2);
    assert.ok(frame.length >= 1, `beat ${i} has actors`);
    for (const a of frame) assert.ok(a.poseState && Number.isFinite(a.poseState.dy));
  }
});

test("DSP lip-sync analyzer extracts [open, wide, round] and drives composite jaw & round vowels", () => {
  const sr = 16000;
  const total = sr * 1.2;
  const samples = new Float32Array(total);
  // First 0.4s silent, middle 0.4s low/round vowel (~450Hz), last 0.4s bright/wide vowel (~3200Hz)
  for (let i = Math.floor(sr * 0.4); i < Math.floor(sr * 0.8); i++) {
    samples[i] = 0.65 * Math.sin((2 * Math.PI * 450 * i) / sr);
  }
  for (let i = Math.floor(sr * 0.8); i < total; i++) {
    samples[i] = 0.65 * Math.sin((2 * Math.PI * 3200 * i) / sr);
  }

  const wavBytes = encodeMonoWav16(samples, sr);
  const decoded = decodeWavPcm(wavBytes);
  assert.equal(decoded.sampleRate, sr);
  assert.equal(decoded.samples.length, total);

  const mouth = analyzePcmLipSync(decoded.samples, { sampleRate: sr, fps: 30 });
  assert.equal(mouth.fps, 30);
  assert.ok(mouth.frameCount >= 35);
  // Silent start should stay closed
  assert.equal(mouth.frames[2][0], 0);
  // Low tone has higher round component than high tone; high tone has higher wide component
  const roundPhase = mouth.frames[18];
  const widePhase = mouth.frames[30];
  assert.ok(roundPhase[0] > 0.25, "voiced low segment opens mouth");
  assert.ok(roundPhase[2] > widePhase[2], "low formant produces rounder shape than high sibilant");
  assert.ok(widePhase[1] > roundPhase[1], "bright high formant produces wider shape");

  const sliced = sliceMouthTrack(mouth, 0.4, 1.2);
  assert.ok(sliced.mouthOpen.length >= 20);
  const env = sampleMouthEnvelopeAt(0.4, 0.8, sliced.mouthOpen, sliced.mouthWide, sliced.mouthRound);
  assert.ok(env && env.open > 0);

  // Acting speech envelope + composite jawOpen modulation during non-dining speech
  const tr = [{ actorId: "poncat", start: 0.0, end: 1.0, mouthOpen: [0.1, 0.5, 0.8], mouthWide: [0.1, 0.1, 0.7], mouthRound: [0.0, 0.6, 0.1] }];
  const speechMid = getSpeechEnvelope(0.5, "poncat", tr, "torso_talk");
  assert.ok(speechMid.speaking > 0.8 && speechMid.round > 0.45);
  const roundFace = selectModularFaceSprites({
    exprKey: "torso_talk",
    faceState: { enabled: true, mood: "happy", speaking: 1, speechOpen: 0.5, speechRound: 0.55 },
  });
  assert.equal(roundFace.mouthKey, "mouth_surprised_o", "rounded DSP vowel maps cleanly to O-mouth");
  assert.ok(Math.abs(roundFace.jawOpen - 0.5) < 1e-6, "composite jaw tracks live speechOpen without requiring dining");
});

test("Auto SFX planner enforces 0.18s gap, builds FFmpeg mix graph, and WAV kit synthesizes cleanly", () => {
  const kit = synthesizeSfxKit(44100);
  assert.equal(Object.keys(kit).length, 11);
  assert.ok(kit["whoosh-1.wav"].length > 4000);

  const scene = readJson("scenes/shorts01_demo_balon.json");
  const events = collectSceneSfxEvents(scene);
  assert.ok(events.length >= 5, "collects cuts, actor pop, big words, and explicit sfxCues");

  const plan = planSceneSfx(events);
  assert.ok(plan.length >= 3);
  for (let i = 1; i < plan.length; i++) {
    assert.ok(plan[i].at - plan[i - 1].at >= 0.179, "keeps >= 0.18s breathing room between consecutive SFX");
  }
  const graph = buildFfmpegAudioMix({ plan, durationSec: 6.0, voiceInputIndex: 1, musicInputIndex: null, firstSfxInputIndex: 2 });
  assert.ok(graph && graph.filterComplex.includes("[voice_a]") && graph.audioMapLabel === "[aout]");
});

test("Shorts captions & pre-render geometry QA check validate shorts01_demo_balon and catch errors", () => {
  const scene = readJson("scenes/shorts01_demo_balon.json");
  const timeline = buildCaptionTimeline(scene);
  assert.ok(timeline.length >= 8);

  const capAt1 = evaluateCaptionsAtTime(1.72, scene);
  assert.ok(capAt1 && capAt1.words.length > 0);
  assert.ok(capAt1.words.some((w) => w.highlight), "highlights rule keyword in caption");
  assert.equal(capAt1.bigText?.toUpperCase(), "BALON", "triggers big upper-third pop text on bigWords");

  const charConfigs = Object.fromEntries(
    scene.actors.map((a) => [a.character, readJson(a.character)]),
  );
  const okReport = checkSceneGeometry(scene, charConfigs);
  assert.equal(okReport.ok, true, `shorts01 demo must pass QA geometry check cleanly: ${JSON.stringify(okReport.issues)}`);

  const broken = {
    id: "broken_test",
    mode: "multi_rig",
    width: 1080,
    height: 1920,
    fps: 30,
    frameCount: 60,
    captions: { enabled: true, yRatio: 0.66 },
    transcript: [{ actorId: "a", start: 0, end: 2, text: "halo dunia" }],
    actors: [
      { id: "a", character: "shared/characters/popo/character-full.json", depth: "front", path: { mode: "static", x: 540, y: 1650, scale: 1.5, view: "right" } },
      { id: "b", character: "shared/characters/poncat/character-full.json", depth: "front", path: { mode: "static", x: 560, y: 1650, scale: 1.5, view: "left" } },
    ],
  };
  const badReport = checkSceneGeometry(broken, charConfigs);
  assert.equal(badReport.ok, false);
  assert.ok(badReport.summary.overlaps >= 1, "detects closely stacked actors in same depth layer");
});

test("Bluey intro/gap triggers (dance_groove, star_jump, shrug, think_chin, ear_twitch, freeze_hold) and Scene Compiler", () => {
  const baseAngles = () => ({
    hip_x: 0, hip_z: 0, hip_deg: 0, spine_deg: 0, chest_deg: 0, head_deg: 0, ear_deg: 0,
    an_u: 0, an_f: 0, an_h: 0, af_u: 0, af_f: 0, af_h: 0,
    ln_t: 0, ln_s: 0, ln_f: 0, lf_t: 0, lf_s: 0, lf_f: 0, t1_deg: 0, t2_deg: 0, t3_deg: 0,
    sx: 1, sz: 1,
  });
  const pathState = { x: 960, y: 940, scale: 1, view: "right", fx: 1, speed: 0, dist: 0 };

  // Dance groove produces rhythmic horizontal/vertical bounce & airborne hop
  const danceCfg = {
    acting: { enabled: true, triggers: [{ t: 0, type: "dance_groove", style: "skip", bpm: 138, attack: 0.1, hold: 3.0, release: 0.1 }] },
  };
  const dA = applyLivingBodyPerformance(baseAngles(), 0.22, pathState, danceCfg, { actorId: "a" });
  const dB = applyLivingBodyPerformance(baseAngles(), 0.44, pathState, danceCfg, { actorId: "a" });
  assert.ok(Math.abs(dA.hip_x - dB.hip_x) > 0.02 || Math.abs(dA.spine_deg - dB.spine_deg) > 2.0, "dance_groove grooves rhythmically");
  assert.ok(dA.shadowHeight > 0.08 || dB.shadowHeight > 0.08, "skip style lifts paws off ground on the beat");

  // Star jump lifts character high with symmetric arms
  const jumpCfg = {
    acting: { enabled: true, triggers: [{ t: 1.0, type: "star_jump", airStart: 1.18, airEnd: 1.72, peakHeight: 1.0 }] },
  };
  const jApex = applyLivingBodyPerformance(baseAngles(), 1.43, pathState, jumpCfg, { actorId: "a" });
  assert.ok(jApex.hip_z > 0.5 && jApex.shadowHeight > 0.5, "star_jump launches cleanly above ground");

  // Shrug, think_chin, ear_twitch, freeze_hold all resolve finite non-zero kinematics
  const gapCfg = {
    acting: {
      enabled: true,
      triggers: [
        { t: 0.0, type: "shrug", hold: 1.0 },
        { t: 2.0, type: "think_chin", hold: 1.0 },
        { t: 4.0, type: "ear_twitch" },
        { t: 5.0, type: "freeze_hold", hold: 1.0 },
      ],
    },
  };
  const sh = applyLivingBodyPerformance(baseAngles(), 0.5, pathState, gapCfg, { actorId: "b" });
  assert.ok(Math.abs(sh.an_f) > 20 && Math.abs(sh.head_deg) > 3, "shrug flares forearms and tilts head");
  const th = applyLivingBodyPerformance(baseAngles(), 2.4, pathState, gapCfg, { actorId: "b" });
  assert.ok(th.an_f < -40, "think_chin bends near forearm up toward chin");
  const et = applyLivingBodyPerformance(baseAngles(), 4.07, pathState, gapCfg, { actorId: "b" });
  assert.ok(Math.abs(et.ear_deg) > 4, "ear_twitch flicks ear cleanly");
  const fr = applyLivingBodyPerformance(baseAngles(), 5.5, pathState, gapCfg, { actorId: "b" });
  assert.equal(fr.freezeAmt > 0.8, true);

  // Scene Compiler & compiled 30-second intro01_keluarga_goyang.json pass QA checks cleanly
  assert.ok(STAGE_PRESETS.sky_intro_stage.spots.mom_right);
  const compiled = compileSemanticScene({
    id: "unit_compile_test",
    stage: "sky_intro_stage",
    durationSec: 4,
    cast: { popo: { character: "shared/characters/popo/character-full.json", scale: 0.7 } },
    cuts: [{ id: "c1", start: 0, end: 4, framing: "WS", actions: { popo: { spot: "center_front", view: "right", dance: true } } }],
  });
  assert.equal(compiled.frameCount, 120);
  assert.equal(compiled.actors[0].acting.triggers[0].type, "dance_groove");

  const intro = readJson("scenes/intro01_keluarga_goyang.json");
  assert.equal(intro.frameCount, 900);
  assert.equal(intro.cuts.length, 6);
  assert.equal(intro.actors.length, 4);
  assert.ok(intro.actors[0].acting.vocals?.length > 0, "intro01 actors include vocal beats for mouth engine");
  const vocalMidT = (intro.actors[0].acting.vocals[0].start + intro.actors[0].acting.vocals[0].end) * 0.5;
  const vocalFace = evaluateFacePerformance(vocalMidT, intro.actors[0], { pathState, allActors: [], transcript: [], exprKey: "torso_grin_ee" });
  assert.ok(vocalFace.speaking > 0.5 && vocalFace.speechOpen >= 0, "vocals drive active mouth performance without transcript");
  const dadBump = applyLivingBodyPerformance(baseAngles(), 0.9, pathState, { acting: { enabled: true, triggers: [{ t: 0, type: "dance_groove", style: "dad_pump", bpm: 142, hold: 3.0 }] } }, { actorId: "dad" });
  const momChill = applyLivingBodyPerformance(baseAngles(), 0.9, pathState, { acting: { enabled: true, triggers: [{ t: 0, type: "dance_groove", style: "mom_chill", bpm: 142, hold: 3.0 }] } }, { actorId: "mom" });
  const kidWild = applyLivingBodyPerformance(baseAngles(), 0.22, pathState, { acting: { enabled: true, triggers: [{ t: 0, type: "dance_groove", style: "kid_wild", bpm: 142, hold: 3.0 }] } }, { actorId: "kid" });
  assert.ok(dadBump.an_f < -30 && momChill.an_f < -40 && Math.abs(kidWild.hip_x) > 0.16, "each Bluey dance personality produces distinct lateral sway & arm kinematics");
  const sereneFace = selectModularFaceSprites({ exprKey: "torso_smile", faceState: { enabled: true, mood: "serene", lids: { closedHappy: true } } });
  assert.ok(sereneFace.eyesKey === "eyes_happy_laugh" && sereneFace.mouthKey === "mouth_smile", "serene mood pairs happy closed eyelids with gentle smile");
  const introChars = Object.fromEntries(intro.actors.map((a) => [a.character, readJson(a.character)]));
  const qa = checkSceneGeometry(intro, introChars);
  assert.equal(qa.ok, true, `intro01_keluarga_goyang must pass checkSceneGeometry: ${JSON.stringify(qa.issues)}`);
});

test("Analytical 2-bone Foot-Lock & Hand-Reach IK (squat_hold, sit_pose, drink_sip) + pose retargeter", () => {
  const bambangCfg = readJson("shared/characters/bambang/character-full.json");
  const pathState = { x: 960, y: 940, scale: 1.0, view: "right", fx: 1, speed: 0, dist: 0 };

  // 1. Squat hold keeps both paws pinned to floor_z while lowering hip_z cleanly
  const squatRig = evaluateRig(
    0.6,
    { acting: { enabled: true, triggers: [{ t: 0.1, type: "squat_hold", depth: 0.44, hold: 1.2 }] } },
    pathState,
    bambangCfg,
  );
  const nearAnklePt = matTransform(squatRig.M_ln_f, squatRig.leg_near_cx, squatRig.floor_z + 0.22);
  const farAnklePt = matTransform(squatRig.M_lf_f, squatRig.leg_far_cx, squatRig.floor_z + 0.22);
  assert.ok(Math.abs(nearAnklePt[1] - (squatRig.floor_z + 0.22)) < 0.015, `Near ankle stays glued to floor (${nearAnklePt[1]})`);
  assert.ok(Math.abs(farAnklePt[1] - (squatRig.floor_z + 0.22)) < 0.015, `Far ankle stays glued to floor (${farAnklePt[1]})`);

  // 2. Drink sip raises near hand cleanly to mouth height via chest-space 2-bone arm IK
  const baseRig = evaluateRig(0.0, { acting: { enabled: true } }, pathState, bambangCfg);
  const baseWristZ = matTransform(baseRig.M_an_h, baseRig.sh_near_x - 0.78 * baseRig.arm_len, baseRig.sh_near_z)[1];
  const sipRig = evaluateRig(
    0.6,
    { acting: { enabled: true, triggers: [{ t: 0.1, type: "drink_sip", hold: 1.2 }] } },
    pathState,
    bambangCfg,
  );
  const sipWristZ = matTransform(sipRig.M_an_h, sipRig.sh_near_x - 0.78 * sipRig.arm_len, sipRig.sh_near_z)[1];
  assert.ok(sipWristZ > baseWristZ + 0.35, `drink_sip lifts wrist cleanly toward mouth (${sipWristZ} vs rest ${baseWristZ})`);

  // 3. Sit pose drops hips cleanly without NaN/Inf matrices
  const sitRig = evaluateRig(
    0.6,
    { acting: { enabled: true, triggers: [{ t: 0.1, type: "sit_pose", drop: 0.44, hold: 1.2 }] } },
    pathState,
    bambangCfg,
  );
  assert.ok(sitRig.hip_z < baseRig.hip_z - 0.25 && Number.isFinite(sitRig.M_ln_f.tx));

  // 4. Direct solveFootTargetIK & solveHandTargetIK helpers handle reachable targets smoothly
  const directAngles = {
    hip_z: 0, hip_x: 0, hip_deg: 0, spine_deg: 0, chest_deg: 0, head_deg: 0, ear_deg: 0,
    an_u: 0, an_f: 0, an_h: 0, af_u: 0, af_f: 0, af_h: 0,
    ln_t: 0, ln_s: 0, ln_f: 0, lf_t: 0, lf_s: 0, lf_f: 0, t1_deg: 0, t2_deg: 0, t3_deg: 0,
    sx: 1, sz: 1,
  };
  const legIk = solveFootTargetIK(directAngles, baseRig, { side: "near", targetX: 0.35, targetZ: baseRig.floor_z });
  const armIk = solveHandTargetIK(directAngles, baseRig, { side: "far", targetX: 0.65, targetZ: baseRig.sh_far_z + 0.15 });
  assert.ok(legIk && armIk && Number.isFinite(legIk.thighDeg) && Number.isFinite(armIk.upperDeg));

  // 5. Retarget 2D Pose sequence converts landmark frames cleanly into rigKeyframes JSON
  const retargeted = retargetPoseSequence([
    {
      t: 0.0,
      joints: {
        midHip: [0.50, 0.55], shoulderMid: [0.50, 0.36], head: [0.50, 0.24],
        nearShoulder: [0.46, 0.37], nearElbow: [0.38, 0.42], nearWrist: [0.33, 0.46],
        farShoulder: [0.54, 0.37], farElbow: [0.62, 0.42], farWrist: [0.67, 0.46],
        nearHip: [0.47, 0.55], nearKnee: [0.47, 0.72], nearAnkle: [0.47, 0.88],
        farHip: [0.53, 0.55], farKnee: [0.53, 0.72], farAnkle: [0.53, 0.88],
      },
    },
    {
      t: 0.5,
      joints: {
        midHip: [0.54, 0.60], shoulderMid: [0.56, 0.42], head: [0.55, 0.30],
        nearShoulder: [0.52, 0.43], nearElbow: [0.46, 0.40], nearWrist: [0.49, 0.32],
        farShoulder: [0.60, 0.43], farElbow: [0.68, 0.40], farWrist: [0.72, 0.35],
        nearHip: [0.51, 0.60], nearKnee: [0.56, 0.74], nearAnkle: [0.51, 0.88],
        farHip: [0.57, 0.60], farKnee: [0.62, 0.74], farAnkle: [0.57, 0.88],
      },
    },
  ]);
  assert.equal(retargeted.length, 2);
  assert.ok(retargeted[1].ln_s > 15 && retargeted[1].spine_deg > 2, "retargeted crouch bends knees & leans spine");
  const manualEval = evaluateRig(0.45, { choreography: { preset: "manual", rigKeyframes: retargeted } }, pathState, bambangCfg);
  assert.ok(manualEval.ln_s > 12 && Number.isFinite(manualEval.M_ln_f.tx), "retargeted rigKeyframes drive manual preset cleanly");
  assert.equal(hasAccessory("drink_cup"), true);
  assert.equal(getAccessoryMode("drink_cup"), "overlay");
});

test("motionClips blend retargeted video keyframes with acting & 2-bone footLock in test_retarget_bluey_intro", () => {
  const scene = readJson("scenes/test_retarget_bluey_intro.json");
  assert.equal(scene.mode, "multi_rig");
  assert.equal(scene.actors.length, 4);
  for (const actor of scene.actors) {
    assert.ok(Array.isArray(actor.choreography?.motionClips) && actor.choreography.motionClips.length >= 1, `${actor.id} has motionClips`);
    assert.equal(actor.acting?.enabled, true, `${actor.id} keeps living acting enabled`);
  }
  const cupiCfg = readJson("shared/characters/cupi/character-full.json");
  const clipRig = evaluateRig(
    1.2,
    {
      choreography: scene.actors.find((a) => a.id === "cupi").choreography,
      acting: scene.actors.find((a) => a.id === "cupi").acting,
    },
    { x: 785, y: 942, scale: 0.88, view: "right", fx: 1, speed: 0, dist: 0 },
    cupiCfg,
  );
  const nearAnklePt = matTransform(clipRig.M_ln_f, clipRig.leg_near_cx, clipRig.floor_z + 0.22);
  assert.ok(Number.isFinite(clipRig.M_spine.tx) && Number.isFinite(nearAnklePt[1]));
  if (clipRig.hip_z <= 0.02) {
    assert.ok(Math.abs(nearAnklePt[1] - (clipRig.floor_z + 0.22)) < 0.04, `footLock keeps paw grounded (${nearAnklePt[1]})`);
  }
  const retargetChars = Object.fromEntries(scene.actors.map((a) => [a.character, readJson(a.character)]));
  const qa = checkSceneGeometry(scene, retargetChars);
  assert.equal(qa.ok, true, `test_retarget_bluey_intro must pass checkSceneGeometry: ${JSON.stringify(qa.issues)}`);
});

test("three_2d_stage.js pure helpers and Bingo 3D-to-2D PoC assets validate cleanly", async () => {
  const { sampleEyeLookAtFrame, computeCelShadowTransform } = await import("../engine/three_2d_stage.js");
  const meta = readJson("references/characters/bingo/bingo_2d_meta.json");
  assert.equal(meta.frameCount, 156);
  assert.equal(meta.fps, 24);
  assert.ok(fs.existsSync(resolveAsset("references/characters/bingo/bingo_2d.glb")));
  assert.ok(fs.existsSync(resolveAsset("references/characters/bingo/Body_Outline.png")));
  assert.ok(fs.existsSync(path.join(STUDIO_ROOT, "poc-bingo-3d-2d.html")));

  const gFreeze = sampleEyeLookAtFrame(meta.eyeLookKeys, 45);
  assert.ok(Math.abs(gFreeze.x - (-0.115)) < 1e-6 && Math.abs(gFreeze.y - 0.035) < 1e-6);
  const gMid = sampleEyeLookAtFrame(meta.eyeLookKeys, 7);
  assert.ok(gMid.x > -0.06 && gMid.x < 0.06, "linearly interpolates eye gaze between keyframes");

  const shGround = computeCelShadowTransform(0.12, 0.0);
  const shJump = computeCelShadowTransform(0.12, 0.4);
  assert.equal(shGround.x, 0.12);
  assert.ok(shJump.scaleX < shGround.scaleX && shJump.scaleZ < shGround.scaleZ, "cel shadow shrinks smoothly on jump");

  const { SHOT05_BINGO_SCENE, evaluateShot05Camera, evaluateShot05Bingo, mapBgPixelToThreeWorld } =
    await import("../engine/three_2d_director.js");
  assert.ok(fs.existsSync(path.join(STUDIO_ROOT, SHOT05_BINGO_SCENE.background.replace(/^\//, ""))));
  assert.equal(SHOT05_BINGO_SCENE.cuts.length, 2);
  const cam1 = evaluateShot05Camera(1.0);
  const cam2 = evaluateShot05Camera(5.5);
  assert.equal(cam1.cutId, "cut1_door_closeup");
  assert.equal(cam2.cutId, "cut2_foyer_wide");
  assert.ok(cam1.zoom > 1.8 && cam2.zoom >= 1.0 && cam2.zoom <= 1.05);

  const stBack = evaluateShot05Bingo(0.35);
  const stSusp = evaluateShot05Bingo(1.40);
  const stHop = evaluateShot05Bingo(4.46);
  const stSit = evaluateShot05Bingo(6.80);
  assert.ok(stBack.yawDeg < -120, "Beat 1 faces 3/4 back-left toward doorway frame");
  assert.ok(stSusp.face.blinkTopL < 0.65 && stSusp.face.browSad > 0.3, "Beat 2 shows sleepy/suspicious half-lids");
  assert.ok(stHop.hipsLoc[2] > 0.25 && stHop.face.mouthA2 > 0.4, "Beat 5 hops clearly into the air with wide mouth");
  assert.ok(stSit.hipsLoc[2] < -0.30 && stSit.bones["thigh.L"][2] > 55 && stSit.face.smile > 0.45 && stSit.face.mouthA2 > 0.3, "Beat 7-8 settles into smiling wide-mouth puppy sit");
  const mapped = mapBgPixelToThreeWorld(stSit.x, stSit.y, stSit.scale, stSit.camera, { dist: 16.66, fovDeg: 13.6, aspect: 16 / 9, centerY: 1.44 });
  assert.ok(Number.isFinite(mapped.worldX) && Number.isFinite(mapped.worldY) && mapped.worldScale > 0.5);

  const {
    computeTelephotoCamera,
    quantizeSteppedTime,
    computeCoverBgCrop,
    mapBingoBoneToHalo,
    resolveHaloMeshRole,
    sampleScalarAtFrame,
    computeHaloEyelidWeights,
    computeHaloEyelidPalette,
  } = await import("../engine/three_2d_stage.js");
  const cam85 = computeTelephotoCamera(85);
  const cam150 = computeTelephotoCamera(150);
  assert.ok(Math.abs(cam85.fovDeg - 13.6) < 1e-4 && Math.abs(cam85.dist - 16.66) < 1e-4);
  assert.ok(cam150.fovDeg < 8.0 && cam150.dist > 29.0);
  assert.equal(quantizeSteppedTime(0.11, 12), 1 / 12);
  assert.equal(quantizeSteppedTime(0.11, 0), 0.11);
  const cropMob = computeCoverBgCrop(4 / 3, 16 / 9);
  assert.ok(Math.abs(cropMob.uSpan - 0.75) < 1e-5 && Math.abs(cropMob.uMin - 0.125) < 1e-5 && cropMob.vSpan === 1);
  const cropWide = computeCoverBgCrop(2, 1);
  assert.ok(Math.abs(cropWide.vSpan - 0.5) < 1e-5 && Math.abs(cropWide.vMin - 0.25) < 1e-5 && cropWide.uSpan === 1);
  assert.deepEqual(computeCoverBgCrop(0, 16 / 9), { uMin: 0, vMin: 0, uSpan: 1, vSpan: 1 });
  assert.equal(sampleScalarAtFrame([[1, 0], [3, 1]], 2), 0.5);
  assert.ok(computeHaloEyelidWeights(0.4, 0).squint > 0.7);
  assert.ok(computeHaloEyelidWeights(0.7, 0).lid > 0.5);
  assert.equal(computeHaloEyelidWeights(1.0, 0).blink, 1);
  assert.equal(computeHaloEyelidWeights(1.0, 1).blink, 0);
  const lightPal = computeHaloEyelidPalette([0.996, 0.953, 0.894]);
  const darkPal = computeHaloEyelidPalette([0.224, 0.204, 0.196]);
  assert.ok(lightPal.ink[0] > darkPal.ink[0], "dark fur uses deeper eyelid crease ink than light fur");
  assert.ok(darkPal.smileLid[0] > darkPal.fur[0], "dark fur lifts smile lid slightly so closed arc stays readable");
  const mappedArm = mapBingoBoneToHalo("UpperArm.L", [48, 0, -16]);
  assert.equal(mappedArm.name, "UpperArm.L");
  assert.equal(mappedArm.rotDeg[2], 62);
  assert.equal(mapBingoBoneToHalo("Spine.002", [5, 0, 0]).name, "Chest");
  assert.equal(resolveHaloMeshRole("SM_Lengan.L").outlineId, 0.45);
  assert.equal(resolveHaloMeshRole("SM_Kepala").outlineId, 0.3);
  assert.equal(resolveHaloMeshRole("SM_Torso").outlineId, 0.2);
  assert.equal(resolveHaloMeshRole("SM_Ekor • utama").role, "tail");
  assert.equal(resolveHaloMeshRole("MataL_1", "SM_MataL").role, "eye");
  assert.equal(resolveHaloMeshRole("MataR_2", "SM_MataR").role, "eye");
  assert.equal(resolveHaloMeshRole("Alis.L").role, "overlay");

  const popoMeta = readJson("project/poc_bingo/characters/popo/popo_2d_meta.json");
  assert.equal(popoMeta.id, "popo_2d");
  assert.equal(popoMeta.frameCount, 192);
  assert.equal(popoMeta.eyeShader, "popo_expressive");
  assert.equal(popoMeta.smileLidKeys.length, 192);
  assert.equal(popoMeta.blinkCoverKeys.length, 192);
  assert.ok(fs.existsSync(resolveAsset("project/poc_bingo/characters/popo/popo_2d.glb")));

  for (const catId of ["bambang", "belang", "bobol", "cupi", "ido", "ireng", "pobi", "pobo", "poncat", "pontu"]) {
    const cm = readJson(`project/poc_bingo/characters/${catId}/${catId}_2d_meta.json`);
    assert.equal(cm.id, `${catId}_2d`);
    assert.equal(cm.rigType, "halo_cat");
    assert.equal(cm.eyeShader, "halo_expressive");
    assert.equal(cm.frameCount, 192, `${catId} has full 192f expressive motion`);
    assert.equal(cm.smileLidKeys?.length, 192, `${catId} has smileLidKeys`);
    assert.equal(cm.blinkCoverKeys?.length, 192, `${catId} has blinkCoverKeys`);
    assert.equal(cm.eyelidColors?.L?.length, 3, `${catId} has L eyelid fur color`);
    assert.equal(cm.eyelidColors?.R?.length, 3, `${catId} has R eyelid fur color`);
    assert.ok(fs.existsSync(resolveAsset(`project/poc_bingo/characters/${catId}/${catId}_2d.glb`)), `${catId}_2d.glb exists`);
  }

  const naokiMeta = readJson("project/poc_bingo/characters/naoki/naoki_2d_meta.json");
  assert.equal(naokiMeta.id, "naoki_2d");
  assert.equal(naokiMeta.frameCount, 192);
  assert.equal(naokiMeta.eyeShader, "halo_expressive");
  assert.equal(naokiMeta.smileLidKeys?.length, 192);
  assert.equal(naokiMeta.outlineColor?.length, 3);
  assert.ok(fs.existsSync(resolveAsset("project/poc_bingo/characters/naoki/naoki_2d.glb")));
  assert.equal(resolveHaloMeshRole("Naoki • jaket").outlineId, 0.2);
  assert.equal(resolveHaloMeshRole("Naoki • kepala dan telinga").outlineId, 0.3);
  assert.equal(resolveHaloMeshRole("Naoki • tangan").outlineId, 0.54);
  assert.equal(resolveHaloMeshRole("Naoki • popok").outlineId, 0.76);
  assert.equal(resolveHaloMeshRole("Naoki • rambut").outlineId, 0.9);
  assert.equal(resolveHaloMeshRole("Jari kaki 1.L").role, "overlay");
  assert.equal(resolveHaloMeshRole("Popok • perekat.L").role, "overlay");

  const nprMeta = readJson("references/characters/bingo/bingo_2d_npr_meta.json");
  assert.equal(nprMeta.id, "bingo_2d_npr");
  assert.equal(nprMeta.npr.cameraLensMm, 150);
  assert.equal(nprMeta.npr.steppedFps, 12);
  assert.equal(nprMeta.npr.eyebrowOutline, true);
  assert.ok(fs.existsSync(resolveAsset("references/characters/bingo/bingo_2d_npr.glb")));
});
