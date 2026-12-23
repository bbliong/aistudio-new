# Stage 8 Episode v2 — Review Feedback & TODO Notes untuk Agent Berikutnya

Tanggal tinjauan pengguna: **23-12-2026 21:55 WIB**  
Hasil yang ditinjau: `production/reviews/episode-v2/naoki-imajinasi-v2.mp4` (`1280×720`, `87,7 dtk`, `2.631 frame`)  
Status produksi: **`READY` (Revisi Episode v2.1 diperlukan — JANGAN anggap Tahap 8 selesai sebelum seluruh item P0 di bawah lulus verifikasi visual pada MP4 baru).**

---

## Ringkasan Masukan Pengguna (Kritis)

1. **Ekspresi kucing Halo masih kurang main** — alis, mata, dan mulut belum hidup padahal sudah banyak referensi ekspresi gaya Bluey dan 53–61 morph target asli di `profile.json`.
2. **Ekspresi Naoki juga terasa datar / tidak bermain** — padahal `naoki/r005` punya 41 morph target wajah + 2 rigid 3D `eyeMounts` yang terbukti ekspresif di `production/reviews/naoki/r005/acting.png`.
3. **Gerakan kaki tidak jalan / melayang (floating & foot-sliding)** — banyak adegan karakter bergeser tanpa langkah kaki yang sinkron atau mengambang di atas bayangan lantai.
4. **Banyak aspek sinematografi, staging, dan kualitas gerak lain yang masih kurang** — perlu audit visual menyeluruh frame-demi-frame dan perbaikan sistemik, bukan sekadar lulus tes kontrak kode.

---

## Akar Masalah Teknis yang Sudah Ditemukan (Langsung ke Kode)

### 1. Kunci Kontrol Ekspresi Salah Nama & Terbuang Diam-Diam (Silent Drop!)
Di `project/movie-generator/tools/build-episode-v2-scene.mjs` (`EXPR`, baris ~105–120) dan filter `validControls` di `project/movie-generator/engine/naoki_episode_v2.js` (baris ~299–307):
- **9 kontrol terbuang diam-diam pada 9 kucing Halo `r001`:**
  `face.CheekRaise.L`, `face.CheekRaise.R`, `face.LowerLidRaise`, `mouth.grin`, `face.EyeWide`, `face.Surprise.L`, `face.Surprise.R`, `face.BrowSad.L`, `face.BrowSad.R`.
- **5 kontrol terbuang diam-diam pada `ido/r002` & `popo/r002`:**
  `face.LowerLidRaise`, `mouth.grin`, `face.EyeWide`, `face.BrowSad.L`, `face.BrowSad.R`.
- **2 kontrol terbuang / tidak native pada `naoki/r005`:**
  `face.EyeWide`, `face.LowerLidRaise` (plus `EXPR` sama sekali belum memakai morph terkuat Naoki!).
- **Nama kunci ASLI yang harus dipakai:**
  - **Halo (`r001` 53 kontrol & `r002` 61 kontrol):**
    - Alis: `face.BrowInnerUp.L/R`, `face.BrowOuterUp.L/R`, `face.BrowDown.L/R`, `face.BrowAngry.L/R`
    - Mata: `face.EyeWide.L/R`, `face.Squint.L/R`, `face.Lid.L/R`, `face.LowerLidRaise.L/R`, `face.PupilDilate.L/R`, `face.blink.L/R`
    - Mulut & pipi: `face.Grin`, `mouth.smile`, `mouth.laugh`, `mouth.open`, `mouth.frown`, `mouth.cry`, `mouth.pucker`, `mouth.stretch`, `mouth.snarl`, `mouth.tongueOut`, `face.Smirk.L/R`, `face.Jaw.Mid`, `face.Quiver`, `face.NoseTwitch`, `face.CheekPuff.L/R` (dan `face.CheekRaise.L/R`, `face.BlushPop.L/R` pada `ido`/`popo` `r002`).
  - **Naoki (`naoki/r005`, 41 kontrol + `eyeMounts`):**
    - Alis: `face.BrowLift.L/R`, `face.BrowDrop.L/R`, `face.BrowAngry.L/R`, `face.BrowSad.L/R`, `face.BrowInnerUp.L/R`, `face.BrowOuterUp.L/R`
    - Mata: `face.Smile.L/R`, `face.Surprise.L/R`, `face.Squint.L/R`, `face.UpperClose.L/R`, `face.LowerClose.L/R`, `face.blink.L/R`
    - Mulut & pipi: `mouth.grin`, `mouth.smile`, `mouth.laugh`, `mouth.open`, `mouth.O`, `mouth.E`, `mouth.I`, `mouth.U`, `mouth.FV`, `mouth.SZ`, `mouth.MBP`, `mouth.teeth`, `face.Smirk.L/R`, `face.CheekRaise.L/R`, `face.CheekPuff`.

