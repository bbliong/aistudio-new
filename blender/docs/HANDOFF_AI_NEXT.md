# HANDOFF AI NEXT — Puppet Studio (Showcase & Movie Generator)

**Tanggal:** 2026-12-21  
**Branch:** `feature/shorts-pipeline`  
**Server Showcase Lokal:** `cd project/showcase && node tools/serve.mjs --port 4175` → `http://127.0.0.1:4175/showcase-karakter.html`

---

## 1. Struktur Repositori Terbaru (Sudah Dirapikan)

Folder `rig-gambar/`, `shared/`, dan `out/` di root sudah dipisahkan:
- **`project/showcase/`** — Aplikasi web Showcase lengkap + aset produksi:
  - Halaman: `showcase-karakter.html`, `review-bluey-popo.html`, `evaluasi-gerakan.html`, `naoki-meshy-raw.html`
  - Engine & tooling: `engine/`, `studio/draco/`, `vendor/three/`, `tools/serve.mjs`, `vite.config.ts`, `package.json`, `node_modules/`
  - Aset: `animations/`, `backgrounds/`, `characters/`, `scenes/`
- **`project/movie-generator/`** — Proyek scene Three.js 3D-to-2D (*parkour & long-take chase*, sebelumnya `rig-gambar/scenes/three/` & `movie-generation-parkour-refernce`):
  - `ido-parkour.html`, `ido-rooftops.html`, `scenes/three/*.json`, `engine/` (`castle_ink.js`, `poncat_long_take.js`, dll.), `test/ido-*.test.mjs`, dan hasil render `.mp4` / `*-preview.jpg`.
  - Junction `node_modules` mengarah ke `project/showcase/node_modules`.
- **`blender/library/motion-library/`** — Sumber mentah animasi (`mixamo/`, `animals_cc0/`, `mesh2motion/`, `meshy-cute/`, `meshy-auto-downloads/` [gitignored], `showcase-sources/`).
- **`archive/`** — Proyek & file lama yang tidak dipakai lagi (`rig-gambar-legacy/`, `rig-gambar-unused/`, `poc_bingo/`, `cat_purkour/`, `shared-legacy/`, `out/`).

---

## 2. Perubahan Utama yang Baru Dikerjakan

1. **Perbaikan Warna Naoki di Level Tekstur (`naoki_baseColor.png` & GLB):**
   - Kecerahan & harmoni pastel ruang tamu di-bake langsung ke `project/showcase/characters/naoki/naoki_baseColor.png` (4096×4096) dan ditanamkan ke `naoki_meshy_raw.glb`, `naoki_remesh_meshy.glb`, dan `naoki_remesh.glb`.
   - Shader `three_2d_stage.js` (`NaokiMeshyBody`) dikembalikan netral (hanya menjaga kecerahan `baseColor` tanpa tint/desaturasi di shader).
2. **Ekspor 80 Ekspresi Bluey ke FBX & GLB (`blender/tools/`):**
   - `project/showcase/tools/export_bluey_80_data.mjs` → `blender/tools/bluey_80_export_data.json`
   - `blender/tools/export_halo_bluey_fbx.py` & `blender/tools/convert_bluey_fbx_to_glb.py`:
     - **`halo_face_expressions.fbx` & `halo_face_anims.glb`**: 80 klip `FACE_01_*`..`FACE_80_*` (*face-only* — `Gaze`, `Brow.L/R`, `Ear.L/R`, Shape Key kelopak `Blink/Lid/Squint`, serta 20 Shape Key mulut 3D `SM_Rongga mulut`), aman di-layer di atas gerakan tubuh apa pun.
     - **`halo_bluey_bundle.fbx` & `halo_bluey_anims.glb`**: 80 klip `BLUEY_01_*`..`BLUEY_80_*` (bundle pose tubuh + wajah + Shape Key mata & mulut 3D).
     - `halo_mouth_sprite.fbx` / `.glb` & `halo_mouth_2d_atlas.png` tetap tersimpan di `project/showcase/animations/`, namun **mulut sprite 2D dihapus dari `three_2d_stage.js`** agar tidak menumpuk 2 mulut pada karakter kucing seperti Bobol.
3. **Fitur Baru di `showcase-karakter.html`:**
   - **Dropdown `🎭 Ekspresi Wajah (Layer)`** di bagian atas panel **Pilih Gerakan**: menggabungkan gerakan tubuh apa pun dengan salah satu dari 80 ekspresi wajah `FACE_*`.
   - **11 Karakter v2 (`Popo v2` s/d `Pontu v2`)** dengan tombol switch **`2 Kaki` | `4 Kaki`** (`*_meshy_2.glb` vs `*_meshy_4.glb`, 741 klip bawaan).

---

## 3. Langkah Lanjutan untuk AI Berikutnya

1. **Verifikasi Mulut 3D (`SM_Rongga mulut`) pada `FACE_*` & `BLUEY_*` di Showcase:**
   - Buka `http://127.0.0.1:4175/showcase-karakter.html`, pilih `Popo` atau `Bobol`, lalu pilih `FACE_07_laugh_belly` di dropdown **🎭 Ekspresi Wajah (Layer)** dan pastikan Shape Key `SM_Rongga mulut` (`Laugh`, `Jaw Open`, `Smile`, dll.) teranimasi bersih di browser tanpa error konsol.
2. **Opsional — Tambahkan `5 Ekstrem` ke Dropdown Layer:**
   - Jika user ingin `EX_angry`, `EX_cry`, `EX_fear`, `EX_laugh`, `EX_shy` juga bisa di-layer via dropdown `#selFaceLayer`, tinggal tambahkan ke opsi `<select id="selFaceLayer">`.
3. **Produksi Scene di `project/movie-generator/`:**
   - Gunakan 1 GLB karakter ringan + ambil hanya klip gerakan & ekspresi `FACE_*` yang diperlukan per scene (tidak perlu memuat seluruh ratusan klip Showcase).
   - Jalankan verifikasi:
     - `cd project/showcase && npm run lint && npm run build`
     - `node --test project/movie-generator/test/ido-castle.test.mjs project/movie-generator/test/ido-parkour.test.mjs project/movie-generator/test/ido-rooftops.test.mjs` (12/12 pass).
