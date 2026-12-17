# Puppet Studio — Dua Workflow Produksi Animasi (Blender & Rig Manual Gambar)

Repositori ini berisi **dua workflow produksi animasi 2D bergaya *Bluey*** untuk pemeran kucing **Halo** (Popo, Bambang, Belang, Bobol, Cupi, Ido, Ireng, Taytay, Pobo, Poncat, Pontu) dan **Naoki**, dipisahkan rapi menjadi **4 folder utama** agar langsung terbaca dalam 1 menit:

```text
.
├── blender/        # Workflow 1: Produksi 3D-to-2D di Blender 5.3 (.blend, rig, 71 aksi, dialog, scene)
├── rig-gambar/     # Workflow 2: Rig manual potong-gambar 2D berbasis JS (HTML5 Canvas + preview Three.js)
├── shared/         # Aset bersama dipakai kedua workflow tanpa duplikasi (sprite 2D, profil, GLB, latar)
├── references/     # Semua model, latar, motion-set, storyboard & catatan referensi (terpisah dari produksi)
├── .agents/        # Skill & panduan AI agent (character-creation, movie-creation)
├── AGENTS.md       # Aturan kualitas animasi & arsitektur (baca sebelum mengedit)
├── CLAUDE.md       # Pointer aturan untuk agent Claude
├── .cursorrules    # Pointer aturan untuk Cursor/Windsurf
└── WORKFLOW_TEAM.md
```

---

## Peta Struktur

### 1. `blender/` — Workflow Blender (3D-to-2D Rig & Animasi)
Semua file `.blend`, tekstur atlas Blender, paket gerak 71 aksi Popo, adaptasi 10 kucing Halo, dialog, ekspresi ekstrem, scene library, dan skrip generator Python Blender:
- `blender/characters/` — **Tepat 1 file `.blend` master terbaru (ter-pack penuh) per karakter** untuk 11 kucing Halo (`bambang/Bambang.blend`, `belang/Belang.blend`, `bobol/Bobol.blend`, `cupi/Cupi.blend` heterokromia, `ido/Ido.blend`, `ireng/Ireng.blend`, `pobi/Pobi.blend`, `pobo/Pobo.blend`, `poncat/Poncat.blend`, `pontu/Pontu.blend`, `popo/Popo.blend` — 38 tulang, tangan 4 jari, kelopak ala Bingo, 21 viseme mulut, + 71 Action di NLA) dan `naoki/Naoki.blend` (v2 terbaru).
- `blender/scenes/` — Proyek & demo adegan multi-karakter/web (`dialog/`, `ekspresi-ekstrem/`, `scene-library/`, `sutradara/`, `video-bingo/`, `bicara/`).
- `blender/packs/` — 7 paket sumber properti & partner untuk 71 Action (`studi-gerak/`, `gerak-fisik/`, `gerak-kucing/`, `gerak-lari/`, `gerak-benda/`, `gerak-interaksi/`, `gerak-akting/`).
- `blender/tools/` — Generator Python Blender (`halo_cats/`, `naoki/`, `naoki_v2/`, `studi_gerak.py`, `encode_mp4.py`, `prepare_sprites.py`, `cut_turnaround.py`).
- `blender/docs/` — Dokumentasi produksi Blender (`HALO_KUCING.md`, `ADAPTASI-KARAKTER.md`, `HANDOFF_POPO_DIALOG.md`, `HANDOFF_POPO_MOTION_AND_3D2D.md`, `SCENE-LIBRARY.md`, `VIDEO-BINGO-RECREATE.md`, dan render pembanding `halo_cats/`).
- `blender/test/` — 9 suite unit test Python (`test_*.py`, 37 tes).

