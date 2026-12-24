import { Euler, MathUtils, Quaternion } from "three";
import { BLUEY_POPO_SAMPLES, evaluateBlueyPopoScene } from "../bluey_popo_samples.js";

export const HALO_EXTRA_LIBRARIES = Object.freeze([
  {
    id: "halo_showcase_anims",
    path: "project/showcase/animations/halo_showcase_anims.glb",
    sha256: "de9d87e4a1a836c7b9e09facee18cb2868107eb017b6745c653eb84b1b28e3a2",
  },
  {
    id: "halo_dance_192",
    path: "project/showcase/animations/halo_dance_192_anims.glb",
    sha256: "dc0e15325de5194295507934bd658e874e5b77ea982077079a32ea86d6d147b9",
  },
  {
    id: "halo_retargeted_anims",
    path: "project/showcase/animations/halo_retargeted_anims.glb",
    sha256: "d2930ad2badee8f2d877f0437cf6a4e188b5255ea35d5293a0955296c2f3ebd0",
  },
  {
    id: "halo_meshy_all_anims",
    path: "project/showcase/animations/halo_meshy_all_anims.glb",
    sha256: "482d722df2858049372b2c11800992722e8ed18fcff5ee564bac3d772b49750c",
  },
]);

export const ARCHIVED_HALO_PACKS = new Set([
  "katalog200",
  "studi-gerak",
  "gerak-fisik",
  "gerak-kucing",
  "gerak-lari",
  "gerak-benda",
  "gerak-interaksi",
  "gerak-akting",
  "ekspresi-ekstrem",
]);

export const HALO_PACK_LABELS = Object.freeze({
  "studi-gerak": "Studi Gerak",
  "gerak-fisik": "Gerak Fisik",
  "gerak-kucing": "Gerak Kucing (Quadruped)",
  "gerak-lari": "Gerak Lari",
  "gerak-benda": "Gerak Benda (Properti)",
  "gerak-interaksi": "Gerak Interaksi (Pasangan)",
  "gerak-akting": "Gerak Akting",
  "ekspresi-ekstrem": "Ekspresi Ekstrem",
  mixamo: "Mixamo",
  katalog200: "Katalog 200",
  "kucing-cc0": "Kucing CC0 (Quadruped)",
  rubah: "Rubah (Quadruped)",
  monster: "Monster (Quadruped)",
  dance: "Dance",
  retargeted: "Meshy Retargeted (Halo)",
});

const BLUEY_MOUTH_MAP = Object.freeze({
  "Jaw Mid": "face.Jaw.Mid",
  "Jaw Open": "mouth.open",
  "Mouth A": "mouth.A",
  "Mouth I": "mouth.I",
  "Mouth U": "mouth.U",
  "Mouth E": "mouth.E",
  "Mouth O": "mouth.O",
  "Mouth MBP": "mouth.MBP",
  "Mouth FV": "mouth.FV",
  "Mouth SZ": "mouth.SZ",
  "Mouth L": "mouth.L",
  "Mouth TD": "mouth.TD",
  Smile: "mouth.smile",
  Grin: "face.Grin",
  Laugh: "mouth.laugh",
  Frown: "mouth.frown",
  Quiver: "face.Quiver",
  Snarl: "mouth.snarl",
  "Smirk.L": "face.Smirk.L",
  "Smirk.R": "face.Smirk.R",
});

const PAW_POSES = new Set(["Kepal", "Buka", "Tunjuk", "Genggam"]);

const clamp01 = x => Math.max(0, Math.min(1, x));

/**
 * Evaluates a BLUEY_POPO_SAMPLES entry at phase u01 in [0, 1] and maps it cleanly
 * onto any Halo cat actor's { rotations, controls, gaze } sample payload.
 */
