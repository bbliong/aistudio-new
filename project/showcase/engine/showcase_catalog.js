/**
 * Pure DOM-free catalog & evaluators for the Unified Character Evaluation Studio
 * (`rig-gambar/showcase-karakter.html`).
 *
 * Covers all 12 production characters (11 Halo cats + Naoki), 71 catalog motions + 5 extreme
 * expressions, Indonesian text-to-viseme lip-sync, and all Blender production scene videos/QA sheets.
 */

export const SHOWCASE_CHARACTERS = [
  {
    id: "popo",
    name: "Popo",
    subtitle: "Kucing Putih Mungil · Utama",
    gender: "Betina",
    scale: 0.70,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/popo/popo_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/popo/popo_2d_meta.json",
    blendPath: "blender/characters/popo/Popo.blend",
    ringkasImg: "/blender/scenes/ekspresi-ekstrem/Sebelum_Puncak_Pulih_Popo.png",
    swatch: "#FDF4E6",
    accent: "#F4C28E",
    badges: ["54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi", "5 Ekstrem"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "cupi",
    name: "Cupi",
    subtitle: "Putih Medium · Heterokromia",
    gender: "Betina",
    scale: 0.96,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/cupi/cupi_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/cupi/cupi_2d_meta.json",
    blendPath: "blender/characters/cupi/Cupi.blend",
    ringkasImg: "/blender/characters/cupi/Ringkas.png",
    swatch: "#FBF8F3",
    accent: "#9AD2F5",
    badges: ["Heterokromia", "54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "bambang",
    name: "Bambang",
    subtitle: "Oranye Besar · Lonceng Merah",
    gender: "Jantan",
    scale: 1.18,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/bambang/bambang_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/bambang/bambang_2d_meta.json",
    blendPath: "blender/characters/bambang/Bambang.blend",
    ringkasImg: "/blender/characters/bambang/Ringkas.png",
    swatch: "#F2B782",
    accent: "#D94C42",
    badges: ["Skala 1.18", "54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "belang",
    name: "Belang",
    subtitle: "Calico Tiga Warna · Ibu",
    gender: "Betina",
    scale: 0.98,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/belang/belang_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/belang/belang_2d_meta.json",
    blendPath: "blender/characters/belang/Belang.blend",
    ringkasImg: "/blender/characters/belang/Ringkas.png",
    swatch: "#413835",
    accent: "#F3B678",
    badges: ["Calico L/R", "54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "bobol",
    name: "Bobol",
    subtitle: "Loreng Oranye Mungil",
    gender: "Betina",
    scale: 0.72,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/bobol/bobol_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/bobol/bobol_2d_meta.json",
    blendPath: "blender/characters/bobol/Bobol.blend",
    ringkasImg: "/blender/characters/bobol/Ringkas.png",
    swatch: "#ED9F50",
    accent: "#B85C24",
    badges: ["Tabby", "54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "ido",
    name: "Ido",
    subtitle: "Hitam Belang Mungil",
    gender: "Betina",
    scale: 0.70,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/ido/ido_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/ido/ido_2d_meta.json",
    blendPath: "blender/characters/ido/Ido.blend",
    ringkasImg: "/blender/characters/ido/Ringkas.png",
    swatch: "#342E30",
    accent: "#E39B5A",
    badges: ["Bulu Gelap", "54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "ireng",
    name: "Ireng",
    subtitle: "Hitam Medium · Jantan",
    gender: "Jantan",
    scale: 1.00,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/ireng/ireng_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/ireng/ireng_2d_meta.json",
    blendPath: "blender/characters/ireng/Ireng.blend",
    ringkasImg: "/blender/characters/ireng/Ringkas.png",
    swatch: "#393432",
    accent: "#8896A4",
    badges: ["Bulu Gelap", "54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "pobi",
    name: "Taytay",
    subtitle: "Kembar Kecil · Abu-Cokelat",
    gender: "Jantan",
    scale: 0.70,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/pobi/pobi_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/pobi/pobi_2d_meta.json",
    blendPath: "blender/characters/pobi/Pobi.blend",
    ringkasImg: "/blender/characters/pobi/Ringkas.png",
    swatch: "#B49E92",
    accent: "#6B564C",
    badges: ["Kembar", "54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "pobo",
    name: "Pobo",
    subtitle: "Kembar Kecil · Cokelat Hangat",
    gender: "Jantan",
    scale: 0.70,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/pobo/pobo_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/pobo/pobo_2d_meta.json",
    blendPath: "blender/characters/pobo/Pobo.blend",
    ringkasImg: "/blender/characters/pobo/Ringkas.png",
    swatch: "#94817C",
    accent: "#5A4741",
    badges: ["Kembar", "54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "poncat",
    name: "Poncat",
    subtitle: "Putih-Krem · Jantan",
    gender: "Jantan",
    scale: 0.70,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/poncat/poncat_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/poncat/poncat_2d_meta.json",
    blendPath: "blender/characters/poncat/Poncat.blend",
    ringkasImg: "/blender/characters/poncat/Ringkas.png",
    swatch: "#FCF5ED",
    accent: "#D4A373",
    badges: ["54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi", "5 Ekstrem"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "pontu",
    name: "Pontu",
    subtitle: "Putih-Krem · Betina",
    gender: "Betina",
    scale: 0.70,
    rigType: "halo_cat",
    bones: 54,
    metaUrl: "/project/showcase/characters/pontu/pontu_showcase_meta.json",
    danceMetaUrl: "/project/poc_bingo/characters/pontu/pontu_2d_meta.json",
    blendPath: "blender/characters/pontu/Pontu.blend",
    ringkasImg: "/blender/characters/pontu/Ringkas.png",
    swatch: "#FCF6EF",
    accent: "#F2A5B0",
    badges: ["54 Tulang", "Rig Jari", "20 Viseme", "71 Aksi", "5 Ekstrem"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
  {
    id: "naoki",
    name: "Naoki",
    subtitle: "Hoodie Biru-Kuning Flat 2D · Rig Jari",
    gender: "Anak",
    scale: 0.68,
    rigType: "naoki_human",
    bones: 31,
    metaUrl: "/project/showcase/characters/naoki/naoki_2d_flat_meta.json",
    danceMetaUrl: "/project/showcase/characters/naoki/naoki_2d_flat_meta.json",
    blendPath: "blender/characters/naoki/Naoki.blend",
    ringkasImg: null,
    swatch: "#F9D7B8",
    accent: "#64B5F6",
    badges: ["Rig Jari", "71 Aksi", "5 Ekstrem", "20 Viseme", "192f Dance"],
    capabilities: { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true },
  },
];

// Restore the files listed in not_used/meshy-cats/manifest.json before enabling.
export const MESHY_CATS_ENABLED = false;
export const SHOWCASE_V2_CHARACTERS = SHOWCASE_CHARACTERS
  .filter((c) => MESHY_CATS_ENABLED && c.rigType === "halo_cat")
  .map((c) => {
    const glb2Url = `/project/showcase/characters/${c.id}/${c.id}_meshy_2.glb`;
    const glb4Url = c.id === "bambang" ? null : `/project/showcase/characters/${c.id}/${c.id}_meshy_4.glb`;
    return {
      ...c,
      id: `${c.id}_v2`,
      baseId: c.id,
      name: `${c.name} v2`,
      subtitle: glb4Url ? "Model Meshy v2 (2 Kaki & 4 Kaki · 741 Klip)" : "Model Meshy v2 (2 Kaki · 741 Klip)",
      rigType: "halo_meshy_4",
      bones: 26,
      glb2Url,
      glb4Url,
      glbUrl: glb4Url || glb2Url,
      defaultClip: `${c.name}_Menoleh`,
      badges: glb4Url ? ["2/4 Kaki", "26 Tulang", "741 Klip"] : ["2 Kaki", "26 Tulang", "741 Klip"],
      capabilities: { rig: true, fingers: false, eyelids: false, visemes: false, actions71: false, extreme5: false },
    };
  });

export const PACK_LABELS = {
  all: "Semua",
  "studi-gerak": "Studi",
  "gerak-fisik": "Fisik",
  "gerak-kucing": "Kucing",
  "gerak-lari": "Lari/Lompat",
  "gerak-benda": "Benda",
  "gerak-interaksi": "Interaksi",
  "gerak-akting": "Akting",
  "ekspresi-ekstrem": "Ekstrem",
  mixamo: "Mixamo",
  meshy: "Meshy AI",
  katalog200: "Katalog 200",
  mesh2motion: "Mesh2Motion",
  "kucing-cc0": "Kucing CC0",
  rubah: "Rubah",
  monster: "Monster",
  actorcore: "ActorCore",
  bluey: "Bluey",
  dance: "Dance",
};

export const SPEECH_PRESETS = [
  { label: "Sapaan Ceria", mood: "joy", text: "Halo semuanya! Ayo kita main petualangan ruang tamu hari ini!" },
  { label: "Tanya Penasaran", mood: "curious", text: "Eh, keping bintang emasnya di mana ya? Coba cek dekat bantal!" },
  { label: "Tertawa Lepas", mood: "laugh", text: "Hahaha lucu sekali! Bola toskanya menggelinding sampai ke kolong sofa!" },
  { label: "Menangis Sedih", mood: "cry", text: "Huhu... aku bosan sendirian, semua orang lagi sibuk..." },
  { label: "Marah Kesal", mood: "angry", text: "Hentikan! Jangan lempar bolanya ke papan puzzle-ku!" },
  { label: "Malu-Malu", mood: "shy", text: "Hehe... maaf ya, aku cuma mau ikut lihat peta bintangnya..." },
];

export const SCENE_GALLERY = [
  {
    id: "bola-lorong",
    title: "Bola di Lorong",
    category: "Gerak dan ekspresi",
    duration: "8 detik · 3 karakter",
    description: "Bambang menggelindingkan bola. Popo berlari sambil mengayun lebar, Ido menahan tangan dekat dada. Perhatikan siapa yang membuka mata lebih dulu sebelum mereka melompat ke samping.",
    videoUrl: "/blender/scenes/bola-lorong/Bola_Lorong.mp4",
    sheets: [
      { label: "12 pose dari awalan hingga saling pandang", url: "/blender/scenes/bola-lorong/Pose.png" },
    ],
  },
  {
    id: "popo-sketsa",
    title: "Popo dan Sketsa",
    category: "Gerak dan ekspresi",
    duration: "8 detik · 1 karakter",
    description: "Popo mengamati gambar di lantai kamar. Matanya beralih ke kanan, lalu ia mengangkat tangan untuk bertanya. Pratinjau tanpa suara.",
    videoUrl: "/blender/scenes/popo-sketsa/Popo_Sketsa.mp4",
    sheets: [
      { label: "Enam pose Popo", url: "/blender/scenes/popo-sketsa/Pose.png" },
    ],
  },
  {
    id: "video-bingo",
    title: "Film Pendek 2 Menit — Masalah Bagus Popo",
    category: "Film Pendek",
    duration: "120s · 16 Shot · 5 Karakter",
    description: "Recreate struktur beat Bluey 'Bingo' dengan 5 kucing Halo (Popo, Bambang, Belang, Bobol, Ido), 29 Action pustaka + lip-sync viseme ID.",
    videoUrl: "/blender/scenes/video-bingo/Bingo_Recreate.mp4",
    sheets: [
      { label: "Ringkas 16 Shot (4×4)", url: "/blender/scenes/video-bingo/Ringkas.png" },
      { label: "Detail Pose & Viseme (4×2)", url: "/blender/scenes/video-bingo/Pose.png" },
    ],
  },
  {
    id: "scene-library",
    title: "Pustaka Scene Bluey — Peta Bintang Ruang Tamu",
    category: "Scene Library",
    duration: "40s · 16 Shot · 6 Framing · 3 Angle",
    description: "16 shot koheren di Ruang Keluarga Pastel: WS/LS/MS/MCU/CU/Insert, Sejajar/Rendah/Tinggi, sumbu 180° & eyeline match 3D (Popo, Cupi heterokromia, Bambang, Bobol).",
    videoUrl: "/blender/scenes/scene-library/Scene_Library.mp4",
    sheets: [
      { label: "Ringkas 16 Shot (4×4)", url: "/blender/scenes/scene-library/Ringkas.png" },
      { label: "Eyeline & Angle Detail (4×2)", url: "/blender/scenes/scene-library/Pose.png" },
    ],
  },
  {
    id: "ekspresi-ekstrem",
    title: "Uji 5 Ekspresi Ekstrem × 3 Fase (4 Karakter)",
    category: "Ekspresi Ekstrem",
    duration: "27s · 5 Emosi · Sebelum → Puncak → Pulih",
    description: "Tertawa Lepas, Menangis (+air mata 2D), Marah (+tanda marah), Takut, & Malu (+blush) pada Popo, Cupi (heterokromia terjaga), Bambang, & Ido.",
    videoUrl: "/blender/scenes/ekspresi-ekstrem/Ekspresi_Ekstrem.mp4",
    sheets: [
      { label: "Matriks 4×5 Puncak", url: "/blender/scenes/ekspresi-ekstrem/Ringkas.png" },
      { label: "Popo 3 Fase (5×3)", url: "/blender/scenes/ekspresi-ekstrem/Sebelum_Puncak_Pulih_Popo.png" },
      { label: "Cupi Heterokromia 3 Fase (5×3)", url: "/blender/scenes/ekspresi-ekstrem/Sebelum_Puncak_Pulih_Cupi.png" },
    ],
  },
  {
    id: "dialog-popo-ido",
    title: "Dialog 2 Karakter — Popo & Ido + Bola",
    category: "Dialog",
    duration: "11s · 6 Beat · Kontak Bola IK",
    description: "Percakapan Popo & Ido dengan transisi wide/medium bersih (0 intrusi tepi), jeda pendengar 5 frame, dan kontak telapak dorong bola.",
    videoUrl: "/blender/scenes/dialog/Popo_Ido.mp4",
    sheets: [
      { label: "Ringkas 6 Beat", url: "/blender/scenes/dialog/Ringkas.jpg" },
    ],
  },
  {
    id: "bicara-popo",
    title: "Demo Rig Bicara & Emosi Popo (21 Viseme)",
    category: "Bicara",
    duration: "Viseme A/I/U/E/O + Konsonan + 8 Emosi",
    description: "Uji deformasi 21 shape key mulut SM_Rongga mulut + ekspresi wajah sinkron.",
    videoUrl: "/blender/scenes/bicara/Popo_Bicara.mp4",
    sheets: [],
  },
  {
    id: "pack-lari",
    title: "Paket Gelombang 1 — Lokomosi & Akrobatik (18 Aksi)",
    category: "71 Pustaka Gerak",
    duration: "924f · Lari, Tangga, Lompat, Merangkak",
    description: "18 latihan lokomosi, lompat akrobatik, putaran poros, dan transisi 2 kaki ↔ 4 kaki merangkak.",
    videoUrl: "/blender/packs/gerak-lari/Popo_Lari.mp4",
    sheets: [
      { label: "Ringkas", url: "/blender/packs/gerak-lari/Ringkas.png" },
      { label: "Pose Lengkap", url: "/blender/packs/gerak-lari/Pose.png" },
    ],
  },
  {
    id: "pack-benda",
    title: "Paket Gelombang 2 — Tumpuan & Benda (13 Aksi)",
    category: "71 Pustaka Gerak",
    duration: "812f · Bola, Meja, Kursi, Buku",
    description: "13 latihan keseimbangan di bola, mengintip meja, dorong bola/kursi, dan baca buku.",
    videoUrl: "/blender/packs/gerak-benda/Popo_Benda.mp4",
    sheets: [
      { label: "Ringkas", url: "/blender/packs/gerak-benda/Ringkas.png" },
    ],
  },
  {
    id: "pack-interaksi",
    title: "Paket Gelombang 3 — Interaksi 2/3 Karakter (14 Aksi)",
    category: "71 Pustaka Gerak",
    duration: "860f · Gendong, Peluk, Tertawa Bersama",
    description: "14 latihan interaksi multi-karakter bersama Ido, Bobol, dan Belang.",
    videoUrl: "/blender/packs/gerak-interaksi/Popo_Interaksi.mp4",
    sheets: [
      { label: "Ringkas", url: "/blender/packs/gerak-interaksi/Ringkas.png" },
    ],
  },
  {
    id: "pack-akting",
    title: "Paket Gelombang 4 — Akting Halus & Fokus (8 Aksi)",
    category: "71 Pustaka Gerak",
    duration: "556f · Gaze Lead, Tolak Pinggang, Memohon",
    description: "8 latihan akting ekspresi halus, fokus pandang, dan gesture dialog.",
    videoUrl: "/blender/packs/gerak-akting/Popo_Akting.mp4",
    sheets: [
      { label: "Ringkas", url: "/blender/packs/gerak-akting/Ringkas.png" },
    ],
  },
  {
    id: "pack-kucing",
    title: "Paket Gerak Alami Kucing & Fisik Dasar (10 Aksi)",
    category: "71 Pustaka Gerak",
    duration: "312f + 518f · 4 Kaki, Menggeliat, Menerkam",
    description: "Gerakan alami kucing (terbangun, menggeliat, cuci wajah, menerkam bola) + fisik dasar.",
    videoUrl: "/blender/packs/gerak-kucing/Popo_Kucing.mp4",
    sheets: [
      { label: "Ringkas Kucing", url: "/blender/packs/gerak-kucing/Ringkas.png" },
      { label: "Empat Kaki", url: "/blender/packs/gerak-fisik/Empat_Kaki.png" },
    ],
  },
];

function ease(x) {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

/**
 * Convert Indonesian dialogue text into a timed sequence of SM_Rongga mulut viseme keys.
 * Matches `build_scene_library.py::text_to_visemes` conventions.
 */
export function textToVisemes(text) {
  const clean = String(text || "").toLowerCase();
  const out = [];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (" \t\n".includes(ch)) {
      if (out.length && out[out.length - 1] !== "REST") out.push("REST");
      continue;
    }
    if (",.!?…;:-".includes(ch)) {
      out.push("REST", "REST");
      continue;
    }
    if (ch === "a") out.push("Mouth A");
    else if (ch === "i" || ch === "y") out.push("Mouth I");
    else if (ch === "u" || ch === "w") out.push("Mouth U");
    else if (ch === "e") out.push("Mouth E");
    else if (ch === "o") out.push("Mouth O");
    else if ("mbp".includes(ch)) out.push("Mouth MBP");
    else if ("fv".includes(ch)) out.push("Mouth FV");
    else if ("szcj".includes(ch)) out.push("Mouth SZ");
    else if (ch === "l" || ch === "r") out.push("Mouth L");
    else if ("tdnkg".includes(ch)) out.push("Mouth TD");
  }
  return out.length ? out : ["REST"];
}

/**
 * Sample smoothed viseme morph weights at time `tSec` for a spoken Indonesian sentence.
 */
export function sampleIndonesianSpeech(text, tSec, cps = 11.5) {
  const seq = textToVisemes(text);
  const duration = Math.max(0.8, seq.length / cps);
  if (tSec < 0 || tSec > duration) {
    return { active: false, duration, weights: { Smile: 0.14 } };
  }
  const pos = (tSec / duration) * (seq.length - 1);
  const k = Math.floor(pos);
  const mix = ease(pos - k);
  const a = seq[k];
  const b = seq[Math.min(seq.length - 1, k + 1)];
  const fade = ease(Math.min(tSec, duration - tSec) / 0.12);
  const weights = {};
  if (a && a !== "REST") weights[a] = (weights[a] || 0) + (1 - mix) * 0.92 * fade;
  if (b && b !== "REST") weights[b] = (weights[b] || 0) + mix * 0.92 * fade;
  const openAmt = Object.values(weights).reduce((s, v) => s + v, 0);
  if (openAmt < 0.15) weights.Smile = 0.18 * (1 - openAmt);
  return { active: true, duration, progress: tSec / duration, currentKey: a, weights };
}

/**
 * Evaluate synchronized 3D-to-2D face (eyelids, gaze), 20-shape mouth, and 4-finger hand weights
 * for all 5 Extreme Emotions across the 3 acting phases (`sebelum` -> `puncak` -> `pulih`).
 *
 * @param {"laugh"|"cry"|"angry"|"fear"|"shy"} mood
 * @param {number} u01 Normalized progress 0..1 across 54 frames (2.25s)
 */
export function evaluateExtremeWebState(mood, u01) {
  const u = Math.max(0, Math.min(1, u01));
  const frame = 1 + u * 53;
  const phaseKey = frame <= 14 ? "sebelum" : frame <= 38 ? "puncak" : "pulih";
  const phaseLabel = phaseKey === "sebelum" ? "Sebelum" : phaseKey === "puncak" ? "Puncak" : "Pulih";

  const setup = Math.max(0, ease((frame - 4) / 6.3) * (1 - ease((frame - 12) / 5.4)));
  const peak = Math.max(0, ease((frame - 13) / 5.1) * (1 - ease((frame - 36) / 8.6)));
  const rec = Math.max(0, ease((frame - 37) / 4.8) * (1 - ease((frame - 48) / 5.9)));
  const recBlink = Math.max(0, 1 - Math.abs(frame - 44) / 2.6) * rec;
  const t = frame - 1;

  const face = {
    eyeLookX: 0,
    eyeLookY: 0,
    eyesClosed: false,
    blinkTopL: 1.0,
    blinkTopR: 1.0,
    blinkBotL: 0.9,
    blinkBotR: 0.9,
    squntL: 0.0,
    squntR: 0.0,
    mouthA: 0,
  };
  let mouth = { Smile: 0.10 * (1 - peak) };
  let hand = { Kepal: 0, Buka: 0, Tunjuk: 0, Genggam: 0 };

  if (mood === "laugh") {
    face.eyesClosed = peak > 0.45;
    face.blinkTopL = face.blinkTopR = 1.0 - recBlink * 0.75;
    face.squntL = face.squntR = Math.min(1, 0.35 * setup + 0.75 * peak + 0.35 * rec);
    face.mouthA = 0.95 * peak;
    mouth = {
      Laugh: 0.96 * peak,
      Grin: 0.25 * setup + 0.14 * peak,
      Smile: 0.38 * setup + 0.62 * rec + 0.10 * (1 - peak),
    };
    hand = { Kepal: 0, Buka: 0.85 * peak, Tunjuk: 0, Genggam: 0 };
  } else if (mood === "cry") {
    const q = Math.abs(Math.sin(t * 1.65));
    face.eyeLookY = -0.045 * (setup + peak);
    const topClose = Math.min(0.95, 0.28 * setup + (0.70 + 0.08 * q) * peak + 0.25 * rec + recBlink * 0.7);
    const botClose = 0.22 * setup + 0.42 * peak + 0.14 * rec;
    face.blinkTopL = face.blinkTopR = 1.0 - topClose;
    face.blinkBotL = face.blinkBotR = 0.9 * (1.0 - botClose);
    face.squntL = face.squntR = 0.25 * setup + 0.65 * peak + 0.20 * rec;
    mouth = {
      Quiver: 0.42 * setup + (0.82 + 0.14 * q) * peak + 0.22 * rec,
      Frown: 0.35 * setup + 0.42 * peak + 0.35 * rec,
      "Jaw Mid": 0.42 * peak,
    };
    hand = { Kepal: 0.55 * peak, Buka: 0, Tunjuk: 0, Genggam: 0 };
  } else if (mood === "angry") {
    const topClose = Math.min(0.85, 0.18 * setup + 0.44 * peak + 0.14 * rec + recBlink * 0.8);
    const botClose = 0.14 * setup + 0.32 * peak + 0.08 * rec;
    face.eyeLookY = 0.015 * peak;
    face.blinkTopL = face.blinkTopR = 1.0 - topClose;
    face.blinkBotL = face.blinkBotR = 0.9 * (1.0 - botClose);
    face.squntL = face.squntR = 0.15 * setup + 0.42 * peak + 0.10 * rec;
    mouth = {
      Snarl: 0.32 * setup + 1.0 * peak + 0.18 * rec,
      "Jaw Mid": 0.22 * peak,
      Frown: 0.25 * setup + 0.25 * rec,
    };
    hand = { Kepal: Math.min(1, 0.35 * setup + 1.0 * peak), Buka: 0, Tunjuk: 0, Genggam: 0 };
  } else if (mood === "fear") {
    const sh = Math.abs(Math.sin(t * 2.2));
    face.eyeLookX = 0.035 * setup + 0.025 * Math.sin(t * 0.55) * peak;
    face.eyeLookY = 0.02 * (setup + peak);
    face.blinkTopL = face.blinkTopR = 1.0 - recBlink * 0.85;
    face.blinkBotL = face.blinkBotR = 0.9;
    mouth = {
      "Mouth O": 0.25 * setup + 0.62 * peak,
      Quiver: 0.20 * setup + (0.48 + 0.14 * sh) * peak + 0.22 * rec,
      Frown: 0.20 * rec,
    };
    hand = { Kepal: 0, Buka: Math.min(1, 0.45 * setup + 0.95 * peak), Tunjuk: 0, Genggam: 0 };
  } else if (mood === "shy") {
    face.eyeLookX = 0.02 * setup - 0.055 * peak + 0.015 * rec;
    face.eyeLookY = -0.028 * peak;
    const topClose = Math.min(0.85, 0.10 * setup + 0.22 * peak + recBlink * 0.85);
    face.blinkTopL = face.blinkTopR = 1.0 - topClose;
    face.blinkBotL = face.blinkBotR = 0.9 * (1 - (0.10 * setup + 0.18 * peak));
    face.squntL = face.squntR = 0.18 * setup + 0.54 * peak + 0.24 * rec;
    mouth = {
      "Smirk.L": 0.22 * setup + 0.58 * peak + 0.18 * rec,
      Smile: 0.20 * setup + 0.38 * peak + 0.42 * rec + 0.08 * (1 - peak),
    };
    hand = { Kepal: 0, Buka: 0, Tunjuk: 0, Genggam: 0 };
  }

  return {
    mood,
    clipName: `EX_${mood}`,
    frame: Math.round(frame),
    phaseKey,
    phaseLabel,
    setup,
    peak,
    recover: rec,
    face,
    mouth,
    hand,
  };
}

/**
 * Filter showcase motion clips against an evaluation selection JSON (`keep` / `drop`)
 * so the showcase list only surfaces evaluated/kept clips.
 */
export function filterEvaluatedClips(clips, evalSelection, { rigType = "halo_cat" } = {}) {
  const list = Array.isArray(clips) ? clips : [];
  if (!evalSelection) return list.map((c, i) => ({ ...c, index: i + 1 }));
  const dropSet = new Set(Array.isArray(evalSelection.drop) ? evalSelection.drop : []);
  const keepSet = Array.isArray(evalSelection.keep) && evalSelection.keep.length
    ? new Set(evalSelection.keep)
    : null;
  const isHaloFallbackOnNaoki = rigType === "naoki_human" && evalSelection.character !== "naoki";
  const filtered = list.filter((c) => {
    if (!c || !c.action) return false;
    if (isHaloFallbackOnNaoki) {
      return !(c.action.startsWith("AN_Popo_") && dropSet.has(c.action));
    }
    if (dropSet.has(c.action)) return false;
    // `meshy` clips are an imported library added after the manual evaluation pass:
    // surface all of them unless explicitly dropped (keepSet only curates old packs).
    if (keepSet && c.pack !== "bluey" && c.pack !== "dance" && c.pack !== "meshy") {
      return keepSet.has(c.action);
    }
    return true;
  });
  return filtered.map((c, i) => ({ ...c, index: i + 1 }));
}

/**
 * Convert `BLUEY_POPO_SAMPLES` entries into motion-slider items for `showcase-karakter.html`.
 */
export function buildBlueyMotionItems(samples = []) {
  return (Array.isArray(samples) ? samples : []).map((s) => ({
    action: `BLUEY_${s.id}`,
    blueyId: s.id,
    title: s.title,
    pack: "bluey",
    category: `Bluey · ${s.category}`,
    length: 86,
    durationSec: 3.6,
    soloClean: true,
    refImage: s.refImage,
    refLabel: s.refLabel,
    expr: s.expr,
    gesture: s.gesture,
    moment: s.moment,
    defaultCamera: s.defaultCamera || "medium",
  }));
}

/**
 * Build the complete filtered motion list for a character (`halo_cat` or `naoki_human`),
 * combining evaluated manifest clips, Dance 192f (when not already present), and Bluey samples.
 */
export function buildShowcaseMotionList({
  manifest,
  evalSelection = null,
  naokiEvalSelection = null,
  rigType = "halo_cat",
  blueySamples = [],
} = {}) {
  const raw = rigType === "naoki_human"
    ? (manifest?.naokiClips || [])
    : (manifest?.haloClips || []);
  const activeEval = rigType === "naoki_human"
    ? (naokiEvalSelection || evalSelection)
    : evalSelection;
  const kept = filterEvaluatedClips(raw, activeEval, { rigType });
  if (rigType === "halo_cat") {
    if (!kept.some((c) => c.action === "DANCE_192")) {
      kept.push({
        action: "DANCE_192",
        title: "Dance 192f",
        pack: "dance",
        category: "Dance",
        length: 192,
        durationSec: 8,
        soloClean: true,
      });
    }
    kept.push(...buildBlueyMotionItems(blueySamples));
  }
  return kept.map((c, i) => ({ ...c, index: i + 1 }));
}
