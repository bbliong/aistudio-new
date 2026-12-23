# `project/showcase/` — Aset Khusus Project Showcase 3D-to-2D

Seluruh file model 3D, metadata, dan library animasi yang dipakai halaman showcase (`showcase-karakter.html`, `evaluasi-gerakan.html`, `ido-meshy.html`, `katalog200.html`, `preview-motion.html`) dikumpulkan di sini, terpisah dari aset Puppet 2D Canvas (`shared/characters/`) dan aset v2 `192f` lama ([project/poc_bingo/](file:///c:/Projects/puppet-aistudio/project/poc_bingo/README.md)).

## Struktur Folder
- **`characters/<id>/`**:
  - **11 Kucing Halo** (`popo`, `bambang`, `belang`, `bobol`, `cupi`, `ido`, `ireng`, `pobi`, `pobo`, `poncat`, `pontu`):
    - `<id>_showcase.glb` + `<id>_showcase_meta.json` — Model showcase utama (**`0` animasi**), otomatis memuat `halo_showcase_anims.glb`.
    - Varian kucing Meshy 2/4 kaki [diarsipkan sementara](../../not_used/meshy-cats/README.md). Produksi memakai [Naoki Jahil dan 11 kucing Halo Showcase](../../docs/animation-production/README.md).
  - **Naoki (`naoki/`)**:
    - `naoki_remesh.glb` + `naoki_2d_flat_meta.json` — Model showcase utama (**`0` animasi**), otomatis memuat `naoki_showcase_anims.glb`.
    - `naoki_remesh_meshy.glb` - **File bersih khusus upload ke Meshy** (`1` karakter tunggal, `1` mesh, `1` rig `31` bone, tekstur PNG, tanpa `NaokiPartnerIdo`, tanpa Draco/WebP, `0` animasi).
- `naoki_meshy_raw.glb` - **Model RAW hasil unduhan Meshy** untuk varian `?naoki=meshy` (`1` mesh, rig auto `SmartRigArmature` `34` tulang `mixamorig:*`, 3 tekstur PNG, `0` animasi); dibuat oleh `rig-gambar/tools/build_meshy_raw_showcase.mjs`.
  - `halo-paw.json` — Data rig cakar Halo.
- **`animations/`**:
  - `halo_showcase_anims.glb` (`154` animasi kucing terfilter, tanpa mesh)
  - `naoki_showcase_anims.glb` (`786` animasi Naoki = `648` klip Meshy AI retarget + `137` skeletal lama + `1` morph mulut)
  - `showcase_all_manifest.json`, `evaluasi_pilihan.json`, `naoki_evaluasi_pilihan.json`
  - `halo_animations_all.fbx`, `naoki_animations_all.fbx` (unduhan FBX showcase)
  - `halo_clips_all.glb`, `halo_clips_manifest.json`, `halo_hands.json`
  - `katalog200_*` (`katalog200.html`), `actorcore_*` / `mesh2motion_*` / `mixamo_*` (`preview-motion.html`), `meshy_manifest.json`, `meshy_downloads_index.json` (indeks 48 GLB mentah Meshy untuk `rig-gambar/naoki-meshy-raw.html`), `naoki_meshy_raw_anims.glb` + `meshy_raw_manifest.json` (688 klip untuk rig RAW: 648 klip RAW `MESHY_*` + 30 klip Mixamo + 10 klip Monster hasil retarget, untuk varian Meshy showcase)
