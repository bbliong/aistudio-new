import { auditClip, indexedClips, retargetClip } from "./indexed-clips.js";

const VALID_STATUSES = new Set(["unreviewed", "approved", "repair", "incompatible"]);

const DEFAULT_FBX_SOURCES = {
  halo_showcase_anims: "project/showcase/animations/halo_animations_all.fbx",
  halo_face_anims: "project/showcase/animations/halo_face_expressions.fbx",
  naoki_meshy_raw_anims: "project/showcase/animations/naoki_animations_all.fbx",
};

const MIXAMO_FBX_MAP = {
  AN_Mixamo_Walk: "blender/library/motion-library/mixamo/Walking.fbx",
  AN_Mixamo_Run: "blender/library/motion-library/mixamo/Running.fbx",
  AN_Mixamo_SadWalk: "blender/library/motion-library/mixamo/Sad_Walk.fbx",
  AN_Mixamo_Sitting: "blender/library/motion-library/mixamo/Sitting_Idle.fbx",
  AN_Mixamo_LookAround: "blender/library/motion-library/mixamo/Looking_Around.fbx",
  AN_Mixamo_Talk: "blender/library/motion-library/mixamo/Talking.fbx",
  AN_Mixamo_HeadNod: "blender/library/motion-library/mixamo/Head_Nod_Yes.fbx",
};

/**
 * Normalizes a character's clips.json into CONTRACT.md §3 curated entries with explicit
 * source library, FBX provenance, layer, channel mask, rootMode, contactWindows, and approval status.
 */
export function curateClipIndex(clipIndexJson) {
  const entries = clipIndexJson?.clips ?? [];
  const defaultRig = clipIndexJson?.characterId === "naoki" ? "mixamo_multi" : "halo_cat";
  return entries.map((entry, idx) => {
    const library = entry.library ?? entry.libraryId ?? "internal";
    const sourceName = entry.sourceName ?? entry.name ?? entry.id;
    const rawLayer = entry.layer ?? (library === "halo_face_anims" ? "face" : "body");
    const mask = library === "halo_face_anims" || entry.mask === "face_only" || rawLayer === "face"
      ? "face"
      : entry.mask ?? "all";
    const fbxSource = entry.fbxSource
      ?? MIXAMO_FBX_MAP[sourceName]
      ?? DEFAULT_FBX_SOURCES[library]
      ?? null;
    return {
      id: entry.id,
      library,
      libraryId: library,
      sourceIndex: entry.sourceIndex ?? entry.clipIndex ?? idx,
      sourceName,
      duration: entry.duration ?? entry.durationSec ?? 0,
      durationSec: entry.durationSec ?? entry.duration ?? 0,
      rig: entry.rig ?? defaultRig,
      tracks: entry.tracks ?? entry.channels ?? 0,
      layer: mask === "face" ? "face" : rawLayer,
      mask,
      rootMode: entry.rootMode ?? "in_place",
      loop: Boolean(entry.loop),
      contactWindows: entry.contactWindows ?? [],
      markers: entry.markers ?? {},
      role: entry.role ?? null,
      status: entry.status ?? "unreviewed",
      reason: entry.reason ?? entry.notes ?? "",
      fbxSource,
      adaptArms: Boolean(entry.adaptArms),
    };
  });
}

/**
 * Audits a character's curated clip index for duplicate IDs, invalid statuses,
 * missing source metadata, or unmasked halo_face_anims entries.
 */
export function auditClipIndex(clipIndexJson) {
  const curated = curateClipIndex(clipIndexJson);
  const issues = [];
  const ids = new Set();
  for (const item of curated) {
    if (!item.id || !item.library || !item.sourceName) {
      issues.push({ id: item.id, kind: "missing_source_metadata" });
    }
    if (ids.has(item.id)) issues.push({ id: item.id, kind: "duplicate_clip_id" });
    ids.add(item.id);
    if (!VALID_STATUSES.has(item.status)) {
      issues.push({ id: item.id, kind: "invalid_status", status: item.status });
    }
    if (item.library === "halo_face_anims" && item.mask !== "face") {
      issues.push({ id: item.id, kind: "unmasked_face_library" });
    }
    if (item.library !== "internal" && !item.fbxSource) {
      issues.push({ id: item.id, kind: "missing_fbx_provenance" });
    }
  }
  return { ok: issues.length === 0, count: curated.length, curated, issues };
}