### 2. Ekspresi Statis (97,3% Hanya 1 Keyframe Per Shot!)
- Audit `naoki-imajinasi-v2.json` menunjukkan **109 dari 112 track aktor hanya punya 1 keyframe `controls` (`t: 0`)**!
- Akibatnya wajah karakter hanya "diam membeku" di satu pose ringan sepanjang shot (tidak ada antisipasi, lonjakan alis saat bicara/kaget, perpindahan *melirik → alis naik → senyum → tawa*, atau gerakan rahang/mulut ekspresif gaya Bluey).
- Pada saat dialog aktif, `sampleDialogViseme` di `naoki_episode_v2_eval.js` juga belum menggerakkan `face.Jaw.Mid` / `mouth.open` secara kuat bersamaan dengan aksen alis & pipi.

### 3. Kaki Melayang & Meluncur (Foot-Floating & Foot-Sliding)
- **Bug grounding satu arah di `project/movie-generator/engine/naoki_episode_v2.js` (baris ~315–325):**
  Kode saat ini hanya menaikkan karakter jika `minY < -0.005`, tetapi **TIDAK PERNAH menurunkan karakter ke lantai (`y = 0`) saat `minY > 0.005`** pada klip yang seharusnya berpijak! Karena `footLift` dihitung dari `Box3` pose rest sementara beberapa klip animasi menggeser tulang pelvis ke atas, seluruh tubuh karakter jadi **melayang di atas bayangan**.
- **Translasi posisi tanpa siklus langkah / kecepatan langkah tidak cocok (`MOVING_ACTORS`):**
  - `S27:naoki`: bergeser `0,46 m` sambil memutar klip non-jalan `MESHY_Stand_Wave_and_Sit_Down` (kaki tidak melangkah saat badan bergeser!).
  - `S13:naoki`: `AN_Mixamo_Walk` bergeser `0,30 m` dalam `2,8 dtk` (terlalu lambat dibanding laju siklus langkah → *moonwalk/slip*).
  - `S18–S19`: `popo` (`AN_Popo_run`), `naoki` (`AN_Mixamo_FastRun`), `belang/pobi/pobo` (`AN_Popo_run_chase`) bergeser `1,9–2,1 m` tanpa sinkronisasi `strideWorld` / kecepatan langkah klip.
  - `S22`: `popo` & `belang` (`AN_Popo_run_chase`) bergeser `2,5 m` dalam `6,5 dtk` (`0,38 m/dtk` — meluncur super lambat!).
- **Klip Halo yang kakinya statis/kaku:**
  - Banyak shot memutar `AN_Popo_06_sway`, `AN_Popo_43_explain`, `AN_Popo_49_present`, `AN_Popo_palms_respond` yang hampir tidak menggerakkan tulang kaki/lutut/pinggul.
  - **Perlu audit tulang kaki nyata** di `halo_showcase_anims.glb` dan `motion-library.json` (cek klip mana yang benar-benar punya rotasi paha/betis/kaki penuh + pakai 25 klip retarget Blender atau retarget ulang klip jalan/lari/lompat Halo jika siklus kakinya dangkal!).

---

## TODO Berurutan untuk Agent Berikutnya

