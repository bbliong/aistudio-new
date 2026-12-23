/**
 * Scans all active production animation libraries (halo_showcase_anims, halo_face_anims,
 * naoki_meshy_raw_anims, and naoki internal 14 clips) directly from GLB binary accessors,
 * classifies all clips into the 10 production acting categories, measures real root displacement
 * & loopability, flags Halo quadruped clips, attaches FBX provenance, and writes
 * `production/registry/motion-library.json`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { loadGlb } from "./glb.mjs";
import { roster, sha256 } from "./workspace.mjs";

const FACE_RE = /^(Brow|Ear|EarTip|Gaze|Eyelid|Lid|Eye|Pupil|Mouth|Jaw|Snout|SM_Rongga|Rongga|Alis|Blush|Lash|Mulut|Hidung|Kilau)/i;
const ROOT_RE = /^(Root|Hips|mixamorig:Hips)$/i;
const QUADRUPED_HALO_RE = /^AN_Popo_(idle|walk|run|sit|trot|gallop|crawl|stalk|pounce|groom|scratch|stretch_cat)$/i;

const MIXAMO_FBX_DIR = "blender/library/motion-library/mixamo";
const DEFAULT_FBX = {
  halo_showcase_anims: "project/showcase/animations/halo_animations_all.fbx",
  halo_face_anims: "project/showcase/animations/halo_face_expressions.fbx",
  halo_retargeted_anims: "project/showcase/animations/naoki_animations_all.fbx",
  naoki_meshy_raw_anims: "project/showcase/animations/naoki_animations_all.fbx",
  naoki_internal: "production/candidates/naoki/r002/Naoki.blend",
};

const NEXT_COMPAT = {
  locomotion: ["locomotion", "transition", "reaction", "interaction", "dialogue"],
  dialogue: ["dialogue", "reaction", "emotional", "transition"],
  reaction: ["reaction", "emotional", "dialogue", "locomotion", "physical_comedy"],
  emotional: ["emotional", "dialogue", "reaction", "transition"],
  interaction: ["interaction", "reaction", "dialogue", "transition"],
  physical_comedy: ["reaction", "transition", "emotional", "locomotion"],
  cat_behavior: ["cat_behavior", "transition", "locomotion", "reaction"],
  dance: ["dance", "reaction", "emotional", "transition"],
  transition: ["locomotion", "dialogue", "interaction", "emotional", "dance"],
  secondary_motion: ["locomotion", "dialogue", "emotional", "reaction"],
};

function classifyClip(name, libraryId) {
  const n = name.toLowerCase();
  if (libraryId === "halo_face_anims" || /^face_/.test(n)) {
    return { category: "emotional", layer: "face", mask: "face", stance: "face_only" };
  }
  if (/dance|macarena|gangnam|salsa|hip_?hop|boogie|ballet|breakdance|twerk|twist|samba|rumba|belly|groove|joget|sway.*arm|high_arm_sway/.test(n)) {
    return { category: "dance", layer: "body", mask: "all", stance: "biped" };
  }
  if (/pounce|groom|stalk|scratch|meow|paw_lick|cat_|quad|trot|gallop/.test(n) || QUADRUPED_HALO_RE.test(name)) {
    return { category: "cat_behavior", layer: "body", mask: "all", stance: QUADRUPED_HALO_RE.test(name) ? "quadruped" : "biped" };
  }
  if (/walk|run|sprint|jog|crawl|sneak|march|stride|chase|climb|swim|tiptoe|patrol|skip/.test(n)) {
    return { category: "locomotion", layer: "body", mask: "all", stance: /crawl/.test(n) ? "prone" : "biped" };
  }
  if (/slip|fall|tumble|trip|stumble|bounce|knock|bonk|dizzy|flop|collapse|roll|cartwheel|backflip|jump|leap|hop/.test(n)) {
    return { category: "physical_comedy", layer: "body", mask: "all", stance: "biped" };
  }
  if (/talk|speak|explain|ask|whisper|argue|present|cheer|shout|call|yell|sing|phone|read|lecture|table_hold_talk|point/.test(n)) {
    return { category: "dialogue", layer: "body", mask: "all", stance: "biped" };
  }
  if (/hug|push|pull|give|take|grab|carry|hold|lift|throw|catch|kick|punch|slap|handshake|wave|high_?five|bow|pet|scoop|eat|drink|cook|open|close|pick/.test(n)) {
    return { category: "interaction", layer: "body", mask: "all", stance: "biped" };
  }
  if (/sit|chair|stand_?up|get_?up|kneel|crouch|turn|back_to_side|pivot|stop|lay|lie|sleep|wake|enter|exit/.test(n)) {
    const stance = /sit|chair/.test(n) ? "seated" : /lay|lie|sleep/.test(n) ? "prone" : "biped";
    return { category: "transition", layer: "body", mask: "all", stance };
  }
  if (/surprise|shock|startle|glance|look|confuse|skeptic|wonder|curious|react|flinch|dodge|gasp|uh_oh/.test(n)) {
    return { category: "reaction", layer: "body", mask: "all", stance: "biped" };
  }
  if (/cry|laugh|shy|angry|sad|pout|fear|happy|smile|jahil|excited|bored|smug|proud|nervous|starstruck|relief|celebrat|victory|defeat|ex_/.test(n)) {
    return { category: "emotional", layer: libraryId === "naoki_internal" ? "full" : "body", mask: "all", stance: "biped" };
  }
  if (/idle|breath|sway|wait|rest|relax|fidget/.test(n)) {
    return { category: "secondary_motion", layer: "body", mask: "all", stance: "biped" };
  }
  return { category: "dialogue", layer: "body", mask: "all", stance: "biped" };
}

function inferEmotions(name) {
  const n = name.toLowerCase();
  const tags = [];
  if (/happy|laugh|smile|cheer|excited|celebrat|victory|dance|joy|present|thumbs_up/.test(n)) tags.push("happy");
  if (/sad|cry|pout|defeat|slump|please|lonely|shy/.test(n)) tags.push("sad");
  if (/shy|nervous|hesitat|bashful/.test(n)) tags.push("shy");
  if (/angry|mad|fight|punch|kick|snarl|crossed|argue/.test(n)) tags.push("angry");
  if (/surprise|shock|fear|scared|panic|startle|gasp/.test(n)) tags.push("surprised");
  if (/jahil|smug|sly|cheeky|mischief|tease/.test(n)) tags.push("playful");
  if (/sleep|tired|bored|relax|calm|sit|idle|sway/.test(n)) tags.push("calm");
  if (!tags.length) tags.push("neutral");
  return tags;
}

function resolveFbxSource(name, libraryId) {
  if (libraryId === "naoki_meshy_raw_anims" && name.startsWith("AN_Mixamo_")) {
    const base = name.replace(/^AN_Mixamo_/, "");
    const candidates = [
      `${MIXAMO_FBX_DIR}/${base}.fbx`,
      `${MIXAMO_FBX_DIR}/${base.replace(/([a-z])([A-Z])/g, "$1_$2")}.fbx`,
    ];
    for (const c of candidates) if (existsSync(resolve(c))) return c;
  }
  return DEFAULT_FBX[libraryId] ?? null;
}

function readAccessorFloats(doc, bin, idx) {
  const a = doc.accessors[idx];
  const bv = doc.bufferViews[a.bufferView];
  const stride = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type] ?? 1;
  const start = bin.byteOffset + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return { count: a.count, stride, array: new Float32Array(bin.buffer, start, a.count * stride) };
}

function scanLibrary(libraryId, family, glbSpec, retargetTelemetry = {}) {
  const { doc, bin } = loadGlb(glbSpec);
  const nodeNames = (doc.nodes ?? []).map((n) => n.name ?? "");
  const clips = [];

  for (let i = 0; i < (doc.animations ?? []).length; i++) {
    const anim = doc.animations[i];
    const name = anim.name || `${libraryId}_${i}`;
    let duration = 0;
    let rootDispXZ = 0;
    let maxEndDelta = 0;
    let validTracks = true;
    const activeNodes = new Set();

    for (const ch of anim.channels ?? []) {
      const samp = anim.samplers[ch.sampler];
      const tAcc = readAccessorFloats(doc, bin, samp.input);
      const vAcc = readAccessorFloats(doc, bin, samp.output);
      if (!tAcc.count || !vAcc.count) { validTracks = false; continue; }
      const tEnd = tAcc.array[tAcc.count - 1];
      if (Number.isFinite(tEnd) && tEnd > duration) duration = tEnd;
      const nodeName = nodeNames[ch.target.node] ?? "";
      const s = vAcc.stride;
      const nKeys = tAcc.count;
      // Check if track actually varies
      let varies = false;
      for (let k = 1; k < nKeys; k++) {
        for (let c = 0; c < s; c++) {
          if (Math.abs(vAcc.array[k * s + c] - vAcc.array[c]) > 1e-4) { varies = true; break; }
        }
        if (varies) break;
      }
      if (varies) {
        activeNodes.add(nodeName);
        let dEnd = 0;
        for (let c = 0; c < s; c++) {
          dEnd = Math.max(dEnd, Math.abs(vAcc.array[(nKeys - 1) * s + c] - vAcc.array[c]));
        }
        if (ch.target.path === "rotation" && dEnd > maxEndDelta) maxEndDelta = dEnd;
        if (ch.target.path === "translation" && ROOT_RE.test(nodeName)) {
          const dx = vAcc.array[(nKeys - 1) * 3] - vAcc.array[0];
          const dz = vAcc.array[(nKeys - 1) * 3 + 2] - vAcc.array[2];
          rootDispXZ = Math.max(rootDispXZ, Math.hypot(dx, dz));
        }
      }
    }

    const meta = classifyClip(name, libraryId);
    const hasNonFaceTracks = (anim.channels ?? []).some((c) => c.target.path !== "weights" && !FACE_RE.test(nodeNames[c.target.node] ?? ""));
    const loopable = maxEndDelta < 0.08 && rootDispXZ < 0.15;
    const startPoseTag = meta.stance === "seated" ? "seated" : meta.stance === "prone" ? "prone" : meta.stance === "quadruped" ? "quadruped" : "standing";
    const endPoseTag = startPoseTag;
    const rootMode = rootDispXZ > 0.25 ? "in_place" : "clip_root";
    const status = !validTracks ? "repair" : (meta.stance === "quadruped" ? "unreviewed" : "approved");
    const footActive = [...activeNodes].some((nn) => /foot|shin|leg/i.test(nn));
    const measured = retargetTelemetry[name]?.footContact ?? null;
    const footContact = measured
      ? {
          hasFootPlant: Boolean(measured.hasFootPlant),
          groundedRatio: measured.groundedRatio,
          minFootZ: measured.minFootZ,
          source: "blender_retarget_measured",
        }
      : {
          hasFootPlant: meta.stance === "biped" && !/jump|leap|backflip|swim|fly|fall/i.test(name),
          groundedRatio: meta.stance === "face_only" ? 1.0 : (!footActive ? 1.0 : (/jump|leap|backflip|swim/i.test(name) ? 0.35 : 0.85)),
          source: "glb_track_inferred",
        };

    clips.push({
      id: `${libraryId}:${name}`,
      family,
      library: libraryId,
      sourceIndex: i,
      sourceName: name,
      durationSec: Number(duration.toFixed(4)),
      trackCount: (anim.channels ?? []).length,
      activeJointCount: activeNodes.size,
      category: meta.category,
      layer: meta.layer,
      mask: meta.mask,
      requiresFaceMask: libraryId === "halo_face_anims" && hasNonFaceTracks,
      stance: meta.stance,
      rootMotionMeters: Number(rootDispXZ.toFixed(4)),
      rootMode,
      loopable,
      footContact,
      startPoseTag,
      endPoseTag,
      emotions: inferEmotions(name),
      compatibleNext: NEXT_COMPAT[meta.category] ?? ["transition"],
      fbxSource: resolveFbxSource(name, libraryId),
      status,
    });
  }
  return clips;
}

const naokiProfile = JSON.parse(readFileSync(resolve("production/candidates/naoki/r002/profile.json"), "utf8"));
const retargetPath = "project/showcase/animations/halo_retargeted_anims.glb";
const retargetReportPath = resolve("production/registry/halo-retargeted-report.json");
const retargetTelemetry = existsSync(retargetReportPath)
  ? Object.fromEntries(JSON.parse(readFileSync(retargetReportPath, "utf8")).clips.map((c) => [c.name, c]))
  : {};
const retargetClips = existsSync(resolve(retargetPath))
  ? scanLibrary(
      "halo_retargeted_anims",
      "halo_cat",
      { path: retargetPath, sha256: sha256(readFileSync(resolve(retargetPath))) },
      retargetTelemetry,
    )
  : [];

const allClips = [
  ...scanLibrary("naoki_internal", "mixamo_multi", { path: naokiProfile.asset.glb, sha256: naokiProfile.asset.sha256 }),
  ...scanLibrary("halo_showcase_anims", "halo_cat", roster.libraries.halo_showcase_anims),
  ...scanLibrary("halo_face_anims", "halo_cat", roster.libraries.halo_face_anims),
  ...retargetClips,
  ...scanLibrary("naoki_meshy_raw_anims", "mixamo_multi", roster.libraries.naoki_meshy_raw_anims),
];

const summary = { total: allClips.length, byLibrary: {}, byCategory: {}, byStance: {} };
for (const c of allClips) {
  summary.byLibrary[c.library] = (summary.byLibrary[c.library] ?? 0) + 1;
  summary.byCategory[c.category] = (summary.byCategory[c.category] ?? 0) + 1;
  summary.byStance[c.stance] = (summary.byStance[c.stance] ?? 0) + 1;
}

const outPath = resolve("production/registry/motion-library.json");
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify({
  contractVersion: "1.0",
  generatedAt: "2026-12-23T13:25:00+07:00",
  summary,
  clips: allClips,
}, null, 2) + "\n");

console.log("Curated motion library written:", outPath);
console.log("Summary:", summary);
