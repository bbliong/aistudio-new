# Puppet Studio 2D — Multi-Angle Rigged Sprite Engine

**Shot 07 · Jeruk Jujur** berlangsung 9,8 detik. Oren mencoba menyembunyikan rasa asam dari Ido di meja piknik. Naskah, storyboard enam panel, pilihan rig, timing ekspresi, master suara, dan petunjuk ekspor tersedia di [catatan produksi Shot 07](storyboards/shot07_jeruk_jujur.md).

Proyek khusus animasi kartun 2D bergaya *Bluey* berbasis **HTML5 Canvas 2D + Multi-Angle Turnaround (Depan / 3-4 Kanan / 3-4 Kiri / Belakang) + Electron Headless Capture + Blender 5.3 VSE MP4 Encoder**.

---

## Struktur Proyek & Aturan AI

> **Panduan untuk AI Agent:** Baca **`AGENTS.md`** (juga dirujuk oleh `CLAUDE.md` & `.cursorrules`) sebelum membuat scene, aksesori, atau mengubah modul engine.

Untuk storyboard, staging, rig, palet warna, dan QA film di Codex, gunakan [panduan instalasi dan penggunaan Movie Creation](docs/install-movie-creation.md).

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

## Handoff AI — perbaikan Shot 05, 12 Desember 2026

Baca AGENTS.md sebelum mengubah engine, karakter, atau scene. Scene aktif pada
scenes/index.json adalah scenes/shot05_rainy_porch.json, berdurasi 16 detik,
1920 × 1080, 30 fps, dengan empat cut. Choreography tetap berada di JSON.

### Rig yang digunakan

| Aktor dalam scene | Konfigurasi aktif | Sumber sprite |
| --- | --- | --- |
| bambang_foyer_writer | characters/bambang/character-full.json | bambang/full-rig, tubuh terbaru bernama Indonesia dan ekspresi terpisah v2 yang utuh |
| oren_foyer_door dan oren_porch_umbrella | characters/bobol/character-full.json | bobol/full-rig, kepala kosong dan wajah terpisah |
| bluey_porch_box | characters/belang/character-full.json | belang/full-rig, tubuh terbaru dan wajah yang dipisah saat pemuatan |

ID bluey_porch_box dipertahankan karena dipakai oleh target tatapan dan transcript.
Nama tampilan serta dialognya sudah menjadi Belang. Ketiga konfigurasi memakai
rigMode modular_full. File character.json lama tetap tersedia untuk scene lain.
Perubahan kalibrasi Shot 05 dilakukan pada character-full.json.

Jalur render dimulai dari studio_player.js, kemudian renderer.js, multi_rig.js,
rig.js, actor_drawer.js, dan modular_actor.js. assets.js memuat konfigurasi serta
sprite. modular_rig.js menentukan aktivitas, ekspresi, dan posisi kepala.
rendering.meshSkinning harus aktif.

### Mengapa kepala sebelumnya bergoyang

Pivot kepala lama berada pada torso_z0 + 2.05. Full-rig terbaru memiliki kepala
terpisah dan badan lebih pendek sehingga titik putar tersebut kurang sesuai.
Gerakan tambahan dari headPhrases, tatapan, speech, nod_ack, dan turnaround juga
bertumpuk.

Konfigurasi full-rig sekarang memakai head_pivot_z_offset 1.15 dan
head_motion_scale 0.45. rig.js membentuk M_head sebagai anak M_chest pada pivot
leher tersebut. Nilai default rig lama tetap 2.05 dan 1.0. getModularHeadMetrics
mengikuti offset deformasi bagian atas torso, termasuk ffdSkew, ffdBend, dan
head-lead/hip-lag ketika berputar.

Saat menyesuaikan kepala, periksa centerZFromTorso0, widthWorld, heightWorld,
head_pivot_z_offset, dan sambungan dengan torso sebagai satu kesatuan. Jangan
mengatasi masalah pivot hanya dengan menambah keyframe. Test menyapu frame
Bambang saat menulis, mengangguk, dan berputar untuk memastikan pivot kepala
tetap menempel pada chest serta posisi kepala bergerak kontinu.