/**
 * Loads and retargets curated external library clips for a character profile,
 * auditing every clip, enforcing face-channel masking on halo_face_anims, and recording discarded tracks.
 */
export async function loadCuratedClips(loader, profile, clipIndexJson, loadVerifiedGlb, { includeUnreviewed = false, targetDoc = null } = {}) {
  const curated = curateClipIndex(clipIndexJson).filter(
    (c) => c.library !== "internal" && (includeUnreviewed || c.status === "approved"),
  );
  const targets = new Map(Object.values(profile.joints).map((refs) => [refs[0].sourceName, refs]));
  const byLib = new Map();
  for (const item of curated) {
    if (!byLib.has(item.library)) byLib.set(item.library, []);
    byLib.get(item.library).push(item);
  }
  const extra = [];
  const discardedReport = [];
  const audits = [];
  for (const [libraryId, items] of byLib.entries()) {
    const lib = profile.libraries.find((l) => l.id === libraryId);
    if (!lib) throw new Error(`Missing library ${libraryId} in profile ${profile.characterId}`);
    const source = await loadVerifiedGlb(loader, lib.path, lib.sha256);
    const sourceNodeNames = source.parser.json.nodes.map((n) => n.name ?? "");
    const wanted = new Set(items.map((i) => i.sourceName));
    const parsed = await indexedClips(source.parser, (c) => wanted.has(c.name));
    const byName = new Map(parsed.map((c) => [c.name, c]));
    for (const item of items) {
      const clip = byName.get(item.sourceName);
      if (!clip) throw new Error(`Missing clip ${item.sourceName} in ${libraryId}`);
      const audit = auditClip(clip, sourceNodeNames);
      audits.push({ id: item.id, library: libraryId, ...audit });
      const retargeted = retargetClip(clip, sourceNodeNames, targets, {
        mask: item.mask,
        adaptArms: item.adaptArms,
        rootMode: item.rootMode,
        sourceDoc: source.parser.json,
        targetDoc,
      });
      if (retargeted.discarded.length) {
        discardedReport.push({
          id: item.id,
          library: libraryId,
          mask: item.mask,
          discardedCount: retargeted.discarded.length,
          discarded: retargeted.discarded,
        });
      }
      extra.push({
        ...retargeted,
        id: item.id,
        libraryId,
        layer: item.layer,
        role: item.role,
        fbxSource: item.fbxSource,
      });
    }
  }
  extra.discardedReport = discardedReport;
  extra.audits = audits;
  return extra;
}

/**
 * Queries the full curated production motion library (`production/registry/motion-library.json`)
 * by character family, acting category, stance (default excluding quadruped for bipedal scenes),
 * emotion tag, layer/mask, and loopability.
 */
export function queryMotionLibrary(motionLibraryJson, {
  family = null,
  library = null,
  category = null,
  stance = null,
  excludeQuadruped = true,
  emotion = null,
  layer = null,
  loopable = null,
  status = "approved",
} = {}) {
  const clips = motionLibraryJson?.clips ?? [];
  return clips.filter((c) => {
    if (family && c.family !== family) return false;
    if (library && c.library !== library) return false;
    if (category && c.category !== category) return false;
    if (stance && c.stance !== stance) return false;
    if (excludeQuadruped && c.stance === "quadruped") return false;
    if (layer && c.layer !== layer) return false;
    if (loopable != null && Boolean(c.loopable) !== Boolean(loopable)) return false;
    if (status && c.status !== status) return false;
    if (emotion && !(c.emotions ?? []).includes(emotion)) return false;
    return true;
  });
}