### 2. `rig-gambar/` — Workflow Rig Manual Gambar 2D (JS Studio + Preview Three.js)
Aplikasi studio web mandiri untuk animasi rig manual berbasis potongan gambar/sprite 2D (HTML5 Canvas 2D), dilengkapi editor rig manual, server Express + Gemini TTS, serta **preview realtime Three.js 3D-to-2D** (`poc-bingo-3d-2d.html` & `engine/three_2d_stage.js`) sebagai bagian teknologi preview di workflow ini:
- `rig-gambar/engine/` — Mesin animasi modular JS (`rig.js`, `skinning.js`, `multi_rig.js`, `acting.js`, `compositing.js`, `renderer.js`, `studio_player.js`, `accessories/`, serta modul preview Three.js `three_2d_stage.js`, `three_2d_director.js`, `halo_mouth.js`, `popo_expression.js`, `popo_face_rig.js`).
- `rig-gambar/scenes/` — Adegan deklaratif JSON (`shot01`–`shot07`, `naoki_ep01_*`, `popo_tidur_petir`, `rig_popo_tidur`, `yoga_ball_*`, `index.json`, `audio/`).
- `rig-gambar/studio/` — Pemutar interaktif (`studio/index.html`), editor rig manual (`studio/rig.html`), dan decoder Draco (`studio/draco/`).
- `rig-gambar/index.html` & `rig-gambar/poc-bingo-3d-2d.html` — Halaman utama studio rig 2D & halaman preview 3D-to-2D Three.js.
- `rig-gambar/server.ts`, `rig-gambar/vite.config.ts`, `rig-gambar/package.json`, `rig-gambar/src/`, `rig-gambar/public/`.
- `rig-gambar/tools/` — CLI web studio (`serve.mjs`, `render.mjs`, `render_chrome.mjs`, `capture_electron.cjs`, `sync_scenes_index.mjs`, `clean_*.mjs`, `run_blender_tool.mjs`).
- `rig-gambar/docs/` — Catatan teknis studio web (`CHATGPT_SHOT05_CHANGES.md`, `install-movie-creation.md`).
- `rig-gambar/test/` — Unit test Node (`engine.test.mjs`).

### 3. `shared/` — Aset Bersama Kedua Workflow (Tanpa Duplikasi)
Aset yang benar-benar dipakai oleh `rig-gambar/` **dan** `blender/` ditaruh satu kali di sini (server `rig-gambar/` me-mount `/shared`, `/references`, dan `/blender` otomatis):
- `shared/characters/` — Paket sprite 2D & konfigurasi profil (`character.json`, `character-full.json`, `sprites/`, `full-rig/`, `potongan-asli/`, `pose-rig/`) yang menjadi bahan utama `rig-gambar/` sekaligus dibaca oleh skrip Blender (`blender/tools/halo_cats/profiles.py`, `blender/tools/naoki/{model,poses}.py`), plus hasil ekspor WebGL GLB (`<id>_2d.glb`, `<id>_2d_meta.json`) yang dihasilkan Blender dan ditampilkan di preview Three.js `rig-gambar/`.
- `shared/backgrounds/` — Latar ilustrasi produksi (`living_room.jpg`, `shot07_garden_lunch.png`, `naoki_page_living_room.png`, `naoki_sofa_bluey.png`, `palettes/`) yang dipakai langsung di scene `rig-gambar/` dan menjadi acuan palet ruang di `blender/`.

### 4. `references/` — Referensi Studi (Terpisah dari Aset Produksi)
Seluruh bahan referensi non-produksi agar tidak tercampur dengan aset karakter Halo/Popo:
- `references/bluey-reference/` — Catatan studi gerak 10 episode, katalog 65 klip / 71 latihan (`gerak-65/`), masking siluet, dan script-storyboard studi.
- `references/characters/` — Karakter referensi non-Halo (`bingo/` & `bluey/`).
- `references/backgrounds/` — Latar referensi studi episode Yoga Ball (`yoga_*.jpg`).
- `references/motion-sets/` — 62 klip referensi pola gerak transparan (`clips/`, `strips/`, `contact-sheets/`, `reference-masking/`, `scenes/`).
- `references/storyboards/` — Storyboard & audio referensi produksi (`popo_tidur_petir.*`, `shot07_jeruk_jujur.*`).

---

## Cara Menjalankan Masing-Masing Workflow

### Workflow 1: Blender (`blender/`)