### Wajah terpisah dan bicara

Percobaan awal memakai kepala ekspresi utuh melalui composite. Konfigurasi aktif
Bambang dan Belang sekarang memakai head_base_blank dengan lapisan mata, alis,
hidung, dan mulut yang digambar sendiri-sendiri. Pergantian ekspresi tidak lagi
mengganti seluruh kepala.

Dua file full-rig/head_base_clean.png dibuat dengan ImageGen dari
10_semua_potongan_master/02_kepala_senyum.png masing-masing karakter. Instruksi
edit meminta penghapusan mata, alis, hidung, mulut, dan kumis sambil mempertahankan
siluet, telinga, pola bulu, moncong, serta kalung yang ada. Transparansi dipertahankan.
Ini merupakan aset turunan baru, sehingga posisi lapisan wajah dikalibrasi kembali.

Bambang menggunakan PNG ekspresi terpisah v2 yang masih utuh di full-rig.
Sebagian ekspor wajah Belang memotong bagian bawah mata atau mulut dan membawa
fragmen fitur lain. Untuk bagian tersebut, konfigurasi mengambil region dari
artwork ekspresi utuh dalam paket Belang yang sama. Mulut tertutup menggunakan
potongan mulut_mengantuk.png yang dikalibrasi.

Metadata sprite region berisi [x, y, width, height] dalam piksel sumber.
maskEllipses berisi [cx, cy, rx, ry, angleRad] relatif terhadap region.
assets.js menyiapkan canvas transparan per region ketika aset dimuat.
width dan height metadata tetap menyatakan ukuran PNG sumber. Test memeriksa
dimensi PNG serta batas region.

referenceWidth dan referenceHeight pada modularRig.head menjadi acuan ukuran
lapisan karena resolusi kepala hasil pembersihan berbeda dari sprite ekspresi.
Posisi nx/ny adalah koordinat normal relatif terhadap kotak kepala.

Pupil dan kelopak mengikuti faceState dari acting.js. Belang memakai
eyes.continuousBlink agar mata tetap pada posisi yang sama. Saat kedipan penuh,
gambar mata terbuka diganti garis kelopak pada dasar kepala, sehingga tidak
terlihat sebagai rongga gelap dengan bingkai mata terbuka.

selectModularFaceSprites memakai speaking dan speechOpen. Jika speaking bernilai
nol, mulut menutup walaupun schedule masih bertuliskan torso_talk. Kedipan dapat
terjadi sambil mulut tetap berbicara. Sinkronisasi ini berbasis timing transcript
dan envelope suku kata sintetis. Sinkronisasi fonem dari waveform TTS belum
diimplementasikan.

### Perbaikan lengan dan pegangan

Sprite lengan vertikal memiliki bahu di atas dan telapak di bawah. Engine
memetakan panjang sprite ke rantai FK upper arm, forearm, dan hand. Arah near dan
far berbeda karena rantai rest pose memanjang ke sisi berlawanan.

drawVerticalArmAlongChain kini menghitung arah melintang setiap baris mesh dari
tangen centerline hasil deformasi. Ini menjaga lebar strip mengikuti tekukan
siku dan pergelangan. Fade sepanjang 0.12 bagian awal strip membantu menyamarkan
batas bahu dan bagian forearm yang digambar ulang di depan torso melalui uMin.
arm_h_world Bambang dan Belang disetel 0.29 untuk menyesuaikan proporsi sprite.

writing_pen dan cardboard_box membaca modularRig.pawColor dan pawOutline agar
jari tambahan pada pegangan sesuai dengan karakter. Warna tangan lama yang
terbawa dari Bluey menyebabkan ketidakcocokan pada Belang. Properti tetap
mengikuti matriks tangan. Periksa titik kontak pena, gulungan, telapak, dan
layering saat mengubah panjang lengan atau posisi bahu.

