/**
 * Pure, DOM-free pre-render scene geometry, framing, caption-band, and overlap checker.
 * Catches empty shots, clipped/offscreen faces, caption collisions, and actor stacking
 * before full MP4 rendering runs.
 */
import { evaluateCaptionsAtTime } from "./captions.js";
import { createMultiRigEvaluators, evaluateCutCamera, resolveActiveCut } from "./multi_rig.js";

function toScreenPoint(worldX, worldY, cam, W, H) {
  return {
    x: (worldX - cam.focusX) * cam.zoom + W * 0.5,
    y: (worldY - cam.focusY) * cam.zoom + H * 0.5,
  };
}

/**
 * Evaluate sampled frames across `sceneConfig` and return structured framing/overlap findings.
 */
export function checkSceneGeometry(
  sceneConfig,
  charConfigsByPath = {},
  { stepSec = 0.25, minActorSeparationPx = 88 } = {},
) {
  if (!sceneConfig || sceneConfig.mode !== "multi_rig") {
    return {
      ok: true,
      summary: { checkedFrames: 0, emptyShots: 0, outOfFrame: 0, captionCollisions: 0, overlaps: 0 },
      issues: [],
    };
  }

  const W = sceneConfig.width || 1920;
  const H = sceneConfig.height || 1080;
  const fps = sceneConfig.fps || 30;
  const duration = (sceneConfig.frameCount || 300) / fps;
  const evalCast = createMultiRigEvaluators(sceneConfig, charConfigsByPath);

  const timesSet = new Set();
  for (let t = 0; t <= duration + 1e-6; t += Math.max(0.05, stepSec)) {
    timesSet.add(Number(Math.min(duration, t).toFixed(4)));
  }
  for (const f of sceneConfig.qaFrames ?? []) {
    timesSet.add(Number(Math.min(duration, Math.max(0, (f - 1) / fps)).toFixed(4)));
  }
  const times = [...timesSet].sort((a, b) => a - b);

  const defById = new Map((sceneConfig.actors ?? []).map((d) => [d.id, d]));
  const issues = [];
  const seenKey = new Set();

  const pushIssue = (kind, cutId, t, message, dedupeKey) => {
    const key = `${kind}:${cutId}:${dedupeKey}`;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    issues.push({ kind, cutId, t: Number(t.toFixed(2)), frame: Math.round(t * fps) + 1, message });
  };

  for (const t of times) {
    const cut = resolveActiveCut(t, sceneConfig);
    const cutId = cut?.id || "root";
    const cam = evaluateCutCamera(t, cut, W, H);
    const activeActors = evalCast(t);

    if (activeActors.length === 0 && !cut?.allowEmpty && !sceneConfig.allowEmpty) {
      pushIssue("EMPTY_SHOT", cutId, t, `Shot kosong tanpa aktor pada t=${t.toFixed(2)}s`, "empty");
      continue;
    }

    const cap = evaluateCaptionsAtTime(t, sceneConfig);
    const capBandTop = cap ? H * (cap.yRatio - 0.055) : null;
    const capBandBot = cap ? H * (cap.yRatio + 0.055) : null;

    const screenBoxes = [];
    for (const a of activeActors) {
      const def = defById.get(a.id) || {};
      const ps = a.pathState;
      const approxHeightWorldPx = a.poseState?.height ? a.poseState.height : W * 0.34;
      const headWorldY = ps.y - approxHeightWorldPx * 0.80 * (ps.scale ?? 1);
      const footScr = toScreenPoint(ps.x, ps.y, cam, W, H);
      const headScr = toScreenPoint(ps.x, headWorldY, cam, W, H);

      if (!def.allowOffscreen) {
        const marginX = W * 0.04;
        const marginY = H * 0.04;
        if (
          headScr.x < -marginX ||
          headScr.x > W + marginX ||
          headScr.y < -marginY ||
          headScr.y > H + marginY
        ) {
          pushIssue(
            "OUT_OF_FRAME",
            cutId,
            t,
            `Kepala ${a.id} keluar area layar (${Math.round(headScr.x)}, ${Math.round(headScr.y)}) pada t=${t.toFixed(2)}s`,
            a.id,
          );
        }
      }

      if (cap && cap.words.length > 0 && !def.allowCaptionOverlap) {
        if (headScr.y >= capBandTop && headScr.y <= capBandBot && headScr.x >= W * 0.1 && headScr.x <= W * 0.9) {
          pushIssue(
            "CAPTION_COLLISION",
            cutId,
            t,
            `Wajah ${a.id} berada di zona caption (${Math.round((headScr.y / H) * 100)}% H) pada t=${t.toFixed(2)}s`,
            a.id,
          );
        }
      }

      screenBoxes.push({ id: a.id, depth: a.depth || "front", def, x: footScr.x, y: footScr.y });
    }

    for (let i = 0; i < screenBoxes.length; i++) {
      for (let j = i + 1; j < screenBoxes.length; j++) {
        const A = screenBoxes[i];
        const B = screenBoxes[j];
        if (A.depth !== B.depth || A.def.allowOverlap || B.def.allowOverlap) continue;
        const dx = Math.abs(A.x - B.x);
        const dy = Math.abs(A.y - B.y);
        if (dx < minActorSeparationPx && dy < 70) {
          pushIssue(
            "ACTOR_OVERLAP",
            cutId,
            t,
            `${A.id} & ${B.id} terlalu berdekatan (${Math.round(dx)}px horizontal) di depth ${A.depth}`,
            `${A.id}_${B.id}`,
          );
        }
      }
    }
  }

  const countKind = (kind) => issues.filter((i) => i.kind === kind).length;
  return {
    ok: issues.length === 0,
    summary: {
      checkedFrames: times.length,
      emptyShots: countKind("EMPTY_SHOT"),
      outOfFrame: countKind("OUT_OF_FRAME"),
      captionCollisions: countKind("CAPTION_COLLISION"),
      overlaps: countKind("ACTOR_OVERLAP"),
    },
    issues,
  };
}
