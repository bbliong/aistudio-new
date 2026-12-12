# Puppet Studio 2D — Multi-Angle Rigged Sprite Engine

Proyek khusus animasi kartun 2D bergaya *Bluey* berbasis **HTML5 Canvas 2D + Multi-Angle Turnaround (Depan / 3-4 Kanan / 3-4 Kiri / Belakang) + Electron Headless Capture + Blender 5.3 VSE MP4 Encoder**.

---

## Struktur Proyek & Aturan AI

> **Panduan untuk AI Agent:** Baca **`AGENTS.md`** (juga dirujuk oleh `CLAUDE.md` & `.cursorrules`) sebelum membuat scene, aksesori, atau mengubah modul engine.

- `engine/` — Mesin animasi modular murni berbasis fungsi waktu `renderFrame(t)`:
  - `math.js`: kurva `smootherstep` C2, `plateauC2`, `sampleSmoothTrack`, transformasi matriks 2D.
  - `skinning.js`: *mesh & strip skinning* lengkung bebas *seam* untuk torso, lengan, kaki, dan ekor.
  - `path.js`: lintasan `"static"`, `"loop_and_approach"` (lari memutar multi-sudut + zoom), dan `"keyframes"` bebas.
  - `rig.js`: *forward kinematics* bersendi (`wave_jump`, `run_zoom`, `toycar_natural`, atau `custom`).
  - `camera.js`: evaluator kamera murni (`static` & `push_in` logaritmik + bokeh).
  - `multi_rig.js`: evaluator multi-karakter (`mode: "multi_rig"`) dengan dukungan `proportionOverrides` & depth layer (`mid`/`front`).
  - `compositing.js`: bayangan lantai *cel-multiply* + per-telapak kaki (FK), pencahayaan lingkungan `source-atop`, *occlusion masks*, dan atmosfer ruang.
  - `accessories/`: registri aksesori modular (`index.js`, `granny_glasses.js`, `laundry_basket.js`) yang bisa diperluas tanpa menyentuh `renderer.js`.
  - `actor_drawer.js`: modul bersama penggambaran tubuh karakter untuk single-rig maupun multi-rig.
  - `assets.js`: pemuat JSON & paket sprite karakter secara asinkron.
  - `renderer.js`: orkestrator tipis `PuppetStageRenderer` dan generator *Contact Sheet QA*.
  - `studio_player.js`: kontroler UI pemutar interaktif (manifest scene, playback FPS, scrubber, pintasan keyboard, modal QA).
  - `props.js`: properti scene (mobil-mobilan vektor bawaan atau sprite gambar) dengan lintasan `x/y/scale/rot/flip` dan layer `behind`/`front`.
- `characters/` — Paket karakter ilustrasi ter-rig (`bluey`, `bobol`, `bambang`, `popo`, dll.).
- `backgrounds/` & `public/assets/` — Latar 16:9 & 9:16.
- `scenes/` — Definisi adegan deklaratif dalam format JSON (`shot01`–`shot04`). Preset `custom` mendukung envelope `runs`, `kneels`, `reaches`, `carries`, `grips`, `lifts`, `plays`, `holds`, `jumps`, `landings`, `waves`, dan `headPhrases`.
- `index.html` & `studio/index.html` — UI pemutar interaktif yang memanggil `engine/studio_player.js`.
- `tools/` — CLI preview (`serve.mjs`), render headless + MP4 (`render.mjs`), serta pemotong sheet Gemini (`prepare_sprites.py`, `cut_turnaround.py`).
- `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `WORKFLOW_TEAM.md` — Aturan standar arsitektur, kualitas kompositing, dan kolaborasi multi-agent.

---

## Perintah Utama (jalankan di `c:\Projects\MUSE\puppet-studio`)

1. **Buka Studio Preview Interaktif di Browser:**
   ```powershell
   npm run preview
   ```
   Buka `http://127.0.0.1:4175/studio/index.html` (tekan `Space` untuk Play/Pause, `←` / `→` untuk geser 1 frame).