export function buildBlueyActorSample(blueyId, phase01, availableControls) {
  const ev = evaluateBlueyPopoScene(blueyId, phase01, 3.6, { feel: false });
  const has = role => !availableControls || availableControls.has(role);
  const controls = {};
  const set = (role, val) => {
    if (has(role) && Number.isFinite(val)) controls[role] = clamp01(val);
  };

  for (const [key, val] of Object.entries(ev.mouth || {})) {
    const role = BLUEY_MOUTH_MAP[key];
    if (role && val > 1e-4) set(role, val);
  }
  for (const [pose, val] of Object.entries(ev.hand || {})) {
    if (!PAW_POSES.has(pose) || val <= 1e-4) continue;
    set(`paw.${pose}.L`, val);
    set(`paw.${pose}.R`, val);
  }

  const f = ev.face || {};
  if (f.eyesClosed > 0.5) {
    set("face.blink.L", 1);
    set("face.blink.R", 1);
  } else {
    const blinkL = clamp01(1 - (f.blinkTopL ?? 1));
    const blinkR = clamp01(1 - (f.blinkTopR ?? 1));
    if (blinkL > 1e-4) set("face.blink.L", blinkL);
    if (blinkR > 1e-4) set("face.blink.R", blinkR);
  }
  if ((f.squntL ?? 0) > 1e-4) set("face.Squint.L", f.squntL);
  if ((f.squntR ?? 0) > 1e-4) set("face.Squint.R", f.squntR);
  if ((f.browSadL ?? f.browSad ?? 0) > 1e-4) set("face.BrowInnerUp.L", f.browSadL ?? f.browSad);
  if ((f.browSadR ?? f.browSad ?? 0) > 1e-4) set("face.BrowInnerUp.R", f.browSadR ?? f.browSad);
  if ((f.browMadL ?? f.browMad ?? 0) > 1e-4) set("face.BrowAngry.L", f.browMadL ?? f.browMad);
  if ((f.browMadR ?? f.browMad ?? 0) > 1e-4) set("face.BrowAngry.R", f.browMadR ?? f.browMad);
  if ((f.browHappyL ?? f.browHappy ?? 0) > 1e-4) set("face.BrowOuterUp.L", f.browHappyL ?? f.browHappy);
  if ((f.browHappyR ?? f.browHappy ?? 0) > 1e-4) set("face.BrowOuterUp.R", f.browHappyR ?? f.browHappy);

  const rotations = {};
  for (const [boneName, deg] of Object.entries(ev.bones || {})) {
    if (!Array.isArray(deg) || deg.length < 3) continue;
    if (Math.abs(deg[0]) < 1e-4 && Math.abs(deg[1]) < 1e-4 && Math.abs(deg[2]) < 1e-4) continue;
    rotations[boneName] = new Quaternion().setFromEuler(new Euler(
      MathUtils.degToRad(deg[0] || 0),
      MathUtils.degToRad(deg[1] || 0),
      MathUtils.degToRad(deg[2] || 0),
      "ZYX",
    ));
  }

  const gx = Math.max(-1, Math.min(1, (f.eyeLookX ?? 0) / 0.055));
  const gy = Math.max(-1, Math.min(1, (f.eyeLookY ?? 0) / 0.045));
  return { rotations, controls, gaze: [gx, gy] };
}

export function canonicalMotionKey(name) {
  if (!name) return "";
  return String(name).replace(/^AN_HaloRetarget_/, "");
}

function formatRetargetTitle(name) {
  return name
    .replace(/^AN_HaloRetarget_(MESHY_|AN_Mixamo_)?/, "")
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
}

const CURATED_MESHY_SET = new Set([
  "MESHY_Cheer_with_Both_Hands_Up", "MESHY_Talk_with_Hands_Open", "MESHY_Talk_with_Left_Hand_Raised",
  "MESHY_Talk_Passionately", "MESHY_Stand_Talking_Angry", "MESHY_Happy_Sway_Standing",
  "MESHY_Stand_and_Chat", "MESHY_Arise", "MESHY_Look_Around_Dumbfounded", "MESHY_Stand_Dodge",
  "MESHY_Confused_Scratch", "AN_Mixamo_MacarenaDance", "AN_Mixamo_GangnamStyle",
  "MESHY_Gangnam_Groove", "MESHY_Joyful_Dance_with_Hand_Sway", "MESHY_Bubble_Dance",
  "MESHY_Stand_Wave_and_Sit_Down", "MESHY_Push_Forward_and_Stop", "MESHY_Long_Breathe_and_Look_Around",
  "MESHY_Walking", "MESHY_Funky_Walk", "MESHY_Backflip_inplace", "MESHY_Stand_Up1",
  "MESHY_Sit_Thumbs_Up_Right", "AN_Mixamo_Idle16",
]);

export function buildNaokiCatalogOptions(actor, quickPresets = [], danceExpressionFn = null, studyItems = []) {
  const items = [];
  for (const st of studyItems) {
    items.push({ ...st, id: st.name, canonicalKey: `naoki:${st.name}`, group: "Studi Ekspresi Naoki", pack: "naoki_study" });
  }
  const CURATED_SET = CURATED_MESHY_SET;
  for (const clip of actor.clips) {
    const key = canonicalMotionKey(clip.name);
    let group = "Meshy · Semua";
    let tag = "Meshy";
    if (CURATED_SET.has(clip.name)) {
      group = "Meshy / Mixamo · Pilihan";
      tag = clip.name.startsWith("AN_Mixamo_") ? "Mixamo" : "Meshy";
    } else if (clip.name.startsWith("AN_Mixamo_")) {
      group = "Mixamo · Semua";
      tag = "Mixamo";
    } else if (clip.name.startsWith("AN_Popo_")) {
      group = "Monster";
      tag = "Monster";
    }
    const nice = clip.name.replace(/^(MESHY_|AN_Mixamo_|AN_Popo_)/, "").replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
    items.push({
      id: clip.name,
      canonicalKey: key,
      name: `${nice} (${tag})`,
      rawName: clip.name,
      group,
      pack: group,
      duration: clip.duration || 2,
      frame: t => ({
        clip: clip.index,
        time: t * clip.duration,
        ...(danceExpressionFn && clip.adaptArms ? danceExpressionFn(t, clip.duration) : {}),
      }),
    });
  }
  for (const preset of quickPresets) {
    items.push({ ...preset, id: preset.name, canonicalKey: `preset:${preset.name}`, group: "Uji Cepat Rig", pack: "preset" });
  }
  return items;
}