### P0 — Perbaikan Ekspresi Wajah Gaya Bluey (Kucing Halo & Naoki)
- [ ] **P0.1 — Pemetaan Kontrol Wajah Per-Family Tanpa Silent Drop:**
  - Buat kamus preset ekspresi terpisah/tervalidasi untuk `NAOKI_HUMAN` (`naoki/r005`) dan `HALO_BIPED`/`HALO_QUADRUPED` (`r001` & `r002`) di `build-episode-v2-scene.mjs` (atau modul baru `project/movie-generator/engine/expression_presets.js`).
  - Tambahkan **unit test tegas** di `naoki-episode-v2.test.mjs` yang **GAGAL jika ada 1 pun kunci `controls` di scene yang tidak ada di `profile.json` karakter target** (zero silent drop!).
- [ ] **P0.2 — Animasi Ekspresi Multi-Beat (Bukan 1 Keyframe Statis):**
  - Setiap shot harus punya **minimal 3–5 beat ekspresi dinamis** per karakter aktif (antisipasi → *eye-lead* → lonjakan alis → puncak mulut/pipi → *settle*), dengan amplitudo berani (`0.85–1.0`) agar terbaca jelas di framing medium maupun close-up, terinspirasi referensi Bluey (`references/bluey-reference/`, `production/reviews/naoki/r005/acting.png`, `naoki-v10.js:danceExpression`).
  - Untuk kucing Halo: aktifkan **alis dramatis** (`BrowInnerUp`, `BrowOuterUp`, `BrowDown`, `BrowAngry`), **mata ekspresif** (`EyeWide.L/R`, `Squint.L/R`, `Lid.L/R`, `LowerLidRaise.L/R`, `PupilDilate.L/R`), **mulut variatif** (`face.Grin`, `mouth.laugh`, `mouth.open`, `mouth.frown`, `mouth.cry`, `mouth.pucker`, `mouth.stretch`, `mouth.tongueOut`, `face.Smirk.L/R`, `face.Jaw.Mid`), **blush/pipi**, serta **telinga & kumis/hidung** (`NoseTwitch`, `ear.L/R`).
  - Untuk Naoki: gunakan penuh `face.BrowLift.L/R`, `face.BrowDrop.L/R`, `face.BrowAngry.L/R`, `face.BrowSad.L/R`, `face.Smile.L/R`, `face.Surprise.L/R`, `face.Squint.L/R`, `mouth.grin`, `mouth.laugh`, `mouth.open`, `face.Smirk.L/R`, `face.CheekRaise.L/R`, `face.CheekPuff`, dan gerakan tatapan 3D `eyeMounts` yang aktif berpindah antar lawan bicara & properti.
  - Sinkronkan dialog (`sampleDialogViseme`) dengan dorongan `face.Jaw.Mid` / `mouth.open` + aksen alis saat suku kata bertekanan, tetap menjaga prioritas penutupan bilabial `M/B/P`.
  - Buat **contact sheet close-up ekspresi** khusus (Naoki + Popo + Ido + Pobo + Belang + Bambang di berbagai emosi) dan verifikasi visual dengan mata sebelum render penuh!

### P0 — Perbaikan Gerakan Kaki, Grounding Lantai & Anti-Melayang
- [ ] **P0.3 — Audit Siklus Kaki Nyata pada Klip Halo & Naoki:**
  - Buat skrip inspeksi (`node`) yang mengukur amplitudo rotasi tulang `Thigh/Shin/Foot` dan perpindahan ketinggian kaki per klip pada `halo_showcase_anims.glb`, `naoki_meshy_raw_anims.glb`, dan 25 klip retarget Blender.
  - Identifikasi dan ganti klip jalan/lari/main yang kakinya kaku atau melayang dengan klip yang memiliki siklus langkah penuh (atau tambah retarget Blender baru untuk jalan/lari/lompat/duduk kucing Halo jika stok klip yang kakinya aktif masih kurang).
