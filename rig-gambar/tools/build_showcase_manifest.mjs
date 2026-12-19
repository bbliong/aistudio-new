/**
 * Build `shared/animations/showcase_all_manifest.json` for `showcase-karakter.html`
 * covering all animations embedded directly inside each character's 1 unified GLB:
 *   - 11 Halo cats (`*_showcase.glb`): 276 clips (Halo 71 + Ekstrem 5 + Mixamo 30 + Katalog200 150 + M2M 20)
 *   - Naoki (`naoki_remesh.glb`): 327 clips (Halo retargets 71 + Ekstrem 5 + Dance/Mouth 2 + Mixamo 30+39 + K200 100 + M2M 70 + ActorCore 10)
 */

import fs from "node:fs";
import path from "node:path";
import { read } from "./ido-meshy/glb.mjs";

const json = (rel) => JSON.parse(fs.readFileSync(rel, "utf8"));
const titleFromId = (s) => s.replace(/^[A-Za-z0-9]+_/, "").replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase());

function animDurations(glbPath) {
  const { doc, array } = read(glbPath);
  const map = new Map();
  for (const a of doc.animations || []) {
    let maxT = 0;
    for (const s of a.samplers || []) {
      const acc = doc.accessors[s.input];
      if (acc?.max?.length) maxT = Math.max(maxT, acc.max[0]);
      else {
        const arr = array(s.input);
        if (arr.length) maxT = Math.max(maxT, arr[arr.length - 1]);
      }
    }
    map.set(a.name, Number(maxT.toFixed(3)) || 1.0);
  }
  return map;
}

const haloMf = json("shared/animations/halo_clips_manifest.json");
const popoMixGallery = json("blender/characters/popo/mixamo/gallery.json").clips;
const k200Mf = json("shared/animations/katalog200_manifest.json").characters;
const m2mMf = json("shared/animations/mesh2motion_manifest.json");
const mixNaokiMf = json("shared/animations/mixamo_manifest.json").naoki;
const acNaokiMf = json("shared/animations/actorcore_manifest.json").naoki;
// Hasil evaluasi gerakan (evaluasi-gerakan.html): klip dalam daftar `drop`
// dibuang dari pustaka Halo — FBX kanonik hanya memuat klip `keep`.
const evalSel = json("shared/animations/evaluasi_pilihan.json");
const droppedHalo = new Set(evalSel.drop || []);

const popoDurs = animDurations("shared/characters/popo/popo_showcase.glb");
const naokiDurs = animDurations("shared/characters/naoki/naoki_remesh.glb");

const haloClips = [];
let idx = 1;
for (const c of [...haloMf.catalog, ...haloMf.extreme]) {
  haloClips.push({
    ...c,
    index: idx++,
    rigFilter: "halo_cat",
    durationSec: popoDurs.get(c.action) ?? c.durationSec,
  });
}
for (const c of popoMixGallery) {
  const dur = popoDurs.get(c.action) ?? 2.0;
  haloClips.push({
    index: idx++,
    action: c.action,
    title: c.title || titleFromId(c.action),
    pack: "mixamo",
    category: c.category || "Mixamo",
    length: Math.max(2, Math.round(dur * 24)),
    durationSec: dur,
    soloClean: true,
    rigFilter: "halo_cat",
  });
}
for (const c of k200Mf.popo.clips) {
  const dur = popoDurs.get(c.action) ?? (c.frames ? c.frames / 24 : 2.0);
  haloClips.push({
    index: idx++,
    action: c.action,
    title: `${c.code || ""} · ${c.title || titleFromId(c.action)}`.replace(/^ · /, ""),
    pack: "katalog200",
    category: c.category || c.categoryLabel || "Katalog 200",
    length: c.frames || Math.max(2, Math.round(dur * 24)),
    durationSec: dur,
    soloClean: !c.requiresPartner,
    requiresProp: c.requiresProp || null,
    requiresPartner: c.requiresPartner || null,
    rigFilter: "halo_cat",
  });
}
for (const c of m2mMf.popo.clips) {
  const dur = popoDurs.get(c.action) ?? 2.0;
  haloClips.push({
    index: idx++,
    action: c.action,
    title: c.label || c.title || titleFromId(c.clip || c.action),
    pack: "mesh2motion",
    category: "Mesh2Motion · Kucing",
    length: Math.max(2, Math.round(dur * 24)),
    durationSec: dur,
    soloClean: true,
    rigFilter: "halo_cat",
  });
}
// Pack Hewan-CC0 (Popo): 28 klip retarget baru — 10 kucing CC0 + 8 rubah + 10 kaiju/naga.
// 4 latihan `gerak-kucing` asli (wake/stretch/wash/pounce) sudah tercakup di catalog Halo.
// Pack dipisah per sub-kategori supaya chip filter muncul terpisah.
const hewanGallery = json("blender/characters/popo/hewan-cc0/gallery.json").clips;
for (const c of hewanGallery) {
  if (["AN_Popo_wake", "AN_Popo_stretch", "AN_Popo_wash", "AN_Popo_pounce"].includes(c.action)) continue;
  const dur = popoDurs.get(c.action) ?? c.duration ?? 2.0;
  const cat = (c.category || "").toLowerCase();
  const pack = cat === "monster" ? "monster" : (cat === "rubah" ? "rubah" : "kucing-cc0");
  haloClips.push({
    index: idx++,
    action: c.action,
    title: c.title || titleFromId(c.action),
    pack,
    category: c.category || "Hewan CC0",
    length: Math.max(2, c.frames || Math.round(dur * 24)),
    durationSec: dur,
    soloClean: true,
    rigFilter: "halo_cat",
  });
}