### Langkah verifikasi dan kelanjutan kerja

1. Jalankan npm test, npm run lint, dan npm run build setelah edit terakhir.
2. Render Shot 05 memakai npm run qa:chrome -- --scene scenes/shot05_rainy_porch.json.
3. Periksa qaFrames 24, 58, 105, 134, 195, 246, 305, dan 445 untuk seluruh cut.
4. Periksa frame 98–113 dan 159–174 untuk menulis, anggukan, serta putaran Bambang.
5. Periksa frame 90–105 dan 295–310 untuk perubahan mulut dan kedipan independen.
6. Periksa frame 105 dan 305 dalam ukuran besar untuk sambungan bahu, tekukan siku,
   arah telapak, serta kontak dengan pena dan gulungan.
7. Periksa kaki, bayangan, occlusion doorway, volume tubuh saat berputar, serta
   kontinuitas gerak melalui playback. Contact sheet hanya menampilkan sampel.
8. Bila mengubah judul atau daftar scene, jalankan npm run sync:scenes sebagai
   Studio Lead. Perintah tersebut juga mengurutkan ulang manifest.

Verifikasi terakhir menghasilkan 24 tes lulus, lint bersih, dan build berhasil.
Build masih menampilkan peringatan Vite tentang penggunaan __dirname pada
vite.config.ts. Contact sheet seluruh cut dan rangkaian frame wajah telah
diperiksa. Audio TTS langsung belum diuji pada pekerjaan ini.

### Menjalankan preview dan render di lingkungan ini

Gunakan npm run dev untuk server Express/Vite, termasuk endpoint TTS.
npm run preview:studio menjalankan preview statis khusus studio.
npm run preview adalah preview hasil build Vite. Perintah cut:sheet dan
cut:turnaround yang disebut pada panduan lama belum terdaftar di package.json.

CLI render_chrome.mjs membutuhkan WebSocket global. Node aktif saat pemeriksaan
adalah v20.20.2 sehingga pemanggilan biasa gagal dengan WebSocket is not defined.
Percobaan Node 22 lokal juga pernah terputus dari Chrome. Pemeriksaan berhasil
menggunakan ws yang sudah tersedia di node_modules melalui perintah berikut.

~~~powershell
node --input-type=module -e "import WebSocket from 'ws';globalThis.WebSocket=WebSocket;process.argv.splice(1,0,'tools/render_chrome.mjs');await import('./tools/render_chrome.mjs');" -- --qa-only --scene scenes/shot05_rainy_porch.json --out out/shot05_full_rig
~~~

Ini adalah workaround lingkungan yang telah diuji. ws bukan dependensi langsung
yang dideklarasikan proyek, sehingga ketersediaannya perlu diperiksa pada mesin
lain. Output QA adalah artefak lokal. Untuk membuat MP4, gunakan jalur render
yang sama dengan FFmpeg tersedia dan hilangkan --qa-only.

---

## Pembaruan Terbaru — Smooth Arm Skinning, Micro-Expression Bluey & 9 Karakter Full-Rig Modular

Pembaruan lanjutan pada cabang `main` menyempurnakan kualitas deformasi lengan, memisahkan ekspresi sedih vs khawatir, menghadirkan sistem micro-expression ala **Bluey/Bingo**, serta membuka **9 karakter full-rig modular** yang siap dipakai lintas scene.