- [ ] **P0.4 — Perbaiki Grounding Lantai Dua Arah + Foot-Locking / Stride Sync:**
  - Perbaiki `sampleSingleActor` di `project/movie-generator/engine/naoki_episode_v2.js`:
    - Untuk setiap aktor dengan `planted: true` (tidak sedang melompat udara), tarik posisi Y akar (`entry.root.position.y`) secara **dua arah** berdasarkan titik terendah telapak kaki/kontak (`minY`) sehingga kaki tumpuan selalu menapak tepat di `y = 0` (`|minY| < 0.005 m`), TIDAK melayang di atas bayangan dan TIDAK tenggelam.
    - Tambahkan metrik audit otomatis di `metrics.json` & tes: **ukur `maxFootHoverMeters` (maksimum jarak kaki terendah ke lantai saat `planted: true`) dan `footSlidingMeters` (perpindahan kaki saat menapak)** — GAGALKAN audit jika karakter melayang `> 0.02 m` atau meluncur tanpa langkah!
  - Larang menggeser `pos` karakter lebih dari `0,10 m` kecuali memutar klip lokomosi (`walk`/`run`/`sneak`/`crawl`) dengan `clipRate` yang dikalibrasi terhadap jarak tempuh (`distance / (strideLength * duration)`), dan hentikan translasi saat karakter berhenti/berdialog!
  - Perbaiki `S27` (Naoki berjalan maju dulu dengan klip walk, berhenti menapak, baru berlutut memasang mahkota), `S13`, `S18–S19`, dan `S22` (Popo & Belang berlari cepat melewati Ido hanya di rentang `1,4–2,4 dtk`, bukan meluncur pelan 6,5 dtk!).

### P1 — Peningkatan Kualitas Staging, Animasi Tubuh, Set & Audio
- [ ] **P1.1 — Hidupkan Gerakan Tubuh & Blocking (Hilangkan Pose Kaku & Tumpuk Karakter):**
  - Tambahkan gerak sekunder tubuh yang nyata (ayunan berat badan/pinggul, anggukan kepala saat bicara, gerak bahu/tangan, rotasi badan mengikuti tatapan) — pastikan tidak ada kucing yang hanya berdiri mematung kaku.
  - Rapikan jarak antar aktor di `S01` dan `S30` (hilangkan tumpukan kepala/badan antara baris depan dan baris belakang).
- [ ] **P1.2 — Tingkatkan Kualitas Set, Pencahayaan & Bayangan Kontak:**
  - Perkaya ruang tamu pastel bergaya ilustrasi Bluey (buka referensi `project/showcase/backgrounds/living_room.jpg` — tambahkan rak buku/mainan, bantal sofa, bingkai dinding, tirai, tekstur karpet, dan bayangan kontak lembut di bawah setiap kaki yang bergerak mengikuti telapak kaki, bukan sekadar satu lingkaran statis).
- [ ] **P1.3 — Audio Dialog Lebih Alami (Opsional/Direkomendasikan):**
  - Pertimbangkan mengganti vokal formant sintetis dengan suara TTS berbahasa Indonesia per karakter (mis. lewat skill `speech` / `voice-clone-tts` atau aset VO) agar lip-sync & emosi adegan terasa jauh lebih hidup.

### P0 — Gerbang Verifikasi Wajib Sebelum Menyatakan Selesai
- [ ] Render ulang video klip pendek QA (`S01`, `S06`, `S16`, `S18`, `S22`, `S27`, `S30`) + lembar close-up ekspresi wajah + cek klip berjalan/berlari secara visual (periksa kaki menapak lantai & melangkah, alis/mata/mulut bergerak jelas!).
- [ ] Pastikan audit otomatis baru lulus **100%** (`droppedControlKeys: 0`, `maxFootHoverMeters <= 0.02`, `footSlidePass: true`, `seekDeterministic: true`, `allPass: true`).
- [ ] Render ulang MP4 penuh `1280×720 30fps` di Google Colab T4 GPU (`colab-render-episode-v2.mjs --gpu T4`, hentikan sesi Colab setelah selesai!), cek sampel frame & video akhir dengan mata, baru perbarui checkpoint `AGENTS.md`.