// Buang klip yang ditandai ✗ pada evaluasi gerakan, lalu index ulang.
const keptHalo = haloClips.filter((c) => !droppedHalo.has(c.action));
keptHalo.forEach((c, i) => { c.index = i + 1; });

// Naoki extra clips beyond the shared 76 Halo clips + 30 AN_Mixamo names already compatible with Popo/Naoki
const naokiClips = [];
let nIdx = 1;
for (const name of naokiDurs.keys()) {
  const dur = naokiDurs.get(name) ?? 2.0;
  const baseHalo = haloClips.find((h) => h.action === name && ["studi-gerak", "gerak-fisik", "gerak-kucing", "gerak-lari", "gerak-benda", "gerak-interaksi", "gerak-akting", "ekspresi-ekstrem", "mixamo"].includes(h.pack));
  if (baseHalo) {
    naokiClips.push({ ...baseHalo, index: nIdx++, rigFilter: "naoki_human", durationSec: dur });
    continue;
  }
  if (name === "AN_Naoki_Expressive_192f") {
    naokiClips.push({ index: nIdx++, action: name, title: "Naoki · Dance Expressive 192f", pack: "dance", length: 192, durationSec: dur, soloClean: true, rigFilter: "naoki_human" });
    continue;
  }
  if (name === "Mulut • senyum dan tawaAction") continue; // morph track only
  const k = k200Mf.naoki.clips.find((c) => c.action === name);
  if (k) {
    naokiClips.push({
      index: nIdx++,
      action: name,
      title: `${k.code || ""} · ${k.title || titleFromId(name)}`.replace(/^ · /, ""),
      pack: "katalog200",
      category: k.category || "Katalog 200 Naoki",
      length: k.frames || Math.max(2, Math.round(dur * 24)),
      durationSec: dur,
      soloClean: !k.requiresPartner,
      requiresProp: k.requiresProp || null,
      requiresPartner: k.requiresPartner || null,
      rigFilter: "naoki_human",
    });
    continue;
  }
  const m2m = m2mMf.naoki.clips.find((c) => c.action === name);
  if (m2m) {
    naokiClips.push({ index: nIdx++, action: name, title: m2m.label || m2m.title || titleFromId(m2m.clip || name), pack: "mesh2motion", category: "Mesh2Motion · Manusia", length: Math.max(2, Math.round(dur * 24)), durationSec: dur, soloClean: true, rigFilter: "naoki_human" });
    continue;
  }
  const mixN = mixNaokiMf.clips.find((c) => c.action === name);
  if (mixN) {
    naokiClips.push({ index: nIdx++, action: name, title: mixN.label || mixN.title || titleFromId(name), pack: "mixamo", category: "Mixamo Naoki", length: Math.max(2, Math.round(dur * 24)), durationSec: dur, soloClean: true, rigFilter: "naoki_human" });
    continue;
  }
  const ac = acNaokiMf.clips.find((c) => c.action === name);
  if (ac) {
    naokiClips.push({ index: nIdx++, action: name, title: ac.label || ac.title || titleFromId(name), pack: "actorcore", category: "ActorCore", length: Math.max(2, Math.round(dur * 24)), durationSec: dur, soloClean: true, rigFilter: "naoki_human" });
    continue;
  }
  naokiClips.push({ index: nIdx++, action: name, title: titleFromId(name), pack: "other", length: Math.max(2, Math.round(dur * 24)), durationSec: dur, soloClean: true, rigFilter: "naoki_human" });
}

const out = {
  version: 1,
  haloFbx: "/shared/animations/halo_animations_all.fbx",
  naokiFbx: "/shared/animations/naoki_animations_all.fbx",
  haloTotalClips: keptHalo.length,
  naokiTotalClips: naokiClips.length,
  haloClips: keptHalo,
  naokiClips,
};

fs.writeFileSync("shared/animations/showcase_all_manifest.json", JSON.stringify(out, null, 2) + "\n", "utf8");
console.log(`Built showcase_all_manifest.json: halo=${haloClips.length} clips, naoki=${naokiClips.length} skeletal clips`);