### 1. Perbaikan Lengan Anti-Pinch & Sambungan Bahu Natural
- **Smooth Arm Strip (`buildSmoothArmStrip` di `engine/modular_rig.js`)**: merapikan centerline rantai bahu–siku–pergelangan lewat 4 pass curve smoothing (dengan endpoint tetap), 2 pass tangent smoothing, dan 24 iterasi anti-pinch inner-rail guard agar lekukan siku tidak tampak patah atau terjepit tajam.
- **Perbaikan Fade Bahu (`engine/modular_actor.js`)**: membatasi alpha-fade di `drawVerticalArmAlongChain()` khusus saat `uMin > 0` (bagian forearm overlap di depan torso), sehingga pangkal bahu penuh (`uMin === 0`) tidak lagi terlihat transparan atau terputus.
- **Pelunakan Pose Menulis (`engine/rig.js`)**: sudut pose `writeEnv` pada siku dan pergelangan tangan dihaluskan agar lengan tampak alami saat memegang pena atau properti meja.

### 2. Pemisahan `worried` vs `sad`/`crying` & Mulut Bicara Berbasis Mood
- **`worried` Tidak Memicu Air Mata (`engine/modular_rig.js`)**: `torso_worried` dan mood `worried` kini memakai mata normal (`eyes_normal`) dengan pupil hidup, telinga tegak, dan alis khawatir (`eyebrows_sad`) tanpa `fx_teardrop`. `eyes_sad_crying`, telinga turun, dan air mata hanya aktif pada `torso_sad` / `torso_crying` atau mood `sad` / `crying`.
- **Artikulasi Mulut Bicara Sesuai Mood**: mood serius (`worried`, `angry`, `focused`, `skeptical`) secara otomatis menggunakan artikulasi mulut serius (`mouth_surprised_o` / `mouth_sad_frown`) saat berbicara, sementara dialog ceria tetap memakai mulut bicara ceria atau `head_laugh` pada kepala komposit.

### 3. Sistem Micro-Expression ala Bluey/Bingo (`engine/acting.js`, `engine/modular_actor.js`)
- **Preset Mood Baru & Kelopak Bawah Melengkung**: `BROW_MOOD_PRESETS` kini mendukung `shy` dan `smug` serta penyempurnaan `cheeky` dan `happy` dengan kelopak bawah melengkung asimetris (`lowerLid`, `lowerAsym`) dan sedikit dorongan pupil ke atas (*Duchenne cheek squint*).
- **Alis Kiri–Kanan Independen**: `drawModularHead()` memecah render alis menjadi setengah kiri dan kanan yang terpisah (`nearLift`/`farLift`, `nearTilt`/`farTilt`) untuk ekspresi asimetris seperti curiga, jail, atau tersipu.
- **Overlay Mata Dinamis untuk Kepala Komposit (`dynamicComposite`)**: karakter ber-sprite kepala komposit tetap mendapat pelacakan pupil hidup (`gaze`), catchlight, kedipan, kelopak atas/bawah melengkung, serta dukungan warna sklera heterokromia (`scleraTop` / `scleraBot`).

### 4. Daftar 9 Karakter Full-Rig Modular Siap Pakai

| ID Karakter | Path Konfigurasi | Tipe Kepala / Mata | Catatan |
| --- | --- | --- | --- |
| `bambang` | `characters/bambang/character-full.json` | Layered separated face | Kucing kuning full-rig modular (mata, alis, mulut, kumis terpisah) |
| `belang` | `characters/belang/character-full.json` | Layered separated face | Kucing putih-hitam full-rig modular |
| `bobol` (Oren) | `characters/bobol/character-full.json` | Layered separated face | Kucing oranye kecil full-rig modular |
| `cupi` | `characters/cupi/character-full.json` | Composite + `dynamicComposite` | Mata dinamis & kelopak melengkung dengan heterokromia biru/krem |
| `ido` | `characters/ido/character-full.json` | Composite + `dynamicComposite` | Kucing cokelat-belang dengan overlay mata & alis dinamis |
| `ireng` | `characters/ireng/character-full.json` | Composite + `dynamicComposite` | Kucing hitam dengan overlay mata & alis dinamis |
| `poncat` | `characters/poncat/character-full.json` | Composite + `dynamicComposite` | Kucing dengan overlay mata & alis dinamis |
| `pontu` | `characters/pontu/character-full.json` | Composite + `dynamicComposite` | Kucing abu-abu putih dengan overlay mata & alis dinamis |
| `popo` | `characters/popo/character-full.json` | Composite + `dynamicComposite` | Kucing dengan overlay mata & alis dinamis |