1. **Jalankan seluruh unit test Python (tanpa perlu membuka Blender):**
   ```bash
   cd blender
   python3 -B -m unittest discover -s test -p "test_*.py"
   ```
   *(Juga bisa dijalankan dari root repo: `python3 -B -m unittest discover -s blender/test -p "test_*.py"`.)*

2. **Buka file produksi di Blender 5.3:**
   - Master 71 aksi Popo: `blender/characters/popo/Popo_Master.blend`
   - Dialog 2 kucing: `blender/characters/popo/dialog/Popo_Ido.blend`
   - Pustaka 16 shot ruang keluarga: `blender/characters/popo/scene-library/Scene_Library.blend`
   - Ekspresi ekstrem 5 emosi × 4 kucing: `blender/characters/popo/ekspresi-ekstrem/Ekspresi_Ekstrem.blend`
   - 11 kucing Halo: `blender/characters/<id>/halo-mata-hitam/<Nama>_Halo.blend` (Cupi: `halo/Cupi_Halo.blend`)

3. **Menjalankan skrip generator / verifikasi headless Blender 5.3:**
   ```bash
   cd blender
   blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
     -P tools/halo_cats/build_scene_library.py -- --check
   ```
   Lihat panduan lengkap tiap paket di [`blender/docs/HALO_KUCING.md`](blender/docs/HALO_KUCING.md), [`blender/docs/HANDOFF_POPO_DIALOG.md`](blender/docs/HANDOFF_POPO_DIALOG.md), [`blender/docs/SCENE-LIBRARY.md`](blender/docs/SCENE-LIBRARY.md), dan [`blender/docs/ADAPTASI-KARAKTER.md`](blender/docs/ADAPTASI-KARAKTER.md).

---

### Workflow 2: Rig Manual Gambar 2D (`rig-gambar/`)

1. **Preview Studio Interaktif cepat (tanpa build / tanpa `node_modules`):**
   ```bash
   cd rig-gambar
   node tools/serve.mjs --port 4175
   ```
   Buka di browser:
   - Studio Rig 2D: `http://127.0.0.1:4175/studio/index.html` (atau `http://127.0.0.1:4175/`)
   - Editor Rig Manual: `http://127.0.0.1:4175/studio/rig.html`
   - Preview 3D-to-2D (Three.js): `http://127.0.0.1:4175/poc-bingo-3d-2d.html`
   - Uji vokal & lip-sync Popo: `http://127.0.0.1:4175/blender/characters/popo/bicara/index.html`

2. **Mode Dev penuh (Vite + Express + Gemini TTS):**
   *(Membutuhkan `npm install` di dalam `rig-gambar/` terlebih dahulu.)*
   ```bash
   cd rig-gambar
   npm run dev        # Server Express + Vite di http://localhost:3000
   npm run build      # Build produksi ke rig-gambar/dist/
   npm run lint       # Type-check TypeScript (tsc --noEmit)
   npm test           # Unit test Node (node --test test/engine.test.mjs)
   ```

3. **Render Contact Sheet QA & MP4 (Chrome/CDP atau Electron):**
   ```bash
   cd rig-gambar
   npm run qa:chrome -- --scene scenes/shot05_rainy_porch.json
   npm run render:chrome -- --scene scenes/shot05_rainy_porch.json
   npm run sync:scenes
   ```

---

## Aturan AI & Kolaborasi Tim

- Baca **[`AGENTS.md`](AGENTS.md)** (dirujuk oleh `CLAUDE.md` & `.cursorrules`) sebelum mengubah engine, karakter, atau scene.
- Untuk kolaborasi paralel multi-agent, baca [`WORKFLOW_TEAM.md`](WORKFLOW_TEAM.md).
- Untuk panduan skill AI, lihat [`.agents/skills/character-creation/SKILL.md`](.agents/skills/character-creation/SKILL.md) (Blender) dan [`.agents/skills/movie-creation/SKILL.md`](.agents/skills/movie-creation/SKILL.md) (staging & Puppet Studio).
