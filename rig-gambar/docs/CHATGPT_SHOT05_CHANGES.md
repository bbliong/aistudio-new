# Catatan Perubahan ChatGPT — Perbaikan Full-Rig & Ekspresi Berlapis Shot 05

**Commit rujukan:** `23b607383f03c3929a7c8e9764f08d6ed4453469` (`Fix Shot 05 full rigs, layered expressions and arm deformation; document AI handoff`, 12 Desember 2026)  
**Scene aktif yang diuji:** [scenes/shot05_rainy_porch.json](../scenes/shot05_rainy_porch.json) (16 detik, `1920×1080 @30fps`, 4 cut)

---

## 1. Ringkasan Dampak Perbaikan

Perubahan ini mengangkat kualitas visual rig modular (`rigMode: "modular_full"`) pada **Shot 05** dari prototipe berisiko artefak menjadi animasi yang stabil dan ekspresif:
- **Kepala tidak lagi bergoyang / lepas dari leher** saat karakter menulis, mengangguk, maupun berputar (*turnaround*).
- **Ekspresi wajah terasa hidup** karena mata, alis, hidung, dan mulut digambar berlapis di atas kepala bersih (`head_base_clean.png`) tanpa mengganti seluruh sprite kepala saat berbicara atau berkedip.
- **Kedipan mata & gerak mulut bicara berjalan independen**: mulut menutup rapat saat jeda dialog sambil tetap bisa berkedip natural.
- **Lengan tidak terlipat/gepeng pada siku dan pergelangan** berkat orientasi mesh mengikuti tangen *centerline* hasil deformasi serta *fade* lembut di pangkal bahu.
- **Aksesori pegangan selaras warna telapak tiap karakter** (tidak lagi mewarisi warna biru/krem milik Bluey).

---

## 2. Daftar Lengkap 15 File yang Diubah / Ditambahkan (`23b6073`)