---

## Panduan Prompt AI: Transkrip → Storyboard → Scene JSON

Aturan wajib lengkap untuk semua agen AI (Codex, Claude, Gemini, Cursor) berada di **Bagian 4 `AGENTS.md`** (*Transcript-to-Storyboard & Scene Authoring Rules*). Secara ringkas, alur yang diikuti AI adalah:

1. **Urai Transkrip ke Beat Dialog Bernomor** (`speaker`, `actorId`, `text`, estimasi `start`/`end` ~11–14 karakter/detik + jeda reaksi `0.35–0.65` detik).
2. **Susun Tabel Storyboard Terlebih Dahulu** sebelum menulis JSON (`Cut ID`, timecode, background, framing kamera, cast & `depth`, blocking, trigger gerak, micro-expression + gaze, properti/cuaca).
3. **Gunakan `characters/<nama>/character-full.json`** dari tabel 9 karakter modular di atas dan aktifkan `acting` + `transcript[]` agar sinkronisasi mulut, lirikan (`eyeLeadSec`), alis asimetris, dan micro-expression berjalan otomatis.
4. **Bedakan `worried` vs `sad`** — pakai `worried` untuk khawatir/bingung (tanpa air mata), dan `sad`/`crying` hanya jika adegan memang menangis.
5. **Verifikasi Kontinuitas Visual** — arah hadap 180°, pivot berputar (`0.18–0.24s`), `occlusionMasks` untuk aktor `"depth": "mid"`, dan `qaFrames` di setiap puncak adegan.

**Contoh Prompt Siap Pakai untuk Meminta AI Membuat Scene dari Transkrip:**

```text
Ikuti AGENTS.md (terutama Bagian 4: Transcript-to-Storyboard & Scene Authoring Rules).
Buatkan storyboard table dan file scene baru `scenes/ep02_shot01_judul.json` dari transkrip berikut:

Pemeran:
- `cupi` -> `characters/cupi/character-full.json`
- `bambang` -> `characters/bambang/character-full.json`
- `bobol` (Oren) -> `characters/bobol/character-full.json`

Transkrip & nuansa adegan:
1. [0.4 - 3.2s] Bambang (warm, curiga halus -> cheerful): "..."
2. [3.7 - 6.8s] Cupi (shy -> happy): "..."
3. [7.3 - 10.2s] Oren (worried, bukan menangis): "..."

Ketentuan wajib:
- Tulis tabel storyboard per cut (lokasi, kamera, blocking, triggers, gaze, brows mood) lebih dulu.
- Sinkronkan `transcript[]` (`cutId`, `actorId`, `start`, `end`) dengan `cuts[]` dan `actors[]`.
- Gunakan micro-expression (`shy`, `smug`, `cheeky`, `happy`, `worried`, `curious`, dll.) dan staggered triggers.
- Isi `qaFrames` mewakili tiap cut & beat ekspresi kunci, lalu jalankan `npm test`, `npm run lint`, dan `npm run build`.
```

### Ringkasan Verifikasi Terbaru
- `npm test`: **28/28 unit test lulus** (mencakup `buildSmoothArmStrip`, pemisahan `worried` vs `sad`, validasi 6 karakter baru `character-full.json`, serta preset micro-expression & artikulasi mulut serius).
- `npm run lint` (`tsc --noEmit`) & `npm run build`: **0 error**.
- Visual QA Chrome (`out/shot05_full_rig/frames/f0105.png`, `f0195.png`, `f0445.png` dan render verifikasi 6 karakter baru `cupi`, `ido`, `ireng`, `poncat`, `pontu`, `popo`): sambungan bahu, lengkung siku, heterokromia Cupi, alis independen, dan kelopak bawah melengkung terverifikasi rapi.