/**
 * Builds the unified grouped catalog options for any Halo cat in preview.html,
 * matching showcase-karakter.html categories & titles:
 * 154 Halo showcase clips + 1 Dance 192f + 115 Bluey samples + 25 Meshy retargeted clips + 4 quick rig tests.
 */
export function buildHaloCatalogOptions(actor, profile, manifest, quickPresets = [], options = {}) {
  const includeArchived = Boolean(options?.includeArchived);
  const controlsSet = new Set(Object.keys(profile?.controls ?? {}));
  const clipByName = new Map(actor.clips.map(c => [c.name, c]));
  const items = [];
  const usedClips = new Set();

  // 1. Active Halo showcase clips (archived legacy packs skipped by default)
  for (const entry of manifest?.haloClips ?? []) {
    if (!includeArchived && ARCHIVED_HALO_PACKS.has(entry.pack)) continue;
    const clip = clipByName.get(entry.action);
    if (!clip) continue;
    usedClips.add(clip.name);
    const group = HALO_PACK_LABELS[entry.pack] || entry.category || "Halo";
    const tag = entry.soloClean === false ? " · [Properti/Pasangan]" : "";
    items.push({
      id: entry.action,
      canonicalKey: canonicalMotionKey(entry.action),
      name: `${entry.title || entry.action}${tag}`,
      rawName: entry.action,
      group,
      pack: entry.pack || "halo",
      soloClean: entry.soloClean !== false,
      duration: clip.duration || entry.durationSec || 2,
      frame: t => ({ clip: clip.index, time: t * (clip.duration || 1) }),
    });
  }

  // 2. Dance 192f (AN_Popo_Expressive_Baked from halo_dance_192_anims.glb)
  const danceClip = clipByName.get("AN_Popo_Expressive_Baked");
  if (danceClip) {
    usedClips.add(danceClip.name);
    items.push({
      id: "DANCE_192",
      canonicalKey: "DANCE_192",
      name: "Dance 192f (Ekspresif)",
      rawName: danceClip.name,
      group: HALO_PACK_LABELS.dance,
      pack: "dance",
      soloClean: true,
      duration: danceClip.duration || 8,
      frame: t => ({ clip: danceClip.index, time: t * danceClip.duration }),
    });
  }

  // 3. Curated 25 Meshy / Mixamo Retargeted clips
  for (const clip of actor.clips) {
    if (usedClips.has(clip.name)) continue;
    const key = canonicalMotionKey(clip.name);
    if (clip.libraryId === "halo_retargeted_anims" || (clip.libraryId === "halo_meshy_all_anims" && CURATED_MESHY_SET.has(key))) {
      usedClips.add(clip.name);
      items.push({
        id: clip.name,
        canonicalKey: key,
        name: `${formatRetargetTitle(clip.name)} (${clip.name.includes("AN_Mixamo_") ? "Mixamo" : "Meshy"})`,
        rawName: clip.name,
        group: "Meshy / Mixamo · Pilihan",
        pack: "retargeted",
        soloClean: true,
        duration: clip.duration || 2,
        frame: t => ({ clip: clip.index, time: t * clip.duration }),
      });
    }
  }

  // 3b. Remaining Meshy / Mixamo Retargeted clips from full 688-clip pack (halo_meshy_all_anims.glb)
  for (const clip of actor.clips) {
    if (usedClips.has(clip.name)) continue;
    if (clip.libraryId === "halo_meshy_all_anims" || clip.name.startsWith("AN_HaloRetarget_")) {
      usedClips.add(clip.name);
      const tag = clip.name.includes("AN_Mixamo_") ? "Mixamo" : clip.name.includes("AN_Popo_") ? "Monster" : "Meshy";
      items.push({
        id: clip.name,
        canonicalKey: canonicalMotionKey(clip.name),
        name: `${formatRetargetTitle(clip.name)} (${tag})`,
        rawName: clip.name,
        group: tag === "Mixamo" ? "Mixamo · Semua" : tag === "Monster" ? "Monster (Retarget)" : "Meshy · Semua",
        pack: "retargeted_all",
        soloClean: true,
        duration: clip.duration || 2,
        frame: t => ({ clip: clip.index, time: t * clip.duration }),
      });
    }
  }

  // 4. All 115 Bluey expressive samples (BLUEY_POPO_SAMPLES)
  for (const s of BLUEY_POPO_SAMPLES) {
    items.push({
      id: `BLUEY_${s.id}`,
      canonicalKey: `BLUEY_${s.id}`,
      name: s.title,
      rawName: `BLUEY_${s.id}`,
      group: `Bluey · ${s.category}`,
      pack: "bluey",
      soloClean: true,
      duration: 3.6,
      frame: t => buildBlueyActorSample(s.id, t, controlsSet),
    });
  }

  // 5. Quick rig presets (Senyum, Ragu, Kedip, Tertawa)
  for (const preset of quickPresets) {
    items.push({ ...preset, id: preset.name, canonicalKey: `preset:${preset.name}`, group: "Uji Cepat Rig", pack: "preset", soloClean: true });
  }

  return items;
}