2. **Jalankan Unit Test Engine:**
   ```powershell
   npm test
   ```

3. **Render Contact Sheet QA Cepat (~2 detik):**
   ```powershell
   npm run qa -- --scene scenes/shot01_wave_jump.json
   npm run qa -- --scene scenes/shot02_run_zoom.json
   ```
   Hasil ada di `out/<id_scene>/contact_sheet.png`.

4. **Render Video MP4 Full HD 1920×1080 @30fps:**
   ```powershell
   npm run render -- --scene scenes/shot02_run_zoom.json
   ```
   Hasil tersimpan di `out/shot02_run_zoom/shot02_run_zoom.mp4`.

---

## Cara Menambah Karakter atau Scene Baru

1. **Potong sheet 6 komponen dari Gemini (`prepare_sprites.py`):**
   ```powershell
   npm run cut:sheet -- --sheet "path\ke\sheet.png" --out "characters\karakter_baru\sprites"
   ```
2. **Potong sprite Depan + Belakang (`cut_turnaround.py`):**
   ```powershell
   npm run cut:turnaround -- --raw "path\ke\turnaround.jpg" --ref "characters\karakter_baru\sprites\torso_smile.png" --out-dir "characters\karakter_baru\sprites"
   ```
3. Duplikat `characters\bluey\character.json` ke `characters\karakter_baru\character.json`, lalu buat file JSON baru di `scenes\`.

## Shot 03 — Versi Gerak Natural

Studio sekarang membuka `scenes/shot03_toycar_natural.json`. Pilih **Shot 03 — Mobil-Mobilan · Gerak Natural (Codex)** di dropdown; versi awal **Mobil-Mobilan & Petualangan di Meja Kopi** tetap tersedia untuk perbandingan.

Pemutar interaktif memakai preview 960×540 agar scrubbing dan playback ringan. Render headless/MP4 tetap 1920×1080 dengan supersampling 2×.

Adegan 12 detik: dorong dan lepaskan mobil → dekati dan ambil dengan dua tangan → bawa sambil berjalan → antisipasi, lompat ke meja dan mendarat → dorong bolak-balik → angkat mobil. Ekspresi diberi jeda dan kedipan, tanpa pergantian mulut bicara terus-menerus.

- `path.interpolation: "smooth"` dan `props[].interpolation: "smooth"` menjaga kecepatan melewati waypoint, dengan jeda tanpa overshoot.
- Preset `toycar_natural` memakai IK telapak terhadap atap/sisi mobil serta IK kaki untuk menapak dan bergantian mengayun. `carries`, `grips`, `farContacts`, dan `lifts` mengatur kontak serta pengambilan/peletakan mobil. Envelope memakai waktu detik `[mulai masuk, penuh, mulai keluar, selesai]`.
- `rendering.meshSkinning` mengganti strip bertumpuk dengan mesh bertekstur agar tekukan tidak membentuk gerigi. Supersampling 2×, pelembutan tepi 0,32 px, dan penyesuaian kontras/saturasi diterapkan sekali pada gabungan karakter dan mobil. Sprite sumber tetap dipakai; wajah dan sudut pandang mengikuti aset yang tersedia.

Render di Linux/macOS/Windows dengan **Node 22+**, **Chrome/Chromium**, dan **FFmpeg** (tanpa Electron/Blender):

```bash
npm run qa:chrome -- --scene scenes/shot03_toycar_natural.json
npm run render:chrome -- --scene scenes/shot03_toycar_natural.json
```

Jika Chrome tidak terdeteksi, tambahkan `--chrome /path/to/chrome` atau set `CHROME_BIN`. `FFMPEG_BIN` dapat menunjuk executable FFmpeg. Hasil: `out/shot03_toycar_natural/contact_sheet.png` dan `out/shot03_toycar_natural/shot03_toycar_natural.mp4` (1920×1080, 30 fps). Perintah Electron/Blender di atas tetap tersedia.