| Kategori | File | Perubahan |
| --- | --- | --- |
| Dokumentasi | [README.md](../../README.md) | Menambahkan seksi *Handoff AI — perbaikan Shot 05, 12 Desember 2026* (+141 baris) |
| Konfigurasi Rig | [shared/characters/bambang/character-full.json](../../shared/characters/bambang/character-full.json) | Definisi `modular_full` lengkap untuk Bambang (+332 baris) |
| Konfigurasi Rig | [shared/characters/belang/character-full.json](../../shared/characters/belang/character-full.json) | Definisi `modular_full` lengkap untuk Belang (+490 baris) |
| Konfigurasi Rig | [shared/characters/bobol/character-full.json](../../shared/characters/bobol/character-full.json) | Definisi `modular_full` lengkap untuk Bobol (+388 baris) |
| Aset Kepala Bersih | [shared/characters/bambang/full-rig/head_base_clean.png](../../shared/characters/bambang/full-rig/head_base_clean.png) | Kepala dasar bersih tanpa mata/alis/hidung/mulut/kumis |
| Aset Kepala Bersih | [shared/characters/belang/full-rig/head_base_clean.png](../../shared/characters/belang/full-rig/head_base_clean.png) | Kepala dasar bersih tanpa mata/alis/hidung/mulut/kumis |
| Engine Rig & Deformasi | [engine/rig.js](../engine/rig.js) | Menambahkan `head_pivot_z_offset` pada `geom.headPivotZ` dan `head_motion_scale` pada `angles.head_deg` |
| Engine Rig & Deformasi | [engine/modular_rig.js](../engine/modular_rig.js) | Sinkronisasi `getModularHeadMetrics` ke deformasi torso, logika `speaking` pada `selectModularFaceSprites`, serta `selectModularHeadSprite` |
| Engine Rig & Deformasi | [engine/modular_actor.js](../engine/modular_actor.js) | Tangen *centerline* + *fade* di `drawVerticalArmAlongChain`, kelopak `continuousBlink`, `referenceWidth`/`referenceHeight`, dan mode `layout.head.composite` |
| Loader Aset | [engine/assets.js](../engine/assets.js) | Dukungan `meta.region` crop & `meta.maskEllipses` clipping pada canvas offscreen saat memuat sprite |
| Aksesori | [engine/accessories/cardboard_box.js](../engine/accessories/cardboard_box.js) | Membaca `charConfig.modularRig.pawColor` dan `pawOutline` untuk jari penahan gulungan kardus |
| Aksesori | [engine/accessories/writing_pen.js](../engine/accessories/writing_pen.js) | Membaca `charConfig.modularRig.pawColor` dan `pawOutline` untuk jari pemegang pena |
| Scene & Manifest | [scenes/shot05_rainy_porch.json](../scenes/shot05_rainy_porch.json) | Memakai `character-full.json` dan menyelaraskan cast serta ekspresi Shot 05 |
| Scene & Manifest | [scenes/index.json](../scenes/index.json) | Sinkronisasi manifest scene aktif |
| Pengujian | [test/engine.test.mjs](../test/engine.test.mjs) | Menambahkan 2 suite test baru (#23 dan #24) untuk stabilitas leher, region sprite, kedipan, dan jeda dialog |

---

## 3. Breakdown Teknis 5 Perbaikan Utama

### A. Stabilisasi Pivot Kepala & Coupling Deformasi Torso
- **Masalah sebelumnya**: Pivot kepala default (`torso_z0 + 2.05`) terlalu tinggi untuk proporsi tubuh `full-rig` yang lebih pendek dengan kepala terpisah, sedangkan gerak dari `headPhrases`, tatapan, bicara, `nod_ack`, dan *turnaround* saling bertumpuk.
- **Solusi**:
  - `engine/rig.js`: Menambahkan `p.head_pivot_z_offset ?? 2.05` ke `geom.headPivotZ` (membentuk `M_head` sebagai anak `M_chest` pada pivot leher yang tepat) dan mengalikan `angles.head_deg` dengan `charConfig.proportions.head_motion_scale ?? 1`. Konfigurasi `full-rig` memakai `head_pivot_z_offset: 1.15` dan `head_motion_scale: 0.45`, sementara rig lama tetap memakai default `2.05` dan `1.0`.
  - `engine/modular_rig.js`: `getModularHeadMetrics` menghitung `neckHeight`, `turnOffset = turnHipLagX * 0.35 + turnHeadLeadX * 0.65`, dan `neckOffset` dari `ffdSkew` serta `ffdBend` sehingga kepala selalu menempel presisi pada leher atas torso.

### B. Ekspresi Wajah Berlapis, Region Crop + Ellipse Mask, & Continuous Blink
- **Masalah sebelumnya**: Mengganti gambar kepala penuh menyebabkan transisi ekspresi terasa patah, dan beberapa ekspor sprite wajah Belang masih menyisakan fragmen fitur lain atau terpotong di bagian bawah.
- **Solusi**:
  - `shared/characters/*/full-rig/head_base_clean.png` (Bambang & Belang): Kepala dasar bersih dengan siluet, telinga, pola bulu, moncong, dan kalung tetap utuh.
  - `engine/assets.js`: Menambahkan pemotongan `meta.region` (`[x, y, width, height]`) dan *clipping* `meta.maskEllipses` (`[cx, cy, rx, ry, angleRad]`) ke canvas transparan per region saat aset dimuat — menjaga resolusi asli file sumber tanpa merusak aset lain.
  - `engine/modular_actor.js`: Memakai `layout.head.referenceWidth` dan `referenceHeight` sebagai acuan koordinat normalisasi `nx`/`ny`, menambahkan mode `continuousBlink` (saat kedipan penuh `forcedUpperLid >= 1`, mata terbuka diganti kurva garis kelopak agar tidak tampak berongga), serta mempertahankan fallback `layout.head.composite` melalui `selectModularHeadSprite`.

### C. Sinkronisasi Bicara vs Kedipan Independen
- **Solusi (`engine/modular_rig.js`)**: `selectModularFaceSprites` kini memeriksa `faceState.speaking > 0.01` ketika `faceState.enabled` aktif. Jika `speaking === 0` (jeda antarkalimat), mulut otomatis menutup walaupun schedule frame masih menandai `torso_talk`. Kedipan mata (`eyes_sleep` / `forcedUpperLid`) tetap bisa berjalan bersamaan saat karakter berbicara.

### D. Deformasi Lengan Vertikal Mengikuti Tangen Centerline & Blending Tepi
- **Masalah sebelumnya**: Arah melintang strip mesh lengan dihitung dari sudut tulang mentah sehingga lipatan siku/pergelangan dapat terpuntir atau terlipat.
- **Solusi (`engine/modular_actor.js`)**: `drawVerticalArmAlongChain` mengambil sampel titik tengah rantai lengan terlebih dahulu (`centers`), lalu menghitung vektor tegak lurus `px = -dz / length`, `pz = dx / length` dari tangen `(dx, dz)` kurva terdeformasi. Ditambahkan pula `smoothstep(uMin, uMin + 0.12, v1)` pada `ctx.globalAlpha` untuk menyamarkan sambungan bahu dan bagian lengan bawah (`uMin`), dengan kalibrasi `arm_h_world: 0.29` pada Bambang & Belang.

### E. Warna Telapak Dinamis pada Properti
- **Solusi (`engine/accessories/writing_pen.js` & `engine/accessories/cardboard_box.js`)**: Jari dan bantalan telapak yang memeluk pena maupun gulungan kardus kini membaca `charConfig?.modularRig?.pawColor` dan `pawOutline` alih-alih warna statis Bluey.

---

## 4. Pemetaan Rig Aktif di Shot 05

| Aktor (`scenes/shot05_rainy_porch.json`) | Konfigurasi Aktif | Paket Sprite |
| --- | --- | --- |
| `bambang_foyer_writer` | [shared/characters/bambang/character-full.json](../../shared/characters/bambang/character-full.json) | `bambang/full-rig` (ekspresi terpisah v2 + `head_base_clean.png`) |
| `oren_foyer_door`, `oren_porch_umbrella` | [shared/characters/bobol/character-full.json](../../shared/characters/bobol/character-full.json) | `bobol/full-rig` (kepala kosong + wajah terpisah) |
| `bluey_porch_box` (tampilan/dialog: **Belang**) | [shared/characters/belang/character-full.json](../../shared/characters/belang/character-full.json) | `belang/full-rig` (`head_base_clean.png` + wajah crop `region`/`maskEllipses`) |

*(ID `bluey_porch_box` sengaja dipertahankan untuk kompatibilitas target tatapan dan transcript.)*

---

## 5. Verifikasi & Catatan Replikasi untuk Karakter Berikutnya

- **Unit Test (`test/engine.test.mjs`)**:
  - Test #23: memvalidasi seluruh aset `character-full.json` Shot 05, batas `region`, dan rotasi kepala Bambang tetap menempel pada pivot leher sepanjang rentang frame menulis, mengangguk, dan berputar.
  - Test #24: memvalidasi lapisan wajah terpisah mempertahankan arah tatapan (`gaze`), kedipan, dan menutup mulut saat jeda dialog.
- **Workaround Render Chrome pada Node 20**: Jika `npm run qa:chrome` gagal dengan `WebSocket is not defined` di Node 20, injeksikan `ws` terlebih dahulu:
  ```powershell
  node --input-type=module -e "import WebSocket from 'ws';globalThis.WebSocket=WebSocket;process.argv.splice(1,0,'tools/render_chrome.mjs');await import('./tools/render_chrome.mjs');" -- --qa-only --scene scenes/shot05_rainy_porch.json --out out/shot05_full_rig
  ```
- **Langkah untuk karakter `full-rig` berikutnya** (`ireng`, `poncat`, `cupi`, `pontu`):
  1. Siapkan `head_base_clean.png` jika sprite kepala ekspresi masih memiliki fitur wajah terbakar (*baked*).
  2. Buat `shared/characters/<nama>/character-full.json` dengan acuan struktur `bambang/character-full.json` (atau `belang/character-full.json` bila butuh `region` & `maskEllipses`), set `head_pivot_z_offset: 1.15`, `head_motion_scale: 0.45`, `arm_h_world`, serta `modularRig.pawColor` / `pawOutline`.
  3. Verifikasi via `npm test`, `npm run lint`, `npm run build`, dan inspeksi Contact Sheet QA.
